/**
 * Peludo que actúa: el mismo dibujo giratorio de giros.ts, con cuerpo que se dobla, se aplasta y se acuesta, codos, piernas sueltas y cara completa.
 * Los cuadros del mapa de movimiento son poses clave; entre una y otra se pasa con una curva suave que no se sale de las poses.
 * Unidades de elenco.ts: el piso es y = 0. `gira` como en giros.ts: 0 = de frente, 90 = de lado mirando a la derecha.
 */
import {C, TINTA, TAU, ci, cl, el, enCurva, f, fideo, final, g, mano2, n, piezas, raya, type Mano2, type P2} from './elenco';
import {asin, camara, curva, pol} from './giros';

const INK = TINTA;
const RAD = Math.PI / 180;
const L = 9.5;
/** cuerpo, marcas del pelo y el tono de la pierna y el brazo que quedan del otro lado */
const [COL, OSC, LEJ] = ['#3cd9ba', '#1a9c86', '#158f7d'];
const suave = (x: number) => { const u = cl(x); return u * u * (3 - 2 * u); };
const mezclaCol = (a: string, b: string, u: number) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - u) + parseInt(b.slice(i, i + 2), 16) * u).toString(16).padStart(2, '0')).join('')}`;
/** oscurece lo que está del otro lado del cuerpo: v va de −1 (lejos) a 1 (cerca) */
const lejano = (v: number) => mezclaCol(COL, LEJ, suave((-v - 0.28) / 0.5));

/* ------------------------------------------------ poses */
export const PIE = {
  gira: 0, cab: 0, incl: 0, dobla: 0, sq: 1, bx: 0, by: 0, alt: 0, echa: 0, sienta: 0,
  // manos: lado, adelante, altura. ms = 1 las mide desde el piso y no desde el cuerpo
  ml: -178, mf: 14, ma: -194, dl: 178, df: 14, da: -194, ms: 0,
  // pies: lado, adelante, altura, punta abajo (grados); planta = 1 enseña la suela
  pl: -70, pf: 0, ps: 0, pr: 0, ql: 70, qf: 0, qs: 0, qr: 0, planta: 0,
};
export type Cuerpo = typeof PIE;
export const FELIZ = {
  lid: 0.24, baja: 0, ceja: 0, pup: 1, mx: 0, my: 0, ojo: 1, cy: 0,
  // boca: medio ancho, cuánto abre, sonrisa (−1 triste a 1), redonda, altura
  bw: 86, bh: 52, bc: 1, br: 0, bdy: 0, lengua: 0,
};
export type Cara = typeof FELIZ;
export type Ojos = 'normal' | 'arco' | 'aprieta' | 'cerrado';

/** pasa por todas las claves sin pasarse de ellas (cúbica monótona) */
export function pista<T extends Record<string, number>>(claves: Array<[number, T]>) {
  const ts = claves.map((c) => c[0]);
  const N = ts.length;
  const canales = Object.keys(claves[0][1]).map((k) => {
    const v = claves.map((c) => c[1][k]);
    const d = v.slice(1).map((q, i) => (q - v[i]) / (ts[i + 1] - ts[i]));
    const m = v.map((_, i) => {
      if (!i || i === N - 1 || d[i - 1] * d[i] <= 0) return 0;
      const [h0, h1] = [ts[i] - ts[i - 1], ts[i + 1] - ts[i]];
      return (3 * (h0 + h1)) / ((2 * h1 + h0) / d[i - 1] + (h1 + 2 * h0) / d[i]);
    });
    return {k, v, m};
  });
  return (t: number): T => {
    let i = 0;
    while (i < N - 2 && t >= ts[i + 1]) i++;
    const h = ts[i + 1] - ts[i];
    const u = cl((t - ts[i]) / h);
    const [u2, u3] = [u * u, u * u * u];
    return Object.fromEntries(canales.map(({k, v, m}) => [k, (2 * u3 - 3 * u2 + 1) * v[i] + (u3 - 2 * u2 + u) * h * m[i] + (3 * u2 - 2 * u3) * v[i + 1] + (u3 - u2) * h * m[i + 1]])) as T;
  };
}

/* ------------------------------------------------ marcha: pies que no patinan y brazos que cuelgan del hombro */
export const paso = (corre: number) => ({A: 104 + 34 * corre, apoyo: 0.56 - 0.15 * corre, sube: 58 + 46 * corre});
/** avance por ciclo (dos pasos) */
export const zancada = (corre: number) => { const q = paso(corre); return (2 * q.A) / q.apoyo; };
/** largo del brazo y del antebrazo */
const BR = 78;
/**
 * aplica el ciclo de caminata (corre = 0) o carrera (corre = 1) con peso w; la fase 0 es el contacto del pie izquierdo.
 * Pie: talón, azote de la planta, rueda sobre los dedos, se despega, sube la rodilla y se pasa un poco antes de apoyar.
 * Brazo: el hombro se balancea, el codo llega después y se dobla solo adelante; un lado se mueve distinto del otro.
 */
export function marcha(p: Cuerpo, fase: number, corre: number, w: number): Cuerpo {
  if (w < 0.001) return p;
  const {A, apoyo, sube} = paso(corre);
  const pie = (d: number) => {
    const q = (((fase + d) % 1) + 1) % 1;
    const al = 46 + 14 * corre;
    if (q < apoyo) {
      const s = q / apoyo;
      return {f: A * (1 - 2 * s), s: 0, r: s < 0.15 ? -24 * (1 - s / 0.15) ** 1.6 : al * cl((s - 0.58) / 0.42) ** 1.9};
    }
    const s = (q - apoyo) / (1 - apoyo);
    // sale con la velocidad del piso, se adelanta de más y regresa para apoyar
    const v = ((-2 * A) / apoyo) * (1 - apoyo) * (0.62 - 0.25 * corre);
    const [s2, s3] = [s * s, s * s * s];
    const av = (2 * s3 - 3 * s2 + 1) * -A + (s3 - 2 * s2 + s) * v + (3 * s2 - 2 * s3) * A + (s3 - s2) * v;
    const alto = Math.sin(Math.PI * Math.pow(s, 1 - 0.1 * corre)) ** 1.15;
    // la punta cuelga al salir y se levanta antes de llegar
    return {f: av, s: sube * alto, r: s < 0.3 ? al + (14 + 26 * corre) * Math.sin((Math.PI * s) / 0.6) * (1 - 0.3 * s) - 4 * s : (al + 9 + 20 * corre) * (1 - suave((s - 0.3) / 0.45)) - 24 * suave((s - 0.36) / 0.5)};
  };
  const [a, b] = [pie(0), pie(0.5)];
  // el brazo va con la pierna contraria: atrás cuando el pie de su lado está adelante
  const brazo = (d: number, amp: number, tarde: number) => {
    const u = fase + d - 0.045 - tarde;
    // se detiene un poco en los extremos y pasa rápido por abajo
    const onda = (x: number) => { const c = Math.cos(TAU * x); return -Math.tanh(1.35 * c) / Math.tanh(1.35); };
    const h = ((38 + 2 * corre) * amp * onda(u) - 3 - 3 * corre) * RAD;
    const codo = (12 + 50 * corre + (8 + 5 * corre) * amp * (1 + onda(u - 0.09))) * RAD;
    return {f: BR * (Math.sin(h) + Math.sin(h + codo)), a: -306 + BR * (Math.cos(h) + Math.cos(h + codo))};
  };
  const [m1, m2] = [brazo(0, 1, 0), brazo(0.5, 0.86, 0.025)];
  // cae rápido al apoyar y sube despacio al pasar
  const bal = Math.cos(2 * TAU * (fase - 0.085 - 0.035 * corre) + 0.45 * Math.sin(2 * TAU * (fase - 0.085)));
  const m = (x: number, y: number) => x + (y - x) * w;
  return {
    ...p,
    pf: m(p.pf, a.f), ps: m(p.ps, a.s), pr: m(p.pr, a.r), qf: m(p.qf, b.f), qs: m(p.qs, b.s), qr: m(p.qr, b.r),
    pl: m(p.pl, -50), ql: m(p.ql, 50),
    ml: m(p.ml, -156), dl: m(p.dl, 156), mf: m(p.mf, m1.f), df: m(p.df, m2.f), ma: m(p.ma, m1.a), da: m(p.da, m2.a),
    by: p.by + w * (bal * (13 + 13 * corre) - 20 - 12 * corre), sq: p.sq * (1 - w * bal * (0.026 + 0.03 * corre)),
    bx: p.bx + w * 5 * Math.sin(2 * TAU * (fase - 0.02)),
    incl: p.incl + w * (3 + 10 * corre + 2.4 * Math.cos(2 * TAU * (fase - 0.17))), dobla: p.dobla + w * 9 * Math.cos(2 * TAU * (fase - 0.2)),
    gira: p.gira + w * 7 * Math.sin(TAU * (fase - 0.02)),
  };
}

/* ------------------------------------------------ inercia: lo que cuelga llega tarde, se pasa y regresa */
export interface Vivo {
  /** desfase de cada punto respecto de donde lo lleva la pose (px) */
  manoI: P2; manoD: P2; cabeza: P2; cola: P2; pieI: P2; pieD: P2;
}
const QUIETO: Vivo = {manoI: [0, 0], manoD: [0, 0], cabeza: [0, 0], cola: [0, 0], pieI: [0, 0], pieD: [0, 0]};
/** [rapidez, freno]: menos freno = más rebote */
export const RESORTES: Record<keyof Vivo, P2> = {manoI: [15, 0.38], manoD: [16.5, 0.38], cabeza: [17, 0.34], cola: [12.5, 0.24], pieI: [24, 0.4], pieD: [24, 0.4]};
/** dónde lleva la pose a cada punto que cuelga; X = recorrido */
export function puntosPeludo(p: Cuerpo, X: number): Record<keyof Vivo, P2> {
  const W = deforma(p);
  const {pon} = camara(p.gira);
  const mano = (l: number, ad: number, al: number): P2 => { const mx = pon(l, ad)[0]; const e = W(mx, al); return [X + e[0] + (mx - e[0]) * p.ms, e[1] + (al - e[1]) * p.ms - p.alt]; };
  const cab = W(0, -470);
  const col = W(0, -100);
  return {manoI: mano(p.ml, p.mf, p.ma), manoD: mano(p.dl, p.df, p.da), cabeza: [X + cab[0], cab[1] - p.alt], cola: [X + col[0], col[1] - p.alt], pieI: [X + pon(p.pl, p.pf)[0], -p.ps - p.alt - p.pr * 0.6], pieD: [X + pon(p.ql, p.qf)[0], -p.qs - p.alt - p.qr * 0.6]};
}
/** simula toda la toma una vez; dur = duración del bucle, x = recorrido */
export function inercia(pose: (t: number) => Cuerpo, x: (t: number) => number, dur: number) {
  const DT = 1 / 120;
  const N = Math.round(dur / DT);
  const NOM = Object.keys(RESORTES) as Array<keyof Vivo>;
  const base = (i: number) => puntosPeludo(pose(i * DT), x(i * DT));
  const L0 = x(dur) - x(0);
  const B = Array.from({length: N}, (_, i) => base(i));
  const en = (i: number, k: keyof Vivo): P2 => { const v = Math.floor(i / N); const b = B[i - v * N][k]; return [b[0] + v * L0, b[1]]; };
  const out = NOM.map((k) => {
    const [om, z] = RESORTES[k];
    const d = [0, 0]; const v = [0, 0];
    const r: P2[] = [];
    for (let i = -Math.min(N, 240); i < N; i++) {
      const [a, b, c] = [en(i - 1, k), en(i, k), en(i + 1, k)];
      for (const j of [0, 1]) {
        const ac = cl((a[j] - 2 * b[j] + c[j]) / (DT * DT), -9000, 9000);
        v[j] += DT * (-om * om * d[j] - 2 * z * om * v[j] - ac);
        d[j] += DT * v[j];
      }
      if (i >= 0) r.push([d[0], d[1]]);
    }
    return r;
  });
  return (t: number): Vivo => {
    const q = ((((t % dur) + dur) % dur) / DT) % N;
    const [i, u] = [Math.floor(q), q % 1];
    return Object.fromEntries(NOM.map((k, j) => { const [a, b] = [out[j][i], out[j][(i + 1) % N]]; return [k, [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]]; })) as unknown as Vivo;
  };
}

/* ------------------------------------------------ dibujo */
export interface Extra {
  ojos?: Ojos;
  /** arrastre del pelo, los cuernos, la cola y la cangurera: de dónde venía la cabeza */
  arrastre?: P2;
  /** rebote de manos, dedos, cola y cuernos: ver inercia() */
  vivo?: Vivo;
  manoI?: Mano2;
  manoD?: Mano2;
  /** 1 = palmas hacia arriba y encontradas (aplauso) */
  juntas?: number;
  /** de qué lado cae la sombra del cuerpo: 1 = derecha (de costumbre), −1 = izquierda */
  sombra?: 1 | -1;
  /** solo los brazos, para ponerlos encima de algo que tapa el cuerpo */
  soloBrazos?: boolean;
  /** va entre el cuerpo y la mano cercana, en coordenadas del piso */
  bulto?: string;
  t?: number;
}

/** lleva un punto del cuerpo derecho a su lugar con el cuerpo doblado, aplastado o acostado */
export const deforma = (p: Cuerpo) => {
  const sg = Math.sin(p.gira * RAD);
  const [s, c] = [Math.sin(p.incl * RAD), Math.cos(p.incl * RAD)];
  return (x: number, y: number): P2 => {
    const h = -(y + 76);
    const u = h / 414;
    const a = x * Math.pow(p.sq, -0.75) + p.dobla * Math.max(0, u) ** 1.6;
    const b = -76 - h * p.sq;
    const [a2, b2] = [x * 1.34 + sg * (u * 96 - 40), -24 - h * 0.6 * p.sq];
    const [qx, qy] = [a + (a2 - a) * p.echa, b + (b2 - b) * p.echa + 110];
    return [qx * c - qy * s + p.bx, qx * s + qy * c - 110 + p.by];
  };
};

export function peludo(u: string, p: Cuerpo, k: Cara, ex: Extra = {}) {
  const pieza = piezas(u);
  const W = deforma(p);
  const {s: sg, c: cg, pon, piel} = camara(p.gira);
  const car = camara(p.gira + p.cab);
  const vivo = ex.vivo ?? QUIETO;
  const blando = (v: number, m: number) => m * Math.tanh(v / m);
  const [lx, ly] = [0, 1].map((i) => (ex.arrastre?.[i] ?? 0) + blando(vivo.cabeza[i] * 0.9, 26)) as P2;
  const [cox, coy] = [blando(vivo.cola[0] * 1.3, 34) + (ex.arrastre?.[0] ?? 0) * 0.4, blando(vivo.cola[1] * 1.3, 34)];
  const t = ex.t ?? 0;
  const giro = p.incl + p.dobla * 0.12;
  // de lado la cabeza va adelante, la espalda baja en rampa y sale el hocico
  const panza = (yy: number) => sg * (17 * Math.exp(-(((yy + 175) / 95) ** 2)) + 46 * ((-76 - yy) / 412 - 0.3));
  const hocico = (yy: number) => 27 * Math.exp(-(((yy + 332) / (yy < -332 ? 40 : 26)) ** 2)) * sg * sg;
  const R = (yy: number) => { const q = cl((yy + 282) / 206, -0.98, 0.98); return (1 - q * q) ** (q > 0 ? 0.38 : 0.5) * (118 + 44 * (0.5 + 0.5 * q)); };
  const camino = (q: P2[], z = 'Z') => pol(q.map(([a, b]) => W(a, b)), z);
  /** la cara gira con la cabeza; todo lo demás, con el cuerpo */
  const enCara = (x: number, y0: number, abre = 0) => { const yy = y0 + k.cy; const r = R(yy); const q = car.piel(asin(x / r) * (1 + abre * car.s * car.s), r, r); return {x: q.x + panza(yy) + hocico(yy) * car.s * cl(q.x * car.s / r), y: yy, z: q.z}; };
  const cara = (q: P2[], abre: number, z = 'Z') => camino(q.map(([a, b]) => { const e = enCara(a, b, abre); return [e.x, e.y] as P2; }), z);

  /* contorno de pelo: las puntas se quedan atrás del movimiento */
  const N = 36;
  let pelo = '';
  for (let i = 0; i <= N; i++) {
    const punto = (q: number, e: number): P2 => { const w = (q / N) * TAU - Math.PI / 2; const [cw, sw] = [Math.cos(w), Math.sin(w)]; const an = 118 + 44 * (0.5 + 0.5 * sw); const yy = -282 + sw * (206 + e); const lado = Math.sign(cw) * Math.abs(cw) ** (sw > 0 ? 0.76 : 1); return W(lado * (an + e) + panza(-282 + sw * 206) + (cw * sg > 0 ? hocico(yy) * Math.sign(sg) : 0), yy); };
    const v = punto(i, 0);
    if (!i) pelo = `M${n(v[0])} ${n(v[1])}`;
    else {
      const w0 = ((i - 0.4) / N) * TAU - Math.PI / 2;
      // la cara lleva el pelo corto; la espalda y el faldón, largo
      const corto = Math.exp(-(((-282 + Math.sin(w0) * 206 + 335) / 70) ** 2)) * cl(Math.cos(w0) * sg * 2);
      const q = punto(i - 0.4, (22 + 6 * Math.sin(i * 2.4)) * (1 - 0.62 * corto));
      const o = Math.sin(t * 15 - i * 0.9) * Math.min(5, Math.hypot(lx, ly) * 0.25);
      pelo += `L${n(q[0] + lx * 0.6 + o)} ${n(q[1] + 5 + ly * 0.6 + o * 0.5)}L${n(v[0])} ${n(v[1])}`;
    }
  }

  /* piernas y pies */
  const pie = (q: number) => {
    const [la, fw, al, ro] = q < 0 ? [p.pl, p.pf, p.ps, p.pr] : [p.ql, p.qf, p.qs, p.qr];
    const [x, z] = pon(la, fw - q * 10 * Math.abs(sg) * (1 - Math.min(1, Math.abs(fw) / 40)));
    const punta = p.gira + q * 34 * (1 - 0.75 * Math.abs(sg));
    const [e, ze] = [Math.sin(punta * RAD), Math.cos(punta * RAD)];
    const T = 44 + 42 * Math.abs(e);
    const dir = e < 0 ? -1 : 1;
    const r = ro * Math.abs(e) * RAD;
    const [hx, hz] = pon(q * 58, 0);
    const cadera = W(hx, -118);
    const col = lejano(p.sienta > 0.5 || p.echa > 0.5 ? 0 : hz / 58);
    if (p.planta > 0.5) {
      const [ax, ay] = [x, -al - 44];
      const rod: P2 = [(cadera[0] + ax) / 2 + sg * cl(110 - Math.hypot(cadera[0] - ax, cadera[1] - ay), 0, 60) * 0.7, (cadera[1] + ay) / 2];
      return {z, svg: fideo([cadera, rod, [ax, ay]], 54, col, L) + g(`translate(${n(x)} ${n(-al)}) rotate(${n(q * 11 + ro)})`, pieza(`up${q}`, 'M-45 -46C-48 -100 -28 -122 0 -122C29 -122 48 -100 45 -46C44 -14 26 0 0 0C-26 0 -44 -14 -45 -46Z', col, L, el(0, -40, 26, 27, OSC, 0) + [-22, 0, 22].map((a) => el(a, -90 + Math.abs(a) * 0.25, 9.5, 11.5, OSC)).join('')) + [-25, 0, 25].map((a) => f(`M${a - 10} ${-110 + Math.abs(a) * 0.35}Q${a} ${-140 + Math.abs(a) * 0.35} ${a + 10} ${-110 + Math.abs(a) * 0.35}Z`, '#fff', 5)).join(''))};
    }
    // gira sobre la almohadilla al despegar y sobre el talón al llegar; los dedos se quedan en el piso y luego cuelgan
    const bola = T * 0.42;
    const eje = r > 0 ? bola : -28;
    const dobla = (r > 0 ? r * Math.exp(-al / 34) : 0) - cl((q < 0 ? vivo.pieI : vivo.pieD)[1] * 1.6 * RAD, -0.4, 0.4) * cl(al / 16) * Math.abs(e);
    const giraP = ([a, b]: P2, c: number, an: number): P2 => [c + (a - c) * Math.cos(an) - b * Math.sin(an), (a - c) * Math.sin(an) + b * Math.cos(an)];
    const enPie = (v: P2): P2 => { const u = suave((v[0] - bola + 12) / 24); const d = u ? giraP(v, bola, -dobla * u) : v; const w = giraP(d, eje, r); return [x + dir * w[0], -al + w[1]]; };
    const D = Math.abs(e) < 0.3 ? 42 : 40;
    const alto = 58;
    const borde: P2[] = [...curva([-D + 6, 0], [-D - 5, -4], [-D - 3, -26]), ...curva([-D - 3, -26], [-D, -alto - 3], [-2, -alto]), ...curva([-2, -alto], [T * 0.62, -alto - 2], [T - 3, -30]), ...curva([T - 3, -30], [T + 7, -2], [T - 9, 0]), ...[0.75, 0.5, 0.25, 0].map((v): P2 => [-D + 6 + (T - 15 + D - 6) * v, 0])];
    const tobillo = enPie([-8, -42]);
    const lar = Math.hypot(cadera[0] - tobillo[0], cadera[1] - tobillo[1]);
    // la rodilla sale hacia adelante cuando la pierna se encoge
    const rod: P2 = [(cadera[0] + tobillo[0]) / 2 + sg * (cl(104 - lar, 0, 70) * 0.8 + al * 0.34), (cadera[1] + tobillo[1]) / 2 - al * 0.12];
    const garras = ze > -0.35 ? [0.34, 0.62, 0.9].map((v) => (Math.abs(e) < 0.3 ? (v - 0.62) * 1.9 * T : v * T)).map((c0) => f(pol([...curva([c0 - 10, 1], [c0 - 9, -17], [c0 + 1, -18]), ...curva([c0 + 1, -18], [c0 + 10, -15], [c0 + 10, 1])].map(enPie)), '#fff', 5)).join('') : raya(pol(([[-T * 0.25, -8], [0, -16], [T * 0.2, -8]] as P2[]).map(enPie), ''), 5);
    // pierna y pie en una sola pieza: el contorno primero, el color encima y el pliegue del tobillo
    const pierna = pol(curva(cadera, rod, tobillo), '');
    const pliegue = Math.abs(e) > 0.4 ? raya(pol(curva([4, -alto - 1], [16, -alto - 7], [30, -alto + 3]).map(enPie), ''), 6) : '';
    const zap = pol(borde.map(enPie));
    return {z, svg: raya(pierna, 52 + 2 * L) + f(zap, col, 2 * L) + raya(pierna, 52, col) + f(zap, col) + pliegue + garras};
  };

  /* mano gordita: tres dedos y pulgar; abre = separación, cae = cuánto se doblan */
  const manota = (x: number, y: number, rot: number, k0: number, tipo: Mano2, col: string, abre: number, cae: number) => {
    if (tipo === 'dedo' || tipo === 'paz') return mano2(x, y, rot, k0, tipo, col, L * 0.9);
    const cerrado = tipo === 'puño';
    const dedo = (a: number, l: number, bx: number, by: number, w: number) => { const [q1, q2] = [(a - 90 + cae * 0.35) * RAD, (a - 90 + cae) * RAD]; const m: P2 = [bx + Math.cos(q1) * l * 0.55, by + Math.sin(q1) * l * 0.55]; return {d: `M${n(bx)} ${n(by)}Q${n(m[0])} ${n(m[1])} ${n(m[0] + Math.cos(q2) * l * 0.5)} ${n(m[1] + Math.sin(q2) * l * 0.5)}`, w}; };
    const ds = cerrado ? [dedo(-14, 9, -13, -36, 23), dedo(0, 11, 1, -39, 23), dedo(14, 9, 14, -35, 22), dedo(k0 * 62, 15, k0 * 10, -22, 21)]
      : [dedo(-23 * abre, 27, -14, -34, 22), dedo(0, 31, 0, -38, 22.5), dedo(23 * abre, 26, 14, -33, 21.5), dedo(k0 * (58 + 14 * abre), 28, k0 * 13, -17, 21)];
    const palma = 'M-19 4C-31 -14 -28 -44 0 -46C28 -44 31 -14 19 4Z';
    const pl = [-7, 7].map((a) => raya(`M${a} ${cerrado ? -46 : -48}l${n(a * 0.12)} ${cerrado ? 14 : 9}`, 5)).join('');
    return g(`translate(${n(x)} ${n(y)}) rotate(${n(rot)})`, ds.map((q) => raya(q.d, q.w + 2 * L * 0.85)).join('') + f(palma, col, 2 * L * 0.85) + f(palma, col) + ds.map((q) => raya(q.d, q.w, col)).join('') + pl);
  };

  /* brazos con codo: el largo no cambia, se dobla; la muñeca y los dedos llegan después */
  const brazo = (q: number) => {
    const m = q < 0 ? [p.ml, p.mf, p.ma] : [p.dl, p.df, p.da];
    const vm = q < 0 ? vivo.manoI : vivo.manoD;
    const [ox, hz] = pon(q * 108, 0);
    const h = W(ox + panza(-306) * 0.5, -306);
    const [mx, mz] = pon(m[0], m[1]);
    const enC = W(mx, m[2]);
    const a: P2 = [enC[0] + (mx - enC[0]) * p.ms, enC[1] + (m[2] - enC[1]) * p.ms];
    const [dx, dy] = [a[0] - h[0], a[1] - h[1]];
    const d = Math.hypot(dx, dy) || 1;
    const saca = Math.sqrt(Math.max(0, BR * BR - (d / 2) ** 2)) * 1.25;
    const [nx, ny] = [-dy / d, dx / d];
    const lado = Math.tanh(3 * (nx * (q * cg - sg * 0.9) + ny * 0.55));
    const c: P2[] = [h, [(h[0] + a[0]) / 2 + nx * saca * lado, (h[1] + a[1]) / 2 + ny * saca * lado], a];
    const z = hz * 0.7 + mz * 0.3;
    const cerca = z >= 28;
    const col = lejano(hz / 108);
    // manga: más ancha en el hombro; la cercana se funde con el cuerpo
    const borde = (s0: number, u0: number) => Array.from({length: 13}, (_, i): P2 => { const v = u0 + ((1 - u0) * i) / 12; const [p1, p2] = [enCurva(c, Math.max(0, v - 0.01)), enCurva(c, Math.min(1, v + 0.01))]; const l = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) || 1; const w = 27 - 6 * v; const o = enCurva(c, v); return [o[0] - (s0 * (p2[1] - p1[1]) * w) / l, o[1] + (s0 * (p2[0] - p1[0]) * w) / l]; });
    const manga = pol([...borde(1, 0), ...borde(-1, 0).reverse()]);
    const lineas = cerca ? [raya(pol(borde(1, 0.26), ''), L), raya(pol(borde(-1, 0.14), ''), L)].join('') : '';
    const fin = final(c);
    // desfase de la mano de través (muñeca) y a lo largo (dedos)
    const [ux, uy] = [Math.sin(fin * RAD), -Math.cos(fin * RAD)];
    const tras = blando((ux * vm[1] - uy * vm[0]) * 2.4, 38);
    const largo = blando((ux * vm[0] + uy * vm[1]) * 0.05, 0.5);
    const alza = ((((-q * 16 - fin) % 360) + 540) % 360) - 180;
    const muñeca = fin + tras + (alza - tras * 0.6) * (ex.juntas ?? 0);
    const pul = [0.66, 0.755, 0.85].map((v, i) => { const [p1, p2] = [enCurva(c, v - 0.01), enCurva(c, v + 0.01)]; const l = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) || 1; const [vx, vy] = [-(p2[1] - p1[1]) / l, (p2[0] - p1[0]) / l]; const D = `M${n(p1[0] - vx * 23)} ${n(p1[1] - vy * 23)}Q${n(p1[0] + vy * 6)} ${n(p1[1] - vx * 6)} ${n(p1[0] + vx * 23)} ${n(p1[1] + vy * 23)}`; return [raya(D, 13 + 2 * L * 0.75), raya(D, 13, ['#ffe92e', C.rosa, '#ffe92e'][i])]; });
    const pulgar = Math.abs(sg) > 0.5 ? -Math.sign(sg) * (q * sg < 0 ? -1 : -1) : q * Math.sign(cg || 1) * (m[2] > -300 ? -1 : 1);
    return {z, svg: (cerca ? f(manga, col) + lineas : f(manga, col, 2 * L) + f(manga, col))
      + manota(a[0], a[1], muñeca, pulgar, (q < 0 ? ex.manoI : ex.manoD) ?? 'palma', col, cl(0.85 + largo, 0.35, 1.35), blando(tras * 1.1, 46)) + pul.map((v) => v[0]).join('') + pul.map((v) => v[1]).join('')};
  };

  /* cuernos */
  const cuerno = (q: number) => {
    const [x1, z] = car.pon(q * 62, 0);
    // de perfil no se enciman: el lejano se asoma adelante
    const x0 = x1 + q * 20 * Math.tanh(car.c * 8) * car.s * car.s;
    const [h] = car.pon(q, 0);
    const [x, y] = W(x0 + panza(-462), -462);
    const a = Math.abs(h);
    const [px, py] = [h * 44 - car.s * 16, -76];
    const [l, r]: P2[] = h > 0 ? [[-28 + 14 * a, -28 - 16 * a], [28 + 18 * a, -28 + 14 * a]] : [[-28 - 18 * a, -28 + 14 * a], [28 - 14 * a, -28 - 16 * a]];
    const [ba, bc]: P2[] = [[-24, 22], [24, 22]];
    const franja = [0.16, 0.37, 0.58, 0.77].map((v) => { const [p1, p2] = [enCurva([ba, l, [px, py]], v), enCurva([bc, r, [px, py]], v)]; return `M${n(p1[0] - 4)} ${n(p1[1])}Q${n((p1[0] + p2[0]) / 2)} ${n((p1[1] + p2[1]) / 2 + 7)} ${n(p2[0] + 4)} ${n(p2[1])}`; }).join('');
    return {z, svg: g(`translate(${n(x)} ${n(y)}) rotate(${n(giro + cl(lx * 0.4, -14, 14) + q * cl(ly * 0.3, -10, 10))}) scale(1.16)`, pieza(`uc${q}`, `M${ba}Q${n(l[0])} ${n(l[1])} ${n(px)} ${py}Q${n(r[0])} ${n(r[1])} ${bc}Z`, C.crema, L, raya(franja, 7.5, C.nar)))};
  };

  /* ojos: párpado de arriba (con ceja), de abajo y pupila */
  const modo = ex.ojos ?? 'normal';
  const ojo = (id: string, x0: number, cy: number, q0: number, lado: number) => {
    const e = enCara(x0, cy, 0.55);
    if (e.z < 0.05) return '';
    const q = q0 * k.ojo;
    const rx = q * (0.66 + 0.34 * e.z);
    const [X, Y] = W(e.x - car.s * 5, e.y);
    const dentro = (() => {
      if (modo === 'arco') return raya(`M${n(-rx * 0.85)} ${n(q * 0.2)}Q0 ${n(-q * 0.95)} ${n(rx * 0.85)} ${n(q * 0.2)}`, 9);
      if (modo === 'cerrado') return raya(`M${n(-rx * 0.85)} 0Q0 ${n(q * 0.6)} ${n(rx * 0.85)} 0`, 9);
      if (modo === 'aprieta') return raya(lado < 0 ? `M${n(-rx * 0.7)} ${n(-q * 0.5)}L${n(rx * 0.6)} 0L${n(-rx * 0.7)} ${n(q * 0.5)}` : `M${n(rx * 0.7)} ${n(-q * 0.5)}L${n(-rx * 0.6)} 0L${n(rx * 0.7)} ${n(q * 0.5)}`, 10);
      const [ox, oy] = [cl(k.mx + car.s * 0.75, -1, 1) * rx * 0.34, k.my * q * 0.3 + 4];
      const inc = k.ceja * lado * q * 0.36;
      const yl = -q + 2 * q * k.lid;
      const yb = q - 2 * q * k.baja;
      return pieza(id, `M${n(-rx)} 0A${n(rx)} ${n(q)} 0 1 1 ${n(rx)} 0A${n(rx)} ${n(q)} 0 1 1 ${n(-rx)} 0Z`, '#fff', L * 0.8,
        el(ox, oy, rx * 0.5, q * 0.48, C.nar) + el(ox, oy, rx * 0.26 * k.pup, q * 0.25 * k.pup, INK) + ci(ox + q * 0.16, oy - q * 0.2, q * 0.12, '#fff')
        + (k.baja > 0.02 ? f(`M${n(-rx - 5)} ${n(q + 6)}V${n(yb + 6)}Q0 ${n(yb - 12)} ${n(rx + 5)} ${n(yb + 6)}V${n(q + 6)}Z`, OSC, 6) : '')
        + f(`M${n(-rx - 5)} ${n(-q - 30)}H${n(rx + 5)}V${n(yl + inc)}L${n(-rx - 5)} ${n(yl - inc)}Z`, OSC) + raya(`M${n(-rx - 5)} ${n(yl - inc)}L${n(rx + 5)} ${n(yl + inc)}`, 6));
    })();
    return g(`translate(${n(X)} ${n(Y)}) rotate(${n(giro)})`, dentro);
  };
  const ojosV = [ojo('uo1', -38, -398, 46 + 7 * Math.abs(car.s), -1), ojo('uo2', 44, -392, 35 + 15 * Math.abs(car.s), 1)];
  if (car.s > 0.3) ojosV.reverse();

  /* boca */
  const boca = (() => {
    if (enCara(0, -290).z < -0.35) return '';
    const Y = -290 + k.bdy;
    const [w, H] = [k.bw, k.bh];
    const ey = Y - 28 * k.bc;
    const arr = Y - (k.bc > 0 ? -4 * k.bc : 0) - (k.bc < 0 ? H * 0.75 * -k.bc : 0) - H * k.br * 0.9 + (k.bc > 0 ? -6 * (1 - k.bc) : 0);
    const abj = Y + H * (k.bc < 0 ? 1 + 0.45 * k.bc : 1);
    const cx = w * (0.45 + 0.5 * k.br);
    const sup = [...curva([-w, ey], [-cx, arr], [0, arr]), ...curva([0, arr], [cx, arr], [w, ey])];
    if (H < 7) return raya(cara(sup, 0.45, ''), 9);
    const inf = [...curva([w, ey], [w * 0.95, abj], [0, abj]), ...curva([0, abj], [-w * 0.95, abj], [-w, ey])];
    const colm = H > 26 && w > 50 ? [[-0.86, -0.56], [0.54, 0.84]].map(([a, b]) => { const m = (a + b) / 2; const y = enCurva(m < 0 ? [[-w, ey], [-cx, arr], [0, arr]] : [[w, ey], [cx, arr], [0, arr]], 1 - Math.abs(m))[1]; return f(cara([[a * w, y - 24], [a * w, y + 2], [m * w, y + 14], [b * w, y + 2], [b * w, y - 24]], 0.45), C.crema, 5); }).join('') : '';
    const colmA = H > 30 && w > 50 ? f(cara([[-w * 0.64, abj - H * 0.1], [-w * 0.49, abj - H * 0.1 - 30], [-w * 0.32, abj + 4]], 0.45), C.crema, 5) : '';
    const leng = f(cara([...curva([-w * 0.5, abj + 4], [w * 0.07, abj - H * 0.95 - 8], [w * 0.64, abj + 4]), [w * 0.64, abj + 20], [-w * 0.5, abj + 20]], 0.45), '#ff6f9f');
    return pieza('um', cara([...sup, ...inf], 0.45), '#561a3f', L, leng + colm + colmA)
      + (k.lengua > 0.05 ? pieza('ul', cara([[-6, abj - 14], ...curva([-6, abj - 14], [-10, abj + 58 * k.lengua], [16, abj + 58 * k.lengua]), ...curva([16, abj + 58 * k.lengua], [42, abj + 58 * k.lengua], [38, abj - 14])], 0.45), '#ff6f9f', L * 0.8, raya(cara([[15, abj - 10], [16, abj + 34 * k.lengua]], 0.45, ''), 4)) : '');
  })();

  /* pelaje, barriga, cinturón, cangurera, broche y cola */
  const marca = ([fi, yy]: number[]) => { const q = piel(fi, R(yy), R(yy)); if (q.z < 0.2) return ''; const [x, y] = W(q.x + panza(yy), yy); return raya(`M${n(x - 11 * q.z)} ${n(y)}l${n(11 * q.z)} 23l${n(12 * q.z)} -22`, 6.5, OSC); };
  const mancha = ([fi, yy, r]: number[]) => { const q = piel(fi, R(yy), R(yy)); if (q.z < 0.1) return ''; const [x, y] = W(q.x + panza(yy), yy); return el(x, y, r * (0.45 + 0.55 * q.z), r, OSC); };
  const marcas = [[-68, -330], [58, -306], [-76, -236], [70, -220], [0, -474], [110, -350], [-112, -296], [146, -270], [-150, -350], [180, -300], [168, -400], [-128, -210], [132, -205], [-164, -240], [-100, -420]].map(marca).join('')
    + [[-140, -392, 11], [150, -340, 9]].map(mancha).join('');
  const enCuerpo = (q: P2[], abre: number) => camino(q.map(([a, yy]) => { const r = R(yy); const e = piel(asin(a / r) * (1 + abre * sg * sg), r, r); return [e.x + panza(yy), yy] as P2; }));
  const barriga = piel(0, 1, 1).z > -0.3 ? enCuerpo([...curva([-104, -182], [-104, -274], [0, -274]), ...curva([0, -274], [104, -274], [104, -182]), ...curva([104, -182], [104, -90], [0, -90]), ...curva([0, -90], [-104, -90], [-104, -182])], 0.15) : '';
  const cint = (y0: number, m: number, a: number) => Array.from({length: 13}, (_, i): P2 => { const v = -1 + i / 6; return [v * a + panza(y0), y0 + m * (1 - v * v)]; });
  const sombra = camino([...curva([70, -520], [124, -400], [126, -270]), ...curva([126, -270], [130, -110], [-40, -40]), [240, -40], [240, -520]].map(([a, b]): P2 => [a * (ex.sombra ?? 1), b]));
  const bolsa = () => {
    const a = 53 * Math.abs(cg) + 38 * Math.abs(sg);
    const x = sg * (R(-118) - 6) + panza(-118);
    const [X, Y] = W(x, -140);
    const dx = 5 * Math.abs(cg);
    return {z: p.echa > 0.45 ? -1 : cg, svg: g(`translate(${n(X)} ${n(Y)}) rotate(${n(p.incl + cl(-lx * 0.45, -16, 16))}) translate(0 ${n(cl(ly * 0.3, -7, 7))})`, pieza('ug', `M${n(-a - 3)} -6Q0 8 ${n(a + 3)} -6L${n(a - dx)} 56Q0 68 ${n(-a + dx)} 56Z`, C.rosa, L, raya(`M${n(-a - 8)} 18Q0 32 ${n(a + 8)} 18`, 5) + (cg > -0.5 ? g(`translate(0 44) scale(${0.62 + 0.38 * Math.abs(cg)} 1)`, f('M7 -17L-13 7H-1L-7 23L14 -2H3Z', '#ffe92e', 4)) : '')))};
  };
  const bo = bolsa();
  const [brx, bry] = W(-sg * R(-150), -146);
  const broche = -cg > 0.2 ? g(`translate(${n(brx)} ${n(bry)}) rotate(${n(p.incl)}) scale(${n(-cg)} 1)`, `<rect x="-26" y="-17" width="52" height="34" rx="8" fill="${C.lima}" stroke="${INK}" stroke-width="6"/>` + raya('M0 -12V12', 5)) : '';
  const cola = (() => { const [X, Y] = W(-sg * (R(-120) + 14) + panza(-120), -104); return {z: -cg, svg: cg > 0.5 ? '' : g(`translate(${n(X + cox * 0.35)} ${n(Y + coy * 0.35)}) rotate(${n(-sg * 24 + p.incl + cox * 0.9 - sg * coy * 0.8)}) translate(${n(-sg * 9)} 0)`, f(`M${Array.from({length: 22}, (_, i) => { const w = (i / 22) * TAU; const r = i % 2 ? 37 : 26; return `${n(Math.cos(w) * r)} ${n(Math.sin(w) * r)}`; }).join('L')}Z`, COL, L) + raya('M-12 -6l9 16l11 -15', 5.5, OSC))}; })();

  const [pies, brazos, cuernos] = [[-1, 1].map(pie), [-1, 1].map(brazo), [-1, 1].map(cuerno)].map((a) => a.sort((p1, p2) => p1.z - p2.z));
  const atras = bo.z < 0.05 && Math.abs(sg) < 0.98;
  const tronco = cuernos.map((q) => q.svg).join('') + (atras && p.echa < 0.5 ? bo.svg : '') + (cola.z < 0.05 ? cola.svg : '')
    + pieza('ub', pelo, COL, L, (barriga && p.echa < 0.6 ? f(barriga, '#c4f5e0', 0, `opacity="${n(1 - p.echa * 1.6)}"`) : '') + marcas, sombra)
    + (p.echa < 0.6 ? pieza('uf', camino([...cint(-180, 32, 150), ...cint(-152, 32, 150).reverse()]), '#8644f0', L * 0.8) : '') + broche
    + (atras || p.echa > 0.5 ? '' : bo.svg) + (cola.z >= 0.05 ? cola.svg : '') + ojosV.join('') + boca;
  if (ex.soloBrazos) return g(`translate(0 ${n(-p.alt)})`, brazos.map((q) => q.svg).join(''));
  const todoPies = pies.map((q) => q.svg).join('');
  const sentado = p.sienta > 0.5;
  return g(`translate(0 ${n(-p.alt)})`, (sentado ? '' : todoPies) + brazos.filter((q) => q.z < 28).map((q) => q.svg).join('') + tronco + (sentado ? todoPies : '') + (ex.bulto ?? '') + brazos.filter((q) => q.z >= 28).map((q) => q.svg).join(''));
}
