/**
 * Personaje de caricatura articulado, para que viva dentro de una escena con profundidad.
 * Cabeza (5 vistas) y manos = recortes de sus láminas (scripts/piezas-lamina.py); ropa, brazos, piernas, tenis y cola se dibujan aquí con el mismo trazo.
 * El esqueleto es 3D: la misma caminata, agarre o empujón se ve bien de frente, de lado o de espaldas. Unidad = px de la hoja A; el tlacuache mide 1290.
 * Mundo: x a la derecha, y hacia arriba, z hacia el fondo. Rumbo: 0 = mira a la cámara, 90 = a la derecha, 180 = de espaldas, 270 = a la izquierda.
 */
import T from './tlacuachePiezas.json';
import {TINTA, cl, g, mezcla, n, ojos, pol, suave, type Dato, type Src} from './caricatura';

type Pieza = Dato & {nuca?: number[]; cx?: number; p?: number[]; a?: number};
const Q = T as unknown as Record<string, Pieza>;
export type P3 = [number, number, number];
const RAD = Math.PI / 180;

/* ------------------------------------------------ cámara */
/** x, y, z del ojo; hor = altura del horizonte en pantalla; f = lente */
export interface Cam {x: number; y: number; z: number; hor: number; f: number}
export const FOCO = 1700;
export const proy = (c: Cam, p: P3): [number, number, number] => { const s = c.f / Math.max(60, p[2] - c.z); return [540 + (p[0] - c.x) * s, c.hor + (c.y - p[1]) * s, s]; };

/* ------------------------------------------------ postura */
export type Mano = 'cuelga' | 'palma' | 'senala' | 'puno';
export interface Brazo {
  /** muñeca respecto al cuerpo: [a su derecha, al frente, altura] */
  l?: P3;
  /** o un punto del mundo (una mesa, una caja, una lata) */
  m?: P3;
  mano?: Mano;
  /** ángulo de la mano en pantalla, si no sigue al antebrazo */
  giro?: number;
}
export interface Postura {
  x: number; y: number; z: number;
  rumbo: number;
  /** rumbo de la cabeza; sin valor = el del cuerpo */
  cara?: number;
  /** inclinación de la cabeza en grados (+ = hacia donde mira) */
  cabeza?: number;
  /** distancia recorrida y fuerza de la caminata (0 parado, 1 completa) */
  dist: number; anda: number;
  /** inclinación del cuerpo: al frente y a su derecha, en grados */
  frente: number; lado: number;
  /** cuánto baja la cadera */
  baja: number;
  der: Brazo; izq: Brazo;
  /** pies en puntos fijos del mundo (escaleras): [x, y, z, puntas arriba en grados] */
  pies?: [number, number, number, number][];
  mira?: [number, number]; cierra?: number;
  /** elástico: zancada, sube y baja y rodillas redondas medidas en los 8 dibujos de la hoja D; las piernas se estiran un poco */
  elastico?: boolean;
  /** vaivén de la cola −1…1 */
  cola?: number;
  /** cosa en la mano, centrada en el puño; `giro` = ángulo en pantalla (0 = derecha), no sigue al brazo */
  trae?: {en: 'der' | 'izq'; svg: string; giro?: number};
}

/* ------------------------------------------------ medidas y color del tlacuache */
const LN = 9;
const COL = {ropa: '#326f6e', piel: '#b6b3b4', cara: '#ece2dc', pantalon: '#825331', cola: '#e6a0a8', tenis: '#fbfafc', suela: '#d8d4e2'};
const CADERA = 420;
/** lo que avanza mientras un pie está apoyado, y la vuelta completa */
const APOYO = 0.56;
const TRANCO = 320;
export const VUELTA_A = TRANCO / APOYO;
const TRANCO_E = 490;
/** altura de la cabeza en los dibujos de la hoja D: contacto, baja, paso, sube */
const SUBE_E = [-20, -72, -13, 10];
const alturaE = (f: number) => { const u = ((f * 8) % 4 + 4) % 4; const i = Math.floor(u); return mezcla(SUBE_E[i], SUBE_E[(i + 1) % 4], suave(u - i)); };
export const VUELTA_E = TRANCO_E / APOYO;
const [MUSLO, PIERNA] = [180, 180];
const [BRAZO, ANTEBRAZO] = [150, 165];
type Vista = 'frente' | 'tres-cuartos' | 'lado' | 'tres-cuartos-atras' | 'espalda';
const cual = (r: number): [Vista, 1 | -1] => {
  const a = ((r % 360) + 360) % 360;
  const b = a > 180 ? 360 - a : a;
  return [b < 22 ? 'frente' : b < 68 ? 'tres-cuartos' : b < 112 ? 'lado' : b < 158 ? 'tres-cuartos-atras' : 'espalda', a > 180 ? -1 : 1];
};
/** hombros [izquierda, derecha de la pantalla] respecto al centro de la cadera, y altura sobre ella */
const HOMBRO: Record<Vista, [number, number, number]> = {frente: [-100, 100, 298], 'tres-cuartos': [-108, 78, 298], lado: [-26, 8, 296], 'tres-cuartos-atras': [-86, 100, 298], espalda: [-100, 100, 298]};

/* ------------------------------------------------ ropa: calcada de la hoja A */
const p = (d: string, c: string, w = LN) => `<path d="${d}" fill="${c}"${w ? ` stroke="${TINTA}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"` : ''}/>`;
const r = (d: string, w = LN) => p(d, 'none', w);
const boton = (x: number, y: number, a = 13) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="14" fill="#fff" stroke="${TINTA}" stroke-width="7"/>`;
const pelos = (x: number) => r(`M${x - 24} 545l7 14M${x + 12} 545l-6 14M${x - 8} 568l5 12M${x + 14} 572l-4 12M${x - 4} 592l3 11`, 5);
const TORSO: Record<Vista, string> = {
  espalda: p('M402 440L402 500H506L506 440Z', COL.piel, 0) + p('M400 490Q455 480 506 490Q525 500 531 522C572 534 598 566 600 625L605 858Q455 948 303 858L310 625C312 566 338 534 377 522Q385 500 400 490Z', COL.ropa) + r('M377 522H531'),
  'tres-cuartos-atras': p('M400 440L400 500H508L512 440Z', COL.piel, 0) + p('M398 490Q452 478 506 492Q524 505 530 526C562 540 582 572 582 640L566 850Q430 948 292 858L306 640C310 570 335 535 375 522Q384 500 398 490Z', COL.ropa) + r('M375 522Q455 510 530 526'),
  lado: p('M365 440L352 520L440 560L456 525Q455 505 478 488L470 440Z', COL.cara) + p('M372 440L366 500L420 520L452 500L468 482L462 440Z', COL.cara, 0) + p('M348 512L370 478L458 530C486 575 505 640 516 700L528 780L538 850L502 922L410 858L345 858L286 888Q266 885 270 850L286 710C296 630 318 555 348 512Z', COL.ropa) + r('M348 512L418 572L446 546L437 580Q480 610 506 652') + boton(503, 700, 11) + boton(519, 786, 11),
  'tres-cuartos': p('M392 440L390 480L482 658L498 492L490 440Z', COL.cara, 0) + pelos(470) + p('M390 478L482 658L497 490L522 540C548 565 556 610 562 660L582 850L537 908L498 838L447 916L337 852L352 700L346 640C330 590 334 545 357 516Z', COL.ropa) + r('M357 516L372 575L410 553L394 591L482 658L526 583L512 555L530 564L508 520') + boton(482, 698) + boton(489, 782),
  frente: p('M452 440L450 490L503 662L557 490L555 440Z', COL.cara, 0) + pelos(505) + p('M443 488L503 662L563 488L598 520C620 545 634 590 636 640L648 850L553 918L503 840L450 918L356 850L370 640C372 590 386 545 408 520Z', COL.ropa) + r('M408 520L404 570L445 553L420 590L503 662L586 590L561 553L602 570L598 520') + boton(503, 705) + boton(503, 790),
};

/* ------------------------------------------------ huesos */
const mas = (a: P3, b: P3, k = 1): P3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const pun = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const largo = (a: P3) => Math.hypot(a[0], a[1], a[2]) || 1e-6;
/** codo o rodilla: se dobla hacia `polo`; si no alcanza, estira hasta donde da */
const dobla = (a: P3, b: P3, l1: number, l2: number, polo: P3): [P3, P3] => {
  let d = mas(b, a, -1);
  let q = largo(d);
  const max = (l1 + l2) * 0.995;
  if (q > max) { d = [d[0] * max / q, d[1] * max / q, d[2] * max / q]; q = max; }
  const u: P3 = [d[0] / q, d[1] / q, d[2] / q];
  const k = cl((l1 * l1 - l2 * l2 + q * q) / (2 * q * l1), -1, 1);
  const w = mas(polo, u, -pun(polo, u));
  const m = largo(w);
  const alto = l1 * Math.sqrt(1 - k * k);
  return [mas(mas(a, u, l1 * k), [w[0] / m, w[1] / m, w[2] / m], alto), mas(a, d)];
};
type P2 = [number, number];
const hacia = (a: P2, b: P2, k: number): P2 => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [b[0] + (b[0] - a[0]) / l * k, b[1] + (b[1] - a[1]) / l * k]; };
/** cambia el pico de la rodilla o el codo por una curva */
const redondea = (q: P2[]): P2[] => q.flatMap((b, i) => {
  if (!i || i === q.length - 1) return [b];
  const [a, d] = [q[i - 1], q[i + 1]];
  const m = (u: P2, v: P2, k: number): P2 => [mezcla(u[0], v[0], k), mezcla(u[1], v[1], k)];
  const [e, f] = [m(b, a, 0.48), m(b, d, 0.48)];
  return Array.from({length: 7}, (_, k) => m(m(e, b, k / 6), m(b, f, k / 6), k / 6));
});
/** tubo con contorno parejo; `tapa` = línea al final (la bastilla) */
const tubo = (q0: P2[], w: number, c: string, s: number, tapa: boolean, redondo = false) => {
  const q = redondo ? redondea(q0) : q0;
  const l = q.length;
  const d = (z: P2[]) => `M${z.map((k) => `${n(k[0])} ${n(k[1])}`).join('L')}`;
  const fin = hacia(q[l - 2], q[l - 1], tapa ? LN * s : 0);
  const den = hacia(q[l - 2], q[l - 1], tapa ? 0 : 3 * s);
  const t = (z: P2[], k: string, a: number) => `<path d="${d(z)}" fill="none" stroke="${k}" stroke-width="${n(a * s)}" stroke-linejoin="round"/>`;
  return t([...q.slice(0, -1), fin], TINTA, w) + t([...q.slice(0, -1), den], c, w - 2 * LN);
};

/* ------------------------------------------------ dibujo */
export interface Dibujado {cuerpo: string; brazos: string; muneca: Record<'der' | 'izq', P3>}
export const articulado = (P: Postura, cam: Cam, id: string, src: Src): Dibujado => {
  const [vista, esp] = cual(P.rumbo);
  const a = P.rumbo * RAD;
  const dir: P3 = [Math.sin(a), 0, -Math.cos(a)];
  const der: P3 = [-Math.cos(a), 0, -Math.sin(a)];
  const deEspaldas = Math.cos(a) < -0.35;
  const S = proy(cam, [P.x, P.y, P.z])[2];
  const en = (q: P3): P2 => { const v = proy(cam, q); return [v[0], v[1]]; };
  const punto = (l: P3): P3 => mas(mas([P.x, P.y + l[2], P.z], der, l[0]), dir, l[1]);

  /* piernas: el pie apoyado no se mueve del piso aunque el cuerpo avance */
  const el = !!P.elastico;
  const tranco = el ? TRANCO_E : TRANCO;
  const fase = (((P.dist / (el ? VUELTA_E : VUELTA_A)) % 1) + 1) % 1;
  const pie = (k: 0 | 1): {c: P3; pitch: number} => {
    const lat = (k ? 1 : -1) * mezcla(74, 60, P.anda);
    if (P.pies) { const q = P.pies[k]; return {c: [q[0], q[1], q[2]], pitch: q[3]}; }
    const u = (fase + k * 0.5) % 1;
    let F: number; let U = 0; let pitch = 0;
    if (u < APOYO) { const v = u / APOYO; F = tranco * (0.5 - v); pitch = v < 0.18 ? (el ? 26 : 20) * (1 - v / 0.18) : v > 0.7 ? -34 * suave((v - 0.7) / 0.3) : 0; }
    else { const v = (u - APOYO) / (1 - APOYO); F = tranco * (-0.5 + suave(v) * 1.04 - 0.04 * v); U = el ? 150 * Math.sin(Math.PI * Math.pow(v, 1.8)) : 74 * Math.sin(Math.PI * Math.min(1, v * 1.08)) * (1 - 0.35 * v); pitch = v < 0.45 ? mezcla(-34, -46, Math.sin(v / 0.45 * Math.PI / 2)) * (1 - suave(v / 0.45)) - 8 : mezcla(-8, 20, suave((v - 0.45) / 0.55)); }
    return {c: punto([lat, F * P.anda, U * P.anda]), pitch: pitch * P.anda};
  };
  const bob = P.anda * (el ? alturaE(fase) : -14 + 13 * Math.cos((fase * 2 - 0.62) * Math.PI * 2));
  const mece = P.anda * 3.2 * Math.sin((fase + 0.02) * Math.PI * 2);
  const cad = CADERA - P.baja + bob;
  const lateral = P.anda * 13 * Math.sin((fase + 0.02) * Math.PI * 2);
  const C0 = mas([P.x, P.y + cad, P.z], der, -lateral);
  const lat = Math.abs(Math.sin(a));
  const estira = (a0: P3, b0: P3, l: number) => (el ? cl(largo(mas(b0, a0, -1)) / l * 1.012, 1, 1.2) : 1);
  // la cintura tapa el hueco entre las piernas debajo de la camisa
  const cinto = (linea: boolean) => { const [b, w, q] = [en(C0), mezcla(linea ? 300 : 282, linea ? 180 : 160, lat) * S / 2, linea ? LN * S : 0]; return `<rect x="${n(b[0] - w)}" y="${n(b[1] - 70 * S)}" width="${n(w * 2)}" height="${n((linea ? 86 : 100) * S)}" fill="${COL.pantalon}"${q ? ` stroke="${TINTA}" stroke-width="${n(q)}"` : ''}/>`; };
  const piernas = cinto(true) + ([0, 1] as const).map((k) => {
    const {c, pitch} = pie(k);
    const w = pitch * RAD;
    // rueda sobre la punta o sobre el talón
    const [eje, sg] = pitch < 0 ? [100, -1] : [-70, 1];
    const s1 = Math.sin(Math.abs(w));
    const rot = (f: number, u: number): P3 => { const df = f - eje; return mas(mas(c, dir, eje + df * Math.cos(w) - u * Math.sin(w)), [0, 1, 0], (sg < 0 ? -df : df) * s1 + u * Math.cos(w)); };
    const tob = rot(0, 62);
    const hip = mas(mas(C0, der, (k ? 1 : -1) * 72), [0, 1, 0], (k ? 1 : -1) * mece * 1.6);
    const [rod, fin] = dobla(hip, tob, MUSLO * estira(hip, tob, MUSLO + PIERNA), PIERNA * estira(hip, tob, MUSLO + PIERNA), mas(dir, der, (k ? 1 : -1) * 0.12));
    // la suela se dibuja casi horizontal, como en la lámina: la perspectiva solo la inclina un poco
    const plano = (q: P3): P2 => { const v = en([q[0], q[1], c[2] + (q[2] - c[2]) * 0.25]); return v; };
    const [talon, punta] = [plano(rot(-100, 0)), plano(rot(186, 0))];
    const tq = en(tob);
    let tenis: string;
    if (lat > 0.4) {
      // en diagonal el tenis se acorta, pero nunca se afila ni se tuerce
      const hx = Math.sign(punta[0] - talon[0]) || 1;
      const lg = Math.max(Math.hypot(punta[0] - talon[0], punta[1] - talon[1]), 0.62 * 286 * S) / 286;
      const inc = cl(Math.atan2(punta[1] - talon[1], Math.abs(punta[0] - talon[0])), -0.6, mezcla(0.45, 0.85, cl((lat - 0.7) / 0.3)));
      const m = [hx * lg * Math.cos(inc), lg * Math.sin(inc), -hx * S * Math.sin(inc), S * Math.cos(inc)];
      tenis = `<g transform="matrix(${m.map((v) => Math.round(v * 1e4) / 1e4).join(' ')} ${n(talon[0])} ${n(talon[1])})">`
        + p('M4 -28L6 -78L176 -90C236 -82 280 -60 286 -28Z', COL.tenis) + r('M190 -30Q196 -66 232 -76M140 -72L196 -62') + p('M0 -30H288Q292 0 276 0H12Q-2 0 0 -30Z', COL.tenis) + '</g>';
    } else {
      const lado = (k ? 1 : -1) * (der[0] > 0 ? 1 : -1);
      const alza = Math.max(0, talon[1] < punta[1] ? 1 : 0);
      const sube = deEspaldas && pitch < -6 && alza ? 210 * Math.sin(-w) : 0;
      const b = en(mas(c, dir, sube ? 60 : 0));
      const q = sube
        // el talón se levanta y se ve la suela
        ? p(`M-62 ${n(-sube - 34)}Q0 ${n(-sube - 56)} 62 ${n(-sube - 34)}L74 -14Q70 6 0 8Q-70 6 -74 -14Z`, COL.suela) + r(`M-44 ${n(-sube * 0.72 - 20)}H44M-50 ${n(-sube * 0.36 - 14)}H50`, 6)
        : deEspaldas ? p('M-66 -28L-58 -74L70 -78Q112 -62 124 -28Z', COL.tenis) + r('M88 -30L78 -66', 7) + p('M-74 -32H126Q130 0 112 0H-60Q-76 0 -74 -32Z', COL.tenis)
          : g(`translate(0 ${n(pitch > 0 ? -pitch * 1.1 : 0)})`, p('M-72 -28Q-66 -86 20 -88Q104 -84 130 -28Z', COL.tenis) + r('M36 -32Q46 -76 92 -76M-20 -78L34 -66', 7) + p('M-78 -32H130Q134 0 116 0H-62Q-80 0 -78 -32Z', COL.tenis));
      tenis = g(`translate(${n(b[0])} ${n(b[1])}) scale(${n(lado * S * 1000) / 1000} ${n(S * 1000) / 1000})`, q);
    }
    const h2 = en(hip); const r2 = en(rod);
    return {z: c[2] - (P.pies ? 0 : (k ? 1 : -1) * 0.01), s: tenis + tubo([en(mas(hip, [0, 1, 0], 38)), h2, r2, hacia(r2, en(fin), 10 * S)], mezcla(154, 182, lat), COL.pantalon, S, true, el), tq};
  }).sort((x, y) => y.z - x.z).map((q) => q.s).join('')
    + cinto(false);

  /* tronco: se inclina desde la cadera */
  const fr = (P.frente + P.anda * (el ? 6 : 3)) * RAD;
  const la = (P.lado - mece * 0.55) * RAD;
  const up: P3 = mas(mas([0, Math.cos(fr) * Math.cos(la), 0], dir, Math.sin(fr)), der, Math.sin(la));
  const [o, z1] = [en(C0), en(mas(C0, up, 300))];
  const ang = Math.atan2(z1[0] - o[0], o[1] - z1[1]);
  const alto = Math.hypot(z1[0] - o[0], z1[1] - o[1]) / (300 * S);
  const local = (x: number, y: number): P2 => [o[0] + S * (x * Math.cos(ang) + y * alto * Math.sin(ang)), o[1] + S * (x * Math.sin(ang) - y * alto * Math.cos(ang))];
  const cx = Q[`cabeza-${vista}`].cx!;
  const tronco = g(`translate(${n(o[0])} ${n(o[1])}) rotate(${n(ang / RAD)}) scale(${n(esp * S * 1000) / 1000} ${n(S * alto * 1000) / 1000}) translate(${-cx} -900)`, TORSO[vista]);

  /* cabeza */
  const [vc, ec] = cual(P.cara ?? P.rumbo);
  const H = Q[`cabeza-${vc}`];
  const base = Q[`cabeza-${vista}`];
  const nu = local(esp * (base.nuca![0] - cx), 900 - base.nuca![1]);
  const ca = n(ang / RAD * 0.5 + (P.cabeza ?? 0) * ec - (P.anda ? mece * 0.35 : 0));
  const cabeza = g(`translate(${n(nu[0])} ${n(nu[1] - S * bob * -0.15)}) rotate(${ca}) scale(${n(ec * S * 1000) / 1000} ${n(S * 1000) / 1000}) translate(${-H.nuca![0]} ${-H.nuca![1]})`,
    `<image href="${src(`assets/elenco/tlacuache/cabeza-${vc}.webp`)}" width="${H.w}" height="${H.h}"/>` + ojos(H, `${id}h`, P.mira ? [P.mira[0] * ec, P.mira[1]] : [0, 0], P.cierra ?? 0));

  /* brazos */
  const HB = HOMBRO[vista];
  const izqPantalla: 'der' | 'izq' = der[0] < 0 ? 'der' : 'izq';
  const muneca = {} as Record<'der' | 'izq', P3>;
  const brazo = (q: 'der' | 'izq') => {
    const sg = q === 'der' ? 1 : -1;
    const i = vista === 'lado' ? (sg * der[2] < 0 ? 1 : 0) : q === izqPantalla ? 0 : 1;
    const ox = esp > 0 ? HB[i] : -HB[vista === 'lado' ? i : 1 - i];
    const h2 = local(ox, HB[2]);
    const h3: P3 = [cam.x + (h2[0] - 540) / S, cam.y - (h2[1] - cam.hor) / S, P.z + der[2] * sg * 100 + up[2] * 298];
    const B = P[q];
    // al caminar, el brazo contrario a la pierna; el codo llega tarde
    const pend = P.anda * Math.sin((fase + (sg > 0 ? 0.5 : 0) + 0.2) * Math.PI * 2);
    const an = (el ? 12 + 36 * pend : 5 + 25 * pend) * RAD;
    const lc = 300 - (el ? 62 : 26) * P.anda * cl(pend + 0.4);
    const cuelga: P3 = mas(mas(mas(h3, [0, -1, 0], lc * Math.cos(an)), dir, lc * Math.sin(an)), der, sg * 46);
    const meta: P3 = B.m ?? (B.l ? punto(B.l) : cuelga);
    const [codo, mu] = dobla(h3, meta, BRAZO, ANTEBRAZO, mas(mas(mas([0, -0.55, 0], dir, -0.75), der, sg * 0.5), [0, 0, 0]));
    muneca[q] = mu;
    const [c2, m2] = [en(codo), en(mu)];
    const am = Math.atan2(m2[1] - c2[1], m2[0] - c2[0]) / RAD;
    const M = B.mano ?? 'cuelga';
    const K = Q[`mano-${M}`];
    // el pulgar queda hacia adelante (o hacia el cuerpo si se ve de frente)
    const volteo = M === 'cuelga' ? (lat > 0.5 ? esp : (h2[0] < o[0] ? 1 : -1)) : Math.cos(am * RAD) < -0.05 ? -1 : 1;
    const giro = B.giro ?? am;
    const base2 = volteo < 0 ? 180 - K.a! : K.a!;
    const fin = `translate(${n(m2[0])} ${n(m2[1])})`;
    const mano = (P.trae?.en === q ? g(`${fin} translate(${n(Math.cos(giro * RAD) * 52 * S)} ${n(Math.sin(giro * RAD) * 52 * S)}) rotate(${n(P.trae.giro ?? 0)}) scale(${n(S * 1000) / 1000})`, P.trae.svg) : '')
      + g(`${fin} rotate(${n(giro - base2)}) scale(${n(volteo * S * 1000) / 1000} ${n(S * 1000) / 1000}) translate(${-K.p![0]} ${-K.p![1]})`, `<image href="${src(`assets/elenco/tlacuache/mano-${M}.webp`)}" width="${K.w}" height="${K.h}"/>`);
    // manga: se abre hacia el codo y se une al hombro sin línea
    const u = Math.atan2(c2[1] - h2[1], c2[0] - h2[0]);
    const corto = cl(Math.hypot(c2[0] - h2[0], c2[1] - h2[1]) / (BRAZO * S), 0.35, 1);
    const L = 118 * corto;
    const manga = g(`translate(${n(h2[0])} ${n(h2[1])}) rotate(${n(u / RAD)}) scale(${n(S * 1000) / 1000})`, p(`M0 -46A46 46 0 0 0 0 46L${n(L)} 60L${n(L)} -60Z`, COL.ropa));
    const ce = local(ox * 0.72, HB[2] - 4);
    const parche = `<circle cx="${n(ce[0])}" cy="${n(ce[1])}" r="${n(42 * S)}" fill="${COL.ropa}"/>`;
    const detras = vista === 'lado' ? i === 0 : vista === 'tres-cuartos' ? i === 1 && !(B.m || B.l) : vista === 'frente' ? false : mu[2] > P.z + 60;
    const [ja, jb] = B.giro === undefined ? ['', ''] : [`<circle cx="${n(m2[0])}" cy="${n(m2[1])}" r="${n(37 * S)}" fill="${TINTA}"/>`, `<circle cx="${n(m2[0])}" cy="${n(m2[1])}" r="${n(28 * S)}" fill="${COL.piel}"/>`];
    return {detras, s: (P.trae?.en === q ? tubo([h2, c2, m2], 74, COL.piel, S, false, el) + mano : ja + mano + tubo([h2, c2, m2], 74, COL.piel, S, false, el) + jb) + manga + (detras ? '' : parche)};
  };
  const bz = [brazo('der'), brazo('izq')];

  /* cola: nace atrás y llega tarde */
  const v = P.cola ?? 0;
  const co = Math.abs(Math.cos(a));
  const atrasCola: P3[] = [[0, -70, 318], [-12, -70, 236], [-86, -72, 178], [-190, -74, 176], [-300, -76, 128]];
  const tira = co > 0.6 && deEspaldas ? atrasCola.map(([x, f, u], i) => en(mas(punto([x + i * i * 9 * v, f, u + i * 7 * v]), [0, 1, 0], bob - P.baja * 0.7))) : [[0, -70, 232], [14, -150, 205], [70, -215, 290], [150, -285, 405], [225, -372, 372]].map(([x, f, u], i) => en(mas(punto([(x * (1.1 * v + (deEspaldas ? -0.9 : 0.3))) * (0.35 + 0.65 * co), f, u * (co > 0.6 ? 0.78 : 1) + i * i * 3 * v]), [0, 1, 0], bob - P.baja * 0.7)));
  const cola = (() => {
    const pts: P2[] = [];
    for (let i = 0; i < tira.length - 1; i++) for (let k = 0; k < 6; k++) {
      const [A, B, C, D] = [tira[Math.max(0, i - 1)], tira[i], tira[i + 1], tira[Math.min(tira.length - 1, i + 2)]];
      const w = k / 6;
      const f = (j: 0 | 1) => 0.5 * (2 * B[j] + (C[j] - A[j]) * w + (2 * A[j] - 5 * B[j] + 4 * C[j] - D[j]) * w * w + (3 * B[j] - A[j] - 3 * C[j] + D[j]) * w * w * w);
      pts.push([f(0), f(1)]);
    }
    pts.push(tira[tira.length - 1]);
    const [x, y]: [P2[], P2[]] = [[], []];
    pts.forEach((q, i) => {
      const [A, B] = [pts[Math.max(0, i - 1)], pts[Math.min(pts.length - 1, i + 1)]];
      const l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1;
      const w = S * mezcla(29, 2, Math.pow(i / (pts.length - 1), 1.25));
      x.push([q[0] - (B[1] - A[1]) / l * w, q[1] + (B[0] - A[0]) / l * w]); y.push([q[0] + (B[1] - A[1]) / l * w, q[1] - (B[0] - A[0]) / l * w]);
    });
    return `<circle cx="${n(pts[0][0])}" cy="${n(pts[0][1])}" r="${n(24.5 * S)}" fill="${COL.cola}" stroke="${TINTA}" stroke-width="${n(LN * S)}"/>` + pol([...x, ...y.reverse()], COL.cola, LN * S) + `<circle cx="${n(pts[1][0])}" cy="${n(pts[1][1])}" r="${n(23 * S)}" fill="${COL.cola}"/>`;
  })();

  const atras = bz.filter((q) => q.detras).map((q) => q.s).join('');
  const adelante = bz.filter((q) => !q.detras).map((q) => q.s).join('');
  return {cuerpo: (deEspaldas ? '' : cola) + atras + piernas + (deEspaldas ? cola : '') + tronco + cabeza, brazos: adelante, muneca};
};
