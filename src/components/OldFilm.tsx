import React from 'react';
import {AbsoluteFill, Freeze, random, useCurrentFrame} from 'remotion';
import type {OldFilm as OldFilmOpts} from '../types';

/**
 * Película vieja «entrecortada»: la imagen avanza a saltos (cada `step` cuadros), el cuadro baila un poco
 * (gate weave), el brillo parpadea suave (sin estrobo) y aparecen rayas y polvo. Los subtítulos van fuera, quietos.
 */
export const OldFilmFrame: React.FC<{opts: OldFilmOpts; seed: string; children: React.ReactNode}> = ({opts, seed, children}) => {
  const frame = useCurrentFrame();
  const step = Math.max(1, opts.step ?? 2);
  const held = frame - (frame % step);
  const k = Math.floor(frame / step); // cuadro de «película»
  const r = (s: string) => random(`old-${seed}-${k}-${s}`);
  const weave = opts.weave ?? 3;
  const dx = (r('x') - 0.5) * 2 * weave;
  const dy = (r('y') - 0.5) * 2 * weave * 1.4;
  const rot = (r('r') - 0.5) * 0.25;
  // parpadeo suave: ±flicker de brillo, nunca un destello
  const flick = opts.flicker ?? 0.07;
  const shade = (r('f') - 0.5) * 2 * flick;

  // rayas: cada una vive unos cuadros y se desliza un poco
  const scratches = Array.from({length: 3}, (_, i) => {
    const life = 7 + i * 3;
    const slot = Math.floor(k / life);
    const rs = (s: string) => random(`old-${seed}-scr${i}-${slot}-${s}`);
    if (rs('on') > 0.45) return null;
    const age = (k % life) / life;
    return {
      x: 80 + rs('x') * 920 + age * (rs('d') - 0.5) * 40,
      w: 1.5 + rs('w') * 2,
      dark: rs('c') > 0.5,
      top: rs('t') * 600,
      len: 900 + rs('l') * 1100,
      o: 0.18 + rs('o') * 0.25,
    };
  }).filter(Boolean) as Array<{x: number; w: number; dark: boolean; top: number; len: number; o: number}>;

  const specks = Array.from({length: 7}, (_, i) => ({
    on: r(`s${i}`) < 0.55,
    x: r(`sx${i}`) * 1080,
    y: r(`sy${i}`) * 1920,
    s: 2 + r(`ss${i}`) * 7,
    hair: r(`sh${i}`) > 0.8,
    rot: r(`sr${i}`) * 180,
    dark: r(`sc${i}`) > 0.35,
  })).filter((s) => s.on);

  return (
    <AbsoluteFill style={{overflow: 'hidden', background: '#050506'}}>
      <AbsoluteFill style={{transform: `translate(${dx}px, ${dy}px) rotate(${rot}deg) scale(1.012)`}}>
        <Freeze frame={held}>{children}</Freeze>
      </AbsoluteFill>
      {/* parpadeo de la lámpara del proyector */}
      <AbsoluteFill style={{background: shade < 0 ? '#000' : '#fff6e6', opacity: Math.abs(shade), pointerEvents: 'none'}} />
      {/* viñeta de lente vieja */}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 75% 65% at 50% 50%, transparent 55%, rgba(0,0,0,0.45) 100%)', pointerEvents: 'none'}} />
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
        {scratches.map((s, i) => (
          <rect key={i} x={s.x} y={s.top} width={s.w} height={s.len} fill={s.dark ? '#000' : '#fff'} opacity={s.o} />
        ))}
        {specks.map((s, i) =>
          s.hair ? (
            <path
              key={i}
              d={`M${s.x},${s.y} q${s.s * 3},${-s.s * 2} ${s.s * 6},${s.s}`}
              stroke={s.dark ? '#000' : '#fff'}
              strokeWidth={1.5}
              fill="none"
              opacity={0.5}
              transform={`rotate(${s.rot} ${s.x} ${s.y})`}
            />
          ) : (
            <circle key={i} cx={s.x} cy={s.y} r={s.s / 2} fill={s.dark ? '#000' : '#fff'} opacity={0.55} />
          ),
        )}
      </svg>
    </AbsoluteFill>
  );
};
