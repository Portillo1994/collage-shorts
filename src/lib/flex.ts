import {parsePath, reduceInstructions} from '@remotion/paths';

/**
 * Muñeco flexible (`"rig": "flex"`): columna que se curva, rodillas, manos con dedos y cara con músculos.
 * No redibuja al personaje: toma su SVG de siempre y mueve cada punto. Sirve con todo el reparto y con cualquier ropa.
 */
export type Pt = [number, number];
type Fn = (x: number, y: number) => Pt;

const f1 = (n: number) => n.toFixed(1);
const DOTS = /^(?:M-?[\d.]+,-?[\d.]+a[^M]+)+$/;
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
export const smooth = (n: number) => {
  const k = clamp01(n);
  return k * k * (3 - 2 * k);
};

function warpPath(d: string, fn: Fn): string {
  if (!d) return d;
  if (DOTS.test(d)) return d.replace(/M(-?[\d.]+),(-?[\d.]+)a/g, (_, x, y) => `M${fn(+x, +y).map(f1).join(',')}a`);
  let [px, py] = [0, 0];
  let [sx, sy] = [0, 0];
  const at = (x: number, y: number) => fn(x, y).map(f1).join(',');
  const line = (x: number, y: number) => {
    const n = Math.max(1, Math.ceil(Math.hypot(x - px, y - py) / 26));
    let z = '';
    for (let j = 1; j <= n; j++) z += `L${at(px + ((x - px) * j) / n, py + ((y - py) * j) / n)}`;
    [px, py] = [x, y];
    return z;
  };
  return reduceInstructions(parsePath(d))
    .map((i) => {
      if (i.type === 'Z') return `${line(sx, sy)}Z`;
      if (i.type === 'L') return line(i.x, i.y);
      if (i.type === 'M') {
        [px, py, sx, sy] = [i.x, i.y, i.x, i.y];
        return `M${at(i.x, i.y)}`;
      }
      // las curvas largas van en tramos: si solo se movieran sus controles, no seguirían la espalda
      const [x0, y0] = [px, py];
      const n = Math.max(1, Math.ceil((Math.hypot(i.cp1x - x0, i.cp1y - y0) + Math.hypot(i.cp2x - i.cp1x, i.cp2y - i.cp1y) + Math.hypot(i.x - i.cp2x, i.y - i.cp2y)) / 30));
      let z = '';
      for (let j = 1; j <= n; j++) {
        const t = j / n;
        const u = 1 - t;
        const b = (a: number, c1: number, c2: number, e: number) => u * u * u * a + 3 * u * u * t * c1 + 3 * u * t * t * c2 + t * t * t * e;
        z += `L${at(b(x0, i.cp1x, i.cp2x, i.x), b(y0, i.cp1y, i.cp2y, i.y))}`;
      }
      [px, py] = [i.x, i.y];
      return z;
    })
    .join('');
}

/** Pasa por `fn` todos los puntos de un SVG en texto (trazos, círculos, elipses y rectángulos). */
export function warpMarkup(html: string, fn: Fn) {
  const num = (attrs: string, n: string) => Number(attrs.match(new RegExp(` ${n}="(-?[\\d.]+)"`))?.[1] ?? 0);
  return html
    .replace(/<rect([^>]*?)\/>/g, (_, a: string) => {
      const [x, y, w, h] = ['x', 'y', 'width', 'height'].map((n) => num(a, n));
      return `<path d="M${x},${y}H${x + w}V${y + h}H${x}Z"${a.replace(/ (x|y|width|height)="[^"]*"/g, '')}/>`;
    })
    .replace(/<path d="([^"]+)"([^>]*)>/g, (_, d, rest: string) => `<path d="${warpPath(d, fn)}"${/ stroke="/.test(rest) && !/ fill="/.test(rest) ? ' fill="none"' : ''}${rest}>`)
    .replace(/<(circle|ellipse)([^>]*?)(\/?)>/g, (_, tag, a: string, end) => {
      const [x, y] = fn(num(a, 'cx'), num(a, 'cy'));
      const rest = a.replace(/ (cx|cy)="[^"]*"/g, '').replace(/rotate\((-?[\d.]+) [^)]*\)/, `rotate($1 ${f1(x)} ${f1(y)})`);
      return `<${tag} cx="${f1(x)}" cy="${f1(y)}"${rest}${end}>`;
    });
}

/* ------------------------------------------------------------------ esqueleto */

export const HIP = 310;
export const NECK = 600;
const rad = Math.PI / 180;

/** Estado del esqueleto en un instante, en las unidades del dibujo (origen en los pies, ángulos en grados). */
export interface Bones {
  kid: boolean;
  /** cadera: de lado (peso en una pierna) y cuánto baja */
  px: number;
  crouch: number;
  /** ángulo de la columna abajo y arriba: si son distintos, la espalda se curva */
  a0: number;
  a1: number;
  /** estirarse > 1, aplastarse < 1 (conserva el volumen) */
  stretch: number;
  breathe: number;
  /** hombros arriba, por lado */
  liftL: number;
  liftR: number;
  /** la orilla de la ropa llega tarde */
  hem: number;
  /** pies respecto a su lugar: [x, y, ángulo] */
  footL: [number, number, number];
  footR: [number, number, number];
  /** giro del cuerpo −1 a 1: hacia allá doblan las rodillas */
  turn: number;
}

export const KID: Pt = [0.8, 0.63];

/** Funciones que llevan un punto del dibujo en reposo a su lugar en la pose. */
export function skeleton(b: Bones) {
  const [kx, ky] = b.kid ? KID : [1, 1];
  const H = HIP * ky;
  const L = (NECK - HIP) * ky * b.stretch;
  const wide = 1 / Math.sqrt(b.stretch);
  const hipY = -(H - b.crouch * ky);
  const N = 16;
  const C: Pt[] = [[b.px, hipY]];
  const ang = (u: number) => (b.a0 + (b.a1 - b.a0) * smooth(Math.min(1, u))) * rad;
  for (let i = 0; i < N; i++) {
    const a = ang((i + 0.5) / N);
    const [x, y] = C[i];
    C.push([x + (Math.sin(a) * L) / N, y - (Math.cos(a) * L) / N]);
  }
  const spine = (u: number): Pt => {
    if (u >= 1) return [C[N][0] + Math.sin(ang(1)) * L * (u - 1), C[N][1] - Math.cos(ang(1)) * L * (u - 1)];
    const i = Math.min(N - 1, Math.floor(u * N));
    const k = u * N - i;
    return [C[i][0] + (C[i + 1][0] - C[i][0]) * k, C[i][1] + (C[i + 1][1] - C[i][1]) * k];
  };
  const feet = [b.footL, b.footR];
  const apart = 1 - 0.5 * Math.abs(b.turn);
  /** torso, ropa y falda */
  const body: Fn = (x, y) => {
    const X = x * kx;
    if (-y >= HIP) {
      const u = (-y - HIP) / (NECK - HIP);
      const a = ang(u);
      const [cx, cy] = spine(u);
      const w = X * wide * (1 + b.breathe * 0.014 * Math.sin(Math.PI * Math.min(1, u)));
      const lift = (x < 0 ? b.liftL : b.liftR) * ky * smooth((Math.abs(x) - 45) / 50) * smooth((u - 0.45) / 0.4);
      return [cx + w * Math.cos(a), cy + w * Math.sin(a) - lift];
    }
    const v = Math.max(0, -y / HIP);
    const a = b.a0 * v * rad;
    // la falda sigue a los pies y su orilla se queda atrás
    const drag = ((feet[0][0] + feet[1][0]) / 2) * (1 - v) + b.hem * (1 - v) * (1 - v * 0.4);
    const open = 1 + Math.min(0.12, Math.abs(feet[0][0] - feet[1][0]) / 900) * (1 - v) + Math.max(0, b.crouch) * 0.0009 * Math.sin(Math.PI * v);
    return [b.px * smooth(v) + drag + X * wide * open * Math.cos(a), hipY * v + X * Math.sin(a) + Math.min(feet[0][1], feet[1][1]) * 0.4 * (1 - v)];
  };
  /** pierna y pie de ese lado, con rodilla */
  const leg = (s: number): Fn => {
    const [fx, fy, fa] = feet[s < 0 ? 0 : 1];
    const c = s * 50 * kx * apart;
    const A: Pt = [c + fx, fy];
    const cos = Math.cos(fa * rad);
    const sin = Math.sin(fa * rad);
    const foot = (X: number, Y: number): Pt => [A[0] + X * cos - Y * sin, A[1] + X * sin + Y * cos];
    const J: Pt = [b.px + c * Math.cos(b.a0 * rad), hipY + c * Math.sin(b.a0 * rad)];
    const K0 = foot(0, -40 * ky);
    const bone = (HIP - 40) * ky * 1.006;
    const [dx, dy] = [J[0] - K0[0], J[1] - K0[1]];
    const d = Math.hypot(dx, dy) || 1;
    const bend = Math.sqrt(Math.max(0, bone * bone - d * d)) / 2;
    const side = Math.abs(b.turn) > 0.25 ? Math.sign(b.turn) : s;
    // la rodilla dobla hacia donde mira el cuerpo; de frente, hacia afuera
    const M: Pt = [(J[0] + K0[0]) / 2 + (-dy / d) * bend * side * 2, (J[1] + K0[1]) / 2 + (dx / d) * bend * side * 2];
    return (x, y) => {
      const X = (x - s * 50) * kx;
      if (-y <= 40) return foot(X, y * ky);
      const w = Math.min(1.1, (-y - 40) / (HIP - 40));
      const q = 1 - w;
      const p: Pt = [q * q * K0[0] + 2 * q * w * M[0] + w * w * J[0], q * q * K0[1] + 2 * q * w * M[1] + w * w * J[1]];
      const t: Pt = [2 * q * (M[0] - K0[0]) + 2 * w * (J[0] - M[0]), 2 * q * (M[1] - K0[1]) + 2 * w * (J[1] - M[1])];
      const m = Math.hypot(...t) || 1;
      const k = smooth(w * 4);
      const n: Pt = [cos * (1 - k) + (-t[1] / m) * k, sin * (1 - k) + (t[0] / m) * k];
      return [p[0] + X * n[0], p[1] + X * n[1]];
    };
  };
  return {body, leg, neck: spine(1), chest: ang(1) / rad, kx, ky};
}

/* ------------------------------------------------------------------ manos */

/** Dedos en números para pasar de una mano a otra sin saltos: lado del pulgar, pulgar [ángulo, largo] y tres dedos [ángulo, largo, doblez]. */
export type Hand = number[];
export type HandName = 'relax' | 'open' | 'stop' | 'spread' | 'point' | 'fist' | 'grab' | 'cup';
export const HANDS: Record<HandName, Hand> = {
  relax: [-1, 34, 27, 12, 31, 0.5, 0, 34, 0.55, -13, 29, 0.6],
  open: [1, 74, 37, 24, 44, 0.1, 3, 48, 0.05, -19, 42, 0.1],
  stop: [1, 58, 34, 13, 47, 0, 0, 50, 0, -13, 45, 0],
  spread: [1, 82, 40, 36, 47, -0.15, 3, 52, 0, -30, 46, 0.15],
  point: [1, 48, 22, 4, 58, 0, -14, 17, 1, -30, 14, 1],
  fist: [1, 40, 16, 20, 15, 1, 0, 17, 1, -20, 14, 1],
  grab: [1, 44, 27, 18, 27, 0.9, 0, 29, 0.9, -18, 25, 0.9],
  cup: [-1, 42, 32, 10, 40, 0.3, 0, 43, 0.32, -10, 38, 0.35],
};

/** Trazos de los dedos y la palma. `x`,`y` = palma; `ang` = dirección en radianes; `s` = lado del cuerpo. */
export function handPaths(h: Hand, x: number, y: number, ang: number, s: number, limb: (P: Pt[], a: number, b: number) => string) {
  const dir = (deg: number): Pt => [Math.cos(ang + deg * rad), Math.sin(ang + deg * rad)];
  const [th, ta, tl] = h;
  const digit = (a: number, len: number, curl: number, from: number, w: number) => {
    const d0 = dir(a * 1.35);
    const d1 = dir(a);
    const d2 = dir(a - curl * 62 * Math.sign(s));
    const p0: Pt = [x + d0[0] * from, y + d0[1] * from];
    const p1: Pt = [p0[0] + d1[0] * len * 0.55, p0[1] + d1[1] * len * 0.55];
    return {d: limb([p0, p1, [p1[0] + d2[0] * len * 0.5, p1[1] + d2[1] * len * 0.5]], w + 2, w - 2), p0, p1};
  };
  // el pulgar va del lado contrario según cómo gira la muñeca
  const thumb = digit(-ta * s * (Math.abs(th) < 0.35 ? 0.35 * Math.sign(th || 1) : th), tl, -0.25 * th, 13, 20);
  const fingers = [0, 1, 2].map((i) => digit(-h[3 + i * 3] * s * (th < 0 ? -1 : 1), h[4 + i * 3], h[5 + i * 3], 17, 18));
  const crease = [0, 1]
    .map((i) => {
      const [a, b] = [fingers[i], fingers[i + 1]];
      return `M${f1((a.p0[0] + b.p0[0]) / 2)},${f1((a.p0[1] + b.p0[1]) / 2)}L${f1((a.p1[0] + b.p1[0]) / 2)},${f1((a.p1[1] + b.p1[1]) / 2)}`;
    })
    .join('');
  const palm = `M${f1(x - 26)},${f1(y)}a26,26 0 1 0 52,0a26,26 0 1 0 -52,0Z`;
  return {shapes: [thumb.d, ...fingers.map((f) => f.d), palm], crease};
}

/* ------------------------------------------------------------------ cara */

/** Músculos de la cara, todos en números. */
export interface FaceNum {
  /** cejas: altura, inclinación (+ preocupada, − enojada) y una más alta que la otra */
  brow: number;
  slant: number;
  uneven: number;
  /** párpado de arriba y de abajo, 0–1; `arc` 1 = ojo cerrado de risa (^), 0 = de sueño */
  lid: number;
  low: number;
  arc: number;
  eye: number;
  /** boca: comisuras (−1 a 1), abertura, ancho, redondez y ladeada */
  smile: number;
  open: number;
  wide: number;
  round: number;
  skew: number;
}
export type FaceName = 'calm' | 'happy' | 'laugh' | 'wow' | 'surprised' | 'doubt' | 'worried' | 'sad' | 'scared' | 'angry' | 'sly' | 'tender';
const F = (o: Partial<FaceNum>): FaceNum => ({brow: 0, slant: 0, uneven: 0, lid: 0.1, low: 0, arc: 0, eye: 1, smile: 0.3, open: 0, wide: 0.8, round: 0, skew: 0, ...o});
export const FACES: Record<FaceName, FaceNum> = {
  calm: F({}),
  happy: F({brow: 5, low: 0.2, smile: 0.95, open: 0.3, wide: 1.02}),
  laugh: F({brow: 13, slant: 5, lid: 1, low: 0.35, arc: 1, smile: 1, open: 1, wide: 1.15}),
  wow: F({brow: 20, lid: 0, eye: 1.13, smile: 0.6, open: 0.62, wide: 0.84}),
  surprised: F({brow: 26, lid: 0, eye: 1.2, smile: 0, open: 0.62, wide: 0.62, round: 0.7}),
  doubt: F({brow: 2, slant: 5, uneven: 15, lid: 0.2, low: 0.18, smile: -0.35, wide: 0.6, skew: 0.8}),
  worried: F({brow: 7, slant: 15, lid: 0.08, smile: -0.5, open: 0.08, wide: 0.66}),
  sad: F({brow: 1, slant: 17, lid: 0.36, smile: -0.8, wide: 0.64}),
  scared: F({brow: 20, slant: 14, lid: 0, eye: 1.16, smile: -0.5, open: 0.4, wide: 0.92}),
  angry: F({brow: -9, slant: -17, lid: 0.26, low: 0.2, smile: -0.7, open: 0.05, wide: 0.72}),
  sly: F({brow: 1, uneven: 13, lid: 0.42, low: 0.2, smile: 0.75, wide: 0.8, skew: 0.9}),
  tender: F({brow: 8, slant: 8, lid: 0.3, low: 0.22, smile: 0.85, wide: 0.86}),
};

/* ------------------------------------------------------------------ boca que sigue la voz */

/** [abertura, ancho, redondez, peso en el tiempo] por letra */
const LETTER: Record<string, [number, number, number, number]> = {
  a: [0.85, 0.95, 0, 2.2], e: [0.5, 1.05, 0, 2], i: [0.26, 1.12, 0, 1.8], o: [0.62, 0.72, 0.75, 2.2], u: [0.3, 0.5, 1, 1.8],
  m: [0, 0.86, 0, 1.1], b: [0, 0.86, 0, 0.9], p: [0, 0.86, 0, 0.9], f: [0.08, 0.86, 0, 0.9], v: [0.04, 0.86, 0, 0.8],
  l: [0.32, 0.9, 0, 0.8], n: [0.22, 0.9, 0, 0.9], ñ: [0.22, 0.9, 0, 1], s: [0.16, 1, 0, 1.1], x: [0.18, 0.9, 0.2, 1.1], h: [0.3, 0.9, 0, 0.1],
};
const OTHER: [number, number, number, number] = [0.24, 0.9, 0, 0.8];
const plain = (s: string) => s.toLowerCase().normalize('NFD').replace(/(n)\u0303/g, 'ñ').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zñ]/g, '');

export interface SaidWord {
  word: string;
  start: number;
  end: number;
}
/** Forma de la boca en el segundo t según lo que dice; null si está callado. */
export function mouthAt(words: SaidWord[] | undefined, t: number): {open: number; wide: number; round: number; on: number} | null {
  if (!words?.length) return null;
  const one = (at: number): [number, number, number, number] => {
    const w = words.find((k) => at >= k.start && at < k.end);
    if (!w) return [0, 0, 0, 0];
    const s = plain(w.word);
    if (!s) return [0, 0, 0, 0];
    const L = [...s].map((c) => LETTER[c] ?? OTHER);
    let left = ((at - w.start) / (w.end - w.start)) * L.reduce((a, c) => a + c[3], 0);
    const hit = L.find((c) => (left -= c[3]) < 0) ?? L[L.length - 1];
    return [hit[0], hit[1], hit[2], 1];
  };
  // promedia ~0.1 s: cada letra se contagia de sus vecinas y la boca nunca brinca; se adelanta un cuadro a la voz
  let [o, w, r, on, n] = [0, 0, 0, 0, 0];
  for (let i = -3; i <= 3; i++) {
    const k = 4 - Math.abs(i);
    const v = one(t + 0.03 + i * 0.016);
    o += v[0] * k;
    w += v[1] * v[3] * k;
    r += v[2] * v[3] * k;
    on += v[3] * k;
    n += k;
  }
  if (!on) return null;
  return {open: o / n, wide: w / on, round: r / on, on: on / n};
}
