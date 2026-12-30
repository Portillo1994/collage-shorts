"""Saca del mapa de personajes del usuario (public/assets/personajes-mx/mapa.png) cada figura grande, sin fondo y en vector.
    pip install vtracer scipy pillow numpy
    python3 scripts/personajes-mx.py
Son sus dibujos tal cual: no se redibujan ni se inventan personajes. Medidas en la lámina de 1344 × 752."""
from multiprocessing import Pool
from pathlib import Path

import numpy as np
import vtracer
from PIL import Image, ImageFilter
from scipy import ndimage as nd

DIR = Path(__file__).resolve().parent.parent / 'public/assets/personajes-mx'
K = 8
LUZ = np.array([0.3, 0.59, 0.11])
# recorte (x0, y0, x1, y1) y puntos del papel que quedan encerrados entre brazos y objetos
FIGURAS = {
    'guerrero': ((20, 90, 158, 262), []), 'conquistador': ((345, 86, 466, 258), []), 'ilustrado': ((672, 92, 797, 254), [(42, 90)]),
    'clerigo': ((996, 92, 1144, 254), [(82, 75)]), 'burgues': ((14, 444, 126, 608), []), 'revolucionario': ((364, 442, 490, 608), [(90, 127)]),
    'ciudadana': ((717, 442, 828, 608), [(76, 88)]),
}


def saca(nombre):
    b, huecos = FIGURAS[nombre]
    im = Image.open(DIR / 'mapa.png').convert('RGB').crop(b)
    big = im.resize((im.width * K, im.height * K), Image.LANCZOS)
    x, lo, hi = (np.asarray(q).astype(float) for q in (big, big.filter(ImageFilter.MinFilter(9)), big.filter(ImageFilter.MaxFilter(9))))
    l, l0, l1 = x @ LUZ, lo @ LUZ, hi @ LUZ
    # quita lo borroso de agrandar: cada pixel se va hacia el tono claro u oscuro que tiene al lado
    t = np.clip(((l - l0) / np.maximum(l1 - l0, 1) - 0.5) * 3 + 0.5, 0, 1)[..., None]
    y = np.where((l1 - l0 > 60)[..., None], lo + (hi - lo) * t, x)
    y = np.asarray(Image.fromarray(y.clip(0, 255).astype('uint8')).filter(ImageFilter.MedianFilter(7)))
    lab, _ = nd.label(np.abs(y.astype(int) - [253, 247, 236]).max(2) < 26)
    papel = set(np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]])) | {lab[v * K, u * K] for u, v in huecos}
    fig = ~np.isin(lab, list(papel - {0}))
    lf, nf = nd.label(fig)
    fig = nd.binary_erosion(lf == 1 + int(np.argmax(nd.sum(fig, lf, range(1, nf + 1)))), iterations=4)
    q = Image.fromarray(y).quantize(40, method=Image.Quantize.MAXCOVERAGE, kmeans=6, dither=0).convert('RGB')
    a = np.dstack([np.asarray(q), (fig * 255).astype('uint8')])
    cfg = vtracer.Config(filter_speckle=14, color_precision=7, layer_difference=8, corner_threshold=70, length_threshold=6, path_precision=1)
    svg = vtracer.convert_pixels(a.tobytes(), a.shape[1], a.shape[0], cfg)
    (DIR / f'{nombre}.svg').write_text(svg)
    return nombre, len(svg)


if __name__ == '__main__':
    with Pool(4) as p:
        print(p.map(saca, FIGURAS))
