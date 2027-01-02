"""Recorta la lámina de las cartas de «Los refranes que se pelean» (8 dibujos, 4×2, fondo transparente).
    python3 scripts/cartas-refranes.py <lámina.png>
Salida: public/assets/refranes/cartas/<nombre>.webp y src/lib/cartasRefranes.json (ancho y alto)."""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

RAIZ = Path(__file__).resolve().parent.parent
m = Image.open(sys.argv[1]).convert('RGBA')
k = m.width / 1900
# columnas de cada dibujo, en px de la lámina a 1900 de ancho
CAJAS = {'temprano': (60, 440, 0), 'espera': (470, 940, 0), 'quema': (980, 1400, 0), 'aprende': (1530, 1810, 0),
         'dice': (50, 440, 1), 'prisa': (590, 850, 1), 'calma': (1050, 1280, 1), 'ley': (1400, 1860, 1)}
sal = RAIZ / 'public/assets/refranes/cartas'
sal.mkdir(parents=True, exist_ok=True)
R = {}
for q, (x0, x1, fila) in CAJAS.items():
    c = m.crop((int(x0 * k), fila * m.height // 2, int(x1 * k), (fila + 1) * m.height // 2))
    a = np.asarray(c)[..., 3] > 30
    y, x = np.where(a.any(1))[0], np.where(a.any(0))[0]
    c = c.crop((x[0], y[0], x[-1] + 1, y[-1] + 1))
    c = c.resize((round(c.width * 0.8), round(c.height * 0.8)), Image.LANCZOS)
    c.save(sal / f'{q}.webp', quality=92, method=4)
    R[q] = c.size
(RAIZ / 'src/lib/cartasRefranes.json').write_text(json.dumps(R) + '\n')
print(R)
