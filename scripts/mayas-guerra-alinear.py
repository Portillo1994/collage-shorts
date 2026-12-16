"""Tiempos por palabra de public/audio/mayas-guerra-toma.mp3 sin Whisper (el proxy no deja bajar sus modelos):
texto conocido + pausas detectadas por energía (< −40 dBFS). Cada tramo reparte sus palabras por vocales/letras.

  python3 scripts/mayas-guerra-alinear.py /tmp/toma.words.json
  python3 scripts/recortar-pausas.py public/audio/mayas-guerra-toma.mp3 /tmp/toma.words.json \
      public/audio/mayas-guerra.mp3 videos/mayas-guerra.words.json --pausa 0.36 --largas 11.29:0.5,36.78:0.55
"""
import json, re, sys
# (inicio, fin) de habla de cada tramo, y su texto
T = [
 (0.00, 2.84, "¿Te dijeron que los mayas solo miraban las estrellas?"),
 (3.63, 4.62, "Durante décadas,"), (4.82, 7.97, "algunos investigadores los imaginaron como sabios en paz."),
 (8.54, 9.28, "Astrónomos,"), (9.49, 10.38, "matemáticos,"), (10.67, 11.29, "filósofos…"), (11.76, 12.47, "y sin guerras."),
 (13.00, 13.56, "El problema:"), (13.98, 16.61, "nadie podía leer lo que ellos mismos escribieron."),
 (17.15, 18.97, "Entre los años cincuenta y sesenta,"), (19.16, 20.78, "por fin se descifraron sus glifos."),
 (21.38, 23.38, "Y las estelas no hablaban de estrellas:"), (23.75, 24.67, "hablaban de reyes."),
 (25.50, 27.22, "Reyes que presumían batallas…"), (27.65, 28.23, "y prisioneros."),
 (29.00, 29.67, "En Bonampak,"), (29.91, 32.98, "los murales pintan una batalla y a los cautivos ante su señor."),
 (33.53, 34.87, "En setecientos treinta y ocho,"), (35.13, 36.78, "Quiriguá capturó al rey de Copán…"), (37.31, 38.08, "y lo sacrificó."),
 (38.60, 41.38, "Tikal y Calakmul se enfrentaron durante más de un siglo."),
 (41.91, 44.97, "Hasta un glifo con una estrella marcaba sus grandes guerras."),
 (45.48, 45.70, "Sí,"), (46.05, 46.87, "miraban el cielo…"), (47.36, 48.66, "¿pero sabías para qué?"),
]
def peso(w):
    core = re.sub(r'[^\wáéíóúüñ]', '', w.lower())
    return 0.06 + len(re.findall(r'[aeiouáéíóú]+', core)) * 1.0 + len(core) * 0.12
out = []
for a, b, txt in T:
    ws = txt.split(); ps = [peso(w) for w in ws]; tot = sum(ps); t = a
    for w, p in zip(ws, ps):
        d = (b - a) * p / tot
        out.append([w, round(t, 3), round(t + d, 3)]); t += d
json.dump(out, open(sys.argv[1], 'w'), ensure_ascii=False)
print(len(out))
