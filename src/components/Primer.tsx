// Piezas compartidas por todos los estilos: suelo con textura, primer plano pegado a la lente y luz de escena.
import React, {useMemo} from 'react';
import {AbsoluteFill, Easing, interpolate, random, useCurrentFrame, useVideoConfig} from 'remotion';
import type {FrontLayer, LightKey} from '../types';
import {clamp} from '../lib/anim';
import {useBeat} from '../lib/beat';

const F = (n: number) => n.toFixed(1);

/** Marcas del suelo (juntas, piedritas, charcos de brillo) que se separan y crecen hacia la cámara: dan distancia y apoyo. `half` = medio ancho. */
export const FloorMarks: React.FC<{half: number; color: string; seed?: string}> = ({half, color, seed = 'piso'}) => {
  const {line, stone, shine} = useMemo(() => {
    let line = '';
    let stone = '';
    let shine = '';
    [34, 84, 158, 262, 400, 580].forEach((y, r) => {
      const k = 0.35 + r * 0.24;
      const gap = 230 + r * 95;
      for (let x = -half + random(`${seed}${r}`) * gap, i = 0; x < half; x += gap, i++) {
        const j = random(`${seed}${r}-${i}`);
        line += `M${F(x)},${F(y + j * 16)}q${F(70 * k)},${F(-9 * k)} ${F((130 + j * 90) * k)},0`;
        if (j > 0.62) stone += `M${F(x + gap * 0.55)},${F(y + 14 * k)}a${F(20 * k)},${F(11 * k)} 0 1 1 ${F(40 * k)},0Z`;
        if (j < 0.3) shine += `M${F(x + gap * 0.4)},${F(y + 26 * k)}a${F(78 * k)},${F(9 * k)} 0 1 0 ${F(156 * k)},0a${F(78 * k)},${F(9 * k)} 0 1 0 ${F(-156 * k)},0Z`;
      }
    });
    return {line, stone, shine};
  }, [half, seed]);
  return (
    <g>
      <path d={shine} fill={color} opacity={0.13} />
      <path d={line} stroke={color} strokeWidth={7} strokeLinecap="round" fill="none" opacity={0.42} />
      <path d={stone} fill={color} opacity={0.5} />
    </g>
  );
};

/* ------------------------------------------------------------------ primer plano */

const AGAVE = [-4, 4, -3, 3, -2, 2, -1, 1, 0];

/** Siluetas pegadas a la lente, abajo del cuadro. `y` = por donde se apoyan. */
export const FrontBody: React.FC<{l: FrontLayer; seed: string}> = ({l, seed}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {b, rest} = useBeat();
  const t = frame / fps;
  const n = l.count ?? {gente: 5, plantas: 4, piedras: 6, barandal: 1}[l.kind];
  const fill = l.color ?? '#0d0a20';
  const rim = l.rim ?? '#6f69c9';
  const step = l.w / n;
  // el centro queda libre para el sujeto
  const spots = Array.from({length: n}, (_, i) => ({i, x: -l.w / 2 + (i + 0.5 + (random(`${seed}x${i}`) - 0.5) * 0.35) * step, k: 0.85 + random(`${seed}k${i}`) * 0.35}));
  // cada figura se dibuja dos veces: primero su filo de luz y encima el relleno, para que no se vean líneas adentro
  const both = (key: number, transform: string, shape: React.ReactNode) => (
    <g key={key} transform={transform} strokeLinejoin="round">
      <g fill={rim} stroke={rim} strokeWidth={9} opacity={l.kind === 'plantas' ? 0.55 : 0.7}>
        {shape}
      </g>
      <g fill={fill}>{shape}</g>
    </g>
  );
  return (
    <svg width={2} height={2} style={{position: 'absolute', overflow: 'visible'}}>
      {l.kind === 'barandal' &&
        both(0, '', (
          <>
            {Array.from({length: Math.ceil(l.w / 150) + 1}, (_, i) => (
              <path key={i} d={`M${-l.w / 2 + i * 150 - 11},-150h22v900h-22Z`} />
            ))}
            <path d={`M${-l.w / 2 - 40},-176h${l.w + 80}v34h${-l.w - 80}Z`} />
          </>
        ))}
      {spots.map(({i, x, k}) => {
        if (l.kind === 'gente') {
          const bob = l.beat && !rest ? Math.cos(b * Math.PI * 2 + i * 0.15) * 11 : Math.sin(t * 1.3 + i * 2) * 4;
          const s = i % 2 ? 1 : -1;
          return both(i, `translate(${F(x)},${F(bob)}) scale(${F(k * 1.25)}) rotate(${F(Math.sin(t * 0.9 + i) * 2)})`, (
            <>
              {l.arms && i % 2 === 0 && (
                <>
                  <path d={`M${s * 96},70C${s * 190},40 ${s * 178},-70 ${s * 168},-190L${s * 122},-186C${s * 132},-80 ${s * 128},-20 ${s * 70},20Z`} />
                  <circle cx={s * 144} cy={-204} r={31} />
                </>
              )}
              <path d="M-170,700V130C-170,50 -110,20 -52,6L-48,-24H48L52,6C110,20 170,50 170,130V700Z" />
              {i % 3 === 1 ? (
                <path d="M0,-226C84,-230 116,-168 112,-100C110,-40 122,10 112,54C70,72 -70,72 -112,54C-122,10 -110,-40 -112,-100C-116,-168 -84,-230 0,-226Z" />
              ) : (
                <path d="M0,-214C66,-214 98,-168 98,-108C98,-44 58,0 0,0C-58,0 -98,-44 -98,-108C-98,-168 -66,-214 0,-214ZM-98,-112a17,24 0 1 0 0,1ZM98,-112a17,24 0 1 1 0,1Z" />
              )}
              {i % 3 === 2 && <circle cy={-232} r={44} />}
            </>
          ));
        }
        if (l.kind === 'plantas')
          return both(i, `translate(${F(x)},60) scale(${F(k)})`, AGAVE.map((a) => {
            const len = 330 * (1 - 0.012 * a * a);
            return <path key={a} d={`M-20,0Q${F(-27 + a * 7)},${F(-len * 0.5)} 0,${F(-len)}Q${F(27 + a * 7)},${F(-len * 0.5)} 20,0Z`} transform={`rotate(${F(a * 19 + Math.sin(t * 1.1 + i + a) * 1.6)})`} />;
          }));
        if (l.kind === 'piedras') {
          const h = 60 + random(`${seed}h${i}`) * 110;
          return both(i, `translate(${F(x)},60) scale(${F(i % 2 ? k : -k)},${F(k)})`, <path d={`M-150,400V30L-118,${F(-h * 0.55)}L-52,${F(-h)}L34,${F(-h * 0.9)}L104,${F(-h * 0.4)}L146,40V400Z`} />);
        }
        return null;
      })}
    </svg>
  );
};

/* ------------------------------------------------------------------ luz de escena */

const num = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));

/**
 * Luz de toda la escena, sobre el dibujo y debajo del subtítulo: apaga el cuadro y deja un foco en lo que importa.
 * `place` pasa un punto del lienzo a la pantalla con la cámara de ese cuadro.
 */
export const SceneLight: React.FC<{keys: LightKey[]; t: number; place: (at: LightKey['at']) => {x: number; y: number; k: number}; fade?: number}> = ({keys, t, place, fade = 1}) => {
  const ks = [...keys].sort((a, b) => a.t - b.t);
  let i = 0;
  while (i < ks.length - 1 && t >= ks[i + 1].t) i++;
  const a = ks[Math.max(0, i - 1)];
  const b = ks[i];
  // cada clave tarda `dur` en llegar, contando desde su segundo
  const p = i === 0 ? 1 : interpolate(t - b.t, [0, Math.max(0.001, b.dur ?? 0.5)], [0, 1], {...clamp, easing: Easing.inOut(Easing.sin)});
  const mixN = (x: number, y: number) => x + (y - x) * p;
  const [A, B] = [place(a.at), place(b.at)];
  const x = mixN(A.x, B.x);
  const y = mixN(A.y, B.y);
  const r = mixN((a.r ?? 520) * A.k, (b.r ?? 520) * B.k);
  const dark = mixN(a.dark ?? 0, b.dark ?? 0) * fade;
  const flick = b.flicker ? 1 + Math.sin(t * 11) * 0.03 + Math.sin(t * 17.3) * 0.02 : 1;
  const [ca, cb] = [num(a.color ?? '#ffcf8a'), num(b.color ?? '#ffcf8a')];
  const color = ca.map((v, j) => Math.round(mixN(v, cb[j]))).join(',');
  const glow = mixN(a.color ? (a.glow ?? 0.17) : 0, b.color ? (b.glow ?? 0.17) : 0) * fade;
  if (dark <= 0.005 && glow <= 0.005) return null;
  const R = r * flick;
  return (
    <AbsoluteFill style={{zIndex: 900, pointerEvents: 'none'}}>
      <AbsoluteFill style={{background: `radial-gradient(circle ${F(R * 1.7)}px at ${F(x)}px ${F(y)}px, rgba(7,5,18,0) 42%, rgba(7,5,18,${(dark * 0.62).toFixed(3)}) 72%, rgba(7,5,18,${dark.toFixed(3)}) 100%)`}} />
      {glow > 0.005 && <AbsoluteFill style={{mixBlendMode: 'screen', background: `radial-gradient(circle ${F(R)}px at ${F(x)}px ${F(y)}px, rgba(${color},${glow.toFixed(3)}), rgba(${color},0))`}} />}
    </AbsoluteFill>
  );
};
