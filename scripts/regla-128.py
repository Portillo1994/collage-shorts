"""Genera videos/regla-128.json: «La regla de los 128». La pista acelera de 118 a 128 BPM mientras el público
pasa de la cabeza al cuerpo: primero nadie baila, uno se anima, se contagia, el mito del corazón y el drop.

Cada escena dura un número entero de compases; si el tempo sube dentro de la escena, lo hace en línea recta
y su duración sale de integrar ese tempo. El mapa de tempo va en `tempo` y las luces lo siguen.
"""
import json, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
FPS = 30
MUSTARD, ORANGE, CREAM, MAGENTA, RED, CYAN = '#f0b429', '#ff6a3d', '#f4eedf', '#ff4fa3', '#e5322d', '#3fd6e6'
UNIFY = CYAN
PLAYER = {'title': 'LA REGLA DE LOS 128', 'kicker': 'TECH HOUSE · DEL 118 AL 128'}

scenes, tempo = [], []
clock = 0.0


def scene(sid, bars, bpm0, bpm1, stems, lines, hi, *, color=MUSTARD, club=None, layers=(), camera=None, rgb=None, at=0.05, step=0.5):
    """Escena de `bars` compases con el tempo yendo de bpm0 a bpm1 en línea recta."""
    global clock
    dur = 4 * bars * 120 / (bpm0 + bpm1)  # beats / bpm promedio
    if not tempo or tempo[-1]['bpm'] != bpm0:
        tempo.append({'t': round(clock, 4), 'bpm': bpm0})
    tempo.append({'t': round(clock + dur, 4), 'bpm': bpm1})
    f0, f1 = round(clock * FPS), round((clock + dur) * FPS)
    c = {'type': 'club', 'x': 540, 'y': 960, 'stems': stems, 'mood': 'live', 'firstAt': -1, 'spot': 0, 'moveLight': MUSTARD, **(club or {})}
    s = {
        'id': sid,
        'duration': round((f1 - f0) / FPS, 6),
        'bg': {'type': 'paper', 'color': '#120f1f'},
        'transition': 'cut',
        'handheld': 0.6,
        'layers': [c, *layers],
        'player': {**PLAYER, 'stems': stems, 'meter': {'from': 118, 'to': 128}},
        'beatLines': {'lines': lines, 'hi': hi, 'color': color, 'at': at, 'step': step},
    }
    if camera:
        s['camera'] = {'keys': camera}
    if rgb:
        s['rgbAt'] = rgb
    scenes.append(s)
    clock += dur
    return s


QUIET = 999  # el primero todavía no se anima

# 1 · nadie baila: todos en su cabeza (celular, globos de pensamiento)
scene('mente', 2, 118, 118, ['kick', 'perc'], ['Tu cuerpo quiere bailar.', 'Tu MENTE no.'], ['mente'],
      club={'mind': 1, 'firstAt': QUIET},
      camera=[{'t': 0, 'scale': 1.12, 'focus': [540, 1150]}, {'t': 0.8, 'scale': 1.04, 'focus': [540, 1080]}, {'t': 4, 'scale': 1.0}])
# 2 · el DJ no empuja: espera
scene('espera', 2, 118, 118, ['kick', 'perc'], ['El DJ no empuja.', 'ESPERA.'], ['espera.'],
      club={'mind': 1, 'firstAt': QUIET, 'callout': {'text': 'PACIENCIA', 'at': [740, 680], 'to': [575, 760], 'color': MUSTARD}},
      camera=[{'t': 0, 'scale': 1.0}, {'t': 4, 'scale': 1.1, 'focus': [540, 820]}])
# 3 · uno se anima (foco)
scene('primero', 2, 118, 120, ['kick', 'bass', 'perc'], ['Solo hace falta', 'UNO.'], ['uno.'],
      club={'mind': 1, 'firstAt': 0.7, 'spot': None},  # foco que entra con el primero
      camera=[{'t': 0, 'scale': 1.0}, {'t': 0.7, 'scale': 1.0}, {'t': 2.2, 'scale': 1.25, 'focus': [300, 1180]}, {'t': 4, 'scale': 1.28, 'focus': [300, 1180]}])
# 4 · se contagia, en ola desde el primero
scene('contagio', 2, 120, 120, ['kick', 'bass', 'perc'], ['120: el paso', 'al que CAMINAS'], ['caminas'],
      club={'mind': 1, 'spreadAt': 0.1, 'spot': 0.6},
      camera=[{'t': 0, 'scale': 1.25, 'focus': [300, 1180]}, {'t': 2.5, 'scale': 1.0}])
# 5 · el mito: «128 es el ritmo del corazón»
scene('corazon', 2, 120, 124, ['kick', 'bass', 'perc'], ['Dicen que 128 es', 'el ritmo del CORAZÓN'], ['corazón'], color=RED,
      club={'spreadAt': -20},
      layers=[{'type': 'heart', 'x': 500, 'y': 760, 'size': 230, 'bpm': 128, 'label': '128 BPM', 'at': 0.1}])
# 6 · en reposo: 60 a 100
scene('mito', 2, 124, 124, ['kick', 'bass', 'perc'], ['En reposo late', 'de 60 a 100'], ['100'], color=RED,
      club={'spreadAt': -20},
      layers=[{'type': 'heart', 'x': 500, 'y': 760, 'size': 230, 'bpm': 72, 'label': 'EN REPOSO: 60–100 LPM'},
              {'type': 'label', 'x': 560, 'y': 640, 'text': 'MITO', 'variant': 'stamp', 'size': 120, 'rotate': -12, 'color': RED, 'enter': 'stamp', 'at': 0.25, 'z': 20}],
      rgb=[0.25])
# 7 · subida hasta 128
scene('subida', 2, 124, 128, ['kick', 'bass', 'perc'], ['Pero a 128…'], ['128…'], color=MAGENTA,
      club={'spreadAt': -20, 'mood': 'build'},
      camera=[{'t': 0, 'scale': 1.0}, {'t': 3.6, 'scale': 1.15, 'focus': [540, 900]}])
# 8 · drop: todos en el cuerpo, un solo color
scene('drop', 2, 128, 128, ['kick', 'bass', 'perc', 'synth'], ['…ya nadie', 'PIENSA.'], ['piensa.'], color=CYAN,
      club={'spreadAt': -20, 'mood': 'drop', 'unify': UNIFY, 'unifyWave': True},
      camera=[{'t': 0, 'scale': 1.2}, {'t': 0.35, 'scale': 1.0}, {'t': 3.7, 'scale': 1.03}], rgb=[0.0], at=0.0)
# 9 · pregunta para comentarios
scene('pregunta', 2, 128, 128, ['kick', 'bass', 'perc', 'synth'], ['¿A cuántos BPM', 'te mueves TÚ?'], ['tú?'], color=CYAN,
      club={'spreadAt': -20, 'unify': UNIFY},
      camera=[{'t': 0, 'scale': 1.03}, {'t': 3.7, 'scale': 1.1, 'y': -30}])

# la subida cuenta como «build»: su escena dura todo lo que dura
for s in scenes:
    s['layers'][0]['dur'] = s['duration']

video = {
    'title': 'La regla de los 128',
    'fps': FPS,
    'bpm': 118,
    'tempo': tempo,
    'sfx': False,
    'grain': 0.12,
    'scenes': scenes,
}
music = ROOT / 'public/audio/regla-128.wav'
if music.exists():
    video['music'] = 'audio/regla-128.wav'
    video['musicVolume'] = 1
out = ROOT / 'videos/regla-128.json'
out.write_text(json.dumps(video, ensure_ascii=False, indent=2) + '\n')
t = 0.0
for s in scenes:
    print(f"{s['id']:10} {t:6.2f} → {t + s['duration']:6.2f}")
    t += s['duration']
