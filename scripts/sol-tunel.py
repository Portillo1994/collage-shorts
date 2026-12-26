#!/usr/bin/env python3
"""Arma videos/sol-tunel.json: por qué brilla el Sol si, con la física clásica, sus protones no alcanzan a juntarse (efecto túnel).

Todo es UNA capa `tunel` (src/components/Tunel.tsx) que corre sin cortes; pistas y cámara usan segundos del video y van amarradas
a las palabras de videos/sol-tunel.words.json. Uso: python3 scripts/sol-tunel.py   (el sonido: scripts/sol-tunel-audio.py)

Fuentes y supuestos
- 600 millones de toneladas de hidrógeno por segundo: NASA/GSFC, Sun-Earth Day, «Solar energy» (spdf.gsfc.nasa.gov, 2007).
- Centro a unos 15 millones de °C: Lawrence Hall of Science, «How Does the Sun Shine?».
- La física clásica no permite esa fusión y el túnel sí: apuntes de Princeton A403 (astro.princeton.edu/~gk/A403/fusion.pdf); la idea es de
  Atkinson y Houtermans, 1929 (arXiv 2209.00072).
- Espera media de un protón, unos 9 mil millones de años: Wikipedia, «Proton–proton chain» (mismo orden que el ritmo de 5e-18 por segundo de Princeton).
  Es tan larga por el túnel Y por la fuerza débil: por eso la voz dice «le toca, en promedio», no «tarda en cruzar».
- Metáforas: la pared es la repulsión eléctrica (va rotulada) y los protones no tienen cara. Tamaños y distancias, sin escala.
"""
import json, re

OUT = 'videos/sol-tunel.json'
W = json.load(open('videos/sol-tunel.words.json'))
END = 41.4
norm = lambda w: re.sub(r'\W', '', w).lower()
def say(word, n=1, d=0.0):
    """segundo en que se dice `word` por n-ésima vez"""
    hits = [a for w, a, _ in W if norm(w) == word]
    return round(hits[n - 1] + d, 3)

def frase(inicio):
    """segundo en que arranca la frase que empieza así"""
    k = [norm(x) for x in inicio.split()]
    return next(W[i][1] for i in range(len(W)) if [norm(x[0]) for x in W[i:i + len(k)]] == k)

SCENES = [  # id, cómo empieza su frase, palabras clave
    ('gancho', None, ['sol', 'cara', 'no', 'brillar']),
    ('protones', 'En su centro', ['protones', 'juntarse']),
    ('pared', 'Pero se', ['repelen', 'pared']),
    ('grados', 'Y ni', ['15', 'millones', 'grados']),
    ('cuantica', 'La salida', ['cuántica']),
    ('onda', 'A esa', ['onda']),
    ('asoma', 'Y un', ['pedacito', 'asoma']),
    ('aparece', 'Así que', ['aparece', 'allá']),
    ('tunel', 'Se llama', ['efecto', 'túnel']),
    ('espera', 'A cada', ['miles', 'millones', 'años']),
    ('tantos', 'Pero son', ['tantos', '600', 'millones']),
    ('cierre', '¿Y ahora', ['sol', 'cara']),
]

# ---- palabras que mandan
segun, brillar = say('según'), say('brillar')
centro, protones, juntarse = say('centro'), say('protones'), say('juntarse')
repelen, entre, pared = say('repelen'), say('entre'), say('pared')
quince, alcanzan, brincarla = say('15'), say('alcanzan'), say('brincarla')
salida, cuantica, tambien, onda = say('salida'), say('cuántica'), say('también'), say('onda')
pedacito, asoma, lado = say('pedacito'), say('asoma'), say('lado')
asi, aparece, alla = say('así', 2), say('aparece'), say('allá')
llama, tunel = say('llama'), say('túnel')
cada, promedio, miles, anos = say('cada'), say('promedio'), say('miles'), say('años')
tantos, seis, segundo = say('tantos'), say('600'), say('segundo')
ahora, cara2 = say('ahora'), say('cara', 2)

# ---- cámara. P = punto y escala del patio; lo demás, unidades del centro del Sol
SUN = (842, 668)
P = lambda x, y, s: ((x - SUN[0]) * 25, (y - SUN[1]) * 25, s / 25)
CERCA, PATIO = (486, 880), (545, 985)
fus = alla
CAM = [
    (0, *P(*CERCA, 1.95)), (0.7, *P(*CERCA, 1.74), 'settle'), (segun - 0.05, *P(*CERCA, 1.66), 'linear'), (segun + 0.85, *P(*PATIO, 0.98), 'pull'),
    (brillar, *P(*PATIO, 1.0), 'linear'), (4.78, *P(560, 940, 1.1), 'smooth'),
    (protones + 0.05, 0, 190, 1.02, 'smooth'), (6.5, -225, 215, 1.42, 'smooth'), (6.95, 0, 195, 1.06, 'smooth'), (7.4, 225, 215, 1.42, 'smooth'), (8.05, 0, 190, 1.06, 'smooth'), (juntarse - 0.1, 0, 190, 1.1, 'linear'), (repelen - 0.1, 0, 225, 1.3, 'in'),
    (repelen + 0.45, 0, 170, 0.92, 'settle'), (entre + 0.75, 0, 140, 0.95, 'linear'), (pared + 0.1, 0, 60, 0.86, 'smooth'), (quince - 0.1, 0, 60, 0.89, 'linear'),
    (quince + 0.35, -210, 170, 1.12, 'settle'), (alcanzan - 0.12, -230, 180, 1.2, 'linear'), (alcanzan + 0.42, 0, -560, 0.42, 'pull'), (salida - 0.1, 0, -555, 0.43, 'linear'),
    (cuantica - 0.15, -300, 235, 1.42, 'dive'), (cuantica + 0.5, -230, 200, 1.0, 'settle'), (tambien, -240, 205, 1.06, 'linear'), (onda + 0.1, -290, 200, 1.24, 'smooth'),
    (pedacito, -200, 215, 1.12, 'smooth'), (asoma - 0.35, -60, 220, 1.14, 'linear'), (asoma + 0.35, 240, 215, 1.66, 'dive'), (asi - 0.05, 250, 212, 1.76, 'linear'),
    (asi + 0.65, 10, 190, 0.94, 'pull'), (aparece - 0.08, 10, 195, 1.0, 'linear'), (fus - 0.05, 230, 240, 1.4, 'dive'), (fus + 0.4, 250, 215, 1.12, 'settle'),
    (llama + 0.55, -15, 170, 0.9, 'smooth'), (cada - 0.15, -15, 170, 0.92, 'linear'), (cada + 0.62, -1255, 170, 1.12, 'whip'), (anos + 0.35, -1262, 180, 1.22, 'linear'),
    (tantos + 0.65, 0, 230, 0.36, 'pull'), (say('fusiona') - 0.1, 0, 260, 0.32, 'linear'), (seis + 0.55, 0, 640, 0.112, 'pull'), (segundo + 0.3, 0, 640, 0.133, 'smooth'),
    (ahora + 0.6, *P(*PATIO, 0.98), 'pull'), (38.75, *P(*PATIO, 1.0), 'linear'), (cara2 + 0.1, *P(*CERCA, 1.66), 'smooth'), (END, *P(*CERCA, 1.95), 'smooth'),
]
CAM = [[round(c[0], 3), round(c[1], 1), round(c[2], 1), round(c[3], 5), *c[4:]] for c in CAM]
assert all(a[0] < b[0] for a, b in zip(CAM, CAM[1:])), [a for a, b in zip(CAM, CAM[1:]) if a[0] >= b[0]]
tr = lambda *p: [[round(q[0], 3), q[1], *q[2:3]] for q in p]
SALTO, CAE = alcanzan + 0.45, alcanzan + 0.95
tracks = {
    # patio
    'dark': tr((0, 0), (brillar + 0.02, 0), (brillar + 0.2, 1, 'out'), (4.82, 1), (5.2, 0)),
    'cat': tr((0, 0), (brillar + 0.12, 0), (brillar + 0.28, 1, 'back'), (6, 1), (7, 0)),
    'cover': tr((0, 1), (5.12, 1), (5.42, 0), (ahora - 0.35, 0), (ahora + 0.1, 1)),
    'layers': tr((0, 1), (7, 1), (7.01, 0, 'hold'), (tantos - 0.31, 0), (tantos - 0.3, 1, 'hold')),
    'lk': tr((0, 1), (7, 1), (7.01, 3, 'hold'), (tantos - 0.3, 3), (tantos + 0.75, 1, 'out')),
    'ray': tr((0, 0), (ahora - 0.05, 0), (39.2, 1, 'linear')),
    'flash': tr((0, 0), (fus - 0.02, 0), (fus + 0.03, 0.5, 'linear'), (fus + 0.4, 0, 'out')),
    'shake': tr((0, 0), (repelen + 0.05, 0), (repelen + 0.1, 0.7), (repelen + 0.5, 0), (pared, 0), (pared + 0.05, 1), (pared + 0.5, 0), (CAE - 0.01, 0), (CAE + 0.03, 0.5), (CAE + 0.35, 0),
                (fus, 0), (fus + 0.04, 0.9), (fus + 0.6, 0)),
    # centro: temperatura y cambio de mundo
    'heat': tr((0, 0), (quince - 0.1, 0), (quince + 0.8, 1), (salida, 1), (salida + 0.6, 0)),
    'q': tr((0, 0), (cuantica, 0), (cuantica + 0.75, 1, 'out'), (cada - 0.05, 1), (cada + 0.5, 0, 'in')),
    'qx': tr((0, -300)),
    'floor': tr((0, 1), (tantos - 0.25, 1), (tantos + 0.35, 0)),
    'field': tr((0, 0), (juntarse + 0.1, 0), (repelen - 0.2, 1), (repelen + 0.4, 1), (entre + 0.3, 0)),
    'wall': tr((0, 0), (entre + 0.55, 0), (pared + 0.02, 0.86, 'in'), (pared + 0.3, 1, 'back'), (tantos - 0.3, 1), (tantos + 0.4, 0.25)),
    'wallHit': tr((0, 0), (SALTO - 0.02, 0), (SALTO, 1), (SALTO + 0.3, 0)),
    'ghost': tr((0, 0), (onda, 0), (pedacito + 0.2, 1), (cada, 1), (cada + 0.4, 0)),
    'wall2': tr((0, 0), (llama, 0), (llama + 0.01, 1, 'hold'), (tantos - 0.35, 1), (tantos + 0.1, 0, 'in')),
    'jumpers': tr((0, 0), (alcanzan - 0.05, 0), (alcanzan + 0.2, 1), (salida + 0.1, 1), (salida + 0.35, 0)),
    # A: la protagonista
    'ax': tr((0, -300), (juntarse - 0.3, -300), (juntarse, -345), (repelen - 0.12, -146, 'in'), (repelen + 0.05, -138), (repelen + 0.42, -405, 'out'), (entre + 0.8, -370), (quince, -330), (alcanzan - 0.05, -355),
             (SALTO, -212, 'linear'), (CAE, -330, 'linear'), (aparece - 0.03, -330), (aparece - 0.02, 212, 'hold'), (fus - 0.12, 212), (fus, 236, 'in')),
    'ay': tr((0, 0), (repelen + 0.05, 0), (repelen + 0.22, -90, 'out'), (repelen + 0.42, 0, 'in'), (alcanzan - 0.02, 0), (SALTO, -640, 'out'), (CAE, 0, 'in'), (aparece - 0.02, 0), (aparece + 0.12, -60, 'out'), (aparece + 0.28, 0, 'in')),
    'aw': tr((0, 0), (juntarse - 0.05, 0), (juntarse, 1), (repelen - 0.15, 1), (repelen, 0)),
    'asq': tr((0, 0), (repelen - 0.1, 0), (repelen + 0.03, -0.7), (repelen + 0.3, 0.4), (repelen + 0.5, 0), (alcanzan - 0.4, 0), (alcanzan - 0.1, 1), (alcanzan + 0.08, -0.7), (SALTO - 0.02, -0.3), (SALTO + 0.05, -1), (CAE - 0.03, -0.3), (CAE + 0.04, 1.3), (CAE + 0.4, 0),
              (tambien, 0), (tambien + 0.18, 0.6), (tambien + 0.36, -0.6), (tambien + 0.54, 0.8), (onda - 0.25, -0.8), (onda + 0.1, 0.4), (aparece - 0.02, -0.9), (aparece + 0.3, 0)),
    'aOn': tr((0, 1), (aparece - 0.04, 1), (aparece - 0.02, 0.2, 'hold'), (aparece + 0.2, 1, 'back')),
    'sweat': tr((0, 0), (quince, 0), (quince + 0.4, 1), (salida, 1), (salida + 0.4, 0)),
    # B: espera del otro lado
    'bx': tr((0, 300), (juntarse - 0.3, 300), (juntarse, 345), (repelen - 0.12, 146, 'in'), (repelen + 0.05, 138), (repelen + 0.42, 405, 'out'), (pared + 0.5, 380), (asoma, 410), (fus - 0.12, 440), (fus, 418, 'in')),
    'by': tr((0, 0), (repelen + 0.05, 0), (repelen + 0.22, -90, 'out'), (repelen + 0.42, 0, 'in'), (aparece + 0.05, 0), (aparece + 0.18, -70, 'out'), (aparece + 0.3, 0, 'in')),
    'bw': tr((0, 0), (juntarse - 0.05, 0), (juntarse, 1), (repelen - 0.15, 1), (repelen, 0)),
    'bsq': tr((0, 0), (repelen - 0.1, 0), (repelen + 0.03, -0.7), (repelen + 0.3, 0.4), (repelen + 0.5, 0)),
    # la onda
    'wave': tr((0, 0), (onda - 0.42, 0), (onda + 0.08, 1), (aparece - 0.12, 1), (aparece, 0, 'in')),
    'wx': tr((0, -330), (onda + 0.2, -330), (asoma - 0.3, -235), (asi, -235), (aparece, -215)),
    'wr': tr((0, 0), (asoma - 0.45, 0), (asoma + 0.25, 1), (asi + 0.45, 1), (asi + 0.75, 0.35), (aparece - 0.45, 0.9), (aparece - 0.05, 1.6)),
    'ghosts': tr((0, 0), (llama + 0.25, 0), (tunel + 0.1, 1, 'linear'), (cada + 0.1, 1), (cada + 0.3, 0)),
    # C: espera miles de millones de años
    'cOn': tr((0, 0), (llama, 0), (llama + 0.01, 1, 'hold'), (tantos + 0.1, 1), (tantos + 0.12, 0, 'hold')),
    'beard': tr((0, 0), (promedio, 0), (anos + 0.1, 0.62, 'linear')),
    'web': tr((0, 0), (miles - 0.6, 0), (anos, 1)),
    # son tantos
    'stageK': tr((0, 1), (tantos - 0.3, 1), (tantos + 0.55, 0.42)),
    'many': tr((0, 0), (tantos - 0.3, 0), (tantos + 0.75, 1, 'linear')),
    'blaze': tr((0, 0), (seis, 0.1), (segundo, 0.8, 'linear'), (segundo + 0.18, 1.25, 'out'), (ahora, 0.6)),
}
a = [
    {'at': 0, 'face': 'happy', 'gaze': [0.9, 0], 'arms': [20, 20]}, {'at': 6.3, 'face': 'grin', 'arms': [20, 150]}, {'at': 7.0, 'face': 'happy', 'arms': [20, 30]}, {'at': juntarse - 0.35, 'face': 'grin', 'arms': [95, 95]},
    {'at': repelen - 0.1, 'face': 'wow', 'arms': [140, 140]}, {'at': repelen + 0.5, 'face': 'sad', 'arms': [15, 15]}, {'at': entre + 0.75, 'face': 'wow', 'gaze': [0.9, -0.7], 'arms': [40, 40]},
    {'at': quince, 'face': 'mad', 'gaze': [0.6, -0.9], 'arms': [35, 35]}, {'at': alcanzan - 0.02, 'arms': [165, 165]}, {'at': SALTO, 'face': 'scared', 'arms': [100, 100]}, {'at': CAE, 'face': 'sad', 'gaze': [0.5, 0.5], 'arms': [12, 12]},
    {'at': cuantica - 0.05, 'face': 'wow', 'gaze': [0, 0], 'arms': [70, 70]}, {'at': tambien, 'gaze': [0, 0.9], 'arms': [95, 95]}, {'at': aparece - 0.03, 'face': 'wow', 'gaze': [0.9, 0], 'arms': [120, 120]}, {'at': fus - 0.1, 'face': 'hug', 'arms': [30, 95]},
]
b = [
    {'at': 0, 'face': 'happy', 'gaze': [-0.9, 0], 'arms': [20, 20]}, {'at': 7.15, 'face': 'grin', 'arms': [150, 20]}, {'at': 7.75, 'face': 'happy', 'arms': [30, 20]}, {'at': juntarse - 0.35, 'face': 'grin', 'arms': [95, 95]},
    {'at': repelen - 0.1, 'face': 'wow', 'arms': [140, 140]}, {'at': repelen + 0.5, 'face': 'sad', 'arms': [15, 15]}, {'at': entre + 0.75, 'face': 'wow', 'gaze': [-0.9, -0.7], 'arms': [40, 40]}, {'at': quince + 0.4, 'face': 'sad', 'gaze': [-0.8, 0], 'arms': [15, 15]},
    {'at': asoma + 0.3, 'face': 'wow', 'gaze': [-1, 0.2], 'arms': [60, 60]}, {'at': lado, 'face': 'grin', 'arms': [90, 40]}, {'at': aparece + 0.05, 'face': 'wow', 'gaze': [-1, 0], 'arms': [150, 150]}, {'at': fus - 0.1, 'face': 'hug', 'arms': [95, 30]},
]
c = [
    {'at': 0, 'face': 'happy', 'gaze': [0.9, 0], 'arms': [20, 60]}, {'at': promedio, 'face': 'bored', 'gaze': [0.3, 0], 'arms': [12, 12]}, {'at': miles + 0.3, 'gaze': [0.8, -0.8]},
]
don = [
    {'at': -3, 'shut': True, 'face': 'happy', 'pose': 'idle', 'look': [-0.5, -0.5]}, {'at': segun + 0.35, 'shut': False, 'look': [-0.9, -0.7], 'pose': 'hips'}, {'at': say('no') + 0.1, 'face': 'neutral'}, {'at': brillar + 0.12, 'face': 'surprised', 'look': [-0.7, -0.6], 'pose': 'shrug'},
    {'at': 20, 'face': 'happy', 'look': [-0.9, -0.7], 'pose': 'hips'}, {'at': 38.9, 'pose': 'idle', 'face': 'grin'}, {'at': 39.55, 'shut': True, 'face': 'happy', 'look': [-0.5, -0.5]},
]
tags = [
    {'from': repelen + 0.2, 'to': quince - 0.05, 'x': 540, 'y': 800, 'text': 'REPULSIÓN ELÉCTRICA', 'size': 58},
    {'from': quince, 'to': alcanzan + 0.45, 'x': 540, 'y': 580, 'text': ' °C', 'size': 80, 'count': [0.75, 15000000, 1.4]},
    {'from': promedio, 'to': tantos - 0.2, 'x': 520, 'y': 1425, 'text': ' años', 'size': 64, 'count': [round(anos - promedio, 2), 9000000000, 2.4], 'sub': 'UNOS, EN PROMEDIO'},
    {'from': seis, 'to': ahora - 0.25, 'x': 540, 'y': 1425, 'text': ' t', 'size': 88, 'count': [2.4, 600000000, 1.6], 'sub': 'DE HIDRÓGENO POR SEGUNDO'},
]
tags = [{k: round(v, 3) if isinstance(v, float) else v for k, v in g.items()} for g in tags]
for acts in (a, b, c, don):
    for q in acts: q['at'] = round(q['at'], 3)

pre = 0.1
CORTES = (say('no'), frase('en miles'), say('600'), frase('de hidrógeno'))  # ideas que no se parten entre dos titulares
starts = [0.0] + [round((frase(s[1]) - pre) * 30) / 30 for s in SCENES[1:]]
base = {'type': 'tunel', 'x': 0, 'y': 0, 'enter': 'none', 'cam': CAM, 'tracks': tracks, 'fusion': [round(fus, 3), 327], 'a': a, 'b': b, 'c': c, 'don': don, 'tags': tags}
scenes = []
for i, (sid, _, keys) in enumerate(SCENES):
    t0, t1 = starts[i], starts[i + 1] if i + 1 < len(starts) else END
    words = [w for w in W if t0 - 0.001 <= w[1] < t1 - 0.001]
    scenes.append({
        'id': f'tunel-{sid}', 'duration': round(t1 - t0, 4), 'bg': {'type': 'space'}, 'transition': 'cut', 'narration': ' '.join(w[0] for w in words),
        'captionWords': [{'word': w, 'start': round(x - t0, 3), 'end': round(y - t0, 3), **({'brk': True} if x in CORTES else {})} for w, x, y in words], 'captionKeywords': keys,
        'layers': [{**base, 't0': round(t0, 4)}],
    })
assert sum(len(s['captionWords']) for s in scenes) == len(W)
# portada: el Sol abierto sobre el barrio, con el abrazo adentro
still = lambda **k: {**tracks, **{q: [[0, v]] for q, v in k.items()}}
def portada(kicker, size, lines, cam, extra, **k):
    return {'kicker': kicker, 'kickerSize': size, 'lines': lines, 'at': 1.0, 'scene': {'id': 'tunel-portada', 'duration': 3, 'bg': {'type': 'space'}, 'layers': [
        {**base, 't0': 0, 'tags': [], 'cam': [[0, *cam]], 'fusion': [99, 0], **extra, 'tracks': still(**{'cover': 0, **k})}]}}
LIMA = '#dcff2e'
gesto = lambda face, gaze, arms: [{'at': -1, 'face': face, 'gaze': gaze, 'arms': arms}]
covers = {
    'apagon': portada('Según la física de antes', 50, [[['El Sol', None]], [['no debería', None]], [['brillar así', LIMA]]], P(583, 722, 1.3),
        {'don': [{'at': -1, 'pose': 'idle', 'face': 'surprised', 'look': [-0.9, -0.8], 'shut': False}]}, dark=0.86, cover=1, cat=1, foco=1, corona=1),
    'cruzo': portada('Efecto túnel', 64, [[['¿Cómo cruzó', None]], [['la pared?', LIMA]]], (-75, 60, 1.05),
        {'a': gesto('wow', [-0.9, 0.1], [130, 130])}, layers=0, q=1, qx=-60, ghost=0.35, wall=0.3, ghosts=1, ax=215, bx=3000),
    'espera': portada('En promedio, un protón espera', 50, [[['9 mil', LIMA]], [['millones', LIMA]], [['de años', None]]], (-1230, -90, 1.0),
        {'c': gesto('bored', [0.8, -0.6], [12, 12])}, layers=0, wall2=0.35, cOn=1, beard=0.62, web=1, heat=0.5, ax=3000, bx=3000),
    'protones': portada('Según la física de antes', 50, [[['El Sol', None]], [['no debería', None]], [['brillar así', LIMA]]], (0, 60, 0.98),
        {'a': gesto('mad', [0.9, -0.4], [60, 95]), 'b': gesto('wow', [-0.9, -0.5], [95, 60])}, layers=1, lk=0.42, wall=0.24, heat=0.8, ax=-275, bx=275, q=0, sweat=1, asq=0.15),
}
cover, *mas = covers.values()
video = {
    'title': '¿Por qué brilla el Sol si no debería?', 'fps': 30, 'grain': 0.05, 'sfx': False, 'voiceover': 'audio/sol-tunel.mp3',
    'music': 'audio/sol-tunel-musica.mp3', 'musicVolume': 1, 'captions': {'mode': 'title', 'y': 236, 'size': 78}, 'cover': cover, 'covers': mas, 'scenes': scenes,
}
json.dump(video, open(OUT, 'w'), ensure_ascii=False, separators=(',', ':'))
print(OUT, f"{sum(s['duration'] for s in scenes):.2f} s", [(s['id'][6:], s['duration'], s['narration'][:28]) for s in scenes])
