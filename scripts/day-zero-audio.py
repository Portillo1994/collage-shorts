#!/usr/bin/env python3
"""Audio de «Day Zero»: la voz se coloca sobre los tiempos del track; la música se apaga al llegar «la hora», hay silencio y regresa de golpe.

Sale public/audio/day-zero.mp3 (voz), public/audio/day-zero-musica.mp3 (música ya agachada) y videos/day-zero.timing.json.
Uso: python3 scripts/day-zero-audio.py [--corto]   (numpy, scipy y ffmpeg)
--corto: versión de 35 s (scripts/day-zero-corto.py), sin «Lazarus» ni «Tulum» y con el apagón en el segundo 20; sale con el nombre day-zero-corto.
"""
import json, subprocess, sys
import numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt

SR = 48000
BPM = 120.0           # medido en el track
FIRST = 0.060         # segundo del track donde pega el primer kick
T = 60 / BPM
BEATS = 88            # 22 compases
FUENTE = 'public/audio/fuente/'
# (escena, desde, hasta en la toma de voz, tiempo del track en que entra)
SEG = [
    ('gancho', 0.00, 2.50, 0), ('fiesta', 3.09, 7.82, 6), ('fecha', 8.33, 13.10, 16), ('mayas', 13.66, 17.98, 26),
    ('lazarus', 18.58, 23.30, 35), ('nombre', 23.87, 28.70, 45), ('hora', 29.30, 30.16, 55), ('negro', 30.64, 31.68, 61.75),
    ('drop', 32.19, 33.40, 66), ('tulum', 34.00, 37.60, 70), ('proxima', 38.11, 40.00, 78), ('cierre', 40.57, 42.72, 83),
]
# la música baja desde que «llegó la hora», calla en el apagón y vuelve en el drop
FADE, NEGRO, DROP = 55, 60, 64
SALTO = 0             # tiempos del track que se saltan durante el apagón (no se oye el corte)
NAME = 'day-zero'
if '--corto' in sys.argv:
    NAME, BEATS, FADE, NEGRO, DROP, SALTO = 'day-zero-corto', 70, 35, 40, 44, 20
    ENTRA = {'gancho': 0, 'fiesta': 6, 'fecha': 16, 'mayas': 26, 'hora': 35, 'negro': 41.75, 'drop': 46, 'quien': 48.3, 'nombre': 50, 'proxima': 60, 'cierre': 65}
    SEG = sorted([(sid, a, z, ENTRA[sid]) for sid, a, z, _ in SEG + [('quien', 18.58, 19.42, 0)] if sid in ENTRA], key=lambda x: x[3])


def load(path, ch):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', str(ch), '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, ch).astype(np.float64)


def save(path, x):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', str(x.shape[1]), '-i', '-', '-b:a', '224k', path],
                   input=x.astype(np.float32).tobytes(), check=True)


db = lambda v: 10 ** (v / 20)
sos = lambda n, f, kind: butter(n, f, kind, fs=SR, output='sos')
N = round(BEATS * T * SR)
clock = np.arange(N) / SR
b = clock / T

# ---- voz
src = sosfiltfilt(sos(2, 75, 'high'), load(FUENTE + 'day-zero-voz.mp3', 1)[:, 0])
voice, active = np.zeros(N), np.zeros(N)
words, out = json.load(open('videos/day-zero.words.json')), []
for sid, a, z, beat in SEG:
    s = src[int(a * SR):int(z * SR)].copy()
    f = int(0.012 * SR)
    s[:f] *= np.linspace(0, 1, f); s[-f:] *= np.linspace(1, 0, f)
    at = beat * T
    i = round(at * SR)
    voice[i:i + len(s)] += s
    active[i:i + len(s)] = 1
    for w in words:
        # la «y» de «y el mundo siguió» quedó marcada sobre la pausa: manda el final de la palabra
        end = w['end'] - 0.02
        if a <= end < z:
            out.append({'scene': sid, 'word': w['word'], 'start': round(at + max(0, w['start'] - a), 3), 'end': round(at + w['end'] - a, 3)})
assert len(out) == len(words) or SALTO, (len(out), len(words))
voice /= np.abs(voice).max()
env = np.sqrt(sosfilt(sos(1, 12, 'low'), voice ** 2).clip(1e-9))
voice *= np.minimum(1, (env / db(-20)) ** (-1 + 1 / 2.5))
voice *= 0.89 / np.abs(voice).max()

# ---- música
m = load(FUENTE + 'day-zero-track.mp3', 2)[round(FIRST * SR):]
if SALTO:
    corte = round((NEGRO + DROP) / 2 * T * SR)
    m = np.concatenate([m[:corte], m[corte + round(SALTO * T * SR):]])
m = m[:N]
dark = sosfiltfilt(sos(3, 420, 'low'), m, axis=0)          # como oída desde afuera
thin = sosfiltfilt(sos(3, 900, 'high'), m, axis=0)
q = np.interp(b, [FADE, FADE + 1.5, DROP - 0.01, DROP], [0, 1, 1, 0])[:, None]
arr = m * (1 - q) + thin * q
fade = np.interp(b, [FADE + 2, NEGRO - 0.03, NEGRO, DROP - 0.004, DROP], [1, 0.45, 0, 0, 1])
arr *= fade[:, None]
fill = np.interp(b, [24, 24.05, 26, 26.03], [0, 1, 1, 0])[:, None]   # antes de «pero no»: se tapa y regresa
arr = arr * (1 - fill) + dark * fill

hold, lvl = np.zeros(N), 0.0
up, down = 1 - np.exp(-1 / (0.05 * SR / 48)), 1 - np.exp(-1 / (0.38 * SR / 48))
for j in range(0, N, 48):
    target = active[min(N - 1, j + int(0.09 * SR))]
    lvl += (target - lvl) * (up if target > lvl else down)
    hold[j:j + 48] = lvl
hold[clock < 0.3] = 1                                      # la voz abre en el cuadro 0
mid = sosfiltfilt(sos(2, [1200, 4200], 'band'), arr, axis=0)
arr = arr - mid * (1 - db(-6)) * hold[:, None]
arr *= db(-6.0 - 12.5 * hold)[:, None]

# cuenta 3-2-1 (tres golpes graves), corte y golpe del regreso
rng = np.random.default_rng(7)
noise = sosfilt(sos(2, [1500, 9000], 'band'), rng.standard_normal(N))
for k in (NEGRO - 3, NEGRO - 2, NEGRO - 1):
    d = np.clip(clock - k * T, 0, None) * (b >= k)
    arr += (np.sin(2 * np.pi * (58 * d + 70 * (1 - np.exp(-d * 22)) / 22)) * np.exp(-d * 9) * (b >= k) * 0.42)[:, None]
arr[(b >= NEGRO) & (b < DROP)] *= 0
u = np.clip((b - (DROP - 1.2)) / 1.2, 0, 1) * (b < DROP)
arr += (noise * u ** 3 * 0.10)[:, None]
d = np.clip(clock - DROP * T, 0, None) * (b >= DROP)
arr += ((np.sin(2 * np.pi * (42 * d + 55 * (1 - np.exp(-d * 9)) / 9)) * 0.30 * np.exp(-d * 2.6) + noise * np.exp(-d * 2.2) * 0.10) * (b >= DROP))[:, None]
arr = np.tanh(arr * 1.02) / 1.02

save(f'public/audio/{NAME}.mp3', np.stack([voice, voice], 1))
save(f'public/audio/{NAME}-musica.mp3', arr)
json.dump({'bpm': BPM, 'beats': BEATS, 'scenes': {s[0]: s[3] for s in SEG}, 'fade': FADE, 'negro': NEGRO, 'drop': DROP, 'words': out},
          open(f'videos/{NAME}.timing.json', 'w'), ensure_ascii=False, indent=0)
r = lambda x, a, z: 20 * np.log10(np.sqrt((x[int(a * SR):int(z * SR)] ** 2).mean()) + 1e-9)
for sid, a, z, beat in SEG:
    print(f'{sid:8} {beat * T:5.1f}–{beat * T + z - a:5.2f}  voz {r(voice, beat * T, beat * T + z - a):.1f}  música {r(arr[:, 0], beat * T, beat * T + z - a):.1f}')
print(f'apagón {r(arr[:, 0], NEGRO * T + 0.05, NEGRO * T + 1.3):.0f}  drop solo {r(arr[:, 0], DROP * T, DROP * T + 0.9):.1f}  cola {r(arr[:, 0], BEATS * T - 0.3, BEATS * T):.1f}')
