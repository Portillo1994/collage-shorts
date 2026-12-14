"""Genera videos/solomun.json («El DJ que llegó tarde») a partir de los tiempos por palabra de la toma de voz.

Todo va dibujado en código (tornamesa, claqueta, reloj, mapas de Natural Earth): no hay fotos del artista.
Tiempos en segundos ABSOLUTOS de la voz (W('palabra')); aquí se pasan a relativos de cada escena.
Antes: python3 scripts/alinear-por-pausas.py … y scripts/recortar-pausas.py … (ver README, «Solomun»).
"""
import json, math, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
words = json.load(open(ROOT / 'videos/solomun.words.json'))
END = 43.8

# Estilo «flyer de rave» (música electrónica): noche, tintas risográficas y papel fotocopiado. Ver README, «Estilo electrónica».
INK, CREAM = '#111014', '#f3f2ee'
PINK, BLUE, ACID, GRAY = '#ff3d8b', '#2f6bff', '#e6ff3a', '#cfcdc6'
TERRA, MUST, ACC = PINK, ACID, PINK
DARK = {'type': 'club', 'bpm': 122}
C = [540, 960]

# lugares (lon, lat)
HAMBURGO, IBIZA = (9.99, 53.55), (1.43, 38.91)
MONTERREY, TULUM = (-100.31, 25.67), (-87.47, 20.21)


def W(word, after=0.0):
    """Segundo absoluto en que empieza la primera palabra que empieza con `word` después de `after`."""
    for w, a, b in words:
        if a >= after and w.lower().strip('¿?.,:').startswith(word.lower().strip('¿?.,:')):
            return a
    raise KeyError(word)


def WE(word, after=0.0):
    """Segundo absoluto en que TERMINA esa palabra."""
    for w, a, b in words:
        if a >= after and w.lower().strip('¿?.,:').startswith(word.lower().strip('¿?.,:')):
            return b
    raise KeyError(word)


scenes = []


def scene(sid, start, keys):
    def deco(fn):
        scenes.append((sid, start, keys, fn))
        return fn
    return deco


def stamp(text, x, y, at, size=100, rotate=-9, color=ACC, z=8):
    return {'type': 'label', 'x': x, 'y': y, 'text': text, 'variant': 'stamp', 'size': size, 'rotate': rotate,
            'color': color, 'enter': 'stamp', 'at': at, 'z': z, 'dof': False}


def tag(text, x, y, at, size=40, z=9, rotate=-2):
    return {'type': 'label', 'x': x, 'y': y, 'text': text, 'variant': 'tag', 'bg': CREAM, 'color': INK, 'size': size,
            'at': at, 'enter': 'pop', 'z': z, 'rotate': rotate, 'dof': False}


def fit(text, size, style='extended'):
    """Unbounded mide ≈0.92 del tamaño por letra (con M y W anchas): que la palabra quepa en ~900 px."""
    return size if style == 'script' else min(size, int(900 / (0.92 * len(text))))


def word(text, at, y, size=190, style='extended', color=CREAM, **kw):
    return {'text': text, 'at': at, 'y': y, 'size': fit(text, size, style), 'style': style, 'color': color, **kw}


GEO = json.load(open(ROOT / 'src/data/geo.json'))


def P(m, lon, lat):
    """Punto (lon, lat) de un mapa `geomap` en coordenadas del lienzo (misma proyección que src/components/Dj.tsx)."""
    a, b, c, d = GEO[m['region']]['box']
    k = math.cos(math.radians((b + d) / 2))
    s = max(m['w'] / ((c - a) * k), m['h'] / (d - b))
    px = (lon - (a + c) / 2) * k * s
    py = -(lat - (b + d) / 2) * s
    r = math.radians(m.get('rotate', 0))
    return [round(m['x'] + px * math.cos(r) - py * math.sin(r)), round(m['y'] + px * math.sin(r) + py * math.cos(r))]


def strip(y, color, rotate, at=0, w=1300, h=150, parallax=1.25, z=1):
    """Tira de papel rasgado en primer plano o al fondo."""
    return {'type': 'paper', 'x': 540, 'y': y, 'w': w, 'h': h, 'color': color, 'rotate': rotate, 'parallax': parallax,
            'z': z, 'at': at, 'enter': 'none', 'tornSides': ['top', 'bottom']}


# mapas en fotocopia: tierra gris claro, mar de noche, país resaltado en tinta ácida y ruta rosa
MAPINK = {'land': '#dedcd5', 'sea': '#1d1a2c', 'hlColor': ACID, 'routeColor': PINK}

DECK = {'type': 'vinyl', 'deck': True, 'size': 600, 'x': 520, 'y': 1130, 'label': 'LADO A', 'sub': '122 BPM · 33⅓',
        'labelColor': TERRA, 'z': 3, 'y': 1200}

# 1 ── Gancho: la tornamesa ya suena; «27» y «¿TARDE?» en grande
@scene('gancho', 0.0, ['tarde'])
def _(r):
    t = r(W('tarde'))
    return dict(
        bg=DARK,
        camera={'keys': [{'t': 0, 'scale': 1.25, 'focus': [520, 1130]}, {'t': 0.7, 'scale': 1.0, 'focus': C},
                         {'t': t, 'scale': 1.03, 'focus': C}, {'t': t + 0.12, 'scale': 1.09, 'focus': [540, 1010]},
                         {'t': 2.8, 'scale': 1.12, 'focus': [540, 1000]}]},
        hits=[{'at': t, 'file': 'hit', 'vol': 0.9}],
        layers=[
            {**DECK, 'enter': 'glide-up', 'enterFrom': 0.88, 'enterDur': 8, 'at': 0},
            {'type': 'eq', 'x': 540, 'y': 1590, 'w': 900, 'h': 150, 'bars': 18, 'color': MUST, 'z': 1, 'parallax': 0.85, 'at': 0, 'enter': 'none'},
            strip(560, GRAY, -4, parallax=0.8, z=0),
        ],
        words=[word('A LOS 27', 0.0, 640, size=150, until=t - 0.05),
               word('¿TARDE?', t, 650, size=200, color=MUST)],
    )

# 2 ── Mladen ya mezclaba a los 16… y lo dejó: el brazo se levanta y el disco se frena
@scene('dejo', 2.8, ['16', 'dejó'])
def _(r):
    up = r(W('dejó')) - 0.05
    return dict(
        transition='cut', bg=DARK,
        camera={'keys': [{'t': 0, 'scale': 1.2, 'focus': [540, 1180]}, {'t': r(W('16')), 'scale': 1.25, 'focus': [560, 1170]},
                         {'t': up, 'scale': 1.4, 'focus': [700, 1100]}, {'t': 4.05, 'scale': 1.45, 'focus': [700, 1090]}]},
        hits=[{'at': up, 'file': 'scratch', 'vol': 1}],
        layers=[
            {**DECK, 'enter': 'none', 'at': 0, 'armUpAt': up},
        ],
        words=[word('MLADEN SOLOMUN', r(W('Mladen')), 560, size=80, color=CREAM, until=r(W('16')) - 0.05),
               word('16', r(W('16')), 660, size=240, color=MUST, until=up),
               word('…y lo dejó', up, 680, size=150, style='script')],
    )

# 3 ── Se fue al cine: la claqueta cierra en «cine»; «5 AÑOS»
@scene('cine', W('Se', 6.5) - 0.1, ['cine', 'cortometrajes'])
def _(r):
    clap = r(W('cine'))
    return dict(
        bg=DARK,
        camera={'keys': [{'t': 0, 'scale': 1.0, 'focus': C}, {'t': clap, 'scale': 1.0, 'focus': C},
                         {'t': clap + 0.1, 'scale': 1.05, 'focus': [540, 1000]}, {'t': 3.6, 'scale': 1.07, 'focus': [540, 1010]}]},
        layers=[
            {'type': 'clapper', 'x': 540, 'y': 1250, 'w': 560, 'rotate': -4, 'clapAt': clap, 'z': 3, 'at': 0, 'enter': 'land',
             'lines': ['CORTOMETRAJES', 'TOMA 1'], 'sway': 0.6},
            strip(1530, PINK, 3, parallax=1.3, z=6),
        ],
        hits=[{'at': clap + 0.02, 'file': 'stamp', 'vol': 0.8}],
        words=[word('CINE', clap, 620, size=210, color=MUST, until=r(W('5')) - 0.05),
               {'text': '5', 'countFrom': 1, 'at': r(W('5')), 'y': 600, 'size': 210, 'style': 'extended', 'color': CREAM, 'sub': 'AÑOS DE CINE'}],
    )

# 4 ── A los 27 volvió a la música: el brazo baja y el disco arranca
@scene('vuelve', W('A', 10.3) - 0.1, ['27', 'música'])
def _(r):
    down = r(W('volvió'))
    return dict(
        bg=DARK,
        camera={'keys': [{'t': 0, 'scale': 1.0, 'focus': C}, {'t': down, 'scale': 1.03, 'focus': [540, 1060]},
                         {'t': 2.2, 'scale': 1.06, 'focus': [550, 1080]}]},
        hits=[{'at': down + 0.3, 'file': 'needle', 'vol': 1}],
        layers=[
            {**DECK, 'enter': 'land', 'at': 0, 'stopped': True, 'armDownAt': down},
            strip(560, GRAY, 4, parallax=0.8, z=0),
        ],
        words=[{'text': '27', 'countFrom': 16, 'at': r(W('27', 10)) - 0.1, 'y': 610, 'size': 210, 'style': 'extended', 'color': MUST}],
    )

# 5 ── Su propio sello: el disco de Diynamic, sello SIN PERMISO
@scene('sello', W('Y', 12.5) - 0.1, ['permiso', 'Diynamic'])
def _(r):
    d = r(W('Diynamic'))
    return dict(
        bg=DARK,
        camera={'keys': [{'t': 0, 'scale': 1.0, 'focus': C}, {'t': d - 0.4, 'scale': 1.04, 'focus': [540, 1100]},
                         {'t': d, 'scale': 1.1, 'focus': [540, 1150]}, {'t': 3.9, 'scale': 1.12, 'focus': [540, 1150]}]},
        layers=[
            {'type': 'vinyl', 'size': 560, 'x': 540, 'y': 1180, 'label': 'DIYNAMIC', 'sub': 'HAMBURGO', 'labelColor': BLUE,
             'z': 3, 'at': 0, 'enter': 'land', 'rpm': 20},
            stamp('SIN PERMISO', 600, 1400, r(W('permiso')), size=74, rotate=-7),
            tag('HAMBURGO · 2005', 330, 1500, r(W('Hamburgo')), size=44, rotate=3),
        ],
        hits=[{'at': d, 'file': 'hit', 'vol': 0.7}],
        words=[word('DIYNAMIC', d, 610, size=150, color=MUST)],
    )

# 6 ── 2012: DJ del año (revista Mixmag)
@scene('dj', W('En', 16.4) - 0.1, ['2012', 'año'])
def _(r):
    dj = r(W('DJ'))
    return dict(
        bg=DARK,
        camera={'keys': [{'t': 0, 'scale': 1.0, 'focus': C}, {'t': dj, 'scale': 1.04, 'focus': C},
                         {'t': dj + 0.12, 'scale': 1.12, 'focus': [540, 1100]}, {'t': 3.75, 'scale': 1.16, 'focus': [540, 1110]}]},
        hits=[{'at': dj + 0.14, 'file': 'stamp', 'vol': 1}],
        layers=[
            {'type': 'starburst', 'x': 540, 'y': 1120, 'size': 760, 'color': MUST, 'z': 1, 'at': 0, 'enter': 'pop', 'parallax': 0.9},
            {'type': 'note', 'x': 540, 'y': 1130, 'w': 640, 'rotate': -3, 'title': 'REVISTA MIXMAG', 'lines': ['Premios 2012'],
             'z': 3, 'at': 0, 'enter': 'land', 'tape': True},
            stamp('DJ DEL AÑO', 540, 1180, dj, size=96, rotate=-8),
        ],
        words=[{'text': '2012', 'countFrom': 2005, 'at': r(W('2012')), 'y': 680, 'size': 230, 'style': 'extended', 'color': CREAM}],
    )

# 7 ── Ibiza: ruta Hamburgo → Ibiza, domingos, «+1»
@scene('ibiza', W('Al', 20.1) - 0.1, ['domingos', 'Ibiza'])
def _(r):
    ib = r(W('Ibiza'))
    plus = r(W('+1'))
    return dict(
        bg=DARK,
        camera={'keys': [{'t': 0, 'scale': 1.0, 'focus': C}, {'t': ib - 0.3, 'scale': 1.0, 'focus': C},
                         {'t': ib + 0.5, 'scale': 1.35, 'focus': [430, 1300]}, {'t': 4.0, 'scale': 1.4, 'focus': [430, 1310]}]},
        hits=[{'at': plus, 'file': 'hit', 'vol': 0.8}],
        layers=[
            {'type': 'geomap', 'region': 'europa', 'x': 540, 'y': 1080, 'w': 960, 'h': 900, 'rotate': 1.5, 'z': 2, 'at': 0,
             'enter': 'land', 'highlight': ['DEU', 'ESP'], **MAPINK,
             'pins': [{'lon': HAMBURGO[0], 'lat': HAMBURGO[1], 'label': 'HAMBURGO', 'at': 0.15, 'color': PINK},
                      {'lon': IBIZA[0], 'lat': IBIZA[1], 'label': 'IBIZA', 'at': ib, 'side': 'right', 'color': PINK}],
             'route': {'from': HAMBURGO, 'to': IBIZA, 'at': 0.4, 'dur': ib - 0.4, 'bend': -0.22}},
            tag('DOMINGOS · DESDE 2013', 540, 600, r(W('domingos')), size=44, rotate=2),
        ],
        words=[word('+1', plus, 700, size=260, color=ACC, x=700)],
    )

# 8 ── 15 veranos y sets de OCHO horas: el reloj corre 8 horas
@scene('horas', W('Hoy', 24.0) - 0.1, ['15', 'OCHO'])
def _(r):
    ocho = r(W('OCHO'))
    return dict(
        bg=DARK,
        camera={'keys': [{'t': 0, 'scale': 1.0, 'focus': C}, {'t': ocho, 'scale': 1.05, 'focus': C},
                         {'t': ocho + 1.2, 'scale': 1.1, 'focus': [540, 1200]}, {'t': 4.3, 'scale': 1.12, 'focus': [540, 1200]}]},
        layers=[
            {'type': 'clock', 'x': 540, 'y': 1230, 'size': 560, 'from': 23, 'to': 31, 'runAt': ocho, 'dur': 1.5, 'z': 3, 'at': 0, 'color': PINK,
             'enter': 'land', 'rotate': 3},
            {'type': 'eq', 'x': 540, 'y': 1600, 'w': 900, 'h': 130, 'bars': 18, 'color': TERRA, 'z': 1, 'parallax': 0.85, 'at': 0, 'enter': 'none'},
        ],
        hits=[{'at': ocho, 'file': 'riser', 'vol': 0.5, 'dur': 1.6}],
        words=[{'text': '15', 'countFrom': 1, 'at': r(W('15')), 'y': 680, 'size': 220, 'style': 'extended', 'color': MUST,
                'sub': 'VERANOS EN IBIZA', 'until': ocho - 0.05},
               word('8 HORAS+', ocho, 620, size=170, color=MUST)],
    )

MX = {'type': 'geomap', 'region': 'mexico', 'x': 480, 'y': 1080, 'w': 980, 'h': 800, 'rotate': -1.5, 'z': 2, 'highlight': ['MEX'], **MAPINK}

# 9 ── Monterrey: Parque Fundidora, mayo de 2026
@scene('monterrey', W('En', 28.3) - 0.1, ['Fundidora', 'Monterrey'])
def _(r):
    mty = r(W('Parque'))
    mtyp = P(MX, *MONTERREY)
    return dict(
        bg=DARK,
        camera={'keys': [{'t': 0, 'scale': 1.0, 'focus': C}, {'t': mty, 'scale': 1.0, 'focus': C},
                         {'t': mty + 0.6, 'scale': 1.35, 'focus': [mtyp[0] + 40, mtyp[1] + 110]}, {'t': 3.0, 'scale': 1.4, 'focus': [mtyp[0] + 40, mtyp[1] + 110]}]},
        layers=[
            {**MX, 'at': 0, 'enter': 'land',
             'pins': [{'lon': MONTERREY[0], 'lat': MONTERREY[1], 'label': 'MONTERREY', 'at': mty, 'color': PINK}]},
            stamp('16 · MAY · 2026', mtyp[0] + 20, mtyp[1] + 190, r(W('Monterrey')), size=58, rotate=-6),
            tag('PARQUE FUNDIDORA', mtyp[0] + 10, mtyp[1] + 90, mty + 0.25, size=36, rotate=2),
        ],
    )

# 10 ── Tulum: 7 de enero, cuarto año seguido (ruta Monterrey → Tulum y la lista de años)
@scene('tulum', W('Y', 31.3) - 0.1, ['enero', 'Tulum'])
def _(r):
    tul = r(W('Tulum', 32))
    seg = r(W('cuarto'))
    mtyp, tulp = P(MX, *MONTERREY), P(MX, *TULUM)
    return dict(
        transition='cut', bg=DARK,
        camera={'keys': [{'t': 0, 'scale': 1.4, 'focus': [mtyp[0] + 40, mtyp[1] + 110]}, {'t': 0.2, 'scale': 1.4, 'focus': [mtyp[0] + 40, mtyp[1] + 110]},
                         {'t': tul, 'scale': 1.2, 'focus': [(mtyp[0] + tulp[0]) // 2, tulp[1]]}, {'t': seg, 'scale': 1.0, 'focus': C},
                         {'t': 3.9, 'scale': 1.04, 'focus': C}]},
        hits=[{'at': tul, 'file': 'hit', 'vol': 0.8}],
        layers=[
            {**MX, 'at': 0, 'enter': 'none',
             'pins': [{'lon': MONTERREY[0], 'lat': MONTERREY[1], 'label': 'MONTERREY', 'at': 0, 'color': PINK},
                      {'lon': TULUM[0], 'lat': TULUM[1], 'label': 'TULUM', 'at': tul, 'side': 'left', 'color': PINK}],
             'route': {'from': MONTERREY, 'to': TULUM, 'at': 0.15, 'dur': tul - 0.15, 'bend': 0.25}},
            stamp('7 · ENE · 2027', tulp[0] - 230, tulp[1] + 150, r(W('enero')), size=58, rotate=-6),
            {'type': 'note', 'x': 290, 'y': 1300, 'w': 400, 'rotate': 3, 'lines': ['2024', '2025', '2026', '2027'],
             'checks': [seg + 0.1, seg + 0.4, seg + 0.7, seg + 1.0], 'z': 6, 'at': seg - 0.3, 'enter': 'glide-up', 'enterDur': 10, 'tape': True},
        ],
        words=[word('7 ENE', r(W('7')), 640, size=200, color=MUST, until=seg - 0.05),
               word('4º AÑO', seg, 640, size=200, color=CREAM)],
    )

# 11 ── Llegó tarde… y es el último en irse: de vuelta a la tornamesa (la música baja)
@scene('tarde', W('Llegó') - 0.1, ['tarde', 'último'])
def _(r):
    ult = r(W('último'))
    return dict(
        bg=DARK,
        camera={'keys': [{'t': 0, 'scale': 1.0, 'focus': C}, {'t': ult, 'scale': 1.12, 'focus': [540, 1060]},
                         {'t': 3.7, 'scale': 1.2, 'focus': [540, 1080]}]},
        layers=[
            {**DECK, 'enter': 'land', 'at': 0},
            {'type': 'clock', 'x': 190, 'y': 1520, 'size': 210, 'from': 23, 'to': 31, 'runAt': 0, 'dur': 0.01, 'z': 5, 'at': 0, 'color': PINK,
             'enter': 'pop', 'rotate': -8, 'parallax': 1.15},
        ],
        words=[word('Llegó tarde…', r(W('Llegó')), 640, size=150, style='script', color=CREAM, until=ult - 0.05),
               word('EL ÚLTIMO', ult, 610, size=150, color=MUST, sub='EN IRSE')],
    )

# 12 ── La pregunta: ¿Tulum? ¿O ya aguantaste un set completo? (cierra donde empezó: loop)
@scene('pregunta', W('¿Vas') - 0.1, ['Tulum', 'completo'])
def _(r):
    tul = r(W('Tulum', 39))
    full = r(W('completo'))
    return dict(
        transition='cut', bg=DARK,
        camera={'keys': [{'t': 0, 'scale': 1.12, 'focus': [540, 1000]}, {'t': r(W('¿ya')), 'scale': 1.06, 'focus': [540, 990]},
                         {'t': END - (W('¿Vas') - 0.1), 'scale': 1.25, 'focus': [520, 1130]}]},
        hits=[{'at': 0.0, 'file': 'hit', 'vol': 0.7}],
        layers=[
            {**DECK, 'enter': 'none', 'at': 0},
            {'type': 'eq', 'x': 540, 'y': 1590, 'w': 900, 'h': 150, 'bars': 18, 'color': MUST, 'z': 1, 'parallax': 0.85, 'at': 0, 'enter': 'none'},
        ],
        words=[word('¿TULUM?', tul, 650, size=200, color=MUST, until=r(W('¿ya')) - 0.05),
               word('¿UN SET', r(W('¿ya')), 570, size=150, color=CREAM),
               word('COMPLETO?', full, 690, size=150, color=MUST)],
    )

# Movimiento estilo Vox: mesa continua (los papeles salen empujados y los nuevos entran deslizándose).
PUSH = {'cine': 'up', 'vuelve': 'down', 'sello': 'left', 'dj': 'right', 'ibiza': 'up', 'horas': 'left',
        'monterrey': 'up', 'tarde': 'down'}
FAST = {'cine', 'sello', 'dj', 'horas'}
SLOW = {'ibiza', 'tarde'}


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


out = []
for i, (sid, start, keys, fn) in enumerate(scenes):
    end = scenes[i + 1][1] if i + 1 < len(scenes) else END
    rel = lambda t, s=start: round(t - s, 3)
    sc = {'id': sid, 'duration': round(end - start, 3), 'handheld': 1, **fn(rel)}
    vox(sc)
    sc['captionWords'] = [{'word': w, 'start': rel(a), 'end': rel(b)} for w, a, b in words if start <= a < end]
    sc['captionKeywords'] = keys
    out.append(sc)

video = {
    'title': 'Solomun: el DJ que llegó tarde',
    'fps': 30,
    'grain': 0.12,
    'voiceover': 'audio/solomun.mp3',
    'sfxPack': 'solomun',
    # sin música de fondo: la canción se pone al publicar, desde la biblioteca de la app (ver README, «Estilo electrónica»)
    'sfxVolume': 1,
    'captions': {'mode': 'phrase', 'y': 400, 'look': 'club', 'highlight': ACID},
    'scenes': out,
}
json.dump(video, open(ROOT / 'videos/solomun.json', 'w'), ensure_ascii=False, indent=1)
print('ok', round(sum(s['duration'] for s in out), 2), 's,', len(out), 'escenas')
for s in out:
    print(f"  {s['id']:10s} {s['duration']:5.2f} s  {' '.join(w['word'] for w in s['captionWords'])[:70]}")
