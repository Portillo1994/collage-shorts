"""Intermedios de «Los refranes»: caminata (anda), quemada (quema-a, quema-b), jalón de la cobija (quijote) y red (pesca).

Mismo método que scripts/intermedios.py, hecho general: cada marca persigue con su propio resorte a la pose que toca.
Sólo se guarda un dibujo cuando algo se movió; `cuadros` dice qué dibujo va en cada 1/30 s desde `t0`.

  python3 scripts/intermedios_refranes.py [anda] [quema-a] [quema-b] [quijote] [pesca]   → public/assets/elenco-historia/*/fluido/ y src/lib/fluidoRefranes.json
"""
import glob, json, os, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image
from intermedios import FPS, RAIZ, deforma

E = f'{RAIZ}/public/assets/elenco-historia/'
def marcas(nombres, txt, ox=0, oy=0, k=1.0):
    v = [None if p == '-' else (np.array([float(c) for c in p.split(',')]) - [ox, oy]) / k for p in txt.split()]
    n = nombres.split(); assert len(n) == len(v), (len(n), len(v), txt[:60])
    return {a: b for a, b in zip(n, v) if b is not None}

# ------------------------------------------------ caminata: la cabeza y la canasta casi no cambian de forma, sólo de lugar
CAB1 = dict(crown=(265,68), eyeL=(258,200), eyeR=(326,185), chin=(290,290), ear=(185,245), nuca=(100,245))
CAN1 = dict(bR=(465,480), bB=(345,617), bL=(245,485), hand=(300,570), hand2=(460,550))
DCAB = [(0,0),(0,18),(3,8),(2,-24),(0,-44),(0,-10),(3,-8),(3,21),(3,-2),(2,-29),(2,-49),(2,-14)]
DCAN = [(0,0),(-12,31),(-20,3),(-35,-23),(-31,-47),(-25,-12),(-20,-4),(-13,23),(-22,-4),(-15,-30),(-24,-52),(-25,-15)]
NA = 'shoulder elbow coatB coatF tip hemB hemM hemF muslo aA hA tA aB hB tB'
ANDA = ['175,350 160,490 135,595 228,610 240,480 42,795 230,875 350,835 300,690 330,930 335,970 435,900 80,895 35,905 135,970',
 '170,370 130,490 125,622 225,640 220,495 65,810 225,885 353,855 323,690 290,925 253,965 375,965 93,880 62,880 120,965',
 '165,355 125,480 110,602 210,620 210,480 78,775 220,855 310,835 325,700 230,925 190,965 320,965 110,860 73,850 125,940',
 '155,320 120,440 113,570 210,592 200,445 115,795 235,820 350,790 370,700 177,925 145,965 270,965 215,820 180,790 245,890',
 '160,300 120,420 128,550 220,570 205,425 105,795 165,810 382,685 340,640 155,925 118,965 235,965 355,830 345,885 450,830',
 '170,340 133,460 138,595 230,610 220,465 103,830 215,867 405,790 340,680 125,925 80,965 200,965 380,900 385,950 480,860',
 '170,340 133,470 133,597 230,612 215,465 60,797 235,878 378,828 338,690 85,900 40,895 130,970 360,915 350,975 450,890',
 '170,370 130,500 130,620 225,640 215,495 77,813 235,888 368,843 350,700 100,910 60,910 143,970 310,925 280,965 410,965',
 '165,340 133,470 125,598 225,612 210,465 88,775 235,857 335,830 342,700 115,860 78,850 140,930 240,925 205,965 335,965',
 '170,310 140,445 130,565 230,585 225,435 155,800 285,805 310,800 378,680 240,820 200,785 250,890 190,925 155,965 275,965',
 '165,295 135,420 130,548 225,567 220,420 118,800 170,815 398,705 340,640 365,830 360,885 460,825 135,925 112,965 225,965',
 '170,335 130,460 125,583 230,605 210,460 90,820 215,875 395,803 330,680 385,905 375,970 470,875 90,925 55,940 170,970']
P = {}
for i, s in enumerate(ANDA):
    P[f'anda-{i + 1}'] = {**marcas(NA, s), **{q: np.array(p, float) + DCAB[i] for q, p in CAB1.items()}, **{q: np.array(p, float) + DCAN[i] for q, p in CAN1.items()}}

# ------------------------------------------------ quemada (px de la hoja de cuadrícula: 557 por pose)
NQ = 'crown eyeL eyeR chin ear nuca neck tip shL elL handL shR elR wrR handR dedo coatL coatM coatR hemL hemR hemM'
QUEMA = {1: '265,62 255,195 322,180 280,285 180,240 95,230 250,340 212,520 140,370 115,500 128,665 290,380 315,500 - 332,660 - 100,615 220,622 340,612 102,850 328,848 220,868',
 2: '415,163 405,300 473,290 428,390 328,335 251,320 348,425 281,570 233,400 143,500 163,680 363,450 323,560 - 291,680 - 103,578 208,650 298,635 76,850 308,855 213,868',
 3: '296,70 286,208 361,200 326,295 211,245 121,235 271,345 226,520 176,370 101,500 108,665 291,375 356,435 444,430 486,420 - 76,610 206,620 296,605 81,850 316,855 213,870',
 4: '234,28 239,158 299,152 269,265 154,215 67,205 249,300 224,425 129,330 89,470 254,465 294,300 359,250 414,200 439,140 - 169,545 279,562 374,500 147,780 369,800 259,815',
 5: '340,68 320,222 388,215 355,295 245,250 158,240 300,340 255,500 180,325 110,470 270,440 320,370 315,500 380,420 440,410 - 100,540 205,592 295,580 108,850 325,848 215,868',
 6: '295,72 288,210 361,195 333,300 213,255 128,250 293,350 258,440 183,355 233,525 331,450 308,380 323,540 - 378,360 - 118,555 223,608 298,595 88,850 318,850 213,868',
 8: '294,72 274,225 349,225 314,300 194,245 112,240 254,340 209,505 164,365 104,480 101,640 289,360 339,450 404,520 454,490 - 74,585 214,595 299,580 86,850 331,855 216,875',
 9: '265,68 258,205 330,193 290,295 182,245 95,240 250,340 222,505 150,350 48,455 155,550 290,365 330,510 360,385 370,335 372,262 - 235,597 315,575 100,850 335,845 218,870',
 10: '273,70 261,212 336,210 298,298 186,245 95,235 255,345 218,507 153,350 31,455 143,550 288,365 313,515 358,410 388,365 438,322 - 228,597 303,575 80,850 333,845 213,870',
 11: '281,70 271,210 341,205 311,298 194,245 111,240 266,345 236,507 166,350 51,455 161,550 296,365 336,515 371,400 386,350 406,280 - 246,597 326,575 96,850 341,845 220,870',
 12: '234,70 234,205 309,190 269,295 159,250 71,240 244,350 - 144,360 204,510 314,430 289,370 349,470 - 209,430 - 131,565 239,590 326,570 89,850 354,850 220,870'}
for i, s in QUEMA.items():
    P[f'quema-{i}'] = {**marcas(NQ, s), **marcas('pL pR tL tR', '179,940 299,940 130,880 240,880' if i == 4 else '200,965 300,965 155,960 265,960')}

# ------------------------------------------------ la cobija (hoja de dos por fila a 0.9)
NC = 'hat alaL alaR ojo nariz oreja barba cuello homb codoL manoL codoR manoR cint hemL hemR rodA pieA rodB pieB cobL cobT sMano'
COB = {1: (0,0,'310,28 165,165 370,60 315,120 375,160 262,185 350,270 308,280 265,330 165,405 245,487 385,310 485,145 330,500 240,610 365,605 270,690 230,785 318,690 340,785 397,745 650,602 -'),
 2: (956,0,'1310,45 1205,110 1432,130 1350,160 1380,225 1270,190 1317,318 1280,275 1222,330 1205,440 1205,570 - 1318,565 1280,500 1195,610 1308,608 1217,700 1190,785 1270,700 1290,785 1353,745 1606,600 -'),
 3: (0,832,'405,1000 310,1030 522,1115 440,1110 445,1190 352,1125 370,1255 325,1190 270,1185 300,1300 375,1435 370,1290 415,1415 245,1335 160,1420 283,1430 205,1530 200,1620 260,1530 290,1615 345,1580 650,1428 -'),
 4: (956,832,'1130,945 1065,1090 1215,925 1190,995 1265,1025 1160,1080 1275,1140 1225,1140 1205,1185 1270,1270 1368,1375 1330,1250 1410,1350 1260,1310 1237,1460 1352,1430 1235,1530 1180,1620 1280,1540 1260,1615 1312,1580 - -'),
 5: (0,0,'185,105 112,235 290,100 250,170 315,210 205,245 300,318 245,320 215,360 280,430 368,535 340,420 405,520 250,495 243,632 355,600 285,670 220,785 340,660 310,780 363,748 - 705,630'),
 6: (956,0,'1040,165 985,310 1145,145 1115,215 1188,240 1085,295 1200,345 1150,345 1135,390 1215,435 1332,500 1270,420 1360,480 1205,510 1220,650 1322,600 1285,680 1215,785 1340,665 1305,780 1370,748 - 1640,615'),
 7: (0,832,'425,1088 322,1140 545,1185 470,1190 485,1260 380,1215 415,1340 365,1275 315,1270 345,1340 388,1448 380,1330 430,1425 230,1360 145,1375 288,1420 290,1490 265,1620 235,1465 125,1500 350,1580 - 678,1452'),
 8: (956,832,'1540,1030 1425,1165 1620,1055 1580,1240 1595,1310 1492,1270 1535,1385 1460,1340 1395,1340 1460,1430 1580,1410 1640,1320 1710,1265 1290,1420 1190,1390 1270,1495 1225,1550 1095,1615 1165,1490 1055,1475 1275,1580 - 1650,1475')}
CAMA = {1: 395, 2: 396, 3: 345, 4: 356, 5: 362, 6: 411, 7: 350, 8: 317, 9: 218, 10: 224, 11: 220, 12: 159, 13: 222, 14: 222, 15: 222, 16: 222}   # dónde empieza el petate en cada dibujo
for i, (x, y, s) in COB.items(): P[f'{i}'] = marcas(NC, s, x, y, .9)
NB = 'hat alaL alaR pie1 tal1 rod1 cadera brazo manoQ cabQ lomo manoS'
P['9'] = {**marcas(NB, '365,515 292,620 452,550 130,480 200,515 155,600 250,690 475,700 675,780 640,720 650,597 765,755', k=.9), **marcas('pie2 tal2 rod2', '230,440 295,480 230,590', k=.9)}
P['10'] = marcas(NB, '1355,590 1272,660 1450,640 1120,795 1155,725 1210,738 1245,740 1470,720 1645,785 1605,720 1600,597 1740,755', 956, 0, .9)
P['11'] = {**marcas(NB, '395,1420 315,1500 505,1475 165,1625 200,1555 255,1565 290,1570 510,1545 690,1605 645,1540 600,1365 775,1580', 0, 832, .9), **marcas('jala', '630,1380', 0, 832, .9)}
P['12'] = marcas('lomo jala', '1400,1402 1530,1440', 956, 832, .9)
for i in (13, 14, 15, 16): P[f'{i}'] = marcas('zhat zala zojo zbig zbar p1 p2 lomo', '880,390 705,380 745,460 625,480 690,580 185,590 165,740 560,537', k=.9)
for i in range(1, 17):
    P[f'{i}'].update(marcas('sH sPelo almo camR camM cam2 cam3', '820,600 890,590 880,690 915,770 650,790 480,795 790,795', k=.9)); P[f'{i}']['camL'] = np.array([CAMA[i], 772]) / .9

# ------------------------------------------------ la red (hoja de dos por fila a 0.9)
NP = 'copa alaL alaR ojo big oreja mento homb codo manoN manoF palo redL redR redT redB panzaL panzaR panL panR pieL pieR talR'
RED = {3: (0,741,'645,890 470,975 815,1010 600,1025 600,1080 715,1040 665,1115 800,1080 900,1160 725,1210 550,1265 415,1310 208,1350 405,1300 305,1290 310,1450 655,1250 925,1190 695,1340 820,1345 620,1440 765,1440 870,1430'),
 4: (953,741,'1540,912 1350,960 1690,1100 1480,1030 1440,1075 1575,1080 1480,1155 1650,1160 1640,1220 1510,1245 1350,1205 1235,1170 975,1190 1225,1190 1100,1110 1095,1385 1420,1290 1708,1240 1430,1350 1600,1355 1365,1440 1545,1440 1660,1430'),
 5: (0,0,'585,78 388,130 728,260 520,205 490,260 625,245 545,310 680,300 670,400 540,465 420,405 350,370 85,345 350,345 215,275 195,530 450,480 720,480 485,590 685,600 490,690 610,700 670,690'),
 6: (953,0,'1500,72 1300,145 1672,265 1425,220 1410,290 1545,255 1470,335 1630,300 1630,400 1470,430 1395,370 1350,325 1087,290 1355,290 1225,205 1215,480 1405,490 1692,470 1450,595 1640,600 1450,690 1560,700 1615,690'),
 8: (953,741,'1530,815 1330,875 1693,1005 1455,960 1440,1025 1575,1000 1490,1075 1640,1040 1630,1150 1470,1175 1400,1115 1355,1060 1090,1030 1355,1030 1225,945 1215,1225 1405,1240 1692,1215 1448,1335 1645,1345 1450,1435 1560,1440 1615,1430')}
for i, (x, y, s) in RED.items(): P[f'pesca-{i}'] = marcas(NP, s, x, y, .9)
P['pesca-1'] = marcas('copa alaL alaR ojo big oreja mento homb codo manoN manoF palo0 rL rR rB panzaL panzaR panL panR pieL pieR talR',
 '595,105 412,180 735,290 530,230 515,300 635,270 580,345 690,350 700,430 650,560 465,385 385,525 648,110 805,70 765,250 455,500 700,480 490,610 675,615 500,695 610,700 660,680', k=.9)

# ------------------------------------------------ motor
CABM = (('crown', 'eyeL', 'eyeR', 'chin', 'ear', 'nuca'), {'eyeL': 36, 'eyeR': 36})
def prepara(org, meta, grupos, tope, base):
    """piezas que no se doblan (`grupos`) y cuánto puede alejarse cada marca de su dibujo sin romperlo (`tope`, medido desde `base`)"""
    org, meta = dict(org), dict(meta)
    d0 = meta[base] - org[base] if base in org and base in meta else np.zeros(2)
    for q, r in tope.items():
        if q in org and q in meta: d = meta[q] - org[q] - d0; meta[q] = org[q] + d0 + d * min(1, r / max(np.hypot(*d), 1e-6))
    for nombres, anillo in grupos:
        L = [q for q in nombres if q in org and q in meta]
        if not L: continue
        a, b = np.array([org[q] for q in L]), np.array([meta[q] for q in L]); ca, cb = a.mean(0), b.mean(0); u, v = a - ca, b - cb
        g = np.arctan2((u[:, 0] * v[:, 1] - u[:, 1] * v[:, 0]).sum(), (u * v).sum()) if len(L) > 1 else 0
        R = np.array([[np.cos(g), np.sin(g)], [-np.sin(g), np.cos(g)]])
        for q, r in anillo.items():
            if q in L:
                for i in range(8): org[f'{q}°{i}'] = org[q] + r * np.array([np.cos(i * np.pi / 4), np.sin(i * np.pi / 4)]); L.append(f'{q}°{i}')
        for q in L: meta[q] = (org[q] - ca) @ R + cb
    return org, meta

def actua(pre, t0, t1, K, hz, am, nace={}, ya=(), empuje={}, **_):
    """K = [(segundo, pose)]. `nace`: de dónde llegan las marcas que no estaban en la pose anterior; `ya`: poses que entran de golpe"""
    x, v, de, sal, ant = {}, {}, None, [], None
    for f in range(round((t1 - t0) * FPS)):
        t = t0 + f / FPS; i = max(j for j, k in enumerate(K) if t >= k[0] - 1e-6); num = K[i][1]
        meta = {q: p.copy() for q, p in P[f'{pre}{num}'].items()}
        fin = K[i + 1][0] if i + 1 < len(K) else t1; u = (t - K[i][0]) / (fin - K[i][0])
        for q, e in empuje.get(num, {}).items(): meta[q] = meta[q] + np.array(e, float) * (3 * u * u - 2 * u ** 3)
        if i != ant and num in ya and ant is not None:
            for q in meta: x[q] = meta[q] + nace.get(num, {}).get(q, (0, 0)); v[q] = np.zeros(2)
            de = num
        ant = i
        for q in meta:
            if q not in x: x[q] = meta[q] + nace.get(num, {}).get(q, (0, 0)); v[q] = np.zeros(2)
            w = 2 * np.pi * hz(q)
            for _ in range(4): v[q] = v[q] + (w * w * (meta[q] - x[q]) - 2 * am(q) * w * v[q]) / FPS / 4; x[q] = x[q] + v[q] / FPS / 4
        for q in [q for q in x if q not in meta]: del x[q], v[q]
        de = num if de is None else de
        if de != num:
            a, b = P[f'{pre}{de}'], P[f'{pre}{num}']; L = [q for q in a if q in b and np.hypot(*(a[q] - b[q])) > 22]
            if not L or np.mean([np.dot(x[q] - a[q], b[q] - a[q]) / np.sum((b[q] - a[q]) ** 2) for q in L]) > 0.27: de = num
        sal.append((de, {q: p.copy() for q, p in x.items()}))
    return sal

def ciclo(N):
    """12 poses de un ciclo cerrado → N; la pierna que pasa por enfrente cambia de dibujo sin estirarse"""
    K = [P[f'anda-{i}'] for i in range(1, 13)]; sal = []
    for f in range(N):
        u = f * 12 / N; i = int(u); s = u - i; p0, p1, p2, p3 = (K[(i + j) % 12] for j in (-1, 0, 1, 2)); x = {}
        for q in p1:
            if (i == 2 and q in ('aB', 'hB', 'tB')) or (i == 8 and q in ('aA', 'hA', 'tA')) or (i in (2, 3, 8, 9) and q in ('hemB', 'hemM', 'hemF')):
                z = 0.45 * s if s < 0.5 else 1 - 0.45 * (1 - s); x[q] = p1[q] + (p2[q] - p1[q]) * z
            elif (i == 3 and q in ('aB', 'hB', 'tB')) or (i == 9 and q in ('aA', 'hA', 'tA')): x[q] = p1[q] + (p2[q] - p1[q]) * (0.12 * s if s < 0.5 else 1 - 0.5 * (1 - s))
            else: x[q] = 0.5 * (2 * p1[q] + (p2[q] - p0[q]) * s + (2 * p0[q] - 5 * p1[q] + 4 * p2[q] - p3[q]) * s * s + (3 * p1[q] - p0[q] - 3 * p2[q] + p3[q]) * s ** 3)
        sal.append(((i + (s >= 0.5)) % 12 + 1, x))
    return sal

MANOS = [(('handL',), {'handL': 30}), (('handR', 'dedo'), {'handR': 26})]
hzq = lambda q: 1.9 if q == 'tip' else 4.8 if q[:2] in ('ha', 'wr', 'de') else 4.2 if q[:2] == 'el' else 5 if q[0] in 'pt' else 3.3
RAPIDO = {'hat', 'alaL', 'alaR', 'ojo', 'nariz', 'oreja', 'barba'}
ESC = {
 'anda': dict(dir='marchanta', pre='anda-', N=36, grupos=[CABM, (('bR', 'bB', 'bL', 'hand', 'hand2'), {})], tope={}, base='shoulder', cx=221, piso=983),
 'quema-a': dict(dir='marchanta', pre='quema-', t0=22.4, t1=24.6, K=[(22.4, 9), (22.62, 10), (22.86, 9), (23.06, 11), (23.28, 9), (23.5, 8), (24.08, 12)], hz=hzq, am=lambda q: 0.32 if q == 'tip' else 0.58,
   grupos=[CABM] + MANOS, tope=dict(handL=34, handR=36, wrR=28, elL=26, elR=26, dedo=70), base='shL', cx=237, piso=985),
 'quema-b': dict(dir='marchanta', pre='quema-', t0=24.6, t1=28.0, K=[(24.6, 1), (24.72, 2), (25.14, 3), (25.42, 4), (25.7, 5), (26.05, 6), (26.68, 8), (27.13, 9), (27.36, 10), (27.58, 9), (27.78, 11)], hz=hzq, am=lambda q: 0.32 if q == 'tip' else 0.58,
   grupos=[CABM] + MANOS, tope=dict(handL=34, handR=36, wrR=28, elL=26, elR=26, dedo=70), base='shL', empuje={3: dict(handR=(14, 6), crown=(8, 4))}, cx=237, piso=985),
 'quijote': dict(dir='quijote', pre='', t0=13.75, t1=22.4, hz=lambda q: 4.4 if q[:2] in ('ma', 'co', 'ja') else 2.6 if q in RAPIDO or q[0] == 'z' else 3.4, am=lambda q: 0.5 if q in RAPIDO or q[:3] in ('pie', 'tal') else 0.66,
   K=[(13.75, 2), (14.2, 1), (15.0, 2), (15.45, 3), (16.4, 4), (16.8, 5), (17.1, 6), (17.34, 5), (17.45, 6), (17.64, 5), (17.75, 6), (17.85, 7), (18.12, 8), (18.37, 9), (18.58, 10), (19.08, 11), (19.4, 12), (19.75, 13), (21.0, 14), (21.6, 15), (21.95, 16)],
   ya=(9, 13), nace={9: dict(pie1=(-60, 90), tal1=(-45, 70), rod1=(-15, 20), pie2=(-60, 90), tal2=(-45, 70), rod2=(-15, 20), hat=(0, -46), alaL=(0, -46), alaR=(0, -46), cadera=(0, -22), lomo=(0, 24)), 13: dict(zhat=(-6, 34), zala=(-6, 34), zojo=(-6, 34), zbig=(-6, 34), zbar=(-3, 16), lomo=(0, 22))},
   empuje={14: dict(zhat=(0, 8), zala=(-4, 12), zojo=(-2, 10), zbig=(-3, 14)), 15: dict(zhat=(4, 14), zala=(-8, 24), zojo=(-3, 20), zbig=(-6, 28)), 16: dict(zhat=(4, 14), zala=(-8, 24), zojo=(-3, 20), zbig=(-6, 28))},
   grupos=[(('hat', 'alaL', 'alaR', 'ojo', 'nariz', 'oreja', 'barba'), {'ojo': 34}), (('zhat', 'zala', 'zojo', 'zbig'), {'zojo': 36}), (('sH', 'sPelo'), {'sH': 55}), (('manoL',), {'manoL': 30}), (('manoR',), {'manoR': 30}), (('sMano',), {'sMano': 30}), (('jala',), {'jala': 30})],
   tope=dict(manoL=26, manoR=26, codoL=30, codoR=30, jala=60, pie1=100, tal1=85, rod1=50), base='homb', cx=1025, piso=896),
 'pesca': dict(dir='pescador', pre='pesca-', t0=35.02, t1=36.45, K=[(35.02, 1), (35.28, 3), (35.56, 4), (35.74, 5), (35.95, 6), (36.12, 8)], hz=lambda q: 4.6 if q[:3] in ('red', 'pal', 'man') else 3.6, am=lambda q: 0.6,
   empuje={1: dict(copa=(26, 10), alaL=(26, 2), alaR=(26, 18), ojo=(24, 8), big=(22, 8), oreja=(24, 12), mento=(20, 8), rL=(26, 20), rR=(26, 24), rB=(18, 20), homb=(12, 6))},
   grupos=[(('copa', 'alaL', 'alaR', 'ojo', 'big', 'oreja', 'mento'), {'ojo': 34}), (('redL', 'redR', 'redT', 'redB', 'palo', 'manoF'), {'manoF': 26}), (('rL', 'rR', 'rB'), {}), (('manoN',), {'manoN': 26})],
   tope=dict(manoN=60, manoF=60, codo=40), base='homb', cx=622, piso=795),
}
def desde(pre, a, b, k, menos=('pie', 'cam', 'cob', 'sH', 'sP', 'alm', 'sM', 'red', 'palo')):
    """la pose b entra de golpe, pero todavía a una fracción k del camino que viene de a"""
    A, B = P[pre + a], P[pre + b]; return {q: (A[q] - B[q]) * k for q in B if q in A and not q.startswith(menos)}
_r = np.radians(26); _R = np.array([[np.cos(_r), np.sin(_r)], [-np.sin(_r), np.cos(_r)]]); _p = P['pesca-3']
ESC['pesca'].update(ya=(3, 6), nace={3: {**desde('pesca-', '1', '3', .3), **{q: (_p[q] - _p['manoF']) @ _R + _p['manoF'] - _p[q] for q in ('redL', 'redR', 'redT', 'redB', 'palo', 'manoN')}, 'manoF': np.zeros(2)},
   6: {**desde('pesca-', '5', '6', .45), **{q: np.array([-22., 26.]) for q in ('redL', 'redR', 'redT', 'redB', 'palo', 'manoF')}}})
ESC['quijote']['ya'] = (3, 8, 9, 10, 11, 12, 13)
ESC['quijote']['nace'].update({3: desde('', '2', '3', .5), 8: desde('', '7', '8', .35),
   10: dict(pie1=(0, -34), tal1=(0, -24), hat=(0, -26), alaL=(0, -26), alaR=(0, -26), cadera=(0, -8)), 11: dict(jala=(-10, 24), lomo=(0, 8)), 12: dict(jala=(14, -22), lomo=(6, -14))})
# el petate no se estira: del 1 al 8 mide lo mismo y del 9 en adelante también
DEST = {f'{i}': (366 if i < 9 else 221) / .9 for i in range(1, 17)}

M = 60
def uno(a):
    nombre, k, pose, x = a; e = ESC[nombre]; ruta = f"{E}{e['dir']}/{e['pre']}{pose}.webp"
    im = Image.open(ruta).convert('RGBA'); w, h = im.size
    org, meta = prepara(P[f"{e['pre']}{pose}"], x, e['grupos'], e['tope'], e['base'])
    deforma(np.asarray(im).astype(np.float32) / 255, org, meta, w + 2 * M, h + 2 * M, M, M).save(f"{E}{e['dir']}/fluido/{nombre}-{k}.webp", quality=82, alpha_quality=88, method=4)
    return w, h

if __name__ == '__main__':
    J = f'{RAIZ}/src/lib/fluidoRefranes.json'; d = json.load(open(J)) if os.path.exists(J) else {}
    for nombre in sys.argv[1:] or list(ESC):
        e = ESC[nombre]; os.makedirs(f"{E}{e['dir']}/fluido", exist_ok=True)
        for viejo in glob.glob(f"{E}{e['dir']}/fluido/{nombre}-[0-9]*.webp"): os.remove(viejo)
        if nombre == 'quijote':
            orig = {i: p['camL'].copy() for i, p in P.items() if i in DEST}
            for i in DEST: P[i]['camL'] = np.array([DEST[i], 772 / .9]); dx = P[i]['camL'][0] - orig[i][0]; P[i].update(cobL=P[i]['cobL'] + [dx, 0]) if 'cobL' in P[i] else None
        sal = ciclo(e['N']) if 'N' in e else actua(**e)
        if nombre == 'quijote':
            for i in DEST:
                dx = P[i]['camL'][0] - orig[i][0]; P[i]['camL'] = orig[i]
                if 'cobL' in P[i]: P[i]['cobL'] = P[i]['cobL'] - [dx, 0]
        unicos, cuadros = [], []
        for pose, x in sal:
            if unicos and 'N' not in e and unicos[-1][0] == pose and unicos[-1][1].keys() == x.keys() and max(np.hypot(*(x[q] - unicos[-1][1][q])) for q in x) < 1.1: pass
            else: unicos.append((pose, x))
            cuadros.append(len(unicos))
        with Pool(4) as p: w, h = p.map(uno, [(nombre, k + 1, *u) for k, u in enumerate(unicos)], chunksize=4)[0]
        d[nombre] = {'w': w + 2 * M, 'h': h + 2 * M, 'cx': e['cx'] + M, 'piso': e['piso'] + M, 'n': len(unicos), **({} if 'N' in e else {'t0': e['t0'], 'cuadros': cuadros, 'pose': [s[0] for s in sal]})}
        print(nombre, len(sal), '→', len(unicos))
    json.dump(d, open(J, 'w'))
