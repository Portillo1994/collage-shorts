"""Dibujos intermedios por código entre los de una lámina ya recortada, y la lámina con todos los cuadros.
    python3 scripts/intermedios.py <carpeta/prefijo> <de>-<a> <salida/prefijo> [--ciclo] [--por 2] [--hoja lamina.png]
    python3 scripts/intermedios.py public/assets/elenco-historia/marchanta/anda- 1-12 out/inter/anda- --ciclo --hoja out/anda.png
--por 2 = un intermedio en cada hueco (12 → 24); 3 = dos. --ciclo también une el último con el primero. `<de>-<a>` acepta listas: 1,3,5-9.
Los dibujos originales salen tal cual; los nuevos se calculan con RIFE 4.9 (licencia MIT, corre aquí sin créditos; 21 MB, se baja solo a ~/.cache/rife).
Cada hueco se prueba a cinco escalas y se queda la que deja menos manchas. Si ni la mejor sirve (una mano o un pie cruzó demasiado), se repite el dibujo más cercano y se avisa:
ahí hace falta un dibujo de verdad. En la lámina: número negro = dibujado, naranja = por código, rojo = repetido.
Necesita: pip install onnxruntime opencv-python-headless pillow numpy scipy"""
import argparse
import os
import subprocess
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as nd
from scipy.spatial import cKDTree

RAIZ = Path(__file__).resolve().parent.parent
MODELO = Path.home() / '.cache/rife/rife49.onnx'
URL = 'https://huggingface.co/yuvraj108c/rife-onnx/resolve/main/rife49_ensemble_True_scale_1_sim.onnx'
VERDE = np.array([0, 1, 0], np.float32)   # fondo para recuperar la transparencia: la orilla siempre es línea negra
TOPE = 260   # px de mancha por dibujo (en 1000 de alto) que ya se notan
PIERDE = 0.18   # de un color puede taparse esto; más, es que falta un pedazo
ESCALAS = (1, 0.5, 0.7, 0.36)


def sesion():
    import onnxruntime as ort
    if not MODELO.exists():
        MODELO.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(['curl', '-fsSL', '-o', f'{MODELO}.tmp', URL], check=True)
        os.replace(f'{MODELO}.tmp', MODELO)
    o = ort.SessionOptions()
    o.intra_op_num_threads = 1
    return ort.InferenceSession(str(MODELO), o)


def rife(s, a, b, t):
    h, w = a.shape[:2]
    H, W = -(-h // 32) * 32, -(-w // 32) * 32
    p = lambda q: np.pad(q, ((0, H - h), (0, W - w), (0, 0)), mode='edge').transpose(2, 0, 1)[None].astype(np.float32)
    r = s.run(None, dict(zip([i.name for i in s.get_inputs()], [p(a), p(b), np.array([t], np.float32)])))[0][0]
    return r.transpose(1, 2, 0)[:h, :w].clip(0, 1)


def paleta(*ims):
    """los colores planos del personaje: los que llenan zonas, no los de las orillas"""
    c = np.concatenate([q[nd.binary_erosion(q[..., 3] > 0.99, iterations=2)][:, :3] for q in ims])
    k = (c * 15).round().astype(int)
    u, inv, n = np.unique(k, axis=0, return_inverse=True, return_counts=True)
    return np.array([c[inv.ravel() == i].mean(0) for i in np.where(n > 60)[0]] + [[0.05, 0.05, 0.05]] + [VERDE], np.float32)


def mancha(q, pal):
    """lo borroso: colores que no son del personaje en zonas más anchas que la orilla suavizada de una línea"""
    d = cKDTree(pal).query(q.reshape(-1, 3))[0].reshape(q.shape[:2])
    d = np.minimum(d, np.abs(q - VERDE * q[..., 1:2]).max(-1))   # un mechón delgado es negro con fondo: no es mancha
    return nd.binary_opening(d > 0.11, iterations=2)


def falta(r, a, b):
    """cuánto se perdió del color que más bajó (0–1): así se nota un pie o una mano que desapareció"""
    lab = lambda q: cv2.cvtColor(q.astype(np.float32), cv2.COLOR_RGB2LAB)
    f = [q[::3, ::3].reshape(-1, 1, 3) for q in (r, a, b)]
    la, lb, lr = lab(f[1])[:, 0], lab(f[2])[:, 0], lab(f[0])[:, 0]
    juntos = np.concatenate([la, lb])
    cv2.setRNGSeed(3)
    _, _, c = cv2.kmeans(juntos[::3], 12, None, (3, 20, 0.5), 2, cv2.KMEANS_PP_CENTERS)
    n = [np.bincount(cKDTree(c).query(q)[1], minlength=12) for q in (lr, la, lb)]
    menos = np.minimum(n[1], n[2])
    v = menos > 0.0015 * len(lr)
    return float(np.max(1 - n[0][v] / menos[v], initial=0))


def afila(q, a, b, e):
    """lo calculado en chico se agranda y se le devuelve el filo de la tinta"""
    if e == 1:
        return q
    g = cv2.resize(q, (a.shape[1], a.shape[0]), interpolation=cv2.INTER_CUBIC)
    r = 0.55 / e
    bajo, alto = (f(g, size=(2 * round(r) + 3,) * 2 + (1,)) for f in (nd.minimum_filter, nd.maximum_filter))
    u = (g - bajo) / np.maximum(alto - bajo, 1e-3)
    fuerte = np.clip((u - 0.5) * (1 + 0.55 / e) + 0.5, 0, 1)
    return np.where(alto - bajo > 0.12, bajo + (alto - bajo) * fuerte, g).clip(0, 1)


def transparente(q):
    """quita el verde: la orilla es negro con aire"""
    v = np.clip(q[..., 1] - np.maximum(q[..., 0], q[..., 2]), 0, 1)
    fuera = nd.binary_dilation(nd.binary_propagation(v > 0.9, mask=v > 0.06), iterations=1)
    al = np.where(fuera, 1 - v, 1)
    al[al < 0.04] = 0
    c = np.where(al[..., None] > 0, (q - VERDE * (1 - al[..., None])) / np.maximum(al[..., None], 0.04), 0).clip(0, 1)
    return np.dstack([c, al])


def motas(o):
    """fuera los pedacitos sueltos que no están en ningún dibujo"""
    et, n = nd.label(o[..., 3] > 0.3)
    if n > 1:
        t = np.bincount(et.ravel())
        t[0] = 0
        for i in np.where((t > 0) & (t < 0.004 * t.max()))[0]:
            o[nd.binary_dilation(et == i, iterations=3) & (et != t.argmax())] = 0
    return o


def medio(s, a, b, t):
    """→ (dibujo RGBA, px de mancha)"""
    f = lambda q: q[..., :3] * q[..., 3:] + VERDE * (1 - q[..., 3:])
    fa, fb, pal = f(a), f(b), paleta(a, b)
    k = (1000 / a.shape[0]) ** 2
    mejor = None
    for e in ESCALAS:
        q = [cv2.resize(i, None, fx=e, fy=e, interpolation=cv2.INTER_AREA) if e < 1 else i for i in (fa, fb)]
        r = afila(rife(s, *q, t), a, b, e)
        m = mancha(r, pal).sum() * k + 4000 * max(0, falta(r, fa, fb) - PIERDE)
        if mejor is None or m < mejor[1] * 0.8 - 15:   # a igual limpieza gana el más grande
            mejor = (r, m, e)
        if m < 40:
            break
    r, m, e = mejor
    sucio = mancha(r, pal)
    if sucio.any():   # lo poco que quede se pinta con el color plano más cercano
        d, i = cKDTree(pal).query(r.reshape(-1, 3))
        plano = pal[i].reshape(r.shape)
        z = nd.binary_dilation(sucio, iterations=2)
        r[z] = plano[z]
    return motas(transparente(r)), m, e


def hueco(q):
    global _S
    if '_S' not in globals():
        cv2.setNumThreads(1)
        _S = sesion()
    return medio(_S, *q)


def lista(q):
    return [i for p in q.split(',') for i in (range(int(p.split('-')[0]), int(p.split('-')[-1]) + 1))]


def hoja(cuadros, sal, alto=420, cols=8):
    """la lámina con todos los cuadros en orden"""
    cajas = [q.getbbox() for q, _ in cuadros]
    x0, y0, x1, y1 = min(c[0] for c in cajas), min(c[1] for c in cajas), max(c[2] for c in cajas), max(c[3] for c in cajas)
    k = alto / (y1 - y0)
    w = int((x1 - x0) * k) + 30
    fil = -(-len(cuadros) // cols)
    o = Image.new('RGB', (w * cols, (alto + 74) * fil), '#efe6d2')
    d = ImageDraw.Draw(o)
    letra = ImageFont.load_default(34)
    for i, (q, tipo) in enumerate(cuadros):
        q = q.crop((x0, y0, x1, y1)).resize((int((x1 - x0) * k), alto), Image.LANCZOS)
        x, y = i % cols * w, i // cols * (alto + 74)
        o.paste(q, (x + 15, y + 60), q)
        d.text((x + 16, y + 10), str(i + 1), font=letra, fill={'dibujo': '#1f1c18', 'codigo': '#e8643c', 'repetido': '#c00000'}[tipo])
    Path(sal).parent.mkdir(parents=True, exist_ok=True)
    o.save(sal)


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('de'), p.add_argument('cuales', type=lista), p.add_argument('sal')
    p.add_argument('--ciclo', action='store_true'), p.add_argument('--por', type=int, default=2), p.add_argument('--hoja')
    o = p.parse_args()
    ims = [np.asarray(Image.open(f'{o.de}{i}.webp').convert('RGBA')).astype(np.float32) / 255 for i in o.cuales]
    Path(o.sal).parent.mkdir(parents=True, exist_ok=True)
    sesion()   # baja el modelo una sola vez
    pares = [(j, (j + 1) % len(ims), c / o.por) for j in range(len(ims) - (not o.ciclo)) for c in range(1, o.por)]
    with ProcessPoolExecutor(os.cpu_count()) as ex:
        nuevos = dict(zip(pares, ex.map(hueco, [(ims[j], ims[k], t) for j, k, t in pares])))
    todo = []
    for j, a in enumerate(ims):
        todo.append((a, 'dibujo'))
        for (x, k, t), (r, m, e) in nuevos.items():
            if x == j:
                ok = m <= TOPE
                todo.append((r if ok else (a if t < 0.5 else ims[k]), 'codigo' if ok else 'repetido'))
                print(f'{o.cuales[j]}→{o.cuales[k]}  escala {e}  mancha {m:.0f}{"" if ok else "  REPETIDO: hace falta un dibujo"}')
    todo = [(Image.fromarray((q * 255).round().astype(np.uint8)), t) for q, t in todo]
    for i, (q, _) in enumerate(todo):
        q.save(f'{o.sal}{i + 1}.webp', quality=92, method=4)
    if o.hoja:
        hoja(todo, o.hoja)
    print(len(ims), 'dibujos →', len(todo), 'cuadros;', sum(t == 'codigo' for _, t in todo), 'por código,', sum(t == 'repetido' for _, t in todo), 'repetidos')
