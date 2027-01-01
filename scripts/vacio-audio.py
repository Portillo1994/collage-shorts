"""Mezcla de los videos estilo cosmos: solo voz y música ambiental (scripts/<video>_ambiente.py), sin efectos de sonido. La música cede bajo la voz.
Orden: scripts/<video>.py y este.
Uso: python3 scripts/vacio-audio.py [video]  ->  public/audio/<video>.mp3 (voz) y public/audio/<video>-musica.mp3  («vacio» si no se dice cuál)
Necesita numpy y ffmpeg.
"""
import json
import subprocess
import sys
from importlib import import_module
from pathlib import Path

import numpy as np

SLUG = sys.argv[1] if len(sys.argv) > 1 else 'vacio'
ambiente = import_module(f'{SLUG}_ambiente').ambiente

SR = 48000
RAIZ = Path(__file__).resolve().parent.parent
AUDIO = RAIZ / 'public/audio'
M = json.load(open(RAIZ / f'videos/{SLUG}.timing.json'))
N = int(M['fin'] * SR)
T = np.arange(N) / SR
PALABRAS = json.load(open(RAIZ / f'videos/{SLUG}.words.json'))
db = lambda x: 10 ** (x / 20)


def banda(x, lo, hi):
    f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(np.fft.rfft(x) / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4), len(x))


def leer(ruta, canales):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(ruta), '-f', 'f32le', '-ar', str(SR), '-ac', str(canales), '-'], capture_output=True, check=True)
    x = np.frombuffer(r.stdout, '<f4').reshape(-1, canales).astype(float)[:N]
    return np.pad(x, ((0, N - len(x)), (0, 0)))


def guardar(x, ruta, *filtro):
    canales = str(1 if x.ndim == 1 else x.shape[1])
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', canales, '-i', '-', *filtro, '-b:a', '192k', str(ruta)], input=x.astype('<f4').tobytes(), check=True)


# ---------------------------------------------------------------- voz: las palabras que se apagan (finales de frase) se levantan hasta 5 dB
voz = banda(leer(AUDIO / f'fuente/{SLUG}-voz.mp3', 1)[:, 0], 60, 40000) * db(8.1)
claro = banda(voz, 100, 8000)
fuerza = [20 * np.log10(np.sqrt(np.convolve(claro[int(a * SR):int(b * SR)] ** 2, np.ones(2400) / 2400, 'same').max()) + 1e-6) for _, a, b in PALABRAS]
meta = np.median(fuerza) - 5
sube = np.zeros(N)
for (w, a, b), v in zip(PALABRAS, fuerza):
    if v < meta:
        sube = np.maximum(sube, min(5, meta - v) * np.interp(T, [a - 0.05, a, b, b + 0.06], [0, 1, 1, 0]))
        print(f'levanta {w} {min(5, meta - v):.1f} dB')
voz *= db(sube)
guardar(voz, AUDIO / f'{SLUG}.mp3', '-af', 'alimiter=limit=0.63:attack=2:release=60:level=0:latency=1')

# ---------------------------------------------------------------- música
musica = ambiente(M)
musica *= db(-24) / np.sqrt((musica ** 2).mean())

paso = SR // 100
q = N // paso
rms = lambda x: np.sqrt((x[:q * paso].reshape(q, paso) ** 2).mean(1))
suave = lambda x, w: np.convolve(np.pad(x, w, 'edge'), np.hanning(2 * w + 1) / np.hanning(2 * w + 1).sum(), 'valid')
habla = np.minimum(1, 1.3 * np.convolve((rms(voz) > 0.015).astype(float), np.hanning(31) / np.hanning(31).sum(), 'same'))
vb = banda(voz, 250, 5000)
media = 20 * np.log10(np.sqrt((rms(vb)[habla > 0.9] ** 2).mean()))
propio = 10 * np.log10(suave(rms(banda(musica.mean(1), 250, 5000)) ** 2, 40) + 1e-12)
local = 10 * np.log10(suave(rms(vb) ** 2, 8) + 1e-12)  # nivel de la voz en ese momento
# techo en la zona de las consonantes: 12 dB bajo la voz cuando habla, más libre en las pausas; piso para que siempre se note
techo = np.where(habla > 0.5, np.maximum(np.minimum(local - 10, media - 12), media - 23), media - 12 + 6 * (1 - suave(habla, 12)))
piso = media - 18
gan = suave(np.clip(np.where(propio > techo, techo - propio, np.where(habla < 0.5, np.maximum(0, piso - propio), 0)), -20, 5), 30)  # se mueve despacio: que no bombee
musica *= np.interp(np.arange(N), np.arange(q) * paso, db(gan))[:, None]
mezcla = np.stack([banda(musica[:, c], 28, 12000) for c in (0, 1)], 1)
guardar(mezcla, AUDIO / f'{SLUG}-musica.mp3')

# ---------------------------------------------------------------- medidas
nivel = lambda a, b, x: 20 * np.log10(np.sqrt((x[int(a * SR):int(b * SR)] ** 2).mean()) + 1e-9)
mono = mezcla.mean(1)
fuerte = banda(mono, 250, 5000)
print(f'con voz: música {20 * np.log10(np.sqrt((rms(fuerte)[habla > 0.9] ** 2).mean())) - media:.1f} dB respecto a la voz (250-5000 Hz)')
print('seg   voz   música  música 250-5000 Hz')
for a in range(int(M['fin'])):
    print(f'{a:>3} {nivel(a, a + 1, vb):6.1f} {nivel(a, a + 1, mono):6.1f} {nivel(a, a + 1, fuerte):6.1f}')
# sílaba más fuerte de cada palabra contra la música: menos de 7 dB = se pierde
va, fa = (20 * np.log10(suave(rms(banda(x, 100, 8000)), 3) + 1e-6) for x in (voz, mono))
flojas = []
for w, a, b in PALABRAS:
    i, j = int(a * 100), max(int(b * 100), int(a * 100) + 3)
    k = i + int(va[i:j].argmax())
    if va[k] - fa[k] < 7:
        flojas.append(f'{w}@{a} {va[k] - fa[k]:.1f}')
print('palabras flojas:', flojas or 'ninguna')
