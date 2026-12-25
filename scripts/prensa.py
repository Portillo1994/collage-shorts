"""Prepara escaneos y fotos para imprimirlos sobre el papel de un recorte (`clipping`).

  python3 scripts/prensa.py entrada.jpg public/assets/<video>/salida.jpg [--trama] [--ancho 1400]

Por defecto (grabados y portadas): escala de grises, el papel del escaneo pasa a blanco puro y la tinta
toma un negro café; en el recorte se mezcla con `multiply`, así se ve impreso en el papel envejecido.
--trama (fotos): trama de puntos a 45° como fotografía de periódico.
"""
import argparse, math
from PIL import Image, ImageOps, ImageFilter, ImageDraw

INK = (35, 29, 22)

def tinta(gray: Image.Image) -> Image.Image:
    g = ImageOps.autocontrast(gray, cutoff=(2, 1))
    # el papel (claro) a blanco puro, la tinta conserva sus medios tonos
    g = g.point(lambda v: 255 if v > 205 else int((v / 205) ** 1.15 * 255))
    rgb = Image.merge('RGB', [g.point(lambda v, c=c: int(c + (255 - c) * v / 255)) for c in INK])
    return rgb

def trama(gray: Image.Image, celda: int = 9) -> Image.Image:
    g = ImageOps.autocontrast(gray, cutoff=1)
    w, h = g.size
    big = 3  # sobremuestreo para puntos suaves
    out = Image.new('L', (w * big, h * big), 255)
    d = ImageDraw.Draw(out)
    ang = math.radians(45)
    ca, sa = math.cos(ang), math.sin(ang)
    diag = int(math.hypot(w, h)) + celda
    for i in range(-diag, diag, celda):
        for j in range(-diag, diag, celda):
            x = i * ca - j * sa + w / 2
            y = i * sa + j * ca + h / 2
            if not (0 <= x < w and 0 <= y < h):
                continue
            v = g.getpixel((int(x), int(y))) / 255
            r = celda * 0.72 * math.sqrt(1 - v)
            if r > 0.3:
                d.ellipse([(x - r) * big, (y - r) * big, (x + r) * big, (y + r) * big], fill=0)
    out = out.resize((w, h), Image.LANCZOS)
    return Image.merge('RGB', [out.point(lambda v, c=c: int(c + (255 - c) * v / 255)) for c in INK])

if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('entrada'); ap.add_argument('salida')
    ap.add_argument('--trama', action='store_true')
    ap.add_argument('--ancho', type=int, default=1400)
    a = ap.parse_args()
    im = Image.open(a.entrada).convert('L')
    if im.width > a.ancho:
        im = im.resize((a.ancho, round(im.height * a.ancho / im.width)), Image.LANCZOS)
    out = trama(im) if a.trama else tinta(im)
    out = out.filter(ImageFilter.GaussianBlur(0.35))  # la tinta se abre un poco en el papel
    out.save(a.salida, quality=90, optimize=True) if a.salida.lower().endswith((".jpg", ".jpeg")) else out.save(a.salida, optimize=True)
    print(a.salida, out.size)
