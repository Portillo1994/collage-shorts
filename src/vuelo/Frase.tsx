import React from 'react';
import {Easing, interpolate} from 'remotion';
import type {VueloFrase, VueloTexto} from '../types';
import {fonts} from '../theme';

/** Texto que se escribe letra por letra entre dos segundos; lo que falta ocupa su lugar pero no se ve. */
const Escribe: React.FC<{d: VueloTexto; t: number}> = ({d: [txt, a, b], t}) => {
  const n = Math.round(interpolate(t, [a, b], [0, txt.length], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}));
  return (
    <>
      <span>{txt.slice(0, n)}</span>
      <span style={{opacity: 0}}>{txt.slice(n)}</span>
    </>
  );
};

const chico: React.CSSProperties = {
  fontFamily: fonts.typewriter,
  fontSize: 55,
  lineHeight: 1.12,
  color: '#fff3dc',
  letterSpacing: -1.5,
  whiteSpace: 'nowrap',
  textShadow: '0 2px 4px rgba(20,4,18,1), 0 0 14px rgba(20,4,18,.95), 0 0 34px rgba(20,4,18,.8)',
};

export const Frase: React.FC<{f: VueloFrase; t: number}> = ({f, t}) => {
  const pre = (f.pre === undefined ? [] : Array.isArray(f.pre[0]) ? f.pre : [f.pre]) as VueloTexto[];
  const start = Math.min(pre[0]?.[1] ?? 1e9, f.big[1]);
  if (t < start || t > f.out + 0.25) return null;
  const op = interpolate(t, [f.out, f.out + 0.22], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const size = f.size ?? Math.min(300, 830 / (f.big[0].length * 0.4));
  // letras que bajan del renglón: el texto de abajo se separa para que no lo tapen
  const baja = !!f.post && /[gjpqy]/.test(f.big[0]);
  const raya = f.strikeAt === undefined ? 0 : Easing.out(Easing.cubic)(interpolate(t, [f.strikeAt, f.strikeAt + 0.22], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}));
  return (
    <div style={{position: 'absolute', left: 60, width: 860, top: f.y ?? 1085, opacity: op, textAlign: 'center'}}>
      {pre.map((d) => (
        <div key={d[0]} style={chico}>
          <Escribe d={d} t={t} />
        </div>
      ))}
      <div style={{position: 'relative', display: 'inline-block', marginTop: -size * 0.12, marginBottom: size * (baja ? 0.05 : -0.06)}}>
        <div
          style={{
            fontFamily: fonts.titular,
            fontStyle: 'italic',
            fontSize: size,
            lineHeight: 1.06,
            letterSpacing: -size * 0.02,
            whiteSpace: 'nowrap',
            padding: '0 24px',
            color: '#ffe9c4',
            filter: 'drop-shadow(0 4px 3px rgba(25,4,20,.85)) drop-shadow(0 0 28px rgba(25,4,20,.8))',
          }}
        >
          <Escribe d={f.big} t={t} />
        </div>
        {raya > 0 && (
          <svg viewBox="0 0 100 20" preserveAspectRatio="none" style={{position: 'absolute', left: 0, top: '50%', width: '100%', height: size * 0.2, clipPath: `inset(-40px ${100 - raya * 100}% -40px -20px)`, overflow: 'visible'}}>
            <path d="M1,12 C22,5 42,15 62,8 S92,9 99,5" fill="none" stroke="#ffb52e" strokeWidth={11} vectorEffect="non-scaling-stroke" strokeLinecap="round" />
          </svg>
        )}
      </div>
      {f.post?.map((d) => (
        <div key={d[0]} style={chico}>
          <Escribe d={d} t={t} />
        </div>
      ))}
    </div>
  );
};
