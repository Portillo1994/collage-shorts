"""Deja listas las láminas de 24 de «Amnesia» y las recorta: python3 scripts/actua-amnesia.py <carpeta con las láminas>
Arreglos a mano, sin volver a generar: caminata armada con los pasos buenos de dos láminas (cabeza de 3/4 sobre el cuerpo de la otra), cola del
lado que no era en el giro, brazo blanco y bolita en los audífonos de la pulsera."""
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image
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


# --- caminata: 11 pasos. Los 4 primeros llevan el cuerpo de casa1b y la cabeza de casa1
c, b = lee('casa1'), lee('casa1b')
paso = []
# esquina de la quijada con el cuello (x, y dentro de la celda), medida a mano: cuerpo y cabeza
for k, (pu, pa) in enumerate([((420, 436), (442, 418)), ((425, 438), (438, 422)), ((418, 472), (442, 447)), ((425, 435), (435, 425))]):
    cu, ca = saca(b, k), saca(c, k)
    ca[camisa(ca)] = 0
    ca[pa[1] + 13:] = 0
    o = nd.shift(ca, (pu[1] - pa[1], pu[0] - pa[0], 0), order=0)
    m = camisa(cu)
    m[pu[1] + 3:] = True
    al = cu[..., 3:] / 255 * m[..., None]
    o = np.concatenate([o[..., :3] * (1 - al) + cu[..., :3] * al, np.maximum(o[..., 3:], al * 255)], -1).astype('uint8')
    # la rendija entre la cabeza y el cuello de la camisa se cierra con el color de al lado
    lleno = o[..., 3] > 200
    caja = np.zeros_like(lleno)
    caja[pu[1] - 40:pu[1] + 25, pu[0] - 110:pu[0] + 25] = True
    hueco = nd.binary_closing(lleno, iterations=9) & ~lleno & caja
    iy, ix = nd.distance_transform_edt(~lleno, return_distances=False, return_indices=True)
    o[hueco] = o[iy[hueco], ix[hueco]]
    paso.append(o)
paso += [saca(c, k - 1) for k in (11, 6, 7, 8, 9, 10, 5)]
guarda(hoja(paso + paso[:1]), 'anda')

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

P = lambda *h: ','.join(str(D / f'{x.split("@")[0]}.png') + ('@' + x.split('@')[1] if '@' in x else '') for x in h)
subprocess.run([sys.executable, RAIZ / 'scripts/hojas-24.py', RAIZ / 'src/lib/actuaAmnesia.json', RAIZ / 'public/assets/elenco/actua',
                'baile=' + P('baile1', 'baile2'), 'palanca=' + P('palanca1@1+2+4+5+6+7+8+9+10+11+12', 'palanca2'), 'lata=' + P('lata1', 'lata2'), 'clava=' + P('clava1', 'clava2'),
                'mezcla=' + P('mezcla1', 'mezcla2'), 'anda=' + P('anda@1+2+3+4+5+6+7+8+9+10+11') + ':suelto', 'oye=' + P('oye') + ':suelto',
                'pulsera=' + P('pulsera1b', 'pulsera2b') + ':pies:4', 'bano=' + P('empleados@1+2+3+4'), 'barre=' + P('empleados@5+6+7+8'), 'cable=' + P('empleados@9+10+11+12')], check=True)
