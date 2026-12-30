/**
 * Peludo dentro de una escena pintada: camina por el sendero, sube la escalera por detrás del barandal, pasa atrás de la bocina y toca
 * detrás de la consola; al tocar se encienden las luces. Dura 18 s a 120 BPM.
 * Las capas salen de scripts/escena-capas.py y todo se mide en unidades de la escena (2000 × 2000).
 */
import {C, TINTA, TAU, ci, cl, el, f, g, n, raya, type P2} from './elenco';
import {FELIZ, PIE, inercia, marcha, peludo, pista, zancada, type Cara, type Cuerpo} from './peludo';
import type {PeludoProps} from './peludoPrueba';

export const DURA_E = 18;
/** aquí entra la música y se prenden las luces */
export const DROP = 12;
const suave = (x: number) => { const u = cl(x); return u * u * (3 - 2 * u); };
const mezcla = (a: number, b: number, u: number) => a + (b - a) * u;
const azar = (i: number) => { const x = Math.sin(i * 91.7 + 4.1) * 43758.5453; return x - Math.floor(x); };

/* ------------------------------------------------ recorrido */
/** tamaño según qué tan lejos pisa: el horizonte está en y = 1150 */
const tam = (y: number) => (y - 1150) * 0.00127;
const [SENDA, ESC, TAR] = [1700, 1484, 1236];
const S0 = tam(SENDA);
const wA = (t: number) => 1 - suave((t - 3) / 0.35);
const wB = (t: number) => suave((t - 4.7) / 0.3) * (1 - suave((t - 6.15) / 0.3));
const wD = (t: number) => suave((t - 8.4) / 0.15) * (1 - suave((t - 9.95) / 0.3));
const integral = (w: (t: number) => number, a: number, b: number) => { const l = [0]; const m = Math.round((b - a) * 240); for (let i = 0; i < m; i++) l.push(l[i] + w(a + i / 240) / 240); return (t: number) => { const q = cl((t - a) * 240, 0, m); const i = Math.floor(q); return mezcla(l[i], l[Math.min(m, i + 1)], q - i); }; };
const [iA, iB, iD] = [integral(wA, 0, 3.5), integral(wB, 4.6, 6.5), integral(wD, 8.3, 10.3)];
const VA = zancada(0) * 0.94 * S0;
const XA = 30 + VA * iA(9);
/** donde pisa cada pie: el pasto, los siete escalones y la tarima */
const PISA: P2[] = [[628, ESC], [674, 1441], [708, 1405], [744, 1364], [780, 1325], [815, 1296], [848, 1265], [882, 1236], [922, TAR], [962, TAR]];
const T0 = 6.5;
const GOLPE = 0.25;
/** pie que cae en el escalón j, j+2, …; arco entre uno y otro */
const pisada = (t: number, par: 0 | 1): {x: number; y: number; r: number; aire: number} => {
  const q = (t - T0) / GOLPE;
  let a = 0;
  for (let j = par ? 1 : 2; j <= 9; j += 2) if (q >= j) a = j;
  const b = a === 0 ? (par ? 1 : 2) : a + 2;
  const [p0, p1] = [PISA[a], PISA[Math.min(9, b)]];
  const u = cl(q - (b - 1));
  const v = suave(u);
  return {x: mezcla(p0[0], p1[0], v), y: mezcla(p0[1], p1[1], Math.min(1, v * 1.35)) - 26 * Math.sin(Math.PI * u), r: u > 0 && u < 1 ? 26 * Math.sin(TAU * u * 0.8) : 0, aire: u > 0 && u < 1 ? 1 : 0};
};
const CENTRO = 1365;
/** punto del piso bajo el cuerpo y tamaño */
export const lugar = (t: number) => {
  if (t < 0) return {x: 30 + VA * t, y: SENDA, s: S0};
  if (t < 4.6) return {x: 30 + VA * iA(t), y: SENDA, s: S0};
  if (t < T0) { const u = iB(t) / iB(9); const y = mezcla(SENDA, ESC, u); return {x: mezcla(XA, PISA[0][0], u), y, s: tam(y)}; }
  const s = mezcla(tam(ESC), 0.41, suave((t - T0) / 2));
  if (t < 8.5) { const [a, b] = [pisada(t, 0), pisada(t, 1)]; const q = cl((t - T0) / GOLPE, 0, 8); const i = Math.min(8, Math.floor(q)); const y = mezcla(PISA[Math.max(0, i - 1)][1] * 0.5 + PISA[i][1] * 0.5, PISA[i][1] * 0.5 + PISA[Math.min(9, i + 1)][1] * 0.5, suave(q - i)); return {x: (a.x + b.x) / 2, y, s}; }
  const x0 = (PISA[8][0] + PISA[7][0]) / 2;
  // detrás de la consola se sube a un cajón
  return {x: mezcla(x0, CENTRO, iD(t) / iD(99)), y: TAR - 32 * suave((t - 10.36) / 0.16), s};
};

/* ------------------------------------------------ poses */
type D = Partial<Cuerpo>;
const c = (...p: D[]): Cuerpo => Object.assign({}, PIE, ...p);
const LADO: D = {ml: -150, mf: 10, ma: -192, dl: 150, df: 10, da: -192, pl: -50, ql: 50};
const DJ: D = {gira: -360, ml: -205, mf: 112, ma: -262, dl: 205, df: 112, da: -262};
const pulso = (t: number, l: number, m: D = {}): Array<[number, Cuerpo]> => [
  [t, c({...DJ, sq: 0.92, by: 12, incl: l * 3, cab: l * 6, ...m})], [t + 0.25, c({...DJ, sq: 1.04, by: -6, incl: l * 5, cab: l * 10, ...m, ma: (m.ma ?? -262) - 14, da: (m.da ?? -262) - 14})],
];
const ARRIBA: D = {dl: 176, df: 96, da: -470};
const CUERPO = pista<Cuerpo>([
  [0, c({...LADO, gira: 74})], [3.05, c({...LADO, gira: 74})],
  // descubre el escenario: susto de gusto, brinquito y señala
  [3.36, c({...LADO, gira: 60, sq: 0.9, by: 12, incl: 5})], [3.56, c({gira: 52, sq: 1.12, by: -10, incl: -9, alt: 26, ma: -330, da: -330, ml: -196, dl: 196, mf: 60, df: 60})], [3.78, c({gira: 46, sq: 0.93, by: 10, incl: -4, ma: -290, da: -290, mf: 60, df: 60})],
  [4.02, c({gira: 34, incl: 6, dl: 236, df: 40, da: -424, ma: -210})], [4.3, c({gira: 30, incl: 4, dl: 226, df: 40, da: -412, ma: -206})], [4.46, c({gira: 24, incl: 6, dl: 238, df: 40, da: -426, ma: -206})],
  // da la vuelta por el frente y se va hacia el fondo
  [4.7, c({...LADO, gira: -30, sq: 0.94, by: 8})], [5.02, c({...LADO, gira: -140})], [6.2, c({...LADO, gira: -146})], [6.42, c({...LADO, gira: -262, sq: 0.92, by: 10, incl: 6})],
  // escalera y tarima
  [6.6, c({...LADO, gira: -278, incl: 8, by: -16})], [8.4, c({...LADO, gira: -278, incl: 8, by: -16})], [8.7, c({...LADO, gira: -280})], [9.95, c({...LADO, gira: -280})],
  // se asoma detrás de la consola
  [10.24, c({...LADO, gira: -318, sq: 0.84, by: 22})], [10.44, c({...DJ, sq: 1.14, alt: 34, ma: -290, da: -290})], [10.62, c({...DJ, sq: 0.9, by: 14, ma: -250, da: -250})], [10.8, c(DJ)],
  // le da vueltas al disco y levanta la mano para la entrada
  [11.0, c({...DJ, incl: -3, ml: -190})], [11.2, c({...DJ, incl: -2, ml: -226})], [11.4, c({...DJ, incl: -4, ml: -190, da: -330, dl: 190})], [11.62, c({...DJ, ...ARRIBA, sq: 1.08, by: -8, incl: -5})], [11.84, c({...DJ, ...ARRIBA, da: -492, sq: 1.1, by: -10, incl: -6})],
  ...[12, 12.5, 13, 13.5].flatMap((t, i) => pulso(t, i % 2 ? 1 : -1, i ? {...ARRIBA, dl: i % 2 ? 214 : 160, ml: i % 2 ? -190 : -224} : {})),
  ...[14, 14.5, 15, 15.5].flatMap((t, i) => pulso(t, i % 2 ? 1 : -1, {ml: i % 2 ? -188 : -226, dl: i % 2 ? 226 : 188})),
  ...[16, 16.5, 17, 17.5].flatMap((t, i): Array<[number, Cuerpo]> => { const l = i % 2 ? 1 : -1; return [[t, c({...DJ, sq: 0.86, by: 18, incl: l * 3, ml: -190, dl: 190, ma: -390, da: -390})], [t + 0.25, c({...DJ, sq: 1.08, by: -8, alt: 34, incl: l * 7, ml: -196, dl: 196, ma: -484, da: -484})]]; }),
  [DURA_E, c({...DJ, sq: 0.9, by: 14, ma: -400, da: -400, ml: -190, dl: 190})],
]);
const k = (...p: Array<Partial<Cara>>): Cara => Object.assign({}, FELIZ, ...p);
const WOW: Partial<Cara> = {lid: 0, ojo: 1.14, pup: 0.75, bw: 40, bh: 46, bc: 0.2, br: 0.8, my: -0.5};
const JUBILO: Partial<Cara> = {lid: 0.08, baja: 0.12, bw: 92, bh: 62, bc: 1.05};
const GESTO = pista<Cara>([
  [0, k()], [2.9, k({mx: 0.2})], [3.36, k({mx: 0.4, my: -0.5, bh: 30})], [3.54, k(WOW, {mx: 0.5})], [3.85, k(WOW, {mx: 0.6})], [4.05, k(JUBILO, {my: -0.4, mx: 0.6})], [4.7, k(JUBILO)], [6.6, k(JUBILO, {my: -0.3})], [9.9, k()],
  [10.44, k(WOW, {my: 0})], [10.8, k({mx: -0.7, my: 0.5, bh: 26})], [11.2, k({mx: 0.6, my: 0.5, bh: 26, lid: 0.32})], [11.5, k({lid: 0.36, bw: 70, bh: 3, bc: 0.9, ceja: 0.3})], [11.9, k({lid: 0.34, bw: 70, bh: 3, bc: 1, ceja: 0.3})],
  [12.04, k(JUBILO)], [14, k(JUBILO, {my: 0.3, mx: -0.4})], [15, k(JUBILO, {my: 0.3, mx: 0.5})], [15.9, k(JUBILO)], [DURA_E, k(JUBILO)],
]);
const PARPADEOS = [1.1, 2.7, 4.36, 9.4, 10.9, 13.4, 15.2];
const enC = (t: number) => (t >= T0 - 0.02 ? 1 - suave((t - 8.42) / 0.12) : 0);

export function poseE(t: number): Cuerpo {
  let p = CUERPO(cl(t, 0, DURA_E));
  if (t < 4) p = marcha(p, t, 0, wA(t));
  else if (t < 6.5) p = marcha(p, t, 0, wB(t));
  else if (t < 10.3) {
    p = marcha(p, 2 * t, 0.25, Math.max(enC(t) * suave((t - 6.45) / 0.15), wD(t)));
    const w = enC(t);
    if (w > 0) {
      // en la escalera cada pie va a su escalón
      const q = lugar(t);
      const [a, b] = [pisada(t, 0), pisada(t, 1)];
      const m = (v: number, z: number) => mezcla(v, z, w);
      p = {...p, pf: m(p.pf, (a.x - q.x) / q.s), ps: m(p.ps, (q.y - a.y) / q.s), pr: m(p.pr, a.r), qf: m(p.qf, (b.x - q.x) / q.s), qs: m(p.qs, (q.y - b.y) / q.s), qr: m(p.qr, b.r), pl: m(p.pl, -30), ql: m(p.ql, 30)};
    }
  }
  return {...p, sq: p.sq * (1 + 0.008 * Math.sin((TAU * t) / 1.75))};
}
/** recorrido en unidades del personaje, para el rebote; de 18 a 20 vuelve a entrar para que la simulación no dé un tirón al inicio */
const XR = (() => { const l = [0]; for (let i = 0; i < 20 * 120; i++) { const t = i / 120; const a = t < DURA_E ? t : t - 20; const [p, q] = [lugar(a), lugar(a + 1 / 120)]; l.push(l[i] + (a >= DURA_E - 0.01 ? 0 : (q.x - p.x) / p.s)); } return (t: number) => { const q = cl(t * 120, 0, l.length - 1); const i = Math.floor(q); return mezcla(l[i], l[Math.min(l.length - 1, i + 1)], q - i); }; })();
const vivoEn = (() => { let v: ReturnType<typeof inercia> | null = null; return (t: number) => (v ??= inercia((q) => { const a = ((q % 20) + 20) % 20; return a < DURA_E ? poseE(a) : marcha(CUERPO(0), a - 20, 0, 1); }, XR, 20))(t); })();

/* ------------------------------------------------ cámara */
const CAM = pista<{x: number; y: number; z: number}>([
  [0, {x: 420, y: 1290, z: 1.36}], [1.2, {x: 470, y: 1290, z: 1.36}], [3.1, {x: 760, y: 1290, z: 1.36}], [3.8, {x: 900, y: 1200, z: 1.2}], [4.7, {x: 890, y: 1220, z: 1.24}], [6.1, {x: 760, y: 1330, z: 1.62}], [6.7, {x: 735, y: 1330, z: 1.86}], [8.5, {x: 905, y: 1130, z: 1.92}],
  [10.2, {x: 1290, y: 1090, z: 1.92}], [10.8, {x: 1350, y: 1070, z: 1.98}], [11.9, {x: 1362, y: 1062, z: 2.16}], [12.12, {x: 1362, y: 1066, z: 1.94}], [13.9, {x: 1362, y: 1062, z: 1.86}], [16.4, {x: 1290, y: 985, z: 1.14}], [DURA_E, {x: 1270, y: 985, z: 1.1}],
]);

/* ------------------------------------------------ luces */
// x, y, radio de cada foco: los imprime scripts/escena-capas.py
const FOCOS = [[1963, 207, 12.2], [1772, 224, 11.7], [1922, 231, 12.5], [1816, 245, 12.2], [1869, 246, 12.3], [1973, 652, 12], [604, 712, 11.8], [556, 749, 12.5], [292, 776, 13.5], [497, 777, 12.8], [358, 794, 13.3], [428, 794, 13.2], [833, 912, 10.2], [801, 935, 9.8], [766, 955, 9.2], [730, 970, 9], [693, 977, 8.5]];
const ARCO = [[1001, 988, 12], [1048, 924, 12], [1103, 867, 12], [1164, 821, 12], [1237, 788, 12], [1308, 766, 12], [1398, 764, 12], [1481, 784, 12], [1551, 815, 12], [1612, 875, 12]];
const HUECO = 'M1006 1166L1010 1090L1019 1044L1047 983L1097 914L1158 857L1254 814L1341 794L1423 792L1489 812L1558 853L1610 901L1645 953L1662 1001L1668 1183V1240H1006Z';
const VENTANAS: P2[] = [[1342, 292], [1512, 346], [1258, 528], [1448, 590]];
const LAMPARAS: Array<[number, number, string]> = [[1152, 953, C.rosa], [1248, 908, C.turq], [1500, 902, C.lima], [1590, 958, C.nar]];
const BOCINAS: Array<[number, number, number, number]> = [[1106, 1062.5, 26, 0], [1100.5, 1140, 31, 1], [1607, 1057.5, 26, 0], [1604.5, 1136.5, 31, 1]];
const ESPIRAL = 'M14 -62L-34 8H-4L-16 62L36 -14H4L20 -62Z';

export function drawEscena(l: PeludoProps, t0: number, id: string, src: (a: string) => string) {
  const t = cl(t0, 0, DURA_E);
  const cam = CAM(t);
  const beat = Math.pow(1 - ((t * 2) % 1), 2);
  /** 0 = de noche y apagado, 1 = fiesta */
  const luz = t < DROP ? 0.1 * suave((t - 10.9) / 0.6) : 1;
  const late = beat * (t < DROP ? 0.25 : 1);
  const img = (nom: string, x: number, y: number, w: number, h: number) => `<image href="${src(`${l.escena}/${nom}.webp`)}" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
  const sac = t >= DROP ? 7 * Math.exp(-(t - DROP) * 6) : 0;
  /** d = 1 va con el piso; menos = más lejos, más = más cerca */
  const capa = (d: number, s: string) => {
    const [cx, cy, z] = d < 1 ? [1000 + (cam.x - 1000) * d, 1000 + (cam.y - 1000) * d, cam.z] : [cam.x, cam.y, cam.z * d];
    return g(`translate(${n(540 + sac * Math.sin(t * 90))} ${n(960 + sac * Math.cos(t * 77))}) scale(${Math.round(z * 1e4) / 1e4}) translate(${Math.round(-cx * 100) / 100} ${Math.round(-cy * 100) / 100})`, s);
  };

  /* personaje */
  const q = lugar(t);
  const p = poseE(t);
  let cara = GESTO(t);
  const pa = PARPADEOS.find((a) => t >= a && t < a + 0.2);
  if (pa) cara = {...cara, lid: mezcla(cara.lid, 1, Math.sin((Math.PI * (t - pa)) / 0.2))};
  const enConsola = t > 10.62;
  const ex = {t, vivo: vivoEn(t), sombra: -1 as const, ojos: t > 16 && (t * 2) % 1 > 0.35 && (t * 2) % 1 < 0.85 ? 'arco' as const : 'normal' as const};
  const pon = (s: string) => g(`translate(${Math.round(q.x * 100) / 100} ${Math.round(q.y * 100) / 100}) scale(${Math.round(q.s * 1e4) / 1e4})`, s);
  // la luz de donde está parado lo pinta: luna en el sendero, focos cálidos en el escenario
  const dentro = suave((t - 8.2) / 0.8);
  const tinte = [mezcla(1.14, 1.05, dentro), mezcla(1.08, 0.97 + 0.04 * late, dentro), mezcla(0.95, 0.88, dentro)].map((v) => Math.round(v * 1000) / 1000);
  const cuerpo = `<g filter="url(#${id}luz)">${pon(peludo(`${id}p`, p, cara, ex))}</g>`;
  const manos = enConsola ? `<g filter="url(#${id}luz)">${pon(peludo(`${id}m`, p, cara, {...ex, soloBrazos: true}))}</g>` : '';
  const mancha = (x: number, y: number, w: number, o: number) => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(w)}" ry="${n(w * 0.13)}" fill="#3a1668" opacity="${n(o * 100) / 100}" style="mix-blend-mode:multiply"/>`;
  const sombra = t < T0 ? mancha(q.x - 14 * q.s, q.y + 4, 205 * q.s * (1 - p.alt * 0.003), 0.62)
    : t < 8.6 ? [0, 1].map((i) => { const a = pisada(t, i as 0 | 1); return a.aire ? '' : mancha(a.x + 8, a.y + 1, 34, 0.6); }).join('') : '';
  // polvo al pisar
  const polvo = [1, 1.5, 2, 2.5, 3, 5, 5.5, 6].map((a) => { const e = t - a; if (e < 0 || e > 0.4) return ''; const w = lugar(a); const u = e / 0.4; return `<g opacity="${n((1 - u) * 6) / 10}">${[[0, 0, 1], [-22, 5, 0.7], [18, 6, 0.6]].map(([dx, dy, r]) => ci(w.x + (40 + dx * (0.6 + u)) * w.s, w.y + (dy - 24 * u) * w.s, 20 * r * w.s * (0.6 + u), '#ffe2d2', 0)).join('')}</g>`; }).join('');

  /* cosas que se mueven en la escena */
  const conos = `<g clip-path="url(#${id}bo)">` + BOCINAS.map(([x, y, r, b]) => { const e = 1 + 0.17 * late * (b ? 1 : 0.7); return g(`translate(${x} ${y}) scale(${n(e * 100) / 100})`, `<ellipse rx="${r}" ry="${r * 1.04}" fill="${b ? '#dff02c' : '#ffd92a'}" stroke="#2a1450" stroke-width="5"/><ellipse rx="${r * 0.36}" ry="${r * 0.4}" fill="#2a1450"/>`); }).join('') + '</g>';
  const gira = t < 10.9 ? 0 : t < DROP ? 5 * Math.sin((t - 10.9) * 15) : (t - DROP) * 7;
  const discos = [1267, 1463].map((x) => [0, Math.PI].map((a) => raya(`M${n(x + 14 * Math.cos(gira + a))} ${n(1117 + 3.2 * Math.sin(gira + a))}L${n(x + 38 * Math.cos(gira + a))} ${n(1117 + 8.4 * Math.sin(gira + a))}`, 3, '#a8641a')).join('')).join('');
  const prende = (i: number) => (t < DROP ? 0.55 + 0.12 * Math.sin(t * 2.2 + i) : 0.6 + 0.6 * ((Math.floor(t * 2) + i) % 2 ? beat : 0.25));
  const foco = ([x, y, r]: number[], i: number, on: number) => `<circle cx="${x}" cy="${y}" r="${n(r * (2.6 + 1.6 * on))}" fill="url(#${id}fo)" opacity="${n(cl(on) * 100) / 100}"/>`;
  const focos = FOCOS.map((a, i) => foco(a, i, prende(i))).join('') + ARCO.map((a, i) => foco(a, i, t < DROP ? 0.15 : prende(i) + 0.1)).join('') + VENTANAS.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="105" fill="url(#${id}fo)" opacity="${n((t < DROP ? 0.3 : 0.4 + 0.25 * ((Math.floor(t * 2) + i) % 2) * beat) * 100) / 100}"/>`).join('');
  const noche = `<rect x="-600" y="-600" width="3200" height="3200" fill="#7a78e6" opacity="${n((t < DROP ? 0.6 : 0.16 - 0.1 * beat) * 100) / 100}" style="mix-blend-mode:multiply"/>`;
  const apagado = t < DROP ? `<path d="${HUECO}" fill="#4a2f96" opacity="${n((0.66 - 0.3 * suave((t - 9.2) / 1.2)) * 100) / 100}" style="mix-blend-mode:multiply"/>` : '';
  const haces = luz < 1 ? '' : LAMPARAS.map(([x, y, col], i) => { const a = (i < 2 ? -0.28 : 0.28) + 0.5 * Math.sin(t * Math.PI * (i % 2 ? 0.5 : 1) + i * 1.7); const L = 900; const w = 0.12; const [p1, p2] = [a - w, a + w].map((b) => [x + L * Math.sin(b), y + L * Math.cos(b)]); return `<path d="M${x - 14} ${y}L${n(p1[0])} ${n(p1[1])}L${n(p2[0])} ${n(p2[1])}L${x + 14} ${y}Z" fill="url(#${id}h${i})" opacity="${n((0.34 + 0.34 * ((Math.floor(t * 2) + i) % 2 ? beat : 0.3)) * 100) / 100}"/>`; }).join('');
  const charcos = luz < 1 ? '' : LAMPARAS.map(([, , col], i) => { const x = 1320 + 470 * Math.sin(t * Math.PI * (i % 2 ? 0.5 : 0.25) + i * 1.6); return `<ellipse cx="${n(x)}" cy="${1660 + 26 * (i % 3)}" rx="150" ry="30" fill="${col}" opacity="${n((0.2 + 0.25 * beat) * 100) / 100}"/>`; }).join('');
  const brillos = luz < 1 ? '' : `<g clip-path="url(#${id}hu)">` + Array.from({length: 34}, (_, i) => { const a = azar(i) * TAU + t * 0.7; const r = 90 + 330 * azar(i + 50); return el(1374 + r * Math.cos(a), 916 + r * 0.72 * Math.sin(a), 8, 6, '#fff6c0'); }).map((s, i) => `<g opacity="${n((0.35 + 0.5 * Math.abs(Math.sin(t * 5 + i))) * 10) / 10}">${s}</g>`).join('') + '</g>';
  const luciernagas = Array.from({length: 16}, (_, i) => { const [x, y] = [1960 * azar(i + 7) + 46 * Math.sin(t * (0.5 + azar(i)) + i), 1180 + 460 * azar(i + 21) + 30 * Math.cos(t * 0.8 + i * 2)]; const o = Math.max(0, Math.sin(t * (1.1 + azar(i + 3)) + i * 1.9)); return `<g opacity="${n(o * 10) / 10}"><circle cx="${n(x)}" cy="${n(y)}" r="16" fill="url(#${id}fo)"/>${ci(x, y, 3.2, '#fff7b0')}</g>`; }).join('');
  // rayitos que salen de la consola con cada golpe
  const rayitos = t < DROP ? '' : Array.from({length: 13}, (_, i) => { const e = t - (DROP + i * 0.5); if (e < 0 || e > 1.5) return ''; const u = e / 1.5; const lado = i % 2 ? 1 : -1; return `<g opacity="${n(cl((1 - u) * 2.4) * 10) / 10}">${g(`translate(${n(1365 + lado * (165 + 90 * u + 16 * Math.sin(e * 6)))} ${n(1030 - 330 * u)}) rotate(${n(lado * 14 + 16 * Math.sin(e * 5))}) scale(${n(0.42 * Math.min(1, e / 0.12) * 100) / 100})`, f(ESPIRAL, [C.amar, C.rosa, C.lima][i % 3], 8))}</g>`; }).join('');

  /* plantas de enfrente: se apartan cuando pasa detrás y luego bailan */
  const roce = 2.6 * Math.exp(-(((t - 1.25) / 0.75) ** 2)) * Math.sin(t * 11) + (t < DROP ? 0.35 * Math.sin(t * 1.6) : 1.1 * Math.sin(t * TAU));
  const meneo = (x: number, a: number, s: string) => g(`translate(${x} 2000) skewX(${n(a * 10) / 10}) translate(${-x} -2000)`, s);
  const plantas = meneo(300, roce, g('translate(0 2000) scale(1.3) translate(-30 -2000)', img('frente-izq', 0, 1560, 820, 440))) + meneo(1600, -(t < DROP ? 0.35 * Math.sin(t * 1.6 + 1) : 1.1 * Math.sin(t * TAU)), img('frente-der', 1100, 1560, 900, 440));

  const suma = (s: string) => `<g style="mix-blend-mode:screen">${s}</g>`;
  return `<defs><filter id="${id}luz" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB"><feColorMatrix values="${tinte[0]} 0 0 0 0 0 ${tinte[1]} 0 0 0 0 0 ${tinte[2]} 0 0 0 0 0 1 0"/></filter>`
    + `<filter id="${id}fr" x="0" y="0" width="1080" height="1920" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feColorMatrix values="${(t < DROP ? [0.55, 0.52, 0.8] : [0.72 + 0.12 * beat, 0.66 + 0.1 * beat, 0.86]).map((v, i) => `${'0 '.repeat(i)}${n(v * 100) / 100} ${'0 '.repeat(4 - i)}`).join('')}0 0 0 1 0"/></filter>`
    + `<radialGradient id="${id}fo"><stop offset="0" stop-color="#fff3a8" stop-opacity=".95"/><stop offset=".3" stop-color="#ffc24a" stop-opacity=".5"/><stop offset="1" stop-color="#ff8a2a" stop-opacity="0"/></radialGradient>`
    + LAMPARAS.map(([x, y, col], i) => `<radialGradient id="${id}h${i}" gradientUnits="userSpaceOnUse" cx="${x}" cy="${y}" r="900"><stop offset="0" stop-color="${col}"/><stop offset=".45" stop-color="${col}" stop-opacity=".55"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient>`).join('')
    + `<clipPath id="${id}bo"><rect x="1000" y="960" width="720" height="205"/></clipPath><clipPath id="${id}hu"><path d="${HUECO}"/></clipPath></defs>`
    + `<rect width="1080" height="1920" fill="${TINTA}"/>`
    + capa(0.95, img('lejos', 0, 0, 2000, 2000))
    + capa(1, img('medio', 0, 0, 2000, 2000) + (t < T0 ? '' : sombra + cuerpo) + img('tapa', 700, 960, 1000, 540) + conos + discos + manos + (t < T0 ? sombra + polvo + cuerpo : '') + noche + apagado + suma(charcos + focos + brillos + haces + luciernagas) + rayitos)
    + `<g filter="url(#${id}fr)">${capa(1.18, plantas)}</g>`;
}
