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
  if (pack === 'neon') return neonHits(scene, sceneDur);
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
  if (/^(push|travel|zoom)-/.test(scene.transition ?? '')) hits.push({at: 0.02, file: 'swish', vol: 0.9});
  let fire = false;
  for (const l of scene.layers ?? []) {
    const at = l.at ?? 0;
    if ((l.type === 'photo' || l.type === 'clipping') && l.art?.fire) fire = true;
    if (l.type === 'note' && l.checks) for (const c of l.checks) hits.push({at: c, file: 'pencil', vol: 1});
    if (l.type === 'note' && l.typing) hits.push({at: at + 0.35, file: 'typewriter', vol: 1, dur: 1.6});
    if (l.enter === 'stamp') hits.push({at: at + 0.14, file: 'stamp', vol: 1});
    if (l.type === 'nails') hits.push({at: at + (l.dur ?? 1) * 0.75, file: 'nails', vol: 1, dur: 2});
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

/** Paquete "neon" (sintetizado con scripts/sonido-neon.py): un sonido por cada movimiento de la cámara o de los objetos. */
function neonHits(scene: Scene, dur: number): Hit[] {
  const tr = scene.transition ?? '';
  const loud: Hit[] = []; // golpes: suenan siempre
  const small: Hit[] = []; // detalles: no se amontonan
  if (/^(push|travel)-/.test(tr)) loud.push({at: 0, file: 'swish', vol: 0.8});
  if (tr === 'zoom-in' || tr === 'zoom-out') loud.push({at: 0, file: tr, vol: 0.9, dur: 1});
  for (const k of scene.kicks ?? []) loud.push({at: k.at, file: 'golpe', vol: 0.8});
  for (const l of scene.layers ?? []) {
    const at = l.at ?? 0;
    if (l.type === 'impact') loud.push({at, file: 'impacto', vol: 0.9, dur: 1.3});
    if (l.type === 'bolt' && l.hitAt !== 0) loud.push({at, file: 'rayo', vol: 0.8});
    if (l.type === 'lander') loud.push({at, file: 'motor', vol: 0.8, dur: Math.max(0.3, (l.flameOff ?? dur) - at), bed: true});
    if (l.type === 'brackets') small.push({at: at + 0.2, file: 'tic', vol: 0.7});
    if (l.type === 'meter') for (let i = 1; i <= l.steps; i++) small.push({at: at + i * (l.stepDur ?? 0.2), file: 'pop', vol: 0.7});
    // el contador que sube hace tictac hasta llegar
    if (l.type === 'counter' && (l.dur ?? 0) > 1) for (let k = 0; k < (l.dur ?? 0); k += 0.1) small.push({at: at + k, file: 'tic', vol: 0.45});
    // cada hoja del almanaque
    if (l.type === 'calendar') for (let k = 0.1; k < l.dur; k += 0.11) small.push({at: at + (l.wait ?? 0) + k, file: 'tic', vol: 0.6});
    if (at >= 0.05 && ['snap', 'punch', 'pop'].includes(l.enter ?? '')) small.push({at, file: 'pop', vol: 0.8});
  }
  for (const h of scene.hits ?? []) loud.push({at: h.at, file: h.file, vol: h.vol ?? 1, dur: h.dur ?? 1.5});
  return [...loud, ...spaced(small, 0.08)];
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
