"""Muñeca izquierda del tlacuache en los dibujos de «baile», «oye» y «anda», para ponerle las pulseras en código: python3 scripts/munecas-amnesia.py
Codo y centro de la mano van marcados a mano; el grueso del brazo se mide en el dibujo, así que lo que tapa el cuerpo no lleva pulsera.
Salida: src/lib/munecasAmnesia.json {dibujo: {p: [[x, y, x, y], …] orillas del brazo en cada corte, a: ángulo}}. Entre corte y corte va una pulsera; la última es la rosa."""
import json
import math
from pathlib import Path

import numpy as np
from PIL import Image

RAIZ = Path(__file__).resolve().parent.parent
b = lambda px, py: (180 + px / .66, 380 + py / .66)
o = lambda px, py: (100 + 2 * px, 200 + 2 * py)
# dibujo: (codo, centro de la mano, cuánto antes de la mano empieza la última pulsera)
MANO = {
    1: (b(160, 135), b(208, 98)), 2: (b(155, 125), b(201, 92)), 3: (b(168, 100), b(207, 57)), 4: (b(178, 78), b(212, 104)), 5: ((430, 440), (498, 388)), 6: ((440, 455), (505, 398)),
    7: (b(190, 138), b(243, 102)), 8: (b(180, 110), b(228, 64)), 9: (b(175, 83), b(212, 35)), 10: (b(182, 56), b(220, 86)), 11: (b(170, 56), b(207, 90)), 12: (b(168, 85), b(208, 42)),
    13: (b(158, 145), b(207, 98)), 14: (b(165, 122), b(210, 62)), 15: (b(175, 90), b(218, 25)), 16: ((470, 390), (572, 282)), 17: ((480, 240), (545, 128)), 18: ((530, 265), (562, 175)),
    19: (b(187, 132), b(235, 88)), 20: ((545, 450), (495, 498)), 21: ((525, 455), (450, 508)), 22: ((520, 430), (462, 483)), 23: ((505, 455), (465, 516)), 24: ((505, 458), (433, 470)),
}
OYE = {1: (o(122, 140), o(106, 208)), 2: (o(216, 160), o(221, 217)), 3: (o(219, 160), o(224, 217)), 4: (o(215, 160), o(220, 217)), 5: (o(212, 160), o(219, 217)), 6: (o(217, 160), o(226, 217)),
       7: (o(224, 160), o(238, 215)), 8: (o(229, 160), o(237, 210)), 9: (o(196, 160), o(195, 212)), 10: (o(115, 155), o(118, 212)), 11: (o(148, 152), o(97, 188)), 12: (o(133, 155), o(82, 190))}
sal = {}
for hoja, tabla, antes, n, paso in (('baile', MANO, 42, 6, 9.5), ('oye', OYE, 34, 6, 10.5)):
    for k, (c, m) in tabla.items():
        a = np.asarray(Image.open(RAIZ / f'public/assets/elenco/actua/{hoja}-{k}.webp').convert('RGBA')).astype(int)
        gris = (a[..., 3] > 200) & (a[..., :3].max(-1) - a[..., :3].min(-1) < 26) & (a[..., 0] > 128) & (a[..., 0] < 222)
        L = math.hypot(m[0] - c[0], m[1] - c[1])
        u = ((m[0] - c[0]) / L, (m[1] - c[1]) / L)
        v = (-u[1], u[0])
        cortes = []
        for i in range(n + 1):
            d = L - antes - (n - i) * paso
            x, y = c[0] + u[0] * d, c[1] + u[1] * d
            en = [bool(gris[int(round(y + v[1] * s)), int(round(x + v[0] * s))]) for s in range(-70, 71)]
            # el tramo gris más cercano al eje, sin cortarse por líneas internas delgadas
            tr, ini = [], None
            for j, q in enumerate(en + [False]):
                if q and ini is None:
                    ini = j
                if not q and ini is not None:
                    tr.append((ini - 70, j - 1 - 70)); ini = None
            tr = [t for t in tr if t[1] - t[0] > 8]
            if not tr:
                cortes.append(None); continue
            s0, s1 = min(tr, key=lambda t: max(t[0], -t[1], 0))
            if max(s0, -s1, 0) > 22:
                cortes.append(None); continue
            cortes.append([round(x + v[0] * (s0 - 2), 1), round(y + v[1] * (s0 - 2), 1), round(x + v[0] * (s1 + 2), 1), round(y + v[1] * (s1 + 2), 1)])
        sal[f'{hoja}-{k}'] = {'p': cortes, 'a': round(math.degrees(math.atan2(u[1], u[0])))}
        an = [round(math.hypot(q[2] - q[0], q[3] - q[1])) if q else 0 for q in cortes]
        print(hoja, k, round(L), an)
# la caminata ya trae tres pulseras pintadas: las cinco del cuento van exactamente encima
from scipy import ndimage as nd
for k in range(1, 18):
    a = np.asarray(Image.open(RAIZ / f'public/assets/elenco/actua/anda-{k}.webp').convert('RGBA')).astype(int)
    m = (a[..., 3] > 200) & (np.abs(a[..., :3] - (44, 160, 60)).max(-1) < 50)
    y, x = np.where(m)
    cy, cx = y.mean(), x.mean()
    cerca = np.hypot(*np.mgrid[:a.shape[0], :a.shape[1]] - np.array([cy, cx])[:, None, None]) < 75
    w, v = np.linalg.eigh(np.cov(np.stack([x, y])))
    ancho, u = v[:, 1], v[:, 0]                       # a lo ancho del brazo y a lo largo (hacia la mano)
    u = u if u[1] > 0 else -u
    ancho = np.array([-u[1], u[0]])
    todo = cerca & (a[..., 3] > 200) & (m | (np.abs(a[..., :3] - (250, 140, 45)).max(-1) < 60))
    yy, xx = np.where(todo)
    l, t = (xx - cx) * u[0] + (yy - cy) * u[1], (xx - cx) * ancho[0] + (yy - cy) * ancho[1]
    l0, l1 = np.percentile(l, 1) - 4, np.percentile(l, 99) + 4
    cortes = []
    for i in range(6):
        d = l0 + (l1 - l0) * i / 5
        f = t[np.abs(l - np.clip(d, l0 + 7, l1 - 7)) < 6]
        q0, q1 = np.percentile(f, 2) - 3, np.percentile(f, 98) + 3
        cortes.append([round(float(q), 1) for q in (cx + u[0] * d + ancho[0] * q0, cy + u[1] * d + ancho[1] * q0, cx + u[0] * d + ancho[0] * q1, cy + u[1] * d + ancho[1] * q1)])
    sal[f'anda-{k}'] = {'p': cortes, 'a': round(math.degrees(math.atan2(u[1], u[0])))}
(RAIZ / 'src/lib/munecasAmnesia.json').write_text(json.dumps(sal, separators=(',', ':')) + '\n')
