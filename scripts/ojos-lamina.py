"""Prepara los recortes de un personaje para animarlo: los pasa a WebP y apunta dónde están sus ojos (contorno y pupila) para que el código
los haga mirar y parpadear.
   python3 scripts/ojos-lamina.py <salida.json> <carpeta destino en public/> <recorte.png> [más.png …]"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import binary_erosion, label
from scipy.spatial import ConvexHull

sal, dest = Path(sys.argv[1]), Path(sys.argv[2])
dest.mkdir(parents=True, exist_ok=True)
datos = json.loads(sal.read_text()) if sal.exists() else {}
for p in map(Path, sys.argv[3:]):
    im = Image.open(p).convert('RGBA')
    a = np.asarray(im).astype(int)
    lum = a[..., :3].min(2)
    opaco = a[..., 3] > 200
    ys, xs = np.where(a[..., 3] > 128)
    alto = ys.max() - ys.min()
    lab, k = label((lum > 226) & opaco)
    ojos = []
    for i in range(1, k + 1):
        y, x = np.where(lab == i)
        if len(y) < alto * alto * 0.0008 or y.mean() > ys.min() + alto * 0.62:
            continue
        h = ConvexHull(np.c_[x, y])
        pol = np.c_[x, y][h.vertices]
        w, t = np.ptp(pol[:, 0]), np.ptp(pol[:, 1])
        # la pupila: lo negro dentro del contorno blanco
        m = Image.new('L', im.size)
        from PIL import ImageDraw
        ImageDraw.Draw(m).polygon([tuple(map(int, q)) for q in pol], fill=255)
        negro = binary_erosion((np.asarray(m) > 0) & (lum < 90) & opaco, iterations=2)
        l2, k2 = label(negro)
        if not k2 or len(y) / h.volume < 0.7 or not 0.6 < w / t < 3.2:
            continue
        j = 1 + int(np.argmax(np.bincount(l2.ravel())[1:]))
        py, px = np.where(l2 == j)
        # color del párpado: lo que hay justo arriba del ojo
        cx, y0 = int(pol[:, 0].mean()), int(pol[:, 1].min())
        d = max(6, round(alto * 0.03))
        z = a[max(0, y0 - d):max(1, y0 - d // 2), max(0, cx - 6):cx + 7].reshape(-1, 4)
        z = z[(z[:, 3] > 200) & (z[:, :3].max(1) > 70)]
        parp = '#%02x%02x%02x' % tuple(int(v) for v in (np.median(z[:, :3], 0) if len(z) else (160, 160, 160)))
        ojos.append({'k': parp, 'c': [[int(v) for v in q] for q in pol[:: max(1, len(pol) // 28)]], 'p': [round(float(px.mean())), round(float(py.mean()))], 'r': round(max(np.ptp(px), np.ptp(py)) / 2 + 2, 1)})
    # un papel o una camisa blanca más abajo no es ojo
    arriba = min((min(q[1] for q in e['c']) for e in ojos), default=0)
    ojos = [e for e in ojos if min(q[1] for q in e['c']) < arriba + alto * 0.12]
    im.save(dest / f'{p.stem}.webp', quality=92, alpha_quality=100, method=4)
    datos[p.stem] = {'w': im.width, 'h': im.height, 'x0': int(xs.min()), 'x1': int(xs.max()), 'y0': int(ys.min()), 'y1': int(ys.max()), 'ojos': ojos}
    print(f'{p.stem}: {len(ojos)} ojos')
sal.write_text(json.dumps(datos, separators=(',', ':')) + '\n')
