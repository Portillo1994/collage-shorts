"""Portadas de «La subida infinita» (tres conceptos): videos/subida-infinita.portada-{a,b,c}.json.

Se dibujan con el motor (sin subtítulos, todo quieto) y se sacan con:
  npm run still -- videos/subida-infinita.portada-a.json 1
Todo lo importante va dentro del recorte 3:4 (y = 240–1680).
"""
import json, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
video = json.load(open(ROOT / 'videos/subida-infinita.json'))
orillas = next(s for s in video['scenes'] if s['id'].startswith('orillas'))['layers'][0]
_, U, G = orillas['track'][len(orillas['track']) // 2]
BELL_AT = orillas['bellAt']
still = lambda u, g: [[-2, u, g], [20, u, g]]  # la escalera quieta

CONCEPTS = {
    # A — la pregunta del gancho: el escalador de cerca y la cima de neón que nunca llega
    'a': {'track': still(0.0, 0.0), 'cam': [{'b': 0, 'x': 600, 'y': 700, 's': 1.5, 'punch': 0}],
          'cover': {'lines': ['¿NUNCA', 'TERMINA?'], 'hi': [1], 'y': 520, 'size': 150}},
    # B — el truco: varias copias una octava aparte dentro de la campana de volumen
    'b': {'track': still(U, G), 'cam': [{'b': 0, 'x': 560, 'y': 420, 's': 0.74, 'punch': 0}], 'copies': 1, 'bell': 1, 'bellAt': BELL_AT,
          'cover': {'lines': ['NO ES', 'UNA NOTA'], 'hi': [1], 'y': 500, 'size': 150}},
    # C — el nombre: el poste infinito de la escalera, plano abierto
    'c': {'track': still(0.37, 0.37), 'cam': [{'b': 0, 'x': 540, 'y': 760, 's': 0.82, 'punch': 0}],
          'cover': {'lines': ['TONO DE', 'SHEPARD'], 'hi': [1], 'y': 500, 'size': 140}},
}
for k, c in CONCEPTS.items():
    cover = {'title': f'La subida infinita · portada {k.upper()}', 'fps': 30, 'bpm': 124, 'sfx': False, 'grain': 0.1,
             'scenes': [{'id': 'portada', 'duration': 2, 'bg': {'type': 'paper', 'color': '#121116'}, 'transition': 'cut',
                         'layers': [{'type': 'shepard', 'x': 540, 'y': 960, **c}]}]}
    (ROOT / f'videos/subida-infinita.portada-{k}.json').write_text(json.dumps(cover, ensure_ascii=False, indent=1) + '\n')
print('ok', U, G, BELL_AT)
