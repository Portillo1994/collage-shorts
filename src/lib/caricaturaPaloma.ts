/**
 * El tlacuache y la paloma de seguridad: «¿Estás en la lista?». 20 s a 120 BPM, misma receta que caricatura.ts.
 * Paloma = recortes de public/assets/elenco/paloma; la cabeza va debajo del cuello de la camisa y el pico encima (scripts/pico-lamina.py).
 */
import P from './paloma.json';
import {ATRAS, BOCA, CAB, D, E, EC, F, PIES, PISO, abre, cieloYcasas, cl, cuerpo, g, golpe, imagen, lugar, luz, mezcla, n, ojos, pared, parpadea, piso, pol, puerta, rect, suave, ultimo, type Dato, type Src} from './caricatura';

const Q = P as unknown as Record<string, Dato>;
export const DURA_P = 20;
const PUERTA = 14.75;
const DROP = 15;
/** corte a la paloma sola */
const SOLA = 16.5;

/* ------------------------------------------------ tlacuache: llega, se va y regresa */
const XT = 900;
const LLEGA = 2;
const SEVA = 9;
const FRENA = 9.625;
const lejos = XT - (lugar(0.875) - lugar(0.25));
const alisa = (f: (t: number) => number, t: number) => { let s = 0; for (let k = -3; k <= 3; k++) s += f(t + k * 0.025); return s / 7; };
/** [x, vuelta de la caminata o −1 si está parado, hacia dónde mira] */
const tlacEn = (t: number): [number, number, number] => {
  if (t < LLEGA) return [XT + alisa((u) => lugar(Math.min(u, LLEGA) + 0.375), t) - lugar(LLEGA + 0.375), t + 0.375, 1];
  if (t < SEVA) return [XT, -1, t >= 7.69 ? -1 : 1];
  if (t < FRENA) return [XT - (alisa((u) => lugar(cl(u, SEVA, FRENA) - SEVA + 0.25), t) - lugar(0.25)), t - SEVA + 0.25, -1];
  if (t < DROP) return [lejos, -1, t >= 12.68 ? 1 : -1];
  return [lejos + alisa((u) => lugar(Math.max(u, DROP) - DROP + 0.25), t) - lugar(0.25), t - DROP + 0.25, 1];
};
const POSE_T: [number, string][] = [[LLEGA, 'habla'], [3.9, 'explica'], [6.35, 'habla'], [7.69, 'senala'], [FRENA, 'habla'], [12.68, 'habla'], [14.02, 'explica']];
/** la voz ya grabada, partida en tres: [en qué segundo entra, desde, hasta (de la toma)] */
const TOMA: [number, number, number][] = [[3.95, 0.05, 2.0], [7.75, 2.38, 3.75], [12.95, 4.38, 6.27]];
const bocaT = (t: number) => {
  const v = TOMA.find((q) => t >= q[0] && t < q[0] + q[2] - q[1] + (q[2] > 6 ? 0.4 : 0));
  return v ? ultimo([[0, 'MBP'], ...BOCA], t - v[0] + v[1])[1] : 'MBP';
};
const tlac = (t0: number, id: string, src: Src) => {
  const t = Math.floor(t0 * 15 + 1e-6) / 15;
  const [, q, lado] = tlacEn(t0);
  if (q >= 0) {
    const i = Math.floor(q * 8 + 1e-6) % 8;
    const d = D[`camina-${i + 1}`];
    return g(`scale(${lado} 1)`, cuerpo(CAB[i], 1013, EC, 1, 0, imagen(src, `tlacuache/camina-${i + 1}`, d) + ojos(d, `${id}o`, [0, 0], parpadea(t, 3))));
  }
  const [desde, pose] = ultimo(POSE_T, t0);
  const sig = POSE_T.find((k) => k[0] > t0);
  const inclina = sig ? suave(1 - (sig[0] - t0) / 0.12) * 2.2 : 0;
  const b = bocaT(t0);
  const [d, c] = [D[pose], D[`boca-${b}`]];
  const [a, z] = [d.ancla!, c.ancla!];
  // al oír «tú eres el DJ» primero mira hacia atrás y luego voltea completo
  const mira = t > 12.42 && t < 12.68 ? -30 : 0;
  const cierra = (t > 5.6 && t < 5.72) || (t > 9.9 && t < 10.02) || (t > 11.2 && t < 11.32) || (t > 12.67 && t < 12.78) || (t > 13.65 && t < 13.78) ? 1 : 0;
  const cabeceo = b === 'A' || b === 'O' ? -3 : b === 'MBP' || b === 'sonrisa' ? 0 : -1.5;
  return g(`scale(${lado} 1)`, cuerpo(PIES[pose], 1043, E, golpe(t0 - desde, 0.8) * (1 + 0.006 * Math.sin(t * 2.6)), inclina, imagen(src, `tlacuache/${pose}-cuerpo`, d)
    + g(`translate(${n(a[0] - z[0])} ${n(a[1] - z[1] + cabeceo)})`, imagen(src, `tlacuache/boca-${b}`, c) + ojos(c, `${id}b`, [mira, 0], cierra))));
};
/** ya adentro, por el vano */
const bailaAdentro = (t0: number, src: Src) => {
  const k = Math.floor((t0 - DROP) * 2 + 1e-6);
  const pose = `baila-${[1, 2, 3, 4][((k % 4) + 4) % 4]}`;
  return g('translate(58 0)', cuerpo(PIES[pose], 1043, 0.52, golpe(t0 - DROP - k / 2, 1.25), 0, imagen(src, `tlacuache/${pose}`, D[pose])));
};

/* ------------------------------------------------ paloma */
const EP = 0.82;
const XPAL = 1430;
const PARA = 2.25;
/** centro de la cabeza en cada cuadro de la caminata y avance del pie apoyado (medidos en la lámina) */
const CABP = [403, 410, 400, 426, 438, 455, 400, 427];
const PASOSP = [65, 35, 71, 22, 71, 36, 79, 12].map((q) => q * 2 * EP);
const VP = PASOSP.reduce((a, b) => a + b, 0);
const lugarP = (q: number) => {
  const u = q * 8 - 0.5;
  const i = Math.floor(u);
  const j = ((i % 8) + 8) % 8;
  return ((i - j) / 8) * VP + PASOSP.slice(0, j).reduce((a, b) => a + b, 0) + PASOSP[j] * (u - i);
};
const palX = (t: number) => XPAL + lugarP(PARA + 0.625) - alisa((u) => lugarP(Math.min(u, PARA) + 0.625), t);
const PIESP: Record<string, number> = {guardia: 447, lista: 429, alto: 385, pasa: 462, 'baila-1': 430, 'baila-2': 436, 'baila-3': 434, 'baila-4': 440};
const POSE_P: [number, string][] = [[PARA, 'lista'], [6.2, 'alto'], [7.8, 'guardia'], [9.38, 'alto'], [10.38, 'lista'], [14.45, 'pasa'], [SOLA, 'guardia'], [17.5, 'baila-1'], [18, 'baila-2'], [18.5, 'baila-3'], [19, 'baila-4'], [19.5, 'guardia']];
/** cuándo entra cada línea y su boca por sílaba */
export const LINEA_P = [2.42, 6.3, 9.45];
const BOCA_P: [number, string][][] = [
  [[0, 'EI'], [0.25, 'A'], [0.42, 'EI'], [0.64, 'L'], [0.72, 'A'], [0.85, 'L'], [0.92, 'EI'], [1.2, 'L'], [1.27, 'A'], [1.42, 'MBP']],
  [[0, 'EI'], [0.2, 'O'], [0.42, 'L'], [0.53, 'O'], [0.66, 'EI'], [0.76, 'A'], [0.86, 'EI'], [0.94, 'L'], [1.03, 'EI'], [1.15, 'L'], [1.2, 'A'], [1.32, 'MBP']],
  [[0, 'EI'], [0.15, 'MBP'], [0.22, 'EI'], [0.4, 'L'], [0.48, 'A'], [0.7, 'MBP'], [1.04, 'A'], [1.16, 'EI'], [1.32, 'L'], [1.38, 'EI'], [1.82, 'L'], [1.88, 'U'], [2.05, 'EI'], [2.3, 'EI'], [2.42, 'L'], [2.6, 'EI'], [2.73, 'L'], [2.8, 'EI'], [3.02, 'MBP']],
];
const bocaP = (t: number) => {
  for (let k = LINEA_P.length - 1; k >= 0; k--) if (t >= LINEA_P[k]) return ultimo([[-1, 'MBP'], ...BOCA_P[k]], t - LINEA_P[k])[1];
  return 'MBP';
};
const palomaMira = (t: number): [number, number] => {
  if ((t > 2.5 && t < 3.2) || (t > 5.72 && t < 6.2) || (t > 10.42 && t < 11.4)) return [-6, 26];   // lee la lista
  if (t > SOLA + 0.1 && t < 16.95) return [0, 0];
  if (t >= 16.95 && t < 17.4) return [-52, 2];   // voltea a ver si alguien la mira
  return [0, 0];
};
const paloma = (t0: number, id: string, src: Src) => {
  const t = Math.floor(t0 * 15 + 1e-6) / 15;
  if (t0 < PARA) {
    const i = Math.floor((t0 + 0.625) * 8 + 1e-6) % 8;
    const d = Q[`camina-${i + 1}`];
    return cuerpo(CABP[i], 1020, EP * 1.015, 1, 0, imagen(src, `paloma/camina-${i + 1}`, d));
  }
  const [desde, pose] = ultimo(POSE_P, t0);
  const d = Q[pose];
  const baila = pose.startsWith('baila');
  const sig = POSE_P.find((k) => k[0] > t0);
  const inclina = sig && !baila && t0 < SOLA ? suave(1 - (sig[0] - t0) / 0.12) * 1.8 : 0;
  // cuando suena la fiesta y todavía se aguanta, el cuerpo ya le traiciona con el bombo
  const pica = t0 >= DROP && !baila ? 0.022 * Math.pow(1 - ((t0 * 2) % 1), 3) : 0;
  const sy = golpe(t0 - desde, baila ? 1.1 : 0.7) * (1 + 0.005 * Math.sin(t * 2.1 + 1) - pica);
  const cierra = (t > 3.9 && t < 4.02) || (t > 5.6 && t < 5.72) || (t > 8.3 && t < 8.42) || (t > 11.3 && t < 11.42) || (t > 13.3 && t < 13.42) || (t > 16.85 && t < 16.95) || (t > 19.65 && t < 19.78) ? 1 : 0;
  if (!d.ancla) return cuerpo(PIESP[pose], 1024, EP, sy, inclina, imagen(src, `paloma/${pose}`, d));
  const b = bocaP(t0);
  const c = Q[`boca-${b}`];
  const en = `translate(${n(d.ancla[0] - c.ancla![0])} ${n(d.ancla[1] - c.ancla![1])})`;
  return cuerpo(PIESP[pose], 1024, EP, sy, inclina, g(en, imagen(src, `paloma/boca-${b}`, c) + ojos(c, `${id}p`, palomaMira(t), cierra)) + imagen(src, `paloma/${pose}-cuerpo`, d) + g(en, imagen(src, `paloma/pico-${b}`, c)));
};

/* ------------------------------------------------ la fila, atrás */
const FILA: [string, number, number][] = [['veterano', -300, 0.75], ['alpaca', 130, 0.74], ['turista', 560, 0.73]];
const fila = (t0: number, src: Src, id: string) => FILA.map(([q, x, e], k) => {
  const t = Math.floor(t0 * 15 + 1e-6) / 15;
  const d = F[q];
  const b = (t0 * 2 + k * 0.08) % 1;
  const sy = t0 >= DROP ? 1 - 0.035 * Math.pow(1 - b, 3) + 0.02 * Math.sin(b * Math.PI) : 1 + 0.007 * Math.sin(t * (2 + k * 0.3) + k * 2);
  const mira = cl((tlacEn(t0)[0] - x) / 26, -9, 9);
  return g(`translate(${x} ${ATRAS})`, `<ellipse cx="0" cy="2" rx="${n(d.w * e * 0.36)}" ry="15" fill="#120d24" opacity=".5"/>` + cuerpo(d.w / 2, d.h - 3, e, sy, 0, imagen(src, q, d) + ojos(d, `${id}${q}`, [mira, 0], parpadea(t, k + 20))));
}).join('');

/* ------------------------------------------------ cámara: [desde, cuánto tarda, x, y, zoom] */
const XPU = 1880;
const TOMAS: [number, number, number, number, number][] = [
  [1.0, 0.95, 1185, 1120, 1.0], [2.3, 0.6, 1190, 1060, 1.03], [3.85, 0.45, 1055, 1010, 1.18], [5.6, 0.5, 1235, 1020, 1.08], [7.65, 0.5, 1130, 1040, 1.06],
  [8.95, 0.4, 1040, 1100, 1.0], [9.36, 0.35, 1290, 1050, 1.08], [10.3, 0.6, 1330, 1010, 1.22], [12.2, 0.4, lejos + 60, 1010, 1.2], [13.9, 0.5, lejos + 40, 990, 1.28], [14.72, 0.3, lejos + 330, 1130, 1.0],
];
const camara = (t: number) => {
  if (t >= SOLA) {
    const [u, z] = [suave((t - 19.45) / 0.35), 1.1 + 0.012 * (t - SOLA) + (t >= 17.5 && t < 19.5 ? 0.02 * Math.pow(1 - ((t * 2) % 1), 3) : 0)];
    return {x: mezcla(1645, 1520, u), y: mezcla(1100, 1000, u), z: mezcla(z, 1.32, u)};
  }
  let [x, y, z] = [tlacEn(t)[0] + 120, 1150, 1];
  for (const [d, dura, a, b, c] of TOMAS) { const u = suave((t - d) / dura); [x, y, z] = [mezcla(x, a, u), mezcla(y, b, u), mezcla(z, c, u)]; }
  if (t >= DROP) x += (tlacEn(t)[0] - lejos) * 0.86;
  return {x, y, z};
};

export function escenaPaloma(t0: number, id: string, src: Src) {
  const t = cl(t0, 0, DURA_P - 0.001);
  const cam = camara(t);
  const a = cl(abre(t, PUERTA));
  const late = t >= DROP ? Math.pow(1 - ((t * 2) % 1), 2) : 0;
  const [xt, xp] = [tlacEn(t)[0], palX(t)];
  const sombra = (x: number, y: number, r: number) => `<ellipse cx="${n(x)}" cy="${y}" rx="${r}" ry="19" fill="#120d24" opacity=".55"/>`;
  const ella = g(`translate(${n(xp)} ${PISO - 16}) scale(-1 1)`, paloma(t, id, src));
  const el = t < SOLA ? g(`translate(${n(xt)} ${PISO})`, tlac(t, id, src)) : '';
  // la palma va por delante de su nariz
  const alto = t >= 6.2 && t < 7.8;
  const mundo = pared()
    // el resplandor va en la pared, detrás del vano: así no lava a quien baila adentro
    + (a > 0.02 ? pol([[XPU - 165, 728], [XPU + 165, 728], [XPU + 355, 1597], [XPU - 495, 1597]], luz(t, DROP), 0, `opacity="${n((0.2 + 0.2 * late) * a)}"`) : '')
    + puerta(t, src, XPU, PUERTA, DROP, t >= SOLA ? bailaAdentro(t, src) : ' ') + piso()
    + (a > 0.02 ? pol([[XPU - 165, 1368], [XPU + 165, 1368], [XPU + 165 + 190 * a, 1597], [XPU - 165 - 330 * a, 1597]], luz(t, DROP), 0, `opacity="${n(0.62 * a)}"`) : '')
    + fila(t, src, id)
    + sombra(xp, PISO - 14, 200) + (t < SOLA ? sombra(xt, PISO + 2, 180) : '') + (alto ? el + ella : ella + el);
  const enCam = (p: number, s: string) => g(`translate(540 ${cam.y}) scale(${n(1 + (cam.z - 1) * p)}) translate(${n(-cam.x)} ${-cam.y})`, s);
  const cerca = g(`translate(${n(-cam.x * 1.45)} 0)`, rect(620, -300, 54, 2300, '#1b1633', 6) + g('translate(1500 1610)', pol([[-120, 0], [120, 0], [96, 330], [-96, 330]], '#1f1939', 6) + rect(-138, -34, 276, 40, '#2a2349', 6, 10)));
  return g(`translate(540 600) scale(${n(1 + (cam.z - 1) * 0.2)}) translate(-540 -600)`, cieloYcasas(cam.x))
    + enCam(1, mundo)
    + `<rect x="-20" y="-20" width="1120" height="1960" fill="#6f63c4" opacity="${n(0.42 - 0.2 * a)}" style="mix-blend-mode:multiply"/>`
    + (t < 3 ? cerca : '');
}
