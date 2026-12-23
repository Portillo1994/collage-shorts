#!/usr/bin/env python3
"""Prepara la música de un video: la alarga por compases si hace falta, la baja mientras habla el narrador y la sube en las pausas.

Uso: python3 scripts/musica.py <voz> <música original> <salida> [segundos que hay que alargar]
Ejemplos (todo en public/audio):
  python3 scripts/musica.py historia-lucha.mp3 historia-lucha-musica-original.mp3 historia-lucha-musica.mp3
  python3 scripts/musica.py luchadoras.mp3 historia-lucha-musica-original.mp3 luchadoras-musica.mp3 4.29
"""
import subprocess
import sys
from pathlib import Path

import numpy as np

A = Path(__file__).resolve().parent.parent / 'public/audio'
SR = 44100
BAJO, PAUSA = -12.5, -5.5  # dB de la música bajo la voz y en las pausas


def leer(p, ch):
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', str(ch), '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(b, np.float32).reshape(-1, ch)


def alargar(m, seg):
    """Repite un tramo de `seg` segundos donde la música más se parece a sí misma, con un cruce de 60 ms."""
    x, w, c = m.mean(1), SR, int(0.06 * SR)
    mejor = (-1, 0, 0)
    for d in range(int((seg - 0.03) * SR), int((seg + 0.03) * SR), 16):
        for p in range(12 * SR, 30 * SR, SR // 4):  # compara 1 s antes del corte con 1 s antes del regreso
            a, b = x[p - d:p - d + w:8], x[p:p + w:8]
            r = float(a @ b / (np.linalg.norm(a) * np.linalg.norm(b) + 1e-9))
            mejor = max(mejor, (r, p, d))
    r, p, d = mejor
    k = np.linspace(0, 1, c)[:, None]
    cruce = m[p:p + c] * np.sqrt(1 - k) + m[p - d:p - d + c] * np.sqrt(k)
    print(f'alargada {d / SR:.3f} s en el segundo {p / SR:.2f} (parecido {r:.2f})')
    return np.concatenate([m[:p], cruce, m[p - d + c:]])


voz = leer(A / sys.argv[1], 1)[:, 0]
mus = leer(A / sys.argv[2], 2)
if len(sys.argv) > 4:
    mus = alargar(mus, float(sys.argv[4]))
P = SR // 100  # pasos de 10 ms
n = len(mus) // P + 1
v = np.pad(voz, (0, max(0, n * P - len(voz))))[: n * P].reshape(n, P)
habla = 20 * np.log10(np.sqrt((v ** 2).mean(1)) + 1e-9) > -36
# une huecos cortos y baja 0.12 s antes de cada frase
i = np.flatnonzero(habla)
for a, b in zip(i[:-1], i[1:]):
    if b - a < 22:
        habla[a:b] = True
habla = habla | np.roll(habla, -12)
meta = np.where(habla, BAJO, PAUSA)
g = np.empty(n)
x = meta[0]
for k in range(n):
    x += (meta[k] - x) * (0.12 if meta[k] < x else 0.1)
    g[k] = x
gan = 10 ** (np.interp(np.arange(len(mus)) / P, np.arange(n), g) / 20)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-',
                # hueco en los medios para que la voz se entienda
                '-af', 'equalizer=f=2200:t=q:w=0.9:g=-3.5', '-b:a', '192k', A / sys.argv[3]],
               input=(mus * gan[:, None]).astype(np.float32).tobytes(), check=True)
print('habla', round(habla.mean() * 100), '% del tiempo; dura', round(len(mus) / SR, 2), 's')
