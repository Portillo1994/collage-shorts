import React from 'react';
import {Easing, Img, interpolate, random, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import type {Art, ClippingLayer} from '../types';
import {tornPolygon} from '../lib/torn';
import {fonts} from '../theme';
import {PaperFibers} from './Textures';
import {Pin, ShipArt, Tape} from './Expediente';

const INK = '#231d16';
const SHADOW = 'drop-shadow(0 14px 16px rgba(20,12,4,0.42)) drop-shadow(0 2px 2px rgba(20,12,4,0.35))';

/** Corte de tijera: lados casi rectos hechos en 2–4 tijeretazos, esquinas que no cuadran del todo. */
export function scissorsPolygon(w: number, h: number, seed: string): string {
  const r = (k: string, a: number) => (random(`${seed}-${k}`) - 0.5) * 2 * a;
  const corners: Array<[number, number]> = [
    [6 + r('c0x', 5), 6 + r('c0y', 5)],
    [w - 6 + r('c1x', 5), 6 + r('c1y', 5)],
    [w - 6 + r('c2x', 5), h - 6 + r('c2y', 5)],
    [6 + r('c3x', 5), h - 6 + r('c3y', 5)],
  ];
  const pts: Array<[number, number]> = [];
  for (let e = 0; e < 4; e++) {
    const [ax, ay] = corners[e];
    const [bx, by] = corners[(e + 1) % 4];
    const cuts = 2 + Math.floor(random(`${seed}-n${e}`) * 3);
    // normal hacia adentro
    const len = Math.hypot(bx - ax, by - ay);
    const nx = -(by - ay) / len;
    const ny = (bx - ax) / len;
    for (let i = 0; i < cuts; i++) {
      const t = i / cuts + (i ? r(`t${e}${i}`, 0.06) : 0);
      const off = i ? Math.abs(r(`o${e}${i}`, 3.5)) : 0;
      pts.push([ax + (bx - ax) * t + nx * off, ay + (by - ay) * t + ny * off]);
    }
  }
  return `polygon(${pts.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(',')})`;
}

/** Tinta que se corre un poco y presión irregular, como impresión de tipos móviles. */
const InkFilter: React.FC<{id: string; seed: number}> = ({id, seed}) => (
  <svg width={0} height={0} style={{position: 'absolute'}}>
    <filter id={id} x="-2%" y="-2%" width="104%" height="104%">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={seed} result="n" />
      <feDisplacementMap in="SourceGraphic" in2="n" scale={1.6} xChannelSelector="R" yChannelSelector="G" result="d" />
      <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves={2} seed={seed + 7} result="p" />
      <feColorMatrix in="p" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.7 1.3" result="pm" />
      <feComposite in="d" in2="pm" operator="in" />
    </filter>
  </svg>
);

/** Papel viejo: amarillo hacia las orillas, manchas de humedad, desgaste y doblez. */
const AgedPaper: React.FC<{w: number; h: number; age: number; seed: string; fold?: 'h' | 'v'; base?: string}> = ({
  w,
  h,
  age,
  seed,
  fold,
  base = '#e9dfc6',
}) => {
  const spots = Math.round(4 + age * 10);
  return (
    <>
      <div style={{position: 'absolute', inset: 0, background: base}} />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: `radial-gradient(ellipse at 50% 45%, rgba(255,250,235,${0.35 - age * 0.2}) 0%, rgba(176,132,64,0) 55%, rgba(150,104,40,${0.25 + age * 0.35}) 100%)`,
        }}
      />
      <svg width={w} height={h} style={{position: 'absolute', inset: 0}}>
        {Array.from({length: spots}).map((_, i) => {
          const cx = random(`${seed}-fx${i}`) * w;
          const cy = random(`${seed}-fy${i}`) * h;
          const rr = 4 + random(`${seed}-fr${i}`) ** 3 * 46;
          return <circle key={i} cx={cx} cy={cy} r={rr} fill="#8a5a22" opacity={0.05 + age * 0.08} />;
        })}
        {fold === 'h' && (
          <>
            <rect x={0} y={h * 0.52 - 1} width={w} height={2} fill="#fff8e6" opacity={0.55} />
            <rect x={0} y={h * 0.52 + 1} width={w} height={6} fill="#6b4a20" opacity={0.12} />
          </>
        )}
        {fold === 'v' && (
          <>
            <rect y={0} x={w * 0.5 - 1} height={h} width={2} fill="#fff8e6" opacity={0.55} />
            <rect y={0} x={w * 0.5 + 1} height={h} width={6} fill="#6b4a20" opacity={0.12} />
          </>
        )}
      </svg>
      <PaperFibers opacity={0.45} />
    </>
  );
};

export const ClippingBody: React.FC<{l: ClippingLayer; seed: string}> = ({l, seed}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {w, h} = l;
  const age = l.age ?? 0.6;
  const clip = l.edge === 'torn' ? tornPolygon(w, h, `${seed}-t`, undefined, 4, 16) : scissorsPolygon(w, h, seed);
  const filterId = `ink-${seed}`.replace(/[^a-z0-9-]/gi, '');
  const pad = l.imgMode === 'scan' && !l.headline && !l.body ? 0 : 34;
  const hasText = Boolean(l.headline || l.body || l.kicker);
  const imgH = l.src || l.art ? (l.imgH ?? (hasText ? h * 0.45 : h - pad * 2 - (l.caption ? 74 : 0) - (l.credit ? 44 : 0))) : 0;

  // círculo de plumón que se dibuja
  const circ = l.circle;
  const cp = circ
    ? interpolate(frame / fps, [circ.at ?? 0.3, (circ.at ?? 0.3) + 0.45], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: Easing.out(Easing.cubic),
      })
    : 0;

  const underline = interpolate(frame / fps, [l.underlineAt ?? 0, (l.underlineAt ?? 0) + 0.4], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const inkText: React.CSSProperties = {filter: `url(#${filterId})`};

  const image = l.art ? (
    <PrintArt art={l.art} w={w - pad * 2} h={imgH} seed={seed} />
  ) : l.src ? (
    l.crop ? (
      <CroppedImg src={l.src} crop={l.crop} w={w - pad * 2} h={imgH} mode={l.imgMode} />
    ) : (
      <Img
        src={staticFile(l.src)}
        style={{
          width: '100%',
          height: imgH,
          objectFit: l.imgMode === 'scan' ? 'cover' : 'contain',
          mixBlendMode: 'multiply',
          display: 'block',
        }}
      />
    )
  ) : null;

  return (
    <div style={{position: 'relative', width: w, height: h, filter: SHADOW}}>
      <InkFilter id={filterId} seed={Math.floor(random(seed) * 90)} />
      <div style={{position: 'absolute', inset: 0, clipPath: clip, overflow: 'hidden'}}>
        <AgedPaper w={w} h={h} age={age} seed={seed} fold={l.fold} />
        <div
          style={{
            position: 'absolute',
            inset: pad,
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
            color: INK,
          }}
        >
          {l.kicker && (
            <div
              style={{...inkText, 
                fontFamily: fonts.fellSC,
                fontSize: 30,
                letterSpacing: 3,
                textAlign: 'center',
                borderTop: `3px double ${INK}`,
                borderBottom: `1px solid ${INK}`,
                padding: '6px 0',
              }}
            >
              {l.kicker}
            </div>
          )}
          {l.headline && (
            <div style={{...inkText, fontFamily: fonts.oldstd, fontWeight: 700, fontSize: 64, lineHeight: 1.02, textAlign: 'center', textTransform: 'uppercase', letterSpacing: 1}}>
              {l.headline}
            </div>
          )}
          {image && <div style={{position: 'relative', mixBlendMode: 'multiply', flexShrink: 0}}>{image}</div>}
          {l.caption && (
            <div style={{...inkText, fontFamily: fonts.fell, fontStyle: 'italic', fontSize: 32, textAlign: 'center', lineHeight: 1.15}}>{l.caption}</div>
          )}
          {l.quote && (
            <div style={{flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', ...inkText}}>
              <span style={{position: 'relative', fontFamily: fonts.fell, fontStyle: 'italic', fontSize: 78, lineHeight: 1}}>
                {l.quote}
                {l.underlineAt !== undefined && (
                  <svg width="100%" height={24} viewBox="0 0 100 24" preserveAspectRatio="none" style={{position: 'absolute', left: 0, bottom: -18, overflow: 'visible'}}>
                    <path
                      d="M2 14 C 25 8, 55 18, 98 9"
                      fill="none"
                      stroke="#a8452e"
                      strokeWidth={5}
                      vectorEffect="non-scaling-stroke"
                      strokeLinecap="round"
                      pathLength={1}
                      strokeDasharray={1}
                      strokeDashoffset={1 - underline}
                    />
                  </svg>
                )}
              </span>
            </div>
          )}
          {l.body && (
            <div
              lang="es"
              style={{
                ...inkText,
                fontFamily: fonts.fell,
                fontSize: 30,
                lineHeight: 1.22,
                textAlign: 'justify',
                hyphens: 'auto',
                columnCount: l.columns ?? 2,
                columnGap: 28,
                columnRule: `1px solid rgba(35,29,22,0.5)`,
                flex: 1,
                overflow: 'hidden',
              }}
            >
              <span style={{float: 'left', fontFamily: fonts.oldstd, fontWeight: 700, fontSize: 92, lineHeight: 0.8, padding: '6px 8px 0 0'}}>
                {l.body.charAt(0)}
              </span>
              {l.body.slice(1)}
            </div>
          )}
          {l.credit && (
            <div style={{...inkText, marginTop: 'auto', fontFamily: fonts.fell, fontStyle: 'italic', fontSize: 22, opacity: 0.75, textAlign: 'right'}}>{l.credit}</div>
          )}
        </div>
        {/* desgaste por encima de la tinta */}
        <div style={{position: 'absolute', inset: 0, boxShadow: `inset 0 0 ${18 + age * 22}px rgba(120,80,30,${0.12 + age * 0.18})`}} />
      </div>
      {circ && cp > 0 && (
        <svg width={w} height={h} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
          <path
            d={handEllipse(circ.x * w, circ.y * h, circ.rx * w, circ.ry * h, seed)}
            fill="none"
            stroke="#b3261e"
            strokeWidth={7}
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray={1}
            strokeDashoffset={1 - cp}
            opacity={0.88}
          />
        </svg>
      )}
      {l.tape && (
        <>
          <Tape w={150} rotate={-28} style={{left: -44, top: 4}} />
          <Tape w={150} rotate={-28} style={{right: -44, bottom: 10}} />
        </>
      )}
      {l.pin && <Pin style={{left: w / 2 - 22, top: -8}} />}
    </div>
  );
};

/** Muestra solo una parte del escaneo (crop en fracciones). */
const CroppedImg: React.FC<{src: string; crop: [number, number, number, number]; w: number; h: number; mode?: string}> = ({
  src,
  crop,
  w,
  h,
}) => {
  const [cx, cy, cw, ch] = crop;
  const sw = w / cw;
  const sh = h / ch;
  return (
    <div style={{position: 'relative', width: w, height: h, overflow: 'hidden'}}>
      <Img
        src={staticFile(src)}
        style={{position: 'absolute', left: -cx * sw, top: -cy * sh, width: sw, height: sh, mixBlendMode: 'multiply'}}
      />
    </div>
  );
};

/** Óvalo de plumón que no cierra perfecto, con un poco de sobretrazo. */
function handEllipse(cx: number, cy: number, rx: number, ry: number, seed: string) {
  const n = 40;
  const pts: string[] = [];
  for (let i = 0; i <= n + 5; i++) {
    const a = -Math.PI * 0.6 + (i / n) * Math.PI * 2;
    const wob = 1 + (random(`${seed}-e${i % n}`) - 0.5) * 0.06 + i * 0.002;
    pts.push(`${(cx + Math.cos(a) * rx * wob).toFixed(1)},${(cy + Math.sin(a) * ry * wob).toFixed(1)}`);
  }
  return `M${pts.join(' L')}`;
}

/** Ilustración dibujada como grabado impreso: cielo rayado, humo, barcos y un segundo color (terracota) para el fuego. */
const PrintArt: React.FC<{art: Art; w: number; h: number; seed: string}> = ({art, w, h, seed}) => {
  const frame = useCurrentFrame();
  const id = `pa-${seed}`.replace(/[^a-z0-9-]/gi, '');
  const smoke = (frame / 30) * 6;
  return (
    <div style={{position: 'relative', width: w, height: h, overflow: 'hidden', mixBlendMode: 'multiply'}}>
      <svg width={w} height={h} style={{position: 'absolute', inset: 0}}>
        <defs>
          <pattern id={`${id}-h`} width={7} height={7} patternUnits="userSpaceOnUse" patternTransform="rotate(-8)">
            <line x1={0} y1={3.5} x2={7} y2={3.5} stroke={INK} strokeWidth={1.3} />
          </pattern>
          <linearGradient id={`${id}-g`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity={0.15} />
            <stop offset="0.55" stopColor="#fff" stopOpacity={0.85} />
            <stop offset="1" stopColor="#fff" stopOpacity={1} />
          </linearGradient>
          <mask id={`${id}-m`}>
            <rect width={w} height={h} fill={`url(#${id}-g)`} />
          </mask>
          <radialGradient id={`${id}-glow`} cx="0.5" cy="0.62" r="0.5">
            <stop offset="0" stopColor="#a8452e" stopOpacity={0.55} />
            <stop offset="1" stopColor="#a8452e" stopOpacity={0} />
          </radialGradient>
        </defs>
        {/* cielo grabado: rayado más denso arriba */}
        <rect width={w} height={h * 0.72} fill={`url(#${id}-h)`} opacity={0.75} />
        <rect width={w} height={h * 0.72} fill="#fff" mask={`url(#${id}-m)`} opacity={0.6} />
        {/* resplandor del incendio (segunda tinta) */}
        <ellipse cx={w * 0.5} cy={h * 0.6} rx={w * 0.55} ry={h * 0.42} fill={`url(#${id}-glow)`} />
        {/* humo */}
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <ellipse
            key={i}
            cx={w * (0.3 + i * 0.09) + Math.sin(i * 2 + frame / 40) * 10}
            cy={h * (0.42 - i * 0.07) - smoke * (0.4 + i * 0.1)}
            rx={w * (0.09 + i * 0.03)}
            ry={h * (0.05 + i * 0.012)}
            fill="none"
            stroke={INK}
            strokeWidth={2}
            opacity={0.55 - i * 0.06}
          />
        ))}
        {/* mar rayado */}
        {Array.from({length: 14}, (_, i) => (
          <line
            key={i}
            x1={0}
            x2={w}
            y1={h * 0.8 + i * (h * 0.2 / 14)}
            y2={h * 0.8 + i * (h * 0.2 / 14) + 3}
            stroke={INK}
            strokeWidth={1 + i * 0.12}
            opacity={0.65}
          />
        ))}
      </svg>
      <div style={{position: 'absolute', left: w * 0.02, top: h * 0.36, opacity: 0.9}}>
        <ShipArt art={{...art, fire: true}} w={w * 0.36} h={w * 0.36 * 0.85} seed={`${seed}-b1`} />
      </div>
      <div style={{position: 'absolute', left: w * 0.62, top: h * 0.4, opacity: 0.9}}>
        <ShipArt art={{...art, fire: true}} w={w * 0.34} h={w * 0.34 * 0.85} seed={`${seed}-b2`} />
      </div>
      <div style={{position: 'absolute', left: w * 0.18, top: h * 0.3}}>
        <ShipArt art={{...art, fire: true}} w={w * 0.64} h={w * 0.64 * 0.85} seed={`${seed}-b0`} />
      </div>
      {/* trama de impresión encima */}
      <svg width={w} height={h} style={{position: 'absolute', inset: 0, opacity: 0.22}}>
        <defs>
          <pattern id={`${id}-d`} width={6} height={6} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <circle cx={3} cy={3} r={1.2} fill={INK} />
          </pattern>
        </defs>
        <rect width={w} height={h} fill={`url(#${id}-d)`} />
      </svg>
    </div>
  );
};
