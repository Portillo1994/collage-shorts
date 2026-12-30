#!/usr/bin/env python3
"""Arma videos/vacio.json (estilo cosmos: una sola toma de partículas que termina donde empieza).

Orden: scripts/vacio.py, luego scripts/vacio-audio.py. Todo va amarrado a la voz: `videos/vacio.words.json` trae el segundo de cada palabra y `en('caer')` lo busca.
La galaxia usa UNA línea de tiempo T compartida: s8–s10 van de T=-FIN a T=0 y el inicio arranca en T=0.
Deja `videos/vacio.timing.json` con los momentos del video para el sonido (scripts/vacio-audio.py).
"""
import json
from pathlib import Path

V = Path(__file__).resolve().parent.parent / 'videos'
WORDS = json.load(open(V / 'vacio.words.json'))
TOTAL = round((WORDS[-1][2] + 0.8) * 30) / 30

# "/" = cambio de pantalla en los subtítulos
TEXTO = dict(
    s1='El universo podría acabarse / antes de que termines este video. / Y no lo notarías.',
    s2='No sería una explosión. / Sería una burbuja.',
    s3='Según una hipótesis, / el vacío del espacio es como / una pelota atorada a media montaña: / parece quieta, / pero aún puede caer.',
    s4='Si cayera en un solo punto,',
    s5='nacería una burbuja / que crece casi / a la velocidad de la luz.',
    s6='Adentro, los átomos que te forman / dejarían de sostenerse.',
    s7='¿Y por qué no la verías venir? / Porque su luz llegaría / casi junto con ella.',
    s8='Respira: / lo más probable es que falte / muchísimo más que la edad del universo.',
    s9='Pero es una probabilidad, / no una fecha.',
    s10='¿Preferirías saberlo… / o que llegara sin aviso?',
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
    hits = [w for w in VOZ[k] if w[0].strip('¿?.,:…').lower() == palabra.lower()]
    return round(hits[vez - 1][1] - INI[k], 3)


Q = [5, 10, -7]  # donde nace el punto violeta
STAR = [-9, 11, -6]
FAR = [-17, 9, 0]
FIN = D['s8'] + D['s9'] + D['s10']
f = D['s1'] / 5.2

CAM = [
    dict(t=-FIN, az=128, el=16, dist=52),
    dict(t=-FIN + 2.4, az=104, el=24, dist=54),
    dict(t=-(D['s9'] + D['s10']), az=78, el=15, dist=60),
    dict(t=-D['s10'], az=62, el=34, dist=56),
    # el video empieza en pleno clavado: roza el disco, pasa junto al núcleo, sube y busca la estrella
    dict(t=0, az=30, el=30, dist=44),
    dict(t=1.1 * f, az=2, el=12, dist=17, target=[1.5, 0.5, 2], roll=-9),
    dict(t=2.3 * f, az=-46, el=16, dist=17, target=[0, 0.4, 0], roll=7),
    dict(t=3.5 * f, az=-82, el=30, dist=33, target=[-1, 2, -1], roll=3),
    dict(t=D['s1'], az=-98, el=25, dist=30, target=[-1, 4, -1]),
    dict(t=D['s1'] + D['s2'], az=-118, el=13, dist=14, target=Q),
    dict(t=D['s1'] + D['s2'] + 1, az=-124, el=10, dist=9, target=Q),
]


def galaxy(t0, **kw):
    return dict(type='cosmos', sim='galaxy', t0=round(t0, 4), cam=CAM, **kw)


def scene(id, bg, keys=(), **kw):
    words = [dict(word=w, start=round(a - INI[id], 3), end=round(b - INI[id], 3)) for w, a, b in VOZ[id]]
    return dict(id=id, duration=D[id], narration=' '.join(LINEAS[id]), captionLines=LINEAS[id], captionWords=words,
                captionKeywords=list(keys), transition='cut', bg=bg, **kw)


s3, s4, s5, s6, s7 = (D[k] for k in ('s3', 's4', 's5', 's6', 's7'))
VALLE = [
    dict(t=0, az=-58, el=34, dist=36, target=[-3, 2, 0]),
    dict(t=2.1, az=-24, el=17, dist=23, target=[-3.4, 2.6, 0]),
    dict(t=4.5, az=-8, el=27, dist=33, target=[-0.5, 0.5, 0]),
    dict(t=s3, az=8, el=17, dist=30, target=[0, 0, 0]),
    dict(t=s3 + s4 * 0.55, az=13, el=16, dist=28, target=[1.6, -0.5, 0]),
    dict(t=s3 + s4, az=17, el=18, dist=20, target=[4.6, -2.5, 0]),
]
ALMOST = en('caer', 's3') + 0.1
DROP = s3 + s4 - 0.8
BREAK = en('dejarían', 's6') - 0.25
HIT = en('junto', 's7') + 0.45  # el borde toca la Tierra justo en «junto»
OFF = en('no', 's1')
POINT = D['s1'] + en('Sería', 's2', 2) - 0.1
NACE = D['s1'] + en('burbuja', 's2')
FLARE = D['s1'] + D['s2'] - 0.22
s8 = -FIN
g = s7 / 6.2
LEJOS = dict(point=s8 + D['s8'], blink=s8 + D['s8'])
scenes = [
    scene('s1', galaxy(0, star=STAR, ev=dict(starOff=OFF, wave=en('acabarse', 's1'), wave2=en('termines', 's1') + 0.1)),
          ['acabarse', 'no', 'notarías'], captionSize=80),
    scene('s2', galaxy(D['s1'], bubbleAt=Q, bubble=[[0, 0], [NACE, 0], [NACE + 0.3, 1.5], [D['s1'] + D['s2'], 2.6]], point=Q, pointSize=150, fadeOut=0.14, star=STAR,
                       ev=dict(starOff=OFF, stop=D['s1'] + en('explosión', 's2') - 0.3, point=POINT, flare=FLARE)), ['burbuja']),
    scene('s3', dict(type='cosmos', sim='valley', t0=0, cam=VALLE, ev=dict(build=-0.75, almost=ALMOST), fadeIn=0.16, labels=[
        dict(anchor='ball', text='El vacío de hoy', x=90, y=1200, at=en('vacío', 's3') + 0.1, until=en('caer', 's3') + 0.1),
        dict(anchor='low', text='Más estable', x=470, y=1430, at=en('quieta', 's3') - 0.4),
    ]), ['hipótesis', 'caer']),
    scene('s4', dict(type='cosmos', sim='valley', t0=s3, cam=VALLE, ev=dict(build=-9, almost=ALMOST, drop=DROP)), ['cayera']),
    scene('s5', dict(type='cosmos', sim='galaxy', t0=0, flashIn=0.45, flashColor='#8f63e6', bubbleAt=[6.5, 0.5, 5], ev={},
                     bubble=[[0, 0.3], [s5 - 0.4, 12.5], [s5, 62]], cam=[
                         dict(t=0, az=52, el=30, dist=22, target=[6, 0, 4]),
                         dict(t=s5 * 0.49, az=42, el=32, dist=33, target=[3.5, 0, 2]),
                         dict(t=s5, az=30, el=34, dist=47, target=[2, 0, 1])]), ['velocidad', 'luz']),
    scene('s6', dict(type='cosmos', sim='atom', t0=0, flashIn=0.3, flashColor='#22104a', ev={'break': BREAK}, cam=[
        dict(t=0, az=30, el=24, dist=25), dict(t=BREAK, az=10, el=18, dist=18), dict(t=s6, az=-14, el=10, dist=16)]), ['átomos']),
    scene('s7', dict(type='cosmos', sim='earth', t0=0, flashIn=0.3, flashColor='#10081f', ev=dict(hit=HIT), cam=[
        dict(t=0, az=62, el=22, dist=8.5), dict(t=1.3 * g, az=14, el=16, dist=3.9, target=[-0.12, 0.12, 0]),
        dict(t=2.7 * g, az=-6, el=10, dist=4.3, target=[-0.05, 0.05, 0]), dict(t=4 * g, az=8, el=6, dist=5.6),
        dict(t=s7, az=4, el=5, dist=4.8, target=[-0.1, 0.05, 0])], labels=[
        dict(anchor='mexico', text='Tú estás aquí', x=90, y=1462, at=0.35, until=en('luz', 's7') - 0.25)]), ['luz', 'junto']),
    scene('s8', galaxy(s8, bubbleAt=[0, 0, 0], bubble=[[s8, 75], [s8 + 0.4, 46], [s8 + 1.0, 20], [s8 + 2.0, 0]],
                       ev=dict(fast=s8 + en('muchísimo', 's8') - 0.3), flashIn=0.5, flashColor='#2f1766'), ['muchísimo']),
    scene('s9', galaxy(s8 + D['s8'], point=FAR, pointSize=170, ev=dict(fast=s8 + en('muchísimo', 's8') - 0.3, **LEJOS)), ['probabilidad']),
    scene('s10', galaxy(-D['s10'], star=STAR, point=FAR, pointSize=170, ev=dict(starOn=-1.5, die=-D['s10'] + 0.3, **LEJOS)), ['saberlo', 'aviso']),
]
# portadas (npm run portada): tres ideas distintas, con las simulaciones del video
AMARILLO = '#FFD65C'


def portada(lines, at=1.0, y=300, **bg):
    return dict(style='clean', lines=lines, at=at, y=y, scene=dict(id='portada', duration=3, bg=dict(type='cosmos', poster=True, **bg)))


PORTADAS = dict(
    burbuja=portada([[['¿Y si todo acaba', None]], [['ahorita?', AMARILLO]]], y=340, sim='galaxy', t0=0, centerY=1250, ev={}, bubbleAt=[6.5, 0.5, 5],
                    bubble=[[0, 8.6], [3, 8.6]], cam=[dict(t=0, az=42, el=34, dist=36, target=[6, 0.5, 4.6])]),
    tierra=portada([[['No lo', None]], [['notarías', AMARILLO]]], sim='earth', t0=3.3, centerY=1285, fov=1650, ev=dict(hit=4.53),
                   cam=[dict(t=0, az=2, el=9, dist=4.8)]),
    pelota=portada([[['¿Y si el vacío', None]], [['cae?', AMARILLO]]], sim='valley', t0=0, centerY=1230, ev=dict(build=-9, almost=0.2, drop=1.0),
                   cam=[dict(t=0, az=10, el=15, dist=30, target=[1.4, 0.2, 0])]),
)
video = dict(title='¿Y si el universo se acabara ahorita?', fps=30, grain=0, sfx=False, voiceover='audio/vacio.mp3',
             music='audio/vacio-musica.mp3', musicVolume=1, captions=dict(mode='clean', y=345, size=72), covers=PORTADAS, scenes=scenes)
(V / 'vacio.json').write_text(json.dumps(video, ensure_ascii=False, indent=1) + '\n')

# momentos en segundos del video, para el sonido
A = INI
momentos = dict(
    fin=cuadro(TOTAL), onda1=en('acabarse', 's1'), onda2=en('termines', 's1') + 0.1, estrella=OFF, punto=POINT, destello=NACE + 0.1,
    valle=A['s3'], casi=A['s3'] + ALMOST, trepa=A['s3'] + DROP - 0.9, caida=A['s3'] + DROP + 0.3, fondo=A['s5'], traga=A['s6'] - 0.4, atomo=A['s6'],
    pared=A['s6'] + BREAK, tierra=A['s7'], golpe=A['s7'] + HIT, respira=A['s8'], vuelta=A['s8'] + en('muchísimo', 's8') - 0.3,
    lejos=A['s9'], final=A['s10'])
(V / 'vacio.timing.json').write_text(json.dumps({k: round(v, 3) for k, v in momentos.items()}, indent=1) + '\n')
print({k: round(v, 2) for k, v in D.items()}, momentos)
