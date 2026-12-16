import React from 'react';
import {AbsoluteFill, Easing, Freeze, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import type {Scene} from './types';
import {SceneBackground} from './components/Textures';
import {LayerView} from './components/Layers';
import {KineticWord} from './components/Words';
import {CameraContext, type Cam} from './lib/camera';
import {sceneSeconds} from './lib/resolve';
import {Flash, PromptBar, RGBSplit, TearReveal, WhipIn} from './components/Effects';
import {Dust} from './components/Dust';

/** Cámara en mano: deriva lenta (suma de senos), en pantalla, sin tocar el encuadre del foco. */
function handheldAt(t: number, k: number, seed: number) {
  const a = seed * 1.7;
  return {
    x: k * (5 * Math.sin(t * 0.83 + a) + 2.5 * Math.sin(t * 2.1 + a * 2)),
    y: k * (4 * Math.sin(t * 0.67 + a * 3) + 2 * Math.sin(t * 1.9 + a)),
    r: k * (0.18 * Math.sin(t * 0.51 + a * 5)),
  };
}



const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const EASES: Record<string, (t: number) => number> = {
  inOut: ease,
  out: (t) => 1 - Math.pow(1 - t, 4),
  in: (t) => t * t * t,
  linear: (t) => t,
};

/** Sacudida amortiguada: suma de senos que se apaga en `dur` segundos. */
function shakeAt(scene: Scene, t: number) {
  let x = 0, y = 0, r = 0;
  for (const s of scene.camera?.shake ?? []) {
    const d = t - s.t;
    const dur = s.dur ?? 0.45;
    if (d < 0 || d > dur) continue;
    const k = (s.amount ?? 18) * Math.pow(1 - d / dur, 2);
    x += k * Math.sin(d * 71 + s.t * 13);
    y += k * 0.8 * Math.sin(d * 57 + 1.3 + s.t * 7);
    r += k * 0.03 * Math.sin(d * 43 + 2.1);
  }
  return {x, y, r};
}

/** Cámara: from→to en toda la escena, o varios puntos (keys) con su segundo. */
function cameraAt(scene: Scene, t: number, dur: number): Cam {
  const base = {x: 0, y: 0, scale: 1, rotate: 0};
  const keys = scene.camera?.keys;
  if (keys?.length) {
    const ks = keys
      .map((k) => ({...base, ...k, ...(k.focus ? {x: 540 - k.focus[0], y: 960 - k.focus[1]} : {})}))
      .sort((a, b) => a.t - b.t);
    if (t <= ks[0].t) return ks[0];
    for (let i = 0; i < ks.length - 1; i++) {
      const a = ks[i];
      const b = ks[i + 1];
      if (t <= b.t) {
        const e = (EASES[(b as {ease?: string}).ease ?? 'inOut'] ?? ease)((t - a.t) / Math.max(0.001, b.t - a.t));
        return {
          x: a.x + (b.x - a.x) * e,
          y: a.y + (b.y - a.y) * e,
          scale: a.scale + (b.scale - a.scale) * e,
          rotate: a.rotate + (b.rotate - a.rotate) * e,
        };
      }
    }
    return ks[ks.length - 1];
  }
  const from = {...base, ...scene.camera?.from};
  const to = {...from, ...scene.camera?.to};
  const p = Math.sin((Math.min(1, Math.max(0, t / dur)) * Math.PI) / 2) ** 2;
  return {
    x: from.x + (to.x - from.x) * p,
    y: from.y + (to.y - from.y) * p,
    scale: from.scale + (to.scale - from.scale) * p,
    rotate: from.rotate + (to.rotate - from.rotate) * p,
  };
}

/** Los papeles de la escena anterior (congelados en su último cuadro) salen empujados hacia un lado. */
const PushOut: React.FC<{prev: Scene; dir: string; frames?: number}> = ({prev, dir, frames = 13}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = interpolate(frame, [0, frames], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.in(Easing.cubic)});
  if (p >= 1) return null;
  const dx = dir === 'left' ? -1400 : dir === 'right' ? 1400 : 0;
  const dy = dir === 'up' ? -2000 : dir === 'down' ? 2000 : 0;
  const last = Math.round(sceneSeconds(prev) * fps) - 1;
  return (
    <AbsoluteFill style={{transform: `translate(${dx * p}px, ${dy * p}px) rotate(${(dx ? -dx : dy) * p * 0.003}deg)`}}>
      <Freeze frame={last}>
        <SceneView scene={prev} contentOnly />
      </Freeze>
    </AbsoluteFill>
  );
};

export const SceneView: React.FC<{scene: Scene; prev?: Scene; contentOnly?: boolean}> = ({scene, prev, contentOnly}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const total = Math.round(sceneSeconds(scene) * fps);
  const cam = cameraAt(scene, frame / fps, total / fps);

  const layers = scene.layers ?? [];
  const words = scene.words ?? [];
  const seedNum = [...scene.id].reduce((s, c) => s + c.charCodeAt(0), 0) % 97;
  const hh0 = handheldAt(frame / fps, scene.handheld ?? 0, seedNum);
  const sk = shakeAt(scene, frame / fps);
  const hh = {x: hh0.x + sk.x, y: hh0.y + sk.y, r: hh0.r + sk.r};
  // profundidad de campo: al acercarse, el escritorio se desenfoca (compensado por la escala)
  const zoomDof = Math.min(1, Math.max(0, (cam.scale - 1.2) / 1.0));
  const bgBlur = (zoomDof * 7) / cam.scale;
  const dark = scene.bg?.type === 'desk' && scene.bg.tone === 'dark';

  const camTransform = `translate(${hh.x}px, ${hh.y}px) rotate(${hh.r}deg) scale(${cam.scale}) rotate(${cam.rotate}deg) translate(${cam.x}px, ${cam.y}px)`;
  const pushDir = prev && scene.transition?.startsWith('push-') ? scene.transition.slice(5) : null;

  const content = (
    <RGBSplit at={contentOnly ? undefined : scene.rgbAt} id={scene.id}>
      <AbsoluteFill style={{overflow: 'hidden'}}>
        {!contentOnly && (
          <AbsoluteFill style={{transform: camTransform, transformOrigin: '50% 50%'}}>
            <AbsoluteFill style={{transform: 'scale(1.12)', filter: bgBlur > 0.2 ? `blur(${bgBlur.toFixed(2)}px)` : undefined}}>
              <SceneBackground bg={scene.bg} seed={scene.id} />
            </AbsoluteFill>
          </AbsoluteFill>
        )}
        {pushDir && prev && <PushOut prev={prev} dir={pushDir} frames={scene.pushFrames} />}
        <AbsoluteFill style={{transform: camTransform, transformOrigin: '50% 50%'}}>
          <CameraContext.Provider value={cam}>
            {layers.map((l, i) => (l.front ? null : <LayerView key={i} layer={l} index={i} sceneSeed={scene.id} />))}
          </CameraContext.Provider>
        </AbsoluteFill>
        {!contentOnly && dark && scene.dust !== false && <Dust seed={seedNum} />}
        {words.map((w, i) => (
          <KineticWord key={i} word={w} index={i} sceneFrames={total} />
        ))}
        {!contentOnly && scene.prompt && <PromptBar {...scene.prompt} />}
        {layers.some((l) => l.front) && (
          <AbsoluteFill style={{transform: camTransform, transformOrigin: '50% 50%', zIndex: 100}}>
            <CameraContext.Provider value={cam}>
              {layers.map((l, i) => (l.front ? <LayerView key={i} layer={l} index={i} sceneSeed={scene.id} /> : null))}
            </CameraContext.Provider>
          </AbsoluteFill>
        )}
      </AbsoluteFill>
    </RGBSplit>
  );

  if (contentOnly) return content;
  return (
    <AbsoluteFill>
      {scene.transition === 'whip' ? <WhipIn>{content}</WhipIn> : content}
      {scene.transition === 'tear' && <TearReveal color={scene.tearColor} />}
      {scene.transition === 'rgb' && <Flash />}
    </AbsoluteFill>
  );
};
