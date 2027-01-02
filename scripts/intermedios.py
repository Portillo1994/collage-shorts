"""Dibujos intermedios sin gastar créditos: dobla los dibujos que ya existen de una pose a la siguiente.

Cada pose tiene marcas a mano (px de su PNG). Entre A y B las marcas viajan y el dibujo se dobla con ellas
(mínimos cuadrados móviles con similitud: cabeza y manos no se deforman). Nunca se enciman dos dibujos:
la primera mitad es A doblado hacia B y la segunda es B que llega. Trenza, mechones y falda van con resorte.

  python3 scripts/intermedios.py [corre] [cae] [sienta]   → public/assets/elenco-historia/marchanta/fluido/ y src/lib/fluidoMarchanta.json
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import label, map_coordinates

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DE = f'{RAIZ}/public/assets/elenco-historia/marchanta/'
A = f'{DE}fluido/'
FPS = 30
CUERPO = 'crown eyeL eyeR chin ear nuca trenza tip w1 w2 w3 wf neck shoulder elbow wrist hand bR bB bL coatB coatP waist hemB hemM hemF sC sH sT dC dH dT'.split()   # s = pie con huarache, d = descalzo
P = {
 'corre-1': [(405,25),(422,135),(473,130),(440,225),(345,185),(272,150),(310,260),(265,372),(232,104),(202,212),(212,303),(527,138),(405,265),(365,275),(400,405),(483,400),(540,395),(582,318),(490,433),(405,300),(250,462),(365,542),(430,440),(152,562),(285,640),(548,525),(490,600),(430,655),(540,675),(215,640),(145,670),(135,760)],
 'corre-2': [(410,65),(422,175),(473,172),(440,265),(340,220),(268,190),(300,300),(237,408),(233,122),(192,214),(185,296),(524,187),(388,310),(340,310),(385,445),(455,450),(520,445),(563,368),(470,480),(380,345),(232,500),(335,590),(400,490),(125,552),(300,708),(470,650),(400,720),(350,815),(472,820),(170,640),(115,615),(65,680)],
 'corre-3': [(405,115),(423,230),(475,228),(440,315),(335,275),(268,240),(290,345),(220,462),(225,160),(190,283),(188,356),(530,240),(375,360),(330,355),(345,480),(425,495),(490,490),(542,415),(440,522),(358,390),(195,540),(282,608),(370,530),(108,605),(250,718),(450,635),(320,730),(240,808),(365,820),(150,640),(130,625),(105,705)],
 'corre-4': [(405,62),(427,173),(475,167),(440,260),(340,220),(265,185),(300,300),(255,392),(231,124),(200,220),(200,295),(528,178),(395,305),(355,305),(385,440),(475,440),(540,435),(578,360),(480,467),(400,335),(240,500),(365,543),(418,470),(182,600),(300,698),(528,570),(220,690),(155,800),(260,815),(430,620),(395,645),(440,695)],
 'corre-5': [(410,25),(422,132),(470,127),(440,220),(345,180),(268,145),(300,255),(240,360),(230,100),(210,188),(187,272),(525,135),(400,265),(350,265),(395,405),(473,405),(535,400),(580,318),(480,433),(400,300),(265,448),(352,530),(420,430),(147,550),(270,635),(543,490),(210,640),(130,670),(125,772),(475,580),(425,615),(510,665)],
 'corre-6': [(410,78),(422,190),(470,187),(435,280),(335,240),(268,200),(300,310),(222,380),(243,110),(200,178),(182,298),(522,215),(380,325),(340,315),(370,465),(450,470),(515,465),(562,392),(460,498),(380,370),(232,498),(322,605),(400,500),(105,588),(340,700),(480,640),(140,650),(80,645),(35,742),(420,730),(385,815),(500,815)],
 'corre-7': [(400,198),(420,312),(467,312),(425,400),(335,340),(265,300),(290,400),(200,465),(243,222),(195,293),(183,370),(518,333),(350,435),(310,420),(320,550),(405,570),(470,560),(522,490),(420,595),(345,465),(192,575),(285,680),(360,600),(127,625),(300,755),(440,690),(175,675),(150,650),(120,745),(320,770),(262,815),(368,818)],
 'corre-8': [(405,93),(420,205),(470,198),(440,290),(340,250),(270,215),(305,330),(248,422),(232,178),(203,256),(212,350),(523,212),(395,335),(350,335),(380,475),(465,480),(530,470),(573,395),(475,500),(395,365),(237,540),(350,600),(410,510),(178,650),(290,728),(520,605),(420,680),(380,690),(445,760),(240,710),(170,805),(270,815)],
 'cae-1': [(365,97),(373,205),(422,202),(390,295),(288,245),(225,210),(245,295),(152,382),(217,125),(158,190),(142,322),(480,218),(320,335),(275,315),(305,450),(360,465),(420,455),(466,392),(380,487),(305,365),(128,467),(208,572),(275,480),(38,600),(150,655),(250,688),(205,700),(170,760),(275,768),(70,680),(35,755),(78,768)],
 'cae-2': [(475,125),(505,220),(548,213),(510,300),(415,265),(353,230),(380,310),(268,370),(325,162),(265,238),(254,325),(585,208),(455,330),(400,325),(490,392),(575,370),(660,350),None,None,None,(250,408),(272,530),(355,465),(118,520),(245,655),(300,600),(170,670),(130,700),(200,765),(100,580),(60,580),(40,665)],
 'cae-3': [(580,250),(607,350),(645,345),(600,425),(527,390),(457,355),(470,430),(367,408),(462,288),(370,300),(343,353),(687,342),(570,440),(520,430),(600,495),(700,480),(803,462),None,None,None,(362,445),(380,592),(500,520),(230,490),(188,600),(290,628),(130,555),(90,530),(30,615),(190,440),(195,390),(100,390)],
 'cae-4': [(710,540),(713,650),(757,647),(740,705),(630,670),(565,600),(530,650),(475,605),(625,530),(535,515),(478,550),(805,635),(640,690),(600,690),(700,740),(812,740),(905,740),None,None,None,(440,612),(345,750),(580,748),(300,610),(180,745),(280,748),(140,705),(95,670),(35,750),(265,610),(285,515),(175,510)],
}
P = {k: {q: np.array(p, float) for q, p in zip(CUERPO, v) if p} for k, v in P.items()}
P['cae-2']['lejos'] = np.array([610., 285]); P['cae-3']['lejos'] = np.array([775., 395]); P['cae-4']['lejos'] = np.array([915., 710])
FIJO = dict(knee=(460,612), bareT=(585,600), sandT=(545,680), seat=(135,690), piso=(370,712), piso2=(240,706))
def sen(**k): return {q: np.array(p, float) for q, p in {**FIJO, **k}.items() if p}
P.update({
 'sienta-1': sen(crown=(310,198), nuca=(140,330), frente=(420,320), neck=(230,420), shL=(165,410), wrL=(110,635), handL=(75,690), coatP=(183,688), tip=(65,560)),
 'sienta-2': sen(crown=(250,95), nuca=(65,320), frente=(405,310), neck=(225,385), shL=(170,385), wrL=(110,635), handL=(120,690), coatP=(192,668), tip=(98,515)),
 'sienta-3': sen(crown=(260,27), nuca=(90,335), frente=(415,165), neck=(225,385), shL=(165,385), wrL=(120,635), handL=(95,690), coatP=(190,668), tip=(85,545)),
 'sienta-4': sen(crown=(265,137), nuca=(130,260), eyeL=(285,298), eyeR=(340,310), chin=(300,362), ear=(200,295), neck=(250,380), shL=(180,400), elL=(80,520), wrL=(145,590), handL=(220,590), shR=(290,400), elR=(350,500), handR=(350,560), coatP=(200,650)),
 'sienta-5': sen(crown=(220,105), nuca=(78,240), eyeL=(222,245), eyeR=(290,225), chin=(255,320), ear=(155,290), neck=(225,370), shL=(160,385), elL=(130,510), wrL=(115,640), handL=(85,690), shR=(290,390), elR=(310,460), coatP=(195,668), tip=(85,590)),
 'sienta-6': sen(crown=(245,125), nuca=(108,260), eyeL=(270,275), eyeR=(337,275), chin=(290,350), ear=(185,285), neck=(250,370), shL=(180,390), elL=(85,520), wrL=(210,510), handL=(260,500), shR=(290,400), elR=(365,510), handR=(300,490), coatP=(205,665), tip=(80,540)),
 'sienta-7': sen(crown=(225,72), nuca=(90,215), eyeL=(250,228), eyeR=(318,228), chin=(270,300), ear=(170,240), neck=(235,330), shL=(165,340), elL=(80,480), wrL=(195,410), handL=(235,385), shR=(270,340), elR=(345,470), handR=(275,385), tip=(45,475), seat=(105,690)),
 'sienta-8': sen(crown=(230,92), nuca=(90,235), eyeL=(255,258), eyeR=(322,255), chin=(270,320), ear=(170,265), neck=(235,350), shL=(160,365), elL=(90,510), wrL=(190,570), handL=(235,575), shR=(260,360), elR=(325,510), handR=(275,565), tip=(80,465), seat=(105,690)),
 'sienta-9': sen(crown=(225,125), nuca=(85,260), eyeL=(245,280), eyeR=(315,285), chin=(265,355), ear=(165,275), neck=(225,380), shL=(140,385), elL=(190,520), wrL=(250,610), handL=(310,660), tip=(40,500), seat=(70,690), knee=None),
})
CABEZA = {'crown', 'eyeL', 'eyeR', 'chin', 'ear', 'nuca'}

_im = {}
def dibujo(k):
    """RGBA premultiplicado; de la caída se quita la canasta que ya va por el aire (la mueve la escena)"""
    if k not in _im:
        a = np.asarray(Image.open(f'{DE}{k}.webp').convert('RGBA')).astype(np.float32) / 255
        if k == 'cae-2':
            q, c = label(a[..., 3] > 0.05)
            mayor = np.bincount(q.ravel())[1:].argmax() + 1
            a = a * (q == mayor)[..., None]
        a = a.copy(); a[..., :3] *= a[..., 3:]
        _im[k] = a
    return _im[k]

def rigida(org, meta):
    """la cabeza es una sola pieza: gira y se mueve, no se dobla; cada ojo lleva ocho marcas más alrededor"""
    org, meta = dict(org), dict(meta)
    if 'handL' in org:   # brazos de la que está sentada: más lejos que esto la mano se rompe, mejor que brinque
        for q, tope in dict(handL=30, handR=30, wrL=24, elL=16, elR=16).items():
            if q in org and q in meta: d = meta[q] - org[q]; meta[q] = org[q] + d * min(1, tope / max(np.hypot(*d), 1e-6))
    for h in ('handL', 'handR'):   # la mano viaja entera
        if h in org and h in meta:
            for i in range(6): z = 26 * np.array([np.cos(i * np.pi / 3), np.sin(i * np.pi / 3)]); org[f'{h}{i}'] = org[h] + z; meta[f'{h}{i}'] = meta[h] + z
    L = [q for q in org if q in meta and q in CABEZA]
    if 'eyeL' not in L: return org, meta
    a, b = np.array([org[q] for q in L]), np.array([meta[q] for q in L]); ca, cb = a.mean(0), b.mean(0)
    u, v = a - ca, b - cb
    g = np.arctan2((u[:, 0] * v[:, 1] - u[:, 1] * v[:, 0]).sum(), (u * v).sum()); R = np.array([[np.cos(g), np.sin(g)], [-np.sin(g), np.cos(g)]])
    for e in ('eyeL', 'eyeR'):
        for i in range(8): org[f'{e}{i}'] = org[e] + 36 * np.array([np.cos(i * np.pi / 4), np.sin(i * np.pi / 4)])
    m = (org['crown'] + org['nuca']) / 2; org['lado'] = m + 0.15 * (m - org['ear']); org['copete'] = (org['crown'] + org['eyeR']) / 2
    for q in L + [f'{e}{i}' for e in ('eyeL', 'eyeR') for i in range(8)] + ['lado', 'copete']: meta[q] = (org[q] - ca) @ R + cb
    for q, tope in dict(w1=16, w2=30, w3=42, wf=12).items():   # los mechones se mueven, pero no jalan el pelo
        if q in org and q in meta:
            z = (org[q] - ca) @ R + cb; d = meta[q] - z; meta[q] = z + d * min(1, tope / max(np.hypot(*d), 1e-6))
    return org, meta

def dobla(k, meta, w, h, ox, oy):
    """el dibujo `k` con sus marcas llevadas a `meta` (px del lienzo de salida menos ox, oy)"""
    return deforma(dibujo(k), *rigida(P[k], meta), w, h, ox, oy, True)

def deforma(im, org, meta, w, h, ox, oy, pre=False, paso=8):
    """dobla `im` (0–1, `pre` = ya premultiplicada) llevando cada marca de `org` a la de `meta`"""
    if not pre: im = im.copy(); im[..., :3] *= im[..., 3:]
    ns = [q for q in org if q in meta]
    q = np.array([org[a] for a in ns]); p = np.array([meta[a] for a in ns]) + [ox, oy]
    gw, gh = w // paso + 2, h // paso + 2
    X, Y = np.meshgrid(np.arange(gw) * paso, np.arange(gh) * paso)
    v = np.stack([X.ravel(), Y.ravel()], 1).astype(float)
    d = v[:, None] - p[None]
    W = 1 / (np.sum(d ** 2, 2) + 4) ** 1.35
    W /= W.sum(1, keepdims=True)
    pc, qc = W @ p, W @ q
    ph, qh = p[None] - pc[:, None], q[None] - qc[:, None]
    mu = (W * np.sum(ph ** 2, 2)).sum(1)
    a = (W * np.sum(ph * qh, 2)).sum(1) / mu
    b = (W * (ph[..., 0] * qh[..., 1] - ph[..., 1] * qh[..., 0])).sum(1) / mu
    r = np.hypot(a, b); f = np.clip(r, 0.8, 1.25) / np.maximum(r, 1e-6); a, b = a * f, b * f
    e = v - pc
    sx = (a * e[:, 0] - b * e[:, 1] + qc[:, 0]).reshape(gh, gw)
    sy = (b * e[:, 0] + a * e[:, 1] + qc[:, 1]).reshape(gh, gw)
    yy, xx = np.meshgrid(np.arange(h) / paso, np.arange(w) / paso, indexing='ij')
    mx = map_coordinates(sx, [yy, xx], order=1); my = map_coordinates(sy, [yy, xx], order=1)
    o = np.stack([map_coordinates(im[..., c], [my, mx], order=1, mode='constant') for c in range(4)], 2)
    al = o[..., 3:]
    o[..., :3] = np.where(al > 1e-3, o[..., :3] / np.maximum(al, 1e-3), 0)
    return Image.fromarray((np.clip(o, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGBA')

def resorte(ms, cuales, hz=3.2, am=0.34, tope=38, ciclico=False):
    """las puntas persiguen su lugar con retraso y se pasan; `ms` = marcas de cada cuadro"""
    n = len(ms); sub = 4; dt = 1 / FPS / sub; w = 2 * np.pi * hz
    for q, k in cuales.items():
        x = v = None; sal = [None] * n
        for i in range(n * (4 if ciclico else 1)):
            m = ms[i % n].get(q)
            if m is None: x = None; continue
            if x is None: x, v = m.copy(), np.zeros(2)
            ant = ms[(i - 1) % n].get(q) if i else m
            if ant is None: ant = m
            for s in range(sub):
                z = ant + (m - ant) * (s + 1) / sub
                v = v + (w * w * (z - x) - 2 * am * w * v) * dt; x = x + v * dt
            d = (x - m) * k; r = np.hypot(*d)
            sal[i % n] = m + (d * tope / r if r > tope else d)
        for i in range(n):
            if sal[i] is not None: ms[i][q] = sal[i]
    return ms

def guarda(nombre, lista):
    for i, im in enumerate(lista): im.save(f'{A}{nombre}-{i + 1}.webp', quality=86, alpha_quality=90, method=5)

suave = lambda s: np.clip(s, 0, 1) ** 2 * (3 - 2 * np.clip(s, 0, 1))
mez = lambda a, b, s: {q: a[q] + (b[q] - a[q]) * s for q in a if q in b}

def corre(N=24, m=40):
    """ciclo de 24: curva cerrada que pasa por las 8 poses; la 7 estaba más agachada que la 3 y se empareja"""
    K = [{q: p.copy() for q, p in P[f'corre-{i}'].items()} for i in range(1, 9)]
    for q in K[6]:
        K[6][q] = K[6][q] - [0, 0 if q in ('dH', 'dT') else 15 if q == 'dC' else 34 if q.startswith('hem') or q[0] == 's' and len(q) == 2 else 62]
    for q in K[5]:
        if q not in ('dH', 'dT', 'dC', 'hemM', 'hemF', 'sC', 'sH', 'sT', 'hemB'): K[5][q] = K[5][q] - [0, 10]
    # la pierna que pasa por detrás de la otra: su lugar a medio paso
    PASO = {3: dict(dC=(300, 690), dH=(215, 720), dT=(255, 790)), 7: dict(sC=(300, 720), sH=(215, 735), sT=(255, 805))}
    ms, de = [], []
    for f in range(N):
        u = f * 8 / N; i = int(u); s = u - i
        p0, p1, p2, p3 = (K[(i + j) % 8] for j in (-1, 0, 1, 2))
        x = {q: 0.5 * (2 * p1[q] + (p2[q] - p0[q]) * s + (2 * p0[q] - 5 * p1[q] + 4 * p2[q] - p3[q]) * s * s + (3 * p1[q] - p0[q] - 3 * p2[q] + p3[q]) * s ** 3) for q in p1}
        for q, z in PASO.get(i + 1, {}).items():
            z = np.array(z, float); x[q] = p1[q] + (z - p1[q]) * s * 2 * 0.3 if s < 0.5 else p2[q] + (z - p2[q]) * (1 - s) * 2 * 0.3
        ms.append(x); de.append(f'corre-{(i + (s >= 0.5)) % 8 + 1}')
    resorte(ms, dict(tip=0.9, trenza=0.3, w1=0.8, w2=0.8, w3=0.8, wf=0.6, hemB=0.45, coatB=0.3), hz=3.6, tope=30, ciclico=True)
    guarda('corre', [dobla(k, x, 615 + 2 * m, 856 + 2 * m, m, m) for k, x in zip(de, ms)])
    return {'w': 615 + 2 * m, 'h': 856 + 2 * m, 'cx': 376 + m, 'piso': 830 + m, 'n': N}

def cae(mx=90, piso=860, w=1420, h=910):
    """de la zancada al suelo en un solo lienzo: 22 cuadros desde el segundo 37.15; toca el piso en el 10"""
    lleva = lambda k, dx, dy=0: {q: p + [dx, dy] for q, p in P[k].items()}
    suelo = -778 + 17
    K = [(0, 'corre-1', lleva('corre-1', -376 + 192.5, -830)), (2, 'cae-1', lleva('cae-1', -12, -778)), (5, 'cae-2', lleva('cae-2', 38, -790)),
         (8, 'cae-3', lleva('cae-3', 205, -790)), (10.3, 'cae-4', lleva('cae-4', 293, suelo))]
    T = np.array([k[0] for k in K])
    nombres = {q for k in K for q in k[2]}
    ms, de = [], []
    for f in range(22):
        x = {}
        for q in nombres:
            I = [i for i, k in enumerate(K) if q in k[2]]
            if len(I) == len(K): x[q] = PchipInterpolator(T, [k[2][q] for k in K])(min(f, T[-1]))
            else:   # no está en todas: va pegada a la mano
                rel = [K[i][2][q] - K[i][2]['hand'] for i in I]
                hand = PchipInterpolator(T, [k[2]['hand'] for k in K])(min(f, T[-1]))
                x[q] = hand + np.array([np.interp(f, T[I], [r[c] for r in rel]) for c in (0, 1)])
        r = (f - 10.3) / FPS
        if r > 0:   # se barre y rebota: la cabeza y la cadera, no lo que toca el piso
            dx = 75 * (1 - np.exp(-9 * r)); b = np.exp(-6 * r) * abs(np.sin(2 * np.pi * 2.9 * r))
            for q in x:
                x[q] = x[q] + [dx, -34 * b if q in CABEZA or q in ('wf', 'neck') else -24 * b if q in ('seat', 'hemB', 'coatB', 'dC') else 0]
        k = max(i for i, c in enumerate([0, 2, 4, 7, 10]) if f >= c)
        ms.append(x); de.append(K[k][1])
    resorte(ms, dict(tip=0.75, trenza=0.25, w1=0.7, w2=0.7, w3=0.7, wf=0.5, hemB=0.15, dH=0.35, dT=0.55), hz=3.4, tope=55)
    guarda('cae', [dobla(k, x, w, h, mx, piso) for k, x in zip(de, ms)])
    c = next(i for i, k in enumerate(de) if k == 'cae-2')
    suelta = (ms[c - 1]['bR'] + ms[c - 1]['bL'] + 2 * ms[c - 1]['bB']) / 4
    return {'w': w, 'h': h, 'cx': mx, 'piso': piso, 'n': 22, 'suelta': [c, *np.round(suelta).astype(int).tolist()]}

def sienta(m=60):
    """cada marca persigue a la pose que toca con su propio resorte: la mano llega antes que la cabeza y la trenza al final"""
    K = [(37.85, 1), (37.98, 2), (38.2, 3), (38.42, 4), (38.64, 5), (38.96, 6), (39.2, 7), (39.46, 8), (39.74, 9)]
    CORTE = {2: dict(crown=(0, 70), nuca=(0, 34), frente=(0, 34), neck=(0, 20)), 4: dict(crown=(-26, -14), nuca=(-20, 12), eyeL=(-20, -16), eyeR=(-20, -18), chin=(-14, -14), ear=(-18, -4))}
    EMPUJE = {1: dict(crown=(6, 26), frente=(10, 30), nuca=(0, 10)), 3: dict(crown=(-34, -26), frente=(-10, -60), nuca=(-16, 16), elR=(0, -30))}   # hacia dónde sigue la pose mientras dura
    hz = lambda q: 1.9 if q == 'tip' else 4.6 if q[:2] in ('ha', 'wr') else 4 if q[:2] == 'el' else 3.1
    am = lambda q: 0.3 if q == 'tip' else 0.62
    x, v, de, ms, sale = {}, {}, None, [], []
    N = 69
    for f in range(N):
        t = 37.85 + f / FPS
        i = max(j for j, k in enumerate(K) if t >= k[0] - 1e-6)
        num = K[i][1]; meta = {q: p.copy() for q, p in P[f'sienta-{num}'].items()}
        u = (t - K[i][0]) / ((K[i + 1][0] if i + 1 < len(K) else 40.15) - K[i][0])
        for q, e in EMPUJE.get(num, {}).items(): 
            if q in meta: meta[q] += np.array(e, float) * u
        nueva = i != (sale[-1] if sale else None)
        if nueva and num in CORTE:
            for q in meta:
                if q in CABEZA or q == 'frente' or q not in x: x[q] = meta[q] + CORTE[num].get(q, (0, 0)); v[q] = np.zeros(2)
            de = num
        for q in meta:
            if q not in x: x[q] = meta[q].copy(); v[q] = np.zeros(2)
            w = 2 * np.pi * hz(q)
            for _ in range(4):
                v[q] = v[q] + (w * w * (meta[q] - x[q]) - 2 * am(q) * w * v[q]) / FPS / 4; x[q] = x[q] + v[q] / FPS / 4
        for q in [q for q in x if q not in meta]: del x[q], v[q]
        if de is None: de = num
        if de != num:   # cambia de dibujo cuando ya va a la mitad del camino
            a, b = P[f'sienta-{de}'], P[f'sienta-{num}']
            L = [q for q in a if q in b and q != 'tip' and np.hypot(*(a[q] - b[q])) > 25]
            if not L or np.mean([np.dot(x[q] - a[q], b[q] - a[q]) / np.sum((b[q] - a[q]) ** 2) for q in L]) > 0.3: de = num
        ms.append({q: p.copy() for q, p in x.items()}); sale.append(i)
        ms[-1]['_'] = de
    guarda('sienta', [dobla(f"sienta-{x.pop('_')}", x, 628 + 2 * m, 748 + 2 * m, m, m) for x in ms])
    return {'w': 628 + 2 * m, 'h': 748 + 2 * m, 'cx': 616 + m, 'piso': 722 + m, 'n': N}

if __name__ == '__main__':
    J = f'{RAIZ}/src/lib/fluidoMarchanta.json'
    d = json.load(open(J)) if os.path.exists(J) else {}
    for q in sys.argv[1:] or ['corre', 'cae', 'sienta']: d[q] = globals()[q]()
    json.dump(d, open(J, 'w'), indent=1); print(d)
