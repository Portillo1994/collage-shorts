"""«¿Traidores?» (videos/tlaxcala-traidores.json): collage de papel a color, estilo Vox.
Figuras recortadas del Lienzo de Tlaxcala sobre fondos planos, papel rasgado, palabras grandes y un mapa
esquemático hecho con capas (papel, pines, etiquetas y trazos). Cada escena empieza en una palabra de la voz:
W('palabra') lee videos/tlaxcala-traidores.words.json (Whisper + scripts/recortar-pausas.py).

  python3 scripts/tlaxcala-traidores.py
"""
import json, pathlib, re, unicodedata

ROOT = pathlib.Path(__file__).resolve().parent.parent
words = json.load(open(ROOT / 'videos/tlaxcala-traidores.words.json'))
A = 'assets/tlaxcala-aliados/'
INK, CREAM, PAPER, MUST, SKY, SKY2, ACC, WINE, TERRA, GOLD = (
    '#1f1c18', '#efe6d2', '#f4eedf', '#c99a2e', '#2f6fc4', '#a9cdf0', '#e8643c', '#5b2118', '#b8452a', '#f2b84b')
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

def cross(x, y, at, r=34):
    return [scribble([(x - r, y - r), (x + r, y + r)], at, dur=0.15, width=11, z=12),
            scribble([(x + r, y - r), (x - r, y + r)], at + 0.12, dur=0.15, width=11, z=12)]

FLOOR = dict(y=1800, h=640)   # tira de papel en primer plano: ahí caen los subtítulos (y≈1330 queda libre arriba)

scenes = []
def scene(sid, start, transition=None):
    def deco(fn):
        scenes.append(dict(id=sid, start=round(start, 2), transition=transition, fn=fn))
        return fn
    return deco

# 1 ── Gancho: ¿TRAIDORES?
@scene('gancho', 0.0)
def _(r, d):
    t = r(W('traidores'))
    return dict(
        bg={'type': 'sky', 'top': SKY, 'bottom': SKY2}, camera={'from': {'scale': 1.12}, 'to': {'scale': 1.0, 'y': -10}}, rgbAt=[t],
        hits=[{'at': max(0, t - 2.05), 'file': 'riser', 'vol': 0.8}, {'at': t, 'file': 'hit', 'vol': 0.9}],
        layers=[paper(120, INK, 'bottom', -3, 0.6, 1, texture='newsprint', enter='none'),
                {'type': 'sun', 'x': 770, 'y': 760, 'size': 560, 'color': MUST, 'enter': 'none', 'z': 2, 'parallax': 0.7},
                {'type': 'image', 'src': A + 'rec-aliados.png', 'x': 530, 'y': 930, 'w': 880, 'sticker': True, 'enter': 'none', 'z': 3, 'sway': 0.7,
                 'tracker': {'label': 'aliados.sway', 'value': 'sway'}},
                paper(color=CREAM, side='top', rot=2, enter='none', **FLOOR),
                tag('LIENZO DE TLAXCALA · c. 1552', 330, 1420, 0.5, size=28)],
        words=[{'text': 'LOS TLAXCALTECAS', 'at': 0.05, 'until': t, 'y': 330, 'size': 76, 'color': PAPER},
               {'text': '¿TRAIDORES?', 'at': t, 'y': 340, 'size': 94, 'color': GOLD, 'rotate': -2}],
    )

# 2 ── Así les dicen hasta hoy
@scene('dicen', W('Así') - LEAD, 'tear')
def _(r, d):
    return dict(
        bg={'type': 'newsprint', 'color': WINE, 'ink': '#f0d9c4'}, camera={'from': {'scale': 1.05, 'rotate': -1}, 'to': {'scale': 1.0, 'rotate': 1}},
        layers=[{'type': 'starburst', 'x': 540, 'y': 860, 'size': 900, 'color': ACC, 'enter': 'pop', 'z': 1, 'parallax': 0.7, 'points': 18},
                {'type': 'image', 'src': A + 'lienzo-completo.jpg', 'x': 540, 'y': 900, 'w': 560, 'torn': True, 'rotate': 5, 'at': 0.1, 'enter': 'drop', 'z': 3, 'sway': 1.0},
                {'type': 'label', 'x': 540, 'y': 900, 'text': 'TRAIDORES', 'variant': 'stamp', 'size': 92, 'rotate': -12, 'at': r(W('dicen')), 'enter': 'stamp', 'z': 5}],
        words=[{'text': 'ASÍ LES DICEN', 'at': 0.1, 'y': 320, 'size': 92, 'color': PAPER},
               {'text': 'hasta hoy', 'at': r(W('hasta')), 'y': 450, 'size': 110, 'style': 'script', 'color': GOLD, 'rotate': -4}],
    )

# 3 ── ¿A quién? México todavía no existía
@scene('a-quien', W('Pero') - LEAD, 'whip')
def _(r, d):
    m = r(W('México'))
    return dict(
        bg={'type': 'paper', 'color': CREAM}, camera={'from': {'scale': 1.06, 'x': 20}, 'to': {'scale': 1.0, 'x': -20}}, rgbAt=[m],
        layers=[{'type': 'sun', 'x': 300, 'y': 700, 'size': 520, 'color': MUST, 'enter': 'pop', 'z': 1, 'parallax': 0.6},
                {'type': 'image', 'src': A + 'lamina-tenochtitlan.jpg', 'x': 560, 'y': 900, 'w': 700, 'torn': True, 'bw': True, 'rotate': -4, 'at': 0.15, 'enter': 'rise', 'z': 3,
                 'sway': 0.6},
                paper(color=INK, side='top', rot=-2, texture='newsprint', **FLOOR),
                *cross(560, 900, m + 0.5, r=230)],
        words=[{'text': '¿TRAIDORES', 'at': 0.1, 'until': m, 'y': 300, 'size': 96, 'color': INK},
               {'text': 'a quién?', 'at': r(W('quién')) - 0.15, 'until': m, 'y': 430, 'size': 120, 'style': 'script', 'color': TERRA, 'rotate': -4},
               {'text': 'MÉXICO', 'at': m, 'y': 300, 'size': 130, 'style': 'outline', 'color': INK},
               {'text': 'todavía no existía', 'at': r(W('todavía')), 'y': 440, 'size': 96, 'style': 'script', 'color': TERRA, 'rotate': -3}],
    )

# 4 ── Tlaxcala cercada (mapa esquemático)
@scene('cercada', W('Tlaxcala') - LEAD, 'tear')
def _(r, d):
    return dict(
        bg={'type': 'newsprint', 'color': WINE, 'ink': '#f0d9c4'}, camera={'from': {'scale': 1.0}, 'to': {'scale': 1.1, 'y': -20}},
        layers=[{'type': 'paper', 'x': 540, 'y': 880, 'w': 560, 'h': 470, 'color': MUST, 'rotate': -5, 'at': 0.1, 'enter': 'pop', 'z': 3, 'seed': 7, 'sway': 0.5,
                 'tracker': {'label': 'tlaxcala.cerco', 'value': 'scale'}},
                {'type': 'label', 'x': 540, 'y': 880, 'text': 'TLAXCALA', 'variant': 'mono', 'size': 54, 'rotate': -5, 'at': 0.3, 'enter': 'none', 'z': 4, 'color': INK},
                tag('TERRITORIO MEXICA', 300, 590, r(W('mexicas')), size=30, rotate=-6, bg=INK, color=PAPER),
                tag('TERRITORIO MEXICA', 790, 1160, r(W('mexicas')) + 0.15, size=30, rotate=4, bg=INK, color=PAPER),
                scribble([(250, 700), (330, 610), (540, 560), (760, 610), (850, 760), (860, 980), (780, 1130), (560, 1200), (330, 1150), (230, 990), (240, 720)],
                         r(W('cercada')), dur=0.7, color=PAPER, width=10, z=5),
                tag('sin sal', 250, 840, r(W('sal')), size=40, rotate=-4),
                tag('sin algodón', 800, 800, r(W('algodón')), size=40, rotate=5),
                tag('siempre en guerra', 540, 1090, r(W('siempre')), size=40, rotate=-2, bg=ACC, color=INK)],
        words=[{'text': 'CERCADA', 'at': r(W('cercada')), 'y': 330, 'size': 132, 'style': 'outline', 'color': PAPER},
               {'text': 'por los mexicas', 'at': r(W('por')), 'y': 450, 'size': 84, 'style': 'script', 'color': GOLD, 'rotate': -3}],
    )

# 5 ── Llega Cortés: primero, enemigos
@scene('llego', W('Cuando') - LEAD, 'whip')
def _(r, d):
    c = r(W('combatieron'))
    return dict(
        bg={'type': 'sky', 'top': SKY, 'bottom': SKY2}, camera={'from': {'scale': 1.0, 'x': -20}, 'to': {'scale': 1.08, 'x': 20}}, rgbAt=[c],
        layers=[{'type': 'sun', 'x': 280, 'y': 640, 'size': 460, 'color': MUST, 'enter': 'pop', 'z': 1, 'parallax': 0.6},
                {'type': 'image', 'src': A + 'rec-cortes-malintzin.png', 'x': 560, 'y': 930, 'w': 800, 'sticker': True, 'at': 0.05, 'enter': 'slide-left', 'z': 3, 'sway': 0.7,
                 'tracker': {'label': 'cortes.x', 'value': 'sway'}},
                paper(color=CREAM, side='top', rot=2, **FLOOR),
                tag('CORTÉS Y MALINTZIN · LIENZO DE TLAXCALA', 400, 1420, 0.6, size=26)],
        words=[{'text': '1519', 'countFrom': 1492, 'at': 0.05, 'until': c, 'y': 330, 'size': 160, 'style': 'playfair', 'color': PAPER},
               {'text': 'ENEMIGOS', 'at': c, 'y': 330, 'size': 104, 'color': INK, 'sub': 'primero lo combatieron.'}],
    )

# 6 ── La oportunidad: el trato
@scene('trato', W('Después') - LEAD, 'tear')
def _(r, d):
    p = r(W('privilegios'))
    return dict(
        bg={'type': 'paper', 'color': CREAM}, camera={'from': {'scale': 1.04}, 'to': {'scale': 1.14, 'x': 60, 'y': -10}},
        layers=[{'type': 'starburst', 'x': 600, 'y': 900, 'size': 980, 'color': MUST, 'enter': 'pop', 'z': 1, 'parallax': 0.6, 'points': 16},
                {'type': 'image', 'src': A + 'lienzo-hueyotlipan.jpg', 'x': 560, 'y': 900, 'w': 1020, 'torn': True, 'rotate': -3, 'at': 0.1, 'enter': 'slide-right', 'z': 3, 'sway': 0.5},
                paper(color=INK, side='top', rot=-2, texture='newsprint', **FLOOR),
                tag('TLAXCALA RECIBE A CORTÉS · 1520', 380, 1170, 0.7, size=28, rotate=-3),
                {'type': 'label', 'x': 620, 'y': 760, 'text': 'EL TRATO', 'variant': 'stamp', 'size': 84, 'rotate': -8, 'at': r(W('acabar')), 'enter': 'stamp', 'z': 7, 'color': TERRA}],
        words=[{'text': 'LA OPORTUNIDAD', 'at': r(W('oportunidad')) - 0.1, 'until': p - 0.3, 'y': 320, 'size': 84, 'color': INK},
               {'text': 'acabar con su enemigo', 'at': r(W('acabar')), 'until': p - 0.3, 'y': 440, 'size': 84, 'style': 'script', 'color': TERRA, 'rotate': -3},
               {'text': 'PRIVILEGIOS', 'at': p - 0.3, 'y': 330, 'size': 104, 'color': INK, 'sub': 'a cambio.'}],
    )

# 7 ── Pero no todos aceptaron
@scene('no-todos', W('Pero', n=2) - LEAD, 'whip')
def _(r, d):
    return dict(
        bg={'type': 'newsprint', 'color': INK, 'ink': '#6b6457'}, camera={'from': {'scale': 1.15, 'rotate': -1.5}, 'to': {'scale': 1.0, 'rotate': 1}}, rgbAt=[r(W('no', after=W('privilegios')))],
        hits=[{'at': r(W('no', after=W('privilegios'))), 'file': 'hit', 'vol': 0.7}],
        layers=[{'type': 'starburst', 'x': 540, 'y': 860, 'size': 1000, 'color': ACC, 'enter': 'pop', 'z': 1, 'parallax': 0.7, 'points': 20}],
        words=[{'text': 'NO', 'at': r(W('no', after=W('privilegios'))), 'y': 720, 'size': 300, 'color': PAPER},
               {'text': 'TODOS', 'at': r(W('todos')), 'y': 960, 'size': 170, 'style': 'outline', 'color': PAPER},
               {'text': 'aceptaron', 'at': r(W('aceptaron')), 'y': 1130, 'size': 120, 'style': 'script', 'color': GOLD, 'rotate': -4}],
    )

# 8 ── Mapa: Tepeaca, Zacatepec y Acatzingo (esquema, no a escala)
TOWNS = [('TEPEACA', 720, 1040), ('ZACATEPEC', 560, 760), ('ACATZINGO', 830, 880)]
@scene('pueblos', W('En', after=W('aceptaron')) - LEAD, 'tear')
def _(r, d):
    ts = [r(W('Tepeaca')), r(W('Zacatepec')), r(W('Acatzingo'))]
    f = r(W('fieles'))
    L = [{'type': 'paper', 'x': 250, 'y': 640, 'w': 380, 'h': 300, 'color': MUST, 'rotate': -6, 'at': 0.1, 'enter': 'pop', 'z': 2, 'seed': 7},
         {'type': 'label', 'x': 250, 'y': 640, 'text': 'TLAXCALA', 'variant': 'mono', 'size': 40, 'rotate': -6, 'at': 0.25, 'enter': 'none', 'z': 3, 'color': INK},
         {'type': 'paper', 'x': 230, 'y': 1110, 'w': 330, 'h': 220, 'color': WINE, 'rotate': 5, 'at': 0.2, 'enter': 'pop', 'z': 2, 'seed': 3},
         {'type': 'label', 'x': 230, 'y': 1110, 'text': 'TENOCHTITLAN', 'variant': 'mono', 'size': 28, 'rotate': 5, 'at': 0.35, 'enter': 'none', 'z': 3, 'color': PAPER},
         scribble([(400, 700), (480, 730), (560, 760), (690, 820), (830, 880), (790, 960), (720, 1040)], ts[0] - 0.5, dur=r(W('Acatzingo')) - ts[0] + 0.6, color=INK, width=6, z=4),
         tag('esquema, no a escala', 820, 1420, 0.6, size=22, bg=CREAM)]
    for (name, x, y), t in zip(TOWNS, ts):
        L += [{'type': 'pin', 'x': x, 'y': y, 'at': t, 'enter': 'drop', 'z': 10, 'color': TERRA},
              tag(name, x - 10, y + 62, t + 0.1, size=34, rotate=-2),
              *cross(x, y, f + 0.25 + 0.18 * TOWNS.index((name, x, y)), r=44)]
    L.append({'type': 'label', 'x': 640, 'y': 1215, 'text': 'FIELES A LOS MEXICAS', 'variant': 'stamp', 'size': 44, 'rotate': -5, 'at': f, 'enter': 'stamp', 'z': 11, 'color': TERRA})
    return dict(
        bg={'type': 'paper', 'color': CREAM}, camera={'from': {'scale': 1.0}, 'to': {'scale': 1.05, 'y': -10}},
        layers=L,
        words=[{'text': '1520', 'countFrom': 1519, 'at': 0.05, 'y': 330, 'x': 640, 'size': 170, 'style': 'playfair', 'color': INK}],
    )

# 9 ── Arrasados
@scene('arrasaron', W('Cortés', after=W('fieles')) - LEAD, 'whip')
def _(r, d):
    t = r(W('arrasaron'))
    return dict(
        bg={'type': 'newsprint', 'color': WINE, 'ink': '#f0d9c4'}, camera={'from': {'rotate': -1.5, 'scale': 1.04}, 'to': {'rotate': 1.5, 'scale': 1.14}}, rgbAt=[0.1, t],
        hits=[{'at': t, 'file': 'hit', 'vol': 0.9}],
        layers=[{'type': 'starburst', 'x': 540, 'y': 900, 'size': 1080, 'color': ACC, 'enter': 'pop', 'z': 1, 'parallax': 0.7, 'points': 18},
                {'type': 'image', 'src': A + 'lienzo-tepeyacac.jpg', 'x': 540, 'y': 900, 'w': 880, 'torn': True, 'rotate': 3, 'at': 0.05, 'enter': 'drop', 'z': 3, 'sway': 1.0,
                 'tracker': {'label': 'tepeyacac.rotate', 'value': 'sway'}},
                tag('BATALLA DE TEPEACA · LIENZO DE TLAXCALA', 420, 1345, 0.6, size=26, rotate=3)],
        words=[{'text': 'CORTÉS Y SUS ALIADOS', 'at': 0.1, 'until': t, 'y': 330, 'size': 68, 'color': PAPER},
               {'text': 'ARRASADOS', 'at': t, 'y': 330, 'size': 100, 'color': GOLD}],
    )

# 10 ── La G de guerra y los esclavos
@scene('hierro', W('A', after=W('arrasaron')) - LEAD, 'tear')
def _(r, d):
    g = r(W('G', after=W('hierro')))
    e = r(W('vendieron'))
    return dict(
        bg={'type': 'newsprint', 'color': INK, 'ink': '#6b6457'}, camera={'from': {'scale': 1.0}, 'to': {'scale': 1.12, 'y': 10}}, rgbAt=[g],
        hits=[{'at': g, 'file': 'hit', 'vol': 1}],
        layers=[{'type': 'starburst', 'x': 560, 'y': 900, 'size': 1000, 'color': WINE, 'enter': 'pop', 'z': 1, 'parallax': 0.7, 'points': 18},
                {'type': 'image', 'src': A + 'rec-vencidos.png', 'x': 560, 'y': 900, 'w': 640, 'sticker': True, 'rotate': 3, 'at': 0.05, 'enter': 'rise', 'z': 3, 'sway': 0.8},
                tag('G = «GUERRA»: MARCA DE ESCLAVO', 540, 1420, r(W('guerra', after=W('hierro'))), size=30)],
        words=[{'text': 'MARCADOS', 'at': r(W('marcaron')), 'until': e, 'y': 320, 'size': 104, 'style': 'outline', 'color': PAPER},
               {'text': 'con hierro', 'at': r(W('hierro')) - 0.1, 'until': e, 'y': 440, 'size': 96, 'style': 'script', 'color': GOLD, 'rotate': -4},
               {'text': 'G', 'at': g, 'y': 880, 'x': 560, 'size': 520, 'color': GOLD, 'rotate': -8, 'z': 9},
               {'text': 'ESCLAVOS', 'at': e, 'y': 340, 'size': 124, 'color': PAPER, 'sub': 'vendidos.'}],
    )

# 11 ── Cae Tenochtitlan
@scene('cayo', W('Un') - LEAD, 'whip')
def _(r, d):
    return dict(
        bg={'type': 'sky', 'top': SKY, 'bottom': SKY2}, camera={'from': {'scale': 1.1, 'x': 20}, 'to': {'scale': 1.0, 'x': -20}},
        layers=[paper(120, INK, 'bottom', -3, 0.6, 1, texture='newsprint'),
                {'type': 'image', 'src': A + 'lamina-tenochtitlan.jpg', 'x': 540, 'y': 930, 'w': 780, 'torn': True, 'rotate': 4, 'at': 0.05, 'enter': 'drop', 'z': 3, 'sway': 0.8,
                 'tracker': {'label': 'tenochtitlan.rotate', 'value': 'sway'}},
                paper(color=CREAM, side='top', rot=2, **FLOOR),
                tag('TENOCHTITLAN · MAPA DE 1524', 360, 1420, 0.6, size=28)],
        words=[{'text': '1521', 'countFrom': 1520, 'at': 0.05, 'y': 330, 'size': 150, 'style': 'playfair', 'color': PAPER},
               {'text': 'CAYÓ', 'at': r(W('cayó')), 'y': 500, 'size': 110, 'color': GOLD, 'rotate': -4}],
    )

# 12 ── La recompensa
@scene('recompensa', W('La', after=W('cayó')) - LEAD, 'tear')
def _(r, d):
    t = r(W('tierras'))
    return dict(
        bg={'type': 'paper', 'color': CREAM}, camera={'from': {'scale': 1.0}, 'to': {'scale': 1.1, 'y': -20}},
        layers=[{'type': 'sun', 'x': 760, 'y': 700, 'size': 560, 'color': MUST, 'enter': 'pop', 'z': 1, 'parallax': 0.6},
                {'type': 'image', 'src': A + 'lienzo-escudo.jpg', 'x': 540, 'y': 930, 'w': 820, 'torn': True, 'rotate': -3, 'at': 0.05, 'enter': 'rise', 'z': 3, 'sway': 0.6},
                paper(color=INK, side='top', rot=-2, texture='newsprint', **FLOOR),
                tag('sus tierras', 300, 1180, t, size=42, rotate=-4),
                tag('su gobierno', 760, 1200, r(W('gobierno')), size=42, rotate=4, bg=ACC),
                tag('LAS ARMAS DEL REY SOBRE TLAXCALA · LIENZO', 420, 1420, 0.8, size=24)],
        words=[{'text': '¿LA RECOMPENSA?', 'at': 0.1, 'until': r(W('conservó')), 'y': 330, 'size': 80, 'color': INK},
               {'text': 'TLAXCALA', 'at': r(W('conservó')), 'y': 310, 'size': 104, 'color': INK},
               {'text': 'conservó', 'at': r(W('conservó')) + 0.15, 'y': 430, 'size': 104, 'style': 'script', 'color': TERRA, 'rotate': -4}],
    )

# 13 ── Cierre: regresa al gancho (loop)
@scene('cierre', W('traidores', after=W('gobierno')) - 0.3, 'whip')
def _(r, d):
    t = r(W('traidores', after=W('gobierno')))
    s = r(W('sobrevivientes', after=W('gobierno')))
    return dict(
        bg={'type': 'sky', 'top': SKY, 'bottom': SKY2}, camera={'from': {'scale': 1.0}, 'to': {'scale': 1.1, 'y': -10}}, rgbAt=[s],
        hits=[{'at': max(0, s - 2.05), 'file': 'riser', 'vol': 0.7}, {'at': s, 'file': 'hit', 'vol': 1}],
        layers=[paper(120, INK, 'bottom', -3, 0.6, 1, texture='newsprint', enter='none'),
                {'type': 'sun', 'x': 770, 'y': 760, 'size': 560, 'color': MUST, 'enter': 'pop', 'z': 2, 'parallax': 0.7},
                {'type': 'image', 'src': A + 'rec-aliados.png', 'x': 530, 'y': 930, 'w': 880, 'sticker': True, 'enter': 'rise', 'z': 3, 'sway': 0.7,
                 'tracker': {'label': 'aliados.sway', 'value': 'sway'}},
                paper(color=CREAM, side='top', rot=2, **FLOOR)],
        words=[{'text': '¿TRAIDORES…', 'at': t, 'y': 320, 'size': 96, 'color': GOLD},
               {'text': 'o sobrevivientes?', 'at': s - 0.25, 'y': 450, 'size': 104, 'style': 'script', 'color': PAPER, 'rotate': -4}],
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
    for w in sc.get('words', []):
        if 'until' in w:
            w['until'] = round(w['until'], 3)
    sc['captionWords'] = [{'word': w, 'start': rel(a), 'end': rel(b)} for w, a, b in words if start <= a < end]
    out.append(sc)

T = lambda w, **k: round(W(w, **k), 2)
video = {
    'title': '¿Traidores? Tlaxcala y la conquista (collage)',
    'fps': 30,
    'grain': 0.16,
    'voiceover': 'audio/tlaxcala-traidores.mp3',
    'sfxPack': 'tlaxcala-traidores',
    'sfxVolume': 1,
    'music': 'sfx/tlaxcala-traidores/music.mp3',
    'musicVolume': 1,
    # sube hacia «arrasaron», baja suave (nunca a cero) bajo la G de guerra y vuelve para el cierre
    'musicKeys': [
        {'t': 0, 'v': 0.8}, {'t': T('Pero', n=2), 'v': 1.0}, {'t': T('arrasaron'), 'v': 1.2},
        {'t': T('hierro'), 'v': 1.15}, {'t': round(T('hierro') + 0.5, 2), 'v': 0.72}, {'t': T('vendieron'), 'v': 0.72},
        {'t': T('Un'), 'v': 1.0}, {'t': T('traidores', after=W('gobierno')), 'v': 1.2}, {'t': round(END - 0.6, 2), 'v': 1.0}, {'t': round(END - 0.05, 2), 'v': 0},
    ],
    'captions': {'mode': 'pop', 'y': 1330},
    'scenes': out,
}
json.dump(video, open(ROOT / 'videos/tlaxcala-traidores.json', 'w'), ensure_ascii=False, indent=1)
print('ok', round(sum(s['duration'] for s in out), 2), 's,', len(out), 'escenas')
t = 0
for s in out:
    print(f"{t:6.2f} {s['duration']:5.2f} {s['id']}")
    t += s['duration']
