"""Recorta las hojas de actuación de «El pescado de Moctezuma» y las deja alineadas: todos los dibujos de un personaje en el mismo lienzo, con los pies en el mismo punto.
    python3 scripts/hojas-historia.py <carpeta con guaj1.png guaj2.png guaj3.png pel.png pel2.png pel3.png jes.png jes3.png sol.png sol2.png sol3.png fre1.png fre2.png cosas.png>
Salida: public/assets/elenco-historia/<personaje>/<n>.webp, public/assets/pescado/<cosa>.webp y src/lib/hojasHistoria.json
({personaje: {w, h, cx, piso, n}} y {cosas: {nombre: [ancho, alto]}}), todo en px de la lámina."""
import json
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

RAIZ = Path(__file__).resolve().parent.parent
DE = Path(sys.argv[1])
# personaje → [(hoja, [dibujos que se usan, en orden])]. De las hojas de «intermedios» solo entran los que no repiten a su clave.
PLAN = {
    'guajolote': [('guaj1', range(1, 13)), ('guaj2', range(1, 13)), ('guaj3', range(5, 13))],
    'pelicano': [('pel', [1, 2, 3]), ('pel2', [3, 4]), ('pel', [5]), ('pel2', [5]), ('pel', [6]), ('pel2', [6]), ('pel', [7, 8, 9, 10, 11, 12]), ('pel3', range(1, 13))],
    'jesuita': [('jes', range(1, 13)), ('jes3', range(1, 13))],
    'soldado': [('sol', range(1, 12)), ('sol2', [11]), ('sol', [12]), ('sol3', range(1, 13))],
    'corredor-llega': [('fre1', range(1, 13)), ('fre2', range(1, 13))],
}
PIEL = np.array([215, 155, 110])
COSAS = ['pescado', 'canasta', 'rodela', 'pintura', 'mano', 'escritorio', 'tules', 'hojas', 'maiz', 'libros']


def dibujos(hoja):
    """los dibujos de la lámina en orden de lectura: (recorte RGBA, x0, y0)"""
    a = np.asarray(Image.open(DE / f'{hoja}.png').convert('RGBA'))
    chico = a[::4, ::4, 3] > 40
    et, _ = nd.label(nd.binary_dilation(chico, iterations=3))
    cajas = [(i + 1, s) for i, s in enumerate(nd.find_objects(et)) if s[0].stop - s[0].start > 60]
    alto = a.shape[0] / 8
    cajas.sort(key=lambda q: (q[1][0].start + q[1][0].stop > 2 * alto, q[1][1].start))
    r = []
    for i, s in cajas:
        y, x = (slice(max(0, q.start * 4 - 8), q.stop * 4 + 8) for q in s)
        q = a[y, x].copy()
        m = np.kron(et[s] == i, np.ones((4, 4), bool))
        my = np.zeros(q.shape[:2], bool)
        oy, ox = s[0].start * 4 - y.start, s[1].start * 4 - x.start
        h, w = min(m.shape[0], my.shape[0] - oy), min(m.shape[1], my.shape[1] - ox)
        my[oy:oy + h, ox:ox + w] = m[:h, :w]
        q[~my] = 0
        q[q[..., 3] < 12] = 0
        r.append(q)
    return r


def ancla(q, quien):
    """(x del cuerpo, piso): centro de los pies; al jesuita, sentado y cortado, el centro de las piernas"""
    a = q[..., 3] > 128
    f = np.where(a.any(1))[0]
    piso = f[-1]
    alto = piso - f[0]
    banda = a[int(piso - (0.02 if quien == 'jesuita' else 0.05) * alto):piso + 1].any(0)
    x = np.where(banda)[0]
    return (x[0] + x[-1]) / 2, piso


def personaje(quien):
    hojas = {h: dibujos(h) for h, _ in PLAN[quien]}
    for h, d in hojas.items():
        assert len(d) == 12, (h, len(d))
    if quien == 'corredor-llega':   # la segunda hoja salió con la piel un poco más rosa
        tono = lambda d: np.median(np.concatenate([q[(q[..., 3] > 250) & (np.abs(q[..., :3].astype(int) - PIEL).max(-1) < 40)][:, :3] for q in d]), 0)
        dif = tono(hojas['fre1']) - tono(hojas['fre2'])
        for q in hojas['fre2']:
            m = (q[..., 3] > 0) & (np.abs(q[..., :3].astype(int) - PIEL).max(-1) < 50)
            q[m, :3] = np.clip(q[m, :3] + dif, 0, 255)
    lista = [(h, k, hojas[h][k - 1]) for h, ks in PLAN[quien] for k in ks]
    an = [ancla(q, quien) for _, _, q in lista]
    if quien == 'guajolote':   # al irse de lado camina: se mide contra el cuerpo, no contra los pies
        for j in range(18, 24):
            q = lista[j][2]
            m = q[..., 3] > 128
            alto = an[j][1]
            b = np.where(m[int(alto * 0.55):int(alto * 0.7)].any(0))[0]
            an[j] = ((b[0] + b[-1]) / 2 + 20, an[j][1])
    iz = max(a[0] for a in an)
    de = max(q.shape[1] - a[0] for (_, _, q), a in zip(lista, an))
    ar = max(a[1] for a in an)
    W, H = int(iz + de) + 24, int(ar) + 30
    cx, piso = int(iz) + 12, int(ar) + 12
    sal = RAIZ / 'public/assets/elenco-historia' / quien
    sal.mkdir(parents=True, exist_ok=True)
    for j, ((_, _, q), (x, y)) in enumerate(zip(lista, an)):
        o = Image.new('RGBA', (W, H))
        o.paste(Image.fromarray(q), (round(cx - x), round(piso - y)))
        o.save(sal / f'{j + 1}.webp', quality=92, method=4)
    if quien == 'guajolote':
        habla_guajolote(sal)
    return quien, {'w': W, 'h': H, 'cx': cx, 'piso': piso, 'n': len(lista)}


def cabeza(a, orilla=7):
    """la cabeza y el cuello del guajolote: lo azul, rojo, amarillo y blanco de arriba, con su contorno"""
    r, v, b = (a[..., k].astype(int) for k in range(3))
    yy, xx = np.mgrid[:a.shape[0], :a.shape[1]]
    azul = (b > r + 25) & (b > 110)
    rojo = (r > v + 60) & (r > b + 50) & (v < 130)
    pico = (r > 140) & (v > 95) & (b < 110) & (r > b + 70) & (yy < 340)
    boca = (r > v + 35) & (v < 45) & (yy < 380)
    ojo = (np.minimum(r, b) > 232) & (yy < 230)
    m = (azul | rojo | pico | boca | ojo) & (a[..., 3] > 128) & (yy < 450)
    m = nd.binary_closing(m, iterations=5)
    et, _ = nd.label(m)
    m = et == np.bincount(et[m]).argmax()
    m = nd.binary_dilation(nd.binary_fill_holes(m), iterations=orilla)
    return m | (yy < 275) | ((yy < 340) & (xx > 330))   # arriba de la cola y delante del cuello no hay nada más que cabeza


def una_pupila(o):
    """la lámina trae dos puntos en cada ojo: se limpian y queda una sola pupila, redonda y pegada al párpado"""
    a = np.asarray(o).copy()
    blanco = (a[..., :3].min(-1) > 225) & (a[..., 3] > 200)
    blanco[240:] = False
    et, _ = nd.label(blanco)
    d = []
    for j, c in enumerate(nd.find_objects(et)):
        if (et[c] == j + 1).sum() > 300:
            y0, x0, x1 = c[0].start, c[1].start, c[1].stop
            z = a[y0 + 3:y0 + 17, x0 + 12:x1 - 9]
            z[z[..., :3].min(-1) < 225] = (255, 255, 255, 255)
            d.append((x0 + 0.72 * (x1 - x0), y0 + 5))
    o = Image.fromarray(a).resize((a.shape[1] * 4, a.shape[0] * 4), Image.LANCZOS)
    for x, y in d:
        ImageDraw.Draw(o).ellipse([(x - 5) * 4, (y - 5) * 4, (x + 5) * 4, (y + 5) * 4], fill=(12, 10, 12, 255))
    return o.resize((a.shape[1], a.shape[0]), Image.LANCZOS)


def habla_guajolote(sal):
    """25–28 = tres cuartos y 29–32 = de frente, con el pico apenas abierto, medio, muy abierto y en O: cabeza nueva sobre el cuerpo de siempre, para que al hablar solo cambie la cabeza"""
    lee = lambda i: np.asarray(Image.open(sal / f'{i}.webp').convert('RGBA'))
    viejos = [lee(i) for i in (1, 12, 4, 9, 7)]
    fondo, falta = viejos[0].copy(), cabeza(viejos[0], 14)
    for q in viejos[1:]:   # lo que hay detrás de la cabeza se ve en los dibujos donde mira a otro lado
        m = falta & ~cabeza(q, 14)
        fondo[m], falta = q[m], falta & ~m
    fondo[:275] = 0
    fondo[:340, 380:] = 0
    for base, nuevos in ((9, range(25, 29)), (7, range(29, 33))):
        v = lee(base)
        cv = cabeza(v, 14)
        plano = v.copy()
        plano[cv] = fondo[cv]
        # cuello y copete del dibujo de siempre contra los de la primera cabeza nueva de la vista
        def mide(a):
            m = (a[..., 2].astype(int) > a[..., 0].astype(int) + 25) & (a[..., 3] > 128) & cabeza(a)
            f = np.where(m.any(1))[0]
            cuello = np.where(m[f[-1] - 40:f[-1] - 15].any(0))[0]
            return f[0], f[-1], (cuello[0] + cuello[-1]) / 2
        (a0, a1, ax), (b0, b1, bx) = mide(v), mide(lee(nuevos[0]))
        e = (a1 - a0) / (b1 - b0) if base == 7 else 1
        print(base, 'escala', round(e, 3), 'corre', round(ax - bx, 1), a1 - b1)
        for i in nuevos:
            q = lee(i).copy()
            m = cabeza(q)
            suave = nd.gaussian_filter(m.astype(float), 0.8)
            q[..., 3] = (q[..., 3] * np.where(nd.binary_erosion(m), 1, suave)).astype(np.uint8)
            q[~m] = 0
            im = Image.fromarray(q).convert('RGBa').transform((q.shape[1], q.shape[0]), Image.AFFINE, (1 / e, 0, bx - ax / e, 0, 1 / e, b1 - a1 / e), Image.BICUBIC).convert('RGBA')
            o = Image.fromarray(plano)
            o.alpha_composite(im)
            o = una_pupila(o)
            o.save(sal / f'{i}.webp', quality=92, method=4)


def cosas():
    sal = RAIZ / 'public/assets/pescado'
    sal.mkdir(parents=True, exist_ok=True)
    r = {}
    for nom, q in zip(COSAS, dibujos('cosas')):
        a = q[..., 3] > 30
        y, x = np.where(a.any(1))[0], np.where(a.any(0))[0]
        q = Image.fromarray(q[y[0]:y[-1] + 1, x[0]:x[-1] + 1])
        q.save(sal / f'{nom}.webp', quality=92, method=4)
        r[nom] = list(q.size)
    return 'cosas', r


if __name__ == '__main__':
    with ThreadPoolExecutor(6) as ex:
        todo = dict([f.result() for f in [ex.submit(personaje, q) for q in PLAN] + [ex.submit(cosas)]])
    (RAIZ / 'src/lib/hojasHistoria.json').write_text(json.dumps(todo, ensure_ascii=False) + '\n')
    print(todo)
