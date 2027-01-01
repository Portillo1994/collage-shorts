import React, {useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import type {CosmosBg} from '../types';
import {H, W, fonts} from '../theme';
import {clamp01, smooth} from '../cosmos/core';
import {drawCosmos, type Anchors, type Tex} from '../cosmos/sims';

/** Mapa de colores de la Tierra: se lee una sola vez antes de dibujar. */
function useTexture(src?: string) {
  const [tex, setTex] = useState<Tex | null>(null);
  const [handle] = useState(() => (src ? delayRender(`textura ${src}`) : null));
  useEffect(() => {
    if (!src || handle === null) return;
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.width;
      c.height = img.height;
      const x = c.getContext('2d')!;
      x.drawImage(img, 0, 0);
      setTex({w: c.width, h: c.height, data: x.getImageData(0, 0, c.width, c.height).data});
      continueRender(handle);
    };
    img.onerror = () => {
      throw new Error(`No pude leer ${src}`);
    };
    img.src = staticFile(src);
  }, [src, handle]);
  return tex;
}

/** Fondo "cosmos": simulación 3D de partículas a pantalla completa con etiquetas ancladas a sus puntos. */
export const Cosmos: React.FC<{bg: CosmosBg; dur: number}> = ({bg, dur}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const ref = useRef<HTMLCanvasElement>(null);
  const lines = useRef<SVGSVGElement>(null);
  const texSrc = bg.sim === 'earth' ? (bg.texture ?? 'assets/vacio/tierra.jpg') : undefined;
  const tex = useTexture(texSrc);
  const s = frame / fps;
  const t = (bg.t0 ?? 0) + s;
  const labels = useMemo(() => bg.labels ?? [], [bg.labels]);

  useLayoutEffect(() => {
    if (texSrc && !tex) return;
    const ctx = ref.current!.getContext('2d', {willReadFrequently: true})!;
    const at: Anchors = drawCosmos(ctx, bg, t, tex);
    // las líneas de las etiquetas siguen a su objeto
    labels.forEach((l, i) => {
      const g = lines.current!.children[i] as SVGGElement;
      const p = at[l.anchor];
      const o = clamp01((s - (l.at ?? 0)) / 0.35) * (1 - clamp01((s - (l.until ?? 1e9)) / 0.25));
      const seen = p && p[2] > 0;
      g.setAttribute('opacity', String(seen && l.line !== false ? o : 0));
      if (!seen) return;
      const ex = l.x + 4;
      const ey = p[1] < l.y ? l.y - 14 : l.y + (l.sub ? 112 : 62);
      const line = g.children[0];
      // con `gap` la línea se detiene antes del ancla y no lleva circulito: deja ver lo que señala
      const far = Math.hypot(ex - p[0], ey - p[1]);
      const from = l.gap ? Math.min(1, l.gap / Math.max(1, far)) : 0;
      line.setAttribute('x1', String(p[0] + (ex - p[0]) * from));
      line.setAttribute('y1', String(p[1] + (ey - p[1]) * from));
      line.setAttribute('x2', String(p[0] + (ex - p[0]) * Math.max(o, from)));
      line.setAttribute('y2', String(p[1] + (ey - p[1]) * Math.max(o, from)));
      g.children[1].setAttribute('opacity', l.gap ? '0' : '1');
      g.children[1].setAttribute('cx', String(p[0]));
      g.children[1].setAttribute('cy', String(p[1]));
    });
  }, [bg, t, s, tex, texSrc, labels]);

  const dark = 1 - smooth(0, bg.fadeIn ?? 0, s + (bg.fadeIn ? 0 : 1)) * (bg.fadeOut ? 1 - smooth(dur - bg.fadeOut, dur, s) : 1);
  const flash = bg.flashIn ? 1 - smooth(0, bg.flashIn, s) : 0;
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <canvas ref={ref} width={W} height={H} />
      <svg ref={lines} width={W} height={H} style={{position: 'absolute', inset: 0}}>
        {labels.map((l, i) => (
          <g key={i} opacity={0}>
            <line stroke="#fff" strokeOpacity={0.75} strokeWidth={2.5} />
            <circle r={9} fill="none" stroke="#fff" strokeWidth={3} />
          </g>
        ))}
      </svg>
      {labels.map((l, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: l.x,
            top: l.y,
            whiteSpace: 'nowrap',
            opacity: clamp01(l.snap ? (s - (l.at ?? 0)) / 0.12 : (s - (l.at ?? 0) - 0.15) / 0.3) * (1 - clamp01((s - (l.until ?? 1e9)) / 0.25)),
            color: '#fff',
            textShadow: '0 0 16px #000, 0 0 6px #000, 0 0 3px #000',
            fontFamily: fonts.ui,
            ...(l.shade ? {padding: '14px 26px', margin: '-14px -26px', borderRadius: 26, background: 'rgba(0,0,0,0.66)', boxShadow: '0 0 34px 18px rgba(0,0,0,0.66)'} : {}),
          }}
        >
          <div style={{fontWeight: 700, fontSize: 44, lineHeight: 1.15}}>{l.text}</div>
          {l.sub && <div style={{fontWeight: 500, fontSize: 39, lineHeight: 1.25, color: '#cfd8ea'}}>{l.sub}</div>}
        </div>
      ))}
      {dark > 0 && <AbsoluteFill style={{background: '#000', opacity: dark}} />}
      {flash > 0 && <AbsoluteFill style={{background: bg.flashColor ?? '#c9a6ff', opacity: flash}} />}
    </AbsoluteFill>
  );
};
