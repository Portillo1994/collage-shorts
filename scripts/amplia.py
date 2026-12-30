"""Agranda ×4 una ilustración sin cambiarla (Real-ESRGAN animevideov3, BSD-3; huggingface.co/Tomoali/realesr-animevideov3-onnx, versión 256×256 fp32)."""
import numpy as np
from PIL import Image


def amplia(im, modelo):
    import onnxruntime as ort
    red = ort.InferenceSession(modelo, providers=['CPUExecutionProvider'])
    T, M = 224, 16
    a = np.asarray(im.convert('RGB')).astype('float32') / 255
    h, w = a.shape[:2]
    out = np.zeros((h * 4, w * 4, 3), 'uint8')
    p = np.pad(a, ((M, M + T), (M, M + T), (0, 0)), 'reflect')
    for y in range(0, h, T):
        for x in range(0, w, T):
            q = p[y:y + T + 2 * M, x:x + T + 2 * M].transpose(2, 0, 1)[None]
            r = red.run(None, {'input': q})[0][0].transpose(1, 2, 0)[M * 4:(M + T) * 4, M * 4:(M + T) * 4]
            u, v = min(T, h - y) * 4, min(T, w - x) * 4
            out[y * 4:y * 4 + u, x * 4:x * 4 + v] = (r[:u, :v].clip(0, 1) * 255 + .5).astype('uint8')
    return Image.fromarray(out)
