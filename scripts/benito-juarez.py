"""Genera videos/benito-juarez.json: las láminas generadas (public/assets/benito-juarez) separadas en fondo limpio + piezas
recortadas que se mueven en código (move / spin / bob), con cámara, plumón azul petróleo y subtítulos de etiqueta, sobre la voz de «¿Juárez odiaba a los indígenas?» (audio/juarez.mp3).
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
FACE = [560, 900]  # cara del retrato (pieza) en el lienzo

# Piezas recortadas: tamaño natural (ancho, alto) para conservar proporción.
SIZE = {
    'retrato': (798, 987), 'nino-pastor': (349, 1002), 'nino-camino': (432, 1016), 'balanza': (848, 800), 'gente': (1343, 509),
    'mano-pluma': (884, 738), 'corona': (852, 812), 'oveja-1': (414, 397), 'oveja-2': (386, 415), 'oveja-3': (446, 375),
    'obj-libro': (327, 207), 'obj-baston': (132, 404), 'obj-balanza': (335, 316), 'obj-pluma': (187, 366), 'obj-corona': (274, 207),
}


def fondo(n):
    return {'type': 'image', 'src': f'{A}escena-{n:02d}-fondo.jpg', 'x': 540, 'y': 960, 'w': 1080, 'h': 1910, 'plain': True, 'enter': 'none', 'z': 0, 'dof': False}


def pieza(name, x, y, w, z=3, **kw):
    nw, nh = SIZE[name]
    return {'type': 'image', 'src': f'{A}{name}.png', 'x': x, 'y': y, 'w': w, 'h': round(w * nh / nw), 'enter': 'none', 'z': z, 'dof': False, **kw}


def retrato(**kw):
    return pieza('retrato', 569, 1280, 976, **kw)


scenes = []


def scene(sid, start, keys):
    def deco(fn):
        scenes.append((sid, start, keys, fn))
        return fn
    return deco


@scene('gancho', 0.0, ['defensor', 'indígenas'])
def _(r):
    return dict(
        camera=cam((0, 1.2, [560, 1000]), (0.8, 1.0, C), (3.95, 1.06, [600, 900])),
        layers=[
            fondo(1),
            # el retrato sube desde abajo y se asienta
            retrato(move=[{'t': 0, 'dy': 420, 'rotate': -4}, {'t': 0.55, 'dy': -14, 'rotate': 1}, {'t': 0.75, 'dy': 0, 'rotate': 0}]),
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
        camera=cam((0, 1.4, FACE), (t, 1.65, FACE), (r(W('argumentos')), 1.65, FACE), (r(W('argumentos')) + 0.8, 1.0, C)),
        layers=[
            fondo(1),
            # sacudida del recorte en «odiaba»
            retrato(move=[{'t': 0, 'rotate': 0}, {'t': t, 'rotate': 0}, {'t': t + 0.1, 'rotate': -3, 'dy': -10}, {'t': t + 0.25, 'rotate': 2},
                          {'t': t + 0.4, 'rotate': 0, 'dy': 0}]),
            mark('circle', FACE[0], FACE[1] - 10, 320, 380, t - 0.2, width=7),
            mark('text', FACE[0] - 20, FACE[1] - 280, 330, 80, t + 0.1, text='¿los odiaba?', textSize=66, rotate=-4, color=INK),
        ],
        hits=[{'at': t, 'file': 'hit', 'vol': 0.9}],
    )


PEN, CHURCH, SEAL = [455, 1560], [260, 765], [730, 1665]
# Firma que la mano va escribiendo (termina en la punta de la pluma de la lámina).
FIRMA = [(150, 1612), (215, 1560), (270, 1568), (235, 1612), (330, 1590), (PEN[0], PEN[1])]
HAND_W = 700
HAND_C = [PEN[0] + round(0.49 * HAND_W), PEN[1] - round(0.49 * HAND_W * 738 / 884)]


def along(pts, f):
    """Punto a la fracción f (0–1) de la longitud de la polilínea."""
    seg = [((x1 - x0) ** 2 + (y1 - y0) ** 2) ** 0.5 for (x0, y0), (x1, y1) in zip(pts, pts[1:])]
    d = f * sum(seg)
    for (a, b), L in zip(zip(pts, pts[1:]), seg):
        if d <= L or (a, b) == (pts[-2], pts[-1]):
            k = min(1, d / L)
            return a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k
        d -= L


def mano(t0=None, dur=1.5):
    """La mano con la pluma; si se da t0, escribe la firma entre t0 y t0+dur (misma curva de avance que el trazo)."""
    if t0 is None:
        return pieza('mano-pluma', HAND_C[0], HAND_C[1], HAND_W, z=5)
    keys = [{'t': 0, 'dx': FIRMA[0][0] - PEN[0] + 60, 'dy': FIRMA[0][1] - PEN[1] - 50}]
    for i in range(11):
        u = i / 10
        x, y = along(FIRMA, 1 - (1 - u) ** 3)
        keys.append({'t': round(t0 + dur * u, 3), 'dx': round(x - PEN[0]), 'dy': round(y - PEN[1])})
    return pieza('mano-pluma', HAND_C[0], HAND_C[1], HAND_W, z=5, move=keys)


def firma(at, dur=1.5):
    return {'type': 'scribble', 'x': 0, 'y': 0, 'points': [list(p) for p in FIRMA], 'color': TEAL, 'width': 9, 'dur': dur, 'at': at, 'z': 4}


@scene('ley-lerdo', W('En'), ['1856', 'tierras'])
def _(r):
    t0 = 0.35
    return dict(
        transition='cut',
        camera=cam((0, 1.6, [330, 1560]), (t0 + 1.5, 1.5, [420, 1520]), (r(W('corporaciones')), 1.3, [480, 1300]),
                   (r(W('tierras', 11)) + 0.4, 1.0, C), (4.92, 1.04, C)),
        layers=[
            fondo(8),
            firma(t0),
            mano(t0),
            mark('text', 300, 1380, 260, 100, r(W('Ley')) - 0.2, text='1856', textSize=96, rotate=-6),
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
            fondo(8),
            firma(0, 0.01),
            mano(),
            mark('circle', CHURCH[0] - 10, CHURCH[1] - 30, 420, 380, r(W('Iglesia')) - 0.1, width=6),
        ],
    )


BOY2 = [405, 1300]
SHEEP = [('oveja-1', 150, 1560, 300), ('oveja-2', 665, 1390, 260), ('oveja-3', 855, 1490, 310)]


def pastor(**kw):
    return pieza('nino-pastor', BOY2[0], BOY2[1], 270, z=4, **kw)


def ovejas(moves=None):
    """Las tres ovejas pastando: cada una cabecea a su ritmo; `moves` = claves de movimiento por oveja."""
    out = []
    for i, (n, x, y, w) in enumerate(SHEEP):
        kw = {'bob': {'y': 3, 'rot': 1.6, 'every': 0.22 + 0.07 * i}}
        if moves:
            kw['move'] = moves[i]
        out.append(pieza(n, x, y, w, z=3 if i else 5, **kw))
    return out


@scene('comunales', W('pero'), ['comunales', 'indígenas'])
def _(r):
    return dict(
        transition='cut',
        camera=cam((0, 1.0, C), (r(W('comunales')), 1.25, [600, 1300]), (3.32, 1.32, [620, 1330])),
        layers=[
            fondo(2),
            pastor(move=[{'t': 0, 'dy': 500}, {'t': 0.45, 'dy': -10}, {'t': 0.6, 'dy': 0}]),
            *ovejas([[{'t': 0, 'dx': -420}, {'t': 0.7, 'dx': 0}], [{'t': 0, 'dx': 600}, {'t': 0.9, 'dx': 0}], [{'t': 0, 'dx': 520}, {'t': 1.1, 'dx': 0}]]),
            mark('circle', 560, 1360, 980, 760, r(W('comunales')), width=7),
        ],
    )


@scene('hacendados', W('Muchas'), ['hacendados'])
def _(r):
    t = r(W('hacendados'))
    # las ovejas se van hacia el hacendado
    go = [[{'t': 0.3, 'dx': 0}, {'t': 2.17, 'dx': 260}], [{'t': 0.2, 'dx': 0}, {'t': 2.0, 'dx': 150, 'dy': -30}], [{'t': 0.1, 'dx': 0}, {'t': 1.8, 'dx': 90, 'dy': -20}]]
    return dict(
        transition='cut',
        camera=cam((0, 1.32, [620, 1330]), (2.17, 1.4, [700, 1280])),
        layers=[
            fondo(2),
            pastor(),
            *ovejas(go),
            {'type': 'image', 'src': 'assets/juarez/hacendado.png', 'x': 930, 'y': 1130, 'w': 270, 'h': 585, 'sticker': True, 'bw': True,
             'enter': 'none', 'move': [{'t': 0, 'dx': 420}, {'t': max(0.1, t - 0.45), 'dx': 420}, {'t': t - 0.1, 'dx': -12}, {'t': t + 0.05, 'dx': 0}],
             'z': 6, 'dof': False},
            mark('arrow', 640, 1080, 220, 120, 0.3, bend=0.45),
        ],
    )


STAIRS = [540, 1257]


def gente(**kw):
    return pieza('gente', 540, 1711, 1080, z=6, bob={'y': 4, 'every': 0.3}, **kw)


@scene('juchitan', W('Como'), ['Juchitán', 'salinas'])
def _(r):
    m = r(W('mandó'))
    return dict(
        transition='cut',
        captionAt=[500, 1470],
        camera=cam((0, 1.0, C), (r(W('Oaxaca')), 1.6, STAIRS), (m, 1.6, STAIRS), (m + 0.7, 1.3, [540, 1350]), (4.54, 1.35, [540, 1380])),
        layers=[
            fondo(6),
            gente(move=[{'t': 0, 'dy': 460}, {'t': 0.6, 'dy': -12}, {'t': 0.8, 'dy': 0}]),
            tag('GOBERNADOR DE OAXACA', 540, 1050, r(W('gobernador')) + 0.3, size=26),
            # las tropas cruzan la escalinata hacia la gente
            {'type': 'image', 'src': 'assets/juarez/soldados.png', 'x': 470, 'y': 1500, 'w': 430, 'h': 325, 'sticker': True, 'bw': True,
             'enter': 'none', 'at': m, 'move': [{'t': m, 'dx': -820}, {'t': 4.54, 'dx': 120}], 'bob': {'y': 5, 'rot': 0.8, 'every': 0.14}, 'z': 5, 'dof': False},
            tag('JUCHITÁN · 1850', 620, 1180, r(W('Juchitán')), size=30),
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


CROWN = [835, 1640]


@scene('reeleccion', W('Y', 27), ['reeligió'])
def _(r):
    return dict(
        transition='cut',
        camera=cam((0, 1.5, [470, 1100]), (2.16, 1.12, [500, 1180])),
        layers=[
            fondo(11),
            # la corona cae, rebota y queda tirada
            pieza('corona', CROWN[0], CROWN[1], 350, z=4,
                  move=[{'t': 0, 'dy': -1300, 'rotate': -40}, {'t': 0.35, 'dy': -1300, 'rotate': -40}, {'t': 0.85, 'dy': 0, 'rotate': 6},
                        {'t': 1.0, 'dy': -70, 'rotate': -6}, {'t': 1.15, 'dy': 0, 'rotate': 3}, {'t': 1.25, 'dy': -16, 'rotate': 0}, {'t': 1.33, 'dy': 0, 'rotate': 0}]),
            tag('PRESIDENTE 1858–1872', 470, 720, 0.25, size=30),
            mark('underline', 470, 770, 380, 34, r(W('reeligió')) + 0.4, width=7),
        ],
        hits=[{'at': 0.85, 'file': 'drop', 'vol': 1}, {'at': r(W('Pero')) - 2.05, 'file': 'riser', 'vol': 0.75}],
    )


@scene('zapoteco', W('Pero'), ['zapoteco'])
def _(r):
    return dict(
        transition='cut',
        camera=cam((0, 1.45, [420, 1250]), (1.69, 1.75, [405, 1150])),
        layers=[
            fondo(2),
            pastor(bob={'rot': 0.8, 'every': 0.35}),
            *ovejas(),
            tag('ZAPOTECO', 405, 830, r(W('zapoteco')), size=40),
        ],
        hits=[{'at': 0, 'file': 'hit', 'vol': 0.8}],
    )


BOY3, CITY = [338, 1468], [720, 810]


@scene('camino', W('Llegó'), ['12', 'español'])
def _(r):
    return dict(
        transition='cut',
        camera=cam((0, 1.35, [420, 1350]), (1.2, 1.25, [480, 1200]), (2.9, 1.2, [600, 950])),
        layers=[
            fondo(3),
            # el niño sube por el camino hacia la ciudad: se aleja (más chico) y se balancea a cada paso
            pieza('nino-camino', BOY3[0], BOY3[1], 300, z=4, bob={'y': 6, 'rot': 2.2, 'every': 0.15},
                  move=[{'t': 0, 'dx': -40, 'dy': 160, 'scale': 1.1}, {'t': 1.2, 'dx': 70, 'dy': -90, 'scale': 0.82},
                        {'t': 2.9, 'dx': 30, 'dy': -330, 'scale': 0.55}]),
            mark('text', 800, 1130, 260, 90, r(W('12')) - 0.2, text='12 años', textSize=80, rotate=-6),
            mark('circle', CITY[0], CITY[1], 460, 220, r(W('ciudad')), width=6),
        ],
    )


OBJS = [('obj-balanza', 872, 812, 260, 5), ('obj-libro', 168, 1014, 250, -8), ('obj-pluma', 932, 1145, 164, 6),
        ('obj-baston', 222, 1406, 111, -5), ('obj-corona', 824, 1498, 260, 7)]


@scene('historiadores', W('Para'), ['historiadores', 'odiaba'])
def _(r):
    # los objetos de su vida entran uno por uno alrededor del retrato
    objs = [pieza(n, x, y, w, z=4, enter='pop', at=round(0.15 + 0.28 * i, 2), sway=2.5, rotate=rot) for i, (n, x, y, w, rot) in enumerate(OBJS)]
    return dict(
        transition='cut',
        camera=cam((0, 1.3, [540, 1100]), (1.2, 1.0, C), (2.88, 1.03, C)),
        layers=[
            fondo(12),
            *objs,
            mark('text', 540, 330, 600, 110, r(W('no', 34)), text='no los odiaba', textSize=92, rotate=-4),
        ],
    )


BALANCE = [489, 870]


@scene('ciudadanos', W('Quería'), ['propietarios', 'iguales'])
def _(r):
    t = r(W('iguales'))
    return dict(
        transition='cut',
        camera=cam((0, 1.25, [500, 1150]), (r(W('propietarios')) + 0.5, 1.3, [500, 1050]), (t, 1.45, [489, 900]), (3.16, 1.5, [489, 900])),
        layers=[
            fondo(5),
            # la balanza se mece y queda nivelada en «iguales»
            pieza('balanza', BALANCE[0], BALANCE[1], 540, z=4,
                  move=[{'t': 0, 'rotate': -9}, {'t': 0.7, 'rotate': 8}, {'t': 1.4, 'rotate': -6}, {'t': max(1.6, t - 0.3), 'rotate': 4}, {'t': t, 'rotate': 0}]),
            mark('text', 489, 490, 260, 90, t, text='iguales', textSize=80, rotate=-5),
            mark('underline', BALANCE[0], BALANCE[1] + 290, 300, 34, t + 0.4, width=7),
        ],
    )


@scene('comunidades', W('Y', 40), ['rompió', 'comunidades'])
def _(r):
    t = r(W('rompió'))
    # en «rompió» las ovejas se dispersan fuera de cuadro
    out_ = [[{'t': t, 'dx': 0}, {'t': t + 0.9, 'dx': -700}], [{'t': t, 'dx': 0}, {'t': t + 1.0, 'dx': 800, 'dy': -60}], [{'t': t, 'dx': 0}, {'t': t + 0.8, 'dx': 700, 'dy': 80}]]
    return dict(
        transition='cut',
        camera=cam((0, 1.15, [560, 1300]), (2.42, 1.25, [560, 1330])),
        layers=[
            fondo(2),
            pastor(),
            *ovejas(out_),
            mark('cross', 640, 1440, 560, 380, t + 0.1, width=14),
        ],
        hits=[{'at': t, 'file': 'stamp', 'vol': 0.6}],
    )


@scene('cierre', W('Héroe'), ['Héroe', 'enemigo'])
def _(r):
    t = r(W('peor'))
    return dict(
        transition='cut',
        camera=cam((0, 1.0, C), (2.65, 1.08, [600, 900])),
        layers=[
            fondo(1),
            # el retrato se inclina a un lado con «héroe» y al otro con «enemigo»
            retrato(move=[{'t': 0, 'rotate': -3}, {'t': max(0.3, t - 0.2), 'rotate': -3}, {'t': t + 0.1, 'rotate': 3}, {'t': 2.65, 'rotate': 3}]),
            mark('text', 340, 480, 300, 100, 0, text='¿héroe?', textSize=86, rotate=-6),
            mark('text', 740, 480, 380, 100, t, text='¿enemigo?', textSize=86, rotate=-6),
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
