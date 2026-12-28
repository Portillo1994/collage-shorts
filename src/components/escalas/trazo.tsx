import React, {createContext, useContext} from 'react';
import {random} from 'remotion';

/** Herramientas de dibujo a mano: tinta con temblor, lavado de acuarela y rayado de lápiz de color. */
export type P = [number, number];

/** Cambia cada pocos cuadros: las líneas «respiran» como animación dibujada. */
export const BoilContext = createContext(0);

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** Avance 0–1 de `d` entre a y b. */
export const sub = (d: number, a: number, b: number) => clamp01((d - a) / (b - a));
export const smoothstep = (v: number) => {
  const x = clamp01(v);
  return x * x * (3 - 2 * x);
};

/** Curva suave (Catmull-Rom) por los puntos, muestreada cada `step` px. */
export function smooth(pts: P[], closed = false, step = 9): P[] {
  const n = pts.length;
  const at = (i: number): P => (closed ? pts[((i % n) + n) % n] : pts[Math.min(n - 1, Math.max(0, i))]);
  const out: P[] = [];
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const k = Math.min(60, Math.max(2, Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step)));
    for (let j = 0; j < k; j++) {
      const t = j / k;
      const f = (a: number, b: number, c: number, d: number) =>
        0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  if (!closed) out.push(pts[n - 1]);
  return out;
}

/** Ruido suave 1D determinista. */
function noise1(key: string, x: number) {
  const i = Math.floor(x);
  const t = smoothstep(x - i);
  return (random(`${key}${i}`) - 0.5) * 2 * (1 - t) + (random(`${key}${i + 1}`) - 0.5) * 2 * t;
}

export function wobble(poly: P[], seed: string, amp: number, wave = 70): P[] {
  let s = 0;
  return poly.map((p, i) => {
    if (i) s += Math.hypot(p[0] - poly[i - 1][0], p[1] - poly[i - 1][1]);
    return [p[0] + noise1(seed + 'x', s / wave) * amp, p[1] + noise1(seed + 'y', s / wave) * amp];
  });
}

export const toD = (poly: P[], closed = false) =>
  poly.length ? 'M' + poly.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L') + (closed ? 'Z' : '') : '';

export const ellipse = (cx: number, cy: number, rx: number, ry = rx, rot = 0, n = 14): P[] =>
  Array.from({length: n}, (_, i) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    const [x, y] = [Math.cos(a) * rx, Math.sin(a) * ry];
    return [cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)] as P;
  });

interface InkProps {
  pts: P[];
  closed?: boolean;
  w?: number;
  color?: string;
  draw?: number;
  seed?: string;
  amp?: number;
  /** segunda pasada fina, como boceto */
  twice?: boolean;
  /** los puntos ya son una polilínea densa: no suavizar */
  raw?: boolean;
  opacity?: number;
}

export const INK = '#2A241C';

export const Ink: React.FC<InkProps> = ({pts, closed, w = 5, color = INK, draw = 1, seed = 'k', amp = 2.2, twice = true, raw, opacity = 1}) => {
  const boil = useContext(BoilContext);
  if (draw <= 0) return null;
  const base = raw ? (closed ? [...pts, pts[0]] : pts) : smooth(pts, closed);
  const poly = !raw && closed ? [...base, base[0]] : base;
  const dash = draw < 1 ? {pathLength: 1, strokeDasharray: 1, strokeDashoffset: 1 - draw} : {};
  const common = {fill: 'none', stroke: color, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, ...dash};
  return (
    <g opacity={opacity}>
      <path d={toD(wobble(poly, `${seed}a${boil}`, amp))} strokeWidth={w} {...common} />
      {twice && <path d={toD(wobble(poly, `${seed}b${boil}`, amp * 2.1, 110))} strokeWidth={w * 0.42} opacity={0.55} {...common} />}
    </g>
  );
};

/** Relleno plano corrido unos píxeles respecto a la línea, como impresión mal registrada. */
export const Wash: React.FC<{pts: P[]; color: string; seed?: string; dx?: number; dy?: number; opacity?: number; raw?: boolean; solid?: boolean}> = ({
  pts,
  color,
  seed = 'w',
  dx = 5,
  dy = 4,
  opacity = 1,
  raw,
  solid,
}) => {
  if (opacity <= 0) return null;
  const d = toD(wobble(raw ? pts : smooth(pts, true), seed, 4, 90), true);
  return <path d={d} fill={color} opacity={opacity} transform={`translate(${dx} ${dy})`} style={solid ? undefined : {mixBlendMode: 'multiply'}} />;
};

/** Lápiz de color: rayado dentro del contorno; `draw` va llenando de un lado al otro. */
export const Pencil: React.FC<{
  pts: P[];
  color: string;
  angle?: number;
  gap?: number;
  w?: number;
  draw?: number;
  seed?: string;
  opacity?: number;
  raw?: boolean;
}> = ({pts, color, angle = -52, gap = 11, w = 4, draw = 1, seed = 'p', opacity = 0.55, raw}) => {
  if (draw <= 0) return null;
  const poly = raw ? pts : smooth(pts, true, 16);
  const a = (angle * Math.PI) / 180;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const rot = poly.map(([x, y]) => [x * c + y * s, -x * s + y * c] as P);
  let min = Infinity;
  let max = -Infinity;
  for (const [, v] of rot) {
    min = Math.min(min, v);
    max = Math.max(max, v);
  }
  let d = '';
  const lines = Math.floor((max - min) / gap);
  for (let k = 0; k < lines * draw; k++) {
    const v = min + (k + 0.5 + (random(`${seed}v${k}`) - 0.5) * 0.7) * gap;
    const xs: number[] = [];
    for (let i = 0; i < rot.length; i++) {
      const [p, q] = [rot[i], rot[(i + 1) % rot.length]];
      if (p[1] <= v !== q[1] <= v) xs.push(p[0] + ((v - p[1]) / (q[1] - p[1])) * (q[0] - p[0]));
    }
    xs.sort((m, n) => m - n);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const len = xs[i + 1] - xs[i];
      const u0 = xs[i] + random(`${seed}s${k}`) * Math.min(14, len * 0.2) + 3;
      const u1 = xs[i + 1] - random(`${seed}e${k}`) * Math.min(18, len * 0.25) - 3;
      if (u1 - u0 < 4) continue;
      const v1 = v + (random(`${seed}t${k}`) - 0.5) * gap * 0.6;
      const mid = v + (random(`${seed}m${k}`) - 0.5) * gap * 0.9;
      const g = (u: number, z: number) => `${(u * c - z * s).toFixed(1)},${(u * s + z * c).toFixed(1)}`;
      d += `M${g(u0, v)}Q${g((u0 + u1) / 2, mid)} ${g(u1, v1)}`;
    }
  }
  return <path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" opacity={opacity} />;
};

/** Flecha dibujada a mano de `a` a `b`, con curva. */
export const Arrow: React.FC<{a: P; b: P; bend?: number; color?: string; w?: number; draw?: number; seed?: string; head?: number}> = ({
  a,
  b,
  bend = 0.18,
  color = INK,
  w = 6,
  draw = 1,
  seed = 'ar',
  head = 26,
}) => {
  const mx = (a[0] + b[0]) / 2 - (b[1] - a[1]) * bend;
  const my = (a[1] + b[1]) / 2 + (b[0] - a[0]) * bend;
  const ang = Math.atan2(b[1] - my, b[0] - mx);
  const tip = (o: number): P => [b[0] - Math.cos(ang + o) * head, b[1] - Math.sin(ang + o) * head];
  return (
    <g>
      <Ink pts={[a, [mx, my], b]} w={w} color={color} draw={sub(draw, 0, 0.75)} seed={seed} twice={false} />
      <Ink pts={[tip(0.5), b, tip(-0.5)]} raw w={w} color={color} draw={sub(draw, 0.7, 1)} seed={seed + 'h'} amp={1} twice={false} />
    </g>
  );
};
