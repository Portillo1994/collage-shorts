"""Pista de «La regla de los 128»: una pista de tech house de ElevenLabs Music v2.5 (128 BPM, en Higgsfield,
job 0ac058c8-5893-44b9-8e1a-b023548c6f21) reacomodada y acelerada sobre el mapa de tempo del video.

1. Se cortan compases enteros de la fuente (rejilla medida: 127.99 BPM, beat 0 en 0.036 s):
   intro sin bombo (compases 12–15) → entra el bombo (16–17) → groove (24–29) → subida (30–31) → drop (32–35).
2. Mientras la persona está «en su cabeza» (beats 0–16) un filtro pasa-bajos apaga el sonido y se va abriendo;
   se abre del todo cuando entra el bombo (la cámara entra al oído).
3. Rubber Band (R3) estira beat por beat al tempo del video (118 → 120 → 124 → 128) sin cambiar el tono.
4. Master a −14 LUFS con pico real < −1 dB, en WAV (MP3 agregaría silencio al inicio y rompería la sincronía).

Requiere: out/regla-128/fuente/elevenlabs-a.mp3, rubberband (apt: rubberband-cli), numpy, scipy, soundfile.
"""
import json, pathlib, re, subprocess, tempfile
import numpy as np, soundfile as sf
from scipy.signal import stft, istft

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / 'out/regla-128/fuente/elevenlabs-a.mp3'
WORK = ROOT / 'out/regla-128'
OUT = ROOT / 'public/audio/regla-128.wav'
SR = 44100
SRC_BPM, SRC_PHASE = 127.99, 0.036
RUNS = [(12, 6), (24, 12)]  # (compás inicial de la fuente, compases)
PRE, XF = 0.012, 0.024      # los cortes caen 12 ms antes del beat, con 24 ms de fundido

tmp = pathlib.Path(tempfile.mkdtemp())
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(SRC), '-ar', str(SR), str(tmp / 'src.wav')], check=True)
src, _ = sf.read(tmp / 'src.wav', always_2d=True)
p = 60 / SRC_BPM
s = lambda b: SRC_PHASE + b * p  # segundo del beat b de la fuente

# 1 · reacomodo
pieces = []
for i, (bar, n) in enumerate(RUNS):
    a = s(bar * 4) - (PRE + XF / 2 if i else 0)
    e = s((bar + n) * 4) - (PRE - XF / 2 if i < len(RUNS) - 1 else 0)
    pieces.append(src[int(round(a * SR)):int(round(e * SR))])
xf = int(round(XF * SR))
fade = np.sin(np.linspace(0, np.pi / 2, xf))[:, None]
c = pieces[0]
for q in pieces[1:]:
    c = np.concatenate([c[:-xf], c[-xf:] * fade[::-1] + q[:xf] * fade, q[xf:]])
beats = sum(n for _, n in RUNS) * 4

# 2 · «en la cabeza»: pasa-bajos de 450 Hz que sube a 2.6 kHz y se abre de golpe en el beat 16
f, tt, Z = stft(c.T, fs=SR, nperseg=4096, noverlap=3072)
bt = tt / p
fc = 450 * (2600 / 450) ** np.clip(bt / 15.5, 0, 1)
mask = 1 / (1 + (f[:, None] / fc[None, :]) ** 4)
open_k = np.clip((bt - 15.8) / 0.2, 0, 1)
mask = mask * (1 - open_k) + open_k
mask = mask * (1 - 0.25 * (1 - open_k))  # un poco más bajito mientras está apagado
_, y = istft(Z * mask[None], fs=SR, nperseg=4096, noverlap=3072)
c = y.T[:len(c)]
sf.write(tmp / 'arr.wav', c, SR, subtype='FLOAT')

# 3 · tempo del video (mismo cálculo que src/lib/song.ts)
video = json.loads((ROOT / 'videos/regla-128-cuerpo.json').read_text())
tempo = video['tempo']


def beats_at(t):
    b, prev = 0.0, tempo[0]
    for q in tempo[1:]:
        if t <= q['t']:
            k = (t - prev['t']) / (q['t'] - prev['t'])
            bpm = prev['bpm'] + (q['bpm'] - prev['bpm']) * k
            return b + (t - prev['t']) * (prev['bpm'] + bpm) / 120
        b += (q['t'] - prev['t']) * (prev['bpm'] + q['bpm']) / 120
        prev = q
    return b + (t - prev['t']) * prev['bpm'] / 60


def time_of(beat):
    lo, hi = 0.0, 60.0
    for _ in range(60):
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if beats_at(mid) < beat else (lo, mid)
    return (lo + hi) / 2


T = [time_of(k) for k in range(beats + 1)]
with open(tmp / 'map.txt', 'w') as fh:
    for k in range(1, beats):  # sin el 0 ni el final: Rubber Band los pone solo
        fh.write(f"{int(round(k * p * SR))} {int(round(T[k] * SR))}\n")
total = T[-1]
subprocess.run(['rubberband', '-3', '-q', '--timemap', str(tmp / 'map.txt'), '-D', f'{total:.6f}', str(tmp / 'arr.wav'), str(tmp / 'warp.wav')], check=True)
w, _ = sf.read(tmp / 'warp.wav', always_2d=True)
n = int(round(total * SR))
w = np.pad(w, ((0, max(0, n - len(w))), (0, 0)))[:n]
w[-int(0.03 * SR):] *= np.linspace(1, 0, int(0.03 * SR))[:, None]  # sin chasquido al dar la vuelta
WORK.mkdir(parents=True, exist_ok=True)
raw = WORK / 'mezcla.wav'
sf.write(raw, w, SR, subtype='FLOAT')
(WORK / 'beats.json').write_text(json.dumps([round(x, 4) for x in T]))


# 4 · master
def loud(path):
    r = subprocess.run(['ffmpeg', '-i', str(path), '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', r)[-1]), float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', r)[-1])


i, tp = loud(raw)
OUT.parent.mkdir(parents=True, exist_ok=True)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(raw), '-af',
                f'aresample=192000,volume={-14 - i:.2f}dB,alimiter=limit=0.85:attack=1:release=40:level=0,aresample=44100',
                '-c:a', 'pcm_s16le', str(OUT)], check=True)
print('ok', round(total, 3), 's', 'antes', i, tp, '→ ahora', loud(OUT))
