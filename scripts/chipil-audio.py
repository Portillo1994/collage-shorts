"""Sonido de «Chípil»: música de cuerda pulsada y efectos, todo sintetizado aquí (sin licencias de terceros).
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


def flauta(f, d):
    x = t(d)
    vib = 1 + .006 * np.sin(2 * np.pi * 5 * x) * np.minimum(1, x / .35)
    fase = 2 * np.pi * np.cumsum(f * vib) / SR
    env = np.minimum(1, x / .07) * np.minimum(1, (d - x) / .14)
    return (np.sin(fase) + .22 * np.sin(2 * fase) + .07 * np.sin(3 * fase) + .05 * banda(ruido(d), f * .9, f * 2.4)) * env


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
    'brillo': (suma(*[(i * .055, cuerda(f, 1.1, .9) * .7) for i, f in enumerate([1174.7, 1480, 1760, 2349.3])]), -13),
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
    'apapacho': (suma(.8 * barre(120, 70, .35) * cae(.35, .1), .22 * rasga(.35, 300, 1500), (.08, .5 * cuerda(293.7, 1.4)), (.14, .5 * cuerda(370, 1.4)), (.2, .5 * cuerda(440, 1.4))), -10),
}
NOTA = {n: 440 * 2 ** ((i - 9) / 12) for i, n in enumerate(['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'])}
hz = lambda q: NOTA[q[:-1]] * 2 ** (int(q[-1]) - 4)


def musica():
    """vals lento en re mayor; se va a menor con el diccionario y con la lluvia, y vuelve a mayor en el abrazo"""
    I = np.zeros((int((FIN + 2) * SR), 2))
    P = .407  # un tiempo; el compás de tres mide 1.22 s

    def pon(a, y, v, pan=0.):
        i = int(a * SR)
        y = y[:len(I) - i] * v
        I[i:i + len(y), 0] += y * np.cos((pan + 1) * np.pi / 4)
        I[i:i + len(y), 1] += y * np.sin((pan + 1) * np.pi / 4)
    A = {'D': ['D3', 'A3', 'D4', 'F#4'], 'G': ['G2', 'B3', 'D4', 'G4'], 'A': ['A2', 'A3', 'C#4', 'E4'], 'Bm': ['B2', 'F#3', 'B3', 'D4'], 'Em': ['E3', 'G3', 'B3', 'E4'], 'F#m': ['F#2', 'A3', 'C#4', 'F#4']}
    #        calle              lago       celda            patio             casa              camino                      sala                    dos                       noche
    orden = ['D', 'G', 'A', 'D', 'Em', 'A', 'Bm', 'G', 'Em', 'Bm', 'G', 'A', 'Bm', 'G', 'Em', 'A', 'D', 'G', 'A', 'D', 'G', 'Bm', 'F#m', 'Bm', 'Em', 'G', 'D', 'A', 'A', 'D', 'G', 'D', 'D']
    # melodía: (compás, tiempo, nota, largo en tiempos)
    M = [(0, 0, 'F#5', 1), (0, 1, 'A5', 1), (0, 2, 'F#5', 1), (1, 0, 'G5', 2), (1, 2, 'B5', 1), (2, 0, 'A5', 1), (2, 1, 'G5', 1), (2, 2, 'E5', 1), (3, 0, 'F#5', 3),
         (4, 0, 'G5', 2), (4, 2, 'E5', 1), (5, 0, 'A5', 3), (9, 0, 'F#5', 2), (9, 2, 'D5', 1), (10, 0, 'G5', 1), (10, 1, 'F#5', 1), (10, 2, 'D5', 1), (11, 0, 'E5', 3),
         (16, 0, 'D5', 1), (16, 1, 'F#5', 1), (16, 2, 'A5', 1), (17, 0, 'B5', 2), (17, 2, 'G5', 1), (18, 0, 'A5', 1), (18, 1, 'G5', 1), (18, 2, 'E5', 1), (19, 0, 'F#5', 2), (19, 2, 'A5', 1), (20, 0, 'D6', 2),
         (25, 0, 'D5', 2), (25, 2, 'G5', 1), (26, 0, 'F#5', 2), (26, 2, 'A5', 1), (27, 0, 'C#6', 2), (28, 0, 'E6', 1.4), (29, 0, 'D6', 3), (30, 0, 'B5', 1), (30, 1, 'A5', 1), (30, 2, 'G5', 1), (31, 0, 'F#5', 3)]
    for c, a in enumerate(orden):
        ini, n = c * 3 * P, [hz(x) for x in A[a]]
        calma = c in (6, 7, 8, 21, 22, 23, 24)
        pon(ini, cuerda(n[0], 2.2, .15, .25), .9, 0)
        if c == len(orden) - 1:
            for i, f in enumerate(n + [hz('A4'), hz('D5')]):
                pon(ini + i * .07, cuerda(f, 2.6, .5), .5, .1 * i - .2)
            continue
        for b, notas in ((1, n[1:]), (2, n[1:])):
            for i, f in enumerate(notas):
                if calma and b == 2 and i != 1:
                    continue
                pon(ini + b * P + i * .018 + rng.uniform(0, .008), cuerda(f, .8, .55), .33 if calma else .42, -.4 + .15 * i)
        if 15 <= c <= 20 or 28 <= c:  # sonaja suave cuando la historia avanza
            for b in range(6):
                pon(ini + b * P / 2, banda(ruido(.07), 4500, 11000) * cae(.07, .018), .055 if b % 2 else .09, .45)
    for c, b, q, l in M:
        ini = (c * 3 + b) * P
        if c in range(16, 21) or c >= 29:
            pon(ini, flauta(hz(q) / 2, l * P * 1.02), .23, .2)
        pon(ini, cuerda(hz(q), 1.3, .7), .5, .3)
    # cuarto pequeño y corte de graves
    n = int(1.1 * SR)
    for ch in (0, 1):
        ir = rng.standard_normal(n) * np.exp(-t(1.1) / .22)
        ir = banda(ir, 300, 5000)
        L = len(I) + n
        eco = np.fft.irfft(np.fft.rfft(I[:, ch], L) * np.fft.rfft(ir, L), L)[:len(I)]
        I[:, ch] = banda(I[:, ch], 70, 9000) + eco / np.std(eco) * np.std(I[:, ch]) * .28
    I = I[:int(FIN * SR)]
    # agachada bajo la voz
    voz = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', str(RAIZ / 'audio/chipil.mp3'), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)
    voz = np.pad(voz, (0, max(0, len(I) - len(voz))))[:len(I)]
    m = int(.02 * SR)
    e = np.sqrt(np.convolve(voz ** 2, np.ones(m) / m, 'same'))
    habla = np.convolve((np.convolve(e > .02, np.ones(int(.3 * SR)), 'same') > 0).astype(float), np.hanning(int(.4 * SR)) / np.hanning(int(.4 * SR)).sum(), 'same')
    I *= (1 - .42 * habla)[:, None]
    I *= np.minimum(1, (FIN - t(FIN)) / .9)[:, None]
    rv, rm = np.sqrt(np.mean(voz[e > .02] ** 2)), np.sqrt(np.mean(I ** 2))
    return I / rm * rv * 10 ** (-12.5 / 20)


def guarda(x, ruta):
    x = np.clip(x, -1, 1).astype(np.float32)
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', str(1 if x.ndim == 1 else 2), '-i', '-', '-b:a', '192k', str(ruta)], input=x.tobytes(), check=True)


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor() as ex:
        list(ex.map(lambda k: guarda(SONIDOS[k][0] / np.abs(SONIDOS[k][0]).max() * 10 ** (SONIDOS[k][1] / 20), OUT / f'{k}.mp3'), SONIDOS))
    guarda(musica(), RAIZ / 'audio/chipil-musica.mp3')
