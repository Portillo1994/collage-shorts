"""Recorta actuaciones de 24 dibujos (láminas de 12, 6×2) y las deja alineadas: misma escala y el cuerpo en el mismo punto.
    python3 scripts/hojas-24.py <salida.json> <carpeta destino en public/> <actuación>=<lámina1.png>[@1+2+5],<lámina2.png>[:pies|suelto][:columnas] …
«pies» (por defecto): los pies no se mueven; cada dibujo se encaja por ellos. «suelto» (camina o brinca): se encaja por el centro de su
celda y el piso del renglón, y así conserva el desplazamiento.
«@1+2+5» toma solo esos dibujos, en ese orden. Columnas: 6 si no se dice.
Salida: <destino>/<actuación>-<n>.webp y en el JSON {actuación-n: {w, h, cx, piso, x0, x1, y0, y1, ojos, de}} (ojos: para parpadear; de: esquina del dibujo en su lámina)."""
import json
import re
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd

AQUI = Path(__file__).resolve().parent


def dibujos(ruta, cols):
    """los dibujos de la lámina en orden de lectura: recorte y piso de su renglón. Todo lo que caiga en una celda es un dibujo (pueden ser dos personajes sin tocarse)"""
    a = np.asarray(Image.open(ruta).convert('RGBA'))
    et, _ = nd.label(nd.binary_dilation(a[::4, ::4, 3] > 40))
    celdas = {}
    for i, s in enumerate(nd.find_objects(et)):
        if max(s[0].stop - s[0].start, s[1].stop - s[1].start) < 20:
            continue
        cy, cx = (s[0].start + s[0].stop) * 2, (s[1].start + s[1].stop) * 2
        celdas.setdefault((int(cy * 2 // a.shape[0]), int(cx * cols // a.shape[1])), []).append((i + 1, s))
    assert len(celdas) == cols * 2, (ruta, sorted(celdas))
    r = []
    for (fila, col), g in sorted(celdas.items()):
        y0, y1 = min(s[0].start for _, s in g) * 4, max(s[0].stop for _, s in g) * 4
        x0, x1 = min(s[1].start for _, s in g) * 4, max(s[1].stop for _, s in g) * 4
        q = a[y0:y1, x0:x1].copy()
        m = np.kron(np.isin(et[y0 // 4:y1 // 4, x0 // 4:x1 // 4], [i for i, _ in g]), np.ones((4, 4), bool))[:q.shape[0], :q.shape[1]]
        q[~m] = 0
        q[q[..., 3] < 12] = 0
        f = np.where((q[..., 3] > 128).any(1))[0]
        r.append({'q': q, 'x0': x0, 'y0': y0, 'pie': int(f[-1]), 'alto': int(f[-1] - f[0]), 'fila': fila, 'centro': (col + 0.5) * a.shape[1] / cols})
    for fila in (0, 1):
        g = [d for d in r if d['fila'] == fila]
        piso = max(d['y0'] + d['pie'] for d in g)
        for d in g:
            d['piso'] = piso - d['y0']
    return r


def actuacion(nombre, hojas, modo, cols, tmp):
    l = []
    for h in hojas:
        h, _, cuales = h.partition('@')
        d = dibujos(h, cols)
        if cuales:
            d = [d[int(k) - 1] for k in cuales.split('+')]
        print(nombre, Path(h).name, len(d), 'dibujos; altos', [q['alto'] for q in d])
        for q in d:
            if modo == 'suelto':
                q['cx'] = q['centro'] - q['x0']
            else:
                b = np.where((q['q'][int(q['pie'] - 0.05 * q['alto']):q['pie'] + 1, :, 3] > 128).any(0))[0]
                q['cx'] = (b[0] + b[-1]) / 2
                q['piso'] = q['pie']
        l += d
    iz, de = max(q['cx'] for q in l), max(q['q'].shape[1] - q['cx'] for q in l)
    ar, ab = max(q['piso'] for q in l), max(q['q'].shape[0] - q['piso'] for q in l)
    W, H, cx, piso = int(iz + de) + 24, int(ar + ab) + 24, int(iz) + 12, int(ar) + 12
    for i, q in enumerate(l):
        o = Image.new('RGBA', (W, H))
        o.paste(Image.fromarray(q['q']), (round(cx - q['cx']), round(piso - q['piso'])))
        o.save(tmp / f'{nombre}-{i + 1}.png', compress_level=1)
    return [(f'{nombre}-{i + 1}', cx, piso, [round(q['x0'] - cx + q['cx']), round(q['y0'] - piso + q['piso'])]) for i, q in enumerate(l)]


sal, dest = Path(sys.argv[1]), Path(sys.argv[2])
with tempfile.TemporaryDirectory() as tmp:
    tmp = Path(tmp)
    todo = []
    for arg in sys.argv[3:]:
        nombre, hojas, modo, cols = re.fullmatch(r'([\w]+)=(.+?)(?::(pies|suelto))?(?::(\d))?', arg).groups()
        todo += actuacion(nombre, hojas.split(','), modo or 'pies', int(cols or 6), tmp)
    partes = [todo[i::6] for i in range(6)]
    def parte(i):
        if partes[i]:
            subprocess.run([sys.executable, AQUI / 'ojos-lamina.py', tmp / f'{i}.json', dest, *[tmp / f'{k}.png' for k, *_ in partes[i]]], check=True, stdout=subprocess.DEVNULL)
            return json.loads((tmp / f'{i}.json').read_text())
        return {}
    with ThreadPoolExecutor(6) as ex:
        ojos = {k: v for d in ex.map(parte, range(6)) for k, v in d.items()}
datos = json.loads(sal.read_text()) if sal.exists() else {}
for k, cx, piso, de in todo:
    d = ojos[k]
    for e in d['ojos']:
        e['c'] = e['c'][::2] if len(e['c']) > 16 else e['c']
    datos[k] = {**d, 'cx': cx, 'piso': piso, 'de': de}
sal.write_text(json.dumps(datos, separators=(',', ':')) + '\n')
