"""«La subida infinita» (tono de Shepard): genera videos/subida-infinita.json.

Una escalera de caracol de teclas de piano: cada escalón es un semitono y cada vuelta una octava. La escalera
gira (u = octavas subidas) y el escalador sube un escalón por beat sin salir de enfrente. La cámara sigue al
escalador (g = u) o se queda quieta (g fija) para que se vea cómo suben las copias, una octava arriba y abajo,
dentro de la campana de volumen: la de arriba se apaga y abajo entra otra.

Sin voz todavía: los tiempos de las frases son estimados (2.6 palabras/s). Con la voz se reemplazan por los
de scripts/alinear-voz.py.
"""
import json, math, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent
FPS = 30
BPM = 124
PAPER, PINK, BLUE = '#f2ecdf', '#ff4f9a', '#2756c9'
BAR = 4 * 60 / BPM

# ---------------------------------------------------------------- secciones (compases)
#  id, compases, semitonos por beat al inicio y al final, cámara sigue (0–1) al inicio y al final
SECTIONS = [
    ('gancho',   2, 1, 1, 1, 1),
    ('escucha',  3, 1, 1, 1, 1),
    ('shepard',  4, 1, 1, 1, 1),
    ('notas',    4, 1, 1, 0, 0),
    ('orillas',  3, 1, 1, 0, 0),
    ('relevo',   3, 1, 1, 0, 0),
    ('oido',     3, 1, 1, 0, 0),
    ('tension',  4, 1, 7, 0, 1),
    ('drop',     4, 2, 2, 1, 1),  # el riser ya no suena: la escalera gira por gusto y todos corren
    ('final',    2, 1, 1, 1, 1),
]
sec, b0 = {}, 0
for sid, bars, r0, r1, w0, w1 in SECTIONS:
    sec[sid] = {'b0': b0, 'b1': b0 + 4 * bars, 'r': (r0, r1), 'w': (w0, w1), 't0': b0 * 60 / BPM, 't1': (b0 + 4 * bars) * 60 / BPM}
    b0 += 4 * bars
BEATS = b0
TOTAL = BEATS * 60 / BPM


def rate_w(b):
    for s in sec.values():
        if s['b0'] <= b < s['b1']:
            k = (b - s['b0']) / (s['b1'] - s['b0'])
            r = s['r'][0] + (s['r'][1] - s['r'][0]) * k * k  # acelera cada vez más
            w = s['w'][0] + (s['w'][1] - s['w'][0]) * min(1, k * 2)
            return r / 12, w
    return 1 / 12, 1


# u y g integrados a 1/64 de beat; al pasar de seguir a quedarse quieta, la cámara frena en dos beats
DB = 1 / 64
U, G = [0.0], [0.0]
wf = 1.0
for i in range(int(BEATS / DB) + 8 * 64):
    b = i * DB
    r, w = rate_w(b)
    wf += (w - wf) * min(1, DB / 0.6)  # suaviza el freno/arranque
    U.append(U[-1] + r * DB)
    G.append(G[-1] + r * wf * DB)
at = lambda arr, b: arr[min(len(arr) - 1, max(0, int(round(b / DB))))]


def track(bA, bB):
    rows, b = [], math.floor(bA * 4) / 4
    while b <= bB + 0.25:
        rows.append([round(b, 2), round(at(U, b), 5), round(at(G, b), 5)])
        b += 0.25
    return rows


# campana: con la cámara quieta, frac(g + bellAt) = 0.5 cuadra lo que se ve con lo que suena
G_FROZEN = at(G, sec['orillas']['b0'])
BELL_AT = ((0.5 - G_FROZEN + 0.5) % 1) - 0.5
assert abs(at(G, sec['oido']['b1']) - G_FROZEN) < 1e-6

# ---------------------------------------------------------------- guion (lo que dirá la voz)
SCRIPT = [
    (1, 'gancho',  0.15, '¿Por qué esta subida parece no terminar nunca?'),
    (2, 'escucha', 0.1,  'Escucha: sube… y sube… y nunca llega arriba.'),
    (3, 'shepard', 0.2,  'Es una ilusión: el tono de Shepard. La publicó el psicólogo Roger Shepard en mil novecientos sesenta y cuatro.'),
    (4, 'notas',   0.2,  'El truco: no es una sola nota. Son varias a la vez, separadas por octavas… y todas suben.'),
    (5, 'orillas', 0.2,  'Las de en medio suenan fuerte. Las de las orillas, casi nada.'),
    (6, 'relevo',  0.2,  'Cuando la más aguda se apaga, abajo entra otra, tan bajita que no la notas.'),
    (7, 'oido',    0.2,  'Tu oído oye que todo sube… pero el conjunto nunca cambia de lugar.'),
    (8, 'tension', 0.2,  'Por eso en la electrónica se usa para estirar la tensión antes del drop…'),
    (9, 'final',   0.3,  'Vuelve al inicio… sigue subiendo.'),
]
PAGES = [
    (1, ['¿Por qué esta subida', 'parece no terminar NUNCA?'], ['nunca?']),
    (2, ['Escucha: sube… y sube…', 'y nunca llega ARRIBA.'], ['arriba.']),
    (3, ['Es una ilusión:', 'el tono de SHEPARD.'], ['shepard.']),
    (3, ['La publicó el psicólogo', 'Roger Shepard en 1964.'], ['1964.']),
    (4, ['El truco: no es', 'una sola NOTA.'], ['nota.']),
    (4, ['Son varias a la vez, separadas', 'por OCTAVAS… y todas suben.'], ['octavas…']),
    (5, ['Las de en medio suenan FUERTE.', 'Las de las orillas, casi nada.'], ['fuerte.']),
    (6, ['Cuando la más aguda', 'se APAGA,'], ['apaga,']),
    (6, ['abajo ENTRA otra, tan', 'bajita que no la notas.'], ['entra']),
    (7, ['Tu oído oye que todo SUBE…', 'pero el conjunto nunca'], ['sube…']),
    (7, ['cambia de LUGAR.'], ['lugar.']),
    (8, ['Por eso en la electrónica se usa', 'para estirar la TENSIÓN'], ['tensión']),
    (8, ['antes del DROP…'], ['drop…']),
    (9, ['Vuelve al inicio…', 'sigue SUBIENDO.'], ['subiendo.']),
]
WORDS = json.load(open(ROOT / 'videos/subida-infinita.words.json'))  # [palabra, inicio, fin] en la toma de voz
norm = lambda w: re.sub(r'[¿?¡!.,:;…]', '', w.lower())
# frases: primera y última palabra en la toma (en orden)
bounds, i = {}, 0
for k, sid, at0, text in SCRIPT:
    n = len(text.replace('…', ' ').split())
    bounds[k] = (i, i + n - 1)
    assert norm(WORDS[i][0]) == norm(text.split()[0]), (k, WORDS[i][0])
    i += n
assert i == len(WORDS), (i, len(WORDS))
plen = {k: WORDS[i1][2] - WORDS[i0][1] for k, (i0, i1) in bounds.items()}
start = {}
for k, sid, at0, text in SCRIPT:
    start[k] = sec[sid]['t0'] + at0
    assert start[k] + plen[k] <= sec[sid]['t1'] + 0.01, f'la frase {k} ({plen[k]:.1f} s) no cabe en {sid}'
sid_of = {k: sid for k, sid, _, _ in SCRIPT}
wtime = lambda i, k: WORDS[i][1] - WORDS[bounds[k][0]][1] + start[k]  # voz → video
cursor = {k: bounds[k][0] for k in bounds}
pages = []
for k, lines, hi in PAGES:
    times = []
    for tok in ' '.join(lines).split():
        i = cursor[k]
        if norm(tok) == '1964':  # se dice «mil novecientos sesenta y cuatro»
            assert norm(WORDS[i][0]) == 'mil'
            times.append(wtime(i, k))
            cursor[k] = i + 5
            continue
        assert norm(WORDS[i][0]) == norm(tok), (k, tok, WORDS[i][0])
        times.append(wtime(i, k))
        cursor[k] = i + 1
    s = sid_of[k]
    t0 = times[0] - 0.3 if times[0] - 0.3 - sec[s]['t0'] > 0.6 else sec[s]['t0']
    pages.append({'lines': lines, 'hi': hi, 'times': times, 'sec': s, 't0': t0})

# ---------------------------------------------------------------- cámara (beats globales, mundo)
S = lambda sid: sec[sid]['b0']
# el escalador (k = 0) tiene los pies en y ≈ 1030 y la cabeza en ≈ 850 mientras la cámara lo sigue
CAM = [
    (0, 600, 860, 1.7, 0.03), (6, 560, 880, 1.25, 0.03),                        # gancho: de cerca a la escalera
    (S('escucha') + 2, 540, 760, 0.82, 0.03), (S('escucha') + 11, 540, 700, 0.75, 0.03),  # se ve la cima que nunca llega
    (S('shepard') + 1, 560, 880, 1.55, 0.035), (S('shepard') + 12, 560, 870, 1.65, 0.035),
    (S('notas') + 1, 540, 760, 0.85, 0.03), (S('notas') + 8, 560, 640, 0.62, 0.03), (S('notas') + 15, 560, 600, 0.58, 0.03),
    (S('orillas') + 10, 560, 640, 0.52, 0.03),
    (S('relevo') + 2, 560, 260, 0.72, 0.03), (S('relevo') + 5, 560, 280, 0.72, 0.03),     # arriba: la que se apaga
    (S('relevo') + 7.5, 560, 1250, 0.72, 0.03), (S('relevo') + 11, 560, 1250, 0.72, 0.03),  # abajo: la que entra
    (S('oido') + 2, 470, 700, 0.55, 0.03), (S('oido') + 11, 470, 680, 0.55, 0.03),
    (S('tension') + 6, 560, 800, 0.9, 0.04), (S('tension') + 15.5, 560, 880, 1.5, 0.06),   # se acerca, cada vez más rápido
    (S('drop') + 0.5, 540, 800, 0.95, 0.12), (S('drop') + 8, 540, 650, 0.62, 0.1), (S('drop') + 15, 540, 520, 0.5, 0.09),
    (S('final') + 3, 600, 860, 1.6, 0.03), (S('final') + 8, 600, 860, 1.7, 0.03),           # regresa al cuadro del inicio
]
CAM = [{'b': b, 'x': x, 'y': y, 's': s, 'punch': p} for b, x, y, s, p in CAM]
LAYER = {
    'gancho': {'goal': True},
    'escucha': {'goal': True},
    'shepard': {},
    'notas': {'copies': 1, 'copiesAt': S('notas') + 4, 'freqs': True, 'octave': True},
    'orillas': {'copies': 1, 'bell': 1, 'freqs': True},
    'relevo': {'copies': 1, 'bell': 1, 'handoff': True},
    'oido': {'copies': 1, 'bell': 1, 'ear': True},
    'tension': {'copies': 1},
    'drop': {'copies': 1, 'drop': 1},
    'final': {'goal': True},
}
shep_t = sec['shepard']['t0'] + 2.0 + 0.2

# ---------------------------------------------------------------- escenas: cortes en secciones y subtítulos
cuts = sorted({round(v['t0'] * FPS) for v in sec.values()} | {round(max(0, p['t0']) * FPS) for p in pages} | {round(TOTAL * FPS)})
scenes = []
for f0, f1 in zip(cuts, cuts[1:]):
    t0, t1 = f0 / FPS, f1 / FPS
    sid = next(k for k, v in sec.items() if v['t0'] - 1e-6 <= t0 + 0.5 / FPS < v['t1'])
    page = next((p for p in reversed(pages) if p['sec'] == sid and p['t0'] <= t0 + 0.5 / FPS), None)
    bA, bB = t0 * BPM / 60 - 1, t1 * BPM / 60 + 1
    lay = {'type': 'shepard', 'x': 540, 'y': 960, 'track': track(bA, bB), 'cam': CAM, 'bellAt': round(BELL_AT, 5), **LAYER[sid]}
    if sid == 'tension':
        lay['bell'] = 0
    layers = [lay]
    if sid == 'shepard':
        layers.append({'type': 'label', 'x': 540, 'y': 360, 'text': 'TONO DE SHEPARD', 'variant': 'stamp', 'size': 52, 'rotate': -6,
                       'color': PINK, 'enter': 'stamp', 'at': round(max(0, shep_t - t0), 3), 'z': 20})
    sc = {'id': f'{sid}-{len(scenes)}', 'duration': round((f1 - f0) / FPS, 6), 'bg': {'type': 'paper', 'color': PAPER},
          'transition': 'cut', 'layers': layers}
    if page:
        sc['beatLines'] = {'lines': page['lines'], 'hi': page['hi'], 'style': 'riso', 'times': [round(x - t0, 3) for x in page['times']]}
    scenes.append(sc)
seen = False
for sc in scenes:
    for L in sc['layers']:
        if L.get('text') == 'TONO DE SHEPARD':
            if seen:
                L['at'] = 0
                L.pop('enter')
            seen = True

video = {'title': 'La subida infinita', 'fps': FPS, 'bpm': BPM, 'sfx': False, 'grain': 0.1, 'scenes': scenes}
(ROOT / 'videos/subida-infinita.json').write_text(json.dumps(video, ensure_ascii=False, indent=1) + '\n')
print(f'{len(scenes)} escenas, {TOTAL:.2f} s, campana en {BELL_AT:+.3f}')
for sid, v in sec.items():
    print(f"  {sid:8} {v['t0']:6.2f}–{v['t1']:6.2f}  beats {v['b0']}–{v['b1']}")
for k in start:
    print(f'  frase {k}: {start[k]:6.2f}–{start[k] + plen[k]:6.2f} ({sid_of[k]})')

# ---------------------------------------------------------------- el riser de Shepard (sintetizado, cuadra con la escalera)
import numpy as np, soundfile as sf
SR = 44100
WORK = ROOT / 'out/subida-infinita'
WORK.mkdir(parents=True, exist_ok=True)
SIGMA, FC, CENTER = 1.15, 740.0, 4.5  # igual que bellGain y freqC en Shepard.tsx
n = int(round(TOTAL * SR))
tb = np.arange(n) / SR * BPM / 60  # beat de cada muestra
u = np.interp(tb, np.arange(len(U)) * DB, U)
rate = np.interp(tb, np.arange(len(U) - 1) * DB, np.diff(U) / DB) * 12  # semitonos por beat
# escalonado: un semitono por beat, con un glide corto antes del beat (cuando el escalador cae en el escalón)
step = np.clip((rate - 1.2) / 0.8, 0, 1)  # 0 = escalonado, 1 = continuo (en la tensión)
q = 12 * u
f = q - np.floor(q)
e = np.clip((f - 0.86) / 0.14, 0, 1)
us = (np.floor(q) + e * e * (3 - 2 * e)) / 12
upitch = us * (1 - step) + u * step
lo, hi = int(np.floor(CENTER - upitch.max() - 4)), int(np.ceil(CENTER + 4))
riser = np.zeros(n)
for k in range(lo, hi + 1):
    m = k + upitch - CENTER
    amp = np.exp(-0.5 * (m / SIGMA) ** 2)
    if amp.max() < 1e-3:
        continue
    fr = FC * 2 ** m
    amp[fr > 12000] = 0
    for det in (-0.0025, 0.0025):  # dos voces un poco desafinadas: coro
        ph = 2 * np.pi * np.cumsum(fr * (1 + det)) / SR
        riser += amp * (np.sin(ph) + 0.18 * np.sin(2 * ph))
# pulso en cada beat mientras va escalonado; en la tensión, sostenido y creciendo
pulse = 0.62 + 0.38 * np.exp(-(tb % 1) * 3.5)
env = pulse * (1 - step) + step
LEVEL = {'gancho': (1, 1), 'escucha': (1, 1), 'shepard': (0.8, 0.8), 'notas': (0.9, 0.9), 'orillas': (0.9, 0.9), 'relevo': (0.9, 0.9),
         'oido': (0.9, 0.9), 'tension': (0.9, 1.5), 'drop': (0, 0), 'final': (0.75, 0.75)}
lev = np.zeros(n)
for sid, v in sec.items():
    a, z = int(v['t0'] * SR), int(v['t1'] * SR)
    lev[a:z] = np.linspace(*LEVEL[sid], z - a)
lev = np.convolve(lev, np.ones(441) / 441, mode='same')  # sin clics en los cambios
riser *= env * lev
riser /= np.abs(riser).max() + 1e-9
sf.write(WORK / 'riser.wav', riser * 0.8, SR, subtype='FLOAT')

# ---------------------------------------------------------------- voz: cada frase en su lugar
import re as _re, subprocess, tempfile
from scipy.signal import stft, istft
from scipy.ndimage import maximum_filter1d, uniform_filter1d
FUENTE = WORK / 'fuente'
TMP = pathlib.Path(tempfile.mkdtemp())
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(FUENTE / 'voz-jorge.mp3'), '-ac', '1', '-ar', str(SR), str(TMP / 'voz.wav')], check=True)
v, _ = sf.read(TMP / 'voz.wav')
voice = np.zeros(n + SR)
for k, (i0, i1) in bounds.items():
    a = max(0.0, WORDS[i0][1] - 0.06)
    nxt = WORDS[i1 + 1][1] - 0.03 if i1 + 1 < len(WORDS) else len(v) / SR
    e = min(WORDS[i1][2] + 0.25, nxt)
    seg = v[int(a * SR):int(e * SR)].copy()
    fl = int(0.012 * SR)
    seg[:fl] *= np.linspace(0, 1, fl)
    seg[-fl * 4:] *= np.linspace(1, 0, fl * 4)
    p0 = int(round((start[k] - (WORDS[i0][1] - a)) * SR))
    voice[p0:p0 + len(seg)] += seg
voice = voice[:n]

# ---------------------------------------------------------------- música: ElevenLabs Music (124.00 BPM, beat 0 en 0.040 s)
# intro (gancho + escucha) sin bombo ni bajo; el bombo entra con «tono de Shepard»; en la tensión el filtro se lo
# lleva y queda el riser solo; drop con la parte más pesada; el final vuelve a filtrarse para empatar con el inicio.
SRC_PHASE = 0.040
RUNS = [(0, 22), (26, 4), (34, 6)]  # (compás de la fuente, compases)
assert sum(k for _, k in RUNS) * 4 == BEATS
PRE, XF = 0.012, 0.024
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(FUENTE / 'elevenlabs-a.mp3'), '-ar', str(SR), str(TMP / 'src.wav')], check=True)
src, _ = sf.read(TMP / 'src.wav', always_2d=True)
pb = 60 / BPM
s_of = lambda b: SRC_PHASE + b * pb
pieces = []
for i, (bar, k) in enumerate(RUNS):
    a = s_of(bar * 4) - (PRE + XF / 2 if i else 0)
    e = s_of((bar + k) * 4) - (PRE - XF / 2 if i < len(RUNS) - 1 else 0)
    pieces.append(src[int(round(a * SR)):int(round(e * SR))])
xf = int(round(XF * SR))
fade = np.sin(np.linspace(0, np.pi / 2, xf))[:, None]
c = pieces[0]
for q_ in pieces[1:]:
    c = np.concatenate([c[:-xf], c[-xf:] * fade[::-1] + q_[:xf] * fade, q_[xf:]])
# pasa-altos que cambia con el beat (Hz; 20 = abierto)
HP = [(0, 320), (S('shepard') - 0.5, 320), (S('shepard'), 20), (S('tension'), 20), (S('tension') + 8, 260),
      (S('drop') - 1, 1800), (S('drop') - 0.02, 1800), (S('drop'), 20), (S('final'), 20), (BEATS, 320)]
fr_, tt_, Z = stft(c.T, fs=SR, nperseg=4096, noverlap=3072)
bt_ = tt_ / pb
fc = np.exp(np.interp(bt_, [h[0] for h in HP], [np.log(h[1]) for h in HP]))
mask = 1 / (1 + (fc[None, :] / np.maximum(fr_[:, None], 1)) ** 4)
_, y_ = istft(Z * mask[None], fs=SR, nperseg=4096, noverlap=3072)
c = y_.T[:len(c)]
# el último medio beat antes del drop, en silencio (el riser también se corta ahí)
gap = np.ones(len(c))
g0, g1 = int((S('drop') - 0.5) * pb * SR), int(S('drop') * pb * SR - 0.004 * SR)
gap[g0:g1] = 0
gap = np.convolve(gap, np.ones(220) / 220, mode='same')
m = np.pad(c * gap[:, None], ((0, max(0, n - len(c))), (0, 0)))[:n]
r_ = riser.copy()
r_[g0:g1] = 0


# ---------------------------------------------------------------- mezcla
def lufs(x):
    sf.write(TMP / 'l.wav', x, SR, subtype='FLOAT')
    r = subprocess.run(['ffmpeg', '-i', str(TMP / 'l.wav'), '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(_re.findall(r'I:\s+(-?[\d.]+) LUFS', r)[-1])


m *= 10 ** ((-17 - lufs(m)) / 20)
r_ *= 10 ** ((-19 - lufs(r_)) / 20)
voice *= 10 ** ((-14.5 - lufs(voice)) / 20)
bed = m + r_[:, None]
hop = int(0.01 * SR)
rms = np.sqrt(np.maximum(0, uniform_filter1d(voice ** 2, hop * 3)))[::hop]
on = maximum_filter1d((20 * np.log10(rms + 1e-9) > -50).astype(float), 25)
env_ = np.zeros_like(on)
for i in range(1, len(on)):
    k = 1 - np.exp(-1 / (6 if on[i] > env_[i - 1] else 35))
    env_[i] = env_[i - 1] + (on[i] - env_[i - 1]) * k
gd = 1 - (1 - 10 ** (-8 / 20)) * np.interp(np.arange(n) / hop, np.arange(len(env_)), env_)
mix = bed * gd[:, None] + voice[:, None]
fo = int(0.03 * SR)
mix[-fo:] *= np.linspace(1, 0, fo)[:, None]
sf.write(WORK / 'mezcla.wav', mix, SR, subtype='FLOAT')
sf.write(WORK / 'voz-sola.wav', voice, SR, subtype='FLOAT')
sf.write(WORK / 'cama.wav', bed, SR, subtype='FLOAT')


def loud(path):
    r = subprocess.run(['ffmpeg', '-i', str(path), '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(_re.findall(r'I:\s+(-?[\d.]+) LUFS', r)[-1]), float(_re.findall(r'Peak:\s+(-?[\d.]+) dBFS', r)[-1])


i_, tp_ = loud(WORK / 'mezcla.wav')
OUT = ROOT / 'public/audio/subida-infinita.wav'
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(WORK / 'mezcla.wav'), '-af',
                f'aresample=192000,volume={-14 - i_:.2f}dB,alimiter=limit=0.85:attack=1:release=40:level=0,aresample=44100',
                '-c:a', 'pcm_s16le', str(OUT)], check=True)
video['music'] = 'audio/subida-infinita.wav'
video['musicVolume'] = 1
(ROOT / 'videos/subida-infinita.json').write_text(json.dumps(video, ensure_ascii=False, indent=1) + '\n')
print('audio', loud(OUT))
