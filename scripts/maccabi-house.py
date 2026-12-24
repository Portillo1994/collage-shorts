#!/usr/bin/env python3
"""Arma videos/maccabi-house.json: Maccabi House en Teotihuacán (5–6 dic 2026), estilo neon sobre música house.

Los cortes caen en tiempos del track (scripts/maccabi-audio.py) y cada golpe va amarrado a una palabra. Uso: python3 scripts/maccabi-house.py

Datos y de dónde salen:
  - Hacienda de México, Teotihuacán; sábado 5 dic 2026, de las 18:00 al amanecer; debut en México; llenos previos en Nueva York,
    Los Ángeles y Europa: Electronic Groove, Discosets, Heraldo del Estado de México, TodoTexcoco (notas previas al evento).
  - Frío, cubos de madera colgando y globos al amanecer: videos de asistentes (YouTube s3OllHeP2aY, _KZbF_AF01Y, DxcidBIbuJI).
  - «La fiesta del año» es opinión de asistentes, no un dato.
  No se dice cuánta gente fue (4 mil era lo previsto) ni a qué hora cerró (7:00 o 9:00 según la nota).
"""
import json, re

OUT = 'videos/maccabi-house.json'
TIM = json.load(open('videos/maccabi-house.timing.json'))
T = 60 / TIM['bpm']

SCENES = [
    ('gancho', '¿Aguantarías toda la noche con frío por lo que apareció al amanecer?', ['apareció', 'amanecer']),
    ('plan', 'Porque en esta fiesta, el plan fuerte no era de noche.', ['plan', 'fuerte', 'noche']),
    ('origen', 'Se llama Maccabi House y nació en Tel Aviv.', ['maccabi', 'house']),
    ('djs', 'La hacen dos DJs, Adam Ten y Mita Gami: house con un toque psicodélico.', ['djs', 'psicodélico']),
    ('gira', 'Tras llenar en Nueva York y Los Ángeles, tocaba México.', ['méxico']),
    ('lugar', 'Fue en Teotihuacán, pero no en las pirámides: en una hacienda.', ['no', 'hacienda']),
    ('frio', 'Arriba, cubos gigantes de madera, como de juguete. Abajo, un frío tremendo.', ['cubos', 'gigantes', 'frío', 'tremendo']),
    ('sol', 'Hasta que salió el sol, y sobre la pista aparecieron globos aerostáticos.', ['sol', 'globos', 'aerostáticos']),
    ('fiesta', 'Hubo quien la llamó la fiesta del año.', ['fiesta', 'año']),
    ('cierre', '¿Tú te quedabas al amanecer, o te ibas a las tres?', ['amanecer', 'tres']),
]
norm = lambda w: re.sub(r'\W', '', w).lower()
S0 = {s[0]: TIM['scenes'][s[0]] * T for s in SCENES}
ends = [S0[s[0]] for s in SCENES[1:]] + [TIM['beats'] * T]
DUR = {s[0]: e - S0[s[0]] for s, e in zip(SCENES, ends)}

caps, i = {}, 0
for sid, text, _ in SCENES:
    caps[sid] = []
    for w in text.split():
        caps[sid].append({'word': w, 'start': TIM['words'][i]['start'], 'end': TIM['words'][i]['end']})
        assert norm(w) == norm(TIM['words'][i]['word']), (w, TIM['words'][i])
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
halo = lambda x, y, size, c='#ff9a3c', **k: {'type': 'halo', 'x': x, 'y': y, 'size': size, 'color': c, 'enter': 'none', **k}
card = lambda x, y, text, t, label=None, size=64, **k: {'type': 'counter', 'x': x, 'y': y, 'to': 0, 'text': text, 'at': t, 'enter': 'snap', 'size': size,
                                                       **({'label': label} if label else {}), **k}
person = lambda x, feet, h, who, **k: {'type': 'person', 'x': x, 'y': feet - h / 2, 'h': h, 'who': who, 'enter': 'none', **k}
crowd = lambda y, h, n, **k: {'type': 'crowd', 'x': 540, 'y': y, 'count': n, 'rows': 2, 'w': 1500, 'h': h, 'enter': 'none', 'beanies': 0.4, **k}
stage = lambda y=1330, w=1000, **k: {'type': 'stage', 'x': 520, 'y': y, 'w': w, 'blocks': 'HOUSE', 'enter': 'none', **k}
ground = lambda y=1330, color='#17152f', edge='#6f69c9', **k: {'type': 'ground', 'x': 540, 'y': y, 'color': color, 'edge': edge, 'enter': 'none', **k}
DIA = {'color': '#6a2a5c', 'edge': '#ffd9a0'}
balloon = lambda x, y, size, cs=None, **k: {'type': 'balloon', 'x': x, 'y': y, 'size': size, 'enter': 'none', **({'colors': cs} if cs else {}), **k}
AZUL, VERDE = ['#3f51ff', '#dcff2e', '#8a6bff'], ['#19a08c', '#ffa51f', '#d8327a']

# amigos (los mismos en el gancho, el frío y el cierre)
LUCIA = {'skin': '#b8794c', 'hair': 'long', 'hairColor': '#1d1524', 'outfit': 'sweater', 'top': '#ff4a1f', 'bottom': '#3b3f8f', 'lashes': True, 'hat': 'beanie', 'hatColor': '#3f51ff', 'scarf': '#dcff2e'}
BETO = {'skin': '#8a5432', 'hair': 'curly', 'hairColor': '#1d1524', 'outfit': 'sweater', 'top': '#19a08c', 'bottom': '#2f3350', 'shoes': '#ff4a1f', 'scarf': '#ffa51f'}
NOA = {'skin': '#dca273', 'hair': 'bob', 'hairColor': '#8a4a1c', 'outfit': 'sweater', 'top': '#8a6bff', 'bottom': '#4b4660', 'glasses': 'round', 'lashes': True, 'hat': 'beanie', 'hatColor': '#d8327a'}
sin_gorro = lambda who, **k: {**{a: b for a, b in who.items() if a not in ('hat', 'hatColor')}, 'shades': True, **k}
# DJs: muñecos genéricos, no retratos
DJ1 = {'skin': '#e0ad82', 'hair': 'short', 'hairColor': '#2a1c18', 'beard': 'full', 'outfit': 'tee', 'top': '#ff4a1f', 'hat': 'cap', 'hatColor': '#2b3dff', 'bottom': '#2f3350'}
DJ2 = {'skin': '#d49a6b', 'hair': 'curly', 'hairColor': '#1d1524', 'beard': 'mustache', 'outfit': 'shirt', 'top': '#19a08c', 'headphones': '#dcff2e', 'bottom': '#2f3350'}

NOCHE, MORADO, AMBAR = '#3a34c9', '#7a2bff', '#b3501a'
bg = lambda glow, y=1000: {'type': 'space', 'glow': glow, 'glowY': y}
drift = lambda sid, s=1.05: {'keys': [{'t': 0, 'scale': 1}, {'t': round(DUR[sid], 2), 'scale': s, 'ease': 'linear'}]}
kick = lambda t, shake=14, zoom=0.04, dur=0.5: {'at': t, 'shake': shake, 'zoom': zoom, 'dur': dur}

V = {}
fr, am = at('gancho', 'frío'), at('gancho', 'apareció')
V['gancho'] = {'bg': bg(MORADO, 1100),
    'camera': {'keys': [{'t': 0, 'scale': 1.14}, {'t': 0.75, 'scale': 1, 'ease': 'settle'}, {'t': fr - 0.1, 'scale': 1.02, 'ease': 'linear'},
                        {'t': fr + 0.35, 'scale': 1.16, 'focus': [540, 1090], 'ease': 'settle'}, {'t': round(DUR['gancho'], 2), 'scale': 1.2, 'focus': [540, 1060], 'ease': 'linear'}]},
    'layers': [
    moon(840, 640, 240), stage(1340), ground(1340), crowd(1420, 330, 18, dance='groove', pose='idle', face='grin'),
    person(290, 1790, 830, LUCIA, face='grin', dance='groove', dances=[{'at': fr, 'dance': 'shiver'}, {'at': am, 'dance': 'groove'}], cold=True,
           acts=[{'at': fr, 'face': 'worried'}, {'at': am, 'pose': 'point-up', 'face': 'happy', 'look': [0.5, -0.9]}]),
    person(760, 1810, 860, BETO, face='happy', dance='groove', dances=[{'at': fr, 'dance': 'shiver'}, {'at': am, 'dance': 'groove'}], cold=True,
           acts=[{'at': fr, 'face': 'worried', 'look': [-0.8, 0]}, {'at': am, 'face': 'surprised', 'look': [-0.4, -0.9]}]),
]}

no = at('plan', 'no')
V['plan'] = {'transition': 'travel-up', 'bg': bg(NOCHE, 980), 'kicks': [kick(no, 16, 0.05)], 'camera': drift('plan', 1.06), 'layers': [
    halo(520, 960, 1250, '#7a5cff'), {'type': 'clock', 'x': 520, 'y': 950, 'size': 790, 'from': 18, 'to': 31, 'wait': 0.35, 'dur': round(no + 0.1, 2), 'enter': 'none'},
    crowd(1880, 320, 18, dance='groove', face='happy', dim=0.6), card(520, 1455, '6:00 p. m.', 0.3, size=84, exitAt=round(no - 0.05, 2), exit='fade'), card(520, 1455, '7:00 a. m. → ?', round(no + 0.1, 2), size=84)]}

ta = at('origen', 'tel')
V['origen'] = {'transition': 'travel-right', 'bg': bg('#d8327a', 1000), 'camera': drift('origen', 1.05), 'layers': [
    moon(800, 620, 190), {'type': 'skyline', 'x': 540, 'y': 1290, 'w': 1150, 'city': 'telaviv', 'enter': 'none'},
    person(210, 1640, 560, {**DJ1}, face='grin', dance='groove'), person(450, 1660, 590, NOA, face='happy', dance='groove'),
    person(690, 1640, 570, {**DJ2}, face='happy', dance='groove'), person(910, 1660, 540, BETO, face='grin', dance='groove'),
    card(520, 1010, 'Tel Aviv', ta, size=104)]}

ps = at('djs', 'psicodélico')
hs = at('djs', 'house')
V['djs'] = {'transition': 'zoom-in', 'zoomAt': [450, 1420], 'zoomFactor': 8, 'bg': bg(MORADO, 1000),
    'camera': {'keys': [{'t': 0, 'scale': 1}, {'t': ps - 0.05, 'scale': 1.05, 'ease': 'linear'}, {'t': ps + 0.3, 'scale': 1.11, 'focus': [520, 1000], 'ease': 'settle'}, {'t': round(DUR['djs'], 2), 'scale': 1.14, 'focus': [520, 1000], 'ease': 'linear'}]},
    'kicks': [kick(ps, 16, 0.05)], 'layers': [
    {'type': 'waves', 'x': 520, 'y': 960, 'size': 1900, 'warpAt': hs, 'opacity': 0.6, 'enter': 'none'},
    person(290, 1530, 900, DJ1, face='happy', dance='groove', look=[0.2, 0.5], acts=[{'at': at('djs', 'adam'), 'pose': 'point-up', 'face': 'grin', 'look': [0, 0]}, {'at': at('djs', 'mita'), 'pose': 'idle', 'look': [0.9, 0]}, {'at': ps, 'pose': 'cheer', 'face': 'grin'}]),
    person(745, 1530, 900, DJ2, face='neutral', dance='groove', look=[-0.2, 0.5], acts=[{'at': at('djs', 'mita'), 'pose': 'wave', 'face': 'grin', 'look': [0, 0]}, {'at': hs, 'pose': 'idle', 'look': [-0.6, 0.4]}, {'at': ps, 'pose': 'cheer', 'face': 'grin'}]),
    {'type': 'booth', 'x': 520, 'y': 1240, 'w': 960, 'enter': 'none'},
    card(300, 1440, 'Adam Ten', at('djs', 'adam'), size=58), card(695, 1440, 'Mita Gami', at('djs', 'mita'), size=58)]}

ny, la, mx = at('gira', 'nueva', -0.08), at('gira', 'los', -0.12), at('gira', 'tocaba', -0.15)
W2, W3 = 2300, 5300
V['gira'] = {'transition': 'travel-right', 'bg': bg('#c23a86', 1000), 'kicks': [kick(at('gira', 'méxico'), 18, 0.05)],
    'camera': {'keys': [{'t': 0, 'x': 0, 'scale': 1}, {'t': la, 'x': -30, 'scale': 1.03, 'ease': 'linear'}, {'t': la + 0.3, 'x': -W2, 'ease': 'whip'},
                        {'t': mx, 'x': -W2 - 30, 'scale': 1.03, 'ease': 'linear'}, {'t': mx + 0.33, 'x': -W3, 'ease': 'whip'}, {'t': round(DUR['gira'], 2), 'x': -W3, 'scale': 1.05, 'ease': 'linear'}]},
    'hits': [{'at': la, 'file': 'swish', 'vol': 0.8}, {'at': mx, 'file': 'swish', 'vol': 0.8}], 'layers': [
    {'type': 'skyline', 'x': 540, 'y': 1440, 'w': 1150, 'city': 'nyc', 'enter': 'none'},
    card(520, 1260, 'Nueva York', ny, size=88), card(520, 1385, 'agotado', round(ny + 0.12, 2), size=58, color='#ffffff', rotate=-4),
    sun(540 + W2 + 180, 830, 420), {'type': 'skyline', 'x': 540 + W2, 'y': 1440, 'w': 1150, 'city': 'la', 'enter': 'none'},
    card(520 + W2, 1260, 'Los Ángeles', la + 0.1, size=88), card(520 + W2, 1385, 'agotado', round(la + 0.18, 2), size=58, color='#ffffff', rotate=-4),
    moon(540 + W3 + 230, 720, 260), {'type': 'town', 'x': 540 + W3, 'y': 1330, 'w': 1600, 'enter': 'none'},
    person(370 + W3, 1640, 560, NOA, pose='cheer', face='grin', dance='jump'), person(690 + W3, 1650, 600, BETO, pose='cheer', face='grin', dance='jump'),
    card(520 + W3, 880, 'México', at('gira', 'méxico'), size=130)]}

nn, hc, go = at('lugar', 'no'), at('lugar', 'hacienda'), at('lugar', 'en', -0.12, nth=2)
V['lugar'] = {'transition': 'travel-down', 'bg': bg(AMBAR, 1050), 'kicks': [kick(at('lugar', 'pirámides'), 14, 0.04), kick(hc, 20, 0.06)],
    'camera': {'keys': [{'t': 0, 'x': 0, 'scale': 1.02}, {'t': go, 'x': -20, 'scale': 1.08, 'ease': 'linear'}, {'t': go + 0.32, 'x': -W2, 'scale': 1, 'ease': 'whip'}, {'t': round(DUR['lugar'], 2), 'x': -W2, 'scale': 1.05, 'ease': 'linear'}]},
    'hits': [{'at': go, 'file': 'swish', 'vol': 0.9}], 'layers': [
    moon(250, 640, 200), {'type': 'pyramid', 'x': 520, 'y': 1300, 'w': 1010, 'enter': 'none'},
    card(520, 1430, '5 de diciembre', at('lugar', 'teotihuacán'), 'Teotihuacán, 2026', size=84, labelSize=44),
    {'type': 'cross', 'x': 520, 'y': 1060, 'size': 400, 'at': at('lugar', 'pirámides'), 'enter': 'none'},
    moon(540 + W2 + 270, 600, 200), {'type': 'hacienda', 'x': 520 + W2, 'y': 1310, 'w': 900, 'enter': 'none'},
    crowd(1830, 330, 16, x=540 + W2, w=1300, dance='groove', face='grin', dim=0.8),
    card(520 + W2, 1385, 'Hacienda de México', hc, size=66)]}

ab, fr2 = at('frio', 'abajo'), at('frio', 'frío')
V['frio'] = {'transition': 'zoom-in', 'zoomAt': [520, 1200], 'zoomFactor': 7, 'bg': bg(NOCHE, 1100),
    'camera': {'keys': [{'t': 0, 'scale': 1.24, 'focus': [530, 830]}, {'t': round(ab - 0.1, 2), 'scale': 1.36, 'focus': [530, 840], 'ease': 'linear'},
                        {'t': round(ab + 0.45, 2), 'scale': 1.36, 'focus': [540, 1320], 'ease': 'dive'}, {'t': round(DUR['frio'], 2), 'scale': 1.42, 'focus': [540, 1330], 'ease': 'linear'}]},
    'kicks': [kick(fr2, 8, 0.03)], 'layers': [
    moon(880, 560, 170), stage(1340), ground(1340), crowd(1430, 330, 20, dance='shiver', face='worried', beanies=0.7),
    person(320, 1770, 740, NOA, face='neutral', dance='shiver', cold=True, look=[0.3, -0.8], acts=[{'at': fr2, 'face': 'worried', 'look': [0.6, 0]}]),
    person(540, 1800, 790, LUCIA, face='happy', dance='shiver', cold=True, look=[0, -0.9], acts=[{'at': fr2, 'face': 'worried', 'look': [0.7, 0]}]),
    person(765, 1780, 780, BETO, face='surprised', dance='shiver', cold=True, look=[-0.3, -0.8], acts=[{'at': fr2, 'face': 'worried', 'look': [-0.7, 0]}])]}

dr, gl = beat('sol', TIM['drop']), at('sol', 'globos')
rise = lambda x, y0, y1, size, t, dur, cs=None, **k: balloon(x, y0, size, cs, at=t, move={'to': [x + 30, y1], 'at': t, 'dur': dur, 'ease': 'out'}, **k)
V['sol'] = {'transition': 'cut', 'bg': bg(NOCHE, 1100),
    'camera': {'keys': [{'t': 0, 'scale': 1.42, 'focus': [540, 1330]}, {'t': dr, 'scale': 1.56, 'focus': [540, 1300], 'ease': 'creep'}, {'t': round(dr + 0.5, 2), 'scale': 1, 'focus': [540, 960], 'ease': 'pull'},
                        {'t': round(gl - 0.35, 2), 'scale': 1.03, 'focus': [540, 960], 'ease': 'linear'}, {'t': round(gl + 0.35, 2), 'scale': 1.16, 'focus': [540, 880], 'ease': 'settle'}, {'t': round(DUR['sol'], 2), 'scale': 1.2, 'focus': [540, 870], 'ease': 'linear'}]},
    'kicks': [kick(dr, 34, 0.09, 0.8), kick(beat('sol', 68), 16, 0.04)], 'hits': [{'at': dr, 'file': 'impacto', 'vol': 0.9}], 'layers': [
    {'type': 'dawn', 'x': 540, 'y': 960, 'at': dr, 'dur': 2.4, 'from': 0.3, 'enter': 'none', 'parallax': 0.3},
    moon(880, 560, 170, exitAt=dr, exit='fade'),
    sun(540, 1500, 640, at=dr, move={'to': [540, 1000], 'at': dr, 'dur': 3.4, 'ease': 'out'}),
    rise(210, 1500, 800, 230, dr, 3.6, AZUL), rise(860, 1650, 700, 180, dr + 0.4, 3.8, VERDE), rise(480, 1700, 640, 120, dr + 0.9, 4),
    rise(700, 1750, 830, 330, round(gl - 0.9, 2), 1.7),
    {**stage(1340), 'exitAt': dr, 'exit': 'fade'}, {**stage(1340), 'day': 1, 'at': dr, 'liftAt': 0.1}, ground(1340, exitAt=dr, exit='fade'), ground(1340, **DIA, at=dr),
    crowd(1430, 330, 20, dance='shiver', dances=[{'at': dr, 'dance': 'jump'}], pose='idle', face='worried', beanies=0.7, exitAt=dr, exit='fade'),
    crowd(1450, 340, 20, at=dr, dance='jump', pose='cheer', face='grin', beanies=0.5, dim=0.8),
    {'type': 'confetti', 'x': 540, 'y': 960, 'at': dr, 'count': 90, 'enter': 'none'},
    person(320, 1770, 740, NOA, move={'to': [205, 1400], 'at': dr, 'dur': 0.5, 'ease': 'out'}, face='worried', dance='shiver', dances=[{'at': dr, 'dance': 'jump'}], cold=dr, look=[0.6, 0], acts=[{'at': 0.4, 'face': 'surprised', 'look': [0.3, -0.9]}, {'at': dr, 'pose': 'cheer', 'face': 'grin', 'look': [0.3, -0.6]}]),
    person(540, 1800, 790, LUCIA, face='worried', dance='shiver', dances=[{'at': dr, 'dance': 'jump'}], cold=dr, look=[0.7, 0], acts=[{'at': 0.3, 'face': 'surprised', 'look': [0, -0.9]}, {'at': dr, 'pose': 'cheer', 'face': 'grin'}, {'at': gl, 'pose': 'point-up', 'look': [0.6, -0.9]}]),
    person(765, 1780, 780, BETO, move={'to': [850, 1390], 'at': dr, 'dur': 0.5, 'ease': 'out'}, face='worried', dance='shiver', dances=[{'at': dr, 'dance': 'jump'}], cold=dr, look=[-0.7, 0], acts=[{'at': 0.5, 'face': 'surprised', 'look': [-0.3, -0.9]}, {'at': dr, 'pose': 'cheer', 'face': 'grin', 'look': [-0.3, -0.6]}])]}

V['fiesta'] = {'transition': 'travel-left', 'bg': bg(AMBAR, 1000), 'camera': drift('fiesta', 1.08), 'kicks': [kick(at('fiesta', 'fiesta'), 18, 0.05)], 'layers': [
    {'type': 'dawn', 'x': 540, 'y': 960, 'dur': 0.01, 'from': 1, 'enter': 'none'}, sun(520, 820, 620),
    balloon(170, 700, 170, AZUL), balloon(890, 640, 150, VERDE),
    person(330, 1290, 620, DJ1, pose='cheer', face='grin', dance='jump'), person(710, 1290, 620, DJ2, pose='cheer', face='grin', dance='jump'),
    ground(1400, **DIA), {'type': 'booth', 'x': 520, 'y': 1100, 'w': 760, 'enter': 'none'},
    crowd(1660, 420, 16, dance='jump', pose='cheer', face='grin', beanies=0.35, dim=0.85), {'type': 'confetti', 'x': 540, 'y': 960, 'count': 60, 'loop': True, 'enter': 'none'},
    card(520, 1270, 'la fiesta del año', at('fiesta', 'fiesta'), 'según asistentes', 72, labelSize=42)]}

am2, tr = at('cierre', 'amanecer'), at('cierre', 'tres')
go3 = at('cierre', 'ibas', -0.35)
V['cierre'] = {'transition': 'travel-right', 'bg': bg(NOCHE, 1000), 
    'camera': {'keys': [{'t': 0, 'x': 0, 'scale': 1}, {'t': go3, 'x': -20, 'scale': 1.04, 'ease': 'linear'}, {'t': go3 + 0.32, 'x': -W2, 'scale': 1, 'ease': 'whip'}, {'t': round(DUR['cierre'], 2), 'x': -W2, 'scale': 1.06, 'ease': 'linear'}]},
    'hits': [{'at': go3, 'file': 'swish', 'vol': 0.8}], 'layers': [
    {'type': 'dawn', 'x': 540, 'y': 960, 'dur': 0.01, 'from': 1, 'enter': 'none'}, sun(520, 900, 700), balloon(180, 720, 200), balloon(870, 660, 150, AZUL), ground(1400, **DIA),
    crowd(1500, 330, 14, x=460, w=1100, dance='jump', pose='cheer', face='grin', dim=0.75),
    person(660, 1780, 880, sin_gorro(LUCIA), pose='point-up', face='grin', dance='groove', acts=[{'at': am2, 'pose': 'cheer'}]),
    card(270, 1240, 'amanecer', am2, size=62),
    {'type': 'clock', 'x': 520 + W2, 'y': 830, 'size': 540, 'from': 26.4, 'to': 27, 'wait': go3, 'dur': 0.6, 'day': False, 'enter': 'none'},
    ground(1420, x=540 + W2), person(560 + W2, 1780, 800, BETO, face='sad', walk=True, cold=True, look=[0.9, 0.1], move={'to': [760 + W2, 1380], 'at': go3, 'dur': 2.2, 'ease': 'out'}),
    card(290 + W2, 1290, 'a las 3', tr, size=72)]}

scenes = []
for sid, text, keys in SCENES:
    f0, f1 = round(S0[sid] * 30), round((S0[sid] + DUR[sid]) * 30)
    scenes.append({'id': f'maccabi-{sid}', 'duration': round((f1 - f0) / 30, 4), 'narration': text, 'captionKeywords': keys,
                   'captionWords': [{'word': w['word'], 'start': round(max(0, w['start'] - f0 / 30), 2), 'end': round(w['end'] - f0 / 30, 2)} for w in caps[sid]], **V[sid]})

LIMA = '#dcff2e'
KICKER = 'Maccabi House en Teotihuacán'
cover_globos = {'kicker': 'Maccabi House en Teotihuacán', 'lines': [[['¿Aguantarías', None]], [['hasta el ', None], ['amanecer?', LIMA]]], 'at': 1.0,
         'scene': {'id': 'maccabi-portada', 'duration': 3, 'bg': bg(AMBAR, 1000), 'layers': [
             {'type': 'dawn', 'x': 540, 'y': 960, 'dur': 0.01, 'from': 1, 'enter': 'none'}, sun(540, 1130, 760), balloon(230, 960, 330, AZUL), balloon(850, 900, 230, VERDE),
             ground(1420, **DIA), crowd(1560, 330, 18, pose='cheer', face='grin', dance='jump', dim=0.7), person(330, 1760, 700, LUCIA, pose='cheer', face='grin'), person(730, 1770, 720, BETO, pose='point-up', face='surprised', look=[-0.4, -0.9])]}}
cover_frio = {'kicker': KICKER, 'lines': [[['Bailar con ', None], ['frío', LIMA]], [['¿tú lo harías?', None]]], 'at': 1.0,
         'scene': {'id': 'maccabi-portada-frio', 'duration': 3, 'bg': bg(NOCHE, 1000), 'layers': [
             moon(820, 830, 210), stage(1400, 900), ground(1400), crowd(1510, 330, 18, pose='idle', face='worried', beanies=0.7, dim=0.7),
             person(330, 1790, 760, LUCIA, pose='shrug', face='worried', cold=True, look=[0.7, 0]), person(740, 1800, 780, BETO, pose='think', face='worried', cold=True, look=[-0.7, 0])]}}
# principal: todos miran arriba y no se ve qué hay
cover = {'kicker': 'Maccabi House', 'kickerSize': 92, 'lines': [[['¿Qué apareció', None]], [['al ', None], ['amanecer?', LIMA]]], 'at': 1.0,
         'scene': {'id': 'maccabi-portada-sorpresa', 'duration': 3, 'bg': bg(MORADO, 1000), 'layers': [
             {'type': 'dawn', 'x': 540, 'y': 1060, 'dur': 0.01, 'from': 1, 'enter': 'none'}, halo(540, 1330, 1500, '#ffc24a'), sun(540, 1430, 620),
             ground(1430, **DIA), crowd(1540, 340, 14, seed='arriba', pose='idle', face='surprised', look=[0, -1], beanies=0.6, dim=0.62),
             person(300, 2010, 1060, LUCIA, pose='point-up', face='surprised', look=[0.35, -1]), person(770, 2030, 1080, BETO, pose='idle', face='surprised', look=[-0.35, -1]), {'type': 'light', 'x': 540, 'y': 1180, 'size': 1100, 'color': '#ff9a3c', 'power': 0.55, 'flicker': False, 'enter': 'none'}]}}
video = {'title': '¿Aguantarías toda la noche con frío por lo que apareció al amanecer?', 'fps': 30, 'bpm': TIM['bpm'], 'beatRests': [[TIM['break'], TIM['drop']]],
         'grain': 0.05, 'sfx': True, 'sfxVolume': 0.28, 'sfxPack': 'neon', 'voiceover': 'audio/maccabi-house.mp3', 'music': 'audio/maccabi-house-musica.mp3', 'musicVolume': 1,
         'captions': {'mode': 'title', 'y': 236, 'size': 78}, 'cover': cover, 'scenes': scenes}
json.dump(video, open(OUT, 'w'), ensure_ascii=False, indent=1)
print(OUT, f"{sum(s['duration'] for s in scenes):.2f} s")
for s in SCENES:
    print(f'{s[0]:8} {S0[s[0]]:6.2f}  {DUR[s[0]]:.2f}')

# Portadas alternativas (la principal es "cover"): npm run portada -- out/portadas/maccabi-house-<frio|c|globos>.json  (la de globos cuenta la sorpresa)
import os
ALT = {
    'c': (AMBAR, [[['No fue en las', None]], [['pirámides', LIMA]]], [
        moon(850, 800, 180), {'type': 'pyramid', 'x': 540, 'y': 1500, 'w': 960, 'enter': 'none'}, {'type': 'cross', 'x': 540, 'y': 1240, 'size': 430, 'enter': 'none'}]),
}
os.makedirs('out/portadas', exist_ok=True)
for k, (glow, lines, layers) in ALT.items():
    json.dump({**video, 'cover': {'kicker': KICKER, 'lines': lines, 'at': 1.0, 'scene': {'id': f'maccabi-portada-{k}', 'duration': 3, 'bg': bg(glow, 1000), 'layers': layers}}},
              open(f'out/portadas/maccabi-house-{k}.json', 'w'), ensure_ascii=False)
json.dump({**video, 'cover': cover_frio}, open('out/portadas/maccabi-house-frio.json', 'w'), ensure_ascii=False)
json.dump({**video, 'cover': cover_globos}, open('out/portadas/maccabi-house-globos.json', 'w'), ensure_ascii=False)
