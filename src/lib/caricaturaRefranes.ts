/**
 * «Los refranes que se pelean» (Historia MX): los refranes les pasan a una marchanta que vende naranjas y a su gente.
 * El guajolote cuenta y sale solo en tres momentos: con su abuela (10.5), cuando ella lo calla (29.85) y en la pregunta (40.15).
 * Lugares en px de su pintura: recámara, cocina y venta 2880×2880 (scripts/fondos-refranes.py); mercado 3840×2160 sin cielo (scripts/hojas-mercado.py).
 */
import {TINTA, cl, g, mezcla, n, suave, type Src} from './caricatura';
import {OJOS, foto, r0, serie, techo} from './caricaturaPescado';
import BOCAS from './bocasRefranes.json';
import HOJAS from './hojasRefranes.json';
import MERCA from './hojasMercado.json';
import FLUIDO from './fluidoMarchanta.json';
import VIEJAS from './hojasHistoria.json';

export const DURA_R = 45.5;
interface V {x: number; y: number; k: number}
type Hoja = {w: number; h: number; cx: number; piso: number};
const M = {
  alas: HOJAS['alas-guajolote'], ve: VIEJAS.guajolote, abuela: HOJAS.abuela, quijote: HOJAS.quijote,
  anda: MERCA.anda, puesto: MERCA.puesto, noche: MERCA.noche, cama: MERCA.cama, quema: MERCA.quema, corre: MERCA.corre, cae: MERCA.cae, sienta: MERCA.sienta, para: MERCA.para,
  fcorre: FLUIDO.corre, fcae: FLUIDO.cae, fsienta: FLUIDO.sienta,
  solo: MERCA.solo, dos: MERCA.dos, pesca: MERCA.pesca, camaron: MERCA.camaron, senora: MERCA.senora, senor: MERCA.senor,
} satisfies Record<string, Hoja>;
type Juego = keyof typeof M;
const RUTA: Record<Juego, string> = {alas: 'guajolote/alas-', ve: 'guajolote/', abuela: 'abuela/', quijote: 'quijote/',
  ...Object.fromEntries(['anda', 'puesto', 'noche', 'cama', 'quema', 'corre', 'cae', 'sienta', 'para'].map((q) => [q, `marchanta/${q}-`])), fcorre: 'marchanta/fluido/corre-', fcae: 'marchanta/fluido/cae-', fsienta: 'marchanta/fluido/sienta-', solo: 'nino/solo-', dos: 'nino/dos-',
  pesca: 'pescador/pesca-', camaron: 'pescador/camaron-', senora: 'clientes/senora-', senor: 'clientes/senor-'} as Record<Juego, string>;
const COSA: Record<string, number[]> = {...MERCA.cosas, fogon: MERCA.fogon};
const AZUL = '#7794c6';
const PLUMA = '#54413a';
const MIEL = '#ffc83d';

const lugar = (src: Src, a: string) => foto(src(`assets/refranes/${a}.webp`), 0, 0, 2880, 2880);
/** lo que se ve con la cámara c, sin salirse de la pintura (`W`×`H`; arriba del mercado hay cielo de sobra) */
const mira = (c: V, s: string, W = 2880, H = 2880, arriba = 0) => g(`translate(540 960) scale(${Math.round(c.k * 1e4) / 1e4}) translate(${n(-cl(c.x, 545 / c.k, W - 545 / c.k))} ${n(-cl(c.y, arriba + 965 / c.k, H - 965 / c.k))})`, s);
const cosa = (src: Src, a: string, x: number, y: number, e: number, o: {ax?: number; ay?: number; giro?: number; v?: 1 | -1} = {}) => {
  const [w, h] = COSA[a];
  return g(`translate(${n(x)} ${n(y)}) rotate(${n(o.giro ?? 0)}) scale(${n((o.v ?? 1) * e * 1e3) / 1e3} ${n(e * 1e3) / 1e3})`, foto(src(`assets/refranes/${a}.webp`), -w * (o.ax ?? 0.5), -h * (o.ay ?? 1), w, h));
};

/* ------------------------------------------------ personajes */
interface Fig {q: Juego; i: number | string; x: number; y: number; e: number; v?: 1 | -1; sobre?: string; sombra?: number; /** la sombra se queda en el piso aunque él brinque */ piso?: number; sy?: number; giro?: number}
const fig = (src: Src, f: Fig) => {
  const m = M[f.q];
  const sy = f.sy ?? 1;
  return (f.sombra === 0 ? '' : `<ellipse cx="${n(f.x)}" cy="${n((f.piso ?? f.y) + 4)}" rx="${n((f.sombra ?? 190) * f.e)}" ry="${n(24 * f.e)}" fill="#2a1420" opacity=".28"/>`)
    + g(`translate(${n(f.x)} ${n(f.y)}) rotate(${n(f.giro ?? 0)}) scale(${n((f.v ?? 1) * f.e * (2 - sy) * 1e3) / 1e3} ${n(f.e * sy * 1e3) / 1e3}) translate(${-m.cx} ${-m.piso})`, foto(src(`assets/elenco-historia/${RUTA[f.q]}${f.i}.webp`), 0, 0, m.w, m.h) + (f.sobre ?? ''));
};
/** la forma del pico sale de la voz: scripts/refranes.py → bocasRefranes.json, 15 dibujos por segundo */
const boca = (t: number) => (BOCAS[Math.floor(t * 15 + 1e-6)] ?? 'M') as 'M' | 'C' | 'I' | 'E' | 'A' | 'O';
const cabeza = (t: number, de: 'lado' | 'frente') => (de === 'lado' ? {M: 25, C: 25, I: 25, E: 26, A: 27, O: 28} : {M: 7, C: 7, I: 29, E: 30, A: 31, O: 32})[boca(t)];
const PARPADEA = [11.55, 13.1, 31.0, 32.2, 41.0, 42.6, 43.75];
const FUERTE = [11.0, 11.95, 13.25, 30.6, 31.0, 31.7, 40.9, 42.0, 42.45, 42.75, 43.3];
/** un peso de cuerpo en la sílaba fuerte */
const pulso = (t: number) => Math.max(...FUERTE.map((q) => (t < q - 0.07 ? 0 : t < q ? (t - q + 0.07) / 0.07 : 1 - suave((t - q) / 0.25))));
const ladeo = (t: number) => FUERTE.reduce((a, q, k) => a + suave((t - q + 0.07) / 0.14) * (1 - suave((t - q - 0.15) / 0.55)) * 2.2 * (k % 2 ? 1 : -1), 0);
/** el guajolote habla en la postura que sea: cuerpo sin cabeza y encima la cabeza con el pico que toca */
const habla = (src: Src, t: number, f: Omit<Fig, 'i' | 'q'> & {i: number; de: 'lado' | 'frente'; cab?: number}) => {
  const k = f.cab ?? cabeza(t, f.de);
  const lado = f.de === 'lado' ? 386.5 : 383.5;
  const cierra = PARPADEA.some((a) => t >= a && t < a + 0.1);
  const par = cierra ? (OJOS[k] ?? []).map(([x0, y0, x1, y1]) => `<path d="M${x0 - 1} ${y0 - 7}H${x1 + 1}V${y0 + 4}C${x1 - 2} ${y1 - 4} ${x0 + (x1 - x0) * 0.72} ${y1 + 1} ${(x0 + x1) / 2} ${y1 + 1}S${x0 + 2} ${y1 - 4} ${x0 - 1} ${y0 + 4}Z" fill="${AZUL}"/>`).join('') : '';
  const cab = `<ellipse cx="376" cy="369" rx="48" ry="24" fill="${PLUMA}"/>` + g(`translate(376 383) rotate(${n(0.9 * ladeo(t))}) translate(${-lado} -425)`, foto(src(`assets/elenco-historia/guajolote/cab-${k}.webp`), 0, 0, 641, 480) + par);
  return fig(src, {...f, q: 'alas', i: `${f.i}-c`, sy: f.sy ?? 1 - 0.04 * pulso(t), giro: (f.giro ?? 0) + ladeo(t) * 0.7, sobre: cab + (f.sobre ?? '')});
};
const abuela = (src: Src, i: number, x: number, y: number, e: number, v: 1 | -1 = 1, o: Partial<Fig> = {}) => fig(src, {q: 'abuela', i, x, y, e, v, ...o});
/** quieto no es estatua: respira, cada quien a su paso */
const aire = (t: number, k = 0) => 1 + 0.006 * Math.sin(t * 2.6 + k * 1.9);
/** aplastón al cambiar de postura en el segundo t0 */
const peso = (t: number, ...t0: number[]) => t0.reduce((a, q) => a - (t < q ? 0 : 0.045 * Math.exp(-(t - q) * 16) * Math.cos((t - q) * 30)), 1);
/** llega y se pasa un poco */
const llega = (u: number) => { const s = cl(u); return 1 - (1 - s) ** 3 + 0.12 * Math.sin(s * Math.PI) * s; };
/** camina sin patinar: el dibujo sale de la distancia; `vuelta` = px por ciclo completo */
const ciclo = (d: number, vuelta: number, cuantos: number) => ((Math.floor(d / vuelta * cuantos + 1e-6) % cuantos) + cuantos) % cuantos + 1;
const E = 0.72;   // tamaño de la gente en el mercado
const marchanta = (src: Src, x: number, y = 1880, e = E, desde = 230) => fig(src, {q: 'anda', i: ciclo(x - desde, 596 * e, 12), x, y, e, sombra: 170});
/** clientes: tres dibujos por paso; `v` -1 = hacia la derecha */
const pasea = (src: Src, q: 'senora' | 'senor', t: number, x: number, y: number, e: number, v: 1 | -1 = 1, k = 0) => fig(src, {q, i: [1, 2, 3, 2][Math.floor(t * 8 + k) % 4], x, y: y - 5 * Math.abs(Math.sin((t * 8 + k) * Math.PI / 2)), e, v, sombra: 150, piso: y});

/* ------------------------------------------------ recámara */
const halo = (id: string, x: number, y: number, r: number, color: string, op: number, mezclado = '') => `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${x}" cy="${y}" r="${r}"><stop offset="0" stop-color="${color}" stop-opacity="${n(op * 1e3) / 1e3}"/><stop offset=".45" stop-color="${color}" stop-opacity="${n(op * 450) / 1e3}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient><rect width="2880" height="2880" fill="url(#${id})"${mezclado && ` style="mix-blend-mode:${mezclado}"`}/>`;
/** de noche: el cuarto se apaga hacia las orillas y la vela de la repisa alumbra la cama */
const noche = `<radialGradient id="noche" gradientUnits="userSpaceOnUse" cx="1560" cy="1620" r="1350"><stop offset=".3" stop-color="#0b1236" stop-opacity="0"/><stop offset="1" stop-color="#0b1236" stop-opacity=".62"/></radialGradient><rect width="2880" height="2880" fill="url(#noche)"/>`;
const flama = (t: number) => { const l = Math.sin(t * 9) * Math.sin(t * 5.3); return halo('vela', 1991, 1010, 900, '#ffb04a', 0.5 + 0.05 * l) + `<path d="M1991 ${n(945 - 8 * l)}C${n(2016 + 4 * l)} 985 2012 1026 1991 1028C1970 1026 1966 985 1991 ${n(945 - 8 * l)}Z" fill="#ffc83d" stroke="${TINTA}" stroke-width="6" stroke-linejoin="round"/><path d="M1991 985C2001 1003 1999 1020 1991 1020S1981 1003 1991 985Z" fill="#fff3d6"/>`; };
const cuarto = (src: Src, c: V, t: number, s: string) => r0(-20, -20, 1120, 1960, '#12506a') + mira(c, lugar(src, 'recamara') + noche + flama(t) + s + halo('calor', 1991, 1010, 1100, '#ff9a3b', 0.5, 'soft-light'));

/* ------------------------------------------------ cocina y venta */
const fuego = (t: number) => { const l = 0.5 + 0.5 * Math.sin(t * 11) * Math.sin(t * 6.1); return halo('fuego', 1360, 1850, 760, '#ffc04a', 0.7 + 0.2 * l, 'soft-light'); };
const vapor = (t: number, x: number, y: number, e = 1) => [0, 1, 2].map((i) => { const s = (t * 0.45 + i * 0.33) % 1; return `<path d="M${n(x + (i - 1) * 70 * e)} ${n(y - 210 * s * e)}q${n(30 * e)} ${n(-40 * e)} 0 ${n(-80 * e)}t0 ${n(-80 * e)}" fill="none" stroke="#fff6e3" stroke-width="${n(13 * e)}" stroke-linecap="round" opacity="${n(0.6 * Math.sin(s * Math.PI))}"/>`; }).join('');
const sol = `<linearGradient id="sol" gradientUnits="userSpaceOnUse" x1="0" y1="1960" x2="0" y2="2650"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".42"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></linearGradient><path d="M176 1960H597L1130 2650H430Z" fill="url(#sol)"/>`;   // entra por la puerta
const cocina = (src: Src, c: V, t: number, s: string) => r0(-20, -20, 1120, 1960, '#cf5f2c') + mira(c, lugar(src, 'cocina') + sol + fuego(t) + vapor(t, 1510, 1330, 0.8) + s + halo('brasa', 1360, 1850, 900, '#ffab4a', 0.5 + 0.15 * Math.sin(t * 11) * Math.sin(t * 6.1), 'soft-light'));
/** la noche entra por la ventana de la izquierda y el fondo se apaga hacia el otro lado */
const luna2 = `<linearGradient id="sombraV" x1="0" y1="0" x2="1" y2="0"><stop offset=".35" stop-color="#160c2c" stop-opacity="0"/><stop offset=".85" stop-color="#160c2c" stop-opacity=".5"/></linearGradient><rect width="2880" height="2880" fill="url(#sombraV)"/><linearGradient id="rayo" gradientUnits="userSpaceOnUse" x1="0" y1="1150" x2="0" y2="2880"><stop offset="0" stop-color="#c3d0ff" stop-opacity="0"/><stop offset=".4" stop-color="#c3d0ff" stop-opacity=".16"/><stop offset="1" stop-color="#c3d0ff" stop-opacity=".06"/></linearGradient><path d="M700 1150L760 1750L1230 2880H2130L1000 1150Z" fill="url(#rayo)"/>`;
const venta = (src: Src, c: V, s: string) => r0(-20, -20, 1120, 1960, '#786d98') + mira(c, lugar(src, 'venta') + luna2 + s + halo('claro', 760, 1350, 1300, '#cfdcff', 0.75, 'soft-light'));
const piso = (cx: number, cy: number, rx: number) => `<ellipse cx="${cx + 36}" cy="${cy}" rx="${rx}" ry="${n(18 + rx * 0.04)}" fill="#1c0f24" opacity=".34"/>`;
const dq = (src: Src, i: number) => (i < 3 ? piso(1171, 2303, 125) : i < 7 ? piso(1115, 2303, 135) : '') + (i < 9 ? piso(1590, 2303, 345) : piso(1495, 2303, 440)) + fig(src, {q: 'quijote', i, x: 1900, y: 2310, e: 1.05, sombra: 0});

/** el señor camina cargado: de la cintura para arriba el dibujo 6, las piernas del paso */
const cargado = (src: Src, t: number, x: number, y: number, e: number, id: string) => {
  const im = (i: number) => foto(src(`assets/elenco-historia/clientes/senor-${i}.webp`), 0, 0, M.senor.w, M.senor.h);
  const b = 5 * Math.abs(Math.sin(t * 8 * Math.PI / 2));
  return `<clipPath id="${id}a"><rect width="${M.senor.w}" height="462"/></clipPath><clipPath id="${id}b"><rect y="450" width="${M.senor.w}" height="300"/></clipPath><ellipse cx="${n(x)}" cy="${y + 4}" rx="${n(170 * e)}" ry="${n(24 * e)}" fill="#2a1420" opacity=".28"/>`
    + g(`translate(${n(x)} ${n(y - b)}) scale(${e}) translate(${-M.senor.cx} ${-M.senor.piso})`, `<g clip-path="url(#${id}b)">${im([1, 2, 3, 2][Math.floor(t * 8) % 4])}</g><g clip-path="url(#${id}a)">${im(6)}</g>`);
};
/** primer plano pegado a la lente, en px de pantalla */
const lente = (src: Src, a: string, x: number, y: number, e: number, v: 1 | -1 = 1) => `<g style="filter:blur(5px) brightness(.62)">${cosa(src, a, x, y, e, {v})}</g>`;

/* ------------------------------------------------ el mercado: la misma plaza al amanecer, de noche y de día */
type Hora = 'alba' | 'noche' | 'dia';
const CIELO: Record<Hora, [string, string]> = {alba: ['#e58a72', '#ffc08a'], noche: ['#141b46', '#33407f'], dia: ['#6fbbe0', '#bfe3ea']};
const SOL = {x: 926, y: 960, r: 78};
const astro = (x: number, y: number, s: number, t: number) => g(`translate(${n(x)} ${n(y)})`, Array.from({length: 12}, (_, i) => { const a = i * Math.PI / 6 + t * 0.12; const [r, R] = [106, 106 + 38 * s * (i % 2 ? 0.7 : 1)]; return s > 0.03 ? `<path d="M${n(r * Math.cos(a))} ${n(r * Math.sin(a))}L${n(R * Math.cos(a))} ${n(R * Math.sin(a))}" stroke="#ffe08a" stroke-width="13" stroke-linecap="round"/>` : ''; }).join('') + `<circle r="${SOL.r}" fill="#f7861f" stroke="${TINTA}" stroke-width="7"/><circle r="${SOL.r - 3}" fill="#ffd84d" opacity="${n(s * 1e3) / 1e3}"/>`);
const nube = (x: number, y: number, e: number) => g(`translate(${n(x)} ${y}) scale(${e})`, `<path d="M-130 34C-178 30 -168 -18 -124 -14C-112 -60 -44 -66 -24 -32C4 -66 74 -50 74 -10C122 -18 142 30 96 34Z" fill="#fff3e0" stroke="${TINTA}" stroke-width="${n(6 / e)}" stroke-linejoin="round" opacity=".9"/>`);
const ave = (x: number, y: number, t: number) => { const a = 15 * Math.sin(t * 13); return `<path d="M${n(x - 30)} ${n(y - a)}Q${n(x - 13)} ${n(y - 14 - a * 0.4)} ${n(x)} ${n(y)}Q${n(x + 13)} ${n(y - 14 - a * 0.4)} ${n(x + 30)} ${n(y - a)}" fill="none" stroke="${TINTA}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`; };
/** el reloj de la iglesia viene en las doce: se tapa y se pinta la hora */
const reloj = (min: number) => { const mano = (a: number, r: number, w: number) => `<path d="M598 1194L${n(598 + r * Math.sin(a))} ${n(1194 - r * Math.cos(a))}" stroke="${TINTA}" stroke-width="${w}" stroke-linecap="round"/>`; return `<circle cx="598" cy="1194" r="38" fill="#fdf0dd"/>` + mano(min / 720 * 2 * Math.PI, 20, 7) + mano(min / 60 * 2 * Math.PI, 31, 5); };
const LUCES: [number, number][] = [[1098, 1220], [2358, 1220], [3362, 1060]];
/** `s` = gente; `sol` = cuánto ha salido (0–1); `cerca` = lo que va encima de todo */
const mercado = (src: Src, c: V, t: number, h: Hora, s: string, o: {sol?: number; brilla?: number; min?: number; /** lo que hay en el cielo en lugar del sol */ astro?: string} = {}) => {
  const [a, b] = CIELO[h];
  const noc = h === 'noche';
  const arriba = `<linearGradient id="cie${h}" gradientUnits="userSpaceOnUse" x1="0" y1="${noc ? 0 : -700}" x2="0" y2="1350"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>` + r0(-50, -2600, 3940, 4300, `url(#cie${h})`);
  const luna = noc ? [[140, 640], [330, 820], [560, 560], [760, 700], [1010, 520], [1180, 830], [1390, 640], [1620, 760], [1850, 600]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${n(5 + 2.5 * Math.sin(t * 3 + i * 2))}" fill="#fff3d0"/>`).join('') + `<path d="M315 770A92 92 0 1 0 400 900A74 74 0 1 1 315 770Z" fill="#f4e6bd" stroke="${TINTA}" stroke-width="7" stroke-linejoin="round"/>` : '';
  const dia = noc ? '' : (o.sol === undefined ? o.astro ?? '' : astro(SOL.x, mezcla(1130, SOL.y, o.sol), o.brilla ?? 1, t)) + nube((h === 'alba' ? 330 : 120) + 10 * (t % 20), 810, 0.8) + nube(1700 + 8 * t, 620, 1.15) + nube(2900 - 8 * t, 560, 1);
  const pinta = foto(src('assets/refranes/mercado.webp'), 0, 0, 3840, 2160) + reloj(o.min ?? 360);
  const tinte = noc ? `<g style="mix-blend-mode:multiply">${r0(-50, -50, 3940, 2300, '#8290c8')}</g>` + LUCES.map(([x, y], i) => halo(`luz${i}`, x, y, 560, '#ffb04a', 0.55 + 0.05 * Math.sin(t * 9 + i) * Math.sin(t * 5), 'screen').replace(/width="2880" height="2880"/, 'width="3840" height="2160"') + `<ellipse cx="${x}" cy="${y}" rx="20" ry="27" fill="#ffe9a8"/>`).join('')
    : h === 'alba' ? `<g style="mix-blend-mode:soft-light">${r0(-50, 900, 3940, 1300, '#ff9a4a', 'opacity=".35"')}</g>` : '';
  return r0(-20, -20, 1120, 1960, a) + mira(c, arriba + dia + pinta + s + tinte + luna, 3840, 2160, -2600);
};
const huacal = (x: number, y: number, e = 1) => g(`translate(${n(x)} ${n(y)}) scale(${e})`, `<ellipse cx="0" cy="3" rx="168" ry="17" fill="#2a1420" opacity=".28"/>` + r0(-150, -116, 300, 116, '#8d5f40', `stroke="${TINTA}" stroke-width="7" stroke-linejoin="round"`) + `<path d="M-116 -78H116M-116 -39H116M-116 -116V0M116 -116V0" stroke="${TINTA}" stroke-width="6"/>` + [[-133, -98], [-133, -18], [133, -98], [133, -18]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="5" fill="${TINTA}"/>`).join(''));
const canasta = (src: Src, x: number, y: number, llena = true, e = 0.42, giro = 0) => cosa(src, llena ? 'canasta' : 'canasta-vacia', x, y, e, {giro});
const naranja = (src: Src, x: number, y: number, e: number, giro: number) => cosa(src, 'naranja', x, y, e, {ay: 0.61, giro});   // el punto es su centro

/** el gallo canta en el huacal y se quita de un brinco cuando ella llega */
const canta = (src: Src, t: number) => {
  const u = (t - 0.78) / 0.5;
  if (u >= 1) return '';
  const k = u < 0 ? 1 + 0.035 * Math.sin(t * 40) * cl(Math.sin((t + 0.35) * 5)) : 1.06;
  const [x, y] = u < 0 ? [850, 1786] : [850 + 640 * u, 1786 - 520 * u * (1 - u) * 1.6 + 110 * u];
  return g(`translate(${n(x)} ${n(y)}) rotate(${n(u < 0 ? 0 : 16 * Math.sin(u * 20))}) scale(${n(-1e3 * (2 - k)) / 1e3} ${n(1e3 * k) / 1e3})`, cosa(src, 'gallo-canta', 0, 0, 0.46));
};

/* ------------------------------------------------ el río */
const rio = (src: Src, t: number, v: number, z: number, gente: string) => {
  const ondas = Array.from({length: 26}, (_, i) => {
    const y = 980 + (i * 197) % 960;
    const p = mezcla(0.5, 1.7, (y - 960) / 960);
    const x = (((i * 331 + v * 1.6 * p * t) % 1500) + 1500) % 1500 - 260;
    return `<path d="M${n(x)} ${y}q${n(34 * p)} ${n(-16 * p)} ${n(68 * p)} 0t${n(68 * p)} 0t${n(68 * p)} 0" fill="none" stroke="#d6f2ef" stroke-width="${n(8 * p)}" stroke-linecap="round" opacity=".85"/>`;
  }).join('');
  const tul = (i: number, y: number, e: number, q: number) => { const x = (((i * 520 - q * t) % 1560) + 1560) % 1560 - 260; const [w, h] = VIEJAS.cosas.tules; return foto(src('assets/pescado/tules.webp'), x - w * e / 2, y - h * e, w * e, h * e); };
  const matas = Array.from({length: 17}, (_, i) => { const x = (((i * 82 - 0.45 * v * t) % 1394) + 1394) % 1394 - 160; return `<path d="M${n(x)} 925q-6 -62 42 -66q22 -46 64 -16q48 -6 42 82Z" fill="${i % 2 ? '#3f8a4f' : '#4f9c55'}" stroke="${TINTA}" stroke-width="6" stroke-linejoin="round"/>`; }).join('');
  return r0(-20, -20, 1120, 1960, '#7cc3e2') + nube(700 - 20 * (t - 34), 380, 1.1) + g(`translate(540 1300) scale(${n(z * 1e3) / 1e3}) translate(-540 -1300)`, `<path d="M-120 700Q90 540 230 620T520 520T830 600T1200 500V1000H-120Z" fill="#7fb3b0" stroke="${TINTA}" stroke-width="6"/><path d="M-120 770Q160 590 360 700T760 620T1200 730V1000H-120Z" fill="#6fa56b" stroke="${TINTA}" stroke-width="7"/>` + matas
    + `<path d="M-120 905Q300 870 560 898T1200 890V1010H-120Z" fill="#7fbf5c" stroke="${TINTA}" stroke-width="7"/>` + [0, 1, 2].map((i) => tul(i, 985, 0.42, 0.45 * v)).join('')
    + `<path d="M-120 972Q260 956 540 974T1200 964V2200H-120Z" fill="#35a3b4" stroke="${TINTA}" stroke-width="7"/>` + ondas + gente);
};
const agua = (x: number, y: number, w: number, t: number) => `<path d="M${n(x - w)} ${n(y)}${Array.from({length: 8}, (_, i) => `q${n(w / 8)} ${n((i % 2 ? 16 : -16) * Math.sin(t * 5 + i))} ${n(w / 4)} 0`).join('')}" fill="none" stroke="#dff8f8" stroke-width="16" stroke-linecap="round"/>`;

/** lo que flota: se hunde hasta la línea del agua */
const moja = (id: string, y: number, s: string) => `<clipPath id="${id}"><rect x="-600" y="0" width="2400" height="${n(y)}"/></clipPath><g clip-path="url(#${id})">${s}</g>`;

/* ------------------------------------------------ tomas */
interface Toma {t: number; /** cuánto se oscurece arriba */ te?: number; a: V; b: V; /** avance de la cámara en el segundo t, si no es parejo */ va?: (t: number) => number; hace: (c: V, t: number, u: number, id: string, src: Src) => string}
const INICIO = {x: 560, y: 1240, k: 1.1};
const amanece = (t: number) => mezcla(0.5, 1, suave((t - 0.3) / 1.5));
/** segundo en que las manos sueltan la canasta */
const SUELTA = 37.15 + FLUIDO.cae.suelta[0] / 30;
/** naranjas que salen volando al tropezar: [velocidad x, velocidad y, tamaño] */
const VUELAN: [number, number, number][] = [[520, -900, 0.3], [680, -760, 0.28], [820, -980, 0.31], [420, -1080, 0.29], [960, -700, 0.3], [600, -1180, 0.28], [1100, -860, 0.3]];
const vuela = (src: Src, x0: number, y0: number, piso: number, t: number) => VUELAN.map(([vx, vy, e], i) => {
  if (t < 0) return '';
  let [y, v, r] = [y0, vy, t];
  const gr = 3200;
  const py = piso - 74 * e + (i % 3) * 34 - 20;
  for (let b = 0; b < 4; b++) {   // rebota tres veces y luego rueda
    const cae = (-v + Math.sqrt(v * v + 2 * gr * Math.max(0, py - y))) / gr;
    if (r < cae) { y += v * r + gr * r * r / 2; r = -1; break; }
    r -= cae; v = -(v + gr * cae) * 0.42; y = py;
  }
  const d = vx * 0.65 * (1 - Math.exp(-2.2 * t));
  return `<ellipse cx="${n(x0 + d)}" cy="${n(py + 74 * e)}" rx="${n(96 * e)}" ry="${n(18 * e)}" fill="#2a1420" opacity=".25"/>` + naranja(src, x0 + d, y, e, d / (105 * e) * 57.3);
}).join('');
const TOMAS: Toma[] = [
  // 1. al que madruga, Dios lo ayuda: llega con el sol y vende todo
  {t: 0, te: 0.14, va: (t) => 0.4 * suave(t / 1.3) + 0.6 * suave((t - 1.2) / 2), a: INICIO, b: {x: 895, y: 1400, k: 1.25}, hace: (c, t, _u, _id, src) => {
    const llego = 1.06;
    const x = mezcla(230, 640, cl(t / llego));
    const ella = t < llego ? marchanta(src, x) : fig(src, {q: 'puesto', i: serie(t, [[llego, '1', 1], [1.34, '2', 1], [1.66, '3', 1], [1.98, '4', 1], [2.14, '5', 1], [2.5, '6', 1], [2.86, '4', 1], [3.14, '5', 1], [3.38, '6', 1]]), x: 640, y: 1880, e: E, sy: t < 1.3 ? peso(t, llego) : aire(t) * peso(t, 2.5), sombra: 170});
    // la señora compra una; el señor se lleva el resto
    const se = suave((t - 0.9) / 0.8);
    const va = Math.max(0, t - 2.18);
    const sra = t < 1.7 ? pasea(src, 'senora', t, mezcla(1560, 1085, se), 1880, 0.9) : va > 0.12 ? pasea(src, 'senora', t, 1085 + 950 * (va - 0.12), 1850, 0.9, -1) : fig(src, {q: 'senora', i: serie(t, [[1.7, '4', 1], [1.98, '5', 1], [2.24, '6', 1]]), x: 1085, y: 1880, e: 0.9, sy: aire(t, 1), sombra: 150});
    const sr = t < 1.2 ? '' : t < 2.86 ? pasea(src, 'senor', t, mezcla(1950, 1115, suave((t - 1.5) / 1.36)), 1905, 0.94, 1, 1) : fig(src, {q: 'senor', i: serie(t, [[2.86, '4', 1], [3.12, '6', 1]]), x: 1115, y: 1905, e: 0.94, sy: aire(t, 2) * peso(t, 3.12), sombra: 170});
    const caja = huacal(850, 1900) + canta(src, t) + (t >= llego ? canasta(src, 850, mezcla(1770, 1792, cl((t - llego) / 0.07)), t < 3.12) : '');
    return mercado(src, c, t, 'alba', (t > 2.4 ? sra : '') + ella + (t > 2.4 ? sr : sra + sr) + caja + ave(500 + 150 * t, 760 - 40 * t, t) + ave(420 + 150 * t, 800 - 44 * t, t + 0.4), {sol: amanece(t), brilla: suave((t - 0.5) / 1), min: 360 + 30 * t});
  }},
  // 2. no por mucho madrugar: la misma plaza, a las tres de la mañana
  {t: 3.62, te: 0.1, a: {x: 620, y: 1240, k: 1.1}, b: {x: 690, y: 1270, k: 1.13}, hace: (c, t, _u, _id, src) => {
    const x = mezcla(250, 650, cl((t - 3.62) / 1.02));
    return mercado(src, c, t, 'noche', marchanta(src, x, 1880, E, 250), {min: 180});
  }},
  {t: 4.68, te: 0.4, a: {x: 800, y: 1385, k: 1.3}, b: {x: 790, y: 1440, k: 1.45}, hace: (c, t, _u, _id, src) => {
    const i = serie(t, [[4.68, '1', 1], [5.1, '2', 1], [5.62, '3', 1], [6.05, '4', 1], [6.25, '5', 1], [6.78, '6', 1]]);
    return mercado(src, c, t, 'noche', fig(src, {q: 'noche', i, x: 700, y: 1880, e: 0.78, sy: (i === 5 ? 1 + 0.012 * Math.sin(t * 6) : aire(t)) * peso(t, 6.25, 6.78), sombra: 230}) + `<ellipse cx="1040" cy="1884" rx="150" ry="18" fill="#2a1420" opacity=".3"/>` + canasta(src, 1040, 1890, true, 0.5), {min: 180 + 4 * (t - 4.68)});
  }},
  // 3. ¿me levanto o no me levanto?
  {t: 7.05, te: 0.5, va: (t) => 0.12 * cl((t - 7.05) / 1) + 0.88 * suave((t - 8.15) / 0.5) - 0.85 * suave((t - 9.5) / 0.35) + 0.07 * cl((t - 9.85) / 0.65), a: {x: 1180, y: 1740, k: 0.95}, b: {x: 1030, y: 1800, k: 1.32}, hace: (c, t, _u, _id, src) => {
    const i = serie(t, [[7.05, '1', 1], [7.24, '2', 1], [7.74, '3', 1], [8.1, '4', 1], [8.46, '5', 1], [8.68, '6', 1], [8.94, '7', 1], [9.2, '8', 1], [9.62, '9', 1], [9.84, '10', 1], [10.02, '11', 1], [10.26, '12', 1]]);
    return cuarto(src, c, t, `<ellipse cx="1160" cy="2322" rx="560" ry="34" fill="#150c28" opacity=".4"/>` + fig(src, {q: 'cama', i, x: 640, y: 2320, e: 1.22, sombra: 0, sy: peso(t, 8.68, 9.62, 10.02)}));
  }},
  // 4. los dos me los dijo mi abuela
  {t: 10.5, te: 0.5, va: (t) => 0.1 * cl((t - 10.5) / 0.9) + 0.8 * suave((t - 11.35) / 0.4) + 0.1 * cl((t - 11.75) / 2), a: {x: 1160, y: 1790, k: 1.36}, b: {x: 1500, y: 1840, k: 1.06}, hace: (c, t, _u, _id, src) => cocina(src, c, t,
    habla(src, t, {i: serie(t, [[10.5, '9', 1], [11.9, '1', 1], [12.5, '3 4', 10], [13.3, '1', 1]]), de: t < 11.9 ? 'frente' : 'lado', x: 1210, y: 2400, e: 0.9})
    + abuela(src, serie(t, [[10.5, '16', 1], [11.0, '17 16', 10], [11.6, '7 8', 12], [12.25, '10 9', 10], [12.75, '4 5', 12], [13.2, '6', 1], [13.35, '5', 1]]), 1810, 2400, 1.02, 1, {sy: aire(t, 2)}))},
  // 5. don Quijote jala la cobija y Sancho se la gana
  {t: 13.75, te: 0.5, va: (t) => 0.9 * suave((t - 14.5) / 0.5) + 0.1 * cl((t - 15) / 1.2), a: {x: 1170, y: 1830, k: 1.25}, b: {x: 1470, y: 1790, k: 0.95}, hace: (c, t, _u, _id, src) => venta(src, c, dq(src, serie(t, [[13.75, '2', 1], [14.2, '1', 1], [15.0, '2', 1], [15.5, '3', 1]])))},
  {t: 16.2, te: 0.5, a: {x: 1410, y: 1780, k: 0.94}, b: {x: 1420, y: 1790, k: 1.0}, hace: (c, t, _u, _id, src) => venta(src, c, dq(src, serie(t, [[16.2, '3', 1], [16.45, '4', 1], [16.85, '5', 1], [17.1, '6 6 5 6 6 5 6', 9]])))},
  {t: 17.85, te: 0.5, a: {x: 1470, y: 1790, k: 0.98}, b: {x: 1560, y: 1850, k: 1.14}, hace: (c, t, _u, _id, src) => {
    const i = serie(t, [[17.85, '7', 1], [18.15, '8', 1], [18.37, '9', 1], [18.6, '10', 1], [19.1, '11', 1], [19.4, '12', 1], [19.75, '13', 1]]);
    const b = t > 18.37 ? 14 * Math.exp(-(t - 18.37) * 9) * Math.cos((t - 18.37) * 34) : 0;
    return venta(src, {...c, y: c.y + b}, dq(src, i));
  }},
  // los dos tienen razón: los dos se quedan dormidos
  {t: 20.25, te: 0.5, a: {x: 1650, y: 1900, k: 1.3}, b: {x: 1640, y: 1900, k: 1.5}, hace: (c, t, _u, _id, src) => venta(src, c, piso(1595, 2184, 400) + fig(src, {q: 'quijote', i: serie(t, [[20.25, '13', 1], [21.0, '14', 1], [21.6, '15', 1], [21.95, '16', 1]]), x: 1960, y: 2190, e: 0.95, sombra: 0, sy: 1 + 0.014 * Math.sin((t - 20.2) * 4.5)}))},
  // 6. no es una ley: el gallo ni se levanta
  {t: 22.4, te: 0.14, a: {x: 1560, y: 1330, k: 1.14}, b: {x: 1610, y: 1400, k: 1.28}, hace: (c, t, _u, _id, src) => {
    const g1 = t >= 23.5 && t < 24.2;
    return mercado(src, c, t, 'dia', pasea(src, 'senor', t, 2350 - 210 * (t - 22.4), 1650, 0.55) + fig(src, {q: 'quema', i: serie(t, [[22.4, '9', 1], [22.6, '10 9 11 9 10 9', 8], [23.5, '8', 1], [24.1, '12', 1]]), x: 1400, y: 1880, e: E, sy: aire(t) * peso(t, 24.1), sombra: 170})
      + huacal(1760, 1905, 1.1) + g(`translate(1760 1778) scale(1 ${n(1e3 * (g1 ? 1 : 1 + 0.022 * Math.sin(t * 5))) / 1e3}) translate(-1760 -1778)`, cosa(src, g1 ? 'gallo-ve' : 'gallo-duerme', 1760, 1782, 0.56)), {min: 600});
  }},
  // 7. una frase corta, sacada de la experiencia
  {t: 24.6, te: 0.5, va: (t) => 0.3 * cl((t - 24.6) / 0.8) + 0.5 * suave((t - 25.3) / 0.25) + 0.2 * cl((t - 25.6) / 0.8), a: {x: 1420, y: 1800, k: 0.98}, b: {x: 1400, y: 1800, k: 1.12}, hace: (c, t, _u, _id, src) => {
    const b = t > 25.42 ? 70 * Math.max(0, Math.sin((t - 25.42) / 0.3 * Math.PI)) * (t < 25.72 ? 1 : 0) : 0;
    return cocina(src, c, t, fig(src, {q: 'quema', i: serie(t, [[24.6, '1', 1], [24.78, '2', 1], [25.18, '3', 1], [25.42, '4', 1], [25.72, '5', 1], [26.05, '6', 1]]), x: 1240, y: 2400 - b, piso: 2400, e: 0.92, sy: aire(t) * peso(t, 25.72)}) + fogon(src, t));
  }},
  {t: 26.35, te: 0.5, va: (t) => 0.85 * suave((t - 26.35) / 0.45) + 0.15 * cl((t - 26.8) / 1.2), a: {x: 1400, y: 1800, k: 1.12}, b: {x: 1550, y: 1840, k: 1.1}, hace: (c, t, _u, _id, src) => {
    const s = cl((t - 26.3) / 0.35);
    const nino = fig(src, {q: 'solo', i: t < 26.65 ? [1, 2][Math.floor((t - 26.3) * 9) % 2] : serie(t, [[26.65, '3', 1], [26.95, '4', 1], [27.2, '5', 1]]), x: mezcla(2050, 1880, s), y: 2420, e: 0.84, sy: aire(t, 1) * peso(t, 26.95), sombra: 150});
    return cocina(src, c, t, fig(src, {q: 'quema', i: serie(t, [[26.35, '6', 1], [26.7, '8', 1], [27.15, '9 10 9 11 9 10', 8]]), x: 1240, y: 2400, e: 0.92, sy: aire(t) * peso(t, 26.7)}) + fogon(src, t) + nino);
  }},
  // 8. cada quien saca la que le conviene
  {t: 28.0, te: 0.5, a: {x: 1890, y: 1900, k: 1.2}, b: {x: 1920, y: 1930, k: 1.36}, hace: (c, t, _u, _id, src) => cocina(src, c, t, fig(src, {q: 'dos', i: serie(t, [[28.0, '1', 1], [28.16, '2', 1], [28.36, '3', 1], [28.78, '4', 1], [29.12, '5', 1], [29.42, '6', 1]]), x: 1740, y: 2400, e: 1.02, sy: aire(t) * peso(t, 28.36, 29.12), sombra: 130}) + `<ellipse cx="2070" cy="2404" rx="120" ry="20" fill="#2a1420" opacity=".28"/>`)},
  // 9. a tu abuela nunca le has ganado
  {t: 29.85, te: 0.5, va: (t) => 0.25 * cl((t - 29.85) / 0.7) + 0.6 * suave((t - 30.5) / 0.3) + 0.15 * cl((t - 30.8) / 1.7), a: {x: 1480, y: 1810, k: 0.98}, b: {x: 1420, y: 1800, k: 1.18}, hace: (c, t, _u, _id, src) => {
    const p = llega((t - 30.55) / 0.18);   // la cuchara le llega al pico
    return cocina(src, c, t, habla(src, t, {i: serie(t, [[29.85, '7', 1], [30.55, '2', 1], [31.1, '1', 1], [32.05, '11', 1]]), de: 'lado', x: 1200 - 46 * p, y: 2400, e: 0.92, giro: -5 * p})
      + abuela(src, serie(t, [[29.85, '11', 1], [30.1, '12 11', 10], [30.42, '10', 1], [30.55, '9', 1]]), 1790 - 50 * p, 2420, 1.1, 1, {sy: aire(t, 2) * peso(t, 30.55)}));
  }},
  // 10. ¿llegas tarde? todos van de regreso
  {t: 32.5, te: 0.14, a: {x: 700, y: 1260, k: 1.12}, b: {x: 830, y: 1300, k: 1.18}, hace: (c, t, _u, id, src) => {
    const q = t - 32.5;
    const x = 1200 - 330 * q;
    return mercado(src, c, t, 'dia', pasea(src, 'senora', t, x - 600, 1720, 0.76) + cargado(src, t, x, 1735, 0.82, id) + marchanta(src, 450 + 330 * q, 1900, 0.78, 450), {min: 720})
      + lente(src, 'canasta-vacia', 1060 - 150 * q, 2050, 0.95);
  }},
  // 11. camarón que se duerme
  {t: 33.75, te: 0.1, a: {x: 0, y: 0, k: 1}, b: {x: 0, y: 0, k: 1}, hace: (_c, t, u, id, src) => {
    const x = mezcla(470, 600, u) + 26 * Math.sin(t * 1.9);
    const y = 1390 + 15 * Math.sin(t * 3.4);
    const i = t < 34.55 ? 1 + (Math.floor(t * 3) % 2) : 1 + (Math.floor(t * 3) % 3);
    return rio(src, t, 620, mezcla(1, 1.08, u), moja(`${id}m`, y - 34, fig(src, {q: 'camaron', i, x, y, e: 1.02, sombra: 0, giro: 5 * Math.sin(t * 2.7 + 1), sy: 1 + 0.02 * Math.sin(t * 4)})) + agua(x, y - 34, 430, t));
  }},
  {t: 35.02, te: 0.1, a: {x: 0, y: 0, k: 1}, b: {x: 0, y: 0, k: 1}, hace: (_c, t, u, id, src) => {
    const saca = 35.56;
    const s = cl((t - 35.02) / (saca - 35.02));
    const [x, y] = [mezcla(-160, 250, s), 1452 + 10 * Math.sin(t * 5)];
    const i = serie(t, [[35.02, '1', 1], [35.14, '2', 1], [35.3, '3', 1], [saca, '4', 1], [35.76, '5', 1], [35.92, '6', 1], [36.12, '8', 1]]);
    const muelle = `<path d="M560 1420V1700M980 1420V1760" stroke="${TINTA}" stroke-width="52"/><path d="M560 1420V1690M980 1420V1750" stroke="#8d5f40" stroke-width="38"/>` + r0(480, 1386, 760, 54, '#a8744c', `stroke="${TINTA}" stroke-width="7"`) + `<path d="M640 1386V1440M810 1386V1440M960 1386V1440" stroke="${TINTA}" stroke-width="6"/>`;
    const gotas = t > saca ? [0, 1, 2, 3, 4].map((k) => { const q = t - saca; return q < 0.5 ? `<circle cx="${n(250 + (k - 2) * 190 * q + k * 12)}" cy="${n(1440 - (620 + 90 * (k % 3)) * q + 1900 * q * q)}" r="${n(13 - 2 * (k % 3))}" fill="#d6f2ef" stroke="${TINTA}" stroke-width="5"/>` : ''; }).join('') : '';
    return rio(src, t, 620, mezcla(1, 1.06, u), (t < saca ? moja(`${id}m`, y - 20, fig(src, {q: 'camaron', i: 1, x, y, e: 0.42, sombra: 0, giro: 5 * Math.sin(t * 2.7)})) + agua(x, y - 20, 190, t) : '') + muelle + fig(src, {q: 'pesca', i, x: 760, y: 1392, e: 0.98, sy: aire(t) * peso(t, saca, 36.12), sombra: 150}) + gotas);
  }},
  // 12. ¿llegas corriendo? vísteme despacio
  {t: 36.45, te: 0.14, va: (t) => suave((t - 36.3) / 1.25), a: {x: 2150, y: 1290, k: 1.12}, b: {x: 3060, y: 1330, k: 1.14}, hace: (c, t, _u, _id, src) => {
    const X = 2600;
    const d = (t - 37.15) * 1150;
    const e = 0.8;
    // dibujos intermedios, uno por cuadro: scripts/intermedios.py
    const f = Math.min(22, Math.floor((t - 37.15) * 30 + 1e-3) + 1);
    const ella = t < 37.15 ? fig(src, {q: 'fcorre', i: ciclo(d, 760, 24), x: X + d, y: 1890, e, sombra: 190}) : `<ellipse cx="${n(X + 30 + 460 * suave((t - 37.15) / 0.36))}" cy="1894" rx="${n(150 + 200 * cl((t - 37.24) / 0.24))}" ry="18" fill="#2a1420" opacity=".28"/>` + fig(src, {q: 'fcae', i: f, x: X - 154, y: 1890, e, sombra: 0});
    return mercado(src, c, t, 'dia', naranjas(src, t) + ella + (t >= SUELTA ? canastaVuela(src, t) : ''), {min: 540});
  }},
  {t: 37.85, te: 0.34, va: (t) => 0.2 * cl((t - 37.85) / 0.6) + 0.55 * suave((t - 38.3) / 0.45) + 0.25 * cl((t - 38.7) / 1.4), a: {x: 3120, y: 1390, k: 1.22}, b: {x: 3090, y: 1515, k: 1.5}, hace: (c, t, _u, _id, src) => {
    const i = Math.min(69, Math.floor((t - 37.85) * 30 + 1e-3) + 1);
    return mercado(src, c, t, 'dia', `<ellipse cx="3170" cy="1894" rx="270" ry="18" fill="#2a1420" opacity=".2"/>` + naranjas(src, t) + (t > 38.42 ? avienta(src, t - 38.42) : '') + fig(src, {q: 'fsienta', i, x: 3400, y: 1890, e: 0.92, sy: aire(t), sombra: 0}) + (t < 37.98 ? canastaVuela(src, t) : ''), {min: 540});
  }},
  // 13. ya ni le contesto… y la pregunta, con la naranja que llegó rodando
  {t: 40.15, te: 0.14, va: (t) => 0.3 * cl((t - 40.15) / 1.4) + 0.5 * suave((t - 41.6) / 0.5) + 0.2 * cl((t - 42.1) / 2), a: {x: 1590, y: 1290, k: 1.12}, b: {x: 1585, y: 1330, k: 1.34}, hace: (c, t, _u, _id, src) => {
    const [X, Y, K] = [1420, 1880, 0.76];
    const r = suave((t - 40.25) / 0.85);
    const ox = mezcla(930, 1305, r) - 16 * Math.sin(cl((t - 41.1) / 0.3) * Math.PI);
    const tira = t - 44.12;
    const mano: [number, number] = [X + 246 * K, Y - 500 * K];
    const pica = cl((t - 41.52) / 0.3);   // la levanta de una patadita
    const cam = {x: c.x, y: c.y - 2300 * suave((t - 44.14) / 0.62) ** 1.15, k: c.k};
    const [px, py] = [540 + (mano[0] - c.x) * c.k, 960 + (mano[1] - 34 - c.y) * c.k];
    const s = suave(cl(tira / 0.5));
    const gua = t >= 41.3 && t < 41.78 ? fig(src, {q: 've', i: serie(t, [[41.3, '13', 1], [41.52, '14', 1]]), x: X, y: Y, e: K, v: -1, giro: pica > 0 ? 7 * Math.sin(pica * Math.PI) : 0}) : habla(src, t, {i: serie(t, [[40.15, '11', 1], [41.78, '9', 1], [44.0, '3', 1], [44.12, '5', 1]]), de: 'frente', x: X, y: Y, e: K});
    return mercado(src, cam, t, 'alba', abuela(src, serie(t, [[40.15, '16', 1], [41.2, '17 16', 10], [42.3, '15', 1], [43.5, '16', 1], [43.75, '18', 1]]), 1885, 1835, 0.72, 1, {sy: aire(t, 2)}) + gua
      + (t < 41.52 ? `<ellipse cx="${n(ox)}" cy="1908" rx="34" ry="8" fill="#2a1420" opacity=".28"/>` + naranja(src, ox, 1878, 0.36, (ox - 1305) * 1.4)
        : tira < 0 ? naranja(src, mezcla(1305, mano[0], pica), mezcla(1878, mano[1] - 34, pica) - 90 * Math.sin(pica * Math.PI) + (pica < 1 ? 0 : 5 * Math.sin(t * 3)), 0.38, pica < 1 ? 360 * pica : 4 * Math.sin(t * 3)) : ''), {min: 360})
      + (tira < 0 ? '' : naranja(src, mezcla(px, 540, s), mezcla(py, 600, s) - 260 * Math.sin(s * Math.PI), mezcla(0.38 * c.k, 0.52, s), 360 * s));   // en la pantalla: la cámara sube con ella
  }},
  // la naranja se vuelve el sol y otra vez amanece
  {t: 44.62, te: 0.14, a: INICIO, b: INICIO, hace: (_c, t, _u, _id, src) => {
    const s = suave((t - 44.62) / 0.72);
    const r = t - DURA_R;
    const cam = {x: INICIO.x, y: mezcla(-970, INICIO.y, s), k: INICIO.k};
    // baja en la pantalla hasta el lugar del sol; en la pintura queda detrás de la torre
    const [sx, sy] = [540 + (SOL.x - INICIO.x) * cam.k, 960 + (mezcla(1130, SOL.y, amanece(0)) - INICIO.y) * cam.k];
    const [x, y] = [mezcla(540, sx, s), mezcla(600, sy, s)];
    const e = mezcla(0.52 / cam.k, SOL.r / 102, s);
    const o = cl((t - 45.1) / 0.24);
    const astro = g(`translate(${n(cam.x + (x - 540) / cam.k)} ${n(cam.y + (y - 960) / cam.k)})`, naranja(src, 0, 0, e, 360 * s) + (o > 0 ? `<circle r="${n(102 * e)}" fill="#f7861f" stroke="${TINTA}" stroke-width="7" opacity="${n(o * 1e3) / 1e3}"/>` : ''));
    return mercado(src, cam, r, 'alba', marchanta(src, 230 + 387 * r) + huacal(850, 1900) + canta(src, r) + ave(500 + 150 * r, 760 - 40 * r, r) + ave(420 + 150 * r, 800 - 44 * r, r + 0.4), t > 45.38 ? {sol: amanece(0), brilla: 0} : {astro, min: 360});
  }},
];

/** las naranjas siguen con el vuelo que llevaba ella */
const naranjas = (src: Src, t: number) => vuela(src, 2800 + 230 * (1 - Math.exp(-6 * Math.max(0, t - SUELTA))), 1560, 1890, t - SUELTA);
/** la canasta da la vuelta en el aire y le cae en la cabeza */
function canastaVuela(src: Src, t: number) {
  const s = cl((t - SUELTA) / (37.98 - SUELTA));
  return cosa(src, 'canasta-vacia', mezcla(2446 + 0.8 * FLUIDO.cae.suelta[1], 3060, s), mezcla(1890 + 0.8 * FLUIDO.cae.suelta[2], 1420, s) - 520 * Math.sin(s * Math.PI), mezcla(0.34, 0.56, s), {ay: 0.5, giro: 180 * s + 40 * Math.sin(s * Math.PI)});
}
/** se la quita de un manotazo: cae atrás, rebota y se queda */
function avienta(src: Src, t: number) {
  const s = cl(t / 0.34);
  const r = cl((t - 0.34) / 0.3);
  return cosa(src, 'canasta-vacia', mezcla(3070, 2790, s) - 70 * suave(r), mezcla(1390, 1815, s * s) - 170 * Math.sin(s * Math.PI) - 46 * Math.sin(r * Math.PI), 0.56, {ay: 0.5, giro: mezcla(165, 20, s) - 20 * suave(r)});
}
/** el fogón con la olla hirviendo */
function fogon(src: Src, t: number) {
  const l = 0.5 + 0.5 * Math.sin(t * 11) * Math.sin(t * 6.1);
  return `<ellipse cx="1620" cy="2424" rx="250" ry="24" fill="#2a1420" opacity=".3"/>` + cosa(src, 'fogon', 1620, 2424, 1.14) + `<ellipse cx="1620" cy="2330" rx="${n(150 + 20 * l)}" ry="${n(90 + 14 * l)}" fill="#ffb04a" opacity="${n(0.16 + 0.1 * l)}"/>` + vapor(t, 1620, 1850, 0.9);
}

export function escenaRefranes(tv: number, id: string, src: Src): string {
  const t = cl(tv, 0, DURA_R - 0.001);
  const i = TOMAS.reduce((a, q, k) => (t >= q.t - 1e-6 ? k : a), 0);
  const q = TOMAS[i];
  const u = cl((t - q.t) / ((TOMAS[i + 1]?.t ?? DURA_R) - q.t));
  const w = q.va ? cl(q.va(t)) : mezcla(u, suave(u), 0.5);
  return q.hace({x: mezcla(q.a.x, q.b.x, w), y: mezcla(q.a.y, q.b.y, w), k: mezcla(q.a.k, q.b.k, w)}, t, u, id, src) + techo(id, q.te ?? 0.34);
}
