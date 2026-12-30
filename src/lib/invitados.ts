/**
 * Invitados de Frecuencia Lab: personas reales sugeridas por su ropa y su pelo, con el mismo dibujo plano del elenco (nunca un retrato).
 * Unidades propias: el piso es y = 0 y miden unos 620 de alto. Las manos van a donde diga la pose, en esas mismas unidades.
 */
import {C, TINTA, caida, ci, cl, el, enCurva, f, fideo, final, g, lado, mano2, n, piezas, raya, une, type Mano2, type P2, type Raya} from './elenco';

const INK = TINTA;
export interface PoseInv {
  x: number;
  y: number;
  /** grados: hacia dónde se inclina todo el cuerpo */
  inclina: number;
  /** -1 a 1: cabeza volteada a la izquierda o derecha del cuadro */
  giro: number;
  ladea: number;
  /** mano izquierda y derecha del cuadro */
  izq: P2;
  der: P2;
  /** cuánto se abre el codo (px, + = hacia afuera) */
  codoI: number;
  codoD: number;
  sonrisa: number;
  abre: number;
  /** cejas: + arriba; enojo: + hacia el centro */
  cejas: number;
  enojo: number;
  mira: P2;
  /** 0 abierto, 1 cerrado */
  ojos: number;
  /** largo del paso al caminar (0 = parado) */
  anda?: number;
  /** cuánto baila (0 a 1) */
  baile: number;
  tipoI: Mano2;
  tipoD: Mano2;
  /** lo que trae en la mano derecha del cuadro */
  trae: '' | 'vaso';
  /** estrellas que le dan vueltas a la cabeza (0 a 1) */
  mareo: number;
  /** corre los guantes colgados hacia el centro del pecho */
  guantesX: number;
}
export const QUIETO: PoseInv = {x: 0, y: 0, inclina: 0, giro: 0, ladea: 0, izq: [-150, -250], der: [150, -250], codoI: 40, codoD: 40, sonrisa: 0.4, abre: 0, cejas: 0, enojo: 0, mira: [0, 0], ojos: 0, baile: 1, tipoI: 'puño', tipoD: 'puño', trae: '', mareo: 0, guantesX: 0};

/** Quién es: solo cambian estas piezas */
/** swarup, alok, alokito y bhaskar: Universo Paralello (los dos últimos son niños; los hermanos son gemelos no idénticos) */
export type Quien = 'gorra' | 'rubio' | 'seguridad' | 'produccion' | 'swarup' | 'alok' | 'alokito' | 'bhaskar';
interface Ficha {
  piel: string;
  tronco: [number, number, number, number, number];
  ropa: string;
  pantalon: string;
  zapato: string;
  cabeza: [number, number];
  brazo: number;
  manga: [number, number];
}
const FICHAS: Record<Quien, Ficha> = {
  // [alto de cadera, alto del tronco, hombros, panza, cadera]
  gorra: {piel: '#7a452f', tronco: [212, 236, 124, 142, 130], ropa: '#ece6f2', pantalon: '#3b3266', zapato: '#fffaf0', cabeza: [80, 166], brazo: 34, manga: [0.42, 80]},
  rubio: {piel: '#f3b586', tronco: [232, 218, 142, 112, 90], ropa: '#3a3260', pantalon: '#6d63a8', zapato: '#fffaf0', cabeza: [74, 142], brazo: 38, manga: [0.44, 60]},
  seguridad: {piel: '#c98a5b', tronco: [236, 262, 186, 176, 138], ropa: '#ff6a2b', pantalon: '#241c46', zapato: '#241c46', cabeza: [74, 126], brazo: 50, manga: [0.4, 76]},
  produccion: {piel: '#e2a273', tronco: [226, 240, 118, 112, 104], ropa: '#19c9b4', pantalon: '#241c46', zapato: '#fffaf0', cabeza: [70, 132], brazo: 30, manga: [0.46, 58]},
  swarup: {piel: '#d99a68', tronco: [226, 238, 116, 112, 100], ropa: '#6a35e8', pantalon: '#fff1d6', zapato: '#ff6a2b', cabeza: [72, 138], brazo: 32, manga: [0.44, 58]},
  alok: {piel: '#efb98d', tronco: [240, 236, 128, 108, 92], ropa: '#2b2560', pantalon: '#3b3266', zapato: '#fffaf0', cabeza: [72, 140], brazo: 34, manga: [0.44, 60]},
  alokito: {piel: '#efb98d', tronco: [150, 176, 78, 80, 76], ropa: '#19c9b4', pantalon: '#3d5bff', zapato: '#fffaf0', cabeza: [82, 148], brazo: 26, manga: [0.46, 48]},
  bhaskar: {piel: '#e8ab7c', tronco: [142, 170, 76, 80, 76], ropa: '#ff4fa3', pantalon: '#6a35e8', zapato: '#dcff2e', cabeza: [84, 142], brazo: 26, manga: [0.46, 48]},
};
const NUEVOS: Quien[] = ['swarup', 'alok', 'alokito', 'bhaskar'];

const vaso = (x: number, y: number, r: number) => g(`translate(${n(x)} ${n(y)}) rotate(${n(r)})`, raya('M14 -60L40 -150L66 -156', 14) + raya('M14 -60L40 -150L66 -156', 6, C.rosa) + f('M-38 -104H38L28 34Q0 44 -28 34Z', '#e9f4ff', 7) + f('M-33 -70H33L25 28Q0 36 -25 28Z', '#ff9a4d') + f('M-35 -70Q-17 -80 0 -70T35 -70L34 -52H-34Z', '#ffd35c') + `<rect x="-14" y="-44" width="24" height="24" rx="5" fill="#fff" opacity=".65" transform="rotate(14)"/>` + ci(-36, -104, 20, C.lima, 6) + ci(-36, -104, 11, '#f6ffb8'));

/** `cuerpo` va detrás de la mesa y `brazos` encima, para que las manos toquen el equipo */
export function invitado(u: string, b: number, quien: Quien, p: PoseInv): {cuerpo: string; brazos: string} {
  const q = FICHAS[quien];
  const pieza = piezas(u);
  const L = 8;
  const d = caida(b) * p.baile;
  const s = lado(b) * p.baile;
  const y = 20 * d;
  const [hc, ht, wh, wp, wc] = q.tronco;
  const T = -hc - ht + y;
  const Z = -hc + 14 + y;
  const M = (T + Z) / 2 + 20;
  const Y = (k: number) => T + (Z - T) * k;
  const X = Math.max(wh, wp, wc) + 26;
  const giro = `translate(${n(p.x)} ${n(p.y)}) rotate(${n(p.inclina + s * 1.6)} 0 ${n(Z)})`;

  const pie = (k: number) => {
    const a = Math.max(0, k * s) * 24;
    const px = k * 54 + (p.anda ? p.anda * k * Math.cos(Math.PI * b) : 0); // caminando, un pie adelante y otro atrás
    return fideo([[k * 44, Z - 20], [p.anda ? px * 0.6 + k * 20 : k * 58, -hc * 0.45], [px, -40 - a]], quien === 'seguridad' ? 62 : 50, q.pantalon, L)
      + g(`translate(${n(px)} ${n(-a)}) scale(${p.anda ? 1 : k} 1)`, pieza(`z${k}`, 'M-30 0V-34Q-28 -50 -4 -46Q16 -48 26 -34Q58 -28 60 -8V0Z', q.zapato, L, `<rect x="-40" y="-11" width="120" height="14" fill="#fff"/>${raya('M-40 -11H80', 5)}`));
  };

  /* brazos: van del hombro a la mano que pide la pose */
  const brazo = (k: number) => {
    const m = k < 0 ? p.izq : p.der;
    const h: P2 = [k * (wh - 16), T + 40];
    const [dx, dy] = [m[0] - h[0], m[1] - h[1]];
    const largo = Math.hypot(dx, dy) || 1;
    const abre = k < 0 ? p.codoI : p.codoD;
    const c: P2[] = [h, [(h[0] + m[0]) / 2 + (k * abre * Math.abs(dy)) / largo, (h[1] + m[1]) / 2 + (abre * Math.abs(dx)) / largo + abre * 0.4], m];
    const [q1, w] = q.manga;
    const corte: P2[] = [c[0], [c[0][0] + (c[1][0] - c[0][0]) * q1, c[0][1] + (c[1][1] - c[0][1]) * q1], enCurva(c, q1)];
    const mu = enCurva(c, quien === 'gorra' ? 0.74 : 0.86);
    const an = final(c);
    const ang = (Math.atan2(corte[2][1] - corte[0][1], corte[2][0] - corte[0][0]) * 180) / Math.PI;
    const damas = `<pattern id="${u}d${k}" width="54" height="54" patternUnits="userSpaceOnUse" patternTransform="translate(${n(corte[0][0])} ${n(corte[0][1])}) rotate(${n(ang)})"><rect width="54" height="54" fill="#ece6f2"/><path d="M0 0h27v27H0zM27 27h27v27H27z" fill="${INK}"/></pattern>`;
    const manga = quien === 'gorra' ? damas + fideo(corte, w, `url(#${u}d${k})`, L) : fideo(corte, w, q.ropa, L);
    return fideo(c, q.brazo, q.piel, L)
      + (quien === 'gorra' && k < 0 ? g(`translate(${n(mu[0])} ${n(mu[1])}) rotate(${n(an)})`, `<rect x="-22" y="-9" width="44" height="18" rx="5" fill="${INK}"/><rect x="-10" y="-13" width="20" height="26" rx="7" fill="${C.turq}" stroke="${INK}" stroke-width="5"/>`) : '')
      + (quien === 'seguridad' ? g(`translate(${n(mu[0])} ${n(mu[1])}) rotate(${n(an)})`, `<rect x="-31" y="-9" width="62" height="18" rx="6" fill="${C.lima}" stroke="${INK}" stroke-width="5"/>`) : '')
      + (k > 0 && p.trae === 'vaso' ? vaso(m[0] + 4, m[1] - 8, s * 4) : '') + mano2(m[0], m[1], p.trae && k > 0 ? 0 : an, k, k < 0 ? p.tipoI : p.tipoD, q.piel, L * 0.85, quien === 'seguridad' ? 1.35 : quien === 'rubio' ? 1.12 : 1) + manga;
  };

  const cadena = () => {
    const pts = Array.from({length: 13}, (_, i) => { const a = i / 12; return [-66 + 132 * a, T - 6 + 118 * Math.sin(Math.PI * a) ** 0.8]; });
    return pts.map(([x, y0]) => ci(x, y0, 15.5, INK)).join('') + pts.map(([x, y0], i) => ci(x, y0, 10.5, i % 2 ? '#dfe6ff' : '#fff')).join('') + pts.map(([x, y0]) => ci(x, y0, 3.6, '#7e86b8')).join('');
  };
  const cuello = raya(`M-34 ${n(T - 4)}Q0 ${n(T + 28)} 34 ${n(T - 4)}`, 7);
  const dentro = quien === 'swarup' ? f(`M-30 ${n(T - 20)}H30L16 ${n(Z + 30)}H-16Z`, C.crema) + raya(`M-30 ${n(T - 20)}L-16 ${n(Z + 30)}M30 ${n(T - 20)}L16 ${n(Z + 30)}`, 6) + [0.3, 0.55, 0.8].map((k) => raya(`M${-X} ${n(Y(k))}${Array.from({length: 9}, (_, i) => `L${n(-X + (i + 0.5) * 30)} ${n(Y(k) + (i % 2 ? 0 : 16))}`).join('')}`, 7, C.lima)).join('') + f(`M-24 ${n(T - 20)}H24L13 ${n(Z + 30)}H-13Z`, C.crema)
    : quien === 'alok' ? cuello + f(`M0 ${n(Y(0.3))}L34 ${n(Y(0.52))}L0 ${n(Y(0.74))}L-34 ${n(Y(0.52))}Z`, C.turq, 6) + ci(0, Y(0.52), 11, C.lima, 5)
      : quien === 'alokito' ? cuello + f(`M10 ${n(Y(0.28))}L-24 ${n(Y(0.58))}H-2L-12 ${n(Y(0.84))}L26 ${n(Y(0.5))}H4Z`, C.lima, 6)
        : quien === 'bhaskar' ? cuello + ci(0, Y(0.56), 34, C.amar, 6) + raya(`M-14 ${n(Y(0.5))}v3M14 ${n(Y(0.5))}v3M-16 ${n(Y(0.62))}q16 14 32 0`, 7)
    : quien === 'gorra' ? el(0, T + 6, 92, 50, '#b7a9d0') + raya(`M-40 ${n(T - 4)}Q0 ${n(T + 26)} 40 ${n(T - 4)}`, 6) + raya(`M${-X} ${n(Y(0.93))}H${X}`, 4, '#c9c2da')
    : quien === 'rubio' ? raya(`M-42 ${n(T - 4)}Q0 ${n(T + 30)} 42 ${n(T - 4)}`, 7) + raya(`M-70 ${n(Y(0.62))}Q-30 ${n(Y(0.7))} 0 ${n(Y(0.62))}Q30 ${n(Y(0.7))} 70 ${n(Y(0.62))}`, 5, '#5a5090')
      : quien === 'produccion' ? f(`M${-X} ${n(T - 20)}H-34L-22 ${n(Z + 30)}H${-X}ZM${X} ${n(T - 20)}H34L22 ${n(Z + 30)}H${X}Z`, '#0f9d8e') + raya(`M-34 ${n(T)}L-22 ${n(Z)}M34 ${n(T)}L22 ${n(Z)}`, 5) + raya(`M-36 ${n(T - 4)}L0 ${n(Y(0.4))}L36 ${n(T - 4)}`, 9, C.lima)
      : `<rect x="${-X}" y="${n(Y(0.3))}" width="${X * 2}" height="58" fill="${INK}"/><text x="22" y="${n(Y(0.3) + 40)}" font-family="Unbounded, Inter, sans-serif" font-weight="800" font-size="29" textLength="215" text-anchor="middle" fill="${C.lima}">SEGURIDAD</text>`;
  const tronco = pieza('t', `M${-wh} ${n(T + 8)}Q0 ${n(T - 30)} ${wh} ${n(T + 8)}Q${n(wp * 1.14)} ${n(M)} ${wc} ${n(Z)}Q0 ${n(Z + 26)} ${-wc} ${n(Z)}Q${n(-wp * 1.14)} ${n(M)} ${-wh} ${n(T + 8)}Z`, q.ropa, L, dentro, `M${n(wh * 0.5)} ${n(T - 30)}H${X}V${n(Z + 30)}H${n(-wc * 0.3)}Q${n(wp * 0.7)} ${n(Z - 20)} ${n(wp * 0.72)} ${n(M)}Z`);

  /* cabeza: barbilla en y = 0; al voltear, los rasgos se recorren hacia ese lado */
  const [w, h] = q.cabeza;
  const v = cl(p.giro, -1, 1);
  const G = v * w * 0.42;
  const E = -h * 0.53;
  const osc = quien === 'gorra' ? '#33201a' : quien === 'rubio' ? '#ad6a33' : quien === 'produccion' ? '#6a2f1c' : quien === 'alok' || quien === 'alokito' ? '#2b1b2e' : quien === 'bhaskar' ? '#7a4526' : quien === 'swarup' ? '#4a3a5e' : '#2b1b3a';
  const ancho = (k: number) => 1 - Math.max(0, k * v) * 0.3;
  const xo = (k: number) => G + k * w * 0.42 * (1 - Math.abs(v) * 0.18);
  const forma = quien === 'seguridad' ? `M${n(-w * 0.9)} ${-h}Q0 ${n(-h * 1.08)} ${n(w * 0.9)} ${-h}L${w} ${n(-h * 0.24)}Q${n(w * 0.86)} 4 0 6Q${n(-w * 0.86)} 4 ${-w} ${n(-h * 0.24)}Z`
    : quien === 'gorra' ? `M0 ${n(-h * 1.09)}C${n(w * 0.7)} ${n(-h * 1.09)} ${n(w * 1.08)} ${n(-h * 0.86)} ${n(w * 1.03)} ${n(-h * 0.5)}L${n(w * 0.99)} ${n(-h * 0.34)}Q${n(w * 0.86)} 2 0 4Q${n(-w * 0.86)} 2 ${n(-w * 0.99)} ${n(-h * 0.34)}L${n(-w * 1.03)} ${n(-h * 0.5)}C${n(-w * 1.08)} ${n(-h * 0.86)} ${n(-w * 0.7)} ${n(-h * 1.09)} 0 ${n(-h * 1.09)}Z`
    : `M0 ${-h}C${n(w * 1.06)} ${-h} ${n(w * 1.1)} ${n(-h * 0.62)} ${w} ${n(-h * 0.36)}Q${n(w * 0.86)} 2 0 4Q${n(-w * 0.86)} 2 ${-w} ${n(-h * 0.36)}C${n(-w * 1.1)} ${n(-h * 0.62)} ${n(-w * 1.06)} ${-h} 0 ${-h}Z`;
  const oreja = (k: number) => (k * v > 0.35 ? '' : el(k * (w + 4) - v * 10, -h * 0.44, 15, 21, q.piel, L) + raya(`M${n(k * (w + 4) - v * 10 - 4)} ${n(-h * 0.5)}q${k * 9} 8 0 16`, 4) + (quien === 'rubio' || quien === 'gorra' ? ci(k * (w + 6) - v * 10, -h * 0.3, quien === 'gorra' ? 6 : 7.5, '#fff', 4) : ''));
  const R = 21;
  const cerrado = p.ojos > 0.5 || Math.abs(((b + (quien === 'gorra' ? 72 * 0.31 + 0.4 : w * 0.31 + 1.4)) % 5) - 2) < 0.14;
  const lid = quien === 'gorra' ? Math.max(p.ojos, 0.24) : p.ojos;
  const ojos = [-1, 1].map((k) => {
    const [cx, a] = [xo(k), ancho(k)];
    if (quien === 'gorra') {
      const yl = -14 + 34 * lid;
      const cristal = '#a06a4a';
      const dentro = cerrado ? raya('M-16 0q16 11 32 0', 6.5) : ci(cl(p.mira[0], -1, 1) * 12 + v * 4, cl(p.mira[1], -1, 1) * 10 + 5, 11.5, INK) + ci(cl(p.mira[0], -1, 1) * 12 + v * 4 + 4, cl(p.mira[1], -1, 1) * 10, 3.6, '#fff')
        + f(`M-40 -40H40V${n(yl - k * p.enojo * 13)}L-40 ${n(yl + k * p.enojo * 13)}Z`, cristal) + raya(`M-26 ${n(yl + k * p.enojo * 9)}L26 ${n(yl - k * p.enojo * 9)}`, 6);
      return g(`translate(${n(cx)} ${n(E)}) scale(${n(a * 100) / 100} 1)`, `<clipPath id="${u}o${k}"><circle r="33"/></clipPath>` + ci(0, 0, 33, cristal) + (cerrado ? '' : el(0, 3, 23, 17, '#fff')) + `<g clip-path="url(#${u}o${k})">${dentro}<path d="M10 -40L34 -40L6 40L-14 40Z" fill="#8f7bff" opacity=".22"/></g>`);
    }
    return cerrado ? raya(`M${n(cx - 15 * a)} ${n(E)}q${n(15 * a)} 11 ${n(30 * a)} 0`, 6.5)
      : g(`translate(${n(cx)} ${n(E)}) scale(${n(a * 100) / 100} 1)`, ci(0, 0, R, '#fff', L * 0.72) + ci(cl(p.mira[0], -1, 1) * 9 + v * 3, cl(p.mira[1], -1, 1) * 8 + 1, 9.5, INK) + (p.ojos > 0 ? f(`M${-R - 5} ${-R - 6}H${R + 5}V${n(-R + 2 * R * p.ojos)}H${-R - 5}Z`, q.piel) + raya(`M${-R} ${n(-R + 2 * R * p.ojos)}H${R}`, 6) : ''));
  }).join('');
  const altoCeja = quien === 'gorra' ? 48 : 34;
  const largoCeja = 18;
  const ceja = [-1, 1].map((k) => raya(`M${n(xo(k) - largoCeja * ancho(k))} ${n(E - altoCeja - p.cejas * 13 + (k > 0 ? 1 : -1) * p.enojo * 11)}L${n(xo(k) + largoCeja * ancho(k))} ${n(E - altoCeja - p.cejas * 13 - (k > 0 ? 1 : -1) * p.enojo * 11)}`, quien === 'rubio' ? 11 : 9, quien === 'rubio' ? '#a4551f' : INK)).join('');
  const nariz = raya(`M${n(G * 1.25 - 8)} ${n(-h * 0.36)}q${n(8 + v * 5)} ${10} ${n(16)} 0`, 6);
  const by = -h * (quien === 'rubio' ? 0.17 : 0.18);
  const [mw, sm] = [w * (0.36 + 0.08 * p.abre) * (1 - Math.abs(v) * 0.15), p.sonrisa * (quien === 'gorra' && p.sonrisa < 0 ? 7 : 15)];
  const bx = G * 1.05;
  const boca = p.abre < 0.12 ? raya(`M${n(bx - mw)} ${n(by - sm * 0.6)}Q${n(bx)} ${n(by + sm)} ${n(bx + mw)} ${n(by - sm * 0.6)}`, 7)
    : pieza('b', `M${n(bx - mw)} ${n(by - 7 - sm * 0.5)}Q${n(bx)} ${n(by - 7 + sm * 0.5)} ${n(bx + mw)} ${n(by - 7 - sm * 0.5)}Q${n(bx + mw * 0.9)} ${n(by + 32 * p.abre)} ${n(bx)} ${n(by + 34 * p.abre)}Q${n(bx - mw * 0.9)} ${n(by + 32 * p.abre)} ${n(bx - mw)} ${n(by - 7 - sm * 0.5)}Z`, '#5a1238', 5.5, `<rect x="${n(bx - w)}" y="${n(by - 26)}" width="${w * 2}" height="27" fill="#fff"/>` + el(bx, by + 36 * p.abre, mw * 0.6, 11, '#ff7d9c'));
  const bola = (r: Raya[]) => une(r, osc, L);
  let atras = '';
  let barba = '';
  let encima = '';
  if (quien === 'gorra') {
    // cabeza rapada, barba completa que encanece en el mentón, bigote y lentes redondos ámbar (los del canal)
    const [bar, cana] = ['#2b1b19', '#a39ba8'];
    const lados = (k: number) => `${n(k * w * 0.8 + G * 0.45)} ${n(-h * 0.16)} ${n(k * w * 0.5 + G)} ${n(-h * 0.12)}`;
    // el negro pasa a gris oscuro y luego a cana, con puntas disparejas
    const mechon = (an: number, sube: number, m: number[]) => m.map((a, i) => { const k = -an + (2 * an * i) / (m.length - 1); return `${n(k * w + G * 0.75)} ${n(-h * (sube + a * 0.05) + (k / an) ** 2 * 5)}`; }).join('L');
    const gris = mechon(0.8, 0.035, [-0.6, 0.5, -0.1, 0.9, 0.2, 1.2, 0.1, 0.8, 0.3, 1, -0.2, 0.6, -0.6]);
    const canoso = mechon(0.62, -0.03, [-0.9, 0.4, -0.2, 0.7, 0, 1.1, 0.2, 0.6, -0.1, 0.8, -0.3, 0.3, -0.9]);
    barba = pieza('r', `M${n(-w * 1.02 + G * 0.1)} ${n(-h * 0.42)}Q${lados(-1)}Q${n(G)} ${n(-h * 0.03)} ${n(w * 0.5 + G)} ${n(-h * 0.12)}Q${n(w * 0.8 + G * 0.45)} ${n(-h * 0.16)} ${n(w * 1.02 + G * 0.1)} ${n(-h * 0.42)}Q${n(w * 1.0 + G * 0.1)} 2 ${n(w * 0.46 + G * 0.4)} 20Q${n(G * 0.5)} 36 ${n(-w * 0.46 + G * 0.4)} 20Q${n(-w * 1.0 + G * 0.1)} 2 ${n(-w * 1.02 + G * 0.1)} ${n(-h * 0.42)}Z`, bar, L * 0.6,
      f(`M${gris}L${n(w * 0.7 + G * 0.6)} 50H${n(-w * 0.7 + G * 0.6)}Z`, '#6f6670') + f(`M${canoso}L${n(w * 0.5 + G * 0.6)} 50H${n(-w * 0.5 + G * 0.6)}Z`, cana) + raya([[-0.36, 12], [-0.1, 18], [0.2, 15], [0.4, 9]].map(([k, y0]) => `M${n(k * w + G * 0.65)} ${y0}l${n(-k * 9)} 6`).join(''), 4, '#dcd6e0') + raya([[-0.22, 9], [0.06, 10], [0.31, 16]].map(([k, y0]) => `M${n(k * w + G * 0.65)} ${y0}l${n(-k * 9)} 6`).join(''), 4, '#6f6670'))
      + raya(`M${n(bx - w * 0.47)} ${n(-h * 0.1)}L${n(bx - w * 0.43)} ${n(by - 9)}Q${n(bx - w * 0.38)} ${n(by - 17)} ${n(bx - 7)} ${n(by - 18)}M${n(bx + w * 0.47)} ${n(-h * 0.1)}L${n(bx + w * 0.43)} ${n(by - 9)}Q${n(bx + w * 0.38)} ${n(by - 17)} ${n(bx + 7)} ${n(by - 18)}`, 10, bar);
    const aro = (D: string, g0: number) => raya(D, g0 + 7) + raya(D, g0, '#f2b632');
    const lente = (k: number) => g(`translate(${n(xo(k))} ${n(E)}) scale(${n(ancho(k) * 100) / 100} 1)`, `<circle r="33" fill="none" stroke="${INK}" stroke-width="17"/><circle r="33" fill="none" stroke="#f2b632" stroke-width="9"/>`);
    encima = aro(`M${n(xo(-1) + 27)} ${n(E - 5)}Q${n(G)} ${n(E - 14)} ${n(xo(1) - 27)} ${n(E - 5)}`, 6) + [-1, 1].map((k) => (k * v > 0.35 ? '' : aro(`M${n(xo(k) + k * 32)} ${n(E - 5)}L${n(k * w)} ${n(E - 9)}`, 6))).join('') + lente(-1) + lente(1)
      + raya(`M${n(-w * 0.66 + G * 0.3)} ${n(-h * 0.8)}Q${n(-w * 0.56 + G * 0.3)} ${n(-h * 0.95)} ${n(-w * 0.24 + G * 0.3)} ${n(-h * 1)}`, 9, '#b77f60');
  } else if (quien === 'rubio') {
    // pelo corto a los lados y rizos rubios arriba; barba grande cobriza
    const riz = (x: number, y0: number, r: number): Raya => [x + s * 5 * (y0 < -h ? 1.4 : 0.5), y0, x + s * 5 * (y0 < -h ? 1.4 : 0.5), y0, r];
    const arriba: Raya[] = [riz(-w * 0.9, -h * 0.93, 38), riz(-w * 0.62, -h * 1.12, 46), riz(-w * 0.2, -h * 1.24, 52), riz(w * 0.26, -h * 1.23, 50), riz(w * 0.66, -h * 1.1, 46), riz(w * 0.92, -h * 0.92, 36)];
    const fleco: Raya[] = [-0.68, -0.3, 0.1, 0.48, 0.78].map((k, i) => riz(k * w + G * 0.5, -h * (0.95 + 0.04 * Math.sin(i * 2.4)), 34));
    encima = une([...arriba, ...fleco, [-w * 0.4, -h * 1.02, w * 0.4, -h * 1.02, 52]], '#ffd35c', L)
      + raya([[-0.6, -1.14], [-0.12, -1.26], [0.34, -1.22], [0.7, -1.06], [-0.28, -0.99], [0.24, -0.98]].map(([a, c]) => `M${n(a * w - 9)} ${n(c * h + 4)}q4 -15 18 -11`).join(''), 5.5, '#c98a1e');
    atras = [-1, 1].map((k) => (k * v > 0.35 ? '' : f(`M${n(k * w * 0.8)} ${n(-h * 0.9)}L${n(k * (w + 7))} ${n(-h * 0.84)}L${n(k * (w + 5))} ${n(-h * 0.52)}L${n(k * w * 0.84)} ${n(-h * 0.5)}Z`, '#c98a1e', L))).join('');
    const arco = Array.from({length: 9}, (_, i): Raya => { const a = (i / 8) * Math.PI; const x = -Math.cos(a) * (w * 0.94) + G * 0.35 * Math.sin(a); const y1 = -h * 0.28 + Math.sin(a) ** 0.8 * (h * 0.36); return [x, y1, x + 0.1, y1, 36 + 12 * Math.sin(a)]; });
    barba = bola(arco) + f(`M${n(-w * 0.95)} ${n(-h * 0.33)}Q${n(-w * 0.62 + G)} ${n(-h * 0.2)} ${n(-w * 0.5 + G)} ${n(-h * 0.25)}Q${n(bx)} ${n(-h * 0.39)} ${n(w * 0.5 + G)} ${n(-h * 0.25)}Q${n(w * 0.62 + G)} ${n(-h * 0.2)} ${n(w * 0.95)} ${n(-h * 0.33)}Q${n(w * 0.9)} ${n(h * 0.14)} ${n(G * 0.35)} ${n(h * 0.16)}Q${n(-w * 0.9)} ${n(h * 0.14)} ${n(-w * 0.95)} ${n(-h * 0.33)}Z`, osc)
      + raya(`M${n(-w * 0.62 + G * 0.5)} ${n(-h * 0.02)}q6 14 18 16M${n(-6 + G * 0.6)} ${n(h * 0.09)}q8 8 18 2M${n(w * 0.52 + G * 0.4)} ${n(h * 0.03)}q10 -4 12 -16`, 5.5, '#ef9a52');
  } else if (quien === 'produccion') {
    // pelo recogido, diadema con micrófono y gafete
    atras = ci(-v * 40 + s * 4, -h * 1.2, 34, osc, L);
    encima = pieza('p', `M${n(-w * 1.08)} ${n(-h * 0.52)}Q${n(-w * 1.16)} ${n(-h * 1.16)} 0 ${n(-h * 1.17)}Q${n(w * 1.16)} ${n(-h * 1.16)} ${n(w * 1.08)} ${n(-h * 0.52)}Q${n(w * 0.8)} ${n(-h * 0.9)} ${n(G * 0.6)} ${n(-h * 0.86)}Q${n(-w * 0.8)} ${n(-h * 0.9)} ${n(-w * 1.08)} ${n(-h * 0.52)}Z`, osc, L) + raya(`M${n(-w * 1.06)} ${n(-h * 0.56)}Q${n(-w * 1.1)} ${n(-h * 1.24)} 0 ${n(-h * 1.25)}Q${n(w * 1.1)} ${n(-h * 1.24)} ${n(w * 1.06)} ${n(-h * 0.56)}`, 15) + raya(`M${n(-w * 1.06)} ${n(-h * 0.56)}Q${n(-w * 1.1)} ${n(-h * 1.24)} 0 ${n(-h * 1.25)}Q${n(w * 1.1)} ${n(-h * 1.24)} ${n(w * 1.06)} ${n(-h * 0.56)}`, 5, C.lima) + `<rect x="${n(w * 0.94)}" y="${n(-h * 0.66)}" width="30" height="46" rx="12" fill="${C.lima}" stroke="${INK}" stroke-width="${L}"/>` + raya(`M${n(w * 1.12)} ${n(-h * 0.34)}Q${n(w * 1.08)} ${n(-h * 0.04)} ${n(w * 0.56 + G)} ${n(-h * 0.08)}`, 7) + ci(w * 0.54 + G, -h * 0.08, 9, INK);
  } else if (NUEVOS.includes(quien)) {
    const casco = (alto: number) => `M${n(-w * 1.05)} ${n(-h * 0.56)}Q${n(-w * 1.12)} ${n(-h * alto)} 0 ${n(-h * alto)}Q${n(w * 1.12)} ${n(-h * alto)} ${n(w * 1.05)} ${n(-h * 0.56)}Q${n(w * 0.8)} ${n(-h * 0.86)} ${n(G * 0.6)} ${n(-h * 0.84)}Q${n(-w * 0.8)} ${n(-h * 0.86)} ${n(-w * 1.05)} ${n(-h * 0.56)}Z`;
    if (quien === 'swarup') {
      // paliacate anudado, melena corta atrás y barba de candado: se le reconoce por la ropa y la placa, no por la cara
      atras = une([[-w * 0.96, -h * 0.6, -w * 1.02, -h * 0.12, 40], [w * 0.96, -h * 0.6, w * 1.02, -h * 0.12, 40]], osc, L) + f(`M${n(w * 0.9)} ${n(-h * 0.74)}L${n(w * 1.5 + s * 8)} ${n(-h * 0.92)}L${n(w * 1.42 + s * 8)} ${n(-h * 0.62)}Z`, C.nar, L) + f(`M${n(w * 0.9)} ${n(-h * 0.72)}L${n(w * 1.46 + s * 10)} ${n(-h * 0.5)}L${n(w * 1.2 + s * 8)} ${n(-h * 0.36)}Z`, C.nar, L);
      encima = pieza('p', casco(1.16), C.nar, L, [[-0.5, -0.92], [0, -1.02], [0.5, -0.92], [-0.24, -0.86], [0.26, -0.86]].map(([a, c]) => ci(a * w + G * 0.4, c * h, 7, C.crema)).join(''));
      barba = raya(`M${n(bx - 26)} ${n(by - 16)}Q${n(bx)} ${n(by - 28)} ${n(bx + 26)} ${n(by - 16)}`, 13, osc) + f(`M${n(bx - 20)} ${n(-h * 0.03)}Q${n(bx)} ${n(-h * 0.08)} ${n(bx + 20)} ${n(-h * 0.03)}Q${n(bx + 10)} 26 ${n(bx)} 28Q${n(bx - 10)} 26 ${n(bx - 20)} ${n(-h * 0.03)}Z`, osc, 5);
    } else if (quien === 'bhaskar') {
      encima = une([[-0.86, -0.78], [-0.66, -1.04], [-0.24, -1.16], [0.22, -1.17], [0.64, -1.05], [0.88, -0.8], [-0.42, -0.9], [0.02, -0.96], [0.44, -0.9]].map(([a, c]): Raya => [a * w + G * 0.2, c * h, a * w + G * 0.2, c * h, 40]), osc, L) + raya(`M${n(-w * 0.5)} ${n(-h * 1.1)}q8 -12 22 -8M${n(w * 0.2)} ${n(-h * 1.18)}q10 -8 22 0`, 5, '#b9743f');
    } else {
      // copete oscuro peinado hacia arriba; de adulto, barba corta
      const alto = quien === 'alok' ? 1.3 : 1.22;
      encima = pieza('p', `M${n(-w * 1.04)} ${n(-h * 0.56)}L${n(-w * 1.02)} ${n(-h * 0.94)}Q${n(-w * 0.9)} ${n(-h * alto)} ${n(-w * 0.1)} ${n(-h * alto)}Q${n(w * 0.7)} ${n(-h * (alto + 0.06))} ${n(w * 1.16)} ${n(-h * (alto - 0.16))}Q${n(w * 1.1)} ${n(-h * 0.96)} ${n(w * 1.04)} ${n(-h * 0.56)}Q${n(w * 0.86)} ${n(-h * 0.86)} ${n(w * 0.3 + G * 0.5)} ${n(-h * 0.88)}Q${n(-w * 0.6)} ${n(-h * 0.9)} ${n(-w * 1.04)} ${n(-h * 0.56)}Z`, osc, L, raya(`M${n(-w * 0.6)} ${n(-h * 1.02)}Q${n(-w * 0.1)} ${n(-h * 1.2)} ${n(w * 0.7)} ${n(-h * 1.16)}M${n(-w * 0.2)} ${n(-h * 0.98)}Q${n(w * 0.3)} ${n(-h * 1.1)} ${n(w * 0.86)} ${n(-h * 1.02)}`, 5, '#6a5080'));
      if (quien === 'alok') barba = f(`M${n(-w * 0.98)} ${n(-h * 0.4)}Q${n(-w * 0.7 + G * 0.6)} ${n(-h * 0.24)} ${n(-w * 0.46 + G)} ${n(-h * 0.3)}Q${n(bx)} ${n(-h * 0.36)} ${n(w * 0.46 + G)} ${n(-h * 0.3)}Q${n(w * 0.7 + G * 0.6)} ${n(-h * 0.24)} ${n(w * 0.98)} ${n(-h * 0.4)}Q${n(w * 0.86)} 4 0 7Q${n(-w * 0.86)} 4 ${n(-w * 0.98)} ${n(-h * 0.4)}Z`, osc);
    }
    if (quien !== 'swarup') {
      // audífonos enormes de niño; de adulto, al cuello (van en `extra`)
      const col = quien === 'bhaskar' ? C.turq : C.lima;
      if (quien !== 'alok') encima += [15, 6].map((g0, i) => raya(`M${n(-w * 1.12)} ${n(-h * 0.5)}Q${n(-w * 1.3)} ${n(-h * 1.42)} 0 ${n(-h * 1.42)}Q${n(w * 1.3)} ${n(-h * 1.42)} ${n(w * 1.12)} ${n(-h * 0.5)}`, g0 + 8, i ? col : INK)).join('') + [-1, 1].map((k) => `<rect x="${n(k * w * 1.12 - 24)}" y="${n(-h * 0.78)}" width="48" height="78" rx="20" fill="${col}" stroke="${INK}" stroke-width="${L}"/>`).join('');
    }
  } else {
    encima = [-1, 1].map((k) => pieza(`l${k}`, `M${n(xo(k) - 30 * ancho(k))} ${n(E - 17)}H${n(xo(k) + 30 * ancho(k))}L${n(xo(k) + 23 * ancho(k))} ${n(E + 19)}H${n(xo(k) - 23 * ancho(k))}Z`, INK, L * 0.7, raya(`M${n(xo(k) - 16)} ${n(E + 2)}l12 -12`, 5, '#8f7bff'))).join('') + raya(`M${n(-w)} ${n(E - 12)}H${w}`, 8)
      + f(`M${n(-w * 0.95)} ${n(-h * 0.84)}Q${n(-w * 0.9)} ${n(-h * 1.16)} 0 ${n(-h * 1.16)}Q${n(w * 0.9)} ${n(-h * 1.16)} ${n(w * 0.95)} ${n(-h * 0.84)}Q0 ${n(-h * 0.98)} ${n(-w * 0.95)} ${n(-h * 0.84)}Z`, osc, L)
      + raya(`M${n(w + 6)} ${n(-h * 0.4)}q16 14 4 28q-12 14 4 30q8 10 -2 24`, 5, '#fff');
    barba = raya(`M${n(bx - 30)} ${n(by - 17)}Q${n(bx)} ${n(by - 30)} ${n(bx + 30)} ${n(by - 17)}`, 15, osc);
  }
  const cara = pieza('c', forma, q.piel, L, quien === 'seguridad' || quien === 'gorra' ? '' : [-1, 1].map((k) => el(G + k * w * 0.66, -h * 0.3, 12, 7, '#ff6a6a')).join(''), `M${n(w * 0.4)} ${-h - 10}H${w * 2}V20H${n(-w * 0.2)}Q${n(w * 0.7)} ${n(-h * 0.1)} ${n(w * 0.4)} ${-h - 10}Z`);
  const lentesObs = quien === 'seguridad' ? '' : ojos;
  const cab = g(`translate(${n(s * 7)} ${n(T - (quien === 'gorra' ? 32 : 10) + 5 * d)}) rotate(${n(p.ladea + s * 5)})`, `<rect x="-${quien === 'gorra' ? 34 : 24}" y="-18" width="${quien === 'gorra' ? 68 : 48}" height="${quien === 'gorra' ? 66 : 42}" rx="${quien === 'gorra' ? 10 : 0}" fill="${q.piel}" stroke="${INK}" stroke-width="${L}"/>` + (quien === 'gorra' ? f('M-30 14H30V34Q0 46 -30 34Z', '#54291b') : '') + atras + oreja(-1) + oreja(1) + cara + barba + lentesObs + nariz + boca + encima + ceja);
  // audífonos al cuello del DJ y guantes colgados del boxeador
  const extra = quien === 'gorra' || quien === 'alok' || quien === 'swarup' ? raya(`M-74 ${n(T + 14)}Q0 ${n(T + 78)} 74 ${n(T + 14)}`, 20) + raya(`M-74 ${n(T + 14)}Q0 ${n(T + 78)} 74 ${n(T + 14)}`, 8, '#5a5090') + [-1, 1].map((k) => `<rect x="${k * 78 - 17}" y="${n(T - 8)}" width="34" height="50" rx="14" fill="#5a5090" stroke="${INK}" stroke-width="${L}"/>`).join('') : '';
  const gafete = quien === 'produccion' ? g(`translate(${n(s * 4)} 0)`, `<rect x="-52" y="${n(Y(0.4))}" width="104" height="76" rx="9" fill="#fffaf0" stroke="${INK}" stroke-width="7"/><rect x="-52" y="${n(Y(0.4))}" width="104" height="24" rx="5" fill="${C.nar}" stroke="${INK}" stroke-width="5"/><text y="${n(Y(0.4) + 58)}" font-family="Unbounded, Inter, sans-serif" font-weight="800" font-size="30" text-anchor="middle" fill="${INK}">STAFF</text>`.replace('<text y', '<text textLength="86" lengthAdjust="spacingAndGlyphs" y')) : '';
  const guante = (x: number, y0: number, r: number, id: string) => g(`translate(${n(x + s * 5)} ${n(y0)}) rotate(${n(r + s * 7)})`, pieza(id, 'M-24 0H24L28 30Q52 36 48 74Q42 108 2 108Q-42 106 -42 62Q-42 42 -28 30Z', '#ff3d5e', L, `<rect x="-60" y="-6" width="120" height="30" fill="#fff"/>${raya('M-60 24H60', 5)}${raya('M8 60q18 -10 38 0', 6)}${raya('M-26 58q0 -14 10 -20', 6, '#ff9aaa')}`));
  const guantes = quien === 'rubio' ? g(`translate(${n(p.guantesX)} 0)`, raya(`M-104 ${n(T + 4)}Q-122 ${n(T + 40)} -112 ${n(T + 74)}M-92 ${n(T + 2)}Q-78 ${n(T + 40)} -76 ${n(T + 62)}`, 8, '#fff') + guante(-112, T + 66, 10, 'g1') + guante(-66, T + 58, -8, 'g2')) : '';
  const estrellas = p.mareo > 0.03 ? Array.from({length: 5}, (_, i) => { const a = b * 2.2 + (i * Math.PI * 2) / 5; const [x, y0, r] = [Math.cos(a) * 118, T - h * 1.42 + Math.sin(a) * 26, (15 + 5 * Math.sin(a)) * p.mareo]; return f(`M${Array.from({length: 10}, (_2, j) => { const [w2, q2] = [(j * Math.PI) / 5 + a, j % 2 ? r * 0.8 : r * 1.7]; return `${n(x + Math.cos(w2) * q2)} ${n(y0 + Math.sin(w2) * q2)}`; }).join('L')}Z`, C.amar, 6); }).join('') : '';
  return {
    // el DJ toca con una mano: su brazo izquierdo va en el bolsillo, detrás de la mesa
    cuerpo: g(giro, pie(-1) + pie(1) + tronco + (quien === 'gorra' ? brazo(1) : '') + extra + (quien === 'rubio' ? cadena() : '') + guantes + gafete + cab + estrellas),
    brazos: g(giro, brazo(-1) + (quien === 'gorra' ? '' : brazo(1))),
  };
}
