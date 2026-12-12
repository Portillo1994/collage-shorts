import React from 'react';
import {spring, useCurrentFrame, useVideoConfig} from 'remotion';
import type {CaptionWord, Scene} from '../types';
import {sceneSeconds} from '../lib/resolve';
import {W, fonts} from '../theme';

/** Reparte las palabras de la narración en el tiempo de la escena (más peso a palabras largas y pausas). */
export function timeWords(scene: Scene): CaptionWord[] {
  if (scene.captionWords?.length) return scene.captionWords;
  const text = scene.narration?.trim();
  if (!text) return [];
  const words = text.split(/\s+/);
  const dur = sceneSeconds(scene);
  const start = scene.voice ? 0.1 : 0.15;
  const end = scene.voice ? dur - (scene.voicePad ?? 0.35) : dur - 0.25;
  const weight = (w: string) => w.replace(/[^\p{L}\p{N}]/gu, '').length + 2 + (/[.,;:?!…]$/.test(w) ? 4 : 0);
  const total = words.reduce((a, w) => a + weight(w), 0);
  let t = start;
  return words.map((w) => {
    const d = ((end - start) * weight(w)) / total;
    const cw = {word: w, start: t, end: t + d};
    t += d;
    return cw;
  });
}

/** Agrupa en bloques cortos (máx. 3 palabras / 16 letras), cortando en signos de puntuación. */
function chunk(words: CaptionWord[]) {
  const out: CaptionWord[][] = [];
  let cur: CaptionWord[] = [];
  for (const w of words) {
    const len = cur.reduce((a, c) => a + c.word.length + 1, 0) + w.word.length;
    if (cur.length && (cur.length >= 3 || len > 16)) {
      out.push(cur);
      cur = [];
    }
    cur.push(w);
    if (/[.,;:?!…]$/.test(w.word)) {
      out.push(cur);
      cur = [];
    }
  }
  if (cur.length) out.push(cur);
  return out;
}

export const Captions: React.FC<{scene: Scene; y?: number; size?: number; highlight?: string}> = ({
  scene,
  y = 1330,
  size = 66,
  highlight = '#f2b84b',
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const chunks = chunk(timeWords(scene));
  if (!chunks.length) return null;
  let idx = -1;
  for (let i = 0; i < chunks.length; i++) if (chunks[i][0].start <= t) idx = i;
  if (idx < 0) return null;
  const c = chunks[idx];
  const last = c[c.length - 1];
  if (idx === chunks.length - 1 && t > last.end + 0.4) return null;
  const pop = spring({frame: frame - Math.round(c[0].start * fps), fps, config: {damping: 13, stiffness: 260, mass: 0.5}});

  return (
    <div
      style={{
        position: 'absolute',
        left: W / 2 - 60, // un poco a la izquierda: a la derecha están los botones de la app
        top: y,
        transform: `translate(-50%, -50%) scale(${0.7 + 0.3 * pop})`,
        zIndex: 1900,
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        gap: '6px 14px',
        width: 860,
        fontFamily: fonts.extended,
        fontWeight: 800,
        fontSize: size,
        lineHeight: 1.15,
        textTransform: 'uppercase',
      }}
    >
      {c.map((w, i) => {
        const active = t >= w.start && t < w.end + 0.05;
        return (
          <span
            key={i}
            style={{
              padding: '2px 12px',
              borderRadius: 10,
              background: active ? highlight : 'transparent',
              color: active ? '#16130f' : '#fbf8f1',
              WebkitTextStroke: active ? undefined : '3px #16130f',
              paintOrder: 'stroke fill',
              textShadow: active ? undefined : '0 5px 0 rgba(0,0,0,0.35)',
              transform: active ? 'rotate(-2deg) scale(1.06)' : undefined,
              boxShadow: active ? '0 6px 0 rgba(0,0,0,0.3)' : undefined,
            }}
          >
            {w.word}
          </span>
        );
      })}
    </div>
  );
};
