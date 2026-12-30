/**
 * Universo Paralello dentro de los fondos pintados: montaña, pueblo, playa, festival, cabina y taquilla.
 * Cada `Toma` es un fondo en capas (scripts/escenas-paralello.py), una cámara, su luz y los actores que pisan su suelo.
 * Todo se mide en unidades de la escena (2000 × 2000); los tiempos salen de `m`, las palabras de la voz.
 */
import {actor, altoCarga, anda, baila, ciclo, GESTOS, mezclaC, mezclaP, POSE, type Baile, type Gesto, type Papel, type Pose, type Quien} from './actores';
import {suave} from './cabina';
import {C, TINTA as INK, TAU, caida, ci, cl, f, g, n, raya, une, type P2, type Raya} from './elenco';
import {azar, confeti, golpe as golpeCompleto, pop, rect} from './escenario';
import ESCENAS from './escenasParalello.json';
import {permiso, placasDe, texto, type ParalelloProps} from './paralello';
import {pista} from './peludo';

type Esc = keyof typeof ESCENAS;
type Img = (a: string) => string;
interface Cam {[k: string]: number; x: number; y: number; z: number}
interface Pieza {y: number; svg: string}
type Rol = Papel & {
  /** delante o detrás de lo demás, si no es por donde pisa */
  orden?: number;
  /** no se ve de aquí para abajo (está detrás de una barra) */
  corta?: number;
  tinte?: 'contraluz';
  polvo?: boolean;
  /** desde cuándo apoya las manos encima de lo que lo tapa */
  manosDe?: number;
};
interface Toma {
  esc: Esc;
  de: number;
  a: number;
  cam: (t: number) => Cam;
  /** qué tan oscura está la escena y cuánto alumbran los focos */
  noche?: (t: number) => number;
  luz?: (t: number) => number;
  roles: Rol[];
  /** objetos del fondo que tapan a los actores: [pieza, dónde pisa] */
  tapas?: Array<[string, number]>;
  extra?: (t: number, u: string, src: Img) => Pieza[];
  /** encima de todo, en la escena (sin que lo oscurezca la noche) */
  sobre?: (t: number, u: string) => string;
  /** luces de escenario: x, y, color, abanico hacia arriba (−1) o abajo (1) */
  haces?: Array<[number, number, string, 1 | -1]>;
  /** encima de todo, en el cuadro */
  cuadro?: (t: number, u: string) => string;
}

const T = 60 / 138;
const mez = (a: number, b: number, u: number) => a + (b - a) * u;
const paso = (t: number, a: number, d: number) => suave((t - a) / d);
/** valor que va pasando por claves [segundo, valor] */
const curva = (...k: Array<[number, number]>) => { const q = pista(k.map(([t, v]): [number, {v: number}] => [t, {v}])); return (t: number) => q(t).v; };
const camara = (...k: Array<[number, number, number, number]>) => pista<Cam>(k.map(([t, x, y, z]): [number, Cam] => [t, {x, y, z}]));

/* ------------------------------------------------ guion de cada actor */
type FP = (t: number) => Pose;
/** cadena de poses: [desde cuándo, pose, cuánto tarda en llegar] */
const poses = (...k: Array<[number, FP, number?]>): FP => (t) => k.slice(1).reduce((p, [t0, q, d = 0.24]) => (t < t0 ? p : mezclaP(p, q(t), (t - t0) / d)), k[0][1](t));
const caras = (...k: Array<[number, Gesto]>) => (t: number): Gesto => k.slice(1).reduce((p, [t0, q]) => (t < t0 ? p : mezclaC(p, q, paso(t, t0, 0.16))), k[0][1]);
const P = (q: Partial<Pose>): Pose => ({...POSE, ...q});
const parado = (q: Partial<Pose>): FP => (t) => { const r = Math.sin(t * 2.1); return P({...q, sq: (q.sq ?? 1) * (1 + 0.008 * r), incl: (q.incl ?? 0) + 0.5 * Math.sin(t * 1.3)}); };
const bailando = (tipo: Baile, gira: number, e = 1, sem = 0, extra: Partial<Pose> = {}): FP => (t) => baila(P({gira, ...extra}), t / T, tipo, e, sem);
/** las manos no bajan de la tapa de la mesa */
const sobreMesa = (q: FP, piso: number): FP => (t) => { const p = q(t); return {...p, ma: Math.max(p.ma, piso), da: Math.max(p.da, piso)}; };
/** estallido que se apaga antes de que las astillas queden en pura línea negra */
const golpe = (t: number, t0: number, x: number, y: number, r?: number, col?: string) => { const k = 1 - cl((t - t0 - 0.16) / 0.12); return k > 0 ? `<g opacity="${n(k * 100) / 100}">${golpeCompleto(t, t0, x, y, r, col)}</g>` : ''; };
const fijo = (x: number, y: number, s: number) => () => ({x, y, s});
const ARRIBA = (q: Quien): Partial<Pose> => { const a = altoCarga(q); return {ml: -0.05, dl: -0.05, mf: 0.05, df: 0.05, ma: a, da: a}; };
const ABRAZA: Partial<Pose> = {ml: -0.02, dl: -0.02, mf: 0.78, df: 0.78, ma: -0.42, da: -0.42};
/** camina o corre por x(t); la zancada sale de lo que avanza, así el pie no patina */
function anden(q: Quien, x: (t: number) => number, y: (t: number) => number, s: (y: number) => number, corre: number, dir: 1 | -1 = 1, brazos = 1) {
  const L = (t: number) => ciclo(q, corre) * s(y(t));
  return {
    lugar: (t: number) => ({x: x(t), y: y(t), s: s(y(t))}),
    pon: (p: Pose, t: number, lado = 76) => { const v = (x(t + 0.02) - x(t - 0.02)) / 0.04; const w = suave((v * dir) / (L(t) * 0.8)); return anda({...p, gira: mez(p.gira, dir * lado, w)}, q, (dir * x(t)) / L(t), corre, w, brazos); },
  };
}

/* ------------------------------------------------ utilería */
/** caja de discos y cables que carga Swarup */
const cajon = g('translate(0 -40)', [-62, -34, -6, 22, 48].map((x, i) => g(`rotate(${i * 3 - 6})`, rect(x - 8, -98, 30, 90, [C.rosa, C.lima, C.crema, C.turq, C.amar][i], 6, 'rx="3"'))).join('') + rect(-92, -52, 184, 112, C.nar, 8, 'rx="8"') + raya('M-92 -14H92M-92 24H92', 5) + rect(-30, -34, 60, 26, INK, 0, 'rx="13"'));
const COL = ['#ff4fa3', '#19c9b4', '#ffd23e', '#3d5bff', '#ff6a2b', '#dcff2e', '#fff1d6', '#8a5bff'];
const PELO = ['#2a1b2e', '#4a2a1e', '#3b2bb3', '#ff6a2b', '#1c1838', '#7a3a1e'];
const TEZ = ['#8a5230', '#c98a5b', '#e9b08d', '#6b3f28', '#d99a68'];
/** gente de espaldas: barata, distinta entre sí y siempre bailando */
function fan(i: number, x: number, y: number, s: number, b: number, entra = 1) {
  if (entra <= 0) return '';
  const [ropa, pelo, tez] = [COL[Math.floor(azar(i) * 8)], PELO[Math.floor(azar(i + 60) * 6)], TEZ[Math.floor(azar(i + 90) * 5)]];
  const b1 = b + 0.12 * azar(i + 5);
  const salta = azar(i + 31) > 0.4 ? 44 * Math.abs(Math.sin(Math.PI * b1)) : 0;
  const l = 9 * Math.sin(Math.PI * b1 + i);
  const pant = i % 2 ? '#2c2470' : '#3b2f8f';
  const mano = (k: number): P2 => { const q = azar(i * 3 + k); return q > 0.3 ? [k * (70 + 26 * Math.sin(Math.PI * b1 + k + i)), -404 - 46 * q - 16 * Math.sin(TAU * b1 + i)] : [k * 92, -170 + 20 * Math.sin(Math.PI * b1)]; };
  const brazos = [-1, 1].flatMap((k): Raya[] => { const m = mano(k); const c: P2 = [k * (m[1] < -300 ? 92 : 98), m[1] < -300 ? -300 : -226]; return [[k * 48, -268, c[0], c[1], 30], [c[0], c[1], m[0], m[1], 26]]; });
  const tipo = i % 4;
  const cab = tipo === 0 ? f('M-54 -330Q-60 -414 0 -416Q60 -414 54 -330Q62 -268 44 -240H-44Q-62 -268 -54 -330Z', pelo, 8) : tipo === 1 ? ci(0, -350, 50, pelo, 8) + ci(0, -414, 26, pelo, 8) : tipo === 2 ? ci(0, -346, 48, tez, 8) + f('M-52 -346Q-52 -404 0 -404Q52 -404 52 -346Z', COL[(i * 5) % 8], 8) : ci(-50, -344, 12, tez, 6) + ci(50, -344, 12, tez, 6) + f('M-50 -340Q-54 -404 0 -404Q54 -404 50 -340Q46 -304 0 -300Q-46 -304 -50 -340Z', pelo, 8);
  const e = entra < 1 ? 1 - (1 - entra) ** 3 : 1;
  return g(`translate(${n(x)} ${n(y + (1 - e) * 260)}) scale(${Math.round(s * 1000) / 1000})`, `<ellipse cy="2" rx="80" ry="14" fill="#2a1450" opacity=".45"/>` + g(`translate(${n(l)} ${n(-salta)}) rotate(${n(l * 0.35)})`, une([[-24, -110, -28, -12, 34], [24, -110, 28, -12, 34]], pant, 7) + une(brazos, tez, 7) + f('M-58 -236Q-56 -290 0 -292Q56 -290 58 -236L50 -96H-50Z', ropa, 8) + (i % 3 ? raya('M-52 -190H52', 9, COL[(i * 3 + 2) % 8]) : ci(0, -200, 20, COL[(i * 3 + 2) % 8])) + cab));
}
/** filas de gente entre x0 y x1; `llena(i, fila)` = 0 a 1 según cuándo llega cada quien */
const filas = (ys: number[], tam: (y: number) => number, t: number, vista: [number, number], llena: (i: number, j: number) => number, junta = 200, sem = 0): Pieza[] => ys.map((y, j) => {
  const s = tam(y);
  const d = s * junta;
  const [a, z] = [Math.floor((vista[0] - 120) / d), Math.ceil((vista[1] + 120) / d)];
  let q = '';
  for (let i = a; i <= z; i++) { const k = i + 40 + j * 97 + sem; q += fan(k, (i + 0.5 * (j % 2) + 0.36 * (azar(k) - 0.5)) * d, y + (azar(k + 9) - 0.5) * 40 * s, s * (0.92 + 0.16 * azar(k + 3)), t / T, llena(k, j)); }
  return {y, svg: q};
});

/* ------------------------------------------------ tamaño según qué tan cerca pisa */
const TAM: Record<Esc, (y: number) => number> = {
  montana: (y) => 0.72 + (y - 1350) * 0.00095, pueblo: (y) => 0.52 + (y - 1400) * 0.0012, playa: (y) => 0.56 + (y - 1330) * 0.0012,
  festival: (y) => 0.3 + (y - 1250) * 0.00108, cabina: (y) => 0.95 + (y - 1440) * 0.0004, taquilla: (y) => 0.6 + (y - 1330) * 0.0008,
};
const RIG = {rosa: '#ff4fc4', cian: '#38e4ff', lima: '#dcff2e', amar: '#ffc84a', mora: '#a06bff'};

const memo = new WeakMap<object, Toma[]>();
export function guion(p: ParalelloProps): Toma[] {
  const ya = memo.get(p.m);
  if (ya) return ya;
  const {m} = p;
  const G = GESTOS;
  const bocina = (k: string, w: number): ((src: Img) => string) => (src) => `<image href="${src(`assets/paralello/montana/${k}.webp`)}" x="${n(-w / 2)}" y="${n(-w * 1.588)}" width="${n(w)}" height="${n(w * 1.588)}"/>`;
  const rol = (quien: Quien, de: number, a: number, lugar: Papel['lugar'], pose: FP, cara: (t: number) => Gesto, ex: Partial<Rol> = {}): Rol => ({quien, de, a, lugar, pose, cara, ...ex});
  const src0 = {f: (a: string) => a};
  FUENTE.set(p.m, src0);
  const BOC1 = () => g('translate(0 26)', bocina('bocina1', 150)(src0.f));
  const BOC2 = () => g('translate(0 82)', bocina('bocina2', 132)(src0.f));
  /** los tres corriendo con el equipo a cuestas; x(t) es Swarup, que va adelante */
  const trio = (esc: Esc, de: number, a: number, x: (t: number) => number, y: number, {sep = 250, suelta = 1e9, luego, cara}: {sep?: number; suelta?: number; luego?: Array<FP | null>; cara?: Array<(t: number) => Gesto>} = {}): Rol[] => {
    const s = TAM[esc];
    return (['swarup', 'peludo', 'plumon'] as Quien[]).map((q, i) => {
      const and = anden(q, (t) => x(t - i * 0.05) - sep * i, () => y + [0, 26, -14][i], s, 1, 1, 0);
      const carga: Partial<Pose> = i === 1 ? ARRIBA(q) : ABRAZA;
      const lleva: FP = (t) => { const v = Math.abs(Math.sin(Math.PI * (t / T))); return and.pon(P({...carga, gira: 24, cab: i ? 0 : -8, sq: 1 - 0.03 * v}), t); };
      return rol(q, de, a, and.lugar, luego?.[i] ? poses([de, lleva], [suelta, luego[i] as FP, 0.3]) : lleva, cara?.[i] ?? (() => [G.firme, G.jubilo, G.feliz][i]), {carga: (t) => (t > suelta ? '' : [() => cajon, BOC1, BOC2][i]()), polvo: true});
    });
  };

  /* ---------------- A · la fiesta en la montaña (abre y cierra el video) */
  const alto = m.permiso + 0.1;
  const conSusto = (b: (t: number) => Pose, mira = 0): FP => poses([-9, (t) => b(Math.min(t, alto))], [alto, (t) => { const q = b(alto); const u = cl((t - alto) / 0.3); return {...q, alt: 40 * Math.sin(Math.PI * u), sq: 1 + 0.05 * Math.sin(Math.PI * u) - 0.03 * paso(t, alto + 0.3, 0.12), ml: 0.32, dl: 0.32, mf: 0.3, df: 0.3, ma: 0.25, da: 0.25, gira: mira, cab: mira * 0.3, ps: 0, qs: 0, pr: 0, qr: 0}; }, 0.12]);
  const s1 = TAM.montana;
  const fiestaCara = (a: Gesto, b: Gesto) => caras([-9, a], [alto, b]);
  const FIN = p.fin;
  const fiesta: Toma = {
    esc: 'montana', de: -6, a: m.ellos,
    cam: camara([-1.2, 1000, 1190, 1.54], [-0.5, 1000, 1190, 1.44], [0, 1000, 1186, 1.35], [0.5, 1000, 1178, 1.26], [1.2, 1000, 1168, 1.18], [m.permiso - 0.1, 1000, 1165, 1.15], [m.permiso + 0.4, 1000, 1190, 1.26], [m.ellos + 0.2, 1010, 1195, 1.3]),
    noche: (t) => 0.26 + 0.34 * paso(t, alto + 0.05, 0.1), luz: (t) => (t < alto + 0.05 ? 1 : t < alto + 0.35 ? 0.9 * Math.round(azar(Math.floor(t * 24))) : 0.12),
    haces: [[655, 1098, RIG.rosa, -1], [1335, 1098, RIG.cian, -1], [728, 1098, RIG.lima, -1], [1262, 1098, RIG.amar, -1]],
    tapas: [['mesa', 1368]],
    roles: [
      rol('swarup', -6, 3.4, fijo(1000, 1352, s1(1352)), conSusto(bailando('dj', 6, 1, 0)), fiestaCara(G.feliz, G.sorpresa), {encima: true, orden: 1352}),
      rol('peludo', -6, 3.4, fijo(706, 1570, s1(1570)), conSusto(bailando('olas', 14, 1.1, 1), 18), fiestaCara(G.jubilo, G.susto)),
      rol('plumon', -6, 3.4, fijo(1296, 1572, s1(1572)), conSusto(bailando('puños', -14, 1.1, 2), -18), fiestaCara(G.jubilo, G.susto)),
      rol(1, -6, 3.4, fijo(520, 1475, s1(1475)), conSusto(bailando('uno', 24, 1, 3), 20), fiestaCara(G.contento, G.sorpresa)),
      rol(7, -6, 3.4, fijo(1482, 1475, s1(1475)), conSusto(bailando('brinca', -24, 1, 4), -20), fiestaCara(G.jubilo, G.sorpresa)),
    ],
    extra: (t, u, src) => bocinas(src, t, t < alto ? 1 : 0),
    cuadro: (t) => {
      if (t < m.permiso - 0.08) return '';
      const cae = cl((t - m.permiso + 0.08) / 0.2);
      const y = mez(-420, 960, cae * cae) - 34 * Math.sin(Math.PI * cl((t - m.permiso - 0.12) / 0.16));
      return g(`translate(540 ${n(y)}) rotate(${n(-5 + 7 * Math.exp(-(t - m.permiso) * 5) * Math.sin((t - m.permiso) * 26))})`, permiso(400, 330, (t - m.permiso - 0.14) / 0.14)) + golpe(t, m.permiso + 0.16, 540, 960, 290, C.amar);
    },
  };
  /* ---------------- A2/A3 · se la llevan corriendo */
  const x2 = (t: number) => 700 + 800 * (t - 2.75);
  const huida: Toma = {
    esc: 'montana', de: 2.6, a: m.llevaron, cam: (t) => ({x: cl(x2(t) - 210, 600, 1400), y: 1290, z: 1.38}), noche: () => 0.36, luz: () => 0.55,
    tapas: [], roles: trio('montana', 2.6, 4.2, x2, 1600, {sep: 255}), extra: (t, u, src) => bocinas(src, t, 0),
  };
  const x3 = (t: number) => 520 + 800 * (t - 3.6);
  const aPlaya: Toma = {
    esc: 'playa', de: 3.5, a: m.montana, cam: (t) => ({x: cl(x3(t) - 230, 480, 1420), y: 1225, z: mez(1.34, 1.24, paso(t, 3.8, 1))}), noche: () => 0,
    roles: trio('playa', 3.5, 5.4, x3, 1610, {sep: 262, cara: [() => G.jubilo, () => G.jubilo, () => G.jubilo]}),
  };
  /* ---------------- B · año 2000 */
  const [pone, prende] = [8.95, 22 * T];
  const swX = curva([6.4, 330], [7.75, 900], [8.05, 950]);
  const andSw = anden('swarup', swX, () => 1600, s1, 0);
  const peX = curva([7.7, 180], [8.1, 400], [8.7, 562]);
  const plX = curva([7.7, 1830], [8.1, 1610], [8.7, 1428]);
  const andPe = anden('peludo', peX, () => 1470, s1, 0.7, 1, 0);
  const andPl = anden('plumon', plX, () => 1470, s1, 0.7, -1, 0);
  const pon2 = (q: Quien, and: ReturnType<typeof anden>, g0: number): FP => poses([7, (t) => and.pon(P({...ARRIBA(q), gira: g0}), t)], [pone - 0.12, parado({...ARRIBA(q), gira: g0 * 2.2, sq: 0.9}), 0.14], [pone + 0.06, parado({gira: g0 * 4, mf: 0.6, df: 0.6, ma: -0.35, da: -0.35, incl: g0 > 0 ? 9 : -9, sq: 0.9}), 0.16], [pone + 0.34, bailando('olas', g0, 1, 1), 0.2]);
  /** la bocina va de las manos a su lugar junto a la mesa */
  const vuela = (t: number, src: Img, k: 'bocina1' | 'bocina2', x0: number, x1: number, h0: number): Pieza[] => { const u = suave((t - pone + 0.05) / 0.24); if (t < pone - 0.05) return []; const q = 1 + 0.12 * Math.exp(-Math.max(0, t - pone - 0.19) * 9) * Math.cos(Math.max(0, t - pone - 0.19) * 28) * (t > pone + 0.19 ? -1 : 0); return [{y: 1349, svg: g(`translate(${n(mez(x0, x1, u))} ${n(mez(h0, 1349, u * u))}) scale(${n((2 - q) * 100) / 100} ${n(q * 100) / 100})`, bocina(k, mez(150, 162, u))(src))}]; };
  const llegada: Toma = {
    esc: 'montana', de: 4.7, a: prende,
    cam: camara([4.7, 1000, 700, 1.56], [5.5, 1000, 740, 1.44], [6.6, 960, 1140, 1.2], [7.4, 840, 1210, 1.38], [8.05, 920, 1215, 1.34], [8.65, 1000, 1165, 1.08], [prende + 0.1, 1000, 1172, 1.1]),
    noche: () => 0.5, luz: () => 0.1, tapas: [],
    roles: [
      rol('swarup', 6.2, 10, andSw.lugar, poses([6, (t) => andSw.pon(P({gira: 30}), t, 70)], [7.95, parado({gira: 14, dl: 0.4, df: 0.2, da: 0.78, incl: -2}), 0.24], [8.5, parado({gira: 40, cab: -20, dl: 0.55, df: 0.5, da: -0.05, incl: 4}), 0.26], [9.0, parado({gira: 160, dl: 0.3, df: 0.3, da: 0.5, ml: 0.3, mf: 0.3, ma: 0.5}), 0.3]), caras([6, G.feliz], [7.9, G.jubilo], [8.5, G.firme]), {tipoD: (t) => (t > 8.55 && t < 9 ? 'dedo' : 'palma')}),
      rol('peludo', 7.6, 10, andPe.lugar, pon2('peludo', andPe, 22), caras([7, G.feliz], [pone, G.jubilo]), {carga: (t) => (t < pone - 0.05 ? BOC1() : ''), polvo: true}),
      rol('plumon', 7.6, 10, andPl.lugar, pon2('plumon', andPl, -22), caras([7, G.feliz], [pone, G.jubilo]), {carga: (t) => (t < pone - 0.05 ? g('scale(.95)', bocina('bocina2', 150)(src0.f)) : ''), polvo: true}),
    ],
    extra: (t, u, src) => [...bocinas(src, t, 0), ...vuela(t, src, 'bocina1', 562, 691, 1060), ...vuela(t, src, 'bocina2', 1428, 1298, 1030)],
  };
  const noventa: Toma = {
    esc: 'montana', de: prende, a: m.llegan - 0.15,
    cam: camara([prende, 1000, 1180, 1.62], [prende + 0.5, 1000, 1150, 1.36], [m.setecientas + 0.2, 1000, 1110, 1.12], [12.1, 1000, 1100, 1.08]),
    noche: () => 0.3, luz: (t) => cl((t - prende) / 0.05), haces: fiesta.haces, tapas: [['mesa', 1368]],
    roles: [
      rol('swarup', prende, 12.2, fijo(1000, 1352, s1(1352)), bailando('dj', 4), caras([0, G.jubilo], [10.4, G.feliz]), {encima: true, orden: 1352}),
      rol('peludo', prende, 12.2, fijo(664, 1432, s1(1432)), bailando('brinca', 22, 1, 1), () => G.jubilo), rol('plumon', prende, 12.2, fijo(1352, 1432, s1(1432)), bailando('puños', -22, 1.1, 2), () => G.jubilo),
    ],
    extra: (t, u, src) => [...bocinas(src, t, 1), ...filas([1545, 1650, 1770], (y) => s1(y) * 0.94, t, [380, 1620], (i, j) => (t - m.setecientas + 0.62 - 0.16 * (2 - j) - 0.34 * azar(i + 70)) / 0.26, 196)],
    sobre: (t) => confeti(t, prende, 640, 900, 22, 520) + confeti(t, prende, 1360, 900, 22, 520),
  };
  /* ---------------- C · los permisos */
  const PAPEL: Array<[number, number, number, string, number]> = [[m.presiones, 226, 606, 'RUIDO', -7], [m.permisos, 540, 584, 'LUGAR', 3], [m.negados, 850, 606, 'PERMISO', 8]];
  const idea = m.ultima + 0.12;
  const apagon = m.apaga;
  const encoge = (gira: number, sem: number): FP => poses([11, bailando((['olas', 'puños', 'mece'] as Baile[])[sem], gira, 0.9, sem)],
    [m.presiones + 0.1, parado({gira: gira * 0.5, cab: -gira, ml: 0.3, dl: 0.3, mf: 0.3, df: 0.3, ma: 0.05, da: 0.05, sq: 0.96}), 0.14], [m.permisos + 0.1, parado({gira: 0, incl: -3, ml: 0.2, dl: 0.2, mf: 0.1, df: 0.1, ma: 0.7, da: 0.7, sq: 0.95}), 0.14],
    [m.negados + 0.1, parado({gira: 0, ml: 0.08, dl: 0.08, ma: 0.86, da: 0.86, mf: 0.2, df: 0.2, sq: 0.9, dobla: 4}), 0.12], [apagon + 0.1, parado({gira: gira * 0.6, ml: 0.06, dl: 0.06, ma: -0.96, da: -0.96, sq: 0.95, dobla: 10, ladea: 6}), 0.24]);
  const triste = caras([11, G.feliz], [m.presiones + 0.08, G.sorpresa], [m.permisos + 0.08, G.susto], [apagon + 0.08, G.pena], [idea + 0.1, G.jubilo]);
  const negados: Toma = {
    esc: 'montana', de: 11.6, a: m.salta,
    cam: camara([11.6, 1000, 1222, 1.4], [12.0, 1000, 1220, 1.37], [m.presiones + 0.25, 1000, 1165, 1.17], [m.negados, 1000, 1185, 1.22], [apagon + 0.1, 1000, 1190, 1.24], [idea, 1000, 1200, 1.3], [15.8, 1010, 1210, 1.36]),
    noche: (t) => 0.3 + 0.34 * paso(t, apagon, 0.16), luz: (t) => (t < apagon ? 1 : 0.95 * (1 - cl((t - apagon) / 0.3)) * Math.round(0.3 + azar(Math.floor(t * 26))) + 0.05), haces: fiesta.haces,
    tapas: [['mesa', 1368]],
    roles: [
      rol('peludo', 11.6, 16, fijo(690, 1610, s1(1610)), poses([11, encoge(18, 0)], [idea + 0.08, parado({gira: 46, ml: 0.3, dl: 0.3, ma: 0.7, da: 0.7, mf: 0.2, df: 0.2}), 0.2]), triste),
      rol('swarup', 11.6, 16, fijo(1000, 1590, s1(1590)), poses([11, encoge(-6, 1)], [idea - 0.05, parado({gira: 12, sq: 1.03, dl: 0.28, df: 0.2, da: 0.98, ml: 0.35, mf: 0.2, ma: -0.4}), 0.18]), caras([11, G.feliz], [m.presiones + 0.08, G.sorpresa], [m.permisos + 0.08, G.pena], [m.negados, G.susto], [apagon + 0.08, G.pena], [idea - 0.05, G.jubilo]), {tipoD: (t) => (t > idea ? 'dedo' : 'palma')}),
      rol('plumon', 11.6, 16, fijo(1322, 1612, s1(1612)), poses([11, encoge(-18, 2)], [idea + 0.08, parado({gira: -46, ml: 0.3, dl: 0.3, ma: 0.7, da: 0.7, mf: 0.2, df: 0.2}), 0.2]), triste),
      rol(4, 11.6, 16, fijo(500, 1470, s1(1470)), encoge(20, 1), triste), rol(5, 11.6, 16, fijo(1510, 1470, s1(1470)), encoge(-20, 0), triste),
    ],
    extra: (t, u, src) => bocinas(src, t, t < apagon ? 1 : 0),
    sobre: (t) => (t > idea - 0.05 ? golpe(t, idea, 1000 + 70, 900, 90, C.lima) : ''),
    cuadro: (t) => PAPEL.map(([t0, x, y, tit, r], i) => {
      if (t < t0 - 0.06) return '';
      const u = cl((t - t0 + 0.06) / 0.18);
      const fuera = cl((t - m.ultima + 0.1 - i * 0.07) / 0.42);
      return g(`translate(${n(x + (i - 1) * 90 * fuera)} ${n(mez(-300, y, u * u) + 1500 * fuera * fuera)}) rotate(${n(r + 9 * Math.exp(-(t - t0) * 5) * Math.sin((t - t0) * 24) + (i - 1) * 60 * fuera)})`, permiso(262, 222, (t - t0 - 0.12) / 0.13, tit)) + golpe(t, t0 + 0.16, x, y, 190, C.amar);
    }).join(''),
  };
  /* ---------------- C2/D1 · de pueblo en pueblo */
  const xP = curva([15.1, 260], [15.5, 560], [16.5, 1130], [16.85, 1210], [17.3, 1210], [17.62, 1300], [18.2, 1720], [19.3, 2560]);
  const alza = (q: Quien, c: Partial<Pose>, gira: number): FP => (t) => { const b = Math.abs(Math.sin(Math.PI * (t / T))); return P({...c, gira, alt: 26 * b, sq: 0.97 + 0.05 * b, pr: 20 * b, qr: 20 * b, ma: (c.ma ?? 0) + (q === 'peludo' ? 0.1 * b : 0), da: (c.da ?? 0) + (q === 'peludo' ? 0.1 * b : 0)}); };
  const trioPueblo = trio('pueblo', 15.1, 19.3, xP, 1625, {sep: 262}).map((r, i): Rol => ({...r, pose: (t) => { const w = paso(t, 16.75, 0.16) * (1 - paso(t, 17.24, 0.16)); return w > 0 ? mezclaP(r.pose(t), alza(r.quien, i === 1 ? ARRIBA('peludo') : ABRAZA, [-14, 6, 20][i])(t), w) : r.pose(t); }, cara: caras([15, [G.firme, G.feliz, G.feliz][i]], [16.75, G.jubilo], [17.4, [G.firme, G.jubilo, G.feliz][i]])}));
  const vecino = (q: Quien, x: number, y: number, g0: number, sem: number): Rol => rol(q, 15.1, 19.4, fijo(x, y, TAM.pueblo(y)), (t) => ({...baila(P({gira: g0}), t / T, 'mece', 0.5, sem), dl: 0.42 + 0.12 * Math.sin(t * 11 + sem), df: 0.2, da: 0.74}), () => G.feliz);
  const pueblo: Toma = {
    esc: 'pueblo', de: 15.2, a: 18.88,
    cam: camara([15.1, 470, 1215, 1.34], [15.68, 500, 1215, 1.34], [16.45, 960, 1215, 1.34], [16.9, 985, 1215, 1.34], [17.4, 1000, 1215, 1.34], [18.2, 1400, 1215, 1.34], [19.2, 1590, 1215, 1.34]),
    tapas: [['letrero', 1500], ['poste', 1500], ['barda', 1500]],
    roles: [...trioPueblo, vecino('veterano', 905, 1420, -20, 1), vecino(3, 1130, 1440, -30, 2), vecino(6, 1445, 1420, -20, 3)],
    extra: (t) => [{y: 1501, svg: g(`translate(248 1338) rotate(${n(2.4 * Math.exp(-Math.max(0, t - 15.6) * 3) * Math.sin(t * 20))})`, texto(0, -18, 'TERESINA', 32, '#fff6df', 172) + texto(0, 16, 'DE GOIÁS', 32, '#fff6df', 172) + texto(0, 46, 'OTRO PUEBLO', 17, C.lima, 140))}],
  };
  /* ---------------- D · el mar */
  const xM = curva([18.5, 60], [18.9, 380], [19.7, 900], [20.25, 1110], [20.5, 1130]);
  const deja = m.bahia;
  const s3 = TAM.playa;
  const senala = (q: number): FP => poses([20, parado({gira: 26, ml: 0.16, dl: 0.16, mf: 0.6, df: 0.6, ma: -0.5, da: -0.5, incl: 10, sq: 0.9})], [deja + 0.26, parado([{gira: 118, cab: 20, dl: 0.75, df: 0.4, da: 0.42, sq: 1.02}, {gira: 130, ml: 0.35, dl: 0.35, ma: 0.75, da: 0.75, mf: 0.2, df: 0.2}, {gira: 128, ml: 0.3, dl: 0.3, ma: 0.6, da: 0.6, mf: 0.3, df: 0.3}][q]), 0.3],
    [m.resultado - 0.04, parado([{gira: 8, cab: -6, dl: 0.12, df: 0.42, da: 0.02, ladea: -5}, {gira: 12, dl: -0.1, df: 0.5, da: -0.02, ladea: 7}, {gira: -4, ml: 0.42, dl: 0.42, mf: 0.4, df: 0.4, ma: -0.32, da: -0.32, ladea: 5}][q]), 0.24], [m.golpe - 0.36, parado({gira: 0, ml: 0.3, dl: 0.3, mf: 0.25, df: 0.25, ma: 0.35, da: 0.35, sq: 1.03}), 0.2]);
  const alMar: Toma = {
    esc: 'playa', de: 18.6, a: m.golpe,
    cam: camara([18.5, 560, 1225, 1.34], [19.0, 620, 1220, 1.32], [19.9, 960, 1130, 1.12], [20.7, 940, 1130, 1.12], [m.resultado - 0.1, 900, 1180, 1.2], [m.resultado + 0.3, 880, 1235, 1.34], [m.golpe, 900, 1235, 1.4]),
    noche: (t) => 0.72 * paso(t, m.llega, 1.1), luz: () => 0,
    tapas: [['barca', 1345]],
    roles: trio('playa', 18.5, 23, xM, 1580, {sep: 250, suelta: deja, luego: [0, 1, 2].map((i) => senala(i)), cara: [0, 1, 2].map((i) => caras([18, [G.feliz, G.jubilo, G.jubilo][i]], [20.2, G.jubilo], [m.resultado, G.pensando], [m.golpe - 0.36, G.sorpresa]))}),
    extra: (t, u, src) => (t < deja ? [] : [[0, 1130, 1275], [1, 880, 752], [2, 640, 505]].map(([i, a, b]) => { const w = cl((t - deja - 0.02) / 0.3); const q = 1 - 0.14 * Math.exp(-Math.max(0, t - deja - 0.34) * 9) * Math.cos(Math.max(0, t - deja - 0.34) * 26) * (w >= 1 ? 1 : 0); return {y: 1490 + i, svg: g(`translate(${n(mez(a, b, suave(w)))} ${n(mez(1260, 1490, w * w) - 12 * Math.sin(Math.PI * w))}) scale(${n((2 - q) * 100) / 100} ${n(q * 100) / 100})`, i === 0 ? g('scale(.74) translate(0 -22)', cajon) : bocina(i === 1 ? 'bocina1' : 'bocina2', i === 1 ? 168 : 140)(src))}; })),
    sobre: (t, u) => { const k = paso(t, m.golpe - 0.75, 0.75); return k > 0 ? `<g style="mix-blend-mode:screen"><ellipse cx="1000" cy="1020" rx="${n(300 + 700 * k)}" ry="${n(120 + 420 * k)}" fill="url(#pvho)" opacity="${n(k * 100) / 100}"/></g>` : ''; },
  };
  /* ---------------- E · siete escenarios */
  const s4 = TAM.festival;
  const ESCENARIOS: Array<[number, number, number, string]> = [[264, 1096, 300, RIG.rosa], [300, 752, 250, RIG.cian], [517, 520, 170, RIG.cian], [1000, 700, 380, RIG.mora], [1465, 512, 190, RIG.rosa], [1738, 752, 230, RIG.amar], [1755, 1100, 300, RIG.cian]];
  const NUM = (i: number) => m.siete + (i * T) / 2;
  const baile3 = (sem: number, gira: number): FP => bailando(sem === 1 ? 'olas' : 'brinca', gira, 1.05, sem);
  const camE = camara([m.golpe - 0.3, 1000, 760, 2.4], [m.golpe, 1000, 770, 2.25], [m.golpe + 0.35, 1000, 880, 1.5], [m.golpe + 0.85, 1000, 975, 1.1], [24.2, 990, 985, 1.06], [m.siete - 0.05, 620, 935, 1.05], [m.siete + 0.6, 660, 930, 1.03], [m.siete + 1.05, 1390, 930, 1.03], [m.siete + 1.55, 1430, 940, 1.05], [m.veinte, 1060, 1005, 1.05], [m.veinte + 0.5, 1000, 1030, 1.05], [29, 1000, 1025, 1.12]);
  const golpeE: Toma = {
    esc: 'festival', de: m.golpe, a: 28.72, cam: camE,
    noche: () => 0.16, luz: () => 1, haces: ESCENARIOS.flatMap(([x, y, , c], i): Array<[number, number, string, -1]> => [[x - 60, y - (i === 3 ? 60 : 40), c, -1], [x + 60, y - (i === 3 ? 60 : 40), [RIG.lima, RIG.rosa, RIG.amar][i % 3], -1]]),
    roles: ([['peludo', 700, 1, 172], ['swarup', 1000, 0, 184], ['plumon', 1306, 2, 196]] as Array<[Quien, number, number, number]>).map(([q, x, i, gi]) => rol(q, m.golpe, 29.2, fijo(x, 1822, 0.92), poses([22, parado({gira: gi, ml: 0.5, dl: 0.5, ma: 0.5, da: 0.5, mf: 0.1, df: 0.1, alt: 0})], [m.golpe + 0.5, baile3(i, gi), 0.3]), () => G.jubilo, {tinte: 'contraluz'})),
    extra: (t) => { const c = camE(t); const v: [number, number] = [c.x - 540 / c.z, c.x + 540 / c.z]; return [...(t < m.veinte - 0.3 ? [] : filas([965, 1005, 1050, 1100, 1155, 1215], (y) => 0.16 + (y - 965) * 0.00056, t, [Math.max(v[0], 690), Math.min(v[1], 1310)], (i, j) => (t - m.veinte - 0.25 - (5 - j) * 0.07 - 0.2 * azar(i + 44)) / 0.24, 178, 900)), ...filas([1282, 1318, 1360, 1410, 1470, 1545, 1635], (y) => s4(y) * 1.02, t, v, (i, j) => (azar(i + 12) < 0.34 ? 1 : (t - m.veinte + 0.2 - (6 - j) * 0.075 - 0.2 * azar(i + 44)) / 0.24), 178, 300)]; },
    sobre: (t, u) => ESCENARIOS.map(([x, y, r, c], i) => { const e = pop(t, NUM(i), 0.26); if (!e || t > m.veinte + 0.1) return ''; const k = (1 - cl((t - m.veinte + 0.15) / 0.2)) * e; return `<g style="mix-blend-mode:screen"><circle cx="${x}" cy="${y}" r="${r}" fill="url(#pvho)" opacity="${n(0.75 * k * 100) / 100}"/></g>` + golpe(t, NUM(i), x, y, 130, c) + g(`translate(${x} ${y}) scale(${n(k * 100) / 100})`, ci(0, 0, 62, INK) + ci(0, 0, 54, C.lima) + texto(0, 26, String(i + 1), 72, INK)); }).join('') + (t < m.golpe + 1.6 ? confeti(t, m.golpe + 0.05, 700, 1000, 26, 620) + confeti(t, m.golpe + 0.05, 1300, 1000, 26, 620) : '') + confeti(t, m.veinte + 0.05, 760, 1150, 22, 520) + confeti(t, m.veinte + 0.05, 1240, 1150, 22, 520),
  };
  /* ---------------- F · Alok */
  const s5 = TAM.cabina;
  const [sube, cambia] = [m.casi - 0.04, m.hoy + 0.14];
  const kid = curva([28, 1580], [sube, 1580], [sube + 0.24, 1316], [sube + 0.4, 1338], [34, 1338]);
  const bha = curva([28, 1760], [m.hijo - 0.2, 1760], [m.hijo + 0.02, 1330], [m.hijo + 0.18, 1352], [34, 1352]);
  const swF = curva([28, 990], [m.casi - 0.55, 984], [m.casi + 0.05, 764], [34, 762]);
  const cabina: Toma = {
    esc: 'cabina', de: 28.4, a: m.edicion - 0.1,
    cam: camara([28.3, 1000, 1120, 1.5], [29.0, 1000, 1110, 1.4], [m.casi - 0.35, 960, 1100, 1.32], [m.casi + 0.3, 970, 1062, 1.5], [m.hijo - 0.15, 990, 1070, 1.42], [m.hijo + 0.3, 1005, 1090, 1.24], [m.hoy, 1010, 1085, 1.27], [m.hoy + 0.4, 1022, 1052, 1.5], [m.alok + 0.1, 1010, 1085, 1.27], [34.2, 1005, 1090, 1.22]),
    noche: (t) => 0.06 + 0.42 * paso(t, m.hoy, 0.35), luz: (t) => 0.7 + 0.3 * paso(t, m.hoy, 0.3), haces: [[560, 700, RIG.rosa, 1], [1420, 700, RIG.cian, 1]],
    tapas: [['postes', 1442], ['audifonos', 1443], ['mostrador', 1450]],
    roles: [
      rol('swarup', 28.3, 34.3, (t) => ({x: swF(t), y: 1440, s: 0.95}), sobreMesa(poses([28, bailando('dj', 4)], [m.casi - 0.5, (t) => baila(P({gira: 40, ml: 0.1, dl: 0.4, df: 0.4, da: 0.1}), t / T, 'mece', 0.4), 0.3], [m.hijo - 0.1, (t) => ({...baila(P({gira: 48}), t / T, 'mece', 0.4), dl: 0.62, df: 0.35, da: -0.08, ml: 0.42, mf: 0.08, ma: 0.78}), 0.26], [cambia, bailando('uno', 30, 0.9, 2), 0.2]), -0.2), caras([28, G.feliz], [m.casi, G.sorpresa], [m.casi + 0.5, G.jubilo], [m.hoy + 0.05, G.sorpresa], [m.alok, G.jubilo]), {encima: true, orden: 1440, corta: 1400, sinSombra: true}),
      rol('alokito', 28.3, cambia, (t) => ({x: 1012, y: kid(t), s: 0.95}), sobreMesa(poses([28, (t) => baila(P({gira: -26, ml: 0.12, dl: 0.12, mf: 0.5, df: 0.5, ma: 0.62, da: 0.62}), t / T, 'dj', 0.2)], [sube, parado({gira: 0, ml: 0.35, dl: 0.35, ma: 0.9, da: 0.9, sq: 1.05}), 0.16], [m.nino + 0.05, bailando('dj', 2, 1.1), 0.24], [m.hoy - 0.05, (t) => P({gira: 420 * cl((t - m.hoy + 0.05) / 0.3) ** 1.6, ma: -0.1, da: -0.1, ml: 0.5, dl: 0.5}), 0.14]), 0), caras([28, G.sorpresa], [sube + 0.05, G.jubilo]), {encima: true, manosDe: sube + 0.12, orden: 1439, corta: 1400, sinSombra: true}),
      rol('alok', cambia, 34.3, (t) => ({x: 1000, y: 1448, s: mez(0.66, 0.91, pop(t, cambia, 0.34))}), sobreMesa(poses([cambia, (t) => P({gira: -300 * (1 - suave((t - cambia) / 0.32)), ma: -0.1, da: -0.1, ml: 0.5, dl: 0.5})], [cambia + 0.32, parado({gira: 6, ml: 0.3, mf: 0.3, ma: -0.1, dl: 0.32, da: 0.92, sq: 1.02}), 0.2], [m.alok + 0.02, bailando('dj', 4, 1.1), 0.28]), -0.26), () => G.jubilo, {encima: true, orden: 1439, corta: 1400, sinSombra: true}),
      rol('bhaskar', m.hijo - 0.3, 34.3, (t) => ({x: 1304, y: bha(t), s: 0.95}), sobreMesa(poses([30, parado({gira: -14, ml: 0.35, dl: 0.35, ma: 0.9, da: 0.9})], [m.hijo + 0.35, bailando('uno', -18, 1, 1), 0.24]), 0.12), caras([30, G.jubilo], [m.hoy + 0.05, G.sorpresa], [m.alok, G.jubilo]), {encima: true, manosDe: m.hijo - 0.04, orden: 1438, corta: 1400, sinSombra: true}),
      rol('peludo', 28.3, 34.3, fijo(1392, 1850, 1), bailando('olas', 200, 1, 1), () => G.jubilo, {tinte: 'contraluz'}), rol('plumon', 28.3, 34.3, fijo(610, 1850, 1), bailando('brinca', 160, 1, 2), () => G.jubilo, {tinte: 'contraluz'}),
    ],
    extra: (t) => filas([1730, 1930], (y) => (y < 1800 ? 0.8 : 1), t, [420, 1600], () => 1, 200, 700).map((q) => ({...q, svg: `<g filter="url(#contraluz)">${q.svg}</g>`})),
    sobre: (t) => golpe(t, cambia, 1020, 950, 260, C.lima) + confeti(t, cambia, 1020, 900, 30, 520),
  };
  /* ---------------- G · boletos agotados */
  const s6 = TAM.taquilla;
  const cierra = m.agotados;
  const ay = (g0: number, d: number): FP => parado({gira: g0 * 0.3, ml: 0.02, dl: 0.02, mf: 0.15, df: 0.15, ma: 0.95 + d, da: 0.95 + d, sq: 0.94, incl: 3});
  const salta = (t: number, j: number) => 70 * Math.sin(Math.PI * cl((t - cierra - 0.06 - j * 0.05) / 0.3));
  const fila = ([['peludo', 0], ['plumon', 1], [2, 2], [6, 3]] as Array<[Quien, number]>).map(([q, i]): Rol => {
    const t1 = 35.75 + i * 0.12;
    const X = (k: number) => (k < 0 ? 1052 : 1236 + k * 172);
    const x = curva([33, X(i)], [t1, X(i)], [t1 + 0.86, X(i - 1)], [39, X(i - 1)]);
    const y = curva([33, 1332], [t1, 1332], [t1 + 0.84, i ? 1332 : 1424], [39, i ? 1332 : 1424]);
    const a = anden(q, x, y, s6, 0, -1);
    const gi = -58 + i * 6;
    return rol(q, 33.4, 38.95, a.lugar, poses([33, (t) => a.pon(baila(P({gira: gi}), t / T, 'mece', 0.7, i), t)], ...(i ? [] : [[36.66, parado({gira: -66, ml: 0.3, mf: 0.8, ma: 0.05}), 0.24] as [number, FP, number]]), [cierra + 0.05 + i * 0.05, (t) => ({...ay(gi, q === 'peludo' ? 0.1 : 0)(t), alt: salta(t, i)}), 0.14]), caras([33, G.feliz], [36.4, i ? G.feliz : G.jubilo], [cierra + 0.04 + i * 0.05, G.susto], [cierra + 0.7, i % 2 ? G.pena : G.susto]));
  });
  const xC = curva([33, 1052], [35.45, 1052], [36.1, 860], [37.1, 380], [38, 40]);
  const yC = curva([33, 1424], [35.45, 1424], [36.0, 1520], [38, 1560]);
  const andC = anden(0, xC, yC, s6, 0.3, -1);
  const boleto = g('rotate(-10)', rect(-58, -34, 116, 60, C.lima, 7, 'rx="8"') + raya('M22 -34V26', 4, INK, 'stroke-dasharray="7 7"') + texto(-18, 8, '19', 34, INK));
  const taquilla: Toma = {
    esc: 'taquilla', de: 33.4, a: m.cierre - 0.11,
    cam: camara([33.4, 800, 890, 1.3], [34.1, 820, 900, 1.22], [35.0, 900, 908, 1.12], [cierra - 0.25, 905, 908, 1.12], [cierra + 0.2, 860, 864, 1.28], [38.5, 872, 862, 1.24], [39, 875, 862, 1.23]),
    tapas: [['repisa', 1346], ['cuerda', 1361]],
    roles: [
      rol('veterano', 33.4, 38.95, fijo(776, 1352, 0.72), (t) => ({...baila(P({gira: 24}), t / T, 'mece', 0.5), dl: 0.5, df: 0.4, da: 0.2 + 0.3 * paso(t, 35.0, 0.2) * (1 - paso(t, 35.5, 0.2))}), () => G.feliz, {orden: 1340, corta: 1112, sinSombra: true}),
      rol(0, 33.4, 38.2, andC.lugar, poses([33, (t) => andC.pon(baila(P({gira: -60, ml: 0.25, mf: 0.6, ma: -0.2}), t / T, 'mece', 0.5), t)], [35.25, (t) => ({...andC.pon(P({gira: -50}), t, 62), ml: 0.3, mf: 0.75, ma: 0.7}), 0.22]), caras([33, G.feliz], [35.25, G.jubilo]), {}),
      ...fila,
    ],
    extra: (t) => {
      const l = andC.lugar(t);
      const h = cl((t - cierra + 0.06) / 0.13);
      const cort = h <= 0 ? '' : g(`translate(0 ${n(-14 * Math.exp(-(t - cierra) * 10) * Math.abs(Math.sin((t - cierra) * 30)))})`, [0, 1, 2, 3, 4, 5, 6].map((i) => rect(536 + i * 66.5, 926, 67, 178 * h * h, i % 2 ? '#fff1d6' : '#ff3d5e')).join('') + `<path d="M536 ${n(926 + 178 * h * h)}h465" stroke="${INK}" stroke-width="9"/>` + rect(536, 926, 465, 178 * h * h, 'none', 7));
      const sello = pop(t, cierra + 0.1, 0.2);
      return [...(t > 35.2 && t < 38.2 ? [{y: l.y + 0.5, svg: g(`translate(${n(l.x - 150 * l.s)} ${n(l.y - 610 * l.s)}) scale(${n(pop(t, 35.25, 0.24) * 0.95 * 100) / 100}) rotate(${n(8 * Math.sin(t * 9))})`, boleto)}] : []),
        {y: 1341, svg: cort}, {y: 1347, svg: texto(808, 536, 'EDICIÓN 19', 34, '#6b2a12', 250) + texto(808, 626, 'BOLETOS', 82, '#6b2a12', 420)},
        ...(sello ? [{y: 1348, svg: g(`translate(770 1016) rotate(-8) scale(${n(mez(1.8, 1, cl((t - cierra - 0.1) / 0.12)) * 100) / 100})`, `<g opacity="${n(cl((t - cierra - 0.1) / 0.07) * 100) / 100}">${rect(-262, -66, 524, 132, '#fff6df', 10, 'rx="14"')}${rect(-248, -52, 496, 104, 'none', 0, 'rx="9" stroke="#ff3d5e" stroke-width="7"')}${texto(0, 28, 'AGOTADO', 78, '#ff3d5e', 440)}</g>`)}] : [])];
    },
    sobre: (t) => golpe(t, cierra + 0.14, 770, 1016, 330, '#fff'),
  };
  /* ---------------- H · ¿montaña o playa? */
  // Plumón entra bailando cuando la raya ya pasó: así no se parte ninguna cara
  const bis: Toma = {...fiesta, de: 37, a: FIN + 1, roles: fiesta.roles.map((q) => (q.quien === 'plumon' ? {...q, lugar: (t) => { const l = q.lugar(t); return {...l, x: l.x + 520 * (1 - paso(t, -1.08, 0.46))}; }} : q))};
  const playaFin: Toma = {
    esc: 'playa', de: 37, a: FIN + 1, cam: camara([38, 1010, 1190, 1.24], [FIN, 1010, 1190, 1.32]), noche: () => 0.24, luz: () => 1, haces: [[700, 1330, RIG.rosa, -1], [1310, 1330, RIG.cian, -1]],
    roles: ([[2, 962, 1590, 'brinca', 16], [5, 1132, 1600, 'olas', -14], ['alokito', 1300, 1510, 'puños', -10], [3, 640, 1540, 'uno', 24], [6, 1390, 1540, 'uno', -24]] as Array<[Quien, number, number, Baile, number]>).map(([q, x, y, b, gi], i) => rol(q, 37, FIN + 1, fijo(x, y, s3(y)), bailando(b, gi, 1, i), () => (i % 2 ? G.contento : G.jubilo))),
    extra: (t, u, src) => [[740, 'bocina1'], [1280, 'bocina2']].map(([x, k]) => ({y: 1450, svg: g(`translate(${x} 1450) scale(1 ${n((1 + 0.035 * caida(t / T)) * 1000) / 1000})`, bocina(k as string, 158)(src))})),
  };
  const baja = p.tomas?.[0]?.y ?? 0;
  const r = [fiesta, huida, aPlaya, llegada, noventa, negados, pueblo, alMar, golpeE, cabina, taquilla, bis, playaFin].map((q) => (baja ? {...q, cam: (t: number) => { const c = q.cam(t); return {...c, y: c.y + baja}; }} : q));
  memo.set(p.m, r);
  return r;
}
const FUENTE = new WeakMap<object, {f: Img}>();
/** las bocinas de la montaña: puestas y latiendo (1) o el hueco que dejan (0) */
function bocinas(src: Img, t: number, on: number): Pieza[] {
  const Q = ESCENAS.montana.piezas as Record<string, number[]>;
  const im = (k: string) => { const [x, y, w, h] = Q[k]; return `<image href="${src(`assets/paralello/montana/${k}.webp`)}" x="${x}" y="${y}" width="${w}" height="${h}"/>`; };
  const hueco: Pieza = {y: 0, svg: im('hueco1') + im('hueco2')};
  if (!on) return [hueco];
  const late = 0.045 * caida(t / T);
  return [hueco, {y: 1349, svg: ['bocina1', 'bocina2'].map((k) => { const [x, y, w, h] = Q[k]; return g(`translate(${x + w / 2} ${y + h}) scale(${n((1 - late * 0.4) * 1000) / 1000} ${n((1 + late) * 1000) / 1000}) translate(${-x - w / 2} ${-y - h})`, im(k)); }).join('')}];
}

/* ------------------------------------------------ dibuja una toma */
function pinta(q: Toma, t: number, u: string, src: Img, sx = 540, dx = 0, kz = 1): string {
  const E = ESCENAS[q.esc];
  const Q = E.piezas as Record<string, number[]>;
  const b = t / T;
  const luz = q.luz?.(t) ?? 0;
  const late = caida(b);
  const c0 = q.cam(t);
  // nunca tan lejos que se acabe el dibujo
  const z0 = Math.max(0.98, c0.z * kz * (1 + 0.006 * late * luz));
  const c = {x: cl(c0.x + dx, sx / z0 + 4, 1996 - (1080 - sx) / z0), y: cl(c0.y, 960 / z0 + 4, 1996 - 960 / z0), z: z0};
  const m2 = (v: number) => Math.round(v * 100) / 100;
  /** d < 1 queda lejos, 1 es el suelo, más de 1 está pegado a la cámara */
  const capa = (d: number, s: string) => { const z = c.z * (1 + (d - 1) * 0.6); return g(`translate(${m2(sx)} 960) scale(${Math.round(z * 1e4) / 1e4}) translate(${m2(-1000 - (c.x - 1000) * d)} ${m2(-1000 - (c.y - 1000) * d)})`, s); };
  const img = (k: string, x: number, y: number, w: number, h: number) => `<image href="${src(`assets/paralello/${q.esc}/${k}.webp`)}" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
  const pz = (k: string) => { const [x, y, w, h] = Q[k]; return img(k, x, y, w, h); };
  const items: Pieza[] = [];
  const sombras: string[] = [];
  q.roles.forEach((r, i) => {
    if (t < r.de || t > r.a) return;
    const l = r.lugar(t);
    const orden = r.orden ?? l.y;
    const viste = (s: string) => { const a = r.tinte ? `<g filter="url(#contraluz)">${s}</g>` : s; return r.corta ? `<g clip-path="url(#${u}k${i})">${a}</g>` : a; };
    const alt = r.pose(t).alt;
    if (!r.sinSombra) sombras.push(`<ellipse cx="${n(l.x + 12 * l.s)}" cy="${n(l.y + 3)}" rx="${n(150 * l.s * (1 - alt * 0.0035))}" ry="${n(21 * l.s * (1 - alt * 0.0035))}" fill="#3a1668" opacity="${n((0.55 - alt * 0.0025) * 100) / 100}" style="mix-blend-mode:multiply"/>`);
    items.push({y: orden, svg: (r.corta ? `<clipPath id="${u}k${i}"><rect x="-200" y="-200" width="2400" height="${200 + r.corta}"/></clipPath>` : '') + viste(actor(`${u}r${i}`, r, t))});
    if (r.encima && (r.manosDe === undefined || t >= r.manosDe)) { const tapa = Math.max(...(q.tapas ?? []).map((a) => a[1])); items.push({y: tapa + 0.1, svg: viste(actor(`${u}m${i}`, r, t, 'brazos'))}); }
    if (r.polvo) for (let k = 0; k < 4; k++) { const te = Math.floor(t / 0.15) * 0.15 - k * 0.15; const w = (t - te) / 0.6; const [a, z] = [r.lugar(te - 0.03), r.lugar(te)]; if (w > 1 || te < r.de + 0.05 || Math.abs(z.x - a.x) < 8) continue; items.push({y: l.y + 0.2, svg: `<g opacity="${n((1 - w) * 55) / 100}">${[[0, 0, 1], [-30, -6, 0.7], [26, -4, 0.6]].map(([ax, ay, k2]) => ci(z.x + ax * (0.6 + w) - 30, z.y + ay - 26 * w, 22 * z.s * k2 * (0.6 + 1.1 * w), '#ffe6d0')).join('')}</g>`}); }
  });
  (q.tapas ?? []).forEach(([k, y]) => items.push({y, svg: pz(k)}));
  (q.extra?.(t, u, src) ?? []).forEach((a) => items.push(a));
  const noche = q.noche?.(t) ?? 0;
  // focos del dibujo: laten en dos turnos con la música
  const R = q.esc === 'festival' ? 3.4 : 4.6;
  const focos = luz <= 0.02 ? '' : (E.focos as number[][]).map(([x, y, r], i) => { const on = luz * (0.5 + 0.5 * ((Math.floor(b) + i) % 2 ? late : 0.35)); return `<circle cx="${x}" cy="${y}" r="${n(r * R)}" fill="url(#pvfo)" opacity="${n(cl(on) * 100) / 100}"/>`; }).join('');
  const vis = (x: number) => Math.abs(x - c.x) < 540 / c.z + 420;
  const haces = luz <= 0.3 ? '' : (q.haces ?? []).map(([x, y, col, d], i) => {
    if (!vis(x)) return '';
    const chico = q.esc === 'festival' ? 0.62 : 1;
    const a = 0.46 * Math.sin((TAU * b) / 8 + i * 1.9) + (x < 1000 ? 0.16 : -0.16);
    const [L, w] = [1050 * chico, 0.085];
    const [p1, p2] = [a - w, a + w].map((v) => [x + L * Math.sin(v), y + d * L * Math.cos(v)]);
    return `<linearGradient id="${u}h${i}" gradientUnits="userSpaceOnUse" x1="${x}" y1="${y}" x2="${n(x + L * Math.sin(a))}" y2="${n(y + d * L * Math.cos(a))}"><stop offset="0" stop-color="${col}" stop-opacity=".85"/><stop offset=".5" stop-color="${col}" stop-opacity=".32"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></linearGradient><path d="M${x - 9} ${y}L${n(p1[0])} ${n(p1[1])}L${n(p2[0])} ${n(p2[1])}L${x + 9} ${y}Z" fill="url(#${u}h${i})" opacity="${n(luz * (0.5 + 0.35 * ((Math.floor(b) + i) % 2 ? late : 0.2)) * 100) / 100}"/>`;
  }).join('');
  // los haces pasan por detrás de la gente: salen de las bocinas, del escenario o del techo, nunca de una cabeza
  if (haces) items.push({y: q.esc === 'festival' ? 960 : q.esc === 'cabina' ? 1437 : 1348, svg: `<g style="mix-blend-mode:screen">${haces}</g>`});
  items.sort((a, z) => a.y - z.y);
  const charcos = luz <= 0.3 || !q.haces || q.esc === 'festival' || q.esc === 'cabina' ? '' : [RIG.rosa, RIG.cian, RIG.lima].map((col, i) => `<ellipse cx="${n(1000 + 420 * Math.sin((TAU * b) / 8 + i * 2.1))}" cy="${1610 + 46 * i}" rx="300" ry="62" fill="url(#pvch${i})" opacity="${n(luz * (0.35 + 0.4 * late) * 100) / 100}"/>`).join('');
  // polvo en el aire o luciérnagas
  const motas = Array.from({length: 16}, (_, i) => { const x = ((azar(i + 7) * 2000 + 24 * t * (1 + (i % 3))) % 2000); if (!vis(x)) return ''; const y = 760 + 760 * azar(i + 21) + 26 * Math.sin(t * 0.9 + i * 2); return `<circle cx="${n(x)}" cy="${n(y)}" r="${n(4 + 5 * azar(i))}" fill="${noche > 0.1 ? '#ffe98a' : '#fff6df'}" opacity="${n(Math.max(0, 0.35 + 0.4 * Math.sin(t * (1.2 + azar(i)) + i * 1.9)) * 100) / 100}"/>`; }).join('');
  const piso = items.filter((a) => a.y === 0).map((a) => a.svg).join('');
  const suma = (s: string) => (s ? `<g style="mix-blend-mode:screen">${s}</g>` : '');
  const mece = (x: number, i: number, s: string) => g(`translate(${x} 2000) skewX(${n((1.2 * Math.sin((TAU * b) / 4 + i * 2) + (luz > 0.5 ? 0.9 * Math.sin(Math.PI * b + i) : 0)) * 100) / 100}) translate(${-x} -2000)`, s);
  const sombraFrente = noche > 0.05 || q.esc === 'cabina' || q.esc === 'festival';
  return capa(0.975, img('lejos', 0, 0, 2000, 2000))
    + capa(1, img('medio', 0, 0, 2000, 2000) + piso + sombras.join('') + items.filter((a) => a.y !== 0).map((a) => a.svg).join('')
      + (noche > 0.01 ? `<rect x="-600" y="-600" width="3200" height="3200" fill="#4b3fc4" opacity="${n(noche * 100) / 100}" style="mix-blend-mode:multiply"/>` : '') + suma(charcos + focos + motas) + (q.sobre?.(t, u) ?? ''))
    + `<g${sombraFrente ? ' filter="url(#contraluz)"' : ''}>${capa(1.24, mece(280, 0, pz('izq')) + mece(1720, 1, pz('der')))}</g>`
    + (q.cuadro?.(t, u) ?? '');
}

/** cómo se pasa a cada toma: [índice, tipo, cuánto dura] */
type Paso = 'corte' | 'barre' | 'iris' | 'flash' | 'baja';
const ENTRA: Paso[] = ['corte', 'barre', 'barre', 'iris', 'flash', 'corte', 'barre', 'barre', 'flash', 'baja', 'barre'];
const DUR: Record<Paso, number> = {corte: 0, barre: 0.34, iris: 0.46, flash: 0, baja: 0.34};

export function drawPintado(p: ParalelloProps, t: number, uid: string, src: Img): string {
  const u = uid.replace(/[^\w]/g, '_');
  const Q = guion(p);
  const fuente = FUENTE.get(p.m);
  if (fuente) fuente.f = src;
  const defs = `<defs><radialGradient id="pvfo"><stop offset="0" stop-color="#fff3a8" stop-opacity=".95"/><stop offset=".3" stop-color="#ffc24a" stop-opacity=".45"/><stop offset="1" stop-color="#ff8a2a" stop-opacity="0"/></radialGradient><radialGradient id="pvho"><stop offset="0" stop-color="#fff0c4" stop-opacity=".9"/><stop offset=".4" stop-color="#ff7ad0" stop-opacity=".5"/><stop offset="1" stop-color="#6a3cff" stop-opacity="0"/></radialGradient>`
    + [RIG.rosa, RIG.cian, RIG.lima].map((col, i) => `<radialGradient id="pvch${i}"><stop offset="0" stop-color="${col}" stop-opacity=".8"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient>`).join('')
    + `<filter id="contraluz" x="-15%" y="-15%" width="130%" height="130%" color-interpolation-filters="sRGB"><feColorMatrix values=".62 0 0 0 .02  0 .52 0 0 0  0 0 .8 0 .06  0 0 0 1 0"/></filter></defs>`;
  const fondo = `<rect width="1080" height="1920" fill="${INK}"/>`;
  const vivo = (i: number, id: string) => pinta(Q[i], t, id, src);
  const [iBis, iPlaya] = [Q.length - 2, Q.length - 1];
  const H = Q[iBis - 1].a;
  let s = '';
  if (t >= H) {
    // montaña o playa: la que se nombra crece; al final gana la montaña y el video vuelve a empezar
    const w = curva([H, 0.5], [p.m.montana2 - 0.1, 0.5], [p.m.montana2 + 0.25, 0.7], [p.m.playa - 0.12, 0.7], [p.m.playa + 0.22, 0.3], [p.fin - 1.25, 0.3], [p.fin - 0.72, 1.1], [p.fin + 1, 1.1])(t);
    const e = 1 - (1 - cl((t - H) / 0.3)) ** 3;
    const [W, ab] = [1080 * w, 70];
    const tt = t - p.fin;
    const izq = pinta(Q[iBis], tt, `${u}a`, src, Math.min(W, 1080) / 2, (w < 0.5 ? mez(-262, -150, cl((w - 0.3) / 0.2)) : -150 * (1 - cl((w - 0.5) / 0.5))), mez(0.74, 1, suave((w - 0.5) / 0.5)));
    const der = w > 1.06 ? '' : pinta(Q[iPlaya], t, `${u}b`, src, (W + 1080) / 2, 38, w < 0.5 ? mez(1, 0.84, cl((w - 0.3) / 0.2)) : mez(0.84, 0.76, cl((w - 0.5) / 0.2)));
    const [cI, cD] = [`M-10 -10H${n(W + ab)}L${n(W - ab)} 1930H-10Z`, `M1090 -10H${n(W + ab)}L${n(W - ab)} 1930H1090Z`];
    s = (e < 1 ? vivo(iBis - 1, `${u}c`) : '')
      + `<clipPath id="${u}cI"><path d="${cI}"/></clipPath><clipPath id="${u}cD"><path d="${cD}"/></clipPath>`
      + (der ? g(`translate(${n((1 - e) * 700)} 0)`, `<g clip-path="url(#${u}cD)">${der}</g>`) : '')
      + g(`translate(${n(-(1 - e) * 700)} 0)`, `<g clip-path="url(#${u}cI)">${izq}</g>`)
      + (w < 1.06 && e > 0.98 ? raya(`M${n(W + ab)} -10L${n(W - ab)} 1930`, 26) + raya(`M${n(W + ab)} -10L${n(W - ab)} 1930`, 12, C.lima) : '');
  } else {
    let i = 0;
    while (i < iBis - 1 && t >= Q[i].a) i++;
    // ¿va pasando de una toma a otra?
    const j = i + 1 < iBis && t > Q[i].a - DUR[ENTRA[i + 1]] / 2 ? i + 1 : i;
    const tipo = ENTRA[j];
    const D = DUR[tipo];
    const v = j > 0 && D ? (t - Q[j - 1].a) / D + 0.5 : 2;
    if (v < 1) {
      const e = suave(v);
      const [A, B] = [vivo(j - 1, `${u}a`), vivo(j, `${u}b`)];
      if (tipo === 'iris') {
        const R = 1500 * e * e;
        s = A + `<clipPath id="${u}ir"><circle cx="540" cy="620" r="${n(R)}"/></clipPath><g clip-path="url(#${u}ir)">${B}</g><circle cx="540" cy="620" r="${n(R)}" fill="none" stroke="${C.lima}" stroke-width="${n(26 * (1 - e) + 4)}"/>`;
      } else {
        const k = n(46 * Math.sin(Math.PI * v));
        const [ax, ay] = tipo === 'barre' ? [-1080, 0] : [0, 1920];
        s = `<filter id="${u}ve" x="0" y="0" width="1080" height="1920" filterUnits="userSpaceOnUse"><feGaussianBlur stdDeviation="${tipo === 'barre' ? `${k} 0` : `0 ${k}`}"/></filter><g filter="url(#${u}ve)">${g(`translate(${n(ax * e)} ${n(ay * e)})`, A)}${g(`translate(${n(ax * (e - 1))} ${n(ay * (e - 1))})`, B)}</g>`;
      }
    } else {
      s = vivo(i, `${u}a`);
      const f0 = i > 0 && ENTRA[i] === 'flash' ? 1 - (t - Q[i - 1].a) / 0.3 : 0;
      if (f0 > 0) s += `<rect width="1080" height="1920" fill="#fff6d8" opacity="${n(0.42 * f0 * f0 * 100) / 100}"/>`;
    }
  }
  // el cielo se oscurece un poco detrás del titular
  const denso = Math.max(paso(t, p.m.salta - 0.1, 0.25) * (1 - paso(t, 18.72, 0.2)), 0.8 * paso(t, p.m.agotados - 0.15, 0.25) * (1 - paso(t, p.m.cierre - 0.2, 0.25)));
  const velo = p.sinVelo ? '' : `<linearGradient id="${u}vl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${INK}" stop-opacity="${n((0.62 + 0.2 * denso) * 100) / 100}"/><stop offset=".6" stop-color="${INK}" stop-opacity="${n((0.4 + 0.3 * denso) * 100) / 100}"/><stop offset="1" stop-color="${INK}" stop-opacity="0"/></linearGradient><rect width="1080" height="620" fill="url(#${u}vl)"/>`;
  return defs + fondo + s + velo + placasDe(p, t);
}
