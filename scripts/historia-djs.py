"""Genera videos/historia-djs.json («Inventos que crearon al DJ») a partir de los tiempos por palabra de la voz.

Estilo «estatuas en el club»: papel negro, estatuas de mármol recortadas (Higgsfield, PNG con transparencia en
public/assets/historia-djs/), palabras cromadas y góticas, un solo acento violeta. Ver README, «Estilo estatuas».
Antes: scripts/alinear-por-pausas.py + scripts/recortar-pausas.py + atempo 1.1 (ver README, «Historia de los DJs»).
"""
import json, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
words = json.load(open(ROOT / 'videos/historia-djs.words.json'))
END = 49.25

WHITE, GRAY, VIOLET, LILAC, INK = '#f2f1ee', '#8e8e94', '#8b5cff', '#b9a3ff', '#111014'
BG = {'type': 'gallery'}
C = [540, 960]
A = 'assets/historia-djs/'


def W(word, after=0.0):
    """Segundo absoluto en que empieza la primera palabra que empieza con `word` después de `after`."""
    for w, a, b in words:
        if a >= after and w.lower().strip('¿?.,:…').startswith(word.lower().strip('¿?.,:…')):
            return a
    raise KeyError(word)


scenes = []


def scene(sid, start, keys):
    def deco(fn):
        scenes.append((sid, start, keys, fn))
        return fn
    return deco


def img(name, x, y, w, ratio, **kw):
    """Pieza recortada; `ratio` = alto/ancho del PNG."""
    return {'type': 'image', 'src': A + name + '.png', 'x': x, 'y': y, 'w': w, 'h': round(w * ratio), 'enter': 'land', 'at': 0, **kw}


R = {'busto': 2048 / 1360, 'estatua': 2048 / 1360, 'busto-disco': 1024 / 688, 'breaker': 1024 / 688, 'radio-mic': 1024 / 688,
     'mano-disco': 1024 / 688, 'metronomo': 1024 / 688, 'jinete': 1, 'mano': 1, 'mano-nino': 1, 'tornamesa': 1, 'destello': 1,
     'globo': 1, 'bodega': 880 / 1168, 'laptop': 880 / 1168, 'lunas': 752 / 1344, 'publico': 752 / 1344}


def piece(name, x, y, w, **kw):
    return img(name, x, y, w, R[name], **kw)


def tag(text, x, y, at, size=34, z=20, rotate=-1.5, bg=WHITE, color=INK):
    """Dato en máquina de escribir sobre tira de papel."""
    return {'type': 'label', 'x': x, 'y': y, 'text': text, 'variant': 'tag', 'bg': bg, 'color': color, 'size': size,
            'at': at, 'enter': 'pop', 'z': z, 'rotate': rotate, 'dof': False}


def stamp(text, x, y, at, size=80, rotate=-8, color=VIOLET, z=21):
    return {'type': 'label', 'x': x, 'y': y, 'text': text, 'variant': 'stamp', 'size': size, 'rotate': rotate,
            'color': color, 'enter': 'stamp', 'at': at, 'z': z, 'dof': False}


def fit(text, size, style):
    if style == 'gothic':
        return min(size, int(980 / (0.62 * len(text))))
    return min(size, int(900 / (0.92 * len(text))))


def word(text, at, y, size=150, style='chrome', color=WHITE, **kw):
    return {'text': text, 'at': at, 'y': y, 'size': fit(text, size, style), 'style': style, 'color': color, **kw}


def strip(y, rotate, w=1300, h=170, color='#6f6f75', parallax=0.9, z=0, at=0):
    """Tira de papel gris rasgado con semitono (fondo del collage)."""
    return {'type': 'paper', 'x': 540, 'y': y, 'w': w, 'h': h, 'color': color, 'rotate': rotate, 'parallax': parallax,
            'z': z, 'at': at, 'enter': 'none', 'tornSides': ['top', 'bottom'], 'texture': 'halftone'}


def ring(x, y, size, glow=None, spin=5, z=1, at=0, enter='none'):
    l = {'type': 'ring', 'x': x, 'y': y, 'size': size, 'spin': spin, 'z': z, 'at': at, 'enter': enter, 'parallax': 0.92, 'dof': False}
    if glow:
        l['glow'] = glow
    return l


def sparkle(x, y, w, at=0, z=12, enter='pop', spin=25):
    return piece('destello', x, y, w, at=at, z=z, enter=enter, spin=spin, parallax=1.15, dof=False)


def vinyl(x, y, size, label='LADO A', sub='33⅓', **kw):
    return {'type': 'vinyl', 'x': x, 'y': y, 'size': size, 'label': label, 'sub': sub, 'labelColor': VIOLET, 'at': 0, 'enter': 'land', **kw}


# portada / cierre: el busto con audífonos y la pregunta en cromo
BUST = piece('busto', 520, 1190, 640, z=5, float=6)
HEAD = [520, 930]
COVER_WORDS = lambda at1, at2: [word('¿SOLO PONE', at1, 560, size=118), word('CANCIONES?', at2, 690, size=118)]


def cover_layers():
    return [
        strip(1130, -5, h=200),
        ring(520, 960, 780, glow=VIOLET, spin=4),
        BUST,
        piece('globo', 170, 1380, 250, z=3, spin=10, parallax=0.85, at=0, enter='none'),
        piece('lunas', 540, 1580, 760, z=2, parallax=0.9, at=0, enter='none'),
    ]


# 1 ── Gancho y portada: la pregunta ya está en el cuadro 0; la cámara abre cerrada y se aleja; golpe en «DJ»
@scene('gancho', 0.0, ['DJ', 'canciones?'])
def _(r):
    dj = r(W('DJ'))
    return dict(
        bg=BG,
        camera={'keys': [{'t': 0, 'scale': 1.2, 'focus': [520, 900]}, {'t': 0.7, 'scale': 1.0, 'focus': C},
                         {'t': dj, 'scale': 1.0, 'focus': C}, {'t': dj + 0.12, 'scale': 1.09, 'focus': HEAD},
                         {'t': 2.27, 'scale': 1.16, 'focus': HEAD}]},
        hits=[{'at': dj, 'file': 'hit', 'vol': 0.8}],
        layers=cover_layers() + [sparkle(820, 760, 170, at=dj), sparkle(250, 830, 90, at=dj + 0.1)],
        words=COVER_WORDS(-1, -1),
    )


# 2 ── «Así empezó. Pero cada invento le dio un poder nuevo»: la cámara se aleja; el busto es pequeño y aparece la línea de tiempo
@scene('invento', W('Así'), ['invento', 'poder'])
def _(r):
    inv, pod = r(W('invento')), r(W('poder'))
    marks = [(0.03, '1930', 0), (0.24, '1968', 1), (0.34, '1973', 2), (0.42, '1975', 3), (0.53, '1977', 4), (0.62, '1979', 5), (0.97, '2001', 6)]
    return dict(
        transition='cut', bg=BG,
        camera={'keys': [{'t': 0, 'scale': 1.9, 'focus': [520, 870]}, {'t': 0.75, 'scale': 1.0, 'focus': C},
                         {'t': pod, 'scale': 1.04, 'focus': [560, 1100]}, {'t': 3.1, 'scale': 1.08, 'focus': [600, 1150]}]},
        layers=[
            strip(1000, 4, h=150, color='#5d5d63'),
            ring(520, 900, 560, glow=VIOLET, spin=4),
            piece('busto', 520, 930, 380, z=5, float=4, at=0, enter='none'),
            {'type': 'timeline', 'x': 520, 'y': 1340, 'w': 860, 'z': 6, 'at': inv - 0.4, 'enter': 'none', 'dof': False,
             'marks': [{'pos': p, 'label': l, 'at': 0.4 + i * 0.17} for p, l, i in marks]},
            sparkle(800, 1210, 80, at=pod),
        ],
        words=[word('CADA INVENTO', inv, 600, size=96), word('un poder', pod, 735, size=130, style='gothic', color=LILAC)],
    )


# 3 ── La radio de los años treinta: micrófono; en «disc jockey» entra el disco con el jinete de mármol encima
@scene('radio', W('En'), ['radio', 'jinete'])
def _(r):
    disc, jin = r(W('disc')), r(W('jinete'))
    return dict(
        bg=BG,
        camera={'keys': [{'t': 0, 'scale': 1.18, 'focus': [330, 930]}, {'t': disc - 0.25, 'scale': 1.2, 'focus': [330, 930]},
                         {'t': disc + 0.35, 'scale': 1.0, 'focus': C}, {'t': jin, 'scale': 1.04, 'focus': [540, 1000]},
                         {'t': 4.6, 'scale': 1.2, 'focus': [540, 960]}]},
        hits=[{'at': disc, 'file': 'needle', 'vol': 0.9}],
        layers=[
            strip(1260, -3, h=190),
            piece('radio-mic', 330, 960, 420, z=5, float=3,
                  move=[{'t': 0}, {'t': disc - 0.2}, {'t': disc + 0.5, 'dx': -620, 'rot': -18}]),
            tag('RADIO · AÑOS 30', 330, 1330, 0.25, rotate=-2),
            vinyl(540, 1230, 620, label='DISC', sub='JOCKEY', at=disc - 0.15, enter='pop', z=4, rpm=33),
            piece('jinete', 545, 975, 600, z=6, at=disc, enter='glide-right', enterDur=14, float=10,
                  move=[{'t': disc}, {'t': 4.6, 'dx': 25, 'rot': -2}]),
            sparkle(840, 760, 110, at=jin),
        ],
        words=[word('Disc Jockey', disc, 600, size=150, style='gothic', color=WHITE),
               word('JINETE DE DISCOS', jin, 730, size=62, style='extended', color=LILAC)],
    )


# 4 ── Dos tornamesas: una suena (gira) mientras la otra espera con la mano encima
@scene('dos', W('Luego'), ['dos', 'tornamesas:'])
def _(r):
    una, prep = r(W('una', 11)), r(W('preparas'))
    A_, B_ = [400, 850], [600, 1300]
    return dict(
        bg=BG,
        camera={'keys': [{'t': 0, 'scale': 1.0, 'focus': [500, 1075]}, {'t': una, 'scale': 1.22, 'focus': A_},
                         {'t': prep - 0.1, 'scale': 1.22, 'focus': [560, 1250]}, {'t': 3.4, 'scale': 1.26, 'focus': [600, 1270]}]},
        layers=[
            strip(1080, 6, h=160, color='#5d5d63'),
            piece('tornamesa', A_[0], A_[1], 470, z=3),
            vinyl(A_[0] - 33, A_[1] - 12, 330, label='SUENA', sub='A', z=4, rpm=40, enter='none'),
            piece('tornamesa', B_[0], B_[1], 470, z=3),
            vinyl(B_[0] - 33, B_[1] - 12, 330, label='ESPERA', sub='B', z=4, stopped=True, enter='none'),
            piece('mano', B_[0] - 20, B_[1] - 60, 300, z=7, rotate=-20, at=0, enter='glide-up', enterFrom=0.3,
                  move=[{'t': prep - 0.2}, {'t': prep + 0.15, 'dx': -18, 'rot': -6}, {'t': prep + 0.5, 'dx': 10, 'rot': 3}, {'t': prep + 0.85, 'dx': -12, 'rot': -4}, {'t': 3.4}]),
            tag('1 SUENA', A_[0] - 150, A_[1] + 245, una, rotate=3),
            tag('1 ESPERA', B_[0] - 260, B_[1] + 190, prep, rotate=-3),
        ],
        words=[word('2 TORNAMESAS', r(W('dos', 10)), 590, size=92)],
    )


# 5 ── Francis Grasso empata el ritmo: dos discos se alinean, el metrónomo marca; zoom dentro del disco
@scene('grasso', W('A', 13), ['Francis', 'Grasso', 'empata'])
def _(r):
    fr, emp, mus = r(W('Francis')), r(W('empata')), r(W('música'))
    RA, RB = [330, 1000], [730, 1000]
    return dict(
        bg=BG,
        camera={'keys': [{'t': 0, 'scale': 1.12, 'focus': [540, 1050]}, {'t': emp, 'scale': 1.0, 'focus': C},
                         {'t': mus, 'scale': 1.06, 'focus': [600, 1000]}, {'t': 4.75, 'scale': 1.25, 'focus': RB},
                         {'t': 5.35, 'scale': 7.5, 'focus': RB}]},
        hits=[{'at': emp, 'file': 'hit', 'vol': 0.6}, {'at': 4.75, 'file': 'riser', 'vol': 0.7, 'dur': 1.2}],
        layers=[
            strip(1010, -4, h=200),
            vinyl(RA[0], RA[1], 380, label='A', sub='120 BPM', z=4, rpm=45, move=[{'t': 0, 'dx': -60, 'dy': -90}, {'t': emp}, {'t': 9}]),
            vinyl(RB[0], RB[1], 380, label='B', sub='120 BPM', z=4, rpm=45, move=[{'t': 0, 'dx': 60, 'dy': 90, 'rot': 40}, {'t': emp}, {'t': 9}]),
            piece('metronomo', 540, 1330, 270, z=6, sway=5),
            tag('FINALES DE LOS 60', 540, 770, 0.1, rotate=-2, bg='#1d1d21', color=WHITE),
            tag('FRANCIS GRASSO · NUEVA YORK', 540, 1600 - 140, fr, rotate=1.5),
            {'type': 'scribble', 'points': [[200, 1200], [330, 1220], [460, 1200], [600, 1220], [730, 1200], [860, 1220]], 'color': VIOLET, 'width': 7, 'at': emp, 'dur': 0.5},
        ],
        words=[word('BEATMATCHING', emp, 600, size=90)],
    )


# 6 ── 1973, el Bronx: dos copias del mismo disco y la flecha que repite el break; entra el bailarín de mármol
@scene('bronx', W('1973'), ['1973,', 'break', 'copias'])
def _(r):
    bronx, kool, brk = r(W('Bronx')), r(W('Kool')), r(W('break'))
    RA, RB = [290, 960], [770, 960]
    loop = [[310, 760], [420, 700], [540, 685], [660, 700], [760, 760]]
    back = [[760, 1160], [640, 1240], [540, 1255], [430, 1240], [300, 1160]]
    return dict(
        transition='cut', bg=BG,
        camera={'keys': [{'t': 0, 'scale': 6.5, 'focus': RA}, {'t': 0.7, 'scale': 1.0, 'focus': C},
                         {'t': brk, 'scale': 1.04, 'focus': [530, 1050]}, {'t': 5.45, 'scale': 1.14, 'focus': [530, 1120]}]},
        hits=[{'at': brk, 'file': 'hit', 'vol': 0.7}],
        layers=[
            strip(1260, 3, h=220, color='#5d5d63'),
            vinyl(RA[0], RA[1], 320, label='BREAK', sub='COPIA 1', z=4, rpm=45, enter='none'),
            vinyl(RB[0], RB[1], 320, label='BREAK', sub='COPIA 2', z=4, rpm=45, enter='none'),
            {'type': 'scribble', 'points': loop, 'color': WHITE, 'width': 6, 'at': brk - 0.3, 'dur': 0.4},
            {'type': 'scribble', 'points': back, 'color': VIOLET, 'width': 6, 'at': brk + 0.25, 'dur': 0.4},
            piece('breaker', 520, 1230, 400, z=7, at=brk, enter='pop', move=[{'t': brk}, {'t': brk + 1.2, 'rot': 8, 'dy': -20}, {'t': 6, 'rot': -4}]),
            tag('KOOL HERC', 530, 1520 - 40, kool, rotate=-2),
            tag('1520 SEDGWICK AVE', 740, 1180, bronx + 0.2, size=26, rotate=4, bg='#1d1d21', color=WHITE),
        ],
        words=[word('1973', -1, 600, size=170, until=bronx - 0.1),
               word('Bronx', bronx, 600, size=190, style='gothic', until=brk - 0.1),
               word('BREAK ×2', brk, 600, size=130)],
    )


# 7 ── Grand Wizzard Theodore, 12 años: la mano frena el disco… y nace el scratch (zigzag y letras que tiemblan)
@scene('scratch', W('A', 24), ['doce', 'scratch.'])
def _(r):
    doce, gr, fre, scr = r(W('doce')), r(W('Grand')), r(W('frena')), r(W('scratch'))
    REC = [520, 1060]
    zig = [[250, 1000], [360, 920], [430, 1060], [540, 930], [610, 1080], [720, 940], [800, 1040]]
    jig = [{'t': scr - 0.25 + i * 0.12, 'dx': (-30 if i % 2 else 30), 'rot': (-5 if i % 2 else 4)} for i in range(6)]
    return dict(
        bg=BG,
        camera={'keys': [{'t': 0, 'scale': 1.08, 'focus': [520, 1000]}, {'t': fre, 'scale': 1.06, 'focus': REC},
                         {'t': fre + 0.12, 'scale': 1.2, 'focus': [540, 980]}, {'t': scr - 0.2, 'scale': 1.15, 'focus': [540, 1000]},
                         {'t': scr + 0.1, 'scale': 1.24, 'focus': [540, 960]}, {'t': 4.75, 'scale': 1.2, 'focus': [540, 970]}]},
        hits=[{'at': fre + 0.05, 'file': 'drop', 'vol': 0.8}, {'at': scr - 0.1, 'file': 'scratch', 'vol': 1}],
        layers=[
            strip(1080, -6, h=210),
            ring(REC[0], REC[1], 860, spin=-6, z=1),
            vinyl(REC[0], REC[1], 680, label='1975', sub='BRONX', z=4, rpm=45, armUpAt=fre - 0.1, enter='none'),
            piece('mano-nino', 560, 900, 430, z=7, at=0, enter='none',
                  move=[{'t': 0, 'dy': -1100, 'dx': 120, 'rot': 20}, {'t': fre - 0.45, 'dy': -900, 'dx': 100, 'rot': 18},
                        {'t': fre, 'dy': 0, 'dx': 0}] + jig + [{'t': 5}]),
            tag('GRAND WIZZARD THEODORE', 520, 1470, gr, rotate=-1.5),
            {'type': 'scribble', 'points': zig, 'color': VIOLET, 'width': 9, 'at': scr - 0.15, 'dur': 0.35, 'z': 9},
        ],
        words=[word('12 AÑOS', doce, 600, size=150, until=scr - 0.2),
               word('SCRATCH', scr - 0.1, 610, size=150, tremble=5)],
    )


# 8 ── 1979: la tornamesa con control de velocidad (pitch ±8 %) se vuelve el estándar: zoom al deslizador
@scene('pitch', W('1979'), ['control', 'velocidad', 'estándar'])
def _(r):
    ctl, est = r(W('control')), r(W('estándar'))
    T = {'x': 500, 'y': 1080, 'w': 860}
    k = T['w'] / 1024
    SL = [round(T['x'] + (915 - 512) * k), round(T['y'] + (655 - 512) * k)]  # deslizador de pitch
    REC = [round(T['x'] + (430 - 512) * k), round(T['y'] + (500 - 512) * k)]
    box = [[SL[0] - 45, SL[1] - 195], [SL[0] + 45, SL[1] - 195], [SL[0] + 45, SL[1] + 195], [SL[0] - 45, SL[1] + 195], [SL[0] - 45, SL[1] - 195]]
    return dict(
        bg=BG,
        camera={'keys': [{'t': 0, 'scale': 1.15, 'focus': REC}, {'t': 0.8, 'scale': 1.0, 'focus': [520, 1000]},
                         {'t': ctl - 0.3, 'scale': 1.0, 'focus': [540, 1000]}, {'t': ctl + 0.35, 'scale': 2.1, 'focus': [SL[0] - 120, SL[1]]},
                         {'t': est - 0.3, 'scale': 2.15, 'focus': [SL[0] - 120, SL[1]]}, {'t': est + 0.3, 'scale': 1.05, 'focus': [520, 1000]},
                         {'t': 5.0, 'scale': 1.1, 'focus': [520, 1000]}]},
        hits=[{'at': ctl + 0.2, 'file': 'pencil', 'vol': 0.9}],
        layers=[
            strip(1150, 4, h=200, color='#5d5d63'),
            piece('tornamesa', T['x'], T['y'], T['w'], z=3),
            vinyl(REC[0], REC[1], round(700 * k), label='1979', sub='±8 %', z=4, rpm=33, enter='none'),
            {'type': 'scribble', 'points': box, 'color': VIOLET, 'width': 8, 'at': ctl + 0.1, 'dur': 0.45, 'z': 9},
            {'type': 'label', 'x': SL[0] - 150, 'y': SL[1] - 60, 'text': '±8 %', 'variant': 'stamp', 'size': 54, 'rotate': -6,
             'color': VIOLET, 'enter': 'stamp', 'at': ctl + 0.45, 'z': 10, 'dof': False},
            stamp('ESTÁNDAR', 520, 1430, est, size=74, rotate=-5),
        ],
        words=[word('1979', -1, 600, size=170, until=ctl - 0.25)],
    )


# 9 ── Chicago: Frankie Knuckles en The Warehouse; WAREHOUSE pierde «WARE» y queda HOUSE
@scene('house', W('En', 33.5), ['Warehouse.', 'house.'])
def _(r):
    chi, fk, wh, deahi, hs = r(W('Chicago')), r(W('Frankie')), r(W('Warehouse')), r(W('De', 36.5)), r(W('house'))
    return dict(
        bg=BG,
        camera={'keys': [{'t': 0, 'scale': 1.22, 'focus': [500, 1250]}, {'t': wh, 'scale': 1.0, 'focus': C},
                         {'t': hs - 0.1, 'scale': 1.0, 'focus': C}, {'t': hs + 0.3, 'scale': 1.1, 'focus': [500, 760]},
                         {'t': 4.65, 'scale': 1.12, 'focus': [500, 780]}]},
        hits=[{'at': deahi + 0.2, 'file': 'drop', 'vol': 0.8}, {'at': hs, 'file': 'hit', 'vol': 0.8}],
        layers=[
            strip(1350, -3, h=180),
            piece('bodega', 500, 1080, 860, z=4),
            tag('CHICAGO · 1977–1982', 330, 1490, chi, rotate=-2),
            tag('FRANKIE KNUCKLES', 680, 1430, fk, rotate=2.5, bg='#1d1d21', color=WHITE),
            sparkle(810, 800, 90, at=hs),
        ],
        words=[word('WARE', wh, 600, size=100, x=272, until=hs - 0.15, fallAt=deahi),
               word('HOUSE', wh + 0.12, 600, size=100, x=686, until=hs - 0.3),
               word('House', hs, 610, size=230, style='gothic', color=WHITE)],
    )


# 10 ── 2001: el vinilo se vuelve código y entra a la laptop
@scene('codigo', W('2001'), ['código', 'archivos'])
def _(r):
    cod, arch = r(W('código')), r(W('archivos'))
    L = {'x': 520, 'y': 1200, 'w': 800}
    k = L['w'] / 1168
    scr = [round(L['x'] + (460 - 584) * k), round(L['y'] + (286 - 440) * k)]
    return dict(
        bg=BG,
        camera={'keys': [{'t': 0, 'scale': 1.12, 'focus': [520, 850]}, {'t': cod - 0.2, 'scale': 1.0, 'focus': C},
                         {'t': arch, 'scale': 1.05, 'focus': [520, 1050]}, {'t': 3.85, 'scale': 1.3, 'focus': scr}]},
        hits=[{'at': cod, 'file': 'swish', 'vol': 0.8}],
        layers=[
            strip(1000, 5, h=170, color='#5d5d63'),
            {'type': 'code', 'x': scr[0], 'y': scr[1], 'w': round(704 * k), 'h': round(428 * k), 'z': 5, 'at': cod + 0.2, 'enter': 'fade', 'speed': 2.6},
            piece('laptop', L['x'], L['y'], L['w'], z=4),
            vinyl(520, 820, 340, label='TIME', sub='CODE', z=6, rpm=45, enter='none',
                  move=[{'t': 0}, {'t': cod}, {'t': cod + 0.6, 'dy': scr[1] - 820, 'dx': scr[0] - 520, 'scale': 0.25, 'rot': 120}]),
            tag('TIMECODE → ARCHIVOS', 520, 1560 - 120, arch, rotate=-1.5),
        ],
        words=[word('2001', -1, 600, size=170, until=cod - 0.1),
               word('VINILO CON CÓDIGO', cod, 610, size=70)],
    )


# 11 ── Hoy: la estatua de cuerpo entero con los brazos arriba ante el público; HEADLINER; zoom a la cara
@scene('cartel', W('Hoy'), ['nombre', 'grande', 'cartel.'])
def _(r):
    nom, cart = r(W('nombre', 44)), r(W('cartel'))
    FACE = [525, 690]
    return dict(
        bg=BG,
        camera={'keys': [{'t': 0, 'scale': 1.22, 'focus': [520, 1350]}, {'t': nom, 'scale': 1.0, 'focus': C},
                         {'t': cart + 0.15, 'scale': 1.02, 'focus': C}, {'t': 3.0, 'scale': 1.15, 'focus': FACE},
                         {'t': 3.45, 'scale': 6.0, 'focus': FACE}]},
        hits=[{'at': nom, 'file': 'hit', 'vol': 0.7}],
        layers=[
            piece('globo', 170, 1000, 230, z=2, spin=10, parallax=0.85, at=0, enter='none'),
            ring(520, 900, 760, glow=VIOLET, spin=6),
            piece('estatua', 520, 1020, 540, z=4, float=4),
            piece('publico', 520, 1470, 1080, z=8, parallax=1.15, float=5, at=0, enter='none'),
            sparkle(800, 820, 130, at=nom), sparkle(250, 760, 80, at=nom + 0.15),
            tag('CARTEL · LETRA GRANDE', 520, 1270, cart, rotate=-2),
        ],
        words=[word('HEADLINER', nom, 600, size=110)],
    )


# 12 ── Cierre: regresa al busto de la portada (mismo encuadre) para que el video se repita sin corte
@scene('cierre', W('¿Sigues'), ['DJ', 'canciones?'])
def _(r):
    solo, can = r(W('solo', 46)), r(W('canciones', 46))
    return dict(
        transition='cut', bg=BG,
        camera={'keys': [{'t': 0, 'scale': 5.0, 'focus': HEAD}, {'t': 0.7, 'scale': 1.0, 'focus': C},
                         {'t': can + 0.4, 'scale': 1.0, 'focus': C}, {'t': END - W('¿Sigues'), 'scale': 1.2, 'focus': [520, 900]}]},
        hits=[{'at': can, 'file': 'hit', 'vol': 0.6}],
        layers=cover_layers(),
        words=COVER_WORDS(solo, can),
    )


# Mesa continua estilo Vox: los papeles salen empujados y los nuevos entran deslizándose (glide).
PUSH = {'radio': 'left', 'dos': 'up', 'grasso': 'left', 'scratch': 'up', 'pitch': 'left', 'house': 'up', 'codigo': 'left', 'cartel': 'up'}


def vox(sc):
    d = PUSH.get(sc['id'])
    if d:
        sc['transition'] = 'push-' + d
        for l in sc['layers']:
            if l.get('enter') == 'land':
                l['enter'] = 'glide-' + d
                l.setdefault('enterDur', 15)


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
    'title': 'Inventos que crearon al DJ',
    'fps': 30,
    'grain': 0.1,
    # película vieja entrecortada (15 cps, baile, parpadeo suave, rayas y polvo); subtítulos quietos
    'oldFilm': {'step': 2, 'weave': 3, 'flicker': 0.07},
    'voiceover': 'audio/historia-djs.mp3',
    'sfxPack': 'historia-djs',
    # techno original hecho en código (scripts/historia-djs-musica.py), ya nivelado ≈ 8.5 dB bajo la voz
    'music': 'audio/historia-djs-musica.mp3',
    'musicVolume': 1,
    # efectos a la mitad (−6 dB): que acompañen sin tapar la voz ni la música
    'sfxVolume': 0.5,
    'captions': {'mode': 'phrase', 'y': 400, 'look': 'club', 'highlight': LILAC},
    'scenes': out,
}
json.dump(video, open(ROOT / 'videos/historia-djs.json', 'w'), ensure_ascii=False, indent=1)
print('ok', round(sum(s['duration'] for s in out), 2), 's,', len(out), 'escenas')
for s in out:
    print(f"  {s['id']:9s} {s['duration']:5.2f} s  {' '.join(w['word'] for w in s['captionWords'])[:75]}")
