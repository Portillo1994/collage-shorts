import {Particles, rng} from './core';

/** Piezas que comparten las simulaciones: estrellas de fondo, esfera pareja y utilidades. */
export const once = <T,>(make: () => T) => {
  let v: T | undefined;
  return () => (v ??= make());
};
export const gauss = (r: () => number) => r() + r() + r() + r() - 2;

const starField = once(() => {
  const r = rng(5);
  const n = 3400;
  const a = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const z = r() * 2 - 1;
    const t = r() * Math.PI * 2;
    const q = Math.sqrt(1 - z * z);
    a.set([q * Math.cos(t), z, q * Math.sin(t), Math.pow(r(), 5) * 5 + 0.22], i * 4);
  }
  return a;
});

export function stars(P: Particles, gain = 1) {
  const s = starField();
  const e = P.v.eye;
  for (let i = 0; i < s.length; i += 4) P.add(e[0] + s[i] * 900, e[1] + s[i + 1] * 900, e[2] + s[i + 2] * 900, 0.82, 0.9, 1, s[i + 3] * gain);
}

export const sphere = once(() => {
  const n = 46000;
  const a = new Float32Array(n * 3);
  const ga = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n;
    const q = Math.sqrt(1 - y * y);
    a.set([q * Math.cos(ga * i), y, q * Math.sin(ga * i)], i * 3);
  }
  return a;
});
