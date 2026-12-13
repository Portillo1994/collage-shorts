"""Genera videos/naves-cortes.json a partir de los tiempos por palabra de la toma de voz.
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

QUOTE = {'type': 'note', 'title': 'LA VERSIÓN POPULAR', 'lines': ['«Cortés quemó sus naves»'], 'w': 770, 'rotate': -2, 'z': 4}

def cortes(**kw):
    """Retrato grabado real de Cortés: la cara del mito."""
    return clip('cortes-grabado-1912.jpg', 540, 860, 680, rotate=1.5, age=0.6, enter='land', at=0, tape=True, z=2,
                credit='«Fernand Cortès», grabado · Wikimedia Commons', **kw)

# 1 ── Gancho: la cara del mito y la frase popular, sello MITO en «naves»
@scene('gancho', 0.0, ['quemó', 'naves'])
def _(r):
    t = r(W('naves'))
    L, pt = cortes()
    face = pt(0.55, 0.38)
    return dict(
        bg=DARK,
        camera={'keys': [{'t': 0, 'scale': 1.55, 'focus': face}, {'t': 0.35, 'scale': 1.3, 'focus': face}, {'t': 1.0, 'scale': 1.27, 'focus': face},
                         {'t': 1.5, 'scale': 1.0, 'focus': [540, 1000]}, {'t': t, 'scale': 1.04, 'focus': [540, 1010]},
                         {'t': t + 0.12, 'scale': 1.09, 'focus': [540, 1080]}]},
        hits=[{'at': max(0, t - 2.05), 'file': 'riser', 'vol': 0.8}, {'at': t, 'file': 'hit', 'vol': 0.9},
              {'at': 0.0, 'file': 'swish', 'vol': 1}, {'at': 0.26, 'file': 'drop', 'vol': 1}],
        layers=[
            {**L, 'enter': 'glide-up', 'enterFrom': 0.72, 'enterDur': 10},
            {'type': 'label', 'x': 400, 'y': 610, 'text': 'EXPEDIENTE Nº 01', 'variant': 'tag', 'size': 40, 'rotate': -3, 'at': 0, 'enter': 'none', 'z': 8, 'dof': False},
            {**QUOTE, 'x': 540, 'y': 1360, 'enter': 'settle', 'at': 1.15},
            stamp('MITO', 560, 1060, t, size=180, rotate=-12, z=7),
        ],
    )

# 2 ── El testigo: la portada de 1632, zoom al título y etiqueta TESTIGO en «escribió»
@scene('testigo', 2.49, ['soldado', 'ahí'])
def _(r):
    L, pt = clip('portada-1632.jpg', 520, 900, 620, rotate=-2, fold='h', age=0.65, enter='land', at=0, tape=True, z=2,
                 credit='Madrid, 1632 · Wikimedia Commons')
    return dict(
        transition='cut', bg=DARK,
        camera={'keys': [
            {'t': 0, 'scale': 1.0, 'focus': C},
            {'t': r(3.0), 'scale': 1.0, 'focus': C},
            {'t': r(3.6), 'scale': 2.2, 'focus': pt(0.5, 0.445)},   # «Historia verdadera de la conquista…»
            {'t': r(4.6), 'scale': 2.3, 'focus': pt(0.5, 0.455)},
            {'t': r(5.1), 'scale': 1.15, 'focus': [540, 1080]},
            {'t': 3.82, 'scale': 1.18, 'focus': [540, 1090]},
        ]},
        layers=[
            L,
            {**stamp('TESTIGO', 520, 1250, r(W('escribió')) + 0.5, size=88, rotate=6), 'dof': False},
        ],
    )

# 3 ── El lugar: mapa de 1524, zoom al Golfo y contador 1519
@scene('lugar', 6.31, ['veracruz'])
def _(r):
    L, pt = clip('mapa-1524.jpg', 540, 960, 960, rotate=1, fold='v', age=0.5, enter='land', at=0, tape=True, z=2,
                 credit='Mapa de Núremberg, 1524 · Wikimedia Commons')
    gulf = pt(0.27, 0.6)
    return dict(
        transition='cut', bg=DARK, ambience='waves',
        camera={'keys': [
            {'t': 0, 'scale': 1.0, 'focus': C},
            {'t': r(7.4), 'scale': 1.0, 'focus': C},
            {'t': r(8.0), 'scale': 1.85, 'focus': gulf},
            {'t': 2.14, 'scale': 1.92, 'focus': gulf},
        ]},
        layers=[L, tag('GOLFO DE MÉXICO · MAPA DE 1524', gulf[0], gulf[1] + 150, r(7.7), size=30)],
        words=[{'text': '1519', 'countFrom': 1492, 'at': 0.05, 'y': 1440, 'x': 540, 'size': 150, 'style': 'playfair', 'color': '#e9c88a', 'z': 6}],
    )

# 4 ── El móvil: Diego Velázquez y el hilo rojo a Cuba
@scene('movil', 8.45, ['velázquez', 'cuba'])
def _(r):
    L, pt = clip('diego-velazquez.jpg', 380, 850, 560, rotate=-3, age=0.6, enter='land', at=0, pin=True, z=2,
                 credit='Diego Velázquez de Cuéllar · grabado de 1728')
    face = pt(0.6, 0.27)
    note_xy = [660, 1330]
    return dict(
        transition='cut', bg=DARK,
        camera={'keys': [
            {'t': 0, 'scale': 1.0, 'focus': C},
            {'t': r(10.1), 'scale': 1.0, 'focus': C},
            {'t': r(10.7), 'scale': 2.0, 'focus': face},
            {'t': r(11.35), 'scale': 2.05, 'focus': face},
            {'t': r(11.9), 'scale': 1.08, 'focus': [560, 1120]},
            {'t': 4.06, 'scale': 1.1, 'focus': [560, 1130]},
        ]},
        layers=[
            L,
            {'type': 'note', 'x': note_xy[0], 'y': note_xy[1], 'w': 590, 'title': 'DESTINO', 'lines': ['regresar a Cuba'], 'typing': True,
             'enter': 'settle', 'at': r(11.5), 'rotate': -2, 'z': 3},
            {'type': 'string', 'x': 0, 'y': 0, 'from': pt(1.0, 0.75), 'to': [note_xy[0] + 120, note_xy[1] - 70], 'at': r(12.05), 'dur': 0.4, 'z': 8},
        ],
    )

# 5 ── La evidencia: grabado de Solís (1783) «dar al través… reserva el velamen, clabazón»
@scene('evidencia', 12.51, ['velas', 'anclas', 'herrajes'])
def _(r):
    L, pt = clip('solis-1783-dar-al-traves.jpg', 540, 1000, 760, rotate=-1, age=0.6, enter='land', at=0, tape=True, z=2,
                 credit='Solís, Historia de la conquista de México (1783) · Fondo Antiguo Univ. de Sevilla · CC BY 2.0')
    circle(L, pt, 0.315, 0.976, 0.08, 0.018, r(W('herrajes')) + 0.15)   # «clabazon» en el pie
    cap = pt(0.5, 0.94)
    sail, anchor, clav = pt(0.86, 0.3), pt(0.88, 0.8), pt(0.31, 0.91)
    return dict(
        transition='cut', bg=DARK,
        camera={'keys': [
            {'t': 0, 'scale': 1.0, 'focus': C},
            {'t': r(13.0), 'scale': 1.0, 'focus': C},
            {'t': r(13.5), 'scale': 1.9, 'focus': cap},             # el pie: «Hace Cortés dar al través con su Armada…»
            {'t': r(14.5), 'scale': 1.95, 'focus': cap},
            {'t': r(14.95), 'scale': 2.0, 'focus': sail},
            {'t': r(15.45), 'scale': 2.05, 'focus': sail},
            {'t': r(15.8), 'scale': 2.0, 'focus': anchor},
            {'t': r(16.15), 'scale': 2.05, 'focus': anchor},
            {'t': r(16.45), 'scale': 2.2, 'focus': clav},
            {'t': 4.45, 'scale': 2.25, 'focus': clav},
        ]},
        layers=[
            L,
            tag('VELAS', sail[0] - 40, sail[1] + 120, r(W('velas')) + 0.05),
            tag('ANCLAS', anchor[0] - 60, anchor[1] - 110, r(W('anclas')) + 0.05),
            tag('HERRAJES = CLAVAZÓN', clav[0], clav[1] - 30, r(16.05), size=22),
        ],
    )

# 6 ── Encallan: grabado según Van Beecq
@scene('encallan', 16.96, ['encallaron', 'playa'])
def _(r):
    L, pt = clip('beecq-naves-encalladas.jpg', 540, 900, 900, rotate=-1.5, age=0.7, fold='v', enter='land', at=0, tape=True, z=2,
                 credit='Grabado según J. K. D. van Beecq · Wikimedia Commons')
    circle(L, pt, 0.5, 0.965, 0.17, 0.035, r(19.15))
    ships, foot = pt(0.4, 0.6), pt(0.5, 0.92)
    return dict(
        transition='cut', bg=DARK, ambience='waves',
        camera={'keys': [
            {'t': 0, 'scale': 1.0, 'focus': C},
            {'t': r(17.4), 'scale': 1.0, 'focus': C},
            {'t': r(18.0), 'scale': 2.1, 'focus': ships},           # las naves encalladas
            {'t': r(18.6), 'scale': 2.15, 'focus': ships},
            {'t': r(19.1), 'scale': 2.3, 'focus': foot},            # el pie del grabado
            {'t': r(19.75), 'scale': 2.3, 'focus': foot},
            {'t': r(20.25), 'scale': 1.05, 'focus': [540, 1060]},
            {'t': 3.77, 'scale': 1.07, 'focus': [540, 1070]},
        ]},
        layers=[
            L,
            {'type': 'note', 'x': 530, 'y': 1300, 'w': 800, 'title': 'TRADUCCIÓN', 'lines': ['«las naves de Cortés,', 'desaparejadas y encalladas', 'por sus órdenes»'],
             'enter': 'settle', 'at': r(19.85), 'rotate': 1.5, 'z': 3},
        ],
    )

# 7 ── La crónica: Bernal, «dar al través», silencio y SIN FUEGO
@scene('cronica', 20.73, ['bernal', 'través'])
def _(r):
    L, pt = clip('portada-1632.jpg', 520, 900, 620, rotate=-2, age=0.65, fold='h', enter='land', at=0, tape=True, z=2,
                 credit='Madrid, 1632 · Wikimedia Commons')
    circle(L, pt, 0.47, 0.53, 0.19, 0.04, r(22.2))
    name = pt(0.47, 0.53)
    return dict(
        transition='cut', bg=DARK,
        camera={'keys': [
            {'t': 0, 'scale': 1.0, 'focus': C},
            {'t': r(21.5), 'scale': 1.0, 'focus': C},
            {'t': r(22.1), 'scale': 2.5, 'focus': name},            # «Por el Capitán Bernal Díaz del Castillo»
            {'t': r(23.3), 'scale': 2.6, 'focus': name},
            {'t': r(23.85), 'scale': 1.3, 'focus': [580, 1330]},    # la cita
            {'t': 4.87, 'scale': 1.38, 'focus': [580, 1330]},
        ]},
        layers=[
            L,
            {'type': 'clipping', 'x': 600, 'y': 1415, 'w': 660, 'h': 160, 'quote': '«dar al través»', 'underlineAt': r(24.3),
             'age': 0.5, 'rotate': 2.5, 'enter': 'settle', 'at': r(23.75), 'z': 4},
        ],
    )

# 7b ── Corte seco y silencio: «De fuego, ni una palabra.»
@scene('sinfuego', 25.6, ['fuego'])
def _(r):
    L, pt = clip('portada-1632.jpg', 520, 900, 620, rotate=-2, age=0.65, fold='h', enter='none', at=0, tape=True, z=2,
                 credit='Madrid, 1632 · Wikimedia Commons')
    circle(L, pt, 0.47, 0.53, 0.19, 0.04, -2)
    name = pt(0.47, 0.6)
    return dict(
        transition='cut', bg=DARK,
        camera={'keys': [{'t': 0, 'scale': 1.75, 'focus': name}, {'t': 1.99, 'scale': 1.88, 'focus': name}]},
        layers=[
            L,
            {'type': 'clipping', 'x': 600, 'y': 1415, 'w': 660, 'h': 160, 'quote': '«dar al través»', 'underlineAt': -2,
             'age': 0.5, 'rotate': 2.5, 'enter': 'none', 'at': 0, 'z': 4},
            {**stamp('SIN FUEGO', 530, 1030, r(26.25), size=62, rotate=7), 'dof': False},
        ],
    )

# 8 ── Las llamas: vuelve la frase popular del gancho y se marca FALSO
@scene('llamas', 27.59, ['romántica', 'inventada'])
def _(r):
    L, pt = cortes()
    return dict(
        transition='cut', bg=DARK,
        camera={'keys': [{'t': 0, 'scale': 1.0, 'focus': [540, 1000]}, {'t': r(29.0), 'scale': 1.0, 'focus': [540, 1000]},
                         {'t': r(29.5), 'scale': 1.3, 'focus': [560, 1280]}, {'t': 4.54, 'scale': 1.34, 'focus': [560, 1300]}]},
        layers=[
            L,
            {**QUOTE, 'x': 540, 'y': 1230, 'enter': 'land', 'at': 0},
            stamp('FALSO', 560, 1110, r(W('romántica')) + 0.15, size=130, rotate=-10, color='#7a2416', z=7),
            {'type': 'note', 'x': 550, 'y': 1425, 'w': 770, 'lines': ['inventada siglos después'], 'typing': True,
             'enter': 'settle', 'at': r(W('inventada')) - 0.1, 'rotate': 2.5, 'tape': True, 'z': 8},
        ],
    )

# 9 ── Los bergantines: la clavazón del grabado viaja al Códice Florentino
@scene('bergantines', 32.13, ['clavos', 'bergantines', 'tenochtitlan'])
def _(r):
    S, sp = clip('solis-1783-dar-al-traves.jpg', 330, 770, 480, rotate=-4, age=0.6, enter='land', at=0, tape=True, z=2,
                 credit='Solís 1783 · F. Antiguo U. Sevilla · CC BY 2.0')
    K, kp = clip('codice-florentino-bergantines.jpg', 640, 1170, 540, rotate=3, age=0.55, enter='settle', at=r(34.9), pin=True, z=3,
                 credit='Códice Florentino, 1579 · Wikimedia Commons')
    clav, brig = sp(0.62, 0.77), kp(0.33, 0.42)
    t_riser = r(W('caso')) - 2.05
    return dict(
        transition='cut', bg=DARK,
        camera={'keys': [
            {'t': 0, 'scale': 1.15, 'focus': [380, 800]},
            {'t': r(32.9), 'scale': 1.15, 'focus': [380, 800]},
            {'t': r(33.4), 'scale': 2.0, 'focus': clav},            # jarcia y clavazón del grabado
            {'t': r(34.3), 'scale': 2.05, 'focus': clav},
            {'t': r(35.0), 'scale': 1.0, 'focus': [540, 1000]},
            {'t': r(35.8), 'scale': 1.0, 'focus': [540, 1000]},
            {'t': r(36.35), 'scale': 1.9, 'focus': brig},           # el bergantín del códice
            {'t': r(37.1), 'scale': 1.95, 'focus': brig},
            {'t': r(37.6), 'scale': 1.25, 'focus': [620, 1230]},
            {'t': 5.94, 'scale': 1.28, 'focus': [620, 1240]},
        ]},
        hits=[{'at': t_riser, 'file': 'riser', 'vol': 0.7}],
        layers=[
            S,
            {'type': 'nails', 'x': 0, 'y': 0, 'from': clav, 'to': [640, 1050], 'count': 10, 'dur': 1.0, 'at': r(34.4), 'z': 9},
            K,
            tag('TENOCHTITLAN · 1521', 640, 1450, r(W('tenochtitlan')), size=40),
        ],
    )

FOLDER1 = {'type': 'folder', 'x': 540, 'y': 980, 'w': 900, 'h': 980, 'label': 'EXPEDIENTE Nº 01', 'sub': 'Las naves de Cortés', 'z': 2}

# 10 ── Cierre: la carpeta del caso y CASO CERRADO
@scene('cierre', 38.07, ['cerrado'])
def _(r):
    t = r(W('caso'))
    return dict(
        transition='cut', bg=DARK,
        camera={'keys': [{'t': 0, 'scale': 1.0, 'focus': C}, {'t': t, 'scale': 1.04, 'focus': C}, {'t': t + 0.1, 'scale': 1.1, 'focus': [540, 1080]},
                         {'t': 2.73, 'scale': 1.16, 'focus': [540, 1090]}]},
        hits=[{'at': t, 'file': 'hit', 'vol': 1}],
        layers=[
            {**FOLDER1, 'enter': 'land', 'at': 0},
            stamp('CASO CERRADO', 530, 1240, t, size=76, rotate=-8),
        ],
    )

# Movimiento estilo Vox: mesa continua. Los papeles de la escena anterior salen empujados hacia un lado
# mientras los nuevos entran deslizándose desde el otro; las notas suben desde abajo y los recortes extra entran de lado.
PUSH = {'testigo': 'left', 'lugar': 'up', 'movil': 'right', 'evidencia': 'left', 'encallan': 'up',
        'cronica': 'right', 'llamas': 'down', 'bergantines': 'left', 'cierre': 'up'}

# Ritmo: no todas las transiciones iguales. Rápidas en los golpes de la narración, lentas al ubicar y al cerrar.
FAST = {'evidencia', 'encallan', 'bergantines'}
SLOW = {'lugar', 'cierre'}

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
        elif l.get('enter') == 'settle':
            l['enter'] = 'glide-up' if l['type'] == 'note' else 'glide-left'
        elif l.get('enter') == 'slide-up':
            l['enter'] = 'glide-up'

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
    'title': 'El mito de las naves de Cortés',
    'fps': 30,
    'grain': 0.14,
    'voiceover': 'audio/naves-cortes.mp3',
    'sfxPack': 'naves-cortes',
    'music': 'sfx/naves-cortes/music.mp3',
    'musicVolume': 1,
    # sube poco a poco; bajada suave (sin cortar) bajo «De fuego, ni una palabra»; se apaga tras «Caso cerrado».
    # Un silencio total ahí se oía como un error de edición.
    'musicKeys': [
        {'t': 0, 'v': 0.8}, {'t': 20, 'v': 1.15}, {'t': 25.4, 'v': 1.15}, {'t': 25.9, 'v': 0.72},
        {'t': 27.5, 'v': 0.72}, {'t': 28.4, 'v': 1.0}, {'t': 38.1, 'v': 1.2}, {'t': 39.2, 'v': 1.0}, {'t': 40.75, 'v': 0},
    ],
    'sfxVolume': 1,
    'captions': {'mode': 'phrase', 'y': 400},
    'scenes': out,
}
json.dump(video, open(ROOT / 'videos/naves-cortes.json', 'w'), ensure_ascii=False, indent=1)
print('ok', round(sum(s['duration'] for s in out), 2), 's,', len(out), 'escenas')
