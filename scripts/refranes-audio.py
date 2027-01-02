"""Sonido de videos/refranes.json: la música suena de principio a fin y se agacha con la voz; los efectos son grabaciones puestas en el cuadro del contacto.
Necesita public/sfx/refranes/*.mp3 (no están en git: public/sfx/refranes.sonidos.json dice cuáles son).
Uso: python3 scripts/refranes-audio.py"""
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
import soundfile
from scipy.ndimage import gaussian_filter1d
from scipy.signal import butter, sosfiltfilt

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _sintes import SR, db, maestro

RAIZ = Path(__file__).resolve().parent.parent
DUR = 45.5
N = int(DUR * SR)
MUSICA, BAJA = -23.5, 8   # nivel de la música y cuánto se agacha con la voz (dB)


def lee(ruta, canales=2, de='public/audio/fuente'):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(RAIZ / de / ruta), '-ac', str(canales), '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(r, np.float32).reshape(-1, canales)


SFX = {q: lee(f'{q}.mp3', 2, 'public/sfx/refranes') for q in ('agua', 'bacia', 'cama', 'cobija', 'gallo', 'guajolote', 'madera', 'pasos', 'resorte', 'ronca')}
efectos = np.zeros((N, 2), np.float32)


def golpes(x, junto=0.2):
    """segundos donde empieza cada sonido de la grabación"""
    e = gaussian_filter1d(np.abs(x).max(1), 0.006 * SR)
    r, t = [], 0
    while t < len(e):
        if e[t] > e.max() * 0.3:
            r.append(max(0, t / SR - 0.02))
            t += int(junto * SR)
        t += 32
    return r


def pon(q, t, nivel, de=0.0, dura=None, entra=0.004, sale=0.06):
    """el trozo [de, de + dura] de la grabación q empieza en t; nivel = pico en dB para golpes, promedio para ambientes (dura > 1.5 s)"""
    x = SFX[q][int(de * SR):int((de + (dura or 99)) * SR)].copy()
    i = int(t * SR)
    x = x[:N - i]
    ref = np.sqrt(np.mean(x ** 2)) if len(x) > 1.5 * SR else np.abs(x).max()
    x *= db(nivel) / ref
    if len(x) > 1.5 * SR:   # un chasquido suelto no debe brincar
        tope = db(nivel + 14)
        x = tope * np.tanh(x / tope)
    a, b = min(len(x), int(entra * SR)), min(len(x), int(sale * SR))
    x[:a] *= np.linspace(0, 1, a)[:, None]
    x[-b:] *= np.linspace(1, 0, b)[:, None]
    efectos[i:i + len(x)] += x


def suelta(x, t, nivel):
    """un sonido hecho aquí (mono), con su promedio en dB"""
    x = x * db(nivel) / np.sqrt(np.mean(x ** 2))
    i = int(t * SR)
    efectos[i:i + len(x)] += x[:N - i, None]


def grillos(dura):
    t = np.arange(int(dura * SR)) / SR
    x = sum(a * np.sin(2 * np.pi * f * t) * np.maximum(0, np.sin(2 * np.pi * 27 * t)) ** 2 * (((t + d) % p) < 0.19) for f, p, d, a in ((4300, 0.62, 0, 1), (4750, 0.81, 0.3, 0.6), (3900, 1.13, 0.7, 0.4)))
    return x * np.clip(t / 0.15, 0, 1) * np.clip((dura - t) / 0.15, 0, 1)


def chisca(dura=0.5):
    """la mano contra la olla hirviendo"""
    t = np.arange(int(dura * SR)) / SR
    x = np.random.default_rng(4).standard_normal(len(t))
    return (x - gaussian_filter1d(x, 5)) * np.exp(-t * 7) * np.clip(t / 0.01, 0, 1)


G = golpes(SFX['gallo'], 1.0)
P = golpes(SFX['pasos'])
C = golpes(SFX['cobija'])[0]
# 1. mercado al amanecer: canta el gallo, brinca, canasta en el huacal, moneda, el señor se lleva todo
pon('gallo', 0.0, -21, G[0], 0.8, 0.01, 0.25)
pon('cobija', 0.76, -22, C, 0.35)
pon('madera', 1.13, -14)
for t in (1.78, 2.2, 3.0):
    pon('bacia', t, -23)
pon('cobija', 3.12, -21, C, 0.35)
# 2. medianoche
suelta(grillos(3.35), 3.65, -37)
pon('madera', 4.68, -20)
pon('ronca', 6.2, -27, 0.5, 0.56, 0.05, 0.05)
# pasos de la marchanta y carrera
for k, t in enumerate((0.25, 0.8, 3.9, 4.42, 32.7, 33.2, 36.5, 36.83, 37.15)):
    pon('pasos', t, -24 if t < 36 else -16, P[k % len(P)], 0.16, 0.003, 0.05)
# 3. la cama
pon('resorte', 7.74, -25, 0.0, 0.6)
pon('resorte', 8.46, -24, 0.6, 0.6)
pon('cama', 9.62, -15)
pon('cobija', 9.84, -18, C, 0.35)
# 4. cocina
pon('guajolote', 12.2, -27, 0.1, 0.5)
# 5. venta: jalón, jalón de regreso, costalazo, ronquidos
for t, v in ((16.43, -16), (17.1, -20), (17.45, -20), (17.98, -15), (19.72, -18)):
    pon('cobija', t, v, C, 0.35)
pon('cama', 18.36, -12)
pon('ronca', 15.0, -30, 0.5, 1.45, 0.1, 0.1)
pon('ronca', 21.1, -27, 0.5, 1.28, 0.1, 0.1)
# 6. el gallo ni se levanta
pon('ronca', 22.5, -31, 0.5, 0.95, 0.1, 0.1)
# 7. la olla y el niño
suelta(chisca(), 25.4, -22)
pon('cama', 25.72, -22)
for k, t in enumerate((26.4, 26.52, 26.64)):
    pon('pasos', t, -23, P[k], 0.12, 0.003, 0.05)
pon('cobija', 29.1, -21, C, 0.3)
# 8. la cuchara
pon('cobija', 30.42, -20, C, 0.25)
pon('madera', 30.56, -15)
# 9. el río
pon('agua', 33.25, -25, 20, 3.15, 0.3, 0.15)   # empieza antes del corte: tapa el hueco de la música
pon('agua', 35.52, -17, 40, 0.5, 0.005, 0.3)
pon('madera', 36.12, -24)
# 10. tropezón: cae, vuelan las naranjas, canasta en la cabeza
pon('cobija', 37.2, -18, C, 0.35)
pon('cama', 37.48, -9)
pon('madera', 37.97, -11)
for t, v in ((38.0, -24), (38.06, -25), (38.12, -25), (38.2, -24), (38.3, -26), (38.42, -28), (38.52, -29)):   # naranjas en el piso
    pon('pasos', t, v, P[1], 0.1, 0.003, 0.04)
pon('cobija', 38.44, -24, C, 0.25)   # se quita la canasta: cae atrás y rebota
pon('madera', 38.76, -19)
pon('madera', 39.06, -28)
# 11. la patadita y al cielo
pon('pasos', 41.52, -18, P[0], 0.14, 0.003, 0.05)
pon('cobija', 41.8, -25, C, 0.25)
pon('cobija', 44.12, -16, C, 0.5)
m = lee('refranes-musica.mp3')
m = m[np.argmax(np.abs(m).max(1) > 0.02):]
# la bandita (112 por minuto) termina en 42.9 s: repite un compás y el golpe final cae en 45
c, L, f = int(33.225 * SR), int(2.1431 * SR), int(0.03 * SR)
k = np.linspace(0, 1, f, dtype=np.float32)[:, None]
m = np.concatenate([m[:c], m[c:c + f] * (1 - k) + m[c - L:c - L + f] * k, m[c - L + f:]])
m = np.concatenate([m, np.zeros((max(0, N - len(m)), 2), np.float32)])[:N]
# se calla cuando ella cae y vuelve en el golpe, ya con la canasta fuera
t = np.arange(N) / SR
m = m * np.interp(t, (37.6, 37.68, 38.545, 38.56), (1, 0, 0, 1)).astype(np.float32)[:, None]
m = m / np.sqrt(np.mean(m ** 2)) * db(MUSICA)
x = lee('refranes-voz.mp3', 1)[:, 0]
x = x / np.sqrt(np.mean(x[np.abs(x) > 0.02] ** 2)) * db(-15)
voz = np.zeros(N, np.float32)
voz[:min(N, len(x))] = x[:N]
habla = gaussian_filter1d((gaussian_filter1d(np.abs(voz), 0.04 * SR) > db(-38)).astype(np.float32), 0.08 * SR)[:, None]
m = m - 0.5 * habla * sosfiltfilt(butter(2, [450, 3500], 'band', fs=SR, output='sos'), m, axis=0).astype(np.float32)   # hueco para las palabras
y = maestro(m * db(-BAJA * habla) + voz[:, None] + efectos, -14.5, -1.5)[:N]
y[-441:] *= np.linspace(1, 0.4, 441)[:, None]
zona = butter(4, [300, 4000], 'band', fs=SR, output='sos')
va, mu = (np.add.reduceat(sosfiltfilt(zona, k) ** 2, np.arange(0, N, SR // 10)) for k in (voz, (m * db(-BAJA * habla)).mean(1)))
r = 10 * np.log10((va + 1e-9) / (mu + 1e-9))[habla[::SR // 10, 0][:len(va)] > 0.9]
print(f'voz sobre música: mediana {np.median(r):.0f} dB, peor 10 % {np.percentile(r, 10):.0f} dB')
with tempfile.NamedTemporaryFile(suffix='.wav') as tmp:
    soundfile.write(tmp.name, y, SR)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp.name, '-b:a', '192k', str(RAIZ / 'public/audio/refranes.mp3')], check=True)
q = np.sqrt(np.add.reduceat(m[:, 0] ** 2, np.arange(0, N, SR)) / SR)
print('música por segundo (dB):', ' '.join(f'{20 * np.log10(v + 1e-9):.0f}' for v in q))
