"""Partitura original de «Vacío»: piano y violín de suspenso, escrita sobre los momentos del video.

Cada tramo va de un momento a otro (videos/vacio.timing.json) y se divide en pulsos enteros, así que los cambios
de acorde caen justo en los cambios de imagen. Se toca con muestras reales de FluidR3 (licencia MIT):
  apt-get install fluidsynth fluid-soundfont-gm
Deja public/audio/fuente/vacio-{piano,violin,cuerdas}.mp3; la mezcla la hace scripts/vacio-audio.py.
"""
import json
import random
import struct
import subprocess
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
M = json.load(open(RAIZ / 'videos/vacio.timing.json'))
SF = '/usr/share/sounds/sf2/FluidR3_GM.sf2'
N = {n: i for i, n in enumerate(['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'])}
nota = lambda s: N[s[:-1]] + 12 * (int(s[-1]) + 1)
az = random.Random(8)

# tramo: inicio, fin, número de pulsos
TRAMOS = dict(gancho=(0, M['valle'], 8), valle=(M['valle'], M['fondo'], 9), crece=(M['fondo'], M['atomo'], 4),
              atomo=(M['atomo'], M['tierra'], 4), tierra=(M['tierra'], M['golpe'], 4), respira=(M['respira'], M['final'], 7),
              final=(M['final'], M['fin'], 4))


def p(tramo, x):
    """segundo del pulso x (0 = inicio del tramo)"""
    a, b, n = TRAMOS[tramo]
    return a + (b - a) * x / n


PULSOS = [(p(k, i), k) for k, (_, _, n) in TRAMOS.items() for i in range(n)]
pistas = {k: [] for k in ('piano', 'violin', 'cuerdas')}  # (t, bytes)
CANAL = dict(piano=(0, 0), violin=(0, 40), cello=(1, 42), tremolo=(2, 44), grupo=(3, 48), pizz=(4, 45), timbal=(5, 47))
PISTA = dict(piano='piano', violin='violin')


def toca(quien, a, b, n, v, suelto=0.0):
    c, _ = CANAL[quien]
    n = nota(n) if isinstance(n, str) else n
    a = max(0, a + (az.uniform(-1, 1) * suelto))
    ev = pistas[PISTA.get(quien, 'cuerdas')]
    ev += [(a, bytes([0x90 | c, n, max(1, min(127, int(v + az.uniform(-4, 4))))])), (max(a + 0.04, b), bytes([0x80 | c, n, 0]))]


def control(quien, a, b, v0, v1, cc=11):
    c, _ = CANAL[quien]
    k = max(2, int((b - a) / 0.04))
    pistas[PISTA.get(quien, 'cuerdas')] += [(a + (b - a) * i / k, bytes([0xB0 | c, cc, int(v0 + (v1 - v0) * i / k)])) for i in range(k + 1)]


def motivo(tramo, i, notas, v, oct_=0):
    """cuatro notas por pulso: la célula nerviosa del piano; la primera pesa más"""
    for j, n in enumerate(notas):
        a = p(tramo, i + j / len(notas))
        toca('piano', a, a + 0.3, nota(n) + 12 * oct_, v + (12 if j == 0 else 0) - (6 if j % 2 else 0), 0.006)


def arco(quien, a, b, n, sube, baja=None):
    """nota larga con arco: crece de sube[0] a sube[1] y se apaga"""
    m = a + (b - a) * 0.65
    control(quien, a, m, *sube)
    control(quien, m, b, sube[1], sube[1] * 0.55 if baja is None else baja)
    toca(quien, a, b, n, 92)


# ---------------------------------------------------------------- gancho: piano solo, el violín entra al apagarse la estrella
RE, SIB, SOL, LA = ['D5', 'A4', 'E5', 'A4'], ['D5', 'Bb4', 'F5', 'Bb4'], ['D5', 'G4', 'Bb4', 'G4'], ['C#5', 'A4', 'E5', 'A4']
bajo = lambda t, i, d, n, v: (toca('piano', p(t, i), p(t, i + d), n + '2', v), toca('piano', p(t, i), p(t, i + d), n + '1', v - 14))
for i, c in enumerate([RE, RE, SIB, SIB, SOL, SOL, LA, LA]):
    motivo('gancho', i, c, 66 + 2 * i)
for i, n in ((0, 'D'), (2, 'Bb'), (4, 'G'), (6, 'A')):
    bajo('gancho', i, 2, n, 70)
    arco('cello', p('gancho', i), p('gancho', i + 2), n + '2', (70, 95), 60)
arco('violin', M['estrella'], p('gancho', 6), 'Bb5', (20, 88))
arco('violin', p('gancho', 6), M['valle'], 'A5', (70, 112), 30)

# ---------------------------------------------------------------- valle: pizzicato, melodía que titubea y sube con la pelota
VALLE = [RE, RE, SOL, SOL, SIB, SIB, LA]
for i, c in enumerate(VALLE):
    motivo('valle', i, c, 58 + i)
for i, n in ((0, 'D'), (2, 'G'), (4, 'Bb'), (6, 'A')):
    bajo('valle', i, 2, n, 62)
    arco('cello', p('valle', i), p('valle', i + 2), n + '2', (60, 85), 60)
for i in range(7):
    for j, n in ((0, VALLE[i][0]), (0.5, VALLE[i][1])):
        toca('pizz', p('valle', i + j), p('valle', i + j) + 0.3, nota(n) - 12, 74 if j == 0 else 58, 0.005)
for i, d, n in ((0.5, 1.5, 'F5'), (2, 1, 'Eb5'), (3, 1, 'D5'), (4, 1.5, 'F5'), (5.5, 1.3, 'G5')):
    arco('violin', p('valle', i), p('valle', i + d), n, (48, 94), 48)
arco('violin', p('valle', 6.8), M['caida'], 'Bb5', (50, 122), 96)
control('tremolo', p('valle', 6), M['caida'], 24, 108)
for n in ('A4', 'C#5', 'G5'):
    toca('tremolo', p('valle', 6), M['caida'] + 0.05, n, 80)
for i in range(8):  # el piano duda en lo alto…
    a = p('valle', 7) + i * (M['caida'] - p('valle', 7)) / 8
    toca('piano', a, a + 0.25, ['A5', 'Bb5'][i % 2], 58 + 4 * i, 0.004)
esc = [86, 84, 82, 81, 79, 77, 76, 74, 73, 70, 69, 67, 65, 64, 62, 61, 58, 57, 55, 53, 52, 50, 49, 46]
for i, n in enumerate(esc):  # …y se despeña con la pelota
    a = M['caida'] + (M['fondo'] - M['caida']) * (i / len(esc)) ** 0.85
    toca('piano', a, a + 0.12, n, 72 + i * 1.6)


def abismo(t, v):
    for n in ('D1', 'A1', 'D2', 'Eb2'):
        toca('piano', t, t + 3.2, n, v)
    toca('timbal', t, t + 2, 'D2', v)


# ---------------------------------------------------------------- crece: trémolo que sube medio tono por pulso
abismo(M['fondo'], 118)
control('tremolo', M['fondo'], M['atomo'], 60, 122)
for i, ac in enumerate((('D4', 'A4', 'D5'), ('Eb4', 'Bb4', 'Eb5'), ('E4', 'B4', 'E5'), ('F4', 'C5', 'F5'))):
    for n in ac:
        toca('tremolo', p('crece', i), p('crece', i + 1) + 0.04, n, 84)
    r = nota(ac[0])
    for j, d in enumerate((0, 7, 12, 13, 12, 7)):
        a = p('crece', i + j / 6)
        toca('piano', a, a + 0.2, r + d - 12, 64 + 5 * i + (12 if j == 0 else 0), 0.005)
    toca('cello', p('crece', i), p('crece', i + 1), r - 24, 100)
control('cello', M['fondo'], M['atomo'], 80, 115)
arco('violin', p('crece', 1), M['atomo'], 'A5', (30, 118), 100)

# ---------------------------------------------------------------- átomo: casi nada; piano agudo con segundas menores
arco('cello', M['atomo'], M['tierra'], 'D2', (62, 74), 60)
for x, n in ((0.2, 'D6'), (0.2, 'Eb6'), (1.0, 'A5'), (1.5, 'Bb5')):
    toca('piano', p('atomo', x), p('atomo', x) + 1.6, n, 60)
arco('violin', p('atomo', 0.5), M['pared'] + 0.3, 'Eb6', (22, 74), 40)
for i in range(14):  # se deshace: gotas que caen
    a = M['pared'] + 0.35 + i * 0.09
    toca('piano', a, a + 0.5, [87, 86, 82, 81, 80, 77, 74, 73, 70, 69, 68, 65, 62, 61][i], 64 - 1.5 * i, 0.012)
arco('violin', M['pared'] + 0.35, M['tierra'], 'D5', (64, 80), 20)

# ---------------------------------------------------------------- Tierra: un latido, la misma nota, y el violín que se acerca
for i in range(4):
    bajo('tierra', i, 1, 'D', 58 + 6 * i)
    toca('piano', p('tierra', i + 0.28), p('tierra', i + 0.28) + 0.4, 'D2', 44 + 6 * i)
    if i < 3:
        for j in (0.5, 0.75):
            toca('piano', p('tierra', i + j), p('tierra', i + j) + 0.5, ['A5', 'Bb5'][j > 0.5], 54 + 5 * i, 0.005)
arco('cello', M['tierra'], M['golpe'] - 0.2, 'D2', (62, 104), 70)
arco('violin', p('tierra', 1), p('tierra', 2), 'F5', (34, 80), 70)
arco('violin', p('tierra', 2), p('tierra', 3), 'G#5', (62, 100), 90)
arco('violin', p('tierra', 3), M['golpe'] - 0.1, 'C#6', (84, 124), 90)
abismo(M['golpe'], 122)
arco('cello', M['golpe'], M['respira'] + 0.3, 'D2', (90, 70), 40)

# ---------------------------------------------------------------- respira: fa mayor, arpegio lento y canto del violín
ACORDES = [('F2', 'A3 C4 F4 C4'), ('C2', 'G3 C4 E4 C4'), ('D2', 'A3 D4 F4 D4'), ('Bb1', 'F3 Bb3 D4 F4'), ('F2', 'A3 C4 F4 A4'), ('G2', 'Bb3 D4 G4 D4'), ('A1', 'A3 C#4 E4 G4')]
control('grupo', M['respira'], p('respira', 1), 20, 82)
for i, (b, arp) in enumerate(ACORDES):
    toca('piano', p('respira', i), p('respira', i + 1), b, 60)
    toca('cello', p('respira', i), p('respira', i + 1) + 0.05, b, 88)
    for j, n in enumerate(arp.split()):
        toca('piano', p('respira', i + j / 4), p('respira', i + 1) + 0.1, nota(n) + 12, 56 + (6 if j == 0 else 0), 0.01)
    for n in sorted(set(arp.split()), key=nota)[:3]:
        toca('grupo', p('respira', i), p('respira', i + 1) + 0.06, n, 74)
control('cello', M['respira'], p('respira', 1), 40, 76)
for i, d, n in ((0.6, 1.4, 'A5'), (2, 1, 'F5'), (3, 1, 'D5'), (4, 1, 'C5'), (5, 1, 'D5'), (6, 1, 'C#5')):
    arco('violin', p('respira', i), p('respira', i + d) + 0.04, n, (56, 98), 66)
control('grupo', p('respira', 5), M['final'], 82, 30)

# ---------------------------------------------------------------- final: vuelve la célula del inicio y se queda sin resolver
for i, c in enumerate([RE, SIB, SOL, LA]):
    motivo('final', i, c, 56 + 4 * i)
    n = 'D Bb G A'.split()[i]
    bajo('final', i, 1, n, 62)
    arco('cello', p('final', i), p('final', i + 1), n + '2', (68, 90), 68)
arco('violin', p('final', 1), M['fin'] - 0.15, 'A5', (24, 108), 60)


def var(n):
    out = [n & 0x7F]
    while n > 0x7F:
        n >>= 7
        out.append(0x80 | (n & 0x7F))
    return bytes(reversed(out))


def midi(ev, programas):
    """archivo MIDI de una pista a 1 ms por tic"""
    cab = [(0, bytes([0xC0 | c, pr])) for c, pr in programas] + [(0, bytes([0xB0 | c, 91, 70])) for c, _ in programas]
    cuerpo, antes = b'', 0
    # a igual tiempo: primero apagar, luego controles, luego notas
    for t, b in cab + sorted(ev, key=lambda e: (round(e[0] * 1000), {0x80: 0, 0xB0: 1}.get(e[1][0] & 0xF0, 2))):
        ms = round(t * 1000)
        cuerpo += var(ms - antes) + b
        antes = ms
    cuerpo = b'\x00\xff\x51\x03' + (1_000_000).to_bytes(3, 'big') + cuerpo + b'\x00\xff\x2f\x00'
    return b'MThd' + struct.pack('>IHHH', 6, 0, 1, 1000) + b'MTrk' + struct.pack('>I', len(cuerpo)) + cuerpo


def graba(nombre):
    pr = [CANAL[q] for q in CANAL if PISTA.get(q, 'cuerdas') == nombre]
    with tempfile.TemporaryDirectory() as d:
        (Path(d) / 'a.mid').write_bytes(midi(pistas[nombre], pr))
        subprocess.run(['fluidsynth', '-ni', '-q', '-g', '0.6', '-r', '48000', '-o', 'synth.reverb.room-size=0.75', '-o', 'synth.reverb.level=0.6',
                        '-o', 'synth.chorus.active=0', '-F', f'{d}/a.wav', SF, f'{d}/a.mid'], check=True, stdout=subprocess.DEVNULL)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{d}/a.wav', '-af', f'apad,atrim=0:{M["fin"]}', '-b:a', '192k',
                        str(RAIZ / f'public/audio/fuente/vacio-{nombre}.mp3')], check=True)


if __name__ == '__main__':
    with ThreadPoolExecutor() as ex:
        list(ex.map(graba, pistas))
    print({k: sum(1 for e in v if e[1][0] & 0xF0 == 0x90) for k, v in pistas.items()}, 'notas')
