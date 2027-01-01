/**
 * La paloma revisa al tlacuache en la entrada del festival. 22 s a 120 BPM, sin voz, dibujo por dibujo (escena-dibujada.md de la skill).
 * La paloma sale a su puesto (hoja frente), le revisa la muñeca (pulsera), abre y cierra la cadena (cadena) y se mete a bailar (atras).
 * El lugar es el de caricaturaFestival.ts; aquí van la reja, la cadena y lo que hace cada quien.
 */
import {FOCO, proy, type Cam, type P3} from './articulado';
import {CAB, D, F, PIES, TINTA, cl, cuerpo, g, golpe, imagen, luz, mezcla, n, ojos, parpadea, pol, suave, ultimo, type Dato, type Src} from './caricatura';
import {CERCA, DROP_F, MESA, TAM, TARIMA, VUELTA, azar, bocinas, carpa, cielo, escenario, foco3, guirnaldas, ln, matas, mesa, palmera, parado, r0, suelo, tr, type Cosa} from './caricaturaFestival';
import P from './paloma.json';

const Q = P as unknown as Record<string, Dato>;
export const DURA_N = 22;
type V = 1 | -1;
interface Pose {k: string; v: V; x: number; z: number; /** segundos desde que entró el dibujo; −1 si va caminando */ u: number; cerca: number; /** estira o aplasta para que las manos se encuentren */ sy: number; inclina: number}

/* ------------------------------------------------ lugares */
const REJA = 1400;
export const GANCHO: P3 = [226, 346, REJA];
const FIJO: P3 = [-1180, 350, REJA];
export const [PX, PZ] = [-330, 1440];                  // desde aquí la mano de cadena-3 cae sobre el gancho y la de pulsera-4 sobre la muñeca
const [TX, TZ] = [626, 1340];
const PISTA_P: [number, number] = [-550, 2450];
const PISTA_T: [number, number] = [170, 2500];

/* ------------------------------------------------ paloma */
/** de px del recorte a unidades: queda de 1250 de alto, un poco menos que el tlacuache */
export const TAMP: Record<string, number> = {atras: 1.28, frente: 1.25, pulsera: 1.266, cadena: 1.32, vista: 1.17};
export const PIESP: Record<string, number> = {guardia: 447, alto: 385, 'baila-1': 430, 'baila-2': 436, 'baila-3': 434, 'baila-4': 440};
const PASO_P = 440;
/** centro del hueco de la mano en cada dibujo */
export const MANO: Record<string, [number, number]> = {'pulsera-4': [827, 516], 'pulsera-5': [815, 527], 'pulsera-6': [810, 527], 'pulsera-7': [764, 541], 'cadena-3': [824, 728], 'cadena-4': [598, 580], 'cadena-5': [327, 594], 'cadena-6': [210, 670], 'cadena-7': [751, 695]};
export const PISO_C = 990;
const [SALE, LLEGA_P, SE_VA, BAILA_P] = [0, 2.5, 17.75, 20];
/** [desde, dibujo, x] */
const HACE_P: [number, string, number][] = [
  [LLEGA_P, 'vista-1', PX], [2.7, 'guardia', PX], [3.25, 'alto', PX], [4.9, 'pulsera-2', PX], [5.05, 'pulsera-3', PX], [6.25, 'pulsera-4', PX], [6.8, 'pulsera-5', PX], [8.75, 'pulsera-6', PX], [10, 'pulsera-7', PX], [10.75, 'pulsera-8', PX],
  [11.35, 'cadena-1', PX], [11.6, 'cadena-2', PX], [11.9, 'cadena-3', PX], [12.25, 'cadena-4', PX], [12.5, 'cadena-5', -540], [12.75, 'cadena-6', -740],
  [15.2, 'cadena-5', -560], [15.4, 'cadena-4', -360], [15.6, 'cadena-7', -171], [15.85, 'cadena-2', -171], [DROP_F, 'cadena-8', -232], [16.85, 'vista-1', -232], [17.6, 'vista-4', -232],
];
const enTramo = (t: number, t0: number, t1: number, a: [number, number], b: [number, number]) => { const u = cl((t - t0) / (t1 - t0)); return {x: mezcla(a[0], b[0], u), z: mezcla(a[1], b[1], u), dist: u * Math.hypot(b[0] - a[0], b[1] - a[1])}; };
const palomaEn = (t: number): Pose => {
  const p: Pose = {k: '', v: 1, x: PX, z: PZ, u: -1, cerca: 0, sy: 1, inclina: 0};
  if (t < LLEGA_P) {
    const c = enTramo(t, SALE, LLEGA_P, PISTA_P, [PX, PZ]);
    return {...p, ...c, k: `frente-${Math.floor(c.dist / PASO_P * 8 + 1e-6) % 8 + 1}`};
  }
  if (t >= BAILA_P) { const b = Math.floor((t - BAILA_P) * 2 + 1e-6); return {...p, x: PISTA_P[0], z: PISTA_P[1], k: `baila-${b % 4 + 1}`, u: t - BAILA_P - b / 2}; }
  if (t >= SE_VA) {
    const c = enTramo(t, SE_VA, BAILA_P, [-232, PZ], PISTA_P);
    const i = Math.floor(c.dist / PASO_P * 8 + 1e-6) % 8;
    return {...p, ...c, k: `atras-${i + 1}`, cerca: CERCA[i % 4]};
  }
  const h = HACE_P.reduce((a, q) => (t >= q[0] ? q : a));
  return {...p, k: h[1], x: h[2], u: t - h[0], sy: /pulsera-[4567]/.test(h[1]) ? 0.95 : 1};
};
/** ojos que cuentan: revisa las pulseras una por una y voltea a ver si alguien la mira */
const miraP = (t: number): [number, number] => (t > 16.95 && t < 17.25 ? [-24, 4] : t > 17.25 && t < 17.52 ? [24, 4] : [0, 0]);

/* ------------------------------------------------ tlacuache */
const [T_ENTRA, T_LLEGA, T_CRUZA, T_PASA, T_ADENTRO] = [1.75, 3.25, 13.1, 13.75, 15.5];
const HACE_T: [number, string, V][] = [[T_LLEGA, 'vista-3', -1], [3.45, 'vista-2', -1], [5.5, 'lata-1', -1], [5.7, 'lata-2', -1], [5.95, 'lata-3', -1], [10.75, 'lata-2', -1], [10.95, 'lata-1', -1], [11.7, 'vista-2', -1], [12.95, 'vista-3', -1], [13.62, 'vista-4', -1], [T_ADENTRO, 'vista-2', 1]];
const tlacEn = (t: number): Pose => {
  const p: Pose = {k: '', v: -1, x: TX, z: TZ, u: -1, cerca: 0, sy: 1, inclina: 0};
  const lado = (c: {x: number; z: number; dist: number}): Pose => ({...p, ...c, k: `camina-${Math.floor(c.dist / VUELTA.camina * 8 + 1e-6) % 8 + 1}`});
  if (t < T_LLEGA) return lado(enTramo(t, T_ENTRA, T_LLEGA, [TX + 1570, TZ], [TX, TZ]));
  if (t >= T_CRUZA && t < 13.62) return lado(enTramo(t, T_CRUZA, 13.62, [TX, TZ], [60, 1370]));
  if (t >= T_PASA && t < T_ADENTRO) {
    const c = enTramo(t, T_PASA, T_ADENTRO, [60, 1370], PISTA_T);
    const i = Math.floor(c.dist / VUELTA.atras * 8 + 1e-6) % 8;
    return {...p, ...c, v: 1, k: `atras-${i + 1}`, cerca: CERCA[i % 4]};
  }
  if (t >= DROP_F) { const b = Math.floor((t - DROP_F) * 2 + 1e-6); return {...p, x: PISTA_T[0], z: PISTA_T[1], v: 1, k: `baila-${b % 4 + 1}`, u: t - DROP_F - b / 2}; }
  const h = HACE_T.reduce((a, q) => (t >= q[0] ? q : a));
  const dentro = t >= T_ADENTRO;
  // le jalan la mano para ponerle otra pulsera
  const jala = t > 10 && t < 10.75 ? suave((t - 10) / 0.08) * suave((10.75 - t) / 0.08) : 0;
  const da = t >= 6.25 && t < 10.75;
  return {...p, k: h[1], v: h[2], x: dentro ? PISTA_T[0] : t >= 13.62 ? 60 : TX, z: dentro ? PISTA_T[1] : t >= 13.62 ? 1370 : TZ, u: t - h[0], sy: da ? 1.04 : 1, inclina: -9.4 * jala};
};
/** pulseras de otros festivales: [x, y, hacia dónde va el brazo, medio grueso] en cada dibujo donde se ve la muñeca */
export const MUNECA: Record<string, [number, number, number, number]> = {
  'lata-1': [549, 650, 80, 22], 'lata-2': [612, 571, 3, 27], 'lata-3': [612, 575, 4, 27], 'vista-4': [606, 815, 82, 27],
  'atras-1': [187, 640, 120, 27], 'atras-2': [162, 666, 118, 27], 'atras-3': [199, 672, 97, 27], 'atras-7': [101, 668, 101, 27], 'atras-8': [138, 626, 109, 27],
  'baila-1': [560, 589, 130, 22], 'baila-2': [609, 215, 112, 22], 'baila-3': [635, 592, 108, 22], 'baila-4': [607, 215, 112, 22],
};
const COLOR = ['#ffb52e', '#38d6c4', '#f1e6cf', '#7fc45a', '#ff8a3c'];
const T_PONE = 10.25;
export const pulseras = (k: string, t: number) => {
  const m = MUNECA[k];
  if (!m) return '';
  const l = t >= T_PONE ? [...COLOR, '#ff5fa8'] : COLOR;
  return g(`translate(${m[0]} ${m[1]}) rotate(${m[2]})`, l.map((c, i) => r0(-46 + i * 17, -m[3], 15, m[3] * 2, c, 4.5, 4)).join(''));
};

/* ------------------------------------------------ dibujar a cada quien */
const pon = (c: Cam, p: Pose, e: number, sy: number, d: Dato, cx: number, s: string) => {
  const [X, Y, k] = proy(c, [p.x, 0, p.z]);
  return g(`translate(${n(X)} ${n(Y + p.cerca * k)}) scale(${Math.round(p.v * k * 1e4) / 1e4} ${Math.round(k * 1e4) / 1e4})`, cuerpo(cx, d.y1!, e, sy * p.sy, p.inclina, s));
};
const late = (p: Pose, t: number, on: number) => (p.u < 0 ? 1 : golpe(p.u, t >= on ? 1.2 : 0.7));
const tlac = (c: Cam, t0: number, id: string, src: Src) => {
  const p = tlacEn(t0);
  const [hoja, i] = p.k.split('-');
  const d = D[p.k];
  const t = Math.floor(t0 * 15 + 1e-6) / 15;
  const cierra = parpadea(t, 3) || (t > 4.2 && t < 4.35) || (t > 9.4 && t < 9.55) ? 1 : 0;
  return pon(c, p, TAM[hoja], late(p, t0, DROP_F), d, hoja === 'camina' ? CAB[+i - 1] : d.cx ?? PIES[p.k], imagen(src, `tlacuache/${p.k}`, d) + pulseras(p.k, t0) + ojos(d, `${id}t`, [0, 0], cierra));
};
const pal = (c: Cam, t0: number, id: string, src: Src, mano = false) => {
  const p = palomaEn(t0);
  const d = Q[p.k];
  const t = Math.floor(t0 * 15 + 1e-6) / 15;
  const e = TAMP[p.k.split('-')[0]] ?? 1.266;
  // el bombo ya le mueve el cuerpo aunque se haga la seria; dos golpes al poner la pulsera
  const pica = t0 >= DROP_F && t0 < SE_VA ? 0.025 * Math.pow(1 - ((t0 * 2) % 1), 3) : 0;
  const pega = [10.05, T_PONE].reduce((a, q) => a + (t0 >= q ? 0.05 * Math.exp(-(t0 - q) * 16) : 0), 0);
  const cierra = d.ojos.length > 1 && !(t0 > 6.8 && t0 < 10) ? parpadea(t, 12) : 0;
  let s = imagen(src, `paloma/${p.k}`, d) + ojos(d, `${id}p${mano ? 'm' : ''}`, miraP(t), cierra);
  if (mano) {
    const [x, y] = MANO[p.k];
    // la mano encima de la cadena (o de la muñeca), con el hueco abierto para que se vea lo que agarra
    s = `<clipPath id="${id}mn"><path clip-rule="evenodd" d="M${x - 78} ${y}a78 78 0 1 0 156 0a78 78 0 1 0 -156 0ZM${x - 17} ${y}a17 17 0 1 0 34 0a17 17 0 1 0 -34 0Z"/></clipPath><g clip-path="url(#${id}mn)">${s}</g>`;
  }
  return pon(c, p, e, late(p, t0, BAILA_P) - pica - pega, d, d.cx ?? PIESP[p.k], s);
};

/* ------------------------------------------------ reja, arco y cadena */
const poste = (c: Cam, x: number, z: number, h: number, a: number, col: string) => parado(c, x, 0, z, (w) => r0(-a / 2, -h, a, h, col, w, 6));
const arco = (c: Cam, t: number): string => {
  const on = t >= DROP_F;
  let s = poste(c, -1240, REJA + 20, 1900, 64, '#6a5f96') + poste(c, 350, REJA + 20, 1900, 64, '#6a5f96');
  s += parado(c, -445, 0, REJA + 10, (w) => {
    let o = r0(-890, -2110, 1780, 300, on ? '#ff5fa8' : '#c9577f', w, 26);
    for (let i = 0; i < 12; i++) if (i < 4 || i > 7) o += pol([[-770 + i * 130, -2110 + 300], [-770 + i * 130 + 110, -1810], [-770 + i * 130 + 55, -1730]], ['#ffb52e', '#38b6a6'][i % 2], w);
    for (let i = 0; i < 13; i++) o += foco3(-804 + i * 134, -2076, on ? ['#ffb52e', '#38d6c4', '#f1e6cf'][(i + Math.floor(t * 4)) % 3] : '#ffd98a', w * 1.1);
    return o + `<circle cx="0" cy="-1930" r="98" fill="#f1e6cf" stroke="${TINTA}" stroke-width="${n(w)}"/>` + tr('M-60 -1930Q-40 -1980 -20 -1930T20 -1930T60 -1930', w * 1.5);
  });
  return s;
};
export const reja = (c: Cam): string => [-2740, -1990, 420, 1170, 1920].map((x) => parado(c, x, 0, REJA + 90, (w) => {
  let o = r0(24, -30, 80, 30, '#8f879f', w, 6) + r0(586, -30, 80, 30, '#8f879f', w, 6);
  for (let i = 1; i < 8; i++) o += r0(i * 84 - 9, -520, 18, 440, '#a59cc6', w * 0.8);
  return o + `<rect x="0" y="-540" width="690" height="480" rx="34" fill="none" stroke="${TINTA}" stroke-width="${n(34 + w * 2)}"/><rect x="0" y="-540" width="690" height="480" rx="34" fill="none" stroke="#b9b2cc" stroke-width="34"/>`;
})).join('');
export const posteBajo = (c: Cam, x: number, alto = 352) => parado(c, x, 0, REJA, (w) => `<ellipse cx="0" cy="-8" rx="92" ry="22" fill="#d9a441" stroke="${TINTA}" stroke-width="${n(w)}"/>` + r0(-17, 22 - alto, 34, alto - 30, '#efb93f', w, 6) + `<circle cx="0" cy="${-alto}" r="36" fill="#efb93f" stroke="${TINTA}" stroke-width="${n(w)}"/>`);
/** la cadena mide siempre lo mismo: entre más cerca está la mano, más cuelga; al moverla se mece */
const LARGO = 1480;
const cadena = (c: Cam, t: number) => cadenaCon(c, palomaEn(t), t, [12.25, 12.5, 12.75, 15.2, 15.4, 15.6]);
/** la cadena según lo que hace la paloma; `mueve` = segundos en que la jala */
export const cadenaCon = (c: Cam, p: {k: string; x: number; z: number}, t: number, mueve: number[], fin?: P3): string => {
  const m = p.k.startsWith('cadena') ? MANO[p.k] : undefined;
  const [a, k] = [proy(c, FIJO), proy(c, GANCHO)[2]];
  let b = proy(c, fin ?? GANCHO).slice(0, 2);
  if (m && p.k !== 'cadena-3' && p.k !== 'cadena-7') { const [X, Y, s] = proy(c, [p.x, 0, p.z]); b = [X + (m[0] - Q[p.k].cx!) * TAMP.cadena * s, Y - (PISO_C - m[1]) * TAMP.cadena * s]; }
  const ancho = Math.max(60, Math.abs(b[0] - a[0]) / k);
  const suelta = mueve.reduce((q, x) => (t >= x ? x : q), -9);
  const mece = 34 * Math.exp(-(t - suelta) * 3.5) * Math.sin((t - suelta) * 13);
  const cuelga = Math.min(290, ancho * Math.sqrt(0.375 * Math.max(0.02, LARGO / ancho - 1))) * k;
  const [mx, my] = [(a[0] + b[0]) / 2 + mece * k * 2, Math.max(a[1], b[1]) * 0.5 + Math.min(a[1], b[1]) * 0.5 + cuelga * 2];
  const d = `M${n(a[0])} ${n(a[1])}C${n(mezcla(a[0], mx, 0.6))} ${n(my * 0.72 + a[1] * 0.28)} ${n(mezcla(b[0], mx, 0.6))} ${n(my * 0.72 + b[1] * 0.28)} ${n(b[0])} ${n(b[1])}`;
  const w = ln(k);
  const aro = (q: number[]) => `<circle cx="${n(q[0])}" cy="${n(q[1])}" r="${n(27 * k)}" fill="#efb93f" stroke="${TINTA}" stroke-width="${n(w)}"/>`;
  return tr(d, 46 * k + w * 2) + tr(d, 46 * k, '#d8404f') + aro(a) + aro(b);
};

/* ------------------------------------------------ gente */
const GENTE: [string, number, number, number, number][] = [['alpaca', 1230, 0, 1250, 1.12], ['veterano', 1790, 0, 1200, 1.15], ['abuela', -1130, 0, 2750, 1.1], ['cono', 1120, 0, 2900, 1.1], ['gallo', -1700, 0, 2950, 1.12], ['flamenca', 1720, 0, 3000, 1.1], ['sonidista', MESA.x, TARIMA.y, MESA.z + 380, 1.1]];
const gente = (c: Cam, t0: number, src: Src, id: string): Cosa[] => GENTE.map(([q, x, y, z, e], k) => {
  const t = Math.floor(t0 * 15 + 1e-6) / 15;
  const d = F[q];
  const h = tlacEn(t0);
  const b = (t0 * 2 + k * 0.05) % 1;
  const on = t0 >= DROP_F;
  const sy = on ? 1 - 0.05 * Math.pow(1 - b, 3) + 0.03 * Math.sin(b * Math.PI) : 1 + 0.007 * Math.sin(t * (1.9 + azar(k) * 0.8) + k * 2);
  return {z, s: parado(c, x, y, z, () => `<ellipse cx="0" cy="0" rx="${n(d.w * 0.42)}" ry="24" fill="#120d24" opacity=".5"/>` + g(`scale(${x > h.x ? -1 : 1} 1)`, cuerpo(d.w / 2, d.h - 3, e, sy, on ? 2 * Math.sin(t0 * Math.PI * 2 + k) : 0, imagen(src, q, d) + ojos(d, `${id}${q}`, [cl(Math.abs(h.x - x) / 70, 0, 9), 0], parpadea(t, k + 20)))))};
});

/* ------------------------------------------------ cámara: [llega, tarda, x, z, alto, horizonte] */
const TOMAS: [number, number, number, number, number, number][] = [
  [0, 0, -180, -250, 1180, 760], [2.8, 2.6, 150, -1480, 1150, 720], [5.9, 2.2, 150, -1330, 1130, 725], [7, 0.75, 250, -260, 900, 760], [8.7, 1.7, 262, -200, 900, 765],
  [9.2, 0.45, 130, -900, 1050, 730], [10.1, 0.4, 200, -560, 960, 750], [11.1, 0.6, 60, -1150, 1080, 730], [11.9, 0.55, 0, -500, 900, 780], [12.8, 0.6, -230, -1480, 1160, 720],
  [15.3, 1.9, -130, -1150, 1140, 725], [15.95, 0.5, 0, -620, 1000, 780], [17, 0.6, -140, -760, 1100, 770], [19.9, 2.2, -180, -250, 1180, 760],
];
const camara = (t: number): Cam => {
  let v = TOMAS[0].slice(2);
  for (const [tk, d, ...q] of TOMAS) { const u = d ? suave((t - tk + d) / d) : 1; if (u <= 0) break; v = v.map((a, i) => mezcla(a, q[i], u)); }
  return {x: v[0], z: v[1] + (t >= DROP_F ? 40 * Math.pow(1 - ((t * 2) % 1), 3) : 0), y: v[2], hor: v[3], f: FOCO};
};

export function escenaEntrada(t0: number, id: string, src: Src) {
  const t = cl(t0, 0, DURA_N - 0.001);
  const c = camara(t);
  const on = t >= DROP_F;
  const col = luz(t, DROP_F);
  const lat = on ? Math.pow(1 - ((t * 2) % 1), 2) : 0;
  const [pt, pp] = [tlacEn(t), palomaEn(t)];
  const sombra = (p: Pose, r: number) => { const [X, Y, s] = proy(c, [p.x, 0, p.z]); return `<ellipse cx="${n(X)}" cy="${n(Y + 4 * s)}" rx="${n(r * s)}" ry="${n(30 * s)}" fill="#120d24" opacity=".5"/>`; };
  // mientras le agarra la muñeca, la mano de la paloma va por delante del brazo
  const agarra = t >= 6.25 && t < 10.75;
  const cosas: Cosa[] = [
    {z: 9000, s: escenario(c, t)},
    ...[[-2300, 5200, 0.6], [2250, 5400, -0.5], [-2700, 3600, -0.4], [2700, 3900, 0.7], [-2300, 2100, 0.5], [2500, 2000, -0.6]].map(([x, z, k]) => ({z, s: parado(c, x, 0, z, (w) => palmera(w, k * 2))})),
    ...([[-1950, 2500, '#efb93f', '#d8514a'], [2350, 2700, '#38b6a6', '#f1e6cf']] as [number, number, string, string][]).map(([x, z, a, b]) => ({z, s: parado(c, x, 0, z, (w) => carpa(w, a, b))})),
    {z: 3900, s: bocinas(c, -1230, t) + bocinas(c, 1430, t)},
    {z: MESA.z, s: mesa(c, t)},
    ...gente(c, t, src, id), ...matas(c).filter((q) => q.z > 2700 || q.z < 1000), ...guirnaldas(c, t).filter((q) => q.z > 2400),
    {z: REJA + 90, s: reja(c)},
    {z: REJA + 15, s: arco(c, t)},
    {z: REJA + 1, s: posteBajo(c, GANCHO[0])},
    {z: REJA, s: cadena(c, t) + (pp.k.startsWith('cadena') && MANO[pp.k] ? pal(c, t, id, src, true) : '')},
    {z: pt.z, s: t < T_ENTRA ? '' : sombra(pt, 205) + tlac(c, t, id, src) + (agarra ? pal(c, t, id, src, true) : '')},
    {z: pp.z, s: sombra(pp, 230) + pal(c, t, id, src)},
  ];
  cosas.sort((a, b) => b.z - a.z);
  const rayos = on ? [-1500, -700, 700, 1500].map((x, i) => { const [X, Y, s] = proy(c, [x, 1500, 4900]); const a = 0.55 * Math.sin(t * 1.6 + i * 1.4); const w = 60 * s; const L = 2300; return pol([[X - w, Y], [X + w, Y], [X + w + Math.sin(a) * L + 170, Y - L], [X - w + Math.sin(a) * L - 170, Y - L]], ['#ff5fa8', '#38d6c4', '#ffb52e', '#ff5fa8'][(i + Math.floor(t * 2)) % 4], 0, `opacity="${n(0.3 + 0.2 * lat)}"`); }).join('') : '';
  return cielo(c) + rayos + suelo(c) + (on ? r0(-50, c.hor, 1180, 1500, col, 0, 0, `opacity="${n(0.16 + 0.14 * lat)}"`) : '') + cosas.map((q) => q.s).join('')
    + `<rect x="-20" y="-20" width="1120" height="1960" fill="#6f63c4" opacity="${on ? 0.2 : 0.36}" style="mix-blend-mode:multiply"/>`;
}

/** segundos en que un pie toca el piso y de quién es: los usa el sonido */
export const pasosEntrada = (): [number, 'paloma' | 'tlacuache'][] => {
  const o: [number, 'paloma' | 'tlacuache'][] = [];
  const ant = ['', ''];
  for (let t = 0; t < DURA_N; t += 1 / 240) [palomaEn(t), t < T_ENTRA ? null : tlacEn(t)].forEach((p, i) => {
    if (p && p.k !== ant[i] && /^(atras|camina|frente)-[15]$/.test(p.k)) o.push([Math.round(t * 1000) / 1000, i ? 'tlacuache' : 'paloma']);
    ant[i] = p?.k ?? '';
  });
  return o;
};
