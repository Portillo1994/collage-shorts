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
  // cada cielo tapa al anterior; solo se dibujan los que se ven
  const todos = [{src: v.sky, shade: v.shade, op: 1}, ...(v.skies ?? []).map((c) => ({...c, op: interpolate(t, [c.from, c.from + (c.dur ?? 1)], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}))];
  const base = todos.reduce((n, c, i) => (c.op === 1 ? i : n), 0);
  const cielos = todos.slice(base).filter((c) => c.op > 0);
  const creditos = v.credit === undefined ? [] : Array.isArray(v.credit) ? v.credit : [v.credit];
  // en mundos grandes el desplazamiento del cielo se satura para que nunca se vea su orilla
  const lejos = (d: number, k: number, max: number) => max * Math.tanh((d * k) / max);
  return (
    <AbsoluteFill style={{background: v.shade, overflow: 'hidden'}}>
      <AbsoluteFill style={{transform: `rotate(${cam.roll}deg)`}}>
        {/* el cielo casi no se mueve: está lejísimos */}
        {cielos.map((c, i) => (
          <Img
            key={i}
            src={staticFile(c.src)}
            style={{
              position: 'absolute',
              left: 540 - 1250,
              top: 960 - 2222,
              width: 2500,
              height: 4444,
              maxWidth: 'none',
              opacity: c.op,
              transform: `translate(${lejos(x0 - cam.x, 0.05, 140)}px, ${lejos(y0 - cam.y, 0.13, 850)}px) scale(${1 + (Math.min(1.6, cam.zoom) - 1) * 0.25})`,
            }}
          />
        ))}
        <div style={{position: 'absolute', left: 540, top: 960}}>
          {piezas.map((o) => (
            <Pieza key={o.id} v={v} o={o} t={t} />
          ))}
        </div>
      </AbsoluteFill>
      {/* penumbra: orillas y base, para que el texto se lea */}
      {cielos.map((c, i) => (
        <AbsoluteFill key={i} style={{opacity: c.op}}>
          <AbsoluteFill style={{background: `radial-gradient(ellipse 75% 62% at 50% 42%, transparent 55%, ${c.shade}8c 100%)`}} />
          <AbsoluteFill style={{background: `linear-gradient(transparent 44%, ${c.shade}30 54%, ${c.shade}78 66%, ${c.shade}70 78%, ${c.shade}a0 100%)`}} />
        </AbsoluteFill>
      ))}
      {/* trama de impresión */}
      <AbsoluteFill style={{backgroundImage: 'radial-gradient(circle, rgba(30,5,25,.5) 26%, transparent 30%)', backgroundSize: '6px 6px', transform: 'rotate(28deg) scale(1.6)', opacity: 0.2}} />
      <Grain opacity={0.2} />
      {v.phrases.map((f, i) => (
        <Frase key={i} f={f} t={t} />
      ))}
      {creditos.filter((c) => t >= c.from && t <= c.to).map((c) => (
        <div
          key={c.text}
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
            opacity: interpolate(t, [c.from, c.from + 0.3, c.to - 0.3, c.to], [0, 0.9, 0.9, 0]),
          }}
        >
          {c.text}
        </div>
      ))}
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
