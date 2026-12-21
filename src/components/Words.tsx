import React from 'react';
import {Easing, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import type {Word} from '../types';
import {clamp, exitScale} from '../lib/anim';
import {W, fonts} from '../theme';

const styleFor = (w: Word, size: number): React.CSSProperties => {
  const color = w.color ?? '#f4eedf';
  switch (w.style ?? 'extended') {
    case 'outline':
      return {
        fontFamily: fonts.extended,
        fontWeight: 800,
        fontSize: size,
        letterSpacing: size * 0.04,
        color: 'transparent',
        WebkitTextStroke: `${Math.max(2, size / 40)}px ${color}`,
        textTransform: 'uppercase',
      };
    case 'script':
      return {
        fontFamily: fonts.script,
        fontWeight: 600,
        fontSize: size,
        color,
        textShadow: '0 3px 6px rgba(0,0,0,0.35)',
      };
    case 'playfair':
      return {
        fontFamily: fonts.playfair,
        fontWeight: 900,
        fontSize: size,
        color,
        textShadow: '0 4px 0 rgba(0,0,0,0.18), 0 10px 24px rgba(0,0,0,0.3)',
      };
    case 'serif':
      return {
        fontFamily: fonts.serif,
        fontSize: size,
        color,
        textShadow: '0 4px 0 rgba(0,0,0,0.2)',
      };
    default:
      return {
        fontFamily: fonts.extended,
        fontWeight: 800,
        fontSize: size,
        letterSpacing: size * 0.03,
        color,
        textTransform: 'uppercase',
        textShadow: '0 6px 0 rgba(0,0,0,0.22), 0 14px 30px rgba(0,0,0,0.35)',
      };
  }
};

/** Una palabra grande que entra "estampada": escala de más a menos, letra por letra. */
export const KineticWord: React.FC<{word: Word; index: number; sceneFrames: number}> = ({word, index, sceneFrames}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const start = Math.round(word.at * fps);
  const end = word.until !== undefined ? Math.round(word.until * fps) : sceneFrames + 99;
  const f = frame - start;
  if (f < 0 || frame > end + 8) return null;
  const size = word.size ?? 140;
  const ex = frame > end ? exitScale(frame - end) : 1;
  // un poco a la izquierda del centro: a la derecha están los botones de TikTok/Reels
  const x = word.x ?? W / 2 - 40;
  const style = styleFor(word, size);
  const isScript = word.style === 'script';

  const container: React.CSSProperties = {
    position: 'absolute',
    left: x,
    top: word.y,
    transform: `translate(-50%, -50%) rotate(${word.rotate ?? 0}deg) scale(${ex})`,
    zIndex: word.z ?? 500 + index,
    textAlign: 'center',
    whiteSpace: 'nowrap',
    lineHeight: 1,
  };

  // Manuscrita: se "escribe" de izquierda a derecha.
  if (isScript) {
    const p = interpolate(f, [0, 18], [0, 100], {...clamp, easing: Easing.inOut(Easing.quad)});
    return (
      <div style={container}>
        <div style={{...style, clipPath: `inset(-20% ${100 - p}% -20% -5%)`}}>{word.text}</div>
      </div>
    );
  }

  // Palabra partida que se abre alrededor de un objeto: "CLA   UDE".
  if (word.split) {
    const open = spring({frame: f, fps, config: {damping: 14, stiffness: 120}});
    const gap = (word.splitGap ?? 300) * open;
    return (
      <div style={container}>
        <div style={{display: 'flex', alignItems: 'center', gap}}>
          <span style={style}>{word.split[0]}</span>
          <span style={style}>{word.split[1]}</span>
        </div>
      </div>
    );
  }

  if (word.countFrom !== undefined) {
    const to = Number(word.text.replace(/[^0-9]/g, ''));
    const cd = word.countDur ? Math.round(word.countDur * fps) : 22;
    const p = interpolate(f, [0, cd], [0, 1], {...clamp, easing: word.countDur ? Easing.inOut(Easing.quad) : Easing.out(Easing.cubic)});
    const n = Math.round(word.countFrom + (to - word.countFrom) * p);
    const pop = spring({frame: f - cd, fps, config: {damping: 10, stiffness: 200}});
    return (
      <div style={{...container, transform: `${container.transform} scale(${1 + 0.08 * Math.sin(pop * Math.PI)})`}}>
        <div style={{...style, fontVariantNumeric: 'tabular-nums'}}>{n}</div>
        {word.sub && <div style={{fontFamily: fonts.typewriter, fontWeight: 700, fontSize: size * 0.22, color: word.color, marginTop: 8}}>{word.sub}</div>}
      </div>
    );
  }

  const letters = word.text.split('');
  return (
    <div style={container}>
      <div style={{display: 'inline-flex'}}>
        {letters.map((ch, i) => {
          const lf = f - i * 1.2;
          const s = spring({frame: lf, fps, config: {damping: 12, stiffness: 220, mass: 0.6}});
          const scale = interpolate(s, [0, 1], [1.8, 1]);
          const op = lf < 0 ? 0 : interpolate(lf, [0, 3], [0, 1], clamp);
          return (
            <span
              key={i}
              style={{
                ...style,
                display: 'inline-block',
                opacity: op,
                transform: `scale(${scale}) translateY(${(1 - s) * -30}px)`,
                whiteSpace: 'pre',
              }}
            >
              {ch}
            </span>
          );
        })}
      </div>
      {word.sub && (
        <div
          style={{
            fontFamily: fonts.ui,
            fontWeight: 700,
            fontSize: size * 0.24,
            color: word.color ?? '#f4eedf',
            marginTop: size * 0.08,
            opacity: interpolate(f, [letters.length * 1.2, letters.length * 1.2 + 8], [0, 1], clamp),
            textShadow: '0 3px 8px rgba(0,0,0,0.4)',
          }}
        >
          {word.sub}
        </div>
      )}
    </div>
  );
};
