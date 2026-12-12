import React from 'react';
import {Audio, Sequence, staticFile} from 'remotion';
import type {Scene} from '../types';

type Hit = {at: number; file: string; vol: number};

/**
 * Efectos de sonido automáticos para una escena, según lo que pasa en pantalla.
 * Los archivos están en public/sfx (generados con ffmpeg, sin licencias de terceros).
 */
export function sceneHits(scene: Scene): Hit[] {
  const hits: Hit[] = [];
  if (scene.transition === 'tear') hits.push({at: 0, file: 'rip', vol: 0.55});
  if (scene.transition === 'whip') hits.push({at: 0, file: 'whoosh', vol: 0.6});
  if (scene.transition === 'rgb') hits.push({at: 0, file: 'glitch', vol: 0.35});
  for (const t of scene.rgbAt ?? []) hits.push({at: t, file: 'glitch', vol: 0.3});
  for (const w of scene.words ?? []) {
    if (w.style === 'script') continue;
    hits.push({at: w.at, file: 'thud', vol: w.style === 'outline' ? 0.35 : 0.45});
  }
  for (const l of scene.layers ?? []) {
    const at = l.at ?? 0;
    if (l.type === 'note' && l.checks) for (const c of l.checks) hits.push({at: c, file: 'key', vol: 0.45});
    if (at < 0.05) continue; // lo que ya está al empezar no suena
    if (l.enter === 'pop' || l.enter === 'drop') hits.push({at, file: 'pop', vol: 0.3});
    if (l.enter === 'stamp') hits.push({at: at + 0.15, file: 'thud', vol: 0.5});
    if (l.enter === 'settle') hits.push({at: at + 0.3, file: 'pop', vol: 0.14});
    if (l.type === 'nails') hits.push({at, file: 'whoosh', vol: 0.3});
    if (l.enter?.startsWith('slide')) hits.push({at, file: 'whoosh', vol: 0.25});
  }
  // no amontonar: como máximo un golpe cada 0.12 s
  hits.sort((a, b) => a.at - b.at);
  return hits.filter((h, i) => i === 0 || h.at - hits[i - 1].at > 0.12);
}

export const SceneSfx: React.FC<{scene: Scene; fps: number; volume?: number}> = ({scene, fps, volume = 1}) => (
  <>
    {sceneHits(scene).map((h, i) => (
      <Sequence key={i} from={Math.round(h.at * fps)} durationInFrames={Math.round(fps * 0.8)} layout="none">
        <Audio src={staticFile(`sfx/${h.file}.mp3`)} volume={h.vol * volume} />
      </Sequence>
    ))}
  </>
);
