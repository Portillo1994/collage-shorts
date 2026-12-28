"""Sonido de videos/demo-ajolote.json, sintetizado desde cero: agua, kalimba y un efecto por cada acción."""
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from importlib import import_module

demo = import_module('demo-ajolote')
SR, DUR, COME, HIPO = 48000, demo.DUR, demo.COME, demo.HIPO
N = int(SR * DUR)
rng = np.random.default_rng(7)
L, R = np.zeros(N), np.zeros(N)


def pon(x, t, vol=1.0, pan=0.0):
    i = int(t * SR)
    if i >= N:
        return
    x = x[: N - i] * vol
    L[i : i + len(x)] += x * np.sqrt((1 - pan) / 2)
    R[i : i + len(x)] += x * np.sqrt((1 + pan) / 2)


def eje(d):
    return np.arange(int(d * SR)) / SR


def filtro(x, lo, hi):
    F = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(F / (1 + (f / hi) ** 4) * (f > 0) / (1 + (lo / np.maximum(f, 1)) ** 4), len(x))


def kalimba(nota, d=1.6):
    t, f = eje(d), 440 * 2 ** ((nota - 69) / 12)
    return np.sin(2 * np.pi * f * t) * np.exp(-t * 3.2) + 0.28 * np.sin(2 * np.pi * f * 2.0 * t) * np.exp(-t * 6) + 0.16 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 26)


def burbuja(f0, d=0.09):
    t = eje(d)
    return np.sin(2 * np.pi * (f0 * t + f0 * 4.5 * t**2)) * np.sin(np.pi * np.minimum(1, t / d)) ** 0.7


def nado(d, lo=180, hi=900):
    t = eje(d)
    return filtro(rng.standard_normal(len(t)), lo, hi) * np.sin(np.pi * t / d) ** 2 * 3


def voz(f, d, vib=0.0):
    """vocecita: una sierra suave con formantes"""
    t = eje(d)
    k = np.interp(t / d, np.linspace(0, 1, len(f)), f)
    ph = 2 * np.pi * np.cumsum(k * (1 + vib * np.sin(2 * np.pi * 22 * t))) / SR
    x = sum(np.sin(ph * n) / n**1.3 for n in range(1, 7))
    return filtro(x, 350, 2600) * np.sin(np.pi * np.minimum(1, t / d)) ** 0.5


# agua de fondo
t = eje(DUR)
agua = filtro(rng.standard_normal(N), 60, 420) * (1 + 0.35 * np.sin(2 * np.pi * 0.23 * t))
pon(agua, 0, 0.16, -0.3)
pon(np.roll(agua, SR), 0, 0.16, 0.3)
for n, v in [(45, 0.055), (52, 0.045), (57, 0.03)]:
    f = 440 * 2 ** ((n - 69) / 12)
    pon((np.sin(2 * np.pi * f * t) + np.sin(2 * np.pi * f * 1.004 * t)) * np.minimum(1, t / 0.6) * np.minimum(1, (DUR - t) / 1.0), 0, v)

# melodía: curiosidad, persecución, suspenso, silencio al tragar, final contento
for tt, n in [(0, 69), (0.25, 72), (0.5, 76), (0.75, 81), (1.1, 79), (1.5, 76), (1.7, 79), (1.9, 81), (2.1, 84), (2.3, 88), (2.55, 86), (2.8, 84), (3.0, 81), (3.2, 79), (3.4, 76), (3.7, 72), (4.0, 76), (4.4, 81), (4.75, 80), (5.0, 81), (5.15, 80), (5.3, 81), (5.42, 80)]:
    pon(kalimba(n), tt, 0.2, 0.25 * np.sin(tt * 3))
for tt, n in [(6.75, 72), (6.95, 69), (7.15, 65), (7.35, 60), (9.35, 72), (9.5, 76), (9.65, 79), (9.8, 84), (10.1, 81), (10.3, 84), (10.5, 88), (10.8, 84), (10.8, 76), (10.8, 69)]:
    pon(kalimba(n, 0.8 if tt < 9 else 1.8), tt, 0.21, 0.25 * np.sin(tt * 3))

# acciones
pon(nado(0.5, 500, 3500), 0.15, 0.12, -0.6)
pon(voz([420, 760], 0.2), 0.62, 0.16, -0.3)
pon(nado(0.9), 1.4, 0.5, -0.3)
pon(nado(0.8), 2.05, 0.4, 0.5)
pon(nado(0.9), 2.7, 0.42, -0.2)
pon(nado(0.7), 3.5, 0.34, 0)
pon(voz([620, 700, 900], 0.3), 4.35, 0.12)
pon(nado(0.45, 120, 500), 5.05, 0.4)
pon(nado(0.4, 300, 2600), COME - 0.24, 0.8)
tt = eje(0.32)
pon(np.sin(2 * np.pi * np.cumsum(190 * np.exp(-tt * 9) + 55) / SR) * np.exp(-tt * 9), COME, 0.75)
for i in range(12):
    pon(burbuja(500 + 700 * rng.random()), COME + 0.06 + i * 0.05, 0.13, rng.uniform(-0.6, 0.6))
# trago
g = eje(0.3)
pon(np.sin(2 * np.pi * np.cumsum(np.interp(g, [0, 0.1, 0.18, 0.3], [330, 130, 260, 90])) / SR) * np.sin(np.pi * g / 0.3), 6.7, 0.5)
# hipo
pon(voz([380, 1150], 0.12), HIPO, 0.42)
for i in range(6):
    pon(burbuja(800 + 160 * i, 0.07), HIPO + 0.08 + i * 0.055, 0.17, rng.uniform(-0.5, 0.5))
pon(voz([700, 560], 0.16), 8.7, 0.1)
# risa
for i in range(6):
    pon(voz([900 - 25 * i, 690 - 25 * i], 0.1, 0.02), 9.42 + i * 0.135, 0.24)
pon(voz([640, 980], 0.2), 10.35, 0.2)
for i in range(26):
    pon(burbuja(420 + 900 * rng.random(), 0.06), rng.uniform(0, DUR - 0.2), 0.035, rng.uniform(-0.8, 0.8))

x = np.stack([L, R], 1)
eco = np.zeros_like(x)
for d, k in [(0.11, 0.24), (0.19, 0.17), (0.31, 0.11), (0.47, 0.06)]:
    n = int(d * SR)
    eco[n:] += x[:-n, ::-1] * k
x = np.tanh((x + eco) * 1.1)
x *= 0.8 / np.abs(x).max() * np.minimum(1, (DUR - t) / 0.35)[:, None]
sal = Path(__file__).resolve().parent.parent / 'public/audio/demo-ajolote.mp3'
with tempfile.NamedTemporaryFile(suffix='.raw') as f:
    f.write((x * 32767).astype('<i2').tobytes())
    f.flush()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', f.name, '-b:a', '192k', str(sal)], check=True)
