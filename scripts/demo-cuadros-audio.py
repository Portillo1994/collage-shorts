"""Sonido de videos/demo-peludo-cuadros.json: 14 s a 120 BPM, base suave y una pisada en cada contacto (cada medio segundo)."""
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
import soundfile

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _sintes import SR, Pista, abre, bombo, db, hz, maestro, onda, palma, pasabajos, plato, sala

DUR = 14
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
    P.pon(base, bombo(49, 0.24, 0.25, 1.3), en(t), -13)
    P.pon(base, plato(0.05, 70), en(t + 0.25), -24, 0.2)
    if k % 2:
        P.pon(base, palma(), en(t), -22)
    bajo += [(en(t) + j / 2, 1.1, raiz, 1.0) for j in (0, 3, 6)]
    for j, m in enumerate((0, 2, 1, 3)):
        f = hz(notas[(m + k) % 4] + 12)
        P.pon(base, tono(f, f, 0.4, 11, 1, 0.4), en(t + j * 0.125), -23 if (j + k) % 2 else -20, 0.45 * (-1) ** j)
    P.pon(pasos, tono(210 if k % 2 else 185, 95 if k % 2 else 84, 0.16, 14, 0.5, 0.1), en(t) + 0.2, -14, 0.15 * (-1) ** k)
f, vol, g = P.linea(bajo, d=0.12, s=0.5)
base += (pasabajos(onda(f, 0, 0.0), 160 + 500 * g, 0.15) * vol * db(-17))[:, None]
for c in range(DUR // 2):
    for i, m in enumerate(ACORDES[c % 4][1]):
        t = eje(1.98)
        P.pon(colchon, (np.sin(2 * np.pi * hz(m) * t) * np.minimum(1, t / 0.3) * np.minimum(1, (1.98 - t) / 0.3)).astype(np.float32), c * 16, -30, (i - 1.5) * 0.4)
y = base * db(-2) + colchon + pasos + sala(base, 0.5) * db(-16)
y = maestro(abre(y, 1.1, 260), -15.0, -1.5)[:DUR * SR]
n = int(0.01 * SR)
y[:n] *= np.linspace(0, 1, n)[:, None]
y[-n:] *= np.linspace(1, 0, n)[:, None]
sal = Path(__file__).resolve().parent.parent / 'public/audio/demo-peludo-cuadros.mp3'
with tempfile.NamedTemporaryFile(suffix='.wav') as tmp:
    soundfile.write(tmp.name, y, SR)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp.name, '-b:a', '192k', str(sal)], check=True)
