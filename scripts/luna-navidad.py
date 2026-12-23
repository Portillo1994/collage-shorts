#!/usr/bin/env python3
"""Arma videos/luna-navidad.json: superluna de Navidad de 2026 y sus tres récords (estilo neon).

Los tiempos salen de la voz real (videos/luna-navidad.words.json, [{"word","start","end"}] de Whisper) si existe;
si no, se estiman. Uso: python3 scripts/luna-navidad.py

Datos (24 dic 2026, 01:28 UTC = 23 dic, 19:28 en el centro de México; 356 738 km):
  1. la luna llena más cercana de 2026 (la más lejana: 31 de mayo, 406 135 km → se ve 13.8 % más grande que aquella)
  2. la más cercana desde el 2 de enero de 2018 (356 602 km)
  3. la más cercana en Navidad (24–25 dic UTC; también 23–25 dic en hora de México) desde el 24 de diciembre de 1787 (356 599 km).
     Ojo: la del 23 de diciembre de 1893, 04:36 UTC, estuvo más cerca (356 402 km), pero en México fue 22 y no toca 24–25.
  Próxima en Navidad igual o más cerca: 25 de diciembre de 2645 (356 631 km), en 619 años. Casi empata la de 2406 (356 797 km, 59 km más lejos).
  Perigeo: 24 dic, 08:30 UTC (7 horas después), 356 650 km. +7.8 % sobre la distancia promedio (384 400 km).
Calculado con JPL DE421 (skyfield) y comprobado con PyEphem, JPL DE406 y Swiss Ephemeris (±2 km); 1787 y 2018 coinciden con BBC Sky at Night e Infobae.
"""
import json, os, re

OUT = 'videos/luna-navidad.json'
WORDS = 'videos/luna-navidad.words.json'

# (id, texto en pantalla, palabras en naranja). {pantalla|como se dice}
SCENES = [
    ('gancho', '¿Vas a ver la luna llena de esta Navidad?', ['luna', 'llena']),
    ('falta', 'Porque tan cerca, en Navidad, no se repite hasta dentro de {619|seiscientos diecinueve} años.', ['619', 'años']),
    ('tres', '¿Por qué tanto? Primero, mira sus tres récords.', ['tres', 'récords']),
    ('uno', 'Es la más cercana de todo {2026|dos mil veintiséis}.', ['cercana']),
    ('dos', 'La más cercana desde enero de {2018|dos mil dieciocho}.', ['2018']),
    ('navidad', 'Y en Navidad, no se acercaba tanto desde {1787|mil setecientos ochenta y siete}.', ['navidad', '1787']),
    ('colonia', 'Ese año, México ni siquiera era un país.', ['país']),
    ('ojo', 'Pero ojo: se ve solo {8 %|ocho por ciento} más grande que una normal.', ['ojo', '8']),
    ('truco', 'El truco es mirarla al salir, junto a las casas: ahí tu cerebro la ve enorme.', ['truco', 'cerebro']),
    ('orbita', '¿Y por qué faltan {619|seiscientos diecinueve} años? Porque tienen que coincidir tres cosas: que sea luna llena, '
               'que pase por su punto más cercano, y que sea Navidad.', ['619', 'años', 'llena', 'cercano', 'navidad']),
    ('cuando', 'Búscala el {23|veintitrés} al atardecer, hacia el este.', ['23', 'este']),
    ('cierre', '¿Con quién la vas a ver?', ['quién']),
]


def tokens(text):
    out = []
    for m in re.finditer(r'\{([^|]+)\|([^}]+)\}(\S*)|(\S+)', text):
        if m[1]:
            out.append((m[1] + m[3], m[2].split()))
        else:
            out.append((m[4], [m[4]]))
    return out


SPOKEN = ' '.join(re.sub(r'\{[^|]+\|([^}]+)\}', r'\1', t) for _, t, _ in SCENES)


def estimate():
    t, out = 0.05, []
    for w in SPOKEN.split():
        d = 0.075 + 0.052 * len(re.sub(r'\W', '', w))
        out.append({'start': t, 'end': t + d})
        t += d + (0.28 if w[-1] in '.?' else 0.12 if w[-1] in ',:' else 0)
    return out


real = os.path.exists(WORDS)
tim = json.load(open(WORDS)) if real else estimate()
assert len(tim) == len(SPOKEN.split()), f'{len(tim)} tiempos y {len(SPOKEN.split())} palabras'

# escenas: empiezan justo en su primera palabra
caps, starts, i = {}, [], 0
for sid, text, _ in SCENES:
    ws = []
    for show, said in tokens(text):
        ws.append({'word': show, 'start': tim[i]['start'], 'end': tim[i + len(said) - 1]['end']})
        i += len(said)
    caps[sid] = ws
    starts.append(max(0, ws[0]['start'] - 0.06))
starts[0] = 0
TAIL = 1.9
total = tim[-1]['end'] + TAIL
S0 = {s[0]: a for s, a in zip(SCENES, starts)}
DUR = {s[0]: b - a for s, a, b in zip(SCENES, starts, starts[1:] + [total])}


def at(sid, word, end=False, nth=0):
    """Segundo de la escena en que se dice `word`."""
    hits = [w for w in caps[sid] if re.sub(r'\W', '', w['word']).lower() == word]
    return round(hits[nth]['end' if end else 'start'] - S0[sid], 2)


# ---- piezas repetidas
MOON = {'type': 'orb', 'seed': 'luna', 'craters': 34, 'colors': ['#fffdf2', '#ffd98a', '#f28a2e'], 'dotColor': '#a8431a',
        'glow': '#ffa51f', 'spin': 0.015, 'enter': 'none'}
moon = lambda x, y, size, **k: {**MOON, 'x': x, 'y': y, 'size': size, 'dot': max(9, round(size / 60)), **k}
halo = lambda x, y, size, c='#ff9a3c', **k: {'type': 'halo', 'x': x, 'y': y, 'size': size, 'color': c, 'enter': 'none', **k}
town = lambda y, w=1700, **k: {'type': 'town', 'x': 540, 'y': y, 'w': w, 'enter': 'none', **k}
field = lambda item, op=0.14, **k: {'type': 'field', 'x': 540, 'y': 960, 'item': item, 'parallax': 0.6, 'opacity': op, 'enter': 'none', **k}
card = lambda x, y, text, t, label=None, size=84, **k: {'type': 'counter', 'x': x, 'y': y, 'to': 0, 'text': text, 'at': t, 'enter': 'snap', 'size': size,
                                                       **({'label': label} if label else {}), **k}
person = lambda x, feet, h, who, **k: {'type': 'person', 'x': x, 'y': feet - h / 2, 'h': h, 'who': who, 'enter': 'none', **k}
MAMA = {'skin': '#b8794c', 'hair': 'long', 'hairColor': '#1d1524', 'outfit': 'sweater', 'top': '#19a08c', 'bottom': '#3b3f8f', 'lashes': True}
NINA = {'age': 'kid', 'skin': '#c98a5b', 'hair': 'braid', 'hairColor': '#2a1c2e', 'outfit': 'sweater', 'top': '#ffa51f', 'bottom': '#3f51ff', 'hat': 'santa', 'lashes': True}
ABUELO = {'age': 'old', 'skin': '#dca273', 'hair': 'side', 'beard': 'mustache', 'glasses': 'round', 'outfit': 'sweater', 'top': '#8a6bff', 'bottom': '#4b4660'}
CHAVO = {'skin': '#8a5432', 'hair': 'curly', 'hairColor': '#1d1524', 'outfit': 'tee', 'top': '#3f51ff', 'bottom': '#2f3350', 'shoes': '#ff4a1f'}
ANTES = {'skin': '#d49a6b', 'hair': 'long', 'hairColor': '#4a2c1c', 'outfit': 'shirt', 'top': '#7a2f4a', 'bottom': '#e9e0ff', 'shoes': '#17152f', 'hat': 'tricorn'}
SENORA = {'skin': '#a86a41', 'hair': 'bun', 'hairColor': '#1d1524', 'outfit': 'dress', 'top': '#2f6f7a', 'bottom': '#2f6f7a', 'lashes': True}

NOCHE, AMBAR = '#3a34c9', '#b3501a'
bg = lambda glow, y=1000: {'type': 'space', 'glow': glow, 'glowY': y}
settle = lambda s=1.1, d=1.03: {'keys': [{'t': 0, 'scale': s}, {'t': 0.75, 'scale': 1, 'ease': 'settle'}, {'t': 6, 'scale': d, 'ease': 'linear'}]}
drift = lambda sid, s=1.05: {'keys': [{'t': 0, 'scale': 1}, {'t': round(DUR[sid], 2), 'scale': s, 'ease': 'linear'}]}
UP = [0.2, -0.9]

V = {}
PINATA = {'type': 'pinata', 'x': 890, 'y': 680, 'size': 270, 'enter': 'none'}
V['gancho'] = {'bg': bg(AMBAR, 1000), 'camera': settle(1.14), 'layers': [
    halo(560, 960, 1250), moon(560, 1010, 880, move={'to': [560, 950], 'at': 0, 'dur': 2.6, 'ease': 'out'}), PINATA,
    town(1470, 1900, tree=1000),
    person(300, 1690, 740, MAMA, pose='point-up', face='grin', look=[0.4, -0.8]),
    person(640, 1710, 600, NINA, face='surprised', look=UP, acts=[{'at': at('gancho', 'navidad'), 'pose': 'cheer', 'face': 'grin'}]),
]}
y6 = at('falta', '619')
V['falta'] = {'transition': 'travel-up', 'bg': bg('#7a2bff', 1000), 'camera': drift('falta', 1.05),
    'kicks': [{'at': round(y6 + 0.05, 2), 'shake': 16, 'zoom': 0.05, 'dur': 0.6}], 'layers': [
    field('ring'), halo(520, 930, 1200, '#8a6bff'),
    {'type': 'calendar', 'x': 520, 'y': 930, 'w': 640, 'top': 'NAVIDAD', 'from': 2026, 'to': 2645, 'wait': 0.45, 'dur': round(y6 - 0.4, 2), 'enter': 'none'},
    card(520, 1400, '619 años', y6, size=130)]}

V['tres'] = {'transition': 'travel-right', 'bg': bg(AMBAR, 1000), 'kicks': [{'at': at('tres', 'tres'), 'shake': 12, 'zoom': 0.04, 'dur': 0.5}],
    'layers': [halo(540, 1010, 1400), moon(540, 1010, 1020), card(520, 1060, '¿por qué?', 0.35, size=110, exitAt=round(at('tres', 'tres') - 0.15, 2)),
               card(520, 1090, '3', at('tres', 'tres'), 'récords', 330)]}

cerca = at('uno', 'cercana')
V['uno'] = {'transition': 'travel-right', 'bg': bg(NOCHE, 1000), 'camera': drift('uno'), 'layers': [
    halo(520, 950, 1250), moon(520, 950, 760),
    {'type': 'outline', 'x': 520, 'y': 950, 'size': round(760 / 1.1385), 'at': round(cerca - 0.25, 2), 'enter': 'none', 'color': '#ffffff'},
    card(520, 1385, '', cerca, 'del centro de la Tierra', 92, to=356738, **{'from': 406135, 'dur': 0.9, 'suffix': ' km'}),
    card(520, 950, 'así, la del 31 de mayo', round(cerca + 0.35, 2), size=44, color='#ffffff'),
]}
V['uno']['layers'][3].pop('text')

V['dos'] = {'transition': 'travel-down', 'bg': bg('#7a2bff', 1000), 'camera': drift('dos'),
    'kicks': [{'at': at('dos', '2018'), 'shake': 9, 'zoom': 0.03, 'dur': 0.4}], 'layers': [
    field('ring'), halo(520, 960, 1150, '#8a6bff'),
    {'type': 'calendar', 'x': 520, 'y': 960, 'w': 680, 'top': 'ENERO', 'from': 2026, 'to': 2018, 'wait': 0.55, 'dur': round(at('dos', '2018') - 0.5, 2), 'enter': 'none'},
    card(520, 1435, 'casi 9 años', round(min(at('dos', '2018') + 0.4, DUR['dos'] - 1), 2), size=84)]}

y3 = at('navidad', '1787')
V['navidad'] = {'transition': 'travel-right', 'bg': bg(AMBAR, 1000), 'camera': drift('navidad', 1.08),
    'kicks': [{'at': round(y3 + 0.05, 2), 'shake': 16, 'zoom': 0.05, 'dur': 0.6}], 'layers': [
    halo(520, 960, 1250),
    {'type': 'calendar', 'x': 520, 'y': 970, 'w': 760, 'top': 'NAVIDAD', 'from': 2026, 'to': 1787, 'wait': 0.7, 'dur': round(y3 - 0.65, 2), 'enter': 'none'},
    card(520, 1440, 'hace 239 años', round(y3 + 0.7, 2), size=84)]}

V['colonia'] = {'transition': 'zoom-in', 'zoomAt': [520, 1050], 'zoomFactor': 9, 'bg': bg('#127a78', 1000), 'camera': drift('colonia', 1.04), 'layers': [
    halo(700, 760, 900), moon(700, 760, 520),
    {'type': 'orb', 'x': 540, 'y': 3080, 'size': 3400, 'craters': 0, 'spin': 0, 'dot': 20, 'enter': 'none', 'colors': ['#7fe0d0', '#1fa796', '#0e5f6b']},
    person(320, 1500, 820, ANTES, pose='hips', face='happy', look=[0.7, -0.7], acts=[{'at': at('colonia', 'méxico'), 'pose': 'shrug', 'face': 'surprised', 'look': [0, 0]}]),
    person(730, 1500, 720, SENORA, face='neutral', look=[-0.2, -0.8], acts=[{'at': at('colonia', 'siquiera'), 'face': 'worried', 'look': [-0.8, 0]}])]}

ll, ce, na = at('orbita', 'llena'), at('orbita', 'cercano'), at('orbita', 'navidad')
fila = lambda i, text, t: card(520, 1312 + 86 * i, text, t, size=52)
V['orbita'] = {'transition': 'zoom-out', 'zoomAt': [299, 1003], 'zoomFactor': 5, 'bg': bg(NOCHE, 950), 'camera': drift('orbita', 1.03),
    'kicks': [{'at': t, 'shake': k, 'zoom': 0.03, 'dur': 0.4} for t, k in ((ll, 6), (ce, 9), (na, 16))], 'layers': [
    {'type': 'orbit', 'x': 500, 'y': 910, 'w': 800, 'tilt': 155, 'from': -1.98, 'to': -0.0106, 'dur': round(ce + 0.1, 2), 'earth': 186, 'moon': 122, 'enter': 'none'},
    card(520, 1390, '¿619 años?', 0.5, size=96, exitAt=round(ll - 0.35, 2)),
    fila(0, '1. luna llena', ll), fila(1, '2. punto más cercano', ce), fila(2, '3. Navidad', na)]}

g, p8 = at('ojo', 'solo'), at('ojo', '8')
V['ojo'] = {'transition': 'travel-right', 'bg': bg(AMBAR, 850), 'camera': drift('ojo', 1.04), 'layers': [
    halo(640, 850, 1000), moon(640, 850, 560),
    {'type': 'outline', 'x': 640, 'y': 850, 'size': round(560 / 1.078), 'at': round(p8 - 0.5, 2), 'enter': 'none'},
    {'type': 'orb', 'x': 540, 'y': 3080, 'size': 3400, 'craters': 0, 'spin': 0, 'dot': 20, 'enter': 'none', 'colors': ['#9aa6ff', '#4a5cff', '#2230c8']},
    person(250, 1500, 720, CHAVO, pose='cheer', face='grin', look=[0.8, -0.7], acts=[{'at': round(g, 2), 'pose': 'shrug', 'face': 'worried', 'look': [0, 0]}, {'at': round(p8 + 0.9, 2), 'pose': 'think', 'face': 'neutral', 'look': [0.8, -0.6]}]),
    card(660, 1310, '+8 %', p8, 'que el promedio', 130)]}

cer = at('truco', 'cerebro')
V['truco'] = {'transition': 'travel-down', 'bg': bg(AMBAR, 1150),
    'camera': {'keys': [{'t': 0, 'scale': 1}, {'t': round(cer - 0.2, 2), 'scale': 1.03, 'ease': 'linear'}, {'t': round(cer + 0.6, 2), 'scale': 1.22, 'focus': [540, 1080], 'ease': 'settle'}, {'t': round(DUR['truco'], 2), 'scale': 1.26, 'focus': [540, 1080], 'ease': 'linear'}]},
    'layers': [
    halo(520, 1100, 1300), moon(520, 1560, 800, move={'to': [520, 1040], 'at': 0.1, 'dur': round(cer, 2), 'ease': 'out'}),
    town(1530, 2000), {'type': 'brackets', 'x': 520, 'y': 1050, 'w': 820, 'h': 760, 'at': cer, 'enter': 'none'}]}

este = round(at('cuando', '23') + 0.25, 2)
V['cuando'] = {'transition': 'travel-right', 'bg': bg('#127a78', 1100), 'camera': drift('cuando', 1.03), 'layers': [
    halo(700, 1050, 900, '#2fd0b5'),
    moon(700, 1700, 540, move={'to': [700, 1010], 'at': round(at('cuando', '23'), 2), 'dur': 1.8, 'ease': 'out'}),
    town(1530, 2000),
    {'type': 'calendar', 'x': 330, 'y': 830, 'w': 460, 'top': 'DICIEMBRE', 'enter': 'none', 'from': 22, 'to': 23, 'wait': round(max(0.1, at('cuando', '23') - 0.1), 2), 'dur': 0.2},
    card(400, 1390, '7:28 p. m.', este, 'llena, centro de México', 96),
    card(745, 1240, 'ESTE', at('cuando', 'hacia'), size=60, color='#ffffff')]}

V['cierre'] = {'transition': 'zoom-out', 'zoomAt': [560, 950], 'zoomFactor': 6, 'bg': bg(AMBAR, 1000), 'layers': [
    halo(560, 960, 1250), moon(560, 950, 880), PINATA, town(1470, 1900, tree=1000),
    person(130, 1690, 680, CHAVO, pose='wave', face='grin', look=[0.6, -0.4]),
    person(385, 1690, 720, MAMA, face='happy', look=[0.4, -0.8]),
    person(890, 1690, 690, ABUELO, pose='point-up', face='happy', look=[-0.4, -0.8]),
    person(640, 1710, 600, NINA, pose='cheer', face='grin', look=UP),
    card(520, 1478, 'el 24 sale otra vez', round(at('cierre', 'ver', True) + 0.1, 2), size=52)]}

KICKER = 'Luna llena así de cerca en Navidad'
scenes, clock = [], 0.0
for sid, text, keys in SCENES:
    # duraciones en cuadros exactos para que la voz no se desfase
    f0, f1 = round(S0[sid] * 30), round((S0[sid] + DUR[sid]) * 30)
    scenes.append({'id': f'luna-{sid}', 'duration': round((f1 - f0) / 30, 4), 'narration': re.sub(r'\{([^|]+)\|[^}]+\}', r'\1', text), 'captionKeywords': keys,
                   'captionWords': [{'word': w['word'], 'start': round(w['start'] - f0 / 30, 2), 'end': round(w['end'] - f0 / 30, 2)} for w in caps[sid]], **V[sid]})

video = {
    'title': '¿Vas a ver la luna llena de esta Navidad? Tan cerca, no se repite en 619 años', 'fps': 30, 'grain': 0.05, 'sfx': True, 'sfxVolume': 0.45, 'sfxPack': 'neon',
    'music': 'sfx/neon/cama.mp3', 'musicVolume': 0.25, 'captions': {'mode': 'title', 'y': 236, 'size': 78},
    'cover': {'kicker': KICKER, 'lines': [[['No se repite', None]], [['en ', None], ['619 años', '#dcff2e']]], 'at': 1.0,
              'scene': {'id': 'luna-portada', 'duration': 3, 'bg': bg(AMBAR, 1000), 'layers': [
                  halo(540, 1090, 1350), moon(540, 1100, 900), town(1500, 1750, tree=1040),
                  person(330, 1660, 560, MAMA, pose='point-up', face='grin', look=[0.4, -0.8]), person(600, 1675, 470, NINA, pose='cheer', face='surprised', look=UP)]}},
    'scenes': scenes,
}
if real:
    video['voiceover'] = 'audio/luna-navidad.mp3'
json.dump(video, open(OUT, 'w'), ensure_ascii=False, indent=1)
print(f'{OUT}: {total:.1f} s, {len(SPOKEN.split())} palabras habladas, {"voz real" if real else "tiempos estimados"}')
print(SPOKEN)

# Portadas alternativas (la principal es "cover"): npm run portada -- out/portadas/luna-navidad-<b|c>.json
LIMA = '#dcff2e'
ALT = {
    'b': {'lines': [[['La próxima:', None]], [['en ', None], ['619 años', LIMA]]], 'layers': [
        halo(540, 1130, 1400), moon(540, 1130, 1000),
        {'type': 'calendar', 'x': 540, 'y': 1150, 'w': 700, 'top': 'NAVIDAD', 'from': 2645, 'to': 2645, 'wait': 0, 'dur': 0.1, 'enter': 'none', 'rotate': -4}]},
    'c': {'lines': [[['La última:', None]], [['en ', None], ['1787', LIMA]]], 'layers': [
        halo(600, 1000, 1200, '#2fd0b5'), moon(610, 1010, 700),
        {'type': 'orb', 'x': 540, 'y': 3190, 'size': 3400, 'craters': 0, 'spin': 0, 'dot': 20, 'enter': 'none', 'colors': ['#7fe0d0', '#1fa796', '#0e5f6b']},
        person(330, 1610, 800, ANTES, pose='shrug', face='surprised', look=[0.7, -0.7]), person(740, 1610, 700, SENORA, pose='point-up', face='happy', look=[-0.3, -0.8])]},
}
os.makedirs('out/portadas', exist_ok=True)
for k, c in ALT.items():
    json.dump({**video, 'cover': {'kicker': KICKER, 'lines': c['lines'], 'at': 1.0, 'scene': {'id': f'luna-portada-{k}', 'duration': 3, 'bg': bg('#127a78' if k == 'c' else '#7a2bff', 1000), 'layers': c['layers']}}},
              open(f'out/portadas/luna-navidad-{k}.json', 'w'), ensure_ascii=False)
