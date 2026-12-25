import {parseMedia} from '@remotion/media-parser';
import {staticFile} from 'remotion';
import type {Scene, Video} from '../types';

export const DEFAULT_FPS = 30;
const FALLBACK = 3;

/** Duración final de una escena en segundos (ya resuelta). */
export const sceneSeconds = (s: Scene) => s.duration ?? FALLBACK;

export const totalFrames = (v: Video) => {
  const fps = v.fps ?? DEFAULT_FPS;
  return v.scenes.reduce((a, s) => a + Math.round(sceneSeconds(s) * fps), 0);
};

/**
 * Lee la duración de cada audio de voz y completa las duraciones que falten,
 * para que cada escena dure exactamente lo que su narración.
 */
export async function resolveVideo(v: Video): Promise<Video> {
  const scenes = await Promise.all(
    v.scenes.map(async (s) => {
      if (!s.voice) return s;
      try {
        const {durationInSeconds} = await parseMedia({
          src: staticFile(s.voice),
          fields: {durationInSeconds: true},
          acknowledgeRemotionLicense: true,
        });
        const need = (durationInSeconds ?? 0) + 0.1 + (s.voicePad ?? 0.35);
        return {...s, duration: Math.max(s.duration ?? 0, need)};
      } catch (e) {
        console.warn(`No pude leer ${s.voice}:`, e);
        return s;
      }
    }),
  );
  return {...v, scenes};
}
