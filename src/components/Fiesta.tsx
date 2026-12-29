// Piezas del estilo neon para videos de fiesta y música electrónica. Todo late con el `bpm` del video (src/lib/beat.ts).
import React, {useMemo} from 'react';
import {Easing, interpolate, random, useCurrentFrame, useVideoConfig} from 'remotion';
import type {BalloonLayer, BoothLayer, ClockLayer, ConfettiLayer, CrossLayer, DawnLayer, GroundLayer, HaciendaLayer, PyramidLayer, SkylineLayer, StageLayer, WavesLayer} from '../types';
import {clamp} from '../lib/anim';
import {useBeat} from '../lib/beat';
import {fonts, neon} from '../theme';
import {dotsPath} from './Neon';
import {FloorMarks} from './Primer';

export const useT = (at = 0) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return frame / fps - at;
};
export const Free: React.FC<{children: React.ReactNode}> = ({children}) => (
  <svg width={2} height={2} style={{position: 'absolute', overflow: 'visible'}}>
    {children}
  </svg>
);
const EDGE = '#6f69c9';
const DARK = '#17152f';
export const LAMPS = [neon.orange, neon.amber, '#ff4fa3', '#7f8cff', neon.lime];

/** Polígono plano con trama abajo a la derecha y filo claro. */
export const Solid: React.FC<{id: string; d: string; fill: string; box: [number, number, number, number]; step?: number; k?: number; stroke?: string; sw?: number; dot?: string}> = ({id, d, fill, box, step = 13, k = 0, stroke, sw = 6, dot = '#0b0a1c'}) => {
  const [x, y, w, h] = box;
  const dots = useMemo(() => dotsPath(w, h, step, (u, v) => (u * 0.8 + v * 0.65 - 0.72 + k) * 1.4), [w, h, step, k]);
  return (
    <g>
      <clipPath id={id}>
        <path d={d} />
      </clipPath>
      <path d={d} fill={fill} />
      <path d={dots} transform={`translate(${x},${y})`} fill={dot} opacity={0.5} clipPath={`url(#${id})`} />
      {stroke && <path d={d} fill="none" stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />}
    </g>
  );
};

/** Desvanece las orillas (x = ±half): en los barridos de cámara el piso no termina en un corte recto. */
export const FadeX: React.FC<{id: string; half: number; top?: number; children: React.ReactNode}> = ({id, half, top = -20, children}) => (
  <g>
    <linearGradient id={`${id}fg`}>
      <stop offset="0" stopColor="#fff" stopOpacity={0} />
      <stop offset="0.16" stopColor="#fff" />
      <stop offset="0.84" stopColor="#fff" />
      <stop offset="1" stopColor="#fff" stopOpacity={0} />
    </linearGradient>
    <mask id={`${id}fm`} maskUnits="userSpaceOnUse" x={-half} y={top} width={half * 2} height={2000}>
      <rect x={-half} y={top} width={half * 2} height={2000} fill={`url(#${id}fg)`} />
    </mask>
    <g mask={`url(#${id}fm)`}>{children}</g>
  </g>
);

/* ------------------------------------------------------------------ amanecer */

/** Cielo que amanece: el degradado sube desde el horizonte. Tapa el fondo, así que va hasta atrás. */
export const DawnBody: React.FC<{l: DawnLayer}> = ({l}) => {
  const t = useT(l.at);
  const p = interpolate(t, [0, Math.max(0.01, l.dur ?? 3)], [l.from ?? 0, 1], {...clamp, easing: Easing.out(Easing.quad)});
  const sky = l.tone === 'doom' ? '#1d0618 16%, #5c0d33 34%, #b81f2a 52%, #ff5a24 66%, #ffb13a 82%' : l.tone === 'jungle' ? '#1b2f86 16%, #5a3aa8 36%, #e04a86 54%, #ff9a4a 67%, #ffe08a 82%' : '#1a1a63 18%, #4a2f9e 38%, #c23a86 55%, #ff7a3d 68%, #ffc24a 82%';
  return (
    <div style={{position: 'absolute', left: -1000, top: -1500, width: 2000, height: 3000, overflow: 'hidden', maskImage: 'linear-gradient(90deg, transparent, #000 15%, #000 85%, transparent)'}}>
      <div style={{position: 'absolute', inset: 0, opacity: Math.min(1, p * 1.5), background: `linear-gradient(${sky})`, transform: `translateY(${(1 - p) * 900}px)`}} />
      <div style={{position: 'absolute', inset: 0, opacity: p, background: `linear-gradient(${l.tone ? sky : '#1a1a63 14%, #4a2f9e 38%, #c23a86 55%, #ff7a3d 68%, #ffc24a 82%'})`}} />
    </div>
  );
};

/** Piso con trama que se aclara hacia abajo. */
export const GroundBody: React.FC<{l: GroundLayer; seed: string}> = ({l, seed}) => {
  const dots = useMemo(() => dotsPath(2000, 420, 18, (_, v) => 0.62 - v * 0.75), []);
  return (
    <Free>
      <FadeX id={seed.replace(/\W/g, '_')} half={1000}>
      <rect x={-1000} y={0} width={2000} height={1800} fill={l.color ?? DARK} />
      <path d={dots} transform="translate(-1000,6)" fill="#0b0a1c" opacity={0.35} />
      <FloorMarks half={1000} color={l.edge ?? EDGE} />
      <path d="M-1000,0 H1000" stroke={l.edge ?? EDGE} strokeWidth={8} />
      </FadeX>
    </Free>
  );
};

/* ------------------------------------------------------------------ escenario */

const CUBE = 150;
/** Cubo de madera tipo juguete: cara, canto de abajo y letra. */
const Cube: React.FC<{ch: string; color: string; id: string; lit: number}> = ({ch, color, id, lit}) => (
  <g>
    <path d={`M-75,75 L75,75 L58,104 L-58,104 Z`} fill="#8a5427" stroke={color} strokeWidth={9} strokeLinejoin="round" />
    <Solid id={id} d="M-75,-75 H75 V75 H-75 Z" fill="#dda35c" box={[-75, -75, CUBE, CUBE]} step={11} dot="#7a431b" />
    <path d="M-60,-40 q40,-12 80,0 t44,4 M-62,2 q50,12 90,-2 t36,2 M-60,42 q36,-10 76,0 t48,-2" stroke="#b97a38" strokeWidth={4} fill="none" opacity={0.7} />
    <rect x={-70} y={-70} width={140} height={140} rx={6} fill="none" stroke={color} strokeWidth={14} />
    <text y={36} textAnchor="middle" fontFamily={fonts.wide} fontWeight={900} fontSize={100} fill="#fff" style={{filter: `drop-shadow(0 0 ${6 + 22 * lit}px ${color})`}}>
      {ch}
    </text>
  </g>
);

const wall = () => {
  // muro de piedra con almenas y torre
  let d = 'M-900,20 L-900,-430';
  for (let x = -900; x < 900; x += 120) d += ` L${x},-470 L${x + 64},-470 L${x + 64},-430 L${x + 120},-430`;
  return `${d} L900,20 Z`;
};

/** Estructura con luces, cubos colgando y muro de piedra. `y` = piso del escenario. Las luces cambian con cada golpe. */
export const StageBody: React.FC<{l: StageLayer; seed: string}> = ({l, seed}) => {
  const {b, n, hit, rest} = useBeat();
  const t = useT(l.at);
  const k = l.w / 1080;
  const stones = useMemo(
    () =>
      new Array(86).fill(0).map((_, i) => {
        const row = Math.floor(i / 15);
        return {x: -880 + (i % 15) * 122 + (row % 2) * 60 + random(`st${i}`) * 26, y: -400 + row * 68, w: 78 + random(`sw${i}`) * 34, h: 44 + random(`sh${i}`) * 10, c: random(`sc${i}`)};
      }),
    [],
  );
  const word = [...(l.blocks ?? '')];
  const id = seed.replace(/\W/g, '_');
  const up = l.liftAt === undefined ? 0 : interpolate(t, [l.liftAt, l.liftAt + 0.55], [0, 1500], {...clamp, easing: Easing.in(Easing.quad)});
  const day = l.day ?? 0;
  const beam = rest ? 0.16 : 0.24 + 0.5 * hit;
  return (
    <Free>
      <g transform={`scale(${k})`}>
        {l.wall !== false && (
          <g>
            <Solid id={`${seed}w`.replace(/\W/g, '_')} d={wall()} fill={day > 0.5 ? '#8a4a6a' : '#3a2c66'} box={[-900, -480, 1800, 500]} step={17} k={-0.1} />
            {stones.map((s, i) => (
              <rect key={i} x={s.x} y={s.y} width={s.w} height={s.h} rx={14} fill={s.c > 0.5 ? '#fff' : '#0b0a1c'} opacity={0.09} />
            ))}
            <path d="M-900,20 L900,20" stroke={EDGE} strokeWidth={8} />
          </g>
        )}
        <linearGradient id={`${id}h`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" />
          <stop offset="1" stopColor="#fff" stopOpacity={0} />
        </linearGradient>
        <mask id={`${id}m`} maskUnits="userSpaceOnUse" x={-1000} y={-900} width={2000} height={1100}>
          <rect x={-1000} y={-900} width={2000} height={1050} fill={`url(#${id}h)`} />
        </mask>
        {/* haces */}
        <g mask={`url(#${id}m)`}>
        {new Array(6).fill(0).map((_, i) => {
          const c = LAMPS[(i + (rest ? 0 : n)) % LAMPS.length];
          const a = Math.sin(b * Math.PI * 0.25 + i * 1.3) * 24 + (i - 2.5) * 7;
          return <path key={i} d="M-10,0 L10,0 L120,1150 L-120,1150 Z" transform={`translate(${-425 + i * 170},-838) rotate(${-a})`} fill={c} opacity={beam * 0.42 * (1 - day * 0.7)} style={{mixBlendMode: 'screen'}} />;
        })}
        </g>
        {/* torres y viga */}
        {[-505, 505].map((x) => (
          <g key={x} stroke="#a9a3ec" strokeWidth={8} fill="none">
            <path d={`M${x - 30},10 V-900 M${x + 30},10 V-900`} />
            <path d={new Array(15).fill(0).map((_, i) => `M${x - 30},${-i * 60} L${x + 30},${-i * 60 - 60} M${x + 30},${-i * 60} H${x - 30}`).join(' ')} strokeWidth={4} />
          </g>
        ))}
        <g stroke="#a9a3ec" strokeWidth={8} fill="none">
          <path d="M-560,-920 H560 M-560,-860 H560" />
          <path d={new Array(18).fill(0).map((_, i) => `M${-560 + i * 62},-860 L${-529 + i * 62},-920 L${-498 + i * 62},-860`).join(' ')} strokeWidth={4} />
        </g>
        {new Array(13).fill(0).map((_, i) => {
          const c = LAMPS[(i + (rest ? 0 : n)) % LAMPS.length];
          const on = rest ? 0.3 + 0.2 * Math.sin(t * 2 + i) : (i + n) % 2 ? 0.55 + 0.45 * hit : 0.4;
          return (
            <g key={i} transform={`translate(${-456 + i * 76},-838)`}>
              <rect x={-24} y={-20} width={48} height={34} rx={8} fill={DARK} stroke="#a9a3ec" strokeWidth={4} />
              <circle cy={8} r={16} fill={c} opacity={on} style={{filter: `drop-shadow(0 0 ${8 + 18 * on}px ${c})`}} />
            </g>
          );
        })}
        {/* cubos colgantes */}
        {word.map((ch, i) => {
          const gap = Math.min(182, 930 / word.length);
          const x = (i - (word.length - 1) / 2) * gap;
          const s = Math.min(1, gap / 172);
          const c = [neon.orange, '#1fb08c', '#fff1d6', neon.orange, '#1fb08c', '#fff1d6'][i % 6];
          const swing = 3.2 * Math.sin(t * 1.5 + i * 0.9) + (rest ? 0 : 2.6 * hit * (i % 2 ? 1 : -1));
          return (
            <g key={i} transform={`translate(${x},${-840 - up * (1 + 0.12 * i)}) rotate(${swing})`}>
              <path d="M-48,0 V210 M48,0 V210" stroke="#cfcaff" strokeWidth={4} />
              <g transform={`translate(0,${262 + (i % 2) * 26}) rotate(${(random(`cu${i}`) - 0.5) * 12}) scale(${s * (1 + 0.05 * hit)})`}>
                <Cube ch={ch} color={c} id={`${seed}c${i}`.replace(/\W/g, '_')} lit={rest ? 0.2 : hit} />
              </g>
            </g>
          );
        })}
      </g>
    </Free>
  );
};

/* ------------------------------------------------------------------ cabina */

/** Mesa de DJ: dos platos que giran, mezcladora con niveles que suben con el golpe. `y` = borde de arriba de la mesa. */
export const BoothBody: React.FC<{l: BoothLayer; seed: string}> = ({l, seed}) => {
  const {b, n, hit} = useBeat();
  const id = seed.replace(/\W/g, '_');
  const k = l.w / 900;
  return (
    <Free>
      <g transform={`scale(${k})`}>
        <Solid id={`${id}t`} d="M-450,70 L450,70 L420,470 L-420,470 Z" fill="#2c2a78" box={[-450, 70, 900, 400]} step={16} stroke={EDGE} />
        {/* onda en el frente */}
        {new Array(19).fill(0).map((_, i) => {
          const h = 30 + 170 * Math.abs(Math.sin(i * 1.7 + n * 1.9)) * (0.35 + 0.65 * hit);
          return <rect key={i} x={-352 + i * 38} y={262 - h / 2} width={20} height={h} rx={10} fill={LAMPS[(i + n) % 5]} style={{filter: `drop-shadow(0 0 12px ${LAMPS[(i + n) % 5]}aa)`}} />;
        })}
        <path d="M-486,0 L486,0 L462,76 L-462,76 Z" fill="#17152f" stroke="#fff" strokeWidth={7} strokeLinejoin="round" />
        {[-290, 290].map((x) => (
          <g key={x} transform={`translate(${x},30) scale(1,0.3)`}>
            <circle r={128} fill="#0b0a1c" stroke="#8d87cf" strokeWidth={8} />
            <circle r={96} fill="none" stroke="#3a3780" strokeWidth={5} />
            <g transform={`rotate(${b * 97})`}>
              <circle r={48} fill={x < 0 ? neon.orange : neon.lime} />
              <path d="M0,0 L0,-120" stroke="#fff" strokeWidth={12} />
            </g>
          </g>
        ))}
        {[-90, -30, 30, 90].map((x, i) => (
          <g key={x}>
            <path d={`M${x},14 V62`} stroke="#4a4680" strokeWidth={7} />
            <rect x={x - 17} y={20 + 26 * (0.5 + 0.5 * Math.sin(b * 0.8 + i * 1.9))} width={34} height={14} rx={5} fill={i % 2 ? neon.lime : neon.orange} />
          </g>
        ))}
      </g>
    </Free>
  );
};

/* ------------------------------------------------------------------ globo */

/** Globo aerostático a rayas, con llama. Flota solo. */
export const BalloonBody: React.FC<{l: BalloonLayer; seed: string}> = ({l, seed}) => {
  const t = useT(l.at);
  const id = seed.replace(/\W/g, '_');
  const k = l.size / 300;
  const off = random(seed) * 9;
  const cs = l.colors ?? [neon.orange, neon.amber, '#ff4fa3'];
  const skin = 'M0,-190 C96,-190 150,-120 150,-44 C150,40 72,96 40,150 L-40,150 C-72,96 -150,40 -150,-44 C-150,-120 -96,-190 0,-190 Z';
  const dots = useMemo(() => dotsPath(300, 340, 12, (u, v) => (u * 0.85 + v * 0.5 - 0.68) * 1.5), []);
  const fire = Math.sin(t * 1.7 + off) > 0.1 ? 0.75 + 0.25 * Math.sin(t * 31) : 0.12;
  return (
    <Free>
      <g transform={`translate(${Math.sin(t * 0.7 + off) * 12},${Math.sin(t * 1.1 + off) * 10}) scale(${k}) rotate(${Math.sin(t * 0.9 + off) * 2.5})`}>
        <path d="M-36,150 L-24,206 M36,150 L24,206 M-12,150 L-9,206 M12,150 L9,206" stroke="#fff1d6" strokeWidth={4} />
        <path d="M-32,204 H32 L25,250 H-25 Z" fill="#8a5427" stroke="#fff1d6" strokeWidth={5} strokeLinejoin="round" />
        <path d="M-10,184 Q0,132 10,184 Q0,196 -10,184 Z" fill={neon.amber} opacity={fire} style={{filter: `drop-shadow(0 0 20px ${neon.amber})`}} />
        <clipPath id={id}>
          <path d={skin} />
        </clipPath>
        <g clipPath={`url(#${id})`}>
          <rect x={-150} y={-190} width={300} height={340} fill={cs[0]} />
          <path d="M0,-190 C-130,-120 -120,40 -40,150 L40,150 C120,40 130,-120 0,-190 Z" fill={cs[1]} />
          <path d="M0,-190 C-52,-120 -46,40 -14,150 L14,150 C46,40 52,-120 0,-190 Z" fill={cs[2] ?? cs[0]} />
          <path d="M-160,-10 L-120,-46 L-80,-10 L-40,-46 L0,-10 L40,-46 L80,-10 L120,-46 L160,-10 L160,26 L120,-10 L80,26 L40,-10 L0,26 L-40,-10 L-80,26 L-120,-10 L-160,26 Z" fill="#fff1d6" opacity={0.92} />
          <circle cy={150} r={130} fill={neon.amber} opacity={0.3 * fire} />
          <path d={dots} transform="translate(-150,-190)" fill="#3a0f3d" opacity={0.55} />
        </g>
        <path d="M-124,-86 C-110,-130 -78,-160 -44,-172" stroke="#fff" strokeWidth={9} strokeLinecap="round" fill="none" opacity={0.85} />
      </g>
    </Free>
  );
};

/* ------------------------------------------------------------------ pirámide */

/** Pirámide escalonada de cinco cuerpos con escalinata. `y` = suelo. */
export const PyramidBody: React.FC<{l: PyramidLayer; seed: string}> = ({l, seed}) => {
  const id = seed.replace(/\W/g, '_');
  const k = l.w / 1000;
  const c = l.color ?? '#ff7a3d';
  const tiers: Array<[number, number, number]> = [[500, 0, 120], [400, 120, 110], [304, 230, 100], [206, 330, 60], [140, 390, 70]];
  return (
    <Free>
      <g transform={`scale(${k})`}>
        <FadeX id={id} half={1100}>
          <rect x={-1100} y={-4} width={2200} height={1800} fill={DARK} />
        </FadeX>
        {tiers.map(([hw, y, h], i) => (
          <Solid key={i} id={`${id}${i}`} d={`M${-hw},${-y} L${-hw + h * 0.62},${-y - h} L${hw - h * 0.62},${-y - h} L${hw},${-y} Z`} fill={c} box={[-hw, -y - h, hw * 2, h]} step={13} k={0.02 + i * 0.03} stroke="#ffe0b8" sw={5} dot="#5a1030" />
        ))}
        <path d="M-66,0 L-40,-460 L40,-460 L66,0 Z" fill="#ffc48a" />
        <path d={new Array(23).fill(0).map((_, i) => `M${-65 + i * 1.12},${-i * 20 - 10} H${65 - i * 1.12}`).join(' ')} stroke="#a8431a" strokeWidth={5} />
        <path d="M-1100,0 H1100" stroke="#ffe0b8" strokeWidth={7} />
      </g>
    </Free>
  );
};

/* ------------------------------------------------------------------ hacienda */

/** Casco de hacienda: muro, torreón, arcos con luz adentro y portón. `y` = suelo. */
export const HaciendaBody: React.FC<{l: HaciendaLayer; seed: string}> = ({l, seed}) => {
  const {n, hit} = useBeat();
  const id = seed.replace(/\W/g, '_');
  const k = l.w / 1000;
  const arch = (x: number, w: number, h: number) => `M${x - w / 2},0 V${-h + w / 2} A${w / 2},${w / 2} 0 0,1 ${x + w / 2},${-h + w / 2} V0 Z`;
  const cren = (x0: number, x1: number, y: number) => {
    let d = '';
    for (let x = x0; x < x1 - 20; x += 62) d += `M${x},${y} v-34 h34 v34 Z `;
    return d;
  };
  return (
    <Free>
      <g transform={`scale(${k})`}>
        <Solid id={`${id}a`} d="M-500,0 V-330 H500 V0 Z" fill="#b5533c" box={[-500, -330, 1000, 330]} step={16} stroke="#ffe0b8" />
        <path d={cren(-490, 500, -330)} fill="#b5533c" stroke="#ffe0b8" strokeWidth={5} />
        <Solid id={`${id}b`} d="M-500,0 V-560 H-290 V0 Z" fill="#c9644a" box={[-500, -560, 210, 560]} step={14} stroke="#ffe0b8" />
        <path d={cren(-498, -290, -560)} fill="#c9644a" stroke="#ffe0b8" strokeWidth={5} />
        {/* espadaña con campana */}
        <Solid id={`${id}c`} d="M-90,-330 V-470 Q0,-580 90,-470 V-330 Z" fill="#c9644a" box={[-90, -560, 180, 230]} step={13} stroke="#ffe0b8" />
        <path d="M-40,-345 V-430 A40,40 0 0,1 40,-430 V-345 Z" fill={DARK} />
        <g transform={`translate(0,-458) rotate(${hit * 14 * (n % 2 ? 1 : -1)})`}>
          <path d="M-24,76 Q-20,26 0,20 Q20,26 24,76 Z" fill={neon.amber} />
          <circle cy={82} r={8} fill="#fff" />
        </g>
        <path d="M-430,-430 h70 v-60 a35,35 0 0,0 -70,0 Z" fill={neon.amber} style={{filter: `drop-shadow(0 0 16px ${neon.amber})`}} />
        {[-205, 205, 385].map((x, i) => {
          const c = LAMPS[(i + n) % 5];
          return (
            <g key={x}>
              <path d={arch(x, 124, 220)} fill={c} opacity={0.55 + 0.45 * hit} style={{filter: `drop-shadow(0 0 ${14 + 26 * hit}px ${c})`}} />
              <path d={arch(x, 124, 220)} fill="none" stroke="#ffe0b8" strokeWidth={9} />
            </g>
          );
        })}
        <path d={arch(0, 190, 270)} fill={LAMPS[(n + 3) % 5]} opacity={0.7 + 0.3 * hit} style={{filter: `drop-shadow(0 0 ${24 + 40 * hit}px ${LAMPS[(n + 3) % 5]})`}} />
        <path d={arch(0, 190, 270)} fill="none" stroke="#ffe0b8" strokeWidth={13} />
        {/* magueyes */}
        {[-590, 590, -395].map((x, i) => (
          <g key={x} transform={`translate(${x},${i === 2 ? 30 : 8}) scale(${i === 2 ? 0.8 : 1.15})`}>
            {[-64, -40, -18, 0, 18, 40, 64].map((a) => (
              <path key={a} d="M-13,0 Q-15,-70 0,-128 Q15,-70 13,0 Z" transform={`rotate(${a})`} fill={Math.abs(a) % 40 ? '#25b08f' : '#1b957c'} stroke="#0d3f3a" strokeWidth={3} />
            ))}
          </g>
        ))}
        <FadeX id={id} half={1100}>
          <rect x={-1100} y={0} width={2200} height={1800} fill={DARK} />
          <path d="M-1100,0 H1100" stroke="#ffe0b8" strokeWidth={7} />
        </FadeX>
      </g>
    </Free>
  );
};

/* ------------------------------------------------------------------ ciudades */

type B = [number, number, number, string, number, number]; // x, ancho, alto, color, columnas y renglones de ventanas
const CITY: Record<SkylineLayer['city'], {b: B[]; palms: Array<[number, number]>}> = {
  telaviv: {
    b: [[-420, 210, 300, '#ece6ff', 3, 4], [-190, 170, 610, '#4a5cff', 3, 9], [0, 230, 360, '#fff1d6', 4, 5], [250, 180, 480, '#ece6ff', 3, 7], [440, 190, 270, '#fff1d6', 3, 3], [-600, 160, 420, '#7f8cff', 2, 6]],
    palms: [[-300, 330], [-20, 280], [230, 350], [450, 300]],
  },
  nyc: {
    b: [[-560, 150, 470, '#3b2f8f', 3, 8], [-400, 170, 690, '#4a5cff', 3, 12], [-215, 140, 520, '#38307f', 3, 9], [-65, 180, 800, '#5a4fd0', 4, 14], [130, 150, 600, '#3b2f8f', 3, 10], [290, 180, 730, '#4a5cff', 3, 12], [480, 150, 450, '#38307f', 3, 7]],
    palms: [],
  },
  la: {
    b: [[-560, 200, 230, '#c23a86', 3, 3], [-340, 160, 420, '#7a3fb0', 3, 7], [-160, 130, 560, '#8a4fd0', 2, 9], [-10, 160, 470, '#7a3fb0', 3, 8], [170, 210, 250, '#c23a86', 4, 3], [400, 200, 200, '#a8357a', 3, 2]],
    palms: [[-430, 560], [-250, 440], [110, 500], [300, 640], [470, 480]],
  },
};
const Palm: React.FC<{x: number; h: number; t: number}> = ({x, h, t}) => (
  <g transform={`translate(${x},0) rotate(${Math.sin(t * 1.4 + x) * 1.6})`}>
    <path d={`M-9,0 Q6,${-h / 2} -4,${-h} L8,${-h} Q20,${-h / 2} 11,0 Z`} fill="#6a3a2a" />
    {[-78, -46, -14, 18, 50, 82, 112].map((a, i) => (
      <path key={a} d="M0,0 Q42,-46 116,-14 Q58,-18 0,10 Z" transform={`translate(2,${-h}) rotate(${a * 1.5 - 60 + Math.sin(t * 2 + i) * 4})`} fill={i % 2 ? '#25b08f' : '#1b957c'} />
    ))}
  </g>
);

/** Silueta de ciudad genérica con ventanas que cambian con el golpe. `y` = suelo. */
export const SkylineBody: React.FC<{l: SkylineLayer; seed: string}> = ({l, seed}) => {
  const t = useT(l.at);
  const {n} = useBeat();
  const k = l.w / 1100;
  const city = CITY[l.city];
  const id = seed.replace(/\W/g, '_');
  return (
    <Free>
      <g transform={`scale(${k})`}>
        {city.b.map(([x, w, h, c, cols, rows], i) => (
          <g key={i}>
            {l.city === 'telaviv' && c !== '#4a5cff' && c !== '#7f8cff' ? (
              <Solid id={`${id}${i}`} d={`M${x},0 V${-h + 46} Q${x},${-h} ${x + 46},${-h} H${x + w} V0 Z`} fill={c} box={[x, -h, w, h]} step={14} stroke="#fff" dot="#7b74d6" />
            ) : (
              <Solid id={`${id}${i}`} d={`M${x},0 V${-h} H${x + w} V0 Z`} fill={c} box={[x, -h, w, h]} step={14} stroke={EDGE} />
            )}
            {l.city === 'nyc' && (i === 1 || i === 3) && <path d={`M${x + 24},${-h} L${x + w / 2 - 20},${-h - 70} V${-h - 96} H${x + w / 2 + 20} V${-h - 70} L${x + w - 24},${-h} Z M${x + w / 2 - 5},${-h - 96} L${x + w / 2},${-h - 190} L${x + w / 2 + 5},${-h - 96} Z`} fill={c} stroke={EDGE} strokeWidth={6} strokeLinejoin="round" />}
            {new Array(cols * rows).fill(0).map((_, j) => {
              const cw = (w - 28) / cols;
              const rh = (h - 56) / rows;
              const lit = random(`${l.city}${i}-${j}-${Math.floor((n + (j % 4)) / 4)}`) > 0.42;
              const pale = c === '#ece6ff' || c === '#fff1d6';
              return <rect key={j} x={x + 14 + (j % cols) * cw + 5} y={-h + 34 + Math.floor(j / cols) * rh} width={cw - 10} height={rh * 0.55} rx={4} fill={lit ? (pale ? neon.orange : neon.amber) : pale ? '#b9b4e6' : DARK} />;
            })}
          </g>
        ))}
        {city.palms.map(([x, h], i) => (
          <Palm key={i} x={x} h={h} t={t} />
        ))}
        <FadeX id={id} half={1100}>
        <rect x={-1100} y={0} width={2200} height={1800} fill={l.city === 'telaviv' ? '#ffcf8a' : DARK} />
        {l.city === 'telaviv' ? (
          <g>
            {[0, 1, 2].map((i) => {
              const dx = Math.sin(t * 0.9 + i) * 26;
              const y = 430 + i * 90;
              let d = `M-1100,${y}`;
              for (let x = -1100; x < 1100; x += 110) d += ` q27,-24 55,0 t55,0`;
              return <path key={i} d={`${d} V1800 H-1100 Z`} transform={`translate(${dx},0)`} fill={['#2f6cff', '#2447d8', '#1a2fa8'][i]} stroke="#cfe0ff" strokeWidth={7} />;
            })}
          </g>
        ) : (
          <path d="M-1100,0 H1100" stroke={EDGE} strokeWidth={8} />
        )}
        </FadeX>
      </g>
    </Free>
  );
};

/* ------------------------------------------------------------------ reloj */

/** Reloj mitad noche, mitad día: las manecillas corren de `from` a `to` (horas) y la carátula se aclara. */
export const ClockBody: React.FC<{l: ClockLayer; seed: string}> = ({l, seed}) => {
  const t = useT(l.at);
  const {hit} = useBeat();
  const id = seed.replace(/\W/g, '_');
  const R = l.size / 2;
  const h = interpolate(t, [l.wait ?? 0, (l.wait ?? 0) + l.dur], [l.from, l.to], {...clamp, easing: Easing.inOut(Easing.cubic)});
  const hh = h % 24;
  const day = l.cycle ? interpolate(hh, [5, 7, 17.5, 19], [0, 1, 1, 0], clamp) : l.day === false ? 0 : interpolate(h, [l.to - 2.2, l.to], [0, 1], clamp);
  const dots = useMemo(() => dotsPath(l.size, l.size, 16, (u, v) => (Math.hypot(u - 0.3, v - 0.26) - 0.42) * 1.5), [l.size]);
  return (
    <Free>
      <g transform={`scale(${1 + 0.018 * hit})`} style={{filter: `drop-shadow(0 0 40px ${day > 0.5 ? neon.amber : '#5b57ff'}aa)`}}>
        <clipPath id={id}>
          <circle r={R} />
        </clipPath>
        <circle r={R} fill="#2b2a86" />
        <circle r={R} fill="#ff8a3d" opacity={day} />
        <path d={dots} transform={`translate(${-R},${-R})`} fill={DARK} opacity={0.5} clipPath={`url(#${id})`} />
        <circle r={R - 11} fill="none" stroke="#fff" strokeWidth={22} />
        {new Array(12).fill(0).map((_, i) => (
          <rect key={i} x={-9} y={-R + 46} width={18} height={i % 3 ? 36 : 66} rx={9} fill={i % 3 ? '#cfcaff' : '#fff'} transform={`rotate(${i * 30})`} />
        ))}
        {/* luna y sol cruzan la carátula */}
        <g transform={`translate(0,${-R * 0.36})`} opacity={1 - day}>
          <circle r={R * 0.15} fill="#fff1d6" />
          <circle cx={R * 0.07} cy={-R * 0.04} r={R * 0.125} fill="#2b2a86" />
        </g>
        <g transform={`translate(0,${-R * 0.36}) rotate(${t * 40}) scale(${day})`} opacity={day}>
          {new Array(8).fill(0).map((_, i) => (
            <rect key={i} x={-6} y={-R * 0.22} width={12} height={R * 0.08} rx={6} fill="#fff" transform={`rotate(${i * 45})`} />
          ))}
          <circle r={R * 0.11} fill="#fff" />
        </g>
        <rect x={-15} y={-R * 0.5} width={30} height={R * 0.6} rx={15} fill="#fff" transform={`rotate(${h * 30})`} />
        <rect x={-10} y={-R * 0.76} width={20} height={R * 0.88} rx={10} fill={neon.lime} transform={`rotate(${h * 360})`} />
        <circle r={28} fill={neon.orange} stroke="#fff" strokeWidth={8} />
      </g>
    </Free>
  );
};

/* ------------------------------------------------------------------ ondas, confeti, tache */

/** Anillos de color que salen con cada golpe; desde `warpAt` se deforman (psicodélico). */
export const WavesBody: React.FC<{l: WavesLayer}> = ({l}) => {
  const t = useT(l.at);
  const {b} = useBeat();
  const warp = l.warpAt === undefined ? 0 : interpolate(t, [l.warpAt, l.warpAt + 0.5], [0, 1], clamp);
  const N = 9;
  return (
    <Free>
      {new Array(N).fill(0).map((_, i) => {
        const q = ((b / 2 + i) % N) / N;
        const r = (l.size / 2) * (0.12 + 0.88 * q);
        const c = LAMPS[(i + 5 - (Math.floor((b / 2 + i) / N) % 5)) % 5];
        const pts: string[] = [];
        for (let a = 0; a < 160; a++) {
          const th = (a / 160) * Math.PI * 2;
          const rr = r * (1 + warp * 0.17 * Math.sin(th * 6 + t * 3 + q * 9) + warp * 0.07 * Math.sin(th * 3 - t * 4));
          pts.push(`${(rr * Math.cos(th)).toFixed(1)},${(rr * Math.sin(th)).toFixed(1)}`);
        }
        return <path key={i} d={`M${pts.join('L')}Z`} fill="none" stroke={c} strokeWidth={10 + 26 * q} opacity={(l.opacity ?? 0.55) * Math.min(1, q * 5) * (1 - q ** 3)} />;
      })}
    </Free>
  );
};

/** Papelitos que caen por toda la pantalla. */
export const ConfettiBody: React.FC<{l: ConfettiLayer; seed: string}> = ({l, seed}) => {
  const t = useT(l.at);
  return (
    <Free>
      {new Array(l.count ?? 70).fill(0).map((_, i) => {
        const r = (k: string) => random(`${seed}${k}${i}`);
        const v = 330 + r('v') * 420;
        const burst = 620 * Math.exp(-t * 2.4) * (0.4 + r('u'));
        const x = (r('x') - 0.5) * 1200 + Math.sin(t * 2 + i) * 34;
        const y = l.loop ? ((r('y') * 1800 + t * v) % 1800) - 900 : -950 + r('y') * 900 + t * v - burst + 300;
        return <rect key={i} x={-11} y={-6} width={22} height={13} rx={2} fill={LAMPS[i % 5]} transform={`translate(${x},${y}) rotate(${t * 200 * (r('s') - 0.5) + i * 40}) scale(1,${Math.cos(t * 6 + i)})`} />;
      })}
    </Free>
  );
};

/** Tache de plumón neón: dos trazos rápidos. */
export const CrossBody: React.FC<{l: CrossLayer}> = ({l}) => {
  const t = useT(l.at);
  const R = l.size / 2;
  const c = l.color ?? neon.orange;
  const len = R * 2.83;
  const s = (d: number) => len * (1 - interpolate(t, [d, d + 0.14], [0, 1], clamp));
  return (
    <Free>
      <g fill="none" strokeLinecap="round" strokeDasharray={len}>
        {[[DARK, 74], ['#fff', 56], [c, 40]].map(([col, w], i) => (
          <g key={i} stroke={col as string} strokeWidth={w as number}>
            <path d={`M${-R},${-R} L${R},${R}`} strokeDashoffset={s(0)} opacity={t > 0.01 ? 1 : 0} />
            <path d={`M${R},${-R} L${-R},${R}`} strokeDashoffset={s(0.12)} opacity={t > 0.13 ? 1 : 0} />
          </g>
        ))}
      </g>
    </Free>
  );
};
