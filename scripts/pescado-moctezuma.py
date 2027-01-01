"""Escribe videos/pescado-moctezuma.json: subtítulos con los tiempos de Whisper y las palabras como van en el guion.
    python3 scripts/pescado-moctezuma.py"""
import json
import subprocess
from pathlib import Path

import numpy as np

RAIZ = Path(__file__).resolve().parent.parent
voz = json.loads((RAIZ / 'public/audio/fuente/pescado-moctezuma-voz.json').read_text())
# Whisper pega el principio de una palabra al final de la anterior aunque haya pausa: se recorre hasta donde de verdad empieza a sonar
x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', str(RAIZ / 'public/audio/fuente/pescado-moctezuma-voz.mp3'), '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)
nivel = np.sqrt(np.convolve(x ** 2, np.ones(320) / 320, 'same'))[::160]   # cada 10 ms
suena = nivel > nivel.max() * 0.06
for k, (a, b, w) in enumerate(voz):
    i, j = int(a * 100), int(b * 100)
    calla = np.where(~suena[i:j])[0]
    # el último silencio de 0.12 s o más dentro de la palabra es la pausa de antes; si ya sonó algo de la palabra, es una pausa suya
    for q in calla[::-1]:
        if q >= 11 and not suena[i + q - 11:i + q + 1].any() and i + q < j - 5 and suena[i:i + q - 11].sum() <= 14:
            voz[k][0] = round((i + q + 1) / 100 - 0.03, 2)
            if voz[k][0] - a > 0.08:
                print(f'{w}: {a} → {voz[k][0]}')
            break
# la pregunta del cierre se grabó aparte (tiempos medidos en pescado-moctezuma-pregunta.mp3; entra en PREGUNTA del script de audio)
voz += [[47.65, 47.76, '¿Y'], [47.76, 47.84, 'si'], [47.84, 47.93, 'los'], [47.93, 48.3, 'peces'], [48.3, 48.42, 'de'], [48.42, 49.5, 'Moctezuma'], [49.78, 49.92, 'ya'], [49.92, 50.15, 'vivían'], [50.15, 50.26, 'en'], [50.26, 51.9, 'Tenochtitlan?']]
# frases que salen juntas en pantalla: la palabra con la que empieza cada una (por número)
GRUPOS = '''Dicen que a Moctezuma|le llevaban pescado|fresco del mar…|corriendo.|Más de trescientos kilómetros,|por relevos.|¿Y quién lo vio?|Hernán Cortés|vio su mesa.|Y sí, había pescado.|Hasta le ponían brasas|debajo del plato|para que no se enfriara.|Pero no dice|que llegara del mar.|Los corredores|también existieron:|los painani.|Llevaban noticias|de guerra.|¿Y el pescado?|Quien lo cuenta|es Clavijero,|un jesuita de Veracruz…|en 1780.|Más de dos siglos después.|Pudo pasar.|Pero no encontré|a nadie que lo viera.|Lo que sí cuentan|los cronistas|es que sus aves comían|diez arrobas|de pescado al día:|más de cien kilos.|En ese palacio,|los que comían|pescado fresco|todos los días…|eran los pájaros.|¿Y si los peces|de Moctezuma…|ya vivían|en Tenochtitlan?'''.split('|')
pal = [(w, k == 0) for g in GRUPOS for k, w in enumerate(g.split())]
assert len(pal) == len(voz), (len(pal), len(voz), [(a[0], b[2]) for a, b in zip(pal, voz)])
CLAVE = ['Moctezuma', 'corriendo.', 'trescientos', 'vio?', 'pescado.', 'brasas', 'mar.', 'painani.', 'guerra.', 'pescado?', 'Clavijero,', '1780.', 'siglos', 'nadie', 'diez', 'cien', 'pájaros.', 'Tenochtitlan?']
palabras = [{'word': w, 'start': a, 'end': b, **({'salto': True} if s else {})} for (w, s), (a, b, _) in zip(pal, voz)]
video = {
    'title': 'El pescado de Moctezuma: ¿quién lo vio?', 'fps': 30, 'grain': 0, 'sfx': False, 'voiceover': 'audio/pescado-moctezuma.mp3',
    'captions': {'mode': 'title', 'y': 236, 'size': 66, 'scrim': False, 'hold': 1.2, 'highlight': '#ffc83d'},
    'scenes': [{'id': 'pescado', 'duration': 51.9, 'narration': ' '.join(w for w, _ in pal), 'captionKeywords': CLAVE, 'captionWords': palabras,
                'layers': [{'type': 'caricatura', 'x': 0, 'y': 0, 'enter': 'none', 'z': 5, 'escena': 'pescado'}], 'bg': {'type': 'space', 'glow': '#231d42'}}],
}
video['cover'] = {'kicker': 'El pescado de Moctezuma', 'kickerSize': 54, 'lines': [[['¿Y quién', None]], [['lo vio?', '#ffc83d']]], 'at': 6.87,
                  'scene': {**video['scenes'][0], 'id': 'portada', 'duration': 47}}
(RAIZ / 'videos/pescado-moctezuma.json').write_text(json.dumps(video, ensure_ascii=False, indent=1) + '\n')
