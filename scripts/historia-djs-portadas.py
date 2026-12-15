"""Portadas de «Inventos que crearon al DJ» sacadas del propio proyecto (sin subtítulos, sin costo).

Copia videos/historia-djs.json sin subtítulos, deja en cada escena de portada su palabra grande ya en su lugar (at=-1)
y dibuja los cuadros con `npm run still`. Exporta 9:16 (1080×1920) y el recorte central 3:4 (1080×1440) en out/portadas/.
Uso: python3 scripts/historia-djs-portadas.py
"""
import json, pathlib, subprocess
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'out/portadas'
OUT.mkdir(parents=True, exist_ok=True)

v = json.load(open(ROOT / 'videos/historia-djs.json'))
v.pop('captions', None)
starts, t0 = {}, 0.0
for s in v['scenes']:
    starts[s['id']] = t0
    t0 += s['duration']


def chrome(text, y, size):
    return {'text': text, 'at': -1, 'y': y, 'size': size, 'x': 540, 'style': 'chrome', 'color': '#f2f1ee'}


# slug: (escena, segundo dentro de la escena, palabras)
COVERS = {
    'A-solo-pone-canciones': ('gancho', 0.75, [chrome('¿SOLO PONE', 565, 100), chrome('CANCIONES?', 680, 100)]),
    'B-scratch': ('scratch', 2.3, [chrome('SCRATCH', 610, 150)]),
    'C-headliner': ('cartel', 2.4, [chrome('HEADLINER', 600, 110)]),
}
times = {}
for slug, (sid, dt, ws) in COVERS.items():
    sc = next(s for s in v['scenes'] if s['id'] == sid)
    sc['words'] = ws
    times[slug] = f'{starts[sid] + dt:g}'
json.dump(v, open(OUT / 'portada.json', 'w'), ensure_ascii=False)

subprocess.run(['npm', 'run', 'still', '--', str(OUT / 'portada.json'), *times.values()], cwd=ROOT, check=True,
               stdout=subprocess.DEVNULL)
for slug, t in times.items():
    im = Image.open(ROOT / f'out/stills/portada_{t}s.png').convert('RGB')
    im.save(OUT / f'historia-djs-{slug}-9x16.jpg', quality=93)
    im.crop((0, 240, 1080, 1680)).save(OUT / f'historia-djs-{slug}-3x4.jpg', quality=93)
    print('ok', slug, t)
