import React from 'react';
import {AbsoluteFill} from 'remotion';
import {fonts} from '../theme';

/**
 * Zonas que tapan las apps (aprox., el peor caso entre TikTok, Reels y Shorts) sobre 1080×1920.
 * Solo para revisar cuadros: actívalo con "safeZone": true o `npm run still -- ... --safe`.
 */
export const SAFE = {top: 220, bottom: 400, right: 150, rightFrom: 720};

export const SafeZone: React.FC = () => {
  const zone: React.CSSProperties = {
    position: 'absolute',
    background: 'rgba(255,0,60,0.28)',
    border: '3px dashed rgba(255,0,60,0.9)',
    color: '#fff',
    fontFamily: fonts.mono,
    fontSize: 26,
    padding: 10,
  };
  return (
    <AbsoluteFill style={{zIndex: 5000, pointerEvents: 'none'}}>
      <div style={{...zone, left: 0, right: 0, top: 0, height: SAFE.top}}>barra superior / pestañas</div>
      <div style={{...zone, left: 0, right: 0, bottom: 0, height: SAFE.bottom}}>usuario · descripción · audio</div>
      <div
        style={{
          ...zone,
          right: 0,
          width: SAFE.right,
          top: SAFE.rightFrom,
          bottom: SAFE.bottom,
          writingMode: 'vertical-rl',
        }}
      >
        botones
      </div>
    </AbsoluteFill>
  );
};
