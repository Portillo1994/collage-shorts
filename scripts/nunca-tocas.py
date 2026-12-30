"""Arma videos/nunca-tocas.json desde los tiempos por palabra de la voz (videos/nunca-tocas.words.json).
Un solo plano: la capa "escalas" hace zoom de la persona a los átomos y regresa."""
import json, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
words = json.load(open(ROOT / 'videos/nunca-tocas.words.json'))
END = round(round((words[-1][2] + 1.12) * 30) / 30, 4)

def W(w, after=0.0):
    for x, a, b in words:
        if a >= after and x.lower().strip('¿?.,:').startswith(w.lower()):
            return a
    raise KeyError(w)

# palabras repetidas: se buscan después de otra que solo aparece una vez
MAS2, Y_FONDO = W('más', W('muertas')), W('y', W('moléculas'))
HAS2 = W('has', W('entonces'))
c = dict(
    mano=W('mano'), acercate=W('acércate'), cordillera=W('cordillera'), aire=W('aire'), celulas=W('células'), muertas=W('muertas'),
    moleculas=W('moléculas'), atomos=W('átomos'), aqui=W('aquí'), chocan=W('chocan'), atomo=W('un', W('chocan')), orilla=W('orilla'),
    nucleo=W('núcleo'), nube=W('nube'), y_fisica=W('y', W('nube')), prohibe=W('prohíbe'), ocupen=W('ocupen'), mismo=W('mismo'),
    cuando=W('cuando'), intentan=W('intentan'), rechazan=W('rechazan'), pauli=W('principio'), pauli2=W('Pauli'), rodeado=W('rodeado'), regreso=W('lo', W('Pauli')),
    empujon=W('empujón'), hunde=W('hunde'), avisa=W('avisa'), nervios=W('nervios'), entonces=W('entonces'), has=HAS2, algo=W('algo'), vez=W('vez'), pegada=W('pegada'), fin=END, golpe1=W('nunca'), golpe2=W('tocado'),
)
zoom = [
    (0, 0), (W('esta') - .1, 0), (W('pegada') + .25, 1), (c['acercate'] - .15, 1.03), (W('yema') + .1, 2), (c['cordillera'] - .15, 2.03),
    (c['cordillera'] + .85, 3), (W('más') - .1, 3.04), (c['celulas'] + .35, 4), (MAS2 - .1, 4.05), (c['moleculas'] + .3, 5),
    (Y_FONDO - .1, 5.05), (c['atomos'] + .35, 6), (c['regreso'] - .15, 6), (c['empujon'] - .25, 2), (c['entonces'] - .25, 2), (c['has'] - .2, 0), (END, 0),
]
cam = [
    dict(t=0, x=540, y=880, k=1.14), dict(t=.7, x=540, y=905, k=1), dict(t=W('esta') + .1, x=540, y=920, k=1.08), dict(t=W('pegada') + .25, x=540, y=960, k=1),
    dict(t=c['cordillera'] + .85, x=540, y=960, k=1), dict(t=c['aire'] + .1, x=540, y=990, k=1.12), dict(t=c['celulas'] + .1, x=540, y=960, k=1),
    dict(t=c['atomos'] + .35, x=540, y=960, k=1), dict(t=c['chocan'] - .4, x=540, y=985, k=1.06), dict(t=c['atomo'] - .3, x=540, y=985, k=1.08),
    dict(t=c['atomo'] + .5, x=540, y=900, k=1.3), dict(t=c['y_fisica'] - .1, x=540, y=890, k=1.36), dict(t=c['cuando'] - .2, x=540, y=960, k=1),
    dict(t=c['intentan'], x=540, y=965, k=1.02), dict(t=c['rechazan'], x=540, y=985, k=1.16), dict(t=c['rechazan'] + .5, x=540, y=960, k=1.0),
    dict(t=c['pauli'], x=540, y=965, k=1.02), dict(t=c['pauli2'], x=540, y=1000, k=1.55), dict(t=c['pauli2'] + .45, x=540, y=960, k=1.0),
    dict(t=c['regreso'], x=540, y=960, k=1), dict(t=c['empujon'], x=540, y=960, k=1), dict(t=c['hunde'] + .5, x=520, y=985, k=1.2), dict(t=c['nervios'], x=520, y=980, k=1.22),
    dict(t=c['entonces'] - .25, x=540, y=960, k=1), dict(t=c['has'] - .2, x=540, y=905, k=1), dict(t=END, x=540, y=880, k=1.14),
]
CORAL = '#C4553A'
T = lambda txt, at: dict(text=txt, at=at)
titulos = [
    dict(at=0, until=round(W('esta') - .1, 2), lines=[
        dict(size=92, font='script', words=[T('¿Y', W('y')), T('si', W('si'))]),
        dict(size=184, color=CORAL, words=[T('nunca', W('nunca'))]),
        dict(size=96, words=[T('has', W('has')), T('tocado', W('tocado')), T('nada?', W('nada'))])]),
    dict(at=c['has'] - .35, until=99, lines=[
        dict(size=112, words=[T('¿Has', c['has']), T('tocado', W('tocado', HAS2))]),
        dict(size=184, color=CORAL, words=[T('algo', W('algo'))]),
        dict(size=92, font='script', words=[T('alguna', W('alguna')), T('vez?', W('vez'))])]),
]
cap = [dict(word=w, start=a, end=b) for w, a, b in words if W('esta') <= a < c['has']]
# efectos sintetizados (scripts/sonido-nunca-tocas.py): barrido por salto de escala, lápiz al dibujar, golpes suaves
hits = [dict(at=0.0, file='papel', vol=.8), dict(at=W('nunca'), file='toque', vol=1), dict(at=W('tocado'), file='toque', vol=.7)]
for a in (W('esta') - .1, c['acercate'] - .1, c['cordillera'] - .1, W('más') - .05, MAS2 - .05, Y_FONDO - .05):
    v = .35 if a == c['cordillera'] - .1 else .7  # la voz seria termina bajito: que el barrido no tape la palabra
    hits += [dict(at=round(a, 2), file='zoom', vol=v), dict(at=round(a + .3, 2), file='lapiz', vol=v)]
hits += [
    dict(at=c['aire'] + .12, file='soplo', vol=.5), dict(at=c['chocan'], file='toque', vol=.5), dict(at=c['atomo'] + .2, file='lapiz', vol=.8),
    dict(at=c['orilla'], file='soplo', vol=.8), dict(at=c['y_fisica'] - .15, file='papel', vol=1), dict(at=c['prohibe'] + .08, file='golpe', vol=1),
    dict(at=c['ocupen'], file='sube', vol=1), dict(at=c['cuando'] - .3, file='papel', vol=.8), dict(at=c['rechazan'], file='rebote', vol=1),
    dict(at=c['regreso'] - .1, file='regreso', vol=1), dict(at=c['empujon'], file='golpe', vol=.9), dict(at=c['avisa'], file='nervio', vol=1),
    dict(at=c['entonces'] - .2, file='regreso', vol=.8), dict(at=c['has'] - .1, file='nervio', vol=.6), dict(at=W('algo') - .1, file='soplo', vol=.6), dict(at=W('algo'), file='toque', vol=1),
]
# rechazo final en «Pauli» y electrones que van apareciendo uno por uno
hits += [dict(at=c['pauli2'], file='rebote', vol=1), dict(at=c['pauli2'], file='golpe', vol=.6), dict(at=c['nucleo'], file='toque', vol=.7)]
hits += [dict(at=c['rodeado'] + .18 * i, file='toque', vol=.3) for i in range(6)]
hits = [dict(h, at=round(max(0, h['at']), 2)) for h in hits]
video = dict(
    title='¿Y si nunca has tocado nada?', voiceover='audio/nunca-tocas.mp3', music='audio/nunca-tocas-musica.mp3', musicVolume=1,
    sfxPack='nunca-tocas', grain=0.1, captions=dict(mode='phrase', y=340, size=54, balance=True, shadow=True),
    scenes=[dict(
        id='zoom', duration=END, transition='cut', bg=dict(type='paper', color='#EFE6D2'),
        captionWords=cap, captionUntil=round(c['has'] - .4, 2), captionKeywords=['mano', 'cordillera', 'aire', 'células', 'moléculas', 'átomos', 'nunca', 'orilla', 'prohíbe', 'rechazan', 'Pauli', 'empujón', 'nervios'],
        hits=hits,
        layers=[dict(type='escalas', x=0, y=0, assets='assets/nunca-tocas', zoom=[dict(t=round(a, 2), z=b) for a, b in zoom],
                     cam=[{k: (round(v, 2)) for k, v in q.items()} for q in cam], cues={k: round(v, 2) for k, v in c.items()}, titulos=titulos)],
    )],
)
json.dump(video, open(ROOT / 'videos/nunca-tocas.json', 'w'), ensure_ascii=False, indent=1)
print('ok', END)
