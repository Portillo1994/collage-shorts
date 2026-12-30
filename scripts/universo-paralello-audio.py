"""Audio de «¿Cancelarías tu fiesta si nadie te da permiso?»: la voz va sobre los tiempos y la música (psytrance generado con ElevenLabs Music, en public/audio/fuente/universo-paralello-track.mp3) se corta y se acomoda alrededor.

Sale public/audio/universo-paralello.mp3 (voz), public/audio/universo-paralello-musica.mp3 (música ya agachada bajo la voz)
y videos/universo-paralello.timing.json (palabras y escenas en segundos del video). Uso: python3 scripts/universo-paralello-audio.py
Necesita ffmpeg y, de Python: numpy scipy numba pedalboard pyloudnorm (scripts/_sintes.py).
"""
import json
import subprocess

import numpy as np
from pedalboard import HighpassFilter, HighShelfFilter, LowpassFilter, LowShelfFilter, PeakFilter
from scipy.signal import butter, sosfilt, sosfiltfilt

from _sintes import SR, Pista, abre, db, fx, impacto, maestro, pasabajos, platillo, ruido, sala

BPM = 145
T = 60 / BPM
BEATS = 108  # 27 compases: termina en compás y se repite sin salto
APAGA, CAMINA, GOLPE, TAQUILLA, CIERRE = 34, 42, 56, 90, 94

# (escena, desde, hasta en la toma de voz, tiempo musical en que entra)
SEG = [
    ('gancho', 0.00, 2.70, 0), ('gancho', 3.39, 5.27, 7),
    ('montana', 5.88, 6.64, 12), ('montana', 6.93, 8.00, 14.25), ('montana', 8.49, 13.04, 17.5),
    ('permisos', 13.46, 16.08, 28.9), ('permisos', 16.49, 17.21, 35.75), ('permisos', 17.40, 18.68, 37.9),
    ('mudanza', 19.11, 21.08, 42), ('mudanza', 21.41, 23.26, 47.25), ('mudanza', 23.70, 24.42, 52.5),
    ('golpe', 24.73, 25.87, 57.75), ('golpe', 26.11, 29.92, 61),
    ('alok', 30.28, 33.47, 71.25), ('alok', 33.82, 35.06, 79.25),
    ('taquilla', 35.50, 38.24, 83.25), ('taquilla', 38.47, 39.81, 90.4),
    ('cierre', 40.21, 40.57, 94.5), ('cierre', 40.83, 42.07, 95.6), ('cierre', 42.45, 44.06, 99.25),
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

# ---------------------------------------------------------------- música: track generado (ElevenLabs Music), medido en 145.00 BPM; se corta en su rejilla
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', 'public/audio/fuente/universo-paralello-track.mp3', '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
track = np.frombuffer(raw, np.float32).reshape(-1, 2)
INICIO = 0.026  # segundo del primer bombo en el track
CAIDA = 64  # tiempo del track donde cae su golpe: se alinea con GOLPE
# menos retumbo y más cuerpo en medios, para que la melodía se oiga en el teléfono
track = fx(track, LowShelfFilter(95, -5.5, 0.7), PeakFilter(700, 2.5, 0.6), PeakFilter(2600, 4, 0.6), HighShelfFilter(7000, 3))
flota = fx(track, HighpassFilter(230), HighpassFilter(230))  # la misma música sin bombo ni bajo


def tramo(x, desde, hasta, en):
    """tiempos [desde, hasta) del track puestos en el tiempo `en` del video, con cruces de 8 ms"""
    c = int(0.008 * SR)
    i, n = round((INICIO + desde * T) * SR), round((hasta - desde) * T * SR)
    y = np.zeros((n + c, 2), np.float32)
    trozo = x[i:i + n + c]
    y[:len(trozo)] = trozo
    if en:
        y[:c] *= np.linspace(0, 1, c)[:, None]
    y[-c:] *= np.linspace(1, 0, c)[:, None]
    k = round(en * T * SR)
    z = np.zeros((P.N, 2), np.float32)
    z[k:k + len(y)] = y[:P.N - k]
    return z


D = CAIDA - GOLPE
mus = tramo(track, 0, APAGA + 4, 0)  # sobra un compás para el frenazo del tornamesa
mus[int(APAGA * T * SR):] = 0
seco = tramo(flota, APAGA + D, CAIDA - 0.5, APAGA)  # apagón y caminata: solo la melodía, lejos, y se va acercando hasta la subida
corte = np.interp(beat, [0, APAGA, CAMINA, GOLPE - 4, P.N], [700, 700, 1500, 14000, 14000]).astype(np.float32)
seco = np.stack([pasabajos(seco[:, c], corte, 0.2) for c in (0, 1)], 1)
sube = np.interp(beat, [0, APAGA + 1, APAGA + 4, CAMINA, GOLPE - 4, P.N], [0, 0, 0.5, 0.75, 0.8, 0.8])[:, None]
mus += ((seco + sala(seco, 0.9) * 0.35) * sube).astype(np.float32)
mus += tramo(track, CAIDA, TAQUILLA + D, GOLPE) * 1.12
mus += tramo(flota, TAQUILLA + D, CIERRE + D, TAQUILLA) * 1.1  # en la taquilla se va el bombo para que «agotados» caiga en claro
mus += tramo(track, CIERRE + D, BEATS + D, CIERRE)

# pasos de la fila, golpes y el grito de la gente
extra = P.bus()
t = np.arange(int(0.13 * SR)) / SR
for i in range(CAMINA, GOLPE - 4):
    for q, v in ((0, -13), (2, -15)):
        paso = (np.sin(2 * np.pi * np.cumsum(70 + 60 * np.exp(-t * 60)) / SR) * np.exp(-t * 26))[:, None] + fx(ruido(0.13)[:len(t)], HighpassFilter(500), LowpassFilter(3200)) * np.exp(-t * 40)[:, None] * 0.9
        P.pon(extra, paso.astype(np.float32), i * 4 + q + rng.uniform(0, .07), v, 0.35 if q else -0.35)
for i, v in ((APAGA, -9), (GOLPE, -8), (CIERRE, -14)):
    P.pon(extra, impacto(), i * 4, v)
    P.pon(extra, platillo(2.2), i * 4, v - 11)
t = np.arange(int(2.6 * SR)) / SR
z = ruido(2.6)[:len(t)]
grito = sum(fx(z, HighpassFilter(f * .9), LowpassFilter(f * 1.25)) * (1 + .4 * np.sin(2 * np.pi * q * t + q))[:, None] for f, q in ((750, 1.3), (1150, 2.1), (1750, .8)))
P.pon(extra, (grito * (np.minimum(1, t * 12) * np.exp(-t * 1.2))[:, None]).astype(np.float32), GOLPE * 4, -5)

# se va la luz a media canción: el tornamesa se frena
i0, m = int(APAGA * T * SR), int(1.5 * T * SR)
pos = i0 + np.cumsum(np.linspace(1, 0, m) ** 0.8)
j = pos.astype(int)
base = tramo(track, 0, APAGA + 4, 0)
mus[i0:i0 + m] += base[j] * (np.linspace(1, 0, m) ** 0.5)[:, None]
mus += extra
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
mus = mus * db(-1.5 - 9.5 * hold + 3.0 * suave * hold)[:, None]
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
