#!/usr/bin/env python3
"""Audio de «Maccabi House en Teotihuacán»: la voz se coloca sobre los tiempos del track y la música se arregla alrededor.

Sale public/audio/maccabi-house.mp3 (voz), public/audio/maccabi-house-musica.mp3 (música ya agachada bajo la voz)
y videos/maccabi-house.timing.json (palabras y escenas en segundos del video). Uso: python3 scripts/maccabi-audio.py
Necesita numpy, scipy y ffmpeg.
"""
import json, subprocess
import numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt

SR = 48000
BPM = 122.04          # medido en el track (se pidieron 122)
FIRST = 0.062         # segundo del track donde pega el primer kick
T = 60 / BPM
BEATS = 88            # 22 compases: termina en compás y puede repetirse
FUENTE = 'public/audio/fuente/'

# (escena, desde, hasta en la toma de voz, tiempo del track en que entra). El gancho se regrabó aparte: maccabi-house-gancho.mp3
SEG = [
    ('gancho', 0.00, 3.98, 0), ('plan', 5.28, 8.30, 9), ('origen', 8.80, 11.42, 17), ('djs', 11.90, 17.02, 23),
    ('gira', 17.52, 20.48, 34), ('lugar', 20.95, 24.42, 41), ('frio', 24.88, 30.36, 49), ('sol', 30.86, 31.90, 61),
    ('globos', 32.02, 34.80, 70), ('fiesta', 35.14, 37.28, 76), ('cierre', 37.90, 40.60, 81),
]
BREAK, DROP = 48, 64  # tiempos: sin kick de 48 a 64; el drop cae en 64


def load(path, ch):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', str(ch), '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, ch).astype(np.float64)


def save(path, x):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', str(x.shape[1]), '-i', '-', '-b:a', '224k', path],
                   input=x.astype(np.float32).tobytes(), check=True)


db = lambda v: 10 ** (v / 20)
N = round(BEATS * T * SR)
clock = np.arange(N) / SR

# ---- voz
takes = {k: sosfiltfilt(butter(2, 75, 'high', fs=SR, output='sos'), load(FUENTE + f'maccabi-house-{k}.mp3', 1)[:, 0]) for k in ('voz', 'gancho')}
voice, active = np.zeros(N), np.zeros(N)
palabras, out = json.load(open('videos/maccabi-house.words.json')), []
for sid, a, b, beat in SEG:
    hook = sid == 'gancho'
    s = takes['gancho' if hook else 'voz'][int(a * SR):int(b * SR)].copy()
    f = int(0.012 * SR)
    s[:f] *= np.linspace(0, 1, f); s[-f:] *= np.linspace(1, 0, f)
    at = beat * T
    i = round(at * SR)
    voice[i:i + len(s)] += s
    active[i:i + len(s)] = 1
    for w in palabras['gancho' if hook else 'resto']:
        # cada palabra va al tramo que queda más cerca de su centro («y» quedó marcada sobre la pausa del corte)
        mid = (w['start'] + w['end']) / 2
        if hook or min(SEG[1:], key=lambda s: max(s[1] - mid, mid - s[2], 0) + (0.2 if w['word'] == 'y' and s[0] == 'sol' else 0))[0] == sid:
            out.append({'scene': sid, 'word': w['word'], 'start': round(max(at, at + w['start'] - a), 3), 'end': round(at + w['end'] - a, 3)})
total = sum(map(len, palabras.values()))
assert len(out) == total, (len(out), total)

# compresor suave de la voz (3:1 sobre −24 dBFS, ya normalizada)
voice /= np.abs(voice).max()
env = np.sqrt(sosfilt(butter(1, 12, 'low', fs=SR, output='sos'), voice ** 2).clip(1e-9))
voice *= np.minimum(1, (env / db(-20)) ** (-1 + 1 / 2.5))
voice *= 0.89 / np.abs(voice).max()

# ---- música: 22 compases del track, desde su primer kick
m = load(FUENTE + 'maccabi-house-track.mp3', 2)
m = m[round(FIRST * SR):][:N]
b = clock / T
brk = np.interp(b, [BREAK - 0.05, BREAK, DROP - 0.02, DROP], [0, 1, 1, 0])
nokick = sosfiltfilt(butter(4, 330, 'high', fs=SR, output='sos'), m, axis=0)
thin = sosfiltfilt(butter(3, 1400, 'high', fs=SR, output='sos'), m, axis=0)
k = np.interp(b, [BREAK, DROP - 1], [0, 1])[:, None]      # se va adelgazando hasta el drop
arr = m * (1 - brk[:, None]) + (nokick * (1 - 0.7 * k) + thin * 0.7 * k) * brk[:, None]
# redoble corto (relleno) antes de «Fue en Teotihuacán»
fill = np.interp(b, [38, 38.05, 40, 40.03], [0, 1, 1, 0])[:, None]
arr = arr * (1 - fill) + nokick * fill

# agacharse bajo la voz: rápido al bajar, lento al volver; el drop suena entero
hold = np.zeros(N)
lvl, up, down = 0.0, 1 - np.exp(-1 / (0.05 * SR / 48)), 1 - np.exp(-1 / (0.38 * SR / 48))
for j in range(0, N, 48):
    target = active[min(N - 1, j + int(0.09 * SR))]
    lvl += (target - lvl) * (up if target > lvl else down)
    hold[j:j + 48] = lvl
mid = sosfiltfilt(butter(2, [1200, 4200], 'band', fs=SR, output='sos'), arr, axis=0)
arr = arr - mid * (1 - db(-6)) * hold[:, None]             # hueco para las consonantes
arr *= db(-4.5 - 12.0 * hold + 9.0 * brk * hold)[:, None]

# subida de ruido y golpe del drop
rng = np.random.default_rng(7)
u = np.clip((b - (DROP - 6)) / 6, 0, 1) * (b < DROP)
noise = sosfilt(butter(2, [1500, 9000], 'band', fs=SR, output='sos'), rng.standard_normal(N))
roll = 0.5 + 0.5 * np.exp(-((b * np.where(b < DROP - 2, 2, 4)) % 1) * 5)
arr += (noise * u ** 2.2 * roll * 0.16)[:, None]
d = np.clip(clock - DROP * T, 0, None) * (b >= DROP)
boom = np.sin(2 * np.pi * (42 * d + 55 * (1 - np.exp(-d * 9)) / 9)) * np.exp(-d * 2.6) * (b >= DROP)
crash = noise * np.exp(-d * 2.2) * (b >= DROP)
arr += (boom * 0.30 + crash * 0.10)[:, None]
arr = np.tanh(arr * 1.02) / 1.02

save('public/audio/maccabi-house.mp3', np.stack([voice, voice], 1))
save('public/audio/maccabi-house-musica.mp3', arr)
json.dump({'bpm': BPM, 'beats': BEATS, 'scenes': {s[0]: s[3] for s in SEG}, 'break': BREAK, 'drop': DROP, 'words': out},
          open('videos/maccabi-house.timing.json', 'w'), ensure_ascii=False, indent=0)
print(f'{BEATS * T:.2f} s;', ', '.join(f'{s[0]} {s[3] * T:.2f}' for s in SEG))
