#!/usr/bin/env python3
"""Música de «Momentos incómodos de un DJ»: la pista de Maccabi House se frena como tornamesa en la pausa, queda casi silencio y regresa de golpe.
Sale public/audio/dj-incomodo-musica.mp3. Uso: python3 scripts/dj-incomodo-audio.py  (numpy, scipy, ffmpeg)"""
import subprocess
import numpy as np
from scipy.signal import butter, sosfilt

SR, T, FIRST = 48000, 60 / 122.04, 0.062
PAUSA, DROP, FIN = 43, 52, 64
raw = subprocess.run("ffmpeg -v error -i public/audio/fuente/maccabi-house-track.mp3 -ac 2 -ar 48000 -f f32le -".split(), capture_output=True, check=True).stdout
m = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(float)[round(FIRST * SR):]
s = lambda b: round(b * T * SR)
N = s(FIN)
out = np.zeros((N, 2))
out[:s(PAUSA)] = m[:s(PAUSA)]
# freno: la velocidad cae a 0 en 0.42 s
n = round(0.42 * SR)
pos = s(PAUSA) + np.cumsum((1 - np.arange(n) / n) ** 1.3)
for c in (0, 1):
    out[s(PAUSA):s(PAUSA) + n, c] = np.interp(pos, np.arange(len(m)), m[:, c]) * (1 - (np.arange(n) / n) ** 3)
# aire del lugar: el ruido de la gente en silencio, muy abajo
rng = np.random.default_rng(3)
aire = sosfilt(butter(2, [180, 1400], "band", fs=SR, output="sos"), rng.standard_normal(N))
k = np.interp(np.arange(N) / SR / T, [PAUSA, PAUSA + 1.5, DROP - 0.1, DROP], [0, 1, 1, 0])
out += (aire * k * 0.012)[:, None]
# regreso: entra en el tiempo 52 de la pista (inicio de compás) con golpe grave y platillo
out[s(DROP):] = m[s(DROP):N]
d = np.arange(N - s(DROP)) / SR
boom = np.sin(2 * np.pi * (42 * d + 55 * (1 - np.exp(-d * 9)) / 9)) * np.exp(-d * 2.6)
plat = sosfilt(butter(2, [1500, 9000], "band", fs=SR, output="sos"), rng.standard_normal(len(d))) * np.exp(-d * 2.2)
out[s(DROP):] += (boom * 0.3 + plat * 0.1)[:, None]
out[:240] *= np.linspace(0, 1, 240)[:, None]
out = np.tanh(out * 0.75)
subprocess.run("ffmpeg -v error -y -f f32le -ar 48000 -ac 2 -i - -b:a 224k public/audio/dj-incomodo-musica.mp3".split(), input=out.astype(np.float32).tobytes(), check=True)
print(f"{N / SR:.2f} s")
