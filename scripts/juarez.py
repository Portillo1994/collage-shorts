"""Genera videos/juarez.json (estilo editorial) a partir de los tiempos por palabra de la toma de voz.
Las escenas se cortan al inicio de cada frase; los tiempos se escriben en segundos ABSOLUTOS de la voz
y aquí se pasan a relativos a cada escena."""
import json, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
words = json.load(open(ROOT / 'videos/juarez.words.json'))
CRIMSON, INK, TAG = '#8E1B3C', '#1E1A16', '#F4EFE3'
END = 45.7
A = 'assets/juarez/'


def W(word, after=0.0):
    """Segundo absoluto en que empieza la primera palabra igual a `word` (sin signos, respeta mayúsculas) después de `after`."""
    for w, a, b in words:
        if a >= after and w.strip('¿?.,') == word:
            return a
    raise KeyError(word)


def bg(floor=1290, grid=False):
    return {'type': 'editorial', 'floor': floor, 'grid': grid}


def sun(x, y, size=620, enter='none', at=0, z=0):
    return {'type': 'sun', 'x': x, 'y': y, 'size': size, 'color': CRIMSON, 'enter': enter, 'at': at, 'z': z}


def photo(src, x, y, w, h, rotate=0.0, **kw):
    return {'type': 'image', 'src': A + src, 'x': x, 'y': y, 'w': w, 'h': h, 'torn': True, 'bw': True, 'rotate': rotate, 'z': 2, **kw}


def cut(src, x, y, w, h, bw=True, **kw):
    return {'type': 'image', 'src': A + src, 'x': x, 'y': y, 'w': w, 'h': h, 'sticker': True, 'bw': bw, 'z': 2, **kw}


def mark(kind, x, y, w, h, at, **kw):
    return {'type': 'mark', 'kind': kind, 'x': x, 'y': y, 'w': w, 'h': h, 'at': at, 'z': 6, **kw}


def tag(text, x, y, at, size=34, z=7, **kw):
    return {'type': 'label', 'x': x, 'y': y, 'text': text, 'variant': 'tag', 'bg': TAG, 'color': INK, 'size': size,
            'at': at, 'enter': 'pop', 'z': z, **kw}


# Retrato de 1868 (901×1197): en el lienzo va centrado en (540, 820), 560×744. La cara queda en ≈(530, 700).
FACE = [530, 700]


def portrait(**kw):
    return photo('retrato-1868.jpg', 540, 820, 560, 744, rotate=-2, **kw)


scenes = []


def scene(sid, start, keys):
    def deco(fn):
        scenes.append((sid, start, keys, fn))
        return fn
    return deco


@scene('gancho', 0.0, ['defensor', 'indígenas'])
def _(r):
    return dict(
        bg=bg(1300),
        camera={'keys': [{'t': 0, 'scale': 1.2}, {'t': 0.7, 'scale': 1.0}, {'t': r(W('odiaba')), 'scale': 1.06, 'focus': [540, 780]}]},
        layers=[
            sun(540, 800, 640),
            portrait(enter='glide-up', enterFrom=0.72, enterDur=10),
            tag('BENITO JUÁREZ · 1806–1872', 540, 300, 0.2),
            mark('text', 700, 420, 380, 100, r(W('defensor')) - 0.2, text='¿defensor?', textSize=88, rotate=-6),
            mark('arrow', 800, 560, 160, 130, r(W('defensor')) + 0.4, flip=True, bend=0.4, rotate=12),
        ],
        hits=[{'at': r(W('odiaba')) - 2.05, 'file': 'riser', 'vol': 0.8}],
    )


@scene('odiaba', W('Pues'), ['odiaba'])
def _(r):
    t = r(W('odiaba'))
    return dict(
        transition='cut',
        bg=bg(1300),
        camera={'keys': [{'t': 0, 'scale': 1.15, 'focus': [540, 760]}, {'t': t, 'scale': 1.5, 'focus': [530, 760]},
                         {'t': r(W('argumentos')), 'scale': 1.5, 'focus': [530, 760]}, {'t': r(W('argumentos')) + 0.7, 'scale': 1.05}]},
        layers=[
            sun(540, 800, 640),
            portrait(enter='none'),
            mark('circle', FACE[0], FACE[1], 320, 380, t - 0.2),
            mark('text', 530, 940, 380, 100, t + 0.15, text='¿los odiaba?', rotate=-4),
            mark('underline', 540, 1250, 420, 60, r(W('argumentos')) + 0.3),
        ],
        hits=[{'at': t, 'file': 'hit', 'vol': 0.9}],
    )


@scene('ley-lerdo', W('En'), ['1856', 'tierras'])
def _(r):
    return dict(
        transition='cut',
        bg=bg(1290, grid=True),
        camera={'keys': [{'t': 0, 'scale': 1.0}, {'t': r(W('tierras', 11)), 'scale': 1.08, 'focus': [480, 1000]}]},
        layers=[
            sun(470, 780, 600),
            mark('text', 790, 450, 240, 120, 0.15, text='1856', textSize=110, rotate=-6),
            {'type': 'stack', 'x': 430, 'y': 1090, 'w': 560, 'h': 400, 'count': 8, 'every': 0.3, 'color': '#F1EADA',
             'gap': 13, 'tilt': 64, 'at': r(W('Ley')), 'z': 3},
            tag('LEY LERDO · 25 DE JUNIO DE 1856', 540, 360, r(W('Ley'))),
            mark('underline', 430, 1260, 460, 50, r(W('tierras', 11)) - 0.1),
        ],
    )


@scene('comunales', W('Iba'), ['comunales', 'indígenas'])
def _(r):
    t = r(W('pero'))
    return dict(
        transition='cut',
        bg=bg(1250, grid=True),
        camera={'keys': [{'t': 0, 'scale': 1.04}, {'t': r(W('comunales')), 'scale': 1.0}, {'t': 4.6, 'scale': 1.06, 'focus': [560, 980]}]},
        layers=[
            tag('IGLESIA', 300, 420, 0.1, size=44),
            mark('underline', 300, 480, 240, 40, 0.5),
            sun(570, 930, 660, enter='pop', at=t - 0.1, z=1),
            cut('campesinos.png', 570, 1000, 720, 717, bw=False, enter='glide-up', at=t, enterDur=12),
            mark('arrow', 420, 600, 220, 180, t + 0.3, bend=-0.45, rotate=40),
            mark('circle', 570, 1000, 800, 760, r(W('comunales')) - 0.1),
        ],
    )


@scene('hacendados', W('Muchas'), ['hacendados'])
def _(r):
    t = r(W('hacendados'))
    return dict(
        transition='cut',
        bg=bg(1250),
        camera={'keys': [{'t': 0, 'scale': 1.0}, {'t': 2.2, 'scale': 1.05, 'focus': [600, 920]}]},
        layers=[
            sun(730, 820, 520),
            cut('campesinos.png', 320, 1080, 500, 498),
            cut('hacendado.png', 730, 900, 360, 780, bw=False, enter='glide-left', at=t - 0.5, enterDur=10),
            mark('arrow', 500, 700, 280, 170, 0.3, bend=0.45),
        ],
    )


# Recorte del mapa de 1852 (llanura del Pacífico): u, v → lienzo. Juchitán (0.343, 0.487); Salinas de Juchitán (0.457, 0.45).
MX, MY, MW, MH = 540, 700, 900, 557


def mpt(u, v):
    iw, ih = MW - 32, (MW - 32) * 677 / 1094
    return [round(MX - MW / 2 + 16 + u * iw), round(MY - ih / 2 + v * ih)]


@scene('juchitan', W('Como'), ['Juchitán', 'salinas'])
def _(r):
    j, s = mpt(0.343, 0.487), mpt(0.457, 0.45)
    t = r(W('Juchitán'))
    return dict(
        transition='cut',
        bg=bg(1320),
        camera={'keys': [{'t': 0, 'scale': 1.0}, {'t': t - 0.3, 'scale': 1.0}, {'t': t + 0.4, 'scale': 1.3, 'focus': [s[0] - 20, s[1] + 60]},
                         {'t': 4.6, 'scale': 1.35, 'focus': [s[0] - 20, s[1] + 60]}]},
        layers=[
            {'type': 'image', 'src': A + 'mapa-juchitan.jpg', 'x': MX, 'y': MY, 'w': MW, 'h': MH, 'torn': True, 'rotate': 0,
             'enter': 'glide-up', 'enterFrom': 0.6, 'enterDur': 12, 'z': 1},
            tag('OAXACA · 1850', 540, 360, 0.2),
            cut('soldados.png', 470, 1090, 520, 394, enter='glide-right', at=r(W('mandó')), enterDur=10),
            mark('circle', (j[0] + s[0]) // 2 + 20, (j[1] + s[1]) // 2 + 5, 320, 130, t),
        ],
    )


# Mapa completo (1920×2942) a 780×1195: cover recorta ~5 px por lado.
FX, FY, FW, FH = 540, 860, 780, 1195


def fpt(u, v):
    sc = max((FW - 32) / 1920, (FH - 32) / 2942)
    iw, ih = 1920 * sc, 2942 * sc
    return [round(FX - iw / 2 + u * iw), round(FY - ih / 2 + v * ih)]


@scene('tratado', W('Su'), ['Tehuantepec', 'Unidos'])
def _(r):
    pts = [fpt(0.594, 0.133), fpt(0.5, 0.33), fpt(0.33, 0.55), fpt(0.22, 0.75), fpt(0.165, 0.928)]
    t = r(W('Estados'))
    return dict(
        transition='cut',
        bg=bg(1340),
        camera={'keys': [{'t': 0, 'scale': 1.06}, {'t': 4.25, 'scale': 1.0}]},
        layers=[
            {'type': 'image', 'src': A + 'mapa-tehuantepec-1852.jpg', 'x': FX, 'y': FY, 'w': FW, 'h': FH, 'torn': True,
             'rotate': -1, 'enter': 'glide-up', 'enterFrom': 0.7, 'enterDur': 12, 'z': 1},
            tag('TRATADO McLANE-OCAMPO · 1859', 540, 290, 0.3),
            {'type': 'scribble', 'x': 0, 'y': 0, 'points': pts, 'color': CRIMSON, 'width': 12, 'dur': 1.3, 'at': t, 'z': 5},
            mark('circle', pts[0][0], pts[0][1], 200, 120, t - 0.3),
            tag('EL SENADO DE EE. UU. NO LO APROBÓ', 520, 1120, r(W('Tehuantepec')), size=28),
        ],
    )


@scene('reeleccion', W('Y', 27), ['reeligió'])
def _(r):
    return dict(
        transition='cut',
        bg=bg(1330),
        camera={'keys': [{'t': 0, 'scale': 1.0}, {'t': 2.16, 'scale': 1.08, 'focus': [480, 800]}]},
        layers=[
            sun(480, 760, 560),
            photo('juarez-de-pie.jpg', 480, 880, 500, 830, rotate=2, enter='glide-left', enterFrom=0.6, enterDur=10),
            tag('PRESIDENTE 1858–1872', 540, 290, 0.25),
            mark('underline', 540, 345, 420, 40, r(W('reeligió')) + 0.4),
            mark('text', 690, 420, 340, 90, r(W('reeligió')) + 0.2, text='hasta 1872', textSize=76, rotate=-6),
        ],
        hits=[{'at': r(W('Pero')) - 2.05, 'file': 'riser', 'vol': 0.75}],
    )


@scene('zapoteco', W('Pero'), ['zapoteco', 'español'])
def _(r):
    return dict(
        transition='cut',
        bg=bg(1300, grid=True),
        camera={'keys': [{'t': 0, 'scale': 1.1}, {'t': 1.2, 'scale': 1.0}, {'t': 4.6, 'scale': 1.05, 'focus': [540, 880]}]},
        layers=[
            sun(540, 820, 620),
            cut('nino.png', 540, 930, 370, 946, bw=False, enter='glide-up', enterFrom=0.5, enterDur=10),
            tag('ZAPOTECO', 540, 300, r(W('zapoteco')), size=44),
            mark('text', 700, 430, 300, 100, r(W('12')) - 0.3, text='12 años', textSize=88, rotate=-8),
            mark('arrow', 830, 560, 150, 120, r(W('12')) + 0.4, flip=True, bend=0.4, rotate=14),
            {'type': 'label', 'x': 250, 'y': 1250, 'text': 'RECREACIÓN', 'variant': 'mono', 'color': INK, 'size': 22, 'at': 0.3, 'z': 7},
        ],
        hits=[{'at': 0, 'file': 'hit', 'vol': 0.8}],
    )


@scene('historiadores', W('Para'), ['historiadores', 'odiaba'])
def _(r):
    return dict(
        transition='cut',
        bg=bg(1300),
        camera={'keys': [{'t': 0, 'scale': 1.12}, {'t': 2.88, 'scale': 1.0}]},
        layers=[
            sun(540, 800, 640),
            portrait(enter='none'),
            mark('text', 540, 330, 600, 110, r(W('no', 34)), text='no los odiaba', textSize=96, rotate=-4),
        ],
    )


@scene('ciudadanos', W('Quería'), ['propietarios', 'iguales'])
def _(r):
    return dict(
        transition='cut',
        bg=bg(1290, grid=True),
        camera={'keys': [{'t': 0, 'scale': 1.0}, {'t': 3.16, 'scale': 1.06, 'focus': [500, 860]}]},
        layers=[
            sun(400, 780, 520),
            {'type': 'image', 'src': A + 'constitucion-1857.jpg', 'x': 400, 'y': 840, 'w': 440, 'h': 640, 'torn': True,
             'rotate': -3, 'enter': 'glide-up', 'enterFrom': 0.6, 'enterDur': 10, 'z': 2},
            tag('CONSTITUCIÓN DE 1857', 400, 1220, 0.4, size=30),
            {'type': 'stack', 'x': 760, 'y': 1000, 'w': 300, 'h': 220, 'count': 6, 'every': 0.22, 'color': '#F1EADA',
             'gap': 10, 'tilt': 62, 'at': r(W('propietarios')) - 0.2, 'z': 3},
            mark('text', 760, 560, 260, 100, r(W('iguales')) - 0.1, text='iguales', rotate=-6),
            mark('underline', 760, 615, 220, 34, r(W('iguales')) + 0.4, width=7),
        ],
    )


@scene('comunidades', W('Y', 40), ['rompió', 'comunidades'])
def _(r):
    return dict(
        transition='cut',
        bg=bg(1250, grid=True),
        camera={'keys': [{'t': 0, 'scale': 1.0}, {'t': 2.42, 'scale': 1.08, 'focus': [540, 960]}]},
        layers=[
            cut('campesinos.png', 540, 960, 720, 717),
            mark('cross', 540, 960, 560, 480, r(W('rompió')) + 0.1, width=16),
        ],
        hits=[{'at': r(W('rompió')), 'file': 'stamp', 'vol': 0.6}],
    )


@scene('cierre', W('Héroe'), ['Héroe', 'enemigo'])
def _(r):
    return dict(
        transition='cut',
        bg=bg(1300),
        camera={'keys': [{'t': 0, 'scale': 1.0}, {'t': 2.65, 'scale': 1.06, 'focus': [540, 780]}]},
        layers=[
            sun(540, 800, 640),
            mark('fill', 540, 800, 640, 640, 0.6, width=14, dur=1.2, z=1),
            portrait(enter='none'),
            tag('BENITO JUÁREZ · 1806–1872', 540, 300, 0),
            mark('text', 250, 420, 300, 100, 0, text='¿héroe?', textSize=88, rotate=-6),
            mark('text', 700, 420, 380, 100, r(W('peor')), text='¿enemigo?', textSize=88, rotate=-6),
        ],
        hits=[{'at': 0, 'file': 'hit', 'vol': 0.7}],
    )


out = []
for i, (sid, start, keys, fn) in enumerate(scenes):
    end = scenes[i + 1][1] if i + 1 < len(scenes) else END
    rel = lambda t, s=start: round(t - s, 3)
    sc = {'id': sid, 'duration': round(end - start, 3), 'handheld': 1, **fn(rel)}
    for l in sc['layers']:
        if 'at' in l:
            l['at'] = round(max(0, l['at']), 3)
    for h in sc.get('hits', []):
        h['at'] = round(max(0, h['at']), 3)
    sc['captionWords'] = [{'word': w, 'start': rel(a), 'end': rel(b)} for w, a, b in words if start <= a < end]
    sc['captionKeywords'] = keys
    out.append(sc)

video = {
    'title': '¿Juárez odiaba a los indígenas?',
    'fps': 30,
    'grain': 0.1,
    'voiceover': 'audio/juarez.mp3',
    'sfxPack': 'juarez',
    'music': 'sfx/juarez/music.mp3',
    'musicVolume': 1,
    # sube poco a poco; baja suave (sin cortar) en el giro «Pero Juárez era zapoteco»; se apaga al final.
    'musicKeys': [
        {'t': 0, 'v': 0.8}, {'t': 5.4, 'v': 1.0}, {'t': 20, 'v': 1.15}, {'t': 29.6, 'v': 1.15}, {'t': 30.1, 'v': 0.75},
        {'t': 34.0, 'v': 0.75}, {'t': 34.6, 'v': 1.0}, {'t': 43.0, 'v': 1.15}, {'t': 45.2, 'v': 1.0}, {'t': END, 'v': 0},
    ],
    'sfxVolume': 1,
    'captions': {'mode': 'tag'},
    'scenes': out,
}
json.dump(video, open(ROOT / 'videos/juarez.json', 'w'), ensure_ascii=False, indent=1)
print('ok', round(sum(s['duration'] for s in out), 2), 's,', len(out), 'escenas')
