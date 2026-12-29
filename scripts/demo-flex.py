#!/usr/bin/env python3
"""Prueba del muñeco flexible (`rig: "flex"`): la misma escena con el muñeco de siempre y con el nuevo.
Uso: python3 scripts/demo-flex.py → escribe videos/demo-flex.json y videos/demo-flex-antes.json
La voz es un pedazo de la narración de Nochebuena («En náhuatl se llama cuetlaxóchitl»), sin créditos nuevos."""
import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DUR = 8.8
VOZ = 1.5  # segundo de la escena en que empieza a hablar
CORTE = (7.0, 9.62)  # de la narración completa

audio = ROOT / 'public/audio/demo-flex.mp3'
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(CORTE[0]), '-to', str(CORTE[1]), '-i', str(ROOT / 'public/audio/nochebuena.mp3'),
                '-af', f'afade=t=in:d=0.03,afade=t=out:st=2.5:d=0.1,adelay={int(VOZ * 1000)}:all=1,apad=whole_dur={DUR}', '-b:a', '128k', str(audio)], check=True)
palabras = json.loads((ROOT / 'scripts/nochebuena-voz.json').read_text())
dice = [{'word': w, 'start': round(a - CORTE[0] + VOZ, 2), 'end': round(b - CORTE[0] + VOZ, 2)} for w, a, b in palabras if CORTE[0] <= a < CORTE[1]]
nombre = dice[-1]['start']  # «cuetlaxóchitl»
fin = dice[-1]['end']

ABUELO = {
    'type': 'person', 'id': 'abuelo', 'who': 'mexica-mayor', 'x': 300, 'y': 1590, 'z': 12, 'enter': 'none', 'light': 'right', 'glow': '#ffb454',
    'poses': [
        {'t': 0, 'look': [0.1, -0.7], 'face': 'calm', 'body': 'proud', 'side': 'front', 'mouth': 'calm'},
        {'t': 0.62, 'side': 'right', 'look': [0.7, 0.35], 'face': 'wow', 'body': 'recoil', 'mouth': 'o'},
        {'t': 1.3, 'look': [0.75, 0.45], 'face': 'tender', 'body': 'lean', 'armR': 'open', 'mouth': 'smile'},
        {'t': nombre - 0.12, 'look': [0.6, 0.1], 'face': 'happy', 'body': 'proud', 'armR': 'pointHigh', 'tilt': -3},
        {'t': fin - 0.15, 'look': [0.75, 0.4], 'face': 'sly'},
        {'t': fin + 0.1, 'body': 'stand', 'armR': 'chin'},
        {'t': 5.95, 'look': [0.5, 0.1], 'face': 'laugh', 'body': 'laugh', 'armR': 'belly', 'mouth': 'smile'},
        # la mano sube antes de bajar: directo cruzaría la cara de la niña como cachetada
        {'t': 6.72, 'look': [0.75, 0.5], 'face': 'tender', 'body': 'stand', 'armR': 'pointHigh', 'handR': 'open'},
        {'t': 7.12, 'body': 'lean', 'armR': 'reach', 'touch': 'nina/head', 'handR': 'cup'},
        {'t': 7.85, 'face': 'happy'},
    ],
    'say': dice, 'talk': [[dice[0]['start'], fin]],
}
NINA = {
    'type': 'person', 'id': 'nina', 'who': 'mexica-ella', 'kid': True, 'x': 730, 'y': 1600, 'z': 11, 'enter': 'none',
    'path': [{'t': 0, 'x': 1060, 'ease': 'linear'}, {'t': 1.1, 'x': 730}],
    'poses': [
        {'t': 0, 'side': 'left', 'look': [-0.7, -0.4], 'face': 'happy', 'armL': 'hold', 'body': 'stand'},
        {'t': 1.12, 'body': 'tiptoe', 'armL': 'reach', 'touch': [562, 1300], 'handL': 'grab', 'look': [-0.7, -0.7], 'face': 'wow'},
        {'t': nombre + 0.1, 'body': 'recoil', 'face': 'surprised', 'mouth': 'o', 'look': [-0.6, -0.8]},
        {'t': 4.05, 'body': 'hip', 'armL': 'reach', 'touch': [612, 1412], 'handL': 'grab', 'armR': 'chin', 'side': 'front', 'look': [0.55, -0.75], 'face': 'doubt', 'tilt': 7, 'mouth': 'calm'},
        {'t': 4.95, 'look': [-0.15, 0.35], 'face': 'worried', 'tilt': -6, 'body': 'slump', 'mouth': 'worry'},
        {'t': 5.45, 'body': 'shrink', 'armR': 'open', 'look': [-0.6, -0.5], 'side': 'left', 'face': 'sad', 'tilt': 5},
        {'t': 7.3, 'press': True, 'face': 'tender', 'body': 'stand', 'armR': 'down', 'look': [0, 0.2], 'tilt': 0, 'mouth': 'smile'},
        {'t': 7.68, 'face': 'laugh', 'look': [-0.5, -0.3], 'body': 'shrink', 'armR': 'mouth'},
    ],
    # intenta decirlo en silencio
    'say': [{'word': 'cue', 'start': 4.45, 'end': 4.63}, {'word': 'tla', 'start': 4.66, 'end': 4.86}, {'word': 'xo', 'start': 5.0, 'end': 5.2}],
    'talk': [[4.45, 5.2]],
}
FLOR = {'type': 'flower', 'id': 'flor', 'x': 700, 'y': 1300, 'size': 156, 'z': 13, 'halo': 'none', 'enter': 'none', 'held': [{'by': 'nina', 'hand': 'left', 'from': -1, 'dy': -26}]}
CAMARA = {'shots': [
    {'at': 0, 'shot': 'wide', 'to': [540, 1210], 'amount': 1.25},
    {'at': 1.4, 'shot': 'medium', 'to': [356, 1175], 'amount': 2.05, 'dur': 0.55},
    {'at': fin + 0.08, 'shot': 'close', 'to': [772, 1235], 'amount': 2.55},
    {'at': 5.9, 'shot': 'wide', 'to': [496, 1230], 'amount': 1.32},
]}


def video(flex: bool):
    a, n = json.loads(json.dumps([ABUELO, NINA]))
    if flex:
        a['rig'] = n['rig'] = 'flex'
    else:  # el muñeco de siempre no conoce estas partes: se cambian por lo más parecido que tiene
        alt = {'belly': 'chest', 'mouth': 'chest', 'cheek': 'chin', 'wide': 'open'}
        for p in (a, n):
            p.pop('say')
            for k in p['poses']:
                for q in ('face', 'body', 'handL', 'handR', 'press', 'hop'):
                    k.pop(q, None)
                for q in ('armL', 'armR'):
                    if k.get(q) in alt:
                        k[q] = alt[k[q]]
                if k.get('touch') == 'nina/head':
                    k['touch'] = [720, 1130]
    return {'title': 'Muñeco flexible' if flex else 'Muñeco de siempre', 'fps': 30, 'grain': 0.06, 'sfx': False, 'captions': False, 'voiceover': 'audio/demo-flex.mp3',
            'scenes': [{'id': 'flor', 'duration': DUR, 'bg': {'type': 'night'}, 'camera': CAMARA,
                        'layers': [{'type': 'town', 'x': 0, 'y': 0, 'wide': True}, a, n, FLOR, {'type': 'front', 'kind': 'plantas', 'x': 540, 'y': 1960, 'w': 1500, 'z': 30}]}]}


for nombre_archivo, flex in (('demo-flex', True), ('demo-flex-antes', False)):
    (ROOT / f'videos/{nombre_archivo}.json').write_text(json.dumps(video(flex), ensure_ascii=False, indent=1) + '\n')
