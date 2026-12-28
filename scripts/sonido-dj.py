"""Música de videos/demo-dj.json, sintetizada desde cero (sin licencias de terceros): house a 120 BPM con subida, silencio y golpe."""
import subprocess
import sys
import tempfile
from importlib import import_module
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
demo = import_module('demo-dj')
SR, DUR, B = 48000, demo.DUR, 60 / demo.BPM
SUBE, CALLA, GOLPE = demo.SUBE, demo.CALLA, demo.GOLPE
N = int(SR * DUR)
rng = np.random.default_rng(4)
T = np.arange(N) / SR
pistas = {k: np.zeros((N, 2)) for k in ('bombo', 'ritmo', 'musica', 'efectos')}


def pon(p, x, t, vol=1.0, pan=0.0):
    i = int(round(t * SR))
    if i >= N:
        return
    x = x[: N - i] * vol
    pistas[p][i : i + len(x), 0] += x * np.sqrt((1 - pan) / 2)
    pistas[p][i : i + len(x), 1] += x * np.sqrt((1 + pan) / 2)


def eje(d):
    return np.arange(int(d * SR)) / SR


def hz(n):
    return 440 * 2 ** ((n - 69) / 12)


def filtro(x, lo, hi):
    F = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(F / (1 + (f / hi) ** 4) * (f > 0) / (1 + (lo / np.maximum(f, 1)) ** 4), len(x))


def sierra(f, t, n=14):
    return sum(np.sin(2 * np.pi * f * k * t + k) / k for k in range(1, n + 1) if f * k < 9000)


def bombo():
    t = eje(0.34)
    return np.sin(2 * np.pi * np.cumsum(46 + 130 * np.exp(-t * 42)) / SR) * np.exp(-t * 9) + 0.25 * rng.standard_normal(len(t)) * np.exp(-t * 420)


def palma():
    t = eje(0.24)
    e = sum(np.exp(-np.maximum(0, t - d) * 60) * (t >= d) for d in (0, 0.011, 0.022)) * 0.4 + np.exp(-t * 17) * 0.5
    return filtro(rng.standard_normal(len(t)), 900, 6500) * e


def platillo(d, k):
    t = eje(d)
    return filtro(rng.standard_normal(len(t)), 7000, 15000) * np.exp(-t * k)


def acorde(ns, d, corte):
    t = eje(d)
    x = sum(sierra(hz(n) * q, t) for n in ns for q in (0.996, 1.004))
    return filtro(x, 180, corte) * np.exp(-t * 7) / len(ns)


def bajo(n, d=0.2):
    t = eje(d)
    return np.tanh(1.7 * filtro(sierra(hz(n), t, 10), 30, 520)) * np.exp(-t * 6) * np.minimum(1, (d - t) * 90)


AC = [[57, 60, 64, 67], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65]]
RA = [33, 33, 29, 31]
for i in range(int(DUR / B) + 1):
    t = i * B
    fuera = SUBE - 0.01 <= t < GOLPE - 0.01
    fuerte = t >= GOLPE - 0.01
    c = (i // 2) % 4
    if t >= DUR - 0.05:
        break
    if not fuera:
        pon('bombo', bombo(), t, 0.95)
        if i % 2:
            pon('ritmo', palma(), t, 0.5)
        pon('ritmo', platillo(0.16, 22), t + B / 2, 0.42 if fuerte else 0.3, 0.2)
        for q in (0.25, 0.75):
            pon('ritmo', platillo(0.05, 70), t + B * q, 0.17, -0.3)
        for q in (0.5, 0.75) if i % 2 == 0 else (0.25, 0.5):
            pon('musica', bajo(RA[c] + (12 if q == 0.75 else 0)), t + B * q, 0.62)
        pon('musica', acorde([n + (12 if fuerte else 0) for n in AC[c]], 0.42, 5200 if fuerte else 1500), t + (0 if i % 2 else 0.75 * B), 0.3, 0.15)
    elif t < CALLA - 0.01:
        k = (t - SUBE) / (CALLA - SUBE)
        pon('musica', acorde(AC[c], 0.5, 900 + 5000 * k), t + 0.25 * B, 0.26)
        # redoble que se aprieta
        paso = 4 if k < 0.6 else 8
        for q in range(paso):
            pon('ritmo', palma(), t + q * B / paso, 0.14 + 0.24 * k)
# melodía del final
for q, n in [(0, 76), (0.75, 79), (1.5, 81), (2.5, 79), (3, 76), (4, 72), (4.75, 76), (5.5, 79), (6.5, 76), (7, 74)]:
    x = eje(0.32)
    pon('musica', (sierra(hz(n + 12), x, 6) + sierra(hz(n + 12) * 1.006, x, 6)) * np.exp(-x * 9), GOLPE + q * B, 0.13, -0.2)

# subida: ruido y tono que trepan, corte en seco
x = eje(CALLA - SUBE)
k = x / x[-1]
ruido = rng.standard_normal(len(x))
pon('efectos', filtro(ruido, 500, 4000) * k**2 * 0.5 + filtro(ruido, 4000, 14000) * k**3, 0 + SUBE, 0.3)
pon('efectos', np.sin(2 * np.pi * np.cumsum(220 * 2 ** (2 * k)) / SR) * k**1.5, SUBE, 0.12)
# en el silencio: una inhalación
x = eje(0.34)
pon('efectos', filtro(rng.standard_normal(len(x)), 1200, 5200) * np.sin(np.pi * x / 0.34) ** 1.5, CALLA + 0.03, 0.22)
# golpe
x = eje(1.9)
pon('efectos', filtro(rng.standard_normal(len(x)), 2500, 13000) * np.exp(-x * 2.4), GOLPE, 0.42)
pon('efectos', np.sin(2 * np.pi * np.cumsum(36 + 60 * np.exp(-x * 6)) / SR) * np.exp(-x * 2.6), GOLPE, 0.5)
# scratch, del segundo 1.0 al 1.9
x = eje(0.88)
v = np.abs(np.cos(2 * np.pi * (x / B) * 2))
pon('efectos', filtro(sierra(1.0, np.cumsum(180 + 900 * v) / SR, 5) + 0.6 * rng.standard_normal(len(x)), 500, 5200) * v * np.minimum(1, (0.88 - x) * 20), 1.02, 0.17)
# público
x = eje(DUR - GOLPE)
gente = sum(filtro(rng.standard_normal(len(x)), f, f * 1.35) * (1 + 0.4 * np.sin(2 * np.pi * r * x + r)) for f, r in [(700, 1.3), (1100, 2.1), (1700, 0.7)])
pon('efectos', gente * (0.35 + np.exp(-x * 1.3)) * np.minimum(1, x * 9), GOLPE + 0.05, 0.2)

# el bombo agacha todo lo demás: así respira el house
baja = np.ones(N)
for i in range(int(DUR / B) + 1):
    t = i * B
    if not (SUBE - 0.01 <= t < GOLPE - 0.01):
        baja *= 1 - 0.72 * np.exp(-np.maximum(0, T - t) * 11) * (T >= t)
mezcla = pistas['bombo'] + pistas['ritmo'] * 0.9 + pistas['musica'] * baja[:, None] + pistas['efectos'] * (0.5 + 0.5 * baja[:, None])
mezcla[int(CALLA * SR) : int((GOLPE - 0.002) * SR)] *= 0.55
mezcla = np.tanh(mezcla * 1.15) * np.minimum(1, (DUR - T) / 0.25)[:, None]
mezcla *= 0.84 / np.abs(mezcla).max()
sal = Path(__file__).resolve().parent.parent / 'public/audio/demo-dj.mp3'
with tempfile.NamedTemporaryFile(suffix='.raw') as f:
    f.write((mezcla * 32767).astype('<i2').tobytes())
    f.flush()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', f.name, '-b:a', '192k', str(sal)], check=True)
