"""Escribe videos/refranes.json (subtítulos con los tiempos de Whisper y las palabras del guion) y src/lib/bocasRefranes.json (el pico del guajolote).
    python3 scripts/refranes.py"""
import json
import re
import subprocess
from pathlib import Path

import numpy as np

RAIZ = Path(__file__).resolve().parent.parent
DUR = 45.5
voz = json.loads((RAIZ / 'public/audio/fuente/refranes-voz.json').read_text())
x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', str(RAIZ / 'public/audio/fuente/refranes-voz.mp3'), '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)
todo = np.zeros(int(DUR * 16000), np.float32)
todo[:len(x)] = x[:len(todo)]
nivel = np.sqrt(np.convolve(todo ** 2, np.ones(640) / 640, 'same'))[::160]
nivel = nivel / np.percentile(nivel, 99)
suena = nivel > 0.07
# Whisper pega el principio de una palabra al final de la anterior aunque haya pausa: se recorre hasta donde de verdad empieza a sonar
for w in voz:
    i, j = int(w[0] * 100), int(w[1] * 100)
    calla = [q for q in range(i, j - 5) if not suena[max(i, q - 11):q + 1].any() and q - i >= 8]
    if calla and suena[i:calla[-1] - 10].sum() <= 14:
        w[0] = round((calla[-1] + 1) / 100 - 0.03, 2)
# «de acuerdo» se dice junto y el silencio de la «c» engaña al ajuste: medido en la onda
k = next(i for i, w in enumerate(voz) if w[2].startswith('acuerdo'))
voz[k - 2][1], voz[k - 1][:2], voz[k][:2] = 15.42, [15.42, 15.52], [15.52, 15.94]
GRUPOS = '''Al que madruga…|Dios lo ayuda.|No por mucho madrugar…|amanece más temprano.|¿Entonces?|¿Me levanto…|o no me levanto?|Los dos me los dijo mi abuela.|El mismo día.|Ni don Quijote y Sancho|se ponen de acuerdo:|uno dice|que hay que madrugar…|y el otro,|que mejor te ayude Dios.|¿Quién tiene razón?|Los dos.|Porque un refrán|no es una ley.|Es una frase corta,|sacada de la experiencia…|y cada quien saca|la que le conviene.|Por eso a tu abuela|nunca le has ganado.|¿Llegas tarde?|Camarón que se duerme,|se lo lleva la corriente.|¿Llegas corriendo?|Vísteme despacio,|que llevo prisa.|Ya ni le contesto.|¿Cuál es el mejor refrán|que te han dicho?'''.split('|')
pal = [(w, k == 0) for g in GRUPOS for k, w in enumerate(g.split())]
assert len(pal) == len(voz), [(p[0], v[2]) for p, v in zip(pal, voz)]
CLAVE = ['madruga…', 'ayuda.', 'madrugar…', 'temprano.', '¿Entonces?', 'levanto…', 'abuela.', 'mismo', 'Quijote', 'Sancho', 'razón?', 'dos.', 'refrán', 'ley.', 'corta,', 'experiencia…', 'conviene.', 'ganado.', 'tarde?', 'Camarón', 'corriente.', 'corriendo?', 'despacio,', 'contesto.', 'mejor', 'dicho?']
palabras = [{'word': w, 'start': a, 'end': b, **({'salto': True} if s else {})} for (w, s), (a, b, _) in zip(pal, voz)]
CORTES = [float(q) for q in re.findall(r"^  \{t: ([\d.]+)", (RAIZ / 'src/lib/caricaturaRefranes.ts').read_text(), re.M)]
for a, b in zip(palabras, palabras[1:]):   # la frase ya dicha se quita en el corte de toma, no después
    c = [q for q in CORTES if a['end'] <= q < b['start']]
    if c and b.get('salto'):
        a['hasta'] = c[0]
FORMA = {'a': 'A', 'á': 'A', 'e': 'E', 'é': 'E', 'i': 'I', 'í': 'I', 'y': 'I', 'o': 'O', 'ó': 'O', 'u': 'O', 'ú': 'O', 'm': 'M', 'b': 'M', 'p': 'M'}
boca = np.full(int(DUR * 15) + 1, 'M')
for w in palabras:
    i, j = int(w['start'] * 100), int(w['end'] * 100)
    son = np.where(nivel[i:j] > 0.1)[0]
    if not len(son):
        continue
    a, b = (i + son[0]) / 100, (i + son[-1] + 1) / 100
    l = re.sub('[^a-záéíóú]', '', w['word'].lower().replace('qu', 'k').replace('gue', 'ge').replace('h', ''))
    l = 'i' if l == 'y' else l
    peso = [1.7 if FORMA.get(c, 'M') != 'M' else 1 for c in l]
    t = a + (b - a) * np.concatenate([[0], np.cumsum(peso)]) / sum(peso)
    for c, t0, t1 in zip(l, t, t[1:]):
        f = FORMA.get(c)
        for k in range(int(np.ceil(t0 * 15 - 0.5)), int(np.ceil(t1 * 15 - 0.5))):
            fuerte = nivel[min(len(nivel) - 1, int((k + 0.5) / 15 * 100))]
            boca[k] = 'C' if f is None else f if f != 'A' or fuerte > 0.5 else 'E'
        if f == 'M':
            boca[int(round(t0 * 15))] = 'M'
k = 0
while k < len(boca) - 1:   # cada forma dura dos dibujos o más; el cierre de M, B o P puede durar uno
    if 'M' in boca[k:k + 2] and boca[k] != boca[k + 1]:
        k += 1
        continue
    g = min(boca[k:k + 2], key='MAOEIC'.index)
    boca[k:k + 2] = g
    k += 2
    while k < len(boca) and boca[k] == g:
        k += 1
(RAIZ / 'src/lib/bocasRefranes.json').write_text(json.dumps(''.join(boca)) + '\n')
escena = {'id': 'refranes', 'duration': DUR, 'narration': ' '.join(w for w, _ in pal), 'captionKeywords': CLAVE, 'captionWords': palabras,
          'layers': [{'type': 'caricatura', 'x': 0, 'y': 0, 'enter': 'none', 'z': 5, 'escena': 'refranes'}], 'bg': {'type': 'space', 'glow': '#231d42'}}
video = {
    'title': 'Los refranes que se pelean', 'fps': 30, 'grain': 0, 'sfx': False, 'voiceover': 'audio/refranes.mp3',
    'captions': {'mode': 'title', 'y': 236, 'size': 66, 'scrim': False, 'hold': 1.2, 'highlight': '#ffc83d'},
    'scenes': [escena],
    'cover': {'kicker': 'Refranes', 'kickerSize': 54, 'lines': [[['¿Me levanto', None]], [['o no?', '#ffc83d']]], 'at': 12.95, 'scene': {**escena, 'id': 'portada', 'duration': DUR, 'layers': [{**escena['layers'][0], 't0': 100}]}},
}
(RAIZ / 'videos/refranes.json').write_text(json.dumps(video, ensure_ascii=False, indent=1) + '\n')
print(' '.join(f"{w['start']}-{w['end']}:{w['word']}" for w in palabras))
