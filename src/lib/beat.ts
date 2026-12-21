import {createContext, useContext} from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';

/**
 * Golpes del track (segundos absolutos del video) y el segundo en que empieza la escena actual.
 * `kicks` = bombos fuertes; `soft` = golpes suaves (p. ej. la tambora de la intro), laten al 40 %.
 */
export interface BeatInfo {
  kicks: number[];
  soft: number[];
  start: number;
}
export const BeatContext = createContext<BeatInfo>({kicks: [], soft: [], start: 0});

/** Último golpe <= t (búsqueda binaria); -Infinity si no hay. */
function lastBefore(list: number[], t: number) {
  let lo = 0;
  let hi = list.length - 1;
  let best = -Infinity;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (list[mid] <= t) {
      best = list[mid];
      lo = mid + 1;
    } else hi = mid - 1;
  }
  return best;
}

/** Envolvente del golpe en el segundo `t` del video: 1 justo en el golpe y cae en ~0.12 s. */
export function beatEnvelope(b: BeatInfo, t: number, decay = 0.12) {
  const k = t - lastBefore(b.kicks, t);
  const s = t - lastBefore(b.soft, t);
  const ek = k >= 0 && k < 1 ? Math.exp(-k / decay) : 0;
  const es = s >= 0 && s < 1 ? 0.4 * Math.exp(-s / decay) : 0;
  return Math.max(ek, es);
}

/** Envolvente del golpe en el cuadro actual de la escena. */
export function useBeat(decay?: number) {
  const b = useContext(BeatContext);
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (!b.kicks.length && !b.soft.length) return 0;
  return beatEnvelope(b, b.start + frame / fps, decay);
}
