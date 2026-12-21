"""Portadas 9:16 y 3:4 de «¿Tenochtitlan y Teotihuacan son la misma ciudad?», con las capas del propio video (sin créditos).
Cada portada es una escena fija de 1 s; todo lo importante vive en el recorte central 3:4 (y 240–1680).

  python3 scripts/portadas-teotihuacan.py        → videos/portadas-teotihuacan.json
  npm run still -- videos/portadas-teotihuacan.json 0.5 1.5 2.5
"""
import json, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
A = 'assets/teotihuacan/'
INK, CREAM, PAPER, MUST, SKY, SKY2, ACC, WINE, TERRA, GOLD, JADE = (
    '#1f1c18', '#efe6d2', '#f4eedf', '#c99a2e', '#2f6fc4', '#a9cdf0', '#e8643c', '#5b2118', '#b8452a', '#f2b84b', '#2f6b5a')
N = {'at': -5, 'enter': 'none'}
def L(type, x, y, z, **k): return {'type': type, 'x': x, 'y': y, 'z': z, **N, **k}
def tag(t, x, y, size, rot=0, bg=INK, color=PAPER): return L('label', x, y, 9, text=t, variant='tag', size=size, rotate=rot, bg=bg, color=color)
def word(t, y, size, color, **k): return {'text': t, 'at': -5, 'x': 540, 'y': y, 'size': size, 'color': color, **k}
cam = {'from': {'scale': 1}, 'to': {'scale': 1}}

escenas = [
    # A · la pregunta del gancho
    dict(id='a-misma-ciudad', bg={'type': 'sky', 'top': SKY, 'bottom': SKY2}, layers=[
        L('paper', 350, 850, 2, w=560, h=560, color=WINE, rotate=-5, seed=4),
        L('image', 350, 850, 3, src=A + 'codice-mendoza-aguila.jpg', w=460, torn=True, rotate=-5),
        L('paper', 680, 1240, 4, w=640, h=460, color=MUST, rotate=4, seed=9),
        L('image', 680, 1250, 5, src=A + 'rec-piramide.png', w=580, sticker=True, rotate=4)],
        words=[word('¿LA MISMA', 370, 112, PAPER), word('CIUDAD?', 495, 128, GOLD)]),
    # B · la cifra: el hueco de tiempo
    dict(id='b-700-anos', bg={'type': 'newsprint', 'color': WINE, 'ink': '#f0d9c4'}, layers=[
        L('starburst', 540, 1080, 1, size=1080, color=ACC, points=18),
        L('image', 540, 1130, 3, src=A + 'rec-piramide.png', w=820, sticker=True)],
        words=[word('700', 430, 300, GOLD), word('AÑOS ANTES', 640, 96, PAPER)]),
    # C · el objeto: una ciudad sin nombre
    dict(id='c-sin-nombre', bg={'type': 'newsprint', 'color': INK, 'ink': '#6b6457'}, layers=[
        L('starburst', 540, 1080, 1, size=1040, color=JADE, points=16),
        L('image', 540, 1090, 3, src=A + 'rec-mascara.png', w=600, sticker=True),
        tag('ILUSTRACIÓN (IA)', 540, 1500, 30, bg=CREAM, color=INK)],
        words=[word('¿QUIÉNES', 370, 120, PAPER), word('ERAN?', 510, 150, GOLD)]),
]
for e in escenas: e.update(duration=1, camera=cam)
json.dump({'title': 'Portadas Teotihuacan', 'fps': 30, 'grain': 0.12, 'scenes': escenas},
          open(ROOT / 'videos/portadas-teotihuacan.json', 'w'), ensure_ascii=False, indent=1)
