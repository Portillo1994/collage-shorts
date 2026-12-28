"""Arma videos/inocentes.json: una sola escena; el dibujo completo vive en src/lib/inocentes.ts y sigue los tiempos de la voz.
Uso: python3 scripts/inocentes.py   (antes: python3 scripts/inocentes-audio.py)
"""
import json
from pathlib import Path

V = Path(__file__).resolve().parent.parent / 'videos'
palabras = [{'word': w, 'start': a, 'end': b} for w, a, b in json.load(open(V / 'inocentes.words.json'))]
FIN = 44.7
# cortes extra de los subtítulos, para no partir la fecha
for p in palabras:
    if (p['word'], round(p['start'])) in {('la', 5), ('era', 7)}:
        p['salto'] = True
# segundo, sonido, volumen
GOLPES = [
    (0.0, 'alas', .6), (0.02, 'aire', .5), (0.9, 'alas', .45), (1.76, 'golpe', .45), (1.84, 'paloma', .8), (3.46, 'aire', .5), (3.77, 'regalo', 1),
    (4.08, 'aire-largo', .7), (5.12, 'papel', .8), (5.42, 'papel', .8), (5.88, 'golpe', .9), (6.12, 'trazo', .9), (6.98, 'aire', .4), (7.16, 'pop', .7), (7.66, 'aire', .4), (8.02, 'papel', .8),
    (8.2, 'aire-largo', .7), (9.2, 'papel', .6), (11.64, 'aire', .35), (11.99, 'moneda', .9), (12.42, 'aire', .4), (12.74, 'pop', .6), (12.98, 'gallina', .9), (13.12, 'golpe', .4),
    (13.6, 'aire-largo', .7), (14.0, 'golpe', .8), (14.6, 'gallina', .35), (16.02, 'pop', .8), (16.16, 'pop', .7), (16.3, 'pop', .7), (16.42, 'brillo', .7),
    (16.84, 'aire-largo', .7), (17.26, 'hojalata', 1), (17.95, 'brillo', .8), (18.26, 'pops', .75), (19.95, 'aire', .5), (20.05, 'alas', .5), (20.5, 'paloma', .5), (22.9, 'trazo', .8), (24.3, 'trazo', 1),
    (25.0, 'aire', .5), (27.15, 'papel', .5), (28.42, 'golpe-grave', .8), *[(a, 'apagon', .5) for a in (29.3, 29.55, 29.8, 30.05)], (29.7, 'cajita', .6),
    (30.42, 'aire', .5), (31.45, 'papel', .8), (32.6, 'pop', .6), (33.3, 'aire', .3), (34.4, 'cascabel', 1), (34.95, 'aire-largo', .7), (35.45, 'cascabel', .7), (36.26, 'golpe', .7), (36.3, 'cascabel', .8), (37.1, 'pop', .6),
    (37.9, 'vuelta', 1), (38.95, 'vuelta', .9), (39.62, 'golpe', .5), (41.0, 'hojalata', .5), (41.5, 'tic', .6), (43.74, 'pops-rapidos', .8), (44.32, 'aire', .6),
]
json.dump({
    'title': '¿Te hicieron la de «inocente palomita»?', 'fps': 30, 'grain': 0.05,
    'sfx': True, 'sfxPack': 'inocentes', 'sfxVolume': 0.5,
    'voiceover': 'audio/inocentes.mp3', 'music': 'audio/inocentes-musica.mp3', 'musicVolume': 1,
    'captions': {'mode': 'phrase', 'y': 356, 'size': 58, 'theme': 'papel', 'balance': True},
    'scenes': [{
        'id': 'inocente-palomita', 'duration': FIN, 'narration': ' '.join(p['word'] for p in palabras), 'captionWords': palabras,
        'captionKeywords': ['palomita', 'regalo', 'prestado', 'Colonia', 'moños', 'charolita', 'miniatura', 'prestar', 'inocente', 'Belén', 'broma', 'documento', 'Locos', 'revés'],
        'bg': {'type': 'color', 'color': '#EAE2CD'},
        'layers': [{'type': 'inocentes', 'x': 540, 'y': 960, 'enter': 'none'}],
        'hits': [{'at': a, 'file': f, 'vol': v, 'dur': 2} for a, f, v in GOLPES],
    }],
}, open(V / 'inocentes.json', 'w'), ensure_ascii=False, indent=1)
print(len(palabras), 'palabras,', len(GOLPES), 'sonidos')
