import React from 'react';
import {AbsoluteFill, interpolate, interpolateColors, random, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';

/** Video largo de un track: solo el logo de Frecuencia Lab. La perilla y el arco siguen la canción y el cielo amanece en cada entrada. */
export type LogoTrackProps = {
  bpm: number;
  duration: number;
  /** Graves y agudos medidos por cuadro, 0–100. */
  low: number[];
  high: number[];
  /** Automatización por compás: [compás, valor 0–1]. */
  knob: [number, number][];
  day: [number, number][];
  /** Un cielo por amanecer: desde qué compás y 5 colores de arriba a abajo. */
  skies: {from: number; colors: string[]}[];
  /** Compases de las entradas fuertes. */
  drops: number[];
};

const W = 1920, H = 1080, CX = 960, CY = 540;
const NIGHT = ['#05050c', '#080816', '#0d0c22', '#15102f', '#1f153a'];
const OFF = [0, 0.42, 0.7, 0.88, 1];
// medidas del logo (marca/frecuencia-lab/logo.svg, lienzo de 320)
const K = 3.95, KX = 160.12, KY = 161.48, R = 88.7, A0 = 143.2, SWEEP = 253.6;
const pt = (deg: number, r = R) => [KX + r * Math.cos((deg * Math.PI) / 180), KY + r * Math.sin((deg * Math.PI) / 180)];
const arc = (v: number) => {
  const [x0, y0] = pt(A0), [x1, y1] = pt(A0 + SWEEP * v);
  return `M${x0} ${y0}A${R} ${R} 0 ${SWEEP * v > 180 ? 1 : 0} 1 ${x1} ${y1}`;
};
const auto = (pts: [number, number][], bar: number) =>
  interpolate(bar, pts.map((p) => p[0]), pts.map((p) => p[1]), {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
const STARS = Array.from({length: 130}, (_, i) => ({x: random(`x${i}`) * W, y: random(`y${i}`) ** 1.3 * H, r: 0.8 + random(`r${i}`) * 1.8, p: random(`p${i}`) * 6.28}));

export const LogoTrack: React.FC<LogoTrackProps> = ({bpm, low, high, knob, day, skies, drops}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = f / fps, bar = (t * bpm) / 240;
  const l = (low[f] ?? 0) / 100, h = (high[f] ?? 0) / 100;
  const d = auto(day, bar);
  const sky = [...skies].reverse().find((s) => bar >= s.from) ?? skies[0];
  const colors = NIGHT.map((c, i) => interpolateColors(d, [0, 1], [c, sky.colors[i]]));
  const v = Math.min(1, Math.max(0.004, auto(knob, bar) + 0.035 * h));
  const since = Math.min(...drops.filter((x) => bar >= x - 0.02).map((x) => bar - x), 99);
  const punch = Math.exp(-since * 3.2);
  const scale = 1 + 0.028 * l + 0.07 * punch;
  const [px, py] = pt(A0 + SWEEP * v, 5), [qx, qy] = pt(A0 + SWEEP * v, 45);
  const rise = (1 - d) * 420;                              // el amanecer sube desde abajo
  const halo = 0.16 + 0.62 * d + 0.22 * l * (0.4 + d);
  const ring = (age: number, a: number, w: number) => (age >= 0 && age < 1 ? <circle key={`${a}-${age}`} cx={CX} cy={CY} r={452 + 760 * (1 - (1 - age) ** 2)} fill="none" stroke={sky.colors[4]} strokeWidth={w * (1 - age) + 1} opacity={a * (1 - age) ** 1.5} /> : null);
  return (
    <AbsoluteFill style={{background: '#05050c'}}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        <defs>
          <linearGradient id="sky" gradientUnits="userSpaceOnUse" x1={0} y1={rise} x2={0} y2={H + rise}>
            {colors.map((c, i) => <stop key={i} offset={OFF[i]} stopColor={c} />)}
          </linearGradient>
          <radialGradient id="halo" gradientUnits="userSpaceOnUse" cx={CX} cy={CY} r={640 + 70 * l + 130 * punch}>
            <stop offset={0.66} stopColor="#fff4d6" stopOpacity={1} />
            <stop offset={0.75} stopColor={sky.colors[4]} stopOpacity={0.6} />
            <stop offset={0.86} stopColor={sky.colors[2]} stopOpacity={0.25} />
            <stop offset={1} stopColor={sky.colors[2]} stopOpacity={0} />
          </radialGradient>
          <pattern id="grain" width={512} height={512} patternUnits="userSpaceOnUse"><image href={staticFile('assets/frecuencia-lab/grano.png')} width={512} height={512} /></pattern>
        </defs>
        <rect width={W} height={H} fill="url(#sky)" />
        {d < 0.98 && STARS.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#dfe6ff" opacity={(1 - d) * (0.45 + 0.35 * Math.sin(t * 0.9 + s.p))} />)}
        <rect width={W} height={H} fill="url(#grain)" />
        {ring(since / 1.6, 0.8, 26)}
        {ring((since - 0.25) / 1.6, 0.5, 14)}
        {d > 0.6 && since > 2 && ring(bar % 1, 0.28 * l + 0.1, 5)}
        <g transform={`translate(${CX} ${CY}) scale(${scale})`}>
          <g transform={`translate(${-CX} ${-CY})`}>
            <rect width={W} height={H} fill="url(#halo)" opacity={Math.min(1, halo)} />
            <circle cx={CX} cy={CY} r={452} fill="#09080d" />
            <g transform={`translate(${CX} ${CY + 3}) scale(${K}) translate(${-KX} ${-KY})`} fill="none" strokeLinecap="round">
              <path d={arc(1)} stroke="#20232c" strokeWidth={20.43} />
              <path d={arc(v)} stroke="#10f4ff" strokeWidth={34 + 8 * l} opacity={0.1 + 0.16 * l} />
              <path d={arc(v)} stroke="#10f4ff" strokeWidth={20.43} />
              <circle cx={pt(A0)[0]} cy={pt(A0)[1]} r={10.37 + 2.6 * l} fill="#fa3e7b" />
              <circle cx={KX} cy={KY} r={58.39 + 1.6 * l} fill="#f2f2f7" />
              <path d={`M${px} ${py}L${qx} ${qy}`} stroke="#0e1017" strokeWidth={10.62} />
            </g>
          </g>
        </g>
      </svg>
    </AbsoluteFill>
  );
};
