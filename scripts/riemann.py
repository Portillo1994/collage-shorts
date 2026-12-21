"""Genera videos/riemann.json: «El caso Riemann», collage tipo Vox con animaciones `math` calculadas.
Mismo método que scripts/naves-cortes-doc.py: tiempos ABSOLUTOS de la voz (o W('palabra')), documentos con clip() y pt(u, v)."""
import json, math, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
words = json.load(open(ROOT / 'videos/riemann.words.json'))
INK, CREAM, YELLOW = '#16130f', '#F4EEDF', '#F7D038'
MUSTARD, RED, BLUE, GREY = '#E3A82B', '#D2512F', '#2B6C8C', '#A9A296'   # fondos de papel
END = 43.1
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

C = [540, 960]
def bg(color):
    return {'type': 'paper', 'color': color}
def flag(text, x, y, at, size=44, color=INK, back=YELLOW, rotate=0, enter='pop', z=8):
    return {'type': 'label', 'x': x, 'y': y, 'text': text, 'variant': 'flag', 'bg': back, 'color': color, 'size': size, 'at': at, 'enter': enter, 'rotate': rotate, 'z': z, 'dof': False}
def strip(y, h, at, color=CREAM, rotate=-2, enter='glide-left', w=1300, x=540, z=5, seed=3):
    """tira de papel rasgado que cruza la pantalla: base de las palabras grandes"""
    return {'type': 'paper', 'x': x, 'y': y, 'w': w, 'h': h, 'color': color, 'rotate': rotate, 'at': at, 'enter': enter, 'enterDur': 10, 'z': z, 'seed': seed, 'tornSides': ['top', 'bottom'], 'dof': False}
def big(text, y, at, size=140, color=INK, x=520, **kw):
    return {'text': text, 'at': at, 'y': y, 'x': x, 'size': size, 'color': color, 'rotate': -2, **kw}
def disc(color, size=900, x=540, y=860):
    return {'type': 'sun', 'x': x, 'y': y, 'size': size, 'color': color, 'enter': 'pop', 'at': 0, 'z': 1, 'parallax': 0.85, 'dof': False}
def mathart(kind, dur, **kw):
    return {'type': 'math', 'kind': kind, 'x': 540, 'y': 960, 'enter': 'none', 'at': 0, 'z': 1, 'dof': False, 'dur': dur, **kw}
def still(L):
    return {**L, 'enter': 'none', 'at': 0}
def cam(*keys):
    return {'keys': [{'t': t, 'scale': s, 'focus': list(f)} for t, s, f in keys]}

def riemann(x=530, y=960, w=980, **kw):
    """retrato recortado con borde de tijera; pt(u, v) en fracciones del recorte"""
    h = round(w / aspect('riemann-recorte.png'))
    L = {'type': 'image', 'src': A + 'riemann-recorte.png', 'x': x, 'y': y, 'w': w, 'h': h, 'enter': 'land', 'at': 0, 'z': 3, 'dof': False, **kw}
    return L, lambda u, v: [round(x - w / 2 + u * w), round(y - h / 2 + v * h)]
def pagina(name, x, y, w, rotate, **kw):
    return clip(name, x, y, w, rotate=rotate, age=0.12, edge='torn', enter='land', at=0, z=3, credit='Riemann, 1859 · Gesammelte Werke · Wikimedia Commons', **kw)
def articulo(y=960, **kw):
    return pagina('articulo-1859.jpg', 530, y, 900, -1.5, **kw)
def cita(**kw):
    return pagina('cita-1859.jpg', 540, 1000, 1000, 1, **kw)
def Q(px, py):
    """píxel de la página 139 (1280 px de ancho) → fracción del recorte cita-1859.jpg"""
    return ((px - 60) / 1170, (py - 70) / 1490)
def marca(pt, u0, u1, v, at, width=36, dur=0.35):
    """resaltador amarillo de (u0, v) a (u1, v)"""
    a, b = pt(u0, v), pt(u1, v)
    return {'type': 'scribble', 'x': 0, 'y': 0, 'points': [a, [(a[0] + b[0]) // 2, (a[1] + b[1]) // 2], b], 'at': at, 'dur': dur, 'color': '#FFDD33', 'width': width, 'marker': True, 'z': 60}
def palomita(x, y, at):
    return {'type': 'scribble', 'x': 0, 'y': 0, 'points': [[x - 34, y - 2], [x - 8, y + 28], [x + 42, y - 40]], 'at': at, 'dur': 0.25, 'color': RED, 'width': 16, 'z': 70}

def base(color, top=1330, **kw):
    """papel rasgado de abajo: tapa el corte recto del retrato"""
    return {**strip((top + 2100) // 2, 2100 - top, 0, color=color, rotate=0, z=4, seed=8), 'enter': 'none', 'tornSides': ['top'], **kw}

shots = []
def shot(sid, start, keys, color=None, at=(540, 330), push=None, pace=None):
    def deco(fn):
        shots.append(dict(id=sid, start=start, keys=keys, color=color, at=list(at), push=push, pace=pace, fn=fn))
        return fn
    return deco

# 1 ── Gancho
@shot('gancho', 0.0, ['razón', 'nadie', 'probarlo'], MUSTARD)
def _(r, d):
    t = r(W('probarlo'))
    L, pt = riemann(y=930)
    face = pt(0.53, 0.33)
    return dict(
        camera=cam((0, 1.5, face), (0.4, 1.3, face), (1.3, 1.25, face), (1.9, 1.0, C), (d, 1.03, C)),
        hits=[{'at': max(0, t - 2.05), 'file': 'riser', 'vol': 0.8}, {'at': t, 'file': 'hit', 'vol': 0.9}, {'at': 0.0, 'file': 'swish', 'vol': 1}],
        layers=[{**disc(CREAM), 'enter': 'none'}, {**L, 'enter': 'glide-up', 'enterFrom': 0.88, 'enterDur': 10}, base(RED), strip(1345, 400, t - 0.25)],
        words=[big('SIN', 1265, t, 130), big('PRUEBA', 1410, t + 0.12, 150, color=RED)])

# 2 ── Criba de primos
@shot('primos', 3.12, ['primos', 'orden'], push='up', pace='fast')
def _(r, d):
    return dict(camera=cam((0, 1.0, C), (d, 1.06, (520, 980))), layers=[mathart('primes', 2.2)])

# 3 ── 1859: resaltador sobre la fecha
@shot('articulo', 5.55, ['1859'], RED, push='left', pace='fast')
def _(r, d):
    L, pt = articulo(1010)
    f = pt(0.6, 0.17)
    return dict(camera=cam((0, 1.0, C), (0.3, 1.0, C), (0.95, 1.95, f), (d, 2.08, f)),
                layers=[L, marca(pt, 0.64, 0.835, 0.17, r(6.5), width=30)])

# 4 ── Bernhard Riemann
@shot('nombre', 7.42, ['riemann'], BLUE, at=(540, 1420))
def _(r, d):
    L, pt = riemann(y=900)
    face = pt(0.53, 0.4)
    return dict(camera=cam((0, 1.3, face), (d, 1.42, face)), layers=[{**disc(MUSTARD), 'enter': 'none'}, still(L), base(CREAM, 1290)])

# 5 ── Ondas que suman la escalera de los primos
@shot('ondas', 8.86, ['música', 'ondas', 'primos'], push='up')
def _(r, d):
    return dict(
        camera=cam((0, 1.0, C), (r(12.1), 1.0, C), (d, 1.05, (540, 975))),
        layers=[mathart('stairs', round(d, 2), sum=[round(r(11.0) / d, 3), round(r(13.6) / d, 3)])])

# 6 ── Los ceros
@shot('ceros', 14.0, ['puntos', 'ceros'])
def _(r, d):
    return dict(camera=cam((0, 1.12, (480, 960)), (d, 1.0, C)), layers=[mathart('spiral', round(d, 2), range=[0, 34])])

# 7 ── La recta crítica
@shot('recta', 16.9, ['todos', 'sola', 'línea'], push='up')
def _(r, d):
    return dict(camera=cam((0, 1.0, C), (r(18.9), 1.0, C), (d, 1.14, (540, 1000))), layers=[mathart('line', round(d, 2), range=[4, 26], zoom=25)])

# 8 ── «Muy probable»
@shot('probable', 19.68, ['muy', 'probable'], BLUE, push='right', pace='fast')
def _(r, d):
    L, pt = cita()
    f = [375, pt(*Q(600, 600))[1]]
    return dict(camera=cam((0, 1.0, C), (0.2, 1.0, C), (0.8, 1.6, f), (d, 1.72, f)),
                layers=[L, marca(pt, *[Q(x, 0)[0] for x in (1120, 1194)], Q(0, 558)[1], r(20.6), dur=0.15),
                        marca(pt, *[Q(x, 0)[0] for x in (88, 320)], Q(0, 603)[1], r(20.7)),
                        flag('MUY PROBABLE', 285, f[1] + 190, r(20.8), size=44, back=INK, color=CREAM, rotate=-2)])

# 9 ── La prueba que dejó de lado
@shot('busco', 21.8, ['prueba', 'encontró'], BLUE)
def _(r, d):
    L, pt = cita()
    y = pt(*Q(250, 650))[1]
    return dict(camera=cam((0, 1.66, (375, y)), (d, 1.78, (375, y))),
                layers=[still(L), marca(pt, Q(88, 0)[0], Q(412, 0)[0], Q(0, 647)[1], r(22.25)), flag('UNA PRUEBA RIGUROSA', 355, y + 160, r(22.35), size=38, back=INK, color=CREAM, rotate=-2)])

@shot('delado', 23.62, ['lado'], BLUE)
def _(r, d):
    L, pt = cita()
    y = pt(*Q(250, 735))[1]
    return dict(camera=cam((0, 1.66, (375, y)), (d, 1.78, (375, y))),
                layers=[still(L), marca(pt, Q(88, 0)[0], Q(322, 0)[0], Q(0, 735)[1], r(24.05)), flag('DEJADA DE LADO', 330, y + 130, r(24.2), back=INK, color=CREAM, rotate=-2)])

# 10 ── Corte seco: su muerte
@shot('murio', 25.1, ['39'], GREY)
def _(r, d):
    L, pt = riemann(y=930)
    return dict(camera=cam((0, 1.0, C), (d, 1.07, (540, 940))),
                layers=[still(L), {**strip(1370, 260, 0.05, color=INK), 'enter': 'glide-right'}],
                words=[big('1826–1866', 1370, r(W('39')) - 0.1, 104, color=CREAM)])

# 11 ── Siglo y medio
@shot('siglo', 27.2, ['siglo', 'nadie'], at=(540, 370), push='up', pace='slow')
def _(r, d):
    return dict(
        camera=cam((0, 1.0, C), (d, 1.05, C)),
        layers=[mathart('line', round(d, 2), range=[10, 255], zoom=26, instant=True)],
        words=[{'text': '2025', 'countFrom': 1859, 'countDur': 2.2, 'at': 0.1, 'y': 1385, 'x': 540, 'size': 170, 'color': YELLOW, 'z': 6}])

# 12 ── 2026
@shot('logro', 30.42, ['2026', 'logró'], MUSTARD, push='left', pace='fast')
def _(r, d):
    L, pt = articulo(960)
    t = r(W('logró'))
    return dict(
        camera=cam((0, 1.0, C), (t, 1.03, C), (d, 1.05, C)),
        hits=[{'at': t, 'file': 'hit', 'vol': 0.8}],
        layers=[L, strip(1090, 270, 0.4, color=INK, rotate=2, seed=5), {**strip(1350, 250, t - 0.25), 'enter': 'glide-right'}],
        words=[big('2026', 1090, r(30.75), 180, color=YELLOW, rotate=2), big('DEMOSTRADA', 1350, t, 94, color=RED)])

# 13 ── 17 millones de líneas
@shot('codigo', 32.88, ['inteligencia', 'artificial', '17', 'millones'])
def _(r, d):
    return dict(camera=cam((0, 1.06, C), (d, 1.0, C)), layers=[mathart('code', round(r(36.6) / 0.8, 2))])

# 14 ── Comprobada, aunque falta entenderla
@shot('verifican', 37.52, ['comprobaron'], RED, push='right', pace='fast')
def _(r, d):
    row = lambda y, at, color, seed, rot: {**strip(y, 200, at, color=color, rotate=rot, seed=seed)}
    txt = lambda s, y, at, rot: flag(s, 500, y, at, size=66, back='transparent', rotate=rot, enter='glide-left')
    return dict(
        camera=cam((0, 1.0, C), (d, 1.05, C)),
        layers=[{**row(680, 0.0, CREAM, 3, -1.5), 'enter': 'land'}, {**txt('El enunciado', 680, 0.0, -1.5), 'enter': 'land'}, palomita(840, 672, r(38.0)),
                row(920, 0.2, CREAM, 4, 1), txt('La demostración', 920, 0.2, 1), palomita(840, 925, r(38.5)),
                row(1160, 0.75, YELLOW, 6, -1), txt('Falta entenderla a fondo', 1160, 0.75, -1)])

# 15 ── Tenía razón (espejo del gancho)
@shot('razon', 39.24, ['razón'], BLUE, push='up')
def _(r, d):
    t = r(W('razón', 30))
    L, pt = riemann(y=930)
    return dict(camera=cam((0, 1.0, C), (d, 1.05, C)), hits=[{'at': t, 'file': 'hit', 'vol': 0.8}],
                layers=[{**disc(MUSTARD), 'enter': 'land'}, L, base(RED), strip(1345, 400, t - 0.45)],
                words=[big('TENÍA', 1265, t - 0.3, 130), big('RAZÓN', 1410, t, 150, color=RED)])

@shot('nunca', 40.92, ['nunca'], BLUE, at=(540, 1420))
def _(r, d):
    L, pt = riemann(y=930)
    eyes = pt(0.57, 0.27)
    return dict(camera=cam((0, 1.75, eyes), (d, 2.0, eyes)), layers=[{**disc(MUSTARD), 'enter': 'none'}, still(L)])

PACE = {'fast': (8, 10), 'slow': (17, 21)}
out = []
for i, s in enumerate(shots):
    start = s['start']
    end = shots[i + 1]['start'] if i + 1 < len(shots) else END
    dur = round(end - start, 3)
    rel = lambda t, st=start: round(t - st, 3)
    sc = {'id': s['id'], 'duration': dur, 'handheld': 1, 'bg': bg(s['color'] or '#101C24'), 'transition': 'cut', **s['fn'](rel, dur)}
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
    sc['captionStyle'] = 'box'
    out.append(sc)

video = {
    'title': 'El caso Riemann', 'fps': 30, 'grain': 0.12,
    'voiceover': 'audio/riemann.mp3', 'sfxPack': 'riemann', 'music': 'sfx/riemann/music.mp3', 'musicVolume': 1,
    'musicKeys': [{'t': 0, 'v': 0.8}, {'t': 9, 'v': 1.0}, {'t': 13.6, 'v': 1.25}, {'t': 24.6, 'v': 1.0}, {'t': 25.2, 'v': 0.7}, {'t': 27.2, 'v': 0.75},
                  {'t': 32.5, 'v': 1.1}, {'t': 36.8, 'v': 1.3}, {'t': 40.7, 'v': 1.1}, {'t': 41.1, 'v': 0.8}, {'t': 42.3, 'v': 0.9}, {'t': 43.05, 'v': 0}],
    'sfxVolume': 1, 'captions': {'mode': 'words', 'size': 100, 'font': 'sans', 'highlight': YELLOW}, 'scenes': out,
}
json.dump(video, open(ROOT / 'videos/riemann.json', 'w'), ensure_ascii=False, indent=1)
print('ok', round(sum(s['duration'] for s in out), 2), 's,', len(out), 'tomas')
