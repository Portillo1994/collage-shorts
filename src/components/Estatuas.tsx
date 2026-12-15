import React from 'react';
import {AbsoluteFill, Easing, interpolate, random, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import type {CodeLayer, RingLayer, TimelineLayer} from '../types';
import {clamp} from '../lib/anim';
import {fonts} from '../theme';

/** Paleta del estilo «estatuas en el club»: blanco y negro, cromo y un solo acento violeta. */
export const STATUE = {
  black: '#0b0b0d',
  white: '#f2f1ee',
  gray: '#8e8e94',
  violet: '#8b5cff',
  lilac: '#b9a3ff',
};

// Letra a mano tenue del fondo: notas de cabina inventadas (no copian a nadie).
const NOTES = [
  'lado A · 33⅓ · cue en el compás 32 · pitch +2',
  'entra el bajo · quita los agudos · espera el break',
  'dos copias · mismo disco · otra vez desde arriba',
  '120 → 124 bpm · sube despacio · no frenes',
  'aguja limpia · contrapeso 2 g · anti-skate 2',
  'último disco · luces arriba · gracias',
];

/** Papel negro con grano, letra a mano casi invisible, retícula de puntos, líneas de mira y un halo violeta que respira. */
export const GalleryBackground: React.FC<{seed: string; glow?: string}> = ({seed, glow = STATUE.violet}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const r = (k: string) => random(`gal-${seed}-${k}`);
  const id = `gal-${seed}`.replace(/[^a-zA-Z0-9-]/g, '');
  const breathe = 0.75 + 0.25 * Math.sin(t * 1.1 + r('b') * 6);
  const lines = Array.from({length: 3}, (_, i) => ({
    y: 260 + r(`ly${i}`) * 1400,
    ang: (r(`la${i}`) - 0.5) * 18,
    cx: 120 + r(`lx${i}`) * 840,
  }));
  return (
    <AbsoluteFill style={{background: `radial-gradient(ellipse 80% 60% at 50% 48%, #1b1b1f 0%, ${STATUE.black} 62%, #050506 100%)`, overflow: 'hidden'}}>
      {/* halo violeta que respira, muy bajo */}
      <AbsoluteFill
        style={{
          opacity: 0.22 * breathe,
          background: `radial-gradient(ellipse 55% 30% at ${45 + Math.sin(t * 0.3) * 6}% ${38 + Math.cos(t * 0.25) * 4}%, ${glow} 0%, transparent 70%)`,
        }}
      />
      {/* letra a mano, casi invisible, que se desliza despacio */}
      <div
        style={{
          position: 'absolute',
          left: -200,
          top: -200 - ((t * 9) % 120),
          width: 1500,
          transform: `rotate(${-5 + r('rot') * 3}deg)`,
          fontFamily: fonts.script,
          fontWeight: 600,
          fontSize: 40,
          lineHeight: '120px',
          color: '#ffffff',
          opacity: 0.05,
          whiteSpace: 'nowrap',
        }}
      >
        {Array.from({length: 22}, (_, i) => (
          <div key={i} style={{marginLeft: (i % 3) * 90}}>
            {NOTES[(i + Math.floor(r('n') * 6)) % NOTES.length]} &nbsp;&nbsp; {NOTES[(i + 2) % NOTES.length]}
          </div>
        ))}
      </div>
      {/* retícula de puntos en un rectángulo */}
      <div
        style={{
          position: 'absolute',
          left: 80 + r('gx') * 200,
          top: 300 + r('gy') * 700,
          width: 420,
          height: 520,
          backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.22) 1.6px, transparent 2.2px)',
          backgroundSize: '34px 34px',
          opacity: 0.5,
        }}
      />
      {/* líneas finas con marcas de mira */}
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
        {lines.map((l, i) => (
          <g key={i} transform={`rotate(${l.ang} ${l.cx} ${l.y})`} stroke="rgba(255,255,255,0.18)" strokeWidth={1.5} fill="none">
            <line x1={-400} y1={l.y} x2={1500} y2={l.y} />
            <line x1={l.cx} y1={l.y - 16} x2={l.cx} y2={l.y + 16} />
            <circle cx={l.cx} cy={l.y} r={7} />
          </g>
        ))}
      </svg>
      {/* grano de papel */}
      <svg width="100%" height="100%" style={{position: 'absolute', inset: 0, opacity: 0.22, mixBlendMode: 'screen'}}>
        <filter id={`${id}-n`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={Math.floor(r('s') * 100) + (Math.floor(frame / 2) % 4)} />
          <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.45 0" />
        </filter>
        <rect width="100%" height="100%" filter={`url(#${id}-n)`} />
      </svg>
    </AbsoluteFill>
  );
};

/** Estilo de las palabras cromadas: metal líquido con un brillo que corre despacio. */
export function chromeStyle(size: number, frame: number): React.CSSProperties {
  const shift = 30 + 20 * Math.sin(frame / 22);
  return {
    fontFamily: fonts.extended,
    fontWeight: 800,
    fontSize: size,
    letterSpacing: size * 0.01,
    textTransform: 'uppercase',
    color: 'transparent',
    backgroundImage:
      `linear-gradient(176deg, #ffffff 0%, #e4e6ec ${shift - 14}%, #5d616c ${shift}%, #fbfbff ${shift + 6}%, #a4a8b3 ${shift + 26}%, #3a3d46 92%, #c9b8ff 100%)`,
    WebkitBackgroundClip: 'text',
    backgroundClip: 'text',
    filter: 'drop-shadow(0 0 1.5px rgba(255,255,255,0.7)) drop-shadow(0 10px 16px rgba(0,0,0,0.75))',
  };
}

export function gothicStyle(size: number, color: string): React.CSSProperties {
  return {
    fontFamily: fonts.gothic,
    fontSize: size,
    color,
    textShadow: '0 0 2px rgba(255,255,255,0.35), 0 10px 22px rgba(0,0,0,0.8)',
  };
}

const CODE = [
  'deck_a.load("track_01.wav")',
  'timecode.read(vinyl) → 33⅓',
  'bpm = 124.00',
  'sync(deck_a, deck_b)',
  'pitch += 0.02',
  'cue(point = 32)',
  'loop(bars = 4)',
  'crossfade(a → b, 8 s)',
  'scratch(dir = -1)',
  'deck_b.play()',
];

/** Pantalla de papel blanco con código que sube (entra detrás del hueco de la laptop). */
export const CodeBody: React.FC<{l: CodeLayer}> = ({l}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const lh = 46;
  const scroll = ((frame / fps) * (l.speed ?? 2.2) * lh) % (CODE.length * lh);
  const accent = l.accent ?? STATUE.violet;
  return (
    <div style={{position: 'relative', width: l.w, height: l.h, overflow: 'hidden', background: '#f4f3ef'}}>
      <div style={{position: 'absolute', left: 28, top: 20 - scroll}}>
        {[...CODE, ...CODE, ...CODE].map((c, i) => (
          <div key={i} style={{fontFamily: fonts.mono, fontSize: 30, lineHeight: `${lh}px`, color: i % 4 === 2 ? accent : '#141417', whiteSpace: 'nowrap'}}>
            <span style={{opacity: 0.35, marginRight: 18}}>{String((i % CODE.length) + 1).padStart(2, '0')}</span>
            {c}
          </div>
        ))}
      </div>
    </div>
  );
};

/** Línea de tiempo blanca: cada marca aparece con un punto violeta y su año en máquina de escribir. */
export const TimelineBody: React.FC<{l: TimelineLayer}> = ({l}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const color = l.color ?? STATUE.white;
  const accent = l.accent ?? STATUE.violet;
  const H = 160;
  const draw = interpolate(t, [0, 0.6], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  return (
    <div style={{position: 'relative', width: l.w, height: H}}>
      <div style={{position: 'absolute', left: 0, top: H / 2 - 2, width: l.w * draw, height: 4, background: color}} />
      {Array.from({length: 21}, (_, i) => (
        <div key={i} style={{position: 'absolute', left: (l.w * i) / 20 - 1, top: H / 2 - 12, width: 2, height: 24, background: color, opacity: i / 20 <= draw ? 0.6 : 0}} />
      ))}
      {l.marks.map((m, i) => {
        const s = spring({frame: frame - Math.round(m.at * fps), fps, config: {damping: 11, stiffness: 200}});
        if (t < m.at) return null;
        const up = i % 2 === 0;
        return (
          <div key={i} style={{position: 'absolute', left: m.pos * l.w, top: H / 2}}>
            <div style={{position: 'absolute', left: -14, top: -14, width: 28, height: 28, borderRadius: 14, background: accent, transform: `scale(${s})`, boxShadow: `0 0 18px ${accent}`}} />
            <div
              style={{
                position: 'absolute',
                left: 0,
                top: up ? -66 : 30,
                transform: `translateX(-50%) translateY(${(1 - s) * (up ? 10 : -10)}px)`,
                opacity: s,
                fontFamily: fonts.typewriter,
                fontWeight: 700,
                fontSize: 32,
                color,
                whiteSpace: 'nowrap',
              }}
            >
              {m.label}
            </div>
          </div>
        );
      })}
    </div>
  );
};

/** Anillo fino de mira con halo (va detrás de la estatua). */
export const RingBody: React.FC<{l: RingLayer}> = ({l}) => {
  const s = l.size;
  const c = l.color ?? 'rgba(255,255,255,0.55)';
  return (
    <div style={{position: 'relative', width: s, height: s}}>
      {l.glow && (
        <div style={{position: 'absolute', inset: -s * 0.12, borderRadius: '50%', background: `radial-gradient(circle, ${l.glow}55 0%, ${l.glow}22 45%, transparent 70%)`}} />
      )}
      <svg width={s} height={s} viewBox="-100 -100 200 200" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
        <circle r={96} fill="none" stroke={c} strokeWidth={0.6} />
        <circle r={84} fill="none" stroke={c} strokeWidth={0.4} strokeDasharray="1.5 3.5" />
        {Array.from({length: 4}, (_, i) => (
          <line key={i} x1={0} y1={-104} x2={0} y2={-90} stroke={c} strokeWidth={0.8} transform={`rotate(${i * 90})`} />
        ))}
        <text x={0} y={-99} fontFamily="IBM Plex Mono" fontSize={4.4} fill={c} textAnchor="middle" transform="rotate(32)">
          N° 33⅓ · LADO A
        </text>
      </svg>
    </div>
  );
};
