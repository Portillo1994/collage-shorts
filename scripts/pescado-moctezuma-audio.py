"""Sonido de videos/pescado-moctezuma.json: la música suena de principio a fin y se agacha con la voz.
Uso: python3 scripts/pescado-moctezuma-audio.py"""
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
import soundfile
from scipy.ndimage import gaussian_filter1d

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _sintes import SR, db, maestro

RAIZ = Path(__file__).resolve().parent.parent
DUR = 47.3
N = int(DUR * SR)


def lee(ruta, canales=2):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(RAIZ / 'public/audio/fuente' / ruta), '-ac', str(canales), '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(r, np.float32).reshape(-1, canales)


m = lee('pescado-moctezuma-musica.mp3')
# si la pista empieza con un silencio, se brinca
i = np.argmax(np.abs(m).max(1) > 0.02)
m = m[i:i + N]
assert len(m) == N, len(m) / SR
m = m / np.sqrt(np.mean(m ** 2)) * db(-20)
x = lee('pescado-moctezuma-voz.mp3', 1)[:, 0]
x = x / np.sqrt(np.mean(x[np.abs(x) > 0.02] ** 2)) * db(-15)
voz = np.zeros(N, np.float32)
voz[:len(x)] = x[:N]
habla = gaussian_filter1d((gaussian_filter1d(np.abs(voz), 0.04 * SR) > db(-38)).astype(np.float32), 0.08 * SR)[:, None]
y = maestro(m * db(-6 * habla) + voz[:, None], -14.5, -1.5)[:N]
y[-441:] *= np.linspace(1, 0.4, 441)[:, None]
with tempfile.NamedTemporaryFile(suffix='.wav') as tmp:
    soundfile.write(tmp.name, y, SR)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp.name, '-b:a', '192k', str(RAIZ / 'public/audio/pescado-moctezuma.mp3')], check=True)
q = np.sqrt(np.add.reduceat(m[:, 0] ** 2, np.arange(0, N, SR)) / SR)
print('música por segundo (dB):', ' '.join(f'{20 * np.log10(v + 1e-9):.0f}' for v in q))
