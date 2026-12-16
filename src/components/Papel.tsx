/* Dibujos de papel recortado hechos en código (capa `drawing`).
 * Estilo lámina de diccionario: crema, dorado y carbón, con tonos apagados de tierra, maíz y salvia.
 * Cada pieza es un recorte plano con borde claro de tijera y sombra corta (sin filtros: aguanta zooms de 8×).
 * Todo se mueve solo (fuego, vapor, granos, respiración), así ningún cuadro queda quieto. */
import React from 'react';
import {Easing, interpolate, random, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import type {DrawingLayer} from '../types';
import {fonts} from '../theme';

export const PC = {
  cream: '#EAE3D5',
  light: '#F3EEE4',
  fog: '#B8B3A5',
  gold: '#94773F',
  goldL: '#C2A468',
  ink: '#3B3631',
  line: '#CFC6B4',
  edge: '#F7F3EA',
  maize: '#D8B256',
  maizeD: '#B48A35',
  maizeL: '#EBCD80',
  toast: '#8E5A2B',
  terra: '#9C5B3B',
  terraD: '#74402A',
  clay: '#B9805A',
  clayL: '#CFA27E',
  straw: '#C8A25C',
  strawD: '#9E7C3E',
  sage: '#7D8463',
  sageD: '#5C6449',
  sageL: '#A6AA8B',
  skin: '#8E5E40',
  skinD: '#6E452D',
  hair: '#2C2723',
  white: '#F7F3EA',
  stone: '#8C857A',
  stoneD: '#6A645A',
  fire1: '#E2A24C',
  fire2: '#C4652E',
  fire3: '#F4D592',
  steel: '#AFAB9F',
  steelD: '#86827A',
  chile: '#A3452C',
  lime: '#8F9B55',
  sky: '#DCD6C8',
};

const clampX = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const SH = 'rgba(58,40,22,0.22)';

const useT = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return {t: frame / fps, frame, fps};
};

/** Borde de tijera: trazo claro detrás del relleno. */
const E = {stroke: PC.edge, strokeWidth: 5, paintOrder: 'stroke' as const, strokeLinejoin: 'round' as const};

/** Recorte con sombra corta: dibuja los hijos dos veces (sombra desplazada y pieza). */
const Cut: React.FC<{dx?: number; dy?: number; children: React.ReactNode}> = ({dx = 4, dy = 7, children}) => (
  <>
    <g className="pc-sh" transform={`translate(${dx},${dy})`}>
      {children}
    </g>
    {children}
  </>
);
const ShadowCss = () => (
  <style>{`.pc-sh *{fill:${SH}!important;stroke:${SH}!important}.pc-sh text{display:none}.pc-sh .pc-nosh{display:none}`}</style>
);

const Svg: React.FC<{w: number; h: number; vw: number; vh: number; children: React.ReactNode}> = ({w, h, vw, vh, children}) => (
  <svg width={w} height={h} viewBox={`0 0 ${vw} ${vh}`} style={{overflow: 'visible', display: 'block'}}>
    <ShadowCss />
    {children}
  </svg>
);

/* ------------------------------------------------------------------ piezas chicas */

/** Vapor: hilos que suben, se ondulan y se desvanecen en bucle. */
const Steam: React.FC<{x: number; y: number; n?: number; h?: number; spread?: number; width?: number; op?: number; speed?: number; color?: string; seed?: string}> = ({
  x,
  y,
  n = 3,
  h = 220,
  spread = 70,
  width = 12,
  op = 0.75,
  speed = 1,
  color = PC.white,
  seed = 's',
}) => {
  const {t} = useT();
  return (
    <g style={{pointerEvents: 'none'}}>
      {Array.from({length: n}).map((_, i) => {
        const ph = random(`${seed}-${i}`);
        const c = (t * 0.42 * speed + ph + i / n) % 1;
        const x0 = x + (i - (n - 1) / 2) * (spread / Math.max(1, n - 1)) * 2;
        const rise = c * h * 0.55;
        const pts: string[] = [];
        for (let k = 0; k <= 8; k++) {
          const u = k / 8;
          const px = x0 + Math.sin(u * 5 + t * 2.2 * speed + ph * 6) * (8 + u * 22);
          const py = y - rise - u * h * 0.6;
          pts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
        }
        return (
          <polyline
            key={i}
            points={pts.join(' ')}
            fill="none"
            stroke={color}
            strokeWidth={width * (1 - c * 0.4)}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={Math.sin(Math.PI * c) * op}
          />
        );
      })}
    </g>
  );
};

/** Llamas de papel: lenguas que titilan. */
const Flames: React.FC<{cx: number; by: number; w: number; h: number; k?: number}> = ({cx, by, w, h, k = 1}) => {
  const {t} = useT();
  const tongues = [
    {dx: -0.28, s: 0.7, c: PC.fire2},
    {dx: 0.3, s: 0.75, c: PC.fire2},
    {dx: 0, s: 1, c: PC.fire2},
    {dx: -0.12, s: 0.72, c: PC.fire1},
    {dx: 0.14, s: 0.68, c: PC.fire1},
    {dx: 0.0, s: 0.42, c: PC.fire3},
  ];
  return (
    <g>
      {tongues.map((tg, i) => {
        const fl = (0.82 + 0.13 * Math.sin(t * 9.3 + i * 1.7) + 0.07 * Math.sin(t * 23 + i * 3.1)) * k;
        const hw = (w / 2) * tg.s * 0.62;
        const bx = cx + tg.dx * w;
        const tip = bx + Math.sin(t * 5.1 + i) * w * 0.08;
        const hh = h * tg.s * fl;
        const d = `M${bx - hw},${by} C${bx - hw},${by - hh * 0.45} ${tip - hw * 0.25},${by - hh * 0.72} ${tip},${by - hh} C${tip + hw * 0.25},${by - hh * 0.72} ${bx + hw},${by - hh * 0.45} ${bx + hw},${by} Z`;
        return <path key={i} d={d} fill={tg.c} />;
      })}
    </g>
  );
};

/** Chispas que suben desde el fuego. */
const Sparks: React.FC<{cx: number; by: number; w: number; h: number; n?: number; seed?: string}> = ({cx, by, w, h, n = 9, seed = 'sp'}) => {
  const {t} = useT();
  return (
    <g>
      {Array.from({length: n}).map((_, i) => {
        const ph = random(`${seed}${i}`);
        const c = (t * (0.5 + ph * 0.4) + ph) % 1;
        const x = cx + (random(`${seed}x${i}`) - 0.5) * w + Math.sin(c * 7 + i) * 14;
        const y = by - c * h;
        return <circle key={i} cx={x} cy={y} r={3.5 * (1 - c) + 1} fill={i % 2 ? PC.fire3 : PC.fire1} opacity={1 - c} />;
      })}
    </g>
  );
};

/** Grano de maíz chico (óvalo con punta). */
const kernel = (cx: number, cy: number, s: number, rot: number) =>
  `M${cx},${cy} m${-0.9 * s},${-0.4 * s} c0,${-0.75 * s} ${1.8 * s},${-0.75 * s} ${1.8 * s},0 c0,${0.6 * s} ${-0.5 * s},${1.25 * s} ${-0.9 * s},${1.3 * s} c${-0.4 * s},${-0.05 * s} ${-0.9 * s},${-0.7 * s} ${-0.9 * s},${-1.3 * s} z`;

const Kernel: React.FC<{x: number; y: number; s: number; rot?: number; c?: string; toast?: number}> = ({x, y, s, rot = 0, c = PC.maize, toast = 0}) => (
  <g transform={`rotate(${rot} ${x} ${y})`}>
    <path d={kernel(x, y, s, rot)} fill={c} stroke={PC.edge} strokeWidth={Math.max(1.5, s * 0.14)} paintOrder="stroke" />
    <ellipse cx={x - s * 0.2} cy={y - s * 0.5} rx={s * 0.35} ry={s * 0.2} fill={PC.maizeL} opacity={0.8} />
    {toast > 0 && <ellipse cx={x + s * 0.25} cy={y + s * 0.15} rx={s * 0.4 * toast} ry={s * 0.3 * toast} fill={PC.toast} opacity={0.75} />}
  </g>
);

/* ------------------------------------------------------------------ portada: título y lámina */

const TitleBody: React.FC<{l: DrawingLayer}> = ({l}) => {
  const {frame, fps, t} = useT();
  const p = l.p ?? {};
  const kicker: string = p.kicker ?? '¿POR QUÉ DECIMOS';
  const word: string = p.word ?? '«esquite»?';
  const start = Math.round((p.at ?? 0) * fps);
  const f = frame - start;
  const chars = [...word];
  const ruleP = interpolate(f, [8, 24], [0, 1], {...clampX, easing: Easing.out(Easing.cubic)});
  const kp = spring({frame: f + 4, fps, config: {damping: 18, stiffness: 120}});
  return (
    <div style={{width: l.w, height: l.h, position: 'relative', textAlign: 'center'}}>
      <div
        style={{
          fontFamily: fonts.oldstd,
          fontSize: p.kickerSize ?? 50,
          letterSpacing: '0.2em',
          color: PC.ink,
          opacity: 0.4 + 0.6 * kp,
          transform: `translateY(${(1 - kp) * -26}px)`,
          whiteSpace: 'nowrap',
        }}
      >
        {kicker}
      </div>
      <div style={{fontFamily: fonts.playfair, fontStyle: 'italic', fontWeight: 400, fontSize: p.size ?? 190, lineHeight: 1.12, whiteSpace: 'nowrap', marginTop: 6}}>
        {chars.map((ch, i) => {
          // las letras ya están en cuadro (tenues) en el frame 0 y caen girando una tras otra
          const s = spring({frame: f - i * 1.6 + 3, fps, config: {damping: 12, stiffness: 150, mass: 0.7}});
          const shine = ((t * 0.35 - i * 0.04) % 1.6 + 1.6) % 1.6;
          return (
            <span
              key={i}
              style={{
                display: 'inline-block',
                transform: `translateY(${(1 - s) * -150}px) rotate(${(1 - s) * (i % 2 ? 28 : -24)}deg) scale(${0.55 + 0.45 * s})`,
                opacity: 0.25 + 0.75 * Math.min(1, s),
                backgroundImage: `linear-gradient(100deg, ${PC.gold} 0%, ${PC.gold} ${(shine - 0.25) * 100}%, #D9BD80 ${shine * 100}%, ${PC.gold} ${(shine + 0.25) * 100}%, ${PC.gold} 100%)`,
                WebkitBackgroundClip: 'text',
                backgroundClip: 'text',
                color: 'transparent',
                paddingRight: ch === 'e' || ch === '»' ? 2 : 0,
              }}
            >
              {ch}
            </span>
          );
        })}
      </div>
      <div style={{margin: '18px auto 0', height: 2, width: `${ruleP * (p.rule ?? 600)}px`, background: PC.line}} />
    </div>
  );
};

/** Marco de lámina con «FIG. n — NOMBRE» y «PL. n»; el marco se dibuja solo. */
const LaminaBody: React.FC<{l: DrawingLayer}> = ({l}) => {
  const {frame, fps} = useT();
  const p = l.p ?? {};
  const f = frame - Math.round((p.drawAt ?? 0) * fps);
  const d = interpolate(f, [0, p.drawDur ?? 22], [p.from ?? 0.15, 1], {...clampX, easing: Easing.out(Easing.cubic)});
  const per = 2 * (l.w + l.h);
  const lab = interpolate(f, [6, 18], [0, 1], clampX);
  return (
    <div style={{width: l.w, height: l.h, position: 'relative'}}>
      <div style={{position: 'absolute', inset: 0, background: p.fill ?? 'radial-gradient(ellipse at 50% 55%, rgba(246,242,234,0.9), rgba(236,229,216,0.55) 70%)'}} />
      <svg width={l.w} height={l.h} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
        <rect x={1} y={1} width={l.w - 2} height={l.h - 2} fill="none" stroke={p.stroke ?? PC.line} strokeWidth={3} strokeDasharray={per} strokeDashoffset={per * (1 - d)} />
        {p.scale !== false && (
          <path
            d={`M${l.w - 210},${l.h - 70} v14 h135 v-14`}
            fill="none"
            stroke={PC.ink}
            strokeOpacity={0.7}
            strokeWidth={3}
            opacity={lab}
          />
        )}
      </svg>
      {[
        {txt: p.fig ?? 'FIG. 1', side: 'left' as const},
        {txt: p.pl ?? 'PL. I', side: 'right' as const},
      ].map((o) => (
        <div
          key={o.side}
          style={{
            position: 'absolute',
            top: 38,
            [o.side]: 44,
            fontFamily: fonts.oldstd,
            fontSize: p.labelSize ?? 34,
            letterSpacing: '0.16em',
            color: PC.ink,
            opacity: lab,
            whiteSpace: 'nowrap',
          }}
        >
          {o.txt}
        </div>
      ))}
    </div>
  );
};

/** Ficha de diccionario: palabra en dorado cursiva, pronunciación, glosa y fuente. */
const CardBody: React.FC<{l: DrawingLayer}> = ({l}) => {
  const {frame, fps} = useT();
  const p = l.p ?? {};
  const f = frame - Math.round((l.at ?? 0) * fps);
  const u = interpolate(f, [8, 22], [0, 1], {...clampX, easing: Easing.out(Easing.cubic)});
  const g = interpolate(f, [5, 14], [0, 1], clampX);
  return (
    <div
      style={{
        width: l.w,
        height: l.h,
        background: p.bg ?? PC.light,
        boxShadow: '6px 10px 0 rgba(58,40,22,0.18)',
        border: `2px solid ${PC.goldL}`,
        outline: `1px solid ${PC.line}`,
        outlineOffset: -12,
        padding: '26px 30px',
        boxSizing: 'border-box',
        textAlign: 'center',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      {p.num && <div style={{fontFamily: fonts.oldstd, fontSize: 28, letterSpacing: '0.18em', color: PC.gold}}>{p.num}</div>}
      <div style={{position: 'relative', fontFamily: fonts.playfair, fontStyle: 'italic', fontSize: p.size ?? 104, color: PC.gold, lineHeight: 1.1}}>
        {p.word}
        <div style={{position: 'absolute', left: '8%', bottom: -2, height: 4, width: `${84 * u}%`, background: PC.gold, opacity: 0.55, borderRadius: 2}} />
      </div>
      {p.pron && <div style={{fontFamily: fonts.oldstd, fontSize: 30, color: PC.ink, opacity: 0.7 * g, marginTop: 6, letterSpacing: '0.06em'}}>{p.pron}</div>}
      {p.gloss && (
        <div style={{fontFamily: fonts.oldstd, fontSize: p.glossSize ?? 46, color: PC.ink, opacity: g, marginTop: 12, lineHeight: 1.2}}>{p.gloss}</div>
      )}
      {p.source && (
        <div style={{fontFamily: fonts.oldstd, fontSize: 24, letterSpacing: '0.12em', color: PC.ink, opacity: 0.6 * g, marginTop: 14, textTransform: 'uppercase'}}>
          {p.source}
        </div>
      )}
    </div>
  );
};

/** Cadena de palabras que se transforman: icequi → izquitl → esquite. */
const ChainBody: React.FC<{l: DrawingLayer}> = ({l}) => {
  const {frame, fps} = useT();
  const items: Array<{word: string; gloss?: string; at: number}> = l.p?.items ?? [];
  const n = items.length;
  const gap = l.h / n;
  return (
    <div style={{width: l.w, height: l.h, position: 'relative'}}>
      {items.map((it, i) => {
        const f = frame - Math.round(it.at * fps);
        const s = spring({frame: f, fps, config: {damping: 14, stiffness: 160}});
        const arrow = i > 0 ? interpolate(f, [-6, 6], [0, 1], clampX) : 0;
        return (
          <React.Fragment key={i}>
            {i > 0 && (
              <svg style={{position: 'absolute', left: l.w / 2 - 20, top: gap * i - 40, overflow: 'visible'}} width={40} height={60}>
                <path d="M20,2 L20,46 M8,34 L20,48 L32,34" fill="none" stroke={PC.gold} strokeWidth={4} strokeLinecap="round" strokeDasharray={80} strokeDashoffset={80 * (1 - arrow)} />
              </svg>
            )}
            <div
              style={{
                position: 'absolute',
                left: 0,
                width: l.w,
                top: gap * i + 6,
                textAlign: 'center',
                opacity: f < 0 ? 0 : Math.min(1, s * 1.3),
                transform: `translateY(${(1 - s) * 30}px) scale(${0.8 + 0.2 * s})`,
              }}
            >
              <span
                style={{
                  display: 'inline-block',
                  background: PC.light,
                  border: `2px solid ${PC.goldL}`,
                  boxShadow: '5px 8px 0 rgba(58,40,22,0.18)',
                  padding: '4px 30px 10px',
                }}
              >
                <span style={{fontFamily: fonts.playfair, fontStyle: 'italic', fontSize: l.p?.size ?? 84, color: i === n - 1 ? PC.terra : PC.gold}}>{it.word}</span>
                {it.gloss && <span style={{fontFamily: fonts.oldstd, fontSize: 34, color: PC.ink, marginLeft: 18, opacity: 0.8}}>{it.gloss}</span>}
              </span>
            </div>
          </React.Fragment>
        );
      })}
    </div>
  );
};

/** Entrada de diccionario (cita textual) con la palabra clave marcada a mano en dorado. */
const DictBody: React.FC<{l: DrawingLayer}> = ({l}) => {
  const {frame, fps} = useT();
  const p = l.p ?? {};
  const hf = frame - Math.round((p.markAt ?? 99) * fps);
  const mark = interpolate(hf, [0, 10], [0, 1], {...clampX, easing: Easing.out(Easing.cubic)});
  return (
    <div
      style={{
        width: l.w,
        height: l.h,
        background: PC.light,
        boxShadow: '7px 12px 0 rgba(58,40,22,0.18)',
        border: `1px solid ${PC.line}`,
        padding: '40px 50px',
        boxSizing: 'border-box',
        color: PC.ink,
      }}
    >
      <div style={{fontFamily: fonts.oldstd, fontSize: 26, letterSpacing: '0.18em', opacity: 0.65, borderBottom: `1px solid ${PC.line}`, paddingBottom: 14}}>
        {p.source}
      </div>
      <div style={{fontFamily: fonts.oldstd, fontWeight: 700, fontSize: 92, marginTop: 22, lineHeight: 1}}>
        {p.head}
        <sup style={{fontSize: 46}}>{p.sup}</sup>
      </div>
      <div style={{fontFamily: fonts.oldstd, fontStyle: 'italic', fontSize: 44, marginTop: 18}}>{p.etym}</div>
      <div style={{fontFamily: fonts.oldstd, fontSize: 50, marginTop: 18, lineHeight: 1.3}}>
        <span style={{fontWeight: 700}}>1. </span>
        <span style={{fontStyle: 'italic', opacity: 0.75}}>{p.gram} </span>
        <span style={{position: 'relative', display: 'inline-block', padding: '0 6px'}}>
          <span style={{position: 'absolute', left: 0, top: '18%', height: '70%', width: `${mark * 100}%`, background: PC.goldL, opacity: 0.55, borderRadius: 6}} />
          <span style={{position: 'relative', color: mark > 0.5 ? PC.terraD : PC.ink, fontWeight: 700}}>{p.key}</span>
        </span>
        <span> {p.rest}</span>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ vasito de esquite */

const CupBody: React.FC<{l: DrawingLayer; seed: string}> = ({l, seed}) => {
  const {t} = useT();
  const ks: React.ReactNode[] = [];
  for (let i = 0; i < 46; i++) {
    const a = random(`${seed}a${i}`);
    const b = random(`${seed}b${i}`);
    const x = 70 + a * 280;
    const top = 205 - Math.sin(((x - 70) / 280) * Math.PI) * 90;
    const y = top + b * (215 - top);
    const cs = [PC.maize, PC.maizeL, PC.maizeD, PC.maize];
    ks.push(<Kernel key={i} x={x} y={y} s={15 + random(`${seed}s${i}`) * 5} rot={random(`${seed}r${i}`) * 360} c={cs[i % 4]} />);
  }
  ks.sort((A, B) => ((A as React.ReactElement<{y: number}>).props.y - (B as React.ReactElement<{y: number}>).props.y));
  const chile = Array.from({length: 34}).map((_, i) => {
    const x = 95 + random(`${seed}cx${i}`) * 230;
    const top = 200 - Math.sin(((x - 70) / 280) * Math.PI) * 88;
    return <circle key={i} cx={x} cy={top + random(`${seed}cy${i}`) * 30} r={3 + random(`${seed}cr${i}`) * 2.5} fill={PC.chile} />;
  });
  return (
    <Svg w={l.w} h={l.h} vw={420} vh={560}>
      <Steam x={210} y={120} n={3} h={230} spread={60} width={13} op={0.8} seed={seed} />
      <Cut>
        {/* cuchara */}
        <g transform="rotate(-24 150 160)">
          <rect x={138} y={20} width={22} height={170} rx={11} fill={PC.white} {...E} />
          <ellipse cx={149} cy={26} rx={30} ry={40} fill={PC.white} {...E} />
        </g>
        {/* cuerpo del vaso */}
        <path d="M58,205 L362,205 L322,545 L98,545 Z" fill={PC.white} {...E} />
        <path d="M74,330 L346,330 L340,382 L80,382 Z" fill={PC.gold} />
        {Array.from({length: 9}).map((_, i) => (
          <path key={i} d={`M${96 + i * 29},356 l12,-12 l12,12 l-12,12 z`} fill={PC.light} opacity={0.85} />
        ))}
        <path d="M92,505 L328,505 L323,545 L97,545 Z" fill={PC.line} opacity={0.6} />
        <ellipse cx={210} cy={205} rx={154} ry={24} fill={PC.cream} {...E} />
      </Cut>
      {ks}
      <path d="M100,150 C130,120 160,175 190,138 C220,104 250,160 280,128 C300,110 320,140 332,150" fill="none" stroke={PC.white} strokeWidth={11} strokeLinecap="round" />
      {chile}
      <Cut dx={3} dy={5}>
        <g transform={`rotate(${-18 + Math.sin(t * 1.3) * 2} 330 130)`}>
          <path d="M270,130 A60,60 0 0 1 390,130 Z" fill={PC.lime} {...E} />
          <path d="M282,128 A48,48 0 0 1 378,128 Z" fill="#C9D08F" />
          <path d="M330,128 L300,96 M330,128 L330,84 M330,128 L360,96" stroke={PC.lime} strokeWidth={3} />
        </g>
      </Cut>
    </Svg>
  );
};

/* ------------------------------------------------------------------ fogón: tostador nahua, comal, tres piedras y fuego */

/** Hombre nahua de perfil, hincado junto al comal: tilma anudada al hombro, cabello con fleco, cactli.
 *  El brazo mueve los granos sobre el comal; respira y parpadea. */
const Nahua: React.FC<{x: number; y: number; s?: number; stir?: number; seed: string}> = ({x, y, s = 1, stir = 1, seed}) => {
  const {t} = useT();
  const breathe = 1 + 0.012 * Math.sin(t * 2.3);
  const blink = (t + random(seed) * 3) % 3.3 < 0.12 ? 0.1 : 1;
  const a1 = 38 + Math.sin(t * 3.1) * 9 * stir;
  const a2 = -34 + Math.sin(t * 3.1 + 0.9) * 12 * stir;
  const head = Math.sin(t * 1.1) * 2.5;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <Cut>
        {/* piernas dobladas y pies con cactli */}
        <path d="M-130,130 L-132,50 Q-90,0 -10,10 L80,70 Q98,110 72,132 Z" fill={PC.skin} {...E} />
        <path d="M-160,132 L-120,132 L-112,112 L-158,118 Z" fill={PC.skinD} {...E} />
        <path d="M-166,134 L-108,134" stroke={PC.terraD} strokeWidth={8} strokeLinecap="round" />
        <path d="M-150,116 L-136,132 M-130,112 L-124,132" stroke={PC.terraD} strokeWidth={4} />
        {/* maxtlatl */}
        <path d="M-10,8 L40,30 L34,72 L4,62 Z" fill={PC.terra} {...E} />
        {/* torso y tilma (respira) */}
        <g transform={`translate(-60,40) scale(1,${breathe}) translate(60,-40)`}>
          <path d="M-70,40 Q-80,-110 -10,-175 L40,-170 Q50,-80 30,30 Z" fill={PC.skin} {...E} />
          <path d="M-20,-182 Q40,-188 52,-160 L30,-150 Q-40,-120 -62,40 L-110,44 Q-120,-80 -60,-160 Z" fill={PC.white} {...E} />
          <path d="M-62,40 L-110,44" stroke={PC.gold} strokeWidth={12} />
          <path d="M-58,30 Q-36,-110 30,-150" fill="none" stroke={PC.gold} strokeWidth={10} strokeLinecap="round" />
          <path d="M-58,30 Q-36,-110 30,-150" fill="none" stroke={PC.terra} strokeWidth={3} strokeDasharray="8 10" />
          {/* nudo en el hombro */}
          <circle cx={42} cy={-160} r={13} fill={PC.white} {...E} />
          <path d="M46,-150 L60,-118 M38,-150 L44,-116" stroke={PC.white} strokeWidth={9} strokeLinecap="round" />
        </g>
        {/* cabeza */}
        <g transform={`rotate(${head} 10 -205)`}>
          <rect x={-8} y={-215} width={34} height={44} fill={PC.skin} {...E} />
          <ellipse cx={14} cy={-262} rx={58} ry={64} fill={PC.skin} {...E} />
          <path d="M70,-268 Q88,-252 72,-238" fill={PC.skin} stroke="none" />
          <path d="M-46,-262 Q-50,-332 14,-330 Q70,-330 74,-282 L62,-286 L58,-276 L44,-284 L36,-272 L-6,-276 Q-16,-236 -34,-208 Q-56,-226 -46,-262 Z" fill={PC.hair} {...E} />
          <ellipse cx={-4} cy={-248} rx={11} ry={15} fill={PC.skinD} />
          <ellipse cx={46} cy={-258} rx={5.5} ry={6 * blink} fill={PC.hair} />
          <path d="M36,-272 L56,-270" stroke={PC.hair} strokeWidth={4} strokeLinecap="round" />
          <path d="M54,-224 L66,-226" stroke={PC.skinD} strokeWidth={3.5} strokeLinecap="round" />
        </g>
      </Cut>
      {/* brazo que tuesta */}
      <Cut dx={3} dy={6}>
        <g transform={`translate(30,-140) rotate(${a1})`}>
          <rect x={-14} y={-16} width={128} height={32} rx={16} fill={PC.skin} {...E} />
          <g transform={`translate(110,0) rotate(${a2})`}>
            <rect x={-12} y={-14} width={112} height={28} rx={14} fill={PC.skin} {...E} />
            <ellipse cx={112} cy={2} rx={22} ry={16} fill={PC.skinD} {...E} />
          </g>
        </g>
      </Cut>
    </g>
  );
};

/** Comal de barro sobre tres piedras (tenamaztli) con fuego y granos que brincan. */
const Comal: React.FC<{x: number; y: number; s?: number; seed: string; hop?: number; fire?: number; toast?: number}> = ({
  x,
  y,
  s = 1,
  seed,
  hop = 1,
  fire = 1,
  toast = 0.5,
}) => {
  const {t} = useT();
  const kernels: React.ReactNode[] = [];
  for (let i = 0; i < 30; i++) {
    const a = random(`${seed}ka${i}`) * Math.PI * 2;
    const r = Math.sqrt(random(`${seed}kr${i}`)) * 0.82;
    const kx = Math.cos(a) * r * 270;
    const ky = Math.sin(a) * r * 40 - 14;
    const ph = random(`${seed}kp${i}`) * 6.28;
    const jump = Math.pow(Math.max(0, Math.sin(t * 2.6 + ph)), 14) * 34 * hop;
    kernels.push(
      <Kernel key={i} x={kx} y={ky - jump} s={18} rot={random(`${seed}kq${i}`) * 360} c={i % 3 ? PC.maize : PC.maizeD} toast={random(`${seed}kt${i}`) < toast ? 0.8 : 0} />,
    );
  }
  kernels.sort((A, B) => ((A as React.ReactElement<{y: number}>).props.y - (B as React.ReactElement<{y: number}>).props.y));
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      {/* piedra de atrás */}
      <Cut>
        <path d="M-40,40 Q-50,-10 0,-12 Q50,-10 40,40 Z" fill={PC.stoneD} {...E} />
      </Cut>
      <Flames cx={0} by={150} w={300} h={210 * fire} />
      <Sparks cx={0} by={60} w={240} h={260} seed={seed} />
      {/* comal */}
      <Cut dy={9}>
        <ellipse cx={0} cy={16} rx={320} ry={60} fill={PC.terraD} {...E} />
        <ellipse cx={0} cy={0} rx={320} ry={58} fill={PC.terra} {...E} />
        <ellipse cx={0} cy={-4} rx={290} ry={46} fill="#8A4E33" />
      </Cut>
      {kernels}
      <Steam x={0} y={-30} n={4} h={260} spread={160} width={10} op={0.45} color={PC.light} seed={`${seed}st`} />
      {/* piedras del frente */}
      <Cut>
        <path d="M-300,160 Q-320,60 -240,52 Q-170,50 -170,160 Z" fill={PC.stone} {...E} />
        <path d="M170,160 Q170,50 240,52 Q320,60 300,160 Z" fill={PC.stone} {...E} />
        <path d="M-150,166 L150,166" stroke={PC.stoneD} strokeWidth={10} strokeLinecap="round" />
      </Cut>
      {/* brasas */}
      {Array.from({length: 7}).map((_, i) => (
        <circle key={i} cx={-120 + i * 40} cy={156} r={10} fill={PC.fire2} opacity={0.6 + 0.4 * Math.sin(t * 4 + i)} />
      ))}
    </g>
  );
};

const FogonBody: React.FC<{l: DrawingLayer; seed: string}> = ({l, seed}) => {
  const p = l.p ?? {};
  return (
    <Svg w={l.w} h={l.h} vw={1000} vh={760}>
      <Nahua x={250} y={560} s={1.05} stir={p.stir ?? 1} seed={seed} />
      <Comal x={640} y={470} s={0.95} seed={seed} hop={p.hop ?? 1} fire={p.fire ?? 1} toast={p.toast ?? 0.5} />
    </Svg>
  );
};

/* ------------------------------------------------------------------ paisaje del valle (mexica) */

const Cloud: React.FC<{x: number; y: number; s: number; seed: string}> = ({x, y, s}) => (
  <Cut dx={4} dy={6}>
    <path
      d={`M${x - 120 * s},${y} a${50 * s},${44 * s} 0 0 1 ${70 * s},${-40 * s} a${62 * s},${58 * s} 0 0 1 ${110 * s},${-18 * s} a${44 * s},${40 * s} 0 0 1 ${60 * s},${44 * s} a${30 * s},${26 * s} 0 0 1 ${0},${14 * s} Z`}
      fill={PC.white}
      {...E}
    />
  </Cut>
);

const ValleyBody: React.FC<{l: DrawingLayer; seed: string}> = ({l, seed}) => {
  const {t} = useT();
  const smoke = Array.from({length: 5}).map((_, i) => {
    const c = ((t * 0.12 + i / 5) % 1);
    return <circle key={i} cx={420 + c * 160 + Math.sin(c * 6) * 14} cy={560 - c * 260} r={26 + c * 50} fill={PC.light} opacity={(1 - c) * 0.85} />;
  });
  return (
    <Svg w={l.w} h={l.h} vw={1300} vh={2200}>
      <defs>
        <linearGradient id={`sky-${seed}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#C9C3B4" />
          <stop offset="0.5" stopColor={PC.cream} />
          <stop offset="1" stopColor={PC.light} />
        </linearGradient>
      </defs>
      <rect x={-200} y={-200} width={1700} height={1500} fill={`url(#sky-${seed})`} />
      <circle cx={980} cy={430} r={110 + Math.sin(t * 1.4) * 4} fill={PC.goldL} opacity={0.55} />
      <circle cx={980} cy={430} r={80} fill={PC.fire3} opacity={0.75} />
      <Cloud x={260 + t * 9} y={330} s={1.1} seed={seed} />
      <Cloud x={900 - t * 6} y={240} s={0.8} seed={seed} />
      {smoke}
      {/* volcán humeante y sierra */}
      <Cut>
        <path d="M120,1000 L430,560 Q470,535 510,560 L840,1000 Z" fill="#A59E8E" {...E} />
        <path d="M372,642 L430,560 Q470,535 510,560 L568,642 Q540,620 512,650 Q486,616 460,648 Q430,620 400,652 Z" fill={PC.white} />
        <path d="M700,1000 Q860,760 1000,780 Q1120,720 1300,860 L1400,1000 Z" fill="#B3AC9B" {...E} />
        <path d="M-200,1040 Q100,880 360,960 Q620,1030 900,930 Q1150,860 1500,980 L1500,1200 L-200,1200 Z" fill={PC.sageL} {...E} />
      </Cut>
      {/* lago y tierra */}
      <rect x={-200} y={1080} width={1700} height={60} fill="#C6C9BC" />
      <Cut dy={-6}>
        <path d="M-200,1130 Q300,1090 650,1125 Q1000,1160 1500,1110 L1500,2400 L-200,2400 Z" fill="#CDB48A" {...E} />
      </Cut>
      {Array.from({length: 9}).map((_, i) => (
        <path key={i} d={`M-200,${1260 + i * 120} Q650,${1220 + i * 120 + (i % 2) * 30} 1500,${1270 + i * 120}`} fill="none" stroke="#B89C70" strokeWidth={4} opacity={0.5} />
      ))}
    </Svg>
  );
};

const HouseBody: React.FC<{l: DrawingLayer}> = ({l}) => (
  <Svg w={l.w} h={l.h} vw={520} vh={440}>
    <Cut>
      <rect x={60} y={190} width={400} height={240} fill={PC.clay} {...E} />
      {Array.from({length: 6}).map((_, r) =>
        Array.from({length: 5}).map((__, c) => (
          <rect key={`${r}-${c}`} x={66 + c * 80 + (r % 2) * 40} y={196 + r * 40} width={74} height={34} fill="none" stroke={PC.clayL} strokeWidth={3} opacity={0.7} />
        )),
      )}
      <path d="M220,430 L220,300 Q260,268 300,300 L300,430 Z" fill="#4A3B2F" {...E} />
      <path d="M20,215 L260,36 L500,215 Q260,240 20,215 Z" fill={PC.straw} {...E} />
    </Cut>
    {Array.from({length: 14}).map((_, i) => (
      <path key={i} d={`M${260 + (i - 6.5) * 6},${50 + Math.abs(i - 6.5) * 2} L${40 + i * 34},${214}`} stroke={PC.strawD} strokeWidth={3} opacity={0.7} />
    ))}
    <path d="M20,215 Q260,240 500,215 L496,232 L474,222 L452,236 L430,224 L408,238 L384,226 L360,240 L336,228 L312,242 L288,230 L262,244 L238,230 L214,242 L190,228 L166,240 L142,226 L118,238 L94,224 L70,234 L46,222 L24,232 Z" fill={PC.strawD} />
  </Svg>
);

/** Milpa: matas de maíz que se mecen, con su mazorca. */
const MilpaBody: React.FC<{l: DrawingLayer; seed: string}> = ({l, seed}) => {
  const {t} = useT();
  const n = l.p?.n ?? 3;
  return (
    <Svg w={l.w} h={l.h} vw={120 + n * 120} vh={640}>
      {Array.from({length: n}).map((_, i) => {
        const x = 90 + i * 120;
        const sw = Math.sin(t * 1.3 + i * 1.1 + random(`${seed}${i}`) * 3) * 3.5;
        const hh = 560 - random(`${seed}h${i}`) * 90;
        return (
          <g key={i} transform={`rotate(${sw} ${x} 640)`}>
            <Cut dx={3} dy={5}>
              <path d={`M${x - 6},640 L${x - 3},${640 - hh} L${x + 3},${640 - hh} L${x + 6},640 Z`} fill={PC.sageD} {...E} />
              {[0.25, 0.45, 0.65, 0.82].map((u, k) => {
                const yy = 640 - hh * u;
                const dir = k % 2 ? 1 : -1;
                return <path key={k} d={`M${x},${yy} Q${x + dir * 70},${yy - 70} ${x + dir * 120},${yy - 20} Q${x + dir * 70},${yy - 50} ${x},${yy + 10} Z`} fill={k % 2 ? PC.sage : PC.sageL} {...E} />;
              })}
              <path d={`M${x + 4},${640 - hh * 0.55} q30,-20 34,-70 q-20,10 -34,70`} fill={PC.maize} {...E} />
              <path d={`M${x + 38},${640 - hh * 0.55 - 70} q6,-20 18,-26`} stroke={PC.toast} strokeWidth={3} fill="none" />
            </Cut>
          </g>
        );
      })}
    </Svg>
  );
};

const NopalBody: React.FC<{l: DrawingLayer; seed: string}> = ({l, seed}) => {
  const {t} = useT();
  const pads = [
    [130, 250, 60, 90, 0],
    [80, 150, 46, 70, -24],
    [185, 140, 48, 72, 22],
    [140, 60, 38, 56, 6],
  ];
  return (
    <Svg w={l.w} h={l.h} vw={260} vh={340}>
      <g transform={`rotate(${Math.sin(t * 0.9) * 1.5} 130 340)`}>
        <Cut>
          {pads.map(([x, y, rx, ry, r], i) => (
            <ellipse key={i} cx={x} cy={y} rx={rx} ry={ry} transform={`rotate(${r} ${x} ${y})`} fill={i % 2 ? PC.sage : PC.sageD} {...E} />
          ))}
        </Cut>
        {pads.map(([x, y, rx, ry], i) =>
          Array.from({length: 5}).map((_, k) => (
            <circle key={`${i}-${k}`} cx={x + (random(`${seed}${i}${k}`) - 0.5) * rx} cy={y + (random(`${seed}y${i}${k}`) - 0.5) * ry * 1.2} r={3} fill={PC.light} opacity={0.8} />
          )),
        )}
      </g>
    </Svg>
  );
};

/* ------------------------------------------------------------------ grano grande que revienta en flor (roseta) */

const RosetaBody: React.FC<{l: DrawingLayer; seed: string}> = ({l, seed}) => {
  const {t, fps, frame} = useT();
  const p = l.p ?? {};
  const popF = frame - Math.round((p.popAt ?? 99) * fps);
  const pre = p.popAt !== undefined ? interpolate(t, [p.popAt - 0.9, p.popAt], [0, 1], clampX) : 0;
  const shake = popF < 0 ? Math.sin(t * 60) * 6 * pre : 0;
  const glow = p.glowAt !== undefined ? interpolate(t, [p.glowAt, p.glowAt + 0.5], [0, 1], clampX) : 0;
  const bloom = spring({frame: popF, fps, config: {damping: 9, stiffness: 120, mass: 0.6}});
  const popped = popF >= 0;
  const lobes = [
    [0, -120, 120],
    [-120, -40, 104],
    [118, -50, 108],
    [-80, 90, 100],
    [86, 84, 104],
    [0, 20, 118],
    [-30, -170, 70],
    [150, 40, 70],
    [-160, 50, 64],
  ];
  return (
    <Svg w={l.w} h={l.h} vw={600} vh={700}>
      <g transform={`translate(300,360)`}>
        {!popped && (
          <g transform={`translate(${shake},0) scale(${1 + pre * 0.08})`}>
            {glow > 0 && <circle cx={0} cy={0} r={250} fill={PC.fire1} opacity={0.25 * glow + 0.08 * Math.sin(t * 6) * glow} />}
            <Cut dx={8} dy={14}>
              <path d="M-200,-120 C-210,-330 210,-330 200,-120 C190,60 80,250 0,290 C-80,250 -190,60 -200,-120 Z" fill={glow > 0 ? PC.fire1 : PC.maize} {...E} strokeWidth={10} />
            </Cut>
            <path d="M-150,-170 C-130,-260 130,-260 150,-170 C90,-210 -90,-210 -150,-170 Z" fill={PC.maizeL} opacity={0.9} />
            <path d="M-50,-20 C-60,-110 60,-110 50,-20 C46,60 20,130 0,150 C-20,130 -46,60 -50,-20 Z" fill={PC.light} opacity={0.6} />
            <path d="M-30,250 L0,290 L30,250 Z" fill={PC.toast} />
            {glow > 0 && <path d="M-200,-120 C-210,-330 210,-330 200,-120" fill="none" stroke={PC.fire2} strokeWidth={14} opacity={glow * 0.7} />}
          </g>
        )}
        {popped && (
          <g transform={`scale(${0.4 + 0.6 * bloom})`}>
            {Array.from({length: 12}).map((_, i) => {
              const a = (i / 12) * Math.PI * 2;
              const r1 = 230 + 120 * Math.min(1, popF / 8);
              return (
                <path
                  key={`r${i}`}
                  d={`M${Math.cos(a) * 200},${Math.sin(a) * 200} L${Math.cos(a) * r1},${Math.sin(a) * r1}`}
                  stroke={PC.gold}
                  strokeWidth={8}
                  strokeLinecap="round"
                  opacity={interpolate(popF, [0, 12], [1, 0], clampX)}
                />
              );
            })}
            <Cut dx={8} dy={14}>
              {lobes.map(([x, y, r], i) => (
                <circle key={i} cx={x * bloom} cy={y * bloom} r={r * Math.min(1, bloom + 0.1)} fill={i % 3 === 0 ? '#EFE7D6' : PC.white} {...E} strokeWidth={8} />
              ))}
            </Cut>
            {lobes.slice(0, 6).map(([x, y, r], i) => (
              <path key={`s${i}`} d={`M${x * bloom - r * 0.5},${y * bloom + r * 0.3} q${r * 0.5},${r * 0.3} ${r},0`} stroke={PC.line} strokeWidth={6} fill="none" strokeLinecap="round" />
            ))}
            {/* cascarita del grano */}
            <Cut dx={4} dy={7}>
              <path d="M-60,160 Q0,230 60,160 Q40,200 0,215 Q-40,200 -60,160 Z" fill={PC.maizeD} {...E} />
            </Cut>
            {Array.from({length: 6}).map((_, i) => {
              const a = -Math.PI / 2 + (i - 2.5) * 0.7;
              const d = popF * 18;
              return <Kernel key={`f${i}`} x={Math.cos(a) * (240 + d)} y={Math.sin(a) * (240 + d) + popF * popF * 0.6} s={20} rot={popF * 20 + i * 50} c={PC.maizeD} />;
            })}
          </g>
        )}
      </g>
    </Svg>
  );
};

/* ------------------------------------------------------------------ hoy: calle y puesto de esquites */

const StreetBody: React.FC<{l: DrawingLayer; seed: string}> = ({l, seed}) => {
  const {t} = useT();
  const fronts = [
    {x: -200, w: 420, c: PC.clay},
    {x: 220, w: 380, c: PC.sageL},
    {x: 600, w: 420, c: PC.goldL},
    {x: 1020, w: 480, c: PC.clayL},
  ];
  return (
    <Svg w={l.w} h={l.h} vw={1300} vh={2200}>
      <rect x={-200} y={-200} width={1700} height={1200} fill={PC.sky} />
      <Cloud x={320 - t * 7} y={300} s={1} seed={seed} />
      <Cloud x={1000 + t * 5} y={200} s={0.7} seed={seed} />
      <Cut>
        {fronts.map((f, i) => (
          <rect key={i} x={f.x} y={420 + (i % 2) * 70} width={f.w} height={1100} fill={f.c} {...E} />
        ))}
      </Cut>
      {fronts.map((f, i) => (
        <g key={i}>
          {[0, 1].map((k) => (
            <g key={k}>
              <path d={`M${f.x + 70 + k * (f.w / 2)},${640 + (i % 2) * 70} v-60 q${f.w / 8},-60 ${f.w / 4},0 v60 Z`} fill="#4F4339" {...E} />
              <path d={`M${f.x + 50 + k * (f.w / 2)},${650 + (i % 2) * 70} h${f.w / 4 + 40}`} stroke={PC.ink} strokeWidth={6} />
              {Array.from({length: 5}).map((_, j) => (
                <path key={j} d={`M${f.x + 60 + k * (f.w / 2) + j * (f.w / 20 + 6)},${650 + (i % 2) * 70} v-30`} stroke={PC.ink} strokeWidth={3} />
              ))}
            </g>
          ))}
          <path d={`M${f.x + f.w / 2 - 70},1450 v-260 q70,-80 140,0 v260 Z`} fill="#4F4339" {...E} />
        </g>
      ))}
      {/* papel picado */}
      <path d="M-200,330 Q650,420 1500,330" fill="none" stroke={PC.ink} strokeWidth={3} />
      {Array.from({length: 16}).map((_, i) => {
        const x = -150 + i * 105;
        const u = (x + 200) / 1700;
        const y = 330 + Math.sin(u * Math.PI) * 90;
        const cs = [PC.terra, PC.gold, PC.sage, PC.clayL];
        return (
          <g key={i} transform={`rotate(${Math.sin(t * 2 + i) * 6} ${x} ${y})`}>
            <path d={`M${x - 38},${y} h76 v70 l-12,10 l-12,-10 l-14,10 l-14,-10 l-12,10 l-12,-10 Z`} fill={cs[i % 4]} {...E} strokeWidth={3} />
            <circle cx={x} cy={y + 32} r={10} fill={PC.sky} />
          </g>
        );
      })}
      {/* banqueta y calle */}
      <rect x={-200} y={1440} width={1700} height={90} fill={PC.line} />
      <rect x={-200} y={1530} width={1700} height={900} fill="#9A958A" />
      {Array.from({length: 5}).map((_, i) => (
        <rect key={i} x={-120 + i * 340} y={1760} width={160} height={16} fill={PC.light} opacity={0.8} />
      ))}
    </Svg>
  );
};

/** Vendedor de hoy (gorra, mandil) que sirve con el cucharón. */
const Vendor: React.FC<{x: number; y: number; seed: string}> = ({x, y, seed}) => {
  const {t} = useT();
  const blink = (t + random(seed) * 2) % 2.9 < 0.12 ? 0.1 : 1;
  const ladle = Math.sin(t * 2.4) * 16;
  return (
    <g transform={`translate(${x},${y})`}>
      <Cut>
        <path d="M-110,260 Q-120,40 -40,10 L50,10 Q120,40 110,260 Z" fill={PC.terra} {...E} />
        <path d="M-60,40 L60,40 L74,260 L-74,260 Z" fill={PC.white} {...E} />
        <rect x={-18} y={-30} width={36} height={46} fill={PC.skin} {...E} />
        <ellipse cx={0} cy={-80} rx={62} ry={68} fill={PC.skin} {...E} />
        <path d="M-66,-96 Q-60,-160 0,-160 Q62,-160 66,-96 Z" fill={PC.sage} {...E} />
        <path d="M-10,-100 L96,-96 Q90,-84 -10,-86 Z" fill={PC.sageD} {...E} />
        <path d="M-30,-48 Q0,-36 30,-48 Q0,-30 -30,-48 Z" fill={PC.hair} />
      </Cut>
      <ellipse cx={-22} cy={-82} rx={6} ry={7 * blink} fill={PC.hair} />
      <ellipse cx={22} cy={-82} rx={6} ry={7 * blink} fill={PC.hair} />
      <Cut dx={3} dy={6}>
        <g transform={`translate(70,60) rotate(${40 + ladle})`}>
          <rect x={-14} y={-15} width={110} height={30} rx={15} fill={PC.terra} {...E} />
          <ellipse cx={100} cy={0} rx={18} ry={16} fill={PC.skin} {...E} />
          <path d="M100,0 L180,-60" stroke={PC.steelD} strokeWidth={9} strokeLinecap="round" />
          <ellipse cx={186} cy={-64} rx={22} ry={14} fill={PC.steel} {...E} />
        </g>
      </Cut>
    </g>
  );
};

const PuestoBody: React.FC<{l: DrawingLayer; seed: string}> = ({l, seed}) => {
  const {t} = useT();
  const leaves = (x: number, y: number, k: number) =>
    Array.from({length: 7}).map((_, i) => {
      const yy = y - i * 34;
      const dir = i % 2 ? 1 : -1;
      return (
        <path
          key={`${k}-${i}`}
          d={`M${x},${yy} q${dir * 30},-6 ${dir * 58},-34 l${-dir * 10},4 l${dir * 2},-12 l${-dir * 12},6 l${dir * 0},-12 l${-dir * 14},10 q${-dir * 12},14 ${-dir * 24},38 Z`}
          fill={i % 3 ? PC.sage : PC.sageD}
          {...E}
          strokeWidth={3}
        />
      );
    });
  return (
    <Svg w={l.w} h={l.h} vw={760} vh={960}>
      {/* toldo */}
      <Cut>
        <rect x={60} y={120} width={12} height={420} fill={PC.steelD} {...E} />
        <rect x={688} y={120} width={12} height={420} fill={PC.steelD} {...E} />
        <path d={`M20,60 L740,60 L740,150 ${Array.from({length: 12}).map((_, i) => `Q${740 - i * 60 - 30},${185 + Math.sin(t * 3 + i) * 4} ${740 - (i + 1) * 60},150`).join(' ')} Z`} fill={PC.light} {...E} />
      </Cut>
      {Array.from({length: 6}).map((_, i) => (
        <path key={i} d={`M${20 + i * 120},60 h60 v90 q-30,${35 + Math.sin(t * 3 + i) * 4} -60,0 Z`} fill={PC.terra} />
      ))}
      <Vendor x={490} y={420} seed={seed} />
      {/* olla con vapor */}
      <Steam x={250} y={330} n={5} h={520} spread={150} width={22} op={0.9} speed={0.9} seed={`${seed}o`} />
      <Cut>
        <path d="M120,560 L120,400 Q120,350 170,350 L330,350 Q380,350 380,400 L380,560 Z" fill={PC.steel} {...E} />
        <rect x={100} y={340} width={300} height={26} rx={12} fill={PC.steelD} {...E} />
        <g transform={`rotate(${-14 + Math.sin(t * 5) * 1.5} 380 340)`}>
          <path d="M140,330 Q250,270 380,330 Z" fill={PC.steel} {...E} />
          <circle cx={262} cy={296} r={14} fill={PC.steelD} {...E} />
        </g>
        <path d="M140,420 h220" stroke={PC.light} strokeWidth={8} opacity={0.5} />
      </Cut>
      {/* epazote en un jarro */}
      <Cut>
        {leaves(655, 520, 0)}
        {leaves(690, 540, 1)}
        <path d="M625,600 Q615,520 655,510 L705,510 Q745,520 735,600 Z" fill={PC.terraD} {...E} />
        <rect x={420} y={470} width={50} height={110} rx={10} fill={PC.white} {...E} />
        <rect x={426} y={430} width={38} height={110} rx={8} fill={PC.white} {...E} />
      </Cut>
      {/* carrito */}
      <Cut dy={10}>
        <rect x={40} y={560} width={680} height={36} rx={10} fill={PC.steelD} {...E} />
        <rect x={70} y={596} width={620} height={250} fill={PC.terraD} {...E} />
        <rect x={100} y={626} width={560} height={150} fill={PC.cream} {...E} />
        <circle cx={170} cy={870} r={58} fill={PC.ink} {...E} />
        <circle cx={590} cy={870} r={58} fill={PC.ink} {...E} />
        <circle cx={170} cy={870} r={20} fill={PC.steel} />
        <circle cx={590} cy={870} r={20} fill={PC.steel} />
      </Cut>
      <text x={380} y={735} textAnchor="middle" fontFamily={fonts.playfair} fontWeight={900} fontSize={92} fill={PC.terra} letterSpacing={6}>
        ESQUITES
      </text>
    </Svg>
  );
};

/* ------------------------------------------------------------------ partículas de primer plano */

const MotesBody: React.FC<{l: DrawingLayer; seed: string}> = ({l, seed}) => {
  const {t} = useT();
  const n = l.p?.n ?? 26;
  return (
    <svg width={l.w} height={l.h} style={{overflow: 'visible'}}>
      {Array.from({length: n}).map((_, i) => {
        const rx = random(`${seed}m${i}`);
        const ry = random(`${seed}n${i}`);
        const sp = 0.015 + random(`${seed}v${i}`) * 0.03;
        const y = (((ry - t * sp) % 1) + 1) % 1;
        const x = rx * l.w + Math.sin(t * 0.6 + i) * 30;
        const r = 2 + random(`${seed}r${i}`) * 4;
        return <circle key={i} cx={x} cy={y * l.h} r={r} fill={i % 3 ? PC.light : PC.goldL} opacity={0.35 + 0.35 * Math.sin(t * 1.5 + i)} />;
      })}
    </svg>
  );
};

/* ------------------------------------------------------------------ despachador */

export const DrawingBody: React.FC<{l: DrawingLayer; seed: string}> = ({l, seed}) => {
  const sid = seed.replace(/[^a-zA-Z0-9]/g, '');
  switch (l.kind) {
    case 'title':
      return <TitleBody l={l} />;
    case 'lamina':
      return <LaminaBody l={l} />;
    case 'card':
      return <CardBody l={l} />;
    case 'chain':
      return <ChainBody l={l} />;
    case 'dict':
      return <DictBody l={l} />;
    case 'cup':
      return <CupBody l={l} seed={sid} />;
    case 'fogon':
      return <FogonBody l={l} seed={sid} />;
    case 'valley':
      return <ValleyBody l={l} seed={sid} />;
    case 'house':
      return <HouseBody l={l} />;
    case 'milpa':
      return <MilpaBody l={l} seed={sid} />;
    case 'nopal':
      return <NopalBody l={l} seed={sid} />;
    case 'roseta':
      return <RosetaBody l={l} seed={sid} />;
    case 'street':
      return <StreetBody l={l} seed={sid} />;
    case 'puesto':
      return <PuestoBody l={l} seed={sid} />;
    case 'motes':
      return <MotesBody l={l} seed={sid} />;
    default:
      return null;
  }
};
