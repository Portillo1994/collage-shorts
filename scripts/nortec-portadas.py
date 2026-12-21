"""Portadas de «Nortec» (sin créditos: mismas imágenes y motor del video, sin subtítulos).

  python3 scripts/nortec-portadas.py   → out/portadas/nortec-<a|b|c>-{9x16,3x4}.jpg

Todo lo importante va dentro del recorte central 3:4 (y 240–1680), que es lo que se ve en la cuadrícula de Instagram.
"""
import json, pathlib, subprocess
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'out/portadas'; OUT.mkdir(parents=True, exist_ok=True)
INK, CREAM, MUST, SKY, ORANGE, PINK = '#1f1c18', '#efe6d2', '#c99a2e', '#2f6fc4', '#e8643c', '#e2407a'
SIZE = {'tambora': (1083, 1200), 'tuba': (620, 1200), 'acordeon': (1200, 872), 'vinilo': (1200, 886), 'caja': (1200, 637)}
BG = {'type': 'newsprint', 'color': CREAM, 'ink': INK}

def img(name, x, y, w, **kw):
    iw, ih = SIZE[name]
    return {'type': 'image', 'src': f'assets/nortec/{name}.png', 'x': x, 'y': y, 'w': w, 'h': round(w * ih / iw), 'sticker': True, 'enter': 'none', **kw}

def strip(x, y, w, h, color, rotate=0, **kw):
    return {'type': 'paper', 'x': x, 'y': y, 'w': w, 'h': h, 'color': color, 'rotate': rotate, 'texture': 'halftone', 'enter': 'none', **kw}

def word(text, y, size, color, **kw):
    return {'text': text, 'at': 0, 'x': 560, 'y': y, 'size': size, 'style': 'extended', 'color': color, 'z': 30, **kw}

COVERS = {
    # A · la pregunta del final
    'a': dict(layers=[strip(540, 480, 1300, 420, SKY, -4, z=1), strip(540, 1450, 1300, 330, ORANGE, 3, z=8),
                      img('tambora', 540, 960, 720, z=5)],
              words=[word('¿BODA', 440, 165, CREAM), word('O ANTRO?', 1440, 118, CREAM)]),
    # B · la palabra partida: norteño + techno
    'b': dict(layers=[strip(540, 640, 1300, 860, MUST, -2, z=1), strip(540, 1340, 1300, 640, SKY, 2, z=2),
                      img('acordeon', 540, 730, 620, rotate=-5, z=5), img('caja', 540, 1205, 680, rotate=4, z=6)],
              words=[word('NORTEÑO', 390, 125, INK), word('+ TECHNO', 1470, 110, CREAM)]),
    # C · el lugar y el año
    'c': dict(layers=[strip(540, 560, 1300, 640, PINK, 3, z=1),
                      img('vinilo', 640, 1010, 620, rotate=10, z=4), img('tambora', 370, 1180, 560, rotate=-5, z=6)],
              words=[word('TIJUANA', 400, 132, CREAM), word('1999', 600, 210, CREAM)]),
}

def make(k):
    sc = {'id': k, 'duration': 3, 'bg': BG, 'handheld': 0, **COVERS[k]}
    p = OUT / f'nortec-{k}.json'
    json.dump({'title': k, 'fps': 30, 'grain': 0.12, 'sfx': False, 'captions': False, 'scenes': [sc]}, open(p, 'w'), ensure_ascii=False)
    r = subprocess.run(['node', 'scripts/still.mjs', str(p), '2'], cwd=ROOT, capture_output=True, text=True)
    assert r.returncode == 0, r.stderr[-800:]
    im = Image.open(ROOT / f'out/stills/nortec-{k}_2s.png').convert('RGB')
    im.save(OUT / f'nortec-{k}-9x16.jpg', quality=92)
    im.crop((0, 240, 1080, 1680)).save(OUT / f'nortec-{k}-3x4.jpg', quality=92)
    p.unlink()
    return im

with ThreadPoolExecutor(3) as ex:
    ims = list(ex.map(make, COVERS))
sheet = Image.new('RGB', (3 * 540 + 3 * 180, 960), 'white')   # revisión: 9:16 y el 3:4 a tamaño de celda
for i, im in enumerate(ims):
    sheet.paste(im.resize((540, 960)), (i * 540, 0))
    sheet.paste(im.crop((0, 240, 1080, 1680)).resize((170, 227)), (1625 + i * 180, 100))
sheet.save(ROOT / 'out/stills/nortec-portadas-hoja.png')
