/**
 * Elenco plano de Historia MX: el mismo trazo de las hojas de personajes (una silueta clara, colores planos, línea gruesa, una sombra),
 * con ropa de época y colores de papel y hojalata. Un dúo viaja por todas las épocas: el Bromista (alto, bigotón) y el Inocente (bajito, ojón).
 * Unidades propias: el piso es y = 0; el Bromista mide unos 640 y el Inocente unos 450. Hoja: node scripts/vista.mjs --elenco
 */
import {TINTA, ci, cl, el, enCurva, f, fideo, final, g, mano2, n, piezas, raya, une, type Mano2, type P2, type Raya} from './elenco';

const INK = TINTA;
export const H = {crema: '#fbf0d6', papel: '#ead9b0', terra: '#d9502e', ocre: '#f2a93b', amar: '#ffcb47', turq: '#1fa79b', azul: '#2c5fa8', vino: '#8e2a3e', rosa: '#ef6f7e', verde: '#5e9a4a', noche: '#1e2248', lata: '#d3dee6', lata2: '#93a9b8', palma: '#edc774', cafe: '#7a4a2b'};

export interface PoseH {
  x: number;
  y: number;
  inclina: number;
  /** -1 a 1: cabeza volteada; los rasgos y el pelo se recorren juntos (nunca perfil) */
  giro: number;
  ladea: number;
  /** manos, desde los pies del personaje */
  izq: P2;
  der: P2;
  codoI: number;
  codoD: number;
  tipoI: Mano2;
  tipoD: Mano2;
  sonrisa: number;
  abre: number;
  cejas: number;
  enojo: number;
  mira: P2;
  ojos: number;
  /** + aplasta, − estira */
  aplasta: number;
  /** la risa sacude los hombros (0 a 1) */
  risa: number;
}
export const QUIETO: PoseH = {x: 0, y: 0, inclina: 0, giro: 0, ladea: 0, izq: [-130, -190], der: [130, -190], codoI: 40, codoD: 40, tipoI: 'palma', tipoD: 'palma', sonrisa: 0.4, abre: 0, cejas: 0, enojo: 0, mira: [0, 0], ojos: 0, aplasta: 0, risa: 0};

/** lo que cada pieza de ropa o pelo necesita saber */
interface Ctx {u: string; w: number; h: number; G: number; v: number; T: number; Z: number; X: number; wh: number; wc: number; wp: number; L: number; t: number; Y: (k: number) => number; pieza: ReturnType<typeof piezas>}
type Dib = (c: Ctx) => string;
/** detalle sobre una manga o una pierna: su curva, el lado y el grosor */
type Tira = (c: P2[], k: number, w: number) => string;
interface Ficha {
  piel: string;
  /** alto de cadera y tronco; medios anchos de hombros, panza y cadera */
  tronco: [number, number, number, number, number];
  cabeza: [number, number];
  ropa: string;
  pantalon: string;
  /** calzón corto con medias */
  media?: string;
  zapato: string;
  pie: 'tenis' | 'zapato' | 'huarache' | 'hebilla' | 'botin' | 'bota' | 'punta';
  pierna: number;
  brazo: number;
  manga: [number, number];
  mangaCol?: string;
  mangaDet?: Tira;
  piernaDet?: Tira;
  /** adentro del tronco (recortado), encima y atrás */
  dentro?: Dib;
  encima?: Dib;
  atras?: Dib;
  pelo: Dib;
  /** pecas, barba de dos días, arrugas: recortado a la cara */
  cara?: Dib;
  /** lentes, lunar, curita: encima de la cara */
  extra?: Dib;
  bigote?: string;
  nariz: 'botón' | 'larga';
  parpado: number;
  ceja: string;
  iris: string;
  /** diente de oro o hueco entre los dientes */
  diente?: 'oro' | 'hueco';
  boca?: number;
  /** la ropa llega al suelo */
  tunica?: boolean;
}
export type Quien = 'inocente' | 'inocente-colonia' | 'inocente-1900' | 'inocente-medio' | 'bromista' | 'bromista-colonia' | 'bromista-1900' | 'bromista-loco' | 'herodes' | 'obispillo' | 'canonigo';

const rect = (x: number, y: number, w: number, h: number, c: string, extra = '') => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${c}" ${extra}/>`;
const cascabel = (x: number, y: number, r: number, L = 6) => ci(x, y, r, H.amar, L) + ci(x - r * 0.34, y - r * 0.4, r * 0.24, '#fff6cf') + raya(`M${n(x - r * 0.55)} ${n(y + r * 0.1)}H${n(x + r * 0.55)}M${n(x)} ${n(y + r * 0.1)}V${n(y + r * 0.6)}`, L * 0.7);
/** + aclara, − oscurece */
export const tinta = (c: string, k: number) => `#${[1, 3, 5].map((i) => { const x = parseInt(c.slice(i, i + 2), 16); return Math.round(k > 0 ? x + (255 - x) * k : x * (1 + k)).toString(16).padStart(2, '0'); }).join('')}`;
/** manga o pierna con volumen: el color base y una luz corrida hacia arriba a la izquierda */
const tubo = (p: P2[], w: number, col: string, L: number) => fideo(p, w, tinta(col, -0.2), L) + g(`translate(${n(-w * 0.1)} ${n(-w * 0.07)})`, fideo(p, w * 0.74, col));
/** punto de la curva corrido hacia un lado */
const junto = (c: P2[], u: number, o: number): P2 => { const [a, b] = [enCurva(c, Math.min(u, 0.98)), enCurva(c, Math.min(u, 0.98) + 0.02)]; const m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; const q = enCurva(c, u); return [q[0] - ((b[1] - a[1]) / m) * o, q[1] + ((b[0] - a[0]) / m) * o]; };
/** raya que cruza la manga, tantito curva */
const cruza = (c: P2[], u: number, w: number, b = 5, w0 = -w) => { const [p1, p2] = [junto(c, u, w0), junto(c, u, w)]; const m = junto(c, Math.min(1, u + 0.02), (w + w0) / 2); const q = junto(c, u, (w + w0) / 2); const d = Math.hypot(m[0] - q[0], m[1] - q[1]) || 1; return `M${n(p1[0])} ${n(p1[1])}Q${n(q[0] + ((m[0] - q[0]) / d) * b * 2)} ${n(q[1] + ((m[1] - q[1]) / d) * b * 2)} ${n(p2[0])} ${n(p2[1])}`; };
/** raya a lo largo de la manga */
const largoDe = (c: P2[], o: number, a = 0.02, z = 0.98) => { const q = [0, 1, 2, 3, 4].map((i) => junto(c, a + ((z - a) * i) / 4, o)); return `M${q.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}`; };
const banda = (c: P2[], u: number, w: number, ancho: number, col: string, L = 6) => raya(cruza(c, u, w), ancho + L * 2) + raya(cruza(c, u, w), ancho, col);
const pliegues = (c: P2[], w: number, us = [0.42, 0.52, 0.62]) => raya(us.slice(0, 2).map((u, i) => cruza(c, u, w * 0.44, 4, i % 2 ? w * 0.16 : w * 0.02)).join(''), 4);
const flor = (x: number, y: number, r: number, col: string, cen: string = H.amar, L = 0) => [0, 72, 144, 216, 288].map((a) => `<ellipse cx="${n(x)}" cy="${n(y - r * 0.62)}" rx="${n(r * 0.42)}" ry="${n(r * 0.56)}" transform="rotate(${a} ${n(x)} ${n(y)})" fill="${col}"${L ? ` stroke="${INK}" stroke-width="${L}"` : ''}/>`).join('') + ci(x, y, r * 0.32, cen, L ? L * 0.8 : 0);
const hoja = (x: number, y: number, r: number, a: number, col: string) => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(r)}" ry="${n(r * 0.42)}" transform="rotate(${a} ${n(x)} ${n(y)})" fill="${col}"/>`;
const zigzag = (x0: number, x1: number, y: number, a: number, paso: number) => { let d = `M${n(x0)} ${n(y)}`; for (let x = x0, i = 0; x < x1; x += paso, i++) d += `l${paso} ${i % 2 ? a : -a}`; return d; };
const remiendo = (x: number, y: number, w: number, a: number, col: string) => g(`translate(${n(x)} ${n(y)}) rotate(${a})`, `<rect x="${n(-w / 2)}" y="${n(-w / 2)}" width="${w}" height="${n(w * 0.9)}" rx="4" fill="${col}" stroke="${INK}" stroke-width="5"/>` + raya(`M${n(-w * 0.28)} ${n(-w * 0.66)}v${n(w * 0.26)}M${n(w * 0.1)} ${n(-w * 0.66)}v${n(w * 0.26)}M${n(w * 0.36)} ${n(-w * 0.1)}h${n(w * 0.26)}M${n(w * 0.36)} ${n(w * 0.2)}h${n(w * 0.26)}M${n(-w * 0.62)} ${n(w * 0.06)}h${n(w * 0.26)}M${n(-w * 0.14)} ${n(w * 0.28)}v${n(w * 0.26)}`, 4));
const PESPUNTE = 'stroke-dasharray="7 8"';
const rombos = (x0: number, x1: number, y0: number, y1: number, a: number, b: number, col: string) => { let d = ''; for (let y = y0; y < y1; y += b * 2) for (let x = x0; x < x1; x += a * 2) d += `M${n(x)} ${n(y - b)}L${n(x + a)} ${n(y)}L${n(x)} ${n(y + b)}L${n(x - a)} ${n(y)}Z`; return f(d, col); };
const pluma = (x: number, y: number, a: number, l: number, col: string) => g(`translate(${n(x)} ${n(y)}) rotate(${n(a)})`, f(`M0 0Q${n(-l * 0.3)} ${n(-l * 0.5)} 0 ${-l}Q${n(l * 0.34)} ${n(-l * 0.56)} 0 0Z`, col, 6) + raya(`M0 0L0 ${n(-l * 0.8)}M0 ${n(-l * 0.34)}l${n(-l * 0.1)} ${n(-l * 0.1)}M0 ${n(-l * 0.5)}l${n(l * 0.11)} ${n(-l * 0.1)}M0 ${n(-l * 0.66)}l${n(-l * 0.08)} ${n(-l * 0.1)}`, 4));

/* ------------------------------------------------ pelo y sombreros (barbilla en y = 0, se recorren con G) */
const PELO = '#3a2230';
const PELO2 = '#7a4a62';
const mechas = (w: number, h: number, G: number, ks: number[], y0: number, y1: number, col: string, a = 5) => raya(ks.map((k) => `M${n(k * w + G)} ${n(-h * y0)}Q${n(k * w * 0.96 + G * 0.8)} ${n(-h * (y0 + y1) * 0.52)} ${n(k * w * 0.56 + G * 0.4)} ${n(-h * y1)}`).join(''), a, col);
const tazon: Dib = ({w, h, G, L, t, pieza}) => pieza('pl', `M${n(-w * 1.1)} ${n(-h * 0.44)}C${n(-w * 1.26)} ${n(-h * 1.2)} ${n(-w * 0.5)} ${n(-h * 1.25)} 0 ${n(-h * 1.24)}C${n(w * 0.5)} ${n(-h * 1.25)} ${n(w * 1.26)} ${n(-h * 1.2)} ${n(w * 1.1)} ${n(-h * 0.44)}L${n(w * 0.98)} ${n(-h * 0.52)}Q${n(w * 1)} ${n(-h * 0.66)} ${n(w * 0.86 + G * 0.3)} ${n(-h * 0.74)}L${n(w * 0.66 + G)} ${n(-h * 0.69)}L${n(w * 0.52 + G)} ${n(-h * 0.79)}L${n(w * 0.24 + G)} ${n(-h * 0.73)}L${n(w * 0.08 + G)} ${n(-h * 0.82)}L${n(-w * 0.2 + G)} ${n(-h * 0.73)}L${n(-w * 0.36 + G)} ${n(-h * 0.8)}L${n(-w * 0.62 + G)} ${n(-h * 0.69)}L${n(-w * 0.84 + G * 0.3)} ${n(-h * 0.76)}Q${n(-w * 1)} ${n(-h * 0.66)} ${n(-w * 0.98)} ${n(-h * 0.52)}Z`, PELO, L, f(`M${n(-w * 0.78 + G)} ${n(-h * 0.98)}Q${n(-w * 0.5 + G)} ${n(-h * 1.17)} ${n(-w * 0.04 + G)} ${n(-h * 1.17)}Q${n(-w * 0.4 + G)} ${n(-h * 1.08)} ${n(-w * 0.62 + G)} ${n(-h * 0.92)}Z`, PELO2) + mechas(w, h, G, [-0.86, -0.5, -0.32, 0.02, 0.18, 0.44, 0.6, 0.82], 0.8, 1.08, '#5b3448') + mechas(w, h, G, [-0.7, -0.14, 0.32, 0.72], 0.84, 1.14, '#241420'), `M${n(w * 0.5)} ${n(-h * 1.3)}H${w * 2}V0H${n(w * 0.9)}Q${n(w * 0.95)} ${n(-h * 0.9)} ${n(w * 0.5)} ${n(-h * 1.3)}Z`)
  + g(`translate(${n(G * 0.3)} ${n(-h * 1.2)}) rotate(${n(Math.sin(t * 5) * 5)})`, une([[-10, 4, -20, -20, 11], [0, 2, 6, -30, 13], [12, 4, 36, -16, 11]], PELO, L * 0.8) + raya('M2 -4L6 -26M-11 0L-18 -16', 4, PELO2));
const copete: Dib = ({w, h, G, L, pieza}) => pieza('pl', `M${n(-w * 1.07)} ${n(-h * 0.4)}C${n(-w * 1.16)} ${n(-h * 0.86)} ${n(-w * 1.06)} ${n(-h * 1.04)} ${n(-w * 0.8 + G * 0.3)} ${n(-h * 1.1)}C${n(-w * 0.5 + G)} ${n(-h * 1.4)} ${n(w * 0.6 + G)} ${n(-h * 1.46)} ${n(w * 1.24 + G)} ${n(-h * 1.28)}C${n(w * 1.6 + G)} ${n(-h * 1.12)} ${n(w * 1.12 + G * 0.6)} ${n(-h * 0.96)} ${n(w * 0.98)} ${n(-h * 0.96)}Q${n(w * 1.12)} ${n(-h * 0.8)} ${n(w * 1.07)} ${n(-h * 0.4)}L${n(w * 0.95)} ${n(-h * 0.46)}L${n(w * 0.96)} ${n(-h * 0.6)}L${n(w * 0.86 + G * 0.2)} ${n(-h * 0.8)}Q${n(G)} ${n(-h * 0.92)} ${n(-w * 0.86 + G * 0.2)} ${n(-h * 0.8)}L${n(-w * 0.96)} ${n(-h * 0.6)}L${n(-w * 0.95)} ${n(-h * 0.46)}Z`, '#2a1c2c', L, f(`M${n(-w * 0.66 + G)} ${n(-h * 1.08)}Q${n(w * 0.1 + G)} ${n(-h * 1.36)} ${n(w * 0.96 + G)} ${n(-h * 1.27)}Q${n(w * 0.2 + G)} ${n(-h * 1.24)} ${n(-w * 0.4 + G)} ${n(-h * 1.02)}Z`, '#6a4a70') + raya([0, 1, 2, 3, 4, 5].map((i) => `M${n(-w * (0.7 - i * 0.2) + G)} ${n(-h * (0.94 + 0.01 * i))}Q${n(w * (0.1 + i * 0.1) + G)} ${n(-h * (1.22 - i * 0.035))} ${n(w * 1.2 + G)} ${n(-h * (1.22 - i * 0.04))}`).join(''), 4.5, '#4d3654') + raya([0.5, 0.58, 0.66, 0.74].map((y) => `M${n(-w * 1.04)} ${n(-h * y)}l${n(w * 0.12)} -5M${n(w * 1.04)} ${n(-h * y)}l${n(-w * 0.12)} -5`).join(''), 4, '#6a4a70'));
const lados = (c: Ctx, col: string) => [-1, 1].map((k) => (k * c.v > 0.4 ? '' : f(`M${n(k * c.w * 0.8)} ${n(-c.h * 0.96)}L${n(k * (c.w + 9))} ${n(-c.h * 0.86)}L${n(k * (c.w + 7))} ${n(-c.h * 0.44)}L${n(k * c.w * 0.9)} ${n(-c.h * 0.52)}L${n(k * c.w * 0.86)} ${n(-c.h * 0.62)}Z`, col, c.L) + raya([0.56, 0.64, 0.72].map((y) => `M${n(k * (c.w + 4))} ${n(-c.h * y)}l${n(-k * c.w * 0.12)} -8`).join(''), 4, tinta(col, 0.3)))).join('');
const palma: Dib = (c) => { const {w, h, G, L, pieza} = c; const y = -h * 0.86; const pal = '#c08b34'; return lados(c, PELO) + pieza('sa', `M${n(-w * 2.05 + G * 0.3)} ${n(y - 8)}Q${n(G * 0.6)} ${n(y + 38)} ${n(w * 2.05 + G * 0.3)} ${n(y - 8)}Q${n(w * 1.7 + G * 0.3)} ${n(y - 44)} ${n(w * 0.95)} ${n(y - 36)}H${n(-w * 0.95)}Q${n(-w * 1.7 + G * 0.3)} ${n(y - 44)} ${n(-w * 2.05 + G * 0.3)} ${n(y - 8)}Z`, H.palma, L, [0, 1, 2, 3].map((i) => raya(`M${n(-w * 2)} ${n(y - 16 - i * 7)}Q${n(G)} ${n(y + 26 - i * 13)} ${n(w * 2)} ${n(y - 16 - i * 7)}`, 4, i % 2 ? '#fbe3a4' : pal, `stroke-dasharray="${i % 2 ? '14 9' : '9 9'}"`)).join('') + raya(Array.from({length: 17}, (_, i) => { const x = -1.9 + i * 0.2375; return `M${n(x * w)} ${n(y - 40)}l${n(x * 14)} 60`; }).join(''), 3, pal, 'opacity=".55"'))
  + pieza('sc', `M${n(-w * 0.95 + G * 0.2)} ${n(y - 20)}Q${n(-w * 0.92)} ${n(y - 108)} ${n(-w * 0.42)} ${n(y - 128)}Q${n(G * 0.2)} ${n(y - 108)} ${n(w * 0.42)} ${n(y - 128)}Q${n(w * 0.92)} ${n(y - 108)} ${n(w * 0.95 + G * 0.2)} ${n(y - 20)}Q${n(G * 0.6)} ${n(y + 4)} ${n(-w * 0.95 + G * 0.2)} ${n(y - 20)}Z`, H.palma, L, [0, 1, 2, 3].map((i) => raya(`M${n(-w)} ${n(y - 62 - i * 15)}Q${n(G)} ${n(y - 40 - i * 15)} ${n(w)} ${n(y - 62 - i * 15)}`, 4, i % 2 ? '#fbe3a4' : pal, `stroke-dasharray="${i % 2 ? '13 8' : '9 8'}"`)).join('') + `<path d="M${-w} ${n(y - 50)}Q${n(G)} ${n(y - 26)} ${w} ${n(y - 50)}V${n(y + 10)}H${-w}Z" fill="${H.terra}"/>` + raya(`M${-w} ${n(y - 50)}Q${n(G)} ${n(y - 26)} ${w} ${n(y - 50)}`, 5) + Array.from({length: 8}, (_, i) => { const x = -0.86 + i * 0.245; return f(`M${n(x * w + G * 0.6 - 10)} ${n(y - 18 - 10 * x * x)}l10 -12l10 12l-10 12Z`, i % 2 ? H.amar : H.crema); }).join(''), `M${n(w * 0.4)} ${n(y - 146)}H${w * 1.2}V${n(y + 10)}H${n(w * 0.5)}Q${n(w * 0.8)} ${n(y - 60)} ${n(w * 0.4)} ${n(y - 146)}Z`)
  + (c.v > 0.5 ? '' : flor(w * 0.62 + G * 0.5, y - 36, 23, H.rosa, H.amar, 5) + hoja(w * 0.9 + G * 0.5, y - 26, 15, 24, H.verde)); };
const tricornio: Dib = (c) => { const {w, h, G, L, pieza} = c; const y = -h * 0.84; const rizo = (k: number) => (k * c.v > 0.4 ? '' : [0.74, 0.54].map((q) => el(k * (w + 7), -h * q, 21, 15, '#efeae2', 6) + raya(`M${n(k * (w + 7) - 10)} ${n(-h * q)}q0 -9 10 -8q10 2 7 9q-4 6 -10 1`, 4, '#b9b0bf')).join(''));
  return f(`M${n(-w * 0.9 * (c.v > 0 ? 1 : -1))} ${n(-h * 0.36)}l-22 -14l2 34ZM${n(-w * 0.9 * (c.v > 0 ? 1 : -1))} ${n(-h * 0.36)}l20 -16l2 32Z`, '#2d2742', 6) + rizo(-1) + rizo(1) + pluma(-w * 0.9 + G * 0.4, y - 66, -34, 92, H.crema) + pluma(-w * 0.72 + G * 0.4, y - 76, -10, 80, H.terra) + pieza('tr', `M${n(-w * 1.95 + G * 0.4)} ${n(y - 40)}Q${n(-w * 0.9)} ${n(y + 26)} ${n(G)} ${n(y + 10)}Q${n(w * 0.9)} ${n(y + 26)} ${n(w * 1.95 + G * 0.4)} ${n(y - 40)}Q${n(w * 1.2)} ${n(y - 62)} ${n(w * 0.8)} ${n(y - 104)}Q${n(G * 0.5)} ${n(y - 138)} ${n(-w * 0.8)} ${n(y - 104)}Q${n(-w * 1.2)} ${n(y - 62)} ${n(-w * 1.95 + G * 0.4)} ${n(y - 40)}Z`, '#2d2742', L, f(`M${n(-w * 0.7)} ${n(y - 98)}Q${n(G * 0.5)} ${n(y - 126)} ${n(w * 0.5)} ${n(y - 104)}Q${n(G)} ${n(y - 104)} ${n(-w * 0.86)} ${n(y - 74)}Z`, '#4b4368') + raya(`M${n(-w * 1.9 + G * 0.4)} ${n(y - 36)}Q${n(-w * 0.9)} ${n(y + 14)} ${n(G)} ${n(y - 2)}Q${n(w * 0.9)} ${n(y + 14)} ${n(w * 1.9 + G * 0.4)} ${n(y - 36)}`, 13, H.amar) + raya(`M${n(-w * 1.8 + G * 0.4)} ${n(y - 46)}Q${n(-w * 0.9)} ${n(y - 4)} ${n(G)} ${n(y - 18)}Q${n(w * 0.9)} ${n(y - 4)} ${n(w * 1.8 + G * 0.4)} ${n(y - 46)}`, 6, H.amar, 'stroke-dasharray="1 11"')) + raya(`M${n(G)} ${n(y + 8)}L${n(G * 0.7)} ${n(y - 62)}`, 6)
  + g(`translate(${n(w * 0.95 + G * 0.4)} ${n(y - 40)})`, [0, 60, 120, 180, 240, 300].map((a) => `<ellipse cy="-13" rx="8" ry="11" transform="rotate(${a})" fill="${H.terra}" stroke="${INK}" stroke-width="4"/>`).join('') + ci(0, 0, 9, H.crema, 4)); };
const bombin: Dib = (c) => { const {w, h, G, L, pieza} = c; const y = -h * 0.88; return lados(c, '#2a1c2c') + pluma(w * 0.72 + G * 0.3, y - 26, 26, 74, H.turq) + pieza('bo', `M${n(-w * 1.02 + G * 0.2)} ${n(y)}Q${n(-w * 1.06)} ${n(y - 122)} 0 ${n(y - 124)}Q${n(w * 1.06)} ${n(y - 122)} ${n(w * 1.02 + G * 0.2)} ${n(y)}Z`, '#3b2c3f', L, f(`M${n(-w * 0.82)} ${n(y - 40)}Q${n(-w * 0.8)} ${n(y - 106)} ${n(-w * 0.1)} ${n(y - 114)}Q${n(-w * 0.52)} ${n(y - 92)} ${n(-w * 0.54)} ${n(y - 40)}Z`, '#6e5876') + rect(-w * 1.2, y - 44, w * 2.4, 34, H.ocre) + raya(`M${n(-w * 1.2)} ${n(y - 44)}H${n(w * 1.2)}`, 5) + raya(`M${n(-w * 1.2)} ${n(y - 34)}H${n(w * 1.2)}M${n(-w * 1.2)} ${n(y - 20)}H${n(w * 1.2)}`, 4, '#c87a1d'), `M${n(w * 0.3)} ${n(y - 130)}H${w * 1.3}V${n(y + 4)}H${n(w * 0.56)}Q${n(w * 0.8)} ${n(y - 70)} ${n(w * 0.3)} ${n(y - 130)}Z`) + f(`M${n(w * 0.56 + G * 0.3)} ${n(y - 28)}l-18 -14v28ZM${n(w * 0.56 + G * 0.3)} ${n(y - 28)}l18 -14v28Z`, H.ocre, 5)
  + pieza('ba', `M${n(-w * 1.62 + G * 0.3)} ${n(y - 20)}Q${n(-w * 1.5)} ${n(y + 16)} ${n(G * 0.6)} ${n(y + 14)}Q${n(w * 1.5)} ${n(y + 16)} ${n(w * 1.62 + G * 0.3)} ${n(y - 20)}Q${n(w * 1.1)} ${n(y - 2)} ${n(G * 0.6)} ${n(y - 4)}Q${n(-w * 1.1)} ${n(y - 2)} ${n(-w * 1.62 + G * 0.3)} ${n(y - 20)}Z`, '#3b2c3f', L, raya(`M${n(-w * 1.5 + G * 0.3)} ${n(y - 6)}Q${n(-w)} ${n(y + 8)} ${n(G * 0.6)} ${n(y + 6)}Q${n(w)} ${n(y + 8)} ${n(w * 1.5 + G * 0.3)} ${n(y - 6)}`, 3.5, '#8d7596')); };
const boina: Dib = (c) => { const {w, h, G, L, pieza} = c; const y = -h * 0.84; const cuadros = raya([-1.4, -1, -0.6, -0.2, 0.2, 0.6, 1, 1.4].map((k) => `M${n(k * w + G * 0.5 + 20)} ${n(y - 120)}Q${n(k * w * 1.1 + G * 0.6)} ${n(y - 50)} ${n(k * w * 0.8 + G * 0.6)} ${n(y + 20)}`).join('') + [-88, -64, -40, -16].map((q) => `M${n(-w * 1.4)} ${n(y + q + 10)}Q${n(G)} ${n(y + q - 22)} ${n(w * 1.4)} ${n(y + q + 10)}`).join(''), 9, '#8a5529') + raya([-1.2, -0.8, -0.4, 0, 0.4, 0.8, 1.2].map((k) => `M${n(k * w + G * 0.5 + 20)} ${n(y - 120)}Q${n(k * w * 1.1 + G * 0.6)} ${n(y - 50)} ${n(k * w * 0.8 + G * 0.6)} ${n(y + 20)}`).join('') + [-76, -52, -28].map((q) => `M${n(-w * 1.4)} ${n(y + q + 10)}Q${n(G)} ${n(y + q - 22)} ${n(w * 1.4)} ${n(y + q + 10)}`).join(''), 3, H.crema, 'opacity=".75"');
  return lados(c, PELO) + pieza('bn', `M${n(-w * 1.05)} ${n(y + 4)}Q${n(-w * 1.56)} ${n(y - 94)} ${n(-w * 0.3)} ${n(y - 110)}Q${n(w * 1.56)} ${n(y - 104)} ${n(w * 1.05)} ${n(y + 4)}Q${n(G)} ${n(y - 18)} ${n(-w * 1.05)} ${n(y + 4)}Z`, '#b57b44', L, cuadros + raya(`M${n(G * 0.4)} ${n(y - 104)}Q${n(-w * 0.66)} ${n(y - 60)} ${n(-w * 0.7)} ${n(y)}M${n(G * 0.4)} ${n(y - 104)}Q${n(w * 0.66)} ${n(y - 60)} ${n(w * 0.7)} ${n(y)}`, 5), `M${n(w * 0.5)} ${n(y - 130)}H${w * 2}V${n(y + 20)}H${n(w * 0.6)}Q${n(w * 1.1)} ${n(y - 60)} ${n(w * 0.5)} ${n(y - 130)}Z`) + ci(G * 0.4, y - 107, 12, '#7a4a2b', 6) + pieza('bv', `M${n(-w * 0.82 + G)} ${n(y - 4)}Q${n(G)} ${n(y - 38)} ${n(w * 0.82 + G)} ${n(y - 4)}Q${n(w * 0.6 + G * 1.2)} ${n(y + 30)} ${n(G * 1.2)} ${n(y + 25)}Q${n(-w * 0.6 + G * 1.2)} ${n(y + 30)} ${n(-w * 0.82 + G)} ${n(y - 4)}Z`, '#8a5529', L, raya(`M${n(-w * 0.7 + G)} ${n(y + 4)}Q${n(G * 1.2)} ${n(y + 24)} ${n(w * 0.7 + G)} ${n(y + 4)}M${n(-w * 0.7 + G)} ${n(y - 6)}Q${n(G * 1.2)} ${n(y + 13)} ${n(w * 0.7 + G)} ${n(y - 6)}`, 3.5, '#d9a468', PESPUNTE)); };
/** capucha de loco: orejas de burro con cascabeles */
const loco: Dib = ({w, h, G, L, t, pieza}) => { const m = Math.sin(t * 7) * 7; const oreja = (k: number, c: string, c2: string) => g(`translate(${n(k * w * 0.62 + G * 0.3)} ${n(-h * 1.02)}) rotate(${n(k * 30 + m)})`, pieza(`o${k}`, 'M-26 14Q-46 -70 -8 -138Q34 -84 28 14Z', c, L, rombos(-40, 60, -140, 40, 13, 20, c2) + f('M-10 10Q-24 -56 -7 -106Q16 -56 12 10Z', '#f6b7a4', 5) + raya('M0 0Q-6 -50 -4 -84', 4, '#d9806f')) + cascabel(-8, -146, 18)); return oreja(-1, H.verde, '#7cb866') + oreja(1, H.amar, '#ffe08a')
  + pieza('cp', `M${n(-w * 1.16)} ${n(-h * 0.2)}C${n(-w * 1.4)} ${n(-h * 1.24)} ${n(-w * 0.5)} ${n(-h * 1.2)} 0 ${n(-h * 1.2)}C${n(w * 0.5)} ${n(-h * 1.2)} ${n(w * 1.4)} ${n(-h * 1.24)} ${n(w * 1.16)} ${n(-h * 0.2)}L${n(w * 0.92 + G * 0.1)} ${n(-h * 0.2)}Q${n(w * 1.02)} ${n(-h * 0.84)} ${n(G * 0.8)} ${n(-h * 0.88)}Q${n(-w * 1.02)} ${n(-h * 0.84)} ${n(-w * 0.92 + G * 0.1)} ${n(-h * 0.2)}Z`, H.verde, L, rombos(-w * 1.4, G * 0.5, -h * 1.25, 0, 15, 22, '#7cb866') + rect(G * 0.5, -h * 1.4, w * 3, h * 1.6, H.amar) + `<g transform="translate(${n(G * 0.5 + 15)} 0)">${rombos(0, w * 1.6, -h * 1.25, 0, 15, 22, '#ffe08a')}</g>` + raya(`M${n(-w * 1 + G * 0.1)} ${n(-h * 0.2)}Q${n(-w * 1.12)} ${n(-h * 0.92)} ${n(G * 0.8)} ${n(-h * 0.96)}Q${n(w * 1.12)} ${n(-h * 0.92)} ${n(w * 1 + G * 0.1)} ${n(-h * 0.2)}`, 4, INK, PESPUNTE) + raya(`M${n(G * 0.5)} ${n(-h * 1.2)}V${n(-h * 0.88)}`, 6)); };
const capucha: Dib = ({w, h, G, L, pieza}) => pieza('cp', `M${n(-w * 1.2)} ${n(-h * 0.1)}C${n(-w * 1.4)} ${n(-h * 1.1)} ${n(-w * 0.6)} ${n(-h * 1.2)} ${n(w * 0.1)} ${n(-h * 1.28)}L${n(w * 1.3)} ${n(-h * 1.42)}Q${n(w * 1.1)} ${n(-h * 1.1)} ${n(w * 1.12)} ${n(-h * 0.9)}Q${n(w * 1.24)} ${n(-h * 0.5)} ${n(w * 1.2)} ${n(-h * 0.1)}L${n(w * 0.94)} ${n(-h * 0.16)}Q${n(w * 1.02)} ${n(-h * 0.84)} ${n(G * 0.8)} ${n(-h * 0.86)}Q${n(-w * 1.02)} ${n(-h * 0.84)} ${n(-w * 0.94)} ${n(-h * 0.16)}Z`, H.terra, L, raya(Array.from({length: 13}, (_, i) => `M${n(-w * 1.3 + i * w * 0.22)} ${n(-h * 1.4)}l-20 ${n(h * 1.4)}`).join(''), 3, '#ef7f5c', 'stroke-dasharray="9 13"') + raya(`M${n(-w * 1.02)} ${n(-h * 0.14)}Q${n(-w * 1.12)} ${n(-h * 0.92)} ${n(G * 0.8)} ${n(-h * 0.95)}Q${n(w * 1.12)} ${n(-h * 0.92)} ${n(w * 1.02)} ${n(-h * 0.14)}`, 9, H.crema) + raya(`M${n(-w * 1.02)} ${n(-h * 0.14)}Q${n(-w * 1.12)} ${n(-h * 0.92)} ${n(G * 0.8)} ${n(-h * 0.95)}Q${n(w * 1.12)} ${n(-h * 0.92)} ${n(w * 1.02)} ${n(-h * 0.14)}`, 4, INK, 'stroke-dasharray="3 9"') + remiendo(-w * 0.62, -h * 1.03, 34, -20, H.ocre) + raya(`M${n(w * 0.5)} ${n(-h * 1.24)}Q${n(w * 0.8)} ${n(-h * 1.2)} ${n(w * 1.02)} ${n(-h * 1.28)}M${n(w * 0.62)} ${n(-h * 1.1)}Q${n(w * 0.84)} ${n(-h * 1.08)} ${n(w * 1)} ${n(-h * 1.14)}`, 5), `M${n(w * 0.7)} ${n(-h * 1.5)}H${w * 2}V0H${n(w * 1.02)}Q${n(w * 1.1)} ${n(-h * 0.8)} ${n(w * 0.7)} ${n(-h * 1.5)}Z`)
  + une([[-w * 0.34 + G, -h * 0.84, -w * 0.2 + G, -h * 0.74, 10], [-w * 0.1 + G, -h * 0.86, w * 0.02 + G, -h * 0.75, 10], [w * 0.14 + G, -h * 0.86, w * 0.24 + G, -h * 0.76, 10]], PELO, 5);
const joya = (x: number, y: number, r: number, col: string) => ci(x, y, r, col, 4.5) + ci(x - r * 0.3, y - r * 0.35, r * 0.28, '#fff');
const corona: Dib = (c) => { const {w, h, G, L, pieza} = c; const y = -h * 0.84; const dientes = [-1, -0.5, 0, 0.5, 1]; return lados(c, '#1b1524')
  + [[-1.24, -104], [-0.5, -124], [0.5, -124], [1.24, -104]].map(([k, q]) => joya(k * w + G * (Math.abs(k) < 1 ? 0.3 : 0), y + q - 6, 10, '#e9e0cf')).join('')
  + pieza('co', `M${n(-w * 1.06 + G * 0.2)} ${n(y + 6)}L${n(-w * 1.24)} ${n(y - 104)}L${n(-w * 0.62)} ${n(y - 58)}L${n(-w * 0.5 + G * 0.3)} ${n(y - 124)}L${n(G * 0.4)} ${n(y - 66)}L${n(w * 0.5 + G * 0.3)} ${n(y - 124)}L${n(w * 0.62)} ${n(y - 58)}L${n(w * 1.24)} ${n(y - 104)}L${n(w * 1.06 + G * 0.2)} ${n(y + 6)}Q${n(G)} ${n(y + 26)} ${n(-w * 1.06 + G * 0.2)} ${n(y + 6)}Z`, '#e0a02c', L, f(`M${n(-w * 1.2)} ${n(y - 96)}L${n(-w * 0.62)} ${n(y - 52)}L${n(-w * 0.5 + G * 0.3)} ${n(y - 114)}L${n(-w * 0.44 + G * 0.3)} ${n(y - 40)}H${n(-w * 1.06)}Z`, '#ffd06a') + raya(dientes.map((k) => `M${n(k * w * 0.9 + G - 15)} ${n(y - 34)}q15 -26 30 0M${n(k * w * 0.9 + G)} ${n(y - 40)}v-16`).join(''), 5, '#9c5f10') + rect(-w * 1.4, y - 24, w * 2.8, 62, '#b87516') + raya(`M${n(-w * 1.2)} ${n(y - 24)}Q${n(G)} ${n(y - 6)} ${n(w * 1.2)} ${n(y - 24)}`, 5) + raya(`M${n(-w * 1.2)} ${n(y - 17)}Q${n(G)} ${n(y + 2)} ${n(w * 1.2)} ${n(y - 17)}`, 5, '#ffd06a', 'stroke-dasharray="1 9"') + dientes.map((k) => joya(k * w * 0.82 + G, y - 1 + 8 * (1 - k * k), k ? 10 : 13, k ? (Math.abs(k) === 1 ? '#a02a3c' : '#2a7a72') : '#a02a3c')).join(''), `M${n(w * 0.5)} ${n(y - 130)}H${w * 2}V${n(y + 20)}H${n(w * 0.6)}Z`); };
const mitra: Dib = ({w, h, G, L, pieza}) => { const y = -h * 0.82; const vid = (k: number) => raya(`M${n(G * 0.5 + k * 20)} ${n(y - 52)}q${k * 34} -8 ${k * 32} -40q-2 -22 ${-k * 18} -18q${-k * 10} 6 0 14M${n(G * 0.5 + k * 34)} ${n(y - 104)}q${k * 10} -24 ${-k * 12} -46`, 4.5, H.ocre) + hoja(G * 0.5 + k * 56, y - 66, 9, k * 40, H.verde) + ci(G * 0.5 + k * 38, y - 92, 4.5, H.terra) + hoja(G * 0.5 + k * 38, y - 124, 8, k * -60, H.verde);
  return [-1, 1].map((k) => f(`M${n(k * w * 0.86)} ${n(-h * 0.8)}L${n(k * w * 1.22)} ${n(-h * 0.76)}L${n(k * w * 1.42)} ${n(-h * 0.04)}L${n(k * w * 1.06)} ${n(-h * 0.02)}Z`, H.crema, 7) + raya(`M${n(k * w * 1.1)} ${n(-h * 0.2)}L${n(k * w * 1.36)} ${n(-h * 0.21)}M${n(k * w * 1.09)} ${n(-h * 0.13)}L${n(k * w * 1.38)} ${n(-h * 0.14)}`, 5, H.terra) + raya([1.1, 1.2, 1.3, 1.4].map((q) => `M${n(k * w * q)} ${n(-h * 0.03)}v12`).join(''), 5, H.ocre)).join('')
  + f(`M${n(-w * 1.02)} ${n(-h * 0.9)}Q${n(-w * 1.2)} ${n(-h * 0.5)} ${n(-w * 1.0)} ${n(-h * 0.44)}L${n(-w * 0.8)} ${n(-h * 0.8)}ZM${n(w * 1.02)} ${n(-h * 0.9)}Q${n(w * 1.2)} ${n(-h * 0.5)} ${n(w * 1.0)} ${n(-h * 0.44)}L${n(w * 0.8)} ${n(-h * 0.8)}Z`, '#5a3420', L)
  + pieza('mi', `M${n(-w * 1.05 + G * 0.2)} ${n(y + 8)}Q${n(-w * 1.42)} ${n(y - 110)} ${n(G * 0.3)} ${n(y - 218)}Q${n(w * 1.42)} ${n(y - 110)} ${n(w * 1.05 + G * 0.2)} ${n(y + 8)}Q${n(G)} ${n(y - 14)} ${n(-w * 1.05 + G * 0.2)} ${n(y + 8)}Z`, H.crema, L, vid(-1) + vid(1) + rect(-w * 1.6, y - 42, w * 3.2, 62, H.ocre) + rect(G * 0.5 - 16, y - 230, 32, 200, H.ocre) + raya(`M${n(-w * 1.5)} ${n(y - 42)}H${n(G * 0.5 - 16)}V${n(y - 230)}M${n(w * 1.5)} ${n(y - 42)}H${n(G * 0.5 + 16)}V${n(y - 230)}`, 5) + raya(zigzag(-w * 1.4, w * 1.4, y - 8, 12, 13), 4, '#b8701a') + [-0.72, 0, 0.72].map((k) => joya(k * w + G * 0.8, y - 20 + 4 * (1 - k * k), 9, k ? '#2a7a72' : H.terra)).join('') + [-168, -70].map((q) => joya(G * 0.5, y + q, 7, '#2a7a72')).join('') + joya(G * 0.5, y - 118, 15, H.terra), `M${n(w * 0.4)} ${n(y - 230)}H${w * 2}V${n(y + 20)}H${n(w * 0.7)}Q${n(w * 1.0)} ${n(y - 110)} ${n(w * 0.4)} ${n(y - 230)}Z`) + g(`translate(${n(G * 0.3)} ${n(y - 226)})`, raya('M0 8V-20M-11 -8H11', 14) + raya('M0 8V-20M-11 -8H11', 5, H.amar)); };
const tonsura: Dib = ({w, h, G, L}) => { const ks = [-1.02, -0.92, -0.72, 0.72, 0.92, 1.02]; return une(ks.map((k): Raya => [k * w + G * 0.1, -h * (0.5 + (1.02 - Math.abs(k)) * 1.1), k * w + G * 0.1, -h * (0.48 + (1.02 - Math.abs(k)) * 1.1), 34]), '#d8d0de', L) + raya(ks.map((k) => `M${n(k * w + G * 0.1 - 9)} ${n(-h * (0.5 + (1.02 - Math.abs(k)) * 1.1) + 2)}q1 -12 10 -11q9 2 6 10`).join(''), 4.5, '#9d92ab') + raya(`M${n(-w * 0.34 + G * 0.4)} ${n(-h * 0.95)}q14 -8 30 -6`, 7, '#fff', 'opacity=".8"') + raya(`M${n(-w * 0.3 + G)} ${n(-h * 0.8)}q${n(w * 0.3)} -8 ${n(w * 0.6)} 0`, 4, '#c98f62'); };

/* ------------------------------------------------ ropa */
const botones = (T: number, Z: number, x: number, q: number, col: string, r = 8) => Array.from({length: q}, (_, i) => { const y = T + 46 + ((Z - T - 70) * i) / Math.max(1, q - 1); return ci(x, y, r, col, 4) + ci(x - 2.4, y - 2.6, r * 0.26, '#fff'); }).join('');
const pecas: Dib = ({w, h, G}) => [-1, 1].map((k) => [[-9, -4], [4, 2], [-1, -11], [12, -7]].map(([a, b]) => ci(G + k * (w * 0.62 + a), -h * 0.27 + b, 2.8, '#a8623a')).join('')).join('');
const barbilla: Dib = ({w, h, G}) => raya(Array.from({length: 30}, (_, i) => { const x = -0.84 + (i % 10) * 0.187; const y = 0.05 + Math.floor(i / 10) * 0.075 + 0.16 * x * x; return `M${n(x * w + G * 0.5 + (Math.floor(i / 10) % 2) * 6)} ${n(-h * y)}h3`; }).join(''), 4, '#b87f58');
const patilla = (c: Ctx) => raya(`M${n(c.G - c.w * 0.62)} ${n(-c.h * 0.36)}q8 7 20 5M${n(c.G + c.w * 0.62)} ${n(-c.h * 0.36)}q-8 7 -20 5`, 4.5, '#b5774d');
const jeans: Tira = (c, k, w) => raya(largoDe(c, k * w * 0.3, 0.1, 0.86), 3.5, '#9db8d6', PESPUNTE) + raya(cruza(c, 0.52, w * 0.3, 4) + cruza(c, 0.6, w * 0.24, 4), 4.5) + banda(c, 0.9, w * 0.5, 13, '#a9c3dd', 5);
const F: Record<Quien, Ficha> = {
  inocente: {piel: '#d99a68', tronco: [112, 172, 86, 122, 106], cabeza: [98, 160], ropa: H.ocre, pantalon: H.azul, zapato: H.crema, pie: 'tenis', pierna: 52, brazo: 34, manga: [0.88, 48], pelo: tazon, nariz: 'botón', parpado: 0, ceja: PELO, iris: '#8a4b25', diente: 'hueco', cara: pecas,
    mangaDet: (c, k, w) => banda(c, 0.34, w * 0.42, 11, H.terra, 0) + raya(cruza(c, 0.24, w * 0.42) + cruza(c, 0.44, w * 0.42), 4.5, H.crema) + pliegues(c, w, [0.56, 0.66]) + banda(c, 0.95, w * 0.44, 13, '#c9791b', 6) + raya([-0.28, -0.1, 0.1, 0.28].map((o) => { const [a, b] = [junto(c, 0.92, o * w), junto(c, 0.99, o * w)]; return `M${n(a[0])} ${n(a[1])}L${n(b[0])} ${n(b[1])}`; }).join(''), 3.5),
    piernaDet: jeans,
    dentro: ({X, T, Z, Y}) => raya(Array.from({length: 9}, (_, j) => Array.from({length: 15}, (_2, i) => `M${n(-X + i * 22 + (j % 2) * 11)} ${n(T + 10 + j * 20)}l5 6l5 -6`).join('')).join(''), 3.5, '#d98c1e')
      + rect(-X, Y(0.32), X * 2, 40, H.terra) + raya(`M${-X} ${n(Y(0.32))}H${X}M${-X} ${n(Y(0.32) + 40)}H${X}`, 5) + rombos(-X, X, Y(0.32) + 20, Y(0.32) + 30, 13, 13, H.crema) + raya(`M${-X} ${n(Y(0.32) - 10)}H${X}M${-X} ${n(Y(0.32) + 50)}H${X}`, 5, H.turq)
      + raya(zigzag(-X, X, Y(0.76), 14, 14), 8, H.crema) + raya(zigzag(-X, X, Y(0.76) + 12, 14, 14), 5, H.terra)
      + rect(-X, Z - 12, X * 2, 60, '#c9791b') + raya(`M${-X} ${n(Z - 12)}Q0 ${n(Z + 8)} ${X} ${n(Z - 12)}`, 5) + raya(Array.from({length: 17}, (_, i) => `M${n(-X + i * 20)} ${n(Z - 8)}v40`).join(''), 4),
    encima: ({T, pieza}) => pieza('bf2', `M14 ${n(T + 36)}L52 ${n(T + 30)}L66 ${n(T + 118)}L24 ${n(T + 124)}Z`, H.turq, 8, [0, 1, 2].map((i) => raya(`M8 ${n(T + 60 + i * 22)}L70 ${n(T + 52 + i * 22)}`, 8, i % 2 ? H.crema : H.amar)).join('')) + raya([0, 1, 2, 3, 4].map((i) => `M${26 + i * 9.5} ${n(T + 124 - i * 1.4)}l1 15`).join(''), 6) + pieza('bf', `M-86 ${n(T - 2)}Q0 ${n(T + 34)} 86 ${n(T - 2)}Q92 ${n(T + 26)} 62 ${n(T + 40)}Q0 ${n(T + 66)} -62 ${n(T + 40)}Q-92 ${n(T + 26)} -86 ${n(T - 2)}Z`, H.turq, 8, raya([-64, -40, -14, 14, 40, 64].map((x) => `M${x} ${n(T - 6)}q${n(x * 0.14)} 30 ${n(-x * 0.1)} 70`).join(''), 8, H.amar) + raya([-52, 0, 52].map((x) => `M${x} ${n(T - 6)}q${n(x * 0.14)} 30 ${n(-x * 0.1)} 70`).join(''), 5, H.crema))},
  'inocente-colonia': {piel: '#d99a68', tronco: [112, 172, 86, 122, 106], cabeza: [98, 160], ropa: '#fffaf0', pantalon: '#efe3cb', zapato: H.cafe, pie: 'huarache', pierna: 54, brazo: 34, manga: [0.8, 58], pelo: palma, nariz: 'botón', parpado: 0, ceja: PELO, iris: '#8a4b25', diente: 'hueco', cara: pecas,
    mangaDet: (c, k, w) => pliegues(c, w, [0.3, 0.42, 0.55]) + raya(cruza(c, 0.8, w * 0.4), 5, H.terra) + raya(cruza(c, 0.88, w * 0.4), 5, H.turq, 'stroke-dasharray="2 8"') + raya(cruza(c, 0.96, w * 0.42), 5),
    piernaDet: (c, k, w) => pliegues(c, w, [0.4, 0.55]) + banda(c, 0.86, w * 0.5, 12, '#fffaf0', 5) + (k > 0 ? remiendo(enCurva(c, 0.42)[0] + 2, enCurva(c, 0.42)[1], 26, 8, H.turq) : ''),
    dentro: ({X, Y, Z, T}) => raya(`M-104 ${n(T + 70)}q24 18 20 46M-72 ${n(T + 96)}q14 10 10 26M96 ${n(T + 76)}q-20 14 -18 40M34 ${n(T + 100)}q-8 12 2 26M-20 ${n(T + 108)}q8 8 4 18`, 4.5, '#b9ab97') + rect(-X, Y(0.76), X * 2, Z - Y(0.76) + 40, H.terra) + raya(`M${-X} ${n(Y(0.76))}H${X}`, 6) + raya(`M${-X} ${n(Y(0.76) + 9)}H${X}M${-X} ${n(Y(0.76) + 40)}H${X}`, 4, H.amar) + rombos(-X, X, Y(0.76) + 24, Y(0.76) + 32, 15, 11, H.crema),
    encima: ({T, Z, pieza}) => [[-58, 26], [-34, 44], [34, 44], [58, 26]].map(([x, y], i) => hoja(x * 1.22, T + y - 6, 10, x > 0 ? -30 : 30, H.verde) + flor(x, T + y, 13, i % 3 ? H.azul : H.terra)).join('') + raya(`M-26 ${n(T + 6)}L0 ${n(T + 62)}L26 ${n(T + 6)}`, 6) + raya(`M-8 ${n(T + 34)}L10 ${n(T + 24)}M-10 ${n(T + 24)}L8 ${n(T + 34)}M0 ${n(T + 62)}l-10 20M0 ${n(T + 62)}l12 18`, 4.5, H.terra)
      + raya(`M62 ${n(T + 6)}Q20 ${n(T + 110)} -92 ${n(Z - 40)}`, 20) + raya(`M62 ${n(T + 6)}Q20 ${n(T + 110)} -92 ${n(Z - 40)}`, 9, H.ocre) + raya(`M62 ${n(T + 6)}Q20 ${n(T + 110)} -92 ${n(Z - 40)}`, 9, H.vino, 'stroke-dasharray="4 14"')
      + pieza('mo', `M-142 ${n(Z - 46)}H-60L-54 ${n(Z + 30)}H-148Z`, H.ocre, 8, rect(-160, Z - 34, 120, 12, H.vino) + raya(zigzag(-150, -44, Z + 2, 14, 13), 6, H.turq) + rect(-160, Z + 14, 120, 8, H.vino)) + raya([0, 1, 2, 3, 4, 5].map((i) => `M${-143 + i * 17} ${n(Z + 32)}v14`).join(''), 6)},
  'inocente-1900': {piel: '#d99a68', tronco: [112, 172, 86, 122, 106], cabeza: [98, 160], ropa: '#d8e9ee', pantalon: H.cafe, zapato: '#4a3040', pie: 'bota', pierna: 52, brazo: 34, manga: [0.62, 54], pelo: boina, nariz: 'botón', parpado: 0, ceja: PELO, iris: '#8a4b25', diente: 'hueco', cara: pecas,
    mangaDet: (c, k, w) => raya([-0.3, -0.06, 0.18].map((o) => largoDe(c, o * w)).join(''), 4, '#8db7c6') + (k > 0 ? remiendo(enCurva(c, 0.5)[0], enCurva(c, 0.5)[1], 27, 20, H.ocre) : pliegues(c, w, [0.4, 0.54])) + banda(c, 0.94, w * 0.5, 16, '#f4fbfd', 6),
    piernaDet: (c, k, w) => (k < 0 ? remiendo(enCurva(c, 0.46)[0], enCurva(c, 0.46)[1] + 4, 28, -10, H.azul) : pliegues(c, w, [0.44, 0.56])) + banda(c, 0.86, w * 0.5, 13, '#a06a40', 5),
    dentro: ({X, T, Z}) => raya([-108, -84, -60, -36, -12, 12, 36, 60, 84, 108].map((x) => `M${x} ${n(T - 20)}V${n(Z + 30)}`).join(''), 6, '#9cc3d1') + raya([-100, -76, -52, -28, -4, 20, 44, 68, 92].map((x) => `M${x} ${n(T - 20)}V${n(Z + 30)}`).join(''), 2.5, H.terra) + raya(`M0 ${n(T + 10)}V${n(Z)}`, 5) + raya(`M-54 ${n(T - 10)}L-62 ${n(Z + 20)}M54 ${n(T - 10)}L62 ${n(Z + 20)}`, 27) + raya(`M-54 ${n(T - 10)}L-62 ${n(Z + 20)}M54 ${n(T - 10)}L62 ${n(Z + 20)}`, 16, H.terra) + raya(`M-54 ${n(T - 10)}L-62 ${n(Z + 20)}M54 ${n(T - 10)}L62 ${n(Z + 20)}`, 4, H.amar, PESPUNTE) + `<path d="M${-X} ${n(Z - 20)}H${X}V${n(Z + 40)}H${-X}Z" fill="${H.cafe}"/>` + raya(`M${-X} ${n(Z - 20)}H${X}`, 6) + [-62, 62].map((x) => `<rect x="${x - 15}" y="${n(Z - 44)}" width="30" height="22" rx="4" fill="${H.amar}" stroke="${INK}" stroke-width="5"/>` + ci(x, Z - 6, 6, H.amar, 4)).join(''),
    encima: ({T, Z}) => botones(T + 34, Z - 6, 0, 3, H.crema, 7) + f(`M-88 ${n(T + 2)}Q0 ${n(T + 34)} 88 ${n(T + 2)}L22 ${n(T + 52)}L-22 ${n(T + 52)}Z`, H.vino, 8) + f(`M-4 ${n(T + 46)}L-40 ${n(T + 88)}L-16 ${n(T + 92)}ZM4 ${n(T + 46)}L30 ${n(T + 94)}L44 ${n(T + 80)}Z`, H.vino, 7) + ci(0, T + 46, 14, H.vino, 7) + [[-54, 18], [-30, 30], [30, 30], [54, 18], [-24, 78], [30, 78]].map(([x, y]) => ci(x, T + y, 4.5, H.crema)).join('')},
  'inocente-medio': {piel: '#d99a68', tronco: [112, 172, 86, 122, 112], cabeza: [98, 160], ropa: '#c39a62', pantalon: '#a5afbd', zapato: H.cafe, pie: 'bota', pierna: 46, brazo: 34, manga: [0.9, 50], pelo: capucha, nariz: 'botón', parpado: 0, ceja: PELO, iris: '#8a4b25', diente: 'hueco', cara: pecas,
    mangaDet: (c, k, w) => pliegues(c, w, [0.36, 0.48, 0.6]) + banda(c, 0.93, w * 0.46, 13, H.terra, 6) + raya(cruza(c, 0.93, w * 0.4), 4, H.crema, 'stroke-dasharray="4 7"') + (k < 0 ? remiendo(enCurva(c, 0.28)[0], enCurva(c, 0.28)[1], 24, 30, H.verde) : ''),
    piernaDet: (c, k, w) => raya([0.42, 0.58, 0.74].map((u) => { const [a, b, d, e] = [junto(c, u, -w * 0.46), junto(c, u + 0.14, w * 0.46), junto(c, u, w * 0.46), junto(c, u + 0.14, -w * 0.46)]; return `M${n(a[0])} ${n(a[1])}L${n(b[0])} ${n(b[1])}M${n(d[0])} ${n(d[1])}L${n(e[0])} ${n(e[1])}`; }).join(''), 6, '#6d4526'),
    dentro: ({X, Y, T, Z}) => raya(Array.from({length: 8}, (_, j) => `M${-X} ${n(T + 14 + j * 24)}H${X}`).join(''), 3, '#a87d45', 'stroke-dasharray="8 14"') + raya(Array.from({length: 7}, (_, j) => `M${-X + 11} ${n(T + 26 + j * 24)}H${X}`).join(''), 3, '#dcb986', 'stroke-dasharray="8 14"') + remiendo(-70, Y(0.46), 38, -12, H.azul) + remiendo(78, Y(0.52), 30, 14, H.vino) + rect(-X, Y(0.68), X * 2, 20, '#e6cf9d') + raya(`M${-X} ${n(Y(0.68))}H${X}M${-X} ${n(Y(0.68) + 20)}H${X}`, 5) + raya(Array.from({length: 18}, (_, i) => `M${n(-X + i * 18)} ${n(Y(0.68) + 18)}l10 -16`).join(''), 4) + raya(Array.from({length: 14}, (_, i) => `M${n(-X + 8 + i * 24)} ${n(Z + 4)}v10`).join(''), 4, '#7a5a2c'),
    encima: ({T, Y, pieza}) => pieza('bo', `M40 ${n(Y(0.68) + 14)}Q18 ${n(Y(0.68) + 64)} 56 ${n(Y(0.68) + 66)}Q96 ${n(Y(0.68) + 64)} 74 ${n(Y(0.68) + 14)}Z`, H.cafe, 7, raya(`M36 ${n(Y(0.68) + 28)}H80`, 5, H.amar) + raya(`M48 ${n(Y(0.68) + 34)}q-4 14 4 24M66 ${n(Y(0.68) + 34)}q4 14 -4 24`, 4)) + raya(`M-20 ${n(Y(0.68) + 12)}q-10 24 -2 44M-20 ${n(Y(0.68) + 12)}q8 18 6 36`, 10) + raya(`M-20 ${n(Y(0.68) + 12)}q-10 24 -2 44M-20 ${n(Y(0.68) + 12)}q8 18 6 36`, 4, '#e6cf9d')
      + pieza('es', `M-108 ${n(T + 34)}Q-60 ${n(T - 22)} 0 ${n(T - 14)}Q60 ${n(T - 22)} 108 ${n(T + 34)}L74 ${n(T + 60)}L46 ${n(T + 38)}L16 ${n(T + 68)}L-16 ${n(T + 40)}L-50 ${n(T + 64)}Z`, H.terra, 8, raya(`M-104 ${n(T + 24)}L-52 ${n(T + 52)}L-18 ${n(T + 28)}L16 ${n(T + 54)}L46 ${n(T + 26)}L74 ${n(T + 48)}L106 ${n(T + 22)}`, 5, H.crema, PESPUNTE)) + ci(0, T + 12, 9, H.amar, 5)},
  bromista: {piel: '#f0bd8c', tronco: [236, 214, 92, 74, 66], cabeza: [68, 160], ropa: H.terra, pantalon: '#33506e', zapato: H.crema, pie: 'tenis', pierna: 40, brazo: 28, manga: [0.9, 42], mangaCol: H.crema, pelo: copete, bigote: '#2a1c2c', nariz: 'larga', parpado: 0.3, ceja: '#2a1c2c', iris: '#4f8a3c', diente: 'oro', cara: barbilla, extra: patilla,
    mangaDet: (c, k, w) => pliegues(c, w, [0.4, 0.5, 0.6]) + raya(cruza(c, 0.76, w * 0.42), 6, H.terra) + raya(cruza(c, 0.84, w * 0.42), 6, H.turq) + banda(c, 0.96, w * 0.44, 14, '#a83a20', 6),
    piernaDet: jeans,
    dentro: ({T, Z, X, Y}) => f(`M-30 ${n(T - 30)}H30L22 ${n(Z + 30)}H-22Z`, H.turq) + [[-12, 0.2], [14, 0.3], [-6, 0.46], [13, 0.6], [-13, 0.7], [8, 0.82]].map(([x, k], i) => flor(x, Y(k), 9, i % 2 ? H.crema : H.amar, H.terra)).join('') + raya(`M0 ${n(T + 30)}V${n(Z + 20)}`, 4)
      + raya(`M-30 ${n(T - 10)}L-22 ${n(Z + 20)}M30 ${n(T - 10)}L22 ${n(Z + 20)}`, 13) + raya(`M-30 ${n(T - 10)}L-22 ${n(Z + 20)}M30 ${n(T - 10)}L22 ${n(Z + 20)}`, 5, H.lata, 'stroke-dasharray="3 6"')
      + raya(`M-86 ${n(T + 46)}Q-70 ${n(T + 74)} -76 ${n(T + 110)}M80 ${n(T + 60)}Q66 ${n(T + 80)} 70 ${n(T + 112)}`, 4.5) + [-1, 1].map((k) => raya(`M${k * 34} ${n(Y(0.62))}L${k * 62} ${n(Y(0.76))}`, 14) + raya(`M${k * 34} ${n(Y(0.62))}L${k * 62} ${n(Y(0.76))}`, 4, H.crema)).join('')
      + rect(-X, Y(0.87), X * 2, 60, '#a83a20') + raya(`M${-X} ${n(Y(0.87))}H${X}`, 5) + raya(Array.from({length: 15}, (_, i) => `M${-70 + i * 10} ${n(Y(0.87) + 4)}v34`).join(''), 3.5) + raya(`M${-X} ${n(Y(0.93))}H${X}`, 5, H.crema),
    encima: ({T}) => raya(`M-22 ${n(T + 6)}Q0 ${n(T + 82)} 22 ${n(T + 6)}`, 10) + raya(`M-22 ${n(T + 6)}Q0 ${n(T + 82)} 22 ${n(T + 6)}`, 4.5, H.amar) + ci(0, T + 48, 10, H.amar, 5) + f(`M-30 ${n(T - 16)}L-72 ${n(T - 4)}L-52 ${n(T + 50)}L-26 ${n(T + 34)}ZM30 ${n(T - 16)}L72 ${n(T - 4)}L52 ${n(T + 50)}L26 ${n(T + 34)}Z`, '#a83a20', 7) + raya(`M-62 ${n(T + 2)}L-49 ${n(T + 40)}M62 ${n(T + 2)}L49 ${n(T + 40)}`, 3.5, H.crema, PESPUNTE)
      + g(`translate(52 ${n(T + 86)}) rotate(6)`, ci(0, 0, 19, H.amar, 5) + ci(-6, -4, 3, INK) + ci(7, -4, 3, INK) + raya('M-9 4Q0 14 10 4', 4)) + g(`translate(-54 ${n(T + 88)}) rotate(-8)`, f('M0 -17L5 -5L18 -4L8 5L11 18L0 11L-11 18L-8 5L-18 -4L-5 -5Z', H.crema, 5))},
  'bromista-colonia': {piel: '#f0bd8c', tronco: [236, 214, 94, 78, 92], cabeza: [68, 160], ropa: H.azul, pantalon: '#d8b25c', media: '#fffaf0', zapato: '#2d2742', pie: 'hebilla', pierna: 40, brazo: 28, manga: [0.84, 46], pelo: tricornio, bigote: '#2a1c2c', nariz: 'larga', parpado: 0.3, ceja: '#2a1c2c', iris: '#4f8a3c', diente: 'oro', cara: (c) => ci(c.G + c.w * 0.66, -c.h * 0.36, 4.5, INK), extra: patilla,
    mangaDet: (c, k, w) => pliegues(c, w, [0.38, 0.5]) + banda(c, 0.86, w * 0.56, 30, H.ocre, 6) + raya(cruza(c, 0.76, w * 0.52), 4, H.crema) + [-0.3, 0, 0.3].map((o) => { const [x, y] = junto(c, 0.88, o * w); return ci(x, y, 5, H.amar, 3.5); }).join('') + raya([-0.4, -0.2, 0, 0.2, 0.4].map((o) => { const [x, y] = junto(c, 1, o * w); return `M${n(x)} ${n(y)}q3 9 -2 14`; }).join(''), 6, '#fffaf0'),
    piernaDet: (c, k, w) => pliegues(c, w * 1.2, [0.2, 0.32]) + raya(largoDe(c, k * w * 0.4, 0.66, 0.9), 4, H.ocre) + banda(c, 0.53, w * 0.62, 9, H.terra, 5) + f(`M${n(junto(c, 0.53, 0)[0] + k * 16)} ${n(junto(c, 0.53, 0)[1] + 2)}l${k * 18} -10l-2 20Z`, H.terra, 5),
    dentro: ({T, Z, X}) => f(`M-36 ${n(T - 30)}H36L44 ${n(Z + 34)}H-44Z`, H.ocre) + [-1, 1].map((k) => raya(`M${k * 20} ${n(T + 60)}q${k * 14} 18 0 36q${-k * 14} 18 0 36q${k * 14} 18 ${k * 4} 36q${-k * 10} 16 ${k * 2} 30`, 4, H.verde) + [70, 106, 142, 178].map((y, i) => flor(k * (i % 2 ? 17 : 27), T + y, 8, i % 2 ? H.crema : H.terra, H.amar)).join('')).join('')
      + raya(`M-38 ${n(T - 10)}L-46 ${n(Z + 30)}M38 ${n(T - 10)}L46 ${n(Z + 30)}`, 17) + raya(`M-38 ${n(T - 10)}L-46 ${n(Z + 30)}M38 ${n(T - 10)}L46 ${n(Z + 30)}`, 9, H.amar) + raya(`M-38 ${n(T - 10)}L-46 ${n(Z + 30)}M38 ${n(T - 10)}L46 ${n(Z + 30)}`, 3.5, '#b8701a', 'stroke-dasharray="3 8"') + raya([72, 104, 136].map((y) => `M-50 ${n(T + y)}h-22M50 ${n(T + y)}h22`).join(''), 6, H.amar) + [72, 104, 136].map((y) => ci(-74, T + y, 5, H.amar, 3.5) + ci(74, T + y, 5, H.amar, 3.5)).join('')
      + [-1, 1].map((k) => f(`M${k * 50} ${n(Z - 44)}L${k * 96} ${n(Z - 50)}L${k * 98} ${n(Z - 22)}L${k * 74} ${n(Z - 16)}L${k * 52} ${n(Z - 20)}Z`, tinta(H.azul, 0.14), 5)).join('') + raya(`M${-X} ${n(Z + 4)}H${X}`, 6, H.amar) + botones(T + 26, Z, 0, 5, H.crema, 6.5),
    encima: ({T}) => f(`M-24 ${n(T - 6)}Q0 ${n(T + 8)} 24 ${n(T - 6)}L34 ${n(T + 30)}Q24 ${n(T + 36)} 26 ${n(T + 52)}Q14 ${n(T + 62)} 6 ${n(T + 52)}Q-4 ${n(T + 66)} -14 ${n(T + 52)}Q-24 ${n(T + 58)} -28 ${n(T + 46)}Q-26 ${n(T + 36)} -34 ${n(T + 28)}Z`, '#fffaf0', 7) + raya(`M-12 ${n(T + 14)}L-15 ${n(T + 42)}M0 ${n(T + 16)}V${n(T + 46)}M12 ${n(T + 14)}L15 ${n(T + 42)}`, 4, '#a99cab') + joya(0, T + 12, 8, H.terra),
    atras: ({Z, wc}) => f(`M${-wc + 4} ${n(Z - 60)}L${-wc - 34} ${n(Z + 86)}L-6 ${n(Z + 70)}L6 ${n(Z + 70)}L${wc + 34} ${n(Z + 86)}L${wc - 4} ${n(Z - 60)}Z`, '#224a86', 8) + raya(`M${-wc - 24} ${n(Z + 72)}L-12 ${n(Z + 57)}M${wc + 24} ${n(Z + 72)}L12 ${n(Z + 57)}`, 6, H.amar)},
  'bromista-1900': {piel: '#f0bd8c', tronco: [236, 214, 86, 72, 66], cabeza: [68, 160], ropa: H.vino, pantalon: '#4b4157', zapato: '#2d2742', pie: 'botin', pierna: 40, brazo: 28, manga: [0.86, 44], mangaCol: '#fffaf0', pelo: bombin, bigote: '#2a1c2c', nariz: 'larga', parpado: 0.3, ceja: '#2a1c2c', iris: '#4f8a3c', diente: 'oro', cara: barbilla, extra: patilla,
    mangaDet: (c, k, w) => raya([-0.3, -0.1, 0.1, 0.3].map((o) => largoDe(c, o * w)).join(''), 2.5, '#d9b9a8') + banda(c, 0.36, w * 0.48, 10, H.terra, 5) + pliegues(c, w, [0.5, 0.6, 0.7]) + banda(c, 0.95, w * 0.44, 15, '#fff', 6) + ci(...junto(c, 0.95, k * w * 0.2), 5, H.amar, 3.5),
    piernaDet: (c, k, w) => raya([-0.32, -0.08, 0.16].map((o) => largoDe(c, o * w, 0.05, 0.94)).join(''), 3, '#8a7d99') + pliegues(c, w, [0.52, 0.6]),
    dentro: ({T, Z, X}) => Array.from({length: 7}, (_, j) => Array.from({length: 7}, (_2, i) => { const [x, y] = [-90 + i * 30 + (j % 2) * 15, T + 20 + j * 32]; return f(`M${x} ${n(y - 9)}Q${x + 2} ${n(y - 2)} ${x + 8} ${n(y)}Q${x + 2} ${n(y + 2)} ${x} ${n(y + 9)}Q${x - 2} ${n(y + 2)} ${x - 8} ${n(y)}Q${x - 2} ${n(y - 2)} ${x} ${n(y - 9)}Z`, '#b8475a'); }).join('')).join('')
      + f(`M-42 ${n(T - 30)}H42L0 ${n(T + 88)}Z`, '#fffaf0', 6) + raya(`M-8 ${n(T + 50)}v14M8 ${n(T + 50)}v14`, 3, '#d9b9a8') + f(`M-42 ${n(T - 12)}L-62 ${n(T + 34)}L-40 ${n(T + 44)}L0 ${n(T + 96)}L-6 ${n(T + 70)}ZM42 ${n(T - 12)}L62 ${n(T + 34)}L40 ${n(T + 44)}L0 ${n(T + 96)}L6 ${n(T + 70)}Z`, '#6e1d30', 6) + raya(`M0 ${n(T + 96)}V${n(Z + 20)}`, 5) + rect(-60, T + 150, 40, 10, '#6e1d30', `stroke="${INK}" stroke-width="5"`) + rect(22, T + 150, 40, 10, '#6e1d30', `stroke="${INK}" stroke-width="5"`) + f(`M34 ${n(T + 92)}l8 -20l8 12l8 -14l6 24Z`, H.crema, 5) + rect(28, T + 90, 38, 9, '#6e1d30', `stroke="${INK}" stroke-width="5"`) + raya(`M${-X} ${n(Z - 2)}H${X}`, 4, H.amar, PESPUNTE),
    encima: ({T, Z}) => botones(T + 72, Z + 4, 0, 4, H.amar, 7) + raya(`M4 ${n(T + 142)}Q-18 ${n(T + 184)} -40 ${n(T + 156)}`, 10) + raya(`M4 ${n(T + 142)}Q-18 ${n(T + 184)} -40 ${n(T + 156)}`, 4.5, H.amar, 'stroke-dasharray="6 5"') + ci(-40, T + 166, 13, H.amar, 5) + ci(-40, T + 166, 7, '#fff') + raya(`M-40 ${n(T + 166)}v-5M-40 ${n(T + 166)}h4`, 2.5) + f(`M0 ${n(T + 14)}L-40 ${n(T - 10)}V${n(T + 38)}ZM0 ${n(T + 14)}L40 ${n(T - 10)}V${n(T + 38)}Z`, H.turq, 7) + [[-30, 4], [-28, 24], [-18, 14], [30, 4], [28, 24], [18, 14]].map(([x, y]) => ci(x, T + y, 3.4, H.crema)).join('') + `<rect x="-10" y="${n(T + 3)}" width="20" height="22" rx="6" fill="${H.turq}" stroke="${INK}" stroke-width="6"/>`},
  'bromista-loco': {piel: '#f0bd8c', tronco: [236, 214, 86, 80, 84], cabeza: [68, 160], ropa: H.amar, pantalon: H.verde, zapato: H.terra, pie: 'punta', pierna: 40, brazo: 28, manga: [0.9, 46], mangaCol: H.verde, pelo: loco, bigote: '#2a1c2c', nariz: 'larga', parpado: 0.3, ceja: '#2a1c2c', iris: '#4f8a3c', diente: 'oro', extra: patilla,
    mangaDet: (c, k, w) => raya([0.16, 0.36, 0.56, 0.76].map((u) => cruza(c, u, w * 0.42)).join(''), 13, H.amar) + pliegues(c, w, [0.46, 0.66]) + banda(c, 0.95, w * 0.46, 13, H.terra, 6) + cascabel(...junto(c, 0.98, k * w * 0.62), 9, 4),
    piernaDet: (c, k, w) => raya([0.16, 0.3, 0.44, 0.58, 0.72, 0.86].map((u) => cruza(c, u, w * 0.4)).join(''), 12, k > 0 ? H.amar : H.crema),
    dentro: ({T, Z, X}) => rect(-X, T - 40, X, Z - T + 90, H.verde) + rombos(-X + 14, -4, T - 20, Z + 50, 19, 28, '#7cb866') + raya(Array.from({length: 5}, (_, i) => `M${-X} ${n(T + 8 + i * 56)}L0 ${n(T + 8 + i * 56 + X * 1.47)}M0 ${n(T - 110 + i * 56)}L${-X} ${n(T - 110 + i * 56 + X * 1.47)}`).join(''), 3, '#3f7030') + rombos(20, X, T - 20, Z + 50, 19, 28, H.ocre) + rect(-4, T - 40, 8, 400, INK) + rect(-X, Z - 40, X * 2, 20, H.terra) + raya(`M${-X} ${n(Z - 40)}H${X}M${-X} ${n(Z - 20)}H${X}`, 5) + raya(`M${-X} ${n(Z - 30)}H${X}`, 4, H.amar, PESPUNTE),
    encima: ({T, Z}) => f(`M-96 ${n(T + 52)}L-84 ${n(T - 6)}Q0 ${n(T + 26)} 84 ${n(T - 6)}L96 ${n(T + 52)}L58 ${n(T + 30)}L32 ${n(T + 72)}L0 ${n(T + 40)}L-32 ${n(T + 72)}L-58 ${n(T + 30)}Z`, H.terra, 8) + raya(`M-86 ${n(T + 32)}L-58 ${n(T + 16)}L-32 ${n(T + 52)}L0 ${n(T + 26)}L32 ${n(T + 52)}L58 ${n(T + 16)}L86 ${n(T + 32)}`, 4, H.crema, PESPUNTE) + cascabel(-96, T + 58, 12, 5) + cascabel(-32, T + 80, 12, 5) + cascabel(32, T + 80, 12, 5) + cascabel(96, T + 58, 12, 5) + `<rect x="-17" y="${n(Z - 46)}" width="34" height="32" rx="5" fill="${H.amar}" stroke="${INK}" stroke-width="6"/>` + raya(`M-6 ${n(Z - 30)}h14`, 5),
    atras: ({Z, wc}) => f(`M${-wc} ${n(Z - 30)}L${-wc - 14} ${n(Z + 40)}L-52 ${n(Z + 22)}L-30 ${n(Z + 62)}L0 ${n(Z + 24)}L30 ${n(Z + 62)}L52 ${n(Z + 22)}L${wc + 14} ${n(Z + 40)}L${wc} ${n(Z - 30)}Z`, H.terra, 8) + cascabel(-30, Z + 68, 9, 4) + cascabel(30, Z + 68, 9, 4) + cascabel(-wc - 14, Z + 46, 9, 4) + cascabel(wc + 14, Z + 46, 9, 4)},
  herodes: {piel: '#a8744f', tronco: [40, 400, 150, 176, 214], cabeza: [92, 168], ropa: '#7a1f38', pantalon: INK, zapato: '#3b1a2c', pie: 'zapato', pierna: 50, brazo: 40, manga: [0.8, 84], tunica: true, pelo: corona, nariz: 'larga', parpado: 0.5, ceja: '#1b1524', iris: '#c98a2a', boca: -0.6,
    cara: ({w, h, G}) => raya(`M${n(G - w * 0.3)} ${n(-h * 0.76)}q${n(w * 0.3)} -7 ${n(w * 0.6)} 0M${n(G - 7)} ${n(-h * 0.64)}v-13M${n(G + 7)} ${n(-h * 0.64)}v-13`, 4.5, '#754a2e') + raya(`M${n(G - w * 0.66)} ${n(-h * 0.36)}q18 12 34 4M${n(G + w * 0.66)} ${n(-h * 0.36)}q-18 12 -34 4`, 5, '#754a2e'),
    mangaDet: (c, k, w) => pliegues(c, w, [0.34, 0.46, 0.58]) + banda(c, 0.9, w * 0.5, 26, '#d9a441', 7) + raya(cruza(c, 0.9, w * 0.46), 6, '#7a1f38', 'stroke-dasharray="1 13"') + raya([-0.4, -0.2, 0, 0.2, 0.4].map((o) => { const [x, y] = junto(c, 1.02, o * w); return `M${n(x)} ${n(y)}v14`; }).join(''), 6, '#d9a441'),
    dentro: ({T, Z, X}) => Array.from({length: 8}, (_, j) => Array.from({length: 11}, (_2, i) => { const [x, y] = [-210 + i * 42 + (j % 2) * 21, T + 60 + j * 46]; return raya(`M${x - 10} ${n(y)}q10 -14 20 0q-10 14 -20 0M${x} ${n(y - 16)}v7M${x} ${n(y + 9)}v7`, 4, '#a83a55'); }).join('')).join('') + f(`M-46 ${n(T - 40)}H46L76 ${n(Z + 60)}H-76Z`, '#d9a441') + raya(`M-46 ${n(T - 20)}L-76 ${n(Z + 40)}M46 ${n(T - 20)}L76 ${n(Z + 40)}`, 7) + raya(Array.from({length: 6}, (_, i) => `M-60 ${n(T + 110 + i * 50)}l30 20l30 -20l30 20l30 -20`).join(''), 6, '#7a1f38') + Array.from({length: 5}, (_, i) => joya(0, T + 142 + i * 50, 9, i % 2 ? '#2a7a72' : '#a02a3c')).join('') + raya(`M-150 ${n(T + 130)}Q-128 ${n(T + 260)} -160 ${n(Z - 30)}M-112 ${n(T + 180)}Q-100 ${n(T + 270)} -118 ${n(Z - 34)}M150 ${n(T + 130)}Q128 ${n(T + 260)} 160 ${n(Z - 30)}M112 ${n(T + 180)}Q100 ${n(T + 270)} 118 ${n(Z - 34)}`, 5) + rect(-X, Z - 30, X * 2, 70, '#d9a441') + raya(`M${-X} ${n(Z - 30)}Q0 ${n(Z - 4)} ${X} ${n(Z - 30)}`, 6) + raya(zigzag(-X, X, Z + 2, 14, 15), 5, '#7a1f38'),
    encima: ({T, Z}) => raya(Array.from({length: 21}, (_, i) => { const x = -200 + i * 20; return `M${x} ${n(Z + 4 + 12 * (1 - (x / 200) ** 2))}v16`; }).join(''), 8) + raya(Array.from({length: 21}, (_, i) => { const x = -200 + i * 20; return `M${x} ${n(Z + 4 + 12 * (1 - (x / 200) ** 2))}v14`; }).join(''), 4, '#ffd06a') + f(`M-164 ${n(T + 64)}Q-120 ${n(T - 30)} 0 ${n(T - 24)}Q120 ${n(T - 30)} 164 ${n(T + 64)}Q140 ${n(T + 84)} 116 ${n(T + 66)}Q92 ${n(T + 92)} 66 ${n(T + 74)}Q40 ${n(T + 108)} 0 ${n(T + 100)}Q-40 ${n(T + 108)} -66 ${n(T + 74)}Q-92 ${n(T + 92)} -116 ${n(T + 66)}Q-140 ${n(T + 84)} -164 ${n(T + 64)}Z`, '#efe7d8', 9) + [[-136, 46], [-104, 18], [-92, 58], [-58, 34], [58, 34], [92, 58], [104, 18], [136, 46]].map(([x, y]) => f(`M${x} ${n(T + y - 10)}l6 14l-6 8l-6 -8Z`, INK)).join('') + raya(`M-96 ${n(T + 40)}Q0 ${n(T + 190)} 96 ${n(T + 40)}`, 17) + raya(`M-96 ${n(T + 40)}Q0 ${n(T + 190)} 96 ${n(T + 40)}`, 8, '#e0a02c', 'stroke-dasharray="11 5"') + joya(0, T + 124, 20, '#a02a3c')},
  obispillo: {piel: '#d99a68', tronco: [34, 200, 74, 104, 128], cabeza: [82, 134], ropa: '#fffaf0', pantalon: INK, zapato: H.cafe, pie: 'zapato', pierna: 34, brazo: 28, manga: [0.8, 56], mangaCol: '#fffaf0', tunica: true, pelo: mitra, nariz: 'botón', parpado: 0, ceja: '#5a3420', iris: '#2c5fa8', diente: 'hueco', cara: pecas,
    mangaDet: (c, k, w) => pliegues(c, w, [0.34, 0.48, 0.6]) + banda(c, 0.92, w * 0.5, 16, H.ocre, 6) + raya(cruza(c, 0.92, w * 0.44), 5, H.terra, 'stroke-dasharray="1 11"'),
    dentro: ({X, T, Z}) => raya([-20, -7, 7, 20].map((x) => `M${x} ${n(T + 70)}Q${n(x * 1.6)} ${n((T + Z) / 2)} ${n(x * 1.5)} ${n(Z - 34)}`).join(''), 4, '#c9bda6') + rect(-X, Z - 30, X * 2, 70, '#fff') + raya(`M${-X} ${n(Z - 30)}H${X}`, 5) + Array.from({length: 12}, (_, i) => ci(-X + 12 + i * 28, Z - 8, 9, '#efe3cb', 3.5) + ci(-X + 12 + i * 28, Z - 8, 3, INK)).join(''),
    encima: ({T, Z, wc, pieza}) => [-1, 1].map((k) => pieza(`ca${k}`, `M${k * 30} ${n(T - 8)}Q${k * 96} ${n(T + 10)} ${k * (wc + 16)} ${n(Z - 16)}L${k * 44} ${n(Z - 2)}Q${k * 34} ${n(T + 90)} ${k * 10} ${n(T + 30)}Z`, H.terra, 8, Array.from({length: 9}, (_, i) => { const [x, y] = [k * (54 + (i % 3) * 32), T + 56 + Math.floor(i / 3) * 40 + (i % 3) * 8]; return raya(`M${n(x - 8)} ${n(y)}H${n(x + 8)}M${n(x)} ${n(y - 8)}V${n(y + 8)}`, 5, H.ocre); }).join('') + raya(`M${k * 14} ${n(T + 24)}Q${k * 42} ${n(T + 90)} ${k * 52} ${n(Z)}`, 24, H.ocre) + raya(`M${k * 22} ${n(T + 34)}Q${k * 46} ${n(T + 90)} ${k * 54} ${n(Z)}`, 5, H.vino, 'stroke-dasharray="2 12"') + raya(`M${k * 40} ${n(Z - 22)}L${k * (wc + 20)} ${n(Z - 34)}`, 7, H.ocre))).join('') + ci(0, T + 22, 17, H.amar, 6) + ci(0, T + 22, 8, H.terra, 4) + raya(`M0 ${n(T + 40)}V${n(T + 66)}`, 5) + g(`translate(0 ${n(T + 80)})`, raya('M0 -14V18M-11 -4H11', 15) + raya('M0 -14V18M-11 -4H11', 6, H.amar))},
  canonigo: {piel: '#f0bd8c', tronco: [30, 250, 92, 140, 150], cabeza: [84, 138], ropa: '#3d3350', pantalon: INK, zapato: '#2d2742', pie: 'zapato', pierna: 34, brazo: 32, manga: [0.84, 60], tunica: true, pelo: tonsura, nariz: 'larga', parpado: 0.1, ceja: '#cfc6d6', iris: '#5b7fa8',
    cara: ({w, h, G}) => raya(`M${n(G - w * 0.3)} ${n(-h * 0.1)}q-10 8 -8 18M${n(G + w * 0.3)} ${n(-h * 0.1)}q10 8 8 18M${n(G - w * 0.78)} ${n(-h * 0.44)}l-10 -5M${n(G - w * 0.78)} ${n(-h * 0.38)}l-10 3M${n(G + w * 0.78)} ${n(-h * 0.44)}l10 -5M${n(G + w * 0.78)} ${n(-h * 0.38)}l10 3`, 4.5, '#c98f62'),
    extra: ({w, h, G}) => { const o = w * 0.4; return [-1, 1].map((k) => `<circle cx="${n(G + k * o)}" cy="${n(-h * 0.48)}" r="29" fill="#fff" fill-opacity=".2" stroke="${INK}" stroke-width="10"/><circle cx="${n(G + k * o)}" cy="${n(-h * 0.48)}" r="29" fill="none" stroke="${H.amar}" stroke-width="4"/>`).join('') + raya(`M${n(G - o + 28)} ${n(-h * 0.5)}q${n(o - 28)} -8 ${n(2 * o - 56)} 0`, 7); },
    mangaDet: (c, k, w) => pliegues(c, w, [0.34, 0.48, 0.6]) + banda(c, 0.94, w * 0.48, 15, H.vino, 6) + [-0.24, 0.1].map((o) => { const [x, y] = junto(c, 0.94, o * w); return ci(x, y, 4.5, H.amar, 3); }).join(''),
    dentro: ({X, Y, T, Z}) => raya(`M-92 ${n(T + 120)}Q-84 ${n(T + 190)} -104 ${n(Z)}M92 ${n(T + 120)}Q84 ${n(T + 190)} 104 ${n(Z)}M-50 ${n(Y(0.72))}Q-46 ${n(Y(0.86))} -56 ${n(Z)}M50 ${n(Y(0.72))}Q46 ${n(Y(0.86))} 56 ${n(Z)}`, 5, '#7b6d95') + raya(`M0 ${n(T + 80)}V${n(Z + 20)}`, 5) + rect(-X, Y(0.6), X * 2, 26, H.vino) + raya(`M${-X} ${n(Y(0.6))}H${X}M${-X} ${n(Y(0.6) + 26)}H${X}`, 5) + rect(-X, Z - 6, X * 2, 40, H.vino) + raya(`M${-X} ${n(Z - 6)}H${X}`, 5),
    encima: ({T, Y, Z}) => botones(T + 66, Z - 6, 0, 6, H.vino, 7) + f(`M-104 ${n(T + 66)}Q-70 ${n(T - 16)} 0 ${n(T - 12)}Q70 ${n(T - 16)} 104 ${n(T + 66)}Q84 ${n(T + 88)} 66 ${n(T + 76)}Q46 ${n(T + 100)} 22 ${n(T + 86)}Q0 ${n(T + 104)} -22 ${n(T + 86)}Q-46 ${n(T + 100)} -66 ${n(T + 76)}Q-84 ${n(T + 88)} -104 ${n(T + 66)}Z`, '#fffaf0', 8) + raya([[-76, 42], [-50, 62], [-40, 26], [-14, 68], [14, 68], [40, 26], [50, 62], [76, 42], [0, 40]].map(([x, y]) => `M${x - 6} ${n(T + y)}l6 8l6 -8`).join(''), 4, '#a99cab') + f(`M${-52} ${n(Y(0.6) + 20)}l-12 74l34 -4l-2 -70Z`, H.vino, 6) + raya(`M-62 ${n(Y(0.6) + 84)}l28 -4`, 5, H.amar)
      + raya(`M-44 ${n(T + 54)}Q0 ${n(T + 190)} 44 ${n(T + 54)}`, 15) + raya(`M-44 ${n(T + 54)}Q0 ${n(T + 190)} 44 ${n(T + 54)}`, 8, H.palma, 'stroke-dasharray="1 11"') + g(`translate(0 ${n(T + 142)})`, raya('M0 -14V22M-13 -3H13', 17) + raya('M0 -14V22M-13 -3H13', 7, H.palma))},
};

/** zapatos con suela, agujetas, hebilla o polaina */
function zapato(pieza: Ctx['pieza'], k: number, q: Ficha, L: number, t: number) {
  const id = `z${k}`;
  const col = q.zapato;
  const luz = tinta(col, 0.28);
  if (q.pie === 'huarache') return pieza(id, 'M-26 0V-22Q-20 -36 0 -34Q30 -34 54 -14Q60 -6 58 0Z', q.piel, L, raya('M-10 -42L24 0M16 -42L-16 0M36 -32L32 0M-24 -18H10', 13) + raya('M-10 -42L24 0M16 -42L-16 0M36 -32L32 0M-24 -18H10', 7, col) + rect(-40, -8, 120, 12, tinta(col, -0.3)) + raya('M46 -14v5M54 -12v4', 3.5)) + ci(3, -23, 5, H.amar, 3);
  if (q.pie === 'tenis') return pieza(id, 'M-30 0V-34Q-28 -54 -4 -50Q16 -52 26 -36Q60 -30 62 -8V0Z', col, L, f('M30 -40H70V-8H34Q28 -24 30 -40Z', '#fff', 5) + f('M-34 -30Q-10 -22 4 -10H-34Z', H.terra, 4.5) + rect(-40, -12, 120, 16, '#fff') + raya('M-40 -12H80', 5) + raya('M-40 -5H80', 3.5, H.terra) + raya('M2 -44L18 -36M8 -34L24 -28', 9) + raya('M2 -44L18 -36M8 -34L24 -28', 4, '#fff'));
  if (q.pie === 'hebilla') return pieza(id, 'M-28 0V-32Q-24 -46 0 -42Q16 -42 28 -28Q66 -24 68 -6V0Z', col, L, raya('M34 -20Q50 -18 58 -10', 5, luz) + rect(-40, -8, 120, 12, H.vino) + raya('M-40 -8H80', 4)) + `<rect x="-1" y="-40" width="30" height="24" rx="4" fill="${H.amar}" stroke="${INK}" stroke-width="5"/><rect x="7" y="-33" width="14" height="10" rx="2" fill="${col}" stroke="${INK}" stroke-width="3.5"/>`;
  if (q.pie === 'botin') return pieza(id, 'M-28 0V-46Q-24 -56 4 -54Q18 -50 28 -30Q66 -24 68 -6V0Z', H.crema, L, f('M34 -40H80V0H26Q24 -20 34 -30Z', col, 5) + raya('M46 -18Q56 -16 60 -10', 5, luz) + rect(-40, -8, 120, 12, INK) + f('M-34 -26H-16V-6H-34Z', col, 5) + raya('M-20 -30Q0 -14 26 -14', 3.5, '#b9ab97', PESPUNTE)) + [[2, -44], [8, -34], [14, -24]].map(([x, y]) => ci(x, y, 4, INK)).join('');
  if (q.pie === 'bota') return pieza(id, 'M-30 0V-50Q-26 -62 6 -60Q20 -56 26 -34Q62 -30 64 -6V0Z', col, L, f('M34 -40H76V0H32Q26 -18 34 -34Z', tinta(col, 0.14), 4.5) + rect(-40, -10, 120, 14, tinta(col, -0.45)) + raya('M-40 -10H80', 4) + raya('M42 -20Q54 -18 58 -12', 4.5, luz) + raya('M-34 -48Q-10 -42 14 -52', 4, luz, PESPUNTE)) + raya('M4 -46L20 -40M8 -36L24 -30M4 -40L22 -46', 4, H.palma);
  if (q.pie === 'punta') return pieza(id, 'M-28 0V-34Q-24 -48 2 -46Q20 -44 34 -26Q58 -16 74 -30Q84 -44 70 -48Q92 -58 96 -34Q96 -4 60 0Z', col, L, rect(-40, -7, 160, 10, tinta(col, -0.4)) + raya('M-32 -34Q-8 -22 14 -42', 5, H.amar) + raya('M34 -14Q54 -8 70 -16', 4.5, luz)) + g(`rotate(${n(Math.sin(t * 9) * 10)} 70 -48)`, cascabel(68, -54, 10, 4.5));
  return pieza(id, 'M-28 0V-32Q-24 -46 0 -42Q16 -42 28 -28Q66 -24 68 -6V0Z', col, L, raya('M36 -20Q52 -17 58 -10', 5, luz) + rect(-40, -8, 120, 12, INK));
}

/** `trae` = objetos en cada mano, dibujados desde el centro de la mano */
export function muneco(uid: string, t: number, quien: Quien, p: PoseH, trae: {izq?: string; der?: string; cabeza?: string} = {}): string {
  const q = F[quien];
  const u = `${uid}${quien.replace(/\W/g, '')}`;
  const pieza = piezas(u);
  const L = 9;
  const resp = Math.sin(t * 2.4 + quien.length) * 3 + p.risa * Math.abs(Math.sin(t * 15)) * 11;
  const [hc, ht, wh, wp, wc] = q.tronco;
  const T = -hc - ht - resp;
  const Z = -hc + 14;
  const M = (T + Z) / 2 + 20;
  const Y = (k: number) => T + (Z - T) * k;
  const X = Math.max(wh, wp, wc) + 40;
  const [w, h] = q.cabeza;
  const v = cl(p.giro, -1, 1);
  const G = v * w * 0.4;
  const ctx: Ctx = {u, w, h, G, v, T, Z, X, wh, wc, wp, L, t, Y, pieza};
  const osc = tinta(q.piel, -0.26);

  /* piernas: caminan solas cuando el personaje se mueve */
  const fase = p.x / 62;
  const pie = (k: number) => {
    const a = Math.max(0, Math.sin(fase * Math.PI + (k > 0 ? Math.PI : 0))) * 34;
    const dx = Math.cos(fase * Math.PI + (k > 0 ? Math.PI : 0)) * (a > 0.5 || Math.abs(Math.sin(fase * Math.PI)) > 0.02 ? 16 : 0);
    const sep = q.tunica ? wc * 0.42 : Math.max(34, wc * 0.56);
    const c: P2[] = [[k * sep * 0.8, Z - 20], [k * (sep + 6) + dx * 0.4, -hc * 0.5 - a * 0.5], [k * sep + dx, -38 - a]];
    const corta: P2[] = [c[0], [(c[0][0] + c[1][0]) / 2, (c[0][1] + c[1][1]) / 2], enCurva(c, 0.55)];
    return (q.tunica ? '' : (q.media ? tubo(c, q.pierna * 0.74, q.media, L) + tubo(corta, q.pierna * 1.3, q.pantalon, L) : tubo(c, q.pierna, q.pantalon, L)) + (q.piernaDet?.(c, k, q.pierna) ?? '')) + g(`translate(${n(k * sep + dx)} ${n(-a)}) scale(${k} 1)`, zapato(pieza, k, q, L, t));
  };

  const brazo = (k: number) => {
    const m = k < 0 ? p.izq : p.der;
    const s: P2 = [k * (wh - 14), T + 40];
    const [dx, dy] = [m[0] - s[0], m[1] - s[1]];
    const largo = Math.hypot(dx, dy) || 1;
    const abre = k < 0 ? p.codoI : p.codoD;
    const c: P2[] = [s, [(s[0] + m[0]) / 2 + (k * abre * Math.abs(dy)) / largo, (s[1] + m[1]) / 2 + (abre * Math.abs(dx)) / largo + abre * 0.4], m];
    const [q1, an] = q.manga;
    const corte: P2[] = [c[0], [c[0][0] + (c[1][0] - c[0][0]) * q1, c[0][1] + (c[1][1] - c[0][1]) * q1], enCurva(c, q1)];
    const ob = (k < 0 ? trae.izq : trae.der) ?? '';
    return tubo(c, q.brazo, q.piel, L) + (ob ? g(`translate(${n(m[0])} ${n(m[1])})`, ob) : '') + mano2(m[0], m[1], ob ? 0 : final(c), k, k < 0 ? p.tipoI : p.tipoD, q.piel, L * 0.8, 1.12) + tubo(corte, an, q.mangaCol ?? q.ropa, L) + (q.mangaDet?.(corte, k, an) ?? '');
  };

  const tronco = pieza('t', `M${-wh} ${n(T + 10)}Q0 ${n(T - 32)} ${wh} ${n(T + 10)}Q${n(wp * 1.14)} ${n(M)} ${wc} ${n(Z)}Q0 ${n(Z + 26)} ${-wc} ${n(Z)}Q${n(-wp * 1.14)} ${n(M)} ${-wh} ${n(T + 10)}Z`, q.ropa, L, (q.dentro?.(ctx) ?? '') + f(`M${-wh - 6} ${n(T)}Q${n(-wp * 1.18)} ${n(M)} ${-wc - 6} ${n(Z)}L${n(-wc * 0.84)} ${n(Z)}Q${n(-wp * 0.98)} ${n(M)} ${n(-wh * 0.84)} ${n(T)}Z`, '#fff', 0, 'opacity=".3"'), `M${n(wh * 0.5)} ${n(T - 30)}H${X}V${n(Z + 30)}H${n(-wc * 0.2)}Q${n(wp * 0.7)} ${n(Z - 20)} ${n(wp * 0.74)} ${n(M)}Z`);

  /* cabeza */
  const E = -h * 0.5;
  const ancho = (k: number) => 1 - Math.max(0, k * v) * 0.26;
  const xo = (k: number) => G + k * w * 0.42 * (1 - Math.abs(v) * 0.16);
  const chico = quien.startsWith('inocente') || quien === 'obispillo';
  const R = chico ? 30 : 23;
  const lid = Math.max(p.ojos, q.parpado * (1 - cl(p.cejas) * 0.9));
  const cerrado = p.ojos > 0.85 || Math.abs(((t * 1.05 + ({i: 2.18, b: 2.84, h: 3.28}[quien[0]] ?? 1.3)) % 3.4) - 2) < 0.07;
  const forma = `M0 ${-h}C${n(w * 1.04)} ${-h} ${n(w * 1.1)} ${n(-h * 0.62)} ${w} ${n(-h * 0.34)}Q${n(w * 0.88)} 3 0 5Q${n(-w * 0.88)} 3 ${-w} ${n(-h * 0.34)}C${n(-w * 1.1)} ${n(-h * 0.62)} ${n(-w * 1.04)} ${-h} 0 ${-h}Z`;
  const oreja = (k: number) => (k * v > 0.35 ? '' : el(k * (w + 6) - v * 8, -h * 0.4, 18, 24, q.piel, L) + el(k * (w + 6) - v * 8 + k * 2, -h * 0.39, 9, 14, osc) + raya(`M${n(k * (w + 6) - v * 8 - k * 4)} ${n(-h * 0.47)}q${k * 14} 2 ${k * 8} 20q${-k * 4} 6 ${-k * 8} 2`, 4));
  const ojos = [-1, 1].map((k) => {
    const [cx, a] = [xo(k), ancho(k)];
    if (cerrado) return raya(`M${n(cx - R * 0.8 * a)} ${n(E)}q${n(R * 0.8 * a)} ${p.risa > 0.3 || p.sonrisa > 0.8 ? -R * 0.7 : R * 0.5} ${n(R * 1.6 * a)} 0`, 8) + raya(`M${n(cx + k * R * 0.8 * a)} ${n(E)}l${k * 8} ${p.risa > 0.3 || p.sonrisa > 0.8 ? 6 : -5}`, 5);
    const yl = -R + 2 * R * lid;
    const pr = R * 0.6;
    const [ix, iy] = [cl(p.mira[0], -1, 1) * R * 0.38 + v * 3, cl(p.mira[1], -1, 1) * R * 0.36];
    return `<clipPath id="${u}o${k}"><circle r="${R}"/></clipPath>` + g(`translate(${n(cx)} ${n(E)}) scale(${n(a * 100) / 100} 1)`, ci(0, 0, R, '#fff', L * 0.8) + `<g clip-path="url(#${u}o${k})">${ci(ix, iy, pr, q.iris, 4)}${ci(ix, iy + pr * 0.36, pr * 0.62, tinta(q.iris, 0.35))}${ci(ix, iy, pr * 0.54, INK)}${ci(ix + pr * 0.34, iy - pr * 0.38, pr * 0.3, '#fff')}${ci(ix - pr * 0.36, iy + pr * 0.4, pr * 0.15, '#fff')}${rect(-R, -R - 4, R * 2, 11, INK, 'opacity=".16"')}${lid > 0.02 ? f(`M${-R - 4} ${-R - 6}H${R + 4}V${n(yl - k * p.enojo * 9)}L${-R - 4} ${n(yl + k * p.enojo * 9)}Z`, tinta(q.piel, -0.1)) + raya(`M${-R} ${n(yl + k * p.enojo * 8)}L${R} ${n(yl - k * p.enojo * 8)}`, 7) : ''}</g><circle r="${R}" fill="none" stroke="${INK}" stroke-width="${n(L * 0.8)}"/>` + (chico ? raya(`M${k * R * 0.84} ${n(-R * 0.6)}l${k * 9} -7M${k * R} ${n(-R * 0.2)}l${k * 10} -3`, 4.5) : raya(`M${n(-R * 0.6)} ${n(R + 7)}q${n(R * 0.6)} 7 ${n(R * 1.2)} 0`, 4, osc)));
  }).join('');
  const alta = E - R - 13 - p.cejas * 13;
  const cejas = [-1, 1].map((k) => { const [x, y, s] = [xo(k), alta + (q.nariz === 'larga' && k > 0 ? -5 : 0), k * p.enojo * 11]; const a = 21 * ancho(k); return f(`M${n(x - a)} ${n(y + s + 6)}Q${n(x - a * 0.2)} ${n(y - 17)} ${n(x + a)} ${n(y - s + (k > 0 ? 5 : -2))}Q${n(x)} ${n(y + 1)} ${n(x - a)} ${n(y + s + 6)}Z`, q.ceja, 5.5) + raya(`M${n(x - a * 0.4)} ${n(y - 4 + s * 0.4)}l5 -5M${n(x + a * 0.1)} ${n(y - 6)}l5 -4`, 3, tinta(q.ceja, 0.35)); }).join('');
  const by = -h * (q.bigote ? 0.13 : 0.16);
  const bx = G * 1.04;
  const mw = w * (0.3 + 0.12 * p.abre + 0.08 * Math.max(0, p.sonrisa)) * (1 - Math.abs(v) * 0.14);
  const sm = (p.sonrisa + (q.boca ?? 0)) * 15;
  const dientes = rect(bx - w, by - 28, w * 2, 28 + 4, '#fff') + raya([-0.66, -0.33, 0, 0.33, 0.66].map((k) => `M${n(bx + k * mw)} ${n(by - 20)}v${22}`).join(''), 2.5, '#b9b0bf') + raya(`M${n(bx - w)} ${n(by + 4)}H${n(bx + w)}`, 3.5) + (q.diente === 'oro' ? rect(bx + mw * 0.34, by - 24, mw * 0.32, 27, H.amar, `stroke="${INK}" stroke-width="3"`) : q.diente === 'hueco' ? rect(bx - mw * 0.08, by - 24, mw * 0.22, 27, '#6b1a30') : '');
  const comisura = p.sonrisa > 0.3 ? raya(`M${n(bx - mw - 5)} ${n(by - 14 - sm * 0.5)}q-7 7 -2 14M${n(bx + mw + 5)} ${n(by - 14 - sm * 0.5)}q7 7 2 14`, 4.5) : '';
  const boca = (p.abre < 0.12 ? raya(`M${n(bx - mw)} ${n(by - sm * 0.6)}Q${n(bx)} ${n(by + sm)} ${n(bx + mw)} ${n(by - sm * 0.6)}`, 7.5) + raya(`M${n(bx - 9)} ${n(by + sm * 0.4 + 13)}q9 5 18 0`, 4, osc)
    : pieza('b', `M${n(bx - mw)} ${n(by - 7 - sm * 0.5)}Q${n(bx)} ${n(by - 7 + sm * 0.4)} ${n(bx + mw)} ${n(by - 7 - sm * 0.5)}Q${n(bx + mw * 0.9)} ${n(by + 34 * p.abre)} ${n(bx)} ${n(by + 36 * p.abre)}Q${n(bx - mw * 0.9)} ${n(by + 34 * p.abre)} ${n(bx - mw)} ${n(by - 7 - sm * 0.5)}Z`, '#6b1a30', 6, el(bx, by + 38 * p.abre, mw * 0.66, 14, '#ff8f8a') + raya(`M${n(bx)} ${n(by + 30 * p.abre)}v10`, 3, '#c95f62') + (p.sonrisa > 0 ? dientes : ''))) + (q.bigote ? '' : comisura);
  const nariz = q.nariz === 'botón' ? el(G * 1.25, -h * 0.33, 14, 11, '#c47a4a', 6) + el(G * 1.25 - 4, -h * 0.33 - 4, 4, 2.6, '#f3c49a') : pieza('n', `M${n(G * 1.1 - 8)} ${n(-h * 0.5)}Q${n(G * 1.3 - 24)} ${n(-h * 0.28)} ${n(G * 1.35 - 17)} ${n(-h * 0.24)}Q${n(G * 1.35)} ${n(-h * 0.15)} ${n(G * 1.35 + 18)} ${n(-h * 0.24)}Q${n(G * 1.3 + 24)} ${n(-h * 0.28)} ${n(G * 1.1 + 8)} ${n(-h * 0.5)}`, q.piel, 7, el(G * 1.35, -h * 0.215, 22, 13, '#e58a72', 0) + raya(`M${n(G * 1.2 - 5)} ${n(-h * 0.42)}L${n(G * 1.32 - 8)} ${n(-h * 0.29)}`, 5, tinta(q.piel, 0.5)) + raya(`M${n(G * 1.35 - 9)} ${n(-h * 0.2)}q3 -5 6 -1M${n(G * 1.35 + 5)} ${n(-h * 0.2)}q3 -5 6 -1`, 4));
  const mb = Math.sin(t * 9) * 3 * p.risa + p.sonrisa * 4;
  const bigote = q.bigote ? g(`translate(${n(bx)} ${n(-h * 0.2)}) scale(${n(w / 70)})`, f(`M0 -4C-22 -18 -58 -2 ${-74} ${n(-22 - mb)}C-70 ${n(-44 - mb)} -98 ${n(-46 - mb)} -96 ${n(-22 - mb)}C-94 14 -52 22 -26 15Q-8 11 0 5Q8 11 26 15C52 22 94 14 96 ${n(-22 - mb)}C98 ${n(-46 - mb)} 70 ${n(-44 - mb)} 74 ${n(-22 - mb)}C58 -2 22 -18 0 -4Z`, q.bigote, 7) + raya([-1, 1].map((k) => `M${k * 10} 1Q${k * 40} 3 ${k * 76} ${n(-11 - mb)}M${k * 14} 8Q${k * 44} 11 ${k * 72} ${n(-1 - mb * 0.6)}M${k * 20} -5Q${k * 40} -4 ${k * 62} ${n(-10 - mb * 0.5)}`).join(''), 3.5, '#76587c')) : '';
  const barba = quien === 'herodes' ? pieza('r', `M${n(-w * 1.02)} ${n(-h * 0.46)}Q${n(-w * 0.7 + G)} ${n(-h * 0.2)} ${n(-w * 0.46 + G)} ${n(-h * 0.26)}Q${n(G)} ${n(-h * 0.36)} ${n(w * 0.46 + G)} ${n(-h * 0.26)}Q${n(w * 0.7 + G)} ${n(-h * 0.2)} ${n(w * 1.02)} ${n(-h * 0.46)}L${n(w * 0.9)} ${n(h * 0.34)}Q${n(w * 0.78)} ${n(h * 0.46)} ${n(w * 0.62)} ${n(h * 0.38)}Q${n(w * 0.46)} ${n(h * 0.52)} ${n(w * 0.28)} ${n(h * 0.43)}Q${n(G * 0.4)} ${n(h * 0.58)} ${n(-w * 0.28)} ${n(h * 0.43)}Q${n(-w * 0.46)} ${n(h * 0.52)} ${n(-w * 0.62)} ${n(h * 0.38)}Q${n(-w * 0.78)} ${n(h * 0.46)} ${n(-w * 0.9)} ${n(h * 0.34)}Z`, '#1b1524', L, raya(Array.from({length: 6}, (_, j) => Array.from({length: 7}, (_2, i) => `M${n(-w * 0.9 + i * w * 0.28 + (j % 2) * w * 0.14)} ${n(-h * 0.14 + j * 17)}q-6 -9 4 -10q10 2 5 9`).join('')).join(''), 4, '#5b4668')) + [-0.62, 0, 0.62].map((k) => `<rect x="${n(k * w - 11)}" y="${n(h * (k ? 0.27 : 0.36))}" width="22" height="11" rx="4" fill="#e0a02c" stroke="${INK}" stroke-width="4.5"/>`).join('') : '';
  const cara = pieza('c', forma, q.piel, L, (q.cara?.(ctx) ?? '') + [-1, 1].map((k) => el(G + k * w * 0.7, -h * 0.26, 16, 10, '#f0705a', 0)).join('').replace(/fill=/g, 'opacity=".5" fill=') + raya([-1, 1].map((k) => `M${n(G + k * w * 0.7 - 7)} ${n(-h * 0.24)}l5 -7M${n(G + k * w * 0.7 + 2)} ${n(-h * 0.24)}l5 -7`).join(''), 3, '#d9604c') + f(`M${-w - 6} ${n(-h * 0.8)}Q${n(-w * 1.1)} ${n(-h * 0.2)} ${n(-w * 0.4)} 6Q${n(-w * 0.86)} ${n(-h * 0.16)} ${n(-w * 0.86)} ${n(-h * 0.8)}Z`, '#fff', 0, 'opacity=".28"'), `M${n(w * 0.42)} ${-h - 10}H${w * 2}V20H${n(-w * 0.2)}Q${n(w * 0.74)} ${n(-h * 0.1)} ${n(w * 0.42)} ${-h - 10}Z`);
  const hy = q.tronco[1] > 390 ? 4 : 10;
  const cab = g(`translate(${n(p.inclina * 0.4)} ${n(T - hy)}) rotate(${n(p.ladea + Math.sin(t * 15) * 2.4 * p.risa)})`, `<rect x="-24" y="-18" width="48" height="44" fill="${tinta(q.piel, -0.14)}" stroke="${INK}" stroke-width="${L}"/>` + (quien === 'bromista-loco' || quien === 'inocente-medio' ? '' : oreja(-1) + oreja(1)) + cara + ojos + (quien === 'herodes' ? barba : '') + boca + nariz + bigote + q.pelo(ctx) + cejas + (q.extra?.(ctx) ?? '') + (trae.cabeza ? g(`translate(${n(G * 0.3)} ${n(-h * 1.2)})`, trae.cabeza) : ''));

  const e = 1 - p.aplasta * 0.22;
  return g(`translate(${n(p.x)} ${n(p.y)}) rotate(${n(p.inclina)}) scale(${n((1 + p.aplasta * 0.16) * 1000) / 1000} ${n(e * 1000) / 1000})`, (q.atras?.(ctx) ?? '') + pie(-1) + pie(1) + tronco + (q.encima?.(ctx) ?? '') + (quien === 'herodes' ? brazo(-1) + cab + brazo(1) : cab + brazo(-1) + brazo(1)));
}

/* ------------------------------------------------ la Palomita: el personaje del dicho */
export interface PoseP {
  x: number;
  y: number;
  k: number;
  /** 0 alas cerradas, 1 volando */
  vuela: number;
  giro: number;
  ladea: number;
  mira: P2;
  abre: number;
  /** triste: párpados caídos y cabeza baja */
  pena: number;
  aplasta: number;
}
export const PALOMA: PoseP = {x: 0, y: 0, k: 1, vuela: 0, giro: 0, ladea: 0, mira: [0, 0], abre: 0, pena: 0, aplasta: 0};
/** patas en y = 0; mide unos 230 */
export function palomita(uid: string, t: number, p: PoseP, pico = ''): string {
  const u = `${uid}pal`;
  const pieza = piezas(u);
  const L = 9;
  const G = cl(p.giro, -1, 1) * 24;
  const alea = Math.sin(t * 23);
  const B = '#fffdf6';
  const escamas = (x0: number, y0: number, col: number, fil: number, a: number, b: number, c: string) => raya(Array.from({length: fil}, (_, j) => Array.from({length: col}, (_2, i) => `M${n(x0 + i * a * 2 + (j % 2) * a)} ${n(y0 + j * b)}q${n(a)} ${n(b * 1.1)} ${n(a * 2)} 0`).join('')).join(''), 3.5, c);
  const ala = (k: number) => {
    const an = p.vuela > 0.02 ? k * (-(38 + 46 * alea) * p.vuela) : 0;
    return g(`translate(${n(k * 62)} -128) rotate(${n(an)}) scale(${k} 1)`, p.vuela > 0.3
      ? pieza(`a${k}`, 'M-14 22Q10 -62 122 -84Q136 -80 126 -66Q148 -62 138 -46Q152 -36 136 -26Q142 -10 122 -8Q122 8 102 8Q96 24 78 22Q64 40 40 34Q12 42 -14 22Z', B, L, f('M20 60L40 -8Q90 -34 160 -60V60Z', '#d5e0e6') + raya('M44 24Q70 -6 118 -30M58 26Q84 6 128 -10M36 14Q66 -26 116 -54', 5, H.lata2) + escamas(-10, -34, 5, 4, 9, 13, '#c3d0d8') + raya('M30 -44Q50 -14 30 20', 8, H.turq))
      : pieza(`a${k}`, 'M-10 -18Q46 -16 44 40Q42 82 10 102Q14 88 2 88Q6 74 -6 70Q-20 30 -10 -18Z', B, L, f('M-20 44Q20 54 60 30V110H-20Z', '#d5e0e6') + escamas(-16, -12, 5, 4, 8, 12, '#c3d0d8') + raya('M-14 40Q16 52 46 32', 7, H.turq) + raya('M4 58L8 84M18 56L20 80M31 50L30 68', 5, H.lata2)));
  };
  const cy = -176 + p.pena * 16;
  const ojo = (k: number) => {
    const x = G + k * 25;
    const cerrado = Math.abs(((t * 0.9 + 1) % 3) - 2) < 0.07;
    if (cerrado) return raya(`M${n(x - 13)} ${n(cy)}q13 9 26 0`, 6.5);
    const [ix, iy] = [x + p.mira[0] * 7 + p.giro * 2, cy + p.mira[1] * 7 + p.pena * 4];
    return ci(x, cy, 20, '#fff', 7) + ci(ix, iy, 12, '#e8762e', 3.5) + ci(ix, iy, 6.5, INK) + ci(ix + 4, iy - 5, 3.6, '#fff') + ci(ix - 4, iy + 5, 1.8, '#fff')
      + (p.pena > 0.05 ? f(`M${n(x - (k < 0 ? 18 : 23))} ${n(cy - 25)}H${n(x + (k > 0 ? 18 : 23))}V${n(cy - 20 + 18 * p.pena - k * -7 * p.pena)}L${n(x - (k < 0 ? 18 : 23))} ${n(cy - 20 + 18 * p.pena + k * -7 * p.pena)}Z`, B) + raya(`M${n(x - 20)} ${n(cy - 20 + 18 * p.pena + k * -6 * p.pena)}L${n(x + 20)} ${n(cy - 20 + 18 * p.pena - k * -6 * p.pena)}`, 6) : raya(`M${n(x + k * 17)} ${n(cy - 14)}l${k * 8} -6M${n(x + k * 21)} ${n(cy - 4)}l${k * 8} -2`, 4));
  };
  const piquito = pieza('pi', `M${n(G * 1.3 - 16)} ${n(cy + 16)}Q${n(G * 1.3)} ${n(cy + 4)} ${n(G * 1.3 + 16)} ${n(cy + 16)}L${n(G * 1.4)} ${n(cy + 40)}Z`, H.ocre, 6, f(`M${n(G * 1.3)} ${n(cy)}h30v44h-30Z`, '#d17f1c') + el(G * 1.3 - 5, cy + 13, 7, 4, '#fff3d6')) + ci(G * 1.3 - 5, cy + 19, 1.8, INK) + ci(G * 1.3 + 5, cy + 19, 1.8, INK) + (p.abre > 0.1 ? f(`M${n(G * 1.3 - 10)} ${n(cy + 30)}L${n(G * 1.4)} ${n(cy + 34 + 22 * p.abre)}L${n(G * 1.3 + 10)} ${n(cy + 30)}Z`, H.terra, 6) : '');
  const cuerpo = pieza('cu', 'M0 -232C44 -232 58 -200 58 -172C58 -150 92 -128 92 -78C92 -30 52 -14 0 -14C-52 -14 -92 -30 -92 -78C-92 -128 -58 -150 -58 -172C-58 -200 -44 -232 0 -232Z', B, L, f('M-100 -146Q0 -92 100 -146V-128Q0 -74 -100 -128Z', '#b9dcd6') + f('M-100 -132Q0 -78 100 -132V-120Q0 -64 -100 -120Z', '#e9c3d2') + el(0, -40, 58, 34, '#e6eef0') + escamas(-56, -86, 6, 5, 10, 14, '#bccad2') + f('M-56 -200Q-40 -226 -10 -228Q-34 -212 -42 -186Z', '#fff'), 'M34 -240H120V0H-10Q70 -30 64 -86Q58 -128 40 -160Q40 -200 34 -240Z');
  /* moño de regalo con cascabel */
  const mono = g(`translate(${n(G * 0.5)} -124) rotate(${n(Math.sin(t * 4) * 3)})`, f('M-4 0L-14 34L-26 28L-10 0ZM4 0L16 32L27 24L10 0Z', H.terra, 6) + f('M0 0Q-20 -24 -40 -15Q-46 2 -38 14Q-18 18 0 0ZM0 0Q20 -24 40 -15Q46 2 38 14Q18 18 0 0Z', H.terra, 7) + raya('M-10 -2Q-22 -6 -30 -2M10 -2Q22 -6 30 -2', 4, '#ff9a7a') + cascabel(0, 3, 12, 5));
  const pata = (k: number) => raya(`M${k * 26} -20V-2M${k * 26 - 15} 0H${k * 26 + 15}M${k * 26} -4L${k * 26 + 2} 4`, 14) + raya(`M${k * 26} -20V-2M${k * 26 - 15} 0H${k * 26 + 15}`, 6, '#ec7f6a') + raya(`M${k * 26 - 3} -13h6M${k * 26 - 3} -8h6`, 2.5);
  return g(`translate(${n(p.x)} ${n(p.y)}) rotate(${n(p.ladea)}) scale(${n(p.k * (1 + p.aplasta * 0.2) * 1000) / 1000} ${n(p.k * (1 - p.aplasta * 0.26) * 1000) / 1000})`,
    pata(-1) + pata(1) + pieza('co', 'M-30 -40L-52 2Q-40 -2 -34 10Q-24 2 -16 13Q-6 4 0 14Q6 4 16 13Q24 2 34 10Q40 -2 52 2L30 -40Z', '#d5e0e6', L, raya('M-18 -20L-26 6M0 -20V8M18 -20L26 6', 4.5, H.lata2) + raya('M-60 -4Q0 8 60 -4', 5, H.turq)) + (p.vuela > 0.3 ? ala(-1) + ala(1) + cuerpo : cuerpo + ala(-1) + ala(1)) + mono
    + une([[-10 + G * 0.3, -230, -24 + G * 0.3, -250, 9], [0 + G * 0.3, -232, -3 + G * 0.3, -262, 10], [9 + G * 0.3, -231, 20 + G * 0.3, -254, 9]], B, 7) + el(G - 45, cy + 27, 12, 8, '#ff9a8a') + el(G + 45, cy + 27, 12, 8, '#ff9a8a') + ojo(-1) + ojo(1) + (pico ? g(`translate(${n(G * 1.4)} ${n(cy + 32)})`, pico) : '') + piquito);
}
