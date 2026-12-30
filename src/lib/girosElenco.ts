/**
 * El resto del elenco desde cualquier lado (la banda, Plumón, Larguirucho, Veterano, Alok y los gemelos).
 * Un solo cuerpo que gira: tronco, cabeza y extremidades tienen fondo, y cada quien pone su ropa, su pelo y lo que trae.
 * `gira`: 0 = de frente, 90 = de lado mirando a la derecha, 180 = de espaldas. De frente y quietos se siguen usando los dibujos de elenco.ts e invitados.ts.
 */
import {BANDA, C, TINTA, TAU, altoCarga, caida, ci, cl, corazon, el, enCurva, estrella, f, fideo, final, g, lado, mano2, n, parpadeo, piezas, raya, une, type Fiestero, type P2, type Raya} from './elenco';
import type {Nat} from './actores';
import {asin, camara, curva, pisada, pol, type P3, type PoseGiro} from './giros';

const INK = TINTA;
const RAD = Math.PI / 180;
const L = 8;
/** `nat`: cuerpo con articulaciones, peso y rebote (ver actores.ts); sin él, el baile de siempre */
export type PoseElenco = PoseGiro & {abre?: number; sorpresa?: boolean; nat?: Nat; /** embarazo: 0 = sin panza, 1 = a punto de nacer */ panza?: number};
/** una pieza con su cercanía: z > 0 está del lado de quien mira */
export type Pz = {z: number; svg: string};

export interface Tela {
  sg: number;
  cg: number;
  gira: number;
  s: number;
  d: number;
  b: number;
  T: number;
  Z: number;
  Y: (k: number) => number;
  X: number;
  pieza: ReturnType<typeof piezas>;
  pon: (lat: number, fwd: number) => P2;
  /** punto en la tela: ángulo alrededor del cuerpo y altura */
  en: (fi: number, y: number) => {x: number; z: number};
  /** forma dibujada de frente (o por atrás) y pegada a la tela */
  parche: (p: P2[], atras?: boolean) => string;
  /** línea que rodea el cuerpo: [ángulo, altura]; se corta donde da la vuelta */
  linea: (p: P2[], w: number, col: string, extra?: string) => string;
  punto: (fi: number, y: number, r: number, col: string, ln?: number) => string;
  banda: (k0: number, k1: number, col: string) => string;
}
export interface Cara {
  sg: number;
  cg: number;
  gira: number;
  s: number;
  d: number;
  b: number;
  w: number;
  h: number;
  B: number;
  W: number;
  dir: number;
  per: number;
  /** medio ancho de la cabeza a una altura (−1 = coronilla, 0 = barbilla) */
  medio: (c: number) => number;
  pieza: ReturnType<typeof piezas>;
  pon: (lat: number, fwd: number) => P2;
  piel: ReturnType<typeof camara>['piel'];
  /** punto de la cara a `x` del centro */
  ro: (x: number, abre?: number, A?: number) => {x: number; z: number};
  tez: string;
  /** forma dibujada de frente y pegada a la cara */
  lab: (p: P2[], z?: string) => string;
  pose: PoseElenco;
}
export interface Ficha {
  piel: string;
  /** cadera, separación, grosor y color */
  pierna: [number, number, number, string];
  zapato: string;
  suela?: string;
  /** huarache: se ven los dedos y la correa va de este color; bota: caña de este color hasta media pierna */
  huarache?: string;
  bota?: string;
  tronco: [number, number, number, number];
  fondo: number;
  panza: number;
  ropa: string;
  /** hasta dónde llega, grosor y color */
  manga: [number, number, string];
  brazo: number;
  /** de hombro a muñeca; si falta, sale del cuerpo */
  largo?: number;
  manoTam?: number;
  dentro: (t: Tela) => string;
  /** cosas encima del tronco */
  sobre?: (t: Tela) => Pz[];
  /** cuello de chamarra: tapa la barbilla */
  cuelloAlto?: (t: Tela) => string;
  cabeza: [number, number];
  /** contorno de coronilla a barbilla, lado derecho, medidas de 0 a 1 */
  perfil: P2[];
  nariz: number;
  sube?: number;
  orejas?: boolean;
  cara: (c: Cara) => string;
  pelo: (c: Cara) => {atras: string; encima: string};
  campana?: boolean;
  bombacha?: boolean;
  /** sin la pulsera de festival */
  sinPulsera?: boolean;
  /** dónde pone las manos cuando baila: lado, adelante, altura */
  manos: (k: number, v: number, s: number) => P3;
  trae?: (k: number, x: number, y: number, t: Tela) => string;
  tipos?: [NonNullable<PoseGiro['tipoI']>, NonNullable<PoseGiro['tipoI']>];
}

export const HUEVO: P2[] = Array.from({length: 25}, (_, i): P2 => { const t = i / 24; const q = 1 - t; return [3 * q * q * t * 1.34 + 3 * q * t * t * 1.3, -(q ** 3) - 3 * q * q * t]; });
const CUADRO: P2[] = [...curva([0, -0.985], [0.5, -0.97], [0.94, -0.92], 5), ...curva([0.94, -0.92], [0.98, -0.6], [1, -0.26], 6).slice(1), ...curva([1, -0.26], [0.92, 0.015], [0, 0.03], 10).slice(1)];
export const PERA: P2[] = [...Array.from({length: 13}, (_, i): P2 => { const t = i / 12; const q = 1 - t; return [3 * q * q * t * 0.95 + 3 * q * t * t * 0.8 + t ** 3, -(q ** 3) - 3 * q * q * t - 3 * q * t * t * 0.62 - t ** 3 * 0.36]; }), ...curva([1, -0.36], [0.98, 0.015], [0, 0.015], 10).slice(1)];
export const NORMAL: P2[] = [...Array.from({length: 13}, (_, i): P2 => { const t = i / 12; const q = 1 - t; return [3 * q * q * t * 1.06 + 3 * q * t * t * 1.1 + t ** 3, -(q ** 3) - 3 * q * q * t - 3 * q * t * t * 0.62 - t ** 3 * 0.36]; }), ...curva([1, -0.36], [0.86, 0.0145], [0, 0.029], 10).slice(1)];
export const BOLA: P2[] = [...curva([0, -1], [1.02, -0.99], [1, -0.53], 10), ...curva([1, -0.53], [0.96, 0], [0, 0], 10).slice(1)];

/** de hombro a muñeca */
const largoBrazo = (q: Ficha) => q.largo ?? Math.max(132, q.tronco[0] * 0.5 + q.pierna[0] * 0.35);
export function cuerpo(u: string, b: number, gira: number, q0: Ficha, pose: PoseElenco): string {
  const emb = pose.panza ?? 0;
  const q: Ficha = emb ? {...q0, panza: q0.panza + 128 * emb, tronco: [q0.tronco[0], q0.tronco[1], q0.tronco[2] + 30 * emb, q0.tronco[3] + 4 * emb]} : q0;
  const {s: sg, c: cg, pon, piel} = camara(gira);
  const pieza = piezas(u);
  const N = pose.nat;
  const paso = N ? 0 : pose.anda ?? 0;
  const v = N ? 0 : pose.baile ?? (paso ? 0 : 1);
  const d = caida(b) * v;
  const s = N ? cl(N.vivo.cabeza[0] / 14, -3, 3) : lado(b) * v;
  const y = 22 * d - (paso ? 12 * Math.abs(Math.sin(Math.PI * b)) : 0);
  const [hc, abre, gp, pant] = q.pierna;
  const [ht, wh, wp, wc] = q.tronco;
  /** inclina, dobla y aplasta el tronco desde la cadera: la misma cuenta mueve los puntos y el dibujo */
  const m6 = (() => {
    if (!N) return [1, 0, 0, 1, 0, 0];
    const {incl, dobla, sq, bx, by} = N.p;
    const [si, co, kx, uu] = [Math.sin(incl * RAD), Math.cos(incl * RAD), sq ** -0.6, dobla / ht];
    return [co * kx, si * kx, -uu * co - sq * si, -uu * si + sq * co, -hc * (uu * co + sq * si) + bx, -hc * uu * si + hc * sq * co - hc + by];
  })();
  const M = (x: number, yy: number): P2 => [m6[0] * x + m6[2] * yy + m6[4], m6[1] * x + m6[3] * yy + m6[5]];
  const conM = (svg: string) => (N ? g(`matrix(${m6.map((a) => Math.round(a * 1e4) / 1e4).join(' ')})`, svg) : svg);
  const blando = (x: number, m: number) => m * Math.tanh(x / m);
  const F = q.fondo;
  const [T, Z] = [-hc - ht + y, -hc + 14 + y];
  const Mm = (T + Z) / 2 + 20;
  const quad = (a: number, m: number, c: number, t: number) => (1 - t) ** 2 * a + 2 * t * (1 - t) * m + t * t * c;
  const tY = (yy: number) => cl((yy - T) / (Z - T));
  const pz = (t: number) => quad(-q.panza * 0.3, q.panza, q.panza * 0.15, t) * sg;
  const A = (yy: number) => quad(wh, wp * 1.14, wc, tY(yy));
  const en = (fi: number, yy: number) => { const a = A(yy); const r = piel(fi, a, a * F); return {z: r.z, x: r.x + pz(tY(yy))}; };
  const tela: Tela = {
    sg, cg, gira, s, d, b, T, Z, pieza, pon, en, Y: (k) => T + (Z - T) * k, X: Math.max(wh, wp, wc) * 1.2 + 30,
    parche: (p, atras) => pol(p.map(([a, c]) => [en((atras ? 180 : 0) + asin(a / A(c)), c).x, c] as P2)),
    linea: (p, w, col, extra = '') => { let D = ''; let on = false; for (const [fi, yy] of p) { const r = en(fi, yy); if (r.z < -0.1) on = false; else { D += `${on ? 'L' : 'M'}${n(r.x)} ${n(yy)}`; on = true; } } return D ? raya(D, w, col, extra) : ''; },
    punto: (fi, yy, r, col, ln = 0) => { const e = en(fi, yy); return e.z < 0.12 ? '' : el(e.x, yy, r * (0.35 + 0.65 * e.z), r, col, ln); },
    banda: (k0, k1, col) => `<rect x="-300" y="${n(T + (Z - T) * k0)}" width="600" height="${n((Z - T) * (k1 - k0))}" fill="${col}"/>`,
  };

  /** pierna con rodilla y zapato que rueda del talón a la punta */
  const pieN = (k: number): Pz => {
    const p = N!.p;
    const [la, fw, al, ro] = k < 0 ? [p.pl, p.pf, p.ps, p.pr] : [p.ql, p.qf, p.qs, p.qr];
    const [x, z] = pon(k * (abre + la), fw - k * 10 * Math.abs(sg) * (1 - Math.min(1, Math.abs(fw) / 40)));
    const punta = gira + k * 42 * (1 - Math.abs(sg) * 0.8);
    const e = Math.sin(punta * RAD);
    const [t, dir] = [30 + 36 * Math.abs(e), e < 0 ? -1 : 1];
    const r = ro * Math.abs(e) * RAD;
    const bola = t * 0.42;
    const eje = r > 0 ? bola : -24;
    const vi = (k < 0 ? N!.vivo.pieI : N!.vivo.pieD)[1];
    const dobla = (r > 0 ? r * Math.exp(-al / 34) : 0) - cl(vi * 1.6 * RAD, -0.35, 0.35) * cl(al / 16) * Math.abs(e);
    const giraP = ([a, c]: P2, o: number, an: number): P2 => [o + (a - o) * Math.cos(an) - c * Math.sin(an), (a - o) * Math.sin(an) + c * Math.cos(an)];
    const enPie = (w: P2): P2 => { const uu = cl((w[0] - bola + 12) / 24); const w1 = uu ? giraP(w, bola, -dobla * uu * uu * (3 - 2 * uu)) : w; const o = giraP(w1, eje, r); return [x + dir * o[0], -al + o[1]]; };
    const base = (yy: number): P2[] => [-30, -10, bola - 12, bola, bola + 12, t].map((a): P2 => [a, yy]);
    const forma: P2[] = [[-29, 0], [-29, -30], ...curva([-29, -34], [-27, -50], [-4, -47]), ...curva([-4, -47], [t * 0.27, -48], [Math.max(18, t * 0.42), -34]).slice(1), ...curva([Math.max(18, t * 0.42), -34], [t - 2, -28], [t, -8]).slice(1), [t, 0], [bola + 12, 0], [bola, 0], [bola - 12, 0], [-10, 0]];
    const zap = pieza(`z${k}`, pol(forma.map(enPie)), q.zapato, L, f(pol([...base(-11), ...base(4).reverse()].map(enPie)), q.suela ?? '#fff') + raya(pol(base(-11).map(enPie), ''), 5) + (q.huarache ? raya(pol([[-30, -38], [-6, -34], [14, -50]].map((w) => enPie(w as P2)), ''), 12, q.huarache) + raya(pol([[t * 0.3, -8], [t * 0.42, -26], [t * 0.36, -48]].map((w) => enPie(w as P2)), ''), 13, q.huarache) + [0.62, 0.8].map((w) => raya(pol([[t * w, -11], [t * w + 2, -20]].map((o) => enPie(o as P2)), ''), 4)).join('') : ''));
    const [cx] = pon(k * abre * 0.72, 0);
    const hip = M(cx + pz(1), Z - 18);
    const tob = enPie([-4, -38]);
    const [mx, my] = [(hip[0] + tob[0]) / 2, (hip[1] + tob[1]) / 2];
    const largo = Math.hypot(hip[0] - tob[0], hip[1] - tob[1]);
    const todo = hc - 38;
    const saca = Math.sqrt(Math.max(0, todo * todo - largo * largo)) * 0.62;
    const rod: P2 = [mx + (sg + k * cg * 0.5) * (saca + al * 0.1), my - al * 0.12];
    if (q.campana) {
      const [a0, a1] = [24, 44];
      return {z, svg: zap + pieza(`c${k}`, `M${n(hip[0] - a0)} ${n(hip[1])}H${n(hip[0] + a0)}Q${n(rod[0] + a0)} ${n(rod[1])} ${n(tob[0] + a1)} ${n(tob[1] + 14)}Q${n(tob[0])} ${n(tob[1] + 24)} ${n(tob[0] - a1)} ${n(tob[1] + 14)}Q${n(rod[0] - a0)} ${n(rod[1])} ${n(hip[0] - a0)} ${n(hip[1])}Z`, pant, L, raya(`M${n(tob[0] - 60)} ${n(tob[1] - 6)}Q${n(tob[0])} ${n(tob[1] + 4)} ${n(tob[0] + 60)} ${n(tob[1] - 6)}`, 4, '#bcd0ff', 'stroke-dasharray="7 7"'))};
    }
    const c: P2[] = [hip, rod, tob];
    const [r1, r2] = [enCurva(c, 0.62), enCurva(c, 0.8)];
    return {z, svg: zap + fideo(c, gp, pant, L) + (q.bota ? fideo([r1, r2, tob], gp + 8, q.bota, L) + fideo([r1, r2, tob], gp - 14, q.bota) : '') + (q.bombacha && k * sg <= 0.2 ? fideo(c.map(([p1, p2]) => [p1 + k * 15 * cg, p2] as P2), 8, C.crema) : '')};
  };
  const pie = (k: number): Pz => {
    if (N) return pieN(k);
    const {fwd, sube} = pisada(b, k, paso);
    const a = paso ? sube : Math.max(0, k * s) * 30 * (1 - d);
    const av = paso ? fwd * Math.min(1, hc / 190) : k * -10 * Math.abs(sg);
    const [x, z] = pon(k * abre, av);
    const [cx] = pon(k * abre * 0.72, 0);
    const [rx] = pon(k * (abre + 10 * d), av * 0.55 + (paso ? 14 + sube * 0.7 : 0));
    const punta = gira + k * 45 * (1 - Math.abs(sg) * 0.8);
    const e = Math.sin(punta * RAD);
    const [t, dir] = [30 + 34 * Math.abs(e), e < 0 ? -1 : 1];
    const zap = g(`translate(${n(x)} ${n(-a)}) rotate(${n(paso ? sube * 0.5 * sg : 0)}) scale(${dir} 1)`, pieza(`z${k}`, `M-29 0V-34Q-27 -50 -4 -46Q${n(t * 0.27)} -48 ${n(Math.max(18, t * 0.42))} -34Q${n(t - 2)} -28 ${n(t)} -8V0Z`, q.zapato, L, `<rect x="-40" y="-11" width="130" height="14" fill="${q.suela ?? '#fff'}"/>${raya('M-40 -11H90', 5)}` + (q.huarache ? raya('M-30 -38L-6 -34L14 -50', 12, q.huarache) + raya(`M${n(t * 0.3)} -8L${n(t * 0.42)} -26L${n(t * 0.36)} -48`, 13, q.huarache) + raya(`M${n(t * 0.62)} -11v-9M${n(t * 0.8)} -11v-9`, 4) : '')));
    const hx = cx + pz(1);
    if (q.campana) {
      const [a0, a1] = [24, 44];
      const kx = rx * 0.9;
      return {z, svg: zap + pieza(`c${k}`, `M${n(hx - a0)} ${n(Z - 12)}H${n(hx + a0)}Q${n(kx + a0)} ${n(-hc * 0.5)} ${n(x + a1)} ${n(-24 - a)}Q${n(x)} ${n(-14 - a)} ${n(x - a1)} ${n(-24 - a)}Q${n(kx - a0)} ${n(-hc * 0.5)} ${n(hx - a0)} ${n(Z - 12)}Z`, pant, L, raya(`M${n(x - 60)} ${n(-44 - a)}Q${n(x)} ${n(-34 - a)} ${n(x + 60)} ${n(-44 - a)}`, 4, '#bcd0ff', 'stroke-dasharray="7 7"') + raya(`M${n(hx + 4)} ${n(Z)}Q${n(kx + 4)} ${n(-hc * 0.5)} ${n(x + 6)} ${n(-20 - a)}`, 4, Math.abs(sg) > 0.4 ? '#bcd0ff' : pant, 'stroke-dasharray="7 7"'))};
    }
    const c: P2[] = [[hx, Z - 18], [rx, -hc * 0.45 + y * 0.6], [x, -40 - a]];
    const [r1, r2] = [enCurva(c, 0.62), enCurva(c, 0.8)];
    return {z, svg: fideo(c, gp, pant, L) + (q.bota ? fideo([r1, r2, c[2]], gp + 8, q.bota, L) : '') + (q.bombacha && k * sg <= 0.2 ? fideo(c.map(([p1, p2]) => [p1 + k * 15 * cg, p2] as P2), 8, C.crema) : '') + zap};
  };
  const quieto = !paso && v === 0;
  const alza = (k: number): P3 => { const [a, e, c] = q.manos(k, 0.5 + 0.5 * k * (paso ? lado(b) : s), s); const lejos = pon(k, 0)[1] < 0; return [a, e + (c < -hc - ht ? (lejos ? 78 : -64) : lejos ? 0 : -26) * sg * sg, c]; };
  const manosN: P2[] = [[0, 0], [0, 0]];
  const brazo = (k: number): Pz & {alto: boolean} => {
    const an0 = paso ? pisada(b, k, paso).fwd : 0;
    const dada = N ? ([0, 0, 0] as P3) : k < 0 ? pose.izq : pose.der;
    const m: P3 = dada ?? (quieto ? [k * (Math.max(wh, wp * 0.92, wc) + 26), 16, -hc - ht * 0.06] : paso && k < 0 !== sg < 0 ? [k * (Math.max(wh, wc) + 16), 16 - an0, -hc - ht * 0.12 - Math.abs(an0) * 0.3] : alza(k));
    let arriba = m[2] < -hc - ht;
    const [hx, hz] = pon(k * (wh - 12), 0);
    let [mx, mz] = pon(m[0], m[1]);
    const [qx] = pon(arriba ? k * (Math.max(wh, Math.abs(m[0])) + 62) : (k * wh + m[0]) / 2 + k * 40, arriba ? m[1] / 2 + 10 : m[1] / 2 - 20);
    let c: P2[] = [[hx + pz(0), T + 34], [qx, arriba ? T + 6 : (T + 34 + m[2] + y) / 2 + 10], [mx, m[2] + y]];
    let tras = 0;
    if (N) {
      // brazo de largo fijo: la mano manda, el codo se dobla solo y la muñeca llega tarde
      const [lat, fwd, up] = k < 0 ? [N.p.ml, N.p.mf, N.p.ma] : [N.p.dl, N.p.df, N.p.da];
      const AL = largoBrazo(q);
      const yy = T + 34 - up * AL;
      const libre = cl((fwd - 0.3) / 0.35);
      const fuera = yy > T - 20 ? A(yy) + 24 : (q.cabeza[0] * 1.15 + 30) * cl((T - 20 - yy) / 60);
      const l0 = wh - 12 + lat * AL;
      [mx, mz] = pon(k * (Math.max(l0, fuera) * (1 - libre) + l0 * libre), fwd * AL);
      arriba = up > 0.2;
      const h = M(hx + pz(0), T + 34);
      const a = M(mx + pz(0.4) * cl(-up), yy);
      const [dx, dy] = [a[0] - h[0], a[1] - h[1]];
      const D = Math.hypot(dx, dy) || 1;
      const saca = Math.sqrt(Math.max(0, (AL * AL) / 4 - (D * D) / 4)) * 1.25;
      const [nx, ny] = [-dy / D, dx / D];
      const l = Math.tanh(3 * (nx * (k * cg - sg * 0.9) + ny * 0.55));
      c = [h, [(h[0] + a[0]) / 2 + nx * saca * l, (h[1] + a[1]) / 2 + ny * saca * l], a];
      const vm = k < 0 ? N.vivo.manoI : N.vivo.manoD;
      const fin = final(c) * RAD;
      tras = blando((Math.sin(fin) * vm[1] + Math.cos(fin) * vm[0]) * 2.2, 40);
      manosN[k < 0 ? 0 : 1] = a;
    }
    const [l1, gm, cm] = q.manga;
    const corte: P2[] = [c[0], [c[0][0] + (c[1][0] - c[0][0]) * l1, c[0][1] + (c[1][1] - c[0][1]) * l1], enCurva(c, l1)];
    const mu = enCurva(c, 0.84);
    const pulgar = Math.abs(sg) > 0.5 ? -Math.sign(sg) : k * Math.sign(cg || 1) * (arriba ? 1 : -1);
    const tipo = (k < 0 ? pose.tipoI : pose.tipoD) ?? (N ? 'palma' : quieto || dada ? (arriba ? 'palma' : 'puño') : paso && k < 0 !== sg < 0 ? 'puño' : q.tipos?.[k < 0 ? 0 : 1] ?? 'palma');
    const [px, py] = c[2];
    const manga = q.ropa === '#ff4f9a' // Plumón: manga de gajos inflados
      ? une([0.05, 0.36, 0.66].map((w, i) => { const [x1, y1] = enCurva(c, w); return [x1, y1, x1, y1, 78 - i * 7] as Raya; }), cm, L) + [0.22, 0.52].map((w) => { const [[x1, y1], [x2, y2]] = [enCurva(c, w), enCurva(c, w + 0.02)]; const l = Math.hypot(x2 - x1, y2 - y1) || 1; const [ux, uy] = [-(y2 - y1) / l, (x2 - x1) / l]; return raya(`M${n(x1 - ux * 25)} ${n(y1 - uy * 25)}Q${n(x1 + ((x2 - x1) / l) * 9)} ${n(y1 + ((y2 - y1) / l) * 9)} ${n(x1 + ux * 25)} ${n(y1 + uy * 25)}`, 5); }).join('')
      : fideo(corte, gm, cm, L);
    const encima = !pose.bulto && mz > hz + 6 && Math.hypot(px - c[0][0], py - c[0][1]) < gm * 2.1; // la mano viene hacia la cámara: va encima de la manga, no detrás
    const dorso = mano2(px, py, (arriba && !dada ? final(c) * 0.5 : final(c)) + tras, pulgar, tipo, q.piel, L * 0.85, q.manoTam ?? 1);
    return {z: hz * 0.7 + mz * 0.3, alto: arriba, svg: (pose.bulto || N ? '' : q.trae?.(k, px, py, tela) ?? '') + fideo(c, q.brazo, q.piel, L) + (l1 < 0.8 && !q.sinPulsera ? ci(mu[0], mu[1], q.brazo * 0.6, INK) + ci(mu[0], mu[1], q.brazo * 0.36, k > 0 ? C.lima : C.rosa) : '') + (encima ? manga + dorso : dorso + manga)};
  };

  /* tronco */
  const [Wh, Wp, Wc] = [wh, wp * 1.14, wc].map((a) => a * Math.hypot(cg, F * sg));
  const [oh, op, oc] = [pz(0), q.panza * sg, pz(1)];
  const tronco = pieza('t', `M${n(-Wh + oh)} ${n(T)}Q${n(oh)} ${n(T - 26)} ${n(Wh + oh)} ${n(T)}Q${n(Wp + op)} ${n(Mm)} ${n(Wc + oc)} ${n(Z)}Q${n(oc)} ${n(Z + 26)} ${n(-Wc + oc)} ${n(Z)}Q${n(-Wp + op)} ${n(Mm)} ${n(-Wh + oh)} ${n(T)}Z`, q.ropa, L, q.dentro(tela), `M${n(Wh * 0.5)} ${n(T - 30)}H300V${n(Z + 30)}H${n(-Wc * 0.3)}Q${n(Wp * 0.6 + op)} ${n(Z - 20)} ${n(Wp * 0.62 + op)} ${n(Mm)}Z`);
  const cosas = q.sobre?.(tela) ?? [];

  /* cabeza: barbilla en y = 0; puede voltear aparte del cuerpo */
  const [cab, cabT, cuello] = (() => {
    const {s: sg, c: cg, pon, piel} = camara(gira + (N?.p.cab ?? 0));
    const giraC = gira + (N?.p.cab ?? 0);
  const [w, h] = q.cabeza;
  const B = w * 1.08;
  const W = Math.hypot(w * cg, B * sg);
  const dir = sg < 0 ? -1 : 1;
  const per = cl((Math.abs(sg) - 0.55) / 0.45);
  const medio = (c: number) => { const i = q.perfil.findIndex((p) => p[1] >= c); if (i <= 0) return i ? 0 : q.perfil[0][0]; const [p1, p2] = [q.perfil[i - 1], q.perfil[i]]; return p1[0] + ((p2[0] - p1[0]) * (c - p1[1])) / (p2[1] - p1[1] || 1); };
  const gau = (a: number, m: number, k: number) => Math.exp(-(((a - m) / k) ** 2));
  const orilla = (k: number) => q.perfil.map(([a, c]): P2 => (k === dir
    ? [k * (W * a ** (1 - 0.35 * per) + per * q.nariz * (19 * gau(c, -0.34, 0.095) - 6 * gau(c, -0.5, 0.07) + 4 * gau(c, -0.17, 0.05))), c * h]
    : [k * W * a * (1 - 0.26 * per * cl((c + 0.36) / 0.36)), c * h]));
  const ro = (x: number, ab = 0.45, a = w) => piel(asin(x / a) * (1 + ab * sg * sg), a, (a * B) / w);
  const k3: Cara = {sg, cg, gira: giraC, tez: q.piel, s, d, b, w, h, B, W, dir, per, medio, pieza, pon, piel, ro, pose, lab: (p, z) => pol(p.map(([a, c]) => { const x = ro(a, 0.7, w * 0.94).x; const m = W * Math.max(0.3, medio(cl(c / h, -1, 0.012))) * (1 - 0.1 * per) - 3; return [cl(x, -m, m), c] as P2; }), z)};
  const oreja: Pz[] = q.orejas === false ? [] : [-1, 1].map((k) => { const [x, z] = pon(k * w * 1.02, -4); const o = Math.abs(sg) > 0.5 ? dir : k * Math.sign(cg); return {z, svg: el(x, -h * 0.42, 14 + 4 * Math.abs(sg), 20, q.piel, L) + raya(`M${n(x - 4 * o)} ${n(-h * 0.42 - 9)}q${9 * o} 8 0 16`, 4)}; });
  const {atras, encima} = q.pelo(k3);
  const ve = ro(0).z > -0.45;
  const cara = pieza('c', pol([...orilla(1), ...orilla(-1).reverse()]), q.piel, L, ve ? [-1, 1].map((k) => { const r = ro(k * w * 0.62, 0.2); return r.z > 0.25 ? el(r.x, -h * 0.27, 12 * r.z, 7, '#ff6a6a') : ''; }).join('') : '', `M${n(W * 0.36)} ${-h - 10}H${n(W * 2)}V20H${n(-W * 0.2)}Q${n(W * 0.68)} ${n(-h * 0.1)} ${n(W * 0.36)} ${-h - 10}Z`);
  const sube = q.sube ?? 8;
  const cuello = `<rect x="${n(-19 - 7 * sg)}" y="-16" width="38" height="${34 + sube}" fill="${q.piel}" stroke="${INK}" stroke-width="${L}"/>`;
  const [cx0, cy0] = M(oh + 9 * sg, T - sube + 10);
  const cabT = N ? `translate(${n(cx0)} ${n(cy0 - 10)}) rotate(${n(N.p.incl * 0.75 + N.p.ladea + N.p.dobla * 0.15 + blando(N.vivo.cabeza[0] * 0.45, 13))})` : `translate(${n(s * 8 + oh + 9 * sg)} ${n(T - sube + 5 * d)}) rotate(${n(s * 7)})`;
  const cab = g(cabT, (cg < 0.2 ? '' : cuello) + atras + oreja.filter((o) => o.z < 12).map((o) => o.svg).join('') + cara + (ve ? q.cara(k3) : '') + oreja.filter((o) => o.z >= 12).map((o) => o.svg).join('') + encima);
    return [cab, cabT, cuello] as const;
  })();

  const [pies, brazos] = [[-1, 1].map(pie).sort((p1, p2) => p1.z - p2.z), [-1, 1].map(brazo).sort((p1, p2) => p1.z - p2.z)];
  const junta = (p: Pz[]) => p.map((o) => o.svg).join('');
  const deLado = Math.abs(sg) > 0.5;
  if (N?.solo === 'brazos') return g(`translate(0 ${n(-N.p.alt)})`, junta(brazos));
  const carga = N?.carga ? g(`translate(${n((manosN[0][0] + manosN[1][0]) / 2)} ${n((manosN[0][1] + manosN[1][1]) / 2)}) rotate(${n(N.p.incl * 0.6 + blando(N.vivo.manoI[0] * 0.25, 8))})`, N.carga) : '';
  return g(N ? `translate(0 ${n(-N.p.alt)})` : `translate(${n(s * 5)} 0)`, junta(pies) + junta(brazos.filter((o) => o.z < -18)) + conM(junta(cosas.filter((o) => o.z < 0))) + (cg < 0.2 ? g(cabT, cuello) : '') + conM(tronco + junta(cosas.filter((o) => o.z >= 0)))
    + junta(brazos.filter((o) => o.z >= -18 && deLado && !o.alto)) + (cg < -0.3 && q.cuelloAlto ? '' : cab) + conM(q.cuelloAlto?.(tela) ?? '') + (cg < -0.3 && q.cuelloAlto ? cab + conM(q.cuelloAlto(tela)) : '')
    + (pose.bulto ? g(`translate(0 ${n(y)})`, pose.bulto) : '') + carga + junta(brazos.filter((o) => o.z >= -18 && (!deLado || o.alto))));
}

/* ------------------------------------------------ piezas de cara y pelo que se comparten */
const cerradoEn = (c: Cara) => c.pose.cerrado ?? parpadeo(c.b + c.w * 0.37);
export const ojosDe = (c: Cara, xo: number, E: number, r: number, pup: number, cejas: number, col = INK) => {
  const G = c.pose.nat?.cara;
  if (G) return [-1, 1].map((k) => {
    const q = c.ro(k * xo);
    if (q.z < 0.12) return '';
    const a = 0.55 + 0.45 * q.z;
    const x = q.x - c.dir * c.per * 5;
    const rr = r * G.ojo;
    const fuera = k * Math.sign(c.cg || 1);
    const iris = [cl(G.mx + c.sg * 0.7, -1, 1) * rr * 0.42, cl(G.my, -1, 1) * rr * 0.4 + 1];
    const yl = -rr + 2 * rr * G.lid;
    const ojo = G.lid > 0.86 ? raya(`M${n(x - rr * 0.8 * a)} ${n(E)}q${n(rr * 0.8 * a)} ${G.arco ? -14 : 11} ${n(rr * 1.6 * a)} 0`, 6.5)
      : g(`translate(${n(x)} ${n(E)}) scale(${n(a * 100) / 100} 1)`, c.pieza(`o${k}`, `M${n(-rr)} 0A${n(rr)} ${n(rr)} 0 1 1 ${n(rr)} 0A${n(rr)} ${n(rr)} 0 1 1 ${n(-rr)} 0Z`, '#fff', L * 0.74, ci(iris[0], iris[1], pup * G.pup, col) + (col !== INK ? ci(iris[0], iris[1], pup * 0.55 * G.pup, INK) + ci(iris[0] + 5, iris[1] - 5, 4, '#fff') : '')
        + (G.lid > 0.03 ? f(`M${n(-rr - 6)} ${n(-rr - 9)}H${n(rr + 6)}V${n(yl)}H${n(-rr - 6)}Z`, c.tez) + raya(`M${n(-rr - 6)} ${n(yl)}H${n(rr + 6)}`, 6) : '')));
    const [yc, dc] = [E - (cejas || r + 12) - G.alza, 9 * G.ceja];
    return ojo + (cejas || Math.abs(G.ceja) > 0.25 ? raya(`M${n(x - 17 * a)} ${n(yc + dc * fuera)}Q${n(x)} ${n(yc - 5 * (1 - Math.abs(G.ceja)))} ${n(x + 17 * a)} ${n(yc - dc * fuera)}`, 8.5) : '');
  }).join('');
  const mira = c.pose.mira ?? [0, 0];
  return [-1, 1].map((k) => {
    const q = c.ro(k * xo);
    if (q.z < 0.12) return '';
    const a = 0.55 + 0.45 * q.z;
    const x = q.x - c.dir * c.per * 5;
    return (cerradoEn(c) ? raya(`M${n(x - r * 0.75 * a)} ${n(E)}q${n(r * 0.75 * a)} 11 ${n(r * 1.5 * a)} 0`, 6.5) : g(`translate(${n(x)} ${n(E)}) scale(${n(a * 100) / 100} 1)`, ci(0, 0, r, '#fff', L * 0.74) + ci(cl(mira[0] + c.sg * 0.7, -1, 1) * r * 0.42, cl(mira[1], -1, 1) * r * 0.4 + 2, pup, col) + (col !== INK ? ci(cl(mira[0] + c.sg * 0.7, -1, 1) * r * 0.42, 3, pup * 0.55, INK) + ci(5, -4, 4, '#fff') : '')))
      + (cejas ? raya(`M${n(x - 16 * a)} ${n(E - cejas - (c.pose.sorpresa ? 9 : 0))}h${n(32 * a)}`, 8) : '');
  }).join('');
};
export const narizDe = (c: Cara, y: number) => { const q = c.ro(0); return q.z > 0.35 ? raya(`M${n(q.x - 7)} ${n(y)}q${n(7 + c.sg * 6)} 9 14 0`, 5.5) : ''; };
/** boca por medidas: sonrisa, apertura y qué tan redonda */
const bocaN = (c: Cara, by: number, mw0: number) => {
  const G = c.pose.nat!.cara;
  const mw = mw0 * (1 - 0.5 * G.br);
  const H = 34 * G.bh;
  const ey = by - 10 * G.bc + (G.bc < 0 ? 3 : 0);
  const arr = by - (G.bc < 0 ? -G.bc * 16 : 0) - H * G.br * 0.5;
  if (H < 5) return raya(c.lab([...curva([-mw * 0.8, ey], [0, by + 9 * G.bc], [mw * 0.8, ey])], ''), 6.5);
  if (G.br > 0.5) return c.pieza('b', c.lab(Array.from({length: 21}, (_, i): P2 => [mw * 0.95 * Math.cos((i / 20) * TAU), by + H * 0.3 + H * 0.62 * Math.sin((i / 20) * TAU)])), '#5a1238', 5.5, el(c.ro(0, 0.7).x, by + H, mw * 0.6, 9, '#ff7d9c'));
  const sale = 0.86 + 0.2 * G.br;
  return c.pieza('b', c.lab([...curva([-mw, ey + H * G.br * 0.5], [-mw * 0.3, arr], [0, arr]), ...curva([0, arr], [mw * 0.3, arr], [mw, ey + H * G.br * 0.5]), ...curva([mw, ey + H * G.br * 0.5], [mw * sale, by + H], [0, by + H + 1]), ...curva([0, by + H + 1], [-mw * sale, by + H], [-mw, ey + H * G.br * 0.5])]), '#5a1238', 5.5, (G.br < 0.5 && G.bc > 0 ? `<rect x="-160" y="${n(by - 24)}" width="320" height="24" fill="#fff"/>` : '') + el(c.ro(0, 0.7).x, by + H + 3, mw * 0.55, 8, '#ff7d9c'));
};
export const bocaDe = (c: Cara, by: number, mw: number, hondo: number, extra = '') => (c.ro(0).z < -0.2 ? '' : c.pose.nat ? bocaN(c, by, mw) : c.pose.sorpresa
  ? c.pieza('b', c.lab(Array.from({length: 17}, (_, i): P2 => [15 * Math.cos((i / 16) * TAU), by + 3 + 17 * Math.sin((i / 16) * TAU)])), '#5a1238', 5.5)
  : c.pieza('b', c.lab([...curva([-mw, by - 8], [0, by - 1], [mw, by - 8]), ...curva([mw, by - 8], [mw * 0.86, by + hondo], [0, by + hondo + 1]), ...curva([0, by + hondo + 1], [-mw * 0.86, by + hondo], [-mw, by - 8])]), '#5a1238', 5.5, `<rect x="-160" y="${n(by - 16)}" width="320" height="17" fill="#fff"/>` + el(c.ro(0, 0.7).x, by + hondo + 3, mw * 0.55, 8, '#ff7d9c') + extra));
/** gorro de pelo: orilla a distinta altura al frente, en los lados y en la nuca (fracción del alto) */
export const casco = (c: Cara, id: string, col: string, {alto, ancho = 1.06, frente, lados, nuca, dentro = '', minimo = 0.72}: {alto: number; ancho?: number; frente: number; lados: number; nuca: number; dentro?: string; /** qué tan angosta puede quedar la orilla de arriba */ minimo?: number}) => {
  const borde = (fi: number) => { const q = Math.cos(fi * RAD); return q > 0 ? lados + (frente - lados) * Math.sqrt(q) : lados + (nuca - lados) * (-q) ** 0.6; };
  const filo = Array.from({length: 25}, (_, i): P2 => { const al = -90 + i * 7.5; const y = borde(al - c.gira); return [c.W * ancho * Math.max(minimo, c.medio(y)) * Math.sin(al * RAD), y * c.h]; });
  const Wq = c.W * ancho;
  const sube = (k: number, y0: number): P2[] => Array.from({length: 15}, (_, i): P2 => { const q = Math.min(-0.02, y0 / c.h); const y = q + (-1 - q) * Math.sin(((i / 14) * Math.PI) / 2); return [k * Wq * Math.max(c.medio(y), i ? 0 : minimo), c.h * (y < -0.5 ? -0.5 + ((y + 0.5) * (alto - 0.5)) / 0.5 : y)]; });
  return c.pieza(id, `${pol([filo[0], ...sube(-1, filo[0][1]), ...sube(1, filo[24][1]).reverse(), filo[24]], '')}L${filo.slice().reverse().map((p) => p.map(n).join(' ')).join('L')}Z`, col, L, dentro);
};
/** bolitas de pelo pegadas a la cabeza: [ángulo, altura, tamaño]; devuelve las de atrás y las de adelante */
export const bolitas = (c: Cara, p: number[][], col: string, sale = 1) => { const q = p.map(([fi, y, r]) => { const [x, z] = c.pon(c.w * sale * Math.sin(fi * RAD), c.B * sale * Math.cos(fi * RAD)); return {x: x + c.s * 4, y: y * c.h, z, r}; }); const j = (a: typeof q) => (a.length ? une(a.map((o): Raya => [o.x, o.y, o.x, o.y, o.r]), col, L) : ''); return {atras: j(q.filter((o) => o.z < 0)), encima: j(q.filter((o) => o.z >= 0))}; };
export const arete = (c: Cara, lat: number, y: number, r: number, col: string, frente: boolean) => [-1, 1].map((k) => { const [x, z] = c.pon(k * lat, -6); return z >= 4 === frente ? `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(r * (0.55 + 0.45 * Math.abs(c.sg)))}" ry="${r}" fill="none" stroke="${INK}" stroke-width="12"/><ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(r * (0.55 + 0.45 * Math.abs(c.sg)))}" ry="${r}" fill="none" stroke="${col}" stroke-width="5"/>` : ''; }).join('');

/* ------------------------------------------------ 9 a 16. La banda */
const zigzag = (t: Tela, y: number, w: number, col: string) => t.linea([...Array(98)].map((_, i): P2 => [-180 + i * 7.5, y + (i % 4 === 0 ? 24 : i % 4 === 2 ? 0 : 12)]), w, col);
export const escote = (t: Tela, a: number, cae: number, w: number, col = INK, extra = '') => t.linea(curva([-a, t.T], [0, t.T + cae], [a, t.T], 14).map(([x, y]): P2 => [asin(x / (a * 2.2)), y]), w, col, extra);
export const flor = (t: Tela, fi: number, y: number, c: string, k = 1) => { const e = t.en(fi, y); return e.z < 0.12 ? '' : g(`translate(${n(e.x)} ${n(y)}) scale(${n((0.35 + 0.65 * e.z) * k * 100) / 100} ${k})`, [0, 72, 144, 216, 288].map((w) => ci(11 * Math.cos(w * RAD), 11 * Math.sin(w * RAD), 8.5, c)).join('') + ci(0, 0, 6, C.amar)); };
export const pegada = (t: Tela, fi: number, y: number, svg: string) => { const e = t.en(fi, y); return e.z < 0.12 ? '' : g(`translate(${n(e.x)} ${n(y)}) scale(${n(e.z * 100) / 100} 1)`, svg); };
const ROPAS: Record<Fiestero['dibujo'], (t: Tela, q: Fiestero) => string> = {
  rayas: (t, q) => [0.16, 0.4, 0.64, 0.88].map((k) => t.banda(k, k + 0.12, q.ropa2)).join('') + escote(t, 30, 24, 14),
  overol: (t, q) => {
    const Y = t.Y;
    const peto = (atras: boolean) => { const [a, y0] = atras ? [56, 0.5] : [74, 0.36]; return f(t.parche([[-a, Y(y0)], [-a / 2, Y(y0)], [0, Y(y0)], [a / 2, Y(y0)], [a, Y(y0)], [a, Y(0.66)], [-a, Y(0.66)]], atras), q.ropa2, 6); };
    const tir = (atras: boolean) => [-1, 1].map((k) => { const p: P2[] = Array.from({length: 7}, (_, i): P2 => { const u = i / 6; const x = atras ? k * (30 + 46 * u) : k * (60 + 20 * u); return [(atras ? 180 : 0) + asin(x / 146), Y(atras ? 0.52 : 0.4) + (t.T - 10 - Y(atras ? 0.52 : 0.4)) * u]; }); return t.linea(p, 24, INK) + t.linea(p, 13, q.ropa2); }).join('');
    return (t.cg > -0.4 ? peto(false) : '') + (t.cg < 0.4 ? peto(true) : '') + tir(false) + tir(true) + t.banda(0.62, 1.3, q.ropa2) + (Math.abs(t.sg) > 0.2 || t.cg < 0 ? raya(`M-300 ${n(Y(0.62))}H300`, 6).replace('/>', ` opacity="${n(Math.min(1, Math.abs(t.sg) + (t.cg < 0 ? 1 : 0)))}"/>`) : '')
      + [-1, 1].map((k) => t.punto(k * 25, Y(0.43), 9, C.amar, 4)).join('') + (t.cg > 0.1 ? f(t.parche([[-34, Y(0.52)], [0, Y(0.52)], [34, Y(0.52)], [34, Y(0.74)], [0, Y(0.8)], [-34, Y(0.74)]]), '#5f79ff', 5) : '') + (t.cg < -0.1 ? [-1, 1].map((k) => f(t.parche([[k * 24, Y(0.76)], [k * 84, Y(0.76)], [k * 84, Y(0.95)], [k * 54, Y(1)], [k * 24, Y(0.95)]], true), '#5f79ff', 5)).join('') : '');
  },
  chaleco: (t, q) => (t.cg > -0.3 ? f(t.parche([[-34, t.T - 20], [0, t.T - 20], [34, t.T - 20], [20, t.Z + 20], [0, t.Z + 20], [-20, t.Z + 20]]), C.crema, 6) : '')
    + [0.18, 0.36].map((k) => [-52, -34, 34, 52, 128, 146, -128, -146].map((fi) => pegada(t, fi, t.Y(k), f('M-8 8L0 -12L8 8Z', C.lima, 3))).join('')).join('') + escote(t, 26, 190, 10) + escote(t, 26, 190, 4.5, C.amar)
    + pegada(t, 180, t.Y(0.58), f(estrella(0, 0, 46), C.lima, 6) + ci(0, 0, 15, q.ropa2, 5)),
  flores: (t) => ([[-28, 0.42, C.rosa], [22, 0.36, C.crema], [-3, 0.62, C.lima], [40, 0.68, C.rosa], [-48, 0.74, C.crema], [15, 0.88, C.rosa], [-22, 0.92, C.lima], [78, 0.4, C.lima], [84, 0.86, C.crema], [-82, 0.38, C.crema], [-86, 0.86, C.rosa], [118, 0.62, C.rosa], [-122, 0.6, C.lima], [152, 0.34, C.crema], [-160, 0.8, C.crema], [178, 0.56, C.rosa], [146, 0.9, C.lima]] as Array<[number, number, string]>).map(([a, k, c]) => flor(t, a, t.Y(k), c)).join('') + escote(t, 44, 66, 20) + escote(t, 44, 66, 11, C.lima, 'stroke-dasharray="1 15"'),
  zigzag: (t, q) => [0.34, 0.58, 0.82].map((k, i) => zigzag(t, t.Y(k), 24, INK) + zigzag(t, t.Y(k), 14, i % 2 ? C.rosa : q.ropa2)).join(''),
  lunares: (t, q) => Array.from({length: 56}, (_, i) => t.punto((i % 14) * 25.7 + (Math.floor(i / 14) % 2 ? 12.8 : 0), t.Y(0.18 + Math.floor(i / 14) * 0.23), 9, q.ropa2)).join('') + escote(t, 26, 22, 12),
  traje: (t, q) => t.linea(Array.from({length: 12}, (_, i): P2 => [0, t.T + ((t.Z - t.T) * i) / 11]), 5, INK) + [0.34, 0.72].map((k) => t.banda(k, k + 0.1, q.ropa2) + raya(`M-300 ${n(t.Y(k))}H300M-300 ${n(t.Y(k + 0.1))}H300`, 5)).join('') + t.punto(-28, t.Y(0.18), 13, C.rosa, 5) + (t.cg < 0 ? [-1, 1].map((k) => t.linea(Array.from({length: 6}, (_, i): P2 => [180 + k * 28, t.T + ((t.Y(0.34) - t.T) * i) / 5]), 20, INK) + t.linea(Array.from({length: 6}, (_, i): P2 => [180 + k * 28, t.T + ((t.Y(0.34) - t.T) * i) / 5]), 10, q.ropa2)).join('') : ''),
  top: (t, q) => t.banda(0.6, 0.86, q.piel) + t.banda(0.86, 1.4, q.pantalon) + raya(`M-300 ${n(t.Y(0.6))}H300M-300 ${n(t.Y(0.86))}H300`, 6) + pegada(t, 0, t.Y(0.75), raya('M-4 0h8', 5)) + pegada(t, 0, t.Y(0.33), f(estrella(0, 0, 30), q.ropa2, 4)) + pegada(t, 180, t.Y(0.33), raya('M-24 -22L24 14M24 -22L-24 14', 13) + raya('M-24 -22L24 14M24 -22L-24 14', 5, q.ropa2)),
};
const PELOS: Record<Fiestero['pelo'], (c: Cara, col: string) => {atras: string; encima: string}> = {
  cola: (c, col) => {
    const m = -c.s * 9;
    const p = ([[0, -14, -c.h + 2], [8, -44, -c.h - 44], [62, -78, -c.h - 40], [104, -100, -c.h + 36], [100, -104, -c.h + 112]] as P3[]).map(([a, e, y], i): P2 => [c.pon(a + m * i * 0.7, e - (c.pose.anda ? i * 6 : 0))[0], y]);
    const coleta = une([34, 46, 40, 26].map((r, i): Raya => [p[i][0], p[i][1], p[i + 1][0], p[i + 1][1], r]), col, L) + raya(`M${p[1].map(n).join(' ')}Q${p[2].map(n).join(' ')} ${p[3].map(n).join(' ')}`, 5, '#ffb03a');
    const gorro = casco(c, 'p', col, {alto: 1.1, frente: -0.84, lados: -0.56, nuca: -0.2}) + ci(4 + c.pon(0, -10)[0], -c.h - 16, 15, C.lima, L * 0.7);
    return c.cg < 0.15 ? {atras: '', encima: gorro + coleta} : {atras: coleta, encima: gorro};
  },
  cepillo: (c, col) => { const [W, h] = [c.W, c.h]; const e = Array.from({length: 13}, (_, i): P2 => { const al = -90 + i * 15; const q = Math.cos((al - c.gira) * RAD); return [W * 1.02 * Math.sin(al * RAD), h * (q > 0 ? -0.6 - 0.22 * Math.sqrt(q) : -0.6 + 0.42 * (-q) ** 0.6)]; });
    return {atras: '', encima: c.pieza('p', `M${e[0].map(n).join(' ')}L${n(-W * 1.06)} ${n(-h - 46 - 8 * c.sg)}L${n(W * 1.1)} ${n(-h - 54 + 8 * c.sg)}L${e.slice().reverse().map((p) => p.map(n).join(' ')).join('L')}Z`, col, L, [[-60, -h - 20], [15, -h - 30], [-18, -h - 4], [70, -h - 12], [120, -h - 26], [160, -h * 0.8], [-130, -h - 8], [-160, -h * 0.6], [180, -h * 0.45]].map(([fi, y]) => { const q = c.piel(fi, c.w, c.B); return q.z < 0.15 ? '' : raya(`M${n(q.x - 9)} ${n(y)}l20 -8`, 5, '#5b4fb0'); }).join(''))}; },
  cresta: (c, col) => {
    const m = -c.s * 14 - (c.pose.anda ? c.sg * 12 : 0);
    const pico = f(`M${n(-c.w * 0.7)} ${n(-c.h * 0.84)}${[-1.5, -0.5, 0.5, 1.5].map((i) => `L${n(i * 40 + m)} ${n(-c.h - 96 + Math.abs(i) * 18)}L${n(i * 28 + 16)} ${n(-c.h - 22 + Math.abs(i) * 6)}`).join('')}L${n(c.w * 0.7)} ${n(-c.h * 0.84)}Z`, col, L);
    const nuca = c.cg < -0.2 ? f(`M${n(-17 - c.sg * 34)} ${n(-c.h * 0.95)}H${n(17 - c.sg * 34)}L${n(11 - c.sg * 46)} ${n(-c.h * 0.34)}L${n(-c.sg * 48)} ${n(-c.h * 0.24)}L${n(-11 - c.sg * 46)} ${n(-c.h * 0.34)}Z`, col, 6) : '';
    return {atras: pico + arete(c, c.w + 6, -c.h * 0.22, 12, C.amar, false), encima: nuca + (c.cg > 0.3 ? raya(`M${n(c.ro(-c.w * 0.8).x)} ${n(-c.h * 0.72)}l12 -10M${n(c.ro(c.w * 0.8).x)} ${n(-c.h * 0.72)}l-12 -10`, 5, '#b77a50') : '') + arete(c, c.w + 6, -c.h * 0.22, 12, C.amar, true)};
  },
  chongo: (c, col) => {
    const x = c.pon(0, -24)[0] - c.s * 5;
    const bola = ci(x, -c.h - 32, 40, col, L) + raya(`M${n(x - 18)} ${-c.h - 42}q16 -16 34 -2M${n(x - 10)} ${-c.h - 24}q12 -10 24 0`, 5, '#ff8fc8');
    return {atras: bola, encima: casco(c, 'p', col, {alto: 1.15, ancho: 1.02, frente: -0.8, lados: -0.5, nuca: -0.2, dentro: [-70, -25, 25, 70, 115, 150, 180, -150, -115].map((fi) => { const q = c.piel(fi, c.w, c.B); return q.z < 0.1 ? '' : raya(`M${n(q.x * 0.96)} ${n(-c.h * (Math.cos(fi * RAD) > 0 ? 0.72 : 0.34))}Q${n(q.x * 0.9)} ${n(-c.h * 0.9)} ${n(q.x * 0.35 + x * 0.6)} ${n(-c.h * 1.12)}`, 5, '#ff8fc8'); }).join('')})};
  },
  hongo: (c, col) => ({atras: '', encima: c.pieza('p', `M${n(-c.w * 1.5)} ${n(-c.h * 0.46)}Q${n(-c.w * 1.62)} ${n(-c.h * 1.42)} 0 ${n(-c.h * 1.44)}Q${n(c.w * 1.62)} ${n(-c.h * 1.42)} ${n(c.w * 1.5)} ${n(-c.h * 0.46)}Q0 ${n(-c.h * 0.3)} ${n(-c.w * 1.5)} ${n(-c.h * 0.46)}Z`, col, L,
    [[-30, -1.02, 19], [20, -1.14, 23], [52, -0.72, 14], [-4, -0.68, 13], [82, -1.0, 20], [112, -0.7, 15], [140, -1.1, 22], [172, -0.76, 17], [-150, -1.0, 20], [-118, -0.68, 14], [-84, -0.9, 18]].map(([fi, y, r]) => { const R = c.w * 1.42 * Math.sqrt(Math.max(0.15, 1 - ((-y - 0.46) / 0.98) ** 2)); const q = c.piel(fi, R, R); return q.z < 0.08 ? '' : el(q.x, y * c.h, r * (0.3 + 0.7 * q.z), r, C.crema); }).join(''), `M${n(c.w * 0.6)} ${n(-c.h * 1.6)}H${n(c.w * 2)}V0H${n(-c.w * 0.4)}Q${n(c.w * 1.1)} ${n(-c.h * 0.5)} ${n(c.w * 0.6)} ${n(-c.h * 1.6)}Z`)}),
  rizos: (c, col) => {
    const m = -c.s * 6;
    const nube = une(Array.from({length: 11}, (_, i): Raya => { const a = Math.PI * (0.86 + (i / 10) * 1.28); const [x, y] = [Math.cos(a) * (c.w + 38) + m, -c.h * 0.62 + Math.sin(a) * c.h * 0.74]; return [x, y, x, y, 66]; }), col, L) + el(m * 0.7, -c.h * 0.7, c.w + 26, c.h * 0.62, col);
    // la masa de atrás: cubre desde la oreja hasta la nuca y avanza con el giro
    const grano = [[-38, -0.98, 36], [-14, -1.0, 38], [14, -1.0, 38], [38, -0.98, 36], [64, -0.86, 46], [-64, -0.86, 46], [84, -0.62, 50], [-84, -0.62, 50], [96, -0.36, 46], [-96, -0.36, 46], [118, -0.95, 58], [-118, -0.95, 58], [122, -0.6, 60], [-122, -0.6, 60], [128, -0.26, 54], [-128, -0.26, 54], [156, -0.95, 60], [-156, -0.95, 60], [160, -0.58, 64], [-160, -0.58, 64], [164, -0.22, 58], [-164, -0.22, 58], [180, -0.8, 60], [180, -0.4, 60]];
    const {encima} = bolitas(c, grano, col, 1.0);
    const rayitas = [[-70, -1.12], [32, -1.24], [100, -0.9], [140, -0.5], [175, -1.0], [-140, -0.7], [-105, -0.4], [168, -0.3]].map(([fi, y]) => { const q = c.piel(fi, c.w * 1.1, c.B * 1.1); return q.z < 0.12 ? '' : raya(`M${n(q.x - 12)} ${n(y * c.h)}q12 -14 28 -6`, 5, '#ffa0ae'); }).join('');
    return {atras: nube, encima: encima + rayitas};
  },
  rapado: (c, col) => ({atras: '', encima: [[-28, -0.9], [0, -0.95], [26, -0.9], [70, -0.84], [110, -0.9], [150, -0.86], [180, -0.93], [-150, -0.86], [-110, -0.9], [168, -0.68], [130, -0.64], [-135, -0.66]].map(([fi, y]) => { const q = c.piel(fi, c.w * 0.86, c.B * 0.86); return q.z < 0.15 ? '' : raya(`M${n(q.x - 5)} ${n(y * c.h)}l10 -4`, 5, col); }).join('')
    + (c.cg < 0.5 ? (() => { const p = Array.from({length: 19}, (_, i) => 78 + i * 11.3).map((fi) => ({...c.piel(fi, c.w * 1.02, c.B * 1.02)})).filter((q) => q.z > -0.05).map((q): P2 => [q.x, -c.h * 0.54]); return p.length > 1 ? raya(pol(p, ''), 20) + raya(pol(p, ''), 8, C.rosa) : ''; })() : '')}),
  trenzas: (c, col) => {
    const tr = [-1, 1].map((k): Pz => { const [bx, z] = c.pon(k * (c.w + 10), -14); const ab = k * Math.sign(c.cg || 1) * (1 - Math.abs(c.sg)); const vu = c.pose.anda ? -c.sg * 9 : 0; const x = (i: number) => bx + ab * i * 5 - c.s * i * 5 + vu * i; return {z, svg: une([0, 1, 2, 3, 4, 5].map((i): Raya => [x(i), -c.h * 0.62 + i * 35, x(i), -c.h * 0.62 + i * 35 + 8, 36 - i * 2]), col, L) + ci(x(5), -c.h * 0.62 + 204, 13, C.lima, L * 0.7) + ci(x(1), -c.h * 0.62 + 52, 10, C.nar, L * 0.6)}; });
    const raya0 = [0, 180].map((fi) => { const q = c.piel(fi, c.w * 0.5, c.B * 0.5); return q.z < 0.1 ? '' : raya(`M0 ${n(-c.h * 1.14)}Q${n(q.x * 1.3)} ${n(-c.h * 1.05)} ${n(q.x * (fi ? 1.7 : 1.5))} ${n(-c.h * (fi ? 0.3 : 0.8))}`, 5, '#6a5cf0'); }).join('');
    const j = (a: boolean) => tr.filter((o) => (o.z < 0) === a).map((o) => o.svg).join('');
    return {atras: j(true), encima: casco(c, 'p', col, {alto: 1.12, ancho: 1.08, frente: -0.84, lados: -0.5, nuca: -0.18, dentro: raya0}) + j(false)};
  },
};
const caraFiestero = (q: Fiestero) => (c: Cara): string => {
  const {w, h} = c;
  const E = -h * 0.52;
  const by = -h * 0.2;
  // patilla de los lentes: del ojo cercano a la oreja
  const patilla = (y: number) => { const p = Array.from({length: 9}, (_, i) => 28 + i * 7.5).map((a) => (c.sg > 0 ? -a : a)).map((fi) => c.piel(fi, w, c.B)).filter((o) => o.z > 0); return Math.abs(c.sg) > 0.25 && p.length > 1 ? raya(pol(p.map((o): P2 => [o.x, y]), ''), 8) : ''; };
  const lente = (fn: (a: number) => string) => [-1, 1].map((k): Pz => { const r = c.ro(k * w * 0.42); return {z: r.z, svg: r.z < 0.1 ? '' : g(`translate(${n(r.x - c.dir * c.per * 2)} ${n(E)}) scale(${n((0.42 + 0.58 * r.z) * 100) / 100} 1)`, fn(k))}; }).sort((a, z) => a.z - z.z).map((o) => o.svg).join('');
  const barba = q.barba ? (() => { const p = [-88, -72, -56, -40, -24, -8, 8, 24, 40, 56, 72, 88].map((fi) => { const r = c.piel(fi * (1 + 0.1 * c.sg * c.sg), w * 0.86, c.B * 0.86); const k = Math.abs(fi) / 88; return {z: r.z, r: [r.x, -h * (0.02 + 0.2 * k ** 2), r.x, -h * (0.02 + 0.2 * k ** 2) + 2, 34 - 8 * k] as Raya}; }).filter((o) => o.z > -0.15).map((o) => o.r); return une(p, '#4a2618', L); })() : '';
  const ojos = q.pelo === 'hongo' ? '' : q.lentes === 'no' ? ojosDe(c, w * 0.44, E, 21, 9.5, 33)
    : q.lentes === 'estrella' ? patilla(E) + lente(() => f(estrella(0, 0, 36), C.rosa, L * 0.75) + raya('M-9 -7l9 -9', 5, '#fff'))
      : q.lentes === 'corazon' ? patilla(E) + lente(() => f(corazon(0, 0, 29), '#ff3d5e', L * 0.75) + raya('M-16 -8l7 -7', 5, '#fff'))
        : (() => { const en = (fi: number) => c.piel(fi, w * 1.1, c.B * 1.12).x; const a = Array.from({length: 13}, (_, i) => -78 + i * 13); return c.pieza('v', pol([...a.map((fi): P2 => [en(fi), E - 34 + 8 * (fi / 78) ** 2]), ...a.slice().reverse().map((fi): P2 => [en(fi), E + 32 - 8 * (fi / 78) ** 2])]), '#2b1f6b', L, [-3, -2, -1, 0, 1, 2, 3].map((i) => { const r = c.piel(i * 19, w * 1.1, c.B * 1.12); const al = 8 + 17 * Math.abs(Math.sin(c.b * Math.PI * (1 + (i & 1)) + i * 1.7)); return r.z < 0.1 ? '' : raya(`M${n(r.x)} ${n(E - al)}V${n(E + al)}`, 10 * (0.4 + 0.6 * r.z), i % 2 ? C.rosa : C.lima); }).join('')); })();
  return barba + ojos + (q.lentes === 'visor' ? '' : narizDe(c, -h * 0.36)) + bocaDe(c, by, w * 0.42, 15 + 5 * c.d, q.pelo === 'cepillo' ? `<rect x="${n(c.ro(0, 0.7).x - 4)}" y="${n(by - 14)}" width="8" height="16" fill="${INK}"/>` : '');
};
export function fiesteroGira(u: string, b: number, gira: number, q: Fiestero, pose: PoseElenco = {}): string {
  const [ht, wh, wp, wc] = q.tronco;
  const [hc] = q.pierna;
  const T = -hc - ht;
  const carga = q.brazos[0] === 'carga';
  return cuerpo(u, b, gira, {
    piel: q.piel, pierna: [hc, q.pierna[1], q.pierna[2], q.pantalon], zapato: q.zapato, tronco: [ht, wh, wp, wc], fondo: q.dibujo === 'flores' || q.dibujo === 'zigzag' ? 0.9 : q.dibujo === 'overol' ? 0.82 : 0.76, panza: q.dibujo === 'overol' || q.dibujo === 'flores' ? 20 : 8,
    ropa: q.ropa, manga: [q.manga, 42, q.dibujo === 'chaleco' ? q.ropa2 : q.ropa], brazo: 25, dentro: (t) => ROPAS[q.dibujo](t, q),
    cabeza: q.cabeza, perfil: q.cara === 'huevo' ? HUEVO : q.cara === 'pera' ? PERA : CUADRO, nariz: 0.8, orejas: ['cepillo', 'cresta', 'rapado', 'cola', 'chongo'].includes(q.pelo) && (Math.abs(gira) > 5 || q.pelo === 'cresta'),
    cara: caraFiestero(q), pelo: (c) => PELOS[q.pelo](c, q.tinte),
    manos: (k, v, s) => (carga ? [k * (wh + 26), 0, altoCarga(q) + 16] : ({arriba: [k * (wh + 62) + 14 * s, 20, T - 88 - 84 * v], carga: [k * (wh + 26), 0, altoCarga(q) + 16], cadera: [k * (wc + 12), 10, -hc - 30], baile: [k * (wh + 44 + 16 * v), 46, T + 62 - 118 * v]} as Record<string, P3>)[q.brazos[k < 0 ? 0 : 1]]),
    tipos: [q.brazos[0] === 'arriba' ? 'paz' : 'puño', q.brazos[1] === 'baile' ? 'puño' : 'palma'],
  }, carga && !pose.izq ? {...pose, izq: [-wh - 26, 0, altoCarga(q) + 16], der: [wh + 26, 0, altoCarga(q) + 16]} : pose);
}

/* ------------------------------------------------ Plumón */
export function plumonGira(u: string, b: number, gira: number, pose: PoseElenco = {}): string {
  const ros = '#ff4f9a';
  const [tez, mor] = ['#e2a273', '#3426a0'];
  return cuerpo(u, b, gira, {
    piel: tez, pierna: [160, 54, 30, '#3a2a86'], zapato: C.lima, tronco: [212, 108, 172, 104], fondo: 0.98, panza: 5, ropa: ros, manga: [0.7, 60, ros], brazo: 30,
    dentro: (t) => raya(`M-200 ${n(t.T + 54)}Q0 ${n(t.T + 104)} 200 ${n(t.T + 54)}M-200 ${n(t.T + 116)}Q0 ${n(t.T + 168)} 200 ${n(t.T + 116)}M-190 ${n(t.T + 172)}Q0 ${n(t.T + 220)} 190 ${n(t.T + 172)}`, 5.5)
      + ((p) => t.linea(p, 13, INK) + t.linea(p, 5, C.crema, 'stroke-dasharray="1 10"'))(Array.from({length: 14}, (_, i): P2 => [0, t.T - 20 + i * 20]))
      + pegada(t, 24, t.T + 66, g('rotate(8)', ci(0, 0, 23, C.lima, 5) + ci(-8, -5, 3.4, INK) + ci(8, -5, 3.4, INK) + raya('M-10 5Q0 14 10 5', 4))) + pegada(t, -24, t.T + 66, g('rotate(-10)', f('M4 -24L-14 4H0L-6 26L16 -6H2Z', C.crema, 4.5)))
      + pegada(t, 180, t.T + 100, g('scale(1.5)', f(estrella(0, 0, 40), C.lima, 5) + ci(0, 0, 13, mor, 4))),
    sobre: (t) => {
      const y = t.Y(0.78);
      const a = 46 * Math.abs(t.cg) + 24 * Math.abs(t.sg);
      const x = t.sg * 158;
      const R = 150;
      return [{z: 1, svg: t.pieza('r', `M${-R} ${n(y - 16)}Q0 ${n(y + 34)} ${R} ${n(y - 16)}L${R - 11} ${n(y + 8)}Q0 ${n(y + 54)} ${-R + 11} ${n(y + 8)}Z`, mor, L * 0.7)},
        {z: t.cg + 0.05, svg: t.pieza('q', `M${n(x - a)} ${n(y - 2)}Q${n(x)} ${n(y + 6)} ${n(x + a)} ${n(y - 2)}L${n(x + a - 4)} ${n(y + 48)}Q${n(x)} ${n(y + 58)} ${n(x - a + 4)} ${n(y + 48)}Z`, C.nar, L * 0.8, raya(`M${n(x - a)} ${n(y + 16)}Q${n(x)} ${n(y + 26)} ${n(x + a)} ${n(y + 16)}`, 5) + (t.cg > 0.4 ? raya(`M${n(x + 20 * t.cg)} ${n(y + 20)}v14`, 5, C.lima) : ''))}];
    },
    cuelloAlto: (t) => g(`translate(${n(t.s * 5)} ${n(t.T + 6)})`, t.pieza('k', 'M-100 -14Q0 40 100 -14L108 14Q0 66 -108 14Z', ros, L, [-60, -30, 0, 30, 60, 100, 140, 180, -140, -100].map((fi) => { const x = 104 * Math.sin((fi + t.gira) * RAD); return Math.cos((fi + t.gira) * RAD) < 0.15 ? '' : raya(`M${n(x * 0.95)} -20L${n(x)} 50`, fi ? 5 : 10); }).join(''))),
    cabeza: [106, 176], perfil: BOLA, nariz: 0.45, sube: -4, orejas: false,
    cara: (c) => ojosDe(c, 42, -74, 26, 14, 0, '#7a3cf0') + [-1, 1].map((k) => { const q = c.ro(k * 66); return q.z < 0.15 ? '' : raya(`M${n(q.x)} -92l${n(k * 12 * (Math.abs(c.sg) > 0.7 ? c.dir * k : 1))} -9M${n(q.x + 3 * k)} -81l${n(k * 14 * (Math.abs(c.sg) > 0.7 ? c.dir * k : 1))} -4`, 5); }).join('') + narizDe(c, -46) + bocaDe(c, -20, 28, 17 + 6 * c.d),
    pelo: (c) => {
      const chon = [-1, 1].map((k): Pz => { const [x, z] = c.pon(k * 86, -8); const y = -192 + 5 * c.d; return {z, svg: ci(x, y, 45, mor, L) + raya(`M${n(x - 22)} ${n(y - 10)}Q${n(x)} ${n(y - 32)} ${n(x + 24)} ${n(y - 8)}M${n(x - 14)} ${n(y + 10)}Q${n(x + 4)} ${n(y - 6)} ${n(x + 18)} ${n(y + 14)}`, 4.5, '#6a5cf0') + `<ellipse cx="${n(x * 0.77)}" cy="-158" rx="21" ry="11" transform="rotate(${n(42 * k * c.cg)} ${n(x * 0.77)} -158)" fill="${C.nar}" stroke="${INK}" stroke-width="5.6"/>`}; });
      const j = (a: boolean) => chon.filter((o) => (o.z < 0) === a).map((o) => o.svg).join('');
      return {atras: j(true) + arete(c, 110, -48, 17, C.lima, false), encima: casco(c, 'p', mor, {alto: 1.02, ancho: 1.02, frente: -0.68, lados: -0.56, nuca: -0.12, dentro: c.cg < 0 ? raya(`M${n(-c.sg * 60)} -180V-20`, 5, '#6a5cf0') : ''}) + j(false) + arete(c, 110, -48, 17, C.lima, true)};
    },
    manos: (k, v) => [k * (166 + 16 * v), 34, -216 - 186 * v], tipos: ['palma', 'puño'],
    trae: (k, x, y, t) => (k > 0 && t ? g(`translate(${n(x)} ${n(y)}) rotate(${n(8 + t.s * 12)})`, `<rect x="-9" y="-104" width="18" height="150" rx="9" fill="${C.lima}" stroke="${INK}" stroke-width="6.4"/>${raya('M-1 -90V-30', 4, '#fff')}`) : ''),
  }, pose);
}

/* ------------------------------------------------ Larguirucho */
export function largoGira(u: string, b: number, gira: number, pose: PoseElenco = {}): string {
  const tez = '#f2bb8a';
  const mor = '#6a35e8';
  return cuerpo(u, b, gira, {
    piel: tez, pierna: [262, 44, 40, '#3f6bff'], zapato: '#fff', suela: C.nar, tronco: [180, 54, 46, 46], fondo: 0.8, panza: 3, ropa: '#ff5a3c', manga: [0.38, 38, '#ff5a3c'], brazo: 19, manoTam: 1.05,
    dentro: (t) => (t.cg > -0.3 ? f(t.parche([[-20, t.T - 20], [0, t.T - 20], [20, t.T - 20], [4, t.Y(0.58)]]), tez, 5) : '') + ([[-40, 0.2, '#ffd23e'], [40, 0.36, '#ffd23e'], [-34, 0.58, C.crema], [36, 0.74, C.crema], [-42, 0.9, '#ffd23e'], [88, 0.2, C.crema], [95, 0.58, '#ffd23e'], [-92, 0.4, C.crema], [-88, 0.78, '#ffd23e'], [140, 0.36, '#ffd23e'], [-145, 0.24, C.crema], [178, 0.62, C.crema], [140, 0.86, '#ffd23e'], [-140, 0.84, '#ffd23e']] as Array<[number, number, string]>).map(([a, k, c]) => flor(t, a, t.Y(k), c, 0.8)).join('')
      + t.linea([[4, t.Y(0.58)], [4, t.Y(0.8)], [4, t.Y(1)]], 5, INK) + escote(t, 20, 110, 9) + escote(t, 20, 110, 4, '#ffd23e'),
    sobre: (t) => [{z: 1, svg: raya(`M-38 ${n(t.Z - 2)}H38`, 21) + raya(`M-38 ${n(t.Z - 2)}H38`, 9, '#7a4422') + (t.cg > 0.2 ? `<rect x="${n(t.sg * 36 - 11 * t.cg)}" y="${n(t.Z - 12)}" width="${n(22 * t.cg)}" height="20" rx="4" fill="#ffd23e" stroke="${INK}" stroke-width="5"/>` : '')}],
    cabeza: [48, 160], perfil: CUADRO, nariz: 0.3, sube: 30, orejas: true,
    cara: (c) => {
      const p = c.ro(0);
      const [tip] = c.pon(0, c.B + 40);
      const k = c.sg < 0 ? -1 : 1;
      const x0 = p.x * 0.96 - k * 5 * c.per;
      const largoN = Math.max(26, Math.abs(tip - x0));
      // la nariz: de frente es una gota; de lado, un tobogán
      const nariz = c.cg < -0.15 ? '' : c.pieza('n', Math.abs(c.sg) < 0.3 ? `M${n(x0 - 9)} -84Q${n(x0 - 26 + tip * 0.2)} -44 ${n(x0 - 8 + tip * 0.3)} -34Q${n(x0 + tip * 0.3)} -28 ${n(x0 + 10 + tip * 0.3)} -34Q${n(x0 + 26 + tip * 0.3)} -44 ${n(x0 + 9)} -84Z` : `M${n(x0 - k * 8)} -82Q${n(x0 + k * largoN * 0.75)} -76 ${n(x0 + k * largoN)} -47Q${n(x0 + k * largoN)} -30 ${n(x0 + k * largoN * 0.62)} -34Q${n(x0 + k * 8)} -34 ${n(x0 - k * 8)} -46Z`, '#eba06c', L * 0.85);
      const bigote = c.ro(0).z < -0.1 ? '' : c.pieza('m', c.lab([[-30, -26], [-22, -36], [0, -32], [22, -36], [30, -26], [18, -20], [0, -23], [-18, -20]]), '#5a2c1a', L * 0.6);
      return ojosDe(c, 21, -88, 18, 7.5, 0) + [-1, 1].map((q) => { const r = c.ro(q * 21); return r.z < 0.12 ? '' : ((x, a) => f(`M${n(x - a)} -90A${n(a)} 20 0 0 1 ${n(x + a)} -90Z`, '#d99a68', 5))(r.x - c.dir * c.per * 5, 20 * (0.55 + 0.45 * r.z)); }).join('') + (c.ro(0).z > -0.1 ? raya(c.lab(curva([-15, -14], [0, -5], [15, -14]), ''), 5.5) : '') + bigote + nariz;
    },
    pelo: (c) => {
      const [vx, vz] = c.pon(0, -46);
      const visera = Math.abs(c.sg) > 0.3 ? c.pieza('v', `M${n(-c.dir * 40)} -124Q${n(vx - c.dir * 42)} -126 ${n(vx - c.dir * 46)} -106Q${n(vx - c.dir * 20)} -100 ${n(-c.dir * 38)} -106Z`, mor, L) : c.pieza('v', 'M-44 -124Q0 -112 44 -124Q50 -96 0 -92Q-50 -96 -44 -124Z', '#5a2ac8', L);
      const cup = [-1, 1].map((k): Pz => { const [x, z] = c.pon(k * 42, 6); return {z, svg: `<rect x="${n(x - 13 - 7 * Math.abs(c.sg))}" y="-6" width="${n(26 + 14 * Math.abs(c.sg))}" height="38" rx="11" fill="${C.lima}" stroke="${INK}" stroke-width="6.4"/>`}; });
      const aro = raya('M-38 18Q0 48 38 18', 21) + raya('M-38 18Q0 48 38 18', 8, C.lima);
      return {atras: cup.filter((o) => o.z < 0).map((o) => o.svg).join('') + aro + (vz < 0 && Math.abs(c.sg) > 0.02 ? visera : ''), encima: casco(c, 'p', mor, {alto: 1.09, ancho: 1.08, frente: -0.72, lados: -0.66, nuca: -0.62, dentro: [-55, 0, 55, 110, 180, -110].map((fi) => { const q = c.piel(fi, 48, 52); return q.z < 0.1 ? '' : raya(`M0 -176Q${n(q.x)} -160 ${n(q.x)} -104`, 4.5); }).join('')}) + ci(0, -174, 6, mor, 5) + (vz >= 0 ? visera : '') + cup.filter((o) => o.z >= 0).map((o) => o.svg).join('')};
    },
    manos: (k, v, s) => (k > 0 ? [150, 26, -504 + 10 * s] : [-146, 30, -286 - 40 * v]), tipos: ['paz', 'dedo'],
    trae: (k, x, y, t) => (k > 0 && y < -420 ? g(`translate(${n(x - 6)} ${n(y - 52)}) scale(.88 .44)`, ci(0, 0, 76, INK) + [62, 50].map((q) => `<circle r="${q}" fill="none" stroke="#5b4fb0" stroke-width="4"/>`).join('') + g(`rotate(${n(t.b * 45)})`, ci(0, 0, 34, C.rosa) + f('M0 0L24 -22A34 34 0 0 1 34 0Z', C.lima) + f('M0 0L-24 22A34 34 0 0 1 -34 0Z', C.lima) + ci(0, 0, 6, INK)) + raya('M-60 -28A66 66 0 0 1 -28 -60', 5, '#fff', 'opacity=".7"')) : ''), campana: true,
  }, pose);
}

/* ------------------------------------------------ Veterano */
export function veteranoGira(u: string, b: number, gira: number, pose: PoseElenco = {}): string {
  return cuerpo(u, b, gira, {
    piel: C.piel, pierna: [186, 56, 60, C.nar], zapato: C.crema, suela: C.rosa, tronco: [198, 92, 126, 104], fondo: 0.86, panza: 16, ropa: C.turq, manga: [0.62, 48, C.turq], brazo: 25, bombacha: true,
    dentro: (t) => (t.cg > -0.4 ? f(t.parche([[-34, t.T - 26], [0, t.T - 26], [34, t.T - 26], [28, t.Z + 20], [0, t.Z + 20], [-28, t.Z + 20]]), C.crema, 6) : '') + raya(`M-300 ${n(t.Z - 24)}Q0 ${n(t.Z)} 300 ${n(t.Z - 24)}`, 5) + Array.from({length: 24}, (_, i) => t.linea([[i * 15, t.Z - 14], [i * 15, t.Z + 14]], 4, INK)).join('')
      + pegada(t, 38, t.T + 94, raya('M-20 14V-6L0 -22L20 -6V14M-9 14V0L0 -8L9 0V14', 5)) + pegada(t, 180, t.T + 92, g('scale(1.5)', ci(0, 0, 30, C.amar, 5) + f('M0 -18L18 14H-18Z', C.rosa, 4) + ci(0, 4, 5, '#fff', 3))) + [-1, 1].map((k) => t.linea([[k * 90, t.T + 40], [k * 90, t.Z - 26]], 6, INK)).join(''),
    sobre: (t) => { const m = t.s * -5; const x = t.sg * 118; const c = t.cg; return c < -0.2 ? [] : [{z: 1, svg: escote(t, 26, 200, 10) + escote(t, 26, 200, 4.5, C.rosa) + g(`translate(${n(x)} ${n(t.T + 96)}) rotate(${n(m)}) scale(${n(Math.max(0.35, c) * 100) / 100} 1)`, t.pieza('g', 'M-27 0H27V72H-27Z', C.amar, 6, `<rect x="-30" y="-2" width="60" height="22" fill="${C.azul}"/>` + ci(0, 40, 9, INK) + raya('M-14 60H14', 5)))}]; },
    cabeza: [84, 130], perfil: CUADRO, nariz: 0.4, sube: -4, orejas: true,
    cara: (c) => {
      const gris = C.gris;
      const p = [-92, -76, -60, -44, -28, -12, 12, 28, 44, 60, 76, 92].map((fi) => { const r = c.piel(fi * (1 + 0.08 * c.sg * c.sg), 78, 84); const k = Math.abs(fi) / 92; return {z: r.z, r: [r.x, 12 - 62 * k ** 2.2, r.x, 18 - 50 * k ** 2, 52 - 12 * k] as Raya}; }).filter((o) => o.z > -0.12).map((o) => o.r);
      const barba = p.length ? une(p, gris, L) + raya(`M${n(c.ro(-46).x)} 8q8 10 18 4M${n(c.ro(24).x)} 14q10 4 16 -6`, 5, '#7d76bd') : '';
      const lentes = [-1, 1].map((k): Pz => { const r = c.ro(k * 39); const x = r.x - c.dir * c.per * 4; const a = 0.4 + 0.6 * r.z; return {z: r.z, svg: r.z < 0.1 ? '' : g(`translate(${n(x)} -82) scale(${n(a * 100) / 100} 1)`, ci(0, 0, 32, INK) + ci(0, 0, 24, '#f2fbff') + (cerradoEn(c) ? raya('M-13 -1Q0 12 13 -1', 6.5) : ci(cl((c.pose.mira?.[0] ?? 0) + c.sg * 0.7, -1, 1) * 9, 2, 10.5, INK) + raya('M-15 -11l8 -7', 5, '#fff'))) + une([[x - 16 * a, -126, x + 16 * a, -124, 9]], '#e3dfff', 4.5)}; }).sort((a, z) => a.z - z.z).map((o) => o.svg).join('');
      const pat = Array.from({length: 7}, (_, i) => (c.sg > 0 ? -1 : 1) * (50 + i * 7)).map((fi) => c.piel(fi, 84, 90)).filter((o) => o.z > 0);
      const nx = c.ro(0).x + c.sg * 9;
      return barba + (c.ro(0).z > -0.1 ? une([[c.ro(-32).x, -30, c.ro(-7).x, -36, 27], [c.ro(32).x, -30, c.ro(7).x, -36, 27]], gris, L) : '') + bocaDe(c, -20, 26, 20 + 6 * c.d) + (Math.abs(c.sg) > 0.25 && pat.length > 1 ? raya(pol(pat.map((o): P2 => [o.x, -84]), ''), 9) : '') + lentes + (c.ro(0).z > 0 ? el(nx, -61, 19, 15, '#b8754a', 6.4) : '');
    },
    pelo: (c) => {
      const mech = [100, 122, 145, 168, 190, 215, 238, 260].map((fi) => { const r = c.piel(fi, 82, 86); return {z: r.z, r: [r.x, -100, r.x, -44 - 8 * Math.sin(fi), 34] as Raya}; }).filter((o) => o.z > 0.02).map((o) => o.r);
      const cuad = Array.from({length: 20}, (_, i) => [0, 1].map((j) => { const [a, z] = [i * 18, i * 18 + 18].map((fi) => ({x: 74 * Math.sin((fi + c.gira) * RAD), z: Math.cos((fi + 9 + c.gira) * RAD)})); return (i + j) % 2 || a.z < 0 ? '' : `<rect x="${n(Math.min(a.x, z.x))}" y="${-162 + j * 13}" width="${n(Math.abs(z.x - a.x))}" height="13" fill="${C.crema}"/>`; }).join('')).join('');
      return {atras: une([[-c.W * 0.93, -104, -c.W, -92, 30], [c.W * 0.93, -104, c.W, -92, 30]], C.gris, L), encima: (mech.length ? une(mech, C.gris, L) : '')
        + c.pieza('h', 'M-74 -134L-60 -202Q0 -224 60 -202L74 -134Z', C.rosa, L, cuad + raya('M-80 -162H80', 5), 'M30 -222H90V-122H40Z') + c.pieza('w', `M-76 -140Q0 -158 76 -140L110 ${n(-110 + 8 * c.sg)}Q0 ${n(-140 + 22 * (c.cg < 0 ? 0.4 : 0))} -110 ${n(-110 - 8 * c.sg)}Z`, C.rosa, L, raya('M-92 -122Q0 -150 92 -122', 4, C.crema, 'stroke-dasharray="7 7"'))};
    },
    manos: (k, v) => [k * (160 + 14 * v), 34, -212 - 190 * v], tipos: ['dedo', 'puño'],
  }, pose);
}

/* ------------------------------------------------ Alok, de adulto y de niño, y su gemelo Bhaskar */
export type Hermano = 'alok' | 'alokito' | 'bhaskar';
const HERMANOS: Record<Hermano, {piel: string; tronco: [number, number, number, number, number]; ropa: string; pant: string; zap: string; cabeza: [number, number]; brazo: number; pelo: string}> = {
  alok: {piel: '#efb98d', tronco: [240, 236, 128, 108, 92], ropa: '#2b2560', pant: '#3b3266', zap: '#fffaf0', cabeza: [72, 140], brazo: 34, pelo: '#2b1b2e'},
  alokito: {piel: '#efb98d', tronco: [150, 176, 78, 80, 76], ropa: '#19c9b4', pant: '#3d5bff', zap: '#fffaf0', cabeza: [82, 148], brazo: 26, pelo: '#2b1b2e'},
  bhaskar: {piel: '#e8ab7c', tronco: [142, 170, 76, 80, 76], ropa: '#ff4fa3', pant: '#6a35e8', zap: '#dcff2e', cabeza: [84, 142], brazo: 26, pelo: '#7a4526'},
};
export function hermanoGira(u: string, b: number, gira: number, quien: Hermano, pose: PoseElenco = {}): string {
  const q = HERMANOS[quien];
  const [hc, ht, wh, wp, wc] = q.tronco;
  const adulto = quien === 'alok';
  const col = quien === 'bhaskar' ? C.turq : C.lima;
  return cuerpo(u, b, gira, {
    piel: q.piel, pierna: [hc, adulto ? 54 : 44, adulto ? 50 : 42, q.pant], zapato: q.zap, tronco: [ht, wh, wp, wc], fondo: 0.72, panza: 7, ropa: q.ropa, manga: [0.44, adulto ? 60 : 48, q.ropa], brazo: q.brazo,
    dentro: (t) => escote(t, 34, 34, 7) + (quien === 'alok' ? pegada(t, 0, t.Y(0.52), f('M0 -52L34 0L0 52L-34 0Z', C.turq, 6) + ci(0, 0, 11, C.lima, 5)) + pegada(t, 180, t.Y(0.42), f('M0 -40L58 0L0 40L-58 0Z', C.turq, 6) + raya('M-26 0H26', 9, C.lima))
      : quien === 'alokito' ? pegada(t, 0, t.Y(0.56), f('M10 -46L-24 4H-2L-12 46L26 -10H4Z', C.lima, 6)) + pegada(t, 180, t.Y(0.5), raya('M-34 0H34M-22 -22H22M-22 22H22', 10, C.lima))
        : pegada(t, 0, t.Y(0.56), ci(0, 0, 34, C.amar, 6) + raya('M-14 -9v3M14 -9v3M-16 9q16 14 32 0', 7)) + pegada(t, 180, t.Y(0.5), f(estrella(0, 0, 38), C.amar, 6))),
    sobre: (t) => {
      if (!adulto) return [];
      const p = Array.from({length: 25}, (_, i) => { const fi = -96 + i * 8; const [x, z] = t.pon(76 * Math.sin(fi * RAD), 66 * Math.cos(fi * RAD)); return {x, y: t.T + 14 + 32 * Math.cos(fi * RAD), z}; }).filter((o) => o.z > -8).map((o): P2 => [o.x, o.y]);
      return [...(t.cg > -0.5 && p.length > 2 ? [{z: 1, svg: raya(pol(p, ''), 20) + raya(pol(p, ''), 8, '#5a5090')}] : []), ...[-1, 1].map((k): Pz => { const [x, z] = t.pon(k * 80, 0); const w = 34 * Math.abs(t.cg) + 50 * Math.abs(t.sg); return {z, svg: `<rect x="${n(x - w / 2)}" y="${n(t.T - 8)}" width="${n(w)}" height="50" rx="16" fill="#5a5090" stroke="${INK}" stroke-width="${L}"/>` + (z > 30 ? ci(x, t.T + 17, 10, C.lima, 5) : '')}; })];
    },
    cabeza: q.cabeza, perfil: NORMAL, nariz: adulto ? 1 : 0.6, sube: 10, orejas: true,
    cara: (c) => {
      const barba = !adulto ? '' : (() => { const a = Array.from({length: 13}, (_, i) => -84 + i * 14); return f(pol([...a.map((fi): P2 => [c.piel(fi, c.w * 0.98, c.B * 0.98).x, -c.h * (0.3 + 0.1 * Math.abs(fi / 84) ** 2)]), ...a.slice().reverse().map((fi): P2 => { const y = 0.03 - 0.38 * Math.abs(fi / 84) ** 3; return [c.piel(fi, c.w * 0.96, c.B * 0.96).x * Math.max(0.5, c.medio(y - 0.03)), c.h * y]; })]), q.pelo); })();
      return barba + ojosDe(c, c.w * 0.42, -c.h * 0.53, 21, 9.5, 34) + narizDe(c, -c.h * 0.37) + bocaDe(c, -c.h * 0.17, c.w * 0.4, 12 + 24 * (pose.abre ?? 0.4));
    },
    pelo: (c) => {
      const {w, h} = c;
      let encima = '';
      let atras = '';
      if (quien === 'bhaskar') {
        const r = bolitas(c, [[-60, -0.78, 40], [-36, -1.0, 40], [-12, -0.98, 40], [12, -0.98, 40], [36, -1.0, 40], [60, -0.78, 40], [86, -0.86, 44], [-86, -0.86, 44], [110, -0.64, 44], [-110, -0.64, 44], [110, -1.0, 44], [-110, -1.0, 44], [135, -0.42, 42], [-135, -0.42, 42], [140, -0.8, 46], [-140, -0.8, 46], [160, -0.3, 40], [-160, -0.3, 40], [170, -0.6, 48], [-170, -0.6, 48], [170, -0.98, 48], [-170, -0.98, 48]], q.pelo, 0.9);
        atras = r.atras;
        encima = une([[-0.62, -1.04], [-0.24, -1.14], [0.22, -1.15], [0.62, -1.04]].map(([a, y]): Raya => [a * c.W, y * h, a * c.W, y * h, 44]), q.pelo, L) + f(`M${n(-c.W * 0.7)} ${n(-h * 1.1)}H${n(c.W * 0.7)}V${n(-h * 0.92)}H${n(-c.W * 0.7)}Z`, q.pelo) + r.encima + raya(`M${n(-w * 0.4)} ${n(-h * 1.12)}q8 -12 22 -8M${n(w * 0.24)} ${n(-h * 1.16)}q10 -8 22 0`, 5, '#b9743f');
      } else {
        // copete: se levanta hacia adelante; atrás, corto y parejo
        const alto = adulto ? 1.3 : 1.22;
        const pic = c.sg * 26 + (c.cg > 0 ? c.cg * 10 : 0);
        encima = casco(c, 'p', q.pelo, {alto: 1.12, ancho: 1.04, frente: -0.86, lados: -0.56, nuca: -0.2}) + (() => { const W = c.W; const x0 = pic; return c.pieza('q', `M${n(-W * 1.0 + pic * 0.2)} ${n(-h * 0.9)}Q${n(-W * 0.98 + x0 * 0.3)} ${n(-h * (alto - 0.02))} ${n(-W * 0.1 + x0)} ${n(-h * alto)}Q${n(W * 0.6 + x0)} ${n(-h * (alto + 0.05))} ${n(W * 1.02 + x0)} ${n(-h * (alto - 0.14))}Q${n(W * 1.12 + x0 * 0.4)} ${n(-h * 0.98)} ${n(W * 0.92 + pic * 0.2)} ${n(-h * 0.86)}Q0 ${n(-h * 0.98)} ${n(-W * 1.0 + pic * 0.2)} ${n(-h * 0.9)}Z`, q.pelo, L, raya(`M${n(-W * 0.6)} ${n(-h * 1.02)}Q${n(x0 * 0.6)} ${n(-h * 1.2)} ${n(W * 0.7 + x0)} ${n(-h * 1.16)}M${n(-W * 0.2)} ${n(-h * 0.99)}Q${n(W * 0.3)} ${n(-h * 1.1)} ${n(W * 0.8 + x0)} ${n(-h * 1.03)}`, 5, '#6a5080')); })();
      }
      if (!adulto) {
        const arco = Array.from({length: 21}, (_, i): P2 => { const a = (i / 20) * Math.PI; return [c.pon(-w * 1.2 * Math.cos(a) * (0.93 + 0.07 * Math.sin(a)), 0)[0], -h * 0.5 - h * 0.88 * Math.sin(a) ** 0.8]; });
        const copa = [-1, 1].map((k): Pz => { const [x, z] = c.pon(k * w * 1.14, 0); const an = 46 * Math.abs(c.cg) + 62 * Math.abs(c.sg); return {z, svg: `<rect x="${n(x - an / 2)}" y="${n(-h * 0.76)}" width="${n(an)}" height="78" rx="${n(20 + 10 * Math.abs(c.sg))}" fill="${col}" stroke="${INK}" stroke-width="${L}"/>` + (z > 40 ? ci(x, -h * 0.76 + 39, 14, '#fff', 5) : '')}; });
        atras += copa.filter((o) => o.z < -10).map((o) => o.svg).join('');
        const mitad = Math.abs(c.sg) < 0.08 ? null : c.sg > 0 ? arco.slice(0, 12) : arco.slice(9);
        const banda = (q: P2[]) => raya(pol(q, ''), 23) + raya(pol(q, ''), 11, col);
        if (mitad) atras += banda(arco);
        encima += banda(mitad ?? arco) + copa.filter((o) => o.z >= -10).map((o) => o.svg).join('');
      }
      return {atras, encima};
    },
    manos: (k, v) => [k * (wh + 60), 40, -hc - ht * (0.5 + 0.9 * v)], tipos: ['palma', 'dedo'],
  }, pose);
}

/* ------------------------------------------------ Swarup: el mismo de giros.ts, ahora con el cuerpo de todos */
export function swarupElenco(u: string, b: number, gira: number, pose: PoseElenco = {}): string {
  const [tez, ropa, osc] = ['#d99a68', '#6a35e8', '#4a3a5e'];
  return cuerpo(u, b, gira, {
    piel: tez, pierna: [226, 54, 50, '#fff1d6'], zapato: C.nar, tronco: [240, 116, 122, 100], fondo: 0.72, panza: 14, ropa, manga: [0.44, 58, ropa], brazo: 32, largo: 196,
    dentro: (t) => [0.3, 0.55, 0.8].map((k) => t.linea([...Array(98)].map((_, i): P2 => [-180 + i * 7.5, t.Y(k) + (i % 4 === 0 ? 16 : i % 4 === 2 ? 0 : 8)]), 7, C.lima)).join('')
      + (t.cg < 0.05 ? '' : [[30, 16, INK], [23, 11, C.crema]].map(([a, c, col]) => { const l = Array.from({length: 9}, (_, i): P2 => [(a as number) + (((c as number) - (a as number)) * i) / 8, t.T - 20 + ((t.Z - t.T + 50) * i) / 8]); return f(t.parche([...l, ...l.slice().reverse().map(([x, y]): P2 => [-x, y])]), col as string); }).join('')),
    sobre: (t) => {
      const p = Array.from({length: 25}, (_, i) => { const fi = -96 + i * 8; const [x, z] = t.pon(76 * Math.sin(fi * RAD), 66 * Math.cos(fi * RAD)); return {x, y: t.T + 14 + 32 * Math.cos(fi * RAD), z}; }).filter((o) => o.z > -8).map((o): P2 => [o.x, o.y]);
      return [...(t.cg > -0.5 && p.length > 2 ? [{z: 1, svg: raya(pol(p, ''), 20) + raya(pol(p, ''), 8, '#5a5090')}] : []), ...[-1, 1].map((k): Pz => { const [x, z] = t.pon(k * 80, 0); const w = 34 * Math.abs(t.cg) + 50 * Math.abs(t.sg); return {z, svg: `<rect x="${n(x - w / 2)}" y="${n(t.T - 8)}" width="${n(w)}" height="50" rx="16" fill="#5a5090" stroke="${INK}" stroke-width="${L}"/>` + (z > 30 ? ci(x, t.T + 17, 10, C.lima, 5) : '')}; })];
    },
    cabeza: [72, 138], perfil: NORMAL, nariz: 1, sube: 10, orejas: true,
    cara: (c) => {
      const {w, h} = c;
      const by = -h * 0.18;
      const ve = c.ro(0).z > -0.2;
      const bx = c.ro(0, 0, w * 0.8).x - c.dir * c.per * 9;
      const cw = 20 * (0.72 + 0.28 * Math.abs(c.cg));
      const baja = c.pose.nat ? 12 * c.pose.nat.cara.bh : 0;
      return (ve ? f(`M${n(bx - cw)} ${n(-h * 0.03 + baja)}Q${n(bx)} ${n(-h * 0.08 + baja)} ${n(bx + cw)} ${n(-h * 0.03 + baja)}Q${n(bx + cw / 2)} ${n(26 + baja * 0.5)} ${n(bx + 3 * c.sg)} ${n(28 + baja * 0.5)}Q${n(bx - cw / 2)} ${n(26 + baja * 0.5)} ${n(bx - cw)} ${n(-h * 0.03 + baja)}Z`, osc, 5) : '')
        + ojosDe(c, w * 0.42, -h * 0.53, 21, 9.5, 34) + bocaDe(c, by, w * 0.42, 14) + (ve ? raya(c.lab(curva([-28, by - 15], [0, by - 29], [28, by - 15]), ''), 13, osc) : '') + narizDe(c, -h * 0.36);
    },
    pelo: (c) => {
      const {w, h, B, W} = c;
      const lag = c.s * 9;
      const mech = Array.from({length: 9}, (_, i) => 104 + i * 19).map((fi) => { const [x, z] = c.pon(w * Math.sin(fi * RAD), B * 0.98 * Math.cos(fi * RAD)); return {x, z, y1: -h * (0.1 + 0.05 * Math.cos((fi - 180) * 3 * RAD))}; });
      const mata = (p: typeof mech) => (p.length ? une(p.map((o): Raya => [o.x, -h * 0.6, o.x * 1.05 + lag, o.y1, 40]), osc, L) : '');
      const borde = (fi: number) => { const o = Math.cos(fi * RAD); return -h * (o > 0 ? 0.56 + 0.28 * Math.sqrt(o) : 0.56 + 0.1 * o); };
      const Wq = W * 1.05;
      const filo = Array.from({length: 25}, (_, i): P2 => { const al = -90 + i * 7.5; return [Wq * Math.sin(al * RAD), borde(al - c.gira)]; });
      const lun = [[-34, -0.92], [0, -1.02], [34, -0.92], [-16, -0.88], [18, -0.88], [72, -0.96], [-72, -0.96], [98, -0.74], [-98, -0.74], [122, -0.98], [-122, -0.98], [150, -0.78], [-150, -0.78], [180, -0.96], [64, -0.76], [-64, -0.76], [172, -0.62]].map(([fi, o]) => { const q = c.piel(fi, w * 0.92, B * 0.92); return q.z < 0.18 ? '' : el(q.x * (1 - Math.max(0, -o - 0.9) * 1.8), o * h, 7 * (0.5 + 0.5 * q.z), 7, C.crema); }).join('');
      const pan = c.pieza('p', `M${n(filo[0][0])} ${n(filo[0][1])}Q${n(-Wq * 1.07)} ${n(-h * 1.16)} 0 ${n(-h * 1.16)}Q${n(Wq * 1.07)} ${n(-h * 1.16)} ${n(Wq)} ${n(filo[24][1])}L${filo.slice().reverse().map(([a, o]) => `${n(a)} ${n(o)}`).join('L')}Z`, C.nar, L, lun);
      const a = 125 * RAD;
      const pp = (r: number, ab: number): number => c.pon(w * r * Math.sin(a), B * r * Math.cos(a))[0] + ab;
      const z = c.pon(w * Math.sin(a), B * Math.cos(a))[1];
      const fl = 0.3 * w * Math.max(0, z / 80);
      const vu = lag * 1.6;
      const nudo = f(`M${n(pp(1.08, 0))} ${n(-h * 0.74)}L${n(pp(1.84, fl + vu))} ${n(-h * 0.92)}L${n(pp(1.74, fl * 1.5 + vu))} ${n(-h * 0.6)}Z`, C.nar, L) + f(`M${n(pp(1.08, 0))} ${n(-h * 0.72)}L${n(pp(1.78, -fl + vu))} ${n(-h * 0.5)}L${n(pp(1.48, -fl * 1.6 + vu))} ${n(-h * 0.32)}Z`, C.nar, L) + (z > 10 ? el(pp(1.02, 0), -h * 0.72, 13, 15, C.nar, L) : '');
      return {atras: (z < 10 ? nudo : '') + mata(mech.filter((o) => o.z < 6)), encima: mata(mech.filter((o) => o.z >= 6)) + pan + (z >= 10 ? nudo : '')};
    },
    manos: (k, v) => [k * (150 + 20 * v), 34, -230 - 200 * v],
  }, pose);
}

/** todas las hojas: [archivo, nombre, dibujo] */
export const HOJAS: Array<[string, string, (u: string, b: number, gira: number, pose?: PoseGiro) => string]> = [
  ['plumon', 'PLUMÓN', plumonGira], ['larguirucho', 'LARGUIRUCHO', largoGira], ['veterano', 'VETERANO', veteranoGira],
  ['alok', 'ALOK', (u, b, a, p) => hermanoGira(u, b, a, 'alok', p)], ['alok-nino', 'ALOK DE NIÑO', (u, b, a, p) => hermanoGira(u, b, a, 'alokito', p)], ['bhaskar', 'BHASKAR DE NIÑO', (u, b, a, p) => hermanoGira(u, b, a, 'bhaskar', p)],
  ...BANDA.map((q): [string, string, (u: string, b: number, gira: number, pose?: PoseGiro) => string] => [q.nombre.toLowerCase(), q.nombre, (u, b, a, p) => fiesteroGira(u, b, a, q, p)]),
];
