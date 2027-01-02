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


SFX = {q: lee(f'{q}.mp3', 2, 'public/sfx/refranes') for q in ('agua', 'cobija', 'gallo', 'madera')}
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


G = golpes(SFX['gallo'], 1.0)
pon('gallo', 1.16, -21, G[0], 0.9, 0.01, 0.4)   # sale el sol en la carta
C = golpes(SFX['cobija'])[0]
for t, v in ((3.64, -17), (7.05, -18), (10.5, -20), (24.48, -21), (25.98, -21), (27.88, -21), (29.73, -21), (30.1, -20), (30.3, -20), (32.5, -17), (33.68, -17), (36.45, -17), (37.86, -17), (41.72, -18), (44.93, -18)):   # cartas que entran, salen o se voltean
    pon('cobija', t - 0.02, v, C, 0.35)
for t, v in ((1.95, -20), (5.3, -20), (5.75, -22), (8.3, -19), (9.3, -19), (12.5, -18), (12.9, -18), (16.45, -21), (18.2, -21), (21.75, -17), (21.89, -17), (23.46, -19), (23.99, -15), (24.11, -15), (25.3, -19), (26.12, -19), (26.35, -19), (26.6, -19),
             (28.23, -20), (28.7, -20), (35.0, -20), (38.35, -19), (38.65, -19), (38.9, -21), (40.2, -16), (43.3, -19)):   # notas, palomitas y marcador
    pon('madera', t, v)
pon('agua', 33.8, -30, 20, 2.4, 0.1, 0.25)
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
