"""«¿Odias a la gente parada detrás del DJ?» (Frecuencia Lab): una sola cabina y la misma escena contada dos veces; el DJ la regresa con el plato.
Lee videos/black-coffee.timing.json (scripts/black-coffee-audio.py). Uso: python3 scripts/black-coffee.py  →  videos/black-coffee.json

Todos menos el DJ viven en otro reloj: 0–23 = lo que se ve en el video viral, 100+t = la versión de producción, 200+t = el remate.
"""
import json
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
R = json.load(open(RAIZ / 'videos/black-coffee.timing.json'))
T, FPS, W = 60 / R['bpm'], 30, R['words']
FIN = R['beats'] * T
ORDEN = ['gancho', 'dubai', 'usb', 'codo', 'internet', 'regresa', 'otra', 'duda', 'regla', 'cierre']
suelta = lambda s: s.lower().strip('¿?¡!.,;:«»')


def dice(txt, n=0):
    return [w for w in W if suelta(w['word']) == txt][n]['start']


def junta(lista, hasta, t, **mas):
    """estado completo de un personaje en el segundo `hasta` de su reloj, para arrancar desde ahí en `t`"""
    e = {}
    for k in lista:
        if k['t'] <= hasta:
            e.update(k)
    e.update(mas)
    e.update(t=t, dur=0)
    return e


black, d26, jake, dos, noq = dice('black'), dice('26'), dice('jake'), dice('dos'), dice('noquearan')
estira, segun, hace, arranca, usb_ = dice('estira'), dice('según'), dice('hace'), dice('arranca'), dice('usb')
llega, llevan, internet, corr = dice('llega'), dice('llevan'), dice('internet'), dice('corrieron')
pero, segun2, nadie, paso, acomp, pid, trago = dice('pero'), dice('según', 1), dice('nadie'), dice('pasó', 1), dice('acompañaron'), dice('pidieron'), dice('trago')
quien, ninguno, cabina, mira, no, tu, que = dice('quién'), dice('ninguno'), dice('cabina', 1), dice('mira', 1), dice('no', 0), dice('tú'), dice('qué')
FRENA, ATRAS, SALE = 23.25, 23.45, 24.95  # el plato se detiene, regresa, y salimos en la otra versión

# ------------------------------------------------------------------ el DJ (reloj del video)
gorra = [
    {'t': 0, 'izq': [-205, 34], 'der': [150, 96], 'codoD': 60, 'giro': 0.1, 'mira': [0.7, 0.1], 'enojo': 0.8, 'sonrisa': -0.8, 'ojos': 0.34, 'tipoI': 'palma', 'tipoD': 'palma', 'baile': 0.5},
    {'t': 0.75, 'giro': 0.8, 'mira': [1, 0]}, {'t': 1.45, 'giro': -0.8, 'mira': [-1, 0]},
    {'t': 2.35, 'giro': 0, 'mira': [0, 0], 'enojo': 0.25, 'sonrisa': -0.3, 'ojos': 0.2, 'baile': 1, 'izq': [-60, 46]},
    {'t': black, 'izq': [-205, 34], 'sonrisa': 0.5, 'enojo': 0, 'mira': [0, 0.5]},
    {'t': d26, 'izq': [-60, 46], 'giro': -0.2, 'mira': [0, 0.9]}, {'t': 5.6, 'izq': [-205, 34]},
    {'t': jake + 0.5, 'giro': 0.7, 'mira': [1, 0.1], 'sonrisa': 0.1}, {'t': dos, 'giro': -0.1, 'mira': [0, 0.9]},
    {'t': estira + 0.2, 'izq': [-60, 46], 'giro': -0.35, 'mira': [-0.5, 0.8], 'sonrisa': 0.3},
    {'t': arranca - 0.1, 'giro': 0.3, 'mira': [0.9, 0.6], 'sonrisa': -0.2, 'ojos': 0.1, 'baile': 0.2},
    {'t': usb_ + 0.35, 'dur': 0.22, 'giro': 0.85, 'mira': [1, 0.2], 'enojo': 0.55, 'sonrisa': -0.8, 'ojos': 0.3, 'izq': [-205, 34]},
    {'t': llega - 0.05, 'giro': 0.5, 'mira': [1, -0.4], 'ojos': 0.15, 'enojo': 0.4, 'sonrisa': -0.4},  # solo voltea: no se sabe quién llamó a seguridad
    {'t': llevan + 0.1, 'mira': [1, 0]},
    {'t': internet + 0.3, 'giro': 0, 'mira': [0, 0.8], 'enojo': 0.4, 'baile': 0.6}, {'t': corr, 'giro': 0.7, 'mira': [1, 0]},
    # regresa el video: mano al plato y a girar
    {'t': pero - 0.1, 'giro': 0, 'mira': [0, 0], 'enojo': 0, 'sonrisa': 0.6, 'ojos': 0.2, 'izq': [-236, 26], 'codoI': 50, 'baile': 0},
    {'t': 23.05, 'giro': -0.5, 'mira': [-0.9, 0.9], 'izq': [-300, 30]}, {'t': ATRAS, 'dur': 0.5, 'izq': [-170, 40]}, {'t': 24.1, 'dur': 0.5, 'izq': [-300, 30]},
    {'t': SALE, 'izq': [-205, 34], 'codoI': 40, 'giro': 0.3, 'mira': [0.8, 0.4], 'sonrisa': 0.7, 'baile': 1},
    {'t': paso - 0.1, 'giro': 0.8, 'mira': [1, 0], 'sonrisa': 1, 'abre': 0.5, 'izq': [70, -190], 'tipoI': 'puño', 'codoI': 110, 'baile': 0.2},
    {'t': paso + 0.32, 'dur': 0.16, 'izq': [124, -292]}, {'t': acomp - 0.12, 'dur': 0.2, 'izq': [70, -120]}, {'t': acomp + 0.1, 'izq': [-190, -330], 'tipoI': 'paz', 'codoI': 40, 'abre': 0.2}, {'t': pid, 'izq': [-205, 34], 'tipoI': 'palma', 'giro': 0, 'mira': [0, 0.8], 'baile': 1, 'abre': 0},
    # los dos callados
    {'t': quien - 0.05, 'dur': 0, 'izq': [-205, 34], 'tipoI': 'palma', 'codoI': 40, 'giro': 0.75, 'mira': [1, 0], 'sonrisa': -0.2, 'ojos': 0.3, 'baile': 0},
    {'t': 34.0, 'giro': 0, 'mira': [0, 0]}, {'t': ninguno + 0.1, 'giro': -0.8, 'mira': [-1, -0.6], 'sonrisa': 0}, {'t': 36.0, 'giro': 0, 'mira': [0, 0]},
    {'t': cabina - 0.3, 'izq': [-205, 34], 'tipoI': 'palma', 'codoI': 40, 'mira': [0, 0.9], 'ojos': 0.2, 'baile': 0.6},
    {'t': mira + 0.1, 'giro': 0.35, 'mira': [1, 0.3], 'sonrisa': -0.3, 'baile': 0},
    {'t': no - 0.06, 'dur': 0.16, 'izq': [236, -96], 'codoI': 30, 'giro': 0.85, 'mira': [1, 0.1], 'enojo': 1, 'sonrisa': -1, 'inclina': 4, 'ojos': 0.3},
    {'t': tu - 0.05, 'izq': [-300, -60], 'inclina': 0, 'giro': 0, 'mira': [0, 0], 'enojo': 0, 'cejas': 1, 'sonrisa': -0.3, 'ojos': 0.1, 'codoI': 40, 'ladea': 6},
    {'t': 42.2, 'giro': 0.8, 'mira': [1, 0], 'ladea': 0, 'izq': [-205, 34], 'sonrisa': 0.2},
    {'t': 43.3, 'giro': 0.1, 'mira': [0.7, 0.1], 'enojo': 0.8, 'sonrisa': -0.8, 'ojos': 0.34, 'baile': 0.5},
]
# ------------------------------------------------------------------ Jake Paul
r1 = [
    {'t': 0, 'x': 1250, 'izq': [-150, -300], 'der': [180, -430], 'tipoI': 'paz', 'tipoD': 'palma', 'sonrisa': 1, 'abre': 0.8, 'giro': -0.4, 'mira': [-0.6, 0]},
    {'t': jake - 0.25, 'x': 330, 'dur': 0.75}, {'t': jake + 0.75, 'giro': 0, 'mira': [0, 0], 'der': [200, -340]}, {'t': jake + 1.15, 'der': [180, -440]},
    {'t': dos, 'giro': 0.2, 'mira': [0, 0], 'der': [150, -60], 'tipoD': 'puño', 'izq': [-150, -60], 'tipoI': 'puño', 'abre': 0.15, 'baile': 0.3},
    {'t': noq - 0.35, 'mareo': 1, 'der': [66, -250], 'tipoD': 'palma', 'codoD': 110, 'giro': -0.2, 'ladea': 9, 'cejas': 1, 'sonrisa': -0.2, 'mira': [0, -0.8]},
    {'t': estira - 0.25, 'mareo': 0, 'ladea': 0, 'cejas': 0.4, 'sonrisa': 1, 'abre': 0.1, 'giro': -0.5, 'mira': [-0.4, 1], 'der': [150, -150], 'codoD': 60, 'izq': [-130, -120], 'baile': 0, 'guantesX': 95},
    {'t': estira + 0.35, 'dur': 1.1, 'der': [-60, -145], 'tipoD': 'palma', 'inclina': -4, 'codoD': 70}, {'t': segun, 'mira': [-1, 0], 'giro': -0.8}, {'t': segun + 0.6, 'mira': [-0.4, 1], 'giro': -0.4},
    {'t': hace - 0.1, 'der': [-84, -78], 'tipoD': 'puño', 'cejas': 0.9},
    {'t': arranca, 'dur': 0.18, 'der': [-66, -100], 'inclina': 4, 'abre': 0.6}, {'t': arranca + 0.3, 'dur': 0.14, 'der': [-84, -78], 'inclina': -2}, {'t': usb_, 'dur': 0.18, 'der': [-62, -106], 'inclina': 6, 'abre': 0.9},
    {'t': usb_ + 0.42, 'guantesX': 0, 'der': [160, -380], 'tipoD': 'palma', 'izq': [-150, -330], 'tipoI': 'palma', 'inclina': 0, 'abre': 1, 'giro': -0.2, 'mira': [-0.6, 0], 'cejas': 0.6},
    {'t': llega + 0.25, 'giro': 0.85, 'mira': [1, -0.4], 'abre': 0.3, 'sonrisa': -0.3, 'cejas': 1, 'der': [120, -110], 'tipoD': 'puño', 'codoD': 60},
    {'t': llevan - 0.2, 'der': [150, -90]}, {'t': llevan, 'x': 520, 'dur': 1.3, 'giro': -0.6, 'mira': [-1, 0], 'izq': [-190, -330]},
    {'t': corr - 0.15, 'y': -120, 'dur': 0.3, 'abre': 1, 'giro': 0, 'mira': [0, 0], 'izq': [-230, -470], 'der': [220, -470], 'tipoD': 'palma', 'ladea': -8}, {'t': corr + 0.35, 'x': 1300, 'dur': 1.3, 'inclina': 10},
]
INICIO = {'x': 330, 'y': 0, 'inclina': 0, 'ladea': 0, 'mareo': 0, 'cejas': 0, 'giro': -0.4, 'mira': [-0.8, 0], 'sonrisa': 1, 'abre': 0.5, 'der': [180, -400], 'tipoD': 'palma', 'izq': [-150, -60], 'tipoI': 'puño', 'codoD': 50, 'baile': 1}
rubio = r1 + [
    junta(r1, 0, 100 + SALE - 0.02, **INICIO),
    {'t': 100 + nadie, 'der': [190, -250], 'giro': 0.4, 'mira': [0.8, 0]},
    {'t': 100 + paso - 0.1, 'giro': -0.8, 'mira': [-1, 0], 'izq': [-120, -190], 'tipoI': 'puño', 'codoI': 50, 'abre': 0.7, 'baile': 0.2}, {'t': 100 + paso + 0.32, 'dur': 0.16, 'izq': [-150, -300]},
    {'t': 100 + acomp, 'izq': [-190, -340], 'tipoI': 'paz', 'giro': -0.5, 'der': [130, -80]}, {'t': 100 + acomp + 0.25, 'x': 600, 'dur': 1.4},
    {'t': 100 + pid - 0.1, 'giro': 0.6, 'mira': [1, 0], 'izq': [-150, -120], 'tipoI': 'puño', 'cejas': 0.8},
    {'t': 100 + trago - 0.2, 'trae': 'vaso', 'der': [150, -270], 'tipoD': 'puño', 'codoD': 70, 'dur': 0.25, 'giro': 0.2, 'mira': [0.9, 0.2], 'abre': 1},
    {'t': 100 + trago + 0.45, 'giro': 0, 'mira': [0, 0], 'der': [150, -310]},
    # callados
    junta(r1, 0, 200 + quien - 0.05, **{**INICIO, 'izq': [80, -76], 'der': [-70, -100], 'tipoD': 'puño', 'codoI': 120, 'codoD': 120, 'giro': -0.75, 'mira': [-1, 0], 'sonrisa': -0.2, 'abre': 0, 'baile': 0}),
    {'t': 234.1, 'giro': 0, 'mira': [0, 0], 'cejas': 0.8}, {'t': 200 + ninguno + 0.25, 'giro': 0.8, 'mira': [1, -0.8], 'abre': 0.13, 'sonrisa': 0.1}, {'t': 236.0, 'giro': 0, 'mira': [0, 0], 'abre': 0},
    {'t': 236.1, 'x': 312, 'dur': 0.14, 'giro': 0.7, 'mira': [1, 0]}, {'t': 236.24, 'x': 900, 'dur': 0.9, 'baile': 1}, {'t': 237.4, 'x': 1700, 'dur': 0},
]
seguridad = [
    {'t': 0, 'x': 1300, 'baile': 0, 'sonrisa': -0.6, 'giro': -0.6, 'izq': [-220, -60], 'der': [215, -20]},
    {'t': llega - 0.1, 'x': 640, 'dur': 0.5}, {'t': llevan - 0.35, 'izq': [-190, -110], 'giro': -0.4}, {'t': llevan, 'x': 830, 'dur': 1.3, 'giro': 0.5},
    {'t': corr - 0.15, 'dur': 0.3, 'izq': [-250, -300], 'abre': 0.4}, {'t': corr + 0.35, 'x': 1610, 'dur': 1.3},
    {'t': 100, 'x': 1700, 'y': 0, 'dur': 0, 'abre': 0, 'izq': [-220, -60]}, {'t': 241.15, 'x': 720, 'dur': 0.6, 'giro': -0.6}, {'t': 241.95, 'izq': [-290, -290], 'dur': 0.3}, {'t': 242.4, 'x': 1620, 'dur': 0.7, 'giro': 0.4},
]
produccion = [
    {'t': 0, 'x': 1700, 'baile': 0.6, 'sonrisa': 1, 'abre': 0.3, 'giro': -0.4, 'izq': [-130, -80], 'der': [140, -90]},
    {'t': 100 + SALE - 0.02, 'x': 1300, 'dur': 0}, {'t': 100 + SALE, 'x': 660, 'dur': 0.4}, {'t': 100 + segun2 + 0.4, 'giro': 0, 'mira': [0, 0], 'der': [150, -250], 'tipoD': 'palma'},
    {'t': 100 + nadie - 0.12, 'der': [120, -330], 'tipoD': 'dedo', 'ladea': 6, 'abre': 0.1, 'cejas': 0.8, 'baile': 0}, {'t': 100 + nadie + 0.15, 'der': [185, -330], 'dur': 0.2, 'ladea': -6}, {'t': 100 + nadie + 0.4, 'der': [120, -330], 'dur': 0.2, 'ladea': 6}, {'t': 100 + nadie + 0.65, 'der': [185, -330], 'dur': 0.2, 'ladea': -4},
    {'t': 100 + paso, 'der': [140, -90], 'tipoD': 'puño', 'giro': -0.7, 'mira': [-1, 0], 'abre': 0.5, 'ladea': 0},
    {'t': 100 + acomp, 'izq': [-215, -140], 'tipoI': 'palma', 'codoI': -10}, {'t': 100 + acomp + 0.25, 'x': 900, 'dur': 1.4},
    {'t': 100 + pid - 0.1, 'izq': [-150, -80], 'codoI': 40}, {'t': 100 + trago, 'der': [150, -390], 'tipoD': 'palma', 'abre': 0.9}, {'t': 200, 'x': 1700, 'dur': 0},
]
peludo = [
    {'t': 0, 'x': -330, 'y': -10, 'cel': True, 'animo': 'feliz', 'mira': [1, 0]}, {'t': usb_ + 0.4, 'animo': 'sorpresa'}, {'t': llevan, 'animo': 'duda'}, {'t': corr, 'animo': 'sorpresa'},
    {'t': 100, 'animo': 'feliz', 'dur': 0}, {'t': 200 + quien - 0.05, 'x': 420, 'y': 800, 'dur': 0, 'cel': True, 'mira': [0, 0]},
    {'t': 236.7, 'y': 0, 'dur': 0.4}, {'t': 200 + mira - 0.05, 'mira': [-0.8, 1], 'ladea': -6}, {'t': 200 + mira + 0.25, 'pata': [250, -62], 'estira': 1, 'dur': 0.35},
    {'t': 200 + no, 'animo': 'sorpresa', 'mira': [-1, -0.2], 'ladea': 4, 'pata': [272, -310], 'dur': 0.15}, {'t': 200 + tu - 0.05, 'estira': 0, 'dur': 0.3}, {'t': 239.5, 'mira': [0, 0]}, {'t': 200 + que, 'ladea': 0, 'animo': 'duda', 'dur': 0.3},
    {'t': 241.95, 'mira': [1, -0.8], 'animo': 'sorpresa'}, {'t': 242.15, 'y': -120, 'dur': 0.3}, {'t': 242.4, 'x': 1250, 'dur': 0.7, 'ladea': 10}, {'t': 243.15, 'x': -330, 'y': 800, 'ladea': 0, 'dur': 0}, {'t': 243.3, 'y': -10, 'animo': 'feliz', 'mira': [1, 0], 'dur': 0.4},
]
for lista in (gorra, rubio, seguridad, produccion, peludo):
    lista.sort(key=lambda k: k['t'])
reloj = [[0, 0], [FRENA, FRENA], [23.75, 22.3], [24.93, 8.2], [24.94, 124.94], [quien - 0.06, 100 + quien - 0.06], [quien - 0.05, 200 + quien - 0.05], [FIN, 200 + FIN]]

# ------------------------------------------------------------------ cámara: encuadre por lo que se está contando
tomas = [
    {'t': 0, 'x': 0, 'y': -215, 'zoom': 2.0}, {'t': 0.45, 'x': 0, 'y': -100, 'zoom': 0.98, 'dur': 1.5}, {'t': 2.3, 'x': 0, 'y': -175, 'zoom': 1.5, 'dur': 0.7}, {'t': black, 'zoom': 1.62, 'dur': 1.0},
    {'t': d26 - 0.2, 'x': -300, 'y': -330, 'zoom': 0.92, 'dur': 0.55}, {'t': 5.2, 'x': -200, 'zoom': 0.98, 'dur': 1.3},
    {'t': jake - 0.3, 'x': 175, 'y': -130, 'zoom': 1.2, 'dur': 0.6}, {'t': dos - 0.15, 'x': 320, 'y': -245, 'zoom': 2.05, 'dur': 0.45}, {'t': dos + 0.5, 'zoom': 2.2, 'dur': 1.5},
    {'t': estira - 0.2, 'x': 215, 'y': -200, 'zoom': 1.75, 'dur': 0.6}, {'t': segun, 'x': 235, 'y': -222, 'zoom': 1.9, 'dur': 1.4}, {'t': arranca - 0.1, 'zoom': 1.95, 'y': -205, 'dur': 0.9},
    {'t': usb_ + 0.4, 'x': 110, 'y': -232, 'zoom': 2.15, 'dur': 0.3},
    {'t': llega - 0.12, 'x': 390, 'y': -160, 'zoom': 1.2, 'dur': 0.4}, {'t': llevan, 'x': 680, 'y': -170, 'zoom': 1.25, 'dur': 1.3},
    {'t': internet - 0.15, 'x': 230, 'y': -110, 'zoom': 0.92, 'dur': 0.6}, {'t': corr - 0.15, 'x': 420, 'y': -235, 'zoom': 1.25, 'dur': 0.3}, {'t': corr + 0.5, 'x': 640, 'dur': 0.9},
    {'t': pero - 0.25, 'x': -130, 'y': -160, 'zoom': 1.65, 'dur': 0.5}, {'t': 23.0, 'x': -140, 'y': -190, 'zoom': 2.4, 'dur': 0.4, 'curva': 'entra'}, {'t': 23.6, 'x': 330, 'y': -140, 'zoom': 1.0, 'dur': 0.45, 'curva': 'sale'}, {'t': SALE, 'zoom': 1.12, 'dur': 1.2},
    {'t': nadie - 0.25, 'x': 610, 'y': -230, 'zoom': 1.95, 'dur': 0.4}, {'t': paso - 0.2, 'x': 165, 'y': -215, 'zoom': 1.85, 'dur': 0.4}, {'t': acomp, 'x': 560, 'y': -160, 'zoom': 1.2, 'dur': 1.2}, {'t': pid + 0.1, 'x': 690, 'y': -230, 'zoom': 1.8, 'dur': 0.7},
    {'t': quien - 0.05, 'x': 165, 'y': -160, 'zoom': 1.5, 'dur': 0}, {'t': quien + 0.1, 'zoom': 1.62, 'y': -175, 'dur': 3.3},
    {'t': 36.25, 'x': 190, 'y': -165, 'zoom': 1.45, 'dur': 0.7}, {'t': mira + 0.1, 'x': 220, 'y': -175, 'zoom': 1.6, 'dur': 0.6}, {'t': no - 0.02, 'x': 222, 'y': -205, 'zoom': 1.75, 'dur': 0.18}, {'t': 38.6, 'zoom': 1.84, 'dur': 1.2},
    {'t': tu - 0.3, 'x': 90, 'y': -110, 'zoom': 1.06, 'dur': 0.55}, {'t': 41.1, 'x': 370, 'zoom': 0.95, 'dur': 0.7}, {'t': 43.05, 'x': 0, 'y': -215, 'zoom': 2.0, 'dur': 0.85},
]
cabina_ = {
    'type': 'cabina', 'x': 0, 'y': 0, 'enter': 'none', 'bpm': R['bpm'], 'rests': [[R['duda'], 73], [R['toca'], R['cierre']]], 'celulares': True,
    'actos': {'gorra': gorra, 'rubio': rubio, 'seguridad': seguridad, 'produccion': produccion}, 'peludo': peludo, 'reloj': reloj, 'tomas': tomas,
    'usb': [{'t': 0, 'jala': 0}, {'t': arranca, 'jala': 1, 'dur': 0.16}, {'t': arranca + 0.3, 'jala': 0, 'dur': 0.12}, {'t': usb_, 'jala': 1.3, 'dur': 0.16}, {'t': usb_ + 0.38, 'jala': 0, 'dur': 0.12}],
    'plato': [[0, 0], [22.9, 11.4], [ATRAS, 11.4], [SALE, 6.4], [25.1, 6.4], [FIN, 15.9]],
    'llena': [{'t': 0, 'k': 0.3}, {'t': 0.15, 'k': 1.13, 'dur': 1.9}, {'t': 43.1, 'k': 0.3, 'dur': 0.8}],
    'luz': [{'t': 0, 'color': '#ff5a6e', 'k': 0}, {'t': internet, 'color': '#ff5a6e', 'k': 0.5, 'dur': 0.5}, {'t': corr, 'color': '#ff4a62', 'k': 0.75, 'dur': 0.15}, {'t': pero - 0.1, 'k': 0.35}, {'t': 23.4, 'color': '#9a86ff', 'k': 0.7}, {'t': SALE - 0.3, 'color': '#ffd27a', 'k': 0.7}, {'t': quien - 0.05, 'k': 0, 'dur': 0}],
    'mitad': [{'t': 0, 'k': 0}, {'t': quien - 0.05, 'k': 1, 'dur': 0.15}, {'t': 36.2, 'k': 0, 'dur': 0.35}],
    'placas': [
        {'t': black - 0.05, 'hasta': d26 - 0.15, 'txt': 'BLACK COFFEE', 'x': 0, 'y': 170}, {'t': d26 + 0.1, 'hasta': jake - 0.25, 'txt': '26 DIC · DUBÁI', 'x': -200, 'y': -640, 'tam': 50},
        {'t': jake + 0.1, 'hasta': dos - 0.2, 'txt': 'JAKE PAUL', 'x': 330, 'y': 190}, {'t': noq - 0.25, 'hasta': estira - 0.25, 'txt': 'NOCAUT · 24 DIC', 'x': 320, 'y': -26},
        {'t': segun, 'hasta': hace - 0.05, 'txt': 'SEGÚN REPORTES', 'x': 225, 'y': 44, 'tam': 40}, {'t': hace - 0.05, 'hasta': usb_ + 0.4, 'txt': 'SEGÚN REPORTES: FINGE', 'x': 225, 'y': 44, 'tam': 38},
        {'t': internet + 0.2, 'hasta': corr - 0.15, 'txt': 'VERSIÓN 1: INTERNET', 'x': 270, 'y': 190, 'tono': 'rojo', 'tam': 40}, {'t': corr - 0.15, 'hasta': pero - 0.25, 'txt': 'VERSIÓN 1: INTERNET', 'x': 420, 'y': 190, 'tono': 'rojo', 'tam': 40}, {'t': segun2 - 0.05, 'hasta': nadie - 0.1, 'txt': 'VERSIÓN 2: PRODUCCIÓN', 'x': 330, 'y': 190, 'tono': 'oro', 'tam': 38}, {'t': paso, 'hasta': acomp, 'txt': 'SEGÚN PRODUCCIÓN', 'x': 165, 'y': 50, 'tono': 'oro', 'tam': 36},
    ],
    'chispas': [{'t': arranca, 'x': 236, 'y': -60, 'r': 100}, {'t': usb_, 'x': 236, 'y': -60, 'r': 110}, {'t': paso + 0.44, 'x': 152, 'y': -310, 'r': 58}, {'t': no + 0.04, 'x': 226, 'y': -80, 'r': 130}]
    + [{'t': internet + 0.25 + i * 0.42, 'x': x, 'y': y, 'r': 60} for i, (x, y) in enumerate([(-250, -470), (430, -500), (90, -520), (560, -440)])],
}
# --------------------------------------------------------------- subtítulos: como se leen, un renglón por escena; cada tira entra junta
RENGLONES = """¿Odias a la gente | parada detrás del DJ? | Mira lo que pasó | con Black Coffee.
26 de diciembre, | Dubái. | Jake Paul se mete | a su cabina, | dos días después | de que lo noquearan.
Estira la mano | hacia el equipo y, | según reportes, | hace como | que le arranca | la USB.
Llega seguridad, | y se lo llevan | del codo.
Internet dictó | sentencia: | ¡lo corrieron!
Pero regresa | el video.
Según producción | del lugar, | nadie lo corrió: | pasó a saludar, | lo acompañaron | afuera, | y hasta pidieron | un trago para él.
¿Quién tiene razón? | Hasta ahora, | ninguno de los dos | ha dicho nada.
Pero en la cabina | se mira, | y no se toca.
¿Y tú, | qué más no soportas | del backstage?"""
W[0]['word'] = '¿Odias'
# tres «y» que Whisper pegó a la pausa anterior: entran cuando suenan
for cerca, suena in ((16.8, 17.24), (30.4, 30.6), (37.7, 38.0)):
    w = min((w for w in W if suelta(w['word']) == 'y'), key=lambda w: abs(w['start'] - cerca))
    w['start'], w['end'] = suena, suena + 0.08
dicho = iter(W)
for renglon in RENGLONES.split('\n'):
    for tira in renglon.split(' | '):
        for i, x in enumerate(tira.split()):
            w = next(dicho)
            assert suelta(w['word']) == suelta(x), (w['word'], x)
            w['word'] = x
            if i == 0:
                w['salto'] = True
assert next(dicho, None) is None
CLAVE = {'gancho': ['odias', 'detrás', 'dj', 'black', 'coffee'], 'dubai': ['dubái', 'jake', 'paul', 'noquearan'], 'usb': ['mano', 'reportes', 'usb'], 'codo': ['seguridad', 'codo'], 'internet': ['internet', 'corrieron'],
         'regresa': ['regresa'], 'otra': ['producción', 'nadie', 'saludar', 'acompañaron', 'trago'], 'duda': ['razón', 'ninguno'], 'regla': ['mira', 'no', 'toca'], 'cierre': ['soportas', 'backstage']}
hit = lambda t, f, v=0.7: (t, {'file': f, 'vol': v, 'dur': 1.5})
SONIDOS = [hit(0.5, 'zoom-out', 0.5), hit(d26 - 0.2, 'swish', 0.6), hit(jake - 0.2, 'swish', 0.7), hit(noq, 'golpe', 0.6), hit(segun, 'pop', 0.5), hit(arranca, 'pop', 0.7), hit(usb_, 'pop', 0.8), hit(llega, 'impacto', 0.6), hit(internet, 'swish', 0.6),
           hit(corr - 0.1, 'impacto', 0.8), hit(segun2, 'pop', 0.6), hit(paso + 0.42, 'golpe', 0.7), hit(trago - 0.1, 'pop', 0.7), hit(36.5, 'swish', 0.6), hit(no, 'impacto', 0.7), hit(41.2, 'swish', 0.6), hit(43.0, 'zoom-in', 0.5)]
GOLPES = [(noq, 14, 0.03), (llega + 0.1, 18, 0.03), (corr - 0.1, 30, 0.05), (no, 26, 0.05)]
inicio = [round(R['scenes'][s] * T * FPS) / FPS for s in ORDEN] + [FIN]
escenas = []
for i, s in enumerate(ORDEN):
    a, z = inicio[i], inicio[i + 1]
    ws = [{'word': w['word'], 'start': round(max(0, w['start'] - a), 3), 'end': round(w['end'] - a, 3), **({'salto': True} if w.get('salto') else {})} for w in W if w['scene'] == s]
    dentro = lambda t: a - 1e-6 <= t < z - 1e-6
    escenas.append({
        'id': f'cabina-{s}', 'duration': round(z - a, 4), 'transition': 'cut', 'narration': ' '.join(w['word'] for w in ws), 'captionKeywords': CLAVE[s], 'captionWords': ws,
        'bg': {'type': 'space', 'glow': '#2a1f6a', 'glowY': 1000},
        'kicks': [{'at': round(t - a, 3), 'shake': k, 'zoom': q, 'dur': 0.5} for t, k, q in GOLPES if dentro(t)], 'hits': [{'at': round(t - a, 3), **h} for t, h in SONIDOS if dentro(t)],
        'layers': [{**cabina_, 't0': round(a, 4)}],
    })
con = lambda l, t, **k: sorted([*l, {'t': t, 'dur': 0, **k}], key=lambda x: x['t'])
portada = {**cabina_, 'actos': {**cabina_['actos'], 'gorra': con(gorra, usb_ + 0.6, giro=0.6, enojo=0.6, sonrisa=-0.6), 'rubio': con(rubio, usb_ + 0.45, cejas=-0.5, der=[142, -384], guantesX=95)},
           'peludo': con(peludo, usb_ + 0.45, x=-235), 't0': round(usb_ + 0.75 - 1, 3), 'celulares': False, 'placas': [], 'luz': [], 'chispas': [], 'tomas': [{'t': 0, 'x': 110, 'y': -325, 'zoom': 1.28}]}
video = {
    'title': '¿Odias a la gente parada detrás del DJ?', 'fps': FPS, 'bpm': R['bpm'], 'beatRests': [[R['duda'], 73], [R['toca'], R['cierre']]], 'grain': 0.05, 'sfx': True, 'sfxVolume': 0.28, 'sfxPack': 'neon',
    'voiceover': 'audio/black-coffee.mp3', 'music': 'audio/black-coffee-musica.mp3', 'musicVolume': 1, 'captions': {'mode': 'title', 'y': 236, 'size': 78},
    'cover': {'kicker': 'Black Coffee y Jake Paul', 'kickerSize': 60, 'lines': [[['¿Odias a los de', None]], [['atrás del DJ?', '#dcff2e']]], 'at': 1.0,
              'scene': {'id': 'cabina-portada', 'duration': 3, 'bg': {'type': 'space', 'glow': '#2a1f6a', 'glowY': 1000}, 'layers': [portada]}},
    'scenes': escenas,
}
json.dump(video, open(RAIZ / 'videos/black-coffee.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(f'{FIN:.2f} s', dict(zip(ORDEN, [round(x, 2) for x in inicio])))
