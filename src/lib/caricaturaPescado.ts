/**
 * «El pescado de Moctezuma» (Historia MX): historia completa en caricatura, voz en off y lista de tomas.
 * Cada lugar es una pintura de cuatro o cinco planos (scripts/fondos-pescado.py) y todo se mide en px de esa pintura: la cámara es {x, y, k} = punto que
 * queda al centro de la pantalla y aumento. Lo lejano se mueve menos (`p`), lo pegado a la lente se mueve más, y lo que tapa al personaje se dibuja otra vez encima de él.
 * Personajes: scripts/hojas-historia.py y scripts/corredor-24.py → public/assets/elenco-historia/. Lo que traen en la mano sigue al puño dibujo por dibujo.
 */
import {TINTA, cl, g, golpe, mezcla, n, suave, type Src} from './caricatura';
import BOCAS from './bocasPescado.json';
import CAJAS from './fondosPescado.json';
import HOJAS from './hojasHistoria.json';

export const DURA_P = 51.9;
interface V {x: number; y: number; k: number}
type Quien = 'guajolote' | 'pelicano' | 'jesuita' | 'soldado' | 'corredor-llega' | 'corredor';
const M: Record<Quien, {w: number; h: number; cx: number; piso: number}> = {...HOJAS, corredor: {w: 1000, h: 1180, cx: 500, piso: 1130}};
const COSA = HOJAS.cosas as unknown as Record<string, [number, number]>;
const CAJA = CAJAS as unknown as Record<string, number[]>;

export const azar = (i: number) => { const x = Math.sin(i * 91.7 + 4.3) * 43758.5453; return x - Math.floor(x); };
export const r0 = (x: number, y: number, w: number, h: number, c: string, extra = '') => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${c}" ${extra}/>`;
export const foto = (href: string, x: number, y: number, w: number, h: number, extra = '') => `<image href="${href}" x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" preserveAspectRatio="none" ${extra}/>`;
/** capa pintada en su lugar */
const capa = (src: Src, a: string) => { const [x, y, w, h] = CAJA[a]; return foto(src(`assets/pescado/${a}.webp`), x, y, w, h); };
/** lo que se ve con la cámara c; p < 1 = más lejos: se corre menos respecto a x0 */
const mira = (c: V, s: string, p = 1, x0 = 0) => g(`translate(540 960) scale(${Math.round(c.k * 1e4) / 1e4}) translate(${n(-(x0 + (c.x - x0) * p))} ${n(-c.y)})`, s);
/** objeto de la lámina: (x, y) = su punto (ax, ay), en fracción del ancho y alto */
const cosa = (src: Src, a: string, x: number, y: number, e: number, o: {ax?: number; ay?: number; giro?: number; v?: 1 | -1; extra?: string} = {}) => {
  const [w, h] = COSA[a];
  return g(`translate(${n(x)} ${n(y)}) rotate(${n(o.giro ?? 0)}) scale(${n((o.v ?? 1) * e * 1e3) / 1e3} ${n(e * 1e3) / 1e3})`, foto(src(`assets/pescado/${a}.webp`), -w * (o.ax ?? 0.5), -h * (o.ay ?? 1), w, h, o.extra));
};

/* ------------------------------------------------ personajes */
interface Fig {
  q: Quien; i: number; x: number; y: number; e: number; v?: 1 | -1;
  /** en px del dibujo: detrás y delante de él; `puno` = la mano se dibuja otra vez encima de lo que trae */
  tras?: string; sobre?: string; puno?: [number, number];
  sombra?: number; sy?: number; /** ancho de más o de menos */ sx?: number; /** grados, sobre los pies */ giro?: number; filtro?: string;
}
const fig = (src: Src, id: string, f: Fig) => {
  const m = M[f.q];
  const ruta = src(`assets/elenco-historia/${f.q}/${f.q === 'corredor' ? 'corre-' : ''}${f.i}.webp`);
  const im = foto(ruta, 0, 0, m.w, m.h);
  const puno = f.puno ? `<clipPath id="${id}"><circle cx="${f.puno[0]}" cy="${f.puno[1]}" r="46"/></clipPath><g clip-path="url(#${id})">${im}</g>` : '';
  const sy = f.sy ?? 1;
  return (f.sombra === 0 ? '' : `<ellipse cx="${n(f.x)}" cy="${n(f.y + 4)}" rx="${n((f.sombra ?? 190) * f.e)}" ry="${n(24 * f.e)}" fill="#2a1420" opacity=".28"/>`)
    + g(`translate(${n(f.x)} ${n(f.y)}) rotate(${n(f.giro ?? 0)}) scale(${n((f.v ?? 1) * f.e * (2 - sy) * (f.sx ?? 1) * 1e3) / 1e3} ${n(f.e * sy * 1e3) / 1e3}) translate(${-m.cx} ${-m.piso})`, (f.tras ?? '') + (f.filtro ? `<g filter="${f.filtro}">${im}</g>` : im) + (f.sobre ?? '') + puno);
};
/** el dibujo que toca: [segundo, dibujo] …; entre dos marcas pasa por todos los de en medio */
export const toca = (t: number, l: [number, number][]) => {
  let j = 0;
  while (j < l.length - 1 && t >= l[j + 1][0]) j++;
  if (j === l.length - 1 || t < l[0][0]) return l[j][1];
  const [[ta, a], [tb, b]] = [l[j], l[j + 1]];
  return a + Math.sign(b - a) * Math.min(Math.abs(b - a), Math.floor((t - ta) / (tb - ta) * (Math.abs(b - a) + 1) + 1e-6));
};

/** actuación escrita dibujo por dibujo: [segundo, 'dibujos', dibujos por segundo]; el último se queda hasta la siguiente marca */
export const serie = (t: number, l: [number, string, number?][]) => {
  let j = 0;
  while (j < l.length - 1 && t >= l[j + 1][0] - 1e-6) j++;
  const [a, d, v = 12] = l[j];
  const q = d.split(' ').map(Number);
  return q[cl(Math.floor((t - a) * v + 1e-6), 0, q.length - 1)];
};
/**
 * el guajolote cuenta: la forma del pico sale de la voz (scripts/pescado-moctezuma.py → bocasPescado.json, 15 dibujos por segundo).
 * `l` = [segundo, 'lado' | 'frente' | 'dibujos', dibujos por segundo]: 'lado' (25–28) y 'frente' (29–32, cerrado = 7) hablan; con dibujos sueltos se calla
 */
const cuenta = (t: number, l: [number, string, number?][]) => {
  const q = l.reduce((a, b) => (t >= b[0] - 1e-6 ? b : a), l[0]);
  if (q[1] !== 'lado' && q[1] !== 'frente') return serie(t, l);
  const b = BOCAS[Math.floor(t * 15 + 1e-6)] ?? 'M';
  return q[1] === 'lado' ? {M: 25, C: 25, I: 25, E: 26, A: 27, O: 28}[b]! : {M: 7, C: 7, I: 29, E: 30, A: 31, O: 32}[b]!;
};
/** blanco de los dos ojos en cada dibujo: [x0, y0, x1, y1] */
export const OJOS: Record<number, number[][]> = {6: [[301, 159, 373, 194], [383, 159, 453, 194]], 7: [[300, 155, 373, 189], [382, 155, 452, 188]], 9: [[334, 154, 410, 189], [417, 153, 475, 183]], 10: [[339, 153, 418, 189], [425, 151, 479, 180]],
  25: [[312, 160, 395, 197], [401, 154, 443, 180]], 26: [[309, 160, 391, 197], [397, 154, 436, 179]], 27: [[311, 155, 390, 192], [396, 152, 437, 177]], 28: [[310, 155, 389, 191], [395, 152, 437, 177]]};
for (const k of [29, 30, 31, 32]) OJOS[k] = [[298, 156, 372, 190], [380, 156, 453, 190]];
/** cuándo parpadea y qué sílabas recalca con el cuerpo */
const PARPADEA = [22.3, 24.32, 33.42, 34.86, 36.22, 38.42, 40.24, 48.4, 50.28, 51.62];
const FUERTE = [8.36, 22.74, 23.86, 32.3, 33.98, 34.56, 35.74, 36.42, 37.5, 38.6, 39.16, 40.68, 48.08, 48.98, 49.6, 50.0, 50.84];
/** el guajolote que habla: párpados y un peso de cuerpo en la sílaba fuerte, con los pies quietos */
const vivo = (t: number, i: number) => {
  const cierra = PARPADEA.some((a) => t >= a && t < a + 0.1);
  // se ladea a un lado en cada sílaba fuerte y regresa despacio; los ladeos seguidos se suman, así ninguno se corta de golpe
  const giro = FUERTE.reduce((a, q, k) => a + suave((t - q + 0.07) / 0.14) * (1 - suave((t - q - 0.15) / 0.55)) * 2.4 * (k % 2 ? 1 : -1), 0);
  const pulso = Math.max(...FUERTE.map((q) => (t < q - 0.07 ? 0 : t < q ? (t - q + 0.07) / 0.07 : 1 - suave((t - q) / 0.25))));
  const parpados = cierra ? (OJOS[i] ?? []).map(([x0, y0, x1, y1]) => `<path d="M${x0 - 1} ${y0 - 7}H${x1 + 1}V${y0 + 4}C${x1 - 2} ${y1 - 4} ${x0 + (x1 - x0) * 0.72} ${y1 + 1} ${(x0 + x1) / 2} ${y1 + 1}S${x0 + 2} ${y1 - 4} ${x0 - 1} ${y0 + 4}Z" fill="#7794c6"/>`).join('') : '';
  return {i, sy: 1 - 0.042 * pulso, giro, sobre: parpados};
};
/** el 26 y el 15 traen la panza un poco más ancha que el 1: se emparejan para que no se encoja de golpe (el 27 es 12 % más ancho: no se usa) */
const panza = (i: number, u = 1) => (i === 15 ? mezcla(0.99, 0.94, cl(u)) : i === 26 ? 0.95 : 1);
/** el pelícano se traga un pescado: estira el cuello, abre, cierra, echa la cabeza atrás y el bulto baja. Atrapa en u = 0.42 */
const TRAGA: [number, string, number?][] = [[0, '16 17 18 19', 12], [0.42, '20 21', 12], [0.64, '22 23 24', 13], [0.88, '25', 1], [1, '26 15', 10], [1.22, '1', 1]];

/* ------------------------------------------------ corredor: 24 dibujos, uno por cuadro */
/** puño cercano en cada dibujo de la carrera */
const PUNO: [number, number][] = [[270, 745], [306, 742], [315, 779], [412, 776], [552, 712], [594, 642], [621, 567], [658, 533], [661, 542], [648, 506], [652, 521], [661, 567], [621, 624], [603, 691], [545, 755], [442, 776], [342, 767], [306, 764], [261, 730], [245, 697], [248, 664], [261, 645], [239, 658], [282, 724]];
/** mano que ofrece y mano cercana, en la hoja donde frena */
const OFRECE: [number, number][] = [[524, 555], [639, 555], [700, 588], [721, 627], [691, 579], [688, 542], [664, 485], [712, 482], [721, 485], [776, 476], [791, 476], [794, 485]];
const CERCANA: [number, number][] = [[127, 651], [270, 657], [270, 645], [294, 685], [360, 679], [397, 703], [373, 703], [370, 703], [367, 700], [367, 700], [360, 690], [412, 636]];
export const AVANCE = 60;
const ciclo = (q: number) => ((Math.floor(q + 1e-6) % 24) + 24) % 24;
/** el pescado cuelga de la cola y llega tarde a cada vaivén */
const pescado = (src: Src, [x, y]: [number, number], giro: number, e = 0.62) => cosa(src, 'pescado', x, y, e, {ax: 0.53, ay: 0.085, giro});
const cuelga = (q: number) => 14 * Math.sin((q - 9.5 - 4) / 24 * Math.PI * 2) + 9;
/** faja de otro color, para que se note que es otro corredor: se pinta solo lo rojo */
const otraFaja = (id: string) => `<filter id="${id}" color-interpolation-filters="sRGB"><feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 .13  0 0 0 0 .47  0 0 0 0 .5  6 -8.4 0 0 -.3" result="m"/><feComposite in="m" in2="SourceAlpha" operator="in" result="f"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="f"/></feMerge></filter>`;
const corre = (src: Src, id: string, x: number, y: number, e: number, q: number, trae: 'pescado' | 'rodela' | '' = '', filtro = ''): string => {
  const i = ciclo(q);
  const p = PUNO[i];
  const sobre = trae === 'pescado' ? pescado(src, p, cuelga(i)) : trae === 'rodela' ? rodela(src, p, 0.55) : '';
  return fig(src, id, {q: 'corredor', i: i + 1, x, y, e, sobre, puno: trae === 'pescado' ? p : undefined, sombra: 210, filtro});
};
/** escudo: el disco de la lámina con un fleco de plumas parejo */
const rodela = (src: Src, [x, y]: [number, number], e = 0.72) => {
  const pl = Array.from({length: 11}, (_, i) => { const a = (i - 5) * 13.5; return g(`rotate(${n(-a)})`, `<path d="M-30 250Q-34 372 0 404Q34 372 30 250Z" fill="${['#2f8f80', '#f3b73c', '#b5402f'][i % 3]}" stroke="${TINTA}" stroke-width="8" stroke-linejoin="round"/><path d="M0 262V370" stroke="${TINTA}" stroke-width="5"/>`); }).join('');
  const [w, h] = COSA.rodela;
  return g(`translate(${n(x)} ${n(y)}) scale(${e})`, pl + `<clipPath id="rodela"><circle r="287"/></clipPath><g clip-path="url(#rodela)">${foto(src('assets/pescado/rodela.webp'), -w / 2, -290, w, h)}</g><circle r="284" fill="none" stroke="${TINTA}" stroke-width="9"/>`);
};

/* ------------------------------------------------ lugares */
const CAMINO = 1492;
/** camino de la costa al volcán. cx = por dónde va la cámara en el suelo; p = qué tanto corre el paisaje; x0 = qué parte del paisaje se ve cuando cx = 0 */
const costa = (src: Src, c: V, p: number, x0: number, detras: string, frente: string, hojas = 1): string => {
  const paisaje = (s: string, q: number) => g(`translate(540 960) scale(${n(c.k * 1e4) / 1e4}) translate(${n(-(x0 + c.x * q))} ${n(-c.y)})`, s);
  const fila = (y: number, paso: number, f: (i: number) => string) => {
    const q = mezcla(p, 1, (y - CAMINO) / 230);   // el suelo corre más mientras más cerca está
    const ancho = 700 / c.k;
    let s = '';
    for (let i = Math.floor((c.x * q - ancho) / paso) - 1; i <= (c.x * q + ancho) / paso + 1; i++) s += g(`translate(${n((i + 0.7 * azar(i + y)) * paso)} ${y})`, f(Math.round(i * 7 + y)));
    return g(`translate(540 960) scale(${n(c.k * 1e4) / 1e4}) translate(${n(-c.x * q)} ${n(-c.y)})`, s);
  };
  const piedra = (i: number, e: number) => g(`scale(${n(e * (0.6 + 0.7 * azar(i)))})`, `<path d="M-40 0Q-38 -34 -4 -36T42 0Z" fill="${azar(i + 2) > 0.5 ? '#a89a94' : '#98897f'}" stroke="${TINTA}" stroke-width="6" stroke-linejoin="round"/>`);
  const raya = (i: number, e: number) => `<path d="M${n(-70 * e)} 0H${n((20 + 90 * azar(i)) * e)}" stroke="#9a6645" stroke-width="${n(6 * e)}" stroke-linecap="round"/>`;
  const pasto = (i: number, e: number) => g(`scale(${n(e)})`, `<path d="M-50 0L-62 -70L-28 -18L-22 -104L4 -22L30 -92L30 -16L66 -58L50 0Z" fill="${azar(i) > 0.5 ? '#9fae3a' : '#8aa03a'}" stroke="${TINTA}" stroke-width="6" stroke-linejoin="round"/>`);
  return r0(-20, -20, 1120, 1960, '#faad87')
    + paisaje(capa(src, 'costa-lejos'), p * 0.45)
    + r0(-20, 960 + (CAMINO - 20 - c.y) * c.k, 1120, 2400, '#b8805b')
    + paisaje(capa(src, 'costa-cerca'), p)
    + fila(1545, 330, (i) => (azar(i) > 0.45 ? raya(i, 0.8) : piedra(i, 0.5))) + fila(1625, 420, (i) => raya(i, 1))
    + detras
    + fila(1850, 520, (i) => (azar(i) > 0.4 ? raya(i, 1.5) : piedra(i, 1))) + fila(1990, 760, (i) => (azar(i) > 0.5 ? piedra(i, 1.6) : pasto(i, 1.7)))
    + frente
    + (hojas ? [0, 1].map((i) => { const a = 2700; const X = ((i * a / 2 + 900 - c.x * 1.7 * c.k) % a + a) % a - 800; return g(`translate(${n(X)} 2130)`, `<g style="filter:blur(5px) brightness(.62)">${cosa(src, 'hojas', 0, 0, 0.9, {v: i ? -1 : 1})}</g>`); }).join('') : '');
};
const comedor = (src: Src, c: V, atras: string, adelante: string) => r0(-20, -20, 1120, 1960, '#e9bd72') + mira(c, capa(src, 'comedor') + atras + capa(src, 'comedor-platos') + adelante);
const estanque = (src: Src, c: V, t: number, gente: string) => r0(-20, -20, 1120, 1960, '#83c9fb') + mira(c, capa(src, 'estanque-lejos'), 0.82, 1440)
  + mira(c, capa(src, 'estanque-cerca') + Array.from({length: 9}, (_, i) => { const x = 200 + i * 330 + 60 * azar(i) + 26 * Math.sin(t * 1.3 + i * 2); const y = 1680 + (i * 97) % 230; return `<path d="M${n(x)} ${y}q40 -16 80 0t80 0t80 0" fill="none" stroke="#c9f1f2" stroke-width="8" stroke-linecap="round" opacity=".8"/>`; }).join('') + gente);
const estudio = (src: Src, c: V, gente: string) => mira(c, capa(src, 'estudio') + gente);
/** primer plano pegado a la lente, en px de pantalla */
const lente = (src: Src, a: string, x: number, y: number, e: number, v: 1 | -1 = 1, giro = 0) => `<g style="filter:blur(4px) brightness(.6)">${cosa(src, a, x, y, e, {v, giro})}</g>`;
/** letrero con un dato */
const placa = (t: number, a: number, b: number, s: string, x = 540, y = 1400, ancho = 420, tam = 112) => {
  if (t < a || t > b) return '';
  return g(`translate(${x} ${y}) scale(${n(golpe(t - a, 1.2) * Math.min(1, 0.6 + (t - a) * 6))})`, `<rect x="${-ancho / 2}" y="-84" width="${ancho}" height="168" rx="18" fill="#fff3d6" stroke="${TINTA}" stroke-width="8"/><text y="${n(tam * 0.36)}" font-family="Unbounded, Inter, sans-serif" font-weight="800" font-size="${tam}" text-anchor="middle" fill="#a8362a">${s}</text>`);
};

/** sombra de arriba: los muros claros se oscurecen detrás del subtítulo */
export const techo = (id: string, f: number) => `<linearGradient id="${id}te" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b1320" stop-opacity="${n(f)}"/><stop offset=".62" stop-color="#2b1320" stop-opacity="${n(f * 0.86)}"/><stop offset="1" stop-color="#2b1320" stop-opacity="0"/></linearGradient>` + r0(-20, -20, 1120, 640, `url(#${id}te)`);

/* ------------------------------------------------ el plato de cerca */
const platoCerca = (src: Src, id: string, t: number, u: number) => {
  const late = 0.6 + 0.4 * Math.sin(t * 9) * Math.sin(t * 5.3);
  const humo = [-150, 20, 170].map((x, i) => { const s = (u * 0.7 + i * 0.33) % 1; return `<path d="M${x} ${n(-330 - 260 * s)}q46 -60 0 -120t0 -120" fill="none" stroke="#fff6e3" stroke-width="15" stroke-linecap="round" opacity="${n(0.75 * Math.sin(s * Math.PI))}"/>`; }).join('');
  const e = 1.62;
  const [w, h] = COSA.maiz;
  const dibujo = foto(src('assets/pescado/maiz.webp'), -w / 2, -h, w, h);
  const hoja = (x: number, y: number, r: number, c: string) => g(`translate(${x} ${y}) rotate(${r})`, `<path d="M0 0Q50 -62 160 -20Q70 40 0 0Z" fill="${c}" stroke="${TINTA}" stroke-width="6" stroke-linejoin="round"/>`);
  return `<defs><radialGradient id="${id}br"><stop offset="0" stop-color="#ffb13b" stop-opacity=".95"/><stop offset="1" stop-color="#ff7a1f" stop-opacity="0"/></radialGradient></defs>`
    + g(`translate(540 1330) scale(${n(e * (1 + 0.05 * u + 0.09 * suave((t - 13.25) / 0.45)))})`, `<ellipse cy="6" rx="${n(370 * (0.9 + 0.15 * late))}" ry="${n(66 * (0.9 + 0.15 * late))}" fill="url(#${id}br)" opacity="${n(0.55 + 0.35 * late)}"/><ellipse cy="4" rx="230" ry="26" fill="#2a1420" opacity=".35"/>` + dibujo
      + `<ellipse cx="0" cy="-300" rx="232" ry="58" fill="#8e4a2c"/>`
      + hoja(-150, -300, 196, '#4d8a3a') + hoja(140, -305, -14, '#4d8a3a') + hoja(-70, -318, 222, '#6fa03f') + hoja(70, -318, -40, '#6fa03f')
      + g(`translate(188 -318) rotate(92)`, cosa(src, 'pescado', 0, 0, 0.56, {ax: 0.5, ay: 0.03}))
      + `<clipPath id="${id}pl"><path d="M-300 -296Q-262 -296 -250 -280Q-150 -232 0 -232T250 -280Q262 -296 300 -296V20H-300Z"/></clipPath><g clip-path="url(#${id}pl)">${dibujo}</g>`
      + `<ellipse cy="-20" rx="${n(190 * (0.9 + 0.2 * late))}" ry="${n(86 * (0.9 + 0.2 * late))}" fill="url(#${id}br)" opacity="${n(0.5 + 0.4 * late)}" style="mix-blend-mode:screen"/>`
      + humo);
};

/** un pez saca la cabeza del agua en `a`, se queda viendo y se sumerge en `b`; (x, y) = donde el agua lo corta */
const asoma = (src: Src, id: string, x: number, y: number, e: number, t: number, a: number, b: number, v: 1 | -1 = 1) => {
  if (t < a || t > b + 0.7) return '';
  const s = suave((t - a) / 0.2) * (1 + 0.1 * Math.sin(Math.PI * cl((t - a - 0.15) / 0.25))) * (1 - suave((t - b) / 0.22));
  const [, h] = COSA.pescado;
  const onda = (u: number, f: number) => (u <= 0 || u >= 1 ? '' : `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n((150 + 260 * u) * f)}" ry="${n((26 + 44 * u) * f)}" fill="none" stroke="#dff8f8" stroke-width="${n(9 * f)}" opacity="${n(1 - u)}"/>`);
  const gota = (u: number) => (u <= 0 || u >= 1 ? '' : [-1.1, -0.45, 0.5, 1.15].map((d, i) => `<ellipse cx="${n(x + d * 230 * e * (0.7 + u))}" cy="${n(y - (150 + 60 * (i % 2)) * 4 * u * (1 - u) * e * 2)}" rx="${n(13 * e * 1.6)}" ry="${n(17 * e * 1.6)}" fill="#dff8f8" stroke="${TINTA}" stroke-width="4"/>`).join(''));
  return onda((t - a) / 0.9, e * 1.7) + onda((t - a - 0.25) / 1.1, e * 1.7) + onda((t - b) / 0.7, e * 1.7)
    + `<clipPath id="${id}ag"><rect x="${n(x - 400)}" y="${n(y - 900)}" width="800" height="900"/></clipPath><g clip-path="url(#${id}ag)">${g(`translate(${n(x)} ${n(y + (1 - s) * h * e * 0.56)})`, cosa(src, 'pescado', 0, 0, e, {ay: 0.46, giro: 180 + 5 * Math.sin(t * 2.3 + x), v}))}</g>`
    + (s > 0.15 ? `<path d="M${n(x - 190 * e)} ${n(y)}q${n(48 * e)} ${n(26 * e)} ${n(95 * e)} 0t${n(95 * e)} 0t${n(95 * e)} 0t${n(95 * e)} 0" fill="none" stroke="#dff8f8" stroke-width="${n(20 * e)}" stroke-linecap="round"/>` : '')
    + gota((t - a - 0.05) / 0.5);
};

/* ------------------------------------------------ tomas */
interface Toma {t: number; /** cuánto se oscurece arriba */ te?: number; a: V; b: V; hace: (c: V, t: number, u: number, id: string, src: Src) => string}
const VEL = AVANCE * 30;   // px por segundo con un dibujo por cuadro
const E1 = 0.98;
const T_PASA = 6.9;
const SOLDADO = {x: 1690, y: 1612, e: 0.8};
const FIN = {x: 1010, y: 2230, e: 0.84};
const TOMAS: Toma[] = [
  // 1. el pescado corre
  {t: 0, a: {x: 40, y: 1200, k: 1.5}, b: {x: 60, y: 1080, k: 0.89}, hace: (c, t, _u, id, src) => {
    const X = VEL * E1 * t;
    const k = mezcla(1.36, 0.89, suave((t - 0.5) / 1.3));
    const cam = {x: X + mezcla(-75, 90, suave((t - 0.5) / 1.3)), y: mezcla(1165, 1080, suave((t - 0.5) / 1.3)), k};
    return costa(src, cam, 0.25, 1200, mira(cam, corre(src, `${id}p`, X, 1745, E1, t * 30 + 4, 'pescado')), '');
  }},
  // 2. relevo
  {t: 4.16, a: {x: 0, y: 1080, k: 0.89}, b: {x: 0, y: 1080, k: 0.89}, hace: (c, t, _u, id, src) => {
    const q = (t - T_PASA) * 30 + 8;   // en T_PASA el que llega tiene el puño adelante y el que sale lo tiene atrás
    const v = VEL * 0.8;
    const falta = T_PASA - t;
    const xa = v * t + (falta < 0 ? 620 * Math.min(0, -((-falta) ** 2)) : 0);
    const xb = v * t + 400 + 150 * Math.max(0, falta) ** 1.5 + (falta < 0 ? 260 * falta * falta : 0);
    const y = 1745;
    const pasa = falta <= 0;
    // abre con el que espera adelante y luego descubre al que viene llegando
    const w = suave((t - 4.72) / 1.05);
    const cam = {x: mezcla(xb + 40, v * t + mezcla(330, 420, suave((t - 4.16) / 2)) + (pasa ? 190 * falta * falta : 0), w), y: mezcla(1140, c.y, w), k: mezcla(1.15, c.k, w)};
    // el pescado va de un puño al otro en cinco cuadros, por encima de los dos
    const de = (x: number, yy: number, qq: number) => { const p = PUNO[ciclo(qq)]; return [x + (p[0] - 500) * E1, yy + (p[1] - 1130) * E1]; };
    const s = suave(-falta / 0.17);
    const [A, B] = [de(xa, y, q), de(xb, y - 10, q + 12)];
    const ib = ciclo(q + 12);
    const pez = pasa ? g(`translate(${n(mezcla(A[0], B[0], s))} ${n(mezcla(A[1], B[1], s))}) scale(${E1})`, pescado(src, [0, 0], mezcla(cuelga(ciclo(q)), cuelga(ib), s)))
      + (s >= 1 ? `<clipPath id="${id}m"><circle cx="${n(B[0])}" cy="${n(B[1])}" r="44"/></clipPath><g clip-path="url(#${id}m)">${foto(src(`assets/elenco-historia/corredor/corre-${ib + 1}.webp`), xb - 500 * E1, y - 10 - 1130 * E1, 1000 * E1, 1180 * E1)}</g>` : '') : '';
    return costa(src, cam, 0.2, 2070 - v * 4.16 * 0.2, `<defs>${otraFaja(`${id}f`)}</defs>` + mira(cam, corre(src, `${id}b`, xb, y - 10, E1, q + 12, '', `url(#${id}f)`) + corre(src, `${id}a`, xa, y, E1, q, pasa ? '' : 'pescado') + pez), '');
  }},
  // 3. ¿y quién lo vio?
  {t: 7.72, a: {x: 0, y: 1230, k: 1.18}, b: {x: 20, y: 1230, k: 1.24}, hace: (c, t, _u, id, src) => {
    const x = -1500 + (t - 7.72) * VEL * 1.35;   // pasa por detrás: no le tapa el pico
    const i = cuenta(t, [[7.72, '2 4 6', 15], [7.92, 'frente'], [8.5, '7 8 9 10 11 12', 15]]);
    return costa(src, c, 0.3, 1960, mira(c, `<defs>${otraFaja(`${id}f`)}</defs>` + corre(src, `${id}b`, x, 1600, 0.8, t * 30, 'pescado', `url(#${id}f)`) + fig(src, `${id}g`, {q: 'guajolote', ...vivo(t, i), x: 0, y: 1690, e: 0.86})), '', 0);
  }},
  // 4. la mesa
  {t: 9.06, te: 0.74, a: {x: 1690, y: 1330, k: 0.82}, b: {x: 1730, y: 1330, k: 1}, hace: (c, t, _u, id, src) => {
    const i = t < 10.6 ? [1, 2, 3, 2][Math.floor((t - 9.06) * 7) % 4] : serie(t, [[10.6, '14', 1], [10.95, '15 16', 10], [11.85, '5 17', 10]]);
    const m = suave((t - 10.85) / 0.35);
    const toque = 16 * Math.sin(cl((t - 11.3) / 0.5) * Math.PI * 2);
    return comedor(src, c, fig(src, `${id}s`, {q: 'soldado', i, ...SOLDADO}), '') + cosa(src, 'mano', mezcla(1700, 1350, m) - toque, 960 + toque * 0.5, 0.78, {ax: 1, ay: 0.3, giro: -26});
  }},
  {t: 12.62, te: 0.6, a: {x: 1300, y: 2140, k: 1.5}, b: {x: 1300, y: 2120, k: 1.6}, hace: (c, t, u, id, src) => `<g style="filter:blur(3px)">${comedor(src, c, '', '')}</g>` + platoCerca(src, id, t, u)},
  {t: 14.68, te: 0.5, a: {x: 1010, y: 1830, k: 0.98}, b: {x: 960, y: 1830, k: 0.98}, hace: (c, t, _u, id, src) => {
    const paso = (t - 15.62) / 0.38;
    const i = t < 15.62 ? toca(t, [[14.75, 13], [15.45, 18]]) : 19 + Math.floor((paso % 1) * 6);
    // dentro de un paso el cuerpo avanza cuando el peso cambia de pie
    const anda = t < 15.62 ? 0 : Math.floor(paso) + [0, 0.1, 0.45, 0.75, 0.95, 1][i - 19];
    return comedor(src, c, '', fig(src, `${id}g`, {q: 'guajolote', i, x: 980 - 250 * anda, y: 2330, e: 0.95}));
  }},
  {t: 16.28, te: 0.74, a: {x: 1800, y: 1285, k: 1.12}, b: {x: 1800, y: 1285, k: 1.2}, hace: (c, t, _u, id, src) => {
    const i = serie(t, [[16.28, '18 18 19', 10], [16.85, '20 21', 9], [17.5, '22', 1], [17.95, '20 23 23 24', 13], [18.5, '25', 1]]);
    // se endereza de golpe y se pasa un poco; la hoja no se esfuma: la esconde en la espalda y se le asoma
    const u = t - 18.18;
    const papel = i >= 24 ? g('translate(62 600) rotate(-16)', `<path d="M-52 -70H60V74H-52Z" fill="#f6ead8" stroke="${TINTA}" stroke-width="7" stroke-linejoin="round"/>`) : '';
    return comedor(src, c, fig(src, `${id}s`, {q: 'soldado', i, sy: i >= 24 ? 1 - 0.1 * Math.exp(-u * 14) * Math.cos(u * 24) : 1, tras: papel, ...SOLDADO}), '');
  }},
  // 5. los painani
  {t: 18.7, a: {x: 0, y: 1080, k: 0.89}, b: {x: 0, y: 1080, k: 0.89}, hace: (_c, t, _u, id, src) => {
    const X = VEL * E1 * (t - 18.7);
    const cam = {x: X + 60, y: 1080, k: 0.89};
    return costa(src, cam, 0.24, 2150, mira(cam, corre(src, `${id}p`, X, 1745, E1, t * 30, 'rodela')), '');
  }},
  {t: 20.6, te: 0.6, a: {x: 1420, y: 1800, k: 0.86}, b: {x: 1450, y: 1800, k: 0.9}, hace: (c, t, _u, id, src) => {
    const i = toca(t, [[20.6, 1], [21.5, 12]]);
    const x = mezcla(760, 1080, suave((t - 20.5) / 0.35));
    const o = OFRECE[i - 1];
    const abre = mezcla(0.25, 0.62, suave((t - 21.3) / 0.25));
    const pintura = g(`translate(${o[0] + 6} ${o[1] - 4}) scale(${n(abre / 0.62)} 1)`, cosa(src, 'pintura', 0, 0, 0.62, {ax: 0.12, ay: 0.35, giro: 4}));
    return comedor(src, c, '', fig(src, `${id}g`, {q: 'guajolote', ...vivo(t, cuenta(t, [[20.6, '12', 1], [21.5, '11 10 9', 15], [21.7, 'lado']])), x: 1850, y: 2330, e: 0.9, v: -1}) + fig(src, `${id}c`, {q: 'corredor-llega', i, x, y: 2400, e: 0.98, tras: rodela(src, CERCANA[i - 1], 0.6), sobre: pintura, puno: o}));
  }},
  {t: 22.95, te: 0.6, a: {x: 1800, y: 1830, k: 1.32}, b: {x: 1800, y: 1820, k: 1.42}, hace: (c, t, _u, id, src) => comedor(src, c, '', fig(src, `${id}g`, {q: 'guajolote', ...vivo(t, cuenta(t, [[22.9, 'lado'], [23.1, '9', 1], [23.3, '8 7', 12], [23.5, 'frente'], [24.25, '7 6', 12]])), x: 1850, y: 2330, e: 0.9, v: -1}))},
  // 6. Clavijero
  {t: 24.6, te: 0.65, a: {x: 1500, y: 1420, k: 0.74}, b: {x: 1500, y: 1425, k: 0.96}, hace: (c, t, _u, id, src) => {
    const i = t >= 25.15 && t < 27.7 ? [16, 17, 16, 17, 16, 17, 15, 15][Math.floor((t - 25.15) * 6) % 8] : serie(t, [[24.6, '13 13 13 13 15 15', 11], [27.7, '15 18', 10], [28.45, '12 7 19', 11], [28.95, '20 21 20 21 20 21', 7], [29.95, '22', 1], [30.4, '11 23', 11], [30.95, '24', 1]]);
    const a = Math.round(mezcla(1520, 1780, suave((t - 27.85) / 0.9)));
    return estudio(src, c, fig(src, `${id}j`, {q: 'jesuita', i, x: 1440, y: 1965, e: 1.06, sombra: 0}) + `<ellipse cx="1500" cy="2372" rx="640" ry="40" fill="#2a1420" opacity=".3"/>` + cosa(src, 'escritorio', 1500, 2380, 1.42) + cosa(src, 'libros', 2280, 2420, 0.62))
      + placa(t, 27.85, 31.8, String(a), 540, 1400, 440, 116);
  }},
  // 7. nadie lo vio
  {t: 31.7, a: {x: 0, y: 1170, k: 1.06}, b: {x: 10, y: 1215, k: 1.24}, hace: (c, t, _u, id, src) => costa(src, c, 0.3, 1880, mira(c, fig(src, `${id}g`, {q: 'guajolote', ...vivo(t, cuenta(t, [[31.7, '7', 1], [31.9, 'frente'], [32.44, '5 3 1 1 2 4 6 8 9', 20], [32.89, 'lado'], [34.22, '8', 1], [34.28, 'frente'], [34.95, '7 7 7 6', 10]])), x: 0, y: 1745, e: 0.88})), '')},
  // 8. los pájaros
  {t: 35.35, te: 0.46, a: {x: 1470, y: 1605, k: 0.76}, b: {x: 1440, y: 1740, k: 0.88}, hace: (c0, t, _u, id, src) => {
    // empieza cerca del que habla y abre justo antes del primer bocado
    const w = suave((t - 36.82) / 0.5);
    const c = {x: mezcla(1695 - 8 * (t - 35.35), c0.x, w), y: mezcla(1850, c0.y, w), k: mezcla(1.26 + 0.03 * (t - 35.35), c0.k, w)};
    const B = [37.4, 38.7, 40.0];
    const b = B.reduce((a, q) => (t >= q ? q : a), -9);
    const u = t - b;
    const i = b < 0 ? serie(t, [[35.35, '1', 1], [36.3, '15', 1], [36.45, '1', 1], [37.15, '2 3', 12]]) : serie(u, TRAGA);
    // la tercera vez le caen dos juntos
    const vuela = (b === 40 ? [0.02, 0.15] : [0.12]).map((a) => { const s = cl((u - a) / (b === 40 ? 0.28 : 0.3)); return b > 0 && s > 0 && s < 1 ? cosa(src, 'pescado', mezcla(1020, 1330, s), mezcla(1960, 1850, s) - (a > 0.1 ? 210 : 300) * Math.sin(s * Math.PI), mezcla(0.4, 0.27, s), {ay: 0.5, giro: 130 - 220 * s}) : ''; }).join('');
    return estanque(src, c, t, vuela + fig(src, `${id}p`, {q: 'pelicano', i, sx: panza(i, (u - 1.1) / 0.1), x: 1590, y: 2330, e: 0.98, sombra: 260}) + `<ellipse cx="950" cy="2352" rx="250" ry="30" fill="#2a1420" opacity=".28"/>` + cosa(src, 'canasta', 950, 2360, 0.74)
      + fig(src, `${id}g`, {q: 'guajolote', ...vivo(t, cuenta(t, [[35.35, '7', 1], [35.44, 'frente'], [36.9, '8 9', 15], [37.02, 'lado'], [39.0, '8', 1], [39.06, 'frente'], [39.8, '8 9 10', 12], [40.1, 'lado'], [41.34, '12 13', 12], [41.72, '9 6', 10]])), x: 1830, y: 2590, e: 0.78, v: -1}) + `<ellipse cx="1560" cy="2634" rx="130" ry="20" fill="#2a1420" opacity=".28"/>` + cosa(src, 'maiz', 1560, 2640, 0.46))
      + placa(t, 38.1, 39.95, '10 arrobas', 540, 590, 640, 84) + placa(t, 40.15, 41.9, '+100 kg', 540, 590, 560, 104)
      + lente(src, 'tules', 40 - 420 * (1 - w), 2060, 0.8);
  }},
  {t: 41.95, te: 0.62, a: {x: 1330, y: 1700, k: 0.9}, b: {x: 1330, y: 1690, k: 0.98}, hace: (c0, t, _u, id, src) => {
    const w = suave((t - 45.74) / 0.4);   // acento en «eran los pájaros»; antes se acerca despacio al pescado y después nunca se detiene
    const c = {x: mezcla(c0.x, 1338 + 14 * Math.max(0, t - 45.74), w), y: mezcla(1700, 1735, w), k: mezcla(mezcla(0.9, 1, cl((t - 41.95) / 3.8)), 1.14 + 0.03 * Math.max(0, t - 45.74), w)};
    const i = t < 45.35 ? toca(t, [[42.0, 1], [43.1, 12]]) : toca(t, [[45.35, 14], [46.1, 20], [46.35, 21], [46.55, 22], [46.75, 23], [46.95, 24]]);
    const x = mezcla(FIN.x - 500, FIN.x, suave((t - 41.85) / 0.42));
    const o = OFRECE[Math.min(i, 12) - 1];
    const quieto = Math.exp(-Math.max(0, t - 42.3) * 2.2);
    const p = serie(t, [[41.95, '1', 1], [43.2, '15', 1], [43.33, '1', 1], [44.05, '2 16 17', 10], [44.85, '18 19', 11], [45.3, '20 21 21 22 23 24', 13], [45.77, '25', 1], [45.95, '26', 1], [46.1, '15', 1], [46.75, '1', 1]]);
    const s = (t - 45.08) / 0.2;   // del puño a la bolsa del pico
    return estanque(src, c, t, `<ellipse cx="770" cy="2206" rx="225" ry="26" fill="#2a1420" opacity=".28"/>` + cosa(src, 'canasta', 770, 2212, 0.66) + fig(src, `${id}c`, {q: 'corredor-llega', i, x, y: FIN.y, e: FIN.e, tras: s >= 0 ? '' : pescado(src, o, 16 * quieto * Math.sin((t - 42.2) * 11), 0.52)})
      + (s >= 0 && s < 1 ? cosa(src, 'pescado', mezcla(x + 299 * FIN.e, 1425, s), mezcla(FIN.y - 390 * FIN.e, 1855, s) - 150 * Math.sin(s * Math.PI), mezcla(0.437, 0.27, s), {ay: 0.5, giro: -90 * s}) : '')
      + fig(src, `${id}p`, {q: 'pelicano', i: p, sx: panza(p, (t - 46.3) / 0.4), x: 1680, y: 2320, e: 0.98, sombra: 260}) + `<ellipse cx="1560" cy="2634" rx="130" ry="20" fill="#2a1420" opacity=".28"/>` + cosa(src, 'maiz', 1560, 2640, 0.46)) + lente(src, 'tules', 1040, 2070, 0.8, -1);
  }},
  // 9. ¿y si ya vivían aquí?
  {t: 47.3, te: 0.7, a: {x: 1520, y: 1690, k: 1.12}, b: {x: 1540, y: 1700, k: 1.24}, hace: (c, t, _u, id, src) => {
    const i = cuenta(t, [[47.3, '12 11 10 9', 12], [47.63, 'lado'], [49.09, '15 16 17 18 18', 15], [49.4, '7', 1], [49.46, 'frente'], [51.1, '7 7 6', 8]]);
    const gente = asoma(src, `${id}3`, 1318, 1728, 0.3, t, 50.32, 51.6) + asoma(src, `${id}2`, 1195, 1785, 0.38, t, 49.72, 51.45, -1) + asoma(src, `${id}1`, 1455, 1845, 0.5, t, 47.78, 51.25)
      + fig(src, `${id}g`, {q: 'guajolote', ...vivo(t, i), x: 1750, y: 2085, e: 0.78, v: -1});
    return estanque(src, c, t, gente);
  }},
];

export function escenaPescado(tv: number, id: string, src: Src) {
  const t = cl(tv, 0, DURA_P - 0.001);
  const i = TOMAS.reduce((a, q, k) => (t >= q.t - 1e-6 ? k : a), 0);
  const q = TOMAS[i];
  const u = cl((t - q.t) / ((TOMAS[i + 1]?.t ?? DURA_P) - q.t));
  const w = mezcla(u, suave(u), 0.5);
  return q.hace({x: mezcla(q.a.x, q.b.x, w), y: mezcla(q.a.y, q.b.y, w), k: mezcla(q.a.k, q.b.k, w)}, t, u, id, src) + techo(id, q.te ?? 0.34);
}
