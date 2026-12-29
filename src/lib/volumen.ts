/** Piezas comunes de los personajes dibujados por volumen (ajolote, DJ): vectores, marcos y resortes. y hacia abajo, z hacia la cámara. */
export type V = [number, number, number];
export const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const mul = (a: V, k: number): V => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const len = (a: V) => Math.hypot(...a);
export const norm = (a: V): V => mul(a, 1 / Math.max(1e-6, len(a)));
export const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const cl = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n));
export const n1 = (n: number) => n.toFixed(1);
export const RAD = Math.PI / 180;

/** f = al frente, r = a la derecha de la pantalla cuando ve de frente, d = hacia abajo (panza) */
export interface Frame {
  f: V;
  r: V;
  d: V;
}
export function frame(yaw: number, pitch: number, roll: number): Frame {
  const [y, p, o] = [yaw * RAD, pitch * RAD, roll * RAD];
  const f: V = [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)];
  const r0: V = [Math.cos(y), 0, -Math.sin(y)];
  const d0 = cross(f, r0);
  return {f, r: add(mul(r0, Math.cos(o)), d0, Math.sin(o)), d: add(mul(d0, Math.cos(o)), r0, -Math.sin(o))};
}
export const at = (o: V, F: Frame, p: V): V => add(add(add(o, F.r, p[0]), F.d, p[1]), F.f, p[2]);

/** resorte con el objetivo suavizado: arranca y frena como con peso */
export class Spring {
  x: number[];
  v: number[];
  g: number[];
  constructor(x: number[]) {
    this.x = [...x];
    this.g = [...x];
    this.v = x.map(() => 0);
  }
  go(to: number[], w: number, z: number, dt: number) {
    for (let i = 0; i < to.length; i++) {
      this.g[i] += (to[i] - this.g[i]) * Math.min(1, w * 2.2 * dt);
      this.v[i] += (w * w * (this.g[i] - this.x[i]) - 2 * z * w * this.v[i]) * dt;
      this.x[i] += this.v[i] * dt;
    }
    return this.x;
  }
}
