"""Texturas de papel hechas en código (sin imágenes externas) para la capa "escalas".
  python3 scripts/papel.py public/assets/<video>
Crea papel-<tono>.jpg (hoja con fibras y manchas) y diente-claro.png / diente-oscuro.png
(el grano del papel que se asoma entre el lápiz)."""
import sys, pathlib
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
N = 1400
rng = np.random.default_rng(7)

def noise(size, blur):
    a = Image.fromarray((rng.random((size, size)) * 255).astype('uint8')).resize((N, N), Image.BICUBIC)
    a = np.asarray(a.filter(ImageFilter.GaussianBlur(blur)), float)
    return (a - a.mean()) / (a.std() + 1e-6)

def sheet(name, rgb, grid=None, fibers=500, dark=False):
    base = np.ones((N, N, 3)) * np.array(rgb, float)
    m = noise(9, 40) * 2.6 + noise(60, 6) * 1.6 + noise(N, 0.7) * 3.2
    base += m[..., None]
    im = Image.fromarray(np.clip(base, 0, 255).astype('uint8'))
    d = ImageDraw.Draw(im, 'RGBA')
    if grid:
        step, col = grid
        for k in range(0, N, step):
            d.line([(k, 0), (k, N)], fill=col, width=1); d.line([(0, k), (N, k)], fill=col, width=1)
    for _ in range(fibers):
        x, y = rng.random(2) * N; a = rng.random() * 6.28; L = 6 + rng.random() * 22
        c = (255, 255, 255, 26) if (dark or rng.random() < .5) else (90, 60, 30, 34)
        d.line([(x, y), (x + np.cos(a) * L, y + np.sin(a) * L)], fill=c, width=1)
    im.save(out / f'papel-{name}.jpg', quality=88)

sheet('crema', (240, 231, 211))
sheet('claro', (247, 241, 228))
sheet('kraft', (222, 198, 160), fibers=1600)
sheet('cuadros', (243, 239, 226), grid=(35, (70, 120, 170, 52)))
sheet('salvia', (214, 220, 200))
sheet('noche', (27, 35, 54), fibers=700, dark=True)

for name, rgb, strength in (('claro', (247, 240, 224), 95), ('oscuro', (27, 35, 54), 105)):
    g = noise(N, 0.9) * 0.8 + noise(500, 1.2) * 0.5
    a = np.clip((g - 0.55) * strength, 0, 150)
    rgba = np.dstack([np.full((N, N), c) for c in rgb] + [a]).astype('uint8')
    Image.fromarray(rgba).save(out / f'diente-{name}.png', optimize=True)
