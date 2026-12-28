import {random} from 'remotion';
import {outline, type Ball, type Blob} from './contorno';
import {camara, cara, FACE, FING, FK, mano, mid, pincel, type Cara, type FaceNum, type Mano, type Toma} from './pincel';
import {Spring, add, at, cl, cross, dot, frame, len, mix, mul, n1, norm, RAD, type Frame, type V} from './volumen';

/**
 * DJ en neón dibujada por volumen: cuerpo, dedos, pelo con física, cabina y público en 3D, con una cámara que gira alrededor.
 * Mundo en px: x a la derecha, y hacia abajo, z hacia el público. La mesa está en y = 1190. Todo late con `bpm`.
 */
export type DjFace = Cara;
export type DjHand = Mano;
export interface DjAct {
  t: number;
  /** corrimiento del cuerpo: [lado, abajo] */
  hip?: [number, number];
  /** torso y cabeza: giro, inclinación (+ = hacia abajo/adelante), ladeo */
  body?: [number, number, number?];
  head?: [number, number, number?];
  look?: [number, number] | 'cam';
  face?: DjFace;
  handL?: DjHand;
  handR?: DjHand;
  /** cuánto baila (0–1.5), cabeceo (0–2) y salto (0–1) */
  groove?: number;
  nod?: number;
  jump?: number;
  stretch?: number;
  speed?: number;
}
export type DjCam = Toma;
export interface DjProps {
  bpm: number;
  acts: DjAct[];
  cam: DjCam[];
  /** tiempos musicales sin bombo: nada pega */
  rests?: Array<[number, number]>;
  /** segundo del golpe: láser, confeti y público brincando */
  drop?: number;
  /** segundos en que se apaga la luz antes del golpe */
  dark?: [number, number];
  blinks?: number[];
}

/* ------------------------------------------------------------------ simulación */
const HZ = 120;
const DECK: V[] = [[272, 1184, -10], [808, 1184, -10]];
const HN = 7;
/** mechones: ángulo alrededor de la cabeza, altura de la raíz, largo y grosor */
const HAIR = [
  [-62, -34, 232, 30], [-84, -26, 262, 34], [-106, -20, 280, 36], [-130, -16, 290, 38], [-155, -14, 292, 38], [180, -14, 292, 38],
  [155, -14, 292, 38], [130, -16, 290, 38], [106, -20, 280, 36], [84, -26, 262, 34], [64, -32, 226, 29], [16, -68, 236, 25],
];
interface State {
  chest: V;
  B: Frame;
  pelvis: V;
  neck: V;
  headP: V;
  H: Frame;
  hands: V[];
  hf: V[];
  hn: V[];
  elbows: V[];
  shoulders: V[];
  curls: number[][];
  hair: V[][];
  face: FaceNum;
  look: [number, number];
  st: number;
  blink: number;
  spin: [number, number];
}
const cache = new Map<string, State[]>();
const onHead = (lon: number, lat: number, r: number): V => [r * Math.sin(lon * RAD) * Math.cos(lat * RAD), -14 + r * Math.sin(lat * RAD), -6 + r * Math.cos(lon * RAD) * Math.cos(lat * RAD)];

export function beatAt(p: DjProps, t: number) {
  const b = (t * p.bpm) / 60;
  const rest = !!p.rests?.some(([a, z]) => b >= a - 0.02 && b < z - 0.02);
  return {b, rest, hit: rest ? 0 : Math.exp(-(b - Math.floor(b + 1e-6)) * 4)};
}

function simulate(p: DjProps, until: number): State[] {
  const key = JSON.stringify([p.acts, p.bpm, p.blinks]);
  const S = cache.get(key) ?? [];
  if (S.length > Math.ceil(until * 60)) return S;
  S.length = 0;
  const dt = 1 / HZ;
  const cur = {hip: [0, 0], body: [0, 0, 0], head: [0, 0, 0], look: 'cam' as DjAct['look'], face: 'vibe' as DjFace, handL: 'deck' as DjHand, handR: 'knob' as DjHand, groove: 0.7, nod: 1, jump: 0, stretch: 0, speed: 9};
  let k = 0;
  const pull = (t: number) => {
    while (k < p.acts.length && p.acts[k].t <= t + 1e-6) {
      const {t: _t, ...a} = p.acts[k++];
      Object.assign(cur, {stretch: 0}, a);
    }
  };
  pull(0);
  const three = (a: ArrayLike<number>) => [a[0], a[1], a[2] ?? 0];
  const hip = new Spring(cur.hip);
  const body = new Spring(three(cur.body));
  const head = new Spring(three(cur.head));
  const amp = new Spring([cur.groove, cur.nod, cur.jump]);
  const st = new Spring([0]);
  const face = new Spring(FK.map((q) => FACE[cur.face][q]));
  const look = new Spring([0, 0]);
  const hand: Spring[] = [];
  const dir: Spring[] = [];
  const curl = [cur.handL, cur.handR].map((h) => new Spring(FING[h]));
  let hair: V[][] | null = null;
  let old: V[][] = [];
  const spin: [number, number] = [0, 0];
  let lastBlink = 0;
  // un rato antes del segundo 0 para que el pelo ya venga en movimiento
  const pre = 96;
  const N = Math.ceil((until + 1) * HZ);
  for (let n = -pre; n <= N; n++) {
    const t = n * dt;
    if (n >= 0) pull(t);
    const b = (t * p.bpm) / 60;
    const sp = cur.speed;
    const [G, ND, J] = amp.go([cur.groove, cur.nod, cur.jump], 7, 1, dt);
    const dn = (0.5 + 0.5 * Math.cos(2 * Math.PI * b)) ** 1.4;
    const side = Math.cos(Math.PI * b);
    const hx = hip.go(cur.hip, sp, 0.7, dt);
    const s0 = st.go([cur.stretch], Math.max(12, sp * 1.4), 0.45, dt)[0];
    const by = body.go(three(cur.body), sp, 0.68, dt);
    const hy = head.go(three(cur.head), Math.max(11, sp * 1.2), 0.6, dt);
    face.go(FK.map((q) => FACE[cur.face][q]), sp > 13 ? 30 : 19, 0.7, dt);
    const pelvis: V = [540 + hx[0] + G * 20 * side, 1335 + hx[1] + G * 20 * dn - J * 105 * Math.abs(Math.sin(Math.PI * b)), -205];
    const B = frame(by[0] + G * 6 * side, 0, by[2] + G * 4.5 * side);
    // inclinarse adelante mueve el torso, no solo lo gira
    const pit = (by[1] + G * 3 * dn) * RAD;
    const up = norm(add(mul(B.d, -Math.cos(pit)), B.f, Math.sin(pit)));
    const T: Frame = {r: B.r, d: mul(up, -1), f: cross(B.r, mul(up, -1))};
    const len1 = 1 + s0 * 0.16;
    const chest = add(pelvis, up, 262 * len1);
    const neck = add(chest, up, 92 * len1);
    const H = frame(by[0] * 0.5 + hy[0] + 2 * Math.sin(t * 1.1), by[1] * 0.35 + hy[1] + ND * 15 * (dn - 0.35) + 1.5 * Math.sin(t * 1.7), hy[2] - G * 5 * side);
    const headP = add(add(neck, up, 62 * len1), H.d, -92);
    if (p.blinks) lastBlink = p.blinks.filter((q) => q <= t).pop() ?? -9;
    else if (t - lastBlink > 2.2) lastBlink = t;
    look.go(cur.look === 'cam' ? [cl(-H.f[0] * 1.2, -1, 1), cl(-H.f[1] * 1.2, -1, 1)] : (cur.look ?? [0, 0]), 28, 0.8, dt);

    /* brazos */
    const shoulders = [-1, 1].map((s) => at(chest, T, [s * 116, -46 - G * 6 * side * s - Math.max(0, -s0) * 26, -4]));
    const hands: V[] = [];
    const elbows: V[] = [];
    const hf: V[] = [];
    const hn: V[] = [];
    [cur.handL, cur.handR].forEach((h, i) => {
      const s = i ? 1 : -1;
      const sh = shoulders[i];
      const beat2 = Math.cos(2 * Math.PI * (b / 2 + (i ? 0 : 0.5)));
      const wob = 13 * Math.sin(2 * Math.PI * b * 2);
      const D = DECK[i];
      const A = b * 1.7;
      let g: V;
      let f: V = [-s * 0.12, 0.12, 1];
      let m: V = [0, 1, 0];
      if (h === 'ear') [g, f, m] = [at(headP, H, [s * 188, 44, 2]), norm(add(mul(H.d, -1), H.r, -s * 0.22)), mul(H.r, -s)];
      else if (h === 'deck') g = add(D, [-s * 40 + 8 * Math.cos(A), -30, -34 + 6 * Math.sin(A)]);
      else if (h === 'scratch') g = add(D, [-s * 30 + 40 * Math.sin(2 * Math.PI * b * 2), -24, -30 + 26 * Math.cos(2 * Math.PI * b * 2)]);
      else if (h === 'knob') [g, f] = [[540 + s * 34, 1150, -42], [-s * 0.3 + 0.25 * Math.sin(b * 4), 0.55, 0.8]];
      else if (h === 'fader') g = [540 + s * 26, 1156, 34 + 26 * Math.sin(b * 1.3)];
      else if (h === 'slam') [g, f] = [[540 + s * 24, 1166, 26], [-s * 0.2, 0.3, 1]];
      else if (h === 'high') [g, f, m] = [add(sh, [s * 66, -322, 30]), [s * 0.1, -1, 0.05], [-s * 0.2, 0, 1]];
      else if (h === 'pump') [g, f, m] = [add(sh, [s * 92, -190 - 92 * beat2, 74]), [-s * 0.05, -1, 0.2], [-s * 0.5, 0, 1]];
      else if (h === 'one') [g, f, m] = [add(sh, [s * 64, -190, 128]), [-s * 0.06, -1, 0.08], [0, 0, 1]];
      else if (h === 'point') [g, f, m] = [add(sh, [s * -6, -36 + wob * 0.5, 290]), [-s * 0.1, -0.06, 1], [-s * 0.3, 1, 0]];
      else if (h === 'paz') [g, f, m] = [at(headP, H, [s * 226, 66, 170]), norm(add(mul(H.d, -1), H.r, s * 0.3)), H.f];
      else if (h === 'wide') [g, f, m] = [add(sh, [s * 222, -128 + wob, 110]), [s * 0.75, -0.75, 0.2], [0, -0.2, 1]];
      else [g, f, m] = [add(sh, [s * 60 + 70 * side, -290, 40]), [0.35 * side, -1, 0.05], [0, 0, 1]];
      // las manos en la mesa no se despegan aunque el cuerpo baile; las del aire van con el hombro
      if (!hand[i]) (hand[i] = new Spring(g), dir[i] = new Spring([...norm(f), ...m]));
      const w = h === 'slam' ? 34 : h === 'scratch' || h === 'pump' ? 26 : Math.max(12, sp * 1.15);
      const tip = [...hand[i].go(g, w, 0.72, dt)] as V;
      const dd = dir[i].go([...norm(f), ...m], Math.max(16, w), 0.75, dt);
      curl[i].go(FING[h], 20, 0.7, dt);
      const rel = add(tip, sh, -1);
      const L = 172;
      const d = cl(len(rel), 60, L * 2.04);
      const c = add(sh, norm(rel), d);
      const pole: V = [s * 0.95, 0.75, -0.45];
      const out = norm(add(pole, norm(rel), -dot(pole, norm(rel))));
      hands.push(c);
      elbows.push(add(add(sh, norm(rel), d / 2), out, Math.sqrt(Math.max(0, (L * 1.03) ** 2 - (d / 2) ** 2))));
      hf.push(norm(dd.slice(0, 3) as V));
      const nn = dd.slice(3) as V;
      hn.push(norm(add(nn, hf[i], -dot(nn, hf[i]))));
      spin[i] += (h === 'scratch' ? Math.cos(2 * Math.PI * b * 2) * 13 : h === 'deck' ? 1.7 : 3.4) * dt;
    });

    /* pelo: cuerdas con peso que chocan con la cabeza y los hombros */
    const root = (l: number[]) => at(headP, H, onHead(l[0], l[1], 128));
    const shape = (l: number[], q: number): V => {
      // el mechón pintado nace en la raya, cruza la frente y cae por la mejilla
      if (l === HAIR[11]) {
        const u = Math.min(1, q / 0.72);
        const e = onHead(16 - 84 * u ** 0.8, -70 + 64 * u ** 1.3, 152);
        return at(headP, H, [e[0], e[1] + Math.max(0, q - 0.72) * 250, e[2]]);
      }
      const o = onHead(l[0], 0, 1);
      const flare = 128 + 40 * Math.sin(Math.min(1, q * 1.25) * Math.PI * 0.62) - 10 * q;
      return at(headP, H, [o[0] * flare, -14 + 128 * Math.sin(l[1] * RAD) + q * l[2] * 0.93, -6 + (o[2] + 6) * flare * 0.96]);
    };
    if (!hair) {
      hair = HAIR.map((l) => Array.from({length: HN}, (_, i) => (i ? shape(l, i / (HN - 1)) : root(l))));
      old = hair.map((c) => c.map((q) => [...q] as V));
    }
    hair.forEach((c, j) => {
      const l = HAIR[j];
      const seg = (l[2] * 1.02) / (HN - 1);
      c[0] = root(l);
      for (let i = 1; i < HN; i++) {
        const q = i / (HN - 1);
        const v = mul(add(c[i], old[j][i], -1), 0.968);
        old[j][i] = c[i];
        c[i] = add(add(c[i], v), [0, 1500 * dt * dt, 0]);
        c[i] = add(c[i], add(shape(l, q), c[i], -1), l === HAIR[11] ? 0.16 - 0.1 * q : 0.034 - 0.022 * q);
      }
      for (let it = 0; it < 3; it++) {
        for (let i = 1; i < HN; i++) {
          const d = add(c[i], c[i - 1], -1);
          const e = (len(d) - seg) / Math.max(1, len(d));
          c[i] = add(c[i], d, i === 1 ? -e : -e * 0.55);
          if (i > 1) c[i - 1] = add(c[i - 1], d, e * 0.45);
        }
        for (let i = 1; i < HN; i++) {
          for (const [o, r] of [[at(headP, H, [0, 0, 0]), 146], [at(headP, H, [0, 56, 26]), 116], [chest, 118]] as Array<[V, number]>) {
            const d = add(c[i], o, -1);
            if (len(d) < r) c[i] = add(o, norm(d), r);
          }
        }
      }
    });
    if (n >= 0 && n % 2 === 0) {
      const u = (t - lastBlink) / 0.2;
      S.push({
        chest, B: T, pelvis, neck, headP, H, hands, hf, hn, elbows, shoulders, curls: curl.map((c) => [...c.x]), hair: hair.map((c) => c.map((q) => [...q] as V)),
        face: Object.fromEntries(FK.map((q, i) => [q, face.x[i]])) as unknown as FaceNum, look: [look.x[0], look.x[1]], st: s0, blink: u > 0 && u < 1 ? Math.sin(u * Math.PI) : 0, spin: [...spin] as [number, number],
      });
    }
  }
  cache.set(key, S);
  return S;
}

/* ------------------------------------------------------------------ dibujo */
const C = {
  ink: '#0b0a1c', edge: '#8f86e8', skin: '#b9774a', skinS: '#6b2f63', hair: '#2c2170', hairS: '#140f3a', dye: '#ff3f9e', dyeS: '#8f1a78',
  jacket: '#ff4a1f', jacketS: '#8c1746', tee: '#1c1940', lime: '#dcff2e', amber: '#ffa51f', blue: '#2b3dff', pink: '#ff4fa3', sky: '#7f8cff',
};
const PIEL = {skin: C.skin, dark: C.skinS, lid: '#ab6943', brow: '#1d1548'};
const NEON = [C.jacket, C.pink, C.sky, C.amber, C.blue];

export function drawDj(p: DjProps, t: number, uid: string): string {
  const W = simulate(p, t)[Math.round(t * 60)];
  const cam = camara(p.cam, t);
  const {b, hit} = beatAt(p, t);
  const drop = p.drop ?? 1e9;
  const after = t - drop;
  const boom = after >= 0 ? Math.exp(-after * 2.6) : 0;
  const dim = p.dark ? cl((t - p.dark[0]) / 0.35) * (t < p.dark[1] ? 1 : Math.max(0, 1 - (t - p.dark[1]) * 9)) : 0;
  const zoom = cam.zoom * (1 + 0.012 * hit + 0.05 * boom * Math.cos(after * 16));

  const lz = pincel(uid, {...cam, zoom}, {left: '#5a6bff', right: '#ffc07a', l: 0.5 + 0.35 * hit + 0.3 * boom, r: 0.6 + 0.3 * hit + 0.3 * boom, edge: C.edge});
  const {D, P, Fr, pr, ball, w2, poly, clip, solid, decal} = lz;
  const headC = P(W.headP);
  const K = lz.escala(headC);
  const [ax, ay] = pr(headC);
  lz.dots('d', C.ink, 3.5);
  const BIG = 'M-1500 -1500H2600V3400H-1500Z';

  /* ================================================================ fondo */
  let bg = '';
  lz.def(`<radialGradient id="${uid}s"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".25" stop-color="${C.amber}" stop-opacity=".55"/><stop offset=".6" stop-color="${C.jacket}" stop-opacity=".22"/><stop offset="1" stop-color="${C.pink}" stop-opacity="0"/></radialGradient><radialGradient id="${uid}v"><stop offset="0" stop-color="#3b2bd0" stop-opacity=".6"/><stop offset=".6" stop-color="#2a1a80" stop-opacity=".22"/><stop offset="1" stop-color="#120c33" stop-opacity="0"/></radialGradient>`);
  const far = w2([540, 860, -1500]);
  bg += `<ellipse cx="${n1(far[0])}" cy="${n1(far[1])}" rx="1000" ry="1050" fill="url(#${uid}v)" opacity="${(0.75 + 0.25 * hit).toFixed(2)}"/>`;
  // piso de puntos
  let floor = '';
  for (let i = -11; i <= 11; i++) {
    for (let j = 0; j < 17; j++) {
      const q = w2([540 + i * 135, 1600, -1750 + j * 135]);
      if (q[0] < -20 || q[0] > 1100) continue;
      floor += `<circle cx="${n1(q[0])}" cy="${n1(q[1])}" r="${n1(4.6 * q[2])}" opacity="${(0.12 + (0.55 * j) / 17).toFixed(2)}"/>`;
    }
  }
  bg += `<g fill="${C.sky}">${floor}</g>`;
  // túnel de aros: cada golpe del bombo lo recorre hacia atrás, como una bocina
  for (let j = 10; j >= 0; j--) {
    const lag = b - j * 0.09;
    const q = beatAt(p, (lag * 60) / p.bpm).hit;
    const r = (470 + j * 26) * (1 + 0.07 * q + 0.1 * boom * Math.sin(after * 11 - j * 0.7));
    const z = -330 - j * 165;
    const c = NEON[(((j - (after >= 0 ? Math.floor(b) : 0)) % 5) + 5) % 5];
    const pts: V[] = [];
    for (let i = 0; i <= 56; i++) {
      const a = (i / 56) * Math.PI * 2;
      pts.push([540 + Math.cos(a) * r, Math.min(1598, 930 + Math.sin(a) * r * 1.12), z]);
    }
    const d = poly(pts);
    const kk = w2([540, 900, z])[2];
    const o = (0.85 - j * 0.06) * (0.45 + 0.55 * q + 0.4 * boom) * (1 - dim * 0.88);
    bg += `<path d="${d}" fill="none" stroke="${c}" stroke-width="${n1(46 * kk)}" opacity="${(o * 0.2).toFixed(3)}"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${n1(17 * kk)}" opacity="${o.toFixed(3)}"/><path d="${d}" fill="none" stroke="#fff" stroke-width="${n1(4.5 * kk)}" opacity="${(o * 0.75).toFixed(3)}"/>`;
  }
  // láser: abanicos lentos, nada de estrobo
  if (after >= 0) {
    for (let i = 0; i < 10; i++) {
      const s = i % 2 ? 1 : -1;
      const o: V = [540 + s * 620, 1500, -900];
      const a = -Math.PI / 2 - s * (0.12 + 0.13 * Math.floor(i / 2) + 0.16 * Math.sin(t * 1.6 + i * 0.6));
      const far2 = (e: number): V => [o[0] + Math.cos(a + e) * 2600, o[1] + Math.sin(a + e) * 2600, 100];
      const c = [C.lime, C.sky, C.pink, C.lime, C.amber][Math.floor(i / 2)];
      bg += `<path d="${poly([o, far2(-0.012), far2(0.012)])}" fill="${c}" opacity="${(0.34 * cl(after * 6)).toFixed(2)}"/><path d="${poly([o, far2(0)], false)}" stroke="#fff" stroke-width="2.5" opacity="${(0.5 * cl(after * 6)).toFixed(2)}"/>`;
    }
    bg += `<circle cx="${n1(far[0])}" cy="${n1(far[1] + 60)}" r="${n1(420 + 900 * (1 - Math.exp(-after * 3)))}" fill="url(#${uid}s)" opacity="${(boom * 0.95).toFixed(2)}"/>`;
  }
  if (dim > 0) bg += `<rect x="-600" y="-600" width="2300" height="3200" fill="#07060f" opacity="${(dim * 0.62).toFixed(2)}"/>`;

  /* ================================================================ personaje */
  const f = W.face;
  const H = Fr(W.H);
  const T = Fr(W.B);
  const chest = P(W.chest);
  const pelvis = P(W.pelvis);
  const hsy = 1 + W.st * 0.13;
  const hsx = 1 / Math.sqrt(hsy);
  const hp = (q: V): V => at(headC, H, [q[0] * hsx, q[1] * hsy, q[2]]);

  /* pelo */
  const lock = (j: number) => {
    const pts = W.hair[j].map(P);
    const r = HAIR[j][3];
    return {j, z: pts[0][2] - headC[2], pts, blob: {balls: pts.map((v, i) => ball(v, r * (j === 11 ? [0.4, 0.78, 1, 1.08, 1, 0.7, 0.16] : [1, 1.12, 1.18, 1.14, 1, 0.72, 0.28])[i])), chain: true, k: 20 * K} as Blob};
  };
  const locks = HAIR.map((_, j) => lock(j));
  const strands = (ls: typeof locks) => {
    let s = '';
    for (const l of ls) {
      const r = HAIR[l.j][3];
      for (const o of [-0.45, 0.1, 0.55]) {
        const q = l.pts.map((v, i) => {
          const a = pr(v);
          return `${n1(a[0] + o * r * a[2] * [1, 1.1, 1.1, 1, 0.8, 0.5, 0.1][i])} ${n1(a[1])}`;
        });
        s += `M${q.slice(0, 6).join('L')}`;
      }
    }
    return `<path d="${s}" fill="none" stroke="#6f63e0" stroke-width="${n1(3.2 * K)}" stroke-linejoin="round" stroke-linecap="round" opacity=".4"/>`;
  };
  const back = locks.filter((l) => l.z <= -8);
  const front = locks.filter((l) => l.z > -8 && l.j !== 11);
  const dye = locks[11];
  const crown: Blob = {balls: [ball(hp([0, -34, -28]), 146), ball(hp([0, 30, -50]), 132)], k: 40 * K};
  let who = solid([crown, ...back.map((l) => l.blob)], {fill: C.hair, dark: C.hairS, inside: strands(back), dot: 0.3});

  /* torso: chamarra abierta, playera y capucha */
  const shoulder = W.shoulders.map(P);
  const neck = P(W.neck);
  const breathe = 1 + 0.012 * Math.sin(t * 3);
  const torso: Blob[] = [
    {balls: [ball(at(pelvis, T, [0, 90, 0]), 112), ball(pelvis, 112), ball(mid(pelvis, chest, 0.55), 116), ball(chest, 116 * breathe)], chain: true},
    {balls: [ball(shoulder[0], 60), ball(shoulder[1], 60)], k: 46 * K},
  ];
  const tee = outline([{balls: [ball(at(chest, T, [0, -92, 74]), 52), ball(at(chest, T, [0, 20, 92]), 56), ball(at(mid(pelvis, chest, 0.4), T, [0, 0, 96]), 66), ball(at(pelvis, T, [0, 90, 90]), 74)], chain: true}], [0, 9 * K, 17 * K], 5);
  const bolt = decal(at(chest, T, [0, 34, 116]), T.r, T.d, 40, `<path d="M-.95 0H-.6L-.4 -.55L-.15 .6L.1 -.8L.35 .45L.55 0H.95" fill="none" stroke="${C.lime}" stroke-width=".17" stroke-linecap="round" stroke-linejoin="round"/>`);
  who += solid([{balls: [-1, 0, 1].map((s) => ball(at(neck, T, [s * 62, 14 - Math.abs(s) * -10, -34]), 54)), chain: true}], {fill: '#d93313', dark: C.jacketS});
  who += solid(torso, {fill: C.jacket, dark: C.jacketS, inside: `<path d="${tee[2]}" fill="${C.ink}"/><path d="${tee[1]}" fill="${C.lime}"/><path d="${tee[0]}" fill="${C.tee}"/>${bolt}`});
  // cuello
  who += solid([{balls: [ball(at(neck, T, [0, 34, 22]), 44), ball(mid(neck, headC, 0.45), 45)], chain: true}], {fill: '#a0603c', dark: C.skinS, root: true, edge: false, rim: 0.5});

  /* audífonos */
  const cup = (s: number) => {
    const c = hp([s * 158, 12, -4]);
    const out = mul(H.r, s);
    let q = solid([{balls: [ball(hp([s * 140, 12, -4]), 50), ball(hp([s * 166, 12, -4]), 47)], chain: true}], {fill: '#232050', dark: C.ink, ink: 4.6});
    if (out[2] > 0.02) q += decal(add(c, out, 52), H.f, H.d, 42, `<circle r="1" fill="${C.ink}"/><circle r=".84" fill="${C.lime}"/><circle r=".6" fill="#232050"/><circle r=".3" fill="${C.lime}" opacity="${(0.5 + 0.5 * hit).toFixed(2)}"/>`);
    return q;
  };
  const cupZ = [-1, 1].map((s) => mul(H.r, s)[2]);
  /** diadema: el lado lejano queda atrás de la cabeza */
  const band = (far: boolean) => {
    const pts: Ball[] = [];
    for (let a = -96; a <= 96; a += 6) {
      const z = norm(at([0, 0, 0], H, [Math.sin(a * RAD), -Math.cos(a * RAD), 0]))[2];
      if (far ? z < -0.02 : z > -0.16) pts.push(ball(hp([170 * Math.sin(a * RAD), 8 - 186 * Math.cos(a * RAD), -12]), 12.5));
    }
    return pts.length > 1 ? solid([{balls: pts, chain: true}], {fill: C.lime, dark: '#5f8a1a', ink: 4.6, rim: 0.3}) : '';
  };
  who += band(true);
  [0, 1].forEach((i) => {
    if (cupZ[i] < -0.05) who += cup(i ? 1 : -1);
  });

  /* cabeza */
  const open = Math.max(0, f.open);
  const hb: Blob[] = [
    {balls: [ball(hp([0, -14, -4]), 136)]},
    {balls: [-1, 1].map((s) => ball(hp([s * 58, 40, 44]), 80)), k: 60 * K},
    {balls: [ball(hp([0, 76 + open * 16, 48]), 66)], k: 60 * K},
    {balls: [ball(hp([0, 34, 128]), 21)], k: 22 * K},
  ];
  const {hs, brows} = cara(lz, H, hp, f, W.look, W.blink, PIEL);
  const [faceInk] = outline(hb, [5 * Math.sqrt(K)], 5);
  who += solid(hb, {fill: C.skin, dark: C.skinS, dot: 0.2, rim: 0.8}) + `<g clip-path="url(#${clip(faceInk)})">${hs}${brows}</g>`;

  /* pelo de enfrente: casco de mechones pegado al cráneo, con raya de lado */
  const cap: Ball[] = [];
  for (let lo = -100; lo <= 100; lo += 14) {
    const part = lo - 24;
    const line0 = -44 + 34 * (Math.abs(part) / 100) ** 1.7 - 7 * Math.exp(-((part / 12) ** 2));
    for (let la = line0; la > -92; la -= 15) {
      const q = onHead(lo, la, 134);
      const n = norm(at([0, 0, 0], H, q));
      const vis = cl((n[2] + 0.14) / 0.3);
      if (vis > 0.02) cap.push(ball(hp(q), 28 * vis));
    }
  }
  const capB: Blob[] = [{balls: cap.length ? cap : [ball(hp([0, -120, 0]), 30)], k: 7 * K}];
  who += solid([...front.map((l) => l.blob), ...capB], {fill: C.hair, dark: C.hairS, inside: strands(front), dot: 0.3, cell: 4.5});
  // brillo del pelo
  {
    const pts: string[] = [];
    for (let lo = -58; lo <= 62; lo += 8) {
      const q = onHead(lo, -66 + 5 * Math.sin(lo * 0.4), 160);
      if (norm(at([0, 0, 0], H, q))[2] > 0.05) pts.push(pr(hp(q)).slice(0, 2).map(n1).join(' '));
    }
    if (pts.length > 2) who += `<path d="M${pts.join('L')}" fill="none" stroke="#8b7dff" stroke-width="${n1(11 * K)}" stroke-linecap="round" stroke-linejoin="round" opacity=".55" stroke-dasharray="${n1(46 * K)} ${n1(15 * K)}"/>`;
  }
  // mechón pintado
  who += solid([dye.blob], {fill: C.dye, dark: C.dyeS, ink: 4.2, dot: 0.3, cell: 4, edge: false, inside: strands([dye])});
  who += band(false);
  [0, 1].forEach((i) => {
    if (cupZ[i] >= -0.05) who += cup(i ? 1 : -1);
  });

  /* ---- brazos y manos */
  const armOf = (i: number) => {
    const s = i ? 1 : -1;
    const [a, e, c] = [shoulder[i], P(W.elbows[i]), P(W.hands[i])];
    const cuff = mid(e, c, 0.8);
    const sleeve: Blob[] = [{balls: [ball(a, 56), ball(mid(a, e, 0.55), 52), ball(mid(a, e, 0.93), 49), ball(mid(e, c, 0.14), 49), ball(mid(e, c, 0.5), 47), ball(cuff, 41)], chain: true}];
    // vivo lima de la manga
    const stripe = [mid(a, e, 0.1), mid(a, e, 0.6), e, mid(e, c, 0.4), cuff].map((v) => pr(v));
    const st = `M${stripe.map((q) => `${n1(q[0] + s * 12 * K)} ${n1(q[1] - 8 * K)}`).join('L')}`;
    const wv = norm(add(c, e, -1));
    const sd = norm(cross(wv, [0, 0, 1]));
    const ring = (k: number, wd: number, col: string) => {
      const o = pr(mid(e, c, k));
      return `<path d="M${n1(o[0] - sd[0] * 70 * K)} ${n1(o[1] - sd[1] * 70 * K)}L${n1(o[0] + sd[0] * 70 * K)} ${n1(o[1] + sd[1] * 70 * K)}" stroke="${col}" stroke-width="${n1(wd * K)}"/>`;
    };
    const arm = solid(sleeve, {fill: C.jacket, dark: C.jacketS, root: true, inside: `<path d="${st}" fill="none" stroke="${C.lime}" stroke-width="${n1(15 * K)}" stroke-linejoin="round"/>${ring(0.86, 42, C.ink)}${ring(0.87, 32, '#d93313')}`});
    const hnd = mano(lz, s, c, cuff, W.hf[i], W.hn[i], W.curls[i], PIEL);
    return {z: c[2], s: c[2] > cuff[2] + 16 ? arm + hnd : hnd + arm};
  };
  const arms = [0, 1].map(armOf);

  /* ================================================================ cabina en 3D */
  const Y = 1190;
  const [x0, x1, z0, z1, yb] = [70, 1010, -120, 175, 1600];
  let booth = '';
  const sideX = cam.yaw > 0 ? x1 : x0;
  booth += `<path d="${poly([[sideX, Y, z0], [sideX, Y, z1], [sideX, yb, z1], [sideX, yb, z0]])}" fill="#17153c" stroke="${C.edge}" stroke-width="${n1(6 * K)}" stroke-linejoin="round"/>`;
  booth += `<path d="${poly([[x0, Y, z1], [x1, Y, z1], [x1, yb, z1], [x0, yb, z1]])}" fill="#1d1a4c" stroke="${C.edge}" stroke-width="${n1(6 * K)}" stroke-linejoin="round"/>`;
  // ecualizador: marca lo que suena
  for (let i = 0; i < 17; i++) {
    const x = x0 + 48 + i * 52.8;
    const w = 13;
    const low = Math.exp(-(((i - 3) / 3) ** 2)) * hit;
    const v = 0.1 + 0.16 * (0.5 + 0.5 * Math.sin(t * 5.1 + i * 1.7)) + 0.62 * low + 0.45 * hit * Math.abs(Math.sin(i * 2.3 + Math.floor(b) * 1.9)) + 0.35 * boom - 0.1 * dim;
    const n = Math.round(cl(v, 0.08, 1) * 9);
    for (let j = 0; j < 9; j++) {
      const y = yb - 60 - j * 34;
      const on = j < n;
      booth += `<path d="${poly([[x - w, y, z1 + 1], [x + w, y, z1 + 1], [x + w, y - 22, z1 + 1], [x - w, y - 22, z1 + 1]])}" fill="${on ? (j > 6 ? C.lime : j > 3 ? C.amber : C.jacket) : '#2b2766'}"/>`;
    }
  }
  booth += `<path d="${poly([[x0 - 14, Y, z0 - 8], [x1 + 14, Y, z0 - 8], [x1 + 14, Y, z1 + 12], [x0 - 14, Y, z1 + 12]])}" fill="#0f0d2a" stroke="#cfcaff" stroke-width="${n1(6 * K)}" stroke-linejoin="round"/><path d="${poly([[x0 - 14, Y, z1 + 12], [x1 + 14, Y, z1 + 12], [x1 + 14, Y + 26, z1 + 12], [x0 - 14, Y + 26, z1 + 12]])}" fill="${C.jacket}" stroke="${C.ink}" stroke-width="${n1(4 * K)}"/>`;
  const X = D([1, 0, 0]);
  const Z = D([0, 0, 1]);
  DECK.forEach((c, i) => {
    booth += decal(P([c[0], Y - 3, c[2] + 34]), X, Z, 128, `<circle r="1.04" fill="#262159" stroke="${C.edge}" stroke-width=".04"/><circle r=".94" fill="#0b0a1c"/><circle r=".78" fill="none" stroke="#39346f" stroke-width=".03"/><circle r=".64" fill="none" stroke="#39346f" stroke-width=".03"/><g transform="rotate(${((W.spin[i] / RAD) % 360).toFixed(1)})"><circle r=".44" fill="${i ? C.lime : C.pink}"/><path d="M-.05 -.92H.05L.03 -.5H-.03Z" fill="#fff"/><path d="M0 0L.4 .16L.33 .29Z" fill="${C.ink}" opacity=".45"/></g><circle r=".07" fill="#fff"/><path d="M-.8 -.35A.88 .88 0 0 1 -.35 -.8" fill="none" stroke="#fff" stroke-width=".05" opacity=".55" stroke-linecap="round"/>`);
  });
  booth += decal(P([540, Y - 2, 24]), X, Z, 100, `<rect x="-.9" y="-1.12" width="1.8" height="2.3" rx=".12" fill="#2a2566" stroke="${C.edge}" stroke-width=".05"/>${[-0.52, 0, 0.52].map((x, i) => `<g transform="translate(${x} -.72)"><circle r=".19" fill="${C.ink}"/><circle r=".14" fill="${[C.jacket, C.lime, C.pink][i]}"/><path d="M0 0V-.17" stroke="#fff" stroke-width=".06" transform="rotate(${n1(Math.sin(b * (1 + i * 0.4) + i) * 120)})"/></g><path d="M${x} -.3V.42" stroke="${C.ink}" stroke-width=".09" stroke-linecap="round"/><rect x="${x - 0.13}" y="${(-0.02 + 0.28 * Math.sin(b * 0.8 + i * 2)).toFixed(2)}" width=".26" height=".13" rx=".05" fill="#fff"/>`).join('')}<circle cx="0" cy=".84" r=".26" fill="${C.ink}"/><circle cx="0" cy=".84" r=".21" fill="${after >= 0 ? C.lime : C.jacket}"/>`);

  /* ================================================================ público, confeti */
  let crowd = '';
  const wake = after >= 0 ? 1 : 0;
  const ppl = Array.from({length: 9}, (_, i) => ({i, x: 540 + (i - 4) * 172 + (random(`px${i}`) - 0.5) * 70, z: 470 + random(`pz${i}`) * 190, h: random(`ph${i}`)})).sort((a, c) => a.z - c.z);
  for (const q of ppl) {
    const lag = random(`pl${q.i}`) * 0.14;
    const bb = b - lag;
    const rise = wake * cl((after - lag) * 5);
    const y = 1515 - q.h * 60 - rise * 74 * Math.abs(Math.sin(Math.PI * bb)) + (1 - wake) * 12 * (0.5 + 0.5 * Math.cos(2 * Math.PI * bb)) * (dim > 0 ? 0 : 1);
    const sw = Math.cos(Math.PI * bb) * 12 * (1 - dim);
    const o: V = [q.x + sw, y, q.z];
    const blobs: Blob[] = [{balls: [ball(P(o), 64)]}, {balls: [ball(P(add(o, [-sw, 96, 0])), 34), ball(P(add(o, [-sw, 170, 0])), 80)], chain: true, k: 16 * K}, {balls: [-1, 1].map((s) => ball(P(add(o, [s * 74 - sw, 150, 0])), 44)), k: 34 * K}];
    if (q.i % 4 === 0) blobs.push({balls: [ball(P(add(o, [0, -72, 0])), 30)], k: 8 * K});
    if (q.i % 4 === 1) for (let a = -100; a <= 100; a += 33) blobs.push({balls: [ball(P(add(o, [62 * Math.sin(a * RAD), -52 * Math.cos(a * RAD) - 6, 0])), 30)], k: 6 * K});
    if (q.i % 4 === 2) blobs.push({balls: [ball(P(add(o, [-56, 40, 0])), 32), ball(P(add(o, [-60, 104, 0])), 20)], chain: true, k: 12 * K}, {balls: [ball(P(add(o, [56, 40, 0])), 32), ball(P(add(o, [60, 104, 0])), 20)], chain: true, k: 12 * K});
    for (const s of [-1, 1]) {
      const up = rise * (q.i % 3 === 1 && s > 0 ? 0 : 1);
      if (up < 0.03) continue;
      const wv = Math.sin(Math.PI * bb + q.i) * 26;
      const sh: V = add(o, [s * 80, 140, 0]);
      const el: V = add(sh, [s * 34, -96 * up, 10]);
      const ha: V = add(el, [s * 4 + wv, -142 * up, 0]);
      blobs.push({balls: [ball(P(sh), 30), ball(P(el), 24), ball(P(ha), 18)], chain: true, k: 12 * K}, {balls: [ball(P(add(ha, [wv * 0.1, -18, 0])), 23)], k: 6 * K});
      for (let g = 0; g < 5; g++) {
        const a = (g - 2) * 0.33 * (g === 0 || g === 4 ? 1.25 : 1) + wv * 0.006;
        blobs.push({balls: [ball(P(add(ha, [0, -20, 0])), 9), ball(P(add(ha, [Math.sin(a) * 62, -20 - Math.cos(a) * 56, 0])), 7.5)], chain: true, k: 4 * K});
      }
    }
    const [e, ink] = outline(blobs, [3.6 * K, 0], 6);
    const [lit] = outline(blobs.map((g) => ({...g, balls: g.balls.map(([x, yy, r]) => [x, yy + r * 0.14, r] as Ball)})), [0], 7);
    const c = NEON[(q.i + (after >= 0 ? Math.floor(b) : 0)) % 5];
    crowd += `<path d="${e}" fill="#4a43a8"/><path d="${ink}" fill="#0d0b24"/><g clip-path="url(#${clip(ink)})"><path d="${BIG}${lit}" fill-rule="evenodd" fill="${c}" opacity="${((0.4 + 0.45 * hit) * (1 - dim * 0.7)).toFixed(2)}"/></g>`;
  }
  const conf = (near: boolean) => {
    if (after < 0) return '';
    let s = '';
    for (let i = 0; i < 90; i++) {
      const z = -500 + random(`cz${i}`) * 1000;
      if (z > 60 !== near) continue;
      const u = after - random(`cd${i}`) * 0.12;
      if (u < 0) continue;
      const sd = i % 2 ? 1 : -1;
      const d = (1 - Math.exp(-1.9 * u)) / 1.9;
      const o: V = [540 + sd * 640 - sd * (near ? 120 + random(`cx${i}`) * 260 : 300 + random(`cx${i}`) * 1900) * d + Math.sin(u * 2.4 + i) * 40, 1500 - (1700 + random(`cy${i}`) * 1900) * d + 185 * u + 18 * u * u, z];
      const [a, c] = [u * (3 + random(`ca${i}`) * 4) + i, u * (2 + random(`cb${i}`) * 3) + i * 2];
      const e1: V = [Math.cos(a) * 17, Math.sin(a) * 17, 0];
      const e2: V = [-Math.sin(a) * Math.cos(c) * 10, Math.cos(a) * Math.cos(c) * 10, Math.sin(c) * 10];
      s += `<path d="${poly([add(add(o, e1), e2), add(add(o, e1), e2, -1), add(add(o, e1, -1), e2, -1), add(add(o, e1, -1), e2)])}" fill="${[C.jacket, C.amber, C.pink, C.lime, C.sky, '#fff'][i % 6]}"/>`;
    }
    return s;
  };
  const behind = arms.filter((a) => a.z < headC[2] - 6);
  const over = arms.filter((a) => a.z >= headC[2] - 6);
  const spot = dim > 0 ? `<ellipse cx="${n1(ax)}" cy="${n1(ay + 120 * K)}" rx="${n1(430 * K)}" ry="${n1(600 * K)}" fill="url(#${uid}v)" opacity="${dim.toFixed(2)}"/>` : '';
  return `<defs>${lz.defs()}</defs>${bg}${spot}${conf(false)}${behind.map((a) => a.s).join('')}${who}${booth}${over.map((a) => a.s).join('')}${conf(true)}${crowd}`;
}
