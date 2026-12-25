#!/usr/bin/env python3
"""Portadas de videos/day-zero-disco.json: el DJ con el disco partido (la principal) y ella sobre el mundo (Facebook).

Salen en out/portadas/dzd/ en 9:16 y en 3:4 (cuadrícula del perfil). Uso: python3 scripts/day-zero-portadas.py [a b]
"""
import copy, glob, json, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

OUT = 'out/portadas/dzd'
LIMA, NARANJA = '#dcff2e', '#ff4a1f'
base = json.load(open('videos/day-zero-disco.json'))
disco = base['cover']['scene']['layers'][0]
q = lambda **k: {**disco['tracks'], **{a: [[0, v]] for a, v in k.items()}}
bg = lambda c, y=1000: {'type': 'space', 'glow': c, 'glowY': y}
layer = lambda tracks, **k: {**copy.deepcopy(disco), 'tracks': tracks, **k}
arc = lambda text, a, size, span, r=690: {'text': text, 'a': a, 'r': r, 'size': size, 'span': span, 'color': LIMA, 'from': -1, 'to': 9}
COVERS = {
    # ella, grande, y el mundo-disco partiéndose bajo sus pies
    'a-ella': ('Day Zero, 2012', [[['La fiesta del', None]], [['fin del mundo', LIMA]]], bg('#c2182a'),
               layer(q(fx=0, fy=-1000, s=0.52, oy=1500, roll=0, spin=0, girl=0, girlK=5.0, arm=700, armOn=0),
                     girl={'pose': 'worry', 'face': 'surprised', 'look': [0.35, -0.7]})),
    # el DJ sostiene el disco con la fecha
    'b-dj': ('Day Zero', [[['Este DJ esperó', None]], [['el fin del mundo', LIMA]]], bg('#ff3a1f', 1000),
             layer(q(fx=0, fy=0, s=0.31, oy=1450, roll=-3, spin=142, rim=0, girlK=0, armOn=0, hands=1, crack=1, doom=0.8),
                   holdActs=[{'at': 0, 'face': 'grin', 'look': [0, 0]}], arcs=[arc('21 DIC 2012', -142, 245, 178, 640)])),
}

def make(k):
    kicker, lines, back, lay = COVERS[k]
    v = {**base, 'cover': {'kicker': kicker, 'kickerSize': 110 if len(kicker) < 10 else 92, 'lines': lines, 'at': 1.0, 'scene': {'id': f'portada-{k}', 'duration': 3, 'bg': back, 'layers': [*([{'type': 'halo', 'x': 540, 'y': 1000, 'size': 1150, 'color': '#ff5a2a', 'enter': 'none'}] if k == 'b-dj' else []), lay]}}}
    f = f'{OUT}/{k}.json'
    json.dump(v, open(f, 'w'), ensure_ascii=False)
    chrome = glob.glob('/opt/pw-browsers/chromium_headless_shell-*/*/chrome-headless-shell')
    subprocess.run(['npx', 'remotion', 'still', BUNDLE, 'Portada', f'{OUT}/{k}-9x16.png', f'--props={f}', '--frame=30', *([f'--browser-executable={chrome[0]}'] if chrome else [])], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    Image.open(f'{OUT}/{k}-9x16.png').crop((0, 240, 1080, 1680)).save(f'{OUT}/{k}-3x4.png')

BUNDLE = 'out/bundle-portadas'
subprocess.run(['mkdir', '-p', OUT], check=True)
subprocess.run(['npx', 'remotion', 'bundle', 'src/index.ts', '--out-dir', BUNDLE], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
keys = [k for k in COVERS if len(sys.argv) < 2 or k[0] in sys.argv[1:]]
with ThreadPoolExecutor(3) as ex:
    list(ex.map(make, keys))
print(*keys)
