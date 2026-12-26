#!/usr/bin/env python3
"""«Amanecer en Teotihuacán» (Frecuencia Lab): la música de Maccabi House como track completo (versión de club, 160 compases, unos 5:17).

Parte de los 24 compases del video, separados en batería, bajo y sintes (musica/maccabi-house/*.mp3), y suma pads,
arpegio y melodía nuevos en Do menor. Sale musica/maccabi-house/amanecer-en-teotihuacan.mp3 y out/amanecer-en-teotihuacan.wav.
Uso: python3 scripts/maccabi-track.py   Necesita numpy, scipy y ffmpeg.
"""
import os, re, subprocess
import numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt, fftconvolve

SR, BPM, FIRST = 44100, 122.0, 0.030      # medidos en la batería separada: 122.00 exactos; el ataque del primer kick está en 0.034 s
BAR = 240 / BPM
BARS = 160
DIR = 'musica/maccabi-house/'
N = round((BARS * BAR + 5) * SR)          # 5 s de cola
at = lambda bar: round(bar * BAR * SR)
db = lambda v: 10 ** (v / 20)
rng = np.random.default_rng(122)
pos = (np.arange(N) / SR / BAR).astype(np.float32)   # posición en compases


def load(name):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{DIR}{name}.mp3', '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2)


def filt(x, f, kind, order=2):
    return sosfilt(butter(order, f, kind, fs=SR, output='sos'), x, axis=0).astype(np.float32)


def curve(*pts):
    """Automatización: pares (compás, valor)."""
    p = np.array(pts, float)
    return np.interp(pos, p[:, 0], p[:, 1]).astype(np.float32)


def loop(stem, blocks):
    """blocks: (compás de salida, compases, compás de origen, largo del loop). Empalmes de 4 ms."""
    out, f = np.zeros((N, 2), np.float32), int(0.004 * SR)
    ramp = np.linspace(0, 1, f, dtype=np.float32)[:, None]
    for start, count, src, size in blocks:
        for k in range(0, count, size):
            a, b = at(start + k), at(start + min(k + size, count))
            s = round((FIRST + src * BAR) * SR)
            pre = min(f, a)
            piece = stem[s - pre:s + b - a].copy()
            if pre: piece[:f] *= ramp
            piece[-f:] *= ramp[::-1]
            out[a - pre:a - pre + len(piece)] += piece
    return out


def sweep(x, cutoff):
    """Pasa bajos que se abre o cierra: mezcla entre filtros fijos según la curva (Hz)."""
    edges = np.array([160, 350, 800, 1800, 4000, 9000, 20000.])
    idx = np.interp(np.log(cutoff), np.log(edges), np.arange(len(edges)))
    out = np.zeros_like(x)
    for i, e in enumerate(edges):
        w = np.clip(1 - np.abs(idx - i), 0, 1)
        on = np.flatnonzero(w)
        if not len(on): continue
        a, b = on[0], on[-1] + 1
        y = x[a:b] if e >= 20000 else sosfiltfilt(butter(2, e, 'low', fs=SR, output='sos'), x[a:b], axis=0)
        out[a:b] += (y * w[a:b, None]).astype(np.float32)
    return out


def reverb(x, secs, bright=6000):
    n = int(secs * SR)
    ir = rng.standard_normal((n, 2)) * np.exp(-6.9 * np.arange(n) / n)[:, None]
    ir = filt(filt(ir, bright, 'low', 1), 250, 'high')
    ir[:int(0.02 * SR)] *= np.linspace(0, 1, int(0.02 * SR))[:, None]
    ir /= np.sqrt((ir ** 2).sum(0))
    return np.stack([fftconvolve(x[:, c], ir[:, c])[:len(x)] for c in (0, 1)], 1).astype(np.float32)


def delay(x, sixteenths, fb=0.5, taps=6):
    d, out = round(sixteenths * BAR / 16 * SR), np.zeros_like(x)
    for k in range(1, taps + 1):
        y = x[:len(x) - k * d]
        out[k * d:] += (y if k % 2 else y[:, ::-1]) * fb ** k
    return out


NOTE = dict(zip('C Db D Eb E F Gb G Ab A Bb B'.split(), range(12)))
def hz(n):
    name, octv = re.match(r'([A-G]b?)(\d)', n).groups()
    return 440 * 2 ** ((NOTE[name] + 12 * (int(octv) + 1) - 69) / 12)


def saw(f, n, phase):
    p = (np.arange(n) * f / SR + phase) % 1
    dt = f / SR
    y = 2 * p - 1                                       # polyBLEP: sin aliasing áspero
    lo, hi = p < dt, p > 1 - dt
    t = p[lo] / dt; y[lo] -= t + t - t * t - 1
    t = (p[hi] - 1) / dt; y[hi] -= t * t + t + t + 1
    return y


CHORDS = [['C3', 'G3', 'Bb3', 'D4', 'Eb4'], ['C3', 'Ab3', 'C4', 'Eb4', 'G4'], ['C3', 'Ab3', 'C4', 'Eb4', 'G4', 'F3'], ['D3', 'G3', 'Bb3', 'D4', 'F4']]
ROOTS = ['C2', 'Ab1', 'F1', 'G1']                        # dos compases por acorde

# ---- instrumentos nuevos: un ciclo de 8 compases que luego se repite
L8 = at(8)
def cycle(make):
    """Rinde dos vueltas y se queda con la segunda: las colas de la primera cierran el loop."""
    two = make(2 * L8)
    return two[L8:2 * L8].astype(np.float32)


def make_pad(n):
    out = np.zeros((n, 2))
    for k in range(8):
        a, m = at(k * 2), min(at(2) + int(0.5 * SR), n - at(k * 2))
        env = np.minimum(1, np.arange(m) / (0.35 * SR)) * np.clip((m - np.arange(m)) / (0.5 * SR), 0, 1)
        for note in CHORDS[k % 4]:
            for side, det in ((0, -7), (0, 4), (1, 7), (1, -4)):
                out[a:a + m, side] += saw(hz(note) * 2 ** (det / 1200), m, rng.random()) * env
    out = filt(filt(out, 1500, 'low'), 160, 'high')
    return out + 0.7 * reverb(out, 2.6)


def make_arp(n):
    out, m = np.zeros((n, 2)), int(0.28 * SR)
    t = np.arange(m) / SR
    for s in range(16 * 16):
        a = round(s * BAR / 16 * SR)
        k = min(m, n - a)
        ch = CHORDS[(s // 32) % 4]
        f = hz(ch[1:5][(s * 3) % 4]) * (2 if s % 3 == 0 else 1) * 2
        v = (1.0 if s % 3 == 0 else 0.45) * np.exp(-t * 16) * np.minimum(1, t / 0.003)
        tone = (np.sin(2 * np.pi * f * t + 1.4 * np.exp(-t * 28) * np.sin(4 * np.pi * f * t))) * v
        pan = 0.5 + 0.35 * np.sin(s * 0.9)
        out[a:a + k] += (tone[:, None] * [1 - pan, pan])[:k]
    return out + 0.6 * delay(out, 3, 0.45) + 0.3 * reverb(out, 1.6)


MEL = [[(0, 'G4'), (3, 'C5'), (6, 'D5'), (8, 'Eb5'), (14, 'D5'), (16, 'C5'), (22, 'G4')],
       [(0, 'G4'), (3, 'C5'), (6, 'D5'), (8, 'Eb5'), (14, 'G5'), (16, 'Eb5'), (22, 'C5')],
       [(0, 'Ab4'), (3, 'C5'), (6, 'Eb5'), (8, 'G5'), (14, 'F5'), (16, 'Eb5'), (22, 'C5')],
       [(0, 'Bb4'), (3, 'D5'), (6, 'F5'), (8, 'G5'), (14, 'F5'), (16, 'D5'), (22, 'Bb4'), (28, 'D5')]]
def make_melody(n):
    out, m = np.zeros((n, 2)), int(0.9 * SR)
    t = np.arange(m) / SR
    for c in range(8):
        for s, note in MEL[c % 4]:
            a = round((c * 32 + s) * BAR / 16 * SR)
            k = min(m, n - a)
            f = hz(note)
            osc = sum(saw(f * 2 ** (d / 1200), m, rng.random()) for d in (-6, 6)) / 2
            dark = filt(osc, 900, 'low')
            br = filt(osc, 3600, 'low')
            tone = (dark + br * np.exp(-t * 9)) * np.exp(-t * 3.6) * np.minimum(1, t / 0.004) * np.clip((0.9 - t) / 0.1, 0, 1)
            out[a:a + k] += tone[:k, None]
    return out + 0.55 * delay(out, 3, 0.5) + 0.4 * reverb(out, 2.4)


def make_sub(n):
    out = np.zeros((n, 2))
    for k in range(8):
        a, m = at(k * 2), min(at(2), n - at(k * 2))
        t = np.arange(m) / SR
        f = hz(ROOTS[k % 4])
        env = np.minimum(1, t / 0.05) * np.clip((m / SR - t) / 0.08, 0, 1)
        out[a:a + m] += ((np.sin(2 * np.pi * f * t) + 0.25 * np.sin(4 * np.pi * f * t) + 0.12 * np.sin(6 * np.pi * f * t)) * env)[:, None]
    return out


def tile(c, level):
    c = c / np.sqrt((c ** 2).mean()) * db(level)         # nivel RMS en dBFS
    out = np.zeros((N, 2), np.float32)
    for b in range(0, BARS, 8):
        a = at(b); m = min(L8, N - a, at(b + 8) - a)
        out[a:a + m] = c[:m]
    return out


# ---- arreglo
#   0 intro · 16 bajo · 32 riff · 64 quiebre · 80 drop 1 · 96 desnudo · 112 amanecer · 128 drop 2 · 144 salida
drums = loop(load('bateria'), [(0, 64, 0, 8), (64, 16, 0, 8), (80, 32, 16, 8), (112, 16, 0, 8), (128, 32, 16, 8)])
bass = loop(load('bajo'), [(16, 48, 0, 8), (80, 32, 16, 8), (128, 24, 16, 8)])
sint = load('sintes')
stabs = loop(sint, [(8, 24, 8, 8), (48, 8, 8, 8), (104, 8, 8, 8), (144, 8, 8, 8)])
riff = loop(sint, [(0, 8, 16, 8), (32, 16, 16, 8), (56, 24, 16, 8), (80, 16, 16, 8), (112, 8, 16, 8), (128, 16, 16, 8)])

# batería: se abre en la intro, sin kick en los quiebres y medio compás antes de cada cambio
drums = sweep(drums, np.exp(curve((0, np.log(350)), (7.5, np.log(9000)), (8, np.log(20000)), (152, np.log(20000)), (159, np.log(500)), (160, np.log(300)))))
tops = sosfiltfilt(butter(4, 330, 'high', fs=SR, output='sos'), drums, axis=0).astype(np.float32)
e = 0.004
hole = lambda a, b: curve((a - e, 0), (a, 1), (b - e, 1), (b, 0))
nokick = np.clip(hole(64, 80) + hole(112, 128) + sum(hole(b - 0.5, b) for b in (16, 32, 48, 96, 104, 144)), 0, 1)
topvol = curve((63.99, 1), (64, 0.55), (72, 0.7), (78, 1), (79.5, 1), (79.52, 0), (80 - e, 0), (80, 1), (111.99, 1), (112, 0), (118, 0), (120, 0.4), (126, 1), (127.5, 1), (127.52, 0), (128 - e, 0), (128, 1))
drums = (drums * (1 - nokick[:, None]) + tops * nokick[:, None]) * topvol[:, None]

riff = sweep(riff, np.exp(curve((0, np.log(400)), (8, np.log(1500)), (31.9, np.log(20000)), (64, np.log(20000)), (66, np.log(1000)), (72, np.log(1200)), (79.5, np.log(12000)), (80, np.log(20000)), (112, np.log(1800)), (120, np.log(500)), (127, np.log(500)), (128, np.log(20000)))))
riff *= curve((0, 0.0), (4, 0.8), (7, 0.8), (8, 0), (31.9, 0), (32, 1.15), (79.5, 1.15), (79.52, 0), (80 - e, 0), (80, 1.2), (112, 0.9), (120, 0), (127.9, 0), (128, 1.05), (160, 1.05))[:, None]
riff += 0.35 * delay(riff, 3, 0.45, 5) * curve((64, 0), (66, 1), (79.5, 1), (80, 0.25), (111, 0.25), (112, 1), (121, 1), (128, 0.2))[:, None]
stabs *= db(6)                                           # en el loop original van muy abajo
stabs += 0.4 * delay(stabs, 3, 0.45, 5)

pad = tile(cycle(make_pad), -21) * curve((20, 0), (32, 0.45), (48, 0.4), (56, 0.5), (63, 0.6), (65, 1.25), (78, 1.4), (79.6, 0.5), (80, 0.45), (96, 0.45), (97, 0), (104, 0), (111, 0.6), (113, 1.4), (126, 1.7), (127.6, 0.9), (128, 0.75), (144, 0.7), (152, 0.35), (158, 0))[:, None]
pad = sweep(pad, np.exp(curve((0, np.log(1200)), (64, np.log(1000)), (78, np.log(9000)), (80, np.log(2500)), (112, np.log(1000)), (126, np.log(16000)), (160, np.log(1200)))))
arp = tile(cycle(make_arp), -27) * curve((72, 0), (79.5, 1), (80, 0.9), (96, 0.9), (104, 0.9), (112, 0.7), (116, 0), (120, 0), (127.5, 1), (128, 0.9), (144, 0.8), (150, 0))[:, None]
mel = tile(cycle(make_melody), -23) * curve((115.9, 0), (116, 0.7), (120, 1), (127.5, 1.1), (128, 1), (143.9, 1), (144, 0))[:, None]
sub = tile(cycle(make_sub), -17) * curve((63.99, 0), (64, 0), (72 - e, 0), (72, 0.6), (79, 0.6), (79.5, 0), (112, 0), (112.1, 0.9), (126, 0.9), (127.5, 0), (160, 0))[:, None]

# bombeo: lo armónico se agacha con cada kick
beat = (pos * 4) % 1
pump = 1 - 0.55 * np.exp(-beat * 5) * (1 - nokick) * (pos >= 8) * (pos < 152)
low = 1 - 0.25 * np.exp(-beat * 5) * (1 - nokick)
mix = drums + bass * 1.12 * low[:, None] + stabs + (riff + pad + arp + mel) * pump[:, None] + sub

# transiciones: subidas de ruido, golpe grave y platillo
noise = filt(rng.standard_normal((N, 2)), [1500, 9000], 'band')
for drop, length, amp in ((32, 2, 0.05), (80, 6, 0.12), (104, 1, 0.03), (128, 8, 0.14)):
    u = np.clip((pos - drop + length) / (length - (0.5 if length > 4 else 0)), 0, 1)
    u *= pos < (drop - (0.48 if length > 4 else 0))
    roll = 0.5 + 0.5 * np.exp(-((pos * np.where(pos < drop - 2, 8, 16)) % 1) * 4)
    mix += (noise * (u ** 2.2 * roll * amp)[:, None]).astype(np.float32)
fx = np.zeros((N, 2), np.float32)
for b, amp in ((16, 0.05), (32, 0.09), (48, 0.05), (64, 0.08), (80, 0.12), (96, 0.06), (112, 0.09), (128, 0.13), (144, 0.08), (160, 0.05)):
    a = at(b); m = min(int(4 * SR), N - a); t = np.arange(m) / SR
    fx[a:a + m] += (noise[a:a + m] * (np.exp(-t * 1.9) * amp)[:, None]).astype(np.float32)
    if amp >= 0.08 or b == 160:
        boom = np.sin(2 * np.pi * (42 * t + 55 * (1 - np.exp(-t * 9)) / 9)) * np.exp(-t * 2.4) * np.clip((4 - t) / 0.3, 0, 1)
        fx[a:a + m] += (boom * (0.12 if b in (80, 128) else 0.22))[:, None]
mix += fx + 0.3 * reverb(fx, 2.2)

# ---- master: limpia graves, compresión suave, limitador y −12 LUFS
mix = filt(mix, 28, 'high')
mix *= curve((0, 1), (159.99, 1), (160, 1), (161.6, 1), (162.4, 0))[:, None]


def write(path, x, *codec):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', *codec, path], input=x.astype(np.float32).tobytes(), check=True)


def lufs(x):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'ebur128', '-f', 'null', '-'], input=x.astype(np.float32).tobytes(), capture_output=True).stderr.decode()
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', r)[-1])


mix = mix * db(-12.0 - lufs(mix))
mix = np.tanh(mix * 0.9) / 0.9
from scipy.ndimage import maximum_filter1d, uniform_filter1d
ceil, w = db(-1.6), int(0.004 * SR)
gain = np.minimum(1, ceil / np.maximum(maximum_filter1d(np.abs(mix).max(1), 2 * w + 1), 1e-9))
mix = mix * uniform_filter1d(gain, w)[:, None]
os.makedirs('out', exist_ok=True)
write('out/amanecer-en-teotihuacan.wav', mix, '-c:a', 'pcm_s16le')
write(DIR + 'amanecer-en-teotihuacan.mp3', mix, '-b:a', '320k', '-metadata', 'title=Amanecer en Teotihuacán (Extended Mix)', '-metadata', 'artist=Frecuencia Lab', '-metadata', 'TBPM=122', '-metadata', 'TKEY=Cm')
print(f'{N / SR:.1f} s, {lufs(mix):.1f} LUFS')
