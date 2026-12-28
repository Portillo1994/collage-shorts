#!/usr/bin/env python3
"""Audio de «Momentos incómodos de un DJ»: pista propia (ElevenLabs Music), freno de tornamesa en la pausa, casi silencio y regreso de golpe.
La voz se corta en frases (TROZOS de dj-incomodo.py). La mezcla copia los volúmenes de scripts/maccabi-audio.py, el video que funcionó:
la música queda ~9 dB abajo de la voz cuando habla y ARRIBA de ella cuando calla.
Salen public/audio/dj-incomodo.mp3 (voz) y dj-incomodo-musica.mp3.
Uso: python3 scripts/dj-incomodo-audio.py [pista.mp3 [salida-musica.mp3 [tiempo del drop [tiempo donde empieza [bpm de la pista]]]]]  (numpy, scipy, ffmpeg con rubberband)
Sin argumentos usa la pista final (rap, 130 BPM): abre con su drop 2 y regresa con el 4. Si la pista no va a ~122 se frena sin cambiarle el tono."""
import json
import subprocess
import sys
import numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt

SR, BPM = 48000, 122.04
T = 60 / BPM
PAUSA, DROP, FIN = 43, 52, 64
arg = lambda i, d: type(d)(sys.argv[i]) if len(sys.argv) > i else d
final = len(sys.argv) < 2
pista = arg(1, "public/audio/fuente/dj-incomodo-track-rap.mp3")
VUELVE = arg(3, 448 if final else 192)  # tiempo de la pista donde entra el regreso: su drop grande, después de la bajada larga
ABRE = arg(4, 128 if final else 0)  # tiempo de la pista con el que abre el video
PULSO = arg(5, 130.0 if final else BPM)
salida = sys.argv[2] if len(sys.argv) > 2 else "public/audio/dj-incomodo-musica.mp3"
db = lambda v: 10 ** (v / 20)
s = lambda b: round(b * T * SR)
N = s(FIN)


def lee(f, ch, *filtro):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", f, *filtro, "-ac", str(ch), "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, ch).astype(float)


def guarda(x, f, kb):
    subprocess.run(f"ffmpeg -v error -y -f f32le -ar {SR} -ac {x.shape[1]} -i - -b:a {kb}k {f}".split(), input=x.astype(np.float32).tobytes(), check=True)


def bombo(m, a, b, cerca=122.05, holgura=0.55):
    """pulso real (bpm, segundo donde ataca el primer golpe) de la pista entre a y b segundos"""
    x = m[int(a * SR):int(b * SR)].mean(1)
    grave = np.abs(sosfiltfilt(butter(2, [40, 150], "band", fs=SR, output="sos"), x))
    clic = np.abs(sosfiltfilt(butter(2, [2000, 8000], "band", fs=SR, output="sos"), x))
    h = SR // 400
    o = np.maximum(0, np.diff(np.log(grave[:len(x) // h * h].reshape(-1, h).mean(1) + 1e-3)))
    t = np.arange(len(o)) / 400
    q = max((abs((o * np.exp(-2j * np.pi * t * q / 60)).sum()), q) for q in np.arange(cerca - holgura, cerca + holgura, 0.01))[1]
    L = int(60 / q * SR)  # todos los golpes encimados: ahí se ve limpio dónde empieza
    ini = [round(k * 60 / q * SR) for k in range(int(len(x) / L) - 1)]
    g, c = (np.convolve(np.mean([z[i:i + L] for i in ini], 0), np.ones(192) / 192, "same") for z in (grave, clic))
    g, c = np.tile(g, 2), np.tile(c, 2)
    bajo = int(np.argmin(np.convolve(g[:L + 2400], np.ones(2400) / 2400, "valid"))) + 1200
    sube = bajo + int(np.argmax(g[bajo:bajo + L] > 0.4 * g.max()))
    i = max(0, sube - round(0.045 * SR))
    return q, a + ((i + int(np.argmax(np.diff(c[i:sube + 480], n=1)))) % L) / SR

estira = [] if abs(PULSO - BPM) < 1 else ["-af", f"aresample={SR},rubberband=tempo={BPM / PULSO:.6f}:transients=crisp:detector=percussive:pitchq=quality:channels=together"]
m = lee(pista, 2, *estira)


def ataque(t):
    """segundo donde ataca el primer golpe grave alrededor de t (entrada de un drop)"""
    i = round((t - 0.1) * SR)
    g = np.abs(sosfiltfilt(butter(2, [40, 150], "band", fs=SR, output="sos"), m[i - SR:i + SR].mean(1)))
    g = np.convolve(g, np.ones(288) / 288, "same")[SR:SR + round(0.4 * SR)]
    return i / SR + int(np.argmax(g > 0.25 * g.max())) / SR


if estira:  # pulso conocido y exacto: con un bajo sincopado bombo() se confunde, basta con el primer golpe de cada drop
    bpm = bpm2 = BPM
    f0, f1 = ataque(ABRE * T), ataque(VUELVE * T)
else:
    bpm, f0 = bombo(m, ABRE * T, ABRE * T + 28)
    # el regreso se mide aparte: así cae exacto aunque la pista se corra unos milisegundos
    cae = (VUELVE - ABRE) * 60 / bpm + f0
    bpm2, f1 = bombo(m, cae - 0.1, cae + 28, bpm, 0.12)
    f1 += round((cae - f1) / (60 / bpm2)) * 60 / bpm2


def tramo(f, q, n):
    """n muestras desde el segundo f, con el pulso llevado al del video"""
    i = f * SR + np.arange(n) * BPM / q
    return np.stack([np.interp(i, np.arange(len(m)), m[:, c]) for c in (0, 1)], 1)


ini = tramo(max(0, f0), bpm, s(PAUSA) + SR)
out = np.zeros((N, 2))
out[:s(PAUSA)] = ini[:s(PAUSA)]
# freno: la velocidad cae a 0 en 0.5 s
n = round(0.5 * SR)
pos = s(PAUSA) + np.cumsum((1 - np.arange(n) / n) ** 1.3)
for c in (0, 1):
    out[s(PAUSA):s(PAUSA) + n, c] = np.interp(pos, np.arange(len(ini)), ini[:, c]) * (1 - (np.arange(n) / n) ** 3)
out[s(DROP):] = tramo(f1, bpm2, N - s(DROP))
# mismo cuerpo que la pista de Maccabi House: −10.1 dB de media y agudos igual de abiertos
agudos = sosfiltfilt(butter(1, 4200, "high", fs=SR, output="sos"), out, axis=0)
out += agudos * (db(2.5) - 1)
out *= db(-10.1) / np.sqrt((out[:s(PAUSA)].mean(1) ** 2).mean())

# ---- voz: pasa altos, compresor suave y volumen parejo; cada frase en su segundo
trozos = json.loads(subprocess.run([sys.executable, "scripts/dj-incomodo.py", "--voz"], capture_output=True, check=True).stdout)
filtro = "highpass=f=85,acompressor=threshold=-24dB:ratio=2.6:attack=6:release=120:makeup=2,equalizer=f=3200:t=q:w=1:g=2,loudnorm=I=-15:TP=-1.5:LRA=7"
v = lee("public/audio/fuente/dj-incomodo-voz.mp3", 1, "-af", filtro)[:, 0]
voz, habla = np.zeros(N), np.zeros(N)
for a, b, p in trozos:
    x = v[round(a * SR):round(b * SR)].copy()
    f = round(0.02 * SR)
    x[:f] *= np.linspace(0, 1, f)
    x[-f:] *= np.linspace(1, 0, f)
    i = round(p * SR)
    x = x[:N - i]
    voz[i:i + len(x)] += x
    fuerte = np.flatnonzero(np.abs(x) > 0.012)  # la cola en silencio de cada trozo no cuenta como voz
    habla[i + fuerte[0]:i + fuerte[-1]] = 1

# ---- agacharse bajo la voz: las mismas constantes de Maccabi House
hold, lvl = np.zeros(N), 0.0
sube, baja = 1 - np.exp(-1 / (0.05 * SR / 48)), 1 - np.exp(-1 / (0.38 * SR / 48))
for j in range(0, N, 48):
    q = habla[min(N - 1, j + int(0.09 * SR))]
    lvl += (q - lvl) * (sube if q > lvl else baja)
    hold[j:j + 48] = lvl
b = np.arange(N) / SR / T
hold = np.where((b >= PAUSA - 0.06) & (b < PAUSA + 1.1), np.minimum(hold, 0.75), hold)  # el frenón se oye, pero por debajo de «y pausas la que estaba sonando»
hold = np.where((b >= DROP) & (b < DROP + 0.75), np.minimum(hold, 0.15), hold)  # el regreso suena entero
hold = np.convolve(hold, np.ones(480) / 480, "same")
medios = sosfiltfilt(butter(2, [1200, 4200], "band", fs=SR, output="sos"), out, axis=0)
out -= medios * (1 - db(-6)) * hold[:, None]


def nivel(x):
    """decibeles de cada décima de segundo"""
    w = SR // 10
    return 20 * np.log10(np.sqrt((x[:len(x) // w * w].reshape(-1, w) ** 2).mean(1)) + 1e-9)


# los mismos ajustes de scripts/maccabi-audio.py: pista a −10.1 dB, −4.5 dB en los huecos, 12 dB menos al hablar y la voz a −20.4 dB
nv = nivel(voz)
voz *= db(-20.4 - nv[nv > -35].mean())
out *= db(-4.5 - 12.0 * hold)[:, None]

# aire del lugar en la pausa y golpe del regreso
rng = np.random.default_rng(3)
aire = sosfilt(butter(2, [180, 1400], "band", fs=SR, output="sos"), rng.standard_normal(N))
out += (aire * np.interp(b, [PAUSA, PAUSA + 1.5, DROP - 0.1, DROP], [0, 1, 1, 0]) * 0.009)[:, None]
d = np.arange(N - s(DROP)) / SR
boom = np.sin(2 * np.pi * (42 * d + 55 * (1 - np.exp(-d * 9)) / 9)) * np.exp(-d * 2.6)
plat = sosfilt(butter(2, [1500, 9000], "band", fs=SR, output="sos"), rng.standard_normal(len(d))) * np.exp(-d * 2.2)
out[s(DROP):] += (boom * 0.30 + plat * 0.10)[:, None]
out[:240] *= np.linspace(0, 1, 240)[:, None]
out = np.tanh(out * 1.02) / 1.02

guarda(out, salida, 224)
guarda(voz[:, None], "public/audio/dj-incomodo.mp3", 160)
print(f"{pista}: {bpm:.2f}/{bpm2:.2f} bpm, primer golpe {f0:.3f}, regreso {f1:.2f} s")
