"""Prueba neón: una DJ dibujada por volumen (src/lib/dj.ts), con subida, silencio y golpe a 120 BPM (1 tiempo = 0.5 s = 15 cuadros).
Escribe videos/demo-dj.json. La música la hace scripts/sonido-dj.py con estos mismos tiempos."""
import json
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
BPM, DUR = 120, 12.5
# subida: el bombo se va en 6.0; silencio en 7.5; golpe en 8.0
SUBE, CALLA, GOLPE = 6.0, 7.5, 8.0

acts = [
    # metida en la música
    {'t': 0, 'face': 'vibe', 'handL': 'ear', 'handR': 'deck', 'head': [-10, 4, -8], 'body': [-6, 4, 0], 'groove': 0.9, 'nod': 1.3, 'jump': 0, 'speed': 9, 'look': [0, 0.3]},
    {'t': 1.0, 'face': 'down', 'look': [0.55, 0.8], 'head': [20, 14, 4], 'handR': 'scratch', 'body': [10, 8, 2], 'nod': 0.8},
    {'t': 1.9, 'face': 'sly', 'look': 'cam', 'head': [16, -2, 9], 'handR': 'deck', 'body': [4, 2, 0]},
    {'t': 2.4, 'face': 'wink', 'head': [10, -4, 13]},
    # suelta el audífono y juega con la mezcla
    {'t': 3.0, 'face': 'happy', 'look': [-0.3, 0.6], 'head': [-14, 9, -5], 'handL': 'fader', 'handR': 'sway', 'body': [-6, 3, 0], 'groove': 1.2, 'nod': 1},
    {'t': 4.0, 'face': 'laugh', 'look': 'cam', 'head': [-6, -5, -9], 'handL': 'fader', 'handR': 'sway'},
    {'t': 5.0, 'face': 'happy', 'look': [0.6, 0], 'head': [22, -2, 6], 'handL': 'wide', 'handR': 'wide', 'body': [8, 0, 0]},
    # sube la tensión: se encoge sobre la perilla
    {'t': 5.75, 'face': 'focus', 'look': [0, 0.9], 'head': [0, 17, 0], 'handL': 'knob', 'handR': 'fader', 'body': [0, 15, 0], 'hip': [0, 22], 'groove': 0.25, 'nod': 0.25, 'stretch': -0.4},
    {'t': 6.55, 'look': 'cam', 'face': 'sly', 'head': [-8, 6, -7], 'hip': [0, 44]},
    {'t': 7.0, 'handR': 'high', 'body': [0, 6, 4], 'hip': [0, 20], 'face': 'focus', 'look': [0.2, 0.7], 'head': [4, 10, 5]},
    # silencio: aire, dedo arriba
    {'t': CALLA - 0.06, 'face': 'gasp', 'look': 'cam', 'head': [0, -10, 0], 'body': [0, -5, 0], 'hip': [0, -34], 'handL': 'one', 'handR': 'high', 'groove': 0, 'nod': 0, 'stretch': 0.9, 'speed': 13},
    # el golpe
    {'t': GOLPE - 0.13, 'face': 'shout', 'handL': 'slam', 'handR': 'slam', 'head': [0, 16, 0], 'body': [0, 17, 0], 'hip': [0, 46], 'stretch': -0.8, 'speed': 19},
    {'t': GOLPE + 0.22, 'handL': 'pump', 'handR': 'pump', 'head': [0, -13, 0], 'body': [0, -4, 0], 'hip': [0, -46], 'groove': 1.1, 'nod': 1.7, 'jump': 1, 'stretch': 0.5, 'speed': 12},
    {'t': 9.0, 'face': 'laugh', 'head': [-16, -5, -9], 'body': [-10, 0, -4], 'hip': [-26, -30]},
    {'t': 10.0, 'face': 'happy', 'head': [15, -4, 9], 'body': [10, 0, 4], 'hip': [26, -30], 'handL': 'sway', 'handR': 'sway'},
    # cierra con la V y un guiño
    {'t': 11.0, 'face': 'wink', 'head': [8, -3, -9], 'body': [-4, 2, -3], 'hip': [0, 0], 'handL': 'ear', 'handR': 'paz', 'jump': 0, 'groove': 0.9, 'nod': 1},
    {'t': 11.6, 'face': 'happy'},
]
cam = [
    {'t': 0, 'yaw': -44, 'pitch': 13, 'zoom': 1.62, 'to': [560, 960, -60]},
    {'t': 0.05, 'yaw': -22, 'pitch': 10, 'zoom': 1.5, 'to': [560, 930, -80], 'dur': 2.6},
    {'t': 2.7, 'yaw': 30, 'pitch': 15, 'zoom': 1.1, 'to': [540, 960, -40], 'dur': 3.0},
    {'t': 5.8, 'yaw': 4, 'pitch': 5, 'zoom': 1.85, 'to': [540, 880, -90], 'dur': 1.7},
    {'t': 7.5, 'zoom': 1.95, 'roll': -4, 'to': [540, 850, -90], 'dur': 0.4},
    {'t': GOLPE - 0.02, 'yaw': 0, 'pitch': 7, 'roll': 0, 'zoom': 0.96, 'to': [540, 965, 0], 'dur': 0.42},
    {'t': 8.5, 'yaw': -30, 'pitch': 10, 'zoom': 1.12, 'to': [540, 940, -40], 'dur': 1.9},
    {'t': 10.4, 'yaw': 12, 'pitch': 8, 'zoom': 1.38, 'to': [548, 915, -60], 'dur': 1.5},
]
video = {
    'title': 'DJ neón: dibujo nuevo', 'fps': 30, 'bpm': BPM, 'grain': 0.04, 'sfx': False, 'captions': False, 'voiceover': 'audio/demo-dj.mp3',
    'scenes': [{
        'id': 'dj', 'duration': DUR, 'bg': {'type': 'space', 'glow': '#3a2bd0', 'glowY': 900},
        'layers': [{'type': 'dj', 'x': 540, 'y': 960, 'z': 5, 'bpm': BPM, 'rests': [[SUBE * 2, GOLPE * 2]], 'drop': GOLPE, 'dark': [CALLA - 0.1, GOLPE], 'blinks': [1.0, 1.88, 3.0, 4.6, 5.75, 9.95, 11.0], 'acts': acts, 'cam': cam}],
    }],
}
if __name__ == '__main__':
    (RAIZ / 'videos/demo-dj.json').write_text(json.dumps(video, ensure_ascii=False, indent=1) + '\n')
