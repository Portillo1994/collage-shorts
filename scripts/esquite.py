"""Genera videos/esquite.json («¿Por qué decimos esquite?») desde los tiempos por palabra de la voz.
Todo dibujado en código (capas `drawing`, src/components/Papel.tsx). Cuatro mundos unidos por zooms:
portada-lámina → fogón nahua → lámina del diccionario (roseta) → calle de hoy → fogón → portada.
La cámara nunca se detiene: cada escena tiene `drift` además de sus puntos de cámara."""
import json, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
words = json.load(open(ROOT / 'videos/esquite.words.json'))
GOLD, INK = '#94773F', '#3B3631'
END = round(words[-1][2] + 0.3, 2)


def W(word, after=0.0):
    """Segundo absoluto en que empieza la primera palabra que empieza con `word` después de `after`."""
    for w, a, b in words:
        if a >= after and w.lower().strip('¿?.,:').startswith(word.lower()):
            return a
    raise KeyError(word)


def look(wx, wy, scale, sx=540, sy=960):
    """Foco de cámara para que el punto (wx, wy) del lienzo quede en (sx, sy) de la pantalla con esa escala."""
    return [round(wx - (sx - 540) / scale), round(wy - (sy - 960) / scale)]


def card(x, y, w, h, at, exit=None, **p):
    L = {'type': 'drawing', 'kind': 'card', 'x': x, 'y': y, 'w': w, 'h': h, 'at': at, 'enter': 'pop', 'fixed': True, 'z': 50, 'p': p}
    if exit:
        L['exitAt'] = exit
    return L


MOTES = {'type': 'drawing', 'kind': 'motes', 'x': 540, 'y': 960, 'w': 1080, 'h': 1920, 'fixed': True, 'z': 60, 'p': {'n': 22}}

# ── mundos ────────────────────────────────────────────────────────────────
def portada(cup_enter):
    return [
        {'type': 'drawing', 'kind': 'title', 'x': 540, 'y': 690, 'w': 1020, 'h': 330, 'enter': 'none', 'dof': False,
         'p': {'kicker': '¿POR QUÉ DECIMOS', 'word': '«esquite»?', 'size': 178, 'kickerSize': 50, 'rule': 620}},
        {'type': 'drawing', 'kind': 'lamina', 'x': 540, 'y': 1196, 'w': 760, 'h': 600, 'enter': 'none',
         'p': {'fig': 'FIG. 1 — ESQUITE', 'pl': 'PL. I', 'drawAt': 0, 'from': 0.12}},
        {'type': 'drawing', 'kind': 'cup', 'x': 540, 'y': 1250, 'w': 360, 'h': 480, **cup_enter},
        MOTES,
    ]

FOGON_X, FOGON_Y = 540, 1262          # centro del dibujo del fogón (1000×760)
COMAL = [680, FOGON_Y - 380 + 470]    # centro del comal en el lienzo
FUEGO = [680, FOGON_Y - 380 + 575]
MANO = [FOGON_X - 500 + 470, FOGON_Y - 380 + 450]


def mexica():
    return [
        {'type': 'drawing', 'kind': 'valley', 'x': 540, 'y': 960, 'w': 1300, 'h': 2200, 'enter': 'none', 'parallax': 0.96},
        {'type': 'drawing', 'kind': 'house', 'x': 230, 'y': 905, 'w': 400, 'h': 338, 'enter': 'none'},
        {'type': 'drawing', 'kind': 'milpa', 'x': 925, 'y': 860, 'w': 300, 'h': 400, 'enter': 'none', 'p': {'n': 3}},
        {'type': 'drawing', 'kind': 'nopal', 'x': 90, 'y': 1160, 'w': 210, 'h': 275, 'enter': 'none'},
        {'type': 'drawing', 'kind': 'fogon', 'x': FOGON_X, 'y': FOGON_Y, 'w': 1000, 'h': 760, 'enter': 'none'},
        MOTES,
    ]

scenes = []
def scene(sid, start, keys):
    def deco(fn):
        scenes.append((sid, start, keys, fn))
        return fn
    return deco

# 1 ── portada: el título ya está en cuadro y se arma; la cámara abre cerrada, se aleja y empuja al vaso
@scene('portada', 0.0, ['esquite?'])
def _(r):
    k = r(W('esquite'))
    return dict(
        bg={'type': 'lamina'},
        camera={'drift': 0.01, 'keys': [
            {'t': 0, 'scale': 1.22, 'focus': [540, 880]},
            {'t': 0.7, 'scale': 1.0, 'focus': [540, 960]},
            {'t': r(W('elote')), 'scale': 1.06, 'focus': [540, 985], 'rotate': -0.6},
            {'t': k, 'scale': 1.42, 'focus': [540, 1160], 'rotate': 0.4},
            {'t': r(W('la', 3.6)) - 0.05, 'scale': 3.6, 'focus': [540, 1146]},
        ]},
        layers=portada({'enter': 'glide-up', 'enterFrom': 0.82, 'enterDur': 13}),
        hits=[{'at': 0.38, 'file': 'card', 'vol': 0.8}, {'at': k, 'file': 'pop', 'vol': 0.7}],
    )

# 2 ── del grano al fuego y al valle: «no habla del elote; habla del fuego» → ízquitl → comalli → icequi
@scene('fogon', W('la', 3.6) - 0.05, ['fuego.', 'ízquitl:', 'comalli.', 'icequi:'])
def _(r):
    fuego, izq, comal2, comalli = r(W('fuego')), r(W('ízquitl')), r(W('comal', 11)), r(W('comalli'))
    sale, icequi, tostar, fin = r(W('ízquitl', 14)), r(W('icequi')), r(W('tostar')), r(W('comal', 18))
    dur = r(W('por', 18.5)) - 0.05
    return dict(
        bg={'type': 'paper', 'color': '#EAE3D5'},
        transition='zoom-in', zoomFrames=12,
        ambience='fire',
        camera={'drift': 0.008, 'keys': [
            {'t': 0, 'scale': 6.5, 'focus': [COMAL[0] - 40, COMAL[1] - 14]},
            {'t': r(W('elote', 5)), 'scale': 3.6, 'focus': [COMAL[0] - 10, COMAL[1] - 5], 'rotate': 1.5},
            {'t': fuego, 'scale': 3.0, 'focus': [FUEGO[0], FUEGO[1] - 20], 'rotate': -1},
            {'t': fuego + 0.55, 'scale': 2.4, 'focus': [FUEGO[0] - 30, FUEGO[1] - 60]},
            {'t': izq, 'scale': 1.0, 'focus': [540, 1010]},
            {'t': r(W('comal', 9.5)), 'scale': 1.22, 'focus': look(COMAL[0] - 120, COMAL[1], 1.22, 540, 1180)},
            {'t': comal2, 'scale': 1.32, 'focus': look(COMAL[0], COMAL[1] + 20, 1.32, 540, 1210), 'rotate': 0.8},
            {'t': comalli + 0.4, 'scale': 1.45, 'focus': look(COMAL[0], COMAL[1] + 20, 1.45, 540, 1230)},
            {'t': sale, 'scale': 1.35, 'focus': look(MANO[0] - 140, MANO[1], 1.35, 540, 1250), 'rotate': -0.6},
            {'t': tostar, 'scale': 2.1, 'focus': look(MANO[0] + 20, MANO[1], 2.1, 540, 1300)},
            {'t': fin, 'scale': 2.6, 'focus': look(COMAL[0] + 40, COMAL[1] - 10, 2.6, 540, 1260)},
            {'t': dur, 'scale': 7.0, 'focus': [COMAL[0] + 60, COMAL[1] - 16]},
        ]},
        layers=mexica() + [
            # el comal se vuelve figura de lámina: FIG. 2
            {'type': 'drawing', 'kind': 'lamina', 'x': COMAL[0], 'y': COMAL[1] + 40, 'w': 690, 'h': 400, 'at': comal2 - 0.1, 'exitAt': sale - 0.2,
             'enter': 'fade', 'z': 20, 'p': {'fig': 'FIG. 2 — COMAL', 'pl': 'PL. II', 'drawAt': comal2 - 0.1, 'labelSize': 28, 'fill': 'transparent', 'stroke': '#94773F', 'scale': False}},
            card(540, 700, 780, 330, izq - 0.05, exit=r(W('y', 10.8)) - 0.1,
                 num='NÁHUATL', word='izquitl', pron='[ ÍS-kitl ]', gloss='maíz tostado en el comal', source='Gran Diccionario Náhuatl · UNAM'),
            card(540, 690, 680, 300, comalli - 0.05, exit=sale - 0.15,
                 num='NÁHUATL', word='comalli', pron='[ ko-MÁL-li ]', gloss='→ comal', source='RAE: del náhuatl comalli'),
            {'type': 'drawing', 'kind': 'chain', 'x': 540, 'y': 690, 'w': 760, 'h': 420, 'at': sale - 0.05, 'exitAt': dur - 0.35, 'enter': 'none',
             'fixed': True, 'z': 50, 'p': {'size': 76, 'items': [
                 {'word': 'icequi', 'gloss': 'tostar', 'at': icequi - 0.05},
                 {'word': 'izquitl', 'gloss': 'maíz tostado', 'at': sale - 0.05},
                 {'word': 'esquite', 'at': tostar + 0.3}]}},
        ],
        hits=[{'at': 0, 'file': 'comal', 'dur': dur, 'vol': 1}, {'at': izq - 0.05, 'file': 'card'}, {'at': comalli - 0.05, 'file': 'card'},
              {'at': icequi - 0.05, 'file': 'card'}, {'at': fuego, 'file': 'pop', 'vol': 0.5}],
    )

# 3 ── lámina del diccionario: «esquite = roseta» y el grano que revienta en flor
@scene('roseta', W('por', 18.5) - 0.05, ['roseta:', 'flor.'])
def _(r):
    ros, grano, abre, flor = r(W('roseta')), r(W('grano')), r(W('abre')), r(W('flor'))
    dur = r(W('en', 25.5)) - 0.05
    KER = [540, 1290]
    return dict(
        bg={'type': 'lamina'},
        transition='zoom-in', zoomFrames=12,
        camera={'drift': 0.01, 'keys': [
            {'t': 0, 'scale': 2.1, 'focus': [380, 690]},
            {'t': r(W('diccionario')) + 0.3, 'scale': 1.12, 'focus': [540, 930]},
            {'t': ros - 0.1, 'scale': 1.25, 'focus': [520, 900], 'rotate': -0.5},
            {'t': ros + 0.25, 'scale': 1.75, 'focus': [470, 880]},
            {'t': grano + 0.1, 'scale': 1.35, 'focus': look(KER[0], KER[1], 1.35, 540, 1180), 'rotate': 0.6},
            {'t': abre, 'scale': 1.7, 'focus': look(KER[0], KER[1], 1.7, 540, 1150)},
            {'t': flor + 0.1, 'scale': 2.0, 'focus': look(KER[0], KER[1] - 20, 2.0, 540, 1080)},
            {'t': dur, 'scale': 5.5, 'focus': [KER[0] - 20, KER[1] - 40]},
        ]},
        layers=[
            {'type': 'drawing', 'kind': 'dict', 'x': 540, 'y': 790, 'w': 880, 'h': 470, 'enter': 'land', 'z': 5,
             'p': {'source': 'DICCIONARIO DE LA LENGUA ESPAÑOLA · RAE', 'head': 'esquite', 'sup': '2', 'etym': 'Del náhuatl izquitl.',
                   'gram': 'm. Méx.', 'key': 'roseta', 'rest': '(grano de maíz).', 'markAt': ros}},
            {'type': 'drawing', 'kind': 'lamina', 'x': 540, 'y': 1290, 'w': 640, 'h': 440, 'enter': 'none', 'z': 2,
             'p': {'fig': 'FIG. 3 — ROSETA', 'pl': 'PL. III', 'drawAt': grano - 0.6, 'labelSize': 28}},
            {'type': 'drawing', 'kind': 'roseta', 'x': KER[0], 'y': KER[1] + 20, 'w': 330, 'h': 385, 'at': grano - 0.5, 'enter': 'pop', 'z': 4,
             'p': {'glowAt': r(W('tostarse')) - 0.1, 'popAt': abre}},
            MOTES,
        ],
        hits=[{'at': ros, 'file': 'card', 'vol': 1}, {'at': grano - 0.5, 'file': 'card', 'vol': 0.8}, {'at': abre, 'file': 'pop', 'vol': 1.1}],
    )

# 4 ── hoy: el puesto de la calle, olla hirviendo y epazote; el vapor sube y lleva al comal
OLLA = [395, 1150]
EPAZ = [770, 1110]
@scene('calle', W('en', 25.5) - 0.05, ['hierven', 'epazote.'])
def _(r):
    hoy, hierven, epaz, cambio, pero = r(W('hoy')), r(W('hierven')), r(W('epazote')), r(W('cambió')), r(W('pero'))
    dur = r(W('sigue')) - 0.05
    return dict(
        bg={'type': 'paper', 'color': '#DCD6C8'},
        transition='zoom-in', zoomFrames=12,
        ambience='calle',
        camera={'drift': 0.01, 'keys': [
            {'t': 0, 'scale': 3.4, 'focus': [OLLA[0], 760]},
            {'t': hoy + 0.5, 'scale': 1.0, 'focus': [540, 1000]},
            {'t': hierven, 'scale': 1.45, 'focus': look(OLLA[0], OLLA[1], 1.45, 540, 1150), 'rotate': -0.7},
            {'t': epaz + 0.1, 'scale': 1.9, 'focus': look(EPAZ[0], EPAZ[1], 1.9, 540, 1150), 'rotate': 0.6},
            {'t': cambio + 0.2, 'scale': 1.15, 'focus': [540, 1000]},
            {'t': pero, 'scale': 1.3, 'focus': look(OLLA[0], 820, 1.3, 540, 960)},
            {'t': dur, 'scale': 3.6, 'focus': [OLLA[0], 640]},
        ]},
        layers=[
            {'type': 'drawing', 'kind': 'street', 'x': 540, 'y': 960, 'w': 1300, 'h': 2200, 'enter': 'none', 'parallax': 0.96},
            {'type': 'drawing', 'kind': 'puesto', 'x': 540, 'y': 1190, 'w': 820, 'h': 1036, 'enter': 'none'},
            MOTES,
        ],
    )

# 5 ── «…sigue oliendo a comal»: de regreso al fogón nahua
@scene('vuelta', W('sigue') - 0.05, ['comal.'])
def _(r):
    comal = r(W('comal', 31))
    dur = r(W('y', 32.8)) - 0.05
    return dict(
        bg={'type': 'paper', 'color': '#EAE3D5'},
        transition='zoom-in', zoomFrames=12,
        ambience='fire',
        camera={'drift': 0.012, 'keys': [
            {'t': 0, 'scale': 3.2, 'focus': [COMAL[0] - 40, COMAL[1] - 160]},
            {'t': comal, 'scale': 1.6, 'focus': look(COMAL[0] - 140, COMAL[1], 1.6, 540, 1180), 'rotate': -0.8},
            {'t': dur, 'scale': 1.75, 'focus': look(COMAL[0] - 120, COMAL[1], 1.75, 540, 1180)},
        ]},
        layers=mexica(),
        hits=[{'at': 0, 'file': 'comal', 'dur': dur, 'vol': 1}],
    )

# 6 ── cierre: regresa a la portada con la misma entrada y la pregunta
@scene('cierre', W('y', 32.8) - 0.05, ['esquites,', 'vaso?'])
def _(r):
    esq, vaso = r(W('esquites', 34)), r(W('elote', 35))
    dur = END - (W('y', 32.8) - 0.05)
    return dict(
        bg={'type': 'lamina'},
        transition='zoom-out', zoomFrames=14, zoomTo=[540, 1180],
        camera={'drift': 0.012, 'keys': [
            {'t': 0, 'scale': 1.9, 'focus': [540, 1120]},
            {'t': 0.8, 'scale': 1.0, 'focus': [540, 960]},
            {'t': esq, 'scale': 1.08, 'focus': [540, 1000], 'rotate': -0.5},
            {'t': dur, 'scale': 1.1, 'focus': [540, 930]},
        ]},
        layers=portada({'enter': 'land'}) + [
            card(300, 1400, 330, 150, esq - 0.05, word='esquites', size=70),
            card(725, 1400, 400, 150, vaso - 0.05, word='elote en vaso', size=50),
        ],
        hits=[{'at': esq - 0.05, 'file': 'card'}, {'at': vaso - 0.05, 'file': 'card'}],
    )

out = []
for i, (sid, start, keys, fn) in enumerate(scenes):
    end = scenes[i + 1][1] if i + 1 < len(scenes) else END
    rel = lambda t, s=start: round(t - s, 3)
    sc = {'id': sid, 'duration': round(end - start, 3), 'handheld': 1, **fn(rel)}
    cw = []
    for w, a, b in words:
        if start <= a < end:
            # la palabra náhuatl se escribe como en la fuente (sin acento), aunque la voz la diga «ÍS-kitl»
            ww = w.replace('Ízquitl', 'Izquitl').replace('ízquitl', 'izquitl')
            cw.append({'word': ww, 'start': rel(a), 'end': rel(b)})
    sc['captionWords'] = cw
    sc['narration'] = ' '.join(c['word'] for c in cw)
    sc['captionKeywords'] = [k.replace('ízquitl', 'izquitl') for k in keys]
    out.append(sc)

video = {
    'title': '¿Por qué decimos esquite?',
    'fps': 30,
    'grain': 0.1,
    'voiceover': 'audio/esquite.mp3',
    'sfxPack': 'esquite',
    'music': 'sfx/esquite/music.mp3',
    'musicVolume': 1,
    # sube un poco al llegar al valle, baja suave (sin cortar) bajo «En cambio, hoy…» y se apaga con la pregunta
    'musicKeys': [
        {'t': 0, 'v': 0.85}, {'t': 7.5, 'v': 1.0}, {'t': 25.6, 'v': 1.05}, {'t': 26.0, 'v': 0.72},
        {'t': 28.9, 'v': 0.75}, {'t': 29.6, 'v': 1.0}, {'t': 36.2, 'v': 1.0}, {'t': END, 'v': 0.4},
    ],
    'sfxVolume': 1,
    'captions': {'mode': 'phrase', 'y': 330, 'size': 56, 'highlight': GOLD},
    'scenes': out,
}
json.dump(video, open(ROOT / 'videos/esquite.json', 'w'), ensure_ascii=False, indent=1)
print('ok', round(sum(s['duration'] for s in out), 2), 's,', [(s['id'], s['duration']) for s in out])
