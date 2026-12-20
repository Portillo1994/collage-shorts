"""Expediente Nº 02 «Los aliados de Cortés» (videos/tlaxcala-aliados.json), versión documental:
tomas cortas, láminas del Lienzo de Tlaxcala a pantalla completa y palabras dentro de la imagen.
Todos los cortes van anclados a palabras de la voz con W('palabra'): si cambia la toma, basta volver a
generar videos/tlaxcala-aliados.words.json (Whisper) y correr este script.

  python3 scripts/tlaxcala-aliados.py            # usa los tiempos reales de la voz
  python3 scripts/tlaxcala-aliados.py --estimar  # sin voz todavía: reparte el guion a ~2.6 palabras/s
"""
import json, math, pathlib, re, sys, unicodedata

ROOT = pathlib.Path(__file__).resolve().parent.parent
WORDS = ROOT / 'videos/tlaxcala-aliados.words.json'
INK, TERRA, OCRE, CREAM = '#2A241C', '#A8452E', '#A8813A', '#f4eedf'
A = 'assets/tlaxcala-aliados/'

GUION = (
    '¿Quién conquistó realmente Tenochtitlan? La versión popular: unos cientos de españoles. '
    'Pero a su lado peleaban miles de tlaxcaltecas. Y ellos mismos lo dejaron pintado. '
    'Tlaxcala llevaba décadas cercada por los mexicas: sin sal, sin algodón, siempre en guerra. '
    'Cuando llegó Cortés, primero lo combatieron. '
    'Después vieron la oportunidad: acabar con su enemigo, a cambio de privilegios. '
    'Pero no todos aceptaron. '
    'En mil quinientos veinte, Tepeaca, Zacatepec y Acatzingo siguieron fieles a los mexicas. '
    'Cortés y sus aliados los arrasaron. '
    'A los sobrevivientes los marcaron con hierro: una G, de guerra. Y los vendieron como esclavos. '
    'Un año después, cayó Tenochtitlan. ¿La recompensa? Tlaxcala conservó sus tierras y su gobierno. Caso cerrado.'
)

def estimar():
    """Tiempos de relleno para montar antes de tener la voz."""
    t, out = 0.25, []
    for tok in GUION.split():
        d = 0.2 + 0.045 * len(tok.strip('¿?.,:'))
        out.append([tok, round(t, 2), round(t + d, 2)])
        t += d + (0.42 if tok[-1] in '.?' else 0.2 if tok[-1] in ',:' else 0.03)
    return out

ESTIMADO = '--estimar' in sys.argv or not WORDS.exists()
words = estimar() if ESTIMADO else json.load(open(WORDS))
END = round(words[-1][2] + 0.9, 2)   # termina con «Caso cerrado»: sin avance del siguiente expediente

def norm(s):
    s = unicodedata.normalize('NFD', s.lower())
    return re.sub(r'[^a-zñ0-9]', '', ''.join(c for c in s if unicodedata.category(c) != 'Mn' or c == '\u0303'))

def W(word, after=0.0, n=1):
    """Segundo absoluto en que empieza la n-ésima palabra que empieza con `word` después de `after`
    (las de 1–3 letras tienen que coincidir enteras: «A», «Un», «G»)."""
    k = norm(word)
    for w, a, b in words:
        if a >= after and (norm(w) == k if len(k) <= 3 else norm(w).startswith(k)):
            n -= 1
            if n == 0:
                return a
    raise KeyError(word)

ASPECT = {
    'cortes-grabado-1912.jpg': 1100 / 1588, 'lienzo-guerreros.jpg': 1400 / 1273, 'lienzo-tepeyacac.jpg': 1400 / 1275,
    'lienzo-hueyotlipan.jpg': 1920 / 848, 'lienzo-escudo.jpg': 1400 / 1177, 'lienzo-jinetes.jpg': 1400 / 1270,
    'lienzo-completo.jpg': 1400 / 1896,
}
LIENZO = 'Lienzo de Tlaxcala (c. 1552), copia de 1892 · Wikimedia Commons'

def clip(name, x, y, w, rotate=0.0, credit=LIENZO, **kw):
    pad = 34
    iw = w - 2 * pad
    ih = iw / ASPECT[name]
    h = ih + 2 * pad + (44 if credit else 0)
    layer = {'type': 'clipping', 'src': A + name, 'x': x, 'y': y, 'w': w, 'h': round(h), 'rotate': rotate,
             'age': 0.55, 'enter': 'land', 'at': 0, 'z': 2, **({'credit': credit} if credit else {}), **kw}
    c, s = math.cos(math.radians(rotate)), math.sin(math.radians(rotate))
    def pt(u, v):
        px = -w / 2 + pad + u * iw
        py = -h / 2 + pad + v * ih
        return [round(x + px * c - py * s), round(y + px * s + py * c)]
    pt.frac = lambda u, v: (round((pad + u * iw) / w, 4), round((pad + v * ih) / h, 4))
    return layer, pt

def circle(L, pt, u, v, rx, ry, at):
    fx, fy = pt.frac(u, v)
    L['circle'] = {'x': fx, 'y': fy, 'rx': rx, 'ry': ry, 'at': at}

DARK = {'type': 'desk', 'tone': 'dark', 'folder': False}
C = [540, 960]

def stamp(text, x, y, at, size=120, rotate=-10, color=TERRA, z=6):
    return {'type': 'label', 'x': x, 'y': y, 'text': text, 'variant': 'stamp', 'size': size, 'rotate': rotate, 'color': color,
            'enter': 'stamp', 'at': at, 'z': z, 'dof': False}

def tag(text, x, y, at, size=34, z=7, rotate=0):
    return {'type': 'label', 'x': x, 'y': y, 'text': text, 'variant': 'tag', 'bg': CREAM, 'color': INK, 'size': size, 'rotate': rotate,
            'at': at, 'enter': 'pop', 'z': z, 'dof': False}

def plate(name, w=1130, h=2010, x=540, y=960, **kw):
    return {'type': 'plate', 'src': A + name, 'x': x, 'y': y, 'w': w, 'h': h, 'enter': 'none', 'at': 0, 'z': 1, 'dof': False, **kw}

def scribble(points, at, dur=0.4, color=TERRA, width=10):
    return {'type': 'scribble', 'x': 0, 'y': 0, 'points': points, 'at': at, 'dur': dur, 'color': color, 'width': width, 'z': 60}

def still(L):
    """Mismo documento en un corte: ya está en la mesa."""
    return {**L, 'enter': 'none', 'at': 0}

def cam(*keys):
    return {'keys': [{'t': round(t, 3), 'scale': s, 'focus': list(f)} for t, s, f in keys]}

shots = []
def shot(sid, start, keys, at=(540, 1430), push=None, pace=None, style='float'):
    def deco(fn):
        shots.append(dict(id=sid, start=round(start, 2), keys=keys, at=list(at), push=push, pace=pace, style=style, fn=fn))
        return fn
    return deco

LEAD = 0.18   # el corte cae un pelo antes de la palabra

# ---------------------------------------------------------------- documentos
QUOTE = {'type': 'note', 'title': 'LA VERSIÓN POPULAR', 'lines': ['«Unos cientos de españoles', 'conquistaron México»'], 'w': 800, 'rotate': -2, 'z': 4}

def cortes(**kw):
    return clip('cortes-grabado-1912.jpg', 540, 800, 640, rotate=1.5, age=0.6, tape=True,
                credit='«Fernand Cortès», grabado · Wikimedia Commons', **kw)
def guerreros(**kw):
    return clip('lienzo-guerreros.jpg', 540, 900, 960, rotate=-1.5, tape=True, **kw)
def jinetes(**kw):
    return clip('lienzo-jinetes.jpg', 540, 880, 900, rotate=2, pin=True, **kw)
def hueyo(**kw):
    return clip('lienzo-hueyotlipan.jpg', 540, 760, 1040, rotate=-1, tape=True, **kw)
def tepeyacac(**kw):
    return clip('lienzo-tepeyacac.jpg', 540, 900, 980, rotate=1, tape=True, **kw)
def escudo(**kw):
    return clip('lienzo-escudo.jpg', 540, 860, 940, rotate=-1.5, pin=True, **kw)
def completo(**kw):
    return clip('lienzo-completo.jpg', 360, 800, 560, rotate=-3, pin=True, credit='Lienzo de Tlaxcala · Wikimedia Commons', **kw)

# 1 ── Gancho: el retrato real + la frase popular + MITO
@shot('gancho', 0.0, ['realmente', 'españoles'], at=(540, 330))
def _(r, d):
    t = r(W('españoles'))
    L, pt = cortes()
    face = pt(0.55, 0.38)
    return dict(
        camera=cam((0, 1.55, face), (0.35, 1.3, face), (1.0, 1.27, face), (1.5, 1.0, (540, 980)), (t, 1.04, (540, 1000)), (t + 0.12, 1.09, (540, 1060)), (d, 1.1, (540, 1065))),
        hits=[{'at': max(0, t - 2.05), 'file': 'riser', 'vol': 0.8}, {'at': t, 'file': 'hit', 'vol': 0.9},
              {'at': 0.0, 'file': 'swish', 'vol': 1}, {'at': 0.26, 'file': 'drop', 'vol': 1}],
        layers=[
            {**L, 'enter': 'glide-up', 'enterFrom': 0.72, 'enterDur': 10},
            {'type': 'label', 'x': 400, 'y': 560, 'text': 'EXPEDIENTE Nº 02', 'variant': 'tag', 'size': 40, 'rotate': -3, 'at': 0, 'enter': 'none', 'z': 8, 'dof': False},
            {**QUOTE, 'x': 540, 'y': 1330, 'enter': 'glide-up', 'at': r(W('La')) - 0.1},
            stamp('MITO', 560, 1040, t + 0.25, size=180, rotate=-12, z=7),
        ],
    )

# 2 ── A su lado: guerreros tlaxcaltecas junto al jinete español
@shot('aliados-a', W('Pero') - LEAD, ['lado'], at=(540, 330), push='left', pace='fast')
def _(r, d):
    L, pt = guerreros()
    return dict(camera=cam((0, 1.0, C), (0.45, 1.0, C), (d, 1.5, pt(0.3, 0.45))), layers=[L])

@shot('aliados-b', W('miles') - LEAD, ['miles', 'tlaxcaltecas'], at=(540, 1380), style='box')
def _(r, d):
    return dict(camera=cam((0, 1.05, (330, 960)), (d, 1.12, (760, 980))),
                layers=[plate('lamina-guerreros.jpg', w=1660, h=2010)])

# 3 ── Testigo: el Lienzo de Tlaxcala a pantalla completa
@shot('pintado', W('ellos') - 0.3, ['pintado'], at=(540, 1380), push='up', style='box')
def _(r, d):
    t = r(W('pintado'))
    return dict(camera=cam((0, 1.04, (400, 820)), (d, 1.14, (660, 1080))),
                layers=[plate('lamina-lienzo.jpg', w=2035, h=2010, enter='glide-up'),
                        tag('LIENZO DE TLAXCALA · c. 1552', 600, 560, 0.45, size=34),
                        stamp('TESTIGO', 620, 1000, t + 0.3, size=96, rotate=6)])

# 4 ── Tlaxcala cercada
@shot('cercada', W('Tlaxcala') - LEAD, ['cercada', 'mexicas'], at=(540, 330), push='right', pace='slow')
def _(r, d):
    L, pt = completo()
    return dict(
        camera=cam((0, 1.0, C), (r(W('sin')) - 0.1, 1.04, (540, 980)), (r(W('sin')) + 0.35, 1.3, (600, 1200)), (d, 1.38, (600, 1220))),
        layers=[L,
                {'type': 'note', 'x': 610, 'y': 1210, 'w': 720, 'title': 'TLAXCALA, CERCADA', 'lines': ['sin sal', 'sin algodón', 'siempre en guerra'],
                 'checks': [r(W('sal')) + 0.1, r(W('algodón')) + 0.15, r(W('guerra')) + 0.1], 'enter': 'glide-up', 'at': r(W('cercada')) - 0.15, 'rotate': 2, 'z': 4}],
    )

# 5 ── Llega Cortés
@shot('llego', W('Cuando') - LEAD, ['cortés'], at=(540, 1380), push='left')
def _(r, d):
    L, pt = jinetes()
    face = pt(0.3, 0.4)
    return dict(camera=cam((0, 1.0, C), (0.4, 1.0, C), (d, 1.55, face)),
                layers=[L],
                words=[{'text': '1519', 'countFrom': 1492, 'at': 0.1, 'y': 380, 'x': 540, 'size': 150, 'style': 'playfair', 'color': '#e9c88a', 'z': 6}])

@shot('combatieron', W('primero') - LEAD, ['combatieron'], at=(540, 330))
def _(r, d):
    L, pt = jinetes()
    f = pt(0.45, 0.25)
    return dict(camera=cam((0, 1.75, f), (d, 1.9, f)),
                layers=[still(L), stamp('ENEMIGOS', f[0] + 10, f[1] + 190, r(W('combatieron')) + 0.15, size=50, rotate=-7)])

# 6 ── La oportunidad y el trato
@shot('oportunidad', W('Después') - LEAD, ['oportunidad'], at=(540, 330), push='up', pace='fast')
def _(r, d):
    L, pt = hueyo()
    return dict(camera=cam((0, 1.0, (540, 900)), (0.5, 1.0, (540, 900)), (d, 1.4, (440, 830))),
                layers=[L, tag('TLAXCALA RECIBE A CORTÉS · 1520', 440, 1040, 0.5, size=28)])

@shot('trato', W('acabar') - LEAD, ['enemigo', 'privilegios'], at=(540, 330))
def _(r, d):
    L, pt = hueyo()
    return dict(
        camera=cam((0, 1.12, (540, 960)), (d, 1.2, (540, 1010))),
        layers=[still(L),
                {'type': 'note', 'x': 540, 'y': 1270, 'w': 800, 'title': 'EL TRATO', 'lines': ['destruir a los mexicas', 'a cambio: privilegios'],
                 'checks': [r(W('enemigo')) + 0.25, r(W('privilegios')) + 0.3], 'enter': 'glide-up', 'at': 0.03, 'enterDur': 10, 'rotate': -1.5, 'z': 4}],
    )

# 7 ── Corte seco: «Pero no todos aceptaron» y los tres pueblos
TOWNS = {'type': 'note', 'x': 540, 'y': 900, 'w': 800, 'title': 'NO ACEPTARON', 'lines': ['Tepeaca', 'Zacatepec', 'Acatzingo'], 'rotate': -1.5, 'z': 4, 'tape': True}
ROWS = [845, 925, 1005]   # y aproximada de cada renglón de la nota (se afina con los cuadros de prueba)

@shot('no-todos', W('Pero', n=2) - LEAD, ['no', 'todos'], at=(540, 1380))
def _(r, d):
    return dict(camera=cam((0, 1.28, (540, 800)), (d, 1.36, (540, 810))),
                layers=[{**TOWNS, 'lines': ['', '', ''], 'enter': 'land', 'at': 0}])

@shot('pueblos', W('En', after=W('aceptaron')) - LEAD, ['tepeaca', 'zacatepec', 'acatzingo'], at=(540, 1380))
def _(r, d):
    ts = [r(W('Tepeaca')), r(W('Zacatepec')), r(W('Acatzingo'))]
    return dict(
        camera=cam((0, 1.18, (540, 900)), (d, 1.3, (540, 930))),
        layers=[{**TOWNS, 'typing': True, 'enter': 'none', 'at': 0},
                *[scribble([(170, y + 26), (360, y + 20), (560, y + 24)], t + 0.1, dur=0.3, width=8) for y, t in zip(ROWS, ts)]],
        words=[{'text': '1520', 'countFrom': 1519, 'at': 0.05, 'y': 420, 'x': 540, 'size': 150, 'style': 'playfair', 'color': '#e9c88a', 'z': 6}],
    )

@shot('fieles', W('siguieron') - LEAD, ['fieles', 'mexicas'], at=(540, 1380))
def _(r, d):
    return dict(camera=cam((0, 1.24, (540, 960)), (d, 1.3, (540, 970))),
                layers=[{**TOWNS, 'enter': 'none', 'at': 0},
                        *[{**scribble([(170, y + 26), (360, y + 20), (560, y + 24)], -1, dur=0.3, width=8)} for y in ROWS],
                        stamp('FIELES A LOS MEXICAS', 540, 1150, r(W('fieles')) + 0.1, size=44, rotate=4)])

# 8 ── Arrasados: lámina «tepeyacac» del Lienzo
@shot('arrasaron-a', W('Cortés', after=W('fieles')) - LEAD, ['aliados'], at=(540, 330), push='left', pace='fast')
def _(r, d):
    L, pt = tepeyacac()
    circle(L, pt, 0.42, 0.085, 0.16, 0.05, r(W('aliados')))
    g = pt(0.42, 0.12)
    return dict(camera=cam((0, 1.0, C), (0.35, 1.0, C), (r(W('aliados')), 1.7, g), (d, 1.78, g)), layers=[L])

@shot('arrasaron-b', W('arrasaron') - LEAD, ['arrasaron'], at=(540, 330))
def _(r, d):
    L, pt = tepeyacac()
    circle(L, pt, 0.42, 0.085, 0.16, 0.05, -2)
    f = pt(0.62, 0.62)
    t = r(W('arrasaron'))
    return dict(camera=cam((0, 1.5, f), (t + 0.2, 1.56, f), (t + 0.32, 1.66, f), (d, 1.7, f)),
                hits=[{'at': t + 0.2, 'file': 'hit', 'vol': 0.8}],
                layers=[still(L), stamp('ARRASADOS', f[0] + 10, f[1] + 150, t + 0.2, size=62, rotate=-8, color='#7a2416', z=7)])

# 9 ── La G de guerra
@shot('hierro', W('A', after=W('arrasaron')) - LEAD, ['hierro'], at=(540, 330))
def _(r, d):
    L, pt = tepeyacac()
    f = pt(0.72, 0.8)
    return dict(camera=cam((0, 2.0, f), (d, 2.2, f)), layers=[still(L)])

@shot('letra-g', W('una', after=W('hierro')) - LEAD, ['g', 'guerra'], at=(540, 330))
def _(r, d):
    L, pt = tepeyacac()
    t = r(W('G', after=W('hierro')))
    return dict(camera=cam((0, 1.1, (540, 900)), (t, 1.14, (540, 900)), (t + 0.1, 1.24, (540, 880)), (d, 1.3, (540, 880))),
                hits=[{'at': t, 'file': 'hit', 'vol': 1}],
                layers=[still(L), stamp('G', 540, 860, t, size=560, rotate=-6, color='#7a2416', z=7),
                        tag('G = «GUERRA»: MARCA DE ESCLAVO', 540, 1215, r(W('guerra')) + 0.1, size=32)])

@shot('esclavos', W('Y', after=W('guerra', after=W('hierro'))) - LEAD, ['esclavos'], at=(540, 330))
def _(r, d):
    L, pt = tepeyacac()
    return dict(camera=cam((0, 1.3, (540, 1180)), (d, 1.4, (540, 1200))),
                layers=[still(L), {**stamp('G', 540, 860, -1, size=560, rotate=-6, color='#7a2416', z=7), 'enter': 'none'},
                        {'type': 'note', 'x': 540, 'y': 1330, 'w': 780, 'lines': ['vendidos como esclavos'], 'typing': True, 'enter': 'glide-up', 'at': 0.02,
                         'enterDur': 10, 'rotate': 2, 'tape': True, 'z': 8}])

# 10 ── Cae Tenochtitlan
@shot('cayo', W('Un') - LEAD, ['tenochtitlan'], at=(540, 1380), push='up', pace='slow', style='box')
def _(r, d):
    return dict(camera=cam((0, 1.04, (640, 960)), (d, 1.22, (760, 940))),
                hits=[{'at': r(W('Caso')) - 2.05, 'file': 'riser', 'vol': 0.7}] if r(W('Caso')) - 2.05 < d else [],
                layers=[plate('lamina-tenochtitlan.jpg', w=1905, h=2010, enter='glide-up'),
                        tag('TENOCHTITLAN · MAPA DE 1524', 740, 620, r(W('Tenochtitlan', after=W('cayó'))), size=32)],
                words=[{'text': '1521', 'countFrom': 1520, 'at': 0.05, 'y': 380, 'x': 540, 'size': 150, 'style': 'playfair', 'color': '#e9c88a', 'z': 6}])

# 11 ── La recompensa
@shot('recompensa', W('La', after=W('cayó')) - LEAD, ['recompensa'], at=(540, 1400), push='right')
def _(r, d):
    L, pt = escudo()
    return dict(camera=cam((0, 1.0, C), (d, 1.08, (540, 940))), layers=[L])

@shot('tierras', W('Tlaxcala', after=W('recompensa')) - LEAD, ['tierras', 'gobierno'], at=(540, 330))
def _(r, d):
    L, pt = escudo()
    hill = pt(0.5, 0.75)
    return dict(
        camera=cam((0, 1.6, hill), (r(W('conservó')) + 0.5, 1.7, hill), (r(W('tierras')), 1.08, (540, 1010)), (d, 1.12, (540, 1030))),
        hits=[{'at': r(W('Caso')) - 2.05, 'file': 'riser', 'vol': 0.7}] if r(W('Caso')) - 2.05 >= 0 else [],
        layers=[still(L),
                {'type': 'note', 'x': 540, 'y': 1330, 'w': 780, 'title': 'TLAXCALA CONSERVÓ', 'lines': ['sus tierras', 'su gobierno'],
                 'checks': [r(W('tierras')) + 0.3, r(W('gobierno')) + 0.3], 'enter': 'glide-up', 'at': r(W('tierras')) - 0.35, 'rotate': 1.5, 'z': 4}],
    )

# 12 ── Cierre
@shot('cierre', W('Caso') - 0.3, ['cerrado'], at=(540, 330), push='up', pace='slow')
def _(r, d):
    t = r(W('Caso'))
    return dict(
        camera=cam((0, 1.0, C), (t, 1.04, C), (t + 0.1, 1.1, (540, 1080)), (d, 1.16, (540, 1090))),
        hits=[{'at': t, 'file': 'hit', 'vol': 1}],
        layers=[{'type': 'folder', 'x': 540, 'y': 980, 'w': 900, 'h': 980, 'label': 'EXPEDIENTE Nº 02', 'sub': 'Los aliados de Cortés', 'z': 2, 'enter': 'land', 'at': 0},
                stamp('CASO CERRADO', 530, 1240, t, size=76, rotate=-8)],
    )

PACE = {'fast': (8, 10), 'slow': (17, 21)}
out = []
for i, s in enumerate(shots):
    start = s['start']
    end = shots[i + 1]['start'] if i + 1 < len(shots) else END
    dur = round(end - start, 3)
    assert dur > 0.5, (s['id'], dur)
    rel = lambda t, st=start: round(t - st, 3)
    sc = {'id': s['id'], 'duration': dur, 'handheld': 1, 'bg': DARK, 'transition': 'cut', **s['fn'](rel, dur)}
    if s['push']:
        sc['transition'] = 'push-' + s['push']
        pf, ed = PACE.get(s['pace'], (13, 16))
        sc['pushFrames'] = pf
        for l in sc['layers']:
            if l.get('enter') in ('land', 'glide-up') and l.get('at', 0) == 0:
                l['enter'] = 'glide-' + s['push']
                l['enterDur'] = ed
    sc['captionWords'] = [{'word': w, 'start': rel(a), 'end': rel(b)} for w, a, b in words if start <= a < end]
    sc['captionKeywords'] = s['keys']
    sc['captionAt'] = s['at']
    sc['captionStyle'] = s['style']
    out.append(sc)

T = lambda w, **k: round(W(w, **k), 2)
video = {
    'title': 'Los aliados de Cortés: Tlaxcala (documental)',
    'fps': 30,
    'grain': 0.14,
    'sfxVolume': 1,
    'captions': {'mode': 'words', 'size': 115},
    'scenes': out,
}
if not ESTIMADO:
    video.update({
        'voiceover': 'audio/tlaxcala-aliados.mp3',
        'sfxPack': 'tlaxcala-aliados',
        'music': 'sfx/tlaxcala-aliados/music.mp3',
        'musicVolume': 1,
        # sube hacia «arrasaron», baja suave (nunca a cero) bajo la G de guerra y cierra con el sello
        'musicKeys': [
            {'t': 0, 'v': 0.8}, {'t': T('Pero', n=2), 'v': 1.0}, {'t': T('arrasaron'), 'v': 1.2},
            {'t': T('hierro'), 'v': 1.15}, {'t': round(T('hierro') + 0.5, 2), 'v': 0.72}, {'t': T('vendieron'), 'v': 0.72},
            {'t': T('Un'), 'v': 1.0}, {'t': T('Caso'), 'v': 1.2}, {'t': round(END - 0.6, 2), 'v': 1.0}, {'t': round(END - 0.05, 2), 'v': 0},
        ],
    })
json.dump(video, open(ROOT / 'videos/tlaxcala-aliados.json', 'w'), ensure_ascii=False, indent=1)
print('ok', round(sum(s['duration'] for s in out), 2), 's,', len(out), 'tomas', '(tiempos ESTIMADOS)' if ESTIMADO else '')
