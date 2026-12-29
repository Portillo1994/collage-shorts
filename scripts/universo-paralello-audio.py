"""Audio de «¿Cancelarías tu fiesta si nadie te da permiso?»: la voz va sobre los tiempos y la música (psychedelic trance original, sintetizado aquí) se arregla alrededor.

Sale public/audio/universo-paralello.mp3 (voz), public/audio/universo-paralello-musica.mp3 (música ya agachada bajo la voz)
y videos/universo-paralello.timing.json (palabras y escenas en segundos del video). Uso: python3 scripts/universo-paralello-audio.py
Necesita ffmpeg y, de Python: numpy scipy numba pedalboard pyloudnorm (scripts/_sintes.py).
"""
import json
import subprocess

import numpy as np
from pedalboard import HighpassFilter, HighShelfFilter, LowpassFilter, PeakFilter
from scipy.signal import butter, sosfilt, sosfiltfilt

from _sintes import SR, Pista, abre, acido, aire, bombo, cae, db, fx, hz, impacto, maestro, onda, palma, pasabajos, plato, platillo, ruido, sala, super_sierra

BPM = 145
T = 60 / BPM
BEATS = 108  # 27 compases: termina en compás y se repite sin salto
APAGA, CAMINA, GOLPE, TAQUILLA, CIERRE = 34, 42, 56, 90, 94

# (escena, desde, hasta en la toma de voz, tiempo musical en que entra)
SEG = [
    ('gancho', 0.00, 2.76, 0), ('gancho', 3.42, 5.24, 7),
    ('montana', 5.72, 6.50, 12), ('montana', 6.76, 7.92, 14.25), ('montana', 8.28, 12.80, 17.5),
    ('permisos', 13.20, 15.74, 28.9), ('permisos', 16.23, 17.00, 35.75), ('permisos', 17.12, 18.44, 37.9),
    ('mudanza', 18.86, 20.87, 42), ('mudanza', 21.16, 23.09, 47.25), ('mudanza', 23.51, 24.26, 52.5),
    ('golpe', 24.56, 25.76, 57.75), ('golpe', 26.03, 30.00, 61),
    ('alok', 30.36, 33.55, 71.25), ('alok', 33.95, 35.32, 79.25),
    ('taquilla', 35.72, 38.55, 83.25), ('taquilla', 38.74, 40.10, 90.4),
    ('cierre', 40.50, 40.88, 94.5), ('cierre', 41.17, 42.47, 95.6), ('cierre', 42.84, 44.52, 99.25),
]
P = Pista(BPM, [('todo', 27, 'x')])
N = round(BEATS * T * SR)
beat = np.arange(P.N) / SR / T
rng = np.random.default_rng(700)


def load(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)


def save(path, x):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-b:a', '224k', path], input=x.astype(np.float32).tobytes(), check=True)


# ---------------------------------------------------------------- voz
take = sosfiltfilt(butter(2, 75, 'high', fs=SR, output='sos'), load('public/audio/fuente/universo-paralello-voz.mp3'))
voice, active, words = np.zeros(P.N), np.zeros(P.N), []
fin_ant = -1
for sid, a, b, at in SEG:
    assert at * T >= fin_ant, (sid, a, 'se encima con la frase anterior')
    fin_ant = at * T + b - a
    s = take[int(a * SR):int(b * SR)].copy()
    f = int(0.012 * SR)
    s[:f] *= np.linspace(0, 1, f)
    s[-f:] *= np.linspace(1, 0, f)
    i = round(at * T * SR)
    voice[i:i + len(s)] += s
    active[i:i + len(s)] = 1
for w, a, b in json.load(open('videos/universo-paralello.words.json')):
    mid = (a + b) / 2
    sid, s0, s1, at = min(SEG, key=lambda s: max(s[1] - mid, mid - s[2], 0))
    words.append({'scene': sid, 'word': w, 'start': round(at * T + max(0, a - s0), 3), 'end': round(at * T + min(b, s1) - s0, 3)})
voice /= np.abs(voice).max()
env = np.sqrt(sosfilt(butter(1, 12, 'low', fs=SR, output='sos'), voice**2).clip(1e-9))
voice *= np.minimum(1, (env / db(-20)) ** (-1 + 1 / 2.5))
voice *= 0.89 / np.abs(voice).max()

# ---------------------------------------------------------------- partitura: mi frigio dominante (mi fa sol# la si do re)
E = 28
ESC = [0, 1, 4, 5, 7, 8, 10]
nota = lambda g: E + 12 * (g // 7) + ESC[g % 7]
fuerte = [i for i in range(BEATS) if i < APAGA or GOLPE <= i < TAQUILLA or i >= CIERRE]
RAIZ = lambda i: 0 if (i // 4) % 8 not in (6, 7) else (1 if (i // 4) % 8 == 6 else 0)  # sube medio tono un compás de cada ocho
bus = {k: P.bus() for k in ('bombo', 'bajo', 'ritmo', 'acido', 'lead', 'aire', 'zap')}

BOMBO = bombo(f=41.2, largo=0.17, clic=0.5, fuerza=1.9)
ABIERTO, CERRADO, PALMA = plato(0.11, 34, 7000), plato(0.05, 90, 8500), palma()
for i in fuerte:
    P.pon(bus['bombo'], BOMBO, i * 4, 0)
    P.pon(bus['ritmo'], ABIERTO, i * 4 + 2, -13, 0.12)
    for q in range(4):
        P.pon(bus['ritmo'], CERRADO, i * 4 + q, (-25, -21, -28, -20)[q], -0.2)
    if i % 2 and i >= 8:
        P.pon(bus['ritmo'], PALMA, i * 4, -14)

# bajo: tres dieciseisavos después de cada bombo, el primero más bajito; es lo que hace rodar al psytrance
ln = [(i * 4 + q, 0.82, nota(0) + RAIZ(i), (0.72, 1, 0.94)[q - 1]) for i in fuerte for q in (1, 2, 3)]
fr, vol, gol = P.linea(ln, a=0.0015, d=0.05, s=0.55, r=0.012)
lento = 0.5 + 0.5 * np.sin(2 * np.pi * beat / 32 - 1.2)
x = pasabajos(onda(fr, 0, 0.0) * vol, (170 + (520 + 700 * lento) * gol**1.5).astype(np.float32), 0.35)
sub = np.sin(2 * np.pi * np.cumsum(fr) / SR) * vol
bus['bajo'][:] = fx(np.tanh(np.stack([x * 1.5 + sub * 0.55] * 2, 1)), HighpassFilter(38), PeakFilter(120, 2, 0.8))

# línea ácida: se abre poco a poco; tras el golpe llega más arriba
PAT = [7, 7, 14, 8, 7, 11, 7, 13, 7, 7, 15, 7, 8, 7, 12, 10]
ACC = [1, .5, .8, .6, .5, 1, .5, .8, 1, .5, .9, .4, .6, .5, 1, .7]
SIL = {3, 9, 13}
ln = [(i * 4 + q, 1.05 if ACC[(i % 4) * 4 + q] < .6 else 0.7, nota(PAT[(i % 4) * 4 + q]) + RAIZ(i), ACC[(i % 4) * 4 + q]) for i in fuerte if 4 <= i for q in range(4) if (i % 4) * 4 + q not in SIL]
fr, vol, gol = P.linea(ln, a=0.002, d=0.11, s=0.35, r=0.02, desliza=0.012)
corte = P.curva([(0, 260), (1, 300), (7, 1500), (8.4, 2400), (8.5, 200), (13.9, 300), (14, 900), (18, 1900), (22, 3200), (23.4, 1200), (23.5, 500), (27, 300)])
x = acido((onda(fr, 1, 0.2) * 0.55 + onda(fr, 0, 0.6) * 0.45) * vol, corte * (0.45 + 1.9 * gol), 0.9)
x = fx(np.tanh(np.stack([x] * 2, 1) * 2.6), HighpassFilter(180), PeakFilter(1600, 3, 0.9), LowpassFilter(9000))
bus['acido'][:] = x + P.ecos(x, 3, 0.42) * 0.42 + sala(x, 0.6) * 0.1


# zaps y chasquidos FM: el lenguaje del género. Cada uno, distinto
def zap(k):
    r = np.random.default_rng(k)
    d = r.uniform(0.12, 0.34)
    t = np.arange(int(d * SR)) / SR
    a, z = (r.uniform(1800, 4200), r.uniform(90, 300)) if k % 3 else (r.uniform(120, 240), r.uniform(1800, 3600))
    f = z + (a - z) * np.exp(-t * r.uniform(14, 34))
    m = r.uniform(1.5, 7) * np.exp(-t * r.uniform(4, 16))
    y = np.sin(2 * np.pi * np.cumsum(f) / SR + m * np.sin(2 * np.pi * np.cumsum(f * r.choice([0.5, 1.5, 2.01, 3.02])) / SR))
    boca = np.sin(2 * np.pi * t * r.uniform(9, 26)) * 0.5 + 0.5
    return (y * np.exp(-t * 9) * (0.35 + 0.65 * boca) * np.minimum(1, (d - t) / 0.01)).astype(np.float32)


k = 0
for i in fuerte:
    for q in ((2.5,) if i % 8 == 3 else (1, 3) if i % 8 == 7 else (3,) if i % 4 == 1 and i >= GOLPE else ()):
        P.pon(bus['zap'], zap(k), i * 4 + q, -10, (-0.7, 0.6, -0.3, 0.8)[k % 4])
        k += 1
for q in range(8):  # ráfaga que contesta al apagón y otra justo antes de volver a arrancar
    P.pon(bus['zap'], zap(60 + q), (CIERRE - 1) * 4 + q * 0.5, -16 + q * 0.7, 0.7 * (-1) ** q)
bus['zap'] += P.ecos(bus['zap'], 3, 0.5, 500, 7000) * 0.45

# melodía hipnótica en dieciseisavos después del golpe y colchón cortado a compás
MEL = [14, 18, 21, 18, 15, 18, 21, 22, 14, 18, 21, 18, 17, 15, 14, 11]
ln = [(i * 4 + q, 0.6, nota(MEL[(i % 4) * 4 + q] + (3 if (i // 8) % 2 and q == 2 else 0)) + RAIZ(i), 1 if q % 2 == 0 else .7) for i in range(GOLPE, BEATS) if i in fuerte and i < 104 for q in range(4)]
# en la caminata suena sola, lejos, y se va acercando
ln += [(i * 4 + q, 0.7, nota(MEL[(i % 4) * 4 + q]), .8) for i in range(CAMINA, GOLPE - 1) for q in range(4)]
# en la taquilla se queda sola otra vez, bajita, para que «agotados» caiga en claro sin hueco
ln += [(i * 4 + q, 0.7, nota(MEL[(i % 4) * 4 + q]), .45) for i in range(TAQUILLA, CIERRE - 1) for q in range(4)]
fr, vol, gol = P.linea(sorted(ln), a=0.002, d=0.09, s=0.25, r=0.03)
corte = P.curva([(0, 300), (10.5, 340), (12, 700), (13.6, 4200), (13.75, 500), (14, 3000), (19, 5200), (23.5, 3000), (27, 900)])
x = super_sierra(fr, 5, 0.13)
x = np.stack([pasabajos(x[:, c] * vol, corte * (0.35 + 0.9 * gol), 0.45) for c in (0, 1)], 1)
bus['lead'][:] = x + P.ecos(x, 3, 0.5) * 0.5 + sala(x, 0.85) * 0.22


def acorde(gs, desde, largo, v):
    n = int(largo * T * SR)
    y = sum(super_sierra(np.full(n, hz(nota(q) + 12), np.float32), 5, 0.2) for q in gs) / len(gs)
    t = np.arange(n) / SR
    P.pon(bus['aire'], y * (np.minimum(1, t / 0.25) * np.minimum(1, (t[-1] - t) / 0.3))[:, None], desde * 4, v)


for d, gs in ((APAGA + 1, (7, 11)), (38, (7, 11, 15)), (42, (7, 11, 14)), (46, (8, 12, 15)), (50, (10, 13, 15)), (53, (11, 15, 18))):
    acorde(gs, d, 4.2 if d < 53 else 2.6, -9)
for d in range(GOLPE, TAQUILLA, 8):
    for j, gs in enumerate(((7, 11, 14), (8, 12, 15))):
        acorde(gs, d + j * 4, 4, -12)
corte = P.curva([(0, 900), (8.5, 380), (10.5, 700), (13.5, 3800), (14, 2600), (22, 4200), (27, 1200)])
bus['aire'][:] = np.stack([pasabajos(bus['aire'][:, c], corte, 0.3) for c in (0, 1)], 1)
corta = np.where((beat * 4 % 4 < 1) | (beat < GOLPE), 1.0, np.where(beat * 4 % 2 < 1.1, 0.85, 0.12))  # compuerta en dieciseisavos
bus['aire'] *= (sosfiltfilt(butter(1, 90, 'low', fs=SR, output='sos'), corta))[:, None].astype(np.float32)
bus['aire'] += sala(bus['aire'], 0.95) * 0.45

# la caminata: pasos de la fila entera, sonaja y un corazón grave
t = np.arange(int(0.13 * SR)) / SR
for i in range(CAMINA, GOLPE - 1):
    for q, v in ((0, -7), (2, -9)):
        paso = (np.sin(2 * np.pi * np.cumsum(70 + 60 * np.exp(-t * 60)) / SR) * np.exp(-t * 26))[:, None] + fx(ruido(0.13)[:len(t)], HighpassFilter(500), LowpassFilter(3200)) * np.exp(-t * 40)[:, None] * 0.9
        P.pon(bus['ritmo'], paso.astype(np.float32), i * 4 + q + rng.uniform(0, .07), v, 0.35 if q else -0.35)
    if i % 2:
        P.pon(bus['ritmo'], CERRADO, i * 4 + 1, -17, 0.4)
        P.pon(bus['ritmo'], CERRADO, i * 4 + 3, -19, -0.4)
for q in np.arange((GOLPE - 6) * 4, (GOLPE - 1) * 4, 1):  # redoble
    if q < (GOLPE - 3) * 4 and q % 2:
        continue
    P.pon(bus['ritmo'], PALMA, q, -25 + 13 * (q / 4 - GOLPE + 6) / 5)

# subidas, golpes y el grito de la gente
for fin, dur, v in ((12, 3, -20), (APAGA, 4, -14), (GOLPE - 1, 7, -7), (CIERRE, 2.5, -14), (BEATS, 3, -17)):
    P.pon(bus['aire'], aire(dur * T), (fin - dur) * 4, v)
t = np.arange(int(5 * T * SR)) / SR  # tono que sube hasta el golpe
sube = pasabajos(onda((110 * 2 ** (2.6 * (t / t[-1]) ** 1.4)).astype(np.float32), 0, 0.), (300 + 5200 * (t / t[-1]) ** 2).astype(np.float32), 0.5) * (t / t[-1]) ** 1.6
P.pon(bus['aire'], sube, (GOLPE - 6) * 4, -13)
for i, v in ((0, -10), (12, -13), (APAGA, -4), (GOLPE, -1), (CIERRE, -8)):
    P.pon(bus['bombo'] if i == APAGA else bus['aire'], impacto(), i * 4, v)
    P.pon(bus['aire'], platillo(2.2), i * 4, v - 11)
t = np.arange(int(2.6 * SR)) / SR
z = ruido(2.6)[:len(t)]
grito = sum(fx(z, HighpassFilter(f * .9), LowpassFilter(f * 1.25)) * (1 + .4 * np.sin(2 * np.pi * q * t + q))[:, None] for f, q in ((750, 1.3), (1150, 2.1), (1750, .8)))
P.pon(bus['aire'], (grito * (np.minimum(1, t * 12) * np.exp(-t * 1.2))[:, None]).astype(np.float32), GOLPE * 4, 1)

# ---------------------------------------------------------------- mezcla
agacha = np.ones(P.N, np.float32)
fase = (beat % 1) * T
con = np.zeros(BEATS + 40)
con[fuerte] = 1
con = con[np.minimum(len(con) - 1, beat.astype(int))]
agacha = (1 - 0.6 * con * np.exp(-fase * 11))[:, None].astype(np.float32)
mus = (bus['bombo'] * db(-3.5) + bus['bajo'] * db(-9.5) + bus['ritmo'] * db(-4) + agacha * (bus['acido'] * db(-13) + bus['lead'] * db(-11) + bus['aire'] * db(-9) + bus['zap'] * db(-9)))
# se va la luz a media canción: el tornamesa se frena
i0, m = int(APAGA * T * SR), int(1.5 * T * SR)
pos = i0 + np.cumsum(np.linspace(1, 0, m) ** 0.8)
j = pos.astype(int)
base = mus.copy()
base[i0:] = mus[i0 - 4 * int(T * SR):][: len(mus) - i0]  # sigue tocando el compás anterior mientras se frena
mus[i0:i0 + m] = mus[i0:i0 + m] * 0.5 + base[j] * (np.linspace(1, 0, m) ** 0.5)[:, None]
mus = maestro(abre(mus, 1.25, 260).astype(np.float32), -11.0, -1.3)

hold, lvl = np.zeros(P.N), 0.0
up, down = 1 - np.exp(-1 / (0.05 * SR / 48)), 1 - np.exp(-1 / (0.30 * SR / 48))
for q in range(0, P.N, 48):
    target = active[min(P.N - 1, q + int(0.09 * SR))]
    lvl += (target - lvl) * (up if target > lvl else down)
    hold[q:q + 48] = lvl
mid = sosfiltfilt(butter(2, [1000, 4200], 'band', fs=SR, output='sos'), mus, axis=0)
mus = mus - mid * (1 - db(-7)) * hold[:, None]
suave = sosfiltfilt(butter(1, 3, 'low', fs=SR, output='sos'), ((beat >= APAGA + 1) & (beat < GOLPE - 2)).astype(float))
mus = mus * db(-2.0 - 11.5 * hold + 5.0 * suave * hold)[:, None]
borde = int(0.006 * SR)
mus = mus[:N]
mus[-borde:] *= np.linspace(1, 0, borde)[:, None]

save('public/audio/universo-paralello.mp3', np.stack([voice[:N]] * 2, 1))
save('public/audio/universo-paralello-musica.mp3', mus)
esc = {}
for sid, _, _, at in SEG:
    esc.setdefault(sid, at)
json.dump({'bpm': BPM, 'beats': BEATS, 'scenes': esc, 'apaga': APAGA, 'camina': CAMINA, 'golpe': GOLPE, 'taquilla': TAQUILLA, 'cierre': CIERRE, 'words': words}, open('videos/universo-paralello.timing.json', 'w'), ensure_ascii=False, indent=0)
print(f'{BEATS * T:.2f} s;', ', '.join(f'{k} {v * T:.2f}' for k, v in esc.items()))
# niveles por tramo, para comprobar el arreglo sin oírlo
for nom, a, b in (('arranque', 0, 34), ('apagón', 35, 42), ('caminata', 42, 55), ('silencio', 55, 56), ('golpe', 56, 57.7), ('segunda parte', 58, 90), ('taquilla', 90, 94), ('cierre', 94, 108)):
    s = slice(int(a * T * SR), int(b * T * SR))
    print(f'  {nom:14s} música {20 * np.log10(np.sqrt((mus[s] ** 2).mean()) + 1e-9):6.1f} dB   voz {20 * np.log10(np.sqrt((voice[s] ** 2).mean()) + 1e-9):6.1f} dB')
