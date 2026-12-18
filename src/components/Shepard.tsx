import React from 'react';
import {interpolate, random} from 'remotion';
import type {ShepardLayer} from '../types';
import {hitEnv, useSong} from '../lib/song';
import {fonts} from '../theme';
import {cameraAt} from './Body';

// Estilo «noche de piano»: papel negro, teclas de marfil y ébano, tinta verde ácido y violeta eléctrico.
export const NOCHE = {bg: '#121116', ivory: '#f3eee2', ivoryShade: '#b9b2a2', ebony: '#1b1a21', ebonyEdge: '#3b3947', ink: '#0b0b0e', lime: '#c6ff3a', violet: '#7d5cff', violetDeep: '#4a2fd0'};
const C = NOCHE;

// «La subida infinita»: una escalera de caracol hecha de teclas de piano. Cada escalón es un semitono y cada
// vuelta una octava. La escalera gira (u) y el escalador sube un escalón por beat sin salir de enfrente:
// sube y sube y nunca llega. Las copias del escalador, una vuelta arriba y abajo, son la misma nota en otras
// octavas: con la campana de volumen, la de arriba se apaga y abajo entra otra (el tono de Shepard).

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const SCREEN_CY = 860;
const AX = 540; // eje de la escalera
const BASE = 960; // y del mundo del nivel de la cámara
const P = 460; // altura de una vuelta (una octava)
const R = 360; // radio exterior
const RI = 74; // radio de la columna
const RC = 215; // radio donde pisa el escalador
const E = 0.33; // aplastamiento de la elipse (vista un poco desde arriba)
const T = 24; // grueso de cada escalón
const BLACK = new Set([1, 3, 6, 8, 10]);
const SIGMA = 1.15; // ancho de la campana en octavas (igual que en el audio)
export const bellGain = (m: number) => Math.exp(-0.5 * (m / SIGMA) ** 2);

function trackAt(track: number[][], b: number) {
  const b0 = track[0][0];
  const step = track.length > 1 ? track[1][0] - b0 : 1;
  const x = Math.min(track.length - 1.0001, Math.max(0, (b - b0) / step));
  const i = Math.floor(x);
  const k = x - i;
  const a = track[i];
  const c = track[Math.min(track.length - 1, i + 1)];
  return {u: a[1] + (c[1] - a[1]) * k, g: a[2] + (c[2] - a[2]) * k};
}

/** punto de la escalera → mundo: radio, nivel λ (vueltas), nivel de la cámara g y giro u */
const pt = (r: number, lam: number, ytread: number, u: number) => {
  const a = 2 * Math.PI * (lam - u);
  return [AX + r * Math.sin(a), ytread + E * r * Math.cos(a)] as const;
};

type Face = {depth: number; d: string; fill: string; stroke?: string; sw?: number; op?: number; mul?: boolean};

/** Escalador visto de lado, caminando hacia la derecha. `f` = fase del paso (0–1), `hop` = salto del drop. */
const Climber: React.FC<{x: number; y: number; f: number; arms: number; hop: number; op: number; main?: boolean; seed: string}> = ({x, y, f, arms, hop, op, main, seed}) => {
  const sw = Math.sin(f * Math.PI * 2);
  const lift = Math.max(0, Math.sin(f * Math.PI)) * 16;
  const body = main ? C.lime : random(seed) < 0.5 ? C.lime : '#a8e82a';
  const legA = `M-6,-78 Q${10 + sw * 16},${-44 - lift} ${14 + sw * 22},${-lift * 1.2}`;
  const legB = `M-6,-78 Q${-14 - sw * 12},-40 ${-16 - sw * 18},0`;
  const arm = (s: number) => {
    const ang = interpolate(arms, [0, 1], [s * sw * 0.7 + 0.2, -2.6 + s * 0.25]);
    return `M0,-124 L${(Math.sin(ang) * 58).toFixed(1)},${(-124 + Math.cos(ang) * 58).toFixed(1)}`;
  };
  const line = {stroke: C.ink, strokeLinecap: 'round' as const, fill: 'none'};
  return (
    <g transform={`translate(${x} ${y - hop}) scale(1.35)`} opacity={op}>
      <ellipse cx={0} cy={4} rx={44} ry={9} fill="#000" opacity={0.45} />
      {/* contorno negro (recorte) y luego el color encima */}
      <path d={legB} {...line} strokeWidth={30} />
      <path d={arm(-1)} {...line} strokeWidth={24} />
      <path d={legA} {...line} strokeWidth={30} />
      <path d={arm(1)} {...line} strokeWidth={24} />
      <rect x={-32} y={-154} width={58} height={88} rx={24} fill={C.ink} />
      <path d={legB} stroke="#8fc21c" strokeWidth={20} strokeLinecap="round" fill="none" />
      <path d={arm(-1)} stroke="#8fc21c" strokeWidth={14} strokeLinecap="round" fill="none" />
      <rect x={-16 - sw * 18 - 14} y={-10} width={36} height={16} rx={8} fill={C.violet} stroke={C.ink} strokeWidth={3} />
      <rect x={-28} y={-150} width={50} height={80} rx={21} fill={body} />
      <path d={legA} stroke={body} strokeWidth={20} strokeLinecap="round" fill="none" />
      <rect x={14 + sw * 22 - 12} y={-lift * 1.2 - 10} width={36} height={16} rx={8} fill={C.violet} stroke={C.ink} strokeWidth={3} />
      <path d={arm(1)} stroke={body} strokeWidth={14} strokeLinecap="round" fill="none" />
      <circle cx={6} cy={-180} r={30} fill={C.ivory} stroke={C.ink} strokeWidth={4} />
      {/* audífonos */}
      <path d="M-22,-186 A30,30 0 0 1 34,-190" stroke={C.ink} strokeWidth={7} fill="none" />
      <rect x={-30} y={-192} width={16} height={26} rx={6} fill={C.violet} stroke={C.ink} strokeWidth={3} />
      <circle cx={22} cy={-180} r={4} fill={C.ink} />
      <path d="M18,-166 Q26,-162 32,-168" stroke={C.ink} strokeWidth={3} fill="none" strokeLinecap="round" />
    </g>
  );
};

const Tag: React.FC<{x: number; y: number; text: string; color: string; size?: number; rot?: number; op?: number; scale?: number}> = ({x, y, text, color, size = 34, rot = -3, op = 1, scale = 1}) => {
  const w = text.length * size * 0.66 + 40;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${scale})`} opacity={op}>
      <rect x={-w / 2} y={-size * 1.0} width={w} height={size * 1.9} rx={size * 0.3} fill={C.ink} stroke={color} strokeWidth={4} />
      <text x={0} y={size * 0.34} textAnchor="middle" fontFamily={fonts.mono} fontWeight={500} fontSize={size} fill={color} letterSpacing={1}>
        {text}
      </text>
    </g>
  );
};

export const Shepard: React.FC<{l: ShepardLayer}> = ({l}) => {
  const {b, t, bpm, fps} = useSong();
  const {u, g} = trackAt(l.track, b);
  const prev = trackAt(l.track, b - bpm / 60 / fps);
  const cam = cameraAt(l.cam, b);
  const camPrev = cameraAt(l.cam, b - bpm / 60 / fps);
  const kick = hitEnv(b, 1, 0, 7);
  const drop = l.drop ?? 0;
  const scale = cam.s * (1 + cam.punch * kick);
  const rot = 0.8 * Math.sin(t * 0.8) + drop * 1.6 * Math.sin(Math.PI * b);
  const jolt = drop * 12 * kick;

  // qué parte de la escalera se ve
  const hh = (SCREEN_CY + 200) / cam.s + 200;
  const yTop = cam.y - hh;
  const yBot = cam.y + (1920 - SCREEN_CY + 200) / cam.s + 200;
  const lamOf = (y: number) => (BASE - y) / P + g;
  const j0 = Math.floor(lamOf(yBot) * 12) - 2;
  const j1 = Math.ceil(lamOf(yTop) * 12) + 2;
  const yOf = (lam: number) => BASE - (lam - g) * P;

  // escalón bajo el escalador principal (k = 0) y la persecución de luces del drop
  const jMain = Math.floor(12 * u + 1e-6);
  const chase = Math.floor(b * 4) % 12;
  const faces: Face[] = [];
  const N = 6;
  for (let j = j0; j <= j1; j++) {
    const lam0 = j / 12;
    const lam1 = (j + 1) / 12;
    const y = yOf(lam0);
    const semi = ((j % 12) + 12) % 12;
    const black = BLACK.has(semi);
    const midA = 2 * Math.PI * ((lam0 + lam1) / 2 - u);
    const depth = Math.cos(midA);
    const lit = (j - jMain) % 12 === 0 && l.copies ? 0.35 * (l.copies ?? 0) : 0;
    const under = j === jMain ? 0.75 * hitEnv(b, 1, 0, 3) : 0;
    const dlit = drop * (((((j % 12) + 12) % 12) === chase ? 0.9 : 0) + 0.25 * kick);
    const glow = Math.min(1, lit + under + dlit);
    const fog = depth < 0 ? 0.55 + 0.45 * (1 + depth) : 1;
    // huella (cara de arriba)
    const outer: string[] = [];
    const inner: string[] = [];
    for (let i = 0; i <= N; i++) {
      const lam = lam0 + ((lam1 - lam0) * i) / N;
      const [ox, oy] = pt(R, lam, y, u);
      const [ix, iy] = pt(RI, lam, y, u);
      outer.push(`${ox.toFixed(1)},${oy.toFixed(1)}`);
      inner.unshift(`${ix.toFixed(1)},${iy.toFixed(1)}`);
    }
    faces.push({
      depth,
      d: `M${outer.join(' L')} L${inner.join(' L')} Z`,
      fill: black ? C.ebony : C.ivory,
      stroke: black ? C.ebonyEdge : C.ink,
      sw: 3,
      op: fog,
    });
    if (glow > 0.05) faces.push({depth: depth + 1e-4, d: `M${outer.join(' L')} L${inner.join(' L')} Z`, fill: C.lime, op: glow * fog * 0.85});
    // canto exterior (solo la parte que mira hacia acá)
    if (depth > -0.3) {
      const top: string[] = [];
      const bot: string[] = [];
      for (let i = 0; i <= N; i++) {
        const lam = lam0 + ((lam1 - lam0) * i) / N;
        const [ox, oy] = pt(R, lam, y, u);
        top.push(`${ox.toFixed(1)},${oy.toFixed(1)}`);
        bot.unshift(`${ox.toFixed(1)},${(oy + T).toFixed(1)}`);
      }
      faces.push({depth: depth + 2e-4, d: `M${top.join(' L')} L${bot.join(' L')} Z`, fill: black ? '#050507' : C.ivoryShade, op: fog});
    }
    // contrahuella al inicio del escalón (mira hacia los escalones de abajo)
    const a0 = 2 * Math.PI * (lam0 - u);
    if (Math.sin(a0) > -0.1) {
      const yPrev = yOf((j - 1) / 12);
      const [ox, oy] = pt(R, lam0, y, u);
      const [ix, iy] = pt(RI, lam0, y, u);
      const dy = yPrev - y + T;
      faces.push({depth: Math.cos(a0) + 3e-4, d: `M${ox},${oy} L${ix},${iy} L${ix},${iy + dy} L${ox},${oy + dy} Z`, fill: black ? '#0d0c11' : '#6f6a60', op: fog});
    }
  }
  faces.sort((a, c) => a.depth - c.depth);
  const back = faces.filter((f) => f.depth < 0);
  const front = faces.filter((f) => f.depth >= 0);
  const face = (f: Face, i: number) => (
    <path key={i} d={f.d} fill={f.fill} stroke={f.stroke} strokeWidth={f.sw} strokeLinejoin="round" opacity={f.op} />
  );

  // copias: el escalador k vueltas arriba/abajo (la misma nota, otra octava)
  const bellK = l.bell ?? 0;
  const bellAt = l.bellAt ?? 0;
  const copies = l.copies ?? 0;
  const copiesAt = l.copiesAt;
  const people: React.ReactNode[] = [];
  const kMin = Math.floor(lamOf(yBot) - u) - 1;
  const kMax = Math.ceil(lamOf(yTop) - u) + 1;
  const tags: React.ReactNode[] = [];
  for (let k = kMin; k <= kMax; k++) {
    const lam = k + u;
    const j = Math.floor(12 * lam + 1e-6);
    const f = 12 * lam - j;
    const yt = yOf(j / 12);
    const yNext = yOf((j + 1) / 12);
    // sube al siguiente escalón en la primera parte del paso
    const e = interpolate(f, [0.62, 1], [0, 1], clamp);
    const ease = e * e * (3 - 2 * e);
    const yFeet = yt + (yNext - yt) * ease + E * RC - Math.sin(e * Math.PI) * 18;
    const m = (j + ease) / 12 - g - bellAt; // octavas sobre el centro de la campana (escalonado, como suena)
    const gain = bellGain(m);
    if (k !== 0 && Math.abs(m) > 2.75) continue;
    let op = k === 0 ? 1 : copies * interpolate(Math.abs(m), [2.3, 2.75], [1, 0], clamp);
    if (k !== 0 && copiesAt !== undefined) op *= interpolate(b, [copiesAt + Math.abs(k) * 0.5, copiesAt + Math.abs(k) * 0.5 + 0.35], [0, 1], clamp);
    if (bellK > 0) op *= 1 - bellK + bellK * (0.08 + 0.92 * gain);
    if (op < 0.01) continue;
    const hop = drop * 40 * Math.sin(Math.PI * (b % 1)) ** 2;
    const yy = yFeet;
    // ondas de volumen alrededor de la cabeza (más grandes = suena más fuerte)
    if (bellK > 0) {
      const hr = 70 + 120 * gain;
      [0, 0.5].forEach((off) => {
        const p = (b + off) % 1;
        people.push(<circle key={`h${k}${off}`} cx={AX + 8} cy={yy - 245} r={hr * (0.55 + 0.6 * p)} fill="none" stroke={C.lime} strokeWidth={10 * gain + 2} opacity={op * bellK * (1 - p) * (0.3 + 0.7 * gain)} />);
      });
    }
    people.push(<Climber key={`c${k}`} x={AX} y={yy} f={f} arms={drop} hop={hop} op={op} main={k === 0} seed={`k${k}`} />);
    if (l.freqs && op > 0.05) {
      const hz = (l.freqC ?? 740) * 2 ** (Math.floor(12 * m + 1e-6 + 0.5) / 12);
      tags.push(<Tag key={`f${k}`} x={AX - R - 40 / cam.s} y={yy - 150} scale={1 / Math.max(0.6, cam.s)} text={`${hz < 1000 ? Math.round(hz) : (hz / 1000).toFixed(1) + 'k'} Hz`} color={C.ivory} size={30} rot={0} op={Math.min(1, op * 1.4)} />);
    }
    if (l.octave && op > 0.05) {
      const y2 = yy - P;
      tags.push(
        <g key={`o${k}`} opacity={Math.min(1, op * 1.4)}>
          <path d={`M${AX - R - 40},${yy - 150} Q${AX - R - 110},${yy - 150 - P / 2} ${AX - R - 40},${y2 - 150}`} stroke={C.violet} strokeWidth={10} fill="none" strokeLinecap="round" />
          <text x={AX - R - 150} y={yy - 130 - P / 2} textAnchor="middle" fontFamily={fonts.serif} fontSize={66 / Math.max(0.6, cam.s)} fill={C.violet}>
            ×2
          </text>
        </g>,
      );
    }
    if (l.handoff && bellK > 0) {
      // aros en la copia que se apaga arriba y la que entra abajo
      if (Math.abs(m) > 1.4) {
        const top = m > 0;
        const ring = interpolate(Math.abs(m), [1.4, 1.7, 2.25, 2.5], [0, 1, 1, 0], clamp);
        tags.push(
          <g key={`r${k}`} opacity={ring}>
            <ellipse cx={AX + 8} cy={yy - 150} rx={190} ry={190} fill="none" stroke={top ? C.violet : C.lime} strokeWidth={14} strokeDasharray="30 18" transform={`rotate(${t * 40} ${AX + 8} ${yy - 150})`} />
            <Tag x={AX - 230} y={yy - 330} text={top ? 'SE APAGA' : 'ENTRA'} color={top ? C.violet : C.lime} size={46} rot={top ? 4 : -4} />
          </g>,
        );
      }
    }
  }

  // campana de volumen: un huso amarillo detrás de la escalera, ancho = volumen
  let bell: React.ReactNode = null;
  if (bellK > 0) {
    const pts: string[] = [];
    const pts2: string[] = [];
    for (let i = 0; i <= 60; i++) {
      const m = -3.2 + (6.4 * i) / 60;
      const y = yOf(g + bellAt + m) - 150;
      const w = 470 * bellGain(m);
      pts.push(`${(AX + w).toFixed(1)},${y.toFixed(1)}`);
      pts2.unshift(`${(AX - w).toFixed(1)},${y.toFixed(1)}`);
    }
    bell = (
      <g opacity={bellK}>
        <path d={`M${pts.join(' L')} L${pts2.join(' L')} Z`} fill={C.violet} opacity={0.42} />
        <path d={`M${pts.join(' L')}`} stroke={C.violet} strokeWidth={7} fill="none" />
        <path d={`M${pts2.join(' L')}`} stroke={C.violet} strokeWidth={7} fill="none" />
      </g>
    );
  }

  // oreja de papel que escucha el centro de la campana
  let ear: React.ReactNode = null;
  if (l.ear) {
    const ey = yOf(g + bellAt) - 150;
    ear = (
      <g transform={`translate(${AX - 640} ${ey}) scale(1.6)`}>
        {[0, 1, 2].map((i) => {
          const p = (b * 0.5 + i / 3) % 1;
          return <path key={i} d={`M${60 + p * 260},${-60 - p * 140} Q${110 + p * 320},0 ${60 + p * 260},${60 + p * 140}`} stroke={C.lime} strokeWidth={10} fill="none" opacity={(1 - p) * 0.9} strokeLinecap="round" />;
        })}
        <path d="M30,-120 C-70,-130 -95,-20 -60,40 C-35,85 -20,120 10,130 C50,140 60,100 40,70 C20,40 60,10 70,-40 C78,-90 60,-118 30,-120Z" fill={C.ivory} stroke={C.ink} strokeWidth={5} />
        <path d="M30,-88 C-20,-95 -40,-30 -15,10 C0,30 25,20 22,-5 C18,-30 45,-40 40,-70" stroke={C.ink} strokeWidth={5} fill="none" strokeLinecap="round" />
      </g>
    );
  }

  // desenfoque: por el giro de la escalera y por el movimiento de la cámara
  const spin = Math.abs(u - prev.u) * 2 * Math.PI * R * cam.s;
  const blurX = Math.min(18, Math.max(0, spin - 22) * 0.3 + Math.abs(cam.x - camPrev.x) * cam.s * 0.3);
  const blurY = Math.min(18, Math.max(0, Math.abs(cam.y - camPrev.y) * cam.s * 0.3 - 2) + Math.max(0, Math.abs(g - prev.g) * P * cam.s - 12) * 0.3);
  const blurZ = Math.min(6, Math.abs(Math.log(cam.s / camPrev.s)) * 60);
  const blurred = blurX + blurY + blurZ > 1.5;

  const colTop = yTop - 400;
  const colH = yBot - yTop + 800;

  return (
    <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0}}>
      <defs>
        <pattern id="sh-dust" width={180} height={180} patternUnits="userSpaceOnUse">
          {Array.from({length: 9}, (_, i) => (
            <circle key={i} cx={random(`dx${i}`) * 180} cy={random(`dy${i}`) * 180} r={1.2 + random(`dr${i}`) * 2.2} fill={C.ivory} opacity={0.08 + random(`do${i}`) * 0.12} />
          ))}
        </pattern>
        {/* columna = poste de barbería: rayas que suben sin fin (la misma ilusión, en imagen) */}
        <pattern id="sh-col" width={120} height={120} patternUnits="userSpaceOnUse" patternTransform={`translate(0 ${((-u * P * 0.6) % 120) - g * P}) skewY(-28)`}>
          <rect width={120} height={120} fill={C.ink} />
          <rect width={120} height={26} y={0} fill={C.lime} />
          <rect width={120} height={26} y={60} fill={C.ivory} />
        </pattern>
        <radialGradient id="sh-spot" cx="50%" cy="38%" r="60%">
          <stop offset="0%" stopColor={C.violet} stopOpacity={0.32} />
          <stop offset="100%" stopColor={C.violet} stopOpacity={0} />
        </radialGradient>
        <linearGradient id="sh-colshade" x1="0" x2="1">
          <stop offset="0" stopColor="#000" stopOpacity={0.55} />
          <stop offset="0.45" stopColor="#000" stopOpacity={0} />
          <stop offset="1" stopColor="#000" stopOpacity={0.6} />
        </linearGradient>
        <filter id="sh-blur" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation={`${blurX + blurZ} ${blurY + blurZ}`} />
        </filter>
      </defs>
      <rect width={1080} height={1920} fill={C.bg} />
      <rect width={1080} height={1920} fill="url(#sh-spot)" />
      <g transform={`translate(540 ${SCREEN_CY + jolt}) rotate(${rot}) scale(${scale}) translate(${-cam.x} ${-cam.y})`}>
        <rect x={-5000} y={colTop - 4000} width={11000} height={colH + 8000} fill="url(#sh-dust)" />
        {drop > 0 && <rect x={-5000} y={colTop - 4000} width={11000} height={colH + 8000} fill={b % 2 < 1 ? C.violetDeep : '#3d5c0c'} opacity={drop * (0.1 + 0.55 * kick)} />}
        <g filter={blurred ? 'url(#sh-blur)' : undefined}>
          {bell}
          {back.map(face)}
          <rect x={AX - RI} y={colTop} width={RI * 2} height={colH} fill="url(#sh-col)" />
          <rect x={AX - RI} y={colTop} width={RI * 2} height={colH} fill="url(#sh-colshade)" />
          {front.map(face)}
        </g>
        {people}
        {tags}
        {ear}
      </g>
      {l.goal && <Goal t={t} />}
      {l.cover && <CoverText {...l.cover} />}
      {l.title && <Title text={l.title.text} sub={l.title.sub} k={(b - l.title.at) * 60 / bpm} />}
      {bellK > 0 && !l.cover && (
        <g opacity={bellK}>
          <Tag x={800} y={300} text="VOLUMEN" color={C.violet} size={40} rot={0} />
          <path d="M760,350 Q720,420 650,440" stroke={C.violet} strokeWidth={7} fill="none" strokeLinecap="round" />
          <path d="M668,420 L646,442 L676,452" stroke={C.violet} strokeWidth={7} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
    </svg>
  );
};

/** La cima: un letrero de neón arriba que nunca se acerca. */
const Goal: React.FC<{t: number}> = ({t}) => {
  const flick = 0.85 + 0.15 * Math.sin(t * 23) * Math.sin(t * 7);
  return (
    <g transform="translate(700 290)" opacity={flick}>
      <defs>
        <filter id="sh-neon" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation={10} />
        </filter>
      </defs>
      {[true, false].map((glow) => (
        <g key={String(glow)} filter={glow ? 'url(#sh-neon)' : undefined} opacity={glow ? 0.9 : 1}>
          <text x={0} y={0} textAnchor="middle" fontFamily={fonts.serif} fontStyle="italic" fontSize={92} fill="none" stroke={C.lime} strokeWidth={glow ? 10 : 4}>
            cima
          </text>
          <path d="M-150,-40 L-150,-110 M-176,-84 L-150,-110 L-124,-84" stroke={C.lime} strokeWidth={glow ? 10 : 5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      ))}
    </g>
  );
};

/** Título de letrero: serif itálica marfil con subrayado verde que se dibuja. `k` = segundos desde que entra. */
const Title: React.FC<{text: string; sub?: string; k: number}> = ({text, sub, k}) => {
  if (k < 0) return null;
  const chars = Math.floor(interpolate(k, [0, 0.5], [0, text.length], clamp));
  const line = interpolate(k, [0.35, 0.75], [0, 1], clamp);
  const w = text.length * 46;
  return (
    <g transform="translate(540 340) rotate(-3)">
      <rect x={-w / 2 - 40} y={-96} width={w + 80} height={150} rx={10} fill={C.ink} opacity={0.82} />
      <text x={0} y={10} textAnchor="middle" fontFamily={fonts.serif} fontStyle="italic" fontSize={96} fill={C.ivory}>
        {text.slice(0, chars)}
      </text>
      <path d={`M${-w / 2},34 Q0,${54} ${-w / 2 + w * line},30`} stroke={C.lime} strokeWidth={10} fill="none" strokeLinecap="round" />
      {sub && k > 0.6 && (
        <g transform={`translate(${w / 2 - 20} 86) rotate(6)`}>
          <rect x={-70} y={-30} width={140} height={56} rx={8} fill={C.lime} />
          <text x={0} y={12} textAnchor="middle" fontFamily={fonts.mono} fontWeight={500} fontSize={36} fill={C.ink}>
            {sub}
          </text>
        </g>
      )}
    </g>
  );
};

/** Texto de portada: cada renglón en su cinta (verde ácido; los marcados, violeta con letra marfil). */
const CoverText: React.FC<{lines: string[]; hi?: number[]; y?: number; size?: number}> = ({lines, hi = [], y = 480, size = 150}) => {
  const lh = size * 1.22;
  const y0 = y - ((lines.length - 1) * lh) / 2;
  return (
    <g>
      {lines.map((line, i) => {
        const on = hi.includes(i);
        const w = line.length * size * 0.66 + size * 0.6;
        const rot = i % 2 ? 2 : -3;
        return (
          <g key={i} transform={`translate(540 ${y0 + i * lh}) rotate(${rot})`}>
            <rect x={-w / 2 + 14} y={-size * 0.62 + 16} width={w} height={size * 1.18} rx={16} fill={C.ink} />
            <rect x={-w / 2} y={-size * 0.62} width={w} height={size * 1.18} rx={16} fill={on ? C.violet : C.lime} />
            <text x={0} y={size * 0.34} textAnchor="middle" fontFamily={fonts.ui} fontWeight={700} fontSize={size} letterSpacing={-size * 0.02} fill={on ? C.ivory : C.ink}>
              {line}
            </text>
          </g>
        );
      })}
    </g>
  );
};
