import React from 'react';
import {AbsoluteFill, Easing, interpolate, random, useCurrentFrame, useVideoConfig} from 'remotion';
import {clamp} from '../lib/anim';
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
export const ClubBackground: React.FC<{seed: string; bpm?: number; colors?: string[]; heatAt?: number; dawnAt?: number}> = ({
  seed,
  bpm = 122,
  colors,
  heatAt,
  dawnAt,
}) => {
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
  // «drop»: la neblina se calienta en medio segundo y se queda así (sin destello)
  const heat = heatAt === undefined ? 0 : interpolate(t, [heatAt, heatAt + 0.5], [0, 1], {...clamp, easing: Easing.out(Easing.quad)});
  // amanecer: se apagan los láseres, el cielo se calienta y sale el sol
  const dawn = dawnAt === undefined ? 0 : interpolate(t, [dawnAt, dawnAt + 2.2], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
  const lasers = (1 + 0.7 * heat) * (1 - dawn);
  return (
    <AbsoluteFill style={{background: `linear-gradient(180deg, #120f1f 0%, ${RISO.night} 55%, #07060b 100%)`, overflow: 'hidden'}}>
      {/* neblina de color */}
      <AbsoluteFill
        style={{
          opacity: pulse * (1 - 0.6 * dawn),
          background:
            `radial-gradient(ellipse 70% 40% at ${30 + drift('h1', 8)}% ${22 + drift('h2', 5)}%, ${c1}55 0%, transparent 70%),` +
            `radial-gradient(ellipse 65% 45% at ${72 + drift('h3', 8)}% ${70 + drift('h4', 5)}%, ${c2}50 0%, transparent 70%),` +
            `radial-gradient(ellipse 50% 30% at 50% 48%, #ffffff10 0%, transparent 70%)`,
        }}
      />
      {/* drop: neblina rosa caliente desde el centro */}
      {heat > 0 && (
        <AbsoluteFill
          style={{
            opacity: heat * (0.85 + 0.15 * pulse),
            background: `radial-gradient(ellipse 85% 55% at 50% 45%, ${c1}66 0%, ${c1}22 45%, transparent 75%)`,
          }}
        />
      )}
      {dawnAt !== undefined && <Dawn p={dawn} id={id} />}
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
            <g key={i} opacity={b.o * pulse * lasers}>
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

/**
 * Amanecer detrás del club vacío: cielo que se calienta, sol de franjas risográficas que sube por detrás
 * de la cabina y las bocinas (siluetas). `p` = avance 0–1.
 */
const Dawn: React.FC<{p: number; id: string}> = ({p, id}) => {
  const horizon = 1560;
  const sunY = interpolate(p, [0, 1], [horizon + 300, horizon - 170]);
  const R = 300;
  const sil = '#0d0a14';
  // franjas del sol: más gruesas hacia abajo (sol retro de flyer)
  const bands = Array.from({length: 5}, (_, i) => ({y: sunY - 10 + i * 36, h: 5 + i * 3}));
  return (
    <AbsoluteFill>
      <AbsoluteFill
        style={{
          opacity: p,
          background: 'linear-gradient(180deg, #1d1236 0%, #4a1f5c 30%, #b2386e 55%, #ff7a59 72%, #ffc06a 82%, #ffe39a 86%)',
        }}
      />
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
        <defs>
          <radialGradient id={`${id}-sun`} cx="50%" cy="35%" r="70%">
            <stop offset="0%" stopColor="#fff3b0" />
            <stop offset="55%" stopColor={RISO.acid} />
            <stop offset="100%" stopColor="#ff9a3d" />
          </radialGradient>
          <mask id={`${id}-sunmask`}>
            <rect x={0} y={0} width={1080} height={1920} fill="#fff" />
            {bands.map((b, i) => (
              <rect key={i} x={0} y={b.y} width={1080} height={b.h} fill="#000" />
            ))}
          </mask>
          <clipPath id={`${id}-sky`}>
            <rect x={0} y={0} width={1080} height={horizon} />
          </clipPath>
          <filter id={`${id}-sunglow`} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="40" />
          </filter>
        </defs>
        <g clipPath={`url(#${id}-sky)`} opacity={Math.min(1, p * 1.6)}>
          <circle cx={540} cy={sunY} r={R * 1.15} fill="#ffb35c" opacity={0.45} filter={`url(#${id}-sunglow)`} />
          <circle cx={540} cy={sunY} r={R} fill={`url(#${id}-sun)`} mask={`url(#${id}-sunmask)`} />
        </g>
        {/* club vacío: bocinas apiladas a los lados y la cabina al centro */}
        <g fill={sil}>
          <rect x={0} y={horizon} width={1080} height={1920 - horizon} />
          {[
            [-20, 1150, 210, 410],
            [870, 1180, 230, 380],
          ].map(([x, y, w, h], i) => (
            <g key={i}>
              <rect x={x} y={y} width={w} height={h} rx={6} />
              {[0, 1, 2].map((k) => (
                <circle key={k} cx={x + w / 2} cy={y + 70 + k * ((h - 100) / 2.4)} r={w * 0.26} fill="#1c1626" />
              ))}
            </g>
          ))}
          <rect x={300} y={1430} width={480} height={135} rx={8} />
          <rect x={330} y={1405} width={160} height={30} rx={6} />
          <rect x={590} y={1405} width={160} height={30} rx={6} />
          <rect x={505} y={1395} width={70} height={40} rx={4} />
        </g>
        <line x1={0} y1={horizon} x2={1080} y2={horizon} stroke="#ffcf7a" strokeWidth={3} opacity={0.5 * p} />
      </svg>
    </AbsoluteFill>
  );
};
