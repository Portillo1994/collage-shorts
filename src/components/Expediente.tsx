import React from 'react';
import {AbsoluteFill, Easing, interpolate, random, useCurrentFrame, useVideoConfig} from 'remotion';
import type {Art, DocLayer, FolderLayer, MapLayer, NailsLayer, NoteLayer, PhotoLayer, StringLayer} from '../types';
import {NOTE_K, clamp, noteHeight, onTwos} from '../lib/anim';
import {tornPolygon} from '../lib/torn';
import {fonts, mx} from '../theme';
import {Newsprint, PaperFibers} from './Textures';

const SOFT_SHADOW = 'drop-shadow(0 10px 14px rgba(20,12,4,0.38)) drop-shadow(0 2px 3px rgba(20,12,4,0.3))';

/* ------------------------------------------------------------------ dibujos */

/** Flamas que titilan (dibujadas, en bucle). */
const Flames: React.FC<{x: number; y: number; s: number; seed: string}> = ({x, y, s, seed}) => {
  const frame = onTwos(useCurrentFrame());
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      {[0, 1, 2, 3, 4].map((i) => {
        const k = 0.75 + 0.25 * Math.sin(frame / 3 + i * 1.9) + random(`${seed}-${i}`) * 0.15;
        const dx = (i - 2) * 26;
        const h = (90 + random(`${seed}-h${i}`) * 50) * k;
        return (
          <g key={i} transform={`translate(${dx},0)`}>
            <path d={`M-22,0 C-26,${-h * 0.5} 0,${-h * 0.7} 0,${-h} C6,${-h * 0.6} 26,${-h * 0.45} 22,0 Z`} fill="#e8643c" />
            <path d={`M-11,0 C-13,${-h * 0.35} 0,${-h * 0.5} 0,${-h * 0.66} C4,${-h * 0.4} 13,${-h * 0.3} 11,0 Z`} fill="#f2b84b" />
          </g>
        );
      })}
    </g>
  );
};

/** Nao con tres mástiles. Las velas se encogen en stripAt. */
export const ShipArt: React.FC<{art: Art; w: number; h: number; seed: string}> = ({art, w, h, seed}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const sail =
    art.stripped ? 0 : art.stripAt !== undefined ? interpolate(frame, [art.stripAt * fps, art.stripAt * fps + 12], [1, 0], clamp) : 1;
  const ink = mx.ink;
  const bob = Math.sin(frame / 14) * 3;
  const masts = [120, 200, 285];
  const tops = [70, 40, 85];
  return (
    <svg viewBox="0 0 400 340" width={w} height={h} style={{overflow: 'visible'}}>
      <g transform={`translate(0,${bob})`}>
        {/* jarcias */}
        {masts.map((mxp, i) => (
          <g key={`r${i}`} stroke={ink} strokeWidth={1.6} opacity={0.75}>
            <line x1={mxp} y1={tops[i]} x2={mxp - 55} y2={232} />
            <line x1={mxp} y1={tops[i]} x2={mxp + 55} y2={232} />
          </g>
        ))}
        <line x1={285} y1={95} x2={385} y2={205} stroke={ink} strokeWidth={4} />
        {/* mástiles */}
        {masts.map((mxp, i) => (
          <rect key={`m${i}`} x={mxp - 4} y={tops[i]} width={8} height={240 - tops[i]} fill={ink} />
        ))}
        {/* velas */}
        {masts.map((mxp, i) => {
          const top = tops[i] + 14;
          const hh = (232 - top - 40) * sail;
          const ww = i === 1 ? 58 : 48;
          if (hh < 2) return null;
          return (
            <g key={`s${i}`}>
              <path
                d={`M${mxp - ww},${top} Q${mxp},${top + 10} ${mxp + ww},${top} L${mxp + ww - 6},${top + hh} Q${mxp},${top + hh + 14} ${mxp - ww + 6},${top + hh} Z`}
                fill="#efe4c8"
                stroke={ink}
                strokeWidth={4}
              />
              <path d={`M${mxp - ww + 8},${top + hh * 0.5} Q${mxp},${top + hh * 0.6} ${mxp + ww - 8},${top + hh * 0.5}`} stroke={ink} strokeWidth={2} fill="none" />
            </g>
          );
        })}
        {/* banderín */}
        <path d={`M200,40 L200,22 L232,30 Z`} fill={mx.terracota} stroke={ink} strokeWidth={2} />
        {/* casco */}
        <path d="M30,228 L370,222 L340,300 Q200,318 70,300 Z" fill={ink} />
        <path d="M30,228 L370,222 L364,238 L40,244 Z" fill="#5a4630" />
        {[100, 150, 200, 250, 300].map((x) => (
          <rect key={x} x={x} y={258} width={14} height={10} fill="#d8c39a" opacity={0.8} />
        ))}
        <path d="M300,222 L372,214 L374,232 L300,238 Z" fill={ink} />
        {art.fire && (
          <>
            <Flames x={120} y={232} s={0.9} seed={`${seed}a`} />
            <Flames x={210} y={226} s={1.15} seed={`${seed}b`} />
            <Flames x={290} y={228} s={0.85} seed={`${seed}c`} />
          </>
        )}
      </g>
      {/* agua */}
      <path d="M0,300 Q50,290 100,300 T200,300 T300,300 T400,300 L400,340 L0,340 Z" fill={ink} opacity={0.35} />
    </svg>
  );
};

/** Bergantín: barco chico de un mástil, con remos. */
export const BrigantineArt: React.FC<{w: number; h: number}> = ({w, h}) => {
  const frame = useCurrentFrame();
  const ink = mx.ink;
  const row = Math.sin(frame / 6) * 10;
  return (
    <svg viewBox="0 0 400 300" width={w} height={h} style={{overflow: 'visible'}}>
      <rect x={196} y={50} width={8} height={170} fill={ink} />
      <path d="M204,60 L300,200 L204,200 Z" fill="#efe4c8" stroke={ink} strokeWidth={4} />
      <path d="M196,80 L120,196 L196,196 Z" fill="#efe4c8" stroke={ink} strokeWidth={4} />
      {[90, 130, 170, 210, 250, 290].map((x) => (
        <line key={x} x1={x} y1={228} x2={x - 30 + row} y2={278} stroke={ink} strokeWidth={5} strokeLinecap="round" />
      ))}
      <path d="M50,214 L350,214 L320,250 Q200,262 80,250 Z" fill={ink} />
      <path d="M0,262 Q50,254 100,262 T200,262 T300,262 T400,262 L400,300 L0,300 Z" fill={ink} opacity={0.3} />
    </svg>
  );
};

/** Silueta neutra de hombre (cabeza y hombros). */
export const SilhouetteArt: React.FC<{w: number; h: number}> = ({w, h}) => (
  <svg viewBox="0 0 200 240" width={w} height={h}>
    <ellipse cx={100} cy={88} rx={44} ry={52} fill={mx.ink} />
    <path d="M30,240 C30,170 60,150 100,150 C140,150 170,170 170,240 Z" fill={mx.ink} />
    <path d="M58,70 Q100,20 142,70 L142,58 Q100,10 58,58 Z" fill={mx.ink} />
    <text x={100} y={102} textAnchor="middle" fontFamily={fonts.playfair} fontWeight={900} fontSize={54} fill={mx.sepiaA} opacity={0.8}>
      ?
    </text>
  </svg>
);

const ArtView: React.FC<{art: Art; w: number; h: number; seed: string}> = ({art, w, h, seed}) => {
  if (art.kind === 'brigantine') return <BrigantineArt w={w} h={h} />;
  if (art.kind === 'silhouette') return <SilhouetteArt w={w} h={h} />;
  return <ShipArt art={art} w={w} h={h} seed={seed} />;
};

/* ------------------------------------------------------------- accesorios */

export const Tape: React.FC<{w?: number; rotate?: number; style?: React.CSSProperties}> = ({w = 150, rotate = 0, style}) => (
  <div
    style={{
      position: 'absolute',
      width: w,
      height: 46,
      background: 'rgba(232, 214, 160, 0.72)',
      transform: `rotate(${rotate}deg)`,
      clipPath: 'polygon(2% 0, 98% 4%, 100% 30%, 97% 55%, 100% 100%, 3% 96%, 0 70%, 3% 40%)',
      boxShadow: 'inset 0 0 12px rgba(255,255,255,0.35)',
      mixBlendMode: 'multiply',
      ...style,
    }}
  />
);

export const Pin: React.FC<{color?: string; style?: React.CSSProperties}> = ({color = '#b3261e', style}) => (
  <svg width={46} height={46} viewBox="0 0 46 46" style={{position: 'absolute', overflow: 'visible', ...style}}>
    <ellipse cx={26} cy={30} rx={13} ry={6} fill="rgba(0,0,0,0.3)" />
    <circle cx={22} cy={20} r={14} fill={color} />
    <circle cx={17} cy={15} r={5} fill="rgba(255,255,255,0.55)" />
  </svg>
);

/* ------------------------------------------------------------------ capas */

export const PhotoBody: React.FC<{l: PhotoLayer; seed: string}> = ({l, seed}) => {
  const {w, h} = l;
  if (l.cutout && l.art) {
    const outline =
      'drop-shadow(8px 0 0 #fbf8f1) drop-shadow(-8px 0 0 #fbf8f1) drop-shadow(0 8px 0 #fbf8f1) drop-shadow(0 -8px 0 #fbf8f1) drop-shadow(0 18px 22px rgba(0,0,0,0.45))';
    return (
      <div style={{width: w, height: h, filter: outline}}>
        <ArtView art={l.art} w={w} h={h} seed={seed} />
      </div>
    );
  }
  const border = 22;
  const capH = l.caption ? 70 : 0;
  const innerW = w - border * 2;
  const innerH = h - border * 2 - capH;
  return (
    <div style={{position: 'relative', width: w, height: h, filter: SOFT_SHADOW}}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: '#efe6d2',
          clipPath: tornPolygon(w, h, `${seed}-p`, undefined, 3, 18),
        }}
      >
        <PaperFibers opacity={0.35} />
      </div>
      <div
        style={{
          position: 'absolute',
          left: border,
          top: border,
          width: innerW,
          height: innerH,
          overflow: 'hidden',
          background: `radial-gradient(ellipse at 50% 40%, ${mx.sepiaA}, ${mx.sepiaB})`,
        }}
      >
        <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
          {l.src ? (
            <img src={l.src} style={{width: '100%', height: '100%', objectFit: 'cover', filter: 'sepia(0.7) contrast(1.1)'}} />
          ) : l.art ? (
            <div style={{mixBlendMode: 'multiply', opacity: 0.92}}>
              <ArtView art={l.art} w={innerW * 0.9} h={innerH * 0.85} seed={seed} />
            </div>
          ) : null}
        </div>
        {/* viñeta, manchas y rayones de foto vieja */}
        <div style={{position: 'absolute', inset: 0, boxShadow: 'inset 0 0 60px rgba(60,35,10,0.55)'}} />
        <PaperFibers opacity={0.4} />
        <svg width={innerW} height={innerH} style={{position: 'absolute', inset: 0, opacity: 0.25}}>
          {[0, 1, 2].map((i) => (
            <line
              key={i}
              x1={random(`${seed}-sx${i}`) * innerW}
              y1={0}
              x2={random(`${seed}-sx${i}`) * innerW + 20}
              y2={innerH}
              stroke="#fff"
              strokeWidth={1}
            />
          ))}
        </svg>
      </div>
      {l.caption && (
        <div
          style={{
            position: 'absolute',
            left: border,
            right: border,
            bottom: 14,
            height: capH,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: fonts.script,
            fontWeight: 600,
            fontSize: 44,
            color: mx.ink,
          }}
        >
          {l.caption}
        </div>
      )}
      {l.tape && (
        <>
          <Tape w={140} rotate={-32} style={{left: -40, top: 6}} />
          <Tape w={140} rotate={-32} style={{right: -40, bottom: capH + 16}} />
        </>
      )}
      {l.pin && <Pin style={{left: w / 2 - 22, top: -8}} />}
    </div>
  );
};

export const NoteBody: React.FC<{l: NoteLayer; seed: string}> = ({l, seed}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const start = Math.round((l.at ?? 0) * fps);
  const K = NOTE_K;
  const lineH = Math.round(62 * K);
  const h = l.h ?? noteHeight(!!l.title, l.lines.length);
  const total = l.lines.join('').length;
  const typed = l.typing ? Math.floor(interpolate(frame - start, [4, 4 + total * 0.9], [0, total], clamp)) : total;
  let budget = typed;
  return (
    <div style={{position: 'relative', width: l.w, height: h, filter: SOFT_SHADOW}}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: l.bg ?? '#f4ecd8',
          clipPath: tornPolygon(l.w, h, `${seed}-n`, ['bottom'], 6, 14),
          backgroundImage: `repeating-linear-gradient(transparent 0 ${lineH - 2}px, rgba(120,90,60,0.22) ${lineH - 2}px ${lineH}px)`,
          backgroundPosition: `0 ${Math.round((l.title ? 98 : 38) * K)}px`,
        }}
      >
        <PaperFibers opacity={0.35} />
      </div>
      <div style={{position: 'absolute', left: 32, right: 26, top: Math.round(28 * K), fontFamily: fonts.typewriter, color: mx.ink}}>
        {l.title && (
          <div style={{fontWeight: 700, fontSize: Math.round(38 * K), letterSpacing: 2, borderBottom: `3px solid ${mx.terracota}`, paddingBottom: 10, marginBottom: Math.round(22 * K)}}>
            {l.title}
          </div>
        )}
        {l.lines.map((line, i) => {
          const shown = line.slice(0, Math.max(0, budget));
          budget -= line.length;
          const checkAt = l.checks?.[i];
          const cf = checkAt !== undefined ? frame - Math.round(checkAt * fps) : -1;
          const draw = interpolate(cf, [0, 6], [0, 1], clamp);
          return (
            <div key={i} style={{position: 'relative', height: lineH, display: 'flex', alignItems: 'center', fontSize: Math.round(36 * K), gap: 18, whiteSpace: 'nowrap'}}>
              {l.checks && (
                <svg width={44} height={44} viewBox="0 0 44 44" style={{flexShrink: 0, overflow: 'visible'}}>
                  <rect x={4} y={4} width={36} height={36} fill="none" stroke={mx.ink} strokeWidth={3} />
                  <path
                    d="M8,22 L18,34 L40,2"
                    fill="none"
                    stroke={mx.terracota}
                    strokeWidth={6}
                    strokeLinecap="round"
                    strokeDasharray={60}
                    strokeDashoffset={60 * (1 - draw)}
                  />
                </svg>
              )}
              <span style={{textDecoration: draw >= 1 ? `line-through ${mx.terracota} 3px` : undefined}}>{shown}</span>
            </div>
          );
        })}
      </div>
      {l.tape && <Tape w={170} rotate={-4} style={{left: l.w / 2 - 85, top: -22}} />}
      {l.pin && <Pin style={{left: l.w / 2 - 22, top: -10}} />}
    </div>
  );
};

export const DocBody: React.FC<{l: DocLayer; seed: string}> = ({l, seed}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const u = l.underlineAt !== undefined ? interpolate(frame - Math.round(l.underlineAt * fps), [0, 12], [0, 1], clamp) : 0;
  return (
    <div style={{position: 'relative', width: l.w, height: l.h, filter: SOFT_SHADOW}}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: '#ece0c2',
          clipPath: tornPolygon(l.w, l.h, `${seed}-d`, ['right', 'bottom'], 10, 16),
          overflow: 'hidden',
        }}
      >
        <div style={{position: 'absolute', left: 50, top: 240, width: l.w - 100, height: l.h - 420, overflow: 'hidden'}}>
          <Newsprint w={l.w - 100} h={l.h - 420} ink={mx.ink} seed={`${seed}-np`} opacity={0.35} />
        </div>
        <PaperFibers opacity={0.5} />
        <div style={{position: 'absolute', inset: 0, boxShadow: 'inset 0 0 90px rgba(90,60,20,0.45)'}} />
      </div>
      <div
        style={{
          position: 'absolute',
          left: 50,
          right: 50,
          top: 50,
          textAlign: 'center',
          fontFamily: fonts.playfair,
          fontWeight: 700,
          fontSize: 40,
          lineHeight: 1.2,
          color: mx.ink,
        }}
      >
        {l.title}
        <div style={{width: 160, height: 3, background: mx.ocre, margin: '18px auto 0'}} />
      </div>
      {/* la frase clave, en una franja limpia sobre el texto */}
      <div
        style={{
          position: 'absolute',
          left: 40,
          right: 40,
          top: l.h / 2 - 70,
          padding: '20px 10px',
          background: '#f3e9d0',
          textAlign: 'center',
          fontFamily: fonts.playfair,
          fontStyle: 'italic',
          fontSize: 76,
          color: mx.ink,
          boxShadow: '0 6px 14px rgba(60,35,10,0.25)',
        }}
      >
        <span style={{position: 'relative'}}>
          {l.quote}
          <svg
            width="104%"
            height={40}
            viewBox="0 0 100 10"
            preserveAspectRatio="none"
            style={{position: 'absolute', left: '-2%', bottom: -26, overflow: 'visible'}}
          >
            <path
              d="M0,6 C20,3 40,8 60,5 S90,4 100,6"
              fill="none"
              stroke={mx.terracota}
              strokeWidth={2.2}
              strokeLinecap="round"
              pathLength={1}
              strokeDasharray={1}
              strokeDashoffset={1 - u}
              vectorEffect="non-scaling-stroke"
              style={{strokeWidth: 8}}
            />
          </svg>
        </span>
      </div>
      {l.source && (
        <div
          style={{
            position: 'absolute',
            left: 50,
            right: 50,
            bottom: 50,
            textAlign: 'right',
            fontFamily: fonts.playfair,
            fontStyle: 'italic',
            fontSize: 30,
            color: mx.ink,
          }}
        >
          — {l.source}
        </div>
      )}
      {l.tape && <Tape w={190} rotate={6} style={{left: l.w / 2 - 95, top: -24}} />}
    </div>
  );
};

/** Mapa ilustrado de una costa (no a escala), con punto y ruta que se dibujan. */
export const MapBody: React.FC<{l: MapLayer; seed: string}> = ({l, seed}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {w, h} = l;
  // costa que baja en diagonal: tierra a la izquierda, golfo a la derecha
  const coast: Array<[number, number]> = [];
  for (let i = 0; i <= 30; i++) {
    const t = i / 30;
    const x = 0.42 + Math.sin(t * 5.5) * 0.05 + (t - 0.5) * -0.12 + (random(`${seed}-c${i}`) - 0.5) * 0.02;
    coast.push([x * w, t * h]);
  }
  const land = `M0,0 ${coast.map(([x, y]) => `L${x.toFixed(1)},${y.toFixed(1)}`).join(' ')} L0,${h} Z`;
  const mark = l.mark;
  const mf = mark ? frame - Math.round((mark.at ?? 0) * fps) : -1;
  const ms = interpolate(mf, [0, 8], [0, 1], {...clamp, easing: Easing.out(Easing.back(2))});
  const route = l.route;
  const rp = route ? interpolate(frame - Math.round((route.at ?? 0) * fps), [0, (route.dur ?? 1.2) * fps], [0, 1], clamp) : 0;
  return (
    <div style={{position: 'relative', width: w, height: h, filter: SOFT_SHADOW}}>
      <svg width={w} height={h} style={{position: 'absolute', inset: 0}}>
        <rect width={w} height={h} fill="#c9c4a6" />
        {/* olas del golfo */}
        {Array.from({length: 14}).map((_, i) => (
          <path
            key={i}
            d={`M${w * 0.55 + (i % 3) * 60},${60 + i * (h / 14)} q20,-12 40,0 t40,0`}
            fill="none"
            stroke={mx.ink}
            strokeWidth={2}
            opacity={0.35}
          />
        ))}
        <path d={land} fill="#dcc79a" stroke={mx.ink} strokeWidth={4} />
        {/* relieve: montañas en la tierra */}
        {Array.from({length: 7}).map((_, i) => {
          const x = 60 + random(`${seed}-mx${i}`) * w * 0.25;
          const y = 120 + i * (h / 8);
          return <path key={`m${i}`} d={`M${x - 26},${y} L${x},${y - 34} L${x + 26},${y}`} fill="none" stroke={mx.ink} strokeWidth={3} opacity={0.6} />;
        })}
        <text x={w * 0.72} y={h * 0.45} textAnchor="middle" fontFamily={fonts.playfair} fontStyle="italic" fontSize={44} fill={mx.ink} opacity={0.7}>
          Golfo
        </text>
        {/* rosa de los vientos */}
        <g transform={`translate(${w - 90},${h - 100})`} opacity={0.7}>
          <path d="M0,-50 L10,0 L0,50 L-10,0 Z" fill={mx.ink} />
          <path d="M-50,0 L0,-8 L50,0 L0,8 Z" fill={mx.ink} />
          <text y={-58} textAnchor="middle" fontFamily={fonts.playfair} fontSize={26} fill={mx.ink}>
            N
          </text>
        </g>
        {route && rp > 0 && (
          <polyline
            points={route.points.map(([x, y]) => `${x * w},${y * h}`).join(' ')}
            fill="none"
            stroke={mx.terracota}
            strokeWidth={6}
            strokeDasharray="14 12"
            pathLength={1000}
            style={{strokeDashoffset: 0, clipPath: `inset(0 ${(1 - rp) * 100}% 0 0)`}}
          />
        )}
        <rect width={w} height={h} fill="none" stroke={mx.ink} strokeWidth={10} />
      </svg>
      <PaperFibers opacity={0.4} />
      {mark && mf >= 0 && (
        <div style={{position: 'absolute', left: mark.x * w, top: mark.y * h}}>
          <div style={{transform: `scale(${ms})`}}>
            <Pin style={{left: -22, top: -34}} />
            <div
              style={{
                position: 'absolute',
                left: 34,
                top: -30,
                whiteSpace: 'nowrap',
                background: '#f4ecd8',
                padding: '8px 16px',
                fontFamily: fonts.typewriter,
                fontWeight: 700,
                fontSize: 32,
                color: mx.ink,
                boxShadow: '0 6px 12px rgba(0,0,0,0.3)',
              }}
            >
              {mark.label}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/** Hilo rojo de tachuela a tachuela, con comba. Ocupa todo el lienzo. */
export const RedString: React.FC<{l: StringLayer; start: number}> = ({l, start}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = interpolate(frame - start, [0, (l.dur ?? 0.7) * fps], [0, 1], {...clamp, easing: Easing.inOut(Easing.quad)});
  if (p <= 0) return null;
  const [x1, y1] = l.from;
  const [x2, y2] = l.to;
  const sag = l.sag ?? 60;
  const cx = (x1 + x2) / 2;
  const cy = (y1 + y2) / 2 + sag;
  const d = `M${x1},${y1} Q${cx},${cy} ${x2},${y2}`;
  return (
    <AbsoluteFill style={{zIndex: l.z ?? 400, pointerEvents: 'none'}}>
      <svg width="100%" height="100%" style={{overflow: 'visible'}}>
        <path d={d} fill="none" stroke="rgba(0,0,0,0.25)" strokeWidth={6} transform="translate(4,8)" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
        <path d={d} fill="none" stroke={l.color ?? '#b3261e'} strokeWidth={5} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
      </svg>
      <Pin style={{left: x1 - 22, top: y1 - 22}} />
      {p >= 1 && <Pin style={{left: x2 - 22, top: y2 - 22}} />}
    </AbsoluteFill>
  );
};

/** Clavos que salen volando en arco de un punto a otro. */
export const Nails: React.FC<{l: NailsLayer; start: number}> = ({l, start}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const n = l.count ?? 9;
  const dur = (l.dur ?? 1.1) * fps;
  return (
    <AbsoluteFill style={{zIndex: l.z ?? 450, pointerEvents: 'none'}}>
      {Array.from({length: n}).map((_, i) => {
        const f = frame - start - i * 3;
        if (f < 0) return null;
        const p = interpolate(f, [0, dur], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
        if (p >= 1) return null;
        const [x1, y1] = l.from;
        const [x2, y2] = l.to;
        const jitter = (random(`nail-${i}`) - 0.5) * 120;
        const x = x1 + (x2 - x1) * p + jitter * Math.sin(p * Math.PI);
        const y = y1 + (y2 - y1) * p - Math.sin(p * Math.PI) * 260;
        const rot = p * 720 + i * 40;
        return (
          <svg key={i} width={70} height={70} viewBox="0 0 70 70" style={{position: 'absolute', left: x - 35, top: y - 35, transform: `rotate(${rot}deg)`}}>
            <rect x={31} y={10} width={8} height={48} fill="#4b4540" />
            <rect x={22} y={6} width={26} height={8} rx={2} fill="#4b4540" />
            <path d="M31,58 L35,68 L39,58 Z" fill="#4b4540" />
          </svg>
        );
      })}
    </AbsoluteFill>
  );
};

/** Escritorio de madera con carpeta manila abierta. */
/** Escritorio oscuro de madera con luz cálida de lámpara al centro: los papeles resaltan. */
const DarkDesk: React.FC = () => (
  <AbsoluteFill style={{background: 'linear-gradient(175deg, #33210f 0%, #24170b 55%, #170e06 100%)'}}>
    <AbsoluteFill style={{mixBlendMode: 'overlay', opacity: 0.55}}>
      <svg width="100%" height="100%">
        <filter id="wood-dark">
          <feTurbulence type="fractalNoise" baseFrequency="0.09 0.0035" numOctaves="4" seed={23} />
          <feColorMatrix type="matrix" values="0 0 0 0 0.62  0 0 0 0 0.42  0 0 0 0 0.22  0 0 0 1.4 -0.1" />
        </filter>
        <rect width="100%" height="100%" filter="url(#wood-dark)" />
        {[250, 560, 830].map((x) => (
          <g key={x}>
            <rect x={x} y={0} width={3} height="100%" fill="#0b0603" opacity={0.75} />
            <rect x={x + 3} y={0} width={1.5} height="100%" fill="#6b4a2a" opacity={0.35} />
          </g>
        ))}
      </svg>
    </AbsoluteFill>
    {/* luz de lámpara y viñeta */}
    <AbsoluteFill
      style={{
        background:
          'radial-gradient(ellipse 70% 48% at 50% 50%, rgba(255,205,140,0.30) 0%, rgba(255,180,110,0.10) 45%, rgba(0,0,0,0) 70%)',
        mixBlendMode: 'screen',
      }}
    />
    <AbsoluteFill style={{background: 'radial-gradient(ellipse 85% 65% at 50% 50%, rgba(0,0,0,0) 40%, rgba(0,0,0,0.72) 100%)'}} />
  </AbsoluteFill>
);

/** Cartón negro neutro (sin vetas ni tono café): los textos crema, dorados y rojos se leen siempre. */
const InkDesk: React.FC = () => (
  <AbsoluteFill style={{background: 'linear-gradient(175deg, #1d1b19 0%, #151412 55%, #0d0c0b 100%)'}}>
    <AbsoluteFill style={{mixBlendMode: 'screen', opacity: 0.16}}>
      <svg width="100%" height="100%">
        <filter id="ink-board">
          <feTurbulence type="fractalNoise" baseFrequency="0.011 0.045" numOctaves="4" seed={31} />
          <feColorMatrix type="matrix" values="0 0 0 0 0.62  0 0 0 0 0.58  0 0 0 0 0.52  0 0 0 0.9 -0.15" />
        </filter>
        <rect width="100%" height="100%" filter="url(#ink-board)" />
      </svg>
    </AbsoluteFill>
    {/* luz suave al centro y viñeta: profundidad sin color */}
    <AbsoluteFill
      style={{
        background: 'radial-gradient(ellipse 70% 48% at 50% 50%, rgba(255,240,220,0.10) 0%, rgba(255,240,220,0.03) 45%, rgba(0,0,0,0) 70%)',
        mixBlendMode: 'screen',
      }}
    />
    <AbsoluteFill style={{background: 'radial-gradient(ellipse 85% 65% at 50% 50%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.6) 100%)'}} />
  </AbsoluteFill>
);

export const DeskBackground: React.FC<{folder?: boolean; label?: string; tone?: 'light' | 'dark' | 'ink'}> = ({folder = true, label, tone}) =>
  tone === 'dark' ? <DarkDesk /> : tone === 'ink' ? <InkDesk /> : (

  <AbsoluteFill style={{background: 'linear-gradient(160deg, #4a3322, #2b1d13)'}}>
    <AbsoluteFill style={{mixBlendMode: 'overlay', opacity: 0.5}}>
      <svg width="100%" height="100%">
        <filter id="wood">
          <feTurbulence type="fractalNoise" baseFrequency="0.004 0.08" numOctaves="4" seed={11} />
          <feColorMatrix type="matrix" values="0 0 0 0 0.6  0 0 0 0 0.4  0 0 0 0 0.2  0 0 0 1 0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#wood)" />
      </svg>
    </AbsoluteFill>
    {folder && (
      <>
        <div
          style={{
            position: 'absolute',
            left: 40,
            right: 40,
            top: 170,
            bottom: 150,
            background: '#cfb27a',
            borderRadius: 10,
            boxShadow: '0 30px 60px rgba(0,0,0,0.55)',
          }}
        >
          <PaperFibers opacity={0.5} />
          <div style={{position: 'absolute', left: 30, top: -40, width: 300, height: 60, background: '#cfb27a', borderRadius: '12px 12px 0 0'}} />
        </div>
        <div
          style={{
            position: 'absolute',
            left: 80,
            right: 70,
            top: 220,
            bottom: 200,
            background: mx.paper,
            transform: 'rotate(-1deg)',
            boxShadow: '0 10px 24px rgba(0,0,0,0.35)',
          }}
        >
          <PaperFibers opacity={0.4} />
        </div>
        {label && (
          <div
            style={{
              position: 'absolute',
              left: 90,
              top: 140,
              fontFamily: fonts.typewriter,
              fontWeight: 700,
              fontSize: 30,
              letterSpacing: 3,
              color: mx.ink,
              opacity: 0.85,
            }}
          >
            {label}
          </div>
        )}
      </>
    )}
  </AbsoluteFill>
);

/** Carpeta manila de la serie: pestaña con etiqueta mecanografiada, número grande y sello opcional. */
export const FolderBody: React.FC<{l: FolderLayer; seed: string}> = ({l, seed}) => {
  const {w, h} = l;
  const tabW = Math.min(420, w * 0.46);
  return (
    <div style={{position: 'relative', width: w, height: h, filter: 'drop-shadow(0 22px 26px rgba(0,0,0,0.55))'}}>
      {/* pestaña */}
      <div style={{position: 'absolute', left: 40, top: 0, width: tabW, height: 80, background: '#c9a96a', borderRadius: '14px 14px 0 0'}}>
        <PaperFibers opacity={0.45} />
      </div>
      {/* cuerpo */}
      <div style={{position: 'absolute', left: 0, top: 60, width: w, height: h - 60, background: 'linear-gradient(170deg, #d3b67a, #c19f5f)', borderRadius: 12, overflow: 'hidden'}}>
        <PaperFibers opacity={0.5} />
        <div style={{position: 'absolute', inset: 0, boxShadow: 'inset 0 0 60px rgba(90,60,20,0.35)'}} />
        {/* pliegue */}
        <div style={{position: 'absolute', left: 0, right: 0, top: 26, height: 2, background: 'rgba(90,60,20,0.35)'}} />
        {/* etiqueta pegada */}
        <div
          style={{
            position: 'absolute',
            left: 60,
            right: 60,
            top: 90,
            padding: '26px 30px',
            background: '#efe7d2',
            transform: `rotate(${(random(seed) - 0.5) * 2}deg)`,
            boxShadow: '0 3px 6px rgba(0,0,0,0.25)',
            fontFamily: fonts.typewriter,
            color: mx.ink,
          }}
        >
          <div style={{fontSize: 30, letterSpacing: 4, opacity: 0.8}}>ARCHIVO · MITOS DE MÉXICO</div>
          <div style={{fontSize: 62, fontWeight: 700, letterSpacing: 1, marginTop: 10, lineHeight: 1, whiteSpace: 'nowrap'}}>{l.label}</div>
          {l.sub && <div style={{fontSize: 40, marginTop: 18, lineHeight: 1.2}}>{l.sub}</div>}
        </div>
        {l.stamp && (
          <div
            style={{
              position: 'absolute',
              right: 50,
              bottom: 60,
              transform: 'rotate(-9deg)',
              border: `7px solid ${mx.terracota}`,
              color: mx.terracota,
              padding: '8px 22px',
              fontFamily: fonts.typewriter,
              fontWeight: 700,
              fontSize: 58,
              letterSpacing: 4,
              opacity: 0.88,
              mixBlendMode: 'multiply',
            }}
          >
            {l.stamp}
          </div>
        )}
      </div>
    </div>
  );
};
