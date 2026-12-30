import {parsePath, reduceInstructions} from '@remotion/paths';

/**
 * Giro de cabeza en tres cuartos, como en la animación 2D: el contorno se queda y todo lo de adentro (fleco, cejas, ojos, nariz,
 * boca, collar) se recorre hacia donde mira, más en el centro que en las orillas, como si estuviera pintado en una esfera.
 * Sirve con cualquier peinado sin dibujarlo otra vez. `k` va de −1 (izquierda) a 1 (derecha); 0 = de frente.
 */
export interface Zone {
  /** centro y medio ancho del contorno */
  cx: number;
  r: number;
  /** cuánto se recorre el centro con k = 1 */
  amp: number;
  /** cuánto gira cada altura, 0–1: en la coronilla y la barbilla casi nada */
  fade: (y: number) => number;
}
const dome = (cy: number, ry: number) => (y: number) => Math.sqrt(Math.max(0, 1 - ((y - cy) / ry) ** 2));

/** Zonas del estilo noche (origen en los pies) y del neón (lienzo 360×760). */
export const NOCHE_HEAD: Zone = {cx: 0, r: 138, amp: 41, fade: dome(-728, 176)};
export const NOCHE_BODY: Zone = {cx: 0, r: 120, amp: 22, fade: (y) => Math.min(1, Math.max(0, (-y - 250) / 80))};
export const NEON_HEAD: Zone = {cx: 180, r: 104, amp: 34, fade: dome(158, 142)};

export function turnX(x: number, y: number, k: number, z: Zone) {
  const u = Math.abs((x - z.cx) / z.r);
  return u >= 1 ? x : x + k * z.amp * z.fade(y) * (1 - u ** 4);
}
/** Lo angosto que se ve algo según qué tan a la orilla quedó del lado al que mira. */
export const narrow = (x: number, k: number, z: Zone) => 1 - 0.3 * Math.abs(k) * Math.min(1, Math.max(0, ((x - z.cx) * Math.sign(k)) / (z.r * 0.72)));

const f1 = (n: number) => n.toFixed(1);
const cache = new Map<string, string>();
const DOTS = /^(?:M-?[\d.]+,-?[\d.]+a[^M]+)+$/;

/** Gira un trazo. `ox`, `oy` = corrimiento del dibujo si sus coordenadas son relativas. */
export function turnPath(d: string, k: number, z: Zone, ox = 0, oy = 0): string {
  if (!d || Math.abs(k) < 0.01) return d;
  const key = `${k.toFixed(3)}|${z.r}|${ox}|${oy}|${d}`;
  const hit = cache.get(key);
  if (hit !== undefined) return hit;
  const X = (x: number, y: number) => f1(turnX(x + ox, y + oy, k, z) - ox);
  let out: string;
  if (DOTS.test(d)) out = d.replace(/M(-?[\d.]+),(-?[\d.]+)a/g, (_, x, y) => `M${X(+x, +y)},${y}a`);
  else {
    let [px, py] = [0, 0];
    out = reduceInstructions(parsePath(d))
      .map((i) => {
        if (i.type === 'Z') return 'Z';
        if (i.type === 'C') {
          [px, py] = [i.x, i.y];
          return `C${X(i.cp1x, i.cp1y)},${f1(i.cp1y)} ${X(i.cp2x, i.cp2y)},${f1(i.cp2y)} ${X(i.x, i.y)},${f1(i.y)}`;
        }
        if (i.type === 'M') {
          [px, py] = [i.x, i.y];
          return `M${X(i.x, i.y)},${f1(i.y)}`;
        }
        // una recta larga se curva al girar: va en tramos
        const n = Math.max(1, Math.ceil(Math.hypot(i.x - px, i.y - py) / 45));
        const seg = Array.from({length: n}, (_, j) => {
          const [a, b] = [px + ((i.x - px) * (j + 1)) / n, py + ((i.y - py) * (j + 1)) / n];
          return `L${X(a, b)},${f1(b)}`;
        }).join('');
        [px, py] = [i.x, i.y];
        return seg;
      })
      .join('');
  }
  if (cache.size > 5000) cache.clear();
  cache.set(key, out);
  return out;
}

/** Marca un pedazo de SVG que no gira (brazos, cráneo, lo que lleva su propio transform). */
export const still = (z: string) => `<!--fijo-->${z}<!--/fijo-->`;

/** Gira un SVG en texto: trazos, círculos y elipses, menos lo marcado con `still`. */
export function turnMarkup(html: string, k: number, z: Zone) {
  if (Math.abs(k) < 0.01) return html;
  const one = (s: string) =>
    s
      // una línea recta ya curvada se rellenaría de negro: las que solo tienen trazo van sin relleno
      .replace(/<path d="([^"]+)"([^>]*)>/g, (_, d, rest: string) => `<path d="${turnPath(d, k, z)}"${/ stroke="/.test(rest) && !/ fill="/.test(rest) ? ' fill="none"' : ''}${rest}>`)
      .replace(/<(circle|ellipse)([^>]*?)(\/?)>/g, (_, tag, attrs: string, end) => {
        const at = (n: string) => Number(attrs.match(new RegExp(` ${n}="(-?[\\d.]+)"`))?.[1] ?? 0);
        const [cx, cy] = [at('cx'), at('cy')];
        const x = turnX(cx, cy, k, z);
        const w = narrow(x, k, z);
        const [rx, ry] = tag === 'circle' ? [at('r'), at('r')] : [at('rx'), at('ry')];
        const rest = attrs.replace(/ (cx|cy|r|rx|ry)="[^"]*"/g, '').replace(/rotate\((-?[\d.]+) [^)]*\)/, `rotate($1 ${f1(x)} ${cy})`);
        return `<ellipse cx="${f1(x)}" cy="${f1(cy)}" rx="${f1(rx * w)}" ry="${f1(ry)}"${rest}${end}>`;
      });
  return html
    .split(/(<!--fijo-->[\s\S]*?<!--\/fijo-->)/)
    .map((s) => (s.startsWith('<!--fijo-->') ? s : one(s)))
    .join('');
}

/** Suaviza el giro: promedia hacia dónde miraba en los últimos `frames` cuadros, así la vuelta tarda y no brinca. */
export function easeTurn(facing: (t: number) => number, t: number, frames: number) {
  let sum = 0;
  for (let i = 0; i < frames; i++) sum += facing(Math.max(0, t - i / 30));
  const v = sum / frames;
  const a = Math.abs(v);
  return Math.sign(v) * a * a * (3 - 2 * a);
}
