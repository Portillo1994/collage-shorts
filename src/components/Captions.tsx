import React from 'react';
import {spring, useCurrentFrame, useVideoConfig} from 'remotion';
import type {CaptionWord, Scene} from '../types';
import {sceneSeconds} from '../lib/resolve';
import {W, fonts, neon, noche} from '../theme';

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

/** círculo dibujado a mano que encierra la palabra clave (viewBox 100×40) */
export const RING = 'M52,4 C80,2 99,10 97,21 C95,33 70,38 46,37 C20,36 2,30 3,19 C4,9 24,3 50,5 C62,6 70,8 74,10';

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

/* ------------------------------------------------------------------ modo "phrase" (estilo del canal) */

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9ñ]/g, '');

/**
 * Frases cortas (1–2 renglones): corta en punto siempre y en coma si ya hay 4+ palabras.
 * Lo que pase de 8 palabras se parte en trozos parejos (9 → 5 + 4), nunca deja una palabra sola.
 */
function phrases(words: CaptionWord[]) {
  const raw: CaptionWord[][] = [];
  let cur: CaptionWord[] = [];
  for (const w of words) {
    if (w.salto && cur.length) {
      raw.push(cur);
      cur = [];
    }
    cur.push(w);
    const end = /[.?!…]$/.test(w.word);
    const comma = /[,;:]$/.test(w.word);
    if (end || (comma && cur.length >= 4)) {
      raw.push(cur);
      cur = [];
    }
  }
  if (cur.length) raw.push(cur);
  const out: CaptionWord[][] = [];
  for (const p of raw) {
    const parts = Math.ceil(p.length / 8);
    const size = Math.ceil(p.length / parts);
    for (let i = 0; i < p.length; i += size) out.push(p.slice(i, i + size));
  }
  return out;
}

/**
 * Subtítulos del canal: arriba (15–25 % de la altura), la frase completa en una tira de papel;
 * cada palabra se ilumina al sonar y la palabra clave va en terracota con un círculo a mano.
 */
export const PhraseCaptions: React.FC<{scene: Scene; y?: number; size?: number; highlight?: string; theme?: 'papel' | 'noche'; balance?: boolean}> = ({
  scene,
  balance,
  y = 400,
  size = 58,
  theme = 'papel',
  highlight = theme === 'noche' ? noche.cempasuchil : '#A8452E',
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const ph = phrases(timeWords(scene));
  if (!ph.length) return null;
  let idx = -1;
  for (let i = 0; i < ph.length; i++) if (ph[i][0].start - 0.12 <= t) idx = i;
  if (idx < 0) return null;
  const cur = ph[idx];
  const keys = new Set((scene.captionKeywords ?? []).map(norm));
  // dos renglones parejos: sin una palabra sola abajo
  const long = cur.reduce((n, w) => n + w.word.length + 1, 0) * size * 0.46;
  const balanced = (balance ?? theme === 'noche') && long > (theme === 'noche' ? 890 : 800) ? Math.max(480, long * 0.62) : 900;
  // la primera frase ya está puesta en el cuadro 0
  const appear = idx === 0 && cur[0].start < 0.2 ? 1 : spring({frame: frame - Math.round((cur[0].start - 0.12) * fps), fps, config: {damping: 16, stiffness: 220}});

  return (
    <div
      style={{
        position: 'absolute',
        left: W / 2,
        top: y,
        transform: `translate(-50%, -50%) translateY(${(1 - appear) * 14}px)`,
        opacity: Math.min(1, (theme === 'noche' && idx > 0 ? 0.45 : 0) + appear * 1.4),
        zIndex: 1900,
        width: 940,
        display: 'flex',
        justifyContent: 'center',
      }}
    >
      {theme === 'noche' && (
        <div style={{position: 'absolute', inset: '-90px -140px', background: 'radial-gradient(closest-side, rgba(13,10,30,0.5), rgba(13,10,30,0.26) 55%, transparent)'}} />
      )}
      <div
        style={theme === 'noche' ? {position: 'relative', textShadow: '0 3px 14px #0d0a1e, 0 0 34px #0d0a1e'} : {
          position: 'relative',
          padding: '18px 34px 22px',
          background: '#f4ecd8',
          boxShadow: '0 10px 22px rgba(20,12,4,0.35)',
          clipPath: 'polygon(0 4%, 3% 0, 30% 3%, 60% 0, 97% 2%, 100% 0, 99% 50%, 100% 96%, 70% 100%, 40% 97%, 4% 100%, 1% 60%)',
        }}
      >
        <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: theme === 'noche' ? '4px 21px' : '4px 16px', maxWidth: balanced}}>
          {cur.map((w, i) => {
            const on = t >= w.start - 0.03;
            const isKey = keys.has(norm(w.word));
            const cf = frame - Math.round(w.start * fps);
            const draw = isKey ? Math.min(1, Math.max(0, cf / 8)) : 0;
            return (
              <span
                key={i}
                style={{
                  position: 'relative',
                  margin: theme === 'noche' && isKey ? '0 2px' : undefined,
                  fontFamily: fonts.playfair,
                  fontWeight: 700,
                  fontSize: size,
                  lineHeight: 1.18,
                  color: isKey && on ? highlight : theme === 'papel' ? '#2A241C' : on ? noche.hueso : noche.tenue,
                  opacity: on || theme === 'noche' ? 1 : 0.5,
                }}
              >
                {w.word}
                {isKey && draw > 0 && (
                  <svg
                    viewBox="0 0 100 40"
                    preserveAspectRatio="none"
                    style={{position: 'absolute', left: theme === 'noche' ? -15 : '-12%', top: '-8%', width: theme === 'noche' ? 'calc(100% + 30px)' : '124%', height: '116%', overflow: 'visible'}}
                  >
                    <path
                      d={RING}
                      fill="none"
                      stroke={highlight}
                      // el trazo sin escalar deja el círculo a medias en Chromium; en 'noche' se escala con la palabra
                      strokeWidth={theme === 'noche' ? 1.7 : 3}
                      strokeLinecap="round"
                      vectorEffect={theme === 'noche' ? undefined : 'non-scaling-stroke'}
                      pathLength={1}
                      strokeDasharray={1}
                      strokeDashoffset={1 - draw}
                    />
                  </svg>
                )}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ modo "words" (documental: dentro de la imagen) */

const FUNC = new Set(['de', 'del', 'la', 'las', 'el', 'los', 'a', 'al', 'y', 'que', 'en', 'sus', 'su', 'un', 'una', 'para', 'por', 'lo', 'ni', 'es', 'se']);

/** Bloques de 1–3 palabras: corta en puntuación, en pausas y sin dejar un artículo colgando al final. */
export function wordChunks(words: CaptionWord[]): CaptionWord[][] {
  const out: CaptionWord[][] = [];
  let cur: CaptionWord[] = [];
  words.forEach((w, i) => {
    const prev = words[i - 1];
    const brk = cur.length >= 3 || (prev && (/[.,;:?!…]$/.test(prev.word) || w.start - prev.end > 0.3));
    if (brk && cur.length) {
      let carry: CaptionWord[] = [];
      if (cur.length >= 3 && FUNC.has(norm(cur[cur.length - 1].word))) carry = [cur.pop() as CaptionWord];
      out.push(cur);
      cur = carry;
    }
    cur.push(w);
  });
  if (cur.length) out.push(cur);
  return out;
}

export const WordCaptions: React.FC<{scene: Scene; size?: number; highlight?: string}> = ({scene, size = 100, highlight = '#E3A857'}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const chunks = wordChunks(timeWords(scene));
  let idx = -1;
  for (let i = 0; i < chunks.length; i++) if (chunks[i][0].start - 0.06 <= t) idx = i;
  if (idx < 0) return null;
  const cur = chunks[idx];
  const last = cur[cur.length - 1];
  if (idx === chunks.length - 1 && t > last.end + 0.45) return null;
  const keys = new Set((scene.captionKeywords ?? []).map(norm));
  const [x, y] = scene.captionAt ?? [540, 1240];
  const box = scene.captionStyle === 'box';
  const cf = frame - Math.round((cur[0].start - 0.06) * fps);
  const pop = 1 + 0.06 * Math.max(0, 1 - cf / 5);
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        transform: `translate(-50%, -50%) scale(${pop})`,
        zIndex: 1900,
        width: 900,
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        alignItems: 'baseline',
        gap: box ? '10px 0' : '0 22px',
      }}
    >
      <div
        style={
          box
            ? {background: '#15110c', padding: '6px 22px 12px', boxShadow: '0 8px 18px rgba(0,0,0,0.4)', display: 'flex', gap: 18, flexWrap: 'wrap', justifyContent: 'center'}
            : {display: 'flex', gap: '0 22px', flexWrap: 'wrap', justifyContent: 'center'}
        }
      >
        {cur.map((w, i) => {
          const wf = frame - Math.round((w.start - 0.04) * fps);
          const on = Math.min(1, Math.max(0, wf / 3));
          const isKey = keys.has(norm(w.word));
          return (
            <span
              key={i}
              style={{
                fontFamily: fonts.fell,
                fontStyle: 'italic',
                fontSize: box ? size * 0.72 : size,
                lineHeight: 1.05,
                color: isKey ? highlight : '#F4EEDF',
                opacity: on,
                transform: `translateY(${(1 - on) * 12}px)`,
                display: 'inline-block',
                textShadow: box ? undefined : '0 3px 16px rgba(0,0,0,0.8), 0 0 3px rgba(0,0,0,0.7)',
              }}
            >
              {w.word}
            </span>
          );
        })}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ modo "title" (neon: ciencia y tecnología) */

/** Titulares de hasta 3 renglones: cierra en puntuación o al llenarse, sin dejar un artículo colgando. */
export function titlePages(words: CaptionWord[], keys = new Set<string>(), max = 36): CaptionWord[][] {
  if (words.some((w) => w.salto)) return words.reduce<CaptionWord[][]>((a, w) => (w.salto || !a.length ? [...a, [w]] : [...a.slice(0, -1), [...a[a.length - 1], w]]), []);
  const out: CaptionWord[][] = [];
  let cur: CaptionWord[] = [];
  const len = (a: CaptionWord[]) => a.reduce((s, w) => s + w.word.length + 1, 0);
  // lo que falta para el siguiente punto: si cabe, la coma no parte el titular
  const rest = (i: number) => {
    let n = 0;
    for (let k = i + 1; k < words.length; k++) {
      n += words[k].word.length + 1;
      if (/[.?!…:]$/.test(words[k].word)) break;
    }
    return n;
  };
  for (const [i, w] of words.entries()) {
    if (cur.length && len(cur) + w.word.length > max) {
      const carry: CaptionWord[] = [];
      // las palabras clave seguidas («dos millones») no se separan
      while (cur.length > 1 && keys.has(norm(w.word)) && keys.has(norm(cur[cur.length - 1].word))) carry.unshift(cur.pop() as CaptionWord);
      while (cur.length > 1 && (FUNC.has(norm(cur[cur.length - 1].word)) || norm(cur[cur.length - 1].word) === 'mas')) carry.unshift(cur.pop() as CaptionWord);
      out.push(cur);
      cur = carry;
    }
    cur.push(w);
    if (/[.?!…:]$/.test(w.word) || (/[,;]$/.test(w.word) && len(cur) > 14 && len(cur) + rest(i) > max + 1)) {
      out.push(cur);
      cur = [];
    }
  }
  if (cur.length) out.push(cur);
  // sin palabras huérfanas: un titular que se partió por largo le pasa palabras al siguiente
  for (let i = 1; i < out.length; i++) {
    const [a, b] = [out[i - 1], out[i]];
    if (/[.?!…:,;]$/.test(a[a.length - 1].word) || len(b) > 14) continue;
    while (a.length > 2 && (len(b) < 15 || FUNC.has(norm(a[a.length - 1].word)))) {
      if (keys.has(norm(a[a.length - 1].word))) break;
      b.unshift(a.pop() as CaptionWord);
    }
  }
  return out;
}

export const TitleCaptions: React.FC<{scene: Scene; y?: number; size?: number; highlight?: string}> = ({scene, y = 240, size = 78, highlight = neon.orange}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const keys = new Set((scene.captionKeywords ?? []).map(norm));
  const pages = titlePages(timeWords(scene), keys);
  let idx = -1;
  for (let i = 0; i < pages.length; i++) if (pages[i][0].start - 0.08 <= t) idx = i;
  if (idx < 0) return null;
  return (
    <div
      style={{
        position: 'absolute',
        left: 80,
        width: 920,
        top: y, // borde de arriba: el renglón 1 nunca se mueve
        zIndex: 1900,
        textAlign: 'center',
        textWrap: 'balance',
        fontFamily: fonts.wide,
        fontWeight: 900,
        fontStretch: '125%',
        fontSize: size,
        lineHeight: 1.08,
        letterSpacing: -size * 0.01,
        textTransform: 'uppercase',
      }}
    >
      {pages[idx].map((w, i) => {
        const p = Math.min(1, Math.max(0, (frame - Math.round((w.start - 0.08) * fps)) / 4));
        return (
          <React.Fragment key={`${idx}-${i}`}>
            <span
              style={{
                display: 'inline-block',
                color: keys.has(norm(w.word)) ? highlight : '#fff',
                opacity: p,
                transform: `translateY(${(1 - p) * 22}px)`,
                textShadow: '0 5px 0 rgba(0,0,0,0.4), 0 0 26px rgba(0,0,0,0.55)',
              }}
            >
              {w.word}
            </span>{' '}
          </React.Fragment>
        );
      })}
    </div>
  );
};

/* ------------------------------------------------------------------ modo "clean" (cosmos: ciencia y tecnología) */

/** Arriba, frase completa en blanco sobre la simulación: cada palabra se ilumina al sonar y la clave queda encerrada. */
export const CleanCaptions: React.FC<{scene: Scene; y?: number; size?: number; shadow?: number; snug?: boolean; highlight?: string}> = ({scene, y = 345, size = 72, shadow = 900, snug, highlight = '#FFD65C'}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const words = timeWords(scene);
  let from = 0;
  const ph = (
    scene.captionLines?.map((l) => {
      const n = l.trim().split(/\s+/).length;
      return words.slice(from, (from += n));
    }) ?? phrases(words)
  ).filter((p) => p.length);
  if (!ph.length) return null;
  let idx = 0; // la primera frase ya está en el cuadro 0
  for (let i = 0; i < ph.length; i++) if (ph[i][0].start - 0.1 <= t) idx = i;
  const cur = ph[idx];
  const o = idx === 0 ? 1 : Math.min(1, (t - cur[0].start + 0.1) / 0.12);
  const keys = new Set((scene.captionKeywords ?? []).map(norm));
  return (
    <>
      <div style={{position: 'absolute', inset: '0 0 auto 0', height: shadow, zIndex: 1899, background: 'linear-gradient(rgba(0,0,0,0.72), rgba(0,0,0,0.6) 38%, rgba(0,0,0,0.25) 70%, transparent)'}} />
      <div
        style={{
          position: 'absolute',
          left: W / 2,
          top: y,
          width: 920,
          transform: `translate(-50%, -50%) translateY(${(1 - o) * 14}px)`,
          opacity: 0.35 + 0.65 * o,
          zIndex: 1900,
          textAlign: 'center',
          textWrap: 'balance',
          fontFamily: fonts.ui,
          fontWeight: 700,
          fontSize: scene.captionSize ?? size,
          lineHeight: 1.22,
          color: '#fff',
          textShadow: '0 0 3px #000, 0 0 12px rgba(0,0,0,0.95), 0 0 34px rgba(0,0,0,0.9)',
        }}
      >
        {cur.map((w, i) => {
          const on = t >= w.start - 0.04 ? 1 : 0;
          const isKey = keys.has(norm(w.word));
          const draw = isKey ? Math.min(1, Math.max(0, (t - w.start) / 0.28)) : 0;
          return (
            <React.Fragment key={`${idx}-${i}`}>
              <span style={{position: 'relative', display: 'inline-block', margin: isKey ? (snug ? '0 5px' : '0 16px') : undefined, color: on ? (isKey ? highlight : '#fff') : '#a7adbf'}}>
                {w.word}
                {draw > 0 && (
                  <svg viewBox="0 0 100 40" preserveAspectRatio="none" style={{position: 'absolute', left: snug ? 'calc(-15px - 3%)' : -24, top: '-12%', width: snug ? 'calc(106% + 30px)' : 'calc(100% + 48px)', height: '126%', overflow: 'visible'}}>
                    <path
                      d={RING}
                      fill="none"
                      stroke={highlight}
                      strokeWidth={1.7}
                      strokeLinecap="round"
                      pathLength={1}
                      strokeDasharray={1}
                      strokeDashoffset={1 - draw}
                    />
                  </svg>
                )}
              </span>{' '}
            </React.Fragment>
          );
        })}
      </div>
    </>
  );
};
