"""Genera videos/desarma-el-drop.json: un drop de tech house que se desarma sonido por sonido y se vuelve a armar.

Cada sonido tiene su grupo de público (bombo, bajo, percu y sinte, de izquierda a derecha): al quitarlo, su grupo
se apaga; al regresar, se prende con su color. En el drop completo todo el público queda de UN solo color (UNIFY).

Cada escena dura 2 compases a 128 BPM (3.75 s = 112.5 cuadros a 30 fps). Las duraciones alternan 113/112 cuadros
para que los cortes caigan siempre en el compás; las luces se sincronizan con el reloj global de la canción (`bpm`).
La música sale de scripts/desarma-el-drop-musica.py.
"""
import json, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
FPS, BPM = 30, 128
BARS_PER_SCENE = 2
SCENE = BARS_PER_SCENE * 4 * 60 / BPM  # 3.75 s
ALL = ['kick', 'bass', 'perc', 'synth']
MUSTARD, ORANGE, CREAM, MAGENTA, RED, CYAN = '#f0b429', '#ff6a3d', '#f4eedf', '#ff4fa3', '#e5322d', '#3fd6e6'
UNIFY = CYAN  # color de todo el público cuando suenan los cuatro
PLAYER = {'title': 'DESARMA EL DROP', 'kicker': 'TECH HOUSE · LA MENOR'}

scenes = []


def scene(sid, stems, lines, hi, *, mood='live', cut=None, add=None, unify=False, wave=False, callout=None, color=MUSTARD, camera=None, build=False, rgb=None, at=0.05, step=0.5):
    k = len(scenes)
    frames = int((k + 1) * SCENE * FPS + 0.5) - int(k * SCENE * FPS + 0.5)
    dur = frames / FPS
    club = {'type': 'club', 'x': 540, 'y': 960, 'stems': stems, 'mood': mood, 'dur': round(dur, 6)}
    if callout:
        club['callout'] = callout
    if cut:
        club['cut'] = cut
    if add:
        club['add'] = add
    if unify:
        club['unify'] = UNIFY
        if wave:
            club['unifyWave'] = True
    s = {
        'id': sid,
        'duration': round(dur, 6),
        'bg': {'type': 'paper', 'color': '#120f1f'},
        'transition': 'cut',
        'handheld': 0.6,
        'layers': [club],
        'player': {**PLAYER, 'stems': stems + ([cut] if cut else []), **({'cut': {'stem': cut, 'at': 0.08}} if cut else {}), **({'add': add} if add else {}), **({'build': True} if build else {})},
        'beatLines': {'lines': lines, 'hi': hi, 'color': color, 'at': at, 'step': step},
    }
    if camera:
        s['camera'] = {'keys': camera}
    if rgb:
        s['rgbAt'] = rgb
    scenes.append(s)


# 1 · gancho: el drop completo, todo el público de un solo color; la cámara entra moviéndose desde el primer cuadro
scene('drop-completo', ALL, ['Quita UN sonido', 'y este drop se muere'], ['un', 'muere'], unify=True,
      camera=[{'t': 0, 'scale': 1.12, 'y': -30}, {'t': 0.7, 'scale': 1.0}, {'t': 3.7, 'scale': 1.03}])
# 2–5 · se desarma: cada sonido que se va apaga su parte del club y a su grupo de gente
scene('sin-sinte', ['kick', 'bass', 'perc'], ['Sin SINTE…', 'se apagan los láseres'], ['sinte'], cut='synth', color=MAGENTA,
      callout={'text': 'SINTE = LÁSERES', 'at': [700, 670], 'to': [812, 566], 'color': MAGENTA},
      camera=[{'t': 0, 'scale': 1.0}, {'t': 3.7, 'scale': 1.07, 'focus': [600, 820]}])
scene('sin-percu', ['kick', 'bass'], ['Sin PERCUSIÓN…', 'los estrobos se duermen'], ['percusión'], cut='perc', color=CREAM,
      callout={'text': 'PERCU = ESTROBOS', 'at': [420, 680], 'to': [335, 604], 'color': CREAM},
      camera=[{'t': 0, 'scale': 1.0}, {'t': 3.7, 'scale': 1.07, 'focus': [420, 820]}])
scene('sin-bajo', ['kick'], ['Sin BAJO…', 'el piso ya no tiembla'], ['bajo'], cut='bass', color=ORANGE,
      callout={'text': 'BAJO = PISO', 'at': [640, 960], 'to': [560, 1040], 'color': ORANGE},
      camera=[{'t': 0, 'scale': 1.0}, {'t': 3.7, 'scale': 1.08, 'focus': [540, 1000]}])
scene('sin-bombo', [], ['Sin BOMBO…', 'el drop se MURIÓ'], ['bombo', 'murió'], mood='dead', cut='kick', color=MUSTARD,
      callout={'text': 'BOMBO = BOCINAS', 'at': [440, 660], 'to': [190, 790], 'color': MUSTARD, 't': 0.1},
      camera=[{'t': 0, 'scale': 1.0}, {'t': 1.0, 'scale': 1.04, 'rotate': -1.2}, {'t': 3.7, 'scale': 1.05, 'rotate': -1.5}], rgb=[0.03])
# 6–9 · se vuelve a armar: cada sonido que regresa prende a su grupo con su color
scene('vuelve-bombo', ['kick'], ['Regresa el BOMBO…', 'y se prende su gente'], ['bombo'], add='kick', color=MUSTARD,
      callout={'text': 'BOMBO', 'at': [330, 1010], 'to': [150, 1150], 'color': MUSTARD, 't': 0.3},
      camera=[{'t': 0, 'scale': 1.0}, {'t': 3.7, 'scale': 1.08, 'focus': [330, 1080]}])
scene('vuelve-bajo', ['kick', 'bass'], ['Ahora el BAJO…', 'se prende otro grupo'], ['bajo'], add='bass', color=ORANGE,
      callout={'text': 'BAJO', 'at': [560, 1010], 'to': [410, 1150], 'color': ORANGE, 't': 0.3},
      camera=[{'t': 0, 'scale': 1.0}, {'t': 3.7, 'scale': 1.08, 'focus': [460, 1080]}])
scene('vuelve-percu', ['kick', 'bass', 'perc'], ['La PERCUSIÓN…', 'ya van tres grupos'], ['percusión'], add='perc', color=CREAM,
      callout={'text': 'PERCU', 'at': [520, 1010], 'to': [680, 1150], 'color': CREAM, 't': 0.3},
      camera=[{'t': 0, 'scale': 1.0}, {'t': 3.7, 'scale': 1.08, 'focus': [600, 1080]}])
scene('subida', ['kick', 'bass', 'perc'], ['Falta el SINTE…', '¿listos?'], ['sinte'], mood='build', build=True, color=MAGENTA,
      callout={'text': 'SINTE', 'at': [640, 1010], 'to': [880, 1150], 'color': MAGENTA, 't': 0.3},
      camera=[{'t': 0, 'scale': 1.0}, {'t': 3.6, 'scale': 1.15, 'focus': [540, 900]}])
# 10 · el regreso: los cuatro juntos y todo el público de UN solo color
scene('regreso', ALL, ['Cuatro sonidos,', 'UN solo color'], ['un'], mood='drop', unify=True, wave=True, color=CYAN,
      camera=[{'t': 0, 'scale': 1.2}, {'t': 0.35, 'scale': 1.0}, {'t': 3.7, 'scale': 1.03}], rgb=[0.0], at=0.0)
# 11 · pregunta para comentarios; al terminar, el video regresa al drop del inicio (loop)
scene('pregunta', ALL, ['¿Cuál quitarías', 'TÚ primero?'], ['tú'], unify=True, color=CYAN,
      camera=[{'t': 0, 'scale': 1.03}, {'t': 3.7, 'scale': 1.1, 'y': -30}])

video = {
    'title': 'Desarma el drop',
    'fps': FPS,
    'bpm': BPM,
    'music': 'audio/desarma-el-drop.wav',
    'musicVolume': 1,
    'sfx': False,
    'grain': 0.12,
    'scenes': scenes,
}
out = ROOT / 'videos/desarma-el-drop.json'
out.write_text(json.dumps(video, ensure_ascii=False, indent=2) + '\n')
print(out, round(sum(s['duration'] for s in scenes), 3), 's')

# ---------- portada (9:16; todo lo importante dentro del recorte central 3:4, y = 240–1680) ----------
cover = {
    'title': 'Desarma el drop · portada',
    'fps': FPS,
    'bpm': BPM,
    'sfx': False,
    'grain': 0.1,
    'scenes': [{
        'id': 'portada',
        'duration': 2,
        'bg': {'type': 'paper', 'color': '#120f1f'},
        'layers': [
            {'type': 'club', 'x': 540, 'y': 960, 'stems': ['kick', 'bass', 'perc'], 'mood': 'live'},  # el grupo del sinte, apagado
            {'type': 'paper', 'x': 492, 'y': 812, 'w': 920, 'h': 360, 'color': '#0b0914', 'rotate': -1.5, 'z': 50},
        ],
        'words': [
            {'text': 'DESARMA', 'at': 0, 'y': 742, 'x': 492, 'size': 124, 'color': CREAM, 'rotate': -1.5},
            {'text': 'EL DROP', 'at': 0, 'y': 884, 'x': 492, 'size': 124, 'color': MUSTARD, 'rotate': -1.5},
        ],
        'player': {**PLAYER, 'stems': ALL, 'cut': {'stem': 'synth', 'at': 0}, 'y': 650, 'chipsOnly': True},
    }],
}
(ROOT / 'videos/desarma-el-drop.portada.json').write_text(json.dumps(cover, ensure_ascii=False, indent=2) + '\n')
