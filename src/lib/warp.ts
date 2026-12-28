import {random} from 'remotion';
import {outline, type Ball, type Blob} from './contorno';
import {camara, INK, pincel, type Toma} from './pincel';
import {dibujaRaver, PISO, posar, type RaverProps} from './raver';
import {add, at, cl, mix, mul, n1, norm, RAD, type V} from './volumen';

/**
 * Dos noches en la misma bodega: 2000 (focos ámbar y magenta, techo de dos aguas, casi nadie) y 2026 (tubos LED azul y rojo, llena).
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
  /** golpe: rayos, volantes cayendo y todos brincan */
  golpe?: number;
  /** segundo en que acaba el video: antes se apagan los rayos y bajan los brazos para enlazar con el inicio */
  fin?: number;
}
type Prop = {c: V; u: V; v: V; r: number};

const C = {edge: '#8f86e8', lime: '#dcff2e', amber: '#ffa51f', orange: '#ff5a1f', pink: '#ff3f9e', blue: '#2b46ff', sky: '#7f9cff', red: '#ff2e4d'};
const TONO = [[C.amber, C.pink, C.orange], [C.blue, C.red, C.sky]];
const CX = 540;
const ANCHO = 700;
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
/** cuánto se corre el escenario de 2026 a la derecha del centro */
const ESC = 395;
const GENTE: Fulano[] = [
  ...Array.from({length: 24}, (_, i): Fulano => {
    const fila = Math.floor(i / 6);
    const s = i % 2 ? 1 : -1;
    const x = CX + s * (fila < 2 ? 210 + (Math.floor((i % 6) / 2) * 175) : 120 + Math.floor((i % 6) / 2) * 215) + (random(`gx${i}`) - 0.5) * 70;
    return {i, x, z: -260 - fila * 235 - random(`gz${i}`) * 90, e: 1};
  }).filter((g) => g.x < CX || (g.x > CX + 90 && g.x < CX + 190 && g.z < -480)),
  {i: 30, x: -40, z: 250, e: 1}, {i: 31, x: 1130, z: 220, e: 1},
  {i: 41, x: 60, z: -1250, e: 0}, {i: 42, x: 215, z: -1330, e: 0}, {i: 43, x: 1010, z: -1560, e: 0},
];

const BARRIDO = 0.18;
/** Cuando media bodega cambia de año, el cambio barre la imagen en unos cuadros (en los giros de marcos lo tapa el giro). */
export function drawWarp(p: WarpProps, t: number, uid: string): string {
  const i = p.epoca.findIndex((e, j) => j > 0 && t >= e[0] && t < e[0] + BARRIDO);
  if (i < 0 || Math.abs(pista(p.tuerce, t)) > 3) return cuadroWarp(p, t, uid, ultimo(p.epoca, t));
  const [antes, ahora] = [p.epoca[i - 1], p.epoca[i]];
  const u = suave((t - ahora[0] + 1 / 60) / BARRIDO);
  // al 2000 entra desde la orilla izquierda; al volver, se retira hacia ella
  const vuelve = ahora[1] === 1;
  const x = 720 * (vuelve ? 1 - u : u);
  const lado = (id: string, d: string, e: Epoca) => `<clipPath id="${uid}${id}"><path d="${d}"/></clipPath><g clip-path="url(#${uid}${id})">${cuadroWarp(p, t, `${uid}${id}`, e)}</g>`;
  return lado('bi', `M-200 -200H${n1(x + 60)}L${n1(x - 60)} 2120H-200Z`, vuelve ? antes : ahora) + lado('bd', `M${n1(x + 60)} -200H1280V2120H${n1(x - 60)}Z`, vuelve ? ahora : antes);
}

type Epoca = [number, 0 | 1, 0 | 1];
function cuadroWarp(p: WarpProps, t: number, uid: string, epoca: Epoca): string {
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
  const b = pincel(uid, {...cam, zoom}, {
    left: partido ? '#ffb03a' : eI ? '#4d6bff' : '#ff4fa3', right: partido ? '#4d6bff' : eI ? '#ff4a5c' : '#ffb84a',
    l: 0.5 + 0.3 * hit * (1 - solo) + 0.3 * boom - 0.2 * solo, r: 0.6 + 0.25 * hit * (1 - solo) + 0.3 * boom - 0.2 * solo, edge: C.edge,
  });
  const {P, D, w2, poly, decal, clip} = b;
  const W = posar(p, t);
  const K = b.escala(P(W.headP));
  b.dots('d', INK, 3.5);
  const ojo = cam.to[2] + 1700;

  /* ================================================================ bodega */
  let fondo = '';
  const glow = (id: string, c: string) => b.def(`<radialGradient id="${uid}${id}"><stop offset="0" stop-color="${c}" stop-opacity=".62"/><stop offset=".55" stop-color="${c}" stop-opacity=".22"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`);
  glow('g0', '#d8327a');
  glow('g1', '#2f38ff');
  glow('gl', '#ffd9a0');
  const lejos = w2([CX, 960, -1900]);
  const manto = (e: number, x: number, o: number) => `<ellipse cx="${n1(lejos[0] + x)}" cy="${n1(lejos[1])}" rx="900" ry="980" fill="url(#${uid}g${e})" opacity="${o.toFixed(2)}"/>`;
  const vivo = (0.75 + 0.25 * hit) * (1 - 0.55 * solo);
  fondo += partido ? manto(eI, -420, vivo) + manto(eD, 420, vivo) : manto(eI, 0, vivo);

  // piso de puntos
  const puntos = ['', ''];
  const z0 = Math.floor(Math.min(560, ojo - 500) / 150) * 150;
  for (let j = 0; j < 19; j++) {
    for (let i = -8; i <= 8; i++) {
      const v: V = [CX + i * 150, PISO, z0 - j * 150];
      const q = w2(v);
      if (q[0] < -20 || q[0] > 1100 || q[1] > 1950) continue;
      const onda = pulso(t - Math.hypot(v[0] - W.pelvis[0], v[2] - W.pelvis[2]) * 0.00028).hit;
      puntos[v[0] < CX ? 0 : 1] += `<circle cx="${n1(q[0])}" cy="${n1(q[1])}" r="${n1((5 + 5 * onda) * q[2])}" opacity="${cl(0.6 - j * 0.026 + 0.4 * onda).toFixed(2)}"/>`;
    }
  }
  [eI, eD].forEach((e, i) => (fondo += `<g fill="${e ? C.sky : '#ff9a5a'}" opacity="${1 - 0.3 * solo}">${puntos[i]}</g>`));

  // marcos: dos mitades, cada una con el año que le toca
  const media = (s: number, e: number, z: number): V[] => {
    const a = (giro * (z / 240) * RAD);
    const [ca, sa] = [Math.cos(a), Math.sin(a)];
    const pt = (x: number, y: number): V => [CX + x * ca - (y - 980) * sa, 980 + x * sa + (y - 980) * ca, z];
    const [h1, h0] = e ? [455, 455] : [640, 330];
    return [pt(s * ANCHO, PISO), pt(s * ANCHO, mix(PISO, h1, 0.5)), pt(s * ANCHO, h1), pt((s * ANCHO) / 2, (h1 + h0) / 2), pt(0, h0)];
  };
  const marco = (z: number) => {
    const j = Math.round(-z / 240);
    const kk = w2([CX, 900, z])[2];
    if (z > ojo - 260) return '';
    let s = '';
    ([[-1, eI], [1, eD]] as Array<[number, 0 | 1]>).forEach(([sd, e]) => {
      const d = poly(media(sd, e, z), false);
      const q = pulso(((tb - Math.abs(j) * 0.09) * 60) / p.bpm).hit;
      const c = TONO[e][(((j + (after >= 0 && queda > 0 && e ? Math.floor(tb) : 0)) % 3) + 3) % 3];
      const lejania = cl(1 - Math.max(0, -z) / 3300, 0.25, 1);
      if (e) {
        const o = lejania * (0.5 + 0.5 * q + 0.4 * boom);
        s += `<path d="${d}" fill="none" stroke="${c}" stroke-width="${n1(44 * kk)}" stroke-linejoin="round" opacity="${(o * 0.2).toFixed(3)}"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${n1(17 * kk)}" stroke-linejoin="round" opacity="${o.toFixed(3)}"/><path d="${d}" fill="none" stroke="#fff" stroke-width="${n1(5 * kk)}" stroke-linejoin="round" opacity="${(o * 0.8).toFixed(3)}"/>`;
      } else {
        const o = lejania * (0.55 + 0.45 * q) * (1 - 0.62 * solo);
        const g = 58 * kk;
        s += `<path d="${d}" fill="none" stroke="#5a1f5c" stroke-width="${n1(24 * kk)}" stroke-linejoin="round" opacity="${(lejania * 0.95).toFixed(2)}"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${n1(40 * kk)}" stroke-linecap="round" stroke-dasharray="0.1 ${n1(g)}" opacity="${(o * 0.3).toFixed(3)}"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${n1(19 * kk)}" stroke-linecap="round" stroke-dasharray="0.1 ${n1(g)}" opacity="${o.toFixed(3)}"/><path d="${d}" fill="none" stroke="#fff6dc" stroke-width="${n1(8 * kk)}" stroke-linecap="round" stroke-dasharray="0.1 ${n1(g)}" opacity="${o.toFixed(3)}"/>`;
      }
    });
    return s;
  };
  // largueros del techo y de los muros
  ([[-1, eI], [1, eD]] as Array<[number, 0 | 1]>).forEach(([s, e]) => {
    for (const m of Math.abs(giro) > 3 ? [] : [0, 2]) {
      const linea: V[] = [];
      for (let z = -2640; z <= -240; z += 240) linea.push(media(s, e, z)[m]);
      fondo += `<path d="${poly(linea, false)}" fill="none" stroke="${e ? C.sky : '#c2456e'}" stroke-width="3.5" opacity="${(0.4 - 0.15 * solo).toFixed(2)}"/>`;
    }
  });
  // reflejo de los tubos en el piso
  ([[-1, eI], [1, eD]] as Array<[number, 0 | 1]>).forEach(([s, e]) => {
    if (!e || Math.abs(giro) > 3) return;
    for (let z = -2160; z <= Math.min(700, ojo - 700); z += 240) {
      const j = Math.round(-z / 240);
      const q = pulso(((tb - Math.abs(j) * 0.09) * 60) / p.bpm).hit;
      const c = TONO[1][(((j + (after >= 0 && queda > 0 ? Math.floor(tb) : 0)) % 3) + 3) % 3];
      const kk = w2([CX, PISO, z])[2];
      for (const [w, o] of [[70, 0.07], [22, 0.12]]) fondo += `<path d="${poly([[CX + s * ANCHO, PISO, z], [CX, PISO, z]], false)}" stroke="${c}" stroke-width="${n1(w * kk * Math.max(0.2, Math.sin(Math.max(0, cam.pitch) * RAD) * 2.4))}" opacity="${(o + o * 1.6 * q).toFixed(3)}"/>`;
    }
  });
  for (let z = -2640; z <= -240; z += 240) fondo += marco(z);

  // al fondo, la mesa del DJ (solo una silueta) y sus bocinas
  const caja = (x: number, y: number, z: number, w: number, h: number, f: string, st: string) => `<path d="${poly([[x - w / 2, y - h, z], [x + w / 2, y - h, z], [x + w / 2, y, z], [x - w / 2, y, z]])}" fill="${f}" stroke="${st}" stroke-width="${n1(4 * w2([x, y, z])[2])}" stroke-linejoin="round"/>`;
  const bocinas = (s: number, e: number, z: number) => {
    let q = '';
    const n = e ? 4 : 3;
    for (let i = 0; i < n; i++) {
      const y = PISO - i * 190;
      q += caja(CX + s * 545, y, z, 230, 186, '#1a1645', e ? C.sky : '#ff9a5a');
      const c = P([CX + s * 545, y - 93, z + 2]);
      q += decal(c, D([1, 0, 0]), D([0, 1, 0]), 74, `<circle r="1" fill="${INK}" stroke="${TONO[e][i % 3]}" stroke-width=".09"/><circle r="${(0.62 + 0.12 * hit).toFixed(3)}" fill="#2b2766"/><circle r=".24" fill="${TONO[e][i % 3]}"/>`);
    }
    return q;
  };
  const quieta = cl((14 - Math.abs(giro)) / 9);
  if (quieta > 0) {
    const bola = (x: number, y: number, z: number, r: number) => { const q = w2([x, y, z]); return [q[0], q[1], r * q[2]] as Ball; };
    const nod = 10 * hit;
    fondo += `<g opacity="${quieta.toFixed(2)}">`;
    if (eD) {
      // 2026: escenario a la derecha, con pantalla LED detrás del DJ; el público se abre de ese lado para que se vea
      const [x0, z, alt] = [CX + ESC, -430, 470];
      const base = PISO - alt;
      fondo += caja(x0, base, z - 60, 470, 500, '#1c2a9c', C.sky);
      for (let i = 0; i < 9; i++) {
        const h = 90 + 350 * cl(0.2 + 0.65 * hit * Math.abs(Math.sin(i * 2.1 + Math.floor(tb) * 1.7)) + 0.25 * Math.abs(Math.sin(t * 2.4 + i * 1.9)));
        fondo += `<path d="${poly([[x0 - 200 + i * 50, base - 16, z - 58], [x0 - 200 + i * 50, base - 16 - h, z - 58]], false)}" stroke="${i % 3 ? '#4d7dff' : C.red}" stroke-width="${n1(28 * w2([x0, base, z])[2])}" opacity=".85"/>`;
      }
      const sube = 46 * hit;
      const [s1] = outline([
        {balls: [bola(x0, base - 60, z, 88), bola(x0, base - 175, z, 80)], chain: true},
        {balls: [bola(x0, base - 312 + nod, z, 66)], k: 8},
        {balls: [bola(x0 + 78, base - 195, z, 32), bola(x0 + 138, base - 285 - sube * 0.5, z, 27), bola(x0 + 128, base - 385 - sube, z, 30)], chain: true},
        {balls: [bola(x0 - 78, base - 190, z, 32), bola(x0 - 140, base - 110, z, 27), bola(x0 - 84, base - 50, z, 28)], chain: true},
      ], [0], 4);
      fondo += `<path d="${s1}" fill="#0d0b24" stroke="#9fb4ff" stroke-width="3"/>`;
      const [ca, r] = [w2([x0, base - 318 + nod, z]), 68 * w2([x0, base, z])[2]];
      fondo += `<path d="M${n1(ca[0] - r)} ${n1(ca[1])}A${n1(r)} ${n1(r)} 0 0 1 ${n1(ca[0] + r)} ${n1(ca[1])}" fill="none" stroke="${C.red}" stroke-width="${n1(r * 0.24)}"/>`;
      for (const s of [-1, 1]) fondo += `<circle cx="${n1(ca[0] + s * r)}" cy="${n1(ca[1] + r * 0.1)}" r="${n1(r * 0.34)}" fill="${C.red}" stroke="${INK}" stroke-width="2"/>`;
      fondo += caja(x0, PISO, z + 30, 500, alt + 80, '#17133c', C.sky) + caja(x0, base + 10, z + 34, 440, 60, '#2b2766', C.red);
      // graves al frente del escenario: laten con el bombo
      for (const [i, dx] of [-125, 125].entries()) for (let j = 0; j < 2; j++) fondo += decal(P([x0 + dx, PISO - 110 - j * 205, z + 36]), D([1, 0, 0]), D([0, 1, 0]), 92, `<circle r="1" fill="${INK}" stroke="${TONO[1][(i + j) % 3]}" stroke-width=".07"/><circle r="${(0.62 + 0.14 * hit).toFixed(3)}" fill="#2b2766"/><circle r=".24" fill="${TONO[1][(i + j) % 3]}"/>`);
    } else if (!eI) {
      fondo += caja(CX, PISO, -1420, 620, 330, '#17133c', '#ff9a5a');
      const [s1] = outline([{balls: [bola(CX, PISO - 330, -1440, 80), bola(CX, PISO - 430, -1440, 74)], chain: true}, {balls: [bola(CX, PISO - 560 + nod, -1440, 74)], k: 10}], [0], 4);
      fondo += `<path d="${s1}" fill="#0d0b24" stroke="${C.amber}" stroke-width="2.5"/>${caja(CX, PISO, -1400, 620, 300, '#1f1a52', '#ff9a5a')}`;
    }
    fondo += `${bocinas(-1, eI, -700)}${eD ? '' : bocinas(1, eD, -700)}</g>`;
  }
  // haces que barren despacio
  const haz = (o: V, a: number, ab: number, c: string, op: number) => {
    const lejosP = (e: number): V => [o[0] + Math.tan(a + e) * (PISO - o[1]), PISO, o[2]];
    return `<path d="${poly([o, lejosP(-ab), lejosP(ab)])}" fill="${c}" opacity="${op.toFixed(3)}"/>`;
  };
  if (eI && eD) for (let i = 0; i < 6; i++) fondo += haz([CX + (i - 2.5) * 250, 460, -760], 0.42 * Math.sin(t * 0.9 + i * 1.3), 0.055, i % 2 ? C.red : C.sky, 0.13 + 0.1 * hit + 0.16 * boom);
  else if (!eI && !eD) for (const s of [-1, 1]) fondo += haz([CX + s * 420, 520, -620], -s * (0.4 + 0.2 * Math.sin(t * 0.8 + s)), 0.09, s > 0 ? C.amber : C.pink, (0.14 + 0.09 * hit) * (1 - solo));
  // un solo foco cuando se queda bailando sin nadie
  if (solo > 0) {
    const o = w2([W.pelvis[0] - 60, 300, 0]);
    const c = w2([W.pelvis[0], PISO, W.pelvis[2]]);
    const r = 330 * c[2];
    fondo += `<path d="M${n1(o[0])} ${n1(o[1])}L${n1(c[0] - r)} ${n1(c[1])}A${n1(r)} ${n1(r * 0.3)} 0 0 0 ${n1(c[0] + r)} ${n1(c[1])}Z" fill="#ffd9a0" opacity="${(0.17 * solo).toFixed(3)}"/><ellipse cx="${n1(c[0])}" cy="${n1(c[1])}" rx="${n1(r)}" ry="${n1(r * 0.3)}" fill="#ffd9a0" opacity="${(0.24 * solo).toFixed(3)}"/>`;
  }
  if (after >= 0 && queda > 0) {
    for (let i = 0; i < 8; i++) {
      const s = i % 2 ? 1 : -1;
      const a = -s * (0.25 + 0.17 * Math.floor(i / 2) + 0.14 * Math.sin(t * 1.5 + i));
      const o: V = [CX + s * 640, 470, -900];
      fondo += `<path d="${poly([o, [o[0] + Math.sin(a) * 2400, o[1] + Math.cos(a) * 2000, 200]], false)}" stroke="${i % 3 ? C.sky : C.red}" stroke-width="7" opacity="${(0.55 * cl(after * 6) * queda).toFixed(2)}"/>`;
    }
    fondo += `<circle cx="${n1(lejos[0])}" cy="${n1(lejos[1])}" r="${n1(500 + 900 * (1 - Math.exp(-after * 3)))}" fill="url(#${uid}gl)" opacity="${(boom * 0.8).toFixed(2)}"/>`;
  }

  /* ================================================================ gente */
  const silueta = (g: Fulano) => {
    const k = w2([g.x, 1100, g.z])[2];
    const r = (n: number) => random(`gn${n}${g.i}`);
    const bb = tb - r(1) * 0.12;
    const anima = g.e ? 1 : rest ? 0.25 : 0.6;
    const salto = g.e && after >= 0 ? 95 * Math.abs(Math.sin(Math.PI * bb)) * cl(after * 5) * queda : 0;
    const dn = anima * 20 * (0.5 + 0.5 * Math.cos(2 * Math.PI * bb));
    const sw = anima * 22 * Math.cos(Math.PI * bb + (r(2) > 0.5 ? 0 : 3.1));
    const alto = 0.9 + 0.16 * r(3);
    const Y = (y: number) => PISO - y * alto - salto;
    const bl = (x: number, y: number, rr: number, z = 0): Ball => b.ball(P([g.x + x, y, g.z + z]), rr);
    const cy = Y(850) + dn;
    const bs: Blob[] = [
      {balls: [bl(sw, cy, 100)]},
      {balls: [bl(sw, cy + 90, 40), bl(sw * 0.8, Y(655) + dn, 82), bl(sw * 0.4, Y(440) + dn, 80)], chain: true, k: 12 * k},
      ...[-1, 1].map((s): Blob => ({balls: [bl(s * 42 + sw * 0.4, Y(420) + dn, 48), bl(s * 58, Y(215) + dn * 0.5, 42), bl(s * 62, Y(40), 40), bl(s * 70, Y(26), 34, 50)], chain: true, k: 14 * k})),
    ];
    const pelo = g.i % 4;
    if (pelo === 0) bs.push({balls: [bl(sw, cy - 116, 42)], k: 8 * k});
    if (pelo === 1) for (let a = -100; a <= 100; a += 40) bs.push({balls: [bl(sw + 88 * Math.sin(a * RAD), cy - 76 * Math.cos(a * RAD) - 6, 42)], k: 8 * k});
    if (pelo === 2) for (const s of [-1, 1]) bs.push({balls: [bl(sw + s * 82, cy + 30, 44), bl(sw * 0.7 + s * 88, cy + 150, 28)], chain: true, k: 14 * k});
    if (pelo === 3) bs.push({balls: [bl(sw - 70, cy - 62, 40), bl(sw + 70, cy - 62, 40)], chain: true, k: 8 * k});
    for (const s of [-1, 1]) {
      // siempre arriba, o solo desde el golpe hasta poco antes del final
      const arriba = !g.e ? 0 : r(5 + s) > 0.62 ? 1 : after < 0 ? 0 : suave(cl(after * 5 - r(6)) * (1 - cl((t - fin + 1.6 - r(7)) / 0.35)));
      const wv = Math.sin(Math.PI * bb + g.i) * 24;
      const o: Ball = bl(s * 88 + sw * 0.8, Y(690) + dn, 36);
      const baja: Ball[] = [bl(s * 146 + sw * 0.6, Y(560) + dn, 30), bl(s * 104 + sw, Y(520 + 60 * Math.cos(Math.PI * bb + s) * anima) + dn, 32, 110)];
      if (arriba < 0.02) {
        bs.push({balls: [o, ...baja], chain: true, k: 12 * k});
        continue;
      }
      const alza = 60 * r(8 + s);
      const [mx, my] = [s * 128 + sw + wv * arriba, Y(mix(520, 960 + alza, arriba)) + dn];
      bs.push({balls: [o, bl(s * 150 + sw, Y(mix(560, 790 + alza * 0.5, arriba)) + dn, 27), bl(mx, my, 21)], chain: true, k: 12 * k}, {balls: [bl(mx + wv * 0.15, my - 26, 27)], k: 6 * k});
      for (let d = 0; d < 5; d++) {
        const an = (d - 2) * 0.36 * (d === 0 || d === 4 ? 1.25 : 1) + wv * 0.008;
        bs.push({balls: [bl(mx + wv * 0.15, my - 28, 11), bl(mx + wv * 0.15 + Math.sin(an) * 74 * arriba, my - 28 - Math.cos(an) * 66 * arriba, 9.5)], chain: true, k: 4 * k});
      }
    }
    const [borde, cuerpo] = outline(bs, [3.6 * k, 0], Math.max(3.5, 6 * k));
    const [lit] = outline(bs.map((q) => ({...q, balls: q.balls.map(([x, y, rr]) => [x + rr * 0.16 * (g.x < CX ? -1 : 1), y + rr * 0.1, rr] as Ball)})), [0], Math.max(4, 7 * k));
    const c = TONO[g.e][(g.i + (after >= 0 ? Math.floor(tb) : 0)) % 3];
    return `<path d="${borde}" fill="${g.e ? '#4a55c8' : '#8a3f7a'}"/><path d="${cuerpo}" fill="#100c2b"/><g clip-path="url(#${clip(cuerpo)})"><path d="M-1500 -1500H2600V3400H-1500Z${lit}" fill-rule="evenodd" fill="${c}" opacity="${(0.45 + 0.4 * hit).toFixed(2)}"/></g>`;
  };
  const gente = GENTE.filter((g) => g.e === (g.x < CX ? eI : eD) && g.z < ojo - 700).sort((a, c) => a.z - c.z);

  /* ================================================================ objetos */
  const Zc: V = [0, 0, 1];
  const enMano = (i: number): Prop => {
    const h = W.hands[i];
    const a = (i ? 1 : -1) * 3 + 2.4 * Math.sin(t * 2.6 + i);
    const [ca, sa] = [Math.cos(a * RAD), Math.sin(a * RAD)];
    const r = 104;
    return {c: add(h, [-(i ? 1 : -1) * r * 0.93, -34, 16]), u: [ca, sa, 0.05 * Math.sin(t * 3)], v: [-sa, ca, -0.08], r};
  };
  const enBolsa = (): Prop => ({c: at(W.chest, W.B, [-52, -30, 106]), u: norm(add(W.B.r, W.B.d, -0.16)), v: norm(add(W.B.d, W.B.r, 0.16)), r: 36});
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
  if (vm === 'bolsa') {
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
    return b.solid([{balls: [b.ball(P(add(h, [-s * 12, 0, 26])), 16), b.ball(P(add(h, [-s * 42, -16, 32])), 13)], chain: true}], {fill: '#c98757', dark: '#7a3560', cell: 3, ink: 4});
  };
  if (vm === 'mano' && t - vt > 0.15) suelto += pulgar(1);
  if (vm === 'izq' && t - vt > 0.15) suelto += pulgar(0);
  if (p.boleto && t >= p.boleto[0] && t < p.boleto[1]) {
    const q = enMano(1);
    q.r *= suave(cl((t - p.boleto[0]) / 0.25));
    if (q.r > 1) suelto += papel(q, boletoArte) + pulgar(1);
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
    return decal(P(c), D([Math.cos(g), 0, -Math.sin(g)]), D([0, 1, 0]), q.size * k, `<rect x="${(-w / 2 + 0.08).toFixed(2)}" y="${(-h / 2 + 0.12).toFixed(2)}" width="${w.toFixed(2)}" height="${h.toFixed(2)}" rx=".26" fill="${C.orange}"/><rect x="${(-w / 2).toFixed(2)}" y="${(-h / 2).toFixed(2)}" width="${w.toFixed(2)}" height="${h.toFixed(2)}" rx=".26" fill="${INK}" stroke="#4a43a8" stroke-width=".05"/>${q.txt.map((l, i) => `<text x="0" y="${(-h / 2 + 1.1 + i * 1.16).toFixed(2)}" font-family="JetBrains Mono" font-weight="800" font-size="1" text-anchor="middle" fill="${C.lime}">${l}</text>`).join('')}`);
  };
  const letras = p.letreros ?? [];

  // lluvia de volantes con el golpe
  const lluvia = (cerca: boolean) => {
    if (after < 0 || queda <= 0) return '';
    let s = `<g opacity="${queda.toFixed(2)}">`;
    for (let i = 0; i < 90; i++) {
      const z = -900 + random(`lz${i}`) * 1500;
      if (z > 90 !== cerca) continue;
      // frente a la cara y a los letreros no pasa ninguno
      const lx = (random(`lx${i}`) - 0.5) * 1700;
      if (z > -330 && Math.abs(lx) < (cerca ? 620 : 520)) continue;
      const v = 270 + random(`lv${i}`) * 190;
      const y = 330 - random(`ly${i}`) * 1900 + after * v + 260 * (1 - Math.exp(-after * 3));
      if (y < 300 || y > PISO) continue;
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
  const alto = cl(1 - (1122 - W.pelvis[1]) / 500, 0.35, 1);
  const sombra = `<ellipse cx="${n1(s0[0])}" cy="${n1(s0[1])}" rx="${n1(190 * s0[2] * alto)}" ry="${n1(190 * s0[2] * alto * Math.max(0.1, Math.sin(cam.pitch * RAD) + 0.05))}" fill="${INK}" opacity=".6"/>`;
  const R = dibujaRaver(b, W, t, viejo, bolsa);
  const brazos = R.adelante.map((a) => a.s);
  let cerca = '';
  for (let z = 0; z <= Math.min(3600, ojo - 260); z += 240) if (z > 700) cerca = marco(z) + cerca;
  if (cam.to[2] < 900) cerca = `<g opacity="${cl((cam.to[2] - 250) / 500).toFixed(2)}">${cerca}</g>`;
  const frente = gente.filter((g) => g.z >= 60);
  const cuadro = `${fondo}${gente.filter((g) => g.z < 60).map(silueta).join('')}${lluvia(false)}${letras.filter((q) => q.at[2] < 0).map(letra).join('')}${sombra}${volZ < -60 ? suelto : ''}${R.atras}${R.cuerpo}${brazos.join('')}${disco}${volZ >= -60 ? suelto : ''}${frente.map(silueta).join('')}${letras.filter((q) => q.at[2] >= 0).map(letra).join('')}${lluvia(true)}${cerca}`;
  // los recortes se juntan al final: cada pieza agrega los suyos
  return `<defs>${b.defs()}</defs>${cuadro}`;
}
