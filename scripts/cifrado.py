#!/usr/bin/env python3
"""Arma videos/cifrado.json (estilo cosmos: la grieta que una IA encontró en la matemática contra computadoras cuánticas).

Orden: scripts/cifrado.py, luego scripts/cifrado-audio.py. Todo va amarrado a la voz con `videos/cifrado.words.json`.
El escudo usa una sola línea de tiempo T: s8–s9 van de T=-FIN a T=0 y el inicio arranca en T=0, así el final enlaza con el principio.
Colores: dorado = el secreto, azul = la protección, violeta = la IA y su atajo, rojo = intento fallido.
"""
import json
from pathlib import Path

V = Path(__file__).resolve().parent.parent / 'videos'
WORDS = json.load(open(V / 'cifrado.words.json'))
TOTAL = round((WORDS[-1][2] + 0.9) * 30) / 30

# "/" = cambio de pantalla en los subtítulos
TEXTO = dict(
    s1='¿Tus mensajes privados / seguirán siendo privados / en diez años?',
    s2='Una inteligencia artificial / encontró una grieta / en la matemática / que iba a protegerlos.',
    s3='Parte de internet se cuida así: / multiplicar dos números primos enormes / es fácil; / adivinar cuáles eran, / casi imposible.',
    s4='Pero una computadora cuántica gigante / podría lograrlo / en menos de una semana.',
    s5='Por eso ya existe un reemplazo: / esconder el secreto / en una red de puntos / con cientos de dimensiones.',
    s6='Ahí, Claude, / la IA de Anthropic, / halló un atajo cuántico.',
    s7='¿El detalle? / Solo gana en redes inmensas. / Contra las que usamos hoy, / no sirve.',
    s8='La grieta es teórica, / pero no la encontró / una persona.',
    s9='¿Te tranquiliza / que una IA la viera primero… / o te preocupa?',
)
LINEAS = {k: [l.strip() for l in t.split('/')] for k, t in TEXTO.items()}
VOZ, i = {}, 0
for k, ls in LINEAS.items():
    n = sum(len(l.split()) for l in ls)
    VOZ[k] = WORDS[i:i + n]
    assert ' '.join(w[0] for w in VOZ[k]) == ' '.join(ls), k
    i += n
assert i == len(WORDS)

cuadro = lambda x: round(x * 30) / 30
ids = list(TEXTO)
INI = {k: cuadro(0 if k == 's1' else VOZ[k][0][1] - 0.1) for k in ids}
D = {k: round((INI[ids[j + 1]] if j + 1 < len(ids) else cuadro(TOTAL)) - INI[k], 4) for j, k in enumerate(ids)}


def en(palabra, k, vez=1):
    """segundo de la escena `k` en que empieza la palabra"""
    hits = [w for w in VOZ[k] if w[0].strip('¿?.,:;…').lower() == palabra.lower()]
    return round(hits[vez - 1][1] - INI[k], 3)


def sim(nombre, t0, cam, **kw):
    return dict(type='cosmos', sim=nombre, t0=round(t0, 4), cam=cam, **kw)


def scene(id, bg, keys=(), **kw):
    words = [dict(word=w, start=round(a - INI[id], 3), end=round(b - INI[id], 3)) for w, a, b in VOZ[id]]
    return dict(id=id, duration=D[id], narration=' '.join(LINEAS[id]), captionLines=LINEAS[id], captionWords=words,
                captionKeywords=list(keys), transition='cut', bg=bg, **kw)


d = D
# ------------------------------------------------ el escudo (s1, s2, s8, s9)
FIN = d['s8'] + d['s9']
E2 = d['s1']
CRACK = E2 + en('grieta', 's2')
T8, T9 = -FIN, -d['s9']
ABRE = T9 + en('preocupa', 's9')
ESCUDO = [
    dict(t=T8, az=-16, el=24, dist=7.6, target=[-1.3, 1.9, 2.6], roll=-10),
    dict(t=T8 + en('pero', 's8') + 0.1, az=10, el=2, dist=8.6, target=[0.5, 0.2, 2.6], roll=8),
    dict(t=T8 + en('persona', 's8'), az=-12, el=5, dist=20, target=[-1.1, 2.6, 1.0]),
    dict(t=T9 - 0.1, az=-14, el=6, dist=21, target=[-1.1, 2.5, 1.0]),
    dict(t=T9 + 1.5, az=-24, el=8, dist=20, target=[-1.1, 2.2, 0.5]),
    dict(t=T9 + en('primero', 's9') + 0.5, az=-30, el=7, dist=18.5, target=[-1.0, 2.4, 0.5]),
    dict(t=ABRE, az=-12, el=8, dist=17, target=[-0.2, 0.4, 0]),
    dict(t=0, az=14, el=9, dist=12.5),
    dict(t=1.5, az=6, el=7, dist=18.5),
    dict(t=2.9, az=-10, el=27, dist=16.8),
    dict(t=E2 + 0.1, az=-30, el=17, dist=20.5, target=[0, 0.2, 0]),
    dict(t=CRACK - 0.1, az=-15, el=8, dist=21, target=[-1.0, 2.0, 0.8]),
    dict(t=CRACK + 1.3, az=2, el=4, dist=16, target=[0, 1.1, 1]),
    dict(t=E2 + d['s2'], az=10, el=2, dist=6.3, target=[-0.1, 0.1, 4.4]),
]


def escudo(t0, **kw):
    return sim('shield', t0, ESCUDO, **kw)


# ------------------------------------------------ primos (s3, s4)
F = E3 = d['s3']
EV_P = {'from': E2 + d['s2'], **dict(form=-0.15, multiply=en('multiplicar', 's3') + 0.1, easy=en('fácil', 's3'), mix=en('adivinar', 's3') - 0.15, try1=en('adivinar', 's3') + 0.12,
            try2=en('casi', 's3') - 0.1, dive=E3 + en('semana', 's4') - 0.1, wave=E3 + en('computadora', 's4') + 0.1, solve=E3 + en('podría', 's4') + 0.05)}
PRIMOS = [
    dict(t=0, az=10, el=2, dist=6.3, target=[-0.1, 0.1, 4.4]),  # misma cámara con que termina el escudo
    dict(t=1.05, az=-30, el=13, dist=14, target=[-1.2, -1.6, 0], roll=-4),
    dict(t=en('multiplicar', 's3'), az=-14, el=6, dist=17.5, target=[-0.2, -0.4, 0]),
    dict(t=en('fácil', 's3') + 0.1, az=8, el=2, dist=19.5, target=[-0.15, 0, 0]),
    dict(t=en('casi', 's3'), az=0, el=0, dist=20),
    dict(t=en('imposible', 's3') + 0.35, az=-6, el=4, dist=14.5, target=[1, 4.2, 0]),
    dict(t=E3 + 0.08, az=-9, el=5, dist=13.8, target=[1, 4.2, 0]),
    dict(t=E3 + en('gigante', 's4'), az=-24, el=-30, dist=19, roll=4),
    dict(t=E3 + en('lograrlo', 's4') + 0.5, az=-5, el=-3, dist=19),
    dict(t=E3 + en('semana', 's4'), az=5, el=2, dist=18),
    dict(t=E3 + d['s4'], az=0, el=0, dist=4.2, target=[0.5, 1.0, 0]),
]

# ------------------------------------------------ red infinita (s5, s6)
E5 = d['s5']
G = [0.86, -1.34, -13]  # el secreto: red(2, 1, -13) de src/cosmos/cifrado.ts
MENTE = [-3.6, -2.2, 1]
PATH, FOUND = E5 + en('halló', 's6'), E5 + en('cuántico', 's6') + 0.15
RED = [
    dict(t=0, az=0, el=0, dist=16.8, target=[0, 0, 0]),  # mismo encuadre con que termina la cuadrícula de s4
    dict(t=en('reemplazo', 's5'), az=-34, el=18, dist=15, target=[0, 0, -4], roll=-5),
    dict(t=en('secreto', 's5') + 0.2, az=-20, el=10, dist=10.5, target=[G[0], G[1] + 0.6, G[2]], roll=3),
    dict(t=en('puntos', 's5') + 0.3, az=-6, el=8, dist=9, target=[G[0], G[1], G[2]]),
    dict(t=E5, az=34, el=16, dist=13.5, target=[G[0] - 0.5, G[1], G[2] + 1], roll=9),
    dict(t=E5 + en('Claude', 's6') + 0.05, az=18, el=10, dist=8.5, target=[MENTE[0], MENTE[1] + 0.2, MENTE[2]], roll=2),
    dict(t=PATH, az=10, el=12, dist=9, target=[MENTE[0] + 0.6, MENTE[1] + 0.3, MENTE[2] - 1.5]),
    dict(t=FOUND + 0.1, az=-16, el=14, dist=9, target=[G[0] - 0.3, G[1] + 0.2, G[2] + 1]),
    dict(t=E5 + d['s6'], az=-26, el=18, dist=12, target=[G[0], G[1], G[2] + 1]),
]
EV_R = dict(layers=en('reemplazo', 's5') - 0.85, secret=en('secreto', 's5') - 0.2, hide=en('puntos', 's5') - 0.1, dims=en('cientos', 's5') - 0.1,
            mind=E5 + en('Ahí', 's6'), path=PATH, found=FOUND)

# ------------------------------------------------ inmensa contra la de hoy (s7)
C = [0, -1, 70]
s7 = d['s7']
HOY = en('contra', 's7')
BLOQUES = [
    dict(t=0, az=-40, el=24, dist=66, target=[0, 0, 0], roll=-6),
    dict(t=en('solo', 's7'), az=-24, el=18, dist=108),
    dict(t=en('inmensas', 's7') + 0.45, az=-10, el=15, dist=118, target=[6, 0, 4]),
    dict(t=HOY + 0.3, az=-42, el=16, dist=42, target=[0, -0.8, 62]),
    dict(t=HOY + 0.75, az=-80, el=14, dist=17, target=[C[0], C[1] - 0.4, C[2]]),
    dict(t=en('no', 's7') + 0.1, az=-98, el=12, dist=13, target=[C[0], C[1] - 0.4, C[2]]),
    dict(t=s7, az=-116, el=12, dist=12, target=[C[0], C[1] - 0.6, C[2]]),
]
EV_B = dict(beam=en('solo', 's7') + 0.1, win=en('inmensas', 's7') + 0.1, hit=en('usamos', 's7') + 0.1, stop=en('no', 's7') + 0.15)

scenes = [
    scene('s1', escudo(0, open=[[0, 1], [0.35, 0.72], [1.5, 0]], ev=dict(years=en('diez', 's1') - 0.1)), ['privados', 'años'], captionSize=80),
    scene('s2', escudo(E2, open=[[0, 0]], ev=dict(years=en('diez', 's1') - 0.1, mind=E2 - 0.1, reach=CRACK - 0.45, crack=CRACK, mindOff=CRACK + 0.6, dim=E2 + d['s2'] - 0.75)), ['grieta']),
    scene('s3', sim('primes', 0, PRIMOS, ev=EV_P, labels=[
        dict(anchor='a', text='Un primo: 29', x=540, y=1270, at=0.95, snap=True, until=en('multiplicar', 's3') + 0.05),
        dict(anchor='b', text='Otro primo: 43', x=430, y=700, at=1.3, snap=True, until=en('dos', 's3')),
        dict(anchor='grid', text='29 × 43 = 1247', x=390, y=530, line=False, at=en('primos', 's3') + 0.3, until=en('adivinar', 's3') - 0.1),
        dict(anchor='extra', text='Así sobran puntos', x=300, y=540, snap=True, at=EV_P['try1'] + 0.05, until=EV_P['try1'] + 0.95),
        dict(anchor='gap', text='Así falta uno', x=600, y=540, gap=36, snap=True, at=EV_P['try2'] + 0.05),
    ]), ['fácil', 'imposible']),
    scene('s4', sim('primes', E3, PRIMOS, ev=EV_P, labels=[
        dict(anchor='gap', text='Así falta uno', x=600, y=540, gap=36, snap=True, at=-1, until=0.05),
        dict(anchor='grid', text='29 × 43', x=455, y=530, line=False, snap=True, at=en('lograrlo', 's4') + 0.2, until=en('semana', 's4') - 0.08),
        dict(anchor='wave', text='Menos de un millón de cúbits', sub='Cálculo de 2025. Aún no existe una así', x=90, y=1440, shade=True, at=en('computadora', 's4') + 0.25, until=en('lograrlo', 's4') + 0.15),
    ]), ['cuántica', 'semana']),
    scene('s5', sim('lattice', 0, RED, ev=EV_R, labels=[
        dict(anchor='point', text='Aquí solo se ven 3 dimensiones', x=90, y=1400, shade=True, line=False, at=en('con', 's5') - 0.1),
    ]), ['secreto', 'dimensiones']),
    scene('s6', sim('lattice', E5, RED, ev=EV_R, labels=[
        dict(anchor='mind', text='Noviembre de 2026', x=90, y=1420, shade=True, at=en('la', 's6'), until=en('halló', 's6') - 0.05),
    ]), ['Claude', 'atajo']),
    scene('s7', sim('blocks', 0, BLOQUES, ev=EV_B, labels=[
        dict(anchor='small', text='Atacarla: más de 2¹⁰⁰⁰ operaciones', x=90, y=1440, shade=True, at=HOY + 0.45),
    ]), ['inmensas', 'no', 'sirve']),
    scene('s8', escudo(T8, open=[[T8, 0]], gain=[[T8, 0.05], [T9 - 0.5, 0.1], [T9 + 0.4, 1]],
                       ev=dict(crack=T8 - 3, mind=T8 + en('una', 's8') - 0.15, reach=T8 + en('una', 's8') + 0.1, mindOff=T9 + en('primero', 's9') + 0.1, alone=1, back=T9)), ['teórica', 'persona']),
    scene('s9', escudo(T9, open=[[T9, 0], [ABRE, 0], [ABRE + 0.5, 0.35], [0, 1]], gain=[[T8, 0.05], [T9 - 0.5, 0.1], [T9 + 0.4, 1]],
                       ev=dict(crack=T8 - 3, mind=T8 + en('una', 's8') - 0.15, reach=T8 + en('una', 's8') + 0.1, mindOff=T9 + en('primero', 's9') + 0.1, alone=1, back=T9)), ['tranquiliza', 'preocupa']),
]

# ------------------------------------------------ portadas
AMARILLO = '#FFD65C'


def portada(lines, y=300, tope=160, **bg):
    return dict(style='clean', lines=lines, at=1.0, y=y, max=tope, scene=dict(id='portada', duration=3, bg=dict(type='cosmos', poster=True, t0=0, **bg)))


PORTADAS = dict(
    chats=portada([[['¿Leerán', None]], [['tus chats?', AMARILLO]]], sim='shield', centerY=1178, open=[[0, 0.34]], ev=dict(crack=-9),
                  cam=[dict(t=0, az=-4, el=3, dist=13.3, target=[-0.2, 0.12, 0])]),
    ia=portada([[['Una IA halló', None]], [['esta grieta', AMARILLO]]], sim='shield', centerY=1150, open=[[0, 0]], ev=dict(crack=-9, mind=-9, reach=-9),
               cam=[dict(t=0, az=-30, el=7, dist=20.5, target=[-2.1, 3.0, 2])]),
    red=portada([[['Aquí está', None]], [['tu mensaje', AMARILLO]]], sim='lattice', centerY=1130, ev=dict(secret=-9, hide=99),
                cam=[dict(t=0, az=24, el=26, dist=6, target=G)]),
)
video = dict(title='¿Tus mensajes privados seguirán siendo privados en 10 años?', fps=30, grain=0, sfx=False, voiceover='audio/cifrado.mp3',
             music='audio/cifrado-musica.mp3', musicVolume=1, captions=dict(mode='clean', y=345, size=72, shadow=560, snug=True), covers=PORTADAS, scenes=scenes)
(V / 'cifrado.json').write_text(json.dumps(video, ensure_ascii=False, indent=1) + '\n')

A = INI
momentos = dict(fin=cuadro(TOTAL), grieta=CRACK, primos=A['s3'], facil=A['s3'] + EV_P['easy'], adivina=A['s3'] + EV_P['mix'], cuantica=A['s3'] + EV_P['wave'],
                resuelve=A['s3'] + EV_P['solve'], red=A['s5'], dimensiones=A['s5'] + EV_R['dims'], claude=A['s6'], atajo=A['s5'] + FOUND, detalle=A['s7'],
                inmensa=A['s7'] + EV_B['win'], hoy=A['s7'] + HOY, choca=A['s7'] + EV_B['stop'], sola=A['s8'], final=A['s9'], abre=A['s9'] + en('preocupa', 's9'))
(V / 'cifrado.timing.json').write_text(json.dumps({k: round(v, 3) for k, v in momentos.items()}, indent=1) + '\n')
print({k: round(v, 2) for k, v in D.items()}, {k: round(v, 2) for k, v in INI.items()}, momentos['fin'])
