import React, {useLayoutEffect, useRef, useState} from 'react';
import {AbsoluteFill, Img, continueRender, delayRender, staticFile} from 'remotion';
import type {Video} from '../types';
import {CollageShort} from '../CollageShort';
import {SceneView} from '../Scene';
import {fonts, neon, wideReady} from '../theme';
import {Grain} from './Textures';
import {SafeZone} from './SafeZone';
import {TitleScrim} from './Neon';

/** Ancho del titular en px. */
const TW = 900;
const BASE = 100;

/** Renglón que se agranda hasta llenar el ancho (con tope, para que una palabra corta no se coma la imagen). */
export const FitLine: React.FC<{parts: Array<[string, string | null]>; max?: number; strike?: boolean; align?: string}> = ({parts, max = 190, strike, align = 'center'}) => {
  const ref = useRef<HTMLSpanElement>(null);
  const [size, setSize] = useState(BASE);
  const [handle] = useState(() => delayRender('medir titular'));
  useLayoutEffect(() => {
    // medir antes de que cargue la fuente da un ancho falso y el titular se sale
    wideReady.then(() => {
      if (ref.current) setSize(Math.min(max, (BASE * TW) / ref.current.offsetWidth));
      requestAnimationFrame(() => continueRender(handle));
    });
  }, [handle, max]);
  const css: React.CSSProperties = {fontFamily: fonts.wide, fontWeight: 900, fontStretch: '125%', letterSpacing: '-0.01em', whiteSpace: 'pre', textTransform: 'uppercase'};
  return (
    <div style={{height: size * 1.02, display: 'flex', justifyContent: align, alignItems: 'center'}}>
      <span ref={ref} style={{...css, fontSize: BASE, position: 'absolute', visibility: 'hidden'}}>
        {parts.map((p) => p[0]).join('')}
      </span>
      <span style={{...css, fontSize: size, lineHeight: 1, position: 'relative', textShadow: '0 7px 0 rgba(0,0,0,0.45), 0 0 34px rgba(0,0,0,0.6)'}}>
        {parts.map(([t, c], i) => (
          <span key={i} style={{color: c ?? '#fff'}}>
            {t}
          </span>
        ))}
        {strike && <span style={{position: 'absolute', left: -14, right: -14, top: '44%', height: 11, background: neon.orange, transform: 'rotate(-1.2deg)'}} />}
      </span>
    </div>
  );
};

/**
 * Portada 1080×1920; el instante (`cover.at`) lo pone scripts/portada.mjs con --frame. El titular va entre y=285 y y≈650: queda dentro del recorte 3:4 de la cuadrícula del perfil.
 */
export const CoverView: React.FC<Video> = (video) => {
  const c = video.cover;
  if (!c) return <AbsoluteFill style={{background: neon.night}} />;
  const bg = c.scene ? (
    <SceneView scene={{...c.scene, transition: undefined}} />
  ) : (
    <CollageShort {...video} captions={false} safeZone={false} sfx={false} music={undefined} voiceover={undefined} watermark={undefined} />
  );
  return (
    <AbsoluteFill style={{background: neon.night}}>
      {bg}
      <TitleScrim />
      <Grain opacity={0.05} animated={false} />
      <div style={{position: 'absolute', left: 90, width: TW, top: 285, textAlign: 'center', zIndex: 2000}}>
        {c.kicker && <div style={{fontFamily: fonts.jet, fontWeight: 800, fontSize: c.kickerSize ?? 40, color: neon.lime, letterSpacing: '0.02em', marginBottom: 14, textTransform: 'uppercase'}}>{c.kicker}</div>}
        {c.strike && <FitLine parts={[[c.strike, '#c9c9d6']]} max={64} strike />}
        {c.lines.map((l, i) => (
          <FitLine key={i} parts={l} />
        ))}
      </div>
      {video.safeZone && <SafeZone />}
    </AbsoluteFill>
  );
};

/** Firma del canal: tenue, a la izquierda y fuera de los botones. */
export const Watermark: React.FC<{src?: string; text?: string; opacity?: number}> = ({src, text, opacity = 0.45}) => (
  <div style={{position: 'absolute', left: 40, top: 1300, opacity, zIndex: 1800}}>
    {src ? <Img src={staticFile(src)} style={{width: 150}} /> : <span style={{fontFamily: fonts.wide, fontWeight: 900, fontSize: 30, color: '#fff', textShadow: '0 0 8px rgba(0,0,0,0.9)'}}>{text}</span>}
  </div>
);
