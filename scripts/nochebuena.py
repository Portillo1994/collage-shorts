"""Genera videos/nochebuena.json. Los tiempos salen de `di()`; al tener la voz, cámbialos por los de Whisper."""
import json, os
def di(a, b, txt):
    ws = txt.split(); w = [len(x) + 2.2 for x in ws]; k = (b - a) / sum(w); o = []
    for x, n in zip(ws, w): o.append({"word": x, "start": round(a, 2), "end": round(a + n * k, 2)}); a += n * k
    return o
K = lambda *p: [{"t": t, "v": v} for t, v in p]
F = dict(x=540, y=790, size=580, halo="#ff7048")
def flor(**k): return {"id": "flor", "type": "flower", **F, "enter": "none", "at": -1, "depth": 0, "z": 20, **k}
def prop(kind, x, y, z, d=0, **k): return {"type": "prop", "kind": kind, "x": x, "y": y, "z": z, "depth": d, "enter": "none", "at": -1, **k}
def town(p, d, z, **k): return {"type": "town", "x": 0, "y": 0, "wide": True, "parts": [p], "depth": d, "z": z, "enter": "none", "at": -1, **k}
def quien(who, x, y, s, poses, **k): return {"type": "person", "who": who, "x": x, "y": y, "scale": s, "enter": "none", "at": -1, "depth": 0, "z": 40, "poses": poses, **k}
def txt(t, x, y, at, size=44, out=None, **k):
    l = {"type": "label", "variant": "cita", "text": t, "size": size, "x": x, "y": y, "at": at, "enter": "fade", "depth": 0, "z": 60, **k}
    if out: l["opacity"] = K((out, 1), (out + .3, 0))
    return l
NOCHE = dict(top="#0b081a", mid="#2c1d58", bottom="#4a2560"); ANTES = dict(top="#0a0a22", mid="#1d2058", bottom="#5a2a5e"); CELDA = dict(top="#0d0812", mid="#2a1626", bottom="#3a1c22")
cielo = lambda m: {"type": "night", "seed": "nb", **m}
base = dict(handheld=0)
der = dict(light="right", glow="#ffb454"); izq = dict(light="left", glow="#ffb454")  # de qué lado les llega la luz
def viaje(S, C, tomas, *extra):
    """Cámara por encuadres: cada toma es (inicio, duración, aumento, centro, ritmo). `extra` = órbitas y giros, que se suman."""
    mv = [{"move": "pan", "at": -1, "dur": .1, "to": list(C)}]; z = S
    for at, dur, s1, c, ease in tomas:
        mv.append({"move": "zoom-in" if s1 >= z else "zoom-out", "at": at, "dur": dur, "amount": max(s1, z) / min(s1, z), "to": list(c), "ease": ease}); z = s1
    return {"start": {"focus": [540, 960], "scale": S}, "moves": mv + list(extra)}
def orbita(at, dur, px): return {"move": "orbit", "at": at, "dur": dur, "amount": px, "ease": "soft"}
def giro(at, dur, g, ease="soft"): return {"move": "roll", "at": at, "dur": dur, "amount": g, "ease": ease}
# empalmes: el último encuadre de una escena es el primero de la siguiente, siempre con la flor en el mismo lugar
INICIO, J1, J2, J3, J4 = (1.8, (540, 752)), (1.6, (540, 790)), (1.25, (540, 880)), (2.85, (540, 688)), (1.56, (540, 800))
hoy = [
 prop("ventana", 540, 915, 5), prop("mesa", 540, 1350, 8), prop("maceta", 540, 1140, 18), prop("destello", 540, 915, 22),
]
def ninos(pa, pb): return [quien("hoy-ella", 262, 1850, .74, pa, kid=True, tone="#e0a030", **der), quien("hoy", 796, 1870, .72, pb, **izq)]
A = {"id": "hoy", "duration": 6.4, **base, "transition": "cut", "captionKeywords": ["nochebuena", "flor"],
 "narration": "¿Por qué le dices «nochebuena» a esta flor? Hay un problema: lo rojo ni siquiera es la flor.",
 "captionWords": di(0, 2.8, "¿Por qué le dices «nochebuena» a esta flor?") + di(3.3, 4.2, "Hay un problema:") + di(4.35, 6.1, "lo rojo ni siquiera es la flor."),
 "bg": cielo(NOCHE),
 "camera": viaje(*INICIO, [
  (0, 1.25, 1, (540, 960), "soft"), (1.25, 1.95, 1.07, (540, 945), "linear"),
  (3.2, .9, 1.16, (540, 930), "soft"), (4.25, .35, 1.3, (540, 770), "settle"), (4.6, 1.0, 1.36, (540, 775), "linear"),
  (5.6, .8, *J1, "soft")], orbita(0, 3.2, 170), orbita(3.2, 3.0, -170), giro(3.2, .9, 2.4), giro(4.25, .35, -2.4, "out")),
 "layers": [town("houses", 900, 1, era="hoy", ground=1270), town("ground", 500, 2, ground=1270), *hoy,
  flor(pulse=[1.5], spread=K((4.35, 0), (4.85, 1), (6.1, 1), (6.33, .5)), center=K((4.4, 0), (4.9, .5))),
  *ninos([{"t": 0, "look": [.7, -.8]}, {"t": .9, "armR": "point", "look": [.8, -.8], "tilt": 3}, {"t": 4.5, "mouth": "o", "armR": "down", "tilt": -3}],
         [{"t": 0, "look": [-.6, -.7]}, {"t": 2.0, "look": [-.9, .3]}, {"t": 3.3, "look": [-.6, -.8], "tilt": -4}, {"t": 4.6, "mouth": "o"}])]}
B = {"id": "nahuatl", "duration": 9.7, **base, "transition": "fade", "pushFrames": 16, "captionKeywords": ["cuetlaxóchitl", "flor", "marchita", "cuero"],
 "narration": "En náhuatl se llama cuetlaxóchitl. Xóchitl es flor. La otra mitad se discute: «que se marchita»… o «de cuero».",
 "captionWords": di(.4, 2.6, "En náhuatl se llama cuetlaxóchitl.") + di(3.0, 4.4, "Xóchitl es flor.") + di(4.85, 6.15, "La otra mitad se discute:") + di(6.4, 7.5, "«que se marchita»…") + di(7.8, 8.65, "o «de cuero»."),
 "bg": cielo(ANTES),
 "camera": viaje(*J1, [
  (.4, 1.2, 1, (540, 960), "smooth"), (1.6, 1.5, 1.05, (540, 950), "linear"), (3.1, .9, 1.12, (545, 925), "soft"),
  (4.75, .9, 1, (540, 940), "soft"), (6.1, .5, 1.7, (310, 715), "smooth"), (6.6, 1.0, 1.8, (312, 712), "linear"),
  (7.6, .42, 1.72, (770, 715), "smooth"), (8.02, .25, 1.78, (770, 712), "linear"), (8.27, .55, 1.08, (540, 920), "soft"), (8.9, .75, *J2, "soft")], orbita(.4, 4.3, 300), orbita(4.8, 4.6, -300), giro(6.15, .5, -1.3), giro(7.6, .42, 2.6), giro(8.9, .6, -1.3)),
 "layers": [town("temple", 1600, 1), town("houses", 900, 2), town("ground", 900, 3, floor="#2c2152"), town("pools", 900, 4), town("plants", 300, 5), {**prop("arbusto", 540, 1420, 12), "opacity": K((4.9, 1), (5.4, 0), (9.1, 0), (9.55, 1))},
  {**flor(pulse=[1.8, 3.3], spread=K((.35, .5), (.7, 0)), center=K((.35, .5), (.7, 0))), "opacity": K((5.15, 1), (5.55, 0), (9.15, 0), (9.5, 1))},
  {"id": "marchita", "type": "flower", "x": 540, "y": 790, "size": 370, "enter": "none", "at": -1, "depth": 0, "z": 21, "halo": "none", "wilt": K((6.45, 0), (7.4, 1), (8.9, 1), (9.3, 0)),
   "path": [{"t": 5.15, "x": 540, "y": 790}, {"t": 5.8, "x": 292, "y": 735}, {"t": 8.95, "x": 292, "y": 735}, {"t": 9.45, "x": 540, "y": 790}], "opacity": K((5.15, 0), (5.4, 1), (9.2, 1), (9.55, 0))},
  {"id": "cuero", "type": "flower", "x": 540, "y": 790, "size": 370, "tone": "cuero", "enter": "none", "at": -1, "depth": 0, "z": 21, "halo": "none", "pulse": [8.1],
   "path": [{"t": 5.15, "x": 540, "y": 790}, {"t": 5.8, "x": 788, "y": 735}, {"t": 8.95, "x": 788, "y": 735}, {"t": 9.45, "x": 540, "y": 790}], "opacity": K((5.15, 0), (5.4, 1), (9.2, 1), (9.55, 0))},
  txt("«que se marchita»", 292, 970, 6.45, 48, 7.6), txt("«de cuero»", 788, 970, 7.85, 48, 8.9),
  # solo «cuetla» queda en pantalla y de ella salen las dos lecturas, con línea punteada
  {"type": "roots", "x": 540, "y": 1168, "size": 112, "at": 1.25, "enter": "none", "depth": 0, "z": 60, "splitAt": 3.0, "opacity": K((6.15, 1), (6.4, 0)),
   "path": [{"t": 4.9, "x": 540, "y": 1168}, {"t": 5.6, "x": 757, "y": 1168}],
   "parts": [{"text": "cuetla", "at": 5.2, "color": "#FFB02E"}, {"text": "xóchitl", "gloss": "flor", "at": 3.05, "glossAt": 3.7, "until": 4.85}]},
  {"type": "roots", "x": 540, "y": 1096, "size": 1, "at": 5.6, "enter": "none", "depth": 0, "z": 59, "opacity": K((6.15, 1), (6.4, 0)), "parts": [{"text": ""}],
   "forks": [{"to": [330, 1015], "at": 5.75}, {"to": [750, 1015], "at": 5.95}]},
  quien("mexica-mayor", 232, 1880, .64, [{"t": 0, "armL": "hold", "look": [.6, -.6]}, {"t": 1.0, "armR": "point", "look": [.7, -.8], "tilt": 3}, {"t": 5.0, "armR": "down", "look": [.3, -.8]}, {"t": 6.4, "mouth": "o", "tilt": -3}, {"t": 7.8, "look": [.9, -.6], "mouth": "smile", "tilt": 2}], **der),
  quien("mexica-el", 850, 1870, .66, [{"t": 0, "look": [-.6, -.8]}, {"t": 1.5, "mouth": "o"}, {"t": 5.4, "look": [-.9, -.7], "tilt": -4}, {"t": 7.8, "look": [-.2, -.9], "mouth": "smile"}], kid=True, tone="#2f9a93", **izq)]}
C = {"id": "sahagun", "duration": 13.3, **base, "transition": "fade", "pushFrames": 16, "captionKeywords": ["Sahagún", "hojas", "coloradas", "Hojas", "centro"],
 "narration": "En el siglo XVI, el libro de Sahagún ya hablaba de sus hojas muy coloradas. Hojas. Y tenía razón. Las flores de verdad son las chiquitas del centro.",
 "captionWords": di(.35, 1.4, "En el siglo XVI,") + di(1.6, 3.4, "el libro de Sahagún ya hablaba") + di(3.7, 5.7, "de sus hojas muy coloradas.") + di(6.4, 7.0, "Hojas.") + di(7.4, 8.4, "Y tenía razón.") + di(9.0, 12.1, "Las flores de verdad son las chiquitas del centro."),
 "bg": cielo({**CELDA, "stars": 0}),
 "camera": viaje(*J2, [
  (.5, .95, 1.5, (-600, 1100), "soft"), (1.45, .35, 1.53, (-595, 1100), "linear"),
  (1.8, .9, 1.15, (-450, 1130), "soft"), (2.7, .8, 1.2, (-440, 1130), "linear"),
  (3.5, 1.0, 1.7, (-200, 1225), "soft"), (4.5, 1.0, 1.8, (-190, 1230), "linear"),
  (5.5, .8, 1.2, (540, 850), "smooth"), (6.33, .35, 1.55, (540, 800), "settle"), (6.68, .27, 1.58, (540, 800), "linear"),
  (6.95, .75, 1.05, (510, 955), "soft"), (7.7, .95, 1.09, (515, 950), "linear"),
  (8.65, 1.9, 2.6, (540, 685), "soft"), (10.55, 2.75, *J3, "linear")]),
 "layers": [prop("celda", -790, 905, 2, 160), prop("luz", -30, 1400, 3, scale=.95, opacity=K((5.9, 1), (6.4, .25))), prop("luz", 925, 1400, 3, scale=.95), prop("mesa", 540, 1400, 8, span=[-2640, 900]), prop("vela", -30, 1400, 14, scale=.95), prop("vela", 925, 1400, 14, scale=.95), prop("maceta", 540, 1180, 18, **der),
  quien("fraile", -700, 1700, .82, [{"t": 0, "look": [.7, .5], "mouth": "calm", "armR": "hold"}, {"t": 2.0, "look": [.8, .6]}, {"t": 3.7, "look": [.7, -.8]}, {"t": 5.2, "mouth": "smile", "look": [.8, .4]}, {"t": 6.4, "armR": "up", "look": [.7, -.8], "tilt": -4}, {"t": 8.4, "armR": "hold", "look": [-.7, 0], "tilt": 0}], z=6, **der,
   path=[{"t": 5.9, "x": -700, "y": 1700}, {"t": 6.7, "x": -260, "y": 1700}, {"t": 7.4, "x": 185, "y": 1700}, {"t": 8.7, "x": 185, "y": 1700}, {"t": 9.4, "x": -300, "y": 1700}]),
  prop("libro", -280, 1385, 45, light="right", drawAt=2.1, tintAt=4.2, scale=.9),
  txt("Historia general, libro XI", -280, 1492, 2.3, 34, 5.5), txt("dibujo recreado", -280, 1532, 2.3, 28, 5.5),
  flor(pulse=[3.9], green=K((6.3, 0), (7.0, 1), (7.4, 1), (8.1, 0)), center=K((9.5, 0), (10.9, 1))),
 ]}
D = {"id": "navidad", "duration": 7.4, **base, "transition": "fade", "pushFrames": 16, "captionKeywords": ["nochebuena", "24", "rojas"],
 "narration": "¿Y «nochebuena»? Es la noche del 24 de diciembre, justo cuando esas hojas ya están rojas.",
 "captionWords": di(.4, 1.5, "¿Y «nochebuena»?") + di(1.8, 3.8, "Es la noche del 24 de diciembre,") + di(4.2, 6.3, "justo cuando esas hojas ya están rojas."),
 "bg": cielo(NOCHE),
 "camera": viaje(*J3, [
  (.4, 1.9, 1.15, (540, 960), "smooth"), (2.6, 1.9, 1, (540, 960), "soft"), (4.5, 1.15, 1.05, (540, 955), "linear"),
  (5.65, .7, 1.5, (540, 800), "smooth"), (6.35, 1.05, *J4, "linear")], orbita(.4, 4.2, 260), orbita(4.6, 2.6, -260)),
 "layers": [prop("iglesia", 880, 1376, 2, 700, scale=.72), town("houses", 900, 1, era="hoy", lights=K((0, .5), (5.3, .5), (5.9, 1))), prop("campo", 540, 1400, 10, red=K((2.1, 0), (4.5, .34), (5.9, .76))),
  prop("tallo", 540, 1420, 12),
  {"type": "roots", "x": 540, "y": 1168, "size": 118, "at": 2.0, "enter": "none", "depth": 0, "z": 60, "opacity": K((5.35, 1), (5.65, 0)), "parts": [{"text": "nochebuena", "gloss": "24 de diciembre", "at": 2.1, "color": "#FFB02E"}]},
  flor(center=K((0, 1), (1.2, 0)), pulse=[.7, 4.6, 5.6])]}
E = {"id": "cierre", "duration": 7.2, **base, "transition": "fade", "pushFrames": 16, "captionKeywords": ["describe", "cuándo", "tú"],
 "narration": "Un nombre la describe; el otro dice cuándo llega. ¿Tú cómo le vas a decir?",
 "captionWords": di(.5, 2.0, "Un nombre la describe;") + di(2.2, 3.8, "el otro dice cuándo llega.") + di(4.2, 6.6, "¿Tú cómo le vas a decir?"),
 "bg": cielo(NOCHE),
 "camera": viaje(*J4, [
  (.4, .9, 1.14, (470, 905), "soft"), (1.3, .75, 1.18, (475, 915), "linear"), (2.05, .45, 1.14, (600, 905), "smooth"), (2.5, 1.45, 1.18, (598, 915), "linear"),
  (3.95, .8, 1, (540, 960), "soft"), (4.75, .4, 1.02, (540, 958), "linear"), (5.15, 2.0, *INICIO, "soft")], orbita(.4, 3.0, 170), orbita(3.95, 3.0, -170)),
 "layers": [town("houses", 900, 1, era="hoy", ground=1270), town("ground", 500, 2, ground=1270), *hoy, flor(pulse=[1.2, 3.0]),
  *[{"type": "roots", "x": x, "y": 1136, "size": 104, "at": a, "enter": "none", "depth": 0, "z": 60, "opacity": K((b, 1), (b + .25, 0)), "parts": [{"text": w, "at": a, "color": c}]} for w, x, a, b, c in [("cuetlaxóchitl", 430, .85, 1.95, "#2FD6C3"), ("nochebuena", 640, 2.2, 3.9, "#FFB02E")]],
  *ninos([{"t": 0, "look": [.7, -.8]}, {"t": 1.0, "look": [.4, -.9]}, {"t": 4.3, "look": [0, 0]}, {"t": 6.3, "look": [.7, -.8]}],
         [{"t": 0, "look": [-.6, -.7]}, {"t": 2.4, "armL": "point"}, {"t": 4.3, "look": [0, 0], "armL": "down"}, {"t": 6.3, "look": [-.6, -.7]}])]}
# ---------------------------------------------------------------- voz
# Los tiempos de arriba son los del guion; aquí se estiran o encogen para caer sobre la voz real (Whisper, en segundos).
# De la toma se quitó «Esta noche,» para que el video no caduque, y
# lleva 0.45 s más de pausa después de «cuero» para que la flor de cuero se alcance a ver.
# Cada par es (segundo del guion, segundo de la voz) dentro de su escena.
VOZ = json.load(open(os.path.join(os.path.dirname(__file__), "nochebuena-voz.json")))
CORTES = [0, 6.5, 16.2, 26.05, 32.6, 38.2]
RELOJ = {
 "hoy": [(0, 0), (2.8, 2.48), (3.2, 3.1), (4.25, 4.35), (4.6, 4.72), (5.6, 5.7), (6.4, 6.5)],
 "nahuatl": [(0, 0), (.4, .45), (1.25, 1.6), (2.6, 2.94), (3.0, 3.4), (4.4, 4.4), (4.85, 4.85), (6.15, 6.35), (6.4, 6.65), (7.5, 7.6), (7.6, 7.95), (8.02, 8.38), (8.2, 8.75), (9.7, 9.7)],
 "sahagun": [(0, 0), (.5, .5), (1.45, 1.35), (1.8, 1.5), (2.1, 1.75), (2.7, 2.45), (3.5, 3.05), (4.2, 3.6), (4.5, 3.85), (5.5, 4.4), (6.33, 5.1), (7.25, 5.95), (8.05, 6.65), (8.65, 7.1), (10.55, 8.6), (13.3, 9.85)],
 "navidad": [(0, 0), (.4, .4), (1.5, 1.28), (2.0, 1.75), (2.6, 3.4), (4.5, 4.9), (5.65, 5.4), (6.35, 6.0), (7.4, 6.55)],
 "cierre": [(0, 0), (.4, .35), (2.05, 1.55), (2.2, 1.7), (3.9, 3.3), (4.2, 3.55), (5.15, 4.15), (7.15, 5.5), (7.2, 5.6)],
}
def en_voz(pares, t):
    if t <= 0: return t
    for (a, b), (c, d) in zip(pares, pares[1:]):
        if t <= c: return round(b + (d - b) * (t - a) / (c - a), 3)
    return round(pares[-1][1] + t - pares[-1][0], 3)
def ajusta(o, m):
    """Pasa por el reloj todo lo que sea un segundo: claves {t, …}, inicios y duraciones."""
    if isinstance(o, list): return [ajusta(x, m) for x in o]
    if not isinstance(o, dict): return o
    r = {k: ajusta(x, m) for k, x in o.items()}
    if "dur" in o and "at" in o and o["at"] >= 0: r["dur"] = round(m(o["at"] + o["dur"]) - m(o["at"]), 3)
    for k in ("t", "at", "until", "glossAt", "splitAt", "drawAt", "tintAt"):
        if isinstance(o.get(k), (int, float)): r[k] = m(o[k])
    if isinstance(o.get("pulse"), list): r["pulse"] = [m(t) for t in o["pulse"]]
    return r
escenas = []
for n, e in enumerate([A, B, C, D, E]):
    a, b = CORTES[n], CORTES[n + 1]; m = lambda t, p=RELOJ[e["id"]]: en_voz(p, t)
    e = {**e, "layers": ajusta(e["layers"], m), "camera": ajusta(e["camera"], m), "duration": round(b - a, 3)}
    e["captionWords"] = [{"word": w, "start": round(max(0, x - a), 2), "end": round(y - a, 2)} for w, x, y in VOZ if a <= x < b]
    assert [w["word"] for w in e["captionWords"]] == e["narration"].split(), e["id"]
    escenas.append(e)
v = {"title": "¿Por qué le dices «nochebuena» a esta flor?", "fps": 30, "sfx": False, "voiceover": "audio/nochebuena.mp3", "music": "audio/nochebuena-musica.mp3", "musicVolume": 1, "grain": .1, "captions": {"mode": "phrase", "theme": "noche", "y": 335, "size": 60}, "scenes": escenas}
total, t0 = sum(s["duration"] for s in v["scenes"]), 0
for s in v["scenes"]:
    for l in s["layers"]:
        if l["type"] == "flower": l["clock"] = [round(t0, 3), round(total, 3)]
    t0 += s["duration"]
json.dump(v, open(os.path.join(os.path.dirname(__file__), "..", "videos", "nochebuena.json"), "w"), ensure_ascii=False, indent=1)
print(sum(s["duration"] for s in v["scenes"]), "s")
