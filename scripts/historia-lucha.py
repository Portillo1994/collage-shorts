#!/usr/bin/env python3
"""Genera videos/historia-lucha.json: la historia de la lucha libre en México (formato «vuelo», una sola toma).

Los tiempos salen de public/audio/historia-lucha.mp3 (Whisper + silencios). Uso: python3 scripts/historia-lucha.py
"""
import json
from pathlib import Path

from PIL import Image

RAIZ = Path(__file__).resolve().parent.parent
N, V = 'assets/historia-lucha/', 'assets/lucha/'  # piezas nuevas y las que vienen de la prueba


def pieza(id, img, x, y, w, z=0, **k):
    src = f'{N}{img}.webp' if (RAIZ / 'public' / N / f'{img}.webp').exists() else f'{V}{img}.webp'
    iw, ih = Image.open(RAIZ / 'public' / src).size
    return {'id': id, 'src': src, 'x': x, 'y': y, 'z': z, 'w': w, 'ratio': round(ih / iw, 4), **k}


# paradas (centro de la pantalla en el mundo): inspector, Texas, arena vieja, zapatero, luchador,
# El Santo, historieta, luchadora, patrimonio y final
I, T, B, Z, L = (0, 0), (0, 2900), (2600, 2900), (2600, 200), (5200, 200)
S, H, U, P, F = (5200, 2900), (7800, 2900), (7800, 200), (10400, 200), (10400, -2700)


def parada(id, a, b, p, zoom=1.0, roll=0, /, **d):
    return {'id': id, 'in': a, 'out': b, 'x': p[0], 'y': p[1], 'zoom': zoom, 'roll': roll, 'drift': d}


stops = [
    parada('inspector', 0, 3.7, I, 1.0, -3, zoom=0.03, roll=1.1, y=-8),
    parada('texas', 4.4, 7.75, T, 1.0, 3, zoom=0.035, roll=-1.1),
    parada('ring', 8.45, 10.75, (175, 2640), 1.95, -2, zoom=0.07, roll=0.8),
    parada('arena-vieja', 11.45, 17.85, B, 1.0, 2, zoom=0.025, roll=-0.5),
    parada('zapatero', 18.5, 20.35, Z, 1.0, -2, zoom=0.05, roll=1),
    parada('luchador', 21.0, 23.2, L, 1.0, 3, zoom=0.045, roll=-1.2),
    parada('santo', 24.0, 27.0, S, 0.96, -2.5, zoom=0.045, roll=0.9),
    parada('historieta', 27.7, 29.3, H, 1.0, 2.5, zoom=0.05, roll=-1),
    parada('luchadora', 30.0, 36.0, U, 1.0, -2, zoom=0.022, roll=0.5),
    parada('patrimonio', 36.7, 39.85, P, 1.0, 1.5, zoom=0.025, y=-9, roll=-0.4),
    parada('final', 40.6, 99, F, 1.22, -2.5, zoom=-0.045, roll=0.5),
]

o = [
    # 1 · el inspector de impuestos con máscara
    pieza('inspector', 'inspector', I[0], I[1] + 262, 760, sway=0.8),
    pieza('i-papeles', 'papeles', I[0] + 560, I[1] + 560, 900, z=480, rotate=-6, brightness=0.8),
    pieza('i-hoja1', 'hoja1', I[0] - 370, I[1] - 420, 300, z=-330, rotate=-20, sway=5),
    pieza('i-hoja2', 'hoja2', I[0] + 380, I[1] - 560, 270, z=-420, rotate=24, sway=6),
    pieza('i-hoja3', 'hoja3', I[0] + 400, I[1] + 20, 300, z=350, rotate=-10, sway=5),
    pieza('i-hoja4', 'hoja1', I[0] - 480, I[1] + 160, 360, z=420, rotate=30, sway=4, flip=True),
    # viaje: papeles que caen
    pieza('v1-papeles', 'papeles', 420, 1500, 760, z=350, rotate=14),
    pieza('v1-hoja', 'hoja1', -380, 1300, 420, z=-300, rotate=40),
    pieza('v1-sombrero', 'sombrero', -250, 1900, 460, z=200, rotate=-22),
    pieza('v1-hoja2', 'hoja3', 330, 2020, 360, z=-400, rotate=-30),
    # 2 · el puente a Texas y la función
    pieza('puente', 'puente', T[0], T[1] - 170, 1060, sway=0.5, dof=False),
    pieza('t-sombrero', 'sombrero', T[0] + 330, T[1] + 500, 330, z=-430, rotate=16, sway=3),
    pieza('t-hoja', 'hoja2', T[0] - 350, T[1] - 640, 280, z=-380, rotate=-18, sway=5),
    pieza('t-hoja2', 'hoja3', T[0] + 420, T[1] - 660, 300, z=300, rotate=20, sway=4),
    # viaje a la derecha
    pieza('v2-poste', 'poste', 1250, 2880, 720, z=-380, rotate=7),
    pieza('v2-sombrero', 'sombrero', 900, 2450, 420, z=300, rotate=-22),
    pieza('v2-hoja', 'hoja1', 1500, 3300, 460, z=200, rotate=28),
    # 3 · el boleto se rompe y detrás está la arena abandonada, que se enciende
    pieza('vieja', 'vieja', B[0], B[1] - 490, 1850, z=90, dof=False, light={'at': 17.15, 'from': 0.5, 'dur': 0.35}),
    pieza('boleto', 'boleto', B[0], B[1] - 210, 930, z=-40, rotate=-5, sway=1.6, dof=False,
          shatter={'at': 15.16, 'pieces': 12, 'seed': 'boleto', 'dur': 1.4, 'fall': 1900}),
    pieza('b-lampara', 'lampara', B[0] - 350, B[1] - 660, 380, z=-400, rotate=-16, sway=3),
    # viaje hacia arriba
    pieza('v3-lampara', 'lampara', 2220, 1500, 560, z=-320, rotate=-14),
    pieza('v3-carrete', 'carrete', 3000, 1300, 420, z=300, rotate=18),
    pieza('v3-poste', 'poste', 3080, 1500, 640, z=-420, rotate=12, flip=True),
    # 4 · el zapatero
    pieza('zapatero', 'zapatero', Z[0], Z[1] - 190, 900, sway=0.6),
    pieza('z-carrete', 'carrete', Z[0] - 350, Z[1] + 500, 330, z=-420, rotate=-14, sway=2),
    pieza('z-lampara', 'lampara', Z[0] + 250, Z[1] - 830, 430, z=250, rotate=-8, sway=3),
    pieza('z-bota', 'bota', Z[0] + 400, Z[1] + 470, 340, z=-350, rotate=18, flip=True),
    pieza('v4-poste', 'poste', 3900, 260, 820, z=-420, rotate=-6),
    pieza('v4-carrete', 'carrete', 3500, -250, 400, z=250, rotate=10),
    # 5 · el luchador furioso
    pieza('luchador', 'luchador', L[0], L[1] - 60, 1010, sway=0.7, shake={'at': 22.6, 'dur': 0.8, 'amp': 16}),
    pieza('l-poste', 'poste', L[0] - 600, L[1] + 60, 620, z=420, rotate=-7, brightness=0.8),
    pieza('l-poste2', 'poste', L[0] + 620, L[1] + 40, 620, z=520, rotate=9, flip=True, brightness=0.8),
    pieza('l-lampara', 'lampara', L[0] + 330, L[1] - 650, 380, z=-400, rotate=20, sway=4),
    # viaje hacia abajo
    pieza('v5-lampara', 'lampara', 4850, 1500, 560, z=-300, rotate=-20),
    pieza('v5-poste', 'poste', 5650, 1650, 640, z=-420, rotate=14),
    pieza('v5-mascara', 'mascara', 5150, 1380, 380, z=420, rotate=16),
    # 6 · la máscara original de El Santo (foto real, en un marco)
    pieza('santo', 'mascara-real', S[0], S[1] - 250, 800, sway=0.5, dof=False),
    pieza('s-poste-izq', 'poste', S[0] - 610, S[1] + 60, 600, z=460, rotate=-6, brightness=0.75),
    pieza('s-poste-der', 'poste', S[0] + 620, S[1] + 60, 600, z=460, rotate=6, flip=True, brightness=0.75),
    # viaje a la derecha
    pieza('v6-poste', 'poste', 6450, 2900, 760, z=-400, rotate=5),
    pieza('v6-camara', 'camara', 6900, 2450, 480, z=300, rotate=-12),
    # 7 · de la historieta sale un héroe inventado, y llega el cine
    pieza('comic', 'comic', H[0], H[1] - 250, 1010, rotate=-5, sway=1.2, z=60, dof=False),
    pieza('capa', 'capa', H[0] - 130, H[1] - 150, 560, z=-90, dof=False, sway=1,
          enter={'at': 27.88, 'dur': 0.6, 'scale': 0.15, 'dy': -120, 'rotate': -20}),
    pieza('camara', 'camara', H[0] + 270, H[1] + 120, 600, z=-140, dof=False, sway=1.4,
          enter={'at': 28.72, 'dur': 0.5, 'dx': 900, 'rotate': 25}),
    # viaje hacia arriba
    pieza('v7-poste', 'poste', 7350, 1500, 640, z=-420, rotate=-10),
    pieza('v7-lampara', 'lampara', 8200, 1450, 560, z=-300, rotate=18),
    pieza('v7-bota', 'bota', 7760, 1300, 400, z=400, rotate=-20),
    # 8 · el veto y el regreso
    pieza('luchadora', 'luchadora', U[0] + 10, U[1] + 190, 860, z=-30, dof=False, sway=0.8,
          enter={'at': 33.86, 'dur': 0.55, 'scale': 0.45, 'dy': 160}),
    pieza('cartel', 'cartel', U[0], U[1] - 240, 800, z=-60, dof=False, rotate=-2, to=36.8,
          shatter={'at': 33.86, 'pieces': 14, 'seed': 'cartel', 'dur': 1.3, 'fall': 2000}),
    pieza('sello', 'sello', U[0], U[1] - 12, 660, z=-61, dof=False, rotate=-7, to=36.8,
          enter={'at': 30.78, 'dur': 0.22, 'scale': 2.3}, shatter={'at': 33.86, 'pieces': 8, 'seed': 'sello', 'dur': 1.3, 'fall': 2000}),
    pieza('u-poste-izq', 'poste', U[0] - 620, U[1] + 60, 620, z=460, rotate=-7, brightness=0.8),
    pieza('u-poste-der', 'poste', U[0] + 630, U[1] + 60, 620, z=460, rotate=8, flip=True, brightness=0.8),
    pieza('u-lampara', 'lampara', U[0] + 350, U[1] - 690, 370, z=-400, rotate=18, sway=4),
    # viaje a la derecha: un poste cruza la pantalla y detrás aparece la arena llena
    pieza('v8-poste', 'poste', 9100, 260, 900, z=-520, rotate=-6),
    pieza('v8-lampara', 'lampara', 8700, -300, 460, z=250, rotate=10),
    # 9 · patrimonio
    pieza('arena', 'arena', P[0], P[1] - 60, 1500, z=60, dof=False),
    pieza('p-poste', 'poste', 9650, P[1] - 20, 900, z=55),  # tapa la orilla de la arena durante el viaje
    pieza('puno', 'puno', P[0] + 20, P[1] + 250, 820, z=-120, dof=False, sway=1.4,
          enter={'at': 37.0, 'dur': 0.75, 'dy': 1500, 'rotate': 14}),
    # viaje hacia arriba
    pieza('v9-lampara', 'lampara', 10050, -1250, 560, z=-300, rotate=-18),
    pieza('v9-hoja', 'hoja1', 10850, -1300, 460, z=-350, rotate=24),
    pieza('v9-sombrero', 'sombrero', 10420, -1500, 460, z=350, rotate=14),
    # 10 · vuelve el inspector, con el puente detrás
    pieza('f-puente', 'puente', F[0] + 40, F[1] - 60, 1500, z=700, sway=0.5),
    pieza('f-inspector', 'inspector', F[0], F[1] + 130, 610, sway=0.8),
    pieza('f-hoja1', 'hoja1', F[0] - 340, F[1] - 560, 280, z=-330, rotate=-18, sway=5),
    pieza('f-hoja2', 'hoja3', F[0] + 360, F[1] - 480, 270, z=-380, rotate=22, sway=6),
    pieza('f-papeles', 'papeles', F[0] - 470, F[1] + 500, 700, z=300, rotate=8, brightness=0.85),
    pieza('f-hoja3', 'hoja2', F[0] + 420, F[1] + 120, 260, z=250, rotate=-16, sway=5),
]

phrases = [
    {'pre': ['¿Sabías que la', 0.0, 0.52], 'big': ['Lucha libre', 0.52, 1.06], 'post': [['mexicana empezó con un', 1.08, 2.46]], 'out': 2.46},
    {'big': ['Inspector', 2.52, 2.95], 'post': [['de impuestos?', 2.95, 3.5]], 'y': 1147, 'out': 4.0},
    {'pre': ['En', 4.3, 4.45], 'big': ['1929,', 4.5, 5.3], 'post': [['Salvador Lutteroth', 5.94, 6.6]], 'size': 290, 'out': 6.64},
    {'pre': ['cruzó a', 6.88, 7.4], 'big': ['Texas,', 7.42, 7.7], 'size': 290, 'out': 8.1},
    {'pre': [['vio una función…', 8.24, 8.95], ['y quedó', 9.7, 10.02]], 'big': ['Enganchado', 10.04, 10.55], 'out': 10.95},
    {'pre': [['Cuatro años después,', 11.2, 12.05], ['el 21 de septiembre de', 12.46, 13.66]], 'big': ['1933', 13.68, 14.45], 'size': 290, 'out': 14.95},
    {'pre': [['estrenó su propia empresa', 15.18, 16.56], ['en una arena', 16.58, 17.16]], 'big': ['Abandonada', 17.18, 17.7], 'out': 18.05},
    {'pre': ['Un zapatero hizo la primera', 18.4, 19.64], 'big': ['Máscara', 19.66, 20.12], 'out': 20.5},
    {'pre': ['y quedó tan', 20.8, 21.36], 'big': ['Chica', 21.38, 21.8], 'post': [['que el luchador se enojó.', 21.84, 23.05]], 'out': 23.4},
    {'pre': [['En 1942', 23.7, 24.62], ['debutó', 25.2, 25.7]], 'big': ['El Santo', 25.76, 26.35], 'out': 26.85},
    {'pre': ['De ahí saltó a las', 27.08, 27.9], 'big': ['Historietas', 27.92, 28.52], 'post': [['y al cine.', 28.58, 29.05]], 'out': 29.1},
    {'pre': ['Pero a las luchadoras las', 29.38, 30.76], 'big': ['Vetaron', 30.8, 31.12], 'size': 250,
     'post': [['de la capital por más', 31.15, 32.24], ['de treinta años.', 32.28, 33.2]], 'out': 33.6},
    {'big': ['Volvieron', 33.86, 34.3], 'post': [['en 1986.', 34.34, 35.4]], 'y': 1147, 'out': 36.1},
    {'pre': ['Hoy la lucha libre es', 36.64, 37.8], 'big': ['Patrimonio', 37.82, 38.36],
     'post': [['cultural de la', 38.38, 38.95], ['Ciudad de México.', 38.98, 39.8]], 'out': 39.98},
    {'pre': [['Y todo porque un', 40.32, 41.5], ['inspector de impuestos', 41.52, 42.54], ['cruzó la', 42.56, 43.14]],
     'big': ['Frontera.', 43.18, 43.56], 'out': 99},
]

A = 'sfx/historia-lucha/'
VIAJES = [p['out'] for p in stops[:-1]]
audio = [
    {'src': 'audio/historia-lucha.mp3', 'at': 0, 'dur': 43.83},
    # la percusión va a 80 BPM: cada compás dura 3 s y la segunda vuelta entra en compás
    {'src': A + 'music.mp3', 'at': 0, 'dur': 24.0, 'vol': 0.36, 'fade': 0.12},
    {'src': A + 'music.mp3', 'at': 24.0, 'dur': 21.6, 'vol': 0.36, 'fade': 1.2},
    {'src': A + 'whoosh.mp3', 'at': 0, 'dur': 0.9, 'from': 1.1, 'vol': 0.35, 'fade': 0.4},
    *[{'src': A + 'whoosh.mp3', 'at': round(t - 0.2, 2), 'dur': 1.2, 'from': 0.75, 'vol': 0.5, 'fade': 0.4} for t in VIAJES],
    *[{'src': A + 'rip.mp3', 'at': t, 'dur': 0.55, 'from': 0.4, 'vol': 1.0} for t in (15.12, 33.82)],
    *[{'src': A + 'hit.mp3', 'at': t, 'dur': d, 'vol': v, 'fade': 0.5}
      for t, d, v in ((2.5, 1.2, 0.5), (17.15, 1.2, 0.6), (25.74, 1.4, 0.75), (30.8, 1.0, 0.7), (33.86, 1.4, 0.7), (43.18, 2.2, 0.8))],
    *[{'src': A + 'bell.mp3', 'at': t, 'dur': d, 'vol': v, 'fade': 0.5} for t, d, v in ((8.0, 1.4, 0.6), (37.8, 1.6, 0.8), (43.85, 1.7, 1.0))],
    *[{'src': A + 'crowd.mp3', 'at': t, 'dur': d, 'vol': v, 'fade': 0.6}
      for t, d, v in ((8.3, 2.5, 0.2), (25.8, 1.5, 0.28), (33.95, 2.3, 0.28), (36.5, 3.6, 0.24), (43.6, 2.0, 0.36))],
]

video = {
    'formato': 'vuelo',
    'title': '¿Quién empezó la lucha libre mexicana?',
    'fps': 60,
    'duration': 45.6,
    'sky': V + 'cielo.webp',
    'shade': '#2a0a26',
    'skies': [
        {'src': N + 'cielo-desierto.webp', 'shade': '#2b0f08', 'from': 3.75, 'dur': 0.6},
        {'src': V + 'cielo.webp', 'shade': '#2a0a26', 'from': 17.9, 'dur': 0.6},
        {'src': N + 'cielo-noche.webp', 'shade': '#0c0c2c', 'from': 23.3, 'dur': 0.6},
        {'src': V + 'cielo.webp', 'shade': '#2a0a26', 'from': 29.4, 'dur': 0.6},
        {'src': N + 'cielo-desierto.webp', 'shade': '#2b0f08', 'from': 39.9, 'dur': 0.6},
    ],
    'intro': {'roll': 85, 'zoom': 0.45, 'dur': 0.95},
    'stops': stops,
    'objects': o,
    'phrases': phrases,
    'punches': [{'at': t, 'amount': a} for t, a in
                ((2.52, 0.06), (15.16, 0.06), (17.18, 0.05), (22.62, 0.08), (25.76, 0.06), (30.82, 0.07), (33.88, 0.08), (37.84, 0.05), (43.2, 0.05))],
    'credit': [
        {'text': 'Ilustraciones hechas con IA', 'from': 1.0, 'to': 3.4},
        {'text': 'Foto: Gobierno de la CDMX · CC BY-SA 4.0', 'from': 24.1, 'to': 27.0},
    ],
    'audio': audio,
}
(RAIZ / 'videos/historia-lucha.json').write_text(json.dumps(video, ensure_ascii=False, indent=1) + '\n')
print('videos/historia-lucha.json', len(o), 'piezas')
