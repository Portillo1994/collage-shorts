// Hojas de estilos para personajes de Frecuencia Lab: diseños propios bailando a 128 BPM.
// node scripts/estilos-personaje.mjs [carpeta] [--hoja 1|2] [--foto]  → estilos-N.png y estilos-N.mp4 (16 tiempos exactos: se repite sin salto)
// Hoja 1: simples (bloque, fideo, recorte, bocina). Hoja 2: con más detalle (plumón, larguirucho, peludo, veterano).
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {mkdirSync, readFileSync, rmSync} from 'node:fs';
import path from 'node:path';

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

/* ================================================================ hoja 2: misma idea, un poco más de detalle */
/** varias rayas gruesas unidas en una sola pieza con contorno: [x1, y1, x2, y2, grosor] */
const une = (rayas, col, ln) => [[ln * 2, INK], [0, col]].map(([e, c]) => rayas.map(([a, b1, c1, d1, w]) => `<path d="M${n(a)} ${n(b1)}L${n(c1 + 0.01)} ${n(d1)}" stroke="${c}" stroke-width="${n(w + e)}" stroke-linecap="round"/>`).join('')).join('');
const raya = (d, w = 5, col = INK, extra = '') => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
/** pieza con contorno, sombra plana de un lado y detalles recortados adentro */
const pieza = (id, d, col, ln, dentro = '', sombra = '') => `<clipPath id="${id}"><path d="${d}"/></clipPath>${f(d, col)}<g clip-path="url(#${id})">${dentro}${sombra ? f(sombra, INK, 0, 'opacity=".17"') : ''}</g>${f(d, 'none', ln)}`;
/** mano de cuatro dedos; arriba = -y */
const MANOS = {
  palma: [[0, 0, 0, -4, 36], [-14, -10, -20, -34, 12], [-3, -12, -4, -42, 12], [8, -10, 13, -37, 12], [12, 2, 29, -10, 12]],
  puño: [[-5, -4, 6, -4, 38], [-3, 8, 5, 8, 32]],
  dedo: [[-4, -2, 6, -2, 36], [-8, -8, -10, -46, 13]],
  paz: [[-3, 0, 5, 0, 36], [-9, -8, -19, -45, 12], [4, -8, 11, -46, 12]],
};
const mano2 = (x, y, rot, k, tipo, col, ln) => g(`translate(${n(x)} ${n(y)}) rotate(${n(rot)}) scale(${k} 1)`, une(MANOS[tipo], col, ln) + (tipo === 'palma' ? '' : raya('M-10 0q6 6 0 11M1 1q6 6 0 11', 3.5)));
/** punto y ángulo al final de una curva de tres puntos */
const final = ([, m, c]) => (Math.atan2(c[1] - m[1], c[0] - m[0]) * 180) / Math.PI + 90;
const enCurva = ([a, m, c], u) => [0, 1].map((i) => (1 - u) ** 2 * a[i] + 2 * u * (1 - u) * m[i] + u * u * c[i]);

/* ------------------------------------------------ 5. Plumón: una bola de chamarra con piernitas */
function plumon(b) {
  const d = caida(b);
  const s = lado(b);
  const L = 8;
  const y = 24 * d;
  const ros = '#ff4f9a';
  const pie = (k) => {
    const a = Math.max(0, k * s) * 34 * (1 - d);
    const px = k * 54;
    return fideo([[k * 44, -160 + y], [k * (58 + 14 * d), -100 + y * 0.6], [px, -62 - a]], 30, '#3a2a86', L)
      + g(`translate(${px} ${n(-a)}) scale(${k} 1)`, pieza(`pl${k}`, 'M-29 0V-62Q-29 -72 -18 -72H14Q24 -72 24 -60L26 -40Q58 -40 58 -14V0Z', C.lima, L, `<rect x="-40" y="-14" width="110" height="20" fill="#fff"/>${raya('M-40 -14H70', 6)}${raya('M4 -56H22M4 -44H24', 5)}`));
  };
  const brazo = (k) => {
    const u = 0.5 + 0.5 * k * s;
    const c = [[k * 112, -318 + y], [k * (196 - 8 * u), -262 - 34 * u + y], [k * (164 + 16 * u), -216 - 186 * u + y]];
    const an = final(c);
    const bolas = [0.05, 0.38, 0.7].map((q) => enCurva(c, q));
    const [hx, hy] = enCurva(c, 1);
    const barra = k > 0 ? g(`translate(${n(hx)} ${n(hy)}) rotate(${n(6 + s * 12)})`, `<rect x="-9" y="-104" width="18" height="150" rx="9" fill="${C.lima}" stroke="${INK}" stroke-width="${L * 0.8}"/>${raya('M-1 -90V-30', 4, '#fff')}`) : '';
    return barra + mano2(hx, hy, an, k, k > 0 ? 'puño' : 'palma', '#e2a273', L * 0.8)
      + une(bolas.map(([x1, y1], i) => [x1, y1, x1, y1, 78 - i * 7]), ros, L)
      + [0.24, 0.56].map((q) => { const [x1, y1] = enCurva(c, q); const [x2, y2] = enCurva(c, q + 0.02); const m = Math.hypot(x2 - x1, y2 - y1); const [ux, uy] = [-(y2 - y1) / m, (x2 - x1) / m]; return raya(`M${n(x1 - ux * 25)} ${n(y1 - uy * 25)}Q${n(x1 + (x2 - x1) / m * 9)} ${n(y1 + (y2 - y1) / m * 9)} ${n(x1 + ux * 25)} ${n(y1 + uy * 25)}`, 5); }).join('');
  };
  const cuerpo = 'M-108 -372Q-164 -330 -164 -254Q-160 -150 0 -146Q160 -150 164 -254Q164 -330 108 -372Q0 -404 -108 -372Z';
  const cab = g(`translate(${n(s * 7)} ${n(-384 + y * 1.1)}) rotate(${n(s * 6)})`,
    [-1, 1].map((k) => ci(k * 86, -176 + 5 * d, 45, '#3426a0', L) + raya(`M${k * 86 - 22} ${n(-186 + 5 * d)}Q${k * 86} ${n(-208 + 5 * d)} ${k * 86 + 24} ${n(-184 + 5 * d)}M${k * 86 - 14} ${n(-166 + 5 * d)}Q${k * 86 + 4} ${n(-182 + 5 * d)} ${k * 86 + 18} ${n(-162 + 5 * d)}`, 4.5, '#6a5cf0') + `<ellipse cx="${k * 66}" cy="-142" rx="21" ry="11" transform="rotate(${k * 42} ${k * 66} -142)" fill="${C.nar}" stroke="${INK}" stroke-width="${L * 0.7}"/>`).join('')
    + pieza('plc', 'M-106 -78Q-108 -158 0 -160Q108 -158 106 -78Q102 14 0 16Q-102 14 -106 -78Z', '#e2a273', L, f('M-120 -170H120V-92Q84 -92 62 -126Q40 -98 -6 -100Q-60 -100 -74 -124Q-88 -92 -120 -88Z', '#3426a0') + raya('M-120 -88Q-88 -92 -74 -124Q-60 -100 -6 -100Q40 -98 62 -126Q84 -92 120 -92', 6), 'M30 -170H130V30H-30Q62 0 62 -80Q60 -130 30 -170Z')
    + [-1, 1].map((k) => `<circle cx="${k * 112}" cy="${n(-34 + 5 * d)}" r="17" fill="none" stroke="${INK}" stroke-width="13"/><circle cx="${k * 112}" cy="${n(-34 + 5 * d)}" r="17" fill="none" stroke="${C.lima}" stroke-width="5"/>`).join('')
    + g('translate(0 -58)', ojos(parpadeo(b), [-1, 1].map((k) => el(k * 40, 0, 24, 29, '#fff', L * 0.7) + ci(k * 38 + s * 7, 3, 15, '#7a3cf0') + ci(k * 38 + s * 7, 3, 8, INK) + ci(k * 38 + s * 7 + 5, -4, 4.5, '#fff') + raya(`M${k * 58} -20L${k * 70} -29M${k * 63} -9L${k * 77} -13`, 5)).join(''), 40, 21, 7))
    + el(-68, -20, 13, 7, '#ff7d7d') + el(68, -20, 13, 7, '#ff7d7d') + raya('M-5 -28Q0 -23 5 -28', 5)
    + pieza('plb', `M-26 -14Q0 -8 26 -14Q24 ${n(8 + 7 * d)} 0 ${n(8 + 7 * d)}Q-24 ${n(8 + 7 * d)} -26 -14Z`, '#5a1238', 5.5, `<path d="M-14 -16h12v11h-12zM2 -16h12v11h-12z" fill="#fff"/>` + el(0, 12 + 6 * d, 15, 8, '#ff7d9c')));
  return pie(-1) + pie(1)
    + g(`translate(${n(s * 4)} ${n(y)}) translate(0 -146) scale(${n(1000 + 35 * d) / 1000} ${n(1000 - 40 * d) / 1000}) translate(0 146)`,
      pieza('plj', cuerpo, ros, L, raya('M-170 -318Q0 -268 170 -318M-172 -256Q0 -204 172 -256M-160 -200Q0 -152 160 -200', 5.5) + raya('M0 -400V-140', 13) + raya('M0 -400V-140', 5, C.crema, 'stroke-dasharray="1 10"')
        + g('translate(52 -306) rotate(8)', ci(0, 0, 23, C.lima, 5) + ci(-8, -5, 3.4, INK) + ci(8, -5, 3.4, INK) + raya('M-10 5Q0 14 10 5', 4)) + g('translate(-48 -306) rotate(-10)', f('M4 -24L-14 4H0L-6 26L16 -6H2Z', C.crema, 4.5)), 'M60 -410H190V-130H-60Q96 -160 104 -260Q104 -350 60 -410Z')
      + pieza('plr', 'M-147 -216Q0 -166 147 -216L136 -192Q0 -146 -136 -192Z', '#3426a0', L * 0.7) + pieza('plq', 'M-46 -202Q0 -194 46 -202L42 -152Q0 -142 -42 -152Z', C.nar, L * 0.8, raya('M-50 -184Q0 -174 50 -184', 5) + raya('M20 -180v14', 5, C.lima)))
    + cab + g(`translate(${n(s * 5)} ${n(-366 + y)})`, pieza('plk', 'M-100 -14Q0 40 100 -14L108 14Q0 66 -108 14Z', ros, L, raya('M-52 -20L-56 40M52 -20L56 40', 5) + raya('M0 -10V50', 10)))
    + brazo(-1) + brazo(1);
}

/* ------------------------------------------------ 6. Larguirucho: puro cuello, nariz y pantalón acampanado */
function largo(b) {
  const d = caida(b);
  const s = lado(b);
  const L = 7;
  const y = 26 * d;
  const x = s * 15;
  const piel = '#f2bb8a';
  const pierna = (k) => {
    const a = Math.max(0, -k * s) * 26 * (1 - d);
    const r2 = k * (24 + 20 * d);
    const px = k * 46;
    const hip = [x * 0.7 + k * 4, -262 + y];
    return g(`translate(${px} ${n(-a)}) scale(${k} 1)`, pieza(`lz${k}`, 'M-26 0V-18Q-10 -34 14 -28Q50 -26 56 -8V0Z', '#fff', L, `<rect x="-40" y="-8" width="110" height="10" fill="${C.nar}"/>`))
      + pieza(`lp${k}`, `M${n(hip[0])} ${n(hip[1])}L${n(hip[0] + k * 42)} ${n(hip[1])}Q${n(r2 + k * 34)} ${n(-140 + y * 0.6)} ${px + k * 48} ${n(-28 - a)}Q${px + k * 4} ${n(-18 - a)} ${px - k * 38} ${n(-28 - a)}Q${n(r2 - k * 14)} ${n(-140 + y * 0.6)} ${n(hip[0])} ${n(hip[1])}Z`, '#3f6bff', L,
        raya(`M${px - 60} ${n(-46 - a)}Q${px} ${n(-36 - a)} ${px + 60} ${n(-46 - a)}`, 4, '#bcd0ff', 'stroke-dasharray="7 7"') + raya(`M${n(hip[0] + k * 32)} ${n(hip[1])}Q${n(r2 + k * 23)} ${n(-140 + y * 0.6)} ${px + k * 36} ${n(-20 - a)}`, 3.5, '#bcd0ff', 'stroke-dasharray="7 7"') + f(`M${n(r2 - 8)} ${n(-152 + y * 0.6)}h24l-3 22h-19Z`, '#6f90ff', 4), k > 0 ? `M${n(hip[0] + 24)} -290H200V0H${px + 22}Q${n(r2 + 14)} -140 ${n(hip[0] + 24)} -290Z` : '');
  };
  const brazo = (k) => {
    const arriba = k > 0;
    const o = Math.sin(Math.PI * b * 2);
    const c = arriba ? [[x + 48, -420 + y], [x + 196, -366 + y], [x + 166, -504 + y + 14 * o]] : [[x - 48, -420 + y], [x - 168, -400 + y + 10 * o], [x - 150 + s * 8, -286 + y + 12 * o]];
    const an = final(c);
    const m = enCurva(c, 0.36);
    const mu = enCurva(c, 0.86);
    const disco = g(`translate(${n(c[2][0] - 8)} ${n(c[2][1] - 52)}) scale(.88 .44)`, ci(0, 0, 76, INK) + [62, 50].map((q) => `<circle r="${q}" fill="none" stroke="#5b4fb0" stroke-width="4"/>`).join('') + g(`rotate(${n(b * 45)})`, ci(0, 0, 34, C.rosa) + f('M0 0L24 -22A34 34 0 0 1 34 0Z', C.lima) + f('M0 0L-24 22A34 34 0 0 1 -34 0Z', C.lima) + ci(0, 0, 6, INK)) + raya('M-60 -28A66 66 0 0 1 -28 -60', 5, '#fff', 'opacity=".7"'));
    return fideo(c, 19, piel, L) + raya(`M${n(mu[0] - 11)} ${n(mu[1] - (arriba ? 0 : 2))}L${n(mu[0] + 11)} ${n(mu[1] + (arriba ? 0 : 2))}`, 13, C.lima) + mano2(c[2][0], c[2][1], arriba ? 0 : an, k, arriba ? 'dedo' : 'paz', piel, L * 0.85) + (arriba ? disco : '')
      + une([[x + k * 46, -418 + y, m[0], m[1], 36]], '#ff5a3c', L);
  };
  const flor = (a, c, q, col) => g(`translate(${a} ${c}) rotate(${q})`, [0, 72, 144, 216, 288].map((w) => `<ellipse cy="-9" rx="6" ry="9" transform="rotate(${w})" fill="${col}"/>`).join('') + ci(0, 0, 4.5, INK));
  const torso = pieza('lt', 'M-54 -440Q0 -456 54 -440L46 -246H-46Z', '#ff5a3c', L, f('M-20 -460H20L4 -330Z', piel) + flor(-34, -400, 0, '#ffd23e') + flor(35, -372, 30, '#ffd23e') + flor(-26, -330, 50, C.crema) + flor(30, -300, 10, C.crema) + flor(-32, -270, 20, '#ffd23e') + raya('M-22 -452L4 -330V-240M22 -452L4 -330', 5) + ci(4, -308, 4, C.crema, 2.5) + ci(4, -278, 4, C.crema, 2.5), 'M24 -470H80V-230H10Z')
    + raya('M-20 -434Q-4 -374 14 -434', 9) + raya('M-20 -434Q-4 -374 14 -434', 4, '#ffd23e');
  const cab = g(`translate(${n(s * 9)} ${n(-452 + 4 * d)}) rotate(${n(s * 9)})`,
    une([[0, 8, 0, -24, 26]], piel, L)
    // audífonos al cuello
    + raya('M-36 2Q0 34 36 2', 21) + raya('M-36 2Q0 34 36 2', 8, C.lima) + [-1, 1].map((k) => `<rect x="${k * 40 - 13}" y="-22" width="26" height="38" rx="11" fill="${C.lima}" stroke="${INK}" stroke-width="${L * 0.8}"/>`).join('')
    + el(-49, -86, 11, 15, piel, L)
    + pieza('lc', 'M-46 -128Q-46 -176 2 -176Q50 -176 50 -128L46 -62Q40 -18 6 -16Q-34 -18 -42 -62Z', piel, L, raya('M-20 -30h3M-8 -25h3M6 -24h3M20 -28h3M32 -38h3M-30 -42h3', 4, '#b77a50'), 'M28 -190H70V-10H8Q36 -40 28 -190Z')
    // gorra hacia atrás
    + pieza('lg', 'M-50 -122Q-58 -190 2 -192Q62 -190 53 -122Q2 -140 -50 -122Z', '#6a35e8', L, raya('M2 -194Q-22 -160 -20 -120M2 -194Q26 -160 26 -120', 4.5) + f('M-14 -128Q2 -152 20 -128V-116H-14Z', '#3a1c8c', 4)) + pieza('lv', 'M-48 -128Q-92 -132 -96 -112Q-74 -106 -46 -112Z', '#6a35e8', L) + ci(2, -192, 6, '#6a35e8', 5)
    + g('translate(6 -96)', [-1, 1].map((k) => pieza(`lo${k}`, `M${k * 20 - 17} 0A17 19 0 1 1 ${k * 20 + 17} 0A17 19 0 1 1 ${k * 20 - 17} 0Z`, '#fff', L * 0.75, ci(k * 20 + s * 6, 5, 7.5, INK) + `<rect x="${k * 20 - 20}" y="-24" width="40" height="${parpadeo(b + 1) ? 50 : n(20 - 6 * (1 - d))}" fill="#d99a68"/>` + raya(`M${k * 20 - 20} ${parpadeo(b + 1) ? 8 : n(-4 - 6 * (1 - d))}h40`, 5))).join(''))
    + pieza('ln', 'M0 -92Q46 -84 60 -56Q60 -40 38 -44Q14 -46 0 -56Z', '#eba06c', L * 0.85, raya('M36 -70Q44 -66 46 -60', 4, '#fff', 'opacity=".7"'))
    + pieza('lb', 'M-16 -46Q4 -60 24 -44Q38 -50 46 -36Q26 -30 16 -36Q-2 -24 -22 -34Q-14 -38 -16 -46Z', '#5a2c1a', L * 0.6)
    + raya(`M-4 ${n(-27 + 2 * d)}Q10 ${n(-18 + 3 * d)} 24 ${n(-28 + 2 * d)}`, 5.5));
  return pierna(-1) + pierna(1) + g(`translate(${n(x)} ${n(y)})`, raya('M-36 -252H36', 21) + raya('M-36 -252H36', 9, '#7a4422') + `<rect x="-11" y="-262" width="22" height="20" rx="4" fill="#ffd23e" stroke="${INK}" stroke-width="5"/>`)
    + brazo(-1) + g(`translate(${n(x)} ${n(y)})`, torso) + brazo(1) + g(`translate(${n(x)} ${n(y)})`, cab);
}

/* ------------------------------------------------ 7. Peludo: una pera de pelo con cuernos */
function peludo(b) {
  const d = caida(b);
  const s = lado(b);
  const L = 8;
  const y = 22 * d;
  const col = '#35d3b4';
  const osc = '#1fa58e';
  // contorno de pelo: picos que se peinan con el movimiento
  const N = 40;
  let pelo = '';
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * TAU - Math.PI / 2;
    const ancho = 118 + 48 * (0.5 + 0.5 * Math.sin(a));
    const punto = (q, e) => { const w = (q / N) * TAU - Math.PI / 2; return [Math.cos(w) * (ancho + e) + (e > 0 ? -s * 7 : 0), -282 + Math.sin(w) * (206 + e)]; };
    const [vx, vy] = punto(i, 0);
    if (!i) pelo = `M${n(vx)} ${n(vy)}`;
    else {
      const [px, py] = punto(i - 0.35, 19 + 6 * Math.sin(i * 2.4) + 4 * d);
      pelo += `L${n(px)} ${n(py + 5)}L${n(vx)} ${n(vy)}`;
    }
  }
  const pie = (k) => {
    const a = Math.max(0, k * s) * 32 * (1 - d);
    return g(`translate(${k * 70} ${n(-a)}) scale(${k} 1)`, une([[0, -84 + a * 0.4, 0, -34, 44]], col, L) + pieza(`up${k}`, 'M-42 0Q-46 -46 0 -46Q66 -46 68 0Z', osc, L) + [[14, 0], [36, 0], [58, 0]].map(([c]) => f(`M${c - 9} 2Q${c} -24 ${c + 9} 2Z`, C.crema, 5)).join(''));
  };
  const brazo = (k) => {
    const u = 0.5 + 0.5 * k * s;
    const c = [[k * 118 + s * 12, -306 + y], [k * (206 - 6 * u), -286 + 10 * u + y], [k * (184 + 14 * u), -214 - 214 * u + y]];
    const an = final(c);
    const [hx, hy] = c[2];
    const pul = [0.62, 0.72, 0.82].map((q, i) => { const [p1, p2] = [enCurva(c, q - 0.01), enCurva(c, q + 0.01)]; const m = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]); const [ux, uy] = [-(p2[1] - p1[1]) / m, (p2[0] - p1[0]) / m]; const D = `M${n(p1[0] - ux * 23)} ${n(p1[1] - uy * 23)}L${n(p1[0] + ux * 23)} ${n(p1[1] + uy * 23)}`; return raya(D, 15) + raya(D, 7.5, [C.lima, C.rosa, '#ffd23e'][i]); }).join('');
    return fideo(c, 40, col, L) + mano2(hx, hy, an, k, k > 0 ? 'paz' : 'palma', col, L * 0.9) + pul;
  };
  const cuerno = (k) => g(`translate(${k * 62} -470) scale(${k} 1) rotate(${n(k * s * 3)})`, pieza(`uc${k}`, 'M-24 14Q-14 -44 44 -74Q46 -14 22 18Z', C.crema, L, raya('M-20 -14Q8 -10 34 -2M-6 -38Q16 -34 40 -24M16 -58Q30 -54 46 -46', 9, C.nar)));
  const [cx1, cx2] = [-38, 44];
  const pest = parpadeo(b + 2);
  const ojo = (id, cx, cy, q) => pieza(id, `M${cx - q} ${cy}A${q} ${q} 0 1 1 ${cx + q} ${cy}A${q} ${q} 0 1 1 ${cx - q} ${cy}Z`, '#fff', L * 0.8, ci(cx + s * q * 0.28, cy + 4, q * 0.48, C.nar) + ci(cx + s * q * 0.28, cy + 4, q * 0.25, INK) + ci(cx + s * q * 0.28 + q * 0.18, cy - q * 0.16, q * 0.12, '#fff') + f(`M${cx - q - 4} ${cy - q - 4}H${cx + q + 4}V${n(pest ? cy + q + 4 : cy - q * 0.52)}H${cx - q - 4}Z`, osc) + raya(`M${cx - q - 4} ${n(pest ? cy + q * 0.4 : cy - q * 0.52)}h${2 * q + 8}`, 6));
  return pie(-1) + pie(1) + brazo(-1) + brazo(1)
    + g(`translate(${n(s * 9)} ${n(y)}) translate(0 -70) skewX(${n(-s * 4)}) scale(${n(1000 + 45 * d) / 1000} ${n(1000 - 55 * d) / 1000}) translate(0 70)`,
      cuerno(-1) + cuerno(1)
      + pieza('ub', pelo, col, L, el(0, -182, 104, 92, '#c9f7dc') + raya('M-128 -330l10 20l12 -18M112 -300l10 20l12 -18M-140 -236l10 20l12 -18M120 -214l10 20l12 -18M-14 -474l10 18l12 -18', 5.5, osc) + [[-96, -400, 13], [104, -382, 16], [122, -350, 9], [-118, -372, 8]].map(([a, c, q]) => ci(a, c, q, osc)).join(''), 'M70 -520H240V-40H-40Q130 -110 126 -270Q120 -430 70 -520Z')
      // riñonera
      + pieza('uf', 'M-139 -178Q0 -118 139 -178L131 -152Q0 -92 -131 -152Z', '#6a35e8', L * 0.8) + pieza('ug', 'M-56 -146Q0 -132 56 -146L50 -84Q0 -72 -50 -84Z', C.rosa, L, raya('M-60 -122Q0 -108 60 -122', 5) + f('M4 -112L-10 -94H0L-5 -80L12 -98H2Z', C.lima, 3)) + raya('M30 -115v16', 5, '#ffd23e')
      + ojo('uo1', cx1, -402, 46) + ojo('uo2', cx2, -394, 35)
      + pieza('um', `M-86 -318Q0 -286 86 -318Q86 ${n(-240 + 14 * d)} 0 ${n(-238 + 14 * d)}Q-86 ${n(-240 + 14 * d)} -86 -318Z`, '#4a1040', L, el(6, -244 + 12 * d, 48, 22, '#ff6f9f') + raya(`M6 ${n(-262 + 12 * d)}v20`, 4, '#d94a80') + f('M-74 -330h26v24q-13 10 -26 0ZM46 -330h26v26q-13 8 -26 -2Z', C.crema, 5))
      + f(`M-52 ${n(-250 + 12 * d)}L-42 ${n(-278 + 12 * d)}L-28 ${n(-242 + 13 * d)}Z`, C.crema, 5));
}

/* ------------------------------------------------ 8. Veterano: un barril con barba, gorro y todas sus pulseras */
function veterano(b) {
  const d = caida(b);
  const s = lado(b);
  const L = 8;
  const y = 22 * d;
  const x = s * 9;
  const piel = '#c98a5b';
  const pie = (k) => {
    const a = Math.max(0, k * s) * 32 * (1 - d);
    const px = k * 58;
    return g(`translate(${px} ${n(-a)}) scale(${k} 1)`, pieza(`vz${k}`, 'M-34 0V-32Q-30 -46 -8 -42Q14 -44 24 -32Q60 -28 62 -8V0Z', C.crema, L, `<rect x="-44" y="-11" width="120" height="14" fill="${C.rosa}"/>` + raya('M-44 -11H80', 5) + raya('M2 -38L12 -24M14 -36L24 -22', 5) + f('M-36 -34h18v18h-18Z', C.turq)))
      + pieza(`vp${k}`, `M${n(x * 0.6 + k * 4)} ${n(-190 + y)}H${n(x * 0.6 + k * 86)}Q${k * (92 + 12 * d)} ${n(-100 + y * 0.5)} ${px + k * 32} ${n(-36 - a)}H${px - k * 28}Q${k * (22 + 12 * d)} ${n(-100 + y * 0.5)} ${n(x * 0.6 + k * 4)} ${n(-190 + y)}Z`, C.nar, L, raya(`M${n(x * 0.6 + k * 72)} ${n(-196 + y)}Q${k * (76 + 12 * d)} ${n(-100 + y * 0.5)} ${px + k * 20} ${n(-34 - a)}`, 9, C.crema), k > 0 ? `M60 -210H140V-20H${px + 12}Q80 -100 60 -210Z` : '');
  };
  const brazo = (k) => {
    const u = 0.5 + 0.5 * k * s;
    const c = [[x + k * 98, -350 + y], [x + k * (184 - 4 * u), -300 + 6 * u + y], [x + k * (158 + 16 * u), -212 - 190 * u + y]];
    const an = final(c);
    const [hx, hy] = c[2];
    const banda = (q, col) => { const [p1, p2] = [enCurva(c, q - 0.01), enCurva(c, q + 0.01)]; const m = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]); const [ux, uy] = [-(p2[1] - p1[1]) / m, (p2[0] - p1[0]) / m]; const D = `M${n(p1[0] - ux * 14)} ${n(p1[1] - uy * 14)}L${n(p1[0] + ux * 14)} ${n(p1[1] + uy * 14)}`; return raya(D, 14) + raya(D, 7, col); };
    const mg = [0, 0.22, 0.44, 0.62].map((q) => enCurva(c, q));
    const linea = `M${mg.map(([a, e]) => `${n(a)} ${n(e)}`).join('L')}`;
    const papel = k > 0 ? g(`translate(${n(hx + 4)} ${n(hy - 58)}) rotate(${n(10 + s * 6)})`, pieza('vv', 'M-44 -62H44V62H-44Z', '#ff8a2b', L * 0.8, f('M-44 10L44 -20V62H-44Z', C.rosa) + raya('M-26 42V-6L0 -26L26 -6V42M-13 42V4L0 -7L13 4V42', 6) + raya('M-28 -46H28', 8))) : '';
    return papel + fideo([enCurva(c, 0.5), enCurva(c, 0.75), c[2]], 25, piel, L) + banda(0.74, C.lima) + banda(0.83, C.rosa) + (k < 0 ? banda(0.92, '#ffd23e') : '') + mano2(hx, hy, an, k, k > 0 ? 'puño' : 'dedo', piel, L * 0.9)
      + raya(linea, 48 + L * 2) + raya(linea, 48, C.turq) + raya(linea, 9, C.crema);
  };
  const torso = pieza('vt', 'M-92 -384Q0 -412 92 -384Q134 -300 104 -172Q0 -150 -104 -172Q-134 -300 -92 -384Z', C.turq, L,
    f('M-34 -410H34L26 -150H-26Z', C.crema) + raya('M-34 -404L-26 -150M34 -404L26 -150', 6) + raya('M-140 -196Q0 -172 140 -196', 5) + raya('M-128 -184v30M-108 -180v30M-88 -178v30M-68 -176v30M-48 -174v30M48 -174v30M68 -176v30M88 -178v30M108 -180v30', 4) + raya('M-92 -262h38M92 -262h-38', 6) + g('translate(66 -290)', f('M-20 14V-6L0 -22L20 -6V14M-9 14V0L0 -8L9 0V14', 'none', 5)), 'M66 -420H160V-140H-40Q86 -170 90 -270Q88 -360 66 -420Z');
  const gafete = g(`translate(${n(-s * 7)} 0) rotate(${n(-s * 5)} 0 -380)`, raya('M-26 -392L0 -286L26 -392', 10) + raya('M-26 -392L0 -286L26 -392', 4.5, C.rosa) + pieza('vg', 'M-27 -290H27V-218H-27Z', '#ffd23e', L * 0.75, `<rect x="-30" y="-292" width="60" height="22" fill="${C.azul}"/>` + ci(0, -250, 9, INK) + raya('M-14 -230H14', 5)));
  const cab = g(`translate(${n(s * 5)} ${n(-392 + 4 * d)}) rotate(${n(s * 6)})`,
    [-1, 1].map((k) => el(k * 88, -62, 14, 19, piel, L) + ci(k * 90, -58, 0, INK)).join('')
    + [-1, 1].map((k) => une([[k * 76, -98, k * 84, -98, 34], [k * 82, -80, k * 86, -80, 26]], C.gris, L)).join('')
    + pieza('vc', 'M-84 -118H84V-40Q80 10 0 12Q-80 10 -84 -40Z', piel, L, '', 'M40 -130H100V20H-20Q50 -10 40 -130Z')
    // barba de nubes
    + une([[-68, -30, -72, -12, 40], [-46, 10, -46, 14, 48], [-14, 28, 14, 28, 54], [46, 10, 46, 14, 48], [68, -30, 72, -12, 40], [-32, -20, -8, -26, 27], [32, -20, 8, -26, 27]], C.gris, L) + f('M-52 -8H52V26H-52Z', C.gris) + raya('M-52 20q8 10 18 4M34 26q10 4 16 -6M-6 42q8 6 14 0', 5, '#7d76bd')
    + pieza('vb', `M-32 -8Q0 2 32 -8Q30 ${n(18 + 8 * d)} 0 ${n(19 + 8 * d)}Q-30 ${n(18 + 8 * d)} -32 -8Z`, '#5a1238', 6, `<rect x="-34" y="-12" width="68" height="13" fill="#fff"/>` + el(0, 22 + 7 * d, 18, 9, '#ff7d9c'))
    // lentes redondos
    + g('translate(0 -70)', [-1, 1].map((k) => ci(k * 37, 0, 32, INK) + ci(k * 37, 0, 24, '#dff6ff')).join('') + raya('M-8 -4Q0 -10 8 -4', 8) + ojos(parpadeo(b + 3), [-1, 1].map((k) => ci(k * 36 + s * 8, 3, 10, INK) + ci(k * 36 + s * 8 + 3.5, -1, 3.4, '#fff')).join(''), 37, 12, 6) + [-1, 1].map((k) => raya(`M${k * 37 - 15} -11l8 -7`, 5, '#fff')).join(''))
    + pieza('vn', 'M-19 -46Q-20 -64 0 -64Q20 -64 19 -46Q14 -34 0 -34Q-14 -34 -19 -46Z', '#b8754a', L * 0.8)
    // gorro de pescador con cuadros
    + pieza('vh', 'M-72 -124L-58 -190Q0 -212 58 -190L72 -124Z', C.rosa, L, Array.from({length: 9}, (_, i) => [0, 1].map((j) => ((i + j) % 2 ? '' : `<rect x="${-81 + i * 18}" y="${-150 + j * 13}" width="18" height="13" fill="${C.crema}"/>`)).join('')).join('') + raya('M-80 -150H80', 5) + raya('M-40 -196Q-52 -170 -54 -152M40 -196Q52 -170 54 -152', 4), 'M30 -210H90V-110H40Z')
    + pieza('vw', 'M-74 -128Q0 -146 74 -128L108 -98Q0 -128 -108 -98Z', C.rosa, L, raya('M-90 -110Q0 -138 90 -110', 4, C.crema, 'stroke-dasharray="7 7"')));
  return pie(-1) + pie(1) + brazo(-1) + g(`translate(${n(x)} ${n(y)})`, torso + gafete) + g(`translate(${n(x)} ${n(y)})`, cab) + brazo(1);
}

/** fondo con marcos de bodega que laten: deja claro el lugar sin quitarle vista al personaje */
const bodega = (b, claro) => [0, 1, 2].map((i) => { const h = Math.exp(-((((b - i * 0.16) % 1) + 1) % 1) * 4); const k = 1 - i * 0.2; return g(`translate(270 470) scale(${k})`, `<path d="M-250 330V-190L0 -330L250 -190V330" fill="none" stroke="${claro}" stroke-width="${n(9 + 7 * h)}" stroke-linejoin="round" opacity="${n((0.16 + 0.22 * h) * 100) / 100}"/>`); }).join('');

const HOJAS = {1: [
  {n: '1', t: 'BLOQUE', d: 'Cabezón, línea gruesa', bg: '#5b2bd9', f: bloque, k: 1.06},
  {n: '2', t: 'FIDEO', d: 'Alto y de liga, línea fina', bg: '#ff8a3d', f: fideos, k: 1.03},
  {n: '3', t: 'RECORTE', d: 'Triángulos y lentes, sin contorno', bg: '#ffc52e', f: recorte, k: 1.0},
  {n: '4', t: 'BOCINA', d: 'El personaje es el sonido', bg: '#0fae9c', f: bocina, k: 1.05},
], 2: [
  {n: '5', t: 'PLUMÓN', d: 'Bola de chamarra', bg: '#ffc52e', piso: '#f0a91c', marco: '#fff', f: plumon, k: 1.06},
  {n: '6', t: 'LARGUIRUCHO', d: 'Nariz, cuello y campana', bg: '#12b3a0', piso: '#0c9384', marco: '#fff', f: largo, k: 0.98},
  {n: '7', t: 'PELUDO', d: 'La criatura de la fiesta', bg: '#ff7a3d', piso: '#e65f22', marco: '#fff', f: peludo, k: 1.02},
  {n: '8', t: 'VETERANO', d: 'El raver del 2000', bg: '#5b2bd9', piso: '#451cb3', marco: '#fff', f: veterano, k: 1.0},
]};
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
