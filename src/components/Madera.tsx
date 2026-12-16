// Estilo «muñeco artesanal de madera»: personajes articulados y escenario tallado, todo dibujado en código.
// El muñeco es plano (2D) y cada articulación es un grupo SVG que gira sobre su clavija, así se anima por separado.
import React from 'react';
import {random, useCurrentFrame, useVideoConfig} from 'remotion';
import type {PuppetExpression, PuppetJoint, PuppetLayer, PuppetPose, PuppetPoseRef, WoodLayer} from '../types';

// Paleta: crema, cobre y carbón (referencia del usuario) + acentos de arte popular.
export const MADERA = {
  ink: '#28241d',
  cream: '#e9decd',
  copper: '#a8633d',
  jade: '#3f8f7a',
  jadeD: '#2c6b5a',
  blue: '#4f9fb5',
  marigold: '#e3a33a',
  wood: '#b4733f',
  woodL: '#cf9261',
  woodD: '#8c5230',
  edge: '#5a3620',
  stone: '#dcc7a0',
  stoneL: '#eadbbd',
};
const C = MADERA;

const sanitize = (s: string) => s.replace(/[^a-zA-Z0-9]/g, '');

/** Vetas de madera que siguen a la pieza (se calculan en el espacio local de cada parte). */
const GrainFilter: React.FC<{id: string; dir: 'v' | 'h'; strength?: number; seed?: number}> = ({id, dir, strength = 1, seed = 4}) => (
  <filter id={id} x="-10%" y="-10%" width="120%" height="120%">
    <feTurbulence type="fractalNoise" baseFrequency={dir === 'v' ? '0.11 0.007' : '0.004 0.07'} numOctaves={2} seed={seed} result="n" />
    <feColorMatrix
      in="n"
      type="matrix"
      values={`0 0 0 0 0.24  0 0 0 0 0.13  0 0 0 0 0.06  ${(2.4 * strength).toFixed(2)} 0 0 0 ${(-1.05 * strength).toFixed(2)}`}
      result="g"
    />
    <feComposite in="g" in2="SourceGraphic" operator="in" result="gi" />
    <feMerge>
      <feMergeNode in="SourceGraphic" />
      <feMergeNode in="gi" />
    </feMerge>
  </filter>
);

// ───────────────────────────── Muñeco ─────────────────────────────

const JOINTS: PuppetJoint[] = ['torso', 'neck', 'shoulderB', 'elbowB', 'shoulderF', 'elbowF', 'hipB', 'kneeB', 'hipF', 'kneeF', 'cape'];
type FullPose = Record<PuppetJoint, number> & {x: number; y: number};

const BASE: FullPose = {
  torso: 0,
  neck: 0,
  shoulderB: 8,
  elbowB: -10,
  shoulderF: -6,
  elbowF: -12,
  hipB: 0,
  kneeB: 0,
  hipF: 0,
  kneeF: 0,
  cape: 0,
  x: 0,
  y: 0,
};

/** Poses con nombre, para un muñeco que mira a la derecha. Ángulo > 0 = hacia atrás; < 0 = hacia adelante. */
export const PUPPET_POSES: Record<string, PuppetPose> = {
  idle: {},
  // señala al cielo con la mano delantera y sostiene el códice con la trasera
  'point-up': {shoulderF: -150, elbowF: -12, shoulderB: 14, elbowB: -100, neck: -16, torso: -3, cape: 4},
  'hold-codex': {shoulderB: 14, elbowB: -100, shoulderF: -4, elbowF: -14},
  // dibuja en el códice
  write: {shoulderB: 14, elbowB: -100, shoulderF: -10, elbowF: -95, neck: 12, torso: 4},
  // de pie con lanza y escudo
  'spear-stand': {shoulderF: -12, elbowF: -78, shoulderB: 8, elbowB: -70, torso: -2},
  // lanza al frente, listo para atacar
  'spear-attack': {shoulderF: -70, elbowF: -20, shoulderB: 20, elbowB: -60, torso: 8, hipF: -25, kneeF: 10, hipB: 18, kneeB: 12},
  // hacha en alto
  'raise-axe': {shoulderF: -168, elbowF: -28, shoulderB: 22, elbowB: -35, torso: -7, neck: -6, cape: 8},
  // golpe (sin mostrar impacto)
  strike: {shoulderF: -40, elbowF: -10, shoulderB: 12, elbowB: -40, torso: 10, neck: 6},
  // presenta / recibe: brazo extendido al frente
  present: {shoulderF: -62, elbowF: -28, shoulderB: 10, elbowB: -40, neck: -4, torso: -2},
  // orgulloso, mano en la cadera
  proud: {shoulderB: 30, elbowB: -110, shoulderF: -10, elbowF: -70, torso: -4, neck: -6},
  // cautivo de rodillas, manos atadas al frente, cabeza baja
  kneel: {hipF: -84, kneeF: 84, hipB: 6, kneeB: 92, y: 190, torso: 8, neck: 20, shoulderB: -22, elbowB: -42, shoulderF: -26, elbowF: -34},
  // cautivo de pie, atado y cabizbajo
  bound: {shoulderB: -18, elbowB: -44, shoulderF: -22, elbowF: -38, neck: 14, torso: 4},
  // pasos sueltos (usar con walk)
  march: {shoulderF: -12, elbowF: -78, shoulderB: 8, elbowB: -70},
};

function resolvePose(p: PuppetPoseRef | undefined): FullPose {
  const src = typeof p === 'string' ? PUPPET_POSES[p] ?? {} : p ?? {};
  return {...BASE, ...src};
}

const smooth = (u: number) => u * u * (3 - 2 * u);

function poseAt(l: PuppetLayer, t: number): FullPose {
  const keys = (l.poses ?? []).slice().sort((a, b) => a.t - b.t);
  if (!keys.length) return resolvePose(l.pose);
  const first = {t: 0, pose: l.pose ?? keys[0].pose, ease: 0.4};
  const ks = keys[0].t > 0 ? [first, ...keys] : keys;
  if (t <= ks[0].t) return resolvePose(ks[0].pose);
  for (let i = 0; i < ks.length - 1; i++) {
    const a = ks[i];
    const b = ks[i + 1];
    // cada cambio dura «ease» segundos y termina en b.t
    const dur = Math.min(b.t - a.t, b.ease ?? 0.45);
    if (t <= b.t) {
      const u = smooth(Math.max(0, Math.min(1, (t - (b.t - dur)) / Math.max(0.001, dur))));
      const A = resolvePose(a.pose);
      const B = resolvePose(b.pose);
      const out = {...A};
      for (const j of [...JOINTS, 'x', 'y'] as const) out[j] = A[j] + (B[j] - A[j]) * u;
      return out;
    }
  }
  return resolvePose(ks[ks.length - 1].pose);
}

interface Expr {
  lift: number;
  tilt: number;
  mouth: 'smile' | 'o' | 'flat' | 'grim' | 'frown' | 'smirk';
}
const EXPR: Record<PuppetExpression, Expr> = {
  smile: {lift: 2, tilt: -2, mouth: 'smile'},
  wonder: {lift: 12, tilt: -7, mouth: 'o'},
  serious: {lift: -3, tilt: 5, mouth: 'flat'},
  fierce: {lift: -7, tilt: 13, mouth: 'grim'},
  sad: {lift: 5, tilt: -11, mouth: 'frown'},
  proud: {lift: 1, tilt: 4, mouth: 'smirk'},
};

function exprAt(l: PuppetLayer, t: number): PuppetExpression {
  let e: PuppetExpression = l.expression ?? (l.look === 'cautivo' ? 'sad' : 'smile');
  for (const k of (l.expressions ?? []).slice().sort((a, b) => a.t - b.t)) if (t >= k.t) e = k.expression;
  return e;
}

/** Extremidad que se adelgaza, colgando hacia abajo desde (0,0). */
function limb(len: number, r0: number, r1: number) {
  return (
    `M ${-r0} 0 C ${-r0 - 2} ${len * 0.4} ${-r1 - 2} ${len * 0.8} ${-r1} ${len} ` +
    `A ${r1} ${r1} 0 0 0 ${r1} ${len} C ${r1 + 2} ${len * 0.8} ${r0 + 2} ${len * 0.4} ${r0} 0 ` +
    `A ${r0} ${r0} 0 0 0 ${-r0} 0 Z`
  );
}

const Peg: React.FC<{r: number}> = ({r}) => (
  <g>
    <circle r={r} fill={C.woodD} stroke={C.ink} strokeWidth={4} />
    <circle r={r * 0.45} fill={C.woodL} opacity={0.8} />
  </g>
);

type Look = NonNullable<PuppetLayer['look']>;

/** Puntitos y florecitas de arte popular sobre una tela. */
const FolkDots: React.FC<{pts: Array<[number, number]>; seed: string}> = ({pts, seed}) => (
  <g>
    {pts.map(([x, y], i) => {
      const c = [C.copper, C.jade, C.blue, C.marigold][Math.floor(random(`${seed}-${i}`) * 4)];
      return (
        <g key={i} transform={`translate(${x},${y})`}>
          <circle r={5} fill={c} />
          {[0, 1, 2, 3, 4].map((k) => (
            <circle key={k} cx={Math.cos((k / 5) * Math.PI * 2) * 8} cy={Math.sin((k / 5) * Math.PI * 2) * 8} r={3} fill={c} opacity={0.8} />
          ))}
        </g>
      );
    })}
  </g>
);

const Codex: React.FC = () => (
  <g transform="translate(-6,-58)">
    <path d="M 0 0 L 88 0 L 88 104 L 0 104 Z" fill={C.cream} stroke={C.ink} strokeWidth={5} strokeLinejoin="round" />
    <line x1={29} y1={0} x2={29} y2={104} stroke={C.ink} strokeWidth={3} opacity={0.6} />
    <line x1={59} y1={0} x2={59} y2={104} stroke={C.ink} strokeWidth={3} opacity={0.6} />
    {[0, 1, 2].map((c) =>
      [0, 1, 2].map((r) => (
        <rect
          key={`${c}-${r}`}
          x={6 + c * 30}
          y={10 + r * 31}
          width={17}
          height={20}
          rx={6}
          fill={(c + r) % 2 ? C.copper : C.blue}
          opacity={0.85}
        />
      )),
    )}
    <rect x={0} y={0} width={88} height={8} fill={C.copper} opacity={0.7} />
  </g>
);

const Spear: React.FC = () => (
  <g transform="rotate(-6)">
    <line x1={0} y1={230} x2={0} y2={-430} stroke={C.ink} strokeWidth={16} strokeLinecap="round" />
    <line x1={0} y1={230} x2={0} y2={-430} stroke={C.woodD} strokeWidth={9} strokeLinecap="round" />
    <path d="M 0 -540 C 22 -500 20 -460 0 -425 C -20 -460 -22 -500 0 -540 Z" fill="#6b6f74" stroke={C.ink} strokeWidth={5} />
    <path d="M 0 -520 L 0 -440" stroke="#9aa0a6" strokeWidth={3} />
    {[-1, 0, 1].map((k) => (
      <path key={k} d={`M 0 -420 C ${k * 14} -380 ${k * 22} -350 ${k * 18} -330`} stroke={k ? C.jade : C.marigold} strokeWidth={11} fill="none" strokeLinecap="round" />
    ))}
    <rect x={-11} y={-426} width={22} height={14} fill={C.copper} stroke={C.ink} strokeWidth={3} />
  </g>
);

const Axe: React.FC = () => (
  <g>
    <line x1={0} y1={140} x2={0} y2={330} stroke={C.ink} strokeWidth={16} strokeLinecap="round" />
    <line x1={0} y1={140} x2={0} y2={330} stroke={C.woodD} strokeWidth={9} strokeLinecap="round" />
    <path d="M -6 290 C 40 270 70 290 74 320 C 70 350 40 370 -6 350 Z" fill="#6b6f74" stroke={C.ink} strokeWidth={5} />
    <rect x={-12} y={296} width={24} height={14} fill={C.copper} stroke={C.ink} strokeWidth={3} />
  </g>
);

const Shield: React.FC = () => (
  <g>
    {[...Array(9)].map((_, i) => (
      <rect key={i} x={-64 + i * 16} y={56} width={10} height={44} rx={5} fill={i % 2 ? C.marigold : C.jade} stroke={C.ink} strokeWidth={3} />
    ))}
    <circle r={78} fill={C.cream} stroke={C.ink} strokeWidth={6} />
    <circle r={58} fill="none" stroke={C.copper} strokeWidth={10} />
    <circle r={34} fill={C.jade} stroke={C.ink} strokeWidth={4} />
    <path d="M -14 -8 Q 0 -24 14 -8 Q 0 12 -14 -8 Z" fill={C.marigold} stroke={C.ink} strokeWidth={3} />
  </g>
);

const Hand: React.FC<{kind: 'open' | 'fist' | 'point'; y: number; skin: string}> = ({kind, y, skin}) => (
  <g transform={`translate(0,${y})`}>
    {kind === 'point' && <rect x={-7} y={6} width={14} height={50} rx={7} fill={skin} stroke={C.ink} strokeWidth={4} />}
    {kind === 'open' ? (
      <>
        <ellipse cx={0} cy={14} rx={19} ry={25} fill={skin} stroke={C.ink} strokeWidth={4} />
        <ellipse cx={15} cy={2} rx={7} ry={14} transform="rotate(-30 15 2)" fill={skin} stroke={C.ink} strokeWidth={4} />
      </>
    ) : (
      <>
        <circle cx={0} cy={10} r={20} fill={skin} stroke={C.ink} strokeWidth={4} />
        <path d="M -12 2 L -12 18 M -2 0 L -2 20 M 8 2 L 8 18" stroke={C.ink} strokeWidth={2.5} opacity={0.45} />
      </>
    )}
  </g>
);

/** Brazo: hombro → codo → mano (+ objeto). `upright` = rotación acumulada para mantener objetos derechos. */
const Arm: React.FC<{
  x: number;
  y: number;
  sh: number;
  el: number;
  upright: number;
  hand: 'open' | 'fist' | 'point';
  hold: string;
  grain?: string;
  skin: string;
  cuff?: string;
  rope?: boolean;
}> = ({x, y, sh, el, upright, hand, hold, grain, skin, cuff, rope}) => (
  <g transform={`translate(${x},${y}) rotate(${sh})`}>
    <path d={limb(150, 20, 15)} fill={skin} stroke={C.ink} strokeWidth={5} filter={grain} />
    <g transform={`translate(0,150) rotate(${el})`}>
      <path d={limb(132, 15, 12)} fill={skin} stroke={C.ink} strokeWidth={5} filter={grain} />
      {cuff && <rect x={-16} y={98} width={32} height={20} rx={6} fill={cuff} stroke={C.ink} strokeWidth={4} />}
      {rope && (
        <g>
          <ellipse cx={0} cy={112} rx={19} ry={7} fill="none" stroke="#8a6a3a" strokeWidth={6} />
          <ellipse cx={0} cy={124} rx={18} ry={7} fill="none" stroke="#8a6a3a" strokeWidth={6} />
        </g>
      )}
      {hold === 'axe' && <Axe />}
      <Hand kind={hold === 'none' ? hand : 'fist'} y={136} skin={skin} />
      {hold === 'codex' && (
        <g transform={`translate(0,146) rotate(${-upright})`}>
          <Codex />
        </g>
      )}
      {hold === 'spear' && (
        <g transform={`translate(0,146) rotate(${-upright + 90 * Math.max(0, Math.min(1, (-sh - 30) / 40))})`}>
          <Spear />
        </g>
      )}
      {hold === 'shield' && (
        <g transform={`translate(0,120) rotate(${-upright})`}>
          <Shield />
        </g>
      )}
      <Peg r={12} />
    </g>
    <Peg r={16} />
  </g>
);

const Leg: React.FC<{x: number; y: number; hip: number; knee: number; grain?: string; skin: string}> = ({x, y, hip, knee, grain, skin}) => (
  <g transform={`translate(${x},${y}) rotate(${hip})`}>
    <path d={limb(200, 25, 18)} fill={skin} stroke={C.ink} strokeWidth={5} filter={grain} />
    <g transform={`translate(0,200) rotate(${knee})`}>
      <path d={limb(165, 18, 14)} fill={skin} stroke={C.ink} strokeWidth={5} filter={grain} />
      {/* sandalia */}
      <path d="M -18 156 C -22 182 -12 192 8 192 L 56 192 C 68 192 68 174 54 170 C 34 164 12 158 -18 156 Z" fill={skin} stroke={C.ink} strokeWidth={5} />
      <rect x={-24} y={190} width={88} height={12} rx={5} fill={C.edge} stroke={C.ink} strokeWidth={4} />
      <path d="M -8 176 L 30 168 M 6 186 L 36 176" stroke={C.copper} strokeWidth={6} strokeLinecap="round" />
      <Peg r={14} />
    </g>
  </g>
);

const Feather: React.FC<{len: number; rot: number; color: string; x: number; y: number}> = ({len, rot, color, x, y}) => (
  <g transform={`translate(${x},${y}) rotate(${rot})`}>
    <path d={`M 0 0 C -20 ${-len * 0.3} -16 ${-len * 0.75} 0 ${-len} C 16 ${-len * 0.75} 20 ${-len * 0.3} 0 0 Z`} fill={color} stroke={C.ink} strokeWidth={4} />
    <path d={`M 0 -6 L 0 ${-len + 12}`} stroke={C.ink} strokeWidth={2.5} opacity={0.5} />
    <path d={`M -9 ${-len * 0.82} Q 0 ${-len * 0.9} 9 ${-len * 0.82}`} stroke={C.cream} strokeWidth={4} fill="none" />
  </g>
);

const Head: React.FC<{
  look: Look;
  expr: Expr;
  blink: number;
  talk: number;
  gaze: [number, number];
  grain?: string;
  skin: string;
  t: number;
  seed: string;
}> = ({look, expr, blink, talk, gaze, grain, skin, t, seed}) => {
  const [gx, gy] = gaze;
  const eye = (cx: number, cy: number, rx: number, ry: number, pr: number) =>
    blink > 0.8 ? (
      <path d={`M ${cx - rx} ${cy + 2} Q ${cx} ${cy + 10} ${cx + rx} ${cy + 2}`} stroke={C.ink} strokeWidth={5} fill="none" strokeLinecap="round" />
    ) : (
      <g>
        <ellipse cx={cx} cy={cy} rx={rx} ry={ry * (1 - blink)} fill={C.cream} stroke={C.ink} strokeWidth={4} />
        <circle cx={cx + gx * rx * 0.38} cy={cy + gy * ry * 0.35} r={pr * (1 - blink * 0.5)} fill={C.ink} />
        <circle cx={cx + gx * rx * 0.38 + pr * 0.35} cy={cy + gy * ry * 0.35 - pr * 0.35} r={pr * 0.3} fill={C.cream} />
      </g>
    );
  const brow = (x0: number, x1: number, inner: 'L' | 'R') => {
    const y = -872 - expr.lift;
    const yi = y + expr.tilt;
    const yo = y - expr.tilt * 0.3;
    const [ya, yb] = inner === 'L' ? [yi, yo] : [yo, yi];
    return <path d={`M ${x0} ${ya} Q ${(x0 + x1) / 2} ${Math.min(ya, yb) - 7} ${x1} ${yb}`} stroke={C.ink} strokeWidth={10} strokeLinecap="round" fill="none" />;
  };
  const mouth = () => {
    if (talk > 0.05) return <ellipse cx={78} cy={-745} rx={13} ry={3 + talk * 10} fill={C.ink} />;
    switch (expr.mouth) {
      case 'smile':
        return (
          <g>
            <path d="M 54 -752 Q 76 -728 98 -750" stroke={C.ink} strokeWidth={6} fill="none" strokeLinecap="round" />
            <path d="M 50 -756 Q 48 -750 52 -746" stroke={C.ink} strokeWidth={4} fill="none" strokeLinecap="round" />
          </g>
        );
      case 'o':
        return <ellipse cx={80} cy={-744} rx={8} ry={11} fill={C.ink} />;
      case 'flat':
        return <path d="M 60 -745 L 96 -748" stroke={C.ink} strokeWidth={6} strokeLinecap="round" />;
      case 'grim':
        return (
          <g>
            <path d="M 56 -754 Q 78 -758 98 -754 Q 96 -732 78 -730 Q 60 -732 56 -754 Z" fill={C.ink} />
            <rect x={62} y={-753} width={30} height={7} fill={C.cream} />
          </g>
        );
      case 'frown':
        return <path d="M 58 -736 Q 76 -754 96 -740" stroke={C.ink} strokeWidth={6} fill="none" strokeLinecap="round" />;
      case 'smirk':
        return <path d="M 58 -746 Q 78 -738 98 -754" stroke={C.ink} strokeWidth={6} fill="none" strokeLinecap="round" />;
    }
  };
  const longHair = look === 'cautivo';
  return (
    <g>
      {/* plumas detrás de la cabeza */}
      {(look === 'astronomo' || look === 'guerrero') && (
        <g>
          {(look === 'astronomo' ? [-38, -18, 2] : [-24]).map((r, i) => (
            <Feather key={i} len={look === 'astronomo' ? 175 : 150} rot={r + Math.sin(t * 2.1 + i) * 2.5} color={i === 1 ? C.jadeD : C.jade} x={-46 + i * 10} y={-900} />
          ))}
        </g>
      )}
      {look === 'senor' && (
        <g>
          {[-50, -34, -18, -2, 14].map((r, i) => (
            <Feather key={i} len={240} rot={r + Math.sin(t * 1.8 + i) * 2.5} color={i % 2 ? C.marigold : C.jade} x={-40 + i * 8} y={-905} />
          ))}
        </g>
      )}
      {look === 'rey' && (
        <g>
          {[-70, -55, -40, -25].map((r, i) => (
            <Feather key={i} len={290} rot={r + Math.sin(t * 1.6 + i) * 3} color={i % 2 ? C.jadeD : C.jade} x={-50} y={-990} />
          ))}
        </g>
      )}
      {/* pelo de atrás (cautivo: suelto) */}
      {longHair && <path d="M -60 -900 C -110 -860 -112 -760 -80 -690 L -30 -700 C -50 -760 -40 -840 -10 -890 Z" fill={C.ink} />}
      {/* cabeza */}
      <path
        d="M -70 -760 C -100 -800 -98 -900 -40 -936 C 12 -964 80 -942 94 -882 C 100 -852 97 -830 94 -812 L 130 -772 C 134 -762 118 -760 100 -766 C 102 -754 98 -742 88 -738 C 94 -724 86 -710 70 -706 C 40 -698 0 -712 -30 -730 C -50 -740 -62 -748 -70 -760 Z"
        fill={skin}
        stroke={C.ink}
        strokeWidth={6}
        strokeLinejoin="round"
        filter={grain}
      />
      {/* sombra de la nariz y mejilla pintada */}
      <path d="M 96 -808 L 118 -776" stroke={C.woodD} strokeWidth={5} opacity={0.6} strokeLinecap="round" />
      <circle cx={36} cy={-774} r={17} fill={C.copper} opacity={0.35} />
      {/* pelo y chongo */}
      <path d="M -72 -768 C -100 -820 -92 -918 -40 -940 C 12 -966 72 -948 88 -902 C 50 -910 8 -902 -22 -882 C -44 -852 -52 -804 -72 -768 Z" fill={C.ink} />
      {!longHair && (
        <g>
          <ellipse cx={-58} cy={-926} rx={30} ry={26} fill={C.ink} />
          <rect x={-46} y={-946} width={12} height={36} rx={4} fill={C.copper} transform="rotate(-20 -40 -928)" />
        </g>
      )}
      {/* oreja */}
      <ellipse cx={-22} cy={-800} rx={15} ry={24} fill={skin} stroke={C.ink} strokeWidth={4} />
      <path d="M -26 -814 Q -16 -800 -26 -786" stroke={C.ink} strokeWidth={3} fill="none" opacity={0.6} />
      {longHair ? (
        // tiras de papel en las orejas: marca de cautivo
        <g>
          {[-14, 0, 14].map((a, i) => (
            <rect key={i} x={-28} y={-782} width={10} height={64 + i * 8} rx={3} fill={C.cream} stroke={C.ink} strokeWidth={3} transform={`rotate(${a + Math.sin(t * 2 + i) * 4} -23 -782)`} />
          ))}
        </g>
      ) : (
        <g>
          <circle cx={-24} cy={-770} r={16} fill={C.jade} stroke={C.ink} strokeWidth={4} />
          <circle cx={-24} cy={-770} r={6} fill={C.jadeD} />
        </g>
      )}
      {/* banda de la frente */}
      {(look === 'astronomo' || look === 'guerrero' || look === 'senor') && (
        <g>
          <path d="M -80 -874 Q 6 -910 92 -884 L 94 -860 Q 8 -884 -78 -850 Z" fill={C.cream} stroke={C.ink} strokeWidth={4} />
          {[...Array(8)].map((_, i) => {
            const x = -66 + i * 20;
            const y = -878 - Math.sin(((i + 0.5) / 8) * Math.PI) * 13;
            return <path key={i} d={`M ${x} ${y + 9} L ${x + 8} ${y - 3} L ${x + 16} ${y + 9} Z`} fill={i % 2 ? C.copper : C.jade} />;
          })}
        </g>
      )}
      {/* tocado de jaguar */}
      {look === 'rey' && (
        <g>
          <path d="M -84 -900 L -74 -1006 Q -20 -1046 54 -1024 L 112 -988 L 124 -946 L 96 -934 L 100 -900 Q 10 -918 -84 -900 Z" fill={C.marigold} stroke={C.ink} strokeWidth={6} strokeLinejoin="round" />
          <path d="M -50 -1018 L -36 -1056 L -16 -1024 Z" fill={C.marigold} stroke={C.ink} strokeWidth={5} />
          {[...Array(9)].map((_, i) => (
            <circle key={i} cx={-60 + (i % 3) * 38 + random(`${seed}-r${i}`) * 14} cy={-1000 + Math.floor(i / 3) * 30} r={9} fill="none" stroke={C.ink} strokeWidth={5} />
          ))}
          <ellipse cx={62} cy={-992} rx={14} ry={10} fill={C.cream} stroke={C.ink} strokeWidth={4} />
          <circle cx={66} cy={-992} r={5} fill={C.ink} />
          {[70, 86, 102].map((x) => (
            <path key={x} d={`M ${x} -944 L ${x + 7} -928 L ${x + 14} -944 Z`} fill={C.cream} stroke={C.ink} strokeWidth={3} />
          ))}
          <rect x={-86} y={-912} width={188} height={18} rx={6} fill={C.jade} stroke={C.ink} strokeWidth={4} />
        </g>
      )}
      {/* ojos, cejas y boca */}
      {eye(14, -838, 17, 23, 8.5)}
      {eye(62, -836, 21, 26, 10)}
      {brow(-4, 30, 'R')}
      {brow(44, 86, 'L')}
      {mouth()}
    </g>
  );
};

export const PuppetBody: React.FC<{l: PuppetLayer; seed: string}> = ({l, seed}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = (frame - Math.round((l.at ?? 0) * fps)) / fps;
  const look: Look = l.look ?? 'astronomo';
  const id = sanitize(`pp-${seed}`);
  const P = poseAt(l, t);

  // respiración y balanceo de marioneta
  const a = l.idle ?? 1;
  const sn = (p: number, ph = 0) => Math.sin((t / p) * Math.PI * 2 + ph);
  P.torso += a * 1.2 * sn(3.2);
  P.neck += a * 2 * sn(2.7, 1);
  P.shoulderB += a * 2.5 * sn(3, 0.5);
  P.shoulderF += a * 2.5 * sn(3.4, 2);
  P.cape += a * 3 * sn(2.4);
  let bob = a * 3 * sn(1.6);

  // caminar
  if (l.walk) {
    const w = l.walk;
    if (t >= (w.from ?? 0) && t <= (w.to ?? 1e9)) {
      const ph = (t - (w.from ?? 0)) * (w.speed ?? 1.4) * Math.PI * 2;
      const s = w.stride ?? 24;
      P.hipF += s * Math.sin(ph);
      P.hipB -= s * Math.sin(ph);
      P.kneeF += 34 * Math.max(0, Math.sin(ph));
      P.kneeB += 34 * Math.max(0, -Math.sin(ph));
      P.shoulderF -= s * 0.6 * Math.sin(ph);
      P.shoulderB += s * 0.6 * Math.sin(ph);
      P.cape += 6 * Math.abs(Math.sin(ph));
      bob -= 7 * Math.abs(Math.cos(ph));
    }
  }

  // parpadeo cada ~3.4 s (con variación por personaje)
  const bp = (t + random(`${seed}-blink`) * 3) % 3.4;
  const blink = bp < 0.07 ? bp / 0.07 : bp < 0.14 ? 1 - (bp - 0.07) / 0.07 : 0;
  // boca al hablar
  let talk = 0;
  for (const [s0, s1] of l.talk ?? []) if (t >= s0 && t <= s1) talk = 0.5 + 0.5 * Math.abs(Math.sin(t * 13 + Math.sin(t * 5)));

  const expr = EXPR[exprAt(l, t)];
  const gaze = l.gaze ?? (exprAt(l, t) === 'wonder' ? [0.5, -0.9] : exprAt(l, t) === 'sad' ? [0.4, 0.8] : [0.6, 0]);
  const skin = C.wood;
  const k = l.h / 950;
  const W = l.h * 0.9;
  const facing = l.facing ?? 1;

  const holdF = l.holdF ?? (look === 'rey' || look === 'guerrero' ? 'spear' : 'none');
  const holdB = l.holdB ?? (look === 'astronomo' ? 'codex' : look === 'guerrero' ? 'shield' : 'none');
  const handF = l.handF ?? (look === 'astronomo' && P.shoulderF < -90 ? 'point' : 'open');
  const cuff = look === 'cautivo' ? undefined : C.jade;
  const rope = look === 'cautivo';

  const capeColor = look === 'rey' ? C.marigold : C.cream;
  const capeOn = look === 'astronomo' || look === 'rey' || look === 'senor';

  return (
    <svg width={W} height={l.h} style={{overflow: 'visible', filter: l.silhouette ? 'brightness(0.16) saturate(0)' : 'drop-shadow(0 18px 18px rgba(0,0,0,0.35))'}}>
      <g transform={`translate(${W / 2 + P.x * k * facing},${l.h + (P.y + bob) * k}) scale(${k * facing},${k})`}>
        {/* capa trasera */}
        {capeOn && (
          <g transform={`rotate(${P.torso} 0 -405) rotate(${P.cape} 0 -665)`}>
            <path
              d="M -74 -672 C -120 -600 -150 -470 -168 -360 L -60 -350 L 50 -372 C 66 -480 74 -600 74 -672 Z"
              fill={capeColor}
              stroke={C.ink}
              strokeWidth={6}
              strokeLinejoin="round"
            />
            <path d="M -86 -640 C -124 -560 -146 -460 -158 -372" stroke={look === 'rey' ? C.ink : C.copper} strokeWidth={16} fill="none" strokeDasharray={look === 'rey' ? '2 26' : '26 10'} strokeLinecap="round" />
            {look === 'rey' ? (
              [...Array(10)].map((_, i) => (
                <circle key={i} cx={-130 + (i % 3) * 40 + random(`${seed}-c${i}`) * 20} cy={-600 + Math.floor(i / 3) * 70} r={11} fill="none" stroke={C.ink} strokeWidth={5} />
              ))
            ) : (
              <FolkDots pts={[[-120, -470], [-96, -540], [-138, -400], [-70, -430]]} seed={`${seed}-cape`} />
            )}
            <path d="M -168 -360 L -60 -350 L 50 -372" stroke={C.copper} strokeWidth={12} fill="none" />
          </g>
        )}
        {/* piernas */}
        <Leg x={-30} y={-405} hip={P.hipB} knee={P.kneeB} grain={undefined} skin={C.woodD} />
        <Leg x={30} y={-405} hip={P.hipF} knee={P.kneeF} grain={undefined} skin={skin} />
        <g transform={`rotate(${P.torso} 0 -405)`}>
          {/* cadera y torso */}
          <rect x={-54} y={-436} width={108} height={64} rx={26} fill={skin} stroke={C.ink} strokeWidth={5} />
          <path
            d="M -48 -400 C -54 -480 -70 -590 -70 -640 Q -70 -668 -44 -672 L 44 -672 Q 70 -668 70 -640 C 70 -590 54 -480 48 -400 Z"
            fill={skin}
            stroke={C.ink}
            strokeWidth={6}
           
          />
          <path d="M -30 -600 Q -14 -588 -2 -600 M 12 -600 Q 28 -588 42 -600" stroke={C.woodD} strokeWidth={4} fill="none" opacity={0.7} />
          <circle cx={6} cy={-500} r={4} fill={C.woodD} />
          <rect x={-15} y={-704} width={30} height={40} rx={8} fill={skin} stroke={C.ink} strokeWidth={5} />
          {/* túnica de jaguar (señor) o chaleco acolchado (guerrero) */}
          {look === 'senor' && (
            <g>
              <path d="M -74 -668 L 74 -668 L 70 -380 L -70 -380 Z" fill={C.marigold} stroke={C.ink} strokeWidth={6} />
              {[...Array(12)].map((_, i) => (
                <circle key={i} cx={-48 + (i % 4) * 32} cy={-630 + Math.floor(i / 4) * 80 + (i % 2) * 20} r={9} fill="none" stroke={C.ink} strokeWidth={5} />
              ))}
            </g>
          )}
          {look === 'guerrero' && (
            <g>
              <path d="M -72 -668 L 72 -668 L 64 -430 L -64 -430 Z" fill={C.cream} stroke={C.ink} strokeWidth={6} />
              {[...Array(6)].map((_, i) => (
                <line key={i} x1={-64} x2={64} y1={-640 + i * 38} y2={-640 + i * 38} stroke={C.copper} strokeWidth={4} />
              ))}
              {[...Array(4)].map((_, i) => (
                <line key={`v${i}`} x1={-36 + i * 24} x2={-36 + i * 24} y1={-668} y2={-430} stroke={C.copper} strokeWidth={3} opacity={0.7} />
              ))}
            </g>
          )}
          {/* taparrabo */}
          <rect x={-58} y={-440} width={116} height={28} rx={8} fill={look === 'rey' ? C.blue : C.copper} stroke={C.ink} strokeWidth={5} />
          <path d={`M -26 -414 L 26 -414 L ${30 + Math.sin(t * 2) * 2} -290 L ${-30 + Math.sin(t * 2) * 2} -290 Z`} fill={C.cream} stroke={C.ink} strokeWidth={5} />
          <rect x={-29} y={-318} width={58} height={12} fill={look === 'rey' ? C.copper : C.blue} />
          {[...Array(6)].map((_, i) => (
            <line key={i} x1={-25 + i * 10} x2={-25 + i * 10 + Math.sin(t * 2) * 2} y1={-292} y2={-272} stroke={C.ink} strokeWidth={3} />
          ))}
          {/* brazo trasero */}
          <Arm
            x={-70}
            y={-652}
            sh={P.shoulderB}
            el={P.elbowB}
            upright={P.torso + P.shoulderB + P.elbowB}
            hand={l.handB ?? 'open'}
            hold={holdB}
            grain={undefined}
            skin={C.woodD}
            cuff={cuff}
            rope={rope}
          />
          {/* capita de hombros con greca escalonada */}
          {look === 'astronomo' && (
            <g>
              <path
                d="M -88 -676 Q 0 -704 88 -676 L 96 -618 L 72 -600 L 54 -608 L 34 -590 L 14 -602 L -6 -588 L -26 -602 L -46 -590 L -66 -606 L -92 -618 Z"
                fill={C.cream}
                stroke={C.ink}
                strokeWidth={6}
                strokeLinejoin="round"
              />
              <path d="M -84 -626 L -66 -616 L -46 -600 L -26 -612 L -6 -598 L 14 -612 L 34 -600 L 54 -618 L 72 -610 L 88 -626" stroke={C.copper} strokeWidth={10} fill="none" strokeLinejoin="round" />
              <FolkDots pts={[[-44, -650], [20, -656], [62, -640]]} seed={`${seed}-poncho`} />
            </g>
          )}
          {/* collar de jade */}
          {look !== 'cautivo' &&
            [...Array(9)].map((_, i) => {
              const u = i / 8;
              return <circle key={i} cx={-48 + u * 104} cy={-672 + Math.sin(u * Math.PI) * 26} r={9} fill={C.jade} stroke={C.ink} strokeWidth={3} />;
            })}
          {look === 'rey' && <rect x={-10} y={-648} width={36} height={52} rx={8} fill={C.jade} stroke={C.ink} strokeWidth={4} />}
          {/* cabeza */}
          <g transform={`rotate(${P.neck} 0 -690) translate(0,-690) scale(1.17) translate(0,690)`}>
            <Head look={look} expr={expr} blink={blink} talk={talk} gaze={gaze} grain={undefined} skin={skin} t={t} seed={seed} />
          </g>
          {/* brazo delantero */}
          <Arm
            x={70}
            y={-652}
            sh={P.shoulderF}
            el={P.elbowF}
            upright={P.torso + P.shoulderF + P.elbowF}
            hand={handF}
            hold={holdF}
            grain={undefined}
            skin={skin}
            cuff={cuff}
            rope={rope}
          />
        </g>
      </g>
    </svg>
  );
};

// ───────────────────────────── Escenario ─────────────────────────────

/** Copia oscura desplazada: el grueso de la tabla recortada. */
const Thick: React.FC<{children: React.ReactNode; dx?: number; dy?: number}> = ({children, dx = 0, dy = 12}) => (
  <g>
    <g transform={`translate(${dx},${dy})`} style={{filter: 'brightness(0.32) saturate(0.6)'}}>
      {children}
    </g>
    {children}
  </g>
);

function starPath(R: number, r: number, n: number) {
  const pts: string[] = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2;
    const rr = i % 2 ? r : R;
    pts.push(`${(Math.cos(a) * rr).toFixed(1)},${(Math.sin(a) * rr).toFixed(1)}`);
  }
  return `M ${pts.join(' L ')} Z`;
}

const BACKDROPS: Record<string, string[]> = {
  dusk: ['#6f3520', '#a8633d', '#d9955a', '#ecc79a'],
  night: ['#161b26', '#25324a', '#3d5a78', '#6c8fa6'],
  blood: ['#4a1812', '#8f3524', '#c4612f', '#e2a05e'],
  paper: ['#e9decd', '#e3d4bd', '#dccab0', '#d2bd9e'],
  mural: ['#3c7f95', '#4f9fb5', '#5aa6b8', '#4a93a8'],
};

const WoodShape: React.FC<{l: WoodLayer; seed: string}> = ({l, seed}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = (frame - Math.round((l.at ?? 0) * fps)) / fps;
  const id = sanitize(`wd-${seed}`);
  const {w, h} = l;
  const sd = `${seed}-${l.seed ?? 0}`;
  const grainH = `${id}-gh`;
  const defs = (
    <defs>
      <GrainFilter id={grainH} dir="h" strength={l.tone === 'paper' ? 0.35 : 0.7} seed={(l.seed ?? 3) + 1} />
    </defs>
  );
  const svg = (children: React.ReactNode, shadow = true) => (
    <svg width={w} height={h} style={{overflow: 'visible', filter: shadow ? 'drop-shadow(0 14px 16px rgba(0,0,0,0.35))' : undefined}}>
      {defs}
      {children}
    </svg>
  );

  switch (l.shape) {
    case 'backdrop': {
      const g = BACKDROPS[l.tone ?? 'dusk'] ?? BACKDROPS.dusk;
      const gid = `${id}-sky`;
      const mural = l.tone === 'mural';
      const stars = l.tone === 'paper' || mural ? 0 : 46;
      return svg(
        <>
          <defs>
            <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={g[0]} />
              <stop offset="0.42" stopColor={g[1]} />
              <stop offset="0.75" stopColor={g[2]} />
              <stop offset="1" stopColor={g[3]} />
            </linearGradient>
          </defs>
          <rect width={w} height={h} fill={`url(#${gid})`} filter={`url(#${grainH})`} />
          {mural && (
            <g>
              <rect x={0} y={h * 0.86} width={w} height={h * 0.14} fill="#a8452e" />
              <rect x={0} y={h * 0.86} width={w} height={12} fill={C.marigold} />
              <rect x={0} y={0} width={w} height={h * 0.08} fill="#a8452e" />
              <rect x={0} y={h * 0.08 - 12} width={w} height={12} fill={C.marigold} />
            </g>
          )}
          {!mural && Array.from({length: Math.ceil(h / 150)}).map((_, i) => (
            <g key={i}>
              <line x1={0} x2={w} y1={i * 150 + 148} y2={i * 150 + 148} stroke={C.ink} strokeWidth={4} opacity={0.3} />
              <line x1={0} x2={w} y1={i * 150 + 152} y2={i * 150 + 152} stroke="#fff" strokeWidth={2} opacity={0.1} />
            </g>
          ))}
          {Array.from({length: stars}).map((_, i) => {
            const x = random(`${sd}-sx${i}`) * w;
            const y = random(`${sd}-sy${i}`) * h * 0.55;
            const s = 4 + random(`${sd}-ss${i}`) * 8;
            const tw = 0.55 + 0.45 * Math.sin(t * (1.5 + random(`${sd}-st${i}`) * 2) + i);
            return <path key={i} d={starPath(s, s * 0.3, 4)} transform={`translate(${x},${y})`} fill={C.cream} opacity={tw} />;
          })}
        </>,
        false,
      );
    }
    case 'star': {
      const R = Math.min(w, h) / 2;
      const pulse = 0.4 + 0.15 * Math.sin(t * 2.2);
      const gid = `${id}-glow`;
      return svg(
        <g transform={`translate(${w / 2},${h / 2})`}>
          <defs>
            <radialGradient id={gid}>
              <stop offset="0" stopColor={C.marigold} stopOpacity={0.9} />
              <stop offset="1" stopColor={C.marigold} stopOpacity={0} />
            </radialGradient>
          </defs>
          <circle r={R * 1.9} fill={`url(#${gid})`} opacity={pulse} />
          <g transform={`rotate(${Math.sin(t * 0.8) * 5})`}>
            <Thick dy={8}>
              <path d={starPath(R, R * 0.42, 8)} fill={C.cream} stroke={C.ink} strokeWidth={6} strokeLinejoin="round" />
            </Thick>
            <path d={starPath(R * 0.62, R * 0.28, 8)} fill={C.marigold} stroke={C.copper} strokeWidth={4} />
            <circle r={R * 0.16} fill={C.cream} stroke={C.ink} strokeWidth={4} />
          </g>
        </g>,
        false,
      );
    }
    case 'cloud': {
      const n = 4;
      const bumps = Array.from({length: n}).map((_, i) => {
        const u = (i + 0.5) / n;
        const r = h * (0.3 + random(`${sd}-cb${i}`) * 0.18) * (1 - Math.abs(u - 0.5) * 0.6);
        return {x: u * w, y: h * 0.62 - r * 0.45, r};
      });
      const shape = (fill: string, grow: number) => (
        <g fill={fill}>
          {bumps.map((b, i) => (
            <circle key={i} cx={b.x} cy={b.y} r={b.r + grow} />
          ))}
          <rect x={w * 0.06 - grow} y={h * 0.5 - grow} width={w * 0.88 + grow * 2} height={h * 0.32 + grow * 2} rx={h * 0.16} />
        </g>
      );
      const dx = (l.drift ?? 0) * Math.sin(t / 5 + (l.seed ?? 0));
      return svg(
        <g transform={`translate(${dx},0)`}>
          <g transform="translate(0,12)" style={{filter: 'brightness(0.45)'}}>
            {shape(C.copper, 6)}
          </g>
          {shape(C.ink, 6)}
          <g filter={`url(#${grainH})`}>{shape(C.cream, 0)}</g>
          {bumps.slice(0, 2).map((b, i) => (
            <path
              key={i}
              d={`M ${b.x + b.r * 0.5} ${b.y} a ${b.r * 0.5} ${b.r * 0.5} 0 1 0 ${-b.r * 0.5} ${b.r * 0.5} a ${b.r * 0.3} ${b.r * 0.3} 0 1 1 ${b.r * 0.25} ${-b.r * 0.3}`}
              fill="none"
              stroke={C.copper}
              strokeWidth={7}
              strokeLinecap="round"
            />
          ))}
          <line x1={w * 0.12} x2={w * 0.88} y1={h * 0.72} y2={h * 0.72} stroke={C.copper} strokeWidth={6} strokeLinecap="round" opacity={0.7} />
        </g>,
      );
    }
    case 'temple': {
      const X = (u: number) => u * w;
      const Y = (v: number) => v * h;
      const tiers = 6;
      const tierEls = Array.from({length: tiers}).map((_, i) => {
        const v0 = 1 - (i / tiers) * 0.58;
        const v1 = 1 - ((i + 1) / tiers) * 0.58;
        const half0 = 0.5 - i * 0.042;
        const half1 = half0 - 0.012;
        return (
          <g key={i}>
            <path
              d={`M ${X(0.5 - half0)} ${Y(v0)} L ${X(0.5 - half1)} ${Y(v1)} L ${X(0.5 + half1)} ${Y(v1)} L ${X(0.5 + half0)} ${Y(v0)} Z`}
              fill={i % 2 ? C.stone : '#d4bd93'}
              stroke={C.ink}
              strokeWidth={5}
              strokeLinejoin="round"
              filter={`url(#${grainH})`}
            />
            <line x1={X(0.5 - half1)} x2={X(0.5 + half1)} y1={Y(v1) + 14} y2={Y(v1) + 14} stroke={C.ink} strokeWidth={3} opacity={0.35} />
            <rect x={X(0.5 - half1) + 8} y={Y(v1) + 22} width={X(half1 * 2) - 16} height={10} fill={i % 2 ? C.copper : C.blue} opacity={0.75} />
          </g>
        );
      });
      const steps = 22;
      const top = 0.42;
      return svg(
        <Thick dx={10} dy={10}>
          {tierEls}
          {/* escalinata */}
          <path
            d={`M ${X(0.37)} ${Y(1)} L ${X(0.42)} ${Y(top)} L ${X(0.58)} ${Y(top)} L ${X(0.63)} ${Y(1)} Z`}
            fill={C.stoneL}
            stroke={C.ink}
            strokeWidth={5}
            filter={`url(#${grainH})`}
          />
          {Array.from({length: steps}).map((_, i) => {
            const v = top + ((i + 1) / steps) * (1 - top);
            const half = 0.08 + ((v - top) / (1 - top)) * 0.05;
            return <line key={i} x1={X(0.5 - half)} x2={X(0.5 + half)} y1={Y(v)} y2={Y(v)} stroke={C.ink} strokeWidth={3} opacity={0.4} />;
          })}
          <path d={`M ${X(0.37)} ${Y(1)} L ${X(0.42)} ${Y(top)}`} stroke={C.blue} strokeWidth={14} />
          <path d={`M ${X(0.63)} ${Y(1)} L ${X(0.58)} ${Y(top)}`} stroke={C.blue} strokeWidth={14} />
          {/* santuario */}
          <rect x={X(0.32)} y={Y(0.24)} width={X(0.36)} height={Y(0.18)} fill={C.stone} stroke={C.ink} strokeWidth={5} filter={`url(#${grainH})`} />
          <rect x={X(0.32)} y={Y(0.255)} width={X(0.36)} height={Y(0.04)} fill={C.blue} stroke={C.ink} strokeWidth={3} />
          {[0, 1, 2, 3, 4].map((i) => (
            <circle key={i} cx={X(0.36 + i * 0.07)} cy={Y(0.275)} r={Math.min(w, h) * 0.011} fill="none" stroke={C.cream} strokeWidth={4} />
          ))}
          <rect x={X(0.455)} y={Y(0.32)} width={X(0.09)} height={Y(0.1)} fill={C.ink} />
          {/* crestería con máscara */}
          <rect x={X(0.38)} y={Y(0.03)} width={X(0.24)} height={Y(0.21)} fill="#d4bd93" stroke={C.ink} strokeWidth={5} />
          {[0, 1, 2].map((r) =>
            [0, 1, 2, 3].map((c) => (
              <rect key={`${r}${c}`} x={X(0.395 + c * 0.055)} y={Y(0.045 + r * 0.03)} width={X(0.035)} height={Y(0.018)} fill={C.ink} opacity={0.55} />
            )),
          )}
          <rect x={X(0.41)} y={Y(0.15)} width={X(0.18)} height={Y(0.075)} rx={8} fill={C.copper} stroke={C.ink} strokeWidth={4} />
          <circle cx={X(0.46)} cy={Y(0.18)} r={X(0.016)} fill={C.cream} stroke={C.ink} strokeWidth={3} />
          <circle cx={X(0.54)} cy={Y(0.18)} r={X(0.016)} fill={C.cream} stroke={C.ink} strokeWidth={3} />
          <rect x={X(0.465)} y={Y(0.205)} width={X(0.07)} height={Y(0.01)} fill={C.ink} />
        </Thick>,
      );
    }
    case 'jungle': {
      const far = l.tone === 'far';
      const n = Math.ceil(w / (far ? 90 : 130));
      const cols = far ? ['#7d9a78', '#8fae86', '#6f8c6a'] : ['#2f6b4f', C.jade, '#4f9a6e', '#2c5d45'];
      return svg(
        <g opacity={far ? 0.9 : 1}>
          <rect x={0} y={h * 0.55} width={w} height={h * 0.45} fill={cols[0]} />
          {Array.from({length: n + 1}).map((_, i) => {
            const x = (i / n) * w + (random(`${sd}-jx${i}`) - 0.5) * 40;
            const r = (far ? 50 : 72) * (0.8 + random(`${sd}-jr${i}`) * 0.5);
            const y = h * 0.5 - random(`${sd}-jy${i}`) * h * 0.25;
            const col = cols[Math.floor(random(`${sd}-jc${i}`) * cols.length)];
            const sway = Math.sin(t * 1.1 + i) * (far ? 0.6 : 1.4);
            return (
              <g key={i} transform={`rotate(${sway} ${x} ${h})`}>
                <rect x={x - 9} y={y} width={18} height={h - y} fill={C.woodD} stroke={C.ink} strokeWidth={far ? 2 : 4} />
                <g>
                  <circle cx={x} cy={y} r={r + 5} fill={C.ink} opacity={far ? 0.35 : 1} />
                  <circle cx={x - r * 0.6} cy={y + r * 0.35} r={r * 0.72 + 5} fill={C.ink} opacity={far ? 0.35 : 1} />
                  <circle cx={x + r * 0.6} cy={y + r * 0.3} r={r * 0.7 + 5} fill={C.ink} opacity={far ? 0.35 : 1} />
                  <g fill={col} filter={far ? undefined : `url(#${grainH})`}>
                    <circle cx={x} cy={y} r={r} />
                    <circle cx={x - r * 0.6} cy={y + r * 0.35} r={r * 0.72} />
                    <circle cx={x + r * 0.6} cy={y + r * 0.3} r={r * 0.7} />
                  </g>
                  {!far && <path d={`M ${x - r * 0.5} ${y - r * 0.3} Q ${x} ${y - r * 0.75} ${x + r * 0.45} ${y - r * 0.35}`} stroke={C.cream} strokeWidth={5} fill="none" opacity={0.35} />}
                </g>
              </g>
            );
          })}
        </g>,
        !far,
      );
    }
    case 'plaza': {
      const gid = `${id}-floor`;
      const lines: number[] = [];
      for (let y = 0, s = 30; y < h; s *= 1.18, y += s) lines.push(y);
      return svg(
        <>
          <defs>
            <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#d8b183" />
              <stop offset="1" stopColor="#a8703f" />
            </linearGradient>
          </defs>
          <rect width={w} height={h} fill={`url(#${gid})`} filter={`url(#${grainH})`} />
          <line x1={0} x2={w} y1={2} y2={2} stroke={C.ink} strokeWidth={6} />
          {lines.map((y, i) => (
            <g key={i}>
              <line x1={0} x2={w} y1={y} y2={y} stroke={C.ink} strokeWidth={3} opacity={0.35} />
              {Array.from({length: 6}).map((_, k) => {
                const x = ((k + (i % 2) * 0.5) / 5.5) * w;
                return <line key={k} x1={x} x2={x} y1={y} y2={lines[i + 1] ?? h} stroke={C.ink} strokeWidth={2} opacity={0.2} />;
              })}
            </g>
          ))}
        </>,
        false,
      );
    }
    case 'leaves': {
      const side = l.tone ?? 'both';
      const leaves: Array<{x: number; rot: number; len: number; wd: number; col: string; ph: number}> = [];
      const cols = ['#2f6b4f', C.jade, '#4a7d3a', '#2c5d45', C.copper, '#3f7a55', C.marigold];
      const add = (fromX: number, dir: number, count: number) => {
        for (let i = 0; i < count; i++) {
          const u = i / (count - 1);
          const r = random(`${sd}-${dir}-${i}`);
          leaves.push({
            x: fromX + dir * u * w * 0.32,
            rot: dir * (-62 + u * 82) + (r - 0.5) * 12,
            len: h * (0.55 + r * 0.4) * (1 - u * 0.35),
            wd: 0.32 + r * 0.12,
            col: cols[Math.floor(random(`${sd}-c${dir}${i}`) * (i % 4 === 3 ? cols.length : 4))],
            ph: r * 6,
          });
        }
      };
      if (side !== 'right') add(0, 1, 7);
      if (side !== 'left') add(w, -1, 7);
      if (side === 'both')
        for (let i = 0; i < 5; i++)
          leaves.push({x: w * (0.3 + i * 0.1), rot: (random(`${sd}-m${i}`) - 0.5) * 70, len: h * 0.32, wd: 0.36, col: cols[i % 4], ph: i});
      return svg(
        <>
          {leaves
            .slice()
            .sort((a, b) => b.len - a.len)
            .map((lf, i) => {
              const L = lf.len;
              const Wd = L * lf.wd;
              const d = `M 0 0 C ${-Wd} ${-L * 0.18} ${-Wd * 0.95} ${-L * 0.78} 0 ${-L} C ${Wd * 0.95} ${-L * 0.78} ${Wd} ${-L * 0.18} 0 0 Z`;
              const sway = Math.sin(t * 1.3 + lf.ph) * 2.5;
              return (
                <g key={i} transform={`translate(${lf.x},${h + 20}) rotate(${lf.rot + sway})`}>
                  <path d={d} transform="translate(0,12)" fill={C.edge} />
                  <path d={d} fill={lf.col} stroke={C.ink} strokeWidth={6} />
                  <path d={`M 0 -8 L 0 ${-L * 0.94}`} stroke={C.ink} strokeWidth={4} opacity={0.6} />
                  {Array.from({length: 6}).map((_, k) => {
                    const y = -L * (0.18 + k * 0.12);
                    const sp = Wd * 0.7 * Math.sin(((k + 1) / 7) * Math.PI);
                    return (
                      <g key={k}>
                        <path d={`M 0 ${y} Q ${-sp * 0.5} ${y - 6} ${-sp} ${y - L * 0.06}`} stroke={C.ink} strokeWidth={3} fill="none" opacity={0.45} />
                        <path d={`M 0 ${y} Q ${sp * 0.5} ${y - 6} ${sp} ${y - L * 0.06}`} stroke={C.ink} strokeWidth={3} fill="none" opacity={0.45} />
                      </g>
                    );
                  })}
                  {[0.3, 0.45, 0.6].map((v, k) => (
                    <circle key={k} cx={0} cy={-L * v} r={5} fill={C.cream} opacity={0.75} />
                  ))}
                </g>
              );
            })}
        </>,
      );
    }
    case 'stela': {
      const tone = l.tone ?? 'glyphs';
      const U = (u: number) => u * w;
      const V = (v: number) => v * h;
      const relief = '#c4ab80';
      return svg(
        <Thick dx={10} dy={10}>
          <path
            d={`M 0 ${h} L 0 ${w * 0.3} Q 0 0 ${w / 2} 0 Q ${w} 0 ${w} ${w * 0.3} L ${w} ${h} Z`}
            fill={C.stone}
            stroke={C.ink}
            strokeWidth={6}
            filter={`url(#${grainH})`}
          />
          <rect x={w * 0.08} y={w * 0.22} width={w * 0.84} height={h - w * 0.3} rx={10} fill="none" stroke={C.ink} strokeWidth={4} opacity={0.6} />
          {tone === 'ruler' ? (
            <g stroke={C.ink} strokeWidth={4} strokeLinejoin="round">
              {/* columna de glifos */}
              {Array.from({length: 7}).map((_, r) => (
                <rect key={r} x={U(0.12)} y={V(0.1) + r * V(0.085)} width={U(0.16)} height={V(0.07)} rx={8} fill={r % 3 === 1 ? C.copper : relief} />
              ))}
              {/* rey en relieve */}
              {[-50, -30, -10, 10].map((a, i) => (
                <path key={i} d={`M ${U(0.6)} ${V(0.2)} l ${Math.sin((a * Math.PI) / 180) * U(0.3)} ${-Math.cos((a * Math.PI) / 180) * V(0.12)}`} strokeWidth={U(0.05)} stroke={i % 2 ? C.jade : relief} strokeLinecap="round" />
              ))}
              <path d={`M ${U(0.46)} ${V(0.2)} L ${U(0.74)} ${V(0.18)} L ${U(0.76)} ${V(0.24)} L ${U(0.48)} ${V(0.26)} Z`} fill={C.marigold} />
              <path
                d={`M ${U(0.5)} ${V(0.26)} Q ${U(0.47)} ${V(0.3)} ${U(0.5)} ${V(0.33)} L ${U(0.54)} ${V(0.34)} L ${U(0.52)} ${V(0.36)} L ${U(0.62)} ${V(0.36)} Q ${U(0.68)} ${V(0.31)} ${U(0.64)} ${V(0.26)} Z`}
                fill={relief}
              />
              <rect x={U(0.48)} y={V(0.37)} width={U(0.22)} height={V(0.22)} rx={10} fill={relief} />
              <rect x={U(0.36)} y={V(0.43)} width={U(0.48)} height={V(0.035)} rx={8} fill={C.copper} />
              <circle cx={U(0.35)} cy={V(0.447)} r={U(0.04)} fill={C.jade} />
              <circle cx={U(0.85)} cy={V(0.447)} r={U(0.04)} fill={C.jade} />
              <path d={`M ${U(0.46)} ${V(0.59)} L ${U(0.72)} ${V(0.59)} L ${U(0.75)} ${V(0.66)} L ${U(0.43)} ${V(0.66)} Z`} fill={C.cream} />
              <rect x={U(0.5)} y={V(0.66)} width={U(0.07)} height={V(0.2)} rx={6} fill={relief} />
              <rect x={U(0.62)} y={V(0.66)} width={U(0.07)} height={V(0.2)} rx={6} fill={relief} />
              {/* cautivo pequeño bajo sus pies */}
              <ellipse cx={U(0.7)} cy={V(0.89)} rx={U(0.14)} ry={V(0.035)} fill="#b39668" />
              <circle cx={U(0.84)} cy={V(0.86)} r={U(0.045)} fill="#b39668" />
              <path d={`M ${U(0.84)} ${V(0.86)} l ${U(0.02)} ${V(0.05)}`} stroke={C.cream} strokeWidth={6} />
            </g>
          ) : (
            Array.from({length: Math.floor((h - w * 0.4) / (w * 0.22))}).map((_, r) =>
              [0, 1, 2].map((c) => (
                <rect
                  key={`${r}${c}`}
                  x={w * (0.17 + c * 0.23)}
                  y={w * 0.32 + r * w * 0.22}
                  width={w * 0.18}
                  height={w * 0.16}
                  rx={w * 0.05}
                  fill={tone === 'moss' ? '#c9b083' : random(`${sd}-g${r}${c}`) > 0.5 ? C.copper : '#c9b083'}
                  stroke={C.ink}
                  strokeWidth={3}
                  opacity={tone === 'moss' ? 0.3 : 0.85}
                />
              )),
            )
          )}
          {tone === 'moss' && (
            <g>
              {Array.from({length: 9}).map((_, i) => (
                <circle key={i} cx={random(`${sd}-mx${i}`) * w} cy={random(`${sd}-my${i}`) * h} r={w * (0.06 + random(`${sd}-mr${i}`) * 0.08)} fill={i % 2 ? '#5f8a4a' : '#4a7d3a'} stroke={C.ink} strokeWidth={3} opacity={0.9} />
              ))}
              {Array.from({length: 5}).map((_, i) => {
                const x0 = random(`${sd}-vx${i}`) * w;
                return (
                  <path
                    key={`v${i}`}
                    d={`M ${x0} -10 C ${x0 + 60} ${h * 0.25} ${x0 - 60} ${h * 0.5} ${x0 + 30} ${h * (0.7 + random(`${sd}-vl${i}`) * 0.3)}`}
                    stroke={i % 2 ? C.jadeD : '#3f6b35'}
                    strokeWidth={12}
                    fill="none"
                    strokeLinecap="round"
                  />
                );
              })}
            </g>
          )}
        </Thick>,
      );
    }
    case 'frame': {
      const b = Math.min(w, h) * 0.09;
      return svg(
        <g>
          <path fillRule="evenodd" d={`M0 0 H${w} V${h} H0 Z M${b} ${b} V${h - b} H${w - b} V${b} Z`} fill={C.woodD} stroke={C.ink} strokeWidth={6} filter={`url(#${grainH})`} />
          <path d={`M0 0 H${w} L${w - b} ${b} H${b} V${h - b} L0 ${h} Z`} fill={C.woodL} opacity={0.45} />
          <rect x={b - 8} y={b - 8} width={w - 2 * b + 16} height={h - 2 * b + 16} fill="none" stroke={C.marigold} strokeWidth={10} />
          <rect x={b} y={b} width={w - 2 * b} height={h - 2 * b} fill="none" stroke={C.ink} strokeWidth={5} />
          {[
            [b / 2, b / 2],
            [w - b / 2, b / 2],
            [b / 2, h - b / 2],
            [w - b / 2, h - b / 2],
          ].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={b * 0.22} fill={C.copper} stroke={C.ink} strokeWidth={3} />
          ))}
        </g>,
      );
    }
    case 'numeral': {
      const v = Math.max(0, Math.min(19, Math.round(l.value ?? 0)));
      const bars = Math.floor(v / 5);
      const dots = v % 5;
      const bh = w * 0.17;
      const gap = w * 0.07;
      const dr = w * 0.085;
      const total = (dots ? dr * 2 + gap : 0) + bars * (bh + gap) - gap;
      let y = (h - Math.max(total, bh)) / 2;
      const els: React.ReactNode[] = [];
      if (v === 0) {
        els.push(
          <g key="z">
            <ellipse cx={w / 2} cy={h / 2} rx={w * 0.42} ry={w * 0.22} fill={C.cream} stroke={C.ink} strokeWidth={6} />
            <path d={`M ${w * 0.18} ${h / 2} Q ${w / 2} ${h / 2 - w * 0.18} ${w * 0.82} ${h / 2}`} stroke={C.ink} strokeWidth={5} fill="none" />
            <path d={`M ${w * 0.3} ${h / 2 + w * 0.05} Q ${w / 2} ${h / 2 - w * 0.06} ${w * 0.7} ${h / 2 + w * 0.05}`} stroke={C.copper} strokeWidth={5} fill="none" />
          </g>,
        );
      } else {
        if (dots) {
          for (let i = 0; i < dots; i++) els.push(<circle key={`d${i}`} cx={w / 2 + (i - (dots - 1) / 2) * dr * 2.5} cy={y + dr} r={dr} fill={C.cream} stroke={C.ink} strokeWidth={5} />);
          y += dr * 2 + gap;
        }
        for (let i = 0; i < bars; i++) {
          els.push(<rect key={`b${i}`} x={w * 0.05} y={y} width={w * 0.9} height={bh} rx={bh / 2} fill={C.cream} stroke={C.ink} strokeWidth={5} />);
          y += bh + gap;
        }
      }
      return svg(<Thick dy={8}>{els}</Thick>);
    }
    case 'fog': {
      const fid = `${id}-fog`;
      return svg(
        <g>
          <defs>
            <filter id={fid} x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation={Math.min(w, h) * 0.08} />
            </filter>
          </defs>
          {Array.from({length: 6}).map((_, i) => (
            <ellipse
              key={i}
              cx={random(`${sd}-fx${i}`) * w + Math.sin(t * 0.35 + i) * 60}
              cy={h * (0.2 + random(`${sd}-fy${i}`) * 0.6)}
              rx={w * 0.32}
              ry={h * 0.2}
              fill={C.cream}
              opacity={0.32}
              filter={`url(#${fid})`}
            />
          ))}
        </g>,
        false,
      );
    }
    case 'glyphs': {
      const cols = 3;
      const cell = w / cols;
      const rows = Math.max(1, Math.floor(h / cell));
      const pad = cell * 0.08;
      const blocks: React.ReactNode[] = [];
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++) {
          const idx = r * cols + c;
          const x = c * cell + pad;
          const y = r * cell + pad;
          const s = cell - pad * 2;
          const kind = Math.floor(random(`${sd}-k${idx}`) * 5);
          const on = l.drawAt !== undefined ? Math.max(0, Math.min(1, (t - l.drawAt - idx * 0.12) / 0.25)) : 1;
          const dim = l.drawAt !== undefined ? 0.5 + on * 0.5 : 1;
          const inner = (() => {
            const cx = x + s * 0.58;
            const cy = y + s * 0.5;
            switch (kind) {
              case 0:
                return (
                  <g>
                    <circle cx={cx} cy={cy} r={s * 0.24} fill="none" stroke={C.ink} strokeWidth={4} />
                    <circle cx={cx - s * 0.08} cy={cy - s * 0.04} r={s * 0.04} fill={C.ink} />
                    <circle cx={cx + s * 0.08} cy={cy - s * 0.04} r={s * 0.04} fill={C.ink} />
                    <path d={`M ${cx - s * 0.1} ${cy + s * 0.1} Q ${cx} ${cy + s * 0.16} ${cx + s * 0.1} ${cy + s * 0.1}`} stroke={C.ink} strokeWidth={4} fill="none" />
                  </g>
                );
              case 1:
                return (
                  <g fill={C.ink}>
                    <rect x={cx - s * 0.26} y={cy} width={s * 0.52} height={s * 0.08} rx={s * 0.04} />
                    <rect x={cx - s * 0.26} y={cy + s * 0.13} width={s * 0.52} height={s * 0.08} rx={s * 0.04} />
                    {[-1, 0, 1].map((k) => (
                      <circle key={k} cx={cx + k * s * 0.15} cy={cy - s * 0.12} r={s * 0.05} />
                    ))}
                  </g>
                );
              case 2:
                return (
                  <path
                    d={`M ${cx + s * 0.2} ${cy} a ${s * 0.2} ${s * 0.2} 0 1 0 ${-s * 0.2} ${s * 0.2} a ${s * 0.12} ${s * 0.12} 0 1 1 ${s * 0.1} ${-s * 0.14}`}
                    stroke={C.ink}
                    strokeWidth={5}
                    fill="none"
                    strokeLinecap="round"
                  />
                );
              case 3:
                return (
                  <g stroke={C.ink} strokeWidth={4} fill="none">
                    <rect x={cx - s * 0.22} y={cy - s * 0.22} width={s * 0.44} height={s * 0.44} rx={s * 0.08} />
                    <path d={`M ${cx - s * 0.22} ${cy - s * 0.22} L ${cx + s * 0.22} ${cy + s * 0.22} M ${cx + s * 0.22} ${cy - s * 0.22} L ${cx - s * 0.22} ${cy + s * 0.22}`} />
                  </g>
                );
              default:
                return (
                  <g stroke={C.ink} strokeWidth={4} fill="none">
                    {[0, 1, 2].map((k) => (
                      <path key={k} d={`M ${cx - s * 0.2} ${cy - s * 0.18 + k * s * 0.16} a ${s * 0.2} ${s * 0.1} 0 0 1 ${s * 0.4} 0`} />
                    ))}
                  </g>
                );
            }
          })();
          blocks.push(
            <g key={idx} opacity={dim}>
              <rect x={x} y={y} width={s} height={s} rx={s * 0.22} fill={on > 0.5 ? '#f3e3c0' : C.cream} stroke={on > 0.5 ? C.copper : C.ink} strokeWidth={on > 0.5 ? 8 : 5} />
              <rect x={x + s * 0.08} y={y + s * 0.2} width={s * 0.18} height={s * 0.6} rx={s * 0.09} fill={kind % 2 ? C.copper : C.blue} opacity={0.8} stroke={C.ink} strokeWidth={3} />
              {inner}
            </g>,
          );
        }
      return svg(<g>{blocks}</g>);
    }
    case 'lens': {
      const r = w * 0.36;
      const cx = w * 0.4;
      const cy = h * 0.4;
      return svg(
        <g>
          <line x1={cx + r * 0.7} y1={cy + r * 0.7} x2={w * 0.95} y2={h * 0.95} stroke={C.ink} strokeWidth={w * 0.13} strokeLinecap="round" />
          <line x1={cx + r * 0.7} y1={cy + r * 0.7} x2={w * 0.95} y2={h * 0.95} stroke={C.woodD} strokeWidth={w * 0.1} strokeLinecap="round" />
          <circle cx={cx} cy={cy} r={r} fill={C.cream} opacity={0.18} />
          <circle cx={cx} cy={cy} r={r} fill="none" stroke={C.ink} strokeWidth={w * 0.075} />
          <circle cx={cx} cy={cy} r={r} fill="none" stroke={C.copper} strokeWidth={w * 0.05} />
          <path d={`M ${cx - r * 0.6} ${cy - r * 0.2} A ${r * 0.65} ${r * 0.65} 0 0 1 ${cx - r * 0.1} ${cy - r * 0.62}`} stroke="#fff" strokeWidth={w * 0.03} fill="none" opacity={0.6} strokeLinecap="round" />
        </g>,
      );
    }
    case 'smoke': {
      const n = 9;
      const cyc = 3.2;
      return svg(
        <g>
          {Array.from({length: n}).map((_, i) => {
            const u = (((t + (i * cyc) / n) % cyc) + cyc) % cyc / cyc;
            const r = w * (0.08 + u * 0.22);
            const x = w / 2 + Math.sin(u * 5 + i) * w * 0.15;
            const y = h - u * h * 0.9;
            return <circle key={i} cx={x} cy={y} r={r} fill="#d9d0c2" stroke={C.ink} strokeWidth={3} opacity={(1 - u) * 0.75} />;
          })}
        </g>,
        false,
      );
    }
    case 'spears': {
      const n = Math.max(2, Math.floor(w / 95));
      return svg(
        <g>
          {Array.from({length: n}).map((_, i) => {
            const x = ((i + 0.5) / n) * w + (random(`${sd}-px${i}`) - 0.5) * 30;
            const top = h * (0.02 + random(`${sd}-pt${i}`) * 0.18);
            const sway = Math.sin(t * 1.4 + i) * 1.5 + (random(`${sd}-pa${i}`) - 0.5) * 10;
            const banner = i % 2 === 0;
            const col = [C.copper, C.jade, C.marigold, C.blue][i % 4];
            return (
              <g key={i} transform={`rotate(${sway} ${x} ${h})`}>
                <line x1={x} y1={h} x2={x} y2={top + 60} stroke={C.ink} strokeWidth={12} strokeLinecap="round" />
                <path d={`M ${x} ${top} C ${x + 16} ${top + 30} ${x + 14} ${top + 50} ${x} ${top + 66} C ${x - 14} ${top + 50} ${x - 16} ${top + 30} ${x} ${top} Z`} fill="#5b5f63" stroke={C.ink} strokeWidth={4} />
                {banner && (
                  <g>
                    <path
                      d={`M ${x} ${top + 90} L ${x + 80} ${top + 96 + Math.sin(t * 3 + i) * 6} L ${x + 76} ${top + 200 + Math.sin(t * 3 + i + 1) * 8} L ${x} ${top + 194} Z`}
                      fill={col}
                      stroke={C.ink}
                      strokeWidth={5}
                    />
                    <circle cx={x + 38} cy={top + 145} r={16} fill={C.cream} stroke={C.ink} strokeWidth={4} />
                    {[0, 1, 2].map((k) => (
                      <path key={k} d={`M ${x + 76} ${top + 200} l ${-14 + k * 10} 34`} stroke={k === 1 ? C.jade : C.marigold} strokeWidth={8} strokeLinecap="round" />
                    ))}
                  </g>
                )}
              </g>
            );
          })}
        </g>,
      );
    }
    case 'steps': {
      const n = 4;
      return svg(
        <Thick dx={8} dy={8}>
          {Array.from({length: n}).map((_, i) => {
            const ww = w * (1 - i * 0.14);
            const sh = h / n;
            const y = h - (i + 1) * sh;
            return (
              <g key={i}>
                <rect x={(w - ww) / 2} y={y} width={ww} height={sh} fill={i % 2 ? C.stone : '#d4bd93'} stroke={C.ink} strokeWidth={5} filter={`url(#${grainH})`} />
                <rect x={(w - ww) / 2 + 6} y={y + sh * 0.55} width={ww - 12} height={sh * 0.18} fill={i % 2 ? '#a8452e' : C.copper} opacity={0.85} />
              </g>
            );
          })}
        </Thick>,
      );
    }
    case 'mapa': {
      const A: [number, number] = [w * 0.24, h * 0.66];
      const B: [number, number] = [w * 0.76, h * 0.3];
      const route = `M ${A[0]} ${A[1]} C ${w * 0.42} ${h * 0.4} ${w * 0.56} ${h * 0.62} ${B[0]} ${B[1]}`;
      const p = l.drawAt !== undefined ? Math.max(0, Math.min(1, (t - l.drawAt) / 1.3)) : 1;
      const mid: [number, number] = [w * 0.5, h * 0.5];
      const mid2 = mid;
      const mk = `${id}-route`;
      const city = ([x, y]: [number, number], name: string, col: string) => (
        <g>
          {[0, 1, 2].map((k) => (
            <rect key={k} x={x - 46 + k * 12} y={y - 20 - k * 22} width={92 - k * 24} height={22} fill={k === 2 ? col : C.stone} stroke={C.ink} strokeWidth={4} />
          ))}
          <rect x={x - 10} y={y - 84} width={20} height={20} fill={C.ink} />
          <text x={x} y={y + 52} textAnchor="middle" fontFamily="Unbounded" fontWeight={800} fontSize={w * 0.05} fill={C.ink}>
            {name}
          </text>
        </g>
      );
      return svg(
        <g>
          <defs>
            <mask id={mk}>
              <path d={route} stroke="#fff" strokeWidth={40} fill="none" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - p} />
            </mask>
          </defs>
          <rect width={w} height={h} rx={24} fill="#e2d3b5" stroke={C.ink} strokeWidth={8} filter={`url(#${grainH})`} />
          <rect x={16} y={16} width={w - 32} height={h - 32} rx={16} fill="none" stroke={C.copper} strokeWidth={10} />
          {Array.from({length: 90}).map((_, i) => {
            const x = 40 + random(`${sd}-tx${i}`) * (w - 80);
            const y = 40 + random(`${sd}-ty${i}`) * (h - 80);
            return <circle key={i} cx={x} cy={y} r={10 + random(`${sd}-tr${i}`) * 12} fill={i % 3 ? '#7fa37a' : '#5f8a5a'} stroke={C.ink} strokeWidth={2} opacity={0.75} />;
          })}
          <path d={`M -10 ${h * 0.85} C ${w * 0.3} ${h * 0.75} ${w * 0.45} ${h * 0.95} ${w + 10} ${h * 0.82}`} stroke={C.blue} strokeWidth={18} fill="none" opacity={0.85} />
          <path d={route} stroke={C.copper} strokeWidth={12} fill="none" strokeDasharray="26 18" strokeLinecap="round" mask={`url(#${mk})`} />
          {city(A, 'TIKAL', C.blue)}
          {city(B, 'CALAKMUL', '#a8452e')}
          {p >= 1 && (
            <g transform={`translate(${mid2[0]},${mid2[1]}) scale(${Math.min(1, (t - (l.drawAt ?? 0) - 1.3) * 5 + 0.2)})`}>
              <circle r={46} fill={C.cream} stroke={C.ink} strokeWidth={5} />
              <path d="M -26 -26 L 26 26 M 26 -26 L -26 26" stroke={C.ink} strokeWidth={12} strokeLinecap="round" />
              <path d="M -26 -26 L 26 26 M 26 -26 L -26 26" stroke={C.copper} strokeWidth={6} strokeLinecap="round" />
            </g>
          )}
        </g>,
      );
    }
    case 'starwar': {
      const p = l.drawAt !== undefined ? Math.max(0, Math.min(1, (t - l.drawAt) / 1.6)) : 1;
      const fill = Math.max(0, Math.min(1, (p - 0.7) / 0.3));
      const U = (u: number) => u * w;
      const V = (v: number) => v * h;
      const line = {stroke: C.ink, strokeWidth: 7, fill: 'none', pathLength: 1, strokeDasharray: '1', strokeDashoffset: 1 - p, strokeLinecap: 'round' as const};
      const sx = U(0.5);
      const sy = V(0.3);
      const R = U(0.16);
      return svg(
        <Thick dy={10}>
          <rect x={0} y={0} width={w} height={h} rx={w * 0.16} fill={C.cream} stroke={C.ink} strokeWidth={7} filter={`url(#${grainH})`} />
          {/* estrella (ek') */}
          <g opacity={fill}>
            {[0, 90, 180, 270].map((a) => (
              <ellipse key={a} cx={sx} cy={sy - R * 0.9} rx={R * 0.38} ry={R * 0.6} transform={`rotate(${a} ${sx} ${sy})`} fill={C.marigold} />
            ))}
            <circle cx={sx} cy={sy} r={R * 0.5} fill={C.copper} />
          </g>
          {[0, 90, 180, 270].map((a) => (
            <ellipse key={a} cx={sx} cy={sy - R * 0.9} rx={R * 0.38} ry={R * 0.6} transform={`rotate(${a} ${sx} ${sy})`} {...line} />
          ))}
          <circle cx={sx} cy={sy} r={R * 0.5} {...line} />
          {[45, 135, 225, 315].map((a) => (
            <circle key={a} cx={sx + Math.cos((a * Math.PI) / 180) * R * 1.35} cy={sy + Math.sin((a * Math.PI) / 180) * R * 1.35} r={R * 0.12} fill={C.ink} opacity={p} />
          ))}
          {/* gotas que caen sobre la tierra */}
          {[-1, 0, 1].map((k) => (
            <path key={k} d={`M ${sx + k * U(0.14)} ${V(0.5)} q ${U(0.03)} ${V(0.05)} 0 ${V(0.07)} q ${-U(0.03)} ${-V(0.02)} 0 ${-V(0.07)} Z`} fill={C.blue} opacity={fill} stroke={C.ink} strokeWidth={4} />
          ))}
          {/* tierra (kab') */}
          <path d={`M ${U(0.14)} ${V(0.88)} L ${U(0.14)} ${V(0.7)} Q ${U(0.14)} ${V(0.62)} ${U(0.26)} ${V(0.62)} L ${U(0.74)} ${V(0.62)} Q ${U(0.86)} ${V(0.62)} ${U(0.86)} ${V(0.7)} L ${U(0.86)} ${V(0.88)} Z`} fill={C.copper} opacity={fill * 0.85} />
          <path d={`M ${U(0.14)} ${V(0.88)} L ${U(0.14)} ${V(0.7)} Q ${U(0.14)} ${V(0.62)} ${U(0.26)} ${V(0.62)} L ${U(0.74)} ${V(0.62)} Q ${U(0.86)} ${V(0.62)} ${U(0.86)} ${V(0.7)} L ${U(0.86)} ${V(0.88)} Z`} {...line} />
          <path d={`M ${U(0.36)} ${V(0.8)} a ${U(0.1)} ${U(0.1)} 0 1 1 ${U(0.14)} ${-V(0.06)} a ${U(0.05)} ${U(0.05)} 0 1 0 ${-U(0.06)} ${V(0.03)}`} {...line} strokeWidth={6} />
          <circle cx={U(0.68)} cy={V(0.74)} r={U(0.03)} fill={C.ink} opacity={p} />
          <circle cx={U(0.75)} cy={V(0.8)} r={U(0.03)} fill={C.ink} opacity={p} />
        </Thick>,
      );
    }
  }
};

/** Pieza de escenario: dibuja la forma y aplica sus desplazamientos en el tiempo (`moves`). */
export const WoodBody: React.FC<{l: WoodLayer; seed: string}> = ({l, seed}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = (frame - Math.round((l.at ?? 0) * fps)) / fps;
  let mx = 0;
  let my = 0;
  const ks = (l.moves ?? []).slice().sort((a, b) => a.t - b.t);
  if (ks.length) {
    const pts = ks[0].t > 0 ? [{t: 0, x: 0, y: 0}, ...ks] : ks;
    const last = pts[pts.length - 1];
    mx = last.x ?? 0;
    my = last.y ?? 0;
    if (t <= pts[0].t) {
      mx = pts[0].x ?? 0;
      my = pts[0].y ?? 0;
    } else
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        if (t <= b.t) {
          const u = smooth((t - a.t) / Math.max(0.001, b.t - a.t));
          mx = (a.x ?? 0) + ((b.x ?? 0) - (a.x ?? 0)) * u;
          my = (a.y ?? 0) + ((b.y ?? 0) - (a.y ?? 0)) * u;
          break;
        }
      }
  }
  return (
    <div style={{transform: `translate(${mx}px, ${my}px)`}}>
      <WoodShape l={l} seed={seed} />
    </div>
  );
};
