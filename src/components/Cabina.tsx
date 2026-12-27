// «Detrás del DJ»: la cabina vista desde backstage. Lo de lejos (público, haces), lo de en medio (mesa, DJ, técnico) y lo pegado
// a la lente (caja y cables) van en planos con distinta profundidad: `cam` los mueve a distinto paso. Adelante es frío y el público, cálido.
import React from 'react';
import {random} from 'remotion';
import type {CabinaActor, CabinaLayer, PersonLook} from '../types';
import {useBeat} from '../lib/beat';
import {neon} from '../theme';
import {impulsoAt, pesoAt, trackAt} from './Disco';
import {Free, LAMPS, useT} from './Fiesta';
import {Figura, ManoD} from './Figura';
import {randomLook, type Act} from './Person';

/** el amarillo es solo del DJ */
const ropa = (w: PersonLook): PersonLook => ({...w, age: 'adult', top: w.top === '#ffa51f' ? '#3f51ff' : w.top});
const FILAS = [
  {n: 11, h: 190, y: 1010, w: 1500, seed: 'lejos', dim: 0.5},
  {n: 9, h: 262, y: 1120, w: 1440, seed: 'medio', dim: 0.72},
  {n: 7, h: 350, y: 1300, w: 1400, seed: 'cerca', dim: 1},
].map((f, r) => ({...f, gente: new Array(f.n).fill(0).map((_, i) => ({x: 540 - f.w / 2 + ((i + 0.5 + (r % 2) * 0.35) * f.w) / f.n + (random(`${f.seed}x${i}`) - 0.5) * 40, h: f.h * (0.93 + 0.14 * random(`${f.seed}h${i}`)), look: ropa(randomLook(`cab${f.seed}${i}`))}))}));
const BAILES = [{pose: 'cheer', dance: 'jump'}, {pose: 'idle', dance: 'groove', side: 'right'}, {pose: 'wave', dance: 'groove'}, {pose: 'cheer', dance: 'groove'}, {pose: 'idle', dance: 'groove', side: 'left'}] as Act[];

const SERIOS = [{pose: 'idle', face: 'neutral'}, {pose: 'crossed', face: 'angry'}, {pose: 'idle', face: 'worried'}, {pose: 'shrug', face: 'neutral'}, {pose: 'hips', face: 'angry'}] as Act[];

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
    {/* asa */}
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

/** vaso rojo de fiesta: el líquido brinca con el bajo */
const Vaso: React.FC<{hit: number; b: number}> = ({hit, b}) => (
  <g>
    <path d="M22,-150 L-6,-60" stroke="#fff" strokeWidth={8} strokeLinecap="round" />
    <path d="M-38,-104 H38 L28,0 H-28 Z" fill="#ff3b3b" />
    <path d="M12,-104 H38 L28,0 H10 Z" fill="#b81f3a" />
    <path d="M-36,-84 H36 M-33,-52 H33" stroke="#c92a3c" strokeWidth={4} />
    <ellipse cy={-104} rx={39} ry={10} fill="#fff" />
    <ellipse cy={-103} rx={32} ry={7} fill="#d8ff2e" />
    {[-18, 4, 20].map((x, i) => <circle key={x} cx={x + 6 * Math.sin(b * 3 + i)} cy={-112 - 34 * hit * (0.5 + 0.5 * Math.abs(Math.sin(i * 2 + Math.floor(b))))} r={6 - i} fill="#d8ff2e" opacity={hit > 0.08 ? 1 : 0} />)}
  </g>
);
const Celular: React.FC<{b: number}> = ({b}) => (
  <g>
    <rect x={-66} y={-118} width={132} height={236} rx={20} fill="#0d0b26" stroke="#fff" strokeWidth={6} />
    <rect x={-55} y={-104} width={110} height={208} rx={10} fill="#ffa51f" />
    <circle cy={-34} r={36} fill="#fff" />
    <path d="M-11,-54 L23,-34 L-11,-14 Z" fill="#d8327a" />
    <text y={36} textAnchor="middle" fontFamily="Archivo, sans-serif" fontWeight={900} fontSize={24} fill="#1a1230">CUMBIA</text>
    {[0, 1, 2, 3, 4].map((i) => {
      const h = 10 + 26 * Math.abs(Math.sin(b * Math.PI + i * 1.3));
      return <rect key={i} x={-40 + i * 18} y={90 - h} width={10} height={h} rx={4} fill="#1a1230" />;
    })}
  </g>
);

/** Mano gigante pegada a la lente que toca el hombro (y vuelve al final: el video empieza otra vez) */
const Toque: React.FC<{k: number; x: number; y: number}> = ({k, x, y}) => (
  <g transform={`translate(${x + (1 - k) * 620},${y + (1 - k) * 320})`}>
    <path d="M70,10 L1500,634 L1440,804 L20,120 Z" fill="#3a3f9e" />
    <path d="M34,88 L1452,770 L1440,804 L20,120 Z" fill="#2a2d78" />
    <g transform="scale(2.7)">
      <ManoD tipo="plana" at={[26, 18]} ang={(-112 * Math.PI) / 180} s={1} piel="#dca273" />
    </g>
  </g>
);

/** De cerca, los dos platos: el que suena y «la otra», que ya no se oye. El dedo va a parar la otra, duda y pica la que suena. */
const Inserto: React.FC<{b: number; sigue: number; hit: number; dedo: number; dx: number; pausa: boolean; z: number}> = ({b, sigue, hit, dedo, dx, pausa, z}) => (
  <g transform={`translate(${270 * (1 - z)},${1080 * (1 - z)}) scale(${z})`}>
    <rect width={1080} height={1920} fill="#17143c" />
    <path d="M0,500 H1080 M0,1500 H1080 M540,500 V1500" stroke="#4d49a6" strokeWidth={8} />
    {[0, 1].map((i) => {
      const suena = i === 0 && !pausa;
      const c = i ? '#8f8bc0' : pausa ? '#ff2f3f' : '#38e08a';
      const giro = (i ? sigue : b) * 50; // la otra sigue girando
      return (
        <g key={i} transform={`translate(${i ? 806 : 270},0)`}>
          <g transform="translate(0,800)">
            <circle r={236} fill="#0d0b26" stroke={i ? '#5b56a0' : '#7a74d8'} strokeWidth={10} />
            <circle r={204} fill={i ? '#1f1c4a' : '#25215e'} stroke={c} strokeWidth={10 + (suena ? 10 * hit : 0)} />
            {[176, 150].map((q) => <circle key={q} r={q} fill="none" stroke="#38337f" strokeWidth={4} />)}
            <g transform={`rotate(${giro + i * 70})`}>
              <circle r={112} fill="#0d0b26" />
              <path d="M0,-200 V-156" stroke="#fff" strokeWidth={18} strokeLinecap="round" />
              <circle cx={58} cy={-34} r={15} fill={i ? '#7f8cff' : '#ff4fa3'} />
            </g>
            <rect x={-124} y={-37} width={248} height={74} rx={16} fill={c} />
            <text y={15} textAnchor="middle" fontFamily="Archivo, sans-serif" fontWeight={900} fontSize={i ? 33 : pausa ? 48 : 41} fill="#0d0b26">{i ? 'SIN SONIDO' : pausa ? 'PAUSA' : 'SONANDO'}</text>
          </g>
          {/* volumen de cada uno */}
          {[0, 1, 2, 3, 4, 5].map((j) => {
            const h = suena ? 14 + 52 * Math.abs(Math.sin(b * Math.PI + j * 1.1)) : 8;
            return <rect key={j} x={-106 + j * 37} y={1118 - h} width={26} height={h} rx={6} fill={suena ? LAMPS[j % 5] : '#4d49a6'} />;
          })}
          <g transform={`translate(0,1268) scale(${1 - (i ? 0 : 0.08 * dedo)})`}>
            <circle r={112} fill="#0d0b26" />
            <circle r={95} fill={i ? '#2a2768' : pausa ? '#ff2f3f' : '#2a2768'} stroke={c} strokeWidth={11} style={i ? undefined : {filter: `drop-shadow(0 0 22px ${c})`}} />
            <path d="M-21,-34 V34 M21,-34 V34" stroke="#fff" strokeWidth={21} strokeLinecap="round" />
          </g>
        </g>
      );
    })}
    {/* sombra, brazo y dedo */}
    <g transform={`translate(${dx + 14 + (1 - dedo) * 46},${1276 - (1 - dedo) * 50}) rotate(${4 + ((dx - 270) / 536) * 38})`}>
      <ellipse cx={10 - (1 - dedo) * 40} cy={34 + (1 - dedo) * 84} rx={62} ry={34} fill="#07060f" opacity={0.5} />
      <circle cx={262} cy={280} r={86} fill="#8f5f4b" />
      <path d="M212,350 L1300,1300 L1500,1060 L312,210 Z" fill="#8f5f4b" />
      <circle cx={268} cy={266} r={75} fill="#c98a5b" />
      <path d="M224,327 L1360,1220 L1520,980 L312,205 Z" fill="#c98a5b" />
      <g transform="scale(4.6)">
        <ManoD tipo="senala" at={[56, 42]} ang={(-128 * Math.PI) / 180} s={-1} piel="#c98a5b" />
      </g>
    </g>
  </g>
);

/** de dos desviaciones, la más chica, sin brincos al cambiar de una a otra (si una es 0, da 0; si son iguales, esa) */
const menor = (p: number, r: number) => (p * Math.abs(r) + r * Math.abs(p)) / (Math.abs(p) + Math.abs(r) + 1e-6);
/** punto de una mano (o inclinación del cuerpo) con peso; `vivo` = 0 en el actor lo deja exacto, para cuando carga algo que va por su cuenta */
export const conPeso = (a: CabinaActor, vida: number, k: string, t: number, d = 0, hz = 3.4, z = 0.52, impulso = 0.3) => {
  const q = vida * trackAt(a.tracks.vivo, t, 1);
  const x = trackAt(a.tracks[k], t, d);
  if (q <= 0.001) return x;
  const libre = pesoAt(a.tracks[k], t, d, hz, z, impulso) - x;
  // si el actor camina, la mano que viaja con él no debe quedarse atrás; y la que está apoyada en la mesa no debe moverse
  // porque él se mueva. Se calcula de las dos formas (suelta y respecto al cuerpo) y gana la que menos inventa.
  const base = k.endsWith('x') ? a.tracks.x : k.endsWith('y') ? a.tracks.y : undefined;
  if (!base || base.length < 2) return x + libre * q;
  return x + menor(libre, pesoAt(a.tracks[k], t, d, hz, z, impulso, 0, base, k.endsWith('y') ? 1680 : 0) - x) * q;
};

const Actor: React.FC<{a: CabinaActor; t: number; b: number; frio: boolean; cortes?: number[]; carga?: React.ReactNode; vida?: number}> = ({a, t, b, carga, frio, cortes, vida = 0}) => {
  const v = (k: string, d = 0) => trackAt(a.tracks[k], t, d);
  // manos: la vertical es un poco más floja que la horizontal, así el camino sale en arco y no en línea recta
  const mano = (kx: string, ky: string, s = t): [number, number] => [conPeso(a, vida, kx, s, 0, 3.6), conPeso(a, vida, ky, s, 0, 3.0)];
  const vel = (kx: string, ky: string): [number, number] => {
    if (vida <= 0) return [0, 0];
    const [p, q] = [mano(kx, ky, t + 1 / 60), mano(kx, ky, t - 1 / 60)];
    return [(p[0] - q[0]) * 30 * vida, (p[1] - q[1]) * 30 * vida];
  };
  // el cuerpo sale un par de cuadros antes que las manos y pesa más: tarda en asentarse
  const cuerpo = (k: string, s = t) => (vida > 0 ? v(k) + (pesoAt(a.tracks[k], s, 0, 2.5, 0.68, 0.22, 0.07) - trackAt(a.tracks[k], s)) * vida : v(k));
  // y hace lo contrario de lo que viene: se agacha antes de que la mano suba, se va a un lado antes de estirarse al otro
  const lim = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
  const viene = (kx: string, kk: string) => (vida > 0 && v(kk) > 0.5 ? menor(impulsoAt(a.tracks[kx], t), impulsoAt(a.tracks[kx], t, kx.endsWith('x') ? a.tracks.x : a.tracks.y)) * vida : 0);
  const inclina = cuerpo('inclina') + lim((viene('ix', 'ik') + viene('dx', 'dk')) * 0.02, -5, 5);
  const baja = cuerpo('baja') + lim((viene('iy', 'ik') + viene('dy', 'dk')) * 0.06, -14, 32);
  if (v('on', 1) < 0.5) return null;
  const m = [...(a.manos ?? [])].reverse().find((q) => t >= q[0]);
  const p = {
    who: a.who, act: {acts: a.acts, dances: a.dances}, x: v('x'), y: v('y', 1680), h: a.h, t, seed: a.id, extra: a.extra, gorro: v('gorro', a.gorro ? 1 : 0) > 0.5, cortes,
    izq: mano('ix', 'iy'), der: mano('dx', 'dy'), izqK: v('ik'), derK: v('dk'), izqV: vel('ix', 'iy'), derV: vel('dx', 'dy'),
    manos: m ? ([m[1], m[2]] as [typeof m[1], typeof m[2]]) : undefined,
    pies: [[v('p1x', -48), v('p1y')], [v('p2x', 48), v('p2y')]] as [[number, number], [number, number]],
    inclina, baja, cabeza: vida > 0 ? (cuerpo('inclina', t - 0.1) - inclina) * 0.55 * vida : 0, filo: frio ? '#8fa6e8' : '#ff8fc4', luz: a.luz ?? 1, sudor: v('sudor') > 0 ? 0.001 + ((t * 0.7) % 1) : 0,
  } as const;
  if (!carga) return <Figura {...p} />;
  return (
    <>
      <Figura {...p} parte="cuerpo" />
      {carga}
      <Figura {...p} parte="brazos" />
    </>
  );
};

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
  const [apagon, quieto, pov, foco, bx, slack] = [v('apagon'), v('quieto') > 0.5, v('pov') > 0.5, v('foco'), v('bx', 2000), v('slack')];
  const truena = v('confeti', -1);
  const vida = l.vida ?? 0;
  if (v('inserto') > 0.5) return <Free><Inserto b={v('gira') || b} sigue={b} z={v('acerca', 1)} hit={hit} dedo={v('dedo')} dx={v('dedoX', 270)} pausa={v('dedo') > 0.97 || v('pausa') > 0.5} /></Free>;
  // lo que alguien trae en la mano se mueve con esa mano: si la mano se pasa o se asienta, el objeto también.
  // `enMano` (track `vmano`) = 1 solo mientras lo cargan: sobre la mesa no lo arrastra una mano que pasa cerca
  const pegado = (x: number, y: number, enMano: number): [number, number] => {
    let m: [number, number, number] = [0, 0, 0];
    if (vida > 0 && enMano > 0)
      for (const a of l.actores ?? []) {
        if (trackAt(a.tracks.on, t, 1) < 0.5) continue;
        for (const [kx, ky, kk] of [['ix', 'iy', 'ik'], ['dx', 'dy', 'dk']]) {
          const [hx, hy] = [trackAt(a.tracks[kx], t), trackAt(a.tracks[ky], t)];
          const w = Math.max(0, Math.min(1, (115 - Math.hypot(hx - x, hy - y)) / 45)) * trackAt(a.tracks[kk], t);
          if (w > m[2]) m = [conPeso(a, vida, kx, t, 0, 3.6) - hx, conPeso(a, vida, ky, t, 0, 3.0) - hy, w];
        }
      }
    return [x + m[0] * m[2] * enMano, y + m[1] * m[2] * enMano];
  };
  const [vx, vy] = pegado(v('vx'), v('vy'), v('vmano'));
  const vaso = v('von') > 0.5 && (
    <g transform={`translate(${vx},${vy - (v('vr') === 0 ? 5 * hit : 0)}) rotate(${v('vr') + (v('vr') === 0 ? 3 * hit * (n % 2 ? 1 : -1) : 0)})`}>
      <Vaso hit={hit} b={b} />
    </g>
  );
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
        <rect x={-500} y={-200} width={2100} height={1300} fill="#0b0b26" opacity={0.78 * apagon} />
      </g>
      <g transform={plano(0.2)}>
        {[90, 300, 540, 780, 990].map((x, i) => (
          <g key={x} transform={`translate(${x},640) rotate(${Math.sin(b * 0.5 + i * 1.3) * 9 + (i - 2) * 11 + 180})`} opacity={(0.62 + 0.3 * hit) * (1 - apagon)}>
            <path d="M-9,0 L-120,1100 H120 L9,0 Z" fill={LAMPS[(i + Math.floor(n / 2)) % 5]} mask="url(#cbHazM)" />
          </g>
        ))}
        {/* torre de luces del otro lado de la pista */}
        <path d="M-60,650 H1140 M-60,690 H1140" stroke="#1a0f2e" strokeWidth={12} />
        {new Array(16).fill(0).map((_, i) => <path key={i} d={`M${-60 + i * 75},690 l37,-40 l38,40`} stroke="#1a0f2e" strokeWidth={7} fill="none" />)}
        {[90, 300, 540, 780, 990].map((x, i) => (
          <g key={x}>
            <circle cx={x} cy={672} r={26} fill="#1a0f2e" />
            <circle cx={x} cy={672} r={15 + 4 * hit} fill={apagon > 0.5 ? '#3a3560' : LAMPS[(i + Math.floor(n / 2)) % 5]} />
          </g>
        ))}
        {[-20, 1100].map((x) => <path key={x} d={`M${x - 34},1150 V640 M${x + 34},1150 V640`} stroke="#1a0f2e" strokeWidth={12} />)}
        {/* la gente que ya no se distingue */}
        {new Array(46).fill(0).map((_, i) => (
          <circle key={i} cx={-60 + i * 27} cy={846 + (i % 3) * 14 - (quieto ? 0 : 7) * Math.abs(Math.sin(b * Math.PI + i))} r={21} fill="#5a1b4d" />
        ))}
        <rect x={-100} y={842} width={1300} height={320} fill="#5a1b4d" />
        <rect x={-300} y={620} width={1700} height={560} fill="#0b0b26" opacity={0.55 * apagon} />
      </g>
      {pov && <rect x={0} y={1130} width={1080} height={800} fill={apagon > 0.5 ? '#1d1236' : '#6b1c55'} />}
      <g style={foco > 0.3 ? {filter: `blur(${foco}px)`} : undefined}>
        <g transform={pov ? `translate(540,1250) scale(${2.3 + 0.12 * v('povZ')}) translate(-540,-1000)` : undefined}>
          {FILAS.map((f, r) => (
            <g key={f.seed} transform={plano(0.3 + r * 0.14)}>
              <g style={{filter: `brightness(${(pov ? 0.55 + 0.45 * f.dim : f.dim) * (1 - (pov ? 0.14 : 0.42) * apagon)}) saturate(${1 - 0.35 * apagon})`}}>
                {f.gente.map((p, i) => (
                  <Figura
                    key={i}
                    who={p.look}
                    act={quieto ? {...SERIOS[(i * 2 + r) % 5], look: pov ? [0, 0.1] : [Math.max(-1, Math.min(1, (330 - p.x) / 400)), 0.15]} : {face: (['grin', 'happy', 'grin', 'talk'] as const)[(i * 3 + r) % 4], ...BAILES[(i * 2 + r) % 5]}}
                    x={p.x}
                    y={f.y}
                    h={p.h}
                    seed={`${f.seed}${i}`}
                    t={t}
                  />
                ))}
              </g>
              {/* bruma: separa una fila de la otra */}
              {r < 2 && <rect x={-400} y={f.y - f.h} width={1900} height={f.h + 80} fill="url(#cbBruma)" opacity={(r ? 0.4 : 0.7) * (1 - 0.85 * apagon)} />}
            </g>
          ))}
        </g>
      </g>

      {/* ---- en medio: tarima, mesa, DJ y quien se lleva la bocina */}
      {!pov && <g transform={plano(1)}>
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
            const on = nivel > 0.02 && j / 8 < nivel + (random(`led${c}${n}`) - 0.5) * 0.14 + 0.06 * hit;
            const col = j > 5 ? '#ff2f3f' : j > 3 ? neon.amber : neon.lime;
            return <rect key={`${c}${j}`} x={448 + c * 48} y={1104 - j * 17.4} width={38} height={12} rx={3} fill={on ? col : '#26234f'} style={on ? {filter: `drop-shadow(0 0 6px ${col})`} : undefined} />;
          }),
        )}

        {apagon > 0 && <path d="M-500,1100 H1600 V2500 H-500 Z" fill="#07071c" opacity={0.5 * apagon} />}
        {/* un solo foco encima del que metió la pata */}
        {apagon > 0 && <path d="M250,-300 H410 L620,1690 H40 Z" fill="#cfe0ff" opacity={0.2 * apagon} />}
        {apagon > 0 && <ellipse cx={330} cy={1690} rx={290} ry={52} fill="#cfe0ff" opacity={0.3 * apagon} />}
        {v('von') < 1.5 && vaso}
        {bx < 1500 &&
          ['#0c0b22', '#ffa51f'].map((c, i) => (
            <path key={c} d={`M${bx - 150},1640 Q${bx - 190},${1712 + 60 * slack} 430,${1676 + 40 * slack} Q320,${1650 + 50 * slack} 212,1560 Q150,1490 128,1350`} fill="none" stroke={c} strokeWidth={i ? 15 : 27} strokeLinecap="round" />
          ))}
        {(l.actores ?? []).map((a) => {
          const at = (k: string, d = 0) => trackAt(a.tracks[k], t, d);
          const bocina = bx < 1500 && <g transform={`translate(${bx},1712) rotate(${v('br')} 165 0)`}><Bocina hit={hit} /></g>;
          return (
            <React.Fragment key={a.id}>
              {a.lleva === 'bocina' && at('on', 1) < 0.5 && bocina}
              <Actor
                a={a}
                frio={apagon > 0.5}
                cortes={l.cortes}
                vida={vida}
                t={t}
                b={b}
                carga={a.lleva === 'bocina' ? bocina || undefined : a.lleva === 'celular' && at('ik') > 0.02 ? <g transform={`translate(${conPeso(a, vida, 'ix', t, 0, 3.6)},${conPeso(a, vida, 'iy', t, 0, 3.0) - 78}) rotate(-7) scale(0.92)`}><Celular b={b} /></g> : undefined}
              />
            </React.Fragment>
          );
        })}
        {v('von') > 1.5 && vaso}
        {/* tensión en el zapato */}
        {[-34, -4, 26].map((a) => <path key={a} d="M0,-46 V-82" transform={`translate(500,1640) rotate(${a + 50})`} stroke="#fff" strokeWidth={9} strokeLinecap="round" opacity={v('tension')} />)}
      </g>}

      {/* ---- pegado a la lente: caja de equipo y cables, fuera de foco */}
      {truena >= 0 && t >= truena && (
        <g>
          {new Array(90).fill(0).map((_, i) => {
            const q = t - truena;
            const lado = i % 2 ? 1 : -1;
            const [vx, vy] = [-lado * (120 + 620 * random(`cx${i}`)), -(1300 + 1100 * random(`cy${i}`))];
            const x = 540 + lado * 560 + vx * Math.min(q, 0.9 + 0.3 * q) + 26 * Math.sin(q * 5 + i);
            const y = 1500 + vy * q * Math.exp(-q * 0.7) + 420 * q * q * 0.8;
            return y < 1980 && <rect key={i} x={-9} y={-15} width={18} height={30} rx={3} fill={LAMPS[i % 5]} transform={`translate(${x},${y}) rotate(${i * 40 + q * 300}) scale(${Math.cos(q * 9 + i)},1)`} />;
          })}
        </g>
      )}
      {v('toque') > 0.01 && <g style={{filter: 'blur(3px)'}}><Toque k={v('toque')} x={v('tx', 520)} y={v('ty', 1010)} /></g>}
      <g transform={plano(1.9)} opacity={pov ? 0 : v('frente', 1)} style={{filter: 'blur(7px)'}}>
        <path d="M-260,1700 L470,1752 L520,2300 H-260 Z" fill="#0d0b2a" stroke="#6f86ff" strokeWidth={12} />
        <path d="M-260,1800 L480,1846" stroke="#5a5a86" strokeWidth={24} />
        <path d="M376,1744 L470,1752 L482,1850 L430,1842 Z" fill="#a9b0dd" />
        {/* cable enrollado sobre la caja */}
        {[0, 1, 2].map((i) => <ellipse key={i} cx={40} cy={1690 - i * 26} rx={150 - i * 6} ry={40} fill="none" stroke={i % 2 ? '#ff8a3c' : '#ffa51f'} strokeWidth={22} />)}
      </g>
    </Free>
  );
};
