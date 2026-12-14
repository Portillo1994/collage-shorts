"""Tiempos por palabra SIN Whisper: para cuando el texto de la voz se conoce exacto (TTS) y no hay modelo a la mano.

  python3 scripts/alinear-por-pausas.py voz.mp3 guion.txt palabras.json [--umbral -40] [--min 0.15]

`guion.txt` lleva un tramo por renglón: cada renglón es lo que se dice entre dos pausas de la toma. El script
detecta los tramos de voz por energía y, si hay tantos tramos como renglones, reparte cada tramo entre sus palabras
según sus sílabas. Si no coinciden, imprime los tramos detectados para que ajustes los renglones.

Una palabra puede escribirse «lo que se ve=lo que se dice» (p. ej. «2012,=dos mil doce» o «DJ=diyéi»): los
subtítulos muestran lo primero y las sílabas se cuentan de lo segundo. Renglones que empiezan con # se ignoran.
"""
import argparse, json, re, subprocess
import numpy as np

ap = argparse.ArgumentParser()
ap.add_argument('voz'); ap.add_argument('guion'); ap.add_argument('salida')
ap.add_argument('--umbral', type=float, default=-40.0)
ap.add_argument('--min', type=float, default=0.15, help='silencio mínimo que separa tramos (s)')
a = ap.parse_args()

SR = 16000
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', a.voz, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
x = np.frombuffer(raw, np.float32)
hop = SR // 100
n = len(x) // hop
db = 20 * np.log10(np.sqrt(np.mean(x[: n * hop].reshape(n, hop) ** 2, axis=1)) + 1e-9)
voiced = db >= a.umbral

# tramos de voz separados por silencios de al menos --min
segs, i = [], 0
while i < n:
    if voiced[i]:
        j = i
        while j < n:
            if voiced[j]:
                j += 1
                continue
            k = j
            while k < n and not voiced[k]:
                k += 1
            if k - j >= a.min * 100 or k >= n:
                break
            j = k
        segs.append((i / 100, j / 100))
        i = j
    else:
        i += 1
segs = [(s, e) for s, e in segs if e - s >= 0.08]

lines = [l.strip() for l in open(a.guion, encoding='utf-8') if l.strip() and not l.strip().startswith('#')]
if len(lines) != len(segs):
    print(f'{len(segs)} tramos detectados y {len(lines)} renglones: ajusta el guion.')
    for k, (s, e) in enumerate(segs):
        print(f'{k:3d}  {s:6.2f} – {e:6.2f}  ({e - s:.2f} s)  {lines[k] if k < len(lines) else ""}')
    raise SystemExit(1)

def syllables(w):
    return max(1, len(re.findall(r'[aeiouáéíóúü]+', w.lower())))

out = []
for (s, e), line in zip(segs, lines):
    toks = []
    for t in line.split():
        shown, _, said = t.partition('=')
        toks.append((shown, said.replace('_', ' ') or shown))
    weights = [syllables(said) + 0.4 for _, said in toks]
    total = sum(weights)
    t = s
    for (shown, _), w in zip(toks, weights):
        d = (e - s) * w / total
        out.append([shown, round(t, 3), round(t + d, 3)])
        t += d
json.dump(out, open(a.salida, 'w'), ensure_ascii=False)
print(f'{len(out)} palabras en {len(segs)} tramos')
