import React, {useMemo} from 'react';
import {AbsoluteFill, Easing, interpolate, random, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import type {
  BeamLayer,
  BoltLayer,
  BracketsLayer,
  ComputerLayer,
  CounterLayer,
  FieldLayer,
  HaloLayer,
  ImpactLayer,
  LanderLayer,
  LightLayer,
  MeterLayer,
  OrbLayer,
  PhoneLayer,
  RopeLayer,
  StreaksLayer,
  SwirlLayer,
} from '../types';
import {clamp} from '../lib/anim';
import {H, W, fonts, neon} from '../theme';

/** Segundos desde que entró la capa. */
const useLocal = (at = 0) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return {t: frame / fps - at, f: frame - Math.round(at * fps), fps};
};

/**
 * Trama de puntos de verdad (cada punto crece con la sombra), en un solo path.
 * shade(u, v) → 0 (sin punto) a 1 (punto lleno), con u/v en 0–1 dentro de la caja.
 */
export function dotsPath(w: number, h: number, step: number, shade: (u: number, v: number) => number) {
  const out: string[] = [];
  const rowH = step * 0.866;
  for (let r = 0; r * rowH <= h; r++) {
    for (let c = 0; c * step <= w; c++) {
      const x = c * step + (r % 2 ? step / 2 : 0);
      const y = r * rowH;
      const rad = Math.min(1, Math.max(0, shade(x / w, y / h))) * step * 0.52;
      if (rad < 0.7) continue;
      out.push(`M${(x - rad).toFixed(1)},${y.toFixed(1)}a${rad.toFixed(1)},${rad.toFixed(1)} 0 1,0 ${(2 * rad).toFixed(1)},0a${rad.toFixed(1)},${rad.toFixed(1)} 0 1,0 ${(-2 * rad).toFixed(1)},0`);
    }
  }
  return out.join('');
}

/** Sombra estándar del estilo: la luz viene de arriba a la izquierda. */
const diag = (u: number, v: number) => (u * 0.75 + v * 0.65 - 0.62) * 1.25;

/* ------------------------------------------------------------------ fondo */

const wrap = (v: number, n: number) => ((v % n) + n) % n;
const STARS = new Array(130).fill(0).map((_, i) => ({
  x: random(`sx${i}`) * (W + 80),
  y: random(`sy${i}`) * (H + 80),
  r: 1 + random(`sr${i}`) ** 3 * 3,
  d: 6 + random(`sd${i}`) * 22,
  // las grandes están más cerca: se mueven más
  k: 0.5 + random(`sr${i}`) * 0.9,
  c: random(`sc${i}`) < 0.18 ? neon.lime : '#cfd3ff',
}));

/** Un solo cielo para todo el video: t = segundo global, offset = lo que ha viajado la cámara. */
export const SpaceStars: React.FC<{t: number; offset: [number, number]}> = ({t, offset}) => (
  <svg width={W} height={H} style={{position: 'absolute', overflow: 'visible'}}>
    {STARS.map((s, i) => (
      <circle
        key={i}
        cx={wrap(s.x + offset[0] * s.k, W + 80) - 40}
        cy={wrap(s.y + t * s.d + offset[1] * s.k, H + 80) - 40}
        r={s.r}
        fill={s.c}
        opacity={0.35 + 0.35 * Math.sin(t * 3 + i)}
      />
    ))}
  </svg>
);

/** Resplandor del lugar: viaja con él. */
export const SpaceGlow: React.FC<{glow?: string; glowY?: number; shift?: [number, number]; opacity?: number}> = ({glow, glowY = 900, shift = [0, 0], opacity = 1}) =>
  glow ? (
    <AbsoluteFill style={{opacity, background: `radial-gradient(circle 1000px at ${540 + shift[0]}px ${glowY + shift[1]}px, ${glow}66, ${glow}22 45%, transparent 75%)`}} />
  ) : null;

/** Fondo quieto (cuando se pinta suelto, p. ej. como fondo anterior). */
export const SpaceBackground: React.FC<{glow?: string; glowY?: number}> = ({glow, glowY}) => (
  <AbsoluteFill style={{background: `linear-gradient(${neon.night}, #14131f)`}}>
    <SpaceGlow glow={glow} glowY={glowY} />
    <SpaceStars t={0} offset={[0, 0]} />
  </AbsoluteFill>
);

/* ------------------------------------------------------------------ astros */

/** Esfera con luz, cráteres, trama y filo brillante. */
export const OrbBody: React.FC<{l: OrbLayer; seed: string}> = ({l, seed: auto}) => {
  const {t} = useLocal(l.at);
  const id = `orb-${auto}`;
  const seed = l.seed ?? auto;
  const R = l.size / 2;
  const [light, mid, dark] = l.colors ?? ['#ffffff', '#c9c5ff', '#7b74d6'];
  const dots = useMemo(
    () => dotsPath(l.size, l.size, l.dot ?? 15, (u, v) => (Math.hypot(u - 0.28, v - 0.24) - 0.36) * 1.55),
    [l.size, l.dot],
  );
  // los cráteres giran con el astro: x va de lado a lado y se aplasta cerca de la orilla
  const craters = useMemo(
    () =>
      new Array(l.craters ?? 26).fill(0).map((_, i) => ({
        lon: random(`${seed}lo${i}`) * Math.PI * 2,
        lat: (random(`${seed}la${i}`) - 0.5) * 2.4,
        r: R * (0.03 + random(`${seed}cr${i}`) ** 2 * 0.13),
      })),
    [l.craters, seed, R],
  );
  const spin = t * (l.spin ?? 0.12);
  return (
    <svg width={l.size} height={l.size} style={{overflow: 'visible', filter: `drop-shadow(0 0 ${Math.min(70, R * 0.16)}px ${l.glow ?? '#5b57ff'}aa)`}}>
      <defs>
        <radialGradient id={`${id}-g`} cx="0.32" cy="0.26" r="0.85">
          <stop offset="0" stopColor={light} />
          <stop offset="0.45" stopColor={mid} />
          <stop offset="1" stopColor={dark} />
        </radialGradient>
        <clipPath id={`${id}-c`}>
          <circle cx={R} cy={R} r={R} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}-c)`}>
        <rect width={l.size} height={l.size} fill={`url(#${id}-g)`} />
        <g transform={l.turn ? `rotate(${l.turn * t} ${R} ${R})` : undefined}>
        {craters.map((c, i) => {
          const a = c.lon + spin;
          const z = Math.cos(a) * Math.cos(c.lat);
          if (z < 0.05) return null;
          const x = R + R * Math.sin(a) * Math.cos(c.lat);
          const y = R + R * Math.sin(c.lat);
          const deg = (Math.atan2(y - R, x - R) * 180) / Math.PI;
          return (
            <g key={i} transform={`translate(${x},${y}) rotate(${deg}) scale(${Math.max(0.12, z)},1) rotate(${-deg})`}>
              <circle r={c.r} fill={dark} opacity={0.75} />
              <circle r={c.r * 0.86} cx={c.r * 0.12} cy={c.r * 0.12} fill={mid} opacity={0.75} />
            </g>
          );
        })}
        </g>
        <path d={dots} fill={l.dotColor ?? '#231c7a'} opacity={0.72} />
      </g>
      <path
        d={`M${R - (R - 14) * 0.98},${R - (R - 14) * 0.2} A${R - 14},${R - 14} 0 0,1 ${R + (R - 14) * 0.45},${R - (R - 14) * 0.893}`}
        fill="none"
        stroke="#fff"
        strokeWidth={Math.min(12, R * 0.03)}
        strokeLinecap="round"
        opacity={0.9}
      />
    </svg>
  );
};

/* ------------------------------------------------------------------ módulo lunar */

/** Módulo de aterrizaje (dibujo propio). La llama se apaga en `flameOff`. */
export const LanderBody: React.FC<{l: LanderLayer; seed: string}> = ({l, seed}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const id = `ln-${seed}`;
  const flame = l.flameOff !== undefined ? interpolate(t, [l.flameOff - 0.1, l.flameOff + 0.12], [1, 0], clamp) : 1;
  const k = flame * (0.85 + 0.25 * Math.sin(frame * 2.3) + 0.12 * Math.sin(frame * 5.1));
  const dots = useMemo(() => dotsPath(400, 420, 11, diag), []);
  const upper = 'M118,150 L150,62 L250,62 L282,150 L262,196 L138,196 Z';
  const lower = 'M92,196 L308,196 L332,232 L332,286 L300,312 L100,312 L68,286 L68,232 Z';
  const leg = (s: number) => (
    <g transform={s < 0 ? 'translate(400,0) scale(-1,1)' : undefined} stroke="#fff" strokeWidth={9} strokeLinecap="round" fill="none">
      <path d="M326,240 L378,396" />
      <path d="M306,308 L364,352" strokeWidth={6} />
      <path d="M350,400 L406,400" strokeWidth={13} stroke={neon.orange} />
    </g>
  );
  return (
    <svg viewBox="0 0 400 420" width={l.w} height={l.w * 1.05} style={{overflow: 'visible', filter: 'drop-shadow(0 14px 18px rgba(0,0,0,0.45))'}}>
      <defs>
        <clipPath id={id}>
          <path d={upper} />
          <path d={lower} />
        </clipPath>
        <linearGradient id={`${id}-f`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" />
          <stop offset="0.35" stopColor="#9fb0ff" />
          <stop offset="1" stopColor={neon.blue} stopOpacity="0" />
        </linearGradient>
      </defs>
      {k > 0.02 && (
        <g transform={`translate(200,338) scale(1,${k})`}>
          <path d="M-46,0 C-70,130 -26,230 0,300 C26,230 70,130 46,0 Z" fill={`url(#${id}-f)`} style={{filter: `drop-shadow(0 0 26px ${neon.blue})`}} />
          <path d="M-20,0 C-30,70 -10,120 0,160 C10,120 30,70 20,0 Z" fill="#fff" />
        </g>
      )}
      {leg(1)}
      {leg(-1)}
      <path d="M160,312 L240,312 L262,344 L138,344 Z" fill="#4a4680" />
      <path d={lower} fill={neon.amber} />
      <path d="M136,196 L136,312 M200,196 L200,312 M264,196 L264,312" stroke={neon.orange} strokeWidth={6} />
      <path d={upper} fill="#e9e6ff" />
      <path d="M160,92 L192,92 L180,134 L146,134 Z M240,92 L208,92 L220,134 L254,134 Z" fill={neon.night} />
      <path d="M160,92 L176,92 L156,134 L146,134 Z" fill="#7f8cff" />
      <rect x={174} y={150} width={52} height={46} rx={6} fill="#8d87cf" />
      <path d="M200,62 L200,22 M250,70 L284,30" stroke="#fff" strokeWidth={6} />
      <path d="M262,18 Q296,14 304,50 Z" fill={neon.orange} />
      <circle cx={200} cy={18} r={9} fill={Math.floor(t * 3) % 2 ? neon.lime : '#5c6b1a'} />
      <path d={dots} fill="#2a1a55" opacity={0.55} clipPath={`url(#${id})`} />
    </svg>
  );
};

/* ------------------------------------------------------------------ computadora de a bordo */

const Key: React.FC<{x: number; y: number; label: string; on?: boolean}> = ({x, y, label, on}) => (
  <g transform={`translate(${x},${y + (on ? 5 : 0)})`}>
    {!on && <rect y={8} width={72} height={64} rx={10} fill="#16152a" />}
    <rect width={72} height={64} rx={10} fill={on ? neon.lime : '#33315c'} />
    <text x={36} y={42} textAnchor="middle" fontFamily={fonts.jet} fontWeight={800} fontSize={label.length > 1 ? 21 : 32} fill={on ? neon.night : '#fff'}>
      {label}
    </text>
  </g>
);

/** Panel de una computadora de los años 60: luces, cifras y teclado. */
export const ComputerBody: React.FC<{l: ComputerLayer; seed: string}> = ({l, seed}) => {
  const {t} = useLocal(l.at);
  const id = `cp-${seed}`;
  const dots = useMemo(() => dotsPath(640, 700, 13, (u, v) => (u * 0.8 + v * 0.8 - 0.95) * 1.4), []);
  const tick = Math.floor(t * 9);
  const num = (k: string, n: number) => String(Math.floor(random(`${k}${tick}`) * 10 ** n)).padStart(n, '0');
  const pressed = Math.floor(t * 5);
  const keys = ['+', '7', '8', '9', 'CLR', '−', '4', '5', '6', 'PRO', '0', '1', '2', '3', 'ENT'];
  return (
    <svg viewBox="0 0 640 700" width={l.w} height={(l.w * 700) / 640} style={{overflow: 'visible', filter: 'drop-shadow(0 26px 30px rgba(0,0,0,0.5))'}}>
      <defs>
        <clipPath id={id}>
          <rect width={640} height={700} rx={38} />
        </clipPath>
        <linearGradient id={`${id}-g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff8a4a" />
          <stop offset="1" stopColor={neon.orange} />
        </linearGradient>
      </defs>
      <rect width={640} height={700} rx={38} fill={`url(#${id}-g)`} stroke="#fff" strokeWidth={10} />
      <path d={dots} fill="#7a0f1c" opacity={0.6} clipPath={`url(#${id})`} />
      {[[34, 34], [606, 34], [34, 666], [606, 666]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={9} fill="#ffd9c4" />
      ))}
      <rect x={52} y={62} width={210} height={310} rx={16} fill={neon.night} />
      {new Array(10).fill(0).map((_, i) => {
        const on = random(`${seed}li${i}-${Math.floor(t * 2.5 + i * 0.37)}`) > 0.62;
        return (
          <rect
            key={i}
            x={68 + (i % 2) * 92}
            y={78 + Math.floor(i / 2) * 57}
            width={84}
            height={48}
            rx={7}
            fill={on ? (i % 3 ? neon.amber : '#fff') : '#2c2a4d'}
          />
        );
      })}
      <rect x={286} y={62} width={302} height={310} rx={16} fill={neon.night} />
      <g fontFamily={fonts.jet} fontWeight={800} fill={neon.lime} style={{filter: `drop-shadow(0 0 9px ${neon.lime}99)`}}>
        <text x={310} y={136} fontSize={58}>{l.code ?? '63'}</text>
        <text x={564} y={136} fontSize={58} textAnchor="end">{num('a', 2)}</text>
        {[0, 1, 2].map((i) => (
          <text key={i} x={564} y={214 + i * 66} fontSize={58} textAnchor="end">
            {`${i === 1 ? '−' : '+'}${num(`r${i}`, 5)}`}
          </text>
        ))}
      </g>
      <path d="M306,156 H568" stroke={neon.lime} strokeWidth={4} opacity={0.6} />
      {keys.map((k, i) => (
        <Key key={i} x={92 + (i % 5) * 96} y={412 + Math.floor(i / 5) * 84} label={k} on={Math.floor(random(`${seed}k${pressed}`) * 15) === i} />
      ))}
    </svg>
  );
};

/* ------------------------------------------------------------------ memoria tejida */

/**
 * Memoria de núcleos: el cable pasa POR DENTRO del anillo (1) o lo rodea (0).
 * `bits` son los renglones; el cable se dibuja solo en `dur` segundos y cada bit aparece al pasar.
 */
export const RopeBody: React.FC<{l: RopeLayer; seed: string}> = ({l, seed}) => {
  const {t} = useLocal(l.at);
  const cols = l.bits[0].length;
  const cw = l.w / cols;
  const rh = l.rowH ?? 250;
  const r = Math.min(cw, rh) * 0.3;
  const band = r * 0.42;
  const wire = useMemo(() => {
    // muestreo del recorrido: serpentina; en 0 se levanta por arriba del anillo
    const pts: Array<[number, number]> = [];
    const mark: Array<{col: number; row: number; i: number; bit: string}> = [];
    l.bits.forEach((row, ri) => {
      const rtl = ri % 2 === 1;
      const cy = rh * (ri + 0.5);
      for (let c = 0; c < cols; c++) {
        const col = rtl ? cols - 1 - c : c;
        for (let s = 0; s < 24; s++) {
          const u = s / 24;
          const x = col * cw + (rtl ? 1 - u : u) * cw;
          const bump = Math.sin(u * Math.PI) ** 2;
          pts.push([x, row[col] === '0' ? cy - bump * (r + band * 1.25) : cy + bump * 10]);
        }
        mark.push({col, row: ri, i: pts.length - 11, bit: row[col]});
      }
      if (ri < l.bits.length - 1) {
        const ex = rtl ? 0 : l.w;
        for (let s = 0; s <= 18; s++) {
          const a = (s / 18) * Math.PI;
          pts.push([ex + (rtl ? -1 : 1) * Math.sin(a) * 46, cy + ((1 - Math.cos(a)) / 2) * rh]);
        }
      }
    });
    return {pts, mark};
  }, [l.bits, l.w, cols, cw, rh, r, band]);
  const p = interpolate(t, [0.15, 0.15 + (l.dur ?? 3)], [0, 1], {...clamp, easing: Easing.inOut(Easing.sin)});
  const n = Math.max(2, Math.floor(p * wire.pts.length));
  const d = 'M' + wire.pts.slice(0, n).map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L');
  const tip = wire.pts[n - 1];
  const before = wire.pts[Math.max(0, n - 4)];
  const ang = (Math.atan2(tip[1] - before[1], tip[0] - before[0]) * 180) / Math.PI;
  const hgt = rh * l.bits.length;
  const id = `rp-${seed}`;
  const ring = (k: string) =>
    wire.mark.map((m) => <circle key={`${k}${m.row}-${m.col}`} cx={(m.col + 0.5) * cw} cy={(m.row + 0.5) * rh} r={r} fill="none" stroke={`url(#${id}-r)`} strokeWidth={band} />);
  return (
    <svg width={l.w} height={hgt} style={{overflow: 'visible', filter: 'drop-shadow(0 16px 16px rgba(0,0,0,0.5))'}}>
      <defs>
        <linearGradient id={`${id}-r`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffb14a" />
          <stop offset="0.5" stopColor={neon.orange} />
          <stop offset="1" stopColor="#c81e1e" />
        </linearGradient>
        {/* mitad derecha de cada anillo, para taparle el cable: así se ve que lo atraviesa */}
        <clipPath id={`${id}-h`}>
          {wire.mark.map((m) => (
            <rect key={`${m.row}-${m.col}`} x={(m.col + 0.5) * cw} y={m.row * rh} width={cw / 2} height={rh} />
          ))}
        </clipPath>
      </defs>
      {ring('a')}
      <path d={d} fill="none" stroke={neon.night} strokeWidth={24} strokeLinejoin="round" strokeLinecap="round" />
      <path d={d} fill="none" stroke={neon.lime} strokeWidth={13} strokeLinejoin="round" strokeLinecap="round" />
      <g clipPath={`url(#${id}-h)`}>
        {ring('b')}
      </g>
      {wire.mark.map((m) => {
        const x = (m.col + 0.5) * cw;
        const y = (m.row + 0.5) * rh;
        const on = Math.min(1, Math.max(0, (n - m.i) / 14));
        return (
          <g key={`t${m.row}-${m.col}`}>
            <path d={`M${x - r * 0.72},${y - r * 0.72} A${r * 1.02},${r * 1.02} 0 0,1 ${x - r * 0.1},${y - r * 1.02}`} stroke="#fff" strokeWidth={6} strokeLinecap="round" fill="none" opacity={0.85} />
            <text
              x={x}
              y={y + r + band * 0.5 + 54}
              textAnchor="middle"
              fontFamily={fonts.jet}
              fontWeight={800}
              fontSize={52}
              fill={m.bit === '1' ? neon.lime : '#8f92c9'}
              opacity={on}
            >
              {m.bit}
            </text>
          </g>
        );
      })}
      {p < 1 && (
        <g transform={`translate(${tip[0]},${tip[1]}) rotate(${ang})`}>
          <path d="M-6,-11 L86,-3 L98,0 L86,3 L-6,11 Q-16,0 -6,-11 Z" fill="#fff" />
        </g>
      )}
    </svg>
  );
};

/* ------------------------------------------------------------------ celular */

/** Celular genérico. Con `fill`, la pantalla se llena de computadoritas de abajo hacia arriba. */
export const PhoneBody: React.FC<{l: PhoneLayer; seed: string}> = ({l, seed}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const h = l.w * 2;
  const id = `ph-${seed}`;
  const pad = l.w * 0.045;
  const sw = l.w - pad * 2;
  const sh = h - pad * 2;
  const cols = 22;
  const cell = sw / cols;
  const rows = Math.floor(sh / (cell * 1.1));
  const p = l.fill ? interpolate(t, [l.fill.at, l.fill.at + l.fill.dur], [0, 1], {...clamp, easing: Easing.in(Easing.quad)}) : 0;
  const count = Math.floor(p * (rows * cols + 70)); // +70: que también aterricen los últimos
  const bodies: string[] = [];
  const screens: string[] = [];
  for (let i = 0; i < Math.min(count, rows * cols); i++) {
    const c = i % cols;
    const row = Math.floor(i / cols);
    const x = pad + c * cell + cell * 0.1;
    // los últimos vienen cayendo
    const drop = Math.max(0, 1 - (count - i) / 70) ** 2 * sh * 0.55 * (0.5 + random(`${seed}d${i}`));
    const y = pad + sh - (row + 1) * cell * 1.1 - drop;
    if (y < pad) continue;
    bodies.push(`M${x.toFixed(1)},${y.toFixed(1)}h${(cell * 0.8).toFixed(1)}v${(cell * 0.92).toFixed(1)}h${(-cell * 0.8).toFixed(1)}Z`);
    screens.push(`M${(x + cell * 0.14).toFixed(1)},${(y + cell * 0.14).toFixed(1)}h${(cell * 0.52).toFixed(1)}v${(cell * 0.28).toFixed(1)}h${(-cell * 0.52).toFixed(1)}Z`);
  }
  const dots = useMemo(() => dotsPath(l.w, h, 14, (u, v) => (u * 0.8 + v * 0.6 - 0.8) * 1.2), [l.w, h]);
  const icons = [neon.orange, '#fff', neon.lime, neon.amber, '#8f8aff', '#fff', neon.orange, neon.lime];
  return (
    <svg width={l.w} height={h} style={{overflow: 'visible', filter: `drop-shadow(0 0 46px ${neon.blue}bb)`}}>
      <defs>
        <clipPath id={id}>
          <rect x={pad} y={pad} width={sw} height={sh} rx={l.w * 0.1} />
        </clipPath>
        <linearGradient id={`${id}-g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4d63ff" />
          <stop offset="1" stopColor="#1a24b8" />
        </linearGradient>
      </defs>
      <rect x={l.w - 4} y={h * 0.24} width={14} height={h * 0.1} rx={6} fill="#fff" />
      <rect width={l.w} height={h} rx={l.w * 0.14} fill={neon.night} stroke="#fff" strokeWidth={11} />
      <g clipPath={`url(#${id})`}>
        <rect width={l.w} height={h} fill={`url(#${id}-g)`} />
        <path d={dots} fill="#0a0c4a" opacity={0.65} />
        {(!l.fill || t < l.fill.at + 0.4) &&
          icons.map((c, i) => {
            const out = l.fill ? interpolate(t, [l.fill.at + i * 0.02, l.fill.at + 0.15 + i * 0.02], [1, 0], clamp) : 1;
            const s = out * spring({frame: frame - Math.round(((l.at ?? 0) + 0.35 + i * 0.06) * fps), fps, config: {damping: 11, stiffness: 180}});
            const g = sw / 4.6;
            return (
              <rect
                key={i}
                x={-g * 0.36}
                y={-g * 0.36}
                width={g * 0.72}
                height={g * 0.72}
                rx={g * 0.18}
                fill={c}
                transform={`translate(${pad + g * 0.8 + (i % 4) * g},${h * 0.66 + Math.floor(i / 4) * g}) scale(${s})`}
              />
            );
          })}
        <path d={bodies.join('')} fill={neon.orange} />
        <path d={screens.join('')} fill={neon.lime} />
      </g>
      <rect x={l.w * 0.36} y={pad + l.w * 0.045} width={l.w * 0.28} height={l.w * 0.075} rx={l.w * 0.04} fill={neon.night} />
      <path d={`M${pad + l.w * 0.05},${h * 0.3} V${pad + l.w * 0.13} Q${pad + l.w * 0.05},${pad + l.w * 0.05} ${pad + l.w * 0.13},${pad + l.w * 0.05}`} stroke="#fff" strokeWidth={7} strokeLinecap="round" fill="none" opacity={0.75} />
    </svg>
  );
};

/* ------------------------------------------------------------------ dato grande */

const group = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

/** Contador en letra de máquina: caja oscura con cifra lima, o suelto (`box: false`). */
export const CounterBody: React.FC<{l: CounterLayer}> = ({l}) => {
  const {t, f, fps} = useLocal(l.at);
  const dur = l.dur ?? 0;
  const p = dur ? interpolate(t, [0, dur], [0, 1], {...clamp, easing: Easing.in(Easing.quad)}) : 1;
  const from = l.from ?? 0;
  const end = spring({frame: f - Math.round(dur * fps), fps, config: {damping: 9, stiffness: 200}});
  const bump = dur ? 1 + 0.12 * Math.sin(Math.min(1, end) * Math.PI) : 1;
  const size = l.size ?? 120;
  const done = p >= 1;
  return (
    <div style={{position: 'absolute', transform: `translate(-50%,-50%) scale(${bump})`, textAlign: 'center', whiteSpace: 'nowrap'}}>
      <div
        style={{
          padding: l.box === false ? 0 : `${size * 0.16}px ${size * 0.42}px ${size * 0.24}px`,
          borderRadius: size * 0.2,
          background: l.box === false ? undefined : 'rgba(12,12,22,0.93)',
          boxShadow: l.box === false ? undefined : '0 18px 40px rgba(0,0,0,0.5)',
          fontFamily: fonts.jet,
          fontWeight: 800,
          lineHeight: 1.05,
        }}
      >
        <div style={{fontSize: size, color: done ? (l.color ?? neon.lime) : '#fff', letterSpacing: -size * 0.03, textShadow: '0 7px 0 rgba(0,0,0,0.45)'}}>
          {l.prefix}
          {l.text ?? group(Math.round(from + (l.to - from) * p))}
          {l.suffix}
        </div>
        {l.label && <div style={{fontSize: l.labelSize ?? size * 0.33, color: '#fff', marginTop: size * 0.06}}>{l.label}</div>}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ energía */

/** Líneas de velocidad verticales que cruzan la pantalla. */
export const StreaksBody: React.FC<{l: StreaksLayer; seed: string}> = ({l, seed}) => {
  const {t} = useLocal(l.at);
  const dur = l.dur ?? 99;
  const op = interpolate(t, [0, 0.12, dur - 0.25, dur], [0, 1, 1, 0], clamp);
  const dir = l.dir === 'up' ? -1 : 1;
  return (
    <svg width={W} height={H + 400} style={{overflow: 'visible', opacity: op}}>
      {new Array(l.count ?? 46).fill(0).map((_, i) => {
        const len = 60 + random(`${seed}l${i}`) * 260;
        const v = (1500 + random(`${seed}v${i}`) * 1900) * dir;
        const span = H + 800;
        const y = ((((random(`${seed}y${i}`) * span + t * v) % span) + span) % span) - 400;
        const c = ['#fff', '#9ba4ff', neon.lime][i % 3];
        return <rect key={i} x={random(`${seed}x${i}`) * W} y={y} width={2 + random(`${seed}w${i}`) * 4} height={len} rx={2} fill={c} opacity={0.25 + random(`${seed}o${i}`) * 0.5} />;
      })}
    </svg>
  );
};

/** Golpe: destello, anillo que se abre y esquirlas de color. */
export const ImpactBody: React.FC<{l: ImpactLayer; seed: string}> = ({l, seed}) => {
  const {t} = useLocal(l.at);
  if (t > 1.6) return null;
  const R = (l.size ?? 900) / 2;
  // medido: el radio pasa de 144 a 330 a 490 px en tres cuadros y sigue hasta salir
  const e = interpolate(t, [0, 0.4], [0.18, 1.7], {...clamp, easing: Easing.out(Easing.quad)});
  const ringOp = interpolate(t, [0, 0.12, 0.42], [1, 0.9, 0], clamp);
  const veil = interpolate(t, [0, 0.07, 0.6], [0.32, 0.22, 0], clamp);
  const flash = interpolate(t, [0, 0.05, 0.45], [0, 1, 0], clamp);
  const cols = l.colors ?? [neon.orange, neon.amber, '#fff', neon.lime];
  const flat = l.flat ? 0.24 : 1;
  return (
    <svg width={2} height={2} style={{overflow: 'visible', position: 'absolute'}}>
      <defs>
        <radialGradient id={`im-${seed}`}>
          <stop offset="0" stopColor="#fff" />
          <stop offset="0.35" stopColor="#fff" stopOpacity="0.75" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x={-2400} y={-3000} width={4800} height={6000} fill="#cfd0ff" opacity={veil} />
      <ellipse rx={R * 0.75} ry={R * 0.75 * (l.flat ? 0.4 : 1)} fill={`url(#im-${seed})`} opacity={flash} />
      <ellipse rx={R * e} ry={R * e * flat} fill="none" stroke="#fff" strokeWidth={30} opacity={ringOp} />
      {new Array(34).fill(0).map((_, i) => {
        const a = l.flat ? -Math.PI * (0.04 + 0.92 * random(`${seed}a${i}`)) : random(`${seed}a${i}`) * Math.PI * 2;
        const v = R * (0.7 + random(`${seed}v${i}`) * 1.3);
        const drag = 1 - Math.exp(-3 * t);
        const s = (10 + random(`${seed}s${i}`) * 24) * interpolate(t, [0.5, 1.5], [1, 0], clamp);
        return (
          <path
            key={i}
            d="M0,-1 L0.9,0.7 L-0.8,0.5 Z"
            fill={cols[i % cols.length]}
            transform={`translate(${Math.cos(a) * v * drag},${Math.sin(a) * v * drag * (l.flat ? 0.6 : 1) + (l.flat ? 260 * t * t : 0)}) rotate(${i * 50 + t * 400}) scale(${s})`}
          />
        );
      })}
    </svg>
  );
};

/** Esquinas de visor que se cierran sobre el sujeto. */
export const BracketsBody: React.FC<{l: BracketsLayer}> = ({l}) => {
  const {t} = useLocal(l.at);
  const e = interpolate(t, [0, 0.35], [0, 1], {...clamp, easing: Easing.out(Easing.back(1.6))});
  const k = 60;
  const {w, h} = l;
  const d = `M0,${k}V0H${k} M${w - k},0H${w}V${k} M${w},${h - k}V${h}H${w - k} M${k},${h}H0V${h - k}`;
  return (
    <svg width={w} height={h} style={{overflow: 'visible', opacity: Math.min(1, t * 6), transform: `scale(${1.35 - 0.35 * e})`}}>
      <path d={d} fill="none" stroke={neon.lime} strokeWidth={10} />
    </svg>
  );
};

/* ------------------------------------------------------------------ animaciones medidas de la referencia */

/** Descarga: camino quebrado con ramas; se redibuja cada 2 cuadros para que tiemble. */
export const BoltBody: React.FC<{l: BoltLayer; seed: string}> = ({l, seed}) => {
  const {t, f} = useLocal(l.at);
  const hold = l.hold ?? 0.7;
  const fall = l.hitAt === undefined ? interpolate(f, [0, 3], [0.25, 1], clamp) : 1;
  const op = interpolate(t, [0, hold, hold + 0.2], [1, 1, 0], clamp);
  if (op <= 0) return null;
  const color = l.color ?? neon.blue;
  const w = l.width ?? 30;
  const tick = Math.floor(f / 2);
  const flick = 0.82 + 0.18 * random(`${seed}f${tick}`) + (f % 9 < 2 ? 0.25 : 0);
  const [fx, fy] = l.from;
  const len = Math.hypot(fx, fy);
  const nx = -fy / len;
  const ny = fx / len;
  const N = 13;
  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const off = i === 0 || i === N ? 0 : (random(`${seed}o${i}`) - 0.5) * len * 0.11 + (random(`${seed}j${i}-${tick}`) - 0.5) * 10;
    pts.push([fx * (1 - u) + nx * off, fy * (1 - u) + ny * off]);
  }
  const n = Math.max(2, Math.ceil(fall * (N + 1)));
  const line = (a: Array<[number, number]>) => 'M' + a.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('L');
  const branches = [3, 5, 6, 8, 10].filter((i) => i < n - 1).map((i, bi) => {
    const side = bi % 2 ? 1 : -1;
    const L = len * (0.14 + 0.16 * random(`${seed}b${i}`));
    const base = Math.atan2(-fy, -fx) + side * (0.5 + 0.4 * random(`${seed}ba${i}`));
    const a: Array<[number, number]> = [pts[i]];
    for (let k = 1; k <= 5; k++) {
      const an = base + (random(`${seed}bk${i}${k}`) - 0.5) * 0.9;
      const q = a[k - 1];
      a.push([q[0] + (Math.cos(an) * L) / 5, q[1] + (Math.sin(an) * L) / 5]);
    }
    return a;
  });
  // cuerpo que se adelgaza hacia la punta: tramos con grosor decreciente
  const trunk = (k: number, c: string, o = 1) =>
    pts.slice(0, n - 1).map((p, i) => (
      <path key={i} d={line([p, pts[i + 1]])} stroke={c} strokeWidth={w * k * (1 - (0.55 * i) / N)} strokeLinecap="round" opacity={o} />
    ));
  return (
    <svg width={2} height={2} style={{position: 'absolute', overflow: 'visible', opacity: op, filter: `drop-shadow(0 0 ${22 * flick}px ${color}) brightness(${flick})`}} fill="none">
      {branches.map((b, i) => (
        <path key={`a${i}`} d={line(b)} stroke={color} strokeWidth={w * 0.55} strokeLinejoin="round" strokeLinecap="round" />
      ))}
      {trunk(2, color, 0.45)}
      {trunk(1.35, '#7f8cff')}
      {branches.map((b, i) => (
        <path key={`b${i}`} d={line(b)} stroke="#fff" strokeWidth={w * 0.18} strokeLinejoin="round" strokeLinecap="round" />
      ))}
      {trunk(0.62, '#fff')}
    </svg>
  );
};

const MeterIcon: React.FC<{kind: 'orb' | 'chip' | 'bolt'; r: number}> = ({kind, r}) =>
  kind === 'chip' ? (
    <g>
      {[-0.5, 0, 0.5].map((k) => (
        <path key={k} d={`M${-r},${k * r}H${r} M${k * r},${-r}V${r}`} stroke="#fff" strokeWidth={r * 0.14} />
      ))}
      <rect x={-r * 0.72} y={-r * 0.72} width={r * 1.44} height={r * 1.44} rx={r * 0.2} fill={neon.orange} />
      <rect x={-r * 0.36} y={-r * 0.36} width={r * 0.72} height={r * 0.72} rx={r * 0.08} fill={neon.amber} />
    </g>
  ) : kind === 'bolt' ? (
    <path d={`M${r * 0.2},${-r} L${-r * 0.62},${r * 0.15} L${-r * 0.05},${r * 0.15} L${-r * 0.2},${r} L${r * 0.62},${-r * 0.2} L${r * 0.08},${-r * 0.2} Z`} fill={neon.amber} stroke="#fff" strokeWidth={r * 0.1} strokeLinejoin="round" />
  ) : (
    <g>
      <circle r={r} fill="#8f8aff" />
      <circle r={r * 0.72} cx={-r * 0.12} cy={-r * 0.12} fill="#c9c5ff" />
      <circle r={r * 0.2} cx={r * 0.25} cy={r * 0.2} fill="#7b74d6" />
    </g>
  );

/** Medidor por pasos: el líquido sube parejo; al pasar cada marca, ícono y cifra golpean. */
export const MeterBody: React.FC<{l: MeterLayer; seed: string}> = ({l, seed}) => {
  const {t, f, fps} = useLocal(l.at);
  const sd = l.stepDur ?? 0.2; // medido: un paso cada ~0.2 s
  const w = l.h * 0.16;
  const gap = (l.h * 0.84) / l.steps;
  const y = (i: number) => l.h - l.h * 0.1 - i * gap;
  const level = interpolate(t, [0, sd * (l.steps + 0.6)], [0, l.steps + 0.35], clamp);
  const n = Math.min(l.steps, Math.floor(t / sd));
  const c = l.color ?? neon.orange;
  const sinceF = f - Math.round(n * sd * fps);
  const size = l.h * 0.2;
  const dots = useMemo(() => dotsPath(w, l.h, 11, (u) => (u - 0.45) * 1.3), [w, l.h]);
  const done = n >= l.steps;
  return (
    <svg width={w} height={l.h} style={{overflow: 'visible', filter: 'drop-shadow(0 14px 18px rgba(0,0,0,0.5))'}}>
      <defs>
        <clipPath id={`mt-${seed}`}>
          <rect x={8} y={8} width={w - 16} height={l.h - 16} rx={w / 2 - 8} />
        </clipPath>
      </defs>
      <rect width={w} height={l.h} rx={w / 2} fill="#2c2a4d" stroke="#fff" strokeWidth={12} />
      <g clipPath={`url(#mt-${seed})`}>
        <rect x={0} y={y(level)} width={w} height={l.h} fill={c} />
        <rect x={0} y={y(level)} width={w} height={10} fill="#ffd2b8" />
        <path d={dots} fill="#5a0c1c" opacity={0.45} />
        <rect x={w * 0.24} y={30} width={9} height={l.h * 0.8} rx={5} fill="#fff" opacity={0.5} />
      </g>
      {new Array(l.steps).fill(0).map((_, i) => {
        const on = n >= i + 1;
        const lf = f - Math.round((i + 1) * sd * fps);
        const s = interpolate(lf, [0, 1, 2, 3, 5], [0.45, 0.86, 1.1, 1.05, 1], clamp);
        const r = Math.min(gap * 0.4, w * 0.5);
        return (
          <g key={i}>
            <path d={`M${w + 22},${y(i + 1)}h${w * 0.42}`} stroke={on ? neon.lime : '#5a5a72'} strokeWidth={9} strokeLinecap="round" />
            <g transform={`translate(${w * 1.55 + r + 22},${y(i + 1)})`}>
              {on ? (
                <g transform={`scale(${s})`}>
                  <MeterIcon kind={l.icon ?? 'orb'} r={r} />
                </g>
              ) : (
                <circle r={r * 0.8} fill="none" stroke="#5a5a72" strokeWidth={3} strokeDasharray="7 9" />
              )}
            </g>
          </g>
        );
      })}
      {n > 0 && (
        <g transform={`translate(${w * 2.7 + gap * 0.5},${l.h * 0.52}) scale(${interpolate(sinceF, [0, 4], [1.2, 1], clamp)})`}>
          <text textAnchor="start" dominantBaseline="middle" fontFamily={fonts.jet} fontWeight={800} fontSize={size} letterSpacing={-size * 0.06} fill={done ? neon.lime : '#fff'}>
            {`${l.prefix ?? '×'}${n}`}
          </text>
        </g>
      )}
    </svg>
  );
};

/** Partículas en órbita: rayitas tangentes, más rápidas cerca del centro. */
export const SwirlBody: React.FC<{l: SwirlLayer; seed: string}> = ({l, seed}) => {
  const {t} = useLocal(l.at);
  const r0 = l.r0 ?? 260;
  const r1 = l.r1 ?? 1100;
  const cols = l.colors ?? [neon.orange, neon.amber, '#fff', neon.lime];
  return (
    <svg width={2} height={2} style={{position: 'absolute', overflow: 'visible'}}>
      {new Array(l.count ?? 80).fill(0).map((_, i) => {
        const u = random(`${seed}r${i}`);
        const life = l.infall ? (u + t * 0.35) % 1 : u;
        const r = l.infall ? r1 - (r1 - r0) * life : r0 + (r1 - r0) * u;
        const w = (l.speed ?? 0.35) * 360 * Math.pow(r0 / r, 1.2);
        const a = random(`${seed}a${i}`) * 360 + w * t;
        const len = 26 + random(`${seed}l${i}`) * 90;
        const op = (0.3 + 0.6 * random(`${seed}o${i}`)) * (l.infall ? Math.min(1, life * 6, (1 - life) * 6) : 1);
        return <path key={i} d={`M${r},0 A${r},${r} 0 0,1 ${r * Math.cos(len / r)},${r * Math.sin(len / r)}`} transform={`rotate(${a})`} stroke={cols[i % cols.length]} strokeWidth={2.5 + random(`${seed}w${i}`) * 3} strokeLinecap="round" fill="none" opacity={op} />;
      })}
    </svg>
  );
};

/** Faro: haz que gira; al apuntar hacia la cámara (abajo) destella. */
export const BeamBody: React.FC<{l: BeamLayer; seed: string}> = ({l, seed}) => {
  const {t} = useLocal(l.at);
  const len = l.len ?? 1500;
  const a = (t / (l.period ?? 1.1)) * 360;
  const c = l.color ?? '#dfe4ff';
  const id = `bm-${seed}`;
  const one = (k: number) => {
    const ang = a + k * 180;
    const face = Math.max(0, Math.cos(((ang - 90) * Math.PI) / 180));
    return (
      <g key={k} transform={`rotate(${ang})`} opacity={0.55 + 0.45 * face}>
        <path d={`M0,-16 L${len},${-190 - 90 * face} L${len},${190 + 90 * face} L0,16 Z`} fill={`url(#${id})`} opacity={0.5} />
        <path d={`M0,-10 L${len},${-80 - 60 * face} L${len},${80 + 60 * face} L0,10 Z`} fill={`url(#${id})`} />
        <circle cx={30} r={70 + 90 * face} fill="#fff" opacity={0.35 + 0.5 * face} style={{filter: 'blur(26px)'}} />
      </g>
    );
  };
  return (
    <svg width={2} height={2} style={{position: 'absolute', overflow: 'visible'}}>
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={len} y2="0">
          <stop offset="0" stopColor="#fff" />
          <stop offset="0.35" stopColor={c} stopOpacity="0.75" />
          <stop offset="1" stopColor={c} stopOpacity="0" />
        </linearGradient>
      </defs>
      {(l.double === false ? [0] : [0, 1]).map(one)}
    </svg>
  );
};

/* ------------------------------------------------------------------ luz, profundidad y legibilidad */

/** Puntos que crecen hacia el centro, detrás del sujeto. */
export const HaloBody: React.FC<{l: HaloLayer}> = ({l}) => {
  const d = useMemo(() => dotsPath(l.size, l.size, 24, (u, v) => (1 - Math.hypot(u - 0.5, v - 0.5) * 2) * 0.62), [l.size]);
  return (
    <svg width={l.size} height={l.size} style={{overflow: 'visible'}}>
      <path d={d} fill={l.color ?? neon.lime} opacity={0.5} />
    </svg>
  );
};

export const LightBody: React.FC<{l: LightLayer; seed: string}> = ({l, seed}) => {
  const frame = useCurrentFrame();
  const k = (l.power ?? 0.8) * (l.flicker ? 0.8 + 0.2 * random(`${seed}${Math.floor(frame / 2)}`) : 1);
  const c = l.color ?? '#9fb0ff';
  return <div style={{width: l.size, height: l.size, borderRadius: '50%', opacity: k, background: `radial-gradient(circle, #fff 0%, ${c} 26%, ${c}55 50%, transparent 70%)`}} />;
};

/** Cuadrícula infinita que deriva despacio. */
export const FieldBody: React.FC<{l: FieldLayer; seed: string}> = ({l, seed}) => {
  const {t} = useLocal(l.at);
  const c = l.cell ?? 190;
  const cols = Math.ceil((W * 1.7) / c);
  const rows = Math.ceil((H * 1.5) / c);
  const r = c * 0.3;
  return (
    <svg width={2} height={2} style={{position: 'absolute', overflow: 'visible', opacity: l.opacity ?? 0.22}}>
      <g transform={`rotate(-8) translate(${-(cols * c) / 2 - ((t * 14) % c)},${-(rows * c) / 2 - ((t * 9) % c)})`}>
        {new Array((cols + 1) * (rows + 1)).fill(0).map((_, i) => {
          const x = (i % (cols + 1)) * c;
          const y = Math.floor(i / (cols + 1)) * c;
          // se desvanece hacia las orillas: al alejarse la cámara no se ve dónde termina
          const far = Math.hypot(x / (cols * c) - 0.5, y / (rows * c) - 0.5) * 2;
          const o = (0.45 + 0.55 * random(`${seed}${i}`)) * Math.min(1, Math.max(0, (1 - far) / 0.45));
          if (o <= 0) return null;
          if (l.item === 'ring') return <circle key={i} cx={x} cy={y} r={r} fill="none" stroke="#6f63ff" strokeWidth={r * 0.42} opacity={o} />;
          if (l.item === 'chip') return <rect key={i} x={x - r} y={y - r} width={r * 2} height={r * 2} rx={r * 0.25} fill="#3f51ff" opacity={o} />;
          return <rect key={i} x={x - r * 1.2} y={y - r} width={r * 2.4} height={r * 2} rx={r * 0.35} fill="#7a2a22" opacity={o} />;
        })}
      </g>
    </svg>
  );
};

/** Oscurece solo la franja del titular: los objetos pueden pasar por detrás sin estorbar. */
export const TitleScrim: React.FC = () => (
  <AbsoluteFill style={{pointerEvents: 'none', background: `linear-gradient(${neon.night}e6 0px, ${neon.night}b8 330px, ${neon.night}00 620px)`}} />
);
