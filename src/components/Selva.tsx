// Selva, calendario maya y «fin del mundo» para el estilo neon. Late con el `bpm` del video.
import React, {useMemo} from 'react';
import {Easing, interpolate, random, useCurrentFrame, useVideoConfig} from 'remotion';
import type {EyesLayer, FrondsLayer, JungleLayer, LongCountLayer, MeteorsLayer, SeaLayer, TvLayer, WheelLayer} from '../types';
import {clamp} from '../lib/anim';
import {useBeat} from '../lib/beat';
import {fonts, neon} from '../theme';
import {FadeX, Free, LAMPS, Solid, useT} from './Fiesta';
import {dotsPath} from './Neon';

const mix = (a: string, b: string, p: number) => {
  const h = (s: string) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
  const [x, y] = [h(a), h(b)];
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * p)).join(',')})`;
};

/* ------------------------------------------------------------------ selva */

/** x, ancho del tronco, altura de la copa, radio de la copa, fila (0 lejos, 1 cerca) */
const TREES: Array<[number, number, number, number, 0 | 1]> = [
  [-880, 60, 700, 230, 0], [-620, 44, 610, 190, 0], [-330, 56, 760, 240, 0], [-60, 40, 640, 200, 0], [230, 52, 740, 230, 0], [520, 46, 620, 200, 0], [820, 60, 720, 240, 0],
  [-760, 92, 880, 270, 1], [-430, 84, 960, 250, 1], [440, 88, 940, 260, 1], [780, 96, 870, 280, 1],
];
const blob = (r: number, seed: string) => {
  // copa de nube: círculos encimados
  const out: Array<[number, number, number]> = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    out.push([Math.cos(a) * r * 0.74, Math.sin(a) * r * 0.36, r * (0.36 + random(`${seed}${i}`) * 0.16)]);
  }
  out.push([0, 0, r * 0.62]);
  return out;
};
const Leaf: React.FC<{len: number; rot: number; fill: string; vein: string; x?: number; y?: number}> = ({len, rot, fill, vein, x = 0, y = 0}) => (
  <g transform={`translate(${x},${y}) rotate(${rot})`}>
    <path d={`M0,0 C${-len * 0.24},${-len * 0.3} ${-len * 0.2},${-len * 0.75} 0,${-len} C${len * 0.2},${-len * 0.75} ${len * 0.24},${-len * 0.3} 0,0 Z`} fill={fill} />
    <path d={`M0,0 V${-len * 0.93} ${[0.25, 0.42, 0.58, 0.73].map((q) => `M0,${-len * q} L${-len * 0.12},${-len * (q + 0.1)} M0,${-len * q} L${len * 0.12},${-len * (q + 0.1)}`).join(' ')}`} stroke={vein} strokeWidth={Math.max(2, len * 0.014)} fill="none" strokeLinecap="round" />
  </g>
);

/** Selva alta de noche o de día: árboles en dos filas, lianas y focos de colores colgados. `y` = suelo. */
export const JungleBody: React.FC<{l: JungleLayer; seed: string}> = ({l, seed}) => {
  const t = useT(l.at);
  const {n, hit} = useBeat();
  const id = seed.replace(/\W/g, '_');
  const day = l.dayAt === undefined ? l.day ?? 0 : interpolate(t, [l.dayAt, l.dayAt + 2], [l.day ?? 0, 1], clamp);
  const dots = useMemo(() => dotsPath(560, 420, 15, (u, v) => (u * 0.6 + v * 0.8 - 0.62) * 1.5), []);
  const back = mix('#143a5c', '#8a3f7a', day);
  const front = mix('#125a5a', '#2c8f63', day);
  const rim = mix('#2fc9a8', '#ffd27a', day);
  const trunk = mix('#2a2450', '#6b2f4a', day);
  const lights = l.lights !== false;
  const wire = (x: number) => -560 + 90 * Math.sin((x / 330) * Math.PI) ** 2;
  return (
    <Free>
      <FadeX id={id} half={1150} top={-1500}>
        {TREES.map(([x, w, h, r, row], i) => {
          const c = row ? front : back;
          const sw = Math.sin(t * 0.8 + i * 1.7) * (row ? 8 : 5);
          return (
            <g key={i}>
              <path d={`M${x - w / 2},0 Q${x - w * 0.36},${-h * 0.3} ${x - w * 0.3},${-h} H${x + w * 0.3} Q${x + w * 0.36},${-h * 0.3} ${x + w / 2},0 ${row ? `L${x + w * 1.25},10 Q${x + w * 0.5},-40 ${x + w * 0.36},-170 L${x - w * 0.36},-170 Q${x - w * 0.5},-40 ${x - w * 1.25},10` : ''} Z`} fill={trunk} />
              {row === 1 && <path d={`M${x - w * 0.2},-20 Q${x - w * 0.16},${-h * 0.4} ${x - w * 0.14},${-h * 0.8}`} stroke={rim} strokeWidth={5} opacity={0.45} fill="none" />}
              <g transform={`translate(${x + sw},${-h})`}>
                <clipPath id={`${id}t${i}`}>
                  {blob(r, `${i}`).map(([a, b, q], j) => (
                    <circle key={j} cx={a} cy={b} r={q} />
                  ))}
                </clipPath>
                {row === 1 && blob(r, `${i}`).map(([a, b, q], j) => <circle key={j} cx={a - 4} cy={b - 6} r={q + 4} fill={rim} opacity={0.8} />)}
                {blob(r, `${i}`).map(([a, b, q], j) => (
                  <circle key={j} cx={a} cy={b} r={q} fill={c} />
                ))}
                <path d={dots} transform="translate(-280,-190)" fill="#0b0a1c" opacity={0.42} clipPath={`url(#${id}t${i})`} />
              </g>
              {row === 1 &&
                [-0.55, 0.1, 0.62].map((q, j) => {
                  const len = 190 + random(`v${i}${j}`) * 220;
                  const a = Math.sin(t * 1.1 + i + j * 2) * 20;
                  return <path key={j} d={`M${x + r * q},${-h + 60} q${a * 0.3},${len * 0.6} ${a},${len}`} stroke={front} strokeWidth={9} fill="none" strokeLinecap="round" />;
                })}
            </g>
          );
        })}
        {/* matorral en el horizonte */}
        {new Array(30).fill(0).map((_, i) => {
          const x = -1080 + i * 74;
          return <Leaf key={i} x={x} y={14} len={130 + random(`m${i}`) * 110} rot={(random(`r${i}`) - 0.5) * 70 + Math.sin(t * 1.3 + i) * 3} fill={i % 2 ? front : back} vein={rim} />;
        })}
        {lights && (
          <g>
            <path d={`M-1000,${wire(-1000)} ${new Array(81).fill(0).map((_, i) => `L${-1000 + i * 25},${wire(-1000 + i * 25)}`).join(' ')}`} stroke="#0b0a1c" strokeWidth={6} fill="none" />
            {new Array(27).fill(0).map((_, i) => {
              const x = -960 + i * 74;
              const c = LAMPS[(i + n) % 5];
              return <circle key={i} cx={x} cy={wire(x) + 20} r={13 + 7 * hit} fill={c} opacity={0.65 + 0.35 * hit} style={{filter: `drop-shadow(0 0 ${10 + 22 * hit}px ${c})`}} />;
            })}
          </g>
        )}
      </FadeX>
    </Free>
  );
};

/** Hojas grandes en primer plano, desde las esquinas de abajo (o arriba con `flip`). `y` = donde nacen. */
export const FrondsBody: React.FC<{l: FrondsLayer}> = ({l}) => {
  const t = useT(l.at);
  const {hit} = useBeat();
  const c = l.colors ?? ['#0d3b45', '#125a5a', '#1b7f6d'];
  return (
    <Free>
      {[-1, 1].map((s) =>
        [8, 34, 58, 82].map((a, i) => (
          <Leaf key={`${s}${i}`} x={s * 640} y={(l.flip ? -1 : 1) * i * 14} len={(l.size ?? 520) * (1 - i * 0.07)} rot={(l.flip ? 180 : 0) + (l.flip ? 1 : -1) * s * (a - 8) + Math.sin(t * 1.5 + i + s) * 4 + hit * 2 * s} fill={c[i % 3]} vein="#2fc9a8" />
        )),
      )}
    </Free>
  );
};

/** Mar de noche con el reflejo de la luna. `y` = horizonte. */
export const SeaBody: React.FC<{l: SeaLayer; seed: string}> = ({l, seed}) => {
  const t = useT(l.at);
  const rows = new Array(11).fill(0);
  return (
    <Free>
      <FadeX id={seed.replace(/\W/g, '_')} half={1100}>
        <rect x={-1100} width={2200} height={1200} fill="#1c3f9a" />
        {rows.map((_, i) => {
          const y = 22 + i * i * 3.4 + i * 18;
          const k = 0.5 + i * 0.12;
          return (
            <path key={i} d={`M-1100,${y} ${new Array(24).fill(0).map(() => `q${23 * 2},${-14 * k} ${46 * 2},0`).join(' ')}`} transform={`translate(${Math.sin(t * 0.9 + i) * 34},${Math.sin(t * 1.6 + i) * 4})`} stroke={i % 3 ? '#4f8cff' : '#8ff0ff'} strokeWidth={4 + i * 0.7} fill="none" opacity={0.75} />
          );
        })}
        {rows.map((_, i) => (
          <rect key={i} x={(l.shineX ?? 0) - 90 + Math.sin(t * 2.4 + i * 2) * 26 - i * 5} y={14 + i * 26} width={180 + i * 10} height={9} rx={4} fill="#fff1d6" opacity={0.85 - i * 0.06} />
        ))}
        <path d="M-1100,0 H1100" stroke="#8ff0ff" strokeWidth={6} />
      </FadeX>
    </Free>
  );
};

/* ------------------------------------------------------------------ calendario maya */

/** Número maya: puntos (1) y barras (5); el cero es una concha. */
const Num: React.FC<{v: number; s: number; c: string}> = ({v, s, c}) => {
  if (v === 0)
    return (
      <g>
        <ellipse rx={s * 0.5} ry={s * 0.28} fill={c} />
        <path d={`M${-s * 0.28},${-s * 0.16} Q${-s * 0.1},0 ${-s * 0.28},${s * 0.16} M0,${-s * 0.26} Q${s * 0.16},0 0,${s * 0.26} M${s * 0.26},${-s * 0.18} Q${s * 0.38},0 ${s * 0.26},${s * 0.18}`} stroke={neon.night} strokeWidth={s * 0.06} fill="none" />
      </g>
    );
  const bars = Math.floor(v / 5);
  const dots = v % 5;
  const rows = bars + (dots ? 1 : 0);
  const y0 = ((rows - 1) * s * 0.27) / 2;
  return (
    <g fill={c}>
      {new Array(bars).fill(0).map((_, i) => (
        <rect key={i} x={-s * 0.5} y={y0 - i * s * 0.27 - s * 0.09} width={s} height={s * 0.18} rx={s * 0.07} />
      ))}
      {new Array(dots).fill(0).map((_, i) => (
        <circle key={i} cx={(i - (dots - 1) / 2) * s * 0.27} cy={y0 - bars * s * 0.27} r={s * 0.105} />
      ))}
    </g>
  );
};
const TAU = Math.PI * 2;
const ring = (r0: number, r1: number, a0: number, a1: number) => {
  const p = (r: number, a: number) => `${(r * Math.sin(a)).toFixed(1)},${(-r * Math.cos(a)).toFixed(1)}`;
  return `M${p(r0, a0)} L${p(r1, a0)} A${r1},${r1} 0 0,1 ${p(r1, a1)} L${p(r0, a1)} A${r0},${r0} 0 0,0 ${p(r0, a0)} Z`;
};

/** Rueda de calendario: 20 casillas afuera y 13 adentro, giran al revés una de otra. En `turnAt` completa la vuelta. Es un esquema, no una pieza real. */
export const WheelBody: React.FC<{l: WheelLayer; seed: string}> = ({l, seed}) => {
  const t = useT(l.at);
  const {hit} = useBeat();
  const R = 500;
  const at = l.turnAt ?? 1e9;
  const turn = interpolate(t, [at, at + (l.dur ?? 1.2)], [0, 1], {...clamp, easing: Easing.bezier(0.5, 0, 0.15, 1)});
  const flash = interpolate(t, [at + (l.dur ?? 1.2) * 0.8, at + (l.dur ?? 1.2), at + (l.dur ?? 1.2) + 0.6], [0, 1, 0], clamp);
  const a = t * 7 + turn * 360;
  const id = seed.replace(/\W/g, '_');
  const dots = useMemo(() => dotsPath(1000, 1000, 17, (u, v) => (u * 0.7 + v * 0.7 - 0.72) * 1.3), []);
  const col = ['#ff4a1f', '#2b3dff', '#ffa51f', '#19a08c'];
  return (
    <Free>
      <g transform={`scale(${(l.size / 1000) * (1 + 0.015 * hit + 0.05 * flash)})`} style={{filter: `drop-shadow(0 0 ${36 + 60 * flash}px ${neon.amber}aa)`}}>
        <circle r={R} fill="#fff1d6" />
        <g transform={`rotate(${a})`}>
          {new Array(20).fill(0).map((_, i) => {
            const m = ((i + 0.5) / 20) * TAU;
            return (
              <g key={i}>
                <path d={ring(350, 484, (i / 20) * TAU, ((i + 1) / 20) * TAU)} fill={col[i % 4]} stroke="#fff1d6" strokeWidth={8} />
                <g transform={`translate(${417 * Math.sin(m)},${-417 * Math.cos(m)}) rotate(${(m * 180) / Math.PI})`}>
                  <Num v={i} s={76} c="#fff" />
                </g>
              </g>
            );
          })}
        </g>
        <circle r={344} fill="none" stroke="#fff1d6" strokeWidth={16} />
        <g transform={`rotate(${-a * 1.54})`}>
          {new Array(13).fill(0).map((_, i) => {
            const m = ((i + 0.5) / 13) * TAU;
            return (
              <g key={i}>
                <path d={ring(206, 334, (i / 13) * TAU, ((i + 1) / 13) * TAU)} fill={i % 2 ? '#3a2a8f' : '#5b49d6'} stroke="#fff1d6" strokeWidth={8} />
                <g transform={`translate(${270 * Math.sin(m)},${-270 * Math.cos(m)}) rotate(${(m * 180) / Math.PI})`}>
                  <Num v={i + 1} s={78} c={neon.lime} />
                </g>
              </g>
            );
          })}
        </g>
        <clipPath id={id}>
          <circle r={R} />
        </clipPath>
        <path d={dots} transform="translate(-500,-500)" fill="#0b0a1c" opacity={0.32} clipPath={`url(#${id})`} />
        {/* sol al centro */}
        <circle r={200} fill={neon.night} />
        <g transform={`rotate(${t * 20})`}>
          {new Array(12).fill(0).map((_, i) => (
            <path key={i} d="M-24,-112 L0,-180 L24,-112 Z" fill={i % 2 ? neon.orange : neon.amber} transform={`rotate(${i * 30})`} />
          ))}
        </g>
        <circle r={108} fill={neon.amber} />
        <circle r={74} fill={neon.orange} />
        <circle r={34} fill="#fff1d6" />
        <circle r={R} fill="none" stroke="#fff" strokeWidth={14} />
      </g>
    </Free>
  );
};

/** Cuenta larga maya que rueda de `from` a `to`, de derecha a izquierda, desde `rollAt`. */
export const LongCountBody: React.FC<{l: LongCountLayer}> = ({l}) => {
  const t = useT(l.at);
  const s = l.size;
  const w = s * 1.45;
  const n = l.from.length;
  return (
    <Free>
      {l.from.map((a, i) => {
        const p = interpolate(t, [l.rollAt + (n - 1 - i) * 0.13, l.rollAt + (n - 1 - i) * 0.13 + 0.3], [0, 1], {...clamp, easing: Easing.out(Easing.back(1.4))});
        const x = (i - (n - 1) / 2) * (w + s * 0.16);
        const id = `lc${l.x}_${i}`.replace(/\W/g, '_');
        const digit = (v: number, y: number, c: string) => (
          <text y={y + s * 0.36} textAnchor="middle" fontFamily={fonts.wide} fontWeight={800} fontSize={s} fill={c}>
            {v}
          </text>
        );
        return (
          <g key={i} transform={`translate(${x},0)`}>
            <clipPath id={id}>
              <rect x={-w / 2} y={-s * 0.8} width={w} height={s * 1.6} rx={s * 0.2} />
            </clipPath>
            <rect x={-w / 2} y={-s * 0.8} width={w} height={s * 1.6} rx={s * 0.2} fill={p > 0.5 ? '#2b3dff' : neon.night} stroke="#fff" strokeWidth={7} />
            <g clipPath={`url(#${id})`}>
              {digit(a, -p * s * 1.7, '#fff')}
              {digit(l.to[i], (1 - p) * s * 1.7, neon.lime)}
            </g>
          </g>
        );
      })}
    </Free>
  );
};

/* ------------------------------------------------------------------ fin del mundo */

/** Bolas de fuego que cruzan el cielo en diagonal, sin parar. */
export const MeteorsBody: React.FC<{l: MeteorsLayer; seed: string}> = ({l, seed}) => {
  const t = useT(l.at);
  return (
    <Free>
      {new Array(l.count ?? 7).fill(0).map((_, i) => {
        const T = 1.5 + random(`${seed}T${i}`) * 1.1;
        const q = (((t / T + (l.count === 1 ? 0.35 : random(`${seed}o${i}`))) % 1) + 1) % 1;
        const r = 16 + random(`${seed}r${i}`) * 26;
        const x = 700 - random(`${seed}x${i}`) * 900 - q * 520;
        const y = -900 + q * 1250 + random(`${seed}y${i}`) * 160;
        const L = r * 11;
        return (
          <g key={i} transform={`translate(${x},${y}) rotate(22.6)`} opacity={Math.min(1, q * 8, (1 - q) * 5)}>
            <path d={`M${-r},0 Q${-r * 0.5},${-L * 0.5} 0,${-L} Q${r * 0.5},${-L * 0.5} ${r},0 Z`} fill="#ff7a2a" opacity={0.65} />
            <path d={`M${-r * 0.6},0 Q${-r * 0.3},${-L * 0.35} 0,${-L * 0.62} Q${r * 0.3},${-L * 0.35} ${r * 0.6},0 Z`} fill="#ffd04a" />
            <circle r={r} fill="#fff1d6" style={{filter: 'drop-shadow(0 0 22px #ff7a2a)'}} />
            <circle r={r * 0.62} cx={r * 0.18} cy={r * 0.18} fill="#c23a2a" />
          </g>
        );
      })}
    </Free>
  );
};

/** Televisión con noticiero inventado: planeta, bola de fuego y cintillo. `y` = centro. */
export const TvBody: React.FC<{l: TvLayer; seed: string}> = ({l, seed}) => {
  const t = useT(l.at);
  const {n, hit} = useBeat();
  const id = seed.replace(/\W/g, '_');
  const k = l.w / 900;
  const q = (t / 1.4) % 1;
  return (
    <Free>
      <g transform={`scale(${k})`} style={{filter: 'drop-shadow(0 0 60px #ff3a2aaa)'}}>
        <path d="M-120,290 L-160,360 H160 L120,290 Z" fill="#3a3472" stroke="#a7a1ee" strokeWidth={6} />
        <rect x={-450} y={-300} width={900} height={600} rx={34} fill="#0d0c1c" stroke="#a7a1ee" strokeWidth={9} />
        <clipPath id={id}>
          <rect x={-420} y={-270} width={840} height={540} rx={14} />
        </clipPath>
        <g clipPath={`url(#${id})`}>
          <rect x={-420} y={-270} width={840} height={540} fill="#7a0f2e" />
          <circle cx={0} cy={-60} r={330 + 14 * hit} fill="#c22a24" opacity={0.6} />
          <circle cx={-60} cy={10} r={165} fill="#3f7bff" />
          <path d="M-190,-30 q60,-70 120,-30 q10,50 -40,60 q-60,20 -80,-30 Z M-60,60 q60,-30 110,10 q-10,60 -70,60 q-50,-20 -40,-70 Z" fill="#25b08f" />
          <circle cx={-60} cy={10} r={165} fill="none" stroke="#fff" strokeWidth={7} />
          <g transform={`translate(${390 - q * 330},${-300 + q * 230}) rotate(55)`}>
            <path d="M-34,0 Q-18,-150 0,-290 Q18,-150 34,0 Z" fill="#ffa51f" />
            <circle r={40} fill="#fff1d6" />
            <circle r={24} cx={6} cy={6} fill="#c23a2a" />
          </g>
          <rect x={-420} y={120} width={840} height={104} fill={neon.orange} />
          <text y={194} textAnchor="middle" fontFamily={fonts.wide} fontWeight={800} fontSize={l.text.length > 15 ? 58 : 68} fill="#fff">
            {l.text}
          </text>
          <rect x={-420} y={224} width={840} height={50} fill="#fff" />
          <text x={-420 - ((t * 150) % 620)} y={260} fontFamily={fonts.jet} fontWeight={800} fontSize={34} fill="#14131f">
            {new Array(5).fill(l.ticker ?? 'última hora').join('  ·  ')}
          </text>
          <g opacity={n % 2 ? 1 : 0.35}>
            <circle cx={-370} cy={-220} r={14} fill="#ff3a2a" />
          </g>
          <path d="M-420,-270 H60 L-240,270 H-420 Z" fill="#fff" opacity={0.07} />
        </g>
      </g>
    </Free>
  );
};

/** Todo negro (tapa el cielo) y pares de ojos que se abren en la oscuridad y voltean. */
export const EyesBody: React.FC<{l: EyesLayer}> = ({l}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps - (l.at ?? 0);
  return (
    <Free>
      <rect x={-3000} y={-3000} width={6000} height={6000} fill="#000" />
      {l.pairs.map(([x, y, s, d], i) => {
        const o = interpolate(t, [d, d + 0.09, d + 0.3, d + 0.35, d + 0.42], [0, 1, 1, 0.08, 1], clamp);
        const look = interpolate(t, [d + 0.42, d + 0.52, d + 0.78, d + 0.86], [0, -1, -1, 1], clamp) * (i % 2 ? -1 : 1);
        return (
          <g key={i} transform={`translate(${x},${y})`}>
            {[-0.62, 0.62].map((k) => (
              <g key={k} transform={`translate(${k * s},0) scale(1,${o})`}>
                <ellipse rx={s * 0.46} ry={s * 0.56} fill="#fff" />
                <circle cx={look * s * 0.17} r={s * 0.24} fill="#0b0a1c" />
              </g>
            ))}
          </g>
        );
      })}
    </Free>
  );
};
