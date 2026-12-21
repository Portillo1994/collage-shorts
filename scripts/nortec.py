"""Genera videos/nortec.json: «Nortec», el techno que salió de la tambora (música electrónica, estilo Vox fronterizo).

Audio:
  public/audio/nortec-track.mp3       track generado (ElevenLabs Music v2.5), 45 s, 120 BPM medidos:
                                      tiempo k = 0.06 + 0.5·k; intro sin bombo hasta 16.06 s (compás 9),
                                      compás de break en 30.06–32.06 s.
  public/audio/nortec-track-full.mp3  el que suena: la intro suave se cambia por el groove completo
                                      (track 15.994–32.058 s en 0–16.054 s, luego el track desde 16.044 s),
                                      así hay bombo desde el primer cuadro y un break antes de cada drop:
      ffmpeg -i nortec-track.mp3 -filter_complex "[0:a]atrim=15.994:32.058,asetpts=PTS-STARTPTS[a];
        [0:a]atrim=16.044,asetpts=PTS-STARTPTS[b];[a][b]acrossfade=d=0.01:c1=tri:c2=tri[o]" -map "[o]" nortec-track-full.mp3
  public/audio/nortec-voz.mp3    voz «Jorge» de una sola toma, partida en frases y acomodada sobre el track
                                 (ver el bloque SEGS de abajo; los tiempos por palabra salen de faster-whisper).

El collage late con los bombos medidos (`beats.kicks`); se calla en los dos compases de break.
"""
import json, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
words = json.load(open(ROOT / 'videos/nortec.words.json'))

# Correcciones de la transcripción (Whisper escribe mal nombres y anglicismos).
FIX = {'Tecno.': 'techno.', 'Moj': 'Mogt', 'sampear': 'samplear', 'Norteño.': 'norteño.', 'Norteño': 'Norteño',
       'grami': 'Grammy', 'Nortec.': 'NORTEC.'}
fixed = []
for i, (w, a, b) in enumerate(words):
    if w == 'sin' and i + 1 < len(words) and words[i + 1][0] == 'aloense':
        fixed.append(['sinaloense', a, words[i + 1][2]])
        continue
    if w == 'aloense':
        continue
    fixed.append([FIX.get(w, w), a, b])
words = fixed

END = 45.0
P, T0 = 0.5, 0.06                  # periodo y fase del tiempo, medidos
beat = lambda k: round(T0 + P * k, 3)
DROP = beat(32)                    # 16.06: vuelve el bombo después del primer break
BREAKS = set(range(28, 32)) | set(range(60, 64))                       # compases de break (14.06–16.06, 30.06–32.06)
KICKS = [beat(k) for k in range(0, 89) if k not in BREAKS]

INK, CREAM, MUST, SKY, ORANGE, PINK = '#1f1c18', '#efe6d2', '#c99a2e', '#2f6fc4', '#e8643c', '#e2407a'
A = 'assets/nortec/'
SIZE = {'tambora': (1083, 1200), 'tuba': (620, 1200), 'acordeon': (1200, 872), 'vinilo': (1200, 886), 'caja': (1200, 637)}

def W(word, after=0.0):
    for w, a, b in words:
        if a >= after - 1e-6 and w.lower().strip('¿?.,').startswith(word.lower()):
            return a
    raise KeyError(word)

def img(name, x, y, w, **kw):
    iw, ih = SIZE[name]
    return {'type': 'image', 'src': A + name + '.png', 'x': x, 'y': y, 'w': w, 'h': round(w * ih / iw), 'sticker': True, **kw}

def strip(x, y, w, h, color, rotate=0, **kw):
    """Tira de papel rasgado (fondo o primer plano)."""
    return {'type': 'paper', 'x': x, 'y': y, 'w': w, 'h': h, 'color': color, 'rotate': rotate, 'texture': 'halftone', **kw}

def tag(text, x, y, at, size=40, rotate=-3, **kw):
    return {'type': 'label', 'x': x, 'y': y, 'text': text, 'variant': 'tag', 'size': size, 'rotate': rotate, 'at': at, 'enter': 'pop', 'z': 20, **kw}

def stamp(text, x, y, at, size=120, rotate=-8, color=ORANGE, **kw):
    return {'type': 'label', 'x': x, 'y': y, 'text': text, 'variant': 'stamp', 'size': size, 'rotate': rotate, 'color': color, 'enter': 'stamp', 'at': at, 'z': 21, **kw}

BG = {'type': 'newsprint', 'color': CREAM, 'ink': INK}
scenes = []

def add(sid, start, **sc):
    scenes.append({'id': sid, 'start': start, 'bg': BG, 'handheld': 0.6, **sc})

# 1 ── Gancho: la tambora llena el cuadro desde el primer frame y late con la intro
t_disco, t_antro = W('disco'), W('antro')
add('gancho', 0.0,
    camera={'keys': [{'t': 0, 'scale': 1.35, 'focus': [540, 930]}, {'t': 0.7, 'scale': 1.05, 'focus': [540, 960]},
                     {'t': t_antro, 'scale': 1.0, 'focus': [540, 960]}, {'t': t_antro + 0.15, 'scale': 1.08, 'focus': [540, 1000]}]},
    layers=[
        strip(540, 760, 1300, 520, SKY, -6, parallax=0.8, z=1),
        strip(160, 1560, 700, 160, ORANGE, 8, parallax=1.3, z=12),
        img('tambora', 540, 1010, 600, enter='glide-up', enterFrom=0.72, enterDur=10, at=0, pulse=0.06, z=5),
        img('vinilo', 770, 620, 340, rotate=12, enter='glide-left', at=t_disco, pulse=0.04, z=6),
        img('caja', 400, 1330, 480, rotate=-7, enter='drop', at=t_antro, pulse=0.05, z=7),
    ],
    words=[{'text': 'TAMBORA', 'at': 0.0, 'until': t_antro, 'y': 560, 'size': 118, 'style': 'extended', 'color': INK, 'pulse': 0.05},
           {'text': 'TECHNO', 'at': t_antro + 0.1, 'y': 560, 'size': 130, 'style': 'extended', 'color': ORANGE, 'pulse': 0.06}],
)

# 2 ── Tijuana, 1999: contador del año, el nombre y los discos de banda
t_tij, t_pepe, t_samp, t_norte = W('Tijuana'), W('Pepe'), W('samplear'), W('norteño', 10)
add('tijuana', t_tij - 0.25, transition='whip',
    camera={'keys': [{'t': 0, 'scale': 1.0, 'focus': [540, 960]}, {'t': 7.1, 'scale': 1.08, 'focus': [540, 1000]}]},
    layers=[
        strip(540, 820, 1250, 640, MUST, 4, parallax=0.8, z=1),
        tag('TIJUANA, B.C.', 540, 590, 0.0, size=58, rotate=-4, enter='stamp'),
        tag('PEPE MOGT', 540, 965, t_pepe - (t_tij - 0.25), size=46, rotate=3),
        img('vinilo', 540, 1250, 520, rotate=-5, enter='glide-up', at=0.4, pulse=0.04, sway=1.5, z=5),
        stamp('SAMPLE', 560, 1240, t_samp - (t_tij - 0.25), size=84, rotate=-10, color=PINK),
        strip(940, 1650, 520, 140, SKY, -10, parallax=1.3, z=12),
    ],
    words=[{'text': '1999', 'at': 0.3, 'y': 790, 'size': 190, 'style': 'extended', 'color': INK, 'countFrom': 1960},
           {'text': 'BANDA + NORTEÑO', 'at': t_norte - (t_tij - 0.25) - 0.4, 'y': 1470, 'size': 54, 'style': 'extended', 'color': ORANGE}],
)

# 3 ── Corta la tambora, la tuba y el acordeón… y entra el bombo (16.06) sobre la caja de ritmos
t_corta = W('Corta')
s3 = t_corta - 0.2
r3 = lambda t: round(t - s3, 3)
add('corta', s3, transition='tear',
    camera={'keys': [{'t': 0, 'scale': 1.0, 'focus': [540, 960]}, {'t': r3(DROP) - 0.05, 'scale': 1.0, 'focus': [540, 960]},
                     {'t': r3(DROP) + 0.1, 'scale': 1.12, 'focus': [540, 1000]}, {'t': r3(DROP) + 2.5, 'scale': 1.04, 'focus': [540, 980]}]},
    bump=0.02, flash={'color': PINK, 'opacity': 0.18},
    layers=[
        strip(540, 960, 1300, 380, SKY, -3, parallax=0.8, z=1),
        img('tambora', 230, 770, 340, rotate=-8, enter='glide-right', at=r3(W('tambora', 13)), pulse=0.07, z=4),
        img('tuba', 520, 750, 210, rotate=6, enter='glide-up', at=r3(W('tuba')), pulse=0.07, z=5),
        img('acordeon', 765, 790, 300, rotate=5, enter='glide-left', at=r3(W('acordeón')), pulse=0.07, z=6),
        img('caja', 520, 1250, 700, rotate=-2, enter='stamp', at=r3(DROP) - 0.08, pulse=0.06, z=8),
        stamp('120 BPM', 540, 560, r3(DROP) + 0.5, size=70, rotate=-5, color=INK),
    ],
)

# 4 ── Solo música: el drop. Todo late con el bombo
s4 = W('Al') - 3.3
add('drop', s4, transition='cut', bump=0.035, flash={'color': ORANGE, 'opacity': 0.25},
    camera={'keys': [{'t': 0, 'scale': 1.15, 'focus': [540, 960]}, {'t': 3.3, 'scale': 1.0, 'focus': [540, 960]}]},
    layers=[
        {'type': 'starburst', 'x': 540, 'y': 980, 'size': 1300, 'color': MUST, 'points': 18, 'z': 1, 'parallax': 0.7, 'pulse': 0.04, 'sway': 2},
        img('tambora', 270, 780, 380, rotate=-10, enter='none', pulse=0.09, z=4),
        img('acordeon', 750, 760, 320, rotate=8, enter='none', pulse=0.09, z=5),
        img('tuba', 790, 1260, 200, rotate=-6, enter='none', pulse=0.09, z=6),
        img('caja', 410, 1280, 520, rotate=4, enter='none', pulse=0.09, z=7),
        strip(540, 1690, 1300, 150, PINK, -4, parallax=1.3, z=12),
    ],
)

# 5 ── «Le pusieron nombre: norteño más techno. NORTEC.» (NORTEC cae en el compás 26.06)
s5 = W('Al') - 0.1
r5 = lambda t: round(t - s5, 3)
t_nortec = W('NORTEC')
add('nombre', s5, transition='push-up', bump=0.02,
    camera={'keys': [{'t': 0, 'scale': 1.0, 'focus': [540, 960]}, {'t': r5(t_nortec) - 0.05, 'scale': 1.0, 'focus': [540, 960]},
                     {'t': r5(t_nortec) + 0.12, 'scale': 1.15, 'focus': [540, 960]}, {'t': r5(t_nortec) + 1.2, 'scale': 1.1, 'focus': [540, 960]}]},
    layers=[
        strip(540, 960, 1300, 700, CREAM, 0, z=1),
        img('acordeon', 300, 1320, 340, rotate=-8, enter='glide-up', at=r5(W('norteño', 23)), pulse=0.06, z=4),
        img('caja', 740, 1320, 340, rotate=6, enter='glide-up', at=r5(W('techno', 24.5)), pulse=0.06, z=5),
        stamp('NORTEC', 520, 900, r5(t_nortec), size=124, rotate=-6, color=ORANGE, pulse=0.07),
    ],
    words=[{'text': 'NORTEÑO', 'at': r5(W('norteño', 23)), 'until': r5(t_nortec), 'y': 760, 'size': 112, 'style': 'extended', 'color': INK},
           {'text': '+ TECHNO', 'at': r5(W('techno', 24.5)), 'until': r5(t_nortec), 'y': 940, 'size': 112, 'style': 'extended', 'color': SKY}],
)

# 6 ── 2001 primer disco como colectivo; 2006 nominación al Grammy Latino
s6 = W('En', 26.5) - 0.15
r6 = lambda t: round(t - s6, 3)
add('disco', s6, transition='push-left',
    camera={'keys': [{'t': 0, 'scale': 1.0, 'focus': [540, 960]}, {'t': r6(W('Tijuana', 28)), 'scale': 1.0, 'focus': [540, 960]},
                     {'t': r6(W('Tijuana', 28)) + 0.5, 'scale': 1.3, 'focus': [540, 1200]}, {'t': r6(W('2006')), 'scale': 1.3, 'focus': [540, 1200]},
                     {'t': r6(W('2006')) + 0.5, 'scale': 1.0, 'focus': [540, 960]}]},
    layers=[
        strip(540, 900, 1250, 900, SKY, -4, parallax=0.8, z=1),
        img('vinilo', 540, 1180, 620, rotate=-4, enter='glide-left', at=0, enterFrom=0.4, pulse=0.04, z=4),
        tag('TIJUANA SESSIONS VOL. 1', 540, 1440, r6(W('Tijuana', 28)), size=44, rotate=2),
        tag('NOMINACIÓN · GRAMMY LATINO', 540, 860, r6(W('nominación')), size=38, rotate=-2),
    ],
    words=[{'text': '2001', 'at': 0.25, 'until': r6(W('2006')), 'y': 680, 'size': 200, 'style': 'extended', 'color': CREAM, 'pulse': 0.04},
           {'text': '2006', 'at': r6(W('2006')), 'y': 680, 'size': 200, 'style': 'extended', 'color': CREAM, 'pulse': 0.04}],
)

# 7 ── Solo música otra vez (35–39 s): el baile, con el crédito del track
s7 = round(W('latino') + 0.75, 2)
add('baile', s7, transition='cut', bump=0.035, flash={'color': PINK, 'opacity': 0.22},
    camera={'keys': [{'t': 0, 'scale': 1.0, 'focus': [540, 960]}, {'t': 4.0, 'scale': 1.12, 'focus': [540, 980]}]},
    layers=[
        {'type': 'starburst', 'x': 540, 'y': 960, 'size': 1350, 'color': ORANGE, 'points': 22, 'z': 1, 'parallax': 0.7, 'pulse': 0.05, 'sway': 3},
        img('tambora', 540, 920, 520, rotate=-3, enter='pop', at=0, pulse=0.1, z=5),
        img('tuba', 230, 1250, 220, rotate=-12, enter='glide-right', at=0.1, pulse=0.08, z=4),
        img('acordeon', 780, 1270, 300, rotate=10, enter='glide-left', at=0.2, pulse=0.08, z=6),
        tag('TRACK ORIGINAL · HECHO CON IA', 540, 1470, 0.4, size=30, rotate=0),
    ],
)

# 8 ── Cierre: la tambora del inicio y la pregunta (regresa al primer cuadro para que el video se repita)
s8 = W('Tú', 38) - 0.2
r8 = lambda t: round(t - s8, 3)
add('cierre', s8, transition='push-down', bump=0.02,
    camera={'keys': [{'t': 0, 'scale': 1.0, 'focus': [540, 960]}, {'t': END - s8, 'scale': 1.3, 'focus': [540, 930]}]},
    layers=[
        strip(540, 760, 1300, 520, SKY, -6, parallax=0.8, z=1),
        strip(160, 1560, 700, 160, ORANGE, 8, parallax=1.3, z=12),
        img('tambora', 540, 1010, 560, enter='glide-down', at=0, enterFrom=0.4, pulse=0.06, z=5),
    ],
    words=[{'text': '¿BODA', 'at': r8(W('boda')), 'y': 570, 'size': 128, 'style': 'extended', 'color': INK, 'pulse': 0.05},
           {'text': 'o ANTRO?', 'at': r8(W('antro', 40)), 'y': 1430, 'size': 118, 'style': 'extended', 'color': ORANGE, 'pulse': 0.05}],
)

# ── Duraciones, subtítulos por escena y mezcla
NARR = {}
out = []
for i, sc in enumerate(scenes):
    start = sc.pop('start')
    end = scenes[i + 1]['start'] if i + 1 < len(scenes) else END
    sc['duration'] = round(end - start, 3)
    ws = [w for w in words if start - 1e-6 <= w[1] < end]
    if ws:
        sc['narration'] = ' '.join(w[0] for w in ws)
        sc['captionWords'] = [{'word': w[0], 'start': round(w[1] - start, 2), 'end': round(w[2] - start, 2)} for w in ws]
    out.append(sc)

# Música: groove completo desde el inicio. Entra a tope el primer golpe y baja bajo la voz (≈ al nivel de la voz);
# sube en el break, el drop y las dos ventanas sin voz.
keys = [{'t': 0, 'v': 1.0}, {'t': 0.12, 'v': 1.0}, {'t': 0.32, 'v': 0.42}, {'t': 14.0, 'v': 0.42}, {'t': DROP, 'v': 0.55}, {'t': 18.7, 'v': 0.55}, {'t': 18.95, 'v': 1.0},
        {'t': 21.8, 'v': 1.0}, {'t': 22.0, 'v': 0.38}, {'t': 35.0, 'v': 0.38}, {'t': 35.25, 'v': 1.0},
        {'t': 39.0, 'v': 1.0}, {'t': 39.2, 'v': 0.42}, {'t': 42.0, 'v': 0.42}, {'t': 42.25, 'v': 1.0}, {'t': 44.6, 'v': 1.0}, {'t': END, 'v': 0.0}]

video = {
    'title': 'Nortec: el techno que salió de la tambora',
    'fps': 30,
    'grain': 0.12,
    'voiceover': 'audio/nortec-voz.mp3',
    'music': 'audio/nortec-track-full.mp3',
    'musicVolume': 0.55,
    'musicKeys': keys,
    'sfx': False,
    'beats': {'kicks': KICKS},
    'captions': {'mode': 'phrase', 'y': 330},
    'scenes': out,
}
json.dump(video, open(ROOT / 'videos/nortec.json', 'w'), ensure_ascii=False, indent=1)
print('escenas:', [(s['id'], s['duration']) for s in out], 'total', round(sum(s['duration'] for s in out), 2))
print('musicKeys:', keys)
