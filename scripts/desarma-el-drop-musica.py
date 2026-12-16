"""Pista original de tech house para «Desarma el drop», sintetizada en código (sin derechos de terceros).

128 BPM, La menor (Am – F – C – G), 22 compases = 41.25 s. Cuatro stems que se quitan y luego regresan, cada 2 compases:
  c1-2 todo · c3-4 sin sinte · c5-6 sin percusión · c7-8 solo bombo · c9-10 se muere (tape stop)
  c11-12 vuelve el bombo · c13-14 + bajo · c15-16 + percusión · c17-18 subida (el sinte se abre, riser y redoble)
  c19-22 drop completo (y el final empata con el inicio: loop).

Uso:  python3 scripts/desarma-el-drop-musica.py   → public/audio/desarma-el-drop.wav (ya a −14 LUFS)
      y los stems en out/desarma-el-drop/stems/. Va en WAV y no en MP3: el MP3 mete ~25 ms de silencio al inicio
      y el beat dejaría de caer con las luces.
"""
import pathlib, re, subprocess, wave
import numpy as np
from scipy import signal

ROOT = pathlib.Path(__file__).resolve().parent.parent
SR = 44100
BPM = 128
BEAT = 60 / BPM
BAR = 4 * BEAT
BARS = 22
LEN = BARS * BAR
TAIL = 3.0  # cola de reverb/delay que se envuelve al inicio para que el loop no se note
N = int((LEN + TAIL) * SR)
rng = np.random.default_rng(7)

# qué suena en cada compás (0-index)
FULL = {'kick', 'bass', 'perc', 'synth'}
KBP, KB, K = {'kick', 'bass', 'perc'}, {'kick', 'bass'}, {'kick'}
STATE = {0: FULL, 1: FULL, 2: KBP, 3: KBP, 4: KB, 5: KB, 6: K, 7: K, 8: set(), 9: set(),
         10: K, 11: K, 12: KB, 13: KB, 14: KBP, 15: KBP, 16: KBP, 17: KBP,
         18: FULL, 19: FULL, 20: FULL, 21: FULL}
BUILD = 16          # c17-18: subida
DROP = 18           # c19: regreso de todo
SKIP = {(17, 3)}    # último tiempo antes del drop: silencio

ROOTS = [55.0, 43.65, 65.41, 49.0]  # A1 F1 C2 G1
CHORDS = [[220.0, 261.63, 329.63, 440.0], [174.61, 220.0, 261.63, 349.23],
          [196.0, 261.63, 329.63, 392.0], [196.0, 246.94, 293.66, 392.0]]


def buf(ch=2):
    return np.zeros((N, ch))


def add(dst, x, t, gain=1.0, pan=0.0):
    """Suma x (mono o estéreo) en el segundo t."""
    i = int(round(t * SR))
    if i >= N:
        return
    if x.ndim == 1:
        l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        x = np.stack([x * l * 1.414, x * r * 1.414], 1)
    n = min(len(x), N - i)
    dst[i:i + n] += x[:n] * gain


def env(n, a=0.002, d=0.2, curve=1.0):
    t = np.arange(n) / SR
    e = np.exp(-t / d * curve)
    att = np.clip(t / a, 0, 1)
    return e * att


def bp(x, lo, hi, order=2):
    sos = signal.butter(order, [lo, hi], 'bandpass', fs=SR, output='sos')
    return signal.sosfilt(sos, x, axis=0)


def hp(x, f, order=2):
    return signal.sosfilt(signal.butter(order, f, 'highpass', fs=SR, output='sos'), x, axis=0)


def lp(x, f, order=2):
    return signal.sosfilt(signal.butter(order, f, 'lowpass', fs=SR, output='sos'), x, axis=0)


# ---------- instrumentos ----------
def kick():
    n = int(0.5 * SR)
    t = np.arange(n) / SR
    f = 46 + 120 * np.exp(-t * 32) + 40 * np.exp(-t * 300)
    ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(ph) * np.exp(-t * 5.2) * np.clip(t / 0.001, 0, 1)
    click = hp(rng.standard_normal(n), 2500) * np.exp(-t * 900) * 0.35
    return np.tanh(1.6 * (body + click)) * 0.95


def saw_additive(f0, n, cutoff, fmax=6000):
    """Sierra por suma de armónicos con un filtro paso-bajas que puede cambiar en el tiempo (cutoff: array)."""
    t = np.arange(n) / SR
    out = np.zeros(n)
    ph0 = rng.uniform(0, 2 * np.pi)
    for k in range(1, int(fmax / f0) + 1):
        w = (1 / k) / np.sqrt(1 + (k * f0 / cutoff) ** 4)
        out += w * np.sin(2 * np.pi * k * f0 * t + ph0 * k)
    return out


def bass_note(f0, dur):
    n = int(dur * SR)
    t = np.arange(n) / SR
    cutoff = 220 + 1300 * np.exp(-t * 22)
    x = saw_additive(f0, n, cutoff, 3000) * 0.8 + np.sin(2 * np.pi * f0 * t) * 0.6
    e = np.clip(t / 0.003, 0, 1) * np.clip((dur - t) / 0.012, 0, 1) * np.exp(-t * 6)
    return np.tanh(1.3 * x * e)


def supersaw(freqs, dur, cut0=5000, cut1=900, k=14, voices=5, detune=14):
    n = int(dur * SR)
    t = np.arange(n) / SR
    cutoff = cut1 + (cut0 - cut1) * np.exp(-t * k)
    out = np.zeros((n, 2))
    for f in freqs:
        for v in range(voices):
            cents = (v - (voices - 1) / 2) / ((voices - 1) / 2) * detune
            fv = f * 2 ** (cents / 1200)
            x = saw_additive(fv, n, cutoff, 9000)
            pan = (v - (voices - 1) / 2) / ((voices - 1) / 2) * 0.8
            out[:, 0] += x * np.cos((pan + 1) * np.pi / 4)
            out[:, 1] += x * np.sin((pan + 1) * np.pi / 4)
    return out / (len(freqs) * voices) * 2.2


def hat(open_=False):
    n = int((0.35 if open_ else 0.06) * SR)
    t = np.arange(n) / SR
    # metálico tipo 808: cuadradas inarmónicas + ruido
    m = sum(signal.square(2 * np.pi * f * t) for f in [205.3, 304.4, 369.6, 522.7, 540.0, 800.0])
    x = hp(m * 0.25 + rng.standard_normal(n) * 0.8, 7000, 4)
    return x * env(n, 0.0005, 0.09 if open_ else 0.014)


def clap():
    n = int(0.45 * SR)
    t = np.arange(n) / SR
    noise = bp(rng.standard_normal(n), 900, 2600)
    e = np.zeros(n)
    for off in [0, 0.011, 0.022]:
        e += np.where(t >= off, np.exp(-(t - off) * 160), 0) * 0.7
    e += np.where(t >= 0.03, np.exp(-(t - 0.03) * 14), 0)
    return noise * e * 0.9


def snare(n_dur=0.18):
    n = int(n_dur * SR)
    t = np.arange(n) / SR
    tone = np.sin(2 * np.pi * (185 + 60 * np.exp(-t * 60)) * t) * np.exp(-t * 28)
    nz = bp(rng.standard_normal(n), 1200, 7000) * np.exp(-t * 22)
    return tone * 0.6 + nz * 0.8


def reverb_ir(sec=2.2, decay=3.2, damp=5000):
    n = int(sec * SR)
    t = np.arange(n) / SR
    ir = rng.standard_normal((n, 2)) * np.exp(-t * decay)[:, None]
    ir = lp(ir, damp)
    ir[: int(0.012 * SR)] *= np.linspace(0, 1, int(0.012 * SR))[:, None]
    return ir / np.sqrt((ir ** 2).sum(0))


def reverb(x, ir, wet):
    y = np.stack([signal.fftconvolve(x[:, c], ir[:, c])[:N] for c in range(2)], 1)
    return y * wet


def delay(x, t, fb=0.38, taps=5, pingpong=True):
    y = np.zeros_like(x)
    d = int(t * SR)
    for k in range(1, taps + 1):
        g = fb ** k
        src = x[:-d * k] if d * k < len(x) else x[:0]
        if pingpong and k % 2:
            src = src[:, ::-1]
        y[d * k:] += src * g
    return lp(hp(y, 300), 4500)


# ---------- arreglo ----------
stems = {k: buf() for k in ['kick', 'bass', 'perc', 'synth', 'fx']}
beat_t = lambda bar, b, s=0: bar * BAR + b * BEAT + s * BEAT / 4

K = kick()
duck = np.ones(N)  # sidechain desde el bombo
for bar in range(BARS):
    st = STATE[bar]
    prog = bar % 4
    for b in range(4):
        if (bar, b) in SKIP:
            continue
        if 'kick' in st:
            add(stems['kick'], K, beat_t(bar, b), 1.0)
            i = int(beat_t(bar, b) * SR)
            n = min(int(BEAT * SR), N - i)
            tt = np.arange(n) / SR
            duck[i:i + n] = np.minimum(duck[i:i + n], 1 - 0.72 * np.exp(-tt * 9))
        if 'bass' in st:
            for s, mul in [(1, 1), (2, 1), (3, 2)]:
                add(stems['bass'], bass_note(ROOTS[prog] * mul, BEAT / 4 * 0.92), beat_t(bar, b, s), 0.55)
        if 'perc' in st:
            for s in range(4):
                if s == 2:
                    add(stems['perc'], hat(True), beat_t(bar, b, s), 0.32, 0.15)
                else:
                    vel = [0.16, 0.10, 0, 0.13][s]
                    add(stems['perc'], hat(), beat_t(bar, b, s), vel, -0.25)
            if b in (1, 3):
                add(stems['perc'], clap(), beat_t(bar, b), 0.42)
        if 'synth' in st:
            add(stems['synth'], supersaw(CHORDS[prog], 0.22), beat_t(bar, b, 2), 0.5)
            if b == 3 and bar % 2 == 1:  # remate al final de cada 2 compases
                add(stems['synth'], supersaw(CHORDS[prog], 0.14), beat_t(bar, b, 3), 0.38)

# c9: el drop se muere — tape stop del último compás (solo bombo) y un zumbido apagado detrás de la pared
src = np.zeros(int(2 * BEAT * SR))
for b in range(2):
    i = int(b * BEAT * SR)
    n = min(len(K), len(src) - i)
    src[i:i + n] += K[:n]
T = 2 * BEAT * 0.9
n = int(T * SR)
speed = (1 - np.arange(n) / n) ** 1.3
pos = np.cumsum(speed)
pos = pos[pos < len(src) - 1]
ts = np.interp(pos, np.arange(len(src)), src) * np.linspace(1, 0.2, len(pos))
add(stems['fx'], lp(ts, 900), beat_t(8, 0), 0.9)

# c9-10: acorde de fondo (Am) muy apagado, como si la música siguiera detrás de una pared
pad_dur = 2 * BAR
pad = lp(supersaw([110.0, 220.0, 261.63, 329.63], pad_dur, 600, 600, 1, 5, 18), 380, 4)
g = np.interp(np.arange(len(pad)) / SR, [0, 0.5, pad_dur - 0.5, pad_dur], [0, 0.4, 0.45, 0])
add(stems['fx'], pad * g[:, None], beat_t(8, 0), 0.6)


def sweep_lp(x, f0, f1, curve=1.6):
    """Paso-bajas que se abre de f0 a f1 a lo largo de x (STFT)."""
    n = len(x)
    f, tt, Z = signal.stft(x, SR, nperseg=2048, axis=0)
    fr = np.clip(tt / (n / SR), 0, 1)
    cut = f0 * (f1 / f0) ** (fr ** curve)
    mask = 1 / np.sqrt(1 + (f[:, None] / cut[None, :]) ** 6)
    _, y = signal.istft(Z * mask[:, None, :], SR, nperseg=2048, time_axis=-1, freq_axis=0)
    y = y.T if y.shape[0] == 2 else y
    return y[:n]


# c17-18: subida — el sinte entra filtrado y se va abriendo, ruido que sube y redoble que se acelera
bl = 2 * BAR
tmp = np.zeros((int(bl * SR) + SR, 2))
for k in range(8):
    if k == 7:
        continue
    bar, bb = BUILD + k // 4, k % 4
    t0 = (k * BEAT + BEAT / 2)
    seg = supersaw(CHORDS[bar % 4], 0.22)
    i = int(t0 * SR)
    tmp[i:i + len(seg)] += seg * 0.5
tmp = tmp[: int(bl * SR)]
tmp = sweep_lp(tmp, 320, 9000) * np.interp(np.arange(len(tmp)) / SR, [0, bl - BEAT, bl], [0.45, 1.0, 1.0])[:, None]
add(stems['synth'], tmp, beat_t(BUILD, 0))

rise_len = 2 * BAR - BEAT / 2
nz = rng.standard_normal((int(rise_len * SR), 2))
f, tt, Z = signal.stft(nz, SR, nperseg=1024, axis=0)
cen = 300 * (11000 / 300) ** ((tt / rise_len) ** 1.4)
mask = np.exp(-(np.log2((f[:, None] + 1) / cen[None, :])) ** 2 / (2 * 0.9 ** 2))
_, rz = signal.istft(Z * mask[:, None, :], SR, nperseg=1024, time_axis=-1, freq_axis=0)
rz = rz.T if rz.shape[0] == 2 else rz
rz = rz[: int(rise_len * SR)]
rz *= (np.linspace(0, 1, len(rz)) ** 2.2)[:, None]
add(stems['fx'], rz / np.abs(rz).max(), beat_t(BUILD, 0), 0.32)
hits = []
for b in range(4):
    hits += [beat_t(BUILD, b), beat_t(BUILD, b, 2)]
for b in range(4):
    for s_ in range(4):
        if not (b == 3 and s_ >= 2):  # medio tiempo de silencio antes del regreso
            hits.append(beat_t(BUILD + 1, b, s_))
for b in (2, 3):
    for s_ in range(4):
        if not (b == 3 and s_ >= 2):
            hits.append(beat_t(BUILD + 1, b, s_) + BEAT / 8)
for t0 in sorted(hits):
    p = (t0 - beat_t(BUILD, 0)) / (2 * BAR)
    add(stems['fx'], snare(), t0, 0.1 + 0.42 * p ** 1.5, (rng.uniform() - 0.5) * 0.3)

# c19: el regreso — golpe grave + platillo
n = int(2.5 * SR)
t = np.arange(n) / SR
boom = np.sin(2 * np.pi * np.cumsum(30 + 50 * np.exp(-t * 4)) / SR) * np.exp(-t * 1.6)
add(stems['fx'], np.tanh(boom * 1.4), beat_t(DROP, 0), 0.75)
crash = hp(rng.standard_normal((n, 2)), 4500) * np.exp(-t * 1.9)[:, None]
add(stems['fx'], crash, beat_t(DROP, 0), 0.22)
# el inicio también abre con platillo, para que el loop (c22 → c1) se sienta igual
add(stems['fx'], crash[: int(1.5 * SR)] * np.linspace(1, 0, int(1.5 * SR))[:, None], beat_t(0, 0), 0.12)

# ---------- mezcla ----------
stems['bass'] *= duck[:, None]
stems['synth'] *= (0.35 + 0.65 * duck)[:, None]
ir = reverb_ir()
dly = delay(stems['synth'], BEAT * 0.75)
stems['synth'] = stems['synth'] + dly * 0.55 + reverb(stems['synth'], ir, 0.5)
stems['perc'] = stems['perc'] + reverb(stems['perc'] * np.array([1, 1]), reverb_ir(1.2, 5), 0.18)
stems['fx'] = stems['fx'] + reverb(stems['fx'], ir, 0.35)
stems['kick'] = lp(stems['kick'], 9000)
stems['bass'] = hp(lp(stems['bass'], 2400), 32)

mix = sum(stems.values())
# envolver la cola: lo que suena después del final entra al inicio (loop sin costura)
L = int(LEN * SR)
mix[: N - L] += mix[L:]
mix = mix[:L]
for k in stems:
    stems[k][: N - L] += stems[k][L:]
    stems[k] = stems[k][:L]
peak = np.abs(mix).max()
mix = np.tanh(mix / peak * 1.25) / np.tanh(1.25) * 0.89


def write(path, x):
    path.parent.mkdir(parents=True, exist_ok=True)
    x = np.clip(x, -1, 1)
    with wave.open(str(path), 'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((x * 32767).astype('<i2').tobytes())


raw = ROOT / 'out/desarma-el-drop/mezcla.wav'
write(raw, mix)
for k, x in stems.items():
    write(ROOT / f'out/desarma-el-drop/stems/{k}.wav', x / peak * 0.89)

# volumen final: −14 LUFS integrados, pico real < −1 dB
def loud(path):
    r = subprocess.run(['ffmpeg', '-i', str(path), '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', r)[-1]), float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', r)[-1])

i, tp = loud(raw)
out = ROOT / 'public/audio/desarma-el-drop.wav'
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', str(raw), '-af',
                f'aresample=192000,volume={-14 - i:.2f}dB,alimiter=limit=0.85:attack=1:release=40:level=0,aresample=44100',
                '-c:a', 'pcm_s16le', str(out)], check=True)
print('ok', round(L / SR, 3), 's', 'antes', i, tp, '→ ahora', loud(out))
