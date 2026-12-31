"""Sonido de videos/zamna-amnesia.json: 42.5 s a 120 BPM. La voz va en off, en una sola toma; la música cuenta la historia: fiesta, se prende la luz y se calla,
noche vacía, la cabina que no para, lo que se oye desde el camino, entra completa en el 26.5 y casi se apaga antes de volver al inicio.
Uso: python3 scripts/zamna-amnesia-audio.py  (los segundos son los mismos de src/lib/caricaturaAmnesia.ts)"""
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
import soundfile
from scipy.ndimage import gaussian_filter1d

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _sintes import SR, Pista, bombo, db, hz, maestro, onda, palma, pasabajos, plato, platillo, sala

DUR, LUZ, DROP = 42.5, 1.65, 26.5
RAIZ = Path(__file__).resolve().parent.parent
P = Pista(120, [('todo', 23, 'x')])
en = lambda t: t * 8
eje = lambda d: np.arange(int(d * SR)) / SR
azar = np.random.default_rng(3)
club, efectos, noche, cuerdas = (P.bus() for _ in range(4))


def tono(f0, f1, d, cae, arm=0.2):
    t = eje(d)
    a = 2 * np.pi * np.cumsum(f0 * (f1 / f0) ** (t / d)) / SR
    return ((np.sin(a) + arm * np.sin(2 * a)) * np.exp(-t * cae) * np.minimum(1, t / 0.003) * np.minimum(1, (d - t) / 0.01)).astype(np.float32)


def cuerda(m, d=0.9):
    """guitarra de nailon sencilla: ruido que da vueltas en un retardo"""
    k = int(SR / hz(m))
    y = np.zeros(int(d * SR), np.float32)
    y[:k] = np.convolve(azar.uniform(-1, 1, k + 7), np.ones(8) / 8, 'valid')[:k]
    for i in range(k, len(y), k):
        a = y[i - k:i]
        b = 0.5 * (a + np.roll(a, 1)) * 0.994
        y[i:i + k] = b[:len(y) - i]
    return y * np.minimum(1, (d - eje(d)[:len(y)]) / 0.05)


def grillo():
    t = eje(0.34)
    return (np.sin(2 * np.pi * 4300 * t) * np.maximum(0, np.sin(2 * np.pi * 26 * t)) ** 2 * np.sin(np.pi * t / 0.34)).astype(np.float32)


# casa balear en sol menor, la misma en todo el video; lo que cambia es desde dónde se oye
ACORDES = [(31, (55, 58, 62, 65)), (36, (55, 60, 63, 67)), (34, (53, 58, 62, 65)), (29, (53, 57, 60, 65))]
MELODIA = [(0, 74), (0.75, 72), (1.5, 70), (2.5, 67), (4, 70), (4.75, 72), (5.5, 74), (6.5, 77)]
suena = lambda t: t < LUZ or 15.5 <= t < DROP - 0.25 or t >= DROP
bajo = []
for k in range(int(DUR * 2)):
    t = k / 2
    if not suena(t):
        continue
    raiz, notas = ACORDES[int((t + 1.5) // 2) % 4]
    entera = t < LUZ or t >= DROP
    if entera or 22 > t or t % 1 == 0 or t < DROP:
        P.pon(club, bombo(49, 0.26, 0.3, 1.5), en(t), -9 if entera else -12)
    P.pon(club, plato(0.07, 45), en(t + 0.25), -19 if entera else -23, 0.2)
    bajo += [(en(t) + j, 0.8, raiz + 12 * (j == 3), 1.0) for j in (1, 2, 3)]
    if k % 2 and (entera or t > 18):
        P.pon(club, palma(), en(t), -15 if entera else -20)
    for j in ((1.5, 3) if k % 2 else (0, 2.5)):
        for i, m in enumerate(notas):
            P.pon(club, tono(hz(m), hz(m), 0.2, 13, 0.5), en(t) + j, -20 if entera else -22, (i - 1.5) * 0.35)
# campanas del golpe: la frase que se queda
for v in range(4):
    for j, m in MELODIA:
        t = DROP + v * 4 + j / 2
        if t < DUR - 0.3 and not 37 <= t < 41.4:
            P.pon(club, tono(hz(m), hz(m), 0.6, 6, 0.35), en(t), -17, 0.25 * (-1) ** int(j))
f, vol, g = P.linea(bajo, d=0.12, s=0.5)
club += (pasabajos(onda(f, 0, 0.0), 220 + 800 * g, 0.2) * vol * db(-12))[:, None]
s = np.arange(P.N) / SR
#          fiesta        | cerrando   | de cerca       | empleados | desde el camino    | se la pone | golpe
puntos_c = [(0, 9000), (1.4, 9000), (LUZ, 300), (15.5, 700), (18.05, 900), (18.15, 5200), (21.55, 5200), (21.65, 620), (24.4, 620), (24.95, 1500), (26.2, 5200), (DROP - 0.01, 6000), (DROP, 17000),
            (36.9, 17000), (37.3, 2600), (38.3, 700), (40.3, 380), (41.4, 5000), (41.5, 17000)]
puntos_n = [(0, -4), (1.4, -4), (LUZ, -30), (15.4, -40), (15.6, -11), (18.05, -10), (18.15, -5), (21.55, -5), (21.65, -9), (24.4, -9), (26.2, -4), (DROP - 0.26, -40), (DROP - 0.01, -40), (DROP, -1),
            (36.9, -2), (38.3, -8), (40.3, -13), (41.2, -7), (41.4, -30), (41.5, -4), (DUR, -4)]
corte = np.interp(s, *zip(*puntos_c)).astype(np.float32)
nivel = db(np.interp(s, *zip(*puntos_n)))[:, None].astype(np.float32)
club = np.stack([pasabajos(club[:, c].copy(), corte, 0.1) for c in (0, 1)], 1) * nivel
# noche vacía y día de campo
for i, t in enumerate(np.arange(1.9, 9.0, 0.86)):
    P.pon(noche, grillo(), en(t), -31, 0.7 * (-1) ** i)
for i, t in enumerate(np.arange(15.6, 26, 0.86)):
    P.pon(noche, grillo(), en(t), -36, 0.7 * (-1) ** i)
for i, t in enumerate(np.arange(9.3, 15.3, 0.11)):   # chicharras
    P.pon(noche, plato(0.07, 40, 5200), en(t), -44 + 3 * np.sin(t * 2), 0.5)
FRASE = [0, 7, 12, 15, 12, 7, 10, 7]
for k in range(int((15.3 - 2.75) / 0.25)):
    t = 2.75 + k / 4
    raiz = ACORDES[int((t - 0.75) // 2) % 4][0] + 24
    dia = t > 9.2
    if k % 8 == 0:
        P.pon(cuerdas, cuerda(raiz - 12, 1.2), en(t), -13)
    if dia or k % 4 in (0, 3):
        P.pon(cuerdas, cuerda(raiz + FRASE[k % 8], 0.8), en(t), -15 if dia else -18, 0.3 * (-1) ** k)


def golpe(t, f0, f1, d, cae, v, arm=0.4, lado=0.0):
    P.pon(efectos, tono(f0, f1, d, cae, arm), en(t), v, lado)


# interruptor: clac, zumbido del foco y la música que se frena
golpe(1.42, 240, 90, 0.12, 24, -8); golpe(1.45, 1800, 1300, 0.05, 50, -14, 0.8)
P.pon(efectos, tono(420, 46, 0.42, 3, 0.7), en(1.6), -15)
P.pon(efectos, tono(120, 120, 0.9, 2, 0.9), en(LUZ), -25)
for t in (2.0, 2.5):   # él sigue bailando
    golpe(t, 200, 95, 0.1, 26, -14, 0.1); P.pon(efectos, plato(0.035, 90, 2300), en(t), -20)
# la lata: tumbos que se acercan, la frena la palma y luego pasa
for i, t in enumerate(list(np.arange(4.2, 5.2, 0.13)) + list(np.arange(7.2, 7.6, 0.1))):
    golpe(t, 1500 + 260 * (i % 3), 900, 0.07, 42, -24 + min(6, i * 0.7), 0.8, 0.4)
golpe(5.64, 300, 140, 0.08, 30, -13)
golpe(6.86, 1900, 1500, 0.09, 36, -17, 0.8); golpe(6.2, 380, 300, 0.06, 40, -20)
# la letra A se afloja
golpe(8.42, 1300, 1200, 0.06, 40, -15, 0.8, 0.2); golpe(8.58, 330, 190, 0.18, 14, -13, 0.7, 0.2)
# el filósofo: martillazos, y el letrero que se cae de un lado
for k in range(1, 8, 2):
    golpe(9.75 + 0.22 * k, 520, 250, 0.1, 30, -11, 0.7); golpe(9.75 + 0.22 * k, 2400, 2200, 0.05, 60, -18, 0.8)
for i, t in enumerate(np.arange(14.0, 14.45, 0.08)):   # cruje antes de caer
    golpe(t, 760 + 90 * (i % 3), 520, 0.05, 44, -25, 0.9, 0.3)
golpe(14.5, 1500, 1000, 0.06, 40, -13, 0.8, 0.3)
for i, t in enumerate((14.6, 14.84, 15.08)):
    golpe(t, 300 - 40 * i, 170, 0.16, 16, -13 - 3 * i, 0.6, 0.4)
golpe(15.05, 900, 700, 0.05, 40, -23)
# la cadena y el reloj
golpe(15.85, 1700, 1500, 0.06, 40, -20, 0.8); golpe(16.1, 1900, 1500, 0.09, 36, -14, 0.8, 0.2); golpe(16.13, 2600, 2500, 0.16, 20, -21, 0.5, 0.2)
golpe(16.62, 200, 90, 0.12, 22, -14)
for t in np.arange(16.75, 18, 0.5):
    golpe(t, 2300, 2100, 0.03, 80, -19, 0.6, 0.3)
golpe(19.1, 700, 500, 0.08, 30, -20, 0.7)
golpe(9.35, 620, 420, 0.09, 26, -17, 0.5); golpe(15.65, 620, 420, 0.09, 26, -18, 0.5)   # placas del año
golpe(31.2, 170, 60, 0.3, 11, -11); P.pon(efectos, platillo(1.0), en(31.2), -23)   # entra el 50
for i, t in enumerate(np.arange(1.98, 2.55, 0.12)):   # los que se van con la luz
    golpe(t, 180, 95, 0.08, 28, -22, 0.1, 0.6 * (-1) ** i)
# pasos del camino: se van, se detienen y regresan
for i, t in enumerate(np.arange(21.7, 24.4, 0.29)):
    golpe(t, 190, 95, 0.1, 26, -21, 0.1, 0.3 * (-1) ** i); P.pon(efectos, plato(0.04, 80, 2000), en(t), -27)
for i, t in enumerate(np.arange(25.55, 26.4, 0.11)):
    golpe(t, 210, 95, 0.09, 26, -17, 0.1, 0.4 * (-1) ** i); P.pon(efectos, plato(0.04, 80, 2000), en(t), -24)
t = eje(1.3)   # sube antes del golpe
ruido = np.cumsum(azar.normal(0, 1, len(t))); ruido = np.diff(ruido, prepend=0)
P.pon(efectos, (ruido / 4 * (t / 1.3) ** 2).astype(np.float32), en(DROP - 1.45), -23)
P.pon(efectos, platillo(1.8), en(DROP), -16)
# pulsera, y la mano que suelta la palanca
golpe(32.6, 240, 130, 0.1, 26, -14); golpe(32.95, 170, 75, 0.13, 22, -10); golpe(32.97, 900, 880, 0.12, 22, -18, 0.6)
golpe(38.75, 1500, 1200, 0.05, 50, -16, 0.8); golpe(40.35, 300, 200, 0.07, 34, -16)
P.pon(efectos, platillo(1.4), en(41.5), -20)
# voz
r = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(RAIZ / 'public/audio/fuente/zamna-amnesia-voz.mp3'), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
x = np.frombuffer(r, np.float32)
voz = np.zeros(P.N, np.float32)
voz[:len(x)] = x / np.sqrt(np.mean(x[np.abs(x) > 0.02] ** 2)) * db(-15)
habla = gaussian_filter1d((gaussian_filter1d(np.abs(voz), 0.04 * SR) > db(-38)).astype(np.float32), 0.05 * SR)[:, None]
agacha = lambda d: db(-d * habla)
y = (club + sala(club, 0.4) * db(-20)) * agacha(9) + (cuerdas * db(2) + sala(cuerdas, 0.4) * db(-12)) * agacha(3) + (efectos + sala(efectos, 0.3) * db(-22)) * db(-1) * agacha(3) + noche * db(3)
y = maestro(y + voz[:, None], -14.5, -1.5)[:int(DUR * SR)]
m = int(0.03 * SR)
y[-m // 3:] *= np.linspace(1, 0.4, m // 3 if len(y[-m // 3:]) == m // 3 else len(y[-m // 3:]))[:, None]
for a, b in ((0, 1.6), (1.7, 2.5), (2.6, 7.5), (9.2, 15.4), (15.6, 18), (18.1, 21.5), (21.7, 26.2), (26.5, 30), (30, 35.4), (35.6, 40), (40, 41.2), (41.5, 42.5)):
    q = slice(int(a * SR), int(b * SR))
    v, o = voz[q], (y[q].mean(1) - 0)
    print(f'{a}-{b} s: {20 * np.log10(np.sqrt(np.mean(y[q] ** 2))):.1f} dB')
fondo = (club * agacha(9) + cuerdas * db(2) * agacha(3) + efectos * db(-1) * agacha(3) + noche * db(3))
con = habla[:, 0] > 0.9
for a, b in ((0, 2.5), (2.5, 15.5), (15.5, 21.6), (21.6, 26.4), (26.5, 35.5), (35.6, 40)):
    q = con & (s >= a) & (s < b)
    print(f'voz sobre el fondo {a}-{b}: {20 * np.log10(np.sqrt(np.mean(voz[q] ** 2)) / np.sqrt(np.mean(fondo[q] ** 2))):.1f} dB')
with tempfile.NamedTemporaryFile(suffix='.wav') as tmp:
    soundfile.write(tmp.name, y, SR)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp.name, '-b:a', '192k', str(RAIZ / 'public/audio/zamna-amnesia.mp3')], check=True)
