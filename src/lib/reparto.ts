import {getBoundingBox} from '@remotion/paths';
import {handPaths, smooth, warpMarkup, type FaceNum, type Hand} from './flex';
import {NOCHE_BODY, NOCHE_HEAD, still, turnMarkup} from './giro';

/**
 * Reparto de «Códice de noche»: un muñeco base (origen en los pies, ~900 px de alto) vestido según la época.
 * Todo es SVG en texto; no usa imágenes. Para una época nueva agrega una función a `REPARTO`.
 */
export type Who =
  | 'prehistoria'
  | 'mexica-ella'
  | 'mexica-el'
  | 'mexica-mayor'
  | 'fraile'
  | 'virreinato-ella'
  | 'revolucion-ella'
  | 'revolucion-el'
  | 'hoy'
  | 'hoy-ella';
/** 'point' señala en diagonal, lejos de la cabeza */
/** reach = estira el brazo hacia algo; open = palma abierta («¿y ahora?»); chin = mano a la barbilla; chest = mano al pecho (chin y chest van delante de la ropa).
 *  Pensadas para `rig: "flex"`: mouth = tapa la boca; cheek = mano a la mejilla; belly = panza (risa); wide = brazos abiertos */
export type Arm = 'down' | 'up' | 'hip' | 'hold' | 'point' | 'pointHigh' | 'reach' | 'open' | 'chin' | 'chest' | 'mouth' | 'cheek' | 'belly' | 'wide';
/** worry = boca torcida y cejas de preocupación */
export type Mouth = 'smile' | 'calm' | 'o' | 'worry';
type Pt = [number, number];

export interface Pose {
  armL: Pt[];
  armR: Pt[];
  /** 0–1: dedo índice extendido */
  pointL: number;
  pointR: number;
  look: Pt;
  mouth: Mouth;
  blink: boolean;
  /** inclinación de la cabeza en grados */
  tilt: number;
  /** brazos que pasan por delante de la ropa */
  frontL?: boolean;
  frontR?: boolean;
  /** paso al caminar, −1 a 1 (0 = parado) */
  step?: number;
  /** de espaldas */
  back?: boolean;
  /** trae algo en la mano: suelta la pluma, el dardo o el bastón */
  busy?: boolean;
  /** giro de la cabeza y del cuerpo, −1 (izquierda) a 1 (derecha); ver src/lib/giro.ts */
  turn?: number;
  turnBody?: number;
  /** muñeco flexible (src/lib/actuar.ts) */
  flex?: Flex;
}
/** Lo que el muñeco flexible agrega a la pose. */
export interface Flex {
  body: (x: number, y: number) => Pt;
  leg: (s: number) => (x: number, y: number) => Pt;
  head: {x: number; y: number; ang: number; sx: number; sy: number};
  /** grados que el pelo va atrás de la cabeza */
  lag: number;
  /** escala de los brazos */
  ks: number;
  face: FaceNum;
  handL: {digits: Hand; ang: number};
  handR: {digits: Hand; ang: number};
  hop: number;
  px: number;
}
interface Parts {
  back?: string;
  body: string;
  head: string;
}

const f1 = (n: number) => Number(n).toFixed(1);
const NIGHT = '#1a0f3a';
export const mix = (a: string, b: string, t: number) =>
  '#' +
  [1, 3, 5]
    .map((i) =>
      Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');

const boxes = new Map<string, {x: number; y: number; w: number; h: number}>();
function box(d: string) {
  let b = boxes.get(d);
  if (!b) {
    const r = getBoundingBox(d);
    b = {x: r.x1, y: r.y1, w: Math.max(1, r.x2 - r.x1), h: Math.max(1, r.y2 - r.y1)};
    if (boxes.size > 4000) boxes.clear();
    boxes.set(d, b);
  }
  return b;
}
const dot = (x: number, y: number, r: number) => `M${f1(x - r)},${f1(y)}a${f1(r)},${f1(r)} 0 1 0 ${f1(2 * r)},0a${f1(r)},${f1(r)} 0 1 0 ${f1(-2 * r)},0`;

/** Trama de puntos que crece hacia abajo, del lado contrario a la luz (sombra de imprenta). */
function halftone(b: {x: number; y: number; w: number; h: number}, step: number, k: number, from: Light) {
  let d = '';
  for (let j = 0, y = b.y; y < b.y + b.h + step; y += step * 0.866, j++) {
    for (let x = b.x + (j % 2) * (step / 2); x < b.x + b.w + step; x += step) {
      const u = from === 'right' ? 1 - (x - b.x) / b.w : (x - b.x) / b.w;
      const v = (y - b.y) / b.h;
      const r = step * 0.56 * Math.min(1, Math.max(0, (u * 0.95 + v * 0.5 - 0.72) * 1.25 * k));
      if (r > 0.9) d += dot(x, y, r);
    }
  }
  return d;
}

/** Lado de donde viene la luz. */
export type Light = 'left' | 'right';

interface PartOpt {
  /** false = sin sombra de puntos */
  ht?: boolean;
  step?: number;
  k?: number;
  dots?: string;
  /** dibujo recortado dentro de la pieza (bordados, rayas) */
  inside?: string;
}
/**
 * Crea el dibujante de piezas; `uid` evita choques de ids entre personajes.
 * `light` = lado de la luz (la sombra de puntos cae al contrario); `glow` = color con que esa luz baña cada pieza.
 */
export function painter(uid: string, light: Light = 'left', glow?: string) {
  let n = 0;
  const bath = `${uid}-luz`;
  const [near, far] = light === 'right' ? [1, 0.35] : [0, 0.65];
  const draw = (d: string, fill: string, o: PartOpt = {}) => {
    const id = `${uid}-${n++}`;
    const dark = parseInt(fill.slice(1, 3), 16) < 0x32 && parseInt(fill.slice(3, 5), 16) < 0x32;
    const line = dark ? '#54468c' : mix(fill, NIGHT, 0.6);
    const ht = o.ht === false ? '' : `<path d="${halftone(box(d), o.step ?? 12, o.k ?? 1, light)}" fill="${o.dots ?? mix(fill, NIGHT, 0.55)}" opacity="0.62"/>`;
    const inner = ht || o.inside ? `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${o.inside ?? ''}${ht}</g>` : '';
    const lit = glow ? `${n === 1 ? `<linearGradient id="${bath}" x1="${near}" y1="0.2" x2="${far}" y2="0.45"><stop offset="0" stop-color="${glow}" stop-opacity="0.62"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/></linearGradient>` : ''}<path d="${d}" fill="url(#${bath})"${dark ? ' opacity="0.3"' : ''}/>` : '';
    return `<path d="${d}" fill="${fill}"/>${inner}${lit}<path d="${d}" fill="none" stroke="${line}" stroke-width="3.5" stroke-linejoin="round"/>`;
  };
  /** `front` = brazos que se dibujan al final, delante de la ropa; `turn` = giro de la cabeza */
  /** varias piezas como una sola: el contorno va por fuera y no se ven las uniones (brazo + mano) */
  const union = (ds: string[], fill: string, over = '') => {
    const line = mix(fill, NIGHT, 0.6);
    const id = `${uid}-${n++}`;
    const d = ds.join('');
    return (
      `<path d="${d}" fill="${line}" stroke="${line}" stroke-width="7" stroke-linejoin="round"/><path d="${d}" fill="${fill}"/>` +
      `<clipPath id="${id}"><path d="${ds[0]}"/></clipPath><g clip-path="url(#${id})"><path d="${halftone(box(ds[0]), 12, 0.8, light)}" fill="${mix(fill, NIGHT, 0.55)}" opacity="0.5"/></g>` +
      (glow ? ds.map((x) => `<path d="${x}" fill="url(#${bath})" opacity="0.8"/>`).join('') : '') +
      (over ? `<path d="${over}" fill="none" stroke="${line}" stroke-width="3" stroke-linecap="round" opacity="0.75"/>` : '')
    );
  };
  return Object.assign(draw, {front: '', turn: 0, uid, union});
}
type Paint = ReturnType<typeof painter>;

const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
function bez(P: Pt[], t: number): Pt {
  let q = P;
  while (q.length > 1) q = q.slice(1).map((b, i) => lerp(q[i], b, t));
  return q[0];
}
/** Brazo o vara: cinta de grosor variable con puntas redondas. */
export function limb(P: Pt[], w0: number, w1: number) {
  const n = 18;
  const L = Array.from({length: n + 1}, (_, i) => bez(P, i / n));
  const A: string[] = [];
  const B: string[] = [];
  L.forEach((p, i) => {
    const a = L[Math.max(0, i - 1)];
    const b = L[Math.min(n, i + 1)];
    const m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const w = (w0 + ((w1 - w0) * i) / n) / 2;
    const nx = (-(b[1] - a[1]) / m) * w;
    const ny = ((b[0] - a[0]) / m) * w;
    A.push(`${f1(p[0] + nx)},${f1(p[1] + ny)}`);
    B.unshift(`${f1(p[0] - nx)},${f1(p[1] - ny)}`);
  });
  return `M${A.join('L')}A${f1(w1 / 2)},${f1(w1 / 2)} 0 0 0 ${B[0]}L${B.slice(1).join('L')}A${f1(w0 / 2)},${f1(w0 / 2)} 0 0 0 ${A[0]}Z`;
}
/** Primer tramo de un brazo (para mangas). */
const cut = (P: Pt[], t1: number): Pt[] => {
  if (P.length > 3) {
    const out: Pt[] = [P[0]];
    for (let q = P; q.length > 1; ) out.push((q = q.slice(1).map((b, i) => lerp(q[i], b, t1)))[0]);
    return out;
  }
  const a = bez(P, 0);
  const b = bez(P, t1);
  const c = bez(P, t1 / 2);
  return [a, [2 * c[0] - (a[0] + b[0]) / 2, 2 * c[1] - (a[1] + b[1]) / 2], b];
};
export const ARMS: Record<Arm, (side: number) => Pt[]> = {
  down: (s) => [[s * 98, -545], [s * 138, -440], [s * 128, -318]],
  up: (s) => [[s * 98, -545], [s * 215, -560], [s * 188, -755]],
  hip: (s) => [[s * 98, -545], [s * 200, -430], [s * 96, -352]],
  point: (s) => [[s * 98, -545], [s * 192, -486], [s * 268, -588]],
  pointHigh: (s) => [[s * 98, -545], [s * 212, -600], [s * 246, -812]],
  hold: (s) => [[s * 98, -545], [s * 185, -430], [s * 168, -440]],
  reach: (s) => [[s * 98, -545], [s * 190, -470], [s * 292, -492]],
  open: (s) => [[s * 98, -545], [s * 178, -372], [s * 236, -486]],
  chin: (s) => [[s * 98, -545], [s * 212, -330], [s * 16, -562]],
  chest: (s) => [[s * 98, -545], [s * 206, -356], [s * 30, -462]],
  mouth: (s) => [[s * 98, -545], [s * 214, -420], [s * 22, -606]],
  cheek: (s) => [[s * 98, -545], [s * 232, -450], [s * 104, -640]],
  belly: (s) => [[s * 98, -545], [s * 200, -400], [s * 40, -372]],
  wide: (s) => [[s * 98, -545], [s * 220, -540], [s * 330, -606]],
};

const REACH = 250;
/** Brazo en coordenadas del personaje. `s` = lado (−1/1). `touch` = punto (ya en esas coordenadas) al que llega la mano cuando el brazo es `reach`. */
export function armShape(a: Arm, s: number, touch?: Pt): Pt[] {
  const P = ARMS[a](s);
  if (a !== 'reach' || !touch) return P;
  const S = P[0];
  const [dx, dy] = [touch[0] - S[0], touch[1] - S[1]];
  const d = Math.max(1, Math.hypot(dx, dy));
  const k = Math.min(1, REACH / d);
  const T: Pt = [S[0] + dx * k, S[1] + dy * k];
  // el codo cuelga más cuanto más cerca está lo que toca
  return [S, [(S[0] + T[0]) / 2 + s * 20, (S[1] + T[1]) / 2 + 26 + (REACH - d * k) * 0.75], T];
}

const shine = (x: number, y: number, a = -35) =>
  `<ellipse cx="${x}" cy="${y}" rx="15" ry="7" transform="rotate(${a} ${x} ${y})" fill="#fff" opacity="0.42"/>`;
const TORSO = 'M-70,-580Q0,-560 70,-580Q118,-572 118,-530L112,-292Q0,-276 -112,-292L-118,-530Q-118,-572 -70,-580Z';
const TORSO_LOW = TORSO.replace('Q0,-560', 'Q0,-512');
const band = (y: number, h: number, c: string) => `<rect x="-260" y="${y}" width="520" height="${h}" fill="${c}"/>`;
const zig = (y: number, c: string, w = 6, n = 9, a = 9, x = 135) =>
  `<path d="M${Array.from({length: n * 2 + 1}, (_, i) => `${f1(-x + (2 * x * i) / (n * 2))},${y + (i % 2 ? -a : a)}`).join('L')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"/>`;
const each = (f: (s: number) => string) => f(-1) + f(1);

const CREAM_DOTS = '#a88c9a';

function hand(p: Paint, P: Pt[], skin: string, point: number) {
  const [x, y] = P[P.length - 1];
  // índice en la dirección del brazo y pulgar abierto: se lee como «mira allá»
  const [ax, ay] = P[P.length - 2];
  const m = Math.hypot(x - ax, y - ay) || 1;
  const [dx, dy] = [(x - ax) / m, (y - ay) / m];
  const side = Math.sign(P[0][0]) || 1;
  const [nx, ny] = [dy * side, -dx * side];
  const ray = (a: number, b: number, len: number, w: number) =>
    p(limb([[x, y], [x + (dx * a + nx * b) * len * 0.5, y + (dy * a + ny * b) * len * 0.5], [x + (dx * a + nx * b) * len, y + (dy * a + ny * b) * len]], w, w - 2), skin, {ht: false});
  const finger = point > 0.05 ? ray(0.25, 1, 14 + 20 * point, 22) + ray(1, 0, 22 + 44 * point, 21) : '';
  return finger + p(`M${f1(x - 27)},${f1(y)}a27,27 0 1 0 54,0a27,27 0 1 0 -54,0Z`, skin, {ht: false});
}
const arms = (p: Paint, pose: Pose, skin: string, sleeve?: (P: Pt[]) => string) =>
  [
    [pose.armL, pose.pointL, pose.frontL] as const,
    [pose.armR, pose.pointR, pose.frontR] as const,
  ]
    .map(([P, k, front], i) => {
      const f = pose.flex;
      const bent: Pt[] = [P[0], P[1], P[1], P[2]];
      const h = f && handPaths((i ? f.handR : f.handL).digits, P[2][0], P[2][1], (i ? f.handR : f.handL).ang, i ? 1 : -1, limb);
      const z = h ? still(p.union([limb(bent, 52, 38), ...h.shapes], skin, h.crease) + (sleeve ? sleeve(bent) : '')) : still(p(limb(P, 53, 47), skin) + hand(p, P, skin, k) + (sleeve ? sleeve(P) : ''));
      if (!front || pose.back) return z;
      p.front += z;
      return '';
    })
    .join('');
/** Lo que se mueve con cada pie; drawPerson cambia la marca por el paso. */
const foot = (s: number, z: string) => `<!--pie${s < 0 ? 'L' : 'R'}--><g transform="@${s < 0 ? 'L' : 'R'}">${z}</g><!--/pie-->`;
const legs = (p: Paint, c: string, w = 80, dots?: string) =>
  each((s) => foot(s, p(`M${s * 50 - w / 2},-310H${s * 50 + w / 2}V-14H${s * 50 - w / 2}Z`, c, {dots})));
const feet = (p: Paint, c: string, h = 24) =>
  each((s) => foot(s, p(`M${s * 50 - 46},0V-${h - 8}Q${s * 50 - 46},-${h} ${s * 50 - 36},-${h}H${s * 50 + 36}Q${s * 50 + 50},-${h} ${s * 50 + 50},0Z`, c, {ht: false})));
const neck = (p: Paint, skin: string) => p('M-36,-610H36V-560H-36Z', mix(skin, '#3a1530', 0.18));
/** Desde aquí la cabeza ya se ve girada: la oreja de este lado pasa adelante del cráneo. */
const TURNED = 0.12;
const ear = (p: Paint, skin: string, s: number) => p(`M${s * 116},-742C${s * 152},-752 ${s * 154},-690 ${s * 118},-694Z`, skin, {ht: false});
/** La oreja del lado al que mira se esconde; la otra la pone `face`, encima del cráneo. */
const ears = (p: Paint, skin: string) =>
  still(each((s) => (Math.abs(p.turn) < TURNED ? ear(p, skin, s) : s === Math.sign(p.turn) ? `<g transform="translate(${f1(-p.turn * 24)},0)">${ear(p, skin, s)}</g>` : '')));
const studs = (c: string, r = 11) => each((s) => `<circle data-arete="${s}" cx="${s * 138}" cy="-686" r="${r}" fill="${c}" stroke="${mix(c, NIGHT, 0.5)}" stroke-width="3"/>`);

interface FaceOpt {
  lash?: boolean;
  brow?: string;
  browW?: number;
  /** cejas inclinadas: carácter serio */
  stern?: number;
  /** color del pelo de tres cuartos y de espaldas, si no es el de las cejas */
  hair?: string;
  wrinkles?: boolean;
  nose?: number;
  noMouth?: boolean;
  cheeks?: string;
}
function face(p: Paint, skin: string, pose: Pose, o: FaceOpt = {}) {
  const brow = o.brow ?? '#1b1226';
  const line = mix(skin, NIGHT, 0.45);
  // la quijada baja al abrir la boca y los cachetes se inflan al sonreír
  const jaw = (pose.flex?.face.open ?? 0) * 15;
  const puff = Math.max(0, pose.flex?.face.smile ?? 0) * 5;
  const HEAD_D = `M-128,-722C-128,-815 -72,-868 0,-868C72,-868 128,-815 128,-722C${128 + puff},${f1(-640 + jaw * 0.6)} 74,${f1(-592 + jaw)} 0,${f1(-592 + jaw)}C-74,${f1(-592 + jaw)} ${-128 - puff},${f1(-640 + jaw * 0.6)} -128,-722Z`;
  if (pose.back) return p(HEAD_D, o.hair ?? o.brow ?? '#1d1426', {k: 0.6});
  const skull = p(HEAD_D, skin, {k: 0.95});
  const k = p.turn;
  const look = `<g transform="translate(${f1(pose.look[0] * 4)},${f1(pose.look[1] * (pose.flex ? 13 : 7))})">${(pose.flex ? muscles : features)(p, skin, pose, o, brow, line)}</g>`;
  if (Math.abs(k) < TURNED) return still(skull) + look;
  // al girar se descubre la parte de atrás: nuca con pelo y la oreja, que entra al cuadro de la cara
  const s = -Math.sign(k);
  const a = Math.abs(k);
  const e = (x: number) => f1(s * (128 - x * a));
  const nape = p(`M${s * 131},-772C${s * 137},-700 ${s * 124},-636 ${s * 82},-610C${e(34)},-640 ${e(46)},-676 ${e(50)},-712L${e(46)},-790Z`, o.hair ?? o.brow ?? '#1b1226', {ht: false});
  const near = `<g transform="translate(${f1(-s * 32 * a)},0)">${ear(p, skin, s)}<path d="M${s * 128},-730Q${s * 140},-726 ${s * 134},-706" fill="none" stroke="${line}" stroke-width="4" stroke-linecap="round"/></g>`;
  return still(skull + nape + near) + '<!--arete-->' + look;
}
function features(p: Paint, skin: string, pose: Pose, o: FaceOpt, brow: string, line: string) {
  let z = '';
  // la mejilla lejana se mete para no salirse de la cara
  z += each((s) => `<circle cx="${f1(s * 82 - (s === Math.sign(p.turn) ? 34 * p.turn : 0))}" cy="-672" r="23" fill="${o.cheeks ?? '#ff5a3c'}" opacity="0.3"/>`);
  z += each((s) => {
    const x = s * 52;
    const y = -720;
    const [lx, ly] = pose.look;
    let e = pose.blink
      ? `<circle cx="${x}" cy="${y}" r="35" fill="${mix(skin, NIGHT, 0.12)}"/><path d="M${x - 32},${y + 4}Q${x},${y + 22} ${x + 32},${y + 4}" fill="none" stroke="#1b1226" stroke-width="7" stroke-linecap="round"/>`
      : `<circle cx="${x}" cy="${y}" r="35" fill="#fffaf2" stroke="${line}" stroke-width="3"/>` +
        `<circle cx="${f1(x + lx * 13)}" cy="${f1(y + ly * 13)}" r="21" fill="#3b2a6b"/><circle cx="${f1(x + lx * 14)}" cy="${f1(y + ly * 14)}" r="13" fill="#120a22"/>` +
        `<circle cx="${f1(x + lx * 13 - 7)}" cy="${f1(y + ly * 13 - 8)}" r="6.5" fill="#fff"/>`;
    const st = ((o.stern ?? 0) - (pose.mouth === 'worry' ? 1.7 : 0)) * s * 8;
    e += `<path d="M${x - 26},${f1(y - 52 - st)}Q${x},${y - 70} ${x + 26},${f1(y - 52 + st)}" fill="none" stroke="${brow}" stroke-width="${o.browW ?? (o.lash ? 8 : 11)}" stroke-linecap="round"/>`;
    if (o.lash && !pose.blink)
      e += `<path d="M${x + s * 30},${y - 20}l${s * 17},-13M${x + s * 35},${y - 8}l${s * 18},-6" stroke="#1b1226" stroke-width="6" stroke-linecap="round"/>`;
    return e;
  });
  if (o.wrinkles) {
    z +=
      `<g fill="none" stroke="${line}" stroke-width="4.5" stroke-linecap="round" opacity="0.75"><path d="M-34,-806Q0,-814 34,-806M-26,-790Q0,-797 26,-790"/>` +
      each((s) => `<path d="M${s * 94},-706l${s * 16},-8M${s * 95},-696l${s * 17},2M${s * 24},-668Q${s * 58},-656 ${s * 58},-628"/>`) +
      '</g>';
  }
  const n = o.nose ?? 1;
  z += `<ellipse cx="${f1(p.turn * 13)}" cy="-676" rx="${18 * n}" ry="${13 * n}" fill="${mix(skin, '#5a2418', 0.42)}"/><ellipse cx="${f1(p.turn * 13 - 5)}" cy="-681" rx="6" ry="3.5" fill="#fff" opacity="0.5"/>`;
  if (o.noMouth) return z;
  if (pose.mouth === 'o') return z + '<ellipse cx="0" cy="-632" rx="15" ry="19" fill="#5a1420"/>';
  if (pose.mouth === 'worry') return z + '<path d="M-28,-626Q-16,-642 -4,-630T18,-630T30,-634" fill="none" stroke="#5a1420" stroke-width="7" stroke-linecap="round"/>';
  if (pose.mouth === 'calm') return z + '<path d="M-26,-640Q0,-618 26,-640" fill="none" stroke="#5a1420" stroke-width="7" stroke-linecap="round"/>';
  return z + '<path d="M-44,-652Q0,-642 44,-652Q36,-606 0,-606Q-36,-606 -44,-652Z" fill="#5a1420"/><path d="M-40,-650Q0,-641 40,-650L36,-637Q0,-629 -36,-637Z" fill="#fffaf2"/>';
}

/** Cara con músculos: párpados, cejas que se doblan y boca que se deforma (muñeco flexible). */
function muscles(p: Paint, skin: string, pose: Pose, o: FaceOpt, brow: string, line: string) {
  const f = pose.flex!.face;
  const lidC = mix(skin, NIGHT, 0.13);
  const dark = '#1b1226';
  const smile = Math.max(0, f.smile);
  let z = each((s) => `<ellipse cx="${f1(s * 82 - (s === Math.sign(p.turn) ? 34 * p.turn : 0))}" cy="${f1(-672 - smile * 7)}" rx="${f1(23 + smile * 4)}" ry="${f1(23 - f.low * 4)}" fill="${o.cheeks ?? '#ff5a3c'}" opacity="0.3"/>`);
  z += each((s) => {
    const x = s * 52;
    const y = -720;
    const R = 35 * f.eye;
    const [lx, ly] = [Math.max(-1, Math.min(1, pose.look[0])), Math.max(-1, Math.min(1, pose.look[1]))];
    const id = `${p.uid}-ojo${s < 0 ? 'L' : 'R'}`;
    const lid = Math.min(1, Math.max(0, f.lid + ly * 0.12));
    const shut = smooth((lid - 0.72) / 0.28);
    // orilla de cada párpado: recta a la mitad, curva en los extremos
    const top = y - R + 2 * R * lid * (0.96 - f.arc * 0.42);
    const sag = -30 + lid * 66 - f.arc * shut * 66;
    // triste o preocupado: el párpado cae hacia afuera; enojado, hacia la nariz
    const ang = f.slant * s * 0.85 * (1 - shut);
    const low = y + R - 2 * R * (f.low * 0.42 + f.arc * shut * 0.5);
    const iris = 21 * (1 + (f.eye - 1) * -0.5);
    let e =
      `<clipPath id="${id}"><circle cx="${x}" cy="${y}" r="${f1(R)}"/></clipPath><g clip-path="url(#${id})">` +
      `<circle cx="${x}" cy="${y}" r="${f1(R)}" fill="#fffaf2"/>` +
      `<circle cx="${f1(x + lx * 15)}" cy="${f1(y + ly * 15)}" r="${f1(iris)}" fill="#3b2a6b"/><circle cx="${f1(x + lx * 16)}" cy="${f1(y + ly * 16)}" r="${f1(iris * 0.62)}" fill="#120a22"/>` +
      `<circle cx="${f1(x + lx * 14 - 7)}" cy="${f1(y + ly * 14 - 8)}" r="6.5" fill="#fff"/><circle cx="${f1(x + lx * 14 + 8)}" cy="${f1(y + ly * 14 + 8)}" r="3" fill="#fff" opacity="0.7"/>` +
      `<path d="M${x - 60},${y - 70}H${x + 60}V${f1(top + ang)}Q${x},${f1(top + sag)} ${x - 60},${f1(top - ang)}Z" fill="${lidC}"/>` +
      `<path d="M${x - 60},${y + 70}H${x + 60}V${f1(low + 10)}Q${x},${f1(low - 14)} ${x - 60},${f1(low + 10)}Z" fill="${lidC}"/></g>` +
      `<circle cx="${x}" cy="${y}" r="${f1(R)}" fill="none" stroke="${line}" stroke-width="3" opacity="${f1(1 - shut * 0.7)}"/>`;
    // línea de pestañas sobre la orilla del párpado
    const half = Math.sqrt(Math.max(0, R * R - (top - y) ** 2)) * 0.98;
    const a = top + sag * 0.5 * (1 - (half / 60) ** 2);
    const tl = (ang * half) / 60;
    e += `<path d="M${f1(x - half)},${f1(a - tl)}Q${x},${f1(top + sag * 0.5 + (top + sag * 0.5 - a))} ${f1(x + half)},${f1(a + tl)}" fill="none" stroke="${dark}" stroke-width="${o.lash ? 7 : 5.5}" stroke-linecap="round"/>`;
    if (o.lash) e += `<path d="M${f1(x + s * half)},${f1(a)}l${s * 16},${f1(-11 + shut * 14)}M${f1(x + s * half * 0.82)},${f1(a - 5 + shut * 7)}l${s * 13},${f1(-15 + shut * 24)}" fill="none" stroke="${dark}" stroke-width="5.5" stroke-linecap="round"/>`;
    if (f.low > 0.15) e += `<path d="M${x - 22},${f1(y + R + 5)}Q${x},${f1(y + R + 11)} ${x + 22},${f1(y + R + 4)}" fill="none" stroke="${line}" stroke-width="3.5" stroke-linecap="round" opacity="${f1(Math.min(1, f.low * 2.4))}"/>`;
    // ceja: cada punta por su lado
    const st = (o.stern ?? 0) * 8;
    const up = f.brow + (s > 0 ? f.uneven : -f.uneven * 0.25);
    const inn = y - 52 - up - f.slant * 0.9 + st;
    const out = y - 52 - up * 0.8 + f.slant * 0.7 - st;
    const mid = y - 70 - up * 1.15 + (f.slant < 0 ? 7 : 0);
    e += `<path d="M${x - s * 28},${f1(inn)}Q${x},${f1(mid)} ${x + s * 28},${f1(out)}" fill="none" stroke="${brow}" stroke-width="${o.browW ?? (o.lash ? 8.5 : 11)}" stroke-linecap="round"/>`;
    return e;
  });
  if (o.wrinkles) {
    const u = f.brow * 0.5;
    z +=
      `<g fill="none" stroke="${line}" stroke-width="4.5" stroke-linecap="round" opacity="0.75"><path d="M-34,${f1(-806 - u)}Q0,${f1(-814 - u * 1.4)} 34,${f1(-806 - u)}M-26,${f1(-790 - u)}Q0,${f1(-797 - u * 1.4)} 26,${f1(-790 - u)}"/>` +
      each((s) => `<path d="M${s * 94},-706l${s * 16},${f1(-8 - smile * 4)}M${s * 95},-696l${s * 17},${f1(2 + smile * 4)}M${s * 24},-668Q${f1(s * (58 + smile * 10))},-656 ${f1(s * (58 + smile * 8))},${f1(-628 - smile * 6)}"/>`) +
      '</g>';
  }
  const n = o.nose ?? 1;
  const nx = p.turn * 13 + f.skew * 2;
  z += `<ellipse cx="${f1(nx)}" cy="${f1(-676 - smile * 2)}" rx="${f1(18 * n * (1 + smile * 0.08))}" ry="${13 * n}" fill="${mix(skin, '#5a2418', 0.42)}"/><ellipse cx="${f1(nx - 5)}" cy="${f1(-681 - smile * 2)}" rx="6" ry="3.5" fill="#fff" opacity="0.5"/>`;
  if (o.noMouth) return z;
  // boca: dos curvas que comparten las comisuras
  const w = 43 * f.wide * (1 - 0.42 * f.round);
  const y0 = -637 + (f.round ? 2 : 0);
  const cor = y0 - f.smile * 10;
  const rest = y0 + f.smile * 9;
  const upM = rest - f.open * (8 + 12 * f.round) - smile * f.open * 6;
  const loM = rest + f.open * (40 + smile * 8);
  const cl = f1(cor + f.skew * 6);
  const cr = f1(cor - f.skew * 7);
  const fat = f.open * (6 + 12 * f.round);
  const X = f.skew * 5;
  const q = (m: number) => f1(2 * m - cor);
  const lips = `M${f1(X - w)},${cl}Q${f1(X)},${q(upM)} ${f1(X + w)},${cr}C${f1(X + w + fat * 0.4)},${f1(cor + (loM - cor) * 0.95 + (f.open < 0.03 ? 0 : 6))} ${f1(X + w * 0.45)},${f1(loM + (loM - cor) * 0.12)} ${f1(X)},${f1(loM + (loM - cor) * 0.12)}C${f1(X - w * 0.45)},${f1(loM + (loM - cor) * 0.12)} ${f1(X - w - fat * 0.4)},${f1(cor + (loM - cor) * 0.95 + (f.open < 0.03 ? 0 : 6))} ${f1(X - w)},${cl}Z`;
  const mid = `<path d="M${f1(X - w)},${cl}Q${f1(X)},${q(rest)} ${f1(X + w)},${cr}" fill="none" stroke="#5a1420" stroke-width="7" stroke-linecap="round"/>`;
  if (f.open < 0.07) return z + mid;
  const id = `${p.uid}-boca`;
  const teeth = Math.min(15, f.open * 24) * (1 - f.round * 0.8);
  return (
    z +
    `<clipPath id="${id}"><path d="${lips}"/></clipPath><path d="${lips}" fill="#4a0f1c"/><g clip-path="url(#${id})">` +
    `<ellipse cx="${f1(X)}" cy="${f1(loM + 8)}" rx="${f1(w * 0.62)}" ry="${f1(6 + f.open * 15)}" fill="#e0556a"/>` +
    (teeth > 2 ? `<path d="M${f1(X - w)},${f1(cor - 30)}H${f1(X + w)}V${f1(cor + teeth * 0.4)}Q${f1(X)},${f1(2 * (upM + teeth) - cor - teeth * 0.4)} ${f1(X - w)},${f1(cor + teeth * 0.4)}Z" fill="#fffaf2"/>` : '') +
    `</g><path d="${lips}" fill="none" stroke="#5a1420" stroke-width="5" stroke-linejoin="round"/>`
  );
}

const INK = '#17101f';

/** Tilma: capa anudada sobre el hombro. */
function tilma(p: Paint, c: string, edge: string, side: string) {
  return (
    p('M92,-592C40,-566 -50,-570 -84,-582C-140,-566 -158,-500 -164,-420L-176,-190Q-110,-168 -52,-186C-34,-330 30,-470 112,-548Z', c, {
      dots: mix(c, '#4a2560', 0.42),
      inside: `<path d="M-190,-206Q-110,-184 -40,-204" fill="none" stroke="${edge}" stroke-width="30"/><path d="M-52,-186C-34,-330 30,-470 112,-548" fill="none" stroke="${side}" stroke-width="24"/>`,
    }) +
    p('M84,-600C70,-632 104,-640 110,-614C138,-624 146,-590 120,-582C128,-556 96,-552 94,-574C70,-572 66,-594 84,-600Z', c, {ht: false}) +
    shine(-126, -528)
  );
}
const bowlBack = (p: Paint, c: string) => p('M-134,-740C-150,-660 -146,-610 -132,-580H132C146,-610 150,-660 134,-740Z', c, {ht: false});
const bowlFront = (p: Paint, c: string) => p('M-138,-690C-150,-820 -84,-890 0,-890C84,-890 150,-820 138,-690L112,-700L110,-790Q0,-812 -110,-790L-112,-700Z', c, {ht: false}) + shine(-70, -846);
const maxtlatl = (p: Paint, c: string, edge: string) =>
  p('M-112,-330H112V-268Q0,-250 -112,-268Z', c, {dots: CREAM_DOTS}) + p('M-34,-300H34L38,-150H-38Z', c, {dots: CREAM_DOTS, inside: band(-182, 34, edge)});
const braid = (p: Paint, x: number, ribbon: string) => {
  let z = '';
  for (let i = 0; i < 6; i++) z += p(`M${x - 22 - i * Math.sign(x) * 2},${-640 + i * 38}a22,24 0 1 0 44,0a22,24 0 1 0 -44,0Z`, '#1d1220', {ht: false});
  return `<!--cuelga-->${z}<path d="M${x - 10 * Math.sign(x) - 20},-424h40" stroke="${ribbon}" stroke-width="12" stroke-linecap="round"/><!--/cuelga-->`;
};
const partedHair = (p: Paint, c: string) =>
  p('M-134,-700C-146,-820 -84,-890 0,-890C84,-890 146,-820 134,-700C126,-770 70,-800 0,-846C-70,-800 -126,-770 -134,-700Z', c, {ht: false}) + shine(-80, -834);
/** Rebozo cruzado con hilera de puntadas. */
const rebozo = (p: Paint, c: string, thread: string) =>
  p('M-128,-572C-170,-520 -160,-440 -150,-380L-120,-250L-78,-262L-92,-400C-30,-430 60,-450 128,-500C156,-520 146,-566 118,-576C60,-520 -40,-490 -84,-486Z', c, {
    inside: Array.from({length: 10}, (_, i) => -560 + i * 30)
      .map((y) => `<path d="M-190,${y + 30}L190,${y - 40}" stroke="${thread}" stroke-width="4" stroke-dasharray="9 9"/>`)
      .join(''),
  }) + [-118, -104, -90].map((x) => `<path d="M${x},-256l-3,34" stroke="${thread}" stroke-width="5" stroke-linecap="round"/>`).join('');

const REPARTO: Record<Who, (p: Paint, q: Pose, tone?: string) => Parts> = {
  /** Cazador-recolector: ropa de piel cosida a la medida (no el taparrabos de caricatura) y dardo con punta acanalada. */
  prehistoria: (p, q) => {
    const k = '#9c5c36';
    const hide = '#a8764a';
    const d = '#6b4227';
    const [hx] = q.armR[2];
    const fur = (y: number, x: number, n: number, sag: number, c: string) => {
      const pts = Array.from({length: n * 2 + 1}, (_, i) => {
        const u = -1 + i / n;
        return `${f1(u * x)},${f1(y + sag * (1 - u * u) + (i % 2 ? 24 : 6))}`;
      });
      return p(`M${f1(-x)},${y - 20}Q0,${y - 20 + sag * 2} ${f1(x)},${y - 20}L${pts.reverse().join('L')}Z`, c, {ht: false});
    };
    const dart =
      `<g transform="rotate(4 ${f1(hx)} -440)">` +
      p(`M${f1(hx - 5)},-10V-900H${f1(hx + 5)}V-10Z`, '#8a5a34', {ht: false}) +
      p(`M${f1(hx)},-972C${f1(hx + 20)},-936 ${f1(hx + 18)},-912 ${f1(hx + 11)},-888L${f1(hx)},-896L${f1(hx - 11)},-888C${f1(hx - 18)},-912 ${f1(hx - 20)},-936 ${f1(hx)},-972Z`, '#c3cbe0', {step: 8}) +
      `<path d="M${f1(hx)},-946V-902" stroke="#7d88a8" stroke-width="4" stroke-linecap="round"/><path d="M${f1(hx - 9)},-884h18M${f1(hx - 9)},-872h18" stroke="#e8c88e" stroke-width="6"/></g>`;
    return {
      back: p('M-46,-880C-66,-944 -30,-976 4,-972C44,-974 70,-934 46,-880Z', '#1d1220', {ht: false}) + `<path d="M-44,-892Q0,-878 44,-892" stroke="#c9763e" stroke-width="11" fill="none"/>`,
      body:
        legs(p, '#8a5a38', 88) + feet(p, d, 54) + each((s) => foot(s, `<path d="M${s * 50 - 42},-40h84" stroke="#d9b07a" stroke-width="5"/>`)) +
        neck(p, k) + (q.busy ? '' : still(dart)) +
        arms(p, q, k, (P) => p(limb(cut(P, 0.86), 66, 60), hide)) +
        p(TORSO.replace('112,-292Q0,-276 -112,-292', '122,-250Q0,-234 -122,-250'), hide, {
          inside: `<path d="M0,-570V-240" stroke="${d}" stroke-width="5" stroke-dasharray="12 10"/>` + band(-404, 14, d),
        }) + fur(-262, 126, 11, 8, '#e0c9a4') + fur(-566, 98, 9, 26, '#e0c9a4'),
      head:
        ears(p, k) + face(p, k, q, {brow: '#1d1220', nose: 1.15, stern: 0.35}) +
        p('M-136,-690C-148,-820 -84,-892 0,-892C84,-892 148,-820 136,-690L116,-742C96,-800 40,-822 0,-822C-40,-822 -96,-800 -116,-742Z', '#1d1220', {ht: false}) +
        shine(-62, -858),
    };
  },
  /** Mujer casada: huipil, cueitl y el peinado de dos puntas. Descalza. */
  'mexica-ella': (p, q) => {
    const k = '#a8683e';
    const w = '#f1e6d2';
    return {
      back: p('M-122,-740C-136,-680 -124,-630 -96,-604H96C124,-630 136,-680 122,-740Z', INK, {ht: false}),
      body:
        legs(p, k) + feet(p, k) +
        p('M-116,-340H116L134,-74Q0,-56 -134,-74Z', '#1f8f8a', {
          inside: band(-122, 34, '#e0355f') + zig(-105, '#ffc04d', 6, 10, 9, 140) + [-210, -170].map((y) => `<path d="M-140,${y}H140" stroke="#8fe3d6" stroke-width="5" stroke-dasharray="14 12"/>`).join(''),
        }) + neck(p, k) + arms(p, q, k) +
        p('M-74,-584Q0,-548 74,-584Q134,-574 160,-500L150,-424L120,-430L126,-226Q0,-208 -126,-226L-120,-430L-150,-424L-160,-500Q-134,-574 -74,-584Z', w, {
          dots: CREAM_DOTS,
          inside: band(-262, 40, '#e0355f') + zig(-243, '#ffc04d'),
        }) +
        '<path d="M-40,-560H40V-478H-40Z" fill="#e0355f" stroke="#8f1f45" stroke-width="3"/><path d="M0,-548L26,-519L0,-490L-26,-519Z" fill="#ffc04d"/><path d="M0,-534L12,-519L0,-504L-12,-519Z" fill="#1f8f8a"/>' +
        shine(-112, -538) + shine(112, -538, 35),
      head:
        ears(p, k) + studs('#2fd6c3', 13) + face(p, k, q, {lash: true}) +
        // casada: trenzas enrolladas a la cabeza que rematan en dos puntas sobre la frente
        p('M-134,-700C-146,-820 -84,-884 0,-884C84,-884 146,-820 134,-700C124,-764 84,-792 0,-796C-84,-792 -124,-764 -134,-700Z', INK, {ht: false}) +
        each((s) => p(limb([[s * 12, -850], [s * 48, -872], [s * 86, -862]], 42, 30), INK, {ht: false})) +
        [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5]
          .map((i) => {
            const a = i * 0.29;
            const [x, y] = [Math.sin(a) * 128, -724 - Math.cos(a) * 118];
            return p(`M${f1(x - 23)},${f1(y)}a23,19 ${f1((a * 180) / Math.PI + 24)} 1 0 46,0a23,19 ${f1((a * 180) / Math.PI + 24)} 1 0 -46,0Z`, i % 2 ? '#2a1a33' : INK, {ht: false});
          })
          .join('') +
        shine(-78, -838),
    };
  },
  /** Hombre común: maxtlatl y tilma. Descalzo (las sandalias eran sobre todo de nobles). */
  'mexica-el': (p, q, tone) => {
    const k = '#9c5c36';
    const c = tone ?? '#f1e6d2';
    return {
      back: bowlBack(p, INK),
      body: legs(p, k) + feet(p, k) + neck(p, k) + p(TORSO, k) + maxtlatl(p, c, '#e0355f') + arms(p, q, k) + tilma(p, c, '#e0355f', '#1f8f8a'),
      head: ears(p, k) + face(p, k, q) + bowlFront(p, INK),
    };
  },
  /** El abuelo que cuenta: canas, arrugas, tilma larga y bastón. */
  'mexica-mayor': (p, q) => {
    const k = '#8f5533';
    const g = '#cfc6d6';
    const [hx, hy] = q.armL[2];
    return {
      back: bowlBack(p, g),
      body:
        legs(p, k, 72) + feet(p, k) + neck(p, k) + p(TORSO, k) + maxtlatl(p, '#f1e6d2', '#c9763e') +
        (q.busy ? '' : q.flex ? still(p(limb([[-150, 0], [(hx - 152) / 2, (hy - 70) / 2], [hx - 2, hy - 78]], 15, 21), '#7a4a28', {ht: false})) : p(`M${f1(hx - 8)},0V${f1(hy - 90)}Q${f1(hx)},${f1(hy - 112)} ${f1(hx + 8)},${f1(hy - 90)}V0Z`, '#7a4a28', {ht: false})) +
        p('M-164,-420L-172,-120Q0,-88 150,-120L128,-520Z', '#9a6a3c', {inside: band(-150, 26, '#f1e6d2')}) +
        arms(p, q, k) + tilma(p, '#b98548', '#f1e6d2', '#7a3a2a') +
        `<path d="M-60,-556Q0,-506 60,-556" fill="none" stroke="#2fd6c3" stroke-width="13" stroke-linecap="round" stroke-dasharray="1 17"/>`,
      head: ears(p, k) + face(p, k, q, {brow: '#e6dfea', hair: g, browW: 14, wrinkles: true, nose: 1.25}) + bowlFront(p, g),
    };
  },
  /** Franciscano del siglo XVI: sayal pardo, capilla, cordón con nudos y tonsura. */
  fraile: (p, q) => {
    const k = '#d3966c';
    const h = '#7d6a5e';
    const g = '#b9b0ba';
    return {
      body:
        feet(p, k) +
        p('M-84,-584Q0,-548 84,-584Q126,-560 124,-500L156,-44Q0,-14 -156,-44L-124,-500Q-126,-560 -84,-584Z', h, {inside: [-70, 0, 70].map((x) => `<path d="M${x},-300Q${x * 1.3},-160 ${x * 1.5},-30" stroke="${mix(h, NIGHT, 0.4)}" stroke-width="6" fill="none"/>`).join('')}) +
        arms(p, q, k, (P) => p(limb(cut(P, 0.74), 74, 88), h)) +
        '<path d="M-128,-326Q0,-300 128,-326" stroke="#f3e6cc" stroke-width="15" fill="none"/><path d="M46,-312C52,-250 40,-200 50,-120" stroke="#f3e6cc" stroke-width="11" fill="none" stroke-linecap="round"/>' +
        // pluma de escribir en la mano
        still(q.busy ? '' : `<g transform="translate(${f1(q.armR[2][0])},${f1(q.armR[2][1])}) rotate(${f1(24 + q.tilt * 7)})">` + p('M-4,44L4,44L7,-60C34,-110 34,-170 8,-222C-20,-170 -22,-110 -5,-60Z', '#f3e6cc', {dots: CREAM_DOTS}) + '<path d="M1,40L6,-200" stroke="#a08d78" stroke-width="4"/></g>') +
        [-250, -200, -150].map((y) => `<ellipse cx="47" cy="${y}" rx="12" ry="9" fill="#f3e6cc" stroke="#a08d78" stroke-width="3"/>`).join('') +
        p('M-104,-600Q0,-540 104,-600Q136,-548 74,-508Q0,-470 -74,-508Q-136,-548 -104,-600Z', mix(h, NIGHT, 0.18), {ht: false}) + shine(-96, -540),
      head:
        ears(p, k) + face(p, k, q, {brow: '#a79daa', hair: g, browW: 12, wrinkles: true, nose: 1.2}) +
        each((s) => p(`M${s * 136},-684C${s * 150},-770 ${s * 128},-834 ${s * 92},-850C${s * 70},-836 ${s * 78},-812 ${s * 98},-800C${s * 112},-776 ${s * 116},-730 ${s * 114},-694Z`, g, {ht: false})) +
        // cerquillo de mechones cortos: arriba queda la tonsura
        [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5].map((i) => p(limb([[i * 19, -826 + i * i * 0.9], [i * 20 + 3, -812 + i * i], [i * 21 + (i % 2 ? 5 : -4), -800 + i * i * 1.1]], 19, 9), i % 2 ? g : mix(g, '#ffffff', 0.25), {ht: false})).join('') + shine(-40, -850),
    };
  },
  'virreinato-ella': (p, q) => {
    const k = '#b87a4e';
    return {
      body:
        feet(p, '#3a1f2a') +
        p('M-104,-350H104Q170,-190 178,-34Q0,-10 -178,-34Q-170,-190 -104,-350Z', '#a8322e', {
          inside: band(-96, 18, '#ffc04d') + band(-66, 9, '#ffc04d') + [-90, -30, 30, 90].map((x) => `<path d="M${x * 0.7},-350Q${x * 1.05},-200 ${x * 1.35},-20" fill="none" stroke="#7a1f28" stroke-width="5"/>`).join(''),
        }) + neck(p, k) + arms(p, q, k, (P) => p(limb(cut(P, 0.5), 70, 74), '#f5ecdc', {dots: CREAM_DOTS})) +
        p(TORSO_LOW, '#f5ecdc', {dots: CREAM_DOTS}) + rebozo(p, '#2c5aa8', '#a9c8f5'),
      head: braid(p, 112, '#e0355f') + ears(p, k) + studs('#ffc04d', 9) + face(p, k, q, {lash: true, nose: 0.9}) + partedHair(p, '#1d1220'),
    };
  },
  /** Soldadera: falda larga, rebozo y una sola canana. */
  'revolucion-ella': (p, q) => {
    const k = '#9c5c36';
    const belt = Array.from({length: 8}, (_, i) => `<path d="M${96 - i * 26},${-556 + i * 33}l12,14" stroke="#ffc04d" stroke-width="8" stroke-linecap="round"/>`).join('');
    return {
      body:
        feet(p, '#5a3320') +
        p('M-104,-350H104Q160,-190 166,-40Q0,-16 -166,-40Q-160,-190 -104,-350Z', '#2f6f5e', {
          inside: Array.from({length: 40}, (_, i) => `<circle cx="${-150 + (i % 8) * 42 + (Math.floor(i / 8) % 2) * 20}" cy="${-310 + Math.floor(i / 8) * 58}" r="6" fill="#f3c9a0"/>`).join('') + band(-78, 14, '#f3c9a0'),
        }) + neck(p, k) + arms(p, q, k, (P) => p(limb(cut(P, 0.8), 66, 62), '#f3dcc8', {dots: CREAM_DOTS})) +
        p(TORSO, '#f3dcc8', {dots: CREAM_DOTS}) + `<path d="M108,-566L-104,-300" stroke="#6b3d22" stroke-width="32"/>${belt}` + rebozo(p, '#6a3d78', '#e0b8e8'),
      head: braid(p, -112, '#ffc04d') + braid(p, 112, '#ffc04d') + ears(p, k) + face(p, k, q, {lash: true, stern: 0.4}) + partedHair(p, INK),
    };
  },
  'revolucion-el': (p, q) => {
    const k = '#a5663c';
    const w = '#efe4d0';
    const cross = [1, -1]
      .map((s) => `<path d="M${s * -92},-572L${s * 108},-306" stroke="#6b3d22" stroke-width="34"/>` + Array.from({length: 9}, (_, i) => {
        const t = 0.06 + i * 0.108;
        const x = s * (-92 + 200 * t);
        const y = -572 + 266 * t;
        return `<path d="M${f1(x - s * 9)},${f1(y + 8)}L${f1(x + s * 9)},${f1(y - 8)}" stroke="#ffc04d" stroke-width="8" stroke-linecap="round"/>`;
      }).join(''))
      .join('');
    return {
      body:
        legs(p, w, 92, CREAM_DOTS) + feet(p, k) + each((s) => foot(s, `<path d="M${s * 50 - 42},-22L${s * 50 + 30},-6M${s * 50 + 42},-22L${s * 50 - 30},-6" stroke="#6b3d22" stroke-width="9"/>`)) +
        neck(p, k) + arms(p, q, k, (P) => p(limb(cut(P, 0.82), 64, 62), w, {dots: CREAM_DOTS})) + p(TORSO, w, {dots: CREAM_DOTS}) +
        p('M-114,-318H114V-286Q0,-270 -114,-286Z', '#c8323c', {ht: false}) + cross +
        p('M-72,-590Q0,-548 72,-590L58,-556L16,-540L26,-486L0,-504L-26,-486L-16,-540L-58,-556Z', '#c8323c', {ht: false}),
      head:
        ears(p, k) + face(p, k, q, {stern: 0.6, nose: 1.1, noMouth: true}) + (q.back ? '' : `<g transform="translate(${f1(q.look[0] * 4)},${f1(q.look[1] * 7)})">` + (q.flex ? `<ellipse cx="0" cy="-622" rx="${f1(24 * q.flex.face.wide)}" ry="${f1(4 + q.flex.face.open * 24)}" fill="#5a1420"/>` : q.mouth === 'calm' ? '' : '<ellipse cx="0" cy="-622" rx="17" ry="11" fill="#5a1420"/>') +
        `<path d="M0,-660C-18,-672 -46,-664 -62,-634C-76,-626 -86,-632 -90,-642C-88,-612 -58,-604 -34,-618C-18,-626 -8,-636 0,-640C8,-636 18,-626 34,-618C58,-604 88,-612 90,-642C86,-632 76,-626 62,-634C46,-664 18,-672 0,-660Z" fill="${INK}"/></g>`) +
        p('M-130,-740C-136,-800 -110,-830 -100,-836H100C110,-830 136,-800 130,-740L112,-790H-112Z', INK, {ht: false}) +
        p('M-250,-838C-262,-800 -150,-776 0,-776C150,-776 262,-800 250,-838C262,-872 200,-858 110,-852C100,-950 60,-1000 0,-1000C-60,-1000 -100,-950 -110,-852C-200,-858 -262,-872 -250,-838Z', '#d9a94e', {
          inside: '<path d="M-112,-852Q0,-826 112,-852" fill="none" stroke="#8a4a1e" stroke-width="20"/><path d="M-244,-822C-160,-790 160,-790 244,-822" fill="none" stroke="#a8742c" stroke-width="6"/>',
        }) + shine(-52, -944),
    };
  },
  'hoy-ella': (p, q, tone) => {
    const k = '#a8683e';
    const j = tone ?? '#e0a030';
    return {
      back: each((s) => p(`M${s * 112},-800C${s * 190},-850 ${s * 232},-770 ${s * 200},-690C${s * 188},-650 ${s * 150},-640 ${s * 140},-690C${s * 136},-730 ${s * 120},-760 ${s * 112},-800Z`, INK, {ht: false})),
      body:
        legs(p, '#7a3f8f', 88) + feet(p, '#f1e6d2', 28) + neck(p, k) +
        arms(p, q, k, (P) => p(limb(cut(P, 0.9), 62, 58), j)) + p(TORSO, j, {inside: band(-450, 22, '#f3e6cc') + band(-410, 10, '#f3e6cc')}) +
        p('M-62,-590Q0,-552 62,-590L66,-566Q0,-532 -66,-566Z', mix(j, NIGHT, 0.3), {ht: false}) + shine(-100, -546),
      head:
        ears(p, k) + studs('#ffc04d', 8) + face(p, k, q, {lash: true, nose: 0.9}) +
        p('M-134,-716C-148,-830 -84,-896 0,-896C84,-896 148,-830 134,-716C128,-752 118,-772 104,-784Q0,-806 -104,-784C-118,-772 -128,-752 -134,-716Z', INK, {ht: false}) +
        each((s) => `<circle cx="${s * 126}" cy="-800" r="15" fill="#e0355f" stroke="#7a1f38" stroke-width="3"/>`) + shine(-74, -858),
    };
  },
  hoy: (p, q, tone) => {
    const k = '#b87a4e';
    const j = tone ?? '#2f8f84';
    return {
      body:
        legs(p, '#3b3f8f', 88) + feet(p, '#f1e6d2', 28) + foot(-1, shine(-66, -270)) + foot(1, shine(34, -270)) + neck(p, k) +
        arms(p, q, k, (P) => p(limb(cut(P, 0.9), 62, 58), j)) + p(TORSO, j, {inside: zig(-430, mix(j, '#ffffff', 0.62), 10, 5, 15, 125)}) +
        p('M-62,-590Q0,-552 62,-590L66,-566Q0,-532 -66,-566Z', mix(j, NIGHT, 0.3), {ht: false}) + shine(-100, -546) + shine(98, -546, 35),
      head:
        ears(p, k) + face(p, k, q) +
        p('M-134,-730C-160,-850 -90,-914 -10,-906C70,-930 156,-850 134,-730C126,-770 118,-790 100,-806C60,-780 -20,-790 -60,-822C-96,-806 -124,-776 -134,-730Z', '#1d1426', {ht: false}) + shine(-74, -862),
    };
  },
};

/** Proporción de la cara de cada personaje, para que no parezcan la misma persona con otra ropa. */
const HEAD: Record<Who, [number, number]> = {
  prehistoria: [0.97, 1.0],
  'mexica-ella': [0.88, 0.92],
  'mexica-el': [1.04, 0.96],
  'mexica-mayor': [0.93, 1.02],
  fraile: [0.94, 1.03],
  'virreinato-ella': [0.95, 1.0],
  'revolucion-ella': [1.02, 0.96],
  'revolucion-el': [0.98, 1.03],
  hoy: [1, 1],
  'hoy-ella': [0.93, 0.96],
};

/** SVG del personaje. `kid` acorta el cuerpo y conserva el tamaño de la cabeza. */
export function drawPerson(who: Who, uid: string, pose: Pose, o: {kid?: boolean; tone?: string; breathe?: number; light?: Light; glow?: string} = {}) {
  const paint = painter(uid, o.light, o.glow);
  // aun de frente, la cabeza (con todo y pelo) gira un poco hacia donde mira
  const k = pose.back ? 0 : Math.max(-1, Math.min(1, (pose.turn ?? 0) + pose.look[0] * 0.26 * (1 - Math.abs(pose.turn ?? 0))));
  const kb = pose.back ? 0 : (pose.turnBody ?? 0);
  paint.turn = k;
  const {back = '', body: raw, head: face} = REPARTO[who](paint, pose, o.tone);
  // de espaldas: contorno por fuera y, encima, el pelo sin líneas adentro (los ids se repiten a propósito: son la misma pieza)
  const head = pose.back ? face + face.replace(/stroke="#[0-9a-f]+" stroke-width="3\.5"/g, 'stroke="none"') : face;
  // el arete de la oreja escondida desaparece; el otro va con su oreja
  const far = Math.sign(k);
  const studOf = head.match(new RegExp(`<circle data-arete="${-far}"[^>]*>`))?.[0] ?? '';
  const turned = Math.abs(k) < TURNED ? head : head.replace(/<circle data-arete="-?1"[^>]*>/g, '').replace('<!--arete-->', still(`<g transform="translate(${f1(k * 34)},0)">${studOf}</g>`));
  if (pose.flex) return drawFlex(who, pose.flex, back, raw, turned, k, kb, paint.front);
  const step = pose.step ?? 0;
  // al caminar de lado, las piernas se juntan un poco y se abren desde la cadera
  const a = Math.abs(kb);
  const leg = (n: number) => `translate(${f1(step * n * 20 * (1 - a) - n * 9 * a)},${f1(-Math.max(0, step * n) * (34 - 16 * a))}) rotate(${f1(-step * n * 17 * kb)} ${n * 50} -310)`;
  const body = raw.replace(/@L/g, leg(-1)).replace(/@R/g, leg(1));
  const dy = o.kid ? 222 : 0;
  const br = o.breathe ?? 0;
  const [sx, sy] = HEAD[who];
  const h = `translate(${f1(kb * 9)},${f1(dy + br * -5)}) rotate(${f1(pose.tilt)} 0 -600) translate(0,-600) scale(${sx},${sy}) translate(0,600)`;
  const b = o.kid ? `scale(0.8,${(0.63 * (1 + br * 0.008)).toFixed(4)})` : `scale(1,${(1 + br * 0.008).toFixed(4)})`;
  return (
    '<ellipse cx="4" cy="2" rx="150" ry="17" fill="#000" opacity="0.4"/>' +
    `<g transform="${h}"><g transform="translate(${f1(-k * 12)},0)">${back}</g></g><g transform="${b}">${turnMarkup(body, kb, NOCHE_BODY)}</g><g transform="${h}">${turnMarkup(turned, k, NOCHE_HEAD)}</g>` +
    (paint.front ? `<g transform="${b}">${paint.front}</g>` : '')
  );
}

/** Arma al muñeco flexible: cada pieza pasa por el esqueleto; los brazos ya vienen en su lugar. */
function drawFlex(who: Who, f: Flex, back: string, body: string, head: string, k: number, kb: number, front: string) {
  const arm = (z: string) => (f.ks === 1 ? z : `<g transform="scale(${f.ks})">${z}</g>`);
  const legL = f.leg(-1);
  const legR = f.leg(1);
  const flexed = body
    .split(/(<!--fijo-->[\s\S]*?<!--\/fijo-->|<!--pie[LR]-->[\s\S]*?<!--\/pie-->)/)
    .map((z) => {
      if (z.startsWith('<!--fijo-->')) return arm(z);
      if (z.startsWith('<!--pie')) return warpMarkup(z.replace(/ transform="@[LR]"/, ''), z.startsWith('<!--pieL') ? legL : legR);
      return warpMarkup(turnMarkup(z, kb, NOCHE_BODY), f.body);
    })
    .join('');
  // el pelo suelto, las trenzas y los aretes se quedan atrás de la cabeza
  const swing = (gain: number) => (x: number, y: number): Pt => {
    const w = Math.max(0, (y + 728) / 150) * gain;
    return [x - f.lag * w * 2.1, y - Math.abs(f.lag) * w * 0.25];
  };
  const hair = head
    .split(/(<!--fijo-->[\s\S]*?<!--\/fijo-->)/)
    .map((z) => (z.startsWith('<!--fijo-->') || Math.abs(f.lag) < 0.3 ? z : z.replace(/<circle data-arete[^>]*>|<!--cuelga-->[\s\S]*?<!--\/cuelga-->/g, (c) => warpMarkup(c, swing(1.2)))))
    .join('');
  const [sx, sy] = HEAD[who];
  const h = `translate(${f1(f.head.x)},${f1(f.head.y)}) rotate(${f1(f.head.ang)}) scale(${(sx * f.head.sx).toFixed(4)},${(sy * f.head.sy).toFixed(4)}) translate(0,600)`;
  const sh = Math.max(0.55, 1 - f.hop / 260);
  return (
    `<ellipse cx="${f1(f.px * 0.5 + 4)}" cy="${f1(2 + f.hop)}" rx="${f1(150 * sh * (f.ks < 1 ? 0.82 : 1))}" ry="${f1(17 * sh)}" fill="#000" opacity="${(0.4 * sh).toFixed(2)}"/>` +
    `<g transform="${h}"><g transform="translate(${f1(-k * 12)},0)">${back ? warpMarkup(back, swing(0.62)) : ''}</g></g>${flexed}<g transform="${h}">${turnMarkup(hair, k, NOCHE_HEAD)}</g>` +
    (front ? arm(front) : '')
  );
}
