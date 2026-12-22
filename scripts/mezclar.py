#!/usr/bin/env python3
"""Mezcla las pistas `audio` de un video formato «vuelo» sin renderizar la imagen (para probar o cambiar solo el sonido).

Uso: python3 scripts/mezclar.py videos/<v>.json salida.wav
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np

SR = 48000
PUB = Path(__file__).resolve().parent.parent / 'public'
v = json.loads(Path(sys.argv[1]).read_text())
out = np.zeros((round(v['duration'] * SR), 2), np.float32)
for a in v['audio']:
    dur, ini = a.get('dur', v['duration']), round(a.get('at', 0) * SR)
    b = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(a.get('from', 0)), '-t', str(dur), '-i', PUB / a['src'], '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'],
                       capture_output=True, check=True).stdout
    x = np.frombuffer(b, np.float32).reshape(-1, 2)[: len(out) - ini]
    t = np.arange(len(x)) / SR
    fade = max(1 / v['fps'], a.get('fade', 0.02))
    x = x * a.get('vol', 1) * np.clip(np.minimum(t * v['fps'] / 2, (dur - t) / fade), 0, 1)[:, None]
    out[ini:ini + len(x)] += x
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'pcm_f32le', sys.argv[2]], input=out.astype(np.float32).tobytes(), check=True)
