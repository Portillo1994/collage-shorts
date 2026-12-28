import {outline, type Ball, type Blob} from './contorno';

/**
 * Ajolote dibujado por volumen. No tiene piezas recortadas: en cada cuadro se simula el esqueleto en 3D
 * (cabeza, columna, branquias y manos con inercia), se proyecta y se vuelve a dibujar todo el contorno.
 * x, y en el lienzo; z hacia la cámara (px). Ángulos en grados: giro + = a la derecha, inclinación + = hacia abajo.
 */
export type AjoFace = 'calm' | 'curious' | 'focus' | 'aim' | 'gulp' | 'puffed' | 'shock' | 'shy' | 'laugh' | 'happy' | 'hic';
export type AjoHand = 'rest' | 'open' | 'mouth' | 'belly' | 'wave' | 'reach' | 'up';
export interface AjoAct {
  t: number;
  to?: [number, number, number];
  /** hacia dónde nada el cuerpo: giro e inclinación (−60 = parado, panza a la cámara) y ladeo */
  swim?: [number, number, number?];
  /** hacia dónde ve la cabeza: giro, inclinación, ladeo */
  head?: [number, number, number?];
  /** mirada −1 a 1, o `luz` para seguir a la luz */
  look?: [number, number] | 'luz' | 'cam';
  face?: AjoFace;
  handL?: AjoHand;
  handR?: AjoHand;
  /** < 0 se encoge, > 0 se estira */
  stretch?: number;
  /** fuerza del aleteo de la cola (1) */
  beat?: number;
  /** velocidad del viaje (5 = normal, 12 = zarpazo) */
  speed?: number;
}
export interface AjoLight {
  t: number;
  to: [number, number, number];
}
export interface AjoProps {
  acts: AjoAct[];
  light: AjoLight[];
  /** segundo en que se traga la luz */
  eat?: number;
  /** segundos en que se le escapan burbujas brillantes */
  burps?: number[];
  size?: number;
  /** segundos en que parpadea; sin esto lo hace solo */
  blinks?: number[];
}

type V = [number, number, number];
const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const mul = (a: V, k: number): V => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a: V) => Math.hypot(...a);
const norm = (a: V): V => mul(a, 1 / Math.max(1e-6, len(a)));
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const cl = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n));
const n1 = (n: number) => n.toFixed(1);
const RAD = Math.PI / 180;

/** f = al frente, r = a la derecha de la pantalla cuando ve de frente, d = hacia abajo (panza) */
interface Frame {
  f: V;
  r: V;
  d: V;
}
function frame(yaw: number, pitch: number, roll: number): Frame {
  const [y, p, o] = [yaw * RAD, pitch * RAD, roll * RAD];
  const f: V = [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)];
  const r0: V = [Math.cos(y), 0, -Math.sin(y)];
  const d0 = cross(f, r0);
  return {f, r: add(mul(r0, Math.cos(o)), d0, Math.sin(o)), d: add(mul(d0, Math.cos(o)), r0, -Math.sin(o))};
}
const at = (o: V, F: Frame, p: V): V => add(add(add(o, F.r, p[0]), F.d, p[1]), F.f, p[2]);

/* ------------------------------------------------------------------ cara */
interface FaceNum {
  lidU: number;
  lidL: number;
  /** + = párpado caído hacia afuera (tierno), − = hacia adentro (decidido) */
  ang: number;
  brow: number;
  browAng: number;
  pupil: number;
  smile: number;
  open: number;
  /** ancho de la boca en grados */
  wide: number;
  puff: number;
  /** branquias levantadas */
  perk: number;
  blush: number;
}
const FACE: Record<AjoFace, FaceNum> = {
  calm: {lidU: 0.16, lidL: 0.02, ang: 0.05, brow: 0, browAng: 0, pupil: 1, smile: 0.5, open: 0, wide: 44, puff: 0, perk: 0, blush: 0.4},
  curious: {lidU: 0.0, lidL: 0, ang: 0, brow: 0.7, browAng: 0.25, pupil: 1.15, smile: 0.3, open: 0.16, wide: 26, puff: 0, perk: 0.7, blush: 0.4},
  focus: {lidU: 0.08, lidL: 0.06, ang: -0.05, brow: 0.35, browAng: 0.1, pupil: 1.25, smile: 0.75, open: 0.05, wide: 34, puff: 0, perk: 0.9, blush: 0.5},
  aim: {lidU: 0.4, lidL: 0.28, ang: -0.32, brow: -0.55, browAng: -0.7, pupil: 0.8, smile: 0.9, open: 0, wide: 46, puff: 0.1, perk: -0.9, blush: 0.4},
  gulp: {lidU: 0.3, lidL: 0.45, ang: -0.2, brow: 0.2, browAng: -0.4, pupil: 0.9, smile: 0.2, open: 1.25, wide: 50, puff: 0, perk: -1, blush: 0.4},
  puffed: {lidU: 0, lidL: 0.1, ang: 0, brow: 0.9, browAng: 0.2, pupil: 0.62, smile: -0.1, open: 0, wide: 15, puff: 1, perk: 0.9, blush: 0.9},
  shock: {lidU: 0, lidL: 0, ang: 0, brow: 1.1, browAng: 0.35, pupil: 0.55, smile: -0.2, open: 0.35, wide: 16, puff: 0, perk: 1.2, blush: 0.5},
  hic: {lidU: 0.72, lidL: 0.4, ang: 0, brow: 0.8, browAng: 0.5, pupil: 0.8, smile: 0, open: 0.55, wide: 17, puff: 0.2, perk: 1.3, blush: 0.9},
  shy: {lidU: 0.3, lidL: 0.12, ang: 0.26, brow: 0.45, browAng: 0.8, pupil: 1.1, smile: 0.55, open: 0, wide: 26, puff: 0.15, perk: -0.35, blush: 1.2},
  laugh: {lidU: 0.55, lidL: 0.8, ang: 0.06, brow: 0.7, browAng: 0.35, pupil: 1, smile: 1.1, open: 0.85, wide: 50, puff: 0.15, perk: 0.8, blush: 1.1},
  happy: {lidU: 0.05, lidL: 0.22, ang: 0.05, brow: 0.6, browAng: 0.3, pupil: 1.2, smile: 1.1, open: 0.42, wide: 48, puff: 0, perk: 0.7, blush: 0.9},
};
const FK = Object.keys(FACE.calm) as Array<keyof FaceNum>;

/* ------------------------------------------------------------------ simulación */
const HZ = 90;
const SEG = 15;
const GSEG = 6;
/** raíz y dirección de las 3 branquias de un lado (cabeza) */
const GILL: Array<{p: V; d: V; l: number}> = [
  {p: [112, -72, -36], d: [0.7, -0.9, -0.3], l: 168},
  {p: [134, -30, -52], d: [1, -0.38, -0.4], l: 186},
  {p: [126, 18, -56], d: [0.95, 0.22, -0.5], l: 150},
];
interface State {
  pos: V;
  head: Frame;
  /** columna: puntos y marco de cada tramo, de la nuca a la cola */
  spine: V[];
  fr: Frame[];
  gills: V[][];
  hands: [V, V];
  elbows: [V, V];
  shoulders: [V, V];
  feet: Array<{a: V; b: V; c: V}>;
  face: FaceNum;
  look: [number, number];
  st: number;
  lit: V;
  blink: number;
}
/** resorte con el objetivo suavizado: arranca y frena como con peso */
class Spring {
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
const cache = new Map<string, State[]>();

function lightAt(ks: AjoLight[], t: number): V {
  let i = ks.findIndex((k) => k.t > t);
  if (i === 0) i = 1;
  if (i < 0) return ks[ks.length - 1].to;
  const p = (n: number) => ks[cl(n, 0, ks.length - 1)].to;
  const u = cl((t - ks[i - 1].t) / (ks[i].t - ks[i - 1].t));
  return [0, 1, 2].map((c) => {
    const [a, b, d, e] = [p(i - 2)[c], p(i - 1)[c], p(i)[c], p(i + 1)[c]];
    return 0.5 * (2 * b + (d - a) * u + (2 * a - 5 * b + 4 * d - e) * u * u + (3 * b - a - 3 * d + e) * u ** 3);
  }) as V;
}

function simulate(p: AjoProps, until: number): State[] {
  const key = JSON.stringify([p.acts, p.light, p.eat, p.blinks]);
  const S = cache.get(key) ?? [];
  if (S.length > Math.ceil(until * HZ)) return S;
  S.length = 0;
  const dt = 1 / HZ;
  const cur = {to: [540, 1000, 0] as V, swim: [0, -40, 0], head: [0, 0, 0], look: 'cam' as AjoAct['look'], face: 'calm' as AjoFace, handL: 'rest' as AjoHand, handR: 'rest' as AjoHand, stretch: 0, beat: 1, speed: 5};
  let k = 0;
  const pull = (t: number) => {
    while (k < p.acts.length && p.acts[k].t <= t + 1e-6) {
      const {t: _t, ...a} = p.acts[k++];
      Object.assign(cur, {stretch: 0}, a);
    }
  };
  pull(0);
  const three = (a: number[]) => [a[0], a[1], a[2] ?? 0];
  const pos = new Spring(cur.to);
  const swim = new Spring(three(cur.swim));
  const head = new Spring(three(cur.head));
  const face = new Spring(FK.map((q) => FACE[cur.face][q]));
  const look = new Spring([0, 0]);
  const st = new Spring([0]);
  const beat = new Spring([cur.beat]);
  let phase = 0;
  let dirs: V[] | null = null;
  let gd: V[][] = [];
  let gv: V[][] = [];
  const hand = [new Spring([0, 0, 0]), new Spring([0, 0, 0])];
  let lastBlink = p.blinks ? -9 : 0;
  const N = Math.ceil((until + 1) * HZ);
  for (let n = 0; n <= N; n++) {
    const t = n * dt;
    pull(t);
    const hover: V = [Math.sin(t * 1.3) * 9, Math.sin(t * 1.9) * 13, Math.sin(t * 1.1) * 10];
    pos.go(add(cur.to, hover), cur.speed, 0.82, dt);
    const speed = Math.hypot(...pos.v);
    swim.go(three(cur.swim), Math.max(5, cur.speed), 0.8, dt);
    head.go(three(cur.head).map((v, i) => v + [2.5, 2, 2.2][i] * Math.sin(t * [1.1, 1.7, 1.4][i] + i)), Math.max(10, cur.speed * 1.3), 0.62, dt);
    if (p.blinks) lastBlink = p.blinks.filter((b) => b <= t).pop() ?? -9;
    else if (t - lastBlink > 2.3 + Math.sin(n) * 0.5) lastBlink = t;
    face.go(FK.map((q) => FACE[cur.face][q]), cur.speed > 9 ? 26 : 17, 0.62, dt);
    st.go([cur.stretch], Math.max(12, cur.speed * 1.5), 0.42, dt);
    beat.go([cur.beat + Math.min(1.6, speed / 700)], 7, 1, dt);
    phase += dt * (3.2 + 5.5 * beat.x[0]);

    const P = pos.x as V;
    const H = frame(head.x[0], head.x[1], head.x[2]);
    const B = frame(swim.x[0], swim.x[1], swim.x[2]);
    const lit = lightAt(p.light, t);
    // mirada: hacia la luz, en el marco de la cabeza
    let gaze: [number, number] = [0, 0];
    if (cur.look === 'luz') {
      const e = add(lit, P, -1);
      const z = Math.max(150, dot(e, H.f));
      gaze = [cl((dot(e, H.r) / z) * 0.9, -1, 1), cl(((dot(e, H.d) + 40) / z) * 0.9, -1, 1)];
    } else if (cur.look === 'cam') gaze = [cl(-H.f[0] * 1.1, -1, 1), cl(-H.f[1] * 1.1, -1, 1)];
    else if (cur.look) gaze = cur.look;
    look.go(gaze, 26, 0.8, dt);

    // columna: cada tramo sigue al anterior con retraso y la ola del nado crece hacia la cola
    const back = mul(B.f, -1);
    if (!dirs) dirs = Array.from({length: SEG}, () => back);
    const spine: V[] = [at(P, B, [0, 34, -62])];
    const fr: Frame[] = [];
    let prev = back;
    let R = B.r;
    for (let i = 0; i < SEG; i++) {
      const q = i / (SEG - 1);
      const wave = (0.02 + 0.17 * q ** 1.2) * beat.x[0] * Math.sin(phase - i * 0.52);
      // al estar parado, la cola se curva hacia adelante, como una J
      const curl = 0.055 * cl(-swim.x[1] / 60) * (q > 0.35 ? 1 : 0.2);
      let to = add(add(prev, R, wave), cross(mul(prev, -1), R), curl);
      to = norm(add(to, pos.v as V, -(0.00012 + 0.00022 * q)));
      dirs[i] = norm(add(dirs[i], add(to, dirs[i], -1), Math.min(1, (i === 0 ? 46 : 44 - 16 * q) * dt)));
      const f = mul(dirs[i], -1);
      R = norm(add(R, f, -dot(R, f)));
      fr.push({f, r: R, d: cross(f, R)});
      spine.push(add(spine[i], dirs[i], 41 * (1 + st.x[0] * 0.5)));
      prev = dirs[i];
    }

    // branquias: 6 látigos con resorte
    const perk = face.x[FK.indexOf('perk')];
    const gills: V[][] = [];
    for (let g = 0; g < 6; g++) {
      const s = g < 3 ? -1 : 1;
      const G = GILL[g % 3];
      const up = G.d[1] - perk * 0.38 + (g % 3) * perk * 0.12;
      const root = at(P, H, [G.p[0] * s, G.p[1], G.p[2]]);
      const pts = [root];
      if (!gd[g]) {
        gd[g] = Array.from({length: GSEG}, () => norm(at([0, 0, 0], H, [G.d[0] * s, up, G.d[2]])));
        gv[g] = Array.from({length: GSEG}, () => [0, 0, 0] as V);
      }
      for (let i = 0; i < GSEG; i++) {
        const q = i / (GSEG - 1);
        const sway = 0.09 * Math.sin(t * 2.3 + g * 1.3 - q * 2.2);
        // la punta se riza hacia arriba
        const rest = norm(at([0, 0, 0], H, [(G.d[0] - q * 0.45) * s, up - q * (0.75 - (g % 3) * 0.18) + sway, G.d[2] + q * 0.1 + sway]));
        const to = norm(add(rest, pos.v as V, -(0.0002 + 0.0005 * q)));
        const w = 17 - 7 * q;
        for (let c = 0; c < 3; c++) {
          gv[g][i][c] += (w * w * (to[c] - gd[g][i][c]) - 2 * 0.34 * w * gv[g][i][c]) * dt;
          gd[g][i][c] += gv[g][i][c] * dt;
        }
        gd[g][i] = norm(gd[g][i]);
        pts.push(add(pts[i], gd[g][i], G.l / GSEG));
      }
      gills.push(pts);
    }

    // manos y patas
    const shoulders = [-1, 1].map((s) => at(spine[2], fr[2], [s * 66, 16, 8])) as [V, V];
    const hands: V[] = [];
    const elbows: V[] = [];
    [cur.handL, cur.handR].forEach((h, i) => {
      const s = i ? 1 : -1;
      const F = fr[2];
      const swing = Math.sin(phase * 0.5 + i * 2.4);
      const w = Math.sin(t * 13) * 34;
      const goal: V =
        h === 'mouth' ? at(P, H, [s * 24, 84, 128])
        : h === 'belly' ? at(spine[5], fr[5], [s * 34, 92, 20])
        : h === 'wave' ? add(shoulders[i], [s * (96 + w * 0.9), -92 + Math.abs(w) * 0.25, 70])
        : h === 'reach' ? at(shoulders[i], H, [s * -8, 10, 150])
        : h === 'up' ? add(shoulders[i], [s * 92, -70 + swing * 8, 66])
        : h === 'open' ? at(shoulders[i], F, [s * 104, 34 + swing * 8, 22])
        : at(shoulders[i], F, [s * (66 + 14 * swing), 46, -64 + 30 * swing]);
      if (n === 0) hand[i] = new Spring(add(goal, shoulders[i], -1));
      const rel = hand[i].go(add(goal, shoulders[i], -1), h === 'wave' ? 24 : 13, 0.66, dt) as V;
      const L = 66;
      const d = cl(len(rel), 40, L * 2.25);
      const tip = add(shoulders[i], norm(rel), d);
      const bend = Math.sqrt(Math.max(0, (L * 1.13) ** 2 - (d / 2) ** 2));
      const out = norm(add(add([0, 0.8, -0.2], F.r, s * 0.9), norm(rel), -dot(add([0, 0.8, -0.2], F.r, s * 0.9), norm(rel))));
      hands.push(tip);
      elbows.push(add(add(shoulders[i], norm(rel), d / 2), out, bend * 0.75));
    });
    const feet = [-1, 1].map((s) => {
      const F = fr[7];
      const w = Math.sin(phase * 0.5 + (s > 0 ? 0 : 2.2)) * cl(beat.x[0]);
      const a = at(spine[7], F, [s * 44, 14, 0]);
      const b = at(a, F, [s * (50 + w * 6), 34, 4 + w * 16]);
      return {a, b, c: at(b, F, [s * (18 + w * 10), 30, -40 + w * 24])};
    });
    const b = (t - lastBlink) / 0.2;
    S.push({
      pos: [...P] as V, head: H, spine, fr, gills, hands: hands as [V, V], elbows: elbows as [V, V], shoulders, feet,
      face: Object.fromEntries(FK.map((q, i) => [q, face.x[i]])) as unknown as FaceNum,
      look: [look.x[0], look.x[1]], st: st.x[0], lit, blink: b > 0 && b < 1 ? Math.sin(b * Math.PI) : 0,
    });
  }
  cache.set(key, S);
  return S;
}

/* ------------------------------------------------------------------ dibujo */
const C = {ink: '#35103a', skin: '#ffa3ba', shade: '#a63f8c', belly: '#ffe2d6', gill: '#e02f6f', tip: '#ff7d9c', spot: '#e96a97', fin: '#ff8fb0', lid: '#f27fa4', gold: '#ffd873', moon: '#fff0f6'};
const F0 = 1500;
const CX = 540;
const CY = 900;

export function drawAjolote(p: AjoProps, t: number, uid: string): string {
  const S = simulate(p, t)[Math.round(t * HZ)];
  const size = p.size ?? 1;
  /** proyección; el tamaño del personaje crece desde su cabeza */
  const pr = (v: V): Ball => {
    const w = add(S.pos, add(v, S.pos, -1), size);
    const k = F0 / Math.max(260, F0 - w[2]);
    return [CX + (w[0] - CX) * k, CY + (w[1] - CY) * k, k * size];
  };
  const ball = (v: V, r: number): Ball => {
    const q = pr(v);
    return [q[0], q[1], r * q[2]];
  };
  const K = pr(S.pos)[2];
  const {face: f, head: H} = S;
  const sy = 1 + S.st * 0.34;
  const sx = 1 / Math.sqrt(Math.max(0.4, sy));
  const hp = (q: V): V => at(S.pos, H, [q[0] * sx, q[1] * sy, q[2] * (S.st > 0 ? sx : 1)]);

  const eaten = p.eat !== undefined && t >= p.eat;
  const since = eaten ? t - p.eat! : 0;
  let defs = '';
  let n = 0;
  const clip = (d: string) => {
    const id = `${uid}c${n++}`;
    defs += `<clipPath id="${id}"><path d="${d}"/></clipPath>`;
    return id;
  };
  const BIG = 'M-900 -900H2000V2900H-900Z';

  /** una parte con volumen: tinta más gruesa abajo, sombra propia, panza, luz de luna y luz cálida */
  const solid = (blobs: Blob[], c: V, o: {fill?: string; inside?: string; ink?: number; cell?: number; shade?: number; root?: boolean} = {}) => {
    const w = (o.ink ?? 5) * Math.sqrt(K);
    let [ink, body] = outline(blobs, [w, 0], o.cell ?? 5);
    // `root`: la línea nace adentro del cuerpo, así la pata no se ve pegada
    if (o.root) [ink] = outline(blobs.map((b, i) => (i ? b : {...b, balls: b.balls.map(([x, y, q], j) => [x, y, Math.max(1, q - (j === 0 ? w + 3 * K : j === 1 ? w * 0.5 : 0))] as Ball)})), [w], o.cell ?? 5);
    const push = (dx: number, dy: number, k: number): Blob[] => blobs.map((b) => ({...b, balls: b.balls.map(([x, y, r]) => [x + dx * r, y + dy * r, r * k] as Ball)}));
    const [lit] = outline(push(-0.1, -0.3, 0.98), [0], 6);
    const id = clip(body);
    // luz cálida: filo del lado de la luz
    const to = add(S.lit, c, -1);
    const dist = len(to);
    const warm = eaten ? 0 : cl(1.25 - dist / 620);
    const u = norm(to);
    let s = `<path d="${ink}" fill="${C.ink}" transform="translate(${n1(1.6 * K)} ${n1(2.6 * K)})"/><path d="${body}" fill="${o.fill ?? C.skin}"/><g clip-path="url(#${id})">${o.inside ?? ''}<path d="${BIG}${lit}" fill-rule="evenodd" fill="${C.shade}" opacity="${o.shade ?? 0.42}"/>`;
    const [rim] = outline(push(0.05, 0.12, 0.99), [0], 6);
    s += `<path d="${BIG}${rim}" fill-rule="evenodd" fill="${C.moon}" opacity=".5"/>`;
    if (warm > 0.02) {
      const [far] = outline(push(-u[0] * 0.26, -u[1] * 0.26, 0.97), [0], 6);
      s += `<path d="${BIG}${far}" fill-rule="evenodd" fill="${C.gold}" opacity="${(warm * 0.75).toFixed(2)}"/>`;
    }
    return `${s}</g>`;
  };
  /** dibujo plano pegado a una superficie: normal n, tangentes u y v */
  const decal = (c: V, u: V, v: V, r: number, svg: string) => {
    const o = pr(c);
    const a = pr(add(c, u, r));
    const b = pr(add(c, v, r));
    return `<g transform="matrix(${[a[0] - o[0], a[1] - o[1], b[0] - o[0], b[1] - o[1], o[0], o[1]].map((q) => q.toFixed(2)).join(' ')})">${svg}</g>`;
  };

  /* ---------- cuerpo */
  const RB = [70, 80, 88, 93, 95, 92, 86, 78, 66, 53, 42, 33, 25, 17, 10, 5];
  const breathe = 1 + 0.02 * Math.sin(t * 3.1);
  // el bulto de luz que se traga baja por el cuerpo
  const gulpAt = since > 1 ? cl((since - 1) / 0.7) * 5 : -9;
  const full = eaten && since > 1.5 ? 1 : 0;
  const rb = (i: number) => (RB[i] * breathe + 20 * Math.exp(-((i - gulpAt) ** 2) / 1.6) * (since < 2.2 ? 1 : Math.exp(-(since - 2.2) * 2)) + full * 9 * Math.exp(-((i - 5) ** 2) / 6)) / Math.sqrt(1 + S.st * 0.5);
  const tube = S.spine.map((v, i) => ball(v, rb(i)));
  const fi = (i: number) => S.fr[Math.min(SEG - 1, i)];
  const bellyB = S.spine.slice(0, 13).map((v, i) => ball(add(v, fi(i).d, rb(i) * 0.5), rb(i) * 0.74));
  const [bellyPath] = outline([{balls: bellyB, chain: true}], [0], 6);
  let skin = `<path d="${bellyPath}" fill="${C.belly}"/>`;
  // manchas en la espalda y los costados
  for (let i = 0; i < 34; i++) {
    const q = 1.2 + ((i * 7.31) % 10.5);
    const a = ((i * 137.5) % 230) - 115;
    const j = Math.floor(q);
    const F = fi(j);
    const o = add(S.spine[j], add(S.spine[j + 1], S.spine[j], -1), q - j);
    const nn = add(mul(F.d, -Math.cos(a * RAD)), F.r, Math.sin(a * RAD));
    if (nn[2] < 0.12) continue;
    const r = rb(j);
    skin += decal(add(o, nn, r), cross(nn, F.f), F.f, 5 + ((i * 3.7) % 9), `<circle r="1" fill="${C.spot}" opacity=".75"/>`);
  }
  // brillo que lleva adentro
  const glowI = since < 1 ? -1 : gulpAt;
  const glowP = eaten ? (glowI < 0 ? hp([0, 40, 60]) : add(S.spine[Math.floor(glowI)], fi(Math.floor(glowI)).d, 30)) : S.lit;
  const pulse = 0.85 + 0.15 * Math.sin(t * 7);
  const [gx, gy] = pr(glowP);
  defs += `<radialGradient id="${uid}g"><stop offset="0" stop-color="#fffbe0"/><stop offset=".3" stop-color="#ffe07a" stop-opacity=".95"/><stop offset=".65" stop-color="#ffb347" stop-opacity=".45"/><stop offset="1" stop-color="#ff9a3c" stop-opacity="0"/></radialGradient>`;
  const inner = (r: number, o: number) => `<circle cx="${n1(gx)}" cy="${n1(gy)}" r="${n1(r * K * pulse)}" fill="url(#${uid}g)" opacity="${o.toFixed(2)}"/>`;
  if (eaten && glowI >= 0) skin += inner(190, 0.95);

  const parts: Array<{z: number; s: string}> = [];
  parts.push({z: S.spine[5][2], s: solid([{balls: tube, chain: true}], S.spine[4], {inside: skin})});

  /* ---------- aleta: lomo y cola */
  const fin = (side: 1 | -1, from: number, h: number) => {
    const top: V[] = [];
    const base: V[] = [];
    const m = (SEG - from) * 3;
    for (let i = 0; i <= m; i++) {
      const q = from + i / 3;
      const j = Math.min(SEG - 1, Math.floor(q));
      const o = add(S.spine[j], add(S.spine[j + 1], S.spine[j], -1), q - j);
      const e = i / m;
      const up = mul(fi(j).d, -side);
      const hh = h * Math.sin(Math.PI * Math.min(1, e * 0.94 + 0.02) ** 0.8) * (1 + 0.06 * Math.sin(e * 26 - t * 9));
      base.push(add(o, up, rb(j) * 0.4));
      top.push(add(add(o, up, rb(j) * 0.8 + hh), fi(j).f, -hh * 0.5));
    }
    const P = [...top.map(pr), ...base.reverse().map(pr)];
    const d = `M${P.map((q) => `${n1(q[0])} ${n1(q[1])}`).join('L')}Z`;
    let rays = '';
    for (let i = 3; i < m - 1; i += 3) {
      const a = pr(top[i]);
      const b = pr(base[m - i]);
      rays += `M${n1(b[0])} ${n1(b[1])}L${n1(mix(b[0], a[0], 0.86))} ${n1(mix(b[1], a[1], 0.86))}`;
    }
    return `<path d="${d}" fill="${C.fin}" stroke="${C.ink}" stroke-width="${n1(8 * Math.sqrt(K))}" stroke-linejoin="round" paint-order="stroke"/><path d="${d}" fill="${C.gill}" opacity=".28"/><path d="${rays}" stroke="${C.gill}" stroke-width="${n1(4 * K)}" stroke-linecap="round" opacity=".55" fill="none"/>`;
  };
  const tz = S.spine[10][2] - 1;
  parts.push({z: Math.min(tz, S.spine[5][2] - 1), s: fin(1, 4, 92) + fin(-1, 9, 66)});

  /* ---------- manos y patas */
  const limb = (a: V, b: V, c: V, r: [number, number, number], palm: number, toe: number, spread: number) => {
    const dir = norm(add(c, b, -1));
    const flat = norm([dir[0], dir[1], dir[2] * 0.35]);
    const side = norm(cross(flat, [0, 0, 1]));
    const mid = (u: V, v: V, k: number): V => add(u, add(v, u, -1), k);
    const e1 = mid(a, b, 0.62);
    const e2 = mid(b, c, 0.3);
    const arm: Ball[] = [ball(a, r[0]), ball(e1, mix(r[0], r[1], 0.7)), ball(mid(e1, e2, 0.5), r[1]), ball(e2, r[1]), ball(c, r[2])];
    const blobs: Blob[] = [{balls: arm, chain: true}, {balls: [ball(add(c, flat, palm * 0.5), palm)], k: 16 * K}];
    for (let i = 0; i < 4; i++) {
      const g = (i - 1.5) * spread;
      const d = norm(add(mul(flat, Math.cos(g)), side, Math.sin(g)));
      const L = toe * [0.86, 1.06, 1.04, 0.82][i];
      blobs.push({balls: [ball(add(c, d, palm * 0.6), palm * 0.36), ball(add(c, d, palm * 0.6 + L), palm * 0.3)], chain: true, k: 7 * K});
    }
    return blobs;
  };
  [0, 1].forEach((i) => {
    const z = (S.hands[i][2] + S.shoulders[i][2]) / 2;
    const front = S.hands[i][2] > S.spine[3][2] - 30;
    parts.push({z: front ? Math.max(z, S.spine[5][2] + 2) : S.spine[5][2] - 3, s: solid(limb(S.shoulders[i], S.elbows[i], S.hands[i], [27, 21, 17], 21, 27, 0.5), S.hands[i], {cell: 4, ink: 4.6, shade: 0.34, root: true})});
    const L = S.feet[i];
    parts.push({z: L.b[2] > S.spine[7][2] - 12 ? S.spine[5][2] + 1 : S.spine[5][2] - 4, s: solid(limb(L.a, L.b, L.c, [32, 23, 17], 20, 25, 0.5), L.b, {cell: 4, ink: 4.6, shade: 0.34, root: true})});
  });

  /* ---------- branquias */
  S.gills.forEach((g, gi) => {
    const s = gi < 3 ? -1 : 1;
    const pts: Ball[] = [];
    for (let i = 0; i < GSEG; i++) for (let j = 0; j < 3; j++) pts.push(pr(add(g[i], add(g[i + 1], g[i], -1), j / 3)));
    pts.push(pr(g[GSEG]));
    const m = pts.length - 1;
    let hair = '';
    for (let i = 2; i <= m; i++) {
      const a = pts[i - 1];
      const b = pts[Math.min(m, i + 1)];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const [ux, uy] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
      const e = i / m;
      const L = 40 * K * Math.sin(Math.PI * (0.12 + 0.76 * e)) * (1 + 0.1 * Math.sin(t * 5 + i + gi));
      for (const q of [-1, 1]) {
        const [x, y] = [pts[i][0] - uy * q * L * 0.92 + ux * L * 0.62, pts[i][1] + ux * q * L * 0.92 + uy * L * 0.62];
        hair += `M${n1(pts[i][0])} ${n1(pts[i][1])}Q${n1(pts[i][0] - uy * q * L * 0.7)} ${n1(pts[i][1] + ux * q * L * 0.7)} ${n1(x)} ${n1(y)}`;
      }
    }
    const stem = [{balls: pts.map((q, i) => [q[0], q[1], mix(17, 6, i / m) * K * (i < 3 ? 0.5 + i * 0.17 : 1)] as Ball), chain: true}];
    const [ink, body] = outline(stem, [4.6 * Math.sqrt(K), 0], 4);
    const w = 9 * K;
    parts.push({
      z: S.pos[2] + (g[2][2] - S.pos[2]) * 0.4 + H.r[2] * s * 40 - 30,
      s: `<g fill="none" stroke-linecap="round"><path d="${hair}" stroke="${C.ink}" stroke-width="${n1(w + 8 * Math.sqrt(K))}"/></g><path d="${ink}" fill="${C.ink}"/><path d="${hair}" fill="none" stroke-linecap="round" stroke="${C.gill}" stroke-width="${n1(w)}"/><path d="${hair}" fill="none" stroke-linecap="round" stroke="${C.tip}" stroke-width="${n1(w * 0.4)}" opacity=".8"/><path d="${body}" fill="#f4628f"/>`,
    });
  });

  /* ---------- cabeza */
  const open = Math.max(0, f.open);
  const puff = Math.max(0, f.puff);
  const eyeAt = (s: number): V => [s * 84, -52, 62];
  const hb: Blob[] = [
    {balls: [ball(hp([0, -8, 0]), 112)]},
    {balls: [-1, 1].map((s) => ball(hp([s * (76 + puff * 16), 14 + puff * 6, 22]), 80 + puff * 24)), k: 60 * K},
    {balls: [ball(hp([0, 18, 82]), 76 + puff * 6)], k: 60 * K},
    {balls: [ball(hp([0, 40 + open * 58, 52 - open * 8]), 70 + open * 12)], k: 60 * K},
    {balls: [-1, 1].map((s) => ball(hp(eyeAt(s)), 53)), k: 26 * K},
  ];
  /** punto en la cara: lon + a la derecha, lat + hacia abajo */
  const skinPt = (lon: number, lat: number): {p: V; n: V} => {
    const [a, b] = [lon * RAD, lat * RAD];
    const q: V = [(150 + puff * 26) * Math.sin(a) * Math.cos(b), 12 + (96 + open * 34) * Math.sin(b), 8 + 150 * Math.cos(a) * Math.cos(b)];
    return {p: hp(q), n: norm(at([0, 0, 0], H, [q[0] / 1.1, q[1], q[2]]))};
  };
  let hs = '';
  const [faceInk] = outline(hb, [5.4 * Math.sqrt(K)], 5);
  let brows = '';
  // barbilla clara
  const [chin] = outline([{balls: [-1, 0, 1].map((s) => ball(hp([s * 62, 66 + open * 40, 52]), 58)), k: 50 * K, }], [0], 6);
  const chinSvg = `<path d="${chin}" fill="${C.belly}" opacity=".9"/>`;
  // pecas en la frente y chapetas
  for (const [lo, la, r] of [[-8, -58, 9], [10, -66, 6], [0, -42, 5], [-24, -70, 6], [28, -62, 7], [62, -8, 6], [-64, -4, 7], [70, 8, 4], [-72, 10, 4]]) {
    const q = skinPt(lo, la);
    if (q.n[2] > 0.1) hs += decal(q.p, norm(cross(H.d, q.n)), norm(cross(q.n, H.r)), r, `<circle r="1" fill="${C.spot}" opacity=".7"/>`);
  }
  for (const s of [-1, 1]) {
    const q = skinPt(s * 50, 12);
    if (q.n[2] > 0) hs += decal(q.p, norm(add(H.r, q.n, -dot(H.r, q.n))), H.d, 27, `<ellipse rx="1.15" ry=".72" fill="#ff5d86" opacity="${cl(f.blush * 0.5).toFixed(2)}"/>`);
    const nn = skinPt(s * 8, -4);
    if (nn.n[2] > 0) hs += decal(nn.p, H.r, H.d, 4.5, `<ellipse rx="1" ry=".8" fill="${C.ink}" opacity=".7"/>`);
  }
  // luz en los cachetes, antes de tragar
  if (eaten && glowI < 0) hs += inner(230, 0.9 * cl(since * 5));

  // boca
  const wide = Math.max(8, f.wide);
  const lip = (u: number, lower: boolean) => {
    const lift = f.smile * 17 * u * u;
    const lat = 21 - lift - (lower ? 0 : open * 9 * (1 - u * u)) + (lower ? open * 48 * Math.sqrt(Math.max(0, 1 - u * u)) : 0);
    return skinPt(u * wide, lat);
  };
  const U: string[] = [];
  const Lw: string[] = [];
  for (let i = -12; i <= 12; i++) {
    const a = lip(i / 12, false);
    const b = lip(i / 12, true);
    if (a.n[2] > -0.05) U.push(pr(a.p).slice(0, 2).map(n1).join(' '));
    if (b.n[2] > -0.05) Lw.unshift(pr(b.p).slice(0, 2).map(n1).join(' '));
  }
  const lw = 6.5 * K;
  if (U.length > 2) {
    if (open > 0.035) {
      const d = `M${U.join('L')}L${Lw.join('L')}Z`;
      const mid = clip(d);
      const tg = skinPt(0, 21 + open * 47);
      hs += `<path d="${d}" fill="#5b0f3d"/><g clip-path="url(#${mid})">${decal(tg.p, H.r, H.d, 46, `<ellipse rx="1" ry=".62" fill="#ff6f8f"/><ellipse cy="-.12" rx=".62" ry=".26" fill="#ff9fb2"/>`)}</g><path d="${d}" fill="none" stroke="${C.ink}" stroke-width="${n1(lw)}" stroke-linejoin="round"/>`;
    } else hs += `<path d="M${U.join('L')}" fill="none" stroke="${C.ink}" stroke-width="${n1(lw)}" stroke-linecap="round" stroke-linejoin="round"/>`;
    // comisuras
    for (const s of [-1, 1]) {
      const a = lip(s, false);
      if (a.n[2] > 0.05) hs += decal(a.p, H.r, H.d, 13, `<path d="M${-0.5 * s} -.5Q${0.55 * s} -.1 ${-0.1 * s} .7" fill="none" stroke="${C.ink}" stroke-width=".42" stroke-linecap="round"/>`);
    }
  }

  // ojos: esferas que sobresalen; todo lo de adentro se aplana con la perspectiva
  for (const s of [-1, 1]) {
    const nl = norm([s * 0.36, -0.1, 0.93]);
    const nn = norm(at([0, 0, 0], H, nl));
    if (nn[2] < 0.12) continue;
    const u = norm(add(H.r, nn, -dot(H.r, nn)));
    const v = norm(cross(nn, u));
    const c = add(hp(eyeAt(s)), nn, 30);
    const id = `${uid}e${s + 1}`;
    defs += `<clipPath id="${id}"><circle r="1"/></clipPath>`;
    const blink = S.blink * (1 - f.lidL * 0.6);
    const lu = cl(f.lidU + blink * (1.02 - f.lidU - f.lidL * 0.5));
    const ll = cl(f.lidL);
    const yu = -1.08 + 2.05 * lu;
    const yl = 1.08 - 2.0 * ll;
    const tilt = f.ang * s * 0.9;
    // bizco cuando la luz está pegada a la nariz
    const near = eaten ? 0 : cl(1.3 - len(add(S.lit, S.pos, -1)) / 420) * 0.34;
    const px = cl(S.look[0] * 0.52 - s * (0.06 + near), -0.55, 0.55);
    const py = cl(S.look[1] * 0.46, -0.5, 0.5);
    const pu = 0.42 * f.pupil;
    const ir = 0.6 + 0.05 * f.pupil;
    // párpado de arriba: borde curvo; el de abajo sube como una sonrisa
    const eu = `M-1.4 ${(yu - tilt * 1.4 + 0.18).toFixed(2)}Q0 ${(yu - 0.16 + lu * 0.5).toFixed(2)} 1.4 ${(yu + tilt * 1.4 + 0.18).toFixed(2)}`;
    const el = `M-1.4 ${(yl + 0.7 * ll + 0.1).toFixed(2)}Q0 ${(yl - 0.75 * ll).toFixed(2)} 1.4 ${(yl + 0.7 * ll + 0.1).toFixed(2)}`;
    hs += decal(c, u, v, 47, `<circle r="1.09" fill="${C.lid}"/><circle r="1.09" fill="${C.ink}" opacity="${cl((yl - yu) * 1.5 - (ll > 0.6 ? 0.5 : 0)).toFixed(2)}"/><g clip-path="url(#${id})"><circle r="1.05" fill="#fffaf2"/><ellipse cy="-1" rx="1.3" ry=".62" fill="#8a6fb5" opacity=".35"/><g transform="translate(${px.toFixed(3)} ${py.toFixed(3)})"><circle r="${ir.toFixed(3)}" fill="#0f6f7c"/><circle r="${(ir * 0.9).toFixed(3)}" fill="#22c3bd"/><ellipse cy=".2" rx="${(ir * 0.62).toFixed(3)}" ry="${(ir * 0.5).toFixed(3)}" fill="#a6ffe4" opacity=".75"/><circle r="${pu.toFixed(3)}" fill="#1d0b26"/><circle cx="-.2" cy="-.25" r=".19" fill="#fff"/><circle cx=".2" cy=".2" r=".08" fill="#fff" opacity=".9"/>${!eaten && len(add(S.lit, S.pos, -1)) < 700 ? '<circle cx=".12" cy="-.16" r=".09" fill="#ffd873"/>' : ''}</g><path d="${eu}V-3H-1.4Z" fill="${C.lid}"/><path d="${eu}" fill="none" stroke="${C.ink}" stroke-width=".2" opacity="${ll > 0.7 ? 0 : 1}"/>${ll > 0.03 ? `<path d="${el}V3H-1.4Z" fill="${C.skin}"/><path d="${el}" fill="none" stroke="${C.ink}" stroke-width="${(0.13 + 0.1 * ll).toFixed(2)}"/>` : ''}</g>`);
    // ceja
    const by = -1.2 - f.brow * 0.24;
    const ba = f.browAng * s * 0.24;
    if (nn[2] > 0.3) brows += decal(c, u, v, 47, `<path d="M-.62 ${(by - ba).toFixed(2)}Q0 ${(by - 0.24).toFixed(2)} .62 ${(by + ba).toFixed(2)}" fill="none" stroke="#9c2560" stroke-width=".25" stroke-linecap="round"/>`);
  }
  parts.push({z: Math.max(S.pos[2] + 10, S.spine[5][2] + 0.5), s: solid(hb, S.pos, {inside: chinSvg, ink: 5.4, shade: 0.34}) + `<g clip-path="url(#${clip(faceInk)})">${hs}</g>${brows}`});
  // una mano en la boca o hacia la lente va encima de la cara
  const handsUp = [0, 1].filter((i) => S.hands[i][2] > S.pos[2] + 95);
  if (handsUp.length) for (const q of parts) if (q.s === '') q.z = 0;

  parts.sort((a, b) => a.z - b.z);
  // halo de la luz que lleva adentro
  const halo = eaten ? `<circle cx="${n1(gx)}" cy="${n1(gy)}" r="${n1(430 * K * pulse)}" fill="url(#${uid}g)" opacity=".34"/>` : '';
  return `<defs>${defs}</defs>${halo}${parts.map((q) => q.s).join('')}`;
}

/** La luz (una burbuja encendida) y las burbujas que se le escapan. */
export function drawGlow(p: AjoProps, t: number, uid: string): string {
  const sim = simulate(p, t);
  const S = sim[Math.round(t * HZ)];
  const pr = (v: V): Ball => {
    const k = F0 / Math.max(260, F0 - v[2]);
    return [CX + (v[0] - CX) * k, CY + (v[1] - CY) * k, k];
  };
  const eaten = p.eat !== undefined && t >= p.eat;
  let s = `<defs><radialGradient id="${uid}G"><stop offset="0" stop-color="#fffbe0"/><stop offset=".16" stop-color="#ffe88f" stop-opacity=".95"/><stop offset=".4" stop-color="#ffbe55" stop-opacity=".38"/><stop offset="1" stop-color="#ff9a3c" stop-opacity="0"/></radialGradient></defs>`;
  const bub = (x: number, y: number, r: number, gold: number, o = 1) =>
    `<g transform="translate(${n1(x)} ${n1(y)})" opacity="${o.toFixed(2)}">${gold > 0 ? `<circle r="${n1(r * 4.6)}" fill="url(#${uid}G)" opacity="${(gold * 0.8).toFixed(2)}"/>` : ''}<circle r="${n1(r)}" fill="${gold > 0 ? '#fff3bd' : '#c9f6ff'}" fill-opacity="${gold > 0 ? 0.85 : 0.16}" stroke="${gold > 0 ? '#fffdf0' : '#d8faff'}" stroke-width="${n1(Math.max(1.6, r * 0.11))}"/><path d="M${n1(-r * 0.6)} ${n1(-r * 0.15)}A${n1(r * 0.62)} ${n1(r * 0.62)} 0 0 1 ${n1(-r * 0.05)} ${n1(-r * 0.62)}" fill="none" stroke="#fff" stroke-width="${n1(r * 0.16)}" stroke-linecap="round"/></g>`;
  if (!eaten) {
    // estela
    for (let i = 14; i > 0; i--) {
      const u = t - i * 0.045;
      if (u < 0) continue;
      const [x, y, k] = pr(lightAt(p.light, u));
      s += `<circle cx="${n1(x + Math.sin(i * 9) * 9)}" cy="${n1(y + Math.cos(i * 7) * 9)}" r="${n1((9 - i * 0.55) * k)}" fill="#ffe08a" opacity="${(0.75 - i * 0.048).toFixed(2)}"/>`;
    }
    const [x, y, k] = pr(S.lit);
    s += bub(x, y, 30 * k * (1 + 0.05 * Math.sin(t * 8)), 1);
  }
  // burbujas al soltar aire: salen de la boca y suben tambaleándose
  const puffs: Array<{t: number; n: number; gold: boolean}> = [...(p.burps ?? []).map((u) => ({t: u, n: 6, gold: true})), ...(p.eat !== undefined ? [{t: p.eat + 0.02, n: 12, gold: false}] : [])];
  for (const b of puffs) {
    if (t < b.t) continue;
    const from = sim[Math.round(b.t * HZ)];
    for (let i = 0; i < b.n; i++) {
      const u = t - b.t - i * 0.045;
      if (u < 0 || u > 2.6) continue;
      const a = i * 2.4;
      const o = at(from.pos, from.head, [Math.sin(a) * 26, 58, 160]);
      const spread = 1 - Math.exp(-u * 4);
      const [x, y, k] = pr([o[0] + Math.cos(a) * (150 + (i % 3) * 40) * spread + Math.sin(u * 5 + a) * 14, o[1] + Math.sin(a) * 50 * spread - 210 * u - 90 * u * u, o[2] + 60 * spread]);
      const r = (b.gold ? 11 : 8) + ((i * 7) % 13);
      s += bub(x, y, r * k * Math.min(1, u * 9), b.gold ? 0.75 : 0, cl((2.6 - u) * 2));
    }
  }
  return s;
}
