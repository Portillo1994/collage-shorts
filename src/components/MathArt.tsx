import React from 'react';
import {Easing, interpolate, random, useCurrentFrame, useVideoConfig} from 'remotion';
import type {MathLayer} from '../types';
import {fonts} from '../theme';
import data from '../data/riemann.json';

/**
 * Animaciones matemáticas dibujadas en código con datos REALES (scripts/riemann-datos.py).
 * Cada una llena el lienzo (1080×1920) como un pizarrón oscuro; lo importante queda entre y=460 y y=1500 y x<930.
 */
const CREAM = '#F1E8D3';
const GOLD = '#E3A857';
const RED = '#DD6A48';
const BLUE = '#86AFC0';
const cl = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const out3 = Easing.out(Easing.cubic);
const inOut = Easing.inOut(Easing.cubic);
const BG = '#17130E';
/** Números: esta fuente tiene cifras alineadas (en IM Fell el 0 parece «o» y el 1 parece «I»). */
const NUM = fonts.serif;

export const MathBody: React.FC<{l: MathLayer}> = ({l}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = Math.max(0, frame / fps - (l.at ?? 0));
  const p = Math.min(1, t / (l.dur ?? 4));
  const View = {primes: Primes, stairs: Stairs, spiral: Spiral, line: CriticalLine, code: Code}[l.kind];
  // El pizarrón es más grande que la pantalla para que el temblor y el zoom de la cámara no enseñen el borde.
  return (
    <div style={{position: 'absolute', left: 0, top: 0, width: 1080, height: 1920}}>
      <svg width={1400} height={2300} viewBox="-160 -190 1400 2300" style={{position: 'absolute', left: -160, top: -190}}>
        <defs>
          <pattern id="mgrid" width={60} height={60} patternUnits="userSpaceOnUse">
            <path d="M60,0 H0 V60" fill="none" stroke={CREAM} strokeOpacity={0.07} strokeWidth={1.5} />
          </pattern>
          <radialGradient id="mlight" cx="50%" cy="48%" r="62%">
            <stop offset="0" stopColor="#3A2F22" />
            <stop offset="1" stopColor={BG} />
          </radialGradient>
          <filter id="mglow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation={9} result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <rect x={-160} y={-190} width={1400} height={2300} fill="url(#mlight)" />
        <rect x={-160} y={-190} width={1400} height={2300} fill="url(#mgrid)" />
        <View t={t} p={p} l={l} />
      </svg>
    </div>
  );
};

type V = React.FC<{t: number; p: number; l: MathLayer}>;
const path = (pts: Array<[number, number]>) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join('');
const isPrime = (n: number) => {
  if (n < 2) return false;
  for (let i = 2; i * i <= n; i++) if (n % i === 0) return false;
  return true;
};

/** Criba de Eratóstenes: se apagan los múltiplos de 2, 3, 5 y 7; quedan encendidos los primos. */
const Primes: V = ({p}) => {
  const cols = 8;
  const rows = 12;
  const cw = 98;
  const ch = 84;
  const x0 = 540 - ((cols - 1) * cw) / 2 - 12;
  const y0 = 530;
  const sieve = [2, 3, 5, 7];
  return (
    <g>
      {Array.from({length: cols * rows}, (_, i) => {
        const n = i + 1;
        const x = x0 + (i % cols) * cw;
        const y = y0 + Math.floor(i / cols) * ch;
        const prime = isPrime(n);
        const k = n === 1 ? 0 : sieve.findIndex((s) => n % s === 0);
        // cada pasada de la criba barre de arriba abajo
        const off = prime ? 2 : 0.08 + k * 0.12 + (n / 96) * 0.16;
        const dim = interpolate(p, [off, off + 0.04], [0, 1], cl);
        const lit = prime ? interpolate(p, [0.5 + (n / 96) * 0.28, 0.56 + (n / 96) * 0.28], [0, 1], {...cl, easing: out3}) : 0;
        const inn = interpolate(p, [(n / 96) * 0.06, (n / 96) * 0.06 + 0.04], [0.35, 1], cl);
        return (
          <g key={n} opacity={inn * (1 - dim * 0.83)}>
            {prime && lit > 0 && (
              <circle
                cx={x}
                cy={y}
                r={37}
                fill={GOLD}
                fillOpacity={0.14 * lit}
                stroke={GOLD}
                strokeWidth={5}
                pathLength={1}
                strokeDasharray={1}
                strokeDashoffset={1 - lit}
                transform={`rotate(${random(`pr${n}`) * 360} ${x} ${y})`}
              />
            )}
            <text x={x} y={y + 14} textAnchor="middle" fontFamily={NUM} fontSize={42 + 6 * lit} fill={lit > 0.5 ? GOLD : CREAM}>
              {n}
            </text>
            {dim > 0 && !prime && n > 1 && (
              <line x1={x - 26} y1={y + 12} x2={x - 26 + 52 * dim} y2={y + 12 - 24 * dim} stroke={RED} strokeWidth={5} strokeLinecap="round" />
            )}
          </g>
        );
      })}
    </g>
  );
};

/** Fórmula explícita de Riemann: cada par de ceros aporta una onda y la suma se vuelve la escalera de los primos. */
const Stairs: V = ({t, p, l}) => {
  const X0 = 130;
  const X1 = 925;
  const yBase = 1425;
  const xMax = 32;
  const step = (data.xMax - data.xMin) / (data.stairs[0].length - 1);
  const sx = (x: number) => X0 + ((x - data.xMin) / (xMax - data.xMin)) * (X1 - X0);
  const sy = (v: number) => yBase - v * 50;
  const last = Math.floor((xMax - data.xMin) / step);
  // cuántas ondas van sumadas
  const [a, b] = l.sum ?? [0.3, 0.88];
  const u = interpolate(p, [a, b], [0, data.ns.length - 1], {...cl, easing: Easing.inOut(Easing.quad)});
  const i0 = Math.min(data.ns.length - 2, Math.floor(u));
  const fr = inOut(u - i0);
  const curve: Array<[number, number]> = [];
  for (let i = 0; i <= last; i++) curve.push([sx(data.xMin + i * step), sy(data.stairs[i0][i] * (1 - fr) + data.stairs[i0 + 1][i] * fr)]);
  const count = Math.round(data.ns[i0] + (data.ns[i0 + 1] - data.ns[i0]) * fr);
  const primes = Array.from({length: xMax}, (_, i) => i).filter((n) => isPrime(n));
  let ladder = `M${sx(2)},${sy(0)}`;
  primes.forEach((q, i) => (ladder += ` V${sy(i + 1)} H${sx(primes[i + 1] ?? xMax)}`));
  const reveal = interpolate(p, [0, 0.16], [0, 1], {...cl, easing: out3});
  const done = interpolate(p, [b - 0.06, b + 0.04], [0, 1], cl);
  return (
    <g>
      {/* las primeras ondas, una por cada par de ceros */}
      {data.waves.slice(0, 5).map((w, k) => {
        const y = 495 + k * 68;
        const d = interpolate(t, [0.1 + k * 0.28, 0.75 + k * 0.28], [0, 1], {...cl, easing: inOut});
        const amp = 26 / Math.max(...w.map(Math.abs));
        const phase = Math.round(t * 14);
        const pts: Array<[number, number]> = [];
        for (let i = 0; i <= last; i++) pts.push([sx(data.xMin + i * step), y - w[i] * amp * (0.86 + 0.14 * Math.sin(phase * 0.45 + k * 1.4))]);
        return (
          <g key={k}>
            <path d={path(pts)} fill="none" stroke={[GOLD, BLUE, RED, CREAM, GOLD][k]} strokeOpacity={0.95} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - d} />
          </g>
        );
      })}
      {/* ejes */}
      <path d={`M${X0 - 20},${yBase} H${X1 + 10} M${X0},${yBase + 18} V${sy(11.6)}`} stroke={CREAM} strokeOpacity={0.55} strokeWidth={4} fill="none" strokeLinecap="round" />
      {/* escalera verdadera de los primos */}
      <path d={ladder} fill="none" stroke={CREAM} strokeOpacity={0.3 + 0.2 * done} strokeWidth={4} strokeDasharray="4 10" />
      <clipPath id="stclip">
        <rect x={X0 - 30} y={400} width={(X1 - X0 + 60) * reveal} height={1200} />
      </clipPath>
      <path d={path(curve)} fill="none" stroke={GOLD} strokeWidth={9} strokeLinejoin="round" clipPath="url(#stclip)" filter="url(#mglow)" />
      {primes.map((q, i) => {
        const on = interpolate(p, [b - 0.12 + i * 0.012, b - 0.07 + i * 0.012], [0, 1], cl);
        return (
          <g key={q} opacity={0.35 + 0.65 * on}>
            <line x1={sx(q)} x2={sx(q)} y1={yBase - 10} y2={yBase + 12} stroke={GOLD} strokeWidth={5} />
            {![3, 17, 29].includes(q) && (
              <text x={sx(q)} y={yBase + 56} textAnchor="middle" fontFamily={NUM} fontSize={38} fill={on > 0.5 ? GOLD : CREAM}>
                {q}
              </text>
            )}
          </g>
        );
      })}
      <text x={X0 + 34} y={925} fontFamily={NUM} fontSize={56} fill={CREAM}>
        {count} {count === 1 ? 'onda' : 'ondas'}
      </text>
    </g>
  );
};

const zetaAt = (tt: number): [number, number] => {
  const u = Math.min(data.zeta.length - 1.001, Math.max(0, tt / data.zetaStep));
  const i = Math.floor(u);
  const f = u - i;
  return [data.zeta[i][0] * (1 - f) + data.zeta[i + 1][0] * f, data.zeta[i][1] * (1 - f) + data.zeta[i + 1][1] * f];
};

/** ζ(1/2 + it) en el plano complejo: la curva vuelve a pasar por el centro exactamente en cada cero. */
const Spiral: V = ({p, l}) => {
  const [t0, t1] = l.range ?? [0, 34];
  const now = t0 + (t1 - t0) * p;
  const S = 195;
  const cx = 420;
  const cy = 960;
  const at = (tt: number): [number, number] => {
    const [re, im] = zetaAt(tt);
    return [cx + re * S, cy - im * S];
  };
  const seg = (a: number, b: number) => {
    const pts: Array<[number, number]> = [];
    for (let s = Math.max(0, a); s <= b; s += data.zetaStep) pts.push(at(s));
    pts.push(at(b));
    return path(pts);
  };
  const [hx, hy] = at(now);
  const passed = data.zeros.filter((z) => z <= now);
  const lastZ = passed[passed.length - 1];
  const perSec = (t1 - t0) / (l.dur ?? 4);
  return (
    <g>
      <path d={`M60,${cy} H1010 M${cx},480 V1440`} stroke={CREAM} strokeOpacity={0.4} strokeWidth={3} />
      <path d={seg(0, now)} fill="none" stroke={CREAM} strokeOpacity={0.35} strokeWidth={4} strokeLinejoin="round" />
      <path d={seg(now - 6, now)} fill="none" stroke={GOLD} strokeWidth={8} strokeLinejoin="round" strokeLinecap="round" filter="url(#mglow)" />
      {passed.map((z) => {
        const age = (now - z) / perSec;
        const r = interpolate(age, [0, 0.55], [14, 150], {...cl, easing: out3});
        return <circle key={z} cx={cx} cy={cy} r={r} fill="none" stroke={RED} strokeWidth={7} opacity={interpolate(age, [0, 0.55], [1, 0], cl)} />;
      })}
      <circle cx={cx} cy={cy} r={passed.length ? 17 : 10} fill={passed.length ? RED : CREAM} />
      <circle cx={hx} cy={hy} r={15} fill={CREAM} filter="url(#mglow)" />
      {lastZ !== undefined && (
        <text x={100} y={1500} fontFamily={NUM} fontSize={56} fill={RED}>
          cero nº {passed.length} · {lastZ.toFixed(2)}
        </text>
      )}
    </g>
  );
};

/** Franja crítica: los ceros (alturas reales) sobre la recta Re = 1/2, con la vista subiendo por la franja. */
const CriticalLine: V = ({t, p, l}) => {
  const [a, b] = l.range ?? [0, 40];
  const S = l.zoom ?? 24;
  const e = Easing.inOut(Easing.quad)(p);
  const bottom = a + (b - a) * e; // altura que queda en y=1430
  const sy = (z: number) => 1430 - (z - bottom) * S;
  const xL = 230;
  const xR = 850;
  const line = interpolate(t, [0.1, 0.8], [0, 1], {...cl, easing: inOut});
  const draw = l.instant ? 1 : line;
  return (
    <g>
      <rect x={xL} y={-190} width={xR - xL} height={2300} fill={BLUE} opacity={0.12} />
      <path d={`M${xL},-190 V2110 M${xR},-190 V2110`} stroke={BLUE} strokeOpacity={0.6} strokeWidth={4} strokeDasharray="14 14" />
      <path d={l.instant ? 'M540,1230 V530' : `M540,2110 V${2110 - 2300 * draw}`} stroke={GOLD} strokeWidth={7} filter="url(#mglow)" />
      {data.zeros.map((z, i) => {
        const y = sy(z);
        if (y < -160 || y > 2080) return null;
        // con contador abajo (instant), los ceros se apagan antes de llegar a él
        const fade = l.instant ? interpolate(y, [500, 580, 1130, 1240], [0, 1, 1, 0], cl) : 1;
        if (fade <= 0) return null;
        const born = l.instant ? 9 : t - 0.45 - i * 0.13;
        if (born < 0) return null;
        // entra desde un lado de la franja y cae en la recta
        const k = interpolate(born, [0, 0.4], [1, 0], {...cl, easing: out3});
        const x = 540 + (random(`z${i}`) < 0.5 ? -1 : 1) * 480 * k;
        const ring = interpolate(born, [0.3, 0.8], [0, 1], cl);
        return (
          <g key={i} opacity={fade}>
            {ring > 0 && ring < 1 && <circle cx={540} cy={y} r={20 + 70 * ring} fill="none" stroke={RED} strokeWidth={5} opacity={1 - ring} />}
            <circle cx={x} cy={y} r={19} fill={RED} stroke={CREAM} strokeWidth={5} />
            {k === 0 && S > 16 && i % 2 === 0 && (
              <text x={585} y={y + 13} fontFamily={NUM} fontSize={38} fill={CREAM} opacity={0.85}>
                {z.toFixed(2)}
              </text>
            )}
          </g>
        );
      })}
      <g fontFamily={NUM} fontSize={54} fill={CREAM} textAnchor="middle" opacity={l.instant ? 0 : 1}>
        <text x={xL - 38} y={1500}>0</text>
        <text x={xR + 38} y={1500}>1</text>
        <g transform="translate(540 1492)">
          <rect x={-46} y={-52} width={92} height={74} fill={BG} opacity={0.9} rx={8} />
          <text y={8} fill={GOLD}>½</text>
        </g>
      </g>
    </g>
  );
};

/** Millones de renglones de código: barras de colores que se alejan hasta volverse textura. No es código legible a propósito. */
const Code: V = ({p, l}) => {
  const rows = 48;
  const tileW = 1080;
  const rowH = 44;
  const tileH = rows * rowH;
  const zoom = Math.exp(interpolate(p, [0.05, 0.85], [0, Math.log(0.045)], {...cl, easing: inOut}));
  const total = l.total ?? 17000000;
  const n = Math.round(total * interpolate(p, [0.05, 0.8], [0, 1], {...cl, easing: Easing.in(Easing.poly(4))}));
  const label = n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return (
    <g>
      <defs>
        <pattern id="mcode" width={tileW} height={tileH} patternUnits="userSpaceOnUse" patternTransform={`translate(540 960) scale(${zoom}) translate(-540 ${-960 - p * 2600})`}>
          {Array.from({length: rows}, (_, r) => {
            const indent = Math.floor(random(`in${r}`) * 4) * 46;
            let x = 70 + indent;
            return (
              <g key={r}>
                {Array.from({length: 2 + Math.floor(random(`c${r}`) * 4)}, (_, c) => {
                  const w = 50 + random(`w${r}-${c}`) * 190;
                  const el = (
                    <rect key={c} x={x} y={r * rowH + 10} width={Math.min(w, tileW - x - 20)} height={22} rx={6} fill={[CREAM, GOLD, BLUE, RED, CREAM][Math.floor(random(`k${r}-${c}`) * 5)]} opacity={0.75} />
                  );
                  x += w + 20;
                  return x - w - 20 < tileW - 80 ? el : null;
                })}
              </g>
            );
          })}
        </pattern>
      </defs>
      <rect x={-160} y={-190} width={1400} height={2300} fill="url(#mcode)" opacity={interpolate(zoom, [0.045, 1], [0.6, 0.8], cl)} />
      <rect x={-160} y={770} width={1400} height={360} fill={BG} opacity={0.88} />
      <text x={520} y={965} textAnchor="middle" fontFamily={fonts.mono} fontSize={142} letterSpacing={-6} fill={GOLD}>
        {label}
      </text>
      <text x={520} y={1065} textAnchor="middle" fontFamily={fonts.fell} fontStyle="italic" fontSize={60} fill={CREAM}>
        líneas de código
      </text>
    </g>
  );
};
