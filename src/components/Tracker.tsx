import React from 'react';
import {interpolate} from 'remotion';
import {clamp} from '../lib/anim';
import {fonts} from '../theme';

/**
 * Caja de selección tipo After Effects alrededor de un elemento, con manijas en las
 * esquinas y una etiqueta de código con el valor en vivo ("reel.rotate 281.7°").
 */
export const TrackerBox: React.FC<{w: number; h: number; label: string; value: string; f: number}> = ({
  w,
  h,
  label,
  value,
  f,
}) => {
  const draw = interpolate(f, [4, 16], [0, 1], clamp);
  const pad = 18;
  const bw = w + pad * 2;
  const bh = h + pad * 2;
  const perim = 2 * (bw + bh);
  const color = '#e04a3a';
  const handle = (x: number, y: number, k: string) => (
    <rect key={k} x={x - 7} y={y - 7} width={14} height={14} fill="#fff" stroke={color} strokeWidth={2.5} opacity={draw} />
  );
  return (
    <>
      <svg
        width={bw}
        height={bh}
        style={{position: 'absolute', left: -bw / 2, top: -bh / 2, overflow: 'visible', pointerEvents: 'none'}}
      >
        <rect
          x={0}
          y={0}
          width={bw}
          height={bh}
          fill="none"
          stroke={color}
          strokeWidth={2.5}
          strokeDasharray={perim}
          strokeDashoffset={perim * (1 - draw)}
        />
        <line x1={bw / 2} y1={bh / 2 - 12} x2={bw / 2} y2={bh / 2 + 12} stroke={color} strokeWidth={2} opacity={draw} />
        <line x1={bw / 2 - 12} y1={bh / 2} x2={bw / 2 + 12} y2={bh / 2} stroke={color} strokeWidth={2} opacity={draw} />
        {handle(0, 0, 'a')}
        {handle(bw, 0, 'b')}
        {handle(0, bh, 'c')}
        {handle(bw, bh, 'd')}
        {handle(bw / 2, 0, 'e')}
        {handle(bw / 2, bh, 'f')}
      </svg>
      <div
        style={{
          position: 'absolute',
          left: -bw / 2,
          top: -bh / 2 - 74,
          background: '#16130f',
          color: '#f4eedf',
          fontFamily: fonts.mono,
          fontSize: 24,
          lineHeight: 1.2,
          padding: '6px 12px',
          opacity: draw,
          whiteSpace: 'pre',
          boxShadow: '0 6px 12px rgba(0,0,0,0.3)',
        }}
      >
        {label}
        {'\n'}
        <span style={{color: '#f2b84b'}}>{value}</span>
      </div>
    </>
  );
};
