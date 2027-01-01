"""Deja listas las láminas de 24 de «Amnesia» y las recorta: python3 scripts/actua-amnesia.py <carpeta con las láminas>
Arreglos a mano, sin volver a generar: caminata armada con los pasos buenos de dos láminas (sin el brazo de más de las poses de paso), cola del
lado que no era en el giro, brazo blanco y bolita en los audífonos de la pulsera."""
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

D = Path(sys.argv[1])
RAIZ = Path(__file__).resolve().parent.parent
lee = lambda f: np.asarray(Image.open(D / f'{f}.png').convert('RGBA')).copy()
guarda = lambda a, f: Image.fromarray(a).save(D / f'{f}.png', compress_level=1)
celda = lambda k, c=6: (slice(1080 * (k // c), 1080 * (k // c + 1)), slice(3840 // c * (k % c), 3840 // c * (k % c + 1)))
color = lambda a, q, tol: (np.abs(a[..., :3].astype(int) - q).max(-1) < tol) & (a[..., 3] > 200)


M = 100   # aire a cada lado: hay narices y colas que se salen de su celda


def saca(a, k, c=6):
    """el dibujo k completo (aunque se salga de su celda) en un lienzo de 1080 x (celda + 2 M)"""
    et, _ = nd.label(a[::4, ::4, 3] > 40)
    w = 3840 // c
    o = np.zeros((1080, w + 2 * M, 4), 'uint8')
    for i, s in enumerate(nd.find_objects(et)):
        cy, cx = (s[0].start + s[0].stop) * 2, (s[1].start + s[1].stop) * 2
        if (cy // 1080, cx // w) != (k // c, k % c) or max(s[0].stop - s[0].start, s[1].stop - s[1].start) < 20:
            continue
        y0, y1, x0, x1 = s[0].start * 4, min(s[0].stop * 4, a.shape[0]), s[1].start * 4, min(s[1].stop * 4, a.shape[1])
        m = np.kron(nd.binary_dilation(et[s] == i + 1), np.ones((4, 4), bool))[:y1 - y0, :x1 - x0]
        q = np.where(m[..., None], a[y0:y1, x0:x1], 0)
        Y, X = y0 - 1080 * (k // c), x0 - w * (k % c) + M
        o[Y:Y + y1 - y0, X:X + x1 - x0] = np.where(m[..., None], q, o[Y:Y + y1 - y0, X:X + x1 - x0])
    return o


def hoja(l):
    """lámina nueva de 6x2 con dibujos ya sacados"""
    w = l[0].shape[1]
    h = np.zeros((2160, w * 6, 4), 'uint8')
    for k, q in enumerate(l):
        h[1080 * (k // 6):1080 * (k // 6 + 1), w * (k % 6):w * (k % 6 + 1)] = q
    return h


def camisa(q):
    return nd.binary_dilation(nd.binary_opening((q[..., 1] > q[..., 0].astype(int) + 30) & (q[..., 3] > 200), iterations=2), iterations=9)


# --- caminata: 18 pasos de dos láminas, cada pierna con sus brazos. En las poses de paso el modelo dibujó un brazo de más
GRIS, VERDE, NARANJA = (172, 166, 164), (44, 160, 60), (250, 130, 45)
par = {1: lee('camina1'), 2: lee('camina2')}


def quita(q):
    """borra el brazo de más a la izquierda entre la camisa y la cadera (es el que sobra), con sus pulseras y su contorno"""
    a = q.astype(int)
    arriba = np.zeros(q.shape[:2], bool)
    arriba[440:800] = True
    piel = (np.abs(a[..., :3] - GRIS).max(-1) < 34) & (a[..., 3] > 200) & arriba
    pulso = (a[..., :3].max(-1) - a[..., :3].min(-1) > 90) & (a[..., 0] - a[..., 2] + a[..., 1] - a[..., 2] > 90) & (a[..., 3] > 200) & arriba & ((a[..., 0] > 215) | (a[..., 1] > a[..., 0] + 60))
    et, _ = nd.label(nd.binary_closing(piel | pulso, iterations=5) & arriba)
    l = [(nd.center_of_mass(et == i + 1)[1], i + 1) for i, t in enumerate(nd.find_objects(et)) if (et[t] == i + 1).sum() > 1500]
    m = et == min(l)[1]
    otro = nd.binary_opening((a[..., 3] > 200) & ~m & (a[..., :3].max(-1) > 52), iterations=2) | (et > 0) & ~m
    cerca = nd.distance_transform_edt(~m)
    fuera = m | (cerca < 16) & (nd.distance_transform_edt(~otro) > 9) & ~otro
    q[fuera] = 0
    return q


def manos(r):
    et, _ = nd.label(nd.binary_closing(color(r, GRIS, 40) | (np.arange(r.shape[0])[:, None] > 480) & (color(r, VERDE, 40) | color(r, NARANJA, 50)), iterations=6))
    return nd.binary_dilation(np.isin(et, [i + 1 for i, t in enumerate(nd.find_objects(et)) if 400 < (t[0].start + t[0].stop) / 2 < 800 and (et[t] == i + 1).sum() > 1200]), iterations=9)


def cambia_torso(q, r):
    """el dibujo q con la cabeza, la camisa y los brazos de r, unidos por el filo de la camisa"""
    cq, cr = camisa(q), camisa(r)
    fila = lambda m: np.where(m.any(1))[0]
    bajo = lambda m: fila(m)[-1]
    def cintura(z, m):
        y = bajo(m) - 40
        x = np.where(m[y])[0]
        return y, (x[0] + x[-1]) / 2
    (yq, xq), (yr, xr) = cintura(q, cq), cintura(r, cr)
    d = (int(round(yq - yr)), int(round(xq - xr)))
    cafe = lambda z: nd.binary_dilation(nd.binary_opening(color(z, (120, 74, 50), 34), iterations=3), iterations=9)
    arr = r.copy()
    arr[yr - 30:][~(camisa(r) | manos(r))[yr - 30:]] = 0
    arr = nd.shift(arr, (*d, 0), order=0)
    aba = q.copy()
    aba[~(cafe(q) | (np.arange(q.shape[0])[:, None] > yq + 60) & ~nd.binary_dilation(manos(q), iterations=6))] = 0
    al = arr[..., 3:] / 255
    return np.concatenate([arr[..., :3] * al + aba[..., :3] * (1 - al), np.maximum(arr[..., 3:], aba[..., 3:])], -1).astype('uint8')


CICLO = [(2, 1), (2, 2), (2, 3), (1, 5), (1, 6), (1, 7), (1, 8), (1, 9), (1, 11), (2, 4), (2, 5), (2, 6), (2, 7), (2, 8), (2, 9), (2, 10), (2, 11)]
paso = []
for l, k in CICLO:
    q = saca(par[l], k - 1)
    if (l, k) in ((1, 6), (1, 7), (2, 7), (2, 8)):
        q = quita(q)
    if (l, k) == (2, 9):
        q = cambia_torso(q, saca(par[2], 9))
    # la bocina de los audífonos es el ancla: la cabeza no brinca de un dibujo a otro
    et, _ = nd.label(nd.binary_opening(color(q, NARANJA, 40), iterations=6))
    i = np.argmax(np.bincount(et.ravel())[1:]) + 1
    paso.append(nd.shift(q, (0, int(round(M + 200 - nd.center_of_mass(et == i)[1])), 0), order=0))
guarda(hoja(paso[:12]), 'anda1')
guarda(hoja(paso[12:] + paso[:7]), 'anda2')

# --- giro: en el 9 la cola está del lado de la cara; el 10 tiene dos colas y se cambia por el 2 volteado
a = lee('casa2')
gira = [saca(a, k) for k in range(12)]
q = gira[8]
cafe = nd.binary_opening(color(q, (134, 86, 56), 30), iterations=3)
rosa = nd.binary_dilation(color(q, (240, 165, 178), 34), iterations=9)
rosa[:600] = False
for y in np.where(rosa.any(1))[0]:
    x = np.where(cafe[y])[0]
    if len(x):
        q[y, :max(0, x[0] - 9)][rosa[y, :max(0, x[0] - 9)]] = 0
gira[9] = gira[1][:, ::-1]
guarda(hoja(gira), 'oye')

# --- pulsera: el brazo de la primera lámina va del gris del otro brazo, y fuera la bolita de la segunda
a = lee('pulsera1')
gris = np.array([178, 174, 174])
for k in range(8):
    q = a[celda(k, 4)]
    claro = (q[..., :3].min(-1) > 205) & (q[..., 3] > 200)
    et, _ = nd.label(claro)
    for i, s in enumerate(nd.find_objects(et)):
        m = et[s] == i + 1
        y, x = s[0].start, s[1].start
        fila = 430 + (20 if k // 4 else 0)
        if m.sum() < 500 or s[1].start < 380 or s[1].stop > 690 or s[0].start < 360 or s[0].stop > 800:
            continue
        if np.median(q[s][m][:, :3].min(-1)) > 243:   # la pulsera blanca
            continue
        z = q[s]
        f = z[..., :3].astype(float)
        base = np.median(f[m], 0)
        m2 = nd.binary_dilation(m, iterations=3)
        f[m2] = np.clip(f[m2] * (gris / base), 0, 255)
        z[..., :3] = f.astype('uint8')
guarda(a, 'pulsera1b')
a = lee('pulsera2')
for k in range(8):
    q = a[celda(k, 4)]
    nar = color(q, (250, 130, 45), 45)
    y, x = np.where(nar)
    top = y.min()
    cx = int(np.median(x[y < top + 6]))
    q[:top - 9, cx - 60:cx + 60] = 0
guarda(a, 'pulsera2b')

# --- rayones: párpados de la paloma que se salen de la cabeza y una mancha junto a la escoba
def borra(f, *pol):
    a = Image.fromarray(lee(f))
    m = Image.new('L', a.size, 255)
    for q in pol:
        ImageDraw.Draw(m).polygon(q, fill=0)
    o = np.asarray(a).copy()
    o[..., 3] = np.minimum(o[..., 3], np.asarray(m))
    guarda(o, f + 'b')


borra('palanca1', [(1093, 1255), (1115, 1246), (1115, 1290), (1111, 1291), (1099, 1292), (1098, 1277), (1096, 1263)],
      [(1699, 1231), (1726, 1215), (1726, 1266), (1714, 1270), (1708, 1270), (1706, 1253), (1704, 1243)])
borra('barre12', [(1440, 806), (1449, 807), (1468, 826), (1471, 827), (1470, 840), (1463, 841), (1449, 846), (1440, 858)])

P = lambda *h: ','.join(str(D / f'{x.split("@")[0]}.png') + ('@' + x.split('@')[1] if '@' in x else '') for x in h)
subprocess.run([sys.executable, RAIZ / 'scripts/hojas-24.py', RAIZ / 'src/lib/actuaAmnesia.json', RAIZ / 'public/assets/elenco/actua',
                'baile=' + P('baile1', 'baile2'), 'palanca=' + P('palanca1b@1+2+4+5+6+7+8+9+10+11+12', 'palanca2'), 'lata=' + P('lata1', 'lata2'), 'clava=' + P('clava1', 'clava2'),
                'mezcla=' + P('mezcla1', 'mezcla2'), 'anda=' + P('anda1', 'anda2@1+2+3+4+5') + ':suelto', 'oye=' + P('oye') + ':suelto',
                'pulsera=' + P('pulsera1b', 'pulsera2b') + ':pies:4', 'bano=' + P('ellas@1+2+3+4+5+6'), 'barre=' + P('barre12b'), 'cable=' + P('ellas@7+8+9+10+11+12')], check=True)
