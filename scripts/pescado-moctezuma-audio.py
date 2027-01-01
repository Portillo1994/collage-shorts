"""Sonido de videos/pescado-moctezuma.json: la música suena de principio a fin y se agacha con la voz; los efectos son grabaciones puestas en el cuadro del contacto.
Necesita public/sfx/pescado/*.mp3 (no están en git: public/sfx/pescado-moctezuma.sonidos.json dice cuáles son).
Uso: python3 scripts/pescado-moctezuma-audio.py"""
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
DUR = 51.9
PREGUNTA = (47.58, 5.98, 9.62)   # dónde entra y qué trozo de la segunda grabación se usa
N = int(DUR * SR)


def lee(ruta, canales=2, de='public/audio/fuente'):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(RAIZ / de / ruta), '-ac', str(canales), '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(r, np.float32).reshape(-1, canales)


SFX = {q: lee(f'{q}.mp3', 2, 'public/sfx/pescado') for q in ('pasos', 'brasas', 'pluma', 'papel', 'huele', 'pescado', 'traga', 'jadeo', 'estanque', 'guajolote')}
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


# pasos: uno en cada dibujo donde el pie toca el piso (1 y 13 de la carrera: cada 0.4 s)
P = golpes(SFX['pasos'])
pisa = [(t, -17) for t in np.arange(0.267, 4.1, 0.4)] + [(t, -18) for t in np.arange(4.233, 7.7, 0.4)] + [(8.0, -15), (8.4, -14), (8.8, -18)] + [(t, -18) for t in np.arange(19.1, 20.6, 0.4)] + [(42.0, -19), (42.22, -21)]
for j, (t, v) in enumerate(pisa):
    pon('pasos', t - 0.02, v + 6, P[(j * 3) % (len(P) - 1)], 0.26)
pon('pescado', 6.9, -16, 0, 0.5)
pon('brasas', 9.06, -44, 2, 9.64, 0.3, 0.1)
pon('brasas', 12.62, -30, 14, 2.06, 0.05, 0.08)
pon('huele', 11.9, -13, golpes(SFX['huele'], 0.5)[0], 0.7)
pon('guajolote', 14.98, -14)
pon('papel', 21.3, -14, golpes(SFX['papel'])[0], 0.6)
pon('pluma', 25.2, -30, 0.5, 2.45, 0.05, 0.08)
pon('papel', 28.5, -16, golpes(SFX['papel'])[0] + 1.2, 0.5)
pon('huele', 29.0, -13, golpes(SFX['huele'], 0.5)[-1], 0.9)
pon('estanque', 35.35, -37, 4, 16.5, 0.25, 0.3)
for t in (37.4, 38.7, 40.0):
    pon('pescado', t + 0.4, -15, 0, 0.6)
    pon('traga', t + 0.9, -13)
pon('pescado', 45.28, -11, 0, 0.7)
pon('traga', 45.8, -9)
pon('jadeo', 46.05, -29, 0.2, 1.25, 0.05, 0.1)
for t, v in ((47.78, -18), (49.66, -24)):   # los peces salen del agua; en «Tenochtitlan» no suena nada más
    pon('pescado', t, v, 0.15, 0.9)
m = lee('pescado-moctezuma-musica.mp3')
# si la pista empieza con un silencio, se brinca
i = np.argmax(np.abs(m).max(1) > 0.02)
m = m[i:]
# la pista dura 50 s: se repite un compás (100 BPM, 4 tiempos = 2.4 s) y el final de la música cae en el final del video
C = int(2.4 * SR)
corte = 8 * C
e = gaussian_filter1d(np.abs(m).max(1), 0.01 * SR)
busca = range(-int(0.06 * SR), int(0.06 * SR), 40)   # el empalme se acomoda a los golpes
d = max(busca, key=lambda k: np.dot(e[corte - SR:corte + SR:20], e[corte - C + k - SR:corte - C + k + SR:20]))
F = int(0.03 * SR)
r = np.linspace(0, 1, F)[:, None]
m = np.concatenate([m[:corte - F], m[corte - F:corte] * (1 - r) + m[corte - C + d - F:corte - C + d] * r, m[corte - C + d:]])
m = np.concatenate([m, np.zeros((max(0, N - len(m)), 2), np.float32)])[:N]
assert len(m) == N, len(m) / SR
m = m / np.sqrt(np.mean(m ** 2)) * db(-20)
x = lee('pescado-moctezuma-voz.mp3', 1)[:, 0]
x = x / np.sqrt(np.mean(x[np.abs(x) > 0.02] ** 2)) * db(-15)
voz = np.zeros(N, np.float32)
voz[:len(x)] = x[:N]
t, a, b = PREGUNTA
p = lee('pescado-moctezuma-pregunta.mp3', 1)[int(a * SR):int(b * SR), 0]
p = p / np.sqrt(np.mean(p[np.abs(p) > 0.02] ** 2)) * db(-15)
p[:441] *= np.linspace(0, 1, 441)
p[-2205:] *= np.linspace(1, 0, 2205)
voz[int(t * SR):int(t * SR) + len(p)] += p
habla = gaussian_filter1d((gaussian_filter1d(np.abs(voz), 0.04 * SR) > db(-38)).astype(np.float32), 0.08 * SR)[:, None]
y = maestro(m * db(-6 * habla) + voz[:, None] + efectos, -14.5, -1.5)[:N]
y[-441:] *= np.linspace(1, 0.4, 441)[:, None]
with tempfile.NamedTemporaryFile(suffix='.wav') as tmp:
    soundfile.write(tmp.name, y, SR)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp.name, '-b:a', '192k', str(RAIZ / 'public/audio/pescado-moctezuma.mp3')], check=True)
q = np.sqrt(np.add.reduceat(m[:, 0] ** 2, np.arange(0, N, SR)) / SR)
print('música por segundo (dB):', ' '.join(f'{20 * np.log10(v + 1e-9):.0f}' for v in q))
