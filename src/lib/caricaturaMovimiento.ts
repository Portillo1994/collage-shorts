/** Comparación de tres formas de animar al mismo personaje: camina, se queja y baila. 5 s cada una y 5 s las tres juntas, a 120 BPM. */
import {FOCO, VUELTA_A, VUELTA_E, articulado, type Mano, type P3} from './articulado';
import {CAB, D, EC, E, PIES, PISO, TINTA, cieloYcasas, cl, cuerpo, g, golpe, imagen, lugar, mezcla, n, ojos, parpadea, pared, piso, rect, suave, ultimo, type Src} from './caricatura';

const TRAMO = 5;
const PARA = 2.375;
type Forma = 'esqueleto' | 'dibujos' | 'elastico';
const FORMAS: [Forma, string, string][] = [['esqueleto', '1 · Esqueleto', 'la que ya viste'], ['dibujos', '2 · Dibujo por dibujo', '8 dibujos de tu lámina'], ['elastico', '3 · Esqueleto elástico', 'copia el ritmo de los dibujos']];

/* poses: [segundo, mano derecha, mano izquierda, dibujo de la mano, baja, frente, lado, cabeza] */
type Pose = [number, P3, P3, Mano, number, number, number, number];
const CUELGA: [P3, P3] = [[146, 24, 432], [-146, 24, 432]];
const POSES: Pose[] = [
  [0, ...CUELGA, 'cuelga', 0, 0, 0, 0],
  [2.75, [330, -80, 700], [-300, 130, 700], 'palma', 0, -2, 0, -5],
  [3.5, [320, -60, 680], [-300, 60, 610], 'puno', 95, 8, 6, 4],
  [4, [350, -90, 990], [-190, 60, 460], 'puno', 0, 0, -4, -4],
  [4.5, [310, -60, 590], [-300, 60, 590], 'puno', 100, 8, -6, 4],
];
/** llega suave y ya */
const recto = (l: [number, number][], t: number) => { let v = l[0][1]; for (const [tk, a] of l.slice(1)) v = mezcla(v, a, suave((t - tk + 0.12) / 0.2)); return v; };
/** se echa para atrás, sale, se pasa y asienta; `tarde` = lo que llega después (manos, cabeza) */
const resorte = (l: [number, number][], t: number, tarde = 0) => {
  let v = l[0][1];
  for (let i = 1; i < l.length; i++) {
    const d = l[i][1] - l[i - 1][1];
    const u = t - tarde - l[i][0] + 0.1;
    if (u > 0) { const [w, z] = [19, 0.42]; const wd = w * Math.sqrt(1 - z * z); v += d * (1 - Math.exp(-z * w * u) * (Math.cos(wd * u) + (z * w / wd) * Math.sin(wd * u))); }
    else if (u > -0.14) v -= d * 0.13 * Math.sin(Math.PI * (u + 0.14) / 0.14);
  }
  return v;
};

const S = 0.68;
const avance = (f: Forma, t: number) => {
  if (f === 'dibujos') { let s = 0; for (let k = -3; k <= 3; k++) s += lugar(cl(t + k * 0.025, 0, PARA)) / 7; return s - lugar(0); }
  const u = Math.min(t, PARA);
  return (u - (t > PARA - 0.2 ? Math.pow(u - PARA + 0.2, 2) / 0.4 : 0)) * (f === 'elastico' ? VUELTA_E : VUELTA_A) * S;
};
const actor = (f: Forma, t0: number, id: string, src: Src) => {
  const t = Math.floor(t0 * 15 + 1e-6) / 15;
  if (f === 'dibujos') {
    if (t0 < PARA) { const i = Math.floor(t0 * 8 + 1e-6) % 8; const d = D[`camina-${i + 1}`]; return cuerpo(CAB[i], 1013, EC, 1, 0, imagen(src, `tlacuache/camina-${i + 1}`, d) + ojos(d, `${id}o`, [0, 0], parpadea(t, 3))); }
    const [desde, q] = ultimo([[PARA, 'habla'], [2.66, 'explica'], [3.5, 'baila-1'], [4, 'baila-2'], [4.5, 'baila-3']] as [number, string][], t0);
    const d = D[q];
    const sy = golpe(t0 - desde, t0 >= 3.5 ? 1.25 : 0.8);
    if (!d.ancla) return cuerpo(PIES[q], 1043, E, sy, 0, imagen(src, `tlacuache/${q}`, d));
    const c = D['boca-MBP'];
    return cuerpo(PIES[q], 1043, E, sy, 0, imagen(src, `tlacuache/${q}-cuerpo`, d) + g(`translate(${n(d.ancla[0] - c.ancla![0])} ${n(d.ancla[1] - c.ancla![1])})`, imagen(src, 'tlacuache/boca-MBP', c) + ojos(c, `${id}b`, [0, 0], t > 3.0 && t < 3.12 ? 1 : 0)));
  }
  const el = f === 'elastico';
  const q = el ? t0 : t;   // el elástico cambia en cada cuadro; el otro, 15 veces por segundo
  const v = (k: (p: Pose) => number, tarde = 0) => { const l = POSES.map((p) => [p[0], k(p)] as [number, number]); return el ? resorte(l, q, tarde) : recto(l, q); };
  const mano = (k: 1 | 2): P3 => [0, 1, 2].map((i) => v((p) => p[k][i], k === 1 ? 0.03 : 0.055)) as P3;
  const dibujo = ultimo(POSES.map((p) => [p[0] - 0.06, p[3]] as [number, Mano]), q)[1];
  const anda = suave((PARA + 0.02 - t0) / 0.2);
  const gesto = q > 2.5;
  const baja = v((p) => p[4]);
  const cam = {x: 0, y: 1000, z: -FOCO / S, hor: -1000 * S, f: FOCO};
  const A = articulado({
    x: 0, y: 0, z: 0, rumbo: q < 2.42 ? 90 : 45, cara: q < 2.36 ? 90 : 45, dist: avance(f, t0) / S + 120, anda,
    baja: Math.max(-22, baja), frente: v((p) => p[5]), lado: v((p) => p[6], 0.02), cabeza: v((p) => p[7], 0.07) + (el ? anda * 3 * Math.sin((t0 * 2 - 0.1) * Math.PI * 2) : 0),
    der: gesto ? {l: mano(1), mano: dibujo} : {}, izq: gesto ? {l: mano(2), mano: dibujo} : {},
    cierra: parpadea(t, 3) || (t > 3.0 && t < 3.12) ? 1 : 0, elastico: el,
    cola: el ? 0.9 * Math.sin((t0 - 0.2) * Math.PI * 2 * (t0 < 2.4 ? 2 : 1)) : 0.3 * Math.sin(t * Math.PI * 2),
  }, cam, id, src);
  const sy = el ? 1 + cl(-v((p) => p[4] / 1000) + 0.03, -0.07, 0.05) : 1;
  return g(`scale(${n(2 - sy)} ${n(sy)}) translate(-540 0)`, A.cuerpo + A.brazos);
};

const cuadro = (f: Forma, t: number, id: string, src: Src, z: number, cy: number) => {
  const x = 250 + avance(f, t);
  const cam = x + 20 * (1 - z);
  const [bx, by] = [540, 1130];
  return g(`translate(${bx} ${cy}) scale(${n(1 + (z - 1) * 0.4)}) translate(${-bx} -600)`, cieloYcasas(cam)) + g(`translate(${bx} ${cy}) scale(${n(z * 1000) / 1000}) translate(${n(-cam)} ${-by})`, pared() + piso() + `<ellipse cx="${n(x)}" cy="${PISO + 2}" rx="185" ry="19" fill="#120d24" opacity=".55"/>` + g(`translate(${n(x)} ${PISO})`, actor(f, t, id, src)));
};
const noche = '<rect x="-20" y="-20" width="1120" height="1960" fill="#6f63c4" opacity=".34" style="mix-blend-mode:multiply"/>';
const letrero = (x: number, y: number, a: string, b: string, k: number) => `<text x="${x}" y="${y}" font-family="Unbounded, Inter, sans-serif" font-weight="800" font-size="${n(56 * k)}" fill="#fff" stroke="${TINTA}" stroke-width="${n(12 * k)}" paint-order="stroke" stroke-linejoin="round">${a}</text>` + (b ? `<text x="${x}" y="${y + 62 * k}" font-family="Inter, sans-serif" font-weight="700" font-size="${n(38 * k)}" fill="#ffd98a" stroke="${TINTA}" stroke-width="${n(9 * k)}" paint-order="stroke" stroke-linejoin="round">${b}</text>` : '');

export function escenaMovimiento(t0: number, id: string, src: Src) {
  const k = Math.min(3, Math.floor(t0 / TRAMO + 1e-6));
  const t = cl(t0 - k * TRAMO, 0, TRAMO - 0.001);
  if (k < 3) { const [f, a, b] = FORMAS[k]; return cuadro(f, t, id, src, 1.16, 1060) + noche + letrero(70, 300, a, b, 1); }
  const h = 640;
  return FORMAS.map(([f, a], i) => `<clipPath id="${id}v${i}"><rect x="0" y="${i * h}" width="1080" height="${h}"/></clipPath><g clip-path="url(#${id}v${i})">${cuadro(f, t, `${id}${i}`, src, 0.56, i * h + 400)}</g>` + (i ? rect(-10, i * h - 4, 1100, 8, TINTA) : '')).join('') + noche + FORMAS.map(([, a], i) => letrero(60, i * h + (i ? 90 : 250), a, '', 0.72)).join('');
}
