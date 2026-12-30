"""Sonido de «Chípil»: efectos hechos aquí y música generada en ElevenLabs Music (public/audio/fuente/chipil-track.mp3, la mayor, 92 BPM).
Uso: python3 scripts/chipil-audio.py  ->  public/sfx/chipil/*.mp3 y public/audio/chipil-musica.mp3
"""
import subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np

SR = 48000
RAIZ = Path(__file__).resolve().parent.parent / 'public'
OUT = RAIZ / 'sfx/chipil'
FIN = 39.6
rng = np.random.default_rng(1571)
t = lambda d: np.arange(int(d * SR)) / SR
ruido = lambda d: rng.standard_normal(int(d * SR))


def banda(x, lo, hi):
    f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(np.fft.rfft(x) / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4), len(x))


def suma(*xs):
    xs = [x if isinstance(x, tuple) else (0, x) for x in xs]
    out = np.zeros(max(int(a * SR) + len(x) for a, x in xs))
    for a, x in xs:
        out[int(a * SR):int(a * SR) + len(x)] += x
    return out


def barre(f0, f1, d, k=3):
    """seno que va de f0 a f1"""
    f = f1 + (f0 - f1) * np.exp(-k * t(d) / d)
    return np.sin(2 * np.pi * np.cumsum(f) / SR)


def cuerda(f, d, brillo=.5, pua=.13):
    """cuerda pulsada: parciales con poca inarmonía; los agudos se apagan primero"""
    x, y = t(d), np.zeros(int(d * SR))
    for k in range(1, 15):
        fk = f * k * np.sqrt(1 + 9e-5 * k * k)
        if fk > 11000:
            break
        y += np.sin(np.pi * k * pua) / k ** (1.35 - .5 * brillo) * np.sin(2 * np.pi * fk * x + rng.uniform(0, .5)) * np.exp(-x * (1.5 + .85 * k + f / 420))
    toque = banda(ruido(.02), 900, 5000) * np.exp(-t(.02) / .004) * .05
    y[:len(toque)] += toque
    return y * np.minimum(1, x / .0015) * np.minimum(1, (d - x) / .05)


def aire(d, f0, f1, pico=.4):
    n, win = int(d * SR), np.hanning(2048)
    x, out, f = rng.standard_normal(n + 2048), np.zeros(n + 2048), np.fft.rfftfreq(2048, 1 / SR)
    for i in range(0, n, 512):
        g = np.exp(-((np.log2(np.maximum(f, 1) / (f0 * (f1 / f0) ** (i / n))) / .8) ** 2))
        out[i:i + 2048] += np.fft.irfft(np.fft.rfft(x[i:i + 2048] * win) * g, 2048) * win
    p = np.arange(n) / n
    return out[:n] / 3 * np.where(p < pico, (p / pico) ** 2, ((1 - p) / (1 - pico)) ** 2)


cae = lambda d, k: np.exp(-t(d) / k)
pop = lambda f: np.sin(2 * np.pi * np.cumsum(f + f * 2 * np.minimum(1, t(.12) / .05)) / SR) * cae(.12, .026)
paso = lambda f: suma(barre(f, f * .5, .09) * cae(.09, .02), .3 * banda(ruido(.05), 300, 1800) * cae(.05, .012))
rasga = lambda d, lo, hi: banda(ruido(d), lo, hi) * np.sin(np.pi * t(d) / d) ** .6 * (.6 + .4 * np.sin(2 * np.pi * 23 * t(d)))


def llanto(d=.62):
    """quejido corto de juguete: «ñeee»"""
    x = t(d)
    f = 410 + 90 * np.sin(np.pi * x / d) + 14 * np.sin(2 * np.pi * 9 * x)
    fase = 2 * np.pi * np.cumsum(f) / SR
    y = sum(np.sin(k * fase) / k for k in range(1, 12))
    return (banda(y, 850, 1500) + .5 * banda(y, 2300, 3100)) * np.sin(np.pi * x / d) ** .7


gota = lambda f: barre(f, f * 2.3, .1, -2) * cae(.1, .03)
SONIDOS = {
    'aire': (aire(.42, 420, 2600), -11), 'aire-largo': (aire(.85, 240, 2700, .5), -11),
    'pop': (pop(420), -11), 'pops-rapidos': (suma(*[(i * .045, pop(380 * 2 ** (k / 12)) * .8) for i, k in enumerate([0, 3, 7, 10, 12, 15])]), -12),
    'golpe': (suma(barre(170, 55, .4) * cae(.4, .11), .25 * banda(ruido(.05), 700, 4000) * cae(.05, .01)), -7),
    'brillo': (suma(*[(i * .055, cuerda(f, 1.1, .9) * .7) for i, f in enumerate([1318.5, 1760, 2217.5, 2637])]), -13),
    'llanto': (llanto(), -15),
    'agua': (suma(banda(ruido(.6), 500, 3800) * cae(.6, .13), .6 * barre(300, 90, .3) * cae(.3, .07), *[(.12 + i * .07, .35 * gota(500 + 130 * (i * 5 % 7))) for i in range(7)]), -10),
    'papel': (suma(rasga(.16, 900, 6000), (.13, .7 * rasga(.2, 1300, 7500))), -14),
    'pluma': (suma(*[(i * .075, rasga(.06, 1900, 5200) * (.6 + .4 * (i % 2))) for i in range(6)]), -19),
    'trazo': (rasga(.4, 1100, 4600), -17),
    'pasitos': (suma(*[(i * .155, paso(260 + 45 * (i % 2)) * .8) for i in range(6)]), -16),
    'panza': (suma(barre(150, 62, .55) * cae(.55, .13), .5 * barre(330, 120, .3) * cae(.3, .06) * (1 + .5 * np.sin(2 * np.pi * 17 * t(.3)))), -7),
    'latido': (suma(*[(a, g * barre(85, 48, .25) * cae(.25, .06)) for a, g in [(0, 1), (.2, .7)]]), -9),
    'lluvia': (suma(banda(ruido(2.8), 900, 7000) * np.minimum(1, t(2.8) / .5) * np.minimum(1, (2.8 - t(2.8)) / .7), *[(rng.uniform(0, 2.5), .7 * gota(rng.uniform(700, 1500))) for _ in range(20)]), -25),
    'suspiro': (aire(.75, 900, 380, .25), -17),
    'apapacho': (suma(.8 * barre(120, 70, .35) * cae(.35, .1), .22 * rasga(.35, 300, 1500), (.08, .5 * cuerda(277.2, 1.4)), (.14, .5 * cuerda(329.6, 1.4)), (.2, .5 * cuerda(440, 1.4))), -10),
}


GOLPE = .22  # la pista se recorta esto: así sus compases (2.608 s) caen en «chípil» (23.27), «misma» (33.70) y el abrazo (36.31)
# cuánto sube o baja la música con la historia, en dB
GUION = [(0, 0), (6.6, 0), (7.4, -1), (13.8, -1), (14.6, 0), (18.4, 0), (18.9, -1.5), (19.8, 0), (23, 0), (23.3, 1.5), (25.6, .5), (26.8, -3), (28.8, -3), (29.4, 1), (33.4, 0), (35.6, -2.5), (36.25, 2.5), (37.1, 0), (FIN, 0)]


def lee(ruta, canales):
    c = ['ffmpeg', '-v', 'error', '-i', str(RAIZ / 'audio' / ruta), '-ac', str(canales), '-ar', str(SR), '-f', 'f32le', '-']
    return np.frombuffer(subprocess.run(c, capture_output=True, check=True).stdout, np.float32).reshape(-1, canales).astype(float)


def musica():
    """la pista (guitarra, tambor, contrabajo y chelo; ElevenLabs Music) con menos graves, más cuerpo para celular y agachada bajo la voz"""
    n = int(FIN * SR)
    I = lee('fuente/chipil-track.mp3', 2)[int(GOLPE * SR):][:n]
    f = np.fft.rfftfreq(n, 1 / SR)
    sube = lambda f0, ancho, db: db * np.exp(-((np.log2(np.maximum(f, 1) / f0) / ancho) ** 2))
    ec = -9 / (1 + (f / 150) ** 2.5) + sube(480, 1.1, 3) + sube(1500, 1.1, 8) + sube(4200, 1, 8)
    ec = 10 ** (ec / 20) / (1 + (38 / np.maximum(f, 1)) ** 4)
    I = np.stack([np.fft.irfft(np.fft.rfft(I[:, c]) * ec, n) for c in (0, 1)], 1)
    voz = lee('chipil.mp3', 1)[:, 0]
    voz = np.pad(voz, (0, max(0, n - len(voz))))[:n]
    m = int(.02 * SR)
    e = np.sqrt(np.convolve(voz ** 2, np.ones(m) / m, 'same'))
    ven = np.hanning(int(.4 * SR))
    habla = np.convolve((np.convolve(e > .02, np.ones(int(.3 * SR)), 'same') > 0).astype(float), ven / ven.sum(), 'same')
    I *= (10 ** (np.interp(t(FIN), *zip(*GUION)) / 20) * (1 - .3 * habla) * np.minimum(1, t(FIN) / .02) * np.minimum(1, (FIN - t(FIN)) / .7))[:, None]
    rv, rm = np.sqrt(np.mean(voz[e > .02] ** 2)), np.sqrt(np.mean(I ** 2))
    return I / rm * rv * 10 ** (-15 / 20)


def guarda(x, ruta):
    x = np.clip(x, -1, 1).astype(np.float32)
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', str(1 if x.ndim == 1 else 2), '-i', '-', '-b:a', '192k', str(ruta)], input=x.tobytes(), check=True)


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor() as ex:
        list(ex.map(lambda k: guarda(SONIDOS[k][0] / np.abs(SONIDOS[k][0]).max() * 10 ** (SONIDOS[k][1] / 20), OUT / f'{k}.mp3'), SONIDOS))
    guarda(musica(), RAIZ / 'audio/chipil-musica.mp3')
