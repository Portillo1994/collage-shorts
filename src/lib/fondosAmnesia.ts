/**
 * Los lugares pintados de Amnesia (serie Zamna), en capas con profundidad: patio de Ibiza de noche y de día, camino de afuera y festival en la selva.
 * Cada capa es una lámina parada en el mundo (x, y, z) que escala con la cámara; el piso se dibuja en código para que siga la perspectiva en cualquier toma.
 * Las láminas salen de scripts/fondos-amnesia.py; sus medidas, de fondosAmnesia.json (unidades de la pintura).
 */
import {proy, type Cam} from './articulado';
import {TINTA, cl, g, n, pol, type Src} from './caricatura';
import {azar, piso3, r0, tr, type Cosa} from './caricaturaFestival';
import M from './fondosAmnesia.json';

const CAJA = M as unknown as Record<string, [number, number, number, number]>;
type Extra = {v?: 1 | -1; filtro?: string; giro?: number; e?: number; sombra?: number};
const foto = (src: Src, a: string, x: number, y: number, k: number, filtro = '') => { const [bx, by, w, h] = CAJA[a]; return `<image href="${src(`assets/amnesia/${a}.webp`)}" x="${n(x + bx * k)}" y="${n(y + by * k)}" width="${n(w * k)}" height="${n(h * k)}" preserveAspectRatio="none"${filtro ? ` style="filter:${filtro}"` : ''}/>`; };

/** lámina de una escena parada en z: la columna `col` cae en `x` y el renglón `piso` en el suelo; u = unidades del mundo por unidad de la pintura */
export interface Plano {z: number; u: number; col: number; piso: number; x: number}
export const plano = (c: Cam, src: Src, a: string, p: Plano, z = p.z): string => {
  if (z - c.z < 250) return '';
  const [X, Y, s] = proy(c, [p.x, 0, z]);
  const k = p.u * s * (z === p.z ? 1 : (z - c.z) / (p.z - c.z));   // otra z: mismo tamaño que en la pintura
  return foto(src, a, X - p.col * k, Y - p.piso * k, k);
};
/** lo que queda muy lejos: cuelga del renglón `amarra` del plano de adelante y crece menos que él */
export const lejos = (c: Cam, src: Src, a: string, p: Plano, amarra: number, cielo: string, crece = 0.45, corre = 0.3): string => {
  const [, Y, s] = proy(c, [p.x, 0, p.z]);
  const kf = p.u * s;
  const k = Math.max(0.95, Math.pow(kf, crece) * Math.pow(1.12, 1 - crece));
  const X = 540 - (p.col + (c.x - p.x) / p.u * corre) * k;
  return r0(-50, -50, 1180, 2100, cielo) + foto(src, a, Math.min(-10, Math.max(X, 1090 - CAJA[a][2] * k)), Y + (amarra - p.piso) * kf - amarra * k, k);
};
/** objeto suelto parado en el suelo: centro en x, base en y */
export const cosa = (c: Cam, src: Src, a: string, x: number, z: number, u: number, o: Extra & {y?: number; dz?: number} = {}): Cosa => {
  if (z - c.z < 250) return {z, s: ''};
  const [X, Y, s] = proy(c, [x, o.y ?? 0, z]);
  const [, , w, h] = CAJA[a];
  const k = u * s;
  if (X + w * k / 2 < -30 || X - w * k / 2 > 1110) return {z, s: ''};
  return {z: z + (o.dz ?? 0), s: (o.sombra === 0 ? '' : `<ellipse cx="${n(X)}" cy="${n(Y)}" rx="${n(w * k * (o.sombra ?? 0.46))}" ry="${n(24 * s)}" fill="#120d24" opacity=".45"/>`)
    + g(`translate(${n(X)} ${n(Y)}) rotate(${n(o.giro ?? 0)}) scale(${n((o.v ?? 1) * 1e3) / 1e3} ${n((o.e ?? 1) * 1e3) / 1e3})`, foto(src, a, -w * k / 2, -h * k, k, o.filtro))};
};
/** recorte pegado a la lente: esquina en (x, y) de la pantalla, fuera de foco */
export const marco = (src: Src, a: string, x: number, y: number, k: number, v: 1 | -1 = 1, giro = 0, borra = 5) => g(`translate(${n(x)} ${n(y)}) scale(${v} 1) rotate(${n(giro)})`, foto(src, a, 0, 0, k, `blur(${borra}px) brightness(.72)`));

/* ------------------------------------------------ pisos */
const cerca = (c: Cam, m = 330) => c.z + m;
/** hasta dónde se ve a los lados en z */
const lados = (c: Cam, z: number, mas = 80) => { const h = (540 + mas) * (z - c.z) / c.f; return [c.x - h, c.x + h]; };
const LOSA = 330;
export const losetas = (c: Cam, z0: number, z1: number, col: string[], raya: string): string => {
  const caminos = col.map(() => '');
  let rayas = '';
  let grietas = '';
  const a = Math.max(z0, cerca(c));
  for (let j = Math.floor((a - z1) / LOSA); j < 0; j++) {
    const [za, zb] = [Math.max(z1 + j * LOSA, a), z1 + (j + 1) * LOSA];
    if (zb <= a) continue;
    const [i0, i1] = lados(c, zb).map((x) => Math.floor(x / LOSA));
    for (let i = i0; i <= i1; i++) {
      const q = [[i, za], [i + 1, za], [i + 1, zb], [i, zb]].map(([x, z]) => proy(c, [x * LOSA, 0, z]).slice(0, 2).map(n).join(' ')).join('L');
      const h = azar(i * 7.3 + j * 31.7);
      caminos[Math.floor(h * col.length)] += `M${q}Z`;
      if (h > 0.8) { const [X, Y, s] = proy(c, [(i + 0.2) * LOSA, 0, za + (zb - za) * 0.5]); const e = LOSA * s; const f = 0.3; grietas += `M${n(X)} ${n(Y)}l${n(e * 0.2)} ${n(-e * 0.06 * f)}l${n(e * 0.12)} ${n(e * 0.2 * f)}l${n(e * 0.24)} ${n(-e * 0.1 * f)}l${n(e * 0.16)} ${n(e * 0.24 * f)}`; }
    }
    const s = c.f / (zb - c.z);
    const Y = c.hor + c.y * s;
    rayas += tr(`M-40 ${n(Y)}H1120`, cl(5 * s, 1.4, 4.5), raya);
  }
  const zf = z1;
  for (let i = Math.floor(lados(c, zf)[0] / LOSA); i <= lados(c, zf)[1] / LOSA; i++) { const [p, q] = [proy(c, [i * LOSA, 0, a]), proy(c, [i * LOSA, 0, zf])]; const w = [cl(5 * p[2], 1.4, 5) / 2, cl(5 * q[2], 1.4, 4.5) / 2]; rayas += `<path d="M${n(p[0] - w[0])} ${n(p[1])}L${n(q[0] - w[1])} ${n(q[1])}H${n(q[0] + w[1])}L${n(p[0] + w[0])} ${n(p[1])}Z" fill="${raya}"/>`; }
  return caminos.map((d, i) => (d ? `<path d="${d}" fill="${col[i]}"/>` : '')).join('') + rayas + tr(grietas, 2, raya);
};
/** mata de pasto: hojas sueltas, con su línea por detrás */
const pasto = (X: number, Y: number, s: number, i: number, col: string) => {
  const h = Array.from({length: 6}, (_, k) => { const x = (k - 2.5) * 17; const a = (k - 2.5) * 16 + (azar(i + k) - 0.5) * 18; const y = 46 + azar(i * 3 + k) * 46; return `M${n(X + (x - 6) * s)} ${n(Y)}L${n(X + (x + a) * s)} ${n(Y - y * s)}L${n(X + (x + 7) * s)} ${n(Y)}Z`; }).join('');
  return `<path d="${h}" fill="${col}" stroke="${TINTA}" stroke-width="${n(cl(4.5 * s, 1.2, 4))}" stroke-linejoin="round"/>`;
};
const piedra = (X: number, Y: number, s: number, i: number, a: string, b: string) => { const r = (26 + azar(i) * 44) * s; const w = cl(5 * s, 1.3, 4.5); return `<path d="M${n(X - r)} ${n(Y)}Q${n(X - r)} ${n(Y - r * 0.62)} ${n(X - r * 0.1)} ${n(Y - r * 0.66)}T${n(X + r)} ${n(Y)}Q${n(X)} ${n(Y + r * 0.16)} ${n(X - r)} ${n(Y)}Z" fill="${a}" stroke="${TINTA}" stroke-width="${n(w)}" stroke-linejoin="round"/><path d="M${n(X + r * 0.2)} ${n(Y - r * 0.58)}T${n(X + r * 0.9)} ${n(Y - w * 0.4)}H${n(X + r * 0.1)}Q${n(X + r * 0.5)} ${n(Y - r * 0.3)} ${n(X + r * 0.2)} ${n(Y - r * 0.58)}Z" fill="${b}"/>`; };
/** cosas regadas en el piso, siempre en el mismo lugar del mundo: celda por celda, solo lo que se ve */
const riega = (c: Cam, z0: number, z1: number, paso: number, f: (X: number, Y: number, s: number, i: number, h: number) => string) => {
  let o = '';
  for (let j = Math.floor(z1 / paso); j >= Math.floor(Math.max(z0, cerca(c)) / paso); j--) {
    const z = (j + azar(j * 5.1)) * paso;
    if (z < Math.max(z0, cerca(c)) || z > z1) continue;
    const [a, b] = lados(c, z, 120);
    for (let i = Math.floor(a / paso); i <= b / paso; i++) { const q = Math.round((i * 13.7 + j * 57.3) * 10); const [X, Y, s] = proy(c, [(i + 0.1 + 0.8 * azar(q)) * paso, 0, z]); o += f(X, Y, s, q, azar(q + 0.5)); }
  }
  return o;
};
const TIERRA = {noche: ['#a8655b', '#965750', '#8a4d4b', '#c49a62', '#8d7a94', '#6d5c78'], dia: ['#d9a868', '#cb9857', '#bd8a4c', '#e2c46c', '#b7aa98', '#94887a']};
/** camino de tierra con huellas de llantas */
export const tierra = (c: Cam, z0: number, z1: number, dia: boolean): string => {
  const q = TIERRA[dia ? 'dia' : 'noche'];
  const a = Math.max(z0, cerca(c));
  if (a >= z1) return '';
  const L: [number, number] = [-30000, 30000];
  const banda = (za: number, zb: number, col: string) => (zb > a ? piso3(c, [[L[0], Math.max(za, a)], [L[1], Math.max(za, a)], [L[1], zb], [L[0], zb]], col) : '');
  let s = r0(-50, proy(c, [0, 0, z1])[1], 1180, 2200, q[0]);
  for (const z of [860, 300, -300, -900]) if (z < z1 && z > a) { s += banda(z - 34, z + 34, q[1]); for (const d of [-34, -8, 34]) { const [, Y, e] = proy(c, [0, 0, z + d]); let l = `M-40 ${n(Y)}`; for (let i = 0; i < 14; i++) l += `q${n(45)} ${n((azar(i + z + d + Math.floor(c.x / 9000)) - 0.5) * 16 * e)} 90 0`; s += tr(l, cl(4 * e, 1.2, 3.5), q[2]); } }
  return s + riega(c, z0, z1 - 20, 330, (X, Y, e, i, h) => (h < 0.3 ? pasto(X, Y, e * 0.9, i, q[3]) : h < 0.62 ? piedra(X, Y, e * 0.62, i, q[4], q[5]) : h < 0.8 ? `<ellipse cx="${n(X)}" cy="${n(Y)}" rx="${n(120 * e)}" ry="${n(20 * e)}" fill="${q[1]}"/>` : ''));
};
/** claro de la selva: tierra apisonada, hojas secas, piedras y charcos de luz del color que toque */
export const claro = (c: Cam, z1: number, luz: string, luz2: string, fuerza: number): string => {
  let s = r0(-50, proy(c, [0, 0, z1])[1] - 2, 1180, 2200, '#63405f');
  s += riega(c, -4000, z1 - 60, 620, (X, Y, e, i, h) => `<path d="M${n(X - 420 * e)} ${n(Y)}q${n(120 * e)} ${n(-60 * e)} ${n(330 * e)} ${n(-34 * e)}t${n(420 * e)} ${n(26 * e)}q${n(-60 * e)} ${n(66 * e)} ${n(-330 * e)} ${n(50 * e)}t${n(-420 * e)} ${n(-42 * e)}Z" fill="${h < 0.5 ? '#553657' : '#6f4a63'}"/>`);
  for (const [x, z, r, q] of [[-1500, 4300, 900, luz], [1500, 4400, 900, luz2], [-300, 3500, 1200, luz2], [900, 2500, 800, luz], [-1300, 2000, 700, luz]] as [number, number, number, string][]) if (z - c.z > 500) { const [X, Y, e] = proy(c, [x, 0, z]); s += `<ellipse cx="${n(X)}" cy="${n(Y)}" rx="${n(r * e)}" ry="${n(r * e * cl(c.y / (z - c.z), 0.1, 0.3))}" fill="${q}" opacity="${n(fuerza)}"/>`; }
  return s + riega(c, -4000, z1 - 60, 300, (X, Y, e, i, h) => (h < 0.36 ? tr(Array.from({length: 5}, (_, k) => `M${n(X + (k - 2) * 15 * e)} ${n(Y)}l${n((k - 2) * 11 * e)} ${n(-(26 + 30 * azar(i + k)) * e)}`).join(''), cl(5 * e, 1.3, 4)) : h < 0.52 ? piedra(X, Y, e * 0.7, i, '#7a5f97', '#5b4478') : h < 0.68 ? g(`translate(${n(X)} ${n(Y)}) rotate(${n(azar(i) * 60 - 30)}) scale(${n(e * 100) / 100} ${n(e * 42) / 100})`, `<path d="M-52 0Q0 -46 58 0Q0 44 -52 0Z" fill="#c07a3c" stroke="${TINTA}" stroke-width="6"/>` + tr('M-70 0H50M-16 0l18 -18M4 0l18 16', 5)) : ''));
};
/** mancha de luz suave en pantalla */
export const brillo = (id: string, X: number, Y: number, rx: number, ry: number, col: string, op: number) => `<radialGradient id="${id}"><stop offset="0" stop-color="${col}" stop-opacity="${n(op)}"/><stop offset=".55" stop-color="${col}" stop-opacity="${n(op * 0.4)}"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient><ellipse cx="${n(X)}" cy="${n(Y)}" rx="${n(rx)}" ry="${n(ry)}" fill="url(#${id})"/>`;
/** rayos que salen de detrás de algo */
export const rayo = (X: number, Y: number, a: number, w: number, L: number, col: string, op: number) => pol([[X - w, Y], [X + w, Y], [X + w + Math.sin(a) * L + 170, Y - L], [X - w + Math.sin(a) * L - 170, Y - L]], col, 0, `opacity="${n(op)}"`);

/* ------------------------------------------------ medidas de cada lugar */
export const CASA_N: Plano = {z: 3900, u: 4.4, col: 843, piso: 1004, x: 250};
export const CASA_D: Plano = {...CASA_N, piso: 1016};
export const TARIMA_T: Plano = {z: 5600, u: 3.2, col: 720, piso: 1021, x: 0};
export const BARDA_C: Plano = {z: 1250, u: 4.3, col: 450, piso: 747, x: -500};
