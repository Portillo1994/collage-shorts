#!/usr/bin/env python3
"""Video horizontal del track completo «3 Suns Later»: solo el logo, con la perilla, el arco y el cielo siguiendo la música.

El cielo amanece en los compases 32, 80 y 128: los tres soles del título.
Uso: python3 scripts/video-logo.py            → out/3-suns-later.mp4 (1920×1080)
     python3 scripts/video-logo.py 40 62 157  → cuadros de prueba en out/stills/ (segundos)
"""
import glob, json, os, subprocess, sys
import numpy as np
from scipy.signal import butter, sosfiltfilt

SRC = 'out/3-suns-later.wav' if os.path.exists('out/3-suns-later.wav') else 'musica/maccabi-house/3-suns-later.mp3'
SR, FPS = 22050, 30
x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', SRC, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)
n = int(len(x) / SR * FPS)


def level(kind, f, decay):
    """Volumen por cuadro de una banda, 0–100: sube de golpe y baja suave."""
    y = np.abs(sosfiltfilt(butter(4, f, kind, fs=SR, output='sos'), x))
    e = np.array([np.sqrt(np.mean(y[round(i * SR / FPS):round((i + 1) * SR / FPS)] ** 2)) for i in range(n)])
    e = np.clip(e / np.percentile(e, 97), 0, 1)
    out, v = [], 0
    for a in e:
        v = max(a, v * decay)
        out.append(round(100 * v))
    return out


props = {
    'bpm': 122, 'duration': n / FPS, 'low': level('low', 90, 0.8), 'high': level('high', 5000, 0.72),
    # la perilla: el filtro que se abre en cada subida
    'knob': [[0, 0.02], [8, 0.16], [31.5, 0.6], [32, 0.7], [63.9, 0.7], [66, 0.18], [72, 0.24], [79.5, 0.95], [80, 0.78], [111.9, 0.74], [114, 0.14], [120, 0.2], [127.5, 0.95], [128, 0.84], [152, 0.68], [160, 0.3], [162.6, 0]],
    'day': [[0, 0], [8, 0.04], [31.5, 0.6], [32, 1], [63.9, 1], [67, 0], [72, 0.03], [79.5, 0.55], [80, 1], [111.9, 1], [115, 0], [120, 0.03], [127.5, 0.55], [128, 1], [152, 1], [162, 0]],
    'skies': [{'from': 0, 'colors': ['#0d0b22', '#3a1f7a', '#c23a86', '#ff7a3d', '#ffc24a']},
              {'from': 68, 'colors': ['#0a1238', '#2438a8', '#8a4fe8', '#ff5c9c', '#ffc6a0']},
              {'from': 116, 'colors': ['#0b3a66', '#1a86b8', '#59cfd0', '#ffd873', '#fff0b0']}],
    'drops': [32, 80, 128],
}
os.makedirs('out/stills', exist_ok=True)
json.dump(props, open('out/video-logo.json', 'w'))
chrome = glob.glob('/opt/pw-browsers/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell')
extra = ['--props=out/video-logo.json', '--log=error', *(f'--browser-executable={c}' for c in chrome[:1])]
if sys.argv[1:]:
    for s in sys.argv[1:]:
        subprocess.run(['npx', 'remotion', 'still', 'src/index.ts', 'LogoTrack', f'out/stills/logo-{s}.png', f'--frame={round(float(s) * FPS)}', *extra], check=True)
    sys.exit()
subprocess.run(['npx', 'remotion', 'render', 'src/index.ts', 'LogoTrack', 'out/video-logo-mudo.mp4', '--codec=h264', '--crf=17', '--muted', '--jpeg-quality=95', '--concurrency=100%', *extra], check=True)
# más ligero, y −2 dB: el AAC sube los picos y sin eso pasan de 0 dB
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', 'out/video-logo-mudo.mp4', '-i', SRC, '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-crf', '23', '-preset', 'veryfast', '-c:a', 'aac', '-b:a', '320k', '-ar', '48000', '-af', 'volume=-2dB', '-movflags', '+faststart',
                '-metadata', 'title=3 Suns Later (Extended Mix)', '-metadata', 'artist=Frecuencia Lab', 'out/3-suns-later.mp4'], check=True)
print('out/3-suns-later.mp4', round(n / FPS, 1), 's')
