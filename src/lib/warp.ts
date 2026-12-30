import {random} from 'remotion';
import {type Animo, BANDA, C as ELENCO, fiestero, type Fiestero, largo, peludo, plumon, TINTA} from './elenco';
import {camara, pincel, type Toma} from './pincel';
import {dibujaRaver, PISO, posar, type RaverProps} from './raver';
import {add, at, cl, mix, mul, n1, norm, RAD, type V} from './volumen';

const INK = TINTA;

/**
 * Dos noches en la misma bodega, en plano: 2000 (vino y focos ámbar, techo de dos aguas, casi nadie) y 2026 (morado y tubos LED, llena).
 * El Veterano actúa; Plumón y Peludo bailan, Larguirucho es el DJ (src/lib/elenco.ts).
 * Los marcos de la bodega se tuercen al cambiar de año y el volante es la puerta. Mundo en px: x a la derecha, y hacia abajo, z hacia la cámara.
 */
export interface Letrero {
  t: number;
  out: number;
  txt: string[];
  size: number;
  at: [number, number, number];
  /** de dónde sale volando */
  desde?: [number, number, number];
  gira?: number;
}
export type VolanteModo = 'bolsa' | 'cae' | 'piso' | 'mano' | 'izq' | 'no';
export interface WarpProps extends RaverProps {
  tomas: Toma[];
  /** tiempos musicales sin bombo */
  rests?: Array<[number, number]>;
  /** [segundo, año de la mitad izquierda, año de la mitad derecha]: 0 = 2000, 1 = 2026 */
  epoca: Array<[number, 0 | 1, 0 | 1]>;
  /** torsión de la bodega [segundo, grados por marco] */
  tuerce?: Array<[number, number]>;
  /** desde qué segundo tiene canas */
  canas: Array<[number, boolean]>;
  volante: Array<[number, VolanteModo]>;
  /** boleto azul en la mano derecha */
  boleto?: [number, number];
  /** disco en el dedo: aparece y sale volando */
  disco?: [number, number];
  letreros?: Letrero[];
  /** cómo reaccionan Plumón y Peludo: [segundo, ánimo, mirada x, mirada y] */
  animos?: Array<[number, Animo['tipo'], number, number]>;
  /** oscurece el fondo y a los amigos para que mande lo que trae en la mano */
  velo?: [number, number];
  /** golpe: rayos, volantes cayendo y todos brincan */
  golpe?: number;
  /** segundo en que acaba el video: antes se apagan los rayos y bajan los brazos para enlazar con el inicio */
  fin?: number;
}
type Prop = {c: V; u: V; v: V; r: number};

const C = {lime: '#dcff2e', amber: '#ffa51f', orange: '#ff5a1f', pink: '#ff3f9e', blue: '#2b46ff', sky: '#7f9cff', red: '#ff2e4d'};
const TONO = [[C.amber, C.pink, C.orange], [C.blue, C.red, C.sky]];
/** pared cerca → pared al fondo, piso, mueble, filo del mueble y gente, por año */
const MUNDO = [
  {cerca: '#7a1558', fondo: '#f0527a', piso: '#5e1048', mueble: '#7a1a55', filo: '#ffb03a', gente: ['#5e0f49', '#7a1b5f']},
  {cerca: '#3a20b8', fondo: '#8a66ff', piso: '#2b178f', mueble: '#3a21b4', filo: '#8fa2ff', gente: ['#180b58', '#21116e']},
];
const tinte = (a: string, c: string, k: number) => `#${[1, 3, 5].map((i) => Math.round(mix(parseInt(a.slice(i, i + 2), 16), parseInt(c.slice(i, i + 2), 16), cl(k))).toString(16).padStart(2, '0')).join('')}`;
const CX = 540;
/** medio ancho de la nave */
const ANCHO = 1250;
const f2 = (d: string, c: string) => `<path d="${d}" fill="${c}"/>`;
const suave = (u: number) => u * u * (3 - 2 * u);
const pista = (k: Array<[number, number]> | undefined, t: number) => {
  if (!k?.length || t <= k[0][0]) return k?.[0]?.[1] ?? 0;
  for (let i = 1; i < k.length; i++) if (t <= k[i][0]) return mix(k[i - 1][1], k[i][1], suave((t - k[i - 1][0]) / (k[i][0] - k[i - 1][0])));
  return k[k.length - 1][1];
};
const ultimo = <T extends [number, ...unknown[]]>(k: T[], t: number) => k.reduce((a, q) => (q[0] <= t + 1e-6 ? q : a), k[0]);

/* ------------------------------------------------------------------ volante y boleto (dibujo original, no copia el de 2000) */
const puerta = (k: number, col: string, w: number) => `<path d="M${-0.62 * k} ${0.62 * k}V${-0.2 * k}L0 ${-0.62 * k}L${0.62 * k} ${-0.2 * k}V${0.62 * k}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linejoin="round"/>`;
const volanteArte = (id: string) => `<rect x="-1" y="-1.45" width="2" height="2.9" rx=".05" fill="${C.orange}" stroke="${INK}" stroke-width=".05"/><g clip-path="url(#${id})"><rect x="-1" y="-1.45" width="2" height="2.9" fill="#ff7a2a"/><circle cx=".55" cy="-.95" r=".95" fill="${C.amber}"/><path d="M-1 .3L1 -.35V1.45H-1Z" fill="${C.pink}"/><g transform="translate(0 .1)"><path d="M-.62 .62V-.2L0 -.62L.62 -.2V.62Z" fill="#2a0f3f"/>${puerta(1, '#fff1d6', 0.07)}${puerta(0.74, C.amber, 0.06)}${puerta(0.52, C.orange, 0.05)}${puerta(0.34, C.pink, 0.04)}<path d="M-.12 .13V-.04L0 -.12L.12 -.04V.13Z" fill="#fff1d6"/></g></g><text x="0" y="-1.02" font-family="Unbounded" font-weight="800" font-size=".31" text-anchor="middle" fill="${INK}" textLength="1.78" lengthAdjust="spacingAndGlyphs">TIME WARP</text><text x="0" y="-.7" font-family="Unbounded" font-weight="800" font-size=".31" text-anchor="middle" fill="${INK}" textLength="1.4" lengthAdjust="spacingAndGlyphs">MÉXICO</text><rect x="-.88" y=".9" width="1.76" height=".4" rx=".06" fill="${INK}"/><text x="0" y="1.2" font-family="JetBrains Mono" font-weight="800" font-size=".29" text-anchor="middle" fill="${C.lime}">27.05.2000</text>`;
const reversoArte = (id: string) => `<rect x="-1" y="-1.45" width="2" height="2.9" rx=".05" fill="${C.pink}" stroke="${INK}" stroke-width=".05"/><g clip-path="url(#${id})"><path d="M-1 -.5L1 -1.2V1.45H-1Z" fill="${C.orange}"/><path d="M-1 1L1 .3V1.45H-1Z" fill="${C.amber}"/>${puerta(1.25, '#fff1d6', 0.1)}${puerta(0.8, '#fff1d6', 0.1)}</g>`;
const boletoArte = `<path d="M-1 -1.45H1V-.3A.12 .12 0 0 0 1 -.06V1.45H-1V-.06A.12 .12 0 0 0 -1 -.3Z" fill="${C.blue}" stroke="${INK}" stroke-width=".05"/><path d="M-1 1.45L1 .2V1.45Z" fill="${C.red}"/><path d="M-.86 -.18H.86" stroke="#fff" stroke-width=".04" stroke-dasharray=".1 .08"/><text x="0" y="-.88" font-family="Unbounded" font-weight="800" font-size=".42" text-anchor="middle" fill="#fff">NOV</text><text x="0" y="-.42" font-family="Unbounded" font-weight="800" font-size=".4" text-anchor="middle" fill="#fff">2026</text><path d="M-.6 .95V.15H.6V.95M-.36 .95V.38H.36V.95" fill="none" stroke="#fff" stroke-width=".07"/>`;

/* ------------------------------------------------------------------ gente: siluetas enteras */
interface Fulano {
  i: number;
  x: number;
  z: number;
  e: 0 | 1;
}
/** cuánto se corre el escenario de 2026 a la derecha del centro, y a qué profundidad está */
const ESC = 300;
const ZESC = -1720;
/** al fondo del 2026, siluetas: hacen bulto entre los fiesteros a color y el escenario */
const GENTE: Fulano[] = Array.from({length: 36}, (_, i): Fulano => {
  const fila = Math.floor(i / 12);
  return {i, x: CX + ((i % 12) - 5.5) * 205 + (random(`gx${i}`) - 0.5) * 90 + (fila % 2) * 90, z: -1240 - fila * 150 - random(`gz${i}`) * 60, e: 1};
});
/** fiesteros a color: [personaje, x desde el centro, z, talla, año, volteado]. El 2000 está casi vacío a propósito */
interface Fan {
  q: Fiestero;
  x: number;
  z: number;
  k: number;
  e: 0 | 1;
  s: 1 | -1;
  fase: number;
}
const ropaDe = (i: number, j: number): Fiestero => ({...BANDA[i], ropa: BANDA[j].ropa, ropa2: BANDA[j].ropa2, pantalon: BANDA[(j + 3) % 8].pantalon, tinte: BANDA[(i + 5) % 8].tinte});
const FANS: Fan[] = ([
  // 2026: junto al Veterano, atrás y más atrás
  [BANDA[0], -860, -250, 1.3, 1, 1], [BANDA[3], 850, -240, 1.34, 1, -1],
  [BANDA[2], -1130, -560, 1.3, 1, 1], [BANDA[5], -690, -600, 1.3, 1, -1], [BANDA[1], -285, -640, 1.32, 1, 1], [BANDA[7], 300, -620, 1.34, 1, -1], [BANDA[6], 690, -600, 1.32, 1, 1], [BANDA[4], 1110, -570, 1.36, 1, -1],
  [ropaDe(3, 6), -960, -930, 1.32, 1, 1], [ropaDe(6, 2), -500, -960, 1.34, 1, -1], [ropaDe(0, 4), -60, -980, 1.3, 1, 1], [ropaDe(2, 1), 500, -950, 1.32, 1, -1], [ropaDe(5, 0), 930, -930, 1.3, 1, 1],
  // 2000: cuatro gatos
  [BANDA[2], 700, -640, 1.3, 0, -1], [BANDA[0], -760, -1050, 1.3, 0, 1], [BANDA[5], 380, -1130, 1.3, 0, -1],
] as Array<[Fiestero, number, number, number, 0 | 1, 1 | -1]>).map(([q, x, z, k, e, d], i) => ({q, x: CX + x, z, k, e, s: d, fase: (i % 2) + random(`ff${i}`) * 0.12})).sort((a, c) => a.z - c.z);
/** de espaldas, hasta adelante: solo en los planos abiertos del 2026 */
const DEESPALDAS: Fan[] = ([[7, -700, 420, 1.2], [1, -400, 520, 1.16], [5, 30, 560, 1.1], [4, 440, 520, 1.16], [2, 760, 420, 1.2]] as number[][]).map(([i, x, z, k]) => ({q: ropaDe(i, (i + 3) % 8), x: CX + x, z, k, e: 1, s: 1, fase: i % 2}));

const BARRIDO = 0.18;
/** Cuando media bodega cambia de año, el cambio barre la imagen en unos cuadros (en los giros de marcos lo tapa el giro). Solo se parte el mundo: el elenco se dibuja una vez, encima. */
export function drawWarp(p: WarpProps, t: number, uid: string): string {
  const i = p.epoca.findIndex((e, j) => j > 0 && t >= e[0] && t < e[0] + BARRIDO);
  if (i < 0 || Math.abs(pista(p.tuerce, t)) > 3) return cuadroWarp(p, t, uid, ultimo(p.epoca, t));
  const [antes, ahora] = [p.epoca[i - 1], p.epoca[i]];
  const u = suave((t - ahora[0] + 1 / 60) / BARRIDO);
  // al 2000 entra desde la orilla izquierda; al volver, se retira hacia ella
  const vuelve = ahora[1] === 1;
  const x = 720 * (vuelve ? 1 - u : u);
  const lado = (id: string, d: string, e: Epoca) => `<clipPath id="${uid}${id}"><path d="${d}"/></clipPath><g clip-path="url(#${uid}${id})">${cuadroWarp(p, t, `${uid}${id}`, e, 'mundo')}</g>`;
  return lado('bi', `M-200 -200H${n1(x + 62)}L${n1(x - 58)} 2120H-200Z`, vuelve ? antes : ahora) + lado('bd', `M${n1(x + 60)} -200H1280V2120H${n1(x - 60)}Z`, vuelve ? ahora : antes) + cuadroWarp(p, t, `${uid}el`, ahora, 'elenco');
}

type Epoca = [number, 0 | 1, 0 | 1];
function cuadroWarp(p: WarpProps, t: number, uid: string, epoca: Epoca, capa: 'todo' | 'mundo' | 'elenco' = 'todo'): string {
  const pulso = (x: number) => {
    const b = (x * p.bpm) / 60;
    const rest = !!p.rests?.some(([a, z]) => b >= a - 0.02 && b < z - 0.02);
    return {b, rest, hit: rest ? 0 : Math.exp(-(b - Math.floor(b + 1e-6)) * 4)};
  };
  const {b: tb, hit, rest} = pulso(t);
  const golpe = p.golpe ?? 1e9;
  const after = t - golpe;
  const fin = p.fin ?? 1e9;
  const queda = 1 - cl((t - fin + 1.1) / 0.8);
  const boom = after >= 0 ? Math.exp(-after * 2.4) : 0;
  const [, eI, eD] = epoca;
  const viejo = ultimo(p.canas, t)[1];
  const giro = pista(p.tuerce, t);
  const solo = p.rests?.length ? cl((tb - p.rests[0][0]) * 2) * (tb < p.rests[0][1] ? 1 : 0) : 0;
  const cam = camara(p.tomas, t);
  const zoom = cam.zoom * (1 + 0.01 * hit + 0.05 * boom * Math.cos(after * 16));
  const partido = eI !== eD;
  const b = pincel(uid, {...cam, zoom}, {left: C.sky, right: C.pink, l: 0, r: 0, edge: INK});
  const {P, D, w2, poly, decal} = b;
  const W = posar(p, t);
  const ojo = cam.to[2] + 1700;

  /* ================================================================ bodega */
  let fondo = '';
  // marcos: dos mitades, cada una con el año que le toca
  const media = (s: number, e: number, z: number): V[] => {
    const a = (giro * (z / 240) * RAD);
    const [ca, sa] = [Math.cos(a), Math.sin(a)];
    const pt = (x: number, y: number): V => [CX + x * ca - (y - 980) * sa, 980 + x * sa + (y - 980) * ca, z];
    const [h1, h0] = e ? [-120, -120] : [260, -330];
    return [pt(s * ANCHO, PISO), pt(s * ANCHO, mix(PISO, h1, 0.5)), pt(s * ANCHO, h1), pt((s * ANCHO) / 2, (h1 + h0) / 2), pt(0, h0), pt(0, PISO)];
  };
  const lados = [[-1, eI], [1, eD]] as Array<[number, 0 | 1]>;
  const onda = (j: number) => pulso(((tb - Math.abs(j) * 0.09) * 60) / p.bpm).hit;
  const tono = (e: number, j: number) => TONO[e][(((j + (after >= 0 && queda > 0 && e ? Math.floor(tb) : 0)) % 3) + 3) % 3];
  const LEJOS = -2640;
  const cercaZ = Math.floor((ojo - 420) / 240) * 240;
  // paredes: una casita dentro de otra, cada vez más clara
  lados.forEach(([s, e]) => (fondo += `<path d="M${s < 0 ? -400 : 1480} -400V2400H${n1(w2([CX, 900, -200])[0])}V-400Z" fill="${MUNDO[e].cerca}"/>`));
  for (let z = cercaZ; z >= LEJOS; z -= 240) {
    const j = Math.round(-z / 240);
    lados.forEach(([s, e]) => {
      const c = tinte(MUNDO[e].cerca, MUNDO[e].fondo, (cl(-z / 2400) ** 0.8) * (0.86 + 0.14 * onda(j)) + (j % 2 ? 0.05 : 0));
      // un filito del mismo color tapa la costura entre mitades
      fondo += `<path d="${poly(media(s, e, z))}" fill="${c}"${partido ? '' : ` stroke="${c}" stroke-width="1.5"`}/>`;
    });
  }
  // piso: tiras que se prenden con el bombo, como pista
  for (let z = cercaZ; z > LEJOS; z -= 240) {
    const j = Math.round(-z / 240);
    lados.forEach(([s, e]) => {
      const [a, q] = [media(s, e, z), media(s, e, z - 240)];
      const c = tinte(tinte(MUNDO[e].piso, MUNDO[e].fondo, 0.1 + 0.4 * cl(-z / 2600) + (j % 2 ? 0.1 : 0)), tono(e, j), 0.26 * onda(j) * (1 - solo));
      fondo += `<path d="${poly([a[0], a[5], q[5], q[0]])}" fill="${c}"${partido ? '' : ` stroke="${c}" stroke-width="1.5"`}/>`;
    });
  }
  const marco = (z: number) => {
    const j = Math.round(-z / 240);
    if (z > ojo - 260 || j % 2) return '';
    const kk = w2([CX, 900, z])[2];
    return lados.map(([s, e]) => {
      const d = poly(media(s, e, z).slice(0, 5), false);
      const q = onda(j) * (1 - solo) + 0.5 * boom;
      const c = tinte(tinte(MUNDO[e].cerca, MUNDO[e].fondo, 0.5), tono(e, j / 2), 0.55 + 0.45 * q);
      if (e) return `<path d="${d}" fill="none" stroke="${c}" stroke-width="${n1((24 + 14 * q) * kk)}" stroke-linejoin="round"/>`;
      return `<path d="${d}" fill="none" stroke="${MUNDO[0].piso}" stroke-width="${n1(40 * kk)}" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${solo ? tinte(c, MUNDO[0].cerca, 0.5 * solo) : c}" stroke-width="${n1((23 + 9 * q) * kk)}" stroke-linecap="round" stroke-dasharray="0.1 ${n1(96 * kk)}"/>`;
    }).join('');
  };
  for (let z = LEJOS; z <= -240; z += 240) fondo += marco(z);

  // rayos y ondas del golpe: detrás del escenario, para que no crucen la cara del DJ
  if (after >= 0 && queda > 0 && !partido) {
    for (let i = 0; i < 8; i++) {
      const s = i % 2 ? 1 : -1;
      const a = -s * (0.25 + 0.17 * Math.floor(i / 2) + 0.14 * Math.sin(t * 1.5 + i));
      const o: V = [CX + s * 640, 470, -900];
      fondo += `<path d="${poly([o, [o[0] + Math.sin(a) * 2400, o[1] + Math.cos(a) * 2000, 200]], false)}" stroke="${i % 3 ? C.sky : C.red}" stroke-width="7" opacity="${(0.55 * cl(after * 6) * queda).toFixed(2)}"/>`;
    }
    const c0 = w2([CX, 960, -1900]);
    const rr = 1500 * (1 - Math.exp(-after * 3.2));
    if (after < 0.6) fondo += `<circle cx="${n1(c0[0])}" cy="${n1(c0[1])}" r="${n1(rr)}" fill="none" stroke="${C.lime}" stroke-width="${n1(120 * Math.exp(-after * 5))}"/><circle cx="${n1(c0[0])}" cy="${n1(c0[1])}" r="${n1(rr * 0.72)}" fill="none" stroke="#fff" stroke-width="${n1(70 * Math.exp(-after * 6))}"/>`;
  }

  // al fondo, la mesa del DJ y sus bocinas
  const caja = (x: number, y: number, z: number, w: number, h: number, f: string, st: string) => `<path d="${poly([[x - w / 2, y - h, z], [x + w / 2, y - h, z], [x + w / 2, y, z], [x - w / 2, y, z]])}" fill="${f}" stroke="${st}" stroke-width="${n1(11 * w2([x, y, z])[2])}" stroke-linejoin="round"/>`;
  const bocinas = (s: number, e: number, z: number) => {
    let q = '';
    for (let i = 0; i < 4; i++) {
      const y = PISO - i * 262;
      q += caja(CX + s * 900, y, z, 320, 256, MUNDO[e].mueble, INK);
      const c = P([CX + s * 900, y - 128, z + 2]);
      q += decal(c, D([1, 0, 0]), D([0, 1, 0]), 102, `<circle r="1" fill="${INK}" stroke="${TONO[e][i % 3]}" stroke-width=".16"/><circle r="${(0.6 + 0.14 * hit).toFixed(3)}" fill="${MUNDO[e].mueble}"/><circle r=".24" fill="${TONO[e][i % 3]}"/>`);
    }
    return q;
  };
  /** los amigos bailan solos; en la pausa siguen, pero a medio tiempo */
  const amigo = (quien: 'plumon' | 'peludo' | 'dj', x: number, y: number, z: number, talla: number, piso = true) => {
    const q = w2([x, y, z]);
    if (q[0] < -420 || q[0] > 1500 || z > ojo - 500) return '';
    const [r0] = p.rests ?? [];
    const bb = r0 && tb >= r0[0] && tb < r0[1] ? r0[0] + (tb - r0[0]) / 2 : tb;
    const salto = piso && after >= 0 ? 105 * Math.abs(Math.sin(Math.PI * bb)) * cl(after * 5) * queda : 0;
    const k = q[2] * talla;
    const quienes = {plumon, peludo, dj: largo};
    const mirada: Animo = {tipo: animo, mira: [mx, my]};
    return `${piso ? `<ellipse cx="${n1(q[0])}" cy="${n1(q[1])}" rx="${n1(165 * k * (1 - salto / 260))}" ry="${n1(165 * k * Math.max(0.12, Math.sin(cam.pitch * RAD)))}" fill="${INK}" opacity=".35"/>` : ''}<g transform="translate(${n1(q[0])} ${n1(q[1] - salto * q[2])}) scale(${k.toFixed(4)})">${quienes[quien](`${uid}${quien}`, bb + (quien === 'peludo' ? 1 : 0), mirada)}</g>`;
  };
  const [, animo, mx, my] = ultimo<NonNullable<WarpProps['animos']>[number]>(p.animos ?? [[0, 'feliz', 0, 0]], t);
  const quieta = cl((14 - Math.abs(giro)) / 9);
  if (quieta > 0) {
    fondo += `<g opacity="${quieta.toFixed(2)}">`;
    if (eD) {
      // 2026: escenario principal al fondo, con pantalla LED detrás del DJ
      const [x0, z, alt] = [CX + ESC, ZESC, 760];
      const base = PISO - alt;
      const corta = partido ? `clip-path="url(#${uid}es)"` : '';
      if (partido) b.def(`<clipPath id="${uid}es"><path d="M${n1(w2([CX, 900, z])[0])} -400H1600V2400H${n1(w2([CX, 900, z])[0])}Z"/></clipPath>`);
      fondo += `<g ${corta}>` + caja(x0, base, z - 60, 1380, 860, '#1b1060', INK);
      for (let i = 0; i < 13; i++) {
        const h = 120 + 660 * cl(0.2 + 0.65 * hit * Math.abs(Math.sin(i * 2.1 + Math.floor(tb) * 1.7)) + 0.25 * Math.abs(Math.sin(t * 2.4 + i * 1.9)));
        fondo += `<path d="${poly([[x0 - 612 + i * 102, base - 16, z - 58], [x0 - 612 + i * 102, base - 16 - h, z - 58]], false)}" stroke="${[C.blue, '#5b3bff', C.pink][i % 3]}" stroke-width="${n1(70 * w2([x0, base, z])[2])}"/>`;
      }
      fondo += amigo('dj', x0 - 24, base + 420, z, 1.75, false);
      fondo += caja(x0, PISO, z + 30, 1440, alt - 60, MUNDO[1].mueble, INK) + caja(x0, base + 160, z + 34, 700, 190, MUNDO[1].mueble, INK) + caja(x0, base + 24, z + 38, 740, 64, C.pink, INK);
      for (const s of [-1, 1]) for (let j = 0; j < 4; j++) {
        const c0: V = [x0 + s * 850, PISO - 420 - j * 300, z + 40];
        fondo += caja(c0[0], c0[1] + 145, c0[2], 330, 290, MUNDO[1].mueble, INK) + decal(P(add(c0, [0, 0, 1], 3)), D([1, 0, 0]), D([0, 1, 0]), 112, `<circle r="1" fill="${INK}" stroke="${TONO[1][(j + (s > 0 ? 1 : 0)) % 3]}" stroke-width=".15"/><circle r="${(0.6 + 0.16 * hit).toFixed(3)}" fill="${MUNDO[1].mueble}"/><circle r=".24" fill="${TONO[1][(j + (s > 0 ? 1 : 0)) % 3]}"/>`);
      }
      fondo += '</g>';
    } else if (!eI) {
      fondo += amigo('dj', CX + 120, PISO - 60, -1640, 1.4, false) + caja(CX + 120, PISO, -1600, 760, 360, MUNDO[0].mueble, INK) + caja(CX + 120, PISO - 350, -1596, 800, 52, C.amber, INK);
    }
    fondo += `${eI ? '' : bocinas(-1, eI, -1300)}${eD ? '' : bocinas(1, eD, -1300)}</g>`;
  }
  // haces que barren despacio
  const haz = (o: V, a: number, ab: number, c: string, op: number) => {
    const lejosP = (e: number): V => [o[0] + Math.tan(a + e) * (PISO - o[1]), PISO, o[2]];
    return `<path d="${poly([o, lejosP(-ab), lejosP(ab)])}" fill="${c}" opacity="${op.toFixed(3)}"/>`;
  };
  if (eI && eD) for (let i = 0; i < 6; i++) fondo += haz([CX + (i - 2.5) * 430, -100, -1150], 0.42 * Math.sin(t * 0.9 + i * 1.3), 0.055, i % 2 ? C.pink : C.sky, 0.12 + 0.1 * hit + 0.16 * boom);
  else if (!eI && !eD) for (const s of [-1, 1]) fondo += haz([CX + s * 760, 120, -900], -s * (0.4 + 0.2 * Math.sin(t * 0.8 + s)), 0.09, s > 0 ? C.amber : C.pink, (0.14 + 0.09 * hit) * (1 - solo));
  // un solo foco cuando se queda bailando sin nadie: oscurece también a los amigos
  let foco = '';
  if (solo > 0) {
    foco += `<path d="M-400 -400H1480V2400H-400Z" fill="${INK}" opacity="${(0.42 * solo).toFixed(3)}"/>`;
    const o = w2([W.pelvis[0] - 60, 300, 0]);
    const c = w2([W.pelvis[0], PISO, W.pelvis[2]]);
    const r = 330 * c[2];
    foco += `<path d="M${n1(o[0])} ${n1(o[1])}L${n1(c[0] - r)} ${n1(c[1])}A${n1(r)} ${n1(r * 0.3)} 0 0 0 ${n1(c[0] + r)} ${n1(c[1])}Z" fill="#ffd9a0" opacity="${(0.17 * solo).toFixed(3)}"/><ellipse cx="${n1(c[0])}" cy="${n1(c[1])}" rx="${n1(r)}" ry="${n1(r * 0.3)}" fill="#ffd9a0" opacity="${(0.34 * solo).toFixed(3)}"/>`;
  }
  /* ================================================================ gente */
  /** gente de fondo: la misma familia de formas, en un solo tono */
  const silueta = (g: Fulano) => {
    const q = w2([g.x, PISO, g.z]);
    if (q[0] < -320 || q[0] > 1400) return '';
    const r = (n: number) => random(`gn${n}${g.i}`);
    const bb = tb - r(1) * 0.12;
    const anima = g.e ? 1 : rest ? 0.25 : 0.6;
    const salto = g.e && after >= 0 ? 50 * Math.abs(Math.sin(Math.PI * bb)) * cl(after * 5) * queda : 0;
    const dn = anima * 14 * (0.5 + 0.5 * Math.cos(2 * Math.PI * bb));
    const sw = anima * 12 * Math.cos(Math.PI * bb + (r(2) > 0.5 ? 0 : 3.1));
    const c = MUNDO[g.e].gente[g.i % 2];
    const ln = (d: string, w: number) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
    const tipo = g.i % 4;
    // [ancho del cuerpo, alto de la cadera, hombros, centro de la cabeza, radio]
    const [an, ca, ho, ce, ra] = [[104, 130, 300, 392, 74], [52, 230, 400, 478, 48], [84, 170, 330, 412, 62], [66, 200, 370, 452, 58]][tipo];
    const X = (x: number, y: number) => n1(x + sw * (y / 400));
    const Y = (y: number) => n1(-y + dn * cl(y / 130));
    let s = '';
    for (const k of [-1, 1]) s += ln(`M${X(k * an * 0.45, ca)} ${Y(ca)}L${k * (an * 0.5 + 8)} -14h${k * 16}`, tipo ? 40 : 46);
    s += f2(`M${X(-an, ca - 20)} ${Y(ca - 20)}Q${X(0, ca - 60)} ${Y(ca - 60)} ${X(an, ca - 20)} ${Y(ca - 20)}Q${X(an * 1.25, (ca + ho) / 2)} ${Y((ca + ho) / 2)} ${X(an * 0.92, ho + 14)} ${Y(ho + 14)}Q${X(0, ho + 50)} ${Y(ho + 50)} ${X(-an * 0.92, ho + 14)} ${Y(ho + 14)}Q${X(-an * 1.25, (ca + ho) / 2)} ${Y((ca + ho) / 2)} ${X(-an, ca - 20)} ${Y(ca - 20)}Z`, c);
    const [hx, hy] = [Number(X(0, ce)), Number(Y(ce))];
    s += `<circle cx="${n1(hx)}" cy="${n1(hy)}" r="${ra}" fill="${c}"/>`;
    if (tipo === 0) for (const k of [-1, 1]) s += `<circle cx="${n1(hx + k * 56)}" cy="${n1(hy - 66)}" r="34" fill="${c}"/>`;
    if (tipo === 1) s += f2(`M${n1(hx - 50)} ${n1(hy - 14)}Q${n1(hx - 50)} ${n1(hy - 66)} ${n1(hx)} ${n1(hy - 66)}Q${n1(hx + 50)} ${n1(hy - 66)} ${n1(hx + 50)} ${n1(hy - 14)}H${n1(hx - 92)}Z`, c);
    if (tipo === 2) for (const k of [-1, 1]) s += f2(`M${n1(hx + k * 20)} ${n1(hy - 50)}Q${n1(hx + k * 30)} ${n1(hy - 104)} ${n1(hx + k * 76)} ${n1(hy - 118)}Q${n1(hx + k * 76)} ${n1(hy - 60)} ${n1(hx + k * 56)} ${n1(hy - 24)}Z`, c);
    if (tipo === 3) for (let a = -100; a <= 100; a += 40) s += `<circle cx="${n1(hx + 56 * Math.sin(a * RAD))}" cy="${n1(hy - 10 - 52 * Math.cos(a * RAD))}" r="30" fill="${c}"/>`;
    for (const k of [-1, 1]) {
      // siempre arriba, o solo desde el golpe hasta poco antes del final
      const arriba = !g.e ? 0 : r(5 + k) > 0.62 ? 1 : after < 0 ? 0 : suave(cl(after * 5 - r(6)) * (1 - cl((t - fin + 1.6 - r(7)) / 0.35)));
      const wv = Math.sin(Math.PI * bb + g.i) * 14;
      const [mx, my] = [k * (an + mix(38, 26, arriba)) + wv * arriba + sw, mix(ca + 24, ce + 90 + 34 * r(8 + k), arriba)];
      s += ln(`M${X(k * an * 0.8, ho - 8)} ${Y(ho - 8)}Q${n1(k * (an + 62) + sw)} ${Y(mix(ho - 70, ho + 30, arriba))} ${n1(mx)} ${Y(my)}`, 30);
      s += `<circle cx="${n1(mx)}" cy="${Y(my)}" r="21" fill="${c}"/>`;
      if (arriba > 0.3) for (let d = -1.5; d < 2; d++) s += ln(`M${n1(mx)} ${Y(my)}L${n1(mx + d * 13 + wv * 0.4)} ${Y(my + (40 - Math.abs(d) * 4) * arriba)}`, 11);
    }
    const o = tinte(c, MUNDO[g.e].filo, 0.75);
    s += `<circle cx="${n1(hx - ra * 0.34 + sw * 0.4)}" cy="${n1(hy + 4)}" r="6.5" fill="${o}"/><circle cx="${n1(hx + ra * 0.34 + sw * 0.4)}" cy="${n1(hy + 4)}" r="6.5" fill="${o}"/>`;
    const k = q[2] * (1.62 + 0.24 * r(3));
    return `<g transform="translate(${n1(q[0])} ${n1(q[1] - salto * k)}) scale(${k.toFixed(4)})">${s}</g>`;
  };
  const gente = GENTE.filter((g) => g.e === (g.x < CX ? eI : eD) && g.z < ojo - 700).sort((a, c) => a.z - c.z);

  /** fiestero a color; con la distancia se va tiñendo del color del aire para que el Veterano mande */
  const fan = (g: Fan, id: number, espalda = false) => {
    const q = w2([g.x, PISO + (espalda ? 600 : 0), g.z]);
    if (q[0] < -380 || q[0] > 1460 || g.z > ojo - 420) return '';
    const [r0] = p.rests ?? [];
    const bb = (r0 && tb >= r0[0] && tb < r0[1] ? r0[0] + (tb - r0[0]) / 2 : tb) - g.fase * 0.999;
    const salto = g.e && after >= 0 ? 95 * Math.abs(Math.sin(Math.PI * bb)) * cl(after * 5) * queda : 0;
    const k = q[2] * g.k;
    const aire = tinte(MUNDO[g.e].cerca, MUNDO[g.e].fondo, 0.25);
    const lejos = 0.04 + 0.42 * cl(-g.z / 1200);
    // de espaldas a la cámara están a contraluz: un solo morado, más claro donde el color era claro
    const luz = (c: string) => [1, 3, 5].reduce((a, i) => a + parseInt(c.slice(i, i + 2), 16), 0) / 765;
    const color = (c: string) => (espalda ? tinte('#110a38', '#5a3fd6', c === INK ? 0 : 0.05 + 0.27 * luz(c)) : tinte(c, aire, lejos));
    const html = fiestero(`${uid}f${id}`, bb, g.q, {tipo: animo, mira: [mx * g.s, my]}, espalda).replace(/(fill|stroke)="#([0-9a-f]{3}|[0-9a-f]{6})"/g, (_, at0, c: string) => `${at0}="${color(`#${c.length === 3 ? c.replace(/./g, '$&$&') : c}`)}"`);
    return `<ellipse cx="${n1(q[0])}" cy="${n1(q[1])}" rx="${n1(150 * k)}" ry="${n1(150 * k * Math.max(0.12, Math.sin(cam.pitch * RAD)))}" fill="${INK}" opacity=".3"/><g transform="translate(${n1(q[0])} ${n1(q[1] - salto * q[2])}) scale(${(k * g.s).toFixed(4)} ${k.toFixed(4)})">${html}</g>`;
  };
  const fans = FANS.map((g, j) => (g.e === (g.x < CX ? eI : eD) ? fan(g, j) : '')).join('');
  // los de espaldas suben al abrirse el plano y se van al cerrarse
  const asoma = eI && eD ? suave(cl((0.72 - cam.zoom) / 0.08)) * suave(cl(((p.epoca.find((e) => e[0] > t)?.[0] ?? 1e9) - t) / 0.3)) * suave(cl((t - ultimo(p.epoca, t)[0]) / 0.4 + (t < 1 ? 1 : 0))) : 0;
  const espaldas = asoma > 0.01 ? `<g transform="translate(0 ${n1(620 * (1 - asoma))})">${DEESPALDAS.map((g, j) => fan(g, 40 + j, true)).join('')}</g>` : '';

  /* ================================================================ objetos */
  const Zc: V = [0, 0, 1];
  const enMano = (i: number): Prop => {
    const h = W.hands[i];
    const a = (i ? 1 : -1) * 3 + 2.4 * Math.sin(t * 2.6 + i);
    const [ca, sa] = [Math.cos(a * RAD), Math.sin(a * RAD)];
    const r = 104;
    return {c: add(h, [-(i ? 1 : -1) * r * 0.93, -34, 16]), u: [ca, sa, 0.05 * Math.sin(t * 3)], v: [-sa, ca, -0.08], r};
  };
  const enBolsa = (): Prop => ({c: at(W.chest, W.B, [-112, -44, 90]), u: norm(add(W.B.r, W.B.d, -0.16)), v: norm(add(W.B.d, W.B.r, 0.16)), r: 42});
  const piso: V = [660, PISO - 3, 250];
  const enPiso = (): Prop => ({c: piso, u: norm([0.94, 0, 0.34]), v: norm([-0.34, 0, 0.94]), r: 96});
  const pose = (m: VolanteModo, t0: number): Prop => {
    if (m === 'mano') return enMano(1);
    if (m === 'izq') return enMano(0);
    if (m === 'piso') return enPiso();
    if (m === 'cae') {
      // hoja que se mece de un lado a otro mientras baja
      const u = cl((t - t0) / 1.35);
      const [a, z] = [enBolsa(), enPiso()];
      const s = Math.sin(u * Math.PI * 3.2) * (1 - u);
      const k = cl(u * 5);
      const y = a.c[1] - 90 * Math.sin(Math.min(1, u * 4) * Math.PI) * (u < 0.25 ? 1 : 0) + (z.c[1] - a.c[1]) * u ** 1.25;
      const incl = mix(0.15, 1.5, suave(u)) + 0.7 * s;
      return {c: [mix(a.c[0], z.c[0], u) + 150 * s, y, mix(a.c[2], z.c[2], cl(u * 2)) + 40 * k * (1 - u)], u: norm([Math.cos(0.6 * s), Math.sin(0.6 * s), 0.36 * u]), v: norm([-0.34 * u, Math.cos(incl), Math.sin(incl)]), r: mix(a.r, 96, k)};
    }
    return enBolsa();
  };
  const papel = (q: Prop, arte: string) => decal(P(q.c), D(norm(q.u)), D(norm(q.v)), q.r, arte);
  const vi = p.volante.reduce((a, q, i) => (q[0] <= t + 1e-6 ? i : a), 0);
  const [vt, vm] = p.volante[vi];
  b.def(`<clipPath id="${uid}vo"><rect x="-1" y="-1.45" width="2" height="2.9" rx=".05"/></clipPath>`);
  let bolsa = '';
  let suelto = '';
  let volZ = 0;
  const guarda = cl((t - vt) / 0.24);
  if (vm === 'bolsa' && vi > 0 && p.volante[vi - 1][1] === 'izq' && guarda < 1) {
    // lo regresa a la bolsa: baja y se encoge, sin desaparecer de golpe
    const [a, z] = [pose('izq', vt), enBolsa()];
    const e = suave(guarda);
    suelto = papel({c: add(mul(a.c, 1 - e), z.c, e), u: add(mul(a.u, 1 - e), z.u, e), v: add(mul(a.v, 1 - e), z.v, e), r: mix(a.r, z.r, e)}, volanteArte(`${uid}vo`));
  } else if (vm === 'bolsa') {
    const q = enBolsa();
    const tapa = papel({...q, c: add(q.c, W.B.d, 34)}, `<rect x="-1.25" y="-.62" width="2.5" height="1.7" rx=".2" fill="#0fa898" stroke="${INK}" stroke-width=".12"/><path d="M-1.05 -.38H1.05" stroke="${C.lime}" stroke-width=".1"/>`);
    bolsa = papel(q, volanteArte(`${uid}vo`)) + tapa;
  } else if (vm !== 'no') {
    let q = pose(vm, vt);
    const u = cl((t - vt) / 0.3);
    if (vi > 0 && u < 1 && vm !== 'cae') {
      const [t0, m0] = p.volante[vi - 1];
      const a = pose(m0, t0);
      const e = suave(u);
      q = {c: add(mul(a.c, 1 - e), q.c, e), u: add(mul(a.u, 1 - e), q.u, e), v: add(mul(a.v, 1 - e), q.v, e), r: mix(a.r, q.r, e)};
    }
    volZ = q.c[2];
    // cae por el reverso; al recogerlo se voltea y enseña la fecha
    const vuelta = vm === 'mano' ? Math.cos(Math.PI * (1 - u)) : vm === 'izq' ? 1 : -1;
    suelto = papel(q, `<g transform="scale(${Math.max(0.04, Math.abs(vuelta)).toFixed(3)} 1)">${vuelta > 0 ? volanteArte(`${uid}vo`) : reversoArte(`${uid}vo`)}</g>`);
    if (vm === 'piso' || vm === 'cae') {
      const s = w2([q.c[0], PISO, q.c[2]]);
      suelto = `<ellipse cx="${n1(s[0])}" cy="${n1(s[1] + 6)}" rx="${n1(100 * s[2])}" ry="${n1(30 * s[2])}" fill="${INK}" opacity="${(0.5 * cl(1 - (PISO - q.c[1]) / 900)).toFixed(2)}"/>` + suelto;
    }
  }
  // pulgar que agarra el papel
  const pulgar = (i: number) => {
    const h = W.hands[i];
    const s = i ? 1 : -1;
    const [a, c] = [w2(add(h, [-s * 6, 6, 26])), w2(add(h, [-s * 50, -22, 32]))];
    const d = `M${n1(a[0])} ${n1(a[1])}L${n1(c[0])} ${n1(c[1])}`;
    return [[37, INK], [23, ELENCO.piel]].map(([w, col]) => `<path d="${d}" stroke="${col}" stroke-width="${n1(Number(w) * a[2])}" stroke-linecap="round"/>`).join('');
  };
  if (vm === 'mano' && t - vt > 0.15) suelto += pulgar(1);
  if (vm === 'izq' && t - vt > 0.15) suelto += pulgar(0);
  if (p.boleto && t >= p.boleto[0] && t < p.boleto[1]) {
    const q = enMano(1);
    q.r *= suave(cl((t - p.boleto[0]) / 0.25)) * (1 - suave(cl((t - p.boleto[1] + 0.22) / 0.22)));
    if (q.r > 24) suelto += papel(q, boletoArte) + pulgar(1);
  }
  // disco compacto que gira en la punta del dedo
  let disco = '';
  if (p.disco && t >= p.disco[0] && t < p.disco[1] + 0.8) {
    const v = t - p.disco[1];
    const h = W.hands[1];
    const c = add(add(h, W.hf[1], 122), [v > 0 ? 1900 * v : 0, v > 0 ? 1100 * v : 0, 14]);
    const r = 152 * suave(cl((t - p.disco[0]) / 0.3));
    const g = v > 0 ? 0.6 + v * 7 : 0.52 + 0.09 * Math.sin(t * 3.1);
    const n0 = 24 * Math.sin(t * 1.3) * RAD;
    const sect = [C.pink, C.amber, '#fff1d6', C.sky, C.pink, C.amber, '#fff1d6', C.sky].map((c1, i) => `<path d="M0 0L${Math.cos((i * 45 - 9) * RAD).toFixed(3)} ${Math.sin((i * 45 - 9) * RAD).toFixed(3)}A1 1 0 0 1 ${Math.cos((i * 45 + 9) * RAD).toFixed(3)} ${Math.sin((i * 45 + 9) * RAD).toFixed(3)}Z" fill="${c1}" opacity=".8"/>`).join('');
    b.def(`<path id="${uid}cd" d="M-.7 0A.7 .7 0 1 1 .7 0A.7 .7 0 1 1 -.7 0"/>`);
    if (r > 2) disco = decal(P(c), D(norm([Math.cos(n0), Math.sin(n0), 0])), D(norm([-Math.sin(n0) * 0.6, Math.sin(g + 0.35), Math.cos(g + 0.35)])), r, `<circle cy=".05" r="1.02" fill="${INK}"/><circle r="1" fill="#cfd3ff" stroke="${INK}" stroke-width=".04"/><g transform="rotate(${n1((t * 210) % 360)})">${sect}<circle r=".9" fill="none" stroke="#fff" stroke-width=".02" opacity=".7"/><circle r=".83" fill="${C.orange}"/><circle r=".53" fill="${INK}"/><text font-family="Unbounded" font-weight="800" font-size=".2" fill="${INK}" letter-spacing=".02"><textPath href="#${uid}cd" startOffset="1%">TIME.WARP.MEXICO · 2000 ·</textPath></text></g><circle r=".22" fill="#cfd3ff"/><circle r=".1" fill="${INK}"/>`);
  }
  // datos
  const letra = (q: Letrero) => {
    if (t < q.t || t > q.out) return '';
    const u = cl((t - q.t) / 0.3);
    const e = 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2;
    const k = Math.max(0.01, e) * (1 - suave(cl((t - q.out + 0.18) / 0.18)));
    const c = q.desde ? add(mul(q.desde, 1 - suave(u)), q.at, suave(u)) : (q.at as V);
    const w = Math.max(...q.txt.map((l) => l.length)) * 0.6 + 0.9;
    const h = q.txt.length * 1.16 + 0.5;
    const g = (q.gira ?? 0) * RAD;
    return decal(P(c), D([Math.cos(g), 0, -Math.sin(g)]), D([0, 1, 0]), q.size * k, `<rect x="${(-w / 2 + 0.08).toFixed(2)}" y="${(-h / 2 + 0.12).toFixed(2)}" width="${w.toFixed(2)}" height="${h.toFixed(2)}" rx=".26" fill="${C.orange}"/><rect x="${(-w / 2).toFixed(2)}" y="${(-h / 2).toFixed(2)}" width="${w.toFixed(2)}" height="${h.toFixed(2)}" rx=".26" fill="${INK}" stroke="${INK}" stroke-width=".05"/>${q.txt.map((l, i) => `<text x="0" y="${(-h / 2 + 1.1 + i * 1.16).toFixed(2)}" font-family="JetBrains Mono" font-weight="800" font-size="1" text-anchor="middle" fill="${C.lime}">${l}</text>`).join('')}`);
  };
  const letras = p.letreros ?? [];

  // lluvia de volantes con el golpe
  const lluvia = (cerca: boolean) => {
    if (after < 0 || queda <= 0) return '';
    let s = `<g opacity="${queda.toFixed(2)}">`;
    for (let i = 0; i < 150; i++) {
      const z = -900 + random(`lz${i}`) * 1500;
      if (z > 90 !== cerca) continue;
      // frente a la cara y a los letreros no pasa ninguno
      const lx = (random(`lx${i}`) - 0.5) * 3000;
      if (z > -330 && Math.abs(lx) < (cerca ? 620 : 520)) continue;
      const v = 270 + random(`lv${i}`) * 190;
      const y = -100 - random(`ly${i}`) * 1900 + after * v + 260 * (1 - Math.exp(-after * 3));
      if (y < -300 || y > PISO) continue;
      const o: V = [CX + lx + 60 * Math.sin(after * 2.1 + i), y, z];
      const [a, c] = [Math.sin(after * 2.1 + i) * 0.7 + i, after * (1.4 + random(`la${i}`) * 2) + i * 2];
      const e1: V = [Math.cos(a) * 27, Math.sin(a) * 27, 0];
      const e2: V = [-Math.sin(a) * Math.cos(c) * 39, Math.cos(a) * Math.cos(c) * 39, Math.sin(c) * 39];
      s += `<path d="${poly([add(add(o, e1), e2), add(add(o, e1), e2, -1), add(add(o, e1, -1), e2, -1), add(add(o, e1, -1), e2)])}" fill="${[C.orange, C.amber, C.pink, '#fff1d6', C.sky][i % 5]}" stroke="${INK}" stroke-width="2"/>`;
    }
    return `${s}</g>`;
  };

  /* ================================================================ orden de atrás hacia adelante */
  const s0 = w2([W.pelvis[0], PISO, W.pelvis[2] + 20]);
  const alto = cl(1 - (PISO - 332 - W.pelvis[1]) / 500, 0.35, 1);
  const sombra = `<ellipse cx="${n1(s0[0])}" cy="${n1(s0[1])}" rx="${n1(250 * s0[2] * alto)}" ry="${n1(250 * s0[2] * alto * Math.max(0.1, Math.sin(cam.pitch * RAD) + 0.05))}" fill="${INK}" opacity=".4"/>`;
  const R = dibujaRaver(b, W, viejo, bolsa);
  // Peludo ya estaba en el 2000; en 2026 vuelve, con Plumón. Con el cuadro partido va uno de cada lado: se cruzan corriendo por detrás
  type Lugar = [number, number, number];
  const LUGAR: Record<string, Partial<Record<'plumon' | 'peludo', Lugar>>> = {
    '00': {peludo: [30, -240, 1]},
    '11': {plumon: [68, -190, 1.36], peludo: [1020, -60, 0.9]},
    '01': {peludo: [-15, -260, 1], plumon: [1075, -230, 1.24]},
  };
  const ei = p.epoca.reduce((a, q, i) => (q[0] <= t + 1e-6 ? i : a), 0);
  const clave = (q: Epoca) => `${q[1]}${q[2]}`;
  const [ya, venia] = [LUGAR[clave(p.epoca[ei])], ei ? LUGAR[clave(p.epoca[ei - 1])] : undefined];
  const cruza = suave(cl((t - p.epoca[ei][0]) / 0.42));
  const seCruzan = ei > 0 && clave(p.epoca[ei]) !== clave(p.epoca[ei - 1]) && clave(p.epoca[ei - 1]) !== '00' && clave(p.epoca[ei]) !== '00';
  const amigos = (['plumon', 'peludo'] as const).map((quien) => {
    const a = ya?.[quien];
    if (!a) return '';
    const v = (seCruzan && venia?.[quien]) || a;
    const [x, z, k] = a.map((q, i) => mix(v[i], q, cruza));
    return amigo(quien, x, PISO, z - (v === a ? 0 : 260 * Math.sin(Math.PI * cruza)), k);
  }).join('');
  let cerca = '';
  for (let z = 0; z <= Math.min(3600, ojo - 260); z += 240) if (z > 700) cerca = marco(z) + cerca;
  if (cam.to[2] < 900) cerca = `<g opacity="${cl((cam.to[2] - 250) / 500).toFixed(2)}">${cerca}</g>`;
  const velo = p.velo ? 0.45 * cl((t - p.velo[0]) / 0.4) * (t < p.velo[1] ? 1 : 0) : 0;
  const mundo = capa === 'elenco' ? '' : `${fondo}${gente.map(silueta).join('')}${lluvia(false)}${fans}`;
  if (capa === 'mundo') return `<defs>${b.defs()}</defs>${mundo}`;
  const cuadro = `${mundo}${amigos}${foco}${velo ? `<path d="M-400 -400H1480V2400H-400Z" fill="${INK}" opacity="${velo.toFixed(3)}"/>` : ''}${letras.filter((q) => q.at[2] < 0).map(letra).join('')}${sombra}${volZ < -60 ? suelto : ''}${R.cuerpo}${R.adelante}${disco}${volZ >= -60 ? suelto : ''}${espaldas}${letras.filter((q) => q.at[2] >= 0).map(letra).join('')}${lluvia(true)}${cerca}`;
  // los recortes se juntan al final: cada pieza agrega los suyos
  return `<defs>${b.defs()}</defs>${cuadro}`;
}
