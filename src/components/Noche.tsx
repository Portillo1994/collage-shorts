import React, {useContext, useMemo} from 'react';
import {AbsoluteFill, Easing, Img, interpolate, random, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import type {Background, GlowLayer, GodLayer, MoonLayer, NochePersonLayer as PersonLayer, NocheTownLayer as TownLayer, StarFigureLayer} from '../types';
import {clamp} from '../lib/anim';
import {SkyShift, jumpPoint, keyed, layerXY} from '../lib/camera';
import {ARMS, drawPerson, limb, mix, painter, type Mouth, type Pose} from '../lib/reparto';
import {noche} from '../theme';

/* «Códice de noche»: la luz sale de algo de la época; línea continua = evidencia, punteada = mito o suposición. */

const full: React.CSSProperties = {position: 'absolute', left: 0, top: 0, overflow: 'visible', pointerEvents: 'none'};
const seedOf = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7);

/** Cielo de noche con estrellas que titilan. */
type Mood = NonNullable<Extract<Background, {type: 'night'}>['mood']>;
export const NightSky: React.FC<{seed: string; top?: string; mid?: string; bottom?: string; stars?: number; mood?: Mood}> = ({
  seed,
  top = '#0b081a',
  mid = '#2c1d58',
  bottom = '#4a2560',
  stars = 150,
  mood,
}) => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  const shift = useContext(SkyShift);
  let light = 1;
  if (mood?.length) {
    let i = 0;
    while (i < mood.length - 1 && t > mood[i + 1].t) i++;
    const a = mood[i];
    const b = mood[Math.min(i + 1, mood.length - 1)];
    const k = b.t > a.t ? interpolate(t, [a.t, b.t], [0, 1], {...clamp, easing: Easing.inOut(Easing.sin)}) : 0;
    [top, mid, bottom] = [mix(a.top, b.top, k), mix(a.mid, b.mid, k), mix(a.bottom, b.bottom, k)];
    light = (a.starlight ?? 1) * (1 - k) + (b.starlight ?? 1) * k;
  }
  return (
    <AbsoluteFill style={{background: `linear-gradient(${top}, ${mid} 50%, ${bottom} 80%)`}}>
      <svg width="100%" height="100%" viewBox="0 0 1080 1920">
        {Array.from({length: stars}, (_, i) => {
          const r = 0.8 + random(`${seed}r${i}`) ** 3 * 2.6;
          const tw = 0.7 + 0.3 * Math.sin(t * (1 + random(`${seed}v${i}`) * 2) + i);
          return <circle key={i} cx={shift ? ((((random(`${seed}x${i}`) * 1080 + shift + 90) % 1260) + 1260) % 1260) - 90 : random(`${seed}x${i}`) * 1080} cy={random(`${seed}y${i}`) * 1150} r={r} fill="#fff3d6" opacity={(0.25 + random(`${seed}o${i}`) * 0.6) * tw * light} />;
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
  const hitAt = l.hitAt ?? l.dimAt;
  const markAt = l.markAt ?? l.hitAt;
  const story = l.hitAt !== undefined;
  // en el relato la marca nace del golpe: chica y girada, y crece hasta su lugar cuando la cara se borra
  const mark = markAt === undefined ? 1 : interpolate(t, [markAt, markAt + (story ? 0.04 : 0.5)], [0, 1], clamp);
  const grow = story ? interpolate(t, [markAt! + 0.48, markAt! + 0.88], [0, 1], {...clamp, easing: Easing.out(Easing.back(2.2))}) : 1;
  const since = story ? t - l.hitAt! : -1;
  const blow = since >= 0 ? Math.exp(-since * 6.5) * Math.cos(since * 21) : 0;
  const lit = Math.max(0, ...(l.markGlow ?? []).map((p) => interpolate(t, [p, p + 0.18, p + 1.1], [0, 1, 0], {...clamp, easing: Easing.inOut(Easing.sin)})));
  const hit = hitAt === undefined ? 0 : interpolate(t, [hitAt - 0.02, hitAt, hitAt + 0.45], [0, 1, 0], clamp);
  const sun = l.kind === 'sun';
  const bright = l.bright ?? 0;
  // en el relato brilla casi blanca; al perder brillo queda como la Luna de hoy
  const white = l.hitAt === undefined || sun ? 0 : bright * (1 - dim);
  const pulse = Math.max(0, ...(l.pulse ?? []).map((p) => interpolate(t, [p, p + 0.35, p + 1.2], [0, 1, 0], {...clamp, easing: Easing.inOut(Easing.sin)})));
  const halo = (0.5 + bright * 0.45) * (1 - dim * 0.55) + 0.05 * Math.sin(t * 2.2);
  const id = `moon-${seed}`;
  return (
    <svg width={l.size} height={l.size} viewBox={`${-R} ${-R} ${l.size} ${l.size}`} style={{overflow: 'visible', transform: pulse || blow ? `translate(${(R * 0.17 * blow).toFixed(2)}px, ${(R * 0.05 * blow).toFixed(2)}px) scale(${(1 + pulse * 0.07 - blow * 0.11).toFixed(4)}, ${(1 + pulse * 0.07 + blow * 0.07).toFixed(4)})` : undefined}}>
      <defs>
        <radialGradient id={id} cx="0.4" cy="0.35" r="0.75">
          <stop offset="0" stopColor={sun ? '#fffbe0' : mix('#fff0bd', '#ffffff', white)} />
          <stop offset="0.55" stopColor={sun ? '#ffc93f' : mix('#ffd27d', '#fff8e4', white)} />
          <stop offset="1" stopColor={sun ? '#f2642c' : mix('#f09a45', '#ffdf92', white)} />
        </radialGradient>
        <radialGradient id={`${id}-h`}>
          <stop offset="0.5" stopColor={sun ? '#ff9a3a' : '#ffb84d'} stopOpacity="0.95" />
          <stop offset="0.68" stopColor={sun ? '#ff7a30' : '#ffa03d'} stopOpacity="0.4" />
          <stop offset="1" stopColor="#ff8a3a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle r={R * (1.42 + bright * 0.4 * (l.hitAt === undefined ? 1 : 1 - dim) + hit * 0.5 + pulse * 0.45)} fill={`url(#${id}-h)`} opacity={halo} />
      {(sun || bright > 0) && (
        <g transform={`rotate(${t * 7}) scale(${(1 + pulse * 0.12) * (l.hitAt === undefined ? 1 : 1 - dim * 0.25)})`} opacity={(1 - dim) * 0.9}>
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
      <path d={dots} fill={sun ? '#d9481c' : '#c4632c'} opacity={0.6 - white * 0.3} />
      <circle r={R} fill="#3a2a6b" opacity={dim * (l.hitAt === undefined ? 0.3 : 0)} />
      {l.face && <SkyFace R={R} t={t} keys={l.face} sun={sun} gone={hitAt === undefined ? 0 : interpolate(t, [hitAt + 0.52, hitAt + 0.72], [0, 1], clamp)} ouch={since >= 0} />}
      {l.markSrc && mark > 0 && (
        <g transform={`translate(${(-R * 0.36 * (1 - grow)).toFixed(2)},${(R * 0.12 * (1 - grow)).toFixed(2)}) rotate(${((1 - grow) * -35).toFixed(2)}) scale(${(0.5 + 0.5 * grow + lit * 0.08).toFixed(4)})`} style={lit > 0 ? {filter: `brightness(${1 - lit * 0.25}) saturate(${1 + lit * 0.4}) drop-shadow(0 0 ${lit * R * 0.09}px #fff3c4)`} : undefined}>
          <image href={staticFile(l.markSrc)} x={-R * 0.72} y={-R * 0.74} width={R * 1.44} height={R * 1.44} opacity={mark * 0.9} />
        </g>
      )}
      {hit > 0 && <circle r={R} fill={story ? '#ffb45a' : '#fffbe8'} opacity={hit * (story ? 0.3 : 0.85)} />}
      {since >= 0 && since < 0.7 && (
        <g>
          <circle r={R * (0.55 + 1.15 * Easing.out(Easing.cubic)(since / 0.7))} fill="none" stroke="#ffcf7a" strokeWidth={R * 0.09 * (1 - since / 0.7)} opacity={1 - since / 0.7} />
          {Array.from({length: 14}, (_, i) => {
            const a = ((i + random(`g${i}`) * 0.7) / 14) * Math.PI * 2;
            const q = Easing.out(Easing.cubic)(since / 0.7);
            const d = R * (0.45 + (0.95 + random(`h${i}`) * 0.7) * q);
            return <circle key={i} cx={Math.cos(a) * d} cy={Math.sin(a) * d + R * 0.35 * q * q} r={R * (0.045 + random(`j${i}`) * 0.045) * (1 - q * 0.6)} fill={i % 3 ? '#ff8a2e' : '#e0355f'} opacity={1 - (since / 0.7) ** 3} />;
          })}
        </g>
      )}
    </svg>
  );
};

/** Cara del Sol o la Luna cuando son personajes del relato (mismos ojos que el reparto). */
const SkyFace: React.FC<{R: number; t: number; keys: NonNullable<MoonLayer['face']>; sun: boolean; gone: number; ouch?: boolean}> = ({R, t, keys, sun, gone, ouch}) => {
  if (gone >= 1) return null;
  let a = {look: [0, 0] as [number, number], mouth: 'smile' as Mouth, t: 0};
  let b = a;
  for (const k of keys) {
    if (k.t > t) break;
    a = b;
    b = {...b, ...k};
  }
  const e = interpolate(t - b.t, [0, 0.25], [0, 1], clamp);
  const [lx, ly] = [0, 1].map((i) => a.look[i] + (b.look[i] - a.look[i]) * e);
  const line = sun ? '#a8351a' : '#8a5a3c';
  const blink = (t * 30 + (sun ? 40 : 30)) % 104 < 4;
  const r = R * 0.17;
  return (
    <g opacity={1 - gone}>
      {[-1, 1].map((s) => (
        <g key={s} transform={`translate(${s * R * 0.3},${-R * 0.06})`}>
          <circle cx={s * R * 0.2} cy={R * 0.27} r={R * 0.12} fill="#ff5a3c" opacity={0.28} />
          {ouch ? (
            <path d={`M${-s * -r * 0.8},${-r * 0.75}L${-s * r * 0.75},0L${s * r * 0.8},${r * 0.75}`} transform={`translate(${s * R * 0.1},0)`} fill="none" stroke="#3a1420" strokeWidth={R * 0.055} strokeLinecap="round" strokeLinejoin="round" />
          ) : blink ? (
            <path d={`M${-r},0Q0,${r * 0.6} ${r},0`} fill="none" stroke="#1b1226" strokeWidth={R * 0.035} strokeLinecap="round" />
          ) : (
            <>
              <circle r={r} fill="#fffaf2" stroke={line} strokeWidth={R * 0.018} />
              <circle cx={lx * r * 0.38} cy={ly * r * 0.38} r={r * 0.6} fill="#3b2a6b" />
              <circle cx={lx * r * 0.42} cy={ly * r * 0.42} r={r * 0.36} fill="#120a22" />
              <circle cx={lx * r * 0.38 - r * 0.2} cy={ly * r * 0.38 - r * 0.22} r={r * 0.18} fill="#fff" />
            </>
          )}
        </g>
      ))}
      {ouch ? (
        <path d={`M${-R * 0.2},${R * 0.44}Q${-R * 0.13},${R * 0.32} ${-R * 0.06},${R * 0.42}T${R * 0.08},${R * 0.42}T${R * 0.22},${R * 0.4}`} fill="none" stroke="#5a1420" strokeWidth={R * 0.045} strokeLinecap="round" />
      ) : b.mouth === 'o' ? (
        <ellipse cy={R * 0.34} rx={R * 0.085} ry={R * 0.11} fill="#5a1420" />
      ) : (
        <path d={`M${-R * 0.17},${R * 0.27}Q0,${R * 0.45} ${R * 0.17},${R * 0.27}`} fill="none" stroke="#5a1420" strokeWidth={R * 0.04} strokeLinecap="round" />
      )}
    </g>
  );
};

/** Personaje del reparto. x = centro, y = pies. */
export const Person: React.FC<{l: PersonLayer; seed: string}> = ({l, seed}) => {
  const {fps} = useVideoConfig();
  const frame = useCurrentFrame();
  const t = frame / fps;
  const keys = [{t: 0, armL: 'down', armR: 'down', look: [0, 0], mouth: 'smile', tilt: 0} as const, ...(l.poses ?? [])];
  // cada pose hereda lo que no define de la anterior
  let prev = {armL: 'down', armR: 'down', look: [0, 0] as readonly [number, number], mouth: 'smile' as Mouth, tilt: 0, t: 0, back: l.back ?? false} as Required<NonNullable<PersonLayer['poses']>[number]>;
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
  const pt = (a: string, b: string) => Math.min(1, Math.max(0, mixN(/^(up|point)/.test(a) ? 1 : 0, /^(up|point)/.test(b) ? 1 : 0)));
  const sd = seedOf(seed) % 40;
  const talking = l.talk?.some(([a, b]) => t >= a && t <= b);
  const mouth: Mouth = talking ? (['o', 'smile', 'calm', 'smile'] as const)[Math.floor((frame + sd) / 3) % 4] : cur.mouth;
  const front = (a: string, b: string) => /^(chin|chest)$/.test(e > 0.45 ? b : a);
  const moved = cur.armL !== prev.armL || cur.armR !== prev.armR;
  const since = t - cur.t;
  const next = l.poses?.find((k) => k.t > t && (k.armL || k.armR));
  const until = next ? next.t - t : 99;
  const pose: Pose = {
    back: cur.back ?? l.back,
    frontL: front(prev.armL, cur.armL),
    frontR: front(prev.armR, cur.armR),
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
  pose.step = Math.sin(t * 9.5) * step;
  // cuerpo vivo: cambia el peso de pierna, se inclina hacia donde mira o estira el brazo, toma impulso y cae
  const calm = (1 - step) * (/hold/.test(cur.armL + cur.armR) ? 0.35 : 1);
  const pull = (L: string, R: string) => (/^(point|reach)/.test(R) ? 1 : 0) * (R === 'reach' ? 5 : 2.2) - (/^(point|reach)/.test(L) ? 1 : 0) * (L === 'reach' ? 5 : 2.2);
  const lean = (Math.sin(t * 0.85 + sd) * 0.8 + pose.look[0] * 1.3 + mixN(pull(prev.armL, prev.armR), pull(cur.armL, cur.armR))) * calm;
  const dip = until < 0.14 ? 0.022 * Math.sin((1 - until / 0.14) * (Math.PI / 2)) : moved && cur.t > 0 ? 0.024 * Math.cos(since * 17) * Math.exp(-since * 9) : 0;
  const html = drawPerson(l.who, `p${seed}`.replace(/[^\w-]/g, ''), pose, {kid: l.kid, tone: l.tone, light: l.light, glow: l.glow, breathe: Math.sin(t * 2.4 + sd)});
  const s = l.scale ?? 0.76;
  return (
    <svg width={1} height={1} style={{...full}}>
      <g transform={`translate(0,${-hop}) rotate(${Math.sin(t * 9.5) * 2.6 * step + lean * (l.flip ? -1 : 1)}) scale(${(l.flip ? -s : s) * (1 + dip * calm * 0.6)},${s * (1 - dip * calm)})`} dangerouslySetInnerHTML={{__html: html}} />
    </svg>
  );
};

/** Escenario mexica: templo doble al fondo, casas de adobe, magueyes y suelo. Ocupa todo el lienzo. */
type Draw = (d: string, c: string) => string;
/** Casas de un barrio de hoy, de noche: azotea, ventanas cuadradas, tinaco, antena y cables de luz. */
function modernHouses(B: Draw, p: ReturnType<typeof painter>, houses: Array<readonly [number, number, number, string]>, g: number) {
  const tones = ['#3f3f86', '#6a3a7c', '#2f5a86', '#7a3f62'];
  const y = g + 10;
  let z = '';
  [...houses].sort((a, b) => a[0] - b[0]).forEach(([x, w, h0], i) => {
    const h = h0 + 50;
    const top = y - h;
    if (i % 2 === 0) {
      const a = x + w * 0.64;
      z += `<path d="M${a - 24},${top - 14}V${top - 34}M${a + 24},${top - 14}V${top - 34}" stroke="#2a1a4a" stroke-width="6"/>` + p(`M${a - 32},${top - 34}V${top - 84}Q${a},${top - 106} ${a + 32},${top - 84}V${top - 34}Z`, '#4a4468');
    } else z += `<path d="M${x + 34},${top - 14}V${top - 92}M${x + 12},${top - 84}H${x + 56}M${x + 18},${top - 66}H${x + 50}" stroke="#8a78c8" stroke-width="4"/>`;
    z += B(`M${x},${y}V${top}H${x + w}V${y}Z`, tones[i % 4]) + p(`M${x - 6},${top}V${top - 16}H${x + w + 6}V${top}Z`, mix(tones[i % 4], '#ffffff', 0.25), {ht: false});
    const s = Math.min(46, w * 0.24);
    for (let row = 0; row < Math.floor((h - 46) / 74); row++)
      for (const u of [0.27, 0.73]) {
        const [a, b] = [x + w * u - s / 2, top + 26 + row * 74];
        const lit = (i * 5 + row * 3 + (u > 0.5 ? 1 : 0)) % 4 !== 1;
        const d = `M${a.toFixed(1)},${b}h${s}v${s}h${-s}Z`;
        z += `<path d="${d}" fill="#1c1238"/>${lit ? `<path d="${d}" fill="#ffb84d" style="opacity:var(--luz,1)" stroke="#ffae45" stroke-opacity="0.35" stroke-width="16" stroke-linejoin="round"/>` : ''}<path d="${d}M${(a + s / 2).toFixed(1)},${b}v${s}" fill="none" stroke="#2a1a4a" stroke-width="5"/>`;
      }
  });
  const posts = [-900, -330, 390, 905, 1660];
  z += posts.map((x) => `<path d="M${x},${y}V${g - 330}M${x - 34},${g - 306}H${x + 34}" stroke="#241640" stroke-width="10"/>`).join('');
  for (let i = 0; i < posts.length - 1; i++) for (const k of [-30, 30]) z += `<path d="M${posts[i] + k},${g - 306}Q${(posts[i] + posts[i + 1]) / 2 + k},${g - 236} ${posts[i + 1] + k},${g - 306}" stroke="#1a1030" stroke-width="4" fill="none"/>`;
  return z;
}

export const Town: React.FC<{l: TownLayer; seed: string}> = ({l, seed}) => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  const g = l.ground ?? 1390;
  const floor = l.floor ?? '#241a48';
  const html = useMemo(() => {
    const p = painter(`t${seed}`.replace(/[^\w-]/g, ''));
    const B = (d: string, c: string) => p(d, c, {step: 15});
    const tx = l.templeX ?? 860;
    const on = (k: 'temple' | 'houses' | 'ground' | 'plants' | 'pools') => (l.parts ? l.parts.includes(k) : k !== 'pools');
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
    if (on('houses') && l.era === 'hoy') z += modernHouses(B, p, houses, g);
    if (on('pools')) z += '<radialGradient id="charco"><stop offset="0" stop-color="#ffc35a" stop-opacity="0.6"/><stop offset="1" stop-color="#ffae45" stop-opacity="0"/></radialGradient>';
    if (on('pools')) z += `<clipPath id="charco-c"><path d="M-1600,${g + 5}H3700V${g + 200}H-1600Z"/></clipPath><g clip-path="url(#charco-c)">${houses.map(([x, w]) => `<ellipse cx="${x + w / 2}" cy="${g + 4}" rx="${w * 0.46}" ry="62" fill="url(#charco)" style="opacity:var(--luz,1)"/>`).join('')}</g>`;
    for (const [x, w, h, c] of on('houses') && l.era !== 'hoy' ? houses : []) {
      const y = g + 10;
      const door = `M${x + w * 0.36},${y}V${y - h * 0.62}H${x + w * 0.64}V${y}Z`;
      z += B(`M${x},${y}V${y - h}H${x + w}V${y}Z`, c) + p(`M${x - 12},${y - h}V${y - h - 24}H${x + w + 12}V${y - h}Z`, '#7a63b8', {ht: false});
      z += `<path d="${door}" fill="#2a1a4a"/><g style="opacity:var(--luz,1)"><path d="${door}" fill="#ffae45" opacity="0.35" stroke="#ffae45" stroke-width="26" stroke-linejoin="round"/><path d="${door}" fill="#ffb84d"/></g>`;
    }
    if (on('ground') && l.wide) z += `<path d="M-1600,${g}H-19V2600H-1600ZM1099,${g + 2}H3700V2600H1099Z" fill="${floor}"/><path d="M-1600,${g}L-20,${g + 2}M1100,${g + 4}H3700" stroke="#7a63c9" stroke-width="6"/>`;
    if (on('ground')) z += `<path d="M-20,${g + 2}C250,${g - 14} 820,${g - 6} 1100,${g + 4}V2300H-20Z" fill="${floor}"/><path d="M-20,${g + 2}C250,${g - 14} 820,${g - 6} 1100,${g + 4}" stroke="#7a63c9" stroke-width="6" fill="none"/>`;
    if (on('ground')) {
      const dark = mix(floor, '#0a0618', 0.45);
      z += `<path d="${[70, 160, 285, 440].map((d, i) => Array.from({length: 9}, (_, n) => { const x = -1500 + n * 560 + i * 210; return `M${x},${g + d}q${110 + i * 20},${-10 - i * 2} ${250 + i * 40},0`; }).join('')).join('')}" stroke="${dark}" stroke-width="7" stroke-linecap="round" fill="none"/>`;
      z += [[-620, 120, 30], [-180, 330, 40], [410, 215, 26], [655, 390, 38], [905, 130, 24], [1330, 300, 36]].map(([x, d, r]) => `<ellipse cx="${x}" cy="${g + d + r * 0.42}" rx="${r * 1.25}" ry="${r * 0.3}" fill="${dark}"/>` + p(`M${x - r},${g + d + r * 0.4}Q${x - r},${g + d - r * 0.5} ${x},${g + d - r * 0.55}Q${x + r},${g + d - r * 0.4} ${x + r},${g + d + r * 0.4}Z`, mix(floor, '#ffffff', 0.22))).join('');
    }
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
  }, [g, l.temple, l.templeX, l.wide, l.parts, l.era, floor, seed]);
  return (
    <svg width={1080} height={1920} style={{...full, left: l.x, zIndex: l.z ?? 2, ...(l.lights ? {['--luz' as string]: keyed(l.lights, t).toFixed(3)} : {})}}>
      <g dangerouslySetInnerHTML={{__html: html}} />
      {/* chispas de los fogones */}
      {Array.from({length: l.parts && (!l.parts.includes('houses') || l.era === 'hoy') ? 0 : 26}, (_, i) => {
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
/** El conejo punteado. Cuerpo oscuro casi opaco: se lee igual sobre la noche que sobre la Luna. */
const StarRabbit: React.FC<{t: number; build: number; body?: string; line?: string}> = ({t, build, body = '#2b1240', line = noche.cempasuchil}) => {
  const d = `M${RABBIT.map((p) => p.join(',')).join('L')}Z`;
  return (
    <>
      <path d={d} fill={body} stroke={body} strokeWidth={16} strokeLinejoin="round" opacity={0.95 * build} />
      <path d={d} fill="none" stroke={line} strokeWidth={7} strokeLinecap="round" strokeDasharray="0.1 12" opacity={build} />
      {RABBIT.slice(0, Math.ceil(build * RABBIT.length)).map((p, i) => (
        <circle key={i} cx={p[0]} cy={p[1]} r={(i % 3 ? 6 : 9) * (0.85 + 0.15 * Math.sin(t * 6 + i))} fill="#fff0cc" />
      ))}
      {build > 0.6 && <circle cx={126} cy={-18} r={8} fill={noche.grana} />}
    </>
  );
};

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
  const trail = j > 0 ? `M${Array.from({length: 24}, (_, i) => at((j * i) / 23).map((v) => v.toFixed(1)).join(',')).join('L')}` : '';
  return (
    <svg width={1080} height={1920} style={{...full, zIndex: l.z ?? 40, filter: 'drop-shadow(0 0 9px rgba(255,176,46,0.85))'}}>
      {trail && <path d={trail} fill="none" stroke={noche.cempasuchil} strokeWidth={6} strokeLinecap="round" strokeDasharray="0.1 20" />}
      <g transform={`translate(${x},${y + crouch * 14 * s}) rotate(${rot}) scale(${s * (1 + crouch * 0.05)},${s * (1 - crouch * 0.12)})`}>
        <StarRabbit t={t} build={build} />
      </g>
    </svg>
  );
};

/** Pieza real encendida (calca de códice, fósil o grabado): PNG con transparencia y halo que respira. */
/** Luz que da una vuelta por el contorno de la pieza. */
const sweep = ([a, b]: [number, number], t: number): React.CSSProperties => {
  const deg = 200 + interpolate(t, [a, b], [0, 360], {...clamp, easing: Easing.inOut(Easing.sin)});
  const mask = `conic-gradient(from ${deg - 60}deg, transparent, #000 45deg, #000 60deg, transparent 82deg), radial-gradient(circle, transparent 38%, #000 44%)`;
  return {
    mixBlendMode: 'screen',
    filter: 'brightness(1.6) drop-shadow(0 0 10px #fff3c4)',
    opacity: interpolate(t, [a - 0.3, a, b, b + 0.4], [0, 1, 1, 0], clamp),
    maskImage: mask,
    WebkitMaskImage: mask,
    maskComposite: 'intersect',
    WebkitMaskComposite: 'source-in',
  };
};

export const GlowBody: React.FC<{l: GlowLayer}> = ({l}) => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  const on = interpolate(t - (l.at ?? 0), [0, 0.8], [0, 1], clamp);
  const base: React.CSSProperties = {position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain'};
  return (
    <>
      <div style={{position: 'absolute', inset: '-22%', borderRadius: '50%', background: `radial-gradient(circle, ${l.halo ?? noche.turquesa}66, ${l.halo ?? noche.turquesa}22 48%, transparent 70%)`, opacity: on}} />
      <Img src={staticFile(l.src)} style={{...base, filter: 'blur(22px) saturate(1.6)', opacity: on * (0.7 + 0.12 * Math.sin(t * 2.3))}} />
      <Img src={staticFile(l.src)} style={{...base, filter: `brightness(${0.35 + 0.65 * on})`}} />
      {l.sweep && t > l.sweep[0] - 0.4 && t < l.sweep[1] + 0.4 && <Img src={staticFile(l.src)} style={{...base, ...sweep(l.sweep, t)}} />}
      {(l.flash ?? []).map(({t: f, at: [ax, ay], r: [ex, ey]}, i) => {
        const k = t - f;
        if (k < 0 || k > 1.3) return null;
        const w = k * 62; // la onda avanza en % de la imagen
        const ring = `radial-gradient(circle at ${ax * 100}% ${ay * 100}%, transparent ${Math.max(0, w - 11)}%, #000 ${w}%, transparent ${w + 9}%)`;
        const figure = `radial-gradient(${ex * 100}% ${ey * 100}% at ${ax * 100}% ${ay * 100}%, #000 78%, transparent)`;
        const lift = (o: number, mask: string): React.CSSProperties => ({...base, mixBlendMode: 'screen', opacity: o, filter: 'brightness(1.5)', maskImage: mask, WebkitMaskImage: mask});
        return (
          <React.Fragment key={i}>
            <Img src={staticFile(l.src)} style={lift(interpolate(k, [0, 0.15, 0.9], [0, 0.75, 0], clamp), figure)} />
            <Img src={staticFile(l.src)} style={lift(interpolate(k, [0, 0.1, 1.3], [0, 0.9, 0], clamp), ring)} />
          </React.Fragment>
        );
      })}
    </>
  );
};

/** Dios de estrellas: toma al conejo, lo carga atrás y lo avienta. Punteado porque es lo que cuenta el mito. */
export const StarGod: React.FC<{l: GodLayer; start: number}> = ({l, start}) => {
  const {fps} = useVideoConfig();
  const now = useCurrentFrame() / fps;
  const t = now - start / fps;
  if (t < 0) return null;
  const s = l.size ?? 1;
  const build = interpolate(t, [0, 0.8], [0, 1], clamp);
  const {takeAt: T, throwAt: W, hitAt: H} = l;
  // mano: baja por el conejo, lo levanta, lo lleva atrás, lo suelta y acompaña
  type K = [number, number, number, number, (n: number) => number]; // t, x, y, inclinación del cuerpo, curva de llegada
  const io = Easing.inOut(Easing.cubic);
  const ks: K[] = [
    [T - 0.75, 150, 150, 0, io], [T, 205, 236, 9, io], [T + 0.12, 205, 240, 9, io], [T + 0.6, 196, -30, -1, io], [W - 0.62, 190, -44, -2, io],
    [W - 0.42, 74, -340, -7, Easing.in(Easing.quad)], [W - 0.2, -150, -246, -14, Easing.out(Easing.quad)], [W - 0.08, -20, -326, -2, Easing.in(Easing.quad)], [W, 122, -270, 8, Easing.linear], [W + 0.12, 236, -120, 13, Easing.linear], [W + 0.4, 205, 60, 13, Easing.out(Easing.cubic)], [W + 1.4, 160, 110, 3, io],
  ];
  let i = 0;
  while (i < ks.length - 1 && now >= ks[i + 1][0]) i++;
  const a = ks[i];
  const b = ks[Math.min(i + 1, ks.length - 1)];
  const k = b[0] > a[0] ? b[4](interpolate(now, [a[0], b[0]], [0, 1], clamp)) : 0;
  const at = (n: 1 | 2 | 3) => a[n] + (b[n] - a[n]) * k;
  const [hx, hy, lean] = [at(1), at(2), at(3)];
  const bob = Math.sin(now * 1.8) * 5;
  // el codo se dobla hacia afuera
  const S: [number, number] = [88, -18];
  const D = Math.hypot(hx - S[0], hy - S[1]) || 1;
  const bend = Math.sqrt(Math.max(0, 1 - (D / 330) ** 2)) * 150 * (hx < 0 ? -1 : 1);
  const E: [number, number] = [(S[0] + hx) / 2 - ((hy - S[1]) / D) * bend * 0.7, (S[1] + hy) / 2 + ((hx - S[0]) / D) * bend];
  const rad = (lean * Math.PI) / 180;
  const place = (x: number, y: number, r: number): [number, number] => [l.x + (x * Math.cos(r) - (y - 240) * Math.sin(r)) * s, l.y + (x * Math.sin(r) + (y - 240) * Math.cos(r) + 240) * s + bob];

  // conejo: llega brincando, va en la mano y sale volando
  const release = place(130, -304, (8 * Math.PI) / 180);
  // lo sopesa dos veces antes de cargar el tiro
  const toss = now > T + 0.75 && now < W - 0.7 ? Math.abs(Math.sin(((now - T - 0.75) / (W - T - 1.45)) * Math.PI * 2)) : 0;
  let rx: number;
  let ry: number;
  let rot = 0;
  let rs = 0.62 * s;
  if (now < T) {
    const q = interpolate(now, [T - 0.8, T], [0, 1], clamp);
    const goal: [number, number] = [l.x + 236 * s, l.y + 258 * s];
    rx = goal[0] + 330 * s * (1 - q);
    ry = goal[1] - Math.abs(Math.sin(q * Math.PI * 2)) * 70 * s + 26 * s * (1 - q);
    rot = Math.cos(q * Math.PI * 4) * 6;
  } else if (now < W) {
    [rx, ry] = place(hx, hy, rad);
    const g = interpolate(now, [T, T + 0.15], [0, 1], clamp);
    rx += 8 * s;
    ry -= (34 * g + 46 * toss) * s;
    rot = lean * 1.6 + Math.sin(now * 13) * 3;
  } else {
    const q = interpolate(now, [W, H], [0, 1], clamp);
    if (q >= 1) rs = 0;
    const [tx, ty] = l.to;
    const cx = (release[0] + tx) / 2;
    const cy = (release[1] + ty) / 2 - 40;
    rx = (1 - q) ** 2 * release[0] + 2 * q * (1 - q) * cx + q * q * tx;
    ry = (1 - q) ** 2 * release[1] + 2 * q * (1 - q) * cy + q * q * ty;
    rot = interpolate(q, [0, 1], [-24, 16]);
    rs *= 1 + 0.12 * Math.sin(q * Math.PI);
  }
  const fly = interpolate(now, [W - 0.03, W + 0.07], [0, 1], clamp); // claro sobre la noche, naranja quemado sobre la Luna
  const rabbitIn = interpolate(now, [T - 0.8, T - 0.45], [0, 1], clamp);
  const face = interpolate(now, [T + 0.05, T + 0.3], [-1, 1], clamp); // llega mirando al dios y se voltea en su mano
  const armBehind = now > W - 0.5 && now < W - 0.03; // al cargar el tiro el brazo pasa detrás de la cabeza
  const trail =
    now > W && now < H + 0.5
      ? Array.from({length: 26}, (_, n) => {
          const q = (n / 25) * interpolate(now, [W, H], [0, 1], clamp);
          const cx = (release[0] + l.to[0]) / 2;
          const cy = (release[1] + l.to[1]) / 2 - 40;
          return `${((1 - q) ** 2 * release[0] + 2 * q * (1 - q) * cx + q * q * l.to[0]).toFixed(1)},${((1 - q) ** 2 * release[1] + 2 * q * (1 - q) * cy + q * q * l.to[1]).toFixed(1)}`;
        }).join('L')
      : '';

  const C = noche.turquesa;
  const body = '#123247';
  const dash = (d: string, w = 6, key?: string, fill: string = body) => (
    <g key={key}>
      <path d={d} fill={fill} opacity={0.93} />
      <path d={d} fill="none" stroke={C} strokeWidth={w} strokeLinecap="round" strokeDasharray="0.1 13" />
    </g>
  );
  const star = (x: number, y: number, r: number, key: string | number) => (
    <circle key={key} cx={x} cy={y} r={r * (0.85 + 0.15 * Math.sin(now * 5 + x))} fill="#eafff9" />
  );
  // mira al conejo, voltea a ver a la Luna y se le ocurre
  const idea = interpolate(now, [T + 0.95, T + 1.15], [0, 1], clamp);
  const sly = now > T + 1.2 && now < H + 0.3;
  const target: [number, number] = [rx + (l.to[0] - rx) * idea, ry + (l.to[1] - ry) * idea];
  const fx = l.x + 10 * s;
  const fy = l.y - 165 * s;
  const fd = Math.hypot(target[0] - fx, target[1] - fy) || 1;
  const look = [(target[0] - fx) / fd, (target[1] - fy) / fd];
  const plumes = [-62, -40, -18, 4, 26, 48];
  const back = limb([[-88, -18], [-196, 80], [-104, 168]], 58, 44);
  const arm = limb([S, E, [hx, hy]], 60, 44);
  const blink = (now * 30 + 20) % 98 < 4;
  return (
    <svg width={1080} height={1920} style={{...full, zIndex: l.z ?? 5, filter: 'drop-shadow(0 0 7px rgba(47,214,195,0.55))'}}>
      <defs>
        <linearGradient id={`dios-${start}`} gradientUnits="userSpaceOnUse" x1="0" y1="150" x2="0" y2="330">
          <stop offset="0" stopColor="#fff" />
          <stop offset="1" stopColor="#000" />
        </linearGradient>
        <mask id={`dios-m-${start}`} maskUnits="userSpaceOnUse" x="-500" y="-700" width="1100" height="1100">
          <rect x="-500" y="-700" width="1100" height="1100" fill={`url(#dios-${start})`} />
        </mask>
      </defs>
      <g opacity={build} transform={`translate(${l.x},${l.y + bob + (1 - build) * 40}) scale(${s})`}>
        <g mask={`url(#dios-m-${start})`}>
          <g transform={`rotate(${lean.toFixed(2)} 0 240)`}>
            {plumes.map((g, n) => {
              const w = Math.sin(now * 2 + n) * 2 - lean * 0.7;
              const L = 176 - Math.abs(g + 7) * 0.5;
              return (
                <g key={g} transform={`translate(0,-196) rotate(${g + w})`}>
                  {dash(`M-15,-66C-32,${-66 - L * 0.5} -20,${-66 - L} 0,${-66 - L}C20,${-66 - L} 32,${-66 - L * 0.5} 15,-66Z`, 5, undefined, n % 2 ? '#1a4a5c' : body)}
                  {star(0, -66 - L, 7, 'p')}
                </g>
              );
            })}
            {dash(back)}
            {dash('M-104,-38C-60,-64 60,-64 104,-38L92,150L112,330H-112L-92,150Z')}
            {armBehind && dash(arm)}
            {dash('M-104,-38C-60,6 60,6 104,-38L84,-58H-84Z', 5, undefined, '#1a4a5c')}
            {[-60, -30, 0, 30, 60].map((x) => star(x, -12 - Math.abs(x) * 0.24, 7, x))}
            {dash('M-104,-166C-104,-240 -58,-280 0,-280C58,-280 104,-240 104,-166C104,-98 60,-60 0,-60C-60,-60 -104,-98 -104,-166Z')}
            {dash('M-106,-206Q0,-252 106,-206L104,-240Q0,-286 -104,-240Z', 5, undefined, '#1a4a5c')}
            {[-1, 1].map((g) => (
              <g key={g}>
                {dash(`M${g * 100},-150a22,22 0 1 0 0.1,0Z`, 4, undefined, '#1a4a5c')}
                <g transform={`translate(${g * 42 + 8},-160)`}>
                  {blink ? (
                    <path d="M-24,2Q0,16 24,2" fill="none" stroke="#eafff9" strokeWidth={6} strokeLinecap="round" />
                  ) : (
                    <>
                      <circle r={29} fill="#eafff9" />
                      <circle cx={look[0] * 11} cy={look[1] * 11} r={17} fill="#0d3a4a" />
                      <circle cx={look[0] * 11 - 6} cy={look[1] * 11 - 6} r={5} fill="#fff" />
                    </>
                  )}
                  <path d={`M-24,${-42 - g * (sly ? -9 : 0)}L24,${-42 - g * (sly ? 9 : 0)}`} stroke={C} strokeWidth={8} strokeLinecap="round" />
                </g>
              </g>
            ))}
            {now > W - 0.6 && now < H ? (
              <path d="M-14,-100Q8,-112 32,-100Q28,-78 8,-78Q-12,-78 -14,-100Z" fill="#eafff9" />
            ) : (
              <path d="M-18,-98Q8,-78 36,-98" fill="none" stroke="#eafff9" strokeWidth={7} strokeLinecap="round" />
            )}
            {!armBehind && dash(arm)}
            {dash(`M${hx - 27},${hy}a27,27 0 1 0 54,0a27,27 0 1 0 -54,0Z`, 5)}
            {star(S[0], S[1], 8, 's')}
          </g>
        </g>
      </g>
      {trail && <path d={`M${trail}`} fill="none" stroke={noche.cempasuchil} strokeWidth={7} strokeLinecap="round" strokeDasharray="0.1 19" opacity={interpolate(now, [H, H + 0.5], [1, 0], clamp)} />}
      {rs > 0 && rabbitIn > 0 && (
        <g transform={`translate(${rx},${ry}) rotate(${rot}) scale(${(rs * face).toFixed(3)},${rs})`} opacity={rabbitIn} style={{filter: 'drop-shadow(0 0 8px rgba(255,176,46,0.9))'}}>
          <StarRabbit t={now} build={1} body={mix('#ffcf7a', '#b9541f', fly)} line={mix('#8a3a14', '#5a1a20', fly)} />
        </g>
      )}
    </svg>
  );
};
