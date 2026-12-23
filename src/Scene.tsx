import React from 'react';
import {AbsoluteFill, Easing, Freeze, Sequence, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import type {Scene} from './types';
import {SceneBackground} from './components/Textures';
import {LayerView} from './components/Layers';
import {KineticWord} from './components/Words';
import {CameraContext, type Cam} from './lib/camera';
import {BeatContext} from './lib/beat';
import {sceneSeconds} from './lib/resolve';
import {Flash, PromptBar, RGBSplit, TearReveal, WhipIn} from './components/Effects';
import {CAM_EASE, geoPose, kickAt, starOffset, tripAt, type World} from './lib/moves';
import {SpaceGlow, SpaceStars} from './components/Neon';
import {neon} from './theme';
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
        const u = (t - a.t) / Math.max(0.001, b.t - a.t);
        if (b.ease) return geoPose(a, b, CAM_EASE[b.ease](u));
        const e = ease(u);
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

const poseCss = (c: Cam) => `scale(${c.scale}) rotate(${c.rotate}deg) translate(${c.x}px, ${c.y}px)`;

export const SceneView: React.FC<{scene: Scene; prev?: Scene; contentOnly?: boolean; world?: World}> = ({scene, prev, contentOnly, world}) => {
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

  const kick = kickAt(scene, frame, fps);
  const hand = `translate(${hh.x + kick.x}px, ${hh.y + kick.y}px) rotate(${hh.r}deg) scale(${kick.scale})`;
  const camTransform = `${hand} ${poseCss(cam)}`;

  // viaje sin corte desde la escena anterior (travel-*, zoom-*)
  const t = frame / fps;
  const trip = prev && !contentOnly ? tripAt(scene, t) : null;
  const prevDur = prev ? sceneSeconds(prev) : 0;
  const prevFrames = Math.round(prevDur * fps);
  const space = scene.bg?.type === 'space' ? scene.bg : null;
  const prevSpace = prev?.bg?.type === 'space' ? prev.bg : null;
  // el cielo pasa del encuadre anterior al nuevo sin brincar
  const skyCam = trip && prev ? geoPose(cameraAt(prev, prevDur + t, prevDur), cam, trip.e) : cam;
  const w: World = world ?? {t0: 0, ox: 0, oy: 0};
  const zooming = trip && trip.kind !== 'travel';
  const inward = trip?.kind === 'zoom-in';
  const pushDir = prev && scene.transition?.startsWith('push-') ? scene.transition.slice(5) : null;

  const content = (
    <RGBSplit at={contentOnly ? undefined : scene.rgbAt} id={scene.id}>
      <AbsoluteFill style={{overflow: contentOnly && scene.bg?.type === 'space' ? 'visible' : 'hidden'}}>
        {!contentOnly && space && (
          <AbsoluteFill style={{background: `linear-gradient(${neon.night}, #14131f)`}}>
            {trip && prev && !prevSpace && (
              <AbsoluteFill style={{opacity: 1 - trip.e}}>
                <SceneBackground bg={prev.bg} seed={prev.id} />
              </AbsoluteFill>
            )}
            {trip && prevSpace && <SpaceGlow glow={prevSpace.glow} glowY={prevSpace.glowY} shift={trip.dPrev} opacity={1 - trip.e} />}
            <SpaceGlow glow={space.glow} glowY={space.glowY} shift={trip?.dNext} opacity={trip ? trip.e : 1} />
            {zooming && (
              <AbsoluteFill style={{transform: `${hand} ${poseCss(skyCam)} scale(${1.12 * Math.pow(inward ? 2.2 : 0.55, trip.e)})`, opacity: 1 - trip.e}}>
                <SpaceStars t={w.t0 + t} offset={starOffset(w, null)} />
              </AbsoluteFill>
            )}
            <AbsoluteFill
              style={{
                transform: `${hand} ${poseCss(skyCam)} scale(${1.12 * (zooming ? Math.pow(inward ? 0.55 : 2.2, 1 - trip.e) : 1)})`,
                opacity: zooming ? trip.e : 1,
              }}
            >
              <SpaceStars t={w.t0 + t} offset={starOffset(w, trip)} />
            </AbsoluteFill>
          </AbsoluteFill>
        )}
        {!contentOnly && !space && trip && prev && (
          <AbsoluteFill>
            <SceneBackground bg={prev.bg} seed={prev.id} />
          </AbsoluteFill>
        )}
        {!contentOnly && !space && (
          <AbsoluteFill style={{transform: camTransform, transformOrigin: '50% 50%', opacity: trip ? trip.e : 1}}>
            <AbsoluteFill style={{transform: 'scale(1.12)', filter: bgBlur > 0.2 ? `blur(${bgBlur.toFixed(2)}px)` : undefined}}>
              <SceneBackground bg={scene.bg} seed={scene.id} />
            </AbsoluteFill>
          </AbsoluteFill>
        )}
        {pushDir && prev && <PushOut prev={prev} dir={pushDir} frames={scene.pushFrames} />}
        {/* la escena anterior sigue viva mientras la cámara se va; en zoom-out va encima (es la de adentro) */}
        {trip && prev && (
          <AbsoluteFill style={{transform: trip.prev, transformOrigin: trip.origin, opacity: trip.prevOpacity, zIndex: trip.kind === 'zoom-out' ? 2 : 0}}>
            <Sequence from={-prevFrames} layout="none">
              <SceneView scene={prev} contentOnly />
            </Sequence>
          </AbsoluteFill>
        )}
        <AbsoluteFill style={trip ? {transform: trip.next, transformOrigin: trip.origin, opacity: trip.nextOpacity, zIndex: 1} : undefined}>
          <AbsoluteFill style={{transform: camTransform, transformOrigin: '50% 50%'}}>
            <BeatContext.Provider value={scene.beat}>
            <CameraContext.Provider value={cam}>
              {layers.map((l, i) => (
                <LayerView key={i} layer={l} index={i} sceneSeed={scene.id} />
              ))}
            </CameraContext.Provider>
            </BeatContext.Provider>
          </AbsoluteFill>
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
  return (
    <AbsoluteFill>
      {scene.transition === 'whip' ? <WhipIn>{content}</WhipIn> : content}
      {scene.transition === 'tear' && <TearReveal color={scene.tearColor} />}
      {scene.transition === 'rgb' && <Flash />}
    </AbsoluteFill>
  );
};
