"""Mezcla de «Vacío»: piano y violín (partitura propia), efectos sintetizados aquí, todo agachado bajo la voz.
Orden: scripts/vacio.py, scripts/vacio_partitura.py y este.
Uso: python3 scripts/vacio-audio.py  ->  public/audio/vacio-musica.mp3
Los momentos salen de videos/vacio.timing.json (lo escribe scripts/vacio.py). Necesita numpy y ffmpeg.
"""
import json
import subprocess
from pathlib import Path

import numpy as np

from vacio_partitura import PULSOS

SR = 48000
RAIZ = Path(__file__).resolve().parent.parent
M = json.load(open(RAIZ / 'videos/vacio.timing.json'))
N = int(M['fin'] * SR)
T = np.arange(N) / SR
FINALES = ((14.60, 15.04), (19.86, 20.14), (23.02, 23.66), (27.36, 27.84), (34.58, 34.96))  # «caer», «luz», «sostenerse», «con ella», «fecha»
FIN_ELLA = 27.88
rng = np.random.default_rng(6)
t = lambda d: np.arange(int(d * SR)) / SR
db = lambda x: 10 ** (x / 20)


def banda(x, lo, hi):
    f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(np.fft.rfft(x) / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4), len(x))


def env(puntos):
    return np.interp(T, [p[0] for p in puntos], [p[1] for p in puntos])


musica = np.zeros((N, 2))
golpes = np.zeros((N, 2))


def pon(bus, a, x, nivel, pan=0.0):
    """suma una señal mono (o estéreo) con pico `nivel` dB en el segundo `a`"""
    x = x / (np.abs(x).max() + 1e-9) * db(nivel)
    if x.ndim == 1:
        x = np.stack([x * np.sqrt(0.5 * (1 - pan)), x * np.sqrt(0.5 * (1 + pan))], 1) * 1.2
    i = int(a * SR)
    if i < 0:
        x, i = x[-i:], 0
    x = x[:max(0, N - i)]
    bus[i:i + len(x)] += x


def colchon(notas, a, b, nivel, entra=0.6, sale=0.6, brillo=5, tiembla=0.0):
    """acorde largo: armónicos que respiran por separado, distinto en cada oído"""
    x = np.arange(int((b + sale - a) * SR)) / SR
    out = np.zeros((len(x), 2))
    for k, f in enumerate(notas):
        for h in range(1, brillo + 1):
            for c in (0, 1):
                des = 1 + (0.0016 * (1 if c else -1)) * (1 + 0.3 * h)
                lfo = 0.6 + 0.4 * np.sin(2 * np.pi * (0.11 + 0.05 * h + 0.03 * k) * x + 2.1 * k + 1.3 * h + c)
                out[:, c] += np.sin(2 * np.pi * f * h * des * x + k + c) / h ** 1.25 * lfo * (110 / f) ** 0.35
    if tiembla:
        out *= (1 - tiembla * (0.5 + 0.5 * np.sin(2 * np.pi * (3 * x + 0.9 * x ** 2))))[:, None]
    e = np.minimum(1, x / max(entra, 1e-3)) * np.minimum(1, (x[-1] - x) / sale)
    pon(musica, a, out * (np.sin(np.pi / 2 * e) ** 2)[:, None], nivel)


def aire(d, f0, f1, pico=0.5, ancho=0.7):
    n, win = int(d * SR), np.hanning(2048)
    x, out, f = rng.standard_normal(n + 2048), np.zeros(n + 2048), np.fft.rfftfreq(2048, 1 / SR)
    for i in range(0, n, 512):
        g = np.exp(-((np.log2(np.maximum(f, 1) / (f0 * (f1 / f0) ** (i / n))) / ancho) ** 2))
        out[i:i + 2048] += np.fft.irfft(np.fft.rfft(x[i:i + 2048] * win) * g, 2048) * win
    p = np.arange(n) / n
    return out[:n] * np.where(p < pico, (p / pico) ** 2, ((1 - p) / (1 - pico)) ** 2)


def sub(d, f0, f1, cae):
    x = t(d)
    f = f1 + (f0 - f1) * np.exp(-x * 14)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x / cae) * np.minimum(1, x / 0.004)


def vidrio(f, d=1.6, cae=0.45):
    x = t(d)
    return sum(a * np.sin(2 * np.pi * f * r * x) * np.exp(-x / (cae / (1 + 0.5 * i))) for i, (r, a) in enumerate(((1, 1), (2.76, 0.35), (5.4, 0.14)))) * np.minimum(1, x / 0.002)


def eco(x, tiempo=0.31, vueltas=4, k=0.42):
    y = np.zeros(len(x) + int(tiempo * vueltas * SR))
    for i in range(vueltas + 1):
        j = int(i * tiempo * SR)
        y[j:j + len(x)] += x * k ** i
    return y


def cola(x, d=2.2, cae=0.6):
    """reverberación sencilla: ruido que decae, distinto en cada oído"""
    n = len(x) + int(d * SR)
    X = np.fft.rfft(x, n)
    salida = []
    for _ in (0, 1):
        r = rng.standard_normal(int(d * SR)) * np.exp(-t(d) / cae)
        salida.append(np.fft.irfft(X * np.fft.rfft(banda(r, 150, 5000), n), n))
    y = np.stack(salida, 1)
    y /= np.abs(y).max() + 1e-9
    y[:len(x)] += 0.8 * (x / (np.abs(x).max() + 1e-9))[:, None]
    return y


# ---------------------------------------------------------------- música: piano y violín (scripts/vacio_partitura.py)
def leer(ruta, canales):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(ruta), '-f', 'f32le', '-ar', str(SR), '-ac', str(canales), '-'], capture_output=True, check=True)
    x = np.frombuffer(r.stdout, '<f4').reshape(-1, canales).astype(float)[:N]
    return np.pad(x, ((0, N - len(x)), (0, 0)))


for nombre, nivel in (('piano', 0), ('violin', -1), ('cuerdas', -2)):
    x = leer(RAIZ / f'public/audio/fuente/vacio-{nombre}.mp3', 2)
    musica += x / np.sqrt((x ** 2).mean()) * db(nivel - 26)
# un hilo grave casi inaudible para que nunca haya silencio total, y un latido en cada pulso de la partitura
colchon([36.71, 55, 73.42], 0, M['respira'], -27, entra=0.03, brillo=3)
colchon([43.65, 65.41, 87.31], M['respira'], M['final'], -27, brillo=3)
colchon([36.71, 55, 73.42], M['final'] - 0.3, M['fin'] - 0.03, -27, sale=0.03, brillo=3)
for b, tramo in PULSOS:
    if tramo != 'atomo':
        pon(musica, b, sub(0.6, 85, 44, 0.16), -20 if tramo == 'respira' else -15)

# ---------------------------------------------------------------- efectos
trueno = lambda d, cae: banda(rng.standard_normal(int(d * SR)), 110, 1300) * np.exp(-t(d) / cae)  # para que el golpe exista en un teléfono
pon(golpes, 0, aire(1.5, 260, 1500, 0.35, 1.0), -17)  # el clavado
for a, k in ((M['onda1'], 0), (M['onda2'], -4)):
    pon(golpes, a, cola(sub(1.0, 110, 38, 0.3)), -9 + k)
    pon(golpes, a, aire(1.4, 1400, 220, 0.12, 0.8), -21 + k)
    pon(golpes, a, trueno(0.5, 0.1), -13 + k)
pon(golpes, M['estrella'], cola(np.sin(2 * np.pi * np.cumsum(1500 * np.exp(-t(0.35) * 5)) / SR) * np.exp(-t(0.35) / 0.09)), -17, pan=-0.5)
r = np.random.default_rng(23)
for i in range(13):  # las demás se apagan en cascada
    d = t(0.16)
    pon(golpes, M['estrella'] + 0.35 + i * 0.115, eco(np.sin(2 * np.pi * np.cumsum((1500 + 1400 * r.random()) * np.exp(-d * 6)) / SR) * np.exp(-d / 0.035), 0.14, 2, 0.35), -29, pan=r.uniform(-0.8, 0.8))
pon(golpes, M['punto'], cola(vidrio(440, 1.2, 0.35) + 0.6 * vidrio(622.25, 1.2, 0.35)), -20)
pon(golpes, M['destello'] - 0.35, aire(1.0, 300, 3500, 0.85, 0.9), -15)
x = t(0.9)
pon(golpes, M['casi'] - 0.45, np.sin(2 * np.pi * np.cumsum(200 + 190 * np.sin(np.pi * x / 0.9)) / SR) * np.sin(np.pi * x / 0.9) ** 2, -20)
x = t(M['fondo'] - M['trepa'])  # sube la barrera y se despeña
sube = M['caida'] - M['trepa']
tono = np.where(x < sube, 220 + 380 * (x / sube) ** 0.6, 600 * np.exp(-(x - sube) * 2.6))
pon(golpes, M['trepa'], np.sin(2 * np.pi * np.cumsum(tono) / SR) * np.minimum(1, x / 0.3) * np.minimum(1, (x[-1] - x) / 0.05), -19)
pon(golpes, M['caida'], aire(0.55, 2600, 260, 0.9, 0.8), -13)
pon(golpes, M['fondo'] - 0.05, cola(sub(1.8, 130, 34, 0.55), 2.6, 0.8), -4)
pon(golpes, M['fondo'] - 0.05, cola(trueno(1.2, 0.16), 2, 0.5), -9)
pon(golpes, M['fondo'] + 0.1, aire(M['traga'] - M['fondo'], 120, 900, 0.97, 1.0), -15)  # la burbuja crece
pon(golpes, M['traga'] - 0.3, aire(0.9, 1800, 160, 0.4, 1.0), -11)
pon(golpes, M['atomo'] + 0.1, cola(vidrio(1174.7, 1.4, 0.4)), -26)
pon(golpes, M['pared'] - 0.5, aire(1.5, 200, 2600, 0.62, 0.9), -13)
n = int(1.7 * SR)  # el átomo se deshace: granos
granos = np.zeros(n)
for i in range(420):
    j = int(min(0.98, r.random() ** 1.7) * (n - 900))
    granos[j:j + 700] += np.sin(2 * np.pi * r.uniform(1800, 7000) * t(700 / SR)[:700]) * np.exp(-np.arange(700) / 110) * r.random()
pon(golpes, M['pared'] + 0.3, granos * np.exp(-np.arange(n) / SR / 0.8), -18)
pon(golpes, M['pared'] + 0.5, trueno(0.8, 0.12), -8)
pon(golpes, M['pared'] + 0.5, sub(0.9, 90, 36, 0.3), -9)
pon(golpes, M['golpe'] - 1.0, aire(1.0, 3500, 9000, 0.97, 0.5), -21)  # la luz, un instante antes
pon(golpes, M['golpe'] - 0.12, cola(vidrio(1760, 0.8, 0.2)), -21)
pon(golpes, M['golpe'], cola(sub(2.2, 120, 30, 0.6), 2.6, 0.9), -2.5)
pon(golpes, M['golpe'], cola(trueno(1.0, 0.14), 1.2, 0.3), -13)
pon(golpes, FIN_ELLA, cola(trueno(1.6, 0.24), 2.4, 0.7), -9)  # el eco grande espera a que la voz calle
pon(golpes, M['golpe'] - 0.05, aire(1.3, 500, 110, 0.1, 1.0), -16)
pon(golpes, M['respira'] + 0.1, aire(2.0, 700, 180, 0.3, 0.9), -17)  # la burbuja se encoge: exhala
pon(golpes, M['vuelta'], aire(2.6, 240, 900, 0.5, 0.8), -18)
b = M['lejos'] + 0.3  # el punto que parpadea a lo lejos
while b < M['final'] + 0.2:
    pon(golpes, b, eco(vidrio(311.13, 0.7, 0.18), 0.25, 2), -27, pan=-0.5)
    b += 2 * np.pi / 5.2
pon(golpes, M['fin'] - 1.4, aire(1.4, 200, 1300, 0.95, 1.0), -18)  # empuja hacia el inicio

# ---------------------------------------------------------------- se agacha donde hay voz, nunca a cero
voz = leer(RAIZ / 'public/audio/fuente/vacio-voz.mp3', 1)[:, 0]
f = np.fft.rfftfreq(N, 1 / SR)
voz = np.fft.irfft(np.fft.rfft(voz) / (1 + (60 / np.maximum(f, 1)) ** 4), N) * db(7.2)
# las últimas sílabas de estas frases caen 8–14 dB: se levantan 5 dB
sube = np.zeros(N)
for a, b in FINALES:
    sube = np.maximum(sube, np.interp(T, [a - 0.06, a, b, b + 0.06], [0, 1, 1, 0]))
voz = np.tanh(voz * db(5 * sube) / 0.95) * 0.95 if np.abs(voz * db(5 * sube)).max() > 0.95 else voz * db(5 * sube)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', 'alimiter=limit=0.63:attack=2:release=60:level=0:latency=1', '-b:a', '192k', str(RAIZ / 'public/audio/vacio.mp3')], input=voz.astype('<f4').tobytes(), check=True)
paso = SR // 100
q = N // paso
nivel = np.sqrt((voz[:q * paso].reshape(q, paso) ** 2).mean(1))
habla = np.minimum(1, 1.3 * np.convolve((nivel > 0.015).astype(float), np.hanning(31) / np.hanning(31).sum(), 'same'))
curva = lambda baja: np.interp(np.arange(N), np.arange(q) * paso, db(-baja * habla))[:, None]
# justo antes del golpe todo se adelgaza (~-7 dB): el oído se inclina hacia adelante
hueco = env([(0, 1), (M['golpe'] - 1.0, 1), (M['golpe'] - 0.25, 0.45), (M['golpe'], 1), (M['fin'], 1)])[:, None]
hueco *= env([(0, 1), (M['fondo'] - 0.2, 1), (M['fondo'] - 0.12, 0.2), (M['fondo'] - 0.03, 0.2), (M['fondo'], 1)])[:, None]
# la música nunca pasa de un techo en la zona de las consonantes: 13 dB bajo la voz cuando habla, más libre en las pausas
suave = lambda x, w: np.convolve(np.pad(x, w, 'edge'), np.hanning(2 * w + 1) / np.hanning(2 * w + 1).sum(), 'valid')
rms = lambda x: np.sqrt((x[:q * paso].reshape(q, paso) ** 2).mean(1))
vb = banda(voz, 250, 5000)
media = 20 * np.log10(np.sqrt((rms(vb)[habla > 0.9] ** 2).mean()))
propio = 10 * np.log10(suave(rms(banda(musica.mean(1), 250, 5000)) ** 2, 20) + 1e-12)
local = 10 * np.log10(suave(rms(vb) ** 2, 8) + 1e-12)  # nivel de la voz en ese momento
techo = np.where(habla > 0.5, np.maximum(np.minimum(local - 10, media - 12), media - 23), media - 12 + 6 * (1 - suave(habla, 12)))
piso = media - 19  # y donde está muy callada, sube un poco: que el piano siempre se note
gan = suave(np.clip(np.where(propio > techo, techo - propio, np.where(habla < 0.5, np.maximum(0, piso - propio), 0)), -20, 5), 12)
musica *= np.interp(np.arange(N), np.arange(q) * paso, db(gan))[:, None]
mezcla = musica * hueco + golpes * curva(9) * db(-2)
mezcla = np.stack([banda(mezcla[:, c], 28, 12000) for c in (0, 1)], 1)
mezcla = np.tanh(mezcla * 1.1) / 1.1
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-b:a', '192k', str(RAIZ / 'public/audio/vacio-musica.mp3')], input=mezcla.astype('<f4').tobytes(), check=True)
r_ = lambda a, b, x: 20 * np.log10(np.sqrt((x[int(a * SR):int(b * SR)] ** 2).mean()) + 1e-9)
fuerte = banda(mezcla.mean(1), 250, 5000)
hb = habla > 0.9
print(f'con voz: fondo {20 * np.log10(np.sqrt((rms(fuerte)[hb] ** 2).mean())) - media:.1f} dB respecto a la voz (250-5000 Hz)')
print('seg   voz    fondo  fondo 250-5000 Hz')
for a in range(0, int(M['fin'])):
    print(f'{a:>3} {r_(a, a + 1, vb):6.1f} {r_(a, a + 1, mezcla.mean(1)):6.1f} {r_(a, a + 1, fuerte):6.1f}')
# sílaba más fuerte de cada palabra contra el fondo: menos de 7 dB = se pierde
va, fa = 20 * np.log10(suave(rms(banda(voz, 100, 8000)), 3) + 1e-6), 20 * np.log10(suave(rms(banda(mezcla.mean(1), 100, 8000)), 3) + 1e-6)
flojas = []
for w, a, b in json.load(open(RAIZ / 'videos/vacio.words.json')):
    i, j = int(a * 100), max(int(b * 100), int(a * 100) + 3)
    k = i + int(va[i:j].argmax())
    if va[k] - fa[k] < 7:
        flojas.append(f'{w}@{a} {va[k] - fa[k]:.1f}')
print('palabras flojas:', flojas or 'ninguna')
