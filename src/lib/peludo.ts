/**
 * Peludo que actúa: el mismo dibujo giratorio de giros.ts, con cuerpo que se dobla, se aplasta y se acuesta, codos, piernas sueltas y cara completa.
 * Los cuadros del mapa de movimiento son poses clave; entre una y otra se pasa con una curva suave que no se sale de las poses.
 * Unidades de elenco.ts: el piso es y = 0. `gira` como en giros.ts: 0 = de frente, 90 = de lado mirando a la derecha.
 */
import {C, TINTA, TAU, ci, cl, el, enCurva, f, fideo, final, g, mano2, n, piezas, raya, type Mano2, type P2} from './elenco';
import {asin, camara, curva, pol} from './giros';

const INK = TINTA;
const RAD = Math.PI / 180;
const L = 8;
const [COL, OSC] = ['#35d6b3', '#1fa58e'];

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

/* ------------------------------------------------ marcha: pies que no patinan */
export const paso = (corre: number) => ({A: 104 + 34 * corre, apoyo: 0.56 - 0.15 * corre, sube: 50 + 50 * corre});
/** avance por ciclo (dos pasos) */
export const zancada = (corre: number) => { const q = paso(corre); return (2 * q.A) / q.apoyo; };
/** aplica el ciclo de caminata (corre = 0) o carrera (corre = 1) con peso w; la fase 0 es el contacto del pie izquierdo */
export function marcha(p: Cuerpo, fase: number, corre: number, w: number): Cuerpo {
  if (w < 0.001) return p;
  const {A, apoyo, sube} = paso(corre);
  const pie = (d: number) => {
    const q = (((fase + d) % 1) + 1) % 1;
    if (q < apoyo) { const s = q / apoyo; const talon = cl((s - 0.7) / 0.3) ** 2; return {f: A * (1 - 2 * s), s: 0, r: s < 0.18 ? -20 * (1 - s / 0.18) : 38 * talon}; }
    const s = (q - apoyo) / (1 - apoyo);
    const e = s * s * (3 - 2 * s);
    return {f: -A + 2 * A * e, s: sube * Math.sin(Math.PI * Math.pow(s, 0.8)), r: (38 + 34 * corre * Math.sin(Math.PI * s)) * (1 - e) - 20 * e};
  };
  const [a, b] = [pie(0), pie(0.5)];
  const bal = Math.cos(2 * TAU * (fase - 0.09 - 0.03 * corre));
  const m = (x: number, y: number) => x + (y - x) * w;
  const br = 0.78 + 0.1 * corre;
  return {
    ...p,
    pf: m(p.pf, a.f), ps: m(p.ps, a.s), pr: m(p.pr, a.r), qf: m(p.qf, b.f), qs: m(p.qs, b.s), qr: m(p.qr, b.r),
    pl: m(p.pl, -50), ql: m(p.ql, 50),
    mf: m(p.mf, 24 * corre - a.f * br), df: m(p.df, 24 * corre - b.f * br),
    ma: m(p.ma, -196 - 46 * corre - Math.abs(a.f) * 0.3), da: m(p.da, -196 - 46 * corre - Math.abs(b.f) * 0.3),
    by: p.by + w * (bal * (11 + 13 * corre) - 20 - 12 * corre), sq: p.sq * (1 - w * bal * (0.022 + 0.03 * corre)),
    incl: p.incl + w * (4 + 9 * corre + bal * 1.6), gira: p.gira + w * 7 * Math.sin(TAU * fase),
  };
}

/* ------------------------------------------------ dibujo */
export interface Extra {
  ojos?: Ojos;
  /** arrastre del pelo, los cuernos, la cola y la cangurera: de dónde venía la cabeza */
  arrastre?: P2;
  manoI?: Mano2;
  manoD?: Mano2;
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
  const [lx, ly] = ex.arrastre ?? [0, 0];
  const t = ex.t ?? 0;
  const giro = p.incl + p.dobla * 0.12;
  const panza = (yy: number) => 17 * sg * Math.exp(-(((yy + 175) / 95) ** 2));
  const R = (yy: number) => { const q = cl((yy + 282) / 206, -0.98, 0.98); return Math.sqrt(1 - q * q) * (118 + 48 * (0.5 + 0.5 * q)); };
  const camino = (q: P2[], z = 'Z') => pol(q.map(([a, b]) => W(a, b)), z);
  /** la cara gira con la cabeza; todo lo demás, con el cuerpo */
  const enCara = (x: number, y0: number, abre = 0) => { const yy = y0 + k.cy; const r = R(yy); const q = car.piel(asin(x / r) * (1 + abre * car.s * car.s), r, r); return {x: q.x + panza(yy), y: yy, z: q.z}; };
  const cara = (q: P2[], abre: number, z = 'Z') => camino(q.map(([a, b]) => { const e = enCara(a, b, abre); return [e.x, e.y] as P2; }), z);

  /* contorno de pelo: las puntas se quedan atrás del movimiento */
  const N = 40;
  let pelo = '';
  for (let i = 0; i <= N; i++) {
    const punto = (q: number, e: number): P2 => { const w = (q / N) * TAU - Math.PI / 2; const an = 118 + 48 * (0.5 + 0.5 * Math.sin((i / N) * TAU - Math.PI / 2)); const yy = -282 + Math.sin(w) * (206 + e); return W(Math.cos(w) * (an + e) + panza(yy), yy); };
    const v = punto(i, 0);
    if (!i) pelo = `M${n(v[0])} ${n(v[1])}`;
    else { const q = punto(i - 0.35, 19 + 6 * Math.sin(i * 2.4)); const o = Math.sin(t * 15 - i * 0.9) * Math.min(5, Math.hypot(lx, ly) * 0.25); pelo += `L${n(q[0] + lx * 0.55 + o)} ${n(q[1] + 5 + ly * 0.55 + o * 0.5)}L${n(v[0])} ${n(v[1])}`; }
  }

  /* piernas y pies */
  const pie = (q: number) => {
    const [la, fw, al, ro] = q < 0 ? [p.pl, p.pf, p.ps, p.pr] : [p.ql, p.qf, p.qs, p.qr];
    const [x, z] = pon(la, fw - q * 10 * Math.abs(sg) * (1 - Math.min(1, Math.abs(fw) / 40)));
    const punta = p.gira + q * 34 * (1 - 0.75 * Math.abs(sg));
    const [e, ze] = [Math.sin(punta * RAD), Math.cos(punta * RAD)];
    const T = 42 + 44 * Math.abs(e);
    const dir = e < 0 ? -1 : 1;
    const r = ro * Math.abs(e);
    const y = -al - (r > 0 ? Math.sin(r * RAD) * T * 0.8 : -Math.sin(r * RAD) * 34);
    const [hx, hy] = W(pon(q * 58, 0)[0], -112);
    const suela = p.planta > 0.5;
    const [ax, ay] = suela ? [x, y - 44] : [x - dir * Math.sin(r * RAD) * 20, y - 34];
    const rod: P2 = [(hx + ax) / 2 + sg * cl(110 - Math.hypot(hx - ax, hy - ay), 0, 60) * 0.7, (hy + ay) / 2];
    const garras = ze > -0.35 ? [0.2, 0.52, 0.84].map((v) => (Math.abs(e) < 0.3 ? (v - 0.52) * 1.75 * T : v * T)).map((c0) => f(`M${n(c0 - 9)} 2Q${n(c0)} -24 ${n(c0 + 9)} 2Z`, C.crema, 5)).join('') : raya(`M${n(-T * 0.2)} -8q8 -10 18 0`, 5);
    const zapato = suela
      ? g(`translate(${n(x)} ${n(y)}) rotate(${n(q * 11 + ro)})`, pieza(`up${q}`, 'M-43 -46C-45 -98 -26 -118 0 -118C27 -118 45 -98 43 -46C42 -14 24 0 0 0C-24 0 -42 -14 -43 -46Z', OSC, L, el(0, -40, 25, 26, '#2cbfa2') + [-21, 0, 21].map((a) => el(a, -88 + Math.abs(a) * 0.25, 9, 11, '#2cbfa2')).join('')) + [-24, 0, 24].map((a) => f(`M${a - 9} ${-108 + Math.abs(a) * 0.35}Q${a} ${-136 + Math.abs(a) * 0.35} ${a + 9} ${-108 + Math.abs(a) * 0.35}Z`, C.crema, 5)).join(''))
      : g(`translate(${n(x)} ${n(y)}) scale(${dir} 1) rotate(${n(r)})`, pieza(`up${q}`, `M-42 0Q-46 -46 0 -46Q${n(T - 2)} -46 ${n(T)} 0Z`, OSC, L) + garras);
    return {z, svg: fideo([[hx, hy], rod, [ax, ay]], 46, COL, L) + zapato};
  };

  /* brazos con codo: el largo no cambia, se dobla */
  const brazo = (q: number) => {
    const m = q < 0 ? [p.ml, p.mf, p.ma] : [p.dl, p.df, p.da];
    const [ox, hz] = pon(q * 108, 0);
    const h = W(ox, -306);
    const [mx, mz] = pon(m[0], m[1]);
    const enC = W(mx, m[2]);
    const a: P2 = [enC[0] + (mx - enC[0]) * p.ms + lx * 0.25, enC[1] + (m[2] - enC[1]) * p.ms + ly * 0.25];
    const [dx, dy] = [a[0] - h[0], a[1] - h[1]];
    const d = Math.hypot(dx, dy) || 1;
    const saca = Math.sqrt(Math.max(0, 76 * 76 - (d / 2) ** 2)) * 1.2;
    const [nx, ny] = [-dy / d, dx / d];
    const lado = Math.tanh(3 * (nx * (q * cg - sg * 0.9) + ny * 0.55));
    const c: P2[] = [h, [(h[0] + a[0]) / 2 + nx * saca * lado, (h[1] + a[1]) / 2 + ny * saca * lado], a];
    const pul = [0.62, 0.72, 0.82].map((v, i) => { const [p1, p2] = [enCurva(c, v - 0.01), enCurva(c, v + 0.01)]; const l = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) || 1; const [ux, uy] = [-(p2[1] - p1[1]) / l, (p2[0] - p1[0]) / l]; const D = `M${n(p1[0] - ux * 23)} ${n(p1[1] - uy * 23)}L${n(p1[0] + ux * 23)} ${n(p1[1] + uy * 23)}`; return raya(D, 15) + raya(D, 7.5, [C.lima, C.rosa, C.amar][i]); }).join('');
    const z = hz * 0.7 + mz * 0.3;
    const pulgar = Math.abs(sg) > 0.5 ? -Math.sign(sg) : q * Math.sign(cg || 1) * (m[2] > -300 ? -1 : 1);
    return {z, svg: fideo(c, 40, COL, L) + (z >= 28 ? el(h[0], h[1] - 7, 28, 23, COL) + raya(`M${n(h[0] - 20)} ${n(h[1] - 24)}l9 14l11 -13l11 14l9 -13`, 5.5, OSC) : '') + mano2(a[0], a[1], final(c), pulgar, (q < 0 ? ex.manoI : ex.manoD) ?? 'palma', COL, L * 0.9) + pul};
  };

  /* cuernos */
  const cuerno = (q: number) => {
    const [x0, z] = car.pon(q * 62, 0);
    const [h] = car.pon(q, 0);
    const [x, y] = W(x0, -470);
    const a = Math.abs(h);
    const [px, py] = [h * 44 - car.s * 16, -76];
    const [l, r]: P2[] = h > 0 ? [[-28 + 14 * a, -28 - 16 * a], [28 + 18 * a, -28 + 14 * a]] : [[-28 - 18 * a, -28 + 14 * a], [28 - 14 * a, -28 - 16 * a]];
    const [ba, bc]: P2[] = [[-24, 22], [24, 22]];
    const franja = [0.2, 0.47, 0.73].map((v) => { const [p1, p2] = [enCurva([ba, l, [px, py]], v), enCurva([bc, r, [px, py]], v)]; return `M${n(p1[0] - 4)} ${n(p1[1])}Q${n((p1[0] + p2[0]) / 2)} ${n((p1[1] + p2[1]) / 2 + 7)} ${n(p2[0] + 4)} ${n(p2[1])}`; }).join('');
    return {z, svg: g(`translate(${n(x)} ${n(y)}) rotate(${n(giro + cl(lx * 0.35, -12, 12) + q * cl(ly * 0.25, -9, 9))})`, pieza(`uc${q}`, `M${ba}Q${n(l[0])} ${n(l[1])} ${n(px)} ${py}Q${n(r[0])} ${n(r[1])} ${bc}Z`, C.crema, L, raya(franja, 9, C.nar)))};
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
  const ojosV = [ojo('uo1', -38, -402, 46, -1), ojo('uo2', 44, -394, 35, 1)];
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
    return pieza('um', cara([...sup, ...inf], 0.45), '#4a1040', L, leng + colm + colmA)
      + (k.lengua > 0.05 ? pieza('ul', cara([[-6, abj - 14], ...curva([-6, abj - 14], [-10, abj + 58 * k.lengua], [16, abj + 58 * k.lengua]), ...curva([16, abj + 58 * k.lengua], [42, abj + 58 * k.lengua], [38, abj - 14])], 0.45), '#ff6f9f', L * 0.8, raya(cara([[15, abj - 10], [16, abj + 34 * k.lengua]], 0.45, ''), 4)) : '');
  })();

  /* pelaje, barriga, cinturón, cangurera, broche y cola */
  const marca = ([fi, yy]: number[]) => { const q = piel(fi, R(yy), R(yy)); if (q.z < 0.2) return ''; const [x, y] = W(q.x + panza(yy), yy); return raya(`M${n(x - 11 * q.z)} ${n(y)}l${n(10 * q.z)} 20l${n(12 * q.z)} -18`, 5.5, OSC); };
  const mancha = ([fi, yy, r]: number[]) => { const q = piel(fi, R(yy), R(yy)); if (q.z < 0.1) return ''; const [x, y] = W(q.x + panza(yy), yy); return el(x, y, r * (0.45 + 0.55 * q.z), r, OSC); };
  const marcas = [[-68, -330], [58, -306], [-76, -236], [70, -220], [0, -474], [110, -350], [-112, -296], [146, -270], [-150, -350], [180, -300], [168, -400], [-128, -210], [132, -205], [-164, -240], [-100, -420]].map(marca).join('')
    + [[-62, -400, 13], [66, -382, 16], [80, -350, 9], [-76, -372, 8], [-140, -392, 15], [150, -340, 12], [-158, -365, 8], [172, -205, 14], [-172, -186, 8]].map(mancha).join('');
  const enCuerpo = (q: P2[], abre: number) => camino(q.map(([a, yy]) => { const r = R(yy); const e = piel(asin(a / r) * (1 + abre * sg * sg), r, r); return [e.x + panza(yy), yy] as P2; }));
  const barriga = piel(0, 1, 1).z > -0.3 ? enCuerpo([...curva([-104, -182], [-104, -274], [0, -274]), ...curva([0, -274], [104, -274], [104, -182]), ...curva([104, -182], [104, -90], [0, -90]), ...curva([0, -90], [-104, -90], [-104, -182])], 0.15) : '';
  const cint = (y0: number, m: number, a: number) => Array.from({length: 13}, (_, i): P2 => { const v = -1 + i / 6; return [v * a + panza(y0), y0 + m * (1 - v * v)]; });
  const sombra = camino([...curva([70, -520], [124, -400], [126, -270]), ...curva([126, -270], [130, -110], [-40, -40]), [240, -40], [240, -520]]);
  const bolsa = () => {
    const a = 53 * Math.abs(cg) + 27 * Math.abs(sg);
    const x = sg * (R(-118) + 22) + panza(-118);
    const [X, Y] = W(x, -140);
    const dx = 5 * Math.abs(cg);
    return {z: p.echa > 0.45 ? -1 : cg, svg: g(`translate(${n(X)} ${n(Y)}) rotate(${n(p.incl + cl(-lx * 0.45, -16, 16))}) translate(0 ${n(cl(ly * 0.3, -7, 7))})`, pieza('ug', `M${n(-a - 3)} -6Q0 8 ${n(a + 3)} -6L${n(a - dx)} 56Q0 68 ${n(-a + dx)} 56Z`, C.rosa, L, raya(`M${n(-a - 8)} 18Q0 32 ${n(a + 8)} 18`, 5) + (cg > 0.3 ? g(`translate(0 140) scale(${n(cg)} 1)`, f('M4 -112L-10 -94H0L-5 -80L12 -98H2Z', C.lima, 3) + raya('M30 -115v16', 5, C.amar)) : '')))};
  };
  const bo = bolsa();
  const [brx, bry] = W(-sg * R(-150), -146);
  const broche = -cg > 0.2 ? g(`translate(${n(brx)} ${n(bry)}) rotate(${n(p.incl)}) scale(${n(-cg)} 1)`, `<rect x="-26" y="-17" width="52" height="34" rx="8" fill="${C.lima}" stroke="${INK}" stroke-width="6"/>` + raya('M0 -12V12', 5)) : '';
  const cola = (() => { const [X, Y] = W(-sg * (R(-120) + 16) + panza(-120), -92); return {z: -cg, svg: cg > 0.5 ? '' : g(`translate(${n(X + lx * 0.3)} ${n(Y + ly * 0.3)}) rotate(${n(-sg * 24 + p.incl + lx * 0.5)})`, f(`M${Array.from({length: 22}, (_, i) => { const w = (i / 22) * TAU; const r = i % 2 ? 37 : 26; return `${n(Math.cos(w) * r)} ${n(Math.sin(w) * r)}`; }).join('L')}Z`, COL, L) + raya('M-12 -6l9 16l11 -15', 5.5, OSC))}; })();

  const [pies, brazos, cuernos] = [[-1, 1].map(pie), [-1, 1].map(brazo), [-1, 1].map(cuerno)].map((a) => a.sort((p1, p2) => p1.z - p2.z));
  const atras = bo.z < 0.05 && Math.abs(sg) < 0.98;
  const tronco = cuernos.map((q) => q.svg).join('') + (atras && p.echa < 0.5 ? bo.svg : '') + (cola.z < 0.05 ? cola.svg : '')
    + pieza('ub', pelo, COL, L, (barriga && p.echa < 0.6 ? f(barriga, '#d5ffe9', 0, `opacity="${n(1 - p.echa * 1.6)}"`) : '') + marcas, sombra)
    + (p.echa < 0.6 ? pieza('uf', camino([...cint(-178, 30, 139), ...cint(-152, 30, 131).reverse()]), '#6a35e8', L * 0.8) : '') + broche
    + (atras || p.echa > 0.5 ? '' : bo.svg) + (cola.z >= 0.05 ? cola.svg : '') + ojosV.join('') + boca;
  const todoPies = pies.map((q) => q.svg).join('');
  const sentado = p.sienta > 0.5;
  return g(`translate(0 ${n(-p.alt)})`, (sentado ? '' : todoPies) + brazos.filter((q) => q.z < 28).map((q) => q.svg).join('') + tronco + (sentado ? todoPies : '') + (ex.bulto ?? '') + brazos.filter((q) => q.z >= 28).map((q) => q.svg).join(''));
}
