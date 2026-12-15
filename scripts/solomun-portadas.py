"""Portadas de «Solomun: el DJ que llegó tarde» sacadas del propio proyecto (sin subtítulos, sin costo).

Copia videos/solomun.json sin subtítulos, agrega «SOLOMUN» arriba del título en cada escena de portada y dibuja
los cuadros con `npm run still`. Exporta 9:16 (1080×1920) y el recorte central 3:4 (1080×1440) en out/portadas/.
Uso: python3 scripts/solomun-portadas.py
"""
import json, pathlib, subprocess
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'out/portadas'
OUT.mkdir(parents=True, exist_ok=True)
PINK = '#ff3d8b'

# slug: (escena, segundo del video, y de «SOLOMUN»)
COVERS = {
    'A-27-es-tarde': ('gancho', 0.0, 410),
    'B-el-ultimo-en-irse': ('tarde', 38.8, 455),
    'C-tulum': ('pulsera', 40.6, 500),
}

v = json.load(open(ROOT / 'videos/solomun.json'))
v.pop('captions', None)
for slug, (sid, t, y) in COVERS.items():
    sc = next(s for s in v['scenes'] if s['id'] == sid)
    # at=-1: ya está en su lugar desde el primer cuadro de la escena (sin animación de entrada)
    sc.setdefault('words', []).append({'text': 'SOLOMUN', 'at': -1, 'y': y, 'size': 112, 'style': 'extended', 'color': PINK})
json.dump(v, open(OUT / 'portada.json', 'w'), ensure_ascii=False)

times = [f'{t:g}' for _, t, _ in COVERS.values()]
subprocess.run(['npm', 'run', 'still', '--', str(OUT / 'portada.json'), *times], cwd=ROOT, check=True,
               stdout=subprocess.DEVNULL)
for slug, (_, t, _) in COVERS.items():
    im = Image.open(ROOT / f'out/stills/portada_{t:g}s.png').convert('RGB')
    im.save(OUT / f'solomun-{slug}-9x16.jpg', quality=93)
    im.crop((0, 240, 1080, 1680)).save(OUT / f'solomun-{slug}-3x4.jpg', quality=93)
    print('ok', slug)
