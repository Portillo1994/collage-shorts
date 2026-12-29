import {Easing, random} from 'remotion';
import {W} from '../theme';
import type {CamEase, Scene} from '../types';
import {sceneSeconds} from './resolve';

/**
 * Curvas de cámara medidas cuadro por cuadro en una referencia del género (ajuste bezier, error ≤ 3 %).
 * La cámara nunca corta: viaja de un lugar a otro del mismo mundo.
 */
export const CAM_EASE: Record<CamEase, (x: number) => number> = {
  /** barrido: arranca y frena en seco, ~8 cuadros */
  whip: Easing.bezier(0.48, 0.12, 0.45, 1),
  /** barrido largo hacia arriba, frena suave, ~13 cuadros */
  lift: Easing.bezier(0.57, 0, 0.46, 0.93),
  /** clavado: entra rápido y tarda en asentarse, ~0.93 s */
  dive: Easing.bezier(0.41, 0.38, 0.29, 1),
  /** alejarse: arranca lento y suelta, ~0.6 s */
  pull: Easing.bezier(0.5, 0, 0.55, 0.88),
  /** acercamiento que acelera (tensión) */
  creep: (x) => x * x,
  /** abre ya en movimiento y se asienta (gancho) */
  settle: Easing.out(Easing.quad),
  linear: (x) => x,
};
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

interface Pose {
  x: number;
  y: number;
  scale: number;
  rotate: number;
}

/** Entre dos encuadres con zoom geométrico (se siente parejo) y sin que el punto de llegada se salga de cuadro. */
export function geoPose(a: Pose, b: Pose, e: number): Pose {
  const scale = a.scale * Math.pow(b.scale / a.scale, e);
  const k = Math.abs(Math.log(b.scale / a.scale)) > 0.05 ? (1 / a.scale - 1 / scale) / (1 / a.scale - 1 / b.scale) : e;
  return {x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, scale, rotate: a.rotate + (b.rotate - a.rotate) * e};
}

/* ------------------------------------------------------------------ golpes de cámara */

/** Sacudida (alterna de lado en cada cuadro y decae) + zoom de golpe que regresa. Suma los de los `impact`. */
export function kickAt(scene: Scene, frame: number, fps: number) {
  const kicks = [...(scene.kicks ?? [])];
  for (const l of scene.layers ?? []) {
    if (l.type === 'impact' && l.kick !== false) kicks.push({at: l.at ?? 0});
    if (l.type === 'bolt' && l.kick !== false && l.hitAt === undefined) kicks.push({at: (l.at ?? 0) + 0.1});
  }
  let x = 0;
  let y = 0;
  let scale = 1;
  for (const k of kicks) {
    const f = frame - Math.round(k.at * fps);
    const dur = (k.dur ?? 0.8) * fps;
    if (f < 0 || f > dur) continue;
    const d = Math.exp((-4 * f) / dur) * (1 - f / dur);
    const side = f % 2 ? -1 : 1;
    const amp = (k.shake ?? 22) * d;
    x += side * amp * (0.6 + 0.4 * random(`kx${k.at}${f}`));
    y += side * amp * (random(`ky${k.at}${f}`) * 2 - 1);
    scale *= 1 + ((k.zoom ?? 0.03) as number) * Math.min(1, (f + 1) / 2) * d;
  }
  return {x, y, scale};
}

/* ------------------------------------------------------------------ viaje entre escenas */

const DIRS: Record<string, [number, number, number, CamEase]> = {
  // [dx, dy del mundo en px, segundos, curva]; la cámara va hacia el lado del nombre
  right: [-1.34 * W, 0, 0.3, 'whip'],
  left: [1.34 * W, 0, 0.3, 'whip'],
  down: [0, -2300, 0.33, 'whip'],
  up: [0, 2700, 0.43, 'lift'],
};
/** cuánto se mueven las estrellas respecto al mundo */
const STAR_DEPTH = 0.4;

export interface Trip {
  kind: 'travel' | 'zoom-in' | 'zoom-out';
  p: number;
  e: number;
  prev: string;
  next: string;
  origin: string;
  prevOpacity: number;
  nextOpacity: number;
  /** desplazamiento en px de lo anterior y lo nuevo (solo travel) */
  dPrev: [number, number];
  dNext: [number, number];
}

function spec(scene: Scene) {
  const tr = scene.transition ?? '';
  if (tr.startsWith('travel-')) return {kind: 'travel' as const, dir: DIRS[tr.slice(7)]};
  if (tr === 'zoom-in' || tr === 'zoom-out') return {kind: tr, dir: null};
  return null;
}

/** Estado del viaje en el segundo t de la escena nueva; null si ya llegó. */
export function tripAt(scene: Scene, t: number): Trip | null {
  const s = spec(scene);
  if (!s) return null;
  if (s.kind === 'travel' && s.dir) {
    const [dx, dy, d, ease] = s.dir;
    const p = clamp01(t / (scene.travelDur ?? d));
    if (p >= 1) return null;
    const e = CAM_EASE[ease](p);
    const dPrev: [number, number] = [dx * e, dy * e];
    const dNext: [number, number] = [dx * (e - 1), dy * (e - 1)];
    return {
      kind: 'travel', p, e, dPrev, dNext, origin: '50% 50%', prevOpacity: 1, nextOpacity: 1,
      prev: `translate(${dPrev[0]}px, ${dPrev[1]}px)`,
      next: `translate(${dNext[0]}px, ${dNext[1]}px)`,
    };
  }
  const into = s.kind === 'zoom-in';
  const p = clamp01(t / (scene.travelDur ?? (into ? 0.93 : 0.75)));
  if (p >= 1) return null;
  const e = CAM_EASE[into ? 'dive' : 'pull'](p);
  const k = scene.zoomFactor ?? 10;
  const [ox, oy] = scene.zoomAt ?? [540, 960];
  // el punto zoomAt viaja al centro (o sale de él) mientras cambia la escala: un mundo dentro del otro
  const small = into ? Math.pow(k, e - 1) : Math.pow(k, -e); // tamaño del mundo de adentro
  const big = small * k; // tamaño del mundo de afuera
  const q = (big - 1) / (k - 1);
  const mx = (540 - ox) * q;
  const my = (960 - oy) * q;
  const outer = `translate(${mx}px, ${my}px) translate(${ox}px, ${oy}px) scale(${big}) translate(${-ox}px, ${-oy}px)`;
  const inner = `translate(${mx}px, ${my}px) translate(${ox}px, ${oy}px) scale(${small}) translate(-540px, -960px)`;
  const ramp = (a: number, b: number) => clamp01((e - a) / (b - a));
  return {
    kind: s.kind as Trip['kind'], p, e, dPrev: [0, 0], dNext: [0, 0], origin: '0 0',
    prev: into ? outer : inner,
    next: into ? inner : outer,
    // el de adentro va encima: aparece al entrar, se disuelve al salir
    prevOpacity: into ? 1 - ramp(0.55, 0.85) : 1 - ramp(0.55, 0.9),
    nextOpacity: into ? ramp(0.12, 0.45) : clamp01(p / 0.22),
  };
}

/** Segundo de inicio y desplazamiento acumulado de las estrellas en cada escena: el cielo nunca salta. */
export interface World {
  t0: number;
  ox: number;
  oy: number;
}
export function worlds(scenes: Scene[]): World[] {
  let t0 = 0;
  let ox = 0;
  let oy = 0;
  return scenes.map((s, i) => {
    const d = i > 0 ? spec(s)?.dir : null;
    if (d) {
      ox += d[0] * STAR_DEPTH;
      oy += d[1] * STAR_DEPTH;
    }
    const w = {t0, ox, oy};
    t0 += sceneSeconds(s);
    return w;
  });
}
export const starOffset = (w: World, trip: Trip | null): [number, number] => [w.ox + (trip?.dNext[0] ?? 0) * STAR_DEPTH, w.oy + (trip?.dNext[1] ?? 0) * STAR_DEPTH];
