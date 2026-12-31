/**
 * «¿Tú eres de los que se van cuando prenden la luz?» (serie Zamna en Tulum, 2 de enero). 42.5 s a 120 BPM, voz solo en off: nadie mueve la boca.
 * El elenco interpreta la historia: garza = el filósofo, caracol = DJ Alfredo, señora del baño + taquero + luciérnaga = los empleados,
 * turista, contador, gallo, flamenca y el tlacuache = los que ya se iban, paloma = la puerta.
 * Dos lugares: la casa de campo de Ibiza (aquí) y el festival de caricaturaFestival.ts. Cada toma dice dónde está, qué cámara usa y quién actúa.
 */
import {FOCO, proy, type Cam, type P3} from './articulado';
import {CAB, D, F, PIES, TINTA, cl, cuerpo, g, golpe, imagen, luz, mezcla, n, ojos, parpadea, pol, suave, type Dato, type Src} from './caricatura';
import {GANCHO, MANO, PIESP, PX, PZ, TAMP, cadenaCon, posteBajo, pulseras} from './caricaturaEntrada';
import {CERCA, MESA, TAM, TARIMA, VUELTA, azar, bocinas, caja3, carpa, cielo, escenario, foco3, guirnaldas, ln, matas, mesa, palmera, parado, piso3, r0, suelo, tr, type Cosa} from './caricaturaFestival';
import K from './caracol.json';
import G from './garza.json';
import P from './paloma.json';

type Hoja = Record<string, Dato>;
const [Q, KA, GA] = [P, K, G].map((q) => q as unknown as Hoja);
export const DURA_Z = 42.5;
/** la luz se prende; la gente se mete y entra la música */
export const [T_LUZ, T_DROP] = [1.65, 26.5];
/** el letrero se cae cuando la voz dice «olvidan» */
const T_CAE = 14.5;
const PULSO = 0.5;
const LUNA: [number, number] = [110, -112];

/* ------------------------------------------------ quien sea del elenco, en el dibujo que toque */
interface Act {
  /** hoja: t tlacuache, p paloma, g garza, k caracol, f un solo dibujo */
  h: 't' | 'p' | 'g' | 'k' | 'f'; k: string; x: number; z: number; y?: number; v?: 1 | -1;
  /** segundos desde que entró el dibujo, y qué tanto rebota */
  u?: number; f?: number;
  e?: number; sy?: number; giro?: number; salto?: number; mira?: [number, number]; cierra?: number;
  /** cosas que lleva, en px del dibujo: detrás o delante de él */
  tras?: string; sobre?: string;
  sombra?: number;
  /** filo de luz a la izquierda, en px del dibujo */
  filo?: number;
}
const RUTA = {t: 'tlacuache/', p: 'paloma/', g: 'garza/', k: 'caracol/', f: ''};
const PIES_T: Record<string, number> = {...PIES, escucha: 412, explica: 405};
const PIES_P: Record<string, number> = {...PIESP, lista: 429, pasa: 462};
/** ojos del caracol en cada dibujo: solo para parpadear */
const OJOS_K: Record<string, [number, number][]> = {'mezcla-1': [[524, 146], [658, 146]], disco: [[527, 146], [660, 146]], encoge: [[589, 92], [448, 94]], una: [[596, 87], [462, 90]]};
const medidas = (a: Act): [Dato, number, number, number] => {
  if (a.h === 'f') { const d = F[a.k]; return [d, d.w / 2, d.h - 3, a.e ?? 1.12]; }
  const hoja = a.k.split('-')[0];
  if (a.h === 't') { const d = D[a.k]; return [d, hoja === 'camina' ? CAB[+a.k.split('-')[1] - 1] : d.cx ?? PIES_T[a.k], d.y1!, TAM[hoja] ?? 1.265]; }
  if (a.h === 'p') { const d = Q[a.k]; return [d, d.cx ?? PIES_P[a.k] ?? (d.x0! + d.x1!) / 2, d.y1!, TAMP[hoja] ?? 1.266]; }
  const d = (a.h === 'g' ? GA : KA)[a.k];
  return [d, d.cx!, d.y1!, a.e ?? (a.h === 'g' ? 1.42 : 1.36)];
};
const actua = (c: Cam, t0: number, id: string, src: Src, a: Act, i: number): Cosa => {
  const t = Math.floor(t0 * 15 + 1e-6) / 15;
  const [d, cx, piso, e] = medidas(a);
  const [X, Y, k] = proy(c, [a.x, a.y ?? 0, a.z]);
  if (a.z - c.z < 260 || X < -900 * k - 200 || X > 1280 + 900 * k) return {z: a.z, s: ''};
  const cierra = a.cierra ?? parpadea(t, i * 7 + a.k.length);
  let s = (a.tras ?? '') + imagen(src, RUTA[a.h] + a.k, d);
  if (a.h === 't') s += pulseras(a.k, 0);
  if (a.h === 'k' && cierra && OJOS_K[a.k]) s += OJOS_K[a.k].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="58" fill="#c79b7a"/>` + tr(`M${x - 58} ${y + 14}Q${x} ${y + 42} ${x + 58} ${y + 14}`, 10)).join('');
  s += (a.h === 'k' ? '' : ojos(d, `${id}o${i}`, a.mira ?? [0, 0], cierra)) + (a.sobre ?? '');
  const sy = (a.sy ?? 1) * (a.u === undefined ? 1 : golpe(a.u, a.f ?? 0.7)) * (1 + 0.006 * Math.sin(t * (1.9 + azar(i) * 0.8) + i * 2));
  const v = a.v ?? 1;
  return {z: a.z, s: (a.sombra === 0 ? '' : `<ellipse cx="${n(X)}" cy="${n(Y + 4 * k)}" rx="${n((a.sombra ?? 215) * k)}" ry="${n(28 * k)}" fill="#120d24" opacity=".5"/>`)
    + g(`translate(${n(X)} ${n(Y - (a.salto ?? 0) * k)}) rotate(${n(a.giro ?? 0)}) scale(${Math.round(v * k * 1e4) / 1e4} ${Math.round(k * 1e4) / 1e4})`, cuerpo(cx, piso, e, sy, 0, a.filo ? `<g style="filter:drop-shadow(${-a.filo}px 0 0 #ffd98a)">${s}</g>` : s))};
};
/** el dibujo que toca según el segundo: [desde, dibujo, …] */
const toca = <T extends [number, string, ...unknown[]]>(l: T[], t: number) => l.reduce((a, q) => (t >= q[0] ? q : a));
/** baile de cuatro dibujos a un golpe cada uno; nunca el de la boca abierta */
const BAILE = ['baila-1', 'baila-2', 'baila-3', 'baila-2'];
const baila = (t: number, sin = 0): Pick<Act, 'k' | 'u' | 'f'> => { const b = Math.floor((t + 1e-6) / PULSO); return {k: BAILE[(b + sin) % 4], u: t - b * PULSO, f: 1.2}; };
/** gente de un solo dibujo que baila: se aplasta en el golpe y se ladea */
const bota = (t: number, i: number, fuerza = 1): Pick<Act, 'sy' | 'giro' | 'salto'> => {
  const b = (t / PULSO + i * 0.05) % 1;
  return {sy: 1 - 0.06 * fuerza * Math.pow(1 - b, 3) + 0.03 * fuerza * Math.sin(b * Math.PI), giro: 3.2 * fuerza * Math.sin(t * Math.PI * 2 / (PULSO * 4) * 2 + i * 1.7), salto: 26 * fuerza * Math.sin(b * Math.PI) * (i % 2)};
};
/** gente de un solo dibujo que camina: se balancea de un pie al otro, a 8 dibujos por segundo */
const andaF = (dist: number, i: number): Pick<Act, 'giro' | 'salto' | 'sy'> => { const f = Math.floor((dist / 420 + i * 0.3) * 4) / 4; return {giro: 5 * Math.sin(f * Math.PI), salto: 34 * Math.abs(Math.cos(f * Math.PI)), sy: 1 - 0.025 * Math.abs(Math.sin(f * Math.PI))}; };
const hojaT = (dist: number) => ((Math.floor(dist / VUELTA.camina * 8 + 1e-6) % 8) + 8) % 8 + 1;

/* ------------------------------------------------ la casa de campo */
const DIA_B = ['#efe8da', '#dcd2bf', '#cbbfab'] as const;
const NOCHE_B = ['#b3a6c0', '#cdbfca', '#9285a8'] as const;
const texto = (x: number, y: number, s: string, tam: number, col: string, extra = '') => `<text x="${n(x)}" y="${n(y)}" font-family="Unbounded, Inter, sans-serif" font-weight="800" font-size="${n(tam)}" text-anchor="middle" fill="${col}" ${extra}>${s}</text>`;
const FACHADA = 3900;
const LETRERO: P3 = [250, 1500, FACHADA - 8];
const pino = (w: number, s: number) => pol([[-40, 0], [-24, -760], [24, -760], [44, 0]], '#7d5a4e', w) + [[-330, -820, 250], [310, -850, 260], [-150, -1060, 270], [170, -1080, 260], [0, -860, 280]].map(([x, y, r]) => `<circle cx="${x + s * 20}" cy="${y}" r="${r}" fill="#4f8a62" stroke="${TINTA}" stroke-width="${n(w * 2)}"/>`).join('') + [[-330, -820, 250], [310, -850, 260], [-150, -1060, 270], [170, -1080, 260], [0, -860, 280]].map(([x, y, r]) => `<circle cx="${x + s * 20}" cy="${y}" r="${r}" fill="#4f8a62"/>`).join('') + tr('M-250 -960q60 -70 130 -40M120 -1180q70 -40 130 10M-60 -820q60 -40 120 0', w);
const cielo2 = (c: Cam, dia: boolean, t: number) => {
  if (!dia) {
    const alba = t < 15 ? 0.55 : t < T_DROP ? 0.75 : 1.15;   // la madrugada avanza
    let s = r0(-50, -50, 1180, 2100, '#1d2147');
    for (let i = 0; i < 46; i++) s += `<circle cx="${n(azar(i + 340) * 1080)}" cy="${n(20 + azar(i + 180) * 560)}" r="${n(1.6 + azar(i + 7) * 2)}" fill="#dcd6ff"/>`;
    s += [['#33306a', 420], ['#5b3f82', 300], ['#a4567f', 190], ['#ee9a74', 100]].map(([q, h]) => r0(-50, c.hor - (h as number) * alba, 1180, 900, q as string)).join('');
    const cerro = (k: number, col: string, h: number, sem: number) => { let d = ''; for (let i = -2; i < 9; i++) { const x = i * 210 - c.x * k; d += `Q${n(x + 105)} ${n(c.hor - h * (1 + azar(i + sem)))} ${n(x + 210)} ${n(c.hor - 30)}`; } return `<path d="M${n(-420 - c.x * k)} ${n(c.hor - 30)}${d}V${n(c.hor + 60)}H-420Z" fill="${col}" stroke="${TINTA}" stroke-width="4"/>`; };
    return s + cerro(0.03, '#3a3566', 54, 17);
  }
  let s = r0(-50, -50, 1180, 2100, '#4796b8') + `<circle cx="930" cy="96" r="84" fill="#ffd45e" stroke="${TINTA}" stroke-width="5"/>`;
  for (const [x, y, k] of [[170, 120, 0.9], [560, 90, 0.6]]) s += g(`translate(${x} ${y}) scale(${k})`, `<path d="M-130 30a44 44 0 0 1 20 -84a66 66 0 0 1 122 -18a50 50 0 0 1 96 34a38 38 0 0 1 10 68Z" fill="#fffaf0" stroke="${TINTA}" stroke-width="5"/>`);
  const cerro = (col: string, h: number, sem: number) => { let d = ''; for (let i = -2; i < 9; i++) d += `Q${i * 210 + 105} ${n(c.hor - h * (1 + azar(i + sem)))} ${i * 210 + 210} ${n(c.hor - 26)}`; return `<path d="M-420 ${n(c.hor - 26)}${d}V${n(c.hor + 60)}H-420Z" fill="${col}" stroke="${TINTA}" stroke-width="4"/>`; };
  return s + r0(-50, c.hor - 46, 1180, 90, '#4fa3bd', 4) + cerro('#7fa87a', 74, 17);
};
const campo = (c: Cam, dia: boolean) => {
  let s = r0(-50, c.hor, 1180, 2300 - c.hor, dia ? '#a9ad62' : '#71875c');
  for (let i = -4; i < 14; i += 2) s += piso3(c, [[-9000, i * 900], [9000, i * 900], [9000, i * 900 + 900], [-9000, i * 900 + 900]], dia ? '#9fa35a' : '#697f56');
  s += piso3(c, [[-9000, 120], [9000, 120], [9000, 1210], [-9000, 1210]], '#cfa56c', 5);
  for (let i = 0; i < 60; i++) { const [x, z] = [-2600 + azar(i) * 5600, 170 + azar(i + 200) * 980]; if (z - c.z < 300) continue; const [X, Y, k] = proy(c, [x, 0, z]); s += `<ellipse cx="${n(X)}" cy="${n(Y)}" rx="${n((16 + azar(i + 9) * 30) * k)}" ry="${n(9 * k)}" fill="#b98c55"/>`; }
  s += piso3(c, [[-1180, 1200], [226, 1200], [226, 1450], [-1180, 1450]], '#cfa56c');
  s += piso3(c, [[-2500, 1400], [2400, 1400], [2400, FACHADA], [-2500, FACHADA]], '#cf9468', 5);
  for (let i = -4; i <= 4; i++) s += piso3(c, [[i * 520 - 5, 1410], [i * 520 + 5, 1410], [i * 520 + 5, FACHADA], [i * 520 - 5, FACHADA]], '#b87c55');
  for (let z = 1900; z < FACHADA; z += 500) s += piso3(c, [[-2500, z - 5], [2400, z - 5], [2400, z + 6], [-2500, z + 6]], '#b87c55');
  return s;
};
/** letrero de madera; cae: 0 = derecho, 1 = colgado del clavo derecho */
const letrero = (c: Cam, t: number, modo: 'tabla' | 'taller' | 'amnesia', cae = 0, prende = 0) => parado(c, ...LETRERO, (w) => {
  if (modo !== 'amnesia') return g(`rotate(${n(-3 - 62 * cae)} 440 -80)`, r0(-500, -160, 1000, 320, '#c98d56', w, 10) + tr('M-470 -60H-200M-330 40H60M120 -90H460M200 100H470', w * 0.6, '#a87040') + (modo === 'tabla' ? '' : texto(0, -18, 'TALLER DEL', 118, '#fff6e3', `stroke="${TINTA}" stroke-width="${n(w * 2.6)}" paint-order="stroke" stroke-linejoin="round"`) + texto(0, 116, 'OLVIDO', 142, '#fff6e3', `stroke="${TINTA}" stroke-width="${n(w * 2.6)}" paint-order="stroke" stroke-linejoin="round"`)) + [[-440, -110], [440, -110]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="15" fill="#8f879f" stroke="${TINTA}" stroke-width="${n(w)}"/>`).join(''));
  const on = prende > 0;
  const apagado = t < 7.62;   // antes de que la voz lo nombre no se nota
  let s = r0(-560, -170, 1120, 340, '#5a3f74', w, 34) + r0(-528, -138, 1056, 276, '#3a2a52', w * 0.7, 24);
  'AMNESIA'.split('').forEach((q, i) => {
    const x = [-419, -262, -101, 38, 164, 257, 356][i] * 1.06 + 30;
    // al principio la última A se afloja y queda chueca
    const u = i === 6 ? cl((t - 8.42) / 0.16) : 0;
    const flojo = i === 6 && t >= 8.42 ? 24 + 14 * Math.exp(-(t - 8.58) * 5) * Math.sin((t - 8.58) * 16) * (t > 8.58 ? 1 : 0) : 0;
    const parpa = apagado ? false : on || (i !== 2 && i !== 5) || Math.sin(t * 31 + i * 5) > 0.2;
    s += g(`translate(${n(x)} ${64 + 24 * u}) rotate(${n(flojo * u)} -40 -120)`, texto(0, 0, q, 170, on ? ['#ff8ac0', '#ffd45e', '#6fe6d6'][(i + Math.floor(t * 2 + 1e-6)) % 3] : parpa ? '#ffe2a0' : '#6d5f86', `stroke="${TINTA}" stroke-width="${n(w * 2.4)}" paint-order="stroke" stroke-linejoin="round"`));
  });
  for (let i = 0; i < 12; i++) for (const y of [-154, 154]) { const vivo = on ? (i + (y > 0 ? 1 : 0) + Math.floor(t * 4 + 1e-6)) % 2 : !apagado && azar(i + y) > 0.55; s += `<circle cx="${-506 + i * 92}" cy="${y}" r="13" fill="${vivo ? '#ffd98a' : '#6d5f86'}" stroke="${TINTA}" stroke-width="${n(w * 0.7)}"/>`; }
  return s;
});
const casa = (c: Cam, t: number, dia: boolean) => {
  const [BLANCO, BLANCO2, BLANCO3] = dia ? DIA_B : NOCHE_B;
  let s = caja3(c, -2150, -1150, 0, 1080, 3780, 4800, [BLANCO, BLANCO2, BLANCO3]) + caja3(c, 1250, 2100, 0, 1250, 3820, 4800, [BLANCO, BLANCO2, BLANCO3]) + caja3(c, -1150, 1250, 0, 1900, FACHADA, 5000, [BLANCO, BLANCO2, BLANCO3]);
  const ventana = (x: number, y: number, z: number, a: number, h: number) => parado(c, x, y, z, (w) => r0(-a / 2, -h, a, h, dia ? '#5b6b86' : '#ffd98a', w, 6) + tr(`M0 ${-h}V0M${-a / 2} ${-h / 2}H${a / 2}`, w * 0.8) + r0(-a / 2 - a * 0.48, -h - 8, a * 0.46, h + 16, '#3f8f8a', w, 4) + r0(a / 2 + 2, -h - 8, a * 0.46, h + 16, '#3f8f8a', w, 4) + r0(-a / 2 - 20, 0, a + 40, 26, BLANCO2, w, 6));
  s += ventana(-560, 640, FACHADA - 4, 230, 300) + ventana(-1650, 480, 3776, 220, 280) + ventana(1660, 560, 3816, 230, 300);
  // vigas de sabina, puerta y farol
  s += parado(c, 50, 1800, FACHADA - 4, (w) => Array.from({length: 9}, (_, i) => `<circle cx="${-1080 + i * 270}" cy="0" r="34" fill="#a87040" stroke="${TINTA}" stroke-width="${n(w)}"/>`).join(''));
  s += parado(c, 250, 0, FACHADA - 5, (w) => `<path d="M-250 0V-760A250 250 0 0 1 250 -760V0Z" fill="#a87040" stroke="${TINTA}" stroke-width="${n(w * 1.4)}"/><path d="M-196 0V-750A196 196 0 0 1 196 -750V0Z" fill="${dia ? '#3a2a30' : '#5a2f55'}" stroke="${TINTA}" stroke-width="${n(w)}"/>`);
  // buganvilia
  s += parado(c, 1130, 0, 3860, (w) => tr('M20 0Q-20 -500 60 -900T-60 -1500', w * 2.4, '#7d5a4e') + Array.from({length: 17}, (_, i) => `<circle cx="${n(-40 + (azar(i) - 0.5) * 300)}" cy="${n(-700 - i * 58)}" r="${n(70 + azar(i + 30) * 40)}" fill="${i % 4 ? '#e0468a' : '#4f8a62'}" stroke="${TINTA}" stroke-width="${n(w * 0.8)}"/>`).join(''));
  return s;
};
const barda = (c: Cam, dia: boolean) => [-1, 1].map((l) => {
  const [BLANCO, BLANCO2, BLANCO3] = dia ? DIA_B : NOCHE_B;
  const [a, b] = l < 0 ? [-3100, -1290] : [400, 3100];
  return caja3(c, a, b, 0, 430, 1400, 1490, [BLANCO, BLANCO2, BLANCO3]) + caja3(c, l < 0 ? -1300 : 300, l < 0 ? -1160 : 440, 0, 900, 1390, 1510, [BLANCO, BLANCO2, BLANCO3]) + parado(c, l < 0 ? -1230 : 370, 900, 1440, (w) => `<circle cx="0" cy="-72" r="70" fill="#ffd98a" stroke="${TINTA}" stroke-width="${n(w)}"/>` + r0(-44, -16, 88, 18, '#7a6ca6', w, 4));
}).join('');
/** barda de piedra del camino: solo en las tomas desde afuera */
const piedra = (c: Cam) => {
  let s = caja3(c, -5200, 6400, 0, 480, -350, -230, ['#c2b49b', '#d9cdb6', '#a99b83']);
  s += parado(c, 0, 0, -352, (w) => { let o = ''; for (let f = 0; f < 4; f++) for (let i = -24; i < 30; i++) { const x = i * 210 + (f % 2) * 100 + azar(i + f * 60) * 40; if (azar(i * 3 + f) > 0.35) o += `<path d="M${n(x)} ${-f * 116 - 16}q90 22 176 -4q24 -42 -6 -80q-92 -20 -170 4q-22 36 0 80Z" fill="${['#cfc2aa', '#b8aa91', '#d6cab3'][Math.floor(azar(i + f * 9) * 3)]}" stroke="${TINTA}" stroke-width="${n(w * 0.8)}"/>`; } return o; });
  return s;
};
const mancha = (c: Cam, x: number, y: number, z: number, rx: number, ry: number, op: number) => { const [X, Y, k] = proy(c, [x, y, z]); return `<ellipse cx="${n(X)}" cy="${n(Y)}" rx="${n(rx * k)}" ry="${n(ry * k)}" fill="url(#amnTibia)" opacity="${op}"/>`; };
const TIBIA = '<defs><radialGradient id="amnTibia"><stop offset="0" stop-color="#ffc56b" stop-opacity=".9"/><stop offset=".45" stop-color="#ffc56b" stop-opacity=".45"/><stop offset="1" stop-color="#ffc56b" stop-opacity="0"/></radialGradient></defs>';
/** luz tibia sobre la pared: detrás del DJ, en las ventanas y alrededor de la puerta */
const halos = (c: Cam, id: string) => { const [x0, y0] = proy(c, [-1148, 1898, FACHADA]); const [x1, y1] = proy(c, [1248, 0, FACHADA]); return `<clipPath id="${id}ha"><rect x="${n(x0)}" y="${n(y0)}" width="${n(x1 - x0)}" height="${n(y1 - y0)}"/></clipPath><g clip-path="url(#${id}ha)">` + mancha(c, CAB_X + 60, 900, FACHADA - 6, 1000, 900, 0.75) + mancha(c, 250, 620, FACHADA - 6, 760, 820, 0.5) + '</g>'; };
/** charcos de luz en el piso */
const charcos = (c: Cam) => ([[CAB_X, 2900, 1000, 0.2], [250, 3500, 620, 0.17], [-1230, 1240, 520, 0.16], [370, 1240, 520, 0.16], [-430, 2100, 760, 0.12]] as [number, number, number, number][]).filter((q) => q[1] - c.z > 300).map(([x, z, rx, op]) => { const [X, Y, k] = proy(c, [x, 0, z]); const ry = Math.min(rx * k * 0.3, rx * k * c.y / (z - c.z) * 0.8); return `<ellipse cx="${n(X)}" cy="${n(Y)}" rx="${n(rx * k * 1.15)}" ry="${n(ry * 1.15)}" fill="url(#amnTibia)" opacity="${n(op * 3)}"/>`; }).join('');
/** placa con el año, abajo al centro */
const placa = (t: number, a: number, b: number, s: string) => { if (t < a || t > b) return ''; const u = golpe(t - a, 1); return g(`translate(540 1440) scale(${n(u)})`, r0(-190, -78, 380, 156, '#2c2647', 7, 20) + texto(0, 40, s, 112, '#dcff2e')); };
const reloj = (c: Cam, t: number) => parado(c, 290, 700, 1388, (w) => r0(0, -16, 60, 32, '#7a6ca6', w) + `<circle cx="0" cy="0" r="104" fill="#fffaf0" stroke="${TINTA}" stroke-width="${n(w * 1.5)}"/>` + [0, 90, 180, 270].map((a) => tr(`M${n(Math.sin(a * Math.PI / 180) * 76)} ${n(-Math.cos(a * Math.PI / 180) * 76)}L${n(Math.sin(a * Math.PI / 180) * 90)} ${n(-Math.cos(a * Math.PI / 180) * 90)}`, w)).join('') + tr('M0 0H50', w * 1.6) + tr(`M0 0L${n(74 * Math.sin((t - 15.6) * 0.1))} ${n(-74 * Math.cos((t - 15.6) * 0.1))}`, w * 1.2) + `<circle r="9" fill="#e0553f"/>`);
const cuelgan = (c: Cam, t: number, on: boolean): Cosa[] => [[-1230, -1100], [370, 1100]].map(([x0, x1], k) => {
  const p = Array.from({length: 15}, (_, i) => { const u = i / 14; return [mezcla(x0, x1, u), mezcla(1010, 1640, u) - 900 * u * (1 - u), mezcla(1440, FACHADA - 60, u)] as P3; }).filter((q) => q[2] - c.z > 350);
  if (p.length < 2) return {z: 0, s: ''};
  let s = tr(`M${p.map((q) => proy(c, q).slice(0, 2).map(n).join(' ')).join('L')}`, 3.5);
  p.forEach((q, i) => { const [X, Y, e] = proy(c, q); if (i % 2) s += foco3(X, Y + 22 * e, on ? ['#ff5fa8', '#ffb52e', '#38d6c4'][(i + Math.floor(t * 2 + 1e-6)) % 3] : azar(i + k * 5) > 0.5 ? '#ffd98a' : '#7a6ca6', cl(9 * e, 2, 11)); });
  return {z: 2600, s};
});
/** cabina del DJ: tarima, mesa con dos platos y bocinas; la mano del caracol cae sobre la mesa */
const CAB_X = -1000;
const cabina = (c: Cam, t: number, on: number): Cosa[] => {
  const late = on * Math.pow(1 - ((t / PULSO) % 1), 3);
  const boc = (x: number) => caja3(c, x - 170, x + 170, 0, 900, 3300, 3560, ['#3a3358', '#5a5080', '#2c2647']) + parado(c, x, 450, 3298, (w) => [[190, 118], [-190, 96]].map(([y, r]) => `<circle cy="${y}" r="${n(r + 10 * late)}" fill="#5a5080" stroke="${TINTA}" stroke-width="${n(w)}"/><circle cy="${y}" r="${n(r * 0.5 + 12 * late)}" fill="#2c2647" stroke="${TINTA}" stroke-width="${n(w)}"/>`).join(''));
  const plato = (x: number) => { const [X, Y, s] = proy(c, [x, 566, 3330]); const k = ln(s); return `<g transform="translate(${n(X)} ${n(Y)}) scale(1 .3)"><circle r="${n(122 * s)}" fill="#2c2647" stroke="${TINTA}" stroke-width="${n(k * 1.4)}"/><circle r="${n(44 * s)}" fill="#c4474a" stroke="${TINTA}" stroke-width="${n(k)}"/>` + tr(`M0 0L${n(Math.cos(t * 6) * 104 * s)} ${n(Math.sin(t * 6) * 104 * s)}`, k, '#a59cc6') + '</g>'; };
  return [
    {z: 3560, s: boc(CAB_X - 760) + boc(CAB_X + 780)},
    {z: 3200, s: caja3(c, CAB_X - 480, CAB_X + 520, 0, 560, 3220, 3440, ['#b4553f', '#8a6a4e', '#8c3a30']) + plato(CAB_X - 250) + plato(CAB_X + 270) + parado(c, CAB_X + 20, 280, 3218, (w) => { let o = ''; for (let i = 0; i < 7; i++) o += `<circle cx="${-420 + i * 140}" cy="0" r="${n(48 + 10 * late * (i % 2))}" fill="${i % 2 ? '#ffb52e' : '#38b6a6'}" stroke="${TINTA}" stroke-width="${n(w)}"/>`; return o; })},
  ];
};
const vinil = (x: number, y: number, r: number) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#2c2647" stroke="${TINTA}" stroke-width="9"/><circle cx="${x}" cy="${y}" r="${n(r * 0.42)}" fill="#ffb52e" stroke="${TINTA}" stroke-width="7"/><circle cx="${x}" cy="${y}" r="7" fill="${TINTA}"/>`;
/** DJ: dos dibujos que cabecean con el golpe, y los gestos que le toquen */
const GESTOS_K: [number, number, string][] = [[18.3, 19.1, 'encoge'], [19.1, 20.2, 'disco'], [26.5, 27.5, 'una'], [31, 31.9, 'una'], [37.25, 38.35, 'una']];
const dj = (t: number, x: number, y: number, z: number, e?: number): Act => {
  const q = GESTOS_K.find(([a, b]) => t >= a && t < b);
  const b = Math.floor((t + 1e-6) / PULSO);
  const fiesta = t < T_LUZ || t >= T_DROP;
  const k = q?.[2] ?? (fiesta ? `baila-${b % 2 + 1}` : `mezcla-${b % 2 + 1}`);
  return {h: 'k', k, x, y, z, e, u: q ? t - q[0] : t - b * PULSO, f: q ? 0.9 : 0.7, sombra: 0, ...(k === 'disco' ? {tras: vinil(735, 446, 112)} : {})};
};
/** mesa de bar con la silla ya encima: hora de cerrar */
const mesita = (c: Cam, x: number, z: number, i: number): Cosa => ({z, s: parado(c, x, 0, z, (w) => `<ellipse cx="0" cy="0" rx="210" ry="24" fill="#120d24" opacity=".5"/>` + r0(-14, -480, 28, 480, '#8f879f', w) + pol([[-130, 0], [130, 0], [40, -40], [-40, -40]], '#8f879f', w) + `<ellipse cx="0" cy="-490" rx="230" ry="40" fill="#f1e6cf" stroke="${TINTA}" stroke-width="${n(w)}"/>` + g(`translate(0 -500) scale(${i % 2 ? -1 : 1} 1)`, tr('M-90 -40L-120 -420M90 -40L130 -420', w * 4) + tr('M-90 -40L-120 -420M90 -40L130 -420', w * 2, '#3f8f8a') + r0(-130, -56, 260, 40, '#3f8f8a', w, 10) + pol([[-130, -50], [-92, -50], [-150, 190], [-190, 180]], '#4fa39d', w)))});
/** escoba en coordenadas del dibujo */
const escoba = (x: number, y: number, a: number) => g(`translate(${x} ${y}) rotate(${a})`, r0(-11, -430, 22, 780, '#d9a96a', 8, 8) + pol([[-52, 340], [52, 340], [96, 500], [-96, 500]], '#efb93f', 8) + tr('M-50 372H50M-34 400L-52 494M0 400V494M34 400L52 494', 6));
/** lata que rueda: da tumbos */
const lataRueda = (c: Cam, x: number, z: number): Cosa => { const a = x / 62; return {z, s: parado(c, x, 0, z, () => `<ellipse cx="0" cy="0" rx="86" ry="14" fill="#120d24" opacity=".5"/>` + g(`translate(0 ${n(-62 - 16 * Math.abs(Math.sin(a)))}) rotate(${n(a * 57.3)}) scale(1.3)`, r0(-31, -56, 62, 112, '#c9d2dc', 6.5, 9) + r0(-31, -30, 62, 62, '#e0553f', 6.5) + tr('M-14 0L-4 -12L6 6L16 -6', 6, '#f7efe0')))}; };
/** escalera de tijera donde se sube el filósofo */
const SUBE = 340;
const escalera = (c: Cam, x: number, z: number): Cosa => ({z: z + 2, s: parado(c, x, 0, z, (w) => tr(`M-120 ${-SUBE}L-210 0M120 ${-SUBE}L210 0`, w * 5) + tr(`M-120 ${-SUBE}L-210 0M120 ${-SUBE}L210 0`, w * 3, '#c98d56') + r0(-190, -124, 380, 30, '#d9a96a', w, 6) + r0(-164, -236, 328, 30, '#d9a96a', w, 6) + r0(-190, -SUBE, 380, 42, '#e6bd84', w, 8))});
const martillo = (x: number, y: number, a: number) => g(`translate(${x} ${y}) rotate(${a})`, r0(-11, -150, 22, 210, '#d9a96a', 8, 6) + r0(-66, -196, 132, 58, '#8f879f', 8, 10));

/** «cincuenta»: el número entra con la palabra */
const T_50 = 31.2;
/** pared de selva detrás del escenario */
const selva = (c: Cam) => { let s = ''; for (let f = 0; f < 2; f++) for (let i = -9; i < 10; i++) { const x = i * 620 + (f ? 300 : 0) + azar(i + f * 40) * 200; const z = 8200 - f * 1200; s += parado(c, x, 0, z, (w) => g(`scale(${n(1.9 + azar(i * 3 + f) * 0.9)})`, `<ellipse cx="0" cy="-280" rx="430" ry="${n(430 + azar(i + f) * 160)}" fill="${f ? '#2f6b5e' : '#28554f'}" stroke="${TINTA}" stroke-width="${n(w)}"/>` + (i % 2 === f ? palmera(w / 2, azar(i + 5) - 0.5) : ''))); } return s; };
/** hojas pegadas a la lente, en las orillas; nunca sobre una cara */
const hojas = (t: number, abre: number) => [-1, 1].map((l) => g(`translate(${540 + l * (560 + 260 * abre)} 0) scale(${-l} 1)`, [[980, -38, 520], [1240, -12, 600], [1500, 12, 640], [1760, -30, 620]].map(([y, a, L], i) => g(`translate(-60 ${y}) rotate(${n(a + 2.5 * Math.sin(t * 1.5 + i + l))})`, `<path d="M0 0Q${L * 0.45} ${-130 - i * 8} ${L * 0.72} -10Q${L * 0.45} 120 0 0Z" fill="${i % 2 ? '#1f4a48' : '#19393f'}" stroke="${TINTA}" stroke-width="7"/>` + tr(`M10 0Q${L * 0.35} -14 ${L * 0.66} -8`, 5, '#2f6b5e'))).join(''))).join('');
/* ------------------------------------------------ el festival, con la fiesta prendida o con la luz de limpieza */
const SW: [number, number] = [1560, 2300];   // donde se para la paloma junto al interruptor
/** palanca: baja = hay fiesta, sube = se prende la luz */
const interruptor = (c: Cam, sube: number): Cosa => ({z: SW[1] + 4, s: parado(c, SW[0] + 640, 0, SW[1], (w) => r0(-22, -520, 44, 520, '#7a6ca6', w) + r0(-150, -960, 300, 460, '#efb93f', w, 26) + r0(-104, -900, 120, 340, '#3a3358', w, 14) + r0(-120, -1066, 240, 100, '#fff6e3', w, 12) + texto(0, -990, 'LUZ', 72, TINTA) + texto(74, -830, 'ON', 44, TINTA) + texto(72, -600, 'OFF', 38, TINTA) + `<circle cx="78" cy="-724" r="24" fill="${sube > 0.5 ? '#fff6c0' : '#8c3a30'}" stroke="${TINTA}" stroke-width="${n(w)}"/>`)});
const manija = (c: Cam, sube: number) => parado(c, SW[0] + 556, 0, SW[1] - 1, (w) => { const y = mezcla(-640, -800, sube); return tr(`M0 -730L-6 ${n(y)}`, w * 5) + tr(`M0 -730L-6 ${n(y)}`, w * 3, '#b9b2cc') + `<circle cx="-6" cy="${n(y)}" r="34" fill="#e0553f" stroke="${TINTA}" stroke-width="${n(w)}"/>`; });
/** con la luz prendida, tres se dan la vuelta y se van */
const seVa = (k: string, x: number, t: number, i: number): Partial<Act> => { const d = ({cangrejo: -1, lavadora: 1, gotico: 1} as Record<string, 1 | -1>)[k]; const u = t - 1.92 - (k === 'gotico' ? 0.1 : 0); if (!d || u < 0) return {}; const s = 1050 * Math.pow(u, 1.1); return {x: x + d * s, v: d, ...andaF(s, i)}; };
/** quién baila en el festival: [quién, x, z, tamaño, hacia dónde ve] */
const PISTA: [string, number, number, number, 1 | -1][] = [['cangrejo', -430, 2900, 1.25, 1], ['lavadora', 1180, 2950, 1.15, -1], ['sapo', -1180, 2500, 1.12, 1], ['veterano', 1720, 2700, 1.15, -1], ['hielo', -1700, 3050, 1.12, 1], ['polilla', 2150, 3050, 1.1, -1], ['puercoespin', -880, 3200, 1.1, 1], ['gotico', 760, 3300, 1.12, -1]];
const festival = (c: Cam, t: number, id: string, src: Src, o: {prendida?: boolean; cincuenta?: boolean; gente?: boolean}): {fondo: string; cosas: Cosa[]; tapa: string} => {
  const tf = o.prendida ? 0 : 16 + t;     // el reloj del festival: después de 16 hay música
  const col = luz(tf, 16);
  const late = o.prendida ? 0 : Math.pow(1 - ((t / PULSO) % 1), 2);
  const cosas: Cosa[] = [
    {z: 9000, s: selva(c) + escenario(c, tf)},
    ...[[-2300, 5200, 0.6], [2250, 5400, -0.5], [-2700, 3600, -0.4], [2700, 3900, 0.7], [-2300, 2100, 0.5], [2900, 2000, -0.6], [-1500, 1000, 0.3], [2200, 900, -0.4]].filter((q) => o.gente !== false || q[1] > 2500).map(([x, z, k]) => ({z, s: parado(c, x, 0, z, (w) => palmera(w, k * 2))})),
    ...([[-2250, 2700, '#efb93f', '#d8514a'], [2950, 2800, '#38b6a6', '#f1e6cf']] as [number, number, string, string][]).map(([x, z, a, b]) => ({z, s: parado(c, x, 0, z, (w) => carpa(w, a, b))})),
    {z: 3900, s: bocinas(c, -1230, tf) + bocinas(c, 1430, tf)},
    actua(c, t, id, src, dj(o.prendida ? 20.3 : t, MESA.x - 60, TARIMA.y + 215, MESA.z + 260), 40),
    {z: MESA.z, s: mesa(c, tf)},
    ...matas(c).filter((q) => q.z > 2700 || q.z < 1000), ...guirnaldas(c, tf).filter((q) => q.z > 1500),
    ...(o.gente === false ? [] : PISTA.map(([k, x, z, e, v], i) => actua(c, t, id, src, {h: 'f', k, x, z, e, v, ...(o.prendida ? seVa(k, x, t, i) : {}), ...(o.prendida ? {mira: [cl((440 - x) * v / 90, -9, 9), 0] as [number, number], cierra: 0} : bota(t, i))}, i))),
  ];
  if (o.cincuenta && t >= T_50) cosas.push({z: 4940, s: parado(c, 0, TARIMA.y, 4940, (w) => g(`translate(0 -2060) scale(${n((1 + 0.035 * late) * (1 + 0.5 * Math.exp(-(t - T_50) * 14)))})`, texto(0, 150, '50', 620, '#fff6e3', `stroke="${TINTA}" stroke-width="${n(w * 5)}" paint-order="stroke" stroke-linejoin="round"`) + texto(0, 400, 'AÑOS', 210, '#ffd45e', `stroke="${TINTA}" stroke-width="${n(w * 4)}" paint-order="stroke" stroke-linejoin="round"`)))});
  const rayos = o.prendida ? '' : [-1500, -700, 700, 1500].map((x, i) => { const [X, Y, s] = proy(c, [x, 1500, 4900]); const a = 0.55 * Math.sin(t * 1.6 + i * 1.4); const w = 60 * s; const L = 2300; return pol([[X - w, Y], [X + w, Y], [X + w + Math.sin(a) * L + 170, Y - L], [X - w + Math.sin(a) * L - 170, Y - L]], ['#ff5fa8', '#38d6c4', '#ffb52e', '#ff5fa8'][(i + Math.floor(t * 2 + 1e-6)) % 4], 0, `opacity="${n(0.3 + 0.2 * late)}"`); }).join('');
  return {
    fondo: cielo(c, LUNA) + rayos + suelo(c) + (o.prendida ? r0(-20, -20, 1120, 1960, '#fff3cf', 0, 0, 'opacity=".34"') + [-900, 1500].map((x) => { const [X, Y, s] = proy(c, [x, 0, 3300]); return pol([[X - 60, -40], [X + 60, -40], [X + 1500 * s, Y], [X - 1500 * s, Y]], '#fffbe6', 0, 'opacity=".4"'); }).join('') : r0(-50, c.hor, 1180, 1500, col, 0, 0, `opacity="${n(0.16 + 0.14 * late)}"`)), cosas,
    tapa: o.prendida ? r0(-20, -20, 1120, 1960, '#fff3cf', 0, 0, 'opacity=".07"') : r0(-20, -20, 1120, 1960, '#6f63c4', 0, 0, 'opacity=".2" style="mix-blend-mode:multiply"'),
  };
};
const ibiza = (c: Cam, t: number, id: string, src: Src, o: {dia?: boolean; fiesta?: boolean; afuera?: boolean; cabina?: boolean; barda?: boolean}): {fondo: string; cosas: Cosa[]; tapa: string} => {
  const late = o.fiesta ? Math.pow(1 - ((t / PULSO) % 1), 2) : 0;
  const cosas: Cosa[] = [
    ...[[-3000, 5200, 1], [2900, 5300, -1], [-3300, 3000, -1], [3300, 3100, 1], [-4600, 4200, 0], [4700, 4400, 1]].map(([x, z, k]) => ({z: Math.max(z, FACHADA + 1200), s: parado(c, x, 0, z, (w) => pino(w, k))})),
    {z: FACHADA + 1000, s: casa(c, t, !!o.dia)},
    ...(o.dia ? [] : [{z: FACHADA - 10, s: letrero(c, t, 'amnesia', 0, o.fiesta ? 1 : 0)}, {z: FACHADA + 999, s: halos(c, id)}]),
    {z: 1490, s: o.barda === false ? '' : barda(c, !!o.dia)},
    ...(o.cabina === false ? [] : [...cabina(c, t, t >= 15.5 || o.fiesta ? 1 : 0), actua(c, t, id, src, {...dj(t, CAB_X - 60, 250, 3480), filo: t >= 18.1 && t < 20.2 ? 9 : 0}, 41)]),
    ...(o.dia ? [] : cuelgan(c, t, !!o.fiesta)),
  ];
  if (o.afuera) cosas.push({z: -300, s: piedra(c)});
  const rayos = o.fiesta ? [-1500, -500, 600, 1500].map((x, i) => { const [X, Y, s] = proy(c, [x, 1700, 4900]); const a = 0.5 * Math.sin(t * 1.6 + i * 1.4); const w = 70 * s; const L = 2300; return pol([[X - w, Y], [X + w, Y], [X + w + Math.sin(a) * L + 170, Y - L], [X - w + Math.sin(a) * L - 170, Y - L]], ['#ff5fa8', '#38d6c4', '#ffb52e', '#ff5fa8'][(i + Math.floor(t * 2 + 1e-6)) % 4], 0, `opacity="${n(0.3 + 0.2 * late)}"`); }).join('') : '';
  return {
    fondo: cielo2(c, !!o.dia, t) + rayos + campo(c, !!o.dia) + (o.dia ? '' : TIBIA + charcos(c)), cosas,
    tapa: (o.fiesta ? r0(-20, -20, 1120, 1960, luz(t, T_DROP), 0, 0, `opacity="${n(0.06 + 0.09 * late)}"`) : '') + (o.dia ? r0(-20, -20, 1120, 1960, '#ffe9b8', 0, 0, 'opacity=".28" style="mix-blend-mode:multiply"') : r0(-20, -20, 1120, 1960, '#6f63c4', 0, 0, `opacity="${o.fiesta ? 0.24 : 0.42}" style="mix-blend-mode:multiply"`)),
  };
};

/* ------------------------------------------------ quién hace qué en cada toma */
const paloma = (t: number, l: [number, string, number][], z = PZ): Act => { const q = toca(l, t); return {h: 'p', k: q[1], x: q[2], z, u: t - q[0]}; };
/** la cadena con la paloma que la mueve; su mano va por delante */
const conCadena = (c: Cam, t: number, id: string, src: Src, p: Act, mueve: number[]): Cosa[] => {
  const m = p.k.startsWith('cadena') ? MANO[p.k] : undefined;
  let mano = '';
  if (m) {
    const s = actua(c, t, `${id}m`, src, {...p, sombra: 0}, 50).s;
    const [X, Y, k] = proy(c, [p.x, 0, p.z]);
    const [d, cx, piso, e] = medidas(p);
    void d;
    const [mx, my] = [X + (m[0] - cx) * e * k, Y - (piso - m[1]) * e * k];
    const [R, r] = [78 * e * k, 17 * e * k];
    mano = `<clipPath id="${id}mc"><path clip-rule="evenodd" d="M${n(mx - R)} ${n(my)}a${n(R)} ${n(R)} 0 1 0 ${n(2 * R)} 0a${n(R)} ${n(R)} 0 1 0 ${n(-2 * R)} 0ZM${n(mx - r)} ${n(my)}a${n(r)} ${n(r)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-2 * r)} 0Z"/></clipPath><g clip-path="url(#${id}mc)">${s}</g>`;
  }
  return [{z: GANCHO[2] + 1, s: posteBajo(c, GANCHO[0])}, {z: GANCHO[2], s: cadenaCon(c, p, t, mueve) + mano}, actua(c, t, id, src, p, 50)];
};
const entre = (t: number, a: number, b: number) => suave((t - a) / (b - a));
/** los que ya se iban: [quién, x al empezar, z, tamaño, cuándo se da cuenta] */
const SE_VAN: [string, number, number, number, number][] = [['zopilote', 1560, 560, 1.12, 25.12], ['flamenca', 880, 700, 1.12, 25.22], ['armadillo', -560, 640, 1.12, 25.3], ['veterano', -1080, 540, 1.12, 25.18]];
const [VEL, REGRESA, CORRE] = [360, 25.55, 1500];
const camino = (t: number, x0: number, oye: number) => { const s = x0 + VEL * (Math.min(t, oye) - 21.6); return t < REGRESA ? s : s - CORRE * Math.pow(t - REGRESA, 1.25); };
const T_OYE = 24.45;
/** los que se meten: [quién, x al empezar, x en la puerta, cuándo arranca] */
const ENTRAN: [string, number, number, number][] = [['flamenca', 420, -140, 25.55], ['armadillo', -1300, -800, 25.62], ['zopilote', 560, -60, 25.8], ['veterano', -1420, -720, 25.88]];
const tlacCamino = (t: number): Act => {
  const x0 = 250;
  const x = camino(t, x0, T_OYE);
  // regresa caminando hacia atrás, sin voltear
  if (t >= REGRESA) return {h: 't', k: `camina-${hojaT(x)}`, x, z: 420};
  if (t >= T_OYE) { const q = toca([[T_OYE, 'escucha'], [25.2, 'vista-3']], t); return {h: 't', k: q[1], x, z: 420, u: t - q[0]}; }
  return {h: 't', k: `camina-${hojaT(x)}`, x, z: 420};
};
/** ondas de la música que salen de la casa */
const ondas = (c: Cam, t: number) => { const [X, Y, s] = proy(c, [CAB_X, 700, 3300]); return [0, 1, 2, 3].map((i) => { const u = ((t / (PULSO * 4) + i / 4) % 1); return `<circle cx="${n(X)}" cy="${n(Y)}" r="${n((500 + 3600 * u) * s)}" fill="none" stroke="${['#ff5fa8', '#ffd45e', '#38d6c4', '#ffd45e'][i]}" stroke-width="${n(26 * (1 - u) + 5)}" opacity="${n(0.75 * (1 - u))}"/>`; }).join(''); };

type V4 = [number, number, number, number];   // x, z, alto, horizonte
interface Toma {t: number; a: V4; b: V4; hace: (c: Cam, t: number, id: string, src: Src) => {fondo: string; cosas: Cosa[]; tapa: string}}
const mas = (m: {fondo: string; cosas: Cosa[]; tapa: string}, ...l: Cosa[]) => ({...m, cosas: [...m.cosas, ...l]});
const GENTE_DROP: [string, number, number, number, 1 | -1][] = [['zopilote', 560, 2050, 1.12, -1], ['armadillo', -900, 2250, 1.12, 1], ['gotico', 60, 2550, 1.12, -1], ['flamenca', 980, 2600, 1.12, -1], ['senora-bano', -420, 2700, 1.12, 1], ['taquero', 1420, 2350, 1.12, -1], ['luciernaga', -1500, 2500, 1.15, 1], ['veterano', 420, 3000, 1.15, -1], ['cangrejo', 1650, 2950, 1.1, -1], ['alpaca', -180, 3080, 1.1, 1]];
/** ¿te vas o te quedas?: ella tiene la mano en la palanca, se miran y la suelta */
const FINAL: Toma['hace'] = (c, t, id, src) => {
  const suelta = t >= 40.35;
  const p: Act = t < 38.75 ? {h: 'p', k: 'pulsera-3', x: SW[0], z: SW[1], u: t - 38} : !suelta ? {h: 'p', k: 'pulsera-4', x: SW[0], z: SW[1], u: t - 38.75, mira: t > 39.6 ? [14, -6] : [0, 0]} : t < 40.7 ? {h: 'p', k: 'pulsera-2', x: SW[0], z: SW[1], u: t - 40.35} : {h: 'p', k: 'vista-1', x: SW[0], z: SW[1], u: t - 40.7, cierra: t > 40.95 && t < 41.07 ? 1 : 0};
  const tl: Act = {h: 't', x: SW[0] + 1180, z: SW[1] - 40, v: -1, ...(t < 38.9 ? baila(t) : {k: t < 39.4 ? 'vista-3' : 'vista-2', u: t - (t < 39.4 ? 38.9 : 39.4)})};
  return mas(festival(c, t, id, src, {gente: false}), interruptor(c, 0), {z: SW[1] - 1, s: manija(c, 0)}, actua(c, t, id, src, p, 50), actua(c, t, id, src, tl, 90));
};
const TOMAS: Toma[] = [
  // 1. todos bailan; la paloma sube la palanca; se quedan congelados y él sigue
  {t: 0, a: [430, 560, 1010, 930], b: [440, 820, 1010, 930], hace: (c, t, id, src) => mas(festival(c, t, id, src, {}), actua(c, t, id, src, {h: 't', x: 440, z: 2300, ...baila(t)}, 30))},
  {t: 1, a: [1930, 560, 900, 860], b: [1930, 740, 900, 860], hace: (c, t, id, src) => { const p: Act = t < 1.42 ? {h: 'p', k: 'pulsera-4', x: SW[0], z: SW[1], u: t - 0.9} : {h: 'p', k: 'alto', x: SW[0] - 20, z: SW[1], u: t - 1.42, f: 1.4}; return mas(festival(c, t, id, src, {gente: false}), interruptor(c, 0), {z: SW[1] - 1, s: manija(c, suave((t - 1.38) / 0.09))}, actua(c, t, id, src, p, 50)); }},
  {t: T_LUZ, a: [380, 60, 1200, 860], b: [400, 400, 1150, 880], hace: (c, t, id, src) => mas(festival(c, t, id, src, {prendida: true}), actua(c, t, id, src, {h: 't', x: 440, z: 2300, ...baila(t)}, 30))},
  // 2. Ibiza: nadie. La única clienta es una lata, y la paloma la revisa
  {t: 2.58, a: [-150, -2700, 1700, 760], b: [-180, -2050, 1560, 780], hace: (c, t, id, src) => { const p = toca([[2, 'guardia'], [3.5, 'vista-1']], t); return mas(ibiza(c, t, id, src, {}), ...conCadena(c, t, id, src, {h: 'p', k: p[1], x: PX, z: PZ, u: t - p[0]}, [-9])); }},
  {t: 4.2, a: [120, 470, 210, 1190], b: [90, 520, 200, 1190], hace: (c, t, id, src) => mas(ibiza(c, t, id, src, {}), lataRueda(c, 190 + 330 * Math.pow(1 - cl(t - 4.2), 1.7), 1000), ...conCadena(c, t, id, src, {h: 'p', k: 'guardia', x: PX, z: PZ}, [-9]))},
  {t: 5.2, a: [-230, -1060, 880, 770], b: [-290, -900, 880, 770], hace: (c, t, id, src) => {
    const p = paloma(t, [[5, 'guardia', PX], [5.62, 'alto', PX - 40], [6.15, 'lista', PX], [6.72, 'cadena-3', PX], [6.86, 'cadena-4', PX], [7, 'cadena-5', -540], [7.14, 'cadena-6', -740]]);
    const entra = cl((t - 7.18) / 0.42);
    const x = 190 - 560 * entra;
    return mas(ibiza(c, t, id, src, {}), lataRueda(c, x, t < 7.18 ? 1130 : mezcla(1130, 1700, entra)), ...conCadena(c, t, id, src, p, [6.86, 7, 7.14]));
  }},
  {t: 7.6, a: [250, 1500, 1500, 960], b: [250, 1850, 1500, 960], hace: (c, t, id, src) => mas(ibiza(c, t, id, src, {}))},
  // 3. 1976: el filósofo y su letrero
  {t: 9.22, a: [-60, 0, 1200, 880], b: [-110, 420, 1250, 890], hace: (c, t, id, src) => {
    const pega = t < 9.75 ? -1 : Math.floor((t - 9.75) / 0.22);
    const k = pega < 0 ? 'cuelga' : pega % 2 ? 'martillo-2' : 'martillo-1';
    const m = k === 'cuelga' ? '' : k === 'martillo-1' ? martillo(82, 170, -28) : martillo(520, 268, 62);
    const e = mas(ibiza(c, t, id, src, {dia: true, cabina: false}), {z: FACHADA - 10, s: letrero(c, t, 'tabla')}, escalera(c, -700, 3780), actua(c, t, id, src, {h: 'g', k, x: -700, y: SUBE, z: 3780, u: pega < 0 ? 1 : t - 9.75 - pega * 0.22, f: 0.5, sombra: 0, tras: k === 'martillo-1' ? m : '', sobre: k === 'martillo-2' ? m : ''}, 60));
    return {...e, tapa: e.tapa + placa(t, 9.35, 11.5, '1976')};
  }},
  {t: 11.5, a: [-560, 2250, 1650, 900], b: [-550, 2360, 1650, 900], hace: (c, t, id, src) => mas(ibiza(c, t, id, src, {dia: true, cabina: false}), {z: FACHADA - 10, s: letrero(c, t, 'tabla')}, escalera(c, -700, 3780), actua(c, t, id, src, {h: 'g', k: 'juzga', x: -700, y: SUBE, z: 3780, u: t - 11.4, sombra: 0}, 60))},
  {t: 12.42, a: [-30, 300, 1420, 900], b: [-30, 520, 1420, 900], hace: (c, t, id, src) => {
    const q = toca([[12.42, 'listo'], [14.12, 'juzga'], [14.62, 'blanco']], t);
    const u = t - T_CAE;
    const cae = u < -0.5 ? 0 : u < 0 ? 0.02 * Math.sin((t - 14) * 40) : 1 - Math.exp(-u * 5) * Math.cos(u * 13);
    return mas(ibiza(c, t, id, src, {dia: true, cabina: false}), {z: FACHADA - 10, s: letrero(c, t, 'taller', cae)}, escalera(c, -700, 3780), actua(c, t, id, src, {h: 'g', k: q[1], x: -700, y: SUBE, z: 3780, u: t - q[0], sombra: 0, cierra: t > 14.85 && t < 14.97 ? 1 : 0}, 60));
  }},
  {t: 15.05, a: [-520, 2150, 1600, 900], b: [-520, 2200, 1600, 900], hace: (c, t, id, src) => mas(ibiza(c, t, id, src, {dia: true, cabina: false}), {z: FACHADA - 10, s: letrero(c, t, 'taller', 1)}, escalera(c, -700, 3780), actua(c, t, id, src, {h: 'g', k: 'libreta', x: -700, y: SUBE, z: 3780, u: t - 15.05, sombra: 0}, 60))},
  // 4. hora de cerrar: ella cierra, él no
  {t: 15.55, a: [-320, -1420, 950, 790], b: [-330, -1250, 950, 790], hace: (c, t, id, src) => { const e = mas(ibiza(c, t, id, src, {}), {z: 1385, s: reloj(c, t)}, mesita(c, 820, 2500, 0), mesita(c, 1500, 3000, 1),
    ...conCadena(c, t, id, src, {...paloma(t, [[15, 'cadena-5', -560], [15.85, 'cadena-4', -360], [16.1, 'cadena-7', -171], [16.4, 'cadena-2', -171], [16.62, 'cadena-8', -232], [17.2, 'vista-1', -190], [17.42, 'vista-4', -100]]), v: t >= 17.42 ? -1 : 1}, [15.85, 16.1])); return {...e, tapa: e.tapa + placa(t, 15.65, 16.8, '1984')}; }},
  {t: 18.1, a: [-930, 1330, 1130, 960], b: [-930, 1560, 1130, 960], hace: (c, t, id, src) => ibiza(c, t, id, src, {})},
  {t: 20.2, a: [40, -420, 1150, 830], b: [10, -170, 1150, 830], hace: (c, t, id, src) => mas(ibiza(c, t, id, src, {barda: false}), mesita(c, 1250, 2950, 0), mesita(c, 560, 3250, 1),
    actua(c, t, id, src, {h: 'f', k: 'senora-bano', x: -560, z: 2350, ...bota(t, 0, 0.8)}, 70), actua(c, t, id, src, {h: 'f', k: 'taquero', x: 50, z: 2450, ...bota(t, 1, 0.8), tras: escoba(30, 560, 4)}, 71), actua(c, t, id, src, {h: 'f', k: 'sonidista', x: 660, z: 2300, v: -1, e: 1.15, ...bota(t, 2, 0.8)}, 72))},
  // 5. se oye afuera; los que ya se iban regresan
  {t: 21.6, a: [250, -2550, 1250, 800], b: [520, -2450, 1250, 800], hace: (c, t, id, src) => { const m = ibiza(c, t, id, src, {afuera: true}); return {...mas(m, {z: 1300, s: ondas(c, t)}, ...SE_VAN.map(([k, x0, z, e, oye], i) => { const x = camino(t, x0, oye); return actua(c, t, id, src, {h: 'f', k, x, z, e, ...andaF(x, i)}, 80 + i); }), actua(c, t, id, src, tlacCamino(t), 90))}; }},
  {t: 23.4, a: [1010, -1400, 1080, 840], b: [1360, -1260, 1080, 840], hace: (c, t, id, src) => mas(ibiza(c, t, id, src, {}), {z: 1300, s: ondas(c, t)}, ...SE_VAN.map(([k, x0, z, e, oye], i) => { const x = camino(t, x0, oye); return actua(c, t, id, src, {h: 'f', k, x, z, e, ...andaF(x, i)}, 80 + i); }), actua(c, t, id, src, tlacCamino(t), 90))},
  {t: 24.95, a: [900, -2500, 1250, 800], b: [350, -2350, 1250, 800], hace: (c, t, id, src) => mas(ibiza(c, t, id, src, {afuera: true, fiesta: t > 26.2}), {z: 1300, s: ondas(c, t)},
    ...SE_VAN.map(([k, x0, z, e, oye], i) => { const x = camino(t, x0, oye); const ve = t >= oye + 0.12; return actua(c, t, id, src, {h: 'f', k, x, z, e, v: ve ? -1 : 1, u: t - (ve ? oye + 0.12 : oye), f: 1, ...(t < oye || t > REGRESA ? andaF(x * (t > REGRESA ? 0.8 : 1), i) : {})}, 80 + i); }), actua(c, t, id, src, tlacCamino(t), 90))},
  {t: 25.6, a: [-430, -1200, 1100, 820], b: [-430, -560, 1120, 830], hace: (c, t, id, src) => {
    const e = ibiza(c, t, id, src, {fiesta: t > 26.2});
    const gente = ENTRAN.map(([k, x0, x1, sale], i) => { const u = cl((t - sale) / 0.62); return actua(c, t, id, src, {h: 'f', k, x: mezcla(x0, x1, suave(cl(u * 1.5))), z: mezcla(850, 2500, u), e: 1.12, v: x0 > -430 ? -1 : 1, ...andaF(u * 1500, i)}, 80 + i); });
    // el tlacuache entra de espaldas, viéndonos, como si no fuera con él
    const zt = mezcla(760, 1750, cl((t - 25.72) / 0.78));
    const h = (((-Math.floor(zt / 640 * 8)) % 8) + 8) % 8 + 1;
    return mas(e, ...gente, actua(c, t, id, src, {h: 't', k: `frente-${h}`, x: -430, z: zt}, 90));
  }},
  // 6. nace el after
  {t: T_DROP, a: [-260, -300, 1350, 850], b: [-230, 150, 1300, 860], hace: (c, t, id, src) => mas(ibiza(c, t, id, src, {fiesta: true}), ...GENTE_DROP.map(([k, x, z, e, v], i) => actua(c, t, id, src, {h: 'f', k, x, z, e, v, ...bota(t, i, 1.2)}, 100 + i)), actua(c, t, id, src, {h: 't', x: -230, z: 1900, ...baila(t - T_DROP)}, 90))},
  {t: 28.5, a: [-240, -640, 930, 840], b: [-290, -500, 930, 840], hace: (c, t, id, src) => {
    const p = paloma(t, [[28, 'alto', PX - 40], [29.05, 'vista-1', PX], [29.55, 'baila-1', PX]]);
    const fila = ['mosca', 'alpaca', 'grandote', 'murcielago', 'promotor', 'casete', 'sapo'].map((k, i) => { const x = 790 + i * 640 - 1500 * (t - 28.35); return actua(c, t, id, src, {h: 'f', k, x, z: 1950 + (i % 2) * 130, e: 1.1, v: -1, ...andaF(x, i)}, 110 + i); });
    return mas(ibiza(c, t, id, src, {fiesta: true}), ...fila, {z: GANCHO[2] + 1, s: posteBajo(c, GANCHO[0])}, actua(c, t, id, src, {...p, cierra: t > 29.25 && t < 29.4 ? 1 : p.k === 'vista-1' ? 0 : undefined}, 50));
  }},
  // 7. Tulum
  {t: 30, a: [0, -900, 1900, 1110], b: [0, 500, 1500, 1110], hace: (c, t, id, src) => { const e = festival(c, t, id, src, {cincuenta: true}); return {...e, tapa: hojas(t, 0.62 + 0.1 * (t - 30)) + e.tapa}; }},
  {t: 32.2, a: [150, -520, 960, 890], b: [175, -340, 940, 905], hace: (c, t, id, src) => {
    const pone = t >= 32.95;
    const p: Act = {h: 'p', k: t < 32.6 ? 'pulsera-4' : t < 33.4 ? 'pulsera-7' : 'pulsera-8', x: PX, z: PZ, sy: t < 33.4 ? 0.95 : 1, u: t - (t < 32.6 ? 32 : t < 33.4 ? 32.6 : 33.4)};
    const m = MANO[p.k];
    const tl: Act = {h: 't', k: 'lata-3', x: 626, z: 1340, v: -1, sy: 1.04, tras: g('translate(753 563) scale(1.25)', r0(-31, -56, 62, 112, '#c9d2dc', 6.5, 9) + r0(-31, -30, 62, 62, '#e0553f', 6.5)), sobre: pone ? g('translate(612 575) rotate(4)', r0(39, -31, 34, 62, '#ff5fa8', 5, 5)) + g('translate(668 606) scale(-1 1) rotate(-6)', r0(-112, 0, 224, 84, '#fffaf0', 6, 10) + texto(0, 59, '2 ENE', 48, '#d0307a')) : ''};
    let mano = '';
    if (m) { const [X, Y, k] = proy(c, [p.x, 0, p.z]); const [, cx, piso, e] = medidas(p); const [mx, my, R] = [X + (m[0] - cx) * e * k, Y - (piso - m[1]) * e * 0.95 * k, 74 * e * k]; mano = `<clipPath id="${id}pc"><circle cx="${n(mx)}" cy="${n(my)}" r="${n(R)}"/></clipPath><g clip-path="url(#${id}pc)">${actua(c, t, `${id}q`, src, {...p, sombra: 0}, 50).s}</g>`; }
    const b = actua(c, t, id, src, tl, 90);
    return mas(festival(c, t, id, src, {gente: false}), {...b, s: b.s + mano}, actua(c, t, id, src, p, 50));
  }},
  {t: 33.95, a: [330, -1400, 1500, 900], b: [180, -400, 1450, 900], hace: (c, t, id, src) => {
    const z = 700 + 900 * (t - 33.95);
    const i = Math.floor(z / VUELTA.atras * 8 + 1e-6) % 8;
    const e = mas(festival(c, t, id, src, {}), ...[[-460, 1500, 0.5], [1060, 1450, -0.5], [-900, 2500, 0.4], [1500, 2600, -0.4]].map(([x, zz, k]) => ({z: zz, s: parado(c, x, 0, zz, (w) => g('scale(1.5)', palmera(w / 1.5, k)))})), actua(c, t, id, src, {h: 't', k: `atras-${i + 1}`, x: 260, z, y: -CERCA[i % 4]}, 90));
    return {...e, tapa: hojas(t, 0.2 + 0.2 * (t - 33.95)) + e.tapa};
  }},
  // 8. ¿te vas o te quedas?
  {t: 35.5, a: [430, 560, 1000, 900], b: [430, 740, 1010, 900], hace: (c, t, id, src) => mas(festival(c, t, id, src, {}), actua(c, t, id, src, {h: 't', x: 440, z: 2300, ...(t < 35.95 ? baila(t) : {k: 'vista-1', u: t - 35.95}), cierra: t > 36.35 && t < 36.47 ? 1 : 0}, 90))},
  {t: 37, a: [MESA.x + 40, 1900, 1450, 1010], b: [MESA.x + 40, 2080, 1450, 1010], hace: (c, t, id, src) => festival(c, t, id, src, {gente: false})},
  {t: 38.35, a: [SW[0] + 590, -620, 950, 930], b: [SW[0] + 590, -380, 930, 930], hace: (c, t, id, src) => FINAL(c, t, id, src)},
  {t: 40.1, a: [2050, 1010, 760, 900], b: [2050, 1090, 760, 900], hace: (c, t, id, src) => FINAL(c, t, id, src)},
  {t: 40.75, a: [SW[0] + 590, -420, 930, 930], b: [SW[0] + 590, -340, 930, 930], hace: (c, t, id, src) => FINAL(c, t, id, src)},
  {t: 41.25, a: [560, -320, 1100, 900], b: [430, 560, 1010, 930], hace: (c, t, id, src) => mas(festival(c, t, id, src, {}), actua(c, t, id, src, {h: 't', x: 440, z: 2300, ...baila(t, 3)}, 30), actua(c, t, id, src, t < 41.85 ? {h: 'p', x: 1080, z: 2480, ...baila(t, 3)} : {h: 'p', k: `camina-${Math.floor((t - 41.85) * 14) % 8 + 1}`, x: 1080 + 1500 * Math.pow(t - 41.85, 1.15), z: 2480}, 50))},
];
export function escenaAmnesia(t0: number, id: string, src: Src) {
  const t = cl(t0, 0, DURA_Z - 0.001);
  const i = TOMAS.reduce((a, q, k) => (t >= q.t ? k : a), 0);
  const q = TOMAS[i];
  const u = cl((t - q.t) / ((TOMAS[i + 1]?.t ?? DURA_Z) - q.t));
  const [x, z, y, hor] = q.a.map((a, k) => mezcla(a, q.b[k], mezcla(u, suave(u), 0.5)));
  const fiesta = t < T_LUZ || t >= T_DROP;
  const c: Cam = {x, y, z: z + (fiesta ? 34 * Math.pow(1 - ((t / PULSO) % 1), 3) : 0), hor, f: FOCO};
  const m = q.hace(c, t, id, src);
  const l = m.cosas.filter((v) => v.s).sort((a, b) => b.z - a.z);
  // destello al prender la luz y al entrar la música
  const destello = [T_LUZ, T_DROP].map((d) => (t >= d && t < d + 0.2 ? r0(-20, -20, 1120, 1960, '#fffaf0', 0, 0, `opacity="${n(0.8 * (1 - (t - d) / 0.2))}"`) : '')).join('');
  return m.fondo + l.map((v) => v.s).join('') + m.tapa + destello;
}
