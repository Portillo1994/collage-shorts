import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {clamp} from '../lib/anim';
import {tornPolygon} from '../lib/torn';
import {H, W, fonts} from '../theme';
import {PaperFibers} from './Textures';

/** Separación RGB (glitch) aplicada a sus hijos durante unos frames. */
export const RGBSplit: React.FC<{at?: number[]; children: React.ReactNode; id: string}> = ({at = [], children, id}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  let amount = 0;
  for (const t of at) {
    const d = frame - Math.round(t * fps);
    if (d >= 0 && d < 7) amount = Math.max(amount, interpolate(d, [0, 2, 7], [0, 16, 0], clamp));
  }
  if (amount < 0.5) return <AbsoluteFill>{children}</AbsoluteFill>;
  const fid = `rgb-${id}-${frame}`;
  return (
    <AbsoluteFill>
      <svg width={0} height={0} style={{position: 'absolute'}}>
        <filter id={fid} x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
          <feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
          <feOffset in="r" dx={amount} dy={0} result="ro" />
          <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g" />
          <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b" />
          <feOffset in="b" dx={-amount} dy={amount * 0.3} result="bo" />
          <feBlend in="ro" in2="g" mode="screen" result="rg" />
          <feBlend in="rg" in2="bo" mode="screen" />
        </filter>
      </svg>
      <AbsoluteFill style={{filter: `url(#${fid})`, transform: `translateX(${amount * 0.6}px)`}}>{children}</AbsoluteFill>
    </AbsoluteFill>
  );
};

/** Hoja de papel que se rasga hacia arriba y descubre la escena nueva. */
export const TearReveal: React.FC<{color?: string; frames?: number}> = ({color = '#e9e0cc', frames = 14}) => {
  const frame = useCurrentFrame();
  if (frame > frames) return null;
  // arranca ya un poco rasgada para que no se vea un cuadro "vacío"
  const p = interpolate(frame, [0, frames], [0.12, 1], {...clamp, easing: Easing.bezier(0.55, 0, 0.25, 1)});
  const sheetH = H + 200;
  const y = -p * (sheetH + 60);
  const wobble = Math.sin(frame / 2) * 4 * (1 - p);
  return (
    <AbsoluteFill style={{zIndex: 2000, pointerEvents: 'none'}}>
      {/* sombra bajo el borde rasgado */}
      <div
        style={{
          position: 'absolute',
          left: -40,
          top: y,
          width: W + 80,
          height: sheetH,
          transform: `rotate(${wobble * 0.3}deg)`,
          filter: 'drop-shadow(0 18px 18px rgba(0,0,0,0.4))',
        }}
      >
        <div
          style={{
            position: 'relative',
            width: W + 80,
            height: sheetH,
            background: color,
            overflow: 'hidden',
            clipPath: tornPolygon(W + 80, sheetH, 'tear', ['bottom'], 26, 16),
          }}
        >
          <PaperFibers opacity={0.45} />
          {/* fibra blanca del rasgado */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              height: 70,
              background: 'linear-gradient(transparent, rgba(255,255,255,0.7))',
            }}
          />
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Barrido rápido con desenfoque de movimiento. Envuelve la escena entrante. */
export const WhipIn: React.FC<{children: React.ReactNode; frames?: number}> = ({children, frames = 9}) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [0, frames], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  const blur = (1 - p) * 30;
  return (
    <AbsoluteFill style={{transform: `translateX(${(1 - p) * W * 0.9}px)`, filter: blur > 0.5 ? `blur(${blur}px)` : undefined}}>
      {children}
    </AbsoluteFill>
  );
};

/** Flash blanco de 2 frames (para cortes duros). */
export const Flash: React.FC = () => {
  const frame = useCurrentFrame();
  const o = interpolate(frame, [0, 3], [0.85, 0], clamp);
  if (o <= 0) return null;
  return <AbsoluteFill style={{background: '#fff', opacity: o, zIndex: 2100}} />;
};

/** Barra de búsqueda que se escribe sola. Icono genérico (no usar logos de marcas). */
export const PromptBar: React.FC<{text: string; at?: number; y?: number}> = ({text, at = 0, y = 260}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const f = frame - Math.round(at * fps);
  if (f < 0) return null;
  const n = Math.floor(interpolate(f, [4, 4 + text.length * 1.6], [0, text.length], clamp));
  const appear = interpolate(f, [0, 8], [0, 1], {...clamp, easing: Easing.out(Easing.back(1.6))});
  const caret = Math.floor(frame / 8) % 2 === 0 && n < text.length + 1;
  return (
    <div
      style={{
        position: 'absolute',
        left: W / 2,
        top: y,
        transform: `translate(-50%, -50%) scale(${appear})`,
        zIndex: 1800,
        width: 760,
        height: 96,
        background: '#fbf8f1',
        borderRadius: 22,
        boxShadow: '0 16px 36px rgba(0,0,0,0.35)',
        display: 'flex',
        alignItems: 'center',
        padding: '0 22px 0 30px',
        gap: 18,
        fontFamily: fonts.ui,
        fontSize: 34,
        color: '#2a251f',
      }}
    >
      <svg width={34} height={34} viewBox="0 0 24 24">
        <path d="M12 1l2.6 8.4L23 12l-8.4 2.6L12 23l-2.6-8.4L1 12l8.4-2.6z" fill="#e8643c" />
      </svg>
      <div style={{flex: 1, whiteSpace: 'nowrap', overflow: 'hidden'}}>
        {text.slice(0, n)}
        <span style={{opacity: caret ? 1 : 0}}>|</span>
      </div>
      <div
        style={{
          width: 56,
          height: 56,
          borderRadius: 14,
          background: n >= text.length ? '#e8643c' : '#e9c2b2',
          color: '#fff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 34,
          fontWeight: 700,
        }}
      >
        ↑
      </div>
    </div>
  );
};
