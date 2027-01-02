/**
 * «Los refranes que se pelean» (Historia MX): el guajolote explica de pie, tranquilo, y las cartas enseñan cada refrán y lo que quiere decir.
 * Todo va en px de pantalla (1080×1920) menos los lugares pintados (2880×2880, `mira`). Dibujos de las cartas: scripts/cartas-refranes.py.
 */
import {TINTA, cl, g, golpe, mezcla, n, suave, type Src} from './caricatura';
import {OJOS, foto, r0, serie, techo} from './caricaturaPescado';
import BOCAS from './bocasRefranes.json';
import CARTAS from './cartasRefranes.json';
import HOJAS from './hojasRefranes.json';
import VIEJAS from './hojasHistoria.json';

export const DURA_R = 45.5;
interface V {x: number; y: number; k: number}
type Hoja = {w: number; h: number; cx: number; piso: number};
type Juego = 'alas' | 'abuela' | 'quijote';
const M: Record<Juego, Hoja> = {alas: HOJAS['alas-guajolote'], abuela: HOJAS.abuela, quijote: HOJAS.quijote};
const RUTA: Record<Juego, string> = {alas: 'guajolote/alas-', abuela: 'abuela/', quijote: 'quijote/'};
const AZUL = '#7794c6';
const PLUMA = '#54413a';
const PAPEL = '#fff3d6';
const ROJO = '#a8362a';
const VERDE = '#3f8a5c';
const MARINO = '#22335f';

const lugar = (src: Src, a: string) => foto(src(`assets/refranes/${a}.webp`), 0, 0, 2880, 2880);
/** lo que se ve con la cámara c, sin salirse nunca de la pintura */
const mira = (c: V, s: string) => g(`translate(540 960) scale(${Math.round(c.k * 1e4) / 1e4}) translate(${n(-cl(c.x, 545 / c.k, 2880 - 545 / c.k))} ${n(-cl(c.y, 965 / c.k, 2880 - 965 / c.k))})`, s);

/* ------------------------------------------------ personajes */
interface Fig {q: Juego; i: number | string; x: number; y: number; e: number; v?: 1 | -1; tras?: string; sobre?: string; sombra?: number; dsx?: number; sy?: number; giro?: number}
const fig = (src: Src, f: Fig) => {
  const m = M[f.q];
  const sy = f.sy ?? 1;
  return (f.sombra === 0 ? '' : `<ellipse cx="${n(f.x + (f.dsx ?? 0))}" cy="${n(f.y + 4)}" rx="${n((f.sombra ?? 190) * f.e)}" ry="${n(24 * f.e)}" fill="#2a1420" opacity=".28"/>`)
    + g(`translate(${n(f.x)} ${n(f.y)}) rotate(${n(f.giro ?? 0)}) scale(${n((f.v ?? 1) * f.e * (2 - sy) * 1e3) / 1e3} ${n(f.e * sy * 1e3) / 1e3}) translate(${-m.cx} ${-m.piso})`, (f.tras ?? '') + foto(src(`assets/elenco-historia/${RUTA[f.q]}${f.i}.webp`), 0, 0, m.w, m.h) + (f.sobre ?? ''));
};
/** la forma del pico sale de la voz: scripts/refranes.py → bocasRefranes.json, 15 dibujos por segundo */
const boca = (t: number) => (BOCAS[Math.floor(t * 15 + 1e-6)] ?? 'M') as 'M' | 'C' | 'I' | 'E' | 'A' | 'O';
const cabeza = (t: number, de: 'lado' | 'frente') => (de === 'lado' ? {M: 25, C: 25, I: 25, E: 26, A: 27, O: 28} : {M: 7, C: 7, I: 29, E: 30, A: 31, O: 32})[boca(t)];
const PARPADEA = [0.9, 3.05, 6.1, 7.7, 10.45, 13.1, 15.3, 20.2, 21.2, 24.35, 26.9, 29.5, 31.9, 33.3, 41.5, 43.5];
const FUERTE = [0.75, 2.3, 4.6, 5.45, 7.3, 8.55, 9.85, 11.0, 11.95, 13.25, 14.35, 15.85, 20.95, 21.85, 23.2, 23.65, 24.1, 25.4, 26.95, 27.9, 28.5, 29.3, 30.6, 31.0, 31.7, 33.0, 34.6, 35.6, 38.5, 39.4, 40.9, 42.0, 42.45, 42.75, 43.3];
/** un peso de cuerpo en la sílaba fuerte */
const pulso = (t: number) => Math.max(...FUERTE.map((q) => (t < q - 0.07 ? 0 : t < q ? (t - q + 0.07) / 0.07 : 1 - suave((t - q) / 0.25))));
const ladeo = (t: number) => FUERTE.reduce((a, q, k) => a + suave((t - q + 0.07) / 0.14) * (1 - suave((t - q - 0.15) / 0.55)) * 2.2 * (k % 2 ? 1 : -1), 0);
/** el que cuenta: cuerpo sin cabeza y encima la cabeza con el pico que toca. Casi quieto: la pantalla es de lo que explica */
const CALMA = 0.35;
const habla = (src: Src, t: number, f: Omit<Fig, 'i' | 'q'> & {i: number; de: 'lado' | 'frente'; cab?: number}) => {
  const k = f.cab ?? cabeza(t, f.de);
  const cierra = PARPADEA.some((a) => t >= a && t < a + 0.1);
  const par = cierra ? (OJOS[k] ?? []).map(([x0, y0, x1, y1]) => `<path d="M${x0 - 1} ${y0 - 7}H${x1 + 1}V${y0 + 4}C${x1 - 2} ${y1 - 4} ${x0 + (x1 - x0) * 0.72} ${y1 + 1} ${(x0 + x1) / 2} ${y1 + 1}S${x0 + 2} ${y1 - 4} ${x0 - 1} ${y0 + 4}Z" fill="${AZUL}"/>`).join('') : '';
  const cab = `<ellipse cx="376" cy="369" rx="48" ry="24" fill="${PLUMA}"/>` + g(`translate(376 383) rotate(${n(CALMA * ladeo(t))}) translate(${f.de === 'lado' ? -386.5 : -383.5} -425)`, foto(src(`assets/elenco-historia/guajolote/cab-${k}.webp`), 0, 0, 641, 480) + par);
  return fig(src, {...f, q: 'alas', i: `${f.i}-c`, sy: 1 - 0.04 * CALMA * pulso(t), giro: CALMA * ladeo(t), sobre: cab});
};
const abuela = (src: Src, i: number, x: number, y: number, e: number, v: 1 | -1 = 1, o: Partial<Fig> = {}) => fig(src, {q: 'abuela', i, x, y, e, v, ...o});
/** llega y se pasa un poco */
const llega = (u: number) => { const s = cl(u); return 1 - (1 - s) ** 3 + 0.12 * Math.sin(s * Math.PI) * s; };

/* ------------------------------------------------ lugares: el fondo se queda quieto y un poco apagado */
const halo = (id: string, x: number, y: number, r: number, color: string, op: number, mezclado = '') => `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${x}" cy="${y}" r="${r}"><stop offset="0" stop-color="${color}" stop-opacity="${n(op * 1e3) / 1e3}"/><stop offset=".45" stop-color="${color}" stop-opacity="${n(op * 450) / 1e3}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient><rect width="2880" height="2880" fill="url(#${id})"${mezclado && ` style="mix-blend-mode:${mezclado}"`}/>`;
/** de noche: el cuarto se apaga hacia las orillas y la vela de la repisa alumbra la cama */
const noche = `<radialGradient id="noche" gradientUnits="userSpaceOnUse" cx="1560" cy="1620" r="1350"><stop offset=".3" stop-color="#0b1236" stop-opacity="0"/><stop offset="1" stop-color="#0b1236" stop-opacity=".62"/></radialGradient><rect width="2880" height="2880" fill="url(#noche)"/>`;
const flama = (t: number) => { const l = Math.sin(t * 9) * Math.sin(t * 5.3); return halo('vela', 1991, 1010, 900, '#ffb04a', 0.5 + 0.05 * l) + `<path d="M1991 ${n(945 - 8 * l)}C${n(2016 + 4 * l)} 985 2012 1026 1991 1028C1970 1026 1966 985 1991 ${n(945 - 8 * l)}Z" fill="#ffc83d" stroke="${TINTA}" stroke-width="6" stroke-linejoin="round"/><path d="M1991 985C2001 1003 1999 1020 1991 1020S1981 1003 1991 985Z" fill="#fff3d6"/>`; };
const fuego = (t: number) => { const l = 0.5 + 0.5 * Math.sin(t * 11) * Math.sin(t * 6.1); return halo('fuego', 1360, 1850, 760, '#ffc04a', 0.7 + 0.2 * l, 'soft-light'); };
const vapor = (t: number, x: number, y: number, e = 1) => [0, 1, 2].map((i) => { const s = (t * 0.45 + i * 0.33) % 1; return `<path d="M${n(x + (i - 1) * 70 * e)} ${n(y - 210 * s * e)}q${n(30 * e)} ${n(-40 * e)} 0 ${n(-80 * e)}t0 ${n(-80 * e)}" fill="none" stroke="#fff6e3" stroke-width="${n(13 * e)}" stroke-linecap="round" opacity="${n(0.6 * Math.sin(s * Math.PI))}"/>`; }).join('');
/** la noche entra por la ventana de la izquierda y el fondo se apaga hacia el otro lado */
const luna2 = `<linearGradient id="sombraV" x1="0" y1="0" x2="1" y2="0"><stop offset=".35" stop-color="#160c2c" stop-opacity="0"/><stop offset=".85" stop-color="#160c2c" stop-opacity=".5"/></linearGradient><rect width="2880" height="2880" fill="url(#sombraV)"/><linearGradient id="rayo" gradientUnits="userSpaceOnUse" x1="0" y1="1150" x2="0" y2="2880"><stop offset="0" stop-color="#c3d0ff" stop-opacity="0"/><stop offset=".4" stop-color="#c3d0ff" stop-opacity=".16"/><stop offset="1" stop-color="#c3d0ff" stop-opacity=".06"/></linearGradient><path d="M700 1150L760 1750L1230 2880H2130L1000 1150Z" fill="url(#rayo)"/>`;
const apaga = (o: number) => r0(-20, -20, 1120, 1960, '#150e2a', `opacity="${o}"`);
/** recorrido de la cámara del fondo: [segundo, x, acercamiento]; dos claves en el mismo segundo = corte. El piso se queda a la misma altura */
type Clave = [number, number, number];
const camara = (t: number, l: Clave[], piso: number, alto: number): V => {
  const i = l.reduce((a, q, k) => (t >= q[0] - 1e-6 ? k : a), 0);
  const [a, b] = [l[i], l[Math.min(i + 1, l.length - 1)]];
  const s = b[0] > a[0] ? cl((t - a[0]) / (b[0] - a[0])) : 0;
  const k = mezcla(a[2], b[2], s);
  return {x: mezcla(a[1], b[1], s), y: piso - alto / k, k};
};
const RECAMARA: Clave[] = [[0, 1080, 0.92], [3.62, 1150, 0.97], [7.05, 1290, 1.0], [10.5, 1370, 1.07], [10.5, 1640, 0.9], [13.75, 1560, 1.0], [41.7, 1230, 1.06], [45.5, 1080, 0.92]];
const COCINA: Clave[] = [[20.2, 1420, 0.8], [23.42, 1420, 0.9], [23.42, 1180, 0.96], [24.6, 1210, 1.0], [24.6, 1680, 0.9], [26.1, 1640, 0.96], [26.1, 1280, 0.84], [28, 1330, 0.9], [28, 1600, 0.9], [29.85, 1560, 0.97], [29.85, 1400, 0.82], [32.5, 1420, 0.92], [32.5, 1760, 0.94], [36.45, 1660, 1.04], [36.45, 1130, 0.94], [40.15, 1230, 1.04], [40.15, 1420, 0.94], [41.7, 1420, 1.0]];
const recamara = (src: Src, t: number) => mira(camara(t, RECAMARA, 1910, 488), lugar(src, 'recamara') + noche + flama(t)) + apaga(0.18) + techo('re', 0.6);
const cocina = (src: Src, t: number) => mira(camara(t, COCINA, 1960, 386), lugar(src, 'cocina') + fuego(t) + vapor(t, 1510, 1330, 0.8)) + apaga(0.22) + techo('co', 0.66);
/** lo que explica: se acerca despacio durante la toma [a, b] y, si otra cosa entra después, sale por la izquierda */
const plano = (t: number, a: number, b: number, s: string, o: {e?: number; sale?: boolean} = {}) => {
  const k = 1 + (o.e ?? 0.05) * cl((t - a) / (b - a));
  const f = o.sale === false ? 0 : cl((t - b + 0.13) / 0.13);
  return g(`translate(${n(900 - 1150 * f * f)} 400) scale(${n(k * 1e4) / 1e4}) translate(-900 -400)`, s);
};
const venta = (src: Src, c: V, s: string) => mira(c, lugar(src, 'venta') + luna2 + s + halo('claro', 760, 1350, 1300, '#cfdcff', 0.75, 'soft-light')) + techo('ve', 0.6);
const piso = (cx: number, cy: number, rx: number) => `<ellipse cx="${cx + 36}" cy="${cy}" rx="${rx}" ry="${n(18 + rx * 0.04)}" fill="#1c0f24" opacity=".34"/>`;
const dq = (src: Src, i: number) => (i < 3 ? piso(1171, 2303, 125) : i < 7 ? piso(1115, 2303, 135) : '') + (i < 9 ? piso(1590, 2303, 345) : piso(1495, 2303, 440)) + fig(src, {q: 'quijote', i, x: 1900, y: 2310, e: 1.05, sombra: 0});
/** tira de papel con un refrán escrito */
const tira = (x: number, y: number, e: number, giro: number, l: string[], t: number, tam = 50) => {
  const w = Math.max(...l.map((q) => q.length)) * tam * 0.9 + 62;
  const h = l.length * tam * 1.2 + 44;
  const o = 7 * Math.sin(t * 5);
  return g(`translate(${n(x)} ${n(y)}) rotate(${n(giro + 1.5 * Math.sin(t * 3))}) scale(${n(e * 1e3) / 1e3})`, `<path d="M${n(-w / 2)} ${n(-h / 2 + o)}Q${n(-w / 4)} ${n(-h / 2 - 12 + o)} 0 ${n(-h / 2)}T${n(w / 2)} ${n(-h / 2 - o)}V${n(h / 2 - o)}Q${n(w / 4)} ${n(h / 2 + 12 - o)} 0 ${n(h / 2)}T${n(-w / 2)} ${n(h / 2 + o)}Z" fill="#fff3d6" stroke="${TINTA}" stroke-width="7" stroke-linejoin="round"/>`
    + l.map((q, i) => `<text y="${n((i - (l.length - 1) / 2) * tam * 1.2 + tam * 0.35)}" font-family="Unbounded, Inter, sans-serif" font-weight="800" font-size="${tam}" text-anchor="middle" fill="#a8362a">${q}</text>`).join(''));
};

/* ------------------------------------------------ letras y papeles */
const letra = (x: number, y: number, tam: number, s: string, c: string, o: {f?: string; w?: number; a?: string; extra?: string} = {}) => `<text x="${n(x)}" y="${n(y)}" font-family="${o.f ?? 'Unbounded, Inter, sans-serif'}" font-weight="${o.w ?? 800}" font-size="${tam}" text-anchor="${o.a ?? 'middle'}" fill="${c}" ${o.extra ?? ''}>${s}</text>`;
const INTER = {f: 'Inter, sans-serif', w: 700};
const caja = (x: number, y: number, w: number, h: number, r: number, c: string, orilla = 7) => `<rect x="${n(x - w / 2 + 9)}" y="${n(y - h / 2 + 13)}" width="${w}" height="${h}" rx="${r}" fill="#120a1e" opacity=".38"/><rect x="${n(x - w / 2)}" y="${n(y - h / 2)}" width="${w}" height="${h}" rx="${r}" fill="${c}" stroke="${TINTA}" stroke-width="${orilla}"/>`;
/** aparece con un empujoncito en el segundo t0 */
const sale = (t: number, t0: number, x: number, y: number, s: string) => (t < t0 ? '' : g(`translate(${n(x)} ${n(y)}) scale(${n(llega((t - t0) / 0.28) * 1e3) / 1e3}) translate(${n(-x)} ${n(-y)})`, s));
/** la nota que explica: un rótulo chico y una o dos líneas */
const nota = (t: number, t0: number, rotulo: string, l: string[], o: {x?: number; y?: number; w?: number; tam?: number; c?: string} = {}) => {
  const [x, y, w, tam] = [o.x ?? 668, o.y ?? 1330, o.w ?? 530, o.tam ?? 47];
  const h = 92 + l.length * tam * 1.2;
  const r = rotulo.length * 20 + 56;
  return sale(t, t0, x, y, caja(x, y, w, h, 20, '#fffdf6') + `<rect x="${n(x - w / 2 + 26)}" y="${n(y - h / 2 - 26)}" width="${r}" height="52" rx="12" fill="${o.c ?? ROJO}" stroke="${TINTA}" stroke-width="6"/>`
    + letra(x - w / 2 + 26 + r / 2, y - h / 2 + 9, 24, rotulo, '#fff') + l.map((q, i) => letra(x - w / 2 + 34, y - h / 2 + 44 + tam * (1 + i * 1.2), tam, q, '#241528', {...INTER, a: 'start'})).join(''));
};
const pildora = (x: number, y: number, s: string, c: string, e = 1, tam = 34) => g(`translate(${n(x)} ${n(y)}) scale(${n(e * 1e3) / 1e3})`, caja(0, 0, s.length * tam * 0.84 + 56, tam * 2.1, tam, c, 6) + letra(0, tam * 0.36, tam, s, '#fff'));
const palomita = (x: number, y: number, e: number) => g(`translate(${x} ${y}) scale(${n(e * 1e3) / 1e3})`, `<circle r="46" fill="${VERDE}" stroke="${TINTA}" stroke-width="7"/><path d="M-21 2L-5 19L23 -17" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>`);
/** flecha que se dibuja sola (s de 0 a 1) */
const flecha = (id: string, d: string, s: number, punta: [number, number, number], c = '#ffc83d') => (s <= 0 ? '' : `<mask id="${id}" maskUnits="userSpaceOnUse" x="-100" y="-100" width="1300" height="2100"><path d="${d}" pathLength="1" fill="none" stroke="#fff" stroke-width="40" stroke-linecap="round" stroke-dasharray="1" stroke-dashoffset="${n((1 - s) * 1e3) / 1e3}"/></mask><g mask="url(#${id})"><path d="${d}" fill="none" stroke="${TINTA}" stroke-width="23" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="11" stroke-linecap="round"/></g>`
  + (s > 0.93 ? g(`translate(${punta[0]} ${punta[1]}) rotate(${punta[2]})`, `<path d="M-8 -27L32 0L-8 27Z" fill="${c}" stroke="${TINTA}" stroke-width="7" stroke-linejoin="round"/>`) : ''));

/* ------------------------------------------------ las cartas: 520×800, ventana de 452×582 */
const figura = (src: Src, q: keyof typeof CARTAS, x: number, y: number, e: number, v: 1 | -1 = 1) => { const [w, h] = CARTAS[q]; return `<ellipse cx="${x}" cy="${y - 2}" rx="${n(w * e * 0.48)}" ry="13" fill="#1a1020" opacity=".3"/>` + g(`translate(${n(x)} ${n(y)}) scale(${n(v * e * 1e3) / 1e3} ${n(e * 1e3) / 1e3})`, foto(src(`assets/refranes/cartas/${q}.webp`), -w / 2, -h, w, h)); };
const cosa = (src: Src, a: 'despertador' | 'camaron', x: number, y: number, e: number, giro = 0) => { const [w, h] = HOJAS.cosas[a]; return g(`translate(${n(x)} ${n(y)}) rotate(${n(giro)}) scale(${n(e * 1e3) / 1e3})`, foto(src(`assets/refranes/${a}.webp`), -w / 2, -h, w, h)); };
const mano = (ang: number, l: number, w: number, c = TINTA) => `<path d="M0 0L${n(l * Math.sin(ang))} ${n(-l * Math.cos(ang))}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
/** despertador con la hora h (en horas con decimales) */
const reloj = (src: Src, x: number, y: number, e: number, h: number, giro = 0) => g(`translate(${n(x)} ${n(y)}) rotate(${n(giro)}) scale(${n(e * 1e3) / 1e3})`, foto(src('assets/refranes/despertador.webp'), -233, -607, 466, 607)
  + g('translate(-6 -241)', Array.from({length: 12}, (_, i) => `<path d="M${n(152 * Math.sin(i * Math.PI / 6))} ${n(-152 * Math.cos(i * Math.PI / 6))}L${n((i % 3 ? 138 : 124) * Math.sin(i * Math.PI / 6))} ${n(-(i % 3 ? 138 : 124) * Math.cos(i * Math.PI / 6))}" stroke="${TINTA}" stroke-width="${i % 3 ? 8 : 13}" stroke-linecap="round"/>`).join('') + mano((h % 12) * Math.PI / 6, 82, 19) + mano((h % 1) * 2 * Math.PI, 124, 13, ROJO) + `<circle r="15" fill="${TINTA}"/>`));
type Dib = (src: Src, t: number, id: string) => string;
const cerros = (a: string, b: string, piso: string) => `<path d="M-10 372Q90 268 190 340T462 300V600H-10Z" fill="${a}" stroke="${TINTA}" stroke-width="6"/><path d="M-10 440Q130 372 260 424T470 396V600H-10Z" fill="${b}" stroke="${TINTA}" stroke-width="6"/><path d="M-10 486H470V600H-10Z" fill="${piso}" stroke="${TINTA}" stroke-width="6"/>`;
/** amanece mientras ella ya tiene la canasta llena */
const amanece = (t0: number): Dib => (src, t) => {
  const s = suave((t - t0) / 1.5);
  const rayos = Array.from({length: 12}, (_, i) => g(`rotate(${n(i * 30 + 9 * (t - t0))})`, `<path d="M-9 -98L0 -138L9 -98Z" fill="#fff0a8"/>`)).join('');
  return r0(0, 0, 452, 582, '#f08a4a') + `<path d="M0 150H452V582H0Z" fill="#f7a955"/><path d="M0 270H452V582H0Z" fill="#fbc874"/>` + g(`translate(322 ${n(mezcla(440, 196, s))})`, rayos + `<circle r="82" fill="#ffe06b" stroke="${TINTA}" stroke-width="6"/>`)
    + cerros('#8aa35a', '#5f8a4e', '#c98a4f') + figura(src, 'temprano', 196, 556, 0.6);
};
/** el reloj corre, pero la noche sigue igual */
const noChe = (t0: number): Dib => (src, t) => {
  const k = Math.max(0, t - t0);
  const h = 3 + Math.min(2, Math.floor(k / 0.55) + suave((k % 0.55) / 0.22)) * (k > 0 ? 1 : 0);
  const est = [[60, 70], [150, 40], [235, 110], [410, 70], [300, 50], [200, 200], [400, 210], [40, 230]].map(([x, y], i) => `<path d="M${x} ${y - 9}L${x + 3} ${y - 3}L${x + 9} ${y}L${x + 3} ${y + 3}L${x} ${y + 9}L${x - 3} ${y + 3}L${x - 9} ${y}L${x - 3} ${y - 3}Z" fill="#f4e6bd" opacity="${n(0.6 + 0.4 * Math.sin(t * 3 + i * 1.7))}"/>`).join('');
  return r0(0, 0, 452, 582, '#1d2b61') + est + `<path d="M352 92A58 58 0 1 0 404 176A46 46 0 1 1 352 92Z" fill="#f4e6bd" stroke="${TINTA}" stroke-width="6" stroke-linejoin="round"/>` + cerros('#2b4470', '#22365a', '#33415f') + figura(src, 'espera', 236, 560, 0.62)
    + reloj(src, 86, 222, 0.3, h, k > 0 && k < 1.3 ? 3 * Math.sin(t * 40) : 0);
};
/** la corriente se lo va llevando */
const camaron = (t0: number): Dib => (src, t) => {
  const s = cl((t - t0) / 2.7);
  const ondas = Array.from({length: 15}, (_, i) => { const y = 250 + (i * 97) % 330; const x = (((i * 151 + 210 * t) % 640) + 640) % 640 - 130; return `<path d="M${n(x)} ${y}q17 -9 34 0t34 0t34 0" fill="none" stroke="#a9dce2" stroke-width="6" stroke-linecap="round" opacity=".9"/>`; }).join('');
  const tul = (i: number) => { const x = (((i * 260 - 120 * t) % 720) + 720) % 720 - 120; const [w, h] = VIEJAS.cosas.tules; return foto(src('assets/pescado/tules.webp'), x, 246 - h * 0.24, w * 0.24, h * 0.24); };
  const [x, y] = [mezcla(150, 318, suave(s)), 486 + 9 * Math.sin(t * 3.6)];
  return r0(0, 0, 452, 582, '#8ecbd6') + `<path d="M-10 190Q110 120 230 176T470 150V300H-10Z" fill="#5f9a76" stroke="${TINTA}" stroke-width="6"/>` + tul(0) + tul(1) + tul(2) + `<path d="M-10 238Q120 226 240 236T470 230V600H-10Z" fill="#2f93a6" stroke="${TINTA}" stroke-width="6"/>` + ondas
    + cosa(src, 'camaron', x, y, 0.52, 4 * Math.sin(t * 2.6)) + `<path d="M${n(x - 180)} ${n(y - 12)}q22 -13 45 0t45 0t45 0t45 0t45 0t45 0t45 0t45 0V600H-20V${n(y - 12)}Z" fill="#2f93a6" opacity=".55"/><path d="M${n(x - 180)} ${n(y - 12)}q22 -13 45 0t45 0t45 0t45 0t45 0t45 0t45 0t45 0" fill="none" stroke="#dff8f8" stroke-width="9" stroke-linecap="round"/>`
    + [0, 1, 2].map((i) => `<path d="M${n(((i * 190 + 260 * t) % 600) - 90)} ${548 + (i % 2) * 14}h62m-20 -14l22 14l-22 14" fill="none" stroke="#dff8f8" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
};
const tarde: Dib = (src, t) => r0(0, 0, 452, 582, '#e2673c') + `<path d="M0 420H452V582H0Z" fill="#a8432c" stroke="${TINTA}" stroke-width="6"/>` + `<ellipse cx="226" cy="502" rx="150" ry="17" fill="#1a1020" opacity=".3"/>` + reloj(src, 226, 502, 0.72, 8.42, 2.5 * Math.sin(t * 34) * (t % 1 < 0.55 ? 1 : 0));
const cuarto = (c: string, d: string) => r0(0, 0, 452, 582, c) + `<path d="M0 462H452V582H0Z" fill="${d}" stroke="${TINTA}" stroke-width="6"/>`;
/** mal abotonada y con un pie descalzo; al ir despacio, esas dos cosas quedan bien */
const aro = (x: number, y: number, rx: number, ry: number) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="none" stroke="${TINTA}" stroke-width="15"/><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="none" stroke="#e2352a" stroke-width="8"/>`;
const prisa: Dib = (src, t) => cuarto('#e9a13c', '#b8632f') + [[18, 150, 92], [34, 236, 70], [14, 322, 96], [40, 408, 66]].map(([x, y, w], i) => `<path d="M${n(x + 14 * Math.sin(t * 20 + i * 2))} ${y}h${w}" stroke="#fff3d6" stroke-width="10" stroke-linecap="round"/>`).join('')
  + g(`translate(250 556) rotate(${n(9 + 1.5 * Math.sin(t * 17))})`, figura(src, 'prisa', 0, 0, 0.72)) + aro(288, 262, 66, 50) + aro(276, 548, 52, 27);
const calma = (t0: number): Dib => (src, t) => cuarto('#7db8a4', '#4b8a78') + figura(src, 'calma', 226, 556, 0.72) + [[338, 262], [338, 520]].map(([x, y], i) => palomita(x, y, 0.72 * (t0 > 90 ? 1 : t > t0 + i * 0.3 ? llega((t - t0 - i * 0.3) / 0.28) : 0))).join('');
const vacia: Dib = (_s, t) => r0(0, 0, 452, 582, '#fffdf6') + [190, 290, 390].map((y) => `<path d="M60 ${y}H392" stroke="#c9b48a" stroke-width="7" stroke-dasharray="20 15" stroke-linecap="round"/>`).join('') + (t % 0.8 < 0.45 ? `<path d="M64 120V176" stroke="${ROJO}" stroke-width="9" stroke-linecap="round"/>` : '') + letra(226, 520, 120, '?', '#e7d6ac');
/** s: de 0.5 (de canto) a 1 (de frente): así se voltea una carta y sale otra */
const carta = (src: Src, id: string, t: number, x: number, y: number, e: number, s: number, l: string[], d: Dib, giro = 0) => {
  const c = Math.cos(Math.PI * (1 - cl(s)));
  const frente = caja(0, 0, 520, 800, 30, PAPEL) + `<clipPath id="${id}"><rect width="452" height="582" rx="14"/></clipPath>` + g('translate(-226 -366)', `<g clip-path="url(#${id})">${d(src, t, id)}</g><rect width="452" height="582" rx="14" fill="none" stroke="${TINTA}" stroke-width="7"/>`)
    + l.map((q, i) => letra(0, 306 + (i - (l.length - 1) / 2) * 50, Math.min(42, 560 / Math.max(...l.map((z) => z.length))), q, ROJO)).join('');
  return g(`translate(${n(x)} ${n(y)}) rotate(${n(giro)}) scale(${n(e * Math.max(0.02, Math.abs(c)) * 1e3) / 1e3} ${n(e * (1 + 0.05 * Math.sin(cl(s) * Math.PI)) * 1e3) / 1e3})`, frente);
};
const MADRUGA = ['AL QUE', 'MADRUGA…'];
const TEMPRANO = ['NO POR MUCHO', 'MADRUGAR…'];

/* ------------------------------------------------ dónde se para el que cuenta */
const LADO = {x: 250, y: 2010, e: 0.95};
const CERCA = {x: 330, y: 2230, e: 1.42};
const pavo = (src: Src, t: number, i: number, de: 'lado' | 'frente' = 'lado', p: {x: number; y: number; e: number} = LADO) => habla(src, t, {i, de, ...p, sombra: 0});
const entre = (a: typeof LADO, b: typeof LADO, s: number) => ({x: mezcla(a.x, b.x, s), y: mezcla(a.y, b.y, s), e: mezcla(a.e, b.e, s)});

const MARCADOR = caja(540, 620, 800, 380, 28, '#2c4a3a', 12) + `<path d="M540 452V788" stroke="#dfe8d8" stroke-width="6" stroke-dasharray="18 14"/>` + letra(340, 530, 38, 'ABUELA', '#dfe8d8') + letra(740, 530, 38, 'YO', '#dfe8d8') + letra(340, 740, 190, '4', '#ffc83d') + letra(740, 740, 190, '0', '#dfe8d8');

/* ------------------------------------------------ tomas */
interface Toma {t: number; hace: (t: number, id: string, src: Src) => string}
const PILA = (src: Src, id: string, t: number, s = 0) => carta(src, id + 'b', t, mezcla(706, 668, s), mezcla(806, 790, s), 0.98, 1, TEMPRANO, noChe(5.2), mezcla(7, 0, s));   // la segunda carta se asoma detrás de la primera
const TOMAS: Toma[] = [
  // 1. al que madruga, Dios lo ayuda
  {t: 0, hace: (t, id, src) => recamara(src, t) + PILA(src, id, t) + carta(src, id + 'a', t, 668, 790, 0.98, 1, MADRUGA, amanece(0.4))
    + nota(t, 1.95, 'QUIERE DECIR', ['Empieza temprano', 'y te va a rendir'])
    + pavo(src, t, serie(t, [[0, '1', 1], [1.85, '2', 1], [1.95, '9', 1], [3.3, '1', 1]]), 'lado', entre(CERCA, LADO, suave((t - 1.15) / 0.55)))},
  // 2. no por mucho madrugar
  {t: 3.62, hace: (t, id, src) => {
    const s = suave((t - 3.62) / 0.34);
    return recamara(src, t) + PILA(src, id, t, suave((t - 3.72) / 0.35)) + (s < 1 ? carta(src, id + 'a', t, mezcla(668, 1400, s), 790, 0.98, 1, MADRUGA, amanece(0.4), 10 * s) : '')
      + nota(t, 5.3, 'QUIERE DECIR', ['Correr no adelanta', 'lo que aún no toca'], {c: MARINO})
      + pavo(src, t, serie(t, [[3.62, '1', 1], [5.2, '2', 1], [5.3, '9', 1], [6.7, '1', 1]]));
  }},
  // 3. ¿me levanto o no me levanto?
  {t: 7.05, hace: (t, id, src) => {
    const s = suave((t - 7.05) / 0.4);
    const [a, b] = [suave((t - 8.3) / 0.16) * (1 - suave((t - 9.25) / 0.16)), suave((t - 9.3) / 0.16)];
    return recamara(src, t) + carta(src, id + 'a', t, mezcla(-320, 278, s), 730, 0.74 * (1 + 0.05 * a), 1, MADRUGA, amanece(0), -3) + carta(src, id + 'b', t, mezcla(668, 742, s), mezcla(790, 730, s), mezcla(0.98, 0.74, s) * (1 + 0.05 * b), 1, TEMPRANO, noChe(0), 3 * s)
      + sale(t, 7.5, 510, 600, `<circle cx="510" cy="600" r="58" fill="#ffc83d" stroke="${TINTA}" stroke-width="7"/>` + letra(510, 618, 52, 'VS', TINTA))
      + sale(t, 8.3, 278, 1100, pildora(278, 1100, 'SÍ', VERDE, 1 + 0.12 * a, 46)) + sale(t, 9.3, 742, 1100, pildora(742, 1100, 'NO', MARINO, 1 + 0.12 * b, 46))
      + pavo(src, t, serie(t, [[7.05, '1', 1], [8.2, '2', 1], [8.3, '3', 1], [10.2, '1', 1]]), 'frente', {x: 510, y: 2060, e: 0.95});
  }},
  // 4. los dos me los dijo mi abuela, el mismo día
  {t: 10.5, hace: (t, id, src) => recamara(src, t)
    + flecha(id + 'f', 'M660 1240Q500 1200 330 1040', suave((t - 11.45) / 0.3), [322, 1028, -128]) + flecha(id + 'g', 'M740 1240Q845 1160 786 1040', suave((t - 11.6) / 0.3), [779, 1026, -118])
    + carta(src, id + 'a', t, 278, 672, 0.68, 1, MADRUGA, amanece(0), -3) + carta(src, id + 'b', t, 742, 672, 0.68, 1, TEMPRANO, noChe(0), 3)
    + abuela(src, serie(t, [[10.5, '16', 1], [11.9, '17', 1], [12.02, '16', 1], [13.3, '17', 1], [13.42, '16', 1]]), 700, 1900, 0.98)
    + [[278, 12.5], [742, 12.9]].map(([x, q]) => sale(t, q, x, 955, pildora(x, 955, 'LUNES', ROJO, 1, 36))).join('')
    + pavo(src, t, serie(t, [[10.5, '1', 1], [11.4, '2', 1], [11.5, '9', 1], [13.2, '1', 1]]), 'lado', {x: 215, y: 2040, e: 0.9})},
  // 5. don Quijote y Sancho, con sus palabras
  {t: 13.75, hace: (t, _id, src) => {
    const cita = (t0: number, x: number, y: number, w: number, l: string[], quien: string, cola: string) => sale(t, t0, x, y + 130, `<path d="${cola}" fill="#fffdf6" stroke="${TINTA}" stroke-width="14" stroke-linejoin="round"/>` + caja(x, y, w, 62 + l.length * 47 + 40, 24, '#fffdf6') + `<path d="${cola}" fill="#fffdf6"/>`
      + l.map((q, i) => letra(x, y - (62 + l.length * 47 + 40) / 2 + 66 + i * 47, 39, q, '#241528', INTER)).join('') + letra(x, y + (62 + l.length * 47 + 40) / 2 - 24, 23, quien, ROJO));
    const k = mezcla(0.84, 0.88, cl((t - 13.75) / 6.45));
    return venta(src, {x: 1600, y: 1935, k}, piso(1171, 2223, 125) + piso(1590, 2223, 345) + fig(src, {q: 'quijote', i: serie(t, [[13.75, '2', 1], [16.3, '1', 1], [18.1, '2', 1]]), x: 1900, y: 2230, e: 1.05, sombra: 0}))
      + cita(16.45, 680, 520, 530, ['«El que no madruga', 'con el sol, no goza', 'del día».'], 'DON QUIJOTE · II, 43', 'M470 540L322 604L480 600Z')
      + cita(18.2, 680, 820, 530, ['«Más vale al que Dios', 'ayuda que al que', 'mucho madruga».'], 'SANCHO · II, 34', 'M700 920L742 1020L780 920Z')
      + pavo(src, t, serie(t, [[13.75, '1', 1], [16.35, '9', 1], [19.8, '1', 1]]), 'lado', {x: 190, y: 2165, e: 0.84});
  }},
  // 6. ¿quién tiene razón? los dos
  {t: 20.2, hace: (t, id, src) => {
    const a = 9 * Math.sin((t - 20.2) * 4.6) * (1 - suave((t - 21.3) / 0.45));
    const r = a * Math.PI / 180;
    const [cx, cy, L] = [510, 470, 292];
    const plato = (v: 1 | -1, l: string[], d: Dib, k: string) => { const [x, y] = [cx + v * L * Math.cos(r), cy + v * L * Math.sin(r)]; return `<path d="M${n(x)} ${n(y)}L${n(x - 130)} ${n(y + 470)}M${n(x)} ${n(y)}L${n(x + 130)} ${n(y + 470)}" stroke="${TINTA}" stroke-width="7"/>` + carta(src, id + k, t, x, y + 262, 0.5, 1, l, d) + `<path d="M${n(x - 150)} ${n(y + 466)}H${n(x + 150)}Q${n(x + 120)} ${n(y + 530)} ${n(x)} ${n(y + 530)}T${n(x - 150)} ${n(y + 466)}Z" fill="#d9a441" stroke="${TINTA}" stroke-width="7" stroke-linejoin="round"/>`; };
    return cocina(src, t) + plano(t, 20.2, 23.42, `<path d="M492 470H528L542 1560H478Z" fill="#8a5a34" stroke="${TINTA}" stroke-width="7" stroke-linejoin="round"/>` + plato(-1, MADRUGA, amanece(0), 'a') + plato(1, TEMPRANO, noChe(0), 'b')
      + g(`translate(${cx} ${cy}) rotate(${n(a)})`, `<rect x="-306" y="-15" width="612" height="30" rx="15" fill="#d9a441" stroke="${TINTA}" stroke-width="7"/>`) + `<circle cx="${cx}" cy="${cy}" r="30" fill="#d9a441" stroke="${TINTA}" stroke-width="7"/>`
      + [218, 802].map((x, i) => palomita(x, 1085, t > 21.75 + i * 0.14 ? llega((t - 21.75 - i * 0.14) / 0.28) : 0)).join(''), {e: 0.03})
      + pavo(src, t, serie(t, [[20.2, '1', 1], [21.65, '2', 1], [21.75, '3', 1], [22.45, '1', 1]]), 'frente', {x: 510, y: 2060, e: 0.95});
  }},
  // 7. no es una ley
  {t: 23.42, hace: (t, _id, src) => {
    const s = suave((t - 23.98) / 0.24);
    const raya = (d: string, q: number) => (q > 0 ? [[TINTA, 52], ['#d8402f', 36]].map(([c, w]) => `<path d="${d}" pathLength="1" stroke-dasharray="1" stroke-dashoffset="${n((1 - q) * 1e3) / 1e3}" stroke="${c}" stroke-width="${w}" fill="none"/>`).join('') : '');
    return cocina(src, t) + plano(t, 23.42, 24.6, sale(t, 23.44, 640, 860, letra(630, 610, 170, 'LEY', '#fff', {extra: `stroke="${TINTA}" stroke-width="22" stroke-linejoin="round" paint-order="stroke"`}) + `<ellipse cx="640" cy="1134" rx="280" ry="20" fill="#1a1020" opacity=".4"/>` + foto(src('assets/refranes/cartas/ley.webp'), 344, 736, 592, 393))
      + raya('M380 480L880 1130', cl(s * 2)) + raya('M880 480L380 1130', cl(s * 2 - 1))) + pavo(src, t, serie(t, [[23.42, '1', 1], [23.9, '7', 1]]));
  }},
  // 8. es una frase corta
  {t: 24.6, hace: (t, _id, src) => {
    const s = suave((t - 25.1) / 0.3);
    const d = `M${n(520 - 400 * s)} 916V956H${n(520 + 400 * s)}V916`;
    return cocina(src, t) + plano(t, 24.6, 26.1, sale(t, 24.66, 520, 740, tira(520, 740, 0.97, -2, ['QUIEN CALLA,', 'OTORGA'], t * 0.4, 84)) + (s > 0 ? `<path d="${d}" fill="none" stroke="${TINTA}" stroke-width="22" stroke-linejoin="round" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#ffc83d" stroke-width="11" stroke-linejoin="round" stroke-linecap="round"/>` : '')
      + sale(t, 25.3, 640, 1050, pildora(640, 1050, '3 PALABRAS', MARINO, 1, 48)), {e: 0.03}) + pavo(src, t, serie(t, [[24.6, '8', 1], [25.2, '9', 1]]));
  }},
  // 9. sacada de la experiencia
  {t: 26.1, hace: (t, id, src) => {
    const paso = (i: number, t0: number, q: 'quema' | 'aprende' | 'dice', e: number, c: string, d: string, s: string) => { const x = 180 + i * 300; return sale(t, t0, x, 740, caja(x, 740, 282, 620, 24, PAPEL) + `<clipPath id="${id}${q}"><rect x="${x - 122}" y="450" width="244" height="470" rx="12"/></clipPath><g clip-path="url(#${id}${q})">${r0(x - 130, 440, 260, 490, c)}<path d="M${x - 130} 834H${x + 130}V930H${x - 130}Z" fill="${d}" stroke="${TINTA}" stroke-width="6"/>${figura(src, q, x, 896, e)}</g><rect x="${x - 122}" y="450" width="244" height="470" rx="12" fill="none" stroke="${TINTA}" stroke-width="6"/>` + letra(x, 998, 31, s, ROJO) + `<circle cx="${x - 106}" cy="446" r="37" fill="#ffc83d" stroke="${TINTA}" stroke-width="6"/>` + letra(x - 106, 460, 38, `${i + 1}`, TINTA)); };
    return cocina(src, t) + plano(t, 26.1, 28, paso(0, 26.12, 'quema', 0.42, '#f0b35a', '#b8632f', 'TE PASA') + paso(1, 26.35, 'aprende', 0.54, '#8fc1b0', '#4b8a78', 'APRENDES') + paso(2, 26.6, 'dice', 0.44, '#9db7e0', '#5a78ad', 'LO DICES'), {e: 0.03}) + pavo(src, t, serie(t, [[26.1, '9', 1], [27.5, '1', 1]]));
  }},
  // 10. cada quien saca la que le conviene
  {t: 28, hace: (t, id, src) => {
    const fila = (y: number, t0: number, s: string[], c: string, l: string[], d: Dib, k: string) => sale(t, t0, 262, y, caja(262, y, 360, 200, 24, c) + s.map((q, i) => letra(262, y + 15 + (i - 0.5) * 52, 43, q, '#fff', INTER)).join('')) + flecha(id + k + 'f', `M468 ${y}H580`, suave((t - t0 - 0.12) / 0.14), [586, y, 0]) + (t > t0 + 0.2 ? carta(src, id + k, t, 775, y, 0.5, 0.5 + 0.5 * suave((t - t0 - 0.2) / 0.16), l, d, 2) : '');
    return cocina(src, t) + plano(t, 28, 29.85, fila(600, 28.03, ['¿Quieres que', 'se apure?'], '#b8632f', MADRUGA, amanece(0), 'a') + fila(1035, 28.5, ['¿Quieres', 'dormir más?'], MARINO, TEMPRANO, noChe(0), 'b'), {e: 0.03}) + pavo(src, t, 9);
  }},
  // 11. por eso a tu abuela nunca le has ganado
  {t: 29.85, hace: (t, id, src) => {
    const mazo: [string[], Dib][] = [[MADRUGA, amanece(0)], [TEMPRANO, noChe(0)], [['CAMARÓN QUE', 'SE DUERME…'], camaron(29)], [['VÍSTEME', 'DESPACIO…'], calma(99)]];
    const k = 1 + 0.03 * cl((t - 29.85) / 2.65);
    return cocina(src, t) + g(`translate(540 1900) scale(${n(k * 1e4) / 1e4}) translate(-540 -1900)`, mazo.map(([l, d], i) => { const s = llega((t - 29.92 - i * 0.14) / 0.35); const a = (i - 1.5) * 20; return t < 29.92 + i * 0.14 ? '' : g(`translate(545 1340) rotate(${n(a * s)}) translate(0 ${n(mezcla(-200, -610, s))})`, carta(src, id + i, t, 0, 0, 0.45, 1, l, d)); }).join('')
      + abuela(src, serie(t, [[29.85, '16', 1], [31.1, '17', 1], [31.22, '16', 1], [31.75, '18', 1]]), 660, 1900, 1.1))
      + pavo(src, t, serie(t, [[29.85, '1', 1], [30.5, '9', 1], [31.9, '1', 1]]), 'lado', {x: 215, y: 2060, e: 0.9});
  }},
  // 12. ¿llegas tarde? camarón que se duerme
  {t: 32.5, hace: (t, id, src) => cocina(src, t) + plano(t, 32.5, 36.45, (t < 33.72 ? carta(src, id + 'a', t, 668, mezcla(-500, 790, llega((t - 32.5) / 0.3)), 0.98, 1 - 0.5 * suave((t - 33.6) / 0.12), ['¿LLEGAS', 'TARDE?'], tarde) : carta(src, id + 'b', t, 668, 790, 0.98, 0.5 + 0.5 * suave((t - 33.72) / 0.16), ['CAMARÓN QUE', 'SE DUERME…'], camaron(33.8)))
    + nota(t, 35.0, 'QUIERE DECIR', ['Si te descuidas,', 'pierdes'], {c: '#237586'})) + pavo(src, t, serie(t, [[32.5, '1', 1], [33.7, '9', 1], [34.9, '1', 1]]))},
  // 13. ¿llegas corriendo? vísteme despacio
  {t: 36.45, hace: (t, id, src) => cocina(src, t) + plano(t, 36.45, 40.15, (t < 37.9 ? carta(src, id + 'a', t, 668, mezcla(-500, 790, llega((t - 36.45) / 0.3)), 0.98, 1 - 0.5 * suave((t - 37.78) / 0.12), ['¿LLEGAS', 'CORRIENDO?'], prisa) : carta(src, id + 'b', t, 668, 790, 0.98, 0.5 + 0.5 * suave((t - 37.9) / 0.16), ['VÍSTEME', 'DESPACIO…'], calma(38.35)))
    + nota(t, 38.9, 'QUIERE DECIR', ['Con prisa sale mal', 'y tardas más'], {c: VERDE})) + pavo(src, t, serie(t, [[36.45, '1', 1], [37.9, '9', 1], [39.3, '1', 1]]))},
  // 14. ya ni le contesto: el marcador
  {t: 40.15, hace: (t, _id, src) => cocina(src, t) + plano(t, 40.15, 41.7, sale(t, 40.2, 540, 620, MARCADOR), {e: 0.03, sale: false})
    + abuela(src, serie(t, [[40.15, '16', 1], [41.0, '17', 1], [41.12, '16', 1]]), 730, 1910, 1.1) + pavo(src, t, 11, 'frente', {x: 255, y: 2060, e: 1.02})},
  // 15. la pregunta; la carta en blanco se voltea y queda el cuadro 0
  {t: 41.7, hace: (t, id, src) => recamara(src, t) + PILA(src, id + 'p', t) + (t < 44.97 ? carta(src, id + 'a', t, 668, 790, 0.98, t < 42.4 ? 0.5 + 0.5 * suave((t - 41.75) / 0.2) : 1 - 0.5 * suave((t - 44.85) / 0.12), ['¿Y EL', 'TUYO?'], vacia) : carta(src, id + 'b', t, 668, 790, 0.98, 0.5 + 0.5 * suave((t - 44.97) / 0.16), MADRUGA, amanece(99)))
    + (t < 44.8 ? nota(t, 43.3, 'TE TOCA', ['Escríbelo en', 'los comentarios'], {y: 1345, x: 690, w: 480}) : '')
    + pavo(src, t, 1, t < 44.9 ? 'frente' : 'lado', entre(LADO, CERCA, t < 44 ? 0.35 : mezcla(0.35, 1, suave((t - 44.5) / 0.7))))},
];

/** portadas (`"t0": 100` en su capa): las mismas piezas, debajo del titular (y > 720) */
const PORTADA: Toma[] = [
  {t: 0, hace: (t, id, src) => recamara(src, t) + carta(src, id + 'a', t, 290, 1000, 0.68, 1, MADRUGA, amanece(0), -4) + carta(src, id + 'b', t, 790, 1000, 0.68, 1, TEMPRANO, noChe(0), 4) + pavo(src, t, 3, 'frente', {x: 540, y: 2090, e: 1})},
  {t: 30, hace: (t, id, src) => cocina(src, t) + carta(src, id + 'a', t, 690, 1150, 1, 1, ['CAMARÓN QUE', 'SE DUERME…'], camaron(33.8), 2) + pavo(src, t, 1, 'lado', {x: 275, y: 2110, e: 1.15})},
  {t: 40, hace: (t, _id, src) => cocina(src, t) + g('translate(540 860) scale(.68) translate(-540 -620)', MARCADOR) + abuela(src, 16, 740, 1960, 1.15, 1, {sombra: 0}) + pavo(src, t, 11, 'frente', {x: 265, y: 2090, e: 1.05})},
];
export function escenaRefranes(tv: number, id: string, src: Src): string {
  if (tv >= 100) return PORTADA.filter((p) => p.t <= tv - 100).pop()!.hace(tv - 100, id, src);
  const t = cl(tv, 0, DURA_R - 0.001);
  const q = TOMAS.filter((a) => a.t <= t + 1e-6).pop() ?? TOMAS[0];
  return q.hace(t, id, src);
}
