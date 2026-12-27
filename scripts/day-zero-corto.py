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
hasta('drop', 34.62, 'dosel')
g = pistas('nombre')['spin']
en = lambda k, t: next(a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]) for a, b in zip(k, k[1:]) if a[0] <= t <= b[0])
hasta('drop', 34.6, 'spin')
pistas('drop')['spin'].append([35, round(en(g, 22.5) - 360, 2), 'in'])
hasta('drop', 34.85, 's')
pistas('drop')['s'].append([35, 1.45, 'in'])      # el acercamiento termina justo donde empieza el alejamiento
desde('nombre', 22.9, s=[[22.5, 1.45], [22.88, 0.37, 'pull']], oy=[[22.5, 1016], [22.64, 1150, 'out'], [22.88, 1010]], rim=[[22.5, 1]], girlK=[[22.5, 1]], party=[[22.5, 1]],
      rays=[[22.5, 0.7], [23.3, 0, 'linear']], hands=[[22.5, 0]])
gente = {'type': 'counter', 'x': 520, 'y': 1450, 'to': 0, 'text': 'Damian Lazarus', 'label': 'DJ y fundador', 'at': 0.45, 'exitAt': 3.3, 'exit': 'fade', 'enter': 'snap', 'size': 70, 'labelSize': 42}
E['nombre']['layers'].append(gente)

# nombre (acaba en 27.5) → próxima (empieza en 39): el mapa se cierra sobre la fecha
pistas('nombre')['map'] = [k for k in pistas('nombre')['map'] if k[0] < 27.05]
pistas('proxima')['dosel'] = [[0, 0]]
hasta('nombre', 26.9, 'oy')                        # que el mapa no brinque de altura en la unión
pistas('nombre')['oy'].append([27.4, 1000])
pistas('proxima')['map'] = [[39, 1200], [39.22, 430, 'out'], [39.36, 0, 'in']]
capa('proxima')['mapAt'] = round(39 - (27.5 - capa('nombre')['mapAt']), 3)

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
