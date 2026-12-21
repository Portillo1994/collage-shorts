"""Arma public/audio/nortec-track-acordeon.mp3 con partes del track original: sin la intro de tambores,
el acordeón (beats 64–79 del track) desde el primer cuadro y el compás de break antes de cada drop.

  ffmpeg -i public/audio/nortec-track.mp3 -ar 44100 /tmp/track.wav
  python3 scripts/nortec-acordeon.py /tmp/track.wav /tmp/acordeon.wav
  ffmpeg -i /tmp/acordeon.wav -c:a libmp3lame -b:a 192k public/audio/nortec-track-acordeon.mp3
"""
import soundfile as sf, numpy as np, sys
x, sr = sf.read(sys.argv[1]); T = lambda k: 0.06 + 0.4998 * k
# (beat inicio, beat fin) del track original; None = hasta el final del archivo
PLAN = [(64, 80), (64, 76), (60, 64), (64, 80), (64, 76), (60, 64), (64, None)]
X = int(0.004 * sr)                      # medio cruce (4 ms) en cada empalme
out = np.zeros((int(46 * sr), x.shape[1])); pos = int(0.06 * sr)  # el tiempo 0 del video cae en 0.06 s
first = True
for a, b in PLAN:
    s0 = int(T(a) * sr) - (int(0.06 * sr) if first else 0)
    s1 = len(x) if b is None else int(T(b) * sr)
    p0 = 0 if first else pos
    seg = x[s0 - (0 if first else X): min(len(x), s1 + X)].copy()
    st = p0 - (0 if first else X)
    if not first:
        seg[:2 * X] *= np.linspace(0, 1, 2 * X)[:, None]
        out[st:st + 2 * X] *= np.linspace(1, 0, 2 * X)[:, None]
        out[st + 2 * X:] = 0
    out[st:st + len(seg)] += seg
    pos = (p0 if not first else 0) + (s1 - s0)
    first = False
end = pos
sf.write(sys.argv[2], out[:end], sr)
print('duración', end / sr)
