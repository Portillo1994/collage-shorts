import React from 'react';
import {Easing, interpolate, random, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import type {ClapperLayer, ClockLayer, EqLayer, GeoMapLayer, VinylLayer, WristbandLayer} from '../types';
import {clamp, onTwos} from '../lib/anim';
import {tornPolygon} from '../lib/torn';
import {fonts, mx} from '../theme';
import {PaperFibers} from './Textures';
import {Pin} from './Expediente';
import geo from '../data/geo.json';

const SOFT_SHADOW = 'drop-shadow(0 12px 16px rgba(10,6,2,0.45)) drop-shadow(0 2px 3px rgba(10,6,2,0.35))';
const CUT = 'drop-shadow(5px 0 0 #f4eedf) drop-shadow(-5px 0 0 #f4eedf) drop-shadow(0 5px 0 #f4eedf) drop-shadow(0 -5px 0 #f4eedf)';

/* ------------------------------------------------------------------ vinilo */

/** Velocidad del plato (0–1) en el segundo t: frena al levantar el brazo y arranca al bajarlo. */
function platterSpeed(l: VinylLayer, t: number) {
  let v = l.stopped ? 0 : 1;
  if (l.armUpAt !== undefined && t >= l.armUpAt) v = Math.max(0, 1 - (t - l.armUpAt) / 0.9);
  if (l.armDownAt !== undefined && t >= l.armDownAt) v = Math.min(1, (t - l.armDownAt) / 0.5);
  return v;
}

/** Ángulo acumulado del disco (grados) en el cuadro `frame`. */
function platterAngle(l: VinylLayer, frame: number, fps: number) {
  const degPerFrame = ((l.rpm ?? 33) * 360) / 60 / fps;
  let a = 0;
  for (let f = 0; f < frame; f++) a += degPerFrame * platterSpeed(l, f / fps);
  return a;
}

/** Posición del brazo: 0 = en reposo (fuera del disco), 1 = tocando. */
function armPos(l: VinylLayer, t: number) {
  let p = l.stopped ? 0 : 1;
  if (l.armUpAt !== undefined && t >= l.armUpAt) p = 1 - interpolate(t - l.armUpAt, [0.1, 0.6], [0, 1], clamp);
  if (l.armDownAt !== undefined && t >= l.armDownAt) p = interpolate(t - l.armDownAt, [0, 0.45], [0, 1], clamp);
  return p;
}

const Record: React.FC<{size: number; angle: number; l: VinylLayer; seed: string}> = ({size, angle, l, seed}) => {
  const r = size / 2;
  const labelR = r * 0.34;
  const id = `v-${seed}`.replace(/[^a-zA-Z0-9-]/g, '');
  return (
    <div style={{position: 'absolute', left: -r, top: -r, width: size, height: size}}>
      <svg width={size} height={size} style={{position: 'absolute', inset: 0, transform: `rotate(${angle}deg)`}}>
        <defs>
          <radialGradient id={`${id}-g`}>
            <stop offset="0.3" stopColor="#1d1c1f" />
            <stop offset="1" stopColor="#0c0b0d" />
          </radialGradient>
        </defs>
        <circle cx={r} cy={r} r={r} fill={`url(#${id}-g)`} />
        {/* surcos */}
        {Array.from({length: 26}).map((_, i) => (
          <circle
            key={i}
            cx={r}
            cy={r}
            r={labelR + 14 + i * ((r - labelR - 24) / 26)}
            fill="none"
            stroke="rgba(255,255,255,0.07)"
            strokeWidth={i % 6 === 5 ? 3.2 : 1.2}
          />
        ))}
        {/* etiqueta */}
        <circle cx={r} cy={r} r={labelR} fill={l.labelColor ?? mx.terracota} />
        <circle cx={r} cy={r} r={labelR - 9} fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth={2} />
        {l.label && (
          <text
            x={r}
            y={r - labelR * 0.28}
            textAnchor="middle"
            fontFamily={fonts.extended}
            fontWeight={800}
            fontSize={labelR * 0.3}
            fill="#f4eedf"
            letterSpacing={2}
          >
            {l.label}
          </text>
        )}
        {l.sub && (
          <text x={r} y={r + labelR * 0.52} textAnchor="middle" fontFamily={fonts.mono} fontSize={labelR * 0.17} fill="#f4eedf" opacity={0.9}>
            {l.sub}
          </text>
        )}
        <circle cx={r} cy={r} r={size * 0.012} fill="#d9d6cf" />
      </svg>
      {/* brillo fijo: no gira con el disco, así se nota la vuelta */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: '50%',
          background:
            'conic-gradient(from 20deg, transparent 0deg, rgba(255,255,255,0.16) 12deg, transparent 34deg, transparent 180deg, rgba(255,255,255,0.12) 194deg, transparent 214deg)',
          WebkitMaskImage: `radial-gradient(circle, transparent ${labelR + 6}px, #000 ${labelR + 8}px)`,
          maskImage: `radial-gradient(circle, transparent ${labelR + 6}px, #000 ${labelR + 8}px)`,
        }}
      />
    </div>
  );
};

export const VinylBody: React.FC<{l: VinylLayer; seed: string}> = ({l, seed}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const angle = platterAngle(l, frame, fps);
  const size = l.size;
  if (!l.deck) {
    return (
      <div style={{position: 'absolute', left: size / 2, top: size / 2, filter: `${CUT} ${SOFT_SHADOW}`}}>
        <Record size={size} angle={angle} l={l} seed={seed} />
      </div>
    );
  }
  const W = size * 1.36;
  const H = size * 1.16;
  const cx = size * 0.08 + size * 0.5 + 24; // centro del plato
  const cy = H / 2;
  const arm = armPos(l, t);
  const pivot: [number, number] = [W - size * 0.15, size * 0.16];
  const armLen = size * 0.7;
  const armAngle = interpolate(arm, [0, 1], [2, 27]); // grados desde la vertical
  const lift = 1 - arm;
  return (
    <div style={{position: 'relative', width: W, height: H, filter: SOFT_SHADOW}}>
      {/* base */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: 26,
          background: 'linear-gradient(160deg, #3b3a3e 0%, #232226 55%, #1a191c 100%)',
          boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.12), inset 0 -3px 0 rgba(0,0,0,0.4)',
          border: '6px solid #f4eedf',
        }}
      />
      {/* plato con puntos de estrobo */}
      <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
        <circle cx={cx} cy={cy} r={size * 0.53} fill="#8d8b86" />
        <circle cx={cx} cy={cy} r={size * 0.515} fill="#b7b4ad" />
        {Array.from({length: 72}).map((_, i) => {
          const a = ((i * 5 + angle) * Math.PI) / 180;
          return <circle key={i} cx={cx + Math.cos(a) * size * 0.523} cy={cy + Math.sin(a) * size * 0.523} r={2.4} fill="#5a5853" />;
        })}
        {/* perilla de arranque y control de tono */}
        <circle cx={W - size * 0.14} cy={H - size * 0.13} r={size * 0.055} fill="#d9d6cf" stroke="#111" strokeWidth={3} />
        <rect x={W - size * 0.17} y={H * 0.46} width={size * 0.06} height={H * 0.3} rx={8} fill="#141316" />
        <rect x={W - size * 0.185} y={H * 0.58} width={size * 0.09} height={18} rx={4} fill="#d9d6cf" />
      </svg>
      <div style={{position: 'absolute', left: cx, top: cy}}>
        <Record size={size} angle={angle} l={l} seed={seed} />
      </div>
      {/* brazo: sombra y brazo */}
      {[0, 1].map((k) => (
        <svg
          key={k}
          width={W}
          height={H}
          style={{
            position: 'absolute',
            inset: 0,
            overflow: 'visible',
            transform: k === 0 ? `translate(${10 + lift * 22}px, ${14 + lift * 26}px)` : `translate(0px, ${-lift * 10}px)`,
            opacity: k === 0 ? 0.35 : 1,
          }}
        >
          <g transform={`rotate(${armAngle}, ${pivot[0]}, ${pivot[1]})`}>
            <line
              x1={pivot[0]}
              y1={pivot[1]}
              x2={pivot[0]}
              y2={pivot[1] + armLen}
              stroke={k === 0 ? '#000' : '#d9d6cf'}
              strokeWidth={13}
              strokeLinecap="round"
            />
            <rect x={pivot[0] - 22} y={pivot[1] + armLen - 6} width={44} height={56} rx={6} fill={k === 0 ? '#000' : '#26252a'} />
          </g>
          <circle cx={pivot[0]} cy={pivot[1]} r={size * 0.07} fill={k === 0 ? '#000' : '#c9c6bf'} stroke={k === 0 ? 'none' : '#111'} strokeWidth={4} />
          <rect x={pivot[0] - 22} y={pivot[1] - size * 0.15} width={44} height={size * 0.1} rx={6} fill={k === 0 ? '#000' : '#7a7873'} />
        </svg>
      ))}
    </div>
  );
};

/* ------------------------------------------------------------------ claqueta */

export const ClapperBody: React.FC<{l: ClapperLayer; seed: string}> = ({l}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const w = l.w;
  const bodyH = w * 0.62;
  const stickH = w * 0.14;
  const at = l.clapAt ?? 0.4;
  const open = interpolate(frame, [at * fps - 10, at * fps - 4, at * fps], [0, 1, 0], {
    ...clamp,
    easing: Easing.inOut(Easing.quad),
  });
  const rest = frame < at * fps - 10 ? 1 : open; // abierta hasta el golpe
  const stripes = (h: number) =>
    Array.from({length: 7}).map((_, i) => (
      <polygon
        key={i}
        points={`${i * (w / 6) - 30},${h} ${i * (w / 6) + 20},0 ${i * (w / 6) + 20 + w / 12},0 ${i * (w / 6) - 30 + w / 12},${h}`}
        fill="#f4eedf"
      />
    ));
  return (
    <div style={{position: 'relative', width: w, height: bodyH + stickH * 2, filter: `${CUT} ${SOFT_SHADOW}`}}>
      {/* palo de arriba (se abre) */}
      <svg
        width={w}
        height={stickH}
        style={{position: 'absolute', left: 0, top: 0, transformOrigin: `4% 100%`, transform: `rotate(${-24 * rest}deg)`}}
      >
        <rect width={w} height={stickH} fill="#141316" />
        {stripes(stickH)}
      </svg>
      <svg width={w} height={stickH} style={{position: 'absolute', left: 0, top: stickH + 2}}>
        <rect width={w} height={stickH} fill="#141316" />
        {stripes(stickH)}
      </svg>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: stickH * 2 + 4,
          width: w,
          height: bodyH,
          background: '#1b1a1d',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '0 36px',
          boxSizing: 'border-box',
          gap: 6,
        }}
      >
        {(l.lines ?? []).map((t, i) => (
          <div
            key={i}
            style={{
              fontFamily: fonts.script,
              fontSize: w * 0.105,
              color: '#f4eedf',
              borderBottom: '3px solid rgba(244,238,223,0.45)',
              lineHeight: 1.15,
              whiteSpace: 'nowrap',
            }}
          >
            {t}
          </div>
        ))}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ reloj */

export const ClockBody: React.FC<{l: ClockLayer; seed: string}> = ({l}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = l.size;
  const r = s / 2;
  const from = l.from ?? 0;
  const p = interpolate(frame, [(l.runAt ?? 0) * fps, ((l.runAt ?? 0) + (l.dur ?? 1.6)) * fps], [0, 1], {
    ...clamp,
    easing: Easing.inOut(Easing.cubic),
  });
  const hours = from + (l.to - from) * p;
  const hourDeg = (hours % 12) * 30;
  const minDeg = hours * 360;
  const a0 = ((from % 12) * 30 - 90) * (Math.PI / 180);
  const a1 = ((from + (l.to - from) * p) * 30 - 90) * (Math.PI / 180);
  const rr = r * 0.84;
  const large = (l.to - from) * p > 6 ? 1 : 0;
  const sector =
    p > 0.001
      ? `M${r},${r} L${r + Math.cos(a0) * rr},${r + Math.sin(a0) * rr} A${rr},${rr} 0 ${large} 1 ${r + Math.cos(a1) * rr},${r + Math.sin(a1) * rr} Z`
      : '';
  return (
    <svg width={s} height={s} style={{overflow: 'visible', filter: `${CUT} ${SOFT_SHADOW}`}}>
      <circle cx={r} cy={r} r={r} fill="#1b1a1d" />
      <circle cx={r} cy={r} r={r * 0.9} fill="#efe6d2" />
      {sector && <path d={sector} fill={l.color ?? mx.terracota} opacity={0.85} />}
      {Array.from({length: 12}).map((_, i) => {
        const a = (i * 30 * Math.PI) / 180;
        const r1 = r * (i % 3 === 0 ? 0.7 : 0.76);
        return (
          <line
            key={i}
            x1={r + Math.sin(a) * r1}
            y1={r - Math.cos(a) * r1}
            x2={r + Math.sin(a) * r * 0.84}
            y2={r - Math.cos(a) * r * 0.84}
            stroke="#1b1a1d"
            strokeWidth={i % 3 === 0 ? 9 : 5}
          />
        );
      })}
      <line x1={r} y1={r} x2={r} y2={r - r * 0.68} stroke="#1b1a1d" strokeWidth={8} strokeLinecap="round" transform={`rotate(${minDeg}, ${r}, ${r})`} />
      <line x1={r} y1={r} x2={r} y2={r - r * 0.46} stroke="#1b1a1d" strokeWidth={14} strokeLinecap="round" transform={`rotate(${hourDeg}, ${r}, ${r})`} />
      <circle cx={r} cy={r} r={14} fill={l.color ?? mx.terracota} stroke="#1b1a1d" strokeWidth={4} />
    </svg>
  );
};

/* ------------------------------------------------------------------ mapa */

type Region = {box: [number, number, number, number]; shapes: Array<{iso: string; polys: number[][][]}>};

function projector(region: Region, w: number, h: number) {
  const [a, b, c, d] = region.box;
  const k = Math.cos((((b + d) / 2) * Math.PI) / 180);
  const s = Math.max(w / ((c - a) * k), h / (d - b));
  const cx = (a + c) / 2;
  const cy = (b + d) / 2;
  return (lon: number, lat: number): [number, number] => [w / 2 + (lon - cx) * k * s, h / 2 - (lat - cy) * s];
}

export const GeoMapBody: React.FC<{l: GeoMapLayer; seed: string}> = ({l, seed}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {w, h} = l;
  const region = (geo as unknown as Record<string, Region>)[l.region];
  const P = projector(region, w, h);
  const id = `gm-${seed}`.replace(/[^a-zA-Z0-9-]/g, '');
  const hl = new Set(l.highlight ?? []);
  const pathOf = (polys: number[][][]) =>
    polys
      .map((ring) => ring.map(([lon, lat], i) => `${i ? 'L' : 'M'}${P(lon, lat)[0].toFixed(1)},${P(lon, lat)[1].toFixed(1)}`).join('') + 'Z')
      .join('');
  const route = l.route;
  let routeD = '';
  let rp = 0;
  if (route) {
    const [x1, y1] = P(...route.from);
    const [x2, y2] = P(...route.to);
    const mx2 = (x1 + x2) / 2;
    const my2 = (y1 + y2) / 2;
    const bend = route.bend ?? 0.25;
    const nx = -(y2 - y1) * bend;
    const ny = (x2 - x1) * bend;
    routeD = `M${x1},${y1} Q${mx2 + nx},${my2 + ny} ${x2},${y2}`;
    rp = interpolate(frame, [(route.at ?? 0) * fps, ((route.at ?? 0) + (route.dur ?? 1.2)) * fps], [0, 1], {
      ...clamp,
      easing: Easing.inOut(Easing.cubic),
    });
  }
  return (
    <div style={{position: 'relative', width: w, height: h, filter: SOFT_SHADOW}}>
      <div style={{position: 'absolute', inset: 0, clipPath: tornPolygon(w, h, seed, undefined, 10), background: '#b9c7c4', overflow: 'hidden'}}>
        <svg width={w} height={h} style={{position: 'absolute', inset: 0}}>
          <defs>
            <pattern id={`${id}-waves`} width={80} height={46} patternUnits="userSpaceOnUse">
              <path d="M6,24 q10,-8 20,0 t20,0" fill="none" stroke={l.sea ? '#ffffff' : '#2A241C'} strokeWidth={2} opacity={l.sea ? 0.14 : 0.18} />
            </pattern>
            <mask id={`${id}-m`}>
              <path d={routeD} stroke="#fff" strokeWidth={30} fill="none" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - rp} />
            </mask>
          </defs>
          <rect width={w} height={h} fill={l.sea ?? '#b9c7c4'} />
          <rect width={w} height={h} fill={`url(#${id}-waves)`} />
          {region.shapes.map((s, i) => (
            <path
              key={i}
              d={pathOf(s.polys)}
              fill={hl.has(s.iso) ? l.hlColor ?? '#e3b04b' : l.land ?? '#e9dfc6'}
              stroke="#2A241C"
              strokeWidth={2.4}
              strokeLinejoin="round"
            />
          ))}
          {route && rp > 0 && (
            <g mask={`url(#${id}-m)`}>
              <path d={routeD} fill="none" stroke={l.routeColor ?? mx.terracota} strokeWidth={8} strokeDasharray="18 14" strokeLinecap="round" />
            </g>
          )}
        </svg>
        <PaperFibers opacity={0.45} />
      </div>
      {(l.pins ?? []).map((pin, i) => {
        const f = frame - Math.round((pin.at ?? 0) * fps);
        if (f < 0) return null;
        const sc = interpolate(f, [0, 8], [0, 1], {...clamp, easing: Easing.out(Easing.back(2.2))});
        const [px, py] = P(pin.lon, pin.lat);
        const left = pin.side === 'left';
        return (
          <div key={i} style={{position: 'absolute', left: px, top: py}}>
            <div style={{transform: `scale(${sc})`, transformOrigin: '0 0'}}>
              <Pin color={pin.color} style={{left: -22, top: -34}} />
              <div
                style={{
                  position: 'absolute',
                  top: -36,
                  ...(left ? {right: 34} : {left: 34}),
                  whiteSpace: 'nowrap',
                  background: '#16130f',
                  color: '#f4eedf',
                  padding: '8px 16px',
                  fontFamily: fonts.typewriter,
                  fontWeight: 700,
                  fontSize: 38,
                  boxShadow: '0 6px 12px rgba(0,0,0,0.35)',
                  transform: `rotate(${(random(`${seed}-p${i}`) - 0.5) * 5}deg)`,
                }}
              >
                {pin.label}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

/* ------------------------------------------------------------------ ecualizador */

export const EqBody: React.FC<{l: EqLayer; seed: string}> = ({l, seed}) => {
  const frame = onTwos(useCurrentFrame());
  const {fps} = useVideoConfig();
  const n = l.bars ?? 14;
  const bw = l.w / n;
  const beat = (60 / (l.bpm ?? 122)) * fps;
  const kick = Math.exp(-((frame % beat) / beat) * 4);
  return (
    <svg width={l.w} height={l.h} style={{overflow: 'visible', filter: `${CUT} ${SOFT_SHADOW}`}}>
      {Array.from({length: n}).map((_, i) => {
        const low = 1 - i / n; // graves a la izquierda: saltan con el bombo
        const wob = 0.5 + 0.5 * Math.sin(frame / (3 + random(`${seed}-f${i}`) * 4) + i * 1.3);
        const v = Math.min(1, 0.18 + kick * low * 0.7 + wob * 0.35 * (0.4 + random(`${seed}-a${i}`)));
        const bh = l.h * v;
        return <rect key={i} x={i * bw + bw * 0.12} y={l.h - bh} width={bw * 0.76} height={bh} fill={l.color ?? mx.terracota} />;
      })}
    </svg>
  );
};

/* ------------------------------------------------------------------ pulsera de evento */

/** Caja de la pulsera: ancho w, alto 0.62·w. */
export const wristbandBox = (w: number): [number, number] => [w, Math.round(w * 0.62)];

/**
 * Pulsera de tela vista en perspectiva (anillo inclinado): mitad de atrás oscura, mitad de enfrente con franjas
 * y texto tejido. En `closeAt` el broche se aprieta: el anillo se cierra un poco y la cola se jala.
 */
export const WristbandBody: React.FC<{l: WristbandLayer; seed: string}> = ({l, seed}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const [W0, H0] = wristbandBox(l.w);
  const [fabric, stripe, ink] = l.colors ?? ['#ff3d8b', '#e6ff3a', '#f3f2ee'];
  const k = l.closeAt === undefined ? 1 : spring({frame: frame - Math.round(l.closeAt * fps), fps, config: {damping: 11, stiffness: 160}});
  const cx = W0 / 2;
  const cy = H0 * 0.46;
  const rx = (l.w / 2) * 0.86 * (1.1 - 0.1 * k);
  const ry = rx * 0.34;
  const bh = l.w * 0.13;
  const id = `wb-${seed}`.replace(/[^a-zA-Z0-9-]/g, '');
  const pt = (a: number, off: number) => [cx + rx * Math.cos(a), cy + ry * Math.sin(a) + off] as const;
  const arc = (a0: number, a1: number, off: number) => {
    const n = 48;
    return Array.from({length: n + 1}, (_, i) => pt(a0 + ((a1 - a0) * i) / n, off));
  };
  const band = (a0: number, a1: number) => {
    const top = arc(a0, a1, -bh / 2);
    const bot = arc(a1, a0, bh / 2);
    return 'M' + [...top, ...bot].map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L') + 'Z';
  };
  const center = (a0: number, a1: number, off = 0) =>
    'M' + arc(a0, a1, off).map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L');
  // broche: enfrente a la derecha; la cola sale hacia abajo-derecha y se acorta al apretar
  const ca = Math.PI * 0.2;
  const [bx, by] = pt(ca, 0);
  const tang = (Math.atan2(ry * Math.cos(ca), -rx * Math.sin(ca)) * 180) / Math.PI + 180;
  const tail = l.w * (0.34 - 0.2 * k);
  return (
    <div style={{width: W0, height: H0, filter: SOFT_SHADOW}}>
      <svg width={W0} height={H0} style={{overflow: 'visible'}}>
        <defs>
          <pattern id={`${id}-weave`} width={14} height={14} patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
            <rect width={14} height={14} fill={fabric} />
            <rect width={7} height={14} fill="#000" opacity={0.08} />
          </pattern>
        </defs>
        {/* mitad de atrás (por dentro, más oscura) */}
        <path d={band(Math.PI, Math.PI * 2)} fill={fabric} />
        <path d={band(Math.PI, Math.PI * 2)} fill="#000" opacity={0.45} />
        {/* cola suelta que sale del broche */}
        <g transform={`translate(${bx},${by}) rotate(${tang - 180 + 28})`}>
          <rect x={0} y={-bh / 2} width={tail + 40} height={bh} fill={`url(#${id}-weave)`} />
          <rect x={0} y={-bh / 2 + bh * 0.12} width={tail + 40} height={bh * 0.08} fill={stripe} />
          <rect x={0} y={bh / 2 - bh * 0.2} width={tail + 40} height={bh * 0.08} fill={stripe} />
          <path d={`M${tail + 40},${-bh / 2} l${bh * 0.35},${bh / 2} l${-bh * 0.35},${bh / 2} Z`} fill={fabric} />
        </g>
        {/* mitad de enfrente: tela tejida con franjas y texto */}
        <path d={band(0, Math.PI)} fill={`url(#${id}-weave)`} />
        <path d={center(0.02, Math.PI - 0.02, -bh * 0.36)} fill="none" stroke={stripe} strokeWidth={bh * 0.08} />
        <path d={center(0.02, Math.PI - 0.02, bh * 0.36)} fill="none" stroke={stripe} strokeWidth={bh * 0.08} />
        <path id={`${id}-txt`} d={center(Math.PI - 0.05, 0.05, bh * 0.17)} fill="none" />
        <text
          fontFamily={fonts.typewriter}
          fontWeight={700}
          fontSize={bh * 0.36}
          letterSpacing={bh * 0.03}
          fill={ink}
          textAnchor="middle"
        >
          <textPath href={`#${id}-txt`} startOffset="50%">
            {l.text}
          </textPath>
        </text>
        {/* sombra donde la tela da la vuelta */}
        <path d={band(-0.02, 0.35)} fill="#000" opacity={0.18} />
        <path d={band(Math.PI - 0.35, Math.PI + 0.02)} fill="#000" opacity={0.18} />
        {/* broche de plástico */}
        <g transform={`translate(${bx},${by}) rotate(${tang})`}>
          <rect x={-bh * 0.45} y={-bh * 0.72} width={bh * 0.9} height={bh * 1.44} rx={bh * 0.2} fill="#1a1720" />
          <rect x={-bh * 0.32} y={-bh * 0.6} width={bh * 0.18} height={bh * 1.2} rx={bh * 0.08} fill="#ffffff" opacity={0.28} />
          <circle cx={bh * 0.12} cy={0} r={bh * 0.12} fill={stripe} opacity={0.9} />
        </g>
      </svg>
    </div>
  );
};
