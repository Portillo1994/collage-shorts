"""Los lugares de «Los refranes que se pelean»: se guardan enteros y se corrige el reloj vacío de la recámara.
    python3 scripts/fondos-refranes.py <carpeta con recamara.png cocina.png venta.png>
Salida: public/assets/refranes/<lugar>.webp (2880×2880). Ventanas y puertas se recortan en el dibujo (src/lib/caricaturaRefranes.ts)."""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

RAIZ = Path(__file__).resolve().parent.parent
SAL = RAIZ / 'public/assets/refranes'
SAL.mkdir(parents=True, exist_ok=True)
abre = lambda n: Image.open(Path(sys.argv[1]) / f'{n}.png').convert('RGB')


def recamara():
    """la silla queda justo detrás de la cabeza y el espejo blanco detrás del subtítulo: la silla se quita y el espejo se oscurece"""
    im = abre('recamara')
    a = np.asarray(im).copy()
    u = 2880 / 1100
    y0, y1, x0, x1 = int(498 * u), int(729 * u), int(374 * u), int(526 * u)
    limpio = a[y0:y1, int(530 * u):int(590 * u)]
    n = -(-(x1 - x0) // limpio.shape[1])
    a[y0:y1, x0:x1] = np.concatenate([limpio, limpio[:, ::-1]] * n, 1)[:, :x1 - x0]
    for x in (995, 1272):   # las patas sobre el piso: se tapan con losa limpia de al lado
        a[1905:1974, x:x + 88] = a[1905:1974, 1092:1180]
    im = Image.fromarray(a)
    d = ImageDraw.Draw(im)
    cx, cy, r = 508 * u, 395 * u, 56 * u
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(20, 74, 97), outline=(16, 12, 14), width=7)
    for k in (-26, 2):
        d.line([(cx + (k - 14) * u, cy + 18 * u), (cx + (k + 18) * u, cy - 18 * u)], fill=(41, 107, 133), width=20)
    return im


for n, im in (('recamara', recamara()), ('cocina', abre('cocina')), ('venta', abre('venta'))):
    im.save(SAL / f'{n}.webp', quality=88, method=4)
