import React from 'react';
import {AbsoluteFill, Audio, Sequence, interpolate, staticFile, useVideoConfig} from 'remotion';
import type {Video} from './types';
import {SceneView} from './Scene';
import {Grain, Vignette} from './components/Textures';
import {Captions, CleanCaptions, PhraseCaptions, TitleCaptions, WordCaptions} from './components/Captions';
import {SafeZone} from './components/SafeZone';
import {SceneSfx} from './components/Sfx';
import {sceneSeconds} from './lib/resolve';
import {TitleScrim} from './components/Neon';
import {Watermark} from './components/Cover';
import {worlds} from './lib/moves';

export {DEFAULT_FPS, totalFrames} from './lib/resolve';

export const CollageShort: React.FC<Video> = (video) => {
  const {fps} = useVideoConfig();
  const cap = video.captions ? (typeof video.captions === 'object' ? video.captions : {}) : null;
  const hasVoice = !!video.voiceover || video.scenes.some((s) => s.voice);
  // el pulso viaja dentro de cada escena para que también lo tenga la anterior mientras sale
  let clock = 0;
  const scenes = video.scenes.map((s) => {
    const t0 = clock;
    clock += Math.round(sceneSeconds(s) * fps) / fps;
    return video.bpm ? {...s, beat: {bpm: video.bpm, t0, rests: video.beatRests}} : s;
  });
  const world = worlds(scenes);
  let cursor = 0;
  const seqs = scenes.map((scene, i) => {
    const dur = Math.round(sceneSeconds(scene) * fps);
    const from = cursor;
    cursor += dur;
    return (
      <Sequence key={scene.id} from={from} durationInFrames={dur} name={scene.id}>
        <SceneView scene={scene} prev={scenes[i - 1]} world={world[i]} />
        {cap?.mode === 'title' && <TitleScrim />}
        {cap && (cap.mode === 'clean' ? <CleanCaptions scene={scene} y={cap.y} size={cap.size} shadow={cap.shadow} snug={cap.snug} highlight={cap.highlight} /> : cap.mode === 'title' ? <TitleCaptions scene={scene} y={cap.y} size={cap.size} highlight={cap.highlight} /> : cap.mode === 'words' ? <WordCaptions scene={scene} size={cap.size} highlight={cap.highlight} /> : cap.mode === 'phrase' ? <PhraseCaptions theme={cap.theme} balance={cap.balance} scene={scene} y={cap.y} size={cap.size} highlight={cap.highlight} /> : <Captions scene={scene} y={cap.y} size={cap.size} highlight={cap.highlight} />)}
        {scene.voice && (
          <Sequence from={Math.round(0.1 * fps)} layout="none">
            <Audio src={staticFile(scene.voice)} />
          </Sequence>
        )}
        {video.sfx !== false && <SceneSfx scene={scene} fps={fps} volume={video.sfxVolume ?? 1} pack={video.sfxPack} dur={dur / fps} />}
      </Sequence>
    );
  });

  return (
    <AbsoluteFill style={{background: '#111'}}>
      {seqs}
      <Vignette />
      {(video.grain ?? 0.16) > 0 && <Grain opacity={video.grain ?? 0.16} />}
      {video.watermark && <Watermark {...video.watermark} />}
      {video.safeZone && <SafeZone />}
      {video.voiceover && <Audio src={staticFile(video.voiceover)} />}
      {video.music && (
        <Audio
          src={staticFile(video.music)}
          loop
          volume={(f) => {
            const base = video.musicVolume ?? (hasVoice ? 0.12 : 0.3);
            const k = video.musicKeys;
            if (!k?.length) return base;
            return base * interpolate(f / fps, k.map((p) => p.t), k.map((p) => p.v), {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
          }}
        />
      )}
    </AbsoluteFill>
  );
};
