"""Calcula los datos matemáticos REALES de las animaciones `math` y los guarda en src/data/riemann.json:
- zeros: partes imaginarias de los primeros 150 ceros no triviales de zeta
- zeta: la curva ζ(1/2 + it) para t en [0, 50]
- stairs: fórmula explícita de Riemann, π(x) ≈ R(x) − Σ_ρ R(x^ρ) + correcciones, con 0, 1, 2, … 150 pares de ceros
- waves: la onda que aporta cada uno de los primeros 6 pares de ceros
Uso: pip install mpmath scipy numpy && python3 scripts/riemann-datos.py   (≈1 min)"""
import json, pathlib
from concurrent.futures import ProcessPoolExecutor
import mpmath as mp
import numpy as np
from scipy.special import exp1, expi

X = np.linspace(2, 50, 481)
NS = [0, 1, 2, 3, 5, 8, 12, 18, 28, 45]  # con más ondas la serie de R(x^ρ) converge despacio y mete ruido
NMAX = 1500

mu = np.ones(NMAX + 1, int)
comp = np.zeros(NMAX + 1, bool)
for p in range(2, NMAX + 1):
    if not comp[p]:
        comp[p * p::p] = True
        mu[p::p] *= -1
        mu[p * p::p * p] = 0
ns = np.array([n for n in range(1, NMAX + 1) if mu[n]])
m = mu[ns] / ns
S0, S1 = m.sum(), (m * np.log(ns)).sum()   # colas: Σμ/n → 0, Σμ·ln n/n → −1

def ReR(rho):
    """Re R(x^ρ) = Re Σ μ(n)/n · Ei(ρ ln x / n), con la cola n > NMAX sumada analíticamente."""
    z = rho * np.log(X)
    w = z[:, None] / ns
    ei = expi(w.real) if rho.imag == 0 else -exp1(-w).real
    return (m * ei).sum(1) + (np.euler_gamma + np.log(np.abs(z))) * (0 - S0) - (-1 - S1)

def zero(n): return float(mp.zetazero(n).imag)
def zeta(t):
    v = mp.zeta(mp.mpc(0.5, t))
    return [round(float(v.real), 4), round(float(v.imag), 4)]
def wave(g): return -2 * ReR(complex(0.5, g))

if __name__ == '__main__':
    with ProcessPoolExecutor() as ex:
        zeros = list(ex.map(zero, range(1, 151)))
        curve = list(ex.map(zeta, [i * 0.04 for i in range(1251)], chunksize=50))
        waves = np.array(list(ex.map(wave, zeros)))
    lx = np.log(X)
    base = ReR(complex(1, 0)) + np.arctan(np.pi / lx) / np.pi - 1 / lx
    stairs = {str(n): base + waves[:n].sum(0) for n in NS}
    true = np.array([sum(1 for p in range(2, int(x) + 1) if all(p % q for q in range(2, p))) for x in X + 1e-9])
    for n in NS:
        print(n, 'ondas · error medio', round(float(np.abs(stairs[str(n)] - true)[5:].mean()), 3))
    out = pathlib.Path(__file__).resolve().parent.parent / 'src/data/riemann.json'
    out.parent.mkdir(exist_ok=True)
    json.dump({'zeros': [round(z, 5) for z in zeros], 'zetaStep': 0.04, 'zeta': curve, 'xMin': 2, 'xMax': 50, 'ns': NS,
               'stairs': [[round(float(v), 3) for v in stairs[str(n)]] for n in NS],
               'waves': [[round(float(v), 3) for v in w] for w in waves[:6]]}, open(out, 'w'), separators=(',', ':'))
    print(out, out.stat().st_size)
