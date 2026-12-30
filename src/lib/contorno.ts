/**
 * Contorno dibujado de nuevo en cada cuadro: bolas y tubos (ya proyectados a la pantalla) se funden
 * en una sola silueta suave y de ahí se saca la línea. Así una figura gira y se dobla sin piezas recortadas.
 */
export type Ball = [x: number, y: number, r: number];
/** `chain`: las bolas son un tubo continuo; `k`: cuánto se funde con lo anterior (px) */
export interface Blob {
  balls: Ball[];
  chain?: boolean;
  k?: number;
}

const dense = (b: Ball[]): Ball[] => {
  const out: Ball[] = [];
  for (let i = 0; i < b.length - 1; i++) {
    const [p, q] = [b[i], b[i + 1]];
    const n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / Math.max(3, Math.min(p[2], q[2]) * 0.28)));
    for (let j = 0; j < n; j++) out.push([p[0] + ((q[0] - p[0]) * j) / n, p[1] + ((q[1] - p[1]) * j) / n, p[2] + ((q[2] - p[2]) * j) / n]);
  }
  out.push(b[b.length - 1]);
  return out;
};
const smin = (a: number, b: number, k: number) => {
  if (k <= 0) return Math.min(a, b);
  const h = Math.max(0, k - Math.abs(a - b)) / k;
  return Math.min(a, b) - (h * h * k) / 4;
};

/** Silueta de las figuras, inflada `iso[i]` px; un trazo SVG cerrado por cada valor. */
export function outline(blobs: Blob[], iso: number[] = [0], cell = 5): string[] {
  const parts = blobs.map((b) => ({k: b.k ?? 0, chain: b.chain, balls: b.chain ? dense(b.balls) : b.balls}));
  const all = parts.flatMap((p) => p.balls);
  const pad = Math.max(0, ...iso) + cell * 3 + 10;
  const x0 = Math.min(...all.map((b) => b[0] - b[2])) - pad;
  const y0 = Math.min(...all.map((b) => b[1] - b[2])) - pad;
  const x1 = Math.max(...all.map((b) => b[0] + b[2])) + pad;
  const y1 = Math.max(...all.map((b) => b[1] + b[2])) + pad;
  const s = Math.max(cell, Math.sqrt(((x1 - x0) * (y1 - y0)) / 60000));
  const nx = Math.ceil((x1 - x0) / s) + 1;
  const ny = Math.ceil((y1 - y0) / s) + 1;
  const f = new Float64Array(nx * ny);
  const dist = (x: number, y: number) => {
    let d = 1e9;
    for (const p of parts) {
      if (p.chain) {
        let m = 1e9;
        for (const b of p.balls) {
          const [u, v, r] = [x - b[0], y - b[1], m + b[2]];
          const q = u * u + v * v;
          if (r > 0 && q < r * r) m = Math.sqrt(q) - b[2];
        }
        d = smin(d, m, p.k);
      } else for (const b of p.balls) d = smin(d, Math.hypot(x - b[0], y - b[1]) - b[2], p.k);
    }
    return d;
  };
  // la distancia nunca cambia más rápido que el paso: si el centro de un bloque está lejos de la línea, el bloque entero se salta
  const M = 7;
  for (let bj = 0; bj < ny; bj += M) {
    for (let bi = 0; bi < nx; bi += M) {
      const c = dist(x0 + (bi + (M - 1) / 2) * s, y0 + (bj + (M - 1) / 2) * s);
      const skip = iso.every((v) => Math.abs(c - v) > ((M + 1) / 2) * s * 1.4143 + 0.01);
      for (let j = bj; j < Math.min(ny, bj + M); j++) for (let i = bi; i < Math.min(nx, bi + M); i++) f[j * nx + i] = skip ? c : dist(x0 + i * s, y0 + j * s);
    }
  }
  return iso.map((v) => march(f, nx, ny, x0, y0, s, v));
}

function march(f: Float64Array, nx: number, ny: number, x0: number, y0: number, s: number, iso: number) {
  // cada cruce vive en una arista de la cuadrícula: horizontal = 2·i, vertical = 2·i + 1
  const pt = new Map<number, [number, number]>();
  const next = new Map<number, number>();
  const H = (i: number, j: number) => {
    const n = j * nx + i;
    const e = n * 2;
    if (!pt.has(e)) pt.set(e, [x0 + (i + (iso - f[n]) / (f[n + 1] - f[n])) * s, y0 + j * s]);
    return e;
  };
  const V = (i: number, j: number) => {
    const n = j * nx + i;
    const e = n * 2 + 1;
    if (!pt.has(e)) pt.set(e, [x0 + i * s, y0 + (j + (iso - f[n]) / (f[n + nx] - f[n])) * s]);
    return e;
  };
  for (let j = 0; j < ny - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const n = j * nx + i;
      const c = (f[n] < iso ? 1 : 0) | (f[n + 1] < iso ? 2 : 0) | (f[n + nx + 1] < iso ? 4 : 0) | (f[n + nx] < iso ? 8 : 0);
      if (c === 0 || c === 15) continue;
      const T = () => H(i, j);
      const R = () => V(i + 1, j);
      const B = () => H(i, j + 1);
      const L = () => V(i, j);
      // adentro siempre queda del mismo lado del segmento
      const go = (a: number, b: number) => next.set(a, b);
      if (c === 1) go(L(), T());
      else if (c === 2) go(T(), R());
      else if (c === 3) go(L(), R());
      else if (c === 4) go(R(), B());
      else if (c === 5) (go(L(), T()), go(R(), B()));
      else if (c === 6) go(T(), B());
      else if (c === 7) go(L(), B());
      else if (c === 8) go(B(), L());
      else if (c === 9) go(B(), T());
      else if (c === 10) (go(T(), R()), go(B(), L()));
      else if (c === 11) go(B(), R());
      else if (c === 12) go(R(), L());
      else if (c === 13) go(R(), T());
      else if (c === 14) go(T(), L());
    }
  }
  let out = '';
  while (next.size) {
    const start = next.keys().next().value as number;
    const loop: Array<[number, number]> = [];
    let e: number | undefined = start;
    while (e !== undefined && next.has(e)) {
      loop.push(pt.get(e)!);
      const to: number = next.get(e)!;
      next.delete(e);
      e = to;
    }
    if (loop.length > 3) out += curve(loop);
  }
  return out || 'M0 0Z';
}

/** Curva cerrada que pasa por los puntos medios: quita el temblor de la cuadrícula. */
function curve(p: Array<[number, number]>) {
  const m = (i: number) => {
    const [a, b] = [p[i % p.length], p[(i + 1) % p.length]];
    return `${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`;
  };
  let d = `M${m(0)}`;
  for (let i = 1; i <= p.length; i++) d += `Q${p[i % p.length][0].toFixed(1)} ${p[i % p.length][1].toFixed(1)} ${m(i)}`;
  return `${d}Z`;
}
