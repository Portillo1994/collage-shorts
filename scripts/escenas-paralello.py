"""Separa los seis fondos pintados de Universo Paralello en capas para meter personajes adentro.
    python3 scripts/escenas-paralello.py <carpeta con montana.png pueblo.png playa.png festival.png cabina.png taquilla.png> [escena …]
Cada escena da en public/assets/paralello/<escena>/: lejos.webp, medio.webp (sin plantas de enfrente y con el cielo transparente), izq.webp, der.webp
y un webp por objeto que tapa al personaje. src/lib/escenasParalello.json guarda dónde va cada pieza (unidades de la escena: 2000 × 2000).
Las zonas se marcan holgadas: el recorte sale solo, siguiendo el contorno oscuro del objeto. Coordenadas a 1932 px (como se ve la imagen al abrirla)."""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

G = 3000
K = G / 1932
RAIZ = Path(__file__).resolve().parent.parent
DE = Path(sys.argv[1])
SAL = RAIZ / 'public/assets/paralello'

caja = lambda x0, y0, x1, y1: [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
# objetos: nombre → lista de zonas holgadas; con '=' la zona se usa tal cual
ESCENAS = {
    'montana': {
        'cielo': [(960, 100), (100, 100), (960, 700), (850, 1000), (960, 470), (700, 870), (1190, 640), (560, 870), (640, 960), (1300, 900), (960, 1060), (800, 1070), (1100, 1070)], 'corte': [(0, 640), (150, 700), (150, 1000), (480, 1030), (600, 1085), (740, 1112), (1190, 1112), (1330, 1060), (1440, 1010), (1500, 940), (1780, 900), (1932, 700)],
        'izq': [(0, 1520), (150, 1530), (260, 1620), (365, 1660), (390, 1780), (530, 1790), (570, 1932), (0, 1932)], 'der': [(1932, 1530), (1790, 1540), (1670, 1630), (1580, 1720), (1560, 1780), (1430, 1790), (1400, 1932), (1932, 1932)], 'eje': (575, 1395),
        'objetos': {'mesa': [caja(733, 1108, 1192, 1325)], 'bocina1': [caja(594, 1054, 742, 1302)], 'bocina2': [caja(1180, 1054, 1328, 1302)], 'puesto': [caja(1500, 955, 1862, 1318)], 'mesita': [caja(108, 895, 484, 1330)]}},
    'pueblo': {
        'cielo': [(960, 100), (560, 700), (730, 750), (1230, 640), (1400, 760), (700, 720)], 'corte': [(0, 740), (560, 740), (600, 850), (650, 850), (760, 760), (870, 725), (980, 760), (1140, 860), (1200, 880), (1300, 940), (1345, 860), (1420, 770), (1932, 715)],
        'izq': [(0, 1620), (195, 1640), (240, 1690), (345, 1720), (400, 1775), (480, 1780), (535, 1932), (0, 1932)], 'der': [(1932, 1640), (1740, 1650), (1660, 1690), (1560, 1740), (1440, 1780), (1390, 1830), (1345, 1932), (1932, 1932)], 'eje': (540, 1340),
        'objetos': {'letrero': [caja(55, 1220, 405, 1452)], 'poste': [caja(1255, 465, 1515, 1452)], 'barda': [caja(1525, 1225, 1932, 1452)]}},
    'playa': {
        'cielo': [(960, 100), (960, 850), (100, 750), (1700, 800), (420, 900), (960, 1050), (1800, 1000)], 'corte': [(0, 830), (300, 950), (420, 1010), (520, 1110), (610, 1172), (800, 1190), (1000, 1185), (1340, 1172), (1400, 1110), (1480, 1060), (1700, 1060), (1932, 1060)],
        'izq': [(0, 1500), (150, 1500), (300, 1570), (300, 1660), (440, 1670), (480, 1740), (540, 1790), (630, 1932), (0, 1932)], 'der': [(1932, 1490), (1790, 1500), (1700, 1590), (1520, 1660), (1520, 1720), (1440, 1750), (1450, 1800), (1360, 1830), (1325, 1932), (1932, 1932)], 'eje': (640, 1320),
        'objetos': {'barca': ['=', [(1326, 1115), (1335, 1078), (1400, 1078), (1480, 1100), (1650, 1100), (1800, 1072), (1895, 1072), (1900, 1130), (1865, 1240), (1800, 1290), (1480, 1300), (1390, 1270), (1345, 1210)]]}},
    'festival': {
        'cielo': [(960, 100), (700, 400), (1200, 400), (820, 520), (1150, 520), (280, 340)], 'corte': [(0, 400), (320, 540), (480, 575), (960, 578), (1240, 572), (1480, 580), (1932, 440)],
        'izq': [(0, 1550), (140, 1555), (250, 1640), (250, 1700), (390, 1770), (420, 1810), (535, 1932), (0, 1932)], 'der': [(1932, 1540), (1810, 1545), (1740, 1590), (1590, 1720), (1545, 1780), (1540, 1810), (1410, 1932), (1932, 1932)], 'eje': (545, 1400),
        'objetos': {'choza': [caja(0, 868, 632, 1222)], 'domo': [caja(1305, 896, 1932, 1222)]}},
    'cabina': {
        'cielo': [(960, 100), (200, 600), (1750, 600), (700, 800), (300, 950), (1900, 950), (1250, 800)], 'corte': [(0, 700), (0, 1050), (360, 1050), (440, 1012), (560, 1012), (1420, 1012), (1610, 1050), (1932, 1050), (1932, 700)],
        'izq': [(0, 1610), (125, 1610), (215, 1670), (300, 1690), (390, 1740), (390, 1932), (0, 1932)], 'der': [(1932, 1625), (1780, 1630), (1540, 1710), (1400, 1850), (1395, 1932), (1932, 1932)], 'eje': (400, 1390),
        'objetos': {'mostrador': [caja(360, 970, 1500, 1415)], 'bocina1': [caja(85, 910, 352, 1378)], 'bocina2': [caja(1602, 910, 1855, 1378)], 'audifonos': [caja(1282, 838, 1432, 1016)], 'postes': ['=', [(440, 610), (520, 610), (520, 1100), (440, 1100)], [(1405, 610), (1492, 610), (1470, 800), (1440, 900), (1440, 1100), (1405, 1100)]]}},
    'taquilla': {
        'cielo': [(960, 100), (1300, 700), (250, 850), (1300, 1000), (300, 1060), (1600, 850)], 'corte': [(0, 900), (150, 1060), (330, 1098), (1100, 1100), (1500, 1098), (1650, 1080), (1932, 900)],
        'izq': [(0, 1510), (140, 1515), (275, 1590), (275, 1670), (430, 1690), (430, 1770), (575, 1932), (0, 1932)], 'der': [(1932, 1525), (1800, 1530), (1740, 1610), (1580, 1660), (1580, 1720), (1460, 1750), (1460, 1800), (1365, 1932), (1932, 1932)], 'eje': (580, 1360),
        'objetos': {'cuerda': [caja(1104, 1074, 1842, 1314)], 'repisa': [caja(446, 1056, 1034, 1190)]}},
}

yy, xx = np.mgrid[:G, :G].astype(np.float32) / K


def zona(p):
    z = Image.new('L', (G, G))
    ImageDraw.Draw(z).polygon([(x * K, y * K) for x, y in p], fill=255)
    return np.asarray(z) > 0


def recorta(p, claro, abierto=()):
    """lo que queda dentro de la zona sin poder llegar desde su orilla por colores claros; la orilla de la imagen no cuenta como salida"""
    z = zona(p)
    d = nd.binary_erosion(z, iterations=2)
    borde = z & ~d
    m = 3
    borde[:m] = borde[-m:] = False
    borde[:, :m] = borde[:, -m:] = False
    paso = z & claro
    e, _ = nd.label(paso)
    fuera = np.isin(e, np.setdiff1d(np.unique(e[borde & paso]), [0]))
    for x, y in abierto:
        i = e[int(y * K), int(x * K)]
        if i:
            fuera |= e == i
    r = z & ~fuera
    r = nd.binary_opening(np.pad(r, 8, mode='edge'), iterations=3)[8:-8, 8:-8] & z
    e, k = nd.label(r)
    if k:
        t = nd.sum(r, e, range(k + 1))
        r = np.isin(e, [i for i in range(1, k + 1) if t[i] > 2500])
    return r


# huecos por los que se ve el fondo dentro de un objeto
HUECOS = {('montana', 'mesita'): [(200, 1100), (420, 1100), (270, 1270), (330, 1270), (380, 1090), (200, 1060)], ('montana', 'puesto'): [(1590, 1100), (1770, 1100), (1600, 1160), (1775, 1160)], ('pueblo', 'poste'): [(1400, 900), (1385, 585), (1400, 700)], ('pueblo', 'letrero'): [(230, 1390)],
          ('festival', 'choza'): [(560, 1100)], ('taquilla', 'cuerda'): [(1290, 1260), (1620, 1260)], ('cabina', 'techo'): [(700, 780), (1200, 780), (640, 760), (1260, 760)], ('cabina', 'audifonos'): [(1375, 930)]}
FONDO_FESTIVAL = None
indice = {}


def guarda(ruta, img, alfa=None, cal=90, lado=None):
    x = np.clip(img, 0, 255).astype(np.uint8)
    if alfa is not None:
        x = np.dstack([x, np.clip(nd.gaussian_filter(alfa.astype(np.float32), 0.9) * 255, 0, 255).astype(np.uint8)])
    im = Image.fromarray(x)
    if lado:
        im = im.resize((lado, lado), Image.LANCZOS)
    im.save(ruta, quality=cal, method=4)


def rellena(img, falta, suave):
    i = nd.distance_transform_edt(falta, return_distances=False, return_indices=True)
    r = img[i[0], i[1]]
    for c in range(3):
        r[..., c] = np.where(falta, nd.gaussian_filter(r[..., c], suave), img[..., c])
    return r


def haz(nom, E):
    sal = SAL / nom
    sal.mkdir(parents=True, exist_ok=True)
    a = np.asarray(Image.open(DE / f'{nom}.png').convert('RGB').resize((G, G), Image.LANCZOS)).astype(np.float32)
    # festival: venían ocho escenarios y la voz dice siete (se quita el de la isla), y la luna caía detrás del titular
    for zona_ in ((840, 1090, 150, 332), (790, 1132, 322, 492)) if nom == 'festival' else ():
        x0, x1, y0, y1 = [round(v * K) for v in zona_]
        for y in range(y0, y1):
            p, q = np.median(a[y, x0 - 24:x0], 0), np.median(a[y, x1:x1 + 24], 0)
            u = np.linspace(0, 1, x1 - x0)[:, None]
            a[y, x0:x1] = p * (1 - u) + q * u
    luz = a @ np.float32([0.3, 0.59, 0.11])
    claro = luz > 58
    nit = a + 0.6 * (a - np.dstack([nd.gaussian_filter(a[..., c], 1.6) for c in range(3)]))
    piezas = {}

    # cielo y lo lejano: se llega desde arriba sin cruzar contornos, hasta la línea de corte
    lim = np.interp(xx[0], *zip(*E['corte']))[None, :]
    sobre = yy < lim
    linea = a.max(2) < 84
    e, _ = nd.label(sobre & ~nd.binary_dilation(linea, iterations=2))
    ids = {int(e[int(y * K), int(x * K)]) for x, y in E['cielo']} - {0}
    lejos = nd.binary_dilation(np.isin(e, list(ids)), iterations=5) & sobre & ~linea
    # las rayas sueltas y las islas chicas (estrellas, montes lejanos) se van con el cielo
    cerca = ~lejos
    gordo = nd.binary_opening(np.pad(cerca, 12, mode='edge'), iterations=8)[12:-12, 12:-12]
    gordo = nd.binary_dilation(gordo, iterations=5) & cerca
    isl, k = nd.label(gordo)
    t = nd.sum(gordo, isl, range(k + 1))
    gordo = np.isin(isl, [i for i in range(1, k + 1) if t[i] > 40000])
    lejos = ~gordo & sobre
    guarda(sal / 'lejos.webp', rellena(nit, ~nd.binary_erosion(lejos, iterations=3), 12), lado=2400)

    # plantas de enfrente; debajo, el suelo de al lado en espejo
    piso = nit.copy()
    for lado_, eje in (('izq', E['eje'][0]), ('der', E['eje'][1])):
        m = recorta(E[lado_], claro)
        m = nd.binary_fill_holes(np.pad(m, 4, mode='edge'))[4:-4, 4:-4]
        piezas[lado_] = m
        fila = int(min(y for _, y in E[lado_]) * K) - 40
        X = int(eje * K)
        f = np.arange(X) if lado_ == 'izq' else np.arange(X, G)
        espejo = np.clip(2 * X - f, 0, G - 1)
        parche = nit[:, espejo]
        w = np.clip((np.arange(G) - fila) / 60, 0, 1)[:, None, None] * np.clip(np.abs(f - X) / 40, 0, 1)[None, :, None]
        piso[:, f] = piso[:, f] * (1 - w) + parche * w
    guarda(sal / 'medio.webp', piso, ~nd.binary_erosion(lejos, iterations=1))

    for ob, zs in E['objetos'].items():
        if zs[0] == '=':
            m = np.any([zona(z) for z in zs[1:]], 0)
        else:
            m = np.any([recorta(z, claro, HUECOS.get((nom, ob), ())) for z in zs], 0)
        piezas[ob] = m
    lista = {}
    for ob, m in piezas.items():
        fi, co = np.where(m.any(1))[0], np.where(m.any(0))[0]
        y0, y1, x0, x1 = max(0, fi[0] - 6), min(G, fi[-1] + 7), max(0, co[0] - 6), min(G, co[-1] + 7)
        guarda(sal / f'{ob}.webp', nit[y0:y1, x0:x1], nd.binary_erosion(m, iterations=1, border_value=1)[y0:y1, x0:x1])
        lista[ob] = [round(v * 2000 / G, 1) for v in (x0, y0, x1 - x0, y1 - y0)]
    # focos encendidos
    fo = (a[..., 0] > 240) & (a[..., 1] > 215) & (a[..., 2] > 90) & (a[..., 2] < 215)
    e, _ = nd.label(nd.binary_opening(fo, iterations=2))
    F = []
    for i, s in enumerate(nd.find_objects(e), 1):
        h, w = s[0].stop - s[0].start, s[1].stop - s[1].start
        r = (h + w) / 4 * 2000 / G
        if 3.5 < r < 20 and 0.7 < h / w < 1.4 and (e[s] == i).mean() > 0.6:
            F.append([round((s[1].start + w / 2) * 2000 / G), round((s[0].start + h / 2) * 2000 / G), round(r, 1)])
    indice[nom] = {'piezas': lista, 'focos': F}
    # hoja para revisar: cada pieza sobre gris
    vis = Image.new('RGB', (2400, 1200), (120, 120, 120))
    vis.paste(Image.open(sal / 'lejos.webp').resize((600, 600)), (0, 0))
    med = Image.open(sal / 'medio.webp').resize((600, 600))
    vis.paste(med, (600, 0), med)
    x = y = 0
    for ob in piezas:
        p = Image.open(sal / f'{ob}.webp')
        p.thumbnail((400, 300))
        vis.paste(p, (1200 + x * 400 if y < 2 else x * 400, y * 300), p)
        x += 1
        if x == 3:
            x, y = 0, y + 1
    (RAIZ / 'out/capas').mkdir(parents=True, exist_ok=True)
    vis.save(RAIZ / f'out/capas/{nom}.png')


def huecos():
    """Montaña sin bocinas: la cerca y el pasto de al lado, y arriba de la cerca los árboles que siguen (reflejo de lo que hay encima)."""
    D = SAL / 'montana'
    m = Image.open(D / 'medio.webp').convert('RGBA')
    a = Image.open(D / 'lejos.webp').convert('RGBA').resize(m.size, Image.LANCZOS)
    a.alpha_composite(m)
    k = m.size[0] / 2000
    w, h = round(184 * k), round(282 * k)
    for nom, x in (('hueco1', 600), ('hueco2', 1207)):
        o = a.crop([round(v * k) for v in (1388, 1080, 1540, 1362)])
        if nom == 'hueco1':
            o = o.transpose(Image.FLIP_LEFT_RIGHT)
        o = np.asarray(o.resize((w, h), Image.LANCZOS).convert('RGB')).astype(float)
        # sin el poste cortado de la orilla ni la piedra de abajo: se repite en espejo la cerca y el pasto
        c, b = round(34 * k), round(24 * k)
        if nom == 'hueco1':
            o[:, :c] = o[:, c:2 * c][:, ::-1]
        else:
            o[:, -c:] = o[:, -2 * c:-c][:, ::-1]
        o[-b:] = o[-2 * b:-b][::-1]
        alto = round(66 * k)
        x0, y0 = round(x * k), round(1080 * k)
        arriba = np.asarray(a.crop((x0, y0 - alto, x0 + w, y0)).convert('RGB')).astype(float)[::-1]
        r = np.ones((h, w))
        r[:alto] = np.clip((np.arange(alto) / k - 48) / 12, 0, 1)[:, None]
        madera = nd.gaussian_filter(nd.binary_dilation(nd.binary_opening((o[..., 0] > o[..., 2] + 60) & (o[..., 0] > o[..., 1] + 25), iterations=2), iterations=round(4 * k)).astype(float), 1)
        r = np.maximum(r, madera)[..., None]
        fondo = np.zeros_like(o)
        fondo[:alto] = arriba
        o = o * r + fondo * (1 - r)
        al = np.zeros((h, w))
        al[2:-8, 8:-8] = 1
        al = nd.gaussian_filter(al, 3)
        Image.fromarray(np.dstack([o, al * 255]).clip(0, 255).astype('uint8'), 'RGBA').save(D / f'{nom}.webp', quality=90)
        indice['montana']['piezas'][nom] = [x, 1080, 184, 282]


solo = sys.argv[2:] or list(ESCENAS)
JS = RAIZ / 'src/lib/escenasParalello.json'
if JS.exists():
    indice = json.loads(JS.read_text())
for nom in solo:
    haz(nom, ESCENAS[nom])
    if nom == 'montana':
        huecos()
    print(nom, len(indice[nom]['focos']), 'focos', list(indice[nom]['piezas']))
JS.write_text(json.dumps(indice, separators=(',', ':')))
