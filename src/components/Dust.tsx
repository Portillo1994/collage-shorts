import React from 'react';
import {AbsoluteFill, random, useCurrentFrame, useVideoConfig} from 'remotion';

/** Motas de polvo flotando en el cono de la lámpara (pantalla completa, encima de los papeles). */
export const Dust: React.FC<{seed: number; count?: number}> = ({seed, count = 46}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{pointerEvents: 'none', mixBlendMode: 'screen'}}>
      <svg width={1080} height={1920}>
        <defs>
          <radialGradient id="mote">
            <stop offset="0%" stopColor="#ffe6bf" stopOpacity={1} />
            <stop offset="100%" stopColor="#ffe6bf" stopOpacity={0} />
          </radialGradient>
        </defs>
        {Array.from({length: count}, (_, i) => {
          const r = (k: string) => random(`dust-${seed}-${i}-${k}`);
          const speed = 8 + r('v') * 18; // px/s hacia arriba
          const x0 = r('x') * 1080;
          const y0 = r('y') * 1920;
          const x = x0 + Math.sin(t * (0.3 + r('w') * 0.5) + r('p') * 6) * (20 + r('a') * 40);
          const y = (((y0 - t * speed) % 1920) + 1920) % 1920;
          // brilla más cerca del centro de la lámpara
          const d = Math.hypot((x - 540) / 540, (y - 960) / 820);
          const lamp = Math.max(0, 1 - d);
          const size = 1.5 + r('s') * 3.5 + (r('b') > 0.9 ? 4 : 0);
          const flicker = 0.6 + 0.4 * Math.sin(t * (1 + r('f') * 2) + i);
          const o = lamp * flicker * (0.25 + r('o') * 0.5);
          if (o < 0.03) return null;
          return <circle key={i} cx={x} cy={y} r={size} fill="url(#mote)" opacity={o} />;
        })}
      </svg>
    </AbsoluteFill>
  );
};
