// Figura: persona de segunda generación para planos cercanos. Mismo PersonLook y mismos gestos (`neonMotion`) que Person, pero con
// proporción de adulto (4.4 cabezas), cara que gira a tres cuartos con su propio contorno, párpados, manos con dedos y piernas que doblan
// la rodilla con los pies plantados. Origen = piso entre los pies; x hacia la derecha, y negativa hacia arriba; mide 920 de alto.
import React from 'react';
import type {PersonFace, PersonLook} from '../types';
import {useBeat} from '../lib/beat';
import {neonMotion, type Act} from './Person';

type P = [number, number];
export type Mano = 'suelta' | 'abierta' | 'puno' | 'plana' | 'senala';
const INK = '#1a1230';
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a: string, b: string, k: number) => {
  const [x, y] = [rgb(a), rgb(b)];
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join('')}`;
};
const osc = (c: string, k = 0.3) => mix(c, '#1c0f3a', k);
const cla = (c: string, k = 0.2) => mix(c, '#fff2dc', k);
const lerp = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const f1 = (n: number) => n.toFixed(1);

/** curva suave por todos los puntos */
const curva = (p: P[], cerrada = true, k = 1 / 6) => {
  const n = p.length;
  const at = (i: number) => (cerrada ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]);
  let d = `M${f1(p[0][0])},${f1(p[0][1])}`;
  for (let i = 0; i < (cerrada ? n : n - 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += ` C${f1(b[0] + (c[0] - a[0]) * k)},${f1(b[1] + (c[1] - a[1]) * k)} ${f1(c[0] - (e[0] - b[0]) * k)},${f1(c[1] - (e[1] - b[1]) * k)} ${f1(c[0])},${f1(c[1])}`;
  }
  return cerrada ? `${d} Z` : d;
};

/** Extremidad de grosor variable que dobla en `b`. `lo`–`hi` = qué parte del ancho (−0.5 izquierda de la pantalla, 0.5 derecha); `hasta` la corta. */
const tramo = (a: P, b: P, c: P, w: [number, number, number], lo = -0.5, hi = 0.5, hasta = 1) => {
  const [q, r] = [lerp(a, b, 0.7), lerp(b, c, 0.3)];
  const pts: Array<[P, number]> = [];
  for (let i = 0; i <= 5; i++) pts.push([lerp(a, q, i / 5), (0.35 * i) / 5]);
  for (let i = 1; i <= 7; i++) {
    const t = i / 7;
    pts.push([lerp(lerp(q, b, t), lerp(b, r, t), t), 0.35 + 0.3 * t]);
  }
  for (let i = 1; i <= 5; i++) pts.push([lerp(r, c, i / 5), 0.65 + (0.35 * i) / 5]);
  const cut = pts.filter((p) => p[1] <= hasta + 1e-6);
  const side = c[1] - a[1] >= 0 ? 1 : -1;
  const L: string[] = [];
  const R: string[] = [];
  let wEnd = 0;
  cut.forEach(([p, t], i) => {
    const [m, n] = [cut[Math.max(0, i - 1)][0], cut[Math.min(cut.length - 1, i + 1)][0]];
    const len = Math.hypot(n[0] - m[0], n[1] - m[1]) || 1;
    const nx = ((n[1] - m[1]) / len) * side;
    const ny = (-(n[0] - m[0]) / len) * side;
    const ww = t < 0.5 ? w[0] + (w[1] - w[0]) * t * 2 : w[1] + (w[2] - w[1]) * (t - 0.5) * 2;
    wEnd = ww;
    const f = lo === -0.5 && hi === 0.5 ? 1 : Math.min(1, t / 0.2);
    const [a0, b0] = lo === -0.5 ? [lo, lo + (hi - lo) * f] : [hi - (hi - lo) * f, hi];
    L.push(`${f1(p[0] + nx * ww * a0)},${f1(p[1] + ny * ww * a0)}`);
    R.push(`${f1(p[0] + nx * ww * b0)},${f1(p[1] + ny * ww * b0)}`);
  });
  const full = lo === -0.5 && hi === 0.5;
  const s = side > 0 ? 0 : 1;
  return full ? `M${L.join(' L')} A${f1(wEnd / 2)},${f1(wEnd / 2)} 0 0,${s} ${R.reverse().join(' L')} A${f1(w[0] / 2)},${f1(w[0] / 2)} 0 0,${s} ${L[0]} Z` : `M${L.join(' L')} L${R.reverse().join(' L')} Z`;
};
/** codo o rodilla: de las dos soluciones toma la del lado `s` */
const dobla = (a: P, c: P, l1: number, l2: number, s: number): [P, P] => {
  const dx = c[0] - a[0];
  const dy = c[1] - a[1];
  const D = Math.hypot(dx, dy) || 1;
  const d = Math.min(l1 + l2 - 1, Math.max(Math.abs(l1 - l2) + 20, D));
  const u: P = [dx / D, dy / D];
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const y = Math.sqrt(Math.max(0, l1 * l1 - x * x)) * s;
  return [[a[0] + u[0] * x - u[1] * y, a[1] + u[1] * x + u[0] * y], [a[0] + u[0] * d, a[1] + u[1] * d]];
};

/* ------------------------------------------------------------------ cabeza */
// contorno de frente y a tres cuartos (viendo a la derecha), punto por punto; en medio se mezclan
const FRENTE: P[] = [[0, -102], [50, -90], [77, -48], [78, 0], [72, 40], [46, 82], [0, 101], [-46, 82], [-72, 40], [-78, 0], [-77, -48], [-50, -90]];
const TRES: P[] = [[-8, -104], [46, -92], [76, -52], [73, -6], [79, 34], [64, 80], [30, 104], [-14, 93], [-50, 58], [-76, 22], [-95, -32], [-66, -88]];
// orilla del pelo sobre la cara: de la nuca, por la oreja y la frente, a la otra sien
const LINEA: P[] = [[-79, 14], [-77, 4], [-70, 8], [-66, -34], [-38, -60], [0, -57], [38, -60], [66, -34], [72, 6]];
const LINEA3: P[] = [[-78, 32], [-62, 16], [-38, 12], [-30, -30], [-6, -60], [34, -62], [58, -66], [74, -56], [80, -40]];

const CARA: Record<PersonFace, {up: number; lo: number; iris: number; ceja: [number, number]}> = {
  neutral: {up: 30, lo: 22, iris: 12.5, ceja: [0, 0]},
  happy: {up: 33, lo: 17, iris: 13, ceja: [-3, 2]},
  grin: {up: 31, lo: 11, iris: 13, ceja: [-6, 3]},
  talk: {up: 33, lo: 22, iris: 12.5, ceja: [-3, 0]},
  surprised: {up: 43, lo: 29, iris: 10.5, ceja: [-9, 6]},
  worried: {up: 34, lo: 23, iris: 11.5, ceja: [-3, 17]},
  sad: {up: 25, lo: 22, iris: 12, ceja: [1, 15]},
  angry: {up: 23, lo: 17, iris: 12, ceja: [7, -17]},
};

const Boca: React.FC<{face: PersonFace; open: number; piel: string}> = ({face, open, piel}) => {
  const st = {fill: 'none', stroke: osc(piel, 0.68), strokeWidth: 5.5, strokeLinecap: 'round' as const};
  switch (face) {
    case 'grin':
      return (
        <g>
          <path d="M-31,-7 Q0,3 31,-7 C28,19 13,27 0,27 C-13,27 -28,19 -31,-7 Z" fill="#5a1024" />
          <path d="M-15,21 Q0,9 15,21 Q8,27 0,27 Q-8,27 -15,21 Z" fill="#f0626a" />
          <path d="M-28,-5 Q0,4 28,-5 L24,6 Q0,13 -24,6 Z" fill="#fff" />
          <path d="M-36,-11 Q-34,-5 -30,-5 M36,-11 Q34,-5 30,-5" {...st} strokeWidth={4.5} />
        </g>
      );
    case 'talk':
      return (
        <g>
          <path d={`M-22,0 Q0,-9 22,0 Q18,${10 + open * 24} 0,${12 + open * 24} Q-18,${10 + open * 24} -22,0 Z`} fill="#5a1024" />
          <path d="M-17,-1 Q0,-7 17,-1 L14,4 Q0,1 -14,4 Z" fill="#fff" />
        </g>
      );
    case 'surprised':
      return (
        <g>
          <path d="M0,-9 C15,-9 20,3 19,14 C18,27 9,33 0,33 C-9,33 -18,27 -19,14 C-20,3 -15,-9 0,-9 Z" fill="#5a1024" />
          <path d="M-13,-3 Q0,-9 13,-3 L11,3 Q0,-1 -11,3 Z" fill="#fff" />
          <path d="M-11,26 Q0,15 11,26 Q6,33 0,33 Q-6,33 -11,26 Z" fill="#f0626a" />
        </g>
      );
    case 'worried':
      return (
        <g>
          <path d="M-24,2 Q0,-10 24,2 Q22,18 0,16 Q-22,18 -24,2 Z" fill="#fff" stroke={osc(piel, 0.68)} strokeWidth={4.5} strokeLinejoin="round" />
          <path d="M-22,8 Q0,2 22,8 M-9,-3 V15 M9,-3 V15" fill="none" stroke={osc(piel, 0.55)} strokeWidth={2.5} />
        </g>
      );
    case 'sad':
      return <path d="M-22,10 Q0,-8 22,10" {...st} />;
    case 'angry':
      return <path d="M-22,6 Q-6,-5 22,4" {...st} />;
    case 'neutral':
      return <path d="M-19,2 Q2,5 20,0" {...st} />;
    default:
      return <path d="M-28,-5 Q0,20 28,-5 M-33,-9 Q-31,-4 -27,-4 M33,-9 Q31,-4 27,-4" {...st} />;
  }
};

const Cabeza: React.FC<{who: PersonLook; face: PersonFace; gaze: [number, number]; blink: number; open: number; giro: number; id: string; filo?: string; luz: number; espalda?: boolean; asoma?: number; gorro?: boolean; sudor?: number; melena?: boolean}> = ({who, face, gaze, blink, open, giro, id, filo, luz, espalda, asoma = 0, gorro, sudor = 0, melena}) => {
  const piel = who.skin ?? '#c98a5b';
  const pelo = who.hairColor ?? (who.age === 'old' ? '#d9d6ea' : '#3a2416');
  const m = giro < 0 ? -1 : 1; // la cara a tres cuartos se dibuja viendo a la derecha y se refleja
  const g = Math.min(1, Math.abs(giro));
  const L = luz * m;
  const mz = (a: P[], b: P[]) => a.map((p, i) => lerp(p, b[i], g));
  const cab = mz(FRENTE, TRES);
  const lin = mz(LINEA, LINEA3);
  const R = 90;
  const ang = 0.39 * g;
  const X = (x: number) => R * Math.sin(Math.asin(x / R) + ang);
  const W = (x: number) => Math.cos(Math.asin(x / R) + ang) / Math.cos(Math.asin(x / R));
  const c = CARA[face];
  const q = Math.max(0, 1 - blink * 1.25);
  const [up, lo] = [c.up * q + 3 * (1 - q), c.lo * q + 9 * (1 - q)];
  const gx = gaze[0] * m * 7;
  const gy = gaze[1] * 6;
  const orejaX = -78 + 30 * g;
  const narizX = X(0) + 11 * g;
  const bocaX = X(0) - 1 * g;
  const cara = curva(cab);
  const crece = (e: number, ey = e) => cab.map(([x, y]) => [x * (1 + e / 90), y * (1 + ey / 100)] as P);
  const h = who.hair ?? 'short';
  // casco de pelo: contorno de arriba + orilla sobre la cara
  const casco = (e: number, ey = e) => {
    const o = crece(e, ey);
    return `${curva([lin[8], lerp(o[2], o[3], 0.35 * (1 - g)), o[1], o[0], o[11], o[10], lerp(o[9], o[10], 0.1), lin[0]], false)} ${curva([lin[0], lin[1], lin[2], lin[3], lin[4], lin[5], lin[6], lin[7], lin[8]], false, 0.13).replace('M', 'L')} Z`;
  };
  const rizos = (e: number, r: number, n: number) => {
    const o = crece(e);
    const ring = [lin[8], o[2], o[1], o[0], o[11], o[10], lerp(o[10], o[9], 0.7), lin[0]];
    const out: Array<[P, number]> = [];
    for (let i = 0; i < n; i++) {
      const u = (i / (n - 1)) * (ring.length - 1);
      const k = Math.min(ring.length - 2, Math.floor(u));
      out.push([lerp(ring[k], ring[k + 1], u - k), r * (0.86 + 0.28 * Math.abs(Math.sin(i * 2.4)))]);
    }
    for (const [i, rr] of [[3, 15], [4, 17], [5, 17], [6, 14]] as const) out.push([[lin[i][0] - 2, lin[i][1] - 15], (rr * r) / 26]);
    return out;
  };
  const bolas = h === 'afro' ? rizos(30, 34, 13) : h === 'curly' ? rizos(10, 25, 12) : [];
  const pelosD = bolas.map(([p, r]) => `M${f1(p[0] - r)},${f1(p[1])} a${f1(r)},${f1(r)} 0 1,1 ${f1(2 * r)},0 a${f1(r)},${f1(r)} 0 1,1 ${f1(-2 * r)},0 Z`).join(' ');
  const cascoD = h === 'afro' ? casco(26) : h === 'curly' ? casco(12) : h === 'buzz' ? casco(2) : casco(9, 11);
  const larga = h === 'long' || h === 'bob' || h === 'braid';
  const largo = h === 'long' ? 196 : h === 'bob' ? 92 : 40;
  const audX = orejaX - 2;
  // la melena va detrás del cuerpo: Figura la pide aparte
  if (melena) return larga && !espalda ? <g transform={`scale(${m},1)`}><path d={curva([[0, -112], [62, -98], [90 - 6 * g, -40], [90 - 22 * g, 30], [84 - 26 * g, largo], [0, largo + 12], [-88 - 8 * g, largo], [-94 - 10 * g, 30], [-90 - 14 * g, -40], [-60, -98]])} fill={osc(pelo, 0.22)} /></g> : null;
  if (espalda) {
    const masa = curva([[0, -112], [54, -98], [84, -54], [86, 0], [78, 44], [48, 74], [0, 82], [-48, 74], [-78, 44], [-86, 0], [-84, -54], [-54, -98]]);
    const orilla: P[] = [[0, -112], [44, -104], [76, -74], [90, -32], [90, 12], [74, 50], [40, 76], [0, 86], [-40, 76], [-74, 50], [-90, 12], [-90, -32], [-76, -74], [-44, -104]];
    return (
      <g>
        {filo && <g fill={filo} transform={`translate(${luz * 5},-4)`}><path d={masa} />{h === 'curly' && orilla.map(([a, b2], i) => <circle key={i} cx={a} cy={b2} r={25} />)}</g>}
        {!who.headphones && [-1, 1].map((n) => <ellipse key={n} cx={n * 84} cy={8} rx={13} ry={20} fill={piel} />)}
        <path d={curva(cab)} fill={osc(piel, 0.2)} />
        {asoma !== 0 && <path d={curva([[asoma * 30, -58], [asoma * 90, -40], [asoma * 104, 4], [asoma * 102, 30], [asoma * 84, 70], [asoma * 52, 96], [asoma * 20, 80]])} fill={piel} />}
        {h !== 'bald' && <path d={masa} fill={pelo} transform={asoma ? `translate(${-asoma * 40},0)` : undefined} />}
        {h === 'curly' && orilla.map(([a, b2], i) => <circle key={i} cx={a - asoma * 44} cy={b2} r={24 + 3 * Math.sin(i * 2)} fill={pelo} />)}
        {h === 'curly' && [[-40, -50], [10, -70], [46, -30], [-14, -16], [-52, 10], [28, 20], [-10, 48], [56, -76]].map(([a, b2], i) => <path key={i} d={`M${a - 14},${b2 + 3} a15,15 0 0,1 28,-3`} fill="none" stroke={cla(pelo, 0.2)} strokeWidth={5} strokeLinecap="round" />)}
        {who.headphones && (
          <g>
            <path d="M-88,-14 C-92,-100 -54,-140 0,-141 C54,-140 92,-100 88,-14" fill="none" stroke="#221c44" strokeWidth={18} strokeLinecap="round" />
            <path d="M-84,-40 C-82,-102 -50,-134 0,-135 C50,-134 82,-102 84,-40" fill="none" stroke="#5f58a6" strokeWidth={5} strokeLinecap="round" />
            {[-1, 1].map((n) => <g key={n}><rect x={n * 92 - 18} y={-32} width={36} height={74} rx={18} fill="#221c44" /><rect x={n * 97 - 13} y={-25} width={26} height={60} rx={13} fill={who.headphones} /></g>)}
          </g>
        )}
      </g>
    );
  }
  return (
    <g transform={`scale(${m},1)`}>
      <defs>
        <clipPath id={`${id}c`}><path d={cara} /></clipPath>
        <clipPath id={`${id}h`}><path d={cascoD} /><path d={pelosD || 'M0,0'} /></clipPath>
      </defs>
      {/* filo de la luz de atrás: asoma apenas por la orilla */}
      {filo && (
        <g fill={filo} transform={`translate(${L * 5},-4)`}>
          <path d={cara} />
          {h !== 'bald' && !who.hat && <path d={cascoD} />}
          {pelosD && <path d={pelosD} />}
          {who.hat === 'cap' && <path d={curva([[-86 - 14 * g, -30], [-88 - 12 * g, -76], [-48 - 8 * g, -116], [4, -124], [56, -110], [82, -72], [80, -46], [10, -58]], true, 0.15)} />}
        </g>
      )}
      {/* ---- detrás del cráneo */}
      {h === 'bun' && <circle cx={-26 * g} cy={-128} r={34} fill={pelo} />}
      <ellipse cx={78 - 6 * g} cy={6} rx={13} ry={20} fill={osc(piel, 0.16)} />
      {who.headphones && g > 0.55 && g < 0.85 && <rect x={62 - 6 * g} y={-32} width={26} height={66} rx={13} fill={osc(who.headphones, 0.35)} />}
      {/* ---- cara */}
      <path d={cara} fill={piel} />
      <g clipPath={`url(#${id}c)`}>
        {/* sombra del lado contrario a la luz y bajo el pelo */}
        <path d={curva(cab.map(([x, y]) => [x + L * 24, y - 9] as P))} fill="none" />
        <path d={`M${-L * 130},-130 H${-L * 58} C${-L * 40},-40 ${-L * 74},30 ${-L * 26},120 H${-L * 130} Z`} fill={osc(piel, 0.2)} />
        {h !== 'bald' && <path d={casco(9)} transform="translate(0,11)" fill={osc(piel, 0.26)} />}
        <g fill={mix(piel, '#ff3d4a', 0.42)} opacity={0.38}>
          <ellipse cx={X(-50)} cy={33} rx={17 * W(-50)} ry={11} />
          <ellipse cx={X(48)} cy={33} rx={17 * W(48)} ry={11} />
        </g>
        {who.beard === 'full' && (
          <path fillRule="evenodd" fill={pelo} d={`${curva([lerp([-70, 0], [-40, 6], g), lerp([-60, 34], [-26, 34], g), [bocaX - 34, 38], [bocaX, 36], [bocaX + 32, 38], lerp([60, 34], [74, 30], g), lerp([76, 0], [92, 14], g), [100, 60], [70, 130], [-70, 130], [-110, 60], lerp([-90, 0], [-60, 20], g)])} ${curva([[bocaX - 27, 54], [bocaX, 50], [bocaX + 27, 54], [bocaX + 20, face === 'neutral' || face === 'happy' ? 70 : 84], [bocaX, face === 'neutral' || face === 'happy' ? 73 : 89], [bocaX - 20, face === 'neutral' || face === 'happy' ? 70 : 84]])}`} />
        )}
      </g>
      {/* ---- ojos */}
      {[-34, 34].map((x) => {
        const s = x < 0 ? -1 : 1;
        const blanco = `M-22,3 C-17,${-up} 15,${-up} 22,1 C15,${lo} -13,${lo + 1} -22,3 Z`;
        return (
          <g key={x} transform={`translate(${X(x)},-2)`}>
            <g transform={`scale(${W(x) * (s < 0 ? -1 : 1)},1)`}>
              <clipPath id={`${id}e${s}`}><path d={blanco} /></clipPath>
              <path d={`M-23,3 C-18,${-up - 13} 17,${-up - 13} 24,0 C15,${-up} -17,${-up} -23,3 Z`} fill={osc(piel, 0.24)} />
              <path d={blanco} fill="#fffaf2" />
              <g clipPath={`url(#${id}e${s})`}>
                <g transform={`translate(${gx * (s < 0 ? -1 : 1) - 1},${gy + 1})`}>
                  <circle r={c.iris} fill={who.eyes ?? '#5b3218'} />
                  <circle r={c.iris * 0.6} fill="#0f0a1e" />
                </g>
                <path d={`M-24,3 C-18,${-up} 16,${-up} 24,0`} transform="translate(0,5)" fill="none" stroke={INK} strokeWidth={8} opacity={0.16} />
              </g>
              <path d={`M-21,1 C-16,${-up + 1} 15,${-up + 1} 22,0${who.lashes ? ' L31,-8 M17,-10 L25,-19' : ''}`} fill="none" stroke={INK} strokeWidth={who.lashes ? 5 : 3.8} strokeLinecap="round" strokeLinejoin="round" />
              {(face === 'happy' || face === 'grin') && !who.lashes && <path d={`M-15,${lo * 0.75 + 7} Q0,${lo * 0.75 + 12} 15,${lo * 0.75 + 6}`} fill="none" stroke={osc(piel, 0.3)} strokeWidth={3.5} strokeLinecap="round" />}
              <path d="M-22,-1 C-12,-11 11,-11 25,5 C10,-1 -8,-1 -20,8 C-25,9 -26,3 -22,-1 Z" transform={`translate(0,${-36 + c.ceja[0]}) rotate(${c.ceja[1]})`} fill={h === 'bald' && !who.beard ? osc(piel, 0.6) : osc(pelo, 0.2)} />
            </g>
            {q > 0.3 && <circle cx={gx - 6} cy={gy - 5} r={4.2} fill="#fff" />}
          </g>
        );
      })}
      {/* ---- nariz: puente del lado de la sombra, punta y aleta */}
      <g transform={`translate(${narizX},25)`}>
        {g > 0.2 && <path d={`M${-4 - 5 * g},-26 Q${2 + 6 * g},-14 ${6 + 9 * g},-2`} fill="none" stroke={osc(piel, 0.24)} strokeWidth={5} strokeLinecap="round" opacity={g} />}
        <path d="M-15,3 C-16,-9 -7,-13 1,-13 C11,-13 17,-6 16,2 C15,10 7,11 0,11 C-7,11 -14,10 -15,3 Z" fill={osc(piel, 0.15)} />
        <path d="M-9,9 Q0,14 10,8" fill="none" stroke={osc(piel, 0.45)} strokeWidth={4} strokeLinecap="round" />
        <ellipse cx={4} cy={-6} rx={5} ry={3} fill="#fff" opacity={0.4} />
      </g>
      <g transform={`translate(${bocaX},${who.beard === 'mustache' ? 63 : 58}) scale(${1 - 0.08 * g},1)`}>
        <Boca face={face} open={open} piel={piel} />
        {face !== 'grin' && face !== 'surprised' && face !== 'talk' && <path d="M-8,19 Q0,23 8,19" fill="none" stroke={osc(piel, 0.25)} strokeWidth={4} strokeLinecap="round" />}
      </g>
      {who.beard === 'mustache' && <path d={curva([[bocaX, 42], [bocaX + 16, 39], [bocaX + 33 - 3 * g, 49], [bocaX + 41 - 6 * g, 60], [bocaX + 22, 60], [bocaX, 54], [bocaX - 22, 60], [bocaX - 41, 60], [bocaX - 33, 49], [bocaX - 16, 39]])} fill={pelo} />}
      {who.beard === 'goatee' && <path d={curva([[bocaX - 17, 82], [bocaX, 86], [bocaX + 17, 82], [bocaX + 13, 106], [bocaX, 114], [bocaX - 13, 106]])} fill={pelo} />}
      {/* ---- pelo */}
      {h !== 'bald' && (
        <g>
          <path d={cascoD} fill={pelo} />
          {pelosD && <path d={pelosD} fill={pelo} />}
          <g clipPath={`url(#${id}h)`}>
            {bolas.length > 0
              ? bolas.map(([p, r], i) => i % 2 === 0 && <path key={i} d={`M${f1(p[0] - r * 0.55)},${f1(p[1] + r * 0.1)} a${f1(r * 0.55)},${f1(r * 0.55)} 0 0,1 ${f1(r)},${f1(-r * 0.1)}`} fill="none" stroke={cla(pelo, 0.2)} strokeWidth={5} strokeLinecap="round" />)
              : h !== 'buzz' && [0, 1, 2].map((i) => <path key={i} d={`M${-44 + i * 22 - 14 * g},${-112} Q${-58 + i * 30},${-86} ${-46 + i * 34},${-58}`} fill="none" stroke={cla(pelo, 0.16)} strokeWidth={5} strokeLinecap="round" />)}
          </g>
          {h === 'side' && <path d={curva([[-52 + 22 * g, -96], [-6, -120], [54, -112], [84, -78], [76, -52], [36, -66], [-10, -70], [-44 + 20 * g, -56]])} fill={cla(pelo, 0.09)} />}
          {h === 'braid' && [0, 1, 2, 3, 4].map((i) => <ellipse key={i} cx={-76 + 4 * i * (i % 2 ? 1 : 0.4)} cy={66 + i * 29} rx={19 - i} ry={18} fill={i % 2 ? cla(pelo, 0.12) : pelo} />)}
        </g>
      )}
      {/* ---- oreja de este lado (de frente se ven las dos) */}
      {!who.headphones && !(larga && g > 0.3) && <g transform={`translate(${orejaX},6)`}>
        <path d="M-2,-22 C-19,-26 -20,2 -13,16 C-9,25 2,23 5,14 Z" fill={piel} />
        <path d="M-3,-13 C-12,-14 -12,2 -7,9" fill="none" stroke={osc(piel, 0.38)} strokeWidth={4} strokeLinecap="round" />
      </g>}
      {who.glasses && (
        <g fill="rgba(210,225,255,0.18)" stroke={who.glassesColor ?? INK} strokeWidth={6}>
          {[-34, 34].map((x) => <g key={x} transform={`translate(${X(x)},0) scale(${W(x)},1)`}>{who.glasses === 'round' ? <circle r={29} /> : <rect x={-29} y={-23} width={58} height={48} rx={12} />}</g>)}
          <path d={`M${X(-8)},-3 Q${X(0)},-9 ${X(7)},-3 M${X(-62)},-4 L${orejaX},-8`} fill="none" />
        </g>
      )}
      {who.shades && <path d={`M${X(-64)},-20 H${X(66)} L${X(60)},8 Q${X(34)},30 ${X(10)},4 L${X(4)},-6 L${X(-6)},4 Q${X(-34)},30 ${X(-60)},8 Z`} fill={INK} />}
      {who.hat === 'cap' && (
        <g>
          <path d={curva([[-86 - 14 * g, -30], [-88 - 12 * g, -76], [-48 - 8 * g, -116], [4, -124], [56, -110], [82, -72], [80, -46], [10, -58]], true, 0.15)} fill={who.hatColor ?? '#7f8cff'} />
          <path d={`M${-30 * g},-122 Q${-54 - 10 * g},-90 ${-50 - 14 * g},-44`} fill="none" stroke={osc(who.hatColor ?? '#7f8cff', 0.25)} strokeWidth={4} />
          <path d={`M${-60 + 48 * g},-50 C${-20 + 30 * g},-66 ${50 + 10 * g},-66 ${74 + 6 * g},-48 C${88 + 46 * g},-44 ${84 + 48 * g},-26 ${64 + 50 * g},-28 C${30 + 40 * g},-42 ${-20 + 40 * g},-44 ${-66 + 60 * g},-30 C${-82 + 60 * g},-32 ${-76 + 56 * g},-46 ${-60 + 48 * g},-50 Z`} fill={osc(who.hatColor ?? '#7f8cff', 0.3)} />
          <circle cx={0} cy={-124} r={7} fill={osc(who.hatColor ?? '#7f8cff', 0.25)} />
        </g>
      )}
      {sudor > 0 && [[-34, -66, 0], [44, -72, 0.4], [-20, 44, 0.7]].map(([a, b2, f], i) => {
        const q2 = (sudor + f) % 1;
        return <path key={i} d="M0,-13 C8,-2 9,3 9,6 A9,9 0 0,1 -9,6 C-9,3 -8,-2 0,-13 Z" transform={`translate(${X(a)},${b2 + q2 * 34})`} fill="#8fdcff" stroke="#fff" strokeWidth={2} opacity={Math.min(1, (1 - q2) * 3)} />;
      })}
      {gorro && (
        <g transform={`translate(${-10 * g},-94) rotate(${-10 * g - 4})`}>
          <path d="M-44,0 L0,-112 L44,0 Q0,16 -44,0 Z" fill="#7f8cff" />
          <path d="M-33,-28 L16,-72 L25,-48 L-41,-7 Z M0,-112 L-9,-88 L9,-88 Z" fill="#d8ff2e" />
          <circle cx={0} cy={-114} r={15} fill="#ffa51f" />
        </g>
      )}
      {who.hat === 'beanie' && (
        <g>
          <path d={curva([[-90 - 8 * g, -40], [-84 - 8 * g, -96], [-40, -134], [20, -134], [72, -104], [86, -44]], true, 0.15)} fill={who.hatColor ?? '#7f8cff'} />
          <path d={`M${-92 - 10 * g},-60 Q0,-84 ${88 - 2 * g},-60 V-34 Q0,-58 ${-92 - 10 * g},-34 Z`} fill={cla(who.hatColor ?? '#7f8cff', 0.25)} />
        </g>
      )}
      {who.headphones && (
        <g>
          <path d={`M${audX - 2},-18 C${audX - 22 - 6 * g},-96 ${-58 + 20 * g},-138 ${-2 + 4 * g},-140 C${50 + 4 * g},-140 ${84 - 2 * g},-104 ${84 - 6 * g},-34`} fill="none" stroke="#221c44" strokeWidth={17} strokeLinecap="round" />
          <path d={`M${audX - 4},-22 C${audX - 23 - 6 * g},-97 ${-58 + 20 * g},-140 ${-2 + 4 * g},-142 C${46 + 4 * g},-142 ${80 - 2 * g},-108 ${82 - 6 * g},-44`} fill="none" stroke="#5f58a6" strokeWidth={5} strokeLinecap="round" />
          {g <= 0.55 && <rect x={76 - 16 * g} y={-32} width={30 - 10 * g} height={70} rx={14} fill={who.headphones} stroke="#221c44" strokeWidth={7} />}
          <g transform={`translate(${audX},4)`}>
            <ellipse rx={17 + 13 * g} ry={37} fill="#221c44" />
            <ellipse cx={-3} rx={13 + 11 * g} ry={30} fill={who.headphones} />
            <ellipse cx={-4} rx={7 + 7 * g} ry={17} fill={osc(who.headphones, 0.28)} />
          </g>
        </g>
      )}
    </g>
  );
};

/* ------------------------------------------------------------------ manos */
const dedo = (x: number, y: number, r: number, l: number, w = 11.5) => ({x: x - w / 2, y, width: w, height: l, rx: w / 2, transform: `rotate(${r} ${x} ${y})`});
export const ManoD: React.FC<{tipo: Mano; at: P; ang: number; s: number; piel: string}> = ({tipo, at, ang, s, piel}) => {
  const trazo = {fill: piel, stroke: osc(piel, 0.36), strokeWidth: 2.6};
  const dedos: Array<[number, number, number, number]> =
    tipo === 'abierta' ? [[-14, 24, 16, 36], [-5, 28, 5, 42], [5, 28, -5, 40], [14, 24, -17, 32]]
    : tipo === 'plana' ? [[-12, 26, 3, 28], [-4, 29, 1, 32], [5, 29, -1, 31], [13, 25, -4, 26]]
    : [[-11, 22, -9, 25], [-3, 25, -11, 27], [5, 25, -13, 25], [12, 21, -15, 21]];
  return (
    <g transform={`translate(${at[0]},${at[1]}) rotate(${(-ang * 180) / Math.PI}) scale(${s},1)`}>
      {tipo === 'puno' || tipo === 'senala' ? (
        <g>
          <path d="M-15,-8 H15 C22,4 22,26 14,34 C4,39 -8,38 -15,33 C-23,24 -22,4 -15,-8 Z" fill={piel} />
          {[-13, -4.5, 4, 12.5].map((x, i) => (tipo === 'senala' && i === 0 ? <rect key={x} {...dedo(-10, 18, 2, 50)} {...trazo} /> : <rect key={x} x={x - 5.5} y={14 - Math.abs(i - 1.5)} width={11} height={25} rx={5.5} {...trazo} />))}
          <rect {...dedo(-17, 4, -50, 30, 13)} {...trazo} />
        </g>
      ) : (
        <g>
          <rect {...dedo(-14, 5, tipo === 'abierta' ? 52 : 24, 32, 13)} {...trazo} />
          {dedos.map((d, i) => <rect key={i} {...dedo(...d)} {...trazo} />)}
          <path d="M-14,-10 H14 C20,2 21,18 18,31 Q0,40 -18,30 C-21,16 -20,2 -14,-10 Z" fill={piel} />
          {tipo !== 'abierta' && <path d="M-8,29 v6 M1,31 v6 M9,29 v6" stroke={osc(piel, 0.36)} strokeWidth={2.6} strokeLinecap="round" />}
        </g>
      )}
    </g>
  );
};

/* ------------------------------------------------------------------ figura */
export interface FiguraProps {
  who: PersonLook;
  act: Act;
  /** piso entre los pies y altura, en el lienzo donde se dibuja */
  x: number;
  y: number;
  h: number;
  t: number;
  seed: string;
  /** a dónde llega cada mano (mismo lienzo que x, y); sin punto, sigue la pose */
  izq?: P;
  der?: P;
  /** cuánto obedece cada mano a ese punto (0 = la pose, 1 = el punto) */
  izqK?: number;
  derK?: number;
  /** velocidad de cada mano en px/s: la mano se queda un poco atrás de la muñeca, como algo suelto */
  izqV?: P;
  derV?: P;
  /** grados extra de la cabeza: va detrás del cuerpo */
  cabeza?: number;
  gorro?: boolean;
  /** segundos con corte de cámara: ahí el giro de nuca a cara es inmediato */
  cortes?: number[];
  /** gotas: fase que corre con el tiempo; 0 = sin sudor */
  sudor?: number;
  /** forma de cada mano */
  manos?: [Mano, Mano];
  /** dónde pisa cada pie, respecto a x, y */
  pies?: [P, P];
  /** inclinación del cuerpo en grados y cuánto baja la cadera */
  inclina?: number;
  baja?: number;
  /** color del filo de luz de atrás y de qué lado pega (−1 izquierda, 1 derecha) */
  filo?: string;
  luz?: 1 | -1;
  /** detalle de ropa */
  extra?: 'abierta' | 'gafete';
  /** para meter un objeto entre el cuerpo y las manos */
  parte?: 'todo' | 'cuerpo' | 'brazos';
}
const BRAZO = 124;
const ANTE = 112;

export const Figura: React.FC<FiguraProps> = ({who, act, x, y, h, t, seed, izq, der, izqK = 1, derK = 1, izqV, derV, cabeza = 0, gorro, sudor, cortes, manos, pies, inclina = 0, baja = 0, filo, luz = 1, extra, parte = 'todo'}) => {
  const {b: beat, rest} = useBeat();
  const id = `fg${seed}`.replace(/[^\w-]/g, '');
  const k = h / 920;
  const mo = neonMotion(who, act, seed, t, beat, rest);
  const piel = who.skin ?? '#c98a5b';
  const top = who.top ?? '#ff4a1f';
  const pant = who.bottom ?? '#3b3f8f';
  const larga = who.outfit === 'sweater' || who.outfit === 'labcoat';
  const falda = who.outfit === 'dress';
  const B = mo.turnBody;
  const vol = mo.hop * 0.9;
  const cad: P = [mo.sideX, -412 + mo.sink * 1.3 + baja + vol];
  const giroT = mo.twist + inclina;
  const rad = (giroT * Math.PI) / 180;
  const rota = ([px, py]: P): P => [cad[0] + px * Math.cos(rad) - py * Math.sin(rad), cad[1] + px * Math.sin(rad) + py * Math.cos(rad)];
  // todo lo del torso se escribe respecto a la cadera (0,0) y luego se inclina
  const resp = mo.breath * 0.7;
  const hom: [P, P] = [rota([-67 + B * 11, -254 - resp - mo.lift]), rota([67 + B * 3, -254 - resp - mo.lift])];
  const brazo = (i: 0 | 1): {co: P; mu: P; an: number} => {
    const g = i ? der : izq;
    const q = g ? (i ? derK : izqK) : 0;
    const s = i ? 1 : -1;
    const [a, b] = i ? [mo.arms[2], mo.arms[3]] : [mo.arms[0], mo.arms[1]];
    const A = ((a * s - giroT) * Math.PI) / 180;
    const C = (((a + b) * s - giroT) * Math.PI) / 180;
    const co0: P = [hom[i][0] + BRAZO * Math.sin(A), hom[i][1] + BRAZO * Math.cos(A)];
    const pose = {co: co0, mu: [co0[0] + ANTE * Math.sin(C), co0[1] + ANTE * Math.cos(C)] as P, an: C};
    if (!g || q <= 0) return pose;
    const G: P = [(g[0] - x) / k, (g[1] - y) / k];
    const L = lerp([pose.mu[0] + 30 * Math.sin(C), pose.mu[1] + 30 * Math.cos(C)], G, q);
    const d = Math.hypot(L[0] - hom[i][0], L[1] - hom[i][1]);
    const m = lerp(hom[i], L, Math.max(0.2, (d - 30) / d)); // el punto es la palma, no la muñeca
    const op = [dobla(hom[i], m, BRAZO, ANTE, 1), dobla(hom[i], m, BRAZO, ANTE, -1)];
    const pesa = (c: P) => c[1] + s * c[0] * 1.15; // el codo cuelga y abre hacia afuera, nunca hacia el pecho
    // cuando las dos formas de doblar el codo pesan casi lo mismo, se mezclan: así el brazo pasa de una a otra sin brincar en un cuadro
    const cual = Math.max(0, Math.min(1, 0.5 + (pesa(op[0][0]) - pesa(op[1][0])) / 80));
    const sc = cual * cual * (3 - 2 * cual);
    const [co1r, mu] = [lerp(op[1][0], op[0][0], sc), lerp(op[1][1], op[0][1], sc)];
    const co1: P = [co1r[0], co1r[1] + 64 * sc * (1 - sc)]; // a media mezcla el codo cuelga un poco: el brazo nunca queda recto como regla
    // con la mano cerca, el codo sale hacia la lente: se ve corto, no como ala
    const cerca = Math.max(0, Math.min(1, (0.92 - d / (BRAZO + ANTE + 30)) / 0.3));
    const co = lerp(co1, lerp(hom[i], mu, 0.5), 0.52 * cerca);
    const an = Math.atan2(mu[0] - co[0], mu[1] - co[1]);
    const vm = i ? derV : izqV;
    // arrastre: la mano gira hacia de donde viene, hasta ~26°
    const cae = vm ? Math.max(-0.45, Math.min(0.45, (-(vm[0] * Math.cos(an) - vm[1] * Math.sin(an)) / k) * 0.00042)) * q : 0;
    return {co, mu, an: an + cae};
  };
  const abre = act.pose === 'cheer' || mo.cur.pose === 'cheer' || mo.cur.pose === 'wave' || mo.cur.pose === 'shrug';
  const Brazo: React.FC<{i: 0 | 1}> = ({i}) => {
    const {co, mu, an} = brazo(i);
    const s = i ? 1 : -1;
    const w: [number, number, number] = [44, 37, 27];
    const m: [number, number, number] = larga ? [58, 50, 40] : [46, 57, 63];
    const corte = larga ? 1 : 0.42;
    const tela = top;
    return (
      <g>
        <path d={tramo(hom[i], co, mu, w)} fill={piel} />
        <path d={tramo(hom[i], co, mu, w, luz > 0 ? -0.5 : 0.12, luz > 0 ? -0.12 : 0.5)} fill={osc(piel, 0.22)} />
        {filo && s === luz && <path d={tramo(hom[i], co, mu, w, luz > 0 ? 0.38 : -0.5, luz > 0 ? 0.5 : -0.38)} fill={filo} />}
        <ManoD tipo={manos?.[i] ?? (abre ? 'abierta' : mo.cur.pose === 'clap' ? 'plana' : 'suelta')} at={mu} ang={an} s={s} piel={piel} />
        {/* manga */}
        <path d={tramo(hom[i], co, mu, m, -0.5, 0.5, corte).replace(/A[\d.]+,[\d.]+ 0 0,[01] /, 'L')} fill={tela} />
        <path d={tramo(hom[i], co, mu, m, luz > 0 ? -0.5 : 0.1, luz > 0 ? -0.1 : 0.5, corte)} fill={osc(tela, 0.22)} />
        {filo && s === luz && <path d={tramo(hom[i], co, mu, m, luz > 0 ? 0.39 : -0.5, luz > 0 ? 0.5 : -0.39, corte)} fill={filo} />}
        {larga && <path d={`M${lerp(co, mu, 0.9).join(',')} L${lerp(co, mu, 1.02).join(',')}`} stroke={osc(tela, 0.3)} strokeWidth={43} />}
        {/* arruga del codo o de la axila */}
        <path d={`M${f1(hom[i][0] - s * 16)},${f1(hom[i][1] + 40)} q${s * 12},2 ${s * 20},-8`} stroke={osc(tela, 0.4)} strokeWidth={4} fill="none" strokeLinecap="round" />
      </g>
    );
  };

  /* piernas: el pie se queda plantado y la rodilla absorbe */
  const P0 = pies ?? ([[-46, 0], [46, 0]] as [P, P]);
  const pasos = [mo.stepL, mo.stepR];
  const Pierna: React.FC<{i: 0 | 1}> = ({i}) => {
    const s = i ? 1 : -1;
    const pie: P = [P0[i][0], P0[i][1] + vol - pasos[i] * 0.8];
    const cd: P = [cad[0] + s * 30, cad[1] + 4];
    // de frente cada rodilla abre hacia su lado; girado, las dos apuntan a donde mira. El cambio se reparte en varios cuadros (antes brincaba en uno)
    const gB = B >= 0 ? 1 : -1;
    const g0 = Math.max(0, Math.min(1, (Math.abs(B) - 0.06) / 0.68)); // el giro del cuerpo tarda 11 cuadros: el cambio ocupa unos 5
    const girado = g0 * g0 * (3 - 2 * g0);
    const [ro0, to] = dobla(cd, [pie[0], pie[1] - 34], 198, 196, -s + (s - gB) * girado);
    const ro = lerp(lerp(cd, to, 0.5), ro0, 0.38 + 0.62 * Math.min(1, Math.abs(B) / 0.6)); // de frente la rodilla apunta a la lente
    const w: [number, number, number] = falda ? [44, 38, 28] : [70, 58, 48];
    const c = falda ? piel : pant;
    // el tenis pasa de abierto de frente a de lado; si tiene que voltearse, se angosta (apunta a la lente) y abre al otro lado
    const tenis0 = s * 0.62 + (gB - s * 0.62) * girado;
    const tenis = Math.abs(tenis0) < 0.3 ? (tenis0 < 0 ? -0.3 : 0.3) : tenis0;
    return (
      <g>
        {/* tenis: de lado cuando el cuerpo va girado, abierto de frente si no */}
        <g transform={`translate(${to[0]},${to[1] + 34}) scale(${Math.round(tenis * 100) / 100},1)`}>
          <path d="M-28,-36 C-33,-20 -34,-10 -33,-6 H62 C64,-20 52,-27 34,-30 C24,-33 20,-40 18,-46 H-24 Z" fill={who.shoes ?? '#2a2550'} />
          <path d="M34,-30 C52,-27 64,-20 62,-6 H40 C44,-16 40,-24 34,-30 Z" fill={cla(who.shoes ?? '#2a2550', 0.35)} />
          <path d="M8,-32 l14,-7 M15,-26 l15,-7" stroke="#fff" strokeWidth={4} strokeLinecap="round" />
          <path d="M-35,-9 H64 Q67,2 58,2 H-29 Q-37,2 -35,-9 Z" fill="#fff" />
          <path d="M-35,-9 H64" stroke={osc('#ffffff', 0.35)} strokeWidth={2.5} />
        </g>
        <path d={tramo(cd, ro, to, w).replace(/A[\d.]+,[\d.]+ 0 0,[01] /, 'L')} fill={c} />
        <path d={tramo(cd, ro, to, w, luz > 0 ? -0.5 : 0.1, luz > 0 ? -0.1 : 0.5)} fill={osc(c, 0.26)} />
        {filo && s === luz && <path d={tramo(cd, ro, to, w, luz > 0 ? 0.4 : -0.5, luz > 0 ? 0.5 : -0.4)} fill={filo} opacity={0.75} />}
        {!falda && (
          <>
            <path d={`M${f1(ro[0] - 17)},${f1(ro[1] - 3)} q14,8 30,1 M${f1(ro[0] - 12)},${f1(ro[1] + 10)} q12,5 22,-1`} stroke={osc(c, 0.45)} strokeWidth={4} fill="none" strokeLinecap="round" />
            <path d={`M${lerp(ro, to, 0.93).map(f1).join(',')} L${lerp(ro, to, 1.015).map(f1).join(',')}`} stroke={cla(c, 0.28)} strokeWidth={51} />
          </>
        )}
      </g>
    );
  };

  const b = B * 7;
  const torso = falda
    ? curva([[-24 + b, -270], [24 + b, -270], [62 + b, -258], [66 + b, -214], [48, -90], [52, -30], [94, 150], [0, 166], [-94, 150], [-52, -30], [-48, -90], [-66 + b, -214], [-62 + b, -258]], true, 0.13)
    : curva([[-24 + b, -272], [24 + b, -272], [62 + b, -262], [73 + b, -226], [65 + b, -120], [66, 6], [40, 17], [-40, 17], [-66, 6], [-65 + b, -120], [-73 + b, -226], [-62 + b, -262]], true, 0.13);
  const camiseta = extra === 'abierta' ? '#f4efe6' : top;
  const giroC = mo.turn;
  const lejos: 0 | 1 = B < -0.3 ? 0 : 1;
  const conBrazos = parte !== 'cuerpo';
  // de nuca a cara (y al revés) pasa por dos poses intermedias: asoma la mejilla y luego el tres cuartos cerrado
  const vuelta = (act.acts ?? []).filter((a) => a.at > 0 && a.at <= t && a.back !== undefined).pop();
  const pasa = vuelta && !cortes?.some((c) => Math.abs(c - vuelta.at) < 0.04) ? (t - vuelta.at) / 0.24 : 9;
  const deFrente = !mo.cur.back;
  const lado = (act.acts ?? []).filter((a) => a.at <= t + 0.01 && a.side && a.side !== 'front').pop()?.side === 'left' ? -1 : 1;
  const asoma = pasa < 1 && (deFrente ? pasa < 0.45 : pasa >= 0.55) ? lado : 0;
  const cierra = pasa < 1 && !asoma;
  const atras = pasa < 1 ? asoma !== 0 : mo.cur.back;
  const susto = (act.acts ?? []).filter((a) => a.at <= t).pop();
  const parpado = susto && t - susto.at < 0.9 && !mo.cur.shut && (mo.face === 'surprised' || mo.face === 'worried') ? 0 : mo.blink; // el susto abre los ojos, no los cierra
  const brazos = (
    <>
      <Brazo i={lejos} />
      <Brazo i={(1 - lejos) as 0 | 1} />
    </>
  );
  return (
    <g transform={`translate(${x},${y}) scale(${k})`}>
      {parte !== 'brazos' && (
        <>
          <ellipse cx={(P0[0][0] + P0[1][0]) / 2} cy={2} rx={118} ry={12} fill="#07060f" opacity={0.45} />
          <Pierna i={lejos} />
          <Pierna i={(1 - lejos) as 0 | 1} />
          {atras && conBrazos && brazos}
          <g transform={`translate(${cad[0]},${cad[1]}) rotate(${giroT})`}>
            <g transform={`translate(${b + B * 4},${-372 - resp}) rotate(${mo.tilt - giroT * 0.55 + cabeza} 0 76)`}>
              <Cabeza who={who} face={mo.face} gaze={mo.gaze} blink={0} open={0} giro={giroC} id={`${id}m`} luz={luz} espalda={atras} melena />
            </g>
            {/* cuello */}
            <path d={`M${-27 + b},-330 H${27 + b} L${31 + b},-262 Q${b},-238 ${-31 + b},-262 Z`} fill={osc(piel, 0.26)} />
            <clipPath id={`${id}t`}><path d={torso} /></clipPath>
            {filo && <path d={torso} transform={`translate(${luz * 5},-2)`} fill={filo} />}
            <path d={torso} fill={atras ? top : camiseta} />
            <g clipPath={`url(#${id}t)`}>
              {extra === 'abierta' && (
                <g>
                  {atras && <path d="M-120,-300 H120 V60 H-120 Z" fill={top} />}
                  <path d={`M${-90 + b},-300 H${-26 + b} C${-34 + b},-200 ${-16 + b},-90 ${-30 + b * 0.4},60 H-110 Z`} fill={top} />
                  <path d={`M${90 + b},-300 H${28 + b} C${44 + b},-200 ${30 + b},-90 ${38 + b * 0.4},60 H110 Z`} fill={top} />
                  {/* estampado de hojas */}
                  {[...(atras ? [[0, -214, 20], [-14, -96, -30], [8, -20, 15]] : []), [-46, -128, -20], [-66, -62, 40], [-42, 0, -10], [60, -204, -30], [56, -132, 24], [64, -60, -34], [58, 4, 12]].map(([px, py, r], j) => (
                    <path key={j} d="M0,-20 C13,-8 13,8 0,20 C-13,8 -13,-8 0,-20 Z M0,-14 V14" transform={`translate(${px + b},${py}) rotate(${r})`} fill={j % 2 ? '#ff4a1f' : '#7a2a8c'} stroke={top} strokeWidth={2} />
                  ))}
                  {!atras && <path d={`M${-26 + b},-300 C${-34 + b},-200 ${-16 + b},-90 ${-30 + b * 0.4},60 M${28 + b},-300 C${44 + b},-200 ${30 + b},-90 ${38 + b * 0.4},60`} fill="none" stroke={osc(top, 0.4)} strokeWidth={5} />}
                </g>
              )}
              <path d={luz > 0 ? 'M-130,-300 H-44 C-26,-180 -40,-60 -20,180 H-130 Z' : 'M130,-300 H44 C26,-180 40,-60 20,180 H130 Z'} fill="#1c0f3a" opacity={0.2} />
              {/* sombra de la cabeza sobre el pecho */}
              <ellipse cx={b + giroC * 16} cy={-268} rx={62} ry={30} fill="#1c0f3a" opacity={0.24} />
              <path d="M-52,-34 q24,12 46,2 M52,-52 q-20,10 -38,4 M-40,8 q30,10 62,0" fill="none" stroke="#1c0f3a" opacity={0.28} strokeWidth={4.5} strokeLinecap="round" />
              {who.outfit === 'sweater' && <path d="M-90,-150 l22,18 l22,-18 l23,18 l23,-18 l23,18 l23,-18 l22,18 l22,-18" fill="none" stroke={cla(top, 0.6)} strokeWidth={9} strokeLinejoin="round" />}
              {who.outfit === 'shirt' && !extra && <path d={`M${b},-262 L0,40`} stroke={osc(top, 0.3)} strokeWidth={4} />}
            </g>
            {/* cuello de la ropa */}
            {atras && <path d="M-38,-276 Q0,-252 38,-276 L44,-254 Q0,-226 -44,-254 Z" fill={cla(top, 0.2)} stroke={osc(top, 0.35)} strokeWidth={3} strokeLinejoin="round" />}
            {!atras && <g>
            <path d={`M${-33 + b},-268 Q${b + 3},-232 ${35 + b},-268 Q${b},-250 ${-33 + b},-268 Z`} fill={osc(piel, 0.12)} />
            <path d={`M${-34 + b},-270 Q${b + 3},-230 ${36 + b},-270`} fill="none" stroke={osc(camiseta, 0.24)} strokeWidth={8} strokeLinecap="round" />
            {(extra === 'abierta' || who.outfit === 'shirt') && <path d={`M${-34 + b},-282 L${-56 + b},-250 L${-26 + b},-222 L${-18 + b},-250 Z M${34 + b},-282 L${58 + b},-250 L${34 + b},-222 L${20 + b},-250 Z`} fill={cla(top, 0.2)} stroke={osc(top, 0.35)} strokeWidth={3} strokeLinejoin="round" />}
            {extra === 'gafete' && (
              <g>
                <path d={`M${-30 + b},-268 L${-10 + b},-182 L${34 + b},-268`} fill="none" stroke="#d8ff2e" strokeWidth={7} strokeLinejoin="round" />
                <g transform={`translate(${-10 + b},-182) rotate(${-giroT * 0.8 + Math.sin(t * 5) * 3})`}>
                  <rect x={-25} y={0} width={50} height={66} rx={6} fill="#fff" />
                  <rect x={-25} y={0} width={50} height={18} rx={6} fill="#ff4a1f" />
                  <text y={46} textAnchor="middle" fontSize={16} fontWeight={900} fontFamily="Archivo, sans-serif" fill={INK}>CREW</text>
                </g>
              </g>
            )}
            </g>}
            <g transform={`translate(${b + B * 4},${-372 - resp}) rotate(${mo.tilt - giroT * 0.55 + cabeza} 0 76)`}>
              <Cabeza who={who} face={mo.face} gaze={mo.gaze} blink={parpado} open={mo.open} giro={cierra ? lado : giroC} id={id} filo={filo} luz={luz} espalda={atras} asoma={asoma} gorro={gorro} sudor={sudor} />
            </g>
          </g>
        </>
      )}
      {conBrazos && !atras && brazos}
    </g>
  );
};
