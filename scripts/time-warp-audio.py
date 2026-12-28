"""Audio de «¿Fuiste al primer Time Warp de México?»: la voz se coloca sobre los tiempos y la música (techno original, sintetizado aquí) se arregla alrededor.

Sale public/audio/time-warp.mp3 (voz), public/audio/time-warp-musica.mp3 (música ya agachada bajo la voz)
y videos/time-warp.timing.json (palabras y escenas en segundos del video). Uso: python3 scripts/time-warp-audio.py
Necesita numpy, scipy y ffmpeg.
"""
import json
import subprocess

import numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt

SR, BPM = 48000, 128
T = 60 / BPM
BEATS = 88  # 22 compases: termina en compás y puede repetirse
SOLO, GOLPE = 52, 64  # la música se va al terminar «¿Y la fiesta?» y regresa con el nombre
VIEJO = 36  # desde aquí suena la noche del 2000

# (escena, desde, hasta en la toma de voz, tiempo musical en que entra)
SEG = [
    ('gancho', 0.00, 2.10, 0), ('gancho', 2.66, 3.40, 5), ('gancho', 3.79, 5.49, 7),
    ('anuncio', 5.92, 8.12, 11.5), ('anuncio', 8.41, 10.98, 16.5),
    ('volante', 11.42, 15.11, 23), ('volante', 15.48, 17.22, 31.5),
    ('disco', 17.63, 18.23, 36), ('disco', 18.59, 24.05, 38),
    ('solo', 24.50, 25.17, 50.5), ('solo', 25.58, 27.40, 53), ('solo', 27.70, 28.96, 57),
    ('regreso', 29.52, 30.94, 60.5), ('regreso', 30.99, 32.51, 65), ('regreso', 32.91, 34.01, 69), ('regreso', 34.41, 35.92, 72),
    ('cierre', 36.33, 37.77, 76), ('cierre', 38.13, 40.74, 80),
]
N = round(BEATS * T * SR)
clock = np.arange(N) / SR
beat = clock / T
db = lambda v: 10 ** (v / 20)
rng = np.random.default_rng(21)


def load(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)


def save(path, x):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-b:a', '224k', path], input=x.astype(np.float32).tobytes(), check=True)


# ---------------------------------------------------------------- voz
take = sosfiltfilt(butter(2, 75, 'high', fs=SR, output='sos'), load('public/audio/fuente/time-warp-voz.mp3'))
voice, active, words = np.zeros(N), np.zeros(N), []
for sid, a, b, at in SEG:
    s = take[int(a * SR):int(b * SR)].copy()
    f = int(0.012 * SR)
    s[:f] *= np.linspace(0, 1, f)
    s[-f:] *= np.linspace(1, 0, f)
    i = round(at * T * SR)
    voice[i:i + len(s)] += s
    active[i:i + len(s)] = 1
for w, a, b in json.load(open('videos/time-warp.words.json')):
    mid = (a + b) / 2
    sid, s0, s1, at = min(SEG, key=lambda s: max(s[1] - mid, mid - s[2], 0))
    words.append({'scene': sid, 'word': w, 'start': round(at * T + max(0, a - s0), 3), 'end': round(at * T + min(b, s1) - s0, 3)})
voice /= np.abs(voice).max()
env = np.sqrt(sosfilt(butter(1, 12, 'low', fs=SR, output='sos'), voice**2).clip(1e-9))
voice *= np.minimum(1, (env / db(-20)) ** (-1 + 1 / 2.5))
voice *= 0.89 / np.abs(voice).max()

# ---------------------------------------------------------------- sintetizador
pist = {k: np.zeros((N, 2)) for k in ('bombo', 'ritmo', 'bajo', 'notas', 'aire')}
eje = lambda d: np.arange(int(d * SR)) / SR
hz = lambda n: 440 * 2 ** ((n - 69) / 12)


def pon(p, x, b, vol=1.0, pan=0.0):
    i = int(round(b * T * SR))
    if 0 <= i < N:
        x = x[: N - i] * vol
        pist[p][i:i + len(x), 0] += x * np.sqrt((1 - pan) / 2)
        pist[p][i:i + len(x), 1] += x * np.sqrt((1 + pan) / 2)


def banda(x, lo, hi, o=2):
    return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)


def sierra(f, t, corte):
    """diente de sierra con el brillo cerrado en `corte` Hz (puede cambiar en el tiempo)"""
    out = np.zeros(len(t))
    for k in range(1, 40):
        if f * k > 11000:
            break
        out += np.sin(2 * np.pi * f * k * t) / k / np.sqrt(1 + (f * k / corte) ** 6)
    return out


def _bombo(duro):
    t = eje(0.36)
    x = np.sin(2 * np.pi * np.cumsum(47 + (190 if duro else 120) * np.exp(-t * 46)) / SR) * np.exp(-t * (8 if duro else 11))
    return np.tanh(x * (2.1 if duro else 1.4)) * 0.8 + 0.2 * rng.standard_normal(len(t)) * np.exp(-t * 500)


BOMBO = {k: _bombo(k) for k in (True, False)}
t_ = eje(0.22)
PALMA = banda(rng.standard_normal(len(t_)), 1100, 6500) * (sum(np.exp(-np.maximum(0, t_ - d) * 70) * (t_ >= d) for d in (0, 0.012, 0.024)) * 0.4 + np.exp(-t_ * 18) * 0.4)
t_ = eje(0.14)
ABIERTO = sosfilt(butter(3, 7500, 'high', fs=SR, output='sos'), rng.standard_normal(len(t_))) * np.exp(-t_ * 24)
CERRADO = ABIERTO * np.exp(-t_ * 60)
RAIZ = [33, 33, 33, 36, 33, 33, 31, 29]  # la menor, cambia cada compás


def acorde(ns, d, corte, k):
    t = eje(d)
    return sum(sierra(hz(n) * q, t, corte) for n in ns for q in (0.995, 1.005)) * np.exp(-t * k) / len(ns)


ACIDO = [0, 0, 12, 0, 3, 0, 12, 10, 0, 7, 0, 12, 0, 3, 15, 12]
for i in range(BEATS):
    r = RAIZ[(i // 4) % 8]
    solo, viejo = SOLO <= i < GOLPE, VIEJO <= i < SOLO
    if solo:
        continue
    lleno = i >= GOLPE
    calla = i in (22, 35)  # respiros de un tiempo antes de cada sala nueva
    if not calla:
        pon('bombo', BOMBO[not viejo], i, 0.9)
    pon('ritmo', ABIERTO, i + 0.5, 0.34 if viejo else 0.42, 0.15)
    for q in (0.25, 0.75):
        pon('ritmo', CERRADO, i + q, 0.3, -0.3)
    if i % 2:
        pon('ritmo', PALMA, i, 0.5 if viejo else 0.36)
    if viejo:
        # 2000: línea ácida que se abre poco a poco
        for q in range(4):
            n = (i * 4 + q) % 16
            t = eje(0.13)
            c = 420 + 1900 * (i - VIEJO + q / 4) / (SOLO - VIEJO)
            x = sierra(hz(r + 12 + ACIDO[n]), t, c * (0.5 + 1.2 * np.exp(-0.7 * (n % 3)))) * np.exp(-t * 9) * np.minimum(1, (0.13 - t) * 80)
            pon('notas', np.tanh(x * 1.8), i + q / 4, 0.2, 0.2 * np.sin(n))
        t = eje(0.2)
        pon('bajo', np.tanh(sierra(hz(r), t, 260) * 1.6) * np.exp(-t * 6) * np.minimum(1, (0.2 - t) * 60), i + 0.5, 0.6)
    else:
        # 2026: bajo corrido entre bombos y golpes de acorde
        for q in (0.25, 0.5, 0.75):
            t = eje(0.115)
            pon('bajo', np.tanh(sierra(hz(r), t, 330 if lleno else 230) * 1.9) * np.exp(-t * 7) * np.minimum(1, (0.115 - t) * 90), i + q, 0.62)
        pat = {0: (0, 0.75), 1: (0.5,), 2: (0.25,), 3: (0, 0.5)}[i % 4]
        for q in pat:
            x = acorde([r + 24, r + 27, r + 31, r + 36][: 4 if lleno else 3], 0.3, 3600 if lleno else 1300 + 1200 * min(1, i / 22), 11)
            pon('notas', x, i + q, 0.3 if lleno else 0.24, 0.1)
            for e in (1, 2):  # eco
                pon('notas', x, i + q + 0.75 * e, 0.09 / e, 0.6 * (-1) ** e)
        if lleno:
            for q, n in ((0, 0), (0.75, 3), (1.5, 7), (2.25, 10), (3, 12), (3.5, 7)):
                if i % 4 == 0:
                    t = eje(0.3)
                    pon('notas', sierra(hz(r + 48 + n), t, 5200) * np.exp(-t * 10), i + q, 0.1, -0.25)

# ---- la bodega casi vacía: bombo lejano detrás de un muro, una nota larga y cuatro pasos
muro = butter(2, 150, 'low', fs=SR, output='sos')
for i in range(SOLO + 1, GOLPE - 3):
    pon('bombo', sosfilt(muro, BOMBO[False]), i, 0.34 * (1 - (i - SOLO) / 26))
t = eje((GOLPE - SOLO) * T)
col = sum(np.sin(2 * np.pi * hz(n) * t + n) * (0.6 + 0.4 * np.sin(2 * np.pi * (0.13 + 0.02 * j) * t + j)) for j, n in enumerate((45, 52, 57, 60, 64))) / 5
pon('aire', col * np.minimum(1, t / 0.5) * np.interp(t / T, [0, 8, 12], [1, 1, 0.15]), SOLO, 0.34)
for i, n in ((53, 72), (54.5, 76), (56, 71), (57.5, 69)):  # campanita con eco, sola
    x = eje(0.7)
    for e in range(4):
        pon('notas', np.sin(2 * np.pi * hz(n) * x + 1.6 * np.sin(2 * np.pi * hz(n) * 2 * x) * np.exp(-x * 9)) * np.exp(-x * 6), i + e * 0.75, 0.15 * 0.5**e, 0.7 * (-1) ** e)

# ---- subidas y golpes
ruido = rng.standard_normal(N)
agudo, medio = banda(ruido, 3500, 13000), banda(ruido, 700, 3500)
for fin, dur, vol in ((23, 1.5, 0.10), (36, 4, 0.16), (GOLPE, 6, 0.30)):
    u = np.clip((beat - (fin - dur)) / dur, 0, 1) * (beat < fin)
    tono = np.sin(2 * np.pi * np.cumsum(200 * 2 ** (2.4 * u)) / SR)
    pist['aire'] += ((agudo * u**3 + medio * u**2 * 0.6 + tono * u**2 * 0.35) * vol)[:, None]
for q in np.arange(GOLPE - 3.5, GOLPE - 0.6, 0.25):
    pon('ritmo', PALMA, q, 0.12 + 0.3 * (q - GOLPE + 3.5) / 3)
for i, vol in ((0, 0.10), (23, 0.14), (36, 0.2), (GOLPE, 0.34)):
    d = np.clip(clock - i * T, 0, None) * (beat >= i)
    k = beat >= i
    pist['aire'] += (k * (agudo * np.exp(-d * 2.3) * vol + np.sin(2 * np.pi * (40 * d + 60 * (1 - np.exp(-d * 9)) / 9)) * np.exp(-d * 2.8) * vol * 1.5))[:, None]
# gente que grita con el golpe
d = np.clip(clock - GOLPE * T, 0, None) * (beat >= GOLPE)
grito = sum(banda(ruido, f, f * 1.3) * (1 + 0.4 * np.sin(2 * np.pi * q * clock + q)) for f, q in ((750, 1.3), (1150, 2.1), (1750, 0.8)))
pist['aire'] += (grito * np.exp(-d * 1.1) * np.minimum(1, d * 12) * (beat >= GOLPE) * 0.24)[:, None]

# el bombo agacha todo lo demás
f = beat - np.floor(beat)
baja = np.where((beat >= SOLO) & (beat < GOLPE), 1, 1 - 0.75 * np.exp(-f * T * 10))
mus = pist['bombo'] + pist['ritmo'] * 0.8 + (pist['bajo'] + pist['notas']) * baja[:, None] + pist['aire'] * (0.4 + 0.6 * baja[:, None])

# ---- agacharse bajo la voz: rápido al bajar, lento al volver; el golpe suena entero
hold, lvl = np.zeros(N), 0.0
up, down = 1 - np.exp(-1 / (0.05 * SR / 48)), 1 - np.exp(-1 / (0.38 * SR / 48))
for j in range(0, N, 48):
    target = active[min(N - 1, j + int(0.09 * SR))]
    lvl += (target - lvl) * (up if target > lvl else down)
    hold[j:j + 48] = lvl
mid = sosfiltfilt(butter(2, [1200, 4200], 'band', fs=SR, output='sos'), mus, axis=0)
mus = mus - mid * (1 - db(-6)) * hold[:, None]
en_solo = ((beat >= SOLO) & (beat < GOLPE - 3)).astype(float)
mus *= (0.8 / np.percentile(np.abs(mus), 99.9)) * db(-3.5 - 12.0 * hold + 7.0 * en_solo * hold)[:, None]
mus = np.tanh(mus)

save('public/audio/time-warp.mp3', np.stack([voice, voice], 1))
save('public/audio/time-warp-musica.mp3', mus)
esc = {}
for sid, _, _, at in SEG:
    esc.setdefault(sid, at)
json.dump({'bpm': BPM, 'beats': BEATS, 'scenes': esc, 'break': SOLO, 'drop': GOLPE, 'words': words}, open('videos/time-warp.timing.json', 'w'), ensure_ascii=False, indent=0)
print(f'{BEATS * T:.2f} s;', ', '.join(f'{k} {v * T:.2f}' for k, v in esc.items()))
