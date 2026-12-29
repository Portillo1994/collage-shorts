import React from 'react';
import {AbsoluteFill, Easing, Freeze, Sequence, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import type {Layer, Scene} from './types';
import {SceneBackground} from './components/Textures';
import {LayerView} from './components/Layers';
import {KineticWord} from './components/Words';
import {BeatContext} from './lib/beat';
import {CameraContext, SkyShift, aim, backdropAt, cameraAt, cutBetween, keyed, layerXY, planeAt, type Cam} from './lib/camera';
import {withHands} from './lib/manos';
import {sceneSeconds} from './lib/resolve';
import {Flash, PromptBar, RGBSplit, TearReveal, WhipIn} from './components/Effects';
import {CAM_EASE, geoPose, kickAt, starOffset, tripAt, type World} from './lib/moves';
import {SpaceGlow, SpaceStars} from './components/Neon';
import {SceneLight} from './components/Primer';
import {neon} from './theme';
import {Dust} from './components/Dust';
import {Cosmos} from './components/Cosmos';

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

const poseCss = (c: Cam) => `scale(${c.scale}) rotate(${c.rotate}deg) translate(${c.x}px, ${c.y}px)`;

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

export const SceneView: React.FC<{scene: Scene; prev?: Scene; contentOnly?: boolean; world?: World}> = ({scene, prev, contentOnly, world}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const total = Math.round(sceneSeconds(scene) * fps);
  const t = frame / fps;
  const cam = cameraAt(scene, t, total / fps);
  // escena con cámara libre: movimientos con nombre o planos con profundidad
  const free = !!(cam.depth || scene.camera?.moves || scene.camera?.start || scene.camera?.shots);
  const back = backdropAt(cam, 1.12, scene.bg?.type === 'night');

  const layers = withHands(scene, t);
  const words = scene.words ?? [];
  const seedNum = [...scene.id].reduce((s, c) => s + c.charCodeAt(0), 0) % 97;
  const hh = handheldAt(t, scene.handheld ?? 0, seedNum);
  // profundidad de campo: al acercarse, el escritorio se desenfoca (compensado por la escala)
  const zoomDof = Math.min(1, Math.max(0, (cam.scale - 1.2) / 1.0));
  const bgBlur = (zoomDof * 7) / cam.scale;
  const dark = scene.bg?.type === 'desk' && scene.bg.tone === 'dark';

  const kick = kickAt(scene, frame, fps);
  const hand = `translate(${hh.x + kick.x + cam.shake.x}px, ${hh.y + kick.y + cam.shake.y}px) rotate(${hh.r + cam.shake.r}deg) scale(${kick.scale})`;
  const camTransform = `${hand} ${poseCss(cam)}`;

  // viaje sin corte desde la escena anterior (travel-*, zoom-*)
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

  // barrido: si el encuadre cruza muy rápido la pantalla, se borronea en esa dirección
  const was = free && !cutBetween(scene, t - 1 / fps, t) ? cameraAt(scene, Math.max(0, t - 1 / fps), total / fps) : cam;
  const smear = (v: number) => Math.min(38, Math.max(0, Math.abs(v) * cam.scale - 45) * 0.28);
  const sx = smear(cam.x - was.x);
  const sy = smear(cam.y - was.y);
  const smearId = `barrido-${scene.id.replace(/[^\w-]/g, '')}`;

  /** punto del lienzo (o capa) → pantalla, para la luz de la escena */
  const toScreen = (at?: [number, number] | string) => {
    if (at === undefined) return {x: 540, y: 960, k: 1};
    const l = typeof at === 'string' ? layers.find((o) => o.id === at) : undefined;
    if (typeof at === 'string' && !l) throw new Error(`Luz en la escena «${scene.id}»: no hay ninguna capa con id "${at}".`);
    let [x, y] = l ? aim(l, t) : (at as [number, number]);
    if (l && cam.depth) {
      const p = planeAt(cam, l.depth ?? 0);
      x = 540 + (x - 540) * p.scale + p.x;
      y = 960 + (y - 960) * p.scale + p.y;
    }
    const a = (cam.rotate * Math.PI) / 180;
    const [dx, dy] = [x - 540 + cam.x, y - 960 + cam.y];
    return {x: 540 + cam.scale * (dx * Math.cos(a) - dy * Math.sin(a)), y: 960 + cam.scale * (dx * Math.sin(a) + dy * Math.cos(a)), k: cam.scale};
  };

  const content = (
    <RGBSplit at={contentOnly ? undefined : scene.rgbAt} id={scene.id}>
      {sx + sy > 0.5 && (
        <svg width={0} height={0} style={{position: 'absolute'}}>
          <filter id={smearId} x="0" y="0" width="1" height="1">
            <feGaussianBlur stdDeviation={`${sx.toFixed(1)} ${sy.toFixed(1)}`} edgeMode="duplicate" />
          </filter>
        </svg>
      )}
      <AbsoluteFill style={{overflow: contentOnly && scene.bg?.type === 'space' ? 'visible' : 'hidden', filter: sx + sy > 0.5 ? `url(#${smearId})` : undefined}}>
        {!contentOnly && scene.bg?.type === 'cosmos' && <Cosmos bg={scene.bg} dur={total / fps} />}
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
        {!contentOnly && !space && free && (
          <AbsoluteFill style={{transform: hand, opacity: trip ? trip.e : 1}}>
            <AbsoluteFill style={{transform: back.transform, filter: back.blur > 0.3 ? `blur(${back.blur.toFixed(2)}px)` : undefined}}>
              <AbsoluteFill style={{transform: 'scale(1.12)'}}>
                <SkyShift.Provider value={back.shift / 1.12}>
                  <SceneBackground bg={scene.bg} seed={scene.id} />
                </SkyShift.Provider>
              </AbsoluteFill>
            </AbsoluteFill>
          </AbsoluteFill>
        )}
        {!contentOnly && !space && !free && (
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
              {layers.map((l, i) => {
                const [x, y] = l.path ? layerXY(l, t) : [l.x, l.y];
                const view = <LayerView key={i} layer={l.path ? ({...l, x, y} as Layer) : l} index={i} sceneSeed={scene.id} />;
                if (!cam.depth) return view;
                const p = planeAt(cam, l.depth ?? 0);
                const alpha = p.opacity * keyed(Array.isArray(l.opacity) ? l.opacity : undefined, t);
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
            </BeatContext.Provider>
          </AbsoluteFill>
        </AbsoluteFill>
        {!contentOnly && scene.light?.length && <SceneLight keys={scene.light} t={t} place={toScreen} fade={trip ? trip.e : 1} />}
        {!contentOnly && trip && prev?.light?.length && <SceneLight keys={prev.light} t={prevDur} place={() => ({x: 540, y: 960, k: 1})} fade={1 - trip.e} />}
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
