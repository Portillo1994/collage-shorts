#!/usr/bin/env python3
"""Arma videos/vacio.json (estilo cosmos: una sola toma de partículas que termina donde empieza).

La galaxia usa UNA línea de tiempo T compartida: el final del video va de T=-(d7+d8+d9) a T=0 y el inicio arranca en T=0.
Al tener la voz, cambia DUR por los cortes reales y pon captionWords.
"""
import json
from pathlib import Path

D = dict(s1=5.2, s2=3.0, s3=8.6, s4=2.7, s5=4.5, s6=4.2, s7=6.2, s8=5.8, s9=2.5, s10=2.8)
Q = [5, 10, -7]  # donde nace el punto violeta
STAR = [-9, 11, -6]
FIN = D['s8'] + D['s9'] + D['s10']

CAM = [
    dict(t=-FIN, az=70, el=16, dist=52),
    dict(t=-FIN + 3, az=62, el=22, dist=72),
    dict(t=-(D['s9'] + D['s10']), az=52, el=26, dist=125),
    dict(t=-D['s10'], az=44, el=32, dist=150),
    # el video empieza en pleno clavado: roza el disco, pasa junto al núcleo, sube y busca la estrella
    dict(t=0, az=30, el=30, dist=44),
    dict(t=1.1, az=2, el=12, dist=17, target=[1.5, 0.5, 2], roll=-9),
    dict(t=2.3, az=-46, el=16, dist=17, target=[0, 0.4, 0], roll=7),
    dict(t=3.5, az=-82, el=30, dist=33, target=[-1, 2, -1], roll=3),
    dict(t=D['s1'], az=-98, el=25, dist=30, target=[-1, 4, -1]),
    dict(t=D['s1'] + D['s2'], az=-118, el=13, dist=14, target=Q),
    dict(t=D['s1'] + D['s2'] + 1, az=-124, el=10, dist=9, target=Q),
]


def galaxy(t0, **kw):
    return dict(type='cosmos', sim='galaxy', t0=round(t0, 3), cam=CAM, **kw)


def scene(id, text, bg, keys=(), **kw):
    # "/" en el texto = cambio de pantalla en los subtítulos
    lines = [l.strip() for l in text.split('/')]
    return dict(id=id, duration=D[id], narration=' '.join(lines), captionLines=lines, captionKeywords=list(keys), transition='cut', bg=bg, **kw)


VALLE = [
    dict(t=0, az=-58, el=34, dist=36, target=[-3, 2, 0]),
    dict(t=2.4, az=-24, el=17, dist=23, target=[-3.4, 2.6, 0]),
    dict(t=5.2, az=-8, el=27, dist=33, target=[-0.5, 0.5, 0]),
    dict(t=D['s3'], az=8, el=17, dist=30, target=[0, 0, 0]),
    dict(t=D['s3'] + 1.6, az=13, el=16, dist=28, target=[1.6, -0.5, 0]),
    dict(t=D['s3'] + D['s4'], az=17, el=18, dist=20, target=[4.6, -2.5, 0]),
]
s8 = -FIN
scenes = [
    scene('s1', 'El universo podría acabarse / antes de que termines este video. / Y no lo notarías.',
          galaxy(0, star=STAR, ev=dict(starOff=3.9, wave=1.1, wave2=2.5)), ['acabarse', 'no', 'notarías'], captionSize=80),
    scene('s2', 'No sería una explosión. / Sería una burbuja.',
          galaxy(D['s1'], point=Q, pointSize=150, fadeOut=0.14,
                 star=STAR, ev=dict(starOff=3.9, stop=D['s1'] + 0.4, point=D['s1'] + 1.2, flare=D['s1'] + D['s2'] - 0.6)), ['burbuja']),
    scene('s3', 'Según una hipótesis, / el vacío del espacio es como / una pelota atorada a media montaña: / parece quieta, / pero aún puede caer.',
          dict(type='cosmos', sim='valley', t0=0, cam=VALLE, ev=dict(build=-0.75, almost=7.4), fadeIn=0.16, labels=[
              dict(anchor='ball', text='El vacío de hoy', x=90, y=560, at=2.2, until=7.9),
              dict(anchor='low', text='Más estable', x=470, y=1330, at=5.4),
          ]), ['hipótesis', 'caer']),
    scene('s4', 'Si cayera en un solo punto,',
          dict(type='cosmos', sim='valley', t0=D['s3'], cam=VALLE, ev=dict(build=-9, drop=D['s3'] + 1.45)), ['cayera']),
    scene('s5', 'nacería una burbuja / que crece casi / a la velocidad de la luz.',
          dict(type='cosmos', sim='galaxy', t0=0, flashIn=0.45, bubbleAt=[6.5, 0.5, 5], ev={},
               bubble=[[0, 0.3], [D['s5'] - 0.4, 12.5], [D['s5'], 62]], cam=[
                   dict(t=0, az=52, el=30, dist=22, target=[6, 0, 4]),
                   dict(t=2.2, az=42, el=32, dist=33, target=[3.5, 0, 2]),
                   dict(t=D['s5'], az=30, el=34, dist=47, target=[2, 0, 1]),
               ]), ['velocidad', 'luz']),
    scene('s6', 'Adentro, los átomos que te forman / dejarían de sostenerse.',
          dict(type='cosmos', sim='atom', t0=0, fadeIn=0.12, ev={'break': 2.1}, cam=[
              dict(t=0, az=30, el=24, dist=25), dict(t=1.9, az=10, el=18, dist=18), dict(t=D['s6'], az=-14, el=10, dist=16)]),
          ['átomos']),
    scene('s7', '¿Y por qué no la verías venir? / Porque su luz llegaría / casi junto con ella.',
          dict(type='cosmos', sim='earth', t0=0, fadeIn=0.3, ev=dict(hit=4.6), cam=[
              dict(t=0, az=24, el=12, dist=6.4), dict(t=3, az=12, el=8, dist=5.2, target=[-0.1, 0.05, 0]),
              dict(t=D['s7'], az=4, el=5, dist=4.6, target=[-0.15, 0.1, 0])], labels=[
              dict(anchor='mexico', text='Tú estás aquí', x=90, y=1340, at=0.5, until=2.5)]), ['luz', 'junto']),
    scene('s8', 'Respira: / lo más probable es que falte / muchísimo más que la edad del universo.',
          galaxy(s8, bubbleAt=[0, 0, 0], bubble=[[s8, 75], [s8 + 0.5, 46], [s8 + 1.3, 20], [s8 + 2.6, 0]], ev={}),
          ['muchísimo']),
    scene('s9', 'Pero es una probabilidad, / no una fecha.',
          galaxy(s8 + D['s8'], point=[-46, 28.4, -4.9], pointSize=170, ev=dict(point=s8 + D['s8'], blink=s8 + D['s8'])), ['probabilidad']),
    scene('s10', '¿Preferirías saberlo… / o que llegara sin aviso?', galaxy(-D['s10'], star=STAR, point=[-46, 28.4, -4.9], pointSize=170,
                 ev=dict(starOn=-1.5, point=s8 + D['s8'], blink=s8 + D['s8'], die=-D['s10'] + 0.3)), ['saberlo', 'aviso']),
]
video = dict(title='¿Y si el universo se acabara ahorita?', fps=30, grain=0, sfx=False,
             captions=dict(mode='clean', y=345, size=72), scenes=scenes)
out = Path(__file__).resolve().parent.parent / 'videos' / 'vacio.json'
out.write_text(json.dumps(video, ensure_ascii=False, indent=1) + '\n')
print(out, round(sum(D.values()), 2), 's')
