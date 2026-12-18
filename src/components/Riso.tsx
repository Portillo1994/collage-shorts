import React from 'react';
import {Easing, interpolate, random} from 'remotion';
import type {BpmLayer, FloorLayer, PulsesLayer} from '../types';
import {bounce, hitEnv, useSong} from '../lib/song';
import {fonts} from '../theme';

// Estilo risografía: papel crema y dos tintas fluorescentes que se enciman (multiply), con un poco de desfase
// de registro. Vista cenital: la pista de baile es un secuenciador de 16 pasos y cada paso es una persona.

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export const RISO = {paper: '#f2ecdf', blue: '#2756c9', deep: '#173a8a', pink: '#ff4f9a', yellow: '#ffd23f', ink: '#1b1b2a'};
const MUL: React.CSSProperties = {mixBlendMode: 'multiply'};

const PAD = 170;
const GAP = 14;
const GX = 490 - (4 * PAD + 3 * GAP) / 2; // la rejilla va un poco a la izquierda: a la derecha están los botones
const GY = 600;
const padCenter = (i: number): [number, number] => [GX + (i % 4) * (PAD + GAP) + PAD / 2, GY + Math.floor(i / 4) * (PAD + GAP) + PAD / 2];

/** Garabato enredado (pensar de más), determinista. */
function tangle(cx: number, cy: number, r: number, seed: string) {
  let d = '';
  let a = random(seed) * 6;
  for (let i = 0; i < 26; i++) {
    a += 0.9 + random(`${seed}${i}`) * 1.3;
    const rr = r * (0.35 + random(`${seed}r${i}`) * 0.65);
    const x = cx + Math.cos(a) * rr;
    const y = cy + Math.sin(a) * rr * 0.8;
    d += `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`;
  }
  return d;
}

/** Persona vista desde arriba: hombros, cabeza y manos. `jump` la acerca a la cámara (salto). */
const TopPerson: React.FC<{x: number; y: number; rot: number; jump: number; arms: number; lit: number; first?: boolean; seed: string}> = ({x, y, rot, jump, arms, lit, first, seed}) => {
  const hair = random(seed + 'h');
  const body = first ? RISO.yellow : lit > 0.5 ? RISO.pink : RISO.blue;
  const sc = 1 + 0.14 * jump;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${sc})`}>
      <rect x={-50} y={-16} width={108} height={50} rx={25} fill={RISO.ink} opacity={0.1} />
      {[-1, 1].map((s) => (
        <circle key={s} cx={s * (60 - 6 * arms)} cy={10 - 46 * arms} r={11} fill={first ? '#e6a900' : lit > 0.5 ? '#e83f88' : RISO.blue} style={MUL} />
      ))}
      <rect x={-54} y={-22} width={108} height={44} rx={22} fill={body} style={MUL} />
      <circle cx={0} cy={-2} r={21} fill={first ? '#ff9a3d' : lit > 0.5 ? RISO.yellow : '#ff8fbf'} stroke={RISO.ink} strokeOpacity={0.25} strokeWidth={2} />
      <path d={hair < 0.5 ? 'M-21,-2 A21,21 0 0 1 21,-2 Q0,6 -21,-2Z' : 'M-20,4 A21,21 0 1 1 20,4 Q0,-6 -20,4Z'} fill={RISO.ink} opacity={0.72} />
      {first && (
        <g>
          <path d="M-24,-4 A24,24 0 0 1 24,-4" stroke={RISO.ink} strokeWidth={5} fill="none" />
          <rect x={-29} y={-10} width={8} height={15} rx={3} fill={RISO.ink} />
          <rect x={21} y={-10} width={8} height={15} rx={3} fill={RISO.ink} />
        </g>
      )}
    </g>
  );
};

/** La pista: 16 baldosas = 16 pasos de un compás; la luz del secuenciador las recorre en el tempo. */
export const Floor: React.FC<{l: FloorLayer}> = ({l}) => {
  const {b, local} = useSong();
  const mood = l.mood ?? 'live';
  const kickOn = l.kick !== false;
  const kick = kickOn ? hitEnv(b, 1, 0, 7) : 0;
  const step = Math.floor(b * 4) % 16;
  const stepEnv = hitEnv(b, 4, 0, 10);
  const first = l.first ?? 5;
  const [fx, fy] = padCenter(first);

  const moveOf = (i: number) => {
    if (i === first && l.firstAt !== undefined) return interpolate(local, [l.firstAt, l.firstAt + 0.25], [0, 1], clamp);
    if (l.spreadAt !== undefined) {
      const [x, y] = padCenter(i);
      const d = Math.hypot(x - fx, y - fy) / 520;
      return interpolate(local, [l.spreadAt + d, l.spreadAt + d + 0.35], [0, 1], clamp);
    }
    return 1 - (l.mind ?? 0);
  };

  const pads: React.ReactNode[] = [];
  const people: React.ReactNode[] = [];
  const marks: React.ReactNode[] = [];
  for (let i = 0; i < 16; i++) {
    const [x, y] = padCenter(i);
    const mv = i === first && l.firstAt === undefined && l.spreadAt === undefined && (l.mind ?? 0) > 0 ? 0 : moveOf(i);
    const isStep = i === step;
    const isKickPad = i % 4 === 0;
    const ph = (random(`ph${i}`) - 0.5) * 0.1;
    const jump = mood === 'drop' ? bounce(b, ph) : mv * bounce(b, ph) * 0.6;
    const rot = (random(`rot${i}`) - 0.5) * 40 + mv * 16 * Math.sin((b + ph) * Math.PI);
    const arms = mood === 'drop' ? 0.5 + 0.5 * bounce(b, ph) : mv * 0.35 * bounce(b * 2, ph);
    const padLit = mood === 'drop' ? 0.55 + 0.45 * kick : mv * (0.35 + 0.4 * kick);
    const pr = (random(`pr${i}`) - 0.5) * 3;
    pads.push(
      <g key={i} transform={`rotate(${pr} ${x} ${y})`}>
        <rect x={x - PAD / 2} y={y - PAD / 2} width={PAD} height={PAD} fill={RISO.blue} opacity={0.1} style={MUL} />
        {padLit > 0.02 && <rect x={x - PAD / 2} y={y - PAD / 2} width={PAD} height={PAD} fill={RISO.yellow} opacity={padLit} style={MUL} />}
        {isStep && <rect x={x - PAD / 2} y={y - PAD / 2} width={PAD} height={PAD} fill={RISO.pink} opacity={0.35 + 0.55 * stepEnv} style={MUL} />}
        <rect x={x - PAD / 2 + 6} y={y - PAD / 2 + 6} width={PAD - 12} height={PAD - 12} fill="none" stroke={RISO.blue} strokeWidth={4} style={MUL} />
        {isKickPad && <circle cx={x - PAD / 2 + 22} cy={y - PAD / 2 + 22} r={8 + (isStep ? 6 * stepEnv : 0)} fill={RISO.pink} style={MUL} />}
        <text x={x + PAD / 2 - 16} y={y + PAD / 2 - 14} textAnchor="end" fontFamily={fonts.mono} fontSize={20} fill={RISO.blue} opacity={0.75}>
          {String(i + 1).padStart(2, '0')}
        </text>
      </g>,
    );
    // huellas: cada beat, un pie alterno deja tinta
    if (mv > 0.5 || mood === 'drop') {
      for (let k = 0; k < 4; k++) {
        const bb = Math.floor(b) - k;
        if (bb < 0) continue;
        const side = bb % 2 ? 1 : -1;
        const fade = Math.exp(-(b - bb) * 0.9);
        const ang = (random(`fa${i}${bb}`) - 0.5) * 1.2;
        const ox = side * 30 + Math.cos(ang) * 20;
        const oy = 34 + Math.sin(ang) * 26;
        marks.push(<ellipse key={`${i}-${k}`} cx={x + ox} cy={y + oy} rx={9} ry={15} transform={`rotate(${ang * 40} ${x + ox} ${y + oy})`} fill={RISO.pink} opacity={0.75 * fade} style={MUL} />);
      }
    }
    const mindO = (l.mind ?? 0) * (1 - mv);
    people.push(
      <g key={i}>
        {i === first && l.firstAt !== undefined && (
          <circle cx={x} cy={y} r={110} fill={RISO.yellow} opacity={0.75 * interpolate(local, [l.firstAt - 0.1, l.firstAt + 0.15], [0, 1], clamp)} style={MUL} />
        )}
        <TopPerson x={x} y={y} rot={rot} jump={jump} arms={arms} lit={mood === 'drop' ? 1 : 0} first={i === first} seed={`p${i}`} />
        {mindO > 0.02 && (
          <g opacity={mindO}>
            <path d={tangle(x + 34, y - 62, 34, `t${i}`)} fill="none" stroke={RISO.pink} strokeWidth={4} strokeLinejoin="round" style={MUL} />
          </g>
        )}
      </g>,
    );
  }
  const shake = kickOn ? kick * 2.5 : 0;
  return (
    <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
      <g transform={`translate(${(random(`sx${Math.floor(b)}`) - 0.5) * shake} ${(random(`sy${Math.floor(b)}`) - 0.5) * shake})`}>
        {pads}
        {marks}
        {people}
      </g>
    </svg>
  );
};

/** BPM gigante con desfase de registro: el número es el protagonista. */
export const BigBpm: React.FC<{l: BpmLayer}> = ({l}) => {
  const {b, bpm} = useSong();
  const kick = hitEnv(b, 1, 0, 6);
  const v = Math.round(bpm);
  const {x, y} = l;
  const size = l.size ?? 250;
  return (
    <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
      {l.card && (
        <g transform={`rotate(-2 ${x} ${y})`}>
          <rect x={x - size * 1.0 + 12} y={y - size * 0.98 + 12} width={size * 2.2} height={size * 1.12} fill={RISO.blue} opacity={0.45} style={MUL} />
          <rect x={x - size * 1.0} y={y - size * 0.98} width={size * 2.2} height={size * 1.12} fill={RISO.paper} />
        </g>
      )}
      <circle cx={x + 230} cy={y - 40} r={70 * (1 + 0.18 * kick)} fill={RISO.pink} style={MUL} />
      <text x={x + 6} y={y + 6} textAnchor="middle" fontFamily={fonts.extended} fontWeight={800} fontSize={size} fill={RISO.pink} style={MUL} letterSpacing={-8}>
        {v}
      </text>
      <text x={x} y={y} textAnchor="middle" fontFamily={fonts.extended} fontWeight={800} fontSize={size} fill={RISO.blue} style={MUL} letterSpacing={-8}>
        {v}
      </text>
      <text x={x + 230} y={y - 28} textAnchor="middle" fontFamily={fonts.extended} fontWeight={800} fontSize={34} fill={RISO.paper}>
        BPM
      </text>
      {l.label && (
        <text x={x - size * 0.9} y={y - size * 0.78} fontFamily={fonts.mono} fontSize={26} letterSpacing={6} fill={RISO.blue}>
          {l.label}
        </text>
      )}
    </svg>
  );
};

/** Dos pulsos lado a lado (p. ej. música contra corazón): se ve que no van juntos. */
export const Pulses: React.FC<{l: PulsesLayer}> = ({l}) => {
  const {local} = useSong();
  const at = l.at ?? 0;
  const tt = local - at;
  const enter = interpolate(tt, [0, 0.3], [0.3, 1], {...clamp, easing: Easing.out(Easing.back(1.7))});
  const items = [
    {...l.left, cx: 290},
    {...l.right, cx: 700},
  ];
  return (
    <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
      {items.map((it, i) => {
        const beats = (tt * it.bpm) / 60;
        const env = hitEnv(beats, 1, 0, 6);
        const color = it.color === 'pink' ? RISO.pink : RISO.blue;
        const r = 150 * enter * (1 + 0.16 * env);
        // pista de tiempo: un punto por latido de los últimos 3 s
        const dots: React.ReactNode[] = [];
        for (let k = 0; k < Math.ceil(it.bpm / 20); k++) {
          const bt = Math.floor(beats) - k;
          if (bt < 0) break;
          const age = tt - (bt * 60) / it.bpm;
          const dx = it.cx - 150 + 300 - age * 100;
          if (dx < it.cx - 160) break;
          dots.push(<rect key={k} x={dx - 4} y={l.y + 260} width={8} height={36} fill={color} style={MUL} />);
        }
        return (
          <g key={i}>
            <circle cx={it.cx} cy={l.y} r={r} fill={color} opacity={0.9} style={MUL} />
            <circle cx={it.cx + 7} cy={l.y + 5} r={r} fill="none" stroke={i ? RISO.blue : RISO.pink} strokeWidth={5} style={MUL} />
            <text x={it.cx} y={l.y + 30} textAnchor="middle" fontFamily={fonts.extended} fontWeight={800} fontSize={86} fill={RISO.paper}>
              {it.bpm}
            </text>
            <text x={it.cx} y={l.y + 205} textAnchor="middle" fontFamily={fonts.extended} fontWeight={800} fontSize={34} fill={color}>
              {it.label}
            </text>
            <line x1={it.cx - 150} y1={l.y + 278} x2={it.cx + 150} y2={l.y + 278} stroke={color} strokeWidth={2} opacity={0.5} />
            {dots}
          </g>
        );
      })}
    </svg>
  );
};
