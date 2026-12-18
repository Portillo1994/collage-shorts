import {createContext, useContext} from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';

/** Punto del mapa de tempo: en el segundo `t` la canción va a `bpm` (entre puntos, el tempo cambia en línea recta). */
export type TempoPoint = {t: number; bpm: number};

/** Reloj de la canción: cuadro en que empieza la escena, BPM del video y, si cambia, su mapa de tempo. */
export const SongContext = createContext<{from: number; bpm: number; tempo?: TempoPoint[]}>({from: 0, bpm: 120});

/** Tempo en el segundo t. */
export function bpmAt(t: number, bpm: number, tempo?: TempoPoint[]) {
  if (!tempo?.length) return bpm;
  if (t <= tempo[0].t) return tempo[0].bpm;
  for (let i = 0; i < tempo.length - 1; i++) {
    const a = tempo[i];
    const b = tempo[i + 1];
    if (t <= b.t) return a.bpm + ((b.bpm - a.bpm) * (t - a.t)) / Math.max(1e-6, b.t - a.t);
  }
  return tempo[tempo.length - 1].bpm;
}

/** Beats transcurridos desde el inicio de la canción hasta el segundo t (integra el mapa de tempo). */
export function beatsAt(t: number, bpm: number, tempo?: TempoPoint[]) {
  if (!tempo?.length) return (t * bpm) / 60;
  const pts = [{t: 0, bpm: tempo[0].bpm}, ...tempo.filter((p) => p.t > 0)];
  let beats = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const nextT = i + 1 < pts.length ? pts[i + 1].t : Infinity;
    if (t <= a.t) break;
    const end = Math.min(t, nextT);
    const endBpm = bpmAt(end, bpm, tempo);
    beats += ((end - a.t) * (a.bpm + endBpm)) / 2 / 60;
  }
  return beats;
}

export function useSong() {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {from, bpm: base, tempo} = useContext(SongContext);
  const t = (from + frame) / fps;
  const local = frame / fps;
  const bpm = bpmAt(t, base, tempo);
  const b = beatsAt(t, base, tempo);
  return {t, local, frame, fps, bpm, beat: 60 / bpm, b, lb: b - beatsAt(t - local, base, tempo)};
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
