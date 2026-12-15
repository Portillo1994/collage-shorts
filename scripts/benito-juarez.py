"""Genera videos/benito-juarez.json: las 12 láminas generadas (public/assets/benito-juarez) animadas con cámara,
plumón azul petróleo y subtítulos de etiqueta, sobre la voz de «¿Juárez odiaba a los indígenas?» (audio/juarez.mp3).
Cada lámina ocupa el cuadro completo (1080×1910); P(u, v) convierte fracciones de la lámina a coordenadas del lienzo.
Después del render: scripts/pelicula-vieja.sh para el aspecto entrecortado (stop-motion)."""
import json, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
words = json.load(open(ROOT / 'videos/juarez.words.json'))
TEAL, INK, TAG = '#1E5A6E', '#1E1A16', '#F4EFE3'
END = 45.7
A = 'assets/benito-juarez/'


def W(word, after=0.0):
    """Segundo absoluto en que empieza la primera palabra igual a `word` (sin signos) después de `after`."""
    for w, a, b in words:
        if a >= after and w.strip('¿?.,') == word:
            return a
    raise KeyError(word)


def P(u, v):
    return [round(u * 1080), round(5 + v * 1910)]


def plate(n, **kw):
    return {'type': 'image', 'src': f'{A}escena-{n:02d}.jpg', 'x': 540, 'y': 960, 'w': 1080, 'h': 1910, 'z': 0, 'dof': False, 'enter': 'none', **kw}


def mark(kind, x, y, w, h, at, **kw):
    return {'type': 'mark', 'kind': kind, 'x': x, 'y': y, 'w': w, 'h': h, 'at': at, 'color': TEAL, 'z': 6, 'dof': False, **kw}


def tag(text, x, y, at, size=34, **kw):
    return {'type': 'label', 'x': x, 'y': y, 'text': text, 'variant': 'tag', 'bg': TAG, 'color': INK, 'size': size,
            'at': at, 'enter': 'pop', 'z': 7, 'dof': False, **kw}


def cam(*keys):
    """keys: (t, scale, focus) — focus = punto del lienzo que queda al centro."""
    def clampf(s, f):
        # la lámina (y 5–1915) siempre cubre el cuadro: el foco no puede acercarse a la orilla más de medio cuadro
        hw, hh = 540 / s, 960 / s
        return [round(min(max(f[0], hw), 1080 - hw)), round(min(max(f[1], 5 + hh), 1915 - hh))]
    return {'keys': [{'t': round(max(0, t), 3), 'scale': s, 'focus': clampf(s, f)} for t, s, f in keys]}


C = [540, 960]
FACE = P(0.625, 0.47)

scenes = []


def scene(sid, start, keys):
    def deco(fn):
        scenes.append((sid, start, keys, fn))
        return fn
    return deco


@scene('gancho', 0.0, ['defensor', 'indígenas'])
def _(r):
    return dict(
        camera=cam((0, 1.25, FACE), (0.8, 1.0, C), (3.95, 1.06, [600, 900])),
        layers=[
            plate(1),
            mark('text', 560, 330, 420, 110, r(W('defensor')) - 0.2, text='¿defensor?', textSize=92, rotate=-5),
            mark('arrow', 880, 470, 150, 140, r(W('defensor')) + 0.4, bend=-0.4, rotate=70),
        ],
        hits=[{'at': r(W('odiaba')) - 2.05, 'file': 'riser', 'vol': 0.8}],
    )


@scene('odiaba', W('Pues'), ['odiaba'])
def _(r):
    t = r(W('odiaba'))
    return dict(
        transition='cut',
        camera=cam((0, 1.45, FACE), (t, 1.7, FACE), (r(W('argumentos')), 1.7, FACE), (r(W('argumentos')) + 0.8, 1.0, C)),
        layers=[
            plate(1),
            mark('circle', FACE[0], FACE[1] - 20, 300, 360, t - 0.2, width=7),
            mark('text', FACE[0] - 20, FACE[1] - 260, 330, 80, t + 0.1, text='¿los odiaba?', textSize=66, rotate=-4, color=INK),
        ],
        hits=[{'at': t, 'file': 'hit', 'vol': 0.9}],
    )


PEN, CHURCH, SEAL = [440, 1555], [260, 765], [730, 1665]


@scene('ley-lerdo', W('En'), ['1856', 'tierras'])
def _(r):
    return dict(
        transition='cut',
        camera=cam((0, 1.7, PEN), (r(W('corporaciones')), 1.35, [480, 1300]), (r(W('tierras', 11)) + 0.4, 1.0, C), (4.92, 1.04, C)),
        layers=[
            plate(8),
            mark('text', 370, 1330, 260, 100, 0.15, text='1856', textSize=96, rotate=-6),
            tag('LEY LERDO · 25 DE JUNIO DE 1856', 540, 1060, r(W('Ley')), size=30),
            mark('circle', SEAL[0], SEAL[1], 260, 260, r(W('tierras', 11)) - 0.1, width=7),
        ],
    )


@scene('iglesia', W('Iba'), ['Iglesia'])
def _(r):
    return dict(
        transition='cut',
        camera=cam((0, 1.75, CHURCH), (1.28, 1.6, CHURCH)),
        layers=[
            plate(8),
            mark('circle', CHURCH[0] - 10, CHURCH[1] - 30, 420, 380, r(W('Iglesia')) - 0.1, width=6),
        ],
    )


BOY2, MEADOW = [382, 967], [810, 1436]


@scene('comunales', W('pero'), ['comunales', 'indígenas'])
def _(r):
    return dict(
        transition='cut',
        camera=cam((0, 1.0, C), (r(W('comunales')), 1.3, [700, 1250]), (3.32, 1.38, [700, 1280])),
        layers=[
            plate(2),
            mark('circle', 680, 1330, 720, 520, r(W('comunales')), width=7),
        ],
    )


@scene('hacendados', W('Muchas'), ['hacendados'])
def _(r):
    t = r(W('hacendados'))
    return dict(
        transition='cut',
        camera=cam((0, 1.38, [700, 1280]), (2.17, 1.45, [720, 1260])),
        layers=[
            plate(2),
            {'type': 'image', 'src': 'assets/juarez/hacendado.png', 'x': 870, 'y': 1150, 'w': 260, 'h': 563, 'sticker': True, 'bw': True,
             'enter': 'glide-left', 'at': t - 0.5, 'enterDur': 10, 'z': 4, 'dof': False},
            mark('arrow', 690, 1040, 200, 120, 0.3, bend=0.45),
        ],
    )


STAIRS, CROWD = [540, 1257], [450, 1727]


@scene('juchitan', W('Como'), ['Juchitán', 'salinas'])
def _(r):
    m = r(W('mandó'))
    return dict(
        transition='cut',
        camera=cam((0, 1.0, C), (r(W('Oaxaca')), 1.7, STAIRS), (m, 1.7, STAIRS), (m + 0.7, 1.45, [500, 1500]), (4.54, 1.5, [490, 1520])),
        layers=[
            plate(6),
            tag('GOBERNADOR DE OAXACA', 540, 1050, r(W('gobernador')) + 0.3, size=26),
            mark('arrow', 500, 1450, 130, 220, m + 0.2, bend=0.3, rotate=100),
            tag('JUCHITÁN · 1850', 620, 1400, r(W('Juchitán')), size=30),
        ],
    )


ROUTE_END, MAP = P(0.65, 0.59), P(0.5, 0.38)
# Ruta punteada de la lámina 09 (fracciones de la imagen): un punto la recorre mientras habla la voz.
ROUTE = [(0.139, 0.274), (0.204, 0.319), (0.278, 0.325), (0.306, 0.398), (0.435, 0.398), (0.444, 0.461),
         (0.537, 0.476), (0.685, 0.471), (0.713, 0.524), (0.648, 0.588)]
# Carruaje recortado (1172×547) a 0.69: centro final en (556, 1268); ruedas respecto a ese centro.
CAR, CAR_S = [556, 1268], 0.69
WHEELS = [('rueda-trasera', -318, 87, 232), ('rueda-delantera', -54, 103, 204)]


@scene('tratado', W('Su'), ['Tehuantepec', 'Unidos'])
def _(r):
    t0, t1 = 0.5, r(W('Tehuantepec'))
    # el carruaje entra por la izquierda, cruza y sigue avanzando despacio
    drive = [{'t': 0, 'dx': -900}, {'t': 2.4, 'dx': -60}, {'t': 4.25, 'dx': 60}]
    pts = [P(u, v) for u, v in ROUTE]
    dot = [{'t': round(t0 + (t1 - t0) * i / (len(pts) - 1), 3), 'dx': p[0] - pts[0][0], 'dy': p[1] - pts[0][1]} for i, p in enumerate(pts)]
    wheels = [{'type': 'image', 'src': f'{A}{n}.png', 'x': CAR[0] + dx, 'y': CAR[1] + dy, 'w': round(w * CAR_S), 'h': round(w * CAR_S),
               'plain': True, 'enter': 'none', 'move': drive, 'spin': 230, 'z': 4, 'dof': False} for n, dx, dy, w in WHEELS]
    return dict(
        transition='cut',
        captionAt=[500, 1480],
        camera=cam((0, 1.2, [540, 1020]), (t1, 1.2, [540, 1080]), (4.25, 1.3, [560, 1100])),
        layers=[
            {'type': 'image', 'src': A + 'escena-09-fondo.jpg', 'x': 540, 'y': 960, 'w': 1080, 'h': 1910, 'plain': True, 'enter': 'none', 'z': 0, 'dof': False},
            {'type': 'image', 'src': A + 'carruaje.png', 'x': CAR[0], 'y': CAR[1], 'w': round(1172 * CAR_S), 'h': round(547 * CAR_S),
             'enter': 'none', 'move': drive, 'bob': {'y': 3, 'rot': 0.4}, 'z': 3, 'dof': False},
            *wheels,
            {'type': 'sun', 'x': pts[0][0], 'y': pts[0][1], 'size': 40, 'color': TAG, 'enter': 'pop', 'at': t0 - 0.2, 'move': dot, 'z': 5, 'dof': False},
            tag('TRATADO McLANE-OCAMPO · 1859', 540, 560, 0.3, size=28),
            mark('circle', ROUTE_END[0], ROUTE_END[1], 200, 180, t1, width=7),
            tag('EL SENADO DE EE. UU. NO LO APROBÓ', 540, 640, t1 + 0.2, size=24),
        ],
    )


J11 = [427, 1181]


@scene('reeleccion', W('Y', 27), ['reeligió'])
def _(r):
    return dict(
        transition='cut',
        camera=cam((0, 1.6, [427, 1060]), (2.16, 1.15, [480, 1100])),
        layers=[
            plate(11),
            tag('PRESIDENTE 1858–1872', 470, 600, 0.25, size=30),
            mark('underline', 470, 650, 380, 34, r(W('reeligió')) + 0.4, width=7),
        ],
        hits=[{'at': r(W('Pero')) - 2.05, 'file': 'riser', 'vol': 0.75}],
    )


@scene('zapoteco', W('Pero'), ['zapoteco'])
def _(r):
    return dict(
        transition='cut',
        camera=cam((0, 1.5, [400, 1050]), (1.69, 1.8, BOY2)),
        layers=[
            plate(2),
            tag('ZAPOTECO', 382, 700, r(W('zapoteco')), size=40),
        ],
        hits=[{'at': 0, 'file': 'hit', 'vol': 0.8}],
    )


BOY3, CITY = [292, 1347], [720, 810]


@scene('camino', W('Llegó'), ['12', 'español'])
def _(r):
    return dict(
        transition='cut',
        camera=cam((0, 1.45, BOY3), (1.0, 1.4, [400, 1200]), (2.9, 1.3, [620, 900])),
        layers=[
            plate(3),
            mark('text', 720, 600, 260, 90, r(W('12')) - 0.2, text='12 años', textSize=80, rotate=-6),
            mark('circle', CITY[0], CITY[1], 460, 220, r(W('ciudad')), width=6),
        ],
    )


OVAL = [540, 1181]


@scene('historiadores', W('Para'), ['historiadores', 'odiaba'])
def _(r):
    return dict(
        transition='cut',
        camera=cam((0, 1.3, [540, 1100]), (1.2, 1.0, C), (2.88, 1.03, C)),
        layers=[
            plate(12),
            mark('text', 540, 330, 600, 110, r(W('no', 34)), text='no los odiaba', textSize=92, rotate=-4),
        ],
    )


BALANCE, DESK = [450, 810], [405, 1481]


@scene('ciudadanos', W('Quería'), ['propietarios', 'iguales'])
def _(r):
    return dict(
        transition='cut',
        camera=cam((0, 1.45, DESK), (r(W('propietarios')) + 0.5, 1.45, DESK), (r(W('iguales')), 1.6, BALANCE), (3.16, 1.65, BALANCE)),
        layers=[
            plate(5),
            mark('text', 450, 560, 260, 90, r(W('iguales')), text='iguales', textSize=80, rotate=-5),
            mark('underline', BALANCE[0], BALANCE[1] + 200, 300, 34, r(W('iguales')) + 0.5, width=7),
        ],
    )


@scene('comunidades', W('Y', 40), ['rompió', 'comunidades'])
def _(r):
    return dict(
        transition='cut',
        camera=cam((0, 1.3, [700, 1250]), (2.42, 1.45, [740, 1300])),
        layers=[
            plate(2),
            mark('cross', MEADOW[0] - 60, MEADOW[1] - 40, 480, 360, r(W('rompió')) + 0.1, width=14),
        ],
        hits=[{'at': r(W('rompió')), 'file': 'stamp', 'vol': 0.6}],
    )


@scene('cierre', W('Héroe'), ['Héroe', 'enemigo'])
def _(r):
    return dict(
        transition='cut',
        camera=cam((0, 1.0, C), (2.65, 1.08, [600, 900])),
        layers=[
            plate(1),
            mark('text', 340, 480, 300, 100, 0, text='¿héroe?', textSize=86, rotate=-6),
            mark('text', 740, 480, 380, 100, r(W('peor')), text='¿enemigo?', textSize=86, rotate=-6),
        ],
        hits=[{'at': 0, 'file': 'hit', 'vol': 0.7}],
    )


out = []
for i, (sid, start, keys, fn) in enumerate(scenes):
    end = scenes[i + 1][1] if i + 1 < len(scenes) else END
    rel = lambda t, s=start: round(t - s, 3)
    sc = {'id': sid, 'duration': round(end - start, 3), 'handheld': 0.6, 'bg': {'type': 'editorial'}, **fn(rel)}
    for l in sc['layers']:
        if 'at' in l:
            l['at'] = round(max(0, l['at']), 3)
    for h in sc.get('hits', []):
        h['at'] = round(max(0, h['at']), 3)
    sc['captionWords'] = [{'word': w, 'start': rel(a), 'end': rel(b)} for w, a, b in words if start <= a < end]
    sc['captionKeywords'] = keys
    out.append(sc)

video = {
    'title': 'Benito Juárez: ¿odiaba a los indígenas? (láminas)',
    'fps': 30,
    'grain': 0.1,
    'voiceover': 'audio/juarez.mp3',
    'sfxPack': 'juarez',
    'music': 'sfx/juarez/music.mp3',
    'musicVolume': 1,
    'musicKeys': [
        {'t': 0, 'v': 0.8}, {'t': 5.4, 'v': 1.0}, {'t': 20, 'v': 1.15}, {'t': 29.6, 'v': 1.15}, {'t': 30.1, 'v': 0.75},
        {'t': 34.0, 'v': 0.75}, {'t': 34.6, 'v': 1.0}, {'t': 43.0, 'v': 1.15}, {'t': 45.2, 'v': 1.0}, {'t': END, 'v': 0},
    ],
    'sfxVolume': 1,
    'captions': {'mode': 'tag', 'highlight': TEAL},
    'scenes': out,
}
json.dump(video, open(ROOT / 'videos/benito-juarez.json', 'w'), ensure_ascii=False, indent=1)
print('ok', round(sum(s['duration'] for s in out), 2), 's,', len(out), 'escenas')
