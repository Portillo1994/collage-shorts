"""«La regla de los 128» con la voz de Jorge: genera videos/regla-128-voz.json y su pista public/audio/regla-128-voz.wav.

La música manda la estructura: secciones de compases enteros con su tempo (118 → 128). Cada frase de la voz se
coloca dentro de su sección (deja respirar a la música donde no hay voz: la entrada del bombo y el drop).
Las escenas se cortan en cada sección y en cada cambio de subtítulo; la cámara, el baile y los pensamientos
van por beats globales, así que no brincan entre escenas.

Fuentes (no van en git, ver out/regla-128/fuente):
- voz-jorge.mp3: Higgsfield elevenlabs_v4, voz «Jorge» (element f3097370…), estabilidad 0.45, una sola toma.
  Tiempos por palabra en videos/regla-128-voz.words.json (scripts/alinear-voz.py).
- elevenlabs-a.mp3: ElevenLabs Music v2.5 (job 0ac058c8…), 127.99 BPM, beat 0 en 0.036 s.

Mezcla: música −16 LUFS, voz −14.5 LUFS, la música baja 6 dB cuando hay voz; master −14 LUFS, pico < −1 dB.
"""
import json, pathlib, re, subprocess, tempfile
import numpy as np, soundfile as sf
from scipy.signal import stft, istft
from scipy.ndimage import maximum_filter1d, uniform_filter1d

ROOT = pathlib.Path(__file__).resolve().parent.parent
FPS, SR = 30, 44100
PAPER, PINK = '#f2ecdf', '#ff4f9a'
FUENTE = ROOT / 'out/regla-128/fuente'
WORDS = json.load(open(ROOT / 'videos/regla-128-voz.words.json'))
TMP = pathlib.Path(tempfile.mkdtemp())

# ---------------------------------------------------------------- secciones (compases y tempo)
#        id         compases bpm0 bpm1  etiqueta BPM
SECTIONS = [
    ('gancho',   2, 118, 118, 'TEMPO'),
    ('cabeza',   2, 118, 118, 'TEMPO'),
    ('espera',   3, 118, 118, 'PACIENCIA'),
    ('oido',     2, 118, 120, 'TEMPO'),
    ('hombros',  5, 120, 120, 'TU PASO'),
    ('corazon',  2, 120, 124, 'DICEN'),
    ('mito',     3, 124, 124, 'EN REALIDAD'),
    ('cadera',   5, 124, 128, 'SUBE'),
    ('drop',     4, 128, 128, 'DROP'),
    ('pista',    4, 128, 128, '¿Y TÚ?'),
]
sec, clock, beat0, tempo = {}, 0.0, 0, []
for sid, bars, b0, b1, label in SECTIONS:
    dur = 4 * bars * 120 / (b0 + b1)
    if not tempo or tempo[-1]['bpm'] != b0:
        tempo.append({'t': round(clock, 4), 'bpm': b0})
    tempo.append({'t': round(clock + dur, 4), 'bpm': b1})
    sec[sid] = {'t0': clock, 't1': clock + dur, 'b0': beat0, 'b1': beat0 + 4 * bars, 'label': label}
    clock += dur
    beat0 += 4 * bars
TOTAL, BEATS = clock, beat0


def beats_at(t):
    b, prev = 0.0, tempo[0]
    for q in tempo[1:]:
        if t <= q['t']:
            k = (t - prev['t']) / (q['t'] - prev['t'])
            return b + (t - prev['t']) * (prev['bpm'] + prev['bpm'] + (q['bpm'] - prev['bpm']) * k) / 120
        b += (q['t'] - prev['t']) * (prev['bpm'] + q['bpm']) / 120
        prev = q
    return b + (t - prev['t']) * prev['bpm'] / 60


def time_of(beat):
    lo, hi = 0.0, TOTAL + 5
    for _ in range(60):
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if beats_at(mid) < beat else (lo, mid)
    return (lo + hi) / 2


# ---------------------------------------------------------------- frases de la voz y dónde van
def widx(word, after=0):
    for i in range(after, len(WORDS)):
        if WORDS[i][0].lower().strip('¿?.,:…') == word.lower():
            return i
    raise KeyError(word)


def phrase(first, last, after=0):
    i0 = widx(first, after)
    return i0, widx(last, i0)


P = {}
P[1] = phrase('por', 'bpm')
P[2] = phrase('al', 'cabeza', P[1][1])
P[3] = phrase('un', 'tranquilo', P[2][1])
P[4] = phrase('cerca', 'pensar', P[3][1])
P[5] = phrase('primero', 'demás', P[4][1])
P[6] = phrase('dicen', 'corazón', P[5][1])
P[7] = phrase('pero', 'minuto', P[6][1])
P[8] = phrase('el', 'paso', P[7][1] + 1)
P[9] = phrase('hasta', 'piensa', P[8][1])
P[10] = phrase('y', 'mueves', P[9][1] + 1)
plen = {k: WORDS[i1][2] - WORDS[i0][1] for k, (i0, i1) in P.items()}
# (frase, sección, segundo dentro de la sección; negativo = que termine tantos segundos antes del final)
PLACE = [(1, 'gancho', 0.1), (2, 'cabeza', 0.25), (3, 'espera', 0.3), (4, 'hombros', 0.3), (5, 'hombros', 6.1),
         (6, 'corazon', 0.2), (7, 'mito', 0.2), (8, 'cadera', 0.3), (9, 'cadera', -0.12), (10, 'pista', 0.4)]
start = {}
for k, sid, at in PLACE:
    start[k] = sec[sid]['t0'] + at if at >= 0 else sec[sid]['t1'] + at - plen[k]
    assert start[k] + plen[k] <= sec[sid]['t1'] + 0.01, f'la frase {k} no cabe en {sid}'
shift = lambda k: start[k] - WORDS[P[k][0]][1]  # voz → video
wtime = lambda i, k: WORDS[i][1] + shift(k)

# ---------------------------------------------------------------- subtítulos (páginas de dos renglones)
PAGES = [
    (1, ['¿Por qué tanta música', 'de antro va a 128 BPM?'], ['128']),
    (2, ['Al principio, nadie baila.', 'Todos están en su CABEZA.'], ['cabeza.']),
    (3, ['Un buen DJ no los obliga.', 'ESPERA, ritmo tranquilo.'], ['espera,']),
    (4, ['Cerca de 120:', 'el paso al que CAMINAS.'], ['caminas.']),
    (4, ['Tu cuerpo lo reconoce', 'sin PENSAR.'], ['pensar.']),
    (5, ['Primero se mueve un hombro…', 'y luego TODO lo demás.'], ['todo']),
    (6, ['Dicen que 128 es', 'el ritmo del CORAZÓN.'], ['corazón.']),
    (7, ['Pero es un MITO:', 'en reposo, entre 60 y 100.'], ['mito:', '100.']),
    (8, ['El truco es otro:', 'el DJ SUBE el tempo'], ['sube']),
    (8, ['poco a poco, un poquito', 'más rápido que tu PASO…'], ['paso…']),
    (9, ['…hasta que ya nadie', 'PIENSA.'], ['piensa.']),
    (10, ['¿Y tú, a cuántos', 'BPM te MUEVES?'], ['mueves?']),
]
norm = lambda w: re.sub(r'[¿?¡!.,:;…]', '', w.lower())
NUM_TAIL = {'veintiocho', 'veinte'}
cursor = {k: P[k][0] for k in P}
pages = []
for k, lines, hi in PAGES:
    times = []
    for tok in ' '.join(lines).split():
        i = cursor[k]
        if norm(tok).isdigit():
            times.append(wtime(i, k))
            i += 1
            while i <= P[k][1] and norm(WORDS[i][0]) in NUM_TAIL:
                i += 1
        else:
            for j in range(i, min(i + 4, P[k][1] + 1)):
                if norm(WORDS[j][0]) == norm(tok):
                    i = j
                    break
            else:
                raise KeyError(f'{tok} no está en la frase {k}')
            times.append(wtime(i, k))
            i += 1
        cursor[k] = i
    psec = next(sid for kk, sid, _ in PLACE if kk == k)
    pages.append({'lines': lines, 'hi': hi, 'times': times, 'sec': psec, 't0': max(times[0] - 0.3, sec[psec]['t0']) if times[0] - 0.3 - sec[psec]['t0'] > 0.6 else sec[psec]['t0']})

# ---------------------------------------------------------------- cámara (beats globales)
PATH = [
    (0, 540, 620, 1.25, 0.02), (8, 540, 660, 1.15, 0.02), (16, 600, 700, 1.12, 0.02), (22, 490, 710, 1.12, 0.025),
    (25, 470, 730, 1.28, 0.025),
    (28, 245, 760, 2.6, 0.04),    # entra el bombo: zoom al oído
    (31, 255, 760, 2.8, 0.04),
    (34.5, 540, 780, 1.0, 0.03),  # se aleja: los pensamientos salen volando
    (37, 540, 1500, 0.85, 0.03), (46, 560, 1640, 0.88, 0.03), (55, 540, 1800, 0.8, 0.03),
    (58, 540, 2000, 1.3, 0.035), (75, 540, 2015, 1.45, 0.035),  # el corazón
    (78, 540, 2700, 0.9, 0.04), (88, 540, 3350, 0.88, 0.045), (94, 540, 4150, 0.85, 0.05),  # baja cada vez más rápido
    (96, 540, 4650, 1.25, 0.09), (97, 540, 4640, 1.1, 0.08), (110, 540, 4560, 1.0, 0.08),  # drop: el piso
    (113, 540, 4300, 0.8, 0.06), (118, 540, 3000, 0.4, 0.04), (124, 540, 2450, 0.3, 0.03), (128, 540, 2400, 0.28, 0.03),
]
PATH = [{'b': b, 'x': x, 'y': y, 's': s, 'punch': p} for b, x, y, s, p in PATH]
S = lambda sid: sec[sid]['b0']
BODY = {
    'gancho': {'thoughts': True, 'move': [0, 0]},
    'cabeza': {'thoughts': True, 'move': [0, 0]},
    'espera': {'thoughts': True, 'move': [0, 0]},
    'oido': {'thoughts': True, 'waves': True, 'blowBeat': S('oido') + 3.6, 'move': [0, 0.45], 'moveRange': [S('oido'), S('hombros')]},
    'hombros': {'waves': True, 'move': [0.45, 0.75], 'moveRange': [S('hombros'), S('corazon')]},
    'corazon': {'move': [0.75, 0.75], 'heartBpm': 128, 'heartTag': '¿128?'},
    'mito': {'move': [0.75, 0.75], 'heartBpm': 72, 'heartTag': 'CORAZÓN 72', 'musicTag': True},
    'cadera': {'move': [0.75, 1], 'moveRange': [S('cadera'), S('drop')]},
    'drop': {'move': [1, 1], 'drop': 1, 'crowd': True},
    'pista': {'move': [1, 1], 'drop': 1, 'crowd': True},
}
mito_t = wtime(widx('mito', P[7][0]), 7)

# ---------------------------------------------------------------- escenas: cortes en secciones y subtítulos
cuts = sorted({round(v['t0'] * FPS) for v in sec.values()} | {round(max(0, p['t0']) * FPS) for p in pages} | {round(TOTAL * FPS)})
scenes = []
for f0, f1 in zip(cuts, cuts[1:]):
    t0, t1 = f0 / FPS, f1 / FPS
    sid = next(k for k, v in sec.items() if v['t0'] - 1e-6 <= t0 + 0.5 / FPS < v['t1'])
    page = next((p for p in reversed(pages) if p['sec'] == sid and p['t0'] <= t0 + 0.5 / FPS), None)
    layers = [
        {'type': 'body', 'x': 540, 'y': 960, 'path': PATH, **BODY[sid]},
        {'type': 'bpm', 'x': 470, 'y': 430, 'size': 190, 'label': sec[sid]['label'], 'card': True},
    ]
    if sid == 'mito':
        layers.append({'type': 'label', 'x': 560, 'y': 590, 'text': 'MITO', 'variant': 'stamp', 'size': 130, 'rotate': -12,
                       'color': PINK, 'enter': 'stamp', 'at': round(max(0, mito_t - t0), 3), 'z': 20})
    sc = {'id': f'{sid}-{len(scenes)}', 'duration': round((f1 - f0) / FPS, 6), 'bg': {'type': 'paper', 'color': PAPER},
          'transition': 'cut', 'layers': layers}
    if page:
        sc['beatLines'] = {'lines': page['lines'], 'hi': page['hi'], 'style': 'riso', 'times': [round(x - t0, 3) for x in page['times']]}
    scenes.append(sc)

# el sello MITO solo en la primera escena de «mito» en que ya toca
seen = False
for sc in scenes:
    for L in list(sc['layers']):
        if L.get('text') == 'MITO':
            if seen:
                L['at'] = 0
                L.pop('enter')
            seen = True

# ---------------------------------------------------------------- voz: frases colocadas en su lugar
vsrc = TMP / 'voz.wav'
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(FUENTE / 'voz-jorge.mp3'), '-ac', '1', '-ar', str(SR), str(vsrc)], check=True)
v, _ = sf.read(vsrc)
voice = np.zeros(int(round(TOTAL * SR)) + SR)
for k, (i0, i1) in P.items():
    a = max(0.0, WORDS[i0][1] - 0.06)
    nxt = WORDS[i1 + 1][1] - 0.03 if i1 + 1 < len(WORDS) else len(v) / SR
    e = min(WORDS[i1][2] + 0.22, nxt)
    seg = v[int(a * SR):int(e * SR)].copy()
    fl = int(0.012 * SR)
    seg[:fl] *= np.linspace(0, 1, fl)
    seg[-fl * 4:] *= np.linspace(1, 0, fl * 4)
    p0 = int(round((start[k] - (WORDS[i0][1] - a)) * SR))
    voice[p0:p0 + len(seg)] += seg
voice = voice[:int(round(TOTAL * SR))]

# ---------------------------------------------------------------- música: reacomodo, filtro «en la cabeza», tempo
SRC_BPM, SRC_PHASE = 127.99, 0.036
RUNS = [(9, 14), (22, 18)]
assert sum(n for _, n in RUNS) * 4 == BEATS
PRE, XF = 0.012, 0.024
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(FUENTE / 'elevenlabs-a.mp3'), '-ar', str(SR), str(TMP / 'src.wav')], check=True)
src, _ = sf.read(TMP / 'src.wav', always_2d=True)
p = 60 / SRC_BPM
s_of = lambda b: SRC_PHASE + b * p
pieces = []
for i, (bar, n) in enumerate(RUNS):
    a = s_of(bar * 4) - (PRE + XF / 2 if i else 0)
    e = s_of((bar + n) * 4) - (PRE - XF / 2 if i < len(RUNS) - 1 else 0)
    pieces.append(src[int(round(a * SR)):int(round(e * SR))])
xf = int(round(XF * SR))
fade = np.sin(np.linspace(0, np.pi / 2, xf))[:, None]
c = pieces[0]
for q in pieces[1:]:
    c = np.concatenate([c[:-xf], c[-xf:] * fade[::-1] + q[:xf] * fade, q[xf:]])
KICK = S('oido')  # el bombo entra con el zoom al oído
f, tt, Z = stft(c.T, fs=SR, nperseg=4096, noverlap=3072)
bt = tt / p
fc = 800 * (3200 / 800) ** np.clip(bt / (KICK - 0.5), 0, 1)
mask = 1 / (1 + (f[:, None] / fc[None, :]) ** 4)
ok = np.clip((bt - (KICK - 0.2)) / 0.2, 0, 1)
mask = mask * (1 - ok) * 1.9 + ok  # la intro (sin bombo) es muy bajita: +5.5 dB
_, y = istft(Z * mask[None], fs=SR, nperseg=4096, noverlap=3072)
c = y.T[:len(c)]
sf.write(TMP / 'arr.wav', c, SR, subtype='FLOAT')
T = [time_of(k) for k in range(BEATS + 1)]
with open(TMP / 'map.txt', 'w') as fh:
    for k in range(1, BEATS):
        fh.write(f"{int(round(k * p * SR))} {int(round(T[k] * SR))}\n")
subprocess.run(['rubberband', '-3', '-q', '--timemap', str(TMP / 'map.txt'), '-D', f'{TOTAL:.6f}', str(TMP / 'arr.wav'), str(TMP / 'warp.wav')], check=True)
m, _ = sf.read(TMP / 'warp.wav', always_2d=True)
n = len(voice)
m = np.pad(m, ((0, max(0, n - len(m))), (0, 0)))[:n]


# ---------------------------------------------------------------- mezcla
def lufs(x):
    sf.write(TMP / 'l.wav', x, SR, subtype='FLOAT')
    r = subprocess.run(['ffmpeg', '-i', str(TMP / 'l.wav'), '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', r)[-1])


m *= 10 ** ((-16 - lufs(m)) / 20)
voice *= 10 ** ((-14.5 - lufs(voice)) / 20)
# envolvente de la voz → la música baja 6 dB (entra en 60 ms, regresa en 350 ms)
hop = int(0.01 * SR)
rms = np.sqrt(np.maximum(0, uniform_filter1d(voice ** 2, hop * 3)))[::hop]
on = (20 * np.log10(rms + 1e-9) > -50).astype(float)
on = maximum_filter1d(on, 25)  # aguanta 250 ms en las pausas cortas
env = np.zeros_like(on)
for i in range(1, len(on)):
    k = 1 - np.exp(-1 / (6 if on[i] > env[i - 1] else 35))
    env[i] = env[i - 1] + (on[i] - env[i - 1]) * k
g = 1 - (1 - 10 ** (-6 / 20)) * np.interp(np.arange(n) / hop, np.arange(len(env)), env)
mix = m * g[:, None] + voice[:, None]
fo = int(0.03 * SR)
mix[-fo:] *= np.linspace(1, 0, fo)[:, None]
WORK = ROOT / 'out/regla-128'
sf.write(WORK / 'voz-mezcla.wav', mix, SR, subtype='FLOAT')
sf.write(WORK / 'voz-sola.wav', voice, SR, subtype='FLOAT')


def loud(path):
    r = subprocess.run(['ffmpeg', '-i', str(path), '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', r)[-1]), float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', r)[-1])


i, tp = loud(WORK / 'voz-mezcla.wav')
OUT = ROOT / 'public/audio/regla-128-voz.wav'
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(WORK / 'voz-mezcla.wav'), '-af',
                f'aresample=192000,volume={-14 - i:.2f}dB,alimiter=limit=0.85:attack=1:release=40:level=0,aresample=44100',
                '-c:a', 'pcm_s16le', str(OUT)], check=True)

video = {'title': 'La regla de los 128', 'fps': FPS, 'bpm': 118, 'tempo': tempo, 'sfx': False, 'grain': 0.1,
         'music': 'audio/regla-128-voz.wav', 'musicVolume': 1, 'scenes': scenes}
(ROOT / 'videos/regla-128-voz.json').write_text(json.dumps(video, ensure_ascii=False, indent=1) + '\n')
print(f'{len(scenes)} escenas, {TOTAL:.2f} s, audio {loud(OUT)}')
for sid, v_ in sec.items():
    print(f"  {sid:8} {v_['t0']:6.2f}–{v_['t1']:6.2f}  beats {v_['b0']}–{v_['b1']}")
for k in P:
    print(f'  frase {k:2}: {start[k]:6.2f}–{start[k] + plen[k]:6.2f}')

# ---------------------------------------------------------------- portada (9:16; todo dentro del recorte 3:4, y = 240–1680)
cover = {
    'title': 'La regla de los 128 · portada', 'fps': FPS, 'bpm': 128, 'sfx': False, 'grain': 0.1,
    'scenes': [{
        'id': 'portada', 'duration': 2, 'bg': {'type': 'paper', 'color': PAPER}, 'transition': 'cut',
        'layers': [
            {'type': 'body', 'x': 540, 'y': 960, 'path': [{'b': 0, 'x': 540, 'y': 400, 's': 0.95, 'punch': 0}],
             'thoughts': True, 'move': [0, 0]},
            {'type': 'bpm', 'x': 450, 'y': 640, 'size': 230, 'card': True},
        ],
        'words': [{'text': '¿POR QUÉ', 'at': 0, 'x': 470, 'y': 335, 'size': 118, 'color': '#2756c9', 'rotate': -2},
                  {'text': '?', 'at': 0, 'x': 870, 'y': 560, 'size': 230, 'color': PINK, 'rotate': 8}],
    }],
}
(ROOT / 'videos/regla-128-voz.portada.json').write_text(json.dumps(cover, ensure_ascii=False, indent=1) + '\n')
