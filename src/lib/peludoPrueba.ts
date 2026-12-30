/**
 * Prueba de animación de Peludo: una sola toma con las 12 acciones de su mapa de movimiento, que termina donde empieza.
 * CUERPO, GESTO y CAMARA son las poses clave (segundos); la caminata y la carrera salen de marcha().
 */
import {C, TINTA, TAU, ci, cl, el, f, g, n, raya, type Mano2, type P2} from './elenco';
import {FELIZ, PIE, deforma, inercia, marcha, peludo, pista, zancada, type Cara, type Cuerpo, type Ojos} from './peludo';

export interface PeludoProps {
  /** nombre de la acción y su cuadro clave, arriba */
  letrero?: boolean;
  /** carpeta de public/ con camina-1…8.png: caminata con esos cuadros, sola y junto a la dibujada (peludoCuadros.ts) */
  cuadros?: string;
  /** carpeta de public/ con las capas de una escena pintada (scripts/escena-capas.py): Peludo la recorre por dentro (peludoEscena.ts) */
  escena?: string;
}
const INK = TINTA;
export const DURA = 28;
const suave = (x: number) => { const u = cl(x); return u * u * (3 - 2 * u); };
const mezcla = (a: number, b: number, u: number) => a + (b - a) * u;
const azar = (i: number) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

/* ------------------------------------------------ poses clave */
type D = Partial<Cuerpo>;
const c = (...p: D[]): Cuerpo => Object.assign({}, PIE, ...p);
const DUERME: D = {gira: 48, echa: 1, ms: 1, ml: -96, mf: 196, ma: -24, dl: 40, df: 262, da: -20, pl: -86, pf: -176, ql: 30, qf: -196, planta: 1};
const SENTADO: D = {gira: 14, sienta: 1, planta: 1, by: 50, sq: 0.95, pl: -96, pf: 120, ql: 96, qf: 120, ml: -196, mf: 40, ma: -128, dl: 196, df: 40, da: -128};
const LADO: D = {gira: 70, ml: -150, mf: 10, ma: -192, dl: 150, df: 10, da: -192, pl: -50, ql: 50};
const EMPUJA: D = {gira: 74, ml: -84, mf: 196, ma: -262, dl: 84, df: 196, da: -262, pl: -50, ql: 50, pf: -64, pr: 22, qf: 26};
const ALZA: D = {gira: 58, ml: -112, mf: 168, ma: -150, dl: 112, df: 168, da: -150, pl: -72, ql: 72};
const VUELTA = 360;
const v = (p: D): D => ({...p, gira: (p.gira ?? 0) + VUELTA});

const CUERPO = pista<Cuerpo>([
  [0, c(DUERME)], [1.5, c(DUERME)],
  // sorpresa: se encoge un poco y se sienta de golpe
  [1.72, c(DUERME, {by: 8, sq: 0.9})],
  [2.0, c(SENTADO, {gira: 26, sq: 1.12, by: 34, ma: -236, da: -236, ml: -210, dl: 210})],
  [2.18, c(SENTADO, {gira: 20, sq: 0.9, by: 56})], [2.34, c(SENTADO, {gira: 20})], [2.55, c(SENTADO, {gira: 20, incl: 9, sq: 0.9, by: 52})],
  // se levanta
  [2.78, c({gira: 12, sq: 0.8, by: 26, incl: 7, mf: 60, df: 60, ma: -170, da: -170})], [3.0, c({sq: 1.1, by: -8, ma: -210, da: -210})], [3.16, c({sq: 0.96, by: 6})], [3.3, c()],
  // saludo
  [3.42, c({incl: 3, da: -170, dl: 190})], [3.66, c({incl: -7, dl: 214, df: 40, da: -470, dobla: -8})],
  [3.9, c({incl: -5, dl: 160, df: 40, da: -486})], [4.12, c({incl: -8, dl: 232, df: 40, da: -462})], [4.36, c({incl: -5, dl: 160, df: 40, da: -486})], [4.58, c({incl: -8, dl: 232, df: 40, da: -462})], [4.78, c({incl: -5, dl: 176, df: 40, da: -480})],
  [5.12, c({sq: 0.98})],
  // giro: toma vuelo al otro lado y suelta
  [5.5, c({gira: -34, sq: 0.9, by: 14, ml: -130, mf: 70, dl: 150, df: 110, ma: -230, da: -230})],
  [5.78, c({gira: 60, sq: 1.05, by: -10, ml: -214, dl: 214, ma: -276, da: -276, ps: 18})], [6.05, c({gira: 180, sq: 1.05, by: -12, ml: -222, dl: 222, ma: -290, da: -290, qs: 22})],
  [6.32, c({gira: 300, sq: 1.04, by: -10, ml: -218, dl: 218, ma: -276, da: -276, ps: 18})], [6.62, c(v({gira: 86, sq: 0.94, by: 10, ml: -170, dl: 170, mf: 60, df: -50, pl: -50, ql: 50}))], [6.86, c(v({...LADO, incl: 2}))],
  // caminata (la hace marcha)
  [7.2, c(v(LADO))], [9.7, c(v(LADO))],
  // descubre la caja y la piensa
  [10.0, c(v({...LADO, incl: -7, sq: 1.04, ma: -226, da: -226, mf: 40, df: 40}))], [10.2, c(v({...LADO, gira: 56, incl: 2, sq: 0.98}))],
  [10.42, c(v({...LADO, gira: 50, incl: 5, ml: -34, mf: 178, ma: -262, dl: 96, df: 150, da: -176}))], [10.86, c(v({...LADO, gira: 50, incl: 6, ml: -34, mf: 178, ma: -266, dl: 96, df: 150, da: -176}))],
  // empuja: tres esfuerzos
  [11.14, c(v({...EMPUJA, incl: -3, mf: 140, df: 140}))], [11.32, c(v({...EMPUJA, incl: 12}))], [11.5, c(v({...EMPUJA, incl: 20, sq: 0.94, by: 10, pf: -92}))], [11.76, c(v({...EMPUJA, incl: 13}))],
  [12.0, c(v({...EMPUJA, incl: 23, sq: 0.92, by: 14, pf: -100}))], [12.3, c(v({...EMPUJA, incl: 14, pf: -70}))],
  // carga: agarra, puja, levanta, sostiene
  [12.62, c(v({...ALZA, sq: 0.78, by: 30, incl: 14, ma: -112, da: -150, mf: 158, df: 158}))], [12.86, c(v({...ALZA, sq: 0.76, by: 32, incl: 10, ma: -110, da: -150, mf: 158, df: 158}))],
  [13.12, c(v({...ALZA, sq: 0.84, by: 22, incl: -2, ma: -130, da: -160}))], [13.4, c(v({...ALZA, sq: 1.07, by: -6, incl: -11, ma: -206, da: -206}))], [13.62, c(v({...ALZA, sq: 0.95, by: 6, incl: -5, ma: -186, da: -186}))], [13.82, c(v({...ALZA, incl: -6, ma: -194, da: -194}))],
  [14.06, c(v({...ALZA, incl: -2, ma: -200, da: -186}))], [14.22, c(v({...ALZA, incl: -9, ma: -184, da: -204}))], [14.38, c(v({...ALZA, incl: -2, sq: 0.95, by: 6, ma: -186, da: -182}))],
  // sale el rayo: susto, suelta la caja
  [14.56, c(v({gira: 50, sq: 1.13, by: -16, incl: -13, ml: -214, mf: 60, ma: -350, dl: 214, df: 60, da: -350, alt: 34}))], [14.74, c(v({gira: 50, sq: 0.9, by: 14, incl: -8, ml: -204, mf: 40, ma: -300, dl: 204, df: 40, da: -300}))],
  [14.95, c(v({gira: 54, incl: -6, ml: -190, ma: -250, dl: 190, da: -250}))], [15.16, c(v({...LADO, gira: 74, incl: -12, sq: 0.9, by: 14, mf: -60, df: 90, ma: -240, da: -240}))],
  // carrera (marcha)
  [15.5, c(v(LADO))], [17.6, c(v(LADO))],
  // salto: prepara, impulso, despegue, punto alto, descenso
  [17.86, c(v({...LADO, sq: 0.78, by: 26, incl: 16, mf: -110, df: -110, ma: -190, da: -190, pf: 30, qf: -40}))], [17.98, c(v({...LADO, sq: 0.8, by: 24, incl: 10, mf: -80, df: -80, ma: -190, da: -190, pf: 10, qf: -60, qr: 30}))],
  [18.12, c(v({...LADO, gira: 62, sq: 1.2, by: 0, alt: 130, incl: 8, mf: -70, df: 130, ma: -210, da: -440, pf: -50, pr: 60, qf: -30, qr: 50}))],
  [18.44, c(v({...LADO, gira: 56, sq: 1.03, alt: 350, incl: 2, ml: -150, mf: -96, ma: -262, dl: 120, df: 150, da: -510, pf: -86, ps: 30, pr: 40, qf: 80, qs: 44, qr: -20}))],
  [18.62, c(v({...LADO, gira: 56, sq: 1.02, alt: 330, incl: -2, ml: -160, mf: -90, ma: -276, dl: 130, df: 150, da: -500, pf: -80, ps: 40, pr: 36, qf: 86, qs: 40, qr: -20}))],
  [18.9, c(v({...LADO, gira: 60, sq: 1.08, alt: 60, incl: -4, ml: -190, mf: -60, ma: -290, dl: 180, da: -330, pf: -20, ps: 10, pr: 10, qf: 60, qs: 0, qr: -20}))],
  // aterriza y resbala: sorprende, caída, impacto, dolor
  [18.98, c(v({...LADO, gira: 56, sq: 0.74, by: 32, incl: 8, ma: -170, da: -170, pf: -10, qf: 60}))], [19.1, c(v({gira: 48, sq: 0.94, by: 0, incl: -8, ml: -214, ma: -340, dl: 214, da: -290, pf: 0, qf: 110, qs: 60, qr: -40}))],
  [19.3, c(v({gira: 40, sq: 1.05, incl: -34, bx: -50, by: 6, alt: 46, ml: -214, ma: -400, dl: 214, da: -380, pf: 120, ps: 60, pr: -30, qf: 150, qs: 100, qr: -36}))],
  [19.5, c(v({...SENTADO, sq: 0.68, by: 60, incl: -12, bx: -22, ml: -214, dl: 214, ma: -120, da: -120, ps: 26, qs: 34}))], [19.66, c(v({...SENTADO, sq: 1.08, by: 34, alt: 16, incl: -6, bx: -22, ma: -190, da: -190, ps: 16, qs: 20}))], [19.82, c(v({...SENTADO, sq: 0.88, by: 56, incl: 2, bx: -22}))],
  [20.1, c(v({...SENTADO, incl: -4, bx: -22, dl: 118, df: 90, da: -452}))], [20.32, c(v({...SENTADO, incl: 4, bx: -22, dl: 104, df: 90, da: -456}))], [20.6, c(v({...SENTADO, incl: -3, bx: -22, dl: 118, df: 90, da: -448}))],
  // el rayo baja a sus manos
  [20.86, c(v({...SENTADO, gira: 0, incl: 0, bx: -22, sq: 1.02, ml: -66, mf: 176, ma: -150, dl: 66, df: 176, da: -150}))], [21.2, c(v({...SENTADO, gira: 0, incl: 3, bx: -22, sq: 0.97, ml: -66, mf: 176, ma: -146, dl: 66, df: 176, da: -146}))],
  // se levanta y aplaude
  [21.42, c(v({...SENTADO, gira: 4, incl: 9, sq: 0.84, by: 56, bx: -40}))], [21.62, c(v({gira: 6, sq: 0.8, by: 26, incl: 8, bx: -14, mf: 60, df: 60, ma: -170, da: -170}))], [21.82, c(v({sq: 1.08, by: -6, ml: -170, mf: 110, ma: -300, dl: 170, df: 110, da: -300}))],
  ...[22, 22.5, 23, 23.5].flatMap((t, i): Array<[number, Cuerpo]> => {
    const l = i % 2 ? 1 : -1;
    return [[t, c(v({sq: 0.93, by: 12, incl: l * 3, ml: -20, mf: 178, ma: -206, dl: 20, df: 178, da: -206, [l > 0 ? 'ps' : 'qs']: 0}))], [t + 0.25, c(v({sq: 1.03, by: -4, incl: l * 6, ml: -150, mf: 130, ma: -286, dl: 150, df: 130, da: -286, [l > 0 ? 'ps' : 'qs']: 26}))]];
  }),
  // celebración
  [23.9, c(v({sq: 0.76, by: 30, ml: -190, dl: 190, ma: -150, da: -150, mf: -20, df: -20}))], [24.0, c(v({sq: 0.84, by: 22, ml: -190, dl: 190, ma: -170, da: -170}))],
  [24.12, c(v({sq: 1.18, alt: 110, ml: -200, dl: 200, ma: -450, da: -450, pr: 40, qr: 40}))], [24.4, c(v({sq: 1.02, alt: 250, incl: -9, ml: -226, dl: 226, ma: -486, da: -486, pl: -128, ps: 46, ql: 128, qs: 46}))],
  [24.7, c(v({sq: 1.1, alt: 40, incl: 0, ml: -220, dl: 220, ma: -400, da: -400, pl: -84, ql: 84}))], [24.8, c(v({sq: 0.76, by: 32, ml: -200, dl: 200, ma: -200, da: -200}))], [24.98, c(v({sq: 1.05, by: -6}))], [25.12, c(v({}))],
  // cansancio: bosteza, se sienta, se acuesta
  [25.36, c(v({gira: 14, sq: 1.06, by: -6, incl: -6, dl: 60, df: 170, da: -330}))], [25.74, c(v({gira: 18, sq: 1.02, incl: -3, dl: 60, df: 170, da: -326}))], [26.0, c(v({gira: 24, sq: 0.84, by: 26, incl: 6, ma: -170, da: -170, mf: 50, df: 50}))],
  [26.22, c(v({...SENTADO, sq: 0.84, by: 58}))], [26.42, c(v({...SENTADO, sq: 0.97, incl: 3}))], [26.62, c(v({...SENTADO, incl: 14, sq: 0.9, gira: 40}))],
  [26.92, c(v({...DUERME, sq: 0.84}))], [27.12, c(v({...DUERME, sq: 1.05}))], [27.36, c(v(DUERME))], [DURA, c(v(DUERME))],
]);

type G = Partial<Cara>;
const k = (...p: G[]): Cara => Object.assign({}, FELIZ, ...p);
const DORMIDO: G = {lid: 0.92, cy: 96, bw: 30, bh: 3, bc: -0.35, bdy: -22};
const SUSTO: G = {lid: 0, ojo: 1.16, pup: 0.62, bw: 30, bh: 36, bc: 0, br: 1, bdy: 4};
const ESFUERZO: G = {lid: 0.36, ceja: 0.9, bw: 62, bh: 3, bc: -0.7, mx: 0.2};
const DOLOR: G = {lid: 0.5, ceja: -0.7, bw: 58, bh: 24, bc: -0.8};
const JUBILO: G = {lid: 0.08, baja: 0.12, bw: 96, bh: 66, bc: 1.05};
const GESTO = pista<Cara>([
  [0, k(DORMIDO)], [1.5, k(DORMIDO)], [1.66, k(DORMIDO, {lid: 0.4, mx: 0.4})], [1.84, k(DORMIDO, {lid: 0.3, mx: 0.8, my: -0.5})], [2.02, k(SUSTO)], [2.24, k(SUSTO, {mx: -0.9})], [2.5, k(SUSTO, {mx: 0.7, bh: 22})],
  [2.8, k({bw: 60, bh: 3, bc: 0.4, lid: 0.3})], [3.1, k({bw: 74, bh: 30, bc: 0.9})], [3.5, k()], [3.75, k({bh: 60, lid: 0.12, baja: 0.1})], [4.8, k({bh: 58, lid: 0.12, baja: 0.1})], [5.2, k()], [5.5, k({bw: 58, bh: 3, bc: 0.7, mx: -0.5})], [5.8, k({bh: 62, lid: 0.1})], [6.6, k({bh: 60, lid: 0.1})],
  [7, k()], [9.0, k()], [9.7, k({mx: 0.3})], [9.9, k(SUSTO, {ojo: 1.1, my: 0.2})], [10.15, k(SUSTO, {ojo: 1.06, my: 0.3, bh: 22})], [10.42, k({lid: 0.32, bw: 44, bh: 3, bc: -0.4, my: 0.4, mx: 0.2, ceja: 0.3})], [10.86, k({lid: 0.3, bw: 48, bh: 3, bc: 0.3, my: 0.4})],
  [11.14, k({bw: 70, bh: 26, bc: 0.8})], [11.4, k(ESFUERZO)], [12.4, k(ESFUERZO)], [12.62, k(ESFUERZO, {my: 0.7})], [13.2, k(ESFUERZO, {bw: 70})], [13.46, k({bw: 60, bh: 20, bc: 0.4})], [13.8, k({bh: 50, my: 0.6, mx: 0.2})], [14.38, k({lid: 0.1, bw: 40, bh: 16, bc: 0, br: 0.6, my: 0.8})],
  [14.54, k(SUSTO, {ojo: 1.22, bh: 46, my: -0.9})], [14.94, k(SUSTO, {my: -0.7, mx: 0.6})], [15.2, k({lid: 0.12, my: -0.4, bh: 46})], [15.5, k(JUBILO, {my: -0.35})], [17.8, k(JUBILO, {my: -0.5})], [18.1, k({bw: 70, bh: 30, my: -0.9, lid: 0.05})], [18.5, k(JUBILO, {my: -0.9})], [18.86, k(JUBILO)],
  [19.06, k(SUSTO, {ojo: 1.18})], [19.4, k(SUSTO, {ojo: 1.2, bw: 56, bh: 50, br: 0.5, bc: -0.5})], [19.6, k(DOLOR)], [20.5, k(DOLOR)], [20.74, k({lid: 0.18, bw: 34, bh: 14, bc: 0, br: 0.7, my: -0.9})], [20.92, k({lid: 0, pup: 1.3, bw: 60, bh: 22, bc: 0.7, my: 0.2, ojo: 1.08})], [21.2, k(JUBILO, {pup: 1.3, my: 0.2})],
  [21.6, k()], [21.9, k(JUBILO)], [24.9, k(JUBILO)], [25.12, k({lid: 0.4, bw: 60, bh: 16, bc: 0.4})], [25.4, k({lid: 0.7, bw: 44, bh: 58, bc: 0, br: 1})], [25.72, k({lid: 0.74, bw: 42, bh: 54, bc: 0, br: 1})], [25.98, k({lid: 0.55, bw: 44, bh: 3, bc: 0.2, ceja: -0.4})],
  [26.5, k({lid: 0.72, bw: 40, bh: 3, bc: 0, ceja: -0.4})], [26.92, k(DORMIDO, {lid: 0.8})], [27.2, k(DORMIDO)], [DURA, k(DORMIDO)],
]);
const enTramo = (t: number, l: number[][]) => l.some(([a, b]) => t >= a && t < b);
const ojosEn = (t: number): Ojos => enTramo(t, [[0, 1.58], [27.05, 99], [25.44, 25.7]]) ? 'cerrado' : enTramo(t, [[11.46, 11.68], [11.94, 12.26], [12.9, 13.36], [19.46, 19.9]]) ? 'aprieta' : enTramo(t, [[4.14, 4.64], [21.98, 22.16], [22.46, 22.66], [22.96, 23.16], [23.46, 23.66], [24.1, 24.74]]) ? 'arco' : 'normal';
const PARPADEOS = [2.72, 3.4, 5.06, 7.7, 9.2, 10.62, 13.72, 16.4, 21.36, 25.08];

/* ------------------------------------------------ marcha y recorrido */
const [CAMINA, PARA, CORRE, SALTA] = [6.9, 9.75, 15.3, 17.75];
const pesoM = (t: number) => (t < 12 ? suave((t - CAMINA) / 0.35) * (1 - suave((t - PARA + 0.2) / 0.35)) : suave((t - CORRE) / 0.3) * (1 - suave((t - SALTA) / 0.13)));
const fase = (t: number) => (t < 12 ? t - 7 : 2 * (t - 15.5));
const empuje = (t: number) => [11.42, 11.94].reduce((s, a) => s + (t > a && t < a + 0.3 ? 170 * Math.sin((Math.PI * (t - a)) / 0.3) : 0), 0);
const vuelo = (t: number) => (t > SALTA ? 1000 * suave((t - SALTA) / 0.13) * (1 - suave((t - 18.92) / 0.62)) : 0);
const PASO = 1 / 240;
const XS = (() => { const l = [0]; for (let i = 0; i < DURA / PASO + 2; i++) { const t = i * PASO; const r = t < 12 ? 0 : 1; l.push(l[i] + PASO * (pesoM(t) * (r ? 2 : 1) * zancada(r) * 0.94 + empuje(t) + vuelo(t))); } return l; })();
export const equis = (t: number) => { const q = cl(t, 0, DURA) / PASO; const i = Math.floor(q); return mezcla(XS[i], XS[i + 1] ?? XS[i], q - i); };
export const TOTAL = equis(DURA);

export function poseEn(t: number): Cuerpo {
  let p = CUERPO(cl(t, 0, DURA));
  p = marcha(p, fase(t), t < 12 ? 0 : 1, pesoM(t));
  // respiración: siempre; más honda dormido
  const honda = p.echa;
  p = {...p, sq: p.sq * (1 + (0.008 + 0.036 * honda) * Math.sin((TAU * t) / (honda > 0.5 ? 2 : 1.75) - 0.6))};
  // temblor de esfuerzo
  if (enTramo(t, [[11.42, 11.72], [11.92, 12.28], [12.84, 13.3]])) p = {...p, bx: p.bx + 3.5 * Math.sin(t * 95), by: p.by + 2 * Math.sin(t * 121)};
  return p;
}
const vivoEn = (() => { let v: ReturnType<typeof inercia> | null = null; return (t: number) => (v ??= inercia((q) => poseEn(q % DURA), equis, DURA))(t); })();
const cabezaEn = (t: number): P2 => { const p = poseEn(t); const [x, y] = deforma(p)(0, -440); return [x + equis(t), y - p.alt]; };
/** dónde estaba la cabeza hace un instante: de ahí sale el arrastre del pelo */
const arrastre = (t: number): P2 => { if (t < 0.09) return [0, 0]; const [a, b] = [cabezaEn(t), cabezaEn(t - 0.075)]; const lim = (q: number) => 14 * Math.tanh((q * 0.2) / 14); return [lim(b[0] - a[0]), lim(b[1] - a[1])]; };

/* ------------------------------------------------ caja y rayo */
const CX = equis(10) + 268;
const caja = pista<{x: number; y: number; r: number; s: number}>([
  [0, {x: 0, y: 0, r: 0, s: 1}], [12.86, {x: 0, y: 0, r: 0, s: 1}], [13.12, {x: -34, y: -22, r: -5, s: 1}], [13.4, {x: -60, y: -104, r: -9, s: 1}], [13.62, {x: -58, y: -82, r: -4, s: 1}], [13.82, {x: -58, y: -90, r: -5, s: 1}],
  [14.06, {x: -56, y: -94, r: 5, s: 1}], [14.22, {x: -58, y: -88, r: -10, s: 1}], [14.38, {x: -56, y: -84, r: 0, s: 0.86}], [14.5, {x: -50, y: -104, r: 4, s: 1.12}], [14.72, {x: -4, y: 0, r: 0, s: 0.84}], [14.86, {x: 6, y: -18, r: 3, s: 1.04}], [15, {x: 10, y: 0, r: 0, s: 1}], [DURA, {x: 10, y: 0, r: 0, s: 1}],
]);
const xCaja = (t: number) => CX + (equis(cl(t, 10, 13)) - equis(10)) + caja(t).x;
const RAYO = 'M14 -62L-34 8H-4L-16 62L36 -14H4L20 -62Z';
const dibujaCaja = (t: number) => {
  const q = caja(t);
  const abierta = t > 14.46;
  const tapa = abierta ? g(`translate(-88 -170) rotate(${n(-112 * suave((t - 14.46) / 0.14))}) translate(88 170)`, f('M-94 -170L-54 -206H132L94 -170Z', '#a25cff', 8)) : f('M-94 -170L-54 -206H132L94 -170Z', '#a25cff', 8);
  return g(`translate(0 ${n(q.y)}) rotate(${n(q.r)}) scale(${n(100 / Math.sqrt(q.s)) / 100} ${n(q.s * 100) / 100})`,
    (abierta ? f('M-94 -170L-54 -206H132L94 -170Z', '#2a0f55', 8) + f('M-60 -178L-40 -200H112L88 -178Z', C.amar, 0, `opacity="${n(cl(1.4 - (t - 14.5) * 1.6, 0.25, 1))}"`) : '') + tapa
    + f('M94 -170L132 -206V-40L94 0Z', '#5b23b0', 8) + f('M-94 -170H94V0H-94Z', '#8a3df0', 8) + f('M-94 -22H94V0H-94Z', INK, 0, 'opacity=".16"')
    + [[-76, -152], [76, -152], [-76, -18], [76, -18]].map(([x, y]) => ci(x, y, 6, INK)).join('') + g('translate(0 -86) scale(.92)', f(RAYO, C.amar, 7)));
};
/** el rayo: sale de la caja, lo tienta en la carrera, se deja alcanzar y al final se vuelve estrella */
const rayo = pista<{x: number; y: number; s: number; r: number}>([
  [14.46, {x: CX + 60, y: -200, s: 0.3, r: 0}], [14.62, {x: CX + 80, y: -600, s: 1.15, r: -14}], [14.95, {x: CX + 160, y: -540, s: 1, r: 10}], [15.2, {x: CX + 130, y: -560, s: 1, r: -8}],
  ...[15.5, 15.75, 16, 16.25, 16.5, 16.75, 17, 17.25, 17.5, 17.75].map((t, i): [number, {x: number; y: number; s: number; r: number}] => [t, {x: equis(t) + 330 - 22 * Math.cos(i), y: i % 2 ? -560 : -470, s: 1, r: i % 2 ? 14 : -8}]),
  [18.05, {x: equis(18.05) + 300, y: -720, s: 1, r: 10}], [18.44, {x: equis(18.44) + 262, y: -935, s: 1, r: -6}], [18.6, {x: equis(18.6) + 330, y: -960, s: 1.1, r: 16}], [19.0, {x: equis(20) + 230, y: -760, s: 1, r: -10}], [19.6, {x: equis(20) + 210, y: -640, s: 1, r: 8}], [20.1, {x: equis(20) + 190, y: -660, s: 1, r: -8}],
  [20.5, {x: equis(20) + 90, y: -600, s: 1, r: 8}], [20.86, {x: equis(20) - 20, y: -172, s: 0.82, r: 0}], [21.25, {x: equis(20) - 16, y: -166, s: 0.82, r: 5}], [21.5, {x: equis(20) + 120, y: -560, s: 1, r: -10}],
  [22, {x: equis(20) + 230, y: -640, s: 1, r: 10}], [22.5, {x: equis(20), y: -760, s: 1, r: -10}], [23, {x: equis(20) - 230, y: -640, s: 1, r: 10}], [23.5, {x: equis(20), y: -760, s: 1, r: -10}], [24, {x: equis(20) + 180, y: -680, s: 1, r: 8}], [24.4, {x: equis(20), y: -850, s: 1.25, r: 0}],
  [25, {x: equis(20) + 190, y: -700, s: 1, r: 10}], [26, {x: equis(20) + 230, y: -640, s: 0.95, r: -8}], [27.0, {x: equis(20) + 250, y: -680, s: 0.9, r: 6}], [27.5, {x: equis(20) + 330, y: -900, s: 0.5, r: 90}], [DURA, {x: equis(20) + 430, y: -1090, s: 0, r: 200}],
]);
const dibujaRayo = (t: number) => {
  if (t < 14.46) return '';
  const q = rayo(t);
  const cola = Array.from({length: 7}, (_, i) => { const a = t - 0.03 * (i + 1); return a < 14.5 ? null : rayo(a); }).filter(Boolean).map((a, i) => ci(a!.x, a!.y, (20 - i * 2.4) * a!.s, C.amar)).map((s, i) => `<g opacity="${n(0.42 - i * 0.05)}">${s}</g>`).join('');
  const cerr = ((t * 1.3) % 2) < 0.12;
  return cola + g(`translate(${n(q.x)} ${n(q.y)}) rotate(${n(q.r)}) scale(${n(q.s * 100) / 100})`, `<circle r="150" fill="url(#pbrillo)"/>` + f(RAYO, C.amar, 9) + (cerr ? raya('M-12 -4h9M10 -6h9', 5) : ci(-7, -5, 5.5, INK) + ci(13, -8, 5.5, INK)) + raya('M-2 6q7 7 13 -1', 4.5));
};

/* ------------------------------------------------ efectos del mapa: humo, líneas, golpes, zzz */
const nube = (x: number, y: number, edad: number, tam: number) => { if (edad < 0 || edad > 0.55) return ''; const u = edad / 0.55; return `<g opacity="${n((1 - u) * 10) / 10}">${[[0, 0, 1], [-30, 8, 0.7], [26, 10, 0.6]].map(([a, b, r]) => ci(x + a * (0.6 + u) * tam, y + b - u * 34 * tam, 24 * r * tam * (0.6 + 0.7 * Math.sqrt(u)), '#efe9ff', 0)).join('')}</g>`; };
const golpes = (x: number, y: number, edad: number, col: string, angs: number[], r0 = 60) => { if (edad < 0 || edad > 0.34) return ''; const u = edad / 0.34; return g(`translate(${n(x)} ${n(y)})`, angs.map((a) => { const [s, q] = [Math.sin((a * Math.PI) / 180), -Math.cos((a * Math.PI) / 180)]; const [r1, r2] = [r0 + 50 * Math.max(0, u - 0.35), r0 + 26 + 52 * Math.sqrt(u)]; return raya(`M${n(s * r1)} ${n(q * r1)}L${n(s * r2)} ${n(q * r2)}`, 13 * (1 - u * 0.7), col); }).join('')); };
const zetas = (t: number, x: number, y: number) => [0, 1, 2].map((i) => { const u = (((t + i * 0.667) % 2) + 2) % 2 / 2; const q = 26 + 40 * u; return `<g transform="translate(${n(x + 20 + 110 * u + 12 * Math.sin(u * 9))} ${n(y - 190 * u)}) rotate(${n(-12 + 18 * Math.sin(u * 7))})" opacity="${n(cl(Math.min(u * 6, (1 - u) * 3)) * 10) / 10}">${raya(`M${n(-q / 2)} ${n(-q / 2)}H${n(q / 2)}L${n(-q / 2)} ${n(q / 2)}H${n(q / 2)}`, 11 + 4 * u, '#fff')}</g>`; }).join('');
const estrellas = (t: number, x: number, y: number) => Array.from({length: 4}, (_, i) => { const a = t * 6 + (i * TAU) / 4; const at = Math.sin(a) < 0; return {at, s: g(`translate(${n(x + 135 * Math.cos(a))} ${n(y + 30 * Math.sin(a))}) rotate(${n(t * 160)}) scale(${at ? 0.8 : 1.05})`, f('M0 -24L7 -8L24 -7L11 4L15 21L0 12L-15 21L-11 4L-24 -7L-7 -8Z', C.amar, 6))}; });

/* ------------------------------------------------ mundo que se repite: al final del recorrido vuelve a verse igual */
export const PISO = 1385;
const HOR = 1165;
const repite = (cam: number, L: number, factor: number, veces: number, dibuja: (i: number, x: number) => string, cada: number) => {
  const W = (L * factor) / veces;
  const m = Math.max(1, Math.round(W / cada));
  const paso = W / m;
  const x0 = cam * factor;
  let s = '';
  for (let i = Math.floor((x0 - 900) / paso); i <= Math.ceil((x0 + 900) / paso); i++) s += g(`translate(${n(i * paso - x0)} 0)`, dibuja(((i % m) + m) % m, i));
  return s;
};
const pino = (h: number, col: string) => f(`M0 ${-h}L${n(h * 0.24)} ${n(-h * 0.5)}H${n(h * 0.13)}L${n(h * 0.33)} ${n(-h * 0.1)}H${n(h * 0.05)}V0H${n(-h * 0.05)}V${n(-h * 0.1)}H${n(-h * 0.33)}L${n(-h * 0.13)} ${n(-h * 0.5)}H${n(-h * 0.24)}Z`, col);
const hongo = (h: number, a: string, b: string, luz: number) => `<circle cy="${n(-h * 0.8)}" r="${n(h * (1.5 + 0.25 * luz))}" fill="url(#phongo)" opacity="${n(0.5 + 0.4 * luz)}"/>` + f(`M${n(-h * 0.13)} 0Q${n(-h * 0.06)} ${n(-h * 0.4)} ${n(-h * 0.12)} ${n(-h * 0.7)}H${n(h * 0.12)}Q${n(h * 0.06)} ${n(-h * 0.4)} ${n(h * 0.13)} 0Z`, '#e9dcff', 6) + f(`M${n(-h * 0.5)} ${n(-h * 0.64)}Q${n(-h * 0.42)} ${n(-h * 1.05)} 0 ${n(-h * 1.05)}Q${n(h * 0.42)} ${n(-h * 1.05)} ${n(h * 0.5)} ${n(-h * 0.64)}Q0 ${n(-h * 0.52)} ${n(-h * 0.5)} ${n(-h * 0.64)}Z`, a, 6) + ci(-h * 0.2, -h * 0.8, h * 0.07, b) + ci(h * 0.12, -h * 0.9, h * 0.06, b) + ci(h * 0.28, -h * 0.72, h * 0.05, b);
export const fondo = (t: number, cam: number, late: number, L = TOTAL) => {
  const cielo = `<rect x="-900" y="-900" width="1800" height="2900" fill="url(#pcielo)"/>` + Array.from({length: 70}, (_, i) => ci(-760 + 1520 * azar(i), -500 + 1500 * azar(i + 90), 1.6 + 2.6 * azar(i + 40), '#fff')).map((s, i) => `<g opacity="${n((0.35 + 0.5 * Math.abs(Math.sin(t * (TAU / 14) * (1 + (i % 4)) + i))) * 10) / 10}">${s}</g>`).join('')
    + `<circle cx="250" cy="560" r="330" fill="url(#pluna)"/>` + ci(250, 560, 118, '#fff1d6') + ci(212, 530, 20, '#ecd9b8') + ci(286, 592, 28, '#ecd9b8') + ci(276, 510, 11, '#ecd9b8');
  const lejos = repite(cam, L, 0.07, 1, (i) => f(`M-320 ${HOR + 40}L${n(-60 + 60 * azar(i))} ${n(HOR - 190 - 130 * azar(i + 3))}L330 ${HOR + 40}Z`, '#3a1f86'), 300);
  const medio = repite(cam, L, 0.2, 1, (i) => el(0, HOR + 70, 330, 130 + 70 * azar(i + 8), '#2c1670') + g(`translate(${n(-80 + 160 * azar(i))} ${HOR - 40})`, pino(170 + 90 * azar(i + 5), '#2c1670')), 330);
  const cerca = repite(cam, L, 0.45, 1, (i) => g(`translate(0 ${HOR + 16})`, i % 3 === 1 ? hongo(150 + 90 * azar(i + 2), i % 2 ? C.rosa : C.nar, C.crema, late) : pino(330 + 190 * azar(i + 7), '#1f0f55')), 300);
  const suelo = `<rect x="-900" y="${HOR}" width="1800" height="1400" fill="url(#psuelo)"/>` + raya(`M-900 ${HOR}H900`, 6, '#8a55ff');
  const manchas = [[HOR + 60, 0.66, 0.5, 340], [HOR + 135, 0.84, 0.75, 420], [PISO + 90, 1.16, 1.2, 520], [PISO + 230, 1.4, 1.7, 700]].map(([y, fa, tam, cada], j) => repite(cam, L, fa, 1, (i) => g(`translate(${n(120 * azar(i + j * 9))} ${y}) scale(${tam})`, i % 2 ? el(0, 0, 78, 13, '#5a2fc0') + el(40, 16, 34, 7, '#5a2fc0') : raya('M-22 0Q-26 -20 -36 -32M-6 0Q-6 -26 -10 -42M10 0Q14 -22 24 -36', 9, j % 2 ? '#19c9b4' : '#8a55ff')), cada)).join('');
  return {cielo, resto: lejos + medio + cerca + suelo + manchas};
};
export const frente = (cam: number, L = TOTAL) => repite(cam, L, 1.9, 1, (i) => i % 2 ? '' : g(`translate(0 2190) scale(${n(2 + 0.9 * azar(i))})`, f('M-70 10Q-90 -60 -150 -100Q-70 -80 -40 10ZM-34 10Q-40 -90 -70 -165Q0 -90 -2 10ZM4 10Q12 -80 62 -150Q50 -70 36 10ZM42 10Q70 -50 140 -82Q100 -40 78 10Z', '#0d0628')), 760);

/* ------------------------------------------------ cámara y letrero */
const CAMARA = pista<{z: number; dx: number; dy: number}>([
  [0, {z: 1.42, dx: 40, dy: 120}], [1.6, {z: 1.5, dx: 50, dy: 130}], [2.05, {z: 1.3, dx: 10, dy: 60}], [3.2, {z: 1.24, dx: 0, dy: 20}], [4.7, {z: 1.32, dx: 10, dy: 30}], [5.5, {z: 1.2, dx: 0, dy: 10}], [6.8, {z: 1.16, dx: 30, dy: 0}], [8.4, {z: 1.1, dx: 90, dy: 0}], [9.7, {z: 1.12, dx: 130, dy: 0}],
  [10.5, {z: 1.24, dx: 120, dy: 20}], [11.5, {z: 1.18, dx: 130, dy: 20}], [12.9, {z: 1.3, dx: 120, dy: 40}], [14.4, {z: 1.24, dx: 100, dy: 10}], [14.6, {z: 1.04, dx: 90, dy: -50}], [15.3, {z: 1, dx: 110, dy: -40}], [16.2, {z: 0.92, dx: 130, dy: -20}], [17.7, {z: 0.92, dx: 120, dy: -20}], [18.4, {z: 0.88, dx: 90, dy: 10}], [19.2, {z: 0.98, dx: 20, dy: 0}],
  [19.6, {z: 1.2, dx: -20, dy: 40}], [20.6, {z: 1.26, dx: 0, dy: 20}], [21.2, {z: 1.4, dx: -30, dy: 60}], [22, {z: 1.12, dx: 0, dy: -20}], [23.6, {z: 1.08, dx: 0, dy: -30}], [24.4, {z: 0.96, dx: 0, dy: 30}], [25.4, {z: 1.2, dx: 0, dy: 0}], [26.4, {z: 1.24, dx: 20, dy: 40}], [27.4, {z: 1.38, dx: 38, dy: 112}], [DURA, {z: 1.42, dx: 40, dy: 120}],
]);
/** la cámara sigue con un poco de retraso */
const seguimiento = (t: number) => { let s = 0; for (let i = 0; i < 8; i++) s += equis(t - 0.03 * i); return s / 8; };
const ACCIONES: Array<[number, string, Array<[number, string]>]> = [
  [0, 'DORMIR', [[0, 'Dormido'], [1, 'Respirar']]], [1.55, 'SORPRESA', [[1.55, 'Descubre'], [2, 'Máxima'], [2.45, 'Mantiene']]], [2.7, 'REPOSO', [[2.7, 'Subida'], [3.05, 'Neutro']]],
  [3.42, 'SALUDAR', [[3.42, 'Levanta mano'], [3.8, 'Saluda'], [4.8, 'Baja']]], [5.25, 'GIRO', [[5.25, 'Frente'], [5.72, 'Lado'], [5.95, 'Espalda'], [6.25, 'Lado'], [6.45, 'Frente']]],
  [6.9, 'CAMINATA', []], [9.8, 'SORPRESA', [[9.8, 'Descubre'], [10.1, 'Mantiene']]], [10.3, 'PENSANDO', [[10.3, 'Duda']]], [11, 'EMPUJAR', [[11, 'Preparar'], [11.25, 'Empuja'], [11.42, 'Fuerza'], [11.75, 'Mantiene'], [11.94, 'Esfuerzo'], [12.28, 'Relaja']]],
  [12.45, 'CARGAR', [[12.45, 'Agarrar'], [12.84, 'Esfuerzo'], [13.2, 'Levantar'], [13.6, 'Sostener'], [13.95, 'Estabilizar']]], [14.46, 'SORPRESA', [[14.46, 'Máxima'], [14.8, 'Mantiene']]], [15.2, 'CARRERA', []],
  [17.75, 'SALTO', [[17.75, 'Preparar'], [17.9, 'Impulso'], [18.02, 'Despegue'], [18.18, 'Ascenso'], [18.36, 'Punto alto'], [18.64, 'Descenso'], [18.92, 'Aterrizaje']]], [19.04, 'CAÍDA', [[19.04, 'Sorprende'], [19.2, 'Caída'], [19.46, 'Impacto'], [19.84, 'Dolor'], [20.7, 'Recupera'], [21.3, 'Levantando']]],
  [21.8, 'APLAUDIR', []], [23.8, 'CELEBRACIÓN', [[23.8, 'Preparar'], [24.05, 'Punto alto'], [24.7, 'Aterrizaje']]], [25.2, 'CANSADO', [[25.2, 'Bostezo']]], [25.95, 'DORMIR', [[25.95, 'Sentar'], [26.6, 'Acostarse'], [27.1, 'Dormido']]],
];
const CICLOS: Record<string, string[]> = {CAMINATA: ['Contacto', 'Paso', 'Subida', 'Paso', 'Contacto', 'Paso', 'Subida', 'Paso'], CARRERA: ['Contacto', 'Impulso', 'Vuelo', 'Aterrizaje', 'Contacto', 'Impulso', 'Vuelo', 'Aterrizaje']};
const letrero = (t: number) => {
  const i = ACCIONES.reduce((a, q, j) => (t >= q[0] ? j : a), 0);
  const [t0, nom, claves] = ACCIONES[i];
  const ciclo = CICLOS[nom];
  const cual = ciclo ? Math.floor((((fase(t) % 1) + 1) % 1) * 8) : nom === 'APLAUDIR' ? (Math.floor((t - 21.9) / 0.25) & 1) : claves.reduce((a, q, j) => (t >= q[0] ? j : a), 0);
  const lista = ciclo ?? (nom === 'APLAUDIR' ? ['Aplauso', 'Separar'] : claves.map((q) => q[1]));
  const e = t < 0.2 || (t0 === 25.95) ? 1 : 1 + 0.12 * Math.max(0, 1 - (t - t0) / 0.16);
  const w = nom.length * 41 + 96;
  const m = lista.length;
  return g(`translate(540 292) scale(${n(e * 100) / 100})`, `<rect x="${n(-w / 2)}" y="-46" width="${n(w)}" height="92" rx="46" fill="${C.lima}" stroke="${INK}" stroke-width="8"/><text y="19" text-anchor="middle" font-family="Unbounded" font-weight="800" font-size="50" fill="${INK}">${nom}</text>`)
    + `<text x="540" y="392" text-anchor="middle" font-family="Inter" font-weight="700" font-size="40" fill="#fff" stroke="${INK}" stroke-width="9" paint-order="stroke">${lista[Math.max(0, cual)] ?? ''}</text>`
    + lista.map((_, j) => ci(540 + (j - (m - 1) / 2) * 34, 424, j === cual ? 10 : 6.5, j === cual ? C.lima : '#8f7bd6')).join('');
};

export const DEFS = `<defs><linearGradient id="pcielo" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${HOR}"><stop offset="0" stop-color="#150a35"/><stop offset=".62" stop-color="#3a1a8c"/><stop offset="1" stop-color="#b13bb8"/></linearGradient><linearGradient id="psuelo" gradientUnits="userSpaceOnUse" x1="0" y1="${HOR}" x2="0" y2="1950"><stop offset="0" stop-color="#4a25a8"/><stop offset=".45" stop-color="#33178a"/><stop offset="1" stop-color="#170a40"/></linearGradient><radialGradient id="pluna"><stop offset="0" stop-color="#ffd9a8" stop-opacity=".5"/><stop offset="1" stop-color="#ffd9a8" stop-opacity="0"/></radialGradient><radialGradient id="phongo"><stop offset="0" stop-color="#ff4fa3" stop-opacity=".7"/><stop offset="1" stop-color="#ff4fa3" stop-opacity="0"/></radialGradient><radialGradient id="pbrillo"><stop offset="0" stop-color="#ffe98a" stop-opacity=".75"/><stop offset="1" stop-color="#ffd23e" stop-opacity="0"/></radialGradient></defs>`;

export function drawPeludo(l: PeludoProps, t0: number, id = 'pel') {
  const t = ((t0 % DURA) + DURA) % DURA;
  const p = poseEn(t);
  const cam = CAMARA(t);
  const x = equis(t);
  const seg = seguimiento(t);
  const cx = seg + cam.dx;
  const ar = arrastre(t);
  const late = Math.pow(1 - ((t * 2) % 1), 2);
  let cara = GESTO(t);
  const pa = PARPADEOS.find((a) => t >= a && t < a + 0.2);
  if (pa) cara = {...cara, lid: mezcla(cara.lid, 1, Math.sin((Math.PI * (t - pa)) / 0.2))};
  const rayoX = t > 14.6 && t < 27 ? rayo(t).x - x : null;
  if (rayoX !== null && t > 21.4 && t < 25) cara = {...cara, mx: cl(rayoX / 260, -1, 1), my: -0.6};
  const manos: Mano2 | undefined = enTramo(t, [[10.36, 10.95], [15.4, 17.8]]) ? 'puño' : undefined;
  const conCaja = t > 11 && t < 14.52;
  const cajaX = xCaja(t);
  const visible = cajaX > cx - 900 && cajaX < cx + 900;
  const [hx, hy] = deforma(p)(0, -545);
  const est = t > 19.6 && t < 20.72 ? estrellas(t, hx, hy + 8) : [];
  const sac = 16 * Math.exp(-(t - 19.48) * 7) * (t > 19.48 ? 1 : 0) + 9 * Math.exp(-(t - 14.72) * 9) * (t > 14.72 ? 1 : 0) + 8 * Math.exp(-(t - 24.78) * 8) * (t > 24.78 ? 1 : 0);
  const sombra = (sx: number, w: number, alto: number) => `<ellipse cx="${n(sx)}" cy="4" rx="${n(w * (1 - alto * 0.0011))}" ry="${n(24 * (1 - alto * 0.0011))}" fill="#0d0628" opacity="${n(0.62 - alto * 0.0008)}"/>`;
  const contactos = Array.from({length: 13}, (_, i) => 15.5 + i * 0.25).filter((a) => a < 17.8);
  const humo = contactos.map((a) => nube(equis(a) - 70, -8, t - a, 1)).join('') + nube(equis(18.95) - 60, -6, t - 18.95, 1.3) + nube(equis(18.95) + 90, -6, t - 18.95, 1.1) + nube(equis(19.5) - 210, -8, t - 19.48, 1.7) + nube(equis(19.5) + 110, -8, t - 19.48, 1.5) + nube(xCaja(15) - 120, -6, t - 14.72, 1.2) + nube(xCaja(15) + 120, -6, t - 14.72, 1.2) + nube(x - 150, -6, t - 24.79, 1.2) + nube(x + 150, -6, t - 24.79, 1.2) + nube(x - 140, -8, t - 11.5, 0.8) + nube(x - 140, -8, t - 12.0, 0.9) + nube(x + 150, -350, t - 25.76, 0.7);
  const mundoC = fondo(t, cx, late);
  const cabX = x + hx;
  const encima = golpes(cabX, hy, t - 2.0, C.amar, [-50, -18, 18, 50], 66) + golpes(x + 250, -480, t - 3.72, C.amar, [30, 60, 90], 40) + golpes(cabX, hy, t - 9.92, C.amar, [10, 38, 66], 66)
    + golpes(cabX, hy, t - 11.5, '#fff', [-60, -30, 30, 60], 66) + golpes(cabX, hy, t - 12.0, '#fff', [-60, -30, 30, 60], 66) + golpes(cabX, hy, t - 12.95, '#fff', [-50, -20, 20, 50], 66)
    + golpes(xCaja(14.5) + 20, -300, t - 14.48, C.amar, [-70, -42, -14, 14, 42, 70], 60) + [22, 22.5, 23, 23.5].map((a) => golpes(x, -230, t - a, C.amar, [-120, -90, -60, 60, 90, 120], 130)).join('') + golpes(x, -560 - p.alt, t - 24.3, C.amar, [-80, -50, -20, 20, 50, 80], 90);
  const veloz = pesoM(t) * (t > 15 && t < 18 ? 1 : 0) + (t > 17.8 && t < 18.5 ? 0.7 : 0);
  const lineas = veloz > 0.1 ? Array.from({length: 7}, (_, i) => { const u = (t * 2.7 + azar(i + 3)) % 1; const y = -90 - 440 * azar(i + 12) - p.alt; const la = 90 + 120 * azar(i); const a = x - 190 - 260 * u; return `<g opacity="${n(veloz * Math.sin(Math.PI * u) * 8) / 10}">${raya(`M${n(a)} ${n(y)}H${n(a - la)}`, 8, '#fff')}</g>`; }).join('') : '';
  const z = cam.z;
  const cuerpo = peludo(`${id}p`, p, cara, {t, ojos: ojosEn(t), arrastre: ar, vivo: vivoEn(t), juntas: suave((t - 21.7) / 0.2) * (1 - suave((t - 23.65) / 0.2)), manoI: manos, manoD: manos, bulto: conCaja ? g(`translate(${n(cajaX - x)} 0)`, dibujaCaja(t)) : ''});
  const mundo = (s: string) => g(`translate(${n(-cx)} ${PISO})`, s);
  // el fondo se acerca menos que el personaje: da profundidad
  const zoom = (k0: number, s: string) => { const q = 1 + (z - 1) * k0; return g(`translate(${n(540 + sac * Math.sin(t * 90))} ${n(PISO + sac * Math.cos(t * 77) + cam.dy * k0)}) scale(${n(q * 1000) / 1000}) translate(0 ${-PISO})`, s); };
  return DEFS
    + zoom(0.25, mundoC.cielo) + zoom(1, mundoC.resto + mundo(
      (visible && t > 7 ? sombra(cajaX + 14, 150, -caja(t).y) : '') + sombra(x + p.bx * 0.8 + 6, 200 + 60 * p.echa, p.alt)
      + (visible && t > 7 && !conCaja ? g(`translate(${n(cajaX)} 0)`, dibujaCaja(t)) : '') + humo + lineas + g(`translate(${n(x)} 0)`, est.filter((q) => q.at).map((q) => q.s).join('') + cuerpo + est.filter((q) => !q.at).map((q) => q.s).join(''))
      + dibujaRayo(t) + encima
      + `<g opacity="${n(cl(t < 5 ? (1.55 - t) * 4 : (t - 27.1) * 3) * 10) / 10}">${t < 1.6 || t > 27 ? zetas(t, x + 150, -330) : ''}</g>`) + frente(cx))
    + (l.letrero === false ? '' : letrero(t));
}
