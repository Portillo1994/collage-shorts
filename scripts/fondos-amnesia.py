"""Separa los fondos pintados de Amnesia (serie Zamna) en capas y recorta los objetos sueltos.
    python3 scripts/fondos-amnesia.py <carpeta con noche.png dia.png tulum.png cabina.png camino.png cosas-ibiza.png cosas-tulum.png> [escena …]
Salida: public/assets/amnesia/<escena>-<capa>.webp y src/lib/fondosAmnesia.json: {nombre: [x, y, ancho, alto]} en unidades de la pintura
(1440 de lado; el camino y las láminas de objetos, 1920 de ancho). Los contornos se marcan a ±7 unidades: el corte cae solo en la línea negra."""
import json
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

RAIZ = Path(__file__).resolve().parent.parent
DE = Path(sys.argv[1])
SAL = RAIZ / 'public/assets/amnesia'
JS = RAIZ / 'src/lib/fondosAmnesia.json'
K = 2   # px de la pintura por unidad

CASA = [(-9, 1003), (0, 930), (8, 922), (13, 640), (22, 622), (43, 618), (43, 404), (55, 400), (67, 404), (67, 632), (100, 632), (137, 636), (143, 640), (143, 505)]
ESCENAS = {
    'noche': {'casa': CASA + [(258, 500), (275, 483), (370, 478), (368, 462), (383, 455), (383, 412), (402, 405), (425, 409), (432, 424), (1152, 425), (1160, 408), (1185, 405), (1204, 412), (1204, 455), (1230, 460), (1290, 449), (1332, 460), (1372, 465),
        (1376, 498), (1396, 512), (1396, 372), (1408, 367), (1420, 372), (1420, 580), (1449, 600), (1449, 660), (1424, 672), (1420, 780), (1430, 900), (1432, 1003)],
        'focos': [[(60, 415), (200, 455), (300, 445), (390, 410), (390, 460), (300, 480), (200, 490), (60, 460)], [(425, 420), (580, 445), (797, 398), (985, 440), (1000, 430), (1200, 430), (1200, 475), (425, 475)], [(1200, 430), (1320, 420), (1400, 380), (1400, 420), (1320, 450), (1200, 470)]]},
    'dia': {'casa': [(x, y + 12 if y > 1000 else y) for x, y in CASA] + [(250, 502), (285, 482), (368, 480), (368, 462), (383, 455), (383, 412), (402, 405), (425, 409), (432, 425), (1152, 425), (1160, 408), (1185, 405), (1204, 412), (1205, 458), (1216, 464), (1218, 478), (1338, 480), (1345, 471), (1374, 473),
        (1377, 548), (1395, 556), (1395, 372), (1407, 367), (1419, 372), (1419, 652), (1424, 662), (1430, 900), (1432, 1015), (1003, 1015), (1003, 1038), (925, 1024), (925, 1014), (747, 1014), (747, 1024), (680, 1039), (680, 1016)]},
    'tulum': {
        'arbolI': [(-9, 1019), (-9, -9), (500, -9), (492, 60), (440, 75), (400, 62), (330, 62), (318, 50), (270, 75), (268, 130), (245, 130), (240, 78), (222, 80), (222, 220), (190, 225), (190, 318), (160, 318), (138, 280), (138, 180), (112, 232), (128, 240), (122, 440), (112, 640), (116, 730), (122, 815), (140, 850), (200, 912), (206, 940), (168, 940), (150, 965), (130, 1019)],
        'arbolD': [(1449, 1019), (1449, -9), (1100, -9), (1112, 65), (1150, 90), (1180, 60), (1230, 55), (1245, 80), (1250, 200), (1262, 370), (1282, 370), (1282, 290), (1296, 290), (1298, 150), (1322, 185), (1318, 230), (1322, 420), (1326, 640), (1322, 790), (1312, 838), (1295, 860), (1245, 912), (1240, 925), (1272, 940), (1292, 965), (1312, 1019)],
        'mesa': [(466, 926), (466, 820), (454, 815), (454, 795), (468, 788), (505, 790), (510, 768), (540, 757), (590, 755), (596, 748), (636, 752), (642, 790), (656, 790), (656, 768), (672, 758), (764, 758), (776, 768), (776, 790), (788, 790), (788, 768), (820, 757), (868, 755), (874, 748), (912, 752), (920, 772), (920, 788), (968, 788), (980, 795), (980, 815), (972, 820), (972, 926), (934, 926), (934, 920), (502, 920), (502, 926)],
        'tarima': [(130, 1021), (130, 985), (148, 985), (148, 958), (166, 958), (166, 930), (205, 922), (120, 852), (138, 850), (138, 465), (120, 462), (120, 450), (140, 446), (140, 418), (154, 418), (154, 444), (216, 438), (216, 424), (230, 424), (230, 436), (248, 436), (248, 448), (230, 456), (230, 596), (330, 582), (300, 545), (262, 488), (366, 492), (312, 402), (430, 430), (402, 316), (490, 370), (506, 262), (578, 350), (597, 218), (660, 335), (720, 158), (778, 335), (846, 216), (864, 350), (936, 264), (948, 370), (1036, 316), (1010, 430), (1130, 402), (1075, 492), (1180, 488), (1142, 545), (1110, 582), (1208, 594), (1206, 456), (1186, 448), (1186, 436), (1206, 436), (1206, 424), (1220, 424), (1220, 440), (1288, 446), (1288, 418), (1300, 418), (1300, 450), (1318, 454), (1318, 464), (1302, 464), (1302, 850), (1240, 922), (1272, 930), (1272, 958), (1292, 958), (1292, 985), (1313, 985), (1313, 1021)],
        'hueco': [(372, 915), (372, 775), (352, 770), (352, 752), (372, 690), (420, 610), (480, 545), (560, 500), (640, 476), (720, 470), (800, 476), (880, 505), (960, 555), (1010, 610), (1060, 690), (1088, 752), (1088, 770), (1070, 775), (1070, 915), (985, 920), (985, 790), (455, 790), (455, 920)]},
    'cabina': {'mesa': [(-9, 1449), (-9, 858), (14, 850), (20, 836), (48, 830), (160, 832), (202, 850), (204, 884), (212, 906), (232, 893), (258, 893), (300, 884), (400, 884), (455, 892), (455, 868), (478, 864), (498, 870), (498, 892), (520, 896), (520, 950), (640, 951), (764, 950), (764, 896), (790, 892), (830, 884), (930, 884), (984, 892), (984, 868), (1006, 864), (1028, 870), (1028, 890), (1048, 896), (1062, 896), (1064, 888), (1086, 888), (1086, 876), (1194, 876), (1196, 888), (1206, 890), (1220, 924), (1240, 926), (1276, 944), (1274, 874), (1312, 872), (1326, 834), (1340, 836), (1328, 876), (1332, 880), (1330, 940), (1342, 938), (1392, 936), (1388, 850), (1372, 780), (1350, 740), (1312, 728), (1318, 742), (1334, 772), (1328, 818), (1220, 776), (1216, 768), (1240, 742), (1282, 734), (1300, 718), (1330, 708), (1372, 726), (1398, 780), (1410, 860), (1410, 934), (1449, 942), (1449, 1449)]},
    'camino': {
        'barda': [(-9, 747), (-9, 603), (1929, 603), (1929, 747)],
        'campo': [(-9, 610), (-9, 418), (30, 404), (90, 404), (140, 425), (165, 480), (150, 520), (112, 540), (110, 552), (160, 540), (186, 560), (188, 470), (196, 466), (196, 394), (204, 394), (204, 468), (230, 466), (230, 432), (300, 424), (304, 400), (320, 402), (556, 402), (562, 420), (600, 415), (634, 440), (634, 392), (644, 392), (644, 440), (654, 470), (650, 545), (690, 545), (712, 570), (790, 562), (770, 540), (700, 535), (676, 505), (690, 465), (740, 440), (800, 428), (870, 440), (925, 490), (915, 530), (850, 545), (880, 556), (935, 556), (948, 470), (960, 410), (900, 362), (820, 350), (794, 312), (830, 275), (900, 250), (990, 238), (1090, 256), (1160, 295), (1160, 330), (1090, 360), (1010, 395), (990, 440), (986, 540), (1060, 545), (1072, 515), (1022, 500), (1030, 465), (1080, 450), (1140, 470), (1160, 470), (1200, 425), (1280, 402), (1360, 430), (1385, 480), (1350, 510), (1300, 525), (1410, 520), (1415, 485), (1450, 474), (1476, 490), (1480, 445), (1540, 425), (1610, 440), (1626, 480), (1600, 505), (1570, 520), (1660, 515), (1630, 485), (1650, 465), (1700, 458), (1732, 480), (1720, 505), (1735, 510), (1752, 420), (1700, 370), (1600, 350), (1592, 320), (1640, 285), (1740, 258), (1860, 275), (1929, 310), (1929, 610)]},
}
# objetos sueltos: hoja → nombres en orden (5 por fila)
COSAS = {'cosas-ibiza': ['mesita', 'olivo', 'cabinita', 'bocina', 'agave', 'pilar', 'escalera', 'obra', 'bugambilia', 'cajas'],
         'cosas-tulum': ['palma', 'palma2', 'barra', 'farol', 'ceiba', 'hojas', 'lianas', 'tronco', 'mata', 'carpa']}


def luz(im):
    return (im[..., :3] @ np.array([0.3, 0.59, 0.11])).astype(np.float32)


def corta(im, pts, band=7):
    """máscara del objeto: el borde se acomoda a la línea negra más cercana al contorno marcado"""
    h, w = im.shape[:2]
    m = Image.new('L', (w + 40, h + 40), 0)
    ImageDraw.Draw(m).polygon([(x * K + 20, y * K + 20) for x, y in pts], fill=255)
    m = np.asarray(m) > 0
    d = np.where(m, nd.distance_transform_edt(m), -nd.distance_transform_edt(~m))[20:-20, 20:-20]
    L = luz(im)
    marca = np.zeros((h, w), np.int16)
    marca[d > band * K] = 1
    marca[d < -band * K] = 2
    # lo delgado que se borró al angostar vuelve a entrar por su eje
    marca[(d > 0) & (d >= nd.maximum_filter(d, 5) - 0.01) & (d > 2)] = 1
    r = nd.watershed_ift(np.clip(255 - L, 0, 255).astype(np.uint8), marca, np.ones((3, 3), int)) == 1
    return r | ((L < 34) & nd.binary_dilation(r, iterations=3) & (d > -band * K))


def rellena(im, hueco):
    """lo que tapaba el objeto se inventa reflejando lo que hay al lado"""
    hueco = nd.binary_dilation(hueco, iterations=3)
    d, (iy, ix) = nd.distance_transform_edt(hueco, return_indices=True)
    h, w = hueco.shape
    yy, xx = np.mgrid[:h, :w]
    ry, rx = np.clip(2 * iy - yy, 0, h - 1), np.clip(2 * ix - xx, 0, w - 1)
    malo = hueco[ry, rx]
    ry, rx = np.where(malo, iy, ry), np.where(malo, ix, rx)
    o = im.copy()
    o[hueco] = im[ry[hueco], rx[hueco]]
    return o, d


tri = lambda x, a: np.abs((x + a) % (2 * a) - a)
R, V, A = (lambda im, i=i: im[..., i].astype(int) for i in range(3))


def hondo(im, m, col, desde=40):
    """rellena; lo que queda muy adentro va de un solo color (nunca se alcanza a ver)"""
    o, d = rellena(im, m)
    o[d > desde * K] = col
    return o


def guarda(nom, im, m, medidas, q=90):
    a = np.clip(nd.gaussian_filter(m.astype(np.float32), 0.7) * 255, 0, 255).astype(np.uint8)
    ys, xs = np.where(a > 8)
    x0, y0, x1, y1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
    # el color se corre un poco hacia afuera para que la orilla no traiga el fondo
    _, (iy, ix) = nd.distance_transform_edt(~m, return_indices=True)
    c = im[iy, ix]
    Image.fromarray(np.dstack([c, a])[y0:y1, x0:x1]).save(SAL / f'{nom}.webp', quality=q, method=5)
    medidas[nom] = [int(x0) / K, int(y0) / K, int(x1 - x0) / K, int(y1 - y0) / K]


def escena(nom):
    M = {}
    if nom in COSAS:
        im = np.asarray(Image.open(DE / f'{nom}.png').convert('RGBA'))
        lab, _ = nd.label(nd.binary_dilation(im[..., 3] > 40, iterations=9))
        cajas = nd.find_objects(lab)
        for i, c in enumerate(COSAS[nom]):
            cx, cy = (i % 5 + 0.5) * im.shape[1] / 5, (i // 5 + 0.5) * im.shape[0] / 2
            v = [k + 1 for k, s in enumerate(cajas) if abs((s[1].start + s[1].stop) / 2 - cx) < im.shape[1] / 10 and abs((s[0].start + s[0].stop) / 2 - cy) < im.shape[0] / 4]
            m = np.isin(lab, v) & (im[..., 3] > 0)
            ys, xs = np.where(m)
            s = np.s_[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
            o = im[s].copy()
            o[..., 3] = np.where(m[s], o[..., 3], 0)
            Image.fromarray(o).save(SAL / f'{c}.webp', quality=90, method=5)
            M[c] = [0, 0, o.shape[1] / K, o.shape[0] / K]
        return M
    im = np.asarray(Image.open(DE / f'{nom}.png').convert('RGB'))
    z = ESCENAS[nom]
    h, w = im.shape[:2]
    y = np.arange(h)[:, None] / K
    todo = np.ones((h, w), bool)
    if nom in ('noche', 'dia'):
        casa = corta(im, z['casa'])
        for f in z.get('focos', []):
            m = Image.new('L', (w, h), 0)
            ImageDraw.Draw(m).polygon([(a * K, b * K) for a, b in f], fill=255)
            casa |= nd.binary_dilation((luz(im) > 100) & (np.asarray(m) > 0), iterations=3)
        guarda(f'{nom}-casa', im, casa, M)
        guarda(f'{nom}-lejos', hondo(im, casa | (y > 990), (38, 45, 78) if nom == 'noche' else (92, 104, 52)), todo & (y < 990), M, 86)
    elif nom == 'tulum':
        arb = {k: corta(im, z[k]) for k in ('arbolI', 'arbolD')}
        mesa = corta(im, z['mesa'], 4)
        tar = corta(im, z['tarima'], 6)
        hueco = corta(im, z['hueco'], 10)
        verde = (V(im) > R(im) + 14) & (A(im) > R(im) + 14)
        mesa &= ~(verde & (y < 792))
        ambos = arb['arbolI'] | arb['arbolD']
        guarda('tulum-mesa', im, mesa, M)
        sin, _ = rellena(im, ambos | mesa)
        hoyo = nd.binary_dilation(hueco, iterations=32)
        guarda('tulum-tarima', sin, (tar & ~hueco & ~mesa & ~(hoyo & verde)) | (mesa & (y > 905)), M)
        # la selva sin escenario: donde había algo, se copia la selva que se ve por el arco
        cerca = nd.binary_dilation(tar & ~hueco, iterations=90)
        calido = (R(im) > V(im) + 22) & (R(im) > A(im) + 4)
        hoyo = nd.binary_dilation((tar & ~hueco) | ambos | mesa | (y > 905) | (cerca & (calido | (luz(im) < 34))), iterations=6)
        o, _ = rellena(im, hoyo)
        yy, xx = np.mgrid[:h, :w] // 1
        copia = im[(565 * K + tri(yy - 300 * K, 178 * K)).astype(int), (525 * K + tri(xx, 400 * K)).astype(int)]
        # las copas se redondean con arcos y su línea negra; arriba de ellas, cielo limpio
        copas = np.zeros((h, w), bool)
        rng = np.random.default_rng(4)
        for cx in range(-30, 1480, 38):
            cy, rr = 318 - 34 * abs(np.sin(cx / 118)) + rng.uniform(-8, 8), rng.uniform(34, 52)
            copas |= ((xx / K - cx) ** 2 + ((yy / K - cy) * 1.25) ** 2) < rr ** 2
        copas |= yy > 318 * K
        orilla = copas & ~nd.binary_erosion(copas, iterations=4) & (yy < 318 * K)
        copia[orilla] = (10, 22, 34)
        cielo = np.array([27, 24, 82], np.uint8)
        limpio = hoyo | ((yy < 330 * K) & nd.binary_dilation(ambos, iterations=60))
        o = np.where((limpio & ~copas)[..., None], cielo, np.where((limpio & copas)[..., None], copia, o)).astype(np.uint8)
        # basura suelta en el cielo: todo lo que no sea estrella
        raro = nd.binary_opening((np.abs(o.astype(int) - cielo).sum(2) > 45) & (yy < 215 * K), iterations=3)
        lab, k = nd.label(nd.binary_dilation(raro, iterations=5))
        for i, c in enumerate(nd.find_objects(lab), 1):
            if c[0].stop < 212 * K:
                o[c][lab[c] == i] = cielo
        guarda('tulum-lejos', o, todo & (y < 1000), M, 86)
    elif nom == 'cabina':
        m = corta(im, z['mesa'], 5)
        guarda('cabina-mesa', im, m, M)
        hoyo = nd.binary_dilation(m, iterations=16)
        o, _ = rellena(im, hoyo)
        xx = np.arange(w)[None] / K
        # pared y piso: el color liso de alrededor, sin líneas, difuminado hacia adentro
        liso = ~hoyo & (luz(im) > 95)
        for x0, x1, y0 in ((0, 716, 822), (790, 1378, 790)):
            z4 = np.s_[y0 * K - 200::4, x0 * K:x1 * K:4]
            bien = (liso & (y > y0))[z4].astype(np.float32)
            peso = nd.gaussian_filter(bien, 45) + 1e-5
            c = np.dstack([nd.zoom(nd.gaussian_filter(im[z4][..., k] * bien, 45) / peso, 4, order=1) for k in range(3)])
            q = np.s_[y0 * K - 200:h, x0 * K:x1 * K]
            c = c[:h - y0 * K + 200, :(x1 - x0) * K]
            mm = hoyo[q][:c.shape[0], :c.shape[1]]
            o[q][:c.shape[0], :c.shape[1]][mm] = np.clip(c[mm], 0, 255)
        guarda('cabina-lejos', o, todo & (y < 1060), M, 86)
    else:
        barda = corta(im, z['barda'])
        campo = corta(im, z['campo']) & ~barda
        # cielo, mar y cerro que se ven entre las ramas no son del campo
        xx = np.arange(w)[None] / K
        lum = luz(im)
        azul = (A(im) > R(im) * 1.35) & (A(im) > V(im) * 1.3) & (lum > 26)
        # el tronco también es morado: solo cuenta lo que es mucho más vivo que él
        rosa = (np.maximum(R(im), A(im)) > V(im) * 1.95) & (lum > 45) & (y < 400)
        libre = (y < 520) & ~((xx > 180) & (xx < 662) & (y > 395)) & (azul | rosa)
        campo &= ~nd.binary_dilation(nd.binary_opening(libre, iterations=1), iterations=2)
        lab, _ = nd.label(campo)
        campo &= np.bincount(lab.ravel())[lab] > 900
        guarda('camino-barda', im, barda, M)
        guarda('camino-campo', rellena(im, barda | (y > 600))[0], (campo | (barda & (y < 680))), M)
        hoyo = nd.binary_dilation(campo | barda | (y > 560), iterations=18)
        hoyo[382 * K:, 170 * K:668 * K] = True   # los focos de la casa
        o = im.copy()
        for f in range(h):   # cielo y mar van en franjas: cada renglón se completa con lo de los lados
            q = hoyo[f]
            if q.any() and not q.all():
                o[f] = im[f][nd.distance_transform_edt(q, return_distances=False, return_indices=True)[0]]
        # loma cercana pintada encima: tapa lo que hubo que inventar
        xx = np.arange(w)[None] / K
        loma = 370 + 56 * np.clip((xx - 700) / 200, 0, 1) - 34 * np.clip((xx - 1270) / 200, 0, 1) + 7 * np.sin(xx / 53) + 3 * np.sin(xx / 14)
        for k in range(3):
            loma = nd.uniform_filter1d(loma, 60, axis=1, mode='nearest') + (0 if k else 2.5 * np.sin(xx / 9))
        o = np.where((y > loma)[..., None], np.array([37, 42, 82], np.uint8), o)
        o = np.where((np.abs(y - loma) < 1.1)[..., None], np.array([14, 15, 38], np.uint8), o).astype(np.uint8)
        guarda('camino-lejos', o, todo & (y < 700), M, 86)
    return M


if __name__ == '__main__':
    SAL.mkdir(parents=True, exist_ok=True)
    cual = sys.argv[2:] or [*ESCENAS, *COSAS]
    d = json.loads(JS.read_text()) if JS.exists() else {}
    with ProcessPoolExecutor(4) as ex:
        for m in ex.map(escena, cual):
            d.update(m)
    JS.write_text(json.dumps(d, separators=(',', ':')) + '\n')
    print(json.dumps(d))
