"""Escribe videos/chipil.json. Todo el dibujo está en src/lib/chipil.ts; aquí van subtítulos y sonido.
Uso: python3 scripts/chipil.py
"""
import json
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
FIN = 39.6
TEXTO = ('¿Tu hijo anda chillón y no se te despega? A lo mejor anda chípil. La palabra viene del náhuatl: tzípitl. '
         'En 1571, fray Alonso de Molina la anotó en su diccionario: «La criatura que está enferma a causa de estar su madre preñada». '
         'O sea que el niño todavía ni conoce a su hermanito, y ya lo resiente. Con los años, tzípitl pasó al español de México como chípil, '
         'y se nos quedó para algo más. Hoy también anda chípil el adulto que está triste y quiere que lo apapachen. '
         'Más de 450 años después, seguimos usando la misma palabra para pedir lo mismo: un abrazo. ¿Quién era el chípil de tu casa?')
CLAVES = ['despega', 'chípil', 'náhuatl', 'tzípitl', '1571', 'Molina', 'enferma', 'preñada', 'conoce', 'hermanito', 'resiente', 'español', 'adulto', 'triste', 'apapachen', '450', 'misma', 'abrazo']
# (segundo, sonido, volumen): cada uno cae en un gesto de src/lib/chipil.ts
SONIDOS = [
    (0, 'pasitos', .5), (.05, 'llanto', .5), (1.32, 'golpe', .25), (1.72, 'aire', .35), (2.14, 'apapacho', .55), (2.5, 'llanto', .3), (3.5, 'golpe', .6), (3.55, 'brillo', .4),
    (4.25, 'aire-largo', .5), (5.1, 'pasitos', .45), (6.2, 'agua', .55), (6.6, 'brillo', .5),
    (6.95, 'aire-largo', .5), (7.46, 'golpe', .7), (8.72, 'papel', .6), (9.05, 'aire', .4), (9.45, 'pop', .6), (9.9, 'golpe', .35), (10.05, 'pluma', .8), (10.46, 'brillo', .3),
    (10.5, 'aire', .4), (10.98, 'pluma', .9), (11.5, 'pluma', .8), (12.35, 'pluma', .8), (12.8, 'trazo', .7), (13.2, 'pluma', .7),
    (13.95, 'aire-largo', .5), (14.62, 'latido', .7), (15.35, 'aire', .3), (16.25, 'pop', .4), (17.72, 'panza', .6), (17.76, 'pop', .6), (18.18, 'golpe', .3), (18.45, 'pop', .5), (18.8, 'suspiro', .5),
    (19.82, 'aire', .4), (19.95, 'pasitos', .55), (20.95, 'pasitos', .55), (21.0, 'pops-rapidos', .4), (21.35, 'papel', .6), (21.95, 'pasitos', .5), (22.5, 'pop', .6), (22.95, 'pop', .5), (23.28, 'golpe', .6), (23.32, 'brillo', .7), (23.0, 'pasitos', .5),
    (24.25, 'aire', .4), (25.42, 'pop', .4), (26.6, 'lluvia', .8), (27.3, 'suspiro', .7), (28.05, 'aire', .25), (29.08, 'pop', .5), (29.3, 'brillo', .4),
    (29.85, 'aire', .4), (30.62, 'papel', .5), (31.35, 'aire', .4), (31.85, 'papel', .5), (32.3, 'pop', .4), (33.05, 'aire', .4), (33.55, 'pops-rapidos', .4), (33.8, 'pops-rapidos', .35), (34.78, 'pop', .55),
    (35.45, 'aire', .4), (35.75, 'pasitos', .35), (36.27, 'apapacho', .7), (36.36, 'brillo', .5), (37.1, 'aire-largo', .45), (38.2, 'pop', .35), (39.2, 'aire', .45),
]
SALTOS = (1.26, 13.07, 21.21, 22.93, 24.0)  # palabras que empiezan renglón nuevo en los subtítulos
palabras = json.loads((RAIZ / 'videos/chipil.words.json').read_text())
video = {
    'title': '¿Qué significa andar «chípil»?', 'fps': 60, 'grain': 0.04, 'sfx': True, 'sfxPack': 'chipil', 'sfxVolume': 0.5,
    'voiceover': 'audio/chipil.mp3', 'music': 'audio/chipil-musica.mp3', 'musicVolume': 1,
    'captions': {'mode': 'phrase', 'y': 356, 'size': 58, 'theme': 'papel', 'balance': True},
    'scenes': [{
        'id': 'chipil', 'duration': FIN, 'narration': TEXTO,
        'captionWords': [{'word': w, 'start': a, 'end': b, **({'salto': True} if a in SALTOS else {})} for w, a, b in palabras], 'captionKeywords': CLAVES,
        'bg': {'type': 'color', 'color': '#EAE2CD'},
        'layers': [{'type': 'chipil', 'x': 540, 'y': 960, 'enter': 'none'}],
        'hits': [{'at': a, 'file': f, 'vol': v, 'dur': 3} for a, f, v in SONIDOS],
    }],
}
(RAIZ / 'videos/chipil.json').write_text(json.dumps(video, ensure_ascii=False, indent=2) + '\n')
