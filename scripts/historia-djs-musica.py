"""Fondo de techno para «Inventos que crearon al DJ», hecho en código (original, sin samples ni derechos de terceros).

  python3 scripts/historia-djs-musica.py

Escribe public/audio/historia-djs-musica.mp3: techno a 128 BPM en La menor, con la forma de la historia:
  0 s       el bombo ya suena en el cuadro 0 (sin intro muda), filtrado; abre en «Así empezó»
  13.5 s    entra la línea ácida (Francis Grasso empata el ritmo)
  38.8 s    break: sin bombo y con el filtro cerrado mientras el vinilo se vuelve código; sube un riser
  42.6 s    «Hoy…»: vuelve todo (el DJ es el nombre grande del cartel) y sigue hasta el cierre
Nivelada a ≈ −36 LUFS (≈ 8.5 dB bajo la voz) y con hueco en 1.8–3.5 kHz para que la voz se entienda.
"""
import pathlib, subprocess
import numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt, sosfilt_zi

SR = 44100
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'public/audio/historia-djs-musica.mp3'
rng = np.random.default_rng(1973)

DUR = 49.25
BPM = 128
BEAT = 60 / BPM
BAR = 4 * BEAT

# momentos del video (segundos)
T_OPEN = 2.27     # «Así empezó»: abre el filtro y entra el clap
T_ACID = 13.46    # Francis Grasso: línea ácida
T_BREAK = 38.75   # 2001: break
T_DROP = 42.62    # «Hoy…»: vuelve todo


def env_exp(n, k):
    return np.exp(-np.arange(n) / SR * k)


def lp(x, f, order=2):
    return sosfilt(butter(order, f, 'low', fs=SR, output='sos'), x)


def hp(x, f, order=2):
    return sosfilt(butter(order, f, 'high', fs=SR, output='sos'), x)


def bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], 'band', fs=SR, output='sos'), x)


def add(buf, x, t, gain=1.0):
    i = int(round(t * SR))
    if i >= len(buf) or i < 0:
        return
    x = x[: len(buf) - i]
    buf[i: i + len(x)] += x * gain


def mtof(m):
    return 440 * 2 ** ((m - 69) / 12)


# ---------------------------------------------------------------- instrumentos

def kick():
    n = int(0.38 * SR)
    t = np.arange(n) / SR
    f = 44 + 95 * np.exp(-t * 38)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(n, 8)
    click = hp(rng.standard_normal(n), 2500) * env_exp(n, 260) * 0.3
    return np.tanh((body + click) * 2.2) * 0.95


def rumble(n_beats):
    """Retumbo grave tipo techno: cola del bombo pasada por reverb corta y filtrada, en el contratiempo."""
    n = int(n_beats * BEAT * SR)
    t = np.arange(n) / SR
    x = np.sin(2 * np.pi * mtof(33) * t) * (0.6 + 0.4 * np.sin(2 * np.pi * t / BEAT * 2))
    x += 0.4 * lp(rng.standard_normal(n), 120)
    e = np.minimum(1, t / 0.02) * np.exp(-t * 3)
    return lp(np.tanh(x * e * 1.4), 160) * 0.45


def hat(open_=False):
    n = int((0.16 if open_ else 0.035) * SR)
    x = hp(rng.standard_normal(n), 8000, 4)
    return x * env_exp(n, 20 if open_ else 110) * (0.2 if open_ else 0.12)


def clap():
    n = int(0.22 * SR)
    x = bp(rng.standard_normal(n), 1000, 3000)
    e = np.zeros(n)
    for d in (0, 0.01, 0.021):
        i = int(d * SR)
        e[i:] += env_exp(n - i, 45 if d < 0.02 else 16)
    return x * e * 0.28


def ride():
    n = int(0.3 * SR)
    t = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * f * t) for f in (3150, 4620, 5830, 7410)) / 4 + hp(rng.standard_normal(n), 6000) * 0.4
    return x * env_exp(n, 12) * 0.06


def stab(notes, dur=0.22):
    """Acorde corto y oscuro (Am), sierras desafinadas y filtradas."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = np.zeros(n)
    for m in notes:
        for det in (-0.08, 0.08):
            x += 2 * ((mtof(m) * (1 + det / 100) * t) % 1.0) - 1
    x = lp(x / (2 * len(notes)), 1600)
    return x * np.minimum(1, t / 0.004) * np.exp(-t * 14) * 0.5


def acid(note, dur, cutoff, accent):
    """Línea ácida: sierra con filtro resonante que se cierra rápido (estilo caja de ritmos clásica, sin copiar ninguna)."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    saw = 2 * ((mtof(note) * t) % 1.0) - 1
    # resonante: pasabanda estrecho que baja + pasabajos
    fc = cutoff * (0.35 + 0.65 * np.exp(-t * (14 if accent else 22)))
    out = np.zeros(n)
    blk = 256
    zi = None
    for i in range(0, n, blk):
        f = float(np.clip(fc[i], 120, 8000))
        sos = butter(2, [f * 0.8, f * 1.25], 'band', fs=SR, output='sos')
        if zi is None:
            zi = sosfilt_zi(sos) * 0
        y, zi = sosfilt(sos, saw[i: i + blk], zi=zi)
        out[i: i + blk] = y
    x = 0.55 * lp(saw, 900) + 1.6 * out
    e = np.minimum(1, t / 0.003) * np.minimum(1, (dur - t) / 0.01) * (1.0 if accent else 0.7)
    return np.tanh(x * e * 1.6) * 0.22


def pad(notes, dur):
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = np.zeros(n)
    for m in notes:
        for det in (-0.15, 0.0, 0.15):
            x += np.sin(2 * np.pi * mtof(m) * (1 + det / 100) * t + rng.uniform(0, 6))
    e = np.minimum(1, t / 1.2) * np.minimum(1, (dur - t) / 0.8)
    return lp(x / (len(notes) * 3), 1200) * e * 0.4


# ---------------------------------------------------------------- arreglo
N = int((DUR + 1.0) * SR)
drums, low, synth, acidb, pads = (np.zeros(N) for _ in range(5))
K, C, HC, HO, RD = kick(), clap(), hat(), hat(True), ride()
AM = [57, 60, 64]
# línea ácida de 16 pasos: (nota, acento) o None
SEQ = [(45, 1), (45, 0), (57, 0), None, (45, 0), (48, 1), (45, 0), (52, 0),
       (45, 1), None, (57, 0), (45, 0), (55, 1), (45, 0), (43, 0), (45, 0)]

for b in range(int(DUR / BAR) + 2):
    t0 = b * BAR
    for k in range(4):
        tb = t0 + k * BEAT
        brk = T_BREAK <= tb < T_DROP - 0.05
        if not brk:
            add(drums, K, tb)
            add(low, rumble(0.5), tb + BEAT / 2)
        if tb >= T_OPEN - 0.05 and not brk:
            if k in (1, 3):
                add(drums, C, tb)
            add(drums, HO, tb + BEAT / 2)
            add(drums, RD, tb + BEAT / 2, 0.8)
        for s in range(4):
            add(drums, HC, tb + s * BEAT / 4, (0.5 if s % 2 == 0 else 0.9) * (0.6 if brk else 1.0))
    # stab en el «y» del 2 y del 4
    for off in (1.5, 3.75):
        if not (T_BREAK <= t0 + off * BEAT < T_DROP - 0.05):
            add(synth, stab(AM), t0 + off * BEAT)
    # ácido desde Grasso, con el filtro que se abre poco a poco
    for s, st in enumerate(SEQ):
        ts = t0 + s * BEAT / 4
        if st and ts >= T_ACID - 0.02 and not (T_BREAK <= ts < T_DROP - 0.05):
            open_ = min(1.0, (ts - T_ACID) / 20)
            add(acidb, acid(st[0], BEAT / 4 * 0.95, 700 + 2600 * open_, st[1]), ts)

# colchón oscuro solo en el break
add(pads, pad([45, 52, 57, 60], T_DROP - T_BREAK + 0.6), T_BREAK)


def sweep_lp(x, pts):
    """Pasabajos que se mueve por tramos: pts = [(t, fc), …]."""
    out = np.zeros_like(x)
    blk = int(0.03 * SR)
    ts = np.array([p[0] for p in pts]); fs = np.array([p[1] for p in pts])
    zi = None
    for i in range(0, len(x), blk):
        fc = float(np.interp(i / SR, ts, fs))
        sos = butter(2, min(fc, SR / 2 - 100), 'low', fs=SR, output='sos')
        if zi is None:
            zi = sosfilt_zi(sos) * 0
        y, zi = sosfilt(sos, x[i: i + blk], zi=zi)
        out[i: i + blk] = y
    return out


FILT = [(0, 900), (T_OPEN - 0.3, 1500), (T_OPEN, 16000), (T_BREAK - 0.2, 16000), (T_BREAK + 0.3, 700),
        (T_DROP - 0.2, 3000), (T_DROP, 16000), (DUR + 1, 16000)]
mix = sweep_lp(drums + synth * 0.8 + acidb * 0.9, FILT) + low * 1.1 + pads * 2.4

# riser de ruido hacia «Hoy…»
n = int(2.6 * SR)
w = rng.standard_normal(n)
rs = np.zeros(n)
for i in range(0, n, 1024):
    fc = 500 + 6500 * (i / n) ** 2
    seg = w[i: i + 1024]
    rs[i: i + len(seg)] = bp(seg, fc * 0.8, fc * 1.25)
add(mix, rs * np.linspace(0, 1, n) ** 2.2 * 0.5, T_DROP - 2.6)

# entra ya sonando (micro fundido de 10 ms) y sale con un fundido corto en el último cuarto de segundo
fade = np.ones(N)
fade[: int(0.01 * SR)] = np.linspace(0, 1, int(0.01 * SR))
i0, i1 = int((DUR - 0.3) * SR), int(DUR * SR)
fade[i0:i1] = np.linspace(1, 0, i1 - i0)
fade[i1:] = 0
mix = (mix * fade)[: int(DUR * SR)]

# hueco para la voz
mix = mix - 0.6 * sosfiltfilt(butter(2, [1800, 3500], 'band', fs=SR, output='sos'), mix)

d = int(0.011 * SR)
right = np.concatenate([np.zeros(d), mix[:-d]])
st = np.stack([mix, mix * 0.7 + right * 0.3], 1).astype(np.float32)
st = st / (np.max(np.abs(st)) + 1e-9) * 0.5
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-',
                '-af', 'loudnorm=I=-36:TP=-6:LRA=20', '-ar', '44100', '-b:a', '192k', str(OUT)], input=st.tobytes(), check=True)
print('ok', OUT.relative_to(ROOT))
