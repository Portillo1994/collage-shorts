"""Fondos de «Chípil» (ilustraciones del usuario en public/assets/chipil/originales/): cada uno sale completo y con sus
plantas u objetos del frente aparte, para que al mover la cámara haya profundidad. Detrás del frente se rellena el piso.
    python3 scripts/chipil-capas.py <realesr-animevideov3.onnx>     -> public/assets/chipil/fondos/{hoy,patio,estudio}[-frente].webp
Los contornos van a mano (fracciones de la imagen) y GrabCut los ajusta a la línea de tinta."""
import os
import sys
import tempfile
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

from amplia import amplia

DIR = Path(__file__).resolve().parent.parent / 'public/assets/chipil'
W, H = 2240, 3000
FRENTE = {
    'hoy': [[(0, .775), (.04, .775), (.09, .82), (.16, .85), (.12, .9), (.13, .95), (.21, 1), (0, 1)],
            [(1, .785), (.93, .785), (.86, .87), (.88, .9), (.91, .94), (.81, 1), (1, 1)],
            [(0, 0), (.5, 0), (.44, .045), (.3, .05), (.3, .1), (.24, .12), (.15, .175), (.05, .195), (0, .2)]],
    'patio': [[(0, .775), (.07, .775), (.12, .8), (.17, .82), (.2, .86), (.22, .94), (.27, 1), (0, 1)],
              [(1, .795), (.93, .8), (.85, .815), (.81, .865), (.76, .93), (.6, .97), (.6, 1), (1, 1)]],
    'estudio': [[(0, .74), (.095, .745), (.1, .81), (.21, .825), (.24, .875), (.3, .935), (.28, 1), (0, 1)],
                [(.63, 1), (.7, .895), (.74, .89), (.74, .85), (.85, .84), (.82, .8), (.84, .73), (.9, .69), (.98, .71), (1, .8), (1, 1)]],
}


FLAMAS = {'estudio': [(.858, .75), (.914, .715), (.961, .737)]}  # las llamas se confunden con el piso


def fondo(arg):
    nom, ruta = arg
    a = cv2.resize(cv2.imread(str(ruta)), (W, H), interpolation=cv2.INTER_AREA)
    e = .25
    chico = cv2.resize(a, None, fx=e, fy=e, interpolation=cv2.INTER_AREA)
    h, w = chico.shape[:2]
    k = lambda q: np.ones((q, q), np.uint8)
    todo = np.zeros((h, w), np.uint8)
    for pts in FRENTE[nom]:
        m = np.zeros((h, w), np.uint8)
        cv2.fillPoly(m, [np.array([(x * w, y * h) for x, y in pts], np.int32)], 1)
        dentro = cv2.erode(cv2.copyMakeBorder(m, 60, 60, 60, 60, cv2.BORDER_REPLICATE), k(31))[60:-60, 60:-60]
        g = np.where(dentro > 0, cv2.GC_FGD, np.where(cv2.dilate(m, k(17)) == 0, cv2.GC_BGD, np.where(m > 0, cv2.GC_PR_FGD, cv2.GC_PR_BGD))).astype(np.uint8)
        cv2.grabCut(chico, g, None, np.zeros((1, 65)), np.zeros((1, 65)), 5, cv2.GC_INIT_WITH_MASK)
        fg = np.isin(g, (cv2.GC_FGD, cv2.GC_PR_FGD)).astype(np.uint8)
        n, lab, st, _ = cv2.connectedComponentsWithStats(fg)
        for x, y in FLAMAS.get(nom, []):
            cv2.ellipse(fg, (int(x * w), int(y * h)), (5, 14), 0, 0, 360, 1, -1)
            n, lab, st, _ = cv2.connectedComponentsWithStats(fg)
        todo |= np.isin(lab, [i for i in range(1, n) if st[i, 4] > 120]).astype(np.uint8)
    R, V, A = (chico[..., i].astype(int) for i in (2, 1, 0))
    if nom == 'hoy':  # cielo entre las hojas de la rama
        arriba = np.arange(h)[:, None] < h * .3
        todo[arriba & (A > V + 12) & (R + V + A > 330)] = 0
    if nom == 'patio':  # tierra entre los magueyes
        todo[(R > V + 38) & (R + V + A > 230)] = 0
    al = cv2.resize(cv2.morphologyEx(todo, cv2.MORPH_CLOSE, k(3)).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC)
    al = np.clip((cv2.GaussianBlur(al, (0, 0), 2.2) - .35) / .4, 0, 1)
    rell = cv2.inpaint(cv2.resize(chico, None, fx=.6, fy=.6, interpolation=cv2.INTER_AREA), cv2.dilate(cv2.resize(todo, None, fx=.6, fy=.6, interpolation=cv2.INTER_NEAREST), k(7)), 8, cv2.INPAINT_TELEA)
    rell = np.clip(cv2.resize(rell, (W, H), interpolation=cv2.INTER_CUBIC) + np.random.default_rng(3).normal(0, 4, (H, W, 1)), 0, 255)
    # el piso se rellena con el piso del centro, a la misma altura (misma perspectiva); el cielo, con el relleno liso
    for lado in (-1, 1):
        corre = np.roll(a, lado * int(W * .36), 1)
        zona = np.zeros((H, W, 1), np.float32)
        zona[int(H * .7):, (slice(int(W * .5), None) if lado > 0 else slice(None, int(W * .5)))] = 1
        rell = rell * (1 - zona) + corre * zona
    s = cv2.GaussianBlur(cv2.dilate((al > .02).astype(np.uint8), k(17)).astype(np.float32), (0, 0), 5)[..., None]
    Image.fromarray((a * (1 - s) + rell * s).astype(np.uint8)[..., ::-1]).save(DIR / f'fondos/{nom}.webp', quality=86)
    Image.fromarray(np.dstack([a[..., ::-1], (al * 255).astype(np.uint8)])).save(DIR / f'fondos/{nom}-frente.webp', quality=88)
    return nom


if __name__ == '__main__':
    g = Path(os.environ.get('GRANDES') or tempfile.mkdtemp())
    for n in FRENTE:
        if not (g / f'{n}.png').exists():
            amplia(Image.open(DIR / f'originales/{n}.webp'), sys.argv[1]).save(g / f'{n}.png', compress_level=1)
    with ProcessPoolExecutor(3) as p:
        print(list(p.map(fondo, [(n, g / f'{n}.png') for n in FRENTE])))
