"""Recorta las láminas animadas del usuario (public/assets/personajes-mx/secuencias/, fondo gris) en cuadros sin fondo.
    pip install onnxruntime pillow numpy scipy
    python3 scripts/secuencias-mx.py <realesr-animevideov3.onnx> [rife_v425lite.onnx] [hoja …]
Salen public/assets/personajes-mx/cuadros/<acción>-<n>.webp y src/lib/cuadrosMx.json: por cuadro [ancho, alto, x del apoyo, y del piso].
Son sus dibujos tal cual, agrandados. Con el modelo de RIFE (huggingface.co/t9749/rife-4.25-lite-onnx, MIT) salen además
los dibujos de en medio <acción>-1a2.webp, solo los de LIMPIOS: en los demás el modelo deshace manos, tenis o caras."""
import json
import os
import sys
import tempfile
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd

from amplia import amplia

RAIZ = Path(__file__).resolve().parent.parent
DIR = RAIZ / 'public/assets/personajes-mx'
LUZ = np.array([.3, .59, .11])
G = 150  # gris para los dibujos de en medio
# hoja: columnas, filas, acciones (una por fila, o una sola para todo), escala final y cómo se apoya
HOJAS = {
    'mama-camina': dict(col=4, fil=2, acciones=['mama-camina'], k=2, x0=165),
    'nino-corre': dict(col=4, fil=2, acciones=['nino-corre'], k=2, x0=210),
    'abrazo': dict(col=4, fil=2, acciones=['abrazo'], k=2, apoyo='izq', d=57),
    'flor': dict(col=6, fil=4, acciones=['flor-habla', 'flor-triste', 'flor-sienta', 'flor-brazos'], k=3.4, apoyo='centro'),
    'fraile': dict(col=6, fil=3, acciones=['fraile-habla', 'fraile-escribe', 'fraile-sorpresa'], k=2.8, apoyo='izq', d=70),
}
LIMPIOS = {'mama-camina': ['1a2', '4a5', '5a6'], 'abrazo': ['3a4', '6a7'],
           'flor-habla': ['1a2', '3a4', '4a5'], 'flor-triste': ['1a2', '3a4', '4a5', '5a6'], 'flor-brazos': ['2a3', '5a6'],
           'fraile-habla': ['4a5', '5a6'], 'fraile-sorpresa': ['2a3', '5a6']}


def cortes(a, n, eje):
    """orillas de las celdas: por la línea blanca o negra que las separa, o partes iguales si no hay"""
    largo = a.shape[1 - eje]
    luz = a.astype('float32') @ LUZ.astype('float32')
    linea = np.maximum((luz > 236).mean(eje), (luz < 60).mean(eje)) > .8
    r, m = nd.label(~linea)
    t = [(s[0].start + 12, s[0].stop - 12) for s in nd.find_objects(r) if s[0].stop - s[0].start > largo / n * .5]
    return t if len(t) == n else [(round(i * largo / n), round((i + 1) * largo / n)) for i in range(n)]


def quita_fondo(a, chico=260):
    a = a.astype(float)
    fondo = np.median(np.r_[a[:20].reshape(-1, 3), a[:, :12].reshape(-1, 3)], 0)
    croma = a.max(2) - a.min(2)
    cerca = (np.abs(a - fondo).max(2) < 24) & (croma < 18)
    lab, n = nd.label(nd.binary_opening(cerca, iterations=2))
    tam = nd.sum(cerca, lab, range(n + 1))
    m = np.isin(lab, [i for i in range(1, n + 1) if tam[i] > chico])  # también los huecos entre brazos, piernas y cola
    m = nd.binary_propagation(m, mask=((croma < 18) & (a @ LUZ > fondo @ LUZ - 24)) | m)  # manchitas claras del fondo
    fuera = nd.binary_dilation(m, iterations=5)
    # la orilla es mezcla de tinta y gris: se le quita el gris y queda tinta
    cobre = np.clip((fondo @ LUZ - a @ LUZ) / (fondo @ LUZ - 22), 0, 1)
    al = np.where(m, 0, np.where(fuera, cobre, 1))
    a = np.where((fuera & ~m & (al < .98))[..., None], [14, 12, 12], a)
    lf, nf = nd.label(al > .4)
    t = nd.sum(al > .4, lf, range(1, nf + 1))
    al = np.where(np.isin(lf, [i + 1 for i in range(nf) if t[i] > 900]) | (al <= .4), al, 0)
    return np.dstack([a, al * 255]).clip(0, 255).astype('uint8')


def guarda(q, ax, ay, nombre):
    v, u = np.where(q[..., 3] > 20)
    y0, y1, x0, x1 = v.min(), v.max() + 1, u.min(), u.max() + 1
    Image.fromarray(q[y0:y1, x0:x1]).save(DIR / f'cuadros/{nombre}.webp', quality=90)
    return nombre, [int(x1 - x0), int(y1 - y0), round(float(ax - x0), 1), round(float(ay - y0), 1)]


def corre(arg):
    hoja, grande, rife = arg
    c = HOJAS[hoja]
    im = Image.open(grande)
    a, k = np.asarray(im), c['k']
    X, Y = cortes(a, c['col'], 0), cortes(a, c['fil'], 1)
    celdas = [im.crop((x[0], y[0], x[1], y[1])) for y in Y for x in X]
    q = [quita_fondo(np.asarray(s.resize((round(s.width * k / 4), round(s.height * k / 4)), Image.LANCZOS))) for s in celdas]
    piso = [int(np.where((z[..., 3] > 200).sum(1) > 12)[0][-1]) for z in q]
    # los que van en el aire conservan su altura respecto a los demás de su fila
    for f in range(c['fil']):
        fila = range(f * c['col'], (f + 1) * c['col'])
        alto = max(piso[i] for i in fila)
        for i in fila:
            piso[i] = piso[i] if alto - piso[i] < 60 else alto
    ax = []
    for z, p in zip(q, piso):
        u = np.where(z[p - int(24 * k):p, :, 3].max(0) > 200)[0]
        ax.append(c['x0'] * k if 'x0' in c else u[0] + c['d'] * k if c['apoyo'] == 'izq' else (u[0] + u[-1]) / 2)
    n = len(q) // len(c['acciones'])
    nom = [f'{ac}-{i + 1}' for ac in c['acciones'] for i in range(n)]
    med = dict(guarda(z, x, p, m) for z, x, p, m in zip(q, ax, piso, nom))
    if hoja == 'abrazo':  # en los cuadros 1–4 no se tocan: son dos dibujos sueltos en la misma hoja
        for i in range(4):
            lab, _ = nd.label(q[i][..., 3] > 40)
            t = nd.sum(q[i][..., 3] > 40, lab, range(1, _ + 1))
            dos = sorted(np.argsort(t)[-2:] + 1, key=lambda j: np.where((lab == j).any(0))[0][0])
            for j, quien in zip(dos, 'mn'):
                z = q[i].copy()
                z[..., 3] = np.where(nd.binary_dilation(lab == j, iterations=3), z[..., 3], 0)
                med.update([guarda(z, ax[i], piso[i], f'abrazo-{i + 1}{quien}')])
    if rife:
        import onnxruntime as ort
        red = ort.InferenceSession(rife, providers=['CPUExecutionProvider'])
        W, H, cx, cy = 1536, 1280, 768, 1180

        def lienzo(i):
            b = Image.new('RGB', (W, H), (G, G, G))
            s = Image.fromarray(q[i])
            b.paste(s, (round(cx - ax[i]), cy - piso[i]), s)
            return (np.asarray(b).astype('float32') / 255).transpose(2, 0, 1)[None]
        for j, ac in enumerate(c['acciones']):
            if ac == 'nino-corre':
                continue
            for par in LIMPIOS.get(ac, [f'{i}a{i + 1}' for i in range(1, n)]):
                i0, i1 = (int(v) - 1 + j * n for v in par.split('a'))
                r = red.run(None, {'img0': lienzo(i0), 'img1': lienzo(i1), 'timestep': np.full((1, 1, 1, 1), .5, 'float32')})[0][0]
                med.update([guarda(quita_fondo(r.transpose(1, 2, 0).clip(0, 1) * 255), cx, cy, f'{ac}-{par}')])
    return med


if __name__ == '__main__':
    modelos = [os.path.abspath(v) for v in sys.argv[1:] if v.endswith('.onnx')]
    hojas = [v for v in sys.argv[1:] if v in HOJAS] or list(HOJAS)
    grandes = Path(os.environ.get('GRANDES') or tempfile.mkdtemp())  # GRANDES=<carpeta> reusa láminas ya agrandadas
    for h in hojas:
        if not (grandes / f'{h}.png').exists():
            amplia(Image.open(DIR / f'secuencias/{h}.webp'), modelos[0]).save(grandes / f'{h}.png', compress_level=1)
    (DIR / 'cuadros').mkdir(exist_ok=True)
    arch = RAIZ / 'src/lib/cuadrosMx.json'
    med = json.loads(arch.read_text()) if arch.exists() else {}
    with ProcessPoolExecutor(3) as p:
        for m in p.map(corre, [(h, grandes / f'{h}.png', modelos[1] if len(modelos) > 1 else None) for h in hojas]):
            med.update(m)
    arch.write_text('{\n' + ',\n'.join(f'  "{n}": {json.dumps(v)}' for n, v in sorted(med.items())) + '\n}\n')
    print(len(med), 'cuadros')
