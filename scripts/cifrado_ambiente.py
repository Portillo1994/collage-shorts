"""Música original de «Cifrado»: el mismo ambiente sintetizado de «Vacío» con otros acordes, en re menor."""
import vacio_ambiente


def ambiente(M):
    # re menor → si bemol → sol menor (la computadora cuántica) → fa mayor (la red) → tensión (el atajo) → re menor
    tramos = [
        (0, 38, (50, 57, 62, 65, 69, 72, 76), 0.9),
        (M['primos'], 34, (46, 53, 58, 62, 65, 69, 74), 0.85),
        (M['cuantica'], 31, (43, 55, 58, 62, 65, 70, 74), 1.15),
        (M['red'], 29, (41, 53, 57, 60, 64, 67, 72), 1.1),
        (M['claude'], 34, (46, 53, 57, 62, 64, 69, 76), 1.2),
        (M['detalle'], 36, (48, 55, 58, 64, 67, 70, 74), 0.9),
        (M['sola'], 38, (50, 57, 62, 64, 69, 74, 76), 0.8),
        (M['final'], 38, (50, 57, 62, 65, 69, 72, 76), 0.95),
    ]
    puntos = [(0, 0), (M['grieta'], 1), (M['primos'] + 0.5, -1), (M['cuantica'], 0.5), (M['resuelve'] + 0.4, 2), (M['red'] + 0.6, 0), (M['dimensiones'] + 0.5, 1.5),
              (M['claude'] + 0.5, 0), (M['atajo'], 2.5), (M['detalle'] + 0.5, -0.5), (M['inmensa'] + 0.3, 2), (M['choca'] + 0.5, -1), (M['sola'] + 0.5, -2), (M['final'] + 0.5, 0), (M['fin'], 0)]
    return vacio_ambiente.ambiente(M, tramos, puntos, (M['choca'] - 0.1, M['final'] - 0.2), 23)
