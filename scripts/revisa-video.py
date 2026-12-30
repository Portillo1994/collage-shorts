"""Prepara la revisión de un MP4 para el agente «director»: hojas de cuadros con su segundo y medidas.

Uso: python3 scripts/revisa-video.py out/x.mp4 carpeta [videos/x.json]
Necesita ffmpeg, numpy y pillow. No modifica el video.
  todo-NN.png   6 cuadros por segundo de todo el video
  cambios-N.png cuadros alrededor de cada cambio de escena y de los saltos más grandes
  luz.png       un cuadro por segundo, borroso y en 5 grises: qué se ve primero y si el sujeto se separa del fondo
  palabras.png  el cuadro 0.15 s después de que la voz empieza cada palabra clave (con JSON)
  medidas.txt   movimiento, cuadros fijos, bucle, brillo, contraste, color y volumen
"""
import json, os, re, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

mp4, out = sys.argv[1], sys.argv[2]
guion = json.load(open(sys.argv[3])) if len(sys.argv) > 3 else None
os.makedirs(out, exist_ok=True)
W, H = 270, 480
try: LETRA = ImageFont.truetype(os.path.join(os.path.dirname(__file__), "../public/fonts/inter-latin-500-normal.woff2"), 13)
except OSError: LETRA = ImageFont.load_default()
info = json.loads(subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=r_frame_rate", "-of", "json", mp4], capture_output=True, check=True).stdout)
n, d = map(int, info["streams"][0]["r_frame_rate"].split("/")); fps = n / d
crudo = subprocess.run(["ffmpeg", "-v", "error", "-i", mp4, "-vf", f"scale={W}:{H}", "-pix_fmt", "rgb24", "-f", "rawvideo", "-"], capture_output=True, check=True).stdout
v = np.frombuffer(crudo, np.uint8).reshape(-1, H, W, 3)
N = len(v); ultimo = N - 1

def hoja(nombre, items, cols=8, trato=None):
    """items: [(cuadro, etiqueta)]"""
    if not items: return
    filas = -(-len(items) // cols)
    o = Image.new("RGB", (cols * (W + 6), filas * (H + 22)), "#111"); dib = ImageDraw.Draw(o)
    for i, (f, etiqueta) in enumerate(items):
        im = Image.fromarray(v[min(max(f, 0), ultimo)])
        x, y = i % cols * (W + 6), i // cols * (H + 22)
        o.paste(trato(im) if trato else im, (x, y + 22)); dib.text((x + 4, y + 3), etiqueta, fill="#fff", font=LETRA)
    o.save(os.path.join(out, nombre))

seg = lambda f: f"{f / fps:.2f}s"
paso = max(1, round(fps / 6)); todos = list(range(0, N, paso))
for k in range(0, len(todos), 32): hoja(f"todo-{k // 32 + 1:02d}.png", [(f, seg(f)) for f in todos[k:k + 32]])

gris = v @ np.array([.2126, .7152, .0722], np.float32)
dif = np.array([np.abs(v[i + 1].astype(np.int16) - v[i]).mean() for i in range(N - 1)])
brillo = gris.mean((1, 2)); saltos_luz = np.abs(np.diff(brillo))
picos = []
for i in np.argsort(-dif):
    if all(abs(i - p) > fps * .4 for p in picos): picos.append(int(i))
    if len(picos) == 6: break
cortes = []
if guion:
    t = 0
    for e in guion["scenes"][:-1]:
        if "duration" not in e: cortes = []; break
        t += e["duration"]; cortes.append((round(t * fps), e.get("id", "escena")))
cambios = [(c + s, f"fin {nom} {seg(c + s)}") for c, nom in cortes for s in (-6, -1, 1, 4, 8, 12, 17, 24)]
cambios += [(p + s, f"salto {seg(p + s)}") for p in sorted(picos) for s in (-6, -3, -1, 0, 1, 2, 4, 8)]
for k in range(0, len(cambios), 32): hoja(f"cambios-{k // 32 + 1}.png", cambios[k:k + 32])

def entrecerrado(im):
    g = np.asarray(im.convert("L").filter(ImageFilter.GaussianBlur(7)))
    return Image.fromarray((g // 52 * 60).clip(0, 255).astype(np.uint8)).convert("RGB")
segundos = [(round(s * fps), f"{s}s") for s in range(int(N / fps) + 1) if round(s * fps) < N]
hoja("luz.png", segundos, 10, entrecerrado)

if guion:
    marcas, t = [], 0
    for e in guion["scenes"]:
        claves = {re.sub(r"\W", "", k).lower() for k in e.get("captionKeywords", [])}
        for w in e.get("captionWords", []):
            if re.sub(r"\W", "", w["word"]).lower() in claves:
                a = t + w["start"]; marcas.append((round((a + .15) * fps), f"{w['word']} {a:.2f}s"))
        t += e.get("duration", 0)
    hoja("palabras.png", marcas)

L = [f"{N} cuadros, {N / fps:.2f} s, {fps:g} fps"]
L.append("mayores saltos entre cuadros (0-255): " + ", ".join(f"{seg(p + 1)}={dif[p]:.1f}" for p in picos))
L.append(f"cuadros idénticos al anterior: {int((dif < .02).sum())} | bucle (último contra primero): {np.abs(v[-1].astype(np.int16) - v[0]).mean():.2f} | mayor salto de brillo: {saltos_luz.max():.2f} en {seg(int(saltos_luz.argmax()) + 1)}")
L.append("segundo: movimiento medio | brillo medio | contraste (p95-p5) | centro de lo más claro x,y en 1080x1920 | tono cálido (R-B)")
yy, xx = np.mgrid[0:H, 0:W]
for s in range(int(np.ceil(N / fps))):
    a, b = round(s * fps), min(round((s + 1) * fps), N)
    if a >= N: break
    g = gris[a]; claro = g[80:] >= np.percentile(g[80:], 95)  # sin la franja de subtítulos
    L.append(f"{s:>3}: {dif[a:b].mean() if a < N - 1 else 0:5.2f} | {brillo[a:b].mean():5.1f} | {np.percentile(g, 95) - np.percentile(g, 5):5.1f} | {xx[80:][claro].mean() * 1080 / W:4.0f},{yy[80:][claro].mean() * 1920 / H:4.0f} | {float(v[a, ..., 0].mean()) - float(v[a, ..., 2].mean()):+.1f}")
son = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", mp4, "-vn", "-af", "ebur128=peak=true:framelog=quiet,silencedetect=n=-45dB:d=0.4", "-f", "null", "-"], capture_output=True, text=True).stderr
datos = re.findall(r"^\s*(?:I|LRA|Peak):.*$|silence_(?:start|end): [\d.]+", son, re.M)
L.append("sonido: " + (" ; ".join(x.strip() for x in datos) if datos else "sin pista de audio"))
if guion:
    L.append("escenas (cambio): " + ", ".join(f"{nom} termina {seg(c)}" for c, nom in cortes))
open(os.path.join(out, "medidas.txt"), "w").write("\n".join(L) + "\n")
print("\n".join(L)); print("archivos:", ", ".join(sorted(os.listdir(out))))
