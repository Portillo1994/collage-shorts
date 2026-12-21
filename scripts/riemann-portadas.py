"""Portadas 9:16 de «El caso Riemann»: una escena quieta por portada, con las piezas de videos/riemann.json.
Todo lo importante va dentro del recorte central 3:4 (y de 240 a 1680)."""
import json
v = json.load(open('videos/riemann.json'))
S = {s['id']: s for s in v['scenes']}
INK, CREAM, YELLOW, MUSTARD, RED = '#16130f', '#F4EEDF', '#F7D038', '#E3A82B', '#D2512F'
DUR = 6

def strip(y, h, color, rotate=-2, z=6, seed=3):
    return {'type': 'paper', 'x': 540, 'y': y, 'w': 1300, 'h': h, 'color': color, 'rotate': rotate, 'at': 0, 'enter': 'none', 'z': z, 'seed': seed, 'tornSides': ['top', 'bottom'], 'dof': False}
def word(text, y, size, color, rotate=-2, x=540):
    return {'text': text, 'at': 0, 'x': x, 'y': y, 'size': size, 'color': color, 'rotate': rotate}
def scene(sid, bg, layers, words):
    return {'id': sid, 'duration': DUR, 'handheld': 0, 'bg': {'type': 'paper', 'color': bg}, 'transition': 'cut', 'layers': layers, 'words': words}
def math(sid, **kw):
    return {**S[sid]['layers'][0], 'enter': 'none', 'at': 0, **kw}

sun, retrato = S['gancho']['layers'][:2]
retrato = {**retrato, 'enter': 'none', 'w': 1040, 'h': round(1040 * retrato['h'] / retrato['w']), 'y': 800}
scenes = [
    scene('sin-prueba', MUSTARD, [{**sun, 'y': 730, 'size': 960}, retrato, strip(1680, 980, RED, 0, 4, 8), strip(1370, 520, CREAM)],
          [word('SIN', 1262, 165, INK, x=520), word('PRUEBA', 1440, 152, RED, x=520)]),
    scene('azar', '#101C24', [math('primos', dur=2.2), strip(960, 300, YELLOW, -3)], [word('¿AZAR?', 960, 158, INK, -3, x=520)]),
    scene('17-millones', '#101C24', [math('codigo', dur=60, total=1), strip(900, 420, YELLOW, -2), strip(1185, 250, CREAM, 1.5, 7, 5)],
          [word('17', 885, 360, INK, x=520), word('MILLONES', 1185, 112, RED, 1.5, x=520)]),
]
json.dump({'title': 'Portadas Riemann', 'fps': 30, 'grain': 0.12, 'scenes': scenes}, open('videos/riemann-portadas.json', 'w'), ensure_ascii=False, indent=1)
