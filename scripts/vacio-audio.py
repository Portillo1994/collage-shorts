"""Música y efectos de «Vacío», sintetizados aquí (sin licencias de terceros) y agachados bajo la voz.
Uso: python3 scripts/vacio-audio.py  ->  public/audio/vacio-musica.mp3
Los momentos salen de videos/vacio.timing.json (lo escribe scripts/vacio.py). Necesita numpy y ffmpeg.
"""
import json
import subprocess
from pathlib import Path

import numpy as np

SR = 48000
RAIZ = Path(__file__).resolve().parent.parent
M = json.load(open(RAIZ / 'videos/vacio.timing.json'))
N = int(M['fin'] * SR)
T = np.arange(N) / SR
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


re9 = [73.42, 110, 146.83, 174.61, 329.63]
# ---------------------------------------------------------------- música: nunca se calla
colchon(re9, 0, M['valle'], -13, entra=0.03)
colchon([58.27, 87.31, 146.83, 220, 261.63], M['valle'] - 0.3, M['fondo'], -13)
colchon([55, 82.41, 116.54, 164.81, 233.08], M['fondo'], M['atomo'] - 0.1, -11.5, entra=0.2, sale=0.3, brillo=7, tiembla=0.55)
colchon([36.71, 73.42, 293.66, 311.13], M['atomo'] - 0.2, M['tierra'], -14, entra=0.3)
colchon([73.42, 110, 220, 293.66], M['tierra'] - 0.3, M['golpe'] - 0.45, -16, sale=0.4, brillo=3)
colchon([36.71, 55], M['golpe'] - 0.6, M['respira'] + 0.4, -17, brillo=3)
colchon([87.31, 130.81, 220, 261.63, 392], M['respira'] - 0.1, M['final'], -13, entra=1.1, sale=0.9)
colchon(re9, M['final'] - 0.3, M['fin'] - 0.03, -13, entra=0.9, sale=0.03)
# pulso grave: da ritmo del inicio a la caída y en el cierre
b = 0.0
while b < M['fin'] - 0.4:
    if b < M['trepa'] or b > M['lejos'] - 0.1:
        pon(musica, b, sub(0.6, 85, 44, 0.16), -13)
        pon(musica, b + 0.24, sub(0.5, 70, 42, 0.12), -19)
    b += 1.0
# gotas de vidrio: la energía que corre por el valle, y la calma del final
esc = [587.33, 698.46, 880, 1046.5, 880, 698.46]
b, i = M['valle'] + 0.3, 0
while b < M['trepa'] - 0.2:
    pon(musica, b, eco(vidrio(esc[i % 6], 0.9, 0.22)), -25, pan=0.6 * np.sin(i * 1.7))
    b, i = b + 0.375, i + 1
for i, f in enumerate([523.25, 659.25, 783.99, 1046.5, 783.99, 1318.5, 1046.5, 783.99]):
    pon(musica, M['respira'] + 0.7 + i * 0.75, eco(vidrio(f, 1.5, 0.4), 0.37), -24, pan=0.5 * (-1) ** i)

# ---------------------------------------------------------------- efectos
pon(golpes, 0, aire(1.5, 260, 1500, 0.35, 1.0), -17)  # el clavado
for a, k in ((M['onda1'], 0), (M['onda2'], -4)):
    pon(golpes, a, cola(sub(1.0, 110, 38, 0.3)), -9 + k)
    pon(golpes, a, aire(1.4, 1400, 220, 0.12, 0.8), -21 + k)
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
pon(golpes, M['caida'], aire(0.85, 2600, 260, 0.9, 0.8), -13)
trueno = lambda d, cae: banda(rng.standard_normal(int(d * SR)), 110, 1300) * np.exp(-t(d) / cae)  # para que el golpe exista en un teléfono
pon(golpes, M['fondo'] - 0.05, cola(sub(1.8, 130, 34, 0.55), 2.6, 0.8), -4)
pon(golpes, M['fondo'] - 0.05, cola(trueno(1.2, 0.16), 2, 0.5), -9)
pon(golpes, M['fondo'] + 0.1, aire(M['traga'] - M['fondo'], 120, 900, 0.97, 1.0), -15)  # la burbuja crece
pon(golpes, M['traga'] - 0.1, aire(0.9, 1800, 160, 0.4, 1.0), -11)
pon(golpes, M['atomo'] + 0.1, cola(vidrio(1174.7, 1.4, 0.4)), -26)
pon(golpes, M['pared'] - 0.5, aire(1.5, 200, 2600, 0.62, 0.9), -13)
n = int(1.7 * SR)  # el átomo se deshace: granos
granos = np.zeros(n)
for i in range(420):
    j = int(min(0.98, r.random() ** 1.7) * (n - 900))
    granos[j:j + 700] += np.sin(2 * np.pi * r.uniform(1800, 7000) * t(700 / SR)[:700]) * np.exp(-np.arange(700) / 110) * r.random()
pon(golpes, M['pared'] + 0.3, granos * np.exp(-np.arange(n) / SR / 0.8), -18)
pon(golpes, M['pared'] + 0.5, trueno(0.8, 0.12), -14)
pon(golpes, M['pared'] + 0.5, sub(0.9, 90, 36, 0.3), -9)
pon(golpes, M['golpe'] - 1.0, aire(1.0, 3500, 9000, 0.97, 0.5), -21)  # la luz, un instante antes
pon(golpes, M['golpe'] - 0.12, cola(vidrio(1760, 0.8, 0.2)), -21)
pon(golpes, M['golpe'], cola(sub(2.2, 120, 30, 0.6), 2.6, 0.9), -2.5)
pon(golpes, M['golpe'], cola(trueno(1.6, 0.24), 2.4, 0.7), -7)
pon(golpes, M['golpe'] - 0.05, aire(1.3, 500, 110, 0.1, 1.0), -11)
pon(golpes, M['respira'] + 0.1, aire(2.0, 700, 180, 0.3, 0.9), -17)  # la burbuja se encoge: exhala
pon(golpes, M['vuelta'], aire(2.6, 240, 900, 0.5, 0.8), -18)
b = M['lejos'] + 0.3  # el punto que parpadea a lo lejos
while b < M['final'] + 0.2:
    pon(golpes, b, eco(vidrio(311.13, 0.7, 0.18), 0.25, 2), -27, pan=-0.5)
    b += 2 * np.pi / 5.2
pon(golpes, M['fin'] - 1.4, aire(1.4, 200, 1300, 0.95, 1.0), -18)  # empuja hacia el inicio

# ---------------------------------------------------------------- se agacha donde hay voz, nunca a cero
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(RAIZ / 'public/audio/vacio.mp3'), '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-'], capture_output=True, check=True).stdout
voz = np.zeros(N)
v = np.frombuffer(raw, '<f4')[:N]
voz[:len(v)] = v
paso = SR // 100
q = N // paso
nivel = np.sqrt((voz[:q * paso].reshape(q, paso) ** 2).mean(1))
habla = np.minimum(1, 1.3 * np.convolve((nivel > 0.015).astype(float), np.hanning(31) / np.hanning(31).sum(), 'same'))
curva = lambda baja: np.interp(np.arange(N), np.arange(q) * paso, db(-baja * habla))[:, None]
# justo antes del golpe todo se adelgaza (~-7 dB): el oído se inclina hacia adelante
hueco = env([(0, 1), (M['golpe'] - 1.0, 1), (M['golpe'] - 0.25, 0.45), (M['golpe'], 1), (M['fin'], 1)])[:, None]
mezcla = musica * curva(5) * hueco * db(2) + golpes * curva(5) * db(-3)
mezcla = np.stack([banda(mezcla[:, c], 28, 12000) for c in (0, 1)], 1)
mezcla = np.tanh(mezcla * 1.1) / 1.1
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-b:a', '192k', str(RAIZ / 'public/audio/vacio-musica.mp3')], input=mezcla.astype('<f4').tobytes(), check=True)
r_ = lambda a, b, x: 20 * np.log10(np.sqrt((x[int(a * SR):int(b * SR)] ** 2).mean()) + 1e-9)
fuerte = banda(mezcla.mean(1), 250, 5000)
print('seg   voz    fondo  fondo 250-5000 Hz')
for a in range(0, int(M['fin'])):
    print(f'{a:>3} {r_(a, a + 1, voz):6.1f} {r_(a, a + 1, mezcla.mean(1)):6.1f} {r_(a, a + 1, fuerte):6.1f}')
