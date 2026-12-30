/**
 * La cabina vista de frente: DJ al centro, gente parada atrás con el celular en alto y el público de espaldas hasta adelante.
 * Todo plano; la profundidad sale de planos que se mueven distinto con la cámara. Unidades: x = 0 al centro, y = 0 en la orilla de la mesa.
 */
import {BANDA, C, TINTA, caida, ci, cl, el, f, fiestero, g, lado, n, peludo, raya, type Animo, type Fiestero, type P2} from './elenco';
import {QUIETO, invitado, type PoseInv, type Quien} from './invitados';

const INK = TINTA;
/** `entra2` y `sale2` son más parejas: una tras otra empalman sin frenar */
export type Curva = 'entra' | 'sale' | 'entra2' | 'sale2';
export interface CamCabina {
  t: number;
  x?: number;
  y?: number;
  zoom?: number;
  roll?: number;
  /** segundos que tarda en llegar (0 = corte) */
  dur?: number;
  /** entra = acelera hasta el final; sale = llega frenando */
  curva?: Curva;
}
/** Cambia solo lo que se escribe. Las manos: x desde el centro del personaje, y desde la mesa (0 = sobre la mesa, negativo = arriba) */
export type ActoCabina = {t: number; dur?: number} & Partial<PoseInv>;
export interface CabinaProps {
  bpm: number;
  rests?: Array<[number, number]>;
  tomas: CamCabina[];
  actos: Partial<Record<Quien, ActoCabina[]>>;
  /** Peludo entre la gente de atrás */
  peludo?: Array<{t: number; x?: number; y?: number; ladea?: number; dur?: number; animo?: Animo['tipo']; mira?: P2; cel?: boolean; /** pata que se estira: x, y sobre la mesa */ pata?: P2; estira?: number}>;
  /** luz de todo el lugar */
  luz?: Array<{t: number; color: string; k: number; dur?: number}>;
  /** reloj de todos menos del DJ: [segundo del video, segundo de la escena]. Si baja, la escena regresa */
  reloj?: P2[];
  /** la gente de atrás levanta el celular */
  celulares?: boolean;
  /** cuánto se jala la memoria USB (0 a 1): se estira y se ladea, pero no sale */
  usb?: Array<{t: number; jala: number; dur?: number}>;
  /** placas de datos pegadas al lugar (unidades de la mesa); `hasta` = segundo en que se van */
  placas?: Array<{t: number; hasta: number; txt: string; x: number; y: number; tam?: number; tono?: 'lima' | 'rojo' | 'oro'}>;
  /** rayitas de golpe en un punto */
  chispas?: Array<{t: number; x: number; y: number; r?: number}>;
  /** la escena partida en dos luces: 0 nada, 1 completa */
  mitad?: Array<{t: number; k: number; dur?: number}>;
  /** cuánta gente hay atrás (0 a 1): van asomándose */
  llena?: Array<{t: number; k: number; dur?: number}>;
  /** giro del plato: [segundo, vueltas]; negativo = hacia atrás */
  plato?: P2[];
  /** solo para la portada u otros recortes */
  sinPublico?: boolean;
}

export const suave = (u: number, c?: Curva) => { const x = cl(u); return c === 'entra2' ? x * x : c === 'sale2' ? 1 - (1 - x) ** 2 : c === 'entra' ? x * x * x : c === 'sale' ? 1 - (1 - x) ** 3 : x * x * (3 - 2 * x); };
/** llega, se pasa tantito y se acomoda */
export const resorte = (u: number) => { const x = cl(u); return 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2; };
export const mez = (a: number, b: number, k: number) => a + (b - a) * k;

/** Valor de una lista de cambios en el segundo t; cada uno parte de donde iba el anterior */
export function sigue<T extends {t: number; dur?: number}>(lista: T[], base: Record<string, unknown>, t: number, dur0: number, cur: (u: number, k: T) => number): Record<string, unknown> {
  let i = -1;
  while (i + 1 < lista.length && lista[i + 1].t <= t) i++;
  const metas: Array<Record<string, unknown>> = [];
  lista.forEach((k, j) => metas.push({...(j ? metas[j - 1] : base), ...k}));
  const val = (j: number, w: number): Record<string, unknown> => {
    if (j < 0) return base;
    if (j === 0) return metas[0];
    const k = lista[j];
    const d = k.dur ?? dur0;
    const u = d > 0 ? (w - k.t) / d : 1;
    if (u >= 1) return metas[j];
    const de = val(j - 1, k.t);
    const e = cur(u, k);
    return Object.fromEntries(Object.entries(metas[j]).map(([c, v]) => {
      const a = de[c];
      return [c, typeof v === 'number' && typeof a === 'number' ? mez(a, v, e) : Array.isArray(v) && Array.isArray(a) ? v.map((x: number, q: number) => mez(a[q], x, e)) : u > 0.3 ? v : a ?? v];
    }));
  };
  return val(Math.max(0, i), t);
}

const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const tono = (c: string, hacia: string, k: number) => { const [a, b] = [hex(c), hex(hacia)]; return `#${a.map((x, i) => Math.round(mez(x, b[i], k)).toString(16).padStart(2, '0')).join('')}`; };
export const teñido = (q: Fiestero, hacia: string, k: number): Fiestero => ({...q, piel: tono(q.piel, hacia, k), pantalon: tono(q.pantalon, hacia, k), zapato: tono(q.zapato, hacia, k), ropa: tono(q.ropa, hacia, k), ropa2: tono(q.ropa2, hacia, k), tinte: tono(q.tinte, hacia, k)});

const K = 1.15; // tamaño de los invitados
const PISO = 300;

/* ------------------------------------------------ fondo: atardecer, ciudad y un abanico de luces que late */
const cielo = () => `<rect x="-900" y="-1400" width="2880" height="4700" fill="#1a1250"/>`;
function lejos(b: number) {
  const bandas = ([[1500, '#33186e'], [1220, '#6a2288'], [980, '#b02f86'], [760, '#ef5a6b'], [560, '#ff9a4d'], [380, '#ffc85c']] as Array<[number, string]>).map(([r, c]) => `<ellipse cx="0" cy="120" rx="${n(r * 1.12)}" ry="${n(r * 0.92)}" fill="${c}"/>`).join('');
  const est = Array.from({length: 26}, (_, i) => { const [x, y] = [((i * 397) % 1900) - 950, -1240 + ((i * 211) % 520)]; const q = 3 + (i % 3) * 1.6 + 1.6 * Math.sin(b * 0.8 + i); return f(`M${x} ${n(y - q * 2.6)}L${n(x + q * 0.7)} ${n(y - q * 0.7)}L${n(x + q * 2.6)} ${y}L${n(x + q * 0.7)} ${n(y + q * 0.7)}L${x} ${n(y + q * 2.6)}L${n(x - q * 0.7)} ${n(y + q * 0.7)}L${n(x - q * 2.6)} ${y}L${n(x - q * 0.7)} ${n(y - q * 0.7)}Z`, C.crema); }).join('');
  // ciudad: torres simples y una aguja muy alta
  const col = '#3a1c78';
  const torre = (x: number, w: number, h: number, i: number) => `<rect x="${x}" y="${120 - h}" width="${w}" height="${h + 300}" fill="${col}"/>` + Array.from({length: Math.floor(h / 46)}, (_, j) => ((i * 7 + j * 5) % 3 ? `<rect x="${x + 12 + ((i + j) % 2) * (w * 0.42)}" y="${n(140 - h + j * 46)}" width="${n(w * 0.26)}" height="16" fill="#ffc85c" opacity="${(i + j) % 4 ? 0.9 : 0.35}"/>` : '')).join('');
  const aguja = f('M-10 -1010L10 -1010L18 -760H40V-560H64V-340H92V300H-92V-340H-64V-560H-40V-760H-18Z', col) + [-700, -640, -500, -440, -380, -260, -200, -140, -80, -20].map((y, i) => `<rect x="${-26 + (i % 2) * 28}" y="${y}" width="24" height="16" fill="#ffc85c" opacity=".85"/>`).join('');
  return bandas + est + [[-820, 110, 560], [-560, 100, 640], [-450, 110, 470], [330, 110, 520], [430, 120, 800], [560, 100, 600], [670, 130, 900], [815, 110, 520]].map(([x, w, h], i) => torre(x, w, h, i)).join('') + g('translate(-420 -20) scale(.68)', aguja);
}
function abanico(b: number, luz: number) {
  const N = 11;
  const R = 610;
  const p = (a: number, r: number) => [Math.cos(a) * r, 150 + Math.sin(a) * r];
  let s = '';
  for (let i = 0; i < N; i++) {
    const [a0, a1] = [Math.PI * (1 + i / N), Math.PI * (1 + (i + 1) / N)];
    const am = (a0 + a1) / 2;
    const late = Math.pow(0.5 + 0.5 * Math.cos(2 * Math.PI * (b * 0.5 - Math.abs(i - 5) / 5)), 5) * luz;
    const [x0, y0] = p(a0, R);
    const [x1, y1] = p(a1, R);
    const [xm, ym] = p(am, R * 1.2);
    s += f(`M0 150L${n(x0)} ${n(y0)}Q${n(xm)} ${n(ym)} ${n(x1)} ${n(y1)}Z`, i % 2 ? '#2f55e8' : '#2443c4', 9)
      + [0.42, 0.62, 0.82].map((q, j) => { const [ax, ay] = p(a0 + 0.045, R * q); const [bx, by] = p(a1 - 0.045, R * q); const [mx, my] = p(am, R * q * 1.05); return raya(`M${n(ax)} ${n(ay)}Q${n(mx)} ${n(my)} ${n(bx)} ${n(by)}`, 13, j === 1 ? '#8fb0ff' : '#5b7dff', `opacity="${n(0.35 + 0.65 * late)}"`); }).join('')
      + ci(p(am, R * 1.0)[0], p(am, R * 1.0)[1], 15 + 5 * late, late > 0.4 ? '#fff6c8' : '#ffc85c', 6);
  }
  return s + `<path d="M-260 150A260 260 0 0 1 260 150Z" fill="#1c1a5c" stroke="${INK}" stroke-width="9"/>`;
}

/* ------------------------------------------------ gente parada atrás del DJ */
const ATRAS: Array<[number, number, number]> = [[-640, 7, -30], [-470, 1, -8], [-318, 4, -34], [-168, 0, -62], [196, 5, -40], [352, 3, 0], [500, 6, -26], [650, 2, -14]];
const PANT = ['#ffd23e', '#ff4fa3', '#dcff2e', '#19c9b4'];
const ORDEN = [5, 1, 6, 0, 4, 2, 7, 3];
const atras = (u: string, b: number, cel: boolean, mira: number, llena: number) => ATRAS.map(([x, i, dy], j) => g(`translate(${x} ${n(PISO + dy + 620 * (1 - resorte(llena * 8 - ORDEN[j])))}) scale(1.06)`, fiestero(`${u}a${j}`, b * 0.5 + j * 0.37, {...teñido(BANDA[i], '#4a2a9a', 0.2), ...(cel && j !== 3 ? {cel: PANT[j % 4], brazos: ['baile', 'arriba'] as Fiestero['brazos']} : {})}, {tipo: 'feliz', mira: [cl(mira - x / 700, -1, 1), 0.3]}))).join('');

/* ------------------------------------------------ mesa: dos platos, mezcladora y la memoria USB */
/** la memoria USB, con la punta abajo */
const memoria = (b: number, x: number, y: number, a: number) => g(`translate(${n(x)} ${n(y)}) rotate(${n(a)}) scale(1.12)`, `<rect x="-12" y="-24" width="24" height="34" rx="3" fill="#dfe6ff" stroke="${INK}" stroke-width="6"/><rect x="-21" y="-86" width="42" height="66" rx="10" fill="${C.lima}" stroke="${INK}" stroke-width="7"/><text y="-46" font-family="Unbounded, Inter, sans-serif" font-weight="800" font-size="12.5" text-anchor="middle" fill="${INK}">USB</text>` + ci(0, -70, 5.5, Math.floor(b) % 2 ? '#ff3d5e' : '#ff9aaa', 3));
function mesa(b: number, giro: number, jala: number) {
  const plato = (x: number, k: number) => {
    const a = giro;
    return el(x, 44, 122, 37, '#0f0c26', 7) + el(x, 38, 104, 30, '#3a3478', 6) + el(x, 36, 88, 25, '#241f55')
      + Array.from({length: 12}, (_, i) => { const w = a + (i * Math.PI) / 6; return raya(`M${n(x + Math.cos(w) * 78)} ${n(36 + Math.sin(w) * 21)}L${n(x + Math.cos(w) * 90)} ${n(36 + Math.sin(w) * 25)}`, i ? 5 : 11, i ? '#7f77d6' : C.lima); }).join('')
      + el(x, 35, 42, 12, k > 0 ? C.nar : C.turq, 5) + ci(x + Math.cos(a) * 28, 35 + Math.sin(a) * 7, 5, INK);
  };
  const fad = [-66, -33, 0, 33, 66].map((x, i) => { const v = 0.5 + 0.5 * Math.sin(b * (0.7 + i * 0.13) + i * 2); return raya(`M${x} 30V82`, 6, '#0f0c26') + `<rect x="${x - 11}" y="${n(34 + 32 * v)}" width="22" height="13" rx="4" fill="${i === 2 ? C.nar : C.crema}" stroke="${INK}" stroke-width="4"/>` + ci(x, 16, 7.5, [C.lima, C.rosa, C.amar, C.turq, C.lima][i], 4); }).join('');
  const usb = memoria(b, 236 + 10 * jala, 6 - 16 * jala, 13 * jala + 3 * jala * Math.sin(b * 9));
  return f('M-560 0H560L650 100H-650Z', '#4a418f', 9) + f('M-552 8H552L562 20H-562Z', '#7469cf') + f('M196 20V-2Q196 -16 210 -16H262Q276 -16 276 -2V20Z', '#2b2560', 7) + usb + plato(-236, -1) + plato(236, 1)
    + f('M-112 4H112L124 92H-124Z', '#2b2560', 7) + fad;
}
function frente(b: number) {
  const barras = Array.from({length: 25}, (_, i) => {
    const h = 26 + 118 * Math.abs(Math.sin(i * 1.9 + Math.floor(b * 2) * 1.3)) * (0.45 + 0.55 * caida(b));
    return `<rect x="${-612 + i * 50 - 1}" y="${n(330 - h)}" width="30" height="${n(h)}" rx="6" fill="${i % 5 === 2 ? C.lima : i % 2 ? '#ff7a3c' : '#ffc85c'}"/>`;
  }).join('');
  return f('M-650 100H650V374H-650Z', '#241a5e', 9) + barras + f('M-650 100H650V126H-650Z', '#ff7a3c', 7) + f('M-820 372H820V520H-820Z', '#3a2a86', 9) + f('M-820 372H820V396H-820Z', '#5d49bd') + `<rect x="-1500" y="520" width="3000" height="1500" fill="#160f3c"/>`;
}

/* ------------------------------------------------ público de espaldas */
const CERCA: Array<[number, number, number]> = [[-430, 3, 20], [-250, 6, -26], [-60, 1, 34], [140, 4, -10], [330, 7, 26], [500, 2, -14]];
const publico = (u: string, b: number) => CERCA.map(([x, i, dy], j) => g(`translate(${x} ${1130 + dy}) scale(1.18)`, fiestero(`${u}p${j}`, b * 0.5 + j * 0.61, teñido(BANDA[i], '#1b1050', 0.62), undefined, true))).join('');

export function drawCabina(p: CabinaProps, t: number, uid: string): string {
  const u = `${uid}c`;
  const b = (t * p.bpm) / 60;
  const calma = (p.rests ?? []).some(([a, z]) => b >= a && b < z);
  const cam = sigue(p.tomas, {x: 0, y: -110, zoom: 1, roll: 0}, t, 0.8, (w, k) => suave(w, k.curva)) as unknown as Required<CamCabina>;
  let te = t;
  if (p.reloj?.length) {
    const R = p.reloj;
    let i = 0;
    while (i + 2 < R.length && R[i + 1][0] <= t) i++;
    const [[a, va], [z, vz]] = [R[i], R[i + 1] ?? R[i]];
    te = z > a ? mez(va, vz, cl((t - a) / (z - a))) : va;
  }
  const quien = (Object.keys(p.actos) as Quien[]).map((q) => {
    const v = sigue(p.actos[q] ?? [], {...QUIETO, izq: [-150, 40], der: [150, 40]}, q === 'gorra' ? t : te, 0.38, resorte) as unknown as PoseInv;
    const paso = Math.abs(Math.sin((v.x / 74) * Math.PI)) * 12 * (Math.abs(v.x) > 0 ? 1 : 0);
    const mano = ([x, y]: P2): P2 => [x / K, (y - PISO) / K];
    const r = invitado(`${u}${q}`, b * 0.5, q, {...v, x: 0, y: 0, izq: mano(v.izq), der: mano(v.der), baile: calma ? v.baile * 0.2 : v.baile});
    const en = (s: string) => g(`translate(${n(v.x)} ${n(PISO + v.y - paso)}) scale(${K})`, s);
    return {q, x: v.x, der: v.der, cuerpo: en(r.cuerpo), brazos: en(r.brazos), fuera: v.y > 200};
  });
  const de = (q: Quien) => quien.find((w) => w.q === q);
  const pel = p.peludo?.length ? (sigue(p.peludo, {x: -330, y: 0, ladea: 0, animo: 'feliz', mira: [0, 0], cel: false, pata: [0, 0], estira: 0}, te, 0.4, resorte) as {x: number; y: number; ladea: number; pata: P2; estira: number; animo: Animo['tipo']; mira: P2; cel: boolean}) : null;
  const usb = p.usb?.length ? (sigue(p.usb, {jala: 0}, te, 0.18, resorte) as {jala: number}).jala : 0;
  const luz = p.luz?.length ? (sigue(p.luz, {k: 0}, t, 0.3, (w) => suave(w)) as {color: string; k: number}) : null;

  /** plano a `k` de la cámara: 0 no se mueve, 1 es la mesa, más de 1 pasa por enfrente */
  const plano = (k: number, s: string) => { const z = Math.pow(cam.zoom, k); return g(`translate(540 960) rotate(${n(cam.roll * k)}) scale(${n(z * 1000) / 1000}) translate(${n(-cam.x * k)} ${n(-cam.y * (0.4 + 0.6 * k) - (1 - k) * 0)})`, s); };
  const rub = de('rubio');
  const seg = de('seguridad');
  const dj = de('gorra');
  const mirada = rub ? 0.4 : 0;
  const pro = de('produccion');
  const num = (l: Array<{t: number; k: number; dur?: number}> | undefined, base: number) => (l?.length ? (sigue(l, {k: base}, t, 0.35, (w) => suave(w)) as {k: number}).k : base);
  const mitad = num(p.mitad, 0);
  const llena = num(p.llena, 1);
  let giro = t * 3.2;
  if (p.plato?.length) {
    const R = p.plato;
    let i = 0;
    while (i + 2 < R.length && R[i + 1][0] <= t) i++;
    const [[a, va], [z, vz]] = [R[i], R[i + 1] ?? R[i]];
    giro = Math.PI * 2 * (z > a ? mez(va, vz, cl((t - a) / (z - a))) : va);
  }
  const chispas = (p.chispas ?? []).filter((c) => t >= c.t && t < c.t + 0.45).map((c) => { const w = (t - c.t) / 0.45; const r = c.r ?? 90; return Array.from({length: 9}, (_, i) => { const a = (i / 9) * Math.PI * 2 + 0.3; const [r0, r1] = [r * (0.35 + 0.75 * suave(w, 'sale')), r * (0.55 + 0.75 * suave(cl(w * 1.6), 'sale'))]; const D = `M${n(c.x + Math.cos(a) * r0)} ${n(c.y + Math.sin(a) * r0)}L${n(c.x + Math.cos(a) * r1)} ${n(c.y + Math.sin(a) * r1)}`; const g0 = 13 * (1 - w); return raya(D, g0 + 9) + raya(D, g0, i % 2 ? '#fff' : C.amar); }).join(''); }).join('');
  const placas = (p.placas ?? []).filter((c) => t >= c.t && t < c.hasta).map((c) => {
    const e = resorte((t - c.t) / 0.28) * (1 - suave((t - c.hasta + 0.16) / 0.16, 'entra'));
    const tam = c.tam ?? 44;
    const w = c.txt.length * tam * 0.79 + 56;
    const [fon, let_] = c.tono === 'rojo' ? ['#ff3d5e', '#fff'] : c.tono === 'oro' ? ['#ffc52e', INK] : [INK, C.lima];
    return g(`translate(${c.x} ${c.y}) scale(${n((e / cam.zoom) * 1000) / 1000}) rotate(-2)`, `<rect x="${n(-w / 2)}" y="${n(-tam * 0.86)}" width="${n(w)}" height="${n(tam * 1.72)}" rx="14" fill="${fon}" stroke="${c.tono ? INK : C.lima}" stroke-width="7"/><text y="${n(tam * 0.36)}" font-family="Unbounded, Inter, sans-serif" font-weight="800" font-size="${tam}" textLength="${n(w - 56)}" lengthAdjust="spacingAndGlyphs" text-anchor="middle" fill="${let_}">${c.txt}</text>`);
  }).join('');
  const kp = 1.08;
  const pelu = pel ? g(`translate(${n(pel.x)} ${n(PISO + pel.y)}) rotate(${n(pel.ladea)}) scale(${kp})`, peludo(`${u}pe`, b * 0.5, {tipo: pel.animo, mira: pel.mira}, pel.estira > 0.02 ? [mez(-190, (pel.pata[0] - pel.x) / kp, pel.estira), mez(-330, (pel.pata[1] - PISO - pel.y) / kp, pel.estira)] : null) + (pel.cel ? g(`translate(196 ${n(-430 - 12 * lado(b * 0.5))}) rotate(8)`, `<rect x="-34" y="-58" width="68" height="116" rx="12" fill="${C.crema}" stroke="${INK}" stroke-width="8"/><circle cx="-13" cy="-36" r="8" fill="${INK}"/><circle cx="9" cy="-36" r="8" fill="${INK}"/>`) : '')) : '';
  return cielo() + plano(0.25, lejos(b)) + plano(0.55, abanico(b, calma ? 0.25 : 1))
    + plano(0.86, atras(u, b, !!p.celulares, mirada, llena) + `<rect x="-1500" y="-900" width="3000" height="1500" fill="#1c1466" opacity=".2"/>`)
    + plano(1, pelu + (seg?.cuerpo ?? '') + (pro?.cuerpo ?? '') + (rub?.cuerpo ?? '') + (dj?.cuerpo ?? '') + mesa(b, giro, usb) + (rub?.brazos ?? '') + (seg?.brazos ?? '') + (pro?.brazos ?? '') + (dj?.brazos ?? '') + frente(b))
    + (mitad > 0.01 ? `<g opacity="${n(mitad * 100) / 100}" style="mix-blend-mode:multiply"><path d="M-20 -20H600L480 1940H-20Z" fill="#ff8fa0"/><path d="M600 -20H1100V1940H480Z" fill="#ffe39a"/></g><path d="M600 -20L480 1940" stroke="#fff" stroke-width="${n(10 * mitad)}"/>` : '')
    + plano(1, chispas)
    + (p.sinPublico ? '' : plano(1.3, publico(u, b)))
    + (luz && luz.k > 0.01 ? `<rect width="1080" height="1920" fill="${luz.color}" opacity="${n(luz.k * 100) / 100}" style="mix-blend-mode:multiply"/>` : '')
    + plano(1, placas);
}
