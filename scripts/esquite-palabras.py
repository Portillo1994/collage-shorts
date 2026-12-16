"""Tiempos por palabra de la toma de voz de «esquite» sin Whisper (huggingface no está disponible aquí):
cada tramo de voz entre pausas (silencedetect) es una frase conocida del guion, y dentro del tramo
las palabras se reparten por sílabas. Escribe videos/esquite.words.raw.json ([palabra, inicio, fin])."""
import json, re, subprocess, sys, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
voz = sys.argv[1] if len(sys.argv) > 1 else str(ROOT / 'public/audio/esquite-raw.mp3')
FRASES = [
    '¿Por qué a tu vasito de elote con limón y chile le dices esquite?',
    'La palabra no habla del elote.', 'Habla del fuego.',
    'Viene del náhuatl ízquitl:', 'maíz tostado en el comal.',
    'Y ojo:', 'comal también es náhuatl,', 'viene de comalli.',
    'Ízquitl sale del verbo icequi:', 'tostar el maíz sobre ese comal.',
    'Por eso el diccionario todavía dice que un esquite es una roseta:',
    'el grano de maíz que, al tostarse, se abre como flor.',
    'En cambio, hoy muchos esquites se hierven en caldo con epazote.',
    'Cambió la receta,', 'pero la palabra sigue oliendo a comal.',
    'Y tú,', '¿cómo los pides:', 'esquites,', 'o elote en vaso?',
]
out = subprocess.run(['ffmpeg', '-hide_banner', '-i', voz, '-af', 'silencedetect=noise=-38dB:d=0.18', '-f', 'null', '-'],
                     capture_output=True, text=True).stderr
st = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', out)]
en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', out)]
dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', voz],
                           capture_output=True, text=True).stdout)
# primer arranque de voz: medir el inicio real
starts = [0.08] + en
ends = st + [dur]
segs = [(a, b) for a, b in zip(starts, ends) if b - a > 0.15]
assert len(segs) == len(FRASES), (len(segs), segs)
syl = lambda w: max(1, len(re.findall(r'[aeiouáéíóúü]+', w.lower()))) + 0.35
words = []
for (a, b), fr in zip(segs, FRASES):
    ws = fr.split()
    tot = sum(syl(w) for w in ws)
    t = a
    for w in ws:
        d = (b - a) * syl(w) / tot
        words.append([w, round(t, 3), round(t + d, 3)])
        t += d
json.dump(words, open(ROOT / 'videos/esquite.words.raw.json', 'w'), ensure_ascii=False)
print(len(words), 'palabras;', [(round(a, 2), round(b, 2)) for a, b in segs])
