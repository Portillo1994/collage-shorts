import {Easing, interpolate} from 'remotion';
import type {VideoVuelo, VueloObjeto, VueloParada} from '../types';

/** Distancia focal del mundo: a z = 0 y zoom 1 las piezas salen a su tamaño real. */
export const FOCAL = 1400;

export interface Pose {
  x: number;
  y: number;
  zoom: number;
  roll: number;
}

const viaje = Easing.bezier(0.62, 0.02, 0.16, 1);

const enParada = (s: VueloParada, t: number): Pose => {
  const d = t - s.in;
  return {
    x: s.x + (s.drift?.x ?? 0) * d,
    y: s.y + (s.drift?.y ?? 0) * d,
    zoom: (s.zoom ?? 1) + (s.drift?.zoom ?? 0) * d,
    roll: (s.roll ?? 0) + (s.drift?.roll ?? 0) * d,
  };
};
const mix = (a: Pose, b: Pose, p: number): Pose => ({
  x: a.x + (b.x - a.x) * p,
  y: a.y + (b.y - a.y) * p,
  zoom: a.zoom + (b.zoom - a.zoom) * p,
  roll: a.roll + (b.roll - a.roll) * p,
});

/** Pose de la cámara en el segundo t. La deriva sigue corriendo durante el viaje, así no hay tirones. */
export function pose(v: VideoVuelo, t: number): Pose {
  let i = 0;
  while (i < v.stops.length - 1 && t >= v.stops[i + 1].in) i++;
  const a = v.stops[i];
  const b = v.stops[i + 1];
  let p = enParada(a, t);
  if (b && t > a.out) p = mix(p, enParada(b, t), viaje((t - a.out) / (b.in - a.out)));
  if (v.intro) {
    const k = 1 - Easing.out(Easing.cubic)(Math.min(1, Math.max(0, t / v.intro.dur)));
    p = {...p, roll: p.roll + v.intro.roll * k, zoom: p.zoom + v.intro.zoom * k};
  }
  for (const g of v.punches ?? []) {
    const d = t - g.at;
    if (d >= 0) p = {...p, zoom: p.zoom * (1 + g.amount * interpolate(d, [0, 0.07, 0.6], [0, 1, 0], {extrapolateRight: 'clamp'}))};
  }
  return p;
}

/** Posición en pantalla (sin el giro de cámara) y escala de una pieza. */
export function proyectar(o: Pick<VueloObjeto, 'z'>, x: number, y: number, c: Pose) {
  const s = (FOCAL / (FOCAL + (o.z ?? 0))) * c.zoom;
  return {x: (x - c.x) * s, y: (y - c.y) * s, s};
}
