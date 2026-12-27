// Piezas del estilo neon para videos de cielo y calendario: órbita, almanaque, barrio, piñata y contorno.
import React, {useMemo} from 'react';
import {Easing, interpolate, random, useCurrentFrame, useVideoConfig} from 'remotion';
import type {CalendarLayer, OrbitLayer, OutlineLayer, PinataLayer, TownLayer} from '../types';
import {clamp} from '../lib/anim';
import {fonts, neon} from '../theme';
import {FloorMarks} from './Primer';
import {OrbBody, dotsPath} from './Neon';

const useT = (at = 0) => {
  const {fps} = useVideoConfig();
  return useCurrentFrame() / fps - at;
};

/* ------------------------------------------------------------------ órbita */

/** Anomalía excéntrica: la Luna va más rápido cuando está cerca (segunda ley de Kepler). */
function kepler(M: number, e: number) {
  let E = M;
  for (let i = 0; i < 12; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  return E;
}

/** Órbita ovalada (exagerada) con la Tierra en un foco. x/y = centro del óvalo; `tilt` = hacia dónde queda el punto cercano. */
export const OrbitBody: React.FC<{l: OrbitLayer; seed: string}> = ({l, seed}) => {
  const t = useT(l.at);
  const a = l.w / 2;
  const e = l.e ?? 0.55;
  const b = a * Math.sqrt(1 - e * e);
  const c = a * e;
  const tilt = ((l.tilt ?? 155) * Math.PI) / 180;
  const p = interpolate(t, [0, l.dur ?? 3], [0, 1], {...clamp, easing: Easing.inOut(Easing.sin)});
  const M = ((l.from ?? -1) + ((l.to ?? 0) - (l.from ?? -1)) * p) * Math.PI * 2;
  const E = kepler(M, e);
  const turn = (x: number, y: number): [number, number] => [x * Math.cos(tilt) - y * Math.sin(tilt), x * Math.sin(tilt) + y * Math.cos(tilt)];
  const moon = turn(a * Math.cos(E), b * Math.sin(E));
  const earth = turn(c, 0);
  const ms = l.moon ?? 110;
  const es = l.earth ?? 160;
  const deg = l.tilt ?? 155;
  const draw = interpolate(t, [0, 0.7], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  const trail = new Array(16).fill(0).map((_, i) => {
    const q = kepler(M - (i + 1) * 0.055, e);
    return turn(a * Math.cos(q), b * Math.sin(q));
  });
  const at = ([x, y]: [number, number], size: number): React.CSSProperties => ({position: 'absolute', left: x - size / 2, top: y - size / 2});
  return (
    <div style={{position: 'absolute'}}>
      <svg width={2} height={2} style={{position: 'absolute', overflow: 'visible'}}>
        <g transform={`rotate(${deg})`}>
          <ellipse rx={a} ry={b} fill="#5b57ff" opacity={0.13 * draw} />
          <ellipse rx={a} ry={b} fill="none" stroke="#8f8aff" strokeWidth={7} strokeDasharray="4 22" strokeLinecap="round" opacity={draw} />
          <line x1={c} y1={0} x2={a} y2={0} stroke={neon.lime} strokeWidth={6} strokeLinecap="round" opacity={draw} />
          <line x1={-a} y1={0} x2={c} y2={0} stroke="#fff" strokeWidth={4} strokeDasharray="2 16" strokeLinecap="round" opacity={0.7 * draw} />
        </g>
        {p < 1 && trail.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={(ms / 2) * 0.62 * (1 - i / 16)} fill={neon.amber} opacity={0.32 * (1 - i / 16)} />)}
      </svg>
      <div style={at(earth, es)}>
        <OrbBody l={{type: 'orb', x: 0, y: 0, size: es, craters: 0, colors: ['#ffffff', '#5d74ff', '#1c25c4'], dot: 9, glow: neon.blue}} seed={`${seed}-t`} />
      </div>
      <div style={at(moon, ms)}>
        <OrbBody l={{type: 'orb', x: 0, y: 0, size: ms, seed: 'luna', craters: 22, spin: 0, colors: ['#fffdf2', '#ffd98a', '#f28a2e'], dotColor: '#a8431a', dot: 8, glow: neon.amber}} seed={`${seed}-l`} />
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ almanaque */

const Page: React.FC<{year: number; id: string; dots: string}> = ({year, id, dots}) => (
  <g>
    <rect width={600} height={500} rx={26} fill="#f3f0ff" />
    <path d={dots} fill="#8f88e6" opacity={0.5} clipPath={`url(#${id})`} />
    <text x={300} y={322} textAnchor="middle" fontFamily={fonts.wide} fontWeight={900} fontSize={205} style={{fontStretch: '100%'}} letterSpacing={-6} fill={neon.night}>
      {year}
    </text>
  </g>
);

/** Almanaque de pared: las hojas salen volando mientras el año va de `from` a `to`. */
export const CalendarBody: React.FC<{l: CalendarLayer; seed: string}> = ({l, seed}) => {
  const t = useT(l.at);
  const id = `cal-${seed}`;
  const dots = useMemo(() => dotsPath(600, 500, 14, (u, v) => (u * 0.7 + v * 0.8 - 1.02) * 1.6), []);
  const wait = l.wait ?? 0;
  const yearAt = (s: number) =>
    Math.round(interpolate(s, [wait, wait + l.dur], [l.from, l.to], {...clamp, easing: Easing.bezier(0.45, 0, 0.3, 1)}));
  // con pocos años cada hoja es un año; con muchos, 6 hojas por segundo (más tapan la cifra)
  const total = Math.min(Math.abs(l.to - l.from), Math.max(1, Math.round(l.dur * 6)));
  const flying: Array<{k: number; age: number; year: number}> = [];
  for (let k = 0; k < total; k++) {
    // instante en que se arranca la hoja k (inverso aproximado de la curva)
    let lo = wait;
    let hi = wait + l.dur;
    const target = l.from + ((l.to - l.from) * (k + 0.5)) / total;
    for (let i = 0; i < 16; i++) {
      const mid = (lo + hi) / 2;
      const v = interpolate(mid, [wait, wait + l.dur], [l.from, l.to], {...clamp, easing: Easing.bezier(0.45, 0, 0.3, 1)});
      if ((v - target) * Math.sign(l.to - l.from) < 0) lo = mid;
      else hi = mid;
    }
    const age = t - lo;
    if (age >= 0 && age < 0.42) flying.push({k, age, year: yearAt(lo - 0.02)});
  }
  const end = t - wait - l.dur;
  const bump = end > 0 && end < 0.4 ? 1 + 0.07 * Math.sin((end / 0.4) * Math.PI) : 1;
  return (
    <svg viewBox="0 0 600 640" width={l.w} height={(l.w * 640) / 600} style={{overflow: 'visible', filter: 'drop-shadow(0 26px 30px rgba(0,0,0,0.5))'}}>
      <defs>
        <clipPath id={id}>
          <rect width={600} height={500} rx={26} />
        </clipPath>
      </defs>
      <g transform={`translate(300,320) scale(${bump}) translate(-300,-320)`}>
        <rect x={10} y={160} width={580} height={494} rx={26} fill="#5b55b8" />
        <rect x={5} y={150} width={590} height={494} rx={26} fill="#a7a1ee" />
        <g transform="translate(0,140)">
          <Page year={yearAt(t)} id={id} dots={dots} />
        </g>
        {flying
          .slice()
          .reverse()
          .map(({k, age, year}) => {
            const q = age / 0.42;
            const s = random(`${seed}${k}`) - 0.5;
            return (
              <g key={k} opacity={1 - q ** 3} transform={`translate(${s * 900 * q},${140 - 1250 * q + 300 * q * q}) rotate(${s * 90 * q} 300 250) scale(1,${1 - 0.35 * q})`}>
                <Page year={year} id={id} dots={dots} />
              </g>
            );
          })}
        <path d="M0,166 L0,36 Q0,0 36,0 L564,0 Q600,0 600,36 L600,166 Z" fill={neon.orange} />
        <path d="M14,150 L14,40 Q14,14 40,14 L300,14" fill="none" stroke="#fff" strokeWidth={7} strokeLinecap="round" opacity={0.85} />
        <text x={300} y={118} textAnchor="middle" fontFamily={fonts.jet} fontWeight={800} fontSize={76} fill="#fff">
          {l.top}
        </text>
        {[130, 470].map((x) => (
          <g key={x}>
            <circle cx={x} cy={24} r={17} fill={neon.night} />
            <rect x={x - 10} y={-44} width={20} height={72} rx={10} fill="#fff" />
          </g>
        ))}
      </g>
    </svg>
  );
};

/* ------------------------------------------------------------------ barrio */

/** x, ancho, alto, color, ¿tinaco?, ventanas */
const HOUSES: Array<[number, number, number, string, boolean, number]> = [
  [-60, 230, 250, '#2a2670', false, 2],
  [150, 210, 350, '#3b2f8f', true, 2],
  [340, 250, 220, '#24336f', false, 2],
  [570, 190, 300, '#472a78', true, 1],
  [740, 260, 210, '#2b2a7a', false, 3],
  [980, 220, 330, '#38307f', true, 2],
  [1180, 230, 240, '#27356f', false, 2],
  [1390, 220, 300, '#3b2f8f', true, 2],
];
const BULBS = [neon.amber, neon.orange, neon.lime, '#7f8cff'];

/** Azoteas con tinacos, ventanas prendidas, serie de luces y, si se pide, pino. `y` = suelo. */
export const TownBody: React.FC<{l: TownLayer; seed: string}> = ({l, seed}) => {
  const t = useT(l.at);
  const k = l.w / 1500;
  const dots = useMemo(() => dotsPath(1700, 420, 15, (u, v) => (v * 0.9 - 0.2) * 0.8), []);
  const id = `tw-${seed}`;
  const roof = HOUSES.map(([x, w, h]) => [x + w / 2, -h - 14] as const);
  const on = (i: number) => 0.45 + 0.55 * Math.max(0, Math.sin(t * 4 + i * 2.1));
  return (
    <svg width={2} height={2} style={{position: 'absolute', overflow: 'visible'}}>
      <defs>
        <clipPath id={id}>
          {HOUSES.map(([x, w, h], i) => (
            <rect key={i} x={x} y={-h} width={w} height={h} />
          ))}
        </clipPath>
      </defs>
      <g transform={`scale(${k}) translate(-750,0)`}>
        {HOUSES.map(([x, w, h, color, tank, n], i) => (
          <g key={i}>
            {tank && (
              <g transform={`translate(${x + w * 0.68},${-h})`}>
                <path d="M-26,0 L-26,-14 M26,0 L26,-14" stroke="#8d87cf" strokeWidth={7} />
                <path d="M-36,-14 L-36,-62 Q-36,-74 -20,-78 L-12,-90 L12,-90 L20,-78 Q36,-74 36,-62 L36,-14 Z" fill="#17152f" stroke="#6f69c9" strokeWidth={4} />
              </g>
            )}
            <rect x={x} y={-h} width={w} height={h + 10} fill={color} />
            <rect x={x - 8} y={-h - 14} width={w + 16} height={20} rx={5} fill="#6f69c9" />
            {new Array(n).fill(0).map((_, j) => {
              const wx = x + (w * (j + 0.5)) / n - 27;
              const lit = random(`${seed}w${i}${j}`) > 0.22;
              return (
                <g key={j}>
                  <rect x={wx} y={-h + 52} width={54} height={66} rx={6} fill={lit ? neon.amber : '#17152f'} style={lit ? {filter: `drop-shadow(0 0 14px ${neon.amber}aa)`} : undefined} />
                  <path d={`M${wx + 27},${-h + 52} v66 M${wx},${-h + 85} h54`} stroke={color} strokeWidth={5} />
                </g>
              );
            })}
          </g>
        ))}
        <g clipPath={`url(#${id})`}>
          <path d={dots} transform="translate(-80,-400)" fill="#0b0a1c" opacity={0.6} />
        </g>
        {/* serie de luces de azotea en azotea */}
        {roof.slice(0, -1).map(([x0, y0], i) => {
          const [x1, y1] = roof[i + 1];
          const cy = Math.max(y0, y1) + 70;
          const pt = (q: number): [number, number] => [
            (1 - q) ** 2 * x0 + 2 * q * (1 - q) * ((x0 + x1) / 2) + q * q * x1,
            (1 - q) ** 2 * y0 + 2 * q * (1 - q) * cy + q * q * y1,
          ];
          return (
            <g key={i}>
              <path d={`M${x0},${y0} Q${(x0 + x1) / 2},${cy} ${x1},${y1}`} fill="none" stroke="#0b0a1c" strokeWidth={5} />
              {[0.1, 0.3, 0.5, 0.7, 0.9].map((q, j) => {
                const [bx, by] = pt(q);
                const c = BULBS[(i + j) % 4];
                return <circle key={j} cx={bx} cy={by + 9} r={10} fill={c} opacity={on(i * 5 + j)} style={{filter: `drop-shadow(0 0 10px ${c})`}} />;
              })}
            </g>
          );
        })}
        {l.tree !== undefined && (
          <g transform={`translate(${l.tree},0)`}>
            <rect x={-16} y={-40} width={32} height={44} fill="#7a3a22" />
            {[0, 1, 2].map((i) => (
              <path key={i} d={`M0,${-380 + i * 82} L${74 + i * 34},${-218 + i * 88} L${-74 - i * 34},${-218 + i * 88} Z`} fill={['#25b08f', '#1b957c', '#127a68'][i]} />
            ))}
            {new Array(11).fill(0).map((_, i) => {
              const y = -300 + i * 24;
              const x = Math.sin(i * 2.4) * (12 + i * 8.5);
              const c = BULBS[i % 4];
              return <circle key={i} cx={x} cy={y} r={10} fill={c} opacity={on(i + 3)} style={{filter: `drop-shadow(0 0 8px ${c})`}} />;
            })}
            <path d="M0,-428 L13,-394 L49,-392 L21,-370 L31,-335 L0,-355 L-31,-335 L-21,-370 L-49,-392 L-13,-394 Z" fill={neon.lime} style={{filter: `drop-shadow(0 0 18px ${neon.lime})`}} />
          </g>
        )}
        <rect x={-900} y={0} width={3300} height={2200} fill="#17152f" />
        <g transform="translate(750,0)">
          <FloorMarks half={1650} color="#6f69c9" />
        </g>
        <rect x={-900} y={-3} width={3300} height={9} fill="#6f69c9" />
      </g>
    </svg>
  );
};

/* ------------------------------------------------------------------ piñata */

/** Piñata de siete picos colgada de su cuerda (se mece con `sway`). x/y = centro de la estrella. */
export const PinataBody: React.FC<{l: PinataLayer; seed: string}> = ({l, seed}) => {
  const t = useT(l.at);
  const R = 100;
  const swing = 7 * Math.sin(t * 1.9);
  const dots = useMemo(() => dotsPath(140, 140, 9, (u, v) => (u * 0.75 + v * 0.7 - 0.66) * 1.4), []);
  const id = `pi-${seed}`;
  const cols = [neon.orange, neon.amber, '#7f8cff', neon.lime, neon.orange, '#ff7ab8', neon.amber];
  return (
    <svg width={2} height={2} style={{position: 'absolute', overflow: 'visible'}}>
      <defs>
        <clipPath id={id}>
          <circle r={62} />
        </clipPath>
      </defs>
      <g transform={`scale(${l.size / 340}) translate(0,-900) rotate(${swing}) translate(0,900)`}>
        <path d="M0,-900 L0,-60" stroke="#8d87cf" strokeWidth={6} />
        {cols.map((c, i) => (
          <g key={i} transform={`rotate(${(360 / 7) * i})`}>
            <path d={`M-30,-48 L0,${-R - 50} L30,-48 Z`} fill={c} />
            <path d={`M-23,-72 L23,-72 M-14,-100 L14,-100`} stroke="#fff" strokeWidth={7} opacity={0.75} />
            {[-14, 0, 14].map((d) => (
              <path key={d} d={`M0,${-R - 48} q${d},-22 ${d * 1.5 + 5 * Math.sin(t * 5 + i)},-44`} stroke={c} strokeWidth={5} fill="none" strokeLinecap="round" />
            ))}
          </g>
        ))}
        <circle r={62} fill="#2f48ff" />
        <circle r={62} fill="none" stroke="#fff" strokeWidth={6} strokeDasharray="10 9" />
        <path d={dots} transform="translate(-70,-70)" fill="#120f3d" opacity={0.6} clipPath={`url(#${id})`} />
      </g>
    </svg>
  );
};

/* ------------------------------------------------------------------ contorno */

/** Círculo punteado para comparar tamaños («así se ve normalmente»). */
export const OutlineBody: React.FC<{l: OutlineLayer}> = ({l}) => {
  const t = useT(l.at);
  const r = l.size / 2;
  const q = interpolate(t, [0, 0.45], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  const c = l.color ?? neon.lime;
  const n = 60;
  return (
    <svg width={2} height={2} style={{position: 'absolute', overflow: 'visible'}}>
      {new Array(n).fill(0).map((_, i) => {
        if (i / n > q) return null;
        const a0 = (i / n) * Math.PI * 2 - Math.PI / 2 + t * 0.12;
        const a1 = a0 + ((Math.PI * 2) / n) * 0.55;
        const d = `M${r * Math.cos(a0)},${r * Math.sin(a0)} A${r},${r} 0 0,1 ${r * Math.cos(a1)},${r * Math.sin(a1)}`;
        return (
          <g key={i}>
            <path d={d} stroke={neon.night} strokeWidth={15} fill="none" opacity={0.75} />
            <path d={d} stroke={c} strokeWidth={8} fill="none" />
          </g>
        );
      })}
    </svg>
  );
};
