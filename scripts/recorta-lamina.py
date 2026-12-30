"""Separa una lámina de personajes o poses en PNG sin fondo, todos a la misma escala y con los pies en la misma línea.
    python3 scripts/recorta-lamina.py lamina.png public/assets/elenco/pepino/poses --nombres baila,senala,sorpresa,aburrido
    python3 scripts/recorta-lamina.py lamina.png /tmp/x --hueco 1:205,880     (vacía un hueco blanco del dibujo 1; px de la lámina)
Sirve con fondo transparente (lo mejor) o blanco. Escribe también medidas.json y revision.png (los recortes sobre magenta).
Con fondo blanco no puede saber si una zona blanca encerrada es camiseta o aire: las avisa y se vacían con --hueco."""
import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

p = argparse.ArgumentParser()
p.add_argument('lamina')
p.add_argument('salida')
p.add_argument('--nombres', default='')
p.add_argument('--hueco', action='append', default=[], help='n:x,y (n = número de dibujo, desde 1)')
p.add_argument('--margen', type=int, default=24)
a = p.parse_args()

im = Image.open(a.lamina).convert('RGBA')
px = np.asarray(im).astype(float)
rgb, alfa = px[..., :3], px[..., 3]
H, W = alfa.shape
u = W / 2000  # las distancias están pensadas para una lámina de 2000 px
transparente = (alfa < 10).mean() > 0.2
r = max(2, round(3 * u))

if transparente:
    fondo = alfa < 10
else:
    claro = rgb.min(2) > 226
    pared = nd.binary_closing(~claro, iterations=r)  # cierra cortes chicos de la línea para que el fondo no se meta
    n, _ = nd.label(~pared)
    orilla = np.unique(np.concatenate([n[0], n[-1], n[:, 0], n[:, -1]]))
    fondo = nd.binary_dilation(np.isin(n, orilla[orilla > 0]), iterations=r + 2, mask=claro)

# un dibujo = todo lo que queda junto (bigotes, humo y manos sueltas incluidos)
n, c = nd.label(nd.binary_dilation(~fondo, iterations=round(9 * u)))
cajas = [(i + 1, s) for i, s in enumerate(nd.find_objects(n)) if (s[0].stop - s[0].start) > 0.12 * H]
filas = []
for i, s in sorted(cajas, key=lambda q: q[1][0].stop):
    if filas and s[0].stop - filas[-1][0][1][0].stop < 0.12 * H:
        filas[-1].append((i, s))
    else:
        filas.append([(i, s)])
orden = [q for f in filas for q in sorted(f, key=lambda q: q[1][1].start)]
nombres = [x for x in a.nombres.split(',') if x] or [f'{k + 1:02d}' for k in range(len(orden))]
if len(nombres) != len(orden):
    raise SystemExit(f'La lámina tiene {len(orden)} dibujos y diste {len(nombres)} nombres')

sal = Path(a.salida)
sal.mkdir(parents=True, exist_ok=True)
piezas, medidas, avisos = [], {}, []
for k, (i, _) in enumerate(orden):
    fig = (n == i) & ~fondo
    if not transparente:
        for h in a.hueco:
            q, xy = h.split(':')
            if int(q) == k + 1:
                x, y = map(int, xy.split(','))
                m, _ = nd.label(claro)
                if not m[y, x]:
                    raise SystemExit(f'--hueco {h}: ahí no hay blanco')
                fig &= m != m[y, x]
    ys, xs = np.where(fig)
    caja = (slice(ys.min(), ys.max() + 1), slice(xs.min(), xs.max() + 1))
    f, col = fig[caja], rgb[caja].copy()
    if transparente:
        al = alfa[caja] * f
    else:
        # la orilla es tinta mezclada con el blanco del papel: se separa en tinta + transparencia
        al = f * 255.0
        borde = f & nd.binary_dilation(~np.pad(f, 1), iterations=2)[1:-1, 1:-1] & (np.ptp(col, 2) < 40)
        al[borde] = np.clip((255 - col[borde].mean(1)) * 1.12, 0, 255)
        col[borde] = 12
    alto, ancho = f.shape
    # grosor de la línea de afuera: desde el fondo hacia adentro, por filas y columnas
    lum, g = rgb[caja].mean(2), []
    for lin, den in ((lum, f), (lum.T, f.T)):
        for t, d in zip(lin, den):
            j0 = int(np.argmax(d))
            j = j0
            while j < len(t) and (t[j] < 110 or j - j0 < 2):
                j += 1
            if 2 < j - j0 < 0.03 * alto:
                g.append(j - j0)
    linea = round(100 * float(np.median(g)) / alto, 2) if g else None
    nota = []
    if ys.min() < 3 or xs.min() < 3 or ys.max() > H - 4 or xs.max() > W - 4:
        nota.append('toca la orilla de la lámina: puede venir cortado')
    if linea and not 0.7 <= linea <= 1.2:
        nota.append(f'línea de {linea} % del alto (el estilo pide 0.75–1.15)')
    if not transparente:
        m, cc = nd.label(claro & fig)
        for q, s in enumerate(nd.find_objects(m), 1):
            area = (m[s] == q).sum()
            if area > 2500 * u * u:  # ojos, dientes y agujetas son más chicos
                yy, xx = np.where(m == q)
                j = len(yy) // 2
                nota.append(f'blanco encerrado en {xx[j]},{yy[j]} ({area} px): ¿es del dibujo o es aire?')
    medidas[nombres[k]] = {'alto': alto, 'ancho': ancho, 'linea_%': linea, 'avisos': nota}
    piezas.append((nombres[k], np.dstack([col, al]).round().astype(np.uint8), int(xs.min()), alto, ancho))

# mismo lienzo para todos: pies abajo, centro en medio, sin cambiar la escala entre ellos
LW, LH = max(q[4] for q in piezas) + 2 * a.margen, max(q[3] for q in piezas) + 2 * a.margen
hoja = Image.new('RGB', (min(4, len(piezas)) * LW, -(-len(piezas) // 4) * LH), '#ff2bd6')
for k, (nom, arr, _, alto, ancho) in enumerate(piezas):
    lz = Image.new('RGBA', (LW, LH))
    lz.paste(Image.fromarray(arr, 'RGBA'), ((LW - ancho) // 2, LH - a.margen - alto))
    lz.save(sal / f'{nom}.png')
    x, y = (k % 4) * LW, (k // 4) * LH
    hoja.paste(lz, (x, y), lz)
    ImageDraw.Draw(hoja).text((x + 8, y + 8), f'{k + 1} {nom}', fill='#fff')
hoja.save(sal / 'revision.png')
json.dump({'lienzo': [LW, LH], 'piso': LH - a.margen, 'dibujos': medidas}, open(sal / 'medidas.json', 'w'), ensure_ascii=False, indent=1)
print(f'{len(piezas)} dibujos · lienzo {LW}×{LH} · fondo {"transparente" if transparente else "blanco"}')
for nom, m in medidas.items():
    print(f"  {nom}: {m['ancho']}×{m['alto']} · línea {m['linea_%']} %" + ''.join(f'\n     ! {x}' for x in m['avisos']))
