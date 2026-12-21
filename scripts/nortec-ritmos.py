"""Arma public/audio/nortec-track-ritmos.mp3: el mismo acordeón con un ritmo distinto en cada parte del video.

  python3 scripts/nortec-ritmos.py      (numpy, scipy, soundfile y ffmpeg)

Entradas:
  public/audio/nortec-track.mp3          track original (techno, 120 BPM, La menor | Mi en cada compás)
  public/audio/nortec-acordeon-solo.mp3  su acordeón aislado con HT-Demucs (pista «other», desde el segundo 31.9)
Todo lo demás (tuba, bajo sexto, güira, bombo, 303…) se sintetiza aquí. Rejilla: T(k) = 0.06 + 0.4998·k.
También escribe videos/nortec.beats.json con los golpes de cada ritmo, para que el collage lata con ellos.
"""
import json, pathlib, subprocess, tempfile
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, lfilter, fftconvolve

ROOT = pathlib.Path(__file__).resolve().parent.parent
AUD = ROOT / 'public/audio'
SR, P, T0 = 44100, 0.4998, 0.06
T = lambda k: T0 + P * k
n = lambda s: int(round(s * SR))
rng = np.random.default_rng(7)

def load(f):
    with tempfile.NamedTemporaryFile(suffix='.wav') as t:
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', str(f), '-ar', str(SR), '-ac', '2', t.name], check=True)
        return sf.read(t.name)[0]

track, solo = load(AUD / 'nortec-track.mp3'), load(AUD / 'nortec-acordeon-solo.mp3')
LEN = len(track)

# ── Herramientas
def filt(x, kind, f, order=2):
    return sosfilt(butter(order, np.array(f) / (SR / 2), kind, output='sos'), x, axis=0)
def env(d, a=0.002, tau=0.1):
    t = np.arange(n(d)) / SR
    return np.minimum(1, t / a) * np.exp(-t / tau) * np.minimum(1, (d - t) / 0.005)
def noise(d): return rng.standard_normal(n(d))
def norm(x): return x / (np.abs(x).max() + 1e-9)
def cut(x, f=0.004):
    x = x.copy(); k = min(n(f), len(x) // 2); r = np.linspace(0, 1, k)[:, None]; x[:k] *= r; x[-k:] *= r[::-1]; return x
hz = lambda m: 440 * 2 ** ((m - 69) / 12)

class Bus:
    def __init__(s): s.b = np.zeros((LEN + SR * 3, 2))
    def add(s, x, t, g=1.0, pan=0.0):
        if x.ndim == 1: x = np.stack([x * np.sqrt((1 - pan) / 2), x * np.sqrt((1 + pan) / 2)], 1) * np.sqrt(2) * 0.707
        i = n(t); s.b[i:i + len(x)] += x * g

# ── Percusión sintetizada
def kick(f1=48, punch=1.0, d=0.34):
    t = np.arange(n(d)) / SR
    ph = 2 * np.pi * np.cumsum(f1 + 170 * punch * np.exp(-t / 0.018)) / SR
    return norm(np.tanh(1.8 * np.sin(ph) * env(d, 0.001, 0.13)) + 0.25 * filt(noise(d), 'high', 3000) * env(d, 0.0005, 0.004))
def tom(f, d=0.22):
    t = np.arange(n(d)) / SR
    return norm(np.sin(2 * np.pi * np.cumsum(f * (1 + 0.45 * np.exp(-t / 0.02))) / SR) * env(d, 0.001, 0.07) + 0.12 * filt(noise(d), 'band', [800, 5000]) * env(d, 0.0005, 0.012))
def hat(d=0.05, tau=0.014): return norm(filt(noise(d), 'high', 7500, 4) * env(d, 0.0005, tau))
def clap():
    x = np.zeros(n(0.24)); b = filt(noise(0.24), 'band', [900, 5500])
    for o in (0, 0.010, 0.021): x[n(o):] += (b * env(0.24, 0.0005, 0.007))[:len(x) - n(o)]
    x[n(0.028):] += 0.6 * (b * env(0.24, 0.001, 0.06))[:len(x) - n(0.028)]
    return norm(x)
def snare():
    t = np.arange(n(0.22)) / SR
    return norm(0.6 * np.sin(2 * np.pi * 190 * t) * env(0.22, 0.001, 0.05) + filt(noise(0.22), 'band', [1200, 9000]) * env(0.22, 0.0005, 0.06) * 0.5)
def guira(d, tau):                              # raspado: ruido agudo con dientes a ~95 Hz
    t = np.arange(n(d)) / SR
    return norm(filt(noise(d), 'band', [3500, 10000]) * (0.35 + 0.65 * (np.sin(2 * np.pi * 95 * t) > 0)) * env(d, 0.012 if d > .1 else .002, tau))
def cowbell():
    t = np.arange(n(0.12)) / SR
    return norm(filt(np.sign(np.sin(2*np.pi*562*t)) + np.sign(np.sin(2*np.pi*845*t)), 'band', [500, 4000]) * env(0.12, 0.0005, 0.03))
def crash(d=1.6): return norm(filt(noise(d), 'high', 4500) * env(d, 0.001, 0.4))
def riser(d): 
    x = filt(noise(d), 'band', [1500, 9000]); return norm(x) * np.linspace(0, 1, len(x)) ** 2.5

# ── Tonos (La menor | Mi)
def tuba(m, d=0.26):
    t = np.arange(n(d)) / SR; f = hz(m) * (1 - 0.03 * np.exp(-t / 0.012))
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = sum(a * np.sin(k * ph) for k, a in enumerate([1, .75, .5, .3, .18, .1, .05], 1))
    e = np.minimum(1, t / 0.014) * np.minimum(1, (d - t) / 0.05) * (0.7 + 0.3 * np.exp(-t / 0.06))
    return norm(np.tanh(1.2 * x * e))
def cuerda(m, d=0.3, damp=0.985):               # Karplus-Strong: bajo sexto
    N = int(SR / hz(m)); x = np.zeros(n(d)); b = filt(noise(N / SR + .01), 'low', 5000)[:N]; x[:N] = b
    a = np.zeros(N + 2); a[0] = 1; a[N] = -damp / 2; a[N + 1] = -damp / 2
    return norm(lfilter([1], a, x)) * np.minimum(1, (d - np.arange(n(d)) / SR) / 0.04)
def rasgueo(ms, d=0.16):
    x = np.zeros(n(d + 0.03))
    for i, m in enumerate(ms): s = cuerda(m, d); x[n(i * 0.006):][:len(s)] += s
    return norm(filt(x, 'high', 180))
def acid(m, cutoff, d=0.115, acc=1.0):
    t = np.arange(n(d)) / SR; saw = 2 * ((hz(m) * t) % 1) - 1; out = np.zeros_like(saw)
    c = cutoff * (0.35 + acc * np.exp(-t / 0.045)); lo = bp = 0.0   # filtro resonante que se cierra en cada nota
    for i, s in enumerate(saw):
        f = 2 * np.sin(np.pi * min(c[i], 6000) / SR); lo += f * bp; hi = s - lo - 0.22 * bp; bp += f * hi; out[i] = lo
    return norm(np.tanh(1.5 * out)) * np.minimum(1, t / 0.002) * np.minimum(1, (d - t) / 0.012)
def sub(m, d):
    t = np.arange(n(d)) / SR; x = np.sin(2*np.pi*hz(m)*t) + .35*np.sin(4*np.pi*hz(m)*t) + .15*np.sin(6*np.pi*hz(m)*t)
    return np.tanh(1.3 * x) * np.minimum(1, t / 0.006) * np.minimum(1, (d - t) / 0.03)

AM, E7 = [57, 60, 64, 69], [56, 59, 64, 68]
chord = lambda beat: AM if beat % 4 < 2 else E7

def acc(src, beats):
    """Trozo del acordeón solo que empieza en el tiempo `src` (64–88) del track."""
    a = n(T(src) - 31.9); return solo[a:a + n(P * beats)]

K, S, H, BA, AC, FX = (Bus() for _ in range(6))
kicks, soft = [], []
def k_(b, g=1.0, s=None, vis=True):
    K.add(s if s is not None else KICK, T(b), g)
    if vis: kicks.append(round(T(b), 3))
KICK, KS, HC, HO, CL, SN = kick(), kick(52, .7, .24), hat(), hat(.16, .055), clap(), snare()
GL, GS, CB = guira(.17, .09), guira(.055, .02), cowbell()
st = P / 4                                      # semicorchea

# 1 ── 0–11 y 80–final: el techno original (kicks solo para la imagen)
ORIG = [(0, 12, 64), (80, None, 80)]
for a, b, _ in ORIG: kicks += [round(T(k), 3) for k in range(a, b or 89)]

# 2 ── 12–27 norteño: tuba en el tiempo, bajo sexto y platillo a contratiempo
for b in range(12, 28):
    r = b % 4; root = [45, 40, 40, 47][r]       # La–Mi | Mi–Si
    if b == 27:                                 # remate: todos juntos y silencio
        BA.add(tuba(40, .3), T(b), .9); S.add(rasgueo(E7, .3), T(b), .5, .3); k_(b, .7, KS); continue
    BA.add(tuba(root), T(b), .85); k_(b, .5, KS)
    S.add(rasgueo(chord(b)), T(b + .5), .55, .35); H.add(HC, T(b + .5), .3, -.3)
    S.add(tom(210, .1), T(b + .5), .12, -.2)
    if r == 3: S.add(rasgueo(chord(b), .09), T(b + .75), .35, .35)
    if r % 2: H.add(HC, T(b + .25), .13, -.3); H.add(HC, T(b + .75), .16, -.3)
AC.add(cut(acc(68, 16)), T(12), 1.0)

# 3 ── 28–31 corte: el acordeón solo, picado cada vez más fino
def picar(b, src, dur, reps, g=1.0):
    for i in range(reps): AC.add(cut(acc(src, dur * .82)), T(b + i * dur), g)
picar(28, 64, .5, 2); picar(29, 64.5, .5, 2); picar(30, 66, .25, 4); picar(31, 66, .125, 6)
soft += [round(T(28 + i / 2), 3) for i in range(8)]
FX.add(riser(P * 3.7), T(28), .22)
for i in range(4): H.add(HC, T(30 + i / 4), .2)

# 4 ── 32–43 techno ácido: bombo a cuatro, 303 y acordeón en compuerta de semicorcheas
FX.add(crash(), T(32), .3)
GATE = [1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 1]
SEQ = [0, 0, 12, 0, 0, 7, 0, 12, 0, 0, 12, 0, 10, 0, 12, 7]
for b in range(32, 44):
    k_(b); H.add(HO, T(b + .5), .32, .1)
    if b % 2: S.add(CL, T(b), .5)
    for s in range(4):
        i = (b % 4) * 4 + s; H.add(HC, T(b + s / 4), .16 if s % 2 else .1, -.25)
        root = 33 if b % 4 < 2 else 28; q = (b - 32 + s / 4) / 12
        if not (s == 0): BA.add(acid(root + 12 + (SEQ[i] if SEQ[i] != 10 else 7), 500 + 2100 * q, acc=1.3 if SEQ[i] == 12 else .8), T(b + s / 4), .42)
        if GATE[i]: AC.add(cut(acc(72 + (b - 32) + s / 4, .23)), T(b + s / 4), 1.05)
for i in range(4): S.add(SN, T(43 + i / 4), .15 + .08 * i)

# 5 ── 44–59 cumbia electrónica: güira, bajo de cumbia, cencerro y congas
FX.add(crash(), T(44), .22)
for b in range(44, 60):
    r = b % 4; c = chord(b)
    H.add(GL, T(b), .34, .25); H.add(GS, T(b + .5), .30, .25); H.add(GS, T(b + .75), .24, .25)
    H.add(CB, T(b), .13, -.35)
    if r % 2 == 0: k_(b, .95); BA.add(sub(45 if r == 0 else 40, P * .85), T(b), .8)
    else:
        S.add(SN, T(b), .22); soft.append(round(T(b), 3))
        lo = (40, 45) if r == 1 else (47, 44)
        BA.add(sub(lo[0], P * .42), T(b), .7); BA.add(sub(lo[1], P * .42), T(b + .5), .7)
        S.add(tom(230), T(b + .5), .34, -.3); S.add(tom(175), T(b + .75), .38, -.3)
    S.add(rasgueo(c, .08), T(b + .5), .16, .4)
AC.add(cut(acc(68, 16)), T(44), 1.0)

# 6 ── 60–67 breakbeat: batería rota, bajo largo y el acordeón con eco
FX.add(crash(), T(60), .25)
for bar in (60, 64):
    for s, g in ((0, 1), (10, .9)) + (((3, .7), (7, .55)) if bar == 64 else ((6, .55),)): k_(bar + s / 4, g)
    for s, g in ((4, .6), (7, .13), (9, .16), (12, .6), (15, .18)): S.add(SN, T(bar + s / 4), g)
    for s in range(0, 16, 2): H.add(HC if s % 8 != 6 else HO, T(bar + s / 4), .24 if s % 4 else .17, .2)
    for s, m, d in ((0, 45, 1.4), (6, 45, .9), (10, 40, 1.4), (14, 47, .4)): BA.add(sub(m, P * d * .9), T(bar + s / 4), .8)
x = acc(76, 8); AC.add(cut(x), T(60), .95)
e = filt(x, 'band', [700, 4000])
for i, g in ((1, .3), (2, .16)): AC.add(cut(e[:, ::-1] if i % 2 else e)[:n(P * (8 - .75 * i))], T(60 + .75 * i), g)

# 7 ── 68–79 tribal: bombo a cuatro con tambores en tresillo; el acordeón contesta en tresillo
FX.add(crash(), T(68), .3)
for b in range(68, 80):
    k_(b); H.add(HO, T(b + .5), .24, .1)
    for i in range(3): H.add(GS, T(b + i / 3), .20 if i else .12, .3)
    if b % 2: S.add(CL, T(b), .34)
    BA.add(sub(45 if b % 4 < 2 else 40, P * .3), T(b + 1/3), .7); BA.add(sub(45 if b % 4 < 2 else 40, P * .3), T(b + 2/3), .75)
for b in range(68, 80, 2):                      # 3 contra 2 y su remate
    for i, f in enumerate((150, 200, 270)): S.add(tom(f), T(b + i * 2 / 3), .36, (-.4, .0, .4)[i])
    for i, f in enumerate((270, 200)): S.add(tom(f, .14), T(b + 1 + (i + 1) / 3), .19, .3)
for bar, src in ((68, 64), (72, 72), (76, 80)):
    if bar != 72: AC.add(cut(acc(src, 4)), T(bar), 1.0)
    else:
        for h in (0, 2):
            for i in range(3): AC.add(cut(acc(src + h, .5)), T(bar + h + i * 2 / 3), 1.1)
for i in range(6): S.add(tom(140 + 28 * i, .12), T(79 + i / 6), .3, -.5 + .2 * i)

# ── Mezcla: el bombo hace sitio (sidechain) y cada parte se iguala al volumen del track original
duck = np.ones(LEN + SR * 3)
for t in kicks:
    b = (t - T0) / P
    if b < 11.5 or b > 79.5: continue
    i, d = n(t), n(.2); depth = .25 if b < 28 else .5
    duck[i:i + d] = np.minimum(duck[i:i + d], 1 - depth * (1 - np.linspace(0, 1, d) ** .7))
duck = duck[:, None]
room = np.stack([noise(.35), noise(.35)], 1) * np.exp(-np.arange(n(.35)) / SR / .08)[:, None]; room /= np.sqrt((room ** 2).sum())
def wet(x, g): return x + g * filt(fftconvolve(x, room, axes=0)[:len(x)], 'high', 300)
acc_ref = np.sqrt((solo[n(.2):n(12)] ** 2).mean())
PARTS = {'acordeon': wet(AC.b, .12) * duck * (.095 / acc_ref), 'bajo': BA.b * duck * .31, 'bombo': K.b * .70,
         'perc': wet(S.b, .22) * 1.05, 'platillos': H.b * 1.15, 'fx': FX.b * .3}
mix = sum(PARTS.values())

def kw(x):                                      # ponderación K aproximada (como LUFS)
    return filt(x + .58 * filt(x, 'high', 1500), 'high', 60)
def loud(x): return -0.691 + 10 * np.log10((kw(x) ** 2).mean(0).sum() + 1e-12)
REF = loud(track[n(T(64)):n(T(80))])
out = np.zeros_like(track)
SECT = [('norteño', 12, 28, -1.0), ('corte', 28, 32, -4.0), ('ácido', 32, 44, 0), ('cumbia', 44, 60, -.5), ('breakbeat', 60, 68, -.3), ('tribal', 68, 80, 0)]
for name, a, b, off in SECT:
    i, j = n(T(a)), n(T(b)); g = 10 ** ((REF + off - loud(mix[i:j])) / 20)
    seg = np.tanh(mix[i:j] * g * .9) / .9       # satura apenas los picos
    print(f'{name:10s} {T(a):5.2f}–{T(b):5.2f} s  ganancia {20*np.log10(g):+.1f} dB  pico {np.abs(mix[i:j]*g).max():.2f}',
          ' '.join(f'{k}:{loud(v[i:j])-loud(mix[i:j]):+.0f}' for k, v in PARTS.items()))
    out[i:j] += cut(seg, .003)
out[:n(T(12))] += cut(track[n(T(64)) - n(T0):][:n(T(12))], .003)
out[n(T(80)):] += cut(track[n(T(80)):], .003)
out *= min(1, .97 / np.abs(out).max())
with tempfile.NamedTemporaryFile(suffix='.wav') as t:
    sf.write(t.name, out, SR); subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', t.name, '-c:a', 'libmp3lame', '-b:a', '192k', str(AUD / 'nortec-track-ritmos.mp3')], check=True)
json.dump({'kicks': sorted(set(kicks)), 'soft': sorted(set(soft))}, open(ROOT / 'videos/nortec.beats.json', 'w'))
print('pico', round(float(np.abs(out).max()), 2), 'golpes', len(set(kicks)), 'suaves', len(set(soft)))
