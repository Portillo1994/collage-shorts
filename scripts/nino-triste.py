"""Saca al niño serio de «Poses de referencia» (mapa-familia.png), lo agranda sin cambiarlo y lo deja sin fondo en public/assets/chipil/nino-enojado.webp.
Uso: python3 scripts/nino-triste.py realesr-animevideov3.onnx
Quita el «?» de la lámina, regresa las plumas a rojo y verde (en esa pose venían moradas y azules) y completa la tercera pluma, cortada en el original, con otra del mismo dibujo."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from amplia import amplia

ASSETS = Path(__file__).resolve().parent.parent / 'public/assets'
im = amplia(Image.open(ASSETS / 'personajes-mx/mapa-familia.png').convert('RGB').crop((1093, 1292, 1240, 1508)), sys.argv[1])
im = im.resize((im.width * 3 // 2, im.height * 3 // 2), Image.LANCZOS)
a = np.asarray(im).astype(float)
H, W = a.shape[:2]
# fondo: lo casi blanco que toca la orilla
osc = a.min(2)
claro = nd.label(osc > 150)[0]
orilla = set(np.unique(np.concatenate([claro[0], claro[-1], claro[:, 0], claro[:, -1]]))) - {0}
fondo = np.isin(claro, list(orilla))
fig = nd.label(~fondo)[0]
cuerpo = fig == (np.bincount(fig.ravel())[1:].argmax() + 1)  # el «?» queda suelto y se va
alfa = np.where(nd.binary_dilation(cuerpo, iterations=3), np.clip((235 - osc) / 150, 0, 1), 0)
alfa[nd.binary_erosion(cuerpo, iterations=2)] = 1
rgb = np.where((alfa < 1)[..., None], np.minimum(a, 40), a)
# plumas: morado → rojo, azul → verde
hsv = np.asarray(Image.fromarray(rgb.astype('uint8')).convert('HSV')).astype(int).copy()
arriba = np.arange(H)[:, None] < H * .27
mor = arriba & (hsv[..., 0] > 195) & (hsv[..., 0] < 235) & (hsv[..., 1] > 90)
azu = arriba & (hsv[..., 0] > 115) & (hsv[..., 0] < 150) & (hsv[..., 1] > 60)
rgb[mor] = rgb[mor].max(1)[:, None] / 190 * np.array([219, 68, 72])
rgb[azu] = rgb[azu].max(1)[:, None] / 200 * np.array([76, 184, 165])
# mismos tonos que las secuencias: amarillo más cálido, manchas sin azul y tenis cafés
rgb[..., 1] += .065 * (rgb[..., 2] - rgb[..., 0])
v = rgb.max(2)
azulado = (v < 110) & (rgb[..., 2] > rgb[..., 0] - 4) & (v > 14)
rgb[azulado] = v[azulado][:, None] * np.array([1, .72, .5])
tenis = (np.arange(H)[:, None] > H * .86) & (v > 38) & (v < 90)
rgb[tenis] = v[tenis][:, None] / 62 * np.array([98, 62, 34])
f = Image.fromarray(np.dstack([rgb.clip(0, 255), alfa * 255]).astype('uint8'), 'RGBA')
# tercera pluma: la verde de la derecha, girada, detrás de las demás
m = Image.new('L', f.size, 0)
ImageDraw.Draw(m).polygon([(540, 292), (600, 240), (632, 206), (700, 196), (764, 222), (756, 276), (690, 330), (596, 342)], fill=255)
pluma = Image.new('RGBA', f.size)
pluma.paste(f, (0, 0), Image.fromarray(np.minimum(np.asarray(m), np.asarray(f)[..., 3])))
pluma = pluma.transform(f.size, Image.AFFINE, (1, 0, 0, 0, -1, 612))  # en espejo: su orilla completa queda del lado que se ve
pluma = pluma.rotate(121, Image.BICUBIC, center=(560, 306), translate=(-92, -52))
b = np.asarray(f).copy()
yy, xx = np.mgrid[:H, :W]
trozo = (xx > 422) & (xx < 500) & (yy > 150) & (yy < 250) & (b[..., 1].astype(int) > b[..., 0].astype(int) + 14)
roja = nd.binary_dilation((yy < H * .27) & (b[..., 0] > 170) & (b[..., 1] < 100), iterations=13)
orilla_roja = roja & ~trozo
b[orilla_roja & (xx < 540) & (b[..., :3].max(2) < 120), 3] = 255
b[nd.binary_dilation(trozo, iterations=5) & ~orilla_roja & (yy < 232) & (xx < 482 + (232 - yy) * .35) & (yy < 236 - (xx - 425) * .02), 3] = 0  # el pedazo cortado
f = Image.alpha_composite(pluma, Image.fromarray(b))
f = f.crop(f.getbbox())
f.save(sys.argv[2] if len(sys.argv) > 2 else ASSETS / 'chipil/nino-enojado.webp', quality=95)
print(f.size)
