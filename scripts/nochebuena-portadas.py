"""Tres portadas de nochebuena con los dibujos del video: escribe out/portadas/nochebuena.json (una escena de 1 s por portada).
Con --render saca los PNG 9:16 y su recorte central 3:4 (la cuadrícula del perfil) en out/portadas/."""
import json, os, subprocess, sys
from nochebuena import ANTES, CELDA, K, NOCHE, cielo, der, flor, izq, prop, quien, town
def letra(t, y, size, color="#F3E6CC"): return {"type": "roots", "x": 540, "y": y, "size": size, "at": -1, "enter": "none", "depth": 0, "z": 70, "parts": [{"text": t, "at": -1, "color": color}]}
def portada(id, bg, *layers): return {"id": id, "duration": 1, "handheld": 0, "transition": "cut", "bg": bg, "camera": {"start": {"focus": [540, 960], "scale": 1}}, "layers": list(layers)}
def flora(y, size, **k): return {**flor(**k), "y": y, "size": size}
ORO, AGUA = "#FFB02E", "#2FD6C3"
ella = lambda x, y, s, **p: quien("hoy-ella", x, y, s, [{"t": 0, **p}], kid=True, tone="#e0a030", **der)
el = lambda x, y, s, **p: quien("hoy", x, y, s, [{"t": 0, **p}], **izq)
PORTADAS = [
 # 1. la pregunta: es la misma del gancho
 portada("1-pregunta", cielo(NOCHE), town("houses", 900, 1, era="hoy", ground=1400),
  prop("ventana", 540, 1032, 5), prop("mesa", 540, 1445, 8), prop("maceta", 540, 1235, 18), flora(955, 610), prop("destello", 540, 1032, 22),
  ella(225, 1985, .95, look=[.7, -.8], armR="point", tilt=3), el(830, 2120, .98, look=[-.7, -.8], tilt=-4),
  letra("¿Por qué", 330, 128), letra("nochebuena?", 472, 146, ORO)),
 # 2. la contradicción: la flor enorme con las florecitas prendidas
 portada("2-lo-rojo", cielo({**CELDA, "stars": 0}), flora(1005, 850, x=605, center=K((0, 1))),
  ella(215, 1995, .95, look=[.6, -.9], mouth="o", armR="point", tilt=4),
  letra("Lo rojo", 330, 150), letra("no es la flor", 480, 146, ORO)),
 # 3. el nombre en náhuatl
 portada("3-cuetlaxochitl", cielo(ANTES), town("temple", 1600, 1), town("houses", 900, 2), town("ground", 900, 3, floor="#2c2152"), town("pools", 900, 4), town("plants", 300, 5),
  prop("arbusto", 540, 1500, 12), flora(890, 600),
  quien("mexica-mayor", 180, 2130, .98, [{"t": 0, "armR": "point", "look": [.7, -.8], "tilt": 3}], **der),
  quien("mexica-el", 838, 1985, .95, [{"t": 0, "look": [-.6, -.8], "mouth": "o", "tilt": -4}], kid=True, tone="#2f9a93", **izq),
  letra("Su otro nombre:", 330, 104), letra("cuetlaxóchitl", 466, 148, AGUA)),
]
raiz = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."); dest = os.path.join(raiz, "out", "portadas"); os.makedirs(dest, exist_ok=True)
ruta = os.path.join(dest, "nochebuena.json")
json.dump({"title": "Portadas de nochebuena", "fps": 30, "sfx": False, "grain": .06, "scenes": PORTADAS}, open(ruta, "w"), ensure_ascii=False, indent=1)
if "--render" in sys.argv:
    subprocess.run(["npm", "run", "-s", "still", "--", ruta, *[str(i + .5) for i in range(len(PORTADAS))]], cwd=raiz, check=True)
    for i, p in enumerate(PORTADAS):
        src = os.path.join(raiz, "out", "stills", f"nochebuena_{i + .5}s.png"); n = os.path.join(dest, "nochebuena-" + p["id"])
        os.replace(src, n + "-9x16.png")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", n + "-9x16.png", "-vf", "crop=1080:1440:0:240", n + "-3x4.png"], check=True)
        print(n + "-9x16.png")
