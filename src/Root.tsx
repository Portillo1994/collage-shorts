import React from 'react';
import {Composition} from 'remotion';
import {CollageShort, DEFAULT_FPS, totalFrames} from './CollageShort';
import {H, W} from './theme';
import type {Video} from './types';
import {videos} from '../videos';

/**
 * Cada JSON registrado en videos/index.ts aparece como composición en el Studio.
 * Para renderizar cualquier JSON sin registrarlo: npm run render -- videos/mi-video.json
 */
export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="CollageShort"
      component={CollageShort as unknown as React.FC<Record<string, unknown>>}
      width={W}
      height={H}
      fps={DEFAULT_FPS}
      durationInFrames={totalFrames(videos[0].video)}
      defaultProps={videos[0].video as unknown as Record<string, unknown>}
      calculateMetadata={({props}) => {
        const v = props as unknown as Video;
        return {durationInFrames: totalFrames(v), fps: v.fps ?? DEFAULT_FPS};
      }}
    />
    {videos.map(({id, video}) => (
      <Composition
        key={id}
        id={id}
        component={CollageShort as unknown as React.FC<Record<string, unknown>>}
        width={W}
        height={H}
        fps={video.fps ?? DEFAULT_FPS}
        durationInFrames={totalFrames(video)}
        defaultProps={video as unknown as Record<string, unknown>}
      />
    ))}
  </>
);
