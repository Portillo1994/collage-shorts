import React from 'react';
import {Easing, Img, interpolate, random, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import type {PlateLayer, ScribbleLayer} from '../types';

/** Grabado a pantalla completa: la imagen llena el cuadro, con viñeta y sombra abajo para que se lean las palabras. */
export const PlateBody: React.FC<{l: PlateLayer}> = ({l}) => (
  <div style={{position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: '#1a140e'}}>
    <Img src={staticFile(l.src)} style={{width: '100%', height: '100%', objectFit: 'cover', display: 'block'}} />
    <div
      style={{
        position: 'absolute',
        inset: 0,
        background:
          'radial-gradient(ellipse 80% 70% at 50% 45%, rgba(0,0,0,0) 45%, rgba(10,6,2,0.55) 100%), linear-gradient(180deg, rgba(10,6,2,0.25) 0%, rgba(0,0,0,0) 22%, rgba(0,0,0,0) 60%, rgba(10,6,2,0.45) 100%)',
      }}
    />
  </div>
);

/** Trazo de plumón: curva suave por los puntos, temblor leve, se dibuja en `dur` segundos. */
export const Scribble: React.FC<{l: ScribbleLayer; start: number}> = ({l, start}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = interpolate(frame - start, [0, (l.dur ?? 0.45) * fps], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const pts = l.points.map(([x, y], i) => [x + (random(`sc${i}${x}`) - 0.5) * 6, y + (random(`sc${i}${y}`) - 0.5) * 6]);
  // Catmull-Rom → Bézier
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${p2[0]},${p2[1]}`;
  }
  return (
    <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible', zIndex: l.z ?? 50, pointerEvents: 'none', mixBlendMode: l.marker ? 'multiply' : undefined}}>
      <path
        d={d}
        fill="none"
        stroke={l.color ?? '#C9873A'}
        strokeWidth={l.width ?? 9}
        strokeLinecap={l.marker ? 'butt' : 'round'}
        strokeLinejoin="round"
        pathLength={1}
        strokeDasharray={1}
        strokeDashoffset={1 - p}
        opacity={0.92}
      />
    </svg>
  );
};
