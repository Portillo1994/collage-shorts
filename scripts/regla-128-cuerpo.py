"""Genera videos/regla-128-cuerpo.json: «La regla de los 128 — de la cabeza a los pies».

Un solo plano: la cámara baja por una persona gigante de papel (risografía) de la cabeza a los pies mientras la
pista acelera de 118 a 128 BPM. La cámara se define por beats, así que baja más rápido cuando sube el tempo, y
da un golpe de zoom en cada bombo. Cada escena dura dos compases (8 beats).
"""
import json, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
FPS = 30
PAPER, PINK = '#f2ecdf', '#ff4f9a'

# ruta de la cámara en beats globales: x/y = punto del mundo al centro, s = zoom, punch = golpe por bombo
PATH = [
    {'b': 0, 'x': 540, 'y': 620, 's': 1.25, 'punch': 0.02},   # la cabeza, entre pensamientos
    {'b': 8, 'x': 540, 'y': 700, 's': 1.1, 'punch': 0.02},
    {'b': 14, 'x': 450, 'y': 740, 's': 1.3, 'punch': 0.025},
    {'b': 16, 'x': 245, 'y': 760, 's': 2.6, 'punch': 0.04},   # zoom al oído
    {'b': 19, 'x': 255, 'y': 760, 's': 2.8, 'punch': 0.04},
    {'b': 22.5, 'x': 540, 'y': 780, 's': 1.0, 'punch': 0.03},  # se aleja: los pensamientos salen volando
    {'b': 25, 'x': 540, 'y': 1500, 's': 0.85, 'punch': 0.03},  # bajada a hombros y brazos
    {'b': 32, 'x': 540, 'y': 1780, 's': 0.8, 'punch': 0.03},
    {'b': 34, 'x': 540, 'y': 2000, 's': 1.3, 'punch': 0.035},  # el corazón
    {'b': 47, 'x': 540, 'y': 2010, 's': 1.42, 'punch': 0.035},
    {'b': 49, 'x': 540, 'y': 2800, 's': 0.9, 'punch': 0.04},  # cadera: la bajada acelera
    {'b': 54, 'x': 540, 'y': 4100, 's': 0.85, 'punch': 0.05},
    {'b': 56, 'x': 540, 'y': 4650, 's': 1.25, 'punch': 0.09},  # drop: choca con el piso
    {'b': 57, 'x': 540, 'y': 4640, 's': 1.1, 'punch': 0.08},
    {'b': 62, 'x': 540, 'y': 4560, 's': 1.0, 'punch': 0.08},
    {'b': 66, 'x': 540, 'y': 3300, 's': 0.45, 'punch': 0.05},  # se abre: toda la pista
    {'b': 70, 'x': 540, 'y': 2450, 's': 0.3, 'punch': 0.03},
    {'b': 72, 'x': 540, 'y': 2400, 's': 0.28, 'punch': 0.03},
]

scenes, tempo = [], []
clock = 0.0


def scene(sid, bpm0, bpm1, lines, hi, *, body=None, label='TEMPO', layers=(), at=0.05, step=0.5):
    global clock
    bars = 2
    dur = 4 * bars * 120 / (bpm0 + bpm1)
    if not tempo or tempo[-1]['bpm'] != bpm0:
        tempo.append({'t': round(clock, 4), 'bpm': bpm0})
    tempo.append({'t': round(clock + dur, 4), 'bpm': bpm1})
    f0, f1 = round(clock * FPS), round((clock + dur) * FPS)
    scenes.append({
        'id': sid,
        'duration': round((f1 - f0) / FPS, 6),
        'bg': {'type': 'paper', 'color': PAPER},
        'transition': 'cut',
        'layers': [
            {'type': 'body', 'x': 540, 'y': 960, 'path': PATH, **(body or {})},
            {'type': 'bpm', 'x': 470, 'y': 430, 'size': 190, 'label': label, 'card': True},
            *layers,
        ],
        'beatLines': {'lines': lines, 'hi': hi, 'style': 'riso', 'at': at, 'step': step},
    })
    clock += dur


scene('cabeza', 118, 118, ['Tu cuerpo quiere bailar.', 'Tu MENTE no.'], ['mente'],
      body={'thoughts': True, 'move': [0, 0]})
scene('espera', 118, 118, ['El DJ no empuja.', 'ESPERA.'], ['espera.'], label='PACIENCIA',
      body={'thoughts': True, 'move': [0, 0]})
scene('oido', 118, 120, ['Hasta que el bombo', 'te ENTRA.'], ['entra.'],
      body={'thoughts': True, 'waves': True, 'blowAt': 2.0, 'move': [0, 0.45]})
scene('hombros', 120, 120, ['120: el paso', 'al que CAMINAS'], ['caminas'],
      body={'waves': True, 'move': [0.45, 0.7]})
scene('corazon', 120, 124, ['Dicen que 128 es', 'el ritmo del CORAZÓN'], ['corazón'], label='DICEN',
      body={'move': [0.7, 0.7], 'heartBpm': 128, 'heartTag': '¿128?'})
scene('mito', 124, 124, ['En reposo late', 'de 60 a 100'], ['100'], label='EN REALIDAD',
      body={'move': [0.7, 0.7], 'heartBpm': 72, 'heartTag': 'CORAZÓN 72', 'musicTag': True},
      layers=[{'type': 'label', 'x': 560, 'y': 590, 'text': 'MITO', 'variant': 'stamp', 'size': 130, 'rotate': -12, 'color': PINK, 'enter': 'stamp', 'at': 0.5, 'z': 20}])
scene('cadera', 124, 128, ['Pero a 128…'], ['128…'], label='SUBE',
      body={'move': [0.7, 1]})
scene('pies', 128, 128, ['…ya nadie', 'PIENSA.'], ['piensa.'], label='DROP',
      body={'move': [1, 1], 'drop': 1, 'crowd': True}, at=0.0)
scene('pista', 128, 128, ['¿A cuántos BPM', 'te mueves TÚ?'], ['tú?'], label='¿Y TÚ?',
      body={'move': [1, 1], 'drop': 1, 'crowd': True})

video = {'title': 'La regla de los 128 — de la cabeza a los pies', 'fps': FPS, 'bpm': 118, 'tempo': tempo, 'sfx': False, 'grain': 0.1, 'scenes': scenes}
music = ROOT / 'public/audio/regla-128.wav'
if music.exists():
    video['music'] = 'audio/regla-128.wav'
    video['musicVolume'] = 1
(ROOT / 'videos/regla-128-cuerpo.json').write_text(json.dumps(video, ensure_ascii=False, indent=2) + '\n')
t = 0.0
for s in scenes:
    print(f"{s['id']:9} {t:6.2f} → {t + s['duration']:6.2f}")
    t += s['duration']
