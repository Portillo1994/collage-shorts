"""Saca de las láminas las piezas de un personaje articulado: la cabeza en 5 vistas y las manos. Brazos, piernas y ropa los dibuja src/lib/articulado.ts.
    python3 scripts/piezas-lamina.py <recortes hoja A> <recortes hoja C> public/assets/elenco/tlacuache src/lib/tlacuachePiezas.json
Los cortes (cuello y muñecas) se marcan a mano por personaje: CABEZAS y MANOS. Los ojos salen de ojos-lamina.py."""
import json
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

A, C, sal, datos = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3]), Path(sys.argv[4])
# vista: (y del corte del cuello, x del cuello, x del centro de la cadera)
CABEZAS = {'espalda': (487, 455, 455), 'tres-cuartos-atras': (487, 452, 438), 'lado': (488, 425, 408), 'tres-cuartos': (488, 455, 455), 'frente': (505, 503, 503)}
# mano: (hoja, dibujo, polígono, muñeca, hacia dónde va el antebrazo en grados, escala a la hoja A)
K = 1290 / 1018
MANOS = {
    'cuelga': (A, 'lado', [(318, 862), (424, 862), (470, 930), (465, 1020), (330, 1020)], (378, 868), 90, 1),
    'palma': (C, 'habla', [(582, 505), (590, 425), (730, 425), (730, 545), (625, 545)], (594, 512), -42, K),
    'senala': (C, 'senala', [(612, 420), (780, 420), (780, 530), (612, 530)], (612, 468), 0, K),
    'puno': (C, 'baila-1', [(540, 470), (670, 470), (670, 600), (604, 588), (566, 574)], (592, 580), -68, K),
}
sal.mkdir(parents=True, exist_ok=True)
med = {}
with tempfile.TemporaryDirectory() as tmp:
    lista = []
    for v, (y, nx, cx) in CABEZAS.items():
        im = Image.open(A / f'{v}.png').convert('RGBA')
        a = np.asarray(im).copy()
        R, G, B = (a[..., i].astype(int) for i in range(3))
        ropa = nd.binary_opening((G > R + 25) & (a[..., 3] > 60), iterations=2)
        a[nd.binary_dilation(ropa, iterations=12) & (np.arange(a.shape[0])[:, None] > 440)] = 0
        a[y:] = 0
        n, k = nd.label(a[..., 3] > 40)
        if k > 1:
            tam = nd.sum(a[..., 3] > 40, n, range(1, k + 1))
            a[(n != 1 + int(np.argmax(tam))) & (n > 0)] = 0
        a = a[:520]
        f = Path(tmp) / f'cabeza-{v}.png'
        Image.fromarray(a).save(f)
        lista.append(str(f))
        med[f'cabeza-{v}'] = {'nuca': [nx, y - 12], 'cx': cx}
    tj = Path(tmp) / 'ojos.json'
    tj.write_text('{}')
    subprocess.run([sys.executable, str(Path(__file__).parent / 'ojos-lamina.py'), str(tj), tmp, *lista], check=True, stdout=subprocess.DEVNULL)
    ojos = json.loads(tj.read_text())
    for f in lista:
        q = Path(f).stem
        im = Image.open(f)
        im.save(sal / f'{q}.webp', quality=92, method=6)
        med[q] |= {'w': im.size[0], 'h': im.size[1], 'ojos': ojos[q]['ojos'] if 'atras' not in q and 'espalda' not in q else []}
for m, (hoja, dib, pol, mu, ang, k) in MANOS.items():
    im = Image.open(hoja / f'{dib}.png').convert('RGBA')
    a = np.asarray(im).copy()
    z = Image.new('L', im.size)
    ImageDraw.Draw(z).polygon(pol, fill=255)
    z = np.asarray(z) > 0
    R, G, B = (a[..., i].astype(int) for i in range(3))
    gris = z & (abs(R - G) < 22) & (abs(G - B) < 22) & (R > 120) & (a[..., 3] > 120)
    gris = nd.binary_opening(gris, iterations=2)
    osc = (R + G + B < 330) & (a[..., 3] > 90) & (R - B < 45)
    mask = nd.binary_dilation(gris, iterations=round(11 / k)) & z & (gris | osc | (nd.binary_dilation(gris, iterations=4) & (abs(R - B) < 40)))
    mask = nd.binary_closing(mask, iterations=2) & z
    a[..., 3] = (a[..., 3] * np.clip(nd.gaussian_filter(mask.astype(float), 0.8) * 1.6 - 0.2, 0, 1)).astype(np.uint8)
    ys, xs = np.where(a[..., 3] > 10)
    x0, y0, x1, y1 = xs.min() - 2, ys.min() - 2, xs.max() + 3, ys.max() + 3
    r = Image.fromarray(a[max(0, y0):y1, max(0, x0):x1])
    r = r.resize((round(r.size[0] * k), round(r.size[1] * k)), Image.LANCZOS)
    r.save(sal / f'mano-{m}.webp', quality=94, method=6)
    med[f'mano-{m}'] = {'w': r.size[0], 'h': r.size[1], 'p': [round((mu[0] - max(0, x0)) * k, 1), round((mu[1] - max(0, y0)) * k, 1)], 'a': ang, 'ojos': []}
datos.write_text(json.dumps(med, default=float, ensure_ascii=False, separators=(',', ':')) + '\n')
