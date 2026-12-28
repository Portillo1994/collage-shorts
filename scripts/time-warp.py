"""«¿Fuiste al primer Time Warp de México?» (Frecuencia Lab): un solo mundo, dos noches. Lee videos/time-warp.timing.json (scripts/time-warp-audio.py).

Uso: python3 scripts/time-warp.py  →  videos/time-warp.json
"""
import json
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
R = json.load(open(RAIZ / 'videos/time-warp.timing.json'))
T = 60 / R['bpm']
FIN = R['beats'] * T
FPS = 30
ORDEN = ['gancho', 'anuncio', 'volante', 'disco', 'solo', 'regreso', 'cierre']
W = R['words']


def dice(txt, n=0, fin=False):
    """segundo en que empieza (o termina) la n-ésima vez que se dice `txt`"""
    limpia = lambda s: s.lower().strip('¿?¡!.,;:«»')
    q = [w for w in W if limpia(w['word']) == txt.lower()][n]
    return round(q['end' if fin else 'start'], 3)


# la voz se transcribió con «27», «2000» y «26»: el titular los muestra así, que se leen más rápido
SOLO, GOLPE = R['break'] * T, R['drop'] * T
piensa, quiza, nov = dice('piénsalo'), dice('quizá'), dice('noviembre')
dos, expo, sven = dice('dos'), dice('expo'), dice('sven')
pero, dice_, fecha = dice('pero'), dice('dice'), dice('27')
disco, aleman, green, west, hell = dice('disco'), dice('alemán'), dice('green'), dice('westbam'), dice('dj')
fiesta, alguien, llena, escena, joven = dice('fiesta'), dice('alguien'), dice('llenó'), dice('escena'), dice('joven')
veinti, regreso, era, eso, sin = dice('26'), dice('regresó'), dice('era', 1), dice('eso'), dice('confirmarse')
revisa, cajones, tu, del2, denov = dice('revisa'), dice('cajones'), dice('tú'), dice('del', 1), dice('noviembre', 1)
CRUCE = round(dice('y', 0) - 0.02, 3)  # «Y hay más»: ya estamos en el 2000

actos = [
    {'t': 0, 'pos': [540, 0], 'giro': -18, 'torso': [4, 0], 'cabeza': [8, 0, 0], 'mira': 'cam', 'cara': 'happy', 'izq': 'baila', 'der': 'baila', 'baile': 'pisa', 'ritmo': 1, 'baja': 0, 'vel': 9},
    {'t': 0.95, 'giro': 16, 'cara': 'laugh', 'der': 'puño', 'cabeza': [-6, -4, 4]},
    {'t': 1.75, 'baile': 'paso', 'ritmo': 0.5, 'cara': 'gasp', 'der': 'baila', 'giro': 4, 'cabeza': [0, 0, 0]},
    {'t': piensa - 0.08, 'baile': 'quieto', 'ritmo': 0.15, 'der': 'sien', 'izq': 'suelta', 'cara': 'sly', 'giro': -10, 'cabeza': [8, 2, 9]},
    {'t': quiza, 'cara': 'focus', 'mira': [-0.6, -0.7], 'cabeza': [-10, -6, -6]},
    {'t': nov - 0.35, 'der': 'suelta', 'izq': 'duda', 'cara': 'gasp', 'mira': [0.5, 0.9], 'cabeza': [-4, 24, 6], 'torso': [12, 4], 'giro': 6},
    # la fiesta de 2026
    {'t': 5.6, 'baile': 'paso', 'ritmo': 1, 'izq': 'suelta', 'der': 'baila', 'cara': 'happy', 'torso': [0, 0], 'cabeza': [0, -8, 0], 'mira': 'cam', 'giro': 14},
    {'t': dos, 'der': 'alto', 'izq': 'puño', 'giro': -14, 'cara': 'laugh'},
    {'t': sven - 0.3, 'der': 'baila', 'izq': 'puño', 'baile': 'pisa', 'giro': 10, 'cara': 'shout'},
    # se agacha por el volante y lo enseña
    {'t': pero - 0.35, 'baile': 'quieto', 'ritmo': 0.1, 'baja': 0.78, 'torso': [44, 6], 'giro': 10, 'der': 'suelo', 'izq': 'baila', 'cara': 'focus', 'mira': [0.3, 0.9], 'cabeza': [6, 6, 0], 'vel': 10, 'lengua': True},
    {'t': pero + 0.62, 'baja': 0, 'torso': [0, 0], 'der': 'muestra', 'izq': 'suelta', 'cara': 'focus', 'mira': [-0.1, 0.8], 'cabeza': [10, 16, 4], 'giro': -8, 'vel': 9},
    {'t': dice_ + 0.25, 'lengua': False, 'cara': 'gasp', 'mira': 'cam', 'cabeza': [-6, 0, -5]},
    {'t': dice('otra') - 0.1, 'cara': 'focus', 'mira': [0.8, 0.6], 'cabeza': [16, 6, 3]},
    {'t': fecha, 'cara': 'gasp', 'mira': 'cam', 'cabeza': [6, 6, 6], 'giro': 4},
    # 2000: joven, con el disco en el dedo
    {'t': CRUCE - 0.06, 'baile': 'paso', 'ritmo': 0.9, 'der': 'baila', 'izq': 'baila', 'cara': 'happy', 'cabeza': [0, 0, 0], 'mira': 'cam', 'giro': 12, 'torso': [0, 0]},
    {'t': disco - 0.12, 'der': 'dedo', 'izq': 'suelta', 'cara': 'happy', 'mira': [0.7, -0.6], 'cabeza': [22, -6, 4], 'giro': 8, 'ritmo': 0.7},
    {'t': aleman + 0.2, 'mira': 'cam', 'cara': 'wink', 'cabeza': [0, 0, -6]},
    {'t': dice('mismo'), 'cara': 'happy', 'izq': 'baila', 'mira': [0.7, -0.6], 'cabeza': [18, -4, 4]},
    {'t': green - 0.05, 'mira': [-0.8, -0.1], 'cabeza': [-24, -2, -4], 'cara': 'laugh', 'izq': 'suelta', 'giro': -4},
    {'t': west - 0.05, 'mira': [0.7, 0.1], 'cabeza': [16, 2, 5], 'izq': 'baila', 'cara': 'happy'},
    {'t': hell - 0.05, 'mira': [-0.8, 0.2], 'cabeza': [-22, 4, -5], 'izq': 'puño', 'cara': 'shout'},
    # ¿y la fiesta?
    {'t': fiesta - 0.4, 'baile': 'quieto', 'ritmo': 0.25, 'der': 'alto', 'izq': 'suelta', 'cara': 'gasp', 'mira': [0.4, -0.9], 'cabeza': [6, -14, 0], 'giro': 0},
    {'t': SOLO + 0.02, 'ritmo': 0, 'der': 'visera', 'mira': [-0.9, 0], 'cabeza': [-22, 0, 0], 'giro': -14, 'cara': 'focus'},
    {'t': alguien + 0.3, 'mira': [0.9, 0], 'cabeza': [0, 0, 0], 'giro': 0, 'vel': 8},
    {'t': llena - 0.1, 'der': 'duda', 'izq': 'duda', 'giro': 0, 'cabeza': [0, 4, 12], 'mira': 'cam', 'cara': 'sly', 'torso': [-4, 0]},
    {'t': escena - 0.1, 'baile': 'paso', 'ritmo': 0.85, 'der': 'baila', 'izq': 'baila', 'cara': 'vibe', 'cabeza': [0, 0, 0], 'giro': 20, 'torso': [2, 0], 'vel': 9},
    {'t': joven, 'giro': -20, 'cara': 'happy'},
    # brinco de 26 años
    {'t': veinti + 0.25, 'baile': 'quieto', 'ritmo': 0, 'giro': 0, 'baja': 0.62, 'torso': [20, 0], 'cabeza': [0, -8, 0], 'der': 'suelta', 'izq': 'suelta', 'cara': 'focus', 'vel': 7},
    {'t': GOLPE - 0.34, 'baja': 0, 'torso': [-6, 0], 'der': 'alto', 'izq': 'alto', 'cara': 'shout', 'cabeza': [0, -10, 0], 'vel': 14},
    {'t': GOLPE + 0.62, 'baile': 'pisa', 'ritmo': 1.15, 'der': 'puño', 'izq': 'puño', 'cara': 'laugh', 'torso': [2, 0], 'cabeza': [0, 0, 0], 'vel': 10},
    {'t': regreso + 0.5, 'baile': 'paso', 'der': 'baila', 'cara': 'happy', 'giro': 16},
    {'t': era - 0.1, 'baile': 'quieto', 'ritmo': 0.3, 'giro': 0, 'mira': [-0.9, 0], 'cabeza': [-30, 0, -4], 'cara': 'focus', 'der': 'suelta', 'izq': 'duda'},
    {'t': era + 0.62, 'mira': [0.9, 0], 'cabeza': [30, 0, 4], 'der': 'duda'},
    {'t': eso, 'mira': 'cam', 'cabeza': [0, 4, 13], 'cara': 'sly', 'der': 'duda', 'izq': 'duda', 'torso': [-4, 3]},
    {'t': sin, 'cabeza': [0, 2, -12], 'torso': [-4, -3], 'cara': 'wink'},
    # cierre: saca el volante y pregunta
    {'t': revisa - 0.25, 'der': 'suelta', 'izq': 'bolsa', 'cara': 'focus', 'mira': [-0.4, 0.9], 'cabeza': [-10, 20, 0], 'torso': [6, 0], 'giro': 6},
    {'t': cajones + 0.15, 'izq': 'ofrece', 'cara': 'happy', 'mira': 'cam', 'cabeza': [0, 0, 5], 'giro': 0},
    {'t': tu + 0.15, 'mira': [-0.8, 0.1], 'cabeza': [-6, 2, -7], 'cara': 'sly'},
    {'t': denov - 0.75, 'der': 'ofrece', 'mira': [0.8, 0.1], 'cabeza': [6, 2, 7], 'cara': 'sly'},
    {'t': denov + 0.35, 'mira': 'cam', 'cabeza': [0, -2, 0], 'cara': 'happy', 'torso': [8, 0]},
    {'t': FIN - 0.85, 'baile': 'pisa', 'ritmo': 1, 'giro': -18, 'torso': [4, 0], 'cabeza': [8, 0, 0]},
    {'t': FIN - 0.6, 'izq': 'bolsa', 'der': 'suelta'},
    {'t': FIN - 0.32, 'izq': 'baila', 'der': 'baila'},
]

VOL = [773, 957, 180]  # dónde queda el volante cuando la cámara se le mete
tomas = [
    {'t': 0, 'yaw': 14, 'pitch': 9, 'roll': -2, 'zoom': 0.96, 'to': [540, 860, -120]},
    {'t': 0, 'yaw': 2, 'pitch': 12, 'roll': 0, 'zoom': 0.64, 'to': [540, 860, -260], 'dur': 1.9},
    {'t': piensa - 0.15, 'yaw': -8, 'pitch': 2, 'zoom': 1.34, 'to': [545, 800, 0], 'dur': 0.55},
    {'t': nov - 0.3, 'yaw': -16, 'pitch': 16, 'zoom': 0.84, 'to': [580, 960, 60], 'dur': 0.7},
    # se abre la fiesta
    {'t': 5.35, 'yaw': 12, 'pitch': 17, 'zoom': 0.47, 'to': [540, 900, -500], 'dur': 1.5},
    {'t': dos - 0.15, 'yaw': -22, 'pitch': 13, 'zoom': 0.56, 'to': [540, 900, -350], 'dur': 1.5},
    {'t': sven - 0.4, 'yaw': 14, 'pitch': 6, 'zoom': 0.72, 'to': [700, 800, -400], 'dur': 0.8},
    # al piso por el volante
    {'t': pero - 0.42, 'yaw': 12, 'pitch': 12, 'zoom': 1.24, 'to': [600, 1110, 160], 'dur': 0.6},
    {'t': pero + 0.36, 'yaw': -6, 'pitch': 3, 'zoom': 1.36, 'to': [610, 830, 60], 'dur': 0.6},
    {'t': dice('otra') - 0.1, 'yaw': 0, 'pitch': 2, 'zoom': 1.75, 'to': [680, 850, 120], 'dur': 0.9},
    {'t': fecha + 0.1, 'zoom': 2.4, 'to': 'VOL', 'dur': 0.9},
    {'t': CRUCE - 0.72, 'yaw': 0, 'pitch': 0, 'roll': 0, 'zoom': 1.9, 'to': 'DENTRO', 'dur': 0.72, 'curva': 'entra'},
    # del otro lado: túnel de marcos hasta el 2000
    {'t': CRUCE, 'yaw': 0, 'pitch': 0, 'roll': 0, 'zoom': 1, 'to': [540, 930, 2500]},
    {'t': CRUCE, 'yaw': 8, 'pitch': 5, 'zoom': 0.7, 'to': [540, 900, -100], 'dur': 1.25, 'curva': 'sale'},
    {'t': aleman - 0.1, 'yaw': -9, 'pitch': 4, 'zoom': 0.98, 'to': [580, 830, 0], 'dur': 1.0},
    {'t': green - 0.3, 'yaw': 5, 'pitch': 4, 'zoom': 0.84, 'to': [540, 900, 0], 'dur': 0.8},
    {'t': hell - 0.1, 'yaw': 10, 'pitch': 3, 'zoom': 0.9, 'to': [540, 890, 0], 'dur': 0.7},
    # sola la bodega
    {'t': fiesta + 0.05, 'yaw': -26, 'pitch': 18, 'zoom': 0.42, 'to': [520, 960, -450], 'dur': 1.3},
    {'t': alguien + 0.25, 'yaw': 6, 'pitch': 14, 'zoom': 0.52, 'to': [520, 960, -350], 'dur': 2.4},
    {'t': escena - 0.1, 'yaw': 16, 'pitch': 8, 'zoom': 0.78, 'to': [540, 920, -100], 'dur': 1.2},
    {'t': veinti + 0.2, 'yaw': 0, 'pitch': -4, 'zoom': 1.05, 'to': [540, 980, 0], 'dur': 1.2},
    {'t': GOLPE - 0.32, 'yaw': 0, 'pitch': 0, 'zoom': 0.8, 'to': [540, 700, 0], 'dur': 0.3},
    {'t': GOLPE + 0.12, 'yaw': 0, 'pitch': 12, 'zoom': 0.48, 'to': [540, 850, -450], 'dur': 0.6},
    {'t': regreso + 0.3, 'yaw': -14, 'pitch': 11, 'zoom': 0.58, 'to': [540, 880, -300], 'dur': 1.1},
    {'t': era - 0.45, 'yaw': 0, 'pitch': 9, 'zoom': 0.6, 'to': [540, 880, -250], 'dur': 0.45},
    {'t': eso - 0.1, 'yaw': 0, 'pitch': 2, 'zoom': 1.02, 'to': [540, 840, 0], 'dur': 0.7},
    {'t': revisa - 0.3, 'yaw': 0, 'pitch': 4, 'zoom': 1.26, 'to': [530, 840, 20], 'dur': 0.7},
    {'t': tu - 0.1, 'yaw': 0, 'pitch': 3, 'zoom': 0.98, 'to': [560, 870, 0], 'dur': 0.7},
    {'t': denov - 0.8, 'zoom': 1.06, 'to': [560, 870, 0], 'dur': 0.9},
    {'t': FIN - 0.75, 'yaw': 14, 'pitch': 9, 'roll': -2, 'zoom': 0.96, 'to': [540, 860, -120], 'dur': 0.75},
]
for c in tomas:
    if c['to'] == 'VOL':
        c['to'] = VOL
    if c['to'] == 'DENTRO':
        c['to'] = [VOL[0], VOL[1] + 10, VOL[2] - 1530]

letreros = [
    {'t': dice('primera'), 'out': expo - 0.08, 'txt': ['20 Y 21 NOV', '2026'], 'size': 88, 'at': [420, 1225, 400], 'gira': 4},
    {'t': expo, 'out': sven - 0.05, 'txt': ['5 PM', 'A 2 AM'], 'size': 96, 'at': [300, 1200, 400], 'gira': -20},
    {'t': dice('año'), 'out': dice('mismo') + 0.35, 'txt': ['MÜLLER', 'RECORDS'], 'size': 62, 'at': [375, 1070, 230]},
    {'t': green, 'out': fiesta - 0.15, 'txt': ['Green Velvet'], 'size': 56, 'at': [600, 1060, 260], 'gira': 6},
    {'t': west, 'out': fiesta - 0.1, 'txt': ['WestBam'], 'size': 66, 'at': [690, 1180, 260], 'gira': -6},
    {'t': hell, 'out': fiesta - 0.05, 'txt': ['DJ Hell'], 'size': 72, 'at': [590, 1300, 260], 'gira': 4},
    {'t': era + 0.02, 'out': eso + 0.1, 'txt': ['2000'], 'size': 130, 'at': [20, 350, -240]},
    {'t': era + 0.55, 'out': eso + 0.1, 'txt': ['2026'], 'size': 130, 'at': [1060, 350, -240]},
]
warp = {
    'type': 'warp', 'x': 0, 'y': 0, 'enter': 'none', 'bpm': R['bpm'], 'rests': [[R['break'], R['drop']]], 'actos': actos, 'tomas': tomas,
    'brincos': [[round(GOLPE - 0.3, 3), 0.78, 215]],
    'epoca': [[0, 1, 1], [CRUCE, 0, 0], [round(GOLPE, 3), 1, 1], [round(era - 0.12, 3), 0, 1], [round(eso + 0.05, 3), 1, 1], [round(tu, 3), 0, 1], [round(FIN - 0.7, 3), 1, 1]],
    'tuerce': [[0, 0], [CRUCE - 0.01, 0], [CRUCE, 26], [CRUCE + 1.2, 0], [GOLPE - 1.3, 0], [GOLPE, 34], [GOLPE + 0.01, -30], [GOLPE + 0.85, 0]],
    'canas': [[0, True], [CRUCE, False], [round(GOLPE, 3), True]],
    'volante': [[0, 'bolsa'], [round(nov - 0.42, 3), 'cae'], [round(nov + 0.93, 3), 'piso'], [round(pero + 0.42, 3), 'mano'], [CRUCE, 'no'], [round(GOLPE, 3), 'bolsa'], [round(revisa + 0.45, 3), 'izq'], [round(FIN - 0.45, 3), 'bolsa']],
    'boleto': [round(denov - 0.55, 3), round(FIN - 0.6, 3)],
    'disco': [disco, round(fiesta - 0.1, 3)],
    'letreros': letreros,
    'animos': [[0, 'feliz', 0, 0], [round(nov + 0.2, 3), 'sorpresa', 0.4, 0.6], [5.6, 'feliz', 0, 0], [round(pero + 0.5, 3), 'sorpresa', 0, 0], [CRUCE, 'feliz', 0, 0], [round(fiesta, 3), 'duda', 0.8, 0], [round(escena, 3), 'feliz', 0.6, 0], [round(GOLPE, 3), 'feliz', 0, 0], [round(eso, 3), 'duda', 0, 0], [round(revisa, 3), 'feliz', 0, 0]],
    'velo': [round(dice('otra'), 3), CRUCE],
    'golpe': round(GOLPE, 3), 'fin': FIN,
}
# titulares: el texto aprobado, partido donde se lee mejor (mismas palabras que la voz)
TITULARES = '''¿Fuiste al primer | Time Warp de México? | Piénsalo bien: | quizá no fue el de noviembre.
Se anunció como la primera vez | en el país: dos noches | en Expo Santa Fe, | con Sven Väth.
Pero existe un volante | que dice | «Time Warp México» | con otra fecha: | 27 de mayo del 2000.
Y hay más: | un disco alemán de ese año, | con el mismo nombre | y temas de Green Velvet, | WestBam y DJ Hell.
¿Y la fiesta? | Alguien que fue cuenta | que no se llenó: | la escena era muy joven.
26 años después, | el nombre regresó en grande. | ¿Era el mismo festival? | Eso sigue sin confirmarse.
Así que revisa tus cajones: | ¿tú estuviste en la del 2000 | o en la de noviembre?'''
suelta = lambda s: s.lower().strip('¿?¡!.,;:«»')
dicho = iter(W)
for renglon in TITULARES.split('\n'):
    for tira in renglon.split(' | '):
        for i, x in enumerate(tira.split()):
            w = next(dicho)
            assert suelta(w['word']) == suelta(x), (w['word'], x)
            w['word'] = x
            if i == 0:
                w['salto'] = True
assert next(dicho, None) is None
CLAVE = {
    'gancho': ['primer', 'time', 'warp', 'noviembre'], 'anuncio': ['primera', 'vez', 'expo', 'santa', 'fe', 'sven', 'väth'], 'volante': ['volante', 'otra', 'fecha', '27', 'mayo', '2000'],
    'disco': ['disco', 'alemán', 'mismo', 'nombre'], 'solo': ['fiesta', 'no', 'llenó'], 'regreso': ['26', 'años', 'mismo', 'festival', 'sin', 'confirmarse'], 'cierre': ['cajones', 'dos', '2000', 'noviembre'],
}
# el color de cada noche lo pone la capa (cambia justo en el golpe); el fondo de la escena se queda neutro
GLOW = '#2a1f6a'
hit = lambda t, f, v=0.7: (t, {'file': f, 'vol': v, 'dur': 1.5})
SONIDOS = [
    hit(nov - 0.42, 'swish', 0.6), hit(5.35, 'zoom-out', 0.7), hit(dice('primera'), 'pop', 0.7), hit(expo, 'pop', 0.6), hit(pero - 0.42, 'swish', 0.7), hit(pero + 0.42, 'swish', 0.6),
    hit(CRUCE - 0.7, 'zoom-in', 0.9), hit(disco, 'pop', 0.7), hit(green, 'swish', 0.6), hit(west, 'swish', 0.6), hit(hell, 'swish', 0.6), hit(fiesta - 0.1, 'swish', 0.7),
    hit(GOLPE, 'impacto', 0.8), hit(era, 'pop', 0.6), hit(era + 0.55, 'pop', 0.6), hit(revisa + 0.45, 'swish', 0.6), hit(denov - 0.55, 'swish', 0.6),
]
GOLPES = [(quiza, 10, 0.03), (fecha, 14, 0.03), (GOLPE, 30, 0.07), (sin, 10, 0.03)]
inicio = [round(R['scenes'][s] * T * FPS) / FPS for s in ORDEN] + [FIN]
escenas = []
for i, s in enumerate(ORDEN):
    a, z = inicio[i], inicio[i + 1]
    ws = [{'word': w['word'], 'start': round(max(0, w['start'] - a), 3), 'end': round(w['end'] - a, 3), **({'salto': True} if w.get('salto') else {})} for w in W if w['scene'] == s]
    dentro = lambda t: a - 1e-6 <= t < z - 1e-6
    escenas.append({
        'id': f'warp-{s}', 'duration': round(z - a, 4), 'transition': 'cut', 'narration': ' '.join(w['word'] for w in ws), 'captionKeywords': CLAVE[s], 'captionWords': ws,
        'bg': {'type': 'space', 'glow': GLOW, 'glowY': 1000},
        'kicks': [{'at': round(t - a, 3), 'shake': k, 'zoom': q, 'dur': 0.5} for t, k, q in GOLPES if dentro(t)],
        'hits': [{'at': round(t - a, 3), **h} for t, h in SONIDOS if dentro(t)],
        'layers': [{**warp, 't0': round(a, 4)}],
    })
video = {
    'title': '¿Fuiste al primer Time Warp de México?', 'fps': FPS, 'bpm': R['bpm'], 'beatRests': [[R['break'], R['drop']]], 'grain': 0.05, 'sfx': True, 'sfxVolume': 0.28, 'sfxPack': 'neon',
    'voiceover': 'audio/time-warp.mp3', 'music': 'audio/time-warp-musica.mp3', 'musicVolume': 1, 'captions': {'mode': 'title', 'y': 236, 'size': 78},
    'cover': {'kicker': 'Time Warp México', 'kickerSize': 78, 'lines': [[['¿Estuviste en', None]], [['la del 2000?', '#dcff2e']]], 'at': 1.0,
              'scene': {'id': 'warp-portada', 'duration': 3, 'bg': {'type': 'space', 'glow': '#7a2bff', 'glowY': 1000},
                        'layers': [{**warp, 't0': round(denov + 0.75 - 1, 3), 'tomas': [{'t': 0, 'yaw': 0, 'pitch': 7, 'zoom': 0.8, 'to': [540, 760, -120]}]}]}},
    'scenes': escenas,
}
json.dump(video, open(RAIZ / 'videos/time-warp.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(f'{FIN:.2f} s', dict(zip(ORDEN, [round(x, 2) for x in inicio])))
