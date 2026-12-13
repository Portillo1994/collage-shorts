"""Prepara una «lámina»: un recorte de un grabado o foto para mostrarlo a PANTALLA COMPLETA (capa `plate`).

  python3 scripts/lamina.py entrada.jpg public/assets/<video>/salida.jpg --caja u0 v0 u1 v1 [--alto 2300] [--color]

--caja: región del original en fracciones (0–1). Para una toma vertical usa una caja ≈ 9:16; más ancha si la cámara va a hacer paneo.
Tono: blanco y negro con papel cálido (sepia suave) y contraste de archivo; --color conserva el color, apagado.
Usa el escaneo más grande que consigas: a pantalla completa y con acercamiento se nota cualquier falta de resolución.
"""
import argparse
from PIL import Image, ImageOps, ImageEnhance, ImageFilter

DARK, LIGHT = (24, 19, 14), (234, 223, 200)

def sepia(gray):
    g = ImageOps.autocontrast(gray, cutoff=(1.5, 0.5))
    g = g.point(lambda v: int(((v / 255) ** 1.1) * 255))
    return Image.merge('RGB', [g.point(lambda v, a=a, b=b: int(a + (b - a) * v / 255)) for a, b in zip(DARK, LIGHT)])

if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('entrada'); ap.add_argument('salida')
    ap.add_argument('--caja', type=float, nargs=4, required=True)
    ap.add_argument('--alto', type=int, default=2300)
    ap.add_argument('--color', action='store_true')
    a = ap.parse_args()
    im = Image.open(a.entrada)
    u0, v0, u1, v1 = a.caja
    im = im.crop((round(u0 * im.width), round(v0 * im.height), round(u1 * im.width), round(v1 * im.height)))
    if im.height > a.alto:
        im = im.resize((round(im.width * a.alto / im.height), a.alto), Image.LANCZOS)
    if a.color:
        im = ImageEnhance.Color(ImageOps.autocontrast(im.convert('RGB'), cutoff=1)).enhance(0.55)
    else:
        im = sepia(im.convert('L'))
    im = im.filter(ImageFilter.UnsharpMask(radius=1.2, percent=60, threshold=2))
    im.save(a.salida, quality=88, optimize=True)
    print(a.salida, im.size)
