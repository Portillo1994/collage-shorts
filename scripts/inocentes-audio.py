"""Sonido de «Inocente palomita»: efectos sintetizados aquí (sin licencias de terceros) y música agachada bajo la voz.
Uso: python3 scripts/inocentes-audio.py  ->  public/sfx/inocentes/*.mp3 y public/audio/inocentes-musica.mp3
La voz (public/audio/inocentes.mp3) sale de recortar-pausas.py; aquí solo se mide. Necesita numpy y ffmpeg.
"""
import subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np

SR = 48000
RAIZ = Path(__file__).resolve().parent.parent / 'public'
OUT = RAIZ / 'sfx/inocentes'
FIN = 44.7
rng = np.random.default_rng(28)
t = lambda d: np.arange(int(d * SR)) / SR
seno = lambda f, d: np.sin(2 * np.pi * (np.cumsum(f) / SR if np.ndim(f) else f * t(d)))
ruido = lambda d: rng.standard_normal(int(d * SR))


def banda(x, lo, hi):
    f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(np.fft.rfft(x) / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4), len(x))


def suma(*xs):
    """cada elemento: señal, o (segundo, señal)"""
    xs = [x if isinstance(x, tuple) else (0, x) for x in xs]
    out = np.zeros(max(int(a * SR) + len(x) for a, x in xs))
    for a, x in xs:
        out[int(a * SR):int(a * SR) + len(x)] += x
    return out


def aire(d, f0, f1, pico=0.4, ancho=0.7):
    n, win = int(d * SR), np.hanning(2048)
    x, out, f = rng.standard_normal(n + 2048), np.zeros(n + 2048), np.fft.rfftfreq(2048, 1 / SR)
    for i in range(0, n, 512):
        g = np.exp(-((np.log2(np.maximum(f, 1) / (f0 * (f1 / f0) ** (i / n))) / ancho) ** 2))
        out[i:i + 2048] += np.fft.irfft(np.fft.rfft(x[i:i + 2048] * win) * g, 2048) * win
    p = np.arange(n) / n
    return out[:n] / 3 * np.where(p < pico, (p / pico) ** 2, ((1 - p) / (1 - pico)) ** 2)


def golpe(d, f0, f1, cae):
    x = t(d)
    return seno(f1 + (f0 - f1) * np.exp(-x * 22), d) * np.exp(-x / cae) * np.minimum(1, x / 0.002)


def metal(d, parciales, cae):
    """campanas y láminas: parciales inarmónicos; los agudos se apagan antes"""
    x = t(d)
    return sum(a * np.sin(2 * np.pi * f * x + i) * np.exp(-x / (cae / (1 + 0.35 * i))) for i, (f, a) in enumerate(parciales)) * np.minimum(1, x / 0.001)


def caja(f, d=1.1):
    """nota de cajita de música"""
    return metal(d, [(f, 1), (f * 2.01, 0.35), (f * 5.4, 0.2)], 0.4)


def cacareo(d, f0, f1, tiembla=28):
    x = t(d)
    f = f0 + (f1 - f0) * np.sin(np.pi * x / d) ** 0.7 + 22 * np.sin(2 * np.pi * tiembla * x)
    y = sum(seno(f * k, d) / k ** 0.8 for k in range(1, 9))
    return (banda(y, 700, 3000) + 0.18 * banda(ruido(d), 900, 3500)) * np.sin(np.pi * np.minimum(1, x / d)) ** 0.5


aleteo = lambda q, paso: suma(*[(i * paso, banda(ruido(0.09), 180, 1500) * np.sin(np.pi * t(0.09) / 0.09) ** 2 * (1 - 0.5 * i / q)) for i in range(q)])
pop = lambda f: seno(f + f * 2 * np.minimum(1, t(0.12) / 0.05), 0.12) * np.exp(-t(0.12) / 0.026)
SONIDOS = {
    'aire': (aire(0.45, 450, 2800), -9),
    'aire-largo': (suma(aire(0.9, 260, 3000, 0.5, 0.9), 0.5 * aire(0.9, 120, 600, 0.5)), -9),
    'pop': (pop(420), -11),
    'pops': (suma(*[(i * 0.155, pop(330 * 2 ** (k / 12)) * 0.8) for i, k in enumerate([0, 2, 4, 7, 9, 12, 14, 16])]), -11),
    'pops-rapidos': (suma(*[(i * 0.045, pop(400 * 2 ** (k / 12)) * 0.8) for i, k in enumerate([0, 4, 7, 12, 16, 19])]), -11),
    'golpe': (suma(golpe(0.5, 170, 55, 0.12), 0.3 * banda(ruido(0.05), 700, 4000) * np.exp(-t(0.05) / 0.01)), -6),
    'golpe-grave': (suma(golpe(1.6, 120, 40, 0.5), 0.2 * banda(ruido(1.2), 60, 500) * np.exp(-t(1.2) / 0.3)), -5),
    'regalo': (suma(golpe(0.4, 190, 60, 0.1), (0.05, 0.5 * caja(1046.5)), (0.13, 0.5 * caja(1318.5)), (0.21, 0.6 * caja(1568))), -8),
    'moneda': (suma(metal(0.5, [(3900, 1), (6100, 0.6), (8300, 0.35)], 0.1), (0.075, metal(0.7, [(5200, 1), (7900, 0.6), (10400, 0.3)], 0.2))), -13),
    'hojalata': (suma(metal(1.1, [(870, 1), (1430, 0.9), (2310, 0.8), (3470, 0.6), (4890, 0.4), (6300, 0.3)], 0.22), 0.4 * banda(ruido(0.04), 1500, 8000) * np.exp(-t(0.04) / 0.008), (0.13, 0.35 * metal(0.8, [(910, 1), (1490, 0.9), (2390, 0.7), (3600, 0.5)], 0.16))), -10),
    'brillo': (suma(*[(i * 0.05, metal(0.6, [(2100 * 1.19 ** i, 1), (4200 * 1.19 ** i, 0.3)], 0.14) * 0.6) for i in range(6)]), -16),
    'cascabel': (suma(*[(a, k * metal(0.4, [(4100, 1), (5350, 0.8), (6800, 0.6), (8900, 0.4)], 0.07)) for a, k in ((0, 1), (0.05, 0.5), (0.12, 0.7), (0.36, 0.6), (0.42, 0.35), (0.66, 0.35))]), -12),
    'gallina': (suma(cacareo(0.1, 420, 560), (0.14, cacareo(0.1, 430, 580)), (0.29, 1.3 * cacareo(0.34, 480, 900)), (0.05, 0.5 * aleteo(5, 0.08))), -11),
    'paloma': (suma(*[(a, seno(f + 26 * np.sin(np.pi * t(d) / d) + 9 * np.sin(2 * np.pi * 17 * t(d)), d) * np.sin(np.pi * t(d) / d) ** 0.8) for a, f, d in ((0, 440, 0.16), (0.19, 500, 0.34), (0.57, 430, 0.24))]), -14),
    'alas': (aleteo(7, 0.085), -12),
    'papel': (banda(ruido(0.22), 1800, 9000) * np.exp(-t(0.22) / 0.05), -15),
    'trazo': (banda(ruido(0.42), 1600, 5200) * (0.5 + 0.5 * np.abs(np.sin(2 * np.pi * 5 * t(0.42)))) * np.sin(np.pi * t(0.42) / 0.42), -19),
    'tic': (suma(seno(1900, 0.05) * np.exp(-t(0.05) / 0.007), 0.4 * ruido(0.01)), -15),
    'apagon': (suma(0.7 * golpe(0.3, 140, 60, 0.07), 0.3 * banda(ruido(0.1), 300, 1800) * np.exp(-t(0.1) / 0.02)), -15),
    'vuelta': (suma(aire(0.8, 300, 1900, 0.5, 0.8), 0.35 * seno(260 + 420 * np.sin(np.pi * t(0.8) / 0.8), 0.8) * np.sin(np.pi * t(0.8) / 0.8)), -10),
    'cajita': (suma(*[(i * 0.3, 0.8 * caja(f, 1.6)) for i, f in enumerate((880, 698.5, 587.3))]), -15),
}


def guardar(item):
    nombre, (x, pico) = item
    x = x / np.abs(x).max() * 10 ** (pico / 20) * np.minimum(1, np.arange(len(x))[::-1] / (0.01 * SR))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '128k', str(OUT / f'{nombre}.mp3')], input=(x * 32767).astype('<i2').tobytes(), check=True)


def leer(ruta, canales):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(ruta), '-f', 'f32le', '-ar', str(SR), '-ac', str(canales), '-'], capture_output=True, check=True)
    return np.frombuffer(r.stdout, '<f4').reshape(-1, canales).astype(float)


def musica():
    """La pista entera, agachada donde hay voz. Belén va más quieta y apagada; nunca llega a cero."""
    n = int(FIN * SR)
    m = leer(RAIZ / 'audio/fuente/inocentes-track.mp3', 2)[:n]
    v = np.zeros(n)
    voz = leer(RAIZ / 'audio/inocentes.mp3', 1)[:n, 0]
    v[:len(voz)] = voz
    paso = SR // 100
    q = n // paso
    nivel = np.sqrt((v[:q * paso].reshape(q, paso) ** 2).mean(1))
    habla = np.convolve((nivel > 0.02).astype(float), np.hanning(31) / np.hanning(31).sum(), 'same')
    # el arreglo sube solo a la mitad: se empareja a ~3 s antes de agacharlo
    rm = np.sqrt((m[:q * paso].mean(1).reshape(q, paso) ** 2).mean(1))
    lento = np.sqrt(np.convolve(np.pad(rm ** 2, 150, 'edge'), np.ones(301) / 301, 'valid'))
    db = np.clip(20 * np.log10(0.11 / np.maximum(lento, 1e-3)), -8, 8) - 9 - 13 * np.minimum(1, habla * 1.3)
    seg = np.arange(q) / 100
    db += np.interp(seg, [25.0, 25.7, 30.3, 31.2], [0, -3, -3, 0]) + np.interp(seg, [35.4, 35.9, 39.0, 39.4], [0, 1.5, 1.5, 0])
    g = np.interp(np.arange(n), np.arange(q) * paso, 10 ** (db / 20))
    quieto = np.interp(np.arange(n) / SR, [25.0, 25.7, 30.3, 31.2], [0, 1, 1, 0])[:, None]
    grave = np.stack([banda(m[:, c], 20, 750) for c in (0, 1)], 1)
    m = (m * (1 - quieto) + 1.4 * grave * quieto) * g[:, None] * np.minimum(1, np.arange(n)[::-1] / (0.03 * SR))[:, None]
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-b:a', '192k', str(RAIZ / 'audio/inocentes-musica.mp3')], input=m.astype('<f4').tobytes(), check=True)
    r = lambda a, b, x: 20 * np.log10(np.sqrt((x[int(a * SR):int(b * SR)] ** 2).mean()) + 1e-9)
    for a, b in ((0, 4), (8.4, 13), (18, 23), (26, 30), (31, 34), (36, 39), (40, 44)):
        print(f'{a:>5}–{b:<5} voz {r(a, b, v):6.1f} dB   música {r(a, b, m.mean(1)):6.1f} dB')


OUT.mkdir(parents=True, exist_ok=True)
with ThreadPoolExecutor() as ex:
    list(ex.map(guardar, SONIDOS.items()))
musica()
