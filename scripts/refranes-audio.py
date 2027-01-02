"""Sonido de videos/refranes.json: la música suena de principio a fin y se agacha con la voz; los efectos son grabaciones puestas en el cuadro del contacto.
Necesita public/sfx/refranes/*.mp3 (no están en git: public/sfx/refranes.sonidos.json dice cuáles son).
Uso: python3 scripts/refranes-audio.py"""
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
import soundfile
from scipy.ndimage import gaussian_filter1d

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _sintes import SR, db, maestro

RAIZ = Path(__file__).resolve().parent.parent
DUR = 45.5
N = int(DUR * SR)


def lee(ruta, canales=2, de='public/audio/fuente'):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(RAIZ / de / ruta), '-ac', str(canales), '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(r, np.float32).reshape(-1, canales)


SFX = {q: lee(f'{q}.mp3', 2, 'public/sfx/refranes') for q in ('agua', 'bacia', 'cama', 'cobija', 'gallo', 'guajolote', 'madera', 'pasos', 'resorte', 'ronca')}
efectos = np.zeros((N, 2), np.float32)


def golpes(x, junto=0.2):
    """segundos donde empieza cada sonido de la grabación"""
    e = gaussian_filter1d(np.abs(x).max(1), 0.006 * SR)
    r, t = [], 0
    while t < len(e):
        if e[t] > e.max() * 0.3:
            r.append(max(0, t / SR - 0.02))
            t += int(junto * SR)
        t += 32
    return r


def pon(q, t, nivel, de=0.0, dura=None, entra=0.004, sale=0.06):
    """el trozo [de, de + dura] de la grabación q empieza en t; nivel = pico en dB para golpes, promedio para ambientes (dura > 1.5 s)"""
    x = SFX[q][int(de * SR):int((de + (dura or 99)) * SR)].copy()
    i = int(t * SR)
    x = x[:N - i]
    ref = np.sqrt(np.mean(x ** 2)) if len(x) > 1.5 * SR else np.abs(x).max()
    x *= db(nivel) / ref
    if len(x) > 1.5 * SR:   # un chasquido suelto no debe brincar
        tope = db(nivel + 14)
        x = tope * np.tanh(x / tope)
    a, b = min(len(x), int(entra * SR)), min(len(x), int(sale * SR))
    x[:a] *= np.linspace(0, 1, a)[:, None]
    x[-b:] *= np.linspace(1, 0, b)[:, None]
    efectos[i:i + len(x)] += x


P = golpes(SFX['pasos'])
pisa = [(t, -22) for t in (1.5, 1.65, 1.8)] + [(t, -22) for t in (33.26, 33.4)] + [(36.35, -18), (36.61, -15), (36.92, -15), (37.36, -14)]   # las patas frenan con el cuerpo
for j, (t, v) in enumerate(pisa):
    pon('pasos', t - 0.02, v, P[(j * 3) % (len(P) - 1)], 0.24)
G = golpes(SFX['gallo'], 1.0)
print('gallo', G[:4], 'ronca', golpes(SFX['ronca'], 1.0)[:5])
pon('gallo', 6.36, -17, G[0], 1.48, 0.01, 0.6)
pon('gallo', 44.5, -18, G[0], 0.98, 0.01, 0.1)
for t, v in ((5.08, -13), (9.17, -13), (18.42, -9), (44.36, -13)):   # un cuerpo cae en el colchón
    pon('cama', t - 0.03, v)
for t, v in ((5.16, -19), (6.9, -17), (8.08, -17), (9.24, -20), (10.4, -22), (44.76, -18)):   # resortes
    pon('resorte', t, v, golpes(SFX['resorte'])[0], 0.7)
for t, v in ((3.7, -24), (11.05, -22), (12.45, -24)):   # la abuela aparece
    pon('cobija', t, v, 0.0, 0.35)
C = golpes(SFX['cobija'])[0]
for t, v, d in ((16.48, -14, 0.5), (17.25, -16, 0.5), (19.1, -15, 0.6), (24.78, -19, 0.35), (27.85, -19, 0.35), (28.45, -19, 0.35), (28.8, -21, 0.3), (29.14, -21, 0.3), (38.0, -18, 0.35), (38.57, -18, 0.35), (39.13, -18, 0.35), (40.0, -16, 0.4)):
    pon('cobija', t - 0.02, v, C, d)
pon('bacia', 18.5, -15)
# la cuchara en la palma: en los dibujos 20
for t, v in ((4.25, -17), (4.75, -17), (21.62, -18), (21.97, -18), (32.5, -18), (32.83, -18), (40.22, -18), (40.55, -18)):
    pon('madera', t, v)
pon('ronca', 19.92, -32, golpes(SFX['ronca'], 1.0)[0], 1.5, 0.1, 0.3)
pon('guajolote', 13.44, -15, golpes(SFX['guajolote'])[0], 0.45)
pon('agua', 34.5, -30, 20, 1.88, 0.06, 0.1)
m = lee('refranes-musica.mp3')
m = m[np.argmax(np.abs(m).max(1) > 0.02):]
m = np.concatenate([m, np.zeros((max(0, N - len(m)), 2), np.float32)])[:N]
m = m / np.sqrt(np.mean(m ** 2)) * db(-20)
x = lee('refranes-voz.mp3', 1)[:, 0]
x = x / np.sqrt(np.mean(x[np.abs(x) > 0.02] ** 2)) * db(-15)
voz = np.zeros(N, np.float32)
voz[:min(N, len(x))] = x[:N]
habla = gaussian_filter1d((gaussian_filter1d(np.abs(voz), 0.04 * SR) > db(-38)).astype(np.float32), 0.08 * SR)[:, None]
y = maestro(m * db(-6 * habla) + voz[:, None] + efectos, -14.5, -1.5)[:N]
y[-441:] *= np.linspace(1, 0.4, 441)[:, None]
with tempfile.NamedTemporaryFile(suffix='.wav') as tmp:
    soundfile.write(tmp.name, y, SR)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp.name, '-b:a', '192k', str(RAIZ / 'public/audio/refranes.mp3')], check=True)
q = np.sqrt(np.add.reduceat(m[:, 0] ** 2, np.arange(0, N, SR)) / SR)
print('música por segundo (dB):', ' '.join(f'{20 * np.log10(v + 1e-9):.0f}' for v in q))
