"""Escribe videos/pescado-moctezuma.json: subtítulos con los tiempos de Whisper y las palabras como van en el guion.
    python3 scripts/pescado-moctezuma.py"""
import json
import re
import subprocess
from pathlib import Path

import numpy as np

RAIZ = Path(__file__).resolve().parent.parent
DUR = 51.9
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
voz += [[47.58, 47.7, '¿Y'], [47.7, 47.83, 'si'], [47.83, 47.95, 'los'], [48.0, 48.34, 'peces'], [48.34, 48.42, 'de'], [48.42, 49.22, 'Moctezuma'], [49.46, 49.69, 'ya'], [49.7, 50.12, 'vivían'], [50.12, 50.24, 'en'], [50.28, 51.9, 'Tenochtitlan']]
# frases que salen juntas en pantalla: la palabra con la que empieza cada una (por número)
GRUPOS = '''Dicen que a Moctezuma|le llevaban pescado|fresco del mar…|corriendo.|Más de trescientos kilómetros,|por relevos.|¿Y quién lo vio?|Hernán Cortés|vio su mesa.|Y sí, había pescado.|Hasta le ponían brasas|debajo del plato|para que no se enfriara.|Pero no dice|que llegara del mar.|Los corredores|también existieron:|los painani.|Llevaban noticias|de guerra.|¿Y el pescado?|Quien lo cuenta|es Clavijero,|un jesuita de Veracruz…|en 1780.|Más de dos siglos después.|Pudo pasar.|Pero no encontré|a nadie que lo viera.|Lo que sí cuentan|los cronistas|es que sus aves comían|diez arrobas|de pescado al día:|más de cien kilos.|En ese palacio,|los que comían|pescado fresco|todos los días…|eran los pájaros.|¿Y si los peces|de Moctezuma…|ya vivían|en Tenochtitlan?'''.split('|')
pal = [(w, k == 0) for g in GRUPOS for k, w in enumerate(g.split())]
assert len(pal) == len(voz), (len(pal), len(voz), [(a[0], b[2]) for a, b in zip(pal, voz)])
CLAVE = ['Moctezuma', 'corriendo.', 'trescientos', 'vio?', 'pescado.', 'brasas', 'mar.', 'painani.', 'guerra.', 'pescado?', 'Clavijero,', '1780.', 'siglos', 'nadie', 'diez', 'cien', 'pájaros.', 'Tenochtitlan?']
palabras = [{'word': w, 'start': a, 'end': b, **({'salto': True} if s else {})} for (w, s), (a, b, _) in zip(pal, voz)]
# la frase ya dicha se quita en el corte de toma, no después
CORTES = [float(q) for q in re.findall(r"^  \{t: ([\d.]+)", (RAIZ / 'src/lib/caricaturaPescado.ts').read_text(), re.M)]
for a, b in zip(palabras, palabras[1:]):
    c = [q for q in CORTES if a['end'] <= q < b['start']]
    if c and b.get('salto'):
        a['hasta'] = c[0]
# el pico del guajolote: 15 dibujos por segundo; la vocal dice la forma, M, B y P lo cierran (la V suave no) y donde la voz calla se queda cerrado
PREG = (47.58, 5.98, 9.62)
q = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', str(RAIZ / 'public/audio/fuente/pescado-moctezuma-pregunta.mp3'), '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)[int(PREG[1] * 16000):int(PREG[2] * 16000)]
todo = np.zeros(int(DUR * 16000), np.float32)
todo[:len(x)] = x[:len(todo)]
i = int(PREG[0] * 16000)
todo[i:i + len(q)] = (q / np.percentile(np.abs(q), 99) * np.percentile(np.abs(x), 99))[:len(todo) - i]
nivel = np.sqrt(np.convolve(todo ** 2, np.ones(640) / 640, 'same'))[::160]
nivel = nivel / np.percentile(nivel, 99)
FORMA = {'a': 'A', 'á': 'A', 'e': 'E', 'é': 'E', 'i': 'I', 'í': 'I', 'y': 'I', 'o': 'O', 'ó': 'O', 'u': 'O', 'ú': 'O', 'm': 'M', 'b': 'M', 'p': 'M'}
boca = np.full(int(DUR * 15) + 1, 'M')
# por sílabas, donde Whisper no alcanza: medido en el nivel de la voz cada 20 ms
AJUSTE = {'Pudo': [('pudo', 31.93, 32.15)], 'pasar.': [('pasar', 32.15, 32.47)], 'peces': [('pe', 47.96, 48.2), ('ces', 48.2, 48.34)],
          'Moctezuma…': [('moc', 48.42, 48.58), ('te', 48.6, 48.73), ('zu', 48.74, 48.95), ('ma', 48.95, 49.2)],
          'Tenochtitlan?': [('te', 50.26, 50.37), ('noch', 50.37, 50.58), ('ti', 50.6, 50.74), ('tlan', 50.76, 51.02)]}
trozos = [q for w in palabras for q in (AJUSTE.get(w['word'] if w['start'] > 47 or w['word'] in ('Pudo', 'pasar.') else '') or [(w['word'], w['start'], w['end'])])]
for w, de, a_ in trozos:
    i, j = int(de * 100), int(a_ * 100)
    son = np.where(nivel[i:j] > 0.1)[0]
    if not len(son):
        continue
    a, b = (i + son[0]) / 100, (i + son[-1] + 1) / 100
    l = re.sub('[^a-záéíóú]', '', w.lower().replace('qu', 'k').replace('gue', 'ge').replace('h', '').replace('ch', 'x'))
    l = 'i' if l == 'y' else l
    if not l:
        continue
    peso = [1.7 if FORMA.get(c, 'M') != 'M' else 1 for c in l]
    t = a + (b - a) * np.concatenate([[0], np.cumsum(peso)]) / sum(peso)
    for c, t0, t1 in zip(l, t, t[1:]):
        f = FORMA.get(c)
        for k in range(int(np.ceil(t0 * 15 - 0.5)), int(np.ceil(t1 * 15 - 0.5))):
            fuerte = nivel[min(len(nivel) - 1, int((k + 0.5) / 15 * 100))]
            # la A solo abre del todo en la sílaba fuerte; las consonantes sueltas (C) casi lo cierran
            boca[k] = 'C' if f is None else f if f != 'A' or fuerte > 0.5 else 'E'
        if f == 'M':   # el cierre se tiene que ver aunque dure menos de un dibujo
            boca[int(round(t0 * 15))] = 'M'
# cada forma dura dos dibujos o más (a 15 cambios por segundo solo se ve un temblor); de dos juntas gana la que más se nota
k = 0
while k < len(boca) - 1:
    if 'M' in boca[k:k + 2] and boca[k] != boca[k + 1]:   # el cierre de una M, B o P dura un solo dibujo si junto hay vocal
        k += 1
        continue
    g = min(boca[k:k + 2], key='MAOEIC'.index)
    boca[k:k + 2] = g
    k += 2
    while k < len(boca) and boca[k] == g:
        k += 1
(RAIZ / 'src/lib/bocasPescado.json').write_text(json.dumps(''.join(boca)) + '\n')
video = {
    'title': 'El pescado de Moctezuma: ¿quién lo vio?', 'fps': 30, 'grain': 0, 'sfx': False, 'voiceover': 'audio/pescado-moctezuma.mp3',
    'captions': {'mode': 'title', 'y': 236, 'size': 66, 'scrim': False, 'hold': 1.2, 'highlight': '#ffc83d'},
    'scenes': [{'id': 'pescado', 'duration': 51.9, 'narration': ' '.join(w for w, _ in pal), 'captionKeywords': CLAVE, 'captionWords': palabras,
                'layers': [{'type': 'caricatura', 'x': 0, 'y': 0, 'enter': 'none', 'z': 5, 'escena': 'pescado'}], 'bg': {'type': 'space', 'glow': '#231d42'}}],
}
video['cover'] = {'kicker': 'El pescado de Moctezuma', 'kickerSize': 54, 'lines': [[['¿Y quién', None]], [['lo vio?', '#ffc83d']]], 'at': 6.87,
                  'scene': {**video['scenes'][0], 'id': 'portada', 'duration': 47}}
(RAIZ / 'videos/pescado-moctezuma.json').write_text(json.dumps(video, ensure_ascii=False, indent=1) + '\n')
