"""Música y efectos del video de Solomun, hechos en código (originales, sin samples ni derechos de terceros).

  python3 scripts/solomun-audio.py [--dur 43.8]

Escribe en public/sfx/solomun/:
  music.mp3  base deep house a 122 BPM en La menor: entra filtrada, abre en el gancho, baja suave (sin cortar)
             bajo «Llegó tarde a la fiesta…» y vuelve para la pregunta final. Nivelada a ≈ −40 LUFS
             (≈ 14 dB bajo la voz) con hueco en 2.5 kHz para que la voz se entienda.
  swish, drop, stamp, riser, hit, scratch, needle, pencil .mp3  efectos para el paquete `sfxPack: "solomun"`.
"""
import argparse, pathlib, subprocess
import numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt

ap = argparse.ArgumentParser()
ap.add_argument('--dur', type=float, default=43.8)
a = ap.parse_args()

SR = 44100
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'public/sfx/solomun'
OUT.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(7)

BPM = 122
BEAT = 60 / BPM
BAR = 4 * BEAT

def env_exp(n, k):
    return np.exp(-np.arange(n) / SR * k)

def lp(x, f, order=2):
    return sosfilt(butter(order, f, 'low', fs=SR, output='sos'), x)

def hp(x, f, order=2):
    return sosfilt(butter(order, f, 'high', fs=SR, output='sos'), x)

def bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], 'band', fs=SR, output='sos'), x)

def add(buf, x, t, gain=1.0):
    i = int(t * SR)
    if i >= len(buf):
        return
    x = x[: len(buf) - i]
    buf[i: i + len(x)] += x * gain

def mtof(m):
    return 440 * 2 ** ((m - 69) / 12)

# ---------------------------------------------------------------- instrumentos

def kick():
    n = int(0.42 * SR)
    t = np.arange(n) / SR
    f = 46 + 70 * np.exp(-t * 32)
    ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(ph) * env_exp(n, 7.5)
    click = hp(rng.standard_normal(n), 3000) * env_exp(n, 220) * 0.25
    return np.tanh((body + click) * 1.6) * 0.9

def hat(open_=False):
    n = int((0.2 if open_ else 0.05) * SR)
    x = hp(rng.standard_normal(n), 7000, 4)
    return x * env_exp(n, 18 if open_ else 90) * (0.22 if open_ else 0.16)

def clap():
    n = int(0.25 * SR)
    x = bp(rng.standard_normal(n), 900, 2600)
    e = np.zeros(n)
    for d in (0, 0.011, 0.022):
        i = int(d * SR)
        e[i:] += env_exp(n - i, 40 if d < 0.02 else 14)
    return x * e * 0.32

def shaker():
    n = int(0.08 * SR)
    x = bp(rng.standard_normal(n), 5000, 11000)
    e = np.sin(np.linspace(0, np.pi, n)) ** 2
    return x * e * 0.07

def bass(note, dur):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = mtof(note)
    x = np.sin(2 * np.pi * f * t) + 0.25 * np.sin(4 * np.pi * f * t)
    e = np.minimum(1, t / 0.01) * np.exp(-t * 2.2)
    return np.tanh(x * e * 1.3) * 0.5

def chord(notes, dur, bright=1.0):
    """Acorde tipo órgano/stab de deep house: dientes de sierra suaves, filtrados."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = np.zeros(n)
    for m in notes:
        f = mtof(m)
        for det in (-0.06, 0.06):
            ph = (f * (1 + det / 100) * t) % 1.0
            x += (2 * ph - 1) * 0.5
    x /= len(notes)
    x = lp(x, 900 + 1800 * bright)
    e = np.minimum(1, t / 0.008) * np.exp(-t * 5.5)
    return x * e * 0.55

def pad(notes, dur):
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = np.zeros(n)
    for m in notes:
        f = mtof(m)
        for det in (-0.12, 0.0, 0.12):
            x += np.sin(2 * np.pi * f * (1 + det / 100) * t + rng.uniform(0, 6))
    x /= len(notes) * 3
    e = np.minimum(1, t / 0.6) * np.minimum(1, (dur - t) / 0.6)
    return lp(x, 1400) * e * 0.35

# progresión: Am9 – Fmaj7 – Cmaj7 – G6 (un acorde por compás)
PROG = [
    ([57, 60, 64, 67, 71], 45),  # Am9
    ([53, 57, 60, 64], 41),      # Fmaj7
    ([48, 52, 55, 59, 64], 48),  # Cmaj7
    ([55, 59, 62, 64], 43),      # G6
]

# ---------------------------------------------------------------- arreglo
DUR = a.dur
N = int((DUR + 2.5) * SR)
drums = np.zeros(N); bassb = np.zeros(N); keys = np.zeros(N); pads = np.zeros(N)

# momentos del guion (segundos del video)
T_HOOK = 2.75     # «Mladen Solomun…»: entra el beat completo
T_DROP = 35.25    # «Llegó tarde a la fiesta…»: bajada suave (sin bombo)
T_BACK = 38.85    # pregunta final: vuelve todo
K = kick(); C = clap(); HC = hat(); HO = hat(True); SH = shaker()

nbars = int(DUR / BAR) + 2
for b in range(nbars):
    t0 = b * BAR
    notes, root = PROG[b % 4]
    pads_t = pad(notes, BAR + 0.3)
    add(pads, pads_t, t0)
    for k in range(4):
        tb = t0 + k * BEAT
        breakdown = T_DROP <= tb < T_BACK - 0.05
        intro = tb < T_HOOK - 0.05
        if not breakdown:
            add(drums, K, tb, 0.55 if intro else 1.0)
        if not intro and not breakdown:
            if k in (1, 3):
                add(drums, C, tb)
            add(drums, HO, tb + BEAT / 2)
        for s in range(4):
            add(drums, SH, tb + s * BEAT / 4, 0.6 if intro else (0.8 if breakdown else 1.0))
        if not intro:
            add(drums, HC, tb + BEAT * 0.75, 0.8)
    # bajo: síncopas en el contratiempo
    if t0 + BAR > T_HOOK:
        for off, nn, d in ((0.5, root, 0.35), (1.5, root, 0.3), (2.25, root + 12, 0.18), (2.5, root, 0.35), (3.5, root + 7, 0.3)):
            tb = t0 + off * BEAT
            if tb >= T_HOOK - 0.1 and not (T_DROP <= tb < T_BACK - 0.05):
                add(bassb, bass(nn, d), tb)
    # stabs de acorde
    for off in (0.5, 1.75, 3.0):
        tb = t0 + off * BEAT
        bright = 0.3 if tb < T_HOOK else 1.0
        add(keys, chord(notes, 0.5, bright), tb, 0.8 if tb < T_HOOK else 1.0)

# intro filtrada (como un DJ que va abriendo el filtro) y break con el filtro cerrado
def sweep_lp(x, pts):
    """Filtro pasabajos que se mueve por tramos: pts = [(t, fc), …]."""
    out = np.zeros_like(x)
    blk = int(0.05 * SR)
    ts = np.array([p[0] for p in pts]); fs = np.array([p[1] for p in pts])
    zi = None
    from scipy.signal import sosfilt_zi
    for i in range(0, len(x), blk):
        fc = float(np.interp(i / SR, ts, fs))
        sos = butter(2, min(fc, SR / 2 - 100), 'low', fs=SR, output='sos')
        if zi is None:
            zi = sosfilt_zi(sos) * 0
        y, zi = sosfilt(sos, x[i: i + blk], zi=zi)
        out[i: i + blk] = y
    return out

FILT = [(0, 450), (T_HOOK - 0.4, 1400), (T_HOOK, 16000), (T_DROP - 0.3, 16000), (T_DROP + 0.4, 1100),
        (T_BACK - 1.0, 2200), (T_BACK, 16000), (DUR + 3, 16000)]
mix = sweep_lp(drums * 0.9 + keys * 0.75 + bassb * 0.9, FILT) + pads * 0.9

# riser de ruido hacia el regreso final
n = int(2.2 * SR)
r = bp(rng.standard_normal(n), 2000, 6000) * np.linspace(0, 1, n) ** 2 * 0.15
add(mix, r, T_BACK - 2.2)

# final: se apaga con el último compás y una cola
fade_out = np.ones(N)
i0, i1 = int((DUR - 0.6) * SR), int((DUR + 1.8) * SR)
fade_out[i0:i1] = np.linspace(1, 0, i1 - i0)
fade_out[i1:] = 0
fade_in = np.minimum(1, np.arange(N) / (0.25 * SR))
mix = mix * fade_out * fade_in
mix = mix[: int((DUR + 1.8) * SR)]

# hueco en 2.5 kHz para la voz (resta de una banda ancha)
mix = mix - 0.55 * sosfiltfilt(butter(2, [1800, 3500], 'band', fs=SR, output='sos'), mix)

def write(name, x, lufs=None, stereo_width=0.0):
    x = np.asarray(x, np.float32)
    if stereo_width:
        d = int(0.012 * SR)
        right = np.concatenate([np.zeros(d, np.float32), x[:-d]])
        st = np.stack([x, x * (1 - stereo_width) + right * stereo_width], 1)
    else:
        st = np.stack([x, x], 1)
    st = st / (np.max(np.abs(st)) + 1e-9) * 0.5
    af = f'loudnorm=I={lufs}:TP=-6:LRA=20' if lufs else 'anull'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-',
                    '-af', af, '-ar', '44100', '-b:a', '192k', str(OUT / f'{name}.mp3')], input=st.tobytes(), check=True)

write('music', mix, lufs=-40, stereo_width=0.35)

# ---------------------------------------------------------------- efectos (niveles bajo la voz)
def peak(x, db):
    return x / (np.max(np.abs(x)) + 1e-9) * 10 ** (db / 20)

def sfx(name, x, db):
    x = peak(x, db).astype(np.float32)
    st = np.stack([x, x], 1)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-',
                    '-b:a', '192k', str(OUT / f'{name}.mp3')], input=st.tobytes(), check=True)

n = int(0.42 * SR); t = np.arange(n) / SR
w = rng.standard_normal(n)
sw = np.zeros(n)
for i in range(0, n, 512):  # barrido de pasabanda
    fc = 600 + 5000 * (i / n)
    seg = w[i: i + 512]
    sw[i: i + len(seg)] = bp(seg, fc * 0.7, fc * 1.3)
sfx('swish', sw * np.sin(np.pi * t / t[-1]) ** 2, -24)

n = int(0.3 * SR); t = np.arange(n) / SR
thump = np.sin(2 * np.pi * (70 + 60 * np.exp(-t * 40)) * t) * env_exp(n, 18) + lp(rng.standard_normal(n), 1500) * env_exp(n, 60) * 0.5
sfx('drop', thump, -22)

n = int(0.35 * SR); t = np.arange(n) / SR
st_ = np.sin(2 * np.pi * (90 + 80 * np.exp(-t * 50)) * t) * env_exp(n, 14) + bp(rng.standard_normal(n), 400, 3000) * env_exp(n, 45) * 0.8
sfx('stamp', st_, -15)

n = int(2.0 * SR); t = np.arange(n) / SR
rs = np.zeros(n); w = rng.standard_normal(n)
for i in range(0, n, 1024):
    fc = 400 + 7000 * (i / n) ** 2
    seg = w[i: i + 1024]
    rs[i: i + len(seg)] = bp(seg, fc * 0.8, fc * 1.25)
sfx('riser', rs * (t / t[-1]) ** 2.2, -20)

n = int(1.4 * SR); t = np.arange(n) / SR
boom = np.sin(2 * np.pi * (48 + 70 * np.exp(-t * 25)) * t) * env_exp(n, 3.5) + hp(rng.standard_normal(n), 4000) * env_exp(n, 4) * 0.35
sfx('hit', np.tanh(boom * 1.5), -16)

# rayón de vinilo: un tono con ruido que va y viene (velocidad senoidal)
n = int(0.45 * SR); t = np.arange(n) / SR
speed = np.sin(2 * np.pi * 4.4 * t) * np.exp(-t * 2)
ph = np.cumsum(np.abs(speed)) / SR
src = np.sin(2 * np.pi * 320 * ph) + 0.6 * bp(rng.standard_normal(n), 300, 3000)
sfx('scratch', src * np.abs(speed) ** 0.6 * np.minimum(1, t / 0.01), -21)

# aguja que cae: golpe sordo + crujido
n = int(0.9 * SR); t = np.arange(n) / SR
crackle = np.zeros(n)
idx = rng.choice(n, 140, replace=False)
crackle[idx] = rng.uniform(-1, 1, 140)
needle = lp(crackle, 5000) * 0.6 + np.sin(2 * np.pi * 60 * t) * env_exp(n, 30) * 0.8
sfx('needle', needle, -22)

# lápiz que palomea: dos trazos cortos de ruido rasposo
n = int(0.5 * SR); t = np.arange(n) / SR
pen = bp(rng.standard_normal(n), 2500, 8000) * (np.exp(-((t - 0.1) / 0.05) ** 2) + 0.8 * np.exp(-((t - 0.28) / 0.08) ** 2))
sfx('pencil', pen, -26)

print('ok', OUT)
