#!/usr/bin/env python3
"""Arma videos/amanecer-drop.json: clip vertical de 27.5 s con el drop 2 de «Amanecer en Teotihuacán» (Frecuencia Lab).

Reusa el amanecer y la fiesta de videos/maccabi-house.json. Sin voz: 2 compases de subida, el drop y 12 compases de fiesta.
Uso: python3 scripts/amanecer-drop.py   (necesita musica/maccabi-house/amanecer-en-teotihuacan.mp3 y ffmpeg)
"""
import copy, json, subprocess

T = 60 / 122                                             # un tiempo del track
B = 4 * T
INI, BARS = 126, 14                                      # compás del track en que empieza el clip; el drop cae en el 128
DROP = 2 * B
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{INI * B:.4f}', '-t', f'{BARS * B:.4f}', '-i', 'musica/maccabi-house/amanecer-en-teotihuacan.mp3',
                '-af', f'afade=t=in:d=0.02,afade=t=out:st={BARS * B - 0.35:.3f}:d=0.35,volume=-2.2dB', '-ar', '48000', '-b:a', '256k', '-map_metadata', '-1', 'public/audio/amanecer-drop.mp3'], check=True)

base = {s['id']: s for s in json.load(open('videos/maccabi-house.json'))['scenes']}
cut = [0, 6, 10, BARS]                                   # compases en que empieza cada escena
frames = [round(c * B * 30) for c in cut]
dur = [round((b - a) / 30, 4) for a, b in zip(frames, frames[1:])]
t = lambda scene, bar: round((bar - cut[scene]) * B, 3)
kick = lambda at, shake=14, zoom=0.04, d=0.5: {'at': at, 'shake': shake, 'zoom': zoom, 'dur': d}


def words(scene, *lines):
    """(compás de entrada, compás de salida, texto) → captionWords repartidas."""
    out = []
    for a, b, text in lines:
        ws = text.split()
        step = min(0.24, (b - a) * B / len(ws))
        for i, w in enumerate(ws):
            s = t(scene, a) + i * step
            out.append({'word': w, 'start': round(s, 2), 'end': round(s + step if i < len(ws) - 1 else t(scene, b), 2)})
    return out


def shift(o, d):
    """Corre todos los tiempos de una escena (menos los que arrancan en 0)."""
    if isinstance(o, list): return [shift(x, d) for x in o]
    if not isinstance(o, dict): return o
    return {k: round(v + d, 3) if k in ('at', 'exitAt', 't', 'cold') and isinstance(v, (int, float)) and not isinstance(v, bool) and v > 0 else shift(v, d) for k, v in o.items()}


def clean(s, i, sid, narr, lines, keys):
    for k in ('narration', 'captionWords', 'captionKeywords', 'hits'): s.pop(k, None)
    return {**s, 'id': sid, 'duration': dur[i], 'narration': narr, 'captionWords': words(i, *lines), 'captionKeywords': keys}


# 1. noche con frío, subida y drop: sale el sol
sol = base['maccabi-sol']
s1 = shift(copy.deepcopy(sol), DROP - sol['kicks'][0]['at'])
s1['camera']['keys'][-1]['t'] = dur[0]
s1['kicks'] = [kick(DROP, 34, 0.09, 0.8), kick(t(0, 4), 16, 0.04)]
s1['transition'] = 'cut'
s1 = clean(s1, 0, 'amanecer-drop', '¿Pedían el track? Aquí está el drop.', [(0, 1, '¿Pedían el track?'), (1, 2, 'Aquí está el drop')], ['track', 'drop'])

# 2. la fiesta de día
s2 = copy.deepcopy(base['maccabi-fiesta'])
s2['layers'] = [l for l in s2['layers'] if l['type'] != 'counter']
amigos = [l['who'] for l in s1['layers'] if l['type'] == 'person']
for l, who in zip([l for l in s2['layers'] if l['type'] == 'person'], (amigos[0], amigos[2])):
    l['who'] = {**who, 'headphones': '#dcff2e'} if who is amigos[2] else who      # no los DJs de Maccabi: el track no es suyo
s2['camera'] = {'keys': [{'t': 0, 'scale': 1}, {'t': t(1, 8), 'scale': 1.06, 'ease': 'linear'}, {'t': t(1, 8) + 0.4, 'scale': 1.2, 'focus': [520, 1000], 'ease': 'settle'}, {'t': dur[1], 'scale': 1.25, 'focus': [520, 1000], 'ease': 'linear'}]}
s2['kicks'] = [kick(0.02, 16, 0.04), kick(t(1, 8), 18, 0.05)]
s2 = clean(s2, 1, 'amanecer-fiesta', 'Track original de Frecuencia Lab', [(6.25, 9.75, 'Track original de Frecuencia Lab')], ['frecuencia', 'lab'])

# 3. nombre del track y pregunta
s3 = copy.deepcopy(base['maccabi-cierre'])
i = next(k for k, l in enumerate(s3['layers']) if l['type'] == 'counter')
s3['layers'] = s3['layers'][:i]                          # solo el lado del amanecer
s3['layers'][-1].update(x=690, acts=[{'at': t(2, 12), 'pose': 'cheer'}])
s3['layers'].append({'type': 'person', 'x': 330, 'y': 1360, 'h': 860, 'who': {**amigos[2], 'shades': True}, 'enter': 'none', 'pose': 'cheer', 'face': 'grin', 'dance': 'groove'})
s3['layers'].append({'type': 'counter', 'x': 520, 'y': 1420, 'to': 0, 'text': 'Amanecer en Teotihuacán', 'at': t(2, 10.25), 'enter': 'snap', 'size': 54, 'label': 'Frecuencia Lab · 122 BPM', 'labelSize': 40})
s3['camera'] = {'keys': [{'t': 0, 'scale': 1}, {'t': dur[2], 'scale': 1.06, 'ease': 'linear'}]}
s3['kicks'] = [kick(t(2, 12), 16, 0.04)]
s3 = clean(s3, 2, 'amanecer-final', 'Dura 5 minutos. ¿La subo completa?', [(10.25, 12, 'Dura 5 minutos'), (12, 13.9, '¿La subo completa?')], ['completa', '5', 'minutos'])

video = {'title': 'Amanecer en Teotihuacán: el drop', 'fps': 30, 'bpm': 122, 'beatRests': [[0, 8]], 'grain': 0.05, 'sfx': False, 'sfxPack': 'neon',
         'music': 'audio/amanecer-drop.mp3', 'musicVolume': 1, 'captions': {'mode': 'title', 'y': 236, 'size': 78}, 'scenes': [s1, s2, s3]}
json.dump(video, open('videos/amanecer-drop.json', 'w'), ensure_ascii=False, indent=1)
print(sum(dur), 's; drop en', round(DROP, 2))
