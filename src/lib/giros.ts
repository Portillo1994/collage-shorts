/**
 * Personajes que se pueden ver desde cualquier lado: Peludo y Swarup de frente, 3/4, lado, 3/4 de espaldas y espaldas.
 * `gira` son grados: 0 = de frente, 90 = de lado mirando a la derecha del cuadro, 180 = de espaldas, −90 = mirando a la izquierda.
 * Cada rasgo vive en su lugar del cuerpo (ángulo y altura) y de ahí se proyecta; por eso los ángulos de en medio también sirven.
 * Mismas unidades que elenco.ts: el piso es y = 0.
 */
import {C, TINTA, TAU, caida, ci, cl, el, enCurva, f, fideo, final, g, lado, mano2, n, piezas, raya, une, type Mano2, type P2, type Raya} from './elenco';

const INK = TINTA;
const RAD = Math.PI / 180;
const L = 8;

/** punto del cuerpo: hacia su lado (derecha del cuadro si está de frente), hacia adelante y altura */
export type P3 = [number, number, number];
export interface PoseGiro {
  /** manos izquierda y derecha del cuadro (visto de frente) */
  izq?: P3;
  der?: P3;
  tipoI?: Mano2;
  tipoD?: Mano2;
  /** largo del paso; 0 = parado. Da un paso por tiempo */
  anda?: number;
  /** cuánto baila (0 a 1) */
  baile?: number;
  cerrado?: boolean;
  mira?: P2;
  /** lo que carga arriba: va delante de la cabeza y detrás de la mano cercana */
  bulto?: string;
}

export const camara = (gira: number) => {
  const [s, c] = [Math.sin(gira * RAD), Math.cos(gira * RAD)];
  /** x en el cuadro y qué tan cerca está de quien mira */
  const pon = (lat: number, fwd: number): P2 => [lat * c + fwd * s, fwd * c - lat * s];
  /** punto en la superficie de un cuerpo ovalado (A = medio ancho, B = medio fondo); lo que queda atrás se pega a la orilla */
  const piel = (fi: number, A: number, B: number) => {
    const [sf, cf] = [Math.sin(fi * RAD), Math.cos(fi * RAD)];
    const [nx, nz] = [(sf / A) * c + (cf / B) * s, (cf / B) * c - (sf / A) * s];
    const W = Math.hypot(A * c, B * s);
    return {x: nz < 0 ? Math.sign(nx) * W : pon(A * sf, B * cf)[0], z: nz / Math.hypot(nx, nz), W};
  };
  return {s, c, pon, piel};
};
export const asin = (v: number) => Math.asin(cl(v, -1, 1)) / RAD;
export const curva = (p: P2, q: P2, r: P2, N = 10): P2[] => Array.from({length: N + 1}, (_, i) => enCurva([p, q, r], i / N));
export const pol = (p: P2[], z = 'Z') => `M${p.map(([a, b]) => `${n(a)} ${n(b)}`).join('L')}${z}`;
/** pie al que le toca avanzar: adelante, y se levanta mientras va al frente */
export const pisada = (b: number, k: number, paso: number) => { const a = Math.PI * b + (k > 0 ? 0 : Math.PI); return {fwd: paso * Math.cos(a), sube: paso ? 30 * Math.max(0, -Math.sin(a)) : 0}; };

/* ------------------------------------------------ Peludo */
export function peludoGira(u: string, b: number, gira: number, pose: PoseGiro = {}) {
  const {s: sg, c: cg, pon, piel} = camara(gira);
  const pieza = piezas(u);
  const paso = pose.anda ?? 0;
  const v = pose.baile ?? (paso ? 0 : 1);
  const d = caida(b) * v;
  const s = lado(b) * v;
  const y = 22 * d - (paso ? 12 * Math.abs(Math.sin(Math.PI * b)) : 0);
  const [col, osc] = ['#35d3b4', '#1fa58e'];
  // la panza sale un poco hacia adelante
  const panza = (yy: number) => 17 * sg * Math.exp(-(((yy + 175) / 95) ** 2));
  const R = (yy: number) => { const q = cl((yy + 282) / 206, -0.98, 0.98); return Math.sqrt(1 - q * q) * (118 + 48 * (0.5 + 0.5 * q)); };
  /** lleva un punto dibujado de frente a su lugar en el cuerpo girado */
  const en = (x: number, yy: number, abre = 0): P2 & {z?: number} => { const r = R(yy); const q = piel(asin(x / r) * (1 + abre * sg * sg), r, r); return [q.x + panza(yy), yy]; };
  const zDe = (x: number, yy: number, abre = 0) => piel(asin(x / R(yy)) * (1 + abre * sg * sg), 1, 1).z;
  const parche = (p: P2[], abre = 0) => pol(p.map(([a, c]) => en(a, c, abre)));

  const N = 40;
  let pelo = '';
  for (let i = 0; i <= N; i++) {
    const punto = (q: number, e: number): P2 => { const w = (q / N) * TAU - Math.PI / 2; const an = 118 + 48 * (0.5 + 0.5 * Math.sin((i / N) * TAU - Math.PI / 2)); const yy = -282 + Math.sin(w) * (206 + e); return [Math.cos(w) * (an + e) + (e > 0 ? -s * 7 - (paso ? sg * 7 : 0) : 0) + panza(yy), yy]; };
    const [vx, vy] = punto(i, 0);
    if (!i) pelo = `M${n(vx)} ${n(vy)}`;
    else { const [px, py] = punto(i - 0.35, 19 + 6 * Math.sin(i * 2.4) + 4 * d); pelo += `L${n(px)} ${n(py + 5)}L${n(vx)} ${n(vy)}`; }
  }

  const pie = (k: number) => {
    const {fwd, sube} = pisada(b, k, paso);
    const a = paso ? sube * 0.75 : Math.max(0, k * s) * 32 * (1 - d);
    const [x, z] = pon(k * 70, fwd + (paso ? 0 : k * -10 * Math.abs(sg)));
    const punta = gira + k * 36 * (1 - 0.7 * Math.abs(sg));
    const [e, ze] = [Math.sin(punta * RAD), Math.cos(punta * RAD)];
    const t = 42 + 44 * Math.abs(e);
    const dir = e < 0 ? -1 : 1;
    const garras = ze > -0.35 ? [0.2, 0.52, 0.84].map((q) => (Math.abs(e) < 0.3 ? (q - 0.52) * 1.75 * t : q * t)).map((c0) => f(`M${n(c0 - 9)} 2Q${n(c0)} -24 ${n(c0 + 9)} 2Z`, C.crema, 5)).join('') : raya(`M${n(-t * 0.2)} -8q8 -10 18 0`, 5);
    return {z, svg: g(`translate(${n(x)} ${n(-a)}) scale(${dir} 1) rotate(${n(paso ? sube * 0.45 * Math.abs(e) : 0)})`, une([[0, -96 + a * 0.4 + y * 0.5, 0, -34, 44]], col, L) + pieza(`up${k}`, `M-42 0Q-46 -46 0 -46Q${n(t - 2)} -46 ${n(t)} 0Z`, osc, L) + garras)};
  };
  const brazo = (k: number) => {
    const m = (k < 0 ? pose.izq : pose.der) ?? [k * 176, 14 - (paso ? pisada(b, k, paso).fwd * 1.1 : 0), -196 + (paso ? -Math.abs(pisada(b, k, paso).fwd) * 0.25 : 0)] as P3;
    const [hx, hz] = pon(k * 112, 0);
    const [mx, mz] = pon(m[0], m[1]);
    const [qx] = pon((k * 112 + m[0]) / 2 + k * 40, m[1] / 2 - 12);
    const c: P2[] = [[hx + s * 12, -306 + y], [qx, (-306 + m[2]) / 2 + 4 + y], [mx, m[2] + y]];
    const an = final(c);
    const pul = [0.62, 0.72, 0.82].map((q, i) => { const [p1, p2] = [enCurva(c, q - 0.01), enCurva(c, q + 0.01)]; const l = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) || 1; const [ux, uy] = [-(p2[1] - p1[1]) / l, (p2[0] - p1[0]) / l]; const D = `M${n(p1[0] - ux * 23)} ${n(p1[1] - uy * 23)}L${n(p1[0] + ux * 23)} ${n(p1[1] + uy * 23)}`; return raya(D, 15) + raya(D, 7.5, [C.lima, C.rosa, C.amar][i]); }).join('');
    const pulgar = Math.abs(sg) > 0.5 ? -Math.sign(sg) : k * Math.sign(cg || 1) * (m[2] > -300 ? -1 : 1);
    return {z: hz * 0.7 + mz * 0.3, svg: fideo(c, 40, col, L) + (hz > 28 ? el(c[0][0], c[0][1] - 9, 27, 21, col) + raya(`M${n(c[0][0] - 20)} ${n(c[0][1] - 24)}l9 14l11 -13l11 14l9 -13`, 5.5, osc) : '') + mano2(c[2][0], c[2][1], an, pulgar, (k < 0 ? pose.tipoI : pose.tipoD) ?? 'palma', col, L * 0.9) + pul};
  };
  const cuerno = (k: number) => {
    const [x, z] = pon(k * 62, 0);
    const [h] = pon(k, 0);
    const a = Math.abs(h);
    const [px, py] = [h * 44 - sg * 16, -76];
    const [l, r]: P2[] = h > 0 ? [[-28 + 14 * a, -28 - 16 * a], [28 + 18 * a, -28 + 14 * a]] : [[-28 - 18 * a, -28 + 14 * a], [28 - 14 * a, -28 - 16 * a]];
    const [ba, bc]: P2[] = [[-24, 16], [24, 16]];
    const franja = [0.2, 0.47, 0.73].map((q) => { const [p1, p2] = [enCurva([ba, l, [px, py]], q), enCurva([bc, r, [px, py]], q)]; return `M${n(p1[0] - 4)} ${n(p1[1])}Q${n((p1[0] + p2[0]) / 2)} ${n((p1[1] + p2[1]) / 2 + 7)} ${n(p2[0] + 4)} ${n(p2[1])}`; }).join('');
    return {z, svg: g(`translate(${n(x)} -470) rotate(${n(s * 3)})`, pieza(`uc${k}`, `M${ba}Q${n(l[0])} ${n(l[1])} ${n(px)} ${py}Q${n(r[0])} ${n(r[1])} ${bc}Z`, C.crema, L, raya(franja, 9, C.nar)))};
  };
  const mira = pose.mira ?? [0, 0];
  const ojo = (id: string, x0: number, cy: number, q: number) => {
    const z = zDe(x0, cy, 0.55);
    if (z < 0.05) return '';
    const cx = en(x0, cy, 0.55)[0] - sg * 5;
    const rx = q * (0.66 + 0.34 * z);
    const ox = mira[0] || s * 0.93 * cg + sg * 0.75;
    const alto = pose.cerrado ? cy + q + 4 : cy - q * 0.52;
    return {cx, svg: pieza(id, `M${n(cx - rx)} ${cy}A${n(rx)} ${q} 0 1 1 ${n(cx + rx)} ${cy}A${n(rx)} ${q} 0 1 1 ${n(cx - rx)} ${cy}Z`, '#fff', L * 0.8, g(`translate(${n(ox * rx * 0.34)} ${n(mira[1] * q * 0.25)})`, el(cx, cy + 4, rx * 0.5, q * 0.48, C.nar) + el(cx, cy + 4, rx * 0.26, q * 0.25, INK) + ci(cx + q * 0.16, cy - q * 0.16, q * 0.12, '#fff')) + f(`M${n(cx - rx - 4)} ${cy - q - 4}H${n(cx + rx + 4)}V${n(alto)}H${n(cx - rx - 4)}Z`, osc) + raya(`M${n(cx - rx - 4)} ${n(pose.cerrado ? cy + q * 0.4 : alto)}h${n(2 * rx + 8)}`, 6))};
  };
  const ojosV = [ojo('uo1', -38, -402, 46), ojo('uo2', 44, -394, 35)].filter(Boolean).map((o) => (o as {svg: string}).svg);
  if (sg > 0.3) ojosV.reverse(); // el ojo cercano tapa al lejano

  // marcas del pelo y manchas en todo el cuerpo, también atrás
  const marca = ([fi, yy]: number[]) => { const q = piel(fi, R(yy), R(yy)); return q.z < 0.2 ? '' : raya(`M${n(q.x + panza(yy) - 11 * q.z)} ${yy}l${n(10 * q.z)} 20l${n(12 * q.z)} -18`, 5.5, osc); };
  const mancha = ([fi, yy, r]: number[]) => { const q = piel(fi, R(yy), R(yy)); return q.z < 0.1 ? '' : el(q.x + panza(yy), yy, r * (0.45 + 0.55 * q.z), r, osc); };
  const marcas = [[-68, -330], [58, -306], [-76, -236], [70, -220], [0, -474], [110, -350], [-112, -296], [146, -270], [-150, -350], [180, -300], [168, -400], [-128, -210], [132, -205], [-164, -240], [-100, -420]].map(marca).join('')
    + [[-62, -400, 13], [66, -382, 16], [80, -350, 9], [-76, -372, 8], [-140, -392, 15], [150, -340, 12], [-158, -365, 8], [172, -205, 14], [-172, -186, 8]].map(mancha).join('');
  const barriga = zDe(0, -182) > -0.3 ? parche([...curva([-104, -182], [-104, -274], [0, -274]), ...curva([0, -274], [104, -274], [104, -182]), ...curva([104, -182], [104, -90], [0, -90]), ...curva([0, -90], [-104, -90], [-104, -182])], 0.15) : '';
  const bocaVe = zDe(0, -290) > -0.35;
  const ab = 0.45;
  const boca = !bocaVe ? '' : pieza('um', parche([...curva([-86, -318], [0, -286], [86, -318]), ...curva([86, -318], [86, -240 + 14 * d], [0, -238 + 14 * d]), ...curva([0, -238 + 14 * d], [-86, -240 + 14 * d], [-86, -318])], ab), '#4a1040', L,
    f(parche([...curva([-42, -240 + 12 * d], [6, -290 + 12 * d], [54, -240 + 12 * d]), [54, -220], [-42, -220]], ab), '#ff6f9f') + [[-74, -48], [46, 72]].map(([a, c]) => f(parche([[a, -334], [a, -306], [(a + c) / 2, -299], [c, -306], [c, -334]], ab), C.crema, 5)).join(''))
    + (zDe(-42, -262, ab) > 0.1 ? f(parche([[-54, -250 + 12 * d], [-42, -278 + 12 * d], [-28, -242 + 13 * d]], ab), C.crema, 5) : '');

  // riñonera: el cinturón rodea todo el cuerpo; la bolsa va al frente y el broche atrás
  const bolsa = () => {
    const z = cg;
    const a = 53 * Math.abs(cg) + 27 * Math.abs(sg);
    const x = sg * (R(-118) + 22) + panza(-118);
    const dx = 5 * Math.abs(cg);
    return {z, svg: pieza('ug', `M${n(x - a - 3)} -146Q${n(x)} -132 ${n(x + a + 3)} -146L${n(x + a - dx)} -84Q${n(x)} -72 ${n(x - a + dx)} -84Z`, C.rosa, L, raya(`M${n(x - a - 8)} -122Q${n(x)} -108 ${n(x + a + 8)} -122`, 5) + (cg > 0.3 ? g(`translate(${n(x)} 0) scale(${n(cg)} 1)`, f('M4 -112L-10 -94H0L-5 -80L12 -98H2Z', C.lima, 3) + raya('M30 -115v16', 5, C.amar)) : ''))};
  };
  const bo = bolsa();
  const broche = -cg > 0.2 ? g(`translate(${n(-sg * R(-150))} -146) scale(${n(-cg)} 1)`, `<rect x="-26" y="-17" width="52" height="34" rx="8" fill="${C.lima}" stroke="${INK}" stroke-width="6"/>` + raya('M0 -12V12', 5)) : '';
  // colita: solo se asoma de lado y de espaldas
  const cola = () => { const x = -sg * (R(-120) + 16) + panza(-120); return {z: -cg, svg: cg > 0.5 ? '' : g(`translate(${n(x)} -90) rotate(${n(-sg * 24 + s * 8)})`, f(`M${Array.from({length: 22}, (_, i) => { const w = (i / 22) * TAU; const r = i % 2 ? 37 : 26; return `${n(Math.cos(w) * r)} ${n(Math.sin(w) * r)}`; }).join('L')}Z`, col, L) + raya('M-12 -6l9 16l11 -15', 5.5, osc))}; };
  const co = cola();

  const [pies, brazos, cuernos] = [[-1, 1].map(pie), [-1, 1].map(brazo), [-1, 1].map(cuerno)].map((p) => p.sort((p1, p2) => p1.z - p2.z));
  const tronco = g(`translate(${n(s * 9)} ${n(y)}) translate(0 -70) skewX(${n(-s * 4 - (paso ? sg * 3 : 0))}) scale(${n(1000 + 45 * d) / 1000} ${n(1000 - 55 * d) / 1000}) translate(0 70)`,
    cuernos.map((q) => q.svg).join('') + (bo.z < 0.05 && Math.abs(sg) < 0.98 ? bo.svg : '') + (co.z < 0.05 ? co.svg : '')
    + pieza('ub', pelo, col, L, (barriga ? f(barriga, '#c9f7dc') : '') + marcas, 'M70 -520H240V-40H-40Q130 -110 126 -270Q120 -430 70 -520Z')
    + pieza('uf', `M${n(-139 + panza(-178))} -178Q${n(panza(-140))} -118 ${n(139 + panza(-178))} -178L${n(131 + panza(-152))} -152Q${n(panza(-120))} -92 ${n(-131 + panza(-152))} -152Z`, '#6a35e8', L * 0.8) + broche
    + (bo.z >= 0.05 || Math.abs(sg) >= 0.98 ? bo.svg : '') + (co.z >= 0.05 ? co.svg : '') + ojosV.join('') + boca);
  return pies.map((q) => q.svg).join('') + brazos.filter((q) => q.z < 0.25 * 112).map((q) => q.svg).join('') + tronco + (pose.bulto ? g(`translate(0 ${n(y)})`, pose.bulto) : '') + brazos.filter((q) => q.z >= 0.25 * 112).map((q) => q.svg).join('');
}

/* ------------------------------------------------ Swarup */
export function swarupGira(u: string, b: number, gira: number, pose: PoseGiro & {abre?: number} = {}) {
  const {s: sg, c: cg, pon, piel} = camara(gira);
  const pieza = piezas(u);
  const paso = pose.anda ?? 0;
  const v = pose.baile ?? (paso ? 0 : 1);
  const d = caida(b) * v;
  const s = lado(b) * v;
  const y = 20 * d - (paso ? 12 * Math.abs(Math.sin(Math.PI * b)) : 0);
  const [tez, ropa, osc] = ['#d99a68', '#6a35e8', '#4a3a5e'];
  const [T, Z] = [-464 + y, -212 + y];
  const M = (T + Z) / 2 + 20;
  const quad = (a: number, m: number, c: number, t: number) => (1 - t) ** 2 * a + 2 * t * (1 - t) * m + t * t * c;
  const tY = (yy: number) => cl((yy - T) / (Z - T));
  const panza = (t: number) => quad(-6, 22, 0, t) * sg;
  const ropaEn = (fi: number, yy: number) => { const t = tY(yy); const q = piel(fi, quad(116, 128, 100, t), quad(74, 98, 78, t)); return {...q, x: q.x + panza(t)}; };
  const parche = (p: P2[]) => pol(p.map(([a, c]) => [ropaEn(asin(a / 116), c).x, c] as P2));

  const pie = (k: number) => {
    const {fwd, sube} = pisada(b, k, paso);
    const a = paso ? sube : Math.max(0, k * s) * 24;
    const avance = paso ? fwd : k * -12 * Math.abs(sg);
    const [x, z] = pon(k * 54, avance);
    const [cx] = pon(k * 44, 0);
    const [rx] = pon(k * 58, avance * 0.55 + (paso ? 16 + sube * 0.8 : 0));
    const punta = gira + k * 45 * (1 - Math.abs(sg) * 0.8);
    const e = Math.sin(punta * RAD);
    const [t, dir] = [30 + 42 * Math.abs(e), e < 0 ? -1 : 1];
    const incl = paso ? -sube * 0.5 * sg : 0;
    return {z, alto: false, svg: fideo([[cx + panza(1), Z - 20], [rx, -102], [x, -40 - a]], 50, '#fff1d6', L)
      + g(`translate(${n(x)} ${n(-a)}) rotate(${n(-incl)}) scale(${dir} 1)`, pieza(`z${k}`, `M-30 0V-34Q-28 -50 -4 -46Q${n(t * 0.27)} -48 ${n(Math.max(20, t * 0.45))} -34Q${n(t - 2)} -28 ${n(t)} -8V0Z`, C.nar, L, `<rect x="-40" y="-11" width="130" height="14" fill="#fff"/>${raya('M-40 -11H90', 5)}`))};
  };
  const brazo = (k: number) => {
    const an0 = paso ? pisada(b, k, paso).fwd : 0;
    const m = (k < 0 ? pose.izq : pose.der) ?? [k * 142, 16 - an0 * 1.15, -236 - Math.abs(an0) * 0.3] as P3;
    const [hx, hz] = pon(k * 100, 0);
    const [mx, mz] = pon(m[0], m[1]);
    const [qx] = pon((k * 100 + m[0]) / 2 + k * 36, m[1] / 2 - 22);
    const c: P2[] = [[hx + panza(0), T + 40], [qx, (T + 40 + m[2] + y) / 2 + 8], [mx, m[2] + y]];
    const corte: P2[] = [c[0], [c[0][0] + (c[1][0] - c[0][0]) * 0.44, c[0][1] + (c[1][1] - c[0][1]) * 0.44], enCurva(c, 0.44)];
    const pulgar = Math.abs(sg) > 0.5 ? -Math.sign(sg) : k * Math.sign(cg || 1) * (m[2] > -300 ? -1 : 1);
    return {z: hz * 0.7 + mz * 0.3, alto: m[2] < -500, svg: fideo(c, 32, tez, L) + mano2(c[2][0], c[2][1], final(c), pulgar, (k < 0 ? pose.tipoI : pose.tipoD) ?? 'puño', tez, L * 0.85) + fideo(corte, 58, ropa, L)};
  };

  /* chamarra: grecas alrededor y playera al frente */
  const Wh = Math.hypot(116 * cg, 74 * sg);
  const Wp = Math.hypot(128 * cg, 98 * sg);
  const Wc = Math.hypot(100 * cg, 78 * sg);
  const [oh, op] = [-6 * sg, 22 * sg];
  const grecas = [0.3, 0.55, 0.8].map((q) => { const yy = T + (Z - T) * q; const p = Array.from({length: 49}, (_, i) => { const fi = -180 + i * 7.5; const r = ropaEn(fi, yy); return {r, y: yy + (i % 4 === 0 ? 16 : i % 4 === 2 ? 0 : 8)}; }); let D = ''; let on = false; for (const a of p.concat(p.slice(1))) { if (a.r.z < -0.12) on = false; else { D += `${on ? 'L' : 'M'}${n(a.r.x)} ${n(a.y)}`; on = true; } } return raya(D, 7, C.lima); }).join('');
  const ve = cg > 0.15;
  const tira = (a: number, c: number): P2[] => { const l = Array.from({length: 9}, (_, i): P2 => [a + ((c - a) * i) / 8, T - 20 + ((Z - T + 50) * i) / 8]); return [...l, ...l.slice().reverse().map(([x, yy]): P2 => [-x, yy])]; };
  const playera = !ve ? '' : f(parche(tira(30, 16)), INK) + f(parche(tira(23, 11)), C.crema);
  const tronco = pieza('t', `M${n(-Wh + oh)} ${n(T + 8)}Q${n(oh)} ${n(T - 30)} ${n(Wh + oh)} ${n(T + 8)}Q${n(Wp + op)} ${n(M)} ${n(Wc)} ${n(Z)}Q0 ${n(Z + 26)} ${n(-Wc)} ${n(Z)}Q${n(-Wp + op)} ${n(M)} ${n(-Wh + oh)} ${n(T + 8)}Z`, ropa, L, grecas + playera, `M${n(Wh * 0.5)} ${n(T - 30)}H170V${n(Z + 30)}H${n(-Wc * 0.3)}Q${n(Wp * 0.62 + op)} ${n(Z - 20)} ${n(Wp * 0.62 + op)} ${n(M)}Z`);

  /* audífonos al cuello */
  const banda = Array.from({length: 25}, (_, i) => { const fi = -96 + i * 8; const [x, z] = pon(74 * Math.sin(fi * RAD), 66 * Math.cos(fi * RAD)); return {x: x + oh, y: T + 14 + 32 * Math.cos(fi * RAD), z}; }).filter((p) => p.z > -8).map((p): P2 => [p.x, p.y]);
  const cinta = cg > -0.5 && banda.length > 2 ? raya(pol(banda, ''), 20) + raya(pol(banda, ''), 8, '#5a5090') : '';
  const copas = [-1, 1].map((k) => { const [x, z] = pon(k * 78, 0); const w = 34 * Math.abs(cg) + 50 * Math.abs(sg); return {z, svg: `<rect x="${n(x + oh - w / 2)}" y="${n(T - 8)}" width="${n(w)}" height="50" rx="${n(14 + 10 * Math.abs(sg))}" fill="#5a5090" stroke="${INK}" stroke-width="${L}"/>` + (z > 30 ? ci(x + oh, T + 17, 10, C.lima, 5) : '')}; });

  /* cabeza: barbilla en y = 0 */
  const [w, h, B] = [72, 138, 80];
  const W = Math.hypot(w * cg, B * sg);
  const dir = sg < 0 ? -1 : 1;
  const per = cl((Math.abs(sg) - 0.55) / 0.45);
  const cara1: P2[] = [...Array.from({length: 13}, (_, i): P2 => { const t = i / 12; const q = 1 - t; return [3 * q * q * t * 1.06 + 3 * q * t * t * 1.1 + t ** 3, -(q ** 3) - 3 * q * q * t - 3 * q * t * t * 0.62 - t ** 3 * 0.36]; }), ...curva([1, -0.36], [0.86, 0.0145], [0, 0.029], 12).slice(1)];
  const gau = (a: number, m: number, q: number) => Math.exp(-(((a - m) / q) ** 2));
  const orilla = (k: number) => cara1.map(([a, c]): P2 => {
    if (k === dir) return [k * (W * a ** (1 - 0.45 * per) + per * (19 * gau(c, -0.34, 0.095) - 6 * gau(c, -0.5, 0.07) + 4 * gau(c, -0.17, 0.05) + 3 * gau(c, -0.04, 0.05))), c * h];
    return [k * W * a * (1 - 0.34 * per * cl((c + 0.36) / 0.36)), c * h];
  });
  const forma = pol([...orilla(1), ...orilla(-1).reverse()]);
  const rostro = (x: number, abre = 0.45, A = w) => piel(asin(x / A) * (1 + abre * sg * sg), A, (A * B) / w);
  const E = -h * 0.53;
  const mira = pose.mira ?? [0, 0];
  const ojos = [-1, 1].map((k) => { const q = rostro(k * w * 0.42); if (q.z < 0.12) return ''; const a = 0.55 + 0.45 * q.z; const x = q.x - dir * per * 5;
    return (pose.cerrado ? raya(`M${n(x - 15 * a)} ${n(E)}q${n(15 * a)} 11 ${n(30 * a)} 0`, 6.5) : g(`translate(${n(x)} ${n(E)}) scale(${n(a * 100) / 100} 1)`, ci(0, 0, 21, '#fff', L * 0.72) + ci(cl(mira[0] + sg * 0.7, -1, 1) * 9, cl(mira[1], -1, 1) * 8 + 1, 9.5, INK)))
      ; }).join('');
  const cejas = [-1, 1].map((k) => { const q = rostro(k * w * 0.42); const a = 0.55 + 0.45 * q.z; const x = q.x - dir * per * 5; return q.z < 0.12 ? '' : raya(`M${n(x - 18 * a)} ${n(E - 34)}L${n(x + 18 * a)} ${n(E - 34)}`, 9); }).join('');
  const frente = rostro(0);
  const nariz = frente.z > 0.35 ? raya(`M${n(frente.x * 1.02 - 8)} ${n(-h * 0.36)}q${n(8 + sg * 7)} 10 16 0`, 6) : '';
  const by = -h * 0.18;
  const ab = pose.abre ?? 0.4;
  const mw = w * (0.36 + 0.08 * ab);
  const lab = (p: P2[], z = 'Z') => pol(p.map(([a, c]) => [rostro(a, 0.8, w * 0.92).x, c] as P2), z);
  const hayBoca = frente.z > -0.2;
  const boca = !hayBoca ? '' : pieza('b', lab([...curva([-mw, by - 14], [0, by], [mw, by - 14]), ...curva([mw, by - 14], [mw * 0.9, by + 32 * ab], [0, by + 34 * ab]), ...curva([0, by + 34 * ab], [-mw * 0.9, by + 32 * ab], [-mw, by - 14])]), '#5a1238', 5.5, `<rect x="-120" y="${n(by - 26)}" width="240" height="27" fill="#fff"/>`)
    + raya(lab(curva([-28, by - 15], [0, by - 29], [28, by - 15]), ''), 13, osc);
  const bx = rostro(0, 0, w * 0.8).x - dir * per * 9;
  const cw = 20 * (0.72 + 0.28 * Math.abs(cg));
  const candado = !hayBoca ? '' : f(`M${n(bx - cw)} ${n(-h * 0.03)}Q${n(bx)} ${n(-h * 0.08)} ${n(bx + cw)} ${n(-h * 0.03)}Q${n(bx + cw / 2)} 26 ${n(bx + 3 * sg)} 28Q${n(bx - cw / 2)} 26 ${n(bx - cw)} ${n(-h * 0.03)}Z`, osc, 5);
  const oreja = [-1, 1].map((k) => { const [x, z] = pon(k * (w + 4), -6); const a = 15 + 4 * Math.abs(sg); return {z, svg: el(x, -h * 0.44, a, 21, tez, L) + raya(`M${n(x - 4 * (Math.abs(sg) > 0.5 ? dir : k * Math.sign(cg)))} ${n(-h * 0.5)}q${9 * (Math.abs(sg) > 0.5 ? dir : k * Math.sign(cg))} 8 0 16`, 4)}; });
  // melena corta: mechones de oreja a oreja por detrás
  const mechones = Array.from({length: 9}, (_, i) => 104 + i * 19).map((fi) => { const [x, z] = pon(w * 1.0 * Math.sin(fi * RAD), B * 0.98 * Math.cos(fi * RAD)); return {x, z, y1: -h * (0.1 + 0.05 * Math.cos((fi - 180) * 3 * RAD))}; });
  const mata = (p: typeof mechones) => (p.length ? une(p.map((q): Raya => [q.x, -h * 0.6, q.x * 1.05 - (paso ? sg * 5 : 0), q.y1, 40]), osc, L) : '');
  // paliacate con el nudo atrás, de su lado izquierdo
  const borde = (fi: number) => { const q = Math.cos(fi * RAD); return -h * (q > 0 ? 0.56 + 0.28 * Math.sqrt(q) : 0.56 + 0.1 * q); };
  const Wq = W * 1.05;
  const filo = Array.from({length: 25}, (_, i): P2 => { const al = -90 + i * 7.5; return [Wq * Math.sin(al * RAD), borde(al - gira)]; });
  const lunares = [[-34, -0.92], [0, -1.02], [34, -0.92], [-16, -0.88], [18, -0.88], [72, -0.96], [-72, -0.96], [98, -0.74], [-98, -0.74], [122, -0.98], [-122, -0.98], [150, -0.78], [-150, -0.78], [180, -0.96], [64, -0.76], [-64, -0.76], [172, -0.62]].map(([fi, c]) => { const q = piel(fi, w * 0.92, B * 0.92); return q.z < 0.18 ? '' : el(q.x * (1 - Math.max(0, -c - 0.9) * 1.8), c * h, 7 * (0.5 + 0.5 * q.z), 7, C.crema); }).join('');
  const panuelo = pieza('p', `M${n(filo[0][0])} ${n(filo[0][1])}Q${n(-Wq * 1.07)} ${n(-h * 1.16)} 0 ${n(-h * 1.16)}Q${n(Wq * 1.07)} ${n(-h * 1.16)} ${n(Wq)} ${n(filo[24][1])}L${filo.slice().reverse().map(([a, c]) => `${n(a)} ${n(c)}`).join('L')}Z`, C.nar, L, lunares);
  const nudo = () => {
    const a = 125 * RAD;
    const p = (r: number, abre: number): number => pon(w * r * Math.sin(a), B * r * Math.cos(a))[0] + abre;
    const z = pon(w * Math.sin(a), B * Math.cos(a))[1];
    const fl = 0.3 * w * Math.max(0, z / 80);
    const vu = -(paso ? sg * 16 : 0) + s * 8;
    return {z, svg: f(`M${n(p(1.08, 0))} ${n(-h * 0.74)}L${n(p(1.84, fl + vu))} ${n(-h * 0.92)}L${n(p(1.74, fl * 1.5 + vu))} ${n(-h * 0.6)}Z`, C.nar, L) + f(`M${n(p(1.08, 0))} ${n(-h * 0.72)}L${n(p(1.78, -fl + vu))} ${n(-h * 0.5)}L${n(p(1.48, -fl * 1.6 + vu))} ${n(-h * 0.32)}Z`, C.nar, L) + (z > 10 ? el(p(1.02, 0), -h * 0.72, 13, 15, C.nar, L) : '')};
  };
  const nu = nudo();
  const cachetes = [-1, 1].map((k) => { const q = rostro(k * w * 0.66, 0.2); return q.z > 0.25 ? el(q.x, -h * 0.3, 12 * q.z, 7, '#ff6a6a') : ''; }).join('');
  const cara = pieza('c', forma, tez, L, hayBoca ? cachetes : '', `M${n(W * 0.4)} ${-h - 10}H${n(W * 2)}V20H${n(-W * 0.2)}Q${n(W * 0.7)} ${n(-h * 0.1)} ${n(W * 0.4)} ${-h - 10}Z`);
  const cuello = `<rect x="${n(-24 - 8 * sg)}" y="-18" width="48" height="42" fill="${tez}" stroke="${INK}" stroke-width="${L}"/>`;
  const cab = g(`translate(${n(s * 7 + oh + 10 * sg)} ${n(T - 10 + 5 * d)}) rotate(${n(s * 5)})`,
    (cg < 0.3 ? '' : cuello) + (nu.z < 10 ? nu.svg : '') + mata(mechones.filter((q) => q.z < 6)) + oreja.filter((q) => q.z < 20).map((q) => q.svg).join('') + cara
    + (hayBoca ? candado : '') + ojos + boca + nariz + mata(mechones.filter((q) => q.z >= 6)) + oreja.filter((q) => q.z >= 20).map((q) => q.svg).join('') + panuelo + cejas + (nu.z >= 10 ? nu.svg : ''));

  const [pies, brazos] = [[-1, 1].map(pie), [-1, 1].map(brazo)].map((p) => p.sort((p1, p2) => p1.z - p2.z));
  return pies.map((q) => q.svg).join('') + brazos.filter((q) => q.z < -18).map((q) => q.svg).join('') + copas.filter((q) => q.z < -25).map((q) => q.svg).join('')
    + (cg < 0.3 ? g(`translate(${n(s * 7 + oh + 10 * sg)} ${n(T - 10)})`, cuello) : '') + tronco + cinta + copas.filter((q) => q.z >= -25 && q.z < 40).map((q) => q.svg).join('') + brazos.filter((q) => q.z >= -18 && Math.abs(sg) > 0.5 && !q.alto).map((q) => q.svg).join('') + copas.filter((q) => q.z >= 40).map((q) => q.svg).join('') + cab
    + (pose.bulto ? g(`translate(0 ${n(y)})`, pose.bulto) : '') + brazos.filter((q) => q.z >= -18 && (Math.abs(sg) <= 0.5 || q.alto)).map((q) => q.svg).join('');
}

/* ------------------------------------------------ hoja para revisar */
export const VISTAS: Array<[string, number]> = [['FRENTE', 0], ['3/4', 45], ['LADO', 90], ['3/4 DE ESPALDAS', 135], ['ESPALDAS', 180]];
type Actor = (u: string, b: number, gira: number, pose?: PoseGiro) => string;
/** 2400 × 1560 */
export function hojaGiros(nombre: string, dibuja: Actor): string {
  const texto = (x: number, y: number, t: string, q: number, col: string, a = 'middle') => `<text x="${x}" y="${y}" font-family="Unbounded" font-weight="800" font-size="${q}" fill="${col}" text-anchor="${a}">${t}</text>`;
  const pon = (x: number, y: number, k: number, svg: string) => el(x, y + 4, 150 * k, 20 * k, '#0d0826') + g(`translate(${x} ${y}) scale(${k})`, svg);
  const quieto: PoseGiro = {baile: 0, cerrado: false};
  return `<rect width="2400" height="1560" fill="#2a1a6b"/><rect y="860" width="2400" height="700" fill="#1e124f"/>` + texto(60, 90, nombre, 56, '#fff', 'start')
    + VISTAS.map(([t, a], i) => pon(250 + i * 475, 790, 0.98, dibuja(`h${i}`, 0.5, a, quieto)) + texto(250 + i * 475, 842, t, 26, C.lima)).join('')
    + texto(60, 925, 'CAMINANDO', 30, '#fff', 'start')
    + [[90, 0], [90, 0.5], [90, 1], [45, 0.25], [135, 0.25], [-90, 0], [-45, 0.75]].map(([a, b], i) => pon(190 + i * 337, 1470, 0.8, dibuja(`c${i}`, b, a, {anda: 62}))).join('')
    + ['LADO', 'LADO', 'LADO', '3/4', '3/4 DE ESPALDAS', 'AL OTRO LADO', '3/4 AL OTRO LADO'].map((t, i) => texto(190 + i * 337, 1520, t, 18, C.lima)).join('');
}
