"""Sonido de videos/demo-entrada.json: 22 s a 120 BPM. La misma noche y el mismo house de demo-festival-audio.py; aquí suenan los pasos de la paloma, la revisión y la cadena.

Uso: npx esbuild src/lib/caricaturaEntrada.ts --bundle --format=cjs --outfile=out/entrada.cjs
     node -e "require('fs').writeFileSync('out/pasos.json',JSON.stringify(require('./out/entrada.cjs').pasosEntrada()))"
     python3 scripts/demo-entrada-audio.py out/pasos.json
"""
import json
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
import soundfile

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _sintes import SR, Pista, bombo, db, hz, maestro, onda, palma, pasabajos, plato, platillo, sala

DUR, DROP = 22, 16
RAIZ = Path(__file__).resolve().parent.parent
P = Pista(120, [('todo', DUR // 2, 'x')])
en = lambda t: t * 8
eje = lambda d: np.arange(int(d * SR)) / SR
azar = np.random.default_rng(7)
club, efectos, noche = P.bus(), P.bus(), P.bus()


def tono(f0, f1, d, cae, arm=0.2):
    t = eje(d)
    a = 2 * np.pi * np.cumsum(f0 * (f1 / f0) ** (t / d)) / SR
    return ((np.sin(a) + arm * np.sin(2 * a)) * np.exp(-t * cae) * np.minimum(1, t / 0.003) * np.minimum(1, (d - t) / 0.01)).astype(np.float32)


def grillo():
    t = eje(0.34)
    return (np.sin(2 * np.pi * 4300 * t) * np.maximum(0, np.sin(2 * np.pi * 26 * t)) ** 2 * np.sin(np.pi * t / 0.34)).astype(np.float32)


# noche: grillos que callan con la música
for i, t in enumerate(np.arange(0.1, DROP - 0.6, 0.86)):
    P.pon(noche, grillo(), en(t), -34, 0.7 * (-1) ** i)
# base suave que camina con él: conga y contratiempo, cada vez más clara
for k in range(DROP * 4 - 2):
    t = k / 4
    baja = np.interp(t, [0, 12, 15.4], [-25, -21, -17])
    if k % 4 == 0:
        P.pon(club, bombo(48, 0.2, 0.2, 1.1), en(t), baja + 4)
    if k % 8 in (3, 6):
        P.pon(club, tono(260 if k % 8 == 3 else 196, 170, 0.14, 18, 0.2), en(t), baja, 0.3 * (-1) ** k)
    if k % 2:
        P.pon(club, plato(0.05, 60), en(t), baja - 7, 0.2)
ACORDES = [(31, (55, 58, 62, 65)), (31, (55, 58, 62, 65)), (36, (55, 60, 63, 67)), (34, (53, 58, 62, 65))]
# un acorde filtrado por compás antes del golpe
for k in range(8):
    for i, m in enumerate(ACORDES[k % 4][1]):
        P.pon(club, tono(hz(m), hz(m), 1.1, 2.6, 0.15), en(k * 2), -33 + k * 0.6, (i - 1.5) * 0.3)
bajo = []
for k in range((DUR - DROP) * 2):
    t = DROP + k / 2
    raiz, notas = ACORDES[(k // 4) % 4]
    P.pon(club, bombo(49, 0.26, 0.3, 1.5), en(t), -10)
    P.pon(club, plato(0.07, 45), en(t + 0.25), -20, 0.2)
    bajo += [(en(t) + j, 0.8, raiz + 12 * (j == 3), 1.0) for j in (1, 2, 3)]
    if k % 2:
        P.pon(club, palma(), en(t), -16)
    for j in ((1.5, 3) if k % 2 else (0, 2.5)):
        for i, m in enumerate(notas):
            P.pon(club, tono(hz(m), hz(m), 0.2, 13, 0.5), en(t) + j, -21, (i - 1.5) * 0.35)
f, vol, g = P.linea(bajo, d=0.12, s=0.5)
club += (pasabajos(onda(f, 0, 0.0), 220 + 800 * g, 0.2) * vol * db(-13))[:, None]

# pasos: los segundos exactos en que cada pie toca el piso (salen de pasosEntrada() en src/lib/caricaturaEntrada.ts); la paloma pesa más
for i, (t, quien) in enumerate(json.loads(Path(sys.argv[1]).read_text())):
    if t < DROP:
        pesa = quien == 'paloma'
        P.pon(efectos, tono(150 if pesa else 190, 70 if pesa else 95, 0.12, 24, 0.2), en(t), -13 if pesa else -18, 0.1 * (-1) ** i)
        P.pon(efectos, plato(0.035, 90, 2200), en(t), -24)
P.pon(efectos, tono(210, 110, 0.12, 22, 0.4), en(3.27), -13, -0.1)          # palma: alto
P.pon(efectos, tono(330, 300, 0.09, 26, 0.5), en(5.07), -19)                # señala la muñeca
P.pon(efectos, tono(240, 130, 0.1, 26, 0.3), en(6.27), -15)                 # la agarra
for i in range(5):                                                          # cuenta las pulseras
    P.pon(efectos, tono(620 + 70 * i, 600 + 70 * i, 0.07, 34, 0.5), en(7.05 + 0.3 * i), -20, 0.15)
P.pon(efectos, tono(420, 300, 0.22, 10, 0.4), en(8.77), -20)                # sospecha
for t, v in ((10.05, -12), (10.25, -10)):                                   # le pone otra
    P.pon(efectos, tono(170, 75, 0.13, 22, 0.4), en(t), v)
P.pon(efectos, tono(900, 880, 0.12, 22, 0.6), en(10.27), -21, 0.1)
for t in (11.92, 15.62):                                                    # gancho
    P.pon(efectos, tono(1900, 1500, 0.09, 36, 0.8), en(t), -16, 0.2)
    P.pon(efectos, tono(2600, 2500, 0.16, 20, 0.5), en(t + 0.05), -24, 0.2)
for t in (12.27, 12.52, 12.77, 15.22, 15.42):                               # la cadena se arrastra
    P.pon(efectos, plato(0.13, 20, 1500), en(t), -25, -0.2)
P.pon(efectos, tono(200, 90, 0.12, 22, 0.4), en(DROP), -12, 0.1)            # palmadita al poste
P.pon(efectos, platillo(1.8), en(DROP), -19)
nivel = np.interp(np.arange(P.N) / SR, [0, 15.4, 15.6, DROP - 0.01, DROP], [2.6, 2.2, 0.3, 0.3, 0.8]).astype(np.float32)[:, None]   # silencio corto antes del golpe
y = club * nivel + sala(club, 0.5) * nivel * db(-19) + (efectos + sala(efectos, 0.3) * db(-22)) * db(4) + noche * db(3)
y = maestro(y, -14.5, -1.5)[:DUR * SR]
m = int(0.03 * SR)
y[:m // 6] *= np.linspace(0, 1, m // 6)[:, None]
y[-m:] *= np.linspace(1, 0, m)[:, None]
for a, b in ((0, 3), (3, 6), (6, 10), (10, 13), (13, 15.4), (15.4, 16), (16, 22)):
    print(f'{a}-{b} s: {20 * np.log10(np.sqrt(np.mean(y[int(a * SR):int(b * SR)] ** 2))):.1f} dB')
with tempfile.NamedTemporaryFile(suffix='.wav') as tmp:
    soundfile.write(tmp.name, y, SR)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp.name, '-b:a', '192k', str(RAIZ / 'public/audio/demo-entrada.mp3')], check=True)
