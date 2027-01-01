import type {CosmosBg} from '../types';
import {Particles, clamp01, glow, norm, rng, smooth, track, type V3, type View} from './core';
import {gauss, once, sphere, stars} from './piezas';
import type {Anchors} from './sims';

/**
 * Simulaciones de «cifrado» (mensajes, primos y redes de puntos). Colores con significado:
 * dorado = el secreto, azul = la protección, violeta = la IA y su atajo, rojo = intento fallido.
 */
const ORO: V3 = [1, 0.76, 0.3];
const AZUL: V3 = [0.26, 0.66, 1];
const VIOLETA: V3 = [0.68, 0.36, 1];
const ROJO: V3 = [1, 0.25, 0.22];
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const mix = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const NUNCA = 1e9;
/** residuo siempre positivo: el final del video corre en tiempo negativo */
const mod = (a: number, n: number) => a - n * Math.floor(a / n);

/** Línea de luz entre dos puntos, hecha de partículas; `a`–`b` es el tramo encendido (0–1). */
function strand(P: Particles, p: V3, q: V3, c: V3, s: number, n: number, r: () => number, spread = 0.02) {
  for (let i = 0; i < n; i++) {
    const k = r();
    P.add(lerp(p[0], q[0], k) + gauss(r) * spread, lerp(p[1], q[1], k) + gauss(r) * spread, lerp(p[2], q[2], k) + gauss(r) * spread, c[0], c[1], c[2], s);
  }
}

/* ------------------------------------------------------------------ la IA: red de nodos violeta que piensa */
const mindNet = once(() => {
  const r = rng(41);
  const nodes: V3[] = [];
  while (nodes.length < 30) {
    const d = norm([gauss(r), gauss(r), gauss(r)]);
    const k = 0.45 + 0.55 * Math.cbrt(r());
    const p: V3 = [d[0] * k, d[1] * k * 0.86, d[2] * k];
    if (nodes.every((n) => Math.hypot(n[0] - p[0], n[1] - p[1], n[2] - p[2]) > 0.3)) nodes.push(p);
  }
  const edges: Array<[number, number, number]> = [];
  nodes.forEach((n, i) => {
    nodes
      .map((m, j) => ({j, d: Math.hypot(n[0] - m[0], n[1] - m[1], n[2] - m[2])}))
      .filter((o) => o.j !== i)
      .sort((a, b) => a.d - b.d)
      .slice(0, 3)
      .forEach((o) => {
        if (!edges.some(([a, b]) => (a === i && b === o.j) || (a === o.j && b === i))) edges.push([i, o.j, r()]);
      });
  });
  return {nodes, edges};
});
function mind(P: Particles, c: V3, R: number, t: number, on: number, poster = false) {
  if (on <= 0) return;
  const {nodes, edges} = mindNet();
  const a = t * 0.5;
  const at = nodes.map((n): V3 => {
    const k = R * (0.35 + 0.65 * on);
    return [c[0] + (n[0] * Math.cos(a) - n[2] * Math.sin(a)) * k, c[1] + n[1] * k, c[2] + (n[0] * Math.sin(a) + n[2] * Math.cos(a)) * k];
  });
  const r = rng(17);
  for (const [i, j, ph] of edges) {
    strand(P, at[i], at[j], VIOLETA, (poster ? 1.5 : 0.5) * on, 260, r, 0.004 * R);
    if (poster) continue; // en la portada los pulsos empastan los nodos
    // pulsos que corren de nodo a nodo
    const q = t * (0.9 + ph) + ph * 7;
    const k = q - Math.floor(q);
    P.spot(lerp(at[i][0], at[j][0], k), lerp(at[i][1], at[j][1], k), lerp(at[i][2], at[j][2], k), 0.045 * R, 1, 0.86, 1, 1.5 * on);
  }
  at.forEach((p, i) => {
    const beat = 0.55 + 0.45 * Math.sin(t * 5 + i * 2.3);
    P.spot(p[0], p[1], p[2], 0.085 * R, 0.68, 0.36, 1, (0.7 + 1.1 * beat) * on);
  });
}

/* ------------------------------------------------------------------ escudo con el mensaje adentro */
const RS = 5;
/** Grieta: línea quebrada sobre la esfera, de arriba a la izquierda hacia abajo a la derecha, con ramas. u = avance 0–1 */
const crack = once(() => {
  const r = rng(8);
  const segs: Array<{a: V3; b: V3; u0: number; u1: number; w: number}> = [];
  const on = (x: number, y: number): V3 => norm([x, y, Math.sqrt(Math.max(0.05, 1 - x * x - y * y))]);
  const main: Array<[number, number]> = [];
  const n = 17;
  for (let i = 0; i <= n; i++) {
    const k = i / n;
    const z = (i % 2 ? 1 : -1) * (0.035 + 0.06 * r());
    main.push([-0.5 + 0.92 * k + z * 0.85, 0.72 - 1.34 * k + z * 0.6]);
  }
  for (let i = 0; i < n; i++) segs.push({a: on(...main[i]), b: on(...main[i + 1]), u0: i / n, u1: (i + 1) / n, w: 1});
  [3, 5, 8, 10, 12, 14].forEach((i, j) => {
    let [x, y] = main[i];
    let u = i / n;
    const side = j % 2 ? 1 : -1;
    for (let q = 0; q < 4; q++) {
      const x2 = x + side * (0.06 + 0.06 * r());
      const y2 = y + (side * 0.05 - 0.02) * (q % 2 ? 1.4 : -0.3) + (r() - 0.5) * 0.06;
      segs.push({a: on(x, y), b: on(x2, y2), u0: u, u1: u + 0.05, w: 0.55 - q * 0.1});
      x = x2;
      y = y2;
      u += 0.05;
    }
  });
  return segs;
});
/** Para cada punto de una esfera: distancia a la grieta y a qué altura del avance se abre. */
const nearCrack = (p: V3) => {
  let best = 9;
  let u = 2;
  for (const s of crack()) {
    const d: V3 = [s.b[0] - s.a[0], s.b[1] - s.a[1], s.b[2] - s.a[2]];
    const k = clamp01(((p[0] - s.a[0]) * d[0] + (p[1] - s.a[1]) * d[1] + (p[2] - s.a[2]) * d[2]) / (d[0] * d[0] + d[1] * d[1] + d[2] * d[2]));
    const q = Math.hypot(p[0] - s.a[0] - d[0] * k, p[1] - s.a[1] - d[1] * k, p[2] - s.a[2] - d[2] * k) / (0.35 + 0.65 * s.w);
    if (q < best) {
      best = q;
      u = lerp(s.u0, s.u1, k);
    }
  }
  return [best, u];
};
const shell = once(() => {
  const r = rng(63);
  const n = 2300;
  const ga = Math.PI * (3 - Math.sqrt(5));
  const a = new Float32Array(n * 7);
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n;
    const q = Math.sqrt(1 - y * y);
    const p: V3 = [q * Math.cos(ga * i), y, q * Math.sin(ga * i)];
    const [d, u] = nearCrack(p);
    a.set([...p, d, u, r(), r()], i * 7);
  }
  return a;
});
const dustCrack = once(() => {
  const s = sphere();
  const a = new Float32Array((s.length / 3) * 2);
  for (let i = 0; i < s.length / 3; i++) {
    const p: V3 = [s[i * 3], s[i * 3 + 1], s[i * 3 + 2]];
    a.set(p[2] > 0 ? nearCrack(p) : [9, 2], i * 2);
  }
  return a;
});
/** Globo de mensaje hecho de partículas: contorno, relleno tenue y renglones de texto. x, y en unidades del globo; row = renglón (0 = contorno) */
const bubbles = once(() => {
  const r = rng(29);
  const out: number[] = [];
  const globo = (cx: number, cy: number, w: number, h: number, tail: number, who: number, rows: number[]) => {
    const rad = 0.52;
    const inside = (x: number, y: number) => {
      const qx = Math.max(Math.abs(x) - w / 2 + rad, 0);
      const qy = Math.max(Math.abs(y) - h / 2 + rad, 0);
      return Math.hypot(qx, qy) - rad;
    };
    for (let i = 0; i < 24000; i++) {
      const x = (r() - 0.5) * (w + 0.3);
      const y = (r() - 0.5) * (h + 0.3);
      const d = inside(x, y);
      if (Math.abs(d) < 0.035) out.push(cx + x, cy + y, who, 0, 1, r());
      else if (d < 0 && r() < 0.28) out.push(cx + x, cy + y, who, 0, 0.16, r());
    }
    // pico del globo
    for (let i = 0; i < 1500; i++) {
      const k = r();
      const x0 = (tail * w) / 2 - tail * 0.75;
      const e = r();
      out.push(cx + x0 + tail * 0.75 * k * (0.55 + 0.45 * e), cy - h / 2 - 0.5 * k * (1 - 0.35 * e), who, 0, 0.5, r());
    }
    rows.forEach((len, j) => {
      const y = cy + h / 2 - 0.62 - j * 0.58;
      let x = cx - w / 2 + 0.5;
      const end = x + len * (w - 1);
      while (x < end - 0.15) {
        const word = Math.min(end - x, 0.3 + r() * 0.75);
        for (let i = 0; i < word * 1100; i++) out.push(x + r() * word, y + (r() - 0.5) * 0.2, who, j + 1, 1.05, r());
        x += word + 0.17;
      }
    });
  };
  globo(-0.45, 0.95, 5.1, 2.35, -1, 0, [1, 0.86, 0.5]);
  globo(0.95, -1.95, 3.7, 1.72, 1, 1, [0.95, 0.6]);
  return new Float32Array(out);
});

/** Cristal del escudo: borde de luz azul */
const rim = (ctx: CanvasRenderingContext2D, v: View, power: number) => {
  const p = v.proj([0, 0, 0]);
  const dist = Math.hypot(...v.eye);
  if (power > 0 && dist > RS * 1.05) {
    const R = (v.F * RS) / Math.sqrt(dist * dist - RS * RS);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(p[0], p[1], R * 0.6, p[0], p[1], R * 1.12);
    const a = 0.5 * power;
    g.addColorStop(0, 'rgba(40,120,255,0)');
    g.addColorStop(0.66, `rgba(60,150,255,${0.25 * a})`);
    g.addColorStop(0.765, `rgba(150,215,255,${a})`);
    g.addColorStop(0.8, `rgba(60,150,255,${0.35 * a})`);
    g.addColorStop(1, 'rgba(40,120,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p[0], p[1], R * 1.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
};

/** Portada de los chats: cada globo proyectado a la pantalla (mismas medidas que sus puntos: escala 1.3, +0.35) */
const chatBoxes = (v: View, t: number) =>
  (
    [
      [-0.45, 0.95, 5.1, 2.35, '255,190,60', 0],
      [0.95, -1.95, 3.7, 1.72, '105,180,255', 1],
    ] as Array<[number, number, number, number, string, number]>
  ).map(([cx, cy, w, h, c, who]) => {
    const at = (x: number, y: number) => {
      const X = x * 1.3;
      const Y = y * 1.3 + 0.35 + 0.07 * Math.sin(t * 1.7 + who * 2);
      return v.proj([v.rt[0] * X + v.up[0] * Y, v.rt[1] * X + v.up[1] * Y, v.rt[2] * X + v.up[2] * Y]);
    };
    const a = at(cx - w / 2, cy + h / 2);
    const b = at(cx + w / 2, cy - h / 2);
    return {x0: a[0], y0: a[1], x1: b[0], y1: b[1], k: (b[0] - a[0]) / w, c, who};
  });
/** La grieta de la portada en pantalla, y cómo se separa cada mitad (d = 1 arriba a la derecha, -1 abajo a la izquierda) */
const chatCut = (v: View) => {
  const line = crack().filter((n) => n.w === 1 && n.u0 > 0.13 && n.u0 < 0.8);
  const pts = [...line.map((n) => n.a), line[line.length - 1].b].map((n) => v.proj([n[0] * RS, n[1] * RS, n[2] * RS]));
  const a = pts[0];
  const b = pts[pts.length - 1];
  const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  /** Contorno de una mitad: la grieta y todo lo que queda de ese lado */
  const half = (d: number) => [[a[0], -400], ...pts, [b[0], 2320], [d > 0 ? 1680 : -600, 2320], [d > 0 ? 1680 : -600, -400]];
  const right = (x: number, y: number) => {
    const q = half(1);
    let on = false;
    for (let i = 0, j = q.length - 1; i < q.length; j = i++)
      if (q[i][1] > y !== q[j][1] > y && x < ((q[j][0] - q[i][0]) * (y - q[i][1])) / (q[j][1] - q[i][1]) + q[i][0]) on = !on;
    return on;
  };
  const turn = 0.016;
  const shift = [15, -11];
  const move = (x: number, y: number, d: number) => {
    const c = Math.cos(turn * d);
    const n = Math.sin(turn * d);
    return [mid[0] + (x - mid[0]) * c - (y - mid[1]) * n + shift[0] * d, mid[1] + (x - mid[0]) * n + (y - mid[1]) * c + shift[1] * d];
  };
  const apply = (ctx: CanvasRenderingContext2D, d: number) => {
    ctx.translate(mid[0] + shift[0] * d, mid[1] + shift[1] * d);
    ctx.rotate(turn * d);
    ctx.translate(-mid[0], -mid[1]);
  };
  return {pts, half, right, move, apply};
};
/** Globos con fondo liso, borde luminoso y pico; encima, la grieta como rotura oscura con luz violeta en los bordes */
const glassBubbles = (ctx: CanvasRenderingContext2D, v: View, t: number) => {
  const cut = chatCut(v);
  for (const side of [1, -1]) for (const {x0, y0, x1, y1, k, c, who} of chatBoxes(v, t)) {
    const q = 0.52 * k;
    ctx.save();
    // cada globo se dibuja en dos mitades separadas por la grieta
    cut.apply(ctx, side);
    ctx.beginPath();
    cut.half(side).forEach((n, i) => (i ? ctx.lineTo(n[0], n[1]) : ctx.moveTo(n[0], n[1])));
    ctx.clip();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, `rgba(${c},0.34)`);
    g.addColorStop(1, `rgba(${c},0.18)`);
    ctx.fillStyle = g;
    ctx.strokeStyle = `rgba(${c},0.95)`;
    ctx.lineWidth = 6;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x0 + q, y0);
    ctx.arcTo(x1, y0, x1, y1, q);
    ctx.arcTo(x1, y1, x0, y1, q);
    // pico: base ancha en el borde de abajo, punta hacia afuera (izquierda quien escribe, derecha quien contesta)
    const [e, d] = who ? [x1, -1] : [x0, 1];
    const pico: V3[] = [[e + d * 1.25 * k, y1, 0], [e + d * 0.16 * k, y1 + 0.42 * k, 0], [e + d * 0.6 * k, y1, 0]];
    (who ? pico.reverse() : pico).forEach((n) => ctx.lineTo(n[0], n[1]));
    ctx.arcTo(x0, y1, x0, y0, q);
    ctx.arcTo(x0, y0, x1, y0, q);
    ctx.closePath();
    ctx.fill();
    ctx.shadowColor = `rgba(${c},1)`;
    ctx.shadowBlur = 26;
    ctx.stroke();
    ctx.restore();
  }
  // la grieta se adelgaza hacia las puntas
  const {pts} = cut;
  const shape = (wide: number) => {
    const n = pts.length - 1;
    const side = (d: number) =>
      pts.map((m, i) => {
        const a = pts[Math.max(0, i - 1)];
        const b = pts[Math.min(n, i + 1)];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const h = (wide / 2) * Math.pow(Math.max(0, Math.sin((Math.PI * i) / n)), 0.6) * (i % 2 ? 0.75 : 1.2);
        return [m[0] - ((b[1] - a[1]) / l) * h * d, m[1] + ((b[0] - a[0]) / l) * h * d];
      });
    ctx.beginPath();
    [...side(1), ...side(-1).reverse()].forEach((m, i) => (i ? ctx.lineTo(m[0], m[1]) : ctx.moveTo(m[0], m[1])));
    ctx.closePath();
  };
  ctx.save();
  ctx.shadowColor = 'rgba(174,92,255,1)';
  ctx.shadowBlur = 40;
  ctx.fillStyle = 'rgba(190,120,255,0.95)';
  shape(66);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#05030c';
  shape(50);
  ctx.fill();
  ctx.restore();
};

/** Mensajes dentro de un escudo de puntos. `open` lo arma o lo desarma; en ev.crack una grieta lo cruza y la IA la señala. */
export function simShield(ctx: CanvasRenderingContext2D, bg: CosmosBg, t: number, v: View): Anchors {
  const ev = bg.ev ?? {};
  const P = new Particles(v);
  stars(P, 0.8);
  const chats = bg.poster && ev.mind === undefined ? chatBoxes(v, t) : undefined;
  const open = bg.open ? track(bg.open, t) : 0;
  const gain = bg.gain ? track(bg.gain, t) : 1;
  const cr = ev.crack ?? NUNCA;
  const grown = smooth(cr, cr + 0.75, t) * 1.3;
  const heal = bg.poster ? 1 : 1 - smooth(0.05, 0.7, open); // al desarmarse el escudo, la grieta se va con él
  const turn = 0.05 * Math.sin(t * 0.7);
  const ct = Math.cos(turn);
  const st = Math.sin(turn);
  const sh = shell();
  for (let i = 0; i < sh.length; i += 7) {
    const d = sh[i + 3];
    const cut = clamp01((grown - sh[i + 4]) * 9) * heal;
    const near = cut * Math.exp(-d * d * (bg.poster ? 220 : 55));
    const o = open * (0.45 + 1.7 * sh[i + 5]);
    const k = RS * (1 + o + 0.1 * near + 0.008 * Math.sin(t * 2.2 + sh[i + 6] * 40));
    // al desarmarse, cada punto sale girando
    const a = o * 0.7;
    const x0 = sh[i] * Math.cos(a) - sh[i + 2] * Math.sin(a);
    const z0 = sh[i] * Math.sin(a) + sh[i + 2] * Math.cos(a);
    const c = mix(AZUL, VIOLETA, Math.min(1, near * 1.6));
    const wave = open * 0.5 + Math.pow(0.5 + 0.5 * Math.sin(sh[i + 1] * 7 - t * 2.6 + sh[i] * 3), 6);
    if (cut > 0.5 && d < 0.035) continue;
    if (chats) {
      // en la portada de los chats, ningún punto encima de los globos
      const q = v.proj([(x0 * ct - z0 * st) * k, sh[i + 1] * k, (x0 * st + z0 * ct) * k]);
      if (chats.some((n) => q[0] > n.x0 - 24 && q[0] < n.x1 + 24 && q[1] > n.y0 - 24 && q[1] < n.y1 + 24)) continue;
    }
    P.spot((x0 * ct - z0 * st) * k, sh[i + 1] * k, (x0 * st + z0 * ct) * k, 0.062 * (1 + 0.5 * near), c[0], c[1], c[2], (0.55 + 1.1 * wave + 2 * near) * (sh[i + 2] < -0.2 ? 0.5 : 1) * gain * (chats ? 0.5 : 1));
  }
  const fine = sphere();
  const fc = dustCrack();
  const closed = 1 - smooth(0, 0.35, open);
  if (closed > 0)
    for (let i = 0, j = 0; i < fine.length; i += 3, j += 2) {
      const cut = clamp01((grown - fc[j + 1]) * 9);
      if (cut > 0.5 && fc[j] < 0.03) continue;
      const near = cut * Math.exp(-fc[j] * fc[j] * 90);
      const w = Math.pow(0.5 + 0.5 * Math.sin(fine[i + 1] * 9 - t * 1.9 + fine[i] * 4), 4);
      P.add((fine[i] * ct - fine[i + 2] * st) * RS, fine[i + 1] * RS, (fine[i] * st + fine[i + 2] * ct) * RS, lerp(0.2, 0.7, near), lerp(0.5, 0.36, near), 1, (0.06 + 0.3 * w + 0.5 * near) * closed * gain);
    }
  // mensajes: siempre de frente a la cámara, con un vaivén leve
  const m = bubbles();
  const {rt, up, fw} = v;
  const cut = chats && chatCut(v);
  const sway = chats ? 0 : 0.14 * Math.sin(t * 1.1);
  const close = Math.min(2.6, Math.max(1, Math.pow(19 / Math.max(4, Math.hypot(...v.eye)), 2)));
  const msg = gain * (ev.alone === undefined ? 1 : 0.15 + 0.85 * smooth(ev.back ?? NUNCA, (ev.back ?? NUNCA) + 0.7, t));
  for (let i = 0; i < m.length; i += 6) {
    if (chats && m[i + 3] === 0) continue;
    // en la portada: globos más grandes y con el contorno más grueso
    const big = bg.poster ? 1.3 : 1.16;
    const edge = bg.poster && m[i + 3] === 0 && m[i + 4] === 1 ? (m[i + 5] - 0.5) * 0.14 : 0;
    const x = m[i] * big + edge;
    const y = m[i + 1] * big + edge + (bg.poster ? 0.35 : 0) + 0.07 * Math.sin(t * 1.7 + m[i + 2] * 2);
    const z = sway * x + (m[i + 5] - 0.5) * 0.12;
    const c = m[i + 2] ? [0.72, 0.9, 1] : ORO;
    const read = m[i + 3] > 0 ? 0.62 + 0.75 * Math.exp(-Math.pow(mod(t * 3.2 + m[i + 3] * 1.3 + m[i + 2] * 4, 9) - (x + 4), 2) * 1.4) : 0.85;
    if (cut) {
      // los renglones se mueven con la mitad del globo en la que están
      const q = v.proj([rt[0] * x + up[0] * y + fw[0] * z, rt[1] * x + up[1] * y + fw[1] * z, rt[2] * x + up[2] * y + fw[2] * z]);
      const n = cut.move(q[0], q[1], cut.right(q[0], q[1]) ? 1 : -1);
      P.dot(n[0], n[1], c[0], c[1], c[2], 3.04 * m[i + 4] * read * msg * close);
      continue;
    }
    P.add(rt[0] * x + up[0] * y + fw[0] * z, rt[1] * x + up[1] * y + fw[1] * z, rt[2] * x + up[2] * y + fw[2] * z, c[0], c[1], c[2], 0.95 * m[i + 4] * read * msg * close * (1 + 0.5 * open) * (bg.poster ? (m[i + 3] === 0 && m[i + 4] === 0.5 ? 1.1 : 2.6) : 1));
  }
  // diez años: diez cuentas que se encienden una por una alrededor del escudo
  if (ev.years !== undefined) {
    const r = rng(3);
    const seen = smooth(ev.years - 0.5, ev.years, t) * (1 - smooth(ev.years + 1.5, ev.years + 2.1, t));
    if (seen > 0) {
      const Q = 6.1;
      for (let i = 0; i < 9000; i++) {
        const a = r() * Math.PI * 2;
        P.add(Math.cos(a) * Q, 0.0 + Math.sin(a * 1) * 0.5, Math.sin(a) * Q, 0.6, 0.75, 1, 0.16 * seen);
      }
      for (let i = 0; i < 10; i++) {
        const a = Math.PI * 0.5 + ((i - 4.5) / 10) * Math.PI * 2;
        const on = smooth(ev.years + i * 0.075, ev.years + i * 0.075 + 0.12, t);
        const pop = 1 + 1.3 * Math.exp(-Math.max(0, t - ev.years - i * 0.075) * 7) * on;
        P.spot(-Math.cos(a) * Q, Math.sin(a) * 0.5, Math.sin(a) * Q, 0.2 * pop, lerp(0.3, 1, on), lerp(0.45, 0.8, on), lerp(0.7, 0.35, on), (0.5 + 2.2 * on) * seen);
      }
    }
  }
  // la grieta
  const r = rng(12);
  // de cerca las partículas se separan: más luz por partícula
  const bright = Math.min(4, Math.max(1, Math.pow(20 / Math.max(3, v.proj([0, 0, RS])[2]), 1.3)));
  if (grown > 0 && heal > 0 && !chats) {
    for (const s of crack()) {
      if (bg.poster && s.u0 > 0.8) continue; // portada de la IA: sin la punta final, que se amontona
      const k = clamp01((grown - s.u0) / (s.u1 - s.u0));
      if (k <= 0) continue;
      const pulse = (0.75 + 0.25 * Math.sin(t * 6 - s.u0 * 14)) * (bg.poster ? 1.5 : 1);
      const wide = bg.poster ? 1.4 : 1;
      for (let i = 0; i < 1500 * s.w; i++) {
        const u = r() * k;
        const g = gauss(r);
        const e = Math.abs(g) < 0.3 ? 1 : 0;
        const q = RS * 1.012;
        P.add(lerp(s.a[0], s.b[0], u) * q + g * 0.06 * s.w * wide, lerp(s.a[1], s.b[1], u) * q + gauss(r) * 0.06 * s.w * wide, lerp(s.a[2], s.b[2], u) * q + gauss(r) * 0.03, lerp(0.7, 1, e), lerp(0.34, 0.85, e), 1, (0.9 + 1.3 * e) * pulse * heal * bright);
      }
    }
  }
  const tip = crack()[0].a;
  const from: V3 = [tip[0] * RS, tip[1] * RS, tip[2] * RS];
  const M: V3 = [-4.5, 6.3, 4.4];
  const aware = ev.mind === undefined ? 0 : smooth(ev.mind, ev.mind + 0.7, t) * heal * (1 - smooth(ev.mindOff ?? NUNCA, (ev.mindOff ?? NUNCA) + 0.45, t));
  if (aware > 0) {
    mind(P, M, bg.poster ? 2.1 : 1.75, t, aware, bg.poster);
    const reach = smooth(ev.reach ?? cr - 0.4, (ev.reach ?? cr - 0.4) + 0.4, t);
    if (reach > 0) strand(P, M, [lerp(M[0], from[0], reach), lerp(M[1], from[1], reach), lerp(M[2], from[2], reach)], [0.85, 0.6, 1], (bg.poster ? 1.6 : 0.55) * aware, 2200, r, 0.025);
  }
  P.develop(ctx, 1.15, 1);
  const p = v.proj([0, 0, 0]);
  rim(ctx, v, closed * gain);
  if (bg.poster && ev.mind === undefined) glassBubbles(ctx, v, t);
  if (ev.dim !== undefined) shade(ctx, 0.5 * smooth(ev.dim, ev.dim + 0.45, t));
  // destello en la punta cuando se abre
  const q = v.proj(from);
  const f = t > cr ? Math.exp(-(t - cr) * 4) : 0;
  if (q[2] > 0) glow(ctx, q[0], q[1], 420, '170,110,255', 0.9 * f, 0.08);
  return {center: p, crack: v.proj([0, 0, RS]), mind: v.proj(M)};
}

/* ------------------------------------------------------------------ dos primos y su producto */
const PA = 29;
const PB = 43;
const NP = PA * PB; // 1247
const GAP = 0.25;
const loose = once(() => {
  const r = rng(19);
  return Array.from({length: NP}, () => {
    const d = norm([gauss(r), gauss(r), gauss(r)]);
    const k = 3.3 * Math.cbrt(0.05 + 0.95 * r());
    const a = r() * Math.PI * 2;
    const q = 4.5 * Math.sqrt(r());
    return {ball: [d[0] * k, d[1] * k, d[2] * k] as V3, flat: [q * Math.cos(a), q * Math.sin(a) * 1.15, 0] as V3, d: r()};
  });
});
/** rectángulo de `w` columnas; lo que sobra queda en un renglón incompleto */
const rect = (i: number, w: number): V3 => {
  const h = Math.ceil(NP / w);
  return [((i % w) - (w - 1) / 2) * GAP, (Math.floor(i / w) - (h - 1) / 2) * GAP, 0];
};
/** dos fuentes de ondas: su suma dibuja franjas */
const S1: V3 = [-2.6, -3.4, 0];
const S2: V3 = [2.9, 3.1, 0];
const ripple = (x: number, y: number, t: number) =>
  Math.sin(Math.hypot(x - S1[0], y - S1[1]) * 3.1 - t * 7) + Math.sin(Math.hypot(x - S2[0], y - S2[1]) * 3.1 - t * 7);

/** El escudo agrietado sigue donde lo dejó la escena anterior y se deshace: cada punto cae a una de las dos hileras. T = tiempo del escudo */
const unravel = (P: Particles, t: number, T: number, v: View) => {
  const turn = 0.05 * Math.sin(T * 0.7);
  const ct = Math.cos(turn);
  const st = Math.sin(turn);
  const sh = shell();
  const n = sh.length / 7;
  for (let i = 0; i < n; i++) {
    const [x, y, z, d, , r1, r2] = sh.subarray(i * 7, i * 7 + 7);
    if (d < 0.035) continue;
    const near = Math.exp(-d * d * 55);
    const k = smooth(0.12 + r1 * 0.55, 0.8 + r1 * 0.8, t);
    const R = RS * (1 + 0.1 * near + 0.008 * Math.sin(T * 2.2 + r2 * 40)) + t * t * (1.2 + 3 * r1);
    const gold = i % 3 === 0;
    const u = ((i * 0.618034) % 1) - 0.5;
    const end: V3 = gold ? [u * PA * GAP, -((PB - 1) / 2) * GAP - 0.62, 0] : [-((PA - 1) / 2) * GAP - 0.62, u * PB * GAP, 0];
    const c = mix(mix(AZUL, VIOLETA, Math.min(1, near * 1.6)), gold ? ORO : AZUL, smooth(0.15, 0.8, t));
    const wave = Math.pow(0.5 + 0.5 * Math.sin(y * 7 - T * 2.6 + x * 3), 6);
    const s = (0.55 + 1.1 * wave + 2 * near) * (z < -0.2 ? 0.5 : 1);
    P.spot(lerp((x * ct - z * st) * R, end[0], k), lerp(y * R, end[1], k), lerp((x * st + z * ct) * R, end[2], k), 0.062 * (1 + 0.5 * near) * (1 - 0.45 * k), c[0], c[1], c[2], lerp(s, 1.1, smooth(0, 0.5, t)) * (1 - 0.97 * k));
  }
  const off = 1 - smooth(0, 0.55, t);
  if (off <= 0) return;
  const fine = sphere();
  const fc = dustCrack();
  for (let i = 0, j = 0; i < fine.length; i += 3, j += 2) {
    if (fc[j] < 0.03) continue;
    const near = Math.exp(-fc[j] * fc[j] * 90);
    const w = Math.pow(0.5 + 0.5 * Math.sin(fine[i + 1] * 9 - T * 1.9 + fine[i] * 4), 4);
    P.add((fine[i] * ct - fine[i + 2] * st) * RS, fine[i + 1] * RS, (fine[i] * st + fine[i + 2] * ct) * RS, lerp(0.2, 0.7, near), lerp(0.5, 0.36, near), 1, (0.06 + 0.3 * w + 0.5 * near) * off);
  }
  // los mensajes y la grieta se vuelven polvo
  const m = bubbles();
  const {rt, up, fw} = v;
  const sway = 0.14 * Math.sin(T * 1.1);
  const close = Math.min(2.6, Math.max(1, Math.pow(19 / Math.max(4, Math.hypot(...v.eye)), 2)));
  const blow = t * t * 9;
  for (let i = 0; i < m.length; i += 6) {
    const x = m[i] * 1.16 * (1 + blow * 0.12 * m[i + 5]);
    const y = m[i + 1] * 1.16 * (1 + blow * 0.12 * m[i + 5]) + 0.07 * Math.sin(T * 1.7 + m[i + 2] * 2);
    const z = sway * x + (m[i + 5] - 0.5) * 0.12;
    const c = m[i + 2] ? [0.72, 0.9, 1] : ORO;
    const read = m[i + 3] > 0 ? 0.62 + 0.75 * Math.exp(-Math.pow(mod(T * 3.2 + m[i + 3] * 1.3 + m[i + 2] * 4, 9) - (x + 4), 2) * 1.4) : 0.85;
    P.add(rt[0] * x + up[0] * y + fw[0] * z, rt[1] * x + up[1] * y + fw[1] * z, rt[2] * x + up[2] * y + fw[2] * z, c[0], c[1], c[2], 0.95 * m[i + 4] * read * close * off);
  }
  const r = rng(12);
  const bright = Math.min(4, Math.max(1, Math.pow(20 / Math.max(3, v.proj([0, 0, RS])[2]), 1.3)));
  const q = RS * 1.012;
  for (const s of crack()) {
    const pulse = 0.75 + 0.25 * Math.sin(T * 6 - s.u0 * 14);
    for (let i = 0; i < 1500 * s.w; i++) {
      const u = r();
      const g = gauss(r);
      const e = Math.abs(g) < 0.3 ? 1 : 0;
      const w = 0.06 * s.w + 0.05 * blow;
      P.add(lerp(s.a[0], s.b[0], u) * q + g * w, lerp(s.a[1], s.b[1], u) * q + gauss(r) * w, lerp(s.a[2], s.b[2], u) * q + gauss(r) * 0.03, lerp(0.7, 1, e), lerp(0.34, 0.85, e), 1, (0.9 + 1.3 * e) * pulse * bright * off * off);
    }
  }
};

export function simPrimes(ctx: CanvasRenderingContext2D, bg: CosmosBg, t: number, v: View): Anchors {
  const E = {form: 0, multiply: NUNCA, easy: NUNCA, mix: NUNCA, try1: NUNCA, try2: NUNCA, wave: NUNCA, solve: NUNCA, dive: NUNCA, from: NUNCA, ...bg.ev};
  const P = new Particles(v);
  stars(P, 0.7);
  const L = loose();
  const spin = t * 0.9;
  const ball = (i: number): V3 => {
    const b = L[i].ball;
    const k = 1 + 0.05 * Math.sin(t * 3 + i);
    return [(b[0] * Math.cos(spin) - b[2] * Math.sin(spin)) * k, b[1] * k, (b[0] * Math.sin(spin) + b[2] * Math.cos(spin)) * k];
  };
  // cada fase lleva los puntos a otra forma; cada punto sale con un retraso distinto
  const todas: Array<{at: number; dur: number; to: (i: number) => V3}> = [
    {at: E.mix, dur: 0.34, to: ball},
    {at: E.try1, dur: 0.42, to: (i) => rect(i, 34)},
    {at: E.try1 + 0.95, dur: 0.26, to: ball},
    {at: E.try2, dur: 0.42, to: (i) => rect(i, 26)},
    {at: E.try2 + 1.3, dur: 0.35, to: ball},
    {at: E.wave, dur: 0.9, to: (i) => [L[i].flat[0], L[i].flat[1], 0.34 * ripple(L[i].flat[0], L[i].flat[1], t)]},
    {at: E.solve, dur: 0.75, to: (i) => rect(i, PA)},
  ];
  const fases = todas.filter((f) => f.at < NUNCA);
  const solved = smooth(E.solve, E.solve + 0.9, t);
  const fail1 = smooth(E.try1 + 0.3, E.try1 + 0.42, t) * (1 - smooth(E.try1 + 0.95, E.try1 + 1.05, t));
  const fail2 = smooth(E.try2 + 0.3, E.try2 + 0.42, t) * (1 - smooth(E.try2 + 1.3, E.try2 + 1.42, t));
  const easy = t > E.easy ? Math.exp(-(t - E.easy) * 3.2) : 0;
  // la rejilla del producto se llena renglón por renglón
  const fill = clamp01((t - E.multiply) / (E.easy - E.multiply - 0.1));
  for (let i = 0; i < NP; i++) {
    const row = Math.floor(i / PA);
    const born = smooth(row / PB - 0.02, row / PB + 0.03, fill * 1.06);
    if (t < E.multiply || born <= 0) continue;
    let p = rect(i, PA);
    p[1] -= (1 - born) * 0.8;
    for (const f of fases) {
      if (t <= f.at) break;
      const k = smooth(f.at + L[i].d * f.dur * 0.35, f.at + f.dur * (0.65 + 0.35 * L[i].d), t);
      const q = f.to(i);
      const arc = Math.sin(Math.PI * k) * 0.5;
      p = [lerp(p[0], q[0], k), lerp(p[1], q[1], k), lerp(p[2], q[2], k) + arc * (L[i].d - 0.5) * 3];
    }
    const edge = fill < 1 && Math.abs(row / PB - fill) < 0.03 ? 1 : 0;
    let c: V3 = [0.84, 0.92, 1];
    let s = 1.15 + 1.8 * edge + 1.5 * easy;
    if (fail1 > 0 && i >= NP - (NP % 34)) {
      c = mix(c, ROJO, fail1);
      s += 2.2 * fail1;
    }
    if (fail2 > 0 && i >= NP - (NP % 26)) {
      c = mix(c, ROJO, fail2);
      s += 1.4 * fail2;
    }
    if (solved > 0) s += 2.2 * Math.sin(Math.PI * clamp01((t - E.solve - 0.5) / 0.8)) * Math.exp(-Math.abs(row / PB - clamp01((t - E.solve - 0.4) / 0.6)) * 8);
    const swim = smooth(E.wave, E.wave + 0.8, t) * (1 - smooth(E.solve, E.solve + 0.6, t));
    s *= 1 - 0.35 * swim;
    P.spot(p[0], p[1], p[2], 0.088 * (1 - 0.25 * swim), c[0], c[1], c[2], s * born);
  }
  if (E.from < NUNCA && t < 1.9) unravel(P, t, E.from + t, v);
  // los dos primos: dorado abajo, azul a la izquierda
  const r = rng(51);
  const x0 = -((PA - 1) / 2) * GAP;
  const y0 = -((PB - 1) / 2) * GAP;
  const side = (n: number, at: (k: number) => V3, c: V3, delay: number) => {
    for (let k = 0; k < n; k++) {
      const far: V3 = [gauss(r) * 7, gauss(r) * 7, 3 + gauss(r) * 7];
      const a = smooth(E.form + delay + (k / n) * 0.55, E.form + delay + 0.75 + (k / n) * 0.55, t) * (1 - smooth(E.mix + (k / n) * 0.1, E.mix + 0.3 + (k / n) * 0.1, t));
      const on = Math.max(a, smooth(E.solve + 0.6 + (k / n) * 0.3, E.solve + 0.85 + (k / n) * 0.3, t));
      const gone = t > E.mix && t < E.solve;
      const q = at(k);
      const m = gone ? 1 - on : t >= E.solve ? 0 : 1 - on;
      const run = t > E.multiply && t < E.easy ? Math.exp(-Math.abs(k / n - ((t * 1.9) % 1.2)) * 14) : 0;
      P.spot(lerp(q[0], far[0], m), lerp(q[1], far[1], m), lerp(q[2], far[2], m), 0.115 * (1 + 0.4 * run), c[0], c[1], c[2], (gone || t >= E.solve ? on : (0.9 + 0.1 * on) * (E.from < NUNCA ? smooth(0, 0.45, t) : 1)) * (2.1 + 2 * run + 2 * easy));
    }
  };
  side(PA, (k) => [x0 + k * GAP, y0 - 0.62, 0], ORO, 0);
  side(PB, (k) => [x0 - 0.62, y0 + k * GAP, 0], AZUL, 0.3);
  // computadora cuántica: un mar de ondas que se cruzan y prueban muchos caminos a la vez
  const sea = smooth(E.wave, E.wave + 0.8, t) * (1 - smooth(E.solve + 0.1, E.solve + 0.9, t));
  if (sea > 0) {
    const reach = smooth(E.wave, E.wave + 1.3, t) * 13;
    for (let i = 0; i < 150000; i++) {
      const x = (r() - 0.5) * 19;
      const y = (r() - 0.5) * 24;
      const d = Math.min(Math.hypot(x - S1[0], y - S1[1]), Math.hypot(x - S2[0], y - S2[1]));
      if (d > reach) continue;
      const w = ripple(x, y, t);
      const e = Math.max(0, w) / 2;
      const c = mix([0.16, 0.5, 1], [0.35, 1, 0.95], e);
      P.add(x, y, 0.34 * w, c[0], c[1], c[2], (0.16 + 4.4 * e * e * e) * sea * Math.exp(-(x * x + y * y) / 90));
    }
  }
  P.develop(ctx, 1.15, 1);
  if (E.from < NUNCA) rim(ctx, v, 1 - smooth(0, 0.4, t));
  if (E.from < NUNCA) shade(ctx, 0.5 * (1 - smooth(0.5, 1, t)));
  shade(ctx, 0.72 * smooth(E.dive, E.dive + 0.4, t));
  // el hueco que arruina el segundo intento: a 26 columnas le falta un solo punto
  if (fail2 > 0) {
    const q = v.proj(rect(NP, 26));
    ctx.save();
    ctx.strokeStyle = `rgba(255,90,80,${fail2})`;
    ctx.lineWidth = 5;
    ctx.shadowColor = '#ff4a40';
    ctx.shadowBlur = 20;
    ctx.beginPath();
    ctx.arc(q[0], q[1], 30 + 40 * (1 - fail2), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  return {
    center: v.proj([0, 0, 0]),
    a: v.proj([x0 + 6 * GAP, y0 - 0.62, 0]),
    b: v.proj([x0 - 0.62, y0 + 30 * GAP, 0]),
    grid: v.proj([x0 + 20 * GAP, y0 + 36 * GAP, 0]),
    gap: v.proj(rect(NP, 26)),
    extra: v.proj(rect(NP - 1, 34)),
    wave: v.proj([S1[0], S1[1], 0]),
  };
}

/** Oscurece la franja de los subtítulos cuando la red llena el cuadro. */
function shade(ctx: CanvasRenderingContext2D, a: number) {
  const g = ctx.createLinearGradient(0, 0, 0, 680);
  g.addColorStop(0, `rgba(0,0,0,${a})`);
  g.addColorStop(0.66, `rgba(0,0,0,${a})`);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, ctx.canvas.width, 680);
}

/* ------------------------------------------------------------------ red infinita de puntos */
/** Base torcida: una red no es una cuadrícula perfecta */
const red = (i: number, j: number, k: number): V3 => [i + 0.16 * j + 0.1 * k, j + 0.18 * k, k];
const GOLD: V3 = red(2, 1, -13);
const MENTE: V3 = [-3.6, -2.2, 1];
/** camino del atajo: serpentea entre los puntos hasta el secreto */
const way = (u: number): V3 => [
  lerp(MENTE[0], GOLD[0], u) + Math.sin(u * Math.PI * 2.2) * 1.3 * (1 - u),
  lerp(MENTE[1], GOLD[1], u) + Math.sin(u * Math.PI * 3) * 0.9 * (1 - u),
  lerp(MENTE[2], GOLD[2], u),
];
const wayPts = once(() => Array.from({length: 41}, (_, i) => way(i / 40)));

export function simLattice(ctx: CanvasRenderingContext2D, bg: CosmosBg, t: number, v: View): Anchors {
  const E = {layers: -9, secret: NUNCA, hide: NUNCA, dims: NUNCA, mind: NUNCA, path: NUNCA, found: NUNCA, ...bg.ev};
  const P = new Particles(v);
  stars(P, 0.35);
  const R = 22;
  const c = v.eye;
  const ck = Math.round(c[2] + v.fw[2] * 9);
  const cj = Math.round(c[1] + v.fw[1] * 9 - 0.18 * ck);
  const ci = Math.round(c[0] + v.fw[0] * 9 - 0.16 * cj - 0.1 * ck);
  const out = smooth(E.layers, E.layers + 1.1, t);
  const dims = smooth(E.dims, E.dims + 0.9, t) * (1 - smooth(E.dims + 1.5, E.dims + 2.2, t));
  const head = smooth(E.path, E.found, t);
  const here = smooth(E.mind - 0.3, E.mind + 0.3, t);
  const path = wayPts();
  for (let k = ck - R; k <= ck + R; k++) {
    if (out <= 0 && k !== 0) continue;
    for (let j = cj - R; j <= cj + R; j++)
      for (let i = ci - R; i <= ci + R; i++) {
        const q = red(i, j, k);
        const z = k === 0 ? 0 : q[2] * out;
        const x = lerp(i, q[0], out);
        const y = lerp(j, q[1], out);
        const dx = x - c[0];
        const dy = y - c[1];
        const dz = z - c[2];
        const d2 = dx * dx + dy * dy + dz * dz;
        const fog = Math.exp((-d2 / 190) * (k === 0 ? out : 1)) * (k === 0 ? 1 : out);
        const flat = k === 0 ? 1 - out : 0;
        if (fog < 0.012) continue;
        const h = Math.sin(i * 12.9898 + j * 78.233 + k * 37.719) * 43758.5453;
        const f = h - Math.floor(h);
        // una ola de luz recorre la red
        const w = Math.pow(0.5 + 0.5 * Math.sin(i * 0.55 + j * 0.4 + k * 0.7 - t * 3.2), 8);
        let s = (0.75 + 0.5 * f + 1.6 * w) * fog;
        let col = mix([0.2, 0.5, 1], [0.5, 0.9, 1], f * 0.6 + 0.4 * w);
        let size = lerp(0.085, 0.34, flat);
        col = mix(col, [0.84, 0.92, 1], flat);
        s = lerp(s, 1.15, flat);
        // la IA se abre un claro en la red
        const room = clamp01((Math.hypot(x - MENTE[0], y - MENTE[1], z - MENTE[2]) - 2.1) / 2.4);
        s *= lerp(1, 0.12 + 0.88 * room, here);
        if (head > 0) {
          let m = 9;
          for (let a = 0; a <= head * 40; a += 2) {
            const u = path[a];
            m = Math.min(m, (u[0] - x) * (u[0] - x) + (u[1] - y) * (u[1] - y) + (u[2] - z) * (u[2] - z));
          }
          const e = Math.exp(-m / 0.7);
          col = mix(col, VIOLETA, Math.min(1, e * 1.5));
          s += 2.4 * e;
          size *= 1 + 0.5 * e;
        }
        P.spot(x, y, z, size, col[0], col[1], col[2], s);
        // cientos de dimensiones: cada punto se desdobla en direcciones que no caben en la pantalla
        if (dims > 0 && d2 < 150)
          for (let n = 0; n < 5; n++) {
            const a = n * 1.2566 + t * 0.45;
            const g = dims * 0.52;
            const o: V3 = [Math.cos(a) * g, Math.sin(a) * g * 0.9, Math.sin(a * 2 + n) * g * 0.8];
            const cc = mix([0.3, 1, 0.9], [0.75, 0.5, 1], n / 4);
            P.spot(x + o[0], y + o[1], z + o[2], 0.04, cc[0], cc[1], cc[2], 1.1 * dims * fog);
            const l = (t * 0.7 + f + n * 0.2) % 1;
            P.add(x + o[0] * l, y + o[1] * l, z + o[2] * l, cc[0], cc[1], cc[2], 0.7 * dims * fog);
          }
      }
  }
  // el secreto: cae dorado en un punto de la red y se disfraza
  const fall = smooth(E.secret, E.secret + 0.6, t);
  const seen = fall * (1 - smooth(E.hide, E.hide + 0.6, t)) + smooth(E.found - 0.1, E.found + 0.15, t);
  const G: V3 = [GOLD[0], GOLD[1] + (1 - fall) * 5, GOLD[2] + (1 - fall) * 3];
  if (seen > 0) P.spot(G[0], G[1], G[2], bg.poster ? 0.36 : 0.2, 1, 0.8, 0.35, 4 * seen);
  // la IA y su atajo
  mind(P, MENTE, 1.7, t, smooth(E.mind, E.mind + 0.6, t));
  const r = rng(33);
  if (head > 0)
    for (let i = 0; i < 42000; i++) {
      const u = r() * head;
      const p = way(u);
      const g = 0.02 + 0.05 * r();
      P.add(p[0] + gauss(r) * g, p[1] + gauss(r) * g, p[2] + gauss(r) * g, 0.85, 0.55, 1, 0.9);
    }
  P.develop(ctx, 1.15, 0.9);
  const g = v.proj(G);
  const k = v.F / Math.max(1, g[2]);
  if (g[2] > 0) glow(ctx, g[0], g[1], k * 1.5, '255,205,95', 0.95 * Math.min(1, seen), 0.1);
  const hp = way(head);
  const h = v.proj(hp);
  if (head > 0 && head < 1 && h[2] > 0) glow(ctx, h[0], h[1], (v.F / h[2]) * 1.3, '170,100,255', 0.95, 0.12);
  shade(ctx, 0.72);
  return {secret: g, mind: v.proj(MENTE), head: h, point: v.proj(red(1, 1, -7))};
}

/* ------------------------------------------------------------------ red inmensa contra la red de hoy */
const BIG = 30;
const CHICA: V3 = [0, -1, 70];
export function simBlocks(ctx: CanvasRenderingContext2D, bg: CosmosBg, t: number, v: View): Anchors {
  const E = {beam: NUNCA, win: NUNCA, near: NUNCA, hit: NUNCA, stop: NUNCA, ...bg.ev};
  const P = new Particles(v);
  stars(P, 0.8);
  const a0: V3 = [-44, 19, 20];
  const a1: V3 = [13, -7, 5];
  const head = smooth(E.beam, E.win, t);
  const tip: V3 = [lerp(a0[0], a1[0], head), lerp(a0[1], a1[1], head), lerp(a0[2], a1[2], head)];
  const dir = norm([a1[0] - a0[0], a1[1] - a0[1], a1[2] - a0[2]]);
  const won = t > E.win ? t - E.win : -1;
  const pc = Math.hypot(...v.eye);
  const far = Math.min(1.6, Math.pow(pc / 75, 1.1));
  for (let k = -BIG; k <= BIG; k++)
    for (let j = -BIG; j <= BIG; j++)
      for (let i = -BIG; i <= BIG; i++) {
        // por dentro casi no se ve: se dibujan completas las caras y uno de cada tantos puntos del interior
        const face = Math.abs(i) === BIG || Math.abs(j) === BIG || Math.abs(k) === BIG;
        const h = Math.sin(i * 12.9898 + j * 78.233 + k * 37.719) * 43758.5453;
        const f = h - Math.floor(h);
        if (!face && f > 0.3) continue;
        const x = (i + 0.16 * j + 0.1 * k) * 0.9;
        const y = (j + 0.18 * k) * 0.9;
        const z = k * 0.9;
        const ax = x - a0[0];
        const ay = y - a0[1];
        const az = z - a0[2];
        const l = ax * dir[0] + ay * dir[1] + az * dir[2];
        const m = ax * ax + ay * ay + az * az - l * l;
        const run = l < Math.hypot(tip[0] - a0[0], tip[1] - a0[1], tip[2] - a0[2]) ? Math.exp(-m / 9) * (head > 0 ? 1 : 0) : 0;
        let e = run;
        if (won >= 0) {
          // al llegar, la luz violeta se riega por toda la red
          const d = Math.hypot(x - a1[0], y - a1[1], z - a1[2]) - won * 34;
          e = Math.max(e, d < 0 ? 0.3 + 0.7 * Math.exp(d / 6) : 0);
        }
        const w = Math.pow(0.5 + 0.5 * Math.sin(i * 0.3 + j * 0.22 + k * 0.26 - t * 2.6), 6);
        const c = mix([0.2, 0.52, 1], VIOLETA, Math.min(1, e * 1.4));
        P.spot(x, y, z, 0.13, c[0], c[1], c[2], ((face ? 0.5 : 0.35) + 0.9 * w + 2.2 * e) * far);
      }
  const r = rng(71);
  if (head > 0) strand(P, a0, tip, [0.85, 0.55, 1], 0.9, 9000, r, 0.22);
  // la red de hoy: chica y apretada
  const n = 3;
  const gp = 0.72;
  const hit = t > E.stop ? Math.exp(-(t - E.stop) * 2.2) : 0;
  for (let k = -n; k <= n; k++)
    for (let j = -n; j <= n; j++)
      for (let i = -n; i <= n; i++) {
        const x = CHICA[0] + (i + 0.16 * j + 0.1 * k) * gp;
        const y = CHICA[1] + (j + 0.18 * k) * gp;
        const z = CHICA[2] + k * gp;
        const b: V3 = [CHICA[0] - 1.6, CHICA[1] + 1.1, CHICA[2] - 2.2];
        const d = Math.hypot(x - b[0], y - b[1], z - b[2]);
        const ring = t > E.stop ? Math.exp(-Math.pow(d - (t - E.stop) * 9, 2) / 1.2) * Math.exp(-(t - E.stop) * 1.2) : 0;
        const c = mix([0.34, 0.76, 1], [0.9, 0.97, 1], Math.min(1, ring));
        const w = Math.pow(0.5 + 0.5 * Math.sin(i * 0.8 + j * 0.6 + k * 0.7 - t * 3), 6);
        P.spot(x, y, z, 0.1, c[0], c[1], c[2], 0.75 + 0.9 * w + 3 * ring);
      }
  P.spot(CHICA[0] + gp, CHICA[1], CHICA[2], 0.24, 1, 0.8, 0.35, 3.4);
  // el mismo atajo llega a la red chica y se apaga en la orilla
  const s0: V3 = [CHICA[0] - 2, CHICA[1] + 9, CHICA[2] - 13];
  const s1: V3 = [CHICA[0] - 1.6, CHICA[1] + 1.1, CHICA[2] - 2.2];
  const go = smooth(E.hit, E.stop, t);
  const fade = 1 - smooth(E.stop + 0.05, E.stop + 0.75, t);
  if (go > 0 && fade > 0) {
    const u = Math.max(0, go - 0.75 * (1 - fade) - 0.25);
    const at = (q: number): V3 => [lerp(s0[0], s1[0], q), lerp(s0[1], s1[1], q), lerp(s0[2], s1[2], q)];
    strand(P, at(u * (1 - fade * 0.4)), at(go), [0.85, 0.55, 1], 1.0 * fade, 5200, r, 0.035);
  }
  if (t > E.stop) {
    // chispas que rebotan y se extinguen
    const q = t - E.stop;
    for (let i = 0; i < 900; i++) {
      const d = norm([-0.4 + gauss(r) * 0.9, 0.5 + gauss(r) * 0.9, -0.8 + gauss(r) * 0.9]);
      const l = (1 - Math.exp(-q * 3)) * (0.5 + 3.4 * r());
      P.spot(s1[0] + d[0] * l, s1[1] + d[1] * l - q * q * 0.8, s1[2] + d[2] * l, 0.035, 0.8, 0.5, 1, 2.4 * Math.exp(-q * 2.6));
    }
  }
  P.develop(ctx, 1.1, 0.9);
  const g = v.proj([CHICA[0] + gp, CHICA[1], CHICA[2]]);
  if (g[2] > 0) glow(ctx, g[0], g[1], (v.F / g[2]) * 1.5, '255,205,95', 0.85, 0.12);
  const q = v.proj(s1);
  if (q[2] > 0) glow(ctx, q[0], q[1], (v.F / q[2]) * 3, '170,110,255', hit, 0.1);
  const h = v.proj(tip);
  if (head > 0 && head < 1 && h[2] > 0) glow(ctx, h[0], h[1], 150, '170,100,255', 0.95, 0.12);
  const b = v.proj(a1);
  if (won >= 0 && b[2] > 0) {
    const f = Math.exp(-won * 1.6);
    glow(ctx, b[0], b[1], 120 + 200 * f, '255,205,95', Math.max(0.9 * f, 0.6), 0.1);
  }
  shade(ctx, 0.6);
  return {big: v.proj([0, 24, 27]), small: v.proj([CHICA[0] - 2.2, CHICA[1] - 1.5, CHICA[2] - 1.9])};
}
