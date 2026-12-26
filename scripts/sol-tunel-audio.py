#!/usr/bin/env python3
"""Sonido de videos/sol-tunel.json, todo sintetizado aquí (sin licencias de terceros).
Música propia en tres mundos: patio (cuerdas pulsadas en mayor), centro clásico (madera y bajo en menor) y centro cuántico (cristal con eco),
más los efectos, amarrados a las palabras. También nivela la voz. Uso: python3 scripts/sol-tunel-audio.py  ->  public/audio/sol-tunel*.mp3
"""
import json, re, subprocess
import numpy as np

src = open('scripts/sonido-neon.py').read()
cut = src.index('def guardar'); sn = {'__file__': 'scripts/sonido-neon.py'}; exec(src[:cut], sn)
SR, t, band, barrido, grave = sn['SR'], sn['t'], sn['band'], sn['barrido'], sn['grave']
W = json.load(open('videos/sol-tunel.words.json'))
say = lambda w, n=1: [a for x, a, _ in W if re.sub(r'\W', '', x).lower() == w][n - 1]
END = 41.4
N = int(END * SR)
rng = np.random.default_rng(29)
music, fx = np.zeros((N, 2)), np.zeros((N, 2))
hz = lambda m: 440 * 2 ** ((m - 69) / 12)

def put(bus, at, x, db=0.0, pan=0.0):
    i = int(at * SR)
    if i < 0: x, i = x[-i:], 0
    x = x[:max(0, N - i)] * 10 ** (db / 20)
    bus[i:i + len(x), 0] += x * np.cos((pan + 1) * np.pi / 4)
    bus[i:i + len(x), 1] += x * np.sin((pan + 1) * np.pi / 4)

def cuerda(m, d=1.1):
    """cuerda pulsada (Karplus-Strong)"""
    p = int(SR / hz(m)); b = band(rng.uniform(-1, 1, p), 80, 4200); out = np.zeros(int(d * SR))
    for i in range(0, len(out), p):
        k = min(p, len(out) - i); out[i:i + k] = b[:k]; b = 0.5 * (b + np.roll(b, 1)) * 0.994
    return out / (np.abs(out).max() + 1e-9) * np.minimum(1, np.arange(len(out))[::-1] / (0.05 * SR))
def madera(m, d=0.35):
    x = t(d); f = hz(m)
    return (np.sin(2 * np.pi * f * x) + 0.35 * np.sin(2 * np.pi * f * 3.93 * x) * np.exp(-x * 40)) * np.exp(-x * 13) * np.minimum(1, x / 0.002)
def cristal(m, d=1.6):
    x = t(d); f = hz(m)
    return (np.sin(2 * np.pi * f * x + 1.6 * np.exp(-x * 5) * np.sin(2 * np.pi * f * 2.76 * x)) * np.exp(-x * 3.2) + 0.25 * np.sin(2 * np.pi * f * 2.003 * x) * np.exp(-x * 5)) * np.minimum(1, x / 0.004)
def bajo(m, d):
    x = t(d); f = hz(m)
    return np.tanh(1.8 * (np.sin(2 * np.pi * f * x) + 0.3 * np.sin(4 * np.pi * f * x))) * np.minimum(1, x / 0.008) * np.minimum(1, (d - x) / 0.05)
def colchon(notes, d, up=0.6, down=0.8):
    x = t(d); s = sum(np.sin(2 * np.pi * hz(m) * k * x + p) / (1 + abs(k - 1) * 200) for m in notes for k, p in ((1, 0), (1.004, 1.1), (0.997, 2.3)))
    return s / len(notes) * np.minimum(1, x / up) * np.minimum(1, (d - x) / down)
def clap():
    x = t(0.18); return band(rng.standard_normal(len(x)), 900, 5200) * np.exp(-x * 30)
def shaker():
    x = t(0.09); return band(rng.standard_normal(len(x)), 5200, 12000) * np.exp(-((x - 0.02) / 0.02) ** 2)
def silbido(d, f0, f1, vib=0.0):
    x = t(d); f = f0 * (f1 / f0) ** (x / d) * (1 + vib * np.sin(2 * np.pi * 7 * x))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * np.minimum(1, x / d)) ** 0.6

# ---- música
B = 60 / 112
def patio(a, b):
    """re mayor, rasgueo de ukulele con melodía corta; empieza y acaba igual para que el video dé la vuelta"""
    ch = [(62, 66, 69, 74), (67, 71, 74, 79), (69, 73, 76, 81), (62, 66, 69, 74)]
    mel = [78, None, 81, 78, 76, None, 74, None, 79, None, 78, 76, 74, None, 76, 78]
    n = 0
    while a + n * B / 2 < b:
        at = a + n * B / 2
        if n % 2 == 0 or n % 8 in (3, 7):
            for j, m in enumerate(ch[n // 4 % 4]): put(music, at + j * 0.012, cuerda(m, 0.55), -17 - (n % 2) * 4, -0.3)
        if mel[n % 16]: put(music, at, cuerda(mel[n % 16] , 0.9), -12, 0.25)
        put(music, at, shaker(), -24 + (n % 2) * 4, 0.5)
        if n % 4 == 0: put(music, at, bajo(ch[n // 4 % 4][0] - 24, 0.4), -17)
        n += 1
brillar, cent, juntarse, repelen, pared = say('brillar'), say('centro'), say('juntarse'), say('repelen'), say('pared')
quince, alc, salida, cuant, onda = say('15'), say('alcanzan'), say('salida'), say('cuántica'), say('onda')
asoma, apar, alla, tunel, cada, prom, anos = say('asoma'), say('aparece'), say('allá'), say('túnel'), say('cada'), say('promedio'), say('años')
tantos, seis, seg, ahora, cara2 = say('tantos'), say('600'), say('segundo'), say('ahora'), say('cara', 2)
patio(0, brillar - 0.05); patio(ahora + 0.35, END - 0.35)
def clasico(a, b, full):
    """re menor, madera saltarina sobre bajo corto"""
    riff = [62, 65, 69, 65, 70, 69, 65, 64]; root = [38, 38, 34, 33]
    n = 0
    while a + n * B / 2 < b:
        at = a + n * B / 2
        put(music, at, madera(riff[n % 8] + (12 if n % 16 > 11 else 0)), -15 - 3 * (n % 2), 0.35 if n % 2 else -0.35)
        if n % 2 == 0: put(music, at, bajo(root[n // 8 % 4], 0.2), -15)
        if full:
            if n % 4 == 0: put(music, at, grave(0.3, 130, 46, 0.09), -12)
            if n % 4 == 2: put(music, at, clap(), -23)
            put(music, at, shaker(), -26, 0.4)
        n += 1
clasico(cent + 0.35, repelen - 0.05, False); clasico(pared + 0.35, alc - 0.02, True)
put(music, repelen + 0.4, colchon([38, 45, 53], pared - repelen + 0.2, 0.3, 0.3), -17)
put(music, alc + 0.9, colchon([38, 44, 50], cuant - alc - 0.8, 0.2, 0.3), -17)
def cuantico(a, b):
    """cristal con eco: modo lidio de fa, sin batería"""
    arp = [77, 84, 83, 88, 79, 86, 84, 91]; n = 0
    while a + n * B / 2 < b:
        at = a + n * B / 2
        for e, g in ((0, 0), (B * 0.75, -7), (B * 1.5, -13)):
            if at + e < b + 0.6: put(music, at + e, cristal(arp[n % 8] - 12 * (n % 16 > 7)), -21 + g, (-1) ** n * (0.5 + e * 0.2))
        n += 1
    k = 0
    while a + k * 4 * B < b:
        put(music, a + k * 4 * B, colchon([[53, 60, 64, 69], [55, 59, 62, 69]][k % 2], min(4.6 * B, b + 0.7 - a - k * 4 * B), 0.5, 0.7), -15); put(music, a + k * 4 * B, bajo([29, 31][k % 2] + 12, min(3.6 * B, b - a - k * 4 * B + 0.1)), -20); k += 1
cuantico(cuant + 0.1, apar - 0.75); cuantico(alla + 0.35, cada - 0.05)
# espera: casi nada, una madera sola cada vez más lenta
at, gap = cada + 0.55, B
for m in (62, 65, 64, 61, 62, 57): put(music, at, madera(m, 0.5), -10); at += gap; gap *= 1.16
# son tantos: todo junto
a = tantos + 0.1; n = 0
while a + n * B / 2 < seg + 0.2:
    at = a + n * B / 2; r = [38, 41, 43, 45][n // 8 % 4]
    put(music, at, madera([74, 77, 81, 77, 86, 81, 77, 76][n % 8]), -17, -0.4); put(music, at, cristal([86, 89, 93, 98][n % 4], 0.6), -24, 0.4)
    put(music, at, bajo(r, 0.22), -15); put(music, at, shaker(), -23, 0.4)
    if n % 2 == 0: put(music, at, grave(0.3, 140, 48, 0.09), -10)
    if n % 4 == 2: put(music, at, clap(), -20)
    n += 1
put(music, tantos, colchon([50, 57, 62, 65], seg - tantos + 0.6, 1.5, 0.5), -17)

# ---- efectos
def ladrillo(k): x = t(0.12); return (grave(0.12, 260 + 40 * k, 120, 0.03) + 0.5 * band(rng.standard_normal(len(x)), 700, 3500) * np.exp(-x * 60))
def golpe(): return grave(0.7, 150, 38, 0.2)
put(fx, say('según') - 0.05, barrido(0.8, 400, 1800, 0.4), -15)
# el Sol se apaga: tono que cae
put(fx, brillar + 0.02, silbido(0.55, 900, 70), -17); put(fx, brillar + 0.12, golpe(), -12); put(fx, brillar + 0.3, silbido(0.28, 700, 1150, 0.02), -20, 0.4)
put(fx, 4.75, barrido(0.95, 200, 5200, 0.7), -11); put(fx, 5.5, golpe(), -10)
for i in range(7): put(fx, juntarse + i * 0.12, madera(74 + i, 0.12), -17, (-1) ** i * 0.5)
put(fx, repelen - 0.35, silbido(0.35, 200, 520, 0.05), -17); put(fx, repelen + 0.03, silbido(0.45, 180, 640, 0.12), -15); put(fx, repelen + 0.03, golpe(), -8)
for i in range(9): put(fx, pared - 0.55 + i * 0.065, ladrillo(i), -16 + i * 0.4, (-1) ** i * 0.3)
put(fx, pared + 0.02, golpe(), -9)
put(fx, quince, barrido(0.9, 150, 1500, 0.75, 1.2), -13)
put(fx, alc - 0.03, silbido(0.45, 220, 760), -17); put(fx, alc + 0.45, golpe(), -11); put(fx, alc + 0.45, ladrillo(3), -14); put(fx, alc + 0.5, silbido(0.45, 700, 150), -19); put(fx, alc + 0.95, golpe(), -11)
for i in range(5): put(fx, alc + 0.35 + i * 0.21, madera(50 + 3 * (i % 3), 0.15), -16, (-1) ** i * 0.7)
put(fx, cuant - 0.75, barrido(0.9, 5000, 300, 0.8), -17)
for i, m in enumerate((65, 72, 77, 81, 84, 88, 93)): put(fx, cuant + i * 0.06, cristal(m, 1.8), -22, -0.8 + i * 0.26)
put(fx, cuant, grave(1.2, 90, 30, 0.4), -14)
put(fx, onda - 0.42, silbido(0.6, 300, 620, 0.09), -20)
put(fx, asoma + 0.02, silbido(0.22, 500, 1250), -18, 0.4); put(fx, asoma + 0.24, cristal(96, 0.7), -17, 0.5); put(fx, asoma + 0.42, cristal(100, 0.7), -19, 0.5)
# «a veces…»: todo se detiene, un hilo sube y ¡pop!
put(fx, apar - 0.85, silbido(0.85, 300, 1500, 0.01), -21)
x = t(0.09); put(fx, apar - 0.02, np.sin(2 * np.pi * np.cumsum(300 + 1100 * (x / 0.09) ** 2) / SR) * np.exp(-x * 14), -8, 0.3)
put(fx, alla - 0.02, golpe(), -8); put(fx, alla, barrido(1.6, 4500, 500, 0.04, 1.1), -19)
for i, m in enumerate((74, 78, 81, 86, 90)): put(fx, alla + i * 0.035, cristal(m, 1.9), -22, -0.6 + i * 0.3)
for i in range(7): put(fx, tunel - 0.55 + i * 0.095, cristal(72 + 2 * i, 0.4), -21, -0.7 + i * 0.2)
put(fx, cada - 0.15, barrido(0.75, 900, 250, 0.45), -9)
put(fx, prom + 0.2, colchon([98, 105], anos - prom + 0.3, 1.4, 0.2), -27)
put(fx, tantos - 0.35, barrido(1.2, 250, 3500, 0.65), -9)
for i in range(26): put(fx, tantos + 0.1 + i * 0.19 + rng.uniform(0, 0.06), cristal(int(rng.choice([86, 90, 93, 98, 102])), 0.5), -26 + rng.uniform(-3, 2), rng.uniform(-0.9, 0.9))
put(fx, seis - 0.1, barrido(0.8, 3000, 400, 0.4), -13)
put(fx, seg - 0.75, barrido(0.9, 200, 2600, 0.85, 1.1), -17); put(fx, seg + 0.14, golpe(), -9); put(fx, seg + 0.14, barrido(1.1, 3500, 600, 0.05, 1.1), -18)
put(fx, ahora - 0.15, barrido(0.9, 2600, 500, 0.4), -14)
for i, m in enumerate((81, 86, 90, 93)): put(fx, 39.0 + i * 0.07, cristal(m, 1.2), -20, 0.6 - i * 0.3)

# ---- voz nivelada, y la música se hace a un lado cuando habla
run = lambda *a, **k: subprocess.run(['ffmpeg', '-v', 'error', '-y', *a], check=True, **k)
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', 'public/audio/sol-tunel-corta.mp3', '-af', 'highpass=f=75,acompressor=threshold=0.1:ratio=2.5:attack=8:release=120:makeup=1.6', '-f', 's16le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
v = np.frombuffer(raw, '<i2') / 32768; v = v * 10 ** (-20 / 20) / np.sqrt(np.mean(v[np.abs(v) > 0.02] ** 2))
v = np.clip(np.pad(v, (0, max(0, N - len(v))))[:N], -0.98, 0.98)
def suaviza(x, w):
    n = len(x) + len(w); k = (len(w) - 1) // 2
    return np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(w / w.sum(), n), n)[k:k + len(x)]
env = np.clip(suaviza(np.minimum(1, suaviza(np.abs(v), np.ones(4800)) / 0.03), np.hanning(14400)), 0, 1)
fade = np.minimum(1, np.arange(N)[::-1] / (0.4 * SR))
# cuánto queda cada cosa: la música, fondo; los efectos se notan sin competir con la voz
MUSICA, EFECTOS = -14.0, -12.5  # dB
m = music * 10 ** (MUSICA / 20) * (1 - 0.45 * env)[:, None] * fade[:, None]
e = fx * 10 ** (EFECTOS / 20) * (1 - 0.35 * env)[:, None] * fade[:, None]
mix = m + e
db = lambda q: 20 * np.log10(np.sqrt(np.mean(q ** 2)) + 1e-9)
hab = env > 0.5
print('voz %.1f dB | debajo de la voz: música %.1f, efectos %.1f, juntos %.1f' % (db(v[hab]), *(db(v[hab]) - db(q.mean(1)[hab]) for q in (m, e, mix))))
print('margen voz - fondo por segundo:', ' '.join('%d:%.0f' % (k, db(v[hab]) - db(mix.mean(1)[k * SR:(k + 1) * SR])) for k in range(int(END))))
mix = np.tanh(mix * 1.0)
# la voz va en estéreo: Remotion le quita 3 dB a una pista mono
for name, x, ch in (('sol-tunel', np.repeat(v[:, None], 2, 1), 2), ('sol-tunel-musica', mix, 2)):
    run('-f', 's16le', '-ar', str(SR), '-ac', str(ch), '-i', '-', '-b:a', '192k', f'public/audio/{name}.mp3', input=(np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())
