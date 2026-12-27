"""Sintetizadores, batería y máster para hacer versiones de una pista. Necesita: numba pedalboard pyloudnorm soundfile scipy"""
import numpy as np
import pyloudnorm
from numba import njit
from pedalboard import (Compressor, Delay, HighpassFilter, HighShelfFilter, LowpassFilter, LowShelfFilter, PeakFilter,
                        Pedalboard, Reverb)
from scipy.ndimage import minimum_filter1d
from scipy.signal import lfilter, resample_poly

SR = 44100
db = lambda d: 10 ** (np.asarray(d) / 20)
hz = lambda n: 440 * 2 ** ((n - 69) / 12)
azar = np.random.default_rng(135)
fx = lambda x, *p: Pedalboard(list(p))(np.asarray(x, np.float32).T, SR).T


@njit(cache=True)
def onda(f, tipo, fase):
    """0 = sierra, 1 = cuadrada; sin escalones en los saltos (polyBLEP)"""
    y = np.empty(len(f), np.float32)
    p = fase
    for i in range(len(f)):
        d = f[i] / 44100
        p += d
        if p >= 1:
            p -= 1

        def blep(t):
            if t < d:
                t /= d
                return t + t - t * t - 1
            if t > 1 - d:
                t = (t - 1) / d
                return t * t + t + t + 1
            return 0.0
        if tipo == 0:
            y[i] = 2 * p - 1 - blep(p)
        else:
            y[i] = (1.0 if p < 0.5 else -1.0) + blep(p) - blep((p + 0.5) % 1)
    return y


@njit(cache=True)
def pasabajos(x, corte, res):
    """24 dB por octava en dos pasos, con el corte moviéndose muestra por muestra"""
    y = np.empty_like(x)
    a1 = a2 = b1 = b2 = 0.0
    k = 2 - 1.9 * res
    for i in range(len(x)):
        g = np.tan(np.pi * min(corte[i], 18000.0) / 44100)
        h = 1 / (1 + g * (g + k))
        v3 = x[i] - a2
        v1 = h * a1 + g * h * v3
        v2 = a2 + g * h * a1 + g * g * h * v3
        a1, a2 = 2 * v1 - a1, 2 * v2 - a2
        h = 1 / (1 + g * (g + 1.6))
        v3 = v2 - b2
        w1 = h * b1 + g * h * v3
        w2 = b2 + g * h * b1 + g * g * h * v3
        b1, b2 = 2 * w1 - b1, 2 * w2 - b2
        y[i] = w2
    return y


@njit(cache=True)
def acido(x, corte, res):
    """escalera de 4 pasos con saturación, tipo línea ácida"""
    y = np.empty_like(x)
    s = np.zeros(4)
    for i in range(len(x)):
        g = 1 - np.exp(-2 * np.pi * min(corte[i], 9000.0) / 88200)
        for _ in range(2):
            e = np.tanh(x[i] * 1.6 - 3.9 * res * s[3])
            for k in range(4):
                s[k] += g * (e - s[k])
                e = s[k]
        y[i] = s[3]
    return y


class Pista:
    """rejilla de compases a un bpm fijo; todo se coloca en dieciseisavos"""

    def __init__(self, bpm, forma, vaiven=0.0):
        self.bpm, self.T, self.C, self.vaiven = bpm, 60 / bpm, 240 / bpm, vaiven
        self.forma, self.ini, c = forma, {}, 0
        for nombre, n, _ in forma:
            self.ini[nombre] = c
            c += n
        self.total = c
        self.N = int((c * self.C + 4) * SR)
        self.capas = [q.split() for _, n, q in forma for _ in range(n)]

    def paso(self, p):
        """muestra donde cae el dieciseisavo p (cuenta desde el principio); los impares se atrasan con el vaivén"""
        return int(round((p + (self.vaiven if int(p) % 2 and p == int(p) else 0)) * self.T / 4 * SR))

    def hay(self, capa):
        return [c for c in range(self.total) if capa in self.capas[c]]

    def bus(self):
        return np.zeros((self.N, 2), np.float32)

    def pon(self, y, x, p, v=0.0, lado=0.0):
        i = self.paso(p)
        x = x if x.ndim == 2 else np.stack([x, x], 1)
        n = min(len(x), self.N - i)
        if n > 0:
            y[i:i + n] += (x[:n] * db(v) * np.array([min(1, 1 - lado), min(1, 1 + lado)])).astype(np.float32)

    def curva(self, puntos):
        return np.interp(np.arange(self.N) / SR / self.C, *zip(*puntos)).astype(np.float32)

    def linea(self, notas, a=0.002, d=0.2, s=0.6, r=0.03, desliza=0.0):
        """(paso, largo, nota, fuerza) → frecuencia por muestra, volumen y golpe (1 → 0) para el filtro"""
        f, vol, golpe = np.full(self.N, 100, np.float32), np.zeros(self.N, np.float32), np.zeros(self.N, np.float32)
        notas = sorted(notas)
        for k, (p, l, n, v) in enumerate(notas):
            i, j = self.paso(p), self.paso(p) + int(l * self.T / 4 * SR)
            fin = min(self.N, self.paso(notas[k + 1][0]) if k + 1 < len(notas) else self.N, j + int(4 * r * SR))
            j = min(j, fin)
            f[i:] = hz(n)
            t = np.arange(fin - i) / SR
            e = np.minimum(1, t / a) * (s + (1 - s) * np.exp(-t / d))
            e[j - i:] *= np.exp(-(t[j - i:] - t[min(j - i, len(t) - 1)]) / r)
            m = min(64, len(e))
            e[-m:] *= np.linspace(1, 0, m)
            vol[i:fin] = e * v
            golpe[i:fin] = np.exp(-t / d) * v
        if desliza:
            f = np.exp(lfilter([1 - np.exp(-1 / (desliza * SR))], [1, -np.exp(-1 / (desliza * SR))], np.log(f), zi=[np.log(f[0]) * np.exp(-1 / (desliza * SR))])[0])
        return f.astype(np.float32), vol, golpe

    def bombea(self, capa, baja, largo=0.6):
        """el volumen se agacha con cada bombo"""
        y = np.ones(self.N, np.float32)
        n = int(self.T * SR)
        g = db(baja) + (1 - db(baja)) * np.minimum(1, np.arange(n) / SR / self.T / largo) ** 1.4
        for c in self.hay(capa):
            for k in range(4):
                i = self.paso(c * 16 + k * 4)
                m = min(n, self.N - i)
                y[i:i + m] = g[:m]
        return y[:, None]

    def ecos(self, x, tiempo=3, vuelve=0.45, alto=350, bajo=6000):
        t = tiempo * self.T / 4
        a = fx(x, HighpassFilter(alto), LowpassFilter(bajo), Delay(2 * t, vuelve, 1.0))
        b = np.roll(a, int(t * SR), 0) * 0.8
        b[:int(t * SR)] = 0
        return np.stack([a[:, 0] + 0.2 * b[:, 0], b[:, 1] + 0.2 * a[:, 1]], 1)


def sala(x, tam=0.8, alto=300, opaco=0.45):
    return fx(x, HighpassFilter(alto), Reverb(room_size=tam, damping=opaco, wet_level=1.0, dry_level=0.0, width=1.0))


def super_sierra(f, voces=7, abre=0.16):
    """varias sierras apenas desafinadas, repartidas entre los dos lados"""
    y = np.zeros((len(f), 2), np.float32)
    for k in range(voces):
        u = 2 * k / (voces - 1) - 1
        o = onda((f * 2 ** (u * abre / 12)).astype(np.float32), 0, azar.random())
        y[:, 0] += o * (0.5 - 0.42 * u)
        y[:, 1] += o * (0.5 + 0.42 * u)
    return y / voces ** 0.5


ruido = lambda s: azar.normal(0, 0.3, (int(s * SR), 2)).astype(np.float32)
cae = lambda n, v: np.exp(-np.arange(n) / SR * v)[:, None]


def bombo(f=43.65, largo=0.32, clic=0.35, fuerza=1.6):
    t = np.arange(int(largo * 1.5 * SR)) / SR
    fr = f + 38 * np.exp(-t * 32) + 260 * np.exp(-t * 170)
    x = np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-(t / largo) ** 2 * 3)
    x = np.tanh(x * fuerza) / np.tanh(fuerza)
    c = fx(ruido(0.012), HighpassFilter(1800)).mean(1) * cae(int(0.012 * SR), 450)[:, 0]
    x[:len(c)] += c * clic * 2
    return (x * np.minimum(1, (t[-1] - t) / 0.01)).astype(np.float32)


def palma():
    n = int(0.22 * SR)
    t = np.arange(n) / SR
    e = sum(np.exp(-np.maximum(0, t - d) * 200) * (t >= d) for d in (0, 0.010, 0.020)) * 0.6 + np.exp(-t * 22) * 0.35
    return fx(ruido(0.22)[:n] * e[:, None], HighpassFilter(850), PeakFilter(1400, 7, 0.8), LowpassFilter(10000))


def plato(largo=0.12, v=30, f=7500):
    x = fx(ruido(largo), HighpassFilter(f), HighpassFilter(f))
    return x * cae(len(x), v)


def platillo(seg=2.6):
    x = fx(ruido(seg), HighpassFilter(3000), HighpassFilter(3000), LowpassFilter(13000))
    return x * cae(len(x), 5 / seg)


def aire(seg):
    """subida de aire"""
    x = ruido(seg)
    u = np.linspace(0, 1, len(x)).astype(np.float32)
    x = np.stack([x[:, k] - pasabajos(x[:, k], 200 * 18 ** u, 0.2) for k in (0, 1)], 1)
    return x * (u ** 2.2 * np.minimum(1, (1 - u) * seg / 0.01))[:, None]


def impacto():
    t = np.arange(int(1.4 * SR)) / SR
    return (np.sin(2 * np.pi * np.cumsum(34 + 40 * np.exp(-t * 9)) / SR) * np.exp(-t * 3.2)).astype(np.float32)


def abre(x, g, desde):
    """cambia lo ancho solo arriba de cierta frecuencia; los graves quedan al centro"""
    lado = fx(((x[:, 0] - x[:, 1]) / 2)[:, None], HighpassFilter(desde))[:, 0] * g
    m = x.mean(1)
    return np.stack([m + lado, m - lado], 1)


def redondea(x, rodilla=0.6):
    """recorte suave de los golpes más altos, a 4 veces la frecuencia para que no raspe"""
    a = resample_poly(x, 4, 1, axis=0)
    m = np.abs(a)
    a = np.where(m > rodilla, np.sign(a) * (rodilla + (1.05 - rodilla) * np.tanh((m - rodilla) / (1.05 - rodilla))), a)
    return resample_poly(a, 1, 4, axis=0)


def limita(x, techo):
    """limitador que mira 4 ms adelante y mide el pico real; no recorta, solo baja el volumen un instante"""
    pico = np.abs(resample_poly(x, 4, 1, axis=0)).max(1)[:len(x) * 4].reshape(-1, 4).max(1)
    baja = np.minimum(1, techo / np.maximum(pico, 1e-9))
    k = int(0.004 * SR) | 1
    baja = minimum_filter1d(baja, 2 * k + 1)
    baja = np.minimum(baja, lfilter([0.0004], [1, -0.9996], baja, zi=[0.9996 * baja[0]])[0])
    v = np.hanning(k + 2)[1:-1]
    return x * np.convolve(baja, v / v.sum(), "same")[:, None]


def maestro(y, meta=-11.0, techo=-1.3):
    y = fx(y, HighpassFilter(25), Compressor(-14, 1.6, 25, 160))
    metro = pyloudnorm.Meter(SR)
    g = meta - metro.integrated_loudness(y.astype(float))
    for _ in range(4):
        r = redondea(y * db(g))
        z = limita(r, db(techo))
        falta = meta - metro.integrated_loudness(z.astype(float))
        if abs(falta) < 0.15:
            break
        g += falta
    print(f"  {metro.integrated_loudness(z.astype(float)):.1f} LUFS, ganancia {g:.1f} dB")
    return z.astype(np.float32)
