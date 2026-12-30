/**
 * Elenco México: los diez personajes de las hojas del usuario (public/assets/elenco-mx/hojas.jpg) y el Chípil.
 * Usan el cuerpo que gira de girosElenco.ts, así que heredan vistas, caminata, poses, gestos y rebote (actores.ts).
 * Rasgos fijos de las hojas: ojos grandes y redondos que casi se tocan, sonrisa con dientes, manos y pies grandes, línea gruesa.
 * Hojas: node scripts/vista.mjs --mx (los once juntos) o --giros itzel (uno, desde todos los lados).
 */
import {TINTA, ci, cl, el, f, g, n, raya, une, type P2, type Raya} from './elenco';
import {asin, curva, pol} from './giros';
import {BOLA, bocaDe, casco, cuerpo, escote, flor, narizDe, ojosDe, pegada, type Cara, type Ficha, type PoseElenco, type Pz, type Tela} from './girosElenco';

const INK = TINTA;
const RAD = Math.PI / 180;
const L = 8;
export const M = {piel: '#e9a873', pelo: '#33203c', pelo2: '#5d3f6b', cafe: '#4a2b2e', cafe2: '#74484a', crema: '#fbf0d6', blanco: '#fffaf0', rosa: '#ef3f7c', rojo: '#e2382f', turq: '#25c3ae', oro: '#f7d32e', mora: '#6a35d8', mora2: '#8d62ee', azul: '#4d7df2', palma: '#f3cf82', palma2: '#cf9d47', bota: '#a8573a', verde: '#2f9e6e', gris: '#7d7365', cuero: '#c98a3c'};

export type Mx = 'ixtli' | 'kin' | 'itzel' | 'itzel-xvi' | 'josefa' | 'emiliano' | 'carmen' | 'nacho' | 'alondra' | 'balam' | 'sofia' | 'chipil' | 'chipil-xvi';
export const NOMBRES_MX: Array<[Mx, string, string]> = [
  ['ixtli', 'IXTLI', 'Prehistoria'], ['kin', 'K’IN', 'Maya clásico'], ['itzel', 'ITZEL', 'Nahua, hoy'], ['josefa', 'JOSEFA', 'Independencia'], ['emiliano', 'EMILIANO', 'Revolución'],
  ['carmen', 'CARMEN', 'Norte'], ['nacho', 'NACHO', 'Occidente'], ['alondra', 'ALONDRA', 'Golfo'], ['balam', 'BALAM', 'Maya, hoy'], ['sofia', 'SOFÍA', 'Actualidad'],
  ['itzel-xvi', 'ITZEL', 'Siglo XVI'], ['chipil', 'CHÍPIL', 'Hoy'], ['chipil-xvi', 'CHÍPIL', 'Siglo XVI'],
];

/* ------------------------------------------------ cara */
/** bigote pegado a la cara; `punta` > 0 sube las puntas */
const bigote = (c: Cara, a: number, punta: number, grueso: number) => {
  if (c.ro(0).z < -0.2) return '';
  const y = -c.h * 0.29;
  const lado2 = (k: number): P2[] => [...curva([0, y - grueso * 0.7], [k * a * 0.45, y - grueso * 1.5], [k * a, y - punta], 8), ...curva([k * a, y - punta], [k * a * 0.6, y + grueso * 1.5], [0, y + grueso * 0.35], 8).slice(1)];
  return f(c.lab([...lado2(1), ...lado2(-1).reverse()]), '#2a1a22', 5);
};
const cara = (o: {bigote?: [number, number, number]; pestanas?: boolean; barba?: boolean; ojo?: number} = {}) => (c: Cara) => {
  const [E, r] = [-c.h * 0.54, o.ojo ?? 33];
  const pes = o.pestanas && !((c.pose.nat?.cara.lid ?? 0) > 0.8) ? [-1, 1].map((k) => { const q = c.ro(k * (r + 26)); const s = Math.abs(c.sg) > 0.7 ? c.dir * k : 1; return q.z < 0.2 ? '' : raya(`M${n(q.x)} ${n(E - 17)}l${n(k * 11 * s)} -9M${n(q.x + 4 * k)} ${n(E - 5)}l${n(k * 13 * s)} -4`, 5); }).join('') : '';
  const barba = o.barba && c.ro(0).z > 0 ? f(c.lab([[-9, -c.h * 0.06], [0, -c.h * 0.08], [9, -c.h * 0.06], [0, 6]]), '#2a1a22') : '';
  return ojosDe(c, r - 1, E, r, 15, 0, '#3a2430') + pes + narizDe(c, -c.h * 0.36) + bocaDe(c, -c.h * 0.2, c.w * 0.5, 18 + 5 * c.d) + (o.bigote ? bigote(c, ...o.bigote) : '') + barba;
};

/* ------------------------------------------------ pelo, sombreros y tocados (barbilla en y = 0) */
const brillo = (c: Cara, col: string, y = 0.98) => { const q = c.piel(-34, c.w, c.B); return q.z < 0.1 ? '' : raya(`M${n(q.x - 16)} ${n(-c.h * (y - 0.08))}Q${n(q.x - 4)} ${n(-c.h * (y + 0.03))} ${n(q.x + 20)} ${n(-c.h * (y + 0.04))}`, 7, col); };
/** pelo con raya en medio, recogido hacia atrás */
const restirado = (c: Cara, col: string, col2: string, o: {frente?: number; lados?: number; nuca?: number} = {}) => casco(c, 'p', col, {alto: 1.09, ancho: 1.05, frente: o.frente ?? -0.8, lados: o.lados ?? -0.46, nuca: o.nuca ?? -0.16, dentro: brillo(c, col2) + (() => { const q = c.piel(0, c.w * 0.5, c.B * 0.5); return q.z < 0.1 ? '' : raya(`M${n(q.x * 0.2)} ${n(-c.h * 1.1)}Q${n(q.x * 1.3)} ${n(-c.h * 1.0)} ${n(q.x * 1.7)} ${n(-c.h * 0.78)}`, 5, col2); })()});
/** algo pegado a la cabeza en un ángulo: se dibuja atrás o adelante según el giro */
const enCabeza = (c: Cara, lat: number, fwd: number, y: number, svg: string, aplana = 0.45) => { const [x, z] = c.pon(lat, fwd); return {z, svg: g(`translate(${n(x)} ${n(y)}) scale(${n((aplana + (1 - aplana) * Math.abs(c.cg)) * 100) / 100} 1)`, svg)}; };
const junta = (...p: Pz[]) => ({atras: p.filter((o) => o.z < 0).map((o) => o.svg).join(''), encima: p.filter((o) => o.z >= 0).map((o) => o.svg).join('')});
/** trenza que cuelga de la nuca y cae al frente del hombro; llega tarde cuando se mueve */
const trenza = (c: Cara, k: number, col: string, col2: string, liga: string, largo = 5, fwd = 26): Pz => {
  const [bx, z] = c.pon(k * (c.w + 2), fwd);
  const ab = k * Math.sign(c.cg || 1) * (1 - Math.abs(c.sg));
  const vu = c.pose.nat ? -(c.pose.nat.vivo.cabeza[0] ?? 0) * 0.35 : -c.s * 4;
  const y0 = -c.h * 0.4;
  const p = (i: number): P2 => [bx + ab * (i * 3 - i * i * 0.9) + vu * i, y0 + i * 31];
  const nudos = Array.from({length: largo}, (_, i): Raya => [...p(i), p(i)[0], p(i)[1] + 7, 38 - i * 1.5]);
  const [px, py] = p(largo);
  return {z, svg: f(`M${n(px - 12)} ${n(py - 8)}Q${n(px - 20)} ${n(py + 26)} ${n(px)} ${n(py + 38)}Q${n(px + 20)} ${n(py + 26)} ${n(px + 12)} ${n(py - 8)}Z`, col, L) + une(nudos, col, L * 0.9) + nudos.map(([x, y], i) => raya(`M${n(x - 11)} ${n(y - 2 + (i % 2) * 6)}Q${n(x)} ${n(y + 12)} ${n(x + 12)} ${n(y + 4 - (i % 2) * 6)}`, 4, col2)).join('') + `<rect x="${n(px - 15)}" y="${n(py - 14)}" width="30" height="13" rx="5" fill="${liga}" stroke="${INK}" stroke-width="5"/>`};
};
const petalos = (r: number, col: string, cen: string, num = 5, ln = 5) => Array.from({length: num}, (_, i) => `<ellipse cx="0" cy="${n(-r * 0.62)}" rx="${n(r * (num > 5 ? 0.3 : 0.44))}" ry="${n(r * 0.56)}" transform="rotate(${n((i * 360) / num)})" fill="${col}" stroke="${INK}" stroke-width="${ln}"/>`).join('') + ci(0, 0, r * 0.26, cen, ln * 0.8);
const hojita = (x: number, y: number, r: number, a: number, col = M.verde) => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${r}" ry="${n(r * 0.44)}" transform="rotate(${a} ${n(x)} ${n(y)})" fill="${col}"/>`;
/** argolla gruesa; `disco` = orejera */
const argolla = (c: Cara, r: number, col = M.oro, disco = false): Pz[] => [-1, 1].map((k) => { const [x, z] = c.pon(k * (c.w + 7), -4); const q = 0.5 + 0.5 * Math.abs(c.sg); const y = -c.h * 0.42 + r + (disco ? 2 : 20); return {z: z >= 4 ? 5 : -5, svg: disco ? el(x, y, r * (q + 0.1), r, col, L * 0.8) + el(x, y, r * 0.42 * q, r * 0.42, 'none', 5) + ci(x, y, 3, INK) : `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(r * q)}" ry="${r}" fill="none" stroke="${INK}" stroke-width="17"/><ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(r * q)}" ry="${r}" fill="none" stroke="${col}" stroke-width="8"/>`}; });
/** sombrero echado para atrás: de frente deja ver la cara, de espaldas tapa la nuca */
const sombrero = (c: Cara, o: {A: number; col: string; copa: number; anchoCopa?: number; curva?: number; ry?: number; banda?: string; ala?: (y0: number, r: number) => string; dentroCopa?: string; hundida?: boolean}) => {
  const {w, h, sg, cg} = c;
  const A = w * o.A;
  const y0 = -h * 0.78;
  const r = w * (o.ry ?? 0.62);
  const k = cl((cg + 0.35) / 0.7);
  const arco = -h * (0.86 * k + 0.42 * (1 - k));
  const pu = o.curva ?? 0;
  const lado2 = (s: number) => `Q${n(s * A * 1.06)} ${n(y0 + r * 0.42 - pu)} ${n(s * A * 0.74)} ${n(y0 + r * 0.46)}Q${n(s * w * 1.12)} ${n(y0 + r * 0.52)} ${n(s * w * 0.95)} ${n(y0 + r * (0.2 + 0.34 * (1 - k)))}`;
  const ala = `M${n(-A)} ${n(y0 - pu)}C${n(-A * 0.86)} ${n(y0 - r * 1.05 - pu * 0.2)} ${n(A * 0.86)} ${n(y0 - r * 1.05 - pu * 0.2)} ${n(A)} ${n(y0 - pu)}${lado2(1)}Q${n(w * 0.56)} ${n(arco)} 0 ${n(arco)}Q${n(-w * 0.56)} ${n(arco)} ${n(-w * 0.95)} ${n(y0 + r * (0.2 + 0.34 * (1 - k)))}Q${n(-w * 1.12)} ${n(y0 + r * 0.52)} ${n(-A * 0.74)} ${n(y0 + r * 0.46)}Q${n(-A * 1.06)} ${n(y0 + r * 0.42 - pu)} ${n(-A)} ${n(y0 - pu)}Z`;
  const cw = w * (o.anchoCopa ?? 0.66);
  const by = y0 - r * 0.42;
  const top = by - o.copa;
  const copa = c.pieza('sc', `M${n(-cw)} ${n(by + 20)}C${n(-cw * 0.98)} ${n(top + 10)} ${n(-cw * 0.62)} ${n(top)} ${n(-cw * 0.34)} ${n(top)}Q0 ${n(top + (o.hundida ? 26 : -8))} ${n(cw * 0.34)} ${n(top)}C${n(cw * 0.62)} ${n(top)} ${n(cw * 0.98)} ${n(top + 10)} ${n(cw)} ${n(by + 20)}Z`, o.col, L, (o.banda ? `<rect x="-300" y="${n(by - 24)}" width="600" height="60" fill="${o.banda}"/>${raya(`M-300 ${n(by - 24)}H300`, 5)}` : '') + (o.dentroCopa ?? ''), `M${n(cw * 0.3)} ${n(top - 20)}H300V${n(by + 30)}H${n(cw * 0.1)}Q${n(cw * 0.7)} ${n(by - 30)} ${n(cw * 0.3)} ${n(top - 20)}Z`);
  return g(`translate(${n(-sg * 14)} ${n(-h * 0.02)}) rotate(${n(-13 * sg - 5 * Math.abs(cg) * k)} 0 ${n(-h * 0.8)})`, copa + c.pieza('sa', ala, o.col, L, o.ala?.(y0, r) ?? '', `M${n(A * 0.3)} ${n(y0 - r * 1.4)}H${n(A * 1.2)}V${n(y0 + r)}H${n(A * 0.3)}Q${n(A * 0.94)} ${n(y0)} ${n(A * 0.3)} ${n(y0 - r * 1.4)}Z`));
};
const patillas = (c: Cara, col: string) => casco(c, 'p', col, {alto: 1.0, ancho: 1.05, frente: -0.84, lados: -0.42, nuca: -0.14});
const pajas = (y0: number, r: number) => [0.1, 0.36, 0.62].map((q) => raya(`M-300 ${n(y0 + r * 0.1)}C-240 ${n(y0 - r * (0.98 - q))} 240 ${n(y0 - r * (0.98 - q))} 300 ${n(y0 + r * 0.1)}`, 4, M.palma2, 'stroke-dasharray="22 13" opacity=".8"')).join('');

/* ------------------------------------------------ telas */
const vuelta = (y: number, paso = 7.5): P2[] => Array.from({length: Math.round(360 / paso) + 1}, (_, i): P2 => [-180 + i * paso, y]);
const cinta = (t: Tela, k: number, w: number, col: string, ln = 4) => t.linea(vuelta(t.Y(k)), w + ln * 2, INK) + t.linea(vuelta(t.Y(k)), w, col);
const vertical = (t: Tela, fi: number, k0: number, k1: number, w: number, col: string, extra = '', f1 = fi) => t.linea(Array.from({length: 12}, (_, i): P2 => [fi + ((f1 - fi) * i) / 11, t.Y(k0 + ((k1 - k0) * i) / 11)]), w, col, extra);
const flores = (t: Tela, ks: Array<[number, number, string, number]>) => ks.map(([fi, k, col, q]) => pegada(t, fi, t.Y(k), g(`scale(${q})`, hojita(-24, 12, 12, 30) + hojita(24, 12, 12, -30)))).join('') + ks.map(([fi, k, col, q]) => flor(t, fi, t.Y(k), col, q * 1.25)).join('');
const TODO = [-150, -100, -50, 0, 50, 100, 150];
const cuello = (t: Tela, a: number, cae: number, col: string, w = 13) => escote(t, a, cae, w + 9) + escote(t, a, cae, w, col);
/** pieza que cuelga: x en el cuerpo girado, con vuelo */
const cuelga = (t: Tela, fi: number, k: number, ancho: number, largo: number, col: string, id: string, dentro = ''): Pz => { const e = t.en(fi, t.Y(k)); const a = ancho * (0.4 + 0.6 * Math.abs(e.z)); const vu = -t.s * 5; return {z: e.z > -0.1 ? 1 : -1, svg: g(`translate(${n(e.x)} ${n(t.Y(k))})`, t.pieza(id, `M${n(-a)} -6Q0 6 ${n(a)} -6L${n(a * 1.12 + vu)} ${n(largo)}L${n(a * 0.6 + vu)} ${n(largo - 9)}L${n(vu + a * 0.1)} ${n(largo + 3)}L${n(-a * 0.5 + vu)} ${n(largo - 9)}L${n(-a * 1.05 + vu)} ${n(largo)}Z`, col, L * 0.8, dentro))}; };

type Base = Pick<Ficha, 'piel' | 'cabeza' | 'perfil' | 'nariz' | 'sube' | 'brazo' | 'fondo' | 'manoTam' | 'manos' | 'sinPulsera'>;
const base: Base = {piel: M.piel, cabeza: [98, 192], perfil: BOLA, nariz: 0.5, sube: 4, brazo: 32, fondo: 0.8, manoTam: 1.28, sinPulsera: true, manos: (k, v) => [k * (128 + 18 * v), 44, -205 - 105 * v]};

const FICHAS: Record<Mx, Ficha> = {
  ixtli: {
    ...base, pierna: [116, 46, 36, M.piel], zapato: M.piel, suela: M.cuero, huarache: M.oro, tronco: [196, 88, 96, 92], panza: 8, ropa: '#d9822f', manga: [0.12, 46, M.palma],
    dentro: (t) => Array.from({length: 18}, (_, i) => t.punto(-170 + i * 20, t.Y(0.72 + (i % 3) * 0.1), 11, '#8d4a1c')).join('')
      + (() => { const p = Array.from({length: 49}, (_, i): P2 => { const fi = -180 + i * 7.5; const y = t.Y(0.4 + 0.2 * Math.cos(fi * RAD * 2) * (Math.cos(fi * RAD) > 0 ? 1 : 0.4)) + (i % 2 ? 11 : -5); return [fi, y]; }); const q = p.map(([fi, y]) => ({...t.en(fi, y), y})).filter((o) => o.z > -0.02).sort((a, b) => a.x - b.x); const d = `M-300 ${n(t.T - 60)}L-300 ${n(q[0].y)}${q.map((o) => `L${n(o.x)} ${n(o.y)}`).join('')}L300 ${n(q[q.length - 1].y)}L300 ${n(t.T - 60)}Z`; return f(d, M.palma, 6); })()
      + ([[-32, 0.3], [18, 0.24], [44, 0.36], [150, 0.3], [-150, 0.22], [-88, 0.2], [95, 0.24]] as P2[]).map(([fi, k]) => t.punto(fi, t.Y(k), 9, '#e3a552')).join(''),
    cuelloAlto: (t) => g(`translate(0 ${n(t.T + 2)})`, Array.from({length: 24}, (_, i) => -180 + i * 15).map((fi) => { const a = (fi + t.gira) * RAD; const z = Math.cos(a); const fr = Math.cos(fi * RAD); return z < 0.12 ? '' : ci(66 * Math.sin(a) + t.sg * 6, 4 + 22 * z * (0.4 + 0.6 * Math.max(0, fr)), 11 + (Math.abs(fi) < 8 ? 6 : 0), M.blanco, 5); }).join('')),
    cara: cara(), pelo: (c) => {
      const x = -c.s * 5;
      const pl = (a: number, l: number, col: string) => g(`translate(${n(c.pon(0, -14)[0] + x)} ${n(-c.h - 14)}) rotate(${n(a - c.sg * 24)})`, f(`M-9 0Q-34 ${n(-l * 0.5)} -4 ${-l}Q30 ${n(-l * 0.5)} 9 0Z`, col, L * 0.8) + raya(`M0 -6L-2 ${n(-l * 0.72)}`, 4));
      const cola = pl(-46, 92, M.cafe) + pl(16, 74, M.cafe) + pl(-16, 104, '#b0602c');
      const liga = `<ellipse cx="${n(c.pon(0, -14)[0] + x * 0.6)}" cy="${n(-c.h - 10)}" rx="34" ry="15" fill="${M.oro}" stroke="${INK}" stroke-width="${L * 0.8}"/>`;
      return {atras: cola, encima: casco(c, 'p', M.cafe, {alto: 1.1, ancho: 1.05, frente: -0.8, lados: -0.36, nuca: -0.02, dentro: brillo(c, M.cafe2)}) + (c.cg < 0 ? cola : '') + liga};
    },
  },
  kin: {
    ...base, pierna: [112, 44, 36, M.piel], zapato: M.piel, suela: M.cuero, huarache: M.oro, tronco: [196, 84, 92, 96], panza: 8, ropa: M.crema, manga: [0.42, 48, M.crema], bota: undefined,
    dentro: (t) => cinta(t, 0.93, 13, M.turq) + pegada(t, 0, t.Y(0.55), `<rect x="-37" y="-42" width="74" height="84" rx="13" fill="${M.turq}" stroke="${INK}" stroke-width="6"/>` + [[-17, -20], [17, -20], [-17, 20], [17, 20]].map(([x, y], i) => `<rect x="${x - 11}" y="${y - 12}" width="22" height="24" rx="7" fill="none" stroke="${M.blanco}" stroke-width="5"/>` + (i % 3 ? raya(`M${x - 3} ${y}h7`, 5, M.blanco) : ci(x, y, 3.4, M.blanco))).join('') + f('M0 -9L4 0L0 9L-4 0Z', M.oro)) + pegada(t, 180, t.Y(0.55), raya('M-26 -22H26V22H-12V-4H10', 9, M.turq)),
    sobre: (t) => [{z: -t.cg - 0.12, svg: t.pieza('cap', `M${n(-(84 * Math.abs(t.cg) + 34) - t.sg * 26)} ${n(t.T + 12)}H${n(84 * Math.abs(t.cg) + 34 - t.sg * 26)}L${n(112 * Math.abs(t.cg) + 24 - t.sg * 62 - t.s * 7)} ${n(t.Z + 58)}Q${n(-t.sg * 50)} ${n(t.Z + 72)} ${n(-(112 * Math.abs(t.cg) + 24) - t.sg * 62 - t.s * 7)} ${n(t.Z + 58)}Z`, M.rojo, L, raya(`M-300 ${n(t.Z + 42)}H300`, 13, M.oro))}],
    cuelloAlto: (t) => g(`translate(${n(t.sg * 4)} ${n(t.T)})`, t.pieza('k', 'M-68 -12Q0 30 68 -12L78 12Q0 60 -78 12Z', M.turq, L * 0.8, Array.from({length: 24}, (_, i) => -180 + i * 15).map((fi) => { const x = 74 * Math.sin((fi + t.gira) * RAD); return Math.cos((fi + t.gira) * RAD) < 0.1 ? '' : raya(`M${n(x * 0.9)} -14L${n(x)} 60`, 9, fi % 30 ? M.oro : M.turq); }).join(''))),
    cara: cara(), pelo: (c) => {
      const y0 = -c.h * 0.86;
      const an = 0.32 + 0.68 * Math.abs(c.cg);
      const abanico = g(`translate(${n(-c.sg * 30)} ${n(y0)}) scale(${n(an * 100) / 100} 1)`, Array.from({length: 11}, (_, i) => -100 + i * 20).map((a, i) => g(`rotate(${n(a - c.s * 2)})`, f('M-13 -78Q-31 -150 0 -178Q31 -150 13 -78Z', i % 10 ? M.turq : M.rosa, L * 0.8) + raya('M0 -86V-142', 4, i % 10 ? '#128f80' : '#a81f52'))).join('') + f(`M-104 14A104 104 0 0 1 104 14L66 6A66 66 0 0 0 -66 6Z`, '#f08a3c', L * 0.8) + Array.from({length: 9}, (_, i) => { const a = (-80 + i * 20) * RAD; return raya(`M${n(66 * Math.sin(a))} ${n(6 - 66 * Math.cos(a))}L${n(104 * Math.sin(a))} ${n(14 - 104 * Math.cos(a))}`, 5); }).join(''));
      const banda = c.pieza('di', `M${n(-c.W * 1.09)} ${n(-c.h * 0.62)}Q${n(-c.W * 1.05)} ${n(-c.h * 1.02)} ${n(-c.W * 0.3)} ${n(-c.h * 1.06)}H${n(c.W * 0.3)}Q${n(c.W * 1.05)} ${n(-c.h * 1.02)} ${n(c.W * 1.09)} ${n(-c.h * 0.62)}Q${n(c.W * 0.84)} ${n(-c.h * 0.8)} ${n(c.sg * 16)} ${n(-c.h * 0.84)}Q${n(-c.W * 0.84)} ${n(-c.h * 0.8)} ${n(-c.W * 1.09)} ${n(-c.h * 0.62)}Z`, M.oro, L, brillo(c, '#fff3a6', 0.94));
      const o = junta(...argolla(c, 27, M.oro, true));
      const pelo = casco(c, 'p', M.pelo, {alto: 1.0, ancho: 1.04, frente: -0.8, lados: -0.42, nuca: -0.02});
      return c.cg > -0.1 ? {atras: abanico + o.atras, encima: pelo + banda + o.encima} : {atras: o.atras, encima: pelo + banda + abanico + o.encima};
    },
  },
  itzel: {
    ...base, pierna: [92, 42, 34, M.piel], zapato: M.piel, suela: M.cuero, huarache: '#d9a05a', tronco: [218, 74, 72, 112], panza: 8, ropa: M.blanco, manga: [0.42, 46, M.blanco], cabeza: [98, 190],
    dentro: (t) => cinta(t, 0.42, 13, M.rosa) + cinta(t, 0.9, 9, M.turq, 3) + t.linea(vuelta(t.Y(0.82)), 5, M.rosa) + t.linea(vuelta(t.Y(0.975)), 7, M.rosa) + flores(t, [[0, 0.22, M.rosa, 1.15], [0, 0.64, M.rosa, 1.5], [180, 0.22, M.rosa, 1.15], [180, 0.64, M.rosa, 1.5], ...([-128, -52, 52, 128].map((a) => [a, 0.66, M.rosa, 0.95]) as Array<[number, number, string, number]>)]) + [-26, 26, -90, 90, 154, 206].map((a) => vertical(t, a, 0.46, 0.8, 4, '#f3a9c4')).join('') + cuello(t, 40, 26, M.oro, 10),
    cara: cara({pestanas: true}), pelo: (c) => {
      const pan = casco(c, 'pan', M.blanco, {alto: 1.17, ancho: 1.13, minimo: 0.3, frente: -0.93, lados: -0.52, nuca: -0.1, dentro: ([[-64, -0.86, 1], [-24, -1.1, 0.9], [28, -1.1, 0.9], [64, -0.88, 1], [104, -0.56, 1.1], [-104, -0.56, 1.1], [120, -0.98, 1], [-120, -0.98, 1], [152, -0.42, 1.2], [-152, -0.42, 1.2], [180, -0.82, 1.3]] as number[][]).map(([fi, y, q]) => { const o = c.piel(fi, c.w * 1.05, c.B * 1.05); return o.z < 0.08 ? '' : g(`translate(${n(o.x)} ${n(y * c.h)}) scale(${n(q * (0.35 + 0.65 * o.z) * 100) / 100} ${q})`, hojita(-20, 10, 9, 40, M.turq) + hojita(20, 8, 9, -40, M.turq) + petalos(17, M.rosa, M.oro, 5, 0)); }).join('')});
      const ribete = casco(c, 'pr', M.rosa, {alto: 1.1, ancho: 1.1, minimo: 0.3, frente: -0.87, lados: -0.47, nuca: -0.07});
      const o = junta(...argolla(c, 23, M.oro, true), trenza(c, -1, M.pelo, M.pelo2, M.rosa, 5), trenza(c, 1, M.pelo, M.pelo2, M.rosa, 5));
      return {atras: o.atras, encima: restirado(c, M.pelo, M.pelo2, {frente: -0.78, lados: -0.42, nuca: -0.06}) + ribete + pan + o.encima};
    },
  },
  'itzel-xvi': {
    ...base, pierna: [60, 40, 34, M.piel], zapato: M.piel, suela: M.piel, huarache: M.piel, tronco: [250, 80, 78, 104], panza: 8, ropa: M.blanco, manga: [0.5, 54, M.blanco],
    dentro: (t) => t.banda(0.6, 1.4, '#2f6d8f') + t.linea(vuelta(t.Y(0.6)), 6, INK) + cinta(t, 0.55, 9, M.rojo, 3) + [0.7, 0.92].map((k) => t.linea(vuelta(t.Y(k)), 8, M.crema)).join('') + Array.from({length: 18}, (_, i) => pegada(t, -180 + i * 20, t.Y(0.81), f('M0 -12L10 0L0 12L-10 0Z', M.crema))).join('') + pegada(t, 0, t.T + 62, `<rect x="-24" y="-26" width="48" height="42" fill="${M.rojo}" stroke="${INK}" stroke-width="5"/>${raya('M-14 -14H14M-14 -4H14M-14 6H14', 4, M.oro)}`) + cuello(t, 36, 14, M.rojo, 8),
    cara: cara({pestanas: true}), pelo: (c) => {
      // peinado de mujer casada (cornezuelos): dos rollos cortos sobre la frente, atados con cordón
      const cu = [-1, 1].map((k) => { const d = k * Math.sign(c.cg || 1); return enCabeza(c, k * 58, 30, -c.h * 0.95, une([[-d * 26, 4, d * 10, -12, 46], [d * 10, -12, d * 24, -22, 40]], M.pelo, L) + raya(`M${-d * 14} -14Q${d * 4} -26 ${d * 22} -30`, 5, M.pelo2) + raya(`M${-d * 12} 20Q${-d * 2} 0 ${-d * 14} -21`, 15) + raya(`M${-d * 12} 20Q${-d * 2} 0 ${-d * 14} -21`, 7, M.rojo), 0.75); });
      const o = junta(...cu, ...argolla(c, 17, M.turq, true));
      return {atras: o.atras, encima: restirado(c, M.pelo, M.pelo2, {frente: -0.8, lados: -0.34, nuca: 0.06}) + o.encima};
    },
  },
  josefa: {
    ...base, pierna: [60, 38, 34, M.crema], zapato: M.cafe, suela: M.cafe, tronco: [262, 84, 70, 134], panza: 6, ropa: M.crema, manga: [0.62, 58, M.mora], brazo: 32,
    dentro: (t) => t.linea(vuelta(t.Y(0.88)), 7, M.mora) + [-60, 60, 120, -120, 180].map((a) => vertical(t, a, 0.55, 0.95, 4, '#cdbd94')).join('')
      + (() => { const p = Array.from({length: 49}, (_, i): P2 => { const fi = -180 + i * 7.5; return [fi, t.Y(0.42 - 0.07 * Math.cos((fi - 30) * RAD))]; }); const q = p.map(([fi, y]) => ({...t.en(fi, y), y})).filter((o) => o.z > -0.02).sort((a, b) => a.x - b.x); return f(`M-300 ${n(t.T - 60)}V${n(q[0].y)}${q.map((o) => `L${n(o.x)} ${n(o.y)}`).join('')}L300 ${n(q[q.length - 1].y)}V${n(t.T - 60)}Z`, M.mora, 6); })()
      + [0.08, 0.17, 0.27].map((k, i) => t.linea(Array.from({length: 25}, (_, j): P2 => [-90 + j * 7.5, t.Y(k + 0.001 * (j - 12) ** 2 * (i ? -0.5 : 0.4) + j * 0.004)]), 5, i % 2 ? '#4a1fa8' : M.mora2)).join('') + (t.cg > 0 ? f(t.parche([[-26, t.T - 20], [0, t.T - 20], [26, t.T - 20], [4, t.T + 46]]), M.crema, 5) : ''),
    sobre: (t) => [cuelga(t, -24, 0.4, 22, 104, M.mora, 'rb', raya('M-10 0V130M6 0V130', 4, '#4a1fa8'))],
    cara: cara({pestanas: true}), pelo: (c) => {
      const chongo = enCabeza(c, 0, -52, -c.h * 1.12, ci(0, 0, 38, M.pelo, L) + raya('M-16 -8q16 -16 32 0', 5, M.pelo2), 0.9);
      const mono = enCabeza(c, -46, -8, -c.h * 1.1, g('rotate(-22)', f('M0 0Q-54 -46 -58 -4Q-54 32 0 6ZM0 0Q50 -52 60 -10Q52 30 0 6Z', M.rosa, L * 0.8) + f('M-4 4L-34 50L-8 44L2 8Z', M.rosa, L * 0.7) + ci(0, 0, 13, '#ff7aa8', 5)), 0.6);
      const o = junta(...argolla(c, 19));
      return {atras: (c.cg >= 0 ? chongo.svg + mono.svg : '') + o.atras, encima: restirado(c, M.pelo, M.pelo2) + (c.cg < 0 ? chongo.svg + mono.svg : '') + o.encima};
    },
  },
  emiliano: {
    ...base, pierna: [148, 42, 48, '#9a8468'], zapato: '#6b3a2c', suela: M.cafe, bota: '#6b3a2c', tronco: [172, 86, 84, 78], panza: 8, ropa: M.gris, manga: [0.84, 48, M.gris],
    dentro: (t) => (t.cg > -0.2 ? f(t.parche([[-20, t.T - 20], [20, t.T - 20], [26, t.Z + 20], [0, t.Z + 20], [-26, t.Z + 20]]), M.crema, 5) : '') + t.linea(vuelta(t.Y(0.95)), 10, '#e09a35')
      + [[-1, 0], [1, 180]].map(([k, m]) => { const p = Array.from({length: 20}, (_, i): P2 => [m + k * (62 - (i / 19) * 124), t.Y(0.08 + 0.74 * (i / 19))]); return t.linea(p, 34, INK) + t.linea(p, 24, '#8a5a2a') + p.filter((_, i) => i % 2).map(([fi, y]) => pegada(t, fi, y, g(`rotate(${k * 40})`, `<rect x="-5" y="-12" width="10" height="24" rx="4" fill="${M.oro}" stroke="${INK}" stroke-width="3.5"/>`))).join(''); }).join(''),
    cuelloAlto: (t) => g(`translate(${n(t.sg * 6)} ${n(t.T - 4)})`, t.pieza('k', 'M-54 -10Q0 24 54 -10L62 10Q0 48 -62 10Z', M.rojo, L * 0.8) + (t.cg > -0.1 ? g(`translate(${n(t.sg * 52)} 24) scale(${n(0.5 + 0.5 * t.cg)} 1)`, f('M0 0L-36 -10L-24 28ZM0 0L36 -8L26 30Z', M.rojo, L * 0.7) + ci(0, 2, 11, '#ff6a58', 5)) : '')),
    cara: cara({bigote: [58, 5, 13], barba: true, ojo: 31}), pelo: (c) => ({atras: '', encima: patillas(c, '#2a1a22') + sombrero(c, {A: 1.95, col: M.palma, copa: 78, ala: pajas})}),
  },
  carmen: {
    ...base, pierna: [146, 40, 44, M.azul], zapato: M.bota, suela: '#6b3222', bota: M.bota, tronco: [168, 82, 74, 80], panza: 6, ropa: M.mora, manga: [0.84, 44, M.mora],
    dentro: (t) => t.banda(0.86, 1.4, M.azul) + cinta(t, 0.86, 18, '#a5652f') + pegada(t, 0, t.Y(0.86), el(0, 0, 25, 18, M.oro, 6) + el(0, 0, 12, 8, '#fff3a6', 4)) + vertical(t, 0, 0, 0.78, 13, M.mora2) + [0.3, 0.46, 0.62].map((k) => t.punto(0, t.Y(k), 5, M.blanco, 3)).join('') + [-1, 1].map((k) => f(t.parche([[k * 10, t.T - 16], [k * 44, t.T - 8], [k * 30, t.T + 32]]), M.mora2, 5) + (t.cg > 0 ? pegada(t, k * 36, t.Y(0.34), raya('M-13 0h26v20q-13 12 -26 0z', 5, INK) + ci(0, 6, 4, M.oro)) : '')).join('') + t.linea(Array.from({length: 25}, (_, i): P2 => [90 + i * 7.5, t.Y(0.24 + 0.12 * Math.sin((i / 24) * Math.PI))]), 6, M.mora2),
    cara: cara({pestanas: true}), pelo: (c) => { const o = junta(trenza(c, -1, M.cafe, M.cafe2, M.oro, 5, -2), ...argolla(c, 14)); return {atras: o.atras, encima: patillas(c, M.cafe) + o.encima + sombrero(c, {A: 1.62, col: '#f3dfbd', copa: 74, curva: 46, ry: 0.56, hundida: true, banda: '#a5652f'})}; },
  },
  nacho: {
    ...base, pierna: [146, 42, 46, '#231c3d'], zapato: '#7a4630', suela: M.cafe, tronco: [170, 84, 82, 78], panza: 8, ropa: '#231c3d', manga: [0.84, 48, '#231c3d'],
    dentro: (t) => (t.cg > -0.2 ? f(t.parche([[-24, t.T - 20], [24, t.T - 20], [32, t.Z + 20], [0, t.Z + 20], [-32, t.Z + 20]]), M.blanco, 5) : '') + [-1, 1].map((k) => vertical(t, k * 32, 0.02, 0.92, 7, M.oro) + [0.42, 0.62, 0.82].map((q) => pegada(t, k * 58, t.Y(q), raya(`M${-k * 12} 0q${k * 12} -14 ${k * 22} 0q${-k * 8} 12 ${-k * 14} 3`, 5, M.oro))).join('')).join('') + t.linea(vuelta(t.Y(0.96)).filter(([a]) => Math.abs(a) > 34), 6, M.oro) + pegada(t, 0, t.Y(0.93), el(0, 0, 22, 14, M.oro, 5)) + pegada(t, 180, t.Y(0.45), raya('M0 -30Q-34 -14 0 6Q34 -14 0 -30M0 6V34M-22 22Q0 8 22 22', 6, M.oro)),
    sobre: (t) => [-1, 1].map((k) => { const [x, z] = t.pon(k * 74, 0); return {z: z >= -1 ? 1 : -1, svg: Math.abs(t.cg) > 0.9 || k * t.sg < 0 ? [0, 1, 2].map((i) => ci(x * 0.62 + (Math.abs(t.cg) > 0.9 ? k * 16 : 0), t.Z + 34 + i * 25, 6, M.oro, 4)).join('') : ''}; }),
    cuelloAlto: (t) => (t.cg < -0.1 ? '' : g(`translate(${n(t.sg * 58)} ${n(t.T + 16)}) scale(${n(0.5 + 0.5 * t.cg)} 1)`, f('M0 0Q-54 -40 -58 -4Q-56 40 0 8ZM0 0Q54 -40 58 -4Q56 40 0 8Z', M.rojo, L * 0.8) + f('M-6 8L-28 52L-6 44ZM6 8L28 52L6 44Z', M.rojo, L * 0.7) + ci(0, 3, 13, '#ff6a58', 5))),
    cara: cara({bigote: [36, 0, 8], ojo: 31}), pelo: (c) => ({atras: '', encima: patillas(c, '#2a1a22') + sombrero(c, {A: 2.05, col: '#231c3d', copa: 84, ry: 0.68, banda: M.oro, ala: (y0, r) => raya(`M-300 ${n(y0 + r * 0.24)}C-240 ${n(y0 - r * 1.06)} 240 ${n(y0 - r * 1.06)} 300 ${n(y0 + r * 0.24)}`, 34, M.oro) + raya(Array.from({length: 17}, (_, i) => { const x = -1 + i / 8; return `M${n(x * c.w * 1.86 - 9)} ${n(y0 - r * 0.66 * (1 - x * x * 1.02))}q9 -13 18 0q-9 11 -9 0`; }).join(''), 5)})}),
  },
  alondra: {
    ...base, pierna: [58, 40, 34, M.piel], zapato: M.blanco, suela: M.crema, tronco: [252, 88, 56, 142], panza: 6, ropa: M.blanco, manga: [0.36, 58, M.blanco],
    dentro: (t) => cinta(t, 0.5, 26, M.rosa) + t.linea(vuelta(t.Y(0.86)), 6, INK) + Array.from({length: 24}, (_, i) => vertical(t, -180 + i * 15, 0.87, 1.1, 4, '#d8cfc2')).join('') + flores(t, [[0, 0.73, M.oro, 1.1], [-40, 0.72, M.rosa, 1.1], [40, 0.72, M.rosa, 1.1], [80, 0.73, M.turq, 1], [-80, 0.73, M.turq, 1], [120, 0.72, M.rosa, 1.1], [-120, 0.72, M.rosa, 1.1], [160, 0.73, M.oro, 1], [-160, 0.73, M.oro, 1], [-30, 0.16, M.rosa, 1], [30, 0.16, M.rosa, 1], [90, 0.16, M.turq, 0.9], [-90, 0.16, M.turq, 0.9], [150, 0.16, M.rosa, 1], [-150, 0.16, M.rosa, 1]])
      + t.linea(Array.from({length: 97}, (_, i): P2 => [-180 + i * 3.75, t.Y(0.3) + (i % 4 < 2 ? 0 : 9)]), 6, INK),
    sobre: (t) => [cuelga(t, 26, 0.5, 22, 122, M.rosa, 'fa', raya('M-6 0V140M8 0V140', 4, '#a81f52'))],
    cuelloAlto: (t) => g(`translate(${n(t.sg * 6)} ${n(t.T + 4)})`, raya(`M-44 -12Q0 ${n(26 + 14 * t.cg)} 44 -12`, 17) + raya(`M-44 -12Q0 ${n(26 + 14 * t.cg)} 44 -12`, 8, M.oro) + (t.cg > 0 ? g(`translate(${n(t.sg * 40)} ${n(24 * t.cg)})`, f('M0 -8Q-17 16 0 26Q17 16 0 -8Z', M.oro, 5)) : '')),
    cara: cara({pestanas: true}), pelo: (c) => {
      const chongo = enCabeza(c, 0, -46, -c.h * 1.12, ci(0, 0, 36, M.pelo, L) + raya('M-16 -8q16 -16 32 0', 5, M.pelo2), 0.9);
      const [fx, fz] = c.pon(-c.w * 0.86, -6);
      const fl: Pz = {z: fz > 20 || Math.abs(c.sg) < 0.2 ? 1 : fz, svg: g(`translate(${n(fx)} ${n(-c.h * 0.9)}) rotate(${n(c.s * 4 - 12)})`, petalos(58, M.rosa, M.oro, 5, 6) + raya('M0 0L-20 26', 8, M.oro) + ci(-21, 27, 6, M.oro, 4))};
      const o = junta(fl, ...argolla(c, 19));
      return {atras: (c.cg >= 0 ? chongo.svg : '') + o.atras, encima: restirado(c, M.pelo, M.pelo2) + (c.cg < 0 ? chongo.svg : '') + o.encima};
    },
  },
  balam: {
    ...base, pierna: [136, 42, 50, M.blanco], zapato: M.piel, suela: M.cuero, huarache: M.crema, tronco: [184, 88, 88, 88], panza: 12, ropa: M.blanco, manga: [0.6, 56, M.blanco],
    dentro: (t) => [-34, 34].map((a) => vertical(t, a, 0.06, 1, 26, INK) + vertical(t, a, 0.06, 1, 18, '#ffc6dc') + vertical(t, a, 0.08, 1, 6, M.rosa, 'stroke-dasharray="2 13"')).join('') + vertical(t, 0, 0.12, 1, 4, '#cfc6b6') + [0.28, 0.48, 0.68, 0.88].map((k) => t.punto(0, t.Y(k), 5, '#cfc6b6', 3)).join('') + [-1, 1].map((k) => f(t.parche([[k * 6, t.T - 16], [k * 46, t.T - 8], [k * 32, t.T + 30]]), M.blanco, 5)).join('') + [160, 200].map((a) => vertical(t, a, 0.2, 1, 4, '#cfc6b6')).join(''),
    cara: cara({bigote: [34, -3, 7], ojo: 31}), pelo: (c) => ({atras: '', encima: patillas(c, '#2a1a22') + sombrero(c, {A: 1.72, col: M.palma, copa: 70, anchoCopa: 0.72, ala: pajas, banda: '#e09a35'})}),
  },
  sofia: {
    ...base, pierna: [142, 42, 44, M.azul], zapato: M.rosa, suela: M.blanco, tronco: [172, 86, 92, 86], panza: 8, ropa: M.rosa, manga: [0.86, 50, M.rosa],
    dentro: (t) => t.banda(0.9, 1.4, M.blanco) + t.linea(vuelta(t.Y(0.9)), 5, INK) + vertical(t, 0, 0, 0.92, 12, INK) + vertical(t, 0, 0, 0.92, 5, M.blanco, 'stroke-dasharray="1 9"') + ([[-34, 0.42, 0], [34, 0.42, 20], [-38, 0.7, 40], [38, 0.7, -30], [150, 0.8, 0], [-150, 0.8, 30]] as number[][]).map(([a, k, r]) => pegada(t, a, t.Y(k), g(`rotate(${r})`, f('M0 -13L10 9H-10Z', M.oro, 4)))).join('') + [-1, 1].map((k) => vertical(t, k * 46, -0.02, 0.62, 23, INK, '', k * 74) + vertical(t, k * 46, -0.02, 0.62, 13, M.mora, '', k * 74)).join(''),
    sobre: (t) => { const a = 66 * Math.abs(t.cg) + 30 * Math.abs(t.sg); const x = -t.sg * 104; return [{z: -t.cg - 0.12, svg: t.pieza('mo', `M${n(x - a)} ${n(t.Y(0.2))}Q${n(x - a)} ${n(t.Y(0.02))} ${n(x)} ${n(t.Y(0.02))}Q${n(x + a)} ${n(t.Y(0.02))} ${n(x + a)} ${n(t.Y(0.2))}L${n(x + a + 5)} ${n(t.Y(0.86))}Q${n(x)} ${n(t.Y(0.97))} ${n(x - a - 5)} ${n(t.Y(0.86))}Z`, M.oro, L, raya(`M${n(x - 200)} ${n(t.Y(0.5))}H${n(x + 200)}`, 6) + (t.cg < 0 ? `<rect x="${n(x - a * 0.6)}" y="${n(t.Y(0.58))}" width="${n(a * 1.2)}" height="46" rx="9" fill="${M.mora}" stroke="${INK}" stroke-width="5"/>` : ''))}]; },
    cuelloAlto: (t) => g(`translate(${n(-t.sg * 8)} ${n(t.T + 4)})`, t.pieza('k', `M-70 -14Q0 ${n(24 + 12 * t.cg)} 70 -14L84 12Q0 ${n(66 - 6 * t.cg)} -84 12Z`, '#d42a66', L * 0.8)),
    cara: cara({pestanas: true}), pelo: (c) => {
      const chon = [-1, 1].map((k): Pz => { const [x, z] = c.pon(k * 78, -8); const y = -c.h * 1.13 + 4 * c.d; return {z, svg: ci(x, y, 37, M.mora, L) + raya(`M${n(x - 16)} ${n(y - 6)}Q${n(x)} ${n(y - 26)} ${n(x + 18)} ${n(y - 6)}`, 5, M.mora2) + el(x * 0.82, y + 33, 17, 9, M.oro, 5)}; });
      const aro = (() => { const p = Array.from({length: 19}, (_, i): P2 => { const a = (-90 + i * 10) * RAD; return [c.pon(Math.sin(a) * (c.w + 9), -4)[0], -c.h * 0.52 - Math.cos(a) * c.h * 0.62]; }); const zs = Array.from({length: 19}, (_, i) => c.pon(Math.sin((-90 + i * 10) * RAD) * (c.w + 9), -4)[1]); const tramo = (atras: boolean) => { const q = p.filter((_, i) => (zs[i] < -c.w * 0.3) === atras); return q.length > 1 ? raya(pol(q, ''), 23) + raya(pol(q, ''), 11, M.oro) : ''; }; return {atras: tramo(true), encima: tramo(false)}; })();
      const aud = [-1, 1].map((k): Pz => { const [x, z] = c.pon(k * (c.w + 10), 0); const q = 0.42 + 0.58 * Math.abs(c.sg); return {z: Math.abs(c.sg) < 0.2 ? 1 : z, svg: el(x, -c.h * 0.42, 32 * q, 36, '#b9e33a', L) + el(x + c.sg * 3 * Math.sign(z || 1), -c.h * 0.42, 17 * q, 20, INK) + el(x + c.sg * 3 * Math.sign(z || 1), -c.h * 0.42, 7 * q, 9, M.oro)}; });
      const o = junta(...chon, ...aud);
      return {atras: aro.atras + o.atras, encima: restirado(c, M.mora, M.mora2, {frente: -0.76, lados: -0.5, nuca: -0.08}) + aro.encima + o.encima};
    },
  },
  chipil: {
    ...base, cabeza: [94, 176], pierna: [82, 34, 34, M.azul], zapato: M.rojo, suela: M.blanco, tronco: [134, 66, 80, 70], panza: 12, ropa: M.turq, manga: [0.42, 44, M.oro], brazo: 27, manoTam: 1.05, largo: 112,
    dentro: (t) => [0.3, 0.62].map((k) => t.banda(k, k + 0.15, M.blanco) + raya(`M-300 ${n(t.Y(k))}H300M-300 ${n(t.Y(k + 0.15))}H300`, 5)).join('') + cuello(t, 34, 16, M.oro, 9) + pegada(t, 0, t.Y(0.52), petalosSol()),
    cara: cara({ojo: 33}), pelo: (c) => ({atras: '', encima: peloNino(c)}),
    manos: (k, v) => [k * (92 + 12 * v), 34, -134 - 70 * v],
  },
  'chipil-xvi': {
    ...base, cabeza: [94, 176], pierna: [72, 34, 32, M.piel], zapato: M.piel, suela: M.piel, huarache: M.piel, tronco: [144, 66, 78, 80], panza: 12, ropa: M.crema, manga: [0.1, 40, M.crema], brazo: 27, manoTam: 1.05, largo: 112,
    dentro: (t) => cinta(t, 0.92, 9, M.rojo, 3) + [0.34, 0.56, 0.76].map((k) => t.linea(vuelta(t.Y(k)), 3.5, '#d9c69a', 'stroke-dasharray="10 9"')).join(''),
    cuelloAlto: (t) => (Math.abs(t.cg) < 0.2 ? '' : g(`translate(${n(-52 * t.cg)} ${n(t.T + 8)})`, f('M0 0Q-34 -26 -36 2Q-30 22 0 6ZM0 0Q22 -30 32 -6Q28 18 0 6Z', M.crema, L * 0.7) + ci(0, 2, 10, M.crema, 5))),
    cara: cara({ojo: 33}), pelo: (c) => ({atras: '', encima: peloNino(c)}),
    manos: (k, v) => [k * (92 + 12 * v), 34, -134 - 70 * v],
  },
};
function petalosSol() { return Array.from({length: 8}, (_, i) => g(`rotate(${i * 45})`, f('M-6 -17L0 -30L6 -17Z', M.oro, 4))).join('') + ci(0, 0, 17, M.oro, 5); }
/** fleco disparejo y un gallito que se levanta */
function peloNino(c: Cara) {
  const col = M.cafe;
  const x = c.pon(0, -8)[0];
  const gallo = g(`translate(${n(x)} ${n(-c.h * 1.06)}) rotate(${n(-c.s * 6 - c.sg * 14)})`, une([[-8, 6, -20, -18, 12], [2, 4, 4, -28, 14], [12, 6, 30, -16, 12]], col, L * 0.85));
  const fleco = [-46, -28, -10, 10, 28, 46].map((fi, i) => { const q = c.piel(fi * (1 + 0.1 * c.sg * c.sg), c.w, c.B); return q.z < 0.5 ? '' : f(`M${n(q.x - 15 * q.z)} ${n(-c.h * 0.86)}L${n(q.x + 3)} ${n(-c.h * (i % 2 ? 0.7 : 0.74))}L${n(q.x + 15 * q.z)} ${n(-c.h * 0.86)}`, col, 5) + f(`M${n(q.x - 17 * q.z)} ${n(-c.h * 0.92)}h${n(34 * q.z)}v${n(c.h * 0.075)}h${n(-34 * q.z)}Z`, col); }).join('');
  return gallo + casco(c, 'p', col, {alto: 1.1, ancho: 1.07, frente: -0.82, lados: -0.44, nuca: -0.1, dentro: brillo(c, M.cafe2)}) + fleco;
}

export const esMx = (q: unknown): q is Mx => typeof q === 'string' && q in FICHAS;
/** alto de la cadera, del hombro y de la coronilla */
export const medidaMx = (q: Mx): [number, number, number] => { const p = FICHAS[q]; return [p.pierna[0], p.pierna[0] + p.tronco[0] - 34, p.pierna[0] + p.tronco[0] + p.cabeza[1] * 1.05]; };
export const mxGira = (u: string, b: number, gira: number, q: Mx, pose: PoseElenco = {}): string => cuerpo(u, b, gira, FICHAS[q], pose);

/** hoja con todos: 2600 × 1500 */
export function hojaMx(): string {
  const col = ['#5e9a4a', '#1fa79b', '#d9502e', '#8e2a3e', '#e2b659', '#4d3f87', '#2c5fa8', '#ef6f7e', '#5e9a4a', '#f2a93b', '#2c5fa8', '#d9502e', '#1fa79b'];
  const pinta = ([q, nom, sub]: [Mx, string, string], i: number, x: number, y: number, w: number) => `<rect x="${x}" y="${y}" width="${n(w + 1)}" height="750" fill="${col[i]}"/><rect x="${x}" y="${y + 615}" width="${n(w + 1)}" height="135" fill="${INK}" opacity=".25"/>` + el(x + w / 2, y + 626, 120, 17, INK).replace('/>', ' opacity=".35"/>') + g(`translate(${n(x + w / 2)} ${y + 620}) scale(.93)`, mxGira(`m${i}`, 0.5, 14, q, {baile: 0, cerrado: false})) + `<text x="${n(x + w / 2)}" y="${y + 690}" font-family="Unbounded" font-weight="800" font-size="27" fill="#fff" text-anchor="middle">${nom}</text><text x="${n(x + w / 2)}" y="${y + 725}" font-family="Inter" font-weight="700" font-size="21" fill="#fff" text-anchor="middle">${sub}</text>`;
  return NOMBRES_MX.map((q, i) => (i < 7 ? pinta(q, i, (i * 2600) / 7, 0, 2600 / 7) : pinta(q, i, ((i - 7) * 2600) / 6, 750, 2600 / 6))).join('');
}
export const HOJAS_MX: Array<[string, string, (u: string, b: number, gira: number, pose?: PoseElenco) => string]> = NOMBRES_MX.map(([q, nom, sub]) => [q, `${nom} · ${sub.toUpperCase()}`, (u, b, a, p) => mxGira(u, b, a, q, p)]);
