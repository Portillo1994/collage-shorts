"""Recorta las hojas de «Los refranes que se pelean» y las deja alineadas.
    python3 scripts/hojas-refranes.py <carpeta con cama.png corre.png alas.png abu1.png abu2.png qs1.png qs2.png cosas.png>
Salida: public/assets/elenco-historia/{guajolote,abuela,quijote}/, public/assets/refranes/<cosa>.webp y src/lib/hojasRefranes.json.
El guajolote sale en dos piezas: cuerpo sin cabeza (`-c`) y las cabezas que hablan del elenco (`cab-25…32`), con el punto del cuello de cada dibujo: así habla en cualquier postura."""
import importlib.util
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from scipy.interpolate import PchipInterpolator

RAIZ = Path(__file__).resolve().parent.parent
DE = Path(sys.argv[1])
_s = importlib.util.spec_from_file_location('hh', RAIZ / 'scripts/hojas-historia.py')
hh = importlib.util.module_from_spec(_s)
_s.loader.exec_module(hh)
ELENCO = RAIZ / 'public/assets/elenco-historia'
R = {}


def hoja(nom, cuantos):
    """los dibujos de la lámina en orden de lectura, con su lugar: (RGBA, x0, y0). Lo suelto (un sombrero que vuela) se va con el dibujo más cercano"""
    a = np.asarray(Image.open(DE / f'{nom}.png').convert('RGBA'))
    for junta in (3, 2, 1, 0):   # dos dibujos muy cerca no se deben pegar
        chico = a[::4, ::4, 3] > 40
        et, _ = nd.label(nd.binary_dilation(chico, iterations=junta) if junta else chico)
        c = nd.find_objects(et)
        tam = np.bincount(et.ravel())[1:]
        if (tam > 3500).sum() >= cuantos:
            break
    ord_ = np.argsort(-tam)
    gr = list(ord_[:cuantos])
    grupo = {g: [g] for g in gr}
    for j in ord_[cuantos:]:
        if tam[j] < 40:
            continue
        m = lambda g: (c[g][1].start + c[g][1].stop) / 2
        fila = lambda g: c[g][0].stop > a.shape[0] / 8 * 1.05
        g = min(gr, key=lambda g: abs(m(g) - m(j)) + 1e4 * ((c[g][0].stop > 290) != (c[j][0].stop > 270)))
        grupo[g].append(j)
    sal = []
    for g, js in grupo.items():
        m = np.isin(et, [j + 1 for j in js])
        y, x = np.where(m.any(1))[0], np.where(m.any(0))[0]
        y0, y1, x0, x1 = y[0] * 4, y[-1] * 4 + 4, x[0] * 4, x[-1] * 4 + 4
        q = a[y0:y1, x0:x1].copy()
        q[~np.kron(m, np.ones((4, 4), bool))[y0:y1, x0:x1]] = 0
        q[q[..., 3] < 12] = 0
        sal.append((q, x0, y0, c[g][0].stop > 290))
    sal.sort(key=lambda s: (s[3], s[1]))
    assert len(sal) == cuantos, (nom, len(sal))
    return sal


def lienzo(quien, pref, lista, calidad=92):
    """lista = [(RGBA, x del ancla, y del piso)] → mismo lienzo, mismo punto"""
    iz = max(x for _, x, _ in lista)
    de = max(q.shape[1] - x for q, x, _ in lista)
    ar = max(y for _, _, y in lista)
    ab = max(q.shape[0] - y for q, _, y in lista)
    W, H, cx, piso = int(iz + de) + 24, int(ar + ab) + 24, int(iz) + 12, int(ar) + 12
    (ELENCO / quien).mkdir(parents=True, exist_ok=True)
    o = []
    for j, (q, x, y) in enumerate(lista):
        im = Image.new('RGBA', (W, H))
        im.paste(Image.fromarray(q), (round(cx - x), round(piso - y)))
        im.save(ELENCO / quien / f'{pref}{j + 1}.webp', quality=calidad, method=4)
        o.append(np.asarray(im))
    R[pref + quien if pref else quien] = {'w': W, 'h': H, 'cx': cx, 'piso': piso, 'n': len(lista)}
    return o


def pies(q, f=0.05):
    a = q[..., 3] > 128
    y = np.where(a.any(1))[0]
    b = np.where(a[int(y[-1] - f * (y[-1] - y[0])):].any(0))[0]
    return (b[0] + b[-1]) / 2, y[-1]


def azul(a):
    r, v, b = (a[..., k].astype(int) for k in range(3))
    return (b > r + 25) & (b > 110) & (a[..., 3] > 128)


def sin_cabeza(a, orilla=8):
    """quita cabeza, pico, moco y cresta; devuelve el cuerpo, y la máscara de la cabeza"""
    r, v, b = (a[..., k].astype(int) for k in range(3))
    az = azul(a)
    yy, xx = np.mgrid[:a.shape[0], :a.shape[1]]
    y, x = np.where(az)
    cerca = nd.distance_transform_edt(~az) < 110
    rojo = (r > v + 60) & (r > b + 50) & (v < 130)
    pico = (r > 140) & (v > 95) & (b < 110) & (r > b + 70) & (nd.distance_transform_edt(~az) < 60)
    ojo = np.minimum(r, b) > 232
    m = (az | ((rojo | ojo | pico) & cerca)) & (a[..., 3] > 128)
    m = nd.binary_closing(m, iterations=4)
    et, _ = nd.label(m)
    m = et == np.bincount(et[az & m]).argmax()
    return nd.binary_dilation(nd.binary_fill_holes(m), iterations=orilla)


def cabezas():
    """las cabezas que hablan, recortadas del guajolote del elenco: 7 y 29–32 de frente, 9 y 25–28 de tres cuartos"""
    d = ELENCO / 'guajolote'
    for i in (7, 9, *range(25, 33)):
        a = np.asarray(Image.open(d / f'{i}.webp').convert('RGBA')).copy()
        m = hh.cabeza(a, 6)
        m &= np.mgrid[:a.shape[0], :a.shape[1]][0] < 470
        crema = (a[..., :3].min(-1) > 175) & (np.mgrid[:a.shape[0], :a.shape[1]][0] > 215)   # pedacito de cola detrás del cuello
        m &= ~nd.binary_dilation(crema, iterations=3)
        al = nd.gaussian_filter(m.astype(float), 0.8)
        a[..., 3] = (a[..., 3] * np.where(nd.binary_erosion(m), 1, al)).astype(np.uint8)
        a[~m] = 0
        Image.fromarray(a[:480]).save(d / f'cab-{i}.webp', quality=92, method=4)
        f = np.where((azul(a)).any(1))[0]
        c = np.where(azul(a)[f[-1] - 40:f[-1] - 15].any(0))[0]
        print('cab', i, 'copete', f[0], 'cuello', (c[0] + c[-1]) / 2, f[-1])


def guajolote():
    cam = hoja('cama', 12)
    cam = lienzo('guajolote', 'cama-', [(q, q.shape[1], np.where((q[..., 3] > 128).any(1))[0][-1]) for q, *_ in cam])
    cor = hoja('corre', 12)
    piso = [max(y0 + np.where((q[..., 3] > 128).any(1))[0][-1] for q, _, y0, f in cor if f == g) for g in (False, True)]
    def cuello(q):
        y, x = np.where(azul(q))
        return x.mean()
    cor = lienzo('guajolote', 'corre-', [(q, cuello(q) - 220, piso[int(f)] - y0) for q, _, y0, f in cor])
    R['pico'] = []   # caja del pico en cada dibujo de la carrera: la quijada se dibuja en código
    for a in cor:
        r, v, b = (a[..., k].astype(int) for k in range(3))
        m = (r > 180) & (v > 130) & (b < 90) & (a[..., 3] > 200)
        m[:, :a.shape[1] - 220] = False
        m[int(a.shape[0] * 0.5):] = False
        y, x = np.where(nd.binary_opening(m, iterations=2))
        R['pico'].append([int(q) for q in (x.min(), y.min(), x.max(), y.max())])
    ala = lienzo('guajolote', 'alas-', [(q, *pies(q)) for q, *_ in hoja('alas', 12)])
    for pref, l, cuales in (('cama-', cam, (1, 2, 3, 7, 8, 12)), ('alas-', ala, range(1, 13))):
        for i in cuales:
            a = l[i - 1].copy()
            m = sin_cabeza(a)
            y, x = np.where(azul(a) & m)
            if pref == 'alas-':
                f = np.where((azul(a) & m).any(1))[0]
                c = np.where((azul(a) & m)[f[-1] - 40:f[-1] - 15].any(0))[0]
                if i == 1 or i == 12:
                    print(pref, i, 'copete', f[0], 'cuello', (c[0] + c[-1]) / 2, f[-1])
            s = nd.gaussian_filter((~m).astype(float), 0.6)
            a[..., 3] = (a[..., 3] * np.where(m, 0, s)).astype(np.uint8)
            a[m] = 0
            # los hilos del contorno de la cabeza vieja: cerca de donde estaba, solo se queda lo que tiene cuerpo
            al = a[..., 3] > 30
            gordo = nd.binary_dilation(nd.binary_opening(al, iterations=6), iterations=7)
            a[nd.binary_dilation(m, iterations=60) & ~gordo] = 0
            et, _ = nd.label(a[..., 3] > 30)   # solo el cuerpo: fuera las migajas
            a[et != np.bincount(et[et > 0]).argmax()] = 0
            Image.fromarray(a).save(ELENCO / 'guajolote' / f'{pref}{i}-c.webp', quality=92, method=4)


def abuela():
    a1, a2 = hoja('abu1', 12), hoja('abu2', 12)
    alto = lambda q: np.where((q[..., 3] > 128).any(1))[0]
    def rebozo(q):   # del copete del rebozo al piso: la cuchara no cuenta
        r, v, b = (q[..., k].astype(int) for k in range(3))
        m = nd.binary_opening((np.abs(r - 95) < 22) & (np.abs(v - 48) < 20) & (np.abs(b - 62) < 22) & (q[..., 3] > 200), iterations=3)
        return alto(q)[-1] - np.where(m.any(1))[0][0]
    base = np.median([rebozo(q) for q, *_ in a1])
    lista = []
    for k, (q, *_r) in enumerate(a1 + a2):
        e = base / np.median([rebozo(p) for p, *_ in a2[6:]]) if k >= 18 else 1
        if e != 1:
            q = np.asarray(Image.fromarray(q).convert('RGBa').resize((round(q.shape[1] * e), round(q.shape[0] * e)), Image.LANCZOS).convert('RGBA'))
        x, y = pies(q)
        if k >= 20:   # al caminar los pies van y vienen: se mide contra el cuerpo
            b = np.where((q[int(y * 0.55):int(y * 0.75), :, 3] > 128).any(0))[0]
            x = (b[0] + b[-1]) / 2 - 20
        lista.append((q, x, y))
    print('abuela', base, e)
    lienzo('abuela', '', lista)


def quijote():
    l = hoja('qs1', 8) + hoja('qs2', 8)
    sal = []
    for q, *_ in l:
        a = q[..., 3] > 128
        y = np.where(a.any(1))[0][-1]
        x = np.where(a[y - 60:y - 10].any(0))[0][-1]
        sal.append((q.copy(), x, y))
    # en 9 y 10 trae dos bacías: la de la cabeza se quita y se ve lo que había detrás (cobija y pelo del dibujo 11)
    q3, x3, y3 = sal[10]
    for j in (8, 9):
        q, x, y = sal[j]
        sal[j] = (bacia(q, x, y, q3, x3, y3), x, y)
    lienzo('quijote', '', sal)


def bacia(q, x, y, r, xr, yr):
    """medidas desde la esquina de abajo a la derecha del colchón, en px de la lámina"""
    en = lambda l: [(x - dx, y - dy) for dx, dy in l]
    H, W = q.shape[:2]
    m = Image.new('L', (W, H), 0)
    ImageDraw.Draw(m).polygon(en([(480, 168), (450, 260), (380, 268), (300, 262), (232, 240), (205, 200), (205, 128), (240, 118), (395, 108), (455, 112), (470, 140)]), fill=255)
    zona = np.asarray(m) > 0
    o = q.copy()
    o[zona] = (100, 113, 66, 255)
    # pelo y frente del dibujo 11
    yy, xx = np.where(zona)
    # la cara no está exactamente en el mismo sitio: se busca dónde coincide lo que sí se ve
    cara = lambda a, cx, cy: a[int(cy - 100):int(cy - 35):2, int(cx - 430):int(cx - 215):2].astype(int)
    base = cara(q, x, y)
    mx, my = min(((i, j) for i in range(-36, 37, 2) for j in range(-36, 37, 2)), key=lambda c: np.abs(cara(r, xr + c[0], yr + c[1]) - base).sum())
    print('cara', mx, my)
    dx, dy = int(xr - x) + mx, int(yr - y) + my
    v = (yy > y - 153) & (xx > x - 440) & (xx < x - 205)
    yy, xx = yy[v], xx[v]
    p = r[yy + dy, xx + dx].astype(int)
    v = (p[:, 3] > 200) & ~((p[:, 1] > p[:, 0] - 6) & (p[:, 1] > p[:, 2] + 25)) & ~((p[:, 2] < 95) & (p[:, 0] > 125))   # ni lo verde ni lo mostaza
    o[yy[v], xx[v]] = p[v]
    # orilla de arriba de la cobija
    px, py = np.array(en([(482, 166), (450, 196), (420, 215), (372, 232), (317, 235), (232, 231)])).T
    f = PchipInterpolator(px, py)
    for c in range(int(px[0]), int(px[-1])):
        o[zona[:, c] & (np.arange(H) < f(c)), c] = 0
    im = Image.fromarray(o)
    ImageDraw.Draw(im).line([(c, float(f(c))) for c in range(int(px[0]), int(px[-1]), 3)], fill=(20, 16, 18, 255), width=7, joint='curve')
    for l in ([(482, 168), (470, 140), (454, 110)], [(436 + mx, 139), (400 + mx, 147), (330 + mx, 150), (262 + mx, 149), (244 + mx, 142)], [(233, 236), (216, 212), (200, 190)]):
        ImageDraw.Draw(im).line(en(l), fill=(20, 16, 18, 255), width=7, joint='curve')
    return np.asarray(im)


def cosas():
    sal = RAIZ / 'public/assets/refranes'
    sal.mkdir(parents=True, exist_ok=True)
    R['cosas'] = {}
    # en orden de lectura
    for nom, (q, *_r) in zip(NOMBRES, sorted(hoja('cosas', 7), key=lambda s: s[1] + (0 if s[2] < 1200 else 1e4))):
        a = q[..., 3] > 30
        y, x = np.where(a.any(1))[0], np.where(a.any(0))[0]
        q = q[y[0]:y[-1] + 1, x[0]:x[-1] + 1]
        Image.fromarray(q).save(sal / f'{nom}.webp', quality=92, method=4)
        R['cosas'][nom] = [q.shape[1], q.shape[0]]
        if nom == 'cama':   # la cobija otra vez, para taparle las patas al que está acostado
            r, v, b = (q[..., k].astype(int) for k in range(3))
            m = (r > v + 70) & (r > b + 70) & (q[..., 3] > 128)
            m = nd.binary_fill_holes(nd.binary_closing(nd.binary_opening(m, iterations=2), iterations=8))
            m = nd.binary_dilation(m, iterations=7)
            c = q.copy()
            c[~m] = 0
            Image.fromarray(c).save(sal / 'cobija.webp', quality=92, method=4)


def hace(f):
    globals()[f]()
    return dict(R)


NOMBRES = ['cama', 'olla', 'banco', 'camaron', 'despertador', 'bufanda', 'taza']

if __name__ == '__main__':
    import multiprocessing as mp
    with mp.get_context('fork').Pool(4) as p:
        for r in p.imap_unordered(hace, ['cabezas', 'guajolote', 'abuela', 'quijote', 'cosas']):
            R.update(r)
    (RAIZ / 'src/lib/hojasRefranes.json').write_text(json.dumps(R) + '\n')
    print(R)
