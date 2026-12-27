import {Easing, interpolate} from 'remotion';
import type {NochePersonLayer as PersonLayer} from '../types';
import {clamp} from './anim';
import {layerXY} from './camera';
import {ARMS, SLIM, armShape, type Mouth, type Pose} from './reparto';

export const seedOf = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7);

/** Todo lo que se mueve en un personaje de noche en el segundo t: sin dibujarlo, para poder saber dónde están sus manos. */
export function nocheMotion(l: PersonLayer, t: number, seed: string, fps = 30) {
  const frame = Math.round(t * fps);
  const keys = [{t: 0, armL: 'down', armR: 'down', look: [0, 0], mouth: 'smile', tilt: 0} as const, ...(l.poses ?? [])];
  // cada pose hereda lo que no define de la anterior
  let prev = {armL: 'down', armR: 'down', look: [0, 0] as readonly [number, number], mouth: 'smile' as Mouth, tilt: 0, t: 0, back: l.back ?? false, side: l.side, touch: undefined} as unknown as Required<NonNullable<PersonLayer['poses']>[number]>;
  let cur = prev;
  for (const k of keys) {
    if (k.t > t) break;
    prev = cur;
    cur = {...cur, ...k} as typeof cur;
  }
  if (cur.t === 0) prev = cur;
  const e = interpolate(t - cur.t, [0, 0.38], [0, 1], {...clamp, easing: Easing.out(Easing.back(1.6))});
  const mixN = (a: number, b: number) => a + (b - a) * e;
  // caminar de títere: brinquitos y balanceo mientras su `path` lo mueve
  const vx = (at: number) => (l.path ? (layerXY(l, at + 0.05)[0] - layerXY(l, at - 0.05)[0]) * 10 : 0);
  // quien camina se pone de perfil solo; −1 = hacia la izquierda, 0 = de frente
  const facing = (at: number) => {
    let side = l.side;
    let back = l.back;
    for (const k of l.poses ?? []) if (k.t <= at) [side, back] = [k.side ?? side, k.back ?? back];
    if (back || side === 'front') return 0;
    const v = vx(at);
    return Math.abs(v) > 90 ? Math.sign(v) : side === 'left' ? -1 : side === 'right' ? 1 : 0;
  };
  const dir = facing(t);
  const side = dir !== 0;
  // media vuelta: el cuerpo se angosta un instante al cambiar de lado
  const turned = [1, 2, 3, 4].find((k) => t - k / 30 >= 0 && facing(t - k / 30) !== dir);
  const squash = turned ? [0.62, 0.78, 0.9, 0.97][turned - 1] : 1;
  const s = l.scale ?? 0.76;
  const mir = side ? dir : l.flip ? -1 : 1;
  const [ox, oy] = layerXY(l, t);
  const kx = (l.kid ? 0.8 : 1) * (side ? SLIM : 1);
  const ky = l.kid ? 0.63 : 1;
  const local = (p: unknown): [number, number] | undefined => (Array.isArray(p) ? [(p[0] - ox) / (s * mir * kx), (p[1] - oy) / (s * ky)] : undefined);
  type A = keyof typeof ARMS;
  const arm = (a: A, b: A, sd: number, near = true) => {
    const from = armShape(a, sd, side, near, local(prev.touch));
    return armShape(b, sd, side, near, local(cur.touch)).map((p, i) => [mixN(from[i][0], p[0]), mixN(from[i][1], p[1])] as [number, number]);
  };
  // de perfil, el brazo del lado al que mira es el de enfrente
  const [nearA, nearB, farA, farB] = dir < 0 ? [prev.armL, cur.armL, prev.armR, cur.armR] : [prev.armR, cur.armR, prev.armL, cur.armL];
  const pt = (a: string, b: string) => Math.min(1, Math.max(0, mixN(/^(up|point)/.test(a) ? 1 : 0, /^(up|point)/.test(b) ? 1 : 0)));
  const sd = seedOf(seed) % 40;
  const talking = l.talk?.some(([u, v]) => t >= u && t <= v);
  const mouth: Mouth = talking ? (['o', 'smile', 'calm', 'smile'] as const)[Math.floor((frame + sd) / 3) % 4] : cur.mouth;
  const front = (a: string, b: string) => /^(chin|chest)$/.test(e > 0.45 ? b : a);
  const moved = cur.armL !== prev.armL || cur.armR !== prev.armR;
  const since = t - cur.t;
  const next = l.poses?.find((k) => k.t > t && (k.armL || k.armR));
  const until = next ? next.t - t : 99;
  const pose: Pose = {
    back: cur.back ?? l.back,
    side,
    busy: l.busy,
    frontL: front(prev.armL, cur.armL),
    frontR: front(prev.armR, cur.armR),
    armL: side ? arm(farA, farB, 1, false) : arm(prev.armL, cur.armL, -1),
    armR: side ? arm(nearA, nearB, 1) : arm(prev.armR, cur.armR, 1),
    pointL: side ? pt(farA, farB) : pt(prev.armL, cur.armL),
    pointR: side ? pt(nearA, nearB) : pt(prev.armR, cur.armR),
    look: [mixN(prev.look[0], cur.look[0]) * (side ? mir : 1), mixN(prev.look[1], cur.look[1])],
    mouth,
    blink: (frame + sd * 3) % 96 < 4,
    tilt: mixN(prev.tilt, cur.tilt) + Math.sin(t * 1.7 + sd) * 1.1 + (talking ? Math.sin(t * 9) * 0.9 : 0),
  };
  const step = Math.min(1, Math.abs(vx(t)) / 220);
  const hop = Math.abs(Math.sin(t * 9.5)) * 26 * step;
  pose.tilt = pose.tilt * (side ? mir : 1) + Math.sin(t * 9.5) * 3 * step;
  pose.step = Math.sin(t * 9.5) * step;
  if (side)
    // los brazos sueltos se balancean al revés de las piernas
    [pose.armR, pose.armL].forEach((P, n) => {
      if ((n ? farB : nearB) !== 'down') return;
      const k = (n ? -1 : 1) * pose.step! * 62;
      P[1] = [P[1][0] + k * 0.45, P[1][1]];
      P[2] = [P[2][0] + k, P[2][1] - Math.abs(k) * 0.25];
    });
  // cuerpo vivo: cambia el peso de pierna, se inclina hacia donde mira o estira el brazo, toma impulso y cae
  const calm = (1 - step) * (/hold/.test(cur.armL + cur.armR) || (cur.touch && /reach/.test(cur.armL + cur.armR)) ? 0.35 : 1);
  const pull = (L: string, R: string) => (/^(point|reach)/.test(R) ? 1 : 0) * (R === 'reach' ? 5 : 2.2) - (/^(point|reach)/.test(L) ? 1 : 0) * (L === 'reach' ? 5 : 2.2);
  const reachy = (L: string, R: string) => (side ? Math.abs(pull(L, R)) : pull(L, R));
  const lean = (Math.sin(t * 0.85 + sd) * 0.8 + pose.look[0] * 1.3 + mixN(reachy(prev.armL, prev.armR), reachy(cur.armL, cur.armR))) * calm + (side ? step * 3 : 0);
  const dip = until < 0.14 ? 0.022 * Math.sin((1 - until / 0.14) * (Math.PI / 2)) : moved && cur.t > 0 ? 0.024 * Math.cos(since * 17) * Math.exp(-since * 9) : 0;
  const rot = Math.sin(t * 9.5) * 2.6 * step * (side ? 0.5 : 1) + lean * mir;
  const [gx, gy] = [s * mir * squash * (1 + dip * calm * 0.6), s * (1 - dip * calm)];
  /** punto del dibujo (sin la escala del cuerpo) → lienzo */
  const toCanvas = ([px, py]: [number, number]): [number, number] => {
    const [X, Y] = [px * kx * gx, py * ky * gy];
    const a = (rot * Math.PI) / 180;
    return [ox + X * Math.cos(a) - Y * Math.sin(a), oy - hop + X * Math.sin(a) + Y * Math.cos(a)];
  };
  /** mano que se ve de ese lado de la pantalla; de perfil, siempre la de enfrente */
  const hand = (which: 'left' | 'right') => toCanvas((side || which === 'right' ? pose.armR : pose.armL)[2] as [number, number]);
  return {pose, sd, side, mir, hop, rot, gx, gy, hand};
}
