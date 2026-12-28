import {veterano, type Mano2, type P2} from './elenco';
import {FACE, FK, type Cara, type FaceNum, type Pincel} from './pincel';
import {Spring, add, at, cl, cross, dot, frame, len, mul, norm, RAD, type Frame, type V} from './volumen';

/** Raver de cuerpo completo: el esqueleto baila en 3D con los pies en el piso (y = PISO), se agacha y brinca; lo dibuja plano `veterano` (elenco.ts). */
export const PISO = 1560;
export type RaverMano = 'suelta' | 'baila' | 'puño' | 'alto' | 'duda' | 'sien' | 'muestra' | 'dedo' | 'bolsa' | 'visera' | 'ofrece' | 'suelo';
export interface RaverActo {
  t: number;
  /** dónde está parado [x, z] y hacia dónde voltea el cuerpo (grados) */
  pos?: [number, number];
  giro?: number;
  /** torso: + = hacia adelante; ladeo */
  torso?: [number, number];
  cabeza?: [number, number, number?];
  mira?: [number, number] | 'cam';
  cara?: Cara;
  izq?: RaverMano;
  der?: RaverMano;
  /** paso = lado a lado; pisa = rodillas arriba; quieto */
  baile?: 'paso' | 'pisa' | 'quieto';
  /** cuánto baila (0–1.4) y cuánto se agacha (0–1) */
  ritmo?: number;
  baja?: number;
  vel?: number;
  /** lengua de fuera cuando se concentra */
  lengua?: boolean;
}
export interface RaverProps {
  bpm: number;
  actos: RaverActo[];
  /** brincos: segundo en que despega, segundos en el aire y altura */
  brincos?: Array<[number, number, number]>;
}
const TIPO: Record<RaverMano, Mano2> = {suelta: 'palma', baila: 'puño', puño: 'puño', alto: 'palma', duda: 'palma', sien: 'dedo', muestra: 'puño', dedo: 'dedo', bolsa: 'palma', visera: 'palma', ofrece: 'puño', suelo: 'palma'};
/** px del mundo por unidad del elenco */
export const TALLA = 1.78;

export interface RaverPose {
  pelvis: V;
  chest: V;
  neck: V;
  headP: V;
  B: Frame;
  H: Frame;
  hips: V[];
  knees: V[];
  ankles: V[];
  /** punta del pie: giro e inclinación */
  toes: Frame[];
  shoulders: V[];
  elbows: V[];
  hands: V[];
  hf: V[];
  tipos: Mano2[];
  face: FaceNum;
  look: [number, number];
  blink: number;
  lag: V;
}

const HZ = 120;
const cache = new Map<string, RaverPose[]>();
const LEG = 152;
const ARM = 176;
const PELVIS = PISO - 332;
/** codo o rodilla: dos huesos iguales de largo L doblados hacia `pole` */
const bend = (a: V, c: V, L: number, pole: V): [V, V] => {
  const rel = add(c, a, -1);
  const d = cl(len(rel), 40, L * 1.995);
  const u = norm(rel);
  const out = norm(add(pole, u, -dot(pole, u)));
  return [add(add(a, u, d / 2), out, Math.sqrt(Math.max(0, L * L - (d / 2) ** 2))), add(a, u, d)];
};

export function posar(p: RaverProps, until: number): RaverPose {
  const key = JSON.stringify([p.actos, p.bpm, p.brincos]);
  const S = cache.get(key) ?? [];
  const want = Math.round(until * 60);
  if (S.length > want) return S[want];
  S.length = 0;
  const dt = 1 / HZ;
  const cur = {pos: [540, 0], giro: 0, torso: [0, 0], cabeza: [0, 0, 0], mira: 'cam' as RaverActo['mira'], cara: 'vibe' as Cara, izq: 'baila' as RaverMano, der: 'baila' as RaverMano, baile: 'paso', ritmo: 1, baja: 0, vel: 9, lengua: false};
  let k = 0;
  const pull = (t: number) => {
    while (k < p.actos.length && p.actos[k].t <= t + 1e-6) {
      const {t: _t, ...a} = p.actos[k++];
      Object.assign(cur, a);
    }
  };
  pull(0);
  const three = (a: ArrayLike<number>) => [a[0], a[1], a[2] ?? 0];
  const pos = new Spring(cur.pos);
  const tor = new Spring([cur.giro, ...cur.torso]);
  const cab = new Spring(three(cur.cabeza));
  const amp = new Spring([cur.ritmo, cur.baja]);
  const face = new Spring(FK.map((q) => FACE[cur.cara][q]));
  const look = new Spring([0, 0]);
  const hand: Spring[] = [];
  const dir: Spring[] = [];
  const foot = [-1, 1].map((s) => new Spring([540 + s * 104, 0, 0, 0]));
  let lag: Spring | null = null;
  let lastBlink = -1;
  const N = Math.ceil((until + 2) * HZ);
  for (let n = -120; n <= N; n++) {
    const t = n * dt;
    if (n >= 0) pull(t);
    const b = (t * p.bpm) / 60;
    const fb = b - Math.floor(b);
    const lado = Math.floor(b) % 2 === 0 ? 1 : 0;
    const dn = (0.5 + 0.5 * Math.cos(2 * Math.PI * b)) ** 1.4;
    const side = Math.cos(Math.PI * b);
    const [G, BJ] = amp.go([cur.ritmo, cur.baja], cur.vel, 0.85, dt);
    const [px, pz] = pos.go(cur.pos, 7, 0.9, dt);
    const [gy, ta, tl] = tor.go([cur.giro, ...cur.torso], cur.vel, 0.7, dt);
    const hy = cab.go(three(cur.cabeza), Math.max(11, cur.vel * 1.2), 0.6, dt);
    face.go(FK.map((q) => (q === 'tongue' && !cur.lengua ? 0 : FACE[cur.cara][q])), 20, 0.7, dt);
    // brinco: parábola; antes se comprime y al caer absorbe
    let air = 0;
    let soak = 0;
    for (const [t0, d, h] of p.brincos ?? []) {
      const u = (t - t0) / d;
      if (u > 0 && u < 1) air = 4 * h * u * (1 - u);
      else if (u >= 1) soak = Math.max(soak, 70 * Math.exp(-(t - t0 - d) * 9) * Math.min(1, (t - t0 - d) * 30));
    }
    const tuck = Math.min(1, air / 120);

    /* pies */
    const pisa = cur.baile === 'pisa' ? 1 : 0;
    const quieto = cur.baile === 'quieto';
    const F0 = frame(gy, 0, 0);
    foot.forEach((q, i) => {
      const s = i ? 1 : -1;
      const sube = !quieto && lado === i ? Math.sin(Math.PI * cl(fb * 1.25)) : 0;
      const abre = 98 + (quieto ? 10 : 22 * G * (lado === i ? fb : 1 - fb)) + BJ * 22;
      const g = add(add([px, 0, pz], F0.r, s * abre), F0.f, sube * (pisa ? 40 : 26) * G + (quieto ? i * 16 : 0) - BJ * 10);
      q.go([g[0], g[2], sube * (pisa ? 120 : 52) * G, sube * 26 * G], 40, 0.9, dt);
    });
    const mx = quieto ? 0 : side * 26 * G;
    const pelvis: V = [px + mx * F0.r[0], PELVIS + G * 24 * dn + BJ * 150 + soak - air, pz + mx * F0.r[2] - BJ * 40];
    const T0 = frame(gy + G * 9 * side, 0, tl - G * 5 * side);
    const pit = (ta + G * 4 * dn + BJ * 14) * RAD;
    const up = norm(add(mul(T0.d, -Math.cos(pit)), T0.f, Math.sin(pit)));
    const B: Frame = {r: T0.r, d: mul(up, -1), f: cross(T0.r, mul(up, -1))};
    const chest = add(pelvis, up, 214);
    const neck = add(chest, up, 80);
    const H = frame(gy * 0.55 + hy[0] + 1.6 * Math.sin(t * 1.1), ta * 0.4 + hy[1] + G * 13 * (dn - 0.35), hy[2] + G * 5 * side);
    const headP = add(add(neck, up, 50), H.d, -84);
    lag ??= new Spring(headP);
    lag.go(headP, 21, 0.32, dt);
    if (t - lastBlink > 2.3 + 0.8 * Math.sin(lastBlink * 7)) lastBlink = t;
    look.go(cur.mira === 'cam' ? [cl(-H.f[0] * 1.2, -1, 1), cl(-H.f[1] * 1.2, -1, 1)] : (cur.mira ?? [0, 0]), 26, 0.8, dt);

    /* piernas */
    const hips = [-1, 1].map((s) => at(pelvis, T0, [s * 76, 6, 0]));
    const ankles: V[] = [];
    const knees: V[] = [];
    const toes: Frame[] = [];
    foot.forEach((q, i) => {
      const s = i ? 1 : -1;
      const an: V = [q.x[0], PISO - 58 - q.x[2] - air - tuck * 74, q.x[1] - tuck * 40];
      const [kn, end] = bend(hips[i], an, LEG, add(add(mul(F0.f, 1), F0.r, s * (0.34 + BJ * 0.7)), [0, -0.1, 0]));
      knees.push(kn);
      ankles.push(end);
      toes.push(frame(gy + s * 20, q.x[3] + tuck * 34, 0));
    });

    /* brazos */
    const shoulders = [-1, 1].map((s) => at(chest, B, [s * 168, -62 - G * 7 * side * s, -4]));
    const hands: V[] = [];
    const elbows: V[] = [];
    const hf: V[] = [];
    [cur.izq, cur.der].forEach((h, i) => {
      const s = i ? 1 : -1;
      const sh = shoulders[i];
      const opp = Math.cos(Math.PI * b + (i ? Math.PI : 0));
      const wob = Math.sin(t * 2.2 + i);
      const on = (x: number, y: number, z: number) => at(sh, B, [s * x, y, z]);
      let g: V;
      let f: V;
      let pole: V = [s * 0.95, 0.7, -0.45];
      if (h === 'baila') [g, f] = [on(24 - 34 * opp * G, 84 - 110 * opp * G, 190 + 30 * opp * G), norm([-s * 0.45, -0.85, 0.3])];
      else if (h === 'puño') [g, f] = [on(52, -150 - 90 * dn, 60), [-s * 0.05, -1, 0.2]];
      else if (h === 'alto') [g, f] = [on(70 + 18 * side * s, -300, 20), [s * 0.18 + 0.2 * side, -1, 0.05]];
      else if (h === 'duda') [g, f, pole] = [on(128, 138 + 6 * wob, 100), norm([s * 0.85, -0.5, 0.2]), [s * 0.2, 1, -0.4]];
      else if (h === 'sien') [g, f] = [at(headP, H, [s * 236, -20 + 5 * Math.sin(t * 9), 62]), norm(add(mul(H.r, -s * 0.8), H.d, -0.55))];
      else if (h === 'muestra') [g, f] = [on(150, 40 + 3 * wob, 190), [s * 0.05, -1, 0.05]];
      else if (h === 'dedo') [g, f] = [on(146, -150 + 4 * wob, 80), [0, -1, 0.04]];
      else if (h === 'bolsa') [g, f] = [at(chest, B, [s * 96, 0, 150]), norm(add(mul(B.r, -s), B.d, 0.25))];
      else if (h === 'visera') [g, f] = [at(headP, H, [s * 150, -165, 120]), norm(add(mul(H.r, -s), H.d, -0.12))];
      else if (h === 'ofrece') [g, f] = [on(150, 46 + 5 * wob, 180), [s * 0.12, -1, 0.05]];
      else if (h === 'suelo') [g, f] = [[px + s * 60, PISO - 46, pz + 250], [-s * 0.2, 0.9, 0.3]];
      else [g, f, pole] = [on(64 + 6 * wob, 268, 40 + 26 * opp * G), [s * 0.1, 1, 0.15], [s * 0.8, 0.2, -0.4]];
      const w = Math.max(13, cur.vel * 1.3);
      if (!hand[i]) (hand[i] = new Spring(g), dir[i] = new Spring(norm(f)));
      const tip = [...hand[i].go(g, w, 0.72, dt)] as V;
      const dd = dir[i].go(norm(f), Math.max(16, w), 0.8, dt);
      const [el, end] = bend(sh, tip, ARM, pole);
      elbows.push(el);
      hands.push(end);
      hf.push(norm([...dd] as V));
    });
    if (n >= 0 && n % 2 === 0) {
      const u = (t - lastBlink) / 0.2;
      S.push({
        pelvis, chest, neck, headP, B, H, hips, knees, ankles, toes, shoulders, elbows, hands, hf, tipos: [TIPO[cur.izq], TIPO[cur.der]],
        face: Object.fromEntries(FK.map((q, i) => [q, face.x[i]])) as unknown as FaceNum, look: [look.x[0], look.x[1]], blink: u > 0 && u < 1 ? Math.sin(u * Math.PI) : 0,
        lag: mul(add([...lag.x] as V, headP, -1), 1),
      });
    }
  }
  cache.set(key, S);
  return S[want];
}

/* ------------------------------------------------------------------ del esqueleto al dibujo plano */
/** Proyecta la pose y dibuja al Veterano: `bolsa` va en px de pantalla, encima del pecho. */
export function dibujaRaver(b: Pincel, W: RaverPose, viejo: boolean, bolsa: string) {
  const {w2, Fr, D} = b;
  const o = w2(W.pelvis);
  const S = o[2] * TALLA;
  const U = (v: V): P2 => { const q = w2(v); return [(q[0] - o[0]) / S, (q[1] - o[1]) / S]; };
  const grados = (v: V) => Math.atan2(v[0], -v[1]) / RAD;
  const [B, H] = [Fr(W.B), Fr(W.H)];
  const cuello = U(W.neck);
  const cabeza = U(W.headP);
  const pecho = w2(W.chest)[2];
  const rot = Math.atan2(cuello[0], Math.max(20, -cuello[1]));
  const giro = B.f[0];
  // el torso plano no se angosta como el esqueleto: el hombro va pegado a la chamarra y el codo lo sigue a medias
  const hombro = (i: number): P2 => { const [x, y] = [(i ? 1 : -1) * 90 * (1 - 0.14 * Math.abs(giro)) - giro * 10, -160 * cl(Math.hypot(...cuello) / 165, 0.66, 1.06)]; return [x * Math.cos(rot) - y * Math.sin(rot), x * Math.sin(rot) + y * Math.cos(rot)]; };
  const codo = (i: number): P2 => { const [e, h0, h1] = [U(W.elbows[i]), U(W.shoulders[i]), hombro(i)]; return [e[0] + (h1[0] - h0[0]) * 0.6, e[1] + (h1[1] - h0[1]) * 0.6]; };
  const q = veterano(b.uid, {
    joven: !viejo, bolsa: bolsa && `<g transform="scale(${(1 / S).toFixed(5)}) translate(${(-o[0]).toFixed(2)} ${(-o[1]).toFixed(2)})">${bolsa}</g>`,
    tor: {x: 0, y: 0, rot: rot / RAD, giro, alto: cl(Math.hypot(...cuello) / 165, 0.66, 1.06)},
    cab: {x: cabeza[0], y: cabeza[1], rot: Math.atan2(H.r[1], H.r[0]) / RAD, giro: cl(H.f[0], -0.8, 0.8), pit: cl(H.f[1], -0.6, 0.6)},
    piernas: [0, 1].map((i) => {
      const s = i ? 1 : -1;
      // vistos de frente, cada pie apunta hacia su lado
      const k = cl((Fr(W.toes[i]).f[0] + s * 0.25) * 2.6, -1, 1);
      return {cadera: U(W.hips[i]), rodilla: U(W.knees[i]), pie: U(add(W.ankles[i], [0, 58, 0])), k: Math.sign(k || 1) * Math.max(0.85, Math.abs(k)), rot: cl(Math.asin(cl(W.toes[i].f[1], -1, 1)) / RAD, -10, 40) * 0.8};
    }),
    brazos: [0, 1].map((i) => ({hombro: hombro(i), codo: codo(i), mano: U(W.hands[i]), rot: grados(D(W.hf[i])), tipo: W.tipos[i], tam: cl(w2(W.hands[i])[2] / pecho, 0.85, 1.35), atras: W.hands[i][2] < W.chest[2] - 60})),
    gesto: W.face, mira: W.look, parpado: W.blink, mece: cl(W.lag[0] * 0.16, -14, 14),
  });
  const en = (s: string) => `<g transform="translate(${o[0].toFixed(2)} ${o[1].toFixed(2)}) scale(${S.toFixed(4)})">${s}</g>`;
  return {cuerpo: en(q.cuerpo), adelante: en(q.adelante)};
}
