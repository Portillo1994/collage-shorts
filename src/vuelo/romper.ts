import {random} from 'remotion';

type P = [number, number];
export interface Pedazo {
  clip: string;
  cx: number;
  cy: number;
}

/** Orilla rasgada entre dos puntos. Es la misma para los dos pedazos que la comparten, así encajan. */
function orilla(a: P, b: P, seed: string, amp: number): P[] {
  const key = (p: P) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
  const inv = key(a) > key(b);
  const [p, q] = inv ? [b, a] : [a, b];
  const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const n = Math.max(1, Math.round(len / 13));
  const nx = -(q[1] - p[1]) / (len || 1);
  const ny = (q[0] - p[0]) / (len || 1);
  const pts: P[] = [];
  for (let i = 0; i <= n; i++) {
    const k = i / n;
    const base = `${seed}-${key(p)}-${key(q)}`;
    const j = i === 0 || i === n ? 0 : (random(`${base}-${i}`) - 0.5) * amp + (random(`${base}-g${Math.floor(i / 5)}`) - 0.5) * amp * 1.6;
    pts.push([p[0] + (q[0] - p[0]) * k + nx * j, p[1] + (q[1] - p[1]) * k + ny * j]);
  }
  if (inv) pts.reverse();
  return pts.slice(0, -1);
}

/** Parte una caja w×h en n pedazos (Voronoi) con orillas de papel rasgado. */
export function romper(w: number, h: number, n: number, seed: string): Pedazo[] {
  const cols = Math.max(2, Math.round(Math.sqrt((n * w) / h)));
  const rows = Math.ceil(n / cols);
  const c: P[] = [];
  for (let r = 0; r < rows; r++)
    for (let k = 0; k < cols; k++)
      c.push([((k + 0.15 + random(`${seed}x${r}-${k}`) * 0.7) / cols) * w, ((r + 0.15 + random(`${seed}y${r}-${k}`) * 0.7) / rows) * h]);
  return c.map((p, i) => {
    let poly: P[] = [[0, 0], [w, 0], [w, h], [0, h]];
    c.forEach((q, j) => {
      if (i === j) return;
      const mx = (p[0] + q[0]) / 2;
      const my = (p[1] + q[1]) / 2;
      const dx = q[0] - p[0];
      const dy = q[1] - p[1];
      const lado = (v: P) => (v[0] - mx) * dx + (v[1] - my) * dy;
      const out: P[] = [];
      poly.forEach((a, m) => {
        const b = poly[(m + 1) % poly.length];
        const la = lado(a);
        const lb = lado(b);
        if (la <= 0) out.push(a);
        if (la * lb < 0) {
          const k = la / (la - lb);
          out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
        }
      });
      poly = out;
    });
    const pts = poly.flatMap((a, m) => orilla(a, poly[(m + 1) % poly.length], seed, w * 0.022));
    return {
      clip: `polygon(${pts.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(',')})`,
      cx: poly.reduce((s, a) => s + a[0], 0) / poly.length,
      cy: poly.reduce((s, a) => s + a[1], 0) / poly.length,
    };
  });
}
