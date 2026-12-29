import React, {useMemo} from 'react';
import {Easing, interpolate, random, useCurrentFrame, useVideoConfig} from 'remotion';
import type {FlowerLayer, PropLayer, RootsLayer} from '../types';
import {clamp} from '../lib/anim';
import {keyed, layerXY} from '../lib/camera';
import {limb, mix, painter} from '../lib/reparto';
import {fonts, noche} from '../theme';

/* Flor de nochebuena (cuetlaxóchitl) y utilería de noche: maceta, ventana, mesa del fraile, campo, pueblo. */

const full: React.CSSProperties = {position: 'absolute', left: 0, top: 0, overflow: 'visible', pointerEvents: 'none'};
const useT = () => useCurrentFrame() / useVideoConfig().fps;
const inner = (html: string) => ({dangerouslySetInnerHTML: {__html: html}});

type Paint = ReturnType<typeof painter>;
const f1 = (n: number) => n.toFixed(1);

/** Hoja o bráctea que nace en 0,0 y apunta hacia arriba. */
const leafPath = (L: number, W: number, tooth = 0) =>
  `M0,0C${f1(-W * 0.28)},${f1(-L * 0.1)} ${f1(-W * 0.62)},${f1(-L * 0.26)} ${f1(-W * (0.52 + tooth))},${f1(-L * 0.46)}C${f1(-W * 0.42)},${f1(-L * 0.6)} ${f1(-W * 0.2)},${f1(-L * 0.8)} 0,${f1(-L)}` +
  `C${f1(W * 0.2)},${f1(-L * 0.8)} ${f1(W * 0.42)},${f1(-L * 0.6)} ${f1(W * (0.52 + tooth))},${f1(-L * 0.46)}C${f1(W * 0.62)},${f1(-L * 0.26)} ${f1(W * 0.28)},${f1(-L * 0.1)} 0,0Z`;
const leaf = (p: Paint, L: number, W: number, c: string, vein: string, tooth = 0) =>
  p(leafPath(L, W, tooth), c, {
    step: 11,
    k: 0.85,
    inside:
      `<path d="M0,0V${f1(-L * 0.94)}" stroke="${vein}" stroke-width="${f1(L * 0.022)}"/>` +
      [0.2, 0.36, 0.52, 0.68]
        .map((v) => `<path d="M0,${f1(-L * v)}Q${f1(-W * 0.24)},${f1(-L * (v + 0.05))} ${f1(-W * 0.5)},${f1(-L * (v + 0.17))}M0,${f1(-L * v)}Q${f1(W * 0.24)},${f1(-L * (v + 0.05))} ${f1(W * 0.5)},${f1(-L * (v + 0.17))}" stroke="${vein}" stroke-width="${f1(L * 0.012)}" fill="none"/>`)
        .join(''),
  });

/** n, ángulo inicial, largo, ancho, capa */
const RINGS = [
  {n: 7, a0: 26, L: 1.02, W: 0.4, kind: 'verde'},
  {n: 7, a0: 0, L: 0.96, W: 0.42, kind: 'roja'},
  {n: 6, a0: 24, L: 0.64, W: 0.32, kind: 'roja'},
] as const;
const TONES = {
  roja: [['#d92b4c', '#8f1231'], ['#ee4460', '#a81a3c']],
  cuero: [['#a8693a', '#6b3a1c'], ['#c08350', '#7a4526']],
} as const;

export const Flower: React.FC<{l: FlowerLayer; seed: string}> = ({l, seed}) => {
  const t = useT();
  const R = l.size / 2;
  const id = `fl${seed}`.replace(/[^\w-]/g, '');
  const shape = l.id ?? id;
  const leaves = useMemo(() => {
    const p = painter(id);
    const tone = TONES[l.tone ?? 'roja'];
    let i = 0;
    return RINGS.flatMap((r, ring) =>
      Array.from({length: r.n}, (_, k) => {
        const j = random(`${shape}${ring}-${k}`) - 0.5;
        const [c, v] = tone[ring === 2 ? 1 : 0];
        const L = R * r.L * (1 + j * 0.12);
        const W = R * r.W;
        const green = leaf(p, L, W, ring === 2 ? '#4aa36a' : '#2f8a5c', ring === 2 ? '#2a7348' : '#1b5e40', ring === 0 ? 0.08 : 0);
        return {i: i++, ring, L, W, a: r.a0 + (360 / r.n) * k + j * 9, green, red: r.kind === 'roja' ? leaf(p, L, W, c, v) : ''};
      }),
    );
  }, [id, shape, R, l.tone]);
  const buds = useMemo(() => {
    const r = R * 0.062;
    return [[0, 0], ...Array.from({length: 6}, (_, k) => [Math.cos(k * 1.047 + 0.3) * 2.05, Math.sin(k * 1.047 + 0.3) * 2.05]), [3.3, -2.1], [-3.1, 2.5], [-2.9, -2.6], [2.9, 2.7]].map(([x, y], k) => ({
      x: x * r,
      y: y * r,
      k,
      html:
        `<circle r="${f1(r)}" fill="${k > 6 ? '#86ad48' : '#a9c456'}" stroke="#3f6b35" stroke-width="2"/><path d="M${f1(-r * 0.7)},${f1(-r * 0.35)}A${f1(r * 0.8)},${f1(r * 0.8)} 0 0 1 ${f1(r * 0.1)},${f1(-r * 0.78)}" fill="none" stroke="#e3efa0" stroke-width="${f1(r * 0.13)}" stroke-linecap="round" opacity="0.8"/>` +
        `<g transform="rotate(${f1((Math.atan2(y, x) * 180) / Math.PI + (k ? 0 : 60))}) translate(${f1(r * 0.84)},0) scale(1.35)"><path d="M${f1(-r * 0.12)},${f1(-r * 0.62)}C${f1(r * 0.6)},${f1(-r * 0.6)} ${f1(r * 0.6)},${f1(r * 0.6)} ${f1(-r * 0.12)},${f1(r * 0.62)}C${f1(r * 0.12)},${f1(r * 0.2)} ${f1(r * 0.12)},${f1(-r * 0.2)} ${f1(-r * 0.12)},${f1(-r * 0.62)}Z" fill="#ffd23f" stroke="#a8691a" stroke-width="1.6"/></g>` +
        `<circle r="${f1(r * 0.36)}" fill="#7d1f33"/>`,
      open: Array.from({length: 6}, (_, q) => {
        const a = q * 1.047 + k * 0.7;
        const [c, n] = [Math.cos(a), Math.sin(a)];
        return `<path d="M${f1(c * r * 0.1)},${f1(n * r * 0.1)}L${f1(c * r * 0.62)},${f1(n * r * 0.62)}" stroke="#d3203f" stroke-width="${f1(r * 0.15)}" stroke-linecap="round"/><circle cx="${f1(c * r * 0.68)}" cy="${f1(n * r * 0.68)}" r="${f1(r * 0.15)}" fill="#ffe680"/>`;
      }).join(''),
    }));
  }, [R]);
  // vaivén continuo entre escenas: un número entero de vueltas en todo el video
  const total = l.clock?.[1] ?? 45;
  const w = (2 * Math.PI * Math.max(1, Math.round(total / 3.75))) / total;
  const green = keyed(l.green, t, 0);
  const spread = keyed(l.spread, t, 0);
  const wilt = keyed(l.wilt, t, 0);
  const center = keyed(l.center, t, 0);
  const beat = Math.max(0, ...(l.pulse ?? []).map((k) => interpolate(t, [k, k + 0.16, k + 0.8], [0, 1, 0], clamp)));
  const S = (l.scale ? keyed(l.scale, t, 1) : 1) * (1 + beat * 0.05);
  return (
    <svg width={1080} height={1920} style={{...full, zIndex: l.z}}>
      <defs>
        <radialGradient id={`${id}-h`}>
          <stop offset="0.35" stopColor={l.halo ?? noche.cempasuchil} stopOpacity="0.55" />
          <stop offset="1" stopColor={l.halo ?? noche.cempasuchil} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-o`}>
          <stop offset="0.35" stopColor={noche.cempasuchil} stopOpacity="0.55" />
          <stop offset="1" stopColor={noche.cempasuchil} stopOpacity="0" />
        </radialGradient>
      </defs>
      <g transform={`translate(${layerXY(l, t).join()}) scale(${S})`}>
        <circle r={R * 1.75} fill={`url(#${id}-h)`} opacity={(l.halo === 'none' ? 0 : 0.42 + beat * 0.3 + 0.04 * Math.sin(w * ((l.clock?.[0] ?? 0) + t))) * (1 - wilt)} />
        <g style={wilt > 0 ? {filter: `brightness(${1 - 0.42 * wilt}) saturate(${1 - 0.45 * wilt})`} : undefined}>
        {leaves.map(({i, ring, L, W, a, green: g, red}) => {
          const sway = Math.sin(w * (l.clock?.[0] ?? 0) + w * t + i * 1.7) * 1.6;
          // al marchitarse, cada hoja cuelga hacia abajo
          const norm = ((a + 540) % 360) - 180;
          const down = (norm >= 0 ? 168 - ring * 16 - (i % 3) * 14 : -168 + ring * 16 + (i % 3) * 14) - norm;
          const rot = a + sway * (1 - wilt) + down * wilt * 0.78;
          // el verde y el rojo se reparten hoja por hoja
          const n = ring === 0 ? 0 : (i - 7) / 13;
          const gk = red ? Math.min(1, Math.max(0, green * 1.7 - n * 0.7)) : 1;
          const flip = red && gk > 0 && gk < 1 ? Math.sin(gk * Math.PI) : 0;
          const off = ring === 0 ? 0 : spread * R * (ring === 1 ? 0.42 : 0.34);
          return (
            <g key={i} transform={`rotate(${rot.toFixed(2)}) translate(0,${(-off - R * 0.03).toFixed(1)}) scale(${(1 - flip * 0.25 - wilt * 0.24).toFixed(3)},${(1 + flip * 0.07 - wilt * 0.1).toFixed(3)})`}>
              {gk > 0 && <g {...inner(g)} />}
              {/* el color avanza por la hoja, sin mezclar verde con rojo */}
              {red && gk < 1 && (
                <g clipPath={gk > 0 ? `url(#${id}-c${i})` : undefined}>
                  {gk > 0 && (
                    <clipPath id={`${id}-c${i}`}>
                      <ellipse rx={W * 1.3} ry={L * 1.06 * (1 - gk)} />
                    </clipPath>
                  )}
                  <g {...inner(red)} />
                </g>
              )}
            </g>
          );
        })}
        </g>
        <g transform={`scale(${1 + center * 0.35 + spread * 0.25})`}>
          {center + spread > 0 && <circle r={R * 0.42} fill={`url(#${id}-o)`} opacity={Math.min(1, center + spread) * (0.95 + 0.05 * Math.sin(t * 5))} />}
          {buds.map((b) => {
            const o = Math.min(1, Math.max(0, center * 1.8 - (b.k / buds.length) * 0.8));
            return (
              <g key={b.k} transform={`translate(${b.x.toFixed(1)},${b.y.toFixed(1)}) scale(${(1 + o * 0.12 * Math.sin(t * 4 + b.k)).toFixed(3)})`}>
                <g {...inner(b.html)} />
                <g transform={`scale(${0.5 + 0.6 * o})`} {...inner(b.open)} />
              </g>
            );
          })}
        </g>
      </g>
    </svg>
  );
};

/* ------------------------------------------------------------------ utilería */

const miniFlower = (p: Paint, x: number, y: number, r: number, k: number, red: boolean) => {
  let z = `<g transform="translate(${f1(x)},${f1(y)}) scale(1,0.82) rotate(${f1(k * 23)})">`;
  for (let i = 0; i < 6; i++) z += `<g transform="rotate(${i * 60 + 30})">${p(leafPath(r * 1.05, r * 0.5), '#256f4c', {ht: false})}</g>`;
  for (let i = 0; i < 6; i++) z += `<g transform="rotate(${i * 60})">${p(leafPath(r, r * 0.52), red ? (i % 2 ? '#d92b4c' : '#ee4460') : i % 2 ? '#2f8a5c' : '#43a068', {ht: false})}</g>`;
  return `${z}<circle r="${f1(r * 0.14)}" fill="#ffd23f"/></g>`;
};

export const Prop: React.FC<{l: PropLayer; seed: string}> = ({l, seed}) => {
  const t = useT();
  const id = `pr${seed}`.replace(/[^\w-]/g, '');
  const {x, y} = l;
  const html = useMemo(() => {
    const p = painter(id, l.light, l.glow);
    switch (l.kind) {
      case 'maceta':
        return (
          [[-46, -250, -120], [0, -270, 0], [52, -240, 110]].map(([a, h, b]) => p(limb([[a * 0.5, 0], [a * 1.3, h * 0.5], [b, h]], 17, 12), '#2f7a4e', {ht: false})).join('') +
          [[-70, -70, -58], [76, -80, 56], [-30, -46, -20], [36, -40, 24]].map(([a, b, r]) => `<g transform="translate(${a},${b}) rotate(${r})">${leaf(p, 130, 66, '#2f8a5c', '#1b5e40', 0.08)}</g>`).join('') +
          p('M-138,6H138L104,218Q0,238 -104,218Z', '#b5532f', {inside: '<path d="M-150,92H150" stroke="#ffc04d" stroke-width="12" stroke-dasharray="16 14"/><path d="M-150,122H150" stroke="#f3e6cc" stroke-width="6"/>'}) +
          p('M-156,-26H156V30H-156Z', '#cf6a3d')
        );
      case 'tallo':
        return (
          p(limb([[0, 0], [-14, -230], [0, -520]], 22, 13), '#2f7a4e', {ht: false}) +
          [[-8, -120, -62], [-8, -170, 58], [-10, -270, -52], [-6, -310, 50]].map(([a, b, r]) => `<g transform="translate(${a},${b}) rotate(${r})">${leaf(p, 150, 74, '#2f8a5c', '#1b5e40', 0.08)}</g>`).join('')
        );
      case 'arbusto': {
        const S: Array<[number, number, number, number]> = [[0, 0, 0, -560], [-10, 0, -330, -470], [10, 0, 345, -430], [-8, -60, -210, -300], [8, -80, 215, -270]];
        return (
          p('M-190,34Q-150,-26 -60,-30Q20,-44 90,-26Q160,-18 196,34Z', '#3a2647') +
          S.map(([a, b, c, d]) => p(limb([[a, b], [a + (c - a) * 0.25, b + (d - b) * 0.6], [c, d]], 30, 13), '#6b4a34', {ht: false})).join('') +
          S.flatMap(([, , c, d], i) => [-1, 1].map((s) => `<g transform="translate(${f1(c * 0.72)},${f1(d * 0.7 + s * 14)}) rotate(${s * (60 + i * 7)})">${leaf(p, 150, 74, i % 2 ? '#2f8a5c' : '#287a50', '#1b5e40', 0.08)}</g>`)).join('') +
          miniFlower(p, -330, -486, 104, 1, true) + miniFlower(p, 345, -446, 96, 2, true) + miniFlower(p, -212, -300, 74, 3, true) + miniFlower(p, 218, -272, 70, 4, true)
        );
      }
      case 'ventana': {
        // pared con hueco: por la ventana se ve la noche
        const wall = 'M-900,-1400H900V1400H-900ZM-400,-420V420H400V-420Z';
        return (
          `<path d="${wall}" fill="#33204f" fill-rule="evenodd"/><path d="M-900,470H900V1400H-900Z" fill="#241640"/>` +
          Array.from({length: 13}, (_, i) => `<path d="M${-840 + i * 140},-1400V-460M${-840 + i * 140},440V470" stroke="#3d2860" stroke-width="5"/>`).join('') +
          p('M-440,-460H440V-404H-440Z', '#8a5a3c') + p('M-440,-460H-396V440H-440Z', '#7a4d33') + p('M396,-460H440V440H396Z', '#7a4d33') +
          `<path d="M0,-404V420M-396,-20H396" stroke="#7a4d33" stroke-width="18"/>` + p('M-480,410H480V462H-480Z', '#9a6844')
        );
      }
      case 'mesa': {
        // `span` alarga la mesa en una sola pieza; las patas se repiten cada 870 px
        const [a, b] = l.span ?? [-900, 900];
        const every = (from: number, gap: number) => Array.from({length: 12}, (_, i) => from + (i - 6) * gap).filter((x) => x > a + 60 && x < b - 60);
        const legs = [...every(-390, 870), ...(l.span ? [] : [390])].filter((x) => l.span || Math.abs(x) === 390);
        return p(`M${a},0H${b}V46H${a}Z`, '#8a5a3c', {step: 14}) +
          // pared bajo la mesa, zoclo y piso de duela donde se apoyan las patas y la gente
          `<path d="M${a},46H${b}V400H${a}Z" fill="#2a1836"/><path d="M${a},46H${b}V92H${a}Z" fill="#160c22" opacity="0.5"/><path d="M${a},376H${b}V402H${a}Z" fill="#4a2f58"/>` +
          `<path d="M${a},400H${b}V1400H${a}Z" fill="#3d2747"/><path d="M${a},402H${b}" stroke="#6b4a7a" stroke-width="5"/>` +
          `<path d="M${a},470H${b}M${a},566H${b}M${a},690H${b}" stroke="#2c1a38" stroke-width="5"/><path d="${every(40, 565).map((x) => `M${x},402V470M${x + 290},470V566M${x + 50},566V690`).join('')}" stroke="#2c1a38" stroke-width="4"/>` +
          legs.map((x) => `<ellipse cx="${x}" cy="440" rx="66" ry="11" fill="#000" opacity="0.4"/>` + p(`M${x - 30},46H${x + 30}V440H${x - 30}Z`, '#5c3a2c')).join('');
      }
      case 'celda': {
        // cuarto de convento de noche: muro encalado con piedras a la vista, vigas y ventana en arco; x/y = centro del vano
        const arco = 'M-112,150V-40A112,112 0 0 1 112,-40V150Z';
        const piedra = (a: number, b: number, w: number, h: number) => `<rect x="${a}" y="${b}" width="${w}" height="${h}" rx="12" fill="#4a3040" stroke="#5d3e4e" stroke-width="4"/>`;
        return (
          '<path d="M-2400,-1500H2600V1500H-2400Z" fill="#3a2430"/><path d="M-2400,-1500H2600V-606H-2400Z" fill="#2c1a26"/>' +
          Array.from({length: 19}, (_, i) => p(`M${-1500 + i * 230},-830h76v190h-76Z`, '#5a3a2c')).join('') + p('M-2400,-660H2600V-606H-2400Z', '#6b4632', {step: 16}) +
          [[-640, -250, 120, 50], [-560, -190, 90, 46], [330, 60, 110, 48], [250, 118, 130, 48], [560, -280, 120, 50], [660, -222, 90, 46], [1010, -40, 120, 50], [1080, 18, 96, 46], [1690, -270, 120, 50], [1780, -212, 90, 46], [900, -330, 110, 48], [820, -272, 90, 46], [1740, 90, 120, 50], [-900, 120, 120, 50], [-820, 180, 90, 46]].map(([a, b, w, h]) => piedra(a, b, w, h)).join('') +
          p('M-150,190V-40A150,150 0 0 1 150,-40V190Z', '#5d3e4e', {ht: false}) + `<clipPath id="${id}-arco"><path d="${arco}"/></clipPath><g clip-path="url(#${id}-arco)"><path d="M-130,-170H130V170H-130Z" fill="#1d2058"/><path d="M-130,40H130V170H-130Z" fill="#3a2a72"/>` +
          [[-70, -90, 4], [-20, -40, 3], [60, 10, 4], [-86, 6, 3], [18, -118, 3], [84, -60, 3]].map(([a, b, r]) => `<circle cx="${a}" cy="${b}" r="${r}" fill="#fff3d6"/>`).join('') +
          '<path d="M-130,170V96L-60,60L10,104L70,74L130,110V170Z" fill="#241640"/></g>' +
          `<path d="${arco}" fill="none" stroke="#1a0f22" stroke-width="7"/><path d="M0,-150V150M-112,20H112" stroke="#4a2f22" stroke-width="13"/>` + p('M-176,150H176V190H-176Z', '#7a5240', {ht: false})
        );
      }
      case 'libro':
        // libro abierto de pie sobre un atril, de frente
        return (
          p('M-250,-300Q-125,-332 0,-300Q125,-332 250,-300V20Q125,-12 0,20Q-125,-12 -250,20Z', '#efdfbd', {dots: '#b08a5a', k: 0.6}) +
          '<path d="M0,-300V20" stroke="#a8814f" stroke-width="5"/>' +
          Array.from({length: 9}, (_, i) => `<path d="M-220,${-262 + i * 29}Q-122,${-282 + i * 29} ${-28 - (i === 8 ? 90 : (i * 37) % 30)},${-264 + i * 29}" stroke="#4a3426" stroke-width="7" fill="none" stroke-linecap="round" stroke-dasharray="${34 + ((i * 13) % 22)} 9 ${18 + ((i * 7) % 17)} 10" opacity="0.8"/>`).join('')
        );
      case 'hoja':
        // hoja roja suelta, tomada por el tallo: sirve para traerla en la mano
        return p(limb([[0, 22], [3, 0], [0, -26]], 10, 8), '#2f7a4e', {ht: false}) + `<g transform="translate(0,-20)">${leaf(p, 190, 96, '#e23a56', '#8f1f38', 0.08)}</g>`;
      case 'florecita':
        return p(limb([[0, 60], [-6, 10], [0, -60]], 11, 8), '#2f7a4e', {ht: false}) + miniFlower(p, 0, -96, 84, 1, true);
      case 'vela':
        return p('M-26,0V-128Q0,-138 26,-128V0Z', '#f3e6cc', {step: 9, dots: '#c7a98a'}) + p('M-58,-6H58L44,22H-44Z', '#b5763a') + '<path d="M0,-130V-150" stroke="#2a1836" stroke-width="5"/>';
      case 'iglesia':
        return (
          p('M-190,0V-190H190V0Z', '#46318a') + p('M-190,-186Q0,-290 190,-186Z', '#5a43a0') + p('M-250,0V-330H-130V0Z', '#523a9a') + p('M-262,-326L-190,-430L-118,-326Z', '#c8324f') +
          '<path d="M-190,-430V-486M-210,-466H-170" stroke="#ffc04d" stroke-width="8"/>' +
          p('M-214,-300V-250Q-190,-226 -166,-250V-300Q-190,-326 -214,-300Z', '#ffb84d', {ht: false}) +
          p('M-46,0V-92Q0,-140 46,-92V0Z', '#ffb84d', {ht: false}) + p('M96,-70V-118Q118,-140 140,-118V-70Z', '#ffb84d', {ht: false})
        );
      default:
        return '';
    }
  }, [id, l.kind, l.light, l.glow, l.span]);

  if (l.kind === 'campo') return <Field l={l} id={id} t={t} />;
  return (
    <svg width={1080} height={1920} style={{...full, zIndex: l.z}}>
      <g transform={`translate(${x},${y}) scale(${l.scale ?? 1})`}>
        {/* `luz` = el resplandor de la vela en la pared; va detrás de la gente para no lavarle la cara */}
        {(l.kind === 'luz' || l.kind === 'vela') && (
          <>
            <defs>
              <radialGradient id={`${id}-v`}>
                <stop offset="0" stopColor="#ffd27a" stopOpacity="0.75" />
                <stop offset="1" stopColor="#ff9a3a" stopOpacity="0" />
              </radialGradient>
            </defs>
            {l.kind === 'luz' ? (
              <circle cy={-185} r={560 + Math.sin(t * 11) * 9 + Math.sin(t * 6.3) * 12} fill={`url(#${id}-v)`} opacity={0.72} />
            ) : (
              <>
                <circle cy={-185} r={120 + Math.sin(t * 11) * 5} fill={`url(#${id}-v)`} opacity={0.6} />
                <ellipse cy={26} rx={250 + Math.sin(t * 6.3) * 8} ry={20} fill={`url(#${id}-v)`} opacity={0.9} />
              </>
            )}
          </>
        )}
        <g {...inner(html)} />
        {l.kind === 'vela' && (
          <g transform={`translate(0,-148) scale(${1 + Math.sin(t * 13) * 0.05},${1 + Math.sin(t * 9) * 0.08}) skewX(${Math.sin(t * 7) * 5})`}>
            <path d="M0,4C-30,-14 -22,-46 0,-84C22,-46 30,-14 0,4Z" fill="#ffae35" />
            <path d="M0,0C-14,-10 -11,-30 0,-48C11,-30 14,-10 0,0Z" fill="#fff3c4" />
          </g>
        )}
        {l.kind === 'libro' && <Sketch t={t - (l.drawAt ?? 0)} tint={l.tintAt === undefined ? 0 : interpolate(t, [l.tintAt, l.tintAt + 0.9], [0, 1], clamp)} />}
        {l.kind === 'ventana' && <Lights t={t} />}
        {/* `destello` = el color de esas luces sobre lo que está delante; misma x/y que la ventana y `z` mayor que la flor */}
        {l.kind === 'destello' && <Lights t={t} spill />}
        {l.kind === 'iglesia' && <circle cx={0} cy={-60} r={260} fill="#ffb84d" opacity={0.07 + 0.015 * Math.sin(t * 3)} />}
      </g>
    </svg>
  );
};

/** Dibujo a tinta que se traza en la página y luego se colorea. */
const Sketch: React.FC<{t: number; tint: number}> = ({t, tint}) => (
  <g transform="translate(126,-168) scale(0.92)">
    <path d="M0,20C4,70 -6,110 2,158" stroke="#4a3426" strokeWidth={7} fill="none" strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - interpolate(t, [0, 0.5], [0, 1], clamp)} />
    {Array.from({length: 8}, (_, i) => {
      const k = interpolate(t, [0.3 + i * 0.18, 0.75 + i * 0.18], [0, 1], clamp);
      return k <= 0 ? null : (
        <g key={i} transform={`rotate(${i * 45})`}>
          <path d={leafPath(96, 48)} fill="#d92b4c" opacity={Math.min(1, Math.max(0, tint * 2 - i / 8))} />
          <path d={leafPath(96, 48)} fill="none" stroke="#4a3426" strokeWidth={5} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - k} />
          <path d="M0,-12V-74" stroke="#4a3426" strokeWidth={3} opacity={k} />
        </g>
      );
    })}
    <circle r={13} fill="#ffd23f" stroke="#4a3426" strokeWidth={4} opacity={interpolate(t, [1.6, 1.9], [0, 1], clamp)} />
  </g>
);

/** Serie de luces alrededor de la ventana. */
const Lights: React.FC<{t: number; spill?: boolean}> = ({t, spill}) => {
  const pts = Array.from({length: 15}, (_, i) => {
    const u = i / 14;
    return [-440 + 880 * u, -452 + Math.sin(u * Math.PI * 3) ** 2 * 62] as const;
  });
  return (
    <g>
      <defs>
        {['#ff5470', '#ffb02e'].map((c, i) => (
          <radialGradient key={c} id={`foco${i}${spill ? 's' : ''}`}>
            <stop offset="0" stopColor={c} stopOpacity="0.95" />
            <stop offset="0.35" stopColor={c} stopOpacity="0.4" />
            <stop offset="1" stopColor={c} stopOpacity="0" />
          </radialGradient>
        ))}
      </defs>
      {!spill && <path d={`M${pts.map((q) => `${f1(q[0])},${f1(q[1])}`).join('L')}`} fill="none" stroke="#1d3b34" strokeWidth={6} strokeLinejoin="round" />}
      {pts.map(([x, y], i) => {
        const on = 0.55 + 0.45 * Math.sin(t * 2.6 + i * 2.1);
        const c = i % 2 ? '#ffb02e' : '#ff5470';
        return (
          <g key={i} transform={`translate(${x},${y + 16})`}>
            <circle cy={spill ? 26 : 0} r={spill ? 125 : 105} fill={`url(#foco${i % 2}${spill ? 's' : ''})`} opacity={(spill ? 0.42 : 0.5) * on} />
            {!spill && <ellipse rx={10} ry={14} fill={mix(c, '#ffffff', 0.35 * on)} stroke="#1a0f3a" strokeWidth={2.5} />}
          </g>
        );
      })}
    </g>
  );
};

/** Campo de nochebuenas: verdes que se pintan de rojo en una ola que sale del centro. */
const Field: React.FC<{l: PropLayer; id: string; t: number}> = ({l, id, t}) => {
  const items = useMemo(() => {
    const p = painter(id);
    const out: Array<{x: number; y: number; r: number; g: string; d: string}> = [];
    for (let row = 0; row < 5; row++) {
      const r = 58 + row * 25;
      const step = r * 1.95;
      for (let x = -540 - step + (row % 2) * step * 0.5, k = 0; x < 640 + step; x += step, k++) {
        const y = row * 92 + row * row * 14 + (random(`${id}${row}${k}`) - 0.5) * 22;
        const n = row * 31 + k;
        out.push({x, y, r, g: miniFlower(p, 0, 0, r, n, false), d: miniFlower(p, 0, 0, r, n, true)});
      }
    }
    return out;
  }, [id]);
  const red = keyed(l.red, t, 0);
  return (
    <svg width={1080} height={1920} style={{...full, zIndex: l.z}}>
      <g transform={`translate(${l.x},${l.y})`}>
        <path d="M-1400,-30Q0,-64 1400,-30V1400H-1400Z" fill="#17122e" />
        {items.map((f, i) => {
          const dist = Math.hypot(f.x, f.y - 60) / 820;
          const k = Math.min(1, Math.max(0, (red * 1.9 - dist) / 0.45));
          const pop = Math.sin(k * Math.PI) * 0.22;
          return (
            <g key={i} transform={`translate(${f.x.toFixed(1)},${f.y.toFixed(1)}) rotate(${(Math.sin(t * 1.4 + f.x * 0.01) * 2.4).toFixed(2)}) scale(${(1 + pop).toFixed(3)})`}>
              {k < 1 && <g {...inner(f.g)} />}
              {k > 0 && (
                <g clipPath={k < 1 ? `url(#${id}-c${i})` : undefined}>
                  {k < 1 && (
                    <clipPath id={`${id}-c${i}`}>
                      <circle r={f.r * 1.1 * k} />
                    </clipPath>
                  )}
                  <g {...inner(f.d)} />
                </g>
              )}
            </g>
          );
        })}
      </g>
    </svg>
  );
};

/** Palabra que se abre en sus raíces: cada parte con su glosa. */
export const Roots: React.FC<{l: RootsLayer; start: number}> = ({l, start}) => {
  const t = useT();
  const size = l.size ?? 112;
  const n = l.parts.length;
  const open = l.splitAt === undefined ? 0 : interpolate(t, [l.splitAt, l.splitAt + 0.5], [0, 1], {...clamp, easing: Easing.out(Easing.back(1.7))});
  const s0 = start / 30;
  const show = interpolate(t, [s0, s0 + 0.35], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  const [x, y] = layerXY(l, t);
  return (
    <>
    {l.forks?.map((k, i) => {
      const u = interpolate(t, [k.at, k.at + 0.4], [0, 1], clamp);
      return u <= 0 ? null : (
        <svg key={i} width={1080} height={1920} style={{...full, zIndex: 59}}>
          {Array.from({length: Math.floor(u * 10) + 1}, (_, j) => (
            <circle key={j} cx={x + ((k.to[0] - x) * j) / 10} cy={y - size * 0.62 + ((k.to[1] - y + size * 0.62) * j) / 10} r={6} fill={k.color ?? noche.cempasuchil} />
          ))}
        </svg>
      );
    })}
    <div style={{position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) translateY(${(1 - show) * 24}px)`, opacity: show, zIndex: l.z ?? 60, display: 'flex', whiteSpace: 'nowrap', textShadow: '0 4px 18px #0d0a1e, 0 0 44px #0d0a1e'}}>
      {l.parts.map((p, i) => {
        const on = p.at === undefined ? 0 : interpolate(t, [p.at, p.at + 0.3], [0, 1], clamp);
        const gloss = p.glossAt === undefined ? on : interpolate(t, [p.glossAt, p.glossAt + 0.3], [0, 1], clamp);
        const c = mix(noche.hueso, p.color ?? noche.turquesa, on);
        return (
          <div key={i} style={{position: 'relative', textAlign: 'center', opacity: p.until === undefined ? 1 : interpolate(t, [p.until, p.until + 0.3], [1, 0], clamp), transform: `translateX(${(i - (n - 1) / 2) * open * 74}px) translateY(${-Math.sin(on * Math.PI) * 12}px)`}}>
            <div style={{fontFamily: fonts.playfair, fontWeight: 800, fontSize: size, lineHeight: 1.1, color: c}}>{p.text}</div>
            {p.gloss && (
              <div style={{position: 'absolute', left: '50%', top: '100%', transform: 'translateX(-50%)', marginTop: 4, fontFamily: fonts.playfair, fontStyle: 'italic', fontWeight: 600, fontSize: size * 0.46, color: c, opacity: gloss}}>{p.gloss}</div>
            )}
          </div>
        );
      })}
    </div>
    </>
  );
};
