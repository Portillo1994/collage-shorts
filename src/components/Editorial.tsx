// Estilo editorial: papel crema con fibras, un solo acento carmesí, anotaciones de plumón que se dibujan solas,
// hojas que se apilan y etiquetas de máquina como subtítulos.
import React from 'react';
import {AbsoluteFill, Easing, Img, Loop, OffthreadVideo, Sequence, interpolate, random, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import type {MarkLayer, Scene, StackLayer, VideoLayer} from '../types';
import {H, W, editorial, fonts} from '../theme';
import {Halftone, PaperFibers} from './Textures';
import {timeWords, wordChunks} from './Captions';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/* ------------------------------------------------------------------ fondo */

export const EditorialBackground: React.FC<{color?: string; floor?: number; grid?: boolean; flecks?: string; seed: string}> = ({
  color = editorial.paper,
  floor,
  grid,
  flecks = editorial.fleck,
  seed,
}) => {
  const strokes: React.ReactNode[] = [];
  for (let i = 0; i < 320; i++) {
    const k = `${seed}-fl${i}`;
    const x = random(k + 'x') * W;
    const y = random(k + 'y') * H;
    const len = 5 + random(k + 'l') * 16;
    const a = random(k + 'a') * Math.PI;
    const c = Math.cos(a) * len;
    const s = Math.sin(a) * len;
    strokes.push(
      <path
        key={i}
        d={`M${x},${y} q${c / 2 + s * 0.2},${s / 2 - c * 0.2} ${c},${s}`}
        stroke={random(k + 'c') < 0.75 ? flecks : '#6b5a44'}
        strokeWidth={1.2 + random(k + 'w') * 1.6}
        strokeLinecap="round"
        fill="none"
        opacity={0.18 + random(k + 'o') * 0.4}
      />,
    );
  }
  const gridLines: React.ReactNode[] = [];
  if (grid) {
    const top = floor ?? H;
    for (let x = 30; x < W; x += 66) gridLines.push(<line key={`v${x}`} x1={x} y1={0} x2={x} y2={top} />);
    for (let y = top - 40; y > 0; y -= 66) gridLines.push(<line key={`h${y}`} x1={0} y1={y} x2={W} y2={y} />);
    if (floor !== undefined) {
      // piso en perspectiva: líneas hacia un punto de fuga arriba del centro
      const vx = W / 2;
      const vy = floor - 1400;
      for (let i = -14; i <= 14; i++) {
        const bx = vx + i * 150;
        const t = (floor - vy) / (H + 200 - vy);
        gridLines.push(<line key={`p${i}`} x1={vx + (bx - vx) * t} y1={floor} x2={bx} y2={H + 200} />);
      }
      for (let k = 1, y = floor + 26; y < H; k++, y += 26 * k * 0.8) gridLines.push(<line key={`f${k}`} x1={0} y1={y} x2={W} y2={y} />);
    }
  }
  return (
    <AbsoluteFill style={{background: color}}>
      {floor !== undefined && (
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: floor,
            bottom: 0,
            background: `linear-gradient(180deg, rgba(60,40,20,0.16) 0px, rgba(60,40,20,0) 70px), ${editorial.floor}`,
          }}
        />
      )}
      {floor !== undefined && (
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: floor - 160,
            height: 160,
            background: 'linear-gradient(180deg, rgba(60,40,20,0) 0%, rgba(60,40,20,0.07) 100%)',
          }}
        />
      )}
      {grid && (
        <svg width={W} height={H} style={{position: 'absolute', inset: 0}} stroke={editorial.ink} strokeWidth={1.4} opacity={0.075}>
          {gridLines}
        </svg>
      )}
      <PaperFibers opacity={0.22} />
      <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
        {strokes}
      </svg>
      {/* luz suave de estudio */}
      <AbsoluteFill
        style={{background: 'radial-gradient(ellipse 90% 70% at 40% 30%, rgba(255,250,238,0.35) 0%, rgba(255,250,238,0) 60%, rgba(40,25,10,0.12) 100%)'}}
      />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ anotaciones de plumón */

type Pt = [number, number];

/** Curva suave (Catmull-Rom) por los puntos. */
function smooth(pts: Pt[]) {
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d;
}

const DUR: Record<MarkLayer['kind'], number> = {arrow: 0.45, brace: 0.4, circle: 0.6, underline: 0.4, fill: 0.7, cross: 0.4, text: 0.6};

/** Trazos de cada anotación: varias rayas que se dibujan una tras otra. */
function markStrokes(l: MarkLayer, seed: string): {strokes: string[]; heads?: string[]} {
  const {w, h} = l;
  const j = (k: string, a: number) => (random(`${seed}-${k}`) - 0.5) * a;
  switch (l.kind) {
    case 'arrow': {
      const bend = l.bend ?? 0.35;
      let a: Pt = [w * 0.04, h * 0.62];
      let b: Pt = [w * 0.96, h * 0.62 + j('by', h * 0.15)];
      if (l.flip) [a, b] = [b, a];
      const c: Pt = [w / 2 + j('cx', w * 0.1), h * 0.62 - bend * h];
      const n = 12;
      const pts: Pt[] = [];
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        pts.push([(1 - t) ** 2 * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]]);
      }
      const head = (tip: Pt, from: Pt) => {
        const ang = Math.atan2(tip[1] - from[1], tip[0] - from[0]);
        const s = Math.min(46, w * 0.12);
        const l1: Pt = [tip[0] - Math.cos(ang - 0.5) * s, tip[1] - Math.sin(ang - 0.5) * s];
        const l2: Pt = [tip[0] - Math.cos(ang + 0.5) * s, tip[1] - Math.sin(ang + 0.5) * s];
        return `M${l1[0]},${l1[1]} L${tip[0]},${tip[1]} L${l2[0]},${l2[1]}`;
      };
      const heads = [head(b, pts[n - 2])];
      if (l.both) heads.push(head(a, pts[2]));
      return {strokes: [smooth(pts)], heads};
    }
    case 'brace': {
      const bw = Math.min(w, h * 0.26);
      const m = bw * 0.5;
      const pts = `M0,0 C${m},0 ${m},${h * 0.04} ${m},${h * 0.16} L${m},${h * 0.38} C${m},${h * 0.47} ${m + bw * 0.2},${h * 0.5} ${bw},${h * 0.5} C${m + bw * 0.2},${h * 0.5} ${m},${h * 0.53} ${m},${h * 0.62} L${m},${h * 0.84} C${m},${h * 0.96} ${m},${h} 0,${h}`;
      return {strokes: [pts]};
    }
    case 'circle': {
      const pts: Pt[] = [];
      const turns = 1.18;
      const n = 28;
      const start = -0.4 + j('st', 0.4);
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const ang = start + t * Math.PI * 2 * turns;
        const r = 1 + 0.06 * Math.sin(ang * 2 + j('ph', 3)) - t * 0.05;
        pts.push([w / 2 + (Math.cos(ang) * w * 0.48 * r), h / 2 + Math.sin(ang) * h * 0.46 * r]);
      }
      return {strokes: [smooth(pts)]};
    }
    case 'underline': {
      const pts: Pt[] = [
        [w * 0.02, h * 0.35],
        [w * 0.98, h * 0.2 + j('a', h * 0.2)],
        [w * 0.08, h * 0.62],
        [w * 0.92, h * 0.55 + j('b', h * 0.2)],
        [w * 0.18, h * 0.85],
        [w * 0.75, h * 0.82],
      ];
      // zigzag: cada tramo recto con un poco de curva
      return {strokes: [pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')]};
    }
    case 'fill': {
      // zigzag inclinado y apretado: las pasadas se enciman para que el óvalo quede casi lleno
      const rows = Math.max(8, Math.round((h * 1.2) / ((l.width ?? 9) * 1.2)));
      const pts: string[] = [];
      for (let i = 0; i <= rows; i++) {
        const y = (i / rows) * h * 1.2 - h * 0.1;
        const x = i % 2 ? w * 1.08 : -w * 0.08;
        pts.push(`${i ? 'L' : 'M'}${x.toFixed(1)},${(y + j(`f${i}`, h * 0.02)).toFixed(1)}`);
      }
      return {strokes: [pts.join(' ')]};
    }
    case 'cross':
      return {strokes: [`M${w * 0.05},${h * 0.08} L${w * 0.95},${h * 0.92}`, `M${w * 0.93},${h * 0.1} L${w * 0.07},${h * 0.9}`]};
    case 'text':
      return {strokes: []};
  }
}

export const MarkBody: React.FC<{l: MarkLayer; seed: string}> = ({l, seed}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const f = frame - Math.round((l.at ?? 0) * fps);
  const dur = (l.dur ?? DUR[l.kind]) * fps;
  const p = interpolate(f, [0, dur], [0, 1], {...clamp, easing: Easing.out(Easing.quad)});
  const color = l.color ?? editorial.crimson;
  const sw = l.width ?? 9;
  const sd = `${seed}-${l.seed ?? 0}`;
  const {strokes, heads} = markStrokes(l, sd);
  const n = Math.max(1, strokes.length);
  const clipId = `mk-${sd}`.replace(/[^a-zA-Z0-9-]/g, '');
  const textSize = l.textSize ?? (l.kind === 'text' ? l.h * 0.85 : Math.min(l.h * 0.5, 150));
  const textStart = l.kind === 'brace' ? 1 : 0;
  // la letra a mano empieza cuando termina la llave
  const tp = interpolate(f, [textStart ? dur : 0, (textStart ? dur : 0) + (l.text?.length ?? 0) * 2 + 4], [0, 1], clamp);
  const bw = Math.min(l.w, l.h * 0.26);
  return (
    <div style={{position: 'relative', width: l.w, height: l.h}}>
      <svg width={l.w} height={l.h} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
        {l.kind === 'fill' && (
          <defs>
            <clipPath id={clipId}>
              <ellipse cx={l.w / 2} cy={l.h / 2} rx={l.w / 2} ry={l.h / 2} />
            </clipPath>
          </defs>
        )}
        <g clipPath={l.kind === 'fill' ? `url(#${clipId})` : undefined} opacity={0.94}>
          {strokes.map((d, i) => {
            const sp = Math.min(1, Math.max(0, p * n - i));
            if (sp <= 0) return null;
            return (
              <path
                key={i}
                d={d}
                fill="none"
                stroke={color}
                strokeWidth={l.kind === 'fill' ? sw * 2.4 : sw}
                strokeLinecap="round"
                strokeLinejoin="round"
                pathLength={1}
                strokeDasharray={1}
                strokeDashoffset={1 - sp}
              />
            );
          })}
          {heads &&
            p > 0.82 &&
            heads.map((d, i) => (
              <path
                key={`h${i}`}
                d={d}
                fill="none"
                stroke={color}
                strokeWidth={sw}
                strokeLinecap="round"
                strokeLinejoin="round"
                pathLength={1}
                strokeDasharray={1}
                strokeDashoffset={1 - Math.min(1, (p - 0.82) / 0.18)}
              />
            ))}
        </g>
      </svg>
      {l.text && (
        <div
          style={{
            position: 'absolute',
            left: l.kind === 'brace' ? bw + 18 : 0,
            top: l.h / 2,
            transform: 'translateY(-50%)',
            fontFamily: fonts.script,
            fontWeight: 600,
            fontSize: textSize,
            lineHeight: 1,
            color,
            whiteSpace: 'pre',
            clipPath: `inset(-20% ${(1 - tp) * 100}% -20% -5%)`,
          }}
        >
          {l.text}
        </div>
      )}
    </div>
  );
};

/* ------------------------------------------------------------------ pila de hojas */

export function stackSize(l: StackLayer): [number, number] {
  const ph = l.h * Math.cos(((l.tilt ?? 62) * Math.PI) / 180);
  return [l.w, ph + (l.count - 1) * (l.gap ?? 14) + 14];
}

export const StackBody: React.FC<{l: StackLayer; seed: string}> = ({l, seed}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const f0 = frame - Math.round((l.at ?? 0) * fps);
  const tilt = l.tilt ?? 62;
  const gap = l.gap ?? 14;
  const ph = l.h * Math.cos((tilt * Math.PI) / 180);
  const [, total] = stackSize(l);
  const every = (l.every ?? 0.28) * fps;
  const imgFilter = l.bw === false ? 'sepia(0.25) contrast(1.05)' : 'grayscale(1) contrast(1.4) brightness(1.04)';
  return (
    <div style={{position: 'relative', width: l.w, height: total, perspective: 1800}}>
      {Array.from({length: l.count}).map((_, i) => {
        const f = f0 - i * every;
        if (f < 0) return null;
        const k = `${seed}-st${i}`;
        const q = interpolate(f, [0, 10], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
        const rz0 = (random(k + 'r') - 0.5) * 12;
        const rz = rz0 * (1 - q) + (random(k + 'rr') - 0.5) * 2.2;
        const dx = (random(k + 'x') - 0.5) * 18;
        const cy = total - 14 - ph / 2 - i * gap;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: dx,
              top: cy - ph / 2 - (1 - q) * 320,
              width: l.w,
              height: ph + 10,
              opacity: interpolate(f, [0, 3], [0, 1], clamp),
              transform: `rotate(${rz}deg)`,
              filter: 'drop-shadow(0 8px 8px rgba(30,20,10,0.3))',
              zIndex: i,
            }}
          >
            {/* canto de la hoja */}
            <div style={{position: 'absolute', left: 2, right: 2, top: ph - 2, height: 9, background: '#efe7d6', borderBottom: '2px solid #cfc3aa'}} />
            {/* cara de la hoja, acostada en perspectiva */}
            <div
              style={{
                position: 'absolute',
                left: 0,
                top: (ph - l.h) / 2,
                width: l.w,
                height: l.h,
                transform: `rotateX(${tilt}deg)`,
                background: l.color ?? '#f1ebdd',
                overflow: 'hidden',
                border: '6px solid #f4eee2',
                boxSizing: 'border-box',
              }}
            >
              {l.src && <Img src={staticFile(l.src)} style={{width: '100%', height: '100%', objectFit: 'cover', filter: imgFilter}} />}
              {l.src && l.bw !== false && <Halftone id={`sth-${k}`.replace(/[^a-zA-Z0-9-]/g, '')} size={7} opacity={0.22} />}
              <PaperFibers opacity={0.25} />
            </div>
          </div>
        );
      })}
    </div>
  );
};

/* ------------------------------------------------------------------ clip de video */

const STICKER =
  'drop-shadow(7px 0 0 #fff) drop-shadow(-7px 0 0 #fff) drop-shadow(0 7px 0 #fff) drop-shadow(0 -7px 0 #fff) drop-shadow(0 18px 22px rgba(0,0,0,0.38))';

export const VideoBody: React.FC<{l: VideoLayer}> = ({l}) => {
  const {fps} = useVideoConfig();
  const start = Math.round((l.at ?? 0) * fps);
  const filter = [l.bw ? 'grayscale(1) contrast(1.3)' : '', l.sticker ? STICKER : 'drop-shadow(0 14px 18px rgba(0,0,0,0.3))'].join(' ');
  const video = (
    <OffthreadVideo
      src={staticFile(l.src)}
      muted={!l.sound}
      startFrom={Math.round((l.startFrom ?? 0) * fps)}
      style={{width: l.w, height: l.h, objectFit: 'cover', filter}}
    />
  );
  return (
    <Sequence from={start} layout="none">
      {l.loop ? <Loop durationInFrames={Math.round(l.loop * fps)}>{video}</Loop> : video}
    </Sequence>
  );
};

/* ------------------------------------------------------------------ subtítulos de etiqueta */

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9ñ]/g, '');

/** 1–3 palabras en mayúsculas, letra de máquina sobre etiqueta crema; cambian de golpe, como en un rótulo de museo. */
export const TagCaptions: React.FC<{scene: Scene; size?: number; highlight?: string; y?: number}> = ({
  scene,
  size = 46,
  highlight = editorial.crimson,
  y = 1390,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const chunks = wordChunks(timeWords(scene));
  let idx = -1;
  for (let i = 0; i < chunks.length; i++) if (chunks[i][0].start - 0.04 <= t) idx = i;
  if (idx < 0) return null;
  const cur = chunks[idx];
  const last = cur[cur.length - 1];
  if (idx === chunks.length - 1 && t > last.end + 0.45) return null;
  const keys = new Set((scene.captionKeywords ?? []).map(norm));
  const [x, cy] = scene.captionAt ?? [500, y];
  const cf = frame - Math.round((cur[0].start - 0.04) * fps);
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: cy,
        transform: 'translate(-50%, -50%)',
        zIndex: 1900,
        opacity: interpolate(cf, [0, 1], [0.75, 1], clamp),
        background: editorial.tag,
        padding: `${size * 0.22}px ${size * 0.5}px ${size * 0.26}px`,
        boxShadow: '0 5px 12px rgba(40,25,10,0.28), 0 1px 0 rgba(0,0,0,0.08)',
        whiteSpace: 'nowrap',
        display: 'flex',
        gap: size * 0.45,
      }}
    >
      {cur.map((w, i) => (
        <span
          key={i}
          style={{
            fontFamily: fonts.mono,
            fontWeight: 500,
            fontSize: size,
            lineHeight: 1.1,
            letterSpacing: size * 0.02,
            textTransform: 'uppercase',
            color: keys.has(norm(w.word)) ? highlight : editorial.ink,
            WebkitTextStroke: `${size * 0.025}px currentColor`,
          }}
        >
          {w.word}
        </span>
      ))}
    </div>
  );
};
