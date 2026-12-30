"""«¿Cancelarías tu fiesta si nadie te da permiso?» (Frecuencia Lab): la fiesta que se muda de la montaña a la playa. Un mundo que se recorre siempre a la derecha y da la vuelta.
Lee videos/universo-paralello.timing.json (scripts/universo-paralello-audio.py). Uso: python3 scripts/universo-paralello.py  →  videos/universo-paralello.json
"""
import json
import subprocess
from pathlib import Path

import numpy as np

RAIZ = Path(__file__).resolve().parent.parent
R = json.load(open(RAIZ / 'videos/universo-paralello.timing.json'))
T, FPS, W = 60 / R['bpm'], 30, R['words']
FIN = R['beats'] * T
ORDEN = ['gancho', 'montana', 'permisos', 'mudanza', 'golpe', 'alok', 'taquilla', 'cierre']
L, PUEBLO, MAR, TAQ, LADO = 12500, 2800, 6500, 8300, 10700  # los mismos lugares que src/lib/paralello.ts
suelta = lambda s: s.lower().strip('¿?¡!.,;:«»')

# Whisper pega las palabras de una o dos letras («y», «lo», «o») a la anterior aunque haya pausa en medio: se corren a donde la voz vuelve
voz = np.abs(np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', str(RAIZ / 'public/audio/universo-paralello.mp3'), '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], capture_output=True, check=True).stdout, np.int16).astype(float))
nivel = np.array([voz[i:i + 160].max() for i in range(0, len(voz) - 160, 160)])  # un dato cada 10 ms
suena = nivel > nivel.max() * 0.045
vuelve = [i / 100 for i in range(7, len(suena)) if suena[i] and not suena[i - 7:i].any()]
for w, sig in zip(W, W[1:]):
    t = next((v for v in vuelve if w['start'] + 0.08 < v < sig['start']), None)
    if t and w['word'].isalpha() and len(w['word']) <= 2:
        print(f"  «{w['word']}» {w['start']:.2f} → {t:.2f}")
        w['start'], w['end'] = round(t - 0.02, 3), max(w['end'], round(t + 0.06, 3))
y_los = next(w for w, sig in zip(W, W[1:]) if suelta(w['word']) == 'y' and suelta(sig['word']) == 'los')
y_los['start'] = max(y_los['start'], round(next(w['start'] for w in W if suelta(w['word']) == 'los' and w['start'] > y_los['start']) - 0.12, 3))


def dice(txt, n=0):
    return round([w for w in W if suelta(w['word']) == txt][n]['start'], 3)


GOLPE = round(R['golpe'] * T, 3)
m = {
    'nadie': dice('nadie'), 'permiso': dice('permiso'), 'ellos': dice('ellos'), 'llevaron': dice('llevaron'), 'montana': round(R['scenes']['montana'] * T, 3),
    'swarup': dice('swarup'), 'amigos': dice('amigos'), 'arman': dice('arman'), 'setecientas': dice('700'),
    'llegan': dice('llegan'), 'presiones': dice('presiones'), 'permisos': dice('permisos'), 'negados': dice('negados'), 'apaga': round(R['apaga'] * T + 0.33, 3), 'fogata': round(R['apaga'] * T + 0.33 + 0.28, 3), 'ultima': dice('última'),
    'salta': dice('cambian') - 0.1, 'mudanza': dice('2003') - 0.15, 'llega': dice('resultado') - 0.1, 'resultado': dice('resultado'),
    'golpe': GOLPE, 'universo': dice('universo'), 'siete': dice('siete'), 'veinte': dice('20'), 'esperadas': dice('esperadas'),
    'ahi': dice('ahí'), 'dosmilcuatro': dice('2004'), 'casi': dice('casi'), 'nino': dice('niño'), 'hijo': dice('hijo'), 'hoy': dice('hoy'), 'alok': dice('alok'),
    'edicion': dice('edición'), 'agotados': dice('agotados'), 'cierre': dice('tú'), 'donde': dice('dónde'), 'montana2': dice('montaña'), 'playa': dice('playa', 2),
}
pratigi, diecinueve, veintisiete, conoces = dice('pratigi'), dice('19'), dice('27'), dice('conoces')
playa_, bahia = dice('playa', 1) - 0.15, dice('bahía') - 0.15
m['arena'], m['bahia'], m['mar'] = playa_, bahia, dice('mar')
g = m

tomas = [
    # 1. la fiesta y el sello; Peludo se lleva la bocina
    {'t': 0, 'x': 215, 'y': -330, 'zoom': 1.15}, {'t': 0.25, 'x': 60, 'y': -250, 'zoom': 0.98, 'dur': 1.1}, {'t': g['permiso'] - 0.15, 'x': 110, 'y': -330, 'zoom': 1.16, 'dur': 0.35},
    {'t': g['ellos'], 'x': 480, 'y': -300, 'zoom': 1.15, 'dur': 0.5}, {'t': g['llevaron'], 'x': 1500, 'y': -260, 'zoom': 0.95, 'dur': 1.3},
    # 2. la primera fiesta: Swarup, la fogata y poca gente
    {'t': g['montana'], 'x': 650, 'y': -300, 'zoom': 0.9, 'dur': 0}, {'t': g['montana'] + 0.05, 'x': 430, 'y': -270, 'zoom': 1.02, 'dur': 1.9},
    {'t': g['swarup'] - 0.3, 'x': 10, 'y': -400, 'zoom': 1.75, 'dur': 0.55}, {'t': g['amigos'], 'x': 250, 'y': -330, 'zoom': 1.2, 'dur': 0.6}, {'t': g['setecientas'] - 0.25, 'x': 0, 'y': -240, 'zoom': 0.8, 'dur': 0.7}, {'t': g['setecientas'] + 0.92, 'zoom': 0.86, 'dur': 0.8},
    # 3. llueven papeles y se va la luz
    {'t': g['llegan'] - 0.1, 'x': 0, 'y': -390, 'zoom': 1.2, 'dur': 0.5}, {'t': g['llegan'] + 0.42, 'zoom': 1.27, 'dur': g['negados'] - g['llegan'] - 0.54}, {'t': g['negados'] - 0.1, 'x': 0, 'y': -410, 'zoom': 1.33, 'dur': 0.4}, {'t': g['fogata'], 'x': 960, 'y': -270, 'zoom': 1.12, 'dur': 0}, {'t': g['fogata'] + 0.01, 'x': 940, 'zoom': 1.25, 'dur': 1.2},
    {'t': g['salta'], 'x': 2380, 'y': -330, 'zoom': 0.9, 'dur': 0}, {'t': g['salta'] + 0.01, 'x': 3800, 'zoom': 0.95, 'dur': g['mudanza'] - g['salta'] - 0.01, 'curva': 'entra2'},
    # 4. la fila camina al mar
    {'t': g['mudanza'], 'x': 6630, 'y': -310, 'zoom': 0.98, 'dur': bahia - g['mudanza'], 'curva': 'sale2'},
    {'t': playa_, 'x': MAR - 1420, 'y': -350, 'zoom': 0.95, 'dur': 0.42}, {'t': playa_ + 0.43, 'x': MAR - 900, 'zoom': 1.0, 'dur': bahia - playa_ - 0.44},  # el resto de la fila: palmera inflable, bocinas y Larguirucho
    {'t': bahia, 'x': MAR + 60, 'y': -310, 'zoom': 1.02, 'dur': 0.42},
    {'t': g['resultado'] + 0.05, 'x': MAR + 300, 'y': -390, 'zoom': 1.02, 'dur': 0.7},
    # 5. cae la torre y se abre todo
    {'t': GOLPE + 0.1, 'x': MAR, 'y': -290, 'zoom': 0.8, 'dur': 0.32}, {'t': g['universo'] - 0.05, 'x': MAR, 'y': -330, 'zoom': 1.1, 'dur': 0.9},
    # 6. el niño que creció
    {'t': g['ahi'] - 0.35, 'x': MAR - 130, 'y': -290, 'zoom': 1.05, 'dur': 0}, {'t': g['ahi'] - 0.3, 'zoom': 1.15, 'dur': g['casi'] - g['ahi'] + 0.08}, {'t': g['casi'] - 0.2, 'x': MAR, 'y': -400, 'zoom': 1.6, 'dur': 0.5}, {'t': g['hijo'], 'x': MAR - 200, 'y': -350, 'zoom': 1.2, 'dur': 0.5}, {'t': g['hoy'], 'x': MAR, 'y': -400, 'zoom': 1.15, 'dur': 0.3}, {'t': g['conoces'] if 'conoces' in g else conoces, 'x': MAR, 'y': -470, 'zoom': 1.6, 'dur': 0.8},
    # 7. taquilla
    {'t': g['edicion'] - 0.15, 'x': TAQ - 420, 'y': -290, 'zoom': 0.92, 'dur': 0.85}, {'t': diecinueve + 0.35, 'x': TAQ + 155, 'y': -300, 'zoom': 1.07, 'dur': g['agotados'] - diecinueve - 0.57}, {'t': g['agotados'] - 0.2, 'x': TAQ + 185, 'y': -340, 'zoom': 1.2, 'dur': 0.35},
    # 8. entre los dos mundos, y de vuelta a la montaña
    {'t': g['cierre'] - 0.25, 'x': LADO, 'y': -290, 'zoom': 1.0, 'dur': 0.95}, {'t': g['donde'] + 0.6, 'x': LADO - 40, 'y': -320, 'zoom': 1.08, 'dur': 0.7}, {'t': g['montana2'] - 0.25, 'x': LADO + 70, 'y': -345, 'zoom': 1.14, 'dur': 0.45}, {'t': g['playa'] - 0.35, 'x': LADO - 130, 'y': -310, 'zoom': 1.06, 'dur': 0.5}, {'t': g['playa'] + 0.5, 'x': L + 215, 'y': -330, 'zoom': 1.15, 'dur': FIN - g['playa'] - 0.5},
]
placas = [
    {'t': g['montana'] + 1.0, 'hasta': g['swarup'] - 0.1, 'txt': 'CHAPADA DOS VEADEIROS', 'tam': 40}, {'t': g['swarup'], 'hasta': g['amigos'] + 0.35, 'txt': 'SWARUP', 'tam': 56}, {'t': g['setecientas'] + 0.1, 'hasta': g['llegan'] - 0.1, 'txt': 'SEGÚN SU FUNDADOR', 'tam': 42},
    {'t': g['llegan'], 'hasta': g['permisos'], 'txt': 'TERCERA EDICIÓN', 'tam': 46},
    {'t': pratigi, 'hasta': g['llega'], 'txt': 'CASI 900 KM', 'tam': 52},
    {'t': g['veinte'] + 0.1, 'hasta': g['ahi'] - 0.32, 'txt': 'SEGÚN LA ORGANIZACIÓN', 'x': 540, 'y': 530, 'tam': 40},
    {'t': g['hijo'] - 0.1, 'hasta': g['hoy'] - 0.05, 'txt': 'CON SU GEMELO BHASKAR', 'tam': 38}, {'t': g['alok'] - 0.05, 'hasta': g['edicion'] - 0.15, 'txt': 'DJ Y PRODUCTOR', 'tam': 46},
    {'t': veintisiete, 'hasta': g['agotados'] - 0.2, 'txt': '27 DIC 2026', 'tam': 52},
]
assert all(x['t'] < y['t'] for x, y in zip(tomas, tomas[1:])), 'tomas fuera de orden'
capa = {'type': 'paralello', 'x': 0, 'y': 0, 'enter': 'none', 'bpm': R['bpm'], 'm': {k: round(v, 3) for k, v in m.items()}, 'fin': round(FIN, 4), 'tomas': tomas, 'placas': placas}

# --------------------------------------------------------------- subtítulos: un renglón por escena; cada tira entra junta
RENGLONES = """¿Cancelarías tu fiesta | si nadie te da permiso? | Ellos mejor | se la llevaron | a la playa.
Año 2000, | montañas de Brasil. | El DJ Swarup | y sus amigos | arman un fin de año | para unas | 700 personas.
Pero llegan | las presiones | y los permisos | negados. | A última hora, | cambian el festival | de pueblo.
Y en 2003, | lo llevan hasta el mar: | la playa de Pratigi, | en Bahía.
¿El resultado? | Universo Paralello: | siete escenarios | frente al mar | y más de 20 mil | personas esperadas.
Ahí tocó en 2004, | casi niño, | el hijo de Swarup. | Hoy lo conoces | como Alok.
La edición 19 | arrancó el | 27 de diciembre, | con boletos agotados.
¿Y tú, | dónde recibirías | el año: | en la montaña | o en la playa?"""
# las que preguntan «¿El resultado?» suenan antes del golpe: se leen al final de la escena de la mudanza
RENGLONES = RENGLONES.replace('en Bahía.\n¿El resultado? | ', 'en Bahía. | ¿El resultado?\n')
dicho = iter(W)
por_escena = {}
for s, renglon in zip(ORDEN, RENGLONES.split('\n')):
    por_escena[s] = []
    for tira in renglon.split(' | '):
        for i, x in enumerate(tira.split()):
            w = dict(next(dicho))
            assert suelta(w['word']) == suelta(x), (w['word'], x)
            por_escena[s].append({**w, 'word': x, 'salto': i == 0})
assert next(dicho, None) is None
CLAVE = {'gancho': ['cancelarías', 'permiso', 'playa'], 'montana': ['2000', 'swarup', '700'], 'permisos': ['presiones', 'negados', 'última', 'pueblo'], 'mudanza': ['2003', 'mar', 'pratigi', 'resultado'],
         'golpe': ['universo', 'paralello', 'siete', '20', 'mil'], 'alok': ['2004', 'niño', 'alok'], 'taquilla': ['19', 'agotados'], 'cierre': ['montaña', 'playa']}
hit = lambda t, f, v=0.7: (t, {'file': f, 'vol': v, 'dur': 1.5})
SONIDOS = [hit(0.25, 'zoom-out', 0.45), hit(g['permiso'] + 0.12, 'impacto', 0.9), hit(g['ellos'] + 0.3, 'swish', 0.6), hit(g['llevaron'], 'swish', 0.5), hit(g['swarup'] - 0.2, 'zoom-in', 0.45), hit(g['setecientas'] - 0.2, 'zoom-out', 0.45),
           hit(g['presiones'] + 0.22, 'golpe', 0.7), hit(g['permisos'] + 0.22, 'golpe', 0.7), hit(g['negados'] + 0.22, 'impacto', 0.8), hit(g['salta'], 'swish', 0.6), hit(pratigi, 'pop', 0.5), hit(GOLPE, 'impacto', 0.8), hit(GOLPE + T, 'golpe', 0.6), hit(GOLPE + 2 * T, 'golpe', 0.6)] \
    + [hit(g['siete'] + i * T / 2, 'pop', 0.4) for i in range(7)] + [hit(g['ahi'] - 0.2, 'swish', 0.5), hit(g['casi'], 'pop', 0.6), hit(g['hoy'] + 0.1, 'impacto', 0.6), hit(g['edicion'] - 0.1, 'swish', 0.6), hit(g['agotados'] + 0.02, 'golpe', 0.9), hit(g['cierre'] - 0.2, 'swish', 0.6), hit(g['montana2'], 'pop', 0.5), hit(g['playa'], 'pop', 0.5), hit(g['playa'] + 0.55, 'swish', 0.6)]
GOLPES = [(g['permiso'] + 0.14, 28, 0.05), (g['negados'] + 0.26, 20, 0.03), (GOLPE, 34, 0.06), (GOLPE + T, 16, 0.02), (GOLPE + 2 * T, 18, 0.03), (g['agotados'] + 0.05, 20, 0.03)]
inicio = [round(R['scenes'][s] * T * FPS) / FPS for s in ORDEN] + [FIN]
inicio[ORDEN.index('golpe')] = round((g['universo'] - 0.1) * FPS) / FPS
escenas = []
for i, s in enumerate(ORDEN):
    a, z = inicio[i], inicio[i + 1]
    ws = [{'word': w['word'], 'start': round(max(0, w['start'] - a), 3), 'end': round(min(w['end'], z) - a, 3), **({'salto': True} if w['salto'] else {})} for w in por_escena[s]]
    dentro = lambda t: a - 1e-6 <= t < z - 1e-6
    escenas.append({
        'id': f'paralello-{s}', 'duration': round(z - a, 4), 'transition': 'cut', 'narration': ' '.join(w['word'] for w in ws), 'captionKeywords': CLAVE[s], 'captionWords': ws,
        'bg': {'type': 'space', 'glow': '#2a1f6a', 'glowY': 1000},
        'kicks': [{'at': round(t - a, 3), 'shake': k, 'zoom': q, 'dur': 0.5} for t, k, q in GOLPES if dentro(t)], 'hits': [{'at': round(t - a, 3), **h} for t, h in SONIDOS if dentro(t)],
        'layers': [{**capa, 't0': round(a, 4)}],
    })
portada = {**capa, 't0': round(g['permiso'] + 0.62 - 1, 3), 'placas': [], 'sinPublico': True, 'sinVelo': True, 'luna': [910, 850], 'tomas': [{'t': 0, 'x': 60, 'y': -470, 'zoom': 1.12}]}
video = {
    'title': '¿Cancelarías tu fiesta si nadie te da permiso?', 'fps': FPS, 'bpm': R['bpm'], 'beatRests': [[R['apaga'], R['golpe']], [R['taquilla'], R['cierre']]], 'grain': 0.05, 'sfx': True, 'sfxVolume': 0.28, 'sfxPack': 'neon',
    'voiceover': 'audio/universo-paralello.mp3', 'music': 'audio/universo-paralello-musica.mp3', 'musicVolume': 1, 'captions': {'mode': 'title', 'y': 236, 'size': 78, 'scrim': False},
    'cover': {'kicker': 'Universo Paralello', 'kickerSize': 66, 'lines': [[['¿Fiesta', None]], [['sin permiso?', '#dcff2e']]], 'at': 1.0,
              'scene': {'id': 'paralello-portada', 'duration': 3, 'bg': {'type': 'space', 'glow': '#2a1f6a', 'glowY': 1000}, 'layers': [portada]}},
    'scenes': escenas,
}
json.dump(video, open(RAIZ / 'videos/universo-paralello.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(f'{FIN:.2f} s', dict(zip(ORDEN, [round(x, 2) for x in inicio])))

# --------------------------------------------------------------- la misma historia dentro de los fondos pintados (src/lib/paralelloPintado.ts)
import copy
v2 = copy.deepcopy(video)
placas2 = [{**x, **({'y': 1440} if x['txt'] in ('CASI 900 KM', 'SWARUP') else {'y': 850} if x['txt'].startswith('27 DIC') else {}), **({'hasta': 11.79} if x['txt'] == 'SEGÚN SU FUNDADOR' else {})} for x in placas] + [{'t': 16.0, 'hasta': g['mudanza'], 'txt': 'TERESINA DE GOIÁS', 'tam': 42, 'y': 1440}]
capa2 = {k: v for k, v in capa.items() if k != 'tomas'} | {'pintado': True, 'tomas': [], 'placas': sorted(placas2, key=lambda x: x['t'])}
MAS = [hit(9.14, 'golpe', 0.4), hit(22 * T, 'pop', 0.5), hit(18.72, 'swish', 0.5), hit(g['bahia'] + 0.3, 'golpe', 0.35)]
for e, a, z in zip(v2['scenes'], inicio, inicio[1:]):
    e['layers'] = [{**capa2, 't0': round(a, 4)}]
    e['hits'] = sorted(e['hits'] + [{'at': round(t - a, 3), **h} for t, h in MAS if a <= t < z], key=lambda h: h['at'])
v2['cover']['scene']['layers'] = [{**capa2, 't0': 1.72, 'placas': [], 'sinVelo': True, 'tomas': [{'t': 0, 'x': 0, 'y': -80, 'zoom': 1}]}]
json.dump(v2, open(RAIZ / 'videos/universo-paralello-pintado.json', 'w'), ensure_ascii=False, separators=(',', ':'))
