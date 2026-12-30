"""Paquete de sonido del estilo neon: todo sintetizado aquí (sin licencias de terceros).
Uso: python3 scripts/sonido-neon.py   ->  public/sfx/neon/*.mp3
Necesita numpy y ffmpeg.
"""
import subprocess
from pathlib import Path

import numpy as np

SR = 48000
OUT = Path(__file__).resolve().parent.parent / 'public/sfx/neon'
rng = np.random.default_rng(7)


def t(d):
    return np.arange(int(d * SR)) / SR


def band(x, lo, hi):
    """pasa banda suave por FFT"""
    f = np.fft.rfftfreq(len(x), 1 / SR)
    g = 1 / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4)
    return np.fft.irfft(np.fft.rfft(x) * g, len(x))


def barrido(d, f0, f1, pico, ancho=0.7):
    """aire cuyo tono va de f0 a f1 y cuyo volumen llega al máximo en `pico` (0–1)"""
    n = int(d * SR)
    x = rng.standard_normal(n + 2048)
    out, win = np.zeros(n + 2048), np.hanning(2048)
    f = np.fft.rfftfreq(2048, 1 / SR)
    for i in range(0, n, 512):
        p = i / n
        fc = f0 * (f1 / f0) ** p
        g = np.exp(-((np.log2(np.maximum(f, 1) / fc) / ancho) ** 2))
        out[i:i + 2048] += np.fft.irfft(np.fft.rfft(x[i:i + 2048] * win) * g, 2048) * win
    p = np.arange(n) / n
    env = np.where(p < pico, (p / pico) ** 2, ((1 - p) / (1 - pico)) ** 2)
    return out[:n] * env


def grave(d, f0, f1, cae):
    """golpe: seno que baja de f0 a f1"""
    x = t(d)
    f = f1 + (f0 - f1) * np.exp(-x * 22)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x / cae) * np.minimum(1, x / 0.002)


def suma(*xs):
    out = np.zeros(max(map(len, xs)))
    for x in xs:
        out[:len(x)] += x
    return out


def guardar(nombre, x, pico_db, kb=128):
    x = x / np.abs(x).max() * 10 ** (pico_db / 20)
    fin = np.minimum(1, np.arange(len(x))[::-1] / (0.01 * SR))
    pcm = (x * fin * 32767).astype('<i2').tobytes()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', f'{kb}k', str(OUT / f'{nombre}.mp3')], input=pcm, check=True)
    print(nombre, f'{len(x) / SR:.2f} s')


def cama(d=60):
    """nota sostenida (re menor) que respira, con un latido apagado cada medio segundo.
    El cuerpo está entre 200 y 600 Hz: es lo que alcanza a sonar en la bocina de un celular."""
    x = t(d)
    out = np.zeros(len(x))
    for f, a in ((73.42, 1.0), (110.0, 0.55), (146.83, 0.5), (174.61, 0.28), (220.0, 0.3), (293.66, 0.42), (349.23, 0.34), (440.0, 0.26), (587.33, 0.12)):
        for des in (-0.18, 0.0, 0.23):
            fase = rng.uniform(0, 6.28)
            lento = 0.7 + 0.3 * np.sin(2 * np.pi * x / rng.uniform(7, 13) + fase)
            out += a * lento * np.sin(2 * np.pi * (f + des) * x + fase)
    out += 0.12 * band(rng.standard_normal(len(x)), 120, 500) * 6
    pulso = np.zeros(len(x))
    for i in range(int(d * 2)):
        p = grave(0.34, 90, 55, 0.09) * (1.0 if i % 4 == 0 else 0.5)
        k = int(i * 0.5 * SR)
        pulso[k:k + len(p)] += p[:len(x) - k]
    return (out / np.abs(out).max() + 0.45 * pulso) * np.minimum(1, x / 0.25)


OUT.mkdir(parents=True, exist_ok=True)
guardar('swish', suma(barrido(0.42, 500, 3200, 0.38), 0.5 * barrido(0.42, 250, 900, 0.38)), -9)
guardar('zoom-in', suma(barrido(0.95, 300, 5200, 0.42, 0.9), 0.5 * barrido(0.95, 120, 700, 0.42)), -9)
guardar('zoom-out', suma(barrido(0.8, 3600, 220, 0.45, 0.9), 0.5 * barrido(0.8, 600, 90, 0.5)), -9)
guardar('golpe', suma(grave(0.5, 170, 52, 0.12), 0.25 * band(rng.standard_normal(int(0.05 * SR)), 800, 4000) * np.exp(-t(0.05) / 0.01)), -6)
guardar('impacto', suma(grave(1.3, 190, 38, 0.36), 0.5 * band(rng.standard_normal(int(1.1 * SR)), 90, 2600) * np.exp(-t(1.1) / 0.2)), -4)
guardar('pop', np.sin(2 * np.pi * np.cumsum(420 + 900 * np.minimum(1, t(0.1) / 0.05)) / SR) * np.exp(-t(0.1) / 0.022), -12)
guardar('tic', suma(np.sin(2 * np.pi * 2300 * t(0.05)) * np.exp(-t(0.05) / 0.006), 0.4 * rng.standard_normal(int(0.012 * SR)) * np.exp(-t(0.012) / 0.003)), -14)
chispas = np.repeat(rng.random(int(0.7 * 90)) ** 3, SR // 90)
ruido = band(rng.standard_normal(len(chispas)), 1200, 9000) * chispas * np.exp(-np.arange(len(chispas)) / SR / 0.22)
guardar('rayo', suma(ruido, 0.6 * grave(0.6, 240, 45, 0.16)), -6)
guardar('motor', band(rng.standard_normal(6 * SR), 45, 260) * (1 + 0.25 * band(rng.standard_normal(6 * SR), 3, 14) * 20), -14)
guardar('cama', cama(), -8)
