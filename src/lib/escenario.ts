/**
 * Escenografía y utilería de Historia MX con el trazo de src/lib/historia.ts: fachadas, iglesia, casas medievales, gallina, regalo, charola de hojalata…
 * Todo con el piso en y = 0 y el origen abajo al centro, salvo lo que se sostiene en la mano (origen al centro).
 */
import {TINTA, ci, cl, el, f, g, n, piezas, raya, type P2} from './elenco';
import {resorte, sigue, suave} from './cabina';
import {H, tinta} from './historia';

const INK = TINTA;
export const PESP = 'stroke-dasharray="7 8"';
export const rect = (x: number, y: number, w: number, h: number, c: string, ln = 0, extra = '') => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${c}"${ln ? ` stroke="${INK}" stroke-width="${ln}" stroke-linejoin="round"` : ''} ${extra}/>`;
export const PF = "'Playfair Display', Georgia, serif";
export const txt = (x: number, y: number, s: string, tam: number, {fam = PF, peso = 900, col = INK, ancla = 'middle', extra = ''}: {fam?: string; peso?: number; col?: string; ancla?: string; extra?: string} = {}) => `<text x="${n(x)}" y="${n(y)}" font-family="${fam}" font-weight="${peso}" font-size="${n(tam)}" text-anchor="${ancla}" fill="${col}" ${extra}>${s}</text>`;
/** azar repetible */
export const azar = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/** valores que cambian con el tiempo: cada cambio parte de donde iba el anterior. e: 'r' rebota, 'entra' acelera, 'sale' frena */
export type Paso<T> = {t: number; dur?: number; e?: 'r' | 'entra' | 'sale'} & Partial<T>;
export const va = <T extends object>(t: number, base: T, pasos: Array<Paso<T>>, dur0 = 0.35): T => sigue([{t: -99}, ...pasos] as Array<{t: number; dur?: number; e?: 'r' | 'entra' | 'sale'}>, base as Record<string, unknown>, t, dur0, (w, k) => (k.e === 'r' ? resorte(w) : suave(w, k.e))) as T;
/** 0 → 1 desde t0 con rebote */
export const pop = (t: number, t0: number, d = 0.32) => (t < t0 ? 0 : resorte((t - t0) / d));
export const paso = (t: number, a: number, b: number) => suave((t - a) / (b - a));

/* ------------------------------------------------ fondo */
export const rayos = (t: number, x: number, y: number, a: string, b: string, q = 18, R = 2600, extra = '') => rect(-2600, -3400, 5200, 6400, a) + g(`translate(${x} ${y}) rotate(${n(t * 3)})`, f(Array.from({length: q}, (_, i) => { const [p, z] = [(i / q) * Math.PI * 2, ((i + 0.5) / q) * Math.PI * 2]; return `M0 0L${n(Math.cos(p) * R)} ${n(Math.sin(p) * R)}L${n(Math.cos(z) * R)} ${n(Math.sin(z) * R)}Z`; }).join(''), b, 0, extra));
export const nube = (x: number, y: number, k: number, col = '#fffaf0', som = '#ecdcb8') => g(`translate(${n(x)} ${n(y)}) scale(${k})`, f('M-120 20Q-160 18 -150 -14Q-140 -42 -104 -34Q-96 -78 -48 -74Q-22 -110 22 -90Q58 -100 74 -62Q118 -74 128 -34Q160 -24 146 8Q138 24 110 20Z', col, 7) + f('M-134 12Q-60 -4 0 6Q70 14 140 0Q138 20 110 20H-120Q-134 20 -134 12Z', som) + raya('M-84 -40Q-70 -58 -50 -48M4 -66Q24 -78 42 -60M82 -36Q98 -46 108 -28', 5, tinta(som, -0.18)));
export const cerros = (col: string, y: number, semilla: number, alto: number) => { const p: P2[] = Array.from({length: 9}, (_, i) => [-1500 + i * 375, y - alto * (0.45 + 0.55 * azar(i + semilla))]); let d = `M-2800 2600V${n(p[0][1])}`; p.forEach(([x, yy], i) => { const [nx, ny] = p[i + 1] ?? [2800, yy]; d += `L${n(x)} ${n(yy)}Q${n((x + nx) / 2)} ${n((yy + ny) / 2 + alto * 0.3)} ${n(nx)} ${n(ny)}`; }); return f(`${d}V2600Z`, col, 7) + raya(p.map(([x, yy]) => `M${n(x + 26)} ${n(yy + 40)}q26 44 18 92M${n(x - 30)} ${n(yy + 52)}q-22 36 -20 70`).join(''), 5, tinta(col, -0.16)); };
/** resplandor que se desvanece (sin orilla) */
export const halo = (id: string, x: number, y: number, r: number, k: number, col = H.amar) => `<radialGradient id="ha${id.replace(/[^\w]/g, '_')}"><stop offset="0" stop-color="${col}" stop-opacity="${n(k * 100) / 100}"/><stop offset=".45" stop-color="${col}" stop-opacity="${n(k * 34) / 100}"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient><circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="url(#ha${id.replace(/[^\w]/g, '_')})"/>`;
/** cuerda de banderines de tela en punta (fuera de México: allá no hay papel picado) */
export function banderines(x0: number, x1: number, y: number, cae: number, t: number, q: number, cols: string[]) {
  const pto = (u: number): P2 => [x0 + (x1 - x0) * u, y + cae * 4 * u * (1 - u)];
  return raya(`M${x0} ${y}Q${n((x0 + x1) / 2)} ${n(y + cae * 2)} ${x1} ${y}`, 7) + Array.from({length: q}, (_, i) => { const [x, yy] = pto((i + 0.5) / q); const c = cols[i % cols.length]; const m = Math.sin(t * 2.4 + i) * 7; return g(`translate(${n(x)} ${n(yy)})`, f(`M-36 -2H36Q${n(20 + m * 0.5)} 40 ${n(m)} 82Q${n(-20 + m * 0.5)} 40 -36 -2Z`, c, 6) + raya(`M-27 7H27`, 3.5, tinta(c, -0.35), 'stroke-dasharray="6 6"') + ci(m * 0.4, 32, 7, tinta(c, -0.3))); }).join('');
}
/** cuerda de papel picado que se mece */
export function picado(x0: number, x1: number, y: number, cae: number, t: number, q: number, cols: string[], alto = 120) {
  const pto = (u: number): P2 => [x0 + (x1 - x0) * u, y + cae * 4 * u * (1 - u)];
  const w = ((x1 - x0) / q) * 0.9;
  const cuerda = raya(`M${x0} ${y}Q${n((x0 + x1) / 2)} ${n(y + cae * 2)} ${x1} ${y}`, 6);
  return cuerda + Array.from({length: q}, (_, i) => {
    const [x, yy] = pto((i + 0.5) / q);
    const c = cols[i % cols.length];
    const h = w / 2;
    let borde = `M${n(-h)} 0H${n(h)}V${alto}`;
    for (let k = 0; k < 6; k++) borde += `q${n(-w / 12)} 16 ${n(-w / 6)} 0`;
    const hueco = tinta(c, -0.42);
    const centro = i % 3 === 0 ? [0, 45, 90, 135].map((a) => `<ellipse cx="0" cy="${alto * 0.5}" rx="8" ry="26" transform="rotate(${a} 0 ${alto * 0.5})" fill="${hueco}"/>`).join('') : i % 3 === 1 ? f(`M0 ${alto * 0.26}L22 ${alto * 0.5}L0 ${alto * 0.74}L-22 ${alto * 0.5}Z`, hueco) + ci(0, alto * 0.5, 8, c) : f(`M-24 ${alto * 0.44}Q-14 ${alto * 0.28} 2 ${alto * 0.42}Q14 ${alto * 0.24} 32 ${alto * 0.26}Q24 ${alto * 0.46} 12 ${alto * 0.54}Q4 ${alto * 0.74} -16 ${alto * 0.7}L-34 ${alto * 0.78}Q-32 ${alto * 0.62} -18 ${alto * 0.6}Z`, hueco);
    return g(`translate(${n(x)} ${n(yy)}) rotate(${n(Math.sin(t * 2.2 + i * 0.9) * 5)}) skewX(${n(Math.sin(t * 2.7 + i) * 5)})`, f(borde + 'Z', c, 5) + centro + [-0.34, 0.34].map((k) => [0.18, 0.82].map((q2) => ci(k * w, alto * q2, 6, hueco)).join('')).join('') + raya(`M${n(-h + 8)} 12H${n(h - 8)}`, 4, tinta(c, 0.4), 'stroke-dasharray="6 7"'));
  }).join('');
}

/* ------------------------------------------------ suelo de adoquín */
export function suelo(col: string, {filas = 8, seco = false} = {}) {
  let s = rect(-2400, 0, 4800, 1500, col) + raya('M-2400 0H2400', 9);
  let y = 8;
  for (let j = 0; j < filas; j++) {
    const h = 30 + j * 11;
    const w = 108 + j * 20;
    for (let i = -8; i <= 8; i++) {
      const x = i * w + (j % 2 ? w / 2 : 0) + (azar(i * 7 + j * 31) - 0.5) * 12;
      const v = azar(i * 13 + j * 57);
      if (Math.abs(x) > 1250) continue;
      if (!seco) s += `<rect x="${n(x - w * 0.46)}" y="${n(y)}" width="${n(w * 0.92)}" height="${n(h - 6)}" rx="11" fill="${tinta(col, v > 0.66 ? 0.08 : v > 0.33 ? 0.03 : -0.04)}" stroke="${tinta(col, -0.2)}" stroke-width="3"/>`;
      else if (v > 0.6) s += raya(`M${n(x)} ${n(y + 14)}q${n(w * 0.2)} -9 ${n(w * 0.42)} 0`, 5, tinta(col, v > 0.8 ? 0.25 : -0.2));
    }
    y += h;
  }
  return s;
}
export const sombra = (x: number, w: number, k = 0.3) => `<ellipse cx="${n(x)}" cy="6" rx="${n(w)}" ry="${n(w * 0.13)}" fill="${INK}" opacity="${k}"/>`;

/* ------------------------------------------------ fachadas */
export const maceta = (x: number, y: number, k: number, col: string, fl: string) => g(`translate(${n(x)} ${n(y)}) scale(${k})`, [[-24, -62, -30], [-10, -84, -12], [10, -86, 10], [26, -64, 30], [0, -64, 0]].map(([a, b, r]) => raya(`M0 -34Q${a * 0.3} ${b * 0.8} ${a} ${b}`, 5, '#3f7030') + `<ellipse cx="${a * 0.7}" cy="${b * 0.72}" rx="15" ry="7" transform="rotate(${r + 40} ${a * 0.7} ${b * 0.72})" fill="${H.verde}" stroke="${INK}" stroke-width="4"/>` + [0, 72, 144, 216, 288].map((q) => `<ellipse cx="${a}" cy="${b - 8}" rx="6" ry="8" transform="rotate(${q} ${a} ${b})" fill="${fl}" stroke="${INK}" stroke-width="2.5"/>`).join('') + ci(a, b, 5, H.amar, 2.5)).join('') + f('M-30 -40H30L22 0H-22Z', col, 6) + rect(-34, -46, 68, 14, tinta(col, 0.12), 6) + raya('M-20 -22l8 8l8 -8l8 8l8 -8l8 8', 4, H.crema));
const ladrillos = (x: number, y: number) => g(`translate(${n(x)} ${n(y)})`, f('M-44 -10Q-30 -38 0 -34Q30 -42 44 -12Q52 14 24 26Q-6 36 -34 24Q-54 14 -44 -10Z', '#b85a3a', 4) + raya('M-40 -8H42M-44 10H40M-14 -30V-8M18 -32V-8M-28 -8V10M4 -8V10M30 -8V10M-10 10V28M18 10V26', 4, '#e6b89a'));
export interface Fachada {w: number; h: number; col: string; puerta?: string; balcon?: boolean; toldo?: [string, string]; letrero?: string; noche?: boolean; /** sin parches de ladrillo: pared limpia detrás de los personajes */ liso?: boolean; techo?: 'teja' | 'cornisa'; sem?: number}
/** casa de pueblo: rodapié, cornisa, zaguán, balcones de herrería y macetas */
export function casa(u: string, x: number, c: Fachada) {
  const {w, h, col, sem = 1} = c;
  const pieza = piezas(u);
  const osc = tinta(col, -0.2);
  const luz = tinta(col, 0.3);
  const crema = '#fff6e2';
  const ventana = (vx: number, vy: number, balc: boolean, i: number) => {
    const vw = 84;
    const vh = balc ? 156 : 118;
    return g(`translate(${n(vx)} ${n(vy)})`, rect(-vw / 2 - 14, -vh - 14, vw + 28, vh + 20, crema, 6) + f(`M${-vw / 2 - 22} ${-vh - 14}H${vw / 2 + 22}L${vw / 2 + 12} ${-vh - 32}H${-vw / 2 - 12}Z`, crema, 6) + rect(-vw / 2, -vh, vw, vh, c.noche ? H.amar : '#35506b', 6) + f(`M${-vw / 2 + 6} ${-vh + 40}L${-vw / 2 + 36} ${-vh + 5}H${-vw / 2 + 54}L${-vw / 2 + 6} ${-vh + 62}Z`, '#fff', 0, 'opacity=".3"') + f(`M${-vw / 2} ${-vh}Q${-vw * 0.1} ${-vh * 0.6} ${-vw / 2} ${-vh * 0.24}ZM${vw / 2} ${-vh}Q${vw * 0.1} ${-vh * 0.6} ${vw / 2} ${-vh * 0.24}Z`, crema, 4) + raya(`M0 ${-vh}V0M${-vw / 2} ${-vh * 0.55}H${vw / 2}`, 5)
      + [-1, 1].map((k) => rect(k * (vw / 2 + 24) - 13, -vh - 4, 26, vh, tinta(col, -0.38), 5) + raya(Array.from({length: Math.floor(vh / 15)}, (_, q) => `M${k * (vw / 2 + 24) - 7} ${-vh + 8 + q * 15}h14`).join(''), 4, tinta(col, -0.1))).join('')
      + (balc ? rect(-vw / 2 - 40, 0, vw + 80, 14, '#8a7a6a', 5) + raya(Array.from({length: 11}, (_, q) => `M${-vw / 2 - 34 + q * 15.2} 0V-58`).join('') + `M${-vw / 2 - 38} -58H${vw / 2 + 38}`, 6) + raya([0, 1, 2, 3, 4].map((q) => `M${-vw / 2 - 26 + q * 30.4} -30q8 -16 15 0q-7 14 -15 0`).join(''), 4) : '')
      + maceta(-24 + (i % 2) * 40, balc ? 0 : 6, 0.62, H.terra, [H.rosa, H.amar, '#fff'][i % 3]));
  };
  const cols = w > 330 ? [-w * 0.27, w * 0.27] : [0];
  const alto2 = h > 560;
  const px = c.puerta === 'izq' ? -w * 0.24 : c.puerta === 'der' ? w * 0.24 : 0;
  const puerta = c.puerta ? g(`translate(${n(px)} 0)`, f('M-86 0V-206Q-86 -270 0 -270Q86 -270 86 -206V0Z', crema, 6) + f('M-64 0V-200Q-64 -248 0 -248Q64 -248 64 -200V0Z', tinta(H.cafe, -0.1), 6) + raya('M0 -248V0M-64 -196H64', 5) + [-1, 1].map((k) => [-176, -96].map((y) => rect(k * 33 - 20, y, 40, 62, tinta(H.cafe, 0.16), 5) + raya(`M${k * 33 - 10} ${y + 10}h20v42h-20Z`, 3.5, tinta(H.cafe, -0.3))).join('')).join('') + raya('M-44 -206q20 -30 44 -30q24 0 44 30M-22 -206q8 -16 22 -18q14 2 22 18', 5, H.amar) + ci(12, -104, 7, H.amar, 4) + ci(-12, -104, 7, H.amar, 4) + rect(-98, -10, 196, 16, '#b8a68e', 5)) : '';
  const cuerpo = pieza('w', `M${-w / 2} 40V${-h}H${w / 2}V40Z`, col, 8,
    raya(Array.from({length: Math.floor(h / 46)}, (_, i) => `M${n(-w / 2 + azar(i + sem) * w * 0.7)} ${-60 - i * 46}h${n(24 + azar(i + sem * 3) * 40)}`).join(''), 5, i2(col)) + (c.liso ? '' : ladrillos(-w * 0.36, -h * 0.42) + (w > 300 ? ladrillos(w * 0.38, -h * 0.72) : ''))
    + rect(-w / 2, -96, w, 140, osc) + raya(`M${-w / 2} -96H${w / 2}`, 6) + raya(`M${-w / 2} -84H${w / 2}`, 4, luz) + raya(Array.from({length: Math.ceil(w / 60)}, (_, i) => `M${-w / 2 + 30 + i * 60} -80V-10`).join(''), 4, tinta(col, -0.32))
    + f(`M${-w / 2} ${-h}h18V40h-18Z`, '#fff', 0, 'opacity=".22"') + f(`M${w / 2 - 34} ${-h}h34V40h-34Z`, INK, 0, 'opacity=".14"'));
  const remate = c.techo === 'teja'
    ? f(`M${-w / 2 - 26} ${-h + 6}L${-w / 2 + 14} ${-h - 74}H${w / 2 - 14}L${w / 2 + 26} ${-h + 6}Z`, '#c2512f', 7) + raya(Array.from({length: Math.floor(w / 30)}, (_, i) => { const k = (i + 0.5) / Math.floor(w / 30) - 0.5; return `M${n(k * (w - 28))} ${-h - 70}L${n(k * (w + 44))} ${-h}`; }).join(''), 5, '#8c3520') + raya(Array.from({length: Math.floor((w + 44) / 30)}, (_, i) => `M${n(-w / 2 - 22 + i * 30)} ${-h + 4}q15 20 30 0`).join(''), 6)
    : rect(-w / 2 - 14, -h - 28, w + 28, 32, crema, 6) + rect(-w / 2 - 24, -h - 46, w + 48, 20, crema, 6) + raya(Array.from({length: Math.floor(w / 24)}, (_, i) => `M${n(-w / 2 + 6 + i * 24)} ${-h - 20}v15`).join(''), 9, '#d9c9a4');
  const toldo = c.toldo ? g(`translate(${n(-px || 0)} ${alto2 ? -232 : -h * 0.62})`, Array.from({length: 7}, (_, i) => { const a = -98 + i * 28; return f(`M${n(a * 0.86)} -64H${n((a + 28) * 0.86)}L${a + 28} 0Q${a + 14} 26 ${a} 0Z`, c.toldo![i % 2], 5); }).join('') + rect(-90, -72, 180, 12, tinta(H.cafe, 0), 5)) : '';
  const aparador = c.toldo ? g(`translate(${n(-px || 0)} 0)`, rect(-84, -224, 168, 126, '#ffe9a8', 6) + [[-52, H.terra], [0, H.turq], [50, H.rosa]].map(([a, q], i) => g(`translate(${a} -106)`, i === 1 ? f('M-20 0Q-28 -40 -10 -52V-66H10V-52Q28 -40 20 0Z', q as string, 5) : ci(0, -22, 20, q as string, 5) + raya('M-12 -22h24M0 -34v24', 4, H.crema))).join('') + raya('M-84 -160H84', 5) + [-54, -10, 40].map((a, i) => rect(a - 14, -200, 28, 38, [H.ocre, H.azul, H.verde][i], 4) + rect(a - 14, -190, 28, 10, H.crema)).join('') + rect(-94, -102, 188, 16, H.cafe, 5)) : '';
  const let1 = c.letrero ? g(`translate(0 ${alto2 ? -336 : -h + 60})`, rect(-w * 0.42, -34, w * 0.84, 60, crema, 6) + rect(-w * 0.42 + 8, -26, w * 0.84 - 16, 44, 'none', 0, `stroke="${H.terra}" stroke-width="3"`) + txt(0, 11, c.letrero, Math.min(40, (w * 1.1) / c.letrero.length), {fam: "'Unbounded', sans-serif", peso: 800, col: H.vino})) : '';
  return g(`translate(${n(x)} 0)`, cuerpo + cols.map((q, i) => (alto2 ? ventana(q, -h + 210, !!c.balcon, i + sem) : '') + (!c.puerta && !c.toldo ? ventana(q, -130, false, i + sem + 1) : c.puerta && !c.toldo && w > 330 && Math.sign(q) !== Math.sign(px || -1) ? ventana(q, -130, false, i + sem + 2) : '')).join('') + puerta + aparador + toldo + let1 + remate);
}
const i2 = (c: string) => tinta(c, -0.12);

export function farol(x: number, k: number, enc = false) {
  return g(`translate(${n(x)} 0) scale(${k})`, (enc ? halo(`farol${Math.round(x)}`, 0, -540, 190, 0.75) : '') + f('M-30 0L-20 -40H20L30 0Z', '#3b4a55', 6) + rect(-9, -470, 18, 434, '#3b4a55', 6) + ci(0, -250, 16, '#3b4a55', 6) + raya('M-46 -458Q-40 -482 0 -470Q40 -482 46 -458', 12) + raya('M-46 -458Q-40 -482 0 -470Q40 -482 46 -458', 4, '#6d8494') + f('M-26 -486H26L38 -590H-38Z', enc ? '#fff0b0' : '#dfe9ec', 6) + raya('M0 -486V-590M-32 -540H32', 4) + (enc ? f('M0 -556Q14 -532 0 -510Q-14 -532 0 -556Z', H.ocre, 4) : '') + f('M-46 -590H46L22 -626H-22Z', '#3b4a55', 6) + ci(0, -636, 9, '#3b4a55', 5));
}
/** templo colonial con dos torres, campanas y portada */
export function iglesia(u: string, x: number, k: number, t = 0) {
  const pieza = piezas(u);
  const [P, P2c, V] = ['#e8b48a', '#c98a62', '#7c4a3a'];
  const torre = (s: number) => g(`translate(${s * 196} 0)`, pieza(`t${s}`, 'M-74 40V-560H74V40Z', P, 7, raya(Array.from({length: 13}, (_, i) => `M-74 ${-i * 44}H74M${i % 2 ? -30 : 10} ${-i * 44}v-44`).join(''), 3.5, P2c) + rect(40, -560, 34, 600, INK, 0, 'opacity=".13"')) + rect(-86, -582, 172, 24, '#f6d9b4', 6) + pieza(`c${s}`, 'M-62 -582V-730H62V-582Z', P, 7, raya('M-62 -640H62', 3.5, P2c)) + f('M-34 -582V-660Q-34 -700 0 -700Q34 -700 34 -660V-582Z', V, 6) + g(`rotate(${n(Math.sin(t * 5 + s) * 9)} 0 -690)`, f('M-20 -612Q-18 -664 0 -668Q18 -664 20 -612Z', H.ocre, 5) + ci(0, -606, 6, H.amar, 4)) + rect(-74, -748, 148, 20, '#f6d9b4', 6) + f('M-60 -748Q-56 -826 0 -836Q56 -826 60 -748Z', H.azul, 7) + raya('M-30 -748Q-30 -804 0 -834Q30 -804 30 -748M0 -834V-748', 4, '#8fb3dd') + raya('M0 -836V-890M-16 -868H16', 14) + raya('M0 -836V-890M-16 -868H16', 5, H.amar) + rect(-28, -470, 56, 84, V, 6) + raya('M0 -470v84M-28 -430h56', 4, P));
  return g(`translate(${n(x)} 0) scale(${k})`, f('M-120 -560Q-110 -720 0 -736Q110 -720 120 -560Z', H.ocre, 7) + raya('M-60 -560Q-56 -690 0 -734Q56 -690 60 -560', 5, '#b8701a') + raya('M0 -736V-800M-18 -776H18', 14) + raya('M0 -736V-800M-18 -776H18', 5, H.amar)
    + pieza('n', 'M-126 40V-500Q-126 -540 -80 -548Q-60 -606 0 -612Q60 -606 80 -548Q126 -540 126 -500V40Z', '#f0c498', 7, raya(Array.from({length: 12}, (_, i) => `M-126 ${-i * 46}H126M${i % 2 ? -80 : -40} ${-i * 46}v-46M${i % 2 ? 40 : 84} ${-i * 46}v-46`).join(''), 3.5, P2c))
    + ci(0, -470, 48, '#f6d9b4', 7) + ci(0, -470, 32, V, 5) + raya(Array.from({length: 4}, (_, i) => { const a = (i * Math.PI) / 4; return `M${n(-32 * Math.cos(a))} ${n(-470 - 32 * Math.sin(a))}L${n(32 * Math.cos(a))} ${n(-470 + 32 * Math.sin(a))}`; }).join(''), 4, '#f6d9b4')
    + rect(-92, -370, 26, 374, '#f6d9b4', 6) + rect(66, -370, 26, 374, '#f6d9b4', 6) + raya('M-86 -350V-10M-72 -350V-10M72 -350V-10M86 -350V-10', 3.5, P2c) + rect(-108, -396, 216, 28, '#f6d9b4', 6) + f('M-54 0V-240Q-54 -304 0 -304Q54 -304 54 -240V0Z', V, 6) + raya('M0 -304V0M-54 -210H54M-36 -180h20v60h-20ZM16 -180h20v60h-20ZM-36 -90h20v60h-20ZM16 -90h20v60h-20Z', 4, '#b07a5c')
    + torre(-1) + torre(1));
}
/** casa medieval de vigas */
export function casaVigas(u: string, x: number, w: number, h: number, col: string, tejas: string, s = 1) {
  const pieza = piezas(u);
  const V = '#5a3a26';
  const b = (d: string) => raya(d, 24) + raya(d, 13, V) + raya(d, 3, tinta(V, 0.3), 'stroke-dasharray="22 14"');
  const vent = (a: number, y: number) => rect(a - 34, y - 78, 68, 84, V, 6) + rect(a - 25, y - 69, 50, 66, '#f7d27a', 4) + raya(`M${a - 25} ${y - 47}l50 44M${a - 25} ${y - 25}l25 22M${a - 25} ${y - 69}l50 44M${a} ${y - 69}l25 22M${a + 25} ${y - 47}l-50 44M${a + 25} ${y - 69}l-50 44M${a} ${y - 69}l-25 22M${a + 25} ${y - 25}l-25 22`, 3) + rect(a - 42, y + 4, 84, 12, V, 5);
  return g(`translate(${n(x)} 0)`, pieza('w', `M${-w / 2} 40V${-h}H${w / 2}V40Z`, col, 8, raya(Array.from({length: 14}, (_, i) => `M${n((azar(i + s) - 0.5) * w)} ${n(-azar(i * 3 + s) * h)}h26`).join(''), 5, tinta(col, -0.14)) + rect(-w / 2, -70, w, 120, '#a59c92') + raya(Array.from({length: 3}, (_, j) => `M${-w / 2} ${-70 + j * 34}H${w / 2}` + Array.from({length: 6}, (_2, i) => `M${n(-w / 2 + i * 62 + (j % 2) * 30)} ${-70 + j * 34}v34`).join('')).join(''), 4, '#6f675f') + rect(w / 2 - 30, -h, 30, h + 40, INK, 0, 'opacity=".15"'))
    + b(`M${-w / 2 + 8} -74V${-h}M${w / 2 - 8} -74V${-h}M0 -74V${-h}M${-w / 2} ${n(-h * 0.52)}H${w / 2}M${-w / 2} -74H${w / 2}M${-w / 2 + 8} ${n(-h * 0.52)}L0 ${-h}M${w / 2 - 8} ${n(-h * 0.52)}L0 ${-h}`)
    + vent(-w / 4, -h * 0.24) + (s % 2 ? vent(w / 4, -h * 0.24) : f(`M${w / 4 - 40} 0V-150Q${w / 4} -190 ${w / 4 + 40} -150V0Z`, V, 6) + raya(`M${w / 4 - 14} 0V-166M${w / 4 + 14} 0V-166M${w / 4 - 36} -110h50M${w / 4 - 36} -40h50`, 4) + ci(w / 4 + 24, -80, 6, H.amar, 4))
    + pieza('r', `M${-w / 2 - 44} ${-h + 24}L0 ${n(-h - w * 0.62)}L${w / 2 + 44} ${-h + 24}Z`, tejas, 8, raya(Array.from({length: 9}, (_, j) => Array.from({length: 14}, (_2, i) => `M${n(-w / 2 - 60 + i * 44 + (j % 2) * 22)} ${n(-h - w * 0.62 + 30 + j * 34)}q22 26 44 0`).join('')).join(''), 5, tinta(tejas, -0.3)) + f(`M0 ${n(-h - w * 0.62)}L${w / 2 + 44} ${-h + 24}H${w * 0.2}Z`, INK, 0, 'opacity=".16"')) + rect(-20, n2(-h - w * 0.12), 40, 50, V, 5) + rect(-12, n2(-h - w * 0.12) + 8, 24, 34, '#f7d27a', 4));
}
const n2 = (x: number) => Math.round(x);

/* ------------------------------------------------ utilería que se lleva en la mano (origen al centro) */
export const billete = (ladea = 0) => g(`rotate(${n(ladea)})`, rect(-66, -34, 132, 68, '#a9cf9a', 6, 'rx="6"') + rect(-57, -25, 114, 50, 'none', 0, `stroke="${H.verde}" stroke-width="3" stroke-dasharray="5 4"`) + el(30, 0, 19, 21, '#e4f0d4', 4) + f('M20 4Q24 -10 34 -8Q40 -14 44 -6L38 0Q36 12 22 12Z', H.verde) + txt(-20, 13, '200', 34, {fam: "'Unbounded', sans-serif", peso: 800, col: '#2f5a28'}));
export const moneda = (r = 26) => ci(0, 0, r, H.amar, 6) + ci(0, 0, r * 0.72, 'none') + `<circle r="${n(r * 0.7)}" fill="none" stroke="#b8701a" stroke-width="4" stroke-dasharray="3 5"/>` + raya(`M0 ${n(-r * 0.42)}V${n(r * 0.42)}M${n(-r * 0.36)} 0H${n(r * 0.36)}`, 5, '#b8701a') + raya(`M${n(-r * 0.6)} ${n(-r * 0.3)}Q${n(-r * 0.4)} ${n(-r * 0.62)} 0 ${n(-r * 0.66)}`, 4, '#fff6cf');
export const lupa = () => raya('M26 30L78 92', 30) + raya('M26 30L78 92', 17, H.cafe) + ci(0, 0, 52, H.amar, 7) + ci(0, 0, 38, '#d9eef2', 6) + raya('M-22 -8Q-18 -24 -2 -26', 7, '#fff');
export const mono = (k: number, col = H.terra) => g(`scale(${n(k * 1000) / 1000})`, f('M-6 2L-26 58L-40 46L-14 0ZM6 2L28 56L42 42L14 0Z', col, 6) + f('M0 0Q-26 -42 -64 -26Q-74 0 -60 22Q-28 28 0 0ZM0 0Q26 -42 64 -26Q74 0 60 22Q28 28 0 0Z', col, 7) + raya('M-14 -4Q-34 -14 -50 -6M-16 6Q-34 10 -46 8M14 -4Q34 -14 50 -6M16 6Q34 10 46 8', 4.5, tinta(col, 0.45)) + rect(-14, -14, 28, 28, tinta(col, -0.1), 6, 'rx="8"'));

/* ------------------------------------------------ gallina prestada */
export function gallina(u: string, t: number, {anda = 0, adorno = [0, 0, 0], susto = 0}: {anda?: number; adorno?: [number, number, number]; susto?: number} = {}) {
  const pieza = piezas(u);
  const C1 = '#b9572f';
  const pata = (k: number) => { const s = Math.sin(anda * 9 + (k > 0 ? Math.PI : 0)); const a = Math.max(0, s) * 16 * (anda ? 1 : 0); const d = `M${-4 + k * 20} -44L${n(-4 + k * 20 + s * (anda ? 9 : 0))} ${n(-a)}m-20 0h30m-14 0l4 9`; return raya(d, 14) + raya(d, 6, H.ocre); };
  const cab = Math.sin(t * 6) * 3 * (1 + susto);
  const pl = (d: string, c: string) => f(d, c, 7);
  return pata(-1) + pata(1) + pl('M58 -92Q110 -118 116 -200Q136 -178 134 -150Q160 -176 164 -198Q176 -160 156 -122Q176 -128 186 -140Q172 -84 96 -54Z', '#24504f') + raya('M92 -90Q124 -120 124 -168M110 -76Q148 -108 156 -160M116 -70Q150 -86 172 -118', 5, '#5fa79b')
    + pieza('g', 'M-82 -168C-86 -118 -100 -96 -88 -62C-70 -20 40 -16 78 -54C98 -76 104 -104 100 -120C80 -112 62 -116 44 -122C10 -132 -14 -138 -20 -172Z', C1, 8, raya(Array.from({length: 6}, (_, j) => Array.from({length: 11}, (_2, i) => `M${-104 + i * 20 + (j % 2) * 10} ${-134 + j * 19}q10 15 20 0`).join('')).join(''), 4, '#8a3a1c') + f('M-90 -176H-10Q-16 -140 -30 -118Q-60 -108 -92 -116Z', '#e8a24a') + raya([-78, -64, -50, -36].map((x) => `M${x} -150l3 16M${x + 6} -132l3 14`).join(''), 4, '#a35a1e') + f('M-60 -30Q0 -14 60 -38V0H-60Z', INK, 0, 'opacity=".18"'))
    + g(`rotate(${n(-14 * susto + Math.sin(t * 17) * 10 * susto)} -8 -92)`, pieza('a', 'M-30 -98Q10 -118 56 -84Q64 -70 48 -64Q50 -52 34 -52Q30 -40 12 -44Q-26 -52 -30 -98Z', '#d06a36', 7, raya('M-14 -88Q14 -90 44 -74M-10 -76Q12 -76 34 -62M-2 -64Q10 -62 20 -54', 5, '#8a3a1c')))
    + g(`translate(${n(cab)} 0) rotate(${n(cab)} -50 -170)`, [[-70, -224, 15], [-52, -234, 17], [-34, -224, 14]].map(([x, y, r]) => ci(x, y, r, H.terra, 6)).join('') + el(-52, -186, 40, 37, '#e8a24a', 8) + raya('M-80 -168l5 8M-70 -160l4 7M-30 -164l-3 8M-40 -158l-2 8', 4, '#a35a1e')
      + ci(-66, -192, 12, '#fff', 5.5) + ci(-36, -194, 12, '#fff', 5.5) + ci(-68, -191, 5.5, INK) + ci(-39, -193, 5.5, INK) + ci(-66, -193, 2, '#fff') + ci(-37, -195, 2, '#fff') + el(-60, -160, 8, 14, H.terra, 5) + f(`M-70 -182L-98 ${n(-172 - 3 * susto)}L-68 -168Z`, H.ocre, 6) + (susto > 0.3 ? f('M-70 -168L-90 -158L-64 -162Z', H.terra, 5) : ''))
    + (adorno[0] > 0 ? g('translate(-50 -240)', mono(0.72 * adorno[0], H.rosa)) : '') + (adorno[1] > 0 ? g('translate(-56 -136)', mono(0.62 * adorno[1], H.turq)) : '') + (adorno[2] > 0 ? g('translate(128 -128) rotate(24)', mono(0.7 * adorno[2], H.amar)) : '');
}
/** burro para el mundo al revés (acostado en la espalda, patas al aire) */
export function burro(u: string, t: number) {
  const pieza = piezas(u);
  const G1 = '#a49aa8';
  const pata = (x: number, i: number) => { const s = Math.sin(t * 9 + i * 1.6) * 12; const d = `M${x} -86Q${n(x + s * 0.4)} -130 ${n(x + s)} -166`; return raya(d, 34) + raya(d, 20, i % 2 ? '#8d8392' : G1) + g(`translate(${n(x + s)} -170)`, f('M-15 6H15L12 -14H-12Z', '#3b2c3f', 6)); };
  return [-74, 60].map((x, i) => pata(x, i * 2)).join('') + raya('M120 -50Q160 -40 158 0', 16) + raya('M120 -50Q160 -40 158 0', 7, G1) + f('M150 -6L166 -6L164 28L152 28Z', '#3b2c3f', 5)
    + pieza('b', 'M-120 -60Q-112 -104 0 -104Q118 -104 128 -56Q124 -4 0 0Q-112 0 -120 -60Z', G1, 8, f('M-90 -110Q0 -70 100 -108V-140H-90Z', '#e6dfe6') + f('M-60 0Q-50 -50 -14 -56Q40 -58 54 0Z', H.terra, 5) + raya('M-48 -10l12 -12l12 12l12 -12l12 12l12 -12l12 12l12 -12', 5, H.amar) + raya('M70 -70l10 6M84 -50l10 6M-90 -50l10 4', 4, '#776d7d'))
    + [-46, 88].map((x, i) => pata(x, i * 2 + 1)).join('')
    + g(`translate(-128 -56) rotate(${n(Math.sin(t * 5) * 6)})`, f('M-30 6Q-20 60 -44 88Q-70 60 -52 4ZM-4 10Q14 62 -2 94Q-28 70 -26 10Z', G1, 7) + f('M-40 20Q-36 50 -46 70Q-58 48 -48 18Z', '#f6b7a4') + pieza('h', 'M20 -36Q-40 -48 -92 -30Q-118 -16 -106 6Q-60 34 -4 26Q26 10 20 -36Z', G1, 8, f('M-120 -50H-78Q-70 0 -84 40H-120Z', '#e6dfe6')) + ci(-34, 0, 13, '#fff', 5.5) + ci(-8, -2, 13, '#fff', 5.5) + ci(-36, 4, 6, INK) + ci(-10, 2, 6, INK) + ci(-100, -8, 4, INK) + ci(-94, 8, 4, INK) + raya('M-94 22Q-80 12 -66 20', 5));
}

/* ------------------------------------------------ regalo y confeti */
export function regalo(u: string, col = H.turq, cinta = H.terra) {
  const pieza = piezas(u);
  return pieza('b', 'M-112 0V-150H112V0Z', col, 9, [-88, -52, 52, 88].map((x, i) => [-124, -84, -44, -8].map((y, j) => ((i + j) % 2 ? f(`M${x - 12} ${y}q8 -14 14 -4q8 -10 14 -8q-2 12 -10 14q-6 12 -18 8Z`, tinta(col, 0.5)) : ci(x, y, 6, H.amar))).join('')).join('') + rect(-24, -160, 48, 170, cinta) + raya('M-24 -160V0M24 -160V0', 5) + raya('M-12 -160V0M12 -160V0', 3.5, H.amar, PESP) + rect(72, -160, 50, 170, INK, 0, 'opacity=".15"'))
    + pieza('t', 'M-126 -146V-198H126V-146Z', tinta(col, 0.1), 9, rect(-26, -210, 52, 80, cinta) + raya('M-26 -210V-140M26 -210V-140', 5) + raya('M-126 -190H126', 5, tinta(col, 0.5))) + g('translate(0 -206)', mono(1.35, cinta)) + g('translate(74 -164) rotate(14)', raya('M-30 -26L0 0', 5) + f('M-14 -6H60V40H-14Z', H.crema, 6) + ci(-2, 16, 4, INK) + raya('M12 10H48M12 24H40', 4, H.vino));
}
export const confeti = (t: number, t0: number, x: number, y: number, q = 26, R = 420) => { const w = (t - t0) / 1.3; if (w < 0 || w > 1) return ''; const cols = [H.terra, H.amar, H.turq, H.rosa, H.crema, H.azul]; return Array.from({length: q}, (_, i) => { const a = -Math.PI * (0.08 + 0.84 * azar(i + 3)); const v = R * (0.5 + 0.7 * azar(i * 3 + 1)); const e = 1 - (1 - w) ** 2.4; return g(`translate(${n(x + Math.cos(a) * v * e)} ${n(y + Math.sin(a) * v * e + 620 * w * w)}) rotate(${n(w * 720 * (azar(i) - 0.5) + i * 40)}) scale(${n((1 - w * w * 0.7) * 100) / 100} ${n(Math.cos(w * 14 + i) * 100) / 100})`, i % 3 ? rect(-11, -7, 22, 14, cols[i % 6], 4) : ci(0, 0, 9, cols[i % 6], 4)); }).join(''); };
export const golpe = (t: number, t0: number, x: number, y: number, r = 150, col = '#fff') => { const w = (t - t0) / 0.42; if (w < 0 || w > 1) return ''; const e = 1 - (1 - w) ** 3; return Array.from({length: 13}, (_, i) => { const a = (i / 13) * Math.PI * 2 + 0.2; const [q0, q1] = [r * (0.62 + 0.75 * e), r * (0.8 + 0.75 * cl(e * 1.2) + (i % 2) * 0.12)]; const m = 24 * (1 - w); const P = (q: number, o: number) => `${n(x + Math.cos(a) * q - Math.sin(a) * o)} ${n(y + Math.sin(a) * q + Math.cos(a) * o)}`; return f(`M${P(q0, 0)}L${P(q1, m)}L${P(q1 + m * 0.6, 0)}L${P(q1, -m)}Z`, i % 2 ? col : H.amar, 6); }).join(''); };
export const destellos = (t: number, x: number, y: number, R: number, q: number, col = '#fff') => Array.from({length: q}, (_, i) => { const a = i * 2.4; const r = R * (0.7 + 0.4 * azar(i)); const s = Math.max(0, Math.sin(t * 5 + i * 1.7)) * 20; return s < 2 ? '' : f(`M${n(x + Math.cos(a) * r)} ${n(y + Math.sin(a) * r * 0.7 - s)}q${n(s * 0.14)} ${n(s * 0.86)} ${n(s)} ${n(s)}q${n(-s * 0.86)} ${n(s * 0.14)} ${n(-s)} ${n(s)}q${n(-s * 0.14)} ${n(-s * 0.86)} ${n(-s)} ${n(-s)}q${n(s * 0.86)} ${n(-s * 0.14)} ${n(s)} ${n(-s)}Z`, col, 4); }).join('');

/* ------------------------------------------------ charolita y juguetes */
/** charola de hojalata vista tantito desde arriba; `brillo` 0–1 barre la luz */
export function charola(u: string, rx: number, brillo = -1, ry = rx * 0.3) {
  const pieza = piezas(u);
  const Q = 28;
  const onda = (a: number, b: number) => { let d = ''; for (let i = 0; i <= Q; i++) { const [p, m] = [(i / Q) * Math.PI * 2, ((i - 0.5) / Q) * Math.PI * 2]; d += i ? `Q${n(Math.cos(m) * a * 1.07)} ${n(Math.sin(m) * b * 1.1)} ${n(Math.cos(p) * a)} ${n(Math.sin(p) * b)}` : `M${n(a)} 0`; } return `${d}Z`; };
  return g(`translate(0 ${n(rx * 0.07)})`, f(onda(rx, ry), '#5d7383', 8)) + pieza('o', onda(rx, ry), H.lata, 8,
    Array.from({length: Q}, (_, i) => { const p = (i / Q) * Math.PI * 2; return el(Math.cos(p) * rx * 0.9, Math.sin(p) * ry * 0.9, rx * 0.024, rx * 0.015, i % 2 ? H.lata2 : '#fff') ; }).join('') + `<ellipse rx="${n(rx * 0.8)}" ry="${n(ry * 0.78)}" fill="#b9c8d2" stroke="${INK}" stroke-width="6"/><ellipse cy="${n(ry * 0.06)}" rx="${n(rx * 0.74)}" ry="${n(ry * 0.7)}" fill="#e6eef2"/>`
    + Array.from({length: 16}, (_, i) => { const p = (i / 16) * Math.PI * 2; return raya(`M${n(Math.cos(p) * rx * 0.5)} ${n(Math.sin(p) * ry * 0.46)}Q${n(Math.cos(p + 0.16) * rx * 0.62)} ${n(Math.sin(p + 0.16) * ry * 0.58)} ${n(Math.cos(p) * rx * 0.68)} ${n(Math.sin(p) * ry * 0.62)}Q${n(Math.cos(p - 0.16) * rx * 0.62)} ${n(Math.sin(p - 0.16) * ry * 0.58)} ${n(Math.cos(p) * rx * 0.5)} ${n(Math.sin(p) * ry * 0.46)}`, 4, H.lata2); }).join('') + `<ellipse rx="${n(rx * 0.42)}" ry="${n(ry * 0.38)}" fill="none" stroke="${H.lata2}" stroke-width="5" stroke-dasharray="3 9"/>`
    + (brillo >= 0 && brillo <= 1 ? g(`translate(${n((brillo * 2.8 - 1.4) * rx)} 0) skewX(-24)`, rect(-46, -ry * 1.2, 70, ry * 2.4, '#fff', 0, 'opacity=".85"') + rect(38, -ry * 1.2, 18, ry * 2.4, '#fff', 0, 'opacity=".7"')) : ''));
}
export type Juguete = 'trompo' | 'balero' | 'guitarra' | 'jarrito' | 'caballito' | 'sillita' | 'sonaja' | 'rehilete';
/** miniaturas de unos 150 de alto, paradas en y = 0; `hueco` = solo la silueta punteada */
export function juguete(u: string, q: Juguete, t: number, hueco = false): string {
  const pieza = piezas(u);
  if (hueco) {
    const d: Record<Juguete, string> = {trompo: 'M0 0L-40 -62Q-44 -92 -10 -96V-118H10V-96Q44 -92 40 -62Z', balero: 'M-9 0V-70H-30L-24 -116H24L30 -70H9V0ZM22 -140a24 24 0 1 0 .1 0Z', guitarra: 'M-34 -30Q-34 0 0 0Q34 0 34 -30Q34 -48 22 -56Q30 -84 9 -90V-150H-9V-90Q-30 -84 -22 -56Q-34 -48 -34 -30Z', jarrito: 'M-30 0Q-52 -40 -26 -74L-32 -100H32L26 -74Q52 -40 30 0Z', caballito: 'M-60 -14V-60Q-56 -84 -20 -76L20 -84L36 -128L62 -112L70 -92L46 -88L50 -14Z', sillita: 'M-34 0V-124H34V0H22V-40H-22V0Z', sonaja: 'M-7 0V-64Q-40 -70 -38 -102Q-34 -136 0 -138Q34 -136 38 -102Q40 -70 7 -64V0Z', rehilete: 'M-5 0V-80L-46 -88L-14 -104L-22 -146L6 -112L46 -122L20 -92L34 -54L5 -76V0Z'};
    return f(d[q], 'none') + raya(d[q], 6, '#fff', 'stroke-dasharray="12 11"');
  }
  switch (q) {
    case 'trompo': return g(`rotate(${n(Math.sin(t * 8) * 7)})`, f('M-6 -14L0 4L6 -14Z', H.lata2, 5) + pieza('a', 'M0 -8L-40 -62Q-44 -96 0 -98Q44 -96 40 -62Z', H.terra, 7, rect(-50, -76, 100, 12, H.amar) + rect(-50, -56, 100, 9, H.turq) + raya('M-40 -42h80', 4, H.crema) + g(`translate(${n(((t * 60) % 40) - 20)} 0)`, raya('M-30 -96l-10 40M0 -96v80M30 -96l10 40', 4, INK, 'opacity=".3"'))) + rect(-9, -120, 18, 24, H.crema, 6, 'rx="5"'));
    case 'balero': return raya(`M0 -116Q-46 -160 ${n(-34 + Math.sin(t * 5) * 8)} -70`, 4) + g(`translate(${n(-34 + Math.sin(t * 5) * 8)} -46)`, ci(0, 0, 25, H.turq, 7) + raya('M-22 -8Q0 2 22 -8M-22 8Q0 18 22 8', 5, H.amar) + ci(-8, -10, 5, '#fff')) + rect(-7, -120, 14, 60, H.crema, 6, 'rx="6"') + pieza('b', 'M-12 0V-14L-6 -20V-48L-22 -66H22L6 -48V-20L12 -14V0Z', H.rosa, 6, raya('M-20 -34H20M-20 -8H20', 6, H.amar));
    case 'guitarra': return g('rotate(6)', rect(-7, -148, 14, 70, H.cafe, 6) + rect(-12, -166, 24, 24, tinta(H.cafe, -0.25), 6, 'rx="4"') + pieza('g', 'M-34 -30Q-34 0 0 0Q34 0 34 -30Q34 -48 22 -56Q30 -90 0 -92Q-30 -90 -22 -56Q-34 -48 -34 -30Z', H.ocre, 7, raya('M-28 -30Q-28 -6 0 -6Q28 -6 28 -30', 4, H.vino, 'stroke-dasharray="4 5"')) + ci(0, -48, 11, INK) + ci(0, -48, 14, 'none') + rect(-13, -22, 26, 7, H.cafe, 4) + raya('M-3 -150V-20M3 -150V-20', 2.5, '#fff') + raya('M-16 -160h6M10 -160h6M-16 -150h6M10 -150h6', 5));
    case 'jarrito': return raya('M34 -72Q68 -66 56 -34Q48 -18 32 -22', 17) + raya('M34 -72Q68 -66 56 -34Q48 -18 32 -22', 7, '#b5562c') + pieza('j', 'M-28 0Q-54 -38 -28 -74L-34 -98H34L28 -74Q54 -38 28 0Z', '#c7663a', 7, raya('M-50 -78H50', 6, H.crema) + raya('M-50 -20H50', 5, H.crema) + f('M0 -62l7 12l14 -2l-9 11l9 11l-14 -2l-7 12l-7 -12l-14 2l9 -11l-9 -11l14 2Z', H.amar) + raya('M-34 -42h6M28 -42h6', 6, H.crema)) + el(0, -98, 34, 8, '#7a3218', 6);
    case 'caballito': return pieza('c', 'M-56 -34V-58Q-54 -82 -18 -74L18 -82L30 -124Q46 -136 60 -118L74 -98Q70 -84 52 -88L46 -34H28L22 -52H-28L-34 -34Z', H.azul, 7, ci(-30, -62, 7, H.crema) + ci(-10, -58, 6, H.crema) + ci(34, -60, 6, H.crema) + rect(-14, -92, 32, 26, H.terra) + raya('M-14 -66h32', 4, H.amar)) + raya('M26 -126Q8 -108 10 -80', 15) + raya('M26 -126Q8 -108 10 -80', 7, H.amar) + raya('M-56 -64Q-76 -56 -72 -32', 14) + raya('M-56 -64Q-76 -56 -72 -32', 6, H.amar) + ci(52, -108, 4, INK) + rect(-62, -34, 124, 12, H.ocre, 6) + [-42, 42].map((x) => ci(x, -12, 14, H.terra, 6) + ci(x, -12, 4, H.crema)).join('');
    case 'sillita': return raya('M-28 0V-122M28 0V-122', 18) + raya('M-28 0V-122M28 0V-122', 8, H.verde) + rect(-24, -112, 48, 15, H.amar, 5) + rect(-24, -86, 48, 15, H.amar, 5) + [-12, 0, 12].map((x) => ci(x, -104, 3, H.terra)).join('') + f('M-36 -56H36L42 -38H-42Z', H.palma, 6) + raya('M-30 -52L30 -42M30 -52L-30 -42M-10 -54L14 -40', 3.5, '#b8862e') + raya('M-34 -36V2M34 -36V2M-34 -16H34', 15) + raya('M-34 -36V2M34 -36V2M-34 -16H34', 6, H.verde);
    case 'sonaja': return g(`rotate(${n(Math.sin(t * 13) * 7)})`, rect(-7, -64, 14, 66, H.amar, 6, 'rx="6"') + raya('M-7 -46h14M-7 -30h14', 4, H.terra) + pieza('s', 'M0 -140A38 38 0 0 1 0 -64A38 38 0 0 1 0 -140Z', H.lata, 7, raya('M-40 -102H40', 9, H.terra) + raya('M-28 -124Q0 -112 28 -124M-28 -80Q0 -92 28 -80', 4, H.lata2) + ci(-14, -118, 6, '#fff')) + ci(0, -102, 8, H.amar, 4));
    case 'rehilete': return raya('M0 0V-90', 14) + raya('M0 0V-90', 6, H.crema) + g(`translate(0 -96) rotate(${n(t * 160)})`, [H.terra, H.amar, H.turq, H.rosa].map((c, i) => g(`rotate(${i * 90})`, f('M0 0L0 -48Q30 -44 34 -14Z', c, 6) + f('M0 0L16 -26L34 -14Z', tinta(c, -0.22), 4))).join('') + ci(0, 0, 7, H.crema, 5));
  }
}

/* ------------------------------------------------ papelería */
export const hojaPapel = (w: number, h: number, col = H.crema) => f(`M${-w / 2} ${n(-h / 2 + 6)}L${n(-w * 0.2)} ${-h / 2}L${n(w * 0.24)} ${n(-h / 2 + 5)}L${w / 2} ${n(-h / 2 - 2)}L${n(w / 2 - 5)} ${n(h * 0.1)}L${w / 2} ${h / 2}L${n(w * 0.1)} ${n(h / 2 - 5)}L${n(-w * 0.3)} ${n(h / 2 + 2)}L${-w / 2} ${n(h / 2 - 3)}L${n(-w / 2 + 5)} ${n(-h * 0.1)}Z`, col, 7);
export const vela = (t: number, k = 1) => g(`scale(${k})`, `<circle cx="0" cy="-214" r="${n(96 + 7 * Math.sin(t * 13))}" fill="${H.amar}" opacity=".25"/>` + f('M-58 0Q-54 -26 -30 -26H30Q54 -26 58 0Z', H.ocre, 7) + rect(-26, -166, 52, 142, '#fff6e2', 7) + raya('M-26 -150Q-12 -120 -14 -96M10 -166Q8 -132 18 -110', 7, '#d9cba8') + raya('M0 -166V-184', 6) + g(`translate(0 -184) skewX(${n(Math.sin(t * 9) * 8)})`, f(`M0 4Q-26 -18 0 ${n(-64 - 6 * Math.sin(t * 17))}Q26 -18 0 4Z`, H.ocre, 6) + f('M0 0Q-11 -12 0 -34Q11 -12 0 0Z', '#fff6cf')));
export const mascara = (t: number) => { const m = Math.sin(t * 6) * 4; return g(`rotate(${n(m)})`, raya('M-104 -30Q-150 0 -128 70M104 -30Q150 0 128 70', 16) + raya('M-104 -30Q-150 0 -128 70M104 -30Q150 0 128 70', 7, H.terra) + f('M-108 -76Q0 -132 108 -76Q124 40 0 116Q-124 40 -108 -76Z', H.amar, 9) + f('M-108 -76Q-60 -102 0 -103V116Q-124 40 -108 -76Z', H.terra) + raya('M-108 -76Q0 -132 108 -76Q124 40 0 116Q-124 40 -108 -76Z', 9) + raya('M0 -103V-44', 5) + raya('M-74 -36Q-48 -74 -20 -36M20 -36Q48 -74 74 -36', 13) + raya('M-86 -72Q-56 -96 -22 -74M22 -74Q56 -96 86 -72', 8) + f('M-62 12Q0 34 62 12Q52 84 0 86Q-52 84 -62 12Z', '#6b1a30', 7) + f('M-56 16Q0 36 56 16L50 34Q0 50 -50 34Z', '#fff', 4) + f('M0 -24Q-16 4 -12 8H12Q16 4 0 -24Z', H.ocre, 6) + ci(-74, 4, 15, H.crema, 0) + ci(74, 4, 15, H.terra, 0) + f('M-96 -90L-128 -150L-66 -112ZM96 -90L128 -150L66 -112Z', H.turq, 7) + ci(-130, -154, 14, H.amar, 6) + ci(130, -154, 14, H.amar, 6)); };
export const cascabelote = (r: number) => ci(0, 0, r, H.amar, 10) + raya(`M${n(-r * 0.62)} ${n(-r * 0.34)}Q${n(-r * 0.36)} ${n(-r * 0.74)} ${n(r * 0.06)} ${n(-r * 0.76)}`, r * 0.13, '#fff6cf') + raya(`M${n(-r * 0.96)} ${n(-r * 0.08)}Q0 ${n(r * 0.14)} ${n(r * 0.96)} ${n(-r * 0.08)}`, r * 0.13, '#c8801c') + raya(`M${n(-r * 0.97)} ${n(-r * 0.02)}Q0 ${n(r * 0.2)} ${n(r * 0.97)} ${n(-r * 0.02)}`, 6) + ci(-r * 0.5, r * 0.36, r * 0.1, INK) + ci(r * 0.5, r * 0.36, r * 0.1, INK) + raya(`M0 ${n(r * 0.36)}V${n(r * 0.92)}`, r * 0.15) + ci(0, r * 0.4, r * 0.17, INK) + `<path d="M${n(-r * 0.2)} ${n(-r * 0.96)}Q0 ${n(-r * 1.5)} ${n(r * 0.2)} ${n(-r * 0.96)}" fill="none" stroke="${INK}" stroke-width="${n(r * 0.18)}"/><path d="M${n(-r * 0.2)} ${n(-r * 0.96)}Q0 ${n(-r * 1.5)} ${n(r * 0.2)} ${n(-r * 0.96)}" fill="none" stroke="${H.ocre}" stroke-width="${n(r * 0.08)}"/>`;
export const nopal = (x: number, k: number, t = 0) => { const penca = (a: number, b: number, r: number, h: number) => g(`translate(${a} ${b}) rotate(${n(r + Math.sin(t * 1.4 + a) * 1.5)})`, el(0, -h * 0.5, h * 0.36, h * 0.54, '#3f7a4a', 7) + el(-h * 0.08, -h * 0.56, h * 0.22, h * 0.38, '#58995c') + raya([[-0.16, -0.3], [0.1, -0.24], [0.02, -0.52], [-0.18, -0.66], [0.18, -0.6], [0, -0.84]].map(([p, q]) => `M${n(p * h)} ${n(q * h)}l-6 -7M${n(p * h)} ${n(q * h)}l6 -7`).join(''), 4, H.crema)); return g(`translate(${n(x)} 0) scale(${k})`, penca(-6, 0, 0, 190) + penca(-48, -126, -42, 150) + penca(46, -136, 38, 156) + penca(0, -178, -4, 150) + [[-8, -330], [8, -326], [130, -262], [-146, -238]].map(([a, b]) => el(a, b, 13, 18, H.rosa, 6) + raya(`M${a - 6} ${b - 16}l6 -8l6 8`, 5, H.amar)).join('')); };
