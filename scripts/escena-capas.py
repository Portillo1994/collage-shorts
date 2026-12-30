"""Separa una escena pintada en tres capas para meter personajes: lejos (cielo), medio (con el cielo transparente) y frente (plantas).
    python3 scripts/escena-capas.py escena.png public/assets/escena-festival
Coordenadas de la escena a 2000 px. Rellena lo que tapaba cada capa y afina el contorno para poder acercar la cámara."""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

G = 3000
E = G / 2000
sal = Path(sys.argv[2])
sal.mkdir(parents=True, exist_ok=True)
im = Image.open(sys.argv[1]).convert('RGB').resize((G, G), Image.LANCZOS)
a = np.asarray(im).astype(np.float32)
R, V, B = a[..., 0], a[..., 1], a[..., 2]
yy, xx = np.mgrid[:G, :G].astype(np.float32) / E


def zona(p):
    z = Image.new('L', (G, G))
    ImageDraw.Draw(z).polygon([(x * E, y * E) for x, y in p], fill=255)
    return np.asarray(z) > 0


def rellena(img, falta, suave):
    """copia lo más cercano y lo difumina"""
    i = nd.distance_transform_edt(falta, return_distances=False, return_indices=True)
    r = img[i[0], i[1]]
    for c in range(3):
        r[..., c] = np.where(falta, nd.gaussian_filter(r[..., c], suave), img[..., c])
    return r


# ---- lejos: los morados y azules que se tocan con el cielo
cielo = (B > 150) & (B > R + 32) & (B > V + 42) & (V > 25)
SEM = [(600, 60), (100, 230), (540, 600), (560, 850), (450, 1000), (700, 1000), (1000, 330), (1650, 250), (1890, 250), (1940, 700), (1890, 860), (1900, 900), (1530, 130)]
n, k = nd.label(nd.binary_erosion(cielo, iterations=1))
ids = {int(n[int(y * E), int(x * E)]) for x, y in SEM} - {0}
lejos = nd.binary_dilation(np.isin(n, list(ids)), iterations=2)
# luna, estrellas y otras islas dentro del cielo
isl, k = nd.label(~lejos)
tam = nd.sum(~lejos, isl, range(k + 1))
borde = set(np.unique(np.r_[isl[0], isl[-1], isl[:, 0], isl[:, -1]]))
lejos |= np.isin(isl, [i for i in range(1, k + 1) if i not in borde and tam[i] < 90000 and nd.center_of_mass(isl == i)[0] < 700 * E]) if k < 400 else False
# hongos lejanos: van enteros al fondo (menos el poste que pasa enfrente)
hongos = zona([(505, 1060), (590, 1055), (616, 1030), (700, 1000), (770, 1005), (838, 1060), (838, 1125), (735, 1148), (620, 1150), (520, 1150)]) | zona([(1920, 790), (2000, 740), (2000, 860), (1925, 860)])
lejos |= hongos & ~((xx > 593) & (xx < 615))

# ---- frente: plantas y piedra de abajo
izq = zona([(0, 1570), (150, 1600), (235, 1620), (240, 1690), (370, 1690), (380, 1740), (400, 1740), (500, 1670), (630, 1690), (640, 1810), (740, 1880), (800, 1950), (800, 2000), (0, 2000)])
der = zona([(1120, 2000), (1180, 1890), (1270, 1865), (1330, 1880), (1320, 1760), (1480, 1700), (1590, 1750), (1570, 1700), (1700, 1675), (1800, 1700), (1905, 1610), (1925, 1650), (2000, 1580), (2000, 2000)])
camino = (R > 200) & (V > 110) & (V < 200) & (B < 175)
charco = (np.abs(R - 185) < 28) & (np.abs(V - 108) < 24) & (np.abs(B - 180) < 26) & (yy < 1790)
verde = (V > R + 25) & (V > B + 12) & ~((V > 175) & (B > 150) & (R < 110))
pl = nd.binary_opening(~(camino | charco | verde), iterations=2)
frente = {}
for nom, z in (('izq', izq), ('der', der)):
    m, k = nd.label(pl & z)
    t = nd.sum(pl & z, m, range(k + 1))
    m = np.isin(m, [i for i in range(1, k + 1) if t[i] > 12000])
    g = nd.binary_dilation(nd.binary_erosion(m, iterations=9, border_value=1), iterations=13)  # quita rayas sueltas
    m &= g
    frente[nom] = nd.binary_fill_holes(nd.binary_closing(np.pad(m, 6, mode='edge'), iterations=3))[6:-6, 6:-6]
todo = frente['izq'] | frente['der']


def guarda(nom, img, alfa=None, cal=90):
    x = np.clip(img, 0, 255).astype(np.uint8)
    if alfa is not None:
        x = np.dstack([x, np.clip(nd.gaussian_filter(alfa.astype(np.float32), 0.9) * 255, 0, 255).astype(np.uint8)])
    Image.fromarray(x).save(sal / nom, quality=cal, method=4)


# contorno más firme al agrandar
nit = a + 0.7 * (a - np.dstack([nd.gaussian_filter(a[..., c], 1.6) for c in range(3)]))
guarda('lejos.webp', rellena(nit, ~nd.binary_erosion(lejos, iterations=3), 14))

# lo que tapaban las plantas: camino arriba, loma abajo
piso = nit.copy()
# el suelo de abajo se vuelve a pintar entero: camino liso cerca de las plantas y dos lomas
limpio = ~(nd.binary_dilation(todo, iterations=14) | ((yy > 1722) & (xx < 960) & ~((xx > 770) & (yy < 1766))) | ((yy > 1790) & (xx >= 940)))
linea = np.where(xx < 965, np.interp(xx, [0, 200, 420, 560, 700, 800, 965], [1752, 1740, 1736, 1739, 1757, 1781, 1842]), np.interp(xx, [965, 1100, 1300, 1500, 1700, 2000], [1842, 1824, 1814, 1808, 1808, 1816]))
linea = nd.gaussian_filter1d(linea, 30, axis=1)
fila = {}
for nom, m in (('camino', camino), ('verde', verde & (V < 235))):
    q = np.array([np.median(a[y][m[y] & limpio[y]], 0) if (m[y] & limpio[y]).sum() > 40 else [np.nan] * 3 for y in range(G)])
    ok = np.where(~np.isnan(q[:, 0]))[0]
    fila[nom] = np.dstack([np.interp(np.arange(G), ok, nd.gaussian_filter1d(q[ok, c], 12)) for c in range(3)])[0]
falta = ~limpio
d = yy - linea
for c in range(3):
    v = np.where(d < 0, fila['camino'][:, c][:, None], np.where(d < 6, [16, 92, 96][c], np.where(d < 60, [117, 219, 115][c], [50, 172, 122][c])))
    piso[..., c] = np.where(falta, v, piso[..., c])
guarda('medio.webp', piso, ~nd.binary_erosion(lejos, iterations=1))
for nom, m in frente.items():
    x0 = 0 if nom == 'izq' else round(1100 * E)
    x1 = round(820 * E) if nom == 'izq' else G
    y0 = round(1560 * E)
    guarda(f'frente-{nom}.webp', nit[y0:, x0:x1], nd.binary_erosion(m, iterations=1, border_value=1)[y0:, x0:x1])

# lo que pasa por delante del personaje en la escalera y el escenario
TAPA = [
    # barandal de madera y sus tres postes
    [(743, 1252), (943, 1084), (957, 1083), (957, 1101), (760, 1268), (745, 1268)], [(747, 1258), (780, 1240), (779, 1324), (747, 1324)], [(841, 1180), (868, 1160), (867, 1260), (841, 1260)], [(932, 1100), (958, 1090), (956, 1182), (931, 1182)],
    # raíz del árbol y orilla de la tarima
    [(724, 1489), (743, 1443), (774, 1404), (806, 1364), (835, 1324), (861, 1295), (883, 1265), (901, 1254), (960, 1238), (1090, 1232), (1215, 1229), (1560, 1229), (1560, 1500), (724, 1500)],
    # barandal morado y postes
    [(914, 1187), (980, 1169), (1089, 1165), (1216, 1167), (1214, 1191), (1089, 1189), (984, 1195), (915, 1205)], [(916, 1200), (939, 1196), (937, 1248), (916, 1250)], [(980, 1190), (1005, 1188), (1002, 1238), (978, 1238)], [(1078, 1186), (1102, 1186), (1100, 1234), (1077, 1234)], [(1143, 1186), (1164, 1186), (1163, 1234), (1141, 1234)],
    # bocinas y consola
    [(1046, 1172), (1062, 995), (1163, 998), (1204, 1014), (1204, 1240), (1040, 1240)], [(1545, 1172), (1555, 1009), (1658, 986), (1668, 1014), (1669, 1240), (1545, 1240)],
    [(1185, 1240), (1186, 1137), (1213, 1119), (1222, 1108), (1245, 1103), (1290, 1102), (1318, 1108), (1328, 1113), (1341, 1113), (1341, 1103), (1358, 1103), (1358, 1112), (1379, 1112), (1379, 1103), (1395, 1103), (1395, 1112), (1412, 1111), (1435, 1103), (1490, 1102), (1511, 1109), (1518, 1112), (1539, 1112), (1549, 1140), (1549, 1240)],
]
tapa = np.zeros((G, G), bool)
for p in TAPA:
    tapa |= zona(p)
c0, f0, c1, f1 = [round(v * E) for v in (700, 960, 1700, 1500)]
guarda('tapa.webp', nit[f0:f1, c0:c1], tapa[f0:f1, c0:c1])

# focos de las guirnaldas
f = (R > 245) & (V > 225) & (B > 120) & (B < 215)
m, k = nd.label(nd.binary_opening(f, iterations=2))
F = []
for i, s in enumerate(nd.find_objects(m), 1):
    h, w = s[0].stop - s[0].start, s[1].stop - s[1].start
    r = (h + w) / 4 / E
    if 4 < r < 17 and 0.7 < h / w < 1.4 and (m[s] == i).mean() > 0.62:
        F.append([round((s[1].start + w / 2) / E), round((s[0].start + h / 2) / E), round(r, 1)])
print(len(F), json.dumps(F).replace(' ', ''))
