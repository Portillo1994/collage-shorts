#!/usr/bin/env python3
"""Prepara la música de historia-lucha: baja sola mientras habla el narrador y sube en las pausas.

Música original generada con IA (Higgsfield, ElevenLabs Music v2.5, instrumental, 112 BPM).
Uso: python3 scripts/historia-lucha-musica.py [dB_bajo_la_voz] [dB_en_pausas]
"""
import subprocess
import sys
from pathlib import Path

import numpy as np

A = Path(__file__).resolve().parent.parent / 'public/audio'
SR = 44100
BAJO, PAUSA = (float(v) for v in (sys.argv[1:3] or (-12.5, -5.5)))


def leer(p, ch):
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', str(ch), '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(b, np.float32).reshape(-1, ch)


voz = leer(A / 'historia-lucha.mp3', 1)[:, 0]
mus = leer(A / 'historia-lucha-musica-original.mp3', 2)
P = SR // 100  # pasos de 10 ms
n = len(mus) // P + 1
v = np.pad(voz, (0, max(0, n * P - len(voz))))[: n * P].reshape(n, P)
habla = 20 * np.log10(np.sqrt((v ** 2).mean(1)) + 1e-9) > -36
# une huecos de menos de 0.3 s y baja 0.12 s antes de cada frase
i = np.flatnonzero(habla)
for a, b in zip(i[:-1], i[1:]):
    if b - a < 22:
        habla[a:b] = True
habla = habla | np.roll(habla, -12)
meta = np.where(habla, BAJO, PAUSA)
g = np.empty(n)
x = meta[0]
for k in range(n):
    x += (meta[k] - x) * (0.12 if meta[k] < x else 0.1)  # baja rápido, sube suave
    g[k] = x
gan = 10 ** (np.interp(np.arange(len(mus)) / P, np.arange(n), g) / 20)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-',
                # hueco en los medios para que la voz se entienda
                '-af', 'equalizer=f=2200:t=q:w=0.9:g=-3.5', '-b:a', '192k', A / 'historia-lucha-musica.mp3'],
               input=(mus * gan[:, None]).astype(np.float32).tobytes(), check=True)
print('habla', round(habla.mean() * 100), '% del tiempo')
