/**
 * «¿Tú eres de los que se van cuando prenden la luz?» (serie Zamna en Tulum, 2 de enero). 45 s a 128 BPM, voz solo en off: nadie mueve la boca.
 * El elenco interpreta la historia: garza = el filósofo, caracol = DJ Alfredo, señora del baño + taquero + sonidista = los empleados,
 * turista, contador, gallo, flamenca y el tlacuache = los que ya se iban, paloma = la puerta.
 * Lugares pintados y separados en capas (fondosAmnesia.ts): el patio de Ibiza de día y de noche, su cabina de cerca, el camino de afuera y el festival
 * en la selva. Cada toma dice dónde está, qué cámara usa y quién actúa.
 */
import {FOCO, proy, type Cam, type P3} from './articulado';
import {CAB, D, F, PIES, TINTA, cl, cuerpo, g, golpe, imagen, luz, mezcla, n, ojos, parpadea, pol, suave, type Dato, type Src} from './caricatura';
import {GANCHO, MANO, PIESP, PX, PZ, TAMP, cadenaCon, posteBajo, pulseras} from './caricaturaEntrada';
import {CERCA, TAM, VUELTA, azar, foco3, parado, r0, tr, type Cosa} from './caricaturaFestival';
import {BARDA_C, CASA_D, CASA_N, TARIMA_T, brillo, claro, cosa, lejos, losetas, marco, plano, rayo, tierra, type Plano} from './fondosAmnesia';
import AC from './actuaAmnesia.json';
import K from './caracol.json';
import G from './garza.json';
import P from './paloma.json';

type Hoja = Record<string, Dato>;
const [Q, KA, GA] = [P, K, G].map((q) => q as unknown as Hoja);
/** actuaciones de 24 dibujos (scripts/hojas-24.py): «baile-7» es el dibujo 7 de esa acción; todos pisan en el mismo punto */
const A24 = AC as unknown as Record<string, Dato & {piso: number}>;
const E24: Record<string, number> = {baile: 1.4};
export const DURA_Z = 45 - 2.09375;   // en el video son 45 s justos: 24 compases a 128 (ver SOLO)
/** la luz se prende; la gente se mete y entra la música */
export const [T_LUZ, T_DROP] = [1.65, 26.5];
/** el letrero se cae cuando la voz dice «olvidan» */
const T_CAE = 14.5;
const PULSO = 60 / 128;
/** el drop: sale el DJ tocando y tiene un compás para él solo, sin voz. En segundos del video: entra en el golpe 39 y dura 4 golpes; de ahí en adelante TOMAS y la voz corren `corre` segundos después */
export const SOLO = {entra: 39 * PULSO, dura: 4 * PULSO, corre: 2.09375};
/** golpes de la música en el tiempo de TOMAS */
const golpes = (t: number) => (t < 18 ? t : t + SOLO.corre) / PULSO;

/* ------------------------------------------------ quien sea del elenco, en el dibujo que toque */
interface Act {
  /** hoja: t tlacuache, p paloma, g garza, k caracol, f un solo dibujo */
  h: 't' | 'p' | 'g' | 'k' | 'f' | 'a'; k: string; x: number; z: number; y?: number; v?: 1 | -1;
  /** segundos desde que entró el dibujo, y qué tanto rebota */
  u?: number; f?: number;
  e?: number; sy?: number; giro?: number; salto?: number; mira?: [number, number]; cierra?: number;
  /** cosas que lleva, en px del dibujo: detrás o delante de él */
  tras?: string; sobre?: string;
  sombra?: number;
  /** filo de luz a la izquierda, en px del dibujo */
  filo?: number;
}
const RUTA = {t: 'tlacuache/', p: 'paloma/', g: 'garza/', k: 'caracol/', f: '', a: 'actua/'};
const PIES_T: Record<string, number> = {...PIES, escucha: 412, explica: 405};
const PIES_P: Record<string, number> = {...PIESP, lista: 429, pasa: 462};
/** ojos del caracol en cada dibujo: solo para parpadear */
const OJOS_K: Record<string, [number, number][]> = {'mezcla-1': [[524, 146], [658, 146]], disco: [[527, 146], [660, 146]], encoge: [[589, 92], [448, 94]], una: [[596, 87], [462, 90]]};
const medidas = (a: Act): [Dato, number, number, number] => {
  if (a.h === 'f') { const d = F[a.k]; return [d, d.w / 2, d.h - 3, a.e ?? 1.12]; }
  const hoja = a.k.split('-')[0];
  if (a.h === 'a') { const d = A24[a.k]; return [d, d.cx!, d.piso, E24[hoja] * (a.e ?? 1)]; }
  if (a.h === 't') { const d = D[a.k]; return [d, hoja === 'camina' ? CAB[+a.k.split('-')[1] - 1] : d.cx ?? PIES_T[a.k], d.y1!, TAM[hoja] ?? 1.265]; }
  if (a.h === 'p') { const d = Q[a.k]; return [d, d.cx ?? PIES_P[a.k] ?? (d.x0! + d.x1!) / 2, d.y1!, TAMP[hoja] ?? 1.266]; }
  const d = (a.h === 'g' ? GA : KA)[a.k];
  return [d, d.cx!, d.y1!, a.e ?? (a.h === 'g' ? 1.2 : 1.36)];
};
const actua = (c: Cam, t0: number, id: string, src: Src, a: Act, i: number): Cosa => {
  const t = a.h === 'a' ? t0 : Math.floor(t0 * 15 + 1e-6) / 15;
  const [d, cx, piso, e] = medidas(a);
  const [X, Y, k] = proy(c, [a.x, a.y ?? 0, a.z]);
  if (a.z - c.z < 260 || X < -900 * k - 200 || X > 1280 + 900 * k) return {z: a.z, s: ''};
  const cierra = a.cierra ?? parpadea(t, i * 7 + a.k.length);
  let s = (a.tras ?? '') + imagen(src, RUTA[a.h] + a.k, d);
  if (a.h === 't') s += pulseras(a.k, 0);
  if (a.h === 'k' && cierra && OJOS_K[a.k]) s += OJOS_K[a.k].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="58" fill="#c79b7a"/>` + tr(`M${x - 58} ${y + 14}Q${x} ${y + 42} ${x + 58} ${y + 14}`, 10)).join('');
  s += (a.h === 'k' ? '' : ojos(d, `${id}o${i}`, a.mira ?? [0, 0], cierra)) + (a.sobre ?? '');
  const sy = (a.sy ?? 1) * (a.u === undefined ? 1 : golpe(a.u, a.f ?? 0.7)) * (1 + 0.006 * Math.sin(t * (1.9 + azar(i) * 0.8) + i * 2));
  const v = a.v ?? 1;
  return {z: a.z, s: (a.sombra === 0 ? '' : `<ellipse cx="${n(X)}" cy="${n(Y + 4 * k)}" rx="${n((a.sombra ?? 215) * k)}" ry="${n(28 * k)}" fill="#120d24" opacity=".5"/>`)
    + g(`translate(${n(X)} ${n(Y - (a.salto ?? 0) * k)}) rotate(${n(a.giro ?? 0)}) scale(${Math.round(v * k * 1e4) / 1e4} ${Math.round(k * 1e4) / 1e4})`, cuerpo(cx, piso, e, sy, 0, a.filo ? `<g style="filter:drop-shadow(${-a.filo}px 0 0 #ffd98a)">${s}</g>` : s))};
};
/** el dibujo que toca según el segundo: [desde, dibujo, …] */
const toca = <T extends [number, string, ...unknown[]]>(l: T[], t: number) => l.reduce((a, q) => (t >= q[0] ? q : a));
/** baile de cuatro dibujos a un golpe cada uno; nunca el de la boca abierta */
const BAILE = ['baila-1', 'baila-2', 'baila-3', 'baila-2'];
const baila = (t: number, sin = 0): Pick<Act, 'k' | 'u' | 'f'> => { const q = golpes(t), b = Math.floor(q + 1e-5); return {k: BAILE[(b + sin) % 4], u: (q - b) * PULSO, f: 1.2}; };
/** el tlacuache baila con 24 dibujos en 4 golpes: los más bajos (1, 7, 13 y 19) caen en el golpe */
const baile = (t: number, sin = 0): Pick<Act, 'h' | 'k'> => ({h: 'a', k: `baile-${(Math.floor((golpes(t) + sin) * 6 + 1e-4) % 24 + 24) % 24 + 1}`});
/** actuación por claves: [segundo, dibujo]; entre una clave y la siguiente pasan todos los dibujos de en medio, y el último se sostiene */
const actuacion = (nombre: string, t: number, ...l: [number, number][]): Pick<Act, 'h' | 'k'> => {
  const i = l.findIndex((q) => t < q[0]);
  const [a, b] = i < 0 ? [l[l.length - 1], l[l.length - 1]] : [l[Math.max(0, i - 1)], l[i]];
  return {h: 'a', k: `${nombre}-${a === b ? a[1] : Math.round(mezcla(a[1], b[1], cl((t - a[0]) / (b[0] - a[0]))))}`};
};
/** gente de un solo dibujo que baila: se aplasta en el golpe y se ladea */
const bota = (t: number, i: number, fuerza = 1): Pick<Act, 'sy' | 'giro' | 'salto'> => {
  const b = (golpes(t) + i * 0.05) % 1;
  return {sy: 1 - 0.06 * fuerza * Math.pow(1 - b, 3) + 0.03 * fuerza * Math.sin(b * Math.PI), giro: 3.2 * fuerza * Math.sin(golpes(t) * Math.PI + i * 1.7), salto: 26 * fuerza * Math.sin(b * Math.PI) * (i % 2)};
};
/** gente de un solo dibujo que camina: se balancea de un pie al otro, a 8 dibujos por segundo */
const andaF = (dist: number, i: number): Pick<Act, 'giro' | 'salto' | 'sy'> => { const f = Math.floor((dist / 420 + i * 0.3) * 4) / 4; return {giro: 5 * Math.sin(f * Math.PI), salto: 34 * Math.abs(Math.cos(f * Math.PI)), sy: 1 - 0.025 * Math.abs(Math.sin(f * Math.PI))}; };
const hojaT = (dist: number) => ((Math.floor(dist / VUELTA.camina * 8 + 1e-6) % 8) + 8) % 8 + 1;

/* ------------------------------------------------ la casa de campo */
const texto = (x: number, y: number, s: string, tam: number, col: string, extra = '') => `<text x="${n(x)}" y="${n(y)}" font-family="Unbounded, Inter, sans-serif" font-weight="800" font-size="${n(tam)}" text-anchor="middle" fill="${col}" ${extra}>${s}</text>`;
const FACHADA = 3900;
const LETRERO: P3 = [303, 1865, FACHADA - 8];
const GRANDE = 1.6;
/** letrero de madera; cae: 0 = derecho, 1 = colgado del clavo derecho */
const letrero = (c: Cam, t: number, modo: 'tabla' | 'taller' | 'amnesia', cae = 0, prende = 0) => parado(c, ...LETRERO, (w) => g(`scale(${GRANDE})`, tablero(w / GRANDE, t, modo, cae, prende)));
const tablero = (w: number, t: number, modo: 'tabla' | 'taller' | 'amnesia', cae: number, prende: number) => {
  if (modo !== 'amnesia') return g(`rotate(${n(-3 - 62 * cae)} 440 -80)`, r0(-500, -160, 1000, 320, '#c98d56', w, 10) + tr('M-470 -60H-200M-330 40H60M120 -90H460M200 100H470', w * 0.6, '#a87040') + (modo === 'tabla' ? '' : (t < 12.48 ? '' : texto(0, -18, 'TALLER DEL', 118, '#fff6e3', `stroke="${TINTA}" stroke-width="${n(w * 2.6)}" paint-order="stroke" stroke-linejoin="round"`) + (t < 13.28 ? '' : g(`translate(0 116) scale(${n(golpe(t - 13.28, 1.2))})`, texto(0, 0, 'OLVIDO', 142, '#fff6e3', `stroke="${TINTA}" stroke-width="${n(w * 2.6)}" paint-order="stroke" stroke-linejoin="round"`))))) + [[-440, -110], [440, -110]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="15" fill="#8f879f" stroke="${TINTA}" stroke-width="${n(w)}"/>`).join(''));
  const on = prende > 0;
  const apagado = t < 7.62;   // antes de que la voz lo nombre no se nota
  let s = r0(-560, -170, 1120, 340, '#5a3f74', w, 34) + r0(-528, -138, 1056, 276, '#3a2a52', w * 0.7, 24);
  'AMNESIA'.split('').forEach((q, i) => {
    const x = [-419, -262, -101, 38, 164, 257, 356][i] * 1.06 + 30;
    // al principio la última A se afloja y queda chueca
    const u = i === 6 ? cl((t - 8.42) / 0.16) : 0;
    const flojo = i === 6 && t >= 8.42 ? 24 + 14 * Math.exp(-(t - 8.58) * 5) * Math.sin((t - 8.58) * 16) * (t > 8.58 ? 1 : 0) : 0;
    const parpa = apagado ? false : on || (i !== 2 && i !== 5) || Math.sin(t * 31 + i * 5) > 0.2;
    s += g(`translate(${n(x)} ${64 + 24 * u}) rotate(${n(flojo * u)} -40 -120)`, texto(0, 0, q, 170, on ? ['#ff8ac0', '#ffd45e', '#6fe6d6'][(i + Math.floor(golpes(t) + 1e-5)) % 3] : parpa ? '#ffe2a0' : '#6d5f86', `stroke="${TINTA}" stroke-width="${n(w * 2.4)}" paint-order="stroke" stroke-linejoin="round"`));
  });
  for (let i = 0; i < 12; i++) for (const y of [-154, 154]) { const vivo = on ? (i + (y > 0 ? 1 : 0) + Math.floor(t * 4 + 1e-6)) % 2 : !apagado && azar(i + y) > 0.55; s += `<circle cx="${-506 + i * 92}" cy="${y}" r="13" fill="${vivo ? '#ffd98a' : '#6d5f86'}" stroke="${TINTA}" stroke-width="${n(w * 0.7)}"/>`; }
  return s;
};
const TIBIA = '<defs><radialGradient id="amnTibia"><stop offset="0" stop-color="#ffc56b" stop-opacity=".9"/><stop offset=".45" stop-color="#ffc56b" stop-opacity=".45"/><stop offset="1" stop-color="#ffc56b" stop-opacity="0"/></radialGradient></defs>';
/** charcos de luz en el piso */
const charcos = (c: Cam) => ([[CAB_X, 2900, 1000, 0.2], [250, 3500, 620, 0.17], [-1230, 1240, 520, 0.16], [370, 1240, 520, 0.16], [-430, 2100, 760, 0.12]] as [number, number, number, number][]).filter((q) => q[1] - c.z > 300).map(([x, z, rx, op]) => { const [X, Y, k] = proy(c, [x, 0, z]); const ry = Math.min(rx * k * 0.3, rx * k * c.y / (z - c.z) * 0.8); return `<ellipse cx="${n(X)}" cy="${n(Y)}" rx="${n(rx * k * 1.15)}" ry="${n(ry * 1.15)}" fill="url(#amnTibia)" opacity="${n(op * 3)}"/>`; }).join('');
/** placa con el año, abajo al centro */
const placa = (t: number, a: number, b: number, s: string, x = 540, k = 1) => { if (t < a || t > b) return ''; const u = golpe(t - a, 1); return g(`translate(${x} 1440) scale(${n(u * k)})`, r0(-190, -78, 380, 156, '#2c2647', 7, 20) + texto(0, 40, s, 112, '#dcff2e')); };
const reloj = (c: Cam, t: number) => parado(c, 440, 380, 1388, (w) => `<circle cx="0" cy="0" r="104" fill="#fffaf0" stroke="${TINTA}" stroke-width="${n(w * 1.5)}"/>` + [0, 90, 180, 270].map((a) => tr(`M${n(Math.sin(a * Math.PI / 180) * 76)} ${n(-Math.cos(a * Math.PI / 180) * 76)}L${n(Math.sin(a * Math.PI / 180) * 90)} ${n(-Math.cos(a * Math.PI / 180) * 90)}`, w)).join('') + tr('M0 0H50', w * 1.6) + tr(`M0 0L${n(74 * Math.sin((t - 15.6) * 0.1))} ${n(-74 * Math.cos((t - 15.6) * 0.1))}`, w * 1.2) + `<circle r="9" fill="#e0553f"/>`);
const cuelgan = (c: Cam, t: number, on: boolean): Cosa[] => [[-1230, -1500], [370, 1650]].map(([x0, x1], k) => {
  const p = Array.from({length: 15}, (_, i) => { const u = i / 14; return [mezcla(x0, x1, u), mezcla(800, 1950, u) - 1100 * u * (1 - u), mezcla(1440, FACHADA - 60, u)] as P3; }).filter((q) => q[2] - c.z > 350);
  if (p.length < 2) return {z: 0, s: ''};
  let s = tr(`M${p.map((q) => proy(c, q).slice(0, 2).map(n).join(' ')).join('L')}`, 3.5);
  p.forEach((q, i) => { const [X, Y, e] = proy(c, q); if (i % 2) s += foco3(X, Y + 22 * e, on ? ['#ff5fa8', '#ffb52e', '#38d6c4'][(i + Math.floor(golpes(t) + 1e-5)) % 3] : azar(i + k * 5) > 0.5 ? '#ffd98a' : '#7a6ca6', cl(9 * e, 2, 11)); });
  return {z: 2600, s};
});
/** cabina del DJ: tarima, mesa con dos platos y bocinas; la mano del caracol cae sobre la mesa */
const CAB_X = -1000;
const cabina = (c: Cam, t: number, src: Src, on: number): Cosa[] => {
  const late = on * Math.pow(1 - (golpes(t) % 1), 3);
  return [
    cosa(c, src, 'bocina', CAB_X - 760, 3560, 2.35, {e: 1 + 0.03 * late}), cosa(c, src, 'bocina', 1330, 3620, 2.35, {v: -1, e: 1 + 0.03 * late}),
    cosa(c, src, 'cabinita', CAB_X + 63, 3200, 2.75),
  ];
};
/** la misma cabina de cerca: pared con discos, él y la mesa de mezclas al frente */
const CABINA: Plano = {z: 3200, u: 1.9, col: 642, piso: 1246, x: CAB_X};
const deCerca = (c: Cam, t: number, id: string, src: Src, a?: Act) => {
  const late = Math.pow(1 - (golpes(t) % 1), 2);
  const [X, Y, s] = proy(c, [CAB_X, 900, 3600]);
  return {
    fondo: r0(-50, -50, 1180, 2100, '#1e1a5a') + plano(c, src, 'cabina-lejos', {...CABINA, z: 4100, u: 2.4, piso: 1105}) + brillo(`${id}bc`, X, Y, 900 * s, 900 * s, '#ffc56b', 0.35 + 0.15 * late),
    cosas: [actua(c, t, id, src, {...(a ?? dj(t, CAB_X, 180, 3480)), filo: 9}, 41), {z: 3200, s: plano(c, src, 'cabina-mesa', CABINA)}] as Cosa[],
    tapa: '',
  };
};
const vinil = (x: number, y: number, r: number) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#2c2647" stroke="${TINTA}" stroke-width="9"/><circle cx="${x}" cy="${y}" r="${n(r * 0.42)}" fill="#ffb52e" stroke="${TINTA}" stroke-width="7"/><circle cx="${x}" cy="${y}" r="7" fill="${TINTA}"/>`;
/** DJ: dos dibujos que cabecean con el golpe, y los gestos que le toquen */
const GESTOS_K: [number, number, string][] = [[18.3, 19.1, 'encoge'], [19.1, 20.2, 'disco'], [26.5, 27.5, 'una'], [31, 31.9, 'una'], [37.25, 38.35, 'una']];
const dj = (t: number, x: number, y: number, z: number, e?: number): Act => {
  const q = GESTOS_K.find(([a, b]) => t >= a && t < b);
  const b = Math.floor(golpes(t) + 1e-5);
  const fiesta = t < T_LUZ || t >= T_DROP;
  const k = q?.[2] ?? (fiesta ? `baila-${b % 2 + 1}` : `mezcla-${b % 2 + 1}`);
  return {h: 'k', k, x, y, z, e, u: q ? t - q[0] : (golpes(t) - b) * PULSO, f: q ? 0.9 : 0.7, sombra: 0, ...(k === 'disco' ? {tras: vinil(735, 446, 112)} : {})};
};
/** mesa de bar con la silla ya encima: hora de cerrar */
const mesita = (c: Cam, src: Src, x: number, z: number, i: number): Cosa => cosa(c, src, 'mesita', x, z, 2.35, {v: i % 2 ? -1 : 1, sombra: 0.4});
/** escoba en coordenadas del dibujo */
const escoba = (x: number, y: number, a: number) => g(`translate(${x} ${y}) rotate(${a})`, r0(-11, -430, 22, 780, '#d9a96a', 8, 8) + pol([[-52, 340], [52, 340], [96, 500], [-96, 500]], '#efb93f', 8) + tr('M-50 372H50M-34 400L-52 494M0 400V494M34 400L52 494', 6));
/** lata que rueda: da tumbos */
const lataRueda = (c: Cam, x: number, z: number): Cosa => { const a = x / 62; return {z, s: parado(c, x, 0, z, () => `<ellipse cx="0" cy="0" rx="86" ry="14" fill="#120d24" opacity=".5"/>` + g(`translate(0 ${n(-62 - 16 * Math.abs(Math.sin(a)))}) rotate(${n(a * 57.3)}) scale(1.3)`, r0(-31, -56, 62, 112, '#c9d2dc', 6.5, 9) + r0(-31, -30, 62, 62, '#e0553f', 6.5) + tr('M-14 0L-4 -12L6 6L16 -6', 6, '#f7efe0')))}; };
/** escalera de tijera donde se sube el filósofo */
const SUBE = 835;
const GX = -865;
const escalera = (c: Cam, src: Src): Cosa => cosa(c, src, 'escalera', GX, 3780, SUBE / 386, {dz: 2, sombra: 0.6});
const martillo = (x: number, y: number, a: number) => g(`translate(${x} ${y}) rotate(${a})`, r0(-11, -150, 22, 210, '#d9a96a', 8, 6) + r0(-66, -196, 132, 58, '#8f879f', 8, 10));

/** «cincuenta»: el número entra con la palabra */
const T_50 = 31.2;
/* ------------------------------------------------ el festival, con la fiesta prendida o con la luz de limpieza */
const SW: [number, number] = [1560, 2300];   // donde se para la paloma junto al interruptor
/** palanca: baja = hay fiesta, sube = se prende la luz */
const interruptor = (c: Cam, sube: number): Cosa => ({z: SW[1] + 4, s: parado(c, SW[0] + 640, 0, SW[1], (w) => `<ellipse cx="0" cy="4" rx="170" ry="24" fill="#120d24" opacity=".5"/><ellipse cx="0" cy="-6" rx="92" ry="20" fill="#5b4478" stroke="${TINTA}" stroke-width="${n(w)}"/>` + r0(-22, -520, 44, 514, '#7a6ca6', w) + r0(-150, -960, 300, 460, '#efb93f', w, 26) + r0(-104, -900, 120, 340, '#3a3358', w, 14) + r0(-120, -1066, 240, 100, '#fff6e3', w, 12) + texto(0, -990, 'LUZ', 72, TINTA) + texto(74, -830, 'ON', 44, TINTA) + texto(72, -600, 'OFF', 38, TINTA) + `<circle cx="78" cy="-724" r="24" fill="${sube > 0.5 ? '#fff6c0' : '#8c3a30'}" stroke="${TINTA}" stroke-width="${n(w)}"/>`)});
const manija = (c: Cam, sube: number) => parado(c, SW[0] + 556, 0, SW[1] - 1, (w) => { const y = mezcla(-640, -800, sube); return tr(`M0 -730L-6 ${n(y)}`, w * 5) + tr(`M0 -730L-6 ${n(y)}`, w * 3, '#b9b2cc') + `<circle cx="-6" cy="${n(y)}" r="34" fill="#e0553f" stroke="${TINTA}" stroke-width="${n(w)}"/>`; });
/** con la luz prendida, tres se dan la vuelta y se van */
const seVa = (k: string, x: number, t: number, i: number): Partial<Act> => { const d = ({cangrejo: -1, lavadora: 1, gotico: 1} as Record<string, 1 | -1>)[k]; const u = t - 1.92 - (k === 'gotico' ? 0.1 : 0); if (!d || u < 0) return {}; const s = 1050 * Math.pow(u, 1.1); return {x: x + d * s, v: d, ...andaF(s, i)}; };
/** quién baila en el festival: [quién, x, z, tamaño, hacia dónde ve] */
const PISTA: [string, number, number, number, 1 | -1][] = [['cangrejo', -430, 2900, 1.25, 1], ['lavadora', 1180, 2950, 1.15, -1], ['sapo', -1180, 2500, 1.12, 1], ['veterano', 1720, 2700, 1.15, -1], ['hielo', -1700, 3050, 1.12, 1], ['polilla', 2150, 3050, 1.1, -1], ['puercoespin', -880, 3200, 1.1, 1], ['gotico', 760, 3300, 1.12, -1]];
/** el DJ en el escenario pintado: detrás de la mesa, dentro del arco */
const [TZ, DJ_T] = [TARIMA_T.z, [-20, 420, TARIMA_T.z + 60] as P3];
const COLOR = ['#ff5fa8', '#38d6c4', '#ffb52e'];
const guirnalda = (c: Cam, t: number, A: P3, B: P3, on: boolean, k: number): Cosa => {
  const p = Array.from({length: 19}, (_, i) => { const u = i / 18; return [mezcla(A[0], B[0], u), mezcla(A[1], B[1], u) - 1400 * u * (1 - u), mezcla(A[2], B[2], u)] as P3; }).filter((q) => q[2] - c.z > 350);
  if (p.length < 2) return {z: 0, s: ''};
  return {z: Math.max(A[2], B[2]) - 40, s: tr(`M${p.map((q) => proy(c, q).slice(0, 2).map(n).join(' ')).join('L')}`, 3.5) + p.map((q, i) => { const [X, Y, e] = proy(c, q); return i % 2 ? foco3(X, Y + 22 * e, on ? COLOR[(i + k + Math.floor(golpes(t) + 1e-5)) % 3] : '#fff1c4', cl(13 * e, 2.4, 12)) : ''; }).join('')};
};
/** la selva y sus puestos: [lámina, x, z, tamaño, volteada] */
const SELVA: [string, number, number, number, 1 | -1][] = [
  ['ceiba', -3500, 6300, 6, -1], ['ceiba', 3600, 6300, 6.2, 1], ['ceiba', -2450, 5000, 5.4, 1], ['ceiba', 2450, 5000, 5.4, -1], ['palma', -3300, 4600, 4.6, 1], ['palma2', 3300, 4700, 4.8, 1], ['barra', -2350, 3650, 4.1, 1], ['carpa', 3350, 4100, 5, -1], ['mata', -1900, 5250, 3.2, 1], ['mata', 1950, 5250, 3.2, -1],
  ['farol', -1650, 3300, 3.7, 1], ['farol', 1720, 3500, 3.7, -1], ['palma', 3300, 3000, 4.4, -1], ['palma2', -3300, 2600, 4.6, -1], ['tronco', -1750, 2350, 2.9, 1], ['mata', 3500, 2300, 3.4, 1], ['palma2', -2400, 900, 4.8, -1], ['palma', 3600, 900, 4.8, -1], ['mata', -1700, 700, 3.4, 1],
];
const festival = (c: Cam, t: number, id: string, src: Src, o: {prendida?: boolean; cincuenta?: boolean; gente?: boolean; cerca?: boolean}): {fondo: string; cosas: Cosa[]; tapa: string} => {
  const tf = o.prendida ? 0 : 16 + t;     // el reloj del festival: después de 16 hay música
  const col = luz(tf, 16);
  const late = o.prendida ? 0 : Math.pow(1 - (golpes(t) % 1), 2);
  const paso = Math.floor(golpes(t) + 1e-5);
  const [EX, EY, es] = proy(c, [0, 1500, TZ]);
  const en = (u: number, v: number): [number, number] => { const [X, Y, s] = proy(c, [0, 0, TZ]); return [X + (u - TARIMA_T.col) * TARIMA_T.u * s, Y + (v - TARIMA_T.piso) * TARIMA_T.u * s]; };
  // luces del escenario pintado que laten: focos de las torres, bocinas y el aro de rayos
  const vivo = o.prendida ? '' : ([[232, 502, 0], [252, 584, 2], [1206, 502, 0], [1186, 584, 2]] as [number, number, number][]).map(([u, v, k], i) => { const [X, Y] = en(u, v); return brillo(`${id}f${i}`, X, Y, 330 * es, 330 * es, COLOR[(paso + k) % 3], 0.5 + 0.4 * late); }).join('')
    + ([[275, 847], [1165, 847]] as [number, number][]).map(([u, v]) => { const [X, Y] = en(u, v); return `<circle cx="${n(X)}" cy="${n(Y)}" r="${n((58 + 12 * late) * TARIMA_T.u * es)}" fill="none" stroke="${COLOR[(paso + 1) % 3]}" stroke-width="${n(16 * es)}" opacity="${n(0.25 + 0.65 * late)}"/>`; }).join('');
  const cosas: Cosa[] = [
    actua(c, t, id, src, dj(o.prendida ? 20.3 : t, ...DJ_T), 40),
    {z: TZ + 100, s: plano(c, src, 'tulum-tarima', TARIMA_T) + vivo},
    {z: TZ, s: plano(c, src, 'tulum-mesa', TARIMA_T)},
    ...SELVA.filter((q) => o.gente !== false || q[2] > 2000).map(([a, x, z, u, v]) => cosa(c, src, a, x, z, u, {v, giro: a.startsWith('palma') ? 0.8 * Math.sin(t * 1.3 + x) : 0})),
    guirnalda(c, t, [-1640, 1640, 3300], [-1500, 2300, TZ - 200], !o.prendida, 0), guirnalda(c, t, [1720, 1640, 3500], [1500, 2300, TZ - 200], !o.prendida, 1),
    ...(o.gente === false ? [] : PISTA.map(([k, x, z, e, v], i) => actua(c, t, id, src, {h: 'f', k, x, z, e, v, ...(o.prendida ? seVa(k, x, t, i) : {}), ...(o.prendida ? {mira: [cl((440 - x) * v / 90, -9, 9), 0] as [number, number], cierra: 0} : bota(t, i))}, i))),
  ];
  if (o.cincuenta && t >= T_50) cosas.push({z: TZ - 300, s: parado(c, 0, 3300, TZ - 300, (w) => g(`scale(${n(1.75 * (1 + 0.035 * late) * (1 + 0.5 * Math.exp(-(t - T_50) * 14)))})`, texto(0, 150, '50', 620, '#fff6e3', `stroke="${TINTA}" stroke-width="${n(w * 5)}" paint-order="stroke" stroke-linejoin="round"`) + texto(0, 400, 'AÑOS', 210, '#ffd45e', `stroke="${TINTA}" stroke-width="${n(w * 4)}" paint-order="stroke" stroke-linejoin="round"`)))});
  const rayos = o.prendida ? '' : o.cerca ? r0(-20, -20, 1120, 1960, '#1b1852', 0, 0, 'opacity=".5"') + brillo(`${id}ar`, EX, EY, 2300 * es, 1900 * es, col, 0.3 + 0.35 * late) : [-1350, -600, 600, 1350].map((x, i) => { const [X, Y, s] = proy(c, [x, 1500, TZ + 200]); return rayo(X, Y, 0.55 * Math.sin(t * 1.6 + i * 1.4), 60 * s, 2300, COLOR[(i + paso) % 3], 0.2 + 0.2 * late); }).join('') + brillo(`${id}ar`, EX, EY, 2300 * es, 1900 * es, col, 0.4 + 0.35 * late);
  return {
    fondo: lejos(c, src, 'tulum-lejos', TARIMA_T, 905, '#1b1852') + rayos + claro(c, TZ + 60, o.prendida ? '#ffe9b0' : COLOR[paso % 3], o.prendida ? '#ffe9b0' : COLOR[(paso + 1) % 3], o.prendida ? 0.1 : 0.1 + 0.1 * late), cosas,
    tapa: o.prendida ? r0(-20, -20, 1120, 1960, '#fff0c2', 0, 0, 'opacity=".55" style="mix-blend-mode:soft-light"') + r0(-20, -20, 1120, 1960, '#fff3cf', 0, 0, 'opacity=".07"') + `<linearGradient id="${id}hz" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="1450"><stop offset="0" stop-color="#fffbe6" stop-opacity=".34"/><stop offset=".55" stop-color="#fffbe6" stop-opacity=".16"/><stop offset="1" stop-color="#fffbe6" stop-opacity="0"/></linearGradient>` + [-900, 1500].map((x) => { const [X, , s] = proy(c, [x, 0, 3300]); return pol([[X - 60, -40], [X + 60, -40], [X + 1500 * s, 1460], [X - 1500 * s, 1460]], `url(#${id}hz)`); }).join('') : r0(-20, -20, 1120, 1960, '#6f63c4', 0, 0, 'opacity=".12" style="mix-blend-mode:multiply"'),
  };
};
const LOSAS: Record<'noche' | 'dia', [string[], string]> = {noche: [['#ab564b', '#a35047', '#b35c4e'], '#4a2333'], dia: [['#d67c57', '#cf7450', '#dc855f'], '#5e2c22']};
const ibiza = (c: Cam, t: number, id: string, src: Src, o: {dia?: boolean; fiesta?: boolean; cabina?: boolean; barda?: boolean}): {fondo: string; cosas: Cosa[]; tapa: string} => {
  const late = o.fiesta ? Math.pow(1 - (golpes(t) % 1), 2) : 0;
  const paso = Math.floor(golpes(t) + 1e-5);
  const [cual, P0] = o.dia ? ['dia', CASA_D] as const : ['noche', CASA_N] as const;
  const [losas, raya] = LOSAS[cual];
  const de = {filtro: o.dia ? 'brightness(1.22) saturate(1.1)' : ''};
  const pil = {filtro: o.dia ? 'sepia(.5) hue-rotate(-14deg) saturate(1.05) brightness(1.13)' : ''};
  const cosas: Cosa[] = [
    {z: FACHADA + 1000, s: plano(c, src, `${cual}-casa`, P0)},
    cosa(c, src, 'olivo', 2350, 2750, 4.3, de), cosa(c, src, 'agave', -2150, 2500, 2.3, de), cosa(c, src, 'agave', 2500, 3700, 1.8, {...de, v: -1}),
    ...(o.dia ? [cosa(c, src, 'obra', 760, 3350, 2.3, de), cosa(c, src, 'cajas', -2050, 3500, 1.9, de)] : [cosa(c, src, 'cajas', 1900, 3560, 1.75), {z: FACHADA - 10, s: letrero(c, t, 'amnesia', 0, o.fiesta ? 1 : 0)}]),
    ...(o.barda === false ? [] : [-1190, -2240, -3290].map((x) => cosa(c, src, 'pilar', x - 524, 1440, 2.6, {...pil, sombra: 0.5}))), ...(o.barda === false ? [] : [330, 1380, 2430, 3480].map((x) => cosa(c, src, 'pilar', x + 524, 1440, 2.6, {...pil, v: -1, sombra: 0.5}))),
    ...(o.cabina === false ? [] : [...cabina(c, t, src, t >= 15.5 || o.fiesta ? 1 : 0), actua(c, t, id, src, dj(t, CAB_X - 60, 250, 3480), 41)]),
    ...(o.dia || o.barda === false ? [] : cuelgan(c, t, !!o.fiesta)),
  ];
  const rayos = o.fiesta ? [-1500, -500, 600, 1500].map((x, i) => { const [X, Y, s] = proy(c, [x, 1700, 4900]); return rayo(X, Y, 0.5 * Math.sin(t * 1.6 + i * 1.4), 70 * s, 2300, COLOR[(i + paso) % 3], 0.3 + 0.2 * late); }).join('') : '';
  return {
    fondo: lejos(c, src, `${cual}-lejos`, P0, 440, o.dia ? '#6496cd' : '#1d1a55') + rayos + tierra(c, -4000, 1420, !!o.dia) + losetas(c, 1200, FACHADA + 330, losas, raya) + (o.dia ? '' : TIBIA + charcos(c)), cosas,
    tapa: (o.fiesta ? r0(-20, -20, 1120, 1960, luz(golpes(t) / 2, golpes(T_DROP) / 2), 0, 0, `opacity="${n(0.1 + 0.18 * late)}" style="mix-blend-mode:soft-light"`) : '') + (o.dia ? r0(-20, -20, 1120, 1960, '#ffe9b8', 0, 0, 'opacity=".2" style="mix-blend-mode:multiply"') + penumbra(id, '#1f3f78', 0.55) : r0(-20, -20, 1120, 1960, '#6f63c4', 0, 0, `opacity="${o.fiesta ? 0.12 : 0.2}" style="mix-blend-mode:multiply"`) + penumbra(id, '#14123f', 0.55)),
  };
};
const CAMPO_C: Plano = {...BARDA_C, z: 2600, u: 5.7, piso: 661};
/** el camino de afuera: cielo, campo con la casa, barda de piedra y tierra */
const afuera = (c: Cam, t: number, src: Src): {fondo: string; cosas: Cosa[]; tapa: string} => ({
  fondo: lejos(c, src, 'camino-lejos', BARDA_C, 400, '#201b60', 0.6, 0.12) + plano(c, src, 'camino-campo', CAMPO_C) + ondas(c, t) + tierra(c, -4000, BARDA_C.z + 10, false),
  cosas: [{z: BARDA_C.z, s: plano(c, src, 'camino-barda', BARDA_C)}],
  tapa: r0(-20, -20, 1120, 1960, '#6f63c4', 0, 0, 'opacity=".2" style="mix-blend-mode:multiply"'),
});

/** sombra que baja del borde de arriba para que el subtítulo se lea */
const penumbra = (id: string, col: string, op: number) => `<linearGradient id="${id}pn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity="${op}"/><stop offset=".62" stop-color="${col}" stop-opacity="${n(op * 0.85)}"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></linearGradient>` + r0(-20, -20, 1120, 700, `url(#${id}pn)`);
/** hojas y lianas pegadas a la lente, en las orillas; nunca sobre una cara */
const hojas = (src: Src, t: number, abre: number) => { const m = 3 * Math.sin(t * 1.5); return marco(src, 'hojas', -150 - 330 * abre, 1130, 2.2, 1, m * 0.4) + marco(src, 'hojas', 1230 + 330 * abre, 1200, 2.1, -1, -m * 0.4) + marco(src, 'lianas', -160 - 260 * abre, -260 - 60 * abre, 1.6, 1, m * 0.3); };

/* ------------------------------------------------ quién hace qué en cada toma */
const paloma = (t: number, l: [number, string, number][], z = PZ): Act => { const q = toca(l, t); return {h: 'p', k: q[1], x: q[2], z, u: t - q[0]}; };
/** la cadena con la paloma que la mueve; su mano va por delante */
const conCadena = (c: Cam, t: number, id: string, src: Src, p: Act, mueve: number[]): Cosa[] => {
  const m = p.k.startsWith('cadena') ? MANO[p.k] : undefined;
  let mano = '';
  if (m) {
    const s = actua(c, t, `${id}m`, src, {...p, sombra: 0}, 50).s;
    const [X, Y, k] = proy(c, [p.x, 0, p.z]);
    const [d, cx, piso, e] = medidas(p);
    void d;
    const [mx, my] = [X + (m[0] - cx) * e * k, Y - (piso - m[1]) * e * k];
    const [R, r] = [78 * e * k, 17 * e * k];
    mano = `<clipPath id="${id}mc"><path clip-rule="evenodd" d="M${n(mx - R)} ${n(my)}a${n(R)} ${n(R)} 0 1 0 ${n(2 * R)} 0a${n(R)} ${n(R)} 0 1 0 ${n(-2 * R)} 0ZM${n(mx - r)} ${n(my)}a${n(r)} ${n(r)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-2 * r)} 0Z"/></clipPath><g clip-path="url(#${id}mc)">${s}</g>`;
  }
  return [{z: GANCHO[2] + 1, s: posteBajo(c, GANCHO[0])}, {z: GANCHO[2], s: cadenaCon(c, p, t, mueve) + mano}, actua(c, t, id, src, p, 50)];
};
const entre = (t: number, a: number, b: number) => suave((t - a) / (b - a));
/** los que ya se iban: [quién, x al empezar, z, tamaño, cuándo se da cuenta] */
const SE_VAN: [string, number, number, number, number][] = [['zopilote', 1560, 560, 1.12, 25.12], ['flamenca', 880, 700, 1.12, 25.22], ['armadillo', -560, 640, 1.12, 25.3], ['veterano', -1080, 540, 1.12, 25.18]];
const [VEL, REGRESA, CORRE] = [360, 25.55, 1500];
const camino = (t: number, x0: number, oye: number) => { const s = x0 + VEL * (Math.min(t, oye) - 21.6); return t < REGRESA ? s : s - CORRE * Math.pow(t - REGRESA, 1.25); };
const T_OYE = 24.45;
/** los que se meten: [quién, x al empezar, x en la puerta, cuándo arranca] */
const ENTRAN: [string, number, number, number][] = [['flamenca', 420, -140, 25.55], ['armadillo', -1300, -800, 25.62], ['zopilote', 560, -60, 25.8], ['veterano', -1420, -720, 25.88]];
const tlacCamino = (t: number): Act => {
  const x0 = 250;
  const x = camino(t, x0, T_OYE);
  // regresa caminando hacia atrás, sin voltear
  if (t >= REGRESA) return {h: 't', k: `camina-${hojaT(x)}`, x, z: 420};
  if (t >= T_OYE) { const q = toca([[T_OYE, 'escucha'], [25.2, 'vista-3']], t); return {h: 't', k: q[1], x, z: 420, u: t - q[0]}; }
  return {h: 't', k: `camina-${hojaT(x)}`, x, z: 420};
};
/** ondas de la música que salen de la casa */
const ondas = (c: Cam, t: number) => { const [X, Y, s] = proy(c, [BARDA_C.x, 700, 2600]); return [0, 1, 2, 3].map((i) => { const u = ((golpes(t) / 4 + i / 4) % 1); return `<circle cx="${n(X)}" cy="${n(Y)}" r="${n((300 + 3600 * u) * s)}" fill="none" stroke="${['#ff5fa8', '#ffd45e', '#38d6c4', '#ffd45e'][i]}" stroke-width="${n(26 * (1 - u) + 5)}" opacity="${n(0.75 * (1 - u))}"/>`; }).join(''); };

type V4 = [number, number, number, number];   // x, z, alto, horizonte
interface Toma {t: number; a: V4; b: V4; hace: (c: Cam, t: number, id: string, src: Src) => {fondo: string; cosas: Cosa[]; tapa: string}}
const mas = (m: {fondo: string; cosas: Cosa[]; tapa: string}, ...l: Cosa[]) => ({...m, cosas: [...m.cosas, ...l]});
const GENTE_DROP: [string, number, number, number, 1 | -1][] = [['zopilote', 560, 2050, 1.12, -1], ['armadillo', -900, 2250, 1.12, 1], ['gotico', 60, 2550, 1.12, -1], ['flamenca', 980, 2600, 1.12, -1], ['senora-bano', -420, 2700, 1.12, 1], ['taquero', 1420, 2350, 1.12, -1], ['luciernaga', -1500, 2500, 1.15, 1], ['veterano', 420, 3000, 1.15, -1], ['cangrejo', 1650, 2950, 1.1, -1], ['alpaca', -180, 3080, 1.1, 1]];
/** ¿te vas o te quedas?: ella tiene la mano en la palanca, se miran y la suelta */
const FINAL: Toma['hace'] = (c, t, id, src) => {
  const suelta = t >= 40.35;
  const p: Act = t < 38.75 ? {h: 'p', k: 'pulsera-3', x: SW[0], z: SW[1], u: t - 38} : !suelta ? {h: 'p', k: 'pulsera-4', x: SW[0], z: SW[1], u: t - 38.75, mira: t > 39.6 ? [14, -6] : [0, 0]} : t < 40.7 ? {h: 'p', k: 'pulsera-2', x: SW[0], z: SW[1], u: t - 40.35} : {h: 'p', k: 'vista-1', x: SW[0], z: SW[1], u: t - 40.7, cierra: t > 40.95 && t < 41.07 ? 1 : 0};
  const tl: Act = {h: 't', x: SW[0] + 1180, z: SW[1] - 40, v: -1, ...(t < 38.9 ? baile(t) : {k: t < 39.4 ? 'vista-3' : 'vista-2', u: t - (t < 39.4 ? 38.9 : 39.4)})};
  const solo = t >= 40.1 && t < 40.75;   // acercamiento a la palanca: él queda fuera
  return mas(festival(c, t, id, src, {gente: false}), interruptor(c, 0), {z: SW[1] - 1, s: manija(c, 0)}, actua(c, t, id, src, p, 50), ...(solo ? [] : [actua(c, t, id, src, tl, 90)]));
};
/** apaga la lámpara del pasillo: encendida queda bajo el pico de la paloma y parece otro pico */
const focoFundido = (c: Cam): Cosa => {
  const [X, Y, s] = proy(c, [CASA_N.x, 0, CASA_N.z]); const k = CASA_N.u * s, x = X + (840 - CASA_N.col) * k, y = Y + (816 - CASA_N.piso) * k;
  return {z: FACHADA - 5, s: `<ellipse cx="${n(x)}" cy="${n(y + 3 * k)}" rx="${n(24 * k)}" ry="${n(12.5 * k)}" fill="#8a5636"/><ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(22 * k)}" ry="${n(8 * k)}" fill="#2e2228" stroke="${TINTA}" stroke-width="${n(k * 0.9)}"/>`};
};
const TOMAS: Toma[] = [
  // 1. todos bailan; la paloma sube la palanca; se quedan congelados y él sigue
  {t: 0, a: [200, -700, 1500, 900], b: [230, -420, 1480, 900], hace: (c, t, id, src) => mas(festival(c, t, id, src, {}), actua(c, t, id, src, {x: 440, z: 2300, ...baile(t)}, 30))},
  {t: 1, a: [1960, 250, 960, 870], b: [1960, 420, 960, 870], hace: (c, t, id, src) => { const p: Act = t < 1.42 ? {h: 'p', k: 'pulsera-4', x: SW[0], z: SW[1], u: t - 0.9} : {h: 'p', k: 'alto', x: SW[0] - 20, z: SW[1], u: t - 1.42, f: 1.4}; return mas(festival(c, t, id, src, {gente: false}), interruptor(c, suave((t - 1.38) / 0.09)), {z: SW[1] - 1, s: manija(c, suave((t - 1.38) / 0.09))}, actua(c, t, id, src, p, 50)); }},
  {t: T_LUZ, a: [230, -760, 1500, 900], b: [240, -560, 1480, 900], hace: (c, t, id, src) => mas(festival(c, t, id, src, {prendida: true}), actua(c, t, id, src, {x: 440, z: 2300, ...baile(t)}, 30))},
  // 2. Ibiza: nadie. La única clienta es una lata, y la paloma la revisa
  {t: 2.58, a: [-150, -3000, 1900, 900], b: [-190, -2350, 1750, 900], hace: (c, t, id, src) => { const p = toca([[2, 'guardia'], [3.5, 'vista-1']], t); return mas(ibiza(c, t, id, src, {}), ...conCadena(c, t, id, src, {h: 'p', k: p[1], x: PX, z: PZ, u: t - p[0]}, [-9])); }},
  {t: 4.2, a: [30, -900, 260, 1200], b: [0, -800, 250, 1200], hace: (c, t, id, src) => mas(ibiza(c, t, id, src, {}), lataRueda(c, 190 + 330 * Math.pow(1 - cl(t - 4.2), 1.7), 1000), ...conCadena(c, t, id, src, {h: 'p', k: 'guardia', x: PX, z: PZ}, [-9]))},
  {t: 5.2, a: [-230, -1750, 1050, 850], b: [-290, -1500, 1050, 850], hace: (c, t, id, src) => {
    const p = paloma(t, [[5, 'guardia', PX], [5.62, 'alto', PX - 40], [6.15, 'lista', PX], [6.72, 'cadena-3', PX], [6.86, 'cadena-4', PX], [7, 'cadena-5', -540], [7.14, 'cadena-6', -740]]);
    const entra = cl((t - 7.18) / 0.42);
    const x = 190 - 560 * entra;
    return mas(ibiza(c, t, id, src, {}), lataRueda(c, x, t < 7.18 ? 1130 : mezcla(1130, 1700, entra)), ...conCadena(c, t, id, src, p, [6.86, 7, 7.14]));
  }},
  {t: 7.6, a: [330, 250, 1500, 960], b: [330, 480, 1540, 960], hace: (c, t, id, src) => mas(ibiza(c, t, id, src, {}))},
  // 3. 1976: el filósofo y su letrero
  {t: 9.22, a: [-60, -650, 1350, 960], b: [-90, -250, 1350, 960], hace: (c, t, id, src) => {
    const pega = t < 9.75 ? -1 : Math.floor((t - 9.75) / 0.22);
    const k = pega < 0 ? 'cuelga' : pega % 2 ? 'martillo-2' : 'martillo-1';
    const m = k === 'cuelga' ? '' : k === 'martillo-1' ? martillo(82, 170, -28) : martillo(520, 268, 62);
    const e = mas(ibiza(c, t, id, src, {dia: true, cabina: false}), {z: FACHADA - 10, s: letrero(c, t, 'tabla')}, escalera(c, src), actua(c, t, id, src, {h: 'g', k, x: GX, y: SUBE - 12, z: 3780, u: pega < 0 ? 1 : t - 9.75 - pega * 0.22, f: 0.5, sombra: 0, tras: k === 'martillo-1' ? m : '', sobre: k === 'martillo-2' ? m : ''}, 60));
    return {...e, tapa: e.tapa + placa(t, 9.35, 11.5, '1976')};
  }},
  {t: 11.5, a: [-620, 960, 1740, 960], b: [-640, 1080, 1760, 960], hace: (c, t, id, src) => mas(ibiza(c, t, id, src, {dia: true, cabina: false}), {z: FACHADA - 10, s: letrero(c, t, 'tabla')}, escalera(c, src), actua(c, t, id, src, {h: 'g', k: 'juzga', x: GX, y: SUBE - 12, z: 3780, u: t - 11.4, sombra: 0}, 60))},
  {t: 12.42, a: [-10, -420, 1420, 960], b: [30, -40, 1500, 960], hace: (c, t, id, src) => {
    const q = toca([[12.42, 'listo'], [14.12, 'juzga'], [14.62, 'blanco']], t);
    const u = t - T_CAE;
    const cae = u < -0.5 ? 0 : u < 0 ? 0.02 * Math.sin((t - 14) * 40) : 1 - Math.exp(-u * 5) * Math.cos(u * 13);
    return mas(ibiza(c, t, id, src, {dia: true, cabina: false}), {z: FACHADA - 10, s: letrero(c, t, 'taller', cae)}, escalera(c, src), actua(c, t, id, src, {h: 'g', k: q[1], x: GX, y: SUBE - 12, z: 3780, u: t - q[0], sombra: 0, cierra: t > 14.85 && t < 14.97 ? 1 : 0}, 60));
  }},
  {t: 15.05, a: [-640, 1000, 1750, 960], b: [-640, 1060, 1760, 960], hace: (c, t, id, src) => mas(ibiza(c, t, id, src, {dia: true, cabina: false}), {z: FACHADA - 10, s: letrero(c, t, 'taller', 1)}, escalera(c, src), actua(c, t, id, src, {h: 'g', k: 'libreta', x: GX, y: SUBE - 12, z: 3780, u: t - 15.05, sombra: 0}, 60))},
  // 4. hora de cerrar: ella cierra, él no
  {t: 15.55, a: [-320, -2050, 1150, 860], b: [-330, -1800, 1150, 860], hace: (c, t, id, src) => { const e = mas(ibiza(c, t, id, src, {}), focoFundido(c), {z: 1385, s: reloj(c, t)}, mesita(c, src, 820, 2500, 0), mesita(c, src, 1500, 3000, 1),
    ...conCadena(c, t, id, src, {...paloma(t, [[15, 'cadena-5', -560], [15.85, 'cadena-4', -360], [16.1, 'cadena-7', -171], [16.4, 'cadena-2', -171], [16.62, 'cadena-8', -232], [17.2, 'vista-1', -190], [17.42, 'vista-4', -100]]), v: t >= 17.42 ? -1 : 1}, [15.85, 16.1])); return {...e, tapa: e.tapa + placa(t, 15.65, 16.8, '1984', 190, 0.72)}; }},
  {t: 18, a: [-1010, 180, 1375, 960], b: [-960, 480, 1330, 960], hace: (c, t, id, src) => { const m = deCerca(c, t, id, src), q = lucesDJ(c, t + SOLO.corre - SOLO.entra, id, mezcla(0.7, 0.4, cl((t - 18) / 1.2))); return {...m, fondo: m.fondo + q.cuarto, tapa: q.aire}; }},
  {t: 20.2, a: [40, -1000, 1350, 880], b: [10, -700, 1330, 880], hace: (c, t, id, src) => mas(ibiza(c, t, id, src, {barda: false}), mesita(c, src, 1250, 2950, 0), mesita(c, src, 560, 3250, 1),
    actua(c, t, id, src, {h: 'f', k: 'senora-bano', x: -560, z: 2350, ...bota(t, 0, 0.8)}, 70), actua(c, t, id, src, {h: 'f', k: 'taquero', x: 50, z: 2450, ...bota(t, 1, 0.8), tras: escoba(30, 560, 4)}, 71), actua(c, t, id, src, {h: 'f', k: 'sonidista', x: 660, z: 2300, v: -1, e: 1.15, ...bota(t, 2, 0.8)}, 72))},
  // 5. se oye afuera; los que ya se iban regresan
  {t: 21.6, a: [250, -2700, 1250, 880], b: [520, -2550, 1250, 880], hace: (c, t, id, src) => { return {...mas(afuera(c, t, src), ...SE_VAN.map(([k, x0, z, e, oye], i) => { const x = camino(t, x0, oye); return actua(c, t, id, src, {h: 'f', k, x, z, e, ...andaF(x, i)}, 80 + i); }), actua(c, t, id, src, tlacCamino(t), 90))}; }},
  {t: 23.4, a: [1010, -1800, 1150, 900], b: [1360, -1600, 1150, 900], hace: (c, t, id, src) => mas(afuera(c, t, src), ...SE_VAN.map(([k, x0, z, e, oye], i) => { const x = camino(t, x0, oye); return actua(c, t, id, src, {h: 'f', k, x, z, e, ...andaF(x, i)}, 80 + i); }), actua(c, t, id, src, tlacCamino(t), 90))},
  {t: 24.95, a: [900, -2750, 1300, 880], b: [350, -2600, 1300, 880], hace: (c, t, id, src) => mas(afuera(c, t, src),
    ...SE_VAN.map(([k, x0, z, e, oye], i) => { const x = camino(t, x0, oye); const ve = t >= oye + 0.12; return actua(c, t, id, src, {h: 'f', k, x, z, e, v: ve ? -1 : 1, u: t - (ve ? oye + 0.12 : oye), f: 1, ...(t < oye || t > REGRESA ? andaF(x * (t > REGRESA ? 0.8 : 1), i) : {})}, 80 + i); }), actua(c, t, id, src, tlacCamino(t), 90))},
  {t: 25.6, a: [-430, -1900, 1350, 880], b: [-430, -1250, 1350, 880], hace: (c, t, id, src) => {
    const e = ibiza(c, t, id, src, {fiesta: t > 26.2});
    const gente = ENTRAN.map(([k, x0, x1, sale], i) => { const u = cl((t - sale) / 0.62); return actua(c, t, id, src, {h: 'f', k, x: mezcla(x0, x1, suave(cl(u * 1.5))), z: mezcla(850, 2500, u), e: 1.12, v: x0 > -430 ? -1 : 1, ...andaF(u * 1500, i)}, 80 + i); });
    // el tlacuache entra de espaldas, viéndonos, como si no fuera con él
    const zt = mezcla(760, 1750, cl((t - 25.72) / 0.78));
    const h = (((-Math.floor(zt / 640 * 8)) % 8) + 8) % 8 + 1;
    return mas(e, ...gente, actua(c, t, id, src, {h: 't', k: `frente-${h}`, x: -430, z: zt}, 90));
  }},
  // 6. nace el after
  {t: T_DROP, a: [-260, -1000, 1600, 880], b: [-150, -450, 1550, 880], hace: (c, t, id, src) => mas(ibiza(c, t, id, src, {fiesta: true}), ...GENTE_DROP.map(([k, x, z, e, v], i) => actua(c, t, id, src, {h: 'f', k, x, z, e, v, ...bota(t, i, 1.2)}, 100 + i)), actua(c, t, id, src, {x: -230, z: 1900, ...baile(t)}, 90))},
  {t: 28.5, a: [-240, -1350, 1100, 880], b: [-290, -1150, 1100, 880], hace: (c, t, id, src) => {
    const p = paloma(t, [[28, 'alto', PX - 40], [29.05, 'vista-1', PX], [29.55, 'baila-1', PX]]);
    const fila = ['mosca', 'alpaca', 'grandote', 'murcielago', 'promotor', 'casete', 'sapo'].map((k, i) => { const x = 790 + i * 640 - 1500 * (t - 28.35); return actua(c, t, id, src, {h: 'f', k, x, z: 1950 + (i % 2) * 130, e: 1.1, v: -1, ...andaF(x, i)}, 110 + i); });
    return mas(ibiza(c, t, id, src, {fiesta: true}), ...fila, {z: GANCHO[2] + 1, s: posteBajo(c, GANCHO[0])}, actua(c, t, id, src, {...p, cierra: t > 29.25 && t < 29.4 ? 1 : p.k === 'vista-1' ? 0 : undefined}, 50));
  }},
  // 7. Tulum
  {t: 30, a: [0, -2700, 2000, 1130], b: [0, -1100, 1800, 1130], hace: (c, t, id, src) => { const e = festival(c, t, id, src, {cincuenta: true}); return {...e, tapa: hojas(src, t, 0.25 + 0.3 * (t - 30)) + e.tapa}; }},
  {t: 32.2, a: [150, -950, 1080, 900], b: [175, -760, 1060, 900], hace: (c, t, id, src) => {
    const pone = t >= 32.95;
    const p: Act = {h: 'p', k: t < 32.6 ? 'pulsera-4' : t < 33.4 ? 'pulsera-7' : 'pulsera-8', x: PX + (t < 32.6 ? 0 : t < 33.4 ? 120 : 60), z: PZ, sy: t < 33.4 ? 0.95 : 1, u: t - (t < 32.6 ? 32 : t < 33.4 ? 32.6 : 33.4)};
    const m = MANO[p.k];
    const tl: Act = {h: 't', k: 'lata-3', x: 626, z: 1340, v: -1, sy: 1.04, tras: g('translate(753 563) scale(1.25)', r0(-31, -56, 62, 112, '#c9d2dc', 6.5, 9) + r0(-31, -30, 62, 62, '#e0553f', 6.5)), sobre: pone ? g('translate(612 575) rotate(4)', r0(39, -31, 34, 62, '#ff5fa8', 5, 5)) + g('translate(668 606) scale(-1 1) rotate(-6)', r0(-112, 0, 224, 84, '#fffaf0', 6, 10) + texto(0, 59, '2 ENE', 48, '#d0307a')) : ''};
    let mano = '';
    if (m) { const [X, Y, k] = proy(c, [p.x, 0, p.z]); const [, cx, piso, e] = medidas(p); const [mx, my, R] = [X + (m[0] - cx) * e * k, Y - (piso - m[1]) * e * 0.95 * k, 74 * e * k]; mano = `<clipPath id="${id}pc"><circle cx="${n(mx)}" cy="${n(my)}" r="${n(R)}"/></clipPath><g clip-path="url(#${id}pc)">${actua(c, t, `${id}q`, src, {...p, sombra: 0}, 50).s}</g>`; }
    const b = actua(c, t, id, src, tl, 90);
    return mas(festival(c, t, id, src, {gente: false}), {...b, s: b.s + mano}, actua(c, t, id, src, p, 50));
  }},
  {t: 33.95, a: [330, -1900, 1600, 900], b: [200, -1000, 1550, 900], hace: (c, t, id, src) => {
    const z = 700 + 900 * (t - 33.95);
    const i = Math.floor(z / VUELTA.atras * 8 + 1e-6) % 8;
    const e = mas(festival(c, t, id, src, {}), cosa(c, src, 'palma', -620, 1500, 4.6), cosa(c, src, 'palma2', 1250, 1500, 4.8), actua(c, t, id, src, {h: 't', k: `atras-${i + 1}`, x: 260, z, y: -CERCA[i % 4]}, 90));
    return {...e, tapa: hojas(src, t, 0.5 * (t - 33.95)) + e.tapa};
  }},
  // 8. ¿te vas o te quedas?
  {t: 35.5, a: [300, -80, 1300, 900], b: [300, 100, 1300, 900], hace: (c, t, id, src) => mas(festival(c, t, id, src, {}), actua(c, t, id, src, {h: 't', x: 440, z: 2300, ...(t < 35.95 ? baile(t) : {k: 'vista-1', u: t - 35.95}), cierra: t > 36.35 && t < 36.47 ? 1 : 0}, 90))},
  {t: 37, a: [0, 3100, 1250, 1010], b: [0, 3350, 1250, 1010], hace: (c, t, id, src) => { const e = festival(c, t, id, src, {gente: false, cerca: true}); return {...e, tapa: e.tapa + penumbra(id, '#1b1338', 0.8)}; }},
  {t: 38.35, a: [SW[0] + 590, -1100, 1150, 920], b: [SW[0] + 590, -850, 1130, 920], hace: (c, t, id, src) => FINAL(c, t, id, src)},
  {t: 40.1, a: [2040, 640, 820, 900], b: [2040, 760, 820, 900], hace: (c, t, id, src) => FINAL(c, t, id, src)},
  {t: 40.75, a: [SW[0] + 590, -900, 1130, 920], b: [SW[0] + 590, -800, 1130, 920], hace: (c, t, id, src) => FINAL(c, t, id, src)},
  {t: 41.25, a: [420, -1100, 1500, 900], b: [200, -700, 1500, 900], hace: (c, t, id, src) => mas(festival(c, t, id, src, {}), actua(c, t, id, src, {x: 440, z: 2300, ...baile(t, 3)}, 30), actua(c, t, id, src, t < 41.85 ? {h: 'p', x: 1080, z: 2480, ...baila(t, 3)} : {h: 'p', k: `camina-${Math.floor((t - 41.85) * 14) % 8 + 1}`, x: 1080 + 1500 * Math.pow(t - 41.85, 1.15), z: 2480}, 50))},
];
/** luces de fiesta de su cuarto: `u` = segundos desde el drop, `f` = fuerza. `cuarto` va detrás de él, `aire` encima de todo */
const lucesDJ = (c: Cam, u: number, id: string, f: number) => {
  const COL = ['#ff3d9a', '#ffb52e', '#2fd6c4', '#8f5bff'], b = Math.floor(u / PULSO + 1e-6), late = Math.pow(1 - ((u / PULSO) % 1), 2);
  const col = COL[b % 4], otro = COL[(b + 1) % 4], [X, Y, s] = proy(c, [CAB_X, 900, 3600]);
  const haz = (x: number, a: number, q: string, op: number) => { const L = 2100, w = 330; return pol([[x - 26, -30], [x + 26, -30], [x + Math.sin(a) * L + w, L], [x + Math.sin(a) * L - w, L]], `url(#${id}h${q.slice(1)})`, 0, `opacity="${n(op * f)}"`); };
  const tinta = (op: number) => r0(-20, -20, 1120, 1960, col, 0, 0, `opacity="${n(op * f)}" style="mix-blend-mode:soft-light"`);
  return {
    cuarto: r0(-20, -20, 1120, 1960, '#1a1048', 0, 0, `opacity="${n((0.62 - 0.2 * late) * f)}"`) + tinta(0.16 + 0.3 * late) + brillo(`${id}sd`, X, Y, 1500 * s, 1500 * s, col, (0.4 + 0.5 * late) * f)
      + COL.map((q) => `<linearGradient id="${id}h${q.slice(1)}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="1500"><stop offset="0" stop-color="${q}" stop-opacity=".95"/><stop offset=".6" stop-color="${q}" stop-opacity=".35"/><stop offset="1" stop-color="${q}" stop-opacity="0"/></linearGradient>`).join('')
      + [150, 420, 700, 960].map((x, i) => haz(x, (i < 2 ? 1 : -1) * ((0.1 + 0.2 * i) % 0.35) + 0.22 * Math.sin(u * 3.1 + i * 1.7), i % 2 ? otro : col, 0.45 + 0.4 * late)).join(''),
    aire: tinta(0.1 + 0.16 * late),
  };
};
const elDrop = (u: number, id: string, src: Src): string => {
  const b = Math.floor(u / PULSO + 1e-6), late = Math.pow(1 - ((u / PULSO) % 1), 2), v = b < 2 ? u : u - 2 * PULSO;   // dos planos de dos golpes: la cabina, y él de cerca
  const c: Cam = b < 2 ? {x: -1000 + 20 * v, z: 520 + 170 * v + 60 * late, y: 1330, hor: 960, f: FOCO} : {x: -940 + 20 * v, z: 1330 + 150 * v + 60 * late, y: 1290, hor: 1000, f: FOCO};
  const m = deCerca(c, SOLO.entra + u - SOLO.corre, id, src, {h: 'k', k: ['mezcla-1', 'mezcla-2', 'baila-1', 'mezcla-2'][b], x: CAB_X, y: 180, z: 3480, u: u - b * PULSO, f: 1, sombra: 0});
  const luces = lucesDJ(c, u, id, 1), l = m.cosas.filter((q) => q.s).sort((a, q) => q.z - a.z);
  return m.fondo + luces.cuarto + l.map((q) => q.s).join('') + luces.aire + (u < 0.22 ? r0(-20, -20, 1120, 1960, '#fffaf0', 0, 0, `opacity="${n(0.75 * (1 - u / 0.22))}"`) : '');
};
export function escenaAmnesia(tv: number, id: string, src: Src) {
  if (tv >= SOLO.entra - 1e-3 && tv < SOLO.entra + SOLO.dura - 1e-3) return elDrop(Math.max(0, tv - SOLO.entra), id, src);
  // la última toma antes del drop se estira un poco para llegar al golpe
  const t = cl(tv >= SOLO.entra ? tv - SOLO.corre : tv < 17.5 ? tv : mezcla(17.5, 17.999, (tv - 17.5) / (SOLO.entra - 17.5)), 0, DURA_Z - 0.001);
  const i = TOMAS.reduce((a, q, k) => (t >= q.t ? k : a), 0);
  const q = TOMAS[i];
  const u = cl((t - q.t) / ((TOMAS[i + 1]?.t ?? DURA_Z) - q.t));
  const [x, z, y, hor] = q.a.map((a, k) => mezcla(a, q.b[k], mezcla(u, suave(u), 0.5)));
  const fiesta = t < T_LUZ || t >= T_DROP;
  const c: Cam = {x, y, z: z + (fiesta ? 34 * Math.pow(1 - (golpes(t) % 1), 3) : 0), hor, f: FOCO};
  const m = q.hace(c, t, id, src);
  const l = m.cosas.filter((v) => v.s).sort((a, b) => b.z - a.z);
  // destello al prender la luz y al entrar la música
  const destello = [T_LUZ, T_DROP].map((d) => (t >= d && t < d + 0.2 ? r0(-20, -20, 1120, 1960, '#fffaf0', 0, 0, `opacity="${n(0.8 * (1 - (t - d) / 0.2))}"`) : '')).join('');
  return m.fondo + l.map((v) => v.s).join('') + m.tapa + destello;
}
