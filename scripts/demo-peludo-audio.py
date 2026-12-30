"""Sonido de videos/demo-peludo.json, sintetizado desde cero: base suave a 120 BPM y un efecto por cada contacto de Peludo.
Los tiempos son los de src/lib/peludoPrueba.ts."""
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
import soundfile
from pedalboard import HighpassFilter, LowpassFilter

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _sintes import SR, Pista, abre, azar, bombo, db, fx, hz, maestro, onda, palma, pasabajos, plato, ruido, sala

DUR = 28
P = Pista(120, [('todo', DUR // 2, 'x')])
en = lambda t: t * 8  # segundos → dieciseisavos
eje = lambda d: np.arange(int(d * SR)) / SR
base, efectos, colchon = P.bus(), P.bus(), P.bus()


def tono(f0, f1, d, cae=6.0, curva=1.0, arm=0.25):
    t = eje(d)
    f = f0 * (f1 / f0) ** ((t / d) ** curva)
    a = 2 * np.pi * np.cumsum(f) / SR
    return ((np.sin(a) + arm * np.sin(2 * a)) * np.exp(-t * cae) * np.minimum(1, t / 0.004) * np.minimum(1, (d - t) / 0.01)).astype(np.float32)


def soplo(d, bajo, alto, cae=8.0, sube=0.005):
    t = eje(d)
    return fx(ruido(d), HighpassFilter(bajo), LowpassFilter(alto)) * (np.exp(-t * cae) * np.minimum(1, t / sube) * np.minimum(1, (d - t) / 0.02))[:, None]


def golpe(f=70, d=0.28):
    return tono(f * 2.2, f, d, 14, 0.5, 0.1)


fxs = lambda x, t, v, lado=0.0: P.pon(efectos, x, en(t), v, lado)

# ---------------------------------------------------------------- base: bajo redondo, marimba y batería ligera
ACORDES = [(45, (57, 60, 64, 67)), (41, (57, 60, 65, 69)), (48, (55, 60, 64, 67)), (43, (55, 59, 62, 67))]
activo = lambda t: 2 <= t < 10 or 11 <= t < 14.5 or 15.5 <= t < 18 or 22 <= t < 25
fuerte = lambda t: 15.5 <= t < 18 or 22 <= t < 25
bajo = []
for k in range(DUR * 2):
    t = k / 2
    raiz, notas = ACORDES[int(t // 2) % 4]
    if activo(t):
        P.pon(base, bombo(49, 0.24, 0.25, 1.3), en(t), -11 if fuerte(t) else -14)
        P.pon(base, plato(0.05, 70), en(t + 0.25), -22 if fuerte(t) else -26, 0.2)
        if k % 2 and t >= 7:
            P.pon(base, palma(), en(t), -20 if fuerte(t) else -24)
        for j in ((0, 3, 6) if t >= 7 else (0,)):
            bajo.append((en(t) + j / 2, 1.1, raiz, 1.0))
        for j, m in enumerate((0, 2, 1, 3) if t >= 3.5 else (0, 2)):
            f = hz(notas[(m + k) % 4] + 12)
            P.pon(base, tono(f, f, 0.4, 11, 1, 0.4), en(t + j * 0.125 * (1 if t >= 3.5 else 2)), -23 if (j + k) % 2 else -20, 0.45 * (-1) ** j)
f, vol, g = P.linea(bajo, d=0.12, s=0.5)
base += (pasabajos(onda(f, 0, 0.0), 160 + 500 * g, 0.15) * vol * db(-17))[:, None]
for c in range(DUR // 2):
    raiz, notas = ACORDES[c % 4]
    for i, m in enumerate(notas):
        t = eje(2.3)
        y = sum(np.sin(2 * np.pi * hz(m) * (1 + q) * t) for q in (-0.0015, 0.0015)) * np.minimum(1, t / 0.3) * np.minimum(1, (2.3 - t) / 0.3)
        P.pon(colchon, y.astype(np.float32), c * 16, -34, (i - 1.5) * 0.4)

# ---------------------------------------------------------------- efectos en su cuadro
for t in (0.1, 27.0):  # ronquidos
    d = 0.85
    e = eje(d)
    fxs(fx(ruido(d), LowpassFilter(420), LowpassFilter(420), HighpassFilter(70)) * (np.sin(np.pi * e / d) ** 2 * (0.55 + 0.45 * np.sin(2 * np.pi * 27 * e)))[:, None], t, -4)
for t in (1.55, 1.62):
    fxs(tono(1500, 1900, 0.18, 16), t, -20)
fxs(tono(180, 620, 0.26, 5, 0.6), 1.86, -16)
fxs(golpe(80), 2.2, -12)
fxs(tono(240, 420, 0.22, 7), 2.82, -20)
for i in range(4):  # la mano que saluda
    fxs(soplo(0.16, 900, 3500, 12, 0.05), 3.66 + i * 0.23, -26, 0.4 * (-1) ** i)
fxs(soplo(1.1, 500, 4200, 1.5, 0.5), 5.55, -23)
fxs(tono(300, 900, 0.7, 1.5, 0.7, 0.1), 5.6, -28)
for i in range(5):
    fxs(golpe(95 if i % 2 else 84, 0.16), 7.08 + i * 0.5, -14, 0.15 * (-1) ** i)
fxs(tono(520, 780, 0.2, 9), 9.88, -18)
for t in (10.42, 10.62):
    fxs(tono(330, 300, 0.12, 18), t, -22)
for t in (11.42, 11.94):  # la caja arrastrada
    fxs(soplo(0.32, 180, 1400, 3, 0.03), t, -12)
    fxs(tono(120, 170, 0.3, 4, 1, 0.6), t, -19)
for i in range(6):  # tiembla al levantarla
    fxs(golpe(120, 0.07), 12.86 + i * 0.075, -20)
fxs(tono(130, 330, 0.34, 3, 1, 0.5), 13.12, -18)
fxs(golpe(75), 13.62, -14)
for t in (14.06, 14.22, 14.36):
    fxs(golpe(150, 0.1), t, -16)
for i in range(7):  # sale el rayo
    fxs(tono(hz(76 + (0, 4, 7, 12, 16, 19, 24)[i]), hz(76 + (0, 4, 7, 12, 16, 19, 24)[i]), 0.3, 12), 14.46 + i * 0.035, -21, 0.1 * i - 0.3)
fxs(golpe(60, 0.4), 14.72, -9)
fxs(soplo(0.3, 200, 2500, 12), 14.72, -18)
for i in range(9):
    fxs(golpe(105 if i % 2 else 92, 0.13), 15.53 + i * 0.25, -13, 0.15 * (-1) ** i)
    fxs(soplo(0.1, 700, 3000, 25), 15.53 + i * 0.25, -24)
fxs(tono(210, 900, 0.5, 1.8, 0.7, 0.15), 17.98, -17)
fxs(soplo(0.7, 500, 3500, 2, 0.25), 18.0, -23)
fxs(tono(880, 260, 0.36, 2, 1.2, 0.15), 18.6, -20)
fxs(golpe(70), 18.95, -10)
fxs(tono(500, 1250, 0.3, 4, 1.4), 19.08, -21)
fxs(golpe(48, 0.5), 19.48, -6)
fxs(soplo(0.35, 120, 1800, 10), 19.48, -13)
fxs(golpe(75, 0.2), 19.8, -14)
for i in range(8):  # estrellas
    fxs(tono(hz(88 + (i * 5) % 7), hz(88 + (i * 5) % 7), 0.2, 18), 19.75 + i * 0.12, -29, 0.6 * (-1) ** i)
for i, m in enumerate((84, 88, 91, 96)):
    fxs(tono(hz(m), hz(m), 0.4, 8), 20.8 + i * 0.07, -21)
fxs(tono(200, 560, 0.26, 6), 21.55, -18)
for t in (22, 22.5, 23, 23.5):
    fxs(palma(), t, -9)
fxs(tono(190, 760, 0.4, 2.5, 0.7), 24.02, -18)
for i, m in enumerate((81, 84, 88, 93)):
    fxs(tono(hz(m), hz(m), 0.5, 7), 24.3 + i * 0.05, -21, 0.3 * (-1) ** i)
fxs(golpe(62, 0.35), 24.78, -9)
fxs(fx(tono(420, 190, 0.85, 1.2, 1.3, 0.6)[:, None], LowpassFilter(900)), 25.25, -22)  # bostezo
fxs(golpe(72), 26.2, -13)
fxs(golpe(62, 0.35), 26.88, -13)
fxs(tono(900, 2400, 0.4, 3), 27.25, -29)

mus = (base * db(-2) + colchon) + sala(base, 0.5) * db(-16)
y = mus + efectos + sala(efectos, 0.45) * db(-18)
y = maestro(abre(y, 1.1, 260), -15.0, -1.5)[:DUR * SR]
n = int(0.01 * SR)
y[:n] *= np.linspace(0, 1, n)[:, None]
y[-n:] *= np.linspace(1, 0, n)[:, None]
sal = Path(__file__).resolve().parent.parent / 'public/audio/demo-peludo.mp3'
with tempfile.NamedTemporaryFile(suffix='.wav') as tmp:
    soundfile.write(tmp.name, y, SR)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp.name, '-b:a', '192k', str(sal)], check=True)
print(sal, *[f'{t}-{t + 2}: {20 * np.log10(np.sqrt((y[t * SR:(t + 2) * SR] ** 2).mean()) + 1e-9):.1f}' for t in range(0, DUR, 2)])
