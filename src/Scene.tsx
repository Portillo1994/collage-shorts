import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import type {Scene} from './types';
import {SceneBackground} from './components/Textures';
import {LayerView} from './components/Layers';
import {KineticWord} from './components/Words';
import {CameraContext, type Cam} from './lib/camera';
import {sceneSeconds} from './lib/resolve';
import {Flash, PromptBar, RGBSplit, TearReveal, WhipIn} from './components/Effects';


export const SceneView: React.FC<{scene: Scene}> = ({scene}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const total = Math.round(sceneSeconds(scene) * fps);
  const p = interpolate(frame, [0, total], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.sin),
  });
  const from = {x: 0, y: 0, scale: 1, rotate: 0, ...scene.camera?.from};
  const to = {...from, ...scene.camera?.to};
  const cam: Cam = {
    x: from.x + (to.x - from.x) * p,
    y: from.y + (to.y - from.y) * p,
    scale: from.scale + (to.scale - from.scale) * p,
    rotate: from.rotate + (to.rotate - from.rotate) * p,
  };

  const layers = scene.layers ?? [];
  const words = scene.words ?? [];

  const content = (
    <RGBSplit at={scene.rgbAt} id={scene.id}>
      <AbsoluteFill style={{overflow: 'hidden'}}>
        <AbsoluteFill
          style={{
            transform: `scale(${cam.scale}) rotate(${cam.rotate}deg) translate(${cam.x}px, ${cam.y}px)`,
            transformOrigin: '50% 50%',
          }}
        >
          <AbsoluteFill style={{transform: 'scale(1.12)'}}>
            <SceneBackground bg={scene.bg} seed={scene.id} />
          </AbsoluteFill>
          <CameraContext.Provider value={cam}>
            {layers.map((l, i) => (
              <LayerView key={i} layer={l} index={i} sceneSeed={scene.id} />
            ))}
          </CameraContext.Provider>
        </AbsoluteFill>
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
