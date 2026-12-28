// Hojas de estilos para personajes de Frecuencia Lab: diseños propios bailando a 128 BPM.
// node scripts/estilos-personaje.mjs [carpeta] [--hoja 1|2|3|4] [--foto]  → estilos-N.png y estilos-N.mp4 (16 tiempos exactos: se repite sin salto)
// Hoja 1: simples (bloque, fideo, recorte, bocina). Hoja 2: con más detalle (plumón, larguirucho, peludo, veterano), sale de src/lib/elenco.ts. Hojas 3 y 4: la BANDA (público a color).
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {mkdirSync, readFileSync, rmSync} from 'node:fs';
import path from 'node:path';
import {BANDA, fiestero, largo, peludo, plumon, veteranoBaila} from '../src/lib/elenco.ts';

const require = createRequire(import.meta.url);
const RAIZ = path.resolve(import.meta.dirname, '..');
const SAL = path.resolve(process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : path.join(RAIZ, 'out/estilos'));
const BPM = 128;
const FPS = 30;
const T = 60 / BPM;
const INK = '#17122e';
const C = {piel: '#c98a5b', gris: '#b9b4e6', turq: '#19c9b4', nar: '#ff6a2b', crema: '#fff1d6', rosa: '#ff4fa3', lima: '#dcff2e', azul: '#3d5bff'};

const n = (x) => Math.round(x * 10) / 10;
const TAU = Math.PI * 2;
const cl = (x) => Math.max(0, Math.min(1, x));
/** el cuerpo cae en cada golpe y rebota: 0 arriba, 1 abajo */
const caida = (b) => Math.pow(0.5 + 0.5 * Math.cos(TAU * b), 1.6);
/** va de -1 a 1 y se queda un momento en cada lado */
const lado = (b) => Math.tanh(2.6 * Math.sin(Math.PI * b)) / Math.tanh(2.6);
const parpadeo = (b) => Math.abs(((b + 1.4) % 4) - 2) < 0.16;
/** ojos abiertos, o dos arquitos cuando parpadea */
const ojos = (cerrado, abiertos, x, a, w) => (cerrado ? [-1, 1].map((k) => `<path d="M${k * x - a} -2Q${k * x} ${n(a * 0.75)} ${k * x + a} -2" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round"/>`).join('') : abiertos);

/** brazo o pierna de fideo: una curva gruesa con su contorno */
const fideo = (p, w, col, ln = 0) => {
  const [a, m, c] = p;
  const d = `M${n(a[0])} ${n(a[1])}Q${n(m[0])} ${n(m[1])} ${n(c[0])} ${n(c[1])}`;
  return (ln ? `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + ln * 2}" stroke-linecap="round"/>` : '') + `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`;
};
const f = (d, col, ln = 0, extra = '') => `<path d="${d}" fill="${col}"${ln ? ` stroke="${INK}" stroke-width="${ln}" stroke-linejoin="round"` : ''} ${extra}/>`;
const ci = (x, y, r, col, ln = 0) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${col}"${ln ? ` stroke="${INK}" stroke-width="${ln}"` : ''}/>`;
const el = (x, y, a, b, col, ln = 0) => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(a)}" ry="${n(b)}" fill="${col}"${ln ? ` stroke="${INK}" stroke-width="${ln}"` : ''}/>`;
const g = (tr, s) => `<g transform="${tr}">${s}</g>`;

/* ------------------------------------------------ 1. Bloque: cabeza enorme, cuerpo chiquito, línea gruesa */
function bloque(b) {
  const d = caida(b);
  const s = lado(b);
  const L = 11;
  const y = 26 * d;
  const ojo = parpadeo(b);
  const pierna = (k) => {
    const alza = Math.max(0, k * s) * 26 * (1 - d);
    return f(`M${k * 34 - 21} ${-120 + y}H${k * 34 + 21}L${k * 40 + 18} ${-26 - alza}H${k * 40 - 18}Z`, C.nar, L) + f(`M${k * 40 - 26} ${-alza}V${-22 - alza}Q${k * 40} ${-42 - alza} ${k * 40 + 26 + k * 8} ${-22 - alza}V${-alza}Z`, C.crema, L);
  };
  const mano = (k) => {
    const u = 0.5 + 0.5 * k * s;
    const [hx, hy] = [k * (128 + 66 * u), -108 - 190 * u + y * 0.6];
    return fideo([[k * 56, -182 + y], [k * (112 + 74 * u), -170 + 26 * u + y], [hx, hy]], 30, C.turq, L) + g(`translate(${n(hx)} ${n(hy)}) rotate(${n(k * (8 + 14 * u))})`, `<rect x="-27" y="-27" width="54" height="50" rx="9" fill="${C.piel}" stroke="${INK}" stroke-width="${L}"/>` + `<path d="M-8 -25v16M10 -25v16" stroke="${INK}" stroke-width="${L * 0.6}" stroke-linecap="round"/>`);
  };
  const cab = g(`translate(${n(s * 9)} ${n(-206 + y)}) rotate(${n(s * 5)}) scale(${n(100 + 5 * d) / 100} ${n(100 - 6 * d) / 100})`,
    // pelo: un solo bloque con tres ondas
    f('M-142 -196Q-172 -262 -112 -292Q-88 -346 -24 -326Q28 -360 78 -322Q146 -320 142 -258Q170 -226 142 -190Z', C.gris, L)
    + f('M-128 -222Q0 -246 128 -222L120 -70H-120Z', C.piel, L)
    + f('M-132 -122H-92L-74 -104H74L92 -122H132L112 -2Q0 34 -112 -2Z', C.gris, L)
    + f(`M-44 -62H44Q40 ${n(-30 + 12 * d)} 0 ${n(-26 + 14 * d)}Q-40 ${n(-30 + 12 * d)} -44 -62Z`, INK)
    + f(`M-26 ${n(-38 + 9 * d)}Q0 ${n(-52 + 9 * d)} 26 ${n(-38 + 9 * d)}Q14 ${n(-28 + 13 * d)} 0 ${n(-28 + 13 * d)}Q-14 ${n(-28 + 13 * d)} -26 ${n(-38 + 9 * d)}Z`, C.rosa)
    + g('translate(0 -160)', ojos(ojo, el(-44, 0, 43, 45, '#fff', L) + el(44, 0, 43, 45, '#fff', L) + ci(-39 + s * 12, 4, 13, INK) + ci(39 + s * 12, 4, 13, INK), 46, 28, L))
    + f('M-20 -118Q0 -140 20 -118Q22 -98 0 -98Q-22 -98 -20 -118Z', '#a96a42', L * 0.8)
    + `<path d="M-78 ${n(-236 - 16 * (1 - d))}L-28 ${n(-246 - 18 * (1 - d))}M78 ${n(-236 - 16 * (1 - d))}L28 ${n(-246 - 18 * (1 - d))}" stroke="${INK}" stroke-width="16" stroke-linecap="round"/>`);
  return pierna(-1) + pierna(1)
    + f(`M-74 ${-212 + y}H74L52 ${-104 + y}H-52Z`, C.turq, L) + f(`M-20 ${-212 + y}H20L14 ${-104 + y}H-14Z`, C.crema, L * 0.7) + cab + mano(-1) + mano(1);
}

/* ------------------------------------------------ 2. Fideo: un frijol alto con brazos y piernas de liga */
function fideos(b) {
  const d = caida(b);
  const s = lado(b);
  const L = 6;
  const y = 22 * d;
  const x = s * 16;
  const ojo = parpadeo(b + 1);
  const pie = (k) => {
    const a = Math.max(0, -k * s) * 34 * (1 - d);
    const [px, py] = [k * 46, -10 - a];
    return fideo([[x * 0.6 + k * 26, -196 + y], [k * (58 + 26 * d), -104 + y], [px, py - 9]], 23, C.nar, L) + g(`translate(${n(px)} ${n(py)}) scale(${k} 1)`, f('M-20 11Q-22 -18 6 -18Q38 -14 38 11Z', '#fff', L));
  };
  // los brazos hacen ola: la mano va medio tiempo detrás del codo
  const brazo = (k) => {
    const o = Math.sin(Math.PI * b + (k > 0 ? 0 : Math.PI));
    const o2 = Math.sin(Math.PI * b - 0.9 + (k > 0 ? 0 : Math.PI));
    const [hx, hy] = [x + k * (142 + 8 * o), -330 - 120 * o2 + y];
    return fideo([[x + k * 58, -300 + y], [x + k * 128, -262 - 70 * o + y], [hx, hy]], 21, C.turq, L) + ci(hx, hy, 18, C.piel, L);
  };
  const cuerpo = 'M-70 -186Q-72 -160 0 -160Q72 -160 70 -186L74 -470Q74 -548 0 -548Q-74 -548 -74 -470Z';
  return pie(-1) + pie(1) + brazo(-1) + brazo(1)
    + g(`translate(${n(x)} ${n(y)}) skewX(${n(-s * 3.5)})`,
      [L / 2, -L / 2].map((e, i) => [[-64, -516, 40], [64, -516, 40], [-38, -566, 44], [38, -566, 44], [0, -592, 44], [0, -550, 50]].map(([a, c, r]) => ci(a, c, r + e, i ? C.gris : INK)).join('')).join('')
      + f(cuerpo, C.piel, L)
      + f('M-72 -350Q0 -326 72 -350L70 -186Q72 -160 0 -160Q-72 -160 -70 -186Z', C.turq, L)
      + f('M-15 -334H15V-162H-15Z', C.crema)
      + f('M-72 -426V-352Q-66 -308 0 -300Q66 -308 72 -352V-426Q52 -398 34 -410Q0 -426 -34 -410Q-52 -398 -72 -426Z', C.gris, L)
      + g('translate(0 -462)', ojos(ojo, el(-31 + s * 5, 0, 10, 14, INK) + el(31 + s * 5, 0, 10, 14, INK), 31, 13, L + 1))
      + `<path d="M-24 -376Q0 ${n(-346 + 10 * d)} 24 -376" fill="none" stroke="${INK}" stroke-width="${L + 1}" stroke-linecap="round"/>`
      + el(-52, -436, 11, 7, '#e8836a') + el(52, -436, 11, 7, '#e8836a'));
}

/* ------------------------------------------------ 3. Recorte: triángulos sin contorno, dos tonos por pieza */
function recorte(b) {
  const d = caida(b);
  const s = lado(b);
  const y = 24 * d;
  const x = s * 14;
  const pie = (k) => {
    const ab = 64 + 10 * d;
    return f(`M${n(x + k * 6)} ${-250 + y}L${n(x + k * 66)} ${-236 + y}L${k * (ab + 15)} -14L${k * (ab - 15)} -14Z`, k < 0 ? '#d94a14' : C.nar) + f(`M${k * (ab - 18)} 0V-20H${k * (ab + 16)}L${k * (ab + 40)} 0Z`, C.crema);
  };
  const brazo = (k) => {
    const u = 0.5 + 0.5 * k * s;
    const cx = x + k * (152 - 10 * u);
    const cy = -330 + 10 * (1 - u) + y;
    const [hx, hy] = [x + k * (112 + 40 * (1 - u)), cy - 128 * u + 74 * (1 - u)];
    return f(`M${n(x + k * 40)} ${n(-410 + y)}L${n(cx)} ${n(cy - 12)}L${n(cx - k * 8)} ${n(cy + 16)}L${n(x + k * 52)} ${n(-346 + y)}Z`, k < 0 ? '#0f9486' : C.turq)
      + `<path d="M${n(cx)} ${n(cy)}L${n(hx)} ${n(hy)}" stroke="${k < 0 ? '#0f9486' : C.turq}" stroke-width="27" stroke-linecap="round"/>` + ci(hx, hy, 21, k < 0 ? '#a96a42' : C.piel);
  };
  return pie(-1) + pie(1) + brazo(-1) + brazo(1)
    + g(`translate(${n(x)} ${n(y)}) rotate(${n(s * 2.5)} 0 -250)`,
      f('M-104 -424L104 -424L64 -222H-64Z', C.turq) + f('M-104 -424L0 -424V-222H-64Z', '#0f9486') + f('M-34 -424H34L0 -262Z', C.crema) + f('M-34 -424H0V-262Z', '#e3cfa8'))
    + g(`translate(${n(x + s * 6)} ${n(-428 + y * 1.15)}) rotate(${n(s * 7)})`,
      // afro redondo, lentes de sol y barba en punta: tres formas y ya
      ci(0, -138, 104, '#8a84c9') + `<path d="M0 -242A104 104 0 0 1 0 -34Z" fill="${C.gris}"/>`
      + f('M-60 -140H60V-40L0 24L-60 -40Z', C.piel) + f('M-60 -140H0V24L-60 -40Z', '#a96a42')
      + f('M-60 -66L-22 -54H22L60 -66V-34L0 42L-60 -34Z', C.gris) + f('M-60 -66L-22 -54H0V42L-60 -34Z', '#8a84c9')
      + f(`M-24 -36H24Q20 ${n(-18 + 12 * d)} 0 ${n(-16 + 13 * d)}Q-20 ${n(-18 + 12 * d)} -24 -36Z`, INK) + f('M-19 -36H19L16 -29H-16Z', '#fff')
      + f('M-74 -118H74V-104Q70 -72 36 -72Q8 -74 6 -100H-6Q-8 -74 -36 -72Q-70 -72 -74 -104Z', C.rosa)
      + f(`M${n(-56 + s * 6)} -108h16l-14 26h-9Z`, '#fff', 0, 'opacity=".75"') + f(`M${n(28 + s * 6)} -108h16l-14 26h-9Z`, '#fff', 0, 'opacity=".75"'));
}

/* ------------------------------------------------ 4. Bocina: el personaje es el sonido */
function bocina(b) {
  const d = caida(b);
  const s = lado(b);
  const L = 8;
  const y = 28 * d;
  const ojo = parpadeo(b + 3);
  const pie = (k) => {
    const a = Math.max(0, k * s) * 40 * (1 - d);
    const px = k * 58;
    return fideo([[k * 46, -130 + y], [k * (74 + 20 * d), -70 + y * 0.6], [px, -18 - a]], 20, INK) + f(`M${n(px - 30)} ${n(-a)}V${n(-22 - a)}Q${n(px - 26)} ${n(-44 - a)} ${px} ${n(-42 - a)}Q${n(px + 34 + k * 10)} ${n(-38 - a)} ${n(px + 32 + k * 12)} ${n(-a)}Z`, C.nar, L) + f(`M${n(px - 30)} ${n(-a)}V${n(-11 - a)}H${n(px + 32 + k * 12)}V${n(-a)}Z`, '#fff', L * 0.7);
  };
  const brazo = (k) => {
    const u = 0.5 + 0.5 * k * s;
    const [hx, hy] = [k * (168 - 16 * u), -250 - 190 * u + y];
    return fideo([[k * 104, -270 + y], [k * (178 - 8 * u), -258 - 40 * u + y], [hx, hy]], 20, INK) + ci(hx, hy, 25, '#fff', L) + `<path d="M${n(hx - 9)} ${n(hy - 24)}v15M${n(hx + 7)} ${n(hy - 24)}v15" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;
  };
  const boca = 0.72 + 0.28 * d;
  return pie(-1) + pie(1) + brazo(-1) + brazo(1)
    + g(`translate(${n(s * 8)} ${n(-118 + y)}) rotate(${n(s * 5)}) scale(${n(1000 + 55 * d) / 1000} ${n(1000 - 65 * d) / 1000})`,
      `<path d="M-112 -330Q-112 -470 0 -470Q112 -470 112 -330" fill="none" stroke="${INK}" stroke-width="40"/><path d="M-112 -330Q-112 -470 0 -470Q112 -470 112 -330" fill="none" stroke="${C.rosa}" stroke-width="24"/>`
      + `<rect x="-116" y="-430" width="232" height="430" rx="46" fill="${C.azul}" stroke="${INK}" stroke-width="${L}"/>`
      + [-1, 1].map((k) => `<rect x="${k * 126 - 24}" y="-372" width="48" height="104" rx="22" fill="${C.rosa}" stroke="${INK}" stroke-width="${L}"/>`).join('')
      + g('translate(0 -318)', ojos(ojo, ci(-47, 0, 42, '#fff', L) + ci(47, 0, 42, '#fff', L) + ci(-42 + s * 12, 4, 15, INK) + ci(42 + s * 12, 4, 15, INK), 47, 28, L + 1))
      + ci(0, -142, 96, C.lima, L) + ci(0, -142, 74, INK)
      + g(`translate(0 -142)`, el(0, 0, 62 * (0.92 + 0.08 * d), 62 * boca, '#3a1030') + `<clipPath id="bo"><ellipse rx="${n(62 * (0.92 + 0.08 * d))}" ry="${n(62 * boca)}"/></clipPath><g clip-path="url(#bo)">${el(0, 52, 44, 34, C.rosa)}<rect x="-62" y="${n(-62 * boca)}" width="124" height="22" fill="#fff"/></g>`));
}

/** fondo con marcos de bodega que laten: deja claro el lugar sin quitarle vista al personaje */
const bodega = (b, claro) => [0, 1, 2].map((i) => { const h = Math.exp(-((((b - i * 0.16) % 1) + 1) % 1) * 4); const k = 1 - i * 0.2; return g(`translate(270 470) scale(${k})`, `<path d="M-250 330V-190L0 -330L250 -190V330" fill="none" stroke="${claro}" stroke-width="${n(9 + 7 * h)}" stroke-linejoin="round" opacity="${n((0.16 + 0.22 * h) * 100) / 100}"/>`); }).join('');

const HOJAS = {1: [
  {n: '1', t: 'BLOQUE', d: 'Cabezón, línea gruesa', bg: '#5b2bd9', f: bloque, k: 1.06},
  {n: '2', t: 'FIDEO', d: 'Alto y de liga, línea fina', bg: '#ff8a3d', f: fideos, k: 1.03},
  {n: '3', t: 'RECORTE', d: 'Triángulos y lentes, sin contorno', bg: '#ffc52e', f: recorte, k: 1.0},
  {n: '4', t: 'BOCINA', d: 'El personaje es el sonido', bg: '#0fae9c', f: bocina, k: 1.05},
], 2: [
  {n: '5', t: 'PLUMÓN', d: 'Bola de chamarra', bg: '#ffc52e', piso: '#f0a91c', marco: '#fff', f: (b) => plumon('a', b), k: 1.06},
  {n: '6', t: 'LARGUIRUCHO', d: 'Nariz, cuello y campana', bg: '#12b3a0', piso: '#0c9384', marco: '#fff', f: (b) => largo('b', b), k: 0.98},
  {n: '7', t: 'PELUDO', d: 'La criatura de la fiesta', bg: '#ff7a3d', piso: '#e65f22', marco: '#fff', f: (b) => peludo('c', b), k: 1.02},
  {n: '8', t: 'VETERANO', d: 'El raver del 2000', bg: '#5b2bd9', piso: '#451cb3', marco: '#fff', f: (b) => veteranoBaila('d', b), k: 1.0},
], ...Object.fromEntries([3, 4].map((h) => [h, BANDA.slice((h - 3) * 4, (h - 2) * 4).map((q, i) => ({
  n: String(9 + (h - 3) * 4 + i), t: q.nombre, d: ['Alta, rayas y estrellas', 'Ancho y de overol', 'Punk de estoperoles', 'La más rave de todas', 'Nunca se le ven los ojos', 'Pura melena y lunares', 'Trae el sonido en la cara', 'Trenzas que bailan solas'][(h - 3) * 4 + i],
  ...[{bg: '#5b2bd9', piso: '#451cb3'}, {bg: '#ff7a3d', piso: '#e65f22'}, {bg: '#12b3a0', piso: '#0c9384'}, {bg: '#ffc52e', piso: '#f0a91c'}][(i + (h - 3)) % 4], marco: '#fff', f: (b) => fiestero(`h${i}`, b, q), k: 1.02,
}))]))};
const HOJA = process.argv.includes('--hoja') ? process.argv[process.argv.indexOf('--hoja') + 1] : '1';
const PANEL = HOJAS[HOJA];

function cuadro(t) {
  const b = t / T;
  const pulso = Math.exp(-(b % 1) * 4);
  let s = `<rect width="1080" height="1920" fill="${INK}"/>`;
  PANEL.forEach((p, i) => {
    const [x, y] = [(i % 2) * 540, Math.floor(i / 2) * 960];
    s += `<g transform="translate(${x} ${y})"><clipPath id="p${i}"><rect width="540" height="960"/></clipPath><g clip-path="url(#p${i})"><rect width="540" height="960" fill="${p.bg}"/>${p.piso ? `<rect y="760" width="540" height="200" fill="${p.piso}"/>${bodega(b, p.marco)}` : `<circle cx="270" cy="440" r="${n(232 + 14 * pulso)}" fill="#fff" opacity=".1"/>`}<ellipse cx="270" cy="800" rx="${n(150 - 10 * pulso)}" ry="20" fill="${INK}" opacity=".35"/>${g(`translate(270 798) scale(${p.k})`, p.f(b))}</g>`
      + `<text x="270" y="876" font-family="Titulo" font-size="42" text-anchor="middle" fill="${p.bg === '#ffc52e' ? INK : '#fff'}">${p.n}. ${p.t}</text><text x="270" y="916" font-family="Texto" font-size="25" text-anchor="middle" fill="${p.bg === '#ffc52e' ? INK : '#fff'}" opacity=".9">${p.d}</text></g>`;
  });
  return s;
}

const fuente = (nom, arch) => `@font-face{font-family:${nom};src:url(data:font/woff2;base64,${readFileSync(path.join(RAIZ, 'public/fonts', arch)).toString('base64')});font-weight:900}`;
const [TIT, TXT] = ['unbounded-latin-800-normal.woff2', 'inter-latin-700-normal.woff2'];
const {chromium} = require('playwright');
mkdirSync(SAL, {recursive: true});
const TMP = path.join(SAL, `cuadros-${HOJA}`);
mkdirSync(TMP, {recursive: true});
const nav = await chromium.launch();
const total = Math.round(16 * T * FPS);
const soloFoto = process.argv.includes('--foto');
const lista = soloFoto ? [0, 4, 9, 14, 21, 28] : Array.from({length: total}, (_, i) => i);
await Promise.all([0, 1, 2, 3].map(async (w) => {
  const pg = await nav.newPage({viewport: {width: 1080, height: 1920}});
  await pg.setContent(`<style>${fuente('Titulo', TIT)}${fuente('Texto', TXT)}body{margin:0}text{font-weight:900}</style><svg id="s" width="1080" height="1920"></svg>`);
  await pg.evaluate(() => document.fonts.load('900 40px Titulo').then(() => document.fonts.load('900 40px Texto')));
  for (const i of lista.filter((_, j) => j % 4 === w)) {
    await pg.evaluate((h) => { document.getElementById('s').innerHTML = h; }, cuadro(i / FPS));
    await pg.screenshot({path: path.join(TMP, `${String(i).padStart(3, '0')}.png`)});
  }
}));
await nav.close();
if (!soloFoto) {
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-i', path.join(TMP, '%03d.png'), '-ss', '30', '-t', String(total / FPS), '-i', path.join(RAIZ, 'public/audio/time-warp-musica.mp3'), '-c:v', 'libx264', '-crf', '17', '-pix_fmt', 'yuv420p', '-af', 'volume=9dB,alimiter=limit=0.8:level=false', '-c:a', 'aac', '-shortest', path.join(SAL, `estilos-${HOJA}.mp4`)]);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(TMP, '004.png'), path.join(SAL, `estilos-${HOJA}.png`)]);
  rmSync(TMP, {recursive: true});
}
