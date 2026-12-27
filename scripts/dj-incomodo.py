#!/usr/bin/env python3
"""«Momentos incómodos de un DJ»: arma videos/dj-incomodo.json. Un solo lugar (capa `cabina`), una sola noche y tres personas que lo interrumpen.

Los tiempos salen del pulso (B(n) = tiempo n de la música) y de VOZ: (escena, tiempo en que entra, duración). Mientras no hay voz grabada las
palabras se reparten solas; con la toma final se cambian aquí. Uso: python3 scripts/dj-incomodo.py  (luego scripts/dj-incomodo-audio.py)
"""
import json
import sys

# voz: trozos de la toma (public/audio/fuente/dj-incomodo-voz.mp3): (desde, hasta, segundo del video donde se pone)
TROZOS = [
    (0.0, 2.95, 0.0),  # ¿Qué es lo más incómodo…?
    (3.56, 4.05, 3.98), (4.38, 5.45, 4.5), (5.78, 6.55, 5.62), (6.60, 8.30, 6.40),  # Uno / sigues tocando / y atrás / ya te están moviendo el equipo
    (8.74, 9.40, 8.92), (9.67, 11.15, 9.55), (11.46, 12.80, 10.83), (13.04, 14.40, 12.40),  # Dos / estás en pleno techno / y te piden una cumbia / porque es su cumpleaños
    (14.80, 15.38, 14.80), (15.66, 18.22, 15.26),  # Tres / alguien deja su vaso encima de la mezcladora
    (18.75, 19.50, 18.74), (19.87, 21.15, 19.50), (21.49, 23.22, 20.875),  # Y la peor / quieres parar la otra / y pausas la que estaba sonando
    (23.61, 24.70, 24.15), (25.00, 26.48, 25.98),  # Tú levantas la mano / como si fuera a propósito
    (27.09, 28.29, 28.12),  # ¿Cuál te ha tocado a ti?
]
# inicio de cada palabra en la toma (Whisper, ajustado con los silencios medidos)
HABLA = {
    "gancho": [0.03, 0.2, 0.36, 0.5, 0.8, 1.42, 1.56, 1.68, 1.86, 2.18, 2.34, 2.44, 2.78],
    "equipo": [3.6, 4.43, 4.72, 5.81, 5.9, 6.65, 6.88, 7.04, 7.26, 7.62, 7.74, 8.13],
    "cumbia": [8.78, 9.71, 9.92, 10.14, 10.52, 11.51, 11.58, 11.72, 11.96, 12.18, 13.08, 13.26, 13.48, 13.56, 14.26],
    "vaso": [14.84, 15.7, 15.98, 16.22, 16.42, 16.76, 17.18, 17.36, 17.46, 18.08],
    "peor": [18.79, 18.88, 19.0, 19.91, 20.12, 20.38, 20.6, 21.52, 21.75, 22.1, 22.24, 22.36, 22.58, 23.08],
    "mano": [23.65, 23.72, 24.12, 24.26, 25.04, 25.24, 25.38, 25.58, 25.66, 26.32],
    "cierre": [27.13, 27.26, 27.4, 27.44, 27.7, 27.9, 28.25],
}
CORTA = {"gancho": [5], "equipo": [8], "vaso": [5], "peor": [9]}  # palabra donde empieza otro letrero


def en_video(s):
    """segundo de la toma -> segundo del video"""
    a, _, p = [x for x in TROZOS if x[0] <= s + 0.001][-1]
    return p + s - a



T = 60 / 122.04
B = lambda n: round(n * T, 3)
PAUSA, DROP, FIN = 43, 52, 64
ESC = [  # id, tiempo de entrada, texto, segundos que tarda en decirse, palabras clave
    ("gancho", 0, "¿Qué es lo más incómodo que le puede pasar a un DJ?", 2.9, ["incómodo", "DJ"]),
    ("equipo", 8, "Uno: sigues tocando… y atrás ya te están moviendo el equipo.", 3.9, ["moviendo", "equipo"]),
    ("cumbia", 18, "Dos: estás en pleno techno… y te piden una cumbia. Porque es su cumpleaños.", 5.2, ["cumbia", "cumpleaños"]),
    ("vaso", 30, "Tres: alguien deja su vaso encima de la mezcladora.", 3.3, ["vaso", "mezcladora"]),
    ("peor", 38, "Y la peor: quieres parar la otra… y pausas la que estaba sonando.", 3.6, ["otra", "pausas", "sonando"]),
    ("silencio", 45.6, "", 0, []),  # nadie dice nada: solo miran
    ("mano", 49, "Tú levantas la mano… como si fuera a propósito.", 3.2, ["mano", "propósito"]),
    ("cierre", 57, "¿Cuál te ha tocado a ti?", 1.7, ["tocado"]),
]


def cam(x, y, z, sx=540, sy=1000):
    """el punto (x, y) del plano del DJ cae en (sx, sy) de la pantalla con acercamiento z"""
    return [round(z * (x - 540) - (sx - 540), 1), round(z * (y - 1000) - (sy - 1000), 1), z]


# ---- cámara: (segundo, encuadre, cómo llega). "hold" = corte
CAM = [
    (0, cam(420, 1000, 1.22, 520, 1010), "hold"), (B(4), cam(400, 960, 1.42, 530, 960), "smooth"), (B(8) - 0.02, cam(370, 900, 1.75, 520, 900), "smooth"),
    (B(8), cam(560, 1090, 1.02, 540, 1060), "hold"), (B(11.5), cam(570, 1090, 1.08, 540, 1060), "smooth"), (B(12.4), cam(590, 1080, 1.1, 520, 1060), "back"), (B(16) - 0.02, cam(596, 1080, 1.08, 520, 1060), "smooth"),
    (B(16), cam(370, 880, 1.95, 520, 900), "hold"), (B(18) - 0.02, cam(370, 875, 2.15, 520, 900), "smooth"),
    (B(18), cam(380, 1000, 1.35, 500, 1020), "hold"), (B(22.2), cam(420, 1000, 1.3, 520, 1020), "smooth"),
    (B(23.6), cam(490, 900, 1.72, 540, 930), "back"), (B(25.9), cam(472, 880, 1.95, 540, 920), "smooth"),
    (B(26), cam(700, 900, 1.8, 510, 960), "hold"), (B(28), cam(700, 890, 1.92, 510, 960), "smooth"), (B(28) + 0.02, cam(530, 1000, 1.3, 510, 1020), "hold"), (B(30) - 0.02, cam(530, 990, 1.36, 510, 1020), "smooth"),
    (B(30), cam(590, 1110, 2.25, 540, 1050), "hold"), (B(33.5), cam(600, 1110, 2.45, 540, 1050), "smooth"), (B(33.5) + 0.02, cam(540, 1070, 1.2, 540, 1040), "hold"), (B(35.6), cam(530, 1100, 1.42, 540, 1040), "smooth"),
    (B(36.2), cam(480, 1050, 1.6, 520, 1000), "back"), (B(38) - 0.02, cam(450, 1000, 1.7, 520, 960), "smooth"),
    (B(38), cam(350, 900, 1.6, 500, 930), "hold"), (B(40.5), cam(350, 885, 1.8, 500, 920), "smooth"),
    (B(47), cam(350, 880, 1.7, 520, 920), "hold"), (B(49) - 0.02, cam(350, 875, 2.05, 520, 920), "smooth"),
    (B(49), cam(420, 1000, 1.2, 520, 1000), "hold"), (B(DROP) - 0.02, cam(400, 960, 1.34, 520, 960), "smooth"), (B(DROP) + 0.12, cam(440, 1000, 1.1, 540, 1010), "out"), (B(54), cam(430, 1000, 1.14, 530, 1010), "smooth"),
    (B(56), cam(360, 880, 1.8, 510, 910), "hold"), (B(57) - 0.02, cam(360, 880, 1.9, 510, 910), "smooth"),
    (B(57), cam(480, 1060, 1.0, 520, 1040), "hold"), (B(62.6), cam(470, 1050, 1.04, 520, 1030), "smooth"), (B(FIN), cam(420, 1000, 1.22, 520, 1010), "smooth"),
]
pista = lambda i: [[round(t, 3), c[i], e] for t, c, e in CAM]
H = "hold"
W = lambda a, b, on=1, off=0: [[0, off], [a, on, H], [b, off, H]]  # encendido solo entre a y b


def tirones(a, b, base, paso, fuerza):
    """jalones al pulso: cada tiempo gana un poco y regresa"""
    out, n = [], a
    while n < b:
        out += [[B(n) + 0.12, base + paso * (n - a) + fuerza, "out"], [B(n) + 0.44, base + paso * (n - a + 1), "smooth"]]
        n += 1
    return out


tracks = {
    "cx": pista(0), "cy": pista(1), "z": pista(2),
    "foco": [[0, 0], [B(5), 0], [B(8) - 0.02, 5], [B(8), 0, H], [B(16), 6, H], [B(18), 0, H], [B(22.8), 0], [B(23.4), 4], [B(28), 0, H], [B(30), 6, H], [B(33.5), 0, H], [B(38), 3, H], [B(45), 0, H], [B(47), 3, H], [B(49), 0, H], [B(56), 4, H], [B(57), 0, H]],
    "nivel": [[0, 0.3], [B(12), 0.3], [B(12.6), 0.5, "back"], [B(23), 0.5], [B(23.6), 0.66, "back"], [B(33.5), 0.66], [B(35), 0.86, "back"], [B(38), 0.86], [B(PAUSA), 1.05], [B(PAUSA) + 0.3, 0], [B(DROP), 0], [B(DROP) + 0.1, 0.8], [B(56), 0.45]],
    "apagon": [[0, 0], [B(PAUSA), 1, H], [B(DROP), 0, H]],
    "quieto": [[0, 0], [B(PAUSA), 1, H], [B(DROP), 0, H]],
    "pov": [[0, 0], [B(45), 1, H], [B(47), 0, H], [B(54), 1, H], [B(56), 0, H]],
    "povZ": [[B(45), 0], [B(47), 1.6, "smooth"], [B(54), 0, H], [B(56), 1]],
    "confeti": [[0, -1], [B(26), B(26), H], [B(30), -1, H], [B(DROP), B(DROP), H], [B(60), -1, H]],
    "bx": [[0, 2000], [B(8), 640, H], [B(10), 640]] + [[t, v, e] for t, v, e in tirones(10.5, 12, 640, 16, 22)] + [[B(12.4), 696, "out"], [B(12.7), 676, "back"]] + tirones(13, 16, 676, 62, 16) + [[B(18), 2000, H], [B(57), 2000]],
    "br": [[0, 0], [B(10.4), 0], [B(10.9), 7, "back"], [B(18), 7]],
    "slack": [[0, 1], [B(8), 1], [B(12), 0.75], [B(12.4), 0, "out"]],
    "tension": [[0, 0], [B(12.4), 1, H], [B(16), 0, H]],
    # vaso: llega en la mano, tiembla, camina hasta la orilla y se cae a la mano del DJ
    "von": [[0, 0], [B(30), 1, H], [B(35.2), 2, H], [B(41), 0, H], [B(58), 2, H]],
    # 1 solo mientras alguien lo carga: ahí sigue a esa mano; sobre la mesa se queda quieto aunque pase una mano cerca
    "vmano": [[0, 0], [B(30), 1, H], [B(31.5), 1], [B(32), 0], [B(35.6), 0], [B(35.9), 1], [B(39.6), 1], [B(40), 0], [B(58), 1, H]],
    "vx": [[0, 760], [B(30), 700, H], [B(32), 604, "smooth"], [B(33), 604], [B(34.6), 640], [B(35.2), 662, "in"], [B(35.9), 668], [B(36.4), 600, "smooth"], [B(38), 428, H], [B(39.2), 426], [B(40), 470], [B(58), -108, H], [B(60), 196, "back"], [B(62.8), 196], [B(63.8), -108, "in"]],
    "vy": [[0, 1040], [B(30), 1070, H], [B(31.2), 1090], [B(32), 1196, "in"], [B(34.6), 1200], [B(35.2), 1222, "in"], [B(35.9), 1345, "in"], [B(36.4), 1300, "back"], [B(38), 1064, H], [B(39.2), 1060], [B(40), 1200], [B(58), 1092, H]],
    "vr": [[0, 0], [B(34.6), 0], [B(35.2), 34, "in"], [B(35.9), 58], [B(36.3), 0, "back"], [B(38), -34, H], [B(39.2), -40], [B(40), 0]],
    "inserto": W(B(39.8), B(45)),
    "dedoX": [[0, 806], [B(42.1), 806], [B(42.95), 270, "smooth"]],
    "acerca": [[0, 1], [B(41.9), 1.02], [B(PAUSA), 1.05, "smooth"], [B(45), 1.08]],
    "dedo": [[0, 0], [B(40), 0.0], [B(40.8), 0.62], [B(41.8), 0.7], [B(42.3), 0.05], [B(PAUSA), 1, "in"], [B(43.6), 1], [B(44.3), 0.15, "out"]],
    "pausa": [[0, 0], [B(PAUSA), 1, H]],
    "gira": [[0, 0], [B(39.8), 39.8, H], [B(PAUSA), PAUSA, "linear"], [B(PAUSA) + 0.35, PAUSA + 0.3, "out"], [B(45), PAUSA + 0.3]],
    "toque": [[0, 0], [B(2.6), 0], [B(3.5), 1, "back"], [B(4), 0.93], [B(4.4), 1], [B(5.2), 1], [B(6.2), 0, "in"], [B(61.2), 0], [B(62), 1, "back"], [B(62.5), 0.93], [B(63), 1], [B(63.8), 0, "in"]],
    "tx": [[0, 515]], "ty": [[0, 1085], [B(60), 1060, H]],
    "frente": [[0, 1], [B(16), 0, H], [B(18), 1, H], [B(22), 0], [B(33.5), 1, H], [B(38), 0, H], [B(49), 1, H], [B(56), 0, H], [B(57), 1, H]],
}

# ---- quién es quién
DJ = {"skin": "#c98a5b", "hair": "curly", "hairColor": "#2a1712", "beard": "mustache", "outfit": "tee", "top": "#ffb21f", "bottom": "#34388a", "headphones": "#ff4a1f", "shoes": "#fff1d6"}
TEC = {"skin": "#8f5a37", "hair": "short", "hairColor": "#1d1524", "beard": "full", "outfit": "tee", "top": "#19a08c", "bottom": "#20244f", "hat": "cap", "hatColor": "#19a08c", "shoes": "#0d0d18"}
ELLA = {"skin": "#e0a878", "hair": "long", "hairColor": "#4a1c14", "lashes": True, "outfit": "tee", "top": "#ff4fa3", "bottom": "#4a2a8c", "shoes": "#ffffff"}
WEY = {"skin": "#f0c39a", "hair": "side", "hairColor": "#8a4a1c", "beard": "goatee", "outfit": "shirt", "top": "#7f8cff", "bottom": "#2b2450", "shades": True, "shoes": "#d8ff2e"}

plato = lambda a, b: [[B(a), 160], *[[B(n / 2), 160 + (12 if n % 2 else -10)] for n in range(int(a * 2) + 1, int(b * 2))]]
dj = {
    "id": "dj", "who": DJ, "extra": "abierta", "h": 900, "luz": 1,
    "acts": [
        {"at": 0, "back": True, "face": "happy"},
        {"at": B(4.6), "back": False, "side": "right", "face": "surprised", "look": [0.9, 0.1]},
        {"at": B(6.1), "side": "front", "face": "worried", "look": [0, 0]},
        {"at": B(8), "back": True},
        {"at": B(12.4), "back": False, "side": "right", "face": "surprised", "look": [0.9, 0.35]},
        {"at": B(13.4), "face": "worried", "look": [0.9, 0.2]},
        {"at": B(16), "face": "angry", "look": [0.9, 0.2]},
        {"at": B(16.7), "side": "front", "face": "neutral", "look": [0, 0]},
        {"at": B(18), "side": "right", "face": "grin", "look": [0.2, 0.1], "shut": True},
        {"at": B(23.4), "side": "right", "face": "surprised", "look": [0.9, 0.2], "shut": False},
        {"at": B(24.2), "side": "right", "face": "neutral", "look": [0.8, 0.2]},
        {"at": B(24.9), "side": "front", "face": "neutral", "look": [0.05, 0]},
        {"at": B(26), "side": "right", "face": "neutral", "look": [0.9, 0]},
        {"at": B(28), "side": "right", "face": "worried", "look": [0.9, 0]},
        {"at": B(28.9), "side": "front", "face": "grin", "look": [0, 0]},
        {"at": B(30), "back": True},
        {"at": B(34.1), "back": False, "side": "right", "face": "worried", "look": [0.9, 0.9]},
        {"at": B(34.8), "face": "surprised", "look": [0.8, 1]},
        {"at": B(36.4), "side": "right", "face": "worried", "look": [0.7, 0.8]},
        {"at": B(37), "side": "front", "face": "neutral", "look": [0, 0]},
        {"at": B(38), "side": "right", "face": "worried", "look": [0.2, -0.2]},
        {"at": B(39.4), "side": "left", "face": "neutral", "look": [-0.7, 0.8]},
        {"at": B(46), "side": "right", "face": "surprised", "look": [0.7, 0]},
        {"at": B(47.9), "side": "front", "face": "worried", "look": [0, 0]},
        {"at": B(49), "back": True},
        {"at": B(56), "back": False, "side": "right", "face": "happy", "look": [0, 0]},
        {"at": B(57), "side": "front", "face": "talk", "look": [0, 0]},
        {"at": B(59), "side": "right", "face": "worried", "look": [0.9, 0]},
        {"at": B(60.6), "side": "front", "face": "neutral", "look": [0, 0]},
        {"at": B(62.6), "face": "worried", "look": [0.6, -0.6]},
        {"at": B(63.4), "back": True, "face": "happy"},
    ],
    "dances": [{"at": 0, "dance": "groove"}, {"at": B(4.4)}, {"at": B(8), "dance": "groove"}, {"at": B(12)}, {"at": B(18), "dance": "groove"}, {"at": B(22.9)}, {"at": B(30), "dance": "groove"}, {"at": B(33.5)}, {"at": B(DROP), "dance": "groove"}, {"at": B(56)}, {"at": B(63.4), "dance": "groove"}],
    "manos": [[0, "plana", "plana"], [B(4.6), "plana", "abierta"], [B(8), "plana", "plana"], [B(12.4), "plana", "abierta"], [B(18), "plana", "puno"], [B(23), "abierta", "abierta"], [B(24.8), "suelta", "suelta"], [B(28.9), "abierta", "abierta"], [B(30), "plana", "plana"], [B(34.1), "plana", "abierta"],
              [B(36.1), "plana", "puno"], [B(38), "plana", "puno"], [B(47), "abierta", "abierta"], [B(49), "plana", "abierta"], [B(56), "puno", "puno"], [B(57), "suelta", "suelta"], [B(59), "suelta", "abierta"], [B(63.4), "plana", "plana"]],
    "tracks": {
        "x": [[0, 330], [B(13), 330], [B(16) - 0.02, 368], [B(16), 330, H]], "y": [[0, 1668]],
        "ix": plato(0, 4.5) + [[B(8), 160]] + plato(8.5, 18)[1:] + [[B(18), 160], [B(30), 160, H], [B(38), 156], [B(49), 160, H], [B(FIN), 160]],
        "iy": [[0, 1166]],
        "ik": [[0, 1], [B(22.9), 1], [B(23.3), 0], [B(30), 1, H], [B(46.9), 1], [B(47), 0, H], [B(49), 1, H], [B(55.9), 1], [B(56), 0, H], [B(63.3), 0], [B(63.4), 1, H]],
        "dx": [[0, 470], [B(4.6), 470], [B(5), 520, "back"], [B(8), 470, H], [B(12.4), 470], [B(12.9), 530, "back"], [B(16), 530], [B(18), 505, H], [B(22.9), 505], [B(30), 470, H], [B(34.6), 500], [B(35.8), 664, "out"], [B(36.4), 598, "smooth"], [B(38), 462, H], [B(39.2), 460], [B(40), 496], [B(49), 470, H], [B(50.3), 470], [B(51.2), 455, "back"], [B(56), 455], [B(57), 440, H], [B(58.4), 470], [B(63.4), 470, H]],
        "dy": [[0, 1180], [B(4.6), 1180], [B(5), 1080, "back"], [B(8), 1180, H], [B(12.4), 1180], [B(12.9), 1070, "back"], [B(16), 1070], *[[B(18 + n / 2), 700 if n % 2 else 800, "back" if n else H] for n in range(10)], [B(30), 1180, H], [B(34.6), 1150], [B(35.8), 1350, "out"], [B(36.4), 1255, "smooth"], [B(38), 1030, H], [B(39.2), 1026], [B(40), 1150], [B(49), 1180, H], [B(50.3), 1180], [B(51.2), 640, "back"], [B(56), 640], [B(57), 1060, H], [B(63.4), 1180, H]]
        + [],
        "dk": [[0, 1], [B(6.2), 1], [B(7), 0], [B(8), 1, H], [B(22.9), 1], [B(23.3), 0], [B(29.9), 0], [B(30), 1, H], [B(46.9), 1], [B(47), 0, H], [B(49), 1, H], [B(55.9), 1], [B(56), 0, H], [B(63.3), 0], [B(63.4), 1, H]],
        "inclina": [[0, 2], [B(3.5), 2], [B(3.8), -5, "out"], [B(4.6), -4], [B(8), 2, H], [B(12.4), 2], [B(12.8), -7, "back"], [B(16), -4], [B(18), 5, H], [B(23), 5], [B(23.4), -11, "back"], [B(24.8), -6], [B(28), -3, H], [B(30), 2, H], [B(34.8), 4], [B(35.8), 17, "out"], [B(36.6), 6], [B(38), -2, H], [B(47), -4, H], [B(49), 0, H], [B(56), 0], [B(59), -4], [B(63), 2]],
        "baja": [[0, 6], [B(35), 6], [B(35.8), 56, "out"], [B(36.6), 14], [B(49), 6]],
        "p1x": [[0, -48], [B(12.4), -48], [B(12.8), -62, "out"], [B(18), -48, H], [B(35), -48], [B(35.8), -84, "out"], [B(38), -48, H]],
        "p2x": [[0, 48], [B(12.4), 48], [B(12.8), 86, "out"], [B(18), 48, H], [B(35), 48], [B(35.8), 120, "out"], [B(38), 48, H]],
        "p2y": [[0, 0], [B(12.4), 0], [B(12.6), -50, "out"], [B(12.8), 14, "in"], [B(18), 0, H]],
        "sudor": [[0, 0], [B(33.8), 1, H], [B(56), 0, H]],
    },
}
mueve = [[t, v] for t, v, *_ in tracks["bx"] if B(8) < t < B(18)]
tec = {
    "id": "tec", "who": TEC, "extra": "gafete", "h": 880, "luz": -1, "lleva": "bocina",
    "acts": [{"at": 0, "side": "left", "face": "happy", "look": [-0.7, 0.4]}, {"at": B(10.4), "face": "grin", "look": [-0.7, 0.2]}, {"at": B(12.4), "face": "surprised", "look": [-0.8, 0.8]}, {"at": B(13.4), "face": "grin", "look": [-0.7, -0.1]},
             {"at": B(57), "side": "left", "face": "grin", "look": [-0.8, -0.1], "pose": "idle"}, {"at": B(60), "look": [-0.5, 0]}],
    "manos": [[0, "puno", "puno"], [B(57), "suelta", "suelta"]],
    "tracks": {
        "on": [[0, 0], [B(8), 1, H], [B(18), 0, H], [B(57.9), 1, H]],
        "x": [[0, 1330], [B(8), 1330, H], [B(10), 850, "out"], [B(10.5), 850]] + [[t, round(v + 200, 1), "smooth"] for t, v in mueve if t > B(10.5)] + [[B(57.9), 1330, H], [B(59), 862, "back"], [B(62.8), 862], [B(63.8), 1330, "in"]],
        "y": [[0, 1690], [B(18), 1690], [B(57.9), 1620, H]],
        "ix": [[0, 580]] + [[t, round(v - 48, 1)] for t, v in mueve], "iy": [[0, 1240], [B(10.9), 1222]],
        "dx": [[0, 812]] + [[t, round(v + 172, 1)] for t, v in mueve], "dy": [[0, 1330]],
        "ik": [[0, 0], [B(9.7), 0], [B(10.1), 1], [B(18), 0, H]], "dk": [[0, 0], [B(9.7), 0], [B(10.1), 1], [B(18), 0, H]],
        "vivo": [[0, 0], [B(18), 1, H]],  # carga la bocina: las manos van pegadas a ella
        "inclina": [[0, -7], [B(9.6), -7], [B(10.2), -3], [B(10.8), 11, "back"]] + [[t, 13 if i % 2 == 0 else 8] for i, (t, v) in enumerate(mueve) if t > B(10.9)] + [[B(18), 0, H]],
        "baja": [[0, 6], [B(10), 6], [B(10.8), 30], [B(18), 6, H]],
        "p1x": [[0, -48], [B(10), -48], [B(10.8), -72]], "p2x": [[0, 48], [B(10), 48], [B(10.8), 74]],
    },
}
ella = {
    "id": "ella", "who": ELLA, "h": 850, "luz": -1, "lleva": "celular",
    "acts": [{"at": 0, "side": "left", "face": "grin", "look": [-0.8, 0]}, {"at": B(23.4), "face": "talk", "look": [-0.8, 0]}, {"at": B(25), "face": "grin"}, {"at": B(26), "side": "front", "pose": "cheer", "face": "grin", "look": [0, 0]}, {"at": B(28), "side": "left", "pose": "cheer", "look": [-0.8, 0]},
             {"at": B(57), "side": "left", "pose": "idle", "face": "talk", "look": [-0.8, 0]}],
    "dances": [{"at": B(26), "dance": "jump"}, {"at": B(28), "dance": "groove"}],
    "manos": [[0, "puno", "suelta"], [B(26), "abierta", "abierta"], [B(57), "puno", "suelta"]],
    "tracks": {
        "gorro": [[0, 0], [B(26), 1, H]],  # el gorro sale con «cumpleaños»
        "on": [[0, 0], [B(21.6), 1, H], [B(30), 0, H], [B(57), 1, H]],
        "x": [[0, 1300], [B(21.6), 1300, H], [B(23.1), 734, "out"], [B(26), 722], [B(28), 730, H], [B(57), 1250, H], [B(58), 662, "back"], [B(62.8), 662], [B(63.9), 1300, "in"]],
        "y": [[0, 1684], [B(30), 1684], [B(57), 1650, H]],
        "ix": [[0, 960], [B(22.8), 960], [B(23.6), 540, "back"], [B(25.9), 530], [B(57), 1050, H], [B(58), 502, "back"], [B(62.8), 502], [B(63.9), 1130, "in"]],
        "iy": [[0, 1120], [B(22.8), 1120], [B(23.6), 985, "back"], [B(25.9), 975], [B(57), 1136, H]],
        "ik": [[0, 1], [B(26), 0, H], [B(57), 1, H]], "dk": [[0, 0]], "dx": [[0, 0]], "dy": [[0, 0]],
        "inclina": [[0, -8], [B(23), -9], [B(25), -4], [B(26), 0, H], [B(57), -6, H]], "baja": [[0, 6]],
    },
}
wey = {
    "id": "wey", "who": WEY, "h": 890, "luz": -1,
    "acts": [{"at": 0, "side": "left", "face": "happy", "look": [-0.8, 0.6]}, {"at": B(32.6), "side": "right", "face": "grin", "look": [0.6, 0]}, {"at": B(33.5), "side": "front", "face": "grin", "pose": "cheer", "look": [0, 0]}, {"at": B(57), "side": "right", "pose": "idle", "face": "grin", "look": [0.8, 0]}],
    "dances": [{"at": B(33.5), "dance": "groove"}, {"at": B(57)}],
    "manos": [[0, "puno", "suelta"], [B(32.2), "abierta", "suelta"], [B(57), "suelta", "puno"]],
    "tracks": {
        "on": [[0, 0], [B(30), 1, H], [B(38), 0, H], [B(58), 1, H]],
        "x": [[0, 962], [B(32.3), 962], [B(33.4), 1010], [B(33.5), 850, H], [B(36), 890], [B(37), 1220, "in"], [B(58), -260, H], [B(60), 84, "back"], [B(62.8), 84], [B(63.8), -260, "in"]],
        "y": [[0, 1650], [B(58), 1640, H]],
        "ix": [[0, 712], [B(30), 712, H], [B(32), 630, "smooth"], [B(32.3), 632], [B(33.3), 800, "smooth"]],
        "iy": [[0, 1018], [B(30), 1018, H], [B(31.2), 1038], [B(32), 1144, "in"], [B(32.3), 1136], [B(33.3), 1000]],
        "ik": [[0, 1], [B(33.4), 1], [B(33.5), 0, H]], "dk": [[0, 0], [B(58), 1, H]], "dx": [[0, -90], [B(58), -90, H], [B(60), 214, "back"], [B(62.8), 214], [B(63.8), -90, "in"]], "dy": [[0, 1040]],
        "inclina": [[0, -8], [B(32.4), 2]], "baja": [[0, 8]],
    },
}

capa = {"type": "cabina", "x": 0, "y": 0, "enter": "none", "vida": 1, "cortes": [round(t, 3) for t, _, e in CAM if e == "hold"], "tracks": tracks, "actores": [wey, tec, ella, dj]}
# el corte de escena no cambia nada en el dibujo: es la misma capa con otro t0
CORTES = [("gancho", 0), ("equipo", 8), ("cumbia", 18), ("vaso", 30), ("peor", 38), ("silencio", 45.6), ("mano", 49), ("cierre", 57)]
HITS = {
    "gancho": [(3.4, "pop", 0.8), (4.5, "zoom-in", 0.6)], "equipo": [(12.4, "golpe", 0.9), (16, "zoom-in", 0.6)], "cumbia": [(22.6, "swish", 0.8), (26, "pop", 0.9)],
    "vaso": [(32, "golpe", 0.6), (34.1, "tic", 0.8), (35.1, "swish", 0.9), (36, "pop", 0.8)], "peor": [(PAUSA, "tic", 1.0)], "silencio": [], "mano": [(DROP, "impacto", 0.9)], "cierre": [(58, "pop", 0.6), (59, "pop", 0.6), (60, "pop", 0.6), (62, "golpe", 0.5)],
}
escenas, txt = [], {e[0]: e for e in ESC}
for i, (sid, n) in enumerate(CORTES):
    fin = CORTES[i + 1][1] if i + 1 < len(CORTES) else FIN
    _, _, frase, _, clave = txt[sid]
    pal = frase.split()
    ini = HABLA.get(sid, [0])
    assert len(ini) == len(pal) + 1, (sid, len(pal), len(ini))
    words = []
    for j, w in enumerate(pal):
        t0, t1 = en_video(ini[j]), en_video(ini[j + 1] - 0.03)
        words.append({"word": w, "start": round(t0 - B(n), 2), "end": round(min(t1, t0 + 0.75) - B(n), 2), **({"cut": True} if j in CORTA.get(sid, []) else {})})
    escenas.append({
        "id": f"dj-{sid}", "duration": round(B(fin) - B(n), 3), "transition": "cut", **({"narration": frase, "captionKeywords": clave, "captionWords": words} if pal else {}),
        "bg": {"type": "space", "glow": "#3a1147", "glowY": 900}, "hits": [{"at": round(B(b) - B(n), 3), "file": f, "vol": v} for b, f, v in HITS[sid]],
        "layers": [{**capa, "t0": B(n)}],
    })
PORTADA = {"kicker": "¿Eres DJ?", "kickerSize": 84, "lines": [[["¿QUÉ ES LO MÁS", None]], [["INCÓMODO?", "#ff4a1f"]]], "at": 1.0,
           "scene": {"id": "dj-portada", "duration": 3, "bg": {"type": "space", "glow": "#3a1147", "glowY": 900}, "layers": [{**capa, "t0": 22.45}]}}
if "--voz" in sys.argv:  # solo la usa dj-incomodo-audio.py
    print(json.dumps(TROZOS))
    sys.exit()
json.dump({
    "title": "¿Qué es lo más incómodo que le puede pasar a un DJ?", "fps": 30, "cover": PORTADA, "bpm": 122.04, "beatRests": [[PAUSA, DROP]], "grain": 0.05, "sfx": True, "sfxVolume": 0.28, "sfxPack": "neon",
    "voiceover": "audio/dj-incomodo.mp3", "music": "audio/dj-incomodo-musica.mp3", "musicVolume": 1, "captions": {"mode": "title", "y": 236, "size": 78}, "scenes": escenas,
}, open("videos/dj-incomodo.json", "w"), ensure_ascii=False, indent=1)
print(f"{B(FIN)} s, {len(escenas)} escenas")
