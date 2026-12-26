#!/usr/bin/env python3
"""Miniaturas de YouTube para el track completo: videos/miniaturas/amanecer-{a,b}.json. Luego: npm run miniatura -- <json>"""
import json
LIMA = '#dcff2e'
base = {s['id']: s for s in json.load(open('videos/maccabi-house.json'))['scenes']}
NOA, LUCIA, BETO = [l['who'] for l in base['maccabi-sol']['layers'] if l['type'] == 'person']
AZUL, VERDE = ['#3f51ff', '#dcff2e', '#8a6bff'], ['#19a08c', '#ffa51f', '#d8327a']
sun = lambda x, y, size: {'type': 'orb', 'craters': 0, 'spin': 0, 'dot': 16, 'colors': ['#fffbe0', '#ffd04a', '#ff7a2a'], 'dotColor': '#c23a2a', 'glow': '#ffb43a', 'x': x, 'y': y, 'size': size, 'enter': 'none'}
balloon = lambda x, y, size, cs=None: {'type': 'balloon', 'x': x, 'y': y, 'size': size, 'enter': 'none', **({'colors': cs} if cs else {})}
person = lambda x, feet, h, who, **k: {'type': 'person', 'x': x, 'y': feet - h / 2, 'h': h, 'who': who, 'enter': 'none', **k}
dawn = {'type': 'dawn', 'x': 960, 'y': 540, 'dur': 0.01, 'from': 1, 'enter': 'none'}
gafas = lambda w: {**{k: v for k, v in w.items() if k not in ('hat', 'hatColor')}, 'shades': True}
A = [dawn, sun(1450, 480, 840), balloon(1060, 215, 190, AZUL), balloon(1800, 200, 210, VERDE),
     person(1290, 1590, 1240, gafas(BETO), pose='cheer', face='grin'), person(1650, 1570, 1220, gafas(LUCIA), pose='cheer', face='grin')]
B = [dawn, sun(1450, 470, 860), balloon(1070, 230, 170), balloon(1825, 200, 170, AZUL),
     person(1270, 1150, 960, NOA, pose='cheer', face='grin'), person(1660, 1150, 960, {**BETO, 'headphones': LIMA}, pose='cheer', face='grin'),
     {'type': 'booth', 'x': 1465, 'y': 830, 'w': 860, 'enter': 'none'}]
for k, lines, layers in (('a', [[['HOUSE', None]], [['AL', None]], [['AMANECER', LIMA]]], A), ('b', [[['NADIE', None]], [['SE VA A', None]], [['LAS 3', LIMA]]], B)):
    json.dump({'title': f'Miniatura {k}', 'fps': 30, 'bpm': 122, 'watermark': {'src': 'assets/frecuencia-lab/logo.png'}, 'scenes': [{'id': 'x', 'duration': 3, 'layers': []}],
               'cover': {'kicker': 'Frecuencia Lab', 'lines': lines, 'at': 1.0, 'scene': {'id': f'mini-{k}', 'duration': 3, 'bg': {'type': 'space', 'glow': '#7a2bff', 'glowY': 600}, 'layers': layers}}},
              open(f'videos/miniaturas/amanecer-{k}.json', 'w'), ensure_ascii=False, indent=1)
