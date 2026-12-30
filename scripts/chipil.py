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
    (0, 'llanto', .5), (.75, 'llanto', .45), (1.5, 'llanto', .4), (2.5, 'aire', .4), (2.72, 'pop', .6), (3.5, 'golpe', .6), (3.55, 'brillo', .4),
    (4.15, 'aire', .4), (4.35, 'pops-rapidos', .4), (5.3, 'aire', .3), (5.78, 'agua', .9), (6.24, 'agua', .7), (6.3, 'brillo', .7),
    (6.85, 'aire', .4), (7.24, 'golpe', .8), (8.8, 'papel', .5), (9.86, 'papel', .8), (10.08, 'pluma', .9), (10.5, 'pluma', .8), (10.95, 'trazo', .7),
    (11.19, 'aire', .4), (11.5, 'pasitos', .6), (12, 'pop', .5), (12.42, 'llanto', .3), (13.33, 'panza', .5), (14.09, 'panza', .5), (14.56, 'panza', .5), (14.6, 'golpe', .2),
    (15.17, 'aire', .4), (16.3, 'latido', .7), (17.02, 'panza', .45), (17.24, 'panza', .3), (17.46, 'golpe', .3), (18.32, 'aire', .35), (18.7, 'pop', .5),
    (19.71, 'aire-largo', .5), (20.05, 'pops-rapidos', .4), (20.3, 'pasitos', .5), (21.3, 'pasitos', .5), (22.3, 'pasitos', .5), (22.62, 'pop', .8), (23.24, 'golpe', .4), (23.3, 'brillo', .7), (23.4, 'pasitos', .5), (24.55, 'aire', .4), (25.0, 'golpe', .7),
    (25.31, 'aire', .4), (25.46, 'lluvia', .8), (27.6, 'lluvia', .8), (26.15, 'suspiro', .7), (26.6, 'pop', .4),
    (29.87, 'aire', .4), (30.55, 'pop', .6), (31.3, 'pop', .6), (34.6, 'brillo', .7),
    (35.57, 'aire-largo', .5), (35.7, 'pasitos', .5), (36.28, 'apapacho', .6), (36.3, 'brillo', .5), (37.3, 'aire', .3), (38.2, 'apapacho', .45), (39.3, 'aire', .4),
]
SALTOS = (1.26, 13.07, 21.21, 22.93, 24.0)  # palabras que empiezan renglón nuevo en los subtítulos
palabras = json.loads((RAIZ / 'videos/chipil.words.json').read_text())
video = {
    'title': '¿Qué significa andar «chípil»?', 'fps': 30, 'grain': 0.04, 'sfx': True, 'sfxPack': 'chipil', 'sfxVolume': 0.5,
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
