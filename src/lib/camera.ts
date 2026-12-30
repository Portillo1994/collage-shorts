import {createContext, useContext} from 'react';
import {isNochePerson, type CameraEase, type CameraMove, type Layer, type Scene, type Shot} from '../types';
import {CAM_EASE, geoPose} from './moves';

/**
 * Cámara del motor.
 * - Encuadre clásico: `from`/`to` o `keys` (todo el lienzo se mueve parejo).
 * - `moves`: movimientos con nombre que se suman, así que pueden encimarse.
 * - Profundidad: una capa con `depth` se comporta como un plano real (0 = sujeto, + = lejos, − = cerca de la lente).
 *   Con la cámara quieta todo se ve exactamente donde lo pusiste; la perspectiva aparece solo al moverla.
 */
export interface Cam {
  x: number;
  y: number;
  scale: number;
  rotate: number;
  /** la escena usa planos con profundidad (apaga el desenfoque automático clásico) */
  depth?: boolean;
  /** la escena usa planos con nombre: el sujeto siempre va nítido */
  sharp?: boolean;
}
export const CameraContext = createContext<Cam>({x: 0, y: 0, scale: 1, rotate: 0});
export const useCamera = () => useContext(CameraContext);
/** Cuánto se ha recorrido el cielo hacia un lado (las estrellas dan la vuelta). */
export const SkyShift = createContext(0);

/** Distancia de la cámara al sujeto en reposo (px). */
const F = 1000;
/** Lo más cerca que puede quedar un plano antes de desaparecer. */
const NEAR = 130;
/** El fondo de la escena (cielo, papel) está muy lejos. */
export const BG_DEPTH = 6000;

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const EASE: Record<CameraEase, (t: number) => number> = {
  linear: (t) => t,
  soft: (t) => (1 - Math.cos(Math.PI * t)) / 2,
  smooth: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2),
  in: (t) => t ** 3,
  out: (t) => 1 - (1 - t) ** 3,
  snap: (t) => (t >= 1 ? 1 : 1 - 2 ** (-10 * t)),
  settle: (t) => 1 + 2.1 * (t - 1) ** 3 + 1.1 * (t - 1) ** 2,
};

/* ------------------------------------------------------------------ posición de las capas */

/** Valor de una lista de claves {t, v} en el segundo t. */
export function keyed(ks: Array<{t: number; v: number}> | undefined, t: number, rest = 1) {
  if (!ks?.length) return rest;
  if (t <= ks[0].t) return ks[0].v;
  for (let i = 1; i < ks.length; i++) {
    const a = ks[i - 1];
    const b = ks[i];
    if (t <= b.t) return a.v + (b.v - a.v) * EASE.soft(clamp01((t - a.t) / Math.max(0.001, b.t - a.t)));
  }
  return ks[ks.length - 1].v;
}

/** Punto del salto de `stars` (k = 0–1). */
export function jumpPoint(l: {x: number; y: number; to?: [number, number]; arc?: number}, k: number): [number, number] {
  const [tx, ty] = l.to ?? [l.x, l.y];
  const cx = (l.x + tx) / 2 + (l.arc ?? -160);
  const cy = Math.min(l.y, ty) - 60;
  return [(1 - k) ** 2 * l.x + 2 * k * (1 - k) * cx + k * k * tx, (1 - k) ** 2 * l.y + 2 * k * (1 - k) * cy + k * k * ty];
}

/** Dónde está una capa en el segundo t (sigue su `path` o su salto). */
export function layerXY(l: Layer, t: number): [number, number] {
  if (l.type === 'stars' && l.jumpAt !== undefined) return jumpPoint(l, clamp01((t - l.jumpAt) / (l.jumpDur ?? 1)) ** 2);
  const p = l.path;
  if (!p?.length) return [l.x, l.y];
  if (t <= p[0].t) return [p[0].x ?? l.x, p[0].y ?? l.y];
  let a = {t: p[0].t, x: p[0].x ?? l.x, y: p[0].y ?? l.y};
  for (const k of p.slice(1)) {
    const b = {t: k.t, x: k.x ?? a.x, y: k.y ?? a.y};
    if (t <= b.t) {
      const e = EASE[k.ease ?? 'soft'](clamp01((t - a.t) / Math.max(0.001, b.t - a.t)));
      return [a.x + (b.x - a.x) * e, a.y + (b.y - a.y) * e];
    }
    a = b;
  }
  return [a.x, a.y];
}

/** A dónde apunta la cámara para ver una capa: su centro, o la cara si es un personaje. */
export function aim(l: Layer, t: number): [number, number] {
  const [x, y] = layerXY(l, t);
  if (isNochePerson(l)) return [x, y - (l.kid ? 500 : 720) * (l.scale ?? 0.76)];
  return l.type === 'person' ? [x, y - l.h * 0.3] : [x, y];
}

/* ------------------------------------------------------------------ encuadre clásico */

function classicAt(scene: Scene, t: number, dur: number): Cam {
  const base = {x: 0, y: 0, scale: 1, rotate: 0};
  const keys = scene.camera?.keys;
  if (keys?.length) {
    const ks = keys
      .map((k) => ({...base, ...k, ...(k.focus ? {x: 540 - k.focus[0], y: 960 - k.focus[1]} : {})}))
      .sort((a, b) => a.t - b.t);
    if (t <= ks[0].t) return ks[0];
    for (let i = 0; i < ks.length - 1; i++) {
      const a = ks[i];
      const b = ks[i + 1];
      if (t > b.t) continue;
      const h = Math.max(0.001, b.t - a.t);
      const u = (t - a.t) / h;
      if (b.ease) return geoPose(a, b, CAM_EASE[b.ease](u));
      if (!scene.camera?.smooth) {
        const e = EASE.smooth(u);
        return {x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e, scale: a.scale + (b.scale - a.scale) * e, rotate: a.rotate + (b.rotate - a.rotate) * e};
      }
      // curva que pasa por todos los puntos sin frenar ni pasarse (Hermite monótona)
      const slope = (c: 'x' | 'y' | 'scale' | 'rotate', j: number) => {
        if (j <= 0 || j >= ks.length - 1) return 0;
        const d0 = (ks[j][c] - ks[j - 1][c]) / Math.max(0.001, ks[j].t - ks[j - 1].t);
        const d1 = (ks[j + 1][c] - ks[j][c]) / Math.max(0.001, ks[j + 1].t - ks[j].t);
        return d0 * d1 <= 0 ? 0 : (2 * d0 * d1) / (d0 + d1);
      };
      const at = (c: 'x' | 'y' | 'scale' | 'rotate') =>
        (2 * u ** 3 - 3 * u ** 2 + 1) * a[c] + (u ** 3 - 2 * u ** 2 + u) * h * slope(c, i) + (3 * u ** 2 - 2 * u ** 3) * b[c] + (u ** 3 - u ** 2) * h * slope(c, i + 1);
      return {x: at('x'), y: at('y'), scale: at('scale'), rotate: at('rotate')};
    }
    return ks[ks.length - 1];
  }
  const from = {...base, ...scene.camera?.from};
  const to = {...from, ...scene.camera?.to};
  const p = Math.sin((clamp01(t / dur) * Math.PI) / 2) ** 2;
  return {
    x: from.x + (to.x - from.x) * p,
    y: from.y + (to.y - from.y) * p,
    scale: from.scale + (to.scale - from.scale) * p,
    rotate: from.rotate + (to.rotate - from.rotate) * p,
  };
}

/* ------------------------------------------------------------------ movimientos con nombre */

/** Estado físico de la cámara. */
interface Rig {
  /** punto del lienzo (plano del sujeto) frente a la cámara: moverlo da paralaje */
  cx: number;
  cy: number;
  /** giro sobre su eje, en px del plano del sujeto: mueve todo parejo */
  tx: number;
  ty: number;
  /** avance hacia el sujeto */
  cz: number;
  /** lente (logaritmo del aumento) */
  zoom: number;
  rot: number;
  /** plano enfocado */
  focus: number;
}
export interface CamState extends Cam {
  rig: Rig;
  shake: {x: number; y: number; r: number};
  aperture: number;
}

/* ------------------------------------------------------------------ planos con nombre */

/** Parte de la altura del personaje que se ve, y cuánto del cuadro ocupa esa parte. */
const FRAME: Record<Shot['shot'], [number, number]> = {wide: [1, 0.46], medium: [0.58, 0.56], close: [0.4, 0.62], detail: [0.24, 0.6]};
/** Altura de pantalla donde queda la cara: libra el subtítulo de arriba. */
const FACE_Y = 830;

function shotPose(s: Shot, scene: Scene, dur: number, end: number): Cam {
  const l = typeof s.to === 'string' ? (scene.layers ?? []).find((x) => x.id === s.to) : undefined;
  if (typeof s.to === 'string' && !l) throw new Error(`Plano «${s.shot}» en la escena «${scene.id}»: no hay ninguna capa con id "${s.to}".`);
  const [x, y] = l ? aim(l, Math.min(s.at + (s.dur ?? 0), dur)) : Array.isArray(s.to) ? s.to : [540, 960];
  const tall = l?.type === 'person' ? (isNochePerson(l) ? (l.kid ? 678 : 900) * (l.scale ?? 0.76) : l.h) : 0;
  const [part, fill] = FRAME[s.shot];
  const scale = s.amount ?? (tall ? Math.min(3.2, Math.max(1, (1920 * fill) / (tall * part))) : {wide: 1, medium: 1.35, close: 1.8, detail: 2.6}[s.shot]);
  // en el plano abierto manda el cuerpo entero; en los demás, la cara
  const wantY = !tall ? 1000 : s.shot === 'wide' ? 760 : FACE_Y;
  return {x: 540 - x + (s.side ?? 0) / scale, y: 960 - y + (wantY - 960) / scale, scale: scale * end, rotate: s.tilt ?? 0};
}

/** Encuadre de los planos en el segundo t; cada uno se acerca despacio (4 % en 3 s) para no quedarse quieto. */
function shotsAt(scene: Scene, t: number, dur: number): Cam | null {
  const shots = [...(scene.camera?.shots ?? [])].sort((a, b) => a.at - b.at);
  if (!shots.length) return null;
  const i = Math.max(0, shots.filter((s) => s.at <= t + 1e-6).length - 1);
  const creep = (s: Shot, now: number) => 1 + 0.0133 * Math.max(0, now - s.at);
  const cur = shotPose(shots[i], scene, dur, creep(shots[i], t));
  const d = shots[i].dur ?? 0;
  if (!i || !d || t >= shots[i].at + d) return cur;
  const old = shotPose(shots[i - 1], scene, dur, creep(shots[i - 1], t));
  return geoPose(old, cur, EASE.smooth(clamp01((t - shots[i].at) / d)));
}
/** ¿Hubo corte seco entre estos dos segundos? (para no borronear el cambio de plano) */
export const cutBetween = (scene: Scene, a: number, b: number) => !!scene.camera?.shots?.some((s, i) => i > 0 && !s.dur && s.at > a && s.at <= b + 1e-6);

const DUR: Record<CameraMove['move'], number> = {
  'push-in': 1.6, 'pull-out': 1.6, 'zoom-in': 1.2, 'zoom-out': 1.2, 'crash-zoom': 0.28, pan: 1.2, whip: 0.3, truck: 1.6, crane: 1.8,
  orbit: 2.4, 'dolly-zoom': 1.8, roll: 1.2, follow: 2, focus: 0.6, shake: 0.5,
};
const DEFAULT_EASE: Partial<Record<CameraMove['move'], CameraEase>> = {'crash-zoom': 'settle', whip: 'smooth', orbit: 'soft', truck: 'soft', crane: 'soft', focus: 'soft'};

export function cameraAt(scene: Scene, t: number, dur: number): CamState {
  const layers = scene.layers ?? [];
  const find = (id: string, move: string) => {
    const l = layers.find((x) => x.id === id);
    if (!l) throw new Error(`Cámara «${move}» en la escena «${scene.id}»: no hay ninguna capa con id "${id}".`);
    return l;
  };
  const c = shotsAt(scene, t, dur) ?? classicAt(scene, t, dur);
  const moves = [...(scene.camera?.moves ?? [])].sort((a, b) => (a.at ?? 0) - (b.at ?? 0));
  const start = scene.camera?.shots?.length ? undefined : scene.camera?.start;
  const s0 = start?.focus ? (typeof start.focus === 'string' ? aim(find(start.focus, 'start'), 0) : start.focus) : undefined;
  const rig: Rig = {
    cx: s0 ? s0[0] : 540 - c.x,
    cy: s0 ? s0[1] : 960 - c.y,
    tx: 0,
    ty: 0,
    cz: 0,
    zoom: Math.log(start?.scale ?? c.scale),
    rot: start?.rotate ?? c.rotate,
    focus: 0,
  };
  // `end` = dónde quedaría la cámara si los movimientos anteriores ya terminaron (para calcular destinos)
  const end = {...rig};
  const shake = {x: 0, y: 0, r: 0};
  let racks = false;

  for (const m of moves) {
    const at = m.at ?? 0;
    const d = Math.max(0.001, m.dur ?? DUR[m.move] ?? 0);
    if (!(m.move in DUR)) throw new Error(`Cámara en «${scene.id}»: no existe el movimiento "${m.move}". Opciones: ${Object.keys(DUR).join(', ')}.`);
    const p = EASE[m.ease ?? DEFAULT_EASE[m.move] ?? 'smooth'](clamp01((t - at) / d));
    const add = (k: keyof Rig, delta: number) => {
      rig[k] += delta * p;
      end[k] += delta;
    };
    const target = m.to === undefined ? undefined : typeof m.to === 'string' ? aim(find(m.to, m.move), at + d) : m.to;
    /** lleva el centro a `to` (o lo desplaza `by`), caminando (c) o girando (t) */
    const go = (how: 'walk' | 'turn', dx = 0, dy = 0) => {
      const [x, y] = target ? [target[0] - end.cx - end.tx, target[1] - end.cy - end.ty] : (m.by ?? [dx, dy]);
      add(how === 'walk' ? 'cx' : 'tx', x);
      add(how === 'walk' ? 'cy' : 'ty', y);
    };
    const n = m.amount;
    switch (m.move) {
      case 'push-in':
      case 'pull-out': {
        const k = n ?? 1.25;
        add('cz', (F - end.cz) * (1 - (m.move === 'push-in' ? 1 / k : k)));
        go('walk');
        break;
      }
      case 'zoom-in':
      case 'zoom-out':
      case 'crash-zoom':
        add('zoom', Math.log(n ?? (m.move === 'crash-zoom' ? 1.6 : 1.25)) * (m.move === 'zoom-out' ? -1 : 1));
        go('turn');
        break;
      case 'pan':
      case 'whip':
        go('turn');
        break;
      case 'truck':
        go('walk', n ?? 260, 0);
        break;
      case 'crane':
        go('walk', 0, -(n ?? 260));
        break;
      case 'orbit': {
        // camina de lado mientras gira para no perder al sujeto
        add('cx', n ?? 300);
        add('tx', -(n ?? 300));
        break;
      }
      case 'dolly-zoom': {
        const room = F - end.cz;
        const delta = room * (1 - 1 / (n ?? 1.7));
        rig.cz += delta * p;
        rig.zoom += Math.log((room - delta * p) / room);
        end.cz += delta;
        end.zoom += Math.log((room - delta) / room);
        break;
      }
      case 'roll':
        add('rot', n ?? 4);
        break;
      case 'follow': {
        if (typeof m.to !== 'string') throw new Error(`Cámara «follow» en «${scene.id}»: pon en "to" el id de la capa que sigue.`);
        const l = find(m.to, m.move);
        const [ox, oy] = m.by ?? [0, 0];
        // promedio de lo que acaba de hacer: la cámara reacciona un poco tarde, como un operador
        const pos = (when: number) => {
          let x = 0;
          let y = 0;
          for (let i = 0; i < 6; i++) {
            const [a, b] = aim(l, when - i * 0.04);
            x += a / 6;
            y += b / 6;
          }
          return [x + ox, y + oy];
        };
        const w = EASE.soft(clamp01((t - at) / Math.min(0.5, d)));
        const now = pos(Math.min(t, at + d));
        const last = pos(at + d);
        rig.cx += (now[0] - end.cx - end.tx) * w;
        if (m.axis !== 'x') rig.cy += (now[1] - end.cy - end.ty) * w;
        end.cx = last[0] - end.tx;
        if (m.axis !== 'x') end.cy = last[1] - end.ty;
        break;
      }
      case 'focus': {
        const z = typeof m.to === 'string' ? (find(m.to, m.move).depth ?? 0) : (n ?? 0);
        add('focus', z - end.focus);
        racks = true;
        break;
      }
      case 'shake': {
        const u = (t - at) / d;
        if (u < 0 || u >= 1) break;
        const k = (n ?? 1) * (1 - u) ** 2;
        const f = t - at;
        shake.x += k * 24 * Math.sin(f * 71 + 1);
        shake.y += k * 30 * Math.cos(f * 83);
        shake.r += k * 0.7 * Math.sin(f * 59 + 2);
        break;
      }
    }
  }
  rig.cz = Math.min(rig.cz, F * 0.9);
  const depth = layers.some((l) => l.depth !== undefined);
  return {
    x: 540 - rig.cx - rig.tx,
    y: 960 - rig.cy - rig.ty,
    scale: (Math.exp(rig.zoom) * F) / (F - rig.cz),
    rotate: rig.rot,
    depth,
    sharp: !!scene.camera?.shots?.length,
    rig,
    shake,
    aperture: scene.camera?.aperture ?? (racks ? 1 : 0),
  };
}

/** Transform de un plano a profundidad z, relativo al plano del sujeto (que ya mueve el contenedor de la cámara). */
export function planeAt(cam: CamState, z: number) {
  const {cx, cy, cz, focus} = cam.rig;
  const dist = F + z - cz;
  const d = Math.max(NEAR, dist);
  const k0 = F / (F - cz);
  const scale = (F + z) / d / k0;
  const q = 1 - F / d / k0;
  const coc = (cam.aperture * 16 * Math.abs(z - focus)) / d;
  return {
    x: (cx - 540) * q,
    y: (cy - 960) * q,
    scale,
    /** un plano que la cámara atraviesa se desvanece */
    opacity: clamp01((dist - NEAR) / 170),
    blur: Math.min(24, coc) / (scale * cam.scale),
  };
}

/** Transform del fondo: muy lejos y siempre cubriendo el cuadro, aunque la cámara gire o se aleje. */
export function backdropAt(cam: CamState, over: number, wraps = false) {
  const p = planeAt(cam, cam.depth ? BG_DEPTH : 0);
  const r = (cam.rotate * Math.PI) / 180;
  const ox = (p.x + cam.x) * cam.scale;
  const oy = (p.y + cam.y) * cam.scale;
  const X0 = ox * Math.cos(r) - oy * Math.sin(r);
  const X = wraps ? 0 : X0;
  const Y = ox * Math.sin(r) + oy * Math.cos(r);
  let s = p.scale * cam.scale;
  for (const [vx, vy] of [[-575, -995], [575, -995], [-575, 995], [575, 995]]) {
    const dx = vx - X;
    const dy = vy - Y;
    s = Math.max(s, Math.abs(dx * Math.cos(r) + dy * Math.sin(r)) / (540 * over), Math.abs(-dx * Math.sin(r) + dy * Math.cos(r)) / (960 * over));
  }
  return {transform: `translate(${X}px, ${Y}px) rotate(${cam.rotate}deg) scale(${s})`, shift: (X0 - X) / s, blur: Math.min(24, p.blur * p.scale * cam.scale) / s};
}
