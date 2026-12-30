"""Convierte la lámina de caminata de Peludo (8 cuadros, 4×2, fondo gris) en PNG sin fondo, listos para animar.
    python3 scripts/cuadros-peludo.py lamina.png public/assets/peludo
La lámina traía cambiadas las piernas de 4, 5, 6 y 8; aquí se ordenan con partes de la misma lámina.
Medidas en la lámina a 2000 px de ancho. En cada PNG el piso queda en y = 583 y se guarda a 2 veces."""
import sys
from multiprocessing import Pool
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd

W, H, E, PISO = 500, 600, 3, 584
TINTA = np.array([12, 14, 28.0])
VERDE = np.array([60, 217, 186.0])
MANCHAS = [[(170, 306, 20), (130, 335, 14)], [(165, 312, 21), (128, 340, 14)], [(170, 306, 21), (150, 380, 18)], [(155, 360, 18)], [(137, 305, 18)], [(165, 314, 21), (145, 396, 18)], [(170, 306, 21), (150, 381, 18)], []]
LUZ = [0.3, 0.59, 0.11]


def nitida(a):
    """cada pixel toma el tono claro u oscuro que tenga más cerca: quita lo borroso de agrandar"""
    lo = hi = (a @ LUZ, a)
    for eje in (0, 1):
        l0, h0 = lo, hi
        for d in (-4, -3, -2, -1, 1, 2, 3, 4):
            m = np.roll(l0[0], d, eje) < lo[0]
            lo = (np.where(m, np.roll(l0[0], d, eje), lo[0]), np.where(m[..., None], np.roll(l0[1], d, eje), lo[1]))
            m = np.roll(h0[0], d, eje) > hi[0]
            hi = (np.where(m, np.roll(h0[0], d, eje), hi[0]), np.where(m[..., None], np.roll(h0[1], d, eje), hi[1]))
    l = a @ LUZ
    b = np.where((l - lo[0] < hi[0] - l)[..., None], lo[1], hi[1])
    return np.where((hi[0] - lo[0] > 50)[..., None], b, a)


def cuadro(arg):
    ruta, i = arg
    im = Image.open(ruta).convert('RGB')
    k = im.size[0] / 2000
    x, y = (i % 4) * 500, (i // 4) * 665
    a = np.asarray(im.resize((W * E, H * E), Image.BICUBIC, box=(x * k, y * k, (x + W) * k, (y + H) * k))).astype(float)
    gris = (np.abs(a - 123).max(2) < 26) & (a.max(2) - a.min(2) < 14)
    gris = nd.binary_opening(gris, iterations=2)
    n, c = nd.label(gris)
    fondo = (nd.sum(gris, n, range(c + 1)) > 40 * E * E)[n]
    fig = ~fondo
    # el piso: solo queda el tramo que hace de suela
    for y in range(564 * E, PISO * E):
        fig[y] &= fig[y - 1]
        if y > 580 * E:
            fig[y] = nd.binary_erosion(fig[y])
    fig[PISO * E:] = False
    n, c = nd.label(fig)
    fig = n == np.argmax(np.bincount(n.ravel())[1:]) + 1
    # la orilla mezclada con el gris pasa a ser tinta
    a[fig & (nd.distance_transform_edt(fig) < 6) & (a.max(2) - a.min(2) < 60) & (a.max(2) < 135)] = TINTA
    a[fondo] = TINTA
    # manchas del hombro que no salen en todos los cuadros
    yy, xx = np.mgrid[:H * E, :W * E] / E
    for mx, my, mr in MANCHAS[i]:
        a[((xx - mx) ** 2 + (yy - my) ** 2 < mr * mr) & (a[..., 1] > 105) & (a[..., 1] - a[..., 0] > 70)] = VERDE
    return nitida(a), nd.binary_erosion(fig)


def zona(p):
    im = Image.new('L', (W * E, H * E))
    ImageDraw.Draw(im).polygon([(x * E, y * E) for x, y in p], fill=255)
    return np.asarray(im) > 0


def cambia(c, z, a_oscuro):
    """pasa una pierna del verde claro al oscuro o al revés"""
    k = np.array([22, 146, 128]) / [57, 216, 185]
    a = c[0].copy()
    m = z & (a[..., 1] - a[..., 0] > 70)
    a[m] = np.clip(a[m] * (k if a_oscuro else 1 / k), 0, 255)
    return a, c[1]


def guarda(arg):
    ruta, (a, m) = arg
    im = Image.fromarray(np.dstack([a, m * 255]).round().astype(np.uint8), 'RGBA').filter(ImageFilter.GaussianBlur(0.9))
    im.resize((W * 2, H * 2), Image.LANCZOS).save(ruta)


if __name__ == '__main__':
    sal = Path(sys.argv[2])
    sal.mkdir(parents=True, exist_ok=True)
    with Pool(4) as pool:
        q = pool.map(cuadro, [(sys.argv[1], i) for i in range(8)])
        # 5 y 6: la de atrás es la cercana (clara) y la de adelante la lejana (oscura)
        atras = [(90, 505), (150, 487), (158, 480), (181, 484), (181, 494), (184, 505), (205, 497), (216, 510), (240, 530), (240, 600), (90, 600)]
        delante = [(284, 512), (292, 499), (302, 505), (316, 500), (440, 490), (440, 600), (270, 600)]
        for i, dy in ((4, 0), (5, 14)):
            for z, osc in ((atras, False), (delante, True)):
                q[i] = cambia(q[i], zona([(x, y + dy * (y < 560)) for x, y in z]), osc)
        # el 8 de la lámina es el 4; el 4, con el cuerpo del 1 (brazo cercano atrás), es el 8
        cuerpo = zona([(0, 0), (500, 0), (500, 404), (391, 404), (389, 396), (330, 416), (250, 419), (186, 408), (180, 425), (150, 430), (100, 424), (0, 420)])
        sube = tuple(np.roll(z, (-13 * E, -2 * E), (0, 1)) for z in q[0])
        ocho = (np.where(cuerpo[..., None], sube[0], q[3][0]), np.where(cuerpo, sube[1], q[3][1]))
        orden = [q[0], q[1], q[2], q[7], q[4], q[5], q[6], ocho]
        pool.map(guarda, [(sal / f'camina-{i + 1}.png', c) for i, c in enumerate(orden)])
