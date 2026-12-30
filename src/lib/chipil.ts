/**
 * «Chípil» completo (Historia MX), con los dibujos y fondos del usuario.
 * Los tres lugares (hoy | 1571 | estudio de Molina) son hojas rasgadas pegadas una junto a otra: un solo mundo y una sola toma;
 * la cámara viaja entre ellas y no hay cortes. Los personajes cambian de dibujo completo 8–14 veces por segundo
 * (scripts/secuencias-mx.py), y su avance y la cámara se calculan en todos los cuadros.
 * Tiempos en segundos de la voz (videos/chipil.words.json).
 */
import M from './cuadrosMx.json';

export interface ChipilProps { nada?: never }
export const FIN = 39.6;
const TINTA = '#1b1512';
type P = [number, number];
type Src = (a: string) => string;

const n = (v: number) => Math.round(v * 10) / 10;
const cl = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, q: number) => a + (b - a) * q;
/** 0→1 suave entre a y b */
const s = (t: number, a: number, b: number) => { const q = cl((t - a) / (b - a)); return q * q * (3 - 2 * q); };
/** 0→1 que llega rápido y se pasa tantito */
const brota = (t: number, a: number, d = 0.42) => { const q = (t - a) / d; return q <= 0 ? 0 : q >= 1.6 ? 1 : 1 - Math.exp(-5.2 * q) * Math.cos(q * 6.4); };
/** golpe que se apaga: 1 en a, rebota hasta 0 */
const rebota = (t: number, a: number, d = 0.5, f = 3) => (t < a ? 0 : Math.exp((-4 * (t - a)) / d) * Math.cos(((t - a) / d) * Math.PI * f * 0.5));
const seno = (t: number, hz: number, f = 0) => Math.sin((t * hz + f) * Math.PI * 2);
const azar = (i: number) => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
const g = (tr: string, c: string, extra = '') => `<g${tr ? ` transform="${tr}"` : ''}${extra}>${c}</g>`;
const op = (o: number, c: string) => (o <= 0.004 ? '' : o >= 0.996 ? c : `<g opacity="${n(o * 100) / 100}">${c}</g>`);


// ───────── personajes ─────────
type Cuadro = keyof typeof M;
const med = M as unknown as Record<string, [number, number, number, number]>;
/** escala de cada lámina para que todos midan lo que deben: mamá 770, niño 600, Flor 760, fraile 800 */
const KM = .766, KA = .867, KN = .69, KF = .86, KR = .83;
interface Pinta { flip?: boolean; sx?: number; sy?: number; rot?: number; sube?: number; sombra?: number; /** corre el piso del dibujo (px): el zapato apoyado se queda en su lugar mientras el cuerpo avanza */ pie?: number }
/** dibujo `q` parado en (x, y) */
function fig(src: Src, q: string, x: number, y: number, k: number, a: Pinta = {}) {
  const [w, h, ax, ay] = med[q as Cuadro];
  const lejos = 1 - cl((a.sube ?? 0) / 420) * .6, r = (a.sombra ?? 130) * lejos;
  const cs = (q.startsWith('mama-camina') ? 128 : q.startsWith('nino-corre') ? 52 : 0) * (a.flip ? -1 : 1); // en estas láminas el cuerpo va delante del punto de apoyo
  const som = r ? `<ellipse cx="${n(x + cs)}" cy="${n(y - 6)}" rx="${n(r)}" ry="${n(r * .17)}" fill="#1a0b26" opacity="${n(.42 * lejos * 100) / 100}"/>` : '';
  const im = `<image href="${src(`assets/personajes-mx/cuadros/${q}.webp`)}" x="${-ax}" y="${-ay}" width="${w}" height="${h}"/>`;
  const cad = q.startsWith('mama') ? 330 : 290, pie = (a.pie ?? 0) / k;
  // de la cadera para abajo el dibujo se inclina, sin cortarse, hasta donde está plantado el pie
  const cuerpo = Math.abs(pie) < 1 ? im : `<svg x="${-ax}" y="${-ay}" width="${w}" height="${ay - cad + 1}" overflow="hidden"><g transform="translate(${ax} ${ay})">${im}</g></svg>`
    + g(`matrix(1 0 ${n(pie / cad * 10000) / 10000} 1 ${n(pie)} 0)`, `<svg x="${-ax}" y="${-cad}" width="${w}" height="${h - ay + cad}" overflow="hidden"><g transform="translate(${ax} ${cad})">${im}</g></svg>`);
  return som + g(`translate(${n(x)} ${n(y - (a.sube ?? 0))}) rotate(${n(a.rot ?? 0)}) scale(${n(k * (a.sx ?? 1) * (a.flip ? -1 : 1) * 1000) / 1000} ${n(k * (a.sy ?? 1) * 1000) / 1000})`, cuerpo);
}
/** dibujo que toca: `orden` son los números de la acción, a `v` por segundo; entre dos seguidos mete el dibujo de en medio si existe */
function cual(ac: string, orden: number[], v: number, u: number, gira = false) {
  const p = Math.max(0, u * v), i = Math.floor(p), f = p - i;
  const a = gira ? orden[i % orden.length] : orden[Math.min(i, orden.length - 1)];
  const b = gira ? orden[(i + 1) % orden.length] : orden[Math.min(i + 1, orden.length - 1)];
  const medio = `${ac}-${Math.min(a, b)}a${Math.max(a, b)}`;
  return f > .55 && medio in med ? medio : `${ac}-${a}`;
}
/** pasos medidos en las láminas: [dibujo, hasta qué distancia del paso, dónde queda el pie apoyado respecto al cuerpo (px)]; en el aire no hay pie */
const PASOS = {
  'mama-camina': {largo: 277, pie0: 272, d: [[['2', 43, 272], ['3', 150, 187], ['4', 247, 30], ['4a5', 262, 15], ['5', 277, -5]], [['6', 43, 277], ['7', 150, 187], ['4', 247, 30], ['1', 277, -1]]]},
  'nino-corre': {largo: 285, pie0: 134, d: [[['1', 62, 120], ['2', 150, 26], ['3', 215, -99], ['4', 285, null]], [['5', 62, 149], ['6', 150, 17], ['7', 215, -120], ['8', 285, null]]]},
} as const;
/** qué dibujo toca y cuánto correr el pie cuando el personaje lleva `d` px recorridos: así no patina */
function anda(ac: keyof typeof PASOS, d: number): [string, number] {
  const {largo, pie0, d: pasos} = PASOS[ac], u = ((d % (largo * 2)) + largo * 2) % (largo * 2), lado = u < largo ? 0 : 1, v = u - lado * largo;
  const [q, , a] = pasos[lado].find(([, hasta]) => v < hasta) ?? pasos[lado][pasos[lado].length - 1];
  return [`${ac}-${q}`, a === null ? 0 : 50 * Math.tanh((pie0 - v - a) / 50)];
}
/** estira y aplasta sin cambiar el volumen */
const goma = (v: number) => ({sy: 1 + v, sx: 1 - v * .75});
/** respiración de quien está quieto */
const aire = (t: number, f = 0) => goma(seno(t, .42, f) * .006);
const enojado = (src: Src, x: number, y: number, a: Pinta) => {
  const k = .472, w = 734, h = 1221;
  return `<ellipse cx="${n(x)}" cy="${n(y - 6)}" rx="125" ry="21" fill="#1a0b26" opacity=".42"/>` + g(`translate(${n(x)} ${n(y - (a.sube ?? 0))}) rotate(${n(a.rot ?? 0)}) scale(${n(k * (a.sx ?? 1) * (a.flip ? -1 : 1) * 1000) / 1000} ${n(k * (a.sy ?? 1) * 1000) / 1000})`, `<image href="${src('assets/chipil/nino-enojado.webp')}" x="-256" y="${-h + 4}" width="${w}" height="${h}"/>`);
};

// ───────── mundo ─────────
const LW = 1663, LH = 2228; // tamaño de cada hoja
const HOY = 0, MIL = LW, EST = LW * 2;
const PISO = 1760;
/** [segundo, x del centro, acercamiento, y del centro (si no, los pies quedan a 1490)] */
const CAM: [number, number, number, number?][] = [
  [0, 500, 1.08], [.85, 616, .945], [1.02, 676, .94], [1.45, 850, 1], [2.35, 872, 1.13], [4.1, 880, 1.06],
  [5.0, 2080, 1], [6.85, 2650, 1.03],
  [7.6, 3950, 1], [9.75, 3930, 1.1], [10.42, 3890, 1.16],
  [11.1, 4681, 1.66, 1062], [13.74, 4690, 1.86, 1056],
  [14.78, 2384, 1.33, 1352], [15.4, 2388, 1.37, 1348], [16.2, 2440, 1.12], [18.2, 2480, 1.24], [18.9, 2570, 1.27], [19.8, 2570, 1.27],
  [23.45, 1045, 1.04], [24.2, 1040, 1.04], [24.95, 1160, 1.18], [27.0, 1172, 1.2], [28.0, 1268, 1.5, 1330], [28.9, 1262, 1.44, 1370], [29.75, 1200, 1.1],
  [31.2, 1210, 1.14], [32.0, 1890, 1.2], [32.9, 1895, 1.22], [33.7, 1524, .865], [35.45, 1526, .873], [36.12, 2090, 1.12], [37.05, 2090, 1.22], [37.75, 1166, 1.12], [39.16, 1172, 1.17], [39.6, 500, 1.08],
];
const camara = (t: number) => {
  let i = 0;
  while (i < CAM.length - 2 && t >= CAM[i + 1][0]) i++;
  const [a, b] = [CAM[i], CAM[i + 1]], q0 = cl((t - a[0]) / (b[0] - a[0]));
  const largo = b[0] - a[0] > 3;
  const q = largo ? mix(q0, q0 * q0 * (3 - 2 * q0), .45) : q0 * q0 * q0 * (q0 * (6 * q0 - 15) + 10);
  const z = mix(a[2], b[2], q) - (a[0] === 13.74 ? .62 * Math.sin(Math.PI * q) : 0), alto = (c: typeof a) => c[3] ?? PISO - 530 / c[2];
  return {x: cl(mix(a[1], b[1], q), 540 / z, EST + LW - 540 / z), y: cl(mix(alto(a), alto(b), q), 960 / z, LH - 960 / z), z};
};
type Cam = ReturnType<typeof camara>;
const enPantalla = (c: Cam, x: number, y: number): P => [540 + (x - c.x) * c.z, 960 + (y - c.y) * c.z];
const DEFS = (id: string, borron = 0) => `<defs><radialGradient id="${id}luz"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".95"/><stop offset=".35" stop-color="#ffc65c" stop-opacity=".4"/><stop offset="1" stop-color="#ff9d2e" stop-opacity="0"/></radialGradient>
<radialGradient id="${id}vin" cx=".5" cy=".52" r=".72"><stop offset=".58" stop-color="#12081f" stop-opacity="0"/><stop offset="1" stop-color="#12081f" stop-opacity=".42"/></radialGradient>
<linearGradient id="${id}alto" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#160d24" stop-opacity=".22"/><stop offset="1" stop-color="#160d24" stop-opacity="0"/></linearGradient>
<radialGradient id="${id}hum"><stop offset="0" stop-color="#f3e6ff" stop-opacity=".5"/><stop offset="1" stop-color="#f3e6ff" stop-opacity="0"/></radialGradient>
${borron ? `<filter id="${id}bor" filterUnits="userSpaceOnUse" x="-80" y="-20" width="1240" height="1960"><feGaussianBlur stdDeviation="${n(borron)} 0"/></filter>` : ''}</defs>`;
const luz = (id: string, x: number, y: number, r: number, o = 1) => op(o, `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="url(#${id}luz)" style="mix-blend-mode:screen"/>`);
const vela = (t: number, i: number) => .5 + .1 * seno(t, 2.3, i * .37) + .07 * seno(t, 5.1, i * .71);
/** motitas o pétalos que flotan en una hoja */
const motas = (t: number, x0: number, cuantas: number, color: string, tam = 1, cae = -1) => Array.from({length: cuantas}, (_, i) => {
  const a = azar(i + x0), b = azar(i + x0 + 50), v = 24 + azar(i + 90) * 40, y = 420 + (((b * 1500 + cae * t * v) % 1500) + 1500) % 1500, r = (3 + azar(i + 30) * 5) * tam;
  return `<ellipse cx="${n(x0 + 60 + a * (LW - 120) + seno(t, .13, a) * 60)}" cy="${n(y)}" rx="${n(r)}" ry="${n(r * (cae > 0 ? .55 : 1))}" transform="rotate(${n(seno(t, .3, b) * 60)} ${n(x0 + 60 + a * (LW - 120))} ${n(y)})" fill="${color}" opacity="${n((cae > 0 ? .85 : .45 + .35 * seno(t, .3, b)) * 100) / 100}"/>`;
}).join('');
/** punto de la ilustración original (1493×2000) en el mundo */
const pt = (x0: number, u: number, v: number): P => [x0 + u * LW / 1493, v * LH / 2000];
/** hojas que se ven, con lo que vive en cada una */
const HOJAS: [string, number][] = [['hoy', HOY], ['patio', MIL], ['estudio', EST]];
const hoja = (src: Src, id: string, t1: number, nom: string, x0: number) => {
  const t = t1 > 39.38 ? t1 - FIN : t1; // en pleno barrido, los pétalos toman el lugar que tienen en el primer cuadro
  let o = `<image href="${src(`assets/chipil/fondos/${nom}.webp`)}" x="${x0}" y="0" width="${LW + 1}" height="${LH}" preserveAspectRatio="none"/>`;
  const L = (u: number, v: number, r: number, i: number, f = 1) => { const [x, y] = pt(x0, u, v); return luz(id, x, y, r, vela(t, i) * f); };
  if (nom === 'hoy') o += L(740, 975, 430, 1, .8) + L(328, 805, 210, 2) + motas(t, x0, 16, '#e0328f', 1.5, 1);
  if (nom === 'patio') {
    o += L(140, 1165, 300, 3, 1.3);
    const [hx, hy] = pt(x0, 60, 720);
    o += Array.from({length: 5}, (_, i) => { const q = ((t * .16 + i / 5) % 1); return `<circle cx="${n(hx + q * 120 + seno(t, .2, i * .3) * 22)}" cy="${n(hy - q * 420)}" r="${n(50 + q * 100)}" fill="url(#${id}hum)" opacity="${n(Math.sin(q * Math.PI) * 80) / 100}"/>`; }).join('');
    o += Array.from({length: 18}, (_, i) => { const [x, y] = pt(x0, 960 + azar(i) * 480, 1000 + azar(i + 40) * 210), b = cl(seno(t, .5, azar(i + 9)) * 1.4); return `<path d="M${n(x + seno(t, .2, i * .2) * 10)} ${n(y)}h${n(26 + azar(i + 5) * 46)}" stroke="#eafff6" stroke-width="5" stroke-linecap="round" opacity="${n(b * 75) / 100}"/>`; }).join('');
    o += motas(t, x0, 20, '#ffe58a');
  }
  if (nom === 'estudio') o += L(593, 520, 210, 4) + L(1377, 552, 210, 5) + L(92, 995, 210, 6) + motas(t, x0, 34, '#ffe2a0', .8);
  return o;
};
/** plantas y objetos del frente: se mueven más que el fondo, cada lado desde su orilla para que nunca se despegue de ella */
const frente = (src: Src, id: string, t: number, nom: string, x0: number, c: Cam) => {
  const di = Math.min(0, -(c.x - x0) * .16), dd = Math.max(0, (x0 + LW - c.x) * .16);
  const mitad = (x: number, d: number) => `<svg x="${n(x + d)}" y="0" width="${LW / 2}" height="${LH}" viewBox="${x} 0 ${LW / 2} ${LH}" overflow="hidden"><image href="${src(`assets/chipil/fondos/${nom}-frente.webp`)}" x="0" y="0" width="${LW}" height="${LH}" preserveAspectRatio="none"/></svg>`;
  let o = mitad(0, di) + mitad(LW / 2, dd);
  if (nom === 'estudio') o += [[1281, 1500], [1366, 1430], [1435, 1475]].map(([u, v], i) => { const [x, y] = pt(0, u, v); return luz(id, x + dd, y, 190, vela(t, 7 + i) * .8); }).join('');
  return `<svg x="${x0}" y="0" width="${LW}" height="${LH}" overflow="hidden">${o}</svg>`;
};
/** orilla rasgada entre dos hojas */
const rasgado = (x: number) => {
  const lado = (s0: number, d: number, sem: number) => Array.from({length: 47}, (_, i) => [x + d + s0 * (azar(i + sem) - .5) * 26 + seno(i, .11, sem) * 7, i * 49 - 12] as P);
  const a = lado(1, -26, 3), b = lado(1, 26, 77), r = (q: P[]) => q.map(([u, v]) => `${n(u)} ${n(v)}`).join('L');
  return `<path d="M${r(a)}L${r([...b].reverse())}Z" fill="#1a0b26" opacity=".4" transform="translate(14 0)"/><path d="M${r(a)}L${r([...b].reverse())}Z" fill="#f6ead0"/><path d="M${r(a.map(([u, v]) => [u + 9, v] as P))}" fill="none" stroke="#d8c49b" stroke-width="4"/>`;
};
const letra = (t: string, x: number, y: number, tam: number, c = '#fff7e6', giro = 0, esc = 1, o = 1) => op(o, g(`translate(${n(x)} ${n(y)}) rotate(${n(giro)}) scale(${n(esc * 1000) / 1000})`, `<text text-anchor="middle" y="${n(tam * .36)}" font-family="Unbounded" font-weight="800" font-size="${tam}" fill="${c}" stroke="${TINTA}" stroke-width="${n(tam * .2)}" stroke-linejoin="round" paint-order="stroke">${t}</text>`));
/** palabra letra por letra; f(i) mueve cada una */
const ANCHO: Record<string, number> = {C: .84, H: .87, 'Í': .4, P: .8, I: .4, L: .68, T: .76, Z: .8};
const palabra = (q: string, x: number, y: number, tam: number, c: string | ((i: number) => string), f: (i: number) => {x?: number; y?: number; r?: number; s?: number; o?: number}) => {
  const L = [...q], A = L.map((a) => (ANCHO[a] ?? .8) * tam);
  let u = x - A.reduce((a, b) => a + b, 0) / 2;
  return L.map((a, i) => { const m = f(i), cx = u + A[i] / 2; u += A[i]; return letra(a, cx + (m.x ?? 0), y + (m.y ?? 0), tam, typeof c === 'string' ? c : c(i), m.r ?? 0, m.s ?? 1, m.o ?? 1); }).join('');
};
/** placa de papel con la fuente del dato */
const placa = (t: number, a: number, b: number, txt: string, y = 1440, x = 500) => {
  const e = brota(t, a, .4) * (1 - s(t, b - .2, b)), w = txt.length * 19.5 + 70;
  return e <= .01 ? '' : g(`translate(${x} ${n(y + (1 - Math.min(1, e)) * 60)}) rotate(-1.2)`, op(cl(e), `<path d="M${-w / 2} -38L${w / 2 - 8} -42L${w / 2} 36L${-w / 2 + 6} 40Z" fill="#160c22" opacity=".35" transform="translate(7 10)"/><path d="M${-w / 2} -38L${w / 2 - 8} -42L${w / 2} 36L${-w / 2 + 6} 40Z" fill="#fff4d8" stroke="${TINTA}" stroke-width="5"/><text text-anchor="middle" y="12" font-family="Inter" font-weight="700" font-size="34" fill="${TINTA}">${txt}</text>`));
};
/** rayitas de sorpresa */
const rayos = (t: number, a: number, x: number, y: number, r: number, c = '#fff7e6') => { const q = (t - a) / .4; return q <= 0 || q >= 1 ? '' : Array.from({length: 9}, (_, i) => { const w = (i / 9) * Math.PI * 2 + .3; const r0 = r * (.55 + q * .5), r1 = r0 + r * .32 * (1 - q); return `<path d="M${n(x + Math.cos(w) * r0)} ${n(y + Math.sin(w) * r0)}L${n(x + Math.cos(w) * r1)} ${n(y + Math.sin(w) * r1)}" stroke="${c}" stroke-width="${n(16 * (1 - q) + 3)}" stroke-linecap="round"/>`; }).join(''); };
/** nubecitas de polvo a los dos lados: primero todos los contornos y luego los rellenos, para que se lean como una sola nube */
const polvo = (t: number, a: number, x: number, y: number, r = 1) => {
  const q = (t - a) / .5;
  if (q <= 0 || q >= 1) return '';
  const e = 1 - (1 - q) ** 3, bolas = [-1, 1].flatMap((d) => [[0, 0, 15], [24, -11, 19], [47, 1, 12]].map(([dx, dy, rr]) => [x + d * (46 + e * 74 + dx) * r, y - 10 + dy * r - q * 16, rr * r * (.45 + .75 * Math.sin(Math.min(1, q * 1.5) * Math.PI / 2)) * (1 - .55 * q * q)]));
  const capa = (extra: string) => bolas.map(([bx, by, br]) => `<circle cx="${n(bx)}" cy="${n(by)}" r="${n(br)}" ${extra}/>`).join('');
  return op(1 - q ** 3, capa(`fill="${TINTA}" stroke="${TINTA}" stroke-width="10"`) + capa('fill="#fff1d6"'));
};

/** gotas que saltan del agua */
const salpica = (t: number, a: number, x: number, y: number, f = 1) => { const q = (t - a) / .6; return q <= 0 || q >= 1 ? '' : Array.from({length: 11}, (_, i) => { const d = i / 5 - 1, al = (170 + azar(i + 7) * 190) * f; return `<ellipse cx="${n(x + d * (70 + q * 230) * f)}" cy="${n(y - Math.sin(q * Math.PI) * al * (1.15 - Math.abs(d) * .7))}" rx="${n((9 + azar(i) * 9) * (1 - q * .6))}" ry="${n((15 + azar(i) * 12) * (1 - q * .6))}" fill="#c9f3ea" stroke="${TINTA}" stroke-width="4"/>`; }).join(''); };


// ───────── la historia ─────────
interface C { t: number; id: string; src: Src; c: Cam }
/** lágrimas que saltan hacia atrás de quien corre */
const lagrimas = (t: number, a: number, b: number, x: number, y: number, d = -1) => (t < a || t > b ? '' : Array.from({length: 8}, (_, i) => {
  const q = ((t - a) * 2.1 + i / 8) % 1;
  return `<path d="M0 -13C9 0 10 12 0 13C-10 12 -9 0 0 -13Z" transform="translate(${n(x + d * q * (120 + (i % 3) * 40))} ${n(y - Math.sin(q * 2.6) * (60 + (i % 4) * 26) + q * 110)}) rotate(${n(d * -50 + q * 60)}) scale(${n((1.95 - q * .9) * 100) / 100})" fill="#9fe6ff" stroke="${TINTA}" stroke-width="4"/>`;
}).join(''));
/** niño triste: se le juntan las lágrimas en el borde de cada ojo y ruedan por la cara */
const llanto = (t: number, a: number, b: number, x: number, y: number) => (t < a || t > b ? '' : [[-6, -372, 1], [62, -376, .85]].flatMap(([dx, dy, m], o) => [0, 1, 2].map((i) => {
  const q = ((t - a) * 1.5 + i / 3 + o * .17) % 1, e = Math.min(1, q * 4) * m, cae = Math.max(0, q - .18);
  return op(1 - s(q, .6, .8), `<path d="M0 -15C10 0 12 14 0 15C-12 14 -10 0 0 -15Z" transform="translate(${n(x + dx - cae * 26 * (o ? -1 : 1))} ${n(y + dy + cae * cae * 330 + cae * 60)}) scale(${n(e * 1.75 * 100) / 100})" fill="#9fe6ff" stroke="${TINTA}" stroke-width="4"/>`);
})).join(''));
/** aros que salen de la panza */
const ondas = (t: number, a: number, x: number, y: number) => [0, .16].map((d) => { const q = (t - a - d) / .7; return q <= 0 || q >= 1 ? '' : `<circle cx="${n(x)}" cy="${n(y)}" r="${n(70 + q * 170)}" fill="none" stroke="#ffe58a" stroke-width="${n(15 * (1 - q) + 2)}" opacity="${n((1 - q) * 100) / 100}"/>`; }).join('');
const corazon = (x: number, y: number, k: number, o: number, rot = 0, c = '#ff4d79') => op(o, `<path d="M0 34C-46 4 -40 -34 -16 -34C-6 -34 0 -26 0 -18C0 -26 6 -34 16 -34C40 -34 46 4 0 34Z" transform="translate(${n(x)} ${n(y)}) rotate(${n(rot)}) scale(${n(k * 100) / 100})" fill="${c}" stroke="${TINTA}" stroke-width="7" stroke-linejoin="round"/>`);

const NINO_LEJOS = 361; // separación entre mamá y niño en la lámina del abrazo

/** abrazo de la lámina: [dibujo, segundo en que entra] */
const abrazo = (t: number, st: [number, number][]) => {
  let j = 0;
  while (j < st.length - 1 && t >= st[j + 1][1]) j++;
  const [q, a] = st[j], sig = st[j + 1];
  const nom = sig && t > sig[1] - .05 && `abrazo-${q}a${sig[0]}` in med ? `abrazo-${q}a${sig[0]}` : `abrazo-${q}`;
  return {nom, q, u: t - a};
};

/** 0–4.9 · hoy: huye la mamá, el niño la alcanza llorando y no se despega */
function gancho({t, src}: C) {
  const X = 1029, para = 1.32;
  if (t < para) {
    // «chillón»: el niño se planta triste y llora; en «y no se te despega» corre a alcanzarla
    const x = X - 440 * (para - t), sale = .9, x0 = 272, u = cl((t - sale) / (para - sale)), xb = mix(x0, X - NINO_LEJOS, u ** 1.15);
    const [qm, pm] = anda('mama-camina', x - X + 100), [qn, pn] = anda('nino-corre', xb - x0 + 160);
    const llora = Math.abs(seno(t, 1.7)), ag = s(t, sale - .1, sale - .02);
    return fig(src, qm, x, PISO - 20, KM, {sombra: 170, pie: pm})
      + (t < sale ? enojado(src, x0, PISO + 10, {flip: true, ...goma(-.03 * llora - .1 * ag)}) + llanto(t, -.6, sale, x0, PISO + 10)
        : polvo(t, sale, x0, PISO + 10, 1.2) + fig(src, qn, xb, PISO + 10, KN, {pie: pn}) + lagrimas(t, sale, para, xb + 60, PISO - 330));
  }
  const {nom, q, u} = abrazo(t, [[1, para], [2, 1.44], [3, 1.6], [4, 1.76], [5, 1.9], [6, 2.03], [7, 2.16], [8, 3.42]]);
  const w = q === 7 ? -rebota(t, 2.16, .8, 5) * .05 : q === 1 ? -rebota(t, para, .4) * .05 : q === 8 ? rebota(t, 3.45, .7, 4) * .03 : 0;
  return `<ellipse cx="${X - (q < 5 ? NINO_LEJOS : 215)}" cy="${PISO - 6}" rx="120" ry="20" fill="#1a0b26" opacity=".4"/>` + fig(src, nom, X, PISO, KA, {flip: true, sombra: 170, ...goma(w + (u > .5 ? seno(t, .5) * .006 : 0))})
    + lagrimas(t, 2.2, 3.2, X - 290, PISO - 420) + rayos(t, 2.16, X - 130, PISO - 480, 330);
}

/** 4.6–7.4 · 1571: la mamá camina junto al lago y el niño la sigue */
function lago({t, src}: C) {
  const x = 1790 + 440 * (t - 4.6), xb = x - 335 - 300 * Math.max(0, 6.1 - t);
  const [qm, pm] = anda('mama-camina', x), [qn, pn] = anda('nino-corre', xb);
  return salpica(t, 6.22, MIL + 1370, 1260, .6) + salpica(t, 6.42, MIL + 1400, 1260, .45) + fig(src, qm, x, PISO - 20, KM, {sombra: 170, pie: pm})
    + fig(src, qn, xb, PISO + 14, KN, {pie: pn});
}

/** 7–13.9 · estudio: Molina presenta la palabra, la ve llegar, la anota y queda en el libro */
function estudio({t, id, src}: C) {
  const X = EST + 392, Y = PISO - 20;
  let o = '';
  if (t < 9.9) {
    const q = t < 8.75 ? (t < 8.35 ? cual('fraile-habla', [1, 1, 2, 3, 4, 5, 6, 5, 6], 9, t - 7.25) : cual('fraile-habla', [5, 4, 5, 6], 8, t - 8.35))
      : t < 9.2 ? cual('fraile-habla', [4, 3, 2, 1], 11, t - 8.75) : cual('fraile-sorpresa', [1, 2, 3, 4, 5, 6], 15, t - 9.2);
    const br = t > 9.45 ? Math.max(0, Math.sin(cl((t - 9.45) / .28) * Math.PI)) * 46 : 0;
    o += fig(src, q, X, Y, KR, {sombra: 165, sube: br, ...goma(t < 9.2 ? seno(t, .9) * .006 : rebota(t, 9.73, .3) * -.05)});
  } else o += polvo(t, 9.86, X - 70, Y, 1.05) + polvo(t, 9.86, X + 215, Y, 1.05) + fig(src, cual('fraile-escribe', [1, 2, 3, 4, 5, 6, 5, 4, 3, 2], 11, t - 9.9, true), X, Y, KR, {sombra: 165, ...goma(-rebota(t, 9.9, .45, 4) * .09)});
  // la entrada del diccionario se escribe sola en el libro grande
  const ren = (tx: string, x: number, y: number, tam: number, a: number, d: number, giro: number, i: number) => {
    const q = cl((t - a) / d), w = tx.length * tam * .56;
    return q <= 0 ? '' : `<clipPath id="${id}ren${i}"><rect x="${n(x - w / 2 - 40)}" y="${n(y - tam * 1.2)}" width="${n((w + 80) * q)}" height="${n(tam * 2)}"/></clipPath>` + g(`rotate(${giro} ${x} ${y})`, `<text clip-path="url(#${id}ren${i})" x="${x}" y="${y}" text-anchor="middle" font-family="IM Fell English" font-size="${tam}" fill="#3b2113">${tx}</text>`);
  };
  if (t > 10.7) {
    const [ax, ay] = pt(EST, 1133, 838), [bx] = pt(EST, 1326, 0);
    const sub = s(t, 12.8, 13.1);
    o += (sub > 0 ? `<path d="M${n(ax - 100)} ${n(ay + 124)}q40 8 ${n(86 * sub)} -1" fill="none" stroke="#d6283f" stroke-width="7" stroke-linecap="round"/>` : '')
      + ren('Tzipitl.', ax, ay + 8, 52, 10.98, .4, -1, 1) + ren('la criatura', ax, ay + 62, 33, 11.4, .4, -1, 2)
      + ren('enferma, a causa', ax, ay + 110, 28, 12.35, .7, -1, 4) + ren('de estar', bx, ay + 8, 36, 13.32, .2, 1, 5) + ren('su madre', bx, ay + 58, 36, 13.52, .2, 1, 6);
  }
  return o;
}

/** 13.6–20.9 · 1571: la panza, el hermanito que patea y el niño que se siente */
function patio({t, src}: C) {
  const X = 2230, pan: P = [X + 69, PISO - 312], bx = X + NINO_LEJOS;
  const pata = [14.62, 17.72].reduce((a, k) => a + rebota(t, k, .55, 5), 0);
  let o = fig(src, t > 18.72 ? (t > 20.1 ? 'abrazo-1m' : 'abrazo-3m') : 'abrazo-1m', X, PISO, KA, {sombra: 170, ...goma(seno(t, .42) * .006 + pata * .022 + (t > 18.72 ? -rebota(t, 18.72, .4) * .03 : 0))});
  o += ondas(t, 14.6, ...pan) + ondas(t, 17.72, ...pan);
  o += corazon(pan[0], pan[1] - 6, .9 * brota(t, 14.62) * (1 + .1 * Math.max(0, seno(t, 1.4))), brota(t, 14.62) * (1 - s(t, 15.7, 16)));
  // el niño
  const salto = (t - 17.76) / .42;
  const brinca = Math.sin(cl((t - 18.42) / .24) * Math.PI) * 54;
  if (t < 18.54) {
    const estira = t > 16.25 && t < 17.76, dx = salto > 0 ? s(salto, 0, 1) * 140 : estira ? -s(t, 16.2, 16.6) * 26 : 0;
    o += fig(src, estira ? 'abrazo-2n' : 'abrazo-1n', X + dx, PISO, KA, {sombra: 0, sube: salto > 0 && salto < 1 ? Math.sin(salto * Math.PI) * 120 : brinca, ...goma(seno(t, .6, .3) * .008 + (t > 16.25 ? rebota(t, 16.25, .4) * .03 : 0) - (salto > 1 ? rebota(t, 18.18, .3) * .05 : 0))})
      + `<ellipse cx="${n(bx + dx)}" cy="${PISO - 4}" rx="112" ry="17" fill="#1a0b26" opacity=".34"/>`;
  } else if (t < 19.66) {
    // se voltea y se cruza de humor
    const an = s(t, 19.52, 19.66);
    o += polvo(t, 18.64, bx + 148, PISO, 1.1)
      + enojado(src, bx + 148, PISO, {flip: true, ...goma(-rebota(t, 18.66, .5, 4) * .08 - an * .1 + seno(t, .7) * .006), sube: brinca});
  } else if (t < 19.84) {
    // voltea hacia hoy y toma impulso
    const q = (t - 19.66) / .18;
    o += `<ellipse cx="${n(bx + 140)}" cy="${PISO - 4}" rx="112" ry="17" fill="#1a0b26" opacity=".34"/>` + g(`translate(${n(bx + 140)} ${PISO}) scale(1 ${n((.9 + .07 * Math.sin(q * Math.PI) - .05 * q) * 1000) / 1000})`, `<image href="${src('assets/chipil/nino-perfil.webp')}" x="-150" y="-590" width="295" height="590"/>`);
  }
  return o + polvo(t, 19.84, bx + 140, PISO + 10, 1.2) + rayos(t, 17.76, bx + 100, PISO - 440, 230);
}

/** 19.8–24.8 · el niño corre de 1571 a hoy y brinca la orilla rasgada */
const xCorre = (t: number) => camara(t).x + mix(mix(178, -10, s(t, 19.84, 21)), -1050, cl((t - 23.3) / 1.5) ** 1.6) - 200 * s(t, 21.95, 22.55);
function carrera({t, src}: C) {
  if (t < 19.84 || t > 24.8) return '';
  const x = xCorre(t), d = Math.abs(x - LW), aire0 = d < 105 ? 1 - (d / 105) ** 2 : 0;
  const [qn, pn] = anda('nino-corre', -x);
  return fig(src, aire0 > .1 ? 'nino-corre-4' : qn, x, PISO + 26, KN, {flip: true, pie: aire0 > .1 ? 0 : pn, sube: aire0 * 160, rot: aire0 ? (x - LW) / 105 * 7 : 0});
}

/** 21.5– · la Flor: contenta, se pone triste, se sienta, pide un abrazo; al final pregunta */
function flor({t, src}: C) {
  const X = 1270 + 100 * s(t, 39.22, 39.5), Y = PISO - 34;
  let q: string, w = seno(t, .5) * .006;
  if (t < 25.4) q = cual('flor-habla', t < 23.9 ? [1, 1, 1, 2, 3, 4, 4, 5, 6, 1] : [1, 2, 3, 4, 5, 4, 3, 2], t < 23.9 ? 8 : 6, t < 23.9 ? t - 22.75 : t - 23.9, t > 23.9);
  else if (t < 26.55) q = cual('flor-triste', [1, 2], 5, t - 25.4, true);
  else if (t < 28.02) q = cual('flor-triste', [3, 4, 5, 6], 3.4, t - 26.55);
  else if (t < 29) q = cual('flor-sienta', [1, 2, 3, 4, 5, 6], 10, t - 28.02);
  else if (t < 36.3) { q = t < 30.4 ? cual('flor-brazos', [1, 2, 4, 5, 6], 12, t - 29) : t > 32.3 && t < 34.74 ? cual('flor-brazos', [3, 3, 2, 3], 2.5, t, true) : t >= 34.74 && t < 35 ? cual('flor-brazos', [4, 5, 6], 12, t - 34.74) : cual('flor-brazos', [6, 5, 5, 6, 6], 3, t, true); w += rebota(t, 29.36, .5, 4) * .035 + rebota(t, 34.86, .5, 4) * .04; } else q = t < 38.75 ? cual('flor-habla', [2, 3, 2, 3, 4, 5, 3, 4], 7, t - 37.1, true) : cual('flor-habla', [4, 5, 6, 1], 7, t - 38.75);
  if (t > 25.4 && t < 26.55) w += Math.abs(seno(t, 1.7)) * .016;
  return fig(src, q, X, Y, KF, {sombra: 165, ...goma(w)}) + (t > 27.3 && t < 28.7 ? lagrimaLenta(t, X, Y) : '');
}
const lagrimaLenta = (t: number, x: number, y: number) => [27.45, 28.05].map((a, i) => { const q = (t - a) / .75; return q <= 0 || q >= 1 ? '' : `<path d="M0 -13C9 0 10 12 0 13C-10 12 -9 0 0 -13Z" transform="translate(${n(x + (i ? 62 : -60))} ${n(y - 430 + q * q * 330)}) scale(1.3)" fill="#9fe6ff" stroke="${TINTA}" stroke-width="4"/>`; }).join('');

/** 29.6–37.8 · en 1571 el niño pide lo mismo y la mamá lo abraza */
function final({t, src}: C) {
  const X = 2230;
  if (t < 35.72) {
    const pide = (t > 32.32 && t < 33.5) || t > 34.8, w = (rebota(t, 34.84, .5, 4) + rebota(t, 32.32, .5, 4)) * .05 + seno(t, .5, .4) * .008;
    return `<ellipse cx="${X - NINO_LEJOS}" cy="${PISO - 6}" rx="118" ry="19" fill="#1a0b26" opacity=".4"/>` + (t > 35.2 ? fig(src, 'abrazo-2m', X + 190 * (1 - s(t, 35.42, 35.72)), PISO, KA, {flip: true, sombra: 170, ...aire(t)}) : '')
      + fig(src, pide ? 'abrazo-2n' : 'abrazo-1n', X, PISO, KA, {flip: true, sombra: 0, ...goma(w), sube: Math.max(0, rebota(t, 34.84, .5, 4) + rebota(t, 32.32, .5, 4)) * 22});
  }
  const {nom, q, u} = abrazo(t, [[3, 35.72], [4, 35.88], [5, 36.02], [6, 36.14], [7, 36.27]]);
  let o = `<ellipse cx="${X - (q < 5 ? NINO_LEJOS : 215)}" cy="${PISO - 6}" rx="120" ry="20" fill="#1a0b26" opacity=".4"/>` + fig(src, nom, X, PISO, KA, {flip: true, sombra: 170, ...goma((q === 7 ? -rebota(t, 36.27, .8, 5) * .055 : 0) + (u > .5 ? seno(t, .5) * .007 : 0))});
  o += rayos(t, 36.27, X - 130, PISO - 480, 330, '#ffe58a');
  o += [0, 1, 2, 3, 4].map((i) => { const q1 = (t - 36.34 - i * .11) / 1.3; return q1 <= 0 || q1 >= 1 ? '' : corazon(X - 130 + (i - 2) * 105 + seno(t, .7, i * .3) * 16, PISO - 640 - q1 * 210 - (i % 2) * 60, (.75 + (i % 3) * .22) * Math.min(1, q1 * 6), 1 - s(q1, .6, 1), (i - 2) * 9); }).join('');
  return o;
}

/** letreros: siempre en el mismo lugar de la pantalla, bajo los subtítulos */
const YP = 566;
const AMAR = '#ffd23f', CREMA = '#fff7e6';
function letreros({t, c}: C) {
  let o = '';
  const cae = (q: string, a: number, b: number, x: number, y: number, tam: number, col: string) => (t < a || t > b + .25 ? '' : palabra(q, x, y, tam, col, (i) => { const e = brota(t, a + i * .035, .36), f = s(t, b, b + .22); return {s: Math.max(.01, e) * (1 - f * .4), y: (1 - Math.min(1, e)) * -60 - f * 70, r: (i % 2 ? 1 : -1) * (3 + rebota(t, a + i * .035, .5) * 7), o: cl(e * 2) * (1 - f)}; }));
  o += cae('CHÍPIL', 3.5, 4.3, 540, YP, 148, AMAR);
  // TZÍPITL sale del lago, acompaña a la cámara y se adelanta al estudio
  if (t > 6 && t < 7.5) {
    const [lx, ly] = enPantalla(c, MIL + 1370, 1260), f = s(t, 7.02, 7.42);
    o += palabra('TZÍPITL', 540, YP, 128, CREMA, (i) => {
      const [mx] = [540 + (i - 3) * 100], q = cl((t - 6.22 - i * .05) / .36), e = q * q * (3 - 2 * q);
      return {x: (lx - mx) * (1 - e) + f * 1100, y: (ly - YP) * (1 - e) - Math.sin(q * Math.PI) * 165 - f * 40, r: (1 - e) * (i % 2 ? 200 : -200) + (i % 2 ? 3 : -3) + f * 10, s: q <= 0 ? .01 : .35 + e * .65 + rebota(t, 6.58 + i * .05, .4) * .12, o: q <= 0 ? 0 : 1};
    });
  }
  o += cae('1571', 7.46, 8.62, 716, 620, 190, AMAR);
  {
    const e = brota(t, 8.72, .4) * (1 - s(t, 9.75, 9.95));
    if (e > .01) o += g(`translate(752 1190) rotate(-2) scale(${n(e * 1000) / 1000})`, `<path d="M-186 -70L182 -76L188 68L-180 74Z" fill="#160c22" opacity=".35" transform="translate(8 11)"/><path d="M-186 -70L182 -76L188 68L-180 74Z" fill="#fff4d8" stroke="${TINTA}" stroke-width="6"/><text text-anchor="middle" y="-12" font-family="Unbounded" font-weight="800" font-size="38" fill="${TINTA}">Fray Alonso</text><text text-anchor="middle" y="42" font-family="Unbounded" font-weight="800" font-size="38" fill="${TINTA}">de Molina</text>`);
  }
  // la palabra llega volando y él la mete al libro
  if (t > 9.02 && t < 10.62) {
    const e = brota(t, 9.05, .5), f = s(t, 9.98, 10.5), [bx, by] = enPantalla(c, EST + 392 + 215, PISO - 390);
    o += g(`translate(${n(mix(mix(1500, 742, e), bx, f))} ${n(mix(640 + seno(t, 1.1) * 12, by, f * f) - Math.sin(f * Math.PI) * 40)}) rotate(${n(f * 340)}) scale(${n(mix(1, .06, f) * 1000) / 1000})`, palabra('TZÍPITL', 0, 0, 92, CREMA, (i) => ({r: i % 2 ? 4 : -4, y: seno(t, 1.4, i * .13) * 8})));
    o += rayos(t, 10.48, bx, by, 110, '#ffe58a');
  }
  o += placa(t, 11.05, 13.8, 'Molina, 1571 · recreación', 1440, 480);
  // TZÍPITL → CHÍPIL mientras corre de una época a otra
  if (t > 20.95 && t < 24.4) {
    const T = 122, W = (q: string) => [...q].map((a) => (ANCHO[a] ?? .8) * T), A = W('TZÍPITL'), B = W('CHÍPIL');
    const cx = (w: number[], i: number) => 540 - w.reduce((a, b) => a + b, 0) / 2 + w.slice(0, i).reduce((a, b) => a + b, 0) + w[i] / 2;
    const va = s(t, 22.62, 23.12), sale = s(t, 24.1, 24.34), nota = (i: number) => brota(t, 21.0 + i * .045, .36), col = va > .5 ? AMAR : CREMA;
    const bote = (i: number) => rebota(t, 23.28 + i * .02, .5, 4);
    const se = (q: string, i: number, a: number) => { const u = t - a, e = nota(i); return u <= 0 ? letra(q, cx(A, i), YP, T, CREMA, i % 2 ? 3 : -3, Math.max(.01, e)) : u > .9 ? '' : letra(q, cx(A, i) + (i < 3 ? -1 : 1) * u * (i < 3 ? 1050 : 800), YP - (i === 5 ? 900 : 420) * u + 1700 * u * u, T, CREMA, u * (i < 3 ? -400 : 400), 1); };
    o += se('T', 0, 22.5) + se('Z', 1, 22.6) + se('T', 5, 22.7);
    ([[2, 2], [3, 3], [4, 4], [6, 5]] as P[]).forEach(([a, b]) => { o += letra('TZÍPITL'[a], mix(cx(A, a), cx(B, b), va), YP - bote(b) * 26 - sale * 70, T, col, b % 2 ? 3 : -3, Math.max(.01, nota(a)) * (1 + bote(b) * .12), 1 - sale); });
    ([['C', 0], ['H', 1]] as [string, number][]).forEach(([q, i]) => { const e = brota(t, 22.95 + i * .1, .34); if (e > 0) o += letra(q, cx(B, i), YP - (1 - Math.min(1, e)) * 110 - bote(i) * 26 - sale * 70, T, AMAR, i % 2 ? 3 : -3, 1 + bote(i) * .12, cl(e * 3) * (1 - sale)); });
  }
  // la misma palabra en las dos épocas
  const [fx] = enPantalla(c, 1268, 0), nx = Math.min(832, enPantalla(c, 1876, 0)[0]);
  if (t > 30.3 && t < 36) {
    const tag = (tx: string, x: number, a: number, w: number) => { const e = brota(t, a, .4) * (1 - s(t, 35.4, 35.65)); return e <= .01 ? '' : g(`translate(${n(x)} 544) rotate(-2) scale(${n(e * 1000) / 1000})`, `<rect x="${-w / 2}" y="-34" width="${w}" height="68" rx="10" fill="#fff4d8" stroke="${TINTA}" stroke-width="6"/><text text-anchor="middle" y="15" font-family="Unbounded" font-weight="800" font-size="40" fill="${TINTA}">${tx}</text>`); };
    o += tag('HOY', fx, 30.62, 170) + tag('1571', nx, 31.85, 190);
    o += cae('CHÍPIL', 33.55, 35.3, fx, 652, 80, AMAR) + cae('TZÍPITL', 33.8, 35.3, nx, 652, 66, AMAR);
  }
  return o;
}
/** lluvia que se apaga cuando la Flor levanta la cara */
const lluvia = (t: number) => { const o = s(t, 26.6, 27.2) * (1 - s(t, 28.9, 29.4)); return o <= 0 ? '' : `<rect width="1080" height="1920" fill="#6a78d8" opacity="${n(o * 36) / 100}" style="mix-blend-mode:multiply"/>` + op(o * .75, Array.from({length: 46}, (_, i) => { const v = 1500 + azar(i) * 900, y = ((azar(i + 60) * 2200 + t * v) % 2200) - 140, x = azar(i + 20) * 1240 - 40 - y * .1, l = 46 + azar(i + 4) * 50; return `<path d="M${n(x)} ${n(y)}l${n(-l * .1)} ${n(l)}" stroke="#d3ecff" stroke-width="${n(3 + azar(i + 8) * 3)}" stroke-linecap="round"/>`; }).join('')); };

export function drawChipil(_l: ChipilProps, t0: number, id: string, src: Src) {
  const t = cl(t0, 0, FIN - .001), c = camara(t);
  const v = Math.abs(camara(Math.min(FIN, t + .008)).x - camara(Math.max(0, t - .008)).x) / .016 * c.z;
  const borron = cl((v - 1500) / 190, 0, 13);
  const izq = c.x - 540 / c.z, der = c.x + 540 / c.z;
  const ven = HOJAS.filter(([, x0]) => x0 < der + 60 && x0 + LW > izq - 60);
  const k: C = {t, id, src, c};
  let m = ven.map(([q, x0]) => hoja(src, id, t, q, x0)).join('');
  if (t < 4.95) m += gancho(k);
  if (t > 39.1) m += gancho({...k, t: t - FIN}); // el final barre hasta el primer cuadro: el video da la vuelta sin corte
  if (t > 4.15 && t <= 6.9) m += `<svg x="${LW}" y="0" width="${LW * 2}" height="${LH}" viewBox="${LW} 0 ${LW * 2} ${LH}" overflow="hidden">${lago(k)}</svg>`; // salen de detrás de la orilla rasgada
  if (t > 6.9 && t < 14.7) m += estudio(k);
  if (t > 13.6 && t < 23) m += patio(k);
  if (t > 29.6 && t < 37.9) m += final(k);
  m += ven.map(([q, x0]) => frente(src, id, t, q, x0, c)).join('');
  m += [LW, LW * 2].filter((x) => x > izq - 80 && x < der + 80).map(rasgado).join('');
  if (t > 20.5) m += flor(k);
  m += carrera(k); // brinca de 1571 a hoy por delante de la Flor
  if (t > 6.9 && t < 7.7) m += lago(k);
  const mundo = g(`translate(540 960) scale(${n(c.z * 10000) / 10000}) translate(${n(-c.x * 10) / 10} ${n(-c.y * 10) / 10})`, m);
  const calido = s(t, 36.1, 36.6) * (1 - s(t, 37, 37.4));
  return DEFS(id, borron) + (borron ? `<g filter="url(#${id}bor)">${mundo}</g>` : mundo) + lluvia(t) + luz(id, 540, 1000, 900, calido * .16)
    + `<rect width="1080" height="1920" fill="url(#${id}vin)" opacity=".7"/><rect width="1080" height="620" fill="url(#${id}alto)"/>` + letreros(k);
}

/** portada 1080×1920, sobria: 1571 al anochecer, el abrazo junto a la luz del fogón y letra de libro; lo importante cabe en el recorte 3:4 (y 240–1680) */
export function portadaChipil(src: Src) {
  const id = 'por', T = '#f7ead0', ORO = '#e2b45a';
  const linea = (y: number, tam: number, txt: string, sep: number, c = T) => `<text x="540" y="${y}" text-anchor="middle" font-family="Playfair Display" font-weight="700" font-size="${tam}" letter-spacing="${sep}" fill="${c}">${txt}</text>`;
  const lista = `<image href="${src('assets/chipil/fondos/patio.webp')}" width="${LW}" height="${LH}" preserveAspectRatio="none"/>`;
  return DEFS(id) + `<defs><filter id="pf1" x="0" y="0" width="100%" height="100%"><feGaussianBlur stdDeviation="2.5"/><feColorMatrix type="saturate" values=".7"/></filter><filter id="pf2" x="-5%" y="-5%" width="110%" height="110%"><feColorMatrix type="saturate" values=".82"/><feComponentTransfer><feFuncR type="linear" slope=".93"/><feFuncG type="linear" slope=".84"/><feFuncB type="linear" slope=".8"/></feComponentTransfer></filter>
<linearGradient id="pcie" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#120c22" stop-opacity=".95"/><stop offset=".3" stop-color="#120c22" stop-opacity=".66"/><stop offset=".46" stop-color="#120c22" stop-opacity="0"/><stop offset=".8" stop-color="#120c22" stop-opacity="0"/><stop offset="1" stop-color="#120c22" stop-opacity=".85"/></linearGradient></defs>`
    + `<g filter="url(#pf1)">${g('translate(540 960) scale(1.12) translate(-560 -1190)', lista)}</g><rect width="1080" height="1920" fill="#5b4a8c" opacity=".78" style="mix-blend-mode:multiply"/>`
    + luz(id, 150, 1090, 520, .95) + luz(id, 540, 1240, 760, .42)
    + `<ellipse cx="640" cy="1666" rx="300" ry="38" fill="#120820" opacity=".55"/><g filter="url(#pf2)">${fig(src, 'abrazo-7', 740, 1676, 1.04, {flip: true, sombra: 0})}</g>`
    + `<rect width="1080" height="1920" fill="url(#pcie)"/><rect width="1080" height="1920" fill="url(#${id}vin)"/>`
    + linea(318, 38, 'PALABRAS DEL NÁHUATL', 9, ORO) + `<text x="540" y="542" text-anchor="middle" font-family="Playfair Display" font-weight="900" font-size="232" letter-spacing="2" fill="${T}">Chípil</text>`
    + `<path d="M390 600H690" stroke="${ORO}" stroke-width="4"/>` + linea(672, 54, 'Lo que significaba en 1571', 1);
}
