/**
 * Prueba del estilo de caricatura: el tlacuache pasa junto a la fila, dice que ya se va a su casa y se queda a bailar. 12 s a 120 BPM.
 * Personajes = recortes de láminas (public/assets/elenco); aquí se eligen la pose y la boca, y se mueven los ojos, los párpados y el peso.
 * Escenario dibujado en código con línea más delgada que la del elenco. Los datos (ojos, tamaños) salen de scripts/ojos-lamina.py y cabezas-lamina.py.
 */
import fila from './elencoRecortes.json';
import T from './tlacuache.json';

export type Ojo = {k: string; c: number[][]; p: number[]; r: number};
export type Dato = {w: number; h: number; x0?: number; x1?: number; y0?: number; y1?: number; ojos: Ojo[]; ancla?: number[]; /** x del cuerpo sobre el piso; en `empuja-*`, la de las palmas */ cx?: number};
export type Src = (a: string) => string;
export const D = T as unknown as Record<string, Dato>;
export const F = fila as unknown as Record<string, Dato>;
export const DURA_K = 12;
export const TINTA = '#120f1a';
export const n = (x: number) => Math.round(x * 100) / 100;
export const cl = (x: number, a = 0, z = 1) => Math.max(a, Math.min(z, x));
export const suave = (x: number) => { const u = cl(x); return u * u * (3 - 2 * u); };
export const mezcla = (a: number, b: number, u: number) => a + (b - a) * u;
const azar = (i: number) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
export const g = (tr: string, s: string) => `<g transform="${tr}">${s}</g>`;
export const rect = (x: number, y: number, w: number, h: number, c: string, ln = 0, rx = 0) => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${rx}" fill="${c}"${ln ? ` stroke="${TINTA}" stroke-width="${ln}"` : ''}/>`;
export const pol = (p: number[][], c: string, ln = 0, extra = '') => `<path d="M${p.map((q) => `${n(q[0])} ${n(q[1])}`).join('L')}Z" fill="${c}"${ln ? ` stroke="${TINTA}" stroke-width="${ln}" stroke-linejoin="round"` : ''} ${extra}/>`;
const linea = (d: string, w = 5, c = TINTA) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

/* ------------------------------------------------ recortes que actúan */
/** ojos sobre el recorte: mira = cuánto se corre la pupila; cierra = 1 con el párpado abajo */
export const ojos = (d: Dato, id: string, mira: [number, number], cierra: number) => d.ojos.map((e, i) => {
  if (cierra > 0.5) return pol(e.c, e.k);
  if (!mira[0] && !mira[1]) return '';
  return `<clipPath id="${id}${i}">${pol(e.c, '#000')}</clipPath>` + pol(e.c, '#fff') + `<circle cx="${n(e.p[0] + mira[0])}" cy="${n(e.p[1] + mira[1])}" r="${n(e.r)}" fill="${TINTA}" clip-path="url(#${id}${i})"/>`;
}).join('');
export const parpadea = (t: number, semilla: number) => { const c = 2.3 + azar(semilla) * 1.9; const u = (t + azar(semilla + 9) * c) % c; return u < 0.12 ? 1 : 0; };
export const imagen = (src: Src, a: string, d: Dato) => `<image href="${src(`assets/elenco/${a}.webp`)}" width="${d.w}" height="${d.h}"/>`;
/** al cambiar de pose el cuerpo se aplasta, se pasa un poco y asienta */
export const golpe = (u: number, fuerza = 1) => (u < 0 ? 1 : 1 + fuerza * (-0.075 * Math.exp(-u * 26) + 0.05 * Math.exp(-u * 9) * Math.sin(u * 30)));
/** el cuadro pisa en (0,0) */
export const cuerpo = (cx: number, piso: number, e: number, sy: number, inclina: number, s: string) => g(`scale(${n(e * (2 - sy))} ${n(e * sy)}) skewX(${n(inclina)}) translate(${n(-cx)} ${-piso})`, s);

/* ------------------------------------------------ tlacuache */
export const E = 0.86;
const PARA = 2.375;
export const VOZ = 2.55;
const PUERTA = 6.45;
const DROP = 9;
/** centro de los audífonos en cada cuadro de la caminata, y avance del pie apoyado hasta el siguiente cuadro (medidos en la lámina) */
export const CAB = [403, 406.5, 371.5, 374.5, 405, 409.5, 368.5, 376.5];
export const EC = E * 1.05;
const PASOS = [58, 29, 77, 43, 62, 29, 82, 31].map((q) => q * 1.92 * EC);
const VUELTA = PASOS.reduce((a, b) => a + b, 0);
export const lugar = (q: number) => {
  const u = q * 8 - 0.5;
  const i = Math.floor(u);
  const j = ((i % 8) + 8) % 8;
  return ((i - j) / 8) * VUELTA + PASOS.slice(0, j).reduce((a, b) => a + b, 0) + PASOS[j] * (u - i);
};
const anda = (t: number) => { let s = 0; for (let k = -3; k <= 3; k++) s += lugar(Math.min(t, PARA) + k * 0.025); return s / 7; };
/** X del mundo donde se detiene */
const XF = anda(PARA);
export const PIES: Record<string, number> = {habla: 414, explica: 405, senala: 377, 'baila-1': 441, 'baila-2': 426, 'baila-3': 440, 'baila-4': 426};
/** [desde, pose] */
const POSES: [number, string][] = [[PARA, 'habla'], [2.7, 'explica'], [4.75, 'senala'], [6.62, 'habla'], [7.03, 'habla'], [8.0, 'explica'], [9, 'baila-1'], [9.5, 'baila-2'], [10, 'baila-3'], [10.5, 'baila-4'], [11, 'baila-3'], [11.5, 'baila-4']];
/** bocas por sílaba, contadas desde que empieza la voz */
export const BOCA: [number, string][] = [[0.14, 'L'], [0.26, 'EI'], [0.4, 'O'], [0.56, 'EI'], [0.72, 'EI'], [0.84, 'L'], [0.92, 'EI'], [1.02, 'A'], [1.14, 'EI'], [1.38, 'L'], [1.46, 'O'], [1.56, 'MBP'], [1.62, 'EI'], [1.8, 'MBP'],
  [2.44, 'EI'], [2.54, 'A'], [2.64, 'MBP'], [2.7, 'EI'], [2.78, 'FV'], [2.84, 'O'], [2.92, 'A'], [3.04, 'MBP'], [3.08, 'EI'], [3.14, 'A'], [3.3, 'EI'], [3.38, 'A'], [3.5, 'MBP'],
  [4.44, 'MBP'], [4.5, 'U'], [4.58, 'EI'], [4.7, 'L'], [4.78, 'O'], [4.92, 'MBP'], [5.5, 'U'], [5.6, 'L'], [5.66, 'A'], [5.74, 'MBP'], [5.8, 'A'], [6.0, 'EI'], [6.12, 'sonrisa']];
export const ultimo = <V,>(l: [number, V][], t: number) => { let r = l[0]; for (const q of l) if (t >= q[0]) r = q; return r; };

const tlacuache = (t0: number, id: string, src: Src) => {
  const t = Math.floor(t0 * 15 + 1e-6) / 15;   // el personaje cambia 15 veces por segundo; la cámara va a 30
  if (t0 < PARA) {
    const i = Math.floor(t0 * 8 + 1e-6) % 8;
    const nom = `camina-${i + 1}`;
    const d = D[nom];
    return cuerpo(CAB[i], 1013, EC, 1, 0, imagen(src, `tlacuache/${nom}`, d) + ojos(d, `${id}o`, [0, 0], parpadea(t, 3)));
  }
  const [desde, pose] = ultimo(POSES, t0);
  const d = D[pose];
  const u = t0 - desde;
  const baila = t0 >= DROP;
  const sy = golpe(u, baila ? 1.25 : 0.8) * (1 + 0.006 * Math.sin(t * 2.6));
  // antes de cambiar de pose se va un poco al lado contrario
  const sig = POSES.find((q) => q[0] > t0);
  const antes = sig && !baila ? suave(1 - (sig[0] - t0) / 0.12) : 0;
  const inclina = antes * 2.2 + (baila ? (pose === 'baila-1' ? 1 : pose === 'baila-3' ? -1 : 0) * 1.5 : 0);
  if (!D[pose].ancla) return cuerpo(PIES[pose], 1043, E, sy, inclina, imagen(src, `tlacuache/${pose}`, d) + ojos(d, `${id}o`, [0, 0], 0));
  const b = ultimo([[0, 'MBP'], ...BOCA], t0 - VOZ)[1];
  const c = D[`boca-${b}`];
  const [a, z] = [d.ancla!, c.ancla!];
  // se abre la puerta: primero los ojos, luego voltea todo el cuerpo y regresa; antes de decidirse la vuelve a mirar de reojo
  const mira = (t > 6.5 && t < 6.62) || (t > 7.55 && t < 8.0) ? -30 : 0;
  const voltea = desde === 6.62 ? -1 : 1;
  const cierra = (t > 6.99 && t < 7.12) || (t > 4.6 && t < 4.72) || (t > 3.3 && t < 3.42) ? 1 : 0;
  const cabeceo = b === 'A' || b === 'O' ? -3 : b === 'MBP' || b === 'sonrisa' ? 0 : -1.5;
  return g(`scale(${voltea} 1)`, cuerpo(PIES[pose], 1043, E, sy, inclina, imagen(src, `tlacuache/${pose}-cuerpo`, d)
    + g(`translate(${n(a[0] - z[0])} ${n(a[1] - z[1] + cabeceo)})`, imagen(src, `tlacuache/boca-${b}`, c) + ojos(c, `${id}b`, [mira, 0], cierra))));
};

/* ------------------------------------------------ la fila */
const FILA: {q: string; x: number; e: number; y?: number; volteo?: number}[] = [
  {q: 'contador', x: -270, e: 0.75}, {q: 'alpaca', x: 370, e: 0.74}, {q: 'turista', x: 780, e: 0.73}, {q: 'veterano', x: 1130, e: 0.75},
];
export const PISO = 1478;
export const ATRAS = 1392;
const gente = (t0: number, src: Src, id: string) => {
  const t = Math.floor(t0 * 15 + 1e-6) / 15;
  const fiesta = t0 >= DROP;
  const uno = (q: string, x: number, e: number, k: number, volteo = 1) => {
    const d = F[q];
    const b = (t0 * 2 + k * 0.08) % 1;
    const sy = fiesta ? 1 - 0.035 * Math.pow(1 - b, 3) + 0.02 * Math.sin(b * Math.PI) : 1 + 0.007 * Math.sin(t * (1.9 + azar(k) * 0.8) + k * 2);
    // voltean a verlo cuando pasa (la pupila lo sigue) y todos miran la puerta cuando se abre
    const dx = anda(t0) - x;
    const mira = t0 < PARA ? cl(dx / 26, -9, 9) : t0 > PUERTA ? 6 * volteo : 0;
    return g(`translate(${x} ${ATRAS})`, `<ellipse cx="0" cy="2" rx="${n(d.w * e * 0.36)}" ry="15" fill="#120d24" opacity=".5"/>` + g(`scale(${volteo} 1)`, cuerpo(d.w / 2, d.h - 3, e, sy, fiesta ? 1.6 * Math.sin(t0 * Math.PI * 2 + k) : 0, imagen(src, q, d) + ojos(d, `${id}${q}`, [mira * volteo, 0], parpadea(t, k + 20)))));
  };
  return FILA.map((p, k) => uno(p.q, p.x, p.e, k)).join('') + uno('paloma', XF + 500, 0.74, 7, -1);
};

/* ------------------------------------------------ la calle */
const XP = XF - 285;
const PARED = '#54487c';
const ladrillos = (() => {
  let s = '';
  for (let i = 0; i < 150; i++) {
    const x = -1100 + azar(i) * 4300;
    const y = 640 + Math.floor(azar(i + 300) * 21) * 32;
    s += `M${n(x)} ${y}h${n(34 + azar(i + 600) * 34)}`;
  }
  return linea(s, 4, '#3f3564');
})();
const cartel = (x: number, y: number, w: number, h: number, c: string, dentro: string, r = 0) => g(`translate(${x} ${y}) rotate(${r})`, rect(0, 0, w, h, c, 5) + dentro);
export const pared = () => {
  let s = rect(-1400, 560, 5200, 800, PARED) + ladrillos;
  s += rect(-1400, 520, 5200, 46, '#6b5c98', 5) + rect(-1400, 1290, 5200, 78, '#3f3564', 5);
  // carteles sin letras, tubo y foco
  s += cartel(120, 760, 190, 260, '#e2a13a', `<circle cx="95" cy="110" r="62" fill="#c4473f" stroke="${TINTA}" stroke-width="5"/><circle cx="95" cy="110" r="14" fill="#e2a13a" stroke="${TINTA}" stroke-width="5"/>` + linea('M30 205H160M30 228H120', 7), -2);
  s += cartel(560, 730, 180, 250, '#3b9a94', linea('M25 150L55 90L85 170L115 60L150 140', 8, '#f1e6cf') + linea('M30 205H150', 7), 3);
  s += cartel(970, 770, 190, 240, '#c9577f', pol([[95, 35], [155, 145], [35, 145]], '#f1e6cf', 5) + linea('M30 190H160M30 212H110', 7), -3);
  s += rect(430, 566, 26, 724, '#7a6ca6', 5) + rect(420, 830, 46, 24, '#7a6ca6', 5) + rect(420, 1130, 46, 24, '#7a6ca6', 5);
  return s;
};
export const abre = (t: number, tp = PUERTA) => { const u = t - tp; return u < 0 ? 0 : 1 - Math.exp(-u * 9) * Math.cos(u * 15); };
const LUCES = ['#ff5fa8', '#ffb52e', '#38d6c4', '#ff5fa8'];
export const luz = (t: number, td = DROP) => (t < td ? '#ffb86b' : LUCES[Math.floor((t - td) * 2 + 1e-6) % 4]);
/** dentro = lo que se ve por el vano, con el piso en y = 0 */
export const puerta = (t: number, src: Src, XP = XF - 285, tp = PUERTA, td = DROP, dentro = '') => {
  const a = cl(abre(t, tp), 0, 1.12);
  const [w, h, y] = [330, 640, 1368 - 640];
  const late = Math.pow(1 - ((t * 2) % 1), 2);
  let s = rect(XP - w / 2 - 34, y - 38, w + 68, h + 38, '#2f2749', 5);
  if (a > 0.01) {
    const d = F.lavadora;
    s += `<clipPath id="vano"><rect x="${XP - w / 2}" y="${y}" width="${w}" height="${h}"/></clipPath>` + rect(XP - w / 2, y, w, h, luz(t, td), 0)
      + `<g clip-path="url(#vano)">` + pol([[XP - 60, y], [XP + 30, y], [XP + 210, y + h], [XP - 10, y + h]], '#fff', 0, 'opacity=".28"')
      + g(`translate(${XP + (dentro ? -62 : 28)} ${y + h + 6 - 26 * late})`, g('scale(.42)', g(`translate(${-d.w / 2} ${-d.h})`, imagen(src, 'lavadora', d)))) + (dentro ? g(`translate(${XP} ${y + h + 4})`, dentro) : '') + '</g>'
      + `<rect x="${XP - w / 2}" y="${y}" width="${w}" height="${h}" fill="none" stroke="${TINTA}" stroke-width="5"/>`;
  }
  // hoja: gira sobre el lado izquierdo
  const lw = w * (1 - 0.86 * a);
  const p = 46 * a;
  const x0 = XP - w / 2;
  s += pol([[x0, y], [x0 + lw, y - p * 0.5], [x0 + lw, y + h + p], [x0, y + h]], '#b8433f', 5);
  if (a < 0.6) s += `<circle cx="${n(x0 + lw * 0.86)}" cy="${y + 350}" r="13" fill="#e2a13a" stroke="${TINTA}" stroke-width="5"/>` + rect(x0 + lw * 0.32, y + 90, lw * 0.36, 60, '#2f2749', 5, 6);
  // toldo y foco
  s += pol([[XP - 250, y - 62], [XP + 250, y - 62], [XP + 285, y - 2], [XP - 285, y - 2]], '#3b9a94', 5);
  for (let i = 0; i < 4; i++) s += linea(`M${XP - 150 + i * 100} ${y - 62}L${n(XP - 171 + i * 114)} ${y - 2}`, 4);
  return s;
};
export const cieloYcasas = (cam: number) => {
  let s = rect(-900, -400, 2900, 1200, '#231d42');
  for (let i = 0; i < 34; i++) s += `<circle cx="${n(-300 + azar(i + 40) * 1700)}" cy="${n(-200 + azar(i + 80) * 560)}" r="${n(2 + azar(i) * 2.4)}" fill="#cfc4f2"/>`;
  s += `<circle cx="850" cy="170" r="74" fill="#f1e6cf" stroke="${TINTA}" stroke-width="5"/><circle cx="828" cy="150" r="13" fill="#d9ccb0"/><circle cx="872" cy="194" r="19" fill="#d9ccb0"/>`;
  let c = '';
  for (let i = -3; i < 16; i++) {
    const h = 130 + azar(i + 5) * 170;
    const x = i * 190;
    c += rect(x, 560 - h, 184, h + 40, i % 2 ? '#352c5c' : '#3d3368', 5);
    for (let k = 0; k < 3; k++) if (azar(i * 7 + k) > 0.45) c += rect(x + 28 + k * 48, 560 - h + 36, 26, 34, azar(i + k * 3) > 0.6 ? '#e2b45a' : '#2a2349', 4);
  }
  return s + g(`translate(${n(-cam * 0.3)} 0)`, c);
};
export const piso = () => {
  let s = rect(-1400, 1366, 5200, 190, '#8279a6', 5);
  for (let x = -1300; x < 3700; x += 260) s += linea(`M${x + 40} 1369L${x} 1553`, 4, '#5f5686');
  s += rect(-1400, 1553, 5200, 44, '#a59cc6', 5) + rect(-1400, 1597, 5200, 700, '#342c55', 5);
  for (let x = -1200; x < 3700; x += 420) s += rect(x, 1762, 220, 22, '#c9a54a', 0);
  return s;
};

/* ------------------------------------------------ cámara */
const camara = (t: number): {x: number; y: number; z: number} => {
  const llega = suave((t - 1.7) / 1.0);
  const x = mezcla(anda(t) + 120, XF + 28, llega);
  const habla = suave((t - 2.5) / 0.7);
  const cerca = suave((t - 4.6) / 0.35);
  const suelta = suave((t - 6.4) / 0.35);
  const una = suave((t - 7.7) / 0.6);
  const fin = suave((t - 8.85) / 0.22);
  let z = mezcla(1, 1.22, habla);
  z = mezcla(z, 1.3, cerca);
  z = mezcla(z, 1.02, suelta);
  z = mezcla(z, 1.3, una);
  z = mezcla(z, 1.0, fin);
  if (t >= DROP) z += 0.028 * Math.pow(1 - ((t * 2) % 1), 3) + 0.012 * (t - DROP);
  const cx = mezcla(mezcla(x, XF - 10, suelta), XF + 24, una);
  return {x: mezcla(cx, XF + 40, fin), y: mezcla(mezcla(mezcla(1150, 1010, habla), 1130, suelta), mezcla(960, 1130, fin), una), z};
};

export function escenaTlacuache(t0: number, id: string, src: Src) {
  const t = cl(t0, 0, DURA_K - 0.001);
  const cam = camara(t);
  const late = Math.pow(1 - ((t * 2) % 1), 2);
  const a = cl(abre(t));
  const x = t < PARA ? anda(t) : XF + 22;
  const mundo = pared() + puerta(t, src) + piso()
    // la luz de la puerta cae en la banqueta
    + (a > 0.02 ? pol([[XP - 165, 1368], [XP + 165, 1368], [XP + 165 + 330 * a, 1597], [XP - 165 - 190 * a, 1597]], luz(t), 0, `opacity="${n(0.62 * a)}"`) : '')
    // y el aire frente al vano, detrás de la gente: así no lava las líneas
    + (a > 0.02 ? pol([[XP - 165, 728], [XP + 165, 728], [XP + 495, 1597], [XP - 355, 1597]], luz(t), 0, `opacity="${n((0.2 + (t >= DROP ? 0.2 * late : 0)) * a)}"`) : '')
    + gente(t, src, id)
    + `<ellipse cx="${n(x)}" cy="${PISO + 2}" rx="${t < PARA ? 175 : 190}" ry="19" fill="#120d24" opacity=".55"/>`
    + g(`translate(${n(x)} ${PISO})`, tlacuache(t, id, src));
  const enCam = (p: number, s: string) => g(`translate(540 ${cam.y}) scale(${n(1 + (cam.z - 1) * p)}) translate(${n(-cam.x)} ${-cam.y})`, s);
  // un poste y un bote que pasan cerca de la cámara
  const cerca = g(`translate(540 ${cam.y}) scale(${n(1 + (cam.z - 1) * 1.3)}) translate(-540 ${-cam.y})`, g(`translate(${n(-cam.x * 1.45)} 0)`,
    rect(1500, -300, 54, 2300, '#1b1633', 6) + g('translate(2320 1610)', pol([[-120, 0], [120, 0], [96, 330], [-96, 330]], '#1f1939', 6) + rect(-138, -34, 276, 40, '#2a2349', 6, 10))));
  const noche = 0.42 - 0.2 * a;
  return g(`translate(540 600) scale(${n(1 + (cam.z - 1) * 0.2)}) translate(-540 -600)`, cieloYcasas(cam.x))
    + enCam(1, mundo)
    + `<rect x="-20" y="-20" width="1120" height="1960" fill="#6f63c4" opacity="${n(noche)}" style="mix-blend-mode:multiply"/>`
    + cerca;
}
