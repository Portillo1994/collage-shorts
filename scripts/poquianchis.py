"""Genera videos/poquianchis.json a partir de los tiempos por palabra de la toma de voz (expediente Nº 02).
Mismo método que scripts/naves-cortes.py: escenas cortadas al inicio de cada frase, tiempos absolutos de la voz
pasados a relativos, documentos reales colocados con clip() y apuntados con pt(u, v).
Estilo: collage sepia (grabados de Posada, mapa real, recortes de objetos) sobre el escritorio oscuro."""
import json, math, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
words = json.load(open(ROOT / 'videos/poquianchis.words.json'))
INK, RED, MUSTARD, CREAM, GOLD = '#2A241C', '#7a1f1a', '#c99a2e', '#f4eedf', '#e9c88a'
END = 43.18
A = 'assets/poquianchis/'

def W(word, after=0.0):
    """Segundo absoluto en que empieza la primera palabra que empieza con `word` después de `after`."""
    for w, a, b in words:
        if a >= after and w.lower().strip('¿?.,').startswith(word.lower()):
            return a
    raise KeyError(word)

ASPECT = {
    'mapa-guanajuato-tinta.jpg': 1400 / 1204, 'posada-mujer-rebozo.jpg': 1400 / 3127, 'posada-mujer-prision.jpg': 1400 / 1667,
    'posada-juicio.jpg': 1280 / 988, 'posada-ataud.jpg': 1280 / 1783, 'posada-panteon.jpg': 1280 / 1420,
}
IMG = {  # ancho / alto de los recortes y fotos generadas
    'rancho.jpg': 1400 / 1886, 'rejas.jpg': 1400 / 1867, 'cruces.jpg': 1069 / 1900,
    'siluetas.png': 1000 / 888, 'puerta.png': 719 / 1400, 'letrero.png': 1000 / 703, 'pala.png': 357 / 1400,
    'maleta.png': 1000 / 861, 'huaraches.png': 1000 / 653, 'rosa.png': 339 / 1400, 'rebozo.png': 1000 / 910,
    'cubeta.png': 1000 / 1369, 'veladora.png': 570 / 1400, 'encaje.png': 393 / 1400,
}

def clip(name, x, y, w, rotate=0.0, credit=True, **kw):
    pad = 34
    iw = w - 2 * pad
    ih = iw / ASPECT[name]
    h = ih + 2 * pad + (44 if credit else 0)
    layer = {'type': 'clipping', 'src': A + name, 'x': x, 'y': y, 'w': w, 'h': round(h), 'rotate': rotate, **kw}
    if credit is not True and credit:
        layer['credit'] = credit
    c, s = math.cos(math.radians(rotate)), math.sin(math.radians(rotate))
    def pt(u, v):
        px = -w / 2 + pad + u * iw
        py = -h / 2 + pad + v * ih
        return [round(x + px * c - py * s), round(y + px * s + py * c)]
    pt.frac = lambda u, v: (round((pad + u * iw) / w, 4), round((pad + v * ih) / h, 4))
    return layer, pt

def img(name, x, y, w, **kw):
    """Recorte (PNG sin fondo → sticker) o foto generada (JPG → papel rasgado)."""
    base = {'type': 'image', 'src': A + name, 'x': x, 'y': y, 'w': w, 'h': round(w / IMG[name])}
    base.update({'sticker': True} if name.endswith('.png') else {'torn': True})
    base.update(kw)
    return base

def at_img(L, u, v):
    """Punto (u, v) de una capa image sin rotar."""
    return [round(L['x'] - L['w'] / 2 + u * L['w']), round(L['y'] - L['h'] / 2 + v * L['h'])]

scenes = []
def scene(sid, start, keys):
    def deco(fn):
        scenes.append((sid, start, keys, fn))
        return fn
    return deco

DARK = {'type': 'desk', 'tone': 'ink', 'folder': False}  # cartón negro: los textos no se pierden en la madera
C = [540, 960]

def stamp(text, x, y, at, size=120, rotate=-10, color=RED, z=6):
    return {'type': 'label', 'x': x, 'y': y, 'text': text, 'variant': 'stamp', 'size': size, 'rotate': rotate, 'color': color,
            'enter': 'stamp', 'at': at, 'z': z, 'dof': False}

def tag(text, x, y, at, size=38, z=7, rotate=0):
    return {'type': 'label', 'x': x, 'y': y, 'text': text, 'variant': 'tag', 'bg': CREAM, 'color': INK, 'size': size, 'at': at,
            'enter': 'pop', 'z': z, 'dof': False, 'rotate': rotate}

def banda(x, y, w, h, at, rotate=-3, z=4):
    """Tira de papel mostaza rasgada (como la banda de cartel de la referencia)."""
    return {'type': 'paper', 'x': x, 'y': y, 'w': w, 'h': h, 'color': MUSTARD, 'texture': 'halftone', 'rotate': rotate,
            'enter': 'glide-right', 'enterDur': 9, 'at': at, 'z': z, 'dof': False}

def encaje(x, at=0, rotate=0, parallax=1.18):
    return img('encaje.png', x, 960, 150, rotate=rotate, at=at, enter='none', parallax=parallax, z=9, dof=False)

def mapa(**kw):
    return clip('mapa-guanajuato-tinta.jpg', 540, 940, 1000, rotate=1, fold='v', age=0.55, enter='land', at=0, tape=True, z=2,
                credit='Mapa del estado de Guanajuato · Library of Congress', **kw)

# puntos del mapa real (fracciones del escaneo)
LEON, RINCON, JALISCO = (0.265, 0.356), (0.206, 0.399), (0.075, 0.43)

def rancho(**kw):
    return img('rancho.jpg', 540, 930, 860, rotate=-1.5, seed=7, z=2, **kw)

# 1 ── Gancho: el rancho, la pala y el contador de cuerpos
@scene('gancho', 0.0, ['1964', 'noventa', 'cuerpos'])
def _(r):
    t91 = r(W('noventa'))
    R = rancho(enter='glide-up', enterFrom=0.72, enterDur=10, at=0)
    house = at_img(R, 0.5, 0.52)
    return dict(
        bg=DARK,
        camera={'keys': [{'t': 0, 'scale': 1.55, 'focus': house}, {'t': 0.35, 'scale': 1.3, 'focus': house},
                         {'t': 2.4, 'scale': 1.22, 'focus': house}, {'t': 3.2, 'scale': 1.0, 'focus': C},
                         {'t': t91, 'scale': 1.03, 'focus': [540, 1000]}, {'t': t91 + 0.15, 'scale': 1.1, 'focus': [540, 1080]},
                         {'t': 7.97, 'scale': 1.14, 'focus': [540, 1090]}]},
        layers=[
            R,
            {'type': 'label', 'x': 360, 'y': 650, 'text': 'EXPEDIENTE Nº 02', 'variant': 'tag', 'size': 40, 'rotate': -3, 'at': 0,
             'enter': 'none', 'z': 8, 'dof': False},
            tag('ENERO · 1964', 730, 740, r(W('1964')), size=34, rotate=2),
            img('pala.png', 830, 1240, 190, rotate=8, at=r(W('excavó')), enter='glide-up', enterDur=10, parallax=1.15, z=6),
            {'type': 'paper', 'x': 500, 'y': 1270, 'w': 820, 'h': 330, 'color': MUSTARD, 'texture': 'halftone', 'rotate': -2.5,
             'enter': 'glide-right', 'enterDur': 9, 'at': t91 - 0.15, 'z': 5, 'dof': False},
        ],
        words=[{'text': '91', 'countFrom': 0, 'at': t91, 'y': 1235, 'x': 250, 'size': 170, 'style': 'playfair', 'color': INK, 'z': 6},
               {'text': 'CUERPOS', 'at': r(W('cuerpos')) - 0.05, 'y': 1270, 'x': 610, 'size': 78, 'style': 'extended', 'color': INK, 'z': 6}],
    )

# 2 ── Cuatro hermanas: siluetas de espaldas (sin rostros)
@scene('hermanas', 7.97, ['cuatro', 'hermanas'])
def _(r):
    S = img('siluetas.png', 540, 1050, 900, enter='land', at=0, z=3)
    return dict(
        bg=DARK,
        camera={'keys': [{'t': 0, 'scale': 1.0, 'focus': C}, {'t': 1.88, 'scale': 1.12, 'focus': [540, 1000]}]},
        layers=[
            S,
            encaje(60, rotate=1),
        ],
        words=[{'text': 'CUATRO', 'at': r(W('cuatro')), 'y': 640, 'size': 150, 'style': 'extended', 'color': CREAM, 'z': 6},
               {'text': 'hermanas', 'at': r(W('hermanas')), 'y': 770, 'size': 110, 'style': 'script', 'color': GOLD, 'z': 6}],
    )

# 3 ── El apodo: banda mostaza tipo cartel, grabado de Posada y la rosa seca
@scene('apodo', 9.85, ['bajío', 'poquianchis'])
def _(r):
    t = r(W('poquianchis'))
    P, pp = clip('posada-mujer-rebozo.jpg', 300, 900, 430, rotate=-3, age=0.6, enter='land', at=0, tape=True, z=2,
                 credit='J. G. Posada · The Met · CC0')
    return dict(
        bg=DARK,
        camera={'keys': [{'t': 0, 'scale': 1.0, 'focus': C}, {'t': t - 0.2, 'scale': 1.04, 'focus': [540, 980]},
                         {'t': t + 0.1, 'scale': 1.12, 'focus': [540, 1080]}, {'t': 2.69, 'scale': 1.15, 'focus': [540, 1090]}]},
        layers=[
            P,
            img('rebozo.png', 760, 760, 420, rotate=8, enter='glide-left', at=0.2, z=3, parallax=0.92),
            tag('EN EL BAJÍO', 700, 1010, r(W('bajío')), size=36, rotate=-2),
            banda(540, 1200, 1000, 230, t - 0.12),
        ],
        words=[{'text': 'las', 'at': r(W('las', 10.9)), 'y': 1110, 'x': 230, 'size': 80, 'style': 'script', 'color': INK, 'z': 6},
               {'text': 'POQUIANCHIS', 'at': t, 'y': 1215, 'size': 80, 'style': 'extended', 'color': INK, 'z': 6}],
    )

# 4 ── Los burdeles: mapa real del estado, Guanajuato y la frontera con Jalisco
@scene('burdeles', 12.54, ['burdeles', 'guanajuato', 'jalisco'])
def _(r):
    L, pt = mapa()
    gto, jal = pt(*RINCON), pt(*JALISCO)
    return dict(
        bg=DARK,
        camera={'keys': [{'t': 0, 'scale': 1.0, 'focus': C}, {'t': r(W('guanajuato', 12.6)), 'scale': 1.0, 'focus': C},
                         {'t': r(W('guanajuato', 12.6)) + 0.45, 'scale': 1.7, 'focus': [gto[0] + 60, gto[1]]},
                         {'t': r(W('jalisco')), 'scale': 1.72, 'focus': [gto[0] + 30, gto[1]]},
                         {'t': 2.25, 'scale': 1.6, 'focus': [(gto[0] + jal[0]) // 2 + 40, gto[1]]}]},
        layers=[
            L,
            tag('GUANAJUATO', gto[0] + 150, gto[1] - 130, r(W('guanajuato', 12.6)) + 0.1, size=34, rotate=-2),
            tag('JALISCO', jal[0] + 110, jal[1] + 90, r(W('jalisco')), size=34, rotate=3),
        ],
        words=[{'text': 'BURDELES', 'at': r(W('burdeles')), 'y': 1440, 'size': 120, 'style': 'extended', 'color': CREAM, 'z': 6}],
    )

# 5 ── El engaño: la maleta y el anuncio de trabajo (nota, no periódico)
@scene('engano', 14.79, ['engaño', 'sirvienta'])
def _(r):
    return dict(
        bg=DARK,
        camera={'keys': [{'t': 0, 'scale': 1.0, 'focus': C}, {'t': r(W('trabajo')), 'scale': 1.0, 'focus': C},
                         {'t': r(W('trabajo')) + 0.4, 'scale': 1.2, 'focus': [560, 1150]}, {'t': 3.29, 'scale': 1.24, 'focus': [560, 1160]}]},
        layers=[
            img('maleta.png', 430, 860, 620, rotate=-4, enter='land', at=0, z=2),
            img('huaraches.png', 760, 640, 300, rotate=12, enter='glide-left', at=0.3, z=3, parallax=0.92),
            {'type': 'note', 'x': 560, 'y': 1270, 'w': 760, 'title': 'SE SOLICITA', 'lines': ['muchacha para servir', 'en casa · buen sueldo'],
             'typing': True, 'enter': 'settle', 'at': r(W('trabajo')) - 0.1, 'rotate': 2, 'tape': True, 'z': 4},
            stamp('ENGAÑO', 520, 980, r(W('engaño')), size=130, rotate=-12, z=7),
        ],
    )

NOTE62 = {'type': 'note', 'x': 540, 'y': 1000, 'w': 800, 'title': 'GUANAJUATO · 1962', 'lines': ['el estado cierra', 'los burdeles'], 'rotate': -2, 'z': 3}

# 6 ── 1962: el estado cierra los burdeles
@scene('cierre62', 18.08, ['1962', 'cerró'])
def _(r):
    return dict(
        bg=DARK,
        camera={'keys': [{'t': 0, 'scale': 1.0, 'focus': C}, {'t': 3.88, 'scale': 1.1, 'focus': [540, 1010]}]},
        layers=[
            {**NOTE62, 'typing': True, 'enter': 'land', 'at': r(W('el', 19.0))},
            {'type': 'scribble', 'x': 0, 'y': 0, 'points': [[250, 1090], [420, 1080], [600, 1095], [800, 1085]], 'color': RED, 'width': 9,
             'dur': 0.5, 'at': r(W('cerró')) + 0.25, 'z': 5, 'dof': False},
        ],
        words=[{'text': '1962', 'countFrom': 1950, 'at': r(W('1962')), 'y': 650, 'size': 190, 'style': 'playfair', 'color': GOLD, 'z': 6}],
    )

# 7 ── Corte seco: «Ellas no.»
@scene('ellasno', 21.96, ['ellas'])
def _(r):
    return dict(
        transition='cut', bg=DARK,
        camera={'keys': [{'t': 0, 'scale': 1.3, 'focus': [540, 1000]}, {'t': 1.05, 'scale': 1.36, 'focus': [540, 1000]}]},
        layers=[
            {**NOTE62, 'enter': 'none', 'at': 0},
            {'type': 'scribble', 'x': 0, 'y': 0, 'points': [[250, 1090], [420, 1080], [600, 1095], [800, 1085]], 'color': RED, 'width': 9,
             'dur': 0.01, 'at': -1, 'z': 5, 'dof': False},
            stamp('ELLAS NO', 520, 1000, r(W('no', 22.0)), size=92, rotate=-8, z=7),
        ],
    )

# 8 ── El rancho Loma del Ángel: la puerta con candado, el letrero, la veladora
@scene('loma', 23.01, ['encerraron', 'loma', 'desaparecían'])
def _(r):
    D = img('puerta.png', 400, 960, 540, rotate=-2, enter='land', at=0, z=2)
    lock = at_img(D, 0.28, 0.47)
    return dict(
        bg=DARK,
        camera={'keys': [{'t': 0, 'scale': 1.0, 'focus': C}, {'t': r(W('encerraron')), 'scale': 1.0, 'focus': C},
                         {'t': r(W('encerraron')) + 0.4, 'scale': 2.0, 'focus': lock}, {'t': r(W('loma')) - 0.15, 'scale': 2.05, 'focus': lock},
                         {'t': r(W('loma')) + 0.3, 'scale': 1.08, 'focus': [560, 1050]}, {'t': 4.62, 'scale': 1.12, 'focus': [560, 1080]}]},
        layers=[
            D,
            img('letrero.png', 700, 790, 440, rotate=5, enter='glide-left', at=r(W('loma')) - 0.1, enterDur=10, z=4, parallax=0.95),
            tag('LOMA DEL ÁNGEL', 690, 1180, r(W('loma')) + 0.2, size=44, rotate=-3),
            img('veladora.png', 810, 1380, 150, at=r(W('desaparecían')) - 0.1, enter='glide-up', enterDur=12, z=6, parallax=1.15),
        ],
        words=[{'text': 'desaparecían', 'at': r(W('desaparecían')), 'y': 1430, 'x': 420, 'size': 104, 'style': 'script', 'color': GOLD, 'z': 6}],
    )

# 9 ── La fuga: huaraches y el hilo rojo del rancho a León en el mapa real
@scene('fuga', 27.63, ['escapó', 'león'])
def _(r):
    L, pt = mapa()
    rin, leon = pt(*RINCON), pt(*LEON)
    mid = [(rin[0] + leon[0]) // 2 + 60, (rin[1] + leon[1]) // 2]
    return dict(
        bg=DARK,
        camera={'keys': [{'t': 0, 'scale': 1.0, 'focus': C}, {'t': r(W('escapó')) - 0.2, 'scale': 1.0, 'focus': C},
                         {'t': r(W('escapó')) + 0.4, 'scale': 1.5, 'focus': mid}, {'t': 3.17, 'scale': 1.56, 'focus': mid}]},
        layers=[
            L,
            {'type': 'pin', 'x': rin[0], 'y': rin[1], 'color': RED, 'at': 0.6, 'enter': 'drop', 'z': 5},
            tag('EL RANCHO', rin[0] - 10, rin[1] + 70, 0.75, size=26, rotate=-3),
            {'type': 'string', 'x': 0, 'y': 0, 'from': rin, 'to': leon, 'at': r(W('llegó')) - 0.1, 'dur': 0.6, 'z': 6},
            {'type': 'pin', 'x': leon[0], 'y': leon[1], 'color': RED, 'at': r(W('policía', 27.6)) - 0.1, 'enter': 'drop', 'z': 5},
            tag('LEÓN', leon[0] + 40, leon[1] - 70, r(W('policía', 27.6)), size=30, rotate=2),
            img('huaraches.png', 330, 1000, 300, rotate=-8, at=r(W('escapó')) - 0.1, enter='glide-right', enterDur=9, parallax=1.2, z=8),
        ],
        words=[{'text': 'ESCAPÓ', 'at': r(W('escapó')), 'y': 680, 'size': 150, 'style': 'extended', 'color': CREAM, 'z': 9}],
    )

# 10 ── La sentencia: escena de juicio de Posada y 40 AÑOS
@scene('sentencia', 30.80, ['sentenciadas', 'cuarenta', 'máxima'])
def _(r):
    J, jp = clip('posada-juicio.jpg', 540, 900, 900, rotate=-1.5, age=0.6, enter='land', at=0, tape=True, z=2,
                 credit='J. G. Posada, «Escena de juicio» · The Met · CC0')
    judge = jp(0.5, 0.35)
    return dict(
        bg=DARK,
        camera={'keys': [{'t': 0, 'scale': 1.0, 'focus': C}, {'t': r(W('sentenciadas')), 'scale': 1.0, 'focus': C},
                         {'t': r(W('sentenciadas')) + 0.5, 'scale': 1.5, 'focus': judge}, {'t': r(W('cuarenta')) - 0.1, 'scale': 1.55, 'focus': judge},
                         {'t': r(W('cuarenta')) + 0.3, 'scale': 1.05, 'focus': [540, 1080]}, {'t': 4.09, 'scale': 1.08, 'focus': [540, 1090]}]},
        layers=[
            J,
            banda(540, 1280, 960, 320, r(W('cuarenta')) - 0.15, rotate=2),
            stamp('PENA MÁXIMA', 600, 1110, r(W('máxima')), size=84, rotate=-8, z=8),
        ],
        words=[{'text': '40', 'countFrom': 0, 'at': r(W('cuarenta')), 'y': 1255, 'x': 260, 'size': 160, 'style': 'playfair', 'color': INK, 'z': 7},
               {'text': 'AÑOS', 'at': r(W('años')), 'y': 1285, 'x': 640, 'size': 108, 'style': 'extended', 'color': INK, 'z': 7}],
    )

# 11 ── Delfina: la cárcel, el grabado de la mujer en prisión y la cubeta
@scene('delfina', 34.89, ['delfina', 'cárcel', '1968'])
def _(r):
    R = img('rejas.jpg', 560, 900, 800, rotate=1.5, seed=11, enter='land', at=0, z=2)
    P, pp = clip('posada-mujer-prision.jpg', 330, 1160, 470, rotate=-4, age=0.6, enter='glide-right', at=0.35, enterDur=12, tape=True, z=3,
                 credit='J. G. Posada · The Met · CC0')
    return dict(
        bg=DARK,
        camera={'keys': [{'t': 0, 'scale': 1.0, 'focus': C}, {'t': 1.2, 'scale': 1.0, 'focus': C},
                         {'t': r(W('cárcel')), 'scale': 1.12, 'focus': [500, 1040]}, {'t': 3.92, 'scale': 1.15, 'focus': [500, 1050]}]},
        layers=[
            R, P,
            tag('DELFINA · LA MAYOR', 330, 960, r(W('delfina')) + 0.05, size=36, rotate=-3),
            img('cubeta.png', 780, 1300, 250, rotate=6, at=r(W('murió')), enter='glide-left', enterDur=10, parallax=1.12, z=5),
        ],
        words=[{'text': '1968', 'countFrom': 1964, 'at': r(W('1968')), 'y': 640, 'x': 660, 'size': 150, 'style': 'playfair', 'color': GOLD, 'z': 6}],
    )

# 12 ── Las víctimas: cruces en la loma, la rosa y SIN NOMBRE
@scene('victimas', 38.81, ['víctimas', 'nombre'])
def _(r):
    X = img('cruces.jpg', 540, 960, 820, rotate=-1, seed=5, enter='land', at=0, z=2)
    return dict(
        bg=DARK,
        camera={'keys': [{'t': 0, 'scale': 1.0, 'focus': C}, {'t': 3.11, 'scale': 1.12, 'focus': [540, 1080]}]},
        layers=[
            X,
            img('rosa.png', 800, 1020, 130, rotate=-14, at=r(W('víctimas')), enter='glide-up', enterDur=12, parallax=1.18, z=5),
            img('veladora.png', 270, 1360, 140, at=0.3, enter='glide-up', enterDur=14, parallax=1.1, z=5),
        ],
        words=[{'text': 'SIN NOMBRE', 'at': r(W('nombre')), 'y': 1200, 'x': 520, 'size': 92, 'style': 'extended', 'color': CREAM, 'z': 6}],
    )

# 13 ── Cierre: vuelve el rancho del gancho (loop) y CASO CERRADO
@scene('cierre', 41.92, ['cerrado'])
def _(r):
    t = r(W('caso'))
    R = rancho(enter='land', at=0)
    return dict(
        transition='cut', bg=DARK,
        camera={'keys': [{'t': 0, 'scale': 1.0, 'focus': C}, {'t': t + 0.05, 'scale': 1.04, 'focus': C},
                         {'t': t + 0.15, 'scale': 1.1, 'focus': [540, 1000]}, {'t': 1.26, 'scale': 1.14, 'focus': [540, 1000]}]},
        layers=[
            R,
            {'type': 'label', 'x': 380, 'y': 640, 'text': 'EXPEDIENTE Nº 02', 'variant': 'tag', 'size': 40, 'rotate': -3, 'at': 0,
             'enter': 'none', 'z': 8, 'dof': False},
            stamp('CASO CERRADO', 470, 1080, t, size=64, rotate=-8),
        ],
    )

# Mesa continua estilo Vox (ver naves-cortes.py): empujes alternados, rápidos en los golpes y lentos al ubicar.
PUSH = {'hermanas': 'left', 'apodo': 'up', 'burdeles': 'right', 'engano': 'left', 'cierre62': 'up',
        'loma': 'right', 'fuga': 'left', 'sentencia': 'up', 'delfina': 'right', 'victimas': 'up'}
FAST = {'hermanas', 'engano', 'fuga', 'sentencia'}
SLOW = {'burdeles', 'victimas'}

def vox(sc):
    d = PUSH.get(sc['id'])
    pace = {}
    if d:
        sc['transition'] = 'push-' + d
        if sc['id'] in FAST:
            sc['pushFrames'], pace = 8, {'enterDur': 10}
        elif sc['id'] in SLOW:
            sc['pushFrames'], pace = 17, {'enterDur': 21}
    for l in sc['layers']:
        if l.get('enter') == 'land' and d:
            l['enter'] = 'glide-' + d
            l.update(pace)
        elif l.get('enter') == 'settle':
            l['enter'] = 'glide-up' if l['type'] == 'note' else 'glide-left'

# Sonido por escena (segundos ABSOLUTOS de la voz; se pasan a relativos abajo). Pocos golpes: solo los que cuentan.
T91, TCASO = W('noventa'), W('caso')
HITS = {
    'gancho': [(0.0, 'swish', 1), (0.26, 'drop', 1), (W('excavó') + 0.1, 'shovel', 0.9), (T91 - 2.05, 'riser', 0.8), (T91, 'hit', 0.9)],
    'ellasno': [(W('no', 22.0), 'hit', 0.55)],
    'loma': [(W('encerraron') + 0.1, 'door', 1)],
    'delfina': [(34.95, 'jail', 0.8)],
    'victimas': [(TCASO - 2.05, 'riser', 0.7)],
    'cierre': [(TCASO, 'hit', 1)],
}
AMBIENCE = {'gancho': 'wind', 'loma': 'wind', 'victimas': 'wind', 'cierre': 'wind'}

out = []
for i, (sid, start, keys, fn) in enumerate(scenes):
    end = scenes[i + 1][1] if i + 1 < len(scenes) else END
    rel = lambda t, s=start: round(t - s, 3)
    sc = {'id': sid, 'duration': round(end - start, 3), 'handheld': 1, **fn(rel)}
    vox(sc)
    if sid in HITS:
        sc['hits'] = [{'at': rel(t), 'file': f, 'vol': v} for t, f, v in HITS[sid]]
    if sid in AMBIENCE:
        sc['ambience'] = AMBIENCE[sid]
    sc['captionWords'] = [{'word': w, 'start': rel(a), 'end': rel(b)} for w, a, b in words if start <= a < end]
    sc['captionKeywords'] = keys
    out.append(sc)

video = {
    'title': 'Las Poquianchis',
    'fps': 30,
    'grain': 0.14,
    'voiceover': 'audio/poquianchis.mp3',
    'sfxPack': 'poquianchis',
    'music': 'sfx/poquianchis/music.mp3',
    'musicVolume': 1,
    # sube poco a poco; bajada suave (nunca a cero) bajo «Ellas no»; se apaga tras «Caso cerrado».
    'musicKeys': [
        {'t': 0, 'v': 0.8}, {'t': 20, 'v': 1.15}, {'t': 21.8, 'v': 1.15}, {'t': 22.1, 'v': 0.72},
        {'t': 23.0, 'v': 0.72}, {'t': 23.8, 'v': 1.0}, {'t': 41.9, 'v': 1.2}, {'t': 42.5, 'v': 1.0}, {'t': 43.15, 'v': 0},
    ],
    'sfxVolume': 1,
    'captions': {'mode': 'phrase', 'y': 400},
    'scenes': out,
}
json.dump(video, open(ROOT / 'videos/poquianchis.json', 'w'), ensure_ascii=False, indent=1)
print('ok', round(sum(s['duration'] for s in out), 2), 's,', len(out), 'escenas')
