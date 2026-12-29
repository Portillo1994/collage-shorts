import React from 'react';
import {AbsoluteFill, random, useCurrentFrame} from 'remotion';
import type {Background} from '../types';
import {H, W, fonts} from '../theme';
import {DeskBackground} from './Expediente';
import {SpaceBackground} from './Neon';
import {NightSky} from './Noche';

/** Grano de papel/película con feTurbulence. Cambia cada 2 frames para que "viva". */
export const Grain: React.FC<{opacity?: number; animated?: boolean; id?: string}> = ({
  opacity = 0.18,
  animated = true,
  id = 'grain',
}) => {
  const frame = useCurrentFrame();
  const seed = animated ? Math.floor(frame / 2) % 50 : 1;
  return (
    <AbsoluteFill style={{pointerEvents: 'none', mixBlendMode: 'multiply', opacity}}>
      <svg width="100%" height="100%">
        <filter id={`${id}-${seed}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" seed={seed} />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter={`url(#${id}-${seed})`} />
      </svg>
    </AbsoluteFill>
  );
};

/** Fibras de papel: manchas suaves grandes. */
export const PaperFibers: React.FC<{opacity?: number}> = ({opacity = 0.35}) => (
  <AbsoluteFill style={{mixBlendMode: 'multiply', opacity, pointerEvents: 'none'}}>
    <svg width="100%" height="100%">
      <filter id="fibers">
        <feTurbulence type="fractalNoise" baseFrequency="0.012 0.05" numOctaves="4" seed={7} />
        <feColorMatrix type="matrix" values="0 0 0 0 0.55  0 0 0 0 0.48  0 0 0 0 0.38  0 0 0 0.55 0" />
      </filter>
      <rect width="100%" height="100%" filter="url(#fibers)" />
    </svg>
  </AbsoluteFill>
);

/** Columnas de periódico falsas (líneas grises), para fondos tipo hemeroteca. */
export const Newsprint: React.FC<{ink?: string; seed?: string; w?: number; h?: number; opacity?: number}> = ({
  ink = '#000',
  seed = 'np',
  w = W,
  h = H,
  opacity = 0.22,
}) => {
  const cols = Math.max(2, Math.round(w / 260));
  const colW = w / cols;
  const lineH = 22;
  const rows = Math.ceil(h / lineH);
  const lines: React.ReactNode[] = [];
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      const k = `${seed}-${c}-${r}`;
      if (random(k + 'gap') < 0.06) continue;
      const isHead = random(k + 'h') < 0.025;
      const len = r % 9 === 8 ? 0.4 + random(k) * 0.4 : 0.88 + random(k) * 0.1;
      lines.push(
        <rect
          key={k}
          x={c * colW + 18}
          y={r * lineH + 6}
          width={(colW - 36) * len}
          height={isHead ? 16 : 7}
          rx={2}
          fill={ink}
          opacity={isHead ? 0.9 : 0.55 + random(k + 'o') * 0.4}
        />,
      );
    }
  }
  return (
    <svg width={w} height={h} style={{position: 'absolute', inset: 0, opacity}}>
      {lines}
    </svg>
  );
};

/** Trama de puntos (halftone) como overlay. */
export const Halftone: React.FC<{color?: string; size?: number; opacity?: number; id?: string}> = ({
  color = '#000',
  size = 9,
  opacity = 0.15,
  id = 'ht',
}) => (
  <svg width="100%" height="100%" style={{position: 'absolute', inset: 0, opacity, pointerEvents: 'none'}}>
    <defs>
      <pattern id={id} width={size} height={size} patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
        <circle cx={size / 2} cy={size / 2} r={size * 0.28} fill={color} />
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill={`url(#${id})`} />
  </svg>
);

export const SceneBackground: React.FC<{bg: Background; seed: string}> = ({bg, seed}) => {
  if (bg.type === 'cosmos') return null; // lo dibuja Scene.tsx a pantalla completa
  if (bg.type === 'desk') return <DeskBackground folder={bg.folder} label={bg.label} tone={bg.tone} />;
  if (bg.type === 'space') return <SpaceBackground glow={bg.glow} glowY={bg.glowY} />;
  if (bg.type === 'night') return <NightSky seed={bg.seed ?? seed} mood={bg.mood} top={bg.top} mid={bg.mid} bottom={bg.bottom} stars={bg.stars} />;
  if (bg.type === 'sky') {
    return (
      <AbsoluteFill style={{background: `linear-gradient(${bg.top}, ${bg.bottom})`}}>
        <Halftone color="#fff" opacity={0.08} id={`ht-${seed}`} />
      </AbsoluteFill>
    );
  }
  if (bg.type === 'newsprint') {
    return (
      <AbsoluteFill style={{background: bg.color}}>
        <Newsprint ink={bg.ink ?? '#000'} seed={seed} opacity={0.18} />
        <PaperFibers opacity={0.25} />
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{background: bg.color}}>
      <PaperFibers />
    </AbsoluteFill>
  );
};

export const Vignette: React.FC = () => (
  <AbsoluteFill
    style={{
      pointerEvents: 'none',
      background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,0.35) 100%)',
    }}
  />
);

export const MonoFont = fonts.mono;
