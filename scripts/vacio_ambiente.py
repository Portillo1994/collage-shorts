"""Música original de «Vacío»: ambiente espacial sintetizado. Sin melodía ni efectos de sonido.

Un acorde grave que se sostiene y ondula (cada armónico respira a su ritmo y distinto en cada oído), un latido muy
suave por segundo y brillos lejanos. El acorde cambia despacio con la historia y todo se calcula en círculo:
el último segundo enlaza con el primero cuando el video se repite.
"""
import numpy as np

SR = 48000
nota = lambda m: 440 * 2 ** ((m - 69) / 12)


def ambiente(M, tramos=None, puntos=None, quieto=None, semilla=11):
    """Otro video cambia los acordes (`tramos`), la intensidad (`puntos`) y cuándo se detiene el latido (`quieto`); ver cifrado_ambiente.py"""
    n = int(M['fin'] * SR)
    dur = n / SR
    T = np.arange(n) / SR
    az = np.random.default_rng(semilla)
    giro = lambda f: max(1, round(f * dur)) / dur  # frecuencia que cierra vueltas enteras en el video

    # (inicio, bajo, notas del acorde, brillo): do menor → la bemol → fa menor → tensión → mi bemol mayor (calma) → do menor
    tramos = tramos or [
        (0, 36, (48, 55, 60, 63, 67, 70, 74), 0.9),
        (M['valle'], 32, (44, 56, 60, 63, 67, 70, 72), 0.85),
        (M['fondo'], 29, (41, 53, 56, 60, 63, 67, 72), 1.25),
        (M['atomo'], 36, (48, 55, 60, 61, 67, 72, 73), 0.75),
        (M['tierra'], 32, (44, 51, 56, 60, 62, 67, 74), 1.15),
        (M['respira'], 39, (51, 58, 62, 65, 67, 70, 74), 0.95),
        (M['final'], 36, (48, 55, 60, 63, 67, 70, 74), 0.9),
    ]
    cruce = 1.6  # segundos de fundido entre acordes

    def peso(i):
        a = tramos[i][0]
        b = tramos[i + 1][0] if i + 1 < len(tramos) else dur + 10
        entra = np.ones(n) if i == 0 else np.clip((T - a) / cruce + 0.35, 0, 1)
        sale = np.clip((b - T) / cruce + 0.65, 0, 1)
        return np.sin(np.pi / 2 * entra) ** 2 * np.sin(np.pi / 2 * sale) ** 2

    # capas: cada altura suena una sola vez aunque la compartan varios acordes, así el cambio es un movimiento y no un corte
    capas = {}
    for i, (_, bajo, acorde, brillo) in enumerate(tramos):
        w = peso(i)
        capas[('sub', bajo)] = capas.get(('sub', bajo), 0) + w
        for m in acorde:
            capas[('pad', m)] = capas.get(('pad', m), 0) + w * brillo

    y = np.zeros((n, 2))
    for (tipo, m), w in capas.items():
        f0 = nota(m)
        if tipo == 'sub':
            for h, g in ((1, 1.0), (2, 0.5), (3, 0.12)):
                lfo = 0.88 + 0.12 * np.sin(2 * np.pi * giro(0.13) * T + h)
                for c in (0, 1):
                    y[:, c] += 0.62 * g * w * lfo * np.sin(2 * np.pi * giro(f0 * h) * T + 0.25 * c * h)
            continue
        base = 0.52 * (nota(48) / f0) ** 0.55
        for h in range(1, 7):
            f = f0 * h
            if f > 4200:
                break
            g = base / h ** 1.35 / (1 + (f / 1500) ** 2)
            for c in (0, 1):
                for des in (-1, 1):  # dos voces apenas desafinadas: el batido lento
                    fase = az.uniform(0, 2 * np.pi)
                    lento = giro(az.uniform(0.18, 0.75))
                    onda = 0.55 + 0.45 * np.sin(2 * np.pi * lento * T + az.uniform(0, 2 * np.pi))
                    y[:, c] += 0.5 * g * w * onda * np.sin(2 * np.pi * giro(f * (1 + des * 0.0011 * (1 + 0.4 * c))) * T + fase)

    seco = np.zeros((n, 2))

    def pon(a, x, nivel, pan=0.0):
        i = (int(a * SR) + np.arange(len(x))) % n  # en círculo
        for c, g in enumerate((np.sqrt(0.5 * (1 - pan)), np.sqrt(0.5 * (1 + pan)))):
            np.add.at(seco[:, c], i, x * nivel * g * 1.41)

    # latido: grave y redondo, sin golpe seco
    x = np.arange(int(0.7 * SR)) / SR
    late = np.sin(2 * np.pi * np.cumsum(44 + 26 * np.exp(-x * 16)) / SR) * np.exp(-x / 0.17) * np.minimum(1, x / 0.012) ** 2
    late += 0.25 * np.sin(2 * np.pi * 132 * x) * np.exp(-x / 0.07) * np.minimum(1, x / 0.012) ** 2
    k = round(dur)
    q0, q1 = quieto or (M['atomo'] - 0.2, M['tierra'] - 0.3)
    for i in range(k):
        t = i * dur / k
        if not q0 < t < q1:  # dentro del átomo, el corazón se detiene
            pon(t, late, 0.34)
    # brillos lejanos, notas del acorde de ese momento
    x = np.arange(int(2.6 * SR)) / SR
    t = 0.75
    while t < dur - 0.3:
        i = max(j for j, tr in enumerate(tramos) if tr[0] <= t)
        f = nota(az.choice(tramos[i][2][2:]) + 24)
        pon(t, np.sin(2 * np.pi * f * x) * np.exp(-x / 0.55) * np.minimum(1, x / 0.03), 0.016, az.uniform(-0.8, 0.8))
        t += az.choice([1.0, 1.5, 2.0])

    # reverberación larga, también en círculo
    r = np.arange(int(5.5 * SR)) / SR
    for c in (0, 1):
        imp = az.standard_normal(len(r)) * np.exp(-r / 1.3) * np.minimum(1, r / 0.02)
        F, f = np.fft.rfft(imp, n), np.fft.rfftfreq(n, 1 / SR)
        F *= 1 / (1 + (140 / np.maximum(f, 1)) ** 4) / (1 + (f / 3200) ** 2)
        F /= np.sqrt((np.abs(np.fft.irfft(F, n)) ** 2).sum())
        total = y[:, c] + seco[:, c]
        y[:, c] = total + 0.45 * np.fft.irfft(np.fft.rfft(total) * F, n)

    # la intensidad sigue la historia: crece hacia la burbuja y la Tierra, se vacía en el átomo, descansa en «Respira»
    puntos = puntos or [(0, 0), (M['valle'], -1), (M['trepa'], 0.5), (M['fondo'], 2.5), (M['atomo'], 1), (M['atomo'] + 1.5, -2),
              (M['tierra'], -1), (M['golpe'], 3), (M['respira'] + 0.6, 0), (M['final'], -0.5), (M['fin'], 0)]
    g = np.interp(T, *zip(*puntos))
    return y * (10 ** (g / 20))[:, None]
