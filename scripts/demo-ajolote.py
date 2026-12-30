"""Prueba de dibujo nuevo: un ajolote dibujado por volumen (src/lib/ajolote.ts) en un canal de Xochimilco.
Escribe videos/demo-ajolote.json. El sonido lo hace scripts/sonido-ajolote.py con estos mismos tiempos."""
import json
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
DUR = 11.6
COME, HIPO = 5.74, 7.86

acts = [
    # se asoma entre las plantas
    {'t': 0, 'to': [262, 1400, -80], 'swim': [30, -35], 'head': [22, -6, -6], 'look': 'luz', 'face': 'curious', 'beat': 0.6, 'speed': 5},
    {'t': 0.12, 'to': [270, 1180, -70]},
    {'t': 0.6, 'to': [295, 1070, -60], 'head': [30, -14, 8], 'face': 'shock'},
    # toma vuelo y sale
    {'t': 1.1, 'to': [225, 1165, -110], 'head': [34, -8, 0], 'face': 'focus', 'stretch': -0.55, 'speed': 8},
    {'t': 1.45, 'to': [560, 900, -170], 'swim': [66, -18, -12], 'head': [52, -8, -6], 'face': 'happy', 'stretch': 0.5, 'beat': 1.7, 'speed': 5.5},
    {'t': 2.0, 'to': [800, 690, -420], 'swim': [35, -30, -20], 'head': [36, -14, -10], 'beat': 1.5, 'speed': 5},
    # la luz se le va: voltea y baja en curva
    {'t': 2.6, 'to': [560, 560, -480], 'swim': [-62, -12, 18], 'head': [-48, 4, 12], 'face': 'curious', 'beat': 1.3},
    {'t': 3.15, 'to': [300, 800, -200], 'swim': [-30, 38, 14], 'head': [-14, 22, 10], 'face': 'happy', 'beat': 1.4},
    # la encuentra pegada a la nariz
    {'t': 3.75, 'to': [530, 850, 60], 'swim': [14, -56, 0], 'head': [4, 6, 0], 'face': 'focus', 'handL': 'open', 'handR': 'open', 'beat': 0.7, 'speed': 5.5},
    {'t': 4.55, 'head': [0, 9, 9], 'handL': 'up', 'handR': 'up'},
    # anticipación y zarpazo
    {'t': 5.05, 'to': [540, 900, -330], 'swim': [6, -40, 0], 'head': [0, 10, 0], 'face': 'aim', 'handL': 'rest', 'handR': 'rest', 'stretch': -0.75, 'speed': 8},
    {'t': 5.55, 'to': [540, 800, 760], 'swim': [0, -14, 0], 'head': [0, -4, 0], 'face': 'gulp', 'look': 'cam', 'stretch': 0.75, 'beat': 2, 'speed': 13},
    {'t': COME + 0.05, 'to': [540, 850, 300], 'swim': [0, -58, 0], 'head': [0, 0, 0], 'face': 'puffed', 'handL': 'mouth', 'handR': 'mouth', 'stretch': -0.7, 'beat': 0.4, 'speed': 9},
    {'t': 6.3, 'to': [540, 800, 120], 'look': [0.85, -0.1], 'head': [0, 0, 7], 'speed': 5},
    # traga: la luz baja a la panza
    {'t': 6.68, 'face': 'shock', 'look': [0, 0.9], 'head': [0, 24, -4], 'handL': 'open', 'handR': 'open', 'stretch': 0.45},
    {'t': 7.2, 'face': 'happy', 'look': [0, 0.8], 'head': [6, 22, 8], 'handL': 'belly', 'handR': 'belly'},
    # hipo
    {'t': 7.66, 'face': 'puffed', 'look': 'cam', 'head': [0, 6, 0], 'to': [540, 850, 120], 'stretch': -0.6, 'speed': 9},
    {'t': HIPO, 'face': 'hic', 'to': [540, 730, 150], 'head': [0, -14, -6], 'handL': 'up', 'handR': 'up', 'stretch': 0.75, 'speed': 12},
    {'t': 8.12, 'face': 'shock', 'to': [540, 810, 150], 'head': [0, 0, 0], 'handL': 'open', 'handR': 'mouth', 'speed': 6},
    {'t': 8.65, 'face': 'shy', 'look': [0.9, 0.15], 'head': [22, 6, 10], 'swim': [18, -58, 0], 'handL': 'belly', 'handR': 'mouth', 'speed': 5},
    # le gana la risa y saluda
    {'t': 9.35, 'face': 'laugh', 'look': 'cam', 'head': [-6, -10, -10], 'swim': [-8, -56, 0], 'handL': 'belly', 'handR': 'open', 'stretch': -0.35, 'speed': 8},
    {'t': 9.6, 'stretch': 0.3, 'head': [-4, -4, -6]},
    {'t': 9.85, 'stretch': -0.3, 'head': [-4, -10, -10]},
    {'t': 10.15, 'face': 'happy', 'to': [540, 830, 230], 'head': [4, 0, 9], 'swim': [10, -56, 0], 'handL': 'open', 'handR': 'wave', 'speed': 5},
]
light = [
    {'t': 0, 'to': [700, 430, 0]}, {'t': 0.5, 'to': [560, 640, 40]}, {'t': 1.1, 'to': [640, 800, 40]}, {'t': 1.55, 'to': [900, 560, -100]},
    {'t': 2.1, 'to': [900, 330, -350]}, {'t': 2.6, 'to': [470, 330, -420]}, {'t': 3.1, 'to': [200, 760, -60]}, {'t': 3.6, 'to': [400, 1170, 180]},
    {'t': 4.1, 'to': [540, 1030, 290]}, {'t': 4.6, 'to': [548, 985, 270]}, {'t': 5.1, 'to': [535, 1000, 300]}, {'t': 5.55, 'to': [540, 1015, 330]}, {'t': 6.2, 'to': [540, 1015, 340]},
]
gust = [{'t': 0.4, 'x': 250, 'k': 0.25}, {'t': 1.5, 'x': 330, 'k': 0.6}, {'t': 2.1, 'x': 900, 'k': 0.35}, {'t': 3.3, 'x': 260, 'k': 0.4}, {'t': 5.65, 'x': 540, 'k': 0.4}]

video = {
    'title': 'Ajolote: dibujo nuevo', 'fps': 30, 'grain': 0.04, 'sfx': False, 'captions': False, 'voiceover': 'audio/demo-ajolote.mp3',
    'scenes': [{
        'id': 'ajolote', 'duration': DUR, 'bg': {'type': 'night', 'top': '#17758f', 'mid': '#0f4b72', 'bottom': '#14173a', 'stars': 0},
        'camera': {
            'start': {'focus': [470, 960], 'scale': 1.16}, 'aperture': 0.35,
            'moves': [
                {'move': 'zoom-out', 'at': 1.3, 'dur': 1.2, 'amount': 1.14, 'to': [540, 930]},
                {'move': 'truck', 'at': 1.4, 'dur': 1.5, 'amount': 110}, {'move': 'truck', 'at': 2.8, 'dur': 1.5, 'amount': -110},
                {'move': 'push-in', 'at': 4.0, 'dur': 1.5, 'amount': 1.12, 'to': [540, 900]},
                {'move': 'shake', 'at': COME, 'dur': 0.4, 'amount': 0.8},
                {'move': 'pull-out', 'at': 5.9, 'dur': 1.2, 'amount': 1.1},
                {'move': 'push-in', 'at': 8.6, 'dur': 2.6, 'amount': 1.1, 'to': [540, 900]},
            ],
        },
        'layers': [
            {'type': 'canal', 'x': 0, 'y': 0, 'kind': 'fondo', 'depth': 1100, 'z': 1, 'gust': gust},
            {'type': 'canal', 'x': 0, 'y': 0, 'kind': 'medio', 'depth': 250, 'z': 2, 'gust': gust},
            {'type': 'ajolote', 'id': 'ajolote', 'x': 540, 'y': 960, 'depth': 0, 'z': 5, 'acts': acts, 'light': light, 'size': 1.14, 'blinks': [1.02, 2.62, 4.36, 6.3, 8.62, 10.95], 'eat': COME, 'burps': [HIPO, 9.4]},
            {'type': 'canal', 'x': 0, 'y': 0, 'kind': 'frente', 'depth': -160, 'z': 9, 'gust': gust},
        ],
    }],
}
if __name__ == '__main__':
    (RAIZ / 'videos/demo-ajolote.json').write_text(json.dumps(video, ensure_ascii=False, indent=1) + '\n')
