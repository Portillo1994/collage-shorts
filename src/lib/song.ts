import {createContext, useContext} from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';

/** Reloj de la canción: cuadro en que empieza la escena y BPM del video, para que todo caiga en el beat. */
export const SongContext = createContext<{from: number; bpm: number}>({from: 0, bpm: 120});

export function useSong() {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {from, bpm} = useContext(SongContext);
  const t = (from + frame) / fps;
  const beat = 60 / bpm;
  return {t, local: frame / fps, frame, fps, bpm, beat, b: t / beat, lb: frame / fps / beat};
}

/**
 * Golpe que decae: vale 1 en cada subdivisión del beat (sub 1 = negras, 2 = corcheas, 4 = semicorcheas),
 * desplazado `offset` (fracción de la subdivisión) y cae `decay` por beat.
 */
export function hitEnv(b: number, sub = 1, offset = 0, decay = 8) {
  const x = b * sub - offset;
  const p = x - Math.floor(x);
  return Math.exp((-p / sub) * decay);
}

/** Rebote de público: abajo en el beat, arriba a medio beat. */
export function bounce(b: number, phase = 0) {
  const x = b + phase;
  const p = x - Math.floor(x);
  return Math.sin(Math.PI * p) ** 2;
}
