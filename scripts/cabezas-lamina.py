"""Junta las bocas de un personaje con sus poses: engruesa la línea de las cabezas, las pasa a la escala de la pose y quita la cabeza a las poses que hablan.
   python3 scripts/cabezas-lamina.py <datos.json> <carpeta con cabezas .png> <carpeta con poses .png> <corte en y de la pose> <escala> pose1,pose2 <carpeta destino>
Los ojos marcados por ojos-lamina.py sirven para alinear cada cabeza con cada pose."""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

datos, cab, pos, corte, esc, poses, dest = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3]), int(sys.argv[4]), float(sys.argv[5]), sys.argv[6].split(','), Path(sys.argv[7])
o = json.loads(datos.read_text())
ancla = lambda ojos: np.mean([[(min(p[0] for p in e['c']) + max(p[0] for p in e['c'])) / 2, max(p[1] for p in e['c'])] for e in ojos], 0)
for f in sorted(cab.glob('*.png')):
    n = f.stem
    if n not in o:
        continue
    im = Image.open(f).convert('RGBA')
    a = im.getchannel('A')
    fondo = Image.new('RGB', im.size, (13, 13, 13))   # lo transparente cuenta como línea: así el contorno crece hacia adentro
    fondo.paste(im, (0, 0), a)
    c = fondo.filter(ImageFilter.MinFilter(5)).convert('RGBA')
    c.putalpha(a)
    w, h = round(im.width * esc), round(im.height * esc)
    c.resize((w, h), Image.LANCZOS).save(dest / f'boca-{n}.webp', quality=92, alpha_quality=100, method=4)
    e = o.pop(n)
    o[f'boca-{n}'] = {'w': w, 'h': h, 'ancla': [round(float(v) * esc, 1) for v in ancla(e['ojos'])],
                      'ojos': [{'k': q['k'], 'c': [[round(x * esc, 1), round(y * esc, 1)] for x, y in q['c']], 'p': [round(v * esc, 1) for v in q['p']], 'r': round(q['r'] * esc, 1)} for q in e['ojos']]}
for n in poses:
    im = np.array(Image.open(pos / f'{n}.png').convert('RGBA'))
    im[:corte] = 0
    Image.fromarray(im).save(dest / f'{n}-cuerpo.webp', quality=92, alpha_quality=100, method=4)
    o[n]['ancla'] = [round(float(v), 1) for v in ancla(o[n]['ojos'])]
datos.write_text(json.dumps(o, separators=(',', ':')) + '\n')
