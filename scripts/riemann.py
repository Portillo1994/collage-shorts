"""Genera videos/riemann.json: «El caso Riemann», versión documental con animaciones `math` calculadas.
Mismo método que scripts/naves-cortes-doc.py: tiempos ABSOLUTOS de la voz (o W('palabra')), documentos con clip() y pt(u, v)."""
import json, math, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
words = json.load(open(ROOT / 'videos/riemann.words.json'))
INK, TERRA, CREAM, GOLD = '#2A241C', '#A8452E', '#f4eedf', '#E3A857'
END = 44.7
A = 'assets/riemann/'

def W(word, after=0.0):
    for w, a, b in words:
        if a >= after and w.lower().strip('¿?.,:«»').startswith(word.lower()):
            return a
    raise KeyError(word)

from PIL import Image
def aspect(name):
    w, h = Image.open(ROOT / 'public' / A / name).size
    return w / h

def clip(name, x, y, w, rotate=0.0, credit=None, **kw):
    pad = 34
    iw = w - 2 * pad
    ih = iw / aspect(name)
    h = ih + 2 * pad + (44 if credit else 0)
    layer = {'type': 'clipping', 'src': A + name, 'x': x, 'y': y, 'w': w, 'h': round(h), 'rotate': rotate, **({'credit': credit} if credit else {}), **kw}
    c, s = math.cos(math.radians(rotate)), math.sin(math.radians(rotate))
    def pt(u, v):
        px, py = -w / 2 + pad + u * iw, -h / 2 + pad + v * ih
        return [round(x + px * c - py * s), round(y + px * s + py * c)]
    pt.frac = lambda u, v: (round((pad + u * iw) / w, 4), round((pad + v * ih) / h, 4))
    return layer, pt

def circle(L, pt, u, v, rx, ry, at):
    fx, fy = pt.frac(u, v)
    L['circle'] = {'x': fx, 'y': fy, 'rx': rx, 'ry': ry, 'at': at}

DARK = {'type': 'desk', 'tone': 'dark', 'folder': False}
C = [540, 960]

def stamp(text, x, y, at, size=120, rotate=-10, color=TERRA, z=6):
    return {'type': 'label', 'x': x, 'y': y, 'text': text, 'variant': 'stamp', 'size': size, 'rotate': rotate, 'color': color, 'enter': 'stamp', 'at': at, 'z': z, 'dof': False}
def tag(text, x, y, at, size=38, z=7):
    return {'type': 'label', 'x': x, 'y': y, 'text': text, 'variant': 'tag', 'bg': CREAM, 'color': INK, 'size': size, 'at': at, 'enter': 'pop', 'z': z, 'dof': False}
def scribble(points, at, dur=0.4, color=TERRA, width=8):
    return {'type': 'scribble', 'x': 0, 'y': 0, 'points': points, 'at': at, 'dur': dur, 'color': color, 'width': width, 'z': 60}
def mathart(kind, dur, **kw):
    return {'type': 'math', 'kind': kind, 'x': 540, 'y': 960, 'enter': 'none', 'at': 0, 'z': 1, 'dof': False, 'dur': dur, **kw}
def still(L):
    return {**L, 'enter': 'none', 'at': 0}
def cam(*keys):
    return {'keys': [{'t': t, 'scale': s, 'focus': list(f)} for t, s, f in keys]}

def retrato(**kw):
    return clip('riemann-retrato.jpg', 530, 970, 800, rotate=1.2, age=0.6, enter='land', at=0, tape=True, z=2,
                credit='Bernhard Riemann, grabado · Wikimedia Commons', **kw)
def articulo(y=960, **kw):
    return clip('articulo-1859.jpg', 530, y, 860, rotate=-1.5, age=0.55, enter='land', at=0, tape=True, z=2,
                credit='Riemann, Gesammelte Werke · Wikimedia Commons', **kw)
def cita(**kw):
    return clip('cita-1859.jpg', 540, 1000, 1000, rotate=1, age=0.55, enter='land', at=0, tape=True, z=2,
                credit='Riemann, Gesammelte Werke · Wikimedia Commons', **kw)

shots = []
def shot(sid, start, keys, at=(540, 330), push=None, pace=None, style='float'):
    def deco(fn):
        shots.append(dict(id=sid, start=start, keys=keys, at=list(at), push=push, pace=pace, style=style, fn=fn))
        return fn
    return deco

# 1 ── Gancho: el retrato real y el sello
@shot('gancho', 0.0, ['razón', 'nadie', 'probarlo'])
def _(r, d):
    t = r(W('probarlo'))
    L, pt = retrato()
    face = pt(0.53, 0.3)
    return dict(
        camera=cam((0, 1.6, face), (0.35, 1.36, face), (1.2, 1.3, face), (1.9, 1.0, C), (t, 1.04, C), (t + 0.12, 1.09, (535, 1000)), (d, 1.1, (535, 1000))),
        hits=[{'at': max(0, t - 2.05), 'file': 'riser', 'vol': 0.8}, {'at': t, 'file': 'hit', 'vol': 0.9},
              {'at': 0.0, 'file': 'swish', 'vol': 1}, {'at': 0.26, 'file': 'drop', 'vol': 1}],
        layers=[{**L, 'enter': 'glide-up', 'enterFrom': 0.86, 'enterDur': 10},
                {**tag('CIENCIA · EXPEDIENTE Nº 01', 420, 575, 1.3, size=36, z=8), 'rotate': -3},
                stamp('SIN PRUEBA', 520, 1335, t, size=104, rotate=-8, z=7)])

# 2 ── Los primos «sin orden»: criba
@shot('primos', 3.12, ['primos', 'orden'], push='up', pace='fast')
def _(r, d):
    return dict(camera=cam((0, 1.0, C), (d, 1.06, (520, 980))), layers=[mathart('primes', 2.2)])

# 3 ── 1859: el artículo real, acercamiento a la fecha
@shot('articulo', 5.55, ['1859'], push='left', pace='fast')
def _(r, d):
    L, pt = articulo()
    circle(L, pt, 0.79, 0.17, 0.125, 0.026, r(6.55))
    f = pt(0.62, 0.17)
    return dict(camera=cam((0, 1.0, C), (0.3, 1.0, C), (0.95, 2.05, f), (d, 2.18, f)), layers=[L])

# 4 ── «Bernhard Riemann»
@shot('nombre', 7.42, ['riemann'], at=(540, 1440))
def _(r, d):
    L, pt = retrato()
    face = pt(0.53, 0.32)
    return dict(camera=cam((0, 1.5, face), (d, 1.64, face)), layers=[still(L)])

# 5 ── La música escondida: ondas que suman la escalera de los primos
@shot('ondas', 8.86, ['música', 'ondas', 'primos'], push='up')
def _(r, d):
    return dict(
        camera=cam((0, 1.0, C), (r(12.1), 1.0, C), (d, 1.05, (540, 975))),
        layers=[mathart('stairs', round(d, 2), sum=[round(r(11.0) / d, 3), round(r(13.6) / d, 3)])])

# 6 ── Los ceros: ζ(1/2 + it) vuelve al centro
@shot('ceros', 14.0, ['puntos', 'ceros'])
def _(r, d):
    return dict(camera=cam((0, 1.12, (480, 960)), (d, 1.0, C)), layers=[mathart('spiral', round(d, 2), range=[0, 34])])

# 7 ── La recta crítica
@shot('recta', 16.9, ['todos', 'sola', 'línea'], push='up')
def _(r, d):
    return dict(camera=cam((0, 1.0, C), (r(18.9), 1.0, C), (d, 1.14, (540, 1000))), layers=[mathart('line', round(d, 2), range=[4, 26], zoom=25)])

# 8 ── «Muy probable»: la frase exacta en el artículo
def Q(px, py):
    """píxel de la página 139 (1280 px de ancho) → fracción del recorte cita-1859.jpg"""
    return ((px - 60) / 1170, (py - 70) / 1490)
def subraya(pt, x0, x1, y, at):
    a, b = pt(*Q(x0, y)), pt(*Q(x1, y))
    return scribble([a, [(a[0] + b[0]) // 2, (a[1] + b[1]) // 2 + 3], b], at, dur=0.35, width=6)

@shot('probable', 19.68, ['muy', 'probable'], style='box', push='right', pace='fast')
def _(r, d):
    L, pt = cita()
    circle(L, pt, *Q(206, 603), 0.105, 0.021, r(20.75))
    f = [375, pt(*Q(600, 600))[1]]
    return dict(camera=cam((0, 1.0, C), (0.2, 1.0, C), (0.8, 1.6, f), (d, 1.72, f)),
                layers=[L, subraya(pt, 1124, 1192, 578, r(20.7)), tag('sehr wahrscheinlich = «muy probable»', 350, f[1] + 190, r(20.0), size=23)])

# 9 ── Buscó la prueba y la dejó de lado
@shot('busco', 21.8, ['prueba', 'encontró'], style='box')
def _(r, d):
    L, pt = cita()
    y = pt(*Q(250, 650))[1]
    return dict(camera=cam((0, 1.66, (375, y)), (d, 1.78, (375, y))),
                layers=[still(L), subraya(pt, 92, 410, 664, r(22.3)), tag('«una prueba rigurosa»', 330, y + 150, r(22.4), size=32)])

@shot('delado', 23.62, ['lado'], style='box')
def _(r, d):
    L, pt = cita()
    y = pt(*Q(250, 735))[1]
    return dict(camera=cam((0, 1.66, (375, y)), (d, 1.78, (375, y))),
                layers=[still(L), subraya(pt, 92, 318, 752, r(24.1)), tag('«dejada de lado»', 300, y + 110, r(24.25), size=32)])

# 10 ── Corte seco: su muerte
@shot('murio', 25.1, ['39'])
def _(r, d):
    L, pt = retrato()
    f = pt(0.52, 0.42)
    return dict(camera=cam((0, 1.22, f), (d, 1.32, f)), layers=[still(L), tag('1826 – 1866', 540, 1200, r(W('39')), size=62)])

# 11 ── Siglo y medio: los ceros siguen, los años pasan
@shot('siglo', 27.2, ['siglo', 'nadie'], at=(540, 370), push='up', pace='slow')
def _(r, d):
    return dict(
        camera=cam((0, 1.0, C), (d, 1.05, C)),
        layers=[mathart('line', round(d, 2), range=[10, 255], zoom=26, instant=True)],
        words=[{'text': '2025', 'countFrom': 1859, 'countDur': 2.2, 'at': 0.1, 'y': 1390, 'x': 540, 'size': 190, 'style': 'playfair', 'color': GOLD, 'z': 6}])

# 12 ── 2026
@shot('logro', 30.42, ['2026', 'logró'], push='left', pace='fast')
def _(r, d):
    L, pt = articulo(1090)
    t = r(W('logró'))
    return dict(
        camera=cam((0, 1.0, C), (t, 1.05, (540, 1000)), (t + 0.12, 1.1, (540, 1060)), (d, 1.12, (540, 1060))),
        hits=[{'at': t, 'file': 'hit', 'vol': 0.8}],
        layers=[L, {'type': 'note', 'x': 530, 'y': 1090, 'w': 830, 'title': '2026', 'lines': ['hipótesis de Riemann'], 'typing': True, 'enter': 'glide-up', 'at': 0.45, 'rotate': -2, 'z': 4},
                stamp('DEMOSTRADA', 530, 1320, t + 0.05, size=84, rotate=-6, z=7)])

# 13 ── 17 millones de líneas
@shot('codigo', 32.88, ['inteligencia', 'artificial', '17', 'millones'], style='box')
def _(r, d):
    return dict(camera=cam((0, 1.06, C), (d, 1.0, C)), layers=[mathart('code', round(r(36.6) / 0.8, 2))])

# 14 ── Verificación
@shot('verifican', 37.52, ['comprobaron'], push='right', pace='fast')
def _(r, d):
    return dict(
        camera=cam((0, 1.0, C), (d, 1.08, C)),
        layers=[{'type': 'note', 'x': 520, 'y': 930, 'w': 850, 'title': 'VERIFICACIÓN', 'lines': ['el enunciado', 'la demostración', 'entenderla a fondo'],
                 'checks': [r(37.95), r(38.5)], 'strike': False, 'enter': 'land', 'at': 0, 'rotate': -1.5, 'tape': True, 'z': 3},
                tag('PENDIENTE', 700, 1190, r(38.2), size=40)])

# 15 ── Tenía razón / nunca lo supo
@shot('razon', 39.24, ['razón'], push='up')
def _(r, d):
    t = r(W('razón', 30))
    L, pt = retrato()
    return dict(
        camera=cam((0, 1.0, C), (t, 1.04, C), (t + 0.12, 1.09, (535, 1000)), (d, 1.1, (535, 1000))),
        layers=[L, stamp('TENÍA RAZÓN', 520, 1335, t, size=96, rotate=-7, z=7)])

@shot('nunca', 40.92, ['nunca'], at=(540, 1440))
def _(r, d):
    L, pt = retrato()
    eyes = pt(0.57, 0.22)
    return dict(camera=cam((0, 1.95, eyes), (d, 2.15, eyes)), layers=[still(L)])

# 16 ── Cierre
@shot('cierre', 42.6, ['cerrado'], push='up', pace='fast')
def _(r, d):
    t = r(W('cerrado'))
    return dict(
        camera=cam((0, 1.0, C), (t, 1.04, C), (t + 0.1, 1.1, (540, 1060)), (d, 1.15, (540, 1070))),
        hits=[{'at': t, 'file': 'hit', 'vol': 1}],
        layers=[{'type': 'folder', 'x': 540, 'y': 1010, 'w': 900, 'h': 900, 'archive': 'ARCHIVO · CIENCIA', 'label': 'EXPEDIENTE Nº 01', 'sub': 'El caso Riemann', 'z': 2, 'enter': 'land', 'at': 0},
                stamp('CASO CERRADO', 530, 1220, t, size=76, rotate=-8)])

PACE = {'fast': (8, 10), 'slow': (17, 21)}
out = []
for i, s in enumerate(shots):
    start = s['start']
    end = shots[i + 1]['start'] if i + 1 < len(shots) else END
    dur = round(end - start, 3)
    rel = lambda t, st=start: round(t - st, 3)
    sc = {'id': s['id'], 'duration': dur, 'handheld': 1, 'bg': DARK, 'transition': 'cut', **s['fn'](rel, dur)}
    if s['push']:
        sc['transition'] = 'push-' + s['push']
        pf, ed = PACE.get(s['pace'], (13, 16))
        sc['pushFrames'] = pf
        for l in sc['layers']:
            if (l.get('enter') == 'land' or l['type'] == 'math') and l.get('at', 0) == 0:
                l['enter'] = 'glide-' + s['push']
                l['enterDur'] = ed
    sc['captionWords'] = [{'word': w, 'start': rel(a), 'end': rel(b)} for w, a, b in words if start <= a < end]
    sc['captionKeywords'] = s['keys']
    sc['captionAt'] = s['at']
    sc['captionStyle'] = s['style']
    out.append(sc)

video = {
    'title': 'El caso Riemann', 'fps': 30, 'grain': 0.12,
    'voiceover': 'audio/riemann.mp3', 'sfxPack': 'riemann', 'music': 'sfx/riemann/music.mp3', 'musicVolume': 1,
    'musicKeys': [{'t': 0, 'v': 0.8}, {'t': 9, 'v': 1.0}, {'t': 13.6, 'v': 1.25}, {'t': 24.6, 'v': 1.0}, {'t': 25.2, 'v': 0.7}, {'t': 27.2, 'v': 0.75},
                  {'t': 32.5, 'v': 1.1}, {'t': 36.8, 'v': 1.3}, {'t': 40.7, 'v': 1.1}, {'t': 41.1, 'v': 0.75}, {'t': 42.6, 'v': 0.95}, {'t': 44.65, 'v': 0}],
    'sfxVolume': 1, 'captions': {'mode': 'words', 'size': 115}, 'scenes': out,
}
json.dump(video, open(ROOT / 'videos/riemann.json', 'w'), ensure_ascii=False, indent=1)
print('ok', round(sum(s['duration'] for s in out), 2), 's,', len(out), 'tomas')
