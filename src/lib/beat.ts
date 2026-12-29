import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';

/** Pulso del video: bpm y segundo global en que empieza la escena. Lo pone CollageShort cuando el JSON trae `bpm`. */
export interface Beat {
  bpm: number;
  t0: number;
  /** tiempos (del video) entre los que no hay bombo: nada pega ni salta */
  rests?: Array<[number, number]>;
}
export const BeatContext = React.createContext<Beat | undefined>(undefined);

/** b = tiempo musical con decimales; hit = 1 justo en el golpe y cae a 0 antes del siguiente. */
export function useBeat(fallback = 120) {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const ctx = React.useContext(BeatContext);
  const b = (((ctx?.t0 ?? 0) + frame / fps) * (ctx?.bpm ?? fallback)) / 60;
  const rest = !!ctx?.rests?.some(([a, z]) => b >= a - 0.02 && b < z - 0.02);
  const u = b - Math.floor(b);
  return {b, n: Math.floor(b), u, rest, hit: rest ? 0 : Math.exp(-u * 4.2)};
}
