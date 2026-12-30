import {outline, type Ball, type Blob} from './contorno';
import {add, at, cl, cross, dot, mix, mul, n1, norm, RAD, type Frame, type V} from './volumen';

/** Pincel de los personajes neón dibujados por volumen: cámara 3D, volumen con tinta y luz, cara y manos. Lo usan la DJ y el raver. */
export interface Vista {
  yaw: number;
  /** + = la cámara ve desde arriba */
  pitch: number;
  roll: number;
  zoom: number;
  to: ArrayLike<number>;
}
export interface Look {
  fill: string;
  dark: string;
  inside?: string;
  ink?: number;
  cell?: number;
  /** la línea nace adentro de lo que está atrás */
  root?: boolean;
  edge?: boolean;
  rim?: number;
  dot?: number;
}
export const INK = '#0b0a1c';
const BIG = 'M-1500 -1500H2600V3400H-1500Z';
export const mid = (a: V, c: V, k: number): V => add(a, add(c, a, -1), k);

export interface Toma {
  t: number;
  yaw?: number;
  /** + = la cámara ve desde arriba */
  pitch?: number;
  roll?: number;
  zoom?: number;
  to?: [number, number, number];
  /** segundos que tarda en llegar (0 = corte) */
  dur?: number;
  /** entra = acelera hasta el final; sale = llega frenando */
  curva?: 'entra' | 'sale';
}
/* ------------------------------------------------------------------ cámara */
const ease = (u: number) => (u < 0.5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2);
export function camara(tomas: Toma[], t: number) {
  const full = {yaw: 0, pitch: 8, roll: 0, zoom: 1, to: [540, 930, -60] as number[]};
  let c = full;
  for (const k of tomas) {
    if (k.t > t) break;
    const {t: t0, dur = 0, curva, ...rest} = k;
    const goal = {...full, ...rest};
    Object.assign(full, rest);
    const q = dur ? cl((t - t0) / dur) : 1;
    const u = curva === 'entra' ? q ** 3 : curva === 'sale' ? 1 - (1 - q) ** 3 : ease(q);
    const f = c;
    c = {yaw: mix(f.yaw, goal.yaw, u), pitch: mix(f.pitch, goal.pitch, u), roll: mix(f.roll, goal.roll, u), zoom: f.zoom * (goal.zoom / f.zoom) ** u, to: f.to.map((v, i) => mix(v, goal.to[i], u))};
  }
  // cámara en mano
  return {...c, yaw: c.yaw + 1.1 * Math.sin(t * 0.7), pitch: c.pitch + 0.6 * Math.sin(t * 0.9 + 1), roll: c.roll + 0.35 * Math.sin(t * 0.6)};
}

/* ------------------------------------------------------------------ cara y manos */
export type Cara = 'vibe' | 'down' | 'sly' | 'wink' | 'focus' | 'gasp' | 'shout' | 'laugh' | 'happy';
export type Mano = 'ear' | 'deck' | 'scratch' | 'knob' | 'fader' | 'high' | 'slam' | 'pump' | 'one' | 'point' | 'paz' | 'wide' | 'sway';
export interface FaceNum {
  lidU: number;
  lidL: number;
  ang: number;
  brow: number;
  browAng: number;
  pupil: number;
  smile: number;
  open: number;
  wide: number;
  /** sonrisa de lado */
  skew: number;
  tongue: number;
  wink: number;
}
export const FACE: Record<Cara, FaceNum> = {
  vibe: {lidU: 1, lidL: 0.05, ang: 0, brow: 0.35, browAng: 0.25, pupil: 1, smile: 0.8, open: 0, wide: 24, skew: 0.25, tongue: 0, wink: 0},
  down: {lidU: 0.36, lidL: 0.05, ang: 0, brow: 0.1, browAng: 0, pupil: 1, smile: 0.5, open: 0, wide: 20, skew: 0.3, tongue: 0, wink: 0},
  sly: {lidU: 0.36, lidL: 0.18, ang: -0.1, brow: 0.25, browAng: -0.25, pupil: 1, smile: 1, open: 0, wide: 27, skew: 0.9, tongue: 0, wink: 0},
  wink: {lidU: 0.12, lidL: 0.2, ang: 0, brow: 0.6, browAng: 0.1, pupil: 1.1, smile: 1.1, open: 0.32, wide: 27, skew: 0.7, tongue: 0, wink: 1},
  focus: {lidU: 0.42, lidL: 0.16, ang: -0.18, brow: -0.35, browAng: -0.6, pupil: 0.95, smile: 0.35, open: 0, wide: 18, skew: -0.7, tongue: 1, wink: 0},
  gasp: {lidU: 0, lidL: 0, ang: 0, brow: 1, browAng: 0.35, pupil: 0.8, smile: -0.1, open: 0.75, wide: 12, skew: 0, tongue: 0, wink: 0},
  shout: {lidU: 0.5, lidL: 0.72, ang: -0.1, brow: 0.2, browAng: -0.35, pupil: 0.9, smile: 0.9, open: 1.35, wide: 27, skew: 0, tongue: 0, wink: 0},
  laugh: {lidU: 0.5, lidL: 0.8, ang: 0.05, brow: 0.75, browAng: 0.3, pupil: 1, smile: 1.2, open: 0.95, wide: 29, skew: 0.1, tongue: 0, wink: 0},
  happy: {lidU: 0.06, lidL: 0.16, ang: 0, brow: 0.6, browAng: 0.2, pupil: 1.15, smile: 1.15, open: 0.55, wide: 28, skew: 0.15, tongue: 0, wink: 0},
};
export const FK = Object.keys(FACE.vibe) as Array<keyof FaceNum>;
/** dobleces de índice, medio, anular, meñique y pulgar (0 = recto) y separación */
export const FING: Record<Mano, number[]> = {
  ear: [0.3, 0.32, 0.36, 0.42, 0.2, 0.16],
  deck: [0.12, 0.14, 0.16, 0.2, 0.1, 0.17],
  scratch: [0.2, 0.22, 0.24, 0.28, 0.2, 0.12],
  knob: [0.62, 0.7, 0.8, 0.85, 0.45, 0.05],
  fader: [0.5, 0.8, 0.95, 1, 0.5, 0.05],
  high: [0.05, 0.04, 0.05, 0.08, 0, 0.24],
  slam: [0.06, 0.05, 0.06, 0.1, 0, 0.22],
  pump: [1.25, 1.25, 1.25, 1.25, 1, 0.02],
  one: [0, 1.25, 1.25, 1.25, 0.95, 0.04],
  point: [0, 1.2, 1.25, 1.25, 0.8, 0.04],
  paz: [0, 0, 1.3, 1.3, 1, 0.26],
  wide: [0.05, 0.06, 0.08, 0.12, 0, 0.25],
  sway: [0.02, 0.06, 0.1, 0.16, 0, 0.2],
};

/** luz de color por los dos lados y filo del contorno */
export interface Luz {
  left: string;
  right: string;
  l: number;
  r: number;
  edge: string;
}
export type Pincel = ReturnType<typeof pincel>;
export function pincel(uid: string, vista: Vista, luz: Luz) {
  const [cy, sy] = [Math.cos(vista.yaw * RAD), Math.sin(vista.yaw * RAD)];
  const [cp, sp] = [Math.cos(vista.pitch * RAD), Math.sin(vista.pitch * RAD)];
  const [cr, sr] = [Math.cos(vista.roll * RAD), Math.sin(vista.roll * RAD)];
  const D = (v: V): V => {
    const x = v[0] * cy - v[2] * sy;
    const z = v[0] * sy + v[2] * cy;
    const y = v[1] * cp + z * sp;
    return [x * cr - y * sr, x * sr + y * cr, -v[1] * sp + z * cp];
  };
  const P = (v: V): V => D([v[0] - vista.to[0], v[1] - vista.to[1], v[2] - vista.to[2]]);
  const Fr = (f: Frame): Frame => ({f: D(f.f), r: D(f.r), d: D(f.d)});
  const DIST = 1700;
  /** punto de cámara → [x, y, escala] */
  const pr = (v: V): Ball => {
    const k = (vista.zoom * DIST) / Math.max(240, DIST - v[2]);
    return [540 + v[0] * k, 930 + v[1] * k, k];
  };
  const ball = (v: V, r: number): Ball => {
    const q = pr(v);
    return [q[0], q[1], r * q[2]];
  };
  const w2 = (v: V) => pr(P(v));
  const poly = (vs: V[], close = true) => `M${vs.map((v) => { const q = w2(v); return `${n1(q[0])} ${n1(q[1])}`; }).join('L')}${close ? 'Z' : ''}`;

  let defs = '';
  let nid = 0;
  const clip = (d: string) => {
    const id = `${uid}c${nid++}`;
    defs += `<clipPath id="${id}"><path d="${d}"/></clipPath>`;
    return id;
  };
  let [K, ax, ay] = [1, 0, 0];
  /** tamaño y ancla de la trama de puntos: el centro de la cabeza (coordenadas de cámara) */
  const escala = (c: V) => {
    [ax, ay, K] = pr(c);
    return K;
  };
  const dots = (name: string, color: string, r: number) => {
    const g = 13 * K;
    defs += `<pattern id="${uid}${name}" width="${n1(g)}" height="${n1(g)}" patternUnits="userSpaceOnUse" patternTransform="translate(${n1(ax)} ${n1(ay)}) rotate(35)"><circle cx="${n1(g / 2)}" cy="${n1(g / 2)}" r="${n1(r * K)}" fill="${color}"/></pattern>`;
  };

  /** volumen neón: filo lavanda, tinta, sombra con puntos y luz de color por los dos lados */
  const solid = (blobs: Blob[], o: Look) => {
    const w = (o.ink ?? 5) * Math.sqrt(K);
    const cell = o.cell ?? 5;
    let [glow, ink, body] = outline(blobs, [w + 3.4 * Math.sqrt(K), w, 0], cell);
    if (o.root) {
      const cut = blobs.map((q, i) => (i ? q : {...q, balls: q.balls.map(([x, y, r], j) => [x, y, Math.max(1, r - (j === 0 ? w * 2 + 6 : j === 1 ? w : 0))] as Ball)}));
      [glow, ink] = outline(cut, [w + 3.4 * Math.sqrt(K), w], cell);
    }
    const push = (dx: number, dy: number, k: number): Blob[] => blobs.map((q) => ({...q, balls: q.balls.map(([x, y, r]) => [x + dx * r, y + dy * r, r * k] as Ball)}));
    const [lit] = outline(push(0.16, -0.24, 0.99), [0], 6);
    const [core] = outline(push(0.3, -0.42, 1.02), [0], 6);
    const [rr] = outline(push(-0.13, 0.07, 1), [0], 6);
    const [rl] = outline(push(0.1, 0.03, 1), [0], 6);
    const id = clip(body);
    const k = o.rim ?? 1;
    return `${o.edge === false ? '' : `<path d="${glow}" fill="${luz.edge}" opacity=".85"/>`}<path d="${ink}" fill="${INK}"/><path d="${body}" fill="${o.fill}"/><g clip-path="url(#${id})">${o.inside ?? ''}<path d="${BIG}${core}" fill-rule="evenodd" fill="url(#${uid}d)" opacity="${o.dot ?? 0.34}"/><path d="${BIG}${lit}" fill-rule="evenodd" fill="${o.dark}" opacity=".62"/><path d="${BIG}${rl}" fill-rule="evenodd" fill="${luz.left}" opacity="${(luz.l * k).toFixed(2)}"/><path d="${BIG}${rr}" fill-rule="evenodd" fill="${luz.right}" opacity="${(luz.r * k).toFixed(2)}"/></g>`;
  };
  /** dibujo pegado a una superficie (coordenadas de cámara) */
  const decal = (c: V, u: V, v: V, r: number, svg: string) => {
    const o = pr(c);
    const a = pr(add(c, u, r));
    const e = pr(add(c, v, r));
    return `<g transform="matrix(${[a[0] - o[0], a[1] - o[1], e[0] - o[0], e[1] - o[1], o[0], o[1]].map((q) => q.toFixed(2)).join(' ')})">${svg}</g>`;
  };
  return {uid, D, P, Fr, pr, ball, w2, poly, clip, dots, escala, solid, decal, K: () => K, def: (s: string) => (defs += s), defs: () => defs};
}

export interface Piel {
  skin: string;
  dark: string;
  lid: string;
  brow: string;
  lashes?: boolean;
}
/** Rasgos sobre una cabeza de radio 136: mejillas, nariz, boca, ojos y cejas. `hp` lleva un punto de la cabeza a la cámara. */
export function cara(b: Pincel, H: Frame, hp: (q: V) => V, f: FaceNum, look: [number, number], blink: number, piel: Piel) {
  const {pr, clip, decal} = b;
  const K = b.K();
  const open = Math.max(0, f.open);
  const skinPt = (lon: number, lat: number) => {
    const [a, e] = [lon * RAD, lat * RAD];
    const q: V = [134 * Math.sin(a) * Math.cos(e), 4 + (134 + open * 12) * Math.sin(e), 2 + 136 * Math.cos(a) * Math.cos(e)];
    return {p: hp(q), n: norm(at([0, 0, 0], H, q))};
  };
  const flat = (n: V) => [norm(add(H.r, n, -dot(H.r, n))), norm(cross(n, norm(add(H.r, n, -dot(H.r, n)))))] as const;
  let hs = '';
  for (const s of [-1, 1]) {
    const q = skinPt(s * 40, 21);
    if (q.n[2] > 0.05) hs += decal(q.p, ...flat(q.n), 27, `<ellipse rx="1" ry=".66" fill="#ff4a5e" opacity=".42"/><path d="M-.45 .12L-.25 -.2M-.05 .12L.15 -.2M.35 .12L.55 -.2" stroke="#ff8f8f" stroke-width=".1" stroke-linecap="round" opacity=".8"/>`);
  }
  // nariz
  {
    const c = hp([0, 34, 148]);
    hs += decal(c, H.r, H.d, 17, `<ellipse cx="0" cy=".1" rx="1" ry=".72" fill="#d18d5c"/><path d="M-.95 .3Q0 1.15 .95 .3" fill="none" stroke="#5d2a3c" stroke-width=".28" stroke-linecap="round"/><ellipse cx=".2" cy="-.22" rx=".34" ry=".2" fill="#ffe0bd" opacity=".85"/>`);
  }
  // boca
  const lip = (u: number, low: boolean) => {
    const lift = f.smile * 9 * u * u + f.skew * 4.6 * u;
    return skinPt(u * f.wide, 37 - lift - (low ? 0 : open * 4 * (1 - u * u)) + (low ? open * 25 * Math.sqrt(Math.max(0, 1 - u * u)) : 0));
  };
  const line = (low: boolean, k = 0) => {
    const o: string[] = [];
    for (let i = -10; i <= 10; i++) {
      const a = lip(i / 10, false);
      const e = lip(i / 10, true);
      const c = pr(low ? (k ? mid(a.p, e.p, k) : e.p) : a.p);
      o.push(`${n1(c[0])} ${n1(c[1])}`);
    }
    return o;
  };
  const lw = 6 * K;
  if (open > 0.04) {
    const d = `M${line(false).join('L')}L${line(true).reverse().join('L')}Z`;
    const id = clip(d);
    const tg = skinPt(f.skew * 3, 36 + open * 24);
    hs += `<path d="${d}" fill="#4a0d35"/><g clip-path="url(#${id})">${decal(tg.p, H.r, H.d, 34, '<ellipse rx="1.05" ry=".6" fill="#ff5d7d"/>')}<path d="M${line(false).join('L')}L${line(true, 0.27).reverse().join('L')}Z" fill="#fffaf2"/></g><path d="${d}" fill="none" stroke="${INK}" stroke-width="${n1(lw)}" stroke-linejoin="round"/>`;
  } else hs += `<path d="M${line(false).join('L')}" fill="none" stroke="${INK}" stroke-width="${n1(lw)}" stroke-linecap="round"/>`;
  if (f.tongue > 0.1) {
    const q = lip(-0.55, false);
    hs += decal(q.p, H.r, H.d, 19 * f.tongue, `<path d="M-.8 -.1Q-.75 1.15 0 1.15Q.75 1.15 .8 -.1Z" fill="#ff5d7d" stroke="${INK}" stroke-width=".28" stroke-linejoin="round"/><path d="M0 .1V.6" stroke="#b32a5c" stroke-width=".16" stroke-linecap="round"/>`);
  }
  // ojos
  let brows = '';
  for (const s of [-1, 1]) {
    const nn = norm(at([0, 0, 0], H, [s * 0.4, 0, 0.92]));
    if (nn[2] < 0.1) continue;
    const [u, v] = flat(nn);
    const c = hp([s * 55, 0, 125]);
    const id = `${b.uid}e${s + 1}`;
    b.def( `<clipPath id="${id}"><ellipse rx=".92" ry="1.04"/></clipPath>`);
    const wk = s > 0 ? cl(f.wink) : 0;
    const bl = Math.max(blink, wk);
    const ll = cl(f.lidL * (1 - bl) + wk * 0.55);
    const lu = cl(f.lidU + bl * (1 - f.lidU));
    const shut = lu > 0.93;
    const yu = -1.1 + 2.0 * lu;
    const yl = 1.1 - 1.95 * ll;
    const tilt = f.ang * s;
    const px = cl(look[0] * 0.46 - s * 0.05, -0.5, 0.5);
    const py = cl(look[1] * 0.46, -0.5, 0.5);
    const curve = shut ? 0.42 : -0.14 + lu * 0.4;
    const eu = `M-1.3 ${(yu - tilt * 1.3 + 0.12 - (shut ? 0.55 : 0)).toFixed(2)}Q0 ${(yu + curve).toFixed(2)} 1.3 ${(yu + tilt * 1.3 + 0.12 - (shut ? 0.55 : 0)).toFixed(2)}`;
    const el = `M-1.3 ${(yl + 0.75 * ll + 0.1).toFixed(2)}Q0 ${(yl - 0.8 * ll).toFixed(2)} 1.3 ${(yl + 0.75 * ll + 0.1).toFixed(2)}`;
    const gap = cl((yl - yu) * 1.4 - (ll > 0.6 ? 0.5 : 0));
    const pu = 0.5 * f.pupil;
    hs += decal(c, u, v, 42, `<ellipse rx="1.02" ry="1.14" fill="${INK}" opacity="${gap.toFixed(2)}"/><g clip-path="url(#${id})"><circle r="1.2" fill="#fffaf4"/><ellipse cy="-1.05" rx="1.3" ry=".6" fill="#7a6ad8" opacity=".35"/><g transform="translate(${px.toFixed(3)} ${py.toFixed(3)})"><circle r="${(pu * 1.24).toFixed(3)}" fill="#3a1fb0"/><ellipse cy=".18" rx="${(pu * 0.9).toFixed(3)}" ry="${(pu * 0.8).toFixed(3)}" fill="#8d6bff"/><circle r="${(pu * 0.8).toFixed(3)}" fill="#120a2c"/><circle cx="-.18" cy="-.24" r=".19" fill="#fff"/><circle cx=".19" cy=".2" r=".08" fill="#ffa51f"/></g><path d="${eu}V-3H-1.3Z" fill="${piel.lid}"/>${ll > 0.03 ? `<path d="${el}V3H-1.3Z" fill="${piel.skin}"/><path d="${el}" fill="none" stroke="${INK}" stroke-width="${(0.1 + 0.14 * ll).toFixed(2)}"/>` : ''}<path d="${eu}" fill="none" stroke="${INK}" stroke-width=".25" opacity="${ll > 0.62 ? 0 : 1}"/></g>`);
    // pestañas y ceja
    const ly = ll > 0.62 ? yl - 0.2 * ll : yu + (shut ? -0.05 : tilt * s * 0.9);
    const down = shut || ll > 0.62 ? 0.3 : -0.42;
    if (piel.lashes !== false) hs += decal(c, u, v, 42, `<path d="M${0.84 * s} ${(ly * 0.8).toFixed(2)}L${1.28 * s} ${(ly * 0.8 + down * 0.7).toFixed(2)}M${0.68 * s} ${(ly * 0.95 - 0.05).toFixed(2)}L${1.02 * s} ${(ly * 0.95 + down * 1.05).toFixed(2)}" stroke="${INK}" stroke-width=".17" stroke-linecap="round"/>`);
    const bw = -1.5 - f.brow * 0.3 - (s < 0 ? f.skew * 0.12 : 0);
    const ba = f.browAng * s * 0.26;
    if (nn[2] > 0.25) brows += decal(c, u, v, 42, `<path d="M-.78 ${(bw - ba + 0.1).toFixed(2)}Q0 ${(bw - 0.3).toFixed(2)} .78 ${(bw + ba + 0.1).toFixed(2)}" fill="none" stroke="${piel.brow}" stroke-width=".3" stroke-linecap="round"/>`);
  }
  return {hs, brows, skinPt, flat};
}

/** Mano: palma, cuatro dedos de tres huesos y pulgar. c = centro, f = hacia dónde apunta, n = palma (mundo); `cuff` = muñeca. */
export function mano(b: Pincel, s: number, c: V, cuff: V, f: V, n: V, q: number[], piel: Piel) {
  const {D, pr, ball, solid} = b;
  const K = b.K();
  const F = D(f);
  const N = D(n);
  const sideV = cross(N, F);
  
  const z = 1.16;
  const pt = (o: V, x: number, y: number, n = 0): V => add(add(add(o, F, y * z), sideV, x * z), N, n * z);
  const hand: Blob[] = [{balls: [ball(mid(cuff, c, 0.4), 22), ball(pt(c, 0, 2), 25)], chain: true}, {balls: [ball(pt(c, -13, 24), 21), ball(pt(c, 13, 24), 21), ball(pt(c, 0, 20), 24)], k: 12 * K}];
  let creases = '';
  for (let g = 0; g < 4; g++) {
    const off = (g - 1.5) * -s;
    let o = pt(c, off * 14, 40);
    const chain: Ball[] = [ball(o, 11.5)];
    let ang = 0;
    const sprd = off * q[5];
    const base = norm(add(mul(F, Math.cos(sprd)), sideV, Math.sin(sprd)));
    [23, 18, 14].forEach((L, m) => {
      ang += q[g] * [1.05, 1.25, 0.9][m];
      const dv = add(mul(base, Math.cos(ang)), N, Math.sin(ang));
      o = add(o, dv, L * z * [0.94, 1.06, 1, 0.82][g]);
      chain.push(ball(o, [11, 10, 9][m]));
    });
    hand.push({balls: chain, chain: true, k: 4 * K});
    if (g < 3 && q[g] > 0.8) {
      const e1 = pr(pt(c, (off - s * -0.5) * 14 - s * 14, 44));
      const e2 = pr(pt(c, (off - s * -0.5) * 14 - s * 14, 62, 6));
      creases += `M${n1(e1[0])} ${n1(e1[1])}L${n1(e2[0])} ${n1(e2[1])}`;
    }
  }
  const tb = pt(c, -s * -1 * -20, 8);
  const td = norm(add(add(mul(sideV, -s * 0.8 * (1 - q[4] * 0.9)), F, 0.75), N, 0.35 + q[4] * 0.8));
  hand.push({balls: [ball(tb, 13), ball(add(tb, td, 22 * z), 11.5), ball(add(add(tb, td, 22 * z), norm(add(td, F, 0.5)), 17 * z), 10)], chain: true, k: 7 * K});
  return solid(hand, {fill: piel.skin, dark: piel.dark, cell: 3.4, ink: 4.4, dot: 0.16, rim: 0.7}) + `<path d="${creases}" stroke="${INK}" stroke-width="${n1(3.4 * K)}" stroke-linecap="round" opacity=".7"/>`;
}
