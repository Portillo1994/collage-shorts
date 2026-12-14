import React from 'react';
import {AbsoluteFill, random, useCurrentFrame, useVideoConfig} from 'remotion';
import {tornPolygon} from '../lib/torn';
import {Halftone, PaperFibers} from './Textures';

/** Tintas risográficas del estilo «flyer de rave» (música electrónica). */
export const RISO = {
  night: '#0b0a12',
  pink: '#ff3d8b',
  blue: '#2f6bff',
  acid: '#e6ff3a',
  paper: '#ecebe6',
  ink: '#111014',
};

/**
 * Fondo de club en papel: noche profunda con neblina de color, láseres que barren despacio (sin estrobo),
 * trama de semitono como impresión risográfica y recortes de flyer fotocopiado en las orillas.
 * La neblina respira con el pulso (`bpm`), muy suave: nada de destellos.
 */
export const ClubBackground: React.FC<{seed: string; bpm?: number; colors?: string[]}> = ({seed, bpm = 122, colors}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const [c1, c2, c3] = colors ?? [RISO.pink, RISO.blue, RISO.acid];
  const beat = (t * bpm) / 60;
  const pulse = 0.9 + 0.1 * Math.pow(Math.max(0, Math.cos(beat * Math.PI * 2)), 6);
  const r = (k: string) => random(`club-${seed}-${k}`);
  const drift = (k: string, a: number) => Math.sin(t * (0.25 + r(k) * 0.2) + r(k + 'p') * 6) * a;
  const beams = Array.from({length: 6}, (_, i) => {
    const side = i % 2 === 0 ? -1 : 1;
    const ox = 540 + side * (120 + r(`bx${i}`) * 380);
    const ang = side * (8 + r(`ba${i}`) * 30) + Math.sin(t * (0.35 + r(`bs${i}`) * 0.35) + i) * 9;
    return {ox, ang, color: [c1, c2, c3][i % 3], w: 3 + r(`bw${i}`) * 4, o: 0.16 + r(`bo${i}`) * 0.16};
  });
  const id = `club-${seed}`.replace(/[^a-zA-Z0-9-]/g, '');
  return (
    <AbsoluteFill style={{background: `linear-gradient(180deg, #120f1f 0%, ${RISO.night} 55%, #07060b 100%)`, overflow: 'hidden'}}>
      {/* neblina de color */}
      <AbsoluteFill
        style={{
          opacity: pulse,
          background:
            `radial-gradient(ellipse 70% 40% at ${30 + drift('h1', 8)}% ${22 + drift('h2', 5)}%, ${c1}55 0%, transparent 70%),` +
            `radial-gradient(ellipse 65% 45% at ${72 + drift('h3', 8)}% ${70 + drift('h4', 5)}%, ${c2}50 0%, transparent 70%),` +
            `radial-gradient(ellipse 50% 30% at 50% 48%, #ffffff10 0%, transparent 70%)`,
        }}
      />
      {/* láseres desde la cabina (arriba), con brillo */}
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, mixBlendMode: 'screen'}}>
        <defs>
          <filter id={`${id}-glow`} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="6" />
          </filter>
        </defs>
        {beams.map((b, i) => {
          const rad = (b.ang * Math.PI) / 180;
          const x2 = b.ox + Math.sin(rad) * 2600;
          const y2 = -60 + Math.cos(rad) * 2600;
          return (
            <g key={i} opacity={b.o * pulse}>
              <line x1={b.ox} y1={-60} x2={x2} y2={y2} stroke={b.color} strokeWidth={b.w * 5} filter={`url(#${id}-glow)`} />
              <line x1={b.ox} y1={-60} x2={x2} y2={y2} stroke={b.color} strokeWidth={b.w * 0.6} />
            </g>
          );
        })}
      </svg>
      {/* trama de impresión */}
      <Halftone color={c1} size={12} opacity={0.07} id={`${id}-ht`} />
      {/* recortes de flyer fotocopiado en las orillas (fuera de la zona del sujeto) */}
      {[0, 1, 2].map((i) => {
        const w = 300 + r(`sw${i}`) * 260;
        const h = 120 + r(`sh${i}`) * 120;
        const left = i === 1 ? 1080 - w * 0.55 : -w * 0.45;
        const top = [260, 900, 1640][i] + r(`sy${i}`) * 120;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left,
              top,
              width: w,
              height: h,
              transform: `rotate(${(r(`sr${i}`) - 0.5) * 16}deg)`,
              clipPath: tornPolygon(w, h, `${seed}-scrap${i}`, undefined, 10),
              background: i === 2 ? c1 : '#2a2830',
              opacity: i === 2 ? 0.55 : 0.8,
            }}
          >
            <Halftone color={i === 2 ? '#000' : '#fff'} size={8} opacity={0.18} id={`${id}-s${i}`} />
            <PaperFibers opacity={0.25} />
          </div>
        );
      })}
      <PaperFibers opacity={0.12} />
    </AbsoluteFill>
  );
};
