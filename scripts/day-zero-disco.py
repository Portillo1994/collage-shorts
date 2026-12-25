#!/usr/bin/env python3
"""Arma videos/day-zero-disco.json: Day Zero contado como un disco. El mundo es un vinilo: se acaba el lado A, hay silencio y la aguja cae en el lado B.

Misma voz y música que videos/day-zero.json (fuentes de los datos: scripts/day-zero.py). Todo es UNA capa `disco` que corre sin cortes;
las pistas usan segundos del video. Uso: python3 scripts/day-zero-disco.py
"""
import json, math, re, subprocess, sys
import numpy as np

OUT = 'videos/day-zero-disco.json'
TIM = json.load(open('videos/day-zero.timing.json'))
T = 60 / TIM['bpm']
SCENES = [
    ('gancho', '¿Dónde estabas el día que se iba a acabar el mundo?', ['acabar', 'mundo']),
    ('fiesta', 'Porque ese día, en la Riviera Maya, un DJ armó una fiesta para esperarlo.', ['dj', 'fiesta', 'esperarlo']),
    ('fecha', '21 de diciembre de 2012. Decían que los mayas lo habían predicho.', ['21', 'diciembre', '2012', 'mayas']),
    ('mayas', 'Pero no: solo terminaba un ciclo de su calendario, y empezaba otro.', ['no', 'ciclo', 'empezaba', 'otro']),
    ('lazarus', 'Damian Lazarus lo vio igual: no como un final, sino como un comienzo.', ['final', 'comienzo']),
    ('nombre', 'Le puso Day Zero: 24 horas de baile cerca de Playa del Carmen.', ['day', 'zero', '24', 'horas']),
    ('hora', 'Llegó la hora…', ['hora']),
    ('negro', 'y el mundo siguió.', ['siguió']),
    ('drop', 'La fiesta también.', ['fiesta', 'también']),
    ('tulum', 'Hoy se hace en la selva de Tulum, y él la cierra al amanecer.', ['selva', 'tulum', 'amanecer']),
    ('proxima', 'La próxima es el 9 de enero.', ['9', 'enero']),
    ('cierre', '¿Y tú, dónde estabas ese día?', ['dónde', 'día']),
]
norm = lambda w: re.sub(r'\W', '', w).lower()
S0 = {s[0]: TIM['scenes'][s[0]] * T for s in SCENES}
S0['negro'], S0['drop'] = TIM['negro'] * T, TIM['drop'] * T
END = TIM['beats'] * T
ends = [S0[s[0]] for s in SCENES[1:]] + [END]
caps, i = {}, 0
for sid, text, _ in SCENES:
    caps[sid] = []
    for w in text.split():
        caps[sid].append({'word': w, 'start': TIM['words'][i]['start'], 'end': TIM['words'][i]['end']})
        assert norm(w).replace('solo', 'sólo') == norm(TIM['words'][i]['word']).replace('solo', 'sólo'), (w, TIM['words'][i])
        i += 1
assert i == len(TIM['words'])
say = lambda sid, word, d=0.0: round([w for w in caps[sid] if norm(w['word']) == word][0]['start'] + d, 3)   # segundo del VIDEO

LIMA, NARANJA, AMBAR, ROSA, NOCHE = '#dcff2e', '#ff4a1f', '#ffa51f', '#ff4fa3', '#17152f'

# la misma cuenta que src/components/Disco.tsx: dónde cae la aguja a `r` del centro
PX, PY, ARM = 1130, -1010, 1390
def needle(r):
    D = math.hypot(PX, PY)
    a = math.atan2(-PY, -PX) - math.acos((ARM ** 2 + D ** 2 - r * r) / (2 * ARM * D))
    return PX + math.cos(a) * ARM, PY + math.sin(a) * ARM

# ---- palabras que mandan
acabar, mundo = say('gancho', 'acabar'), say('gancho', 'mundo')
riviera, dj, fiesta, esperarlo = say('fiesta', 'riviera'), say('fiesta', 'dj'), say('fiesta', 'fiesta'), say('fiesta', 'esperarlo')
d21, dic, a2012, decian, mayas, predicho = say('fecha', '21'), say('fecha', 'diciembre'), say('fecha', '2012'), say('fecha', 'decían'), say('fecha', 'mayas'), say('fecha', 'predicho')
no, termina, empieza = say('mayas', 'no'), say('mayas', 'terminaba'), say('mayas', 'empezaba')
damian, final, sino, comienzo = say('lazarus', 'damian'), say('lazarus', 'final'), say('lazarus', 'sino'), say('lazarus', 'comienzo')
zero, h24, cerca, playa = say('nombre', 'day'), say('nombre', '24'), say('nombre', 'cerca'), say('nombre', 'playa')
g3, g2, g1 = 57 * T, 58 * T, 59 * T
siguio, tulum, cierra, amanecer = say('negro', 'siguió'), say('tulum', 'tulum'), say('tulum', 'cierra'), say('tulum', 'amanecer')
nueve, tu, donde, dia = say('proxima', '9'), say('cierre', 'tú'), say('cierre', 'dónde'), say('cierre', 'día')
NEGRO, DROP = S0['negro'], S0['drop']

# ---- cámara: [t, fx, fy, s, oy, curva]
nb = needle(960)
CAM = [
    (0, 0, -150, 0.5, 1090), (0.85, 0, -1175, 1.4, 1010, 'dive'), (acabar - 0.12, 0, -1178, 1.5, 1010, 'linear'), (mundo + 0.16, 0, 0, 0.42, 1040, 'pull'), (2.86, 0, 0, 0.405, 1040, 'linear'),
    (3.5, 0, -1195, 1.32, 1010, 'dive'), (dj - 0.12, 0, -1200, 1.4, 1010, 'linear'), (dj + 0.3, 0, -1340, 2.2, 1010, 'settle'), (fiesta - 0.05, 0, -1345, 2.25, 1010, 'linear'),
    (fiesta + 0.4, 0, -1190, 1.3, 1010, 'pull'), (7.72, 0, -1185, 1.36, 1010, 'linear'),
    (8.12, 0, -700, 1.08, 1120, 'whip'), (dic - 0.08, 0, -700, 1.1, 1120, 'linear'), (dic + 0.14, 0, -700, 0.86, 1100, 'whip'), (a2012 - 0.08, 0, -700, 0.88, 1100, 'linear'),
    (a2012 + 0.16, 0, -700, 1.12, 1140, 'settle'), (decian - 0.1, 0, -700, 1.17, 1140, 'linear'), (decian + 0.4, 0, 60, 0.5, 1000, 'pull'), (12.9, 0, 60, 0.54, 1000, 'linear'),
    (no + 0.4, 0, 0, 0.86, 1040, 'dive'), (empieza - 0.05, 0, 0, 0.9, 1040, 'linear'), (empieza + 0.3, 0, 0, 0.82, 1085, 'settle'), (17.35, 0, 0, 0.84, 1085, 'linear'),
    # Lazarus de cuerpo completo sostiene el disco; se entra al disco para salir en Day Zero
    (17.88, -240, 0, 0.27, 1240, 'pull'), (19.45, 240, 0, 0.283, 1278, 'smooth'), (19.95, 130, 0, 0.312, 1270, 'settle'), (sino - 0.1, -160, 0, 0.318, 1275, 'smooth'), (comienzo, 0, 0, 0.326, 1290, 'creep'), (comienzo + 0.3, 0, 0, 0.312, 1270, 'settle'), (22.18, 0, 0, 0.316, 1275, 'linear'),
    (22.45, 0, 0, 1.25, 1060, 'in'), (22.85, 0, 0, 0.37, 1010, 'pull'), (cerca - 0.05, 0, 0, 0.395, 1010, 'linear'), (cerca + 0.35, 0, 0, 1.3, 1010, 'in'), (27.0, 0, 0, 0.62, 1030, 'hold'), (27.28, 0, 0, 0.44, 1040, 'linear'),
    (27.3, 0, 0, 0.43, 1040, 'hold'), (27.75, 0, 0, 0.425, 1040, 'linear'), (g3, 0, 0, 0.46, 1010, 'linear'), (NEGRO - 0.02, 0, 0, 0.9, 1010, 'creep'),
    (NEGRO - 0.004, 35, -1250, 4.9, 930, 'hold'), (30.9, 35, -1245, 4.6, 930, 'linear'), (DROP - 0.03, 35, -1130, 3.0, 1030, 'smooth'),
    (DROP + 0.32, 0, -1130, 2.2, 1030, 'settle'), (DROP + 0.8, 0, 0, 0.36, 1040, 'pull'), (33.1, 0, 0, 0.385, 1040, 'linear'), (33.55, 0, -1150, 1.2, 1010, 'dive'), (34.5, 0, -1150, 1.28, 1010, 'linear'), (34.8, 0, 0, 0.5, 1130, 'pull'), (35.05, 0, 0, 1.5, 1010, 'in'),
    (38.9, 0, 0, 1.18, 1000, 'hold'), (nueve, 0, 0, 1.22, 1000, 'linear'), (nueve + 0.25, 0, 0, 1.3, 1000, 'settle'), (41.3, 0, 0, 1.34, 1000, 'linear'),
    (41.72, 0, -1175, 1.5, 1010, 'whip'), (donde - 0.05, 0, -1175, 1.58, 1010, 'linear'), (donde + 0.42, 0, 0, 0.4, 1090, 'pull'), (43.45, 0, 0, 0.385, 1090, 'linear'), (END, 0, -150, 0.5, 1090, 'smooth'),
]
col = lambda k: [[round(c[0], 3), round(c[k], 3), *(c[5:6])] for c in CAM]
# al alejarse, el mundo baja un poco a medio viaje: su cara no pasa por el subtítulo
OY = sorted([k for k in col(4)] + [[round(acabar + 0.14, 3), 1190, 'out'], [round(acabar + 0.3, 3), 1190], [round(donde + 0.13, 3), 1210, 'out'], [round(donde + 0.27, 3), 1210], [34.65, 1170, 'out'], [22.33, 1400, 'out']], key=lambda k: k[0])
hold = lambda *p: [[round(a, 3), v, 'hold'] if i else [round(a, 3), v] for i, (a, v) in enumerate(p)]
tr = lambda *p: [[round(q[0], 3), q[1], *q[2:3]] for q in p]
tracks = {
    'fx': col(1), 'fy': col(2), 's': col(3), 'oy': OY,
    'roll': tr((0, -8), (0.85, 0, 'dive'), (acabar, 0, 'linear'), (mundo + 0.2, 4, 'pull'), (3.5, 0, 'dive'), (dic, 0), (a2012 + 0.2, -3), (decian + 0.3, 0), (17.4, 0), (17.88, -3, 'pull'), (19.45, 3), (sino - 0.1, -2), (comienzo, 0),  (g3, 0), (NEGRO - 0.02, -14, 'creep'), (NEGRO - 0.004, 0, 'hold'),
               (DROP + 0.32, 0), (DROP + 0.8, 9, 'pull'), (33.1, 0), (donde, 0), (donde + 0.5, 5, 'pull'), (43.45, 3, 'linear'), (END, -8, 'smooth')),
    # el disco gira hacia la izquierda; las paradas son lugares o palabras grabadas
    'spin': tr((0, 12), (2.9, -34, 'linear'), (3.75, -150, 'dive'), (7.72, -154, 'linear'), (8.1, -210, 'whip'), (dic - 0.08, -213, 'linear'), (dic + 0.14, -272, 'whip'), (a2012 - 0.08, -275, 'linear'),
               (a2012 + 0.16, -344, 'whip'), (decian, -349, 'linear'), (17.5, -480, 'linear'), (comienzo - 0.25, -540, 'linear'), (22.4, -575, 'linear'), (cerca, -935, 'linear'), (27.4, -960, 'linear'), (g3, -1000, 'linear'),
               (NEGRO, -1022, 'out'), (DROP, -1026, 'linear'), (33.1, -1190, 'linear'), (33.55, -1224, 'out'), (34.5, -1236, 'linear'), (35, -1250, 'linear'), (39, -1300, 'linear'), (41.5, -1330, 'linear'), (43.45, -1400, 'linear'), (END, -1428, 'out')),
    'arm': tr((0, 900), (acabar, 860, 'linear'), (mundo + 0.1, 470, 'pull'), (7.7, 470), (8.1, 700, 'whip'), (decian, 640, 'linear'), (13, 470), (no + 0.4, 600), (termina, 580), (empieza, 352, 'linear'),
              (26.98, 352), (27.0, 460, 'hold'), (NEGRO - 0.02, 345, 'linear'), (NEGRO - 0.004, 960, 'hold'), (35, 900, 'linear'), (43.45, 800, 'linear'), (END, 900, 'smooth')),
    'lift': tr((0, 0), (17.2, 0), (17.6, 1), (26.98, 1), (27.0, 0, 'hold'), (NEGRO - 0.02, 0), (NEGRO - 0.004, 1, 'hold'), (siguio, 0.7, 'linear'), (DROP - 0.03, 0, 'in')),
    'armOn': tr((0, 1), (17.2, 1), (17.45, 0, 'in'), (26.98, 0), (27.0, 1, 'hold'), (34.7, 1), (35, 0), (41.2, 0), (donde, 0), (donde + 0.6, 1, 'out')),
    'side': tr((0, 0), (comienzo - 0.28, 0), (comienzo + 0.12, 1), (26.98, 1), (27.0, 0, 'hold'), (NEGRO + 0.5, 0), (DROP - 0.1, 1, 'hold'), (43.5, 1), (43.94, 2)),
    'doom': tr((0, 0.15), (acabar, 0.3, 'linear'), (mundo + 0.05, 1, 'in'), (2.95, 1), (3.5, 0), (decian, 0), (predicho, 0.9), (13, 0.9), (no + 0.2, 0), (26.98, 0), (27.0, 0.55, 'hold'), (NEGRO, 1), (NEGRO + 0.5, 0, 'hold'), (43.5, 0), (END, 0.15)),
    'crack': tr((0, 0), (mundo - 0.02, 0), (mundo + 0.45, 1, 'out'), (3.0, 1), (3.5, 0), (mayas, 0), (12.9, 1, 'out'), (no, 1), (no + 0.4, 0, 'in'), (g3, 0), (NEGRO, 1, 'linear'), (NEGRO + 0.1, 0, 'hold')),
    'light': tr((0, 1), (decian, 1), (decian + 0.4, 0.5), (13, 0.5), (13.4, 1), (g3, 1), (g3 + 0.05, 0.62, 'linear'), (g2, 0.62), (g2 + 0.05, 0.3, 'linear'), (g1, 0.3), (g1 + 0.05, 0.12, 'linear'), (NEGRO - 0.02, 0.12), (NEGRO, 0, 'hold'), (DROP, 1, 'hold')),
    'dark': hold((0, 0), (NEGRO, 1), (DROP, 0)),
    'near': tr((0, 0), (NEGRO, 0), (30.3, 0.3), (30.7, 0.75), (siguio, 1)),
    'edge': tr((0, 0), (siguio - 0.05, 0), (DROP, 1, 'out')),
    'rim': tr((0, 1), (17.3, 1), (17.42, 0, 'hold'), (22.46, 0), (22.85, 1, 'back')),
    'party': tr((0, 0), (22.5, 0), (23.4, 1, 'linear'), (39, 1), (41.2, 0, 'hold')),
    'front': tr((0, 0), (fiesta - 0.08, 0), (fiesta + 0.3, 1, 'linear'), (7.95, 1), (8.1, 0, 'hold'), (33.1, 0), (33.12, 1, 'hold'), (34.9, 1), (34.95, 0, 'hold')),
    'girl': tr((0, 0), (2.9, 0), (3.6, -14.5, 'dive'), (8, -14.5), (8.2, 0, 'hold'), (33.1, 0), (33.5, -15.5, 'dive'), (34.6, -15.5), (34.9, 0)),
    'girlK': tr((0, 1), (7.72, 1), (7.95, 0, 'in'), (22.46, 0), (22.85, 1, 'back')),
    'pins': tr((0, 0), (donde + 0.12, 0), (43.26, 1, 'linear'), (43.42, 1), (43.57, 0, 'in')),
    'calOn': tr((0, 0), (no + 0.05, 0), (no + 0.4, 1), (17.4, 1), (17.7, 0)),
    'cal': tr((0, 0), (termina - 0.1, 0), (empieza - 0.1, 20, 'linear'), (empieza, 20), (17.6, 29, 'linear')),
    'zero': tr((0, 0), (zero - 0.05, 0), (zero + 0.3, 1, 'back'), (26.98, 1), (27.0, 0, 'hold')),
    'lamps': tr((0, 0), (h24 - 0.25, 0), (cerca - 0.38, 24, 'linear')),
    'orbitOn': tr((0, 0), (zero + 0.3, 0), (zero + 0.7, 1, 'back'), (26.98, 1), (27.0, 0, 'hold')),
    'burst': tr((0, 0), (DROP, 1, 'hold'), (34.4, 1), (35, 0), (41, 0), (41.2, 0.35, 'hold'), (43.72, 0, 'hold')),
    'orbit': tr((0, 0), (h24 - 0.3, 0.06), (cerca, 1.06, 'smooth')),
    'rays': tr((0, 0), (DROP + 0.32, 0), (DROP + 0.5, 1, 'out'), (35, 0.7, 'linear'), (39, 0, 'hold')),
    'hands': tr((0, 0), (17.7, 0), (18.08, 1, 'back'), (22.44, 1), (22.46, 0, 'hold')),
    'phone': tr((0, 0), (decian - 0.12, 0), (decian + 0.22, 1, 'back'), (12.88, 1), (13.12, 0, 'in')),
    'map': tr((0, 0), (cerca, 0), (cerca + 0.4, 1200, 'in'), (27.05, 1200), (27.42, 0, 'smooth')),
    'dosel': tr((0, 0), (34.66, 0), (35.05, 1200, 'in'), (38.92, 1200), (39.22, 430, 'out'), (39.36, 0, 'in')),
    'doselK': tr((0, 1.7), (34.6, 1.9), (35.4, 1.32, 'pull'), (cierra - 0.2, 1.2, 'linear'), (amanecer + 0.3, 0.95, 'smooth'), (39.2, 0.86, 'linear')),
    'day': tr((0, 0), (cierra - 0.35, 0), (amanecer + 0.55, 1, 'linear')),
}
lado = lambda x, fill, ink, t, extra=(): {'t': round(t, 3), 'fill': fill, 'ink': ink, 'lines': [{'text': 'LADO', 'y': -88, 'size': 92}, {'text': x, 'y': 208, 'size': 210}, *extra]}
labels = [
    lado('A', NARANJA, '#ffffff', 0),
    {'t': no, 'fill': NARANJA, 'ink': '#ffffff', 'still': True, 'lines': [{'text': 'CICLO', 'y': -80, 'size': 104}, {'text': 'MAYA', 'y': 158, 'size': 104}]},
    lado('A', NARANJA, '#ffffff', 17.5), lado('B', LIMA, NOCHE, comienzo - 0.08),
    {'t': zero - 0.02, 'fill': NOCHE, 'ink': '#ffffff', 'bare': True, 'still': True, 'lines': [{'text': 'DAY', 'y': 5, 'size': 220, 'color': '#ffffff'}, {'text': 'ZERO', 'y': 195, 'size': 220, 'color': '#ffffff'}]},
    {'t': h24 - 0.05, 'fill': NOCHE, 'ink': '#ffffff', 'bare': True, 'still': True, 'lines': [{'text': '', 'count': True, 'y': 90, 'size': 260, 'color': LIMA, 'jet': True}]},
    lado('A', NARANJA, '#ffffff', 27.0), lado('B', LIMA, NOCHE, DROP - 0.2),
    {'t': 38.5, 'fill': LIMA, 'ink': NOCHE, 'lines': [{'text': 'PRÓXIMA', 'y': -120, 'size': 92}, {'text': 'DAY ZERO', 'y': 175, 'size': 84}]},
    {'t': nueve - 0.03, 'fill': LIMA, 'ink': NOCHE, 'still': True, 'noHole': True, 'lines': [{'text': 'TULUM', 'y': -168, 'size': 66}, {'text': '9', 'y': 62, 'size': 300}, {'text': 'ENERO', 'y': 168, 'size': 104}, {'text': '2027', 'y': 250, 'size': 66}]},
    lado('B', LIMA, NOCHE, 41.66), lado('A', NARANJA, '#ffffff', 43.72),
]
arc = lambda text, a, size, span, a0, a1, color=LIMA, r=700, side=None: {'text': text, 'a': a, 'r': r, 'size': size, 'span': span, 'color': color, 'from': round(a0, 3), 'to': round(a1, 3), **({'side': side} if side else {})}
arcs = [
    arc('21', 210, 330, 38, 7.6, decian + 0.3), arc('DICIEMBRE', 272, 140, 74, 7.6, decian + 0.3), arc('2012', 344, 262, 60, 7.6, decian + 0.3),
    # «final» en el lado A, «comienzo» en el B
    *[arc('FINAL', q, 210, 66, final - 0.02, comienzo + 0.3, '#ffffff', 640, 'A') for q in (532, 652, 772)],
    *[arc('COMIENZO', q, 190, 100, comienzo - 0.1, 22.22, LIMA, 640, 'B') for q in (555, 675, 795)],
]
rings = [{'at': round(g, 3), 'dur': 0.42, 'color': c} for g, c in ((g3, AMBAR), (g2, NARANJA), (g1, '#ffffff'))]
rings += [{'at': round(DROP + 0.64 + k * T, 3), 'dur': 0.9, 'color': c, 'out': True} for k, c in enumerate((LIMA, ROSA))]
rings += [{'at': round(empieza + 0.02, 3), 'dur': 0.7, 'color': LIMA, 'out': True}]

girl = {'pose': 'idle', 'face': 'happy', 'look': [0.5, -0.2], 'walk': 1.7, 'acts': [
    {'at': round(acabar - 0.05, 2), 'pose': 'worry', 'face': 'surprised', 'look': [0.6, -0.9]}, {'at': 3.6, 'pose': 'idle', 'face': 'happy', 'look': [0.8, -0.3]}, {'at': round(fiesta, 2), 'pose': 'cheer', 'face': 'grin'},
    {'at': 10.8, 'pose': 'worry', 'face': 'worried'}, {'at': round(no, 2), 'pose': 'idle', 'face': 'happy'}, {'at': 22.6, 'pose': 'cheer', 'face': 'grin'}, {'at': 27.3, 'pose': 'worry', 'face': 'worried', 'look': [0.5, -0.8]},
    {'at': round(NEGRO, 2), 'shut': True, 'look': [0, 0]}, {'at': round(siguio + 0.04, 2), 'pose': 'idle', 'face': 'surprised', 'shut': False, 'look': [0.9, 0.5]}, {'at': 31.72, 'face': 'happy'},
    {'at': 31.9, 'pose': 'cheer', 'face': 'grin', 'look': [0, 0]}, {'at': 40.5, 'pose': 'idle', 'face': 'happy', 'look': [0, 0]}, {'at': round(tu, 2), 'pose': 'shrug', 'face': 'talk'}, {'at': round(donde, 2), 'pose': 'think', 'face': 'happy', 'look': [0.4, -0.8]}, {'at': 43.6, 'pose': 'idle', 'face': 'happy', 'look': [0.5, -0.2]}],
    'dances': [{'at': 3.8, 'dance': 'groove'}, {'at': 10.7}, {'at': 22.6, 'dance': 'jump'}, {'at': 27.3}, {'at': 32.0, 'dance': 'jump'}, {'at': 40.5, 'dance': 'sway'}, {'at': 43.6}]}
disco = {'type': 'disco', 'x': 0, 'y': 0, 'enter': 'none', 'tracks': tracks, 'labels': labels, 'arcs': arcs, 'rings': rings, 'girl': girl,
         'djActs': [{'at': round(dj, 2), 'pose': 'wave', 'look': [0, 0]}, {'at': round(fiesta, 2), 'pose': 'cheer'}, {'at': round(esperarlo, 2), 'pose': 'point-up', 'look': [0.4, -0.9]}],
         'holdActs': [{'at': round(final - 0.5, 2), 'face': 'neutral', 'look': [0, 0.8]}, {'at': round(sino, 2), 'face': 'happy'}, {'at': round(comienzo - 0.18, 2), 'face': 'grin', 'look': [0, 0]}],
         'phone': {'at': [round(decian + 0.12, 3), mayas, predicho], 'msgs': [['¡PÁSALO!', 'Se acaba el', 'mundo el 21'], ['Dicen que lo', 'predijeron', 'los mayas']]},
         'mapAt': round(playa - 0.05, 3), 'mapLabel': 'Playa del Carmen'}

kick = lambda sid, t, shake=16, zoom=0.05, dur=0.5: {'at': round(t - S0[sid], 3), 'shake': shake, 'zoom': zoom, 'dur': dur}
hit = lambda sid, t, f, vol=0.8, dur=1.5: {'at': round(t - S0[sid], 3), 'file': f, 'vol': vol, 'dur': dur}
card = lambda sid, y, text, t, t1, label=None, size=80, x=520, **k: {'type': 'counter', 'x': x, 'y': y, 'to': 0, 'text': text, 'at': round(t - S0[sid], 3), 'exitAt': round(t1 - S0[sid], 3), 'exit': 'fade', 'enter': 'snap', 'size': size, **({'label': label} if label else {}), **k}
bg = lambda glow, y=1000: {'type': 'space', 'glow': glow, 'glowY': y}
V = {
    'gancho': {'bg': bg('#3a34c9'), 'kicks': [kick('gancho', mundo, 26, 0.06)], 'hits': [hit('gancho', acabar, 'zoom-out')]},
    'fiesta': {'bg': bg('#0f8f7a'), 'kicks': [kick('fiesta', fiesta, 16, 0.04)], 'hits': [hit('fiesta', 3.0, 'zoom-in'), hit('fiesta', dj - 0.1, 'swish')], 'x': [card('fiesta', 1470, 'Riviera Maya', riviera, dj - 0.12, size=92)]},
    'fecha': {'bg': bg('#c2182a'), 'kicks': [kick('fecha', a2012, 18, 0.05), kick('fecha', predicho, 14, 0.03)], 'hits': [hit('fecha', dic - 0.08, 'swish', 0.6), hit('fecha', a2012 - 0.08, 'swish', 0.6), hit('fecha', decian, 'pop'), hit('fecha', mayas, 'pop'), hit('fecha', predicho, 'swish')]},
    'mayas': {'bg': bg('#7a2bff'), 'kicks': [kick('mayas', no, 14, 0.04), kick('mayas', empieza, 22, 0.05)], 'hits': [hit('mayas', termina + k * 0.107, 'tic', 0.45, 0.3) for k in range(20)]},
    'lazarus': {'bg': bg('#3a34c9'), 'kicks': [kick('lazarus', final, 14, 0.03), kick('lazarus', comienzo, 24, 0.06)], 'hits': [hit('lazarus', comienzo - 0.25, 'swish')],
                'x': [card('lazarus', 1450, 'Damian Lazarus', damian, final - 0.35, 'DJ y fundador', size=70, labelSize=42)]},
    'nombre': {'bg': bg('#d8327a'), 'kicks': [kick('nombre', zero, 20, 0.05)], 'hits': [hit('nombre', cerca, 'zoom-in')]},
    'hora': {'bg': bg('#c2182a'), 'kicks': [kick('hora', g3, 14, 0.04), kick('hora', g2, 18, 0.05), kick('hora', g1, 24, 0.06)], 'x': [card('hora', 1430, '6:11 p. m.', say('hora', 'hora'), g1 + 0.05, '21 dic 2012', size=92, labelSize=44)]},
    'negro': {'bg': bg('#000000'), 'hits': [hit('negro', NEGRO, 'crujido', 2.4, 2.1), hit('negro', DROP - 0.09, 'aguja', 1.0, 0.4)]},
    'drop': {'bg': bg('#0f8f7a'), 'kicks': [kick('drop', DROP, 40, 0.12, 0.8), kick('drop', DROP + 2 * T, 18, 0.05), kick('drop', DROP + 4 * T, 18, 0.05)], 'hits': [hit('drop', DROP, 'impacto')]},
    'tulum': {'bg': bg('#0f8f7a'), 'kicks': [kick('tulum', amanecer, 12, 0.03)], 'x': [card('tulum', 1480, 'Tulum', tulum, cierra - 0.1, size=120)]},
    'proxima': {'bg': bg('#b3501a'), 'kicks': [kick('proxima', nueve, 22, 0.05)], 'hits': [hit('proxima', 39.1, 'zoom-out', 0.7)]},
    'cierre': {'bg': bg('#3a34c9'), 'kicks': [kick('cierre', tu, 12, 0.03)], 'hits': [hit('cierre', 41.5, 'swish'), hit('cierre', donde, 'zoom-out', 0.7), hit('cierre', 43.5, 'swish', 0.7)] + [hit('cierre', donde + 0.2 + k * 0.12, 'pop', 0.5, 0.4) for k in range(7)]},
}

scenes = []
for (sid, text, keys), end in zip(SCENES, ends):
    f0, f1 = round(S0[sid] * 30), round(end * 30)
    x = V[sid].pop('x', [])
    scenes.append({'id': f'disco-{sid}', 'duration': round((f1 - f0) / 30, 4), 'transition': 'cut', 'narration': text, 'captionKeywords': keys,
                   'captionWords': [{'word': w['word'], 'start': round(max(0, w['start'] - f0 / 30), 2), 'end': round(w['end'] - f0 / 30, 2)} for w in caps[sid]],
                   **V[sid], 'layers': [{**disco, 't0': round(f0 / 30, 4)}, *x]})

# portada: el mundo-disco partido y ella encima
quiet = lambda v: [[0, v]]
ptr = {**tracks, 'fx': quiet(0), 'fy': quiet(0), 's': quiet(0.47), 'oy': quiet(1345), 'roll': quiet(4), 'spin': quiet(-34), 'arm': quiet(560), 'doom': quiet(1), 'crack': quiet(1), 'girl': quiet(-4), 'girlK': quiet(1.55), 'light': quiet(1), 'map': quiet(0), 'dosel': quiet(0), 'phone': quiet(0)}
cover = {'kicker': 'Day Zero, 2012', 'kickerSize': 92, 'lines': [[['La fiesta del', None]], [['fin del mundo', LIMA]]], 'at': 1.0,
         'scene': {'id': 'disco-portada', 'duration': 3, 'bg': bg('#c2182a'), 'layers': [{**disco, 't0': 0, 'tracks': ptr, 'girl': {'pose': 'cheer', 'face': 'surprised', 'look': [0.5, -0.8]}}]}}
video = {'title': '¿Dónde estabas el día que se iba a acabar el mundo?', 'fps': 30, 'bpm': TIM['bpm'], 'beatRests': [[TIM['negro'], TIM['drop']]],
         'grain': 0.05, 'sfx': True, 'sfxVolume': 0.28, 'sfxPack': 'neon', 'voiceover': 'audio/day-zero.mp3', 'music': 'audio/day-zero-musica.mp3', 'musicVolume': 1,
         'captions': {'mode': 'title', 'y': 236, 'size': 78}, 'cover': cover, 'scenes': scenes}
json.dump(video, open(OUT, 'w'), ensure_ascii=False, separators=(',', ':'))
print(OUT, f"{sum(s['duration'] for s in scenes):.2f} s")

# ---- sonidos propios: crujido de vinilo y aguja que cae
if '--sonido' in sys.argv:
    SR, rng = 48000, np.random.default_rng(21)
    def save(name, x):
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '160k', f'public/sfx/neon/{name}.mp3'], input=(x / np.abs(x).max() * 0.7).astype(np.float32).tobytes(), check=True)
    n = int(2.1 * SR); x = np.convolve(rng.normal(0, 1, n), np.ones(24) / 24, 'same') * 0.05
    for p in rng.integers(0, n - 400, 70):
        k = int(rng.integers(20, 120)); x[p:p + k] += rng.normal(0, 1, k) * np.exp(-np.arange(k) / (k / 5)) * rng.uniform(0.1, 0.9)
    f = int(0.06 * SR); x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f); save('crujido', np.tanh(x * 4))
    q = np.arange(int(0.35 * SR)) / SR
    save('aguja', np.sin(2 * np.pi * 88 * q) * np.exp(-q * 26) + 0.5 * rng.normal(0, 1, len(q)) * np.exp(-q * 90))
