"""Acorta los silencios largos de una toma de voz y recalcula los tiempos por palabra.

  python3 scripts/recortar-pausas.py voz.mp3 palabras.json salida.mp3 salida.json [--pausa 0.26] [--largas 5.92:0.45,28.2:0.5]

Detecta silencios por energía (no por Whisper, que corta las colas de las palabras), deja cada pausa larga en
`--pausa` segundos (mitad antes, mitad después) con fundidos cortos, y mueve los tiempos de las palabras.
`--largas inicio:duración` respeta pausas dramáticas más largas cerca de esos segundos.
"""
import argparse, json, subprocess
import numpy as np

ap = argparse.ArgumentParser()
ap.add_argument('voz'); ap.add_argument('palabras'); ap.add_argument('salida'); ap.add_argument('salida_json')
ap.add_argument('--pausa', type=float, default=0.26)
ap.add_argument('--min', type=float, default=0.34, help='solo se acortan silencios más largos que esto')
ap.add_argument('--umbral', type=float, default=-42.0, help='dBFS bajo el cual se considera silencio')
ap.add_argument('--largas', default='')
a = ap.parse_args()

SR = 44100
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', a.voz, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
x = np.frombuffer(raw, np.float32).copy()
hop = int(SR * 0.01)
n = len(x) // hop
rms = np.sqrt(np.mean(x[: n * hop].reshape(n, hop) ** 2, axis=1) + 1e-12)
db = 20 * np.log10(rms)
quiet = db < a.umbral
largas = [tuple(map(float, p.split(':'))) for p in a.largas.split(',') if p]

# silencios (en frames de 10 ms)
sil = []
i = 0
while i < n:
    if quiet[i]:
        j = i
        while j < n and quiet[j]:
            j += 1
        if i > 0 and j < n and (j - i) * 0.01 > a.min:  # no tocar el inicio ni el final
            sil.append((i * 0.01, j * 0.01))
        i = j
    else:
        i += 1

cuts = []  # (inicio_corte, fin_corte) en segundos de la toma original
for s, e in sil:
    keep = a.pausa
    for t, d in largas:
        if s - 0.3 <= t <= e + 0.3:
            keep = d
    if e - s > keep:
        mid_a = s + keep / 2
        mid_b = e - keep / 2
        cuts.append((mid_a, mid_b))

def remap(t):
    off = 0.0
    for ca, cb in cuts:
        if t >= cb:
            off += cb - ca
        elif t > ca:
            return ca - off
    return t - off

# armar audio con fundidos de 12 ms en cada unión
fade = int(SR * 0.012)
segs = []
pos = 0.0
for ca, cb in cuts:
    segs.append((pos, ca)); pos = cb
segs.append((pos, len(x) / SR))
out = []
for k, (s, e) in enumerate(segs):
    seg = x[int(s * SR): int(e * SR)].copy()
    if k > 0:
        seg[:fade] *= np.linspace(0, 1, fade)
    if k < len(segs) - 1:
        seg[-fade:] *= np.linspace(1, 0, fade)
    out.append(seg)
y = np.concatenate(out)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '192k', a.salida], input=y.tobytes(), check=True)

words = json.load(open(a.palabras))
new = [[w, round(remap(s), 3), round(remap(e), 3)] for w, s, e in words]
json.dump(new, open(a.salida_json, 'w'), ensure_ascii=False)
print(f'{len(x)/SR:.2f}s -> {len(y)/SR:.2f}s, {len(cuts)} pausas acortadas')
