/**
 * Elenco plano de Frecuencia Lab: Plumón, Larguirucho, Peludo y Veterano. Una forma grande por personaje, colores planos, línea gruesa y una sola sombra.
 * Unidades propias: el piso es y = 0 y miden entre 560 y 640 de alto. `u` = prefijo de ids, `b` = tiempo musical.
 * Sin imports a propósito: también lo usa scripts/estilos-personaje.mjs directo desde Node.
 */
export const TINTA = '#17122e';
export const C = {piel: '#c98a5b', gris: '#b9b4e6', turq: '#19c9b4', nar: '#ff6a2b', crema: '#fff1d6', rosa: '#ff4fa3', lima: '#dcff2e', azul: '#3d5bff', amar: '#ffd23e'};
export type P2 = [number, number];
export type Raya = [number, number, number, number, number];
const INK = TINTA;
export const n = (x: number) => Math.round(x * 10) / 10;
export const TAU = Math.PI * 2;
export const cl = (x: number, a = 0, z = 1) => Math.max(a, Math.min(z, x));
/** el cuerpo cae en cada golpe y rebota: 0 arriba, 1 abajo */
export const caida = (b: number) => Math.pow(0.5 + 0.5 * Math.cos(TAU * b), 1.6);
/** va de -1 a 1 y se queda un momento en cada lado */
export const lado = (b: number) => Math.tanh(2.6 * Math.sin(Math.PI * b)) / Math.tanh(2.6);
export const parpadeo = (b: number) => Math.abs(((b + 1.4) % 4) - 2) < 0.16;
/** ojos abiertos, o dos arquitos cuando parpadea */
const ojos = (cerrado: boolean, abiertos: string, x: number, a: number, w: number) => (cerrado ? [-1, 1].map((k) => `<path d="M${k * x - a} -2Q${k * x} ${n(a * 0.75)} ${k * x + a} -2" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round"/>`).join('') : abiertos);
/** brazo o pierna de liga: una curva gruesa con su contorno */
export const fideo = (p: P2[], w: number, col: string, ln = 0) => {
  const [a, m, c] = p;
  const d = `M${n(a[0])} ${n(a[1])}Q${n(m[0])} ${n(m[1])} ${n(c[0])} ${n(c[1])}`;
  return (ln ? `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + ln * 2}" stroke-linecap="round"/>` : '') + `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`;
};
export const f = (d: string, col: string, ln = 0, extra = '') => `<path d="${d}" fill="${col}"${ln ? ` stroke="${INK}" stroke-width="${ln}" stroke-linejoin="round"` : ''} ${extra}/>`;
export const ci = (x: number, y: number, r: number, col: string, ln = 0) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${col}"${ln ? ` stroke="${INK}" stroke-width="${ln}"` : ''}/>`;
export const el = (x: number, y: number, a: number, b: number, col: string, ln = 0) => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(a)}" ry="${n(b)}" fill="${col}"${ln ? ` stroke="${INK}" stroke-width="${ln}"` : ''}/>`;
export const g = (tr: string, s: string) => `<g transform="${tr}">${s}</g>`;
/** varias rayas gruesas unidas en una sola pieza con contorno: [x1, y1, x2, y2, grosor] */
export const une = (rayas: Raya[], col: string, ln: number) => ([[ln * 2, INK], [0, col]] as Array<[number, string]>).map(([e, c]) => rayas.map(([a, b1, c1, d1, w]) => `<path d="M${n(a)} ${n(b1)}L${n(c1 + 0.01)} ${n(d1)}" stroke="${c}" stroke-width="${n(w + e)}" stroke-linecap="round"/>`).join('')).join('');
export const raya = (d: string, w = 5, col: string = INK, extra = '') => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
/** pieza con contorno, sombra plana de un lado y detalles recortados adentro */
export const piezas = (u: string) => (id0: string, d: string, col: string, ln: number, dentro = '', sombra = '') => {
  const id = u + id0;
  return `<clipPath id="${id}"><path d="${d}"/></clipPath>${f(d, col)}<g clip-path="url(#${id})">${dentro}${sombra ? f(sombra, INK, 0, 'opacity=".17"') : ''}</g>${f(d, 'none', ln)}`;
};
/** mano de cuatro dedos; arriba = -y */
export type Mano2 = 'palma' | 'puño' | 'dedo' | 'paz';
const MANOS: Record<Mano2, Raya[]> = {
  palma: [[0, 0, 0, -4, 36], [-14, -10, -20, -34, 12], [-3, -12, -4, -42, 12], [8, -10, 13, -37, 12], [12, 2, 29, -10, 12]],
  puño: [[-5, -4, 6, -4, 38], [-3, 8, 5, 8, 32]],
  dedo: [[-4, -2, 6, -2, 36], [-8, -8, -10, -46, 13]],
  paz: [[-3, 0, 5, 0, 36], [-9, -8, -19, -45, 12], [4, -8, 11, -46, 12]],
};
export const mano2 = (x: number, y: number, rot: number, k: number, tipo: Mano2, col: string, ln: number, tam = 1) => g(`translate(${n(x)} ${n(y)}) rotate(${n(rot)}) scale(${n(k * tam * 100) / 100} ${n(tam * 100) / 100})`, une(MANOS[tipo], col, ln) + (tipo === 'palma' ? '' : raya('M-10 0q6 6 0 11M1 1q6 6 0 11', 3.5)));
/** punto y ángulo al final de una curva de tres puntos */
export const final = ([, m, c]: P2[]) => (Math.atan2(c[1] - m[1], c[0] - m[0]) * 180) / Math.PI + 90;
export const enCurva = ([a, m, c]: P2[], u: number) => [0, 1].map((i) => (1 - u) ** 2 * a[i] + 2 * u * (1 - u) * m[i] + u * u * c[i]) as P2;

/** reacción de los amigos: cambia ojos y boca, el baile sigue */
export interface Animo {
  tipo: 'feliz' | 'sorpresa' | 'duda';
  /** -1 a 1: hacia dónde miran */
  mira: P2;
}
const FELIZ: Animo = {tipo: 'feliz', mira: [0, 0]};

/* ------------------------------------------------ 5. Plumón: una bola de chamarra con piernitas */
export function plumon(u: string, b: number, {tipo, mira}: Animo = FELIZ) {
  const [ox, oy] = [mira[0] * 8, mira[1] * 9];
  const pieza = piezas(u);
  const d = caida(b);
  const s = lado(b);
  const L = 8;
  const y = 24 * d;
  const ros = '#ff4f9a';
  const pie = (k: number) => {
    const a = Math.max(0, k * s) * 34 * (1 - d);
    const px = k * 54;
    return fideo([[k * 44, -160 + y], [k * (58 + 14 * d), -100 + y * 0.6], [px, -62 - a]], 30, '#3a2a86', L)
      + g(`translate(${px} ${n(-a)}) scale(${k} 1)`, pieza(`pl${k}`, 'M-29 0V-62Q-29 -72 -18 -72H14Q24 -72 24 -60L26 -40Q58 -40 58 -14V0Z', C.lima, L, `<rect x="-40" y="-14" width="110" height="20" fill="#fff"/>${raya('M-40 -14H70', 6)}${raya('M4 -56H22M4 -44H24', 5)}`));
  };
  const brazo = (k: number) => {
    const v = 0.5 + 0.5 * k * s;
    const c: P2[] = [[k * 112, -318 + y], [k * (196 - 8 * v), -262 - 34 * v + y], [k * (164 + 16 * v), -216 - 186 * v + y]];
    const an = final(c);
    const bolas = [0.05, 0.38, 0.7].map((q) => enCurva(c, q));
    const [hx, hy] = enCurva(c, 1);
    const barra = k > 0 ? g(`translate(${n(hx)} ${n(hy)}) rotate(${n(6 + s * 12)})`, `<rect x="-9" y="-104" width="18" height="150" rx="9" fill="${C.lima}" stroke="${INK}" stroke-width="${L * 0.8}"/>${raya('M-1 -90V-30', 4, '#fff')}`) : '';
    return barra + mano2(hx, hy, an, k, k > 0 ? 'puño' : 'palma', '#e2a273', L * 0.8)
      + une(bolas.map(([x1, y1], i): Raya => [x1, y1, x1, y1, 78 - i * 7]), ros, L)
      + [0.24, 0.56].map((q) => { const [x1, y1] = enCurva(c, q); const [x2, y2] = enCurva(c, q + 0.02); const m = Math.hypot(x2 - x1, y2 - y1); const [ux, uy] = [-(y2 - y1) / m, (x2 - x1) / m]; return raya(`M${n(x1 - ux * 25)} ${n(y1 - uy * 25)}Q${n(x1 + (x2 - x1) / m * 9)} ${n(y1 + (y2 - y1) / m * 9)} ${n(x1 + ux * 25)} ${n(y1 + uy * 25)}`, 5); }).join('');
  };
  const cuerpo = 'M-108 -372Q-164 -330 -164 -254Q-160 -150 0 -146Q160 -150 164 -254Q164 -330 108 -372Q0 -404 -108 -372Z';
  const cab = g(`translate(${n(s * 7)} ${n(-384 + y * 1.1)}) rotate(${n(s * 6)})`,
    [-1, 1].map((k) => ci(k * 86, -176 + 5 * d, 45, '#3426a0', L) + raya(`M${k * 86 - 22} ${n(-186 + 5 * d)}Q${k * 86} ${n(-208 + 5 * d)} ${k * 86 + 24} ${n(-184 + 5 * d)}M${k * 86 - 14} ${n(-166 + 5 * d)}Q${k * 86 + 4} ${n(-182 + 5 * d)} ${k * 86 + 18} ${n(-162 + 5 * d)}`, 4.5, '#6a5cf0') + `<ellipse cx="${k * 66}" cy="-142" rx="21" ry="11" transform="rotate(${k * 42} ${k * 66} -142)" fill="${C.nar}" stroke="${INK}" stroke-width="${L * 0.7}"/>`).join('')
    + pieza('plc', 'M-106 -78Q-108 -158 0 -160Q108 -158 106 -78Q102 14 0 16Q-102 14 -106 -78Z', '#e2a273', L, f('M-120 -170H120V-92Q84 -92 62 -126Q40 -98 -6 -100Q-60 -100 -74 -124Q-88 -92 -120 -88Z', '#3426a0') + raya('M-120 -88Q-88 -92 -74 -124Q-60 -100 -6 -100Q40 -98 62 -126Q84 -92 120 -92', 6), 'M30 -170H130V30H-30Q62 0 62 -80Q60 -130 30 -170Z')
    + [-1, 1].map((k) => `<circle cx="${k * 112}" cy="${n(-34 + 5 * d)}" r="17" fill="none" stroke="${INK}" stroke-width="13"/><circle cx="${k * 112}" cy="${n(-34 + 5 * d)}" r="17" fill="none" stroke="${C.lima}" stroke-width="5"/>`).join('')
    + g('translate(0 -58)', ojos(parpadeo(b), [-1, 1].map((k) => el(k * 40, 0, 24, 29, '#fff', L * 0.7) + g(`translate(${n(ox + (ox ? 0 : s * 7))} ${n(oy)})`, ci(k * 38, 3, 15, '#7a3cf0') + ci(k * 38, 3, 8, INK) + ci(k * 38 + 5, -4, 4.5, '#fff')) + raya(`M${k * 58} -20L${k * 70} -29M${k * 63} -9L${k * 77} -13`, 5)).join(''), 40, 21, 7))
    + el(-68, -20, 13, 7, '#ff7d7d') + el(68, -20, 13, 7, '#ff7d7d') + raya('M-5 -28Q0 -23 5 -28', 5)
    + (tipo === 'duda' ? raya('M-20 -4Q-4 -12 20 -8', 6) : tipo === 'sorpresa' ? pieza('plb', 'M0 -18A14 16 0 0 1 0 14A14 16 0 0 1 0 -18Z', '#5a1238', 5.5, el(0, 12, 10, 7, '#ff7d9c')) : pieza('plb', `M-26 -14Q0 -8 26 -14Q24 ${n(8 + 7 * d)} 0 ${n(8 + 7 * d)}Q-24 ${n(8 + 7 * d)} -26 -14Z`, '#5a1238', 5.5, `<path d="M-14 -16h12v11h-12zM2 -16h12v11h-12z" fill="#fff"/>` + el(0, 12 + 6 * d, 15, 8, '#ff7d9c'))));
  return pie(-1) + pie(1)
    + g(`translate(${n(s * 4)} ${n(y)}) translate(0 -146) scale(${n(1000 + 35 * d) / 1000} ${n(1000 - 40 * d) / 1000}) translate(0 146)`,
      pieza('plj', cuerpo, ros, L, raya('M-170 -318Q0 -268 170 -318M-172 -256Q0 -204 172 -256M-160 -200Q0 -152 160 -200', 5.5) + raya('M0 -400V-140', 13) + raya('M0 -400V-140', 5, C.crema, 'stroke-dasharray="1 10"')
        + g('translate(52 -306) rotate(8)', ci(0, 0, 23, C.lima, 5) + ci(-8, -5, 3.4, INK) + ci(8, -5, 3.4, INK) + raya('M-10 5Q0 14 10 5', 4)) + g('translate(-48 -306) rotate(-10)', f('M4 -24L-14 4H0L-6 26L16 -6H2Z', C.crema, 4.5)), 'M60 -410H190V-130H-60Q96 -160 104 -260Q104 -350 60 -410Z')
      + pieza('plr', 'M-147 -216Q0 -166 147 -216L136 -192Q0 -146 -136 -192Z', '#3426a0', L * 0.7) + pieza('plq', 'M-46 -202Q0 -194 46 -202L42 -152Q0 -142 -42 -152Z', C.nar, L * 0.8, raya('M-50 -184Q0 -174 50 -184', 5) + raya('M20 -180v14', 5, C.lima)))
    + cab + g(`translate(${n(s * 5)} ${n(-366 + y)})`, pieza('plk', 'M-100 -14Q0 40 100 -14L108 14Q0 66 -108 14Z', ros, L, raya('M-52 -20L-56 40M52 -20L56 40', 5) + raya('M0 -10V50', 10)))
    + brazo(-1) + brazo(1);
}

/* ------------------------------------------------ 6. Larguirucho: puro cuello, nariz y pantalón acampanado */
export function largo(u: string, b: number, _a?: Animo) {
  const pieza = piezas(u);
  const d = caida(b);
  const s = lado(b);
  const L = 7;
  const y = 26 * d;
  const x = s * 15;
  const piel = '#f2bb8a';
  const pierna = (k: number) => {
    const a = Math.max(0, -k * s) * 26 * (1 - d);
    const r2 = k * (24 + 20 * d);
    const px = k * 46;
    const hip: P2 = [x * 0.7 + k * 4, -262 + y];
    return g(`translate(${px} ${n(-a)}) scale(${k} 1)`, pieza(`lz${k}`, 'M-26 0V-18Q-10 -34 14 -28Q50 -26 56 -8V0Z', '#fff', L, `<rect x="-40" y="-8" width="110" height="10" fill="${C.nar}"/>`))
      + pieza(`lp${k}`, `M${n(hip[0])} ${n(hip[1])}L${n(hip[0] + k * 42)} ${n(hip[1])}Q${n(r2 + k * 34)} ${n(-140 + y * 0.6)} ${px + k * 48} ${n(-28 - a)}Q${px + k * 4} ${n(-18 - a)} ${px - k * 38} ${n(-28 - a)}Q${n(r2 - k * 14)} ${n(-140 + y * 0.6)} ${n(hip[0])} ${n(hip[1])}Z`, '#3f6bff', L,
        raya(`M${px - 60} ${n(-46 - a)}Q${px} ${n(-36 - a)} ${px + 60} ${n(-46 - a)}`, 4, '#bcd0ff', 'stroke-dasharray="7 7"') + raya(`M${n(hip[0] + k * 32)} ${n(hip[1])}Q${n(r2 + k * 23)} ${n(-140 + y * 0.6)} ${px + k * 36} ${n(-20 - a)}`, 3.5, '#bcd0ff', 'stroke-dasharray="7 7"') + f(`M${n(r2 - 8)} ${n(-152 + y * 0.6)}h24l-3 22h-19Z`, '#6f90ff', 4), k > 0 ? `M${n(hip[0] + 24)} -290H200V0H${px + 22}Q${n(r2 + 14)} -140 ${n(hip[0] + 24)} -290Z` : '');
  };
  const brazo = (k: number) => {
    const arriba = k > 0;
    const o = Math.sin(Math.PI * b * 2);
    const c: P2[] = arriba ? [[x + 48, -420 + y], [x + 196, -366 + y], [x + 166, -504 + y + 14 * o]] : [[x - 48, -420 + y], [x - 168, -400 + y + 10 * o], [x - 150 + s * 8, -286 + y + 12 * o]];
    const an = final(c);
    const m = enCurva(c, 0.36);
    const mu = enCurva(c, 0.86);
    const disco = g(`translate(${n(c[2][0] - 8)} ${n(c[2][1] - 52)}) scale(.88 .44)`, ci(0, 0, 76, INK) + [62, 50].map((q) => `<circle r="${q}" fill="none" stroke="#5b4fb0" stroke-width="4"/>`).join('') + g(`rotate(${n(b * 45)})`, ci(0, 0, 34, C.rosa) + f('M0 0L24 -22A34 34 0 0 1 34 0Z', C.lima) + f('M0 0L-24 22A34 34 0 0 1 -34 0Z', C.lima) + ci(0, 0, 6, INK)) + raya('M-60 -28A66 66 0 0 1 -28 -60', 5, '#fff', 'opacity=".7"'));
    return fideo(c, 19, piel, L) + raya(`M${n(mu[0] - 11)} ${n(mu[1] - (arriba ? 0 : 2))}L${n(mu[0] + 11)} ${n(mu[1] + (arriba ? 0 : 2))}`, 13, C.lima) + mano2(c[2][0], c[2][1], arriba ? 0 : an, k, arriba ? 'dedo' : 'paz', piel, L * 0.85) + (arriba ? disco : '')
      + une([[x + k * 46, -418 + y, m[0], m[1], 36]], '#ff5a3c', L);
  };
  const flor = (a: number, c: number, q: number, col: string) => g(`translate(${a} ${c}) rotate(${q})`, [0, 72, 144, 216, 288].map((w) => `<ellipse cy="-9" rx="6" ry="9" transform="rotate(${w})" fill="${col}"/>`).join('') + ci(0, 0, 4.5, INK));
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
/** `mano` y `manoD` = a dónde van sus patas izquierda y derecha del cuadro (unidades del personaje); sin ellas, baila */
export function peludo(u: string, b: number, {tipo, mira}: Animo = FELIZ, mano?: P2 | null, manoD?: P2 | null) {
  const [ox, oy] = [mira[0] || lado(b) * 0.93, mira[1]];
  const pieza = piezas(u);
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
    const punto = (q: number, e: number) => { const w = (q / N) * TAU - Math.PI / 2; return [Math.cos(w) * (ancho + e) + (e > 0 ? -s * 7 : 0), -282 + Math.sin(w) * (206 + e)]; };
    const [vx, vy] = punto(i, 0);
    if (!i) pelo = `M${n(vx)} ${n(vy)}`;
    else {
      const [px, py] = punto(i - 0.35, 19 + 6 * Math.sin(i * 2.4) + 4 * d);
      pelo += `L${n(px)} ${n(py + 5)}L${n(vx)} ${n(vy)}`;
    }
  }
  const pie = (k: number) => {
    const a = Math.max(0, k * s) * 32 * (1 - d);
    return g(`translate(${k * 70} ${n(-a)}) scale(${k} 1)`, une([[0, -84 + a * 0.4, 0, -34, 44]], col, L) + pieza(`up${k}`, 'M-42 0Q-46 -46 0 -46Q66 -46 68 0Z', osc, L) + [[14, 0], [36, 0], [58, 0]].map(([c]) => f(`M${c - 9} 2Q${c} -24 ${c + 9} 2Z`, C.crema, 5)).join(''));
  };
  const brazo = (k: number) => {
    const v = 0.5 + 0.5 * k * s;
    const m1 = k < 0 ? mano : manoD;
    const c: P2[] = m1 ? [[k * 118 + s * 12, -306 + y], [(k * 118 + m1[0]) / 2 + k * (k < 0 ? 30 : 90), (-306 + m1[1]) / 2 + 10], m1] : [[k * 118 + s * 12, -306 + y], [k * (206 - 6 * v), -286 + 10 * v + y], [k * (184 + 14 * v), -214 - 214 * v + y]];
    const an = final(c);
    const [hx, hy] = c[2];
    const pul = [0.62, 0.72, 0.82].map((q, i) => { const [p1, p2] = [enCurva(c, q - 0.01), enCurva(c, q + 0.01)]; const m = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]); const [ux, uy] = [-(p2[1] - p1[1]) / m, (p2[0] - p1[0]) / m]; const D = `M${n(p1[0] - ux * 23)} ${n(p1[1] - uy * 23)}L${n(p1[0] + ux * 23)} ${n(p1[1] + uy * 23)}`; return raya(D, 15) + raya(D, 7.5, [C.lima, C.rosa, '#ffd23e'][i]); }).join('');
    return fideo(c, 40, col, L) + mano2(hx, hy, an, k, k > 0 && !manoD ? 'paz' : 'palma', col, L * 0.9) + pul;
  };
  const cuerno = (k: number) => g(`translate(${k * 62} -470) scale(${k} 1) rotate(${n(k * s * 3)})`, pieza(`uc${k}`, 'M-24 14Q-14 -44 44 -74Q46 -14 22 18Z', C.crema, L, raya('M-20 -14Q8 -10 34 -2M-6 -38Q16 -34 40 -24M16 -58Q30 -54 46 -46', 9, C.nar)));
  const [cx1, cx2] = [-38, 44];
  const pest = parpadeo(b + 2);
  const par = tipo === 'sorpresa' ? 0.86 : tipo === 'duda' ? 0.2 : 0.52;
  const ojo = (id: string, cx: number, cy: number, q: number) => pieza(id, `M${cx - q} ${cy}A${q} ${q} 0 1 1 ${cx + q} ${cy}A${q} ${q} 0 1 1 ${cx - q} ${cy}Z`, '#fff', L * 0.8, g(`translate(${n(ox * q * 0.3)} ${n(oy * q * 0.25)})`, ci(cx, cy + 4, q * 0.48, C.nar) + ci(cx, cy + 4, q * 0.25, INK) + ci(cx + q * 0.18, cy - q * 0.16, q * 0.12, '#fff')) + f(`M${cx - q - 4} ${cy - q - 4}H${cx + q + 4}V${n(pest ? cy + q + 4 : cy - q * par)}H${cx - q - 4}Z`, osc) + raya(`M${cx - q - 4} ${n(pest ? cy + q * 0.4 : cy - q * par)}h${2 * q + 8}`, 6));
  return pie(-1) + pie(1) + (mano ? '' : brazo(-1)) + brazo(1)
    + g(`translate(${n(s * 9)} ${n(y)}) translate(0 -70) skewX(${n(-s * 4)}) scale(${n(1000 + 45 * d) / 1000} ${n(1000 - 55 * d) / 1000}) translate(0 70)`,
      cuerno(-1) + cuerno(1)
      + pieza('ub', pelo, col, L, el(0, -182, 104, 92, '#c9f7dc') + raya('M-128 -330l10 20l12 -18M112 -300l10 20l12 -18M-140 -236l10 20l12 -18M120 -214l10 20l12 -18M-14 -474l10 18l12 -18', 5.5, osc) + [[-96, -400, 13], [104, -382, 16], [122, -350, 9], [-118, -372, 8]].map(([a, c, q]) => ci(a, c, q, osc)).join(''), 'M70 -520H240V-40H-40Q130 -110 126 -270Q120 -430 70 -520Z')
      // riñonera
      + pieza('uf', 'M-139 -178Q0 -118 139 -178L131 -152Q0 -92 -131 -152Z', '#6a35e8', L * 0.8) + pieza('ug', 'M-56 -146Q0 -132 56 -146L50 -84Q0 -72 -50 -84Z', C.rosa, L, raya('M-60 -122Q0 -108 60 -122', 5) + f('M4 -112L-10 -94H0L-5 -80L12 -98H2Z', C.lima, 3)) + raya('M30 -115v16', 5, '#ffd23e')
      + ojo('uo1', cx1, -402, 46) + ojo('uo2', cx2, -394, 35)
      + (tipo === 'duda' ? raya('M-52 -292Q-10 -312 56 -298', 9) + f('M-40 -304L-32 -282L-18 -308Z', C.crema, 5) : tipo === 'sorpresa' ? pieza('um', 'M0 -330A42 44 0 0 1 0 -242A42 44 0 0 1 0 -330Z', '#4a1040', L, el(0, -246, 30, 16, '#ff6f9f') + f('M-32 -340h24v24q-12 10 -24 0Z', C.crema, 5)) : pieza('um', `M-86 -318Q0 -286 86 -318Q86 ${n(-240 + 14 * d)} 0 ${n(-238 + 14 * d)}Q-86 ${n(-240 + 14 * d)} -86 -318Z`, '#4a1040', L, el(6, -244 + 12 * d, 48, 22, '#ff6f9f') + raya(`M6 ${n(-262 + 12 * d)}v20`, 4, '#d94a80') + f('M-74 -330h26v24q-13 10 -26 0ZM46 -330h26v26q-13 8 -26 -2Z', C.crema, 5))
      + f(`M-52 ${n(-250 + 12 * d)}L-42 ${n(-278 + 12 * d)}L-28 ${n(-242 + 13 * d)}Z`, C.crema, 5)))
    + (mano ? brazo(-1) : '');
}

/* ------------------------------------------------ 8. Veterano: un barril con barba, gorro y todas sus pulseras. Actúa: la pose llega de afuera */
export interface Gesto {
  lidU: number;
  lidL: number;
  brow: number;
  browAng: number;
  pupil: number;
  smile: number;
  open: number;
  wide: number;
  skew: number;
  tongue: number;
  wink: number;
}
export interface PoseVet {
  /** pelvis; `giro` −1…1 = hacia dónde voltea, `alto` = 1 derecho, menos si se inclina hacia la cámara */
  tor: {x: number; y: number; rot: number; giro: number; alto: number};
  /** centro de la cara; `pit` + = ve hacia abajo */
  cab: {x: number; y: number; rot: number; giro: number; pit: number};
  piernas: Array<{cadera: P2; rodilla: P2; pie: P2; k: number; rot: number}>;
  brazos: Array<{hombro: P2; codo: P2; mano: P2; rot: number; tipo: Mano2; tam: number; atras: boolean}>;
  gesto: Gesto;
  mira: P2;
  parpado: number;
  /** a los veintitantos: afro oscuro, sin barba, sin gorro y sin gafete */
  joven: boolean;
  /** lo que trae en la bolsa del pecho */
  bolsa?: string;
  /** cuánto se retrasan gafete y pelo */
  mece: number;
}
export function veterano(u: string, p: PoseVet): {cuerpo: string; adelante: string} {
  const pieza = piezas(u);
  const L = 8;
  const {piel} = C;
  const pierna = (q: PoseVet['piernas'][0], i: number) => {
    const {cadera: a, rodilla: m, pie: c, k} = q;
    // la curva pasa por la rodilla
    const ct: P2 = [2 * m[0] - (a[0] + c[0]) / 2, 2 * m[1] - (a[1] + c[1]) / 2];
    const lado1 = i ? 1 : -1;
    const fr: P2[] = [a, ct, c].map(([x, y]) => [x + lado1 * 17, y] as P2);
    return fideo([a, ct, [c[0], c[1] - 36]], 60, C.nar, L) + fideo([fr[0], fr[1], [fr[2][0], fr[2][1] - 46]], 9, C.crema)
      + g(`translate(${n(c[0])} ${n(c[1])}) rotate(${n(q.rot * k)}) scale(${n(k * 100) / 100} 1)`, pieza(`vz${i}`, 'M-36 0V-34Q-32 -50 -8 -46Q16 -48 26 -34Q60 -28 62 -8V0Z', C.crema, L, `<rect x="-44" y="-11" width="120" height="14" fill="${C.rosa}"/>` + raya('M-44 -11H80', 5) + raya('M6 -40L16 -26M18 -38L28 -24', 5) + f('M-38 -36h18v20h-18Z', C.turq)));
  };
  const banda = (c: P2[], q: number, col: string) => {
    const [p1, p2] = [enCurva(c, q - 0.01), enCurva(c, q + 0.01)];
    const m = Math.max(0.01, Math.hypot(p2[0] - p1[0], p2[1] - p1[1]));
    const [ux, uy] = [-(p2[1] - p1[1]) / m, (p2[0] - p1[0]) / m];
    const D = `M${n(p1[0] - ux * 14)} ${n(p1[1] - uy * 14)}L${n(p1[0] + ux * 14)} ${n(p1[1] + uy * 14)}`;
    return raya(D, 14) + raya(D, 7, col);
  };
  const brazo = (q: PoseVet['brazos'][0], i: number) => {
    const {hombro: a, codo: m, mano: c} = q;
    const cv: P2[] = [a, [2 * m[0] - (a[0] + c[0]) / 2, 2 * m[1] - (a[1] + c[1]) / 2], c];
    // manga = primer tramo de la misma curva
    const h = 0.66;
    const mix2 = (r: P2, s: P2, w: number): P2 => [r[0] + (s[0] - r[0]) * w, r[1] + (s[1] - r[1]) * w];
    const manga: P2[] = [a, mix2(cv[0], cv[1], h), enCurva(cv, h)];
    return fideo(cv, 25, piel, L) + banda(cv, 0.8, C.lima) + banda(cv, 0.88, C.rosa) + (i ? '' : banda(cv, 0.96, C.amar)) + mano2(c[0], c[1], q.rot, i ? 1 : -1, q.tipo, piel, L * 0.9, q.tam)
      + fideo(manga, 48, C.turq, L) + fideo([manga[0], manga[1], enCurva(cv, h * 0.97)], 9, C.crema);
  };
  const gx = p.tor.giro * 50;
  const an = 1 - 0.14 * Math.abs(p.tor.giro);
  const torso = g(`translate(${n(p.tor.x)} ${n(p.tor.y)}) rotate(${n(p.tor.rot)}) scale(${n(an * 100) / 100} ${n(p.tor.alto * 100) / 100}) translate(0 186)`,
    pieza('vt', 'M-92 -384Q0 -412 92 -384Q134 -300 104 -172Q0 -150 -104 -172Q-134 -300 -92 -384Z', C.turq, L,
      g(`translate(${n(gx)} 0)`, f('M-34 -410H34L26 -150H-26Z', C.crema) + raya('M-34 -404L-26 -150M34 -404L26 -150', 6) + raya('M-92 -262h38M92 -262h-38', 6) + g('translate(66 -290)', raya('M-20 14V-6L0 -22L20 -6V14M-9 14V0L0 -8L9 0V14', 5)))
      + raya('M-140 -196Q0 -172 140 -196', 5) + raya('M-128 -184v30M-108 -180v30M-88 -178v30M-68 -176v30M-48 -174v30M48 -174v30M68 -176v30M88 -178v30M108 -180v30', 4), 'M66 -420H160V-140H-40Q86 -170 90 -270Q88 -360 66 -420Z')
    + (p.joven ? '' : g(`translate(${n(gx * 1.1)} 0) rotate(${n(p.mece)} 0 -380)`, raya('M-26 -392L0 -286L26 -392', 10) + raya('M-26 -392L0 -286L26 -392', 4.5, C.rosa) + pieza('vg', 'M-27 -290H27V-218H-27Z', C.amar, L * 0.75, `<rect x="-30" y="-292" width="60" height="22" fill="${C.azul}"/>` + ci(0, -250, 9, INK) + raya('M-14 -230H14', 5)))));

  /* cabeza: la silueta casi no cambia; los rasgos se corren hacia donde voltea */
  const e = p.gesto;
  const [gi, pi] = [p.cab.giro, p.cab.pit];
  const corre = (a: number, c: number, s: string) => g(`translate(${n(gi * a)} ${n(pi * c)})`, s);
  const boca = () => {
    const w = e.wide * 1.3;
    const y = -10;
    if (e.open < 0.06) return raya(`M${n(-w)} ${n(y - 5 * e.smile + 5 * e.skew)}Q0 ${n(y + 13 * e.smile)} ${n(w)} ${n(y - 5 * e.smile - 7 * e.skew)}`, 7) + (e.tongue > 0.1 ? f(`M${n(-w * 0.75)} ${y}q2 ${n(24 * e.tongue)} 13 ${n(24 * e.tongue)}q11 0 11 ${n(-22 * e.tongue)}Z`, '#ff7d9c', 5) : '');
    if (e.smile < 0.25) return pieza('vb', `M0 ${n(y - 8 - 13 * e.open)}A15 ${n(8 + 13 * e.open)} 0 0 1 0 ${n(y + 8 + 13 * e.open)}A15 ${n(8 + 13 * e.open)} 0 0 1 0 ${n(y - 8 - 13 * e.open)}Z`, '#5a1238', 6, el(0, y + 12, 11, 7, '#ff7d9c'));
    const h = y + 12 + 26 * e.open;
    return pieza('vb', `M${n(-w)} ${n(y - 4 + 4 * e.skew)}Q0 ${y + 5} ${n(w)} ${n(y - 4 - 6 * e.skew)}Q${n(w * 0.95)} ${n(h)} 0 ${n(h + 1)}Q${n(-w * 0.95)} ${n(h)} ${n(-w)} ${n(y - 4 + 4 * e.skew)}Z`, '#5a1238', 6, `<rect x="-50" y="${y - 14}" width="100" height="${n(17 + 3 * e.open)}" fill="#fff"/>` + el(0, h, w * 0.6, 10, '#ff7d9c'));
  };
  const ojo = (k: number) => {
    const gui = k > 0 ? e.wink : 0;
    const x = k * 37;
    const lente = ci(x, 0, 32, INK) + ci(x, 0, 24, '#f2fbff');
    if (e.lidU > 0.4 && e.lidL > 0.55) return lente + raya(`M${x - 13} 6Q${x} -14 ${x + 13} 6`, 6.5);
    if (Math.max(e.lidU, p.parpado, gui) > 0.8) return lente + raya(`M${x - 13} ${gui > 0.8 ? 5 : -1}Q${x} ${gui > 0.8 ? -11 : 12} ${x + 13} ${gui > 0.8 ? 5 : -1}`, 6.5);
    const lid = -24 + 40 * Math.max(e.lidU, p.parpado);
    const [px, py] = [x + p.mira[0] * 11, 1 + p.mira[1] * 10];
    return ci(x, 0, 32, INK) + `<clipPath id="${u}vl${k}"><circle cx="${x}" cy="0" r="24"/></clipPath><g clip-path="url(#${u}vl${k})">${ci(x, 0, 25, '#f2fbff') + ci(px, py, 10.5 * e.pupil, INK) + ci(px + 3.5, py - 4, 3.4, '#fff')}${lid > -22 ? f(`M${x - 30} -30h60V${n(lid - k * e.browAng * 4)}L${x - 30} ${n(lid + k * e.browAng * 4)}Z`, '#a96a42') + raya(`M${x - 30} ${n(lid + k * e.browAng * 4)}L${x + 30} ${n(lid - k * e.browAng * 4)}`, 5) : ''}</g>` + raya(`M${x - 15} -11l8 -7`, 5, '#fff');
  };
  const pelo = p.joven ? '#3b2aa8' : C.gris;
  const cejas = [-1, 1].map((k) => { const y = -112 - 13 * e.brow - (k < 0 ? 5 * e.skew : 0); const a = k * e.browAng * 9; return une([[k * 37 - 17, y - a, k * 37 + 17, y + a, 9]], p.joven ? '#2a1c86' : '#e3dfff', 4.5); }).join('');
  const orejas = [-1, 1].filter((k) => k * gi < 0.3).map((k) => el(k * 88 - gi * 14, -62 - pi * 10, 14, 19, piel, L)).join('');
  const cara2 = pieza('vc', p.joven ? 'M-84 -118H84V-46Q80 24 0 30Q-80 24 -84 -46Z' : 'M-84 -118H84V-40Q80 10 0 12Q-80 10 -84 -40Z', piel, L, '', 'M40 -130H100V40H-20Q50 -4 40 -130Z');
  const nariz = corre(42, 24, pieza('vn', 'M-19 -46Q-20 -64 0 -64Q20 -64 19 -46Q14 -34 0 -34Q-14 -34 -19 -46Z', '#b8754a', L * 0.8));
  const lentes = corre(27, 16, raya('M-8 -72Q0 -78 8 -72', 8) + g('translate(0 -70)', ojo(-1) + ojo(1)));
  let cab: string;
  if (p.joven) {
    const m = p.mece * 0.5;
    const afro: Raya[] = [[-88, -84, -92, -100, 62], [-78, -140, -70, -150, 66], [-32, -172, -20, -178, 66], [20, -178, 32, -172, 66], [70, -150, 78, -140, 66], [92, -100, 88, -84, 62]];
    cab = g(`translate(${n(-gi * 9 + m)} ${n(-pi * 8)})`, une(afro, pelo, L) + f('M-90 -150H90V-70H-90Z', pelo) + raya('M-86 -128q10 -16 24 -10M-30 -176q12 -12 26 -4M48 -166q14 -6 22 6M84 -112q10 6 6 18', 5, '#6a5cf0'))
      + orejas + cara2
      + corre(6, 8, une([[-66, -118, -52, -122, 34], [-28, -122, -10, -125, 34], [10, -125, 28, -122, 34], [52, -122, 66, -118, 34]], pelo, L) + f('M-70 -152H70V-122H-70Z', pelo) + raya('M-58 -122q8 8 16 2M-8 -124q8 8 16 2M40 -122q8 8 16 2', 5, '#6a5cf0'))
      + corre(22, 14, el(-58, -28, 12, 7, '#ff8a7a') + el(58, -28, 12, 7, '#ff8a7a')) + corre(26, 16, g('translate(0 4)', boca())) + lentes + nariz + corre(24, 14, cejas);
  } else {
    cab = orejas + [-1, 1].filter((k) => k * gi < 0.45).map((k) => g(`translate(${n(-gi * 12)} 0)`, une([[k * 76, -98, k * 84, -98, 34], [k * 82, -80, k * 86, -80, 26]], pelo, L))).join('') + cara2
      + corre(13, 10, une([[-68, -30, -72, -12, 40], [-46, 10, -46, 14, 48], [-14, 28, 14, 28, 54], [46, 10, 46, 14, 48], [68, -30, 72, -12, 40], [-32, -20, -8, -26, 27], [32, -20, 8, -26, 27]], pelo, L) + f('M-66 -20H66V4H52V26H-52V4H-66Z', pelo) + raya('M-52 20q8 10 18 4M34 26q10 4 16 -6M-6 42q8 6 14 0', 5, '#7d76bd'))
      + corre(22, 14, boca()) + lentes + nariz
      + corre(-3, -6, pieza('vh', 'M-72 -124L-58 -190Q0 -212 58 -190L72 -124Z', C.rosa, L, g(`translate(${n(gi * 18)} 0)`, Array.from({length: 13}, (_, i) => [0, 1].map((j) => ((i + j) % 2 ? '' : `<rect x="${-117 + i * 18}" y="${-150 + j * 13}" width="18" height="13" fill="${C.crema}"/>`)).join('')).join('') + raya('M-40 -196Q-52 -170 -54 -152M40 -196Q52 -170 54 -152', 4)) + raya('M-80 -150H80', 5), 'M30 -210H90V-110H40Z'))
      + corre(7, 9, pieza('vw', 'M-74 -128Q0 -146 74 -128L108 -98Q0 -128 -108 -98Z', C.rosa, L, raya('M-90 -110Q0 -138 90 -110', 4, C.crema, 'stroke-dasharray="7 7"'))) + corre(24, 14, cejas);
  }
  cab = g(`translate(${n(p.cab.x)} ${n(p.cab.y)}) rotate(${n(p.cab.rot)}) translate(0 52)`, cab);
  const br = p.brazos.map((q, i) => ({atras: q.atras, s: brazo(q, i)}));
  const junta = (a: boolean) => br.filter((q) => q.atras === a).map((q) => q.s).join('');
  return {cuerpo: junta(true) + p.piernas.map(pierna).join('') + torso + (p.bolsa ?? '') + cab, adelante: junta(false)};
}
/** el Veterano bailando solo, sin actuación: hojas de estilo y gente de fondo */
export function veteranoBaila(u: string, b: number, joven = false) {
  const d = caida(b);
  const s = lado(b);
  const [x, y] = [s * 9, 22 * d];
  const q = veterano(u, {
    joven, mece: -s * 5, mira: [s * 0.7, 0.2], parpado: parpadeo(b + 3) ? 1 : 0,
    gesto: {lidU: 0.05, lidL: 0, brow: 0.5, browAng: 0.2, pupil: 1, smile: 1, open: 0.45 + 0.3 * d, wide: 25, skew: 0.1, tongue: 0, wink: 0},
    tor: {x, y: -186 + y, rot: s * 1.5, giro: s * 0.12, alto: 1}, cab: {x: x + s * 7, y: -444 + y * 1.1, rot: s * 6, giro: s * 0.2, pit: 0},
    piernas: [-1, 1].map((k) => { const a = Math.max(0, k * s) * 32 * (1 - d); return {cadera: [x * 0.6 + k * 42, -190 + y] as P2, rodilla: [k * (56 + 12 * d), -112 + y * 0.6 - a * 0.5] as P2, pie: [k * 58, -a] as P2, k, rot: 0}; }),
    brazos: [-1, 1].map((k) => { const v = 0.5 + 0.5 * k * s; const c: P2[] = [[x + k * 98, -350 + y], [x + k * (184 - 4 * v), -300 + 6 * v + y], [x + k * (158 + 16 * v), -212 - 190 * v + y]]; return {hombro: c[0], codo: enCurva(c, 0.5), mano: c[2], rot: final(c), tipo: (k > 0 ? 'puño' : 'dedo') as Mano2, tam: 1, atras: k < 0}; }),
  });
  return q.cuerpo + q.adelante;
}

/* ------------------------------------------------ 9 a 16. La banda: ocho fiesteros armados con piezas; sirven de amigos y de público */
type Brazo = 'arriba' | 'baile' | 'cadera' | 'carga';
export interface Fiestero {
  nombre: string;
  piel: string;
  /** alto de la cadera, medio paso, grosor */
  pierna: [number, number, number];
  pantalon: string;
  zapato: string;
  /** alto del tronco y medios anchos: hombros, panza, cadera */
  tronco: [number, number, number, number];
  ropa: string;
  ropa2: string;
  dibujo: 'rayas' | 'overol' | 'chaleco' | 'flores' | 'zigzag' | 'lunares' | 'traje' | 'top';
  manga: number;
  cara: 'huevo' | 'cuadro' | 'pera';
  /** medio ancho y alto de la cabeza */
  cabeza: [number, number];
  pelo: 'cola' | 'cepillo' | 'cresta' | 'chongo' | 'hongo' | 'rizos' | 'rapado' | 'trenzas';
  tinte: string;
  lentes: 'no' | 'estrella' | 'corazon' | 'visor';
  brazos: [Brazo, Brazo];
  barba?: boolean;
  /** sostiene un celular en alto (mano derecha del dibujo): color de la pantalla */
  cel?: string;
  /** largo del paso al caminar hacia la derecha (0 = baila en su lugar) */
  anda?: number;
}
/** altura de las manos cuando lleva algo sobre la cabeza (`brazos: ['carga', 'carga']`), sin contar el rebote */
export const altoCarga = (q: Fiestero) => -q.pierna[0] - q.tronco[0] - q.cabeza[1] * (q.pelo === 'hongo' ? 1.5 : 1.12) - 40;
export const BANDA: Fiestero[] = [
  {nombre: 'TORRE', piel: '#e2a273', pierna: [236, 34, 30], pantalon: '#ff4fa3', zapato: '#fff1d6', tronco: [220, 56, 60, 74], ropa: '#ffd23e', ropa2: '#ff6a2b', dibujo: 'rayas', manga: 0.9, cara: 'huevo', cabeza: [62, 142], pelo: 'cola', tinte: '#ff6a2b', lentes: 'estrella', brazos: ['arriba', 'cadera']},
  {nombre: 'CUBO', piel: '#8a5636', pierna: [104, 70, 56], pantalon: '#3d5bff', zapato: '#dcff2e', tronco: [196, 132, 142, 128], ropa: '#dcff2e', ropa2: '#3d5bff', dibujo: 'overol', manga: 0.45, cara: 'cuadro', cabeza: [78, 122], pelo: 'cepillo', tinte: '#241a52', lentes: 'no', brazos: ['baile', 'arriba']},
  {nombre: 'CRESTA', piel: '#f2bb8a', pierna: [214, 50, 34], pantalon: '#6a35e8', zapato: '#ff4fa3', tronco: [186, 122, 92, 58], ropa: '#ff3d5e', ropa2: '#2b1f6b', dibujo: 'chaleco', manga: 0.24, cara: 'cuadro', cabeza: [60, 122], pelo: 'cresta', tinte: '#dcff2e', lentes: 'no', brazos: ['arriba', 'arriba']},
  {nombre: 'ABUELA', piel: '#d99a68', pierna: [92, 52, 44], pantalon: '#a98bff', zapato: '#ff6a2b', tronco: [210, 74, 140, 128], ropa: '#a98bff', ropa2: '#fff1d6', dibujo: 'flores', manga: 0.92, cara: 'pera', cabeza: [82, 126], pelo: 'chongo', tinte: '#ffc4e4', lentes: 'corazon', brazos: ['baile', 'arriba']},
  {nombre: 'HONGO', piel: '#f7cfa3', pierna: [116, 40, 32], pantalon: '#2b1f6b', zapato: '#19c9b4', tronco: [204, 66, 126, 156], ropa: '#ff6a2b', ropa2: '#ffd23e', dibujo: 'zigzag', manga: 0.6, cara: 'huevo', cabeza: [68, 120], pelo: 'hongo', tinte: '#19c9b4', lentes: 'no', brazos: ['baile', 'baile']},
  {nombre: 'RIZOS', piel: '#a8683f', pierna: [168, 46, 36], pantalon: '#19c9b4', zapato: '#ffd23e', tronco: [172, 82, 92, 92], ropa: '#fff1d6', ropa2: '#ff4fa3', dibujo: 'lunares', manga: 0.5, cara: 'huevo', cabeza: [76, 130], pelo: 'rizos', tinte: '#ff4f6d', lentes: 'no', brazos: ['arriba', 'baile']},
  {nombre: 'VISOR', piel: '#c98a5b', pierna: [188, 56, 48], pantalon: '#2f7bff', zapato: '#fff1d6', tronco: [204, 108, 104, 88], ropa: '#2f7bff', ropa2: '#dcff2e', dibujo: 'traje', manga: 0.92, cara: 'cuadro', cabeza: [70, 132], pelo: 'rapado', tinte: '#8a5636', lentes: 'visor', brazos: ['baile', 'arriba'], barba: true},
  {nombre: 'TRENZAS', piel: '#6f4229', pierna: [226, 78, 66], pantalon: '#ff4fa3', zapato: '#dcff2e', tronco: [158, 78, 66, 80], ropa: '#ffd23e', ropa2: '#6a35e8', dibujo: 'top', manga: 0.28, cara: 'huevo', cabeza: [70, 134], pelo: 'trenzas', tinte: '#3a1c8c', lentes: 'no', brazos: ['cadera', 'arriba']},
];
export const estrella = (x: number, y: number, r: number) => `M${Array.from({length: 10}, (_, i) => { const [a, q] = [(i * TAU) / 10 - Math.PI / 2, i % 2 ? r * 0.56 : r]; return `${n(x + Math.cos(a) * q)} ${n(y + Math.sin(a) * q)}`; }).join('L')}Z`;
export const corazon = (x: number, y: number, r: number) => `M${n(x)} ${n(y + r)}C${n(x - r * 1.7)} ${n(y - r * 0.1)} ${n(x - r * 0.9)} ${n(y - r * 1.2)} ${n(x)} ${n(y - r * 0.4)}C${n(x + r * 0.9)} ${n(y - r * 1.2)} ${n(x + r * 1.7)} ${n(y - r * 0.1)} ${n(x)} ${n(y + r)}Z`;

/** `espalda` = visto por detrás: sin cara, para la fila de hasta adelante */
export function fiestero(u: string, b: number, q: Fiestero, {tipo, mira}: Animo = FELIZ, espalda = false): string {
  const pieza = piezas(u);
  const d = caida(b);
  const s = lado(b);
  const L = 8;
  const y = 24 * d;
  const [hc, paso, gp] = q.pierna;
  const [ht, wh, wp, wc] = q.tronco;
  const T = -hc - ht + y;
  const Z = -hc + 14 + y;
  const M = (T + Z) / 2 + 20;
  const pie = (k: number) => {
    const a = Math.max(0, k * s) * 32 * (1 - d);
    const px = k * paso + (q.anda ? q.anda * k * Math.cos(Math.PI * b) : 0);
    return fideo([[k * paso * 0.7, Z - 16], [k * (paso + 14 * d), -hc * 0.45 + y * 0.6], [px, -40 - a]], gp, q.pantalon, L)
      + g(`translate(${n(px)} ${n(-a)}) scale(${k} 1)`, pieza(`z${k}`, 'M-28 0V-34Q-26 -50 -4 -46Q16 -48 26 -34Q58 -28 60 -8V0Z', q.zapato, L, `<rect x="-40" y="-11" width="120" height="14" fill="#fff"/>${raya('M-40 -11H80', 5)}`));
  };
  const brazo = (k: number) => {
    const como = q.brazos[k < 0 ? 0 : 1];
    const v = 0.5 + 0.5 * k * s;
    const h: P2 = [k * (wh - 12), T + 34];
    const c: P2[] = como === 'arriba' ? [h, [k * (wh + 92), T + 26], [k * (wh + 62) + 14 * s, T - 88 - 84 * v]]
      : como === 'carga' ? [h, [k * (wh + 118), T - 10], [k * (wh + 26), altoCarga(q) + y + 16]]
      : como === 'cadera' ? [h, [k * (wh + 128), T + 84], [k * (wc + 12), Z - 44]]
        : [h, [k * (wh + 100), T + 122], [k * (wh + 44 + 16 * v), T + 62 - 118 * v]];
    const mu = enCurva(c, 0.84);
    const m = q.manga;
    const manga: P2[] = [c[0], [c[0][0] + (c[1][0] - c[0][0]) * m, c[0][1] + (c[1][1] - c[0][1]) * m], enCurva(c, m)];
    return fideo(c, 25, q.piel, L) + (m < 0.8 ? ci(mu[0], mu[1], 15, INK) + ci(mu[0], mu[1], 9, k > 0 ? C.lima : C.rosa) : '')
      + mano2(c[2][0], c[2][1], como === 'cadera' ? k * 200 : final(c) * 0.5, k, como === 'carga' ? 'palma' : como === 'arriba' ? (k > 0 ? 'palma' : 'paz') : 'puño', q.piel, L * 0.85) + fideo(manga, 42, q.dibujo === 'chaleco' ? q.ropa2 : q.ropa, L)
      + (q.cel && k > 0 ? g(`translate(${n(c[2][0] + 2)} ${n(c[2][1] - 34)}) rotate(${n(6 * s)})`, `<rect x="-27" y="-46" width="54" height="92" rx="10" fill="#fff1d6" stroke="${INK}" stroke-width="7"/><circle cx="-11" cy="-29" r="6.5" fill="${INK}"/><circle cx="7" cy="-29" r="6.5" fill="${INK}"/><circle cx="17" cy="-34" r="4" fill="${q.cel}"/>`) + une([[c[2][0] - 26, c[2][1] - 14, c[2][0] - 20, c[2][1] - 14, 12], [c[2][0] - 26, c[2][1] + 2, c[2][0] - 20, c[2][1] + 2, 12]], q.piel, 5) : '');
  };
  const [X, Y] = [Math.max(wh, wp, wc) + 20, (k: number) => T + (Z - T) * k];
  const zig = (y0: number) => `M${-X} ${n(y0)}${Array.from({length: 14}, (_, i) => `L${n(-X + (i + 1) * (X / 7))} ${n(y0 + (i % 2 ? 0 : 24))}`).join('')}`;
  const flor = (x: number, y0: number, c: string) => [0, 72, 144, 216, 288].map((w) => ci(x + 11 * Math.cos((w * TAU) / 360), y0 + 11 * Math.sin((w * TAU) / 360), 8.5, c)).join('') + ci(x, y0, 6, C.amar);
  const dibujos: Record<Fiestero['dibujo'], () => string> = {
    rayas: () => [0.16, 0.4, 0.64, 0.88].map((k) => `<rect x="${-X}" y="${n(Y(k))}" width="${X * 2}" height="${n(ht * 0.12)}" fill="${q.ropa2}"/>`).join('') + raya(`M-30 ${n(T)}Q0 ${n(T + 22)} 30 ${n(T)}`, 14),
    overol: () => f(`M-74 ${n(Y(0.36))}H74V${n(Y(0.62))}H${X}V${n(Z + 30)}H${-X}V${n(Y(0.62))}H-74Z`, q.ropa2, 6) + [-1, 1].map((k) => raya(`M${k * 60} ${n(Y(0.4))}L${k * 82} ${n(T - 10)}`, 24) + raya(`M${k * 60} ${n(Y(0.4))}L${k * 82} ${n(T - 10)}`, 13, q.ropa2) + ci(k * 60, Y(0.43), 9, C.amar, 4)).join('') + f(`M-34 ${n(Y(0.52))}H34V${n(Y(0.74))}Q0 ${n(Y(0.84))} -34 ${n(Y(0.74))}Z`, '#5f79ff', 5),
    chaleco: () => f(`M-34 ${n(T - 20)}H34L20 ${n(Z + 20)}H-20Z`, C.crema) + raya(`M-34 ${n(T - 20)}L-20 ${n(Z + 20)}M34 ${n(T - 20)}L20 ${n(Z + 20)}`, 6) + [0.18, 0.36].map((k) => [-1, 1].map((e) => [62, 92].map((x) => f(`M${e * x - 8} ${n(Y(k) + 8)}L${e * x} ${n(Y(k) - 12)}L${e * x + 8} ${n(Y(k) + 8)}Z`, C.lima, 3)).join('')).join('')).join('') + raya(`M-26 ${n(Y(0.1))}Q0 ${n(Y(0.52))} 26 ${n(Y(0.1))}`, 10) + raya(`M-26 ${n(Y(0.1))}Q0 ${n(Y(0.52))} 26 ${n(Y(0.1))}`, 4.5, C.amar),
    flores: () => [[-64, 0.42, C.rosa], [48, 0.36, C.crema], [-8, 0.62, C.lima], [92, 0.68, C.rosa], [-104, 0.74, C.crema], [36, 0.88, C.rosa], [-52, 0.92, C.lima]].map(([x, k, c]) => flor(x as number, Y(k as number), c as string)).join('') + raya(`M-44 ${n(T)}Q0 ${n(T + 66)} 44 ${n(T)}`, 20) + raya(`M-44 ${n(T)}Q0 ${n(T + 66)} 44 ${n(T)}`, 11, C.lima, 'stroke-dasharray="1 15"'),
    zigzag: () => [0.34, 0.58, 0.82].map((k, i) => raya(zig(Y(k)), 24) + raya(zig(Y(k)), 14, i % 2 ? C.rosa : q.ropa2)).join(''),
    lunares: () => Array.from({length: 24}, (_, i) => ci(-X + 18 + (i % 6) * (X / 2.8) + (Math.floor(i / 6) % 2 ? 18 : 0), Y(0.18 + Math.floor(i / 6) * 0.23), 9, q.ropa2)).join('') + raya(`M-26 ${n(T)}Q0 ${n(T + 20)} 26 ${n(T)}`, 12),
    traje: () => raya(`M0 ${n(T)}V${n(Z)}`, 5) + [0.34, 0.72].map((k) => `<rect x="${-X}" y="${n(Y(k))}" width="${X * 2}" height="22" fill="${q.ropa2}"/>` + raya(`M${-X} ${n(Y(k))}H${X}M${-X} ${n(Y(k) + 22)}H${X}`, 5)).join('') + ci(-52, Y(0.18), 13, C.rosa, 5),
    top: () => `<rect x="${-X}" y="${n(Y(0.6))}" width="${X * 2}" height="${n(ht * 0.26)}" fill="${q.piel}"/><rect x="${-X}" y="${n(Y(0.86))}" width="${X * 2}" height="80" fill="${q.pantalon}"/>` + raya(`M${-X} ${n(Y(0.6))}H${X}M${-X} ${n(Y(0.86))}H${X}`, 6) + raya(`M-4 ${n(Y(0.75))}h8`, 5) + f(estrella(0, Y(0.33), 30), q.ropa2, 4),
  };
  const tronco = pieza('t', `M${-wh} ${n(T)}Q0 ${n(T - 26)} ${wh} ${n(T)}Q${n(wp * 1.14)} ${n(M)} ${wc} ${n(Z)}Q0 ${n(Z + 26)} ${-wc} ${n(Z)}Q${n(-wp * 1.14)} ${n(M)} ${-wh} ${n(T)}Z`, q.ropa, L, espalda ? '' : dibujos[q.dibujo](), `M${n(wh * 0.5)} ${n(T - 30)}H${X}V${n(Z + 30)}H${n(-wc * 0.3)}Q${n(wp * 0.7)} ${n(Z - 20)} ${n(wp * 0.72)} ${n(M)}Z`);

  /* cabeza: barbilla en y = 0 */
  const [w, h] = q.cabeza;
  const forma = q.cara === 'huevo' ? `M0 ${-h}C${n(w * 1.34)} ${-h} ${n(w * 1.3)} 0 0 0C${n(-w * 1.3)} 0 ${n(-w * 1.34)} ${-h} 0 ${-h}Z`
    : q.cara === 'pera' ? `M0 ${-h}C${n(w * 0.95)} ${-h} ${n(w * 0.8)} ${n(-h * 0.62)} ${w} ${n(-h * 0.36)}Q${n(w * 0.98)} 2 0 2Q${n(-w * 0.98)} 2 ${-w} ${n(-h * 0.36)}C${n(-w * 0.8)} ${n(-h * 0.62)} ${n(-w * 0.95)} ${-h} 0 ${-h}Z`
      : `M${n(-w * 0.94)} ${n(-h * 0.92)}Q0 ${n(-h * 1.05)} ${n(w * 0.94)} ${n(-h * 0.92)}L${w} ${n(-h * 0.26)}Q${n(w * 0.92)} 2 0 4Q${n(-w * 0.92)} 2 ${-w} ${n(-h * 0.26)}Z`;
  const claro = '#ffffff';
  const E = -h * 0.52;
  const [ox, oy] = [mira[0] ? mira[0] * 7 : s * 6, mira[1] * 7];
  const xo = w * 0.44;
  const cerrado = parpadeo(b + w * 0.37);
  const lentes: Record<Fiestero['lentes'], () => string> = {
    no: () => g(`translate(0 ${n(E)})`, ojos(cerrado, [-1, 1].map((k) => ci(k * xo, 0, 21, claro, L * 0.75) + ci(k * xo + ox, 2 + oy, 9.5, INK)).join(''), xo, 17, 7)) + raya([-1, 1].map((k) => `M${n(k * xo - 14)} ${n(E - (tipo === 'sorpresa' ? 42 : 33) + (tipo === 'duda' ? k * 6 : 0))}h28`).join(''), 8),
    estrella: () => raya(`M${-w} ${n(E)}H${w}`, 7) + [-1, 1].map((k) => f(estrella(k * xo, E, 36), C.rosa, L * 0.75) + raya(`M${n(k * xo - 9)} ${n(E - 7)}l9 -9`, 5, claro)).join(''),
    corazon: () => raya(`M${n(-w * 0.8)} ${n(E)}H${n(w * 0.8)}`, 7) + [-1, 1].map((k) => f(corazon(k * w * 0.4, E, 29), '#ff3d5e', L * 0.75) + raya(`M${n(k * w * 0.4 - 16)} ${n(E - 8)}l7 -7`, 5, claro)).join(''),
    visor: () => pieza('v', `M${n(-w * 1.12)} ${n(E - 26)}Q0 ${n(E - 40)} ${n(w * 1.12)} ${n(E - 26)}L${n(w * 1.04)} ${n(E + 24)}Q0 ${n(E + 36)} ${n(-w * 1.04)} ${n(E + 24)}Z`, '#2b1f6b', L, [-3, -2, -1, 0, 1, 2, 3].map((i) => { const a = 8 + 17 * Math.abs(Math.sin(b * Math.PI * (1 + (i & 1)) + i * 1.7)); return raya(`M${n(i * w * 0.27)} ${n(E - a)}V${n(E + a)}`, 10, i % 2 ? C.rosa : C.lima); }).join('')),
  };
  const by = -h * 0.2;
  const boca = tipo === 'duda' ? raya(`M-17 ${n(by + 2)}Q-2 ${n(by - 7)} 18 ${n(by)}`, 6)
    : tipo === 'sorpresa' ? pieza('b', `M0 ${n(by - 14)}A13 15 0 0 1 0 ${n(by + 16)}A13 15 0 0 1 0 ${n(by - 14)}Z`, '#5a1238', 5.5, el(0, by + 14, 10, 7, '#ff7d9c'))
      : pieza('b', `M${n(-w * 0.42)} ${n(by - 8)}Q0 ${n(by - 1)} ${n(w * 0.42)} ${n(by - 8)}Q${n(w * 0.36)} ${n(by + 15 + 5 * d)} 0 ${n(by + 16 + 5 * d)}Q${n(-w * 0.36)} ${n(by + 15 + 5 * d)} ${n(-w * 0.42)} ${n(by - 8)}Z`, '#5a1238', 5.5, `<rect x="${-w}" y="${n(by - 14)}" width="${w * 2}" height="${15}" fill="${claro}"/>` + (q.pelo === 'cepillo' ? `<rect x="-4" y="${n(by - 14)}" width="8" height="16" fill="${INK}"/>` : '') + el(0, by + 20 + 5 * d, 17, 9, '#ff7d9c'));
  const col = q.tinte;
  const m2 = -s * 9;
  /** [detrás de la cara, encima] */
  const pelos: Record<Fiestero['pelo'], () => [string, string]> = {
    cola: () => [une([[0, -h + 4, 8 + m2, -h - 46, 34], [8 + m2, -h - 46, 62 + m2 * 2, -h - 40, 46], [62 + m2 * 2, -h - 40, 104 + m2 * 3, -h + 36, 40], [104 + m2 * 3, -h + 36, 100 + m2 * 4, -h + 106, 24]], col, L) + raya(`M${n(34 + m2)} ${-h - 50}Q${n(80 + m2 * 2)} ${-h - 34} ${n(96 + m2 * 3)} ${-h + 30}`, 5, '#ffb03a'), pieza('p', `M${n(-w * 1.06)} ${n(-h * 0.6)}Q${n(-w * 1.1)} ${n(-h * 1.1)} 0 ${n(-h * 1.1)}Q${n(w * 1.1)} ${n(-h * 1.1)} ${n(w * 1.06)} ${n(-h * 0.6)}Q${n(w * 0.7)} ${n(-h * 0.86)} 0 ${n(-h * 0.84)}Q${n(-w * 0.7)} ${n(-h * 0.86)} ${n(-w * 1.06)} ${n(-h * 0.6)}Z`, col, L) + ci(4 + m2 * 0.5, -h - 16, 15, C.lima, L * 0.7)],
    cepillo: () => ['', pieza('p', `M${n(-w * 1.02)} ${n(-h * 0.64)}L${n(-w * 1.06)} ${n(-h - 46)}L${n(w * 1.12)} ${n(-h - 58)}L${n(w * 1.02)} ${n(-h * 0.64)}Q${n(w * 0.8)} ${n(-h * 0.82)} 0 ${n(-h * 0.82)}Q${n(-w * 0.8)} ${n(-h * 0.82)} ${n(-w * 1.02)} ${n(-h * 0.64)}Z`, col, L, raya(`M${n(-w * 0.9)} ${n(-h - 20)}l20 -8M${n(w * 0.2)} ${n(-h - 30)}l20 -8M${n(-w * 0.3)} ${n(-h - 4)}l20 -8`, 5, '#5b4fb0'))],
    cresta: () => [f(`M${n(-w * 0.7)} ${n(-h * 0.84)}${[-1.5, -0.5, 0.5, 1.5].map((i) => `L${n(i * 40 + m2 * 1.6)} ${n(-h - 96 + Math.abs(i) * 18)}L${n(i * 28 + 16)} ${n(-h - 22 + Math.abs(i) * 6)}`).join('')}L${n(w * 0.7)} ${n(-h * 0.84)}Z`, col, L), raya(`M${n(-w * 0.86)} ${n(-h * 0.72)}l12 -10M${n(w * 0.86)} ${n(-h * 0.72)}l-12 -10`, 5, '#b77a50') + [-1, 1].map((k) => `<circle cx="${n(k * (w + 8))}" cy="${n(-h * 0.24)}" r="12" fill="none" stroke="${INK}" stroke-width="11"/><circle cx="${n(k * (w + 8))}" cy="${n(-h * 0.24)}" r="12" fill="none" stroke="${C.amar}" stroke-width="4.5"/>`).join('')],
    chongo: () => [ci(m2 * 0.6, -h - 30, 40, col, L) + raya(`M${n(-18 + m2 * 0.6)} ${-h - 40}q16 -16 34 -2M${n(-10 + m2 * 0.6)} ${-h - 22}q12 -10 24 0`, 5, '#ff8fc8'), une([[-w * 0.82, -h * 0.56, -w * 0.6, -h * 0.86, 40], [-w * 0.6, -h * 0.9, 0, -h * 1.0, 42], [0, -h * 1.0, w * 0.6, -h * 0.9, 42], [w * 0.6, -h * 0.86, w * 0.82, -h * 0.56, 40]], col, L)],
    hongo: () => ['', pieza('p', `M${n(-w * 1.5)} ${n(-h * 0.46)}Q${n(-w * 1.62)} ${n(-h * 1.42)} 0 ${n(-h * 1.44)}Q${n(w * 1.62)} ${n(-h * 1.42)} ${n(w * 1.5)} ${n(-h * 0.46)}Q0 ${n(-h * 0.3)} ${n(-w * 1.5)} ${n(-h * 0.46)}Z`, col, L, ci(-w * 0.7, -h * 1.02, 19, C.crema) + ci(w * 0.5, -h * 1.14, 23, C.crema) + ci(w * 1.1, -h * 0.72, 14, C.crema) + ci(-w * 0.1, -h * 0.68, 13, C.crema), `M${n(w * 0.6)} ${n(-h * 1.6)}H${n(w * 2)}V0H${n(-w * 0.4)}Q${n(w * 1.1)} ${n(-h * 0.5)} ${n(w * 0.6)} ${n(-h * 1.6)}Z`)],
    rizos: () => [une(Array.from({length: 11}, (_, i): Raya => { const a = Math.PI * (0.86 + (i / 10) * 1.28); const [x, y1] = [Math.cos(a) * (w + 38) + m2 * 0.7, -h * 0.62 + Math.sin(a) * (h * 0.74)]; return [x, y1, x, y1, 66]; }), col, L) + el(m2 * 0.5, -h * 0.7, w + 26, h * 0.62, col), une([[-w * 0.56, -h * 0.9, -w * 0.4, -h * 0.95, 34], [-8, -h * 0.98, 8, -h * 0.98, 38], [w * 0.4, -h * 0.95, w * 0.56, -h * 0.9, 34]], col, L) + raya(`M${n(-w * 0.95)} ${n(-h * 1.18)}q12 -14 28 -8M${n(w * 0.45)} ${n(-h * 1.3)}q16 -4 24 8`, 5, '#ffa0ae')],
    rapado: () => ['', raya(`M${n(-w * 0.5)} ${n(-h * 0.9)}l10 -5M0 ${n(-h * 0.94)}l10 -3M${n(w * 0.4)} ${n(-h * 0.9)}l10 3`, 5, col)],
    trenzas: () => [[-1, 1].map((k) => une([0, 1, 2, 3, 4, 5].map((i): Raya => { const x = k * (w + 8 + i * 5) - s * i * 5; const y1 = -h * 0.62 + i * 35; return [x, y1, x, y1 + 8, 36 - i * 2]; }), col, L) + ci(k * (w + 33) - s * 25, -h * 0.62 + 204, 13, C.lima, L * 0.7) + ci(k * (w + 13) - s * 5, -h * 0.62 + 52, 10, C.nar, L * 0.6)).join(''), pieza('p', `M${n(-w * 1.08)} ${n(-h * 0.5)}Q${n(-w * 1.14)} ${n(-h * 1.12)} 0 ${n(-h * 1.12)}Q${n(w * 1.14)} ${n(-h * 1.12)} ${n(w * 1.08)} ${n(-h * 0.5)}Q${n(w * 0.84)} ${n(-h * 0.8)} 0 ${n(-h * 0.86)}Q${n(-w * 0.84)} ${n(-h * 0.8)} ${n(-w * 1.08)} ${n(-h * 0.5)}Z`, col, L, raya(`M0 ${n(-h * 1.14)}V${n(-h * 0.8)}`, 5, '#6a5cf0'))],
  };
  const [atras, encima] = pelos[q.pelo]();
  const barba = q.barba ? une([[-w * 0.72, -h * 0.2, -w * 0.5, -h * 0.02, 24], [-w * 0.4, 0, w * 0.4, 0, 30], [w * 0.5, -h * 0.02, w * 0.72, -h * 0.2, 24]], '#4a2618', L) + f(`M${n(-w * 0.6)} ${n(-h * 0.24)}H${n(w * 0.6)}V0H${n(-w * 0.6)}Z`, '#4a2618') : '';
  // de espaldas el pelo es una sola masa: ni óvalo de cara ni fleco
  const nuca = q.pelo === 'rizos' ? el(m2 * 0.5, -h * 0.55, w + 14, h * 0.6, col) : q.pelo === 'rapado' || q.pelo === 'cresta' ? pieza('c', forma, q.piel, L) : q.pelo === 'hongo' ? pieza('c', forma, q.piel, L) + encima : pieza('c', forma, col, L) + encima + g('translate(0 -3) scale(.95)', f(forma, col));
  const cara = pieza('c', forma, q.piel, L, el(-w * 0.62, -h * 0.26, 12, 7, '#ff6a6a') + el(w * 0.62, -h * 0.26, 12, 7, '#ff6a6a'), `M${n(w * 0.34)} ${-h - 10}H${w * 2}V20H${n(-w * 0.2)}Q${n(w * 0.66)} ${n(-h * 0.1)} ${n(w * 0.34)} ${-h - 10}Z`) + barba + (q.pelo === 'hongo' ? '' : lentes[q.lentes]()) + (q.lentes === 'visor' ? '' : raya(`M-5 ${n(-h * 0.36)}q6 7 12 0`, 5.5)) + boca;
  const cab = g(`translate(${n(s * 9)} ${n(T - 8 + 5 * d)}) rotate(${n(s * 10)})`, `<rect x="-17" y="-14" width="34" height="34" fill="${q.piel}" stroke="${INK}" stroke-width="${L}"/>` + atras + (espalda ? nuca : cara + encima));
  return pie(-1) + pie(1) + g(`translate(${n(s * 5)} 0) rotate(${n(s * 4)} 0 ${n(Z)})`, brazo(-1) + brazo(1) + tronco + cab);
}
