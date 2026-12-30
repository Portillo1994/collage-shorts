/**
 * «Universo Paralello»: la fiesta que se muda. Un solo mundo que se recorre hacia la derecha y da la vuelta:
 * montaña (x = 0) → pueblo → carretera → playa → taquilla → otra vez la montaña (x = L). Unidades: piso en y = 0.
 * Actúan los personajes de las hojas (elenco.ts) y los invitados (invitados.ts); los tiempos llegan en `m` (segundo en que suena cada palabra).
 */
import {BANDA, C, TINTA, altoCarga, caida, ci, cl, el, f, fiestero, g, lado, largo, n, peludo, plumon, raya, veteranoBaila, type Animo, type Fiestero, type P2} from './elenco';
import {mez, resorte, sigue, suave, type CamCabina} from './cabina';
import {azar, destellos, golpe, pop, rect, va} from './escenario';
import {peludoGira, swarupGira, type P3} from './giros';
import {fiesteroGira, hermanoGira, largoGira, plumonGira, veteranoGira, type PoseElenco} from './girosElenco';
import {QUIETO, invitado, type PoseInv, type Quien} from './invitados';

const INK = TINTA;
export const L = 12500;
export const LUGAR = {pueblo: 2800, mar: 6500, taquilla: 8300, lado: 10700};
export interface ParalelloProps {
  bpm: number;
  /** todo ocurre dentro de los fondos pintados (src/lib/paralelloPintado.ts) */
  pintado?: boolean;
  /** segundo en que suena cada palabra o golpe */
  m: Record<string, number>;
  /** duración total: al final la montaña ya está como en el segundo 0 */
  fin: number;
  tomas: CamCabina[];
  /** datos en pantalla (coordenadas del cuadro) */
  placas?: Array<{t: number; hasta: number; txt: string; x?: number; y?: number; tam?: number; tono?: 'lima' | 'rojo'}>;
  /** sin el velo del titular (la portada pone el suyo) */
  sinVelo?: boolean;
  /** sin gente de espaldas (portadas) */
  sinPublico?: boolean;
  /** centro de la luna (la portada la quita de atrás del titular) */
  luna?: [number, number];
}

const U = "font-family=\"Unbounded, Inter, sans-serif\" font-weight=\"800\"";
export const texto = (x: number, y: number, s: string, tam: number, col: string, ancho?: number, extra = '') => `<text x="${n(x)}" y="${n(y)}" ${U} font-size="${tam}" text-anchor="middle" fill="${col}"${ancho ? ` textLength="${ancho}" lengthAdjust="spacingAndGlyphs"` : ''} ${extra}>${s}</text>`;

/**
 * Cada lugar tiene su propio cielo: noche con luna (montaña), rayos de sol (pueblo), amanecer (llegada a la playa), mandala (la fiesta),
 * atardecer con papalotes (2004) y mediodía (taquilla). Entre uno y otro hay una orilla de papel que pasa con la cámara.
 * Todo lo que gira da vueltas completas en 100 tiempos, para que el video se repita sin salto.
 */
const VUELTA = 100;
const cielo0 = (col: string) => `<rect x="-80" y="-80" width="1240" height="2080" fill="${col}"/>`;
/** franja ondulada que tapa de `y` hacia abajo */
const banda = (y: number, col: string, amp: number, b: number, fa: number, borde = '') => { const pts = Array.from({length: 15}, (_, i) => `${i * 90 - 90} ${n(y + amp * Math.sin(i * 0.9 + fa + (b * Math.PI * 12) / VUELTA) + amp * 0.4 * Math.sin(i * 2.1 + fa * 2))}`).join('L'); return f(`M${pts}V2000H-90Z`, col) + (borde ? raya(`M${pts}`, 7, borde) : ''); };
/** nube plana de papel */
const nube = (x: number, y: number, k: number, col: string, sombra: string) => g(`translate(${n(x)} ${n(y)}) scale(${k})`, f('M-170 40Q-214 40 -210 4Q-204 -34 -156 -30Q-146 -92 -84 -90Q-52 -138 6 -122Q52 -154 92 -108Q152 -112 158 -52Q212 -50 212 0Q212 40 168 40Z', col, 8) + f('M-170 36Q-206 36 -204 8Q-150 22 -60 12Q60 26 206 4Q206 36 168 36Z', sombra));
const alPaso = (x: number, b: number, vueltas = 1) => ((((x + (b / VUELTA) * 1560 * vueltas) % 1560) + 1560) % 1560) - 240;

const LUNA: P2 = [230, 625];
/** montaña: noche violeta; las estrellas dejan su rastro alrededor de la luna */
function cieloNoche(b: number, vivo: number, dx: number, luna: P2 = LUNA) {
  const [cx, cy] = [n(luna[0] + dx), luna[1]];
  const rastro = Array.from({length: 11}, (_, i) => { const r = 210 + i * 92; const c = 2 * Math.PI * r; const [a, h] = [c * (0.05 + 0.05 * azar(i)), c * (0.09 + 0.07 * azar(i + 30))]; const q = Math.round(c / (a + h)); return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${['#7a5cff', '#fff1d6', '#4ff0c8', '#a98bff', '#ff8fd0'][i % 5]}" stroke-width="${i % 3 ? 5 : 8}" stroke-linecap="round" opacity="${n((0.38 + 0.3 * vivo * caida(b + i * 0.5)) * 100) / 100}" stroke-dasharray="${n((a / (a + h)) * (c / q))} ${n((h / (a + h)) * (c / q))}" transform="rotate(${n((i % 2 ? 360 : 720) * (b / VUELTA) + i * 47)} ${cx} ${cy})"/>`; }).join('');
  return cielo0('#140c42') + ci(cx, cy, 640, '#1c1258') + ci(cx, cy, 400 + 14 * vivo * caida(b), '#271a78') + ci(cx, cy, 236 + 16 * vivo * caida(b), '#3a28a4') + rastro
    + ci(cx, cy, 138, '#fff1d6', 9) + f(`M${cx + 40} ${cy - 128}A134 134 0 0 1 ${cx + 40} ${cy + 128}A190 190 0 0 0 ${cx + 40} ${cy - 128}Z`, '#e2c6e8') + ci(cx - 52, cy - 40, 28, '#e9d3dd') + ci(cx - 18, cy + 58, 36, '#e9d3dd') + ci(cx + 34, cy - 66, 16, '#e9d3dd') + ci(cx - 82, cy + 30, 13, '#e9d3dd')
    + banda(1130, '#22166c', 26, b, 1);
}
/** pueblo: el sol se mete detrás de las casas y avienta rayos */
function cieloRayos(b: number, vivo: number, dx: number) {
  const [cx, cy] = [n(400 + dx), 1130];
  const q = 14;
  const rayos = Array.from({length: q}, (_, i) => { const [a, z] = [i, i + 0.5].map((k) => ((k / q) * 2 + (b / VUELTA) * (8 / q) * 2) * Math.PI); return `M${cx} ${cy}L${n(cx + 1900 * Math.cos(a))} ${n(cy + 1900 * Math.sin(a))}L${n(cx + 1900 * Math.cos(z))} ${n(cy + 1900 * Math.sin(z))}Z`; }).join('');
  return cielo0('#c93a4e') + f(rayos, '#e85a3c') + ci(cx, cy, 470 + 18 * vivo * caida(b), '#f58a3a') + ci(cx, cy, 350 + 12 * vivo * caida(b), '#ffb23e', 9) + ci(cx, cy, 258, '#ffd866')
    + nube(alPaso(150, b), 640, 0.8, '#7d2a5e', '#5c1d50') + nube(alPaso(900, b), 820, 1, '#96305e', '#6d2254') + nube(alPaso(560, b), 520, 0.55, '#7d2a5e', '#5c1d50');
}
/** llegada a la playa: amanece; `sale` (0 a 1) sube el sol */
function cieloAmanecer(b: number, sale: number, dx: number) {
  const [cx, cy] = [n(330 + dx), n(mez(1080, 800, sale))];
  return cielo0('#3a3f9e') + banda(430, '#6f55b8', 30, b, 0) + banda(590, '#c765b0', 30, b, 1.4) + banda(740, '#f58a9c', 28, b, 2.6) + banda(880, '#ffb48a', 24, b, 4) + banda(1000, '#ffd592', 18, b, 5.2)
    + ci(cx, cy, 300, '#ffe9b0').replace('/>', ' opacity=".45"/>') + ci(cx, cy, 222, '#ffe9b0').replace('/>', ' opacity=".6"/>') + ci(cx, cy, 152, '#fff6d8', 9)
    + [[620, 700, 1], [740, 640, 0.7], [840, 730, 0.8], [180, 610, 0.6]].map(([x, y, k], i) => raya(`M${n(x + dx * 1.5 - 46 * k)} ${n(y - 16 * k - 12 * k * Math.sin(b * Math.PI + i))}Q${n(x + dx * 1.5 - 20 * k)} ${n(y - 26 * k)} ${n(x + dx * 1.5)} ${y}Q${n(x + dx * 1.5 + 20 * k)} ${n(y - 26 * k)} ${n(x + dx * 1.5 + 46 * k)} ${n(y - 16 * k - 12 * k * Math.sin(b * Math.PI + i))}`, 9 * k)).join('');
}
/** la fiesta: mandala líquido que sale del horizonte */
function cieloMandala(b: number, vivo: number, x0: number, y0: number) {
  const PASO = 190;
  const fase = b * 0.24;
  const k0 = Math.floor(fase);
  let s = cielo0('#052447');
  for (let i = 9; i >= 0; i--) {
    const r = (i + (fase - k0)) * PASO * (1 + 0.035 * vivo * caida(b));
    if (r < 8) continue;
    const c = (((i - k0) % 3) + 3) % 3;
    const giro = (i - k0) % 2 ? 1 : -1;
    const pts = Array.from({length: 72}, (_, j) => { const a = (j / 72) * Math.PI * 2; const q = r * (1 + (0.05 + 0.055 * vivo) * Math.sin(9 * a + giro * ((b * Math.PI) / 12.5) + i)); return `${n(x0 + Math.cos(a) * q)} ${n(y0 + Math.sin(a) * q * 0.96)}`; });
    s += `<path d="M${pts.join('L')}Z" fill="${['#07366b', '#0a5a86', '#0f8a93'][c]}"/>`;
    if (c === 2) s += `<path d="M${pts.join('L')}Z" fill="none" stroke="#4ff0c8" stroke-width="${n(4 + 5 * vivo)}" stroke-dasharray="2 26" stroke-linecap="round" opacity="${n(0.35 + 0.4 * vivo)}"/>`;
  }
  return s;
}
/** el recuerdo de 2004: atardecer de rizos de papel y papalotes que jalan con el bombo */
function cieloPapalotes(b: number, dx: number) {
  const rizo = (x: number, y: number, r: number, col: string, osc: string, sen: number) => g(`translate(${n(x + dx)} ${n(y + 10 * Math.sin((b * Math.PI * 12) / VUELTA + x))}) scale(${sen} 1)`,
    f(`M${-r * 2.6} ${r}Q${-r * 1.9} ${r * 0.2} ${-r} ${r * 0.3}A${r} ${r} 0 1 1 ${r} 0Q${r * 1.2} ${r * 0.7} ${r * 2.4} ${r}Z`, col, 8) + raya(`M${-r * 0.2} ${r * 0.62}A${n(r * 0.66)} ${n(r * 0.66)} 0 1 1 ${n(r * 0.6)} ${n(-r * 0.1)}A${n(r * 0.42)} ${n(r * 0.42)} 0 1 1 ${n(-r * 0.24)} ${n(-r * 0.12)}A${n(r * 0.22)} ${n(r * 0.22)} 0 1 1 ${n(r * 0.16)} ${n(-r * 0.06)}`, 11, osc));
  const papalote = (x: number, y: number, k: number, c: string[], i: number) => {
    const X = x + dx * 1.6 + 16 * Math.sin((b * Math.PI) / 4 + i * 2);
    const Y = y - 14 * caida(b + i * 0.25) + 10 * Math.sin((b * Math.PI) / 4 + i);
    const cola = Array.from({length: 13}, (_, j): P2 => [16 * Math.sin(j * 0.85 - b * Math.PI * 0.5 + i) * Math.min(1, j / 3) - j * 5, 96 + j * 17]);
    return raya(`M${n(X)} ${n(Y + 40)}Q${n(X - 60)} ${n(Y + 360)} ${n(540 + (x - 540) * 0.35)} 1240`, 4, '#fff1d6', 'opacity=".55"')
      + g(`translate(${n(X)} ${n(Y)}) rotate(${n(12 * Math.sin((b * Math.PI) / 4 + i * 2) + (i % 2 ? -14 : 14))}) scale(${k})`, raya(`M${cola.map((q) => q.map(n).join(' ')).join('L')}`, 7, INK) + [3, 6, 9, 12].map((j, q) => f(`M${n(cola[j][0])} ${n(cola[j][1])}l-20 -13v26ZM${n(cola[j][0])} ${n(cola[j][1])}l20 -13v26Z`, c[q % 2], 5)).join('')
        + f('M0 -112L78 -18L0 98L-78 -18Z', c[0], 9) + f('M0 -112L78 -18H0ZM0 98L-78 -18H0Z', c[1]) + raya('M0 -112V98M-78 -18H78', 6) + f('M0 -112L78 -18L0 98L-78 -18Z', 'none', 9));
  };
  return cielo0('#35126b') + banda(500, '#5d1c85', 22, b, 0.6) + banda(690, '#96308f', 22, b, 2.2) + banda(860, '#d64a86', 18, b, 3.7) + banda(985, '#ff7d6e', 14, b, 5) + banda(1075, '#ffb56b', 10, b, 1.2)
    + rizo(890, 700, 96, '#7a2a96', '#b04bb0', 1) + rizo(130, 820, 112, '#b43a8e', '#e56aa0', -1) + rizo(960, 960, 84, '#e85f80', '#ff9a86', -1) + rizo(420, 990, 66, '#ff8f70', '#ffc08a', 1)
    + papalote(790, 660, 0.92, [C.lima, C.turq], 0) + papalote(235, 655, 0.8, [C.nar, C.crema], 1) + papalote(545, 590, 0.6, [C.amar, C.rosa], 2);
}
/** haces de luz de la fiesta: salen del horizonte y se mecen despacio (sin parpadeos) */
const haces = (b: number, k: number) => `<g opacity="${n(k * 100) / 100}">${[[-60, C.turq], [250, '#6a5cff'], [540, C.lima], [830, C.rosa], [1140, C.turq]].map(([x, c], i) => { const a = (i - 2) * 13 + 11 * Math.sin((b * Math.PI) / 8 + i * 1.3); return `<g transform="translate(${x} 1150) rotate(${n(a)})"><path d="M-16 0L-120 -1300H120L16 0Z" fill="${c}" opacity=".3"/><path d="M-7 0L-46 -1300H46L7 0Z" fill="${c}" opacity=".34"/></g>`; }).join('')}</g>`;
/** taquilla: mediodía con nubes de papel */
function cieloDia(b: number, vivo: number, dx: number) {
  const [cx, cy] = [n(210 + dx), 690];
  const picos = Array.from({length: 16}, (_, i) => g(`translate(${cx} ${cy}) rotate(${n(i * 22.5 + (b / VUELTA) * 360)})`, f(`M-26 -150L0 ${n(-(i % 2 ? 214 : 250) - 14 * vivo * caida(b))}L26 -150Z`, i % 2 ? '#ff9a3d' : '#ffd23e', 7))).join('');
  return cielo0('#1487c4') + banda(560, '#1ea3d6', 22, b, 0.4) + banda(790, '#45c0e4', 22, b, 2) + banda(980, '#8bdcef', 16, b, 3.4) + picos + ci(cx, cy, 134, '#ffe27a', 9)
    + nube(alPaso(420, b), 590, 0.72, '#ffffff', '#cdeaf6') + nube(alPaso(1100, b), 740, 1.05, '#ffffff', '#cdeaf6') + nube(alPaso(780, b), 930, 0.6, '#f2fbff', '#bfe4f2') + nube(alPaso(60, b), 900, 0.8, '#f2fbff', '#bfe4f2');
}

/* ------------------------------------------------ lejos */
/** mesas de cima plana de la Chapada, con una cascada */
const mesetas = () => f('M-900 200V-150L-760 -170L-700 -330L-420 -345L-350 -190L-200 -170L-150 -420L-120 -436L170 -430L215 -300L260 -210L380 -205L430 -370L640 -360L720 -170L900 -140V200Z', '#4a35b8', 8)
  + f('M-700 -330L-420 -345L-392 -285L-520 -270L-560 -300L-690 -290ZM-120 -436L170 -430L196 -355L60 -372L0 -340L-60 -376L-140 -366ZM430 -370L640 -360L670 -300L560 -318L520 -290L420 -316Z', '#8068e8')
  + raya('M20 -345Q28 -240 18 -150M34 -348Q44 -240 40 -150', 9, '#9fd8ff') + raya('M-600 -240v70M-480 -250v90M-60 -300v110M130 -300v90M500 -250v70M600 -260v90', 6, '#2a1a86');
const MARES = {fiesta: ['#0b5f8f', '#39c8d8', '#7ff3e2'], amanecer: ['#5a6cc4', '#ffb3a6', '#ffe9b0'], tarde: ['#5a2288', '#ff6fa3', '#ffc06b'], dia: ['#0f8fbf', '#6fe0ee', '#ffffff']};
const mar = (b: number, de: keyof typeof MARES = 'fiesta') => rect(-1200, -300, 2400, 700, MARES[de][0]) + raya('M-1200 -300H1200', 9)
  + [0, 1, 2, 3].map((i) => { const y = -262 + i * 46; const dx = 40 * Math.sin(b * Math.PI * 0.24 + i * 1.7); return raya(Array.from({length: 13}, (_, j) => `M${n(-1200 + j * 190 + dx + (i % 2) * 90)} ${y}q28 -${10 + i * 2} 56 0t56 0`).join(''), 6 + i, MARES[de][i % 2 ? 1 : 2], 'opacity=".8"'); }).join('');

/* ------------------------------------------------ plantas, casas y utilería */
const hojas = ['#0f9d7a', '#19c9b4', '#0c7d6c'];
/** palmera de coco: tronco curvo y hojas que se mecen */
export function palmera(h: number, curva: number, b: number, fase = 0, col = hojas, tronco = '#7a4664') {
  const [tx, ty] = [curva, -h];
  const mece = Math.sin(b * Math.PI * 0.24 + fase) * 5;
  const hoja = (a: number, i: number) => g(`translate(${n(tx)} ${n(ty)}) rotate(${n(a + mece * (0.6 + 0.2 * (i % 3)))})`, f('M0 0Q70 -66 166 -34Q216 -14 236 40L206 22L196 50L166 18L150 46L122 10L102 34L80 2L58 20Q30 6 0 0Z', col[i % 3], 7) + raya('M8 -3Q90 -46 206 14', 4, INK, 'opacity=".45"'));
  return raya(`M0 4Q${n(-curva * 0.35)} ${n(-h * 0.5)} ${n(tx)} ${n(ty)}`, 42) + raya(`M0 0Q${n(-curva * 0.35)} ${n(-h * 0.5)} ${n(tx)} ${n(ty)}`, 27, tronco) + raya(`M0 0Q${n(-curva * 0.35)} ${n(-h * 0.5)} ${n(tx)} ${n(ty)}`, 27, '#5a3050', 'stroke-dasharray="4 26"').replace('stroke-linecap="round"', '')
    + [-160, -118, -200].map((a, i) => hoja(a, i)).join('') + g(`translate(${n(2 * tx)} 0) scale(-1 1)`, [-150, -196, -110].map((a, i) => hoja(a + 4, i + 1)).join('')) + ci(tx - 14, ty + 16, 15, '#ff8a3c', 6) + ci(tx + 16, ty + 18, 15, '#ff8a3c', 6);
}
/** árbol chueco del cerrado */
const chueco = (k: number, b: number, i: number) => g(`scale(${k})`, [30, 17].map((w, j) => raya('M0 6Q-26 -70 14 -120Q44 -160 10 -214M14 -120Q70 -140 96 -196M2 -84Q-50 -110 -70 -160', w, j ? '#6d3f6e' : INK)).join('') + g(`rotate(${n(1.6 * Math.sin(b * Math.PI * 0.24 + i))})`, [[-84, -186, 44], [104, -222, 50], [6, -262, 62], [54, -286, 40], [-36, -246, 42]].map(([x, y, r]) => ci(x, y, r, INK)).join('') + [[-84, -186, 37], [104, -222, 43], [6, -262, 55], [54, -286, 33], [-36, -246, 35]].map(([x, y, r], j) => ci(x, y, r, j % 2 ? '#2b7a8f' : '#1f5f86')).join('')));
const casita = (col: string, techo: string, w: number, h: number) => rect(-w / 2, -h, w, h, col, 8) + f(`M${-w / 2 - 26} ${-h}L${-w * 0.3} ${-h - 84}H${w * 0.3}L${w / 2 + 26} ${-h}Z`, techo, 8) + rect(-w * 0.34, -h * 0.7, w * 0.24, h * 0.34, '#ffd86b', 7) + raya(`M${n(-w * 0.22)} ${n(-h * 0.7)}V${n(-h * 0.36)}`, 5) + rect(w * 0.08, -h * 0.68, w * 0.26, h * 0.68, techo, 7) + ci(w * 0.29, -h * 0.32, 5, C.amar);
const poste = () => raya('M0 0V-560M-70 -520H70M-56 -470H56', 20) + raya('M0 0V-560M-70 -520H70M-56 -470H56', 8, '#7d4b86');
/** cono de bocina que late */
const cono = (x: number, y: number, r: number, b: number, col: string) => ci(x, y, r, '#241c56', 7) + ci(x, y, r * (0.74 + 0.1 * caida(b)), col, 5) + ci(x, y, r * (0.34 + 0.06 * caida(b)), INK);
export const caja = (b: number, col = C.azul, cen = C.lima, w = 250, h = 210) => rect(-w / 2, -h, w, h, col, 9, 'rx="16"') + rect(-w / 2 + 10, -h + 10, w - 20, 16, '#ffffff', 0, 'opacity=".25" rx="8"') + cono(-w * 0.23, -h * 0.46, h * 0.29, b, cen) + cono(w * 0.23, -h * 0.46, h * 0.29, b, cen) + [-1, 1].map((k) => ci(k * (w / 2 - 17), -18, 6, INK)).join('');
const torre = (b: number) => g('', caja(b, C.azul, C.lima, 280, 230)) + g('translate(0 -230)', caja(b, '#6a35e8', C.rosa, 280, 230)) + g('translate(0 -460)', caja(b, C.nar, C.amar, 280, 190)) + f('M-120 -650L0 -760L120 -650Z', C.turq, 9) + ci(0, -694, 20, C.lima, 6);
/** palmera inflable, para cargarla acostada entre dos */
const inflable = (b: number) => g(`rotate(${n(2 * Math.sin(b * Math.PI))})`, [66, 50].map((w, i) => raya('M-250 0H150', w, i ? '#ffb35c' : INK)).join('') + raya('M-200 -24V24M-130 -24V24M-60 -24V24M10 -24V24M80 -24V24', 6, '#c9743a') + [-70, -35, 0, 35, 70].map((a, i) => g(`translate(150 0) rotate(${a})`, f('M0 -12Q80 -60 170 -10Q90 36 0 14Z', i % 2 ? C.rosa : '#ff7fc0', 8))).join('') + ci(150, 0, 26, C.amar, 7) + rect(-282, -14, 34, 28, C.lima, 6, 'rx="8"') + raya('M-210 -14H100', 7, '#fff', 'opacity=".55"'));
const maleta = (b: number) => rect(-150, -86, 300, 86, '#2b2560', 9, 'rx="12"') + ci(-68, -43, 32, '#0f0c26', 6) + ci(68, -43, 32, '#0f0c26', 6) + g(`translate(-68 -43) rotate(${n(b * 40)})`, ci(0, 0, 13, C.nar) + raya('M0 0L24 0', 6, C.lima)) + g(`translate(68 -43) rotate(${n(b * 40)})`, ci(0, 0, 13, C.turq) + raya('M0 0L24 0', 6, C.lima)) + rect(-14, -66, 28, 46, C.crema, 5, 'rx="5"');
function fogata(t: number) {
  const lla = (k: number, w: number, h: number, c: string) => { const q = Math.sin(t * 9 + k) * 12; return f(`M${-w} 0Q${-w * 1.1} ${-h * 0.5} ${n(-w * 0.3 + q)} ${-h * 0.62}Q${n(-w * 0.1 + q)} ${-h * 0.8} ${n(q * 1.5)} ${-h}Q${n(w * 0.7 + q)} ${-h * 0.62} ${w} ${-h * 0.3}Q${w * 1.2} -10 ${w * 0.8} 0Z`, c, k ? 0 : 8); };
  return raya('M-96 6L88 -22M-88 -22L96 6', 40) + raya('M-96 6L88 -22M-88 -22L96 6', 24, '#8a4a52') + g('translate(0 -14)', lla(0, 78, 190, '#ff5a3c') + lla(1.3, 54, 132, '#ff9a3d') + lla(2.6, 30, 78, '#ffe27a'));
}
/** hoja oficial con su sello */
export const permiso = (w: number, h: number, sello: number, titulo = 'PERMISO') => rect(-w / 2 + 12, -h / 2 + 14, w, h, INK, 0, 'opacity=".35" rx="6"') + rect(-w / 2, -h / 2, w, h, '#fff6df', 8, 'rx="6"') + texto(0, -h * 0.26, titulo, n(w * 0.115), INK, n(w * 0.66)) + raya([-0.1, 0.04, 0.18, 0.32].map((k, i) => `M${n(-w * 0.38)} ${n(h * k)}H${n(w * (i === 3 ? 0.06 : 0.38))}`).join(''), 6, '#b9a98c')
  + (sello > 0 ? g(`translate(${n(w * 0.06)} ${n(h * 0.1)}) rotate(-13) scale(${n(mez(2.6, 1, cl(sello)) * 1000) / 1000})`, `<g opacity="${n(cl(sello * 2) * 100) / 100}">${rect(-w * 0.27, -h * 0.26, w * 0.54, h * 0.52, '#ff3d5e', 0, 'rx="14"')}${rect(-w * 0.27 + 9, -h * 0.26 + 9, w * 0.54 - 18, h * 0.52 - 18, 'none', 0, 'rx="9" stroke="#fff6df" stroke-width="5"')}${texto(0, Math.min(h * 0.145, w * 0.083), 'NO', n(Math.min(h * 0.42, w * 0.24)), '#fff6df')}</g>`) : '');
/** datos en pantalla */
export function placasDe(p: ParalelloProps, t: number) {
  return (p.placas ?? []).filter((c) => t >= c.t && t < c.hasta).map((c) => {
    const e = resorte((t - c.t) / 0.28) * (1 - suave((t - c.hasta + 0.16) / 0.16, 'entra'));
    const tam = c.tam ?? 44;
    const an = c.txt.length * tam * 0.77 + 56;
    const [fon, let_] = c.tono === 'rojo' ? ['#ff3d5e', '#fff'] : [INK, C.lima];
    return g(`translate(${c.x ?? 500} ${c.y ?? 1390}) scale(${n(e * 1000) / 1000}) rotate(-2)`, rect(-an / 2, -tam * 0.88, an, tam * 1.76, fon, 0, `rx="14" stroke="${c.tono === 'rojo' ? INK : C.lima}" stroke-width="7"`) + texto(0, tam * 0.36, c.txt, tam, let_, n(an - 56)));
  }).join('');
}
/** una mesa por época: telar y troncos (la montaña, 2000), concha (la playa, 2003), cajas y tabla de surf (2004) y pantalla de luces (hoy). Los platos quedan a la misma altura en todas */
type Mesa = 'telar' | 'concha' | 'surf' | 'luces';
function mesa(b: number, t: number, tipo: Mesa = 'telar') {
  const plato = (x: number, c: string) => el(x, -240, 100, 25, '#0f0c26', 7) + el(x, -245, 82, 19, '#3a3478', 5) + g(`translate(${x} -246) scale(1 .23)`, raya(`M0 0L${n(Math.cos(t * 4) * 70)} ${n(Math.sin(t * 4) * 70)}`, 12, C.lima) + ci(0, 0, 28, c));
  const late = caida(b);
  const fila = (y: number, q: number, d: (x: number, i: number) => string) => Array.from({length: q}, (_, i) => d(-280 + (560 * (i + 0.5)) / q, i)).join('') + (y ? '' : '');
  const cuerpo: Record<Mesa, () => string> = {
    telar: () => [-262, 262].map((x) => rect(x - 46, -226, 92, 226, '#9a5638', 9) + raya(`M${x - 18} -190v150M${x + 14} -170v110`, 6, '#6e3a30') + el(x, -2, 52, 12, '#6e3a30', 7)).join('')
      + f(`M-290 -230H290V-52${Array.from({length: 10}, (_, i) => `L${n(290 - i * 58 - 29)} ${-14 - (i % 2) * 6}L${n(290 - (i + 1) * 58)} -52`).join('')}Z`, '#ff5a7d', 9)
      + rect(-286, -196, 572, 50, '#ffc52e') + fila(1, 10, (x, i) => f(`M${n(x - 28)} -146L${n(x)} -196L${n(x + 28)} -146Z`, i % 2 ? '#ff7a3c' : '#6a35e8'))
      + rect(-286, -146, 572, 62, '#1fb7a6') + fila(1, 7, (x, i) => { const k = 24 + 8 * caida(b + (i % 2) * 0.5); return f(`M${n(x)} ${n(-115 - k)}L${n(x + k * 1.3)} -115L${n(x)} ${n(-115 + k)}L${n(x - k * 1.3)} -115Z`, i % 2 ? '#fff1d6' : C.lima, 6) + ci(x, -115, 6, INK); })
      + raya('M-286 -196H286M-286 -146H286M-286 -84H286', 6) + fila(1, 10, (x) => raya(`M${n(x)} -14v22M${n(x - 8)} -18v20M${n(x + 8)} -18v20`, 5, '#ffc52e')),
    concha: () => f('M-300 -226H300L322 0H-322Z', '#0b3f78', 9) + (() => { const q = 9; const pt = (i: number, k = 1): P2 => { const a = Math.PI * (1 - i / q); return [Math.cos(a) * 304 * k, 6 - Math.sin(a) * 214 * k]; };
      return Array.from({length: q}, (_, i) => { const [a, z, m] = [pt(i), pt(i + 1), pt(i + 0.5, 1.09)]; const luz = caida(b - Math.abs(i - 4) * 0.12); return f(`M0 6L${a.map(n).join(' ')}Q${m.map(n).join(' ')} ${z.map(n).join(' ')}Z`, i % 2 ? '#ff8fc4' : '#ffb7d8', 8) + raya(`M${pt(i + 0.5, 0.36).map(n).join(' ')}L${pt(i + 0.5, 0.9).map(n).join(' ')}`, n(9 + 7 * luz), i % 2 ? C.lima : '#fff1d6'); }).join(''); })()
      + f('M-74 6A74 66 0 0 1 74 6Z', '#e0528f', 8) + ci(0, -22, 30 + 5 * late, '#fff6ff', 7) + ci(-9, -32, 8, '#ffd9ec'),
    surf: () => [-206, 0, 206].map((x, i) => rect(x - 100, -226, 200, 226, ['#c9793f', '#b5663a', '#c9793f'][i], 9) + raya(`M${x - 96} -152H${x + 96}M${x - 96} -76H${x + 96}`, 7) + raya([-82, 82].map((q) => [-190, -114, -38].map((y) => `M${x + q} ${y}h.1`).join('')).join(''), 11, '#6e3a30')).join('')
      + g(`translate(0 -112) rotate(${n(1.2 * lado(b * 0.5))})`, f('M-352 0Q-270 -64 40 -60Q262 -54 356 6Q262 58 40 58Q-270 60 -352 0Z', '#1fc3b0', 10) + f('M-60 -61L10 -61L-40 58L-110 58Z', C.amar) + f('M36 -60L70 -59L20 58L-14 58Z', C.crema) + raya('M-344 0H346', 5, '#0b7d72') + f('M-248 -12l22 -30l22 30l-22 30Z', C.rosa, 6) + f('M208 -10l18 -26l18 26l-18 26Z', C.rosa, 6)),
    luces: () => f('M-300 -226H300L322 0H-322Z', '#0d0826', 9) + Array.from({length: 13}, (_, i) => { const x = -282 + i * 47; const alto = Math.round(1 + 4.2 * (0.5 + 0.3 * Math.sin(i * 1.7 + b * 0.7) + 0.2 * Math.sin(i * 0.8 - b * 1.1)) * (0.6 + 0.4 * caida(b))); return Array.from({length: 5}, (_, j) => rect(x - 17, -46 - j * 37, 34, 26, j < alto ? ['#19c9b4', '#19c9b4', C.lima, C.amar, C.rosa][j] : '#251a5e', 0, 'rx="5"')).join(''); }).join('') + f('M-300 -226H300L322 0H-322Z', 'none', 9) + raya('M-306 -8H306', 8, C.turq),
  };
  const [tapa, canto] = {telar: ['#d98a4f', '#b5663a'], concha: ['#ff6fae', '#c93a86'], surf: ['#e0a05e', '#c9793f'], luces: ['#2b2470', '#19c9b4']}[tipo];
  return cuerpo[tipo]() + f('M-330 -252H330L346 -212H-346Z', tapa, 9) + raya('M-334 -222H334', 7, canto) + plato(-190, C.nar) + plato(190, C.turq) + rect(-64, -266, 128, 42, '#0f0c26', 7, 'rx="7"') + [-42, -14, 14, 42].map((x, i) => ci(x, -246, 8, [C.lima, C.rosa, C.amar, C.turq][i], 3)).join('');
}
/** caja que se carga, vista desde el ángulo de quien la carga: frente (o tapa de atrás) y un costado */
function cajaGira(gira: number, w: number, h: number, D: number, [col, costado, atras]: string[], frente: string) {
  const [s, c] = [Math.sin((gira * Math.PI) / 180), Math.cos((gira * Math.PI) / 180)];
  const [aw, ad] = [Math.max(0, w * Math.abs(c)), Math.max(0, D * Math.abs(s))];
  const xf = (Math.sign(c) || 1) * (D / 2) * s;
  const xs = -(Math.sign(s) || 1) * (w / 2) * c;
  return (ad > 3 ? rect(xs - ad / 2, -h, ad, h, costado, 9, 'rx="12"') + (ad > 60 ? rect(xs - ad * 0.22, -h * 0.68, ad * 0.44, h * 0.16, '#b9b4e6', 6, 'rx="8"') : '') : '')
    + (aw > 3 ? rect(xf - aw / 2, -h, aw, h, c > 0 ? col : atras, 9, 'rx="14"') + g(`translate(${n(xf)} 0) scale(${n(Math.abs(c) * 1000) / 1000} 1)`, c > 0 ? frente : raya(`M${-w * 0.3} ${n(-h * 0.72)}H${w * 0.3}M${-w * 0.3} ${n(-h * 0.5)}H${w * 0.3}M${-w * 0.3} ${n(-h * 0.28)}H${w * 0.3}`, 8, costado)) : '');
}
/** los siete escenarios: cada uno con su forma (inventados, no copian los reales) */
function escenario(i: number, b: number) {
  const late = caida(b + i * 0.25);
  const base = rect(-150, -58, 300, 58, '#2a1a78', 8) + raya('M-140 -30H140', 7, [C.lima, C.rosa, C.amar][i % 3], 'stroke-dasharray="2 22"');
  const lados = [-1, 1].map((k) => g(`translate(${k * 178} 0) scale(.5)`, caja(b, i % 2 ? '#6a35e8' : C.azul, i % 2 ? C.rosa : C.lima, 170, 260))).join('');
  const dj = ci(0, -104, 20, '#241c56', 6) + rect(-26, -88, 52, 34, '#241c56', 6);
  const forma = [
    () => g('translate(0 -190)', Array.from({length: 10}, (_, j) => g(`rotate(${j * 36 + b * 3.333})`, el(0, -104, 34, 62 + 8 * late, j % 2 ? C.rosa : C.nar, 7))).join('') + ci(0, 0, 74, '#3a1c8c', 7) + ci(0, 0, 40 + 10 * late, C.lima, 6)) + rect(-60, -130, 120, 80, '#1a1250', 7),
    () => f('M-160 -58L0 -350L160 -58Z', '#ffc52e', 9) + f('M-108 -58L0 -256L108 -58Z', '#ff7a3c', 7) + ci(0, -236, 36, '#fff', 7) + ci(0, -236, 17 + 4 * late, C.turq, 5) + f('M-58 -58L0 -166L58 -58Z', '#1a1250', 6),
    () => f('M-160 -58A160 200 0 0 1 160 -58Z', '#12a594', 9) + raya('M-108 -58Q-90 -210 0 -258Q90 -210 108 -58M-150 -130H150M-112 -196H112', 9, '#ffd23e') + f('M-66 -58A66 90 0 0 1 66 -58Z', '#1a1250', 7),
    () => f('M-48 -58Q-34 -150 -44 -200H44Q34 -150 48 -58Z', '#fff1d6', 8) + f('M-176 -192Q-160 -356 0 -360Q160 -356 176 -192Q0 -150 -176 -192Z', '#ff3d7a', 9) + [[-96, -262, 26], [0, -306, 30], [92, -254, 24], [36, -222, 15], [-40, -216, 17]].map(([x, y, r]) => ci(x, y, r * (0.9 + 0.12 * late), '#fff1d6')).join(''),
    () => raya('M-150 -58V-250M0 -58V-360M150 -58V-250', 16) + raya('M-150 -58V-250M0 -58V-360M150 -58V-250', 6, '#ffb35c') + f('M-190 -170Q-110 -216 -150 -262Q-60 -250 0 -368Q14 -230 -20 -190Q-110 -196 -190 -170Z', C.lima, 8) + f('M190 -170Q110 -216 150 -262Q60 -250 0 -368Q-14 -230 20 -190Q110 -196 190 -170Z', C.turq, 8),
    () => rect(-92, -330, 184, 272, '#6a35e8', 9, 'rx="30"') + f('M-92 -300L-150 -350L-80 -346ZM92 -300L150 -350L80 -346Z', C.nar, 8) + [-1, 1].map((k) => ci(k * 42, -258, 36, C.lima, 7) + ci(k * 42, -258, 13 + 7 * late, INK)).join('') + f('M-18 -226L0 -190L18 -226Z', C.amar, 6) + f('M-60 -58V-120Q0 -170 60 -120V-58Z', '#1a1250', 7),
    () => [150, 118, 86, 54].map((r, j) => f(`M${-r} -58V${-150 - r * 0.2}A${r} ${r} 0 0 1 ${r} ${-150 - r * 0.2}V-58Z`, [C.azul, C.rosa, C.amar, '#1a1250'][(j + (j < 3 ? Math.floor(b / 2) : 0)) % 3 + (j === 3 ? 0 : 0)] && (j === 3 ? '#1a1250' : [C.azul, C.rosa, C.amar][j]), 7)).join(''),
  ][i]();
  return lados + forma + base + dj;
}

/* ------------------------------------------------ gente a lo lejos: cabezas y brazos sueltos, muchos y baratos */
const ROPA = [C.rosa, C.turq, C.amar, '#8f6bff', C.nar, C.lima, '#4f8bff'];
const PIELES = ['#c98a5b', '#8a5636', '#f2bb8a', '#6f4229', '#e2a273'];
function gente(x0: number, x1: number, y: number, k: number, b: number, sem: number, llena: number) {
  if (llena < 0.01) return '';
  const q = Math.round((x1 - x0) / (62 * k));
  let s = '';
  for (let i = 0; i < q; i++) {
    const a = azar(i * 3 + sem);
    const e = resorte(llena * 1.6 - a * 0.6);
    if (e <= 0.02) continue;
    const x = x0 + (i + 0.3 + a * 0.4) * 62 * k;
    const sal = 16 * k * (1 - caida(b * 0.5 + (i % 2) * 0.5));
    const yy = y + (azar(i + sem) - 0.5) * 26 * k + 150 * k * (1 - e) - sal;
    const sube = (i + sem) % 3 !== 0;
    const c = ROPA[(i * 3 + sem) % 7];
    const p = PIELES[(i + sem) % 5];
    s += (sube ? raya(`M${n(x + 16 * k)} ${n(yy - 58 * k)}L${n(x + 34 * k)} ${n(yy - 122 * k - 10 * k * lado(b * 0.5 + a))}`, n(17 * k)) + raya(`M${n(x + 16 * k)} ${n(yy - 58 * k)}L${n(x + 34 * k)} ${n(yy - 122 * k - 10 * k * lado(b * 0.5 + a))}`, n(9 * k), p) : '')
      + f(`M${n(x - 27 * k)} ${n(yy + 40 * k)}V${n(yy - 46 * k)}Q${n(x)} ${n(yy - 74 * k)} ${n(x + 27 * k)} ${n(yy - 46 * k)}V${n(yy + 40 * k)}Z`, c, n(5 * k)) + ci(x, yy - 82 * k, 21 * k, p, n(5 * k)) + f(`M${n(x - 21 * k)} ${n(yy - 84 * k)}A${n(21 * k)} ${n(23 * k)} 0 0 1 ${n(x + 21 * k)} ${n(yy - 84 * k)}Z`, i % 2 ? '#2b1f6b' : '#5a2c4a');
  }
  return s;
}
const luces = (x0: number, x1: number, y: number, cae: number, b: number, on: number) => { const q = 13; return raya(`M${x0} ${y}Q${(x0 + x1) / 2} ${y + cae * 2} ${x1} ${y}`, 6) + Array.from({length: q}, (_, i) => { const u = (i + 0.5) / q; const [x, yy] = [x0 + (x1 - x0) * u, y + cae * 4 * u * (1 - u)]; const e = cl(on * q - i); const pr = 0.75 + 0.25 * caida(b * 0.5 + (i % 2) * 0.5); return (e > 0 ? ci(x, yy + 16, 34 * e * pr, ROPA[i % 7]).replace('/>', ' opacity=".28"/>') : '') + ci(x, yy + 16, 14, e > 0 ? ROPA[i % 7] : '#3a2f78', 5); }).join(''); };

const mezcla = (a: string, z: string, k: number) => `#${[1, 3, 5].map((i) => Math.round(mez(parseInt(a.slice(i, i + 2), 16), parseInt(z.slice(i, i + 2), 16), k)).toString(16).padStart(2, '0')).join('')}`;

/* ------------------------------------------------ la película */
/** cambios de lugar sin corte seco: el lugar nuevo entra como hoja de papel rasgado. El corte queda solo para el apagón */
export function drawParalello(p: ParalelloProps, t: number, uid: string): string {
  const {m} = p;
  const D = 0.3;
  const cambio = ([[m.montana, 'x'], [m.salta, 'x'], [m.siete - 0.1, 'sube'], [m.ahi - 0.3, 'baja']] as Array<[number, string]>).find(([a]) => t >= a && t < a + D);
  if (!cambio) return pinta(p, t, uid);
  const [t0, modo] = cambio;
  const e = suave((t - t0) / D);
  const alto = modo !== 'x';
  const q = modo === 'x' ? mez(1160, -90, e) : modo === 'sube' ? mez(2000, -90, e) : mez(-90, 2010, e);
  const borde = Array.from({length: 28}, (_, j) => { const w = q + 30 * Math.sin(j * 0.9) + 13 * Math.sin(j * 2.3); return alto ? `${j * 46 - 80} ${n(w)}` : `${n(w)} ${j * 76 - 60}`; }).join('L');
  const area = modo === 'x' ? `M${borde}H1300V-60Z` : modo === 'sube' ? `M${borde}V2100H-80Z` : `M${borde}V-100H-80Z`;
  return pinta(p, t0 - 0.002, `${uid}z`) + `<clipPath id="${uid}ba"><path d="${area}"/></clipPath><g clip-path="url(#${uid}ba)">${pinta(p, t, uid)}</g>` + [[INK, 34], [C.crema, 16]].map(([c, w], i) => `<linearGradient id="${uid}ob${i}" gradientUnits="userSpaceOnUse" x1="0" y1="470" x2="0" y2="640"><stop offset="0" stop-color="${c}" stop-opacity=".22"/><stop offset="1" stop-color="${c}"/></linearGradient>` + raya(`M${borde}`, w as number, `url(#${uid}ob${i})`)).join('');
}

function pinta(p: ParalelloProps, t: number, uid: string): string {
  const {m, fin} = p;
  const T = 60 / p.bpm;
  const b0 = t / T;
  const c0 = sigue(p.tomas, {x: 0, y: -260, zoom: 1, roll: 0}, t, 0.8, (w, k) => suave(w, k.curva)) as unknown as Required<CamCabina>;
  // la cámara nunca se queda quieta: un vaivén lento, para que los planos se separen (vueltas completas en 100 tiempos)
  const cam = {...c0, x: c0.x + 20 * Math.sin((b0 * Math.PI) / 12.5), y: c0.y + 7 * Math.sin((b0 * Math.PI) / 10), roll: (c0.roll ?? 0) + 0.35 * Math.sin((b0 * Math.PI) / 12.5 + 1)};
  const u = `${uid}w`;
  const vuelta = t > m.cierre; // la montaña del final ya está como en el segundo 0

  /** el sello y el apagón congelan a todos; dos tiempos exactos, para volver a caer con el bombo */
  /** luz de cada lugar: siempre entra por la izquierda. bruma y polvo, filo de los personajes, hacia dónde cae la sombra y cuánta luz de escenario hay */
  const noc = {bruma: '#6f5cf0', kb: 0.32, mota: '#ffe9a8', filo: '#c9bcff', dx: 95, len: 105, foco: 0.75};
  const fie = {bruma: '#17b3bd', kb: 0.32, mota: '#8ff5e2', filo: '#4ff0c8', dx: 60, len: 120, foco: 1};
  const LUCES: Array<{t: number; seco?: boolean} & typeof noc> = [{t: -1, ...noc}, {t: m.llevaron + 0.5, bruma: '#ffc9a0', kb: 0.18, mota: '#fff0b8', filo: '#fff0b8', dx: 150, len: 80, foco: 0}, {t: m.montana, seco: true, ...noc, foco: 0.45}, {t: m.apaga, ...noc, kb: 0.3, filo: '#ffb35c', foco: 0},
    {t: m.salta, seco: true, bruma: '#ff9a5a', kb: 0.5, mota: '#ffd98a', filo: '#ffd08a', dx: 150, len: 80, foco: 0}, {t: m.mudanza + 0.6, bruma: '#ffd9ae', kb: 0.16, mota: '#fff6d8', filo: '#fff0b8', dx: 150, len: 85, foco: 0}, {t: m.golpe, ...fie}, {t: m.ahi - 0.35, seco: true, bruma: '#ff9a86', kb: 0.45, mota: '#ffe0a0', filo: '#ffc06b', dx: 130, len: 90, foco: 0},
    {t: m.hoy + 0.1, ...fie}, {t: m.edicion - 0.1, bruma: '#c6eef8', kb: 0.16, mota: '#ffffff', filo: '#fff3c4', dx: 115, len: 80, foco: 0}, {t: m.playa + 0.5, ...noc}];
  const il = LUCES.reduce((q, w, i) => (t >= w.t ? i : q), 0);
  const luz = (() => { const [a, z] = [LUCES[Math.max(0, il - 1)], LUCES[il]]; const k = il === 0 || z.seco ? 1 : cl((t - z.t) / 0.4); return {bruma: mezcla(a.bruma, z.bruma, k), mota: mezcla(a.mota, z.mota, k), filo: mezcla(a.filo, z.filo, k), kb: mez(a.kb, z.kb, k), dx: mez(a.dx, z.dx, k), len: mez(a.len, z.len, k), foco: mez(a.foco, z.foco, k)}; })();
  const lumbre = t > m.fogata && t < m.salta;
  const quieto = (a: number, z: number) => (t < a ? 0 : (Math.min(t, z) - a) / T);
  const b = b0 - quieto(m.permiso + 0.12, m.permiso + 0.12 + 2 * T);
  const d2 = b * 0.5; // los personajes completan un vaivén cada dos tiempos
  const congela = t > m.permiso + 0.12 && t < m.permiso + 0.12 + 2 * T;

  /** plano a `k` de la cámara, anclado a un lugar del mundo */
  const plano = (k: number, x: number, s: string, ancho = 900) => {
    const z = Math.pow(cam.zoom, k);
    const X = (x + (cam.x - x > L / 2 ? L : x - cam.x > L / 2 ? -L : 0) - cam.x) * k;
    if (Math.abs(X) > ancho + 560 / z) return '';
    return g(`translate(540 1200) rotate(${n(cam.roll * k)}) scale(${n(z * 1000) / 1000}) translate(${n(X)} ${n(-cam.y * (0.35 + 0.65 * Math.min(k, 1)))})`, s);
  };
  const en = (x: number, y: number, s: string, k = 1, rot = 0) => g(`translate(${n(x)} ${n(y)})${rot ? ` rotate(${n(rot)})` : ''}${k !== 1 ? ` scale(${n(k * 1000) / 1000})` : ''}`, s);
  const sombra = (x: number, an: number, k = 0.3) => `<ellipse cx="${n(x)}" cy="4" rx="${n(an)}" ry="${n(an * 0.13)}" fill="${INK}" opacity="${k}"/>` + (() => { // la sombra cae del lado contrario a la luz; con la fogata, se abre desde el fuego
    const [dx, len] = lumbre ? [Math.sign(((x + L * 1.5) % L) - L / 2 - 900) * 190, 62] : [luz.dx, luz.len];
    return `<path d="M${n(x - an * 0.55)} 2H${n(x + an * 0.55)}L${n(x + dx + an * 0.66)} ${n(len * 0.66)}Q${n(x + dx + an * 0.55)} ${n(len)} ${n(x + dx)} ${n(len)}Q${n(x + dx - an * 0.55)} ${n(len)} ${n(x + dx - an * 0.66)} ${n(len * 0.66)}Z" fill="${INK}" opacity=".2"/>`;
  })();

  /* ---- la fila: todos se recorren lo mismo; el lugar de cada quien es su distancia a la mesa */
  const camina1 = t >= m.llevaron - 0.1 && t < m.montana;
  const enMar = t >= m.salta;
  const recorre = t < m.montana ? va(t, {x: 0}, [{t: m.llevaron - 0.1, x: 1500, dur: m.montana + 0.15 - m.llevaron, e: 'entra'}]).x
    : t < m.salta ? 0 : t < m.mudanza ? mez(2200, 3700, suave((t - m.salta) / (m.mudanza - m.salta), 'entra2')) : mez(3700, LUGAR.mar, suave((t - m.mudanza) / (m.bahia - m.mudanza), 'sale2'));
  const anda = camina1 || (t >= m.salta && t < m.bahia);
  const bw = anda ? b0 : d2; // caminando, un paso por tiempo
  const asombro = congela || (t > m.presiones && t < m.apaga) || (t > m.resultado + 0.3 && t < m.golpe + 0.3);
  const animo: Animo = {tipo: asombro ? 'sorpresa' : t > m.apaga && t < m.salta ? 'duda' : 'feliz', mira: asombro ? [0.1, -0.9] : t > m.apaga && t < m.salta ? [0.9, 0.1] : anda ? [0.9, 0] : [0, 0]};
  const dela = (i: number, mas: Partial<Fiestero>) => ({...BANDA[i], ...mas});
  const cargando = anda || (t >= m.bahia - 0.1 && t < m.golpe - 0.4);
  /** hacia dónde está volteado cada quien (0 = frente, 90 = de lado, 180 = de espaldas): se van de lado, llegan mirando el mar y voltean con la pregunta */
  const viaje = (tarde: number, base = 0) => [{t: m.llevaron - 0.1 + tarde, a: 64, dur: 0.32}, {t: m.montana, a: base, dur: 0}, {t: m.llegan, a: base * 0.4, dur: 0.3}, {t: m.salta, a: 88, dur: 0}, {t: m.mudanza + 0.05 + tarde, a: 48, dur: 0.45}, {t: m.mar - 0.2 + tarde, a: 132, dur: 0.4}, {t: m.arena + 0.45, a: 180, dur: 0}, {t: m.resultado - 0.06 + tarde, a: 0, dur: 0.36}, {t: m.golpe + 0.5 + tarde, a: base, dur: 0.4}];
  const giraS = va(t, {a: 0}, viaje(0)).a;
  const giraP = va(t, {a: 0}, [...viaje(0.08), {t: m.edicion - 0.36, a: 72, dur: 0.28}, {t: m.edicion + 0.5, a: 36, dur: 0.35}, {t: m.agotados - 0.02, a: 0, dur: 0.16}, {t: m.cierre - 0.32, a: 72, dur: 0.28}, {t: m.cierre + 0.5, a: 0, dur: 0.3}, {t: m.playa + 0.42, a: 72, dur: 0.28}, {t: fin - 0.36, a: 0, dur: 0.28}]).a;
  const manos = (x: number, alto: number): {izq: P3; der: P3} => ({izq: [-x, 0, alto], der: [x, 0, alto]});
  const vuela = -2100 * suave((t - m.golpe + 0.78) / 0.36, 'entra'); // lo lanzan: lo que cae después es la torre
  const cargador = (i: number) => dela(i, cargando ? {brazos: ['carga', 'carga']} : {});
  /** bailando se mecen de un lado a otro (nadie se queda plano, de frente) */
  const libre = t < m.montana ? 1 - cl((t - m.llevaron + 0.5) / 0.35) : t < m.salta ? 1 : cl((t - m.golpe - 0.9) / 0.5);
  const mece = (i: number, de = 16) => de * Math.sin((b0 * Math.PI) / 10 + i * 1.9);
  /** en la playa Larguirucho mira a cámara y Plumón voltea cuando se nombra Bahía: siempre hay una cara */
  const giraDe = (i: number, base: number) => va(t, {a: base}, [...viaje(0.03 + (i % 4) * 0.05, base).map((v) => (i === 1 && v.t > m.mudanza + 0.4 && v.t < m.resultado - 0.1 ? {...v, a: 42} : v)), ...(i === 0 ? [{t: m.bahia - 0.12, a: 40, dur: 0.34}] : [])].sort((p1, p2) => p1.t - p2.t)).a + libre * mece(i);
  const pose = (mas: PoseElenco = {}): PoseElenco => ({anda: anda ? 66 : 0, baile: anda || congela ? 0 : 1, sorpresa: asombro, cerrado: asombro ? false : undefined, mira: animo.mira, ...mas});

  /** alguien de la fila en su lugar. `carril`: −1 = atrás (más chico), 0, 1 = cerca de la cámara */
  type Bulto = {w: number; h: number; col: string[]; cen: string};
  const CARRIL: Record<number, P2> = {[-1]: [-34, 0.88], 0: [0, 1], 1: [30, 1.07]};
  const alCarril = (x: number, carril: number, d: string) => en(x + recorre, CARRIL[carril][0], sombra(0, 120) + d, CARRIL[carril][1]);
  const fila = (x: number, i: number, q: Fiestero, carril = 0, base = 34, bu?: Bulto) => {
    const a = giraDe(i, base);
    const alza = t < m.montana ? resorte((t - m.llevaron + 0.1) / 0.26) : 1; // la levantan del piso, no aparece arriba
    const bulto = bu && cargando ? g(`translate(0 ${n(mez(-10, altoCarga(q), alza) + (enMar ? vuela : 0))}) rotate(${n(2.5 * lado(bw + i * 0.5))})`, cajaGira(a, bu.w, bu.h, bu.w * 0.72, bu.col, cono(-bu.w * 0.23, -bu.h * 0.46, bu.h * 0.29, b, bu.cen) + cono(bu.w * 0.23, -bu.h * 0.46, bu.h * 0.29, b, bu.cen))) : undefined;
    return alCarril(x, carril, fiesteroGira(`${u}f${i}${x < 0 ? 'n' : 'p'}${n(Math.abs(x))}`, bw + i * 0.5, a, q, pose({bulto, ...(cargando && q.brazos[0] === 'carga' ? {baile: 0} : {})})));
  };

  /* ---- Peludo */
  const peludoEn = (): string => {
    // en la montaña baila junto a la mesa; toma la bocina, encabeza la fila, hace cola en la taquilla y pregunta al final
    const base = 430;
    let [x, y, lad] = [base + recorre, 0, 0];
    let an: Animo = animo;
    let mano: P2 | null = null;
    let manoD: P2 | null = null;
    let bo = '';
    const caj = (k: number) => g(`translate(0 ${n(-528 + 22 * caida(bw) + (enMar ? vuela : 0))}) rotate(${n(3 * lado(bw))})`, caja(b, C.azul, C.lima)) + (k ? '' : '');
    const arriba: [P2, P2] = [[-138, -566 + 22 * caida(bw)], [138, -566 + 22 * caida(bw)]];
    if (t < m.montana) {
      // baja las manos a la bocina, la abraza y la sube pegada a las manos; el rebote queda para el final
      const [t1, t2] = [m.ellos + 0.12, m.ellos + 0.27];
      const baja = suave((t - t1) / 0.13);
      const e = suave((t - t2) / 0.36);
      const fin1 = t > t2 + 0.36 ? 14 * Math.sin(Math.PI * 2 * cl((t - t2 - 0.36) / 0.3)) * (1 - cl((t - t2 - 0.36) / 0.3)) : 0;
      if (t > m.ellos) an = {tipo: t < m.ellos + 0.35 ? 'duda' : 'feliz', mira: [1, 0]};
      const [bx, by] = [mez(270, 0, e) + 60 * Math.sin(Math.PI * e), mez(0, -528 + 22 * caida(bw), e) + fin1];
      const gr = -10 * Math.sin(Math.PI * e);
      if (t > t1) { mano = [mez(-120, bx - 138, baja), mez(-260, by - 42, baja)]; manoD = [mez(150, bx + mez(20, 138, e), baja), mez(-260, by - mez(214, 40, e), baja)]; lad = 7 * baja * (1 - e); }
      bo = t > t2 + 0.7 ? caj(0) : g(`translate(${n(t > t1 ? bx : mez(290, 270, baja))} ${n(by)}) rotate(${n(gr)})`, caja(b));
    } else if (t > m.fogata && t < m.salta) x = 520;
    else if ((cargando || t < m.golpe) && t >= m.salta) { [mano, manoD] = arriba; bo = cargando || vuela > -2000 ? caj(0) : ''; if (t > m.resultado) an = {tipo: 'sorpresa', mira: [0, -1]}; }
    if (enMar && t > m.golpe - 0.36 && t < m.ahi) { const q = suave((t - m.golpe + 0.36) / 0.32); x -= 170 * q; y = -90 * Math.sin(Math.PI * q); }
    if (t > m.edicion - 0.35) {
      const v = va(t, {x: LUGAR.mar + 520, y: 0, lad: 0}, [
        {t: m.edicion - 0.3, x: LUGAR.taquilla - 70, dur: 0.9, e: 'sale'}, {t: m.agotados + 0.1, lad: -5, dur: 0.2, e: 'r'}, {t: m.agotados + 0.8, lad: 0},
        {t: m.cierre - 0.25, x: LUGAR.lado - 190, dur: 0.95}, {t: m.playa + 0.5, x: L + base, dur: fin - 0.05 - m.playa - 0.5}]);
      [x, lad] = [v.x, v.lad];
      const corre = (t > m.edicion - 0.3 && t < m.edicion + 0.5) || (t > m.cierre - 0.25 && t < m.cierre + 0.65) || t > m.playa + 0.5;
      y = corre ? -34 * Math.abs(Math.sin(b0 * Math.PI)) : 0;
      if (t > m.edicion + 0.5 && t < m.agotados) manoD = [215 + 12 * lado(d2), -330];
      an = {tipo: 'feliz', mira: corre ? [1, 0] : [0.9, -0.2]};
      if (t > m.agotados + 0.05) an = {tipo: t < m.agotados + 0.85 ? 'sorpresa' : 'duda', mira: t < m.agotados + 0.85 ? [1, -0.3] : [0, 0.1]};
      if (t > m.cierre) an = {tipo: 'feliz', mira: [0, 0]};
      if (t > m.cierre + 0.1 && t < m.donde - 0.1) mano = [-150, -330]; // «¿Y tú»: señala a quien mira
      if (t > m.montana2 - 0.15) { an = {tipo: 'sorpresa', mira: [1, -0.3]}; manoD = [250, -380]; }
      if (t > m.playa - 0.2) { an = {tipo: 'feliz', mira: [-1, -0.1]}; manoD = null; mano = [-250, -380]; }
      if (t > m.playa + 0.6) { an = {tipo: 'feliz', mira: [1, 0]}; mano = null; }
    }
    if (Math.abs(giraP) > 5 && !congela) {
      const lleva = bo !== '' && t > m.ellos + 0.8;
      const corre = !lleva && Math.abs(giraP) > 50;
      const bulto = lleva ? g(`translate(0 ${n(-528 + (enMar ? vuela : 0))}) rotate(${n(3 * lado(bw))})`, cajaGira(giraP, 250, 210, 180, [C.azul, '#2b43c4', '#2438a8'], cono(-57, -97, 61, b, C.lima) + cono(57, -97, 61, b, C.lima))) : '';
      return sombra(x, 150) + en(x, lleva ? 0 : y, peludoGira(`${u}peg`, lleva ? bw : corre ? b0 : d2, giraP, {...(lleva ? manos(138, -566) : manoD ? {der: [205, 60, -330 + 12 * lado(d2)] as P3} : {}), bulto, anda: (lleva && anda) || corre ? 66 : 0, baile: anda || corre ? 0 : 1}), 1, lad);
    }
    return sombra(x, 150) + en(x, y, peludo(`${u}pel`, t > m.permiso && t < m.llevaron ? d2 + 2 : bw, an, mano, manoD) + bo, 1, lad);
  };

  /* ---- invitados */
  const actor = (quien: Quien, x: number, y: number, k: number, pose: Partial<PoseInv>, delante = true) => { const r = invitado(`${u}${quien}`, d2, quien, {...QUIETO, ...pose}); return en(x, y, r.cuerpo + (delante ? r.brazos : ''), k); };
  const enMesa = (h: P2, x = 0, k = 1.12): P2 => [(h[0] - x) / k, h[1] / k];
  const swarup = (): {atras: string; frente: string} => {
    const KS = 1.12;
    const v = va<{x: number} & PoseInv>(t, {...QUIETO, x: 0, izq: enMesa([-170, -262]), der: enMesa([150, -262]), tipoI: 'palma', tipoD: 'palma', sonrisa: 0.7, abre: 0.2, mira: [0, 0.6]}, [
      {t: 0.7, giro: 0.4, der: [150, -560], tipoD: 'palma'}, {t: 1.45, giro: -0.3, der: enMesa([150, -262])},
      {t: m.permiso + 0.1, dur: 0.15, giro: 0, mira: [0, -1], cejas: 1, sonrisa: -0.6, abre: 0.5, izq: [-170, -470], der: [170, -470]},
      {t: m.ellos + 0.2, sonrisa: 1, abre: 0.4, giro: 0.8, mira: [1, 0], cejas: 0.5, izq: [-96, -640], der: [96, -640]},
      {t: m.montana, dur: 0, giro: 0, cejas: 0, mira: [0, 0.6], izq: enMesa([-170, -262]), der: enMesa([150, -262]), abre: 0.1},
      {t: m.swarup - 0.1, mira: [0, 0], sonrisa: 1, abre: 0.5, cejas: 0.6, der: [175, -520], tipoD: 'paz'}, {t: m.amigos + 0.1, giro: 0.8, mira: [1, 0], der: [210, -330], tipoD: 'palma'},
      {t: m.arman, giro: -0.6, mira: [-0.8, -0.5], izq: [-190, -540], der: enMesa([150, -262])}, {t: m.arman + 1, giro: 0.2, mira: [0.3, 0.4], izq: enMesa([-170, -262])}, {t: m.setecientas, giro: 0, mira: [0, 0], izq: [-200, -560], der: [200, -560], abre: 0.9},
      {t: m.llegan, izq: enMesa([-170, -262]), der: enMesa([150, -262]), giro: -0.5, mira: [-0.6, -0.6], abre: 0, sonrisa: 0, cejas: 0.6},
      {t: m.presiones, dur: 0.16, giro: -0.7, mira: [-0.9, -0.6], cejas: 1, sonrisa: -0.6, izq: [-160, -430]}, {t: m.permisos, dur: 0.16, giro: 0.7, mira: [0.9, -0.6], der: [160, -430], abre: 0.4}, {t: m.negados, dur: 0.16, giro: 0, mira: [0, 0], abre: 0.9, izq: [-110, -560], der: [110, -560]},
      {t: m.fogata, dur: 0, x: 1180, giro: -0.6, mira: [-0.9, 0.1], abre: 0, sonrisa: -0.4, cejas: 0.2, izq: [-60, -400], der: [120, -250], tipoI: 'puño'}, {t: m.ultima + 0.35, dur: 0.25, izq: [-150, -600], tipoI: 'dedo', cejas: 1, sonrisa: 1, abre: 0.7},
      {t: m.salta, dur: 0, x: 0, giro: 0.7, mira: [0.9, 0], izq: [-96, -640], der: [96, -640], tipoI: 'palma', tipoD: 'palma', cejas: 0.3, abre: 0.3},
      {t: m.resultado + 0.25, giro: 0, mira: [0, -1], cejas: 1, abre: 0.3, sonrisa: 0.3}, {t: m.golpe, dur: 0.2, izq: [-210, -600], der: [210, -600], tipoI: 'palma', tipoD: 'palma', sonrisa: 1, abre: 1, mira: [0, 0]},
      {t: m.universo, izq: enMesa([-170, -262]), abre: 0.4}, {t: m.universo + 0.9, izq: [-200, -560], der: enMesa([150, -262])}, {t: m.siete, der: [200, -580], giro: 0.5}, {t: m.veinte, izq: enMesa([-170, -262]), giro: 0, mira: [0, 0.2]}, {t: m.esperadas, izq: [-200, -580]},
      {t: m.ahi - 0.35, dur: 0, x: -500, izq: [-140, -300], tipoI: 'puño', der: [190, -330], giro: 0.8, mira: [1, 0.5], abre: 0.2}, {t: m.nino, der: [150, -540], tipoD: 'puño', abre: 0.7}, {t: m.hijo, der: [70, -330], tipoD: 'palma', codoD: 90, cejas: 0.6}, {t: m.hoy + 0.25, izq: [-200, -580], der: [200, -580], tipoD: 'palma', codoD: 40, abre: 1, mira: [0.8, -0.3]}, {t: m.alok - 0.15, x: -760, dur: 0.4},
    ], 0.34);
    const carga = cargando;
    const X = v.x + recorre;
    const sal = anda ? 16 * Math.abs(Math.sin(b0 * Math.PI)) : 0;
    if (Math.abs(giraS) > 5 && carga) {
      const caj = g(`translate(0 ${n(-636 + (enMar ? vuela : 0))}) rotate(${n(2 * lado(b0))})`, cajaGira(giraS, 300, 86, 170, ['#2b2560', '#3f378a', '#241e54'], maleta(b)));
      return {atras: sombra(X, 120) + en(X, 0, swarupGira(`${u}sg`, anda ? b0 : d2, giraS, {...manos(96, -640), tipoI: 'palma', tipoD: 'palma', bulto: caj, anda: anda ? 66 : 0, baile: 0, abre: 0.5}), KS), frente: ''};
    }
    const r = invitado(`${u}sw`, anda ? b0 : d2, 'swarup', {...v, x: 0, y: 0, anda: anda ? 62 : 0, baile: congela || (t > m.fogata && t < m.salta) ? 0 : 1});
    return {atras: sombra(X, 120) + en(X, -sal, r.cuerpo, KS), frente: en(X, -sal, r.brazos + (carga ? g(`translate(0 ${n(-636 + (enMar ? vuela : 0))}) rotate(${n(2 * lado(b0))})`, maleta(b)) : t > m.ellos + 0.2 && t < m.montana ? g(`translate(0 ${n(mez(-225, -636, suave((t - m.ellos - 0.2) / 0.34)))})`, maleta(b)) : ''), KS)};
  };
  const mostrar = (x: number, holgura = 1500) => Math.abs(((((x - cam.x) % L) + L * 1.5) % L) - L / 2) < holgura;

  /* ---- montaña */
  const enMontana = mostrar(0, 2100);
  const sw = swarup();
  const luzMon = vuelta || t < m.montana ? 1 : t < m.apaga ? cl((t - m.arman) / 0.7) : 0;
  const lleno = vuelta || t < m.montana ? 1 : t < m.fogata ? cl((t - m.setecientas + 0.15) / 0.7) : t < m.salta ? 0.6 : 0;
  const inicio = vuelta; // al volver, los de la montaña no traen el paso de la fila
  const quietos = (x: number, i: number, k = 1) => sombra(x, 110 * k) + en(x, 0, fiesteroGira(`${u}q${i}`, d2 + i * 0.37, -36 + mece(i), BANDA[i], {baile: congela ? 0 : 1, sorpresa: !inicio && asombro, cerrado: !inicio && asombro ? false : undefined, mira: inicio ? [0, 0] : animo.mira}), k);
  const montana = !enMontana ? '' : ([
    raya('M-1150 0V-560M-420 0V-640M420 0V-640M1150 0V-560', 22) + raya('M-1150 0V-560M-420 0V-640M420 0V-640M1150 0V-560', 9, '#7d5bd0') + luces(-1150, -420, -560, 60, b, luzMon) + luces(-420, 420, -640, 60, b, luzMon) + luces(420, 1150, -640, 60, b, luzMon),
    en(900, 0, fogata(t)),
  ].join(''));
  const gancho = t < m.montana;
  const extrasMon = !enMontana ? '' : quietos(gancho ? 2030 : 1340, 2) + quietos(gancho ? 2400 : 1690, 5) + (inicio ? en(-740, CARRIL[-1][0], sombra(0, 120) + largoGira(`${u}lar`, d2 + 0.5, 38 + mece(1), {baile: 1}), CARRIL[-1][1]) + sombra(-430, 120) + en(-430, 0, plumonGira(`${u}plu`, d2, 30 + mece(0), {baile: 1})) + en(720, 0, caja(b)) : '');
  // solo en el cierre: Swarup y la gente otra vez en su lugar, igual que en el cuadro 0
  const swIni = invitado(`${u}si`, d2, 'swarup', {...QUIETO, izq: enMesa([-170, -262]), der: enMesa([150, -262]), tipoI: 'palma', tipoD: 'palma', sonrisa: 0.7, abre: 0.2, mira: [0, 0.6]});
  const hojaGancho = gancho && t > m.nadie - 0.05 ? (() => { const v = va(t, {x: 0, y: -1500, r: -10}, [{t: m.nadie - 0.05, y: -545, r: 3, dur: 0.36, e: 'r'}, {t: m.ellos + 0.42, x: -1100, y: -1150, r: -70, dur: 0.6, e: 'entra'}]); return en(v.x, v.y, permiso(620, 430, (t - m.permiso - 0.04) / 0.13), 1, v.r); })() : '';
  const papeles = t > m.llegan && t < m.fogata ? ([[m.presiones, -270, -640, -9, 330], [m.permisos, 262, -655, 8, 330], [m.negados, 10, -400, -3, 460]] as number[][]).map(([t1, x, y, r, an], i) => { const v = va(t, {y: -1700, r: r * 4}, [{t: t1 - 0.2, y, r, dur: 0.3, e: 'r'}]); return t < t1 - 0.2 ? '' : en(x + (i === 2 ? 230 * cl((y - v.y) / 700) : 0), v.y, permiso(an, an * 0.7, (t - t1 - 0.16) / 0.12, ['RUIDO', 'LUGAR', 'PERMISO'][i]), 1, v.r); }).join('') : '';
  const volando = t > m.llegan && t < m.fogata ? Array.from({length: 9}, (_, i) => { const t1 = m.llegan + 0.1 + i * 0.19; const q = (t - t1) / 1.9; const bx = -560 + azar(i + 4) * 1120; const lx = Math.sign(bx) * Math.max(260, Math.abs(bx)); /* caen a los lados: la cara de Swarup queda libre */ return q < 0 || q > 1 ? '' : en(lx + 60 * Math.sin(q * 9 + i), mez(-1250, 60, q), permiso(120, 86, 1), 1, 40 * Math.sin(q * 7 + i * 2)); }).join('') : '';

  /* ---- la gente de la fila (de atrás hacia adelante) */
  const visFila = !inicio && (t < m.ahi - 0.4);
  const extra = enMar; // en la segunda mudanza la fila ya creció
  const suelto = (x: number, carril: number, d: string) => alCarril(x, carril, d);
  const NARANJA = {w: 230, h: 190, col: [C.nar, '#c9571f', '#a8461a'], cen: C.amar};
  const MORADA = {w: 240, h: 200, col: ['#6a35e8', '#4a1fc0', '#3c19a0'], cen: C.rosa};
  const grupo = !visFila || (t > m.fogata && t < m.salta) ? '' : [
    // atrás: más chicos, un paso más lejos
    extra ? fila(-2300, 4, cargador(4), -1, 34, NARANJA) : '', fila(-1810, 3, dela(3, {}), -1), suelto(-740, -1, largoGira(`${u}lar`, bw + 0.5, giraDe(1, 38), pose())),
    fila(-1300, 7, cargador(7)), fila(-1010, 0, cargador(0)),
    cargando ? g(`translate(${n(-1160 + recorre)} ${n(-700 + 22 * caida(bw))})`, inflable(b0)) : '',
    // adelante: más grandes, cerca de la cámara
    extra ? fila(-2560, 6, dela(6, {}), 1) : '', extra ? suelto(-2040, 1, veteranoGira(`${u}vet`, bw, giraDe(2, 34), pose())) : '',
    fila(-1560, 5, cargador(5), 1, 34, MORADA), suelto(-430, 0, plumonGira(`${u}plu`, bw, giraDe(0, 30), pose())),
  ].join('');

  /* ---- pueblo y carretera */
  const letrero = (txt: string, sub: string, w0: number) => raya(`M${-w0 * 0.32} 0V-880M${w0 * 0.32} 0V-880`, 24) + raya(`M${-w0 * 0.32} 0V-880M${w0 * 0.32} 0V-880`, 11, '#b9b4e6') + g('translate(0 -530)', rect(-w0 / 2, -520, w0, 200, '#0c7d5c', 10, 'rx="16"') + rect(-w0 / 2 + 12, -508, w0 - 24, 176, 'none', 0, 'rx="9" stroke="#fff" stroke-width="6"') + texto(0, -430, txt, 50, '#fff', w0 - 76) + texto(0, -364, sub, 40, C.lima, Math.min(w0 - 120, sub.length * 32)));

  /* ---- playa */
  const caeA = va(t, {y: -2600}, [{t: m.golpe - 0.2, y: 0, dur: 0.2, e: 'entra'}]).y;
  const caeB = va(t, {y: -2600}, [{t: m.golpe + T - 0.2, y: 0, dur: 0.2, e: 'entra'}]).y;
  const caeM = va(t, {y: -2600}, [{t: m.golpe + 2 * T - 0.18, y: 0, dur: 0.18, e: 'entra'}]).y;
  const rebote = (t0: number) => { const q = (t - t0) / 0.3; return q < 0 || q > 1 ? 1 : 1 - 0.16 * Math.sin(Math.PI * q) * (1 - q); };
  const cae = (x: number, y: number, t0: number, s: string) => (y < -2500 ? '' : g(`translate(${x} ${n(y)}) scale(${n((2 - rebote(t0)) * 1000) / 1000} ${n(rebote(t0) * 1000) / 1000})`, s));
  const enPlaya = mostrar(LUGAR.mar, 3600);
  const detras: Array<[number, number, number, number]> = [[0, -460, -300, 0.72], [1, -155, -330, 0.72], [2, 155, -330, 0.72], [3, 460, -300, 0.72], [4, -560, -40, 0.98], [6, 560, -40, 0.98]];
  const escenarios = detras.map(([i, x, y, k], j) => { const e = pop(t, m.golpe + (3 + j) * T * 0.5, 0.34); return e < 0.02 ? '' : en(x, y, g(`scale(${n((0.6 + 0.4 * e) * 1000) / 1000} ${n(e * 1000) / 1000})`, escenario(i, b)), k); }).join('');
  /** vista general de la playa: los siete escenarios contados y la gente que la llena; Peludo pasa en hombros */
  const aOscuras = (d: string) => d.replace(/#[0-9a-f]{6}\b|#fff\b/gi, (c) => (c === INK ? c : mezcla(c.length === 4 ? '#ffffff' : c, '#140c40', 0.68)));
  const vista = (): string => {
    const z = mez(1.12, 1, suave((t - m.siete + 0.1) / 2.6)) + 0.02 * caida(b);
    const lugares: Array<[number, number, number, number]> = [[1, 300, 850, 0.66], [3, 730, 850, 0.66], [0, 185, 1130, 0.74], [5, 530, 1150, 0.78], [2, 870, 1130, 0.74], [4, 300, 1450, 0.86], [6, 745, 1450, 0.86]];
    const lleno2 = cl((t - m.veinte + 0.1) / 0.9);
    const paneo = mez(-95, 95, suave((t - m.siete) / (m.ahi - m.siete)));
    const corre2 = (k: number, d: string) => (d ? g(`translate(${n(-paneo * (k - 0.62))} 0)`, d) : '');
    const algo = (sem: number, x0: number, x1: number, y: number, k: number) => corre2(k * 1.4, gente(x0, x1, y, k, b, sem, 0.001 + (azar(sem) * 0.2 + 0.8) * Math.max(lleno2, 0.52 * cl((t - m.siete + 0.4) / 0.3))));
    const esc = lugares.map(([i, x, y, k], j) => { const e = pop(t, m.siete - 0.3 + j * T * 0.5, 0.32); const num = pop(t, m.siete - 0.12 + j * T * 0.5, 0.25); return corre2(k, en(x, y, g(`scale(${n((0.6 + 0.4 * e) * 1000) / 1000} ${n(e * 1000) / 1000})`, escenario(i, b)) + (num > 0.02 ? g(`translate(-150 -330) scale(${n(num * 1000) / 1000})`, ci(0, 0, 62, INK) + ci(0, 0, 53, C.lima) + texto(0, 26, String(j + 1), 72, INK)) : ''), k)); });
    const surf = (t - m.veinte + 0.35) / 2.3;
    const orilla = (y: number, c: string, o: number) => f(`M-400 2400V${y}Q100 ${y - 46} 540 ${y - 8}T1480 ${y - 20}V2400Z`, c, o);
    const acerca = mez(1, 1.05, suave((t - m.veinte) / 2));
    // aire entre filas: lo de atrás se va al turquesa y lo de adelante queda a contraluz
    const velada = (y: number, h: number, k: number) => `<linearGradient id="${u}vd${y}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0f6f96" stop-opacity="0"/><stop offset=".45" stop-color="#0f6f96" stop-opacity="${k}"/><stop offset="1" stop-color="#0f6f96" stop-opacity="${n(k * 60) / 100}"/></linearGradient><rect x="-400" y="${y}" width="1880" height="${h}" fill="url(#${u}vd${y})"/>`;
    const conos = `<g style="mix-blend-mode:screen;filter:blur(16px)" opacity=".7">${([[230, -260, C.rosa], [800, 1340, '#ffb84a']] as Array<[number, number, string]>).map(([x, ox, c], i) => { const X = x + 170 * Math.sin((b * Math.PI) / 10 + i * 2.6); return `<linearGradient id="${u}cv${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity=".25"/><stop offset="1" stop-color="${c}" stop-opacity=".5"/></linearGradient><path d="M${ox - 20} -700H${ox + 20}L${n(X + 190)} 1290Q${n(X)} 1350 ${n(X - 190)} 1290Z" fill="url(#${u}cv${i})"/>`; }).join('')}</g>`;
    return cieloMandala(b0, 1, 540, 560) + g('translate(0 -400)', haces(b0, 0.8)) + g(`translate(540 1500) scale(${n(acerca * 1000) / 1000}) translate(-540 -1500) translate(540 1130) scale(${n(z * 1000) / 1000}) translate(-540 -1130)`, g('translate(540 940)', mar(b0)) + orilla(738, '#a07c86', 8) + raya('M-400 726Q100 680 540 718T1480 706', 10, '#eafff6')
      + en(20, 800, palmera(330, 46, b0, 1), 0.8) + en(1050, 800, palmera(350, -50, b0, 2), 0.8) + algo(5, -120, 1200, 830, 0.5) + esc[0] + esc[1] + algo(11, -120, 1200, 905, 0.62) + algo(13, -120, 1200, 950, 0.66) + velada(700, 330, 0.36)
      + esc[2] + esc[3] + esc[4] + algo(17, -120, 1200, 1200, 0.74) + algo(19, -120, 1200, 1255, 0.8) + velada(960, 330, 0.18) + conos + esc[5] + esc[6] + algo(23, -160, 1240, 1520, 0.94) + algo(29, -160, 1240, 1590, 1.02)
      + (surf > 0 && surf < 1 ? en(mez(-260, 1340, surf), 1545 - 26 * caida(b), en(300, 0, peludo(`${u}pel`, d2, {tipo: 'feliz', mira: [0, -0.4]}), 0.72, -88)) : '')
      + algo(31, -160, 1240, 1690, 1.2) + algo(37, -160, 1240, 1790, 1.34) + aOscuras(algo(41, -160, 1240, 1920, 1.55) + algo(43, -200, 1280, 2090, 2.1)));
  };
  const ninos = t > m.ahi - 0.4 && t < m.edicion + 0.6 ? (() => {
    const sube = va(t, {y: -48}, [{t: m.casi, y: -215, dur: 0.35, e: 'r'}]).y;
    const v = va<PoseInv>(t, {...QUIETO, izq: [-138, -352], der: [138, -352], tipoI: 'palma', tipoD: 'palma', mira: [0, -0.2], cejas: 0.8}, [{t: m.dosmilcuatro, giro: -0.6, mira: [-0.8, 0]}, {t: m.casi, abre: 0.7, sonrisa: 1, giro: 0, mira: [0, 0.4], izq: [-110, -120], der: [150, -430]}, {t: m.nino + 0.1, der: [100, -110]}, {t: m.hijo - 0.1, izq: [-130, -430], giro: -0.7, mira: [-1, 0]}, {t: m.hoy - 0.2, giro: 0, mira: [0, 0], izq: [-110, -120], ojos: 0}], 0.3);
    const crece = t >= m.hoy + 0.12;
    const K = 0.74;
    const sobre = (h: P2, y: number): P2 => [h[0], Math.min(h[1], (-262 - y) / K)]; // las manos nunca cuelgan por delante de la mesa
    const a = invitado(`${u}ni`, d2, 'alokito', {...v, izq: sobre(v.izq, sube), der: sobre(v.der, sube)});
    const yb = va(t, {y: -48}, [{t: m.casi + 0.12, y: -215, dur: 0.35, e: 'r'}, {t: m.hoy - 0.28, y: 260, dur: 0.28, e: 'entra'}]).y;
    const h = invitado(`${u}bh`, d2 + 0.5, 'bhaskar', {...v, izq: yb > 0 ? v.izq : sobre(v.izq, yb), der: ((q: P2) => (yb > 0 ? q : sobre(q, yb)))(t > m.casi ? [120, -130 - 300 * cl((t - m.hijo) / 0.25)] : v.der), giro: t > m.hijo ? 0 : 0.4, mira: [0, 0]});
    const gr = resorte((t - m.hoy - 0.12) / 0.34);
    const vA = va<PoseInv>(t, {...QUIETO, izq: [-200, -590], der: [200, -590], tipoI: 'palma', tipoD: 'palma', sonrisa: 1, abre: 0.8}, [{t: m.alok - 0.05, izq: [-150, -240], der: [185, -560], tipoD: 'dedo', giro: 0.2, abre: 0.4}, {t: m.alok + 0.6, der: [140, -240], tipoD: 'palma', mira: [0, 0.7]}], 0.28);
    const al = invitado(`${u}al`, d2, 'alok', vA);
    const dos = (q: {cuerpo: string; brazos: string}, x: number, y: number, k: number) => ({c: en(x, y, q.cuerpo, k), b: en(x, y, q.brazos, k)});
    const vueltaA = -300 * (1 - suave((t - m.hoy - 0.12) / 0.42)); // crece girando
    const [A, H] = [crece ? (vueltaA < -4 ? {c: en(0, 0, hermanoGira(`${u}alg`, d2, vueltaA, 'alok', {izq: [-200, 0, -590], der: [200, 0, -590], abre: 0.8}), 0.72 + 0.42 * gr), b: ''} : dos(al, 0, 0, 0.72 + 0.42 * gr)) : dos(a, -96, sube, K), dos(h, 130, yb, K)];
    // antes de subirse a los cajones sólo asoman los dedos en el canto
    const dedos = (x: number, piel: string) => [-62, 62].map((k) => [0, 1, 2, 3].map((q) => `<rect x="${n(x + k - 27 + q * 14)}" y="${n(-268 + (q === 0 || q === 3 ? 4 : 0))}" width="14" height="32" rx="7" fill="${piel}" stroke="${INK}" stroke-width="5"/>`).join('')).join('');
    const asoma = t < m.casi - 0.02;
    const banco = (x: number, t1: number) => (t > t1 && !crece ? en(x, 0, caja(b, C.nar, C.amar, 190, 205)) : '');
    const alli = (d: string) => en(LUGAR.mar, 0, d);
    return {atras: alli(banco(-96, m.casi) + banco(130, m.casi + 0.12) + (yb > 250 ? '' : `<clipPath id="${u}bhc"><rect x="-500" y="-1400" width="1000" height="1380"/></clipPath><g clip-path="url(#${u}bhc)">${H.c}${t > m.hoy - 0.28 ? H.b : ''}</g>`) + A.c), frente: alli((asoma ? dedos(-96, '#efb98d') + dedos(130, '#e8ab7c') : (t > m.hoy - 0.28 ? '' : H.b) + A.b) + golpe(t, m.hoy + 0.1, 0, -480, 210, C.lima) + (crece ? destellos(t, 0, -520, 330, 9, C.amar) : '')) + (t > m.edicion - 0.35 ? '' : sombra(LUGAR.mar + 520, 120) + en(LUGAR.mar + 520, 0, t > m.hoy + 0.2 ? peludo(`${u}pel`, d2, {tipo: 'sorpresa', mira: [-1, -0.2]}) : peludoGira(`${u}pel`, d2, -44 * (1 - suave((t - m.hoy) / 0.2)), {baile: 1, mira: [-0.6, 0]})) + sombra(LUGAR.mar + 800, 120) + en(LUGAR.mar + 800, 0, plumonGira(`${u}plu`, d2 + 0.5, -42 + mece(0, 8), {baile: 1, sorpresa: t > m.hoy && t < m.hoy + 0.9})))};
  })() : null;

  /* ---- taquilla */
  const cierra = va(t, {h: 0}, [{t: m.agotados - 0.06, h: 1, dur: 0.14, e: 'entra'}]).h;
  const taquilla = !mostrar(LUGAR.taquilla + 280, 1500) ? '' : en(LUGAR.taquilla + 330, 0,
    rect(-190, -560, 380, 560, '#6a35e8', 10) + rect(-150, -430, 300, 220, '#1a1250', 8) + (cierra < 0.98 ? `<clipPath id="${u}ve"><rect x="-146" y="-426" width="292" height="212"/></clipPath><g clip-path="url(#${u}ve)">${en(0, -40, fiestero(`${u}tq`, d2, BANDA[4], {tipo: 'feliz', mira: [-0.5, 0]}), 0.78)}</g>` : '')
    + rect(-150, -430, 300, n(220 * cierra), '#ff3d5e', cierra > 0.02 ? 8 : 0) + (cierra > 0.9 ? g(`translate(0 -318) rotate(-7) scale(${n(pop(t, m.agotados, 0.25) * 1000) / 1000})`, rect(-172, -50, 344, 100, '#fff6df', 9, 'rx="10"') + texto(0, 18, 'AGOTADO', 50, '#ff3d5e', 296)) : '')
    + rect(-176, -214, 352, 34, C.amar, 8, 'rx="8"') + raya('M-160 -120H160M-160 -60H160', 8, '#4a1fc0')
    + [0, 1, 2, 3, 4, 5].map((i) => f(`M${-222 + i * 74} -600H${-148 + i * 74}V-520Q${-185 + i * 74} -478 ${-222 + i * 74} -520Z`, i % 2 ? C.crema : C.nar, 8)).join('') + rect(-170, -700, 340, 92, INK, 0, 'rx="14"') + rect(-170, -700, 340, 92, 'none', 0, `rx="14" stroke="${C.lima}" stroke-width="7"`) + texto(0, -636, 'BOLETOS', 50, C.lima, 270));
  const cola = !mostrar(LUGAR.taquilla - 500, 1500) || t < m.edicion - 0.6 ? '' : [[-1180, 6], [-930, 0], [-660, 1], [-370, 3]].map(([x, i], j) => { const an: Animo = t > m.agotados + 0.05 ? {tipo: 'sorpresa', mira: [1, -0.4]} : {tipo: 'feliz', mira: [0.8, 0]}; const X = LUGAR.taquilla + x; return sombra(X, 120) + en(X, t > m.agotados + 0.05 ? -46 * Math.sin(Math.PI * cl((t - m.agotados - 0.05 - j * 0.04) / 0.3)) : 0, fiesteroGira(`${u}co${i}`, t > m.agotados + 0.05 ? (m.agotados / T) * 0.5 + j * 0.5 : d2 + j * 0.5, va(t, {a: 40 + j * 3}, [{t: m.agotados + 0.02 + j * 0.03, a: 30, dur: 0.16}]).a, BANDA[i], {baile: t > m.agotados + 0.05 ? 1 : 0.6, sorpresa: an.tipo === 'sorpresa', cerrado: an.tipo === 'sorpresa' ? false : undefined, mira: an.mira})); }).join('');

  /* ---- entre los dos mundos */
  const senal = !mostrar(LUGAR.lado, 1700) ? '' : en(LUGAR.lado + 150, 0, raya('M0 10V-800', 40) + raya('M0 10V-800', 24, '#ffb35c')
    + g(`translate(0 -700) rotate(${n(-3 + 5 * Math.sin(Math.PI * 3 * cl((t - m.montana2) / 0.6)) * (1 - cl((t - m.montana2) / 0.6)))}) scale(${n(0.8 + 0.16 * (t > m.montana2 - 0.05 && t < m.playa - 0.15 ? 1 : 0))})`, f('M-110 -62H150L226 0L150 62H-110Z', '#6a35e8', 9) + f('M-62 40L0 -40H34L52 -8L74 -30H96L132 40Z', C.crema, 7) + f('M4 -34H30L44 -10L22 -20L8 -4L-8 -16Z', '#9fd8ff'))
    + g(`translate(0 -560) rotate(${n(3 + 5 * Math.sin(Math.PI * 3 * cl((t - m.playa) / 0.6)) * (1 - cl((t - m.playa) / 0.6)))}) scale(${n(0.8 + 0.16 * (t > m.playa - 0.15 && t < m.playa + 0.8 ? 1 : 0))})`, f('M110 -62H-150L-226 0L-150 62H110Z', C.turq, 9) + g('translate(-22 46) scale(.28)', palmera(190, 24, b, 0, [C.crema, C.crema, C.crema], C.crema)) + raya('M-128 38q18 -14 36 0t36 0', 8, C.crema)));
  /** en el cierre todos voltean hacia donde señala Peludo: a la montaña y luego a la playa */
  const miran = (base: number, j: number) => va(t, {a: base}, [{t: m.montana2 - 0.12 + j * 0.05, a: 62, dur: 0.24}, {t: m.playa - 0.12 + j * 0.05, a: -62, dur: 0.3}]).a + mece(j, 7);
  const amigosFin = !mostrar(LUGAR.lado, 1700) || t < m.agotados ? '' : en(LUGAR.lado - 930, CARRIL[-1][0], sombra(0, 120) + fiesteroGira(`${u}af1`, d2 + 0.5, miran(40, 1), BANDA[1], {baile: 1}), CARRIL[-1][1]) + sombra(LUGAR.lado - 650, 120) + en(LUGAR.lado - 650, 0, fiesteroGira(`${u}af3`, d2, miran(34, 0), BANDA[3], {baile: 1}))
    + en(LUGAR.lado + 560, CARRIL[-1][0], sombra(0, 120) + fiesteroGira(`${u}af7`, d2, miran(-36, 2), BANDA[7], {baile: 1}), CARRIL[-1][1]) + en(LUGAR.lado + 830, CARRIL[-1][0], sombra(0, 120) + veteranoGira(`${u}vet`, d2, miran(-40, 3), {baile: 1}), CARRIL[-1][1]);

  /* ---- piso: la arena toma la luz del cielo que tiene encima */
  const tono = (c: string[]) => { const [dia, tarde, noche] = c; return t < m.golpe + 0.1 ? dia : t < m.ahi - 0.35 ? noche : t < m.hoy + 0.2 ? tarde : t < m.edicion - 0.1 ? noche : mezcla(noche, dia, cl((t - m.edicion + 0.1) / 0.6)); };
  const clara = tono(['#f0b06c', '#e28f6a', '#a07c86']);
  const honda = tono(['#d98f56', '#c06a62', '#7d5b78']);
  const mata = tono(['#c27a48', '#a04f5a', '#64456a']);
  const franja = (x0: number, x1: number, col: string, osc: string, y0 = -30) => f(`M${x0} 1700V${y0}Q${(x0 + x1) / 2} ${y0 - 24} ${x1} ${y0}V1700Z`, col, 8) + f(`M${x0} 1700V${y0 + 190}Q${(x0 + x1) / 2} ${y0 + 150} ${x1} ${y0 + 210}V1700Z`, osc);
  /** el piso tiene fondo: lo que está más abajo (más cerca) corre más rápido. Las franjas se abren desde el horizonte */
  const hondo = (x: number, y: number) => { const c = cam.x - (cam.x > L / 2 && x < L / 4 ? L : 0); return c + (x - c) * (1 + Math.max(0, y) / 560); };
  const surcos = (x0: number, x1: number, pasoX: number, col: string, k: number, y0 = 26) => { const c = cam.x - (cam.x > L / 2 && x0 < 2000 ? L : 0); const [a, z] = [Math.max(x0, c - 1100), Math.min(x1, c + 1100)]; let q = ''; for (let i = Math.ceil(a / pasoX); i * pasoX < z; i++) { const x = i * pasoX; const w = pasoX * (0.3 + 0.18 * azar(((i % 25) + 25) % 25)); q += `M${n(hondo(x, y0))} ${y0}L${n(hondo(x + w, y0))} ${y0}L${n(hondo(x + w, 700))} 700L${n(hondo(x, 700))} 700Z`; } return q ? `<path d="${q}" fill="${col}" opacity="${k}"/>` : ''; };
  const matas = (x0: number, x1: number, pasoX: number, col: string, s: number) => Array.from({length: Math.floor((x1 - x0) / pasoX)}, (_, i) => { const x = x0 + (i + azar(i + s)) * pasoX; if (Math.abs(x - cam.x) > 1500 && Math.abs(x + L - cam.x) > 1500) return ''; const y = 30 + azar(i * 2 + s) * 260; const X = hondo(x, y); return raya(`M${n(X)} ${n(y)}l-12 -26M${n(X)} ${n(y)}v-34M${n(X)} ${n(y)}l13 -24`, 7, col); }).join('');
  const suelo = (x0: number, x1: number, D: number, d: string) => (x1 + D < cam.x - 1500 || x0 + D > cam.x + 1500 ? '' : g(`translate(540 1200) rotate(${n(cam.roll)}) scale(${n(cam.zoom * 1000) / 1000}) translate(${n(D - cam.x)} ${n(-cam.y)})`, d));
  const suelos = (x0: number, x1: number, d: string) => suelo(x0, x1, 0, d) + (cam.x > L / 2 ? suelo(x0, x1, L, d) : '');
  const arena = (x0: number, D: number) => suelos(x0 + D, 11420 + D, g(`translate(${D} 0)`, f(`M${x0} 1700Q${x0 + 60} 60 ${x0 + 320} -30Q8000 -62 11000 -30Q11250 30 11420 1700Z`, clara, 8) + f(`M${x0 + 80} 1700Q${x0 + 160} 260 ${x0 + 400} 190Q8000 130 10900 190Q11180 260 11340 1700Z`, honda)));
  const piso = (gancho ? '' : suelos(1800, 5700, franja(1800, 5800, '#3b2a78', '#2c1e60') + rect(1800, 66, 4000, 16, INK, 0, 'opacity=".25"') + surcos(1900, 5600, 250, '#6a4bb0', 0.35, 84) + Array.from({length: 26}, (_, i) => { const x = 1900 + i * 150; return f(`M${n(hondo(x, 100))} 100L${n(hondo(x + 86, 100))} 100L${n(hondo(x + 86, 126))} 126L${n(hondo(x, 126))} 126Z`, C.amar); }).join('')))
    + suelos(-2600, 2150, f('M-2600 1700V-30Q-300 -54 1960 -30Q2120 40 2260 1700Z', '#25307a', 8) + f('M-2600 1700V160Q-300 120 1940 180Q2060 260 2150 1700Z', '#1c2360') + surcos(-2400, 1880, 250, '#4456c4', 0.3) + matas(-2400, 1900, 120, '#4a63c9', 3))
    + (gancho ? arena(4400, -3150) : arena(t > m.arena && t < m.golpe ? 3500 : 4400, 0) + suelos(4400, 11420, surcos(4900, 10900, 250, mata, 0.32) + matas(4900, 10900, 150, mata, 11)));

  /* ---- planos de atrás hacia adelante */
  const vivo = t < m.permiso ? 0.8 : t < m.montana ? 0.5 : t < m.apaga ? 0.45 : t < m.golpe ? 0.15 : t < m.agotados - 0.5 ? 1 : t < m.cierre ? 0.2 : 0.8;
  const y0 = 760 - (cam.y + 260) * 0.12;
  const lejos = (x: number) => (x + (cam.x > L / 2 && x < L / 2 ? L : 0) - cam.x) * 0.06;
  const conMar = (de: keyof typeof MARES) => { const x = {fiesta: 0, amanecer: -200 + lejos(LUGAR.mar), tarde: 0, dia: -330 + lejos(LUGAR.taquilla)}[de]; // camino de luz sobre el agua, debajo de lo que alumbra
    return plano(0.25, cam.x, mar(b0, de) + Array.from({length: 9}, (_, i) => { const w = (70 + i * 26) * (0.7 + 0.3 * Math.sin(b0 * Math.PI * 0.5 + i * 2.1)); const dx = 16 * Math.sin(b0 * Math.PI * 0.24 + i * 1.3); return rect(x - w + dx, -288 + i * 21, 2 * w, 9, MARES[de][2], 0, `rx="4.5" opacity="${n(0.85 - i * 0.05)}"`); }).join(''), 1250); };
  /** el cielo nuevo se abre en círculo desde un punto */
  const iris = (t0: number, x: number, y: number, antes: string, luego: () => string) => { const e = (t - t0) / 0.45; const r = 1500 * suave(e, 'sale'); return e >= 1 ? luego() : antes + (e <= 0 ? '' : `<clipPath id="${u}ir"><circle cx="${x}" cy="${y}" r="${n(r)}"/></clipPath><g clip-path="url(#${u}ir)">${luego()}</g>` + `<circle cx="${x}" cy="${y}" r="${n(r)}" fill="none" stroke="${INK}" stroke-width="26"/><circle cx="${x}" cy="${y}" r="${n(r)}" fill="none" stroke="${C.lima}" stroke-width="12"/>`); };
  const dePlaya = () => {
    const fiesta = () => cieloMandala(b0, vivo, 540, y0) + haces(b0, cl((t - m.golpe) / 0.5) * vivo) + conMar('fiesta');
    if (t < m.golpe + 0.45) return iris(m.golpe, 800, 1050, t < m.golpe + 0.45 ? cieloAmanecer(b0, suave((t - m.mudanza) / (m.golpe - m.mudanza)), lejos(LUGAR.mar)) + conMar('amanecer') : '', fiesta);
    if (t < m.ahi - 0.35) return fiesta();
    return iris(m.hoy + 0.1, 540, 900, t < m.hoy + 0.55 ? cieloPapalotes(b0, lejos(LUGAR.mar)) + conMar('tarde') : '', fiesta);
  };
  const noche = () => cieloNoche(b0, vivo, lejos(0), p.luna);
  const CIELOS: Array<[number, () => string]> = [[-9e4, () => noche() + (gancho ? plano(0.25, 0, mesetas(), 950) : '')], [gancho ? 1280 : 1750, gancho ? () => cieloAmanecer(b0, 0.75, 420) + conMar('amanecer') : () => cieloRayos(b0, vivo, lejos(LUGAR.pueblo))], [t > m.arena && t < m.golpe ? 3700 : 4560, dePlaya], [t < m.edicion - 0.5 ? 9e4 : 7120, () => cieloDia(b0, vivo, lejos(LUGAR.taquilla)) + conMar('dia')], [LUGAR.lado + 210, noche]];
  // la orilla entre dos cielos: papel recortado que pasa con la cámara
  const orilla = CIELOS.map(([x]) => 540 + (x - cam.x) * 0.8 * cam.zoom);
  const primero = orilla.reduce((k, x, i) => (x < -110 ? i : k), 0);
  const fondo = CIELOS[primero][1]() + CIELOS.slice(primero + 1).map(([, pinta], i) => {
    const X = orilla[primero + 1 + i];
    if (X > 1190) return '';
    const borde = Array.from({length: 26}, (_, j) => `${n(X + 46 * Math.sin(j * 0.75 + b0 * Math.PI * 0.24) + 14 * Math.sin(j * 2.3))} ${j * 80 - 40}`).join('L');
    return `<clipPath id="${u}or${i}"><path d="M${borde}H1300V-60Z"/></clipPath><g clip-path="url(#${u}or${i})">${pinta()}</g>` + raya(`M${borde}`, 34) + raya(`M${borde}`, 16, C.crema);
  }).join('') + (gancho ? '' : plano(0.25, 3400, f('M-560 200V-120Q-380 -230 -200 -150Q0 -260 190 -160Q360 -230 560 -120V200Z', '#5c1d50', 8), 640)) + (gancho ? '' : plano(0.25, 0, mesetas(), 950));
  const medios = plano(0.6, 0, f('M-1380 400Q-1250 -350 -930 -340Q-300 -325 260 -50V400Z', '#241a6e', 8) + [[-1180, 1.5], [-820, 1.1], [840, 1.25], [1240, 1.6]].slice(0, gancho ? 2 : 4).map(([x, k], i) => en(x, -30, chueco(k, b0, i))).join('') + f(gancho ? 'M-1700 400V-40Q-800 -110 0 -60T640 -30L760 400Z' : 'M-1700 400V-40Q-800 -110 0 -60T1700 -40V400Z', '#1b2468', 8), 1700)
    + (gancho ? plano(0.72, 1700, en(-60, -20, palmera(560, 70, b0, 1)) + en(420, -20, palmera(470, -60, b0, 2)), 900) : plano(0.6, LUGAR.pueblo, [[-520, 210, 190, '#ff8fb1', '#b0305e'], [-250, 250, 230, '#ffc52e', '#c9571f'], [60, 200, 180, '#4fd8c4', '#0c6f74'], [330, 260, 240, '#a98bff', '#4a2a9a'], [620, 210, 190, '#ff9a5c', '#a83c3c']].map(([x, wd, h, c1, c2]) => en(x as number, -44, casita(c1 as string, c2 as string, wd as number, h as number))).join('') + rect(-900, -52, 1900, 400, '#2e2069', 0), 1100))
    + [3700, 4250, 4800, 5350].map((x, i) => plano(0.72, x, en(0, -20, i % 2 ? palmera(420, 50, b0, i) : poste()), 300)).join('')
    + plano(0.6, LUGAR.mar + 700, f('M-1700 500V-250Q-900 -350 -420 -300T800 -290Q1500 -300 1860 -275Q2140 -230 2260 200V500Z', tono(['#e0a068', '#cf7a66', '#8a6a7e']), 8) + raya('M-1650 -262Q-900 -362 -420 -312T800 -302Q1400 -314 1800 -290', 10, '#eafff6'), 2000)
    + plano(0.6, LUGAR.mar, gente(-760, 760, -170, 0.72, b, 5, cl((t - m.veinte + 0.1) / 0.8)) , 900)
    + plano(0.6, LUGAR.mar, escenarios, 900)
    + plano(0.6, LUGAR.mar, gente(-860, 860, 40, 1.05, b, 11, cl((t - m.veinte + 0.25) / 0.8)), 1000)
    + plano(0.72, LUGAR.taquilla, en(-560, -20, palmera(520, 70, b0, 1)) + en(520, -20, palmera(600, -80, b0, 2)) + en(-150, -30, escenario(1, b), 0.9) + gente(-900, 900, 30, 1.0, b, 23, 1), 1100)
    + plano(0.72, LUGAR.lado, en(-620, -20, palmera(620, 90, b0, 3)) + en(-300, -20, palmera(470, -50, b0, 4)) + en(700, -20, chueco(1.7, b0, 2)) + en(1050, -20, chueco(1.3, b0, 3)), 1300);
  const montanaCerca = plano(0.82, 0, gente(-1500, gancho ? 1080 : 1500, -20, 1.3, b, 31, lleno) + gente(-1500, gancho ? 1080 : 1500, 60, 1.5, b, 47, lleno), 1600);
  const palmasCerca = plano(0.86, LUGAR.mar, en(-900, -10, palmera(640, 110, b0, 5)) + en(900, -10, palmera(660, -110, b0, 6)) + en(1400, -10, palmera(560, 60, b0, 7)), 1700);

  const actores = plano(1, 0, '', 0) + (() => {
    const z = cam.zoom;
    const X = -cam.x;
    const mundo = (s: string, dx = 0) => (s ? g(`translate(540 1200) rotate(${n(cam.roll)}) scale(${n(z * 1000) / 1000}) translate(${n(X + dx)} ${n(-cam.y)})`, s) : '');
    const D = cam.x > L / 2 ? L : 0;
    const M = LUGAR.mar;
    const mesaMon = enMontana ? mesa(b, t) : '';
    // filo de papel del lado de donde viene la luz: luna, fogata, sol, mandala. Todos lo llevan y siempre por la izquierda (menos la fogata, que está a la derecha de la gente)
    const filo = (q: string) => (q ? `<g style="filter:drop-shadow(${lumbre ? -7 : -6}px ${lumbre ? 0 : -4}px 0 ${luz.filo})">${q}</g>` : q);
    // luz de escenario: conos que bajan y barren el piso y a la gente, despacio y sin parpadeos
    // cada foco cuida a alguien (turquesa a Plumón, rosa a Swarup, ámbar a Peludo); su origen se abre hacia afuera para no cruzar la luna. La pasada de adelante pinta cabezas y hombros
    const AMBAR = '#ff8a1f';
    const focos = (delante: boolean) => {
      const solo = t > m.hoy + 0.1 && t < m.edicion + 0.4;
      if (luz.foco < 0.02 || (solo && delante)) return '';
      const cx = cam.x > L / 2 && il === LUCES.length - 1 ? L : t < m.salta ? 0 : M;
      const lista: Array<[number, number, string]> = solo ? [[0, 260, AMBAR]] : [[-470, -520, C.turq], [0, 190, C.rosa], [400, 330, AMBAR]];
      const pas = delante ? [[0, 0], [0.7, 0.12], [0.84, 0.5], [1, 0.3]] : [[0, 0.62], [1, 0.16]];
      return `<g style="mix-blend-mode:screen;filter:blur(${delante ? 22 : 14}px)" opacity="${n(luz.foco * (delante ? 0.28 : solo ? 0.45 : 0.85) * 100) / 100}">${lista.map(([x, abre, c], i) => { const X = cx + x + 60 * Math.sin((b0 * Math.PI) / 10 + i * 2.1); const ox = cx + x + abre * 2; const id = `${u}fc${i}${delante ? 'd' : 'a'}`; return `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${pas.map(([o, a]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient><path d="M${n(ox - 14)} -2300H${n(ox + 14)}L${n(X + 200)} 44Q${n(X)} 92 ${n(X - 200)} 44Z" fill="url(#${id})"/>${delante ? '' : `<ellipse cx="${n(X)}" cy="46" rx="200" ry="34" fill="${c}" opacity=".6"/>`}`; }).join('')}</g>`;
    };
    const enMesaMar = enPlaya && t > m.golpe;
    return (t > m.salta && t < m.golpe ? mundo(en(3190, 0, letrero('TERESINA DE GOIÁS', 'OTRO PUEBLO', 620)) + (t < m.mudanza + 1.9 ? en(4560, 0, letrero('BAHÍA', 'RUMBO AL MAR', 480)) : '')) : '') + mundo(montana, D) + mundo(focos(false)) + filo(mundo(extrasMon, D))
      + (inicio ? filo(mundo(sombra(0, 120) + en(0, 0, swIni.cuerpo, 1.12), D)) + mundo(mesaMon + en(0, 0, swIni.brazos, 1.12), D) : '')
      + (enPlaya ? mundo(cae(M + 560, caeA, m.golpe, torre(b)) + cae(M - 560, caeB, m.golpe + T, torre(b))) : '')
      + filo(mundo(grupo))
      + (inicio ? '' : filo(mundo((t < m.edicion + 0.6 ? sw.atras : '') + (ninos ? ninos.atras : ''))))
      + (inicio ? '' : mundo(mesaMon, D)) + (enMesaMar ? mundo(cae(M, caeM, m.golpe + 2 * T, mesa(b, t, t < m.ahi - 0.35 ? 'concha' : t < m.hoy + 0.12 ? 'surf' : 'luces'))) : '')
      + (inicio ? '' : mundo((t < m.edicion + 0.6 ? sw.frente : '') + (ninos ? ninos.frente : '')))
      + mundo(papeles + volando)
      + mundo(taquilla) + filo(mundo(cola)) + mundo(senal) + filo(mundo(amigosFin)) + mundo(hojaGancho)
      + (t > m.ahi - 0.6 && t < m.edicion - 0.35 ? '' : filo(mundo(peludoEn()))) + mundo(focos(true))
      + mundo(golpe(t, m.permiso + 0.14, 30, -520, 330) + golpe(t, m.presiones + 0.26, -270, -640, 200) + golpe(t, m.permisos + 0.26, 262, -655, 200) + golpe(t, m.negados + 0.26, 10, -400, 240) + golpe(t, m.golpe, M + 560, -30, 330, C.lima) + golpe(t, m.golpe + T, M - 560, -30, 330, C.rosa) + golpe(t, m.golpe + 2 * T, M, -40, 380, C.turq) + golpe(t, m.agotados + 0.05, LUGAR.taquilla + 330, -330, 250));
  })().replace(/^/, '');

  /* ---- hasta adelante: gente de espaldas o plantas, muy oscuras */
  const deEspaldas = (ancla: number, baja = 0) => plano(1.3, ancla, [[-470, 3, 0], [-240, 6, -30], [0, 1, 30], [230, 4, -6], [450, 7, 26], [690, 2, -10], [-700, 5, 10]].map(([x, i, dy], j) => en(x, 800 + dy + 460 * baja, aOscuras(fiesteroGira(`${u}es${j}`, d2 + j * 0.61, 180 + (j % 2 ? 1 : -1) * 24 + mece(j, 14), BANDA[i], {baile: 1})), 1.18)).join(''), 1000);
  const frente = p.sinPublico ? '' : (t < m.permiso + 0.42 + 2 * T || (t > m.setecientas - 0.2 && t < m.fogata) || vuelta ? deEspaldas(0, t < m.montana ? suave((t - m.permiso - 0.12 - 2 * T) / 0.3, 'entra') : vuelta ? 0 : 1 - suave((t - m.setecientas + 0.2) / 0.3)) : '') + (t > m.golpe + T && t < m.edicion - 0.3 ? deEspaldas(LUGAR.mar, 1 - suave((t - m.golpe - T) / 0.3)) : '')
    + '<g style="filter:blur(3px)">' + [2600, 3300, 4000].map((x, i) => plano(1.45, x, en(0, 770, chueco(2.1, b0, i)).replace(/#(2b7a8f|1f5f86|6d3f6e)/g, '#140c40'), 400)).join('') + [5600, 9500, 10250].map((x, i) => plano(1.45, x, en(0, 830, aOscuras(palmera(560, i % 2 ? 90 : -90, b0, i))), 400)).join('') + '</g>';

  /* ---- luz: se va la luz a media canción; queda la fogata */
  const osc = va(t, {k: 0}, [{t: m.apaga, k: 0.8, dur: 0.12}, {t: m.salta - 0.12, k: 0.25, dur: 0.35}, {t: m.mudanza + 0.4, k: 0, dur: 1.4}, {t: m.resultado + 0.5, k: 0.42, dur: 0.6}, {t: m.golpe, k: 0, dur: 0.12}, {t: m.agotados - 0.35, k: 0.14, dur: 0.3}, {t: m.cierre - 0.1, k: 0, dur: 0.4}]).k;
  const fuego = t > m.fogata && t < m.salta;
  const conLuna = lumbre;
  const fx = 540 + (900 - cam.x) * cam.zoom;
  const fy = 1200 + (-110 - cam.y) * cam.zoom;
  const oscuro = osc < 0.01 ? '' : fuego ? `<radialGradient id="${u}fo" gradientUnits="userSpaceOnUse" cx="${n(fx)}" cy="${n(fy)}" r="${n((900 + 30 * Math.sin(t * 11)) * cam.zoom)}"><stop offset="0" stop-color="#ffb35c" stop-opacity=".42"/><stop offset=".38" stop-color="#e2683a" stop-opacity=".2"/><stop offset=".66" stop-color="#1a0c3a" stop-opacity="${n(osc * 62) / 100}"/><stop offset="1" stop-color="#070420" stop-opacity="${n(osc * 100) / 100}"/></radialGradient><rect x="-80" y="-80" width="1240" height="2080" fill="url(#${u}fo)" clip-path="url(#${u}lu)"/>` : `<rect x="-80" y="-80" width="1240" height="2080" fill="#0b0630" opacity="${n(osc * 100) / 100}"${conLuna ? ` clip-path="url(#${u}lu)"` : ''}/>`;
  const hueco = conLuna ? `<clipPath id="${u}lu"><path clip-rule="evenodd" d="M-80 -80H1160V2000H-80ZM${n(LUNA[0] + lejos(0) - 142)} ${LUNA[1]}a142 142 0 1 0 284 0a142 142 0 1 0 -284 0Z"/></clipPath>` : '';
  const calor = cl((t - m.montana + 0.01) / 0.02) * (1 - cl((t - m.arman) / 0.7));
  const brillo = calor < 0.01 || t > m.apaga ? '' : `<radialGradient id="${u}br" gradientUnits="userSpaceOnUse" cx="${n(fx)}" cy="${n(fy)}" r="${n((760 + 30 * Math.sin(t * 11)) * cam.zoom)}"><stop offset="0" stop-color="#ffb35c" stop-opacity="${n(42 * calor) / 100}"/><stop offset=".45" stop-color="#e2683a" stop-opacity="${n(18 * calor) / 100}"/><stop offset="1" stop-color="#e2683a" stop-opacity="0"/></radialGradient><rect x="-80" y="-80" width="1240" height="2080" fill="url(#${u}br)"/>`;
  // la luz del lugar tiñe también a la gente: multiplica, con el centro limpio
  const AMB: Array<[number, number, string, string]> = [[m.mudanza + 0.8, m.golpe, '#d9b8e8', '#ffd9a8'], [m.golpe, m.ahi - 0.35, '#6fa8ea', '#c98af0'], [m.ahi - 0.35, m.hoy + 0.1, '#ff9ab8', '#ffb98a'], [m.hoy + 0.1, m.edicion - 0.2, '#6fa8ea', '#c98af0']];
  const am = AMB.find(([a, z]) => t >= a && t < z);
  const ambiente = !am ? '' : `<linearGradient id="${u}am" x1="0" y1="0" x2="1" y2=".25"><stop offset="0" stop-color="${am[2]}"/><stop offset=".45" stop-color="#ffffff"/><stop offset=".6" stop-color="#ffffff"/><stop offset="1" stop-color="${am[3]}"/></linearGradient><rect x="-80" y="-80" width="1240" height="2080" fill="url(#${u}am)" opacity="${n(cl((t - am[0]) / 0.3) * cl((am[1] - t) / 0.2) * 75) / 100}" style="mix-blend-mode:multiply"/>`;
  // sombra que crece en la arena: algo viene cayendo
  const viene = t > m.resultado + 0.2 && t < m.golpe ? plano(1, LUGAR.mar, `<ellipse cx="560" cy="6" rx="${n(60 + 190 * cl((t - m.resultado - 0.2) / (m.golpe - m.resultado - 0.2)))}" ry="26" fill="${INK}" opacity=".7"/>`, 900) : '';

  const placas = placasDe(p, t);
  /** bruma en el horizonte: lo lejano se aclara y la gente se despega del fondo */
  const bruma = (y: number, k: number) => `<linearGradient id="${u}bm${y}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${luz.bruma}" stop-opacity="0"/><stop offset=".7" stop-color="${luz.bruma}" stop-opacity="${n(luz.kb * k * 100) / 100}"/><stop offset="1" stop-color="${luz.bruma}" stop-opacity="${n(luz.kb * k * 40) / 100}"/></linearGradient><rect x="-80" y="${n(y - (cam.y + 290) * 0.4)}" width="1240" height="620" fill="url(#${u}bm${y})"/>`;
  /** polvo, luciérnagas o chispas a distintas distancias: lo cercano es grande, borroso y pasa rápido */
  const motas = (cerca: boolean) => Array.from({length: cerca ? 4 : 20}, (_, i) => { const q = i + (cerca ? 40 : 0); const k = cerca ? 1.7 + (i % 3) * 0.2 : 0.5 + (i % 6) * 0.1; const W = 1250; const x = ((((azar(q) * W + (12.5 * (1 + (i % 2)) * b0) - cam.x * k) % W) + W) % W) - 85; const y = 640 + azar(q + 7) * (cerca ? 900 : 820) + 26 * Math.sin((b0 * Math.PI) / 10 + i * 1.7); const r = cerca ? 15 + 13 * azar(q + 3) : 3 + 5 * k * azar(q + 3); return `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${luz.mota}" opacity="${n((cerca ? 0.14 : 0.5 + 0.35 * Math.sin((b0 * Math.PI) / 5 + i)) * 100) / 100}"/>`; }).join('');
  /** chispas de la fogata */
  const chispas = !lumbre ? '' : Array.from({length: 16}, (_, i) => { const q = (t * (0.5 + 0.3 * azar(i)) + azar(i + 9)) % 1; return ci(fx + (azar(i + 5) - 0.5) * 190 * q + 26 * Math.sin(q * 9 + i), fy - 60 - q * 620, 6 * (1 - q) + 2, i % 3 ? '#ffb35c' : '#ffe27a').replace('/>', ` opacity="${n((1 - q) * 100) / 100}"/>`); }).join('');
  /** lo más cercano a la cámara: hierba, casi negra, que pasa rápido */
  const NEGRO = '#0d0830';
  const mata2 = (k: number) => [-70, -34, 0, 30, 66].map((a, i) => f(`M${a - 20} 520Q${a * 1.5 - 14} ${-120 - (i % 2) * 60} ${a * 2.5 + 8 * Math.sin((b0 * Math.PI) / 5 + i)} ${-210 - (i % 3) * 46}Q${a * 1.5 + 22} ${-110 - (i % 2) * 60} ${a + 20} 520Z`, NEGRO)).join('') + (k ? ci(0, 0, 0, NEGRO) : '');
  const ALTAS = [1000, 4400, 7250, 9600, 11700]; // solo a medio viaje: cruzan en 0.2 s y dan la velocidad
  const cercaX = [700, 2350, 3500, 5150, 5700, 7700, 8900, 11300, ...ALTAS];
  const pegado = p.sinPublico ? '' : `<g style="filter:blur(5px)">${cercaX.map((x, i) => (x === 1000 && t > m.montana) ? '' : plano(1.9, x, en(0, 400, ALTAS.includes(x) ? g('scale(1.5 2)', mata2(i)) : mata2(i)), 420)).join('')}</g>`;
  const vineta = `<radialGradient id="${u}vi" cx=".5" cy=".56" r=".72"><stop offset=".62" stop-color="#070322" stop-opacity="0"/><stop offset="1" stop-color="#070322" stop-opacity=".5"/></radialGradient><rect x="-80" y="-80" width="1240" height="2080" fill="url(#${u}vi)"/>`;
  // velo del titular: oscuro del mismo tono del cielo, para que cada lugar conserve su color hasta arriba
  const NOCHE = {c: '#0a0620', k: 0.94};
  const VELOS = [{t: -1, ...NOCHE}, {t: m.llevaron + 0.5, c: '#1c1658', k: 0.8}, {t: m.montana, ...NOCHE}, {t: m.salta, c: '#2c0a26', k: 0.92}, {t: m.mudanza + 0.5, c: '#1c1658', k: 0.74}, {t: m.golpe, c: '#04203f', k: 0.78}, {t: m.ahi - 0.35, c: '#1a0a44', k: 0.8}, {t: m.hoy + 0.2, c: '#04203f', k: 0.78}, {t: m.edicion - 0.1, c: '#04305a', k: 0.78}, {t: m.playa + 0.5, ...NOCHE}];
  const iv = VELOS.reduce((q, w, i) => (t >= w.t ? i : q), 0);
  const [va0, va1] = [VELOS[Math.max(0, iv - 1)], VELOS[iv]];
  const kv = [m.montana, m.salta, m.ahi - 0.35].includes(va1.t) ? 1 : cl((t - va1.t) / 0.45);
  const [cv, ov] = [mezcla(va0.c, va1.c, kv), mez(va0.k, va1.k, kv)];
  const velo = p.sinVelo ? '' : `<linearGradient id="${u}ve0" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${cv}" stop-opacity="${n(ov * 100) / 100}"/><stop offset=".62" stop-color="${cv}" stop-opacity="${n(ov * 86) / 100}"/><stop offset="1" stop-color="${cv}" stop-opacity="0"/></linearGradient><rect x="-80" y="-80" width="1240" height="670" fill="url(#${u}ve0)"/>`;
  if (t >= m.siete - 0.1 && t < m.ahi - 0.3) return vista() + motas(false) + ambiente + vineta + velo + placas;
  return hueco + fondo + bruma(640, 0.8) + medios + bruma(860, 1) + montanaCerca + palmasCerca + piso + viene + motas(false) + actores + frente + pegado + `<g style="filter:blur(6px)">${motas(true)}</g>` + ambiente + brillo + oscuro + chispas + vineta + velo + placas;
}
