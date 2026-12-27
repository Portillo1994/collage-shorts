"""Extended mix de la pista del DJ incómodo, para mezclar en cabina.

Uso: python3 scripts/dj-incomodo-extended.py <carpeta con drums/bass/other/vocals.wav> [salida.wav]
Las capas salen de separar public/audio/fuente/… con demucs (htdemucs_ft). Necesita: pip install pedalboard pyloudnorm soundfile
"""
import sys

import numpy as np
import pyloudnorm
import soundfile as sf
from pedalboard import (Compressor, Delay, HighpassFilter, HighShelfFilter, LowpassFilter, LowShelfFilter,
                        PeakFilter, Pedalboard, Reverb)
from scipy.ndimage import minimum_filter1d
from scipy.signal import lfilter, resample_poly

SR, BPM, F0 = 44100, 122.0, 0.025
T = 60 / BPM
C = 4 * T  # un compás
db = lambda d: 10 ** (d / 20)
azar = np.random.default_rng(122)
carpeta = sys.argv[1]
salida = sys.argv[2] if len(sys.argv) > 2 else "out/extended.wav"
lee = lambda n: sf.read(f"{carpeta}/{n}.wav", dtype="float32")[0]
bat, bajo, mel = lee("drums"), lee("bass"), lee("other") + lee("vocals")

# (compases, compás de la fuente, volumen de batería, bajo y melodía en dB; None = callado), nombre
FORMA = [
    ("entrada: solo batería", 8, 0, 0, None, None),
    ("entrada: batería completa", 8, 8, 0, None, None),
    ("entrada: entra el bajo", 8, 16, 0, 0, None),
    ("entrada: la melodía se abre", 8, 24, 0, 0, -1),
    ("ritmo 1", 32, 0, 0, 0, 0),
    ("respiro: sin bajo", 8, 24, -2, None, 0),
    ("ritmo 2", 16, 16, 0, 0, 0),
    ("bajada 1", 8, 32, 0, 0, 1),
    ("bajada 2", 7, 40, 0, 0, 1),
    ("bajada 3", 1, 46, 0, 0, 1),
    ("subida", 7, 48, None, None, 0),
    ("remate", 1, 47, 0, 0, 0),
    ("drop 1", 24, 48, 0, 0, 0),
    ("solo ritmo", 8, 8, 0, 0, None),
    ("drop 2", 16, 48, 0, 0, 0),
    ("salida: la melodía se va", 8, 64, 0, 0, -1),
    ("salida: batería y bajo", 8, 16, 0, 0, None),
    ("salida: solo batería", 16, 0, 0, None, None),
]
total = sum(f[1] for f in FORMA)
N = int((total * C + 4) * SR)
at = lambda c: int(round(c * C * SR))
inicio, c = {}, 0
for f in FORMA:
    inicio[f[0]] = c
    c += f[1]

FUNDE = int(0.006 * SR)


def capa(src, cual):
    """acomoda una capa por secciones; los cortes caen justo antes del golpe, con un fundido de 6 ms"""
    y = np.zeros((N, 2), np.float32)
    for nombre, n, desde, *vol in FORMA:
        if vol[cual] is None:
            continue
        a, i = int(round((F0 + desde * C) * SR)) - FUNDE, at(inicio[nombre]) - FUNDE
        largo = at(n) + FUNDE
        if i < 0:
            a, largo, i = a - i, largo + i, 0
        x = src[a:a + largo].copy()
        r = np.linspace(0, 1, FUNDE)[:, None]
        x[:FUNDE] *= r
        x[-FUNDE:] *= r[::-1]
        y[i:i + len(x)] += x * db(vol[cual])
    return y


def barre(x, a, b, f1, f2, tipo=LowpassFilter):
    """filtro que se abre o se cierra entre los compases a y b (24 dB por octava)"""
    i, j, paso = at(a), at(b), 256
    p = Pedalboard([tipo(f1), tipo(f1)])
    for k in range(i, j, paso):
        f = f1 * (f2 / f1) ** ((k - i) / (j - i))
        p[0].cutoff_frequency_hz = p[1].cutoff_frequency_hz = f
        fin = min(j, k + paso)
        x[k:fin] = p.process(x[k:fin].T, SR, reset=(k == i)).T


def curva(puntos):
    """volumen en dB a lo largo de la mezcla: [(compás, dB), …]"""
    return db(np.interp(np.arange(N) / SR / C, *zip(*puntos)))[:, None].astype(np.float32)


B, G, M = capa(bat, 0), capa(bajo, 1), capa(mel, 2)
s = inicio

# --- movimientos
barre(B, 0, 4, 500, 40, HighpassFilter)
barre(M, s["entrada: la melodía se abre"], s["ritmo 1"], 260, 16000)
barre(M, s["subida"], s["remate"], 120, 1400, HighpassFilter)
barre(M, s["salida: la melodía se va"], s["salida: batería y bajo"], 16000, 260)
SECOS = [s["ritmo 1"], s["ritmo 2"], s["drop 2"]]  # los dos últimos tiempos antes de entrar se quedan sin bombo
for c in SECOS:
    i, j = at(c - 0.5), at(c) - FUNDE
    for x in (B, G):
        x[i:j] *= np.maximum(0.0, 1 - np.arange(j - i) / (0.02 * SR))[:, None]

# --- eco y sala de la melodía: suben en las transiciones
eco = curva([(0, -60), (s["ritmo 1"] - 1.2, -60), (s["ritmo 1"] - 1, -10), (s["ritmo 1"] - 0.01, -10), (s["ritmo 1"], -26),
             (s["ritmo 2"] - 1, -20), (s["ritmo 2"] - 0.01, -8), (s["ritmo 2"], -26), (s["bajada 1"], -16), (s["subida"], -12),
             (s["remate"], -7), (s["drop 1"] - 0.01, -7), (s["drop 1"], -28), (s["solo ritmo"] - 1, -28),
             (s["solo ritmo"] - 0.6, -7), (s["solo ritmo"], -7), (s["drop 2"], -28), (s["salida: la melodía se va"], -20),
             (s["salida: batería y bajo"], -8), (total, -8)])
envio = M * eco
ecos = Pedalboard([HighpassFilter(350), Delay(0.75 * T, 0.45, 1.0), LowpassFilter(6000)])(envio.T, SR).T
ecos[:, 1] = np.roll(ecos[:, 1], int(0.011 * SR))
sala = Pedalboard([HighpassFilter(300), Reverb(room_size=0.82, damping=0.45, wet_level=1.0, dry_level=0.0, width=1.0)])(
    (envio + ecos * 0.4).T, SR).T

# --- efectos: subidas de aire, platillos y redoble. Sin notas, para no chocar con la tonalidad
FX = np.zeros((N, 2), np.float32)


def suma(x, c, v):
    i = at(c)
    x = x[:N - i]
    FX[i:i + len(x)] += (x * db(v)).astype(np.float32)


def aire(n):
    k = at(n)
    x = azar.normal(0, 0.25, (k, 2)).astype(np.float32)
    p = Pedalboard([HighpassFilter(300), HighpassFilter(300), LowpassFilter(2000)])
    for q in range(0, k, 256):
        u = q / k
        p[0].cutoff_frequency_hz = p[1].cutoff_frequency_hz = 300 * 14 ** u
        p[2].cutoff_frequency_hz = 1800 * 8 ** u
        x[q:q + 256] = p.process(x[q:q + 256].T, SR, reset=(q == 0)).T
    u = np.linspace(0, 1, k)[:, None]
    return x * u ** 2.2 * np.minimum(1, (1 - u) * k / (0.01 * SR))


def platillo(seg):
    k = int(seg * SR)
    x = Pedalboard([HighpassFilter(3200), HighpassFilter(3200), LowpassFilter(13000)])(azar.normal(0, 0.3, (2, k)).astype(np.float32), SR).T
    return x * np.exp(-np.arange(k) / SR * 5 / seg)[:, None]


def palma():
    k = int(0.16 * SR)
    t = np.arange(k) / SR
    e = sum(np.exp(-np.maximum(0, t - d) * 190) * (t >= d) for d in (0, 0.011, 0.021)) * 0.6 + np.exp(-t * 26) * 0.35
    x = azar.normal(0, 0.3, (2, k)).astype(np.float32) * e.astype(np.float32)
    return Pedalboard([HighpassFilter(900), PeakFilter(1500, 6, 0.8), LowpassFilter(9000)])(x, SR).T


def abierto():
    k = int(0.12 * SR)
    x = Pedalboard([HighpassFilter(7500), HighpassFilter(7500)])(azar.normal(0, 0.3, (2, k)).astype(np.float32), SR).T
    return x * np.exp(-np.arange(k) / SR * 30)[:, None]


for c, n, v in ((s["ritmo 1"], 4, -15), (s["ritmo 2"], 4, -14), (s["drop 1"], 8, -9), (s["drop 2"], 4, -12)):
    suma(aire(n), c - n, v)
for c, v in ((s["ritmo 1"], -11), (s["ritmo 2"], -12), (s["bajada 1"], -14), (s["drop 1"], -7), (s["drop 1"] + 16, -14),
             (s["solo ritmo"], -15), (s["drop 2"], -9), (s["salida: la melodía se va"], -14), (s["salida: solo batería"], -17)):
    suma(platillo(2.6), c, v)
a = s["subida"]
golpes = [(a + k / 4, -23 + 5 * k / 16) for k in range(16)] + [(a + 4 + k / 8, -18 + 4 * k / 16) for k in range(16)] + \
         [(a + 6 + k / 16, -14 + 4 * k / 16) for k in range(16)]
for c, v in golpes:
    suma(palma(), c, v)
for sec, n, v in (("ritmo 2", 16, -21), ("drop 1", 24, -19), ("drop 2", 16, -18)):
    for k in range(n * 4):
        suma(abierto(), s[sec] + (k + 0.5) / 4, v)

# --- cada capa por su lado
ancho = lambda x, g: np.stack([x.mean(1) + (x[:, 0] - x[:, 1]) / 2 * g, x.mean(1) - (x[:, 0] - x[:, 1]) / 2 * g], 1)


def abre(x, g, desde):
    """más ancho solo arriba de cierta frecuencia: los graves se quedan al centro"""
    lado = ((x[:, 0] - x[:, 1]) / 2)[None].astype(np.float32)
    alto = Pedalboard([HighpassFilter(desde)])(lado, SR)[0] * g
    m = x.mean(1)
    return np.stack([m + alto, m - alto], 1)


B = Pedalboard([HighpassFilter(28), LowShelfFilter(70, 1.0), PeakFilter(320, -1.5, 1.0), PeakFilter(3500, 1.5, 0.8), HighShelfFilter(8000, 4.0)])(B.T, SR).T
B = B + 0.25 * np.tanh(3 * B) / 3 * 1.0  # calor en paralelo
B = abre(B, db(4), 400)
g1 = G.mean(1, keepdims=True)
arm = Pedalboard([HighpassFilter(180), LowpassFilter(2500)])(np.tanh(6 * g1).T.astype(np.float32), SR).T  # armónicos: el bajo se oye en el celular
G = np.repeat(Pedalboard([HighpassFilter(30)])(g1.T, SR).T + 0.10 * arm * np.minimum(1, np.abs(g1).max()), 2, 1)
M = Pedalboard([HighpassFilter(110), PeakFilter(450, -2.0, 0.6), PeakFilter(3200, 2.0, 0.8), HighShelfFilter(7000, 4.5)])(M.T, SR).T
M = abre(M, db(0.5), 200)  # el drop ya viene muy abierto: más ancho se perdería en bocinas de un solo canal

# el aire, los ecos y la sala respiran con el bombo
f = (np.arange(N) / SR % T) / T
pulso = (db(-9) + (1 - db(-9)) * np.minimum(1, f / 0.55))[:, None].astype(np.float32)
hay = np.zeros(N, np.float32)
for nombre, n, _, v, *_ in FORMA:
    if v is not None and not nombre.startswith(("bajada", "remate")):
        hay[at(s[nombre]):at(s[nombre] + n)] = 1
pulso = 1 + (pulso - 1) * hay[:, None]
if len(sys.argv) > 3:  # para revisar: cada capa en su archivo
    for n, x in (("b", B), ("g", G), ("m", M), ("arm", 0.10 * arm), ("eco", ecos), ("sala", sala * 0.55), ("fx", FX)):
        sf.write(f"{sys.argv[3]}/{n}.wav", x[at(112):at(136)], SR)
Y = B + G + M + (ecos + sala * 0.55 + FX) * pulso

def limita(x, techo):
    """limitador que mira 4 ms adelante y mide el pico real (4 veces la frecuencia); no recorta, solo baja el volumen un instante"""
    pico = np.abs(resample_poly(x, 4, 1, axis=0)).max(1)[:len(x) * 4].reshape(-1, 4).max(1)
    baja = np.minimum(1, techo / np.maximum(pico, 1e-9))
    k = int(0.004 * SR) | 1
    baja = minimum_filter1d(baja, 2 * k + 1)
    baja = np.minimum(baja, lfilter([0.0004], [1, -0.9996], baja, zi=[0.9996 * baja[0]])[0])  # suelta despacio
    v = np.hanning(k + 2)[1:-1]
    return x * np.convolve(baja, v / v.sum(), "same")[:, None]


# --- máster: pegamento, brillo hacia la pista de Maccabi House, −11 LUFS y pico real < −1 dB
Y = Pedalboard([LowShelfFilter(110, 0.5), PeakFilter(6500, 1.0, 0.6), HighShelfFilter(10000, 0.5),
                Compressor(-14, 1.6, 25, 160)])(Y.T.astype(np.float32), SR).T
metro = pyloudnorm.Meter(SR)
META = -11.0  # como la pista de Maccabi House (−11.9), un poco más fuerte y sin aplastar el bombo
g = META - metro.integrated_loudness(Y.astype(float))


def redondea(x, rodilla=0.6):
    """recorte suave de los golpes más altos, a 4 veces la frecuencia para que no raspe"""
    a = resample_poly(x, 4, 1, axis=0)
    m = np.abs(a)
    a = np.where(m > rodilla, np.sign(a) * (rodilla + (1.05 - rodilla) * np.tanh((m - rodilla) / (1.05 - rodilla))), a)
    return resample_poly(a, 1, 4, axis=0)


for _ in range(4):
    R = redondea(Y * db(g))
    Z = limita(R, db(-1.3))
    falta = META - metro.integrated_loudness(Z.astype(float))
    if abs(falta) < 0.15:
        break
    g += falta
fin = int((total * C + 2.5) * SR)
Z = Z[:fin]
Z[-int(1.5 * SR):] *= np.linspace(1, 0, int(1.5 * SR))[:, None] ** 2
sf.write(salida, Z, SR, subtype="PCM_24")
for f in FORMA:
    t = s[f[0]] * C
    print(f"{int(t // 60)}:{t % 60:04.1f}  {f[0]} ({f[1]} compases)")
e = lambda x: np.abs(x[at(32):at(160)]).max(1)[:at(128) // 2205 * 2205].reshape(-1, 2205).max(1)
for n, a, b in (("recorte suave", Y * db(g), R), ("limitador", R, np.pad(Z, ((0, N - len(Z)), (0, 0))))):
    d = 20 * np.log10(e(a) / e(b))
    print(f"{n}: normal {np.median(d):.1f} dB, fuerte {np.percentile(d, 95):.1f}, máximo {d.max():.1f} en el compás {32 + d.argmax() * 0.05 / C:.1f}")
print(f"dura {len(Z) / SR:.1f} s, {metro.integrated_loudness(Z.astype(float)):.1f} LUFS, ganancia {g:.1f} dB")
