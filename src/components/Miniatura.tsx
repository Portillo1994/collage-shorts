import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import type {Video} from '../types';
import {SceneView} from '../Scene';
import {fonts, neon} from '../theme';
import {FitLine} from './Cover';
import {Grain} from './Textures';

/**
 * Miniatura horizontal 1920×1080 para YouTube, con el mismo "cover" del JSON (la escena usa coordenadas de 1920×1080).
 * Texto en la mitad izquierda; abajo a la derecha YouTube pone la duración: nada importante ahí.
 */
export const MiniaturaView: React.FC<Video> = (video) => {
  const c = video.cover;
  if (!c?.scene) return <AbsoluteFill style={{background: neon.night}} />;
  return (
    <AbsoluteFill style={{background: neon.night}}>
      <SceneView scene={{...c.scene, transition: undefined}} />
      <AbsoluteFill style={{background: `linear-gradient(90deg, ${neon.night}f2 0px, ${neon.night}c4 640px, ${neon.night}00 1180px)`, zIndex: 1900}} />
      <Grain opacity={0.05} animated={false} />
      <div style={{position: 'absolute', left: 76, width: 900, top: 0, height: 1080, display: 'flex', flexDirection: 'column', justifyContent: 'center', zIndex: 2000}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 26, marginBottom: 34}}>
          {video.watermark?.src && <Img src={staticFile(video.watermark.src)} style={{width: 124, height: 124, borderRadius: 62}} />}
          {c.kicker && <div style={{fontFamily: fonts.jet, fontWeight: 800, fontSize: c.kickerSize ?? 50, color: neon.lime}}>{c.kicker}</div>}
        </div>
        {c.lines.map((l, i) => (
          <FitLine key={i} parts={l} max={l.map((p) => p[0]).join('').length <= 3 ? 120 : 250} align="flex-start" />
        ))}
      </div>
    </AbsoluteFill>
  );
};
