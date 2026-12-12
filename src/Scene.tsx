import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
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
        const e = ease((t - a.t) / Math.max(0.001, b.t - a.t));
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

export const SceneView: React.FC<{scene: Scene}> = ({scene}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const total = Math.round(sceneSeconds(scene) * fps);
  const cam = cameraAt(scene, frame / fps, total / fps);

  const layers = scene.layers ?? [];
  const words = scene.words ?? [];
  const seedNum = [...scene.id].reduce((s, c) => s + c.charCodeAt(0), 0) % 97;
  const hh = handheldAt(frame / fps, scene.handheld ?? 0, seedNum);
  // profundidad de campo: al acercarse, el escritorio se desenfoca (compensado por la escala)
  const zoomDof = Math.min(1, Math.max(0, (cam.scale - 1.2) / 1.0));
  const bgBlur = (zoomDof * 7) / cam.scale;
  const dark = scene.bg?.type === 'desk' && scene.bg.tone === 'dark';

  const content = (
    <RGBSplit at={scene.rgbAt} id={scene.id}>
      <AbsoluteFill style={{overflow: 'hidden'}}>
        <AbsoluteFill
          style={{
            transform: `translate(${hh.x}px, ${hh.y}px) rotate(${hh.r}deg) scale(${cam.scale}) rotate(${cam.rotate}deg) translate(${cam.x}px, ${cam.y}px)`,
            transformOrigin: '50% 50%',
          }}
        >
          <AbsoluteFill style={{transform: 'scale(1.12)', filter: bgBlur > 0.2 ? `blur(${bgBlur.toFixed(2)}px)` : undefined}}>
            <SceneBackground bg={scene.bg} seed={scene.id} />
          </AbsoluteFill>
          <CameraContext.Provider value={cam}>
            {layers.map((l, i) => (
              <LayerView key={i} layer={l} index={i} sceneSeed={scene.id} />
            ))}
          </CameraContext.Provider>
        </AbsoluteFill>
        {dark && scene.dust !== false && <Dust seed={seedNum} />}
        {words.map((w, i) => (
          <KineticWord key={i} word={w} index={i} sceneFrames={total} />
        ))}
        {scene.prompt && <PromptBar {...scene.prompt} />}
      </AbsoluteFill>
    </RGBSplit>
  );

  return (
    <AbsoluteFill>
      {scene.transition === 'whip' ? <WhipIn>{content}</WhipIn> : content}
      {scene.transition === 'tear' && <TearReveal color={scene.tearColor} />}
      {scene.transition === 'rgb' && <Flash />}
    </AbsoluteFill>
  );
};
