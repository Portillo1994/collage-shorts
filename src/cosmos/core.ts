import {H, W} from '../theme';

/** Núcleo 3D del estilo "cosmos": cámara en perspectiva, partículas aditivas y resplandor. Todo determinista por tiempo. */
export type V3 = [number, number, number];

export interface CamKey {
  t: number;
  /** acimut y elevación en grados, distancia al objetivo */
  az: number;
  el: number;
  dist: number;
  target?: V3;
  roll?: number;
}

export const rng = (s: number) => () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const smooth = (a: number, b: number, x: number) => {
  const p = clamp01((x - a) / (b - a || 1e-6));
  return p * p * (3 - 2 * p);
};

/** Interpolación cúbica (Hermite) entre puntos: la cámara nunca frena en seco al pasar por una clave. */
function hermite(ks: Array<{t: number; v: number[]}>, t: number): number[] {
  const n = ks.length;
  if (n === 1 || t <= ks[0].t) return ks[0].v;
  if (t >= ks[n - 1].t) return ks[n - 1].v;
  let i = 0;
  while (t > ks[i + 1].t) i++;
  const slope = (j: number, c: number) => {
    const a = ks[Math.max(0, j - 1)];
    const b = ks[Math.min(n - 1, j + 1)];
    return (b.v[c] - a.v[c]) / (b.t - a.t);
  };
  const a = ks[i];
  const b = ks[i + 1];
  const h = b.t - a.t;
  const u = (t - a.t) / h;
  const u2 = u * u;
  const u3 = u2 * u;
  return a.v.map(
    (_, c) =>
      (2 * u3 - 3 * u2 + 1) * a.v[c] + (u3 - 2 * u2 + u) * h * slope(i, c) + (-2 * u3 + 3 * u2) * b.v[c] + (u3 - u2) * h * slope(i + 1, c),
  );
}

export const track = (keys: Array<[number, number]>, t: number) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [a, va] = keys[i];
    const [b, vb] = keys[i + 1];
    if (t <= b) return va + ((vb - va) * (t - a)) / (b - a || 1e-6);
  }
  return keys[keys.length - 1][1];
};

export interface View {
  eye: V3;
  fw: V3;
  rt: V3;
  up: V3;
  F: number;
  cy: number;
  /** [x, y, profundidad] en px del lienzo */
  proj: (p: V3) => V3;
}

export function viewAt(keys: CamKey[], t: number, F = 1500, cy = 980): View {
  // la distancia se interpola en logaritmo: el acercamiento se siente parejo
  const v = hermite(
    keys.map((k) => ({t: k.t, v: [k.az, k.el, Math.log(k.dist), ...(k.target ?? [0, 0, 0]), k.roll ?? 0]})),
    t,
  );
  const az = (v[0] * Math.PI) / 180;
  const el = (v[1] * Math.PI) / 180;
  const dist = Math.exp(v[2]);
  const target: V3 = [v[3], v[4], v[5]];
  const eye: V3 = [
    target[0] + Math.sin(az) * Math.cos(el) * dist,
    target[1] + Math.sin(el) * dist,
    target[2] + Math.cos(az) * Math.cos(el) * dist,
  ];
  const fw = norm(sub(target, eye));
  const r0 = norm(cross(fw, [0, 1, 0]));
  const u0 = cross(r0, fw);
  const ro = (v[6] * Math.PI) / 180;
  const c = Math.cos(ro);
  const s = Math.sin(ro);
  const rt: V3 = [r0[0] * c + u0[0] * s, r0[1] * c + u0[1] * s, r0[2] * c + u0[2] * s];
  const up: V3 = [u0[0] * c - r0[0] * s, u0[1] * c - r0[1] * s, u0[2] * c - r0[2] * s];
  const proj = (p: V3): V3 => {
    const d = sub(p, eye);
    const z = dot(d, fw);
    const zz = Math.max(z, 0.01);
    return [W / 2 + (F * dot(d, rt)) / zz, cy - (F * dot(d, up)) / zz, z];
  };
  return {eye, fw, rt, up, F, cy, proj};
}

let shared: Float32Array | null = null;

export class Particles {
  buf: Float32Array;
  /** `prev` = la cámara un instante antes: lo que pasa cerca deja estela (obturador) */
  constructor(public v: View, public prev?: View) {
    shared ??= new Float32Array(W * H * 3);
    shared.fill(0);
    this.buf = shared;
  }
  /** Suma una partícula en el mundo. Reparto bilineal: no parpadea entre cuadros. */
  add(x: number, y: number, z: number, r: number, g: number, b: number, s: number) {
    const {eye, fw, rt, up, F, cy} = this.v;
    const dx = x - eye[0];
    const dy = y - eye[1];
    const dz = z - eye[2];
    const d = dx * fw[0] + dy * fw[1] + dz * fw[2];
    if (d < 0.3) return;
    const px = W / 2 + (F * (dx * rt[0] + dy * rt[1] + dz * rt[2])) / d;
    const py = cy - (F * (dx * up[0] + dy * up[1] + dz * up[2])) / d;
    const xi = Math.floor(px);
    const yi = Math.floor(py);
    if (xi < 0 || yi < 0 || xi >= W - 1 || yi >= H - 1) return;
    if (this.prev && d < 16) {
      const q = this.prev.proj([x, y, z]);
      const mx = q[0] - px;
      const my = q[1] - py;
      const len = q[2] > 0.3 ? Math.hypot(mx, my) : 0;
      if (len > 3) {
        const n = Math.min(26, Math.ceil(len / 2.5));
        const m = Math.min(1, 65 / len);
        // la estela reparte la luz, con algo de ganancia para que se note
        const e = s / Math.pow(n, 0.72);
        for (let i = 0; i < n; i++) this.dot(px + (mx * m * i) / n, py + (my * m * i) / n, r, g, b, e);
        return;
      }
    }
    this.dot(px, py, r, g, b, s);
  }
  /** Esfera de luz con tamaño (radio en el mundo): crece al acercarse, borde suave. */
  spot(x: number, y: number, z: number, radius: number, r: number, g: number, b: number, s: number, maxPx = 46) {
    const {eye, fw, rt, up, F, cy} = this.v;
    const dx = x - eye[0];
    const dy = y - eye[1];
    const dz = z - eye[2];
    const d = dx * fw[0] + dy * fw[1] + dz * fw[2];
    if (d < 0.4) return;
    const px = W / 2 + (F * (dx * rt[0] + dy * rt[1] + dz * rt[2])) / d;
    const py = cy - (F * (dx * up[0] + dy * up[1] + dz * up[2])) / d;
    const R = (radius * F) / d;
    if (px < -R || py < -R || px > W + R || py > H + R) return;
    if (R < 1.3) {
      this.dot(px, py, r, g, b, s * R * R * 1.3);
      return;
    }
    // lo que pasa pegado a la cámara se desvanece en vez de tapar el cuadro
    const k = R > maxPx ? s * Math.pow(maxPx / R, 3) : s;
    const q = Math.min(R, maxPx * 2);
    const B = this.buf;
    const x1 = Math.min(W - 1, Math.floor(px + q));
    const y1 = Math.min(H - 1, Math.floor(py + q));
    for (let j = Math.max(0, Math.ceil(py - q)); j <= y1; j++)
      for (let i = Math.max(0, Math.ceil(px - q)); i <= x1; i++) {
        const e = 1 - ((i - px) * (i - px) + (j - py) * (j - py)) / (q * q);
        if (e <= 0) continue;
        const w = k * e * e;
        const o = (j * W + i) * 3;
        B[o] += r * w;
        B[o + 1] += g * w;
        B[o + 2] += b * w;
      }
  }
  private dot(px: number, py: number, r: number, g: number, b: number, s: number) {
    const xi = Math.floor(px);
    const yi = Math.floor(py);
    if (xi < 0 || yi < 0 || xi >= W - 1 || yi >= H - 1) return;
    const fx = px - xi;
    const fy = py - yi;
    const k = (yi * W + xi) * 3;
    const B = this.buf;
    const a = s * (1 - fx) * (1 - fy);
    const b1 = s * fx * (1 - fy);
    const c = s * (1 - fx) * fy;
    const e = s * fx * fy;
    B[k] += r * a;
    B[k + 1] += g * a;
    B[k + 2] += b * a;
    B[k + 3] += r * b1;
    B[k + 4] += g * b1;
    B[k + 5] += b * b1;
    const j = k + W * 3;
    B[j] += r * c;
    B[j + 1] += g * c;
    B[j + 2] += b * c;
    B[j + 3] += r * e;
    B[j + 4] += g * e;
    B[j + 5] += b * e;
  }
  /** Revela el búfer (exposición tipo película) y le pone resplandor. */
  develop(ctx: CanvasRenderingContext2D, exposure = 1.1, bloom = 1) {
    const img = ctx.createImageData(W, H);
    const d = img.data;
    const B = this.buf;
    for (let i = 0, k = 0; i < B.length; i += 3, k += 4) {
      if (B[i] + B[i + 1] + B[i + 2] > 0) {
        d[k] = 255 * (1 - Math.exp(-B[i] * exposure));
        d[k + 1] = 255 * (1 - Math.exp(-B[i + 1] * exposure));
        d[k + 2] = 255 * (1 - Math.exp(-B[i + 2] * exposure));
      }
      d[k + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    if (bloom <= 0) return;
    const small = document.createElement('canvas');
    small.width = W / 4;
    small.height = H / 4;
    small.getContext('2d')!.drawImage(ctx.canvas, 0, 0, W / 4, H / 4);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const [blur, alpha] of [
      [5, 0.55],
      [26, 0.6],
      [80, 0.35],
    ]) {
      ctx.filter = `blur(${blur}px)`;
      ctx.globalAlpha = Math.min(1, alpha * bloom);
      ctx.drawImage(small, 0, 0, W, H);
    }
    ctx.restore();
  }
}

/** Punto de luz con halo, en coordenadas de pantalla. */
export function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rgb: string, alpha: number, core = 0.12) {
  if (alpha <= 0 || r <= 0) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(255,255,255,${alpha})`);
  g.addColorStop(core, `rgba(${rgb},${alpha * 0.9})`);
  g.addColorStop(core + (1 - core) * 0.25, `rgba(${rgb},${alpha * 0.28})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}
