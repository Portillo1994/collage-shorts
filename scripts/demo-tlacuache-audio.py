"""Sonido de videos/demo-tlacuache.json: 12 s a 120 BPM. La fiesta suena apagada detrás de la puerta, se abre en el segundo 6.45 y entra completa en el 9."""
import subprocess
import tempfile
from pathlib import Path
import sys

import numpy as np
import soundfile

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _sintes import SR, Pista, bombo, db, hz, maestro, onda, palma, pasabajos, plato, platillo, sala

DUR, PUERTA, DROP, VOZ = 12, 6.45, 9, 2.55
RAIZ = Path(__file__).resolve().parent.parent
P = Pista(120, [('todo', DUR // 2, 'x')])
en = lambda t: t * 8
eje = lambda d: np.arange(int(d * SR)) / SR
club, efectos = P.bus(), P.bus()


def tono(f0, f1, d, cae, arm=0.2):
    t = eje(d)
    a = 2 * np.pi * np.cumsum(f0 * (f1 / f0) ** (t / d)) / SR
    return ((np.sin(a) + arm * np.sin(2 * a)) * np.exp(-t * cae) * np.minimum(1, t / 0.003) * np.minimum(1, (d - t) / 0.01)).astype(np.float32)


ACORDES = [(33, (57, 60, 64, 67)), (33, (57, 60, 64, 67)), (29, (57, 60, 65, 69)), (31, (55, 59, 62, 67))]
bajo = []
for k in range(DUR * 2):
    t = k / 2
    raiz, notas = ACORDES[(k // 4) % 4]
    if not 8.45 < t < DROP:   # silencio corto antes de quedarse
        P.pon(club, bombo(49, 0.26, 0.3, 1.5), en(t), -9)
        P.pon(club, plato(0.07, 45), en(t + 0.25), -19, 0.2)
        bajo += [(en(t) + j, 0.8, raiz + 12 * (j == 3), 1.0) for j in (1, 2, 3)]
        if k % 2:
            P.pon(club, palma(), en(t), -15)
        for j in ((1.5, 3) if k % 2 else (0, 2.5)):
            for i, m in enumerate(notas):
                P.pon(club, tono(hz(m), hz(m), 0.2, 13, 0.5), en(t) + j, -21, (i - 1.5) * 0.35)
f, vol, g = P.linea(bajo, d=0.12, s=0.5)
club += (pasabajos(onda(f, 0, 0.0), 220 + 800 * g, 0.2) * vol * db(-12))[:, None]
s = np.arange(P.N) / SR
corte = np.interp(s, [0, PUERTA, PUERTA + 0.12, 7.6, DROP - 0.01, DROP], [170, 210, 2600, 2100, 1500, 17000]).astype(np.float32)
nivel = db(np.interp(s, [0, 2.4, 2.7, PUERTA, PUERTA + 0.1, 6.95, 7.1, DROP - 0.02, DROP], [-9, -9, -15, -13, -4, -4, -14, -14, -3]))[:, None]
club = np.stack([pasabajos(club[:, c].copy(), corte, 0.1) for c in (0, 1)], 1) * nivel
for i, t in enumerate((0.03, 0.5, 1.0, 1.5, 2.0, 2.4)):   # tenis en la banqueta
    P.pon(efectos, tono(230 if i % 2 else 200, 90, 0.11, 26, 0.1), en(t), -17, 0.12 * (-1) ** i)
    P.pon(efectos, plato(0.035, 90, 2500), en(t), -23)
P.pon(efectos, tono(420, 150, 0.09, 30, 0.6), en(PUERTA - 0.06), -15, -0.4)    # manija
P.pon(efectos, tono(120, 52, 0.3, 10, 0.3), en(PUERTA + 0.05), -11, -0.4)      # golpe de la puerta
for t in (2.7, 4.75):                                                         # cambio de pose
    P.pon(efectos, tono(260, 620, 0.09, 18, 0.1), en(t), -27)
P.pon(efectos, platillo(1.8), en(DROP), -19)
r = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(RAIZ / 'public/audio/fuente/demo-tlacuache-voz.mp3'), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
voz = np.frombuffer(r, np.float32)
voz = voz / np.sqrt(np.mean(voz[np.abs(voz) > 0.02] ** 2)) * db(-16)
v = P.bus()
P.pon(v, voz, en(VOZ))
y = club + sala(club, 0.4) * db(-20) + efectos + v + sala(v, 0.25) * db(-24)
y = maestro(y, -14.5, -1.5)[:DUR * SR]
m = int(0.03 * SR)
y[:m // 6] *= np.linspace(0, 1, m // 6)[:, None]
y[-m:] *= np.linspace(1, 0, m)[:, None]
for a, b in ((0, 2.5), (2.6, 6.1), (6.5, 7), (7, 8.8), (9, 12)):
    print(f'{a}-{b} s: {20 * np.log10(np.sqrt(np.mean(y[int(a * SR):int(b * SR)] ** 2))):.1f} dB')
with tempfile.NamedTemporaryFile(suffix='.wav') as tmp:
    soundfile.write(tmp.name, y, SR)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp.name, '-b:a', '192k', str(RAIZ / 'public/audio/demo-tlacuache.mp3')], check=True)
