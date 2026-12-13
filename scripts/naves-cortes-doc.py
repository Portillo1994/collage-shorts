"""Versión «documental» (videos/naves-cortes-doc.json): tomas cortas, láminas a pantalla completa
y palabras dentro de la imagen. Genera el JSON a partir de los tiempos por palabra de la toma de voz.
Los tiempos se escriben en segundos ABSOLUTOS de la voz (o con W('palabra')) y aquí se pasan a relativos.
Cada documento real se coloca con clip(): devuelve la capa y una función pt(u, v) que convierte un punto
del escaneo (fracciones 0–1) a coordenadas del lienzo, para apuntar la cámara, círculos y etiquetas."""
import json, math, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
words = json.load(open(ROOT / 'videos/naves-cortes.words.json'))
INK, TERRA, OCRE, CREAM = '#2A241C', '#A8452E', '#A8813A', '#f4eedf'
END = 40.8   # termina con «Caso cerrado»: sin avance del siguiente expediente
A = 'assets/naves-cortes/'

def W(word, after=0.0):
    """Segundo absoluto en que empieza la primera palabra que empieza con `word` después de `after`."""
    for w, a, b in words:
        if a >= after and w.lower().strip('¿?.,').startswith(word.lower()):
            return a
    raise KeyError(word)

ASPECT = {
    'portada-1632.jpg': 1300 / 1869, 'beecq-naves-encalladas.jpg': 1280 / 967, 'mapa-1524.jpg': 1280 / 811,
    'diego-velazquez.jpg': 1000 / 1285, 'solis-1783-dar-al-traves.jpg': 1280 / 1714,
    'codice-florentino-bergantines.jpg': 1280 / 1379, 'cortes-grabado-1912.jpg': 1100 / 1588,
}

def clip(name, x, y, w, rotate=0.0, credit=True, **kw):
    pad = 34
    iw = w - 2 * pad
    ih = iw / ASPECT[name]
    h = ih + 2 * pad + (44 if credit else 0)
    layer = {'type': 'clipping', 'src': A + name, 'x': x, 'y': y, 'w': w, 'h': round(h), 'rotate': rotate, **kw}
    c, s = math.cos(math.radians(rotate)), math.sin(math.radians(rotate))
    def pt(u, v):
        px = -w / 2 + pad + u * iw
        py = -h / 2 + pad + v * ih
        return [round(x + px * c - py * s), round(y + px * s + py * c)]
    # punto del escaneo en fracciones del recorte completo (para el círculo de plumón)
    pt.frac = lambda u, v: (round((pad + u * iw) / w, 4), round((pad + v * ih) / h, 4))
    return layer, pt

def circle(L, pt, u, v, rx, ry, at):
    fx, fy = pt.frac(u, v)
    L['circle'] = {'x': fx, 'y': fy, 'rx': rx, 'ry': ry, 'at': at}

scenes = []
def scene(sid, start, keys):
    def deco(fn):
        scenes.append((sid, start, keys, fn))
        return fn
    return deco

DARK = {'type': 'desk', 'tone': 'dark', 'folder': False}
C = [540, 960]

def stamp(text, x, y, at, size=120, rotate=-10, color=TERRA, z=6):
    return {'type': 'label', 'x': x, 'y': y, 'text': text, 'variant': 'stamp', 'size': size, 'rotate': rotate, 'color': color, 'enter': 'stamp', 'at': at, 'z': z}

def tag(text, x, y, at, size=38, z=7):
    return {'type': 'label', 'x': x, 'y': y, 'text': text, 'variant': 'tag', 'bg': CREAM, 'color': INK, 'size': size, 'at': at, 'enter': 'pop', 'z': z, 'dof': False}

# ---------------------------------------------------------------- tomas
# Cada toma: corte seco por defecto; push='left|up|…' para entrar con papeles empujados (mesa continua).
# at=[x, y] dónde van las palabras en esa toma (dentro de la imagen, sin tapar el dato).
shots = []
def shot(sid, start, keys, at=(540, 1430), push=None, pace=None, style='float'):
    def deco(fn):
        shots.append(dict(id=sid, start=start, keys=keys, at=list(at), push=push, pace=pace, style=style, fn=fn))
        return fn
    return deco

def plate(name, w=1130, h=2010, x=540, y=960, **kw):
    return {'type': 'plate', 'src': A + name, 'x': x, 'y': y, 'w': w, 'h': h, 'enter': 'none', 'at': 0, 'z': 1, 'dof': False, **kw}

def scribble(points, at, dur=0.4, color=TERRA, width=10):
    return {'type': 'scribble', 'x': 0, 'y': 0, 'points': points, 'at': at, 'dur': dur, 'color': color, 'width': width, 'z': 60}

def still(L):
    """Mismo documento en un corte: ya está en la mesa."""
    return {**L, 'enter': 'none', 'at': 0}

QUOTE = {'type': 'note', 'title': 'LA VERSIÓN POPULAR', 'lines': ['«Cortés quemó sus naves»'], 'w': 770, 'rotate': -2, 'z': 4}

def cortes(**kw):
    return clip('cortes-grabado-1912.jpg', 540, 860, 680, rotate=1.5, age=0.6, enter='land', at=0, tape=True, z=2,
                credit='«Fernand Cortès», grabado · Wikimedia Commons', **kw)
def portada(**kw):
    return clip('portada-1632.jpg', 520, 900, 620, rotate=-2, fold='h', age=0.65, enter='land', at=0, tape=True, z=2,
                credit='Madrid, 1632 · Wikimedia Commons', **kw)
def velazquez(**kw):
    return clip('diego-velazquez.jpg', 380, 850, 560, rotate=-3, age=0.6, enter='land', at=0, pin=True, z=2,
                credit='Diego Velázquez de Cuéllar · grabado de 1728', **kw)
def solis(**kw):
    return clip('solis-1783-dar-al-traves.jpg', 540, 1000, 760, rotate=-1, age=0.6, enter='land', at=0, tape=True, z=2,
                credit='Solís, Historia de la conquista de México (1783) · Fondo Antiguo Univ. de Sevilla · CC BY 2.0', **kw)
def beecq(**kw):
    return clip('beecq-naves-encalladas.jpg', 540, 900, 900, rotate=-1.5, age=0.7, fold='v', enter='land', at=0, tape=True, z=2,
                credit='Grabado según J. K. D. van Beecq · Wikimedia Commons', **kw)

def cam(*keys):
    return {'keys': [{'t': t, 'scale': s, 'focus': list(f)} for t, s, f in keys]}

# 1 ── Gancho
@shot('gancho', 0.0, ['quemó', 'naves'], at=(540, 330))
def _(r, d):
    t = r(W('naves'))
    L, pt = cortes()
    face = pt(0.55, 0.38)
    return dict(
        camera=cam((0, 1.55, face), (0.35, 1.3, face), (1.0, 1.27, face), (1.5, 1.0, (540, 1000)), (t, 1.04, (540, 1010)), (t + 0.12, 1.09, (540, 1080)), (d, 1.1, (540, 1085))),
        hits=[{'at': max(0, t - 2.05), 'file': 'riser', 'vol': 0.8}, {'at': t, 'file': 'hit', 'vol': 0.9},
              {'at': 0.0, 'file': 'swish', 'vol': 1}, {'at': 0.26, 'file': 'drop', 'vol': 1}],
        layers=[
            {**L, 'enter': 'glide-up', 'enterFrom': 0.72, 'enterDur': 10},
            {'type': 'label', 'x': 400, 'y': 610, 'text': 'EXPEDIENTE Nº 01', 'variant': 'tag', 'size': 40, 'rotate': -3, 'at': 0, 'enter': 'none', 'z': 8, 'dof': False},
            {**QUOTE, 'x': 540, 'y': 1360, 'enter': 'glide-up', 'at': 1.15},
            scribble([(215, 1452), (450, 1446), (700, 1440), (880, 1446)], r(W('quemó')) + 0.05, dur=0.35),
            stamp('MITO', 560, 1060, t, size=180, rotate=-12, z=7),
        ],
    )

# 2 ── Testigo: portada y zoom al título
@shot('testigo-a', 2.49, ['soldado', 'ahí'], push='left')
def _(r, d):
    L, pt = portada()
    return dict(camera=cam((0, 1.0, C), (0.5, 1.0, C), (r(3.65), 2.2, pt(0.5, 0.445)), (d, 2.3, pt(0.5, 0.45))), layers=[L])

@shot('testigo-b', 4.15, ['escribió'], at=(540, 1460))
def _(r, d):
    L, pt = portada()
    f = pt(0.47, 0.56)
    return dict(camera=cam((0, 1.55, f), (d, 1.72, f)),
                layers=[still(L), {**stamp('TESTIGO', 520, 1010, r(W('escribió')) + 0.5, size=80, rotate=6), 'dof': False}])

# 3 ── Lugar: lámina del Golfo a pantalla completa
@shot('lugar', 6.31, ['veracruz'], at=(540, 330), push='up', pace='slow')
def _(r, d):
    return dict(
        ambience='waves',
        camera=cam((0, 1.04, C), (d, 1.28, (520, 900))),
        layers=[plate('lamina-golfo.jpg', enter='glide-up'), tag('GOLFO DE MÉXICO · MAPA DE 1524', 540, 1300, r(7.7), size=30)],
        words=[{'text': '1519', 'countFrom': 1492, 'at': 0.05, 'y': 1440, 'x': 540, 'size': 150, 'style': 'playfair', 'color': '#e9c88a', 'z': 6}],
    )

# 4 ── Móvil: Velázquez, su cara, Cuba
@shot('movil-a', 8.45, ['hombres'], at=(540, 1400), push='right')
def _(r, d):
    L, pt = velazquez()
    return dict(camera=cam((0, 1.0, C), (d, 1.1, (430, 900))), layers=[L])

@shot('movil-b', 10.25, ['velázquez'], at=(540, 1430))
def _(r, d):
    L, pt = velazquez()
    face = pt(0.6, 0.27)
    return dict(camera=cam((0, 1.95, face), (d, 2.15, face)), layers=[still(L)])

@shot('movil-c', 11.4, ['cuba'], at=(540, 330))
def _(r, d):
    L, pt = velazquez()
    nx, ny = 660, 1330
    return dict(
        camera=cam((0, 1.05, (560, 1100)), (d, 1.12, (560, 1130))),
        layers=[still(L),
                {'type': 'note', 'x': nx, 'y': ny, 'w': 590, 'title': 'DESTINO', 'lines': ['regresar a Cuba'], 'typing': True, 'enter': 'glide-up', 'at': 0.03, 'rotate': -2, 'z': 3},
                {'type': 'string', 'x': 0, 'y': 0, 'from': pt(1.0, 0.75), 'to': [nx + 120, ny - 70], 'at': r(12.05), 'dur': 0.4, 'z': 8}],
    )

# 5 ── Evidencia: Solís 1783 y cortes rápidos a velas, anclas y «clabazón»
@shot('evidencia', 12.51, ['cortés'], at=(540, 330), push='left', pace='fast')
def _(r, d):
    L, pt = solis()
    cap = pt(0.5, 0.94)
    return dict(camera=cam((0, 1.0, C), (r(13.0), 1.0, C), (r(13.5), 1.9, cap), (d, 1.97, cap)), layers=[L])

@shot('velas', 14.9, ['velas'], at=(540, 1350))
def _(r, d):
    return dict(camera=cam((0, 1.05, C), (d, 1.2, (560, 900))), layers=[plate('lamina-velas.jpg')])

@shot('anclas', 15.72, ['anclas'], at=(540, 420))
def _(r, d):
    return dict(camera=cam((0, 1.06, C), (d, 1.2, (580, 1000))), layers=[plate('lamina-anclas.jpg')])

@shot('clavazon', 16.38, ['herrajes'], at=(540, 560))
def _(r, d):
    L, pt = solis()
    circle(L, pt, 0.315, 0.976, 0.08, 0.018, 0.12)
    clav = pt(0.31, 0.91)
    return dict(camera=cam((0, 2.15, clav), (d, 2.28, clav)),
                layers=[still(L), tag('HERRAJES = CLAVAZÓN', clav[0], clav[1] - 30, 0.0, size=22)])

# 6 ── Encallan: lámina de Van Beecq con paneo, luego el pie del grabado y la traducción
@shot('encallan', 16.96, ['encallaron', 'playa'], at=(540, 330), push='up', pace='fast')
def _(r, d):
    return dict(ambience='waves', camera=cam((0, 1.04, (330, 960)), (d, 1.1, (820, 990))),
                layers=[plate('lamina-encalladas.jpg', w=2420, h=2010, enter='glide-up')])

@shot('pie', 18.95, ['nadie', 'huir'], at=(540, 330))
def _(r, d):
    L, pt = beecq()
    circle(L, pt, 0.5, 0.965, 0.17, 0.035, r(19.15))
    foot = pt(0.5, 0.92)
    return dict(
        ambience='waves',
        camera=cam((0, 2.2, foot), (r(19.75), 2.3, foot), (r(20.25), 1.05, (540, 1060)), (d, 1.07, (540, 1070))),
        layers=[still(L),
                {'type': 'note', 'x': 530, 'y': 1300, 'w': 800, 'title': 'TRADUCCIÓN', 'lines': ['«las naves de Cortés,', 'desaparejadas y encalladas', 'por sus órdenes»'],
                 'enter': 'glide-up', 'at': r(19.85), 'rotate': 1.5, 'z': 3}],
    )

# 7 ── Crónica: la portada, el nombre de Bernal y la cita
@shot('cronica-a', 20.73, ['soldado'], push='right')
def _(r, d):
    L, pt = portada()
    return dict(camera=cam((0, 1.0, C), (d, 1.1, (520, 930))), layers=[L])

@shot('bernal', 21.95, ['bernal'], at=(540, 1460))
def _(r, d):
    L, pt = portada()
    circle(L, pt, 0.47, 0.53, 0.19, 0.04, r(22.2))
    name = pt(0.47, 0.53)
    return dict(camera=cam((0, 2.45, name), (d, 2.62, name)), layers=[still(L)])

@shot('cita', 23.65, ['través'], at=(540, 560))
def _(r, d):
    L, pt = portada()
    circle(L, pt, 0.47, 0.53, 0.19, 0.04, -2)
    return dict(
        camera=cam((0, 1.25, (580, 1300)), (d, 1.4, (580, 1340))),
        layers=[still(L), {'type': 'clipping', 'x': 600, 'y': 1415, 'w': 660, 'h': 160, 'quote': '«dar al través»', 'underlineAt': r(24.3),
                           'age': 0.5, 'rotate': 2.5, 'enter': 'glide-left', 'enterDur': 12, 'at': 0.08, 'z': 4}],
    )

# 7b ── Corte seco: «De fuego, ni una palabra.»
@shot('sinfuego', 25.6, ['fuego'], at=(540, 330))
def _(r, d):
    L, pt = portada()
    circle(L, pt, 0.47, 0.53, 0.19, 0.04, -2)
    f = pt(0.47, 0.6)
    return dict(
        camera=cam((0, 1.75, f), (d, 1.88, f)),
        layers=[still(L),
                {'type': 'clipping', 'x': 600, 'y': 1415, 'w': 660, 'h': 160, 'quote': '«dar al través»', 'underlineAt': -2, 'age': 0.5, 'rotate': 2.5, 'enter': 'none', 'at': 0, 'z': 4},
                {**stamp('SIN FUEGO', 530, 1030, r(26.25), size=62, rotate=7), 'dof': False}],
    )

# 8 ── Llamas: la frase popular, FALSO tachado, «inventada siglos después»
@shot('llamas', 27.59, ['llamas', 'romántica'], at=(540, 330), push='down')
def _(r, d):
    L, pt = cortes()
    return dict(camera=cam((0, 1.0, (540, 1000)), (d, 1.07, (540, 1040))),
                layers=[L, {**QUOTE, 'x': 540, 'y': 1230, 'enter': 'land', 'at': 0}])

@shot('falso', 29.45, ['romántica'], at=(540, 640))
def _(r, d):
    L, pt = cortes()
    return dict(
        camera=cam((0, 1.42, (540, 1210)), (d, 1.52, (540, 1220))),
        layers=[still(L), {**QUOTE, 'x': 540, 'y': 1230, 'enter': 'none', 'at': 0},
                scribble([(190, 1290), (420, 1282), (680, 1276), (900, 1270)], r(W('romántica')) + 0.05, dur=0.3),
                stamp('FALSO', 560, 1110, r(W('romántica')) + 0.2, size=130, rotate=-10, color='#7a2416', z=7)],
    )

@shot('inventada', 30.5, ['inventada'], at=(540, 420))
def _(r, d):
    L, pt = cortes()
    return dict(
        camera=cam((0, 1.28, (560, 1290)), (d, 1.36, (560, 1310))),
        layers=[still(L), {**QUOTE, 'x': 540, 'y': 1230, 'enter': 'none', 'at': 0},
                {'type': 'scribble', 'x': 0, 'y': 0, 'points': [(190, 1290), (420, 1282), (680, 1276), (900, 1270)], 'at': -1, 'dur': 0.3, 'color': TERRA, 'width': 10, 'z': 60},
                {**stamp('FALSO', 560, 1110, -1, size=130, rotate=-10, color='#7a2416', z=7), 'enter': 'none'},
                {'type': 'note', 'x': 550, 'y': 1425, 'w': 770, 'lines': ['inventada siglos después'], 'typing': True, 'enter': 'glide-up', 'at': 0.02, 'rotate': 2.5, 'tape': True, 'z': 8}],
    )

# 9 ── Bergantines: la clavazón viaja al Códice; lámina del bergantín a pantalla completa
def solis_small():
    return clip('solis-1783-dar-al-traves.jpg', 330, 770, 480, rotate=-4, age=0.6, enter='land', at=0, tape=True, z=2,
                credit='Solís 1783 · F. Antiguo U. Sevilla · CC BY 2.0')
def codice(**kw):
    return clip('codice-florentino-bergantines.jpg', 640, 1170, 540, rotate=3, age=0.55, pin=True, z=3,
                credit='Códice Florentino, 1579 · Wikimedia Commons', **kw)

@shot('hierro', 32.13, ['hierro'], at=(540, 1360), push='left', pace='fast')
def _(r, d):
    S, sp = solis_small()
    return dict(camera=cam((0, 1.12, (380, 800)), (d, 1.2, (380, 790))), layers=[S])

@shot('clavos', 33.25, ['clavos'], at=(540, 1400))
def _(r, d):
    S, sp = solis_small()
    clav = sp(0.62, 0.77)
    return dict(camera=cam((0, 1.95, clav), (d, 2.12, clav)), layers=[still(S)])

@shot('viaje', 34.35, ['construir'], at=(540, 330))
def _(r, d):
    S, sp = solis_small()
    K, kp = codice(enter='glide-up', at=r(34.9), enterDur=12)
    return dict(camera=cam((0, 1.0, (540, 1000)), (d, 1.04, (560, 1040))),
                layers=[still(S), {'type': 'nails', 'x': 0, 'y': 0, 'from': sp(0.62, 0.77), 'to': [640, 1050], 'count': 10, 'dur': 1.0, 'at': 0.05, 'z': 9}, K])

@shot('bergantin', 35.95, ['bergantines', 'tenochtitlan'], at=(540, 330))
def _(r, d):
    return dict(
        camera=cam((0, 1.05, C), (d, 1.3, (540, 930))),
        hits=[{'at': r(W('caso')) - 2.05, 'file': 'riser', 'vol': 0.7}],
        layers=[plate('lamina-bergantin.jpg'), tag('TENOCHTITLAN · 1521', 540, 1400, r(W('tenochtitlan')), size=40)],
    )

# 10 ── Cierre
@shot('cierre', 38.07, ['cerrado'], at=(540, 330), push='up', pace='slow')
def _(r, d):
    t = r(W('caso'))
    return dict(
        camera=cam((0, 1.0, C), (t, 1.04, C), (t + 0.1, 1.1, (540, 1080)), (d, 1.16, (540, 1090))),
        hits=[{'at': t, 'file': 'hit', 'vol': 1}],
        layers=[{'type': 'folder', 'x': 540, 'y': 980, 'w': 900, 'h': 980, 'label': 'EXPEDIENTE Nº 01', 'sub': 'Las naves de Cortés', 'z': 2, 'enter': 'land', 'at': 0},
                stamp('CASO CERRADO', 530, 1240, t, size=76, rotate=-8)],
    )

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
            if l.get('enter') in ('land', 'glide-up') and l.get('at', 0) == 0:
                l['enter'] = 'glide-' + s['push']
                l['enterDur'] = ed
    sc['captionWords'] = [{'word': w, 'start': rel(a), 'end': rel(b)} for w, a, b in words if start <= a < end]
    sc['captionKeywords'] = s['keys']
    sc['captionAt'] = s['at']
    sc['captionStyle'] = s['style']
    out.append(sc)

video = {
    'title': 'El mito de las naves de Cortés (documental)',
    'fps': 30,
    'grain': 0.14,
    'voiceover': 'audio/naves-cortes.mp3',
    'sfxPack': 'naves-cortes',
    'music': 'sfx/naves-cortes/music.mp3',
    'musicVolume': 1,
    'musicKeys': [
        {'t': 0, 'v': 0.8}, {'t': 20, 'v': 1.15}, {'t': 25.4, 'v': 1.15}, {'t': 25.9, 'v': 0.72},
        {'t': 27.5, 'v': 0.72}, {'t': 28.4, 'v': 1.0}, {'t': 38.1, 'v': 1.2}, {'t': 39.2, 'v': 1.0}, {'t': 40.75, 'v': 0},
    ],
    'sfxVolume': 1,
    'captions': {'mode': 'words', 'size': 115},
    'scenes': out,
}
json.dump(video, open(ROOT / 'videos/naves-cortes-doc.json', 'w'), ensure_ascii=False, indent=1)
print('ok', round(sum(s['duration'] for s in out), 2), 's,', len(out), 'tomas')
