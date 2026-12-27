"""Tres versiones de la pista del DJ incómodo, hechas con sus capas separadas.

Uso: python3 scripts/dj-incomodo-versiones.py neon|house|tecno <capas> <tomas> <salida.wav>
<capas>: drums/bass/other/vocals.wav (demucs). <tomas>: public/audio/fuente (dj-incomodo-toma-*.mp3, ElevenLabs Music, 32 s cada una).
Las capas salen de separar public/audio/fuente/dj-incomodo-track-2.mp3 con demucs (htdemucs_ft). Además: pip install numba pedalboard pyloudnorm soundfile
"""
import subprocess
import sys
from pathlib import Path

import soundfile as sf
from pedalboard import time_stretch

sys.path.insert(0, str(Path(__file__).parent))
from _sintes import *  # noqa: F403

cual, capas, tomas, salida = sys.argv[1:5]
F0 = 0.025
# la melodía original, en dieciseisavos de dos compases (sacada de la pista con basic-pitch): Fa menor
RIFF = [(1, 53), (2, 60), (5, 56), (7, 53), (8, 58), (10, 53), (11, 58), (13, 53), (14, 60),
        (17, 53), (18, 60), (21, 56), (23, 53), (24, 58), (26, 53), (27, 58), (29, 51), (30, 53)]


def mp3(n):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", f"{tomas}/dj-incomodo-toma-{n}.mp3", "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True)
    return np.frombuffer(r.stdout, np.float32).reshape(-1, 2)


def capa(n, bpm, desde, compases, sube=0):
    """pedazo de una capa de la pista, llevado a otro bpm (y otro tono) sin cambiarle el timbre"""
    x = sf.read(f"{capas}/{n}.wav", dtype="float32")[0]
    i = int((F0 + desde * 240 / 122) * SR)
    x = x[i:i + int(compases * 240 / 122 * SR) + SR // 4]
    return x if bpm == 122 and not sube else time_stretch(x.T, SR, stretch_factor=bpm / 122, pitch_shift_in_semitones=sube, transient_mode="crisp").T


def rizo(P, x, capa, largo, f0=0.0, solo=lambda c: True):
    """repite un pedazo de «largo» compases donde suena la capa; las uniones se encadenan con 5 ms"""
    y, F = P.bus(), int(0.005 * SR)
    x = np.concatenate([np.zeros((F, 2), np.float32), x])
    r = np.linspace(0, 1, F, dtype=np.float32)[:, None]
    for k, c in enumerate(P.hay(capa)):
        if not solo(c):
            continue
        a = int(round((f0 + (c % largo) * P.C) * SR))
        z = x[a:a + int(P.C * SR) + F].copy()
        z[:F] *= r
        z[-F:] *= r[::-1]
        i = P.paso(c * 16) - F
        if i < 0:
            z, i = z[-i:], 0
        y[i:i + len(z)] += z
    return y


def corta(P, y, nombre, tiempos=2):
    """deja sin sonido los últimos tiempos antes de una sección: el hueco hace que entre más fuerte"""
    i, j = P.paso(P.ini[nombre] * 16 - tiempos * 4), P.paso(P.ini[nombre] * 16) - int(0.006 * SR)
    y[i:j] *= np.maximum(0, 1 - np.arange(j - i) / (0.015 * SR))[:, None]


def adornos(P, fuertes, suaves):
    y = P.bus()
    for n, seg in fuertes:
        c = P.ini[n]
        P.pon(y, aire(seg * P.C), (c - seg) * 16, -12)
        P.pon(y, platillo(2.8), c * 16, -11)
        P.pon(y, impacto(), c * 16, -9)
    for n in suaves:
        P.pon(y, platillo(2.2), P.ini[n] * 16, -17)
    return y


def redoble(P, y, nombre, compases, v=-15):
    a = P.ini[nombre] * 16
    m = compases * 16
    p = 0
    while p < m - 4:
        P.pon(y, palma(), a + p, v - 10 * (1 - p / m))
        p += 4 if p < m / 2 else 2 if p < m * 0.75 else 1


def en_riff(P, capa, sube=0, largo=0.9, solo=lambda c, p: True):
    return [(c * 16 + p % 16, largo, n + sube, 1.0 if p % 16 in (2, 8, 14) else 0.8)
            for c in P.hay(capa) for p, n in RIFF if p // 16 == c % 2 and solo(c, p)]


mono = lambda x: np.stack([x, x], 1)


def neon():
    """House melódico, 122: sintetizadores nuevos y acordes que cambian debajo de la misma melodía"""
    P = Pista(122, [
        ("entrada", 8, "bat"), ("asoma", 8, "bat riff"), ("ritmo", 16, "bat bajo riff cama"),
        ("bajada", 16, "cama arpegio riff"), ("subida", 8, "cama arpegio riff sube"),
        ("drop", 16, "bat bajo riff cama brillo palma"), ("drop 2", 16, "bat bajo riff cama brillo palma canto arpegio"),
        ("salida", 8, "bat bajo riff")])
    ACORDES = [(37, (61, 65, 68, 72)), (39, (58, 63, 67, 70)), (41, (60, 65, 68, 72)), (36, (60, 63, 68, 70))]  # Re♭ · Mi♭ · Fa m · La♭
    ac = lambda c: ACORDES[c % 8 // 2]
    s = P.ini
    bat = rizo(P, np.concatenate([capa("drums", 122, 0, 32)]), "bat", 32)
    bat = fx(bat, PeakFilter(3500, 1.5, 0.8), HighShelfFilter(8000, 4.0))
    for n in ("ritmo", "drop"):
        corta(P, bat, n)
    for c in P.hay("palma"):
        for t in (4, 12):
            P.pon(bat, palma(), c * 16 + t, -15)
    # bajo que rueda en los huecos del bombo
    f, v, g = P.linea([(c * 16 + p, 0.9, ac(c)[0] + (12 if p == 11 else 0), 1 if p % 4 == 2 else 0.75) for c in P.hay("bajo") for p in (2, 3, 6, 7, 10, 11, 14, 15)], d=0.14, s=0.45)
    bajo = mono(pasabajos((0.6 * onda(f, 0, 0) + 0.4 * onda(f, 1, 0.3)).astype(np.float32), 160 + 900 * g, 0.35) * v
                + np.sin(2 * np.pi * np.cumsum(f.astype(float)) / SR).astype(np.float32) * v * 0.8)
    # la melodía con un punteo de cristal: sierra + cuadrada y un filtro que se abre a lo largo de la pista
    f, v, g = P.linea(en_riff(P, "riff"), d=0.22, s=0.25, r=0.08)
    luz = P.curva([(0, 300), (s["asoma"], 350), (s["ritmo"], 1500), (s["bajada"], 2200), (s["bajada"] + 4, 700), (s["subida"], 1400),
                   (s["drop"] - 0.1, 5000), (s["drop"], 2800), (s["drop 2"], 3600), (s["salida"], 2500), (P.total, 300)])
    o = 0.5 * onda(f, 0, 0) + 0.35 * onda(f * 1.004, 0, 0.4) + 0.3 * onda(f * 2, 1, 0.2)
    riff = mono(pasabajos(o.astype(np.float32), luz * (0.25 + 1.3 * g), 0.45) * v)
    # brillo: la misma melodía una octava arriba con sierras abiertas
    f, v, g = P.linea(en_riff(P, "brillo", 12), d=0.16, s=0.15, r=0.06)
    b = super_sierra(f)
    brillo = np.stack([pasabajos(b[:, k], 900 + 6500 * g, 0.2) for k in (0, 1)], 1) * v[:, None]
    # cama de acordes
    cama = P.bus()
    for voz in range(4):
        f, v, _ = P.linea([(c * 16, 32, ac(c)[1][voz], 1) for c in P.hay("cama") if c % 2 == 0], a=0.25, d=1, s=0.9, r=0.35)
        cama += super_sierra(f, 5, 0.13) * v[:, None] * 0.5
    abierto = P.curva([(0, 600), (s["bajada"], 700), (s["subida"], 1500), (s["drop"], 4200), (s["drop"] + 0.05, 2200), (s["salida"], 2600)])
    cama = np.stack([pasabajos(cama[:, k], abierto, 0.15) for k in (0, 1)], 1)
    # arpegio y canto
    f, v, g = P.linea([(c * 16 + p, 0.8, ac(c)[1][(p * 3) % 4] + 12 * (1 + (p % 8 > 4)), 0.6 + 0.4 * (p % 3 == 0)) for c in P.hay("arpegio") for p in range(16)], d=0.09, s=0.1)
    arp = mono(pasabajos(onda(f, 1, 0), 700 + 4000 * g, 0.3) * v)
    CANTO = [(0, 24, 68), (24, 8, 72), (32, 24, 70), (56, 8, 67), (64, 12, 68), (76, 4, 67), (80, 16, 65), (96, 12, 63), (108, 12, 72), (120, 8, 70)]
    f, v, g = P.linea([(s["drop 2"] * 16 + k * 128 + p, l, n + 12, 1) for k in (0, 1) for p, l, n in CANTO], a=0.03, d=0.8, s=0.75, r=0.12, desliza=0.03)
    vib = f * (1 + 0.004 * np.sin(2 * np.pi * 5.2 * np.arange(P.N) / SR)).astype(np.float32)
    canto = mono(pasabajos((onda(vib, 0, 0) * 0.6 + onda(vib * 1.005, 0, 0.5) * 0.6).astype(np.float32), 1200 + 2500 * g, 0.3) * v)
    ad = adornos(P, [("ritmo", 4), ("drop", 8)], ["asoma", "bajada", "drop 2", "salida"])
    redoble(P, ad, "subida", 8)
    b = P.bombea("bat", -10)
    eco = P.ecos(riff * 0.35 + brillo * 0.25 + arp * 0.5 + canto * 0.4)
    aireado = sala(eco * 0.5 + riff * 0.2 + cama * 0.25 + canto * 0.4 + brillo * 0.2 + arp * 0.3)
    return P, {"bat": (bat, 0), "bajo": (bajo * P.bombea("bat", -8, 0.4), -20), "riff": (riff * (0.4 + 0.6 * b), -18.5), "brillo": (brillo * b, -22),
               "cama": (cama * b, -24), "arpegio": (arp * b, -27), "canto": (canto * b, -22.5), "eco": (eco * b, -27), "sala": (aireado * b, -28), "adornos": (ad, None)}


def house():
    """Tech house, 128: batería y bajo nuevos, la melodía original en pedazos y una voz que pide otra"""
    P = Pista(128, [
        ("entrada", 8, "bat"), ("bajo", 8, "bat bajo"), ("ritmo", 16, "bat bajo mel toque"), ("ritmo con voz", 8, "bat bajo mel toque voz"),
        ("bajada", 8, "mel voz fondo"), ("subida", 8, "mel fondo sube"), ("drop", 16, "bat bajo mel toque voz organo"),
        ("solo ritmo", 8, "bat bajo voz"), ("drop 2", 16, "bat bajo mel toque organo voz"), ("salida", 8, "bat bajo")], vaiven=0.12)
    s = P.ini
    bat = rizo(P, mp3("house"), "bat", 16, F0)
    for n in ("ritmo", "drop", "drop 2"):
        corta(P, bat, n)
    # bajo elástico: contesta al bombo
    PASOS = [(2, 41), (3, 41), (6, 44), (7, 41), (10, 41), (11, 39), (13, 41), (15, 36), (18, 41), (19, 41), (22, 44), (23, 46), (26, 41), (27, 39), (29, 36), (31, 39)]
    f, v, g = P.linea([(c * 16 + p % 16, 1.0 if p % 4 == 3 else 0.8, n, 1 if p % 4 == 2 else 0.8) for c in P.hay("bajo") for p, n in PASOS if p // 16 == c % 2], d=0.1, s=0.4, desliza=0.006)
    x = pasabajos((onda(f, 1, 0) * 0.7 + onda(f, 0, 0.2) * 0.5).astype(np.float32), 140 + 1700 * g ** 1.5, 0.55) * v
    bajo = mono(np.tanh(1.8 * x) * 0.7 + np.sin(2 * np.pi * np.cumsum(f.astype(float)) / SR).astype(np.float32) * v * 0.7)
    # la melodía original a 128: dos compases sí, dos contesta el eco
    seca = rizo(P, capa("other", 128, 48, 16), "mel", 16)
    abre_mel = [c for c in P.hay("mel") if c % 4 < 2 or s["bajada"] <= c < s["drop"]]
    m = np.zeros(P.N, np.float32)
    for c in abre_mel:
        m[P.paso(c * 16) - 200:P.paso(c * 16 + 16) - 200] = 1
    m = lfilter([0.004], [1, -0.996], m).astype(np.float32)[:, None]
    mel = seca * m
    luz = P.curva([(0, 900), (s["ritmo"], 900), (s["ritmo con voz"], 9000), (s["bajada"], 9000), (s["bajada"] + 2, 1200), (s["subida"], 1200), (s["drop"] - 0.5, 14000), (P.total, 14000)])
    mel = np.stack([pasabajos(mel[:, k].astype(np.float32), luz, 0.2) for k in (0, 1)], 1)
    mel = fx(mel, HighpassFilter(180), PeakFilter(3200, 2.0, 0.8), HighShelfFilter(7000, 4))
    # toque: contesta a la melodía con un golpe de madera afinado, en los compases vacíos
    f, v, g = P.linea(en_riff(P, "toque", 12, 0.6, lambda c, p: c % 4 >= 2 and p % 16 in (2, 5, 8, 11, 14)), d=0.07, s=0.0)
    ph = np.cumsum(f.astype(float)) / SR
    toque = mono((np.sin(2 * np.pi * ph + 2.2 * g * np.sin(2 * np.pi * 3.0 * ph)) * v).astype(np.float32))
    # órgano: acorde corto de Fa menor
    org = P.bus()
    for n in (53, 60, 63, 68):
        f, v, g = P.linea([(c * 16 + p, 0.9, n, 1) for c in P.hay("organo") for p in ((3, 6, 11) if c % 2 == 0 else (3, 6, 10, 14))], d=0.12, s=0.3, r=0.04)
        ph = np.cumsum(f.astype(float)) / SR
        org += mono((sum(a * np.sin(2 * np.pi * h * ph) for h, a in ((1, 1), (2, 0.7), (3, 0.45), (4, 0.2), (6, 0.15))) * v).astype(np.float32)) * 0.3
    # voz: «otra, otra, otra, otra más», bajada un pelo para que quede en La♭
    w = time_stretch(fx(mp3("voz")[int(15.3 * SR):int(17.95 * SR)], HighpassFilter(140), Compressor(-26, 4, 3, 90)).T, SR, 1.0, -0.3).T
    w = np.tanh(w / np.abs(w).max() * 1.6)
    ATAQUE = 15.497 - 15.3
    w = w[int(ATAQUE * SR) - 300:].astype(np.float32)
    una = w[:int(0.42 * SR)] * np.minimum(1, (0.42 * SR - np.arange(int(0.42 * SR))) / 900)[:, None].astype(np.float32)
    voz = P.bus()
    for c in P.hay("voz"):
        if c % 4 == 2:
            P.pon(voz, w, c * 16 + 0)
        if c % 8 == 7 and s["bajada"] > c or c % 8 == 3 and c >= s["drop"]:
            P.pon(voz, una, c * 16 + 8, -3, -0.4), P.pon(voz, una, c * 16 + 12, -3, 0.4)
    a = s["subida"] * 16  # se parte cada vez más rápido hasta el drop
    for p in [*range(0, 64, 8), *range(64, 96, 4), *range(96, 108, 2)]:
        d = int(min(0.42, (8 if p < 64 else 4 if p < 96 else 2) * P.T / 4 * 0.95) * SR)
        z = una[:d] * np.minimum(1, (d - np.arange(d)) / 400)[:, None].astype(np.float32)
        P.pon(voz, fx(z, HighpassFilter(140 + p * 5)), a + p, -8 + 6 * p / 120, 0.5 * (-1) ** p if p >= 64 else 0)
    pide = fx(mp3("voz")[int(27.85 * SR):int(29.75 * SR)], HighpassFilter(140), Compressor(-26, 4, 3, 90))  # «súbele, DJ», sola en el hueco antes del drop
    pide = np.tanh(pide / np.abs(pide).max() * 1.6) * np.minimum(1, (len(pide) - np.arange(len(pide))) / 4000)[:, None]
    P.pon(voz, pide.astype(np.float32), a + 128 - len(pide) / SR / P.T * 4, 0)
    # fondo: una nota larga que sube
    f, v, _ = P.linea([(s["bajada"] * 16, 64, 53, 1), (s["bajada"] * 16 + 64, 64, 49, 1), (s["subida"] * 16, 64, 51, 1), (s["subida"] * 16 + 64, 56, 53, 1)], a=0.4, d=1, s=1, r=0.2)
    q = super_sierra(f) + super_sierra(f * 1.5) * 0.6
    lf = P.curva([(0, 300), (s["bajada"], 350), (s["subida"], 900), (s["drop"], 6000), (s["drop"] + 0.1, 300)])
    fondo = np.stack([pasabajos(q[:, k].astype(np.float32), lf, 0.2) for k in (0, 1)], 1) * v[:, None]
    ad = adornos(P, [("ritmo", 4), ("drop", 8), ("drop 2", 4)], ["bajo", "ritmo con voz", "bajada", "solo ritmo", "salida"])
    redoble(P, ad, "subida", 8, -17)
    b = P.bombea("bat", -8)
    eco = P.ecos(mel * 0.45 + voz * 0.4 + toque * 0.35 + org * 0.2, 3, 0.4)
    aireado = sala(eco * 0.4 + org * 0.3 + voz * 0.25 + mel * 0.15 + fondo * 0.3, 0.6)
    return P, {"bat": (bat, 0), "bajo": (bajo * P.bombea("bat", -9, 0.35), -18.5), "mel": (mel * (0.3 + 0.7 * b), -18.5), "toque": (toque * b, -24), "organo": (org * b, -23.5),
               "voz": (voz, -19), "fondo": (fondo, -24), "eco": (eco * b, -27), "sala": (aireado * b, -29), "adornos": (ad, None)}


def tecno():
    """Tecno, 135 y en La menor: bombo con retumbe, línea ácida y la melodía convertida en sirena"""
    S = 4  # Fa menor → La menor, el tono del retumbe del bombo
    P = Pista(135, [
        ("entrada", 16, "bat"), ("ácido", 16, "bat acido"), ("golpes", 8, "bat acido golpe"),
        ("bajada", 16, "mel fondo"), ("subida", 8, "mel fondo acido sube"),
        ("drop", 16, "bat acido sirena golpe"), ("drop 2", 16, "bat acido sirena golpe mel"), ("salida", 16, "bat acido")])
    s = P.ini
    bat = rizo(P, mp3("tecno"), "bat", 16, F0)
    k = P.paso(8 * 16)
    corte = 700 * (30 / 700) ** (np.arange(k) / k)  # la entrada empieza sin graves
    p = Pedalboard([HighpassFilter(700), HighpassFilter(700)])
    for q in range(0, k, 256):
        p[0].cutoff_frequency_hz = p[1].cutoff_frequency_hz = float(corte[q])
        bat[q:min(k, q + 256)] = p.process(bat[q:min(k, q + 256)].T, SR, reset=(q == 0)).T
    for n in ("golpes", "drop", "drop 2"):
        corta(P, bat, n, 2 if n != "drop" else 1)
    # línea ácida: la misma melodía dos octavas abajo, con La repetido en los huecos
    r = dict(RIFF)
    notas = []
    for c in P.hay("acido"):
        for q in range(16):
            n = r.get(q + 16 * (c % 2))
            if n is None and q % 4 == 0:
                continue
            fuerte = n is not None and q % 16 in (2, 5, 11, 14)
            notas.append((c * 16 + q, 1.15 if fuerte else 0.6, (n + S - 12 if n else 45), 1.0 if fuerte else 0.6))
    f, v, g = P.linea(notas, d=0.13, s=0.35, r=0.02, desliza=0.012)
    luz = P.curva([(0, 250), (s["ácido"], 220), (s["golpes"], 900), (s["bajada"], 1500), (s["subida"], 250), (s["drop"] - 0.2, 2600), (s["drop"], 700),
                   (s["drop 2"], 1300), (s["drop 2"] + 12, 2400), (s["salida"], 1500), (P.total - 2, 220)])
    a = acido(onda(f, 0, 0) * 0.8, (luz * (0.4 + 2.2 * g)).astype(np.float32), 0.86) * v
    ac = fx(mono(np.tanh(3.5 * a).astype(np.float32)), HighpassFilter(110), PeakFilter(900, 2, 0.7))
    # golpe: acorde oscuro que se pierde en el eco
    gol = P.bus()
    for n in (57, 60, 64, 67):
        f, v, g = P.linea([(c * 16 + q, 1.2, n, 1) for c in P.hay("golpe") for q in ((3,) if c % 2 == 0 else (6, 11))], d=0.12, s=0.1, r=0.05)
        gol += mono(pasabajos(onda(f, 0, n / 100) * 0.4, 300 + 2600 * g, 0.4) * v)
    # sirena: la melodía con sierras muy desafinadas y sucias
    f, v, g = P.linea(en_riff(P, "sirena", S, 1.0), d=0.2, s=0.45, r=0.04, desliza=0.008)
    q = super_sierra(f, 7, 0.3) + 0.5 * super_sierra(f * 2, 5, 0.25)
    ls = P.curva([(0, 1800), (s["drop"], 1500), (s["drop 2"], 3200), (s["salida"], 5200)])
    sir = np.stack([pasabajos(np.tanh(1.6 * q[:, j]).astype(np.float32), ls * (0.5 + 1.2 * g), 0.4) for j in (0, 1)], 1) * v[:, None]
    # la melodía original, subida de tono y ahogada en una sala enorme
    mel = rizo(P, capa("other", 135, 32, 16, S), "mel", 16)
    mel = fx(mel, HighpassFilter(220))
    f, v, _ = P.linea([(s["bajada"] * 16 + 64 * j, 64, n, 1) for j, n in enumerate((45, 41, 38, 40, 45, 45))], a=0.6, d=1, s=1, r=0.3)  # La · Fa · Re · Mi · La
    q = super_sierra(f, 7, 0.2) + 0.6 * super_sierra(f * 2, 5, 0.2)
    lf = P.curva([(0, 200), (s["bajada"], 220), (s["subida"], 700), (s["drop"], 4500), (s["drop"] + 0.1, 200)])
    fondo = np.stack([pasabajos(q[:, j].astype(np.float32), lf, 0.25) for j in (0, 1)], 1) * v[:, None]
    ad = adornos(P, [("ácido", 4), ("golpes", 4), ("drop", 8), ("drop 2", 4)], ["bajada", "salida"])
    redoble(P, ad, "subida", 8, -14)
    b = P.bombea("bat", -10, 0.7)
    eco = P.ecos(gol * 0.7 + sir * 0.2 + ac * 0.15 + mel * 0.4, 3, 0.55, 300, 4000)
    aireado = sala(mel * 0.8 + eco * 0.6 + gol * 0.4 + fondo * 0.3 + sir * 0.15, 0.93, 250, 0.3)
    return P, {"bat": (bat, 0), "acido": (ac * (0.35 + 0.65 * b), -19.5), "golpe": (gol * b, -23), "sirena": (sir * b, -19), "mel": (mel * b, -25),
               "fondo": (fondo, -23), "eco": (eco * b, -26), "sala": (aireado * b, -25), "adornos": (ad, None)}


P, mezcla = {"neon": neon, "house": house, "tecno": tecno}[cual]()
rms = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9)


def suena(x):
    """volumen de una capa solo donde de verdad suena"""
    q = np.sqrt((x[:len(x) // SR * SR] ** 2).reshape(-1, SR * 2).mean(1)) + 1e-9
    return 20 * np.log10(np.sqrt((q[q > q.max() * 0.1] ** 2).mean()))


bat = suena(mezcla["bat"][0])
Y = P.bus()
ATRAS = {"neon": 3.5, "house": 3.0, "tecno": 4.0}[cual]  # todo lo que no es batería ni bajo va un paso atrás: manda el bombo, como en Maccabi House
for n, (x, meta) in mezcla.items():
    g = 0 if n == "bat" else bat + 14 + (meta or 0) - ATRAS * (n not in ("bajo", "voz")) - suena(x) if meta is not None else 0  # metas pensadas con la batería a −14 dB
    if n == "adornos":
        g = bat + 14
    Y += x.astype(np.float32) * db(g).astype(np.float32)
    if len(sys.argv) > 5:
        sf.write(f"{sys.argv[5]}/{cual}-{n}.wav", x * db(g), SR)
print(cual)
Z = maestro(Y, -10.0 if cual == "tecno" else -11.0)[:int((P.total * P.C + 2.5) * SR)]
Z[-SR:] *= np.linspace(1, 0, SR)[:, None] ** 2
sf.write(salida, Z, SR, subtype="PCM_24")
print("  " + " · ".join(f"{int(c * P.C // 60)}:{int(c * P.C % 60):02d} {n}" for n, c in P.ini.items()), f"· dura {len(Z) / SR:.0f} s")
