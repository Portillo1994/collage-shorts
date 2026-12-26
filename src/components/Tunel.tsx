// «El Sol hace trampa»: patio de día → superficie del Sol → su centro, en una sola toma. Una sola pieza lee el tiempo del VIDEO
// (t0 + escena), así que las escenas se encadenan con `cut` sin que se note. La arma scripts/sol-tunel.py.
// Regla de color: rojo vino = física clásica (hay pared), verde azulado = física cuántica (la onda se cuela).
import React, {useMemo} from 'react';
import {random} from 'remotion';
import type {PersonLook, TunelAct, TunelFace, TunelLayer} from '../types';
import {fonts, neon} from '../theme';
import {trackAt} from './Disco';
import {Free, useT} from './Fiesta';
import {dotsPath} from './Neon';
import {Person} from './Person';

const INK = '#17122e';
/** el Sol: radio en unidades del centro, lugar en el patio y cuántas unidades caben en 1 px del patio */
const R = 3000;
const SUN: [number, number] = [842, 668];
const K = 25;
/** lugar de la pantalla donde cae el foco de la cámara */
const EYE: [number, number] = [540, 1020];
const FLOOR = 440;
const WALL_W = 170;

const c01 = (n: number) => Math.min(1, Math.max(0, n));
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
const mix = (a: string, b: string, p: number) => {
  const h = (s: string) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
  const [x, y] = [h(a), h(b)];
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * c01(p)).toString(16).padStart(2, '0')).join('');
};
const back = (x: number) => 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2;

/** Cámara con zoom de verdad: la escala va en logaritmo y el foco converge con ella, así el punto de llegada no se pasea. */
export const tunelCam = (keys: TunelLayer['cam'], t: number) => {
  const col = (k: 1 | 2 | 3) => trackAt(keys.map((c) => [c[0], c[k], c[4]]), t);
  let i = keys.findIndex((k) => t <= k[0]);
  if (i <= 0) i = i < 0 ? keys.length : 1;
  const a = keys[i - 1];
  const b = keys[i] ?? a;
  const p = trackAt([[a[0], 0], [b[0], 1, b[4]]], t);
  if (a === b) return {x: a[1], y: a[2], s: a[3]};
  const s = a[3] * (b[3] / a[3]) ** p;
  if (Math.abs(Math.log(b[3] / a[3])) < 0.3) return {x: col(1), y: col(2), s};
  const w = (1 / a[3] - 1 / s) / (1 / a[3] - 1 / b[3]);
  return {x: lerp(a[1], b[1], w), y: lerp(a[2], b[2], w), s};
};

/* ------------------------------------------------------------------ protones */

const BODY = 120;
const BALL = dotsPath(240, 240, 13, (u, v) => (Math.hypot(u - 0.5, v - 0.5) > 0.47 ? 0 : (Math.hypot(u - 0.34, v - 0.28) - 0.36) * 1.7));

export const Proton: React.FC<{
  t: number;
  seed: string;
  face?: TunelFace;
  gaze?: [number, number];
  /** 0 = colgando, 90 = al frente, 160 = arriba */
  arms?: [number, number];
  walk?: number;
  squash?: number;
  color?: string;
  beard?: number;
  sweat?: number;
  hot?: number;
  feet?: boolean;
}> = ({t, seed, face = 'happy', gaze = [0, 0], arms = [18, 18], walk = 0, squash = 0, color = neon.orange, beard = 0, sweat = 0, hot = 0, feet = true}) => {
  const off = random(`${seed}o`) * 6;
  const bt = (t + off) % (2.4 + random(`${seed}b`) * 1.5);
  const blink = bt < 0.15 ? Math.sin((bt / 0.15) * Math.PI) : 0;
  const breath = Math.sin((t + off) * 3) * 0.012;
  const [sx, sy] = [1 + squash * 0.3 + breath, 1 - squash * 0.3 - breath];
  const step = Math.sin(t * 17 + off) * walk;
  const shake = hot ? [Math.sin(t * 71 + off) * 7 * hot, Math.cos(t * 83 + off) * 5 * hot] : [0, 0];
  const cy = -BODY - 34;
  const wide = face === 'wow' || face === 'scared';
  const limb = mix(color, '#4a0d33', 0.45);
  const shut = face === 'hug';
  const arm = (side: 1 | -1, a: number) => {
    const q = ((90 - a) * Math.PI) / 180;
    const [x0, y0] = [side * 96, 14];
    const [x1, y1] = [x0 + side * Math.cos(q) * 82, y0 + Math.sin(q) * 82];
    return (
      <g>
        <path d={`M${x0},${y0} Q${x0 + side * 34},${y0 + 22} ${x1},${y1}`} stroke={limb} strokeWidth={22} strokeLinecap="round" fill="none" />
        <circle cx={x1} cy={y1} r={18} fill={mix(color, '#ffffff', 0.18)} />
      </g>
    );
  };
  return (
    <g transform={`translate(${shake[0]},${shake[1]})`}>
      {feet &&
        [-1, 1].map((q) => (
          <g key={q}>
            <path d={`M${q * 42},-50 L${q * 46},${-14 - Math.max(0, q * step) * 34}`} stroke={limb} strokeWidth={22} strokeLinecap="round" />
            <ellipse cx={q * 52} cy={-10 - Math.max(0, q * step) * 34} rx={32} ry={15} fill="#fff1d6" />
          </g>
        ))}
      <g transform={`translate(0,${-34}) scale(${sx},${sy}) translate(0,34)`}>
        <g transform={`translate(0,${cy - Math.abs(step) * 10}) rotate(${step * 5})`}>
          {arm(-1, arms[0])}
          {arm(1, arms[1])}
          <circle r={BODY + 5} fill="#fff" />
          <circle r={BODY} fill={mix(color, '#ffd04a', hot * 0.45)} />
          <path d={BALL} transform="translate(-120,-120)" fill={mix(color, '#4a0d33', 0.62)} opacity={0.72} />
          <ellipse cx={-52} cy={-68} rx={30} ry={14} transform="rotate(-38 -52 -68)" fill="#fff" opacity={0.6} />
          {/* carga positiva */}
          <path d="M0,-104 V-62 M-21,-83 H21" stroke="#fff" strokeWidth={13} strokeLinecap="round" />
          {[-1, 1].map((q) => (
            <g key={q} transform={`translate(${q * 40},-8)`}>
              {shut || blink > 0.6 ? (
                <path d={shut ? 'M-22,6 Q0,-18 22,6' : 'M-22,0 Q0,14 22,0'} stroke={INK} strokeWidth={9} strokeLinecap="round" fill="none" />
              ) : (
                <g transform={`scale(${wide ? 1.18 : 1})`}>
                  <ellipse rx={27} ry={31 * (1 - blink * 0.8)} fill="#fff" />
                  <g transform={`translate(${gaze[0] * 11},${gaze[1] * 13})`}>
                    <circle r={wide ? 11 : 15} fill={INK} />
                    <circle cx={-5} cy={-6} r={5} fill="#fff" />
                  </g>
                </g>
              )}
              {(face === 'sad' || face === 'scared') && <path d={`M${-22},${q > 0 ? -44 : -36} L22,${q > 0 ? -36 : -44}`} stroke={INK} strokeWidth={9} strokeLinecap="round" />}
              {face === 'mad' && <path d={`M-22,${q > 0 ? -32 : -46} L22,${q > 0 ? -46 : -32}`} stroke={INK} strokeWidth={10} strokeLinecap="round" />}
            </g>
          ))}
          <g fill="none" stroke="#6b1620" strokeWidth={9} strokeLinecap="round">
            {face === 'happy' && <path d="M-26,44 Q0,68 26,44" />}
            {(face === 'grin' || face === 'hug') && <path d="M-36,40 Q0,50 36,40 Q32,80 0,80 Q-32,80 -36,40 Z" fill="#6b1620" />}
            {face === 'wow' && <ellipse cy={60} rx={14} ry={19} fill="#6b1620" />}
            {face === 'sad' && <path d="M-24,64 Q0,42 24,64" />}
            {face === 'scared' && <path d="M-28,60 Q-14,46 0,58 T28,56" />}
            {face === 'mad' && <path d="M-24,58 L24,54" />}
            {face === 'bored' && <path d="M-20,56 L22,56" />}
          </g>
          {face === 'bored' && !blink && [-1, 1].map((q) => <path key={q} d={`M${q * 40 - 30},-10 A30,33 0 0 1 ${q * 40 + 30},-10 Z`} fill={mix(color, '#4a0d33', 0.3)} />)}
          {beard > 0.01 && (
            <g transform={`translate(0,34) scale(${0.4 + 0.6 * c01(beard * 2)},${beard})`}>
              <path d="M-86,-14 Q-40,16 0,6 Q40,16 86,-14 Q96,90 46,170 Q30,232 0,262 Q-30,232 -46,170 Q-96,90 -86,-14 Z" fill="#f1eeff" />
              <path d="M-44,40 Q-34,120 -14,190 M44,40 Q34,120 14,190 M0,60 V220" stroke="#b9b4e6" strokeWidth={7} strokeLinecap="round" fill="none" />
              <path d="M-26,22 Q0,36 26,22" stroke="#6b1620" strokeWidth={9} strokeLinecap="round" fill="none" />
            </g>
          )}
          {sweat > 0 &&
            [0, 1, 2].map((i) => {
              const p = (t * 1.7 + i / 3) % 1;
              const q = i % 2 ? 1 : -1;
              return <path key={i} transform={`translate(${q * (92 + p * 60)},${-80 - Math.sin(p * Math.PI) * 50 + p * 60}) scale(${1 - p * 0.4})`} d="M0,-18 Q16,4 0,14 Q-16,4 0,-18 Z" fill="#9fe0ff" opacity={sweat * (1 - p)} />;
            })}
        </g>
      </g>
    </g>
  );
};

const actAt = (acts: TunelAct[] | undefined, t: number) => {
  let cur: TunelAct = {at: 0, face: 'happy', gaze: [0, 0], arms: [18, 18]};
  let prev = cur;
  for (const a of acts ?? []) {
    if (a.at > t) break;
    prev = cur;
    cur = {...cur, ...a};
  }
  const p = back(c01((t - cur.at) / 0.24));
  const m = (k: 'gaze' | 'arms') => [0, 1].map((i) => lerp(prev[k]![i], cur[k]![i], p)) as [number, number];
  return {face: cur.face, gaze: m('gaze'), arms: m('arms')};
};

/* ------------------------------------------------------------------ la pared */

const Wall: React.FC<{h: number; ghost: number; id: string; t: number; hit?: number}> = ({h, ghost, id, t, hit = 0}) => {
  const rows = Math.ceil(h / 74);
  const dots = useMemo(() => dotsPath(WALL_W, 2100, 15, (u, v) => (u * 1.1 - 0.42 + (v % 0.1) * 0.4) * 0.95), []);
  if (h < 2) return null;
  const face = mix('#5b46d6', '#1fb7c9', ghost);
  return (
    <g transform={`translate(${Math.sin(t * 90) * 9 * hit},0)`}>
      <clipPath id={id}>
        <rect x={-WALL_W / 2} y={FLOOR - h} width={WALL_W} height={h} rx={10} />
      </clipPath>
      <rect x={-WALL_W / 2 - 7} y={FLOOR - h - 7} width={WALL_W + 14} height={h + 7} rx={14} fill="#fff" opacity={1 - ghost * 0.35} />
      <g clipPath={`url(#${id})`} opacity={1 - ghost * 0.42}>
        <rect x={-WALL_W / 2} y={FLOOR - h} width={WALL_W} height={h} fill={INK} />
        {new Array(rows).fill(0).map((_, i) => {
          const y = FLOOR - (i + 1) * 74;
          const odd = i % 2;
          return (odd ? [[-85, 38], [-41, 82], [47, 38]] : [[-85, 82], [3, 82]]).map(([x, w], j) => (
            <rect key={`${i}${j}`} x={x} y={y + 5} width={w} height={64} rx={7} fill={mix(face, random(`${id}${i}${j}`) < 0.3 ? '#ffffff' : '#17122e', 0.14)} />
          ));
        })}
        <path d={dots} transform={`translate(${-WALL_W / 2},${FLOOR - 2100})`} fill={INK} opacity={0.42} />
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ la onda del protón */

const Onda: React.FC<{t: number; v: (k: string, d?: number) => number}> = ({t, v}) => {
  const [on, cx, right] = [v('wave'), v('wx', -330), v('wr')];
  if (on < 0.01) return null;
  const Y = FLOOR - 160;
  const H = WALL_W / 2;
  const env = (x: number) => {
    const g = (q: number) => Math.exp(-(((q - cx) / 210) ** 2));
    // lo que llega a la orilla de la pared decae adentro, y del otro lado queda solo un pedacito
    if (x < -H) return g(x);
    const far = right * 0.3;
    if (x < H) return lerp(g(-H), far * Math.exp(-((110 / 120) ** 2)), (1 - Math.exp(-(x + H) / 50)) / (1 - Math.exp(-WALL_W / 50)));
    return far * Math.exp(-(((x - H - 110) / 120) ** 2));
  };
  const pts: string[] = [];
  const low: string[] = [];
  for (let x = -1000; x <= 520; x += 7) {
    const e = env(x) * on;
    const inside = x > -H && x < H;
    const w = inside ? Math.cos(-H * 0.05 - t * 12) : Math.cos((x < 0 ? x : x - WALL_W) * 0.05 - t * 12);
    pts.push(`${x},${(Y - 190 * e * w).toFixed(1)}`);
    low.push(`${x},${(Y - 215 * e).toFixed(1)}`);
  }
  const line = `M${pts.join('L')}`;
  const hill = `M-1000,${Y}L${low.join('L')}L520,${Y}Z`;
  const eyes = (x: number, y: number, k: number, gx: number) => (
    <g transform={`translate(${x},${y}) scale(${k})`} opacity={c01(k * 3)}>
      {[-1, 1].map((q) => (
        <g key={q} transform={`translate(${q * 38},0)`}>
          <ellipse rx={29} ry={33} fill="#fff" stroke={INK} strokeWidth={6} />
          <circle cx={gx * 12} r={15} fill={INK} />
          <circle cx={gx * 12 - 5} cy={-6} r={5} fill="#fff" />
        </g>
      ))}
    </g>
  );
  return (
    <g>
      <path d={hill} fill={neon.orange} opacity={0.42 * on} />
      <path d={line} fill="none" stroke="#5fe9ff" strokeWidth={46} strokeLinejoin="round" opacity={0.25 * on} />
      <path d={line} fill="none" stroke={neon.orange} strokeWidth={24} strokeLinejoin="round" opacity={on} />
      <path d={line} fill="none" stroke="#fff" strokeWidth={8} strokeLinejoin="round" opacity={on} />
      {eyes(cx, Y - 232, on, 1)}
      {/* el pedacito que se asoma */}
      {right > 0.02 && eyes(H + 112, Y - 96 - 6 * Math.sin(t * 9), 0.62 * back(c01(right * 1.4)) * on, Math.sin(t * 3.4))}
    </g>
  );
};

/* ------------------------------------------------------------------ destello de fusión */

const Fusion: React.FC<{t: number; at: number; x: number}> = ({t, at, x}) => {
  const u = t - at;
  if (u < 0 || u > 2.6) return null;
  const p = 1 - Math.exp(-u * 5);
  const fade = c01((2.6 - u) / 1.6);
  return (
    <g transform={`translate(${x},${FLOOR - 150})`}>
      <circle r={90 + p * 480} fill="url(#tFus)" opacity={0.9 * fade} style={{mixBlendMode: 'screen'}} />
      {new Array(18).fill(0).map((_, i) => (
        <path key={i} d={`M-15,${-160 - p * 60} L0,${-190 - p * (430 + 200 * random(`fu${i}`))} L15,${-160 - p * 60} Z`} fill={i % 3 ? neon.amber : '#fff'} opacity={fade} transform={`rotate(${i * 20 + u * 14})`} />
      ))}
      {[0, 0.12].map((d) => {
        const q = c01((u - d) / 0.6);
        return <circle key={d} r={100 + q * 900} fill="none" stroke="#fff" strokeWidth={36 * (1 - q)} opacity={q > 0 ? 1 - q : 0} />;
      })}
    </g>
  );
};
/** rayito de luz: onda corta que sale volando */
const Foton: React.FC<{len?: number; color?: string}> = ({len = 170, color = '#ffe27a'}) => {
  let d = 'M0,0';
  for (let i = 0; i < 5; i++) d += ` q${len / 20},${i % 2 ? 26 : -26} ${len / 5},0`;
  return (
    <>
      <path d={d} fill="none" stroke={color} strokeWidth={15} strokeLinecap="round" />
      <path d={`M${len + 2},-20 L${len + 40},0 L${len + 2},20 Z`} fill={color} />
    </>
  );
};

/* ------------------------------------------------------------------ el centro del Sol */

const DRIFT = new Array(34).fill(0).map((_, i) => ({x: (random(`dx${i}`) - 0.5) * 3600, y: (random(`dy${i}`) - 0.62) * 3000, r: 16 + random(`dr${i}`) * 34, a: random(`da${i}`) * 6.28, v: 0.5 + random(`dv${i}`)}));
const CELLS = (() => {
  const out: Array<{x: number; y: number; p: number; f: number}> = [];
  for (let r = -5; r <= 5; r++)
    for (let c = -4; c <= 4; c++) {
      const [x, y] = [c * 330 + (r % 2 ? 165 : 0) + (random(`cx${r}${c}`) - 0.5) * 110, r * 268 + 300 + (random(`cy${r}${c}`) - 0.5) * 90];
      if (Math.hypot(x, y) < 1370 && !(c === 0 && r === 0)) out.push({x, y, p: random(`ce${r}${c}`), f: random(`cf${r}${c}`)});
    }
  return out;
})();
const SPARK = new Array(170).fill(0).map((_, i) => {
  const a = random(`ka${i}`) * 6.283;
  const q = Math.sqrt(random(`kr${i}`)) * 1330;
  return {x: Math.cos(a) * q, y: Math.sin(a) * q, p: random(`kp${i}`), v: 0.9 + random(`kv${i}`) * 1.3};
});
const GRAIN = new Array(230).fill(0).map((_, i) => {
  const a = random(`ga${i}`) * 6.283;
  const q = Math.sqrt(random(`gr${i}`)) * 2900;
  return {x: Math.cos(a) * q, y: Math.sin(a) * q, r: 70 + random(`gs${i}`) * 130, p: random(`gp${i}`) * 6.28};
});
/** crestas que respiran alrededor de una capa del Sol */
const blob = (r: number, amp: number, n: number, t: number) => {
  let d = '';
  for (let i = 0; i <= 120; i++) {
    const a = (i / 120) * Math.PI * 2;
    const q = r + amp * Math.sin(a * n + t * 1.3) + amp * 0.6 * Math.sin(a * (n + 5) - t * 1.9);
    d += `${i ? 'L' : 'M'}${(Math.cos(a) * q).toFixed(0)},${(Math.sin(a) * q).toFixed(0)}`;
  }
  return d + 'Z';
};

const Centro: React.FC<{l: TunelLayer; t: number; s: number; cx: number; cy: number; v: (k: string, d?: number) => number}> = ({l, t, s, cx, cy, v}) => {
  const [q, heat, floor, stageK, blaze, many] = [v('q'), v('heat'), v('floor', 1), v('stageK', 1), v('blaze'), v('many')];
  const deep = v('layers') > 0.5;
  const lk = v('lk', 1);
  const A = actAt(l.a, t);
  const B = actAt(l.b, t);
  const C = actAt(l.c, t);
  const qx = v('qx', -300);
  const wall = v('wall');
  const wave = v('wave');
  const ghosts = v('ghosts');
  const floorPath = useMemo(() => dotsPath(4200, 900, 30, (_, y) => (0.75 - y * 1.6) * 0.75), []);
  const surf = (() => {
    let d = 'M-2600,2400 L-2600,440';
    for (let x = -2600; x <= 2600; x += 40) d += ` L${x},${(FLOOR + 7 * Math.sin(x * 0.012 + t * 3) + 5 * Math.sin(x * 0.031 - t * 4)).toFixed(1)}`;
    return `${d} L2600,2400 Z`;
  })();
  return (
    <g>
      {deep && (
        <g transform={`scale(${lk})`}>
          <path d={blob(R + 40, 46, 17, t)} fill="#ff8a1f" />
          <circle r={R} fill="#ffbe3d" />
          <path d={blob(2330, 40, 13, -t)} fill="#ff8230" />
          <path d={blob(1760, 30, 11, t)} fill="#d93a4a" />
          {GRAIN.map((g, i) => (Math.hypot(g.x, g.y) > 1500 ? <circle key={i} cx={g.x + Math.sin(t * 0.9 + g.p) * 26} cy={g.y + Math.cos(t * 1.1 + g.p) * 26} r={g.r} fill={i % 2 ? '#fff1a8' : '#7a1038'} opacity={0.17} /> : null))}
        </g>
      )}
      {deep ? <path d={blob(1430, 18, 9, t)} transform={`scale(${lk})`} fill={mix(mix(mix('#3d0b2c', '#5e1230', heat), '#d8322a', blaze / 0.4), '#ffb52e', ((blaze - 0.4) / 0.6) * 0.85)} /> : <rect x={cx - 800 / s} y={cy - 1500 / s} width={1600 / s} height={3000 / s} fill={mix('#3d0b2c', '#5e1230', heat)} />}
      {/* resplandor y manchas del centro clásico */}
      {s > 0.36 && <circle cx={cx * 0.4} cy={160} r={1150} fill="url(#tHot)" opacity={(0.55 + heat * 0.45) * (1 - q) * c01((s - 0.36) / 0.3)} />}
      {q > 0.001 && !deep && (
        <g>
          <circle cx={qx} cy={FLOOR - 160} r={q * 3000} fill="#07323f" />
          <circle cx={qx} cy={FLOOR - 160} r={Math.min(q * 3000, 1300)} fill="url(#tCool)" />
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const p = (t * 0.22 + i / 6) % 1;
            return <circle key={i} cx={qx} cy={FLOOR - 160} r={Math.min(q * 3000, p * 1900)} fill="none" stroke="#35c9d6" strokeWidth={10} opacity={0.28 * (1 - p)} />;
          })}
          {q < 1 && <circle cx={qx} cy={FLOOR - 160} r={q * 3000} fill="none" stroke="#9ff6ff" strokeWidth={34} />}
        </g>
      )}
      {/* protones lejanos, siempre en movimiento */}
      {s > 0.16 &&
        DRIFT.map((d, i) => {
          const sp = 1 + heat * 2.2;
          const [x, y] = [d.x + Math.sin(t * d.v * sp + d.a) * 130, d.y + Math.cos(t * d.v * 1.3 * sp + d.a) * 110];
          return (
            <g key={i} transform={`translate(${x},${y})`} opacity={0.5}>
              <circle r={d.r} fill={mix(i % 2 ? '#c23a3a' : '#a02a5a', '#1b8a96', q)} />
              <path d={`M0,${-d.r * 0.45} V${d.r * 0.45} M${-d.r * 0.45},0 H${d.r * 0.45}`} stroke={mix('#ffb08a', '#8ff0ff', q)} strokeWidth={d.r * 0.2} strokeLinecap="round" />
            </g>
          );
        })}

      {/* son tantos: celdas iguales a la del escenario, con destellos por todos lados */}
      {many > 0.01 && (
        <g opacity={c01(many * 2)}>
          {CELLS.map((c, i) => {
            const k = back(c01(many * 2 - c.p));
            // casi todas esperan; solo unas pocas, al azar, lo logran
            const f = (t * 0.09 + c.p * 7) % 1;
            const lit = f < 0.045 ? 1 - f / 0.045 : 0;
            // nada pasa por detrás del titular
            const clear = c01((EYE[1] + (c.y - cy) * s - 540) / 60);
            if (k <= 0 || !clear) return null;
            return (
              <g key={i} transform={`translate(${c.x},${c.y}) scale(${0.42 * k})`} opacity={clear}>
                {s > 0.05 && (
                  <>
                    <rect x={-60} y={-470} width={120} height={470} rx={12} fill="#6a55e6" stroke="#fff" strokeWidth={10} />
                    {[-1, 1].map((q2) => {
                      const x = q2 * (q2 < 0 && lit > 0 ? -150 : 220);
                      return (
                        <g key={q2} transform={`translate(${x},-150)`}>
                          <circle r={112} fill={q2 < 0 ? neon.orange : neon.amber} stroke="#fff" strokeWidth={9} />
                          <circle cx={-34} cy={-10} r={20} fill={INK} />
                          <circle cx={34} cy={-10} r={20} fill={INK} />
                        </g>
                      );
                    })}
                  </>
                )}
                {lit > 0 && <path d="M0,-420 L70,-90 L420,0 L70,90 L0,420 L-70,90 L-420,0 L-70,-90 Z" transform={`translate(150,-160) scale(${0.5 + (1 - lit) * 0.9}) rotate(${c.f * 80})`} fill="#fff6c8" opacity={lit} />}
              </g>
            );
          })}
          {SPARK.map((k, i) => {
            const f = (t * k.v + k.p) % 1;
            return f < 0.4 ? <path key={i} transform={`translate(${k.x},${k.y}) scale(${0.35 + f})`} d="M0,-90 L16,-16 L90,0 L16,16 L0,90 L-16,16 L-90,0 L-16,-16 Z" fill={i % 3 ? '#fff6c8' : '#fff'} opacity={many * (1 - f / 0.4)} /> : null;
          })}
        </g>
      )}

      {/* ---- escenario */}
      <g transform={`translate(0,${lerp(FLOOR, 300, c01((1 - stageK) / 0.58))}) scale(${stageK}) translate(0,${-FLOOR})`}>
        {floor > 0.01 && (
          <g opacity={floor} clipPath={deep && lk < 1.01 ? 'url(#tCore)' : undefined}>
            <path d={surf} fill={mix('#8f1f3c', '#0f5f6b', q)} />
            <path d={floorPath} transform={`translate(-2100,${FLOOR + 14})`} fill={INK} opacity={0.4} />
            <path d={surf} fill="none" stroke={mix('#ff8a5a', '#7ff0ff', q)} strokeWidth={11} />
            {new Array(16).fill(0).map((_, i) => {
              const p = (t * 0.7 + random(`bu${i}`)) % 1;
              return <circle key={i} cx={-1700 + i * 215} cy={FLOOR + 200 - p * 190} r={10 + p * 20} fill="none" stroke={mix('#ff8a5a', '#7ff0ff', q)} strokeWidth={7} opacity={(1 - p) * 0.8} />;
            })}
          </g>
        )}
        {/* líneas de repulsión mientras se acercan */}
        {v('field') > 0.01 &&
          [0, 1, 2, 3, 4].map((i) => {
            const p = (t * 2.4 + i / 5) % 1;
            return [-1, 1].map((d) => (
              <path key={`${i}${d}`} d={`M${d * (24 + p * 190)},${FLOOR - 330} Q${d * (84 + p * 190)},${FLOOR - 160} ${d * (24 + p * 190)},${FLOOR + 10}`} fill="none" stroke="#b9acff" strokeWidth={15 * (1 - p) + 3} opacity={v('field') * (1 - p)} strokeLinecap="round" />
            ));
          })}
        <Fusion t={t} at={l.fusion[0]} x={l.fusion[1]} />
        <Wall h={wall * 1900} ghost={v('ghost')} id="tWall" t={t} hit={v('wallHit')} />
        {v('wall2') > 0.01 && (
          <g transform="translate(-1080,0)">
            <Wall h={v('wall2') * 1900} ghost={0} id="tWall2" t={t} />
          </g>
        )}
        <Onda t={t} v={v} />
        {/* B, el que espera del otro lado */}
        <g transform={`translate(${v('bx', 300)},${FLOOR + v('by')})`}>
          <Proton t={t} seed="b" color={neon.amber} {...B} walk={v('bw')} squash={v('bsq')} hot={heat * 0.4} />
        </g>
        {/* repetición del paso: siluetas que cruzan la pared */}
        {ghosts > 0.01 &&
          new Array(v('rastro') ? 4 : 7).fill(0).map((_, i, all) => {
            const p = i / (all.length - 1);
            const on = c01(ghosts * 8 - i);
            const pulse = Math.max(0, 1 - Math.abs(((t * 1.6) % 1.3) * 6 - i) * 0.8);
            return (
              <g key={i} transform={`translate(${lerp(-430, 105, p)},${FLOOR - 154})`} opacity={on * (0.35 + 0.65 * (v('rastro') ? p : pulse))}>
                <circle r={BODY} fill={neon.orange} opacity={v('rastro') ? 0.1 : 0.22} />
                <circle r={BODY} fill="none" stroke="#fff" strokeWidth={9} strokeDasharray="34 24" />
              </g>
            );
          })}
        {/* A, la que cruza */}
        {wave < 0.99 && v('aOn', 1) > 0.01 && (
          <g transform={`translate(${v('ax', -300)},${FLOOR + v('ay')}) scale(${v('aOn', 1)})`} opacity={1 - wave}>
            <Proton t={t} seed="a" {...A} walk={v('aw')} squash={v('asq')} hot={heat * 0.8} sweat={v('sweat')} />
          </g>
        )}
        {/* los demás tampoco la brincan */}
        {v('jumpers') > 0.01 &&
          [-1050, -770, -520, 520, 790, 1060].map((x, i) => {
            const p = (t * 1.35 + random(`ju${i}`)) % 1;
            const y = -Math.sin(p * Math.PI) * (250 + random(`jh${i}`) * 330);
            return (
              <g key={x} transform={`translate(${x},${FLOOR + y}) scale(${0.86 * v('jumpers')})`}>
                <Proton t={t} seed={`j${i}`} color={i % 2 ? neon.amber : '#ff6a3d'} face={p < 0.5 ? 'mad' : 'scared'} gaze={[x < 0 ? 0.8 : -0.8, -0.7]} arms={p < 0.6 ? [150, 150] : [60, 60]} squash={p > 0.94 || p < 0.06 ? 0.7 : -0.3} />
              </g>
            );
          })}
        {/* C, la que espera miles de millones de años */}
        {v('cOn') > 0.01 && (
          <g transform={`translate(-1370,${FLOOR})`}>
            <Proton t={t} seed="c" {...C} beard={v('beard')} />
            {/* telaraña entre ella y la pared, con su araña */}
            <g opacity={v('web')} fill="none" stroke="#e8e4ff" strokeWidth={5}>
              {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M205,-640 L${[-40, 20, 90, 150, 205][i]},${[-262, -270, -300, -270, -210][i]}`} />)}
              {[0.35, 0.6, 0.85].map((k) => <path key={k} d={[0, 1, 2, 3, 4].map((i) => `${i ? 'L' : 'M'}${lerp(205, [-40, 20, 90, 150, 205][i], k)},${lerp(-640, [-262, -270, -300, -270, -210][i], k)}`).join('')} />)}
              <g transform={`translate(60,${-560 + v('web') * 90 + Math.sin(t * 2) * 16})`}>
                <path d="M0,0 V-300" />
                <path d="M-14,0 L-46,-22 M-14,8 L-48,12 M-12,14 L-40,40 M14,0 L46,-22 M14,8 L48,12 M12,14 L40,40" stroke={INK} strokeWidth={8} strokeLinecap="round" />
                <circle cy={6} r={24} fill={INK} stroke="#e8e4ff" />
                <circle cx={-8} cy={4} r={6} fill="#fff" stroke="none" />
                <circle cx={8} cy={4} r={6} fill="#fff" stroke="none" />
              </g>
            </g>
          </g>
        )}
        {/* luz que sale del abrazo */}
        {t > l.fusion[0] &&
          t < l.fusion[0] + 4 &&
          [-150, -118, -62, -28, 20, -90].map((a, i) => {
            const u = t - l.fusion[0] - i * 0.07;
            return u > 0 ? (
              <g key={i} transform={`translate(${l.fusion[1]},${FLOOR - 150}) rotate(${a}) translate(${180 + u * 1150},0)`} opacity={c01(1.7 - u)}>
                <Foton />
              </g>
            ) : null;
          })}
      </g>
      {/* superficie: tapa el corte cuando se ve desde la Tierra */}
      {v('cover', 1) > 0.01 && s < 0.7 && (
        <g opacity={v('cover', 1)}>
          <circle r={R} fill="#ffd04a" />
          <circle r={R * 0.8} cx={-300} cy={-350} fill="#fff0a0" opacity={0.75} />
          {GRAIN.map((g, i) => <circle key={i} cx={g.x + Math.sin(t * 0.9 + g.p) * 26} cy={g.y} r={g.r} fill={i % 3 ? '#fff8cf' : '#ff9a2a'} opacity={0.4} />)}
        </g>
      )}
    </g>
  );
};

/* ------------------------------------------------------------------ el patio, de día */

const DON: PersonLook = {age: 'old', skin: '#b8794c', hair: 'side', hairColor: '#e9e6f5', beard: 'mustache', outfit: 'shirt', top: '#19a08c', bottom: '#6a4b3a', shoes: '#8a4a1c'};

const Cat: React.FC<{t: number; awake: number; dark: number}> = ({t, awake, dark}) => {
  const c = '#3a3358';
  const tail = Math.sin(t * 2.1) * 16;
  return (
    <g>
      <path d={`M104,-22 Q176,-10 168,${46 + tail * 0.4} Q164,${92 + tail} ${140 + tail},${98 + tail * 0.5}`} fill="none" stroke={c} strokeWidth={25} strokeLinecap="round" />
      <g transform={`translate(0,${Math.sin(t * 2) * 1.5})`}>
        <path d="M-94,2 Q-112,-98 0,-104 Q128,-104 126,2 Z" fill={c} />
        <path d="M20,-102 q10,26 -4,46 M58,-98 q12,26 0,46 M92,-82 q10,20 2,38" stroke="#241f3d" strokeWidth={11} strokeLinecap="round" fill="none" />
        <g transform={`translate(-60,-92) rotate(${awake * -6})`}>
          <path d="M-62,-30 L-64,-98 L-22,-66 Z M62,-30 L64,-98 L22,-66 Z" fill={c} />
          <path d="M-52,-48 L-54,-80 L-34,-64 Z M52,-48 L54,-80 L34,-64 Z" fill="#ff8fa8" />
          <ellipse rx={74} ry={62} cy={-14} fill={c} />
          <ellipse rx={36} ry={25} cy={16} fill="#fff1e2" />
          {[-1, 1].map((q) =>
            awake > 0.4 ? (
              <g key={q} transform={`translate(${q * 31},-20)`}>
                <circle r={21} fill={mix('#ffe27a', neon.lime, dark)} />
                <ellipse rx={lerp(5, 13, dark)} ry={16} fill={INK} />
                <circle cx={-6} cy={-7} r={5} fill="#fff" />
              </g>
            ) : (
              <path key={q} d={`M${q * 31 - 16},-20 Q${q * 31},-6 ${q * 31 + 16},-20`} stroke="#fff1e2" strokeWidth={6} strokeLinecap="round" fill="none" />
            ),
          )}
          <path d="M-8,4 H8 L0,13 Z" fill="#ff8fa8" />
          <path d="M0,13 Q-4,24 -14,22 M0,13 Q4,24 14,22" stroke={INK} strokeWidth={4.5} strokeLinecap="round" fill="none" />
          <path d="M-44,8 L-92,0 M-44,16 L-90,22 M44,8 L92,0 M44,16 L90,22" stroke="#fff" strokeWidth={3.5} opacity={0.7} />
        </g>
        <ellipse cx={-52} cy={-3} rx={26} ry={13} fill="#fff1e2" />
        <ellipse cx={-2} cy={-3} rx={26} ry={13} fill="#fff1e2" />
      </g>
    </g>
  );
};

const FLOWERS = new Array(46).fill(0).map((_, i) => ({x: -70 + random(`fx${i}`) * 300, y: 640 + random(`fy${i}`) ** 1.3 * 420, r: 15 + random(`fr${i}`) * 15, c: i % 3}));
const Patio: React.FC<{t: number; l: TunelLayer; v: (k: string, d?: number) => number}> = ({t, l, v}) => {
  const dark = v('dark');
  const sky = useMemo(() => dotsPath(2400, 1200, 26, (_, y) => (y - 0.45) * 0.55), []);
  const barda = useMemo(() => dotsPath(2400, 540, 17, (u, y) => (y * 0.9 - 0.25 + (u - 0.5) * 0.2) * 0.8), []);
  const swing = (i: number) => Math.sin(t * 1.9 + i * 0.8) * 5 + Math.sin(t * 3.1 + i) * 2;
  const rope = (x: number) => 836 + ((x - 500) / 700) ** 2 * -60;
  const cloth: Array<[number, string, React.ReactNode]> = [
    [255, '#ff4fa3', <path key="a" d="M-66,0 H66 L104,46 L74,72 L58,54 V170 H-58 V54 L-74,72 L-104,46 Z" />],
    [925, '#fff1d6', <path key="c" d="M-52,0 H52 L58,190 H12 L0,70 L-12,190 H-58 Z" />],
    [1140, neon.orange, <path key="d" d="M-44,0 H44 L74,176 H-74 Z" />],
  ];
  return (
    <g>
      <rect x={-900} y={-900} width={2900} height={2700} fill="url(#tSky)" />
      <path d={sky} transform="translate(-660,120)" fill="#fff" opacity={0.13} />
      {[[60, 560, 1], [1180, 700, 0.8], [-420, 660, 1.2], [470, 470, 0.6]].map(([x, y, k], i) => (
        <g key={i} transform={`translate(${x + t * 9 * k},${y}) scale(${k})`} fill="#fff" opacity={0.8}>
          <ellipse rx={130} ry={34} />
          <ellipse cx={-34} cy={-30} rx={62} ry={44} />
          <ellipse cx={44} cy={-22} rx={50} ry={36} />
        </g>
      ))}
      {/* barrio lejano */}
      {[[-560, 330, '#f0a0b8'], [-250, 230, '#ffd28a'], [-40, 290, '#8fd8d0'], [230, 200, '#ffb08a'], [420, 260, '#f0a0b8'], [650, 150, '#ffe0a0'], [850, 190, '#8fc8f0'], [1130, 160, '#ffb08a'], [1350, 220, '#ffd28a']].map(([x, h, c], i) => (
        <g key={i}>
          <rect x={x as number} y={1080 - (h as number)} width={215} height={400} fill={c as string} />
          <rect x={(x as number) + 140} y={1080 - (h as number)} width={75} height={400} fill="#1a4a78" opacity={0.16} />
          {[0, 1].map((j) => <rect key={j} x={(x as number) + 28 + j * 62} y={1080 - (h as number) + 42} width={36} height={50} rx={5} fill="#2f6fa8" />)}
        </g>
      ))}
      {/* tendedero */}
      <path d={`M-420,${rope(-420)} Q500,${2 * rope(500) - rope(-420) + 12} 1420,${rope(1420)}`} fill="none" stroke="#fff" strokeWidth={6} />
      {cloth.filter(([x]) => !v('corona') || x !== 925).map(([x, c, d], i) => (
        <g key={i} transform={`translate(${x},${rope(x) - 34}) rotate(${swing(i)})`}>
          <g fill={c}>{d}</g>
          <g fill="#17122e" opacity={0.14} transform="translate(26,8) scale(0.6,1)">{d}</g>
          {[-38, 38].map((q) => <rect key={q} x={q - 6} y={-16} width={12} height={36} rx={5} fill={neon.amber} />)}
        </g>
      ))}
      {/* barda */}
      <rect x={-900} y={1046} width={2900} height={520} fill="#ff7a52" />
      <path d={barda} transform="translate(-660,1060)" fill="#8f2440" opacity={0.42} />
      <rect x={-900} y={1024} width={2900} height={44} rx={10} fill="#ffd9a8" />
      <rect x={-900} y={1060} width={2900} height={16} fill="#8f2440" opacity={0.35} />
      {/* piso de mosaico */}
      <rect x={-900} y={1500} width={2900} height={1200} fill="#2f8f9a" />
      {new Array(5).fill(0).map((_, r) =>
        new Array(17).fill(0).map((__, c) => {
          const k = 1 + r * 0.28;
          return (r + c) % 2 ? <path key={`${r}${c}`} d={`M${540 + (c - 8) * 150 * k},${1500 + r * 88 + r * r * 8} h${150 * k} l${(c - 7.5) * 42},${88 + (2 * r + 1) * 8} h${-150 * (k + 0.28)} Z`} fill="#ffe6bd" /> : null;
        }),
      )}
      <rect x={-900} y={1494} width={2900} height={12} fill="#7a1f3a" opacity={0.6} />
      {/* sombra larga: la luz viene del Sol, arriba a la derecha */}
      <path d="M330,1556 L470,1556 L150,1740 L-90,1740 Z" fill="#17122e" opacity={0.32 * (1 - dark)} />
      {/* bugambilia */}
      <path d="M-30,1500 C10,1300 -40,1000 60,760 M-10,1300 C70,1180 90,1000 150,900" stroke="#5a7a3a" strokeWidth={20} fill="none" strokeLinecap="round" />
      {FLOWERS.map((f, i) => (
        <g key={i} transform={`translate(${f.x + Math.sin(t * 1.3 + i) * 4},${f.y})`}>
          {[0, 120, 240].map((a) => <ellipse key={a} cx={Math.cos((a * Math.PI) / 180) * f.r * 0.6} cy={Math.sin((a * Math.PI) / 180) * f.r * 0.6} rx={f.r} ry={f.r * 0.72} transform={`rotate(${a})`} fill={['#ff3f98', '#e02f86', '#ff74b8'][f.c]} />)}
          <circle r={f.r * 0.24} fill="#fff6c8" />
        </g>
      ))}
      {/* macetas */}
      {[[790, 1500, '#ffb03a', 1.1], [955, 1520, '#5b46d6', 0.86]].map(([x, y, c, k], i) => (
        <g key={i} transform={`translate(${x},${y}) scale(${k})`}>
          {[-52, -26, 0, 26, 52].map((a, j) => <path key={a} d="M0,-90 Q-30,-190 0,-270 Q30,-190 0,-90" fill={j % 2 ? '#1f9a62' : '#36c27a'} transform={`rotate(${a + Math.sin(t * 1.4 + i + j) * 2} 0 -90)`} />)}
          <path d="M-74,-100 H74 L54,40 H-54 Z" fill={c as string} />
          <path d="M-22,-100 H-74 L-54,40 H-14 Z" fill={INK} opacity={0.2} />
          <rect x={-84} y={-122} width={168} height={34} rx={9} fill={mix(c as string, '#ffffff', 0.35)} />
        </g>
      ))}
      {/* apagón de la escena: se mezcla antes de la gente para que ellos queden un poco más claros */}
      <rect x={-900} y={-900} width={2900} height={3000} fill="#0a0c2e" opacity={dark * 0.86} />
      {dark > 0.05 && new Array(46).fill(0).map((_, i) => <circle key={i} cx={-300 + random(`nx${i}`) * 1700} cy={430 + random(`ny${i}`) * 560} r={2 + random(`nr${i}`) * 4} fill="#dfe4ff" opacity={dark * (0.4 + 0.5 * Math.sin(t * 5 + i))} />)}
      <g transform="translate(712,1030)" style={dark > 0.01 ? {filter: `brightness(${1 - dark * 0.34 * (1 - v('foco'))})${v('corona') ? ' drop-shadow(5px -4px 0 #ff8a1f)' : ''}`} : undefined}>
        <Cat t={t} awake={v('cat')} dark={dark} />
      </g>
      <g transform={`translate(${352 + 213},640) scale(-1,1)`} style={dark > 0.01 ? {filter: `brightness(${1 - dark * 0.36 * (1 - v('foco'))}) saturate(${1 - dark * 0.3})${v('corona') ? ' drop-shadow(-5px -4px 0 #ff8a1f)' : ''}`} : undefined}>
        <Person who={DON} act={{acts: l.don}} h={900} seed="don" t={t} />
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ rótulos de datos (fijos en la pantalla) */

const Tag: React.FC<{g: NonNullable<TunelLayer['tags']>[number]; t: number}> = ({g, t}) => {
  const p = c01((t - g.from) / 0.16);
  const out = c01((g.to - t) / 0.14);
  if (p <= 0 || out <= 0) return null;
  const n = g.count ? Math.round(g.count[1] * (c01((t - g.from) / g.count[0]) ** (g.count[2] ?? 2))) : 0;
  const text = g.count ? `${n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')}${g.text}` : g.text;
  const full = g.count ? `${g.count[1].toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')}${g.text}` : g.text;
  const size = g.size ?? 78;
  const w = Math.max(full.length * size * 0.6, (g.sub?.length ?? 0) * 40 * 0.6) + 64;
  return (
    <g transform={`translate(${g.x},${g.y}) scale(${1.18 - 0.18 * back(p)})`} opacity={Math.min(p, out)}>
      <rect x={-w / 2} y={-size * 0.78} width={w} height={size * 1.12 + (g.sub ? 58 : 14)} rx={20} fill={neon.night} opacity={0.92} />
      <text textAnchor="middle" y={size * 0.16} fontFamily={fonts.jet} fontWeight={800} fontSize={size} fill={neon.lime}>
        {text}
      </text>
      {g.sub && (
        <text textAnchor="middle" y={size * 0.16 + 58} fontFamily={fonts.jet} fontWeight={800} fontSize={40} fill="#fff">
          {g.sub}
        </text>
      )}
    </g>
  );
};

/* ------------------------------------------------------------------ todo */

export const TunelBody: React.FC<{l: TunelLayer; seed: string}> = ({l}) => {
  const t = useT(0) + l.t0;
  const v = (k: string, d = 0) => trackAt(l.tracks[k], t, d);
  const {x, y, s} = tunelCam(l.cam, t);
  const shake = v('shake');
  const [ox, oy] = [EYE[0] + Math.sin(t * 95) * 26 * shake, EYE[1] + Math.cos(t * 83) * 26 * shake];
  const sun = 1 - v('dark');
  const patio = s < 0.5 && v('layers') > 0.5;
  const center = `translate(${ox - x * s},${oy - y * s}) scale(${s})`;
  return (
    <Free>
      <defs>
        <clipPath id="tCore">
          <circle r={1420 * Math.min(1, v('lk', 1))} />
        </clipPath>
        <linearGradient id="tSky" gradientUnits="userSpaceOnUse" x1="0" y1="150" x2="0" y2="1060">
          <stop offset="0" stopColor="#0d86bd" />
          <stop offset="0.55" stopColor="#3fc3d8" />
          <stop offset="1" stopColor="#d6f7dc" />
        </linearGradient>
        <radialGradient id="tHot">
          <stop offset="0" stopColor="#ff5a2a" stopOpacity={0.75} />
          <stop offset="0.5" stopColor="#c21f4a" stopOpacity={0.4} />
          <stop offset="1" stopColor="#c21f4a" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="tCool">
          <stop offset="0" stopColor="#2fd0d8" stopOpacity={0.62} />
          <stop offset="0.55" stopColor="#0f8a96" stopOpacity={0.4} />
          <stop offset="1" stopColor="#0f8a96" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="tCorona">
          <stop offset="0.4" stopColor="#ff8a1f" stopOpacity={0.85} />
          <stop offset="1" stopColor="#ff4a1f" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="tFus">
          <stop offset="0" stopColor="#fff3b0" />
          <stop offset="0.35" stopColor="#ffb52e" stopOpacity={0.75} />
          <stop offset="1" stopColor="#ffb52e" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="tHalo">
          <stop offset="0" stopColor="#fff8cf" stopOpacity={0.95} />
          <stop offset="0.3" stopColor="#fff0a0" stopOpacity={0.55} />
          <stop offset="1" stopColor="#fff0a0" stopOpacity={0} />
        </radialGradient>
      </defs>
      {patio && (
        <g transform={`${center} scale(${K}) translate(${-SUN[0]},${-SUN[1]})`}>
          <Patio t={t} l={l} v={v} />
          <circle cx={SUN[0]} cy={SUN[1]} r={430} fill="url(#tHalo)" opacity={v('corona') ? 0 : sun} />
          {/* el sol pega de frente: abanico de luz hacia ellos */}
          <g transform={`translate(${SUN[0]},${SUN[1]})`} style={{mixBlendMode: 'soft-light'}} opacity={sun}>
            {new Array(14).fill(0).map((_, i) => (
              <path key={i} d="M0,0 L1700,-105 L1700,105 Z" fill="#fff6c0" opacity={0.42} transform={`rotate(${i * 25.7 + t * 5})`} />
            ))}
          </g>
        </g>
      )}
      {/* solo en la portada: Sol apagado con la orilla encendida, como eclipse */}
      {v('corona') > 0 && (
        <g transform={center}>
          <circle r={R * 2.3} fill="url(#tCorona)" />
          {new Array(18).fill(0).map((_, i) => (
            <path key={i} d={`M-330,-${R - 60} Q0,-${R + 620 + 260 * Math.sin(i * 1.7)} 330,-${R - 60} Z`} fill={i % 2 ? '#ffb52e' : neon.orange} transform={`rotate(${i * 20 + 7})`} />
          ))}
        </g>
      )}
      <g transform={center} style={v('dark') > 0.01 && patio ? {filter: `brightness(${1 - v('dark') * 0.84}) saturate(${1 - v('dark') * 0.5})`} : undefined}>
        <g>
          {/* llamas alrededor cuando el Sol se ve completo */}
          {s < 0.3 && (
            <g opacity={v('corona') ? 0 : sun}>
              {new Array(18).fill(0).map((_, i) => (
                <path key={i} d={`M-190,-${R - 60} Q0,-${R + 250 + 150 * Math.sin(t * 4 + i * 1.7) + v('blaze') * 900} 190,-${R - 60} Z`} fill={i % 2 ? '#ffd04a' : '#ff9a2a'} transform={`rotate(${i * 20 + t * 7})`} />
              ))}
            </g>
          )}
          <Centro l={l} t={t} s={s} cx={x} cy={y} v={v} />
        </g>
      </g>
      {/* el rayo que sale del Sol y llega a la cara */}
      {v('ray') > 0 && v('ray') < 1 && (
        <g transform={`${center} scale(${K}) translate(${-SUN[0]},${-SUN[1]})`}>
          {[0, 1, 2].map((i) => {
            const p = c01(v('ray') * 1.25 - i * 0.12);
            const [x1, y1] = [562 + i * 14, 800 + i * 26];
            const a = (Math.atan2(y1 - SUN[1], x1 - SUN[0]) * 180) / Math.PI;
            return p > 0 && p < 1 ? (
              <g key={i} transform={`translate(${lerp(SUN[0] - 90, x1, p)},${lerp(SUN[1] + 40, y1, p)}) rotate(${a}) scale(0.62)`} opacity={c01((1 - p) / 0.15)}>
                <Foton color="#fff6c0" len={150} />
              </g>
            ) : null;
          })}
        </g>
      )}
      {v('flash') > 0 && <rect x={0} y={0} width={1080} height={1920} fill="#fff6d8" opacity={v('flash')} />}
      {l.tags?.map((g, i) => <Tag key={i} g={g} t={t} />)}
    </Free>
  );
};
