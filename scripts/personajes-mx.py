"""Saca del mapa de personajes del usuario (public/assets/personajes-mx/mapa.png) la figura grande y las cuatro vistas de cada uno,
sin fondo y en vector: <nombre>.svg y <nombre>-frente|tres|perfil|espalda.svg.
    pip install vtracer scipy pillow numpy
    python3 scripts/personajes-mx.py [nombre …]
Son sus dibujos tal cual: no se redibujan ni se inventan personajes. Medidas sobre la lámina a 2000 px de ancho."""
import sys
from multiprocessing import Pool
from pathlib import Path

import numpy as np
import vtracer
from PIL import Image, ImageFilter
from scipy import ndimage as nd

DIR = Path(__file__).resolve().parent.parent / 'public/assets/personajes-mx'
LUZ = np.array([0.3, 0.59, 0.11])
VISTAS = ['frente', 'tres', 'perfil', 'espalda']
# figura grande, renglón de las cuatro vistas y puntos del papel que quedan encerrados entre brazos y objetos
FIGURAS = {
    'guerrero': ((10, 132, 208, 402), (214, 143, 497, 266), [(71, 256)]),
    'mapache': ((512, 132, 683, 400), (684, 143, 990, 266), []),
    'juez': ((1003, 138, 1197, 400), (1192, 143, 1480, 266), [(1069, 287)]),
    'sacerdote': ((1498, 133, 1714, 400), (1714, 145, 1990, 266), [(1627, 273), (1651, 155), (1682, 157)]),
    'oso': ((14, 670, 190, 942), (206, 673, 510, 795), []),
    'revolucionario': ((532, 668, 738, 942), (746, 673, 1046, 795), [(679, 872), (704, 859)]),
    'flor': ((1064, 656, 1248, 946), (1254, 670, 1550, 795), [(1196, 809)]),
}


def limpia(im, k):
    """agranda y afila: cada pixel se va hacia el tono claro u oscuro que tiene al lado"""
    big = im.resize((im.width * k, im.height * k), Image.LANCZOS)
    m = 2 * (k // 2 + 1) + 1
    x, lo, hi = (np.asarray(q).astype(float) for q in (big, big.filter(ImageFilter.MinFilter(m)), big.filter(ImageFilter.MaxFilter(m))))
    l, l0, l1 = x @ LUZ, lo @ LUZ, hi @ LUZ
    t = np.clip(((l - l0) / np.maximum(l1 - l0, 1) - 0.5) * 2.5 + 0.5, 0, 1)[..., None]
    y = np.where((l1 - l0 > 60)[..., None], lo + (hi - lo) * t, x)
    return np.asarray(Image.fromarray(y.clip(0, 255).astype('uint8')).filter(ImageFilter.MedianFilter(5)))


def figuras(y, cuantas, huecos=()):
    """máscaras de las figuras (de izquierda a derecha): todo lo que no es papel unido a la orilla"""
    lab, _ = nd.label(y.min(2) > 236)
    papel = set(np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]])) | {lab[v, u] for u, v in huecos}
    fig = nd.binary_opening(~np.isin(lab, list(papel - {0})), iterations=3)
    lf, nf = nd.label(fig)
    tam = nd.sum(fig, lf, range(1, nf + 1))
    ids = sorted(np.argsort(tam)[-cuantas:] + 1, key=lambda i: np.where((lf == i).any(0))[0][0])
    return [nd.binary_erosion(lf == i, iterations=2) for i in ids]


def guarda(y, m, nombre):
    v, u = np.where(m)
    c = (slice(v.min(), v.max() + 1), slice(u.min(), u.max() + 1))
    q = Image.fromarray(y[c]).quantize(32, method=Image.Quantize.MAXCOVERAGE, kmeans=4, dither=0).convert('RGB')
    a = np.dstack([np.asarray(q), (m[c] * 255).astype('uint8')])
    cfg = vtracer.Config(filter_speckle=10, color_precision=7, layer_difference=10, corner_threshold=70, length_threshold=5, path_precision=1)
    (DIR / f'{nombre}.svg').write_text(vtracer.convert_pixels(a.tobytes(), a.shape[1], a.shape[0], cfg))
    return nombre, a.shape[1], a.shape[0]


def saca(arg):
    nombre, parte = arg
    caja, vistas, huecos = FIGURAS[nombre]
    im = Image.open(DIR / 'mapa.png').convert('RGB')
    e = im.width / 2000
    corte = lambda b: im.crop([round(v * e) for v in b])
    if parte == 'grande':
        y = limpia(corte(caja), 3)
        pts = [(round((u - caja[0]) * e * 3), round((v - caja[1]) * e * 3)) for u, v in huecos]
        return [guarda(y, figuras(y, 1, pts)[0], nombre)]
    y = limpia(corte(vistas), 5)
    return [guarda(y, m, f'{nombre}-{v}') for m, v in zip(figuras(y, 4), VISTAS)]


if __name__ == '__main__':
    quien = sys.argv[1:] or list(FIGURAS)
    with Pool(4) as p:
        for r in p.imap(saca, [(q, x) for q in quien for x in ('grande', 'vistas')]):
            print(r)
