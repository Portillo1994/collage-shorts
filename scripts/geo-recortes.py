"""Genera src/data/geo.json: contornos de países (Natural Earth 1:50m, dominio público) para los mapas de papel.

  curl -sSLo /tmp/ne50.geojson https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_0_countries.geojson
  python3 scripts/geo-recortes.py /tmp/ne50.geojson

Cada región guarda su caja [lon0, lat0, lon1, lat1] y polígonos simplificados en lon/lat (2 decimales).
"""
import json, sys, pathlib

REGIONS = {
    'europa': (-12.0, 34.0, 24.0, 58.0),
    'mexico': (-111.0, 13.5, -84.5, 32.5),
}

def rdp(pts, eps):
    if len(pts) < 3:
        return pts
    (x1, y1), (x2, y2) = pts[0], pts[-1]
    dx, dy = x2 - x1, y2 - y1
    n = (dx * dx + dy * dy) ** 0.5 or 1e-9
    dmax, idx = 0, 0
    for i in range(1, len(pts) - 1):
        x, y = pts[i]
        d = abs(dy * x - dx * y + x2 * y1 - y2 * x1) / n
        if d > dmax:
            dmax, idx = d, i
    if dmax > eps:
        return rdp(pts[: idx + 1], eps)[:-1] + rdp(pts[idx:], eps)
    return [pts[0], pts[-1]]

def rings(geom):
    if geom['type'] == 'Polygon':
        yield geom['coordinates'][0]
    else:
        for poly in geom['coordinates']:
            yield poly[0]

data = json.load(open(sys.argv[1]))
out = {}
for name, (a, b, c, d) in REGIONS.items():
    pad = 4
    shapes = []
    for f in data['features']:
        iso = f['properties'].get('ADM0_A3')
        polys = []
        for ring in rings(f['geometry']):
            xs = [p[0] for p in ring]; ys = [p[1] for p in ring]
            if max(xs) < a - pad or min(xs) > c + pad or max(ys) < b - pad or min(ys) > d + pad:
                continue
            if (max(xs) - min(xs)) * (max(ys) - min(ys)) < 0.02:
                continue  # islotes
            pts = [(x, y) for x, y in ring]
            # anillo cerrado: se parte en el punto más lejano al inicio para que RDP tenga dos extremos distintos
            k = max(range(len(pts)), key=lambda i: (pts[i][0] - pts[0][0]) ** 2 + (pts[i][1] - pts[0][1]) ** 2)
            simp = rdp(pts[: k + 1], 0.035)[:-1] + rdp(pts[k:], 0.035)
            if len(simp) >= 4:
                polys.append([[round(x, 2), round(y, 2)] for x, y in simp])
        if polys:
            shapes.append({'iso': iso, 'polys': polys})
    out[name] = {'box': [a, b, c, d], 'shapes': shapes}
    print(name, len(shapes), 'países', sum(len(p) for s in shapes for p in s['polys']), 'puntos')
root = pathlib.Path(__file__).resolve().parent.parent
json.dump(out, open(root / 'src/data/geo.json', 'w'), separators=(',', ':'))
print((root / 'src/data/geo.json').stat().st_size // 1024, 'KB')
