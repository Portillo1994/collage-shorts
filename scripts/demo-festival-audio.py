"""Sonido de videos/demo-festival.json: 22 s a 120 BPM. Noche tranquila (grillos y percusión suave a lo lejos), cada paso y cada cosa que toca suena, y en el segundo 16 entra el house.

Uso: npx esbuild src/lib/caricaturaFestival.ts --bundle --format=cjs --outfile=out/fest.cjs
     node -e "require('fs').writeFileSync('out/pasos.json',JSON.stringify(require('./out/fest.cjs').pasosFestival()))"
     python3 scripts/demo-festival-audio.py out/pasos.json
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


def rueda(d):
    t = eje(d)
    r = pasabajos(azar.normal(0, 1, len(t)).astype(np.float32), np.full(len(t), 420, np.float32), 0.1)
    r /= np.abs(r).max()
    return (r * (0.7 + 0.3 * np.sin(2 * np.pi * 9 * t)) * np.minimum(1, t / 0.08) * np.minimum(1, (d - t) / 0.35)).astype(np.float32)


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

# pasos: los segundos exactos en que cada pie toca el piso (salen de pasosFestival() en src/lib/caricaturaFestival.ts)
for i, (t, madera) in enumerate(json.loads(Path(sys.argv[1]).read_text())):
    P.pon(efectos, tono(260 if madera else 190, 95, 0.1, 28, 0.35 if madera else 0.1), en(t), -15 if madera else -19, 0.1 * (-1) ** i)
    P.pon(efectos, plato(0.035, 90, 2200), en(t), -27 if madera else -23)
P.pon(efectos, tono(1900, 1500, 0.07, 45, 0.6), en(3.52), -21, -0.2)       # agarra la lata
for i, t in enumerate((4.98, 5.2, 5.42)):                                   # tragos
    P.pon(efectos, tono(230 + 30 * i, 120, 0.09, 30, 0.3), en(t), -19)
P.pon(efectos, plato(0.12, 22, 1500), en(6.22), -25, 0.1)                   # la avienta
for k, (f0, v) in enumerate(((1450, -14), (1180, -18), (1320, -23))):       # cae en el bote
    P.pon(efectos, tono(f0, f0 * 0.9, 0.2, 20, 0.8), en(6.77 + 0.09 * k), v, 0.35)
P.pon(efectos, tono(150, 80, 0.16, 18, 0.4), en(6.78), -16, 0.35)
P.pon(efectos, tono(140, 70, 0.14, 20, 0.3), en(9.16), -15)                 # se recarga en la caja
for t in (9.24, 9.4):
    P.pon(efectos, tono(620, 700, 0.09, 14, 0.7), en(t), -30, 0.2)
P.pon(efectos, rueda(2.2), en(9.5), -15, 0.25)                              # ruedas
P.pon(efectos, tono(180, 90, 0.1, 25, 0.3), en(15.3), -18)                  # manos en la mesa
P.pon(efectos, tono(700, 260, 0.06, 45, 0.6), en(15.98), -13)               # botón
P.pon(efectos, platillo(1.8), en(DROP), -19)
nivel = np.interp(np.arange(P.N) / SR, [0, 15.4, 15.6, DROP - 0.01, DROP], [2.6, 2.2, 0.3, 0.3, 0.8]).astype(np.float32)[:, None]   # silencio corto antes del golpe
y = club * nivel + sala(club, 0.5) * nivel * db(-19) + (efectos + sala(efectos, 0.3) * db(-22)) * db(4) + noche * db(3)
y = maestro(y, -14.5, -1.5)[:DUR * SR]
m = int(0.03 * SR)
y[:m // 6] *= np.linspace(0, 1, m // 6)[:, None]
y[-m:] *= np.linspace(1, 0, m)[:, None]
for a, b in ((0, 3), (3, 7), (7, 9), (9, 11.4), (11.4, 13.5), (13.5, 15.4), (15.4, 16), (16, 22)):
    print(f'{a}-{b} s: {20 * np.log10(np.sqrt(np.mean(y[int(a * SR):int(b * SR)] ** 2))):.1f} dB')
with tempfile.NamedTemporaryFile(suffix='.wav') as tmp:
    soundfile.write(tmp.name, y, SR)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp.name, '-b:a', '192k', str(RAIZ / 'public/audio/demo-festival.mp3')], check=True)
