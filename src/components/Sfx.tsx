import React from 'react';
import {Audio, Sequence, interpolate, staticFile} from 'remotion';
import type {Scene} from '../types';

type Hit = {at: number; file: string; vol: number; dur?: number; bed?: boolean};

/**
 * Efectos de sonido automáticos para una escena, según lo que pasa en pantalla.
 * Sin paquete usa los sintéticos de public/sfx (hechos con ffmpeg).
 * Con paquete (`sfxPack`) usa foley real ya nivelado por debajo de la voz, y suena solo lo que importa.
 */
export function sceneHits(scene: Scene, pack?: string, sceneDur = 0): Hit[] {
  return pack ? foleyHits(scene, sceneDur) : synthHits(scene);
}

function synthHits(scene: Scene): Hit[] {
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
  return spaced(hits, 0.12);
}

/** Foley: los archivos ya vienen nivelados (vol 1 = nivel de mezcla). */
function foleyHits(scene: Scene, dur: number): Hit[] {
  const hits: Hit[] = [];
  if (scene.transition === 'tear') hits.push({at: 0, file: 'rip', vol: 1});
  if (scene.transition === 'whip') hits.push({at: 0, file: 'swish', vol: 1});
  if (scene.transition?.startsWith('push-')) hits.push({at: 0.02, file: 'swish', vol: 0.9});
  let fire = false;
  for (const l of scene.layers ?? []) {
    const at = l.at ?? 0;
    if ((l.type === 'photo' || l.type === 'clipping') && l.art?.fire) fire = true;
    if (l.type === 'note' && l.checks) for (const c of l.checks) hits.push({at: c, file: 'pencil', vol: 1});
    if (l.type === 'note' && l.typing) hits.push({at: at + 0.35, file: 'typewriter', vol: 1, dur: 1.6});
    if (l.enter === 'stamp') hits.push({at: at + 0.14, file: 'stamp', vol: 1});
    if (l.type === 'nails') hits.push({at: at + (l.dur ?? 1) * 0.75, file: 'nails', vol: 1, dur: 2});
    // estilo editorial: el plumón suena al dibujarse y cada hoja de la pila al caer
    if (l.type === 'mark') hits.push({at, file: 'pencil', vol: 1, dur: 1});
    if (l.type === 'stack') {
      for (let i = 0; i < l.count; i++) hits.push({at: at + i * (l.every ?? 0.28) + 0.25, file: 'drop', vol: i === 0 ? 1 : 0.6});
    }
    if (at < 0.05) continue;
    if (l.enter === 'settle') hits.push({at: at + 0.22, file: 'drop', vol: 1});
    if (l.enter?.startsWith('slide') || l.enter?.startsWith('glide')) hits.push({at, file: 'swish', vol: 0.7});
  }
  const out = spaced(hits, 0.18);
  // golpes puestos a mano (riser, impacto): no se filtran ni se recortan
  for (const h of scene.hits ?? []) out.push({at: h.at, file: h.file, vol: h.vol ?? 1, dur: h.dur ?? 3.5});
  if (fire && dur > 0) out.push({at: 0, file: 'fire', vol: 1, dur, bed: true});
  if (scene.ambience && dur > 0) out.push({at: 0, file: scene.ambience, vol: 1, dur, bed: true});
  return out;
}

/** No amontonar: como máximo un golpe cada `gap` segundos. */
function spaced(hits: Hit[], gap: number) {
  hits.sort((a, b) => a.at - b.at);
  return hits.filter((h, i) => i === 0 || h.at - hits[i - 1].at > gap);
}

export const SceneSfx: React.FC<{scene: Scene; fps: number; volume?: number; pack?: string; dur?: number}> = ({
  scene,
  fps,
  volume = 1,
  pack,
  dur = 0,
}) => (
  <>
    {sceneHits(scene, pack, dur).map((h, i) => {
      const frames = Math.max(1, Math.round((h.dur ?? 0.9) * fps));
      const src = staticFile(pack ? `sfx/${pack}/${h.file}.mp3` : `sfx/${h.file}.mp3`);
      // los fondos entran y salen suave para no marcar el corte de escena
      const vol = h.bed
        ? (f: number) => h.vol * volume * interpolate(f, [0, 8, frames - 8, frames], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})
        : h.vol * volume;
      return (
        <Sequence key={i} from={Math.round(h.at * fps)} durationInFrames={frames} layout="none">
          <Audio src={src} volume={vol} loop={h.bed} />
        </Sequence>
      );
    })}
  </>
);
