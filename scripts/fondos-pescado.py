"""Separa los lugares pintados de «El pescado de Moctezuma» en capas y corrige lo que salió mal.
    python3 scripts/fondos-pescado.py <carpeta con costa.png comedor.png estanque.png estudio.png>
Salida: public/assets/pescado/<lugar>-<capa>.webp y src/lib/fondosPescado.json: {capa: [x, y, ancho, alto]} en px de la pintura.
Los objetos quietos (platos, columnas) se guardan repetidos como capa de adelante: se dibujan otra vez encima del personaje que está detrás."""
import json
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

RAIZ = Path(__file__).resolve().parent.parent
DE = Path(sys.argv[1])
SAL = RAIZ / 'public/assets/pescado'
SAL.mkdir(parents=True, exist_ok=True)
CAJAS = {}
abre = lambda n: np.asarray(Image.open(DE / f'{n}.png').convert('RGB')).copy()
cerca = lambda a, c, d: np.abs(a.astype(int) - np.array(c)).max(-1) < d


def guarda(nom, a, m=None, q=88):
    if m is None:
        Image.fromarray(a).save(SAL / f'{nom}.webp', quality=q, method=4)
        CAJAS[nom] = [0, 0, a.shape[1], a.shape[0]]
        return
    al = np.clip(nd.gaussian_filter(m.astype(np.float32), 0.8) * 255, 0, 255).astype(np.uint8)
    y, x = np.where(al.any(1))[0], np.where(al.any(0))[0]
    y0, y1, x0, x1 = y[0], y[-1] + 1, x[0], x[-1] + 1
    Image.fromarray(np.dstack([a, al])[y0:y1, x0:x1]).save(SAL / f'{nom}.webp', quality=q, method=4)
    CAJAS[nom] = [int(v) for v in (x0, y0, x1 - x0, y1 - y0)]


def cielo(a, tono, monte, y_monte, y_nube):
    """lo lejano: cielo, nubes y montes unidos al borde de arriba. La línea entre el monte y lo de adelante es de lo de adelante"""
    yy = np.arange(a.shape[0])[:, None]
    f = cerca(a, tono, 34) | (cerca(a, monte, 34) & (yy < y_monte)) | ((a.min(-1) > 190) & (yy < y_nube))
    f = nd.binary_closing(np.pad(f, 12, constant_values=True), np.ones((3, 3)), iterations=5)[12:-12, 12:-12]
    et, _ = nd.label(f)
    f = et == et[3, 3]
    return nd.binary_fill_holes(f)


def lejano(a, f, tono, monte, y0):
    """capa de lo lejano sin cielo; lo que tapaba lo de adelante se llena del color del monte"""
    o = a.copy()
    o[~f] = monte
    m = ~cerca(a, tono, 30) & f
    yy = np.arange(a.shape[0])[:, None]
    # debajo de la cresta todo es monte: así no quedan huecos de cielo donde estaban las palmas
    azul = nd.binary_opening(cerca(a, monte, 26) & f, iterations=2)
    cresta = np.where(azul.any(0), azul.argmax(0), y0)
    cresta = np.minimum(cresta, nd.minimum_filter1d(nd.median_filter(cresta, 161), 41))
    bajo = yy > cresta + 6
    o[bajo & ~cerca(a, tono, 1) & ~f] = monte
    o[bajo & cerca(a, tono, 30)] = monte
    o[(yy > cresta + 16) & (a.max(-1) < 90)] = monte   # puntas de hojas que quedaron sueltas
    return o, nd.binary_opening(m, iterations=1) | bajo


PLATOS = [[(ox + x / 2, oy + y / 2) for x, y in q] for ox, oy, q in (
    (1160, 1430, [(44, 235), (100, 190), (200, 160), (300, 152), (420, 160), (520, 188), (576, 230), (540, 300), (488, 352), (486, 474), (136, 474), (142, 355), (70, 290)]),
    (1160, 1430, [(610, 230), (680, 195), (690, 160), (740, 132), (770, 140), (790, 110), (822, 98), (818, 55), (835, 52), (852, 85), (848, 100), (870, 110), (935, 112), (1000, 92), (1035, 88), (1075, 105), (1075, 150), (1092, 190), (1158, 225), (1120, 290), (1060, 350), (1060, 476), (700, 474), (705, 350), (650, 300)]),
    (1760, 1430, [(-8, 205), (-8, 240), (40, 290), (125, 350), (122, 474), (478, 474), (478, 350), (560, 290), (594, 235), (572, 212), (588, 180), (540, 178), (500, 185), (400, 165), (330, 152), (230, 168), (150, 155), (155, 182), (75, 160), (95, 200)]),
    (1760, 1430, [(626, 235), (690, 190), (662, 160), (700, 172), (760, 175), (742, 128), (775, 150), (790, 162), (840, 172), (824, 125), (865, 160), (900, 150), (955, 135), (930, 168), (1000, 165), (1050, 158), (1060, 185), (1122, 230), (1090, 300), (1040, 350), (1038, 474), (708, 474), (712, 350), (655, 290)]))]


def corta(a, pts, band=7):
    """lo de adentro del contorno; la orilla se acomoda a la línea negra más cercana"""
    m = Image.new('L', a.shape[1::-1], 0)
    ImageDraw.Draw(m).polygon(pts, fill=255)
    m = np.asarray(m) > 0
    d = np.where(m, nd.distance_transform_edt(m), -nd.distance_transform_edt(~m))
    L = a.astype(int).sum(-1) / 3
    marca = np.where(d > band, 1, np.where(d < -band, 2, 0)).astype(np.int16)
    r = nd.watershed_ift(np.clip(255 - L, 0, 255).astype(np.uint8), marca, np.ones((3, 3), int)) == 1
    return r | ((L < 60) & nd.binary_dilation(r, iterations=4) & (d > -band))


def afina_olas(a):
    """las dos olas de la pintura terminaban cortadas a plomo en la misma x: cada una acaba en punta y a distinta altura"""
    for y0, y1, izq, der in ((860, 922, 90, 1165), (944, 1004, 210, 1050)):
        for x in range(60, 1190):
            fuera = max(izq - x, x - der)
            ancho = np.clip(-fuera / 150, 0, 1) ** 0.6
            if ancho >= 1:
                continue
            if ancho < 0.35:
                ancho = -1
            c = a[y0:y1, x].astype(int)
            claro = np.where(c[:, 0] > 130)[0]
            if not len(claro):
                continue
            mar = np.median(a[y1 + 2:y1 + 14, x], 0)
            d = np.abs(np.arange(y1 - y0) - claro.mean())
            tapa = (d > ancho * len(claro) / 2) & (d < len(claro) / 2 + 9)
            a[y0:y1, x][tapa] = mar


def costa():
    a = abre('costa').copy()
    afina_olas(a)
    tono, monte = (250, 173, 135), (99, 149, 163)
    f = cielo(a, tono, monte, 880, 800)
    f[821:, :2000] = False   # de la línea del mar para abajo es mar
    o, m = lejano(a, f, tono, monte, 850)
    m[1000:] = False
    guarda('costa-lejos', o, m)
    # el suelo se dibuja en código: lo de adelante termina en la línea negra del camino
    n = ~f
    for x in range(a.shape[1]):
        c = np.where(a[1470:1515, x].sum(-1) < 200)[0]
        n[(1470 + c[-1] + 1) if len(c) else 1492:, x] = False
    guarda('costa-cerca', a, n)


def estanque():
    a = abre('estanque')
    tono, monte = (131, 201, 251), (99, 162, 216)
    f = cielo(a, tono, monte, 800, 660)
    f[840:] = False
    o, m = lejano(a, f, tono, monte, 720)
    m[1000:] = False
    guarda('estanque-lejos', o, m)
    guarda('estanque-cerca', a, ~f)


def comedor():
    a = abre('comedor')
    # el pescado de dos cabezas: se cambia por el plato del otro pescado, un poco más grande
    im = Image.fromarray(a)
    u = 380 / 900
    pts = [(80, 148), (150, 150), (172, 88), (272, 84), (330, 100), (400, 82), (560, 82), (690, 126), (735, 108), (795, 112), (760, 170), (800, 190), (800, 215), (764, 250), (664, 318), (664, 474), (236, 474), (236, 336), (140, 282), (88, 215), (84, 190), (112, 168)]
    x0, y0, e = 1720, 1470, 1.1
    m = Image.new('L', im.size, 0)
    ImageDraw.Draw(m).polygon([(x0 + x * u, y0 + y * u) for x, y in pts], fill=255)
    caja = (1740, 1490, 2080, 1680)
    t = lambda q: q.crop(caja).resize((round(340 * e), round(190 * e)), Image.LANCZOS)
    im.paste(t(im), (round(1141 - (1756 - 1740) * e), round(1735 - (1554 - 1490) * e)), t(m))
    a = np.asarray(im).copy()
    guarda('comedor', a)
    # los platos de atrás otra vez, para taparle los pies al que se pone detrás: contorno marcado a mano que se acomoda a la línea negra
    guarda('comedor-platos', a, np.any([corta(a, q) for q in PLATOS], 0))


if __name__ == '__main__':
    with ThreadPoolExecutor(3) as ex:
        list(ex.map(lambda f: f(), [costa, estanque, comedor]))
    guarda('estudio', abre('estudio'))
    (RAIZ / 'src/lib/fondosPescado.json').write_text(json.dumps(CAJAS) + '\n')
    print(CAJAS)
