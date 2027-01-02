"""Recorta las hojas de la marchanta y su gente («Los refranes que se pelean») y las deja alineadas.
    python3 scripts/hojas-mercado.py <carpeta con anda puesto cama quema nino corre1 corre2 pesca gente mercado cartas .png>
Salida: public/assets/elenco-historia/<personaje>/<acción>-<n>.webp, public/assets/refranes/{mercado,canasta,…}.webp y src/lib/hojasMercado.json
({acción: {w, h, cx, piso, n}}, con los pies, la cabeza o la cama siempre en el mismo punto, y {cosas: {nombre: [ancho, alto]}})."""
import json
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd

RAIZ = Path(__file__).resolve().parent.parent
DE = Path(sys.argv[1])
ELENCO = RAIZ / 'public/assets/elenco-historia'


def hoja(nom, filas, por_fila, junta=1):
    """dibujos en orden de lectura: {q: RGBA, x0, y0, piso: el de su renglón}. Las piezas sueltas (naranjas en el aire) se van con el dibujo más cercano"""
    a = np.asarray(Image.open(DE / f'{nom}.png').convert('RGBA'))
    chico = a[::4, ::4, 3] > 40
    et, _ = nd.label(nd.binary_dilation(chico, iterations=junta) if junta else chico)
    c = nd.find_objects(et)
    tam = np.bincount(et.ravel())[1:]
    alto = a.shape[0] / 4 / filas
    fila = [min(filas - 1, int((s[0].start + s[0].stop) / 2 // alto)) for s in c]
    sal = []
    for f in range(filas):
        js = [j for j in range(len(c)) if fila[j] == f and tam[j] > 30]
        gr = sorted(sorted(js, key=lambda j: -tam[j])[:por_fila[f]], key=lambda j: c[j][1].start)
        grupo = {g: [g] for g in gr}
        dist = {g: nd.distance_transform_edt(et != g + 1) for g in gr}
        for j in js:
            if j not in grupo:
                grupo[min(gr, key=lambda g: dist[g][et == j + 1].min())].append(j)
        r = []
        for g in gr:
            m = np.isin(et, [j + 1 for j in grupo[g]])
            m = nd.binary_dilation(m, iterations=2) & (m | (et == 0))   # la orilla completa, sin comerse al vecino
            y, x = np.where(m.any(1))[0], np.where(m.any(0))[0]
            y0, y1, x0, x1 = y[0] * 4, y[-1] * 4 + 4, x[0] * 4, x[-1] * 4 + 4
            q = a[y0:y1, x0:x1].copy()
            q[~np.kron(m, np.ones((4, 4), bool))[y0:y1, x0:x1]] = 0
            q[q[..., 3] < 12] = 0
            r.append({'q': q, 'x0': x0, 'y0': y0, 'pie': y0 + int(np.where((q[..., 3] > 128).any(1))[0][-1])})
        piso = max(d['pie'] for d in r)
        for d in r:
            d['piso'] = piso - d['y0']
        sal += r
    return sal


def pies(d):
    q = d['q'][..., 3] > 128
    p = d['pie'] - d['y0']
    b = np.where(q[max(0, p - 45):p + 1].any(0))[0]
    return (b[0] + b[-1]) / 2


def pelo(d):
    """centro de la cabeza: lo negro de arriba"""
    q = d['q']
    m = (q[..., :3].max(-1) < 60) & (q[..., 3] > 200)
    m = nd.binary_opening(m, iterations=9)
    y = np.where(m.any(1))[0][0]
    x = np.where(m[y:y + 150].any(0))[0]
    return (x[0] + x[-1]) / 2


def lienzo(quien, acc, l, ancla, piso='fila'):
    for d in l:
        d['cx'] = ancla(d)
        d['p'] = d['piso'] if piso == 'fila' else d['pie'] - d['y0'] if piso == 'suyo' else piso(d)
    iz, de = max(d['cx'] for d in l), max(d['q'].shape[1] - d['cx'] for d in l)
    ar, ab = max(d['p'] for d in l), max(d['q'].shape[0] - d['p'] for d in l)
    W, H, cx, p = int(iz + de) + 24, int(ar + ab) + 24, int(iz) + 12, int(ar) + 12
    (ELENCO / quien).mkdir(parents=True, exist_ok=True)
    for i, d in enumerate(l):
        o = Image.new('RGBA', (W, H))
        o.paste(Image.fromarray(d['q']), (round(cx - d['cx']), round(p - d['p'])))
        o.save(ELENCO / quien / f'{acc}-{i + 1}.webp', quality=92, method=4)
    return {acc: {'w': W, 'h': H, 'cx': cx, 'piso': p, 'n': len(l)}}


def junta(a, b):
    """dos figuras de un mismo dibujo"""
    x0, y0 = min(a['x0'], b['x0']), min(a['y0'], b['y0'])
    W = max(d['x0'] + d['q'].shape[1] for d in (a, b)) - x0
    H = max(d['y0'] + d['q'].shape[0] for d in (a, b)) - y0
    o = Image.new('RGBA', (W, H))
    for d in (a, b):
        o.alpha_composite(Image.fromarray(d['q']), (d['x0'] - x0, d['y0'] - y0))
    return {'q': np.asarray(o), 'x0': x0, 'y0': y0, 'pie': max(a['pie'], b['pie']), 'piso': a['piso'] + a['y0'] - y0, 'cx': a['x0'] + pies(a) - x0}


def pata(d):
    """piso de la cama: su pata izquierda, no los pies de ella"""
    return int(np.where((d['q'][:, 20:60, 3] > 128).any(1))[0][-1])


def haz(que):
    if que == 'anda':
        return lienzo('marchanta', 'anda', hoja('anda', 2, (6, 6)), pelo)
    if que == 'puesto':
        l = hoja('puesto', 2, (6, 6))
        return {**lienzo('marchanta', 'puesto', l[:6], pies), **lienzo('marchanta', 'noche', l[6:], lambda d: 300)}
    if que == 'cama':
        return lienzo('marchanta', 'cama', hoja('cama', 3, (4, 4, 4)), lambda d: 0, pata)
    if que == 'quema':
        return lienzo('marchanta', 'quema', hoja('quema', 2, (6, 6)), pies)
    if que == 'nino':
        l = hoja('nino', 2, (6, 12), 0)
        return {**lienzo('nino', 'solo', l[:6], pies), **lienzo('nino', 'dos', [junta(l[i], l[i + 1]) for i in range(6, 18, 2)], lambda d: d['cx'])}
    if que == 'corre1':
        l = hoja('corre1', 2, (6, 6))
        return {**lienzo('marchanta', 'corre', l[:8], pelo), **lienzo('marchanta', 'cae', l[8:], lambda d: 0)}
    if que == 'corre2':
        l = hoja('corre2', 2, (6, 6))
        return {**lienzo('marchanta', 'sienta', l[:9], lambda d: d['q'].shape[1]), **lienzo('marchanta', 'para', l[9:], pies)}
    if que == 'pesca':
        l = hoja('pesca', 3, (4, 4, 4))
        return {**lienzo('pescador', 'pesca', l[:8], pies, 'suyo'), **lienzo('pescador', 'camaron', l[8:], lambda d: d['q'].shape[1] / 2, 'suyo')}
    if que == 'gente':
        l = hoja('gente', 3, (6, 6, 6))
        cosas = {}
        for nom, d in zip(('canasta', 'canasta-vacia', 'naranja', 'gallo-duerme', 'gallo-ve', 'gallo-canta'), l[12:]):
            Image.fromarray(d['q']).save(RAIZ / f'public/assets/refranes/{nom}.webp', quality=92, method=4)
            cosas[nom] = [d['q'].shape[1], d['q'].shape[0]]
        return {**lienzo('clientes', 'senora', l[:6], pies), **lienzo('clientes', 'senor', l[6:12], pies), 'cosas': cosas}
    if que == 'cartas':   # el fogón con su olla, de la lámina de cartas
        l = hoja('cartas', 2, (6, 5))
        d = l[4]['q'][136:]   # sin las rayitas de vapor
        Image.fromarray(d).save(RAIZ / 'public/assets/refranes/fogon.webp', quality=92, method=4)
        return {'fogon': [d.shape[1], d.shape[0]]}
    # el mercado sin cielo: así sale el sol detrás de los cerros y de noche se ven las estrellas
    a = np.asarray(Image.open(DE / 'mercado.png').convert('RGB')).astype(float)
    c = np.median(a[100:600, 200:3600:5].reshape(-1, 3), 0)
    m = np.abs(a - c).max(-1) < 15
    m[1100:1570, 1030:2420] = np.abs(a - c).max(-1)[1100:1570, 1030:2420] < 34   # entre los postes el cielo trae sombra rosa
    m[1580:] = False
    m = nd.binary_opening(m, iterations=2)
    et, k = nd.label(m)
    m = np.isin(et, 1 + np.where(nd.sum(m, et, range(1, k + 1)) > 120)[0])
    orilla = nd.binary_dilation(m, iterations=5) & ~m
    al = np.ones(m.shape)
    al[orilla] = np.clip(1 - (a / c).min(-1)[orilla], 0, 1)
    al[m] = 0
    v = al[..., None]
    col = np.where(v > 0.02, (a - (1 - v) * c) / np.maximum(v, 0.02), 0)
    Image.fromarray(np.dstack([np.clip(col, 0, 255), al * 255]).astype(np.uint8)).save(RAIZ / 'public/assets/refranes/mercado.webp', quality=90, method=4)
    return {'cielo': [int(q) for q in c]}


if __name__ == '__main__':
    R = {}
    with ProcessPoolExecutor(5) as ex:
        for r in ex.map(haz, [q for q in ('anda', 'puesto', 'cama', 'quema', 'nino', 'corre1', 'corre2', 'pesca', 'gente', 'mercado', 'cartas') if (DE / f'{q}.png').exists()]):
            R.update(r)
    (RAIZ / 'src/lib/hojasMercado.json').write_text(json.dumps(R) + '\n')
    print(R)
