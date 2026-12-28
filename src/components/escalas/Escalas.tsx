import React from 'react';
import {AbsoluteFill, interpolate, random, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import type {EscalasLayer} from '../../types';
import {fonts} from '../../theme';
import {C, COL, type Cues, type LevelProps, NivelAtomos, NivelCelulas, NivelCrestas, NivelMano, NivelMoleculas, NivelYema, Persona, Txt} from './niveles';
import {Arrow, BoilContext, INK, Ink, type P, Pencil, Wash, clamp01, ellipse, smoothstep, sub, toD, wobble} from './trazo';

/** Cada nivel se dibuja dentro de un círculo de papel del anterior; entre niveles la cámara crece S veces. */
const S = 7;
const R = 1200;

interface Nivel {
  papel: string;
  oscuro?: boolean;
  nombre: string;
  /** metros reales que miden los 1080 px del lienzo */
  ancho: number;
  /** barra de escala: largo real en metros y su rótulo */
  barra: [number, string];
  Dibujo: React.FC<LevelProps & {frame: number}>;
}

const NIVELES: Nivel[] = [
  {papel: 'crema', nombre: 'tú y la mesa', ancho: 1.5, barra: [0.3, '30 cm'], Dibujo: Persona},
  {papel: 'claro', nombre: 'tu mano', ancho: 0.27, barra: [0.05, '5 cm'], Dibujo: NivelMano},
  {papel: 'salvia', nombre: 'la yema', ancho: 0.025, barra: [0.005, '5 mm'], Dibujo: NivelYema},
  {papel: 'claro', nombre: 'las crestas de tu huella', ancho: 1.5e-3, barra: [0.5e-3, '0.5 mm'], Dibujo: NivelCrestas},
  {papel: 'cuadros', nombre: 'células de la piel', ancho: 1.2e-4, barra: [3e-5, '0.03 mm'], Dibujo: NivelCelulas},
  {papel: 'cuadros', nombre: 'moléculas', ancho: 3.6e-9, barra: [1e-9, '1 nanómetro'], Dibujo: NivelMoleculas},
  {papel: 'noche', oscuro: true, nombre: 'átomos', ancho: 7.7e-10, barra: [2e-10, '0.2 nanómetros'], Dibujo: NivelAtomos},
];

/** Interpola puntos {t, …} con aceleración y frenado suaves. */
function track<K extends string>(keys: Array<{t: number} & Partial<Record<K, number>>>, t: number, k: K, def: number) {
  const v = (i: number) => keys[i][k] ?? def;
  if (!keys.length) return def;
  if (t <= keys[0].t) return v(0);
  for (let i = 0; i < keys.length - 1; i++) {
    if (t <= keys[i + 1].t) return v(i) + (v(i + 1) - v(i)) * smoothstep((t - keys[i].t) / Math.max(0.001, keys[i + 1].t - keys[i].t));
  }
  return v(keys.length - 1);
}

const aumento = (z: number) => {
  const i = Math.min(NIVELES.length - 2, Math.max(0, Math.floor(z)));
  const l = (k: number) => Math.log(NIVELES[0].ancho / NIVELES[k].ancho);
  return Math.exp(l(i) + (l(i + 1) - l(i)) * (z - i));
};
const fmt = (x: number) => {
  if (x < 1.05) return '×1';
  const mag = 10 ** Math.max(0, Math.floor(Math.log10(x)) - 1);
  const r = Math.round(x / mag) * mag;
  const miles = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ' ');
  return r >= 1e6 ? `×${miles(r / 1e6)} ${Math.round(r / 1e6) === 1 ? 'millón' : 'millones'}` : `×${miles(r)}`;
};

const CIRCULO: P[] = Array.from({length: 150}, (_, i) => {
  const a = (i / 150) * Math.PI * 2;
  const r = R * (1 + (random(`cr${i}`) - 0.5) * 0.02 + Math.sin(a * 5) * 0.008);
  return [C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r];
});
const CIRCULO_D = toD(CIRCULO, true);

export const Escalas: React.FC<{l: EscalasLayer}> = ({l}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const c = l.cues as Cues;
  const z = track(l.zoom, t, 'z', 0);
  // cámara extra: punto que se centra y escala
  const cam = l.cam ?? [];
  const k = track(cam, t, 'k', 1);
  const cx = track(cam, t, 'x', 540);
  const cy = track(cam, t, 'y', 960);
  const mano = {x: Math.sin(t * 0.83) * 5 + Math.sin(t * 2.1) * 2, y: Math.cos(t * 0.67) * 5, r: Math.sin(t * 0.5) * 0.35};
  const boil = Math.floor(frame / 5) % 4;
  // sacudida corta de la cámara en cada rechazo entre átomos
  for (const [tg, amp] of [[c.rechazan, 11], [c.pauli2, 15]]) {
    const q = t - tg;
    if (q > 0 && q < 0.5) mano.y += amp * Math.exp(-q * 8) * Math.sin(q * 55);
  }

  const capas = NIVELES.map((n, i) => {
    const s = S ** (z - i);
    // la lupa se abre al empezar cada acercamiento
    const abre = i === 0 ? 1 : smoothstep(sub(z, i - 1 + 0.015, i - 1 + 0.16));
    if (abre <= 0 || z >= i + 1.0) return null;
    const d = i === 0 ? 1 : sub(z, i - 0.98, i - 0.12);
    // en el viaje de regreso los dibujos ya están hechos
    const hecho = t > c.regreso ? 1 : d;
    return (
      <g key={i} transform={`translate(${C[0]} ${C[1]}) scale(${s}) translate(${-C[0]} ${-C[1]})`}>
        <g transform={i ? `translate(${C[0]} ${C[1]}) scale(${abre}) translate(${-C[0]} ${-C[1]})` : undefined}>
          {i > 0 && (
            <g>
              <path d={CIRCULO_D} transform={`translate(${C[0] + 26} ${C[1] + 44}) scale(1.035) translate(${-C[0]} ${-C[1]})`} fill="#1a1006" opacity={0.28} />
              <path d={CIRCULO_D} transform={`translate(${C[0]} ${C[1]}) rotate(8) scale(1.045) translate(${-C[0]} ${-C[1]})`} fill="#FBF6EA" />
            </g>
          )}
          <clipPath id={`nivel${i}`}>{i ? <path d={CIRCULO_D} /> : <rect x={-200} y={-100} width={1480} height={2120} />}</clipPath>
          <g clipPath={`url(#nivel${i})`}>
            <image href={staticFile(`${l.assets}/papel-${n.papel}.jpg`)} x={C[0] - 1240} y={C[1] - 1240} width={2480} height={2480} />
            <n.Dibujo d={hecho} t={t} c={c} frame={frame} />
            <image href={staticFile(`${l.assets}/diente-${n.oscuro ? 'oscuro' : 'claro'}.png`)} x={C[0] - 1240} y={C[1] - 1240} width={2480} height={2480} opacity={n.oscuro ? 0.25 : 0.6} />
          </g>
          {i > 0 && s < 0.98 && <path d={toD(wobble(CIRCULO, `aro${i}${boil}`, 9, 300), true)} fill="none" stroke={INK} strokeWidth={30} strokeLinejoin="round" />}
        </g>
      </g>
    );
  });

  return (
    <AbsoluteFill style={{background: '#EFE6D2', overflow: 'hidden'}}>
      <BoilContext.Provider value={boil}>
        <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0}}>
          <g transform={`translate(${540 + mano.x} ${960 + mano.y}) rotate(${mano.r}) scale(${k * 1.02}) translate(${-cx} ${-cy})`}>{capas}</g>
        </svg>
        <Pauli t={t} c={c} />
        <Ficha z={z} t={t} c={c} />
        <Titulo l={l} t={t} />
      </BoilContext.Provider>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ ficha de escala (fija, no se mueve con la cámara) */

const Ficha: React.FC<{z: number; t: number; c: Cues}> = ({z, t, c}) => {
  const i = Math.min(NIVELES.length - 1, Math.max(0, Math.round(z)));
  const n = NIVELES[i];
  const o = sub(t, c.mano - 0.2, c.mano + 0.2) * (1 - sub(t, c.aqui - 0.25, c.aqui + 0.05) * (1 - sub(t, c.regreso - 0.1, c.regreso + 0.1))) * (1 - sub(t, c.empujon - 0.4, c.empujon - 0.1));
  if (o <= 0) return null;
  const quieto = 1 - clamp01((Math.abs(z - i) - 0.12) / 0.2);
  const largo = ((n.barra[0] / n.ancho) * 1080) * S ** (z - i);
  return (
    <div style={{position: 'absolute', left: 70, top: 1335, transform: `translateY(${(1 - o) * 60}px) rotate(-1.6deg)`, opacity: o, filter: 'drop-shadow(0 10px 12px rgba(20,12,4,.42))'}}>
      <div
        style={{
          width: 610,
          padding: '14px 30px 18px',
          background: '#FBF4E2',
          clipPath: 'polygon(0 3%, 20% 0, 50% 3%, 80% 0, 100% 3%, 99% 50%, 100% 97%, 72% 100%, 40% 97%, 12% 100%, 0 97%, 1% 50%)',
          color: INK,
        }}
      >
        <div style={{fontFamily: fonts.typewriter, fontWeight: 700, fontSize: 52, lineHeight: 1.1, whiteSpace: 'nowrap'}}>{fmt(aumento(z))}</div>
        <div style={{fontFamily: fonts.script, fontSize: 52, lineHeight: 1.0, color: COL.coral, whiteSpace: 'nowrap'}}>{n.nombre}</div>
        <svg width={550} height={46} style={{display: 'block', opacity: quieto, overflow: 'visible'}}>
          <Ink pts={[[4, 24], [4 + Math.min(300, largo), 24]]} raw w={6} seed="barra" amp={1} twice={false} />
          <Ink pts={[[4, 10], [4, 38]]} raw w={6} seed="b1" amp={1} twice={false} />
          <Ink pts={[[4 + Math.min(300, largo), 10], [4 + Math.min(300, largo), 38]]} raw w={6} seed="b2" amp={1} twice={false} />
          <text x={24 + Math.min(300, largo)} y={35} fontFamily={fonts.typewriter} fontSize={28} fill={INK}>
            {n.barra[1]}
          </text>
        </svg>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ tarjeta: el principio de exclusión */

const Electron: React.FC<{x: number; y: number; r?: number; color?: string; raya?: string}> = ({x, y, r = 56, color = COL.mostaza, raya = COL.ocre}) => (
  <g>
    <Wash pts={ellipse(x, y, r, r)} color={color} solid seed="el" dx={4} dy={4} />
    <Pencil pts={ellipse(x, y, r - 4, r - 4)} color={raya} angle={-35} gap={12} w={5} seed="el" opacity={0.6} />
    <Ink pts={ellipse(x, y, r, r)} closed w={8} seed="el" />
    <Ink pts={[[x - 20, y], [x + 20, y]]} raw w={10} seed="menos" amp={1} twice={false} />
  </g>
);

const Pauli: React.FC<{t: number; c: Cues}> = ({t, c}) => {
  const entra = smoothstep(sub(t, c.y_fisica - 0.15, c.y_fisica + 0.35));
  const sale = smoothstep(sub(t, c.cuando - 0.3, c.cuando + 0.1));
  if (entra <= 0 || sale >= 1) return null;
  const tNo = c.prohibe;
  // el segundo electrón llega, rebota contra el ocupado y termina un escalón arriba
  const Y1 = 1190; // escalón de abajo
  const Y2 = 800; // escalón de arriba
  let ex = 1240;
  let ey = Y1 - 66;
  const a = sub(t, c.y_fisica + 0.3, tNo + 0.1);
  ex = 1240 + (648 - 1240) * a * a;
  const reb = sub(t, tNo + 0.1, tNo + 0.45);
  ex += 130 * Math.sin((reb * Math.PI) / 2);
  const sube = smoothstep(sub(t, c.ocupen - 0.15, c.ocupen + 0.55));
  ex += (540 - 778) * sube;
  ey += (Y2 - Y1) * sube - Math.sin(sube * Math.PI) * 130;
  const shake = reb > 0 && reb < 1 ? Math.sin(t * 60) * 10 * (1 - reb) : 0;
  const no = sub(t, tNo + 0.08, tNo + 0.35);
  return (
    <div style={{position: 'absolute', inset: 0, transform: `translateY(${(1 - entra) * 1700 + sale * 1700}px) rotate(${(1 - entra) * 7 - 1.2 - sale * 5}deg)`}}>
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
        <defs>
          <filter id="sombra-carta" x="-10%" y="-10%" width="120%" height="125%">
            <feDropShadow dx="0" dy="20" stdDeviation="18" floodColor="#000" floodOpacity="0.5" />
          </filter>
        </defs>
        <path filter="url(#sombra-carta)" fill="#F6EEDB" d={toD(wobble([[90, 560], [540, 552], [990, 564], [996, 1000], [986, 1440], [540, 1448], [84, 1436], [94, 1000], [90, 560]].flatMap((p, i, arr) => (i ? Array.from({length: 24}, (_, j) => [arr[i - 1][0] + ((p[0] - arr[i - 1][0]) * j) / 24, arr[i - 1][1] + ((p[1] - arr[i - 1][1]) * j) / 24] as P) : [])), 'carta', 7, 26), true)} />
        {/* escalones de energía */}
        <Ink pts={[[250, Y1], [830, Y1 + 4]]} w={13} draw={sub(t, c.y_fisica + 0.1, c.y_fisica + 0.5)} seed="esc1" />
        <Ink pts={[[250, Y2], [830, Y2 - 3]]} w={13} draw={sub(t, c.y_fisica + 0.25, c.y_fisica + 0.65)} seed="esc2" />
        <Pencil pts={[[250, Y1 + 8], [830, Y1 + 8], [830, Y1 + 34], [250, Y1 + 34]]} raw color={COL.ocre} gap={11} draw={sub(t, c.y_fisica + 0.3, c.y_fisica + 0.8)} seed="pe1" />
        <Pencil pts={[[250, Y2 + 8], [830, Y2 + 8], [830, Y2 + 34], [250, Y2 + 34]]} raw color={COL.ocre} gap={11} draw={sub(t, c.y_fisica + 0.4, c.y_fisica + 0.9)} seed="pe2" />
        <Txt x={540} y={Y1 + 108} size={72} o={sub(t, c.y_fisica + 0.4, c.y_fisica + 0.7)}>un estado</Txt>
        <Txt x={540} y={Y1 + 178} size={64} color={COL.coral} o={no}>ocupado</Txt>
        <Txt x={530} y={Y2 + 100} size={72} color={COL.azul} o={sub(t, c.ocupen, c.ocupen + 0.3)}>otro estado</Txt>
        <Txt x={530} y={Y2 + 168} size={64} color={COL.azul} o={sub(t, c.mismo - 0.1, c.mismo + 0.25)}>cuesta más energía</Txt>
        <Electron x={520 + shake + Math.sin(t * 5) * 7} y={Y1 - 66 - Math.abs(Math.sin(t * 4.2)) * 12} color={COL.coralClaro} raya={COL.coral} />
        {ex < 1200 && <Electron x={ex + shake} y={ey - sube * Math.abs(Math.sin(t * 5.4)) * 14} color={COL.mostaza} />}
        {/* tache */}
        <g opacity={1 - sub(t, c.ocupen, c.ocupen + 0.3)}>
          <Ink pts={[[713, Y1 - 131], [843, Y1 - 1]]} w={20} color={COL.coral} draw={sub(no, 0, 0.5)} seed="x1" />
          <Ink pts={[[843, Y1 - 131], [713, Y1 - 1]]} w={20} color={COL.coral} draw={sub(no, 0.5, 1)} seed="x2" />
        </g>
        <Arrow a={[902, Y1 - 60]} b={[902, Y2 + 10]} bend={-0.08} color={COL.azul} w={10} head={36} draw={sub(t, c.ocupen, c.ocupen + 0.6)} seed="sube" />
      </svg>
    </div>
  );
};

/* ------------------------------------------------------------------ título de apertura y pregunta final */

const Titulo: React.FC<{l: EscalasLayer; t: number}> = ({l, t}) => (
  <>
    {l.titulos.map((tt, j) => {
      const o = 1 - sub(t, tt.until - 0.25, tt.until);
      if (t < tt.at - 0.01 || o <= 0) return null;
      const f = t - tt.at;
      return (
        <div key={j} style={{position: 'absolute', left: 0, top: tt.y ?? 214, width: 1080, textAlign: 'center', opacity: o, transform: `translateY(${(1 - o) * -80}px)`}}>
          {tt.lines.map((ln, i) => (
            <div key={i} style={{height: ln.size * 1.02, whiteSpace: 'nowrap'}}>
              {ln.words.map((w, q) => {
                const on = t >= w.at - 0.04;
                // todo el título está en cuadro desde el inicio y se arma en medio segundo
                const p = interpolate(f - (i * 0.07 + q * 0.05), [0, 0.42], [0.25, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: (v) => 1 - (1 - v) ** 3});
                const hit = clamp01(1 - (t - w.at) / 0.22) * (on ? 1 : 0);
                return (
                  <span
                    key={q}
                    style={{
                      display: 'inline-block',
                      margin: `0 ${ln.size * 0.14}px`,
                      fontFamily: ln.font === 'script' ? fonts.script : fonts.playfair,
                      fontWeight: ln.font === 'script' ? 600 : 900,
                      fontSize: ln.size,
                      lineHeight: 1,
                      color: on ? ln.color ?? INK : INK,
                      opacity: on ? 1 : 0.42,
                      transform: `translateY(${(1 - p) * -70}px) rotate(${(1 - p) * (q % 2 ? 9 : -9) - 1.5}deg) scale(${0.8 + 0.2 * p + hit * 0.09})`,
                      textShadow: '0 3px 0 #FBF4E2, 3px 0 0 #FBF4E2, -3px 0 0 #FBF4E2, 0 -3px 0 #FBF4E2',
                    }}
                  >
                    {w.text}
                  </span>
                );
              })}
            </div>
          ))}
        </div>
      );
    })}
  </>
);
