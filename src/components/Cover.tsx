import React, {useLayoutEffect, useRef, useState} from 'react';
import {AbsoluteFill, Img, continueRender, delayRender, staticFile} from 'remotion';
import type {Video} from '../types';
import {CollageShort} from '../CollageShort';
import {SceneView} from '../Scene';
import {fonts, neon, wideReady} from '../theme';
import {Grain} from './Textures';
import {RING} from './Captions';
import {SafeZone} from './SafeZone';
import {TitleScrim} from './Neon';

/** Ancho del titular en px. */
const TW = 900;
const BASE = 100;

/** círculo a mano, el mismo de los subtítulos "clean" */
const Ring: React.FC<{color: string}> = ({color}) => (
  <svg viewBox="0 0 100 40" preserveAspectRatio="none" style={{position: 'absolute', left: -90, top: '-38%', width: 'calc(100% + 180px)', height: '190%', overflow: 'visible'}}>
    <path d={RING.replace('C62,6 70,8 74,10', 'C56,5.5 60,6 63,7')} fill="none" stroke={color} strokeWidth={8} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
  </svg>
);

/** Renglón que se agranda hasta llenar el ancho (con tope, para que una palabra corta no se coma la imagen). */
const FitLine: React.FC<{parts: Array<[string, string | null]>; max?: number; strike?: boolean; clean?: boolean}> = ({parts, max = 190, strike, clean}) => {
  const ref = useRef<HTMLSpanElement>(null);
  const [size, setSize] = useState(BASE);
  const [handle] = useState(() => delayRender('medir titular'));
  useLayoutEffect(() => {
    // medir antes de que cargue la fuente da un ancho falso y el titular se sale
    (clean ? document.fonts.load(`700 ${BASE}px Inter`) : wideReady).then(() => {
      if (ref.current) setSize(Math.min(max, (BASE * (clean ? 720 : TW)) / ref.current.offsetWidth));
      requestAnimationFrame(() => continueRender(handle));
    });
  }, [handle, max, clean]);
  const css: React.CSSProperties = clean
    ? {fontFamily: fonts.ui, fontWeight: 700, letterSpacing: '-0.025em', whiteSpace: 'pre'}
    : {fontFamily: fonts.wide, fontWeight: 900, fontStretch: '125%', letterSpacing: '-0.01em', whiteSpace: 'pre', textTransform: 'uppercase'};
  return (
    <div style={{height: size * (clean ? 1.14 : 1.02), marginTop: clean && parts.some((p) => p[1]) ? 44 : 0, display: 'flex', justifyContent: 'center', alignItems: 'center'}}>
      <span ref={ref} style={{...css, fontSize: BASE, position: 'absolute', visibility: 'hidden'}}>
        {parts.map((p) => p[0]).join('')}
      </span>
      <span style={{...css, fontSize: size, lineHeight: 1, position: 'relative', textShadow: clean ? '0 0 5px rgba(0,0,0,0.9), 0 0 40px rgba(0,0,0,0.85)' : '0 7px 0 rgba(0,0,0,0.45), 0 0 34px rgba(0,0,0,0.6)'}}>
        {parts.map(([t, c], i) => (
          <span key={i} style={{color: c ?? '#fff', position: 'relative', display: 'inline-block'}}>
            {t}
            {clean && c && <Ring color={c} />}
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
  const clean = c.style === 'clean';
  const bg = c.scene ? (
    <SceneView scene={{...c.scene, transition: undefined}} />
  ) : (
    <CollageShort {...video} captions={false} safeZone={false} sfx={false} music={undefined} voiceover={undefined} watermark={undefined} />
  );
  return (
    <AbsoluteFill style={{background: neon.night}}>
      {bg}
      {clean ? <AbsoluteFill style={{background: 'linear-gradient(rgba(0,0,0,0.75), rgba(0,0,0,0.5) 30%, transparent 46%)'}} /> : <TitleScrim />}
      {!clean && <Grain opacity={0.05} animated={false} />}
      <div style={{position: 'absolute', left: 90, width: TW, top: c.y ?? (clean ? 300 : 285), textAlign: 'center', zIndex: 2000}}>
        {c.kicker && <div style={{fontFamily: fonts.jet, fontWeight: 800, fontSize: c.kickerSize ?? 40, color: neon.lime, letterSpacing: '0.02em', marginBottom: 14, textTransform: 'uppercase'}}>{c.kicker}</div>}
        {c.strike && <FitLine parts={[[c.strike, '#c9c9d6']]} max={64} strike />}
        {c.lines.map((l, i) => (
          <FitLine key={i} parts={l} max={c.max ?? (clean ? 210 : 190)} clean={clean} />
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
