"""Sonido de videos/demo-peludo-escena.json: 18 s a 120 BPM. Pasos en el sendero, escalones que suben de tono, disco y la fiesta desde el segundo 12."""
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
import soundfile

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _sintes import SR, Pista, abre, bombo, db, hz, maestro, onda, palma, pasabajos, plato, sala

DUR = 18
DROP = 12
P = Pista(120, [('todo', DUR // 2, 'x')])
en = lambda t: t * 8
eje = lambda d: np.arange(int(d * SR)) / SR
base, pasos, colchon = P.bus(), P.bus(), P.bus()


def tono(f0, f1, d, cae, curva=1.0, arm=0.25):
    t = eje(d)
    a = 2 * np.pi * np.cumsum(f0 * (f1 / f0) ** ((t / d) ** curva)) / SR
    return ((np.sin(a) + arm * np.sin(2 * a)) * np.exp(-t * cae) * np.minimum(1, t / 0.004) * np.minimum(1, (d - t) / 0.01)).astype(np.float32)


ACORDES = [(45, (57, 60, 64, 67)), (41, (57, 60, 65, 69)), (48, (55, 60, 64, 67)), (43, (55, 59, 62, 67))]
bajo = []
for k in range(DUR * 2):
    t = k / 2
    raiz, notas = ACORDES[int(t // 2) % 4]
    fiesta = t >= DROP
    if fiesta or t < 10.5:
        P.pon(base, bombo(49, 0.24, 0.25, 1.3), en(t), -12.5 if fiesta else -17)
    P.pon(base, plato(0.05, 70), en(t + 0.25), -21 if fiesta else -27, 0.2)
    if fiesta:
        for j in (1, 3):
            P.pon(base, plato(0.03, 90), en(t + j * 0.125), -27, -0.3)
        if k % 2:
            P.pon(base, palma(), en(t), -19)
    if fiesta or t < 10.5:
        bajo += [(en(t) + j, 0.8, raiz + (12 if j == 3 else 0), 1.0) for j in (1, 2, 3)] if fiesta else [(en(t), 2.2, raiz, 0.75)]
    for j, m in enumerate((0, 2, 1, 3)):
        f = hz(notas[(m + k) % 4] + 12)
        P.pon(base, tono(f, f, 0.4, 11, 1, 0.4), en(t + j * 0.125), (-20 if (j + k) % 2 else -17) - (0 if fiesta else 7), 0.45 * (-1) ** j)


def pisa(t, i, g=-17, alto=1.0):
    P.pon(pasos, tono((210 if i % 2 else 185) * alto, (95 if i % 2 else 84) * alto, 0.16, 14, 0.5, 0.1), en(t) + 0.2, g, 0.15 * (-1) ** i)


for i, t in enumerate((0.5, 1, 1.5, 2, 2.5, 3, 5, 5.5, 6)):
    pisa(t, i)
for i in range(8):  # escalones de madera
    pisa(6.75 + i * 0.25, i, -18, 1.5 + 0.14 * i)
    f = hz(69 + (0, 2, 4, 7, 9, 12, 14, 16)[i])
    P.pon(pasos, tono(f, f, 0.22, 18, 1, 0.2), en(6.75 + i * 0.25), -25)
for i in range(5):
    pisa(8.75 + i * 0.25, i, -23, 1.4)
P.pon(pasos, tono(300, 900, 0.22, 9, 0.7, 0.2), en(3.42), -17)     # sorpresa
P.pon(pasos, tono(260, 760, 0.2, 9, 0.7, 0.2), en(10.3), -17)      # se asoma
for t, a, b in ((10.95, 300, 900), (11.15, 900, 260), (11.35, 280, 1000)):  # disco
    P.pon(pasos, tono(a, b, 0.17, 5, 1, 0.5), en(t), -21, -0.2)
P.pon(pasos, tono(220, 1300, 0.55, 0.6, 1.4, 0.2) * np.linspace(0.1, 1, int(0.55 * SR)).astype(np.float32), en(11.44), -25)  # subida
P.pon(pasos, plato(0.9, 5), en(DROP), -24)
f, vol, g = P.linea(bajo, d=0.12, s=0.5)
base += (pasabajos(onda(f, 0, 0.0), 160 + 500 * g, 0.15) * vol * db(-17))[:, None]
for c in range(DUR // 2):
    for i, m in enumerate(ACORDES[c % 4][1]):
        t = eje(1.98)
        P.pon(colchon, (np.sin(2 * np.pi * hz(m) * t) * np.minimum(1, t / 0.3) * np.minimum(1, (1.98 - t) / 0.3)).astype(np.float32), c * 16, -26 if c < 6 else -30, (i - 1.5) * 0.4)
y = base * db(-2) + colchon + pasos + sala(base, 0.5) * db(-16)
y = maestro(abre(y, 1.1, 260), -15.0, -1.5)[:DUR * SR]
n = int(0.02 * SR)
y[:n] *= np.linspace(0, 1, n)[:, None]
y[-n:] *= np.linspace(1, 0, n)[:, None]
sal = Path(__file__).resolve().parent.parent / 'public/audio/demo-peludo-escena.mp3'
with tempfile.NamedTemporaryFile(suffix='.wav') as tmp:
    soundfile.write(tmp.name, y, SR)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp.name, '-b:a', '192k', str(sal)], check=True)
