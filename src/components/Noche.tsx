import React, {useMemo} from 'react';
import {AbsoluteFill, Easing, Img, interpolate, random, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import type {GlowLayer, MoonLayer, PersonLayer, StarFigureLayer, TownLayer} from '../types';
import {clamp} from '../lib/anim';
import {jumpPoint, layerXY} from '../lib/camera';
import {ARMS, drawPerson, painter, type Mouth, type Pose} from '../lib/reparto';
import {noche} from '../theme';

/* «Códice de noche»: la luz sale de algo de la época; línea continua = evidencia, punteada = mito o suposición. */

const full: React.CSSProperties = {position: 'absolute', left: 0, top: 0, overflow: 'visible', pointerEvents: 'none'};
const seedOf = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7);

/** Cielo de noche con estrellas que titilan. */
export const NightSky: React.FC<{seed: string; top?: string; mid?: string; bottom?: string; stars?: number}> = ({
  seed,
  top = '#0b081a',
  mid = '#2c1d58',
  bottom = '#4a2560',
  stars = 150,
}) => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  return (
    <AbsoluteFill style={{background: `linear-gradient(${top}, ${mid} 50%, ${bottom} 80%)`}}>
      <svg width="100%" height="100%" viewBox="0 0 1080 1920">
        {Array.from({length: stars}, (_, i) => {
          const r = 0.8 + random(`${seed}r${i}`) ** 3 * 2.6;
          const tw = 0.7 + 0.3 * Math.sin(t * (1 + random(`${seed}v${i}`) * 2) + i);
          return <circle key={i} cx={random(`${seed}x${i}`) * 1080} cy={random(`${seed}y${i}`) * 1150} r={r} fill="#fff3d6" opacity={(0.25 + random(`${seed}o${i}`) * 0.6) * tw} />;
        })}
      </svg>
    </AbsoluteFill>
  );
};

/** Puntos que crecen hacia la orilla de abajo a la derecha. */
function discDots(R: number) {
  let d = '';
  for (let j = 0, b = -R; b <= R; b += 14, j++) {
    for (let a = -R + (j % 2) * 8; a <= R; a += 16) {
      const q = Math.hypot(a, b);
      if (q >= R - 5) continue;
      const r = 7 * Math.max(0, ((a * 0.8 + b * 0.6) / R) * 0.75 + (q / R) * 0.5 - 0.42);
      if (r > 0.9) d += `M${(a - r).toFixed(1)},${b.toFixed(1)}a${r.toFixed(1)},${r.toFixed(1)} 0 1 0 ${(2 * r).toFixed(1)},0a${r.toFixed(1)},${r.toFixed(1)} 0 1 0 ${(-2 * r).toFixed(1)},0`;
    }
  }
  return d;
}

/** Luna o Sol con halo. `dimAt` le baja el brillo; `markSrc` es la mancha (el conejo) que aparece en `markAt`. */
export const MoonBody: React.FC<{l: MoonLayer; seed: string}> = ({l, seed}) => {
  const {fps} = useVideoConfig();
  const t = useCurrentFrame() / fps;
  const R = l.size / 2;
  const dots = useMemo(() => discDots(R), [R]);
  const dim = l.dimAt === undefined ? 0 : interpolate(t, [l.dimAt, l.dimAt + 0.7], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  const mark = l.markAt === undefined ? 1 : interpolate(t, [l.markAt, l.markAt + 0.5], [0, 1], clamp);
  const hit = l.dimAt === undefined ? 0 : interpolate(t, [l.dimAt - 0.02, l.dimAt, l.dimAt + 0.45], [0, 1, 0], clamp);
  const sun = l.kind === 'sun';
  const bright = l.bright ?? 0;
  const halo = (0.5 + bright * 0.45) * (1 - dim * 0.55) + 0.05 * Math.sin(t * 2.2);
  const id = `moon-${seed}`;
  return (
    <svg width={l.size} height={l.size} viewBox={`${-R} ${-R} ${l.size} ${l.size}`} style={{overflow: 'visible'}}>
      <defs>
        <radialGradient id={id} cx="0.4" cy="0.35" r="0.75">
          <stop offset="0" stopColor={sun ? '#fffbe0' : '#fff0bd'} />
          <stop offset="0.55" stopColor={sun ? '#ffc93f' : '#ffd27d'} />
          <stop offset="1" stopColor={sun ? '#f2642c' : '#f09a45'} />
        </radialGradient>
        <radialGradient id={`${id}-h`}>
          <stop offset="0.5" stopColor={sun ? '#ff9a3a' : '#ffb84d'} stopOpacity="0.95" />
          <stop offset="0.68" stopColor={sun ? '#ff7a30' : '#ffa03d'} stopOpacity="0.4" />
          <stop offset="1" stopColor="#ff8a3a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle r={R * (1.42 + bright * 0.4 + hit * 0.5)} fill={`url(#${id}-h)`} opacity={halo} />
      {(sun || bright > 0) && (
        <g transform={`rotate(${t * 7})`} opacity={(1 - dim) * 0.9}>
          {Array.from({length: 16}, (_, i) => (
            <path key={i} transform={`rotate(${i * 22.5})`} d={`M${-R * 0.055},${-R * 1.09}L0,${-R * (i % 2 ? 1.2 : 1.32)}L${R * 0.055},${-R * 1.09}Z`} fill={sun ? '#ffb02e' : '#ffe3a0'} />
          ))}
        </g>
      )}
      <circle r={R} fill={`url(#${id})`} />
      {!sun &&
        ([[-0.72, -0.3, 0.075], [-0.6, 0.4, 0.05], [0.66, -0.5, 0.064], [0.78, 0.08, 0.1]] as const).map(([x, y, r]) => (
          <ellipse key={x} cx={x * R} cy={y * R} rx={r * R} ry={r * R * 0.8} fill="#e8964a" opacity={0.55} />
        ))}
      <path d={dots} fill={sun ? '#d9481c' : '#c4632c'} opacity={0.6} />
      <circle r={R} fill="#3a2a6b" opacity={dim * 0.3} />
      {l.markSrc && mark > 0 && (
        <image href={staticFile(l.markSrc)} x={-R * 0.72} y={-R * 0.74} width={R * 1.44} height={R * 1.44} opacity={mark * 0.9} />
      )}
      {hit > 0 && <circle r={R} fill="#fffbe8" opacity={hit * 0.85} />}
    </svg>
  );
};

/** Personaje del reparto. x = centro, y = pies. */
export const Person: React.FC<{l: PersonLayer; seed: string}> = ({l, seed}) => {
  const {fps} = useVideoConfig();
  const frame = useCurrentFrame();
  const t = frame / fps;
  const keys = [{t: 0, armL: 'down', armR: 'down', look: [0, 0], mouth: 'smile', tilt: 0} as const, ...(l.poses ?? [])];
  // cada pose hereda lo que no define de la anterior
  let prev = {armL: 'down', armR: 'down', look: [0, 0] as readonly [number, number], mouth: 'smile' as Mouth, tilt: 0, t: 0} as Required<NonNullable<PersonLayer['poses']>[number]>;
  let cur = prev;
  for (const k of keys) {
    if (k.t > t) break;
    prev = cur;
    cur = {...cur, ...k} as typeof cur;
  }
  if (cur.t === 0) prev = cur;
  const e = interpolate(t - cur.t, [0, 0.38], [0, 1], {...clamp, easing: Easing.out(Easing.back(1.6))});
  const mixN = (a: number, b: number) => a + (b - a) * e;
  const arm = (a: keyof typeof ARMS, b: keyof typeof ARMS, s: number) => {
    const A = ARMS[a](s);
    return ARMS[b](s).map((p, i) => [mixN(A[i][0], p[0]), mixN(A[i][1], p[1])] as [number, number]);
  };
  const pt = (a: string, b: string) => Math.min(1, Math.max(0, mixN(a === 'up' ? 1 : 0, b === 'up' ? 1 : 0)));
  const sd = seedOf(seed) % 40;
  const talking = l.talk?.some(([a, b]) => t >= a && t <= b);
  const mouth: Mouth = talking ? (['o', 'smile', 'calm', 'smile'] as const)[Math.floor((frame + sd) / 3) % 4] : cur.mouth;
  const pose: Pose = {
    armL: arm(prev.armL, cur.armL, -1),
    armR: arm(prev.armR, cur.armR, 1),
    pointL: pt(prev.armL, cur.armL),
    pointR: pt(prev.armR, cur.armR),
    look: [mixN(prev.look[0], cur.look[0]), mixN(prev.look[1], cur.look[1])],
    mouth,
    blink: (frame + sd * 3) % 96 < 4,
    tilt: mixN(prev.tilt, cur.tilt) + Math.sin(t * 1.7 + sd) * 1.1 + (talking ? Math.sin(t * 9) * 0.9 : 0),
  };
  // caminar de títere: brinquitos y balanceo mientras su `path` lo mueve
  const speed = l.path ? Math.abs(layerXY(l, t + 0.05)[0] - layerXY(l, t - 0.05)[0]) * 10 : 0;
  const step = Math.min(1, speed / 220);
  const hop = Math.abs(Math.sin(t * 9.5)) * 26 * step;
  pose.tilt += Math.sin(t * 9.5) * 3 * step;
  const html = drawPerson(l.who, `p${seed}`.replace(/[^\w-]/g, ''), pose, {kid: l.kid, tone: l.tone, breathe: Math.sin(t * 2.4 + sd)});
  const s = l.scale ?? 0.76;
  return (
    <svg width={1} height={1} style={{...full}}>
      <g transform={`translate(0,${-hop}) rotate(${Math.sin(t * 9.5) * 2.6 * step}) scale(${l.flip ? -s : s},${s})`} dangerouslySetInnerHTML={{__html: html}} />
    </svg>
  );
};

/** Escenario mexica: templo doble al fondo, casas de adobe, magueyes y suelo. Ocupa todo el lienzo. */
export const Town: React.FC<{l: TownLayer; seed: string}> = ({l, seed}) => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  const g = l.ground ?? 1390;
  const html = useMemo(() => {
    const p = painter(`t${seed}`.replace(/[^\w-]/g, ''));
    const B = (d: string, c: string) => p(d, c, {step: 15});
    const tx = l.templeX ?? 860;
    const on = (k: 'temple' | 'houses' | 'ground' | 'plants') => !l.parts || l.parts.includes(k);
    let z = '';
    if (l.temple !== false && on('temple')) {
      ([[0, 330, 70], [34, 262, 66], [68, 194, 62]] as const).forEach(([dy, hw, h], i) => {
        const y = g - 60 - dy * 2;
        z += B(`M${tx - hw},${y}L${tx - hw + 22},${y - h}H${tx + hw - 22}L${tx + hw},${y}Z`, ['#3b2a78', '#46318a', '#523a9a'][i]);
      });
      z += B(`M${tx - 60},${g - 60}L${tx - 42},${g - 258}H${tx + 42}L${tx + 60},${g - 60}Z`, '#6a4fb8');
      for (let i = 0; i < 8; i++) z += `<path d="M${tx - 59 + i * 2.2},${g - 78 - i * 24}H${tx + 59 - i * 2.2}" stroke="#3b2a78" stroke-width="4"/>`;
      for (const [x, c] of [[tx - 90, '#2fa8a0'], [tx + 32, '#c8324f']] as const) {
        z += B(`M${x},${g - 256}V${g - 318}H${x + 82}V${g - 256}Z`, '#46318a') + `<path d="M${x + 26},${g - 256}V${g - 300}H${x + 56}V${g - 256}Z" fill="#ffb84d"/>`;
        z += B(`M${x - 8},${g - 316}L${x + 8},${g - 378}H${x + 74}L${x + 90},${g - 316}Z`, c) + [21, 41, 61].map((k) => `<circle cx="${x + k}" cy="${g - 344}" r="7" fill="#f3e6cc"/>`).join('');
      }
    }
    const houses: Array<readonly [number, number, number, string]> = [[-60, 250, 190, '#3a2f86'], [170, 190, 130, '#5a3a8f'], [930, 210, 120, '#4a3390'], [420, 170, 100, '#43308a']];
    if (l.wide) houses.push([-560, 230, 150, '#4a3390'], [-290, 180, 210, '#43308a'], [-820, 200, 180, '#3a2f86'], [1190, 240, 200, '#3a2f86'], [1470, 180, 140, '#5a3a8f'], [1700, 230, 170, '#43308a']);
    for (const [x, w, h, c] of on('houses') ? houses : []) {
      const y = g + 10;
      const door = `M${x + w * 0.36},${y}V${y - h * 0.62}H${x + w * 0.64}V${y}Z`;
      z += B(`M${x},${y}V${y - h}H${x + w}V${y}Z`, c) + p(`M${x - 12},${y - h}V${y - h - 24}H${x + w + 12}V${y - h}Z`, '#7a63b8', {ht: false});
      z += `<path d="${door}" fill="#ffae45" opacity="0.35" stroke="#ffae45" stroke-width="26" stroke-linejoin="round"/><path d="${door}" fill="#ffb84d"/>`;
    }
    if (on('ground') && l.wide) z += `<path d="M-1600,${g}H-19V2600H-1600ZM1099,${g + 2}H2700V2600H1099Z" fill="#1c1438"/><path d="M-1600,${g}L-20,${g + 2}M1100,${g + 4}H2700" stroke="#7a63c9" stroke-width="6"/>`;
    if (on('ground')) z += `<path d="M-20,${g + 2}C250,${g - 14} 820,${g - 6} 1100,${g + 4}V2300H-20Z" fill="#1c1438"/><path d="M-20,${g + 2}C250,${g - 14} 820,${g - 6} 1100,${g + 4}" stroke="#7a63c9" stroke-width="6" fill="none"/>`;
    const plants: Array<readonly [number, number, number]> = [[75, g + 120, 150], [985, g + 140, 170]];
    if (l.wide) plants.push([-380, g + 150, 180], [-760, g + 110, 140], [1420, g + 120, 150], [1800, g + 150, 180]);
    for (const [x, y, k] of on('plants') ? plants : []) {
      for (const i of [-4, 4, -3, 3, -2, 2, -1, 1, 0]) {
        const a = i * 0.3;
        const L = k * (1 - 0.012 * i * i);
        const q = (u: number, v: number) => `${(x + u).toFixed(1)},${(y + v).toFixed(1)}`;
        const nx = Math.cos(a) * k * 0.09;
        const ny = Math.sin(a) * k * 0.09;
        const hx = Math.sin(a * 0.7) * L * 0.5;
        const hy = -Math.cos(a * 0.7) * L * 0.5;
        const tip = q(Math.sin(a) * L, -Math.cos(a) * L);
        z += p(`M${q(-nx, -ny)}Q${q(hx - nx * 1.4, hy - ny * 1.4)} ${tip}Q${q(hx + nx * 1.4, hy + ny * 1.4)} ${q(nx, ny)}Z`, i % 2 ? '#23797a' : '#2f9a93');
      }
    }
    return z;
  }, [g, l.temple, l.templeX, l.wide, l.parts, seed]);
  return (
    <svg width={1080} height={1920} style={{...full, zIndex: l.z ?? 2}}>
      <g dangerouslySetInnerHTML={{__html: html}} />
      {/* chispas de los fogones */}
      {Array.from({length: l.parts && !l.parts.includes('houses') ? 0 : 26}, (_, i) => {
        const p = (t * (0.08 + random(`${seed}s${i}`) * 0.1) + random(`${seed}p${i}`)) % 1;
        const x = random(`${seed}c${i}`) * 1080 + Math.sin(t + i) * 14;
        return <circle key={i} cx={x} cy={g + 40 - p * 420} r={1.4 + random(`${seed}z${i}`) * 2} fill="#ffcf7d" opacity={0.85 * Math.sin(p * Math.PI)} />;
      })}
    </svg>
  );
};

const RABBIT: Array<[number, number]> = [
  [162, -10], [138, -40], [124, -52], [48, -118], [88, -50], [12, -90], [70, -28], [0, -32], [-64, -18], [-108, 18], [-130, 4],
  [-122, 38], [-102, 70], [-162, 114], [-130, 120], [-38, 64], [32, 54], [104, 88], [148, 104], [126, 70], [110, 32], [138, 12],
];
/** Conejo de estrellas en línea punteada: lo que cuenta el mito. Se arma, salta por un arco y llega a `to`. */
export const StarFigure: React.FC<{l: StarFigureLayer; start: number}> = ({l, start}) => {
  const {fps} = useVideoConfig();
  const t = (useCurrentFrame() - start) / fps;
  if (t < 0) return null;
  const build = interpolate(t, [0, 0.9], [0, 1], clamp);
  const jumpAt = l.jumpAt === undefined ? Infinity : l.jumpAt - start / fps;
  const jd = l.jumpDur ?? 1;
  const j = interpolate(t, [jumpAt === Infinity ? 1e6 : jumpAt, jumpAt === Infinity ? 1e6 + 1 : jumpAt + jd], [0, 1], {...clamp, easing: Easing.in(Easing.quad)});
  if (j >= 1) return null;
  const at = (k: number) => jumpPoint(l, k);
  const [x, y] = at(j);
  const crouch = jumpAt === Infinity ? 0 : interpolate(t, [jumpAt - 0.35, jumpAt - 0.08, jumpAt + 0.05], [0, 1, 0], clamp);
  const s = (l.size ?? 1) * (1 - j * 0.62);
  const rot = interpolate(j, [0, 0.4, 1], [0, -34, -12]);
  const d = `M${RABBIT.map((p) => p.join(',')).join('L')}Z`;
  const n = Math.ceil(build * RABBIT.length);
  const trail = j > 0 ? `M${Array.from({length: 24}, (_, i) => at((j * i) / 23).map((v) => v.toFixed(1)).join(',')).join('L')}` : '';
  return (
    <svg width={1080} height={1920} style={{...full, zIndex: l.z ?? 40, filter: 'drop-shadow(0 0 9px rgba(255,176,46,0.85))'}}>
      {trail && <path d={trail} fill="none" stroke={noche.cempasuchil} strokeWidth={6} strokeLinecap="round" strokeDasharray="0.1 20" />}
      <g transform={`translate(${x},${y + crouch * 14 * s}) rotate(${rot}) scale(${s * (1 + crouch * 0.05)},${s * (1 - crouch * 0.12)})`}>
        <path d={d} fill={noche.cempasuchil} opacity={0.1 * build} />
        <path d={d} fill="none" stroke={noche.cempasuchil} strokeWidth={5} strokeLinecap="round" strokeDasharray="0.1 12" opacity={build} />
        {RABBIT.slice(0, n).map((p, i) => (
          <circle key={i} cx={p[0]} cy={p[1]} r={(i % 3 ? 5 : 8) * (0.85 + 0.15 * Math.sin(t * 6 + i))} fill="#fff0cc" />
        ))}
        {build > 0.6 && <circle cx={128} cy={-16} r={6} fill={noche.grana} />}
      </g>
    </svg>
  );
};

/** Pieza real encendida (calca de códice, fósil o grabado): PNG con transparencia y halo que respira. */
export const GlowBody: React.FC<{l: GlowLayer}> = ({l}) => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  const on = interpolate(t - (l.at ?? 0), [0, 0.8], [0, 1], clamp);
  const base: React.CSSProperties = {position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain'};
  return (
    <>
      <div style={{position: 'absolute', inset: '-22%', borderRadius: '50%', background: `radial-gradient(circle, ${l.halo ?? noche.turquesa}66, ${l.halo ?? noche.turquesa}22 48%, transparent 70%)`, opacity: on}} />
      <Img src={staticFile(l.src)} style={{...base, filter: 'blur(22px) saturate(1.6)', opacity: on * (0.7 + 0.12 * Math.sin(t * 2.3))}} />
      <Img src={staticFile(l.src)} style={{...base, filter: `brightness(${0.35 + 0.65 * on})`}} />
    </>
  );
};
