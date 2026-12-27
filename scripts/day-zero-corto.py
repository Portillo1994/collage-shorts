#!/usr/bin/env python3
"""Day Zero en 35 s: lee videos/day-zero-disco.json (no lo cambia) y escribe videos/day-zero-corto.json.

La sorpresa (el apagón) llega en el segundo 20 y no en el 30. Se quitan «Lazarus» y «Tulum», y «Day Zero» pasa después del golpe.
Cada escena conserva su `t0` del video largo, así que sus dibujos no se mueven; aquí solo se cosen las cuatro uniones nuevas.
Antes: python3 scripts/day-zero-audio.py --corto. Uso: python3 scripts/day-zero-corto.py
"""
import json

v = json.load(open('videos/day-zero-disco.json'))
TIM = json.load(open('videos/day-zero-corto.timing.json'))
E = {s['id'][6:]: s for s in v['scenes']}
capa = lambda sid: E[sid]['layers'][0]
pistas = lambda sid: capa(sid)['tracks']


def hasta(sid, t, *nombres):
    """Olvida lo que la pista hacía después de `t` (se iba a una escena que ya no sigue)."""
    for n in nombres:
        pistas(sid)[n] = [k for k in pistas(sid)[n] if k[0] <= t]


def desde(sid, t, **inicio):
    """Cambia cómo entra la escena: lo anterior a `t` se reemplaza por las claves dadas."""
    for n, claves in inicio.items():
        pistas(sid)[n] = claves + [k for k in pistas(sid)[n] if k[0] > t]


# mayas (acaba en 17.5) → hora (empieza en 27.5): el calendario se aleja y el mundo se llena de gente
hasta('mayas', 17.4, 's', 'fx', 'fy', 'oy', 'roll', 'lift', 'armOn', 'rim', 'calOn')
for sid in ('hora', 'negro', 'drop'):
    pistas(sid)['spin'] = [[k[0], k[1] + 360, *k[2:]] for k in pistas(sid)['spin']]
desde('hora', 27.9, s=[[27.5, 0.84], [27.9, 0.425, 'pull']], oy=[[27.5, 1085], [27.62, 1190, 'out'], [27.9, 1040]], spin=[[27.5, -480], [27.9, -612, 'whip']],
      arm=[[27.5, 352], [27.9, 455, 'pull']], cal=[[27.5, 29]], calOn=[[27.5, 1], [27.72, 0]], girlK=[[27.5, 0], [27.9, 1, 'back']],
      party=[[27.5, 0], [28.3, 1, 'linear']], doom=[[27.5, 0], [27.9, 0.55]], map=[[27.5, 0]])

ciclo = next(x for x in capa('mayas')['labels'] if x['lines'][0]['text'] == 'CICLO')
ladoA = next(x for x in capa('hora')['labels'] if x['t'] == 27.0)
capa('hora')['labels'] = [{**ciclo, 't': 27}, {**ladoA, 't': 27.7}]      # la etiqueta cambia cuando el calendario ya se borró

# drop (acaba en 35) → nombre (empieza en 22.5): se entra a la etiqueta y se sale en Day Zero, con la fiesta puesta
# el DJ sigue en cuadro mientras se dice su nombre; un solo alejamiento cruza el corte
hasta('drop', 34.62, 'dosel')
g = pistas('nombre')['spin']
en = lambda k, t: next(a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]) for a, b in zip(k, k[1:]) if a[0] <= t <= b[0])
trackEn = lambda k: k[-1][1]
SALE, LLEGA, CORTE = 34.8, 35.53, 35.0      # en segundos de `drop`; `nombre` va 12.5 s atrás
for n, x in {'s': 1.5, 'fy': -1215, 'spin': -869, 'girl': -12.3}.items():      # se acerca al DJ mientras se dice su nombre
    pistas('drop')[n] = [k for k in pistas('drop')[n] if k[0] <= 33.6]
    pistas('drop')[n] += [[34.15, trackEn(pistas('drop')[n]) + {'s': 0.04, 'fy': 0, 'spin': -3, 'girl': 0}[n], 'linear'], [34.6, x, 'smooth']]
gira = [-869, en(g, LLEGA - 12.5) - 360]
suave = lambda x: x * x * (3 - 2 * x)
viaje = {'s': lambda e: 1.5 * (0.37 / 1.5) ** e, 'fy': lambda e: -1215 * (1 - e), 'oy': lambda e: 1010, 'fx': lambda e: 0,
         'spin': lambda e: gira[0] + (gira[1] - gira[0]) * e, 'girl': lambda e: -12.3 * (1 - e)}
hasta('drop', 34.6, *viaje)
pistas('nombre')['girl'] = [[0, 0]]
for n, f in viaje.items():
    paso = [[round(SALE + i / 30, 4), round(f(suave(min(1, i / 30 / (LLEGA - SALE)))), 4), 'linear'] for i in range(int((LLEGA - SALE) * 30) + 2)]
    pistas('drop')[n] += [k for k in paso if k[0] <= CORTE + 0.04]
    vuelta = 360 if n == 'spin' else 0
    desde('nombre', LLEGA - 12.5, **{n: [[round(k[0] - 12.5, 4), k[1] + vuelta, 'linear'] for k in paso if k[0] >= CORTE - 0.04]})
pistas('drop')['front'] = [k for k in pistas('drop')['front'] if k[0] < 34] + [[36, 1]]
pistas('nombre')['front'] = [[22.5, 1], [22.95, 0, 'linear']]
for n, k in {'rim': [[22.5, 1]], 'girlK': [[22.5, 1]], 'party': [[22.5, 1]], 'rays': [[22.5, 0.7], [23.3, 0, 'linear']], 'hands': [[22.5, 0]]}.items():
    desde('nombre', 22.9, **{n: k})
pistas('nombre')['lamps'][-1][0] = 25.0      # las 24 luces se completan mientras se dice «24 horas»
E['drop']['captionWords'] += [{'word': 'Damian', 'start': 2.21, 'end': 2.53}, {'word': 'Lazarus', 'start': 2.53, 'end': 2.99}]
E['drop']['captionKeywords'] += ['damian', 'lazarus']
E['drop']['narration'] += ' Damian Lazarus'
for sid in ('proxima', 'cierre'):            # la etiqueta sigue a la vista al empezar el cierre
    for x in capa(sid)['labels']:
        for r in x['lines']:
            if r['text'] == 'TULUM':
                r.update(text='AHORA EN TULUM', size=40)

# nombre (acaba en 27.5) → próxima (empieza en 39): el mapa se cierra sobre la fecha
pistas('nombre')['map'] = [k for k in pistas('nombre')['map'] if k[0] < 27.05]
pistas('proxima')['dosel'] = [[0, 0]]
hasta('nombre', 26.9, 'oy')                        # que el mapa no brinque de altura en la unión
pistas('nombre')['oy'].append([27.4, 1000])
pistas('proxima')['map'] = [[39, 1200], [39.22, 430, 'out'], [39.36, 0, 'in']]
capa('proxima')['mapAt'] = round(39 - (27.5 - capa('nombre')['mapAt']), 3)

# el calendario no se queda quieto; ella sale completa del acercamiento al DJ; el golpe se lee antes de girar
for n, a, z in (('s', 0.76, 0.9), ('oy', 1050, 1080)):
    for k in pistas('mayas')[n]:
        if abs(k[0] - 13.58) < 0.02:
            k[1] = a
        elif abs(k[0] - 16.43) < 0.02:
            k[1] = z
pistas('mayas')['roll'] = [[12.9, 0], [13.58, -5, 'dive'], [16.43, 4, 'linear'], [16.78, 0, 'settle']]
pistas('fiesta')['girl'] = [k for k in pistas('fiesta')['girl'] if k[0] <= 3.6] + [[5.57, -14.5], [5.82, -22, 'in'], [6.5, -22], [6.91, -14.5, 'out'], [8, -14.5], [8.2, 0, 'hold']]
i = next(i for i, k in enumerate(pistas('drop')['spin']) if k[0] == 33.1)
pistas('drop')['spin'][i:i] = [[32.32, -674, 'linear'], [32.8, -790, 'pull']]
capa('drop')['rings'] = [r for r in capa('drop')['rings'] if abs(r['at'] - 33.14) > 0.02]

# actuación: voltean en tres cuartos hacia lo que importa, y el público no hace todo lo mismo
def actua(lista, *nuevos):
    """Suma gestos por segundo; si ya hay uno en ese instante, lo completa."""
    por = {a['at']: a for a in lista}
    for a in nuevos:
        por[a['at']] = {**por.get(a['at'], {}), **a}
    return sorted(por.values(), key=lambda a: a['at'])


izq, der, frente = ({'side': 'left', 'look': [-0.7, 0.1]}, {'side': 'right', 'look': [0.7, 0.1]}, {'side': 'front', 'look': [0, 0]})
ella = actua(capa('gancho')['girl']['acts'],
             {'at': 3.35, **der}, {'at': 3.6, **der}, {'at': 7.0, **frente},                       # ve aparecer al DJ
             {'at': 31.41, 'side': 'right'}, {'at': 31.9, 'side': 'front'},                         # apagón: voltea hacia la aguja
             {'at': 33.3, **der}, {'at': 34.7, **frente},
             {'at': 41.0, **izq}, {'at': 41.65, 'pose': 'idle', 'face': 'talk'}, {'at': 41.86, 'pose': 'shrug', **frente},  # busca y pregunta
             {'at': 42.41, 'side': 'right'}, {'at': 43.4, 'pose': 'idle', 'face': 'happy', **frente})
dj = actua(capa('gancho')['djActs'],
           {'at': 4.1, **izq}, {'at': 5.2, **frente}, {'at': 5.98, 'side': 'left', 'look': [-0.7, 0.3]}, {'at': 6.6, 'side': 'right', 'look': [0.7, 0.3]}, {'at': 7.13, 'side': 'front'},
           {'at': 33.1, 'pose': 'cheer', 'side': 'left', 'look': [-0.7, 0.3]}, {'at': 33.75, 'side': 'right', 'look': [0.7, 0.3]}, {'at': 34.15, 'pose': 'wave', **frente})  # saluda cuando se dice su nombre
publico = [
    {'pose': 'clap', 'dance': 'sway', **der},
    {'pose': 'cheer', 'dance': 'jump', 'acts': [{'at': 33.8, **der}]},
    {'pose': 'idle', 'dance': 'groove', 'face': 'happy', **der, 'acts': [{'at': 7.4, 'face': 'talk'}, {'at': 34.0, 'pose': 'cheer', 'face': 'grin', **frente}]},
    {'pose': 'idle', 'dance': 'groove', **izq, 'acts': [{'at': 34.2, **frente}]},
    {'pose': 'cheer', 'dance': 'jump', 'back': True},
    {'pose': 'clap', 'dance': 'sway', **izq},
    {'pose': 'cheer', 'dance': 'jump', 'acts': [{'at': 7.2, **der}, {'at': 33.7, **der}, {'at': 34.3, **izq}]},
    {'pose': 'idle', 'dance': 'groove', **izq, 'acts': [{'at': 33.9, 'pose': 'cheer'}]},
]
for sid in E:
    l = capa(sid)
    l['girl'] = {**l['girl'], 'acts': ella}
    l['djActs'], l['frontActs'] = dj, publico
# en `nombre` (22.5) la gente sigue como quedó al terminar `drop` (35)
fin = lambda acts: [{k: x for a in acts for k, x in a.items()} | {'at': 0}] if acts else []
capa('nombre')['djActs'] = fin(dj)
capa('nombre')['frontActs'] = [{**p, 'acts': fin(p.get('acts'))} for p in publico]
capa('nombre')['girl'] = {**capa('nombre')['girl'], 'acts': [{'at': 0, 'pose': 'cheer', 'face': 'grin', **frente}]}

orden = ['gancho', 'fiesta', 'fecha', 'mayas', 'hora', 'negro', 'drop', 'nombre', 'proxima', 'cierre']
for s in E.values():
    s['id'] = s['id'].replace('disco-', 'corto-')
v['scenes'] = [E[s] for s in orden]
v['beatRests'] = [[TIM['negro'], TIM['drop']]]
v['voiceover'], v['music'] = 'audio/day-zero-corto.mp3', 'audio/day-zero-corto-musica.mp3'
v['title'] += ' (35 s)'

# la voz y la imagen se cortan por separado: que coincidan palabra por palabra
T, t, voz = 60 / TIM['bpm'], 0.0, iter(TIM['words'])
for s in v['scenes']:
    for w in s['captionWords']:
        dicho = next(voz)
        assert abs(t + w['start'] - dicho['start']) < 0.05, (s['id'], w, dicho, t)
    t += s['duration']
assert abs(t - TIM['beats'] * T) < 0.02, t
json.dump(v, open('videos/day-zero-corto.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(f'videos/day-zero-corto.json {t:.2f} s')
