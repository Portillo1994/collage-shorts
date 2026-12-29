import {Easing, interpolate, spring} from 'remotion';
import type {Enter} from '../types';

export const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/** Transform + opacidad + máscara de entrada para un elemento. f = frame relativo a su entrada. */
/** Tamaño de las notas de máquina (1.3 = 30 % más grande que el original, legible en el teléfono). */
export const NOTE_K = 1.3;
export const noteHeight = (title: boolean, lines: number) => Math.round((60 + (title ? 80 : 0) + lines * 62) * NOTE_K);

export function enterStyle(enter: Enter | undefined, f: number, fps: number, opt: {dur?: number; from?: number} = {}) {
  const s = spring({frame: f, fps, config: {damping: 11, stiffness: 140, mass: 0.7}});
  const sSoft = spring({frame: f, fps, config: {damping: 18, stiffness: 90}});
  const visible = f >= 0 ? 1 : 0;
  switch (enter ?? 'pop') {
    case 'none':
      return {transform: '', opacity: visible, clip: undefined as string | undefined};
    case 'fade':
      return {transform: '', opacity: interpolate(f, [0, 10], [0, 1], clamp), clip: undefined};
    case 'pop':
      return {transform: `scale(${s})`, opacity: visible, clip: undefined};
    case 'snap': {
      const s4 = interpolate(f, [0, 1, 2, 3, 5], [0.45, 0.86, 1.08, 1.04, 1], clamp);
      return {transform: `scale(${s4})`, opacity: visible, clip: undefined};
    }
    case 'punch':
      return {transform: `scale(${interpolate(f, [0, 4], [1.2, 1], {...clamp, easing: Easing.out(Easing.quad)})})`, opacity: visible, clip: undefined};
    case 'drop':
      return {transform: `translateY(${interpolate(s, [0, 1], [-1400, 0])}px)`, opacity: visible, clip: undefined};
    case 'slide-up':
      return {transform: `translateY(${interpolate(sSoft, [0, 1], [900, 0])}px)`, opacity: visible, clip: undefined};
    case 'slide-down':
      return {transform: `translateY(${interpolate(sSoft, [0, 1], [-900, 0])}px)`, opacity: visible, clip: undefined};
    case 'slide-left':
      return {transform: `translateX(${interpolate(sSoft, [0, 1], [1200, 0])}px)`, opacity: visible, clip: undefined};
    case 'slide-right':
      return {transform: `translateX(${interpolate(sSoft, [0, 1], [-1200, 0])}px)`, opacity: visible, clip: undefined};
    case 'settle': {
      // cae suave desde un poco más grande y arriba, sin rebote
      const p = interpolate(f, [0, 14], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
      return {
        transform: `translateY(${(1 - p) * -70}px) scale(${1 + (1 - p) * 0.12})`,
        opacity: interpolate(f, [0, 4], [0, 1], clamp),
        clip: undefined,
      };
    }
    case 'land': {
      // visible desde el frame 0: baja un poco y se asienta (para abrir escena sin cuadro vacío)
      const p = interpolate(f, [0, 9], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
      return {transform: `translateY(${(1 - p) * -28}px) scale(${1 + (1 - p) * 0.06})`, opacity: 1, clip: undefined};
    }
    case 'stamp': {
      const p = interpolate(f, [0, 5], [0, 1], {...clamp, easing: Easing.in(Easing.quad)});
      const shake = f >= 5 && f < 11 ? Math.sin(f * 3) * (11 - f) * 0.6 : 0;
      return {
        transform: `translate(${shake}px, ${-shake * 0.5}px) scale(${2.2 - 1.2 * p})`,
        opacity: interpolate(f, [0, 2], [0, 1], clamp),
        clip: undefined,
      };
    }
    case 'glide-up':
    case 'glide-down':
    case 'glide-left':
    case 'glide-right': {
      const from = opt.from ?? 0;
      const p = from + (1 - from) * interpolate(f, [0, opt.dur ?? 16], [0, 1], {...clamp, easing: Easing.bezier(0.22, 1, 0.36, 1)});
      const k = 1 - p;
      const dir = (enter as string).slice(6);
      const dx = dir === 'left' ? 1250 : dir === 'right' ? -1250 : 0;
      const dy = dir === 'up' ? 1500 : dir === 'down' ? -1500 : 0;
      const rot = (dir === 'left' || dir === 'down' ? 1 : -1) * 6;
      return {transform: `translate(${dx * k}px, ${dy * k}px) rotate(${rot * k}deg)`, opacity: visible, clip: undefined};
    }
    case 'rise': {
      const p = interpolate(f, [0, 22], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
      return {
        transform: `translateY(${(1 - p) * 120}px)`,
        opacity: visible,
        clip: p >= 1 ? undefined : `inset(${(1 - p) * 100}% 0 0 0)`,
      };
    }
    default:
      return {transform: '', opacity: visible, clip: undefined};
  }
}

/** Salida rápida: escala hacia 0. */
export function exitScale(f: number) {
  return interpolate(f, [0, 8], [1, 0], {...clamp, easing: Easing.in(Easing.back(2))});
}

/** Balanceo continuo, distinto para cada elemento según la semilla. */
export function swayDeg(frame: number, amp: number, seed = 0) {
  return Math.sin(frame / 18 + seed * 1.7) * amp + Math.sin(frame / 7.3 + seed) * amp * 0.25;
}

/** Movimiento "stop motion": redondea a cada 2 frames para que se sienta hecho a mano. */
export const onTwos = (frame: number) => Math.floor(frame / 2) * 2;
