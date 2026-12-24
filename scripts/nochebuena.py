"""Genera videos/nochebuena.json. Los tiempos salen de `di()`; al tener la voz, cámbialos por los de Whisper."""
import json, os
def di(a, b, txt):
    ws = txt.split(); w = [len(x) + 2.2 for x in ws]; k = (b - a) / sum(w); o = []
    for x, n in zip(ws, w): o.append({"word": x, "start": round(a, 2), "end": round(a + n * k, 2)}); a += n * k
    return o
K = lambda *p: [{"t": t, "v": v} for t, v in p]
F = dict(x=540, y=790, size=580)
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
APERTURA = 1.24
hoy = [
 prop("ventana", 540, 915, 5), prop("mesa", 540, 1350, 8), prop("maceta", 540, 1140, 18),
]
def ninos(pa, pb): return [quien("hoy-ella", 262, 1850, .74, pa, kid=True, tone="#e0a030"), quien("hoy", 832, 1870, .72, pb)]
A = {"id": "hoy", "duration": 6.4, **base, "transition": "cut", "captionKeywords": ["nochebuena", "flor"],
 "narration": "¿Por qué le dices «nochebuena» a esta flor? Hay un problema: lo rojo ni siquiera es la flor.",
 "captionWords": di(0, 2.8, "¿Por qué le dices «nochebuena» a esta flor?") + di(3.3, 4.2, "Hay un problema:") + di(4.35, 6.1, "lo rojo ni siquiera es la flor."),
 "bg": cielo(NOCHE),
 "camera": {"start": {"focus": [540, 960], "scale": APERTURA}, "moves": [
  {"move": "pan", "at": -1, "dur": .1, "to": [540, 860]},
  {"move": "zoom-out", "at": 0, "dur": 1.7, "amount": APERTURA, "to": [540, 960]},
  {"move": "zoom-in", "at": 3.2, "dur": 1.5, "amount": 1.1, "to": [540, 890], "ease": "soft"},
  {"move": "zoom-out", "at": 5.5, "dur": .85, "amount": 1.1, "to": [540, 960], "ease": "soft"}]},
 "layers": [town("houses", 900, 1), town("ground", 500, 2), *hoy,
  flor(pulse=[1.5], spread=K((4.35, 0), (4.85, 1), (5.6, 1), (6.15, 0)), center=K((4.4, 0), (4.9, .5), (5.6, .5), (6.1, 0))),
  *ninos([{"t": 0, "look": [.7, -.8]}, {"t": .9, "armR": "point", "look": [.8, -.8], "tilt": 3}, {"t": 4.5, "mouth": "o", "armR": "down", "tilt": -3}],
         [{"t": 0, "look": [-.6, -.7]}, {"t": 2.0, "look": [-.9, .3]}, {"t": 3.3, "look": [-.6, -.8], "tilt": -4}, {"t": 4.6, "mouth": "o"}])]}
B = {"id": "nahuatl", "duration": 9.7, **base, "transition": "fade", "pushFrames": 16, "captionKeywords": ["cuetlaxóchitl", "flor", "marchita", "cuero"],
 "narration": "En náhuatl se llama cuetlaxóchitl. Xóchitl es flor. La otra mitad se discute: «que se marchita»… o «de cuero».",
 "captionWords": di(.4, 2.6, "En náhuatl se llama cuetlaxóchitl.") + di(3.0, 4.4, "Xóchitl es flor.") + di(4.85, 6.15, "La otra mitad se discute:") + di(6.4, 7.5, "«que se marchita»…") + di(7.8, 8.65, "o «de cuero»."),
 "bg": cielo(ANTES),
 "camera": {"start": {"focus": [540, 960], "scale": 1}, "moves": [
  {"move": "truck", "at": 0, "dur": 4.8, "amount": 30, "ease": "soft"}, {"move": "zoom-in", "at": .2, "dur": 4.6, "amount": 1.04, "ease": "soft"},
  {"move": "truck", "at": 4.8, "dur": 4.7, "amount": -30, "ease": "soft"}, {"move": "zoom-out", "at": 8.8, "dur": .9, "amount": 1.04, "to": [540, 960], "ease": "soft"}]},
 "layers": [town("temple", 1600, 1), town("houses", 900, 2), town("ground", 300, 3), {**prop("arbusto", 540, 1420, 12), "opacity": K((4.9, 1), (5.4, 0), (9.1, 0), (9.55, 1))},
  {**flor(pulse=[1.8, 3.3]), "opacity": K((5.15, 1), (5.55, 0), (9.15, 0), (9.5, 1))},
  {"id": "marchita", "type": "flower", "x": 540, "y": 790, "size": 370, "enter": "none", "at": -1, "depth": 0, "z": 21, "halo": "none", "wilt": K((6.45, 0), (7.4, 1), (8.9, 1), (9.3, 0)),
   "path": [{"t": 5.15, "x": 540, "y": 790}, {"t": 5.8, "x": 292, "y": 735}, {"t": 8.95, "x": 292, "y": 735}, {"t": 9.45, "x": 540, "y": 790}], "opacity": K((5.15, 0), (5.4, 1), (9.2, 1), (9.55, 0))},
  {"id": "cuero", "type": "flower", "x": 540, "y": 790, "size": 370, "tone": "cuero", "enter": "none", "at": -1, "depth": 0, "z": 21, "halo": "none", "pulse": [8.1],
   "path": [{"t": 5.15, "x": 540, "y": 790}, {"t": 5.8, "x": 788, "y": 735}, {"t": 8.95, "x": 788, "y": 735}, {"t": 9.45, "x": 540, "y": 790}], "opacity": K((5.15, 0), (5.4, 1), (9.2, 1), (9.55, 0))},
  txt("«que se marchita»", 292, 970, 6.45, 48, 8.9), txt("«de cuero»", 788, 970, 7.85, 48, 8.9),
  # solo «cuetla» queda en pantalla y de ella salen las dos lecturas, con línea punteada
  {"type": "roots", "x": 540, "y": 1168, "size": 112, "at": 1.25, "enter": "none", "depth": 0, "z": 60, "splitAt": 3.0, "opacity": K((8.9, 1), (9.2, 0)),
   "path": [{"t": 4.9, "x": 540, "y": 1168}, {"t": 5.6, "x": 757, "y": 1168}],
   "parts": [{"text": "cuetla", "at": 5.2, "color": "#FFB02E"}, {"text": "xóchitl", "gloss": "flor", "at": 3.7, "until": 4.85}]},
  {"type": "roots", "x": 540, "y": 1096, "size": 1, "at": 5.6, "enter": "none", "depth": 0, "z": 59, "opacity": K((8.9, 1), (9.2, 0)), "parts": [{"text": ""}],
   "forks": [{"to": [330, 1015], "at": 5.75}, {"to": [750, 1015], "at": 5.95}]},
  quien("mexica-mayor", 212, 1880, .64, [{"t": 0, "armL": "hold", "look": [.6, -.6]}, {"t": 1.0, "armR": "point", "look": [.7, -.8], "tilt": 3}, {"t": 5.0, "armR": "down", "look": [.3, -.8]}, {"t": 7.8, "look": [.9, -.6]}]),
  quien("mexica-el", 890, 1870, .66, [{"t": 0, "look": [-.6, -.8]}, {"t": 1.5, "mouth": "o"}, {"t": 5.4, "look": [-.9, -.7], "tilt": -4}, {"t": 7.8, "look": [-.2, -.9], "mouth": "smile"}], kid=True, tone="#2f9a93")]}
C = {"id": "sahagun", "duration": 13.3, **base, "transition": "fade", "pushFrames": 16, "captionKeywords": ["Sahagún", "hojas", "coloradas", "Hojas", "centro"],
 "narration": "En el siglo XVI, el libro de Sahagún ya hablaba de sus hojas muy coloradas. Hojas. Y tenía razón. Las flores de verdad son las chiquitas del centro.",
 "captionWords": di(.35, 1.4, "En el siglo XVI,") + di(1.6, 3.4, "el libro de Sahagún ya hablaba") + di(3.7, 5.7, "de sus hojas muy coloradas.") + di(6.4, 7.0, "Hojas.") + di(7.4, 8.4, "Y tenía razón.") + di(9.0, 12.1, "Las flores de verdad son las chiquitas del centro."),
 "bg": cielo(CELDA),
 "camera": {"start": {"focus": [540, 960], "scale": 1}, "moves": [
  {"move": "zoom-in", "at": .3, "dur": 5.3, "amount": 1.05, "to": [540, 970], "ease": "soft"},
  {"move": "zoom-in", "at": 5.9, "dur": 1.5, "amount": 1.16, "to": [540, 880], "ease": "soft"},
  {"move": "zoom-in", "at": 8.7, "dur": 2.0, "amount": 1.5, "to": [540, 795], "ease": "soft"},
  {"move": "zoom-in", "at": 10.6, "dur": 2.7, "amount": 1.05, "ease": "soft"}]},
 "layers": [prop("mesa", 540, 1400, 8), prop("vela", 925, 1400, 14, scale=.95), prop("maceta", 540, 1180, 18),
  quien("fraile", 200, 1700, .82, [{"t": 0, "look": [.7, .5], "mouth": "calm", "armR": "hold"}, {"t": 2.0, "look": [.8, .6]}, {"t": 3.7, "look": [.7, -.8]}, {"t": 5.2, "mouth": "smile", "look": [.8, .4]}, {"t": 6.4, "armR": "up", "look": [.7, -.8], "tilt": -4}, {"t": 8.4, "armR": "hold", "look": [-.7, 0], "tilt": 0}], z=6,
   path=[{"t": 8.5, "x": 200, "y": 1700}, {"t": 9.4, "x": -260, "y": 1700}]),
  prop("libro", 665, 1512, 45, drawAt=1.2, tintAt=4.9, scale=.9),
  txt("Historia general, libro XI", 226, 1478, 2.2, 34, 5.8), txt("dibujo recreado", 226, 1518, 2.2, 28, 5.8),
  flor(pulse=[3.9], green=K((6.3, 0), (7.1, 1), (8.3, 1), (9.2, 0)), center=K((9.5, 0), (10.9, 1))),
 ]}
Z = 1.05 * 1.16 * 1.5 * 1.05
D = {"id": "navidad", "duration": 7.4, **base, "transition": "fade", "pushFrames": 16, "captionKeywords": ["nochebuena", "24", "rojas"],
 "narration": "¿Y «nochebuena»? Es la noche del 24 de diciembre, justo cuando esas hojas ya están rojas.",
 "captionWords": di(.4, 1.5, "¿Y «nochebuena»?") + di(1.8, 3.8, "Es la noche del 24 de diciembre,") + di(4.2, 6.3, "justo cuando esas hojas ya están rojas."),
 "bg": cielo(NOCHE),
 "camera": {"start": {"focus": [540, 960], "scale": Z}, "moves": [
  {"move": "pan", "at": -1, "dur": .1, "to": [540, 795]},
  {"move": "zoom-out", "at": .1, "dur": 2.3, "amount": Z, "to": [540, 960]},
  {"move": "zoom-in", "at": 2.5, "dur": 3.8, "amount": 1.04, "ease": "soft"}, {"move": "zoom-out", "at": 6.4, "dur": .95, "amount": 1.04, "ease": "soft"}]},
 "layers": [prop("iglesia", 880, 1376, 2, 0, scale=.72), town("houses", 900, 1), prop("campo", 540, 1400, 10, red=K((2.6, 0), (4.6, 1))),
  prop("tallo", 540, 1420, 12),
  {"type": "roots", "x": 540, "y": 1168, "size": 118, "at": 2.0, "enter": "none", "depth": 0, "z": 60, "opacity": K((6.5, 1), (6.8, 0)), "parts": [{"text": "nochebuena", "gloss": "24 de diciembre", "at": 2.1, "color": "#FFB02E"}]},
  flor(center=K((0, 1), (1.2, 0)), green=K((1.4, 0), (2.1, 1), (2.7, 1), (3.9, 0)), pulse=[4.1, 5.6])]}
E = {"id": "cierre", "duration": 7.2, **base, "transition": "fade", "pushFrames": 16, "captionKeywords": ["describe", "cuándo", "tú"],
 "narration": "Un nombre la describe; el otro dice cuándo llega. Esta noche, ¿tú cómo le vas a decir?",
 "captionWords": di(.5, 2.0, "Un nombre la describe;") + di(2.2, 3.8, "el otro dice cuándo llega.") + di(4.2, 6.6, "Esta noche, ¿tú cómo le vas a decir?"),
 "bg": cielo(NOCHE),
 "camera": {"start": {"focus": [540, 960], "scale": 1}, "moves": [
  {"move": "zoom-in", "at": .2, "dur": 3.0, "amount": 1.03, "ease": "soft"},
  {"move": "zoom-in", "at": 4.3, "dur": 2.8, "amount": APERTURA / 1.03, "to": [540, 860], "ease": "soft"}]},
 "layers": [town("houses", 900, 1), town("ground", 500, 2), *hoy, flor(pulse=[1.2, 3.0]),
  *[{"type": "roots", "x": 540, "y": 1136, "size": 104, "at": a, "enter": "none", "depth": 0, "z": 60, "opacity": K((b, 1), (b + .25, 0)), "parts": [{"text": w, "at": a, "color": c}]} for w, a, b, c in [("cuetlaxóchitl", .6, 2.0, "#2FD6C3"), ("nochebuena", 2.25, 4.0, "#FFB02E")]],
  *ninos([{"t": 0, "look": [.7, -.8]}, {"t": 1.0, "look": [.4, -.9]}, {"t": 4.3, "look": [0, 0]}, {"t": 6.3, "look": [.7, -.8]}],
         [{"t": 0, "look": [-.6, -.7]}, {"t": 2.4, "armL": "point"}, {"t": 4.3, "look": [0, 0], "armL": "down"}, {"t": 6.3, "look": [-.6, -.7]}])]}
v = {"title": "¿Por qué le dices «nochebuena» a esta flor?", "fps": 30, "sfx": False, "grain": .1, "captions": {"mode": "phrase", "theme": "noche", "y": 335, "size": 60}, "scenes": [A, B, C, D, E]}
total, t0 = sum(s["duration"] for s in v["scenes"]), 0
for s in v["scenes"]:
    for l in s["layers"]:
        if l["type"] == "flower": l["clock"] = [round(t0, 3), round(total, 3)]
    t0 += s["duration"]
json.dump(v, open(os.path.join(os.path.dirname(__file__), "..", "videos", "nochebuena.json"), "w"), ensure_ascii=False, indent=1)
print(sum(s["duration"] for s in v["scenes"]), "s")
