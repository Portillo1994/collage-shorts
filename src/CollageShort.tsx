import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useVideoConfig} from 'remotion';
import type {Video} from './types';
import {SceneView} from './Scene';
import {Grain, Vignette} from './components/Textures';
import {UIFrame} from './components/UIOverlay';

export const DEFAULT_FPS = 30;

export const totalFrames = (v: Video) => {
  const fps = v.fps ?? DEFAULT_FPS;
  return v.scenes.reduce((a, s) => a + Math.round(s.duration * fps), 0);
};

export const CollageShort: React.FC<Video> = (video) => {
  const {fps} = useVideoConfig();
  let cursor = 0;
  const seqs = video.scenes.map((scene) => {
    const dur = Math.round(scene.duration * fps);
    const from = cursor;
    cursor += dur;
    return (
      <Sequence key={scene.id} from={from} durationInFrames={dur} name={scene.id}>
        <SceneView scene={scene} />
      </Sequence>
    );
  });

  const body = (
    <AbsoluteFill style={{background: '#111'}}>
      {seqs}
      <Vignette />
      <Grain opacity={video.grain ?? 0.16} />
    </AbsoluteFill>
  );

  return (
    <AbsoluteFill>
      {video.ui ? <UIFrame video={video}>{body}</UIFrame> : body}
      {video.voiceover && <Audio src={staticFile(video.voiceover)} />}
      {video.music && <Audio src={staticFile(video.music)} volume={video.musicVolume ?? 0.25} />}
    </AbsoluteFill>
  );
};
