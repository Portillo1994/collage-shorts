import React from 'react';
import {AbsoluteFill, Audio, Img, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import type {VideoVuelo} from '../types';
import {Grain} from '../components/Textures';
import {SafeZone} from '../components/SafeZone';
import {fonts} from '../theme';
import {pose} from './camara';
import {Frase} from './Frase';
import {Pieza} from './Pieza';

/** Una sola toma continua por un mundo pintado: cielo al fondo, piezas a distintas profundidades y texto encima. */
export const Vuelo: React.FC<VideoVuelo> = (v) => {
  const {fps} = useVideoConfig();
  const t = useCurrentFrame() / fps;
  const cam = pose(v, t);
  const piezas = [...v.objects].sort((a, b) => (b.z ?? 0) - (a.z ?? 0));
  const [x0, y0] = [v.stops[0].x, v.stops[0].y];
  return (
    <AbsoluteFill style={{background: v.shade, overflow: 'hidden'}}>
      <AbsoluteFill style={{transform: `rotate(${cam.roll}deg)`}}>
        {/* el cielo casi no se mueve: está lejísimos */}
        <Img
          src={staticFile(v.sky)}
          style={{
            position: 'absolute',
            left: 540 - 1250,
            top: 960 - 2222,
            width: 2500,
            height: 4444,
            maxWidth: 'none',
            transform: `translate(${(x0 - cam.x) * 0.05}px, ${(y0 - cam.y) * 0.13}px) scale(${1 + (cam.zoom - 1) * 0.25})`,
          }}
        />
        <div style={{position: 'absolute', left: 540, top: 960}}>
          {piezas.map((o) => (
            <Pieza key={o.id} v={v} o={o} t={t} />
          ))}
        </div>
      </AbsoluteFill>
      {/* penumbra: orillas y base, para que el texto se lea */}
      <AbsoluteFill style={{background: `radial-gradient(ellipse 75% 62% at 50% 42%, transparent 55%, ${v.shade}8c 100%)`}} />
      <AbsoluteFill style={{background: `linear-gradient(transparent 44%, ${v.shade}30 54%, ${v.shade}78 66%, ${v.shade}70 78%, ${v.shade}a0 100%)`}} />
      {/* trama de impresión */}
      <AbsoluteFill style={{backgroundImage: 'radial-gradient(circle, rgba(30,5,25,.5) 26%, transparent 30%)', backgroundSize: '6px 6px', transform: 'rotate(28deg) scale(1.6)', opacity: 0.2}} />
      <Grain opacity={0.2} />
      {v.phrases.map((f) => (
        <Frase key={f.big[0]} f={f} t={t} />
      ))}
      {v.credit && t >= v.credit.from && t <= v.credit.to && (
        <div
          style={{
            position: 'absolute',
            top: 1478,
            left: 60,
            width: 860,
            textAlign: 'center',
            fontFamily: fonts.typewriter,
            fontSize: 30,
            color: '#fff3dc',
            textShadow: '0 1px 4px #000',
            opacity: interpolate(t, [v.credit.from, v.credit.from + 0.3, v.credit.to - 0.3, v.credit.to], [0, 0.9, 0.9, 0]),
          }}
        >
          {v.credit.text}
        </div>
      )}
      {v.safeZone && <SafeZone />}
      {v.audio?.map((a, i) => {
        const dur = Math.round((a.dur ?? v.duration) * fps);
        const fade = Math.max(1, Math.round((a.fade ?? 0.02) * fps));
        return (
          <Sequence key={i} from={Math.round((a.at ?? 0) * fps)} durationInFrames={dur} layout="none">
            <Audio
              src={staticFile(a.src)}
              trimBefore={Math.round((a.from ?? 0) * fps)}
              volume={(f) => (a.vol ?? 1) * interpolate(f, [0, 2, dur - fade, dur], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}
            />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
