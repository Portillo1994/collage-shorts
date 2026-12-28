"""Audio de «¿Odias a la gente parada detrás del DJ?»: la voz va sobre los tiempos y la música (afro house original, sintetizado aquí) se arregla alrededor.

Sale public/audio/black-coffee.mp3 (voz), public/audio/black-coffee-musica.mp3 (música ya agachada bajo la voz)
y videos/black-coffee.timing.json (palabras y escenas en segundos del video). Uso: python3 scripts/black-coffee-audio.py
Necesita numpy, scipy y ffmpeg.
"""
import json
import subprocess

import numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt

SR, BPM = 48000, 120
T = 60 / BPM
BEATS = 88  # 22 compases: termina en compás y puede repetirse
JALON, GUARDIA, SENTENCIA = 27, 32, 42  # la USB, llega seguridad, «¡lo corrieron!»
REGRESA, OTRA, DUDA, TOCA, CIERRE = 47, 50.5, 65, 76, 80

# (escena, desde, hasta en la toma de voz, tiempo musical en que entra)
SEG = [
    ('gancho', 0.00, 2.38, 0), ('gancho', 2.51, 4.15, 5),
    ('dubai', 4.27, 5.55, 9), ('dubai', 5.68, 6.22, 11.75), ('dubai', 6.36, 7.99, 13.5), ('dubai', 8.10, 9.93, 17),
    ('usb', 10.06, 11.91, 21.5), ('usb', 12.01, 13.08, 25), ('usb', 13.24, 15.33, 27.5),
    ('codo', 15.45, 16.37, 32.5), ('codo', 16.52, 17.69, 34.5),
    ('internet', 17.80, 19.43, 38), ('internet', 19.58, 20.63, 41.75),
    ('regresa', 20.75, 22.04, 45),
    ('otra', 22.17, 23.52, 51), ('otra', 23.65, 24.64, 54), ('otra', 24.77, 25.68, 56.5), ('otra', 25.81, 27.03, 58.75), ('otra', 27.14, 28.88, 61.25),
    ('duda', 29.00, 29.92, 65.5), ('duda', 30.05, 32.49, 68),
    ('regla', 32.60, 33.86, 73.25), ('regla', 33.98, 35.07, 76),
    ('cierre', 35.18, 35.59, 80), ('cierre', 35.72, 37.60, 81.5),
]
N = round(BEATS * T * SR)
clock = np.arange(N) / SR
beat = clock / T
db = lambda v: 10 ** (v / 20)
rng = np.random.default_rng(44)


def load(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)


def save(path, x):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-b:a', '224k', path], input=x.astype(np.float32).tobytes(), check=True)


# ---------------------------------------------------------------- voz
take = sosfiltfilt(butter(2, 75, 'high', fs=SR, output='sos'), load('public/audio/fuente/cabina-voz.mp3'))
voice, active, words = np.zeros(N), np.zeros(N), []
for sid, a, b, at in SEG:
    s = take[int(a * SR):int(b * SR)].copy()
    f = int(0.012 * SR)
    s[:f] *= np.linspace(0, 1, f)
    s[-f:] *= np.linspace(1, 0, f)
    i = round(at * T * SR)
    s = s[: N - i]
    voice[i:i + len(s)] += s
    active[i:i + len(s)] = 1
for w, a, b in json.load(open('videos/black-coffee.words.json')):
    mid = (a + b) / 2
    sid, s0, s1, at = min(SEG, key=lambda s: max(s[1] - mid, mid - s[2], 0))
    words.append({'scene': sid, 'word': w, 'start': round(at * T + max(0, a - s0), 3), 'end': round(at * T + min(b, s1) - s0, 3)})
voice /= np.abs(voice).max()
env = np.sqrt(sosfilt(butter(1, 12, 'low', fs=SR, output='sos'), voice**2).clip(1e-9))
voice *= np.minimum(1, (env / db(-20)) ** (-1 + 1 / 2.5))
voice *= 0.89 / np.abs(voice).max()

# ---------------------------------------------------------------- instrumentos
pist = {k: np.zeros((N, 2)) for k in ('bombo', 'ritmo', 'bajo', 'notas', 'aire')}
eje = lambda d: np.arange(int(d * SR)) / SR
hz = lambda n: 440 * 2 ** ((n - 69) / 12)
filtro = lambda x, lo, hi, o=2: sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)


def pon(p, x, b, vol=1.0, pan=0.0):
    i = int(round(b * T * SR))
    if 0 <= i < N:
        x = x[: N - i] * vol
        pist[p][i:i + len(x), 0] += x * np.sqrt((1 - pan) / 2)
        pist[p][i:i + len(x), 1] += x * np.sqrt((1 + pan) / 2)


t = eje(0.42)
BOMBO = np.tanh(1.5 * np.sin(2 * np.pi * np.cumsum(46 + 120 * np.exp(-t * 42)) / SR) * np.exp(-t * 8.5)) * 0.85 + 0.12 * rng.standard_normal(len(t)) * np.exp(-t * 450)
t = eje(0.09)
SEMILLA = filtro(rng.standard_normal(len(t)), 5200, 12500) * np.minimum(1, t * 90) * np.exp(-t * 52)
t = eje(0.2)
CHASQUIDO = filtro(rng.standard_normal(len(t)), 1300, 5200) * (np.exp(-t * 34) + 0.6 * np.exp(-np.maximum(0, t - 0.014) * 60) * (t >= 0.014))


def tambor(f0, d=0.3, seco=False):
    t = eje(d)
    x = np.sin(2 * np.pi * np.cumsum(f0 * (1 + 0.35 * np.exp(-t * 60))) / SR) * np.exp(-t * (26 if seco else 13))
    return x + 0.25 * filtro(rng.standard_normal(len(t)), 700, 3800) * np.exp(-t * 90)


CONGA = {'g': tambor(172), 'a': tambor(246, 0.22), 's': tambor(318, 0.12, True), 'b': tambor(98, 0.4)}


def madera(nota, d=0.5):
    """tecla de madera: fundamental y un armónico alto que se apaga rápido"""
    t = eje(d)
    f = hz(nota)
    return np.sin(2 * np.pi * f * t) * np.exp(-t * 9) + 0.45 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t * 34) + 0.12 * rng.standard_normal(len(t)) * np.exp(-t * 400)


def bajo(nota, d):
    t = eje(d)
    f = hz(nota)
    x = np.sin(2 * np.pi * f * t) + 0.5 * np.sin(4 * np.pi * f * t) + 0.22 * np.sin(6 * np.pi * f * t)
    return np.tanh(1.5 * x) * np.minimum(1, t * 120) * np.minimum(1, (d - t) * 40) * np.exp(-t * 2.2)


def coro(ns, d, brillo):
    """voces abiertas: varias sierras suaves con temblor"""
    t = eje(d)
    x = np.zeros(len(t))
    for n in ns:
        for q in (0.996, 1.004):
            f = hz(n) * q
            fase = 2 * np.pi * f * t + 0.25 * np.sin(2 * np.pi * 4.7 * t + n)
            for k in range(1, 9):
                x += np.sin(k * fase) / k * np.exp(-((f * k - 620) / 520) ** 2 * (1.2 - brillo)) * (1 if f * k < 4200 else 0)
    return x / len(ns) * np.minimum(1, t / 0.35) * np.minimum(1, (d - t) / 0.4)


# ---------------------------------------------------------------- arreglo
RAIZ = [33, 33, 29, 31]  # la, la, fa, sol
MELODIA = [(0, 12), (0.75, 15), (1.5, 19), (2.25, 17), (3, 15), (3.5, 12), (4.5, 10), (5.25, 12), (6, 15), (6.75, 14), (7.25, 10)]
TUMBAO = [(0.5, 's'), (0.75, 'a'), (1.5, 'g'), (1.75, 'a'), (2.25, 's'), (2.75, 'a'), (3.25, 'g'), (3.5, 'g'), (3.75, 'a')]
fuera = lambda i: REGRESA <= i < OTRA or DUDA <= i < 73 or TOCA <= i < CIERRE - 0.01
for i in range(BEATS):
    if fuera(i):
        continue
    r = RAIZ[(i // 4) % 4]
    tenso, cálido, lleno = GUARDIA <= i < REGRESA, OTRA <= i < DUDA, i < 9 or i >= CIERRE or 9 <= i < 21
    if not (JALON <= i < GUARDIA) and i not in (SENTENCIA - 1,):
        pon('bombo', BOMBO, i, 0.95)
    for q in (0, 0.25, 0.5, 0.75):
        pon('ritmo', SEMILLA, i + q, (0.26, 0.16, 0.42, 0.2)[int(q * 4)], 0.35)
    if i % 2 and not (JALON <= i < GUARDIA):
        pon('ritmo', CHASQUIDO, i, 0.34, -0.1)
    for q, c in TUMBAO:
        if int(q) == i % 4:
            pon('ritmo', CONGA[c], i + q % 1, 0.34 if JALON <= i < GUARDIA else 0.42, -0.3 if c == 'g' else 0.25)
    if i % 4 == 3 and not cálido:
        pon('ritmo', CONGA['b'], i + 0.5, 0.5)
    for q, d in ((0.5, 0.2), (0.75, 0.12)) if i % 2 == 0 else ((0.25, 0.12), (0.5, 0.24)):
        pon('bajo', bajo(r + (12 if q == 0.25 else 0), d), i + q, 0.55)
    if tenso and i % 2 == 0:
        pon('notas', madera(r + 36, 0.3), i, 0.24)
        pon('notas', madera(r + 37, 0.3), i + 0.5, 0.2)
# melodía de madera
for ini in range(0, BEATS, 8):
    for q, n in MELODIA:
        b = ini + q
        if fuera(b) or GUARDIA <= b < REGRESA or JALON <= b < GUARDIA:
            continue
        sube = 12 if (b >= CIERRE or OTRA <= b < DUDA) and int(q * 4) % 3 == 0 else 0
        pon('notas', madera(45 + n + sube), b, 0.3, 0.3 * np.sin(b * 1.7))
        pon('notas', madera(45 + n + sube), b + 0.75, 0.09, -0.5)
for ini, ns in [(0, (57, 60, 64)), (4, (57, 60, 64)), (8, (53, 57, 60)), (12, (55, 59, 62)), (16, (57, 60, 64)), (20, (57, 60, 64)), (32, (57, 58, 64)), (36, (57, 58, 64)), (40, (56, 57, 63)), (OTRA, (60, 64, 67, 71)), (55, (65, 69, 72, 76)), (60, (60, 64, 67, 72)), (80, (57, 60, 64, 67)), (84, (55, 59, 62, 67))]:
    pon('aire', coro(ns, 4.4 * T, 0.7 if OTRA <= ini < DUDA else 0.35), ini, 0.16)
# «¿quién tiene la razón?»: dos notas que se contestan, una de cada lado
for i in range(int(DUDA), 73):
    pon('ritmo', SEMILLA, i + 0.5, 0.2)
    pon('notas', madera(57 if i % 2 else 64, 0.9), i, 0.3, -0.7 if i % 2 else 0.7)
    pon('notas', madera(57 if i % 2 else 64, 0.9), i + 0.75, 0.1, 0.7 if i % 2 else -0.7)
pon('aire', coro((57, 64), 8 * T, 0.1), DUDA, 0.14)
for q in (76.0, 77.5, 78.5):
    pon('ritmo', CONGA['b'], q, 0.7)

# ---- subidas y golpes
ruido = rng.standard_normal(N)
agudo, medio = filtro(ruido, 3500, 12000), filtro(ruido, 600, 3200)
for fin, dur, vol in ((9, 2, 0.08), (GUARDIA, 4, 0.12), (SENTENCIA, 4, 0.22), (CIERRE, 2.5, 0.18)):
    u = np.clip((beat - (fin - dur)) / dur, 0, 1) * (beat < fin)
    pist['aire'] += ((agudo * u**3 + medio * u**2 * 0.6) * vol)[:, None]
for i, vol in ((GUARDIA, 0.2), (SENTENCIA, 0.34), (OTRA, 0.2), (TOCA + 1, 0.3), (CIERRE, 0.26)):
    d, k = np.clip(clock - i * T, 0, None), beat >= i
    pist['aire'] += (k * (agudo * np.exp(-d * 2.6) * vol + np.sin(2 * np.pi * (40 * d + 60 * (1 - np.exp(-d * 9)) / 9)) * np.exp(-d * 3) * vol * 1.7))[:, None]

f = beat - np.floor(beat)
con = np.array([0.0 if fuera(i) or JALON <= i < GUARDIA else 1.0 for i in range(BEATS)])[np.minimum(BEATS - 1, beat.astype(int))]
baja = 1 - 0.65 * con * np.exp(-f * T * 10)
mus = pist['bombo'] + pist['ritmo'] * 0.85 + (pist['bajo'] + pist['notas']) * baja[:, None] + pist['aire'] * (0.4 + 0.6 * baja[:, None])

# ---- el disco se frena, regresa y vuelve a arrancar: se lee el propio mix al revés
i0, i1 = int(REGRESA * T * SR), int(OTRA * T * SR)
m = i1 - i0
u = np.arange(m) / m
vel = np.interp(u, [0, 0.16, 0.24, 0.55, 0.8, 0.94, 1], [1, 0, -1.2, -3.4, -2.6, -0.6, 0])
pos = i0 + np.cumsum(vel)
fuente = mus.copy()
j = np.clip(pos, 0, N - 2)
k = j.astype(int)
for c in (0, 1):
    mus[i0:i1, c] = (fuente[k, c] * (1 - (j - k)) + fuente[k + 1, c] * (j - k)) * np.minimum(1, np.abs(vel) * 1.6) * 0.85

# ---- agacharse bajo la voz
hold, lvl = np.zeros(N), 0.0
up, down = 1 - np.exp(-1 / (0.05 * SR / 48)), 1 - np.exp(-1 / (0.34 * SR / 48))
for q in range(0, N, 48):
    target = active[min(N - 1, q + int(0.09 * SR))]
    lvl += (target - lvl) * (up if target > lvl else down)
    hold[q:q + 48] = lvl
mid = sosfiltfilt(butter(2, [1200, 4200], 'band', fs=SR, output='sos'), mus, axis=0)
mus = mus - mid * (1 - db(-6)) * hold[:, None]
suave = ((beat >= DUDA) & (beat < 73)).astype(float)
mus *= (0.8 / np.percentile(np.abs(mus), 99.9)) * db(-3.5 - 11.0 * hold + 5.0 * suave * hold)[:, None]
mus = np.tanh(mus)

save('public/audio/black-coffee.mp3', np.stack([voice, voice], 1))
save('public/audio/black-coffee-musica.mp3', mus)
esc = {}
for sid, _, _, at in SEG:
    esc.setdefault(sid, at)
json.dump({'bpm': BPM, 'beats': BEATS, 'scenes': esc, 'jalon': JALON, 'guardia': GUARDIA, 'sentencia': SENTENCIA, 'regresa': REGRESA, 'otra': OTRA, 'duda': DUDA, 'toca': TOCA, 'cierre': CIERRE, 'words': words}, open('videos/black-coffee.timing.json', 'w'), ensure_ascii=False, indent=0)
print(f'{BEATS * T:.2f} s;', ', '.join(f'{k} {v * T:.2f}' for k, v in esc.items()))
