import React from 'react';
import {interpolate, random} from 'remotion';
import type {BodyLayer} from '../types';
import {bounce, hitEnv, useSong} from '../lib/song';
import {fonts} from '../theme';
import {RISO} from './Riso';

// «De la cabeza a los pies»: una persona gigante de papel en risografía que la cámara recorre de arriba abajo.
// El mundo mide 1080 de ancho; cabeza en y≈250–1100, playera 1330–3050, piernas hasta 4730, pies ≈4800, piso 4880.

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const MUL: React.CSSProperties = {mixBlendMode: 'multiply'};
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const SCREEN_CY = 900; // el punto que sigue la cámara queda un poco arriba del centro (abajo van los textos)

/** Interpolación cúbica monótona (Fritsch–Carlson): la cámara nunca se pasa de un punto ni rebota. */
function mono(xs: number[], ys: number[], x: number) {
  const n = xs.length;
  if (n === 1 || x <= xs[0]) return ys[0];
  if (x >= xs[n - 1]) return ys[n - 1];
  const d: number[] = [];
  for (let k = 0; k < n - 1; k++) d.push((ys[k + 1] - ys[k]) / (xs[k + 1] - xs[k]));
  const m: number[] = [d[0]];
  for (let k = 1; k < n - 1; k++) m.push(d[k - 1] * d[k] <= 0 ? 0 : (d[k - 1] + d[k]) / 2);
  m.push(d[n - 2]);
  for (let k = 0; k < n - 1; k++) {
    if (d[k] === 0) {
      m[k] = 0;
      m[k + 1] = 0;
      continue;
    }
    const a = m[k] / d[k];
    const b = m[k + 1] / d[k];
    const h = a * a + b * b;
    if (h > 9) {
      const tau = 3 / Math.sqrt(h);
      m[k] = tau * a * d[k];
      m[k + 1] = tau * b * d[k];
    }
  }
  let k = 0;
  while (x > xs[k + 1]) k++;
  const h = xs[k + 1] - xs[k];
  const t = (x - xs[k]) / h;
  const t2 = t * t;
  const t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * ys[k] + (t3 - 2 * t2 + t) * h * m[k] + (-2 * t3 + 3 * t2) * ys[k + 1] + (t3 - t2) * h * m[k + 1];
}

export function cameraAt(path: BodyLayer['path'], b: number) {
  const bs = path.map((p) => p.b);
  return {
    x: mono(bs, path.map((p) => p.x), b),
    y: mono(bs, path.map((p) => p.y), b),
    s: Math.exp(mono(bs, path.map((p) => Math.log(p.s)), b)),
    punch: interpolate(b, bs, path.map((p) => p.punch ?? 0.025), clamp),
  };
}

function heartPath(cx: number, cy: number, r: number) {
  return `M${cx},${cy + r * 0.95} C${cx - r * 1.5},${cy + r * 0.05} ${cx - r * 1.05},${cy - r * 1.05} ${cx},${cy - r * 0.42} C${cx + r * 1.05},${cy - r * 1.05} ${cx + r * 1.5},${cy + r * 0.05} ${cx},${cy + r * 0.95} Z`;
}

/** latido doble (lub-dub) */
function lubDub(t: number, bpm: number) {
  const p = ((t * bpm) / 60) % 1;
  return Math.exp(-p * 14) + 0.6 * Math.exp(-Math.max(0, p - 0.18) * 14) * (p > 0.18 ? 1 : 0);
}

type Look = {shirt: string; pants: string; skin: string; hair: string; shoe: string};
const MAIN: Look = {shirt: RISO.blue, pants: RISO.deep, skin: '#f9b9c9', hair: RISO.ink, shoe: RISO.yellow};
const OTHERS: Array<Look & {ox: number; ph: number}> = [
  {ox: -1150, ph: 0.12, shirt: RISO.pink, pants: RISO.blue, skin: '#d99a74', hair: RISO.ink, shoe: RISO.yellow},
  {ox: 1150, ph: -0.08, shirt: RISO.yellow, pants: RISO.blue, skin: '#8d5a3b', hair: RISO.ink, shoe: RISO.pink},
  {ox: -2300, ph: 0.2, shirt: RISO.blue, pants: RISO.pink, skin: '#f0c4a0', hair: '#5a3a2a', shoe: RISO.yellow},
  {ox: 2300, ph: -0.15, shirt: RISO.pink, pants: RISO.deep, skin: '#b5764f', hair: RISO.ink, shoe: RISO.yellow},
];

const THOUGHTS: Array<[number, number, string, number]> = [
  [420, 300, '¿me veo raro?', -6],
  [700, 380, '¿y si me ven?', 5],
  [380, 500, 'nadie está bailando', 3],
  [690, 560, '¿qué hago con las manos?', -4],
  [330, 850, 'mañana madrugo', 4],
  [760, 905, 'mejor me siento', -3],
];

/** Una persona de frente. `move` 0–1 cuánto baila, `drop` 0–1 brazos arriba y pisotones. */
const Figure: React.FC<{look: Look; ox: number; ph: number; move: number; drop: number; b: number; t: number; heartBpm: number; kick: number; main?: boolean; happy: number}> = ({look, ox, ph, move, drop, b, t, heartBpm, kick, main, happy}) => {
  const bob = Math.max(move, drop) * bounce(b, ph);
  const dy = (22 + 22 * drop) * bob; // se agacha en cada beat
  const tilt = move * 4 * Math.sin(Math.PI * (b + ph));
  const arms = [-1, 1].map((s) => {
    const sx = 540 + s * 315;
    const sy = 1380 + dy;
    const swing = Math.sin(Math.PI * (b + ph) + (s > 0 ? Math.PI : 0));
    // ángulos desde «colgando hacia abajo», positivos hacia afuera
    const upHang = 9;
    const foreHang = 5;
    const upGroove = 28 + 14 * bob;
    const foreGroove = upGroove + 70 + 35 * swing;
    const upDrop = 150 + 10 * swing;
    const foreDrop = 165 + 12 * swing;
    const mv = Math.min(1, move);
    const ua = (lerp(lerp(upHang, upGroove, mv), upDrop, drop) * Math.PI) / 180;
    const fa = (lerp(lerp(foreHang, foreGroove, mv), foreDrop, drop) * Math.PI) / 180;
    const ex = sx + s * Math.sin(ua) * 620;
    const ey = sy + Math.cos(ua) * 620;
    const hx = ex + s * Math.sin(fa) * 560;
    const hy = ey + Math.cos(fa) * 560;
    return {s, sx, sy, ex, ey, hx, hy};
  });
  const legs = [-1, 1].map((s) => {
    const hx = 540 + s * 150;
    const hy = 3080 + dy;
    const lift = (move > 0.5 || drop > 0 ? 1 : 0) * 50 * Math.max(0, Math.sin(Math.PI * (b + ph) + (s > 0 ? Math.PI : 0)));
    const ax = 540 + s * 165;
    const ay = 4730 - lift;
    const knee = s * (20 + 90 * bob);
    return {s, hx, hy, ax, ay, knee, lift};
  });
  const beat = lubDub(t, heartBpm);
  return (
    <g transform={`translate(${ox} 0)`}>
      {/* sombra en el piso */}
      <ellipse cx={540} cy={4880} rx={420} ry={40} fill={RISO.ink} opacity={0.12} />
      {/* piernas */}
      {legs.map((l) => (
        <path key={l.s} d={`M${l.hx},${l.hy} Q${(l.hx + l.ax) / 2 + l.knee},${(l.hy + l.ay) / 2} ${l.ax},${l.ay}`} stroke={look.pants} strokeWidth={230} fill="none" style={MUL} />
      ))}
      {legs.map((l) => (
        <g key={l.s} transform={`rotate(${-l.s * l.lift * 0.25} ${l.ax} ${l.ay + 60})`}>
          <rect x={l.ax - 150 + l.s * 30} y={l.ay - 10} width={300} height={130} rx={60} fill={look.shoe} style={MUL} />
          <rect x={l.ax - 150 + l.s * 30} y={l.ay + 90} width={300} height={34} rx={17} fill={RISO.paper} />
          <path d={`M${l.ax - 60 + l.s * 30},${l.ay + 30} l40,0 M${l.ax - 50 + l.s * 30},${l.ay + 60} l40,0`} stroke={RISO.ink} strokeWidth={8} opacity={0.6} />
        </g>
      ))}
      {/* cintura */}
      <rect x={225} y={2990 + dy} width={630} height={150} rx={30} fill={look.pants} style={MUL} />
      <rect x={225} y={2990 + dy} width={630} height={34} fill={RISO.ink} opacity={0.5} />
      <g transform={`rotate(${tilt * 0.5} 540 ${2200 + dy})`}>
        {/* brazos (detrás de la playera para el hombro, adelante para el antebrazo) */}
        {arms.map((a) => (
          <g key={a.s}>
            <line x1={a.sx} y1={a.sy} x2={a.ex} y2={a.ey} stroke={look.shirt} strokeWidth={150} strokeLinecap="round" style={MUL} />
            <line x1={a.ex} y1={a.ey} x2={a.hx} y2={a.hy} stroke={look.skin} strokeWidth={112} strokeLinecap="round" />
            <circle cx={a.hx} cy={a.hy} r={82} fill={look.skin} stroke={RISO.ink} strokeOpacity={0.2} strokeWidth={6} />
          </g>
        ))}
        {/* cuello y playera */}
        <rect x={468} y={1040 + dy} width={144} height={340} fill={look.skin} />
        <path d={`M195,${1350 + dy} Q540,${1270 + dy} 885,${1350 + dy} L860,${3050 + dy} L220,${3050 + dy} Z`} fill={look.shirt} style={MUL} />
        <path d={`M455,${1322 + dy} Q540,${1420 + dy} 625,${1322 + dy}`} stroke={look.skin} strokeWidth={36} fill="none" />
        {/* estampado: corazón en un parche de papel, con el anillo de la música alrededor */}
        <circle cx={540} cy={1950 + dy} r={240} fill={RISO.paper} />
        <circle cx={540} cy={1950 + dy} r={240 * (1 + 0.1 * kick)} fill="none" stroke={RISO.pink} strokeWidth={18} opacity={0.4 + 0.6 * kick} style={MUL} />
        <g transform={`translate(540 ${1950 + dy}) scale(${1 + 0.16 * beat}) translate(-540 ${-(1950 + dy)})`}>
          <path d={heartPath(552, 1965 + dy, 130)} fill={RISO.blue} opacity={0.35} style={MUL} />
          <path d={heartPath(540, 1955 + dy, 130)} fill={RISO.pink} />
        </g>
        {/* cabeza */}
        <g transform={`rotate(${tilt} 540 ${1100 + dy})`}>
          <ellipse cx={540} cy={600 + dy} rx={345} ry={335} fill={look.hair} style={MUL} />
          {[-1, 1].map((s) => (
            <g key={s}>
              <ellipse cx={540 + s * 300} cy={760 + dy} rx={62} ry={100} fill={look.skin} />
              <path d={`M${540 + s * 300 - s * 10},${715 + dy} q${s * 30},40 0,90`} stroke={RISO.pink} strokeWidth={14} fill="none" style={MUL} />
            </g>
          ))}
          <ellipse cx={540} cy={760 + dy} rx={300} ry={350} fill={look.skin} />
          <path d={`M245,${640 + dy} Q330,${430 + dy} 540,${470 + dy} Q750,${430 + dy} 835,${640 + dy} Q820,${420 + dy} 540,${380 + dy} Q260,${420 + dy} 245,${640 + dy} Z`} fill={look.hair} style={MUL} />
          {main ? <Face dy={dy} happy={happy} t={t} /> : <Face dy={dy} happy={1} t={t} />}
        </g>
      </g>
    </g>
  );
};

const Face: React.FC<{dy: number; happy: number; t: number}> = ({dy, happy, t}) => {
  const worry = 1 - happy;
  const look = Math.sin(t * 1.7) > 0 ? 1 : -1; // voltea a los lados, nervioso
  return (
    <g>
      {/* preocupado */}
      <g opacity={worry}>
        {[-1, 1].map((s) => (
          <g key={s}>
            <ellipse cx={540 + s * 120} cy={720 + dy} rx={56} ry={42} fill={RISO.paper} />
            <circle cx={540 + s * 120 + look * 22} cy={712 + dy} r={22} fill={RISO.ink} />
            <path d={`M${540 + s * 70},${630 + dy} L${540 + s * 175},${650 + dy}`} stroke={RISO.ink} strokeWidth={14} strokeLinecap="round" />
          </g>
        ))}
        <path d={`M480,${905 + dy} q15,-14 30,0 t30,0 t30,0`} stroke={RISO.ink} strokeWidth={10} fill="none" strokeLinecap="round" />
      </g>
      {/* feliz */}
      <g opacity={happy}>
        {[-1, 1].map((s) => (
          <g key={s}>
            <path d={`M${540 + s * 120 - 50},${725 + dy} Q${540 + s * 120},${670 + dy} ${540 + s * 120 + 50},${725 + dy}`} stroke={RISO.ink} strokeWidth={14} fill="none" strokeLinecap="round" />
            <circle cx={540 + s * 175} cy={830 + dy} r={42} fill={RISO.pink} opacity={0.45} style={MUL} />
          </g>
        ))}
        <path d={`M445,${870 + dy} Q540,${1000 + dy} 635,${870 + dy} Z`} fill={RISO.ink} />
        <path d={`M480,${930 + dy} Q540,${965 + dy} 600,${930 + dy} Q540,${990 + dy} 480,${930 + dy} Z`} fill={RISO.pink} />
      </g>
      <path d={`M525,${770 + dy} q25,40 -5,60`} stroke={RISO.pink} strokeWidth={12} fill="none" strokeLinecap="round" style={MUL} />
    </g>
  );
};

export const Body: React.FC<{l: BodyLayer}> = ({l}) => {
  const {b, t, local, bpm, lb, fps} = useSong();
  const cam = cameraAt(l.path, b);
  const kick = hitEnv(b, 1, 0, 7);
  const drop = l.drop ?? 0;
  // `move` va de [0] a [1] a lo largo de la escena (8 beats locales = dos compases)
  const moveK = l.moveRange ? Math.min(1, Math.max(0, (b - l.moveRange[0]) / (l.moveRange[1] - l.moveRange[0]))) : Math.min(1, lb / (l.moveBeats ?? 8));
  const move = l.move ? lerp(l.move[0], l.move[1], moveK) : 0;
  const happy = interpolate(move, [0.3, 0.36], [0, 1], clamp);
  const scale = cam.s * (1 + cam.punch * kick);
  const rot = 0.7 * Math.sin(t * 0.9) + drop * 1.2 * Math.sin(Math.PI * b);
  // golpes de cámara en el drop: pequeño salto vertical en cada beat
  const jolt = drop * 10 * kick;
  const heartBpm = l.heartBpm ?? 72;
  const blowT = l.blowBeat !== undefined ? ((b - l.blowBeat) * 60) / bpm : l.blowAt !== undefined ? local - l.blowAt : -1;
  const blowK = l.blowBeat !== undefined || l.blowAt !== undefined ? interpolate(blowT, [0, 1.4], [0, 1], clamp) : 0;
  // desenfoque de movimiento: cuánto se movió la cámara (en pixeles de pantalla) desde el cuadro anterior
  const prev = cameraAt(l.path, b - bpm / 60 / fps);
  const blurY = Math.min(16, Math.abs(cam.y - prev.y) * cam.s * 0.3);
  const blurX = Math.min(16, Math.abs(cam.x - prev.x) * cam.s * 0.3);
  const blurZ = Math.min(6, Math.abs(Math.log(cam.s / prev.s)) * 60);
  const blurred = blurX + blurY + blurZ > 0.8;
  const step = Math.floor(b * 4) % 16;

  return (
    <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0}}>
      <defs>
        <pattern id="body-dots" width={64} height={64} patternUnits="userSpaceOnUse">
          <circle cx={16} cy={16} r={6} fill={RISO.blue} opacity={0.16} />
          <circle cx={48} cy={48} r={4} fill={RISO.pink} opacity={0.18} />
        </pattern>
        <filter id="body-blur" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation={`${blurX + blurZ} ${blurY + blurZ}`} />
        </filter>
      </defs>
      <g filter={blurred ? 'url(#body-blur)' : undefined} transform={`translate(540 ${SCREEN_CY + jolt}) rotate(${rot}) scale(${scale}) translate(${-cam.x} ${-cam.y})`}>
        <rect x={-4000} y={-3000} width={9000} height={7880} fill="url(#body-dots)" />
        {/* piso: una fila de 16 pasos de secuenciador */}
        <rect x={-4000} y={4880} width={9000} height={3000} fill={RISO.yellow} opacity={0.55} style={MUL} />
        {Array.from({length: 26}, (_, i) => {
          const x = -3360 + i * 300;
          const on = i % 16 === step;
          const lit = drop * (0.25 + 0.5 * kick) + (on ? 0.7 : 0);
          return (
            <g key={i}>
              <rect x={x + 12} y={4900} width={276} height={200} fill={RISO.pink} opacity={Math.min(1, lit)} style={MUL} />
              <rect x={x + 12} y={4900} width={276} height={200} fill="none" stroke={RISO.blue} strokeWidth={8} style={MUL} />
            </g>
          );
        })}
        {l.crowd && OTHERS.map((o) => <Figure key={o.ox} look={o} ox={o.ox} ph={o.ph} move={1} drop={drop} b={b} t={t} heartBpm={76} kick={kick} happy={1} />)}
        <Figure look={MAIN} ox={0} ph={0} move={move} drop={drop} b={b} t={t} heartBpm={heartBpm} kick={kick} main happy={happy} />
        {/* ondas del bombo que entran al oído izquierdo */}
        {l.waves &&
          [0, 0.5].map((off) => {
            const p = (b + off) % 1;
            const r = 70 + 520 * (1 - p);
            const o = (off ? 0.5 : 1) * interpolate(p, [0, 0.15, 1], [0.2, 1, 0.9], clamp);
            return <path key={off} d={`M${240 - r * Math.cos(0.9)},${760 - r * Math.sin(0.9)} A${r},${r} 0 0 0 ${240 - r * Math.cos(0.9)},${760 + r * Math.sin(0.9)}`} stroke={RISO.pink} strokeWidth={22} fill="none" opacity={o} style={MUL} />;
          })}
        {/* pensamientos: papelitos que tiemblan; el bombo los saca volando */}
        {l.thoughts &&
          THOUGHTS.map(([x, y, txt, r], i) => {
            const k = blowK * blowK;
            const jx = Math.sin(t * 13 + i * 2) * 3;
            const w = txt.length * 22 + 60;
            const o = 1 - interpolate(blowK, [0.5, 1], [0, 1], clamp);
            if (o <= 0) return null;
            return (
              <g key={i} opacity={o} transform={`translate(${x + jx + k * (900 + 200 * random(`tx${i}`))} ${y - k * (300 + 300 * random(`ty${i}`))}) rotate(${r + k * 60})`}>
                <rect x={-w / 2 + 8} y={-34} width={w} height={74} fill={RISO.blue} opacity={0.5} style={MUL} />
                <rect x={-w / 2} y={-42} width={w} height={74} fill={RISO.paper} />
                <rect x={-30} y={-56} width={60} height={22} fill={RISO.pink} opacity={0.7} style={MUL} />
                <text x={0} y={8} textAnchor="middle" fontFamily={fonts.mono} fontWeight={600} fontSize={34} fill={RISO.blue}>
                  {txt}
                </text>
              </g>
            );
          })}
        {/* etiquetas junto al corazón */}
        {l.musicTag && <Tag x={395} y={2265} text={`MÚSICA ${Math.round(bpm)}`} color={RISO.pink} />}
        {l.heartTag && <Tag x={690} y={2250} text={l.heartTag} color={RISO.blue} />}
      </g>
    </svg>
  );
};

const Tag: React.FC<{x: number; y: number; text: string; color: string}> = ({x, y, text, color}) => {
  const w = text.length * 24 + 50;
  return (
    <g transform={`translate(${x} ${y}) rotate(-3)`}>
      <rect x={-w / 2} y={-38} width={w} height={70} fill={RISO.paper} stroke={color} strokeWidth={6} />
      <text x={0} y={12} textAnchor="middle" fontFamily={fonts.extended} fontWeight={800} fontSize={34} fill={color}>
        {text}
      </text>
    </g>
  );
};
