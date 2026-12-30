import React from 'react';
import {random} from 'remotion';
import {fonts} from '../../theme';
import {Arrow, INK, Ink, type P, Pencil, Wash, clamp01, ellipse, smooth, smoothstep, sub} from './trazo';

/**
 * Los siete dibujos de «Nunca tocas nada», de la persona a los átomos.
 * Todos comparten el punto de contacto C: el dedo siempre arriba (coral), la mesa siempre abajo (ocre).
 */
export const C: P = [540, 1010];

export const COL = {
  piel: '#EDBE9F',
  coral: '#C4553A',
  coralClaro: '#F08A6B',
  madera: '#DDB56F',
  ocre: '#8F6A2B',
  mostaza: '#F0BE4A',
  azul: '#2F5D8C',
  azulClaro: '#6FA3D0',
  salvia: '#7C8F6C',
  crema: '#F4ECD8',
  noche: '#1B2336',
};

export type Cues = Record<string, number>;
export interface LevelProps {
  /** 0–1: cuánto se ha dibujado */
  d: number;
  /** segundo del video */
  t: number;
  /** segundos clave de la narración */
  c: Cues;
}

export const Txt: React.FC<{x: number; y: number; size?: number; color?: string; children: string; o?: number; rot?: number; anchor?: 'start' | 'middle' | 'end'; halo?: string}> = ({
  x,
  y,
  size = 60,
  color = INK,
  children,
  o = 1,
  rot = -3,
  anchor = 'middle',
  halo,
}) =>
  o <= 0 ? null : (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      fontFamily={fonts.script}
      fontWeight={600}
      fontSize={size}
      fill={color}
      opacity={o}
      transform={`rotate(${rot} ${x} ${y})`}
      stroke={halo}
      strokeWidth={halo ? size * 0.22 : 0}
      strokeLinejoin="round"
      paintOrder="stroke"
    >
      {children}
    </text>
  );

/* ------------------------------------------------------------------ mano (se usa en el nivel 0 y en el 1) */

const ANG = (47 * Math.PI) / 180;
/** Marco del dedo: u a lo largo (hacia la punta), v hacia la palma; origen en el centro de la yema. */
const frameAt = (T: P) => (pts: P[]): P[] =>
  pts.map(([u, v]) => [T[0] + u * Math.cos(ANG) - v * Math.sin(ANG), T[1] + u * Math.sin(ANG) + v * Math.cos(ANG)]);
const flat = (pts: P[], y = C[1]): P[] => pts.map(([x, v]) => [x, Math.min(v, y)]);

const F1 = frameAt([C[0], C[1] - 45]);

const MANO: P[] = [
  ...F1([[-700, -118], [-590, -140], [-470, -136], [-385, -122], [-330, -92], [-262, -72], [-205, -74], [-150, -60], [-80, -52], [0, -47], [33, -34], [47, 0], [34, 34], [0, 48], [-55, 52], [-105, 46], [-160, 54], [-215, 62], [-290, 74], [-350, 110], [-460, 172], [-600, 150], [-705, 120]]),
];
const MEDIO = F1([[-372, 48], [-300, 62], [-246, 100], [-250, 158], [-310, 210], [-400, 226], [-462, 200], [-450, 150], [-410, 96]]);
const ANULAR = F1([[-420, 130], [-330, 150], [-288, 196], [-306, 248], [-372, 286], [-452, 284], [-500, 240], [-480, 180]]);
const PULGAR = F1([[-668, 60], [-560, 62], [-450, 84], [-372, 88], [-300, 100], [-268, 126], [-284, 156], [-340, 168], [-430, 172], [-540, 178], [-640, 150]]);
const UNA = F1([[-62, -50], [-20, -54], [22, -45], [44, -20], [34, -18], [8, -34], [-36, -40]]);

export const Mano: React.FC<{d: number; w?: number; fine?: boolean; otros?: number}> = ({d, w = 7, fine = true, otros = 0}) => {
  const mano = flat(smooth(MANO, true));
  const part = (pts: P[], a: number, seed: string) => (
    <g>
      <Wash pts={pts} color={COL.crema} seed={seed} opacity={sub(d, a, a + 0.12)} dx={0} dy={0} solid />
      <Wash pts={pts} color={COL.piel} seed={seed} opacity={sub(d, a, a + 0.2)} dx={6} dy={5} />
      {fine && <Pencil pts={pts} color={COL.coral} angle={-20} gap={13} w={4} draw={sub(d, a + 0.15, a + 0.5)} seed={seed} opacity={0.34} />}
      <Ink pts={pts} closed w={w} draw={sub(d, a, a + 0.4)} seed={seed} />
    </g>
  );
  return (
    <g>
      <g transform={`rotate(${otros * 0.7} 100 560)`}>{part(ANULAR, 0.2, 'anular')}</g>
      <g transform={`rotate(${otros} 160 600)`}>{part(MEDIO, 0.25, 'medio')}</g>
      <Wash pts={mano} raw color={COL.crema} dx={0} dy={0} solid opacity={sub(d, 0, 0.12)} />
      <Wash pts={mano} raw color={COL.piel} seed="mano" dx={6} dy={0} opacity={sub(d, 0, 0.2)} />
      {fine && <Pencil pts={mano} raw color={COL.coral} angle={-20} gap={13} w={4} draw={sub(d, 0.2, 0.7)} seed="mano" opacity={0.34} />}
      <Ink pts={mano} raw closed w={w} draw={sub(d, 0, 0.55)} seed="mano" />
      {part(PULGAR, 0.4, 'pulgar')}
      <Wash pts={UNA} color="#FFF6EA" solid dx={0} dy={0} opacity={sub(d, 0.5, 0.6)} />
      <Ink pts={UNA} closed w={w * 0.7} draw={sub(d, 0.5, 0.7)} seed="una" twice={false} />
      {fine && (
        <g>
          <Ink pts={F1([[-222, -62], [-212, -40], [-216, -18]])} w={4} draw={sub(d, 0.7, 0.8)} seed="n1" twice={false} />
          <Ink pts={F1([[-200, -62], [-190, -42], [-193, -22]])} w={4} draw={sub(d, 0.72, 0.82)} seed="n2" twice={false} />
          <Ink pts={F1([[-108, 42], [-98, 22], [-102, 6]])} w={4} draw={sub(d, 0.74, 0.84)} seed="n3" twice={false} />
          <Ink pts={F1([[-390, -108], [-360, -88], [-350, -60]])} w={4} draw={sub(d, 0.76, 0.86)} seed="n4" twice={false} />
          <Ink pts={F1([[-318, 112], [-290, 118], [-280, 136], [-300, 150]])} w={4} draw={sub(d, 0.78, 0.9)} seed="n5" twice={false} />
          <Ink pts={F1([[-560, 70], [-520, 96], [-500, 130]])} w={4} draw={sub(d, 0.78, 0.9)} seed="n6" twice={false} />
        </g>
      )}
    </g>
  );
};

/* ------------------------------------------------------------------ 0 · persona */

const CARA: P[] = [
  [300, 640], [330, 668], [340, 700], [338, 722], [346, 740], [366, 766], [360, 780], [344, 784], [350, 796], [344, 804], [349, 814], [338, 826], [338, 844], [318, 860], [286, 858], [262, 840], [240, 800], [230, 740], [240, 680], [268, 646],
];
const CABELLO: P[] = [
  [342, 670], [346, 662], [326, 628], [282, 606], [226, 610], [184, 644], [166, 696], [170, 752], [190, 804], [220, 822], [236, 800], [240, 776], [262, 772], [268, 738], [282, 684], [312, 670],
];
const CUELLO: P[] = [[214, 800], [212, 850], [198, 890], [250, 912], [304, 894], [292, 862], [280, 840], [250, 810]];
const TORSO: P[] = [
  [198, 876], [240, 898], [298, 884], [326, 930], [338, 1010], [340, 1110], [334, 1220], [336, 1330], [230, 1350], [124, 1340], [112, 1220], [104, 1090], [112, 970], [148, 904],
];
const PIERNA: P[] = [[126, 1306], [240, 1300], [380, 1296], [500, 1300], [548, 1330], [552, 1400], [546, 1560], [470, 1560], [466, 1420], [330, 1412], [200, 1414], [124, 1390]];
const ZAPATO: P[] = [[466, 1556], [548, 1552], [566, 1574], [622, 1590], [634, 1612], [560, 1618], [468, 1614]];
const BRAZO: P[] = [[176, 930], [222, 906], [270, 930], [310, 966], [350, 968], [410, 938], [458, 912], [474, 926], [476, 950], [420, 984], [366, 1018], [326, 1024], [280, 1004], [220, 976], [184, 962]];
/** Recorrido del nervio: yema → brazo → cabeza. */
export const NERVIO0: P[] = [[540, 1006], [505, 962], [470, 934], [410, 962], [345, 996], [282, 966], [226, 926], [232, 860], [236, 790], [262, 700]];

const HOMBRO: P = [205, 935];
const CODO: P = [326, 996];
const MUNECA: P = [462, 936];
const CUELLO_EJE: P = [262, 852];
const gira = ([x, y]: P, [ox, oy]: P, deg: number): P => {
  const a = (deg * Math.PI) / 180;
  const [dx, dy] = [x - ox, y - oy];
  return [ox + dx * Math.cos(a) - dy * Math.sin(a), oy + dx * Math.sin(a) + dy * Math.cos(a)];
};

/** Qué hace la persona en cada segundo. La mano solo deja la mesa cuando no hay lupa encima. */
const actua = (t: number, c: Cues) => {
  const golpes = [c.golpe1, c.golpe2];
  const [g1, g2] = golpes;
  // rebote del cuerpo y la mesa tras cada golpecito
  const imp = golpes.reduce((v, g) => v + (t > g ? Math.exp(-(t - g) * 8) * Math.sin((t - g) * 26) : 0), 0);
  const curioso = smoothstep(sub(t, g2 + 0.16, g2 + 0.66)) * (1 - smoothstep(sub(t, c.has - 0.25, c.has)));
  const vuelve = smoothstep(sub(t, c.vez + 0.45, c.fin - 0.2));
  // la señal llega a la cabeza → se sobresalta → levanta la mano y se mira el dedo
  const susto = smoothstep(sub(t, c.has - 0.2, c.has + 0.02)) * (1 - 0.55 * smoothstep(sub(t, c.algo, c.algo + 0.4))) * (1 - vuelve);
  const mira = smoothstep(sub(t, c.algo - 0.22, c.algo + 0.2)) * (1 - vuelve);
  const pasa = t > c.algo + 0.1 ? Math.exp(-(t - c.algo - 0.1) * 5) * Math.sin((t - c.algo - 0.1) * 15) : 0;
  const alza = t < g1 ? 1 - sub(t, g1 - 0.18, g1) ** 2 : t < g2 ? 1.15 * smoothstep(sub(t, g1 + 0.1, g2 - 0.24)) * (1 - sub(t, g2 - 0.16, g2) ** 2) : 0;
  const cierra = [(g1 + g2) / 2, g2 + 0.78, c.has - 0.24, c.vez + 0.1, c.vez + 0.75].reduce((v, b) => Math.max(v, 1 - Math.abs(t - b) / 0.09), 0);
  return {
    imp,
    curioso,
    susto,
    mira,
    antebrazo: -8 * alza - (18 + 6 * pasa) * mira - 8 * vuelve,
    brazo: -20 * mira,
    // la muñeca levanta el dedo para verlo, y lo gira un poco
    muneca: -(68 + 6 * Math.sin(t * 8)) * mira,
    cabeza: -5 * alza + 5 * imp + 8 * curioso - 9 * susto + 7 * mira - 5 * vuelve + Math.sin(t * 1.7) * 1.2,
    dx: -5 * alza + 20 * curioso - 14 * susto + 4 * mira - 5 * vuelve,
    dy: Math.sin(t * 2.6) * 3.5 + 7 * imp - 6 * susto,
    ojo: Math.max(0.05, (1 - cierra) * (1 + 0.45 * susto)),
    // de la mano en la mesa al dedo levantado
    vista: [6 + 3 * mira, 6 * (1 - 0.8 * mira) * (1 - 0.6 * susto)] as P,
    ceja: 8 * susto + 3 * curioso + 3 * mira,
    punta: 9 * Math.max(0, Math.sin(t * 7.2)) * (1 - 0.6 * susto),
  };
};

export const Persona: React.FC<LevelProps> = ({d, t, c}) => {
  const A = actua(t, c);
  const vapor = (k: number): P[] =>
    Array.from({length: 7}, (_, i) => [812 + k * 26 + Math.sin(i * 1.1 + t * 2.2 + k) * 9 + A.imp * i * 2, 872 - i * 15 - k * 6]);
  const pulso = t > c.nervios ? ((t - c.nervios) * 0.9) % 1 : -1;
  // el torso se inclina desde la cadera; los hombros respiran
  const tor = ([x, y]: P): P => {
    const w = smoothstep((1340 - y) / 440);
    return [x + A.dx * w, y + A.dy * w];
  };
  // el brazo dobla en el codo y sigue al hombro; la mano no se despega sola
  const bra = (q: P): P => {
    const e = gira(q, CODO, A.antebrazo * smoothstep((q[0] - 282) / 95));
    const h = gira(e, HOMBRO, A.brazo * smoothstep((q[0] - 180) / 70));
    const w = 1 - smoothstep((q[0] - 205) / 130);
    return [h[0] + A.dx * w, h[1] + A.dy * w];
  };
  const cab = (q: P): P => {
    const r = gira(q, CUELLO_EJE, A.cabeza);
    return [r[0] + A.dx, r[1] + A.dy];
  };
  const TOR = TORSO.map(tor);
  const CUE = CUELLO.map(tor);
  const BRA = BRAZO.map(bra);
  const NER = NERVIO0.map((q, i) => (i > 6 ? cab(q) : bra(i < 2 ? gira(q, MUNECA, A.muneca) : q)));
  const nervio = smooth(NER);
  const salto = `translate(0 ${-Math.max(0, A.imp) * 11}) rotate(${A.imp * 1.6} 822 1004)`;
  const [vx, vy] = A.vista;
  return (
    <g>
      {/* disco de papel detrás */}
      <g style={{filter: 'drop-shadow(0 8px 10px rgba(40,25,10,.25))'}}>
        <Wash pts={ellipse(300, 860, 285, 285)} color="#C9D4BE" solid dx={0} dy={0} seed="disco" />
      </g>
      <Pencil pts={ellipse(300, 860, 280, 280)} color={COL.salvia} angle={38} gap={17} w={5} opacity={0.5} seed="disco" />
      {/* suelo: sombra a lápiz bajo el banco, los pies y la mesa */}
      <Pencil pts={ellipse(390, 1622, 300, 17)} color={INK} angle={2} gap={7} w={4} opacity={0.3} seed="suelo" />
      <Pencil pts={ellipse(955, 1622, 90, 12)} color={INK} angle={2} gap={7} w={4} opacity={0.3} seed="suelo2" />
      {/* banco y pierna */}
      <Ink pts={[[170, 1412], [142, 1614]]} w={8} draw={sub(d, 0.2, 0.4)} seed="b1" />
      <Ink pts={[[300, 1414], [334, 1614]]} w={8} draw={sub(d, 0.2, 0.4)} seed="b2" />
      <Wash pts={PIERNA} color="#4B5A78" solid seed="pierna" />
      <Pencil pts={PIERNA} color={COL.noche} angle={-35} gap={12} w={4} seed="pierna" opacity={0.5} />
      <Ink pts={PIERNA} closed w={6} seed="pierna" />
      {/* el pie marca el ritmo con la punta */}
      <g transform={`rotate(${-A.punta} 478 1612)`}>
        <Wash pts={ZAPATO} color={COL.coral} solid seed="zapato" />
        <Ink pts={ZAPATO} closed w={6} seed="zapato" />
      </g>
      {/* mesa */}
      <g>
        <Wash pts={[[395, 1010], [990, 1010], [990, 1046], [395, 1046]]} raw color={COL.madera} seed="mesa0" solid dx={3} dy={3} />
        <Pencil pts={[[395, 1010], [990, 1010], [990, 1046], [395, 1046]]} raw color={COL.ocre} angle={-4} gap={8} w={3} seed="mesa0" />
        <Ink pts={[[395, 1010], [990, 1010], [990, 1046], [395, 1046], [395, 1010]]} raw w={6} seed="mesa0" amp={2} />
        <Ink pts={[[902, 1048], [934, 1614]]} w={9} seed="pata1" />
        <Ink pts={[[944, 1048], [970, 1614]]} w={9} seed="pata2" />
      </g>
      {/* taza: brinca con cada golpecito */}
      <g transform={salto}>
        <Wash pts={[[762, 900], [882, 900], [872, 1004], [776, 1004]]} raw color={COL.coralClaro} solid seed="taza" />
        <Pencil pts={[[762, 900], [882, 900], [872, 1004], [776, 1004]]} raw color={COL.coral} angle={-60} gap={11} seed="taza" />
        <Ink pts={[[762, 900], [776, 1006], [872, 1006], [882, 900]]} raw w={6} seed="taza" />
        <Ink pts={ellipse(822, 900, 60, 12)} closed w={5} seed="borde" />
        <Ink pts={[[880, 922], [918, 922], [920, 966], [876, 974]]} w={7} seed="asa" />
        {[0, 1].map((k) => (
          <Ink key={k} pts={vapor(k)} w={4} seed={`vapor${k}`} opacity={0.5} twice={false} />
        ))}
      </g>
      {/* cuerpo */}
      <Wash pts={CUE} color={COL.piel} solid dx={2} dy={0} />
      <Ink pts={CUE} closed w={5} seed="cuello" />
      <Wash pts={TOR} color={COL.azul} solid seed="torso" />
      <Pencil pts={TOR} color="#16324F" angle={-55} gap={13} w={5} seed="torso" opacity={0.5} />
      <Ink pts={TOR} closed w={7} seed="torso" />
      <Ink pts={([[204, 886], [244, 908], [298, 894]] as P[]).map(tor)} w={5} seed="cuellito" />
      <g transform={`translate(${A.dx} ${A.dy}) rotate(${A.cabeza} ${CUELLO_EJE[0]} ${CUELLO_EJE[1]})`}>
        <Wash pts={CARA} color="#F3CFB3" solid dx={3} dy={2} seed="cara" />
        <Pencil pts={CARA} color={COL.coral} angle={-20} gap={15} w={3.5} opacity={0.22} seed="cara" />
        <Ink pts={CARA} closed w={6} seed="cara" amp={1.2} />
        {/* el pelo llega un poco después que la cabeza */}
        <g transform={`rotate(${-A.imp * 2.4 - A.susto * 2} 240 780)`}>
          <Wash pts={CABELLO} color="#3A2C24" solid dx={2} dy={1} seed="pelo" />
          <Pencil pts={CABELLO} color="#8A6A52" angle={62} gap={15} w={3} opacity={0.55} seed="pelo" />
          <Ink pts={CABELLO} closed w={6} seed="pelo" />
        </g>
        <Wash pts={ellipse(250, 772, 15, 22, 0.2)} color="#F3CFB3" solid dx={0} dy={0} />
        <Ink pts={ellipse(250, 772, 15, 22, 0.2)} closed w={4.5} seed="oreja" amp={1} />
        {/* ojo: sigue la mano, parpadea y se abre con la sorpresa */}
        {A.ojo > 0.2 ? (
          <g>
            <ellipse cx={315} cy={734} rx={15} ry={12 * A.ojo} fill="#FFFDF6" stroke={INK} strokeWidth={3} />
            <circle cx={315 + vx} cy={734 + vy * Math.min(1, A.ojo) * 0.7} r={6.5} fill={INK} />
            <Ink pts={[[298, 732 - 7 * A.ojo], [314, 734 - 13.5 * A.ojo], [331, 733 - 6 * A.ojo]]} w={6} seed="ojo" amp={0.6} twice={false} />
          </g>
        ) : (
          <Ink pts={[[299, 734], [315, 740], [331, 735]]} w={6} seed="ojo" amp={0.6} twice={false} />
        )}
        <Ink pts={[[295, 706 - A.ceja * 0.6], [313, 697 - A.ceja], [333, 699 - A.ceja * 1.3]]} w={7} seed="ceja" amp={0.8} twice={false} />
        {A.susto > 0.35 ? (
          <ellipse cx={336} cy={806} rx={8} ry={5 + 8 * A.susto} fill="#7A2E22" stroke={INK} strokeWidth={4} />
        ) : (
          <Ink pts={[[320 - 4 * A.curioso, 805 - 3 * A.curioso], [334, 808], [346, 803]]} w={5} seed="boca" amp={0.6} twice={false} />
        )}
        <Wash pts={ellipse(294, 784, 18, 12)} color={COL.coralClaro} opacity={0.5} dx={0} dy={0} />
      </g>
      {/* mano y brazo */}
      <g transform={`rotate(${A.brazo} ${HOMBRO[0]} ${HOMBRO[1]}) rotate(${A.antebrazo} ${CODO[0]} ${CODO[1]}) rotate(${A.muneca} ${MUNECA[0]} ${MUNECA[1]})`}>
        <g transform={`translate(${C[0]} ${C[1]}) scale(${1 / 7}) translate(${-C[0]} ${-C[1]})`}>
          <Mano d={1} w={34} fine={false} />
        </g>
      </g>
      <Wash pts={BRA} color="#3B6FA3" solid seed="brazo" />
      <Pencil pts={BRA} color="#16324F" angle={18} gap={12} w={4} seed="brazo" opacity={0.45} />
      <Ink pts={BRA} closed w={7} seed="brazo" />
      <Ink pts={([[446, 922], [456, 940], [458, 958]] as P[]).map(bra)} w={4} seed="puno" twice={false} />
      {/* rayitas del golpecito */}
      {[c.golpe1, c.golpe2].map((g) => {
        const q = sub(t, g, g + 0.3);
        return q > 0 && q < 1 ? (
          <g key={g} opacity={1 - q}>
            {[20, 48, 76].map((an) => {
              const v = gira([0, -1], [0, 0], an);
              const [r0, r1] = [44 + 26 * q, 74 + 40 * q];
              return <Ink key={an} pts={[[552 + v[0] * r0, 1004 + v[1] * r0], [552 + v[0] * r1, 1004 + v[1] * r1]]} raw w={7} color={COL.coral} seed={`tap${an}`} twice={false} />;
            })}
          </g>
        ) : null;
      })}
      {/* la señal sube por el brazo */}
      {pulso >= 0 && (
        <g>
          <Ink pts={NER} w={5} color={COL.mostaza} draw={sub(t, c.nervios + 0.9, c.nervios + 1.7)} opacity={1 - sub(t, c.vez + 0.45, c.fin - 0.35)} seed="nervio0" twice={false} />
          {[0, 0.33, 0.66].map((o) => {
            const p = nervio[Math.floor(((pulso + o) % 1) * (nervio.length - 1))];
            return <circle key={o} cx={p[0]} cy={p[1]} r={11} fill="#FFF3C9" stroke={COL.coral} strokeWidth={4} opacity={sub(t, c.nervios + 1.4, c.nervios + 1.8) * (1 - sub(t, c.vez + 0.45, c.fin - 0.35))} />;
          })}
        </g>
      )}
    </g>
  );
};

/* ------------------------------------------------------------------ 1 · mano */

const veta = (y: number, k: number, x0 = -700, x1 = 1800): P[] =>
  Array.from({length: 26}, (_, i) => {
    const x = x0 + ((x1 - x0) * i) / 25;
    return [x, y + Math.sin(x / 190 + k * 1.9) * 9 + Math.sin(x / 77 + k) * 4];
  });

export const NivelMano: React.FC<LevelProps> = ({d, t, c}) => {
  // «parece pegada»: la mano se balancea sobre la punta del dedo, sin despegarla
  const empuje = sub(t, c.pegada - 0.1, c.pegada + 0.1) * (1 - sub(t, c.acercate - 0.35, c.acercate));
  const giro = 3.2 * empuje * Math.sin((t - c.pegada + 0.1) * 7.5);
  const tabla: P[] = [[-700, 1010], [1800, 1010], [1800, 1262], [-700, 1262]];
  const manga: P[] = [[-700, 330], [-300, 330], [40, 372], [92, 430], [92, 560], [40, 640], [-300, 760], [-700, 800]];
  return (
    <g>
      <Wash pts={ellipse(640, 700, 470, 430)} color="#C9D4BE" solid dx={0} dy={0} opacity={sub(d, 0, 0.15)} seed="disco1" />
      <Pencil pts={ellipse(640, 700, 460, 420)} color={COL.salvia} angle={38} gap={22} w={5} opacity={0.42} draw={sub(d, 0, 0.5)} seed="disco1" />
      <Wash pts={tabla} raw color={COL.madera} solid seed="tabla" opacity={sub(d, 0, 0.15)} />
      {[1050, 1088, 1130, 1168, 1210, 1240].map((y, k) => (
        <Ink key={y} pts={veta(y, k)} w={k % 2 ? 3 : 5} color={COL.ocre} draw={sub(d, 0.1 + k * 0.06, 0.5 + k * 0.06)} seed={`veta${k}`} twice={false} opacity={0.75} />
      ))}
      <Ink pts={[[-700, 1010], [1800, 1010]]} w={8} draw={sub(d, 0, 0.3)} seed="borde1" />
      <Ink pts={[[-700, 1262], [1800, 1262]]} w={8} draw={sub(d, 0, 0.35)} seed="borde2" />
      <Pencil pts={ellipse(500, 1022, 190, 14)} color={INK} angle={0} gap={6} w={4} opacity={0.35} draw={sub(d, 0.4, 0.6)} seed="sombra" />
      <g transform={`rotate(${giro} ${C[0]} ${C[1]})`}>
      <Mano d={d} w={8} otros={empuje * Math.sin(t * 9) * 5} />
      <Wash pts={manga} color="#3B6FA3" solid seed="manga" opacity={sub(d, 0.1, 0.2)} />
      <Pencil pts={manga} color="#16324F" angle={18} gap={16} w={6} seed="manga" opacity={0.45} draw={sub(d, 0.2, 0.7)} />
      <Ink pts={manga} closed w={9} seed="manga" draw={sub(d, 0.1, 0.5)} />
      <Ink pts={[[30, 392], [52, 500], [22, 628]]} w={6} seed="manga2" draw={sub(d, 0.4, 0.6)} />
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ 2 · yema */

export const NivelYema: React.FC<LevelProps> = ({d, t, c}) => {
  // al final el empujón hunde la piel
  const hunde = smoothstep(sub(t, c.hunde - 0.1, c.hunde + 0.5));
  const T: P = [C[0], C[1] - 312 + 70 * hunde];
  const F = frameAt(T);
  const dedo = flat(
    smooth(F([[-1700, -420], [-1100, -380], [-700, -352], [-360, -350], [-60, -346], [150, -300], [290, -170], [336, 0], [262, 214], [90, 324], [-120, 350], [-420, 352], [-720, 316], [-1100, 350], [-1700, 420]]), true),
  );
  const una = F([[-352, -348], [-180, -380], [40, -374], [200, -304], [290, -190], [262, -178], [150, -250], [-20, -300], [-220, -312], [-346, -306]]);
  const e = t > c.empujon ? 1 : 0;
  const emp = (k: number) => sub(t, c.empujon + k * 0.07, c.empujon + 0.35 + k * 0.07);
  const nerv = sub(t, c.avisa - 0.15, c.avisa + 0.7);
  const ramas: P[][] = [
    F([[130, 125], [60, 90], [-160, 40], [-420, 20], [-900, 10], [-1600, 0]]),
    F([[60, 246], [-60, 160], [-220, 90], [-420, 20]]),
    F([[-180, 268], [-280, 180], [-380, 90], [-520, 16]]),
    F([[262, 20], [120, 0], [-60, 10], [-220, 36]]),
  ];
  const tronco = smooth(ramas[0]);
  return (
    <g>
      <Wash pts={[[-700, 1010], [1800, 1010], [1800, 2300], [-700, 2300]]} raw color={COL.madera} solid seed="madera2" opacity={sub(d, 0, 0.15)} />
      {Array.from({length: 15}, (_, k) => (
        <Ink key={k} pts={veta(1056 + k * 58, k + 3)} w={k % 3 ? 4 : 8} color={COL.ocre} draw={sub(d, 0.05 + k * 0.03, 0.45 + k * 0.03)} seed={`v2${k}`} twice={false} opacity={k === 6 ? 0.7 * (1 - emp(2)) : 0.7} />
      ))}
      {[34, 60, 88].map((r) => (
        <Ink key={r} pts={ellipse(860, 1300, r * 1.7, r)} closed w={5} color={COL.ocre} draw={sub(d, 0.4, 0.8)} seed={`nudo${r}`} twice={false} />
      ))}
      <Ink pts={[[-700, 1010], [1800, 1010]]} w={10} draw={sub(d, 0, 0.3)} seed="borde2a" />
      <Pencil pts={ellipse(470, 1028, 330, 20)} color={INK} angle={0} gap={7} w={5} opacity={0.4} draw={sub(d, 0.4, 0.6)} seed="sombra2" />
      <Wash pts={dedo} raw color={COL.crema} solid dx={0} dy={0} seed="dedo" opacity={sub(d, 0, 0.12)} />
      <Wash pts={dedo} raw color={COL.piel} dx={8} dy={0} seed="dedo" opacity={sub(d, 0, 0.2)} />
      <Pencil pts={dedo} raw color={COL.coral} angle={-20} gap={17} w={5} opacity={0.3} draw={sub(d, 0.15, 0.6)} seed="dedo" />
      <defs>
        <clipPath id="clip-dedo">
          <path d={'M' + dedo.map((p) => p.map((v) => v.toFixed(1)).join(',')).join('L') + 'Z'} />
        </clipPath>
      </defs>
      <g clipPath="url(#clip-dedo)">
        {Array.from({length: 11}, (_, k) => (
          <Ink
            key={k}
            pts={F(ellipse(40, 410, 90 + k * 40, 70 + k * 30, 0.12, 18))}
            closed
            w={6}
            color={COL.coral}
            opacity={0.75 * (1 - e * 0.45)}
            draw={sub(d, 0.35 + k * 0.03, 0.75 + k * 0.02)}
            seed={`huella${k}`}
            twice={false}
          />
        ))}
      </g>
      <Ink pts={dedo} raw closed w={10} draw={sub(d, 0, 0.55)} seed="dedo" />
      <Wash pts={una} color="#FFF6EA" solid dx={2} dy={0} opacity={sub(d, 0.4, 0.5)} />
      <Ink pts={una} closed w={7} draw={sub(d, 0.4, 0.7)} seed="una2" />
      {/* cierre: el empujón, la piel hundida y los nervios */}
      {nerv > 0 && (
        <g>
          {ramas.map((r, k) => (
            <g key={k}>
              <Ink pts={r} w={k ? 13 : 18} color="#FFF3C9" draw={nerv} seed={`r${k}`} twice={false} />
              <Ink pts={r} w={k ? 7 : 11} color={COL.azul} draw={nerv} seed={`r${k}`} twice={false} />
            </g>
          ))}
          {[0, 0.25, 0.5, 0.75].map((o) => {
            const u = (Math.max(0, t - c.avisa) * 1.1 + o) % 1;
            const p = tronco[Math.floor(u * 0.7 * (tronco.length - 1))];
            return <circle key={o} cx={p[0]} cy={p[1]} r={17} fill={COL.mostaza} stroke={INK} strokeWidth={5} opacity={sub(nerv, 0.5, 0.8)} />;
          })}
        </g>
      )}
      {e > 0 &&
        [-170, 0, 170].map((x, k) => (
          <Arrow key={x} a={[C[0] + x, 1330]} b={[C[0] + x * 0.8, 1050]} bend={0} color={COL.coral} w={22} head={62} draw={emp(k)} seed={`emp${k}`} />
        ))}
      <Txt x={540} y={1405} size={104} color={COL.coral} halo={COL.madera} o={emp(2)}>
        el empujón
      </Txt>
    </g>
  );
};

/* ------------------------------------------------------------------ 3 · crestas */

const PASO = 340;
const cresta = (x: number) => {
  const alto = (k: number) => (k === 0 ? 0 : [0, 26, 4, 34, 10][Math.abs(k * 3 + (k < 0 ? 1 : 0)) % 5]);
  const u = (x - C[0]) / PASO;
  const lift = alto(Math.floor(u)) + (alto(Math.floor(u) + 1) - alto(Math.floor(u))) * smoothstep((u - Math.floor(u) - 0.3) / 0.4);
  const b = Math.cos(((x - C[0]) / PASO) * Math.PI * 2);
  return Math.min(C[1] - lift * 0.55, C[1] + 26 - lift - 92 * (1 - b));
};
const PERFIL: P[] = Array.from({length: 260}, (_, i) => {
  const x = -700 + (i / 259) * 2500;
  return [x, cresta(x)] as P;
});
const rugosa = (x: number) => 1013 + Math.sin(x / 31) * 4 + Math.sin(x / 83) * 6 + Math.abs(Math.sin(x / 210)) * 5;

export const NivelCrestas: React.FC<LevelProps> = ({d, t, c}) => {
  const piel: P[] = [...PERFIL, [1800, -400], [-700, -400]];
  const mesa: P[] = [...Array.from({length: 200}, (_, i) => [-700 + (i / 199) * 2500, rugosa(-700 + (i / 199) * 2500)] as P), [1800, 2300], [-700, 2300]];
  const capa = (off: number, amp: number): P[] => PERFIL.filter((_, i) => i % 5 === 0).map(([x, y]) => [x, C[1] - off + (y - C[1]) * amp]);
  const aire = sub(t, c.aire - 0.35, c.aire + 0.25);
  const ducto = (cx: number): P[] => Array.from({length: 32}, (_, i) => [cx + Math.sin(i * 0.75) * 24, 985 - i * 15]);
  return (
    <g>
      <Wash pts={mesa} raw color={COL.madera} solid seed="mesa3" dx={0} dy={0} opacity={sub(d, 0, 0.15)} />
      {Array.from({length: 13}, (_, k) => (
        <Ink key={k} pts={veta(1064 + k * 62, k * 1.7)} w={k % 3 ? 5 : 10} color={COL.ocre} draw={sub(d, 0.05 + k * 0.03, 0.45 + k * 0.03)} seed={`v3${k}`} twice={false} opacity={0.7} />
      ))}
      <Wash pts={piel} raw color={COL.piel} solid dx={0} dy={0} seed="piel3" opacity={sub(d, 0, 0.15)} />
      <Pencil pts={piel} raw color={COL.coral} angle={-20} gap={19} w={6} opacity={0.32} draw={sub(d, 0.1, 0.6)} seed="piel3" />
      {/* capa de células muertas y capa viva */}
      <Ink pts={capa(74, 0.96)} w={6} color={COL.coral} draw={sub(d, 0.3, 0.7)} seed="capa1" />
      <Ink pts={capa(250, 0.7)} w={7} color={COL.coral} draw={sub(d, 0.35, 0.8)} seed="capa2" />
      {[C[0] - PASO, C[0] + PASO].map((x, k) => (
        <Ink key={x} pts={ducto(x)} w={9} color={COL.azul} draw={sub(d, 0.5, 0.95)} seed={`ducto${k}`} opacity={0.8} />
      ))}
      <Ink pts={PERFIL} raw w={11} draw={sub(d, 0, 0.5)} seed="perfil" />
      <Ink pts={mesa.slice(0, 200)} raw w={9} draw={sub(d, 0.05, 0.55)} seed="mesa3" />
      {/* bolsas de aire entre crestas */}
      {[-1.5, -0.5, 0.5, 1.5].map((k) => {
        const cx = C[0] + k * PASO;
        const bolsa: P[] = [
          ...Array.from({length: 20}, (_, i) => {
            const x = cx - 118 + (i / 19) * 236;
            return [x, Math.min(cresta(x) + 13, 1003)] as P;
          }),
          [cx + 122, 1002],
          [cx - 122, 1002],
        ];
        const o = sub(aire, 0.1 * (k + 1.5), 0.6 + 0.1 * (k + 1.5));
        return (
          <g key={k} opacity={o}>
            <Wash pts={bolsa} raw color="#CFE3F2" solid dx={0} dy={0} seed={`aire${k}`} />
            <Pencil pts={bolsa} raw color={COL.azulClaro} angle={6} gap={12} w={5} opacity={0.8} draw={o} seed={`aire${k}`} />
          </g>
        );
      })}
      <Txt x={C[0] - PASO / 2} y={1168} size={98} color={COL.azul} halo={COL.madera} o={sub(aire, 0.4, 0.8)}>
        aire
      </Txt>
      <Txt x={C[0] + PASO / 2} y={1172} size={98} color={COL.azul} halo={COL.madera} o={sub(aire, 0.6, 1)} rot={2}>
        aire
      </Txt>
      <Arrow a={[C[0] - PASO / 2, 1090]} b={[C[0] - PASO / 2, 976]} bend={0.1} color={COL.azul} w={9} head={30} draw={sub(aire, 0.4, 0.9)} seed="fa1" />
      <Arrow a={[C[0] + PASO / 2, 1094]} b={[C[0] + PASO / 2, 976]} bend={-0.1} color={COL.azul} w={9} head={30} draw={sub(aire, 0.6, 1)} seed="fa2" />
    </g>
  );
};

/* ------------------------------------------------------------------ 4 · células muertas */

const teja = (cx: number, cy: number, w: number, h: number, rot: number, k: string): P[] => {
  const r = (n: number) => (random(k + n) - 0.5) * 12;
  const pts: P[] = [[-w / 2, r(1)], [-w * 0.36, -h * 0.42], [-w * 0.1, -h / 2 + r(2) * 0.4], [w * 0.2, -h * 0.47], [w * 0.42, -h * 0.3], [w / 2, r(3)], [w * 0.36, h * 0.42], [0, h / 2 + r(4) * 0.4], [-w * 0.34, h * 0.4]];
  const [c, s] = [Math.cos(rot), Math.sin(rot)];
  return pts.map(([x, y]) => [cx + x * c - y * s, cy + x * s + y * c]);
};
const TEJAS = Array.from({length: 17}, (_, row) =>
  Array.from({length: 7}, (_, col) => {
    const k = `t${row}-${col}`;
    const w = 330 + random(k) * 40;
    return {
      k,
      row,
      col,
      // el punto C cae justo bajo una teja de la primera fila
      pts: teja(C[0] + (col - 3) * 285 + (row % 2) * 142, C[1] - 46 - row * 66 - (row === 0 && col !== 3 ? 12 + random(k + 'l') * 26 : 0), w, 86, -0.09 + (random(k + 'r') - 0.5) * 0.07, k),
      tone: ['#F2CDB0', '#E9B391', '#F6DCC4', '#E2A07E'][Math.floor(random(k + 'c') * 4)],
    };
  }),
).flat();

export const NivelCelulas: React.FC<LevelProps> = ({d, t, c}) => {
  const suelta = teja(214, 1002 - 60, 300, 70, 0.34 + Math.sin(t * 1.7) * 0.03, 'suelta');
  const mira = sub(t, c.muertas, c.muertas + 0.4) * (1 - sub(t, c.moleculas - 0.8, c.moleculas - 0.5));
  return (
    <g>
      {/* fibras de madera: tubos huecos */}
      {Array.from({length: 7}, (_, k) => {
        const y = 1078 + k * 128;
        const x0 = -760 + (k % 2) * 260;
        return [0, 1, 2].map((j) => {
          const a = x0 + j * 860;
          const tubo: P[] = [[a, y], [a + 60, y - 52], [a + 420, y - 58], [a + 780, y - 52], [a + 850, y], [a + 780, y + 52], [a + 420, y + 58], [a + 60, y + 52]];
          const hueco: P[] = [[a + 70, y], [a + 130, y - 20], [a + 420, y - 24], [a + 720, y - 20], [a + 780, y], [a + 720, y + 20], [a + 420, y + 24], [a + 130, y + 20]];
          const o = 0.04 * k + 0.05 * j;
          return (
            <g key={`${k}${j}`}>
              <Wash pts={tubo} color={k % 2 ? '#DDB56F' : '#E8C888'} solid seed={`tubo${k}${j}`} opacity={sub(d, o, o + 0.15)} />
              <Wash pts={hueco} color="#A97F3C" solid seed={`hueco${k}${j}`} opacity={0.75 * sub(d, o + 0.1, o + 0.3)} dx={2} dy={2} />
              <Ink pts={tubo} closed w={8} draw={sub(d, o, o + 0.45)} seed={`tubo${k}${j}`} />
              <Ink pts={hueco} closed w={5} color="#5A421A" draw={sub(d, o + 0.2, o + 0.6)} seed={`hueco${k}${j}`} twice={false} />
            </g>
          );
        });
      })}
      {/* de arriba hacia abajo: cada fila se encima en la de atrás */}
      {[...TEJAS].reverse().map(({k, row, col, pts, tone}) => {
        const o = 0.05 * Math.max(0, 12 - row) * 0.9 + col * 0.012;
        return (
          <g key={k}>
            <Wash pts={pts} color={tone} solid dx={3} dy={3} seed={k} opacity={sub(d, o * 0.7, o * 0.7 + 0.1)} />
            <Pencil pts={pts} color={COL.coral} angle={-12} gap={14} w={4.5} opacity={0.42} draw={sub(d, o * 0.7 + 0.08, o * 0.7 + 0.35)} seed={k} />
            <Ink pts={pts} closed w={6} draw={sub(d, o * 0.7, o * 0.7 + 0.25)} seed={k} twice={false} />
          </g>
        );
      })}
      <Wash pts={suelta} color="#F6DCC4" solid opacity={sub(d, 0.7, 0.8)} />
      <Pencil pts={suelta} color={COL.coral} angle={10} gap={14} w={4.5} opacity={0.42} draw={sub(d, 0.7, 0.95)} seed="suelta" />
      <Ink pts={suelta} closed w={7} draw={sub(d, 0.7, 0.95)} seed="suelta" />
      <Txt x={560} y={690} size={104} color={INK} halo="#FBEBDB" o={mira}>
        ya no están vivas
      </Txt>
    </g>
  );
};

/* ------------------------------------------------------------------ 5 · moléculas */

const Bola: React.FC<{x: number; y: number; r: number; color: string; o: number; seed: string}> = ({x, y, r, color, o, seed}) =>
  o <= 0 ? null : (
    <g opacity={o}>
      <Wash pts={ellipse(x, y, r, r, 0, 9)} color={color} solid dx={1.5} dy={1.5} seed={seed} />
      <Ink pts={ellipse(x, y, r, r, 0, 9)} closed w={4.5} seed={seed} amp={1.4} twice={false} />
      <circle cx={x - r * 0.3} cy={y - r * 0.32} r={r * 0.2} fill="#fff" opacity={0.7} />
    </g>
  );

export const NivelMoleculas: React.FC<LevelProps> = ({d, t}) => {
  const tiembla = (k: number, a = 3): P => [Math.sin(t * 7 + k * 2.1) * a, Math.cos(t * 6.1 + k * 1.3) * a];
  return (
    <g>
      {/* piel: cadenas de grasa en zigzag */}
      {Array.from({length: 11}, (_, j) => {
        const x = C[0] + (j - 5) * 150;
        const [tx, ty] = tiembla(j);
        const cad: P[] = Array.from({length: 19}, (_, i) => [x + (i % 2 ? 26 : -26) + tx * (1 - i / 19), C[1] - 56 - (Math.abs(j - 5) % 2) * 16 - i * 44 + ty * (1 - i / 19)]);
        const o = 0.03 * Math.abs(j - 5);
        return (
          <g key={j}>
            <Ink pts={cad} raw w={9} draw={sub(d, o, o + 0.5)} seed={`cad${j}`} amp={1.2} twice={false} />
            {cad.map(([px, py], i) => (
              <g key={i}>
                <Bola x={px + (i % 2 ? 34 : -34)} y={py + 2} r={12} color="#FFFDF6" o={sub(d, o + 0.02 * i + 0.15, o + 0.02 * i + 0.25)} seed={`h${j}${i}`} />
                <Bola x={px} y={py} r={21} color={COL.coralClaro} o={sub(d, o + 0.02 * i + 0.1, o + 0.02 * i + 0.2)} seed={`c${j}${i}`} />
              </g>
            ))}
          </g>
        );
      })}
      {/* mesa: anillos de celulosa encadenados */}
      {Array.from({length: 4}, (_, f) =>
        Array.from({length: 8}, (_, j) => {
          const cx = C[0] + (j - 3.5) * 210 + (f % 2) * 105;
          const cy = 1140 + f * 178;
          const [tx, ty] = tiembla(f * 9 + j, 2.4);
          const hex: P[] = [[-72, 0], [-38, -52], [38, -52], [72, 0], [38, 52], [-38, 52]].map(([a, b]) => [cx + a + tx, cy + b + ty]);
          const o = 0.08 * f + 0.03 * Math.abs(j - 3.5);
          return (
            <g key={`${f}${j}`}>
              <Wash pts={hex} raw color={COL.madera} solid opacity={0.75 * sub(d, o, o + 0.2)} seed={`hx${f}${j}`} />
              <Ink pts={[hex[3], [cx + 105, cy + (j % 2 ? 22 : -22)], [cx + 138, cy]]} raw w={8} draw={sub(d, o + 0.2, o + 0.4)} seed={`en${f}${j}`} twice={false} />
              <Ink pts={hex} raw closed w={8} draw={sub(d, o, o + 0.4)} seed={`hx${f}${j}`} twice={false} />
              {hex.map(([px, py], i) => (
                <Bola key={i} x={px} y={py} r={i === 2 ? 22 : 18} color={i === 2 ? COL.coral : COL.mostaza} o={sub(d, o + 0.2 + i * 0.03, o + 0.3 + i * 0.03)} seed={`hb${f}${j}${i}`} />
              ))}
              <Bola x={cx + 105 + tx} y={cy + (j % 2 ? 22 : -22) + ty} r={20} color={COL.coral} o={sub(d, o + 0.35, o + 0.45)} seed={`ox${f}${j}`} />
            </g>
          );
        }),
      )}
    </g>
  );
};

/* ------------------------------------------------------------------ 6 · átomos (papel oscuro) */

const gauss = (k: string) => Math.sqrt(-2 * Math.log(Math.max(1e-6, random(k + 'a')))) * Math.cos(2 * Math.PI * random(k + 'b'));

/** Onda que sale del punto de contacto en cada rechazo: empuja los puntos hacia afuera cuando pasa el frente. */
interface Onda {
  /** segundos desde el golpe */
  q: number;
  amp: number;
}
const VEL_ONDA = 1050;
const ondas = (t: number, c: Cues): Onda[] =>
  ([[c.atomos + 0.35, 26], [c.rechazan, 58], [c.pauli2, 74]] as Array<[number, number]>)
    .map(([t0, amp]) => ({q: t - t0, amp}))
    .filter((w) => w.q > 0 && w.q < 1.1);
const empuja = (x: number, y: number, ws: Onda[]): P => {
  let [ox, oy] = [0, 0];
  for (const w of ws) {
    const [dx, dy] = [x - C[0], y - C[1]];
    const h = Math.hypot(dx, dy) || 1;
    const f = w.amp * Math.exp(-w.q * 2.2) * Math.exp(-(((h - w.q * VEL_ONDA) / 110) ** 2));
    ox += (dx / h) * f;
    oy += (dy / h) * f;
  }
  return [ox, oy];
};

const VIDA = 18; // cuadros que dura cada punto antes de aparecer en otro lado
const GRUPOS = 6;

/** Nube de electrones: puntos de lápiz más densos cerca del núcleo, que nacen, derivan y se apagan;
 *  la nube ondula, se aplana contra `muro` (y) y nunca lo cruza. `vis` = fracción de puntos visibles. */
const Nube: React.FC<{x: number; y: number; r: number; color: string; n?: number; frame: number; o?: number; muro?: number; dir?: 1 | -1; seed: string; vis?: number; abre?: number; ws?: Onda[]}> = ({
  x,
  y,
  r,
  color,
  n = 900,
  frame,
  o = 1,
  muro,
  dir = 1,
  seed,
  vis = 1,
  abre = 1,
  ws = [],
}) => {
  if (o <= 0) return null;
  const ds = Array.from({length: 3 * GRUPOS}, () => '');
  const m = Math.ceil(n * vis);
  for (let i = 0; i < m; i++) {
    const g = i % GRUPOS;
    const f = frame + (g * VIDA) / GRUPOS;
    const gen = Math.floor(f / VIDA);
    const ph = (f % VIDA) / VIDA;
    const k = `${seed}${i}-${gen}`;
    let px = gauss(k + 'x') * r * 0.47;
    let py = gauss(k + 'y') * r * 0.47;
    const h = Math.hypot(px, py);
    if (h > r * 1.35) continue;
    // deriva durante su vida + ondulación que recorre la nube hacia afuera
    const giro = random(k + 'g') * Math.PI * 2;
    const onda = abre * (1 + 0.085 * Math.sin(h / 34 - frame * 0.2));
    px = px * onda + Math.cos(giro) * 34 * (ph - 0.5);
    py = py * onda + Math.sin(giro) * 34 * (ph - 0.5);
    if (ws.length) {
      const [ox, oy] = empuja(x + px, y + py, ws);
      px += ox;
      py += oy;
    }
    if (muro !== undefined) {
      const lim0 = (muro - y) * dir; // distancia del núcleo al muro
      // en reposo el borde es curvo (nube redonda); mientras más se aprietan, más plano
      const curva = lim0 < 260 ? 0.8 * clamp01((lim0 - 90) / 90) : 0;
      const lim = lim0 * (1 - curva * Math.min(1, (px / (r * 0.95)) ** 2));
      const v = py * dir;
      // sin «alas»: los puntos lejanos que caerían en fila junto al muro no se dibujan
      if (lim0 < 260 && v > lim * 0.45 && Math.abs(px) > r * 0.75) continue;
      if (v > lim * 0.45) {
        // compresión suave: lo que iba a cruzar se reparte hacia los lados
        const over = v - lim * 0.45;
        const room = lim * 0.55;
        const nv = lim * 0.45 + room * (1 - Math.exp(-over / room)) * 0.97;
        px *= 1 + (over / r) * 0.35;
        // borde difuso: sin una fila recta de puntos junto al muro
        py = nv * (0.76 + 0.24 * random(k + 'm')) * dir;
      }
    }
    ds[(Math.floor(i / GRUPOS) % 3) * GRUPOS + g] += `M${(x + px).toFixed(1)},${(y + py).toFixed(1)}h0.1`;
  }
  return (
    <g opacity={o}>
      <circle cx={x} cy={y} r={r * 0.9} fill={`url(#halo-${seed})`} opacity={vis} />
      <defs>
        <radialGradient id={`halo-${seed}`}>
          <stop offset="0" stopColor={color} stopOpacity={0.55} />
          <stop offset="0.6" stopColor={color} stopOpacity={0.2} />
          <stop offset="1" stopColor={color} stopOpacity={0} />
        </radialGradient>
      </defs>
      {ds.map((d, j) => {
        const q = Math.floor(j / GRUPOS);
        const ph = ((frame + ((j % GRUPOS) * VIDA) / GRUPOS) % VIDA) / VIDA;
        return d ? <path key={j} d={d} stroke={q === 2 ? '#FFF6DF' : color} strokeWidth={[11, 8, 6.4][q] * (0.35 + 0.65 * Math.sin(Math.PI * ph))} strokeLinecap="round" opacity={[0.8, 0.95, 0.85][q]} fill="none" /> : null;
      })}
    </g>
  );
};

const Nucleo: React.FC<{x: number; y: number; r?: number}> = ({x, y, r = 11}) => (
  <g>
    <circle cx={x} cy={y} r={r * 1.9} fill="#FFF6DF" opacity={0.25} />
    <circle cx={x} cy={y} r={r} fill="#FFF6DF" />
  </g>
);

/** Distancia extra (px) que cada átomo baja/sube hacia el otro; positivo = se acercan, negativo = rebotan. */
const acercar = (t: number, c: Cues) => {
  const bump = (a: number, golpe: number, down: number, amp: number) => {
    if (t < a) return 0;
    if (t < golpe) return amp * smoothstep((t - a) / (golpe - a));
    const q = (t - golpe) / down;
    return amp * Math.exp(-q * 2.6) * Math.cos(q * 7.5);
  };
  // «nunca chocan»: se acercan, frenan y vuelven a su distancia, sin golpe
  const frena = 52 * smoothstep(sub(t, c.aqui + 0.5, c.chocan - 0.75)) * (1 - smoothstep(sub(t, c.chocan - 0.6, c.chocan - 0.05)));
  return frena + bump(c.intentan - 0.3, c.rechazan, 0.8, 100) + bump(c.pauli, c.pauli2, 0.75, 120);
};

const VECINOS: Array<[number, number, string]> = [
  [C[0] - 470, 610, COL.coralClaro],
  [C[0] + 470, 610, COL.coralClaro],
  [C[0], 330, COL.coralClaro],
  [C[0] - 470, 1410, COL.mostaza],
  [C[0] + 470, 1410, COL.mostaza],
  [C[0], 1690, COL.mostaza],
  [C[0] - 480, 60, COL.coralClaro],
  [C[0] + 480, 60, COL.coralClaro],
];

/** Electrones sueltos que aparecen aquí y allá hasta formar la nube. */
const Destellos: React.FC<{x: number; y: number; t: number; a: number; b: number}> = ({x, y, t, a, b}) => (
  <g>
    {Array.from({length: Math.floor((b - a) / 0.09)}, (_, i) => {
      const q = (t - a - i * 0.09) / 0.42;
      if (q <= 0 || q >= 1) return null;
      const ang = i * 2.4 + random(`de${i}`) * 0.8;
      const h = 70 + 170 * random(`dh${i}`);
      const [px, py] = [x + Math.cos(ang) * h, y + Math.sin(ang) * h];
      return (
        <g key={i}>
          <circle cx={px} cy={py} r={15 + 50 * q} fill="none" stroke={COL.coralClaro} strokeWidth={6 * (1 - q)} opacity={1 - q} />
          <circle cx={px} cy={py} r={17 * (1 - q * 0.6)} fill="#FFF6DF" opacity={1 - q * q} />
        </g>
      );
    })}
  </g>
);

export const NivelAtomos: React.FC<LevelProps & {frame: number}> = ({d, t, c, frame}) => {
  const a = acercar(t, c);
  const ws = ondas(t, c);
  const respira = Math.sin(t * 2.4) * 5;
  const ya = 800 + a + respira * 0.4;
  const yb = 1220 - a - respira * 0.4;
  const entre = clamp01(a / 60);
  const etiq = sub(t, c.aqui + 0.6, c.aqui + 1) * (1 - sub(t, c.atomo - 0.3, c.atomo));
  const etiq2 = sub(t, c.intentan - 0.6, c.intentan - 0.2) * (1 - sub(t, c.pauli - 0.35, c.pauli - 0.1));
  const cota = sub(t, c.chocan - 0.4, c.chocan + 0.05) * (1 - sub(t, c.atomo - 0.2, c.atomo + 0.05));
  const solo = sub(t, c.atomo - 0.2, c.atomo + 0.2) * (1 - sub(t, c.y_fisica - 0.1, c.y_fisica + 0.3));
  const orilla = sub(t, c.atomo + 0.15, c.orilla - 0.1);
  const rompe = sub(t, c.orilla, c.orilla + 0.7);
  const vecinos = 0.62 * (1 - 0.6 * solo);
  // «es un núcleo»: la nube se dispersa y queda el núcleo; «rodeado por una nube»: vuelve punto por punto
  const llena = sub(t, c.rodeado, c.nube + 0.55);
  const vis = t < c.orilla + 0.3 || t > c.nube + 0.55 ? 1 : t < c.nucleo + 0.05 ? 1 - sub(t, c.orilla + 0.3, c.nucleo) : llena <= 0 ? 0 : 0.004 * 250 ** llena;
  const abre = 1 + 0.55 * smoothstep(sub(t, c.orilla, c.nucleo)) * (t < c.nucleo + 0.05 ? 1 : 0);
  const late = sub(t, c.nucleo - 0.05, c.nucleo + 0.6);
  // al entrar, cada nube se infla desde su núcleo
  const nace = (i: number) => smoothstep(sub(d, 0.1 + i * 0.045, 0.6 + i * 0.045));
  return (
    <g>
      {/* polvo de fondo que flota */}
      {Array.from({length: 60}, (_, i) => {
        const x = ((random(`px${i}`) * 1500 + t * (12 + 26 * random(`pv${i}`))) % 1500) - 210;
        const y = random(`py${i}`) * 2100 - 90 + Math.sin(t * 0.9 + i) * 22;
        return <circle key={i} cx={x} cy={y} r={2.5 + 3 * random(`pr${i}`)} fill="#FFF6DF" opacity={0.1 + 0.22 * (0.5 + 0.5 * Math.sin(t * 3 + i * 1.7))} />;
      })}
      <g opacity={vecinos}>
        {VECINOS.map(([x, y, col], i) => {
          // las filas vecinas siguen el empujón con un poco de retraso
          const lejos = Math.abs(y - C[1]) > 500 || Math.abs(x - C[0]) > 475;
          const [ox, oy] = empuja(x, y, ws);
          const s = y < C[1] ? 1 : -1;
          const vx = x + ox * 0.8 + Math.sin(t * 1.9 + i * 2) * 9;
          const vy = y + oy * 0.8 + s * acercar(t - (lejos ? 0.2 : 0.1), c) * (lejos ? 0.35 : 0.6) + Math.cos(t * 2.3 + i * 1.3) * 9;
          const na = nace(i + 1);
          return (
            <g key={i}>
              <Nube x={vx} y={vy} r={250 * (0.2 + 0.8 * na)} n={420} color={col} frame={frame} o={na} seed={`v${i}`} ws={ws} />
              <g opacity={na}>
                <Nucleo x={vx} y={vy} />
              </g>
            </g>
          );
        })}
      </g>
      <Nube x={C[0]} y={ya} r={325 * (0.2 + 0.8 * nace(0))} n={1900} color={COL.coralClaro} frame={frame} o={nace(0)} muro={C[1] - 7 + 420 * solo} dir={1} seed="A" vis={vis} abre={abre} ws={ws} />
      <Nube x={C[0]} y={yb} r={325 * (0.2 + 0.8 * nace(0))} n={1900} color={COL.mostaza} frame={frame} o={nace(0) * (1 - 0.75 * solo)} muro={C[1] + 7 - 420 * solo} dir={-1} seed="B" ws={ws} />
      <Nucleo x={C[0]} y={ya} r={11 + 13 * Math.sin(Math.PI * late) + 5 * solo * (t > c.nucleo ? 1 : 0)} />
      <g opacity={1 - 0.75 * solo}>
        <Nucleo x={C[0]} y={yb} />
      </g>
      {/* línea que ninguna nube cruza: tiembla más mientras más se aprietan */}
      {entre > 0.25 && (
        <Ink
          pts={Array.from({length: 9}, (_, i) => [230 + i * 77.5, C[1] + Math.sin(t * 38 + i * 1.9) * 9 * clamp01((a - 45) / 60)] as P)}
          w={5 + 7 * entre}
          color="#FFF6DF"
          opacity={entre}
          seed="muro"
        />
      )}
      {/* rebotes: frente de onda, destello y flechas que crecen con el apretón */}
      {([[c.rechazan, 2], [c.pauli2, 3]] as Array<[number, number]>).map(([tg, nivel]) => {
        const g = sub(t, tg - 0.03, tg + 0.45);
        const antes = t < tg && t > tg - 1.2 ? clamp01((a - 25) / 75) : 0;
        const largo = antes ? 40 + 130 * antes : 170 + 130 * smoothstep(g);
        const of = antes ? sub(antes, 0, 0.3) : g > 0 ? 1 - g ** 3 : 0;
        return (
          <g key={nivel}>
            {g > 0 && g < 1 && (
              <g>
                {[0, 0.16].map((r0) => {
                  const q = clamp01((g - r0) / (1 - r0));
                  return q > 0 && <Ink key={r0} pts={ellipse(C[0], C[1], 60 + q * 520, 40 + q * 470)} closed w={(7 + nivel * 2) * (1 - q)} color="#FFF6DF" opacity={0.6 * (1 - q)} twice={false} seed={`fr${nivel}${r0}`} amp={5} />;
                })}
                {[-1, 1].flatMap((s) =>
                  [-0.42, -0.2, 0, 0.2, 0.42].map((an) => {
                    const [vx, vy] = [Math.cos(an) * s, Math.sin(an)];
                    const r0 = 210 + smoothstep(g) * 170;
                    return <Ink key={`${s}${an}`} pts={[[C[0] + vx * r0, C[1] + vy * r0], [C[0] + vx * (r0 + 90), C[1] + vy * (r0 + 90)]]} raw w={12} color="#FFF6DF" opacity={1 - g} twice={false} seed={`gol${s}${an}`} />;
                  }),
                )}
              </g>
            )}
            {of > 0 &&
              (nivel === 3 ? [330, 750] : [850]).map((x) => (
                <g key={x} opacity={of}>
                  <Arrow a={[x, C[1] - 34]} b={[x, C[1] - 34 - largo]} bend={0} color={COL.noche} w={38} head={50} seed={`fa${x}`} />
                  <Arrow a={[x, C[1] + 34]} b={[x, C[1] + 34 + largo]} bend={0} color={COL.noche} w={38} head={50} seed={`fb${x}`} />
                  <Arrow a={[x, C[1] - 34]} b={[x, C[1] - 34 - largo]} bend={0} color={COL.coralClaro} w={20} head={50} seed={`fa${x}`} />
                  <Arrow a={[x, C[1] + 34]} b={[x, C[1] + 34 + largo]} bend={0} color={COL.mostaza} w={20} head={50} seed={`fb${x}`} />
                </g>
              ))}
          </g>
        );
      })}
      {[etiq, etiq2].map((e, i) => (
        <g key={i}>
          <Txt x={226} y={880 + a * 0.5} size={86} color={COL.coralClaro} o={e} halo={COL.noche}>tu dedo</Txt>
          <Txt x={226} y={1190 - a * 0.5} size={86} color={COL.mostaza} o={e} halo={COL.noche}>la mesa</Txt>
        </g>
      ))}
      {/* cota entre núcleos */}
      {cota > 0 && (
        <g>
          <Ink pts={[[C[0] + 20, ya], [800, ya]]} raw w={4} color="#FFF6DF" draw={cota} opacity={0.7} seed="ct1" twice={false} />
          <Ink pts={[[C[0] + 20, yb], [800, yb]]} raw w={4} color="#FFF6DF" draw={cota} opacity={0.7} seed="ct2" twice={false} />
          <Arrow a={[770, C[1] - 62]} b={[770, ya + 8]} bend={0} color="#FFF6DF" w={6} draw={cota} seed="ct3" />
          <Arrow a={[770, C[1] + 62]} b={[770, yb - 8]} bend={0} color="#FFF6DF" w={6} draw={cota} seed="ct4" />
          <Txt x={776} y={C[1] + 28} size={98} color="#FFF6DF" halo={COL.noche} o={sub(cota, 0.4, 0.9)} rot={-4}>0.3 nm</Txt>
        </g>
      )}
      {/* un átomo no tiene orilla: el contorno se traza y se rompe en pedazos */}
      {solo > 0 && (
        <g opacity={solo}>
          {rompe <= 0 && <Ink pts={ellipse(C[0], ya, 250, 250)} closed w={9} color="#FFF6DF" draw={orilla} seed="orilla" />}
          {rompe > 0 && rompe < 1 &&
            Array.from({length: 18}, (_, i) => {
              const an = (i / 18) * Math.PI * 2;
              const vuela = 1 - (1 - rompe) ** 2;
              const r0 = 250 + vuela * (90 + 170 * random(`or${i}`));
              const tw = (random(`ot${i}`) - 0.5) * 3 * vuela;
              const [mx, my] = [C[0] + Math.cos(an) * r0, ya + Math.sin(an) * r0 + 90 * vuela * vuela];
              const L = 40;
              const dir: P = [-Math.sin(an + tw), Math.cos(an + tw)];
              return <Ink key={i} pts={[[mx - dir[0] * L, my - dir[1] * L], [mx + Math.cos(an) * 7, my + Math.sin(an) * 7], [mx + dir[0] * L, my + dir[1] * L]]} w={9} color="#FFF6DF" opacity={1 - rompe ** 2} twice={false} seed={`pe${i}`} />;
            })}
          {[0, 0.25].map((r0) => {
            const q = sub(late, r0, r0 + 0.75);
            return q > 0 && q < 1 && <circle key={r0} cx={C[0]} cy={ya} r={24 + q * 130} fill="none" stroke="#FFF6DF" strokeWidth={8 * (1 - q)} opacity={1 - q} />;
          })}
          <Destellos x={C[0]} y={ya} t={t} a={c.rodeado} b={c.nube + 0.5} />
          <Arrow a={[708, 1012]} b={[C[0] + 26, ya + 22]} bend={0.15} color="#FFF6DF" w={5} head={20} draw={sub(t, c.nucleo - 0.1, c.nucleo + 0.3)} seed="fn" />
          <Txt x={712} y={1076} size={70} color="#FFF6DF" halo={COL.noche} o={sub(t, c.nucleo, c.nucleo + 0.3)}>núcleo</Txt>
          <Arrow a={[380, 1096]} b={[C[0] - 128, ya + 96]} bend={-0.15} color={COL.coralClaro} w={5} head={20} draw={sub(t, c.nube - 0.1, c.nube + 0.3)} seed="fe" />
          <Txt x={408} y={1158} size={70} color={COL.coralClaro} halo={COL.noche} o={sub(t, c.nube, c.nube + 0.3)}>nube de electrones</Txt>
        </g>
      )}
    </g>
  );
};
