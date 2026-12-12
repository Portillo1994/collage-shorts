"""Genera videos/naves-cortes.json a partir de los tiempos por palabra de la toma de voz.
Los tiempos de cada escena se escriben en segundos ABSOLUTOS de la voz y aquí se pasan a relativos."""
import json, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
words = json.load(open(ROOT / 'videos/naves-cortes.words.json'))
INK, TERRA, OCRE, CREAM = '#2A241C', '#A8452E', '#A8813A', '#f4eedf'
END = 44.0

# (id, inicio absoluto, palabras clave, función que arma la escena con rel(t))
scenes = []
def scene(sid, start, keys):
    def deco(fn):
        scenes.append((sid, start, keys, fn))
        return fn
    return deco

DESK = {'type': 'desk', 'folder': True, 'label': 'CASO Nº 1 · LAS NAVES DE CORTÉS'}

@scene('gancho', 0.0, ['nunca'])
def _(r):
    return dict(
        bg={'type': 'newsprint', 'color': '#1f1c18', 'ink': '#f0d9c4'},
        camera={'keys': [{'t': 0, 'scale': 1.22}, {'t': 0.7, 'scale': 1.0}, {'t': 3.3, 'scale': 1.07, 'y': -25}]},
        rgbAt=[r(1.46)],
        layers=[
            {'type': 'starburst', 'x': 540, 'y': 960, 'size': 1000, 'color': TERRA, 'enter': 'pop', 'z': 1, 'parallax': 0.6, 'points': 18},
            {'type': 'photo', 'cutout': True, 'art': {'kind': 'ship', 'fire': True}, 'x': 540, 'y': 1000, 'w': 860, 'h': 730, 'enter': 'slide-up', 'sway': 1.2, 'z': 2},
            {'type': 'label', 'x': 540, 'y': 640, 'text': 'EXPEDIENTE 1519', 'variant': 'stamp', 'size': 64, 'rotate': -6, 'color': '#e8643c', 'enter': 'stamp', 'at': 0.05, 'z': 5},
            {'type': 'paper', 'x': 540, 'y': 1760, 'w': 1300, 'h': 520, 'color': '#e9e0cc', 'tornSides': ['top'], 'rotate': 2, 'enter': 'slide-up', 'z': 4, 'parallax': 1.3},
        ],
        words=[{'text': 'NUNCA', 'at': r(1.46), 'y': 1440, 'size': 200, 'color': '#f2b84b', 'z': 6}],
    )

@scene('mito', 3.3, ['mito'])
def _(r):
    return dict(
        transition='tear', bg=DESK,
        camera={'keys': [{'t': 0, 'scale': 1.0}, {'t': r(6.8), 'scale': 1.1, 'y': -20}, {'t': 5.1, 'scale': 1.13, 'y': -25}]},
        layers=[
            {'type': 'photo', 'art': {'kind': 'ship', 'fire': True}, 'caption': '«quemar las naves»', 'x': 540, 'y': 1010, 'w': 720, 'h': 780, 'rotate': -3, 'enter': 'settle', 'at': 0.1, 'tape': True, 'z': 2},
            {'type': 'label', 'x': 560, 'y': 1000, 'text': 'MITO', 'variant': 'stamp', 'size': 150, 'rotate': -14, 'color': TERRA, 'enter': 'stamp', 'at': r(6.94), 'z': 5},
        ],
    )

@scene('lugar', 8.4, ['veracruz'])
def _(r):
    return dict(
        transition='whip', bg=DESK,
        camera={'keys': [{'t': 0, 'scale': 1.0}, {'t': r(9.7), 'scale': 1.0}, {'t': r(10.6), 'scale': 1.22, 'x': 40, 'y': -40}, {'t': 2.65, 'scale': 1.24, 'x': 40, 'y': -42}]},
        layers=[
            {'type': 'map', 'x': 540, 'y': 1030, 'w': 860, 'h': 880, 'rotate': 1.5, 'enter': 'settle', 'z': 2,
             'mark': {'x': 0.40, 'y': 0.56, 'label': 'Villa Rica', 'at': r(9.78)},
             'route': {'points': [[0.95, 0.15], [0.75, 0.35], [0.52, 0.52], [0.41, 0.56]], 'at': r(8.9), 'dur': 1.0}},
        ],
        words=[{'text': '1519', 'countFrom': 1492, 'at': r(8.5), 'y': 680, 'x': 540, 'size': 150, 'style': 'playfair', 'color': TERRA, 'z': 6}],
    )

@scene('movil', 11.05, ['velázquez'])
def _(r):
    return dict(
        bg=DESK,
        camera={'from': {'scale': 1.04, 'x': 15}, 'to': {'scale': 1.0, 'x': -15}},
        layers=[
            {'type': 'photo', 'art': {'kind': 'silhouette'}, 'caption': 'partidario', 'x': 320, 'y': 830, 'w': 340, 'h': 430, 'rotate': -5, 'enter': 'settle', 'at': r(11.3), 'pin': True, 'z': 2},
            {'type': 'photo', 'art': {'kind': 'silhouette'}, 'caption': 'partidario', 'x': 760, 'y': 860, 'w': 340, 'h': 430, 'rotate': 4, 'enter': 'settle', 'at': r(11.7), 'pin': True, 'z': 2},
            {'type': 'note', 'x': 540, 'y': 1320, 'w': 620, 'title': 'DESTINO', 'lines': ['regresar a Cuba'], 'typing': True, 'enter': 'settle', 'at': r(13.6), 'rotate': -2, 'z': 3},
            {'type': 'string', 'x': 0, 'y': 0, 'from': [320, 622], 'to': [540, 1216], 'at': r(14.4), 'dur': 0.6, 'z': 8},
            {'type': 'string', 'x': 0, 'y': 0, 'from': [760, 652], 'to': [540, 1216], 'at': r(14.6), 'dur': 0.6, 'z': 8},
        ],
    )

@scene('evidencia', 15.15, ['velas', 'anclas', 'herrajes'])
def _(r):
    return dict(
        bg=DESK,
        camera={'keys': [{'t': 0, 'scale': 1.0}, {'t': r(17.3), 'scale': 1.0, 'y': 60}, {'t': r(18.2), 'scale': 1.08, 'y': -90}, {'t': 4.65, 'scale': 1.1, 'y': -95}]},
        layers=[
            {'type': 'photo', 'art': {'kind': 'ship', 'stripAt': r(17.52)}, 'caption': 'nave capitana', 'x': 540, 'y': 900, 'w': 680, 'h': 500, 'rotate': 2, 'enter': 'settle', 'at': 0.05, 'tape': True, 'z': 2},
            {'type': 'note', 'x': 540, 'y': 1360, 'w': 640, 'title': 'INVENTARIO', 'lines': ['velas', 'anclas', 'herrajes'],
             'checks': [r(17.52), r(18.32), r(18.96)], 'enter': 'settle', 'at': r(16.5), 'rotate': -1.5, 'pin': True, 'z': 3},
        ],
    )

DARK = {'type': 'desk', 'tone': 'dark', 'folder': False}

@scene('encallan', 19.8, ['encallaron'])
def _(r):
    # Grabado real: «Vaisseaux de Cortez desagrées et échouez par ses ordres» (según Van Beecq).
    # Recorte en x 540, y 880, 900×741 → imagen de 832×629 desde (124, 543.5)
    return dict(
        transition='cut', bg=DARK, ambience='waves',
        camera={'keys': [
            {'t': 0, 'scale': 1.1, 'focus': [540, 960]},
            {'t': 0.4, 'scale': 1.0, 'focus': [540, 960]},
            {'t': r(20.25), 'scale': 1.0, 'focus': [540, 960]},
            {'t': r(20.85), 'scale': 2.1, 'focus': [455, 1035]},   # las naves encalladas del grabado
            {'t': r(21.45), 'scale': 2.15, 'focus': [470, 1040]},
            {'t': r(21.95), 'scale': 2.3, 'focus': [540, 1143]},   # el pie del grabado
            {'t': r(22.6), 'scale': 2.3, 'focus': [540, 1143]},
            {'t': r(23.1), 'scale': 1.0, 'focus': [540, 1000]},
            {'t': 4.15, 'scale': 1.03, 'focus': [540, 1010]},
        ]},
        layers=[
            {'type': 'clipping', 'src': 'assets/naves-cortes/beecq-naves-encalladas.jpg', 'x': 540, 'y': 880, 'w': 900, 'h': 741,
             'credit': 'Grabado según J. K. D. van Beecq · Wikimedia Commons', 'age': 0.7, 'fold': 'v',
             'circle': {'x': 0.5, 'y': 0.855, 'rx': 0.17, 'ry': 0.04, 'at': r(21.9)},
             'rotate': -1.5, 'enter': 'land', 'at': 0, 'tape': True, 'z': 2},
            {'type': 'note', 'x': 560, 'y': 1390, 'w': 640, 'title': 'TRADUCCIÓN', 'lines': ['«las naves de Cortés,', 'desaparejadas y encalladas', 'por sus órdenes»'],
             'enter': 'settle', 'at': r(22.75), 'rotate': 1.5, 'z': 3},
        ],
    )

@scene('cronica', 23.95, ['través', 'fuego'])
def _(r):
    # Portada en x 520, y 900, 620×905 → nombre de Bernal en (503, 914)
    return dict(
        transition='cut', bg=DARK,
        camera={'keys': [
            {'t': 0, 'scale': 1.1, 'focus': [540, 960]},
            {'t': 0.4, 'scale': 1.0, 'focus': [540, 960]},
            {'t': r(24.15), 'scale': 1.0, 'focus': [540, 960]},
            {'t': r(24.7), 'scale': 2.6, 'focus': [503, 914]},     # «Por el Capitán Bernal Díaz del Castillo»
            {'t': r(25.45), 'scale': 2.7, 'focus': [505, 916]},
            {'t': r(25.95), 'scale': 1.0, 'focus': [540, 1000]},
            {'t': r(27.6), 'scale': 1.04, 'focus': [540, 1010]},
            {'t': r(28.2), 'scale': 1.3, 'focus': [570, 1320]},   # cita y sello «sin fuego»
            {'t': 6.0, 'scale': 1.34, 'focus': [570, 1325]},
        ]},
        layers=[
            {'type': 'clipping', 'src': 'assets/naves-cortes/portada-1632.jpg', 'x': 520, 'y': 900, 'w': 620, 'h': 905,
             'credit': 'Madrid, 1632 · Wikimedia Commons', 'age': 0.65, 'fold': 'h',
             'circle': {'x': 0.473, 'y': 0.515, 'rx': 0.19, 'ry': 0.04, 'at': r(24.6)},
             'rotate': -2, 'enter': 'land', 'at': 0, 'tape': True, 'z': 2},
            {'type': 'clipping', 'x': 600, 'y': 1415, 'w': 660, 'h': 160, 'quote': '«dar al través»', 'underlineAt': r(26.15),
             'age': 0.5, 'rotate': 2.5, 'enter': 'settle', 'at': r(25.8), 'z': 4},
            {'type': 'label', 'x': 560, 'y': 1250, 'text': 'SIN FUEGO', 'variant': 'stamp', 'size': 66, 'rotate': 7, 'color': TERRA, 'enter': 'stamp', 'at': r(28.4), 'z': 5},
        ],
    )

@scene('llamas', 29.95, ['romántica'])
def _(r):
    return dict(
        transition='whip', bg=DESK,
        camera={'keys': [{'t': 0, 'scale': 1.0}, {'t': r(31.6), 'scale': 1.08, 'y': 10}, {'t': 4.65, 'scale': 1.1, 'y': -40}]},
        layers=[
            {'type': 'photo', 'art': {'kind': 'ship', 'fire': True}, 'caption': 'la versión popular', 'x': 540, 'y': 940, 'w': 740, 'h': 760, 'rotate': 3, 'enter': 'settle', 'at': 0.05, 'pin': True, 'z': 2},
            {'type': 'label', 'x': 540, 'y': 930, 'text': 'FALSO', 'variant': 'stamp', 'size': 150, 'rotate': -12, 'color': '#5c1a10', 'enter': 'stamp', 'at': r(31.8), 'z': 5},
            {'type': 'note', 'x': 560, 'y': 1400, 'w': 640, 'lines': ['inventada siglos después'], 'typing': True, 'enter': 'settle', 'at': r(32.7), 'rotate': 2, 'tape': True, 'z': 4},
        ],
    )

@scene('bergantines', 34.6, ['bergantines', 'tenochtitlan'])
def _(r):
    return dict(
        bg=DESK,
        camera={'keys': [{'t': 0, 'scale': 1.1, 'x': 120, 'y': 80}, {'t': r(36.0), 'scale': 1.1, 'x': 120, 'y': 80}, {'t': r(38.2), 'scale': 1.04, 'x': -60, 'y': -100}, {'t': 5.9, 'scale': 1.0, 'x': 0, 'y': -40}]},
        layers=[
            {'type': 'photo', 'art': {'kind': 'ship', 'stripped': True}, 'caption': 'naves desarmadas', 'x': 320, 'y': 800, 'w': 430, 'h': 420, 'rotate': -4, 'enter': 'settle', 'at': 0.05, 'tape': True, 'z': 2},
            {'type': 'nails', 'x': 0, 'y': 0, 'from': [320, 820], 'to': [760, 1160], 'count': 10, 'dur': 1.2, 'at': r(35.6), 'z': 9},
            {'type': 'photo', 'art': {'kind': 'brigantine'}, 'caption': 'bergantín', 'x': 760, 'y': 1170, 'w': 440, 'h': 420, 'rotate': 3, 'enter': 'settle', 'at': r(38.1), 'tape': True, 'z': 3},
            {'type': 'string', 'x': 0, 'y': 0, 'from': [380, 610], 'to': [700, 975], 'at': r(38.6), 'dur': 0.6, 'z': 8, 'sag': 80},
            {'type': 'label', 'x': 560, 'y': 1450, 'text': 'TENOCHTITLAN · 1521', 'variant': 'tag', 'bg': CREAM, 'color': INK, 'size': 40, 'at': r(39.4), 'enter': 'none', 'z': 6},
        ],
    )

@scene('cierre', 40.5, ['cerrado'])
def _(r):
    return dict(
        transition='tear',
        bg={'type': 'newsprint', 'color': '#1f1c18', 'ink': '#f0d9c4'},
        camera={'keys': [{'t': 0, 'scale': 1.22}, {'t': 0.7, 'scale': 1.0}, {'t': 3.5, 'scale': 1.05, 'y': -20}]},
        rgbAt=[r(40.75)],
        layers=[
            {'type': 'starburst', 'x': 540, 'y': 960, 'size': 1000, 'color': TERRA, 'enter': 'none', 'z': 1, 'parallax': 0.6, 'points': 18},
            {'type': 'photo', 'cutout': True, 'art': {'kind': 'ship', 'fire': True}, 'x': 540, 'y': 1000, 'w': 860, 'h': 730, 'enter': 'none', 'sway': 1.2, 'z': 2},
            {'type': 'label', 'x': 540, 'y': 980, 'text': 'MITO', 'variant': 'stamp', 'size': 170, 'rotate': -12, 'color': '#2A241C', 'enter': 'stamp', 'at': r(40.7), 'z': 5},
            {'type': 'paper', 'x': 540, 'y': 1760, 'w': 1300, 'h': 520, 'color': '#e9e0cc', 'tornSides': ['top'], 'rotate': 2, 'enter': 'none', 'z': 4, 'parallax': 1.3},
        ],
        words=[{'text': 'CASO CERRADO', 'at': r(41.1), 'y': 1440, 'size': 82, 'color': '#f2b84b', 'z': 6}],
    )

out = []
for i, (sid, start, keys, fn) in enumerate(scenes):
    end = scenes[i + 1][1] if i + 1 < len(scenes) else END
    rel = lambda t, s=start: round(t - s, 3)
    sc = {'id': sid, 'duration': round(end - start, 3), **fn(rel)}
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
    'sfxVolume': 1,
    'captions': {'mode': 'phrase', 'y': 400},
    'scenes': out,
}
json.dump(video, open(ROOT / 'videos/naves-cortes.json', 'w'), ensure_ascii=False, indent=1)
print('ok', sum(s['duration'] for s in out), 's,', len(out), 'escenas')
