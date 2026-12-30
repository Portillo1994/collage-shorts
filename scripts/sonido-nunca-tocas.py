"""Música y efectos de «Nunca tocas nada», sintetizados en código (sin samples ni licencias).
  python3 scripts/sonido-nunca-tocas.py
Música: 15 compases que duran lo mismo que el video (el tempo sale de la voz, ≈ 81 bpm); el compás 7 cae en
«Aquí, los de tu dedo…» y el 13 en el regreso.
La voz va a ≈ −27 LUFS antes del máster: la cama queda ~16 dB abajo."""
import json, pathlib, subprocess
import numpy as np
ROOT = pathlib.Path(__file__).resolve().parent.parent
SR = 44100
rng = np.random.default_rng(3)
sfx = ROOT / 'public/sfx/nunca-tocas'; sfx.mkdir(parents=True, exist_ok=True)

def save(path, x, peak=None, lufs=None):
    x = np.atleast_2d(x); x = x if x.shape[0] == 2 else np.vstack([x[0], x[0]])
    if peak is not None: x = x / (np.abs(x).max() + 1e-9) * 10 ** (peak / 20)
    af = []
    if lufs is not None:
        x = x / (np.abs(x).max() + 1e-9) * 0.5
        r = subprocess.run(['ffmpeg', '-hide_banner', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'ebur128', '-f', 'null', '-'], input=x.T.astype('f4').tobytes(), capture_output=True).stderr.decode()
        x = x * 10 ** ((lufs - float(r.rsplit('I:', 1)[1].split('LUFS')[0])) / 20)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-b:a', '192k', str(path)], input=x.T.astype('f4').tobytes(), check=True)

def band(x, lo, hi):
    F = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(F / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4), len(x))
def sweep(dur, f0, f1, env, q=0.5):
    """ruido con filtro que se desplaza (por bloques con traslape)"""
    n = int(dur * SR); x = rng.standard_normal(n + 4096); out = np.zeros(n + 4096); w = np.hanning(2048)
    f = np.fft.rfftfreq(2048, 1 / SR)
    for i in range(0, n, 512):
        c = f0 * (f1 / f0) ** (i / n)
        out[i:i + 2048] += np.fft.irfft(np.fft.rfft(x[i:i + 2048] * w) * np.exp(-0.5 * (np.log(np.maximum(f, 1) / c) / q) ** 2), 2048) * w
    return out[:n] * env(np.linspace(0, 1, n))
T = lambda d: np.arange(int(d * SR)) / SR
def verb(x, dur=2.4, mix=0.3, hi=4200):
    t = T(dur); L = []
    for _ in range(2):
        ir = band(rng.standard_normal(len(t)) * np.exp(-t * 6.9 / dur), 180, hi); ir /= np.sqrt((ir ** 2).sum())
        n = len(x) + len(ir); L.append(np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(ir, n), n)[:len(x)])
    return np.vstack([x * (1 - mix) + l * mix for l in L])

# ------------------------------------------------ música
FIN = json.load(open(ROOT / 'videos/nunca-tocas.json'))['scenes'][0]['duration']
BAR = FIN / 15; BEAT = BAR / 4; N = int(15 * BAR * SR) + SR
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
dry, pad = np.zeros(N), np.zeros(N)
def put(buf, at, s):
    i = int(at * SR); s = s[:max(0, len(buf) - i)]; buf[i:i + len(s)] += s
def felt(m, v=1.0, d=2.2):
    """piano con fieltro: parciales que se apagan a distinto ritmo + golpecito del macillo"""
    t = T(d); f = hz(m); s = sum(a * np.sin(2 * np.pi * f * k * (1 + 0.0004 * k * k) * t + k) * np.exp(-t * (1.6 + 1.5 * k)) for k, a in ((1, 1), (2, .42), (3, .16), (4, .07)))
    return v * (s * np.minimum(1, t / 0.006) + 0.05 * band(rng.standard_normal(len(t)), 300, 1600) * np.exp(-t * 90))
def vidrio(m, v=1.0):
    t = T(3.2); f = hz(m); return v * np.sin(2 * np.pi * f * t + 1.4 * np.exp(-t * 3) * np.sin(2 * np.pi * f * 3.01 * t)) * np.exp(-t * 1.7) * np.minimum(1, t / 0.004)
def colchon(ms, d, v):
    t = T(d + 1.2); env = np.minimum(1, t / 0.9) * np.clip((d + 1.2 - t) / 1.2, 0, 1); s = np.zeros(len(t))
    for m in ms:
        for det in (-.06, .05): s += np.sin(2 * np.pi * hz(m + det) * t + rng.random() * 6) + .25 * np.sin(4 * np.pi * hz(m + det) * t)
    return v * s * env / len(ms)
A = [(45, (57, 60, 64, 71)), (41, (57, 60, 64, 69)), (48, (55, 60, 64, 67)), (43, (55, 59, 62, 69)), (45, (57, 60, 64, 71)), (41, (57, 60, 65, 69))]
B = [(38, (57, 62, 65, 76)), (34, (58, 62, 65, 74)), (38, (57, 62, 65, 77)), (34, (58, 62, 65, 74)), (31, (58, 62, 67, 74)), (33, (57, 62, 64, 73))]
E = [(41, (57, 60, 64, 72)), (43, (59, 62, 67, 74)), (45, (57, 60, 64, 71))]
for b, (bass, ch) in enumerate(A + B + E):
    t0 = b * BAR; atom = 6 <= b < 12
    put(pad, t0, colchon((bass + 12, *ch[:3]), BAR, .34 if atom else .2))
    put(dry, t0, felt(bass, .75, 3)); 
    if not atom:
        patt = [0, 2, 1, 3, 2, 1, 3, 2]
        for k, p in enumerate(patt):
            if b == 14 and k > 4: break
            put(dry, t0 + k * BEAT / 2 + rng.normal(0, .006), felt(ch[p] + (12 if k in (3, 6) else 0), .42 + .14 * (k % 4 == 0) + rng.random() * .06))
    else:
        for k, p in ((0, 3), (3, 1), (5, 2)): put(pad, t0 + k * BEAT / 2, vidrio(ch[p] + 12, .13))
        for k in range(4):  # latido grave y suave
            t = T(.4); put(dry, t0 + k * BEAT, .42 * np.sin(2 * np.pi * (48 * t + 5 * (1 - np.exp(-t * 30)))) * np.exp(-t * 11))
mus = verb(dry, 2.2, .28) + verb(pad, 3.4, .5)
n = mus.shape[1]; t = np.arange(n) / SR
mus *= np.minimum(1, t / .05 + .3) * np.clip((15 * BAR + .1 - t) / .7, 0, 1)
mus = np.vstack([c - .45 * band(c, 1500, 3800) for c in mus])[:, :int((FIN + .05) * SR)]
save(ROOT / 'public/audio/nunca-tocas-musica.mp3', mus, lufs=-42.5)

# ------------------------------------------------ efectos
bell = lambda c, w: (lambda u: np.exp(-0.5 * ((u - c) / w) ** 2))
save(sfx / 'zoom.mp3', verb(sweep(1.0, 260, 2600, bell(.55, .19), .55), .8, .25), peak=-23)
save(sfx / 'regreso.mp3', verb(sweep(1.5, 2800, 180, bell(.5, .2), .6), 1.0, .3), peak=-21)
save(sfx / 'soplo.mp3', sweep(.9, 900, 1500, bell(.4, .2), .8), peak=-27)
def lapiz():
    x = np.zeros(int(.95 * SR)); at = .02
    while at < .82:
        d = rng.uniform(.05, .11); s = band(rng.standard_normal(int(d * SR)), 1700, 6500); k = np.sin(np.linspace(0, np.pi, len(s))) ** .7
        i = int(at * SR); x[i:i + len(s)] += (s * k * rng.uniform(.5, 1))[:len(x) - i]; at += d + rng.uniform(.004, .03)
    return x
save(sfx / 'lapiz.mp3', lapiz(), peak=-29)
def papel():
    t = T(.5); x = band(rng.standard_normal(len(t)), 500, 5200) * np.exp(-t * 9) * np.minimum(1, t / .015)
    return x * (.35 + .65 * np.repeat(rng.random(len(t) // 400 + 1), 400)[:len(t)])
save(sfx / 'papel.mp3', verb(papel(), .5, .15), peak=-22)
t = T(.6)
save(sfx / 'golpe.mp3', verb(np.sin(2 * np.pi * (72 * t + 3.2 * (1 - np.exp(-t * 28)))) * np.exp(-t * 11) + .12 * band(rng.standard_normal(len(t)), 300, 2500) * np.exp(-t * 60), .7, .18), peak=-15)
save(sfx / 'toque.mp3', verb(np.sin(2 * np.pi * 180 * t) * np.exp(-t * 34) + .2 * band(rng.standard_normal(len(t)), 600, 3000) * np.exp(-t * 80), .5, .2), peak=-20)
t = T(.9)
save(sfx / 'rebote.mp3', verb(np.sin(2 * np.pi * (95 * t + 1.7 * np.sin(2 * np.pi * 7.5 * t) * np.exp(-t * 5))) * np.exp(-t * 5.5) + .25 * sweep(.9, 400, 1800, bell(.12, .09)), .9, .25), peak=-16)
x = np.zeros(int(1.4 * SR))
for k, m in enumerate((62, 65, 69, 74)): put(x, k * .11, felt(m, .6, 1.0))
save(sfx / 'sube.mp3', verb(x, 1.4, .35), peak=-23)
x = np.zeros(int(1.8 * SR))
for k in range(7): put(x, .05 + k * .15, vidrio(81 + (k % 2) * 5, .5 * .85 ** k)[:int(.35 * SR)] * np.linspace(1, 0, int(.35 * SR)))
save(sfx / 'nervio.mp3', verb(x, 1.2, .35), peak=-25)
print('listo')
