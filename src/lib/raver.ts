import {random} from 'remotion';
import {outline, type Ball, type Blob} from './contorno';
import {cara, FACE, FING, FK, INK, mano, mid, type Cara, type FaceNum, type Pincel} from './pincel';
import {Spring, add, at, cl, cross, dot, frame, len, mul, n1, norm, RAD, type Frame, type V} from './volumen';

/** Raver de cuerpo completo dibujado por volumen: baila con los pies en el piso (y = PISO), se agacha, brinca y envejece. */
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
const DEDOS: Record<RaverMano, number[]> = {
  suelta: [0.35, 0.42, 0.5, 0.55, 0.25, 0.08], baila: FING.pump, puño: FING.pump, alto: FING.high, duda: FING.wide, sien: FING.one, muestra: [0.7, 0.75, 0.8, 0.85, 0.1, 0.05],
  dedo: FING.one, bolsa: [0.2, 0.25, 0.3, 0.35, 0.1, 0.05], visera: [0.1, 0.1, 0.12, 0.16, 0.1, 0.03], ofrece: [0.7, 0.75, 0.8, 0.85, 0.1, 0.05], suelo: [0.6, 0.6, 0.7, 0.8, 0.3, 0.1],
};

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
  hn: V[];
  curls: number[][];
  face: FaceNum;
  look: [number, number];
  blink: number;
  lag: V;
}

const HZ = 120;
const cache = new Map<string, RaverPose[]>();
const LEG = 208;
const ARM = 152;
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
  const curl = [cur.izq, cur.der].map((h) => new Spring(DEDOS[h]));
  const hand: Spring[] = [];
  const dir: Spring[] = [];
  const foot = [-1, 1].map((s) => new Spring([540 + s * 74, 0, 0, 0]));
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
      const abre = 66 + (quieto ? 14 : 22 * G * (lado === i ? fb : 1 - fb)) + BJ * 26;
      const g = add(add([px, 0, pz], F0.r, s * abre), F0.f, sube * (pisa ? 40 : 26) * G + (quieto ? i * 16 : 0) - BJ * 10);
      q.go([g[0], g[2], sube * (pisa ? 120 : 52) * G, sube * 26 * G], 40, 0.9, dt);
    });
    const mx = quieto ? 0 : side * 26 * G;
    const pelvis: V = [px + mx * F0.r[0], 1122 + G * 20 * dn + BJ * 215 + soak - air, pz + mx * F0.r[2] - BJ * 40];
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
    const hips = [-1, 1].map((s) => at(pelvis, T0, [s * 50, 18, 0]));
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
    const shoulders = [-1, 1].map((s) => at(chest, B, [s * 98, -40 - G * 7 * side * s, -4]));
    const hands: V[] = [];
    const elbows: V[] = [];
    const hf: V[] = [];
    const hn: V[] = [];
    [cur.izq, cur.der].forEach((h, i) => {
      const s = i ? 1 : -1;
      const sh = shoulders[i];
      const opp = Math.cos(Math.PI * b + (i ? Math.PI : 0));
      const wob = Math.sin(t * 2.2 + i);
      const on = (x: number, y: number, z: number) => at(sh, B, [s * x, y, z]);
      let g: V;
      let f: V;
      let m: V;
      let pole: V = [s * 0.95, 0.7, -0.45];
      if (h === 'baila') [g, f, m] = [on(26 - 30 * opp * G, 96 - 74 * opp * G, 176 + 30 * opp * G), norm([-s * 0.5, -0.75, 0.55]), [-s * 0.6, 0, -0.8]];
      else if (h === 'puño') [g, f, m] = [on(70, -150 - 80 * dn, 60), [-s * 0.05, -1, 0.2], [-s * 0.4, 0, 1]];
      else if (h === 'alto') [g, f, m] = [on(84 + 18 * side * s, -272, 20), [s * 0.18 + 0.2 * side, -1, 0.05], [0, 0, 1]];
      else if (h === 'duda') [g, f, m] = [on(176, 72 + 6 * wob, 120), norm([s * 0.85, -0.12, 0.5]), [0, -1, 0.25]];
      else if (h === 'sien') [g, f, m] = [at(headP, H, [s * 196, 8 + 5 * Math.sin(t * 9), 62]), norm(add(add(mul(H.r, -s * 0.75), H.d, -0.62), H.f, 0.1)), mul(H.f, -1)];
      else if (h === 'muestra') [g, f, m] = [on(176, 34 + 3 * wob, 178), [s * 0.05, -1, 0.05], [0, 0, 1]];
      else if (h === 'dedo') [g, f, m] = [on(150, -150 + 4 * wob, 110), [0, -1, 0.04], [0, 0, 1]];
      else if (h === 'bolsa') [g, f, m] = [at(chest, B, [s * 20, 40, 122]), norm(add(mul(B.r, -s), B.d, 0.25)), mul(B.f, -1)];
      else if (h === 'visera') [g, f, m] = [at(headP, H, [s * 112, -76, 152]), norm(add(mul(H.r, -s), H.f, 0.12)), H.d];
      else if (h === 'ofrece') [g, f, m] = [on(172, 26 + 5 * wob, 168), [s * 0.12, -1, 0.05], [0, 0, 1]];
      else if (h === 'suelo') [g, f, m] = [[px + s * 10, PISO - 40, pz + 250], [-s * 0.2, 0.8, 0.5], [0, 0.4, -1]];
      else [g, f, m, pole] = [on(62 + 6 * wob, 262, 34 + 26 * opp * G), [s * 0.1, 1, 0.15], [-s, 0, 0.1], [s * 0.5, 0.2, -1]];
      const w = Math.max(13, cur.vel * 1.3);
      if (!hand[i]) (hand[i] = new Spring(g), dir[i] = new Spring([...norm(f), ...m]));
      const tip = [...hand[i].go(g, w, 0.72, dt)] as V;
      const dd = dir[i].go([...norm(f), ...m], Math.max(16, w), 0.8, dt);
      curl[i].go(DEDOS[h], 20, 0.8, dt);
      const [el, end] = bend(sh, tip, ARM, pole);
      elbows.push(el);
      hands.push(end);
      hf.push(norm(dd.slice(0, 3) as V));
      const nn = dd.slice(3) as V;
      hn.push(norm(add(nn, hf[i], -dot(nn, hf[i]))));
    });
    if (n >= 0 && n % 2 === 0) {
      const u = (t - lastBlink) / 0.2;
      S.push({
        pelvis, chest, neck, headP, B, H, hips, knees, ankles, toes, shoulders, elbows, hands, hf, hn, curls: curl.map((c) => [...c.x]),
        face: Object.fromEntries(FK.map((q, i) => [q, face.x[i]])) as unknown as FaceNum, look: [look.x[0], look.x[1]], blink: u > 0 && u < 1 ? Math.sin(u * Math.PI) : 0,
        lag: mul(add([...lag.x] as V, headP, -1), 1),
      });
    }
  }
  cache.set(key, S);
  return S[want];
}

/* ------------------------------------------------------------------ dibujo */
export const ROPA = {jacket: '#12bfae', jacketS: '#0c3f7a', forro: '#ff3f8e', tee: '#fff1d6', pants: '#ff5a1f', pantsS: '#8c1746', lime: '#dcff2e'};
const PIEL = {skin: '#c98757', dark: '#7a3560', lid: '#b5754a', lashes: false};
/** rizos: ángulo alrededor de la cabeza y altura (− = arriba) */
const RIZOS: Array<[number, number]> = [];
for (const [lat, n] of [[-90, 1], [-66, 7], [-44, 10], [-22, 11], [0, 11], [22, 11]]) {
  for (let i = 0; i < n; i++) {
    const lon = (((i + (Math.abs(lat) % 4 ? 0.5 : 0)) / n) * 360 + 180) % 360 - 180;
    if ((Math.abs(lon) < 66 && lat > -46) || (Math.abs(lon) < 100 && lat > -14)) continue;
    RIZOS.push([lon, lat]);
  }
}

/** Devuelve las piezas por capas: brazos de atrás, cuerpo con cabeza y brazos de adelante. */
export function dibujaRaver(b: Pincel, W: RaverPose, t: number, viejo: boolean, volante: string) {
  const {P, D, Fr, pr, ball, solid, clip, decal} = b;
  const headC = P(W.headP);
  const K = b.K();
  const cell = Math.max(2.6, Math.min(5, 5 * K));
  const H = Fr(W.H);
  const B = Fr(W.B);
  const chest = P(W.chest);
  const pelvis = P(W.pelvis);
  const neck = P(W.neck);
  const hp = (q: V): V => at(headC, H, q);
  const hair = viejo ? '#4a4080' : '#2a1c5e';
  const hairS = viejo ? '#231a52' : '#130c33';

  /* piernas y tenis */
  const legs = [0, 1].map((i) => {
    const s = i ? 1 : -1;
    const [h, kn, an] = [P(W.hips[i]), P(W.knees[i]), P(W.ankles[i])];
    const T = Fr(W.toes[i]);
    const st = [mid(h, kn, 0.2), mid(h, kn, 0.7), kn, mid(kn, an, 0.4), mid(kn, an, 0.94)].map(pr);
    const stripe = `<path d="M${st.map((q) => `${n1(q[0] + s * 26 * K)} ${n1(q[1])}`).join('L')}" fill="none" stroke="${ROPA.lime}" stroke-width="${n1(11 * K)}" stroke-linejoin="round"/>`;
    const leg = solid([{balls: [ball(h, 62), ball(mid(h, kn, 0.5), 61), ball(kn, 55), ball(mid(kn, an, 0.5), 56), ball(mid(kn, an, 0.93), 60)], chain: true}], {fill: ROPA.pants, dark: ROPA.pantsS, inside: stripe, cell});
    const sole = [at(an, T, [0, 48, -40]), at(an, T, [0, 50, 24]), at(an, T, [0, 48, 84])].map(pr);
    const shoe = solid([{balls: [ball(at(an, T, [0, 18, -30]), 37), ball(at(an, T, [0, 14, 20]), 36), ball(at(an, T, [0, 26, 78]), 32)], chain: true}], {
      fill: '#fff6ea', dark: '#7a6ad8', cell,
      inside: `<path d="M${sole.map((q) => `${n1(q[0])} ${n1(q[1])}`).join('L')}" fill="none" stroke="${ROPA.forro}" stroke-width="${n1(24 * K)}" stroke-linecap="round"/>`,
    });
    return {z: kn[2] + an[2], s: shoe + leg};
  }).sort((a, c) => a.z - c.z);
  let who = legs.map((l) => l.s).join('');

  /* rizos: se mecen con retraso */
  const L = D(mul(W.lag, 0.34));
  const rizo = RIZOS.map(([lon, lat], i) => {
    const j = random(`rz${i}`);
    const alto = lat < -30 ? 1 : 0.55;
    const R = viejo ? (lat < -30 ? 136 : 126) : 146 + 12 * j;
    const q: V = [R * Math.sin(lon * RAD) * Math.cos(lat * RAD), -12 + R * Math.sin(lat * RAD), -8 + R * Math.cos(lon * RAD) * Math.cos(lat * RAD)];
    const c = add(hp(q), L, alto);
    return {c, z: c[2] - headC[2], r: viejo ? (lat < -30 ? 40 + 6 * j : 26) : 48 + 9 * j, j};
  });
  const rulo = (ls: typeof rizo) => ls.map((q) => {
    const [x, y, r] = ball(q.c, q.r * 0.52);
    const a = q.j * 6.28;
    return `M${n1(x + r * Math.cos(a))} ${n1(y + r * Math.sin(a))}A${n1(r)} ${n1(r)} 0 1 1 ${n1(x + r * Math.cos(a + 4.2))} ${n1(y + r * Math.sin(a + 4.2))}`;
  }).join('');
  const melena = (ls: typeof rizo) => (ls.length ? solid([{balls: ls.map((q) => ball(q.c, q.r)), k: 12 * K}], {fill: hair, dark: hairS, cell, dot: 0.25, inside: `<path d="${rulo(ls)}" fill="none" stroke="${viejo ? '#d9d4ff' : '#7a62e6'}" stroke-width="${n1(5 * K)}" stroke-linecap="round" opacity="${viejo ? 0.85 : 0.6}"/>`}) : '');
  who += melena(rizo.filter((q) => q.z <= 10));

  /* torso: chamarra abierta con capucha */
  const sh = W.shoulders.map(P);
  who += solid([{balls: [-1, 0, 1].map((s) => ball(at(neck, B, [s * 54, 8 + Math.abs(s) * 10, -30]), 48)), chain: true}], {fill: ROPA.forro, dark: '#7a1a78', cell});
  who += solid([{balls: [ball(at(pelvis, B, [0, 10, 0]), 88), ...W.hips.map((q) => ball(P(q), 60))], k: 30 * K}], {fill: ROPA.pants, dark: ROPA.pantsS, cell});
  const torso: Blob[] = [
    {balls: [ball(at(pelvis, B, [0, -22, 0]), 97), ball(mid(pelvis, chest, 0.5), 96), ball(chest, 100 + 1.5 * Math.sin(t * 3))], chain: true},
    {balls: [ball(sh[0], 54), ball(sh[1], 54)], k: 40 * K},
  ];
  const tee = outline([{balls: [ball(at(chest, B, [0, -80, 66]), 40), ball(at(chest, B, [0, 10, 84]), 44), ball(at(mid(pelvis, chest, 0.4), B, [0, 0, 84]), 52), ball(at(pelvis, B, [0, 40, 80]), 56)], chain: true}], [0, 13 * K], cell);
  const dib = decal(at(chest, B, [0, 40, 104]), B.r, B.d, 34, `<path d="M-1 .5V-.2L0 -.8L1 -.2V.5M-.5 .5V.05L0 -.25L.5 .05V.5" fill="none" stroke="${ROPA.forro}" stroke-width=".2" stroke-linejoin="round"/>`);
  const borde = [-1.1, -0.6, 0, 0.6, 1.1].map((u) => pr(at(pelvis, B, [u * 100, 52 - 16 * u * u, 70])));
  const cierre = `<path d="M${borde.map((q) => `${n1(q[0])} ${n1(q[1])}`).join('L')}" fill="none" stroke="${ROPA.forro}" stroke-width="${n1(34 * K)}" stroke-linejoin="round"/><path d="${tee[1]}" fill="${ROPA.forro}"/><path d="${tee[0]}" fill="${ROPA.tee}"/>${dib}`;
  who += solid(torso, {fill: ROPA.jacket, dark: ROPA.jacketS, inside: cierre, cell});
  who += volante;
  who += solid([{balls: [ball(at(neck, B, [0, 30, 18]), 38), ball(mid(neck, headC, 0.45), 40)], chain: true}], {fill: '#a9693f', dark: PIEL.dark, root: true, edge: false, rim: 0.5, cell});

  /* cabeza */
  const f = W.face;
  const open = Math.max(0, f.open);
  const hb: Blob[] = [
    {balls: [ball(hp([0, -14, -4]), 134)]},
    {balls: [-1, 1].map((s) => ball(hp([s * 54, 42, 42]), 80)), k: 60 * K},
    {balls: [ball(hp([0, 82 + open * 16, 46]), 68)], k: 60 * K},
    {balls: [ball(hp([0, 34, 128]), 23)], k: 22 * K},
    {balls: [-1, 1].map((s) => ball(hp([s * 138, 16, -10]), 27)), k: 8 * K},
  ];
  const {hs, brows, skinPt, flat} = cara(b, H, hp, f, W.look, W.blink, {...PIEL, brow: viejo ? '#332a66' : '#1d1548'});
  let edad = '';
  if (viejo) {
    // barba corta y canosa: del cachete a la barbilla, con bigote
    const orilla = (u: number) => (Math.abs(u) > 0.62 ? 30 - ((Math.abs(u) - 0.62) / 0.38) * 26 : Math.abs(u) > 0.3 ? 23 + ((Math.abs(u) - 0.3) / 0.32) * 7 : 19 + (Math.abs(u) / 0.3) * 4);
    const arr: string[] = [];
    const aba: string[] = [];
    for (let i = -14; i <= 14; i++) {
      const u = i / 14;
      const a = pr(skinPt(u * 88, orilla(u)).p);
      const c = pr(hp([u * 150, 60 + 150 * Math.sqrt(1 - u * u * 0.8) + open * 16, 60 * (1 - Math.abs(u))]));
      arr.push(`${n1(a[0])} ${n1(a[1])}`);
      aba.push(`${n1(c[0])} ${n1(c[1])}`);
    }
    edad = `<path d="M${arr.join('L')}L${aba.reverse().join('L')}Z" fill="#5d5394" stroke="${hairS}" stroke-width="${n1(3 * K)}" stroke-linejoin="round"/>`;
    for (let i = 0; i < 30; i++) {
      const q = skinPt((random(`ba${i}`) - 0.5) * 110, 46 + random(`bb${i}`) * 26);
      const a = pr(q.p);
      if (q.n[2] > 0) edad += `<path d="M${n1(a[0])} ${n1(a[1])}q${n1(3 * K)} ${n1(9 * K)} ${n1(-2 * K)} ${n1(17 * K)}" stroke="${i % 3 ? '#d9d4ff' : hairS}" stroke-width="${n1(3.4 * K)}" fill="none" stroke-linecap="round" opacity=".75"/>`;
    }
    for (const s of [-1, 1]) {
      const q = skinPt(s * 60, 0);
      if (q.n[2] > 0.1) edad += decal(q.p, ...flat(q.n), 24, `<path d="M${-0.3 * s} -.15L${0.5 * s} -.5M${-0.3 * s} .3L${0.5 * s} .55" stroke="${PIEL.dark}" stroke-width=".17" stroke-linecap="round"/>`);
    }
  }
  const [faceInk] = outline(hb, [5 * Math.sqrt(K)], cell);
  who += `${solid(hb, {fill: PIEL.skin, dark: PIEL.dark, dot: 0.2, rim: 0.8, cell})}<g clip-path="url(#${clip(faceInk)})">${edad}${hs}${brows}</g>`;
  who += melena(rizo.filter((q) => q.z > 10));

  /* brazos */
  const arms = [0, 1].map((i) => {
    const s = i ? 1 : -1;
    const [a, e, c] = [sh[i], P(W.elbows[i]), P(W.hands[i])];
    const cuff = mid(e, c, 0.78);
    const st = [mid(a, e, 0.1), mid(a, e, 0.6), e, mid(e, c, 0.4), cuff].map(pr);
    const wv = norm(add(c, e, -1));
    const sd = norm(cross(wv, [0, 0, 1]));
    const o = pr(mid(e, c, 0.83));
    const puno = `<path d="M${n1(o[0] - sd[0] * 64 * K)} ${n1(o[1] - sd[1] * 64 * K)}L${n1(o[0] + sd[0] * 64 * K)} ${n1(o[1] + sd[1] * 64 * K)}" stroke="${ROPA.forro}" stroke-width="${n1(30 * K)}"/>`;
    const sleeve = solid([{balls: [ball(a, 50), ball(mid(a, e, 0.55), 47), ball(mid(a, e, 0.93), 45), ball(mid(e, c, 0.14), 45), ball(mid(e, c, 0.5), 43), ball(cuff, 38)] as Ball[], chain: true}], {
      fill: ROPA.jacket, dark: ROPA.jacketS, root: true, cell,
      inside: `<path d="M${st.map((q) => `${n1(q[0] + s * 10 * K)} ${n1(q[1] - 6 * K)}`).join('L')}" fill="none" stroke="${ROPA.lime}" stroke-width="${n1(12 * K)}" stroke-linejoin="round"/>${puno}`,
    });
    const hnd = mano(b, s, c, cuff, W.hf[i], W.hn[i], W.curls[i], {...PIEL, brow: INK});
    return {i, z: c[2], ez: e[2], s: c[2] > cuff[2] + 16 ? sleeve + hnd : hnd + sleeve};
  });
  const atras = (a: (typeof arms)[0]) => a.z < chest[2] - 40;
  return {atras: arms.filter(atras).map((a) => a.s).join(''), cuerpo: who, adelante: arms.filter((a) => !atras(a))};
}
