/**
 * «Inocente palomita»: la historia del Día de los Inocentes en México, dibujada completa en cada cuadro.
 * Mundo: x = 0 al centro, y = 0 en el piso; la cámara mira (x, y) con zoom z. Los tiempos son segundos del video (van con la voz).
 * Vista rápida: node scripts/vista.mjs videos/inocentes.json 0 1.8 4 …
 */
import {ci, cl, el, f, g, n, piezas, raya, TINTA, type P2} from './elenco';
import {H, PALOMA, QUIETO, muneco, palomita, tinta, type PoseH, type PoseP, type Quien} from './historia';
import {azar, banderines, billete, halo, burro, cascabelote, casa, casaVigas, cerros, charola, confeti, destellos, farol, gallina, golpe, hojaPapel, iglesia, juguete, lupa, maceta, mascara, moneda, mono, nopal, nube, paso, picado, pop, rayos, rect, regalo, sombra, suelo, txt, va, vela, type Juguete, type Paso} from './escenario';

export interface InocentesProps {
  /** segundo del video en que empieza la escena */
  t0?: number;
}
const INK = TINTA;
const FELL = "'IM Fell English', serif";
const UNB = "'Unbounded', sans-serif";

/* ------------------------------------------------ cámara, planos y transiciones */
interface Cam {x: number; y: number; z: number; r: number}
const CAM: Cam = {x: 0, y: -420, z: 1, r: 0};
const camara = (t: number, ini: Partial<Cam>, pasos: Array<Paso<Cam>>) => { const c = va(t, {...CAM, ...ini}, pasos, 0.6); return {...c, x: c.x + Math.sin(t * 0.9) * 5, y: c.y + Math.cos(t * 0.7) * 5}; };
const mundo = (c: Cam, k: number, s: string) => g(`translate(540 960) rotate(${n(c.r)}) scale(${n(Math.pow(c.z, k) * 1000) / 1000}) translate(${n(-c.x * k)} ${n(420 - (c.y + 420) * k)})`, s);
/** lo que no cambia se dibuja una sola vez */
const guardado = new Map<string, string>();
const fijo = (id: string, fn: () => string) => { let s = guardado.get(id); if (s === undefined) { s = fn(); guardado.set(id, s); } return s; };

const pose = (t: number, base: Partial<PoseH>, pasos: Array<Paso<PoseH>> = []) => va(t, {...QUIETO, ...base}, pasos, 0.3);
interface Trae {izq?: string; der?: string; cabeza?: string}
const actor = (u: string, t: number, q: Quien, k: number, x: number, p: PoseH, trae: Trae = {}, y = 0) => sombra(x + p.x * k, 130 * k) + g(`translate(${n(x)} ${n(y)}) scale(${k})`, muneco(u, t, q, p, trae));
const paloma = (u: string, t: number, p: Partial<PoseP>, pico = '') => palomita(u, t, {...PALOMA, ...p}, pico);
const mano = (x: number, k: number, h: P2): P2 => [x + h[0] * k, h[1] * k];
const arco = (t: number, a: number, b: number, de: P2, al: P2, alto: number): P2 => { const u = cl((t - a) / (b - a)); return [de[0] + (al[0] - de[0]) * u, de[1] + (al[1] - de[1]) * u - alto * 4 * u * (1 - u)]; };
/** etiqueta de papel pegada abajo, fuera de la cámara */
const placa = (t: number, a: number, b: number, l1: string, l2: string, icono = '') => { const e = pop(t, a) * (1 - paso(t, b - 0.18, b)); if (e < 0.02) return ''; return g(`translate(470 1462) rotate(${n(-1.4 + (1 - e) * 5)}) scale(${n(e * 1000) / 1000})`, g('translate(6 9)', f('M-380 -56H380V58H-380Z', INK, 0, 'opacity=".35"')) + hojaPapel(760, 114) + raya('M-364 -42H364M-364 42H364', 3, '#c9b487') + icono + txt(icono ? 44 : 0, -6, l1, 37, {peso: 700, col: H.vino}) + txt(icono ? 44 : 0, 33, l2, 33, {fam: FELL, peso: 400})); };

/* ------------------------------------------------ 1. Hoy (abre y cierra el video) */
const CASAS_HOY = () => fijo('hoy', () => casa('h1', -700, {w: 390, h: 800, col: '#e8788a', puerta: 'der', balcon: true, sem: 1}) + casa('h2', -312, {w: 366, h: 690, col: '#3fb0a4', techo: 'teja', liso: true, sem: 4}) + casa('h3', 76, {w: 396, h: 860, col: H.ocre, puerta: 'izq', balcon: true, liso: true, sem: 2}) + casa('h4', 452, {w: 340, h: 710, col: '#4c7fc4', puerta: 'der', techo: 'teja', liso: true, sem: 7}) + casa('h5', 820, {w: 380, h: 820, col: '#9a5fa8', balcon: true, puerta: 'izq', sem: 3}) + rect(-1400, -2600, 2800, 2700, '#fff0cf', 0, 'opacity=".38"') + farol(-520, 0.86) + farol(640, 0.86));
const CIELO_HOY = (t: number, c: Cam) => mundo(c, 0.2, rayos(t, 60, -760, '#ffdf9a', '#ffcf73')) + mundo(c, 0.35, nube(-330 + t * 4, -1190, 0.9) + nube(420 - t * 5, -1090, 0.7));
const PICADO = [H.terra, H.turq, H.amar, H.rosa, H.azul];
const FRENTE_HOY = (t: number, c: Cam) => mundo(c, 1.3, picado(-760, 760, -1340, 44, t, 9, PICADO, 128)) + mundo(c, 1.35, nopal(-620, 1.25, t) + maceta(560, 40, 2.1, H.azul, H.rosa));

function hoy(u: string, t: number) {
  const c = camara(t, {x: 24, y: -560, z: 1.28}, [{t: 0, dur: 0.75, x: 0, y: -420, z: 1, e: 'sale'}, {t: 1.36, dur: 0.5, x: -130, y: -590, z: 1.24}, {t: 2.5, dur: 0.6, x: 10, y: -470, z: 1.05}, {t: 3.7, dur: 0.24, x: 10, y: -380, z: 1.2, e: 'r'}]);
  const ino = pose(t, {giro: 0.2, mira: [0.5, -0.7], izq: [-150, -170], der: [146, -180], cejas: 0.6, abre: 0.35, sonrisa: 0}, [
    {t: 0.9, mira: [0.2, -1], ladea: -4}, {t: 1.76, dur: 0.08, aplasta: 1, ojos: 1}, {t: 1.86, dur: 0.4, aplasta: 0, ojos: 0, mira: [0, -1], izq: [-170, -330], der: [168, -330], codoI: 60, codoD: 60, e: 'r'},
    {t: 2.6, giro: 0.7, mira: [0.8, -0.2], enojo: 0.4, cejas: 0, abre: 0, sonrisa: -0.6, izq: [-140, -190], der: [176, -300], tipoD: 'dedo', ladea: 5}, {t: 3.55, mira: [0.3, -1], abre: 0.4, enojo: 0, cejas: 0.8},
    {t: 3.8, dur: 0.22, giro: 0.2, abre: 1, sonrisa: 1, cejas: 1, izq: [-170, -400], der: [150, -410], tipoD: 'palma', mira: [0.6, 0.3], e: 'r'}]);
  const ola = Math.sin(t * 8) * 16;
  const bro = pose(t, {risa: 1, abre: 0.9, sonrisa: 1, giro: -0.4, ladea: 6, izq: [-176, -470], tipoI: 'dedo', codoI: 60, der: [138, -575], codoD: 64}, [{t: 1.9, ladea: -6, izq: [-190, -500]}, {t: 3.5, risa: 0, abre: 0.5, sonrisa: 0, mira: [-0.4, -1], cejas: 1, izq: [-140, -300], tipoI: 'palma', ladea: 0}, {t: 3.8, dur: 0.25, inclina: 7, x: 24, abre: 1, izq: [-120, -560], der: [180, -480], e: 'r'}]);
  bro.der = [bro.der[0] + ola * (1 - paso(t, 3.4, 3.6)), bro.der[1]];
  const v = cl((t + 0.12) / 1.9);
  const vuelo: P2 = [-330 + 154 * v + Math.sin(v * Math.PI) * 250, -690 + 86 * v ** 3 - Math.sin(v * Math.PI) * 16];
  const enCabeza = t > 1.78;
  const pal = enCabeza ? paloma(`${u}p`, t, {k: 0.92, giro: Math.sin(t * 3) * 0.5, aplasta: Math.max(0, 1 - (t - 1.78) / 0.2), abre: t < 2.3 ? 0.8 * Math.abs(Math.sin(t * 14)) : 0, vuela: t > 3.74 && t < 4.1 ? 1 : 0, mira: [0.5, 0.2]}) : '';
  const yr = va(t, {y: -1500, a: 0}, [{t: 3.46, dur: 0.32, y: 0, e: 'entra'}, {t: 3.78, dur: 0.07, a: 1}, {t: 3.85, dur: 0.35, a: 0, e: 'r'}]);
  return CIELO_HOY(t, c) + mundo(c, 0.85, CASAS_HOY()) + mundo(c, 1, fijo('sueloHoy', () => suelo('#d9a86a')) + golpe(t, 1.78, -176, -640, 230) + golpe(t, 3.78, 24, -260, 430)
    + actor(`${u}b`, t, 'bromista', 1.25, 226, bro, {der: g(`rotate(${n(-14 + ola * 0.8)}) translate(0 -26)`, billete())}) + actor(`${u}i`, t, 'inocente', 1.25, -176, ino, {cabeza: enCabeza ? g(`scale(.8) rotate(${n(-ino.ladea)}) translate(0 -18)`, pal) : ''})
    + (enCabeza ? '' : paloma(`${u}p`, t, {x: vuelo[0], y: vuelo[1], k: 0.92, vuela: 1, ladea: 12 * Math.cos(v * Math.PI), giro: 0.8 * Math.cos(v * Math.PI), abre: 0.5, mira: [0.5 * Math.cos(v * Math.PI), 0.5]}))
    + (t > 3.4 ? sombra(24, 60 + 90 * paso(t, 3.4, 3.78)) + g(`translate(24 ${n(yr.y + 30)}) scale(${n(1.35 * (1 + yr.a * 0.16) * 100) / 100} ${n(1.35 * (1 - yr.a * 0.24) * 100) / 100})`, regalo(`${u}r`)) : '')
    + confeti(t, 3.8, 24, -240, 34, 560)) + FRENTE_HOY(t, c);
}

/* ------------------------------------------------ 2. Pedir prestado: el calendario */
const AZULEJOS = () => fijo('azulejos', () => { let s = ''; for (let j = 0; j < 4; j++) for (let i = -13; i <= 13; i++) { const [x, y] = [i * 92, -368 + j * 92]; s += rect(x - 46, y, 92, 92, '#fffaf0') + `<rect x="${x - 46}" y="${y}" width="92" height="92" fill="none" stroke="#c9d3dc" stroke-width="3"/>` + ((i + j) % 2 ? f(`M${x} ${y + 12}Q${x + 14} ${y + 32} ${x + 34} ${y + 46}Q${x + 14} ${y + 60} ${x} ${y + 80}Q${x - 14} ${y + 60} ${x - 34} ${y + 46}Q${x - 14} ${y + 32} ${x} ${y + 12}Z`, '#8fb2d6') + ci(x, y + 46, 10, H.amar) : raya(`M${x - 46} ${y + 26}A26 26 0 0 0 ${x - 20} ${y}M${x + 20} ${y}A26 26 0 0 0 ${x + 46} ${y + 26}M${x + 46} ${y + 66}A26 26 0 0 0 ${x + 20} ${y + 92}M${x - 20} ${y + 92}A26 26 0 0 0 ${x - 46} ${y + 66}`, 9, '#8fb2d6') + ci(x, y + 46, 13, '#e8a48c') + ci(x, y + 46, 5, '#fffaf0')); } return s + raya('M-1300 -372H1300', 22) + raya('M-1300 -372H1300', 11, '#8fb2d6'); });
const REPISA = (x: number) => { const J: Juguete[] = ['trompo', 'jarrito', 'caballito', 'guitarra', 'sonaja', 'sillita', 'balero']; return g(`translate(${x} 0)`, [-620, -880, -1140].map((y, j) => [0, 1].map((i) => g(`translate(${-70 + i * 140} ${y}) scale(.95)`, juguete(`re${x}${j}${i}`, J[(j * 2 + i + (x > 0 ? 3 : 0)) % 7], 0))).join('') + rect(-160, y, 320, 22, H.cafe, 7) + raya(`M-150 ${y + 11}h300`, 3, tinta(H.cafe, 0.3), 'stroke-dasharray="30 18"') + f(`M-130 ${y + 22}v34l30 -34ZM130 ${y + 22}v34l-30 -34Z`, H.cafe, 6)).join('')); };
function calendario(t: number) {
  const dia = t < 5.12 ? 25 : t < 5.42 ? 26 : t < 5.88 ? 27 : 28;
  const cae = [5.12, 5.42, 5.88].find((q) => t >= q && t < q + 0.5);
  const gol = t > 5.88 ? 1 + 0.35 * (1 - paso(t, 5.88, 6.1)) : 1;
  const hoja1 = (num: number) => rect(-222, -196, 444, 420, '#fffaf0', 8) + raya(Array.from({length: 5}, (_, i) => `M-200 ${198 - i * 4}H200`).join(''), 2, '#d9cba8') + txt(-6, 112, String(num), 262, {fam: UNB, peso: 800, col: num === 28 ? H.terra : INK, extra: `letter-spacing="-18"`});
  const av = cae ? cl((t - cae) / 0.5) : 0;
  return raya('M-120 -440L0 -560L120 -440', 8) + ci(0, -560, 13, H.lata2, 6) + g(`rotate(${n(Math.sin(t * 2) * 0.8 + (t > 5.88 ? Math.sin((t - 5.88) * 26) * 4 * Math.exp(-(t - 5.88) * 5) : 0))} 0 -560)`, rect(-240, -330, 480, 580, tinta(H.cafe, -0.2), 9, 'rx="12"') + rect(-222, -196, 444, 420, '#fffaf0', 8) + g(`scale(${n(gol * 1000) / 1000})`, hoja1(dia))
    + rect(-240, -330, 480, 134, H.terra, 9, 'rx="12"') + raya('M-220 -216H220', 5, H.amar, 'stroke-dasharray="14 9"') + txt(0, -243, 'DICIEMBRE', 64, {fam: UNB, peso: 800, col: H.crema}) + [-150, 150].map((x) => ci(x, -330, 17, INK) + raya(`M${x} -330q-26 -40 0 -56q26 16 0 56`, 12) + raya(`M${x} -330q-26 -40 0 -56q26 16 0 56`, 5, H.lata)).join('')
    + (t > 6.1 ? `<path d="M-150 -128C40 -196 236 -120 206 26C180 176 -120 214 -192 76C-240 -30 -120 -150 60 -154" fill="none" stroke="${H.terra}" stroke-width="15" stroke-linecap="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="${n((1 - paso(t, 6.1, 6.55)) * 100) / 100}"/>` : '') + (cae ? g(`translate(${n(-av * 340)} ${n(av * av * 760 - av * 130)}) rotate(${n(-av * 120)})`, g('scale(.98)', hoja1(dia - 1))) : ''));
}
const globo = (t: number, a: number, x: number, y: number, w: number, h: number, s: string) => { const e = pop(t, a); return e < 0.02 ? '' : g(`translate(${x} ${y}) scale(${n(e * 1000) / 1000})`, f(`M${-w / 2} ${-h / 2}Q0 ${-h / 2 - 16} ${w / 2} ${-h / 2}L${w / 2 + 2} -2L${w / 2 + 50} 58L${w / 2 - 14} ${h / 2}V${h / 2}H${-w / 2}Q${-w / 2 - 14} 0 ${-w / 2} ${-h / 2}Z`, '#fffdf6', 8) + s); };
function prestado(u: string, t: number) {
  const c = camara(t, {x: 0, y: -640, z: 1.1}, [{t: 4.2, dur: 1, y: -650, z: 1}, {t: 5.86, dur: 0.22, y: -756, z: 1.12, e: 'r'}, {t: 6.85, dur: 0.6, x: 24, y: -470, z: 1.24}, {t: 7.62, dur: 0.4, x: 30, y: -440, z: 1.36}]);
  const [xi, xb] = [-216, 250];
  const ino = pose(t, {giro: 0.1, mira: [0.3, -0.8], cejas: 0.5, izq: [-140, -180], der: [140, -190], abre: 0.3, sonrisa: 0.4}, [{t: 5.9, dur: 0.12, aplasta: 0.5, cejas: 1, abre: 0.8, mira: [0.4, -1]}, {t: 6.05, aplasta: 0}, {t: 6.9, giro: 0.7, mira: [0.8, -0.3], abre: 0, sonrisa: 0.7}, {t: 7.3, dur: 0.24, der: [96, -170]}, {t: 7.66, dur: 0.3, der: [206, -330], codoD: 20, tipoD: 'puño', ladea: 6, sonrisa: 1, e: 'sale'}, {t: 8.05, tipoD: 'palma'}]);
  const bro = pose(t, {giro: -0.4, mira: [-0.4, -0.4], sonrisa: 0.9, izq: [-120, -300], der: [120, -300], tipoI: 'puño', codoI: 70, codoD: 70, tipoD: 'puño'}, [{t: 5.4, abre: 0.7, risa: 1, ladea: 6}, {t: 6.2, risa: 0, abre: 0, ladea: -4}, {t: 6.85, giro: -0.8, inclina: -6, izq: [-168, -330], codoI: 10, tipoI: 'palma', mira: [-0.7, 0.3], cejas: 0.8}, {t: 7.3, abre: 0.6}, {t: 8.02, abre: 0.2, risa: 0.6, tipoI: 'puño', izq: [-134, -470], codoI: 60}]);
  const dado = t > 8.02;
  const bi = g('rotate(-8) translate(0 -46) scale(1.12)', billete());
  return mundo(c, 0.8, rect(-2000, -2400, 4000, 3000, '#48b7ab') + fijo('muro', () => Array.from({length: 40}, (_, i) => { const [x, y] = [(azar(i) - 0.5) * 2000, -420 - azar(i + 50) * 1100]; return raya(`M${n(x)} ${n(y)}h${n(20 + 40 * azar(i + 9))}`, 5, '#3a9f94'); }).join('') + AZULEJOS() + REPISA(-560) + REPISA(560)) + (t < 7.4 ? g(`translate(-90 ${n(-770 - 900 * paso(t, 7.0, 7.3))})`, calendario(t)) : '')) + mundo(c, 0.9, picado(-760, 760, -1420, 40, t, 9, [H.terra, H.amar, H.rosa, '#fffaf0', H.azul], 118))
    + mundo(c, 1, fijo('sueloTienda', () => suelo('#c9764e')) + golpe(t, 5.9, -100, -760, 400) + golpe(t, 8.02, 80, -600, 150) + actor(`${u}i`, t, 'inocente', 1.25, xi, ino, {der: t > 7.4 && !dado ? bi : ''}) + actor(`${u}b`, t, 'bromista', 1.25, xb, bro, {izq: dado ? bi : ''}) + globo(t, 7.18, -166, -704, 370, 106, txt(0, 20, '¿Me prestas?', 56, {peso: 900, col: H.vino})));
}

/* ------------------------------------------------ 3. La Colonia */
const PLAZA = () => fijo('plaza', () => iglesia('ig', -300, 1.02) + casa('p1', 236, {w: 400, h: 640, col: '#e9a25e', puerta: 'izq', balcon: true, techo: 'teja', sem: 5}) + casa('p2', 640, {w: 380, h: 700, col: '#d8685a', puerta: 'der', balcon: true, sem: 6}) + casa('p3', -800, {w: 380, h: 640, col: '#d9b25c', puerta: 'der', balcon: true, techo: 'teja', sem: 9}) + rect(-1400, -2600, 2800, 2700, '#ffe2b8', 0, 'opacity=".24"'));
const puesto = (x: number) => g(`translate(${x} 0)`, raya('M-150 0V-330M150 0V-330', 22) + raya('M-150 0V-330M150 0V-330', 11, H.cafe) + Array.from({length: 8}, (_, i) => f(`M${-180 + i * 45} -330H${-135 + i * 45}L${-140 + i * 47} -262Q${-164 + i * 47} -240 ${-187 + i * 47} -262Z`, i % 2 ? H.crema : H.terra, 5)).join('') + f('M-190 -330L-150 -404H150L190 -330Z', H.terra, 7) + rect(-164, -150, 328, 150, tinta(H.cafe, 0.12), 7) + raya('M-164 -100H164M-164 -50H164M-80 -150V0M10 -150V0M96 -150V0', 4, tinta(H.cafe, -0.3)) + [[-120, H.terra], [-84, H.ocre], [-48, H.terra], [-102, H.ocre], [-66, H.terra]].map(([a, q], i) => ci(a as number, i < 3 ? -168 : -198, 20, q as string, 5) + raya(`M${(a as number) - 8} ${(i < 3 ? -168 : -198) - 10}q8 -6 14 0`, 4, '#fff3d6')).join('') + g('translate(30 -150) scale(.8)', juguete('pj', 'jarrito', 0)) + g('translate(106 -150) scale(.95)', juguete('pj2', 'jarrito', 0)));
function colonia(u: string, t: number) {
  const c = camara(t, {x: 0, y: -520, z: 1.16}, [{t: 8.3, dur: 0.9, x: 0, y: -430, z: 1}, {t: 9.3, dur: 1.4, x: -40, y: -470, z: 1.07}, {t: 11.55, dur: 0.45, x: 24, y: -440, z: 1.3}, {t: 12.4, dur: 0.6, x: 40, y: -650, z: 0.92}]);
  const [xi, xb] = [-206, 236];
  const ino = pose(t, {giro: 0.5, mira: [0.6, -0.3], sonrisa: 0.8, abre: 0.4, izq: [-150, -180], der: [150, -200]}, [{t: 9.4, giro: 0.1, abre: 0, mira: [0, 0]}, {t: 10.6, giro: 0.6, mira: [0.7, -0.4]}, {t: 11.3, der: [90, -180], tipoD: 'puño'}, {t: 11.6, dur: 0.2, der: [190, -330], codoD: 20, tipoD: 'palma', sonrisa: 1, abre: 0.5, e: 'r'}, {t: 12.3, der: [176, -260]}, {t: 12.8, dur: 0.2, izq: [-180, -400], der: [176, -430], abre: 1, cejas: 1, mira: [0.6, -1], ladea: -5, e: 'r'}]);
  const bro = pose(t, {giro: -0.5, inclina: -4, mira: [-0.6, 0.2], sonrisa: 0.9, izq: [-180, -330], codoI: 20, der: [120, -290], codoD: 80, tipoD: 'puño'}, [{t: 9.4, inclina: 0, izq: [-120, -320], codoI: 70}, {t: 10.8, inclina: -6, izq: [-186, -350], codoI: 16, abre: 0.5}, {t: 12.05, tipoI: 'puño', risa: 0.7, abre: 0.7}, {t: 12.6, der: [150, -400], tipoD: 'palma', codoD: 40, giro: -0.1}, {t: 13.12, dur: 0.1, aplasta: 0.8, abre: 1, sonrisa: 0, cejas: 1, risa: 0, mira: [0, -1]}, {t: 13.24, aplasta: 0, sonrisa: 1, e: 'r'}]);
  const m1 = mano(xi, 1.25, [190, -350]);
  const m2 = mano(xb, 1.25, [-186, -370]);
  const mon = arco(t, 11.66, 12.0, m1, [m2[0], m2[1] - 40], 210);
  const ja = arco(t, 12.42, 12.74, [-260, -200], mano(xb, 1.25, [150, -420]), 420);
  const ga = arco(t, 12.72, 13.12, [-460, -260], [xb - 4, -930], 180);
  const enCab = t >= 13.12;
  return mundo(c, 0.2, rayos(t, -300, -560, '#ffc98a', '#ffb870')) + mundo(c, 0.35, cerros('#c98a78', -360, 3, 420) + nube(330 - t * 4, -1130, 0.8, '#fff2dc', '#f2cfa4') + nube(-420 + t * 3, -1010, 0.6, '#fff2dc', '#f2cfa4')) + mundo(c, 0.85, PLAZA())
    + mundo(c, 1, fijo('sueloPlaza', () => suelo('#d08c5c')) + golpe(t, 13.12, xb, -960, 220) + mundoPuesto() + actor(`${u}b`, t, 'bromista-colonia', 1.22, xb, bro, {izq: t >= 12 ? g('translate(0 -44)', moneda(30)) : '', der: t >= 12.74 ? g('translate(4 34)', juguete(`${u}j`, 'jarrito', t)) : '', cabeza: enCab ? g(`translate(0 -76) scale(.86)`, gallina(`${u}g`, t, {susto: Math.max(0.15, 1 - (t - 13.12))})) : ''}) + actor(`${u}i`, t, 'inocente-colonia', 1.25, xi, ino)
      + (t > 11.66 && t < 12 ? g(`translate(${n(mon[0])} ${n(mon[1])}) scale(${n((0.35 + 0.65 * Math.abs(Math.cos((t - 11.66) * 18))) * 100) / 100} 1)`, moneda(42)) : '') + golpe(t, 12, m2[0], m2[1], 90)
      + (t > 12.42 && t < 12.74 ? g(`translate(${n(ja[0])} ${n(ja[1])}) rotate(${n((t - 12.42) * 1100)}) scale(1.22)`, g('translate(0 50)', juguete(`${u}j`, 'jarrito', t))) : '')
      + (t > 12.72 && !enCab ? g(`translate(${n(ga[0])} ${n(ga[1])}) rotate(${n(Math.sin(t * 30) * 14)}) scale(-1.05 1.05)`, gallina(`${u}g`, t, {susto: 1, anda: t})) : '') + '')
    + mundo(c, 1.35, nopal(-640, 1.3, t) + g('translate(620 0) scale(-1 1)', nopal(0, 1.05, t))) + placa(t, 9.2, 11.45, 'Sonia C. Iglesias y Cabrera', '«Navidades mexicanas»', g('translate(-318 0) rotate(-8)', rect(-26, -34, 52, 68, H.vino, 6) + rect(-18, -26, 36, 12, H.amar) + raya('M-14 -4H14M-14 8H14', 4, H.crema)));
}
const mundoPuesto = () => fijo('puesto', () => g('scale(.92)', puesto(-470)));

/* ------------------------------------------------ 4. 1900: lo prestado regresa con moños */
const CALLE1900 = () => fijo('1900', () => casa('q1', -640, {w: 390, h: 760, col: '#7d8fc9', balcon: true, puerta: 'izq', noche: true, sem: 11}) + casa('q2', -236, {w: 400, h: 690, col: '#d98a86', puerta: 'der', techo: 'teja', noche: true, liso: true, sem: 12}) + casa('q3', 168, {w: 390, h: 800, col: '#b4e0cf', noche: true, liso: true, sem: 13}) + casa('q4', 566, {w: 390, h: 720, col: '#d9b25c', puerta: 'izq', balcon: true, noche: true, sem: 14}) + rect(-1400, -2600, 2800, 2700, '#5a4d90', 0, 'opacity=".44"') + ([[-640, 390, 760], [-236, 400, 690], [168, 390, 800], [566, 390, 720]]).map(([x, w, h], i) => [-1, 1].map((k) => halo(`v19${i}${k}`, x + k * w * 0.27, -h + 170, 120, 0.7)).join('')).join('') + farol(-430, 0.92, true) + farol(390, 0.92, true));
function moños(u: string, t: number) {
  const xg = va(t, {x: 700}, [{t: 14.55, dur: 1.4, x: 96, e: 'sale'}]).x;
  const c = camara(t, {x: -120, y: -430, z: 1.12}, [{t: 13.95, dur: 0.2, x: -150, y: -400, z: 1.2}, {t: 14.5, dur: 0.7, x: 60, y: -430, z: 1.02}, {t: 15.98, dur: 0.24, x: 40, y: -330, z: 1.32, e: 'r'}]);
  const ino = pose(t, {giro: 0.1, sonrisa: 0.3, abre: 0.2, izq: [-140, -180], der: [140, -190], mira: [0.4, 0]}, [{t: 13.95, dur: 0.16, inclina: -24, ladea: -10, ojos: 0, abre: 1, sonrisa: 0, cejas: 1, izq: [-190, -380], der: [170, -420], mira: [0.6, -0.8]}, {t: 14.3, dur: 0.5, inclina: 0, ladea: 0, abre: 0, sonrisa: -0.7, izq: [-120, -170], der: [120, -170], mira: [0.5, 0.4], cejas: 0.3, e: 'r'}, {t: 15.2, giro: 0.6, abre: 0.5, cejas: 1, mira: [0.8, 0.4]}, {t: 16.05, dur: 0.2, abre: 1, sonrisa: 1, izq: [-170, -400], der: [160, -410], e: 'r'}]);
  const bro = pose(t, {giro: -0.7, sonrisa: 1, izq: [-150, -480], tipoI: 'palma', codoI: 60, der: [130, -300], mira: [-0.7, 0.4], ladea: 4, inclina: -4}, [{t: 15.9, risa: 0.5, abre: 0.6}]);
  const mo = [pop(t, 16.02, 0.3), pop(t, 16.16, 0.3), pop(t, 16.3, 0.3)] as [number, number, number];
  return mundo(c, 0.2, rayos(t, 100, -700, '#8a78c4', '#9988d0') + Array.from({length: 24}, (_, i) => ci((azar(i) - 0.5) * 1500, -820 - azar(i + 30) * 620, 3 + 3 * Math.abs(Math.sin(t * 2 + i)), '#fff0b0')).join('')) + mundo(c, 0.35, cerros('#5d4f96', -420, 8, 380)) + mundo(c, 0.85, CALLE1900())
    + mundo(c, 1, fijo('suelo1900', () => suelo('#8a78a0')) + golpe(t, 16.05, 90, -200, 300) + (t > 14.5 ? g('translate(0 -14)', actor(`${u}b`, t, 'bromista-1900', 1.03, 334 + 330 * (1 - paso(t, 14.6, 15.7)), bro)) : '') + actor(`${u}i`, t, 'inocente-1900', 1.25, -220, ino)
      + (t > 14.5 ? sombra(xg, 110) + g(`translate(${n(xg)} 0) scale(1.35)`, gallina(`${u}g`, t, {anda: t < 15.95 ? t : 0, adorno: mo, susto: mo[0] > 0.1 ? Math.max(0, 1 - (t - 16) * 1.2) : 0})) : '')
      + (t > 14 && t < 14.6 ? Array.from({length: 4}, (_, i) => { const a = t * 9 + i * 1.57; return f(`M${n(-300 + Math.cos(a) * 120)} ${n(-600 + Math.sin(a) * 34)}l7 16l17 2l-13 11l4 17l-15 -9l-15 9l4 -17l-13 -11l17 -2Z`, H.amar, 5); }).join('') : '')
      + confeti(t, 16.05, 60, -300, 22, 380) + (t > 16.2 ? destellos(t, 80, -190, 190, 7) : '')) + mundo(c, 1.35, maceta(-560, 50, 2, H.terra, H.amar));
}

/* ------------------------------------------------ 5 y 6. La charolita y el verso */
const JUEGO: Array<[Juguete, number, number]> = [['guitarra', -212, -8], ['sillita', 208, -8], ['balero', -104, -26], ['rehilete', 108, -26], ['caballito', 4, -34], ['trompo', -150, 36], ['sonaja', 152, 36], ['jarrito', 20, 46]];
const juegos = (u: string, t: number, a: number, cada: number, hueco = false) => JUEGO.map(([q, x, y], i) => { const e = hueco ? 1 : pop(t, a + i * cada, 0.3); return e < 0.02 ? '' : g(`translate(${x} ${n(y - 60 * (1 - e))}) scale(${n(1.12 * e * 1000) / 1000})`, (hueco ? '' : el(0, 0, 44, 9, INK).replace('/>', ' opacity=".25"/>')) + juguete(`${u}q${i}`, q, t, hueco)); }).join('');
const VERSO = ['Inocente palomita', 'que te dejaste engañar,', 'sabiendo que en este día', 'nada se debe prestar.'];
function charolita(u: string, t: number) {
  const c = camara(t, {x: 0, y: -420, z: 1.3}, [{t: 17, dur: 0.6, y: -440, z: 1.04, e: 'sale'}, {t: 17.95, dur: 0.6, x: -20, y: -400, z: 1.18}, {t: 18.9, dur: 0.7, x: 20, y: -420, z: 1.3}, {t: 20, dur: 0.5, x: 0, y: -430, z: 1}, {t: 21.7, dur: 1.2, y: -390, z: 1.1}, {t: 23.86, dur: 0.6, x: -118, y: -560, z: 1.9}]);
  const verso = t > 19.95;
  const ino = pose(t, {giro: 0, sonrisa: 0.8, abre: 0.4, cejas: 1, mira: [0, 0.9], izq: [-220, -128], der: [220, -128], codoI: 50, codoD: 50}, [{t: 18.3, mira: [-0.8, 0.8]}, {t: 18.7, mira: [0.8, 0.8], abre: 0.7, sonrisa: 1}, {t: 19.3, mira: [0, 0.9], abre: 1}, {t: 20, mira: [0, 1], abre: 0.2, izq: [-228, -170], der: [228, -170]}, {t: 20.7, mira: [-0.6, 1]}, {t: 21.3, mira: [0.4, 1]}, {t: 22, mira: [0.8, 1]}, {t: 22.9, mira: [0, 0.3], cejas: 0.2}]);
  const ych = va(t, {y: -1300, a: 0}, [{t: 16.95, dur: 0.32, y: -250, e: 'entra'}, {t: 17.27, dur: 0.07, a: 1}, {t: 17.34, dur: 0.3, a: 0, e: 'r'}, {t: 19.95, dur: 0.4, y: 160}]);
  const e = pop(t, 20.02, 0.42);
  const lin = (i: number) => (i === 0 ? t > 20.4 : i === 1 ? t > 20.8 : i === 2 ? t > 21.3 : t > 22);
  const tarjeta = !verso ? '' : g(`translate(0 ${n(-396 + 500 * (1 - e))}) rotate(${n(Math.sin(t * 1.6) * 0.8 - 6 * (1 - e))})`, g('translate(12 16)', f('M-400 -240H400V240H-400Z', INK, 0, 'opacity=".28"')) + hojaPapel(800, 480) + `<rect x="-372" y="-212" width="744" height="424" fill="none" stroke="${H.terra}" stroke-width="6" rx="18"/><rect x="-358" y="-198" width="716" height="396" fill="none" stroke="${H.ocre}" stroke-width="4" stroke-dasharray="4 10" rx="12"/>`
    + [[-346, -186, 0], [346, -186, 90], [346, 186, 180], [-346, 186, 270]].map(([x, y, r]) => g(`translate(${x} ${y}) rotate(${r})`, [0, 45, 90].map((q) => `<ellipse cx="26" cy="0" rx="22" ry="9" transform="rotate(${q})" fill="${q === 45 ? H.amar : H.rosa}" stroke="${INK}" stroke-width="4"/>`).join('') + ci(0, 0, 13, H.terra, 5))).join('')
    + VERSO.map((s, i) => { const on = lin(i); return txt(0, -96 + i * 82, s, i ? 60 : 68, {peso: i > 1 && on ? 900 : 700, col: on ? (i > 1 ? H.terra : INK) : '#b9a888'}); }).join('') + (t > 22.9 ? `<path d="M-300 172Q-80 192 300 168" fill="none" stroke="${H.terra}" stroke-width="9" stroke-linecap="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="${n((1 - paso(t, 22.9, 23.4)) * 100) / 100}"/>` : '')
    + (t > 24 ? `<path transform="translate(34 0) scale(1.12 1)" d="M-296 -138C-160 -176 -10 -160 -18 -112C-26 -62 -220 -58 -292 -86C-330 -106 -290 -146 -170 -156" fill="none" stroke="${H.terra}" stroke-width="7" stroke-linecap="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="${n((1 - paso(t, 24.3, 24.75)) * 100) / 100}"/>` : ''));
  const pv = cl((t - 19.9) / 0.6);
  return mundo(c, 0.2, rayos(t, 0, -420, '#2fa79c', '#3fb8ac', 20)) + mundo(c, 0.5, Array.from({length: 26}, (_, i) => { const [x, y] = [((i * 317) % 1500) - 750, -1420 + ((i * 211) % 1500)]; return g(`translate(${x} ${y}) rotate(${i * 40 + t * 8}) scale(${n(0.5 + azar(i) * 0.4)})`, i % 2 ? f('M0 -24L7 -7L24 0L7 7L0 24L-7 7L-24 0L-7 -7Z', '#8fdcd0') : [0, 72, 144, 216, 288].map((q) => `<ellipse cy="-14" rx="8" ry="12" transform="rotate(${q})" fill="#1c8a80"/>`).join('')); }).join(''))
    + mundo(c, 0.95, g('translate(0 10)', muneco(`${u}i`, t, 'inocente-1900', {...ino, x: 0, y: 0}).replace('<g transform="', `<g transform="translate(0 ${n(-84 * paso(t, 19.95, 20.3))}) scale(1.66) `)))
    + mundo(c, 1, fijo('mesa', () => rect(-1500, -170, 3000, 1500, '#c2432a', 9) + Array.from({length: 21}, (_, i) => g(`translate(${-1000 + i * 100} -90)`, [0, 60, 120].map((q) => `<ellipse rx="30" ry="9" transform="rotate(${q})" fill="${i % 2 ? H.amar : H.crema}"/>`).join('') + ci(0, 0, 9, H.turq, 0))).join('') + raya('M-1500 -148H1500M-1500 -34H1500', 9, H.amar) + raya(Array.from({length: 61}, (_, i) => `M${-1200 + i * 40} -14l20 20l20 -20`).join(''), 6, H.crema) + Array.from({length: 21}, (_, i) => g(`translate(${-1000 + i * 100} 130)`, f('M0 -60Q50 -10 0 60Q-50 -10 0 -60Z', '#a33520') + ci(0, 0, 9, H.amar))).join(''))
      + sombra(0, 330 * cl(1 + ych.y / 1300)) .replace('cy="6"', `cy="${verso ? 352 : -96}"`) + g(`translate(0 ${n(ych.y + 90)}) scale(${n((1 + ych.a * 0.1) * 100) / 100} ${n((1 - ych.a * 0.25) * 100) / 100})`, charola(`${u}c`, 350, (t - 17.9) / 0.7) + juegos(u, t, 18.26, 0.155)) + (t > 17.3 && t < 20 ? destellos(t, 0, -300, 390, 9) : '') + tarjeta
      + (t > 19.9 ? paloma(`${u}p`, t, {x: 640 - 350 * paso(t, 19.9, 20.5), y: -668 - 260 * (1 - pv), k: 0.86, vuela: t < 20.52 ? 1 : 0, giro: -0.6, ladea: t < 20.5 ? -10 : Math.sin(t * 3) * 3, abre: t > 20.4 && t < 23.4 ? 0.7 * Math.abs(Math.sin(t * 11)) : 0, mira: [-0.7, 0.6], aplasta: t > 20.52 ? Math.max(0, 1 - (t - 20.52) / 0.2) : 0}) : ''));
}

/* ------------------------------------------------ 7. Belén, de noche */
interface CasaB {x: number; w: number; h: number; d: number; y: number; v: Array<[number, number, number]>}
/** ventanas: x, alto, segundo en que se apaga */
const BELEN: CasaB[] = [
  {x: -470, w: 220, h: 250, d: 1, y: -250, v: [[-50, 150, 29.3], [46, 150, 29.92]]}, {x: -250, w: 230, h: 330, d: 0, y: -240, v: [[-54, 220, 29.55], [54, 220, 29.42], [0, 100, 30.02]]}, {x: -20, w: 230, h: 260, d: 1, y: -270, v: [[-56, 140, 29.7], [52, 150, 99]]},
  {x: 215, w: 240, h: 350, d: 0, y: -240, v: [[-56, 240, 29.48], [56, 240, 29.8], [0, 110, 29.34]]}, {x: 455, w: 230, h: 270, d: 1, y: -250, v: [[-50, 150, 29.62], [50, 150, 30.1]]}];
function casaBelen(u: string, t: number, b: CasaB) {
  const pieza = piezas(u);
  const col = ['#6a6aa0', '#5d5f98', '#7474a8'][Math.abs(b.x) % 3];
  return g(`translate(${b.x} ${b.y})`, (b.d ? f(`M${-b.w * 0.34} ${-b.h}Q${-b.w * 0.34} ${-b.h - b.w * 0.42} 0 ${-b.h - b.w * 0.42}Q${b.w * 0.34} ${-b.h - b.w * 0.42} ${b.w * 0.34} ${-b.h}Z`, tinta(col, 0.08), 7) + raya(`M${-b.w * 0.2} ${-b.h - 20}Q${-b.w * 0.18} ${-b.h - b.w * 0.3} ${-b.w * 0.02} ${-b.h - b.w * 0.34}`, 6, tinta(col, 0.35)) : rect(-b.w / 2 + 16, -b.h - 30, 60, 34, tinta(col, -0.1), 7) + raya(`M${b.w * 0.1} ${-b.h - 4}v-60M${b.w * 0.32} ${-b.h - 4}v-60M${b.w * 0.1} ${-b.h - 46}h${b.w * 0.22}`, 6))
    + pieza('c', `M${-b.w / 2} 420V${-b.h}H${b.w / 2}V420Z`, col, 8, raya(Array.from({length: 9}, (_, i) => `M${n(-b.w / 2 + azar(i + b.x) * b.w * 0.8)} ${-b.h + 26 + i * 40}h30v14h-30Z`).join(''), 4, tinta(col, -0.2)) + rect(-b.w / 2, -b.h, 14, 800, '#fff', 0, 'opacity=".16"') + rect(b.w / 2 - 30, -b.h, 30, 800, INK, 0, 'opacity=".2"')) + rect(-b.w / 2 - 8, -b.h - 6, b.w + 16, 20, tinta(col, 0.12), 6)
    + b.v.map(([x, y, off]) => { const k = 1 - paso(t, off, off + 0.16); return (k > 0.02 ? halo(`${u}${x}${y}`, x, -y, 96, 0.6 * k) : '') + f(`M${x - 24} ${-y + 34}V${-y - 14}Q${x - 24} ${-y - 40} ${x} ${-y - 40}Q${x + 24} ${-y - 40} ${x + 24} ${-y - 14}V${-y + 34}Z`, k > 0.5 ? '#ffd873' : '#2a2c55', 7) + raya(`M${x} ${-y - 38}V${-y + 32}M${x - 22} ${-y}h44`, 4) + rect(x - 32, -y + 34, 64, 10, tinta(col, 0.2), 5); }).join(''));
}
const palmera = (x: number, k: number, t: number) => g(`translate(${x} 0) scale(${k})`, raya('M0 0Q26 -180 -6 -380', 44) + raya('M0 0Q26 -180 -6 -380', 28, '#4a4272') + raya(Array.from({length: 11}, (_, i) => `M${n(-8 + 18 * Math.sin((i / 11) * 3))} ${-24 - i * 32}q13 9 26 0`).join(''), 5) + [-160, -128, -90, -52, -20, 200].map((a, i) => g(`translate(-6 -384) rotate(${n((i === 5 ? -180 + 12 : a) + Math.sin(t * 1.3 + i) * 3)})`, f('M0 0Q80 -58 190 14Q150 4 134 24Q118 2 98 20Q84 0 62 14Q36 0 0 0Z', '#3f5a78', 6) + raya('M10 -4Q80 -36 160 4', 4, '#7f9cbd'))).join(''));
function belen(u: string, t: number) {
  const c = camara(t, {x: -190, y: -330, z: 1.5}, [{t: 25.3, dur: 1.2, x: -180, y: -340, z: 1.36}, {t: 26.75, dur: 0.9, x: 0, y: -430, z: 1}, {t: 28.4, dur: 0.7, x: 40, y: -520, z: 1.12}, {t: 29.75, dur: 1, x: 24, y: -380, z: 1.26}]);
  const her = pose(t, {giro: -0.3, enojo: 1, sonrisa: 0, izq: [-200, -170], der: [214, -200], codoD: 60, mira: [-0.2, 0.7]}, [{t: 28.72, dur: 0.3, der: [230, -560], codoD: 30, tipoD: 'dedo'}, {t: 29.2, dur: 0.22, der: [250, -240], codoD: 10}]);
  const y = va(t, {y: 1150}, [{t: 28.3, dur: 0.75, y: -70, e: 'sale'}]).y;
  const mece = Math.sin((t - 29) * 3.4) * 7;
  return mundo(c, 0.15, rect(-2600, -3000, 5200, 6000, '#262a5c') + `<circle cx="250" cy="-1250" r="290" fill="#30356e"/><circle cx="250" cy="-1250" r="180" fill="#3c4286"/>` + ci(250, -1250, 84, '#f6ecc8', 8) + ci(224, -1271, 14, '#e2d3a0') + ci(278, -1229, 20, '#e2d3a0') + ci(264, -1285, 9, '#e2d3a0') + Array.from({length: 40}, (_, i) => { const [x, yy] = [(azar(i) - 0.5) * 1700, -500 - azar(i + 77) * 1050]; const s = 4 + 5 * Math.abs(Math.sin(t * 1.6 + i)); return f(`M${n(x)} ${n(yy - s * 2)}L${n(x + s * 0.5)} ${n(yy - s * 0.5)}L${n(x + s * 2)} ${n(yy)}L${n(x + s * 0.5)} ${n(yy + s * 0.5)}L${n(x)} ${n(yy + s * 2)}L${n(x - s * 0.5)} ${n(yy + s * 0.5)}L${n(x - s * 2)} ${n(yy)}L${n(x - s * 0.5)} ${n(yy - s * 0.5)}Z`, '#fff0c0'); }).join(''))
    + mundo(c, 0.3, cerros('#363b78', -420, 5, 460)) + (y < 1100 ? mundo(c, 0.42, `<g style="filter:brightness(.8) saturate(.85)">${g(`translate(70 ${n(y)}) scale(1.2)`, muneco(`${u}h`, t, 'herodes', her))}</g>`) : '')
    + mundo(c, 0.62, cerros('#474c8a', -300, 12, 200)) + mundo(c, 0.8, BELEN.map((b, i) => casaBelen(`${u}k${i}`, t, b)).join(''))
    + mundo(c, 1, fijo('sueloBelen', () => rect(-2400, -240, 4800, 2000, '#55588f') + raya('M-2400 -240H2400', 9) + g('translate(0 -236)', suelo('#55588f', {seco: true}).replace(/<rect x="-2400"[^>]*>/, '')) + f('M-540 60V-168L-486 -206H-60L-6 -168V60Z', '#7b7db0', 9) + raya('M-540 -168H-6', 8) + raya('M-500 -110h90v50h-90ZM-380 -130h110v50h-110ZM-230 -110h100v50h-100ZM-440 -30h110v50h-110ZM-290 -40h110v50h-110ZM-110 -150h70v44h-70Z', 5, '#5c5e94'))
      + g('translate(-250 -186)', el(0, 2, 90, 12, INK).replace('/>', ' opacity=".3"/>') + `<g style="filter:brightness(.86)">${paloma(`${u}p`, t, {k: 1.12, pena: 0.5 + 0.5 * paso(t, 25.8, 26.5), giro: 0.35 + 0.3 * paso(t, 28.4, 28.9), ladea: -3 - 4 * paso(t, 26.2, 26.8), mira: [0.4, t > 28.4 && t < 29.6 ? -0.8 : 0.6]})}</g>`)
      + (t > 0 ? `<ellipse cx="170" cy="12" rx="190" ry="34" fill="${H.amar}" opacity="${n(0.32 * paso(t, 29.6, 30.2) * 100) / 100}"/>` + g(`translate(170 10) rotate(${n(mece)}) scale(1.5)`, juguete(`${u}c`, 'caballito', t)) : ''))
    + placa(t, 27.15, 28.72, 'Evangelio de Mateo', 'capítulo 2, versículo 16', g('translate(-300 0)', f('M0 -26Q-26 -44 -56 -32V32Q-26 20 0 38Q26 20 56 32V-32Q26 -44 0 -26Z', '#fffaf0', 6) + raya('M0 -26V36M-44 -16q18 -6 32 2M-44 0q18 -6 32 2M44 -16q-18 -6 -32 2M44 0q-18 -6 -32 2', 4)));
}

/* ------------------------------------------------ 8. El archivo: falta una página */
const ESTANTE = () => fijo('estante', () => { let s = rect(-1500, -1700, 3000, 2000, '#5a3a2c'); for (let j = 0; j < 5; j++) { const y = -250 - j * 270; let x = -1080; let i = 0; while (x < 1080) { const w = 34 + azar(i * 3 + j * 17) * 40; const h = 150 + azar(i * 7 + j * 5) * 76; const col = [H.vino, '#3f6b62', '#b8863a', '#4a4f86', '#8a4a34', '#6d7a4a'][Math.floor(azar(i + j * 9) * 6)]; if (azar(i * 11 + j) > 0.1) s += rect(x, y - h, w, h, col, 6) + rect(x, y - h + 20, w, 9, H.amar) + rect(x, y - 40, w, 7, H.amar) + (w > 52 ? rect(x + 9, y - h * 0.62, w - 18, 34, H.crema, 3) : ''); x += w + 1; i++; } s += rect(-1200, y, 2400, 26, '#7d5238', 7) + raya(`M-1200 ${y + 13}H1200`, 3, '#a87550', 'stroke-dasharray="60 30"'); } return s + rect(-1500, -1700, 3000, 2000, '#2a1a20', 0, 'opacity=".34"'); });
function archivo(u: string, t: number) {
  const c = camara(t, {x: -400, y: -700, z: 1.5}, [{t: 30.75, dur: 0.6, x: -330, y: -620, z: 1.12}, {t: 31.55, dur: 0.5, x: 40, y: -580, z: 1, e: 'sale'}, {t: 32.4, dur: 0.6, x: 0, y: -560, z: 1.02}, {t: 32.95, dur: 0.8, x: 10, y: -640, z: 1.24}, {t: 34.0, dur: 0.4, x: 0, y: -480, z: 1}, {t: 34.92, dur: 0.6, x: 170, y: -92, z: 5.4}]);
  const ino = pose(t, {giro: -0.6, mira: [-0.7, -0.6], cejas: 0.6, izq: [-140, -200], der: [150, -330], codoD: 50}, [{t: 31.7, giro: 0.7, mira: [0.8, -0.6]}, {t: 32.5, giro: 0.25, mira: [0.4, -1], der: [130, -470], tipoD: 'puño'}, {t: 33.3, dur: 0.25, izq: [-190, -330], codoI: 60, sonrisa: -0.7, ladea: -7, cejas: 1, e: 'r'}, {t: 34.05, giro: 0.7, mira: [0.8, 0.5], ladea: 0, abre: 0.8, sonrisa: 0, der: [160, -300], izq: [-150, -200]}, {t: 34.6, sonrisa: 0.8}]);
  const pan = (x: number, a: number, s: string, tit: string, col: string) => { const e = pop(t, a, 0.4); return g(`translate(${x} -760) scale(${n(Math.max(0.001, e) * 830) / 1000} .83)`, f('M-206 -250L206 -236V250L-206 236Z', col, 9) + `<path d="M-182 -222L182 -210V222L-182 210Z" fill="none" stroke="${tinta(col, -0.3)}" stroke-width="4" stroke-dasharray="10 9"/>` + s + (tit ? g(`translate(0 176) scale(${n(Math.max(0.001, pop(t, Math.max(a, 31.36), 0.3)) * 1000) / 1000})`, txt(0, 0, tit, 66, {fam: UNB, peso: 800, col: INK})) : '')); };
  const bote = t < 34.0 ? -1500 : t < 34.42 ? -1500 + 1420 * ((t - 34) / 0.42) ** 2 : -80 - Math.abs(Math.sin(((t - 34.42) / 0.36) * Math.PI)) * 190 * Math.exp(-(t - 34.42) * 3.4);
  const pol = t - 32.75;
  return mundo(c, 0.55, ESTANTE()) + mundo(c, 0.75, `<ellipse cx="0" cy="-900" rx="560" ry="420" fill="#ffd98a" opacity=".16"/>` + g('translate(0 -1330)', raya('M0 -400V0', 7) + f('M-90 60Q-80 -10 0 -14Q80 -10 90 60Z', H.verde, 8) + el(0, 62, 60, 14, '#fff0b0', 6)))
    + mundo(c, 1, rect(-2000, -330, 4000, 60, '#a86a3f', 9) + rect(-2000, -276, 4000, 1600, '#7d4a2c') + fijo('veta', () => raya(Array.from({length: 26}, (_, i) => `M${-1200 + ((i * 337) % 2300)} ${-240 + ((i * 61) % 700)}q70 -14 150 0t130 -4`).join(''), 5, '#9a623c')) + rect(-2000, -330, 4000, 54, '#b87a4a', 9)
      + f('M-530 -560V-986L530 -970V-566Z', INK, 0, 'opacity=".2"') + pan(-352, 30.35, g('translate(0 60)', vela(t, 0.98)) + g(`translate(128 -120) rotate(12) scale(${n(Math.max(0.001, pop(t, 31.38, 0.3)) * 100) / 100})`, f('M-6 6L-46 78L-20 74L-12 96L22 18Z', '#3b2c4a', 6) + f('M6 6L46 78L20 74L12 96L-22 18Z', '#4b3a5c', 6) + f('M0 0Q-26 -44 -58 -30Q-70 4 -48 20Q-20 22 0 0ZM0 0Q26 -44 58 -30Q70 4 48 20Q20 22 0 0Z', '#3b2c4a', 6) + raya('M-14 -6Q-30 -16 -42 -12M14 -6Q30 -16 42 -12', 4, '#7d6a94') + ci(0, 2, 13, '#4b3a5c', 6)), 'LUTO', '#d9cfe2') + pan(352, 31.8, g('translate(0 -40)', mascara(t)), 'BROMA', '#ffe3a0')
      + pan(0, 30.7, (() => { const e = pop(t, 32.6, 0.4); return f('M-150 -170L-96 -186L-40 -168L14 -192L70 -170L140 -182L156 -100L138 -30L158 60L132 150L60 168L10 150L-60 172L-128 154L-152 70L-134 -10L-158 -90Z', '#4a3428', 7) + raya('M-150 -170l-30 -34M140 -182l26 -30M-128 154l-30 40M132 150l34 34', 5, '#c9b487') + g(`scale(${n(e * 1000) / 1000}) rotate(${n(Math.sin(t * 3) * 5)})`, txt(0, 104, '?', 320, {col: H.amar, extra: `stroke="${INK}" stroke-width="16" paint-order="stroke"`})); })(), '', '#f1e3bd')
      + actor(`${u}i`, t, 'inocente', 1.12, -236, ino, {der: g('translate(-52 -64) rotate(-6)', lupa())}, 0)
      + (pol > 0 && t < 35 ? g(`translate(${n(60 + pol * 150 + Math.sin(pol * 7) * 60)} ${n(-800 - pol * 110 + Math.cos(pol * 9) * 40)}) rotate(${n(Math.sin(pol * 7) * 24)})`, [-1, 1].map((k) => g(`scale(${n(k * (0.45 + 0.55 * Math.abs(Math.sin(t * 24))) * 100) / 100} 1)`, f('M2 0Q30 -54 66 -36Q72 -4 40 4Q56 26 34 38Q10 32 2 6Z', '#cdbb98', 5) + ci(42, -18, 7, H.cafe) + raya('M8 -4Q30 -20 52 -26M8 6L30 24', 3.5, '#9a8560'))).join('') + el(0, 4, 7, 24, H.cafe, 5) + raya('M-2 -18q-8 -16 -18 -18M2 -18q8 -16 18 -18', 4)) : '')
      + (t > 34 ? `<ellipse cx="170" cy="-2" rx="${n(110 * cl(1 + (bote + 80) / 900, 0.2, 1))}" ry="14" fill="${INK}" opacity=".35"/>` + g(`translate(170 ${n(bote - 4)}) rotate(${n(Math.sin((t - 34.42) * 17) * 16 * Math.exp(-Math.max(0, t - 34.42) * 2.4))})`, cascabelote(84)) + golpe(t, 34.42, 170, -40, 130) : ''));
}

/* ------------------------------------------------ 9. La Fiesta de los Locos: el mundo al revés */
const MEDIEVO = () => fijo('medievo', () => casaVigas('v1', -640, 330, 560, '#f0dcae', '#b8553a', 1) + casaVigas('v2', -300, 300, 500, '#e8b98a', '#4a6a8a', 2) + casaVigas('v3', 300, 310, 520, '#e9d3a0', '#5a7a4a', 3) + casaVigas('v4', 640, 330, 570, '#dda88a', '#8a3f52', 4) + rect(-1900, -2600, 3800, 2700, '#e9c4d8', 0, 'opacity=".46"'));
const castillo = () => fijo('castillo', () => g('translate(0 -180)', [-190, 190].map((x) => rect(x - 60, -560, 120, 800, '#a79ac4', 7) + Array.from({length: 4}, (_, i) => rect(x - 66 + i * 36, -592, 24, 36, '#a79ac4', 7)).join('') + f(`M${x - 74} -590L${x} -760L${x + 74} -590Z`, H.vino, 7) + raya(`M${x} -760V-830`, 8) + f(`M${x} -830L${x + 66} -808L${x} -786Z`, H.amar, 6) + f(`M${x - 16} -420V-460Q${x} -484 ${x + 16} -460V-420Z`, '#5a4a86', 6)).join('') + rect(-150, -420, 300, 700, '#b8acd2', 7) + Array.from({length: 7}, (_, i) => rect(-150 + i * 44, -452, 28, 36, '#b8acd2', 7)).join('') + raya(Array.from({length: 18}, (_, i) => `M${n(-130 + azar(i) * 230)} ${n(-390 + azar(i + 4) * 300)}h34v16h-34Z`).join(''), 4, '#9488b4')));
function locos(u: string, t: number, r = 0) {
  const zr = 1 + 0.12 * Math.abs(Math.sin((r * Math.PI) / 180));
  const c = camara(t, {x: 0, y: -520, z: 1.7}, [{t: 35.55, dur: 0.6, y: -540, z: 1.44, e: 'sale'}, {t: 36.2, dur: 0.3, y: -560, z: 1.4, e: 'r'}, {t: 36.7, dur: 0.6, x: 0, y: -450, z: 0.94}]);
  const cc = {...c, z: c.z * zr, r};
  const b = (t - 0.584) / 0.6;
  const s = Math.sin(b * Math.PI);
  const loco = pose(t, {}, []);
  Object.assign(loco, {x: 0, risa: 0.7, abre: 0.9, sonrisa: 1, giro: s * 0.5, ladea: s * 10, inclina: s * 5, izq: [-176, -520 - s * 60], der: [176, -520 + s * 60], codoI: 50, codoD: 50, aplasta: 0.25 * Math.abs(Math.cos(b * Math.PI)), mira: [s * 0.5, 0]});
  const med = pose(t, {giro: 0.2, izq: [-150, -430], der: [150, -430], codoI: 70, codoD: 70, abre: 0.4, sonrisa: -0.4, cejas: 0.8, ladea: s * 3, mira: [0.5, -0.4]}, [{t: 37.9, abre: 1, mira: [0, -1]}]);
  const obi = pose(t, {giro: 0.35, izq: [-126, -140], der: [150, -270], tipoD: 'dedo', sonrisa: 0.9, abre: 0.5, mira: [0.7, 0.4]}, [{t: 37.9, izq: [-150, -330], abre: 1}]);
  const lado = 620 * (1 - paso(t, 36.62, 37.05)); // entran después del Loco, uno por lado
  const e = pop(t, 37.1, 0.35) * (1 - paso(t, 38.62, 38.76));
  return mundo(cc, 0.2, rayos(t, 0, -640, '#f4b8c8', '#f8c9b4')) + mundo(cc, 0.4, cerros('#c79ab8', -260, 21, 300) + g('translate(0 -100)', castillo())) + mundo(cc, 0.85, MEDIEVO())
    + mundo(cc, 1, fijo('sueloMed', () => suelo('#b58aa0', {filas: 11})) + golpe(t, 36.28, 0, -620, 420) + banderines(-640, 640, -1010, 60, t, 14, [H.amar, H.verde, H.terra, H.crema])
      + g('translate(0 0)', rect(-150, -150, 300, 150, H.cafe, 8) + raya('M-150 -110H150M-150 -44H150', 18) + raya('M-150 -110H150M-150 -44H150', 9, H.lata2) + raya('M-90 -150V0M-30 -150V0M30 -150V0M90 -150V0', 4, tinta(H.cafe, -0.4))) + g('translate(0 -150)', actor(`${u}l`, t, 'bromista-loco', 0.98, 0, loco))
      + actor(`${u}m`, t, 'inocente-medio', 1.0, -350 - lado, med) + g(`translate(${n(-350 - lado)} ${n(-478 + Math.abs(s) * -6)}) rotate(${n(s * 3)}) scale(.95)`, burro(`${u}b`, t))
      + actor(`${u}o`, t, 'obispillo', 1, 340 + lado, obi)
      + confeti(t, 36.28, 0, -620, 30, 560)
      + (e > 0.02 ? g(`translate(0 40) scale(${n(e * 1000) / 1000})`, f('M-290 24L-240 60L-290 100H-210V24ZM290 24L240 60L290 100H210V24Z', tinta(H.vino, -0.2), 7) + f('M-240 8H240V84H-240Z', H.vino, 8) + raya('M-226 20H226M-226 72H226', 3, H.amar) + txt(0, 60, 'EUROPA MEDIEVAL', 38, {fam: UNB, peso: 800, col: H.crema})) : ''));
}

/* ------------------------------------------------ 10. Hoy otra vez: ¿y el regalo? */
/** duración del video: el último cuadro empata con el primero */
const FIN = 44.7;
const REJA: Array<[Juguete, number, number]> = [['guitarra', -166, 4], ['caballito', -4, -14], ['sillita', 158, 0], ['trompo', -132, 186], ['jarrito', 4, 184], ['sonaja', 138, 192]];
function final(u: string, t: number, r = 0) {
  const zr = 1 + 0.12 * Math.abs(Math.sin((r * Math.PI) / 180));
  const c0 = camara(t, {x: 0, y: -440, z: 1.05}, [{t: 40.2, dur: 0.6, x: 110, y: -520, z: 1.14}, {t: 41.2, dur: 0.5, x: -40, y: -420, z: 1.24}, {t: 42.3, dur: 0.6, x: 0, y: -430, z: 1.02}, {t: 43.0, dur: 0.5, x: -20, y: -440, z: 1.12}, {t: 44.2, dur: 0.46, x: 24, y: -560, z: 1.28}]);
  const c = {...c0, z: c0.z * zr, r};
  const ino = pose(t, {giro: 0.5, mira: [0.7, -0.3], izq: [-120, -190], der: [120, -190], codoI: 80, codoD: 80, abre: 0, sonrisa: -0.3, cejas: 0.3}, [{t: 41.0, giro: 0, mira: [0, 1], sonrisa: -1, ladea: -4, izq: [-166, -150], der: [166, -150], codoI: 50, codoD: 50}, {t: 42.3, mira: [0, 0.1], enojo: 0.5, cejas: 0, ladea: 0}, {t: 43.05, mira: [0.6, -0.2], giro: 0.5, enojo: 0.2}, {t: 43.8, giro: 0, abre: 0.9, sonrisa: 1, cejas: 1, enojo: 0, mira: [0, 0.7]}, {t: 44.34, dur: 0.28, izq: [-150, -170], der: [146, -180], giro: 0.2, mira: [0.5, -0.7], abre: 0.35, sonrisa: 0, cejas: 0.6}]);
  const bro = pose(t, {risa: 1, abre: 0.9, sonrisa: 1, giro: -0.4, ladea: 6, izq: [-150, -300], codoI: 70, tipoI: 'puño', der: [138, -575], codoD: 64}, [{t: 41.1, risa: 0, abre: 0.2, sonrisa: 0.6, mira: [-0.7, 0.5], giro: -0.8, der: [150, -420]}, {t: 41.8, sonrisa: 0, cejas: 1, abre: 0.5}, {t: 42.6, giro: 0, mira: [0, 0]}, {t: 43.1, giro: -0.2, mira: [-0.2, -0.9], izq: [-120, -420], tipoI: 'palma'}, {t: 44.1, dur: 0.5, risa: 1, abre: 0.9, sonrisa: 1, giro: -0.4, ladea: 6, izq: [-176, -470], tipoI: 'dedo', codoI: 60, der: [138, -575], mira: [0, 0], cejas: 0}]);
  const ola = Math.sin((t - 44.7) * 8) * 16;
  bro.der = [bro.der[0] + ola, bro.der[1]];
  const tira = t < 44.32 ? 0 : ((t - 44.32) / 0.32) ** 1.7 * 1300;
  const para = paso(t, 41.0, 41.4);
  const v = cl((t - 43.5) / 1.2);
  const pal: P2 = [-700 + 429 * v - Math.sin(v * Math.PI) * 60, -520 - 173 * v + Math.sin(v * Math.PI * 2) * 40];
  return CIELO_HOY(t - FIN, c) + mundo(c, 0.85, CASAS_HOY()) + mundo(c, 1, fijo('sueloHoy', () => suelo('#d9a86a')) + golpe(t, 43.8, -176, -330, 430) + actor(`${u}b`, t, 'bromista', 1.25, 226, bro, {der: g(`rotate(${n(-14 + ola * 0.8)}) translate(0 -26)`, billete())}) + actor(`${u}i`, t, 'inocente', 1.25, -176, ino)
    + (tira < 1290 ? g(`translate(${n(-176 + tira * 0.16)} ${n(-236 + 52 * para - tira)}) rotate(${n(tira * 0.05)}) scale(${n((0.62 - 0.06 * para) * 1000) / 1000})`, charola(`${u}c`, 350, (t - 41.3) / 0.7, 105 + 225 * para) + (t > 41.4 ? REJA.map(([q, x, y], i) => { const lleno = pop(t, 43.72 + i * 0.022, 0.26); return g(`translate(${x} ${y})`, (lleno < 0.9 ? `<g opacity="${n(paso(t, 41.45, 41.8) * 100) / 100}">${g('scale(1.3)', juguete(`${u}h${i}`, q, t, true).replace(/stroke="#fff"/g, `stroke="${H.vino}"`).replace(/stroke-width="[\d.]+"/g, 'stroke-width="8"'))}</g>` : '') + (lleno > 0.02 ? g(`scale(${n(lleno * 1300) / 1000})`, juguete(`${u}q${i}`, q, t)) : '')); }).join('') : '')) : '')
    + (t > 43.5 ? paloma(`${u}p`, t, {x: pal[0], y: pal[1], k: 0.92, vuela: 1, giro: 0.8, ladea: 12, abre: 0.5, mira: [0.5, 0.5]}) : ''))
    + FRENTE_HOY(t - FIN, c);
}

/* ------------------------------------------------ montaje */
const iris = (u: string, x: number, y: number, k: number, antes: string, despues: string, col: string, R = 1500) => { const r = Math.max(0.1, R * k * k); return antes + ci(x, y, r + 46, col) + ci(x, y, r + 14, INK) + `<clipPath id="${u}ir"><circle cx="${x}" cy="${y}" r="${n(r)}"/></clipPath><g clip-path="url(#${u}ir)">${despues}</g>`; };
/** la hoja nueva empuja a la anterior, con la orilla de papel rasgado */
const empuja = (u: string, k: number, dir: 1 | -1, antes: string, despues: string) => { const e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2; const x = dir * 1130 * (1 - e); const orilla = (o: number, s: number) => { let d = `M${dir > 0 ? o : 1080 - o} -20`; for (let i = 0; i <= 32; i++) d += `L${n((dir > 0 ? o : 1080 - o) + (azar(i + s) - 0.5) * 34)} ${i * 61}`; return `${d}${dir > 0 ? 'L1400 1960V-20Z' : 'L-320 1960V-20Z'}`; }; return g(`translate(${n(-dir * 1130 * e)} 0)`, antes) + g(`translate(${n(x)} 0)`, f(orilla(-34, 5), INK, 0, 'opacity=".3"') + f(orilla(-22, 9), '#fff6e2') + `<clipPath id="${u}em"><path d="${orilla(8, 2)}"/></clipPath><g clip-path="url(#${u}em)">${despues}</g>`); };

type Escena = (u: string, t: number) => string;
interface Corte {a: number; dur: number; pasa: (u: string, k: number, antes: string, despues: string) => string; dib: Escena}
const CORTES: Corte[] = [
  {a: 0, dur: 0, pasa: (_u, _k, _a, d) => d, dib: hoy},
  {a: 4.08, dur: 0.4, pasa: (u, k, a, d) => empuja(u, k, 1, a, d), dib: prestado},
  {a: 8.2, dur: 0.44, pasa: (u, k, a, d) => iris(u, 560, 930, k, a, d, H.amar), dib: colonia},
  {a: 13.6, dur: 0.4, pasa: (u, k, a, d) => empuja(u, k, -1, a, d), dib: moños},
  {a: 16.84, dur: 0.42, pasa: (u, k, a, d) => iris(u, 500, 940, k, a, d, H.rosa), dib: charolita},
  {a: 25.0, dur: 0.5, pasa: (u, k, a, d) => iris(u, 540, 900, k, a, d, '#3a4080'), dib: belen},
  {a: 30.42, dur: 0.46, pasa: (u, k, a, d) => iris(u, 520, 760, k, a, d, H.amar), dib: archivo},
  {a: 35.42, dur: 0.42, pasa: (u, k, a, d) => iris(u, 540, 980, k, a, d, H.amar), dib: (u, t) => locos(u, t, giro(t))},
  {a: 39.3, dur: 0, pasa: (_u, _k, _a, d) => d, dib: (u, t) => final(u, t, giro(t))},
];
/** el mundo se voltea en «todo iba al revés» y termina la vuelta al llegar a hoy */
const giro = (t: number) => (t < 38.95 ? 180 * paso(t, 37.95, 38.6) : 180 + 180 * paso(t, 38.95, 39.65));
export function drawInocentes(p: InocentesProps, t: number, uid: string): string {
  void p;
  let i = 0;
  while (i + 1 < CORTES.length && CORTES[i + 1].a <= t) i++;
  const s = CORTES[i];
  const k = s.dur ? (t - s.a) / s.dur : 1;
  const ahora = s.dib(`${uid}s${i}`, t);
  if (k >= 1 || !i) return ahora;
  return s.pasa(uid, cl(k), CORTES[i - 1].dib(`${uid}s${i - 1}`, t), ahora);
}

/* ------------------------------------------------ portada (también entra en el recorte 3:4: y de 240 a 1680) */
export function portada(_p?: InocentesProps): string {
  const t = 12.3;
  const c = {...CAM, y: -520};
  const ino = pose(0, {giro: 0.2, mira: [0.3, -1], izq: [-170, -330], der: [150, -200], codoI: 60, cejas: 1, abre: 0.6, sonrisa: 0});
  const bro = pose(0, {risa: 0.6, abre: 0.9, sonrisa: 1, giro: -0.4, ladea: 6, izq: [-184, -480], tipoI: 'dedo', codoI: 60, der: [168, -500], codoD: 50});
  const tira = (y: number, w: number, h: number, r: number, col: string) => g(`translate(540 ${y}) rotate(${r})`, g('translate(8 14)', f(`M${-w / 2} ${-h / 2}H${w / 2}V${h / 2}H${-w / 2}Z`, INK, 0, 'opacity=".35"')) + hojaPapel(w, h, col));
  return CIELO_HOY(0, c) + mundo(c, 0.85, CASAS_HOY()) + mundo(c, 1, suelo('#d9a86a') + actor('pb', t, 'bromista', 1.02, 236, bro, {der: g('rotate(-10) translate(0 -26)', billete())}) + actor('pi', t, 'inocente', 1.12, -190, ino, {cabeza: g('scale(.84) translate(0 -18)', paloma('pp', 0.4, {k: 0.92, giro: 0.3, abre: 0.6, mira: [0.6, 0.2]}))}) + g('translate(30 40) scale(1.02)', regalo('pr'))) + mundo(c, 1.35, nopal(-600, 1.05))
    + tira(318, 760, 116, -1.6, H.crema) + txt(540, 346, '¿Te hicieron la de', 82, {peso: 700}) + tira(546, 960, 322, 0.8, H.terra) + g('rotate(.8 540 534)', txt(540, 518, '«Inocente', 162, {col: '#fffaf0'}) + txt(540, 652, 'palomita»?', 162, {col: H.amar}))
    + tira(1612, 700, 104, 1.2, H.amar) + g('rotate(1.2 540 1612)', txt(540, 1636, 'Te deben un regalo', 70, {peso: 900, col: H.vino}));
}

/** Hoja con todo el elenco: node scripts/vista.mjs --elenco */
export function hojaElenco(t = 0.6) {
  const L: Array<[Quien | 'paloma', string, string, string, string, Partial<PoseH>]> = [
    ['bromista', 'BROMISTA', 'Copete, bigote y diente de oro', H.turq, '#14837a', {giro: 0.35, ladea: 5, inclina: 3, izq: [-120, -300], der: [170, -520], tipoI: 'puño', codoI: 90, codoD: 50, abre: 0.7, sonrisa: 0.9}],
    ['inocente', 'INOCENTE', 'Suéter tejido y bufanda', '#ef6a4c', '#c4482c', {giro: -0.2, ladea: -5, izq: [-160, -330], der: [150, -170], codoI: 50, sonrisa: 0.8, abre: 0.5, mira: [0.3, -0.2]}],
    ['paloma', 'PALOMITA', 'La del dicho, con su moño', H.azul, '#1f4783', {}],
    ['herodes', 'HERODES', 'Brocado, armiño y barba rizada', '#4c3f86', '#352a63', {giro: -0.3, enojo: 0.7, izq: [-210, -300], der: [196, -150], tipoI: 'dedo', codoI: 60, sonrisa: 0}],
    ['bromista-colonia', 'COLONIA', 'Casaca bordada y tricornio', H.ocre, '#c97d17', {giro: 0.4, ladea: 4, izq: [-110, -330], der: [176, -480], codoI: 90, tipoI: 'puño', abre: 0.5, sonrisa: 0.8}],
    ['inocente-colonia', 'COLONIA', 'Manta, faja y morral', H.verde, '#41752f', {giro: -0.2, ladea: -4, izq: [-150, -200], der: [164, -320], sonrisa: 0.8, abre: 0.5}],
    ['bromista-1900', '1900', 'Chaleco de brocado y leontina', '#e2b85a', '#b98a2c', {giro: 0.35, ladea: 5, izq: [-110, -300], der: [160, -520], codoI: 90, tipoI: 'puño', abre: 0.6, sonrisa: 0.9}],
    ['inocente-1900', '1900', 'Gorra a cuadros y tirantes', H.vino, '#651a2a', {giro: -0.25, ladea: -5, izq: [-160, -320], der: [150, -170], sonrisa: 0.8, abre: 0.5}],
    ['bromista-loco', 'EL LOCO', 'Rombos, orejas y cascabeles', '#4c3f86', '#352a63', {giro: 0.3, ladea: 8, inclina: 4, izq: [-170, -470], der: [170, -520], abre: 0.8, sonrisa: 1, risa: 0.5}],
    ['inocente-medio', 'MEDIEVAL', 'Remiendos, bolsa y cuerda', H.turq, '#14837a', {giro: -0.2, ladea: -5, izq: [-150, -180], der: [160, -320], sonrisa: 0.8, abre: 0.6}],
    ['obispillo', 'OBISPILLO', 'Obispo por un día', H.azul, '#1f4783', {giro: 0.2, ladea: 3, izq: [-140, -180], der: [150, -300], tipoD: 'dedo', sonrisa: 0.9, abre: 0.4}],
    ['canonigo', 'CANÓNIGO', 'Lentes, rosario y armiño', '#ef6a4c', '#c4482c', {giro: -0.25, ladea: -4, izq: [-170, -160], der: [170, -300], cejas: 0.6, sonrisa: 0.1}],
  ];
  const nicho = (c: string) => [150, 112, 74].map((r, i) => raya(`M${180 - r} 800V${330 + i * 60}A${r} ${r} 0 0 1 ${180 + r} ${330 + i * 60}V800`, 7, '#fff', `opacity="${0.2 - i * 0.04}"`)).join('') + f('M0 760H360V960H0Z', c);
  return L.map(([q, nom, sub, bg, bg2, pose], i) => g(`translate(${(i % 6) * 360} ${Math.floor(i / 6) * 960})`, `<svg width="360" height="960"><rect width="360" height="960" fill="${bg}"/>${nicho(bg2)}<ellipse cx="180" cy="800" rx="130" ry="18" opacity=".3"/>` + g(`translate(180 800) scale(${q === 'herodes' ? 0.8 : 0.9})`, q === 'paloma' ? palomita(`h${i}`, t, {...PALOMA, k: 1.45, giro: 0.3, ladea: 3}) + g('translate(40 -500)', palomita(`hv${i}`, 0.05, {...PALOMA, k: 0.85, vuela: 1, giro: -0.4, abre: 0.7, ladea: -8})) : muneco(`h${i}`, t, q, {...QUIETO, ...pose})) + `<text x="180" y="872" font-family="Unbounded" font-weight="800" font-size="32" text-anchor="middle" fill="#fff">${nom}</text><text x="180" y="908" font-family="Inter" font-weight="700" font-size="20" text-anchor="middle" fill="#fff" opacity=".9">${sub}</text></svg>`)).join('');
}
