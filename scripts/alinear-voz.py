"""Alineado forzado sin Whisper: tiempos por palabra de una toma de voz cuyo texto ya conocemos.

Uso: python3 scripts/alinear-voz.py voz.mp3 texto.txt salida.json
Parte la toma en frases por los silencios, sintetiza cada palabra con espeak-ng (español latino), y alinea con DTW
los MFCC de la síntesis contra la voz real. Escribe [[palabra, inicio, fin], ...] en segundos de la toma.
Requiere espeak-ng, librosa y soundfile. Úsalo cuando Whisper no pueda descargar su modelo.
"""
import json, re, subprocess, sys, tempfile, pathlib
import numpy as np, librosa, soundfile as sf

src, txt, out = sys.argv[1:4]
SR = 16000
HOP = 160
y, _ = librosa.load(src, sr=SR, mono=True)
text = re.sub(r'\[[^\]]*\]', ' ', open(txt).read())
words = text.split()
tmp = pathlib.Path(tempfile.mkdtemp())


def speak(word, i):
    clean = re.sub(r'[¿?¡!.,:;…"]', '', word).replace('...', '')
    f = tmp / f'w{i}.wav'
    subprocess.run(['espeak-ng', '-v', 'es-419', '-s', '165', '-w', str(f), clean or 'a'], check=True)
    a, _ = librosa.load(f, sr=SR)
    a, _ = librosa.effects.trim(a, top_db=35)
    return a


def mfcc(a):
    m = librosa.feature.mfcc(y=a, sr=SR, n_mfcc=20, hop_length=HOP, n_fft=512)[1:]
    return (m - m.mean(1, keepdims=True)) / (m.std(1, keepdims=True) + 1e-6)


# toda la toma contra la síntesis de todo el texto; tras cada signo de puntuación la síntesis lleva una pausa,
# igual que la voz real, y el DTW las empareja
synth, edges, t = [], [], 0
for i, w in enumerate(words):
    a = speak(w, i)
    synth.append(a)
    edges.append((t, t + len(a)))
    gap = 0.45 if re.search(r'[.:?…]$', w) else 0.2 if w.endswith(',') else 0.03
    synth.append(np.zeros(int(gap * SR)))
    t += len(a) + int(gap * SR)
sy = np.concatenate(synth)
X, Y = mfcc(sy), mfcc(y)
# silencio = vector propio (energía baja) para que las pausas se emparejen entre sí
def with_energy(sig, M):
    e = librosa.feature.rms(y=sig, frame_length=512, hop_length=HOP)[0][:M.shape[1]]
    e = 20 * np.log10(e + 1e-5)
    e = (e - e.max()) / 20
    return np.vstack([M, 3 * e[None, :]])
X, Y = with_energy(sy, X), with_energy(y, Y)
D, wp = librosa.sequence.dtw(X=X, Y=Y, metric='euclidean')
wp = wp[::-1]


def map_t(sample):
    f = sample // HOP
    k = min(np.searchsorted(wp[:, 0], f), len(wp) - 1)
    return wp[k, 1] * HOP / SR


res = [[w, round(map_t(e0), 3), round(map_t(e1), 3)] for w, (e0, e1) in zip(words, edges)]
json.dump(res, open(out, 'w'), ensure_ascii=False, indent=0)
print(len(res), 'palabras')
for r in res:
    print(f"{r[1]:6.2f} {r[2]:6.2f}  {r[0]}")
