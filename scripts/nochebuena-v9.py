"""Prueba de las mejoras compartidas sobre Nochebuena: lee videos/nochebuena.json (no lo cambia) y escribe videos/nochebuena-v9.json.

Los personajes hacen algo en vez de señalar, hay algo pegado a la lente y los letreros no repiten el subtítulo.
Tiempos en segundos de la voz, dentro de cada escena.
"""
import json, os
V = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "videos")
v = json.load(open(os.path.join(V, "nochebuena.json")))
v["title"] += " (v9)"
E = {e["id"]: e for e in v["scenes"]}
quien = lambda e, who: next(l for l in E[e]["layers"] if l["type"] == "person" and l["who"] == who)
hoja = lambda held, **k: {"type": "prop", "kind": "hoja", "x": 540, "y": 1000, "z": 47, "enter": "none", "at": -1, "depth": 0, "scale": .62, "held": held, **k}
planta = lambda **k: {"type": "front", "enter": "none", "at": -1, "depth": 0, "z": 70, **k}

# 1 · hoy: ella le habla a él de perfil; él la oye y los dos voltean a la flor cuando se abre
ella, el = quien("hoy", "hoy-ella"), quien("hoy", "hoy")
ella["poses"] = [{"t": 0, "look": [.7, -.8]}, {"t": .95, "side": "right", "armR": "open", "look": [.8, -.1], "mouth": "smile"}, {"t": 2.1, "armR": "pointHigh", "look": [.7, -.8]}, {"t": 3.2, "armR": "down", "side": "front", "look": [.7, -.8], "tilt": 3}, {"t": 4.6, "mouth": "o", "armL": "chest", "tilt": -3}]
el["poses"] = [{"t": 0, "look": [-.6, -.7]}, {"t": 1.35, "side": "left", "look": [-.8, .2], "armL": "chin"}, {"t": 2.45, "look": [-.5, -.8]}, {"t": 3.2, "side": "front", "armL": "down", "look": [-.6, -.8], "tilt": -4}, {"t": 4.7, "mouth": "o", "armR": "chest"}]

# 2 · náhuatl: el abuelo le enseña la palabra al niño, cara a cara, y él piensa mientras se discute
B = E["nahuatl"]
mayor, nino = quien("nahuatl", "mexica-mayor"), quien("nahuatl", "mexica-el")
mayor["poses"] = [{"t": 0, "armL": "hold", "look": [.6, -.6]}, {"t": 1.2, "side": "right", "armR": "open", "look": [.7, .1]}, {"t": 2.7, "armR": "pointHigh", "look": [.6, -.8]}, {"t": 4.5, "armR": "chin", "look": [.4, -.6], "mouth": "calm"}, {"t": 6.4, "mouth": "o"}, {"t": 8.0, "armR": "open", "mouth": "smile", "look": [.8, .1]}]
nino["poses"] = [{"t": 0, "look": [-.6, -.8]}, {"t": 1.5, "side": "left", "look": [-.7, -.4], "mouth": "o"}, {"t": 3.2, "armL": "pointHigh", "look": [-.6, -.9], "mouth": "smile"}, {"t": 4.6, "armL": "chin", "look": [-.4, -.8], "mouth": "calm"}, {"t": 8.0, "armL": "up", "mouth": "smile", "look": [-.7, -.5]}]
B["layers"] = [l for l in B["layers"] if l.get("text") not in ("«que se marchita»", "«de cuero»")]
B["layers"].append(planta(kind="plantas", x=540, y=1960, w=1500, count=4))

# 3 · Sahagún: escribe de perfil sobre el libro, camina y levanta una hoja justo cuando la voz dice «Hojas»
C = E["sahagun"]
fraile = quien("sahagun", "fraile"); fraile["id"] = "fraile"
fraile["poses"] = [{"t": 0, "side": "right", "look": [.5, .6], "mouth": "calm", "armR": "reach", "touch": [-505, 1262]}, {"t": 2.6, "touch": [-496, 1296]}, {"t": 3.3, "armR": "hold", "look": [.4, -.6], "mouth": "smile"},
 {"t": 5.05, "side": "front", "armR": "up", "look": [.6, -.8], "tilt": -4, "mouth": "o"}, {"t": 6.0, "mouth": "smile", "look": [.7, -.4]}, {"t": 6.9, "armR": "hold", "look": [-.7, 0], "tilt": 0}]
C["layers"].append(hoja([{"by": "fraile", "from": 4.9}], opacity=[{"t": 4.85, "v": 0}, {"t": 5.0, "v": 1}], z=16))
C["light"] = [{"t": 0, "dark": 0}, {"t": 1.35, "dur": .5, "dark": .5, "at": [-330, 1240], "r": 560, "color": "#ffb454", "flicker": True}, {"t": 4.4, "dur": .5, "dark": 0, "at": [540, 900], "r": 900}]

# 4 · cierre: ella le da la hoja y él la levanta; en la pregunta vuelven a ver a cámara
D = E["cierre"]
ella, el = quien("cierre", "hoy-ella"), quien("cierre", "hoy"); ella["id"], el["id"] = "ella", "el"
ella["poses"] = [{"t": 0, "look": [.7, -.8], "armR": "hold"}, {"t": .9, "side": "right", "armR": "reach", "touch": [480, 1610], "look": [.8, 0]}, {"t": 2.3, "armR": "down", "mouth": "smile"}, {"t": 3.55, "side": "front", "look": [0, 0]}, {"t": 5.05, "look": [.7, -.8]}]
el["poses"] = [{"t": 0, "look": [-.6, -.7]}, {"t": 1.0, "side": "left", "armL": "reach", "touch": [515, 1600], "look": [-.8, .2]}, {"t": 2.2, "armL": "hold", "look": [-.5, 0], "mouth": "o"}, {"t": 3.55, "side": "front", "armL": "up", "look": [0, 0], "mouth": "smile"}, {"t": 5.0, "armL": "down", "look": [-.6, -.7]}]
D["layers"].append(hoja([{"by": "ella", "from": -1, "to": 1.75}, {"by": "el", "hand": "left", "from": 1.75}], opacity=[{"t": 4.7, "v": 1}, {"t": 5.0, "v": 0}]))

json.dump(v, open(os.path.join(V, "nochebuena-v9.json"), "w"), ensure_ascii=False, indent=1)
