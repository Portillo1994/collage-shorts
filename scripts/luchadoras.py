#!/usr/bin/env python3
"""Genera videos/luchadoras.json: la historia de la lucha libre contada desde las luchadoras vetadas (formato «vuelo»).

Los tiempos salen de public/audio/luchadoras.mp3 (Whisper + silencios). Uso: python3 scripts/luchadoras.py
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


# paradas (centro de la pantalla en el mundo): cartel, inspector, Texas, arena vieja, zapatero, duelo,
# El Santo, historieta, censor, luchadora, patrimonio y final
K, I, T, B, Z, D = (0, 0), (2600, 0), (2600, 2900), (5200, 2900), (5200, 200), (7800, 200)
S, H, C, U, P, F = (7800, 2900), (10400, 2900), (13000, 2900), (13000, 200), (15600, 200), (15600, -2700)


def parada(id, a, b, p, zoom=1.0, roll=0, /, **d):
    return {'id': id, 'in': a, 'out': b, 'x': p[0], 'y': p[1], 'zoom': zoom, 'roll': roll, 'drift': d}


stops = [
    parada('cartel', 0, 4.6, K, 1.0, -3, zoom=0.03, roll=1.0, y=-5),
    parada('inspector', 5.3, 9.85, I, 1.0, 2, zoom=0.03, roll=-0.9, y=-8),
    parada('texas', 10.5, 11.4, T, 1.0, 3, zoom=0.05, roll=-1.5),
    parada('ring', 12.05, 14.3, (T[0] + 175, T[1] - 260), 1.95, -2, zoom=0.07, roll=0.8),
    parada('arena-vieja', 15.0, 19.45, B, 1.0, 2, zoom=0.03, roll=-0.6),
    parada('zapatero', 20.1, 21.9, Z, 1.0, -2, zoom=0.05, roll=1),
    parada('duelo', 22.6, 25.7, D, 1.0, 2.5, zoom=0.045, roll=-1),
    parada('santo', 26.4, 29.0, S, 0.96, -2.5, zoom=0.045, roll=0.9),
    parada('historieta', 29.65, 31.0, H, 1.0, 2.5, zoom=0.05, roll=-1),
    parada('censor', 31.7, 36.1, C, 0.98, -2, zoom=0.035, roll=0.6),
    parada('luchadora', 36.8, 41.9, U, 1.0, 2, zoom=0.024, roll=-0.6),
    parada('patrimonio', 42.6, 44.95, P, 1.0, 1.5, zoom=0.03, y=-9, roll=-0.5),
    parada('final', 45.65, 99, F, 1.12, -2.5, zoom=-0.022, roll=0.6),
]


def cartel(pre, c, sella, rompe=None):
    """El cartel de la función femenil y el sello que lo veta. Si `rompe`, los dos se hacen pedazos."""
    r = (lambda s, n: {'shatter': {'at': rompe, 'pieces': n, 'seed': s, 'dur': 1.3, 'fall': 2000}}) if rompe else (lambda s, n: {})
    e = {'enter': {'at': sella, 'dur': 0.22, 'scale': 2.3}} if sella else {}
    return [
        pieza(pre + 'cartel', 'cartel', c[0], c[1] - 240, 800, z=-60, dof=False, rotate=-2, **r('cartel', 14)),
        pieza(pre + 'sello', 'sello', c[0], c[1] - 12, 660, z=-61, dof=False, rotate=-7, **e, **r('sello', 8)),
    ]


o = [
    # 1 · gancho: el cartel recibe el sello en «vetaron»
    *cartel('k-', K, 1.32),
    pieza('k-poste-izq', 'poste', K[0] - 620, K[1] + 60, 620, z=460, rotate=-7, brightness=0.8),
    pieza('k-poste-der', 'poste', K[0] + 630, K[1] + 60, 620, z=460, rotate=8, flip=True, brightness=0.8),
    pieza('k-lampara', 'lampara', K[0] + 350, K[1] - 690, 370, z=-400, rotate=18, sway=4),
    pieza('k-hoja', 'hoja1', K[0] - 370, K[1] + 520, 300, z=-420, rotate=-24, sway=5),
    # viaje: papeles de Hacienda
    pieza('v1-papeles', 'papeles', 1350, 120, 780, z=300, rotate=12),
    pieza('v1-hoja', 'hoja1', 1000, -420, 420, z=-300, rotate=40),
    pieza('v1-hoja2', 'hoja3', 1600, 420, 380, z=-400, rotate=-30),
    # 2 · el inspector de impuestos con máscara
    pieza('inspector', 'inspector', I[0], I[1] + 262, 760, sway=0.8),
    pieza('i-papeles', 'papeles', I[0] + 560, I[1] + 560, 900, z=480, rotate=-6, brightness=0.8),
    pieza('i-hoja1', 'hoja1', I[0] - 370, I[1] - 420, 300, z=-330, rotate=-20, sway=5),
    pieza('i-hoja2', 'hoja2', I[0] + 380, I[1] - 560, 270, z=-420, rotate=24, sway=6),
    pieza('i-hoja3', 'hoja3', I[0] + 400, I[1] + 20, 300, z=350, rotate=-10, sway=5),
    # viaje hacia abajo
    pieza('v2-papeles', 'papeles', I[0] + 420, 1500, 700, z=350, rotate=14),
    pieza('v2-sombrero', 'sombrero', I[0] - 250, 1900, 460, z=200, rotate=-22),
    pieza('v2-hoja', 'hoja1', I[0] - 380, 1300, 420, z=-300, rotate=40),
    # 3 · el puente a Texas y la función
    pieza('puente', 'puente', T[0], T[1] - 170, 1060, sway=0.5, dof=False),
    pieza('t-sombrero', 'sombrero', T[0] + 330, T[1] + 500, 330, z=-430, rotate=16, sway=3),
    pieza('t-hoja', 'hoja2', T[0] - 350, T[1] - 640, 280, z=-380, rotate=-18, sway=5),
    pieza('t-hoja2', 'hoja3', T[0] + 420, T[1] - 660, 300, z=300, rotate=20, sway=4),
    pieza('v3-poste', 'poste', 3850, 2880, 720, z=-380, rotate=7),
    pieza('v3-sombrero', 'sombrero', 3500, 2450, 420, z=300, rotate=-22),
    # 4 · el boleto se rompe y detrás está la arena abandonada, que se enciende
    pieza('vieja', 'vieja', B[0], B[1] - 490, 1850, z=90, dof=False, light={'at': 18.68, 'from': 0.5, 'dur': 0.35}),
    pieza('boleto', 'boleto', B[0], B[1] - 210, 930, z=-40, rotate=-5, sway=1.6, dof=False,
          shatter={'at': 16.46, 'pieces': 12, 'seed': 'boleto', 'dur': 1.4, 'fall': 1900}),
    pieza('b-lampara', 'lampara', B[0] - 350, B[1] - 660, 380, z=-400, rotate=-16, sway=3),
    pieza('v4-lampara', 'lampara', 4820, 1500, 560, z=-320, rotate=-14),
    pieza('v4-poste', 'poste', 5680, 1500, 640, z=-420, rotate=12, flip=True),
    # 5 · el zapatero
    pieza('zapatero', 'zapatero', Z[0], Z[1] - 190, 900, sway=0.6),
    pieza('z-carrete', 'carrete', Z[0] - 350, Z[1] + 500, 330, z=-420, rotate=-14, sway=2),
    pieza('z-lampara', 'lampara', Z[0] + 250, Z[1] - 830, 430, z=250, rotate=-8, sway=3),
    pieza('z-bota', 'bota', Z[0] + 400, Z[1] + 470, 340, z=-350, rotate=18, flip=True),
    pieza('v5-poste', 'poste', 6500, 260, 820, z=-420, rotate=-6),
    pieza('v5-carrete', 'carrete', 6100, -250, 400, z=250, rotate=10),
    # 6 · las primeras luchadoras
    pieza('duelo', 'duelo', D[0] - 15, D[1] - 130, 1040, sway=0.9, shake={'at': 24.62, 'dur': 0.7, 'amp': 12}),
    pieza('d-poste-izq', 'poste', D[0] - 610, D[1] + 40, 620, z=480, rotate=-7, brightness=0.8),
    pieza('d-poste-der', 'poste', D[0] + 620, D[1] + 40, 620, z=480, rotate=8, flip=True, brightness=0.8),
    pieza('d-lampara', 'lampara', D[0] + 340, D[1] - 690, 370, z=-400, rotate=18, sway=4),
    pieza('v6-lampara', 'lampara', 7450, 1500, 560, z=-300, rotate=-20),
    pieza('v6-poste', 'poste', 8250, 1650, 640, z=-420, rotate=14),
    # 7 · la máscara original de El Santo (foto real, en un marco)
    pieza('santo', 'mascara-real', S[0], S[1] - 250, 800, sway=0.5, dof=False),
    pieza('s-poste-izq', 'poste', S[0] - 610, S[1] + 60, 600, z=460, rotate=-6, brightness=0.75),
    pieza('s-poste-der', 'poste', S[0] + 620, S[1] + 60, 600, z=460, rotate=6, flip=True, brightness=0.75),
    pieza('v7-poste', 'poste', 9050, 2900, 760, z=-400, rotate=5),
    # 8 · un héroe inventado sale de la historieta y llega el cine
    pieza('comic', 'comic', H[0], H[1] - 250, 1010, rotate=-5, sway=1.2, z=60, dof=False),
    pieza('capa', 'capa', H[0] - 130, H[1] - 150, 560, z=-90, dof=False, sway=1,
          enter={'at': 29.75, 'dur': 0.55, 'scale': 0.15, 'dy': -120, 'rotate': -20}),
    pieza('camara', 'camara', H[0] + 270, H[1] + 120, 600, z=-140, dof=False, sway=1.4,
          enter={'at': 30.4, 'dur': 0.45, 'dx': 900, 'rotate': 25}),
    pieza('v8-poste', 'poste', 11650, 2960, 900, z=-520, rotate=-6),
    # 9 · el censor, y la arena que se apaga detrás de él
    pieza('c-arena', 'arena', C[0], C[1] - 60, 1560, z=120, light={'at': 32.5, 'from': 1, 'to': 0.3, 'dur': 0.3}),
    pieza('c-poste', 'poste', 12200, C[1] - 20, 900, z=110, light={'at': 32.5, 'from': 1, 'to': 0.3, 'dur': 0.3}),
    pieza('censor', 'censor', C[0], C[1] + 75, 1070, z=-60, dof=False, sway=0.7, shake={'at': 35.36, 'dur': 0.6, 'amp': 14}),
    pieza('v9-poste', 'poste', 12550, 1500, 640, z=-420, rotate=-10),
    pieza('v9-lampara', 'lampara', 13400, 1450, 560, z=-300, rotate=18),
    # 10 · el cartel vetado vuelve y ella lo rompe
    pieza('luchadora', 'luchadora', U[0] + 10, U[1] + 190, 860, z=-30, dof=False, sway=0.8,
          enter={'at': 40.12, 'dur': 0.55, 'scale': 0.45, 'dy': 160}),
    *cartel('u-', U, None, 40.12),
    pieza('u-poste-izq', 'poste', U[0] - 620, U[1] + 60, 620, z=460, rotate=-7, brightness=0.8),
    pieza('u-poste-der', 'poste', U[0] + 630, U[1] + 60, 620, z=460, rotate=8, flip=True, brightness=0.8),
    pieza('u-lampara', 'lampara', U[0] - 350, U[1] - 690, 370, z=-400, rotate=-18, sway=4),
    pieza('v10-poste', 'poste', 14300, 260, 900, z=-520, rotate=-6),
    pieza('v10-lampara', 'lampara', 13900, -300, 460, z=250, rotate=10),
    # 11 · patrimonio
    pieza('arena', 'arena', P[0], P[1] - 60, 1500, z=60, dof=False),
    pieza('p-poste', 'poste', 14850, P[1] - 20, 900, z=55),  # tapa la orilla de la arena durante el viaje
    pieza('puno', 'puno', P[0] + 20, P[1] + 250, 820, z=-120, dof=False, sway=1.4,
          enter={'at': 42.8, 'dur': 0.7, 'dy': 1500, 'rotate': 14}),
    pieza('v11-lampara', 'lampara', 15250, -1250, 560, z=-300, rotate=-18),
    pieza('v11-hoja', 'hoja1', 16050, -1300, 460, z=-350, rotate=24),
    # 12 · final: las de ayer y la de hoy
    pieza('f-duelo', 'duelo', F[0] - 10, F[1] - 330, 1150, z=420, sway=0.8, brightness=0.9),
    pieza('f-luchadora', 'luchadora', F[0] + 10, F[1] + 250, 800, z=-40, dof=False, sway=0.8, flip=True,
          enter={'at': 45.35, 'dur': 0.75, 'dy': 700, 'scale': 0.8}),
    pieza('f-poste-izq', 'poste', F[0] - 640, F[1] + 100, 620, z=380, rotate=-7, brightness=0.8),
    pieza('f-poste-der', 'poste', F[0] + 650, F[1] + 100, 620, z=380, rotate=8, flip=True, brightness=0.8),
    pieza('f-lampara', 'lampara', F[0] + 330, F[1] - 700, 360, z=-400, rotate=16, sway=4),
]

phrases = [
    {'pre': [['¿Sabías que a las', 0.0, 0.64], ['luchadoras las', 0.66, 1.34]], 'big': ['Vetaron', 1.36, 1.72], 'size': 250,
     'post': [['de la Ciudad de México', 1.74, 2.74]], 'out': 2.88},
    {'pre': ['por más de', 3.08, 3.52], 'big': ['30 años?', 3.54, 4.25], 'out': 4.85},
    {'pre': ['Todo empezó en', 5.4, 6.02], 'big': ['1929,', 6.06, 7.1], 'size': 290, 'out': 7.4},
    {'pre': ['cuando un', 7.68, 8.0], 'big': ['Inspector', 8.02, 8.34], 'post': [['de impuestos,', 8.36, 8.95]], 'out': 9.1},
    {'pre': ['Salvador', 9.36, 9.62], 'big': ['Lutteroth,', 9.64, 10.1], 'out': 10.3},
    {'pre': ['cruzó a', 10.56, 10.9], 'big': ['Texas,', 10.92, 11.2], 'size': 290, 'out': 11.5},
    {'pre': [['vio una función…', 11.8, 12.5], ['y quedó', 13.26, 13.6]], 'big': ['Enganchado', 13.62, 14.15], 'out': 14.5},
    {'pre': ['En', 14.98, 15.1], 'big': ['1933', 15.12, 16.1], 'size': 290, 'out': 16.2},
    {'pre': [['estrenó su propia empresa', 16.44, 17.7], ['en una arena', 18.16, 18.68]], 'big': ['Abandonada', 18.7, 19.25], 'out': 19.6},
    {'pre': ['Un zapatero hizo la primera', 19.98, 21.28], 'big': ['Máscara', 21.3, 21.78], 'out': 22.1},
    {'pre': ['y en', 22.38, 22.54], 'big': ['1935', 22.56, 23.75], 'size': 290, 'out': 23.95},
    {'pre': ['ya había', 24.2, 24.64], 'big': ['Mujeres', 24.66, 25.04], 'post': [['en el ring.', 25.06, 25.5]], 'out': 25.95},
    {'pre': [['En 1942', 26.38, 27.6], ['debutó', 27.7, 28.22]], 'big': ['El Santo', 28.26, 28.8], 'out': 29.15},
    {'pre': ['y la lucha saltó al', 29.46, 30.56], 'big': ['Cine.', 30.6, 30.85], 'size': 300, 'out': 31.2},
    {'pre': ['Pero a ellas les', 31.62, 32.48], 'big': ['Cerraron', 32.5, 32.95], 'post': [['la capital.', 32.98, 33.4]], 'out': 33.8},
    {'pre': [['Decían que eran', 34.08, 34.7], ['un peligro', 34.72, 35.34]], 'big': ['Moral.', 35.36, 35.8], 'size': 290, 'out': 36.2},
    {'pre': ['Nunca hubo un', 36.76, 37.48], 'big': ['Decreto…', 37.5, 37.92], 'out': 38.15},
    {'pre': ['y aun así, no', 38.42, 39.38], 'big': ['Volvieron', 39.42, 39.8], 'post': [['hasta 1986.', 39.84, 41.1]], 'out': 41.95},
    {'pre': ['Hoy la lucha libre es', 42.58, 43.7], 'big': ['Patrimonio', 43.74, 44.3], 'post': [['de la ciudad.', 44.32, 44.8]], 'out': 45.1},
    {'pre': [['Y ellas', 45.45, 45.95], ['nunca dejaron de', 46.52, 47.48]], 'big': ['Luchar.', 47.52, 47.8], 'out': 99},
]

A = 'sfx/luchadoras/'
VIAJES = [p['out'] for p in stops[:-1]]
audio = [
    {'src': 'audio/luchadoras.mp3', 'at': 0, 'dur': 48.1},
    # ya viene mezclada: baja con la voz y sube en las pausas (scripts/musica.py)
    {'src': 'audio/luchadoras-musica.mp3', 'at': 0, 'dur': 50.0, 'vol': 1.0, 'fade': 0.3},
    {'src': A + 'whoosh.mp3', 'at': 0, 'dur': 0.9, 'from': 1.1, 'vol': 0.35, 'fade': 0.4},
    *[{'src': A + 'whoosh.mp3', 'at': round(t - 0.2, 2), 'dur': 1.2, 'from': 0.75, 'vol': 0.5, 'fade': 0.4} for t in VIAJES],
    *[{'src': A + 'rip.mp3', 'at': t, 'dur': 0.55, 'from': 0.4, 'vol': 1.0} for t in (16.42, 40.08)],
    *[{'src': A + 'hit.mp3', 'at': t, 'dur': d, 'vol': v, 'fade': 0.5}
      for t, d, v in ((1.36, 1.3, 0.8), (18.66, 1.2, 0.6), (28.24, 1.3, 0.75), (32.5, 1.2, 0.7), (35.36, 1.0, 0.7), (40.12, 1.4, 0.7), (47.52, 2.2, 0.8))],
    *[{'src': A + 'bell.mp3', 'at': t, 'dur': d, 'vol': v, 'fade': 0.5} for t, d, v in ((11.6, 1.4, 0.6), (23.95, 1.1, 0.42), (43.7, 1.4, 0.7), (48.2, 1.7, 1.0))],
    *[{'src': A + 'crowd.mp3', 'at': t, 'dur': d, 'vol': v, 'fade': 0.6}
      for t, d, v in ((12.0, 2.3, 0.2), (23.85, 1.3, 0.15), (28.3, 1.2, 0.26), (40.2, 1.8, 0.3), (42.4, 2.6, 0.24), (47.7, 2.3, 0.38))],
]

video = {
    'formato': 'vuelo',
    'title': '¿Sabías que vetaron a las luchadoras por más de 30 años?',
    'fps': 60,
    'duration': 50.0,
    'sky': V + 'cielo.webp',
    'shade': '#2a0a26',
    'skies': [
        {'src': N + 'cielo-desierto.webp', 'shade': '#2b0f08', 'from': 9.9, 'dur': 0.6},
        {'src': V + 'cielo.webp', 'shade': '#2a0a26', 'from': 19.5, 'dur': 0.6},
        {'src': N + 'cielo-noche.webp', 'shade': '#0c0c2c', 'from': 25.75, 'dur': 0.6},
        {'src': V + 'cielo.webp', 'shade': '#2a0a26', 'from': 36.15, 'dur': 0.6},
        {'src': N + 'cielo-desierto.webp', 'shade': '#2b0f08', 'from': 45.0, 'dur': 0.6},
    ],
    'intro': {'roll': 85, 'zoom': 0.45, 'dur': 0.95},
    'stops': stops,
    'objects': o,
    'phrases': phrases,
    'punches': [{'at': t, 'amount': a} for t, a in
                ((1.4, 0.09), (8.04, 0.05), (16.46, 0.06), (18.7, 0.05), (24.66, 0.06), (28.28, 0.06), (32.52, 0.06), (35.38, 0.08), (40.14, 0.08), (43.76, 0.05), (47.54, 0.06))],
    'credit': [
        {'text': 'Ilustraciones y música hechas con IA', 'from': 5.6, 'to': 8.2},
        {'text': 'Foto: Gobierno de la CDMX · CC BY-SA 4.0', 'from': 26.5, 'to': 29.1},
    ],
    'audio': audio,
}
(RAIZ / 'videos/luchadoras.json').write_text(json.dumps(video, ensure_ascii=False, indent=1) + '\n')
print('videos/luchadoras.json', len(o), 'piezas')
