/**
 * «¿Tú eres de los que se van cuando prenden la luz?» (serie Zamna en Tulum, 2 de enero). 45 s a 128 BPM, voz solo en off: nadie mueve la boca.
 * El elenco interpreta la historia: garza = el filósofo, caracol = DJ Alfredo, señora del baño + taquero + sonidista = los empleados,
 * turista, contador, gallo, flamenca y el tlacuache = los que ya se iban, paloma = la puerta.
 * Lugares pintados y separados en capas (fondosAmnesia.ts): el patio de Ibiza de día y de noche, su cabina de cerca, el camino de afuera y el festival
 * en la selva. Cada toma dice dónde está, qué cámara usa y quién actúa.
 */
import {FOCO, proy, type Cam, type P3} from './articulado';
import {CAB, D, F, PIES, TINTA, cl, cuerpo, g, golpe, imagen, luz, mezcla, n, ojos, parpadea, pol, suave, type Dato, type Src} from './caricatura';
import MU from './munecasAmnesia.json';
import {GANCHO, MANO, MUNECA, PIESP, PX, PZ, TAMP, cadenaCon, posteBajo, pulseras} from './caricaturaEntrada';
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
const E24: Record<string, number> = {baile: 1.4, palanca: 1.6, lata: 1.386, clava: 1.33, mezcla: 1.62, anda: 1.45, oye: 1.43, pulsera: 1.6, bano: 1.16, barre: 1.2, cable: 1.18};
export const DURA_Z = 45 - 2.09375;   // en el video son 45 s justos: 24 compases a 128 (ver SOLO)
/** la luz se prende; la gente se mete y entra la música */
export const [T_LUZ, T_DROP] = [1.875, 26.5];   // la luz cae en el golpe 4, con «prenden»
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
  /** cuánto se recorre el pie que pisa, en px del dibujo: se ladean solo las piernas */
  pisa?: number;
}
const RUTA = {t: 'tlacuache/', p: 'paloma/', g: 'garza/', k: 'caracol/', f: '', a: 'actua/'};
const PIES_T: Record<string, number> = {...PIES, escucha: 412, explica: 405};
const PIES_P: Record<string, number> = {...PIESP, lista: 429, pasa: 462};
const medidas = (a: Act): [Dato, number, number, number] => {
  if (a.h === 'f') { const d = F[a.k]; return [d, d.w / 2, d.h - 3, a.e ?? 1.12]; }
  const hoja = a.k.split('-')[0];
  if (a.h === 'a') { const d = A24[a.k]; return [d, d.cx! - (hoja === 'anda' ? 120 : 0), d.piso, E24[hoja] * (a.e ?? 1)]; }
  if (a.h === 't') { const d = D[a.k]; return [d, hoja === 'camina' ? CAB[+a.k.split('-')[1] - 1] : d.cx ?? PIES_T[a.k], d.y1!, TAM[hoja] ?? 1.265]; }
  if (a.h === 'p') { const d = Q[a.k]; return [d, d.cx ?? PIES_P[a.k] ?? (d.x0! + d.x1!) / 2, d.y1!, (TAMP[hoja] ?? 1.266) * (a.e ?? 1)]; }
  const d = (a.h === 'g' ? GA : KA)[a.k];
  return [d, d.cx!, d.y1!, a.e ?? (a.h === 'g' ? 1.2 : 1.36)];
};
/** pulseras en los dibujos de actuación: una franja entre cada dos cortes medidos del brazo (scripts/munecas-amnesia.py); la sexta es la rosa */
const BANDA = ['#ffb52e', '#38d6c4', '#f1e6cf', '#7fc45a', '#ff8a3c', '#ff5fa8'];
const brazo = (k: string, rosa: boolean) => {
  const m = (MU as Record<string, {p: (number[] | null)[]}>)[k];
  return m ? m.p.map((a, i) => { const b = m.p[i + 1]; return a && b && (i < 5 || rosa) ? pol([[a[0], a[1]], [b[0], b[1]], [b[2], b[3]], [a[2], a[3]]], BANDA[i], k.startsWith('anda') ? 3 : 4) : ''; }).join('') : '';
};
/** la rosa se la ponen en 32.9; en la apertura también la trae, para que el final y el inicio sean la misma fiesta */
const T_ROSA = 32.9;
const traeRosa = (t: number) => t >= T_ROSA || t < 2.58;
/** la fecha cuelga de la rosa y se mece */
const fecha = (x: number, y: number, e: number, giro: number, v = 1) => g(`translate(${n(x)} ${n(y)}) scale(${e * v} ${e}) rotate(${n(giro)})`, tr('M0 -12V14', 5) + r0(-92, 12, 184, 72, '#fffaf0', 5, 9) + texto(0, 64, '2 ENE', 42, '#d0307a'));
const cuelga = (k: string, t: number, v: number): string => {
  const m = MUNECA[k], p = (MU as Record<string, {p: (number[] | null)[]}>)[k]?.p, [a, b] = p ? [p[5], p[6]] : [];
  const q = m ? [m[0] + 46 * Math.cos(m[2] * Math.PI / 180), m[1] + 46 * Math.sin(m[2] * Math.PI / 180)] : a && b ? [(a[0] + a[2] + b[0] + b[2]) / 4, (a[1] + a[3] + b[1] + b[3]) / 4] : undefined;
  return q ? fecha(q[0], q[1] + 14, 0.72, 9 * Math.sin(golpes(t) * Math.PI), v) : '';
};
const CADERA = 300;
/** las piernas se ladean desde la cadera para que el pie que pisa se quede en su lugar */
const ladea = (s: string, id: string, piso: number, px: number) => { const h = piso - CADERA; return `<clipPath id="${id}"><rect x="-900" y="-900" width="2600" height="${n(h + 901)}"/></clipPath><clipPath id="${id}b"><rect x="-900" y="${n(h)}" width="2600" height="900"/></clipPath>` + g(`translate(0 ${n(h)}) skewX(${n(Math.atan(px / CADERA) * 57.2958)}) translate(0 ${n(-h)})`, `<g clip-path="url(#${id}b)">${s}</g>`) + `<g clip-path="url(#${id})">${s}</g>`; };
const actua = (c: Cam, t0: number, id: string, src: Src, a: Act, i: number): Cosa => {
  const t = a.h === 'a' ? t0 : Math.floor(t0 * 15 + 1e-6) / 15;
  const [d, cx, piso, e] = medidas(a);
  const [X, Y, k] = proy(c, [a.x, a.y ?? 0, a.z]);
  if (a.z - c.z < 260 || X < -900 * k - 200 || X > 1280 + 900 * k) return {z: a.z, s: ''};
  const cierra = a.h === 'a' && a.cierra === undefined && !a.k.startsWith('baile') ? 0 : a.cierra ?? parpadea(t, i * 7 + a.k.length);   // en las actuaciones los parpados ya vienen dibujados
  let s = (a.tras ?? '') + imagen(src, RUTA[a.h] + a.k, d);
  if (a.h === 't') s += pulseras(a.k, traeRosa(t0) ? 99 : 0);
  if (traeRosa(t0) && (a.h === 't' || /^(baile|oye)-/.test(a.k))) s += cuelga(a.k, t0, a.v ?? 1);
  if (a.h === 'a') s += brazo(a.k, traeRosa(t0));
  if (a.pisa) s = ladea(s, `${id}l${i}`, piso, a.pisa);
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
/** dónde cae un punto del dibujo en el mundo, si el personaje pisa en (x, z) */
const enMundo = (k: string, p: [number, number], x: number, z: number): P3 => { const d = A24[k], e = E24[k.split('-')[0]]; return [x + (p[0] - d.cx!) * e, (d.piso - p[1]) * e, z]; };
/** vuelta de n dibujos que dura `dura` golpes; el dibujo 1 cae en el golpe */
const vuelta = (nombre: string, t: number, n: number, dura: number, sin = 0): Pick<Act, 'h' | 'k'> => ({h: 'a', k: `${nombre}-${(Math.floor((golpes(t) / dura + sin) * n + 1e-4) % n + n) % n + 1}`});
/** centro del puño en cada dibujo de «palanca» y del hueco de la mano en los de «lata» */
const PUNO: Record<number, [number, number]> = {3: [636, 470], 4: [626, 471], 5: [622, 483], 6: [571, 364], 7: [573, 259], 8: [582, 201], 9: [581, 286], 12: [613, 446], 13: [617, 446], 14: [625, 447], 15: [632, 448], 16: [623, 451], 17: [593, 475]};
const HUECO: Record<number, [number, number]> = {17: [613, 615], 18: [623, 567], 19: [430, 537], 20: [212, 588], 21: [85, 605], 22: [75, 603], 23: [108, 608], 24: [115, 615]};
/** pulsera rosa (centro y borde de abajo) en cada dibujo: de ahí cuelga la fecha */
const ROSA: Record<number, [number, number]> = {8: [437, 354], 9: [445, 421], 10: [470, 458], 11: [482, 471], 12: [479, 468], 13: [473, 468], 14: [503, 473], 15: [582, 457], 16: [544, 437]};
/** la paloma baila apenas, sin querer: tres dibujos, uno por medio golpe */
const bailaP = (t: number): Pick<Act, 'h' | 'k' | 'u' | 'f'> => { const b = Math.floor(golpes(t) * 2 + 1e-4); return {h: 'a', k: `palanca-${[21, 22, 23, 22][b % 4]}`, u: (golpes(t) * 2 - b) * PULSO / 2, f: 0.4}; };
/** caminata de 17 dibujos. APOYO: talón del pie que pisa, medido desde el centro del dibujo (1–9 la pierna de acá, 10–17 la otra).
 *  El dibujo cambia a medio camino entre lo que avanzó ese pie y un ritmo parejo; lo que falta lo ponen las piernas al ladearse, así el pie no patina */
const APOYO = [52, -56, -128, -160, -156, -162, -212, -248, -349, -17, -122, -142, -132, -153, -217, -276, -356];
const [DE_ACA, VUELTA_P] = [425, 776];
const PASOS = APOYO.map((q, i) => (i === 0 ? 0 : 0.5 * (i < 9 ? 52 - q : DE_ACA - 17 - q) + 0.5 * i * VUELTA_P / 17));
const SUELO = [[0, 9], [9, 17]].map(([a, b]) => { let m = 0; for (let i = a; i < b; i++) m += APOYO[i] + (PASOS[i] + (PASOS[i + 1] ?? VUELTA_P)) / 2; return m / (b - a); });
const anda = (dist: number): Pick<Act, 'h' | 'k' | 'pisa'> => { const d = ((dist / E24.anda) % VUELTA_P + VUELTA_P) % VUELTA_P, i = PASOS.reduce((a, q, j) => (d >= q ? j : a), 0); return {h: 'a', k: `anda-${i + 1}`, pisa: SUELO[i < 9 ? 0 : 1] - d - APOYO[i]}; };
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
/** DJ: cabecea sobre la mesa (12 dibujos en 2 golpes) y a ratos sube el brazo; antes de los empleados saca otro disco y se encoge de hombros */
const BRAZO_K: [number, number][] = [[26.5, 27.9], [31, 31.9], [37.25, 38.35]];
const brazoArriba = (t: number, desde: number): Pick<Act, 'h' | 'k'> => (t < desde + 0.24 ? actuacion('mezcla', t, [desde, 13], [desde + 0.24, 16]) : {h: 'a', k: `mezcla-${[16, 17, 18, 17][Math.floor(golpes(t) * 4 + 1e-4) % 4]}`});
const dj = (t: number, x: number, y: number, z: number): Act => {
  const q = BRAZO_K.find(([a, b]) => t >= a && t < b);
  const acto = q ? brazoArriba(t, q[0]) : t >= 18.5 && t < 20.2 ? actuacion('mezcla', t, [18.5, 13], [18.76, 16], [18.94, 17], [19.1, 18], [19.3, 19], [19.42, 20], [19.52, 21], [19.72, 21], [19.84, 22], [19.92, 23], [20.02, 24]) : vuelta('mezcla', t, 12, 2);
  return {...acto, x, y: y + 125, z, sombra: 0};
};
/** mesa de bar con la silla ya encima: hora de cerrar */
const mesita = (c: Cam, src: Src, x: number, z: number, i: number): Cosa => cosa(c, src, 'mesita', x, z, 2.35, {v: i % 2 ? -1 : 1, sombra: 0.4});
/** lata que rueda: da tumbos */
const lataRueda = (c: Cam, x: number, z: number): Cosa => { const a = x / 62; return {z, s: parado(c, x, 0, z, () => `<ellipse cx="0" cy="0" rx="86" ry="14" fill="#120d24" opacity=".5"/>` + g(`translate(0 ${n(-62 - 16 * Math.abs(Math.sin(a)))}) rotate(${n(a * 57.3)}) scale(1.3)`, r0(-31, -56, 62, 112, '#c9d2dc', 6.5, 9) + r0(-31, -30, 62, 62, '#e0553f', 6.5) + tr('M-14 0L-4 -12L6 6L16 -6', 6, '#f7efe0')))}; };
/** escalera de tijera donde se sube el filósofo */
const SUBE = 835;
const GX = -865;
const escalera = (c: Cam, src: Src): Cosa => cosa(c, src, 'escalera', GX, 3780, SUBE / 386, {dz: 2, sombra: 0.6});

/** «cincuenta»: el número entra con la palabra */
const T_50 = 31.2;
/* ------------------------------------------------ el festival, con la fiesta prendida o con la luz de limpieza */
const SW: [number, number] = [1560, 2300];   // donde se para la paloma junto al interruptor
/** palanca: baja = hay fiesta, sube = se prende la luz */
const interruptor = (c: Cam, sube: number): Cosa => ({z: SW[1] + 4, s: parado(c, SW[0] + 640, 0, SW[1], (w) => `<ellipse cx="0" cy="4" rx="170" ry="24" fill="#120d24" opacity=".5"/><ellipse cx="0" cy="-6" rx="92" ry="20" fill="#5b4478" stroke="${TINTA}" stroke-width="${n(w)}"/>` + r0(-22, -520, 44, 514, '#7a6ca6', w) + r0(-150, -960, 300, 460, '#efb93f', w, 26) + r0(-104, -900, 120, 340, '#3a3358', w, 14) + r0(-120, -1066, 240, 100, '#fff6e3', w, 12) + texto(0, -990, 'LUZ', 72, TINTA) + texto(74, -830, 'ON', 44, TINTA) + texto(72, -600, 'OFF', 38, TINTA) + `<circle cx="78" cy="-724" r="24" fill="${sube > 0.5 ? '#fff6c0' : '#8c3a30'}" stroke="${TINTA}" stroke-width="${n(w)}"/>`)});
/** la palanca va de su eje al puño de la paloma: [x, alto] medidos desde donde ella pisa; quieta, se queda en la última posición */
const ABAJO: [number, number] = [504, 597];
const manija = (c: Cam, k: string) => {
  const m = PUNO[+k.split('-')[1]], q = m ? enMundo(k, m, 0, 0) : undefined, [x, y] = q ?? ABAJO;
  return parado(c, SW[0], 0, SW[1] + 1, (w) => tr(`M596 -770L${n(x)} ${n(-y)}`, w * 5.4) + tr(`M596 -770L${n(x)} ${n(-y)}`, w * 3.4, '#b9b2cc') + `<circle cx="596" cy="-770" r="26" fill="#8f879f" stroke="${TINTA}" stroke-width="${n(w)}"/><circle cx="${n(x)}" cy="${n(-y)}" r="36" fill="#e0553f" stroke="${TINTA}" stroke-width="${n(w)}"/>`);
};
/** con la luz prendida, tres se dan la vuelta y se van */
const seVa = (k: string, x: number, t: number, i: number): Partial<Act> => { const d = ({cangrejo: -1, lavadora: 1, gotico: 1} as Record<string, 1 | -1>)[k]; const u = t - T_LUZ - 0.27 - (k === 'gotico' ? 0.1 : 0); if (!d || u < 0) return {}; const s = 1050 * Math.pow(u, 1.1); return {x: x + d * s, v: d, ...andaF(s, i)}; };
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
const festival = (c: Cam, t: number, id: string, src: Src, o: {prendida?: boolean; cincuenta?: boolean; gente?: boolean; cerca?: boolean; farol?: boolean}): {fondo: string; cosas: Cosa[]; tapa: string} => {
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
    ...SELVA.filter((q) => (o.gente !== false || q[2] > 2000) && (o.farol !== false || q[1] !== 1720)).map(([a, x, z, u, v]) => cosa(c, src, a, x, z, u, {v, giro: a.startsWith('palma') ? 0.8 * Math.sin(t * 1.3 + x) : 0})),
    guirnalda(c, t, [-1640, 1640, 3300], [-1500, 2300, TZ - 200], !o.prendida, 0), ...(o.farol === false ? [] : [guirnalda(c, t, [1720, 1640, 3500], [1500, 2300, TZ - 200], !o.prendida, 1)]),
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
/** el poste donde se engancha la cadena queda a la altura de su mano */
const ALTO_G = 440;
/** la paloma de la puerta: su actuación y dónde pisa. `mueve` = segundos en que jala la cadena */
const conCadena = (c: Cam, t: number, id: string, src: Src, a: Pick<Act, 'h' | 'k'>, x: number, mueve: number[], salto = 0): Cosa[] => {
  const p: Act = {...a, x, z: PZ, salto}, m = HUECO[+a.k.split('-')[1]];
  let mano = '';
  const fin = m ? enMundo(a.k, m, x, PZ) : [GANCHO[0], ALTO_G, GANCHO[2]] as P3;
  if (m) {
    const [mx, my, k] = proy(c, fin), [R, r] = [80 * k, 17 * k];
    mano = `<clipPath id="${id}mc"><path clip-rule="evenodd" d="M${n(mx - R)} ${n(my)}a${n(R)} ${n(R)} 0 1 0 ${n(2 * R)} 0a${n(R)} ${n(R)} 0 1 0 ${n(-2 * R)} 0ZM${n(mx - r)} ${n(my)}a${n(r)} ${n(r)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-2 * r)} 0Z"/></clipPath><g clip-path="url(#${id}mc)">${actua(c, t, `${id}m`, src, {...p, sombra: 0}, 50).s}</g>`;
  }
  return [{z: GANCHO[2] + 1, s: posteBajo(c, GANCHO[0], ALTO_G + 6)}, {z: GANCHO[2], s: cadenaCon(c, {k: '', x, z: PZ}, t, mueve, fin) + mano}, actua(c, t, id, src, p, 50)];
};
/** desde P_G su mano alcanza el poste; con la cadena en la mano se hace a un lado, a P_L */
const [P_G, P_L] = [-123, -330];
/** el clavo que detiene con los dedos contra el filo de la tabla; el martillo llega a su cabeza */
const CLAVO = tr('M536 198H612', 15) + tr('M536 198H608', 7, '#c9d2dc') + r0(526, 180, 13, 36, '#c9d2dc', 5, 4);
/** el filósofo en lo alto de la escalera */
const garza = (c: Cam, t: number, id: string, src: Src, a: Pick<Act, 'h' | 'k' | 'sobre'>) => actua(c, t, id, src, {...a, x: GX, y: SUBE - 12, z: 3780, sombra: 0}, 60);
const entre = (t: number, a: number, b: number) => suave((t - a) / (b - a));
/** los que ya se iban: [quién, x al empezar, z, tamaño, cuándo se da cuenta] */
const SE_VAN: [string, number, number, number, number][] = [['zopilote', 1500, 560, 1.12, 25.12], ['flamenca', 1000, 700, 1.12, 25.22], ['armadillo', -860, 640, 1.12, 25.3], ['veterano', -1300, 540, 1.12, 25.18]];
const [VEL, REGRESA, CORRE] = [620, 25.42, 1500];
const ATRASO = (620 - 360) * (24.45 - 21.6);   // caminan más rápido que antes, así que salen de más atrás
const camino = (t: number, x0: number, oye: number) => { const s = x0 - ATRASO + VEL * (Math.min(t, oye) - 21.6); return t < REGRESA ? s : s - CORRE * Math.pow(t - REGRESA, 1.25); };
const T_OYE = 24.45;
/** los que se meten: [quién, x al empezar, x en la puerta, cuándo arranca] */
const ENTRAN: [string, number, number, number][] = [['flamenca', 420, -140, 25.55], ['armadillo', -1300, -800, 25.62], ['zopilote', 560, -60, 25.8], ['veterano', -1420, -720, 25.88]];
const tlacCamino = (t: number): Act => {
  const x = camino(t, 250, T_OYE);
  if (t < T_OYE) return {...anda(x), x, z: 420};
  // oye, frena, se destapa la oreja, voltea y se regresa
  if (t < REGRESA) return {...actuacion('oye', t, [T_OYE, 1], [T_OYE + 0.14, 3], [T_OYE + 0.24, 4], [T_OYE + 0.46, 5], [T_OYE + 0.56, 6], [T_OYE + 0.72, 7], [REGRESA, 12]), x, z: 420};
  return {...anda(-x), x, z: 420, v: -1};
};
/** ondas de la música que salen de la casa */
const ondas = (c: Cam, t: number) => { const [X, Y, s] = proy(c, [BARDA_C.x, 700, 2600]); return [0, 1, 2, 3].map((i) => { const u = ((golpes(t) / 4 + i / 4) % 1); return `<circle cx="${n(X)}" cy="${n(Y)}" r="${n((300 + 3600 * u) * s)}" fill="none" stroke="${['#ff5fa8', '#ffd45e', '#38d6c4', '#ffd45e'][i]}" stroke-width="${n(26 * (1 - u) + 5)}" opacity="${n(0.75 * (1 - u))}"/>`; }).join(''); };

type V4 = [number, number, number, number];   // x, z, alto, horizonte
interface Toma {t: number; a: V4; b: V4; hace: (c: Cam, t: number, id: string, src: Src) => {fondo: string; cosas: Cosa[]; tapa: string}}
const mas = (m: {fondo: string; cosas: Cosa[]; tapa: string}, ...l: Cosa[]) => ({...m, cosas: [...m.cosas, ...l]});
const GENTE_DROP: [string, number, number, number, 1 | -1][] = [['zopilote', 560, 2050, 1.12, -1], ['armadillo', -900, 2250, 1.12, 1], ['gotico', 60, 2550, 1.12, -1], ['flamenca', 980, 2600, 1.12, -1], ['senora-bano', -420, 2700, 1.12, 1], ['taquero', 1420, 2350, 1.12, -1], ['luciernaga', -1500, 2500, 1.15, 1], ['veterano', 420, 3000, 1.15, -1], ['cangrejo', 1650, 2950, 1.1, -1], ['alpaca', -180, 3080, 1.1, 1]];
const EMPLEADO: Record<string, string> = {'senora-bano': 'bano', taquero: 'barre'};
/** parado de frente, pero vivo: parpadea cuando se le dice y mira a donde se le dice (en px del dibujo) */
const GUINOS = [36.5, 38.1, 39.52, 39.94];
const quieto = (t: number, mira: [number, number]): Pick<Act, 'h' | 'k' | 'mira' | 'cierra'> => ({h: 'a', k: 'oye-8', mira, cierra: Math.max(...GUINOS.map((q) => (t >= q && t < q + 0.17 ? (t < q + 0.05 || t > q + 0.12 ? 0.55 : 1) : 0)))});
/** ¿te vas o te quedas?: ella tiene la mano en la palanca, se miran y la suelta */
const FINAL: Toma['hace'] = (c, t, id, src) => {
  const p: Act = {...actuacion('palanca', t, [38.35, 12], [38.8, 12], [38.9, 13], [39.15, 14], [39.3, 15], [39.65, 15], [39.75, 16], [40.3, 16], [40.45, 17], [40.6, 18], [40.8, 19], [40.95, 20]), x: SW[0], z: SW[1]};
  const q: Act = t < 41.02 ? p : {...p, ...bailaP(t)};
  const tl: Act = {x: SW[0] + 1180, z: SW[1] - 40, v: -1, ...(t < 38.9 ? baile(t) : t >= 40.95 ? baile(t, 3) : t < 39.06 ? {h: 'a', k: 'oye-2'} : quieto(t, t < 39.5 ? [0, 0] : t < 40.9 ? [9, 3] : [4, 0]))};
  const solo = t >= 40.1 && t < 40.75;   // acercamiento a la palanca: él queda fuera
  return mas(festival(c, t, id, src, {gente: false}), interruptor(c, 0), {z: SW[1] + 1, s: manija(c, q.k)}, actua(c, t, id, src, q, 50), ...(solo ? [] : [actua(c, t, id, src, tl, 90)]));
};
/** apaga la lámpara del pasillo: encendida queda bajo el pico de la paloma y parece otro pico */
const focoFundido = (c: Cam): Cosa => {
  const [X, Y, s] = proy(c, [CASA_N.x, 0, CASA_N.z]); const k = CASA_N.u * s, x = X + (840 - CASA_N.col) * k, y = Y + (816 - CASA_N.piso) * k;
  return {z: FACHADA - 5, s: `<ellipse cx="${n(x)}" cy="${n(y + 3 * k)}" rx="${n(24 * k)}" ry="${n(12.5 * k)}" fill="#8a5636"/><ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(22 * k)}" ry="${n(8 * k)}" fill="#2e2228" stroke="${TINTA}" stroke-width="${n(k * 0.9)}"/>`};
};
const TOMAS: Toma[] = [
  // 1. todos bailan; la paloma sube la palanca; se quedan congelados y él sigue
  {t: 0, a: [200, -700, 1500, 900], b: [230, -420, 1480, 900], hace: (c, t, id, src) => mas(festival(c, t, id, src, {}), actua(c, t, id, src, {x: 440, z: 2300, ...baile(t)}, 30))},
  {t: 1, a: [1955, 250, 960, 870], b: [1955, 420, 960, 870], hace: (c, t, id, src) => { const p: Act = {...actuacion('palanca', t, [1, 3], [1.14, 4], [1.28, 5], [1.5, 5], [1.74, 8]), x: SW[0], z: SW[1]}; return mas(festival(c, t, id, src, {gente: false, farol: false}), interruptor(c, t >= 1.7 ? 1 : 0), {z: SW[1] + 1, s: manija(c, p.k)}, actua(c, t, id, src, p, 50)); }},
  {t: T_LUZ, a: [230, -760, 1500, 900], b: [240, -560, 1480, 900], hace: (c, t, id, src) => mas(festival(c, t, id, src, {prendida: true}), actua(c, t, id, src, {x: 440, z: 2300, ...baile(t)}, 30))},
  // 2. Ibiza: nadie. La única clienta es una lata, y la paloma la revisa
  {t: 2.58, a: [-150, -3000, 1900, 900], b: [-190, -2350, 1750, 900], hace: (c, t, id, src) => mas(ibiza(c, t, id, src, {}), ...conCadena(c, t, id, src, actuacion('lata', t, [3.7, 1], [3.95, 3]), P_G, [-9]))},
  {t: 4.2, a: [130, -900, 260, 1200], b: [100, -800, 250, 1200], hace: (c, t, id, src) => mas(ibiza(c, t, id, src, {}), lataRueda(c, 340 + 330 * Math.pow(1 - cl(t - 4.2), 1.7), 1000), ...conCadena(c, t, id, src, {h: 'a', k: 'lata-3'}, P_G, [-9]))},
  {t: 5.2, a: [-130, -1750, 1050, 850], b: [-290, -1500, 1050, 850], hace: (c, t, id, src) => {
    const a = actuacion('lata', t, [5.2, 3], [5.45, 6], [5.62, 6], [5.8, 8], [5.9, 9], [6.1, 9], [6.2, 10], [6.3, 11], [6.45, 12], [6.58, 13], [6.66, 14], [6.8, 14], [7, 18], [7.2, 21], [7.27, 22], [7.36, 23], [7.5, 24]);
    const pasa = entre(t, 7.04, 7.2), x = mezcla(P_G, P_L, pasa);
    const entra = cl((t - 7.18) / 0.42);
    return mas(ibiza(c, t, id, src, {}), focoFundido(c), lataRueda(c, 340 - 340 * entra, mezcla(1130, 1700, entra)), ...conCadena(c, t, id, src, a, x, [6.94, 7.1, 7.2], 46 * Math.sin(pasa * Math.PI)));
  }},
  {t: 7.6, a: [330, 250, 1500, 960], b: [330, 480, 1540, 960], hace: (c, t, id, src) => mas(ibiza(c, t, id, src, {}))},
  // 3. 1976: el filósofo y su letrero
  {t: 9.22, a: [-60, -650, 1350, 960], b: [-90, -250, 1350, 960], hace: (c, t, id, src) => {
    const e = mas(ibiza(c, t, id, src, {dia: true, cabina: false}), {z: FACHADA - 10, s: letrero(c, t, 'tabla', 0.012 * Math.pow(1 - (golpes(t) % 1), 4))}, escalera(c, src), garza(c, t, id, src, {...vuelta('clava', t, 7, 1), sobre: CLAVO}));
    return {...e, tapa: e.tapa + placa(t, 9.35, 11.5, '1976')};
  }},
  {t: 11.5, a: [-620, 960, 1740, 960], b: [-640, 1080, 1760, 960], hace: (c, t, id, src) => mas(ibiza(c, t, id, src, {dia: true, cabina: false}), {z: FACHADA - 10, s: letrero(c, t, 'tabla')}, escalera(c, src), garza(c, t, id, src, actuacion('clava', t, [11.5, 7], [11.6, 8], [11.74, 9], [11.9, 10], [12.1, 11])))},
  {t: 12.42, a: [-10, -420, 1420, 960], b: [30, -40, 1500, 960], hace: (c, t, id, src) => {
    const u = t - T_CAE;
    const cae = u < -0.5 ? 0 : u < 0 ? 0.02 * Math.sin((t - 14) * 40) : 1 - Math.exp(-u * 5) * Math.cos(u * 13);
    return mas(ibiza(c, t, id, src, {dia: true, cabina: false}), {z: FACHADA - 10, s: letrero(c, t, 'taller', cae)}, escalera(c, src), garza(c, t, id, src, actuacion('clava', t, [12.42, 11], [12.9, 11], [13, 12], [13.3, 12], [13.4, 13], [14, 13], [14.08, 14], [14.3, 14], [14.4, 15], [14.52, 15], [14.84, 18])));
  }},
  {t: 15.05, a: [-640, 1000, 1750, 960], b: [-640, 1060, 1760, 960], hace: (c, t, id, src) => mas(ibiza(c, t, id, src, {dia: true, cabina: false}), {z: FACHADA - 10, s: letrero(c, t, 'taller', 1)}, escalera(c, src), garza(c, t, id, src, actuacion('clava', t, [15.05, 19], [15.14, 20], [15.24, 20], [15.38, 22], [15.5, 23])))},
  // 4. hora de cerrar: ella cierra, él no
  {t: 15.55, a: [-320, -2050, 1150, 860], b: [-330, -1800, 1150, 860], hace: (c, t, id, src) => {
    const pasa = entre(t, 15.9, 16.12), x = mezcla(P_L, P_G, pasa);
    // se da la vuelta por la derecha (de lado, de espaldas) y se va caminando
    const se: Act = t < 17.5 ? {h: 'p', k: t < 17.2 ? 'vista-3' : 'vista-4', x: P_G, z: PZ, e: 0.94, sy: 1.05, u: t - (t < 17.2 ? 17.05 : 17.2), f: 0.5} : {h: 'p', k: `camina-${Math.floor((t - 17.5) * 22) % 8 + 1}`, x: P_G + 1100 * (t - 17.5), z: PZ};
    const puerta = t < 17.05 ? conCadena(c, t, id, src, actuacion('lata', t, [15.6, 24], [15.9, 21], [16.3, 17], [16.5, 16], [16.62, 16], [16.85, 13], [16.97, 13], [17.05, 14]), x, [15.95, 16.15, 16.5], 46 * Math.sin(pasa * Math.PI))
      : [...conCadena(c, t, id, src, {h: 'a', k: 'lata-14'}, P_G, [16.5]).slice(0, 2), actua(c, t, id, src, se, 50)];
    const e = mas(ibiza(c, t, id, src, {}), focoFundido(c), {z: PZ, s: reloj(c, t)}, mesita(c, src, 820, 2500, 0), mesita(c, src, 1500, 3000, 1), ...puerta);
    return {...e, tapa: e.tapa + placa(t, 15.65, 16.8, '1984', 190, 0.72)};
  }},
  {t: 18, a: [-1010, 180, 1375, 960], b: [-960, 480, 1330, 960], hace: (c, t, id, src) => { const m = deCerca(c, t, id, src), q = lucesDJ(c, t + SOLO.corre - SOLO.entra, id, mezcla(0.7, 0.4, cl((t - 18) / 1.2))); return {...m, fondo: m.fondo + q.cuarto, tapa: q.aire}; }},
  {t: 20.2, a: [40, -1000, 1350, 880], b: [10, -700, 1330, 880], hace: (c, t, id, src) => mas(ibiza(c, t, id, src, {barda: false}), mesita(c, src, 1250, 2950, 0), mesita(c, src, 560, 3250, 1),
    actua(c, t, id, src, {x: -560, z: 2350, ...vuelta('bano', t, 6, 1)}, 70), actua(c, t, id, src, {x: 50, z: 2450, ...vuelta('barre', t, 12, 2, 0.17)}, 71), actua(c, t, id, src, {x: 680, z: 2300, v: -1, ...vuelta('cable', t, 6, 1, 0.33)}, 72))},
  // 5. se oye afuera; los que ya se iban regresan
  {t: 21.6, a: [-490, -2700, 1250, 880], b: [250, -2550, 1250, 880], hace: (c, t, id, src) => { return {...mas(afuera(c, t, src), ...SE_VAN.map(([k, x0, z, e, oye], i) => { const x = camino(t, x0, oye); return actua(c, t, id, src, {h: 'f', k, x, z, e, ...andaF(x, i)}, 80 + i); }), actua(c, t, id, src, tlacCamino(t), 90))}; }},
  {t: 23.4, a: [740, -1800, 1150, 900], b: [1380, -1600, 1150, 900], hace: (c, t, id, src) => mas(afuera(c, t, src), ...SE_VAN.map(([k, x0, z, e, oye], i) => { const x = camino(t, x0, oye); return actua(c, t, id, src, {h: 'f', k, x, z, e, ...andaF(x, i)}, 80 + i); }), actua(c, t, id, src, tlacCamino(t), 90))},
  {t: 24.95, a: [1040, -2750, 1300, 880], b: [800, -2600, 1300, 880], hace: (c, t, id, src) => mas(afuera(c, t, src),
    ...SE_VAN.map(([k, x0, z, e, oye], i) => { const x = camino(t, x0, oye); const ve = t >= oye + 0.12; return actua(c, t, id, src, {h: 'f', k, x, z, e, v: ve ? -1 : 1, u: t - (ve ? oye + 0.12 : oye), f: 1, ...(t < oye || t > REGRESA ? andaF(x * (t > REGRESA ? 0.8 : 1), i) : {})}, 80 + i); }), actua(c, t, id, src, tlacCamino(t), 90))},
  {t: 25.6, a: [-430, -1900, 1350, 880], b: [-430, -1250, 1350, 880], hace: (c, t, id, src) => {
    const e = ibiza(c, t, id, src, {fiesta: t > 26.2});
    const gente = ENTRAN.map(([k, x0, x1, sale], i) => { const u = cl((t - sale) / 0.62); return actua(c, t, id, src, {h: 'f', k, x: mezcla(x0, x1, suave(cl(u * 1.5))), z: mezcla(850, 2500, u), e: 1.12, v: x0 > -430 ? -1 : 1, ...andaF(u * 1500, i)}, 80 + i); });
    // el tlacuache se mete con ellos, con toda calma
    const zt = mezcla(760, 1750, cl((t - 25.72) / 0.78));
    const i = Math.floor(zt / VUELTA.atras * 8 + 1e-6) % 8;
    return mas(e, ...gente, actua(c, t, id, src, {h: 't', k: `atras-${i + 1}`, x: -430, z: zt, y: -CERCA[i % 4]}, 90));
  }},
  // 6. nace el after
  {t: T_DROP, a: [-260, -1000, 1600, 880], b: [-150, -450, 1550, 880], hace: (c, t, id, src) => mas(ibiza(c, t, id, src, {fiesta: true}), ...GENTE_DROP.map(([k, x, z, e, v], i) => actua(c, t, id, src, EMPLEADO[k] ? {x, z, v, ...(k === 'taquero' ? vuelta('barre', t, 12, 2, 0.17) : vuelta('bano', t, 6, 1))} : {h: 'f', k, x, z, e, v, ...bota(t, i, 1.2)}, 100 + i)), actua(c, t, id, src, {x: -230, z: 1900, ...baile(t)}, 90))},
  {t: 28.5, a: [-330, -1450, 1100, 880], b: [-380, -1250, 1100, 880], hace: (c, t, id, src) => {
    const fila = ['mosca', 'alpaca', 'grandote', 'murcielago', 'promotor', 'casete', 'sapo'].map((k, i) => { const x = 790 + i * 640 - 1500 * (t - 28.35); return actua(c, t, id, src, {h: 'f', k, x, z: 1950 + (i % 2) * 130, e: 1.1, v: -1, ...andaF(x, i)}, 110 + i); });
    return mas(ibiza(c, t, id, src, {fiesta: true}), ...fila, ...conCadena(c, t, id, src, actuacion('lata', t, [28.5, 21], [28.62, 22], [28.74, 23], [29.05, 23], [29.2, 24]), P_L, [28.5]));
  }},
  // 7. Tulum
  {t: 30, a: [0, -2700, 2000, 1130], b: [0, -1100, 1800, 1130], hace: (c, t, id, src) => { const e = festival(c, t, id, src, {cincuenta: true}); return {...e, tapa: hojas(src, t, 0.25 + 0.3 * (t - 30)) + e.tapa}; }},
  {t: 32.2, a: [150, -1350, 1080, 900], b: [170, -1120, 1060, 900], hace: (c, t, id, src) => {
    const a = actuacion('pulsera', t, [32.2, 2], [32.3, 4], [32.38, 5], [32.44, 6], [32.54, 8], [32.76, 8], [32.84, 9], [32.96, 11], [33.06, 13], [33.34, 13], [33.44, 14], [33.56, 14], [33.64, 15], [33.78, 16]);
    const q = ROSA[+a.k.split('-')[1]];
    const placaP = q ? fecha(q[0], q[1], 1, -4) : '';
    return mas(festival(c, t, id, src, {gente: false}), actua(c, t, id, src, {...a, x: 150, z: PZ, sombra: 560, sobre: placaP}, 50));
  }},
  {t: 33.95, a: [330, -1900, 1600, 900], b: [200, -1000, 1550, 900], hace: (c, t, id, src) => {
    const z = 700 + 900 * (t - 33.95);
    const i = Math.floor(z / VUELTA.atras * 8 + 1e-6) % 8;
    const e = mas(festival(c, t, id, src, {}), cosa(c, src, 'palma', -620, 1500, 4.6), cosa(c, src, 'palma2', 1250, 1500, 4.8), actua(c, t, id, src, {h: 't', k: `atras-${i + 1}`, x: 260, z, y: -CERCA[i % 4]}, 90));
    return {...e, tapa: hojas(src, t, 0.5 * (t - 33.95)) + e.tapa};
  }},
  // 8. ¿te vas o te quedas?
  {t: 35.5, a: [300, -80, 1300, 900], b: [300, 100, 1300, 900], hace: (c, t, id, src) => mas(festival(c, t, id, src, {}), actua(c, t, id, src, {x: 440, z: 2300, ...(t < 35.95 ? baile(t) : {...quieto(t, t < 36.3 ? [0, 0] : t < 36.75 ? [-8, 2] : [0, 0]), u: t - 35.95})}, 90))},
  {t: 37, a: [0, 3100, 1250, 1010], b: [0, 3350, 1250, 1010], hace: (c, t, id, src) => { const e = festival(c, t, id, src, {gente: false, cerca: true}); return {...e, tapa: e.tapa + penumbra(id, '#1b1338', 0.8)}; }},
  {t: 38.35, a: [SW[0] + 590, -1100, 1150, 920], b: [SW[0] + 590, -850, 1130, 920], hace: (c, t, id, src) => FINAL(c, t, id, src)},
  {t: 40.1, a: [1925, 540, 840, 900], b: [1985, 650, 840, 900], hace: (c, t, id, src) => FINAL(c, t, id, src)},
  {t: 40.75, a: [SW[0] + 590, -900, 1130, 920], b: [SW[0] + 590, -800, 1130, 920], hace: (c, t, id, src) => FINAL(c, t, id, src)},
  {t: 41.25, a: [420, -1100, 1500, 900], b: [200, -700, 1500, 900], hace: (c, t, id, src) => mas(festival(c, t, id, src, {}), actua(c, t, id, src, {x: 440, z: 2300, ...baile(t, 3)}, 30), actua(c, t, id, src, t < 41.85 ? {x: -190, z: 2480, ...bailaP(t)} : {h: 'p', k: `camina-${Math.floor((t - 41.85) * 14) % 8 + 1}`, x: -190 - 1500 * Math.pow(t - 41.85, 1.15), z: 2480, v: -1}, 50))},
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
  const m = deCerca(c, SOLO.entra + u - SOLO.corre, id, src, {...(b < 2 ? vuelta('mezcla', u, 12, 2) : actuacion('mezcla', u, [2 * PULSO, 13], [3 * PULSO, 16], [3.35 * PULSO, 17], [3.7 * PULSO, 18])), x: CAB_X, y: 305, z: 3480, sombra: 0});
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
