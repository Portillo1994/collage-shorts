#!/usr/bin/env python3
"""Genera videos/lucha.json: prueba del formato «vuelo» (una sola toma) sobre la primera máscara de la lucha libre.

Los tiempos salen de public/audio/lucha.mp3 (Whisper + silencios). Uso: python3 scripts/lucha.py
"""
import json
from pathlib import Path

from PIL import Image

RAIZ = Path(__file__).resolve().parent.parent
A = 'assets/lucha/'


def pieza(id, img, x, y, w, z=0, **k):
    iw, ih = Image.open(RAIZ / 'public' / A / f'{img}.webp').size
    return {'id': id, 'src': f'{A}{img}.webp', 'x': x, 'y': y, 'z': z, 'w': w, 'ratio': round(ih / iw, 4), **k}


# paradas de la cámara (centro de la pantalla en el mundo)
M, Z, C, L, E = (0, 0), (0, 2900), (2500, 2900), (2500, 200), (5200, 200)
stops = [
    {'id': 'mascara', 'in': 0, 'out': 3.95, 'x': M[0], 'y': M[1], 'zoom': 1.0, 'roll': -4, 'drift': {'zoom': 0.03, 'roll': 1.2, 'y': 8}},
    {'id': 'zapatero', 'in': 4.65, 'out': 5.85, 'x': Z[0], 'y': Z[1], 'zoom': 1.0, 'roll': 2, 'drift': {'zoom': 0.05, 'roll': -1}},
    {'id': 'cabra', 'in': 6.5, 'out': 8.6, 'x': C[0], 'y': C[1], 'zoom': 1.0, 'roll': -2, 'drift': {'zoom': 0.04, 'roll': 1, 'x': 10}},
    {'id': 'luchador', 'in': 9.25, 'out': 11.3, 'x': L[0], 'y': L[1], 'zoom': 1.0, 'roll': 3, 'drift': {'zoom': 0.045, 'roll': -1.2}},
    {'id': 'arena', 'in': 12.0, 'out': 99, 'x': E[0], 'y': E[1], 'zoom': 1.0, 'roll': 0, 'drift': {'zoom': 0.022, 'y': -9}},
]

o = [
    # 1 · la máscara: gira, se endereza y se rompe en «no»
    pieza('mascara', 'mascara', M[0], M[1] - 180, 760, sway=1.5, shatter={'at': 2.92, 'pieces': 12, 'seed': 'lucha', 'dur': 1.5}),
    pieza('m-poste-izq', 'poste', M[0] - 560, M[1] + 260, 560, z=500, rotate=-9, brightness=0.8),
    pieza('m-lampara', 'lampara', M[0] + 330, M[1] - 640, 400, z=-420, rotate=26, sway=3),
    pieza('m-bota', 'bota', M[0] - 330, M[1] + 520, 330, z=-450, rotate=-24, sway=2),
    pieza('m-poste-der', 'poste', M[0] + 640, M[1] + 420, 600, z=300, rotate=13, flip=True, brightness=0.8),
    # se ven por el hueco cuando la máscara se abre, y la cámara baja junto a ellos
    pieza('v1-carrete', 'carrete', M[0] + 60, M[1] + 900, 420, z=500, rotate=16, sway=3),
    pieza('v1-poste', 'poste', M[0] + 520, M[1] + 1650, 620, z=-420, rotate=-16),
    pieza('v1-lampara', 'lampara', M[0] - 460, M[1] + 1750, 520, z=-300, rotate=-18),
    # 2 · el zapatero
    pieza('zapatero', 'zapatero', Z[0], Z[1] - 190, 900, sway=0.6),
    pieza('z-carrete', 'carrete', Z[0] - 350, Z[1] + 500, 330, z=-420, rotate=-14, sway=2),
    pieza('z-lampara', 'lampara', Z[0] + 250, Z[1] - 830, 430, z=250, rotate=-8, sway=3),
    pieza('z-bota', 'bota', Z[0] + 400, Z[1] + 470, 340, z=-350, rotate=18, flip=True),
    # viaje a la derecha
    pieza('v2-poste', 'poste', 1250, 2880, 720, z=-380, rotate=7),
    pieza('v2-carrete', 'carrete', 900, 2500, 380, z=350, rotate=-22),
    pieza('v2-bota', 'bota', 1550, 3300, 460, z=200, rotate=28),
    # 3 · la cabra
    pieza('cabra', 'cabra', C[0] - 20, C[1] + 105, 1280, sway=1.0),
    pieza('c-lampara', 'lampara', C[0] + 350, C[1] - 640, 380, z=-380, rotate=18, sway=3),
    pieza('c-poste', 'poste', C[0] - 640, C[1] - 100, 600, z=450, rotate=-6, brightness=0.8),
    pieza('c-carrete', 'carrete', C[0] + 340, C[1] + 500, 310, z=-430, rotate=20, sway=2),
    # viaje hacia arriba
    pieza('v3-lampara', 'lampara', 2120, 1650, 620, z=-320, rotate=-14),
    pieza('v3-poste', 'poste', 2980, 1500, 640, z=-420, rotate=12, flip=True),
    pieza('v3-bota', 'bota', 2560, 1350, 400, z=400, rotate=-20),
    # 4 · el luchador furioso
    pieza('luchador', 'luchador', L[0], L[1] - 60, 1010, sway=0.7, shake={'at': 10.55, 'dur': 0.8, 'amp': 16}),
    pieza('l-poste', 'poste', L[0] - 600, L[1] + 60, 620, z=420, rotate=-7, brightness=0.8),
    pieza('l-poste2', 'poste', L[0] + 620, L[1] + 40, 620, z=520, rotate=9, flip=True, brightness=0.8),
    pieza('l-bota', 'bota', L[0] - 340, L[1] + 520, 340, z=-430, rotate=-18, sway=2),
    pieza('l-lampara', 'lampara', L[0] + 330, L[1] - 650, 380, z=-400, rotate=20, sway=4),
    # viaje a la derecha: un poste cruza la pantalla y detrás aparece la arena
    pieza('v4-poste', 'poste', 3900, 260, 900, z=-520, rotate=-6),
    pieza('v4-lampara', 'lampara', 3500, -300, 460, z=250, rotate=10),
    # 5 · la arena y la máscara ganada
    pieza('arena', 'arena', E[0], E[1] - 60, 1500, z=60, dof=False),
    pieza('e-poste', 'poste', 4450, E[1] - 20, 900, z=55),  # tapa la orilla de la arena durante el viaje
    pieza('puno', 'puno', E[0] + 20, E[1] + 250, 820, z=-120, dof=False, sway=1.4,
          enter={'at': 12.35, 'dur': 0.75, 'dy': 1500, 'rotate': 14}),
    pieza('e-lampara', 'lampara', E[0] - 340, E[1] - 640, 370, z=-420, rotate=-18, sway=3),
]

phrases = [
    {'pre': ['La primera', 0.0, 0.34], 'big': ['Máscara', 0.34, 0.95], 'post': [['de la lucha libre mexicana', 0.96, 2.3]], 'out': 2.66},
    {'pre': ['no la hizo un', 2.92, 3.55], 'big': ['Luchador', 3.55, 4.02], 'strikeAt': 4.06, 'out': 4.42},
    {'pre': ['La hizo un', 4.69, 5.12], 'big': ['Zapatero', 5.14, 5.7], 'out': 6.05},
    {'pre': ['Usó piel de', 6.36, 6.88], 'big': ['Cabra', 6.88, 7.3], 'post': [['y cuentan que quedó', 7.8, 8.85]], 'out': 8.92},
    {'pre': ['tan', 9.08, 9.2], 'big': ['Chica', 9.22, 9.72], 'post': [['que el luchador se enojó.', 10.08, 11.05]], 'out': 11.45},
    {'pre': ['Hoy, perderla es perderlo', 11.88, 14.25], 'big': ['Todo.', 14.3, 14.7], 'size': 330, 'out': 99},
]

S = 'sfx/lucha/'
VIAJES = [p['out'] for p in stops[:-1]]
audio = [
    {'src': 'audio/lucha.mp3', 'at': 0, 'dur': 15.0},
    {'src': S + 'music.mp3', 'at': 0, 'dur': 16.4, 'vol': 0.36, 'fade': 1.0},
    # el soplo tiene su pico en 1.25 s: se coloca a la mitad de cada viaje
    {'src': S + 'whoosh.mp3', 'at': 0, 'dur': 0.9, 'from': 1.1, 'vol': 0.35, 'fade': 0.4},
    *[{'src': S + 'whoosh.mp3', 'at': round(t - 0.2, 2), 'dur': 1.2, 'from': 0.75, 'vol': 0.5, 'fade': 0.4} for t in VIAJES],
    {'src': S + 'rip.mp3', 'at': 2.88, 'dur': 0.55, 'from': 0.4, 'vol': 1.0},
    {'src': S + 'crowd.mp3', 'at': 11.45, 'dur': 3.4, 'vol': 0.2, 'fade': 0.5},
    {'src': S + 'crowd.mp3', 'at': 14.55, 'dur': 1.85, 'from': 0.15, 'vol': 0.42, 'fade': 0.9},
    {'src': S + 'hit.mp3', 'at': 14.3, 'dur': 2.0, 'vol': 0.8, 'fade': 0.5},
    {'src': S + 'bell.mp3', 'at': 14.95, 'dur': 1.45, 'vol': 1.0, 'fade': 0.6},
]

video = {
    'formato': 'vuelo',
    'title': '¿Quién hizo la primera máscara de la lucha libre?',
    'fps': 60,
    'duration': 16.4,
    'sky': A + 'cielo.webp',
    'shade': '#2a0a26',
    'intro': {'roll': 85, 'zoom': 0.45, 'dur': 0.95},
    'stops': stops,
    'objects': o,
    'phrases': phrases,
    'punches': [{'at': 2.92, 'amount': 0.06}, {'at': 10.6, 'amount': 0.08}, {'at': 14.4, 'amount': 0.07}],
    'credit': {'text': 'Ilustraciones hechas con IA', 'from': 1.0, 'to': 2.8},
    'audio': audio,
}
(RAIZ / 'videos/lucha.json').write_text(json.dumps(video, ensure_ascii=False, indent=1) + '\n')
print('videos/lucha.json', len(o), 'piezas')
