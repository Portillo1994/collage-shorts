/**
 * «Los refranes que se pelean» (Historia MX): el guajolote lo cuenta desde la cama y la abuela siempre le gana.
 * Lugares en px de su pintura (2880×2880, scripts/fondos-refranes.py); personajes de scripts/hojas-refranes.py.
 * El guajolote habla en cualquier postura: cuerpo sin cabeza + la cabeza del elenco puesta en su cuello (`habla`).
 */
import {TINTA, cl, g, golpe, mezcla, n, suave, type Src} from './caricatura';
import {OJOS, azar, foto, r0, serie, techo, toca} from './caricaturaPescado';
import BOCAS from './bocasRefranes.json';
import HOJAS from './hojasRefranes.json';
import VIEJAS from './hojasHistoria.json';

export const DURA_R = 45.5;
interface V {x: number; y: number; k: number}
type Hoja = {w: number; h: number; cx: number; piso: number};
type Juego = 'cama' | 'corre' | 'alas' | 'abuela' | 'quijote' | 'anda';
const M: Record<Juego, Hoja> = {cama: HOJAS['cama-guajolote'], corre: HOJAS['corre-guajolote'], alas: HOJAS['alas-guajolote'], abuela: HOJAS.abuela, quijote: HOJAS.quijote, anda: VIEJAS.guajolote};
const RUTA: Record<Juego, string> = {cama: 'guajolote/cama-', corre: 'guajolote/corre-', alas: 'guajolote/alas-', abuela: 'abuela/', quijote: 'quijote/', anda: 'guajolote/'};
const COSA: Record<string, number[]> = {...HOJAS.cosas, cobija: HOJAS.cosas.cama};
const AZUL = '#7794c6';
const PLUMA = '#54413a';

const lugar = (src: Src, a: string) => foto(src(`assets/refranes/${a}.webp`), 0, 0, 2880, 2880);
/** lo que se ve con la cámara c, sin salirse nunca de la pintura */
const mira = (c: V, s: string) => g(`translate(540 960) scale(${Math.round(c.k * 1e4) / 1e4}) translate(${n(-cl(c.x, 545 / c.k, 2880 - 545 / c.k))} ${n(-cl(c.y, 965 / c.k, 2880 - 965 / c.k))})`, s);
const cosa = (src: Src, a: string, x: number, y: number, e: number, o: {ax?: number; ay?: number; giro?: number; v?: 1 | -1} = {}) => {
  const [w, h] = COSA[a];
  return g(`translate(${n(x)} ${n(y)}) rotate(${n(o.giro ?? 0)}) scale(${n((o.v ?? 1) * e * 1e3) / 1e3} ${n(e * 1e3) / 1e3})`, foto(src(`assets/refranes/${a}.webp`), -w * (o.ax ?? 0.5), -h * (o.ay ?? 1), w, h));
};

/* ------------------------------------------------ personajes */
interface Fig {q: Juego; i: number | string; x: number; y: number; e: number; v?: 1 | -1; tras?: string; sobre?: string; sombra?: number; dsx?: number; sy?: number; giro?: number}
const fig = (src: Src, f: Fig) => {
  const m = M[f.q];
  const sy = f.sy ?? 1;
  return (f.sombra === 0 ? '' : `<ellipse cx="${n(f.x + (f.dsx ?? 0))}" cy="${n(f.y + 4)}" rx="${n((f.sombra ?? 190) * f.e)}" ry="${n(24 * f.e)}" fill="#2a1420" opacity=".28"/>`)
    + g(`translate(${n(f.x)} ${n(f.y)}) rotate(${n(f.giro ?? 0)}) scale(${n((f.v ?? 1) * f.e * (2 - sy) * 1e3) / 1e3} ${n(f.e * sy * 1e3) / 1e3}) translate(${-m.cx} ${-m.piso})`, (f.tras ?? '') + foto(src(`assets/elenco-historia/${RUTA[f.q]}${f.i}.webp`), 0, 0, m.w, m.h) + (f.sobre ?? ''));
};
/** la forma del pico sale de la voz: scripts/refranes.py → bocasRefranes.json, 15 dibujos por segundo */
const boca = (t: number) => (BOCAS[Math.floor(t * 15 + 1e-6)] ?? 'M') as 'M' | 'C' | 'I' | 'E' | 'A' | 'O';
const cabeza = (t: number, de: 'lado' | 'frente') => (de === 'lado' ? {M: 25, C: 25, I: 25, E: 26, A: 27, O: 28} : {M: 7, C: 7, I: 29, E: 30, A: 31, O: 32})[boca(t)];
const PARPADEA = [0.9, 3.05, 6.1, 7.7, 10.45, 13.1, 15.3, 20.2, 21.2, 24.35, 26.9, 29.5, 31.9, 33.3, 41.5, 43.5];
const FUERTE = [0.75, 2.3, 4.6, 5.45, 7.3, 8.55, 9.85, 11.0, 11.95, 13.25, 14.35, 15.85, 20.95, 21.85, 23.2, 23.65, 24.1, 25.4, 26.95, 27.9, 28.5, 29.3, 30.6, 31.0, 31.7, 33.0, 34.6, 35.6, 38.5, 39.4, 40.9, 42.0, 42.45, 42.75, 43.3];
/** un peso de cuerpo en la sílaba fuerte */
const pulso = (t: number) => Math.max(...FUERTE.map((q) => (t < q - 0.07 ? 0 : t < q ? (t - q + 0.07) / 0.07 : 1 - suave((t - q) / 0.25))));
const ladeo = (t: number) => FUERTE.reduce((a, q, k) => a + suave((t - q + 0.07) / 0.14) * (1 - suave((t - q - 0.15) / 0.55)) * 2.2 * (k % 2 ? 1 : -1), 0);
/** dónde va el cuello en cada cuerpo: [x, y, grados] */
const CUELLO: Record<string, number[]> = {'cama-1': [421, 392, 0], 'cama-2': [410, 402, -4], 'cama-3': [386, 398, -8], 'cama-11': [396, 410, 0], 'cama-12': [396, 392, 0], 'cama-7': [400, 588, -74], 'cama-8': [400, 588, -74]};
/** el guajolote habla en la postura que sea: cuerpo sin cabeza y encima la cabeza con el pico que toca */
const habla = (src: Src, t: number, f: Omit<Fig, 'i'> & {i: number; de: 'lado' | 'frente'; cab?: number; encima?: string}) => {
  const k = f.cab ?? cabeza(t, f.de);
  const [x, y, r] = f.q === 'alas' ? [376, 383, 0] : CUELLO[`${f.q}-${f.i}`];
  const lado = f.de === 'lado' ? 386.5 : 383.5;
  const cierra = PARPADEA.some((a) => t >= a && t < a + 0.1);
  const par = cierra ? (OJOS[k] ?? []).map(([x0, y0, x1, y1]) => `<path d="M${x0 - 1} ${y0 - 7}H${x1 + 1}V${y0 + 4}C${x1 - 2} ${y1 - 4} ${x0 + (x1 - x0) * 0.72} ${y1 + 1} ${(x0 + x1) / 2} ${y1 + 1}S${x0 + 2} ${y1 - 4} ${x0 - 1} ${y0 + 4}Z" fill="${AZUL}"/>`).join('') : '';
  const acostado = Math.abs(r) > 60;
  const orilla = acostado ? `<path d="M402 470Q416 496 400 518Q386 540 388 584Q338 600 299 648Q300 666 316 680" fill="none" stroke="${TINTA}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>` : '';   // el ala que tapaba la cabeza dibujada
  const cab = orilla + `<ellipse cx="${x - (acostado ? 6 : 0)}" cy="${y - (acostado ? 0 : 14)}" rx="${acostado ? 30 : 48}" ry="${acostado ? 50 : 24}" fill="${PLUMA}"/>` + g(`translate(${x} ${y}) rotate(${n(r + (acostado ? 0 : 0.9 * ladeo(t)))}) translate(${-lado} -425)`, foto(src(`assets/elenco-historia/guajolote/cab-${k}.webp`), 0, 0, 641, 480) + par);
  return fig(src, {...f, i: `${f.i}-c`, sy: f.sy ?? 1 - (acostado ? 0.02 : 0.04) * pulso(t), giro: f.giro ?? (acostado ? 0 : ladeo(t) * 0.7), sobre: cab + (f.encima ?? '') + (f.sobre ?? '')});
};
/** corre y habla: la quijada se abre debajo del pico dibujado */
const corre = (src: Src, t: number, x: number, y: number, e: number, q: number, sobre = '', giro = 0) => {
  const i = ((Math.floor(q + 1e-6) % 12) + 12) % 12;
  const [x0, , x1, y1] = HOJAS.pico[i];
  const ab = {M: 0, C: 0, I: 12, E: 24, A: 42, O: 32}[boca(t)];
  const quijada = ab ? `<path d="M${x0 + 14} ${y1 - 14}L${x1 - 26} ${y1 - 10}L${x1 - 34} ${y1 + ab}Q${x0 + 40} ${y1 + ab + 12} ${x0 + 14} ${y1 - 14}Z" fill="#4a0d14" stroke="${TINTA}" stroke-width="7" stroke-linejoin="round"/><path d="M${x0 + 12} ${y1 - 4}Q${x0 + 36} ${y1 + ab - 2} ${x1 - 34} ${y1 + ab - 10}L${x1 - 32} ${y1 + ab + 6}Q${x0 + 30} ${y1 + ab + 20} ${x0 + 12} ${y1 - 4}Z" fill="#dfa33a" stroke="${TINTA}" stroke-width="7" stroke-linejoin="round"/>` : '';
  return fig(src, {q: 'corre', i: i + 1, x, y, e, tras: quijada, sobre, giro, sombra: 150, dsx: -giro * 8});
};
const abuela = (src: Src, i: number, x: number, y: number, e: number, v: 1 | -1 = 1, o: Partial<Fig> = {}) => fig(src, {q: 'abuela', i, x, y, e, v, ...o});
/** camina de lado: cuatro dibujos; da un paso cada 0.3 s */
const PASO = [21, 22, 23, 24];
const da = (t: number) => PASO[((Math.floor(t / 0.15) % 4) + 4) % 4];
/** llega y se pasa un poco */
const llega = (u: number) => { const s = cl(u); return 1 - (1 - s) ** 3 + 0.12 * Math.sin(s * Math.PI) * s; };

/* ------------------------------------------------ recámara */
const CAMA = {x: 760, y: 2420, e: 0.82};
const SOBRE = {x: 1490, y: 1893, e: 0.9};   // pies del que está en la cama y altura del colchón
const cama = (src: Src, dentro: string) => { const o = (a: string) => `<g style="filter:brightness(.8) saturate(.95)">${cosa(src, a, CAMA.x, CAMA.y, CAMA.e, {ax: 0})}</g>`; return o('cama') + dentro + o('cobija'); };   // de noche la sábana no gana a la cara
const sombraCama = `<ellipse cx="1445" cy="2418" rx="720" ry="42" fill="#2a1420" opacity=".3"/>`;
const ventana = (id: string, s: string) => `<clipPath id="${id}v"><rect x="287" y="946" width="463" height="498"/></clipPath><g clip-path="url(#${id}v)">${s}</g>`;
/** un cuerpo que se levanta detrás de la cobija: la orilla de la cama lo corta */
const halo = (id: string, x: number, y: number, r: number, color: string, op: number, mezclado = '') => `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${x}" cy="${y}" r="${r}"><stop offset="0" stop-color="${color}" stop-opacity="${n(op * 1e3) / 1e3}"/><stop offset=".45" stop-color="${color}" stop-opacity="${n(op * 450) / 1e3}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient><rect width="2880" height="2880" fill="url(#${id})"${mezclado && ` style="mix-blend-mode:${mezclado}"`}/>`;
/** de noche: el cuarto se apaga hacia las orillas y la vela de la repisa alumbra la cama */
const noche = `<radialGradient id="noche" gradientUnits="userSpaceOnUse" cx="1560" cy="1620" r="1350"><stop offset=".3" stop-color="#0b1236" stop-opacity="0"/><stop offset="1" stop-color="#0b1236" stop-opacity=".62"/></radialGradient><rect width="2880" height="2880" fill="url(#noche)"/>`;
const flama = (t: number) => { const l = Math.sin(t * 9) * Math.sin(t * 5.3); return halo('vela', 1991, 1010, 900, '#ffb04a', 0.5 + 0.05 * l) + `<path d="M1991 ${n(945 - 8 * l)}C${n(2016 + 4 * l)} 985 2012 1026 1991 1028C1970 1026 1966 985 1991 ${n(945 - 8 * l)}Z" fill="#ffc83d" stroke="${TINTA}" stroke-width="6" stroke-linejoin="round"/><path d="M1991 985C2001 1003 1999 1020 1991 1020S1981 1003 1991 985Z" fill="#fff3d6"/>`; };
const cuarto = (src: Src, c: V, t: number, detras: string, dentro: string) => r0(-20, -20, 1120, 1960, '#12506a') + mira(c, lugar(src, 'recamara') + noche + flama(t) + detras + sombraCama + cama(src, dentro) + halo('calor', 1991, 1010, 1100, '#ff9a3b', 0.5, 'soft-light'));
/** quien se esconde detrás de la cama no se ve por debajo de ella */
const tras = (s: string) => `<clipPath id="tras"><rect width="2880" height="2260"/></clipPath><g clip-path="url(#tras)">${s}</g>`;
/** las patas van debajo de la cobija: nada se asoma por arriba de ella */
const tapado = (s: string) => `<clipPath id="tapa"><path d="M0 0H1412V1830H2880V2880H0Z"/></clipPath><g clip-path="url(#tapa)">${s}</g>`;
const enCama = (src: Src, t: number, i: number, o: Partial<Omit<Fig, 'i'>> & {de?: 'lado' | 'frente'; cab?: number} = {}) => tapado(habla(src, t, {q: 'cama', i, de: 'lado', ...SOBRE, sombra: 0, ...o}));
const quieto = (src: Src, i: number, o: Partial<Fig> = {}) => tapado(fig(src, {q: 'cama', i, ...SOBRE, sombra: 0, ...o}));

/* ------------------------------------------------ cocina y venta */
const fuego = (t: number) => { const l = 0.5 + 0.5 * Math.sin(t * 11) * Math.sin(t * 6.1); return halo('fuego', 1360, 1850, 760, '#ffc04a', 0.7 + 0.2 * l, 'soft-light'); };
const vapor = (t: number, x: number, y: number, e = 1) => [0, 1, 2].map((i) => { const s = (t * 0.45 + i * 0.33) % 1; return `<path d="M${n(x + (i - 1) * 70 * e)} ${n(y - 210 * s * e)}q${n(30 * e)} ${n(-40 * e)} 0 ${n(-80 * e)}t0 ${n(-80 * e)}" fill="none" stroke="#fff6e3" stroke-width="${n(13 * e)}" stroke-linecap="round" opacity="${n(0.6 * Math.sin(s * Math.PI))}"/>`; }).join('');
const sol = `<linearGradient id="sol" gradientUnits="userSpaceOnUse" x1="0" y1="1960" x2="0" y2="2650"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".42"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></linearGradient><path d="M176 1960H597L1130 2650H430Z" fill="url(#sol)"/>`;   // entra por la puerta
const cocina = (src: Src, c: V, t: number, s: string) => r0(-20, -20, 1120, 1960, '#cf5f2c') + mira(c, lugar(src, 'cocina') + sol + fuego(t) + vapor(t, 1510, 1330, 0.8) + s + halo('brasa', 1360, 1850, 900, '#ffab4a', 0.5 + 0.15 * Math.sin(t * 11) * Math.sin(t * 6.1), 'soft-light'));
const puerta = (id: string, s: string) => `<clipPath id="${id}p"><path d="M176 872H597V2250H176Z"/></clipPath><g clip-path="url(#${id}p)">${s}</g>`;
/** la noche entra por la ventana de la izquierda y el fondo se apaga hacia el otro lado */
const luna2 = `<linearGradient id="sombraV" x1="0" y1="0" x2="1" y2="0"><stop offset=".35" stop-color="#160c2c" stop-opacity="0"/><stop offset=".85" stop-color="#160c2c" stop-opacity=".5"/></linearGradient><rect width="2880" height="2880" fill="url(#sombraV)"/><linearGradient id="rayo" gradientUnits="userSpaceOnUse" x1="0" y1="1150" x2="0" y2="2880"><stop offset="0" stop-color="#c3d0ff" stop-opacity="0"/><stop offset=".4" stop-color="#c3d0ff" stop-opacity=".16"/><stop offset="1" stop-color="#c3d0ff" stop-opacity=".06"/></linearGradient><path d="M700 1150L760 1750L1230 2880H2130L1000 1150Z" fill="url(#rayo)"/>`;
const venta = (src: Src, c: V, s: string) => r0(-20, -20, 1120, 1960, '#786d98') + mira(c, lugar(src, 'venta') + luna2 + s + halo('claro', 760, 1350, 1300, '#cfdcff', 0.75, 'soft-light'));
const piso = (cx: number, cy: number, rx: number) => `<ellipse cx="${cx + 36}" cy="${cy}" rx="${rx}" ry="${n(18 + rx * 0.04)}" fill="#1c0f24" opacity=".34"/>`;
const dq = (src: Src, i: number) => (i < 3 ? piso(1171, 2303, 125) : i < 7 ? piso(1115, 2303, 135) : '') + (i < 9 ? piso(1590, 2303, 345) : piso(1495, 2303, 440)) + fig(src, {q: 'quijote', i, x: 1900, y: 2310, e: 1.05, sombra: 0});
/** tira de papel con un refrán escrito */
const tira = (x: number, y: number, e: number, giro: number, l: string[], t: number, tam = 50) => {
  const w = Math.max(...l.map((q) => q.length)) * tam * 0.9 + 62;
  const h = l.length * tam * 1.2 + 44;
  const o = 7 * Math.sin(t * 5);
  return g(`translate(${n(x)} ${n(y)}) rotate(${n(giro + 1.5 * Math.sin(t * 3))}) scale(${n(e * 1e3) / 1e3})`, `<path d="M${n(-w / 2)} ${n(-h / 2 + o)}Q${n(-w / 4)} ${n(-h / 2 - 12 + o)} 0 ${n(-h / 2)}T${n(w / 2)} ${n(-h / 2 - o)}V${n(h / 2 - o)}Q${n(w / 4)} ${n(h / 2 + 12 - o)} 0 ${n(h / 2)}T${n(-w / 2)} ${n(h / 2 + o)}Z" fill="#fff3d6" stroke="${TINTA}" stroke-width="7" stroke-linejoin="round"/>`
    + l.map((q, i) => `<text y="${n((i - (l.length - 1) / 2) * tam * 1.2 + tam * 0.35)}" font-family="Unbounded, Inter, sans-serif" font-weight="800" font-size="${tam}" text-anchor="middle" fill="#a8362a">${q}</text>`).join(''));
};
const olla = (src: Src, t: number, x: number, y: number, e: number, sale = '') => `<ellipse cx="${x}" cy="${y + 4}" rx="${n(230 * e)}" ry="26" fill="#2a1420" opacity=".3"/>` + cosa(src, 'banco', x, y, e * 0.95) + sale + ollaSola(src, x, y - 470 * e, e);
/** la olla sin tapa: la boca se dibuja en código */
const ollaSola = (src: Src, x: number, y: number, e: number) => `<clipPath id="ol${n(x)}"><path d="M-400 -412H-232A232 52 0 0 0 232 -412H400V20H-400Z"/></clipPath>` + g(`translate(${n(x)} ${n(y)}) scale(${n(e * 1e3) / 1e3})`, `<g clip-path="url(#ol${n(x)})">${foto(src('assets/refranes/olla.webp'), -284, -606, 568, 606)}</g><path d="M-236 -412A236 54 0 0 0 236 -412" fill="none" stroke="${TINTA}" stroke-width="9"/>`);
const bocaOlla = (x: number, y: number, e: number) => `<ellipse cx="${n(x)}" cy="${n(y - 412 * e)}" rx="${n(236 * e)}" ry="${n(56 * e)}" fill="#5a2415" stroke="${TINTA}" stroke-width="${n(8 * e)}"/>`;

/** bufanda enrollada: `v` vueltas; de la cuarta en adelante le tapa el pico y solo se abulta cuando habla */
const bufanda = (t: number, v: number) => {
  const ab = {M: 0, C: 2, I: 6, E: 12, A: 22, O: 16}[boca(t)];
  const aro = (i: number) => {
    const s = suave(cl(v - i));
    if (s <= 0) return '';
    const y = 372 - i * 46;
    const w = [72, 70, 74, 92, 108][i];
    const b = i >= 3 ? ab * (i === 3 ? 1 : 0.7) : 0;
    const d = (i % 2 ? 1 : -1) * 7;
    return g(`translate(380 ${n(y)}) scale(${n(mezcla(0.5, 1, s))} ${n(mezcla(0.35, 1, s))})`, `<path d="M${-w} ${-22 + d}Q0 ${n(4 + b * 0.5)} ${w} ${-22 - d}Q${w + 14} ${-d} ${w} ${24 - d}Q0 ${n(50 + b)} ${-w} ${24 + d}Q${-w - 14} ${d} ${-w} ${-22 + d}Z" fill="${i % 2 ? '#3f8a5c' : '#4f9c6b'}" stroke="${TINTA}" stroke-width="7" stroke-linejoin="round"/>`);
  };
  const cae = v > 0.4 ? g(`translate(322 384) rotate(${n(9 + 5 * Math.sin(t * 4))})`, `<path d="M-26 0H30L26 190H-30Z" fill="#3f8a5c" stroke="${TINTA}" stroke-width="7" stroke-linejoin="round"/>` + [-24, -8, 8, 22].map((x) => `<path d="M${x - 3} 190V226" stroke="${TINTA}" stroke-width="15" stroke-linecap="round"/><path d="M${x - 3} 188V225" stroke="#3f8a5c" stroke-width="7" stroke-linecap="round"/>`).join('')) : '';
  return cae + [0, 1, 2, 3, 4].map(aro).join('');
};

/* ------------------------------------------------ el río */
const rio = (src: Src, t: number, u: number, gente: (x: number, y: number) => string) => {
  const ondas = Array.from({length: 26}, (_, i) => {
    const y = 960 + (i * 197) % 960;
    const p = mezcla(0.5, 1.7, (y - 960) / 960);
    const x = (((i * 331 + 620 * p * t) % 1500) + 1500) % 1500 - 260;
    return `<path d="M${n(x)} ${y}q${n(34 * p)} ${n(-16 * p)} ${n(68 * p)} 0t${n(68 * p)} 0t${n(68 * p)} 0" fill="none" stroke="#a9dce2" stroke-width="${n(8 * p)}" stroke-linecap="round" opacity=".85"/>`;
  }).join('');
  const tul = (i: number, y: number, e: number, v: number) => { const x = (((i * 520 - v * t) % 1560) + 1560) % 1560 - 260; const [w, h] = VIEJAS.cosas.tules; return foto(src('assets/pescado/tules.webp'), x - w * e / 2, y - h * e, w * e, h * e); };
  const lejos = (q: string) => g(`translate(640 1500) scale(${n((1 + (z - 1) * 0.25) * 1e3) / 1e3}) translate(-640 -1500)`, q);
  const z = 1 + 0.03 * u + 0.13 * suave((t - 35.5) / 0.4);
  const cerro = `<path d="M-20 700Q90 520 230 610T520 500T830 590T1100 480V1000H-20Z" fill="#3a7699" stroke="${TINTA}" stroke-width="6"/>`;
  const matas = Array.from({length: 15}, (_, i) => `<path d="M${i * 82 - 60} 925q-6 -62 42 -66q22 -46 64 -16q48 -6 42 82Z" fill="${i % 2 ? '#2f6b45' : '#3a7a4b'}" stroke="${TINTA}" stroke-width="6" stroke-linejoin="round"/>`).join('');
  const luna = `<circle cx="905" cy="490" r="62" fill="#f4e6bd" stroke="${TINTA}" stroke-width="7"/><path d="M800 1010H1010M835 1046H985M865 1084H955" stroke="#f4e6bd" stroke-width="11" stroke-linecap="round" opacity=".55"/>`;
  return r0(-20, -20, 1120, 1960, '#2b6c93') + lejos(luna.slice(0, luna.indexOf('<path')) + cerro + `<path d="M-20 760Q160 560 360 690T760 600T1100 720V1000H-20Z" fill="#215072" stroke="${TINTA}" stroke-width="7"/>`) + g(`translate(640 1500) scale(${n(z * 1e3) / 1e3}) translate(-640 -1500)`, '' + matas
    + `<path d="M-20 905Q300 870 560 898T1100 890V1010H-20Z" fill="#4f8a47" stroke="${TINTA}" stroke-width="7"/>` + [0, 1, 2].map((i) => tul(i, 985, 0.42, 260)).join('')
    + `<path d="M-20 972Q260 956 540 974T1100 964V1960H-20Z" fill="#2f93a6" stroke="${TINTA}" stroke-width="7"/>` + luna.slice(luna.indexOf('<path')) + ondas + gente(540 + 60 * (u - 0.5), 0) + [0, 1, 2].map((i) => `<g style="filter:blur(4px) brightness(.6)">${tul(i + 0.4, 2310, 0.8, 1150)}</g>`).join(''));
};
const agua = (x: number, y: number, w: number, t: number) => `<path d="M${n(x - w)} ${n(y)}${Array.from({length: 8}, (_, i) => `q${n(w / 8)} ${n((i % 2 ? 16 : -16) * Math.sin(t * 5 + i))} ${n(w / 4)} 0`).join('')}" fill="none" stroke="#dff8f8" stroke-width="16" stroke-linecap="round"/>`;

/* ------------------------------------------------ tomas */
const atras = (src: Src, t: number, f: Parameters<typeof habla>[2]) => `<clipPath id="petate"><rect width="2880" height="2165"/></clipPath><g clip-path="url(#petate)">${habla(src, t, {...f, sombra: 0})}</g>`;
interface Toma {t: number; /** cuánto se oscurece arriba */ te?: number; a: V; b: V; /** avance de la cámara en el segundo t, si no es parejo */ va?: (t: number) => number; hace: (c: V, t: number, u: number, id: string, src: Src) => string}
const ATRAS = {x: 1830, y: 2215, e: 0.8, v: -1 as const};   // cuenta desde atrás del petate
const TOMAS: Toma[] = [
  // 1. al que madruga
  {t: 0, te: 0.64, va: (t) => 0.2 * cl(t / 0.5) + 0.65 * suave((t - 0.46) / 0.26) + 0.15 * cl((t - 0.72) / 0.7), a: {x: 1235, y: 1600, k: 1.26}, b: {x: 1245, y: 1565, k: 1.56}, hace: (c, t, _u, _id, src) => cuarto(src, c, t, '', enCama(src, t, 1))},
  {t: 1.42, te: 0.64, a: {x: 1600, y: 1560, k: 0.8}, b: {x: 1590, y: 1550, k: 0.85}, hace: (c, t, _u, _id, src) => {
    const s = suave((t - 1.42) / 0.5);
    const i = t < 1.9 ? da(t) : serie(t, [[1.9, '1 2 3 4 5', 14], [2.55, '6', 1], [2.75, '5', 1], [3.3, '6 5', 6]]);
    return cuarto(src, c, t, abuela(src, i, mezcla(2330, 1950, s), 2080, 0.98), t < 2.75 ? enCama(src, t, 12) : enCama(src, t, 12, {de: 'frente', cab: 7}));
  }},
  // 2. no por mucho madrugar
  {t: 3.6, te: 0.64, va: (t) => 0.9 * suave((t - 3.64) / 0.34) + 0.1 * cl((t - 3.98) / 1.1), a: {x: 1230, y: 1590, k: 1.24}, b: {x: 890, y: 1540, k: 0.97}, hace: (c, t, _u, id, src) => {
    const s = llega((t - 3.66) / 0.28);
    const ab = abuela(src, serie(t, [[3.6, '15', 1], [3.95, '19', 1], [4.25, '20 20 19', 11], [4.75, '20 20 19', 11]]), 560, 1640 + 620 * (1 - s), 0.92, -1, {sombra: 0});
    return cuarto(src, c, t, ventana(id, ab), t < 4.86 ? enCama(src, t, 2) : quieto(src, serie(t, [[4.86, '3 4 5', 15]])));
  }},
  {t: 5.08, te: 0.64, a: {x: 1110, y: 1690, k: 1.26}, b: {x: 1090, y: 1700, k: 1.38}, hace: (c, t, _u, _id, src) => {
    const b = t < 5.3 ? 1 - 0.1 * Math.exp(-(t - 5.08) * 12) * Math.cos((t - 5.08) * 26) : undefined;
    return cuarto(src, c, t, '', t < 6.42 ? enCama(src, t, 7, {sy: b}) : quieto(src, serie(t, [[6.42, '8 9', 12]])));
  }},
  {t: 6.9, te: 0.64, a: {x: 1235, y: 1560, k: 1.5}, b: {x: 1235, y: 1555, k: 1.62}, hace: (c, t, _u, _id, src) => cuarto(src, c, t, '', t < 7.02 ? quieto(src, serie(t, [[6.85, '10 11', 12]])) : t < 7.8 ? enCama(src, t, 12) : quieto(src, 12))},
  // 3. ¿me levanto o no me levanto?
  {t: 8.05, te: 0.64, a: {x: 1290, y: 1500, k: 1.02}, b: {x: 1290, y: 1540, k: 1.08}, hace: (c, t, _u, _id, src) => {
    if (t < 8.98) {   // de pie sobre la cama, detrás de la cobija
      const s = llega((t - 8.1) / 0.3);
      return cuarto(src, c, t, '', habla(src, t, {q: 'alas', i: serie(t, [[8.05, '2 3 4', 12], [8.5, '5', 1], [8.8, '6 3', 12]]), de: 'lado', x: 1400, y: 2210 - 190 * s, e: 0.9, sombra: 0}));
    }
    return cuarto(src, c, t, '', t < 9.18 ? quieto(src, serie(t, [[8.98, '4 5 6', 15]])) : t < 10.05 ? enCama(src, t, 7) : quieto(src, serie(t, [[10.05, '7 8', 8]])));
  }},
  // 4. los dos me los dijo mi abuela
  {t: 10.4, te: 0.64, va: (t) => 0.14 * cl((t - 10.4) / 1.2) + 0.76 * suave((t - 11.58) / 0.36) + 0.1 * cl((t - 11.94) / 0.36), a: {x: 1480, y: 1610, k: 0.98}, b: {x: 1490, y: 1600, k: 1.12}, hace: (c, t, _u, _id, src) => {
    const s = llega((t - 11.05) / 0.3);
    return cuarto(src, c, t, tras(abuela(src, serie(t, [[10.4, '15', 1], [11.55, '16', 1], [11.95, '17 16', 9]]), 1760, 2120 + 760 * (1 - s), 0.98, 1, {sombra: 0})), enCama(src, t, 12));
  }},
  {t: 12.3, te: 0.64, a: {x: 1400, y: 1560, k: 1.24}, b: {x: 1420, y: 1550, k: 1.36}, hace: (c, t, _u, _id, src) => {
    const s = llega((t - 12.45) / 0.3);
    return cuarto(src, c, t, abuela(src, serie(t, [[12.3, '15 14 13', 8], [13.1, '14 16', 10], [13.4, '17 16', 9]]), mezcla(1740, 1660, s), 2040, 0.98, 1, {sombra: 0}), t < 13.45 ? enCama(src, t, 12) : quieto(src, 11));
  }},
  // 5. don Quijote y Sancho
  {t: 13.75, te: 0.64, a: {x: 1540, y: 1650, k: 0.82}, b: {x: 1530, y: 1690, k: 0.9}, hace: (c, t, _u, _id, src) => venta(src, c, atras(src, t, {q: 'alas', i: serie(t, [[13.75, '9', 1], [15.1, '3 4', 8], [15.95, '1', 1]]), de: 'lado', ...ATRAS})
    + dq(src, serie(t, [[13.75, '1', 1], [14.95, '2', 1], [15.35, '3', 1]])))},
  {t: 16.2, te: 0.64, a: {x: 1425, y: 1750, k: 0.82}, b: {x: 1425, y: 1760, k: 0.86}, hace: (c, t, _u, _id, src) => venta(src, c, atras(src, t, {q: 'alas', i: serie(t, [[16.2, '7', 1], [17.3, '8', 1]]), de: 'lado', ...ATRAS})
    + dq(src, serie(t, [[16.2, '3', 1], [16.5, '4', 1], [17.0, '5', 1], [17.25, '6 6 5 6 6 5 6', 9]])))},
  {t: 17.85, te: 0.64, a: {x: 1490, y: 1770, k: 0.96}, b: {x: 1560, y: 1850, k: 1.14}, hace: (c, t, _u, _id, src) => {
    const i = serie(t, [[17.85, '7', 1], [18.2, '8', 1], [18.42, '9', 1], [18.6, '10', 1], [19.1, '11', 1], [19.35, '12', 1], [19.7, '13', 1]]);
    const b = t > 18.42 ? 14 * Math.exp(-(t - 18.42) * 9) * Math.cos((t - 18.42) * 34) : 0;
    return venta(src, {...c, y: c.y + b}, atras(src, t, {q: 'alas', i: serie(t, [[17.85, '10', 1], [18.5, '1', 1], [19.3, '9', 1]]), de: 'lado', ...ATRAS}) + dq(src, i));
  }},
  {t: 20.25, te: 0.64, a: {x: 1590, y: 1960, k: 1.18}, b: {x: 1595, y: 1950, k: 1.28}, hace: (c, t, _u, _id, src) => venta(src, c, piso(1595, 2184, 400) + fig(src, {q: 'quijote', i: serie(t, [[20.25, '13', 1], [20.75, '14', 1], [21.1, '15 16', 6]]), x: 1960, y: 2190, e: 0.95, sombra: 0})
    + habla(src, t, {q: 'alas', i: serie(t, [[20.25, '1 2 3 4 5', 12], [21.15, '6 3 2 1', 13]]), de: 'frente', x: 1440, y: 2640, e: 0.94}))},
  // 6. qué es un refrán
  {t: 21.45, te: 0.68, a: {x: 1480, y: 1800, k: 0.84}, b: {x: 1480, y: 1790, k: 0.9}, hace: (c, t, _u, _id, src) => cocina(src, c, t, abuela(src, serie(t, [[21.45, '19 20', 6], [21.8, '19 20', 6], [22.15, '19', 1]]), 1850, 2330, 0.96)
    + habla(src, t, {q: 'alas', i: serie(t, [[21.45, '1 2 9', 12], [21.95, '4', 1]]), de: 'frente', x: 1180, y: 2430, e: 0.94}))},
  {t: 22.4, te: 0.68, a: {x: 1230, y: 1930, k: 1.16}, b: {x: 1215, y: 1920, k: 1.3}, hace: (c, t, _u, _id, src) => cocina(src, c, t, habla(src, t, {q: 'alas', i: serie(t, [[22.4, '7', 1], [23.3, '8 7 8 7 8 7', 7], [24.2, '11', 1]]), de: 'frente', x: 1180, y: 2430, e: 0.94}))},
  {t: 24.5, te: 0.68, va: (t) => 0.15 * cl((t - 24.5) / 0.3) + 0.6 * suave((t - 24.74) / 0.45) + 0.25 * cl((t - 25.1) / 0.92), a: {x: 1490, y: 1960, k: 1.0}, b: {x: 1490, y: 1760, k: 0.9}, hace: (c, t, _u, _id, src) => {
    const s = llega((t - 24.78) / 0.35);
    const [X, Y, E] = [1480, 2400, 0.72];
    const papel = bocaOlla(X, Y - 470 * E, E) + (t > 24.78 ? tira(X, mezcla(1830, 1530, s), mezcla(0.5, 1.1, s), -4, ['QUIEN CALLA,', 'OTORGA'], t, 48) : '');
    return cocina(src, c, t, habla(src, t, {q: 'alas', i: serie(t, [[24.5, '1', 1], [24.85, '9', 1]]), de: 'lado', x: 1130, y: 2450, e: 0.94})
      + abuela(src, serie(t, [[24.5, '11 7', 10], [24.85, '9', 1], [25.5, '10 9', 6]]), 1900, 2420, 0.98) + olla(src, t, X, Y, E, papel));
  }},
  {t: 26.02, te: 0.68, a: {x: 1740, y: 1940, k: 1.06}, b: {x: 1760, y: 1930, k: 1.18}, hace: (c, t, _u, _id, src) => cocina(src, c, t, habla(src, t, {q: 'alas', i: 10, de: 'lado', x: 1500, y: 2450, e: 0.94})
    + abuela(src, serie(t, [[26.02, '15', 1], [26.3, '16', 1], [26.75, '17', 1], [26.9, '16', 1], [27.15, '18', 1]]), 1960, 2440, 1.02) + olla(src, t, 1260, 2690, 0.86, bocaOlla(1260, 2690 - 470 * 0.86, 0.86)))},
  {t: 27.55, te: 0.68, a: {x: 1500, y: 1790, k: 0.88}, b: {x: 1500, y: 1780, k: 0.94}, hace: (c, t, _u, id, src) => {
    const [X, Y, E] = [1500, 2420, 0.7];
    const [m, m2] = [suave((t - 28.76) / 0.3), suave((t - 29.1) / 0.28)];
    const [p, q] = [llega((t - 27.85) / 0.35), llega((t - 28.45) / 0.35)];
    const sube = (s: number, x: number, y: number, r: number, l: string[]) => (s > 0 ? tira(mezcla(X, x, s), mezcla(1850, y, s), mezcla(0.5, 0.95, s) * (1 - 0.14 * m), r * s, l, t, 44) : '');
    const papeles = sube(q, mezcla(1740, 1735, m2) - 60 * Math.sin(m2 * Math.PI), mezcla(1560, 1996, m2), 6, ['NO POR MUCHO', 'MADRUGAR…']) + sube(p, mezcla(1265, 1345, m) + 130 * Math.sin(m * Math.PI), mezcla(1470, 1900, m), -7, ['AL QUE', 'MADRUGA…']);
    const el = habla(src, t, {q: 'alas', i: serie(t, [[27.55, '9', 1], [28.1, '4 5', 10], [28.76, '9', 1]]), de: 'lado', x: 1110, y: 2450, e: 0.94});
    const ella = abuela(src, serie(t, [[27.55, '3', 1], [28.5, '4 5', 10], [29.35, '6', 1]]), 1900, 2420, 0.98);
    // la mano de él va encima de su papel; la de ella, delante de la olla y debajo del suyo
    const mano = (k: string, d: string, q: string) => `<clipPath id="${id}${k}"><path d="${d}"/></clipPath><g clip-path="url(#${id}${k})">${q}</g>`;
    return cocina(src, c, t, el + ella + olla(src, t, X, Y, E, bocaOlla(X, Y - 470 * E, E) + (m > 0 ? '' : papeles))
      + (m2 > 0.6 ? mano('e', 'M1550 1950H1700L1725 2015L1745 2070L1690 2115H1550Z', ella) : '')
      + (m > 0 ? papeles : '') + (m > 0.9 ? mano('d', 'M1240 1990L1290 1945H1380V2060H1240Z', el) : ''));
  }},
  {t: 29.75, te: 0.68, va: (t) => 0.25 * cl((t - 29.75) / 1.7) + 0.68 * suave((t - 31.4) / 0.27) + 0.07 * cl((t - 31.78) / 0.56), a: {x: 1490, y: 1900, k: 0.98}, b: {x: 1740, y: 1930, k: 1.5}, hace: (c, t, _u, _id, src) => cocina(src, c, t, habla(src, t, {q: 'alas', i: serie(t, [[29.75, '1', 1], [30.4, '9', 1], [31.3, '3 4', 10], [31.95, '11', 1]]), de: 'lado', x: 1230, y: 2400, e: 0.9})
    + abuela(src, serie(t, [[29.75, '15', 1], [30.5, '16', 1], [31.15, '17', 1], [31.27, '16', 1], [31.75, '18', 1]]), 1760, 2560, 1.12))},
  // 7. ¿llegas tarde?
  {t: 32.34, te: 0.68, a: {x: 690, y: 1680, k: 0.86}, b: {x: 740, y: 1700, k: 0.9}, hace: (c, t, _u, id, src) => {
    const a = Math.max(0, t - 33.2);
    const quien = t < 33.2 ? habla(src, t, {q: 'alas', i: 1, de: 'lado', x: mezcla(150, 300, llega((t - 32.38) / 0.3)), y: 1990, e: 0.84}) : fig(src, {q: 'anda', i: 19 + (Math.floor(a * 14) % 6), x: 300 + 750 * a, y: 2010 + 420 * a, e: 0.84, v: -1});
    return cocina(src, c, t, (a < 0.06 ? puerta(id, quien) : quien) + abuela(src, 20 - (t > 33.0 ? 5 : Math.floor(t * 6) % 2), 1150, 2330, 0.96));
  }},
  {t: 33.47, te: 0.68, a: {x: 1060, y: 1830, k: 1.08}, b: {x: 1060, y: 1820, k: 1.16}, hace: (c, t, _u, _id, src) => cocina(src, c, t, habla(src, t, {q: 'alas', i: 6, de: 'lado', x: 860, y: 2330, e: 0.9})
    + abuela(src, serie(t, [[33.47, '3 4 5', 12], [34.2, '6', 1]]), 1330, 2330, 1.02))},
  {t: 34.52, te: 0.2, a: {x: 0, y: 0, k: 1}, b: {x: 0, y: 0, k: 1}, hace: (_c, t, u, id, src) => rio(src, t, u, (x) => {
    const m = 16 * Math.sin(t * 3.1);
    const moja = (y: number, k: string, s: string) => `<clipPath id="${id}${k}"><rect x="-200" y="0" width="1500" height="${n(y)}"/></clipPath><g clip-path="url(#${id}${k})">${s}</g>`;
    const c = g(`translate(${n(x + 20)} ${n(1260 + m)}) rotate(${n(3 * Math.sin(t * 2.6 + 1))}) scale(.7) translate(-1445 -2230)`, cama(src, enCama(src, t, 12)));
    const [X, Y] = [600 + 110 * u, (u < 0 ? 1500 : 1700) +   /* en la portada sube para caber en el recorte 3:4 */ 20 * Math.sin(t * 3.6 + 2)];
    return moja(1290 + m, 'b', c) + agua(x, 1290 + m, 520, t) + moja(Y - 26, 'c', cosa(src, 'camaron', X, Y, 0.85, {giro: 5 * Math.sin(t * 3 + 1)})) + agua(X, Y - 26, 300, t + 1);
  })},
  // 8. ¿llegas corriendo?
  {t: 36.35, te: 0.68, a: {x: 700, y: 1760, k: 0.84}, b: {x: 1190, y: 1800, k: 0.92}, hace: (c, t, _u, id, src) => {
    const s = cl((t - 36.35) / 1.36);
    const a = 1 - (1 - s) ** 1.7;
    const x = mezcla(-120, 880, a);
    const f = suave((t - 37.3) / 0.3);   // clava las patas y se echa para atrás
    const el = corre(src, t, x, mezcla(1985, 2400, a) + 24 * f, mezcla(0.84, 1, a), t > 37.36 ? 19 : a * 20, '', -11 * f)
      + (f > 0 ? [0, 1, 2].map((i) => `<circle cx="${n(x + 70 + 46 * i + 60 * f)}" cy="${n(mezcla(1985, 2400, a) - 14 - 26 * f * (i % 2))}" r="${n((20 + 9 * i) * (0.5 + 0.5 * f))}" fill="#f0c79a" opacity="${n(0.8 - 0.45 * f)}"/>`).join('') : '');
    return cocina(src, c, t, (x < 290 ? puerta(id, el) : el)
      + abuela(src, serie(t, [[36.35, '15', 1], [37.1, '2 3 4 5', 12]]), 1600, 2400, 1.0));
  }},
  {t: 37.72, te: 0.68, a: {x: 1230, y: 1900, k: 1.1}, b: {x: 1220, y: 1890, k: 1.22}, hace: (c, t, _u, _id, src) => {
    const v = cl((t - 38.0) / 1.7) * 3;
    // la tela va de la mano de ella al cuello y se acorta con cada vuelta
    const [X, Y] = [1330 + 16 * Math.sin(t * 7), 2150 + 22 * Math.cos(t * 7)];
    const pon = suave((t - 37.84) / 0.18);
    const [x, y] = [mezcla(X - 20, 1112, pon), mezcla(Y, 1918, pon) - 44 * Math.max(0, v - 0.6)];
    const d = `M${n(x)} ${n(y)}Q${n((x + X) / 2)} ${n((y + Y) / 2 + 110 - 25 * v)} ${n(X + 60)} ${n(Y)}`;
    const tela = t < 37.84 ? '' : `<path d="${d}" fill="none" stroke="${TINTA}" stroke-width="58"/><path d="${d}" fill="none" stroke="#3f8a5c" stroke-width="45"/>`;
    return cocina(src, c, t, habla(src, t, {q: 'alas', i: serie(t, [[37.72, '5 4 3 2 1', 12]]), de: 'lado', x: 1080, y: 2440, e: 0.96, ...(t < 37.94 ? {sy: 0.86 + 0.14 * llega((t - 37.72) / 0.22), giro: 9 * (1 - suave((t - 37.72) / 0.22))} : {}), encima: g('translate(364 927) scale(1.0417) translate(-1080 -2440)', tela) + bufanda(t, v)})
      + abuela(src, serie(t, [[37.72, '7 8 9 10 7 8 9 10 7 8 9 10 7 8 9 10 7 8 9 10', 9]]), 1560, 2420, 1.0));
  }},
  {t: 40.05, te: 0.68, a: {x: 1290, y: 1790, k: 1.42}, b: {x: 1290, y: 1785, k: 1.5}, hace: (c, t, _u, _id, src) => cocina(src, c, t, abuela(src, serie(t, [[40.05, '19 20', 6], [40.6, '16', 1], [41.2, '18', 1]]), 1480, 2420, 1.0)
    + habla(src, t, {q: 'alas', i: 11, de: 'frente', x: 1080, y: 2440, e: 0.96, encima: bufanda(t, 3 + 2 * cl((t - 40.0) / 0.35))}))},
  // 9. la pregunta
  {t: 41.6, te: 0.64, a: {x: 1440, y: 1560, k: 1.16}, b: {x: 1480, y: 1550, k: 1.32}, hace: (c, t, _u, _id, src) => {
    const s = suave((t - 42.5) / 1.1);
    return cuarto(src, c, t, tras(abuela(src, t < 43.4 ? 16 : 18, 1660, 2120 + 640 * (1 - s), 0.98, 1, {sombra: 0})), habla(src, t, {q: 'alas', i: serie(t, [[41.6, '1', 1], [41.8, '12', 1]]), de: 'frente', x: 1380, y: 2080, e: 0.92, sombra: 0}));
  }},
  {t: 43.75, te: 0.64, va: (t) => suave((t - 44.45) / 0.95), a: {x: 1400, y: 1590, k: 1.0}, b: {x: 1235, y: 1600, k: 1.26}, hace: (c, t, _u, _id, src) => {
    const s = suave((t - 44.55) / 0.3);
    return cuarto(src, c, t, tras(abuela(src, serie(t, [[43.75, '15', 1], [44.0, '5', 1], [44.3, '6', 1]]), 1800, 2120 + 760 * s, 0.98, 1, {sombra: 0})), t < 45.1 ? quieto(src, serie(t, [[43.75, '11', 1], [44.15, '4 5 6 7', 13], [44.75, '8 9 10 12', 11]])) : enCama(src, t, 1));
  }},
];

/** portadas (`"t0": 100` en su capa): la misma toma con la cámara más arriba, para que el titular no tape caras */
const PORTADA: Record<number, V> = {12.3: {x: 1415, y: 1465, k: 1.24}, 40.05: {x: 1270, y: 1690, k: 1.2}};
export function escenaRefranes(tv: number, id: string, src: Src): string {
  if (tv >= 100) {
    const t = tv - 100;
    const q = TOMAS.filter((a) => a.t <= t).pop() ?? TOMAS[0];
    const s = q.hace(PORTADA[q.t] ?? q.a, t, -0.1, id, src);
    return PORTADA[q.t] ? s : r0(0, 0, 1080, 400, '#2b6c93') + g('translate(0 165)', s);
  }
  const t = cl(tv, 0, DURA_R - 0.001);
  const i = TOMAS.reduce((a, q, k) => (t >= q.t - 1e-6 ? k : a), 0);
  const q = TOMAS[i];
  const u = cl((t - q.t) / ((TOMAS[i + 1]?.t ?? DURA_R) - q.t));
  const w = q.va ? q.va(t) : mezcla(u, suave(u), 0.5);
  return q.hace({x: mezcla(q.a.x, q.b.x, w), y: mezcla(q.a.y, q.b.y, w), k: mezcla(q.a.k, q.b.k, w)}, t, u, id, src) + techo(id, q.te ?? 0.34);
}
