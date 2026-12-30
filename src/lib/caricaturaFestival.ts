/**
 * El DJ llega tarde a su propio festival: prueba de personaje que vive dentro de la escena. 22 s a 120 BPM, sin voz.
 * Camina de espaldas hacia el fondo, agarra una lata del puesto, la tira al bote sin mirar, empuja la caja que tapa la escalera, sube, pasa
 * detrás del monitor y prende la fiesta. Todo tiene lugar en el piso (x, z) y se dibuja de lejos a cerca, así que las cosas lo tapan o las tapa.
 */
import {FOCO, VUELTA_A, articulado, proy, type Brazo, type Cam, type P3, type Postura} from './articulado';
import {F, TINTA, cl, cuerpo, g, golpe, imagen, luz, mezcla, n, ojos, parpadea, pol, suave, type Src} from './caricatura';

export const DURA_F = 22;
export const DROP_F = 16;
const azar = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/* ------------------------------------------------ lugares */
const PUESTO = {x0: -1040, x1: -70, z: 1650, h: 560};
const BOTE = {x: 640, z: 1340, h: 330};
const [ESC_X, ESC_Z, HUELLA, ALTO] = [850, 2500, 150, 95];
const TARIMA = {z: 3250, y: 475};
const MESA = {x: 0, z: 3700, h: 500, w: 980, fondo: 250};
const CAJA = {w: 430, h: 600, z: 2180, fondo: 340};

/* ------------------------------------------------ recorrido: [desde, hasta, de, a] a paso parejo */
type P2 = [number, number];
const TRAMOS: {t0: number; t1: number; a: P2; b: P2}[] = [
  {t0: 0, t1: 2.75, a: [350, -80], b: [40, 1480]},
  {t0: 7.0, t1: 8.7, a: [40, 1480], b: [425, 2350]},
  {t0: 9.5, t1: 11.0, a: [425, 2350], b: [865, 2350]},
  {t0: 13.3, t1: 14.95, a: [850, 3420], b: [MESA.x, 4080]},
];
const paso = (t: number, q: {t0: number; t1: number}) => { const [r, d] = [0.16, q.t1 - q.t0]; const u = cl(t - q.t0, 0, d); const v = 1 / (d - r); const ini = q.t0 === 0 ? 0 : r; const area = ini ? (u < ini ? u * u / (2 * ini) : u > d - r ? d - r - (d - u) * (d - u) / (2 * r) : u - ini / 2) : u > d - r ? d - r / 2 - (d - u) * (d - u) / (2 * r) : u; return ini ? area * v : area / (d - r / 2); };
const camina = (t: number): {x: number; z: number; dist: number; anda: number} => {
  let [x, z, dist, anda] = [TRAMOS[0].a[0], TRAMOS[0].a[1], 120, 0];
  for (const q of TRAMOS) {
    if (t < q.t0) break;
    const u = paso(t, q);
    const l = Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]);
    [x, z] = [mezcla(q.a[0], q.b[0], u), mezcla(q.a[1], q.b[1], u)];
    dist += u * l;
    const ini = q.t0 === 0 ? 1 : suave((t - q.t0) / 0.22);
    anda = t < q.t1 ? ini * suave((q.t1 - t) / 0.2) : 0;
  }
  if (t >= 11.0 && t < 13.3) { const u = suave((t - 11.15) / 0.3); [x, z] = [mezcla(865, ESC_X, u), mezcla(2350, 2420, u)]; }
  return {x, z, dist, anda};
};
/** escalera: un pie por escalón, uno cada 0.3 s */
const [T_ESC, CADA] = [11.45, 0.28];
const ESCALON: [number, number][] = [[2420, 0], [2575, 95], [2725, 190], [2875, 285], [3025, 380], [3175, 475], [3330, 475], [3420, 475], [3420, 475]];
const pisada = (t: number, k: 0 | 1): [number, number, number, number] => {
  const q = (t - T_ESC) / CADA;
  let a = 0;
  for (let j = k ? 2 : 1; j < ESCALON.length; j += 2) if (q >= j) a = j;
  const b = Math.min(ESCALON.length - 1, a === 0 ? (k ? 2 : 1) : a + 2);
  const v = cl(q - (b - 1));
  const w = suave(v);
  const [p0, p1] = [ESCALON[a], ESCALON[b]];
  const arco = v > 0 && v < 1 && p0 !== p1 ? Math.sin(Math.PI * v) : 0;
  return [ESC_X - (k ? 1 : -1) * -66, mezcla(p0[1], p1[1], Math.min(1, w * 1.5)) + 46 * arco, mezcla(p0[0], p1[0], w), -26 * arco];
};
/** la caja: no se mueve al primer empujón; luego rueda y sigue sola un poco */
const cajaX = (t: number) => 600 + (t < 9.5 ? 7 * Math.max(0, Math.sin((t - 9.0) * 26)) * (t > 9.05 ? 1 : 0) : t < 10.9 ? camina(t).x - 425 : camina(10.9).x - 425 + 200 * (1 - Math.exp(-(t - 10.9) * 2.6)));

/* ------------------------------------------------ qué hace: cada cambio llega en `t` y dura `d` */
type Llave<T> = [number, T, number?];
const pista = (l: Llave<number>[], t: number, rebote = false) => {
  let v = l[0][1];
  for (const [tk, a, d = 0.25] of l) { if (t <= tk - d) break; const u = cl((t - tk + d) / d); v = mezcla(v, a, rebote ? 1 - Math.exp(-u * 4.6) * Math.cos(u * 5.2) * 1 : suave(u)); }
  return v;
};
const RUMBO: Llave<number>[] = [[0, 191], [2.95, 245], [3.95, 292], [6.95, 156, 0.3], [8.95, 90, 0.3], [11.4, 180, 0.3], [13.5, 236, 0.25], [15.15, 360, 0.3]];
const CARA: Llave<number>[] = [[0, 191], [1.35, 230, 0.2], [2.0, 191, 0.2], [2.95, 245], [3.9, 300], [6.9, 156, 0.3], [8.85, 90, 0.3], [11.25, 62, 0.2], [11.55, 180, 0.2], [13.4, 236, 0.25], [15.05, 360, 0.3], [15.5, 330, 0.12], [15.86, 360, 0.12]];
const CABEZA: Llave<number>[] = [[0, 0], [4.5, 0], [4.72, -20, 0.2], [5.45, -26, 0.4], [5.7, 0, 0.2], [9.0, 0], [9.2, 9, 0.15], [11.05, 0, 0.2], [15.95, 0], [16.0, 6, 0.05]];
const FRENTE: Llave<number>[] = [[0, 3], [3.1, 2], [3.5, 17, 0.3], [3.85, 0, 0.25], [5.45, -5, 0.4], [5.75, 0], [9.0, 0], [9.2, 21, 0.18], [11.0, 13, 1.2], [11.2, 0, 0.2], [11.5, 9, 0.2], [13.3, 3, 0.3], [15.2, 3]];
const LATA: P3 = [-150, PUESTO.h + 70, 1690];
interface Gesto {der?: Brazo; izq?: Brazo}
const GESTOS: Llave<Gesto>[] = [
  [0, {}], [3.5, {izq: {m: LATA, mano: 'puno'}}, 0.32], [3.9, {izq: {l: [-120, 230, 640], mano: 'puno'}}, 0.3], [4.35, {izq: {l: [-120, 230, 640], mano: 'puno'}}, 0.1],
  [4.7, {izq: {l: [-40, 225, 775], mano: 'puno'}}, 0.28], [5.5, {izq: {l: [-40, 172, 813], mano: 'puno'}}, 0.5], [5.8, {izq: {l: [-130, 230, 560], mano: 'puno'}}, 0.25],
  [6.1, {izq: {l: [-190, 120, 480], mano: 'puno'}}, 0.22], [6.27, {izq: {l: [-190, -120, 960], mano: 'puno'}}, 0.16], [6.45, {izq: {l: [-200, -90, 940], mano: 'cuelga'}}, 0.1], [6.8, {}, 0.3],
  [9.0, {}, 0.1], [9.18, {der: {l: [0, 0, 0], mano: 'palma'}, izq: {l: [0, 0, 0], mano: 'palma'}}, 0.22], [10.95, {der: {l: [0, 0, 0], mano: 'palma'}, izq: {l: [0, 0, 0], mano: 'palma'}}, 0.1], [11.2, {}, 0.22],
  [15.0, {}], [15.3, {der: {l: [165, 280, 548], mano: 'cuelga'}, izq: {l: [-165, 280, 548], mano: 'cuelga'}}, 0.28], [15.7, {der: {l: [262, 40, 1000], mano: 'senala'}, izq: {l: [-165, 280, 548], mano: 'cuelga'}}, 0.22], [15.88, {der: {l: [262, 40, 1000], mano: 'senala'}, izq: {l: [-165, 280, 548], mano: 'cuelga'}}, 0.1],
  [16.0, {der: {l: [60, 285, 548], mano: 'senala'}, izq: {l: [-165, 280, 548], mano: 'cuelga'}}, 0.08],
];

const heroe = (t0: number): Postura => {
  const t = Math.floor(t0 * 15 + 1e-6) / 15;   // brazos, cabeza y tronco: 15 dibujos por segundo; los pies van con el piso
  const c = camina(t0);
  const p: Postura = {x: c.x, y: 0, z: c.z, rumbo: pista(RUMBO, t), cara: pista(CARA, t), cabeza: pista(CABEZA, t), dist: c.dist, anda: c.anda, frente: pista(FRENTE, t), lado: 0, baja: 0, der: {}, izq: {}, cierra: 0};
  if (p.rumbo > 359) p.rumbo = 0;
  if (p.cara! > 359) p.cara = 0;
  // empuja: pasos cortos, y al principio los pies se barren sin avanzar
  if (t0 > 9.05 && t0 < 9.5) { p.anda = 0.62; p.dist += Math.sin((t0 - 9.05) * 26) * 60 + 90; }
  if (t0 >= 9.5 && t0 < 11) p.anda = Math.min(p.anda, 0.9);
  if (t0 >= T_ESC && t0 < 13.72) {
    const [a, b] = [pisada(t0, 0), pisada(t0, 1)];
    if (t0 < 13.3) { p.pies = [a, b]; p.anda = 0; [p.x, p.z] = [ESC_X, (a[2] + b[2]) / 2]; p.y = Math.min(a[1], b[1]) + Math.abs(a[1] - b[1]) * 0.42; p.lado = 3.5 * Math.sin((t0 - T_ESC) / CADA * Math.PI); }
  }
  if (t0 >= 13.3) p.y = TARIMA.y;
  // brazos: del gesto anterior al nuevo
  let [ant, act, u]: [Gesto, Gesto, number] = [GESTOS[0][1], GESTOS[0][1], 1];
  for (const [tk, q, d = 0.25] of GESTOS) { if (t <= tk - d) break; ant = act; act = q; u = cl((t - tk + d) / d); }
  const k = u >= 1 ? 1 : suave(u);
  const a = p.rumbo * Math.PI / 180;
  const punto = (l: P3): P3 => [p.x - Math.cos(a) * l[0] + Math.sin(a) * l[1], p.y + l[2], p.z - Math.sin(a) * l[0] - Math.cos(a) * l[1]];
  const una = (q: Brazo | undefined, s: 1 | -1): P3 => !q ? punto([s * 146, 24, 432]) : q.mano === 'palma' ? [cajaX(t0) - 52, 520 + s * 14, 2350 - s * -46] : q.m ?? punto(q.l!);
  for (const s of ['der', 'izq'] as const) {
    if (!ant[s] && !act[s]) continue;
    const [q0, q1] = [una(ant[s], s === 'der' ? 1 : -1), una(act[s], s === 'der' ? 1 : -1)];
    const mano = (k > 0.45 ? act[s] : ant[s])?.mano;
    p[s] = {m: [mezcla(q0[0], q1[0], k), mezcla(q0[1], q1[1], k), mezcla(q0[2], q1[2], k)], mano, giro: mano === 'palma' ? -62 : undefined};
  }
  // baila detrás de la mesa: una pose por tiempo
  if (t0 >= DROP_F + 0.5) {
    const b = Math.floor((t0 - DROP_F) * 2 + 1e-6);
    const v = (t0 - DROP_F) * 2 - b;
    const cae = Math.exp(-v * 5);
    const s = b % 2 ? 1 : -1;
    p.baja = 46 * cae + 6;
    p.lado = s * (5.5 - 3 * cae);
    p.cabeza = s * 3;
    p.cara = b % 4 === 1 ? 40 : b % 4 === 3 ? 320 : 0;
    const arriba = (Math.floor(b / 4) % 2 ? 'izq' : 'der') as 'der' | 'izq';
    const abajo = arriba === 'der' ? 'izq' : 'der';
    const sg = arriba === 'der' ? 1 : -1;
    p[arriba] = {l: [sg * (310 + 20 * s), 60, 985 - 110 * cae], mano: 'puno'};
    p[abajo] = {l: [-sg * 165, 280, 548 + p.baja * 0.2 + (b % 2 ? 26 * (1 - cae) : 0)], mano: 'cuelga'};
  } else if (t0 >= DROP_F) p.baja = 34 * Math.exp(-(t0 - DROP_F) * 9);
  p.cierra = parpadea(t, 3) || (t > 6.72 && t < 6.88) || (t > 4.75 && t < 5.5) || (t > 15.4 && t < 15.5) ? 1 : 0;
  if (t > 3.95 && t < 4.4) p.mira = [0, 20];
  if (t > 8.95 && t < 9.05) p.mira = [0, 16];
  p.cola = Math.sin(t * Math.PI * 2 - 0.9) * (0.35 + 0.65 * p.anda) * 0.45 + (t0 >= DROP_F ? 0.4 * Math.sin(t * Math.PI * 2) : 0);
  if (t0 >= 3.5 && t0 < 6.27) p.trae = {en: 'izq', svg: lata(0, -34), giro: pista([[0, 0], [4.72, 42, 0.25], [5.45, 78, 0.5], [5.8, 0, 0.25], [6.27, 60, 0.15]], t)};
  return p;
};

/* ------------------------------------------------ utilería */
const r0 = (x: number, y: number, w: number, h: number, c: string, ln = 0, rx = 0, extra = '') => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${n(rx)}" fill="${c}"${ln ? ` stroke="${TINTA}" stroke-width="${n(ln)}"` : ''} ${extra}/>`;
const tr = (d: string, w: number, c = TINTA) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${n(w)}" stroke-linecap="round" stroke-linejoin="round"/>`;
/** lata centrada en (x, y), de pie; girada para quedar parada cuando el antebrazo apunta a la derecha */
const lata = (x: number, y: number, a = 0) => g(`translate(${x} ${y}) rotate(${a}) scale(1.32)`, r0(-31, -56, 62, 112, '#c9d2dc', 6.5, 9) + r0(-31, -30, 62, 62, '#e0553f', 6.5) + tr('M-14 0L-4 -12L6 6L16 -6', 6, '#f7efe0'));
/** línea de las cosas: delgada, pero nunca se pierde a lo lejos */
const ln = (s: number) => cl(6.5 * s, 2.4, 6.5);

const TROZO = {pasto: '#4f7a68', pasto2: '#466f60', tierra: '#c79a63', tierra2: '#b58650'};
type Cosa = {z: number; s: string};

const piso3 = (c: Cam, pts: [number, number, number?][], col: string, w = 0) => {
  // recorta lo que queda detrás de la cámara
  const cerca = c.z + 130;
  const q: [number, number, number][] = [];
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % pts.length];
    if (a[1] >= cerca) q.push([a[0], a[1], a[2] ?? 0]);
    if ((a[1] >= cerca) !== (b[1] >= cerca)) { const u = (cerca - a[1]) / (b[1] - a[1]); q.push([mezcla(a[0], b[0], u), cerca, mezcla(a[2] ?? 0, b[2] ?? 0, u)]); }
  });
  if (q.length < 3) return '';
  return pol(q.map((v) => proy(c, [v[0], v[2], v[1]]).slice(0, 2)), col, w);
};
const caja3 = (c: Cam, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, col: [string, string, string]) => {
  if (z0 - c.z < 200) return '';
  const w = ln(proy(c, [0, 0, z0])[2]);
  const q = (...l: P3[]) => l.map((v) => proy(c, v).slice(0, 2));
  let s = '';
  if (c.y > y1) s += pol(q([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]), col[1], w);
  if (c.x < x0) s += pol(q([x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]), col[2], w);
  if (c.x > x1) s += pol(q([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]), col[2], w);
  return s + pol(q([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]), col[0], w);
};
/** dibujo plano parado en (x, y, z), en unidades del mundo con y hacia abajo */
const parado = (c: Cam, x: number, y: number, z: number, f: (w: number) => string) => {
  const d = z - c.z;
  if (d < 260) return '';
  const [X, Y, s] = proy(c, [x, y, z]);
  if (X < -1900 * s - 300 || X > 1080 + 1900 * s + 300) return '';
  return g(`translate(${n(X)} ${n(Y)}) scale(${Math.round(s * 1e4) / 1e4})`, f(ln(s) / s));
};

const palmera = (w: number, k: number) => {
  let s = pol([[-34, 0], [-16 + k * 30, -900], [18 + k * 30, -900], [40, 0]], '#7d5a4e', w);
  for (let i = 1; i < 7; i++) s += tr(`M${n(-30 + i * 2 + k * i * 4)} ${-i * 125}q30 22 58 0`, w * 0.8);
  const [x, y] = [k * 30, -900];
  for (const [a, l] of [[-172, 330], [-20, 330], [-140, 360], [-45, 360], [-95, 300]]) {
    const q = (a + 6 * Math.sin(k * 9 + a)) * Math.PI / 180;
    const [ex, ey] = [x + Math.cos(q) * l, y + Math.sin(q) * l * 0.62 + 90];
    const [mx, my] = [x + Math.cos(q) * l * 0.55, y + Math.sin(q) * l * 0.9 - 70];
    s += `<path d="M${n(x)} ${n(y)}Q${n(mx)} ${n(my - 55)} ${n(ex)} ${n(ey)}Q${n(mx)} ${n(my + 50)} ${n(x)} ${n(y)}Z" fill="#3e8a72" stroke="${TINTA}" stroke-width="${n(w)}" stroke-linejoin="round"/>`;
  }
  return s;
};
const carpa = (w: number, a: string, b: string) => pol([[-330, 0], [0, -470], [330, 0]], a, w) + pol([[-110, 0], [0, -470], [110, 0]], b, w) + pol([[-52, 0], [0, -230], [52, 0]], '#2a2146', w);
const foco3 = (x: number, y: number, c: string, w: number) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(w * 2.3)}" fill="${c}" stroke="${TINTA}" stroke-width="${n(w * 0.7)}"/>`;

const puesto = (c: Cam, t: number, src: Src, id: string): Cosa[] => {
  const {x0, x1, z, h} = PUESTO;
  const d = F.taquero;
  const mira: [number, number] = t > 1.5 && t < 9 ? [cl((camina(t).x + 480) / 60, -9, 9), 0] : [0, 0];
  const s = proy(c, [x1, h, z])[2];
  const tq = Math.floor(t * 15) / 15;
  const w = ln(s);
  if (z - c.z < 260) return [];
  const poste = (x: number, zz: number) => { const [a, b] = [proy(c, [x, 0, zz]), proy(c, [x, 1640, zz])]; return tr(`M${n(a[0])} ${n(a[1])}L${n(b[0])} ${n(b[1])}`, w + 16 * a[2]) + tr(`M${n(a[0])} ${n(a[1])}L${n(b[0])} ${n(b[1])}`, 16 * a[2], '#a59cc6'); };
  const toldo = () => {
    let o = '';
    for (let i = 0; i < 8; i++) {
      const [a, b] = [mezcla(x0 - 70, x1 + 70, i / 8), mezcla(x0 - 70, x1 + 70, (i + 1) / 8)];
      const q = [proy(c, [a, 1780, z + 420]), proy(c, [b, 1780, z + 420]), proy(c, [b, 1560, z - 170]), proy(c, [a, 1560, z - 170])];
      o += pol(q.map((v) => v.slice(0, 2)), i % 2 ? '#f1e6cf' : '#d8514a', w);
      const [l, m] = [q[3], q[2]];
      o += `<path d="M${n(l[0])} ${n(l[1])}V${n(l[1] + 34 * l[2])}Q${n((l[0] + m[0]) / 2)} ${n(l[1] + 86 * l[2])} ${n(m[0])} ${n(m[1] + 34 * m[2])}V${n(m[1])}Z" fill="${i % 2 ? '#f1e6cf' : '#d8514a'}" stroke="${TINTA}" stroke-width="${n(w)}" stroke-linejoin="round"/>`;
    }
    return o;
  };
  const sobre = parado(c, 0, h, z + 60, (q) => {
    // trompo, salsas y latas
    let o = tr('M-820 0V-330', q * 1.6) + pol([[-905, -40], [-735, -40], [-770, -270], [-870, -270]], '#b4532f', q) + tr('M-893 -90Q-820 -66 -747 -92M-884 -150Q-820 -128 -757 -152M-877 -208Q-820 -190 -763 -210', q * 0.8) + `<ellipse cx="-820" cy="-292" rx="46" ry="34" fill="#efb93f" stroke="${TINTA}" stroke-width="${n(q)}"/>` + pol([[-846, -318], [-856, -372], [-826, -340], [-818, -386], [-808, -340], [-780, -372], [-794, -318]], '#3e8a72', q) + r0(-930, -40, 220, 40, '#8f879f', q);
    o += r0(-260, -74, 62, 74, '#3e8a72', q, 8) + r0(-190, -74, 62, 74, '#d8514a', q, 8);
    return o;
  }) + parado(c, LATA[0], h, LATA[2], () => (t < 3.5 ? lata(0, -74) : '')) + (t < 99 ? parado(c, -330, h, z + 40, () => lata(0, -74) + lata(-92, -74) + lata(-46, -222)) : '');
  return [
    {z: z + 430, s: poste(x0, z + 400) + poste(x1, z + 400)},
    {z: z + 300, s: parado(c, -500, 0, z + 300, () => { const vez = golpe(t - 3.62, 0.8); return cuerpo(d.w / 2, d.h - 3, 1.2, vez * (1 + 0.007 * Math.sin(tq * 2.1)), 0, imagen(src, 'taquero', d) + ojos(d, `${id}tq`, mira, parpadea(tq, 31))); })},
    {z: z + 40, s: caja3(c, x0, x1, 0, h, z, z + 230, ['#4c8f98', '#e6c79a', '#3b7480']) + sobre + (() => { const [a, b] = [proy(c, [x0 + 330, 360, z]), proy(c, [x0 + 640, 130, z])]; const [mx, my] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; const q = a[2]; return `<path d="M${n(mx - 150 * q)} ${n(my + 60 * q)}Q${n(mx)} ${n(my - 160 * q)} ${n(mx + 150 * q)} ${n(my + 60 * q)}Q${n(mx)} ${n(my + 10 * q)} ${n(mx - 150 * q)} ${n(my + 60 * q)}Z" fill="#efb93f" stroke="${TINTA}" stroke-width="${n(w)}"/>` + [[-60, -20], [0, -52], [60, -20]].map(([u, v]) => `<circle cx="${n(mx + u * q)}" cy="${n(my + v * q)}" r="${n(20 * q)}" fill="#6fae5a" stroke="${TINTA}" stroke-width="${n(w * 0.8)}"/>`).join(''); })()},
    {z: z - 20, s: poste(x0, z - 30) + poste(x1, z - 30) + toldo()},
  ];
};

const lanzada = (t: number): {p: P3; a: number} | null => {
  if (t < 6.27 || t > 6.8) return null;
  const u = (t - 6.27) / 0.5;
  const v = Math.min(1, u);
  return {p: [mezcla(215, BOTE.x, v), mezcla(980, BOTE.h - 20, v) + 900 * v * (1 - v), mezcla(1480, BOTE.z + 60, v)], a: 760 * v};
};
const bote = (c: Cam, t: number): string => {
  const u = t - 6.78;
  const brinca = u > 0 ? 9 * Math.exp(-u * 7) * Math.sin(u * 45) : 0;
  return parado(c, BOTE.x, 0, BOTE.z, (w) => g(`rotate(${n(brinca)})`, `<ellipse cx="0" cy="0" rx="150" ry="20" fill="#120d24" opacity=".5"/>` + pol([[-128, -BOTE.h], [128, -BOTE.h], [100, 0], [-100, 0]], '#7a6ca6', w) + tr('M-60 -290L-48 -30M0 -290V-30M60 -290L48 -30', w * 0.8) + r0(-146, -BOTE.h - 22, 292, 40, '#a59cc6', w, 12)));
};
const cajon = (c: Cam, t: number): string => {
  const x = cajaX(t);
  const {w: a, h, z, fondo} = CAJA;
  if (z - c.z < 260) return '';
  const q = ln(proy(c, [x, 0, z])[2]);
  const rueda = (xx: number) => { const [X, Y, s] = proy(c, [xx, 34, z + 20]); const g0 = x / 34; return `<circle cx="${n(X)}" cy="${n(Y)}" r="${n(36 * s)}" fill="#2f2749" stroke="${TINTA}" stroke-width="${n(q)}"/>` + tr(`M${n(X - Math.cos(g0) * 20 * s)} ${n(Y - Math.sin(g0) * 20 * s)}L${n(X + Math.cos(g0) * 20 * s)} ${n(Y + Math.sin(g0) * 20 * s)}`, q, '#a59cc6'); };
  const [X, Y, s] = proy(c, [x + a / 2, 66 + (h - 66) / 2, z]);
  const [w2, h2] = [a / 2, (h - 66) / 2];
  const cara = g(`translate(${n(X)} ${n(Y)}) scale(${n(s * 1000) / 1000})`, (() => { const k = q / s; return r0(-w2, -h2, a, 34, '#b9b2cc', k) + r0(-w2, h2 - 34, a, 34, '#b9b2cc', k) + [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([i, j]) => r0(i < 0 ? -w2 : w2 - 62, j < 0 ? -h2 : h2 - 62, 62, 62, '#d8d4e2', k, 10)).join('') + tr(`M0 ${-h2 + 34}V${h2 - 34}`, k) + r0(-36, -34, 72, 68, '#d8d4e2', k, 8) + tr('M-12 0H12', k); })());
  return rueda(x + 60) + rueda(x + a - 60) + caja3(c, x, x + a, 66, h, z, z + fondo, ['#4a4468', '#6a6290', '#3a3456']) + cara;
};

/** gente de la escena: un dibujo cada quien, siguen al DJ con la mirada */
const GENTE: [string, number, number, number][] = [['veterano', -480, -120, 1.15], ['alpaca', 1010, -120, 1.12], ['turista', 1470, 2760, 1.12], ['sonidista', 2050, 2860, 1.15], ['abuela', -1150, 2650, 1.1], ['cono', -620, 2820, 1.1], ['caracol', 2350, 1500, 1.12]];
const gente = (c: Cam, t0: number, src: Src, id: string): Cosa[] => GENTE.map(([q, x, z, e], k) => {
  const t = Math.floor(t0 * 15 + 1e-6) / 15;
  const d = F[q];
  const h = camina(t0);
  const b = (t0 * 2 + k * 0.05) % 1;
  const sy = t0 >= DROP_F ? 1 - 0.05 * Math.pow(1 - b, 3) + 0.03 * Math.sin(b * Math.PI) : 1 + 0.007 * Math.sin(t * (1.9 + azar(k) * 0.8) + k * 2);
  const v = x > h.x ? -1 : 1;
  const m = cl(Math.abs(h.x - x) / 70, 0, 9);
  return {z, s: parado(c, x, 0, z, () => `<ellipse cx="0" cy="0" rx="${n(d.w * 0.42)}" ry="24" fill="#120d24" opacity=".5"/>` + g(`scale(${v} 1)`, cuerpo(d.w / 2, d.h - 3, e, sy, t0 >= DROP_F ? 2 * Math.sin(t0 * Math.PI * 2 + k) : 0, imagen(src, q, d) + ojos(d, `${id}${q}`, [m, 0], parpadea(t, k + 20)))))};
});

/* ------------------------------------------------ escenario */
const escenario = (c: Cam, t: number): string => {
  const on = t >= DROP_F;
  const col = on ? luz(t, DROP_F) : '#6a5f96';
  const late = on ? Math.pow(1 - ((t * 2) % 1), 2) : 0;
  const y = TARIMA.y;
  let s = '';
  // sol de tablas al fondo, se prende por anillos
  s += parado(c, 0, y, 4950, (w) => {
    let o = '';
    const an = ['#ff5fa8', '#ffb52e', '#38d6c4', '#f1e6cf'];
    for (let i = 0; i < 18; i++) { const [a, b] = [Math.PI * i / 18, Math.PI * (i + 1) / 18]; if (i % 2) continue; const R = 1980 + 90 * late; o += pol([[-Math.cos(a) * 1300, -Math.sin(a) * 1300], [-Math.cos(a) * R, -Math.sin(a) * R], [-Math.cos(b) * R, -Math.sin(b) * R], [-Math.cos(b) * 1300, -Math.sin(b) * 1300]], on ? col : '#5d5288', w); }
    [1380, 1080, 780, 480].forEach((R, i) => { const k = on ? an[(i + Math.floor((t - DROP_F) * 2 + 1e-6)) % 4] : ['#6d6199', '#5d5288', '#6d6199', '#7a6ca6'][i]; o += `<path d="M${-R} 0A${R} ${R} 0 0 1 ${R} 0Z" fill="${k}" stroke="${TINTA}" stroke-width="${n(w)}"/>`; });
    return o;
  });
  // tarima
  s += piso3(c, [[-1900, TARIMA.z, y], [1900, TARIMA.z, y], [1900, 4950, y], [-1900, 4950, y]], on ? '#a08fc6' : '#8a7db4', 4);
  const [a, b, f] = [proy(c, [-1900, y, TARIMA.z]), proy(c, [1900, 0, TARIMA.z]), proy(c, [0, 0, TARIMA.z])[2]];
  s += r0(a[0], a[1], b[0] - a[0], b[1] - a[1], '#5a4a86', ln(f));
  for (let i = 1; i < 19; i++) { const X = mezcla(a[0], b[0], i / 19); s += tr(`M${n(X)} ${n(a[1])}V${n(b[1])}`, ln(f) * 0.7, '#46396c'); }
  s += r0(a[0], a[1], b[0] - a[0], 44 * f, '#b9aee0', ln(f));
  // escalera
  for (let k = 4; k >= 0; k--) s += caja3(c, ESC_X - 205, ESC_X + 205, 0, ALTO * (k + 1), ESC_Z + HUELLA * k, ESC_Z + HUELLA * (k + 1), k % 2 ? ['#9a6b4b', '#cf9d6c', '#7b5238'] : ['#a37350', '#d8a674', '#7b5238']);
  return s;
};
const bocinas = (c: Cam, x: number, t: number): string => {
  const late = t >= DROP_F ? Math.pow(1 - ((t * 2) % 1), 3) : 0;
  let s = '';
  for (const [y0, y1] of [[475, 1175], [1175, 1875]]) {
    s += caja3(c, x - 290, x + 290, y0, y1, 3560, 3960, ['#3a3358', '#5a5080', '#2c2647']);
    s += parado(c, x, (y0 + y1) / 2, 3560, (w) => `<circle cx="0" cy="110" r="${n(185 + 14 * late)}" fill="#5a5080" stroke="${TINTA}" stroke-width="${n(w)}"/><circle cx="0" cy="110" r="${n(105 + 16 * late)}" fill="#2c2647" stroke="${TINTA}" stroke-width="${n(w)}"/><circle cx="0" cy="-205" r="82" fill="#5a5080" stroke="${TINTA}" stroke-width="${n(w)}"/><circle cx="0" cy="-205" r="32" fill="#2c2647" stroke="${TINTA}" stroke-width="${n(w)}"/>`);
  }
  return s;
};
const mesa = (c: Cam, t: number): string => {
  const on = t >= DROP_F;
  const {x, z, h, w: a, fondo} = MESA;
  const y = TARIMA.y;
  const gira = t * 200;
  const plato = (xx: number) => { const [X, Y, s] = proy(c, [xx, y + h + 6, z + fondo / 2]); const k = ln(s); return `<g transform="translate(${n(X)} ${n(Y)}) scale(1 .3)"><circle r="${n(118 * s)}" fill="#2c2647" stroke="${TINTA}" stroke-width="${n(k * 1.4)}"/><circle r="${n(44 * s)}" fill="${on ? '#ffb52e' : '#a59cc6'}" stroke="${TINTA}" stroke-width="${n(k)}"/>` + (on ? tr(`M0 0L${n(Math.cos(gira) * 100 * s)} ${n(Math.sin(gira) * 100 * s)}`, k, '#a59cc6') : '') + '</g>'; };
  const boton = (() => { const [X, Y, s] = proy(c, [x - 40, y + h, z + 120]); const d = on ? 6 : 22; return r0(X - 34 * s, Y - d * s, 68 * s, d * s + 3, on ? '#ff5fa8' : '#e0553f', ln(s), 6 * s); })();
  return caja3(c, x - a / 2, x + a / 2, y, y + h, z, z + fondo, ['#c9577f', '#6a6290', '#8c3a58']) + plato(x - 290) + plato(x + 290) + boton
    + parado(c, x, y + h / 2, z, (w) => { let o = ''; for (let i = 0; i < 6; i++) o += pol([[-a / 2 + i * a / 6, -h / 2], [-a / 2 + (i + 1) * a / 6, -h / 2], [-a / 2 + (i + 0.5) * a / 6, -h / 2 + 130]], i % 2 ? '#ffb52e' : '#38b6a6', w); return o + `<circle cx="0" cy="70" r="92" fill="#f1e6cf" stroke="${TINTA}" stroke-width="${n(w)}"/>` + tr('M-58 70Q-38 20 -18 70T22 70T62 70', w * 1.4); });
};
/** la gente llega de abajo cuando ya hay música: siluetas de espaldas a la cámara */
/** quién, x, fila (0 atrás, 1 adelante), cuándo salta (en golpes), a qué altura le llega la cabeza */
const PUBLICO: [string, number, 0 | 1, number, number][] = [['gallo', -650, 0, 1, 1010], ['alpaca', -335, 0, 0, 985], ['contador', -10, 0, 1.5, 950], ['gotico', 300, 0, 0.5, 990], ['flamenca', 620, 0, 1.25, 1010], ['murcielago', -350, 1, 2, 1050], ['hielo', 30, 1, 2.5, 960], ['puercoespin', 380, 1, 3, 1030]];
const publico = (c: Cam, t: number, src: Src, id: string): Cosa[] => (t < DROP_F ? [] : PUBLICO.map(([q, x, fila, r, alto], k) => {
  const u = cl((t - DROP_F - 0.5 - r * 0.25) / 0.4);
  const d = F[q];
  const b = (t * 2 + k * 0.04) % 1;
  const e = Math.min(1.15, (fila ? 400 : 440) / d.w);   // que quepan sin volverse una sola mancha
  const y = alto - d.h * e - 900 * Math.exp(-u * 5) * Math.cos(u * 5) + 60 * Math.sin(b * Math.PI);
  const z = fila ? 900 : 1650;
  return {z, s: u <= 0 ? '' : parado(c, x, y, z, () => g(`rotate(${n(3 * Math.sin(t * Math.PI * 2 + k * 2))})" filter="url(#${id}sil${fila})`, g(`scale(${n(e * 100) / 100}) translate(${-d.w / 2} ${-d.h})`, imagen(src, q, d))))};
}));

/* ------------------------------------------------ mundo */
const curva = (p: [number, number][]) => p.slice(0, -1).flatMap((b, i) => {
  const [a, d, e] = [p[Math.max(0, i - 1)], p[i + 1], p[Math.min(p.length - 1, i + 2)]];
  return Array.from({length: 8}, (_, k) => { const u = k / 8; const f = (j: 0 | 1) => 0.5 * (2 * b[j] + (d[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * u * u + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * u * u * u); return [f(0), f(1)] as [number, number]; });
}).concat([p[p.length - 1]]);
const suelo = (c: Cam): string => {
  let s = r0(-50, c.hor, 1180, 2300 - c.hor, TROZO.pasto);
  for (let i = -6; i < 14; i += 2) s += piso3(c, [[-9000, i * 900], [9000, i * 900], [9000, i * 900 + 900], [-9000, i * 900 + 900]], TROZO.pasto2);
  const L: [number, number][] = [[-20, -4200], [40, -1200], [120, 200], [-520, 1080], [-520, 1560], [180, 1900], [420, 2300], [560, 2560]];
  const R: [number, number][] = [[1160, 2560], [1080, 2100], [820, 1500], [820, 200], [820, -1200], [860, -4200]];
  s += piso3(c, [...curva(L), ...curva(R)], TROZO.tierra, 5);
  for (let i = 0; i < 70; i++) {
    const [x, z] = [120 + azar(i) * 620, -2600 + azar(i + 200) * 4900];
    if (z - c.z < 300) continue;
    const [X, Y, k] = proy(c, [x, 0, z]);
    s += `<ellipse cx="${n(X)}" cy="${n(Y)}" rx="${n((14 + azar(i + 9) * 24) * k)}" ry="${n(8 * k)}" fill="${TROZO.tierra2}"/>`;
  }
  return s;
};
const matas = (c: Cam): Cosa[] => Array.from({length: 46}, (_, i) => {
  const lado = i % 2 ? 1 : -1;
  const [x, z] = [lado > 0 ? 960 + azar(i) * 1900 : -140 - azar(i) * 2100, -2300 + azar(i + 50) * 5200];
  if (lado > 0 && z > 2200 && x < 1500) return {z, s: ''};
  return {z, s: parado(c, x, 0, z, (w) => pol([[-60, 0], [-78, -74], [-34, -30], [-16, -112], [10, -34], [52, -92], [44, 0]], i % 3 ? '#3e8a72' : '#57a07c', w))};
});
const POSTES = [-1500, -200, 1100, 2350];
const guirnaldas = (c: Cam, t: number): Cosa[] => {
  const o: Cosa[] = [];
  for (const x of [-760, 1430]) POSTES.forEach((z, i) => {
    o.push({z, s: parado(c, x, 0, z, (w) => r0(-22, -2050, 44, 2050, '#7d5a4e', w))});
    const z1 = POSTES[i + 1];
    if (z1 === undefined) return;
    let s = '';
    const pts = Array.from({length: 13}, (_, k) => { const u = k / 12; return [x, 2030 - 1100 * u * (1 - u), mezcla(z, z1, u)] as P3; }).filter((q) => q[2] - c.z > 350);
    if (pts.length < 2) return;
    s += tr(`M${pts.map((q) => proy(c, q).slice(0, 2).map(n).join(' ')).join('L')}`, 3.5);
    pts.forEach((q, k) => { const [X, Y, e] = proy(c, q); if (k % 2) s += foco3(X, Y + 22 * e, t >= DROP_F ? ['#ff5fa8', '#ffb52e', '#38d6c4'][(k + Math.floor(t * 2)) % 3] : '#ffd98a', cl(9 * e, 2, 11)); });
    o.push({z: (z + z1) / 2, s});
  });
  return o;
};
const cielo = (c: Cam): string => {
  let s = r0(-50, -50, 1180, 2100, '#231d42');
  for (let i = 0; i < 34; i++) s += `<circle cx="${n(azar(i + 40) * 1080)}" cy="${n(30 + azar(i + 80) * 520)}" r="${n(2 + azar(i) * 2.4)}" fill="#cfc4f2"/>`;
  s += `<circle cx="800" cy="215" r="74" fill="#f1e6cf" stroke="${TINTA}" stroke-width="5"/><circle cx="778" cy="195" r="13" fill="#d9ccb0"/><circle cx="822" cy="239" r="19" fill="#d9ccb0"/>`;
  const cerro = (k: number, col: string, h: number, sem: number) => { let d = ''; for (let i = -2; i < 9; i++) { const x = i * 210 - c.x * k; d += `Q${n(x + 105)} ${n(c.hor - h * (1 + azar(i + sem)))} ${n(x + 210)} ${n(c.hor - 30)}`; } return `<path d="M${n(-420 - c.x * k)} ${n(c.hor - 30)}${d}V${n(c.hor + 60)}H-420Z" fill="${col}" stroke="${TINTA}" stroke-width="4"/>`; };
  return s + cerro(0.02, '#352c5c', 110, 3) + cerro(0.045, '#3f4a72', 60, 17);
};

/* ------------------------------------------------ cámara: [llega, tarda, x, atrás del DJ, alto, horizonte] */
type Toma = [number, number, number | 'sigue', number, number, number];
const TOMAS: Toma[] = [
  [0, 0, 'sigue', 2750, 1180, 720], [3.2, 0.9, 30, 2350, 1160, 700], [4.6, 0.5, -20, 1950, 1130, 730], [6.4, 0.45, 210, 2450, 1180, 700],
  [8.2, 1.2, 640, 2600, 1180, 700], [9.3, 0.5, 660, 2250, 1140, 700], [11.2, 0.7, 860, 2450, 1200, 700], [13.0, 1.4, 840, 2700, 1560, 700],
  [15.1, 1.7, 0, 2250, 1560, 790], [15.9, 0.6, 0, 1750, 1500, 830], [17.5, 1.2, 0, 4500, 1500, 880], [22, 4, 0, 4150, 1500, 890],
];
const camara = (t: number): Cam => {
  const h = (() => { let [x, z] = [0, 0]; for (let k = -4; k <= 4; k++) { const q = camina(Math.max(0, t + k * 0.05)); const e = t + k * 0.05; const zz = e > T_ESC && e < 13.3 ? mezcla(2420, 3420, (e - T_ESC) / (13.3 - T_ESC)) : q.z; x += q.x / 9; z += zz / 9; } return {x, z}; })();
  let v = [h.x, 2750, 1180, 720];
  for (const [tk, d, x, atras, y, hor] of TOMAS) { const u = d ? suave((t - tk + d) / d) : 1; if (u <= 0) break; const q = [x === 'sigue' ? h.x : x, atras, y, hor]; v = v.map((a, i) => mezcla(a, q[i], u)); }
  const late = t >= DROP_F ? 60 * Math.pow(1 - ((t * 2) % 1), 3) : 0;
  return {x: v[0], y: v[2], z: h.z - v[1] + late, hor: v[3], f: FOCO};
};

export function escenaFestival(t0: number, id: string, src: Src) {
  const t = cl(t0, 0, DURA_F - 0.001);
  const c = camara(t);
  const on = t >= DROP_F;
  const col = luz(t, DROP_F);
  const late = on ? Math.pow(1 - ((t * 2) % 1), 2) : 0;
  const p = heroe(t);
  const A = articulado(p, c, id, src);
  const [sx, sy, ss] = proy(c, [p.x, p.pies ? Math.min(p.pies[0][1], p.pies[1][1]) : p.y, p.z]);
  const sombra = `<ellipse cx="${n(sx)}" cy="${n(sy + 4 * ss)}" rx="${n(205 * ss)}" ry="${n(30 * ss)}" fill="#120d24" opacity=".5"/>`;
  const enMesa = t >= 15.1;
  const v = lanzada(t);
  const cosas: Cosa[] = [
    {z: 9000, s: escenario(c, t)},
    ...[[-2300, 5200, 0.6], [2250, 5400, -0.5], [-2700, 3600, -0.4], [2700, 3900, 0.7], [-1900, 1500, 0.5], [2100, 700, -0.6], [-1500, -500, -0.3]].map(([x, z, k]) => ({z, s: parado(c, x, 0, z, (w) => palmera(w, k * 2))})),
    ...([[-1950, 2500, '#efb93f', '#d8514a'], [2650, 2700, '#38b6a6', '#f1e6cf'], [2150, 1250, '#c9577f', '#efb93f'], [-2350, 700, '#38b6a6', '#c9577f']] as [number, number, string, string][]).map(([x, z, a, b]) => ({z, s: parado(c, x, 0, z, (w) => carpa(w, a, b))})),
    {z: 3900, s: bocinas(c, -1230, t) + bocinas(c, 1430, t)},
    ...(t < 15.2 ? puesto(c, t, src, id) : []), ...gente(c, t, src, id).filter((q) => t < 15.2 || q.z > 2000), ...matas(c), ...guirnaldas(c, t), ...publico(c, t, src, id),
    {z: BOTE.z, s: bote(c, t)},
    {z: CAJA.z + 60, s: cajon(c, t)},
    {z: p.pies ? 2400 : t > 8.7 && t < 11.45 ? 2160 : p.z, s: sombra + A.cuerpo + (enMesa ? '' : A.brazos)},
    {z: MESA.z, s: mesa(c, t) + (enMesa ? A.brazos : '')},
    // monitor y maceta en la orilla de la tarima: pasa por detrás
    {z: 3330, s: parado(c, 470, TARIMA.y, 3330, (w) => pol([[-150, 0], [150, 0], [120, -250], [-90, -250]], '#3a3358', w) + pol([[-118, -30], [118, -30], [94, -222], [-70, -222]], '#5a5080', w)) + parado(c, -560, TARIMA.y, 3330, (w) => pol([[-150, 0], [150, 0], [90, -250], [-120, -250]], '#3a3358', w) + pol([[-118, -30], [118, -30], [70, -222], [-94, -222]], '#5a5080', w))},
  ];
  if (v) { const [X, Y, s] = proy(c, v.p); cosas.push({z: v.p[2] + 20, s: g(`translate(${n(X)} ${n(Y)}) rotate(${n(v.a)}) scale(${n(s * 1000) / 1000})`, lata(0, 0))}); }
  cosas.sort((a, b) => b.z - a.z);
  // rayos detrás de todo lo que está en el escenario
  const rayos = on ? [-1500, -700, 700, 1500].map((x, i) => { const [X, Y, s] = proy(c, [x, 1500, 4900]); const a = 0.55 * Math.sin(t * 1.6 + i * 1.4); const w = 60 * s; const L = 2300; return pol([[X - w, Y], [X + w, Y], [X + w + Math.sin(a) * L + 170, Y - L], [X - w + Math.sin(a) * L - 170, Y - L]], ['#ff5fa8', '#38d6c4', '#ffb52e', '#ff5fa8'][(i + Math.floor(t * 2)) % 4], 0, `opacity="${n(0.3 + 0.2 * late)}"`); }).join('') : '';
  const cuenta = cosas.map((q) => q.s);
  const noche = `<rect x="-20" y="-20" width="1120" height="1960" fill="#6f63c4" opacity="${on ? 0.2 : 0.4}" style="mix-blend-mode:multiply"/>`;
  // silueta con filo de luz: la gente de espaldas al público, iluminada por el escenario
  const sil = ['#2b2350', '#17122e'].map((q, i) => `<filter id="${id}sil${i}" x="-10%" y="-10%" width="120%" height="120%"><feMorphology in="SourceAlpha" operator="dilate" radius="${i ? 5 : 4}" result="a"/><feFlood flood-color="${col}"/><feComposite in2="a" operator="in" result="b"/><feFlood flood-color="${q}"/><feComposite in2="SourceAlpha" operator="in" result="c"/><feMerge><feMergeNode in="b"/><feMergeNode in="c"/></feMerge></filter>`).join('');
  return (on ? `<defs>${sil}</defs>` : '') + cielo(c) + rayos + suelo(c) + (on ? r0(-50, c.hor, 1180, 1500, col, 0, 0, `opacity="${n(0.16 + 0.14 * late)}"`) : '') + cuenta.join('') + noche;
}

/** segundos en que un pie toca el piso, y si es la madera del escenario: los usa el sonido */
export const pasosFestival = (): [number, boolean][] => {
  const o: [number, boolean][] = [];
  let ant = -1;
  for (let t = 0; t < 15.2; t += 1 / 240) {
    const p = heroe(t);
    const k = Math.floor((p.dist / VUELTA_A) * 2);
    if (!p.pies && p.anda > 0.35 && k !== ant && ant >= 0) o.push([Math.round(t * 1000) / 1000, p.y > 1]);
    ant = k;
  }
  for (let j = 1; j < ESCALON.length - 1; j++) o.push([T_ESC + CADA * (j - 0.3), true]);
  return o.filter((q) => q[0] < 15.2).sort((a, b) => a[0] - b[0]);
};
