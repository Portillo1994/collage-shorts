"""Bocas para quien lleva la cabeza metida en el cuello de la ropa (la paloma): la cabeza va debajo del cuerpo y el pico encima de todo.
   python3 scripts/pico-lamina.py <datos.json> <carpeta con cabezas .png> <carpeta con poses .png> pose1,pose2 <carpeta destino>
Antes corre ojos-lamina.py sobre las cabezas y las poses: con los ojos calcula solo la escala y dónde embona cada cabeza.
Escribe boca-*.webp (cabeza), pico-*.webp (mismo lienzo, solo el pico) y <pose>-cuerpo.webp (la pose sin cabeza)."""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd

datos, cab, pos, poses, dest = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3]), sys.argv[4].split(','), Path(sys.argv[5])
o = json.loads(datos.read_text())
xs = lambda ojos: (min(p[0] for e in ojos for p in e['c']), max(p[0] for e in ojos for p in e['c']))
ancla = lambda ojos: [float(np.mean(xs(ojos))), float(np.mean([min(p[1] for p in e['c']) for e in ojos]))]
guarda = lambda im, q: im.save(dest / f'{q}.webp', quality=92, alpha_quality=100, method=4)
fs = [f for f in sorted(cab.glob('*.png')) if f.stem in o]
ancho = lambda q: np.ptp(xs(o[q]['ojos']))
esc = float(np.mean([ancho(q) for q in poses]) / np.mean([ancho(f.stem) for f in fs]))
print('escala', round(esc, 4))
for f in fs:
    im = Image.open(f).convert('RGBA')
    a = im.getchannel('A')
    fondo = Image.new('RGB', im.size, (13, 13, 13))
    fondo.paste(im, (0, 0), a)
    c = fondo.filter(ImageFilter.MinFilter(5)).convert('RGBA')
    c.putalpha(a)
    # pico: lo amarillo, más lo que encierra (lengua y hueco) y su línea
    p = np.asarray(im).astype(int)
    amarillo = (p[..., 3] > 200) & (p[..., 0] > 170) & (p[..., 0] - p[..., 2] > 90)
    m = nd.binary_fill_holes(nd.binary_closing(np.pad(amarillo, 40), iterations=22))[40:-40, 40:-40]
    # lo que se abre hacia el aire no es pico
    m = nd.gaussian_filter(nd.binary_dilation(m, iterations=9).astype(float), 1) * (p[..., 3] / 255)
    pico = c.copy()
    pico.putalpha(Image.fromarray((np.clip(m, 0, 1) * 255).astype('uint8')))
    w, h = round(im.width * esc), round(im.height * esc)
    guarda(c.resize((w, h), Image.LANCZOS), f'boca-{f.stem}')
    guarda(pico.resize((w, h), Image.LANCZOS), f'pico-{f.stem}')
    e = o.pop(f.stem)
    r = lambda v: round(float(v) * esc, 1)
    o[f'boca-{f.stem}'] = {'w': w, 'h': h, 'ancla': [r(v) for v in ancla(e['ojos'])],
                           'ojos': [{'k': q['k'], 'c': [[r(x), r(y)] for x, y in q['c']], 'p': [r(v) for v in q['p']], 'r': r(q['r'])} for q in e['ojos']]}
for q in poses:
    im = np.array(Image.open(pos / f'{q}.png').convert('RGBA'))
    rgb = im[..., :3].astype(int)
    opaco = im[..., 3] > 8
    tela = (im[..., 3] > 200) & (rgb.min(2) > 34) & (rgb.max(2) < 84) & (np.ptp(rgb, 2) < 14)
    lab, k = nd.label(nd.binary_opening(tela, iterations=2))
    cuenta = np.bincount(lab.ravel())
    cuenta[0] = 0
    tela = np.isin(lab, np.flatnonzero(cuenta > 0.06 * cuenta.max()))   # los brazos cruzados parten la camisa
    resto, _ = nd.label(opaco & ~nd.binary_dilation(tela, iterations=11))
    x, y = map(round, ancla(o[q]['ojos']))
    v = resto[max(0, y - 60):y, max(0, x - 60):x + 60]
    im[resto == np.bincount(v[v > 0]).argmax()] = 0
    guarda(Image.fromarray(im), f'{q}-cuerpo')
    o[q]['ancla'] = [round(v, 1) for v in ancla(o[q]['ojos'])]
datos.write_text(json.dumps(o, separators=(',', ':')) + '\n')
