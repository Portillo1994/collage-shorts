import React from 'react';
import {Composition, type CalculateMetadataFunction} from 'remotion';
import {CollageShort} from './CollageShort';
import {DEFAULT_FPS, resolveVideo, totalFrames} from './lib/resolve';
import {H, W} from './theme';
import type {Video, VideoVuelo} from './types';
import {videos, vuelos} from '../videos';
import {Vuelo} from './vuelo/Vuelo';

type Props = Record<string, unknown>;
const Comp = CollageShort as unknown as React.FC<Props>;

const CompVuelo = Vuelo as unknown as React.FC<Props>;
const metadataVuelo: CalculateMetadataFunction<Props> = ({props}) => {
  const v = props as unknown as VideoVuelo;
  return {durationInFrames: Math.round(v.duration * v.fps), fps: v.fps};
};

/** Lee la duración de las voces y ajusta la duración de cada escena y del video. */
const metadata: CalculateMetadataFunction<Props> = async ({props}) => {
  const v = await resolveVideo(props as unknown as Video);
  return {
    durationInFrames: Math.max(1, totalFrames(v)),
    fps: v.fps ?? DEFAULT_FPS,
    props: v as unknown as Props,
  };
};

/**
 * Cada JSON registrado en videos/index.ts aparece como composición en el Studio.
 * Para renderizar cualquier JSON sin registrarlo: npm run render -- videos/mi-video.json
 */
export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="CollageShort"
      component={Comp}
      width={W}
      height={H}
      fps={DEFAULT_FPS}
      durationInFrames={90}
      defaultProps={videos[0].video as unknown as Props}
      calculateMetadata={metadata}
    />
    {videos.map(({id, video}) => (
      <Composition
        key={id}
        id={id}
        component={Comp}
        width={W}
        height={H}
        fps={DEFAULT_FPS}
        durationInFrames={90}
        defaultProps={video as unknown as Props}
        calculateMetadata={metadata}
      />
    ))}
    {[{id: 'Vuelo', video: vuelos[0].video}, ...vuelos].map(({id, video}) => (
      <Composition
        key={id}
        id={id}
        component={CompVuelo}
        width={W}
        height={H}
        fps={DEFAULT_FPS}
        durationInFrames={90}
        defaultProps={video as unknown as Props}
        calculateMetadata={metadataVuelo}
      />
    ))}
  </>
);
