"""«¿Tenochtitlan y Teotihuacan son la misma ciudad?» (videos/teotihuacan.json): collage de papel a color, estilo Vox.
Mismo lenguaje visual que scripts/tlaxcala-traidores.py. Cada escena empieza en una palabra de la voz:
W('palabra') lee videos/teotihuacan.words.json (Whisper + scripts/recortar-pausas.py).

  python3 scripts/teotihuacan.py
"""
import json, pathlib, re, unicodedata

ROOT = pathlib.Path(__file__).resolve().parent.parent
words = json.load(open(ROOT / 'videos/teotihuacan.words.json'))
A = 'assets/teotihuacan/'
INK, CREAM, PAPER, MUST, SKY, SKY2, ACC, WINE, TERRA, GOLD, JADE = (
    '#1f1c18', '#efe6d2', '#f4eedf', '#c99a2e', '#2f6fc4', '#a9cdf0', '#e8643c', '#5b2118', '#b8452a', '#f2b84b', '#2f6b5a')
END = round(words[-1][2] + 1.0, 2)
LEAD = 0.15

def norm(s):
    s = unicodedata.normalize('NFD', s.lower())
    return re.sub(r'[^a-zñ0-9]', '', ''.join(c for c in s if unicodedata.category(c) != 'Mn' or c == '\u0303'))

def W(word, after=0.0, n=1):
    """Segundo absoluto de la n-ésima palabra que empieza con `word` (1–3 letras: coincidencia exacta)."""
    k = norm(word)
    for w, a, b in words:
        if a >= after and (norm(w) == k if len(k) <= 3 else norm(w).startswith(k)):
            n -= 1
            if n == 0:
                return a
    raise KeyError(word)

def paper(y, color, side, rot=0, par=1.3, z=6, h=520, **k):
    return {'type': 'paper', 'x': 540, 'y': y, 'w': 1300, 'h': h, 'color': color, 'tornSides': [side], 'rotate': rot,
            'enter': 'slide-up' if side == 'top' else 'slide-down', 'z': z, 'parallax': par, **k}

def tag(text, x, y, at, size=32, rotate=0, z=9, bg=PAPER, color=INK):
    return {'type': 'label', 'x': x, 'y': y, 'text': text, 'variant': 'tag', 'at': at, 'enter': 'pop', 'z': z, 'bg': bg, 'color': color,
            'size': size, 'rotate': rotate}

def scribble(points, at, dur=0.4, color=TERRA, width=9, z=8):
    return {'type': 'scribble', 'x': 0, 'y': 0, 'points': points, 'at': at, 'dur': dur, 'color': color, 'width': width, 'z': z}

FLOOR = dict(y=1800, h=640)   # tira de papel en primer plano: ahí caen los subtítulos (y≈1330 queda libre arriba)

scenes = []
def scene(sid, start, transition=None):
    def deco(fn):
        scenes.append(dict(id=sid, start=round(start, 2), transition=transition, fn=fn))
        return fn
    return deco

# 1 ── Gancho: ¿la misma ciudad? NO.
@scene('gancho', 0.0)
def _(r, d):
    no = r(W('No'))
    return dict(
        bg={'type': 'sky', 'top': SKY, 'bottom': SKY2}, camera={'from': {'scale': 1.04}, 'to': {'scale': 1.0, 'y': -10}}, rgbAt=[no],
        hits=[{'at': max(0, no - 2.05), 'file': 'riser', 'vol': 0.7}, {'at': no, 'file': 'hit', 'vol': 0.9}],
        layers=[{'type': 'paper', 'x': 330, 'y': 760, 'w': 560, 'h': 640, 'color': WINE, 'rotate': -5, 'enter': 'slide-left', 'z': 2, 'seed': 4},
                {'type': 'image', 'src': A + 'codice-mendoza-aguila.jpg', 'x': 330, 'y': 760, 'w': 470, 'torn': True, 'rotate': -5, 'at': 0.05, 'enter': 'drop', 'z': 3, 'sway': 0.6},
                {'type': 'paper', 'x': 740, 'y': 1020, 'w': 600, 'h': 440, 'color': MUST, 'rotate': 4, 'at': r(W('Teotihuacán')), 'enter': 'slide-right', 'z': 4, 'seed': 9},
                {'type': 'image', 'src': A + 'rec-piramide.png', 'x': 740, 'y': 1040, 'w': 560, 'sticker': True, 'rotate': 4, 'at': r(W('Teotihuacán')) + 0.05, 'enter': 'rise', 'z': 5,
                 'sway': 0.6},
                tag('TENOCHTITLAN', 330, 430, 0.1, size=40, rotate=-5, bg=INK, color=PAPER),
                tag('TEOTIHUACAN', 760, 790, r(W('Teotihuacán')), size=40, rotate=4, bg=INK, color=PAPER),
                {'type': 'label', 'x': 540, 'y': 900, 'text': 'NO', 'variant': 'stamp', 'size': 200, 'rotate': -10, 'at': no, 'enter': 'stamp', 'z': 12, 'color': TERRA},
                tag('más que distancia', 540, 1170, r(W('distancia')), size=46, rotate=-3, z=13, bg=ACC),
                tag('PIRÁMIDE: ILUSTRACIÓN (IA)', 700, 1480, r(W('Teotihuacán')) + 0.4, size=22, bg=CREAM)],
        words=[{'text': '¿LA MISMA CIUDAD?', 'at': r(W('misma')) - 0.1, 'y': 300, 'size': 64, 'color': PAPER}],
    )

# 2 ── Teotihuacan: pirámides y 100 000 habitantes
@scene('piramides', W('Teotihuacán', n=2) - LEAD, 'tear')
def _(r, d):
    h = r(W('100 000'))
    return dict(
        bg={'type': 'paper', 'color': CREAM}, camera={'from': {'scale': 1.0}, 'to': {'scale': 1.1, 'y': -20}},
        layers=[{'type': 'sun', 'x': 760, 'y': 700, 'size': 560, 'color': MUST, 'enter': 'pop', 'z': 1, 'parallax': 0.6},
                {'type': 'image', 'src': A + 'rec-piramide.png', 'x': 540, 'y': 960, 'w': 1000, 'sticker': True, 'at': 0.05, 'enter': 'rise', 'z': 3, 'sway': 0.5,
                 'tracker': {'label': 'piramide.sway', 'value': 'sway'}},
                paper(color=INK, side='top', rot=-2, texture='newsprint', **FLOOR),
                tag('del Sol', 330, 1180, r(W('Sol')), size=42, rotate=-4),
                tag('y de la Luna', 750, 1190, r(W('Luna')), size=42, rotate=4, bg=ACC),
                tag('ILUSTRACIÓN (IA)', 820, 1420, 0.8, size=22, bg=CREAM)],
        words=[{'text': 'TEOTIHUACAN', 'at': 0.05, 'until': h - 0.2, 'y': 320, 'size': 104, 'color': INK},
               {'text': 'la de las pirámides', 'at': r(W('pirámides')) - 0.1, 'until': h - 0.2, 'y': 440, 'size': 84, 'style': 'script', 'color': TERRA, 'rotate': -3},
               {'text': '100 000', 'at': h - 0.2, 'y': 330, 'size': 130, 'style': 'playfair', 'color': INK, 'sub': 'habitantes, aprox.'}],
    )

# 3 ── Hacia 550: el centro ardió
@scene('incendio', W('Hacia') - LEAD, 'whip')
def _(r, d):
    a = r(W('ardió'))
    return dict(
        bg={'type': 'newsprint', 'color': WINE, 'ink': '#f0d9c4'}, camera={'from': {'rotate': -1.5, 'scale': 1.04}, 'to': {'rotate': 1.5, 'scale': 1.14}}, rgbAt=[a],
        hits=[{'at': a, 'file': 'hit', 'vol': 0.8}],
        layers=[{'type': 'starburst', 'x': 540, 'y': 900, 'size': 1080, 'color': ACC, 'enter': 'pop', 'z': 1, 'parallax': 0.7, 'points': 18},
                {'type': 'image', 'src': A + 'ia-incendio.jpg', 'x': 540, 'y': 920, 'w': 720, 'torn': True, 'rotate': 3, 'at': 0.05, 'enter': 'drop', 'z': 3, 'sway': 1.0,
                 'tracker': {'label': 'incendio.rotate', 'value': 'sway'}},
                tag('RECREACIÓN (IA)', 380, 1390, 0.6, size=24, rotate=3),
                tag('se fue vaciando', 640, 1240, r(W('vaciando')) - 0.2, size=44, rotate=-3, z=10, bg=CREAM)],
        words=[{'text': 'c. 550', 'at': 0.05, 'until': a, 'y': 330, 'size': 150, 'style': 'playfair', 'color': PAPER},
               {'text': 'ARDIÓ', 'at': a, 'y': 330, 'size': 150, 'color': GOLD, 'rotate': -3}],
    )

# 4 ── El misterio: ¿qué lengua? ¿quiénes?
@scene('misterio', W('Ni') - LEAD, 'tear')
def _(r, d):
    q = r(W('quiénes'))
    return dict(
        bg={'type': 'newsprint', 'color': INK, 'ink': '#6b6457'}, camera={'from': {'scale': 1.12}, 'to': {'scale': 1.0}},
        layers=[{'type': 'starburst', 'x': 540, 'y': 900, 'size': 980, 'color': JADE, 'enter': 'pop', 'z': 1, 'parallax': 0.7, 'points': 16},
                {'type': 'image', 'src': A + 'rec-mascara.png', 'x': 540, 'y': 930, 'w': 640, 'sticker': True, 'at': 0.05, 'enter': 'rise', 'z': 3, 'sway': 0.6},
                {'type': 'label', 'x': 830, 'y': 640, 'text': '?', 'variant': 'stamp', 'size': 160, 'rotate': 12, 'at': r(W('lengua')), 'enter': 'stamp', 'z': 8, 'color': GOLD},
                {'type': 'label', 'x': 260, 'y': 1150, 'text': '?', 'variant': 'stamp', 'size': 160, 'rotate': -12, 'at': q, 'enter': 'stamp', 'z': 8, 'color': GOLD},
                tag('MÁSCARA DE ESTILO TEOTIHUACANO · IA', 540, 1420, 0.6, size=24, bg=CREAM)],
        words=[{'text': '¿QUÉ LENGUA?', 'at': r(W('qué')) - 0.1, 'until': q, 'y': 330, 'size': 104, 'color': PAPER},
               {'text': '¿QUIÉNES', 'at': q, 'y': 300, 'size': 104, 'color': PAPER},
               {'text': 'la construyeron?', 'at': r(W('construyeron')) - 0.15, 'y': 430, 'size': 92, 'style': 'script', 'color': GOLD, 'rotate': -3}],
    )

# 5 ── El hueco: línea del tiempo de papel (550 … 1325)
@scene('hueco', W('Unos', after=W('construyeron')) - LEAD, 'whip')
def _(r, d):
    f = r(W('1325'))
    X0, X1, Y = 170, 890, 960
    return dict(
        bg={'type': 'paper', 'color': CREAM}, camera={'from': {'scale': 1.0}, 'to': {'scale': 1.06, 'y': -10}},
        hits=[{'at': f, 'file': 'stamp', 'vol': 0.9}],
        layers=[{'type': 'paper', 'x': 540, 'y': Y, 'w': 900, 'h': 26, 'color': INK, 'at': 0.05, 'enter': 'slide-left', 'z': 2, 'seed': 2},
                {'type': 'pin', 'x': X0, 'y': Y, 'at': 0.1, 'enter': 'drop', 'z': 10, 'color': ACC},
                tag('c. 550', X0 + 20, Y + 90, 0.2, size=40, rotate=-3, bg=ACC),
                tag('TEOTIHUACAN SE VACÍA', X0 + 120, Y - 110, 0.3, size=28, rotate=-3, bg=INK, color=PAPER),
                scribble([(X0 + 40, Y - 30), (330, Y - 170), (540, Y - 210), (750, Y - 170), (X1 - 40, Y - 30)], 0.25, dur=r(W('después')) - 0.1, color=TERRA, width=8),
                {'type': 'pin', 'x': X1, 'y': Y, 'at': f, 'enter': 'drop', 'z': 10, 'color': JADE},
                tag('1325', X1 - 70, Y + 90, f, size=48, rotate=3, bg=JADE, color=PAPER),
                tag('NACE TENOCHTITLAN', 620, Y + 180, f + 0.15, size=28, rotate=3, bg=INK, color=PAPER)],
        words=[{'text': '700 AÑOS', 'countFrom': 0, 'at': r(W('700')) - 0.1, 'y': 600, 'size': 130, 'color': INK},
               {'text': 'después', 'at': r(W('después')), 'y': 720, 'size': 96, 'style': 'script', 'color': TERRA, 'rotate': -3}],
    )

# 6 ── Fundación de Tenochtitlan (Códice Mendoza)
@scene('fundacion', W('los', after=W('1325')) - LEAD, 'tear')
def _(r, d):
    return dict(
        bg={'type': 'sky', 'top': SKY, 'bottom': SKY2}, camera={'from': {'scale': 1.1, 'x': 20}, 'to': {'scale': 1.0, 'x': -20}},
        layers=[paper(120, INK, 'bottom', -3, 0.6, 1, texture='newsprint'),
                {'type': 'image', 'src': A + 'codice-mendoza-aguila.jpg', 'x': 540, 'y': 930, 'w': 760, 'torn': True, 'rotate': 3, 'at': 0.05, 'enter': 'drop', 'z': 3, 'sway': 0.8,
                 'tracker': {'label': 'codice.rotate', 'value': 'sway'}},
                paper(color=CREAM, side='top', rot=2, **FLOOR),
                tag('un islote del lago de Texcoco', 560, 1170, r(W('islote')), size=40, rotate=-3, z=10, bg=SKY, color=PAPER),
                tag('FUNDACIÓN · CÓDICE MENDOZA, c. 1541', 400, 1420, 0.6, size=26)],
        words=[{'text': 'LOS MEXICAS', 'at': 0.05, 'until': r(W('Tenochtitlán', n=2)), 'y': 320, 'size': 96, 'color': PAPER},
               {'text': 'fundan', 'at': r(W('fundaron')), 'until': r(W('Tenochtitlán', n=2)), 'y': 440, 'size': 96, 'style': 'script', 'color': GOLD, 'rotate': -3},
               {'text': 'TENOCHTITLAN', 'at': r(W('Tenochtitlán', n=2)), 'y': 330, 'size': 82, 'color': PAPER}],
    )

# 7 ── Mapa esquemático: ≈50 km · hoy, la Ciudad de México
@scene('mapa', W('a', after=W('Texcoco')) - LEAD, 'whip')
def _(r, d):
    k = r(W('50'))
    h = r(W('Hoy'))
    TX, TY, PX, PY = 360, 1060, 760, 680
    return dict(
        bg={'type': 'paper', 'color': CREAM}, camera={'from': {'scale': 1.0}, 'to': {'scale': 1.05, 'y': -10}},
        layers=[{'type': 'paper', 'x': 330, 'y': 1050, 'w': 520, 'h': 560, 'color': SKY2, 'rotate': -8, 'at': 0.05, 'enter': 'pop', 'z': 2, 'seed': 5},
                tag('LAGO DE TEXCOCO', 320, 830, 0.2, size=28, rotate=-8, bg=SKY, color=PAPER),
                {'type': 'paper', 'x': TX, 'y': TY, 'w': 110, 'h': 90, 'color': MUST, 'rotate': 6, 'at': 0.15, 'enter': 'pop', 'z': 3, 'seed': 8},
                {'type': 'pin', 'x': TX, 'y': TY, 'at': 0.25, 'enter': 'drop', 'z': 10, 'color': TERRA},
                tag('TENOCHTITLAN', TX + 20, TY - 80, 0.3, size=32, rotate=-2),
                {'type': 'pin', 'x': PX, 'y': PY, 'at': 0.4, 'enter': 'drop', 'z': 10, 'color': JADE},
                tag('TEOTIHUACAN', PX - 20, PY + 70, 0.45, size=32, rotate=2),
                scribble([(TX + 30, TY - 30), (480, 960), (600, 840), (PX - 30, PY + 30)], k - 0.2, dur=0.6, color=INK, width=7, z=5),
                tag('≈ 50 km', 640, 900, k, size=46, rotate=-6, z=11, bg=ACC),
                {'type': 'label', 'x': 520, 'y': 1200, 'text': 'HOY: CIUDAD DE MÉXICO', 'variant': 'stamp', 'size': 40, 'rotate': -6, 'at': h, 'enter': 'stamp', 'z': 12, 'color': TERRA},
                tag('esquema, no a escala', 820, 1420, 0.6, size=22, bg=CREAM)],
        words=[{'text': '¿LA MISMA CIUDAD?', 'at': 0.05, 'y': 330, 'size': 64, 'color': INK},
               {'text': 'NO.', 'at': 0.05, 'y': 450, 'size': 96, 'color': TERRA}],
    )

# 8 ── Los mexicas encuentran las ruinas
@scene('ruinas', W('Cuando') - LEAD, 'tear')
def _(r, d):
    di = r(W('ahí'))   # antes de «dioses»: si no, el letrero dura menos de medio segundo
    return dict(
        bg={'type': 'sky', 'top': SKY, 'bottom': SKY2}, camera={'from': {'scale': 1.0, 'y': 20}, 'to': {'scale': 1.08, 'y': -30}}, rgbAt=[di],
        hits=[{'at': di, 'file': 'hit', 'vol': 0.7}],
        layers=[{'type': 'sun', 'x': 560, 'y': 640, 'size': 640, 'color': MUST, 'enter': 'pop', 'z': 1, 'parallax': 0.5},
                {'type': 'image', 'src': A + 'rec-piramide.png', 'x': 560, 'y': 720, 'w': 760, 'sticker': True, 'at': 0.05, 'enter': 'rise', 'z': 2, 'sway': 0.4, 'parallax': 0.6},
                {'type': 'image', 'src': A + 'rec-mexicas.png', 'x': 520, 'y': 1180, 'w': 600, 'sticker': True, 'at': 0.15, 'enter': 'slide-up', 'z': 4, 'sway': 0.7,
                 'tracker': {'label': 'mexicas.sway', 'value': 'sway'}},
                tag('ILUSTRACIÓN (IA)', 860, 1420, 0.8, size=22, bg=CREAM)],
        words=[{'text': 'RUINAS', 'at': r(W('ruinas')) - 0.1, 'until': di, 'y': 300, 'size': 120, 'style': 'outline', 'color': INK},
               {'text': 'LOS DIOSES', 'at': di, 'y': 300, 'size': 120, 'color': GOLD, 'rotate': -3},
               {'text': 'se hicieron ahí', 'at': di + 0.25, 'y': 450, 'size': 104, 'style': 'script', 'color': INK, 'rotate': -3}],
    )

# 9 ── El nombre: Teotihuacan
@scene('nombre', W('Por') - LEAD, 'whip')
def _(r, d):
    t = r(W('Teotihuacán', n=3))
    return dict(
        bg={'type': 'newsprint', 'color': JADE, 'ink': '#cfe3d9'}, camera={'from': {'scale': 1.04, 'rotate': -1}, 'to': {'scale': 1.0, 'rotate': 1}}, rgbAt=[t],
        hits=[{'at': t, 'file': 'stamp', 'vol': 1}],
        layers=[{'type': 'starburst', 'x': 540, 'y': 860, 'size': 1000, 'color': MUST, 'enter': 'pop', 'z': 1, 'parallax': 0.7, 'points': 20},
                tag('en náhuatl', 540, 1080, t + 0.2, size=40, rotate=-3, bg=INK, color=PAPER)],
        words=[{'text': 'TEOTIHUACAN', 'at': 0.1, 'y': 800, 'size': 96, 'color': INK},
               {'text': '«donde se hicieron los dioses»', 'at': t + 0.35, 'y': 950, 'size': 78, 'style': 'script', 'color': INK, 'rotate': -3}],
    )

# 10 ── Ofrendas en el Templo Mayor
@scene('ofrenda', W('piezas') - LEAD, 'tear')
def _(r, d):
    return dict(
        bg={'type': 'newsprint', 'color': WINE, 'ink': '#f0d9c4'}, camera={'from': {'scale': 1.0}, 'to': {'scale': 1.1, 'y': 10}},
        layers=[{'type': 'starburst', 'x': 560, 'y': 900, 'size': 1000, 'color': GOLD, 'enter': 'pop', 'z': 1, 'parallax': 0.7, 'points': 18},
                {'type': 'image', 'src': A + 'rec-mascara.png', 'x': 560, 'y': 830, 'w': 520, 'sticker': True, 'rotate': -4, 'at': 0.05, 'enter': 'drop', 'z': 3, 'sway': 0.8},
                {'type': 'label', 'x': 560, 'y': 1150, 'text': 'OFRENDA', 'variant': 'stamp', 'size': 60, 'rotate': -8, 'at': r(W('ofrendarlas')), 'enter': 'stamp', 'z': 8, 'color': PAPER},
                tag('se hallaron piezas teotihuacanas en el Templo Mayor', 540, 1420, r(W('Templo')), size=24, bg=CREAM),
                tag('MÁSCARA: ILUSTRACIÓN (IA)', 540, 1480, 0.3, size=22, bg=CREAM)],
        words=[{'text': 'SE LLEVARON', 'at': 0.05, 'y': 300, 'size': 100, 'color': PAPER},
               {'text': 'piezas', 'at': 0.1, 'y': 420, 'size': 104, 'style': 'script', 'color': GOLD, 'rotate': -4}],
    )

# 11 ── Cierre: antigua para ellos… como para nosotros
@scene('cierre', W('O', after=W('Mayor')) - LEAD, 'whip')
def _(r, d):
    c = r(W('como', after=W('antigua')))
    t = r(W('Tenochtitlán', after=W('nosotros')))
    return dict(
        bg={'type': 'sky', 'top': SKY, 'bottom': SKY2}, camera={'from': {'scale': 1.0}, 'to': {'scale': 1.08, 'y': -10}}, rgbAt=[c, t],
        hits=[{'at': max(0, t - 2.05), 'file': 'riser', 'vol': 0.7}, {'at': t, 'file': 'hit', 'vol': 1}],
        layers=[paper(120, INK, 'bottom', -3, 0.6, 1, texture='newsprint', enter='none'),
                {'type': 'paper', 'x': 540, 'y': 900, 'w': 860, 'h': 640, 'color': MUST, 'rotate': -3, 'enter': 'pop', 'z': 2, 'seed': 6},
                {'type': 'image', 'src': A + 'rec-piramide.png', 'x': 540, 'y': 920, 'w': 820, 'sticker': True, 'enter': 'rise', 'z': 3, 'sway': 0.6},
                {'type': 'paper', 'x': 540, 'y': 990, 'w': 1000, 'h': 880, 'color': WINE, 'rotate': 2, 'at': c, 'enter': 'pop', 'z': 4, 'seed': 3},
                {'type': 'image', 'src': 'assets/tlaxcala-aliados/lamina-tenochtitlan.jpg', 'x': 540, 'y': 1000, 'w': 820, 'torn': True, 'rotate': 3, 'at': c, 'enter': 'drop', 'z': 5,
                 'sway': 0.8},
                tag('ILUSTRACIÓN (IA)', 540, 1170, 0.5, size=22, z=3, bg=CREAM),   # la tapa el mapa real de 1524
                tag('TENOCHTITLAN · MAPA DE 1524', 380, 1440, c + 0.3, size=28, rotate=3, z=10),
                paper(color=CREAM, side='top', rot=2, enter='none', **FLOOR)],
        words=[{'text': 'ANTIGUA', 'at': r(W('antigua')) - 0.1, 'y': 300, 'size': 120, 'color': PAPER},
               {'text': 'para los mexicas', 'at': r(W('antigua')), 'until': c, 'y': 430, 'size': 88, 'style': 'script', 'color': GOLD, 'rotate': -3},
               {'text': 'para nosotros', 'at': c + 0.4, 'y': 430, 'size': 92, 'style': 'script', 'color': GOLD, 'rotate': -3}],
    )

out = []
for i, s in enumerate(scenes):
    start = s['start']
    end = scenes[i + 1]['start'] if i + 1 < len(scenes) else END
    dur = round(end - start, 3)
    assert dur > 0.8, (s['id'], dur)
    rel = lambda t, st=start: round(max(0, t - st), 3)
    sc = {'id': s['id'], 'duration': dur, **s['fn'](rel, dur)}
    if s['transition']:
        sc['transition'] = s['transition']
    for L in sc.get('words', []):
        if 'until' in L:
            L['until'] = round(L['until'], 3)
    sc['captionWords'] = [{'word': w, 'start': rel(a), 'end': rel(b)} for w, a, b in words if start <= a < end]
    out.append(sc)

T = lambda w, **k: round(W(w, **k), 2)
video = {
    'title': '¿Tenochtitlan y Teotihuacan son la misma ciudad?',
    'fps': 30,
    'grain': 0.16,
    'voiceover': 'audio/teotihuacan.mp3',
    'sfxPack': 'teotihuacan',
    'sfxVolume': 1,
    'music': 'sfx/teotihuacan/music.mp3',
    'musicVolume': 1,
    'musicKeys': [
        {'t': 0, 'v': 0.9}, {'t': T('Hacia'), 'v': 1.1}, {'t': T('ardió'), 'v': 1.2}, {'t': T('Ni'), 'v': 0.85},
        {'t': T('Cuando'), 'v': 1.0}, {'t': T('Teotihuacán', n=3), 'v': 1.15}, {'t': T('O', after=W('Mayor')), 'v': 1.0},
        {'t': round(END - 0.6, 2), 'v': 1.0}, {'t': round(END - 0.05, 2), 'v': 0},
    ],
    'captions': {'mode': 'pop', 'y': 1330},
    'scenes': out,
}
json.dump(video, open(ROOT / 'videos/teotihuacan.json', 'w'), ensure_ascii=False, indent=1)
print('ok', round(sum(s['duration'] for s in out), 2), 's,', len(out), 'escenas')
t = 0
for s in out:
    print(f"{t:6.2f} {s['duration']:5.2f} {s['id']}")
    t += s['duration']
