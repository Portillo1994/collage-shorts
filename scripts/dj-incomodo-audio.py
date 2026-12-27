#!/usr/bin/env python3
"""Música de «Momentos incómodos de un DJ»: la pista de Maccabi House se frena como tornamesa en la pausa, queda casi silencio y regresa de golpe.
La voz se corta en frases (TROZOS de dj-incomodo.py), se empareja y la música baja mientras habla.
Salen public/audio/dj-incomodo.mp3 (voz) y dj-incomodo-musica.mp3. Uso: python3 scripts/dj-incomodo-audio.py  (numpy, scipy, ffmpeg)"""
import json
import subprocess
import sys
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

# ---- voz: pasa altos, compresor suave y volumen parejo; cada frase en su segundo
trozos = json.loads(subprocess.run([sys.executable, "scripts/dj-incomodo.py", "--voz"], capture_output=True, check=True).stdout)
filtro = "highpass=f=85,acompressor=threshold=-24dB:ratio=2.6:attack=6:release=120:makeup=2,equalizer=f=3200:t=q:w=1:g=2,loudnorm=I=-15:TP=-1.5:LRA=7"
v = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", "public/audio/fuente/dj-incomodo-voz.mp3", "-af", filtro, "-ac", "1", "-ar", "48000", "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).astype(float)
voz, habla = np.zeros(N), np.zeros(N)
for a, b, p in trozos:
    x = v[round(a * SR):round(b * SR)].copy()
    f = round(0.02 * SR)
    x[:f] *= np.linspace(0, 1, f)
    x[-f:] *= np.linspace(1, 0, f)
    i = round(p * SR)
    x = x[:N - i]
    voz[i:i + len(x)] += x
    habla[i:i + len(x)] = 1
# la música baja un poco antes de cada frase y sube despacio; en huecos cortos no sube. El freno y el regreso casi no se tocan
paso = SR // 100
h = habla[:N // paso * paso].reshape(-1, paso).max(1)
g = np.array([h[max(0, i - 25):i + 9].max() for i in range(len(h))])
nivel, y = np.empty(len(g)), 1.0
for i, q in enumerate(g):
    y += (1 - 0.74 * q - y) * (0.22 if q else 0.07)
    nivel[i] = y
golpe = (np.arange(len(g)) / 100 >= DROP * T) & (np.arange(len(g)) / 100 < DROP * T + 0.28)
nivel[golpe] = 1
freno = (np.arange(len(g)) / 100 >= PAUSA * T - 0.03) & (np.arange(len(g)) / 100 < PAUSA * T + 0.44)
nivel[freno] = 0.62  # el frenón es el sonido del chiste: tiene que oírse sobre la voz
out *= np.interp(np.arange(N), np.arange(len(nivel)) * paso, nivel)[:, None]


def guarda(x, f, canales, kb):
    subprocess.run(f"ffmpeg -v error -y -f f32le -ar 48000 -ac {canales} -i - -b:a {kb}k {f}".split(), input=x.astype(np.float32).tobytes(), check=True)


guarda(out, "public/audio/dj-incomodo-musica.mp3", 2, 224)
guarda(voz, "public/audio/dj-incomodo.mp3", 1, 160)
print(f"{N / SR:.2f} s, voz {habla.mean():.0%} del tiempo")
