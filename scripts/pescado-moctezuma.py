"""Escribe videos/pescado-moctezuma.json: subtítulos con los tiempos de Whisper y las palabras como van en el guion.
    python3 scripts/pescado-moctezuma.py"""
import json
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
voz = json.loads((RAIZ / 'public/audio/fuente/pescado-moctezuma-voz.json').read_text())
# frases que salen juntas en pantalla: la palabra con la que empieza cada una (por número)
GRUPOS = '''Dicen que a Moctezuma|le llevaban pescado|fresco del mar…|corriendo.|Más de trescientos kilómetros,|por relevos.|¿Y quién lo vio?|Hernán Cortés|vio su mesa.|Y sí, había pescado.|Hasta le ponían brasas|debajo del plato|para que no se enfriara.|Pero no dice|que llegara del mar.|Los corredores|también existieron:|los painani.|Llevaban noticias|de guerra.|¿Y el pescado?|Quien lo cuenta|es Clavijero,|un jesuita de Veracruz…|en 1780.|Más de dos siglos después.|Pudo pasar.|Pero no encontré|a nadie que lo viera.|Lo que sí cuentan|los cronistas|es que sus aves comían|diez arrobas|de pescado al día:|más de cien kilos.|En ese palacio,|los que comían|pescado fresco|todos los días…|eran los pájaros.'''.split('|')
pal = [(w, k == 0) for g in GRUPOS for k, w in enumerate(g.split())]
assert len(pal) == len(voz), (len(pal), len(voz), [(a[0], b[2]) for a, b in zip(pal, voz)])
CLAVE = ['Moctezuma', 'corriendo.', 'trescientos', 'vio?', 'pescado.', 'brasas', 'mar.', 'painani.', 'guerra.', 'pescado?', 'Clavijero,', '1780.', 'siglos', 'nadie', 'diez', 'cien', 'pájaros.']
palabras = [{'word': w, 'start': a, 'end': b, **({'salto': True} if s else {})} for (w, s), (a, b, _) in zip(pal, voz)]
video = {
    'title': 'El pescado de Moctezuma: ¿quién lo vio?', 'fps': 30, 'grain': 0, 'sfx': False, 'voiceover': 'audio/pescado-moctezuma.mp3',
    'captions': {'mode': 'title', 'y': 236, 'size': 66, 'scrim': False, 'hold': 1.2, 'highlight': '#ffc83d'},
    'scenes': [{'id': 'pescado', 'duration': 47.3, 'narration': ' '.join(w for w, _ in pal), 'captionKeywords': CLAVE, 'captionWords': palabras,
                'layers': [{'type': 'caricatura', 'x': 0, 'y': 0, 'enter': 'none', 'z': 5, 'escena': 'pescado'}], 'bg': {'type': 'space', 'glow': '#231d42'}}],
}
video['cover'] = {'kicker': 'El pescado de Moctezuma', 'kickerSize': 54, 'lines': [[['¿Y quién', None]], [['lo vio?', '#ffc83d']]], 'at': 6.45,
                  'scene': {**video['scenes'][0], 'id': 'portada', 'duration': 47}}
(RAIZ / 'videos/pescado-moctezuma.json').write_text(json.dumps(video, ensure_ascii=False, indent=1) + '\n')
