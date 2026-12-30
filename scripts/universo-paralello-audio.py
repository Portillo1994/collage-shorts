"""Audio de «¿Cancelarías tu fiesta si nadie te da permiso?»: la voz va sobre los tiempos y la música (psytrance propio: bombo y bajo rodado hechos aquí, con la atmósfera de public/audio/fuente/universo-paralello-track.mp3, de ElevenLabs Music) se arregla alrededor.

Sale public/audio/universo-paralello.mp3 (voz), public/audio/universo-paralello-musica.mp3 (música ya agachada bajo la voz)
y videos/universo-paralello.timing.json (palabras y escenas en segundos del video). Uso: python3 scripts/universo-paralello-audio.py
Necesita ffmpeg y, de Python: numpy scipy numba pedalboard pyloudnorm (scripts/_sintes.py).
"""
import json
import subprocess

import numpy as np
from pedalboard import HighpassFilter, LowpassFilter, PeakFilter
from scipy.signal import butter, sosfilt, sosfiltfilt

from _sintes import SR, Pista, abre, acido, db, fx, hz, impacto, maestro, onda, pasabajos, platillo, plato, ruido, sala, super_sierra

BPM = 138
T = 60 / BPM
BEATS = 100  # 25 compases: termina en compás y se repite sin salto
APAGA, CAMINA, GOLPE, TAQUILLA, CIERRE = 32, 40, 52, 84, 88

# (escena, desde, hasta en la toma de voz, tiempo musical en que entra)
SEG = [
    ('gancho', 0.00, 2.70, 0), ('gancho', 3.39, 5.27, 6.65),
    ('montana', 5.88, 6.64, 11.4), ('montana', 6.93, 8.00, 13.5), ('montana', 8.49, 13.04, 16.4),
    ('permisos', 13.46, 16.08, 27.2), ('permisos', 16.49, 17.21, 33.9), ('permisos', 17.40, 18.68, 35.9),
    ('mudanza', 19.11, 21.08, 40), ('mudanza', 21.41, 23.26, 44.7), ('mudanza', 23.70, 24.42, 49.1),
    ('golpe', 24.73, 25.87, 53.7), ('golpe', 26.11, 29.92, 56.8),
    ('alok', 30.28, 33.47, 66.4), ('alok', 33.82, 35.06, 74.1),
    ('taquilla', 35.50, 38.24, 77.8), ('taquilla', 38.47, 39.81, 84.4),
    ('cierre', 40.21, 40.57, 88.4), ('cierre', 40.83, 42.07, 89.5), ('cierre', 42.45, 44.06, 92.8),
]
P = Pista(BPM, [('todo', 25, 'x')])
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

# ---------------------------------------------------------------- música: psytrance propio, oscuro y con pocos elementos
# el motor es bombo + tres notas de bajo por tiempo, siempre en sol; todo cae en la rejilla de dieciseisavos
SOL = 31  # nota midi del bajo (49 Hz)


def golpe_bombo():
    """corto: baja de 280 a 49 Hz en una décima y deja libre el lugar del bajo"""
    t = np.arange(int(0.2 * SR)) / SR
    x = np.tanh(1.9 * np.sin(2 * np.pi * np.cumsum(hz(SOL) + 235 * np.exp(-t * 38)) / SR)) * np.minimum(1, t / 0.0008) * np.where(t < 0.075, 1, np.exp(-(t - 0.075) * 34))
    clic = fx(ruido(0.2)[:len(t)], HighpassFilter(2200), LowpassFilter(9000)).mean(1) * np.exp(-t * 420)
    return (x + clic * 2.6).astype(np.float32)


def nota_bajo(brillo):
    """sierra corta y seca; siempre arranca en la misma fase, por eso suena pareja"""
    t = np.arange(int(0.104 * SR)) / SR
    f = np.full(len(t), hz(SOL), np.float32)
    x = pasabajos(onda(f, 0, 0.5), (95 + brillo * np.exp(-t * 34)).astype(np.float32), 0.42)
    x = np.tanh(2.1 * (x + 0.45 * np.sin(2 * np.pi * f * t).astype(np.float32)))
    return (x * np.minimum(1, t / 0.0015) * np.where(t < 0.082, 1, np.exp(-(t - 0.082) * 260))).astype(np.float32)


def punto(nota, seg=0.5, mod=2.0, cae_=9.0):
    """toque de madera y metal (FM) para los sonidos sueltos"""
    t = np.arange(int(seg * SR)) / SR
    f = hz(nota)
    return (np.sin(2 * np.pi * f * t + mod * np.exp(-t * 22) * np.sin(2 * np.pi * f * 2.01 * t)) * np.exp(-t * cae_) * np.minimum(1, t / 0.002)).astype(np.float32)


def tambor(f0=150):
    t = np.arange(int(0.4 * SR)) / SR
    x = np.sin(2 * np.pi * np.cumsum(f0 + 170 * np.exp(-t * 45)) / SR) * np.exp(-t * 13)
    return (x + fx(ruido(0.4)[:len(t)], HighpassFilter(1500), LowpassFilter(5200)).mean(1) * np.exp(-t * 45) * 0.9).astype(np.float32)


lleno = [b for b in range(BEATS) if b < APAGA or GOLPE <= b < TAQUILLA or b >= CIERRE]
motor, seca, suelta, agudos = P.bus(), P.bus(), P.bus(), P.bus()
BOMBO, SUAVE, VIVO = golpe_bombo(), nota_bajo(950), nota_bajo(1500)
for b in lleno:
    P.pon(motor, BOMBO, b * 4, -1.5)
    for q in (1, 2, 3):
        P.pon(motor, VIVO if b >= GOLPE else SUAVE, b * 4 + q, -4.2 if q > 1 else -5.0)
# el bajo vuelve solo, filtrado, mientras camina la fila: avisa que algo viene
for b in range(CAMINA + 4, GOLPE - 1):
    for q in (1, 2, 3):
        P.pon(seca, SUAVE, b * 4 + q, -17 + 9 * (b - CAMINA - 4) / (GOLPE - CAMINA - 5))
motor += fx(seca, LowpassFilter(420))
for b in [*range(BEATS)]:
    compas, k = b // 4, b % 4
    if b == GOLPE - 1:
        continue
    fuerte = b >= GOLPE
    if k == 1:  # el sonido que contesta en el segundo tiempo; cambia de nota cada dos compases
        P.pon(suelta, punto([67, 67, 65, 62][compas // 2 % 4], 0.6, 3.2), b * 4, -9, 0.15)
        P.pon(suelta, punto([70, 70, 68, 65][compas // 2 % 4], 0.5, 1.6), b * 4, -13, -0.15)
    if k == 3 and b in lleno:
        P.pon(suelta, tambor(), b * 4, -9)
        if compas % 2:
            P.pon(suelta, tambor(205), b * 4 + 3, -14, 0.3)
    if b in lleno:
        P.pon(agudos, plato(0.11, 34, 7000), b * 4 + 2, -17 if fuerte else -20)
        for q in (1, 3):
            P.pon(agudos, plato(0.04, 95, 9000), b * 4 + q, -26 if fuerte else -29, 0.4 if q == 1 else -0.4)
        if k == 2 and compas % 4 == 3:
            P.pon(agudos, platillo(1.4), b * 4 + 3, -25)
# línea líquida: entra bajita, y en la playa ya manda
G = []
for c in range(BEATS // 4):
    for q, nota in {0: [(3, 55), (6, 56), (11, 55), (14, 50)], 1: [(2, 55), (5, 58), (7, 56), (13, 55)]}[c % 2]:
        G.append((c * 16 + q, 1.3, nota, 0.8))
    if c * 4 >= GOLPE and not TAQUILLA <= c * 4 < CIERRE:
        G += [(c * 16 + q, 0.8, 67 if q % 3 else 68, 0.55) for q in (1, 4, 9, 10, 12, 15)]
f, vol, golpecito = P.linea(G, 0.003, 0.12, 0.35, 0.03, desliza=0.018)
abierto = np.interp(beat, [0, 24, APAGA, APAGA + 1, CAMINA, GOLPE - 1, GOLPE, TAQUILLA, CIERRE, BEATS], [380, 620, 700, 300, 420, 2600, 1500, 2300, 1500, 1900])
liquida = acido(onda(f, 1, 0.0), (abierto * (0.45 + 1.5 * golpecito) * (1 + 0.35 * np.sin(2 * np.pi * beat / 7))).astype(np.float32), 0.82) * vol
liquida *= np.interp(beat, [0, 8, 9, APAGA, CAMINA, GOLPE - 2, GOLPE, BEATS], [0.10, 0.10, 0.24, 0.26, 0.10, 0.34, 0.36, 0.36])
liquida = fx(np.stack([liquida] * 2, 1), HighpassFilter(260), LowpassFilter(6500))
# colchón grave y lejano
colchon = sum(super_sierra(np.full(P.N, hz(k), np.float32), 5, 0.12) for k in (43, 50, 58)) * 0.05
colchon = np.stack([pasabajos(colchon[:, k].astype(np.float32), np.interp(beat, [0, APAGA, CAMINA, GOLPE - 1, GOLPE, BEATS], [420, 420, 700, 2600, 650, 650]).astype(np.float32), 0.25) for k in (0, 1)], 1)
colchon *= np.interp(beat, [0, APAGA, APAGA + 1, GOLPE - 1, GOLPE, BEATS], [0.7, 0.7, 1.7, 2.0, 0.8, 0.8])[:, None]
bombea = np.ones(P.N)
for b in lleno:
    i, k = round(b * T * SR), int(T * SR)
    bombea[i:i + k] = 0.35 + 0.65 * np.minimum(1, np.arange(k) / k / 0.55) ** 1.3

# atmósfera y subida de ruido del track generado (138.0 BPM, su golpe cae en el tiempo 68)
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', 'public/audio/fuente/universo-paralello-track.mp3', '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
track = fx(np.frombuffer(raw, np.float32).reshape(-1, 2), HighpassFilter(320), HighpassFilter(320))
INICIO = 0.05


def tramo(desde, hasta, en):
    """tiempos [desde, hasta) del track puestos en el tiempo `en` del video, con cruces de 8 ms"""
    c = int(0.008 * SR)
    i, n = round((INICIO + desde * T) * SR), round((hasta - desde) * T * SR)
    y = np.zeros((n + c, 2), np.float32)
    y[:len(track[i:i + n + c])] = track[i:i + n + c]
    if en:
        y[:c] *= np.linspace(0, 1, c)[:, None]
    y[-c:] *= np.linspace(1, 0, c)[:, None]
    k = round(en * T * SR)
    z = np.zeros((P.N, 2), np.float32)
    z[k:k + len(y)] = y[:P.N - k]
    return z


aire_ = tramo(0, APAGA, 0) * 1.6 + tramo(52, 67.5, 36) * 1.3 + tramo(68, 68 + BEATS - GOLPE, GOLPE) * 1.6
eco = P.ecos(suelta + liquida * 0.5, 3, 0.5, 400, 4200)
arriba = (suelta + eco * 0.6 + sala(suelta, 0.85) * 0.22 + liquida + colchon + aire_ + agudos) * bombea[:, None]
# la bocina de un teléfono casi no da nada abajo de 200 Hz: el mismo bajo, saturado y solo con sus armónicos, para que ahí también ruede
telefono = fx(np.tanh(5.5 * fx(motor, HighpassFilter(90))).astype(np.float32), HighpassFilter(260), HighpassFilter(260), LowpassFilter(1100), LowpassFilter(1400))
mus = (fx(motor, PeakFilter(175, -4, 0.8)) * 0.62 + telefono * 0.6 + arriba * 1.25).astype(np.float32)
mus[int((GOLPE - 0.5) * T * SR):int(GOLPE * T * SR)] *= np.linspace(1, 0, int(GOLPE * T * SR) - int((GOLPE - 0.5) * T * SR))[:, None] ** 3
antes = mus.copy()

# pasos de la fila, golpes y el grito de la gente
extra = P.bus()
t = np.arange(int(0.13 * SR)) / SR
for i in range(CAMINA, GOLPE - 1):
    for q, v in ((0, -14), (2, -17)):
        paso = (np.sin(2 * np.pi * np.cumsum(70 + 60 * np.exp(-t * 60)) / SR) * np.exp(-t * 26))[:, None] + fx(ruido(0.13)[:len(t)], HighpassFilter(500), LowpassFilter(3200)) * np.exp(-t * 40)[:, None] * 0.9
        P.pon(extra, paso.astype(np.float32), i * 4 + q + rng.uniform(0, .07), v, 0.35 if q else -0.35)
for i, v in ((APAGA, -11), (GOLPE, -17), (CIERRE, -18)):
    P.pon(extra, impacto(), i * 4, v)
    P.pon(extra, platillo(2.2), i * 4, v - 9)
t = np.arange(int(2.6 * SR)) / SR
z = ruido(2.6)[:len(t)]
grito = sum(fx(z, HighpassFilter(f * .9), LowpassFilter(f * 1.25)) * (1 + .4 * np.sin(2 * np.pi * q * t + q))[:, None] for f, q in ((750, 1.3), (1150, 2.1), (1750, .8)))
P.pon(extra, (grito * (np.minimum(1, t * 12) * np.exp(-t * 1.2))[:, None]).astype(np.float32), GOLPE * 4, -16)

# se va la luz a media canción: el tornamesa se frena (sigue sonando el compás anterior, cada vez más lento)
i0, m = int(APAGA * T * SR), int(1.5 * T * SR)
c4 = round(4 * T * SR)
j = (i0 - c4 + np.cumsum(np.linspace(1, 0, m) ** 0.8)).astype(int)
mus[i0:i0 + m] = mus[i0:i0 + m] * np.linspace(0, 1, m)[:, None] ** 2 + antes[j] * (np.linspace(1, 0, m) ** 0.5)[:, None]
mus += extra
mus = maestro(abre(mus, 1.1, 260).astype(np.float32), -11.0, -1.3)

hold, lvl = np.zeros(P.N), 0.0
up, down = 1 - np.exp(-1 / (0.05 * SR / 48)), 1 - np.exp(-1 / (0.30 * SR / 48))
for q in range(0, P.N, 48):
    target = active[min(P.N - 1, q + int(0.09 * SR))]
    lvl += (target - lvl) * (up if target > lvl else down)
    hold[q:q + 48] = lvl
mid = sosfiltfilt(butter(2, [1000, 4200], 'band', fs=SR, output='sos'), mus, axis=0)
mus = mus - mid * (1 - db(-7)) * hold[:, None]
suave = sosfiltfilt(butter(1, 3, 'low', fs=SR, output='sos'), ((beat >= APAGA + 1) & (beat < GOLPE - 2)).astype(float))
# bajo la voz se agachan más los medios que el bombo y el bajo: el ritmo se sigue sintiendo y las palabras quedan limpias
grave = sosfiltfilt(butter(2, 150, 'low', fs=SR, output='sos'), mus, axis=0)
mus = grave * db(-1.5 - 6.0 * hold)[:, None] + (mus - grave) * db(-1.5 - 11.5 * hold + 3.5 * suave * hold)[:, None]
# el golpe y el cierre quedan sin voz encima: ahí la música no debe rebasar el volumen de la voz (el usuario lo oyó muy fuerte)
mus *= db(np.interp(beat, [0, GOLPE - 2.5, GOLPE - 1.5, GOLPE - 0.1, GOLPE, GOLPE + 1.6, GOLPE + 3, BEATS - 3.4, BEATS - 2.4, BEATS], [0, 0, -2.5, -2.5, -3.2, -3.2, 0, 0, -2, -2]))[:, None]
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
for nom, a, b in (('arranque', 0, APAGA), ('apagón', APAGA + 1, CAMINA), ('caminata', CAMINA, GOLPE - 1), ('silencio', GOLPE - 0.5, GOLPE), ('golpe', GOLPE, GOLPE + 1.6), ('segunda parte', GOLPE + 2, TAQUILLA), ('taquilla', TAQUILLA, CIERRE), ('cierre', CIERRE, BEATS)):
    s = slice(int(a * T * SR), int(b * T * SR))
    print(f'  {nom:14s} música {20 * np.log10(np.sqrt((mus[s] ** 2).mean()) + 1e-9):6.1f} dB   voz {20 * np.log10(np.sqrt((voice[s] ** 2).mean()) + 1e-9):6.1f} dB')
