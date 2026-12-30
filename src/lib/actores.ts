/**
 * Cuerpo natural para todo el elenco (Peludo incluido): una sola lista de poses, con peso, codos, rodillas y rebote.
 * Las manos se miden desde el hombro en largos de brazo, así la misma pose le queda a un niño y a un adulto.
 * `Papel` = quién es + por dónde va + qué pose y qué cara trae en cada segundo; `actor()` lo dibuja.
 */
import {cl, g, n, TAU, type Mano2, type P2} from './elenco';
import {camara} from './giros';
import {BANDA} from './elenco';
import {fiesteroGira, hermanoGira, plumonGira, swarupElenco, veteranoGira, type PoseElenco} from './girosElenco';
import {esMx, medidaMx, mxGira, type Mx} from './elencoMx';
import {FELIZ, PIE, RESORTES, marcha, peludo, puntosPeludo, zancada, type Cara, type Cuerpo, type Vivo} from './peludo';

const RAD = Math.PI / 180;
/** el piso es y = 0 */
export const POSE = {
  gira: 0, cab: 0, ladea: 0, incl: 0, dobla: 0, sq: 1, bx: 0, by: 0, alt: 0,
  // manos desde el hombro, en largos de brazo: hacia afuera, adelante, arriba
  ml: 0.1, mf: 0.08, ma: -0.93, dl: 0.1, df: 0.08, da: -0.93,
  // pies: hacia afuera de su lugar, adelante, altura, punta abajo (grados)
  pl: 0, pf: 0, ps: 0, pr: 0, ql: 0, qf: 0, qs: 0, qr: 0,
};
export type Pose = typeof POSE;
export const CARA = {
  /** párpado (1 = cerrado), cejas (−1 preocupadas a 1 enojadas) y cuánto suben, tamaño del ojo y la pupila, hacia dónde mira */
  lid: 0.06, ceja: 0, alza: 0, ojo: 1, pup: 1, mx: 0, my: 0,
  /** boca: sonrisa (−1 a 1), apertura, redonda */
  bc: 1, bh: 0.55, br: 0, arco: 0,
};
export type Gesto = typeof CARA;
export interface Nat {p: Pose; vivo: Vivo; cara: Gesto; solo?: 'brazos'; carga?: string}

const c = (...q: Array<Partial<Gesto>>): Gesto => Object.assign({}, CARA, ...q);
/** las ocho expresiones del mapa */
export const GESTOS = {
  feliz: c(), jubilo: c({bh: 1, alza: 6}), sorpresa: c({lid: 0, ojo: 1.16, pup: 0.7, alza: 13, bc: 0, bh: 0.85, br: 1}), pena: c({lid: 0.12, ceja: -0.9, alza: 5, bc: -0.8, bh: 0, my: 0.1}), susto: c({lid: 0, ojo: 1.12, pup: 0.65, ceja: -0.8, alza: 10, bc: -0.7, bh: 0.55}),
  pensando: c({lid: 0.2, ceja: 0.25, alza: 3, mx: 0.6, my: -0.6, bc: 0.1, bh: 0}), firme: c({lid: 0.16, ceja: 0.75, bc: 0.7, bh: 0}), contento: c({lid: 1, arco: 1, bh: 0.7}), sereno: c({bh: 0, bc: 0.9, lid: 0.16}),
};
export const mezclaC = (a: Gesto, b: Gesto, u: number): Gesto => Object.fromEntries((Object.keys(CARA) as Array<keyof Gesto>).map((k) => [k, a[k] + (b[k] - a[k]) * u])) as Gesto;

/* ------------------------------------------------ quién es quién */
export type Quien = 'peludo' | 'swarup' | 'plumon' | 'alok' | 'alokito' | 'bhaskar' | 'veterano' | Mx | number;
/** alto de la cadera, del hombro y de la coronilla */
const MED: Record<string, [number, number, number]> = {peludo: [118, 306, 488], swarup: [226, 432, 640], plumon: [160, 338, 560], alok: [240, 442, 655], alokito: [150, 292, 512], bhaskar: [142, 278, 492], veterano: [186, 350, 580]};
export const medida = (q: Quien): [number, number, number] => (typeof q === 'number' ? [BANDA[q].pierna[0], BANDA[q].pierna[0] + BANDA[q].tronco[0] - 34, BANDA[q].pierna[0] + BANDA[q].tronco[0] + BANDA[q].cabeza[1] * 1.1] : esMx(q) ? medidaMx(q) : MED[q]);
/** qué tan arriba van las manos para llevar algo sobre la cabeza */
export const altoCarga = (q: Quien) => { const [hc, hh, ht] = medida(q); return (ht + 8 - hh) / (q === 'peludo' ? 156 : q === 'swarup' ? 196 : Math.max(132, (hh + 34 - hc) * 0.5 + hc * 0.35)); };
/** largo del paso según la pierna */
const pierna = (q: Quien) => (q === 'peludo' ? 1 : (0.5 + 0.5 * (medida(q)[0] / 200)) * 0.94);
/** avance por ciclo (dos pasos), en unidades del personaje */
export const ciclo = (q: Quien, corre: number) => zancada(corre) * pierna(q);

const sig = (g0: number) => Math.tanh(4 * Math.sin(g0 * RAD));
/** pone la caminata (corre 0) o la carrera (1) encima de la pose; brazos = cuánto se mecen (0 si carga algo) */
export function anda(p: Pose, q: Quien, fase: number, corre: number, w = 1, brazos = 1): Pose {
  if (w < 0.001) return p;
  const m = marcha({...PIE, gira: p.gira}, fase, corre, 1);
  const k = pierna(q);
  const de = sig(p.gira);
  const wb = w * brazos;
  const v = (a: number, b: number, u: number) => a + (b - a) * u;
  return {
    ...p, gira: p.gira + w * (m.gira - p.gira), incl: p.incl + w * m.incl * de, dobla: p.dobla + w * m.dobla * de, bx: p.bx + w * m.bx * de, by: p.by + w * m.by * k, sq: p.sq * (1 + w * (m.sq - 1) * 0.8),
    pl: v(p.pl, 0, w), ql: v(p.ql, 0, w), pf: v(p.pf, m.pf * k, w), ps: v(p.ps, m.ps * k, w), pr: v(p.pr, m.pr, w), qf: v(p.qf, m.qf * k, w), qs: v(p.qs, m.qs * k, w), qr: v(p.qr, m.qr, w),
    ml: v(p.ml, 0.1, wb), dl: v(p.dl, 0.1, wb), mf: v(p.mf, m.mf / 156, wb), df: v(p.df, m.df / 156, wb), ma: v(p.ma, -(m.ma + 306) / 156, wb), da: v(p.da, -(m.da + 306) / 156, wb),
  };
}

/* ------------------------------------------------ bailes: b = tiempos de la música */
export type Baile = 'olas' | 'puños' | 'uno' | 'brinca' | 'mece' | 'dj';
const ola = (x: number) => Math.sin(TAU * x);
/** suave en los extremos y rápido en medio */
const va = (x: number) => Math.tanh(1.5 * Math.sin(Math.PI * x)) / Math.tanh(1.5);
/** cae con el bombo: rápido al bajar, lento al subir */
const cae = (x: number) => { const u = ((x % 1) + 1) % 1; return 0.5 + 0.5 * Math.cos(TAU * (u - 0.07) + 0.5 * Math.sin(TAU * (u - 0.07))); };
export function baila(p: Pose, b0: number, tipo: Baile, e = 1, semilla = 0): Pose {
  // cada quien trae su retraso y su amplitud
  const b = b0 - 0.05 * Math.abs(Math.sin(semilla * 7.3));
  const am = e * (0.88 + 0.24 * Math.abs(Math.sin(semilla * 3.1)));
  const [d, l] = [cae(b), va(b + (semilla % 2))];
  const q: Pose = {...p, sq: p.sq * (1 + 0.025 * am - 0.075 * am * d), by: p.by + 9 * am * d, bx: p.bx + 15 * am * l, incl: p.incl + 4 * am * va(b + (semilla % 2) - 0.12), dobla: p.dobla + 13 * am * va(b + (semilla % 2) - 0.28), gira: p.gira + 11 * am * ola(b / 4 + semilla * 0.3), cab: p.cab + 8 * am * ola(b / 4 - 0.1 + semilla * 0.3), ladea: p.ladea + 5 * am * va(b + (semilla % 2) - 0.4)};
  // el pie que no carga el peso se levanta y marca
  const alza = (x: number) => Math.max(0, x) ** 1.4;
  if (tipo === 'brinca') {
    const s = Math.max(0, Math.sin(Math.PI * (((b % 1) + 1) % 1)));
    q.alt = p.alt + 58 * am * s ** 0.9; q.pr = 34 * s * am; q.qr = 34 * s * am; q.ps = 10 * s; q.qs = 16 * s;
    q.sq = p.sq * (1 + 0.05 * s - 0.13 * am * Math.max(0, 1 - 4 * Math.min(((b % 1) + 1) % 1, 1 - (((b % 1) + 1) % 1))));
  } else if (tipo !== 'dj') { q.ps = 32 * am * alza(l); q.qs = 32 * am * alza(-l); q.pr = 24 * am * alza(l); q.qr = 24 * am * alza(-l); q.pf = 10 * alza(l); q.qf = 10 * alza(-l); }
  const mano = (la: number, f: number, a: number) => [la, f, a];
  let [i, j] = [mano(p.ml, p.mf, p.ma), mano(p.dl, p.df, p.da)];
  if (tipo === 'olas') { const o = (s: number) => mano(0.42 + 0.2 * am * ola(b / 4 + s), 0.22, 0.72 + 0.16 * am * ola(b / 2 + s) - 0.1 * d); [i, j] = [o(0), o(0.45)]; }
  if (tipo === 'puños') { const o = (s: number) => mano(0.24, 0.42, 0.3 + 0.48 * am * (0.5 + 0.5 * va(b + s))); [i, j] = [o(0), o(1)]; }
  if (tipo === 'uno') { i = mano(0.3 + 0.1 * l, 0.2, 0.62 + 0.28 * am * (1 - cae(b - 0.08))); j = mano(0.32 + 0.12 * ola(b / 2), 0.34, -0.52 + 0.12 * ola(b / 2 + 0.2)); if (semilla % 2) [i, j] = [j, i]; }
  if (tipo === 'brinca') { const o = (s: number) => mano(0.34 + 0.1 * s * l, 0.16, 0.6 + 0.3 * am * (1 - cae(b - 0.1))); [i, j] = [o(-1), o(1)]; }
  if (tipo === 'mece') { const o = (s: number) => mano(0.36 + 0.1 * ola(b / 2 + s), 0.36 + 0.14 * ola(b / 2 + s + 0.2), -0.44 + 0.22 * am * ola(b / 2 + s)); [i, j] = [o(0), o(0.5)]; }
  if (tipo === 'dj') { i = mano(0.02 + 0.09 * ola(b / 2), 0.72, -0.48 + 0.04 * d); const w = 0.5 + 0.5 * Math.tanh(4 * ola(b / 8 + 0.1)); j = mano(0.02 + 0.32 * w + 0.07 * ola(b / 2 + 0.3), 0.72 - 0.5 * w, -0.48 + w * (1.3 - 0.26 * cae(b - 0.08))); q.incl += 3; }
  [q.ml, q.mf, q.ma] = i; [q.dl, q.df, q.da] = j;
  return q;
}
export const mezclaP = (a: Pose, b: Pose, u: number): Pose => { const w = cl(u) ** 2 * (3 - 2 * cl(u)); return w <= 0 ? a : w >= 1 ? b : Object.fromEntries((Object.keys(POSE) as Array<keyof Pose>).map((k) => [k, a[k] + (b[k] - a[k]) * w])) as Pose; };

/* ------------------------------------------------ Peludo con las mismas poses */
export function aPeludo(p: Pose): Cuerpo {
  const lat = (l: number, f: number, a: number) => { const x = 108 + l * 158; return a < 0 && f < 0.35 ? Math.max(x, 158) : x; };
  return {...PIE, gira: p.gira, cab: p.cab, incl: p.incl + p.ladea * 0.3, dobla: p.dobla, sq: p.sq, bx: p.bx, by: p.by, alt: p.alt, ml: -lat(p.ml, p.mf, p.ma), mf: p.mf * 156, ma: -306 - p.ma * 156, dl: lat(p.dl, p.df, p.da), df: p.df * 156, da: -306 - p.da * 156, pl: -62 - p.pl, pf: p.pf, ps: p.ps, pr: p.pr, ql: 62 + p.ql, qf: p.qf, qs: p.qs, qr: p.qr};
}
const caraP = (k: Gesto): Cara => ({...FELIZ, lid: cl(0.2 + k.lid * 0.8 - (k.alza > 8 ? 0.2 : 0)), ceja: -k.ceja * 0.8, pup: k.pup, mx: k.mx, my: k.my, ojo: 1 + (k.ojo - 1) * 0.8, bw: 86 * (1 - 0.5 * k.br), bh: 62 * k.bh, bc: k.bc, br: k.br * 0.8});

/* ------------------------------------------------ rebote */
const NOM = Object.keys(RESORTES) as Array<keyof Vivo>;
const DT = 1 / 120;
function puntos(q: Quien, p: Pose, X: number, Y: number): Record<keyof Vivo, P2> {
  if (q === 'peludo') { const r = puntosPeludo(aPeludo(p), X); return Object.fromEntries(NOM.map((k) => [k, [r[k][0], r[k][1] + Y]])) as unknown as Record<keyof Vivo, P2>; }
  const [hc, hh, ht] = medida(q);
  const {pon} = camara(p.gira);
  const B = (hh - hc) * 0.6 + hc * 0.35;
  const [si, co] = [Math.sin(p.incl * RAD), Math.cos(p.incl * RAD)];
  const W = (x: number, h: number): P2 => { const v = (h - hc) * p.sq; const a = x + (p.dobla * (h - hc)) / (hh - hc); return [X + a * co + v * si + p.bx, Y - hc + a * si - v * co + p.by - p.alt]; };
  const pie = (k: number, la: number, f: number, s: number, r: number): P2 => [X + pon(k * (50 + la), f)[0], Y - s - p.alt - r * 0.6];
  return {manoI: W(pon(-(90 + p.ml * B), p.mf * B)[0], hh + p.ma * B), manoD: W(pon(90 + p.dl * B, p.df * B)[0], hh + p.da * B), cabeza: W(0, ht), cola: W(0, hc), pieI: pie(-1, p.pl, p.pf, p.ps, p.pr), pieD: pie(1, p.ql, p.qf, p.qs, p.qr)};
}

/* ------------------------------------------------ el papel completo */
export interface Papel {
  quien: Quien;
  /** segundos en que está en escena */
  de: number;
  a: number;
  /** donde pisa y su tamaño, en unidades de la escena */
  lugar: (t: number) => {x: number; y: number; s: number};
  pose: (t: number) => Pose;
  cara: (t: number) => Gesto;
  tipoI?: (t: number) => Mano2;
  tipoD?: (t: number) => Mano2;
  /** lo que lleva entre las manos, centrado en 0, 0 */
  carga?: (t: number) => string;
  /** embarazo, de 0 a 1 (Elenco México) */
  panza?: (t: number) => number;
  /** sin sombra en el piso (está detrás de algo) */
  sinSombra?: boolean;
  /** sus brazos van encima de lo que lo tapa */
  encima?: boolean;
}
const memoria = new WeakMap<Papel, (t: number) => Vivo>();
function vivoDe(q: Papel) {
  let f = memoria.get(q);
  if (f) return f;
  const N = Math.ceil((q.a - q.de) / DT) + 2;
  let X = 0;
  let ant = q.lugar(q.de);
  const B = Array.from({length: N}, (_, i) => { const t = q.de + i * DT; const l = q.lugar(t); X += (l.x - ant.x) / l.s; ant = l; return puntos(q.quien, q.pose(t), X, l.y / l.s); });
  const out = NOM.map((k) => {
    const [om, z] = RESORTES[k];
    const [d, v] = [[0, 0], [0, 0]];
    return B.map((_, i): P2 => {
      const [a, b, e] = [B[Math.max(0, i - 1)][k], B[i][k], B[Math.min(N - 1, i + 1)][k]];
      for (const j of [0, 1]) { v[j] += DT * (-om * om * d[j] - 2 * z * om * v[j] - cl((a[j] - 2 * b[j] + e[j]) / (DT * DT), -9000, 9000)); d[j] += DT * v[j]; }
      return [d[0], d[1]];
    });
  });
  f = (t: number) => { const w = cl((t - q.de) / DT, 0, N - 1.001); const [i, u] = [Math.floor(w), w % 1]; return Object.fromEntries(NOM.map((k, j) => { const [a, b] = [out[j][i], out[j][i + 1]]; return [k, [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]]; })) as unknown as Vivo; };
  memoria.set(q, f);
  return f;
}
export function actor(u: string, q: Papel, t: number, solo?: 'brazos'): string {
  if (t < q.de || t > q.a) return '';
  const l = q.lugar(t);
  const p = q.pose(t);
  let cara = q.cara(t);
  const vivo = vivoDe(q)(t);
  // parpadeos sueltos, distintos para cada quien
  const sem = typeof q.quien === 'number' ? q.quien + 1 : ({peludo: 1, swarup: 11, plumon: 10} as Record<string, number>)[q.quien] ?? q.quien.length;
  const pa = (((t + sem * 0.77) % (2.3 + (sem % 3) * 0.4)) + 3) % 3;
  if (pa < 0.16 && cara.lid < 0.6 && cara.ojo < 1.08) cara = {...cara, lid: Math.max(cara.lid, Math.sin((Math.PI * pa) / 0.16))};
  const [tipoI, tipoD, carga] = [q.tipoI?.(t), q.tipoD?.(t), q.carga?.(t)];
  let svg: string;
  if (q.quien === 'peludo') {
    const e = aPeludo(p);
    const W = puntosPeludo(e, 0);
    const bulto = carga ? g(`translate(${n((W.manoI[0] + W.manoD[0]) / 2)} ${n((W.manoI[1] + W.manoD[1]) / 2 + p.alt)}) rotate(${n(p.incl * 0.6)})`, carga) : undefined;
    svg = peludo(u, e, caraP(cara), {t, vivo, manoI: tipoI, manoD: tipoD, ojos: cara.lid > 0.86 ? (cara.arco ? 'arco' : 'cerrado') : 'normal', soloBrazos: solo === 'brazos', sombra: -1, bulto});
  } else {
    const pose: PoseElenco = {tipoI, tipoD, nat: {p, vivo, cara, solo, carga}, panza: q.panza?.(t)};
    const b = t * 2.3;
    svg = typeof q.quien === 'number' ? fiesteroGira(u, b, p.gira, {...BANDA[q.quien], brazos: ['baile', 'baile']}, pose) : q.quien === 'swarup' ? swarupElenco(u, b, p.gira, pose) : q.quien === 'plumon' ? plumonGira(u, b, p.gira, pose) : q.quien === 'veterano' ? veteranoGira(u, b, p.gira, pose) : esMx(q.quien) ? mxGira(u, b, p.gira, q.quien, pose) : hermanoGira(u, b, p.gira, q.quien, pose);
  }
  return g(`translate(${Math.round(l.x * 100) / 100} ${Math.round(l.y * 100) / 100}) scale(${Math.round(l.s * 1e4) / 1e4})`, svg);
}

/** hoja para revisar poses y caras: 2400 × 1700 */
export function hojaActor(q: Quien): string {
  const T = 60 / 138;
  const papel = (pose: (t: number) => Pose, cara: Gesto, carga?: string): Papel => ({quien: q, de: 0, a: 4, lugar: () => ({x: 0, y: 0, s: 1}), pose, cara: () => cara, carga: carga ? () => carga : undefined});
  const G = Object.values(GESTOS);
  const fila = (y: number, a: string[]) => a.map((s, i) => g(`translate(${160 + i * (2400 / a.length)} ${y}) scale(.72)`, s)).join('');
  const bails: Baile[] = ['olas', 'puños', 'uno', 'brinca', 'mece', 'dj'];
  return '<rect width="2400" height="1700" fill="#7a5cc8"/>' + fila(540, [0, 1, 2, 3, 4, 5, 6, 7].map((i) => actor(`a${i}`, papel((t) => anda({...POSE, gira: i < 4 ? 78 : i < 6 ? 60 : -130}, q, i / 4 + t * 0.0001, i > 3 && i < 6 ? 1 : 0), G[0]), 1)))
    + fila(1080, bails.flatMap((x, i) => [0, 0.5].map((o) => actor(`b${i}${o}`, papel((t) => baila({...POSE, gira: 10}, t / T, x, 1, i), G[i % 9]), (4 + i + o) * T))).slice(0, 9)) + fila(1620, G.map((k, i) => actor(`c${i}`, papel(() => (i === 4 ? {...POSE, ml: 0.05, dl: 0.05, ma: 0.95, da: 0.95} : {...POSE, gira: i * 5 - 20, cab: 10}), k), 1)));
}
