#!/usr/bin/env python3
"""Arma videos/day-zero.json: Day Zero, la fiesta que nació el 21 de diciembre de 2012. Estilo neon sobre house orgánico.

Los cortes caen en tiempos del track (scripts/day-zero-audio.py) y cada golpe va amarrado a una palabra. Uso: python3 scripts/day-zero.py

Datos y de dónde salen (leídos en resúmenes de búsqueda):
  - Primera edición, 21 dic 2012, Playa del Carmen: Mixmag. Anunciada de 24 horas, de las 6 p. m. del 20 a las 6:11 p. m. del 21: Resident Advisor.
    «No es un final, es un comienzo» (paráfrasis de Lazarus): LA Weekly, Reality Sandwich.
  - 21 dic 2012 = 13.0.0.0.0 en cuenta larga; el Monumento 6 de Tortuguero no anuncia el fin del mundo: lectura de Stuart, Met Museum, Smithsonian NMAI.
  - Próxima: 9 ene 2027, selva de Tulum, Lazarus cierra al amanecer: Techno Airlines, Tulum Times, EDM Tunes.
"""
import json, re

OUT = 'videos/day-zero.json'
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
S0['negro'], S0['drop'] = TIM['negro'] * T, TIM['drop'] * T   # manda la música, no la voz
ends = [S0[s[0]] for s in SCENES[1:]] + [TIM['beats'] * T]
DUR = {s[0]: e - S0[s[0]] for s, e in zip(SCENES, ends)}

caps, i = {}, 0
for sid, text, _ in SCENES:
    caps[sid] = []
    for w in text.split():
        caps[sid].append({'word': w, 'start': TIM['words'][i]['start'], 'end': TIM['words'][i]['end']})
        assert norm(w).replace('solo', 'sólo') == norm(TIM['words'][i]['word']).replace('solo', 'sólo'), (w, TIM['words'][i])
        i += 1
assert i == len(TIM['words'])


def at(sid, word, d=0.0, nth=0):
    """Segundo de la escena en que se dice `word`, más `d`."""
    return round(max(0, [w for w in caps[sid] if norm(w['word']) == word][nth]['start'] - S0[sid] + d), 2)


def beat(sid, n):
    """Segundo de la escena en que cae el tiempo `n` del track."""
    return round(n * T - S0[sid], 3)


# ---- piezas
moon = lambda x, y, size, **k: {'type': 'orb', 'seed': 'luna', 'craters': 22, 'colors': ['#fffdf2', '#ffe6b0', '#d99a5a'], 'dotColor': '#6b3a55', 'glow': '#9fa8ff',
                                'spin': 0.02, 'dot': 12, 'x': x, 'y': y, 'size': size, 'enter': 'none', **k}
sun = lambda x, y, size, **k: {'type': 'orb', 'craters': 0, 'spin': 0, 'dot': 16, 'colors': ['#fffbe0', '#ffd04a', '#ff7a2a'], 'dotColor': '#c23a2a', 'glow': '#ffb43a',
                               'x': x, 'y': y, 'size': size, 'enter': 'none', **k}
card = lambda x, y, text, t, label=None, size=64, **k: {'type': 'counter', 'x': x, 'y': y, 'to': 0, 'text': text, 'at': t, 'enter': 'snap', 'size': size,
                                                       **({'label': label} if label else {}), **k}
person = lambda x, feet, h, who, **k: {'type': 'person', 'x': x, 'y': feet - h / 2, 'h': h, 'who': who, 'enter': 'none', **k}
crowd = lambda y, h, n, **k: {'type': 'crowd', 'x': 540, 'y': y, 'count': n, 'rows': 2, 'w': 1500, 'h': h, 'enter': 'none', 'beanies': 0, **k}
ground = lambda y=1330, color='#17152f', edge='#6f69c9', **k: {'type': 'ground', 'x': 540, 'y': y, 'color': color, 'edge': edge, 'enter': 'none', **k}
DIA = {'color': '#6a2a5c', 'edge': '#ffd9a0'}
halo = lambda x, y, size, c='#ff9a3c', **k: {'type': 'halo', 'x': x, 'y': y, 'size': size, 'color': c, 'enter': 'none', **k}
# en la fiesta no hay niños
crowd = lambda y, h, n, **k: {'type': 'crowd', 'x': 540, 'y': y, 'count': n, 'rows': 2, 'w': 1500, 'h': h, 'enter': 'none', 'kids': False, **k}
jungle = lambda y=1330, **k: {'type': 'jungle', 'x': 540, 'y': y, 'enter': 'none', **k}
fronds = lambda size=430, y=1960, **k: {'type': 'fronds', 'x': 540, 'y': y, 'size': size, 'enter': 'none', 'parallax': 1.25, **k}
sky = lambda tone='jungle', **k: {'type': 'dawn', 'x': 540, 'y': 960, 'tone': tone, 'enter': 'none', **{'dur': 0.01, 'from': 1, **k}}
SELVA = {'color': '#123a3c', 'edge': '#2fc9a8'}
SELVA_DIA = {'color': '#2a5a3c', 'edge': '#ffe08a'}

# amigos (los mismos en el gancho, el drop y el cierre)
IVY = {'skin': '#c98a5b', 'hair': 'bun', 'hairColor': '#1d1524', 'outfit': 'tee', 'top': '#dcff2e', 'bottom': '#2b3dff', 'lashes': True, 'shoes': '#ff4a1f'}
TEO = {'skin': '#8a5432', 'hair': 'afro', 'hairColor': '#1d1524', 'outfit': 'shirt', 'top': '#ff4a1f', 'bottom': '#2f3350', 'shoes': '#fff1d6', 'beard': 'goatee'}
SOL = {'skin': '#e0ad82', 'hair': 'side', 'hairColor': '#8a4a1c', 'outfit': 'tee', 'top': '#8a6bff', 'bottom': '#3b3f8f', 'glasses': 'square'}
# DJ: muñeco genérico, no retrato
DJ = {'skin': '#dca273', 'hair': 'long', 'hairColor': '#3a2416', 'beard': 'full', 'outfit': 'shirt', 'top': '#19a08c', 'headphones': '#ffa51f', 'bottom': '#2f3350'}

NOCHE, MORADO, AMBAR, ROJO, VERDE = '#3a34c9', '#7a2bff', '#b3501a', '#c2182a', '#0f8f7a'
bg = lambda glow, y=1000: {'type': 'space', 'glow': glow, 'glowY': y}
drift = lambda sid, s=1.05: {'keys': [{'t': 0, 'scale': 1}, {'t': round(DUR[sid], 2), 'scale': s, 'ease': 'linear'}]}
kick = lambda t, shake=14, zoom=0.04, dur=0.5: {'at': t, 'shake': shake, 'zoom': zoom, 'dur': dur}
W2 = 2300
pueblo = lambda: {'type': 'town', 'x': 540, 'y': 1330, 'w': 1600, 'enter': 'none'}

V = {}
ac, mu = at('gancho', 'acabar'), at('gancho', 'mundo')
V['gancho'] = {'bg': bg(ROJO, 1100), 'kicks': [kick(mu, 22, 0.05)],
    'camera': {'keys': [{'t': 0, 'scale': 1.16, 'focus': [540, 900]}, {'t': 0.7, 'scale': 1, 'ease': 'settle'}, {'t': round(ac - 0.1, 2), 'scale': 1.03, 'ease': 'linear'},
                        {'t': round(ac + 0.35, 2), 'scale': 1.12, 'focus': [540, 1010], 'ease': 'settle'}, {'t': round(DUR['gancho'], 2), 'scale': 1.15, 'focus': [540, 1010], 'ease': 'linear'}]},
    'layers': [
    sky('doom'), {'type': 'meteors', 'x': 540, 'y': 1100, 'count': 8, 'enter': 'none'}, pueblo(), ground(1330, '#2a1030', '#ff8a4a'),
    {'type': 'counter', 'x': 520, 'y': 770, 'from': 9, 'to': 6, 'dur': 3, 'prefix': '00:00:0', 'size': 118, 'enter': 'none'},
    person(265, 1730, 760, SOL, pose='worry', face='worried', look=[0.5, -0.9], acts=[{'at': ac, 'face': 'surprised'}]),
    person(800, 1740, 790, TEO, pose='idle', face='surprised', look=[-0.4, -0.9], acts=[{'at': ac, 'pose': 'worry', 'face': 'worried', 'look': [-0.8, 0]}]),
    person(535, 1840, 860, IVY, pose='point-up', face='surprised', look=[0.2, -1], acts=[{'at': ac, 'pose': 'worry', 'face': 'worried', 'look': [0.7, 0]}]),
    {'type': 'light', 'x': 540, 'y': 1050, 'size': 1500, 'color': '#ff5a24', 'power': 0.14, 'enter': 'none'}]}

rm, dj, es = at('fiesta', 'riviera'), at('fiesta', 'dj'), at('fiesta', 'esperarlo')
V['fiesta'] = {'transition': 'travel-right', 'bg': bg(VERDE, 1050), 'kicks': [kick(at('fiesta', 'fiesta'), 16, 0.04)],
    'camera': {'keys': [{'t': 0, 'scale': 1}, {'t': round(dj - 0.15, 2), 'scale': 1.05, 'ease': 'linear'}, {'t': round(dj + 0.3, 2), 'scale': 1.3, 'focus': [520, 1000], 'ease': 'settle'},
                        {'t': round(es - 0.1, 2), 'scale': 1.34, 'focus': [520, 1000], 'ease': 'linear'}, {'t': round(es + 0.35, 2), 'scale': 1.08, 'focus': [520, 940], 'ease': 'pull'}, {'t': round(DUR['fiesta'], 2), 'scale': 1.1, 'focus': [520, 930], 'ease': 'linear'}]},
    'layers': [
    jungle(1330), ground(1330, **SELVA),
    person(520, 1290, 620, DJ, face='happy', dance='groove', look=[0, 0.4], acts=[{'at': dj, 'pose': 'wave', 'face': 'grin', 'look': [0, 0]}, {'at': round(dj + 1.1, 2), 'pose': 'idle', 'look': [0.3, 0.4]}, {'at': es, 'pose': 'point-up', 'face': 'grin', 'look': [0.5, -0.9]}]),
    {'type': 'booth', 'x': 520, 'y': 1100, 'w': 720, 'enter': 'none'},
    crowd(1790, 500, 16, dance='groove', pose='idle', face='grin', dim=0.8, dances=[{'at': es, 'dance': 'jump'}]),
    card(520, 625, 'Riviera Maya', rm, size=84, exitAt=round(dj - 0.1, 2), exit='fade'), fronds()]}

de, ma, pr = at('fecha', 'decían', -0.25), at('fecha', 'mayas'), at('fecha', 'predicho')
V['fecha'] = {'transition': 'travel-left', 'bg': bg(ROJO, 1000), 'kicks': [kick(at('fecha', '2012'), 18, 0.05), kick(pr, 16, 0.04)],
    'camera': {'keys': [{'t': 0, 'x': 0, 'scale': 1}, {'t': de, 'x': -20, 'scale': 1.06, 'ease': 'linear'}, {'t': round(de + 0.33, 2), 'x': -W2, 'scale': 1, 'ease': 'whip'}, {'t': round(DUR['fecha'], 2), 'x': -W2, 'scale': 1.08, 'ease': 'linear'}]},
    'hits': [{'at': de, 'file': 'swish', 'vol': 0.8}], 'layers': [
    sky('doom'), {**sky('doom'), 'x': 540 + W2}, {'type': 'meteors', 'x': 540, 'y': 1000, 'count': 5, 'enter': 'none'},
    {'type': 'calendar', 'x': 520, 'y': 930, 'w': 640, 'top': 'DICIEMBRE', 'from': 15, 'to': 21, 'dur': 0.6, 'enter': 'none'},
    card(520, 1410, '2012', at('fecha', '2012'), size=150),
    ground(1400, '#2a1030', '#ff8a4a', x=540 + W2), {'type': 'tv', 'x': 520 + W2, 'y': 840, 'w': 860, 'text': '¿FIN DEL MUNDO?', 'ticker': 'dicen que fueron los mayas', 'enter': 'none'},
    person(300 + W2, 1860, 700, IVY, pose='worry', face='worried', look=[0.3, -0.8], acts=[{'at': pr, 'face': 'surprised'}]),
    person(560 + W2, 1890, 710, SOL, pose='think', face='worried', look=[0, -0.8], acts=[{'at': pr, 'pose': 'shrug', 'face': 'surprised', 'look': [0.6, 0]}]),
    person(810 + W2, 1870, 720, TEO, pose='worry', face='surprised', look=[-0.3, -0.8], acts=[{'at': pr, 'face': 'worried'}])]}

te, em = at('mayas', 'terminaba'), at('mayas', 'empezaba')
V['mayas'] = {'transition': 'zoom-in', 'zoomAt': [520, 890], 'zoomFactor': 6, 'bg': bg(MORADO, 950), 'kicks': [kick(at('mayas', 'no'), 14, 0.04), kick(round(em + 0.1, 2), 22, 0.06)],
    'camera': {'keys': [{'t': 0, 'scale': 1.12, 'focus': [520, 920]}, {'t': 0.7, 'scale': 1, 'focus': [520, 960], 'ease': 'settle'}, {'t': round(em - 0.1, 2), 'scale': 1.05, 'focus': [520, 960], 'ease': 'linear'},
                        {'t': round(em + 0.4, 2), 'scale': 1.07, 'focus': [520, 990], 'ease': 'settle'}, {'t': round(DUR['mayas'], 2), 'scale': 1.09, 'focus': [520, 990], 'ease': 'linear'}]},
    'layers': [halo(520, 1000, 1300, '#7a5cff'), {'type': 'wheel', 'x': 520, 'y': 1005, 'size': 650, 'turnAt': te, 'dur': round(em + 0.1 - te, 2), 'enter': 'none'},
    {'type': 'longcount', 'x': 520, 'y': 1440, 'size': 92, 'from': [12, 19, 19, 17, 19], 'to': [13, 0, 0, 0, 0], 'rollAt': round(em - 0.5, 2), 'enter': 'none'}]}

fi, co, si = at('lazarus', 'final'), at('lazarus', 'comienzo'), at('lazarus', 'sino')
V['lazarus'] = {'transition': 'travel-down', 'bg': bg(NOCHE, 1000), 'kicks': [kick(co, 24, 0.07)],
    'camera': {'keys': [{'t': 0, 'scale': 1.02}, {'t': round(si, 2), 'scale': 1.1, 'focus': [520, 1000], 'ease': 'linear'}, {'t': round(co, 2), 'scale': 1.14, 'focus': [520, 1000], 'ease': 'creep'}, {'t': round(co + 0.45, 2), 'scale': 1, 'focus': [520, 960], 'ease': 'pull'}, {'t': round(DUR['lazarus'], 2), 'scale': 1.03, 'ease': 'linear'}]},
    'layers': [
    jungle(1330, lights=False, exitAt=co, exit='fade'), {**sky(), 'at': co, 'dur': 1.2, 'from': 0.5}, {'type': 'waves', 'x': 520, 'y': 960, 'size': 1900, 'at': co, 'opacity': 0.7, 'enter': 'none'}, jungle(1330, day=0.6, at=co),
    ground(1330, **SELVA),
    person(520, 1500, 860, DJ, face='neutral', look=[0, 0.3], acts=[{'at': 0.3, 'face': 'talk', 'look': [0, 0]}, {'at': round(at('lazarus', 'igual') + 0.35, 2), 'pose': 'think', 'face': 'neutral', 'look': [-0.8, -0.3]}, {'at': si, 'look': [0.7, -0.3]}, {'at': co, 'pose': 'cheer', 'face': 'grin', 'look': [0, 0]}], dances=[{'at': co, 'dance': 'jump'}]),
    {'type': 'booth', 'x': 520, 'y': 1230, 'w': 940, 'enter': 'none'},
    card(520, 1440, 'Damian Lazarus', 0.05, 'DJ y fundador', size=70, labelSize=42, exitAt=round(fi - 0.35, 2), exit='fade'),
    card(270, 1440, 'final', fi, size=100, color='#ffffff'), {'type': 'cross', 'x': 270, 'y': 1440, 'size': 140, 'at': round(fi + 0.25, 2), 'enter': 'none'},
    card(715, 1440, 'comienzo', co, size=84)]}

dz, vh, ba, ce = at('nombre', 'day'), at('nombre', '24'), at('nombre', 'baile'), at('nombre', 'cerca', -0.2)
V['nombre'] = {'transition': 'travel-right', 'bg': bg('#d8327a', 1000), 'kicks': [kick(dz, 20, 0.06)],
    'camera': {'keys': [{'t': 0, 'x': 0, 'scale': 1}, {'t': ce, 'x': -20, 'scale': 1.05, 'ease': 'linear'}, {'t': round(ce + 0.33, 2), 'x': -W2, 'scale': 1, 'ease': 'whip'}, {'t': round(DUR['nombre'], 2), 'x': -W2, 'scale': 1.05, 'ease': 'linear'}]},
    'hits': [{'at': ce, 'file': 'swish', 'vol': 0.8}], 'layers': [
    halo(520, 930, 1250, '#ff4fa3'), {'type': 'clock', 'x': 520, 'y': 910, 'size': 700, 'from': 18, 'to': 42, 'wait': 0.15, 'dur': round(ce - 0.35, 2), 'cycle': True, 'enter': 'none'},
    crowd(1890, 330, 18, dance='jump', pose='cheer', face='grin', dim=0.7),
    card(520, 1400, 'Day Zero', dz, 'en español: día cero', size=112, labelSize=44, exitAt=round(vh - 0.06, 2), exit='fade'), card(520, 1400, '24 horas', vh, size=120),
    moon(540 + W2 + 150, 720, 230), {'type': 'sea', 'x': 540 + W2, 'y': 1130, 'shineX': 60, 'enter': 'none'}, ground(1400, '#6a4a5c', '#ffd9a0', x=540 + W2),
    person(270 + W2, 1810, 640, TEO, pose='cheer', face='grin', dance='jump'), person(530 + W2, 1840, 680, IVY, pose='cheer', face='grin', dance='jump'), person(790 + W2, 1810, 650, SOL, pose='cheer', face='grin', dance='jump'),
    card(480 + W2, 960, 'Playa del Carmen', at('nombre', 'playa'), size=72), fronds(x=540 + W2, parallax=1)]}

h3, h2, h1 = beat('hora', 57), beat('hora', 58), beat('hora', 59)
num = lambda n, t, end: card(520, 900, n, t, size=430, box=False, color='#ffffff', exitAt=round(end - 0.05, 2), exit='expand')
V['hora'] = {'transition': 'zoom-in', 'zoomAt': [520, 900], 'zoomFactor': 5, 'bg': bg(ROJO, 1000), 'kicks': [kick(h3, 16, 0.05), kick(h2, 22, 0.06), kick(h1, 30, 0.08)],
    'camera': {'keys': [{'t': 0, 'scale': 1}, {'t': h3, 'scale': 1.04, 'ease': 'linear'}, {'t': h2, 'scale': 1.1, 'focus': [540, 1000], 'ease': 'linear'}, {'t': h1, 'scale': 1.18, 'focus': [540, 1000], 'ease': 'linear'}, {'t': round(DUR['hora'], 2), 'scale': 1.4, 'focus': [540, 1000], 'ease': 'creep'}]},
    'hits': [{'at': h, 'file': 'golpe', 'vol': 0.8} for h in (h3, h2, h1)], 'layers': [
    sky('doom'), {'type': 'meteors', 'x': 540, 'y': 1050, 'count': 11, 'enter': 'none'}, jungle(1330, lights=False), ground(1330, '#2a1030', '#ff8a4a'),
    {'type': 'counter', 'x': 520, 'y': 880, 'text': '6:11 p. m.', 'to': 0, 'size': 110, 'at': 0.1, 'enter': 'snap', 'exitAt': round(h3 - 0.05, 2), 'exit': 'fade'},
    num('3', h3, h2), num('2', h2, h1), card(520, 900, '1', h1, size=430, box=False, color='#ffffff'),
    crowd(1500, 330, 14, pose='idle', face='surprised', look=[0, -1], dim=0.6),
    person(250, 1770, 640, SOL, pose='worry', face='worried', look=[0.4, -0.9]), person(810, 1780, 670, TEO, pose='worry', face='worried', look=[-0.4, -0.9]), person(530, 1830, 700, IVY, pose='idle', face='surprised', look=[0, -1])]}

ab = at('negro', 'y')
V['negro'] = {'transition': 'cut', 'bg': bg('#000000'), 'camera': {'keys': [{'t': 0, 'scale': 1}, {'t': round(DUR['negro'], 2), 'scale': 1.08, 'ease': 'linear'}]}, 'layers': [
    {'type': 'eyes', 'x': 540, 'y': 1060, 'enter': 'none', 'pairs': [[-10, 60, 74, ab], [-290, -20, 64, round(ab + 0.22, 2)], [280, -40, 68, round(ab + 0.36, 2)], [-150, -260, 38, round(ab + 0.5, 2)], [140, -290, 40, round(ab + 0.58, 2)], [-360, -270, 32, round(ab + 0.66, 2)], [350, -250, 34, round(ab + 0.7, 2)]]}]}

V['drop'] = {'transition': 'cut', 'bg': bg(MORADO, 1000), 'kicks': [kick(0, 38, 0.12, 0.8), kick(beat('drop', 66), 18, 0.05), kick(beat('drop', 68), 18, 0.05)], 'hits': [{'at': 0, 'file': 'impacto', 'vol': 0.8}],
    'camera': {'keys': [{'t': 0, 'scale': 1.5, 'focus': [540, 1080]}, {'t': 0.45, 'scale': 1, 'ease': 'pull'}, {'t': round(DUR['drop'], 2), 'scale': 1.07, 'ease': 'linear'}]}, 'layers': [
    # la hora fue a las 6:11 p. m.: cielo de atardecer
    sky(), sun(520, 1010, 620), {'type': 'waves', 'x': 520, 'y': 960, 'size': 2100, 'warpAt': 1, 'opacity': 0.75, 'enter': 'none'}, jungle(1330, day=0.7), ground(1330, **SELVA),
    person(520, 1230, 540, DJ, pose='cheer', face='grin', dance='jump'), {'type': 'booth', 'x': 520, 'y': 1080, 'w': 700, 'enter': 'none'},
    crowd(1470, 360, 20, dance='jump', pose='cheer', face='grin', dim=0.75), {'type': 'confetti', 'x': 540, 'y': 960, 'count': 110, 'enter': 'none'},
    person(250, 1770, 640, SOL, pose='cheer', face='grin', dance='jump'), person(810, 1780, 670, TEO, pose='cheer', face='grin', dance='jump'), person(530, 1830, 700, IVY, pose='cheer', face='grin', dance='jump')]}

am = at('tulum', 'amanecer')
ci = at('tulum', 'cierra')
V['tulum'] = {'transition': 'travel-up', 'bg': bg(VERDE, 1050), 'kicks': [kick(am, 18, 0.05)],
    'camera': {'keys': [{'t': 0, 'scale': 1.14, 'focus': [540, 800]}, {'t': round(ci - 0.5, 2), 'scale': 1.05, 'focus': [540, 960], 'ease': 'linear'}, {'t': round(am + 0.3, 2), 'scale': 1.16, 'focus': [520, 960], 'ease': 'settle'}, {'t': round(DUR['tulum'], 2), 'scale': 1.19, 'focus': [520, 950], 'ease': 'linear'}]},
    'layers': [
    {**sky(), 'at': round(ci - 0.6, 2), 'dur': 1.6, 'from': 0},
    sun(520, 1500, 560, at=round(ci - 0.6, 2), move={'to': [520, 930], 'at': round(ci - 0.6, 2), 'dur': 1.9, 'ease': 'out'}),
    jungle(1330, dayAt=round(ci - 0.6, 2)), ground(1330, **SELVA),
    person(520, 1290, 600, DJ, face='happy', dance='groove', look=[0.2, 0.4], acts=[{'at': at('tulum', 'él'), 'pose': 'wave', 'face': 'grin', 'look': [0, 0]}, {'at': am, 'pose': 'cheer'}]),
    {'type': 'booth', 'x': 520, 'y': 1110, 'w': 720, 'enter': 'none'}, crowd(1790, 480, 16, dance='groove', face='grin', dim=0.8, dances=[{'at': am, 'dance': 'jump'}]),
    card(520, 640, 'Tulum', at('tulum', 'tulum'), size=120, exitAt=round(ci - 0.1, 2), exit='fade'), fronds()]}

nu = at('proxima', '9')
V['proxima'] = {'transition': 'travel-left', 'bg': bg(AMBAR, 1000), 'kicks': [kick(nu, 24, 0.06)], 'camera': drift('proxima', 1.08), 'layers': [
    sky(), sun(520, 900, 640), jungle(1400, day=1), ground(1400, **SELVA_DIA),
    {'type': 'calendar', 'x': 520, 'y': 940, 'w': 620, 'top': 'ENERO', 'from': 1, 'to': 9, 'dur': round(nu - 0.1, 2), 'wait': 0.1, 'enter': 'none'},
    card(520, 1410, '2027', round(nu + 0.3, 2), 'Day Zero, Tulum', size=100, labelSize=46), fronds(380)]}

tu, dn, di = at('cierre', 'tú'), at('cierre', 'dónde'), at('cierre', 'día')
V['cierre'] = {'transition': 'travel-right', 'bg': bg(AMBAR, 1100), 'kicks': [kick(tu, 14, 0.04)],
    'camera': {'keys': [{'t': 0, 'scale': 1}, {'t': dn, 'scale': 1.03, 'ease': 'linear'}, {'t': round(dn + 0.4, 2), 'scale': 1.12, 'focus': [540, 1150], 'ease': 'settle'}, {'t': round(DUR['cierre'], 2), 'scale': 1.16, 'focus': [540, 1100], 'ease': 'linear'}]},
    'layers': [
    sky(), sun(520, 960, 480), pueblo(), ground(1330, '#6a2a5c', '#ffd9a0'),
    person(265, 1690, 760, SOL, pose='shrug', face='happy', look=[0.4, 0], dance='sway', acts=[{'at': dn, 'pose': 'think', 'face': 'happy', 'look': [0.4, -0.8]}]),
    person(800, 1700, 800, TEO, pose='hips', face='grin', look=[0, 0], dance='sway'),
    person(535, 1790, 860, IVY, pose='idle', face='happy', look=[0, 0], dance='sway', acts=[{'at': tu, 'pose': 'point', 'face': 'talk'}, {'at': di, 'pose': 'shrug', 'face': 'grin'}])]}

scenes = []
for sid, text, keys in SCENES:
    f0, f1 = round(S0[sid] * 30), round((S0[sid] + DUR[sid]) * 30)
    scenes.append({'id': f'dayzero-{sid}', 'duration': round((f1 - f0) / 30, 4), 'narration': text, 'captionKeywords': keys,
                   'captionWords': [{'word': w['word'], 'start': round(max(0, w['start'] - f0 / 30), 2), 'end': round(w['end'] - f0 / 30, 2)} for w in caps[sid]], **V[sid]})

LIMA = '#dcff2e'
cover = {'kicker': 'Day Zero, 2012', 'kickerSize': 92, 'lines': [[['La fiesta del', None]], [['fin del mundo', LIMA]]], 'at': 1.0,
         'scene': {'id': 'dayzero-portada', 'duration': 3, 'bg': bg(ROJO, 1000), 'layers': [
             sky('doom'), {'type': 'meteors', 'x': 540, 'y': 1500, 'count': 14, 'enter': 'none'}, ground(1430, '#2a1030', '#ff8a4a'),
             crowd(1580, 400, 12, seed='fin', pose='cheer', face='grin', dim=0.75), person(540, 2080, 1200, DJ, pose='cheer', face='grin'), fronds(480, 1990)]}}
video = {'title': '¿Dónde estabas el día que se iba a acabar el mundo?', 'fps': 30, 'bpm': TIM['bpm'], 'beatRests': [[TIM['negro'], TIM['drop']]],
         'grain': 0.05, 'sfx': True, 'sfxVolume': 0.28, 'sfxPack': 'neon', 'voiceover': 'audio/day-zero.mp3', 'music': 'audio/day-zero-musica.mp3', 'musicVolume': 1,
         'captions': {'mode': 'title', 'y': 236, 'size': 78}, 'cover': cover, 'scenes': scenes}
json.dump(video, open(OUT, 'w'), ensure_ascii=False, indent=1)
print(OUT, f"{sum(s['duration'] for s in scenes):.2f} s")
for s in SCENES:
    print(f'{s[0]:8} {S0[s[0]]:6.2f}  {DUR[s[0]]:.2f}')
