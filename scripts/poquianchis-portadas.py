"""Portadas del short «Las Poquianchis»: tres opciones (A, B, C) como escenas fijas de una sola toma.
Genera videos/poquianchis-portada-{a,b,c}.json; se sacan con `npm run still -- videos/poquianchis-portada-a.json 3.9`
y se recortan a 3:4 (1080×1440, centro) para la cuadrícula de Instagram y el feed de Facebook.
Todo el texto va entre y≈300 y 1600 para que sobreviva al recorte 3:4."""
import json, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
A = 'assets/poquianchis/'
INK, RED, MUSTARD, CREAM, GOLD, NIGHT = '#2A241C', '#7a1f1a', '#c99a2e', '#f4eedf', '#e9c88a', '#141210'
DARK = {'type': 'desk', 'tone': 'ink', 'folder': False}
STILL = {'enter': 'none', 'at': 0, 'dof': False}


def img(name, x, y, w, aspect, **kw):
    base = {'type': 'image', 'src': A + name, 'x': x, 'y': y, 'w': w, 'h': round(w / aspect), **STILL}
    base.update({'sticker': True} if name.endswith('.png') else {'torn': True})
    base.update(kw)
    return base


def paper(x, y, w, h, color, rotate=-2, z=4, seed=3, texture=None):
    p = {'type': 'paper', 'x': x, 'y': y, 'w': w, 'h': h, 'color': color, 'rotate': rotate, 'z': z, 'seed': seed, **STILL}
    if texture:
        p['texture'] = texture
    return p


def label(text, x, y, variant='tag', size=38, rotate=0, color=INK, z=8, **kw):
    return {'type': 'label', 'x': x, 'y': y, 'text': text, 'variant': variant, 'size': size, 'rotate': rotate, 'color': color,
            'z': z, **STILL, **kw}


def word(text, y, size, style='extended', color=INK, x=540, rotate=0, z=9):
    w = {'text': text, 'at': 0, 'y': y, 'x': x, 'size': size, 'style': style, 'color': color, 'z': z}
    if rotate:
        w['rotate'] = rotate
    return w


PORTADAS = {
    # A — el dato: 91 cuerpos en un rancho
    'a': dict(
        layers=[
            img('rancho.jpg', 540, 1000, 1000, 1400 / 1886, rotate=-1.5, seed=7, z=1),
            paper(540, 520, 1020, 250, CREAM, rotate=-1.5, seed=4),
            img('pala.png', 905, 1060, 210, 357 / 1400, rotate=10, z=5),
            paper(540, 1310, 1070, 360, MUSTARD, rotate=-2.5, seed=9, texture='halftone', z=6),
            label('EXPEDIENTE Nº 02', 330, 360, size=40, rotate=-3, bg=CREAM),
            label('GUANAJUATO · 1964', 780, 1520, size=34, rotate=2, bg=CREAM),
        ],
        words=[word('LAS', 455, 58, 'extended', RED), word('POQUIANCHIS', 545, 92),
               word('91', 1290, 240, 'playfair', x=205), word('CUERPOS', 1310, 96, x=700)],
    ),
    # B — las cuatro hermanas, de espaldas
    'b': dict(
        layers=[
            img('siluetas.png', 540, 1150, 1000, 1000 / 888, z=2),
            img('encaje.png', 60, 960, 150, 393 / 1400, z=3),
            img('rosa.png', 965, 1250, 105, 339 / 1400, rotate=-14, z=4),
            paper(540, 1520, 1070, 230, MUSTARD, rotate=-2, seed=5, texture='halftone', z=6),
            label('EXPEDIENTE Nº 02', 330, 360, size=40, rotate=-3, bg=CREAM),
        ],
        words=[word('CUATRO', 520, 172, color=CREAM), word('hermanas', 665, 150, 'script', GOLD),
               word('LAS POQUIANCHIS', 1525, 74)],
    ),
    # C — el cierre: las víctimas sin nombre
    'c': dict(
        layers=[
            img('cruces.jpg', 540, 960, 1069, 1069 / 1900, rotate=0, seed=5, z=1, plain=True),
            img('rosa.png', 820, 1000, 150, 339 / 1400, rotate=-12, z=4),
            paper(540, 1250, 1060, 300, NIGHT, rotate=-2, seed=8, z=5),
            label('LAS POQUIANCHIS · 1964', 540, 1450, size=40, rotate=1, bg=CREAM),
            label('91 VÍCTIMAS', 540, 520, variant='stamp', size=96, rotate=-8, color=RED, z=7),
        ],
        words=[word('SIN NOMBRE', 1250, 108, color=CREAM)],
    ),
}

for k, p in PORTADAS.items():
    v = {'title': f'portada {k}', 'fps': 30, 'grain': 0.1,
         'scenes': [{'id': 'portada', 'duration': 4, 'bg': DARK, 'layers': p['layers'], 'words': p['words']}]}
    json.dump(v, open(ROOT / f'videos/poquianchis-portada-{k}.json', 'w'), ensure_ascii=False, indent=1)
print('ok', ', '.join(PORTADAS))
