import {H, W} from '../theme';
import type {CosmosBg} from '../types';
import {Particles, clamp01, glow, norm, rng, smooth, sub, track, type V3, type View, viewAt} from './core';

/** Puntos con nombre que cada simulación expone para colgarles etiquetas. */
export type Anchors = Record<string, V3>;
export interface Tex {
  w: number;
  h: number;
  data: Uint8ClampedArray;
}

const VIOLET = '150,90,255';
const once = <T,>(make: () => T) => {
  let v: T | undefined;
  return () => (v ??= make());
};
const gauss = (r: () => number) => r() + r() + r() + r() - 2;

/* ------------------------------------------------------------------ piezas */

const starField = once(() => {
  const r = rng(5);
  const n = 3400;
  const a = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const z = r() * 2 - 1;
    const t = r() * Math.PI * 2;
    const q = Math.sqrt(1 - z * z);
    a.set([q * Math.cos(t), z, q * Math.sin(t), Math.pow(r(), 5) * 5 + 0.22], i * 4);
  }
  return a;
});

function stars(P: Particles, gain = 1) {
  const s = starField();
  const e = P.v.eye;
  for (let i = 0; i < s.length; i += 4) P.add(e[0] + s[i] * 900, e[1] + s[i + 1] * 900, e[2] + s[i + 2] * 900, 0.82, 0.9, 1, s[i + 3] * gain);
}

/** r, ángulo, altura, rgb, brillo */
const galaxy = once(() => {
  const n = 250000;
  const R = 16;
  const r = rng(7);
  const a = new Float32Array(n * 7);
  for (let i = 0; i < n; i++) {
    const kind = r();
    let rad: number;
    let th: number;
    let y: number;
    let c: V3;
    let b: number;
    if (kind < 0.22) {
      rad = Math.abs(gauss(r)) * 2.6 + 0.12;
      th = r() * Math.PI * 2;
      y = gauss(r) * 0.8 * Math.exp(-rad / 3.2);
      c = [1, 0.76, 0.4];
      b = 0.2;
    } else {
      const u = Math.pow(r(), 0.75);
      rad = R * (0.08 + 0.95 * u) + gauss(r) * 0.4;
      rad = Math.max(0.4, rad);
      const inArm = kind < 0.86;
      th =
        Math.floor(r() * 4) * (Math.PI / 2) +
        2.6 * Math.log(rad / (R * 0.08)) +
        (inArm ? gauss(r) * (0.24 + 0.26 * u) : r() * Math.PI * 2);
      // grumos: cúmulos de estrellas a lo largo del brazo
      const clump = Math.sin(th * 9 + rad * 2.3) * Math.sin(rad * 3.1 + th * 2) > 0.55;
      y = gauss(r) * 0.2;
      const m = Math.min(1, u * 1.5);
      const hii = clump && r() < 0.08;
      c = hii ? [1, 0.36, 0.42] : [1, 0.76 + 0.08 * m, 0.4 + 0.26 * m];
      b = (inArm ? (clump ? 0.6 : 0.4) : 0.17) * (1 - u * 0.4) * (r() < 0.02 ? 5 : 1);
    }
    a.set([rad, th, y, c[0], c[1], c[2], b], i * 7);
  }
  return a;
});

const sphere = once(() => {
  const n = 46000;
  const a = new Float32Array(n * 3);
  const ga = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n;
    const q = Math.sqrt(1 - y * y);
    a.set([q * Math.cos(ga * i), y, q * Math.sin(ga * i)], i * 3);
  }
  return a;
});

/** Burbuja: volumen translúcido con borde brillante (canvas) + red de puntos en su superficie. */
function bubbleSkin(P: Particles, c: V3, R: number, t: number, gain: number) {
  if (R <= 0) return;
  const s = sphere();
  const near = Math.min(1, R / 3);
  for (let i = 0; i < s.length; i += 3) {
    const x = s[i];
    const y = s[i + 1];
    const z = s[i + 2];
    const w = 0.5 + 0.5 * Math.sin(x * 9 + t * 1.6) * Math.sin(y * 11 - t * 1.1) * Math.sin(z * 8 + t);
    const k = 1 + 0.012 * Math.sin(x * 6 + t * 2) * Math.sin(z * 7 - t * 1.4);
    P.add(c[0] + x * R * k, c[1] + y * R * k, c[2] + z * R * k, 0.62, 0.36, 1, (0.08 + 0.5 * w * w * w) * gain * near);
  }
}
/** `flat`: corte de la esfera a la distancia de su centro (pared que cruza un objeto), no su silueta. */
function bubbleGlass(ctx: CanvasRenderingContext2D, v: View, c: V3, R: number, alpha: number, flat = false) {
  if (R <= 0 || alpha <= 0) return;
  const d = Math.hypot(...sub(c, v.eye));
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  if (!flat && d <= R * 1.002) {
    // la cámara ya está adentro
    ctx.fillStyle = `rgba(96,40,210,${0.2 * alpha})`;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
    return;
  }
  const p = v.proj(c);
  if (p[2] <= 0) {
    ctx.restore();
    return;
  }
  const r = flat ? (v.F * R) / p[2] : (v.F * R) / Math.sqrt(d * d - R * R);
  const g = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], r * 1.12);
  const e = 1 / 1.12;
  g.addColorStop(0, `rgba(96,40,210,${0.2 * alpha})`);
  g.addColorStop(e * 0.75, `rgba(98,45,220,${0.24 * alpha})`);
  g.addColorStop(e * 0.95, `rgba(140,80,255,${0.5 * alpha})`);
  g.addColorStop(e * 0.992, `rgba(228,196,255,${0.95 * alpha})`);
  g.addColorStop(e * 1.01, `rgba(170,90,255,${0.42 * alpha})`);
  g.addColorStop(1, 'rgba(120,60,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

/** Polvo suelto entre la cámara y el disco: da profundidad cuando la cámara viaja. */
const motes = once(() => {
  const r = rng(91);
  const n = 9000;
  const a = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const q = 30 * Math.sqrt(r());
    const th = r() * Math.PI * 2;
    a.set([q * Math.cos(th), (r() - 0.35) * 26, q * Math.sin(th), 0.3 + 1.5 * Math.pow(r(), 6)], i * 4);
  }
  return a;
});
const heroes = once(() => {
  const r = rng(23);
  return Array.from({length: 34}, () => ({
    rad: 3.5 + 12 * r(),
    th: r() * Math.PI * 2,
    y: 0.3 + 1.6 * r(),
    size: 0.35 + 0.45 * r(),
    speed: 2.5 + 3.5 * r(),
    wait: 0.35 + 1.5 * r(),
    rgb: r() < 0.6 ? '190,215,255' : '255,214,150',
  }));
});

/* ------------------------------------------------------------------ simulaciones */

/** Galaxia; con `bubble` una burbuja crece (o se encoge) y apaga las estrellas que toca. */
function simGalaxy(ctx: CanvasRenderingContext2D, bg: CosmosBg, t: number, v: View, before: View): Anchors {
  const ev = bg.ev ?? {};
  const P = new Particles(v, before);
  stars(P);
  // de lejos las partículas se amontonan: menos brillo por partícula para no quemar
  const far = Math.pow(Math.max(1, Math.hypot(...v.eye) / 46), -1.5);
  const m = motes();
  for (let i = 0; i < m.length; i += 4) P.add(m[i] + Math.sin(t * 0.4 + i) * 0.5, m[i + 1] + Math.sin(t * 0.5 + i * 1.7) * 0.3, m[i + 2], 0.8, 0.86, 1, m[i + 3] * far);
  // ondas que recorren el disco desde el centro
  const waves = [ev.wave, ev.wave2].flatMap((w, i) => (w !== undefined && t > w && t < w + 2.2 ? [{r: (t - w) * 13, k: 1 - (t - w) / 2.2, c: i ? [1, 0.86, 0.5] : [0.7, 0.45, 1]}] : []));
  const g = galaxy();
  // el giro se detiene en ev.stop
  const st = ev.stop;
  const spin = st === undefined || t < st - 0.5 ? t : st - 0.5 + 0.5 * smooth(0, 1, (t - st + 0.5) / 1) * 1;
  const c = bg.bubbleAt ?? [0, 0, 0];
  const R = bg.bubble ? track(bg.bubble, t) : 0;
  const shell = 0.35 + R * 0.05;
  // ev.fast: una vuelta completa extra, como tiempo que pasa volando
  const lap = ev.fast === undefined ? 0 : 2 * Math.PI * (1 - smooth(ev.fast, ev.fast + 2.8, t));
  for (let i = 0; i < g.length; i += 7) {
    const rad = g[i];
    const th = g[i + 1] + lap - (1.35 * spin) / (rad + 1.5);
    const x = rad * Math.cos(th);
    const z = rad * Math.sin(th);
    let y = g[i + 2];
    let s = g[i + 6] * 1.05 * far;
    let cr = g[i + 3];
    let cg = g[i + 4];
    let cb = g[i + 5];
    for (const w of waves) {
      const q = w.k * Math.exp(-((rad - w.r) * (rad - w.r)) / 1.6);
      if (q < 0.01) continue;
      y += 1.7 * q;
      s *= 1 + 1.6 * q;
      cr += (w.c[0] - cr) * q;
      cg += (w.c[1] - cg) * q;
      cb += (w.c[2] - cb) * q;
    }
    if (R > 0) {
      const d = Math.hypot(x - c[0], y - c[1], z - c[2]) - R;
      if (d < 0) {
        const k = Math.exp(d / shell);
        s *= 0.07 + 2.6 * k;
        cr = 0.62;
        cg = 0.4;
        cb = 1;
      }
    }
    P.add(x, y, z, cr, cg, cb, s);
  }
  bubbleSkin(P, c, R, t, 1);
  P.develop(ctx, 1.1, 1);
  const anchors: Anchors = {center: v.proj([0, 0, 0]), sun: v.proj([8.2 * Math.cos(-1.9), 0, 8.2 * Math.sin(-1.9)])};
  bubbleGlass(ctx, v, c, R, clamp01(R * 1.5));
  if (bg.star) {
    // compañeras de la estrella: giran con el disco, titilan y se apagan una tras otra después de ella
    for (const h of heroes()) {
      const th = h.th - (1.35 * spin) / (h.rad + 1.5);
      const q = v.proj([h.rad * Math.cos(th), h.y, h.rad * Math.sin(th)]);
      if (q[2] < 1) continue;
      const gone = (ev.starOff ?? 1e9) + h.wait;
      const lit = (1 - smooth(gone, gone + 0.18, t)) * (ev.starOn === undefined ? 1 : smooth(ev.starOn, ev.starOn + 1, t));
      const size = Math.min(70, (h.size * v.F) / q[2]);
      glow(ctx, q[0], q[1], size, h.rgb, lit * (0.62 + 0.38 * Math.sin(t * h.speed + h.th * 5)), 0.08);
      const k = clamp01((t - gone) / 0.7);
      if (k > 0 && k < 1) {
        ctx.strokeStyle = `rgba(178,130,255,${0.7 * (1 - k)})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(q[0], q[1], 6 + 52 * Math.sqrt(k), 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    // estrella que se apaga
    const p = v.proj(bg.star);
    const off = ev.starOff ?? 1e9;
    const on = (1 - smooth(off, off + 0.22, t)) * (ev.starOn === undefined ? 1 : smooth(ev.starOn, ev.starOn + 1, t));
    const tw = 0.92 + 0.08 * Math.sin(t * 9);
    glow(ctx, p[0], p[1], 90, '190,215,255', 0.95 * on * tw, 0.07);
    const k = clamp01((t - off) / 1.1);
    if (k > 0 && k < 1) {
      ctx.strokeStyle = `rgba(178,130,255,${0.8 * (1 - k)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p[0], p[1], 10 + 95 * Math.sqrt(k), 0, Math.PI * 2);
      ctx.stroke();
    }
    anchors.star = p;
  }
  if (bg.point) {
    // punto violeta: nace en ev.point y late; con ev.blink parpadea a lo lejos
    const p = v.proj(bg.point);
    const born = smooth(ev.point ?? 0, (ev.point ?? 0) + 0.7, t);
    const beat = ev.blink === undefined ? 0.85 + 0.15 * Math.sin((t - (ev.point ?? 0)) * 7) : 0.62 + 0.7 * Math.pow(Math.max(0, Math.sin((t - ev.blink) * 5.2)), 3);
    const size = (bg.pointSize ?? 120) * (0.4 + 0.6 * born) * (ev.flare === undefined ? 1 : 1 + 7 * smooth(ev.flare, ev.flare + 0.6, t));
    if (p[2] > 0) glow(ctx, p[0], p[1], size, VIOLET, born * beat * (ev.die === undefined ? 1 : 1 - smooth(ev.die, ev.die + 0.6, t)), 0.09);
    anchors.point = p;
  }
  return anchors;
}

/** Paisaje de energía: valle alto (donde quizá estamos), barrera y valle profundo. Los puntos son máximos y mínimos. */
const KNOTS: Array<[number, number]> = [
  [-13, 12],
  [-4.2, 3],
  [-0.6, 4.7],
  [5.4, -6],
  [13, 9],
];
export const height = (x: number, z = 0) => {
  let y = KNOTS[KNOTS.length - 1][1];
  if (x <= KNOTS[0][0]) y = KNOTS[0][1];
  else
    for (let i = 0; i < KNOTS.length - 1; i++) {
      const [a, ya] = KNOTS[i];
      const [b, yb] = KNOTS[i + 1];
      if (x <= b) {
        y = ya + (yb - ya) * smooth(a, b, x);
        break;
      }
    }
  return y + z * z * 0.045;
};
function simValley(ctx: CanvasRenderingContext2D, bg: CosmosBg, t: number, v: View): Anchors {
  const ev = bg.ev ?? {};
  const P = new Particles(v);
  stars(P, 0.7);
  const r = rng(31);
  const grow = smooth(ev.build ?? -1, (ev.build ?? -1) + 1.3, t);
  // posición de la esfera: se mece, casi salta (ev.almost) y cae (ev.drop)
  const sway = (u: number) => {
    const amp = 0.55 + (ev.almost === undefined ? 0 : 2.0 * Math.exp(-Math.pow((u - ev.almost) / 0.75, 2)));
    return -4.2 + amp * Math.sin(ev.almost === undefined ? u * 2.1 : (u - ev.almost) * 2.1 + Math.PI / 2);
  };
  let bx = sway(t);
  if (ev.drop !== undefined && t > ev.drop - 0.9) {
    const a = ev.drop - 0.9;
    const k = clamp01((t - a) / 0.9); // sube la barrera
    const f = clamp01((t - ev.drop) / 0.75); // y se despeña
    const x0 = sway(a);
    bx = f > 0 ? -0.6 + 6 * f * f : x0 + (-0.6 - x0) * (1 - (1 - k) * (1 - k));
  }
  // la superficie nunca está quieta: la recorre un oleaje leve
  const swell = (x: number, z: number) => 0.13 * Math.sin(x * 1.25 - t * 2.6) * Math.sin(z * 0.8 + t * 1.7);
  const by = height(bx) + swell(bx, 0) + (bg.poster ? 0.95 : 0.62);
  for (let i = 0; i < 210000; i++) {
    const row = i % 5 !== 0;
    // 4 de cada 5 puntos forman líneas de nivel; el resto es polvo de la superficie
    const x = -13 + 26 * r();
    const z = row ? -8 + 16 * (Math.floor(r() * 41) / 40) : -8 + 16 * r();
    const jit = r();
    const y = height(x, z) + swell(x, z);
    const run = (((x * 0.8 + z * 0.35 - t * 5.5) % 11) + 11) % 11;
    const e = clamp01((y + 6) / 12);
    const reveal = clamp01(grow * 1.6 - Math.abs(x + 4.2) / 24);
    if (reveal <= 0) continue;
    const d2 = (x - bx) * (x - bx) + z * z;
    const lit = 1 + 5 * Math.exp(-d2 / 2.2) + 1.5 * Math.exp(-((run - 5.5) * (run - 5.5)) / 0.5);
    const yy = y - (1 - reveal) * (3 + jit * 6);
    P.add(x, yy + (jit - 0.5) * 0.05, z, 0.42 + 0.58 * e, 0.26 + 0.5 * e, 1 - 0.62 * e, (row ? 0.36 : 0.2) * lit * reveal * reveal);
  }
  P.develop(ctx, bg.poster ? 1.8 : 1.05, 0.9);
  const b = v.proj([bx, by, 0]);
  const k = v.F / Math.max(b[2], 1);
  glow(ctx, b[0], b[1], k * 3.4 * grow, '255,205,95', (bg.poster ? 0.6 : 0.95) * grow, 0.17);
  if (bg.poster) {
    // en una imagen fija la pelota necesita borde: esfera con luz de arriba a la izquierda
    const br = k * 1.05;
    const g = ctx.createRadialGradient(b[0] - br * 0.35, b[1] - br * 0.4, br * 0.1, b[0], b[1], br);
    g.addColorStop(0, '#fffdf0');
    g.addColorStop(0.45, '#ffd65c');
    g.addColorStop(1, '#c9781c');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(b[0], b[1], br, 0, Math.PI * 2);
    ctx.fill();
  }
  if (ev.drop !== undefined) {
    // destello al tocar fondo
    const hit = ev.drop + 0.75;
    const f = smooth(hit - 0.05, hit + 0.55, t);
    if (f > 0) glow(ctx, b[0], b[1], 200 + 2600 * f, VIOLET, f, 0.05 + 0.5 * f);
  }
  return {ball: b, high: v.proj([-4.2, height(-4.2), 0]), low: v.proj([5.4, height(5.4, 4), 4])};
}

/** Átomo: núcleo y nube de electrones; la pared pasa de izquierda a derecha en ev.break y lo vuelve polvo. */
const atom = once(() => {
  const r = rng(77);
  const n = 150000;
  const a = new Float32Array(n * 10);
  const dir = (): V3 => {
    const z = r() * 2 - 1;
    const th = r() * Math.PI * 2;
    const q = Math.sqrt(1 - z * z);
    return [q * Math.cos(th), z, q * Math.sin(th)];
  };
  const nuc = Array.from({length: 14}, () => dir().map((c) => c * 0.62 * Math.cbrt(0.25 + 0.75 * r())) as V3);
  for (let i = 0; i < n; i++) {
    let p: V3;
    let c: V3;
    let b: number;
    if (i < 26000) {
      const k = i % nuc.length;
      const d = dir();
      p = [nuc[k][0] + d[0] * 0.3, nuc[k][1] + d[1] * 0.3, nuc[k][2] + d[2] * 0.3];
      c = k % 2 ? [1, 0.45, 0.2] : [1, 0.78, 0.36];
      b = 0.16;
    } else {
      let d = dir();
      const lobe = i % 3;
      let rad: number;
      if (i % 4 === 0) rad = 2.3 + gauss(r) * 0.35;
      else {
        // lóbulos: nubes de probabilidad, no órbitas de planetario
        while (r() > Math.pow(Math.abs(d[lobe]), 5)) d = dir();
        rad = 4.3 + gauss(r) * 2;
      }
      p = [d[0] * rad, d[1] * rad, d[2] * rad];
      c = i % 4 === 0 ? [0.45, 0.85, 1] : lobe === 0 ? [0.36, 0.62, 1] : lobe === 1 ? [0.5, 0.8, 1] : [0.42, 0.95, 0.95];
      b = i % 4 === 0 ? 0.3 : 0.5;
    }
    const e = dir();
    a.set([...p, ...c, b, e[0], e[1], e[2]], i * 10);
  }
  return a;
});
function simAtom(ctx: CanvasRenderingContext2D, bg: CosmosBg, t: number, v: View): Anchors {
  const br = bg.ev?.break ?? 1e9;
  const P = new Particles(v);
  stars(P, 0.6);
  const a = atom();
  const rot = t * 0.55;
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  for (let i = 0; i < a.length; i += 10) {
    let x = a[i] * c - a[i + 2] * s;
    let z = a[i] * s + a[i + 2] * c;
    let y = a[i + 1];
    let cr = a[i + 3];
    let cg = a[i + 4];
    let cb = a[i + 5];
    let b = a[i + 6];
    const dt = t - br - ((x + 7) / 14) * 1.1;
    if (dt > 0) {
      const k = 1 - Math.exp(-dt * 1.5);
      const q = 0.35 + 0.65 * Math.abs(a[i + 8]);
      x += (a[i + 7] * 4.2 + x * 0.25 + 2.4) * k * q;
      y += (a[i + 8] * 4.2 + y * 0.25 + Math.sin(x * 1.3 + dt) * 0.6) * k * q;
      z += (a[i + 9] * 4.2 + z * 0.25) * k * q;
      const m = clamp01(dt * 2.4);
      cr += (0.66 - cr) * m;
      cg += (0.36 - cg) * m;
      cb += (1 - cb) * m;
      b *= (1 + 3.5 * Math.exp(-dt * 7)) * Math.exp(-dt * 0.12);
    }
    P.add(x, y, z, cr, cg, cb, b);
  }
  P.develop(ctx, 1.1, 1);
  // la pared, vista de canto
  const wx = -7 + ((t - br) / 1.1) * 14;
  if (t > br - 0.35 && wx < 26) {
    const p = v.proj([wx, 0, 0]);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(p[0] - 420, 0, p[0] + 40, 0);
    g.addColorStop(0, 'rgba(110,50,240,0)');
    g.addColorStop(0.8, 'rgba(130,70,255,0.3)');
    g.addColorStop(0.915, 'rgba(235,210,255,0.85)');
    g.addColorStop(1, 'rgba(150,80,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(p[0] - 420, 0, 460, H);
    ctx.restore();
  }
  return {center: v.proj([0, 0, 0]), cloud: v.proj([0, 5, 0])};
}

/** Tierra de partículas (colores de la NASA). La luz de aviso y la pared llegan casi juntas en ev.hit. */
function simEarth(ctx: CanvasRenderingContext2D, bg: CosmosBg, t: number, v: View, tex: Tex): Anchors {
  const hit = bg.ev?.hit ?? 1e9;
  const P = new Particles(v);
  stars(P);
  const sun = norm([0.2, 0.42, 0.88]);
  const n = 420000;
  // de cerca los puntos se separan: más luz por punto para que la Tierra no se oscurezca
  const pc = v.proj([0, 0, 0])[2];
  const near = (230000 / n) * Math.min(4, Math.max(1, Math.pow(v.F / Math.sqrt(Math.max(0.01, pc * pc - 1)) / 260, 2)));
  const ga = Math.PI * (3 - Math.sqrt(5));
  const jr = rng(11); // desorden mínimo: evita el moiré de la retícula
  const rot = 2.68 + t * 0.1;
  // pared: esfera enorme que viene de arriba a la izquierda, a la misma profundidad que la Tierra
  const c: V3 = [-12, 8.5, 1];
  const D = Math.hypot(...c);
  const R = Math.max(0.1, D + (t - hit) * (t < hit - 1 ? 3.2 : 2) + (t < hit - 1 ? 1.2 : 0));
  const L = R + (bg.poster ? 0 : 0.3); // la luz le saca una ventaja mínima
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + jr())) / n;
    const q = Math.sqrt(1 - y * y);
    const lon = ga * i + (jr() - 0.5) * 0.012;
    const x = q * Math.cos(lon + rot);
    const z = q * Math.sin(lon + rot);
    if (x * (v.eye[0] - x) + y * (v.eye[1] - y) + z * (v.eye[2] - z) < 0) continue;
    const u = (((-lon / (2 * Math.PI)) % 1) + 1) % 1;
    const k = (Math.min(tex.h - 1, Math.floor((Math.acos(y) / Math.PI) * tex.h)) * tex.w + Math.floor(u * tex.w)) * 4;
    const light = Math.max(0.035, x * sun[0] + y * sun[1] + z * sun[2]);
    const w = Math.pow(tex.data[k] / 255, 1.5);
    const wg = Math.pow(tex.data[k + 1] / 255, 1.5);
    const wb = Math.pow(tex.data[k + 2] / 255, 1.35);
    let s = light * (bg.poster ? 2.6 : 1.7);
    let r = w + 0.02;
    let g = wg + 0.035;
    let b = wb + 0.09;
    const d = Math.hypot(x - c[0], y - c[1], z - c[2]);
    if (d < L && d > R) {
      r = 1;
      g = 0.82;
      b = 0.42;
      s = 1.1;
    } else if (d < R) {
      const m = Math.exp(-(R - d) / (bg.poster ? 0.16 : 0.4)); // en la portada el frente es lo más brillante
      r = 0.6;
      g = 0.35;
      b = 1;
      s = 0.1 + 1.1 * m;
      if (bg.poster) {
        // filo encendido en el frente
        const e = Math.exp(-(R - d) / 0.035);
        r += 0.6 * e;
        g += 0.6 * e;
        s = 0.07 + 0.9 * m + 9 * e;
      }
    }
    P.add(x, y, z, r, g, b, s * 1.5 * near);
  }
  P.develop(ctx, 1.15, 0.75);
  const p = v.proj([0, 0, 0]);
  const er = (v.F * 1) / Math.sqrt(Math.max(0.01, p[2] * p[2] - 1));
  if (R < D + 1) {
    // atmósfera
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(p[0], p[1], er * 0.9, p[0], p[1], er * 1.16);
    g.addColorStop(0, 'rgba(70,150,255,0)');
    g.addColorStop(0.36, 'rgba(110,185,255,0.42)');
    g.addColorStop(1, 'rgba(60,130,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(p[0] - er * 1.3, p[1] - er * 1.3, er * 2.6, er * 2.6);
    ctx.restore();
  }
  bubbleGlass(ctx, v, c, R, smooth(hit - 2.6, hit - 1.4, t) * (bg.poster ? 0.55 : 1), true);
  // frente de luz: línea dorada justo delante de la pared
  const q = v.proj(c);
  if (q[2] > 0 && !bg.poster) {
    const lr = (v.F * L) / q[2];
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = `rgba(255,226,140,${0.9 * smooth(hit - 2.4, hit - 1.2, t)})`;
    ctx.lineWidth = 5;
    ctx.shadowColor = '#ffd65c';
    ctx.shadowBlur = 24;
    ctx.beginPath();
    ctx.arc(q[0], q[1], lr, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  const mex = [23.6, -102.5].map((d) => (d * Math.PI) / 180);
  const ml = -(mex[1] + Math.PI) + rot;
  return {mexico: v.proj([Math.cos(mex[0]) * Math.cos(ml), Math.sin(mex[0]), Math.cos(mex[0]) * Math.sin(ml)]), earth: p, edge: [p[0] - er * 0.7, p[1] + er * 0.7, p[2]]};
}

export function drawCosmos(ctx: CanvasRenderingContext2D, bg: CosmosBg, t: number, tex?: Tex | null): Anchors {
  const v = viewAt(bg.cam, t, bg.fov ?? 1500, bg.centerY ?? 1040);
  if (bg.sim === 'valley') return simValley(ctx, bg, t, v);
  if (bg.sim === 'atom') return simAtom(ctx, bg, t, v);
  if (bg.sim === 'earth') return simEarth(ctx, bg, t, v, tex!);
  return simGalaxy(ctx, bg, t, v, viewAt(bg.cam, t - 0.7 / 30, bg.fov ?? 1500, bg.centerY ?? 1040));
}
