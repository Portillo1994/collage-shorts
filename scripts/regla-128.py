"""Genera videos/regla-128.json: «La regla de los 128». La pista acelera de 118 a 128 BPM mientras el público
pasa de la cabeza al cuerpo: primero nadie baila, uno se anima, se contagia, el mito del corazón y el drop.

Cada escena dura un número entero de compases; si el tempo sube dentro de la escena, lo hace en línea recta
y su duración sale de integrar ese tempo. El mapa de tempo va en `tempo` y las luces lo siguen.
"""
import json, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
FPS = 30
# risografía: papel crema y dos tintas fluorescentes
PAPER, BLUE, PINK, YELLOW = '#f2ecdf', '#2756c9', '#ff4f9a', '#ffd23f'

scenes, tempo = [], []
clock = 0.0


def scene(sid, bars, bpm0, bpm1, lines, hi, *, floor=None, layers=(), bpm_label='TEMPO', camera=None, at=0.05, step=0.5):
    """Escena de `bars` compases con el tempo yendo de bpm0 a bpm1 en línea recta."""
    global clock
    dur = 4 * bars * 120 / (bpm0 + bpm1)  # beats / bpm promedio
    if not tempo or tempo[-1]['bpm'] != bpm0:
        tempo.append({'t': round(clock, 4), 'bpm': bpm0})
    tempo.append({'t': round(clock + dur, 4), 'bpm': bpm1})
    f0, f1 = round(clock * FPS), round((clock + dur) * FPS)
    ls = []
    if floor is not False:
        ls.append({'type': 'floor', 'x': 540, 'y': 960, **(floor or {})})
    ls.append({'type': 'bpm', 'x': 470, 'y': 440, 'size': 250, 'label': bpm_label})
    s = {
        'id': sid,
        'duration': round((f1 - f0) / FPS, 6),
        'bg': {'type': 'paper', 'color': PAPER},
        'transition': 'cut',
        'handheld': 0.5,
        'layers': [*ls, *layers],
        'beatLines': {'lines': lines, 'hi': hi, 'style': 'riso', 'at': at, 'step': step},
    }
    if camera:
        s['camera'] = {'keys': camera}
    scenes.append(s)
    clock += dur
    return s


# 1 · nadie baila: todos en su cabeza (garabatos)
scene('mente', 2, 118, 118, ['Tu cuerpo quiere bailar.', 'Tu MENTE no.'], ['mente'],
      floor={'mind': 1, 'kick': False})
# 2 · el DJ no empuja: espera
scene('espera', 2, 118, 118, ['El DJ no empuja.', 'ESPERA.'], ['espera.'], bpm_label='PACIENCIA',
      floor={'mind': 1})
# 3 · uno se anima (círculo amarillo)
scene('primero', 2, 118, 120, ['Solo hace falta', 'UNO.'], ['uno.'],
      floor={'mind': 1, 'firstAt': 0.7})
# 4 · se contagia, en ola desde el primero
scene('contagio', 2, 120, 120, ['120: el paso', 'al que CAMINAS'], ['caminas'],
      floor={'mind': 1, 'firstAt': -1, 'spreadAt': 0.1})
# 5 · el mito: «128 es el ritmo del corazón» (los dos pulsos juntos)
scene('corazon', 2, 120, 124, ['Dicen que 128 es', 'el ritmo del CORAZÓN'], ['corazón'], bpm_label='DICEN',
      floor=False,
      layers=[{'type': 'pulses', 'x': 540, 'y': 930, 'at': 0.1,
               'left': {'label': 'MÚSICA', 'bpm': 128, 'color': 'pink'},
               'right': {'label': 'CORAZÓN', 'bpm': 128, 'color': 'blue'}}])
# 6 · en reposo: 60 a 100 (ya no van juntos) + sello MITO
scene('mito', 2, 124, 124, ['En reposo late', 'de 60 a 100'], ['100'], bpm_label='EN REALIDAD',
      floor=False,
      layers=[{'type': 'pulses', 'x': 540, 'y': 930,
               'left': {'label': 'MÚSICA', 'bpm': 124, 'color': 'pink'},
               'right': {'label': 'CORAZÓN', 'bpm': 72, 'color': 'blue'}},
              {'type': 'label', 'x': 500, 'y': 800, 'text': 'MITO', 'variant': 'stamp', 'size': 130, 'rotate': -12, 'color': PINK, 'enter': 'stamp', 'at': 0.5, 'z': 20}])
# 7 · subida hasta 128: todos bailan
scene('subida', 2, 124, 128, ['Pero a 128…'], ['128…'], bpm_label='SUBE',
      floor={'spreadAt': -20},
      camera=[{'t': 0, 'scale': 1.0}, {'t': 3.6, 'scale': 1.04}])
# 8 · drop: todos saltan, todas las baldosas prendidas
scene('drop', 2, 128, 128, ['…ya nadie', 'PIENSA.'], ['piensa.'], bpm_label='DROP',
      floor={'spreadAt': -20, 'mood': 'drop'},
      camera=[{'t': 0, 'scale': 1.15}, {'t': 0.35, 'scale': 1.0}, {'t': 3.7, 'scale': 1.03}], at=0.0)
# 9 · pregunta para comentarios
scene('pregunta', 2, 128, 128, ['¿A cuántos BPM', 'te mueves TÚ?'], ['tú?'], bpm_label='¿Y TÚ?',
      floor={'spreadAt': -20, 'mood': 'drop'})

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
