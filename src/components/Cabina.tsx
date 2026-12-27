// «Detrás del DJ»: la cabina vista desde backstage. Lo de lejos (público, haces), lo de en medio (mesa, DJ, técnico) y lo pegado
// a la lente (caja y cables) van en planos con distinta profundidad: `cam` los mueve a distinto paso. Adelante es frío y el público, cálido.
import React from 'react';
import {random} from 'remotion';
import type {CabinaLayer, PersonLook} from '../types';
import {useBeat} from '../lib/beat';
import {neon} from '../theme';
import {trackAt} from './Disco';
import {Free, LAMPS, useT} from './Fiesta';
import {Figura} from './Figura';
import {randomLook, type Act} from './Person';

const DJ: PersonLook = {skin: '#c98a5b', hair: 'curly', hairColor: '#2a1712', beard: 'mustache', outfit: 'tee', top: '#ffb21f', bottom: '#34388a', headphones: neon.orange, shoes: '#fff1d6'};
const TECNICO: PersonLook = {skin: '#8f5a37', hair: 'short', hairColor: '#1d1524', beard: 'full', outfit: 'tee', top: '#19a08c', bottom: '#20244f', hat: 'cap', hatColor: '#19a08c', shoes: '#0d0d18'};

const FILAS = [
  {n: 11, h: 190, y: 1010, w: 1500, seed: 'lejos', dim: 0.5},
  {n: 9, h: 262, y: 1120, w: 1440, seed: 'medio', dim: 0.72},
  {n: 7, h: 350, y: 1300, w: 1400, seed: 'cerca', dim: 1},
].map((f, r) => ({...f, gente: new Array(f.n).fill(0).map((_, i) => ({x: 540 - f.w / 2 + ((i + 0.5 + (r % 2) * 0.35) * f.w) / f.n + (random(`${f.seed}x${i}`) - 0.5) * 40, h: f.h * (0.93 + 0.14 * random(`${f.seed}h${i}`)), look: {...randomLook(`cab${f.seed}${i}`), age: 'adult' as const}}))}));
const BAILES = [{pose: 'cheer', dance: 'jump'}, {pose: 'idle', dance: 'groove', side: 'right'}, {pose: 'clap', dance: 'sway'}, {pose: 'cheer', dance: 'groove'}, {pose: 'idle', dance: 'groove', side: 'left'}] as Act[];

const Bocina: React.FC<{hit: number}> = ({hit}) => (
  <g>
    <rect x={-165} y={-470} width={330} height={470} rx={20} fill="#1d1b4d" stroke={neon.orange} strokeWidth={11} />
    <path d="M165,-450 V-20 L120,-8 V-462 Z" fill="#0b0a1c" opacity={0.35} />
    {[[-355, 62], [-165, 112]].map(([y, r]) => (
      <g key={y} transform={`translate(0,${y})`}>
        <circle r={r} fill="#0d0b26" stroke="#5b56b8" strokeWidth={9} />
        <circle r={r * (0.6 + 0.1 * hit)} fill="#ff4fa3" />
        <circle r={r * 0.26} fill="#0d0b26" />
      </g>
    ))}
    {[-140, 140].map((x) => [-445, -25].map((y) => <circle key={`${x}${y}`} cx={x} cy={y} r={8} fill="#8f8be0" />))}
  </g>
);

const Plato: React.FC<{x: number; spin: number; hit: number}> = ({x, spin, hit}) => (
  <g transform={`translate(${x},1172)`}>
    <path d="M-150,-46 L150,-46 L172,50 L-172,50 Z" fill="#11102e" stroke="#7a74d8" strokeWidth={6} strokeLinejoin="round" />
    <ellipse cy={2} rx={104} ry={37} fill="#2a2768" stroke="#ff4fa3" strokeWidth={8 + 4 * hit} />
    <ellipse cy={-3} rx={66} ry={23} fill="#0d0b26" />
    <ellipse cx={Math.cos(spin) * 84} cy={2 + Math.sin(spin) * 29} rx={10} ry={5} fill="#fff" />
    {[-1, 0, 1].map((i) => <rect key={i} x={-140 + (i + 1) * 5} y={-20 + i * 20} width={20} height={11} rx={3} fill={LAMPS[i + 1]} />)}
  </g>
);

export const CabinaBody: React.FC<{l: CabinaLayer}> = ({l}) => {
  const t = useT(0) + (l.t0 ?? 0);
  const {b, n, hit} = useBeat();
  const v = (k: string, d = 0) => trackAt(l.tracks?.[k], t, d);
  const [cx, cy, z] = [v('cx'), v('cy'), v('z', 1)];
  /** `k` = qué tanto le afecta la cámara: 0 = infinito, 1 = donde está el DJ, >1 = pegado a la lente */
  const plano = (k: number) => {
    const s = 1 + (z - 1) * k;
    return `translate(${540 - cx * k},${1000 - cy * k}) scale(${s}) translate(-540,-1000)`;
  };
  const nivel = v('nivel', 0.5);
  const jala = v('jala', 1);
  const bx = 690 + 34 * jala;
  const jalon = Math.max(0, Math.sin(b * Math.PI)) * jala;
  const tec = {who: TECNICO, act: l.tecnico ?? {pose: 'idle' as const}, x: 880 + 24 * jala, y: 1690, h: 880, t, seed: 'tec', extra: 'gafete' as const, izq: [bx - 60 + 14 * jala, 1218] as [number, number], der: [bx + 172, 1330] as [number, number], manos: ['puno', 'puno'] as ['puno', 'puno'], pies: [[-70, 6], [66, -14]] as [[number, number], [number, number]], inclina: 9 + 3 * jalon, baja: 26 + 6 * jalon, filo: '#ff8fc4', luz: -1 as const};
  return (
    <Free>
      <defs>
        <linearGradient id="cbCielo" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0d0d18" />
          <stop offset="0.42" stopColor="#3a1147" />
          <stop offset="0.74" stopColor="#c7306f" />
          <stop offset="1" stopColor="#ff8a3c" />
        </linearGradient>
        <linearGradient id="cbHaz" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity={0.75} />
          <stop offset="1" stopColor="#fff" stopOpacity={0} />
        </linearGradient>
        <mask id="cbHazM" maskUnits="userSpaceOnUse" x={-600} y={0} width={1200} height={1200}>
          <rect x={-600} y={0} width={1200} height={1200} fill="url(#cbHaz)" />
        </mask>
        <linearGradient id="cbPiso" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3b2a78" />
          <stop offset="0.35" stopColor="#211d58" />
          <stop offset="1" stopColor="#0c0b22" />
        </linearGradient>
        <linearGradient id="cbBruma" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d8366f" stopOpacity={0} />
          <stop offset="0.6" stopColor="#d8366f" stopOpacity={0.75} />
          <stop offset="1" stopColor="#d8366f" />
        </linearGradient>
        <radialGradient id="cbCalor">
          <stop offset="0" stopColor="#ff7a4a" stopOpacity={0.6} />
          <stop offset="1" stopColor="#ff4fa3" stopOpacity={0} />
        </radialGradient>
      </defs>

      {/* ---- lejos: cielo caliente, haces y público que nos ve de frente */}
      <g transform={plano(0.12)}>
        <rect x={-500} y={-200} width={2100} height={1300} fill="url(#cbCielo)" />
        <ellipse cx={540} cy={960} rx={900} ry={330} fill="url(#cbCalor)" opacity={0.7 + 0.3 * hit} />
      </g>
      <g transform={plano(0.2)}>
        {[90, 300, 540, 780, 990].map((x, i) => (
          <g key={x} transform={`translate(${x},640) rotate(${Math.sin(b * 0.5 + i * 1.3) * 9 + (i - 2) * 11 + 180})`} opacity={0.62 + 0.3 * hit}>
            <path d="M-9,0 L-120,1100 H120 L9,0 Z" fill={LAMPS[(i + Math.floor(n / 2)) % 5]} mask="url(#cbHazM)" />
          </g>
        ))}
        {/* torre de luces del otro lado de la pista */}
        <path d="M-60,650 H1140 M-60,690 H1140" stroke="#1a0f2e" strokeWidth={12} />
        {new Array(16).fill(0).map((_, i) => <path key={i} d={`M${-60 + i * 75},690 l37,-40 l38,40`} stroke="#1a0f2e" strokeWidth={7} fill="none" />)}
        {[90, 300, 540, 780, 990].map((x, i) => (
          <g key={x}>
            <circle cx={x} cy={672} r={26} fill="#1a0f2e" />
            <circle cx={x} cy={672} r={15 + 4 * hit} fill={LAMPS[(i + Math.floor(n / 2)) % 5]} />
          </g>
        ))}
        {[-20, 1100].map((x) => <path key={x} d={`M${x - 34},1150 V640 M${x + 34},1150 V640`} stroke="#1a0f2e" strokeWidth={12} />)}
        {/* la gente que ya no se distingue */}
        {new Array(46).fill(0).map((_, i) => (
          <circle key={i} cx={-60 + i * 27} cy={846 + (i % 3) * 14 - 7 * Math.abs(Math.sin(b * Math.PI + i))} r={21} fill="#5a1b4d" />
        ))}
        <rect x={-100} y={842} width={1300} height={320} fill="#5a1b4d" />
      </g>
      {FILAS.map((f, r) => (
        <g key={f.seed} transform={plano(0.3 + r * 0.14)}>
          <g style={{filter: `brightness(${f.dim})`}}>
            {f.gente.map((p, i) => (
              <Figura key={i} who={p.look} act={{face: (['grin', 'happy', 'grin', 'talk'] as const)[(i * 3 + r) % 4], ...BAILES[(i * 2 + r) % 5]}} x={p.x} y={f.y} h={p.h} seed={`${f.seed}${i}`} t={t} />
            ))}
          </g>
          {/* bruma: separa una fila de la otra */}
          {r < 2 && <rect x={-400} y={f.y - f.h} width={1900} height={f.h + 80} fill="url(#cbBruma)" opacity={r ? 0.4 : 0.7} />}
        </g>
      ))}

      {/* ---- en medio: tarima, mesa, DJ y quien se lleva la bocina */}
      <g transform={plano(1)}>
        {/* orilla de la tarima: tapa las piernas de la primera fila */}
        <path d="M-500,1196 H1600 V1334 H-500 Z" fill="#35134a" />
        <path d="M-500,1196 H1600" stroke="#ff5f8f" strokeWidth={6} opacity={0.7} />
        <path d="M-500,1330 H1600 V2500 H-500 Z" fill="url(#cbPiso)" />
        {new Array(17).fill(0).map((_, i) => <path key={i} d={`M${540 + (i - 8) * 90},1330 L${540 + (i - 8) * 250},2100`} stroke="#0c0b22" strokeWidth={5} opacity={0.55} />)}
        {[0, 1, 2, 3].map((i) => <path key={i} d={`M-500,${1390 + i * i * 34 + i * 40} H1600`} stroke="#0c0b22" strokeWidth={4} opacity={0.4} />)}
        {/* la luz del público se cuela por debajo de la mesa */}
        <path d="M60,1330 H1020 L1240,1640 H-160 Z" fill="#ff5f8f" opacity={0.2 + 0.1 * hit} />

        <path d="M20,1210 H1060 V1352 H20 Z" fill="#15133a" stroke="#4d49a6" strokeWidth={6} />
        {new Array(8).fill(0).map((_, i) => <path key={i} d={`M${120 + i * 118},1222 q${i % 2 ? 40 : -34},56 ${i % 2 ? -12 : 22},120`} stroke={['#ff4fa3', '#7f8cff', '#ffa51f'][i % 3]} strokeWidth={8} fill="none" strokeLinecap="round" />)}
        {[60, 1020].map((x) => <rect key={x} x={x - 16} y={1340} width={32} height={96} fill="#0c0b22" />)}
        <path d="M-10,1222 L52,1112 H1028 L1090,1222 Z" fill="#262360" stroke="#8f8be0" strokeWidth={7} strokeLinejoin="round" />
        <Plato x={196} spin={b * 1.6} hit={hit} />
        <Plato x={878} spin={b * 1.6 + 1} hit={hit} />
        {/* mezcladora: sus luces son la paciencia del DJ */}
        <path d="M424,1126 H652 L668,1222 H408 Z" fill="#0d0b26" stroke="#7a74d8" strokeWidth={6} strokeLinejoin="round" />
        {[0, 1, 2, 3].map((i) => (
          <g key={i}>
            <path d={`M${450 + i * 56},1172 V1212`} stroke="#4d49a6" strokeWidth={6} />
            <rect x={438 + i * 56} y={1180 + ((i * 13) % 20)} width={24} height={13} rx={3} fill="#fff" />
            <circle cx={450 + i * 56} cy={1146} r={11} fill={LAMPS[i]} />
          </g>
        ))}
        <rect x={432} y={968} width={214} height={158} rx={12} fill="#0d0b26" stroke="#8f8be0" strokeWidth={6} />
        {[0, 1, 2, 3].map((c) =>
          new Array(8).fill(0).map((_, j) => {
            const on = j / 8 < nivel + (random(`led${c}${n}`) - 0.5) * 0.14 + 0.06 * hit;
            const col = j > 5 ? '#ff2f3f' : j > 3 ? neon.amber : neon.lime;
            return <rect key={`${c}${j}`} x={448 + c * 48} y={1104 - j * 17.4} width={38} height={12} rx={3} fill={on ? col : '#26234f'} style={on ? {filter: `drop-shadow(0 0 6px ${col})`} : undefined} />;
          }),
        )}

        {/* sombras hacia nosotros: la luz viene del público */}
        <path d="M250,1668 H470 L430,1930 H120 Z" fill="#07060f" opacity={0.42} />
        <path d={`M${bx - 150},1700 H1010 L1090,1960 H${bx - 230} Z`} fill="#07060f" opacity={0.42} />

        {[{parte: 'cuerpo'}, null, {parte: 'brazos'}].map((p, i) =>
          p ? (
            <Figura key={i} {...tec} parte={p.parte as 'cuerpo'} />
          ) : (
            <g key={i} transform={`translate(${bx},1712) rotate(${7 * jala} 165 0)`}>
              <Bocina hit={hit} />
            </g>
          ),
        )}
        {/* el cable: de la bocina, por abajo del zapato, a la mesa */}
        {['#0c0b22', '#ffa51f'].map((c, i) => (
          <path key={c} d={`M${bx - 150},1640 Q${520},${1712 - 10 * jala} 430,1676 Q320,1650 212,1560 Q150,1490 128,1350`} fill="none" stroke={c} strokeWidth={i ? 15 : 27} strokeLinecap="round" />
        ))}
        <Figura who={DJ} act={l.dj ?? {pose: 'idle'}} x={330} y={1668} h={900} t={t} seed="dj" extra="abierta" izq={[196 + 10 * Math.sin(b * Math.PI), 1168]} der={[520, 1090]} manos={['plana', 'abierta']} pies={[[-52, -8], [86, 14]]} inclina={-3} baja={10} filo="#ff8fc4" luz={1} />
        {/* tensión en el zapato */}
        {[-34, -4, 26].map((a) => <path key={a} d="M0,-46 V-82" transform={`translate(500,1640) rotate(${a + 50})`} stroke="#fff" strokeWidth={9} strokeLinecap="round" opacity={jala} />)}
      </g>

      {/* ---- pegado a la lente: caja de equipo y cables, fuera de foco */}
      <g transform={plano(1.9)} style={{filter: 'blur(7px)'}}>
        <path d="M-260,1700 L470,1752 L520,2300 H-260 Z" fill="#0d0b2a" stroke="#6f86ff" strokeWidth={12} />
        <path d="M-260,1800 L480,1846" stroke="#5a5a86" strokeWidth={24} />
        <path d="M376,1744 L470,1752 L482,1850 L430,1842 Z" fill="#a9b0dd" />
        {/* cable enrollado sobre la caja */}
        {[0, 1, 2].map((i) => <ellipse key={i} cx={190} cy={1690 - i * 26} rx={150 - i * 6} ry={40} fill="none" stroke={i % 2 ? '#ff8a3c' : '#ffa51f'} strokeWidth={22} />)}
      </g>
    </Free>
  );
};
