import type {NochePersonLayer as PersonLayer} from '../types';
import {layerXY} from './camera';
import {FACES, HANDS, KID, mouthAt, skeleton, type Bones, type FaceName, type FaceNum, type Hand, type HandName, type Pt} from './flex';
import {ARMS, type Arm, type Flex, type Pose} from './reparto';

/**
 * Actuación del muñeco flexible. Cada parte del cuerpo es un resorte con su propio retraso: primero los ojos, luego cabeza, cadera,
 * pecho, brazo, antebrazo y dedos; la ropa y el pelo llegan al final. Antes de cada pose toma impulso al lado contrario.
 */

/** Postura del cuerpo. Los signos van hacia donde mira (`side`, o la mirada). */
interface Stance {
  px: number;
  a0: number;
  a1: number;
  crouch: number;
  stretch: number;
  head: number;
  shrug: number;
}
const B = (o: Partial<Stance>): Stance => ({px: 0, a0: 0, a1: 0, crouch: 5, stretch: 1, head: 0, shrug: 0, ...o});
export type Body = 'stand' | 'lean' | 'recoil' | 'proud' | 'slump' | 'crouch' | 'tiptoe' | 'laugh' | 'shrink' | 'hip';
const BODY: Record<Body, Stance> = {
  stand: B({}),
  lean: B({px: 20, a0: 7, a1: 24, crouch: 16, head: 5}),
  recoil: B({px: -20, a0: -8, a1: -22, crouch: 14, stretch: 1.03, head: 6, shrug: 14}),
  proud: B({px: -4, a0: -3, a1: -11, crouch: 0, stretch: 1.06, head: -5}),
  slump: B({px: -4, a0: 3, a1: 17, crouch: 16, stretch: 0.95, head: 13, shrug: -10}),
  crouch: B({px: 8, a0: 12, a1: 26, crouch: 92, head: -8}),
  tiptoe: B({px: 5, a0: 2, a1: 4, crouch: -20, stretch: 1.07, head: -9, shrug: 5}),
  laugh: B({px: -12, a0: -7, a1: -22, crouch: 22, head: -13, shrug: 8}),
  shrink: B({px: -4, a0: 0, a1: 5, crouch: 42, stretch: 0.9, head: 4, shrug: 24}),
  hip: B({px: 26, a0: -7, a1: 5, crouch: 10, head: -4}),
};

/** Mano que acompaña a cada brazo si no se pide otra. */
const HAND_OF: Record<Arm, HandName> = {down: 'relax', up: 'spread', hip: 'fist', hold: 'grab', point: 'point', pointHigh: 'point', reach: 'open', open: 'open', chin: 'cup', chest: 'cup', mouth: 'cup', cheek: 'cup', belly: 'cup', wide: 'spread'};
const FRONT = /^(chin|chest|mouth|cheek|belly)$/;
const MOUTH_FACE: Record<string, FaceName> = {smile: 'happy', calm: 'calm', o: 'surprised', worry: 'worried'};

interface Spring {
  /** retraso (s), rapidez, amortiguación y tamaño del impulso previo */
  d: number;
  w: number;
  z: number;
  a?: number;
}
const GAZE: Spring = {d: -0.08, w: 30, z: 1};
const FACE: Spring = {d: -0.03, w: 19, z: 0.8};
const HEAD: Spring = {d: 0, w: 12.5, z: 0.6, a: 0.12};
const HIPS: Spring = {d: 0, w: 11, z: 0.66, a: 0.16};
const CHEST: Spring = {d: 0.045, w: 10.5, z: 0.56, a: 0.16};
const UPPER: Spring = {d: 0.05, w: 12.5, z: 0.6, a: 0.13};
const FORE: Spring = {d: 0.095, w: 12.5, z: 0.52, a: 0.05};
const FINGERS: Spring = {d: 0.1, w: 15, z: 0.62};
const TURN: Spring = {d: 0, w: 13, z: 0.8};
const TURN_BODY: Spring = {d: 0.08, w: 10, z: 0.8};
/** ropa y pelo: tarde y con vaivén */
const CLOTH: Spring = {d: 0.12, w: 8.5, z: 0.26};
const WIND = 0.17;

const sm = (k: number) => k * k * (3 - 2 * k);
/** De 0 a 1: impulso hacia atrás, salida, pasarse un poco y asentarse. */
function step(tau: number, s: Spring, speed: number) {
  const x = (tau - s.d) * speed;
  const a = s.a ?? 0;
  if (x < 0) return x > -WIND ? -a * sm(1 + x / WIND) : 0;
  const w = s.w;
  const e = Math.exp(-s.z * w * x);
  const r = s.z >= 1 ? 1 - e * (1 + w * x) : (() => {
    const wd = w * Math.sqrt(1 - s.z * s.z);
    return 1 - e * (Math.cos(wd * x) + ((s.z * w) / wd) * Math.sin(wd * x));
  })();
  return -a + (1 + a) * r;
}

type Key = NonNullable<PersonLayer['poses']>[number];
type Full = Key & {armL: Arm; armR: Arm; look: [number, number]; face: FaceName; body: Body; tilt: number; dir: number};

const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7);
const rad = Math.PI / 180;

export function flexMotion(l: PersonLayer, t: number, seed: string) {
  const sd = (hash(seed) % 40) + 1;
  const mir = l.flip ? -1 : 1;
  const s = l.scale ?? 0.76;
  const kid = !!l.kid;
  const [kx, ky] = kid ? KID : [1, 1];
  /** los brazos se dibujan a esta escala (un niño los tiene más chicos, no aplastados) */
  const ks = kid ? 0.8 : 1;
  const BONE = (kid ? 0.68 : 1) * 125;

  // cada pose hereda lo que no define de la anterior
  const sideDir = (side: Key['side'], look: readonly [number, number], old: number) => (side === 'left' ? -1 : side === 'right' ? 1 : Math.abs(look[0]) > 0.25 ? Math.sign(look[0]) * mir : old);
  let cur: Full = {t: 0, armL: 'down', armR: 'down', look: [0, 0], face: 'calm', body: 'stand', tilt: 0, side: l.side, back: l.back, dir: 1};
  const K: Full[] = [];
  for (const k of l.poses ?? []) {
    const n = {...cur, ...Object.fromEntries(Object.entries(k).filter(([, x]) => x !== undefined)), hop: k.hop, press: k.press, speed: k.speed} as Full;
    // un brazo nuevo suelta la mano y el punto que tocaba el anterior
    if (k.armL && !k.handL) n.handL = undefined;
    if (k.armR && !k.handR) n.handR = undefined;
    if ((k.armL || k.armR) && k.touch === undefined && !/reach/.test((k.armL ?? n.armL) + (k.armR ?? n.armR))) n.touch = undefined;
    if (!k.face && k.mouth) n.face = MOUTH_FACE[k.mouth];
    n.dir = sideDir(n.side, n.look, cur.dir);
    cur = n;
    if (k.t <= 0) K.length = 0;
    K.push(n);
  }
  if (!K.length || K[0].t > 0) K.unshift({t: 0, armL: 'down', armR: 'down', look: [0, 0], face: 'calm', body: 'stand', tilt: 0, side: l.side, back: l.back, dir: sideDir(l.side, [0, 0], 1)});
  /** valor de una parte del cuerpo: suma de las respuestas a cada pose */
  const chan = (f: (k: Full) => number, sp: Spring, at = t, pace?: (i: number) => number) => {
    let v = f(K[0]);
    for (let i = 1; i < K.length; i++) {
      if (at < K[i].t - 0.5) break;
      v += (f(K[i]) - f(K[i - 1])) * step(at - K[i].t, sp, (K[i].speed ?? 1) * (pace?.(i) ?? 1));
    }
    return v;
  };
  const now = K.reduce((a, k) => (k.t <= t ? k : a), K[0]);

  // ---- caminar: los pies se quedan clavados en el suelo mientras el cuerpo avanza
  const [ox, oy] = layerXY(l, t);
  const vx = (at: number) => (l.path ? (layerXY(l, at + 0.05)[0] - layerXY(l, at - 0.05)[0]) * 10 : 0);
  const v = vx(t);
  const go = Math.min(1, Math.abs(v) / (170 * s));
  const stride = (kid ? 250 : 350) * s;
  const x0 = l.path ? layerXY(l, 0)[0] : 0;
  const phase = ((((l.path ? Math.abs(ox - x0) : 0) / stride) % 1) + 1) % 1;
  const wdir = (Math.sign(v) || 1) * mir;
  const walkFoot = (ph: number): [number, number, number] => {
    const p = ph % 1;
    const A = stride / s / 4;
    if (p < 0.5) return [wdir * (A - p * 4 * A) * go, 0, wdir * (p < 0.08 ? -14 * (1 - p / 0.08) : p > 0.4 ? 24 * ((p - 0.4) / 0.1) : 0) * go];
    const q = (p - 0.5) * 2;
    return [wdir * (-A + 2 * A * sm(q)) * go, -Math.sin(Math.PI * q) * (kid ? 34 : 46) * go, wdir * (24 * (1 - q) * (1 - q) - 14 * q * q) * go];
  };

  // ---- giro de cabeza y cuerpo
  const facing = (k: Full) => (k.back || k.side === 'front' ? 0 : k.side === 'left' ? -1 : k.side === 'right' ? 1 : 0);
  const walkTurn = Math.abs(v) > 60 && now.side !== 'front' && !now.back ? Math.sign(v) : 0;
  const lim = (n: number) => Math.max(-1, Math.min(1, n));
  const turn = lim(chan(facing, TURN) * (1 - go * Math.abs(walkTurn)) + walkTurn * go) * mir;
  const turnBody = lim(chan(facing, TURN_BODY) * (1 - go * Math.abs(walkTurn)) + walkTurn * go) * mir;
  // a media vuelta la cabeza baja, como en la animación clásica
  const turning = Math.abs(chan(facing, TURN) - chan(facing, TURN, t - 0.07));

  // ---- salto, risa y palmada
  let hop = 0;
  let crouchX = 0;
  let stretchX = 0;
  for (const k of K) {
    if (!k.hop) continue;
    const high = (typeof k.hop === 'number' ? k.hop : 70) * ky;
    const air = 0.2 + 0.16 * Math.sqrt(high / 70);
    const x = t - k.t;
    if (x > -0.2 && x < 0) crouchX += 62 * sm(1 + x / 0.2) * (x > -0.05 ? -x / 0.05 : 1);
    if (x >= 0 && x < air) {
      hop += 4 * high * (x / air) * (1 - x / air);
      stretchX += 0.07 * Math.sin((Math.PI * x) / air);
      crouchX -= 10 * Math.sin((Math.PI * x) / air);
    }
    if (x >= air) {
      const q = x - air;
      const b = Math.exp(-q * 9) * Math.sin(Math.min(q * 17, 9.4));
      crouchX += 58 * b;
      stretchX -= 0.07 * b;
    }
  }
  let press = 0;
  for (const k of K) if (k.press && t > k.t) press += (typeof k.press === 'number' ? k.press : 1) * Math.exp(-(t - k.t) * 7) * Math.sin(Math.min(Math.PI * 1.9, (t - k.t) * 13));
  const laugh = chan((k) => (k.face === 'laugh' ? 1 : 0), FACE);
  const ha = Math.sin(t * 2 * Math.PI * 4.1) * laugh;

  // ---- boca
  const said = mouthAt(l.say, t);
  const loud = [0, 1, 2, 3, 4, 5].reduce((a, i) => a + (mouthAt(l.say, t - i * 0.03)?.open ?? 0), 0) / 6;
  const talking = !said && l.talk?.some(([a, b]) => t >= a && t <= b) ? 0.28 + 0.26 * Math.sin(t * 23 + sd) * Math.cos(t * 8.3 + sd) : 0;

  // ---- cadera, columna y cabeza, con vida propia: nunca se congela
  const st = (f: (b: Stance) => number, sp: Spring, at = t) => chan((k) => f(BODY[k.body]), sp, at);
  const sg = (f: (b: Stance) => number, sp: Spring, at = t) => chan((k) => f(BODY[k.body]) * k.dir * mir, sp, at);
  const n1 = (w: number, p: number, at = t) => Math.sin(at * w + sd * p) * 0.65 + Math.sin(at * w * 1.73 + sd * p * 2.1) * 0.35;
  const sway = (at: number) => n1(0.9, 1, at) * 5;
  const px = sg((b) => b.px, HIPS) + sway(t) + wdir * go * 9;
  const bob = go * Math.cos(phase * 4 * Math.PI) * 9;
  const a0 = sg((b) => b.a0, HIPS) + n1(0.9, 1) * -0.8 + wdir * go * 3;
  const a1 = sg((b) => b.a1, CHEST) + n1(1.05, 1.7) * 1.7 + wdir * go * 8 + loud * 5 * now.dir * mir + chan((k) => k.look[0], CHEST) * 3;
  const breathe = Math.sin(t * 2.2 + sd);
  const armUp = (which: 'armL' | 'armR') => chan((k) => (/^(up|pointHigh|wide)$/.test(k[which]) ? 15 : /^(point|cheek|mouth)$/.test(k[which]) ? 7 : 0), UPPER);
  const shrug = st((b) => b.shrug, CHEST) + ha * 7 + press * 12;
  const bones: Bones = {
    kid, px, a0, a1,
    crouch: st((b) => b.crouch, HIPS) + crouchX + press * 34 + bob + ha * -5 + turning * 14 + n1(1.8, 2.2) * 1.5,
    stretch: Math.max(0.7, st((b) => b.stretch, CHEST) + stretchX + ha * 0.022 - press * 0.07 + breathe * 0.007 + loud * 0.03),
    breathe,
    liftL: armUp('armL') + shrug,
    liftR: armUp('armR') + shrug,
    hem: 0,
    footL: go > 0.01 ? walkFoot(phase) : [0, 0, 0],
    footR: go > 0.01 ? walkFoot(phase + 0.5) : [0, 0, 0],
    turn: turnBody,
  };
  // la orilla de la ropa va detrás de la cadera y del camino
  const cloth = (sg((b) => b.px + b.a1 * 1.6, CLOTH) - sg((b) => b.px + b.a1 * 1.6, HIPS)) * 0.8 + (sway(t - 0.2) - sway(t)) * 1.5;
  const wind = l.path ? (layerXY(l, t - 0.12)[0] - ox) / s * mir * 0.45 : 0;
  bones.hem = Math.max(-46, Math.min(46, cloth + wind));
  // de puntas se levanta el talón
  const up = Math.max(0, -bones.crouch) * ky;
  if (up > 0 && hop <= 0) for (const f of [bones.footL, bones.footR]) f[1] -= up * 0.35;
  if (hop > 0) for (const f of [bones.footL, bones.footR]) f[2] += 13 * mir;
  const sk = skeleton(bones);

  const tiltOf = (k: Full) => k.tilt + BODY[k.body].head * k.dir * mir + k.look[0] * 4;
  const headAng = chan(tiltOf, HEAD) + a1 * 0.42 + n1(1.3, 0.6) * 1.9 + ha * 2.2 + (loud - 0.2) * -7 * (said ? 1 : 0) * now.dir * mir;
  const lag = Math.max(-26, Math.min(26, chan(tiltOf, CLOTH) - chan(tiltOf, HEAD) + sg((b) => b.a1, CLOTH) - sg((b) => b.a1, CHEST) + wind * 0.5 + chan(facing, CLOTH) * 9 * mir - chan(facing, TURN) * 9 * mir + n1(1.3, 0.6, t - 0.3) * 2));

  // ---- brazos: ángulos del hombro y del codo, así las manos viajan en arco
  const local = (p: unknown): Pt | undefined => (Array.isArray(p) ? [(p[0] - ox) / (s * mir), (p[1] - oy) / s + hop] : undefined);
  /** ángulos de hombro y codo que llevan la palma a (dx, dy) desde el hombro; 0 = colgando, + = hacia afuera */
  const ik = (dx: number, dy: number, sd1: number): [number, number, number] => {
    const D = Math.hypot(dx, dy) || 1;
    const k = Math.min(1.16, Math.max(1, D / (2 * BONE * 0.995)));
    const b = BONE * k;
    const d = Math.min(D, 2 * b * 0.995);
    const [ux, uy] = [(dx / D) * sd1, dy / D];
    const h = Math.sqrt(Math.max(0, b * b - (d * d) / 4));
    // el codo cae hacia afuera y abajo
    const side = uy * 0.75 - ux * 0.65 > 0 ? 1 : -1;
    const [ex, ey] = [(ux * d) / 2 + uy * h * side, (uy * d) / 2 - ux * h * side];
    const a = Math.atan2(ex, ey) / rad;
    let r = Math.atan2(ux * d - ex, uy * d - ey) / rad - a;
    if (r > 175) r -= 360;
    if (r < -185) r += 360;
    return [a < -100 ? a + 360 : a, r, k];
  };
  const arm = (sd1: number, name: 'armL' | 'armR', hand: 'handL' | 'handR') => {
    const S = sk.body(sd1 * 98 + turnBody * (sd1 === Math.sign(turnBody) ? -4 : 14), -545);
    const target = (k: Full): [number, number, number] => {
      const T = k[name] === 'reach' ? local(k.touch) : undefined;
      if (T) {
        const [dx, dy] = [T[0] - S[0], T[1] - S[1]];
        const c = -sk.chest * rad;
        return ik(dx * Math.cos(c) - dy * Math.sin(c), dx * Math.sin(c) + dy * Math.cos(c), sd1);
      }
      const P = ARMS[k[name]](sd1)[2];
      return ik((P[0] - sd1 * 98) * kx, (P[1] + 545) * ky, sd1);
    };
    // un recorrido largo tarda más: la mano no se teletransporta
    const pace = (i: number) => {
      const [a, b] = [target(K[i - 1]), target(K[i])];
      return Math.min(1, (85 / Math.max(1, Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]))) ** 0.6);
    };
    const idle = Math.sin(t * 1.5 + sd1 + sd) * 1.8;
    const swing = go * Math.sin(phase * 2 * Math.PI + (sd1 < 0 ? Math.PI : 0)) * -28 * wdir * sd1 * (now[name] === 'down' ? 1 : 0.15);
    const talk = (loud - 0.15) * (/^(open|point|pointHigh|reach|wide)$/.test(now[name]) && !now.touch && l.say ? 20 : 0);
    const A = chan((k) => target(k)[0], UPPER, t, pace) + idle + swing + ha * 2;
    const R = chan((k) => target(k)[1], FORE, t, pace) + idle * 1.4 + Math.max(0, swing) * 0.7 + talk * 1.5;
    const Rlate = chan((k) => target(k)[1] + target(k)[0], FORE, t - 0.06, pace);
    const Rnow = chan((k) => target(k)[1] + target(k)[0], FORE, t, pace);
    const k = chan((x) => target(x)[2], FORE);
    const c = sk.chest;
    const dir = (deg: number): Pt => [Math.sin(deg * rad) * sd1 * Math.cos(c * rad) - Math.cos(deg * rad) * Math.sin(c * rad), Math.sin(deg * rad) * sd1 * Math.sin(c * rad) + Math.cos(deg * rad) * Math.cos(c * rad)];
    const [u, f] = [dir(A), dir(A + R)];
    const E: Pt = [S[0] + u[0] * BONE * k, S[1] + u[1] * BONE * k];
    const H: Pt = [E[0] + f[0] * BONE * k, E[1] + f[1] * BONE * k];
    // la muñeca se queda atrás cuando el brazo corre
    const drag = Math.max(-55, Math.min(55, (Rlate - Rnow) * 1.1));
    // al posar la mano sobre algo, la muñeca se dobla hacia abajo
    const wrist = chan((x) => (x[name] === 'reach' && x[hand] === 'cup' ? -48 : (WRIST[x[name]] ?? 0)), FINGERS);
    const w = dir(A + R + drag + wrist);
    const shape = (x: Full): Hand => HANDS[x[hand] ?? HAND_OF[x[name]]];
    const digits = HANDS.relax.map((_, i) => chan((x) => shape(x)[i], FINGERS));
    // los dedos se abren y cierran un poco solos
    for (const i of [3, 6, 9]) digits[i] += Math.sin(t * 1.9 + i + sd) * 1.6;
    const front = chan((x) => (FRONT.test(x[name]) ? 1 : 0), {...FORE, a: 0}) > 0.3;
    return {P: [S, E, H].map(([x, y]) => [x / ks, y / ks] as Pt), H, digits, ang: Math.atan2(w[1], w[0]), front};
  };
  const L = arm(-1, 'armL', 'handL');
  const R = arm(1, 'armR', 'handR');

  // ---- cara
  const face = Object.fromEntries((Object.keys(FACES.calm) as Array<keyof FaceNum>).map((m) => [m, chan((k) => FACES[k.face][m], FACE)])) as unknown as FaceNum;
  if (said) {
    face.open = face.open * (1 - said.on) * 0.6 + said.open;
    face.wide = face.wide * (1 - said.on) + said.wide * said.on;
    face.round = said.round * said.on;
    face.smile *= 0.75;
    face.brow += loud * 9;
  } else face.open = Math.max(face.open, talking);
  face.open = Math.max(0, face.open + ha * 0.14);
  // parpadea cada ~3 s y siempre que cambia de mirada
  const wink = (x: number) => (x > 0 && x < 0.2 ? Math.sin(Math.PI * Math.min(1, x / 0.17)) : 0);
  let blink = wink((t + sd * 0.31) % 3.1);
  for (let i = 1; i < K.length; i++) if (Math.hypot(K[i].look[0] - K[i - 1].look[0], K[i].look[1] - K[i - 1].look[1]) > 0.45 || K[i].side !== K[i - 1].side) blink = Math.max(blink, wink(t - K[i].t + 0.08));
  if (face.arc < 0.5) face.lid = Math.min(1, Math.max(face.lid, blink));
  face.lid += press > 0.1 ? press * 0.7 : 0;

  const squash = 1 - press * 0.07 + stretchX * 0.5 - turning * 0.04 + face.open * 0.018 + ha * 0.012;
  const flex: Flex = {
    body: sk.body,
    leg: sk.leg,
    head: {x: sk.neck[0] + turnBody * 9 + chan((k) => k.look[0], HEAD) * 5, y: sk.neck[1] + turning * 13 + (loud - 0.2) * (said ? 9 : 0) - breathe * 1.5, ang: headAng, sx: 1 / Math.sqrt(squash), sy: squash},
    lag, ks, face,
    handL: {digits: L.digits, ang: L.ang},
    handR: {digits: R.digits, ang: R.ang},
    hop, px,
  };
  const pose: Pose = {
    flex, armL: L.P, armR: R.P, frontL: L.front, frontR: R.front, pointL: 0, pointR: 0,
    look: [chan((k) => k.look[0], GAZE) + n1(0.7, 3) * 0.05, chan((k) => k.look[1], GAZE) + n1(0.6, 5) * 0.04],
    mouth: 'calm', blink: false, tilt: headAng, step: 0, busy: l.busy, back: now.back ?? l.back, turn, turnBody,
  };
  const toCanvas = ([x, y]: Pt): Pt => [ox + x * s * mir, oy + (y - hop) * s];
  const hand = (which: 'left' | 'right') => toCanvas((which === 'right') === mir > 0 ? R.H : L.H);
  /** punto del cuerpo en el lienzo: coronilla, hombros o mejilla (para que otro personaje lo toque) */
  const joint = (name: string): Pt => {
    if (name === 'hand-left' || name === 'hand-right') return hand(name.slice(5) as 'left' | 'right');
    if (name.startsWith('shoulder')) return toCanvas(sk.body((name.endsWith('left') ? -1 : 1) * mir * 112, -566));
    const [hx, hy] = name === 'cheek' ? [0, 90] : [0, 268];
    const a = headAng * rad;
    return toCanvas([flex.head.x + (hx * Math.cos(a) + hy * squash * Math.sin(a)), flex.head.y + (hx * Math.sin(a) - hy * squash * Math.cos(a))]);
  };
  return {pose, sd, hop: hop * s, rot: 0, gx: s * mir, gy: s, hand, joint};
}
const WRIST: Partial<Record<Arm, number>> = {open: 26, up: -8, wide: 12, hip: -30, chin: 24, chest: 10, mouth: 30, cheek: 20, reach: 8};
