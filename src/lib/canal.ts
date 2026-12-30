import {random} from 'remotion';

/** Canal de Xochimilco de noche, visto desde abajo del agua. Tres planos: `fondo`, `medio` y `frente`. */
export interface CanalProps {
  kind: 'fondo' | 'medio' | 'frente';
  /** algo pasó nadando por x en el segundo t: las plantas cercanas se sacuden */
  gust?: Array<{t: number; x: number; k?: number}>;
}
const n1 = (n: number) => n.toFixed(1);
type P = [number, number];

/** hoja larga que se mece desde la raíz */
function blade(x: number, y: number, h: number, w: number, t: number, seed: number, p: CanalProps, lean = 0): string {
  const m = 10;
  let push = 0;
  for (const g of p.gust ?? []) {
    const u = t - g.t - Math.abs(x - g.x) / 2600;
    if (u > 0) push += (g.k ?? 1) * Math.exp(-u * 1.7) * Math.sin(u * 7.5) * Math.exp(-(((x - g.x) / 330) ** 2)) * Math.min(1, u * 6);
  }
  const L: P[] = [];
  const R: P[] = [];
  let [cx, cy] = [x, y];
  for (let i = 0; i <= m; i++) {
    const q = i / m;
    const a = lean * q + 0.2 * q * Math.sin(t * 0.95 + seed * 6 - q * 2.4) + 0.1 * Math.sin(t * 0.5 + seed * 3) * q + push * (0.25 + q * 0.75);
    const ww = w * Math.sin(Math.PI * Math.min(1, 0.22 + q * 0.78)) ** 0.8 * (1 + 0.12 * Math.sin(q * 14 + seed * 9));
    L.push([cx - Math.cos(a) * ww, cy - Math.sin(a) * ww]);
    R.unshift([cx + Math.cos(a) * ww, cy + Math.sin(a) * ww]);
    cx += Math.sin(a) * (h / m);
    cy -= Math.cos(a) * (h / m);
  }
  const all = [...L, ...R];
  const mid = (a: P, b: P): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  let d = `M${all[0].map(n1).join(' ')}`;
  for (let i = 1; i < all.length - 1; i++) d += `Q${all[i].map(n1).join(' ')} ${mid(all[i], all[i + 1]).map(n1).join(' ')}`;
  return `${d}Z`;
}

export function drawCanal(p: CanalProps, t: number, uid: string): string {
  const rnd = (k: string | number) => random(`canal-${p.kind}-${k}`);
  if (p.kind === 'fondo') {
    let s = `<defs>
<linearGradient id="${uid}a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2fa7ae"/><stop offset=".16" stop-color="#17758f"/><stop offset=".42" stop-color="#0f4b72"/><stop offset=".72" stop-color="#132c55"/><stop offset="1" stop-color="#14173a"/></linearGradient>
<radialGradient id="${uid}l"><stop offset="0" stop-color="#eaffef" stop-opacity=".95"/><stop offset=".25" stop-color="#9ff3df" stop-opacity=".55"/><stop offset="1" stop-color="#4fd0cf" stop-opacity="0"/></radialGradient>
<linearGradient id="${uid}r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9fff0" stop-opacity=".42"/><stop offset="1" stop-color="#7fe6e0" stop-opacity="0"/></linearGradient>
<linearGradient id="${uid}t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0f5070"/><stop offset="1" stop-color="#11254c"/></linearGradient></defs>
<rect x="-900" y="-900" width="2900" height="3800" fill="url(#${uid}a)"/><ellipse cx="690" cy="-40" rx="900" ry="560" fill="url(#${uid}l)"/>`;
    // luz de luna rota por la superficie
    for (let i = 0; i < 16; i++) {
      const x = -250 + rnd(`o${i}`) * 1600;
      const y = -30 + rnd(`p${i}`) * 170;
      const w = 90 + rnd(`q${i}`) * 200;
      const b = Math.sin(t * 1.4 + i * 1.7);
      s += `<path d="M${n1(x - w)} ${n1(y)}Q${n1(x - w / 2)} ${n1(y - 16 + b * 9)} ${n1(x)} ${n1(y)}T${n1(x + w)} ${n1(y)}" stroke="#e8fff4" stroke-width="${n1(4 + rnd(`w${i}`) * 5)}" fill="none" stroke-linecap="round" opacity="${(0.22 + 0.16 * b).toFixed(2)}"/>`;
    }
    // raíces de ahuejote: la orilla de la chinampa
    for (const [j, op, k] of [[0, 0.45, 0.7], [1, 0.8, 1]] as const) {
      for (let i = 0; i < 9; i++) {
        const side = i % 2 ? 1 : -1;
        const x = 540 + side * (330 + rnd(`x${j}${i}`) * 420) * (j ? 1.12 : 0.92);
        const h = 700 + rnd(`h${j}${i}`) * 900;
        const w = (26 + rnd(`g${j}${i}`) * 40) * k;
        const c = side * (30 + rnd(`c${j}${i}`) * 90);
        s += `<path d="M${n1(x - w)} -300C${n1(x - w + c)} ${n1(h * 0.3)} ${n1(x - w * 0.5 - c)} ${n1(h * 0.6)} ${n1(x + c * 0.4)} ${n1(h)}C${n1(x + w * 0.6 - c)} ${n1(h * 0.6)} ${n1(x + w + c)} ${n1(h * 0.3)} ${n1(x + w)} -300Z" fill="url(#${uid}t)" opacity="${op}"/>`;
      }
    }
    // la trajinera pasa allá arriba
    const bx = 250 + t * 16;
    const by = 92 + Math.sin(t * 1.1) * 6;
    s += `<g transform="translate(${n1(bx)} ${n1(by)}) rotate(${(Math.sin(t * 0.9) * 0.8).toFixed(2)})"><path d="M-330 -40Q-300 44 -210 54H210Q300 44 330 -40Z" fill="#0b3450"/><path d="M-292 14Q-262 48 -210 54H210Q262 48 292 14" fill="none" stroke="#7fe6d6" stroke-width="5" opacity=".45"/><path d="M286 -60L400 430" stroke="#0b3450" stroke-width="15" stroke-linecap="round"/></g>`;
    // rayos
    s += '<g style="mix-blend-mode:screen">';
    for (let i = 0; i < 7; i++) {
      const x = 330 + i * 120 + Math.sin(t * 0.4 + i * 2) * 34;
      const w = 34 + rnd(`m${i}`) * 70;
      const sl = (i - 3.4) * 95;
      s += `<path d="M${n1(x - w * 0.4)} -120L${n1(x + w * 0.4)} -120L${n1(x + sl + w * 1.7)} 1560L${n1(x + sl - w * 1.7)} 1560Z" fill="url(#${uid}r)" opacity="${(0.5 + 0.32 * Math.sin(t * 0.8 + i * 1.9)).toFixed(2)}"/>`;
    }
    s += '</g>';
    for (let i = 0; i < 16; i++) s += `<path d="${blade(-260 + i * 108 + rnd(`k${i}`) * 60, 1650, 330 + rnd(`l${i}`) * 420, 15 + rnd(`v${i}`) * 12, t, i * 0.7, p)}" fill="#14406a" opacity=".85"/>`;
    s += `<path d="M-900 1600Q-300 1500 200 1570T1100 1540T2000 1590V2900H-900Z" fill="#132a55"/>`;
    return s;
  }
  if (p.kind === 'medio') {
    let s = `<defs><linearGradient id="${uid}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b4f7c"/><stop offset=".25" stop-color="#1d2f5f"/><stop offset="1" stop-color="#14173a"/></linearGradient><linearGradient id="${uid}h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#37c2a0"/><stop offset="1" stop-color="#14506e"/></linearGradient></defs>`;
    const tuft = (cx: number, n: number, h: number, sp: number, y: number, seed: number) => {
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n - 0.5;
        s += `<path d="${blade(cx + u * sp, y, h * (1 - Math.abs(u) * 0.8) * (0.75 + rnd(`${seed}-${i}`) * 0.4), 17 + rnd(`w${seed}-${i}`) * 9, t, seed + i, p, u * 0.55)}" fill="url(#${uid}h)" stroke="#0c2444" stroke-width="7" paint-order="stroke" stroke-linejoin="round"/>`;
      }
    };
    tuft(1010, 8, 560, 300, 1690, 3);
    s += `<path d="M-900 1660Q-200 1590 260 1650T1120 1640T2000 1660V2900H-900Z" fill="url(#${uid}f)"/><path d="M-900 1660Q-200 1590 260 1650T1120 1640T2000 1660" stroke="#74d3d2" stroke-width="6" fill="none" opacity=".45"/>`;
    // olla de barro hundida
    s += `<g transform="translate(760 1668) rotate(-17)"><path d="M-78 8Q-104 -86 -34 -118L-42 -146H42L34 -118Q104 -86 78 8Q0 44 -78 8Z" fill="#a4522f" stroke="#2a1130" stroke-width="9" stroke-linejoin="round"/><path d="M-90 -50Q0 -22 90 -50" stroke="#ffd08a" stroke-width="7" fill="none"/><path d="M-72 -22L-48 -40L-24 -16L0 -36L24 -16L48 -40L72 -22" stroke="#4a1a38" stroke-width="6" fill="none" stroke-linejoin="round"/><path d="M-60 -92Q-76 -50 -66 -8" stroke="#e39a62" stroke-width="10" fill="none" stroke-linecap="round" opacity=".7"/><ellipse cy="-146" rx="44" ry="11" fill="#3a1533" stroke="#2a1130" stroke-width="7"/></g>`;
    for (let i = 0; i < 11; i++) {
      const x = -200 + i * 148 + rnd(`r${i}`) * 70;
      const w = 28 + rnd(`rw${i}`) * 46;
      const y = 1690 + rnd(`ry${i}`) * 120;
      s += `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1(w)}" ry="${n1(w * 0.56)}" fill="#3b4f86" stroke="#141437" stroke-width="6"/><path d="M${n1(x - w * 0.6)} ${n1(y - w * 0.22)}Q${n1(x)} ${n1(y - w * 0.62)} ${n1(x + w * 0.5)} ${n1(y - w * 0.28)}" stroke="#86c7e0" stroke-width="5" fill="none" stroke-linecap="round" opacity=".6"/>`;
    }
    // pétalos de cempasúchil que se hunden
    for (let i = 0; i < 9; i++) {
      const u = (t * (34 + rnd(`pv${i}`) * 26) + rnd(`py${i}`) * 1500) % 1500;
      const x = 60 + rnd(`px${i}`) * 960 + Math.sin(t * 1.2 + i * 2) * 46;
      s += `<g transform="translate(${n1(x)} ${n1(150 + u)}) rotate(${n1(Math.sin(t * 1.2 + i * 2 + 1.2) * 38 + i * 40)}) scale(${(0.7 + rnd(`ps${i}`) * 0.5).toFixed(2)} ${(0.45 + 0.4 * Math.abs(Math.sin(t * 0.9 + i))).toFixed(2)})"><path d="M0 24Q-26 2 -12 -20Q-4 -14 0 -22Q4 -14 12 -20Q26 2 0 24Z" fill="#ff9d2e" stroke="#7c2b1d" stroke-width="4"/></g>`;
    }
    return s;
  }
  // frente: oscuro y pegado a la lente
  let s = '';
  const put = (x: number, h: number, w: number, i: number, lean: number) => {
    s += `<path d="${blade(x, 2080, h, w, t * 0.8, i * 1.3, p, lean)}" fill="#0a1a38" stroke="#2f86a0" stroke-width="5" stroke-opacity=".6"/>`;
  };
  for (let i = 0; i < 9; i++) put(-70 + i * 52, 1010 - Math.abs(i - 3) * 85 + rnd(`a${i}`) * 90, 34 + rnd(`b${i}`) * 12, i, (i - 3.5) * 0.06);
  for (let i = 0; i < 7; i++) put(820 + i * 62, 500 + i * 58 + rnd(`d${i}`) * 80, 30 + rnd(`e${i}`) * 12, i + 20, (i - 4) * 0.07);
  s += '<path d="M-900 2010Q0 1900 540 1985T2000 1960V2900H-900Z" fill="#0a1430"/>';
  return s;
}
