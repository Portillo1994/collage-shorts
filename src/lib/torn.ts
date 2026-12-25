import {random} from 'remotion';

type Side = 'top' | 'bottom' | 'left' | 'right';

/**
 * Genera un clip-path polygon() con bordes de papel rasgado para una caja w×h.
 * Determinista según la semilla, así cada render sale igual.
 */
export function tornPolygon(
  w: number,
  h: number,
  seed: number | string,
  sides: Side[] = ['top', 'bottom', 'left', 'right'],
  roughness = 10,
  step = 14,
): string {
  const pts: Array<[number, number]> = [];
  const jag = (i: number, s: string) =>
    (random(`${seed}-${s}-${i}`) - 0.5) * 2 * roughness +
    (random(`${seed}-${s}-big-${Math.floor(i / 6)}`) - 0.5) * roughness * 1.4;

  const edge = (s: Side, len: number, map: (t: number, off: number) => [number, number]) => {
    const n = Math.max(2, Math.round(len / step));
    for (let i = 0; i < n; i++) {
      const t = (i / n) * len;
      const off = sides.includes(s) ? Math.abs(jag(i, s)) : 0;
      pts.push(map(t, off));
    }
  };

  edge('top', w, (t, o) => [t, o]);
  edge('right', h, (t, o) => [w - o, t]);
  edge('bottom', w, (t, o) => [w - t, h - o]);
  edge('left', h, (t, o) => [o, h - t]);

  return `polygon(${pts.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(',')})`;
}

/** Silueta de montaña con picos y textura rasgada, como recorte de papel. */
export function mountainPath(
  w: number,
  h: number,
  seed: number | string,
  peaks = 1,
  shape: 'peak' | 'sleeping' = 'peak',
): {body: string; snow: string; peak: [number, number]} {
  const pts: Array<[number, number]> = [];
  const N = 90;
  const heightAt = (t: number) => {
    if (shape === 'sleeping') {
      // cabeza, pecho, rodillas, pies: la "mujer dormida"
      const bumps = [
        [0.18, 0.55, 0.08],
        [0.42, 0.85, 0.12],
        [0.66, 0.7, 0.1],
        [0.85, 0.5, 0.07],
      ];
      // suma suave de curvas: una silueta continua, no picos sueltos
      let v = 0.12 * Math.sin(Math.PI * t);
      for (const [c, a, s] of bumps) v += a * 0.42 * Math.exp(-((t - c) ** 2) / (2 * (s * 1.5) ** 2));
      return Math.min(v, 0.95);
    }
    let v = 0;
    for (let p = 0; p < peaks; p++) {
      const c = (p + 0.5) / peaks + (random(`${seed}-c${p}`) - 0.5) * 0.15;
      const a = 0.75 + random(`${seed}-a${p}`) * 0.25;
      const d = Math.abs(t - c) * peaks;
      v = Math.max(v, a * Math.max(0, 1 - d * 1.9) ** 1.1);
    }
    return Math.max(v, 0.05);
  };
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const jitter = (random(`${seed}-j${i}`) - 0.5) * (shape === 'sleeping' ? 0.012 : 0.03);
    pts.push([t * w, h - (heightAt(t) + jitter) * h]);
  }
  const body = `M0,${h} ` + pts.map(([x, y]) => `L${x.toFixed(1)},${y.toFixed(1)}`).join(' ') + ` L${w},${h} Z`;

  // nieve: la parte superior de cada pico, con borde inferior en zigzag
  const snowPts: string[] = [];
  const cap = shape === 'sleeping' ? 0.22 : 0.3;
  let open = false;
  let seg: Array<[number, number]> = [];
  const flush = () => {
    if (seg.length > 2) {
      const top = seg.map(([x, y]) => `L${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
      // borde inferior con pocos "dientes" grandes, como nieve recortada a tijera
      const teeth = Math.max(3, Math.round(seg.length / 4));
      const back: string[] = [];
      for (let k = teeth; k >= 0; k--) {
        const idx = Math.round((k / teeth) * (seg.length - 1));
        const [x, y] = seg[idx];
        const depth = cap * h * (k % 2 === 0 ? 0.25 : 0.6) * (0.8 + random(`${seed}-t${k}`) * 0.4);
        back.push(`L${x.toFixed(1)},${(y + depth).toFixed(1)}`);
      }
      snowPts.push(`M${seg[0][0]},${seg[0][1]} ${top} ${back.join(' ')} Z`);
    }
    seg = [];
  };
  const maxH = Math.max(...pts.map(([, y]) => h - y));
  for (const p of pts) {
    const isHigh = h - p[1] > maxH * (1 - cap * 1.1);
    if (isHigh) {
      seg.push(p);
      open = true;
    } else if (open) {
      flush();
      open = false;
    }
  }
  flush();
  const peak = pts.reduce((a, b) => (b[1] < a[1] ? b : a));
  return {body, snow: snowPts.join(' '), peak};
}
