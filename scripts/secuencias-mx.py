"""Recorta las secuencias del usuario (láminas 4×2 con fondo gris, en public/assets/personajes-mx/secuencias/) en cuadros sin fondo.
    python3 scripts/secuencias-mx.py [nombre …] [rife_v425lite.onnx]
Con el modelo (huggingface.co/t9749/rife-4.25-lite-onnx) saca además los dibujos de en medio <nombre>-1a2.webp (solo los de LIMPIOS).
   -> public/assets/personajes-mx/cuadros/<nombre>-1…8.webp
Son sus dibujos tal cual. Todos los cuadros de una lámina comparten lienzo: el piso y el lugar del cuerpo no brincan al cambiar.
En `abrazo` se alinean por los tenis de la mamá, que en la lámina se corren de un cuadro a otro."""
import json
import sys
from importlib import import_module
from multiprocessing import Pool
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd

limpia = import_module('personajes-mx').limpia
DIR = Path(__file__).resolve().parent.parent / 'public/assets/personajes-mx'
K = 2
LUZ = np.array([.3, .59, .11])


def paneles(a):
    """cajas de los 8 paneles: lo gris entre las líneas blancas"""
    gris = a.min(2) < 225
    def tramos(v):
        r, n = nd.label(v > .5)
        return [(s[0].start + 4, s[0].stop - 4) for s in nd.find_objects(r) if s[0].stop - s[0].start > 200]
    return [(x, y) for y in tramos(gris.mean(1)) for x in tramos(gris.mean(0))]


def cuadro(arg):
    ruta, (x, y) = arg
    im = Image.open(ruta).convert('RGB').crop((x[0], y[0], x[1], y[1]))
    return quita_fondo(limpia(im, K).astype(float))


def quita_fondo(a):
    fondo = np.median(np.r_[a[:30].reshape(-1, 3), a[-30:].reshape(-1, 3)], 0)
    cerca = (np.abs(a - fondo).max(2) < 26) & (a.max(2) - a.min(2) < 16)
    lab, n = nd.label(nd.binary_opening(cerca, iterations=2))
    tam = nd.sum(cerca, lab, range(n + 1))
    m = np.isin(lab, [i for i in range(1, n + 1) if tam[i] > 260])  # también los huecos entre brazos, piernas y cola
    claro = (a.max(2) - a.min(2) < 18) & (a @ LUZ > fondo @ LUZ - 26)
    m = nd.binary_propagation(m, mask=claro | m)  # manchitas claras del fondo (junto a la cola)
    fuera = nd.binary_dilation(m, iterations=5)
    # la orilla es mezcla de tinta y gris: se le quita el gris y queda tinta
    cobre = np.clip((fondo @ LUZ - a @ LUZ) / (fondo @ LUZ - 22), 0, 1)
    al = np.where(m, 0, np.where(fuera, cobre, 1))
    a = np.where((fuera & ~m & (al < .98))[..., None], [14, 12, 12], a)
    lf, nf = nd.label(al > .4)
    t = nd.sum(al > .4, lf, range(1, nf + 1))
    al = np.where(np.isin(lf, [i + 1 for i in range(nf) if t[i] > 900]) | (al <= .4), al, 0)
    return np.dstack([a, al * 255]).clip(0, 255).astype('uint8')


# pares revisados a ojo: en los demás (y en toda la carrera) el modelo deshace manos, tenis o caras
LIMPIOS = {'mama-camina': [(1, 2), (4, 5), (5, 6)], 'abrazo': [(3, 4), (6, 7)]}


def intermedios(nombre, pares, modelo):
    """dibujo de en medio entre dos del usuario (RIFE 4.25 lite, licencia MIT)"""
    import onnxruntime as ort
    red = ort.InferenceSession(modelo, providers=['CPUExecutionProvider'])

    def carga(i):
        im = Image.open(DIR / f'cuadros/{nombre}-{i}.webp')
        w, h = im.size
        b = Image.new('RGB', (-(-w // 128) * 128 + 128, -(-h // 128) * 128 + 128), (150, 150, 150))
        b.paste(im, (64, 64), im)
        return (np.asarray(b).astype('float32') / 255).transpose(2, 0, 1)[None], w, h
    for a, b in pares:
        (x, w, h), (y, _, _) = carga(a), carga(b)
        m = red.run(None, {'img0': x, 'img1': y, 'timestep': np.full((1, 1, 1, 1), .5, 'float32')})[0][0]
        im = quita_fondo(m.transpose(1, 2, 0).clip(0, 1).astype(float) * 255)[64:64 + h, 64:64 + w]
        Image.fromarray(im).save(DIR / f'cuadros/{nombre}-{a}a{b}.webp', quality=88)


def corre(nombre):
    ruta = DIR / f'secuencias/{nombre}.webp'
    P = paneles(np.asarray(Image.open(ruta).convert('RGB')))
    assert len(P) == 8, (nombre, P)
    q = [cuadro((ruta, p)) for p in P]
    h, w = min(c.shape[0] for c in q), max(c.shape[1] for c in q)
    dx = [0] * 8
    if nombre == 'abrazo':
        for i, c in enumerate(q):
            piso = np.where(c[..., 3].max(1) > 200)[0][-1]
            dx[i] = int(np.where(c[piso - 40:piso, :, 3].max(0) > 200)[0][0])
        dx = [max(dx) - d for d in dx]
    # mismo piso en todos; los que van en el aire conservan su altura respecto al resto de la fila
    suelo = [int(np.where(c[..., 3].max(1) > 200)[0][-1]) for c in q]
    ref = [max(suelo[:4]), max(suelo[4:])]
    dy = [max(ref) - (p if ref[i // 4] - p < 60 else ref[i // 4]) for i, p in enumerate(suelo)]
    lienzo = np.zeros((8, max(c.shape[0] for c in q) + max(dy), w + max(dx) + 4, 4), 'uint8')
    for i, c in enumerate(q):
        lienzo[i, dy[i]:dy[i] + c.shape[0], dx[i]:dx[i] + c.shape[1]] = c
    al = lienzo[..., 3].max(0) > 60
    v, u = np.where(al)
    lienzo = lienzo[:, v.min():v.max() + 1, u.min():u.max() + 1]
    pisos = [int(np.where(l[..., 3].max(1) > 200)[0][-1]) for l in lienzo]
    for i, l in enumerate(lienzo):
        Image.fromarray(l).save(DIR / f'cuadros/{nombre}-{i + 1}.webp', quality=92)
    return nombre, {'ancho': int(lienzo.shape[2]), 'alto': int(lienzo.shape[1]), 'pisos': pisos}


if __name__ == '__main__':
    (DIR / 'cuadros').mkdir(exist_ok=True)
    modelo = next((v for v in sys.argv[1:] if v.endswith('.onnx')), None)
    nombres = [v for v in sys.argv[1:] if not v.endswith('.onnx')] or [p.stem for p in sorted((DIR / 'secuencias').glob('*.webp'))]
    arch = DIR / 'cuadros/medidas.json'
    med = json.loads(arch.read_text()) if arch.exists() else {}
    with Pool(4) as p:
        med.update(dict(p.map(corre, nombres)))
    arch.write_text(json.dumps(med, indent=1))
    print(json.dumps(med))
    if modelo:
        for n in nombres:
            intermedios(n, LIMPIOS.get(n, []), modelo)
