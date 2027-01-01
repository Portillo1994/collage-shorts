"""Sonido de videos/zamna-amnesia.json: 45 s a 128 BPM (24 compases justos: el bucle cae en el tiempo). La música suena de principio a fin; el drop entra en el golpe 39 (18.28 s), cuando sale el DJ, y tiene un compás para él solo antes de que siga la voz.
Pocos efectos y todos grabados (public/sfx/zamna-amnesia, con licencia para este video: no se suben, ver public/sfx/zamna-amnesia.sonidos.json).
Uso: python3 scripts/zamna-amnesia-audio.py  (en src/lib/caricaturaAmnesia.ts, ver SOLO y golpes())"""
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
import soundfile
from scipy.ndimage import gaussian_filter1d
from scipy.signal import butter, sosfilt

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _sintes import SR, Pista, aire, db, impacto, maestro, palma, pasabajos, plato, platillo, sala

G = 60 / 128   # un golpe
DUR, LUZ, SUBE, AIRE, DROP, SOLO, REGRESAN, FIN = 96 * G, 4 * G, 34 * G, 38.5 * G, 39 * G, 2.09375, 61 * G, 92 * G
RAIZ = Path(__file__).resolve().parent.parent
P = Pista(128, [('todo', 26, 'x')])
en = lambda t: t * 4 / G
s = np.arange(P.N) / SR
curva = lambda puntos: np.interp(s, *zip(*puntos)).astype(np.float32)


def lee(ruta, canales=2):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(RAIZ / 'public' / ruta), '-ac', str(canales), '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(r, np.float32).reshape(-1, canales)


# ---- música: una pista de ElevenLabs a 128 exactos; del compás 16 en adelante trae más capas. No trae drop: se arma aquí, como en una mezcla
pista, F0 = lee('audio/fuente/zamna-amnesia-musica.mp3'), 0.024 - 0.004
club, golpe, efectos = (P.bus() for _ in range(3))
#         en el video desde, hasta, compás de la pista
for a, b, de in [(0, AIRE, 0), (DROP, REGRESAN, 16), (REGRESAN, REGRESAN + 16 * G + 0.02, 18), (REGRESAN + 16 * G, FIN + 0.02, 18), (FIN, DUR, 3)]:
    i, n = int((de * 4 * G + F0) * SR), int((b - a) * SR)
    w = pista[i:i + n].copy()
    q = int(0.012 * SR)
    w[:q] *= np.linspace(0.3, 1, q)[:, None] if a > REGRESAN else 1
    w[-q:] *= np.linspace(1, 0, q)[:, None]
    club[int(a * SR):int(a * SR) + n] += w
# un poco más de medios y agudos para la bocina del teléfono
club += 0.45 * sosfilt(butter(2, 1800, 'highpass', fs=SR, output='sos'), club, axis=0).astype(np.float32)
#             fiesta      | se prende la luz | vacía        | de día         | cerrando      | sube            | DROP
agudos = curva([(0, 17000), (LUZ - 0.15, 17000), (LUZ + 0.1, 2400), (9, 2800), (9.4, 6500), (15.2, 6500), (15.6, 3200), (SUBE, 3500), (AIRE, 15000), (DROP - 0.01, 17000), (DROP, 17000),
                #  se oye desde el camino | se acercan   | se meten        | última                       | regresa al inicio
                (23.6, 17000), (23.8, 1900), (26.6, 2100), (28.3, 7000), (REGRESAN - 0.01, 9000), (REGRESAN, 17000), (39, 17000), (39.5, 3200), (42.3, 1700), (FIN - 0.1, 5000), (FIN, 17000)])
graves = curva([(0, 20), (SUBE - 0.02, 20), (SUBE, 150), (AIRE, 520), (DROP - 0.01, 520), (DROP, 20), (60 * G - 0.02, 20), (60 * G, 260), (REGRESAN - 0.01, 380), (REGRESAN, 20), (DUR, 20)])
nivel = curva([(0, -1), (LUZ - 0.15, -1), (LUZ + 0.1, -2), (AIRE, -2), (DROP - 0.01, -2), (DROP, 1.5), (20.1, 1.5), (20.4, -1), (23.6, -1), (23.8, -2), (26.6, -2), (REGRESAN, 0),
               (39, -0.5), (39.5, -4), (42.3, -7), (FIN - 0.05, -3), (FIN, -1), (DUR, -1)])
for c in (0, 1):
    x = pasabajos(club[:, c].copy(), agudos, 0.1)
    club[:, c] = x - np.where(graves > 25, pasabajos(x.copy(), graves, 0.05), 0)
club *= db(-6 + nivel)[:, None]
# subida: palmas que se aprietan y aire; un respiro de medio golpe y entra todo
b = 34.0
while b < 38.49:
    P.pon(golpe, palma(), b * 4, -19 + 5 * (b - 34) / 4.5)
    b += 1 if b < 36 else 0.5 if b < 37.5 else 0.25
P.pon(golpe, aire(AIRE - SUBE), en(SUBE), -12)
P.pon(golpe, aire(G), en(REGRESAN - G), -17)
for t, v in ((DROP, 0), (REGRESAN, -4)):
    P.pon(golpe, impacto(), en(t), -9 + v)
    P.pon(golpe, platillo(2.6), en(t), -9 + v)
# refuerzo del drop: palmas en 2 y 4 y platillo abierto al contratiempo, encima de los de la pista
for a, b, v in ((39, 43, 0), (43, 50, -4), (61, 83, -4)):
    for k in range(a, b):
        if (k - 39) % 2:
            P.pon(golpe, palma(), k * 4, -16 + v)
        P.pon(golpe, plato(0.2, 13, 7000), k * 4 + 2, -17 + v, 0.15)

# ---- efectos: seis, grabados y por debajo de la música
SFX = {n: lee(f'sfx/zamna-amnesia/{n}.mp3') for n in ('interruptor', 'lata', 'martillo', 'madera', 'aguja', 'gente', 'grillos')}


def suena(n, t, v, de=0.0, largo=None, sube=0.004, baja=0.05, lado=0.0):
    """v = nivel del pico en dB, así todos se comparan igual"""
    x = SFX[n][int(de * SR):None if largo is None else int((de + largo) * SR)].copy()
    x /= np.abs(x).max()
    m = np.arange(len(x)) / SR
    P.pon(efectos, x * np.minimum(1, m / sube)[:, None] * np.minimum(1, (m[-1] - m) / baja)[:, None], en(t), v, lado)


suena('interruptor', LUZ - 0.23, -9, largo=1.6, baja=0.9)
suena('lata', 4.25, -21, de=0.1, largo=1.4, baja=0.3, lado=0.3)
suena('lata', 7.2, -25, de=0.8, largo=0.6, baja=0.3, lado=0.3)
for k in range(1, 8, 2):
    suena('martillo', 9.75 + 0.22 * k - 0.02, -18, de=4.5 + 0.0, largo=0.28, baja=0.08)
suena('madera', 14.5, -13, de=0.28, largo=0.6, baja=0.3, lado=0.3)
suena('aguja', AIRE + 0.02, -15, largo=0.2, baja=0.05)
suena('grillos', 2.6, -33, de=5, largo=6.7, sube=0.5, baja=0.5)
suena('grillos', 23.7, -33, de=20, largo=4, sube=0.3, baja=0.8)
suena('gente', REGRESAN, -17, de=0.35, largo=3.2, sube=0.02, baja=1.6)
suena('gente', 32.1, -21, de=6.8, largo=4.6, sube=0.5, baja=1.8)
suena('gente', FIN, -19, de=0.35, largo=1.0, sube=0.05, baja=0.2)

# ---- voz: una sola toma; en el silencio del 18 se abre el compás del drop
x = lee('audio/fuente/zamna-amnesia-voz.mp3', 1)[:, 0]
x = x / np.sqrt(np.mean(x[np.abs(x) > 0.02] ** 2)) * db(-15)
voz, k, h = np.zeros(P.N, np.float32), 18 * SR, int(SOLO * SR)
voz[:k], voz[k + h:h + len(x)] = x[:k], x[k:]
habla = gaussian_filter1d((gaussian_filter1d(np.abs(voz), 0.04 * SR) > db(-38)).astype(np.float32), 0.05 * SR)[:, None]
agacha = lambda d: db(-d * habla)
musica = (club + golpe + sala(club + golpe, 0.35) * db(-22)) * agacha(6.5)
fondo = musica + efectos * agacha(2)
y = maestro(fondo + voz[:, None], -14.5, -1.5)[:int(DUR * SR)]
y[-441:] *= np.linspace(1, 0.4, 441)[:, None]
rms = lambda q: 20 * np.log10(np.sqrt(np.mean(q ** 2)) + 1e-9)
for a, b in ((0, 1.6), (1.8, 4.4), (9.2, 15.4), (SUBE, AIRE), (AIRE, DROP), (DROP, 20.15), (20.2, 23.6), (23.8, 28.3), (REGRESAN, 32), (32, 38.9), (39.5, 43), (FIN, DUR)):
    q = slice(int(a * SR), int(b * SR))
    con = habla[q][:, 0] > 0.9
    print(f'{a:.2f}-{b:.2f}: todo {rms(y[q]):.1f}  música {rms(musica[q]):.1f}  efectos {rms(efectos[q]):.1f}' + (f'  voz sobre el fondo {rms(voz[q][con]) - rms(fondo[q][con]):.1f}' if con.any() else ''))
with tempfile.NamedTemporaryFile(suffix='.wav') as tmp:
    soundfile.write(tmp.name, y, SR)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp.name, '-b:a', '192k', str(RAIZ / 'public/audio/zamna-amnesia.mp3')], check=True)
