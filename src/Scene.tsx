import React from 'react';
import {AbsoluteFill, Easing, Freeze, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import type {Layer, Scene} from './types';
import {SceneBackground} from './components/Textures';
import {LayerView} from './components/Layers';
import {KineticWord} from './components/Words';
import {CameraContext, SkyShift, backdropAt, cameraAt, keyed, layerXY, planeAt} from './lib/camera';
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

/** Paneo: la escena anterior completa (con su fondo) sale mientras la nueva entra pegada a ella. */
const Pan: React.FC<{prev: Scene; dir: string; frames?: number; children: React.ReactNode}> = ({prev, dir, frames = 14, children}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = interpolate(frame, [-1, frames], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
  if (p >= 1) return <>{children}</>;
  const s = dir === 'left' ? 1 : -1;
  return (
    <>
      <AbsoluteFill style={{transform: `translateX(${-s * 1080 * p}px)`}}>
        <Freeze frame={Math.round(sceneSeconds(prev) * fps) - 1}>
          <SceneView scene={prev} />
        </Freeze>
      </AbsoluteFill>
      <AbsoluteFill style={{transform: `translateX(${s * 1080 * (1 - p)}px)`}}>{children}</AbsoluteFill>
    </>
  );
};

/** Disolvencia: la escena anterior completa, congelada, se borra encima de la nueva. */
const FadeOut: React.FC<{prev: Scene; frames?: number}> = ({prev, frames = 16}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = interpolate(frame, [-1, frames], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.sin)});
  if (p >= 1) return null;
  return (
    <AbsoluteFill style={{opacity: 1 - p}}>
      <Freeze frame={Math.round(sceneSeconds(prev) * fps) - 1}>
        <SceneView scene={prev} />
      </Freeze>
    </AbsoluteFill>
  );
};

export const SceneView: React.FC<{scene: Scene; prev?: Scene; contentOnly?: boolean}> = ({scene, prev, contentOnly}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const total = Math.round(sceneSeconds(scene) * fps);
  const t = frame / fps;
  const cam = cameraAt(scene, t, total / fps);
  // escena con cámara libre: movimientos con nombre o planos con profundidad
  const free = !!(cam.depth || scene.camera?.moves || scene.camera?.start);
  const back = backdropAt(cam, 1.12, scene.bg?.type === 'night');

  const layers = scene.layers ?? [];
  const words = scene.words ?? [];
  const seedNum = [...scene.id].reduce((s, c) => s + c.charCodeAt(0), 0) % 97;
  const hh = handheldAt(t, scene.handheld ?? 0, seedNum);
  // profundidad de campo: al acercarse, el escritorio se desenfoca (compensado por la escala)
  const zoomDof = Math.min(1, Math.max(0, (cam.scale - 1.2) / 1.0));
  const bgBlur = (zoomDof * 7) / cam.scale;
  const dark = scene.bg?.type === 'desk' && scene.bg.tone === 'dark';

  const hand = `translate(${hh.x + cam.shake.x}px, ${hh.y + cam.shake.y}px) rotate(${hh.r + cam.shake.r}deg)`;
  const camTransform = `${hand} scale(${cam.scale}) rotate(${cam.rotate}deg) translate(${cam.x}px, ${cam.y}px)`;
  const pushDir = prev && scene.transition?.startsWith('push-') ? scene.transition.slice(5) : null;

  // barrido: si el encuadre cruza muy rápido la pantalla, se borronea en esa dirección
  const was = free ? cameraAt(scene, Math.max(0, t - 1 / fps), total / fps) : cam;
  const smear = (v: number) => Math.min(38, Math.max(0, Math.abs(v) * cam.scale - 45) * 0.28);
  const sx = smear(cam.x - was.x);
  const sy = smear(cam.y - was.y);
  const smearId = `barrido-${scene.id.replace(/[^\w-]/g, '')}`;

  const content = (
    <RGBSplit at={contentOnly ? undefined : scene.rgbAt} id={scene.id}>
      {sx + sy > 0.5 && (
        <svg width={0} height={0} style={{position: 'absolute'}}>
          <filter id={smearId} x="0" y="0" width="1" height="1">
            <feGaussianBlur stdDeviation={`${sx.toFixed(1)} ${sy.toFixed(1)}`} edgeMode="duplicate" />
          </filter>
        </svg>
      )}
      <AbsoluteFill style={{overflow: 'hidden', filter: sx + sy > 0.5 ? `url(#${smearId})` : undefined}}>
        {!contentOnly && free && (
          <AbsoluteFill style={{transform: hand}}>
            <AbsoluteFill style={{transform: back.transform, filter: back.blur > 0.3 ? `blur(${back.blur.toFixed(2)}px)` : undefined}}>
              <AbsoluteFill style={{transform: 'scale(1.12)'}}>
                <SkyShift.Provider value={back.shift / 1.12}>
                  <SceneBackground bg={scene.bg} seed={scene.id} />
                </SkyShift.Provider>
              </AbsoluteFill>
            </AbsoluteFill>
          </AbsoluteFill>
        )}
        {!contentOnly && !free && (
          <AbsoluteFill style={{transform: camTransform, transformOrigin: '50% 50%'}}>
            <AbsoluteFill style={{transform: 'scale(1.12)', filter: bgBlur > 0.2 ? `blur(${bgBlur.toFixed(2)}px)` : undefined}}>
              <SceneBackground bg={scene.bg} seed={scene.id} />
            </AbsoluteFill>
          </AbsoluteFill>
        )}
        {pushDir && prev && <PushOut prev={prev} dir={pushDir} frames={scene.pushFrames} />}
        <AbsoluteFill style={{transform: camTransform, transformOrigin: '50% 50%'}}>
          <CameraContext.Provider value={cam}>
            {layers.map((l, i) => {
              const [x, y] = l.path ? layerXY(l, t) : [l.x, l.y];
              const view = <LayerView key={i} layer={l.path ? ({...l, x, y} as Layer) : l} index={i} sceneSeed={scene.id} />;
              if (!cam.depth) return view;
              const p = planeAt(cam, l.depth ?? 0);
              const alpha = p.opacity * keyed(l.opacity, t);
              if (alpha <= 0) return null;
              return (
                <AbsoluteFill
                  key={i}
                  style={{
                    zIndex: l.z ?? (l.type === 'stars' ? 40 : i),
                    transform: `translate(${p.x}px, ${p.y}px) scale(${p.scale})`,
                    opacity: alpha,
                    filter: p.blur > 0.3 ? `blur(${p.blur.toFixed(2)}px)` : undefined,
                    pointerEvents: 'none',
                  }}
                >
                  {view}
                </AbsoluteFill>
              );
            })}
          </CameraContext.Provider>
        </AbsoluteFill>
        {!contentOnly && dark && scene.dust !== false && <Dust seed={seedNum} />}
        {words.map((w, i) => (
          <KineticWord key={i} word={w} index={i} sceneFrames={total} />
        ))}
        {!contentOnly && scene.prompt && <PromptBar {...scene.prompt} />}
      </AbsoluteFill>
    </RGBSplit>
  );

  if (contentOnly) return content;
  if (prev && scene.transition?.startsWith('pan-')) {
    return (
      <Pan prev={prev} dir={scene.transition.slice(4)} frames={scene.pushFrames}>
        {content}
      </Pan>
    );
  }
  return (
    <AbsoluteFill>
      {scene.transition === 'whip' ? <WhipIn>{content}</WhipIn> : content}
      {prev && scene.transition === 'fade' && <FadeOut prev={prev} frames={scene.pushFrames} />}
      {scene.transition === 'tear' && <TearReveal color={scene.tearColor} />}
      {scene.transition === 'rgb' && <Flash />}
    </AbsoluteFill>
  );
};
