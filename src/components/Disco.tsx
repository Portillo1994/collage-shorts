// «El mundo es un disco»: un planeta-vinilo continuo para todo el video. Una sola pieza lee el tiempo del VIDEO (t0 + escena)
// y sus pistas, así que las escenas se encadenan con `cut` sin que se note. Lo arma scripts/day-zero-disco.py.
import React, {useMemo} from 'react';
import {Easing, random} from 'remotion';
import type {DiscoLayer, DiscoTrack, PersonLook} from '../types';
import {YUCATAN} from '../data/yucatan';
import {useBeat} from '../lib/beat';
import {CAM_EASE} from '../lib/moves';
import {fonts, neon} from '../theme';
import {Free, LAMPS, useT} from './Fiesta';
import {dotsPath} from './Neon';
import {Person, randomLook, type Act} from './Person';

/** radio del disco y de la etiqueta, en unidades del mundo */
const R = 1000;
const LABEL = 330;
/** pivote y largo del brazo */
const PIVOT: [number, number] = [1130, -1010];
const ARM = 1390;

const c01 = (n: number) => Math.min(1, Math.max(0, n));
const rad = (d: number) => (d * Math.PI) / 180;
const EASE = {...CAM_EASE, out: Easing.out(Easing.cubic), in: Easing.in(Easing.cubic), smooth: Easing.inOut(Easing.cubic), back: Easing.out(Easing.back(1.7)), hold: (x: number) => (x >= 1 ? 1 : 0)};

/** valor de una pista [[t, valor, curva de llegada]] */
export const trackAt = (k: DiscoTrack | undefined, t: number, rest = 0) => {
  if (!k?.length) return rest;
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) {
    const [a, b] = [k[i - 1], k[i]];
    if (t <= b[0]) return a[1] + (b[1] - a[1]) * EASE[b[2] ?? 'smooth'](c01((t - a[0]) / Math.max(0.001, b[0] - a[0])));
  }
  return k[k.length - 1][1];
};
/** tramo sin cortes alrededor de `t`: desde el último salto `hold` (o 1.4 s atrás) hasta el siguiente */
const tramoDe = (k: DiscoTrack, t: number, base?: DiscoTrack): [number, number] => {
  let t0 = t - 1.4;
  let fin = Infinity;
  for (const q of base ? [...k, ...base] : k) {
    if (q[2] !== 'hold') continue;
    if (q[0] <= t) t0 = Math.max(t0, q[0]);
    else fin = Math.min(fin, q[0] - 0.002);
  }
  return [t0, fin];
};
/** resorte que persigue a `meta(s)` desde `t0` hasta `t`: `hz` = qué tan ligero, `z` = qué tanto se pasa (1 = nada) */
const resorte = (meta: (s: number) => number, t: number, t0: number, hz: number, z: number) => {
  const w = 2 * Math.PI * hz;
  const dt = 1 / 120;
  let x = meta(t0);
  let vel = 0;
  for (let s = t0; s < t - 1e-6; s += dt) {
    const h = Math.min(dt, t - s);
    vel += (w * w * (meta(s) - x) - 2 * z * w * vel) * h;
    x += vel * h;
  }
  return x;
};
/**
 * trackAt con peso, como lo anima una persona: toma impulso hacia atrás antes de moverse, sale suave,
 * se pasa apenas y se asienta. Los saltos `hold` (cortes) no rebotan ni se anticipan. `hz` = qué tan ligero es lo que se mueve;
 * `adelanto` = segundos que sale antes (el cuerpo va primero y las manos lo siguen).
 * `base` = track de quien lo carga (la x del actor para su mano): el peso se aplica a la diferencia, así al caminar la mano no se queda atrás.
 */
export const pesoAt = (k: DiscoTrack | undefined, t: number, rest = 0, hz = 3.4, z = 0.6, impulso = 0.16, adelanto = 0, base?: DiscoTrack, baseRest = 0) => {
  if (!k || k.length < 2) return trackAt(k, t, rest);
  const [t0, fin] = tramoDe(k, t, base);
  const de = (s: number) => (base ? trackAt(base, s, baseRest) : 0);
  const T = (s: number, c = Math.max(t0, Math.min(fin, s))) => trackAt(k, c, rest) - de(c);
  const ve = (2 * z) / (2 * Math.PI * hz) + adelanto; // lo que se atrasa un resorte: se compensa viendo esa fracción adelante, así llega a tiempo
  return resorte((s) => {
    const ya = T(s);
    const viene = T(s + 0.24) - ya;
    const quieto = 1 - c01(Math.abs(ya - T(s - 0.07)) / (0.3 * Math.abs(viene) + 1e-6)); // solo toma impulso quien estaba quieto
    return T(s + ve) - impulso * quieto * viene;
  }, t, t0, hz, z) + de(t);
};
/**
 * Lo contrario de lo que viene: cuánto va a moverse el track en los próximos 0.22 s, con signo cambiado y con rebote.
 * Sirve para el cuerpo: se agacha antes de que la mano suba y se estira cuando llega.
 */
export const impulsoAt = (k: DiscoTrack | undefined, t: number, base?: DiscoTrack, hz = 2.6, z = 0.5) => {
  if (!k || k.length < 2) return 0;
  const [t0, fin] = tramoDe(k, t, base);
  const T = (s: number, c = Math.max(t0, Math.min(fin, s))) => trackAt(k, c) - (base ? trackAt(base, c) : 0);
  return resorte((s) => T(s) - T(s + 0.22), t, t0, hz, z);
};
const mix = (a: string, b: string, p: number) => {
  const h = (s: string) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
  const [x, y] = [h(a), h(b)];
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * c01(p)).toString(16).padStart(2, '0')).join('');
};
/** punta de la aguja cuando está a `r` del centro */
const needle = (r: number): [number, number] => {
  const D = Math.hypot(...PIVOT);
  const b = Math.acos(Math.min(1, Math.max(-1, (ARM * ARM + D * D - r * r) / (2 * ARM * D))));
  const a = Math.atan2(-PIVOT[1], -PIVOT[0]) - b;
  return [PIVOT[0] + Math.cos(a) * ARM, PIVOT[1] + Math.sin(a) * ARM];
};
const arcPath = (r: number) => `M0,${r} A${r},${r} 0 1 1 0.1,${r}`;

/* ------------------------------------------------------------------ lo que hay en la orilla del mundo */

type Kind = 'casa' | 'torre' | 'arbol' | 'cactus' | 'volcan' | 'palma' | 'faro' | 'edificio';
const WORLD: Array<[number, Kind, number]> = [
  [-24, 'edificio', 1.1], [-17, 'casa', 1], [-9.5, 'arbol', 0.9], [9, 'casa', 1.1], [16, 'torre', 1], [22, 'edificio', 0.9], [30, 'arbol', 1.1], [38, 'casa', 0.9],
  [50, 'cactus', 1], [57, 'cactus', 0.75], [70, 'volcan', 1], [86, 'arbol', 1], [92, 'arbol', 0.8], [100, 'casa', 1], [109, 'torre', 0.85], [118, 'arbol', 1.1],
  [131, 'palma', 1], [137, 'palma', 0.8], [163, 'palma', 0.9], [169, 'palma', 1.15], [205, 'faro', 1], [214, 'palma', 0.9],
  [226, 'casa', 1], [236, 'edificio', 1.2], [243, 'edificio', 0.9], [254, 'arbol', 1.1], [266, 'cactus', 1.1], [279, 'volcan', 0.8], [294, 'torre', 1.1], [303, 'casa', 0.9], [312, 'arbol', 1], [322, 'cactus', 0.9],
];
const Thing: React.FC<{kind: Kind; k: number; i: number; t: number; hit: number}> = ({kind, k, i, t, hit}) => {
  const c = LAMPS[i % 5];
  const win = (x: number, y: number, j: number, w = 18) => <rect key={j} x={x} y={y} width={w} height={22} fill={random(`w${i}${j}`) < 0.65 ? neon.amber : '#17152f'} />;
  switch (kind) {
    case 'edificio':
      return (
        <g transform={`scale(${k})`}>
          <rect x={-52} y={-270} width={104} height={290} fill="#3f51ff" />
          <rect x={14} y={-270} width={38} height={290} fill="#0b0a1c" opacity={0.3} />
          {new Array(18).fill(0).map((_, j) => win(-38 + (j % 3) * 29, -248 + Math.floor(j / 3) * 40, j))}
        </g>
      );
    case 'casa':
      return (
        <g transform={`scale(${k})`}>
          <rect x={-62} y={-104} width={124} height={124} fill={['#8a6bff', '#d8327a', '#19a08c'][i % 3]} />
          <rect x={24} y={-104} width={38} height={124} fill="#0b0a1c" opacity={0.28} />
          <rect x={-72} y={-116} width={144} height={16} fill="#17152f" />
          <path d="M20,-116 v-40 q22,-12 44,0 v40 z" fill="#17152f" />
          <rect x={-14} y={-54} width={34} height={74} fill="#17152f" />
          {win(-50, -78, 1, 24)}
          {win(32, -78, 2, 24)}
        </g>
      );
    case 'torre':
      return (
        <g transform={`scale(${k})`}>
          <path d="M-34,16 L0,-330 L34,16 M-27,-50 L20,-126 M27,-50 L-20,-126 M-16,-150 L10,-220 M16,-150 L-10,-220" stroke="#8f8be0" strokeWidth={9} fill="none" />
          <circle cy={-338} r={13 + 8 * hit} fill={neon.orange} />
          <path d="M-34,-372 a48,48 0 0 0 0,68 M34,-372 a48,48 0 0 1 0,68" stroke={neon.orange} strokeWidth={7} fill="none" opacity={0.3 + 0.7 * hit} />
        </g>
      );
    case 'arbol':
      return (
        <g transform={`scale(${k}) rotate(${Math.sin(t * 1.4 + i) * 2})`}>
          <rect x={-9} y={-90} width={18} height={106} fill="#4b2f55" />
          <circle cy={-130} r={62} fill="#19a08c" />
          <circle cx={-18} cy={-146} r={36} fill="#2fc9a8" />
        </g>
      );
    case 'cactus':
      return (
        <g transform={`scale(${k})`} stroke="#19a08c" strokeWidth={40} strokeLinecap="round" fill="none">
          <path d="M0,14 V-170 M0,-56 H-52 V-112 M0,-84 H50 V-146" />
          <path d="M-8,8 V-168" stroke="#2fc9a8" strokeWidth={8} />
        </g>
      );
    case 'volcan':
      return (
        <g transform={`scale(${k})`}>
          <path d="M-190,34 L-46,-190 Q0,-172 46,-190 L190,34 Z" fill="#5a3a9c" />
          <path d="M46,-190 L190,34 H60 Z" fill="#0b0a1c" opacity={0.28} />
          <path d="M-46,-190 Q0,-172 46,-190 L68,-150 L40,-126 L14,-150 L-16,-120 L-40,-146 L-68,-150 Z" fill="#fff1d6" />
        </g>
      );
    case 'palma':
      return (
        <g transform={`scale(${k}) rotate(${Math.sin(t * 1.2 + i) * 3})`}>
          <path d="M-8,14 Q14,-110 0,-236" stroke="#8a4a6c" strokeWidth={20} fill="none" />
          {[-150, -112, -76, -40, -4].map((a, j) => (
            <path key={j} d="M0,0 Q62,-52 134,14 Q66,-8 0,0" fill={j % 2 ? '#2fc9a8' : '#19a08c'} transform={`translate(0,-236) rotate(${a + 45})`} />
          ))}
        </g>
      );
    case 'faro':
      return (
        <g transform={`scale(${k})`}>
          <path d="M-36,16 L-22,-230 H22 L36,16 Z" fill="#fff1d6" />
          <path d="M-32,-60 L-29,-110 H29 L32,-60 Z M-26,-156 L-24,-200 H24 L26,-156 Z" fill={neon.orange} />
          <rect x={-26} y={-272} width={52} height={42} fill={c} />
          <path d="M-32,-272 L0,-306 L32,-272 Z" fill="#17152f" />
        </g>
      );
  }
};

/** Muro de bocinas de la playa, con el DJ encima. `a` = ángulo en el disco. */
const DJ: PersonLook = {skin: '#dca273', hair: 'long', hairColor: '#3a2416', beard: 'full', outfit: 'shirt', top: '#19a08c', headphones: '#ffa51f', bottom: '#2f3350'};
const Speakers: React.FC<{hit: number}> = ({hit}) => {
  const box = (x: number, y: number, w: number, h: number, c: string, key: string) => (
    <g key={key} transform={`translate(${x},${y})`}>
      <rect x={-w / 2} y={-h} width={w} height={h} rx={8} fill="#221e4a" stroke={c} strokeWidth={6} />
      <circle cy={-h * 0.36} r={w * 0.33 * (1 + 0.06 * hit)} fill="#0b0a1c" stroke={c} strokeWidth={6} />
      <circle cy={-h * 0.36} r={w * 0.15 * (1 + 0.35 * hit)} fill={c} />
      <circle cy={-h * 0.8} r={w * 0.13} fill="#0b0a1c" stroke={c} strokeWidth={5} />
    </g>
  );
  return (
    <g>
      {box(-142, 14, 130, 180, LAMPS[2], 'a')}
      {box(-142, -166, 118, 150, LAMPS[1], 'b')}
      {box(142, 14, 130, 180, LAMPS[1], 'c')}
      {box(142, -166, 118, 150, LAMPS[2], 'd')}
      {box(0, 4, 146, 216, LAMPS[0], 'e')}
    </g>
  );
};

/* ------------------------------------------------------------------ la selva vista desde arriba */

const TREETOPS = (() => {
  const out: Array<{x: number; y: number; r: number; c: number; a: number}> = [];
  for (let ring = 0; ring < 9; ring++) {
    const rr = 470 + ring * 112;
    const n = Math.round((Math.PI * 2 * rr) / 150);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + ring * 0.7 + (random(`ta${ring}${i}`) - 0.5) * 0.1;
      const q = rr + (random(`tr${ring}${i}`) - 0.5) * 60;
      out.push({x: Math.cos(a) * q, y: Math.sin(a) * q, r: 92 + random(`ts${ring}${i}`) * 46, c: Math.floor(random(`tc${ring}${i}`) * 4), a: random(`tz${ring}${i}`) * 360});
    }
  }
  return out.sort((a, b) => Math.hypot(b.x, b.y) - Math.hypot(a.x, a.y));
})();
const HEADS = new Array(84).fill(0).map((_, i) => {
  const ring = i < 16 ? 0 : i < 42 ? 1 : 2;
  const [n, k] = [[16, i], [26, i - 16], [42, i - 42]][ring];
  const a = (k / n) * Math.PI * 2 + ring * 0.4 + (random(`ha${i}`) - 0.5) * 0.12;
  return {a, r: 178 + ring * 82 + (random(`hr${i}`) - 0.5) * 22, l: randomLook(`cenital${i}`), v: random(`hv${i}`)};
});
/** Pista en un claro de la selva, cenital. day: 0 noche, 1 amanecer. */
const Dosel: React.FC<{t: number; day: number; zoom: number}> = ({t, day, zoom}) => {
  const {b, hit} = useBeat();
  const night = ['#0f3f4c', '#125a5a', '#17486a', '#1b6f63'];
  const gold = ['#2c8f63', '#6aa84a', '#1f7d5c', '#d99a3a'];
  // la luz entra de derecha a izquierda
  const lit = (x: number) => c01(day * 2.4 - (1000 - x) / 1500);
  return (
    <g transform={`scale(${zoom}) rotate(${t * 2.4 - 88})`}>
      <circle r={1700} fill={mix('#0a1f2c', '#5a4a3a', day)} />
      <circle r={450} fill={mix('#1c2a5a', '#c9874a', day)} />
      {[0, 1, 2, 3].map((i) => {
        const p = (b / 4 + i / 4) % 1;
        return <circle key={i} r={90 + p * 350} fill="none" stroke={LAMPS[i]} strokeWidth={16 * (1 - p) + 3} opacity={(1 - p) * (0.9 - day * 0.4)} />;
      })}
      {/* haces que giran desde la cabina */}
      <g style={{mixBlendMode: 'screen'}} opacity={1 - day * 0.75}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <path key={i} d="M0,0 L560,-62 L560,62 Z" fill={LAMPS[i % 5]} opacity={0.2 + 0.3 * hit} transform={`rotate(${i * 60 + b * 9})`} />
        ))}
      </g>
      {HEADS.map((h, i) => {
        const jump = Math.abs(Math.sin((b + h.v * 0.3) * Math.PI)) * 9;
        const r = h.r - jump;
        return (
          <g key={i} transform={`translate(${Math.cos(h.a) * r},${Math.sin(h.a) * r}) rotate(${(h.a * 180) / Math.PI + 90 + Math.sin(b * Math.PI + i) * 8})`}>
            <ellipse cx={mixN(4, 26, day)} cy={mixN(6, 10, day)} rx={34} ry={22} fill="#0b0a1c" opacity={0.4} />
            {h.v > 0.45 && <path d="M-24,0 L-30,-34 M24,0 L30,-34" stroke={h.l.skin} strokeWidth={10} strokeLinecap="round" />}
            <ellipse rx={30} ry={17} fill={h.l.top} />
            <circle r={16 + jump * 0.12} cy={-3} fill={h.l.hairColor ?? '#c9c9d6'} />
          </g>
        );
      })}
      {/* cabina redonda, con el DJ visto desde arriba */}
      <circle r={112} fill="#17152f" stroke={neon.lime} strokeWidth={7} />
      <g transform="translate(0,-30)">
        <rect x={-98} y={-46} width={196} height={84} rx={10} fill="#cfd3ff" />
        <rect x={-23} y={-40} width={46} height={72} rx={5} fill="#2b2660" />
        {[-12, 0, 12].map((x, i) => (
          <g key={x}>
            <rect x={x - 1.5} y={-32} width={3} height={52} fill="#8f8be0" />
            <rect x={x - 5} y={-14 + Math.sin(b * 1.7 + i * 2) * 14} width={10} height={8} rx={2} fill={LAMPS[i]} />
          </g>
        ))}
        {[-60, 60].map((x, i) => (
          <g key={x} transform={`translate(${x},-4) rotate(${t * 200})`}>
            <circle r={33} fill="#0b0a1c" />
            <circle r={24} fill="none" stroke="#4a3a8c" strokeWidth={2} />
            <circle r={12} fill={i ? neon.lime : neon.orange} />
            <path d="M0,-31 V-14" stroke="#fff" strokeWidth={3} />
          </g>
        ))}
      </g>
      {/* una mano en el plato y la otra en la mezcladora */}
      <g transform="translate(6,58)">
        <path d="M30,-4 Q52,-34 46,-72 M-30,-4 Q-34,-40 -10,-66" stroke="#dca273" strokeWidth={14} strokeLinecap="round" fill="none" />
        <ellipse rx={46} ry={24} fill="#19a08c" />
        <circle r={27} cy={-2} fill="#3a2416" />
        <path d="M-10,16 Q0,40 10,16" fill="#3a2416" />
        <path d="M-28,-2 H28" stroke="#fff" strokeWidth={8} />
        <rect x={-37} y={-13} width={14} height={22} rx={6} fill={neon.amber} />
        <rect x={23} y={-13} width={14} height={22} rx={6} fill={neon.amber} />
      </g>
      {TREETOPS.map((p, i) => {
        const k = lit(p.x);
        const c = mix(night[p.c], gold[p.c], k);
        const sw = Math.sin(t * 1.1 + i) * 4;
        return (
          <g key={i} transform={`translate(${p.x + sw},${p.y}) rotate(${p.a})`}>
            <circle r={p.r} cx={12} cy={16} fill="#0b0a1c" opacity={0.35} />
            {[0, 60, 120, 180, 240, 300].map((a) => (
              <circle key={a} r={p.r * 0.46} cx={Math.cos(rad(a)) * p.r * 0.56} cy={Math.sin(rad(a)) * p.r * 0.56} fill={c} />
            ))}
            <circle r={p.r * 0.5} fill={mix(c, k > 0.5 ? '#ffd27a' : '#2fc9a8', 0.24)} />
            <circle r={p.r * 0.2} cx={-p.r * 0.1} cy={-p.r * 0.1} fill={mix(c, k > 0.5 ? '#fff1d6' : '#2fc9a8', 0.42)} />
          </g>
        );
      })}
      {/* focos del claro a los árboles */}
      {new Array(10).fill(0).map((_, i) =>
        new Array(6).fill(0).map((__, j) => {
          const a = (i / 10) * Math.PI * 2;
          const q = 150 + j * 62;
          return <circle key={`${i}${j}`} cx={Math.cos(a) * q} cy={Math.sin(a) * q} r={7 + 4 * hit} fill={LAMPS[(i + j) % 5]} opacity={1 - day * 0.5} />;
        }),
      )}
    </g>
  );
};
const mixN = (a: number, b: number, p: number) => a + (b - a) * p;

/* ------------------------------------------------------------------ mapa */

const Mapa: React.FC<{t: number; at: number; label: string}> = ({t, at, label}) => {
  const {b} = useBeat();
  const p = c01((t - at) / 0.3);
  const k = 3.2 + 3.4 * EASE.dive(c01((t - at + 0.55) / 0.9)) + (t - at) * 0.14;
  return (
    <g>
      <rect x={-1400} y={-1600} width={2800} height={3200} fill="#0f2550" />
      <g transform={`scale(${k}) translate(${46 - 46 * c01((t - at + 0.55) / 0.9) - 6},${-14 + 14 * c01((t - at + 0.55) / 0.9)})`}>
        {[26, 18, 11, 5].map((w, i) => (
          <path key={w} d={YUCATAN} fill="none" stroke="#2fb8d6" strokeWidth={w} opacity={0.09 + i * 0.05} strokeLinejoin="round" />
        ))}
        <path d={YUCATAN} fill="#125a5a" stroke="#2fe0c0" strokeWidth={1.1} strokeLinejoin="round" />
        {new Array(60).fill(0).map((_, i) => (
          <circle key={i} cx={-8 - random(`mx${i}`) * 150} cy={-60 + random(`my${i}`) * 190} r={0.9 + random(`mr${i}`) * 1.3} fill="#2fe0c0" opacity={0.28} />
        ))}
        {[0, 1, 2].map((i) => {
          const q = (b / 2 + i / 3) % 1;
          return <circle key={i} r={2 + q * 24} fill="none" stroke={neon.orange} strokeWidth={1.1} opacity={(1 - q) * p} />;
        })}
        <circle r={3.4 * EASE.back(p)} fill={neon.orange} stroke="#fff" strokeWidth={0.9} />
      </g>
      {p > 0 && t < at + 0.8 && (
        <g transform={`translate(0,150) scale(${0.7 + 0.3 * EASE.back(p)})`} opacity={Math.min(p, c01((at + 0.8 - t) / 0.12))}>
          <rect x={-label.length * 23 - 34} y={-54} width={label.length * 46 + 68} height={108} rx={16} fill={neon.night} />
          <text textAnchor="middle" y={26} fontFamily={fonts.jet} fontWeight={800} fontSize={74} fill={neon.lime}>
            {label}
          </text>
        </g>
      )}
    </g>
  );
};

/* ------------------------------------------------------------------ celular de tapa (2012) */

const Phone: React.FC<{t: number; at: number[]; msgs: string[][]}> = ({t, at, msgs}) => {
  const sent = c01((t - at[2]) / 0.12);
  return (
    <g>
      <rect x={-250} y={-560} width={500} height={560} rx={54} fill="#3b2f8f" stroke="#8f8be0" strokeWidth={8} />
      <rect x={-208} y={-512} width={416} height={450} rx={16} fill="#cfe8c4" />
      <rect x={-208} y={-512} width={416} height={62} rx={16} fill="#17152f" />
      <text x={-184} y={-468} fontFamily={fonts.jet} fontWeight={800} fontSize={34} fill="#cfe8c4">
        SMS
      </text>
      <path d="M140,-466 v-14 M154,-466 v-22 M168,-466 v-30" stroke="#cfe8c4" strokeWidth={8} />
      {msgs.map((m, i) => {
        const p = EASE.back(c01((t - at[i]) / 0.2));
        if (p <= 0) return null;
        return (
          <g key={i} transform={`translate(0,${-426 + i * 184}) scale(${p})`}>
            <rect x={-190} y={0} width={380} height={166} rx={18} fill="#17152f" />
            {m.map((s, j) => (
              <text key={j} x={-168} y={50 + j * 46} fontFamily={fonts.jet} fontWeight={800} fontSize={38} fill={j === 0 && i === 0 ? neon.lime : '#fff'}>
                {s}
              </text>
            ))}
          </g>
        );
      })}
      <rect x={-236} y={-6} width={472} height={34} rx={14} fill="#17152f" />
      <rect x={-250} y={20} width={500} height={600} rx={54} fill="#4a3cb0" stroke="#8f8be0" strokeWidth={8} />
      <g transform={`translate(0,${96 + sent * 5})`}>
        <rect x={-190} y={-40} width={380} height={84} rx={42} fill={sent > 0 ? neon.orange : '#2b2660'} />
        <text textAnchor="middle" y={16} fontFamily={fonts.jet} fontWeight={800} fontSize={40} fill="#fff">
          REENVIAR
        </text>
      </g>
      {['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map((d, i) => (
        <g key={d} transform={`translate(${-136 + (i % 3) * 136},${206 + Math.floor(i / 3) * 104})`}>
          <rect x={-56} y={-38} width={112} height={78} rx={24} fill="#2b2660" />
          <text textAnchor="middle" y={16} fontFamily={fonts.jet} fontWeight={800} fontSize={42} fill="#cfd3ff">
            {d}
          </text>
        </g>
      ))}
    </g>
  );
};
/** sobres que salen disparados al reenviar */
const Mails: React.FC<{t: number}> = ({t}) => {
  if (t < 0 || t > 1.2) return null;
  return (
    <>
      {new Array(14).fill(0).map((_, i) => {
        const a = -Math.PI * (0.04 + (0.92 * i) / 13);
        const q = 1 - Math.exp(-3 * Math.max(0, t - random(`ma${i}`) * 0.12));
        const d = q * (620 + random(`md${i}`) * 420);
        return (
          <g key={i} transform={`translate(${Math.cos(a) * d},${Math.sin(a) * d}) rotate(${(random(`mr${i}`) - 0.5) * 60}) scale(${Math.min(1, q * 2.4)})`}>
            <rect x={-58} y={-38} width={116} height={76} rx={10} fill="#fff1d6" />
            <path d="M-54,-32 L0,10 L54,-32" stroke={neon.orange} strokeWidth={9} fill="none" strokeLinejoin="round" />
          </g>
        );
      })}
    </>
  );
};

/* ------------------------------------------------------------------ manos */

/** quien sostiene el disco: de cuerpo completo y detrás de él. 1 unidad de Person = HU del mundo; el centro del disco le queda a la altura HC. */
const HOLD = 4600;
const HU = HOLD / 760;
const HC = 450;
/** hombro y codo para que la mano llegue a la orilla del disco (`edge`, en unidades del mundo) */
const reach = (edge: number): [number, number] => {
  const [x, y] = [edge / HU - 78, HC - 316];
  const d = Math.min(181, Math.max(12, Math.hypot(x, y)));
  const dir = Math.atan2(x, y);
  const up = dir + Math.acos((92 * 92 + d * d - 90 * 90) / (2 * 92 * d));
  const fore = dir - Math.acos((90 * 90 + d * d - 92 * 92) / (2 * 90 * d));
  return [(up * 180) / Math.PI, ((fore - up) * 180) / Math.PI];
};
const Thumb: React.FC<{side: -1 | 1; edge: number}> = ({side, edge}) => (
  <g transform={`translate(${side * edge},0) scale(${side},1)`} fill="none" strokeLinecap="round">
    <path d="M36,44 Q-10,-20 -96,-22" stroke="#0b0a1c" strokeWidth={84} opacity={0.35} transform="translate(4,16)" />
    <path d="M36,44 Q-10,-20 -96,-22" stroke="#e8b488" strokeWidth={80} />
    <path d="M-108,-36 l24,2" stroke="#fff1d6" strokeWidth={26} />
  </g>
);

/* ------------------------------------------------------------------ numerales mayas del calendario */

const Glyph: React.FC<{n: number; c: string}> = ({n, c}) => {
  const bars = Math.floor(n / 5);
  const dots = n % 5;
  const h = bars * 17 + (dots ? 15 : 0);
  if (!n) return <ellipse rx={27} ry={16} fill="none" stroke={c} strokeWidth={7} />;
  return (
    <g transform={`translate(0,${-h / 2})`}>
      {new Array(dots).fill(0).map((_, i) => (
        <circle key={i} cx={(i - (dots - 1) / 2) * 17} cy={6} r={6.5} fill={c} />
      ))}
      {new Array(bars).fill(0).map((_, i) => (
        <rect key={i} x={-33} y={(dots ? 17 : 0) + i * 17} width={66} height={11} rx={5} fill={c} />
      ))}
    </g>
  );
};

/* ------------------------------------------------------------------ el mundo */

const CRACKS = new Array(7).fill(0).map((_, i) => {
  const a = -52 + (i - 3) * 27 + random(`ck${i}`) * 12;
  let d = '';
  for (let j = 0; j <= 9; j++) {
    const r = LABEL + 20 + (j / 9) * (R - LABEL - 20);
    const q = rad(a + (random(`cj${i}${j}`) - 0.5) * 13);
    d += `${j ? 'L' : 'M'}${(Math.cos(q) * r).toFixed(1)},${(Math.sin(q) * r).toFixed(1)}`;
  }
  return d;
});
const PEOPLE = new Array(34).fill(0).map((_, i) => ({a: (i / 34) * 360 + (random(`pa${i}`) - 0.5) * 5, h: 178 + random(`ph${i}`) * 46, look: {...randomLook(`orilla${i}`), age: 'adult' as const}, v: random(`pv${i}`)}));
const GUESTS = [-23, -18.5, 17, 21.5, 26].map((a, i) => ({a, look: {...randomLook(`playa${i + 3}`), age: 'adult' as const}, h: 205 + (i % 2) * 22}));
/** con `frontActs`, la gente de la orilla no hace toda lo mismo: uno brinca, dos platican volteados entre sí y otro aplaude */
const VIVOS: Array<Pick<Act, 'pose' | 'dance' | 'side' | 'look'>> = [
  {pose: 'cheer', dance: 'jump'},
  {pose: 'idle', dance: 'groove', side: 'right', look: [0.6, 0]},
  {pose: 'idle', dance: 'groove', side: 'left', look: [-0.6, 0]},
  {pose: 'clap', dance: 'sway'},
];
/** primera fila, de pie sobre el disco y delante de las bocinas: [grados, radio, alto] */
const FRONT = [[-21, 893, 262], [-15.5, 872, 270], [-9.5, 893, 255], [-3.5, 868, 272], [3, 890, 258], [9, 868, 270], [15, 893, 256], [21, 874, 268]].map(([a, r, h], i) => ({a, r, h, v: random(`fr${i}`), look: {...randomLook(`frente${i + 2}`), age: 'adult' as const}}));
const GROOVES = new Array(41).fill(0).map((_, i) => 395 + i * 14.4);
export const ELLA: PersonLook = {skin: '#a86a41', hair: 'bob', hairColor: '#2a1c4a', lashes: true, outfit: 'dress', top: '#ff4fa3', bottom: '#2a1c4a', headphones: neon.lime, shoes: '#fff1d6'};

/* ---- profundidad: lo de lejos casi no se mueve (pista `fondo`) y lo pegado a la lente cruza rápido (pista `cerca`) */
const loop = (x: number, w: number) => ((x % w) + w) % w;
const Palmera: React.FC<{x: number; y?: number; k: number; fill: string; sway: number}> = ({x, y = 0, k, fill, sway}) => (
  <g transform={`translate(${x},${y}) scale(${k}) rotate(${sway})`} fill={fill}>
    <path d="M-13,40 Q22,-150 -6,-330 L8,-330 Q40,-150 15,40 Z" />
    {[-1, 1].map((m) =>
      [-62, -30, 2, 38].map((a) => <path key={`${m}${a}`} d="M0,-8 C52,-64 128,-52 182,18 L150,4 L146,32 L118,0 L108,28 L84,-4 L70,18 L48,-4 L0,12 Z" transform={`translate(1,-330) scale(${m},1) rotate(${a})`} />),
    )}
  </g>
);
const Fondo: React.FC<{k: number; y: number; go: number; zoom: number; t: number; hit: number; b: number}> = ({k, y, go, zoom, t, hit, b}) => {
  const z = 0.8 + 0.16 * Math.min(2.4, zoom);
  const fila = (n: number, w: number, slow: number, seed: string, fill: string, size: number, dy: number) =>
    new Array(n).fill(0).map((_, i) => {
      const x = loop((i / n) * w + (random(`${seed}${i}`) - 0.5) * 90 + go * slow, w) - (w - 1080) / 2;
      return <Palmera key={`${seed}${i}`} x={x} y={dy} k={size * (0.8 + 0.45 * random(`${seed}k${i}`))} fill={fill} sway={Math.sin(t * 0.9 + i) * 2} />;
    });
  const lomas = (slow: number, h: number, w: number) => {
    const o = loop(go * slow, w) - w;
    return `M-900,60 ${new Array(Math.ceil(2900 / w) + 2).fill(0).map((_, i) => `L${o + i * w - 500},0 Q${o + (i + 0.5) * w - 500},${-h * (1 + 0.5 * (i % 2))} ${o + (i + 1) * w - 500},0`).join(' ')} L2300,60 Z`;
  };
  return (
    <g opacity={k}>
      <defs>
        <linearGradient id="dSea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1f7f9c" />
          <stop offset="0.22" stopColor="#15507c" />
          <stop offset="1" stopColor="#0b1433" />
        </linearGradient>
        <linearGradient id="dSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0d0d18" stopOpacity={0} />
          <stop offset="1" stopColor="#1c5a78" />
        </linearGradient>
      </defs>
      <rect x={-200} y={y - 620} width={1500} height={622} fill="url(#dSky)" />
      {/* luna: lo más lejano */}
      <g transform={`translate(${835 + go * 0.012 + 40},${y - 250})`}>
        <circle r={190 + 14 * hit} fill="#ffe9c2" opacity={0.1} />
        <circle r={96} fill="#ffe9c2" />
        <circle cx={-26} cy={-20} r={19} fill="#e8c793" />
        <circle cx={30} cy={26} r={13} fill="#e8c793" />
      </g>
      <g transform={`translate(540,${y}) scale(${z}) translate(-540,0)`}>
        <path d={lomas(0.05, 150, 620)} fill="#17466a" />
        {fila(11, 1900, 0.09, 'lej', '#12385a', 0.42, -8)}
      </g>
      <rect x={-200} y={y} width={1500} height={2100 - y} fill="url(#dSea)" />
      {/* reflejo de la luna y olas */}
      {new Array(9).fill(0).map((_, i) => (
        <rect key={i} x={875 + go * 0.012 - 74 + i * 5 + Math.sin(t * 2.4 + i * 1.7) * 16} y={y + 16 + i * i * 5 + i * 14} width={148 - i * 9} height={7 + i} rx={5} fill="#ffe9c2" opacity={0.5 - i * 0.045} />
      ))}
      {new Array(16).fill(0).map((_, i) => (
        <rect key={i} x={loop(random(`ola${i}`) * 1400 + go * (0.05 + i * 0.012), 1400) - 160} y={y + 20 + i * i * 4.2} width={70 + i * 12} height={4 + i * 0.4} rx={3} fill="#7fe0ff" opacity={0.28} />
      ))}
      <g transform={`translate(540,${y + 30}) scale(${z}) translate(-540,0)`}>{fila(8, 2300, 0.2, 'med', '#0c2340', 0.82, 26)}</g>
      <rect x={-200} y={y - 620} width={1500} height={900} fill={LAMPS[((Math.floor(b / 2) % 5) + 5) % 5]} opacity={0.05 * hit} />
    </g>
  );
};
const Cerca: React.FC<{k: number; go: number; t: number; b: number; hit: number}> = ({k, go, t, b, hit}) => (
  <g style={{filter: 'blur(5px)'}}>
    {/* público pegado a la lente: cabezas y manos */}
    {[-10, 235, 520, 800, 1075].map((x, i) => {
      const q = `translate(${x + go * 0.05 % 60},${1770 + (i % 2) * 46 + (1 - k) * 620 - 34 * Math.abs(Math.sin(b * Math.PI + i * 0.5))}) scale(${1.06 + 0.12 * (i % 3)})`;
      const w = Math.sin(t * 5 + i * 2) * 7;
      const c = LAMPS[(i + Math.floor(b / 2) + 5) % 5];
      const cuerpo = (
        <>
          <path d="M-190,600 V150 Q-180,64 -58,40 L-50,-10 H50 L58,40 Q180,64 190,150 V600 Z" />
          <circle cy={-70} r={106} />
          {(i % 2 ? [-1, 1] : i === 2 ? [] : [i ? -1 : 1]).map((m) => (
            <g key={m} transform={`rotate(${w * m}) scale(${m},1)`} strokeLinecap="round">
              <path d="M128,150 Q206,20 172,-150 L172,-190" fill="none" strokeWidth={56} />
              <path d="M150,-190 L138,-262 M168,-196 L166,-282 M186,-194 L194,-276 M200,-176 L226,-228" fill="none" strokeWidth={24} />
            </g>
          ))}
        </>
      );
      return (
        <g key={i} transform={q}>
          <g fill={c} stroke={c} strokeWidth={10} opacity={0.5 + 0.4 * hit} transform="translate(0,-9)">{cuerpo}</g>
          <g fill="#0a0818" stroke="#0a0818">{cuerpo}</g>
        </g>
      );
    })}
  </g>
);

export const DiscoBody: React.FC<{l: DiscoLayer; seed: string}> = ({l}) => {
  const t = useT(0) + l.t0;
  const {b, hit, rest} = useBeat();
  const v = (k: string, d = 0) => trackAt(l.tracks[k], t, d);
  const [fx, fy, s, roll, ox, oy] = [v('fx'), v('fy'), v('s', 0.42), v('roll'), v('ox', 540), v('oy', 1000)];
  const spin = v('spin');
  const [doom, crack, light, rim, zero, lamps, map, dosel, hands, armOn, party] = [v('doom'), v('crack'), v('light', 1), v('rim', 1), v('zero'), v('lamps'), v('map'), v('dosel'), v('hands'), v('armOn', 1), v('party')];
  const flip = v('side');
  const B = Math.cos(flip * Math.PI) < 0;
  const fs = Math.max(0.012, Math.abs(Math.cos(flip * Math.PI)));
  const armR = v('arm', 600);
  const lift = v('lift');
  const [nx, ny] = needle(armR);
  const armA = (Math.atan2(ny - PIVOT[1], nx - PIVOT[0]) * 180) / Math.PI;
  const base = mix(B ? '#101c3a' : '#1b1236', '#3a0c1e', doom * 0.8);
  const line = B ? '#2f6f8f' : mix('#4a3a8c', '#8a2438', doom);
  const dots = useMemo(() => dotsPath(2000, 2000, 24, (u, w) => (Math.hypot(u - 0.5, w - 0.5) > 0.5 ? 0 : (u * 0.8 + w * 0.7 - 0.86) * 0.9)), []);
  const label = [...l.labels].reverse().find((x) => t >= x.t) ?? l.labels[0];
  // solo se dibuja la orilla que se ve
  const near = s > 0.8 && v('tilt') < 0.5;
  const seen = (a: number) => !near || (fy < -60 && Math.abs(((((a + spin) % 360) + 540) % 360) - 180) < (fy < -900 ? 48 : 80));
  const popped = (i: number, n: number, k: number) => EASE.back(c01(k * 1.6 - (i / n) * 0.6));
  const world = `translate(${ox},${oy}) rotate(${roll}) scale(${s}) scale(1,${Math.cos(rad(v('tilt')))}) translate(${-fx},${-fy})`;
  const cal = v('cal');
  const calOn = v('calOn');
  const girl = v('girl');
  const girlK = v('girlK', 1);
  const riv = 150;
  const front = v('front');
  // el disco se angosta al voltearse y las manos lo siguen
  const edge = R * Math.max(0.24, fs);
  const grip = reach(edge);
  const spot = mix(neon.orange, neon.lime, B ? 1 : 0);
  /** en la fiesta cada quien agarra el color del haz que tiene detrás: tiñe un poco la ropa y prende el contorno de arriba */
  const lit = (i: number) => {
    const c = (((i + Math.floor(b / 2)) % 5) + 5) % 5;
    return front > 0 ? {filter: `url(#dTint${c}) drop-shadow(0px ${-3 - 3 * hit}px 0px ${LAMPS[c]})`} : undefined;
  };
  // apagón: la aguja baja junto a ella
  const [ledX, ledY] = [105, -R - lift * 340];

  // `tilt`: el disco se recuesta (grados) y lo que está en la orilla se pone de pie, como libro desplegable
  const tilt = v('tilt');
  const ct = Math.cos(rad(tilt));
  const u = c01(tilt / 42);
  const turnOf = (a: number) => ((((a + spin) % 360) + 540) % 360) - 180;
  const half = (a: number) => (tilt > 0.5 && Math.cos(rad(turnOf(a))) < 0 ? 1 : 0);
  /** lugar en el disco para algo parado a `a` grados: va dentro de rotate(spin) */
  const stand = (a: number, r = R) => {
    if (tilt <= 0) return `rotate(${a}) translate(0,${-r})`;
    const A = turnOf(a);
    const near1 = 1 - 0.34 * Math.sin(rad(tilt)) * Math.cos(rad(A));
    return `rotate(${-spin}) scale(1,${1 / ct}) translate(${r * Math.sin(rad(A))},${-r * Math.cos(rad(A)) * ct}) rotate(${A * (1 - u)}) scale(${near1})`;
  };
  const orilla = (h: 0 | 1) => (
    <g transform={`rotate(${spin})`}>
      {rim > 0.01 && (
        <>
          {/* mar */}
          {h === 0 && (seen(riv + 40) || seen(riv + 28)) ? (
            <path
              d={`${new Array(41).fill(0).map((_, i) => {
                const a = rad(riv + 30 + i * 0.6 - 90);
                const q = R + (22 + 11 * Math.sin(i * 1.25 + t * 3.2)) * rim * Math.min(1, i / 3, (40 - i) / 3);
                return `${i ? 'L' : 'M'}${Math.cos(a) * q},${Math.sin(a) * q}`;
              }).join('')}L${Math.cos(rad(riv - 36)) * 900},${Math.sin(rad(riv - 36)) * 900}L${Math.cos(rad(riv - 60)) * 900},${Math.sin(rad(riv - 60)) * 900}Z`}
              fill="#2b6dff"
              stroke="#9fe0ff"
              strokeWidth={8}
            />
          ) : null}
          {WORLD.map(([a, k, z], i) =>
            seen(a) && half(a) === h ? (
              <g key={i} transform={`${stand(a)} scale(${rim})`} opacity={party > 0 && !near ? 1 : undefined}>
                <Thing kind={k} k={z} i={i} t={t} hit={hit} />
              </g>
            ) : null,
          )}
          {seen(riv) && half(riv) === h && (
            <g transform={`${stand(riv)} scale(${rim})`}>
              {/* luces de la fiesta: cambian de color cada dos tiempos */}
              {v('front') > 0 &&
                [-34, -15, 5, 24].map((a, i) => (
                  <path key={a} d="M-10,-60 L-88,-1050 H88 L10,-60 Z" fill={LAMPS[(i + Math.floor(b / 2)) % 5]} opacity={Math.min(1, v('front') * 2) * (0.24 + 0.2 * hit)} transform={`rotate(${a + Math.sin(b * 0.8 + i) * 7})`} />
                ))}
              <Speakers hit={hit} />
              <g transform="translate(-57,-442)" style={lit(2)}>
                <Person who={DJ} act={{face: 'grin', dance: 'groove', pose: 'idle', acts: l.djActs}} h={235} seed="dj" t={t} plain />
              </g>
            </g>
          )}
          {GUESTS.map((g, i) =>
            seen(riv + g.a) && half(riv + g.a) === h ? (
              <g key={i} transform={`${stand(riv + g.a)} translate(${-g.h * 0.24},${-g.h * rim}) scale(${rim})`} style={lit(i)}>
                <Person who={g.look} act={{face: 'grin', dance: i % 2 ? 'jump' : 'groove', pose: i % 2 ? 'cheer' : 'idle', ...(l.frontActs && {side: g.a < 0 ? 'right' : 'left', look: [g.a < 0 ? 0.6 : -0.6, -0.4]})}} h={g.h} seed={`g${i}`} t={t} plain />
              </g>
            ) : null,
          )}
          {party > 0 &&
            PEOPLE.map((p, i) => {
              const k = popped((i * 7) % 34, 34, party);
              return k > 0.01 && seen(p.a) && half(p.a) === h ? (
                <g key={i} transform={`${stand(p.a, R - 6)} scale(${k * rim})`}>
                  <g transform={`translate(${-p.h * 0.24},${-p.h})`}>
                    <Person who={p.look} act={{face: doom > 0.5 ? 'surprised' : 'grin', dance: rest || doom > 0.5 ? undefined : 'jump', pose: doom > 0.5 ? (i % 2 ? 'worry' : 'idle') : i % 3 ? 'cheer' : 'idle', ...(l.frontActs && (doom > 0.5 ? {side: VIVOS[i % 4].side} : {...VIVOS[i % 4], dance: rest ? undefined : VIVOS[i % 4].dance}))}} h={p.h} seed={`o${i}`} t={t} plain />
                  </g>
                </g>
              ) : null;
            })}
        </>
      )}
    </g>
  );

  return (
    <Free>
      <defs>
        <radialGradient id="dGlow">
          <stop offset="0.62" stopColor={mix(B ? '#19a0c0' : '#6a4bff', neon.orange, doom)} stopOpacity={0.75} />
          <stop offset="1" stopColor={mix(B ? '#19a0c0' : '#6a4bff', neon.orange, doom)} stopOpacity={0} />
        </radialGradient>
        <radialGradient id="dSheen">
          <stop offset="0.33" stopColor="#fff" stopOpacity={0.02} />
          <stop offset="0.8" stopColor="#fff" stopOpacity={0.2} />
          <stop offset="1" stopColor="#fff" stopOpacity={0.05} />
        </radialGradient>
        <radialGradient id="dLed">
          <stop offset="0" stopColor={neon.lime} />
          <stop offset="0.2" stopColor={neon.lime} stopOpacity={0.7} />
          <stop offset="1" stopColor={neon.lime} stopOpacity={0} />
        </radialGradient>
        {front > 0 &&
          LAMPS.slice(0, 5).map((c, i) => {
            const m = [1, 3, 5].map((q) => parseInt(c.slice(q, q + 2), 16) / 255);
            const [k0, k1] = [0.6, 0.42 + 0.16 * hit];
            return (
              <filter key={i} id={`dTint${i}`} colorInterpolationFilters="sRGB" x="-30%" y="-30%" width="160%" height="160%">
                <feColorMatrix type="matrix" values={m.map((q, j) => `${[0, 1, 2].map((n) => (n === j ? k0 + k1 * q : 0)).join(' ')} 0 ${(q * 0.05).toFixed(3)}`).join(' ') + ' 0 0 0 1 0'} />
              </filter>
            );
          })}
        <filter id="dLime" colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values="0.88 0.16 0 0 0  0.16 0.88 0.04 0 0  0.02 0.08 0.46 0 0  0 0 0 1 0" />
        </filter>
        <radialGradient id="dNear" gradientUnits="userSpaceOnUse" cx={ledX} cy={ledY} r={350}>
          <stop offset="0" stopColor="#fff" />
          <stop offset="0.36" stopColor="#fff" stopOpacity={0.92} />
          <stop offset="0.7" stopColor="#fff" stopOpacity={0.24} />
          <stop offset="1" stopColor="#fff" stopOpacity={0} />
        </radialGradient>
        <mask id="dNearM" maskUnits="userSpaceOnUse" x={-400} y={-1700} width={900} height={900}>
          <rect x={-400} y={-1700} width={900} height={900} fill="url(#dNear)" />
        </mask>
        <linearGradient id="dSpot" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={spot} stopOpacity={0.55} />
          <stop offset="1" stopColor={spot} stopOpacity={0.08} />
        </linearGradient>
        <clipPath id="dMap">
          <circle cx={ox} cy={oy} r={Math.max(0.1, map)} />
        </clipPath>
        <clipPath id="dDosel">
          <circle cx={ox} cy={oy} r={Math.max(0.1, dosel)} />
        </clipPath>
      </defs>

      {v('fondo') > 0 && <Fondo k={v('fondo')} y={Math.max(600, oy + (-R - fy) * s * ct - 130)} go={rad(spin) * R} zoom={s} t={t} hit={hit} b={b} />}
      {light > 0.005 && dosel < 1190 && map < 1190 && (
        <g transform={world} style={{filter: light < 0.995 ? `brightness(${light.toFixed(3)})` : undefined}}>
          <circle r={R * (1.3 + 0.05 * hit)} fill="url(#dGlow)" opacity={rim * (0.5 + 0.25 * hit) + 0.2} />
          {/* rayos del drop */}
          {v('rays') > 0 &&
            new Array(24).fill(0).map((_, i) => <path key={i} d="M0,-1040 L-70,-2700 H70 Z" fill={LAMPS[i % 5]} opacity={v('rays') * (0.34 + 0.4 * hit * ((i + Math.floor(b)) % 2))} transform={`rotate(${i * 15 + b * 3})`} />)}
          {/* día y noche alrededor del mundo */}
          {v('orbitOn') > 0 &&
            [0, 180].map((a) => (
              <g key={a} transform={`rotate(${a - 60 + v('orbit') * 360}) translate(0,-1265) scale(${v('orbitOn')})`}>
                <circle r={110} fill={a ? '#cfd3ff' : neon.amber} />
                <circle r={150} fill={a ? '#cfd3ff' : neon.amber} opacity={0.22} />
                {a ? <circle r={92} cx={44} cy={-26} fill="#14122a" /> : null}
              </g>
            ))}

          {orilla(0)}
          {/* canto del disco */}
          {tilt > 0 && (
            <g transform={`scale(1,${1 / ct})`}>
              <ellipse cy={330 * Math.sin(rad(tilt))} rx={R * 0.94} ry={R * ct * 0.86} fill="#050918" opacity={0.42 * u} />
              <path d={`M${-R},0 A${R},${R * ct} 0 0 0 ${R},0 v${84 * Math.sin(rad(tilt))} A${R},${R * ct} 0 0 1 ${-R},${84 * Math.sin(rad(tilt))} Z`} fill="#070b1c" stroke="#7fe0ff" strokeWidth={8} />
            </g>
          )}

          {/* ---- el disco */}
          {hands > 0 && (
            <g>
              {/* cono de luz desde arriba y su charco en el piso: naranja en el lado A, lima en el B */}
              <path d="M-260,-4300 L-1500,1840 H1500 L260,-4300 Z" fill="url(#dSpot)" opacity={hands * (0.4 + 0.16 * hit)} />
              <ellipse cy={1840} rx={1500} ry={190} fill={spot} opacity={hands * 0.3} />
              <ellipse cy={1850} rx={760} ry={95} fill="#07060f" opacity={hands * 0.55} />
              <g transform={`scale(${0.36 + 0.64 * hands}) translate(${-180 * HU},${-HC * HU})`} style={{filter: `drop-shadow(0px -13px 0px ${spot})`}}>
                <Person who={DJ} act={{face: 'happy', acts: l.holdActs, arms: [...grip, ...grip]}} h={HOLD} seed="lazarus" t={t} plain />
              </g>
            </g>
          )}
          {/* el plato: queda a la vista cuando el disco se voltea */}
          {rim > 0.5 && fs < 0.99 && (
            <>
              <circle r={R} fill="#120d26" stroke="#8f7cff" strokeWidth={14} />
              {[860, 640, 420].map((r) => <circle key={r} r={r} fill="none" stroke="#2b2660" strokeWidth={16} />)}
              <circle r={40} fill="#8f8be0" />
            </>
          )}
          <g transform={`scale(${fs},1)`}>
            <circle r={R} fill={base} />
            <g transform={`rotate(${spin})`}>
              {GROOVES.map((r, i) => {
                const wave = Math.exp(-((((b / 2 - i / 41) % 1) + 1) % 1) * 5) * (rest ? 0 : 1);
                return <circle key={i} r={r} fill="none" stroke={B ? LAMPS[Math.floor(i / 4) % 5] : line} strokeWidth={B ? 5 + 4 * wave : 4 + 3 * wave} opacity={B ? (i % 4 === 3 ? 0.12 : 0.5 + 0.5 * wave) : 0.55 + 0.45 * wave} />;
              })}
              {/* golpe del lado B: franjas llenas que se prenden hacia afuera, una por tiempo */}
              {v('burst') > 0 &&
                new Array(9).fill(0).map((_, i) => {
                  const on = Math.exp(-((((b - i * 0.16) % 1) + 1) % 1) * 2.4);
                  return <circle key={i} r={398 + i * 69} fill="none" stroke={LAMPS[(i + Math.floor(b - i * 0.16)) % 5]} strokeWidth={56} opacity={v('burst') * (0.3 + 0.7 * on)} />;
                })}
              {/* sucio y destellos: hacen visible el giro */}
              {new Array(26).fill(0).map((_, i) => {
                const a = i * 137.5;
                const r = 410 + random(`gz${i}`) * 540;
                return <path key={i} d={arcOf(r, a, 3 + random(`gw${i}`) * 9)} stroke="#fff" strokeWidth={5} opacity={0.34} fill="none" strokeLinecap="round" />;
              })}
              {crack > 0 &&
                CRACKS.map((d, i) => (
                  <g key={i} fill="none" strokeLinejoin="round">
                    <path d={d} pathLength={1} strokeDasharray={`${crack} 2`} stroke={neon.orange} strokeWidth={34} opacity={0.35} />
                    <path d={d} pathLength={1} strokeDasharray={`${crack} 2`} stroke="#ffd27a" strokeWidth={13} />
                  </g>
                ))}
              {l.arcs?.map((a, i) => {
                const k = c01((t - a.from) / 0.14) * (1 - c01((t - a.to) / 0.2));
                if (k <= 0 || (a.side !== undefined && (a.side === 'B') !== B)) return null;
                return (
                  <g key={i} opacity={k} transform={`rotate(${a.a})`}>
                    <path id={`arc${i}`} d={arcPath(a.r)} fill="none" />
                    <circle r={a.r + a.size * 0.34} fill="none" stroke={base} strokeWidth={a.size * 1.16} pathLength={360} strokeDasharray={`${a.span} ${360 - a.span}`} transform={`rotate(${-90 - a.span / 2})`} />
                    <text fontFamily={fonts.wide} fontWeight={900} fontSize={a.size} style={{fontStretch: '110%'}} fill={a.color} textAnchor="middle">
                      <textPath href={`#arc${i}`} startOffset="50%">
                        {a.text}
                      </textPath>
                    </text>
                  </g>
                );
              })}
            </g>
            <path d={dots} transform="translate(-1000,-1000)" fill="#07060f" opacity={0.5} />
            {/* brillo del vinilo: dos abanicos que no giran */}
            {[-38, 142].map((a) => [0, 1, 2].map((i) => <path key={`${a}${i}`} d={wedge(R, a - 17 + i * 5, a + 17 - i * 5)} fill="url(#dSheen)" />))}
            <circle r={R - 4} fill="none" stroke={B ? '#7fe0ff' : mix('#8f7cff', '#ff8a4a', doom)} strokeWidth={11} />

            {/* el cero: aro grueso con 24 focos, uno por hora */}
            {zero > 0 && (
              <g opacity={Math.min(1, zero * 2)}>
                <circle r={LABEL + 350 * zero + 0} fill="none" stroke="#ff4fa3" strokeWidth={470 * zero} />
                <circle r={LABEL + 350 * zero} fill="none" stroke="#17152f" strokeWidth={190 * zero} />
                {new Array(24).fill(0).map((_, i) => {
                  const on = c01(lamps - i);
                  const a = rad(i * 15 - 90);
                  return <circle key={i} cx={Math.cos(a) * 680} cy={Math.sin(a) * 680} r={(38 + 20 * on * (0.6 + 0.4 * hit)) * zero} fill={on > 0.5 ? neon.lime : '#4a3a8c'} />;
                })}
                <circle r={440 * zero} fill="#0d0d18" />
              </g>
            )}

            {/* calendario maya: 20 casillas alrededor de la etiqueta */}
            {calOn > 0 && (
              <g opacity={calOn}>
                <circle r={440} fill="none" stroke="#0d0d18" strokeWidth={196} />
                <circle r={536} fill="none" stroke={neon.amber} strokeWidth={6} />
                {new Array(20).fill(0).map((_, i) => {
                  const on = c01(cal - i);
                  const again = c01(cal - 20 - i);
                  return (
                    <g key={i} transform={`rotate(${i * 18 + 9})`}>
                      <path d={ringSeg(348, 530, -8.2, 8.2)} fill={again > 0 ? neon.lime : on > 0 ? mix('#2b2660', neon.orange, on) : '#221e4a'} />
                      <g transform={`translate(0,-440) scale(${1 + 0.2 * on * (1 - on) * 4})`}>
                        <Glyph n={i} c={again > 0 ? '#17152f' : on > 0.5 ? '#fff' : '#8f8be0'} />
                      </g>
                    </g>
                  );
                })}
              </g>
            )}

            {/* etiqueta */}
            <g transform={`rotate(${label.still ? 0 : spin * 0.0 + Math.sin(t * 1.4) * 2.5})`}>
              {!label.bare && (
                <>
                  <circle r={LABEL} fill={label.fill} />
                  <circle r={LABEL - 22} fill="none" stroke={label.ink} strokeWidth={5} opacity={0.5} />
                </>
              )}
              {label.lines.map((x, i) => (
                <text key={i} y={x.y} textAnchor="middle" fontFamily={x.jet ? fonts.jet : fonts.wide} fontWeight={x.jet ? 800 : 900} fontSize={x.size} fill={x.color ?? label.ink} style={{fontStretch: x.jet ? undefined : '112%'}}>
                  {x.count ? `${Math.max(1, Math.min(24, Math.floor(lamps)))} h` : x.text}
                </text>
              ))}
              {!label.bare && !label.noHole && <circle r={26} fill="#07060f" stroke={label.ink} strokeWidth={5} />}
            </g>
          </g>
          {hands > 0.9 && [-1, 1].map((q) => <Thumb key={q} side={q as 1} edge={edge} />)}

          {tilt > 0.5 && orilla(1)}

          {/* anillos que se cierran (cuenta) o se abren (golpe) */}
          {l.rings?.map((r, i) => {
            const p = (t - r.at) / r.dur;
            if (p < 0 || p > 1) return null;
            const q = r.out ? LABEL + p ** 0.6 * 2300 : 1900 - EASE.out(p) * 1560;
            return <circle key={i} r={q} fill="none" stroke={r.color} strokeWidth={r.out ? 90 * (1 - p) : 26 + 30 * p} opacity={r.out ? 1 - p : p < 0.85 ? 0.9 : (1 - p) * 6} />;
          })}

          {/* ella: camina sobre el mundo mientras gira */}
          {girlK > 0.01 && (
            <g transform={tilt > 0 ? `rotate(${spin}) ${stand(girl - spin, R - 6)} scale(${girlK * rim})` : `rotate(${girl}) translate(0,${-R + 6}) scale(${girlK * rim})`}>
              <g transform="translate(-80,-330)" style={lit(1)}>
                <Person who={ELLA} act={l.girl} h={330} seed="ella" t={t} plain />
              </g>
            </g>
          )}
          {/* chinches: «yo estaba aquí» */}
          {v('pins') > 0 &&
            new Array(17).fill(0).map((_, i) => {
              const k = popped((i * 5) % 17, 17, v('pins'));
              const a = i * 21.2 + 11;
              if (k < 0.01) return null;
              return (
                <g key={i} transform={`rotate(${a + spin * 0.25}) translate(0,${-R * (0.62 + 0.24 * random(`pn${i}`)) - (1 - Math.min(1, k)) * 420}) rotate(${-a - spin * 0.25}) scale(${k * 1.25})`}>
                  <path d="M0,0 C-22,-52 -62,-74 -62,-122 A62,62 0 0 1 62,-122 C62,-74 22,-52 0,0 Z" fill={LAMPS[i % 5]} stroke="#17152f" strokeWidth={9} />
                  <circle cy={-122} r={25} fill="#17152f" />
                </g>
              );
            })}

          {/* primera fila de la fiesta */}
          {v('front') > 0 && (
            <g transform={`rotate(${spin + riv})`}>
              {FRONT.map((p, i) => {
                const k = popped((i * 3) % 8, 8, v('front'));
                return k > 0.01 ? (
                  <g key={i} transform={tilt > 0 ? `rotate(${-riv}) ${stand(riv + p.a, p.r)} scale(${k})` : `rotate(${p.a}) translate(0,${-p.r}) scale(${k})`}>
                    <ellipse rx={62} ry={11} fill="#07060f" opacity={0.5} />
                    <g transform={`translate(${-p.h * 0.24},${-p.h})`} style={lit(Math.floor(i / 2))}>
                      <Person who={p.look} act={{face: 'grin', dance: 'jump', pose: i % 3 === 1 ? 'idle' : 'cheer', ...l.frontActs?.[i]}} h={p.h} seed={`fr${i}`} t={t} plain />
                    </g>
                  </g>
                ) : null;
              })}
            </g>
          )}

          {/* brazo y aguja: no giran */}
          {armOn > 0.01 && (
            <g opacity={armOn} transform={`translate(${(1 - armOn) * 500},${-lift * 95 - (1 - armOn) * 300})`}>
              <g transform={`translate(${PIVOT[0]},${PIVOT[1]})`}>
                <circle r={105} fill="#2b2660" stroke="#8f8be0" strokeWidth={12} />
                <circle r={48} fill="#cfd3ff" />
                <g transform={`rotate(${armA})`}>
                  <rect x={-210} y={-44} width={130} height={88} rx={16} fill="#8f8be0" />
                  <rect x={-90} y={-14} width={ARM - 60} height={28} rx={14} fill="#e8e4ff" />
                  <rect x={-90} y={2} width={ARM - 60} height={12} rx={6} fill="#8f8be0" />
                  <rect x={ARM - 168} y={-46} width={186} height={92} rx={18} fill={neon.orange} />
                  <rect x={ARM - 168} y={12} width={186} height={34} rx={14} fill="#0b0a1c" opacity={0.25} />
                  <circle cx={ARM - 40} r={13} fill={neon.lime} />
                </g>
              </g>
              <circle cx={nx} cy={ny} r={110} fill="url(#dLed)" opacity={0.75} />
            </g>
          )}
        </g>
      )}

      {v('cerca') > 0 && <Cerca k={v('cerca')} go={rad(spin) * R} t={t} b={b} hit={hit} />}

      {/* apagón: solo el foquito de la aguja y el filo del mundo */}
      {v('dark') > 0 && (
        <g transform={world} opacity={v('dark')}>
          {/* el filo del mundo se prende desde donde va a caer la aguja */}
          <circle r={R} fill="none" stroke={neon.lime} strokeWidth={5} opacity={v('edge')} pathLength={1} strokeDasharray={`${v('edge') * 0.16} 2`} transform={`rotate(${-84 - v('edge') * 28.8})`} />
          {/* ella: en sombra, y encima lo que alcanza a pintar el foquito */}
          <circle cx={ledX} cy={ledY} r={260} fill="url(#dLed)" opacity={0.16} />
          <ellipse cy={-R + 2} rx={70} ry={7} fill={neon.lime} opacity={0.35 * (1 - lift)} />
          <g transform={`translate(-80,${-R + 6 - 330})`} style={{filter: `brightness(${(0.17 * v('near', 1) + 0.3 * v('edge')).toFixed(3)}) saturate(0.85)`}}>
            <Person who={ELLA} act={l.girl} h={330} seed="ella" t={t} plain />
          </g>
          <g mask="url(#dNearM)" opacity={v('near', 1)}>
            <g transform={`translate(-80,${-R + 6 - 330})`} style={{filter: 'url(#dLime)'}}>
              <Person who={ELLA} act={l.girl} h={330} seed="ella" t={t} plain />
            </g>
          </g>
          <g transform={`translate(${ledX},${ledY}) scale(0.36)`}>
            <circle r={200} fill="url(#dLed)" opacity={0.8} />
            <g transform="rotate(112)">
              <rect x={-640} y={-14} width={480} height={28} rx={14} fill="#1d1a38" />
              <rect x={-168} y={-46} width={186} height={92} rx={18} fill="#2a1418" stroke={neon.orange} strokeWidth={6} opacity={0.9} />
            </g>
            <circle r={17} fill={neon.lime} />
          </g>
        </g>
      )}

      {map > 1 && (
        <g clipPath="url(#dMap)">
          <g transform={`translate(${ox},${oy})`}>
            <Mapa t={t} at={l.mapAt ?? 0} label={l.mapLabel ?? ''} />
          </g>
        </g>
      )}
      {map > 1 && map < 1190 && <circle cx={ox} cy={oy} r={map} fill="none" stroke="#ff4fa3" strokeWidth={14} />}
      {dosel > 1 && (
        <g clipPath="url(#dDosel)">
          <g transform={`translate(${ox},${oy})`}>
            <Dosel t={t} day={v('day')} zoom={v('doselK', 1)} />
          </g>
        </g>
      )}
      {dosel > 1 && dosel < 1190 && <circle cx={ox} cy={oy} r={dosel} fill="none" stroke={neon.lime} strokeWidth={14} />}

      {l.phone && v('phone') > 0.001 && (
        <g transform={`translate(520,${2700 - v('phone') * 1560}) rotate(${-5 + Math.sin(t * 2.2) * 1.5}) scale(1.06)`}>
          <Phone t={t} at={l.phone.at} msgs={l.phone.msgs} />
        </g>
      )}
      {l.phone && (
        <g transform="translate(520,1180)">
          <Mails t={t - l.phone.at[2]} />
        </g>
      )}
    </Free>
  );
};

function polar(r: number, d: number) {
  return `${(Math.cos(rad(d - 90)) * r).toFixed(1)},${(Math.sin(rad(d - 90)) * r).toFixed(1)}`;
}
function arcOf(r: number, a: number, w: number) {
  return `M${polar(r, a)} A${r},${r} 0 0 1 ${polar(r, a + w)}`;
}
function wedge(r: number, a: number, b: number) {
  return `M0,0 L${polar(r, a)} A${r},${r} 0 0 1 ${polar(r, b)} Z`;
}
function ringSeg(r0: number, r1: number, a: number, b: number) {
  return `M${polar(r1, a)} A${r1},${r1} 0 0 1 ${polar(r1, b)} L${polar(r0, b)} A${r0},${r0} 0 0 0 ${polar(r0, a)} Z`;
}
