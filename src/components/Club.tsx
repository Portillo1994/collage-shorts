import React from 'react';
import {AbsoluteFill, Easing, interpolate, random} from 'remotion';
import type {ClubLayer, HeartLayer, Scene, Stem} from '../types';
import {bounce, hitEnv, useSong} from '../lib/song';
import {tornPolygon} from '../lib/torn';
import {fonts} from '../theme';

// Club de papel para videos de música: cada sonido de la pista mueve una parte del lugar.
// bombo → bocinas y disco · bajo → piso y saltos del público · percusión → estrobos · sinte → láseres.

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export const PAL = {
  night: '#120f1f',
  ink: '#0b0914',
  cream: '#f4eedf',
  mustard: '#f0b429',
  orange: '#ff6a3d',
  magenta: '#ff4fa3',
  cyan: '#3fd6e6',
  red: '#e5322d',
};
export const STEM_COLOR: Record<Stem, string> = {kick: PAL.mustard, bass: PAL.orange, perc: PAL.cream, synth: PAL.magenta};
export const STEM_NAME: Record<Stem, string> = {kick: 'BOMBO', bass: 'BAJO', perc: 'PERCU', synth: 'SINTE'};
const ORDER: Stem[] = ['kick', 'bass', 'perc', 'synth'];
const DANCER = '#9be15d';
/** Cada sonido tiene su grupo de público: cuatro franjas de izquierda a derecha (bombo, bajo, percu, sinte). */
const ZONE_W = 270;
const zoneOf = (x: number) => Math.max(0, Math.min(3, Math.floor(x / ZONE_W)));

/** Envolventes de cada sonido en el beat `b` (0 si el sonido está apagado). */
export function stemEnvs(b: number, on: Set<Stem>) {
  return {
    kick: on.has('kick') ? hitEnv(b, 1, 0, 7) : 0,
    bass: on.has('bass') ? hitEnv(b, 4, 0, 12) : 0,
    perc: on.has('perc') ? hitEnv(b, 1, 0.5, 9) : 0,
    hat: on.has('perc') ? hitEnv(b, 4, 0, 18) : 0,
    synth: on.has('synth') ? hitEnv(b, 1, 0.5, 5) : 0,
  };
}

/** Redoble de la subida: corcheas, semicorcheas, fusas y medio tiempo de silencio (2 compases). */
function snareEnv(lb: number) {
  if (lb < 4) return hitEnv(lb, 2, 0, 10);
  if (lb < 6) return hitEnv(lb, 4, 0, 14);
  if (lb < 7.5) return hitEnv(lb, 8, 0, 22);
  return 0;
}

/** Rectángulo de papel rasgado como path SVG. */
function tornRect(x: number, y: number, w: number, h: number, seed: string, rough = 5, step = 16) {
  const pts: Array<[number, number]> = [];
  const j = (i: number, s: string) => (random(`${seed}${s}${i}`) - 0.5) * 2 * rough;
  const nW = Math.max(2, Math.round(w / step));
  const nH = Math.max(2, Math.round(h / step));
  for (let i = 0; i < nW; i++) pts.push([x + (i / nW) * w, y + Math.abs(j(i, 't'))]);
  for (let i = 0; i < nH; i++) pts.push([x + w - Math.abs(j(i, 'r')), y + (i / nH) * h]);
  for (let i = 0; i < nW; i++) pts.push([x + w - (i / nW) * w, y + h - Math.abs(j(i, 'b'))]);
  for (let i = 0; i < nH; i++) pts.push([x + Math.abs(j(i, 'l')), y + h - (i / nH) * h]);
  return 'M' + pts.map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`).join('L') + 'Z';
}

/** Círculo de papel recortado a tijera (borde irregular). */
function tornCircle(cx: number, cy: number, r: number, seed: string, rough = 3) {
  const n = Math.max(24, Math.round(r / 5));
  const pts: string[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const rr = r + (random(`${seed}${i}`) - 0.5) * 2 * rough;
    pts.push(`${(cx + Math.cos(a) * rr).toFixed(1)},${(cy + Math.sin(a) * rr).toFixed(1)}`);
  }
  return 'M' + pts.join('L') + 'Z';
}

function mix(a: string, b: string, t: number) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const c = pa.map((v, i) => Math.round(v + (pb[i] - v) * Math.max(0, Math.min(1, t))));
  return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

// ---------- público ----------
type Hair = 'plain' | 'cap' | 'bun' | 'curly' | 'long' | 'phones';
interface Person {
  x: number;
  y: number;
  s: number;
  color: string;
  hair: Hair;
  hairColor: string;
  arms: number; // 0–1: qué tan probable es que levante los brazos
  phase: number;
  dancer?: boolean;
}

const ROWS = [
  {y: 1095, s: 0.42, n: 16, light: 0.95},
  {y: 1190, s: 0.56, n: 13, light: 0.75},
  {y: 1310, s: 0.74, n: 10, light: 0.55},
  {y: 1480, s: 0.98, n: 8, light: 0.35},
  {y: 1700, s: 1.3, n: 6, light: 0.18},
  {y: 1950, s: 1.75, n: 4, light: 0.05},
];
const SKIN_DARK = ['#3a3157', '#463b68', '#2f2848', '#3d2f55', '#4b3f73'];
const HAIRS: Hair[] = ['plain', 'cap', 'bun', 'curly', 'long', 'plain'];
const HAIR_COLORS = ['#1a1424', '#2b1f2f', '#5a3a2c', '#7a5b3a', '#3b3550'];

function crowd(): Person[][] {
  return ROWS.map((r, ri) => {
    const gap = 1180 / r.n;
    return Array.from({length: r.n}, (_, i) => {
      const k = `p${ri}-${i}`;
      const base = SKIN_DARK[Math.floor(random(k + 'c') * SKIN_DARK.length)];
      const p: Person = {
        x: -50 + gap * (i + 0.5) + (random(k + 'x') - 0.5) * gap * 0.5,
        y: r.y + (random(k + 'y') - 0.5) * 24 * r.s,
        s: r.s * (0.9 + random(k + 's') * 0.2),
        color: mix(base, '#0d0b16', 1 - r.light),
        hair: HAIRS[Math.floor(random(k + 'h') * HAIRS.length)],
        hairColor: mix(HAIR_COLORS[Math.floor(random(k + 'hc') * HAIR_COLORS.length)], '#0d0b16', 0.6 - r.light * 0.4),
        arms: random(k + 'a'),
        phase: (random(k + 'ph') - 0.5) * 0.12,
      };
      // el que baila a su ritmo (easter egg): fila 3, a la izquierda (lejos de los botones de la app)
      if (ri === 2 && i === 2) Object.assign(p, {dancer: true, color: DANCER, hair: 'phones', hairColor: PAL.cream, arms: 0});
      return p;
    });
  });
}
const CROWD = crowd();
/** El primero en bailar (el bailarín lima). */
const FIRST = CROWD.flat().find((p) => p.dancer)!;

/** Globos de pensamiento con texto (público «en la cabeza»): encima de la fila 2, lejos de los botones. */
const THOUGHTS: Array<{x: number; text: string; row: number}> = [
  {x: 150, text: '¿y si me ven?', row: 1},
  {x: 470, text: 'no sé bailar', row: 1},
  {x: 760, text: '¿ya nos vamos?', row: 1},
];

const Thought: React.FC<{x: number; y: number; text?: string; icon?: string; s: number; o: number; seed: string}> = ({x, y, text, icon, s, o, seed}) => {
  if (o <= 0.01) return null;
  const w = text ? text.length * 15.5 + 44 : 74 * s;
  const h = text ? 62 : 60 * s;
  const sc = 0.6 + 0.4 * Math.min(1, o * 1.4);
  return (
    <g opacity={Math.min(1, o * 1.2)} transform={`translate(${x} ${y}) scale(${sc}) translate(${-x} ${-y})`}>
      <circle cx={x - w * 0.18} cy={y + h * 0.5 + 16 * (text ? 1 : s)} r={8 * (text ? 1 : s)} fill={PAL.cream} />
      <circle cx={x - w * 0.26} cy={y + h * 0.5 + 34 * (text ? 1 : s)} r={5 * (text ? 1 : s)} fill={PAL.cream} />
      {text ? (
        <path d={tornRect(x - w / 2, y - h / 2, w, h, seed, 3, 12)} fill={PAL.cream} />
      ) : (
        [-0.28, 0, 0.28].map((o2, i) => <circle key={i} cx={x + o2 * w} cy={y + (i === 1 ? -6 : 4) * s} r={w * 0.3} fill={PAL.cream} />)
      )}
      <text x={x} y={y + (text ? 9 : 14 * s)} textAnchor="middle" fontFamily={text ? fonts.mono : fonts.extended} fontWeight={text ? 500 : 800} fontSize={text ? 26 : 34 * s} fill={PAL.ink}>
        {text ?? icon}
      </text>
    </g>
  );
};

const PersonView: React.FC<{p: Person; dy: number; tilt: number; armsUp: number; rim: string; rimO: number; light?: string; lit?: number}> = ({
  p,
  dy,
  tilt,
  armsUp,
  rim,
  rimO,
  light,
  lit = 0,
}) => {
  const {x, s} = p;
  const color = light && lit > 0.01 ? mix(p.color, light, lit) : p.color;
  const y = p.y + dy;
  const hy = y - 52 * s;
  const r = 36 * s;
  const arm = (side: number) => {
    const sx = x + side * 52 * s;
    const ex = x + side * (78 + 10 * armsUp) * s;
    const ey = y - (60 + 120 * armsUp) * s;
    return (
      <g key={side}>
        <path d={`M${sx},${y + 6 * s} Q${sx + side * 18 * s},${(y + ey) / 2} ${ex},${ey}`} stroke={color} strokeWidth={24 * s} strokeLinecap="round" fill="none" />
        <circle cx={ex} cy={ey - 8 * s} r={15 * s} fill={color} />
        <circle cx={ex} cy={ey - 8 * s} r={15 * s} fill="none" stroke={rim} strokeOpacity={rimO} strokeWidth={2.5 * s} />
      </g>
    );
  };
  return (
    <g transform={`rotate(${tilt} ${x} ${y})`}>
      {armsUp > 0.05 && [arm(-1), arm(1)]}
      {p.hair === 'long' && <path d={tornRect(x - r * 1.05, hy - r * 0.2, r * 2.1, r * 2.2, `${x}l`, 2.5 * s, 10)} fill={p.hairColor} />}
      <path
        d={`M${x - 72 * s},${y + 340 * s} L${x - 72 * s},${y + 34 * s} Q${x - 72 * s},${y - 12 * s} ${x - 34 * s},${y - 14 * s} L${x + 34 * s},${y - 14 * s} Q${x + 72 * s},${y - 12 * s} ${x + 72 * s},${y + 34 * s} L${x + 72 * s},${y + 340 * s} Z`}
        fill={color}
      />
      <path d={`M${x - 64 * s},${y + 20 * s} Q${x - 62 * s},${y - 8 * s} ${x - 30 * s},${y - 10 * s} L${x + 30 * s},${y - 10 * s} Q${x + 62 * s},${y - 8 * s} ${x + 64 * s},${y + 20 * s}`} stroke={rim} strokeOpacity={rimO * 0.7} strokeWidth={3 * s} fill="none" />
      <circle cx={x} cy={hy} r={r} fill={p.dancer ? '#7fc24a' : color} />
      <path d={`M${x - r * 0.85},${hy - r * 0.45} A${r},${r} 0 0 1 ${x + r * 0.85},${hy - r * 0.45}`} stroke={rim} strokeOpacity={rimO} strokeWidth={3.5 * s} fill="none" />
      {p.hair === 'cap' && (
        <g>
          <path d={`M${x - r},${hy - r * 0.1} A${r},${r} 0 0 1 ${x + r},${hy - r * 0.1} Z`} fill={p.hairColor} />
          <rect x={x - r * 1.1} y={hy - r * 0.18} width={r * 2.2} height={r * 0.22} rx={r * 0.1} fill={p.hairColor} />
        </g>
      )}
      {p.hair === 'bun' && <circle cx={x + r * 0.1} cy={hy - r * 1.05} r={r * 0.42} fill={p.hairColor} />}
      {p.hair === 'curly' &&
        [-0.7, -0.25, 0.2, 0.65].map((o) => <circle key={o} cx={x + o * r} cy={hy - r * 0.75} r={r * 0.42} fill={p.hairColor} />)}
      {p.hair === 'phones' && (
        <g>
          <path d={`M${x - r * 1.05},${hy} A${r * 1.05},${r * 1.1} 0 0 1 ${x + r * 1.05},${hy}`} stroke={PAL.ink} strokeWidth={8 * s} fill="none" />
          <rect x={x - r * 1.3} y={hy - r * 0.35} width={r * 0.5} height={r * 0.8} rx={r * 0.2} fill={PAL.ink} />
          <rect x={x + r * 0.8} y={hy - r * 0.35} width={r * 0.5} height={r * 0.8} rx={r * 0.2} fill={PAL.ink} />
        </g>
      )}
    </g>
  );
};

// ---------- piezas del escenario ----------
const Speaker: React.FC<{cx: number; cy: number; kick: number; on: boolean; dim: number; seed: string}> = ({cx, cy, kick, on, dim, seed}) => {
  const w = 210;
  const h = 380;
  const cone = (y: number, r: number, k: string) => {
    const sc = 1 + 0.16 * kick;
    return (
      <g key={k}>
        {on && kick > 0.04 && (
          <circle cx={cx} cy={y} r={r * (1.08 + (1 - kick) * 1.1)} fill="none" stroke={PAL.mustard} strokeOpacity={kick * 0.9 * dim} strokeWidth={6} />
        )}
        <g transform={`translate(${cx} ${y}) scale(${sc}) translate(${-cx} ${-y})`}>
          <path d={tornCircle(cx, y, r, seed + k, 2)} fill="#3b3552" />
          <circle cx={cx} cy={y} r={r * 0.78} fill="#151223" />
          <circle cx={cx} cy={y} r={r * 0.62} fill="none" stroke="#2c2740" strokeWidth={3} />
          <circle cx={cx} cy={y} r={r * 0.26} fill={mix('#2a2540', PAL.mustard, kick * dim)} />
        </g>
      </g>
    );
  };
  return (
    <g transform={`translate(${(random(seed) - 0.5) * 4 * kick} 0)`}>
      <path d={tornRect(cx - w / 2, cy - h / 2, w, h, seed, 4)} fill="#221d33" />
      <path d={tornRect(cx - w / 2 + 10, cy - h / 2 + 10, w - 20, h - 20, seed + 'i', 3)} fill="none" stroke={PAL.cream} strokeOpacity={0.18} strokeWidth={3} />
      {cone(cy - 122, 30, 't')}
      {cone(cy - 10, 64, 'a')}
      {cone(cy + 118, 64, 'b')}
    </g>
  );
};

/** Disco gigante de papel detrás del DJ: gira con la música y se frena cuando la pista se muere. */
const Record: React.FC<{angle: number; glow: number; kick: number}> = ({angle, glow, kick}) => {
  const cx = 540;
  const cy = 690;
  const r = 300;
  return (
    <g transform={`translate(${cx} ${cy}) scale(${1 + 0.025 * kick}) translate(${-cx} ${-cy})`}>
      <path d={tornCircle(cx, cy, r + 10, 'rec-rim', 4)} fill={mix('#2a2440', PAL.mustard, glow * 0.55)} />
      <circle cx={cx} cy={cy} r={r} fill="#17131f" />
      {Array.from({length: 16}, (_, i) => (
        <circle key={i} cx={cx} cy={cy} r={r - 14 - i * 12} fill="none" stroke={PAL.cream} strokeOpacity={0.05 + (i % 3 === 0 ? 0.04 : 0)} strokeWidth={2} />
      ))}
      <g transform={`rotate(${angle} ${cx} ${cy})`}>
        <path d={`M${cx},${cy} L${cx + r * Math.cos(-0.5)},${cy + r * Math.sin(-0.5)} A${r},${r} 0 0 1 ${cx + r * Math.cos(-0.15)},${cy + r * Math.sin(-0.15)} Z`} fill={PAL.cream} opacity={0.07 + 0.08 * glow} />
        <path d={`M${cx},${cy} L${cx + r * Math.cos(2.64)},${cy + r * Math.sin(2.64)} A${r},${r} 0 0 1 ${cx + r * Math.cos(2.99)},${cy + r * Math.sin(2.99)} Z`} fill={PAL.cream} opacity={0.05 + 0.06 * glow} />
        <path d={tornCircle(cx, cy, 96, 'rec-label', 2.5)} fill={mix('#6b5420', PAL.mustard, 0.3 + glow * 0.7)} />
        <circle cx={cx} cy={cy} r={10} fill="#17131f" />
        <text x={cx} y={cy - 38} textAnchor="middle" fontFamily={fonts.mono} fontSize={22} fill={PAL.ink} letterSpacing={4}>
          LADO A
        </text>
        <text x={cx} y={cy + 52} textAnchor="middle" fontFamily={fonts.extended} fontWeight={800} fontSize={30} fill={PAL.ink}>
          128
        </text>
      </g>
    </g>
  );
};

const LAMPS = [130, 335, 540, 745, 950];

export const Club: React.FC<{l: ClubLayer}> = ({l}) => {
  const {b, local, lb, beat, t} = useSong();
  const on = new Set(l.stems);
  const mood = l.mood ?? 'live';
  const dur = l.dur ?? 8 * beat;
  const p = mood === 'build' ? Math.min(1, local / dur) : 0;
  // en la subida, el último tiempo va en silencio antes del regreso
  const e = stemEnvs(b, mood === 'build' && lb >= 7 ? new Set<Stem>() : on);

  // cuánta luz hay: depende de cuántos sonidos quedan
  let energy = (on.has('kick') ? 0.35 : 0) + (on.has('bass') ? 0.25 : 0) + (on.has('perc') ? 0.2 : 0) + (on.has('synth') ? 0.2 : 0);
  let kick = e.kick;
  let flash = Math.max(e.perc, e.hat * 0.35);
  let spin = 34; // grados por segundo
  let angle = t * spin;
  const t0 = t - local;
  if (mood === 'dead') {
    // tape stop: todo se frena y se apaga en ~0.9 s
    const k = interpolate(local, [0, 0.85], [1, 0], {...clamp, easing: Easing.in(Easing.quad)});
    energy = 0.35 * k;
    kick = hitEnv(lb * (0.55 + 0.45 * k), 1, 0, 3) * k;
    const T = 0.85;
    angle = t0 * spin + spin * (Math.min(local, T) - Math.min(local, T) ** 2 / (2 * T));
  }
  if (mood === 'build') {
    energy = energy * 0.8 + 0.35 * p ** 1.6;
    flash = Math.max(flash, snareEnv(lb) * (0.25 + 0.75 * p));
    angle = t0 * spin + spin * 2 * (local * p * 0.5 + local * 0.1);
  }
  if (mood === 'drop') energy = 1;
  const dropFlash = mood === 'drop' ? interpolate(local, [0, 0.25], [0.55, 0], clamp) : 0;

  const glowColor = mood === 'build' ? mix('#5a2030', PAL.red, p) : on.has('synth') ? PAL.magenta : on.has('bass') ? PAL.orange : on.has('kick') ? PAL.mustard : '#3a3560';
  const glow = energy * (0.75 + 0.25 * kick);
  const rim = on.has('synth') ? '#ffd0e8' : mood === 'build' ? '#ff9a8a' : PAL.mustard;
  const rimO = Math.min(1, 0.15 + glow * 0.85);

  // público
  const baseAmp = on.has('bass') ? (on.has('synth') ? 18 : 13) : on.has('kick') ? 7 : 0;
  const amp = mood === 'dead' ? 0 : mood === 'build' ? (lb >= 7 ? 0 : baseAmp + 8 * p) : mood === 'drop' ? 24 : baseAmp;
  const bounceRate = mood === 'build' && lb >= 4 ? 2 : 1;
  const armsLevel = mood === 'drop' ? 0.75 : on.has('synth') ? 0.35 : mood === 'build' ? 0.15 * p : 0;

  // luz del público: cada sonido prende a su grupo; con `unify`, todos del mismo color
  const envOf: Record<Stem, number> = {kick, bass: e.bass, perc: Math.max(e.perc, e.hat * 0.5), synth: e.synth};
  const stagger = (x: number) => ((x - zoneOf(x) * ZONE_W) / ZONE_W) * 0.3 + 0.06;
  const crowdLight = (pp: Person, ri: number): {light: string; lit: number} => {
    if (pp.dancer) return {light: DANCER, lit: 0};
    const depth = 0.55 + 0.45 * ROWS[ri].light;
    if (l.unify) {
      // en el regreso, la luz sale del escenario hacia el público
      const d = Math.hypot(pp.x - 540, pp.y - 980) / 2600;
      const k = l.unifyWave ? interpolate(local, [d, d + 0.12], [0, 1], clamp) : 1;
      return {light: l.unify, lit: k * depth * (0.72 + 0.28 * kick)};
    }
    if (l.moveLight) return {light: l.moveLight, lit: moveOf(pp) * depth * (0.62 + 0.38 * kick) * 0.9};
    const st = ORDER[zoneOf(pp.x)];
    let k = on.has(st) ? 1 : 0;
    if (l.add === st) k = interpolate(local, [stagger(pp.x), stagger(pp.x) + 0.15], [0, 1], clamp);
    if (l.cut === st) k = 1 - interpolate(local, [stagger(pp.x), stagger(pp.x) + 0.15], [0, 1], clamp);
    if (mood === 'build' && st === 'synth' && !on.has('synth')) k = lb >= 7 ? 0 : p * (0.35 + 0.4 * snareEnv(lb));
    const pulse = l.cut === st ? 1 : 0.6 + 0.4 * envOf[st];
    return {light: STEM_COLOR[st], lit: k * depth * pulse * 0.9};
  };

  // quién ya se mueve: con `spreadAt`, la ola sale del primero; si no, todos menos lo que pese `mind`
  const moveOf = (pp: Person) => {
    if (l.spreadAt !== undefined) {
      const d = Math.hypot(pp.x - FIRST.x, pp.y - FIRST.y) / 700;
      return interpolate(local, [l.spreadAt + d, l.spreadAt + d + 0.5], [0, 1], clamp);
    }
    return 1 - (l.mind ?? 0);
  };
  const spot = l.spot ?? (l.firstAt !== undefined ? interpolate(local, [l.firstAt - 0.15, l.firstAt + 0.1], [0, 1], clamp) : 0);

  // láseres
  const laserO = on.has('synth') ? 0.32 + 0.55 * e.synth : mood === 'build' && lb < 7 ? p ** 2 * (0.25 + 0.35 * snareEnv(lb)) : 0;
  const sweep = 22 * Math.sin((Math.PI * 2 * b) / 8);

  // confeti del regreso
  const confetti =
    mood === 'drop' && local < 3.6
      ? Array.from({length: 90}, (_, i) => {
          const k = `cf${i}`;
          const a = -Math.PI / 2 + (random(k + 'a') - 0.5) * 2.6;
          const v = 900 + random(k + 'v') * 1300;
          const tt = local;
          const x = 540 + Math.cos(a) * v * tt * 0.9 + Math.sin(tt * 6 + i) * 18;
          const y = 760 + Math.sin(a) * v * tt + 0.5 * 2300 * tt * tt * 0.8;
          const c = [PAL.mustard, PAL.orange, PAL.magenta, PAL.cyan, PAL.cream][i % 5];
          const w = 14 + random(k + 'w') * 16;
          return <rect key={i} x={x - w / 2} y={y - 5} width={w} height={9 + random(k + 'h') * 6} fill={c} transform={`rotate(${tt * 400 * (random(k + 'r') - 0.5) + i * 37} ${x} ${y})`} />;
        })
      : null;

  const floorTiles: React.ReactNode[] = [];
  const n16 = Math.floor(b * 4);
  const fy0 = 1000;
  const fy1 = 1112;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 8; c++) {
      const v0 = r / 3;
      const v1 = (r + 1) / 3;
      const xl = (v: number, u: number) => {
        const left = 250 - 250 * v;
        const right = 830 + 250 * v;
        return left + (right - left) * u;
      };
      const yv = (v: number) => fy0 + (fy1 - fy0) * v;
      const u0 = c / 8;
      const u1 = (c + 1) / 8;
      let lit = 0;
      if (on.has('bass') && mood !== 'dead') lit = random(`tile${r}-${c}-${n16}`) < 0.34 ? 0.35 + 0.65 * e.bass : 0.06;
      const col = (r + c) % 2 ? PAL.orange : PAL.mustard;
      floorTiles.push(
        <path
          key={`${r}-${c}`}
          d={`M${xl(v0, u0) + 2},${yv(v0) + 2} L${xl(v0, u1) - 2},${yv(v0) + 2} L${xl(v1, u1) - 2},${yv(v1) - 2} L${xl(v1, u0) + 2},${yv(v1) - 2} Z`}
          fill={lit > 0.05 ? mix('#2a2238', col, lit) : '#1d1829'}
        />,
      );
    }
  }
  const floorShake = on.has('bass') && mood !== 'dead' ? Math.sin(b * 4 * Math.PI * 2) * 3 * e.bass : 0;

  // DJ
  const djBob = 9 * kick + (mood === 'drop' ? 6 * bounce(b) : 0);
  const djHeadTilt = mood === 'dead' ? interpolate(local, [0.6, 1.4], [0, 18], clamp) : Math.sin(b * Math.PI) * 4 * (on.size ? 1 : 0);
  const djArm = mood === 'drop' ? 1 : mood === 'build' ? p : on.has('synth') ? 0.5 + 0.5 * kick : 0;

  const c = l.callout;
  const calloutP = c ? interpolate(local, [c.t ?? 0.15, (c.t ?? 0.15) + 0.3], [0, 1], {...clamp, easing: Easing.out(Easing.back(1.6))}) : 0;

  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
      <defs>
        <radialGradient id="club-glow" cx={540} cy={720} r={950} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={glowColor} stopOpacity={0.62 * glow} />
          <stop offset="0.55" stopColor={glowColor} stopOpacity={0.16 * glow} />
          <stop offset="1" stopColor={glowColor} stopOpacity={0} />
        </radialGradient>
        <linearGradient id="laser-fade" x1="0" y1="560" x2="0" y2="1900" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fff" stopOpacity={1} />
          <stop offset="0.75" stopColor="#fff" stopOpacity={0.35} />
          <stop offset="1" stopColor="#fff" stopOpacity={0} />
        </linearGradient>
        <mask id="laser-mask" maskUnits="userSpaceOnUse" x={-200} y={0} width={1480} height={1920}>
          <rect x={-200} y={0} width={1480} height={1920} fill="url(#laser-fade)" />
        </mask>
        <pattern id="halftone" width={14} height={14} patternUnits="userSpaceOnUse">
          <circle cx={7} cy={7} r={2.2} fill="#000" opacity={0.25} />
        </pattern>
      </defs>
      <rect x={-200} y={-200} width={1480} height={2320} fill={PAL.night} />
      <rect x={-200} y={-200} width={1480} height={2320} fill="url(#club-glow)" />
      <rect x={-200} y={-200} width={1480} height={2320} fill="url(#halftone)" />

      <Record angle={angle} glow={glow} kick={kick} />

      {/* estructura de luces */}
      <path d={tornRect(-20, 532, 1120, 30, 'truss', 3)} fill="#08070d" />
      {Array.from({length: 28}, (_, i) => (
        <path key={i} d={`M${-20 + i * 40},535 L${i * 40},557`} stroke={PAL.cream} strokeOpacity={0.12} strokeWidth={2} />
      ))}
      {LAMPS.map((x, i) => {
        const f = flash * (i % 2 === (Math.floor(b * 2) % 2) ? 1 : 0.55);
        return (
          <g key={x}>
            {f > 0.05 && (
              <polygon
                points={Array.from({length: 16}, (_, k) => {
                  const a = (k / 16) * Math.PI * 2;
                  const rr = (k % 2 ? 26 : 70 + 40 * f) * (0.6 + f * 0.6);
                  return `${x + Math.cos(a) * rr},${592 + Math.sin(a) * rr}`;
                }).join(' ')}
                fill={PAL.cream}
                opacity={f * 0.85}
              />
            )}
            <rect x={x - 27} y={566} width={54} height={44} rx={6} fill="#1a1626" stroke="#08070d" strokeWidth={3} />
            <circle cx={x} cy={592} r={15} fill={mix('#3a3450', '#ffffff', f)} />
          </g>
        );
      })}

      {/* bocinas */}
      <Speaker cx={165} cy={815} kick={kick} on={on.has('kick') || mood === 'dead'} dim={Math.max(0.2, glow)} seed="spk-l" />
      <Speaker cx={915} cy={815} kick={kick} on={on.has('kick') || mood === 'dead'} dim={Math.max(0.2, glow)} seed="spk-r" />

      {/* DJ y cabina */}
      <g transform={`translate(0 ${djBob})`}>
        {djArm > 0.05 && (
          <path d={`M600,830 Q${650 + 20 * djArm},${780 - 40 * djArm} ${640 + 30 * djArm},${830 - 190 * djArm}`} stroke="#2d2646" strokeWidth={30} strokeLinecap="round" fill="none" />
        )}
        {mood === 'drop' && <path d="M480,830 Q420,760 430,640" stroke="#2d2646" strokeWidth={30} strokeLinecap="round" fill="none" />}
        <path d="M455,905 L470,825 Q480,798 512,796 L568,796 Q600,798 610,825 L625,905 Z" fill="#2d2646" />
        <g transform={`rotate(${djHeadTilt} 540 770)`}>
          <circle cx={540} cy={755} r={44} fill="#2d2646" />
          <path d="M498,745 A44,46 0 0 1 582,745" stroke={PAL.mustard} strokeWidth={9} fill="none" />
          <rect x={488} y={738} width={18} height={34} rx={7} fill={PAL.mustard} />
          <rect x={574} y={738} width={18} height={34} rx={7} fill={PAL.mustard} />
        </g>
      </g>
      <path d={tornRect(340, 880, 400, 124, 'booth', 4)} fill="#0e0c18" />
      <path d={tornRect(350, 884, 380, 14, 'booth-top', 2)} fill={mix('#3a3450', PAL.mustard, glow)} />
      {Array.from({length: 9}, (_, i) => (
        <rect key={i} x={378 + i * 38} y={930} width={20} height={44} rx={3} fill={mix('#2a2438', [PAL.mustard, PAL.orange, PAL.magenta, PAL.cyan][i % 4], i / 9 < energy ? 0.5 + 0.5 * kick : 0)} />
      ))}

      {/* piso */}
      <g transform={`translate(0 ${floorShake})`}>
        <path d={`M250,${fy0} L830,${fy0} L1080,${fy1} L0,${fy1} Z`} fill="#141120" />
        {floorTiles}
        {on.has('bass') && mood !== 'dead' && (
          <g stroke={PAL.orange} strokeWidth={4} fill="none" strokeOpacity={0.4 + 0.6 * e.bass} strokeLinecap="round">
            {[0, 1, 2].map((k) => (
              <path key={k} d={`M${200 - k * 22},${1020 + k * 26} l-12,-10 l12,-10 l-12,-10`} transform={`translate(${-6 * e.bass} 0)`} />
            ))}
            {[0, 1, 2].map((k) => (
              <path key={k} d={`M${880 + k * 22},${1020 + k * 26} l12,-10 l-12,-10 l12,-10`} transform={`translate(${6 * e.bass} 0)`} />
            ))}
          </g>
        )}
      </g>

      {/* público */}
      {CROWD.map((row, ri) =>
        row.map((pp, i) => {
          const mv = moveOf(pp);
          let dy = -amp * mv * pp.s * bounce(b * bounceRate, pp.phase);
          let tilt = mood === 'dead' ? (random(`tilt${ri}${i}`) - 0.5) * 16 * interpolate(local, [0.5, 1.5], [0, 1], clamp) : Math.sin((b + pp.phase * 4) * Math.PI) * 2 * (amp > 0 ? 1 : 0);
          if (pp.dancer && l.firstAt !== undefined) {
            // el primero en animarse: quieto hasta firstAt, luego en el beat
            const go = interpolate(local, [l.firstAt, l.firstAt + 0.3], [0, 1], clamp);
            dy = -18 * pp.s * bounce(b) * go;
            tilt = 13 * Math.sin(b * Math.PI) * go;
          } else if (pp.dancer) {
            // baila a su ritmo, incluso cuando ya no hay música
            dy = -14 * pp.s * Math.abs(Math.sin(local * 5.3));
            tilt = 16 * Math.sin(local * 3.1);
          } else tilt *= mv;
          const {light, lit} = crowdLight(pp, ri);
          const up = pp.arms < armsLevel ? mv * Math.min(1, 0.6 + 0.4 * (mood === 'drop' ? bounce(b, pp.phase) : kick)) : 0;
          return <PersonView key={`${ri}-${i}`} p={pp} dy={dy} tilt={tilt} armsUp={up} rim={lit > 0.3 ? mix(light, '#ffffff', 0.55) : rim} rimO={Math.max(rimO * ROWS[ri].light + 0.05, lit)} light={light} lit={lit} />;
        }),
      )}

      {/* «en la cabeza»: celulares y globos de pensamiento; se van cuando la persona empieza a bailar */}
      {(l.mind ?? 0) > 0 &&
        CROWD.slice(1, 4).map((row, ri) =>
          row.map((pp, i) => {
            if (pp.dancer) return null;
            const o = (l.mind ?? 0) * (1 - moveOf(pp)) * interpolate(t, [0.15 + (i % 5) * 0.09 + ri * 0.12, 0.45 + (i % 5) * 0.09 + ri * 0.12], [0, 1], clamp);
            const hy = pp.y - 52 * pp.s;
            const k = `th${ri}-${i}`;
            if (pp.arms < 0.3) {
              return (
                <g key={k} opacity={o}>
                  <rect x={pp.x + 24 * pp.s} y={hy - 4 * pp.s} width={24 * pp.s} height={40 * pp.s} rx={4 * pp.s} fill={PAL.ink} />
                  <rect x={pp.x + 27 * pp.s} y={hy} width={18 * pp.s} height={30 * pp.s} rx={2 * pp.s} fill="#9fe8ff" opacity={0.85} />
                  <circle cx={pp.x + 36 * pp.s} cy={hy + 15 * pp.s} r={40 * pp.s} fill="#9fe8ff" opacity={0.12} />
                </g>
              );
            }
            if (ri !== 0 && random(k) < 0.55) return <Thought key={k} x={pp.x + 30 * pp.s} y={hy - 92 * pp.s} icon={random(k + 'i') < 0.5 ? '?' : '…'} s={pp.s * 1.2} o={o} seed={k} />;
            return null;
          }),
        )}
      {(l.mind ?? 0) > 0 &&
        THOUGHTS.map((th, i) => {
          const row = CROWD[th.row + 1];
          const pp = row.reduce((a, c) => (Math.abs(c.x - th.x) < Math.abs(a.x - th.x) ? c : a));
          const o = (l.mind ?? 0) * (1 - moveOf(pp)) * interpolate(t, [0.5 + i * 0.35, 0.8 + i * 0.35], [0, 1], clamp);
          return <Thought key={th.text} x={th.x} y={pp.y - 52 * pp.s - 120} text={th.text} s={1} o={o} seed={th.text} />;
        })}

      {/* foco sobre el primero que se anima */}
      {spot > 0.01 && (
        <g style={{mixBlendMode: 'screen'}}>
          <polygon points={`318,604 352,604 ${FIRST.x + 150},${FIRST.y + 90} ${FIRST.x - 150},${FIRST.y + 90}`} fill={PAL.cream} opacity={0.2 * spot} />
          <ellipse cx={FIRST.x} cy={FIRST.y + 60} rx={170} ry={46} fill={PAL.cream} opacity={0.22 * spot} />
        </g>
      )}

      {/* láseres (encima del público, como en un club de verdad) */}
      {laserO > 0 && (
        <g mask="url(#laser-mask)" style={{mixBlendMode: 'screen'}}>
          {[270, 540, 810].map((ex, ei) =>
            [0, 1, 2, 3].map((k) => {
              const dir = ei === 1 ? 1 : ei === 0 ? 1 : -1;
              const a = ((90 + (k - 1.5) * 16 + sweep * dir + (ei - 1) * 18) * Math.PI) / 180;
              const half = 0.012;
              const L = 1700;
              const col = (k + ei) % 2 ? PAL.magenta : PAL.cyan;
              return (
                <g key={`${ei}-${k}`}>
                  <polygon
                    points={`${ex},560 ${ex + Math.cos(a - half) * L},${560 + Math.sin(a - half) * L} ${ex + Math.cos(a + half) * L},${560 + Math.sin(a + half) * L}`}
                    fill={col}
                    opacity={laserO * 0.55}
                  />
                  <line x1={ex} y1={560} x2={ex + Math.cos(a) * L} y2={560 + Math.sin(a) * L} stroke="#fff" strokeOpacity={laserO * 0.7} strokeWidth={3} />
                </g>
              );
            }),
          )}
        </g>
      )}

      {confetti}

      {/* destello (suave: nada de flashes de pantalla completa fuertes) */}
      <rect x={-200} y={-200} width={1480} height={2320} fill="#fff" opacity={flash * 0.06 + dropFlash} />

      {c && calloutP > 0 && (
        <g opacity={Math.min(1, calloutP * 1.5)}>
          <path d={`M${c.at[0]},${c.at[1]} L${c.at[0] + (c.to[0] - c.at[0]) * Math.min(1, calloutP)},${c.at[1] + (c.to[1] - c.at[1]) * Math.min(1, calloutP)}`} stroke={PAL.cream} strokeWidth={4} strokeDasharray="2 10" strokeLinecap="round" />
          <circle cx={c.to[0]} cy={c.to[1]} r={10 * calloutP} fill="none" stroke={PAL.cream} strokeWidth={4} />
          <g transform={`translate(${c.at[0]} ${c.at[1]}) scale(${calloutP}) rotate(-3)`}>
            <path d={tornRect(-c.text.length * 10.5 - 26, -30, c.text.length * 21 + 52, 60, 'co' + c.text, 3, 12)} fill={PAL.cream} />
            <rect x={-c.text.length * 10.5 - 26} y={-30} width={10} height={60} fill={c.color ?? PAL.mustard} />
            <text x={6} y={10} textAnchor="middle" fontFamily={fonts.mono} fontWeight={500} fontSize={30} fill={PAL.ink} letterSpacing={1}>
              {c.text}
            </text>
          </g>
        </g>
      )}
    </svg>
  );
};

// ---------- encabezado tipo reproductor ----------
export const PlayerHeader: React.FC<NonNullable<Scene['player']>> = ({title, kicker, stems, cut, add, build, y = 0, chipsOnly, meter}) => {
  const {b, local, lb, bpm} = useSong();
  const on = new Set(stems);
  const e = stemEnvs(b, on);
  const env: Record<Stem, number> = {kick: e.kick, bass: e.bass, perc: Math.max(e.perc, e.hat * 0.6), synth: e.synth};
  const chipW = 228;
  return (
    <AbsoluteFill style={{pointerEvents: 'none', transform: y ? `translateY(${y}px)` : undefined}}>
      {!chipsOnly && <>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 178,
          width: 1080,
          height: 322,
          background: PAL.ink,
          clipPath: tornPolygon(1080, 322, 'player', ['bottom'], 9),
          filter: 'drop-shadow(0 10px 14px rgba(0,0,0,0.5))',
        }}
      />
      <div style={{position: 'absolute', left: 44, top: 228, right: 44, display: 'flex', justifyContent: 'space-between', fontFamily: fonts.mono, fontSize: 26, letterSpacing: 6, color: 'rgba(244,238,223,0.72)'}}>
        <span>{kicker}</span>
        <span style={{display: 'flex', alignItems: 'center', gap: 12}}>
          <span style={{width: 16, height: 16, borderRadius: 8, background: on.has('kick') ? PAL.red : '#4a4560', opacity: on.has('kick') ? 0.35 + 0.65 * e.kick : 1}} />
          {Math.round(bpm)} BPM
        </span>
      </div>
      <div style={{position: 'absolute', left: 40, top: 266, fontFamily: fonts.extended, fontWeight: 800, fontSize: 74, color: PAL.cream, letterSpacing: -1, whiteSpace: 'nowrap'}}>
        {title}
      </div>
      </>}
      {meter && <TempoMeter from={meter.from} to={meter.to} bpm={bpm} kick={e.kick} />}
      {!meter && ORDER.map((s, i) => {
        const x = 44 + i * (chipW + 12);
        const isCut = cut?.stem === s;
        const strike = isCut ? interpolate(local, [cut!.at, cut!.at + 0.22], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)}) : on.has(s) ? 0 : 1;
        const alive = on.has(s) && strike < 1;
        const off = !alive;
        const charge = build && off ? Math.min(1, lb / 7.5) : 0;
        const ready = build && off ? charge : 0;
        const pop = add === s ? interpolate(local, [0, 0.3], [1.3, 1], {...clamp, easing: Easing.out(Easing.back(2))}) : 1;
        return (
          <div key={s} style={{position: 'absolute', left: x, top: 384, width: chipW, height: 74, transform: `scale(${pop})`}}>
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: off ? '#262235' : PAL.cream,
                clipPath: tornPolygon(chipW, 74, 'chip' + s, undefined, 3, 12),
                transform: `rotate(${(i % 2 ? 1 : -1) * 1.2}deg)`,
              }}
            >
              {ready > 0 && <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: `${ready * 100}%`, background: STEM_COLOR[s], opacity: 0.35}} />}
              <div style={{position: 'absolute', left: 13, top: 26, width: 20, height: 20, background: off ? '#4a4560' : STEM_COLOR[s], border: s === 'perc' && !off ? `3px solid ${PAL.ink}` : undefined, boxSizing: 'border-box'}} />
              <div style={{position: 'absolute', left: 42, top: 21, fontFamily: fonts.extended, fontWeight: 800, fontSize: 25, color: off ? '#6f6a86' : PAL.ink}}>
                {STEM_NAME[s]}
              </div>
              <div style={{position: 'absolute', right: 13, bottom: 18, display: 'flex', alignItems: 'flex-end', gap: 3, height: 38}}>
                {[0, 1, 2, 3].map((k) => {
                  const v = off ? (build ? ready * hitEnv(lb, 2, 0, 6) : 0) : env[s];
                  const hgt = 6 + 32 * v * (0.45 + 0.55 * random(`m${s}${k}${Math.floor(b * 4)}`));
                  return <div key={k} style={{width: 5, height: hgt, background: off ? '#6f6a86' : PAL.ink}} />;
                })}
              </div>
            </div>
            {strike > 0 && ready < 1 && (
              <svg width={chipW + 20} height={74} style={{position: 'absolute', left: -10, top: 0, overflow: 'visible', opacity: 1 - ready}}>
                <path
                  d={`M6,52 Q${chipW / 2},${30} ${chipW + 14},18`}
                  stroke={PAL.red}
                  strokeWidth={9}
                  strokeLinecap="round"
                  fill="none"
                  pathLength={1}
                  strokeDasharray={1}
                  strokeDashoffset={1 - strike}
                />
              </svg>
            )}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/** Medidor de tempo: una regla de papel de `from` a `to` BPM con la aguja en el tempo actual. */
const TempoMeter: React.FC<{from: number; to: number; bpm: number; kick: number}> = ({from, to, bpm, kick}) => {
  const x0 = 60;
  const x1 = 760;
  const pos = (v: number) => x0 + ((Math.min(to, Math.max(from, v)) - from) / (to - from)) * (x1 - x0);
  const ticks = Array.from({length: to - from + 1}, (_, i) => from + i);
  const fill = pos(bpm);
  return (
    <svg width={1080} height={120} style={{position: 'absolute', left: 0, top: 378, overflow: 'visible'}}>
      <path d={tornRect(x0 - 16, 14, x1 - x0 + 32, 56, 'meter', 3, 12)} fill="#262235" />
      <rect x={x0} y={26} width={Math.max(0, fill - x0)} height={32} fill={mix(PAL.mustard, PAL.cyan, (bpm - from) / (to - from))} />
      {ticks.map((v) => (
        <line key={v} x1={pos(v)} y1={v % 2 === 0 ? 20 : 30} x2={pos(v)} y2={64} stroke={PAL.ink} strokeOpacity={0.55} strokeWidth={v % 2 === 0 ? 4 : 2} />
      ))}
      {[from, 120, 124, to].filter((v, i, a) => a.indexOf(v) === i && v >= from && v <= to).map((v) => (
        <text key={v} x={pos(v)} y={100} textAnchor="middle" fontFamily={fonts.mono} fontSize={24} fill="rgba(244,238,223,0.7)">
          {v}
        </text>
      ))}
      <g transform={`translate(${fill} 0)`}>
        <polygon points="-14,0 14,0 0,22" fill={PAL.red} />
        <rect x={-3} y={14} width={6} height={56} fill={PAL.red} />
      </g>
      <text x={1020} y={66} textAnchor="end" fontFamily={fonts.extended} fontWeight={800} fontSize={64} fill={PAL.cream} opacity={0.85 + 0.15 * kick}>
        {Math.round(bpm)}
      </text>
    </svg>
  );
};

// ---------- texto en el beat ----------
const norm = (w: string) => w.toLowerCase().replace(/[¿?¡!.,:…]/g, '');

export const BeatLines: React.FC<NonNullable<Scene['beatLines']>> = ({lines, hi = [], color, at = 0, step = 0.5, y = 1438, style, times}) => {
  const riso = style === 'riso';
  const noche = style === 'noche';
  const hiColor = color ?? (noche ? '#5a34ff' : riso ? '#ff4f9a' : PAL.mustard);
  const {local, beat, fps} = useSong();
  const his = new Set(hi.map(norm));
  const maxChars = Math.max(...lines.map((l) => l.length));
  const size = style === 'noche' ? Math.min(64, 780 / (maxChars * 0.58)) : Math.min(58, 760 / (maxChars * 0.74));
  let idx = 0;
  const gap = times ? 0.25 : step * beat;
  const first = times ? times[0] : at;
  const boxO = interpolate(local, [first - gap - 3 / fps, first - gap], [0, 1], clamp);
  return (
    <AbsoluteFill style={{pointerEvents: 'none', opacity: boxO}}>
      <div
        style={{
          position: 'absolute',
          left: 58,
          top: y - 92,
          width: 852,
          height: 184,
          background: noche ? '#c6ff3a' : riso ? '#f2ecdf' : PAL.ink,
          clipPath: noche ? undefined : tornPolygon(852, 184, 'lines', undefined, 7, 14),
          borderRadius: noche ? 14 : undefined,
          boxShadow: noche ? '10px 12px 0 #0b0b0e' : undefined,
          transform: noche ? 'rotate(-2deg)' : 'rotate(-1deg)',
        }}
      />
      <div style={{position: 'absolute', left: 58, width: 852, top: y - 92, height: 184, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: 4, transform: noche ? 'rotate(-2deg)' : 'rotate(-1deg)'}}>
        {lines.map((line, li) => (
          <div key={li} style={{display: 'flex', gap: size * 0.32, whiteSpace: 'nowrap'}}>
            {line.split(' ').map((w, wi) => {
              const ti = times ? (times[idx] ?? times[times.length - 1]) : at + idx * gap;
              idx++;
              const k = interpolate(local, [ti, ti + 4 / fps], [0, 1], clamp);
              const ghost = local >= ti - gap && local < ti;
              const isHi = his.has(norm(w));
              const opacity = k > 0 ? 1 : ghost ? 0.22 : 0;
              return (
                <span
                  key={wi}
                  style={{
                    fontFamily: noche ? fonts.ui : fonts.extended,
                    fontWeight: noche ? 700 : isHi ? 800 : 500,
                    fontStyle: undefined,
                    fontSize: size,
                    color: k > 0 ? (isHi ? hiColor : noche ? '#0b0b0e' : riso ? '#2756c9' : PAL.cream) : noche ? '#8fb82c' : riso ? '#b9b3a6' : '#8a84a3',
                    mixBlendMode: riso ? 'multiply' : undefined,
                    textShadow: riso && k > 0 ? `3px 3px 0 ${isHi ? 'rgba(39,86,201,0.55)' : 'rgba(255,79,154,0.45)'}` : undefined,
                    opacity,
                    display: 'inline-block',
                    transform: `scale(${k > 0 ? 1.08 - 0.08 * k : 1}) translateY(${(1 - k) * 6}px)`,
                  }}
                >
                  {w}
                </span>
              );
            })}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// ---------- corazón de papel ----------
function heartPath(cx: number, cy: number, size: number, seed: string) {
  const pts: string[] = [];
  const n = 90;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const x = 16 * Math.sin(a) ** 3;
    const y = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a));
    const j = 1 + (random(`${seed}${i}`) - 0.5) * 0.025;
    pts.push(`${(cx + (x * size * j) / 34).toFixed(1)},${(cy + (y * size * j) / 34).toFixed(1)}`);
  }
  return 'M' + pts.join('L') + 'Z';
}

/** Forma de un latido en el electrocardiograma (fase 0–1 dentro del latido). */
function ecg(ph: number) {
  const g = (c: number, w: number, a: number) => a * Math.exp(-(((ph - c) / w) ** 2));
  return g(0.12, 0.03, -10) + g(0.25, 0.008, 18) + g(0.28, 0.012, -70) + g(0.31, 0.01, 26) + g(0.52, 0.05, -16);
}

export const Heart: React.FC<{l: HeartLayer}> = ({l}) => {
  const {local} = useSong();
  const at = l.at ?? 0;
  if (local < at) return null;
  const tt = local - at;
  const hb = (tt * l.bpm) / 60;
  const pulse = hitEnv(hb, 1, 0, 9) + 0.55 * hitEnv(hb, 1, 0.22, 11);
  const enter = interpolate(tt, [0, 0.35], [0.2, 1], {...clamp, easing: Easing.out(Easing.back(1.8))});
  const sc = enter * (1 + 0.08 * pulse);
  const {x, y, size} = l;
  const W = size * 2.3;
  const H = 130;
  const ey = y + size * 1.05;
  const pts: string[] = [];
  for (let px = 0; px <= W - 40; px += 4) {
    const time = tt - (W - 40 - px) / 300;
    const ph = ((time * l.bpm) / 60) % 1;
    const v = time < 0 ? 0 : ecg(ph < 0 ? ph + 1 : ph);
    pts.push(`${(x - W / 2 + 20 + px).toFixed(1)},${(ey + 10 + v).toFixed(1)}`);
  }
  return (
    <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
      <g opacity={interpolate(tt, [0, 0.2], [0, 1], clamp)} transform={`rotate(-2 ${x} ${y})`}>
        <path d={tornRect(x - size * 1.15, y - size * 0.95, size * 2.3, size * 1.75, 'heart-card', 6)} fill="#000" opacity={0.35} transform="translate(0 12)" />
        <path d={tornRect(x - size * 1.15, y - size * 0.95, size * 2.3, size * 1.75, 'heart-card', 6)} fill={PAL.cream} />
      </g>
      <g transform={`translate(${x} ${y}) scale(${sc}) translate(${-x} ${-y})`}>
        <path d={heartPath(x, y + 8, size, 'heart-shadow')} fill="#000" opacity={0.35} />
        <path d={heartPath(x, y, size, 'heart')} fill={PAL.red} />
        <path d={heartPath(x - size * 0.28, y - size * 0.2, size * 0.32, 'heart-hi')} fill="#ff8a80" opacity={0.55} />
      </g>
      <g opacity={interpolate(tt, [0.2, 0.5], [0, 1], clamp)}>
        <path d={tornRect(x - W / 2, ey - H / 2, W, H, 'ecg', 4)} fill={PAL.ink} />
        {Array.from({length: Math.floor(W / 40)}, (_, i) => (
          <line key={i} x1={x - W / 2 + 20 + i * 40} y1={ey - H / 2 + 10} x2={x - W / 2 + 20 + i * 40} y2={ey + H / 2 - 10} stroke="#ff8a80" strokeOpacity={0.12} />
        ))}
        <polyline points={pts.join(' ')} fill="none" stroke={PAL.cream} strokeWidth={4} strokeLinejoin="round" />
        {l.label && (
          <text x={x - W / 2 + 22} y={ey - H / 2 + 30} fontFamily={fonts.mono} fontSize={22} fill={PAL.cream} opacity={0.75} letterSpacing={3}>
            {l.label}
          </text>
        )}
      </g>
    </svg>
  );
};
