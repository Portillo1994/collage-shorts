"""Piezas de «Chípil»: separa los fondos pintados en capas y pasa los personajes (SVG del usuario) a WebP.
    pip install opencv-python-headless pillow numpy
    python3 scripts/chipil-capas.py <carpeta con calle.png lago.png … noche.png>      -> public/assets/chipil/
Los contornos de cada capa se dieron a mano (fracciones de la imagen) y GrabCut los ajusta a la línea de tinta.
Lo que queda detrás de cada capa se rellena, para que la cámara pueda moverse sin huecos."""
import json
import subprocess
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

RAIZ = Path(__file__).resolve().parent.parent
SAL = RAIZ / 'public/assets/chipil'
CAPAS = {
    'calle': {'medio': [(0, .335), (.1, .37), (.18, .425), (.17, .5), (.45, .5), (.52, .56), (.62, .5), (.74, .49), (.73, .44), (.85, .35), (1, .35), (1, 1), (0, 1)]},
    'lago': {'medio': [(0, .6), (.1, .6), (.2, .64), (.3, .7), (.5, .715), (.57, .69), (.565, .63), (.62, .63), (.8, .67), (.84, .6), (.95, .575), (1, .57), (1, 1), (0, 1)]},
    'patio': {'medio': [(0, .265), (.12, .29), (.3, .41), (.34, .44), (.28, .455), (.28, .495), (.72, .495), (.74, .4), (.84, .35), (.95, .3), (1, .33), (1, 1), (0, 1)]},
    'casa': {'cuna': [(.835, .215), (.86, .215), (.955, .37), (.955, .45), (.9, .49), (.82, .49), (.75, .45), (.74, .37)]},
    'camino': {'medio': [(0, .61), (.14, .62), (.155, .57), (.2, .54), (.24, .48), (.28, .56), (.375, .57), (.385, .5), (.42, .49), (.425, .43), (.45, .43), (.455, .5), (.5, .5), (.53, .43), (.575, .5), (.585, .5), (.59, .47), (.6, .52), (.65, .5), (.7, .55), (.75, .53), (.76, .47), (.785, .47), (.8, .5), (.85, .5), (.86, .58), (.95, .58), (.953, .42), (.97, .42), (.975, .5), (1, .5), (1, 1), (0, 1)]},
    'sala': {'medio': [(0, .43), (.18, .42), (.19, .6), (.18, .575), (.82, .575), (.83, .6), (.88, .6), (.87, .45), (1, .45), (1, 1), (0, 1)]},
    'noche': {'medio': [(0, .37), (.2, .4), (.22, .45), (.41, .56), (.4, .59), (.36, .59), (.36, .71), (.7, .71), (.76, .6), (.8, .5), (.92, .42), (1, .43), (1, 1), (0, 1)],
              'frente': [(.58, 1), (.62, .95), (.66, .87), (.72, .84), (.8, .86), (.82, .79), (.9, .8), (.95, .81), (1, .82), (1, 1)]},
}
# dibujos que salen en el video y su alto en pixeles
DIBUJOS = ['mama', 'mama-camina', 'mama-piensa', 'mama-ofrece', 'mama-sentada', 'nino', 'nino-corre', 'nino-brazos', 'nino-enojado', 'nino-perfil', 'nino-frente',
           'flor', 'flor-frente', 'flor-espalda', 'sacerdote', 'mama-cara-carino', 'mama-cara-sorpresa', 'mama-cara-preocupada', 'nino-cara-preocupado', 'nino-cara-asombro',
           'nino-cara-contento', 'nino-cara-piensa', 'flor-cara-calma', 'flor-cara-feliz', 'flor-cara-rie', 'flor-cara-sorpresa', 'flor-cara-triste']


def fondo(arg):
    nombre, carpeta = arg
    a = cv2.imread(f'{carpeta}/{nombre}.png')
    if nombre == 'camino':
        a = cv2.resize(a, None, fx=1.7, fy=1.7, interpolation=cv2.INTER_LANCZOS4)
        a = cv2.addWeighted(a, 1.5, cv2.GaussianBlur(a, (0, 0), 2.2), -0.5, 0)
    alto, ancho = a.shape[:2]
    atras = a.copy()
    for capa, pts in CAPAS.get(nombre, {}).items():
        p = np.array([(x * ancho, y * alto) for x, y in pts], np.int32)
        m = np.zeros((alto, ancho), np.uint8)
        cv2.fillPoly(m, [p], 1)
        e = .3 if nombre != 'camino' else .22  # GrabCut a escala chica: basta para seguir la línea
        chico, mc = cv2.resize(a, None, fx=e, fy=e, interpolation=cv2.INTER_AREA), cv2.resize(m, None, fx=e, fy=e, interpolation=cv2.INTER_NEAREST)
        k = lambda q: np.ones((q, q), np.uint8)
        banda = 25 if capa != 'cuna' else 13
        dentro = cv2.erode(cv2.copyMakeBorder(mc, 40, 40, 40, 40, cv2.BORDER_REPLICATE), k(banda))[40:-40, 40:-40]
        g = np.where(dentro > 0, cv2.GC_FGD, np.where(cv2.dilate(mc, k(banda)) == 0, cv2.GC_BGD, np.where(mc > 0, cv2.GC_PR_FGD, cv2.GC_PR_BGD))).astype(np.uint8)
        cv2.grabCut(chico, g, None, np.zeros((1, 65)), np.zeros((1, 65)), 4, cv2.GC_INIT_WITH_MASK)
        fg = np.isin(g, (cv2.GC_FGD, cv2.GC_PR_FGD)).astype(np.uint8)
        n, lab, st, _ = cv2.connectedComponentsWithStats(fg)
        fg = np.isin(lab, [i for i in range(1, n) if st[i, 4] > 160]).astype(np.uint8)
        al = cv2.resize(cv2.morphologyEx(fg, cv2.MORPH_CLOSE, k(3)).astype(np.float32), (ancho, alto), interpolation=cv2.INTER_CUBIC)
        al = np.clip((cv2.GaussianBlur(al, (0, 0), 2) - .35) / .4, 0, 1)
        # relleno detrás: solo una franja junto al borde (o toda la pieza si es suelta)
        lleno = (al > .02).astype(np.uint8)
        ac = cv2.resize(atras, None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA)
        lc = cv2.dilate(cv2.resize(lleno, (ac.shape[1], ac.shape[0]), interpolation=cv2.INTER_NEAREST), k(5))
        rell = cv2.resize(cv2.inpaint(ac, lc, 6, cv2.INPAINT_TELEA), (ancho, alto), interpolation=cv2.INTER_CUBIC)
        rell = np.clip(rell + np.random.default_rng(3).normal(0, 4, (alto, ancho, 1)), 0, 255)
        suave = cv2.GaussianBlur(cv2.dilate(lleno, k(15)).astype(np.float32), (0, 0), 4)[..., None]
        x0, y0, x1, y1 = [int(v) for v in (p[:, 0].min(), p[:, 1].min(), p[:, 0].max(), p[:, 1].max())]
        if capa != 'frente':
            atras = (atras * (1 - suave) + rell * suave).astype(np.uint8)
        Image.fromarray(np.dstack([a[..., ::-1], (al * 255).astype(np.uint8)])).save(SAL / f'fondos/{nombre}-{capa}.webp', quality=88)
    Image.fromarray(atras[..., ::-1]).save(SAL / f'fondos/{nombre}.webp', quality=88)
    return nombre


def personajes(carpeta):
    js = '''const {chromium}=require('playwright');const fs=require('fs');const [D,O,...L]=process.argv.slice(2);(async()=>{const b=await chromium.launch();
await Promise.all([0,1,2].map(async k=>{const p=await b.newPage();for(const n of L.filter((_,i)=>i%3===k)){const s=fs.readFileSync(D+'/'+n+'.svg','utf8');const w=+s.match(/width="(\\d+)"/)[1],h=+s.match(/height="(\\d+)"/)[1];
const H=Math.min(h,n.includes('cara')?600:1300),W=Math.round(w*H/h);await p.setViewportSize({width:W,height:H});await p.setContent(`<body style="margin:0"><img style="display:block;width:${W}px;height:${H}px" src="data:image/svg+xml;base64,${Buffer.from(s).toString('base64')}">`);
await p.evaluate(()=>document.images[0].decode());await p.screenshot({path:O+'/'+n+'.png',omitBackground:true})}}));await b.close()})()'''
    tmp = Path(carpeta) / 'png'
    tmp.mkdir(exist_ok=True)
    (tmp / 'r.cjs').write_text(js)
    subprocess.run(['node', str(tmp / 'r.cjs'), str(RAIZ / 'public/assets/personajes-mx'), str(tmp), *DIBUJOS], check=True, env={**__import__('os').environ, 'NODE_PATH': subprocess.run(['npm', 'root', '-g'], capture_output=True, text=True).stdout.strip()})
    dim = {}
    for n in DIBUJOS:
        im = Image.open(tmp / f'{n}.png').convert('RGBA')
        dim[n] = round(im.width / im.height, 4)
        if n == 'mama':  # el brazo de enfrente va suelto, para que abrace por encima del niño
            a = np.array(im)
            h, w = a.shape[:2]
            z = np.zeros((h, w), np.uint8)
            cv2.fillPoly(z, [np.array([(x * w, y * h) for x, y in [(.44, .485), (.57, .487), (.6, .56), (.67, .59), (.8, .585), (.87, .62), (.87, .675), (.8, .7), (.68, .695), (.56, .65), (.47, .58)]], np.int32)], 1)
            r, g, b = (a[..., i].astype(int) for i in range(3))
            verde = ((g > r + 40) & (b > r + 30) & (z > 0)).astype(np.uint8)
            verde = cv2.morphologyEx(verde, cv2.MORPH_CLOSE, np.ones((15, 15), np.uint8))
            brazo = cv2.dilate(verde, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (19, 19))) & z
            s = a.copy()
            s[..., 3] = np.where(brazo > 0, a[..., 3], 0)
            Image.fromarray(s).save(SAL / 'mama-brazo.webp', quality=92)
            borde = cv2.dilate(brazo, np.ones((5, 5), np.uint8)) & cv2.erode((a[..., 3] > 200).astype(np.uint8), np.ones((3, 3), np.uint8))
            borde[:int(.492 * h)] = 0
            a[borde > 0] = (250, 240, 220, 255)
            Image.fromarray(a).save(SAL / 'mama-sinbrazo.webp', quality=92)
            dim['mama-brazo'] = dim['mama-sinbrazo'] = dim[n]
        im.save(SAL / f'{n}.webp', quality=92)
    (RAIZ / 'src/lib/chipil.medidas.json').write_text(json.dumps(dim, indent=1))
    return 'personajes'


if __name__ == '__main__':
    (SAL / 'fondos').mkdir(parents=True, exist_ok=True)
    with ProcessPoolExecutor(4) as ex:
        tareas = [ex.submit(personajes, sys.argv[1])] + [ex.submit(fondo, (n, sys.argv[1])) for n in ['camino', 'calle', 'lago', 'celda', 'patio', 'casa', 'sala', 'noche']]
        for t in tareas:
            print(t.result(), flush=True)
