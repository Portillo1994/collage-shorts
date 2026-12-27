import React, {useMemo} from 'react';
import {Easing, interpolate, random, useCurrentFrame, useVideoConfig} from 'remotion';
import type {CrowdLayer, Dance, PersonAct, PersonFace, PersonLayer, PersonLook, PersonPose, Side} from '../types';
import {clamp} from '../lib/anim';
import {useBeat} from '../lib/beat';
import {neon} from '../theme';
import {dotsPath} from './Neon';

/**
 * Personas del estilo neon: muñecos cabezones de figuras simples, con trama de puntos y brillos.
 * Diseño propio y armable: piel, pelo, ropa, accesorios, gesto y pose salen del JSON (tipo PersonLook).
 * Lienzo interno 360×760; los pies tocan y=748.
 */

const VW = 360;
const VH = 760;
const HEAD = 'M180,64 C246,64 276,108 276,166 C276,228 236,268 180,268 C124,268 84,228 84,166 C84,108 114,64 180,64 Z';
/** cabello visto desde atrás */
const NAPE = 'M180,56 C248,56 282,104 281,166 C280,216 262,240 236,252 Q180,268 124,252 C98,240 80,216 79,166 C78,104 112,56 180,56 Z';
const INK = '#17122e';

const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
/** mezcla dos colores #rrggbb */
const mix = (a: string, b: string, k: number) => {
  const [x, y] = [rgb(a), rgb(b)];
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join('')}`;
};
const dark = (c: string, k = 0.6) => mix(c, '#150c30', k);

type Box = [number, number, number, number]; // x, y, ancho, alto
const PlainCtx = React.createContext(false);

/** Una pieza: color plano + puntos que crecen hacia la sombra (abajo a la derecha) + brillo. */
const Part: React.FC<{id: string; d: string; fill: string; box: Box; gloss?: [number, number]; flip?: boolean; k?: number; drop?: boolean}> = ({id, d, fill, box, gloss, flip, k = 0, drop}) => {
  const plain = React.useContext(PlainCtx);
  const [x, y, w, h] = box;
  const dots = useMemo(() => (plain ? '' : dotsPath(w, h, 8.5, (u, v) => ((flip ? 1 - u : u) * 0.85 + v * 0.6 - 0.72 + k) * 1.5)), [plain, w, h, flip, k]);
  return (
    <g>
      {drop && <path d={d} transform={`translate(${flip ? 5 : -5},6)`} fill={INK} opacity={0.35} />}
      <path d={d} fill={fill} />
      {dots && (
        <>
          <clipPath id={id}>
            <path d={d} />
          </clipPath>
          <g clipPath={`url(#${id})`}>
            <path d={dots} transform={`translate(${x},${y})`} fill={dark(fill)} opacity={0.75} />
          </g>
        </>
      )}
      {gloss && <ellipse cx={gloss[0]} cy={gloss[1]} rx={13} ry={5.5} transform={`rotate(${flip ? 35 : -35} ${gloss[0]} ${gloss[1]})`} fill="#fff" opacity={0.5} />}
    </g>
  );
};

/** cápsula vertical centrada en x=0, de y0 a y1 */
const pill = (w: number, y0: number, y1: number, w2 = w) => {
  const [a, b] = [w / 2, w2 / 2];
  return `M${-a},${y0 + a} A${a},${a} 0 0,1 ${a},${y0 + a} L${b},${y1 - b} A${b},${b} 0 0,1 ${-b},${y1 - b} Z`;
};

/* ------------------------------------------------------------------ poses */

type Arms = [number, number, number, number]; // hombro y codo de la izquierda de la pantalla, hombro y codo de la derecha
/** 0 = colgando; hombro positivo = hacia afuera; codo positivo = sigue doblando hacia afuera y arriba */
const POSES: Record<PersonPose, Arms> = {
  idle: [9, -10, 9, -10],
  wave: [9, -10, 118, 48],
  point: [9, -10, 88, 4],
  'point-up': [9, -10, 150, 26],
  think: [16, -78, 75, 161],
  cheer: [146, 20, 146, 20],
  shrug: [30, 96, 30, 96],
  worry: [100, 120, 100, 120],
  hold: [24, -86, 24, -86],
  hips: [50, -100, 50, -100],
  reach: [14, -22, 80, -8],
  clap: [22, -112, 22, -112],
  crossed: [-12, -88, -12, -88],
  listen: [9, -10, 100, 120],
  startle: [74, 66, 74, 66],
};

/** De perfil: los dos brazos van hacia adelante. */
const SIDE_POSES: Record<PersonPose, Arms> = {
  ...(Object.fromEntries(Object.entries(POSES).map(([k, v]) => [k, v.map((n, i) => (i % 2 ? Math.abs(n) : n))])) as Record<PersonPose, Arms>),
  idle: [2, 12, 4, 12],
  hips: [-45, 100, -45, 100],
  crossed: [16, 84, 20, 78],
  clap: [42, 52, 46, 46],
  think: [12, 88, 40, 130],
  shrug: [34, 72, 40, 78],
};

/** Peso del cuerpo en cada pose, en grados (+ = hacia la derecha de la pantalla, el lado del brazo que actúa). */
const LEAN: Partial<Record<PersonPose, number>> = {point: 3, 'point-up': 2, wave: 2, reach: 7, think: -2, listen: 4, worry: -2};

const UP = 92; // brazo
const FORE = 90; // antebrazo

const Arm: React.FC<{side: 1 | -1; a: number; b: number; look: PersonLook; id: string; finger?: boolean; open?: boolean}> = ({side, a, b, look, id, finger, open}) => {
  const flip = side < 0;
  const suit = look.outfit === 'spacesuit';
  const long = look.outfit !== 'tee' && look.outfit !== 'dress';
  const skin = look.skin ?? '#c98a5b';
  const cloth = suit ? '#eceaff' : look.outfit === 'labcoat' ? '#f4f3ff' : (look.top ?? neon.orange);
  const c = long ? cloth : skin;
  const hand = suit ? neon.orange : skin;
  return (
    <g transform={flip ? 'translate(360,0) scale(-1,1)' : undefined}>
      <g transform={`translate(258,316) rotate(${-a})`}>
        <Part id={`${id}u`} d={pill(46, -23, UP + 21, 42)} fill={c} box={[-26, -26, 52, UP + 50]} flip={flip} drop />
        <g transform={`translate(0,${UP}) rotate(${-b})`}>
          <g transform={`translate(0,${FORE})`}>
            {finger && <rect x={-9} y={8} width={17} height={44} rx={8.5} fill={hand} />}
            {open && [-21, -7, 7, 20].map((r, i) => <rect key={r} x={-6} y={12} width={12} height={i === 1 || i === 2 ? 38 : 33} rx={6} transform={`rotate(${-r})`} fill={hand} />)}
            <ellipse cx={open ? -22 : -17} cy={2} rx={open ? 7 : 9} ry={open ? 19 : 15} transform={`rotate(${open ? 48 : 24} -17 2)`} fill={hand} />
            <Part id={`${id}h`} d="M-21,4 C-21,-12 21,-12 21,4 C21,24 12,32 0,32 C-12,32 -21,24 -21,4 Z" fill={hand} box={[-22, -12, 44, 46]} flip={flip} k={0.05} />
          </g>
          <Part id={`${id}f`} d={pill(42, -21, FORE + 8, 38)} fill={c} box={[-26, -26, 52, FORE + 40]} flip={flip} />
          {long && <rect x={-21} y={FORE - 8} width={42} height={15} rx={7} fill={suit ? '#8d87cf' : dark(c, 0.22)} />}
        </g>
        {!long && <Part id={`${id}s`} d="M-28,0 A28,28 0 0,1 28,0 L30,50 Q0,62 -30,50 Z" fill={look.top ?? neon.orange} box={[-32, -30, 64, 94]} gloss={[-6, -6]} flip={flip} />}
        {long && <ellipse cx={-6} cy={-4} rx={11} ry={5} transform="rotate(-35 -6 -4)" fill="#fff" opacity={0.45} />}
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ pelo */

const CAP = 'M80,172 C70,92 118,46 184,47 C250,48 290,94 280,172 C272,140 258,124 236,112';
const HairBack: React.FC<{look: PersonLook; id: string; c: string}> = ({look, id, c}) => {
  switch (look.hair) {
    case 'afro':
      return <Part id={`${id}b`} d="M180,8 C250,2 318,56 316,140 C318,196 286,236 246,240 L114,240 C74,236 42,196 44,140 C42,56 110,2 180,8 Z" fill={c} box={[40, 4, 280, 240]} gloss={[104, 62]} />;
    case 'long':
      return <Part id={`${id}b`} d="M180,48 C262,46 296,104 292,180 C290,250 304,300 296,352 C262,372 98,372 64,352 C56,300 70,250 68,180 C64,104 98,46 180,48 Z" fill={dark(c, 0.12)} box={[56, 44, 248, 330]} />;
    case 'bob':
      return <Part id={`${id}b`} d="M180,46 C266,44 298,104 296,186 C296,226 298,250 290,272 C256,284 104,284 70,272 C62,250 64,226 64,186 C62,104 94,44 180,46 Z" fill={dark(c, 0.12)} box={[60, 42, 240, 244]} />;
    case 'bun':
      return <Part id={`${id}b`} d="M180,-14 C212,-14 230,8 230,34 C230,58 210,76 180,76 C150,76 130,58 130,34 C130,8 148,-14 180,-14 Z" fill={c} box={[128, -16, 104, 94]} gloss={[158, 10]} />;
    default:
      return null;
  }
};

const HairFront: React.FC<{look: PersonLook; id: string; c: string}> = ({look, id, c}) => {
  const box: Box = [70, 34, 220, 145];
  switch (look.hair ?? 'short') {
    case 'bald':
      return null;
    case 'buzz':
      return <Part id={`${id}t`} d="M84,150 C84,92 124,56 180,56 C236,56 276,92 276,150 C262,112 232,100 180,100 C128,100 98,112 84,150 Z" fill={c} box={box} />;
    case 'side':
      return <Part id={`${id}t`} d={`${CAP} C196,130 146,126 116,92 C112,122 92,136 80,172 Z`} fill={c} box={box} gloss={[132, 74]} />;
    case 'curly':
      return (
        <g>
          {[[92, 138, 24], [98, 100, 28], [128, 70, 31], [170, 54, 33], [214, 62, 31], [250, 90, 29], [270, 132, 24], [146, 98, 24], [190, 92, 25], [228, 108, 22]].map(([x, y, r], i) => (
            <Part key={i} id={`${id}t${i}`} d={`M${x - r},${y} a${r},${r} 0 1,0 ${2 * r},0 a${r},${r} 0 1,0 ${-2 * r},0 Z`} fill={i % 3 === 1 ? mix(c, '#ffffff', 0.08) : c} box={[x - r, y - r, 2 * r, 2 * r]} />
          ))}
          <ellipse cx={140} cy={62} rx={13} ry={5.5} transform="rotate(-35 140 62)" fill="#fff" opacity={0.45} />
        </g>
      );
    case 'afro':
      return <path d="M78,170 C70,88 116,52 180,52 C244,52 290,88 282,170 C268,126 234,110 180,110 C126,110 92,126 78,170 Z" fill={c} />;
    case 'long':
    case 'bob':
      return <Part id={`${id}t`} d="M76,190 C64,96 112,46 180,46 C248,46 296,96 284,190 C278,146 236,136 196,88 C166,136 88,142 76,190 Z" fill={c} box={[66, 40, 230, 155]} gloss={[126, 80]} />;
    case 'bun':
      return <Part id={`${id}t`} d="M80,164 C74,92 118,48 180,48 C242,48 286,92 280,164 C268,116 232,98 180,98 C128,98 92,116 80,164 Z" fill={c} box={box} gloss={[128, 74]} />;
    case 'braid':
      return (
        <g>
          <Part id={`${id}t`} d="M78,184 C68,94 114,46 180,46 C246,46 292,94 282,184 C274,136 250,112 222,96 C196,128 110,130 78,184 Z" fill={c} box={[66, 40, 230, 150]} gloss={[126, 78]} />
          {[0, 1, 2, 3, 4].map((i) => (
            <Part key={i} id={`${id}z${i}`} d={`M${82 - i * 2},${206 + i * 32} c-22,4 -26,30 -4,40 c14,4 30,-4 30,-20 c0,-14 -12,-22 -26,-20 Z`} fill={i % 2 ? mix(c, '#ffffff', 0.1) : c} box={[50, 200 + i * 32, 62, 50]} />
          ))}
          <rect x={60} y={364} width={36} height={13} rx={6} fill={neon.lime} />
          <path d="M64,376 Q60,402 74,412 Q92,402 92,376 Z" fill={c} />
        </g>
      );
    default:
      return <Part id={`${id}t`} d={`${CAP} C214,100 206,118 184,112 C160,106 148,120 126,112 C104,122 90,142 80,172 Z`} fill={c} box={box} gloss={[130, 76]} />;
  }
};

/* ------------------------------------------------------------------ cara */

const BROWS: Record<PersonFace, [number, number]> = {happy: [0, 0], grin: [-6, 0], neutral: [2, 0], talk: [-2, 0], surprised: [-15, -4], worried: [-5, 16], sad: [0, 14], angry: [7, -17]};

const Mouth: React.FC<{face: PersonFace; open: number}> = ({face, open}) => {
  const line = {fill: 'none', stroke: '#6b1620', strokeWidth: 7, strokeLinecap: 'round' as const};
  switch (face) {
    case 'grin':
      return (
        <g>
          <path d="M144,212 Q180,222 216,212 Q212,252 180,252 Q148,252 144,212 Z" fill="#6b1620" />
          <path d="M149,215 Q180,224 211,215 L208,226 Q180,233 152,226 Z" fill="#fff" />
        </g>
      );
    case 'talk':
      return (
        <g>
          <ellipse cx={180} cy={226} rx={24 - open * 5} ry={4 + open * 16} fill="#6b1620" />
          {open > 0.45 && <ellipse cx={180} cy={231 + open * 4} rx={12} ry={6} fill="#ff6b5a" />}
        </g>
      );
    case 'surprised':
      return <ellipse cx={180} cy={232} rx={15} ry={19} fill="#6b1620" />;
    case 'neutral':
      return <path d="M158,226 L202,226" {...line} />;
    case 'worried':
      return <path d="M152,230 Q163,218 174,228 T196,228 T210,226" {...line} />;
    case 'sad':
      return <path d="M154,236 Q180,214 206,236" {...line} />;
    case 'angry':
      return <path d="M156,234 Q180,220 204,232" {...line} />;
    default:
      return <path d="M148,216 Q180,246 212,216" {...line} />;
  }
};

const Face: React.FC<{look: PersonLook; face: PersonFace; gaze: [number, number]; blink: number; open: number; hair: string}> = ({look, face, gaze, blink, open, hair}) => {
  const skin = look.skin ?? '#c98a5b';
  const [by, ba] = BROWS[face];
  const big = face === 'surprised' ? 1.14 : 1;
  const beard = look.beard;
  return (
    <g transform={`translate(${gaze[0] * 9},${gaze[1] * 6})`}>
      {beard === 'full' && <path d="M85,176 C86,238 126,270 180,270 C234,270 274,238 275,176 C262,204 236,198 214,200 C196,190 164,190 146,200 C124,198 98,204 85,176 Z M142,214 Q180,204 218,214 Q216,250 180,252 Q144,250 142,214 Z" fillRule="evenodd" fill={hair} transform={`translate(${-gaze[0] * 7},${-gaze[1] * 6})`} />}
      {beard === 'goatee' && <path d="M152,238 Q180,250 208,238 Q206,274 180,276 Q154,274 152,238 Z" fill={hair} />}
      <g fill={mix(skin, '#ff4a3a', 0.4)} opacity={0.5}>
        <circle cx={114} cy={204} r={15} />
        <circle cx={246} cy={204} r={15} />
      </g>
      {[-1, 1].map((s) => (
        <g key={s} transform={`translate(${180 + s * 41},166)`}>
          {blink >= 0.55 && <path d="M-24,2 Q0,16 24,2" fill="none" stroke={INK} strokeWidth={6} strokeLinecap="round" />}
          <g transform={`scale(${big},${big * Math.max(0.07, 1 - blink)})`} opacity={blink >= 0.55 ? 0 : 1}>
            <ellipse rx={25} ry={28} fill="#fff" />
            <g transform={`translate(${gaze[0] * 9},${gaze[1] * 10})`}>
              <circle r={face === 'surprised' ? 12 : 15} fill={look.eyes ?? '#3a2a6b'} />
              <circle r={face === 'surprised' ? 7 : 9} fill="#0b0918" />
              <circle cx={-5} cy={-6} r={4.5} fill="#fff" />
            </g>
          </g>
          {/* párpado: distingue el gesto y evita la mirada fija */}
          {blink < 0.5 && face !== 'surprised' && <path d="M-27,-9 C-22,-32 22,-32 27,-9 C16,-21 -16,-21 -27,-9 Z" fill={dark(skin, 0.24)} />}
          {look.lashes && blink < 0.5 && <path d={s < 0 ? 'M-25,-13 L-36,-22 M-20,-20 L-28,-31' : 'M25,-13 L36,-22 M20,-20 L28,-31'} stroke={INK} strokeWidth={5} strokeLinecap="round" />}
          <path d="M-22,0 Q0,-11 22,0" transform={`translate(0,${-39 + by}) rotate(${ba * s})`} fill="none" stroke={look.hair === 'bald' && !look.beard ? dark(skin, 0.5) : dark(hair, 0.15)} strokeWidth={9} strokeLinecap="round" />
        </g>
      ))}
      <ellipse cx={180} cy={193} rx={13} ry={10} fill={dark(skin, 0.2)} />
      <ellipse cx={176} cy={189} rx={5} ry={3} fill="#fff" opacity={0.45} />
      {beard === 'mustache' && <path d="M180,204 C166,196 136,204 128,222 C148,224 170,222 180,214 C190,222 212,224 232,222 C224,204 194,196 180,204 Z" fill={hair} />}
      <g transform={beard === 'mustache' ? 'translate(0,8)' : undefined}>
        <Mouth face={face} open={open} />
      </g>
      {look.glasses && (
        <g fill="rgba(190,205,255,0.16)" stroke={look.glassesColor ?? INK} strokeWidth={7}>
          {look.glasses === 'round' ? (
            <>
              <circle cx={139} cy={167} r={35} />
              <circle cx={221} cy={167} r={35} />
            </>
          ) : (
            <>
              <rect x={101} y={137} width={72} height={58} rx={14} />
              <rect x={187} y={137} width={72} height={58} rx={14} />
            </>
          )}
          <path d="M173,162 Q180,156 187,162 M103,160 L86,156 M257,160 L274,156" fill="none" />
        </g>
      )}
    </g>
  );
};

/** Rasgos de perfil, viendo a la derecha: un ojo, media boca, oreja al centro, nariz que sobresale y pelo atrás. */
const Profile: React.FC<{look: PersonLook; face: PersonFace; gaze: [number, number]; blink: number; open: number; hair: string; id: string}> = ({look, face, gaze, blink, open, hair, id}) => {
  const skin = look.skin ?? '#c98a5b';
  const [by, ba] = BROWS[face];
  const beard = look.beard;
  return (
    <g>
      {look.hair !== 'bald' && look.hair !== 'afro' && <Part id={`${id}r`} d="M192,60 C120,58 80,104 80,168 C80,214 102,250 140,264 C152,232 148,204 154,176 C162,140 186,118 218,104 Z" fill={hair} box={[78, 56, 142, 210]} k={0.05} />}
      <path d="M264,160 C276,166 294,178 292,192 C290,204 274,206 262,200 Z" fill={skin} />
      <ellipse cx={284} cy={186} rx={5} ry={4} fill="#fff" opacity={0.4} />
      {beard === 'full' && <path d="M152,190 C146,240 168,268 196,268 C240,266 268,238 273,206 C260,196 244,200 232,204 C212,204 200,212 190,206 C178,204 164,206 152,190 Z" fill={hair} />}
      {beard === 'goatee' && <path d="M204,242 Q230,248 254,232 Q246,268 214,270 Q202,264 204,242 Z" fill={hair} />}
      <circle cx={210} cy={206} r={14} fill={mix(skin, '#ff4a3a', 0.4)} opacity={0.5} />
      <g transform="translate(232,166)">
        {blink >= 0.55 && <path d="M-20,2 Q2,16 22,1" fill="none" stroke={INK} strokeWidth={6} strokeLinecap="round" />}
        <g transform={`scale(${face === 'surprised' ? 1.12 : 1},${(face === 'surprised' ? 1.12 : 1) * Math.max(0.07, 1 - blink)})`} opacity={blink >= 0.55 ? 0 : 1}>
          <ellipse rx={21} ry={28} fill="#fff" />
          <g transform={`translate(${5 + gaze[0] * 5},${gaze[1] * 10})`}>
            <ellipse rx={12} ry={15} fill={look.eyes ?? '#3a2a6b'} />
            <ellipse rx={7} ry={9} fill="#0b0918" />
            <circle cx={-4} cy={-6} r={4} fill="#fff" />
          </g>
        </g>
        {blink < 0.5 && face !== 'surprised' && <path d="M-23,-9 C-18,-32 19,-32 23,-9 C14,-21 -14,-21 -23,-9 Z" fill={dark(skin, 0.24)} />}
        {look.lashes && blink < 0.5 && <path d="M21,-13 L33,-21 M16,-20 L25,-30" stroke={INK} strokeWidth={5} strokeLinecap="round" />}
        <path d="M-20,0 Q2,-11 22,0" transform={`translate(0,${-39 + by}) rotate(${ba})`} fill="none" stroke={look.hair === 'bald' && !beard ? dark(skin, 0.5) : dark(hair, 0.15)} strokeWidth={9} strokeLinecap="round" />
      </g>
      {beard === 'mustache' && <path d="M268,206 C250,196 222,202 212,222 C234,226 258,224 268,214 Z" fill={hair} />}
      <g transform={`translate(${beard === 'mustache' ? '232,234' : '234,226'}) scale(0.62,0.95) translate(-180,-226)`}>
        <Mouth face={face} open={open} />
      </g>
      <ellipse cx={160} cy={178} rx={17} ry={23} fill={dark(skin, 0.06)} />
      <ellipse cx={162} cy={180} rx={8} ry={12} fill={dark(skin, 0.28)} />
      {look.glasses && (
        <g fill="rgba(190,205,255,0.16)" stroke={look.glassesColor ?? INK} strokeWidth={7}>
          {look.glasses === 'round' ? <circle cx={233} cy={167} r={33} /> : <rect x={202} y={138} width={62} height={58} rx={14} />}
          <path d="M200,163 L166,166" fill="none" />
        </g>
      )}
    </g>
  );
};

/* ------------------------------------------------------------------ ropa */

const TORSO = 'M132,288 C150,280 210,280 228,288 C262,294 268,318 268,346 L272,486 C272,512 254,520 180,520 C106,520 88,512 88,486 L92,346 C92,318 98,294 132,288 Z';

const Torso: React.FC<{look: PersonLook; id: string}> = ({look, id}) => {
  const top = look.top ?? neon.orange;
  const skin = look.skin ?? '#c98a5b';
  const box: Box = [86, 280, 188, 242];
  switch (look.outfit) {
    case 'labcoat':
      return (
        <g>
          <Part id={`${id}o`} d="M132,288 C150,280 210,280 228,288 C262,294 268,318 268,346 L284,600 Q232,614 184,606 L180,520 L176,606 Q128,614 76,600 L92,346 C92,318 98,294 132,288 Z" fill="#f4f3ff" box={[74, 280, 212, 334]} gloss={[116, 322]} />
          <path d="M146,284 L180,430 L214,284 Q180,276 146,284 Z" fill={top} />
          <path d="M146,284 L180,436 L132,372 L144,346 L124,338 L132,288 Z M214,284 L180,436 L228,372 L216,346 L236,338 L228,288 Z" fill="#d9d6f5" />
          <path d="M180,436 L180,520" stroke="#b9b4e6" strokeWidth={5} />
          <rect x={212} y={402} width={42} height={40} rx={5} fill="#e3e0fa" stroke="#b9b4e6" strokeWidth={4} />
          <path d="M224,392 L224,414 M236,396 L236,414" stroke={neon.blue} strokeWidth={6} strokeLinecap="round" />
        </g>
      );
    case 'spacesuit':
      return (
        <g>
          <Part id={`${id}o`} d={TORSO} fill="#eceaff" box={box} gloss={[116, 322]} />
          <rect x={126} y={352} width={108} height={84} rx={12} fill="#8d87cf" />
          <rect x={138} y={364} width={50} height={32} rx={5} fill={neon.night} />
          <path d="M145,386 L156,374 L166,384 L181,370" stroke={neon.lime} strokeWidth={4} fill="none" />
          <circle cx={208} cy={380} r={11} fill={neon.orange} />
          <path d="M140,416 L176,416 M190,416 L220,416" stroke="#fff" strokeWidth={8} strokeLinecap="round" />
          <path d="M90,476 L270,476" stroke={neon.orange} strokeWidth={14} />
        </g>
      );
    case 'dress':
      return (
        <g>
          <Part id={`${id}o`} d="M132,288 C150,280 210,280 228,288 C258,294 262,318 258,346 L252,420 L296,604 Q180,640 64,604 L108,420 L102,346 C98,318 102,294 132,288 Z" fill={top} box={[62, 280, 236, 344]} gloss={[122, 322]} />
          <path d="M108,420 Q180,440 252,420" stroke={dark(top, 0.35)} strokeWidth={11} fill="none" />
          <path d="M146,283 Q180,322 214,283 Z" fill={dark(skin, 0.1)} />
        </g>
      );
    case 'shirt':
      return (
        <g>
          <Part id={`${id}o`} d={TORSO} fill={top} box={box} gloss={[116, 322]} />
          <path d="M180,300 L180,516" stroke={dark(top, 0.25)} strokeWidth={4} />
          {look.tie ? <path d="M168,300 L192,300 L188,318 L200,424 L180,446 L160,424 L172,318 Z" fill={look.tie} /> : [350, 396, 442, 488].map((y) => <circle key={y} cx={180} cy={y} r={5} fill="#fff" />)}
          <path d="M146,280 L180,306 L158,330 L134,290 Z M214,280 L180,306 L202,330 L226,290 Z" fill={mix(top, '#ffffff', 0.45)} />
        </g>
      );
    case 'sweater':
      return (
        <g>
          <Part id={`${id}o`} d={TORSO} fill={top} box={box} gloss={[116, 322]} />
          <path d="M91,384 L112,404 L134,384 L157,404 L180,384 L203,404 L226,384 L248,404 L269,384" fill="none" stroke={mix(top, '#ffffff', 0.6)} strokeWidth={9} strokeLinejoin="round" />
          <path d="M90,492 Q180,506 270,492 L268,508 Q180,528 92,508 Z" fill={dark(top, 0.25)} />
          <path d="M142,284 Q180,304 218,284" stroke={dark(top, 0.25)} strokeWidth={15} strokeLinecap="round" fill="none" />
        </g>
      );
    default:
      return (
        <g>
          <Part id={`${id}o`} d={TORSO} fill={top} box={box} gloss={[116, 322]} />
          <path d="M146,283 Q180,314 214,283 Z" fill={dark(skin, 0.1)} />
          <path d="M144,284 Q180,318 216,284" stroke={dark(top, 0.25)} strokeWidth={8} fill="none" strokeLinecap="round" />
        </g>
      );
  }
};

const Leg: React.FC<{side: 1 | -1; lift: number; look: PersonLook; id: string}> = ({side, lift, look, id}) => {
  const x = 180 + side * 43;
  const suit = look.outfit === 'spacesuit';
  const c = suit ? '#eceaff' : look.outfit === 'dress' ? (look.skin ?? '#c98a5b') : (look.bottom ?? '#3b3f8f');
  const w = look.outfit === 'dress' ? 25 : 34;
  const y1 = 712 - lift;
  const shoe = suit ? neon.orange : (look.shoes ?? '#2a2550');
  return (
    <g>
      <Part id={`${id}l`} d={`M${x - w - 2},490 L${x + w + 2},490 L${x + w - 3},${y1} L${x - w + 3},${y1} Z`} fill={c} box={[x - w - 4, 490, 2 * w + 8, 226]} gloss={[x - 12, 540]} />
      {suit && <rect x={x - w} y={600 - lift * 0.5} width={w * 2} height={12} fill={neon.orange} />}
      <Part id={`${id}z`} d={`M${x - 34},${y1 + 30} L${x - 34},${y1 + 12} C${x - 34},${y1 - 14} ${x + 34},${y1 - 14} ${x + 34},${y1 + 12} L${x + 34},${y1 + 30} Z`} fill={shoe} box={[x - 36, y1 - 12, 72, 44]} />
      <rect x={x - 38} y={y1 + 26} width={76} height={11} rx={5} fill="#fff" />
    </g>
  );
};

const Prop: React.FC<{kind: NonNullable<PersonLook['prop']>; t: number}> = ({kind, t}) => {
  switch (kind) {
    case 'phone':
      return (
        <g>
          <rect x={146} y={388} width={68} height={112} rx={13} fill="#3f51ff" stroke="#fff" strokeWidth={6} />
          <path d="M158,406 L158,440" stroke="#fff" strokeWidth={4} strokeLinecap="round" opacity={0.7} />
        </g>
      );
    case 'flask':
      return (
        <g transform="translate(0,-34)">
          <path d="M164,356 L196,356 L196,404 L236,478 Q240,496 220,496 L140,496 Q120,496 124,478 L164,404 Z" fill="rgba(200,215,255,0.25)" stroke="#fff" strokeWidth={7} strokeLinejoin="round" />
          <path d="M146,444 L214,444 L232,478 Q236,491 220,491 L140,491 Q124,491 128,478 Z" fill={neon.lime} />
          {[0, 1, 2].map((i) => {
            const p = (t * 0.7 + i / 3) % 1;
            return <circle key={i} cx={166 + i * 15 + Math.sin(t * 5 + i) * 4} cy={470 - p * 130} r={5 + i} fill={neon.lime} opacity={1 - p} />;
          })}
        </g>
      );
    case 'book':
      return (
        <g>
          <path d="M180,404 Q146,386 108,396 L108,484 Q146,474 180,492 Q214,474 252,484 L252,396 Q214,386 180,404 Z" fill="#fff" stroke={neon.orange} strokeWidth={9} strokeLinejoin="round" />
          <path d="M180,404 L180,490 M124,416 L164,420 M124,436 L164,440 M196,420 L236,416 M196,440 L236,436" stroke="#8d87cf" strokeWidth={5} />
        </g>
      );
    default:
      return (
        <g>
          <path d="M106,392 L254,392 L254,496 L106,496 Z" fill="#c98f4f" />
          <path d="M168,392 L192,392 L192,430 L168,430 Z" fill="#f0d29a" />
          <path d="M106,392 L254,392" stroke="#fff" strokeWidth={6} opacity={0.6} />
        </g>
      );
  }
};

/* ------------------------------------------------------------------ persona */

const state = (l: {pose?: PersonPose; face?: PersonFace; look?: [number, number]; acts?: PersonAct[]; back?: boolean; side?: Side}, t: number) => {
  let cur = {pose: l.pose ?? 'idle', face: l.face ?? 'happy', look: l.look ?? ([0, 0] as [number, number]), shut: false, back: l.back ?? false, side: l.side, touch: undefined} as unknown as Required<Omit<PersonAct, 'at'>>;
  let prev = cur;
  let since = 99;
  for (const a of l.acts ?? []) {
    if (a.at > t) break;
    prev = cur;
    cur = {pose: a.pose ?? cur.pose, face: a.face ?? cur.face, look: a.look ?? cur.look, shut: a.shut ?? cur.shut, back: a.back ?? cur.back, side: a.side ?? cur.side, touch: a.touch ?? cur.touch};
    since = t - a.at;
  }
  const next = l.acts?.find((a) => a.at > t && a.pose);
  return {cur, prev, since, until: next ? next.at - t : 99};
};

/** Lo que hace una persona, además de cómo es. `heading` = hacia qué lado avanza; `toLocal` = punto del lienzo → dibujo. */
export type Act = {pose?: PersonPose; face?: PersonFace; look?: [number, number]; acts?: PersonAct[]; walk?: boolean | number; dance?: Dance; dances?: Array<{at: number; dance?: Dance}>; cold?: boolean | number; arms?: Arms; back?: boolean; side?: Side; heading?: (t: number) => number; toLocal?: (p: PersonAct['touch']) => [number, number] | undefined};

/** Hombro en el dibujo. De perfil, el de enfrente nace un poco atrás y el otro asoma adelante. */
const shoulder = (side: boolean, near: boolean, left = false): [number, number] => (side ? [near ? 176 : 200, 316] : [left ? 102 : 258, 316]);

/** Todo lo que se mueve en una persona en el segundo t, sin dibujarla. */
export const neonMotion = (who: PersonLook, act: Act, seed: string, t: number, beat: number, rest: boolean) => {
  const {cur, prev, since, until} = state(act, t);
  // perfil: −1 = ve a la izquierda, 0 = de frente. Quien camina hacia un lado se pone de perfil solo
  const facing = (at: number) => {
    const c = state(act, at).cur;
    if (c.back || c.side === 'front') return 0;
    const walking = typeof act.walk === 'number' ? at < act.walk : !!act.walk;
    const way = walking && act.heading ? act.heading(at) : 0;
    return way || (c.side === 'left' ? -1 : c.side === 'right' ? 1 : 0);
  };
  const dir = act.arms ? 0 : facing(t);
  const side = dir !== 0;
  const turned = act.arms ? undefined : [1, 2, 3, 4].find((k) => t - k / 30 >= 0 && facing(t - k / 30) !== dir);
  const squash = turned ? [0.62, 0.78, 0.9, 0.97][turned - 1] : 1;
  const TABLE = side ? SIDE_POSES : POSES;
  const off = random(`${seed}o`) * 6;
  // los brazos llegan pasándose un poco; la mirada y la cabeza, suave
  const p = interpolate(since, [0, 0.3], [0, 1], {...clamp, easing: Easing.out(Easing.back(1.6))});
  const g = interpolate(since, [0, 0.16], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  const arms = act.arms ? ([...act.arms] as Arms) : (TABLE[cur.pose].map((v, i) => TABLE[prev.pose][i] + (v - TABLE[prev.pose][i]) * p) as Arms);
  if (cur.pose === 'wave') arms[3] += Math.sin(t * 13) * 24 * Math.min(1, since * 4);
  if (cur.pose === 'cheer') [0, 2].forEach((i) => (arms[i] += Math.sin(t * 14 + i) * 7));
  if (cur.pose === 'worry') [1, 3].forEach((i) => (arms[i] += Math.sin(t * 22) * 2));
  if (cur.pose === 'clap') {
    const c = Math.abs(Math.sin(t * 11));
    [0, 2].forEach((i) => (arms[i] -= 13 * c));
    [1, 3].forEach((i) => (arms[i] -= 11 * c));
  }
  const gaze: [number, number] = [prev.look[0] + (cur.look[0] - prev.look[0]) * g, prev.look[1] + (cur.look[1] - prev.look[1]) * g];
  if (side) gaze[0] *= dir;
  // parpadeo: cada 2.6–4.2 s, y al cambiar de gesto
  const every = 2.6 + random(`${seed}b`) * 1.6;
  const bt = (t + off) % every;
  const blinkAt = (x: number) => (x >= 0 && x < 0.16 ? Math.sin((x / 0.16) * Math.PI) : 0);
  const blink = Math.max(cur.shut ? (prev.shut ? 1 : g) : prev.shut ? 1 - g : 0, blinkAt(bt), act.acts?.length && cur.face !== prev.face ? blinkAt(since) : 0);
  const face = cur.face !== prev.face && since < 0.08 ? prev.face : cur.face;
  const open = 0.5 + 0.5 * Math.sin(t * 21 + off) * Math.cos(t * 8.3);

  const breath = Math.sin((t + off) * 2.3) * 2.6;
  // con número camina hasta ese segundo y se planta
  const go = typeof act.walk === 'number' ? interpolate(t, [act.walk - 0.25, act.walk], [1, 0], clamp) : act.walk ? 1 : 0;
  const step = Math.sin(t * 9 + off) * go;
  const bob = go ? -Math.abs(step) * 9 : cur.pose === 'cheer' ? -Math.abs(Math.sin(t * 7)) * 14 : 0;
  if (go) {
    arms[0] += step * (side ? 30 : 15);
    arms[2] -= step * (side ? 30 : 15);
  }
  // baile: baja en el golpe y sube a contratiempo; cada quien con su lado y un retraso mínimo
  let dance = act.dance;
  for (const d of act.dances ?? []) if (d.at <= t) dance = d.dance;
  if (rest && dance !== 'shiver' && dance !== 'sway') dance = dance ? 'sway' : undefined;
  const bb = beat - random(`${seed}lag`) * 0.09;
  const sd = random(`${seed}sd`) < 0.5 ? 1 : -1;
  const wav = Math.sin(bb * Math.PI) * sd; // un lado por tiempo
  const dip = 0.5 + 0.5 * Math.cos(bb * Math.PI * 2); // 1 justo en el golpe
  let hop = 0;
  let sink = 0;
  let sideX = 0;
  let twist = 0;
  let stepL = 0;
  let stepR = 0;
  if (dance === 'groove') {
    sink = 17 * dip;
    twist = wav * 4.5;
    sideX = wav * 11;
    stepL = Math.max(0, wav) * (1 - dip) * 26;
    stepR = Math.max(0, -wav) * (1 - dip) * 26;
    arms[0] += 16 + wav * 20;
    arms[1] -= 34 + wav * 24;
    arms[2] += 16 - wav * 20;
    arms[3] -= 34 - wav * 24;
  } else if (dance === 'jump') {
    const j = Math.abs(Math.sin((bb % 1) * Math.PI));
    hop = -62 * j;
    sink = 14 * (1 - j) ** 3;
    twist = wav * 3;
    stepL = stepR = 12 * j;
    arms[0] += 10 * j;
    arms[2] += 10 * j;
  } else if (dance === 'sway') {
    twist = Math.sin((bb * Math.PI) / 2) * 3.2 * sd;
    sideX = Math.sin((bb * Math.PI) / 2) * 8 * sd;
  } else if (dance === 'shiver') {
    sideX = Math.sin(t * 47 + off) * 2.6;
    sink = 7;
    arms[0] += 12;
    arms[1] -= 84;
    arms[2] += 12;
    arms[3] -= 84;
  }
  // cuerpo vivo: cambia el peso de pierna, se inclina hacia lo que hace, toma impulso antes de cada pose y cae después
  if (!act.arms && !dance && !go) {
    const w = Math.sin((t + off) * 0.85) * sd;
    const lean = (LEAN[prev.pose] ?? 0) + ((LEAN[cur.pose] ?? 0) - (LEAN[prev.pose] ?? 0)) * p;
    const back = cur.face === 'surprised' || cur.pose === 'startle' ? -3 * sd * Math.exp(-since * 1.4) : 0;
    twist += w * 0.9 + (side ? Math.abs(lean) : lean) + gaze[0] * 1.6 + back;
    sideX += w * 5;
    sink += until < 0.14 ? 9 * Math.sin((1 - until / 0.14) * (Math.PI / 2)) : 0;
    if (cur.pose !== prev.pose) sink += 9 * Math.cos(since * 17) * Math.exp(-since * 9);
    if (cur.pose === 'startle' && since < 0.34) hop -= 34 * Math.sin((since / 0.34) * Math.PI);
  }
  // `touch`: dos huesos que llegan al punto; usa la mano de ese lado
  const goal = cur.pose === 'reach' && act.toLocal ? act.toLocal(cur.touch) : undefined;
  if (goal && !act.arms) {
    const gx = side && dir < 0 ? VW - goal[0] : goal[0];
    const k = who.age === 'kid' ? [180 + (gx - 180) / 0.8, 276 + (goal[1] - 142 - 276) / 0.7] : [gx, goal[1]];
    const leftHand = !side && k[0] < 180;
    const [sx, sy] = shoulder(side, !leftHand, leftHand);
    const [dx, dy] = [(k[0] - sx) * (leftHand ? -1 : 1), k[1] - sy];
    const far = FORE + 14;
    const d = Math.min(UP + far - 2, Math.max(40, Math.hypot(dx, dy)));
    const deg = 180 / Math.PI;
    const way = Math.atan2(dx, dy) * deg;
    const bend = (o: number, n: number) => Math.acos(Math.min(1, Math.max(-1, (n * n + d * d - o * o) / (2 * n * d)))) * deg;
    const [a, b] = [way - bend(far, UP), bend(far, UP) + bend(UP, far)];
    const n = leftHand ? 0 : 2;
    const rest0 = TABLE[prev.pose];
    arms[n] = rest0[n] + (a - rest0[n]) * p;
    arms[n + 1] = rest0[n + 1] + (b - rest0[n + 1]) * p;
    if (leftHand) [arms[2], arms[3]] = [TABLE.idle[2], TABLE.idle[3]];
    twist *= 0.25;
  }
  const cold = typeof act.cold === 'number' ? t < act.cold : act.cold;
  const lift = cur.pose === 'shrug' || cur.pose === 'worry' ? 7 : 0;
  const tilt = Math.sin((t + off) * 1.1) * 1.6 + gaze[0] * 3 + (cur.pose === 'think' ? 5 * p : 0);
  // los niños: mismo tamaño de cabeza, cuerpo más corto, pies en el mismo suelo
  const kid = who.age === 'kid';
  const body = kid ? 'translate(180,276) scale(0.8,0.7) translate(-180,-276)' : undefined;
  const up = kid ? 142 : 0;

  /** centro de la mano en el dibujo (360×760); de perfil, siempre la de enfrente */
  const hand = (which: 'left' | 'right'): [number, number] => {
    const left = !side && which === 'left';
    const [a, b] = left ? [arms[0], arms[1]] : [arms[2], arms[3]];
    const rad = Math.PI / 180;
    const [sx, sy] = shoulder(side, true, left);
    const m = left ? -1 : 1;
    let x = sx + m * (UP * Math.sin(a * rad) + (FORE + 12) * Math.sin((a + b) * rad));
    let y = sy + UP * Math.cos(a * rad) + (FORE + 12) * Math.cos((a + b) * rad) + breath * 0.4 - lift;
    if (kid) [x, y] = [180 + (x - 180) * 0.8, 276 + (y - 276) * 0.7];
    const r = (step * 1.5 + twist) * rad;
    const [dx, dy] = [x - 180, y - 700];
    x = 180 + dx * Math.cos(r) - dy * Math.sin(r) + sideX;
    y = 700 + dx * Math.sin(r) + dy * Math.cos(r) + bob + breath * 0.5 + sink + up + hop;
    return [side && dir < 0 ? VW - x : x, y];
  };
  return {cur, prev, p, arms, gaze, blink, face, open, breath, step, bob, hop, sink, sideX, twist, stepL, stepR, cold, lift, tilt, kid, body, up, off, dir, side, squash, go, hand};
};

export const Person: React.FC<{who: PersonLook; act: Act; h: number; seed: string; t: number; plain?: boolean}> = ({who, act, h, seed, t, plain}) => {
  const {b: beat, rest} = useBeat();
  const id = `pp-${seed}`.replace(/[^\w-]/g, '');
  const {cur, arms, gaze, blink, face, open, breath, step, bob, hop, sink, sideX, twist, stepL, stepR, cold, lift, tilt, kid, body, up, off, dir, side, squash} = neonMotion(who, act, seed, t, beat, rest);
  const hair = who.hairColor ?? (who.age === 'old' ? '#d9d6ea' : '#3a2416');
  const skin = who.skin ?? '#c98a5b';
  const suit = who.outfit === 'spacesuit';
  // de perfil: el cuerpo se angosta, las piernas se cruzan como tijera y cada brazo va de su lado
  const slim = side ? 'translate(180,0) scale(0.74,1) translate(-180,0)' : undefined;
  const legT = (s: number) => (side ? `translate(${-s * 30},0) rotate(${-step * s * 22} ${180 + s * 43} 500)` : undefined);
  const armT = (near: boolean) => `translate(${shoulder(true, near)[0] - 258},0)`;
  const openHand = ['cheer', 'shrug'].includes(cur.pose);
  const farArm = side && (
    <g transform={armT(false)}>
      <Arm side={1} a={arms[0]} b={arms[1]} look={who} id={`${id}x`} open={openHand} />
    </g>
  );
  const nearArm = side && (
    <g transform={armT(true)}>
      <Arm side={1} a={arms[2]} b={arms[3]} look={who} id={`${id}y`} open={openHand || cur.pose === 'wave'} finger={cur.pose === 'point' || cur.pose === 'point-up'} />
    </g>
  );
  const armsEl = side ? (
    nearArm
  ) : (
    <>
      <Arm side={-1} a={arms[0]} b={arms[1]} look={who} id={`${id}x`} open={cur.pose === 'cheer' || cur.pose === 'shrug'} />
      <Arm side={1} a={arms[2]} b={arms[3]} look={who} id={`${id}y`} open={cur.pose === 'wave' || cur.pose === 'cheer' || cur.pose === 'shrug'} finger={cur.pose === 'point' || cur.pose === 'point-up'} />
    </>
  );

  return (
    <PlainCtx.Provider value={!!plain}>
      <svg viewBox={`0 0 ${VW} ${VH}`} width={(h * VW) / VH} height={h} style={{overflow: 'visible', display: 'block', filter: plain ? undefined : 'drop-shadow(0 0 1.5px rgba(255,255,255,0.6))'}}>
        <ellipse cx={180} cy={750} rx={kid ? 92 : 118} ry={11} fill={INK} opacity={0.4} />
        <g transform={side || squash < 1 ? `translate(180,0) scale(${(dir < 0 ? -1 : 1) * squash},1) translate(-180,0)` : undefined}>
        <g transform={`translate(0,${up + hop})`}>
          <g transform={body}>
            <g transform={legT(-1)}>
              <Leg side={-1} lift={Math.max(0, step) * (side ? 10 : 26) + stepL} look={who} id={`${id}a`} />
            </g>
            <g transform={legT(1)}>
              <Leg side={1} lift={Math.max(0, -step) * (side ? 10 : 26) + stepR} look={who} id={`${id}b`} />
            </g>
          </g>
          <g transform={`translate(${sideX},${bob + breath * 0.5 + sink}) rotate(${step * 1.5 + twist} 180 700)`}>
            <g transform={`rotate(${tilt} 180 262) translate(0,${breath * 0.6 + lift})`}>
              <HairBack look={who} id={id} c={hair} />
            </g>
            <g transform={body}>
              {farArm}
              <g transform={slim}>
              {!suit && <Part id={`${id}n`} d="M152,240 L208,240 L212,292 Q180,316 148,292 Z" fill={dark(skin, 0.16)} box={[148, 240, 64, 70]} k={0.25} />}
              {cur.back && armsEl}
              {cur.back && !['dress', 'spacesuit'].includes(who.outfit ?? 'tee') ? (
                <Part id={`${id}o`} d={TORSO} fill={who.outfit === 'labcoat' ? '#f4f3ff' : (who.top ?? neon.orange)} box={[86, 280, 188, 242]} gloss={[116, 322]} />
              ) : (
                <Torso look={who} id={id} />
              )}
              {suit && <ellipse cx={180} cy={284} rx={66} ry={18} fill="#8d87cf" />}
              {who.scarf && (
                <g>
                  <path d="M206,296 L252,300 L258,424 L216,428 Z" fill={dark(who.scarf, 0.14)} />
                  <path d="M218,400 L257,396" stroke="#fff" strokeWidth={9} opacity={0.8} />
                  <Part id={`${id}k`} d="M120,270 Q180,300 240,270 Q262,300 242,322 Q180,348 118,322 Q98,300 120,270 Z" fill={who.scarf} box={[104, 266, 150, 76]} />
                </g>
              )}
              </g>
            </g>
            <g transform={`rotate(${tilt} 180 262) translate(0,${breath * 0.6 + lift})`}>
              {!side && [82, 278].map((x) => (
                <g key={x} transform={`translate(${-gaze[0] * 5},0)`}>
                  <ellipse cx={x} cy={176} rx={16} ry={22} fill={dark(skin, 0.06)} />
                  <ellipse cx={x} cy={178} rx={7} ry={11} fill={dark(skin, 0.28)} />
                </g>
              ))}
              <Part id={`${id}c`} d={HEAD} fill={skin} box={[82, 62, 196, 208]} k={-0.12} />
              {cur.back ? (
                <>
                  {who.hair !== 'bald' && <Part id={`${id}q`} d={NAPE} fill={hair} box={[82, 62, 196, 208]} k={-0.1} gloss={[128, 92]} />}
                  {(who.hair === 'long' || who.hair === 'bob' || who.hair === 'bun' || who.hair === 'afro') && <HairBack look={who} id={`${id}w`} c={hair} />}
                </>
              ) : side ? (
                <Profile look={who} face={face} gaze={gaze} blink={blink} open={open} hair={hair} id={id} />
              ) : (
                <Face look={who} face={face} gaze={gaze} blink={blink} open={open} hair={hair} />
              )}
              <HairFront look={who} id={id} c={hair} />
              {who.shades && side && <path d="M196,146 H270 V162 Q264,200 232,200 Q202,200 198,164 L150,160 V150 Z" fill={INK} />}
              {who.shades && !cur.back && !side && (
                <g>
                  <path d="M99,146 H261 V160 Q258,200 224,200 Q192,200 186,164 H174 Q168,200 136,200 Q102,200 99,160 Z" fill={INK} />
                  <path d="M112,156 L138,156 L122,184 Z M198,156 L224,156 L208,184 Z" fill="#ff7a3d" opacity={0.85} />
                </g>
              )}
              {who.hat === 'beanie' && (
                <g transform="translate(0,-10)">
                  <circle cx={180} cy={22} r={24} fill="#fff" />
                  <Part id={`${id}g`} d="M78,122 C76,58 122,24 180,24 C238,24 284,58 282,122 Z" fill={who.hatColor ?? neon.blue} box={[76, 22, 208, 102]} gloss={[126, 58]} />
                  <rect x={68} y={98} width={224} height={38} rx={19} fill={mix(who.hatColor ?? neon.blue, '#ffffff', 0.3)} />
                  {[100, 132, 164, 196, 228, 260].map((x) => <path key={x} d={`M${x},104 V130`} stroke={dark(who.hatColor ?? neon.blue, 0.2)} strokeWidth={5} strokeLinecap="round" />)}
                </g>
              )}
              {who.headphones && (
                <g>
                  <path d={side ? 'M160,160 C158,110 164,60 180,26' : 'M76,170 C70,66 128,24 180,24 C232,24 290,66 284,170'} fill="none" stroke="#f4f3ff" strokeWidth={17} strokeLinecap="round" />
                  {(side ? [160] : [74, 286]).map((x) => <rect key={x} x={x - 22} y={140} width={44} height={78} rx={21} fill={who.headphones} stroke={INK} strokeWidth={5} />)}
                </g>
              )}
              {who.hat === 'cap' && (
                <g transform="translate(0,-12)">
                  <Part id={`${id}g`} d="M78,122 C80,60 124,30 180,30 C236,30 280,60 282,122 Z" fill={who.hatColor ?? neon.blue} box={[76, 28, 208, 96]} gloss={[126, 62]} />
                  <path d="M80,112 Q180,84 280,112 C318,124 326,146 306,150 Q180,112 54,150 C34,146 42,124 80,112 Z" fill={dark(who.hatColor ?? neon.blue, 0.3)} />
                </g>
              )}
              {who.hat === 'hardhat' && (
                <g transform="translate(0,-15)">
                  <Part id={`${id}g`} d="M80,116 C82,56 126,26 180,26 C234,26 278,56 280,116 Z" fill={who.hatColor ?? neon.amber} box={[78, 24, 204, 94]} gloss={[122, 60]} />
                  <path d="M164,24 L196,24 L200,114 L160,114 Z" fill={mix(who.hatColor ?? neon.amber, '#ffffff', 0.35)} />
                  <rect x={62} y={108} width={236} height={19} rx={9} fill={dark(who.hatColor ?? neon.amber, 0.2)} />
                </g>
              )}
              {who.hat === 'tricorn' && (
                <g transform="translate(0,-12)">
                  <path d="M100,112 C100,56 136,34 180,34 C224,34 260,56 260,112 Z" fill={who.hatColor ?? '#2b2450'} />
                  <Part id={`${id}g`} d="M180,122 C130,122 84,130 34,104 C52,96 66,70 92,56 C128,78 154,58 180,26 C206,58 232,78 268,56 C294,70 308,96 326,104 C276,130 230,122 180,122 Z" fill={who.hatColor ?? '#2b2450'} box={[34, 24, 292, 106]} gloss={[118, 76]} />
                  <path d="M34,104 C52,96 66,70 92,56 C128,78 154,58 180,26 C206,58 232,78 268,56 C294,70 308,96 326,104" fill="none" stroke={neon.amber} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
                </g>
              )}
              {who.hat === 'santa' && (
                <g transform="translate(0,-14)">
                  <Part id={`${id}g`} d="M82,112 C90,40 160,-6 236,14 C284,28 304,70 304,104 C288,84 268,74 256,76 C268,88 276,100 278,112 Z" fill={who.hatColor ?? neon.orange} box={[80, 0, 228, 116]} gloss={[134, 52]} />
                  <circle cx={306} cy={112} r={21} fill="#fff" />
                  <rect x={64} y={98} width={232} height={34} rx={17} fill="#fff" />
                </g>
              )}
              {who.hat === 'helmet' && (
                <g>
                  <path d="M180,22 C268,22 322,84 322,160 C322,236 268,288 180,288 C92,288 38,236 38,160 C38,84 92,22 180,22 Z" fill="rgba(150,175,255,0.14)" stroke="#fff" strokeWidth={11} />
                  <path d="M66,136 C74,90 104,60 140,50" fill="none" stroke="#fff" strokeWidth={12} strokeLinecap="round" opacity={0.85} />
                </g>
              )}
            </g>
            <g transform={`${body ?? ''} translate(0,${breath * 0.4 - lift})`}>
              {who.prop && <g transform={side ? 'translate(74,-18)' : undefined}><Prop kind={who.prop} t={t} /></g>}
              {!cur.back && armsEl}
            </g>
            {cold &&
              [0, 1, 2].map((i) => {
                const q = (((t + off) * 0.62 + i / 3) % 1 + 1) % 1;
                return <circle key={i} cx={212 + q * 120 + i * 5} cy={236 - q * 84 - i * 7} r={13 + q * 36} fill="#eef2ff" opacity={0.78 * Math.min(1, q * 6) * (1 - q) ** 1.2} />;
              })}
          </g>
        </g>
        </g>
      </svg>
    </PlainCtx.Provider>
  );
};

/** Cuánto se ha corrido la capa por su `move` en el segundo t. */
const moved = (l: PersonLayer, t: number): [number, number] => {
  const m = l.move;
  if (!m) return [0, 0];
  const a = m.at ?? l.at ?? 0;
  const p = interpolate(t, [a, a + m.dur], [0, 1], {...clamp, easing: {in: Easing.in(Easing.cubic), out: Easing.out(Easing.cubic), inout: Easing.inOut(Easing.cubic)}[m.ease ?? 'inout']});
  return [(m.to[0] - l.x) * p, (m.to[1] - l.y) * p];
};
/** El actuar de una capa `person`: sabe hacia dónde camina y qué punto toca. */
const actOf = (l: PersonLayer, t: number): Act => ({
  ...l,
  heading: (at) => {
    const v = moved(l, at + 0.05)[0] - moved(l, at - 0.05)[0];
    return Math.abs(v) > 3 ? Math.sign(v) : 0;
  },
  toLocal: (p) => {
    if (!Array.isArray(p)) return undefined;
    const [mx, my] = moved(l, t);
    return [180 + ((p[0] - l.x - mx) * VH) / l.h, VH / 2 + ((p[1] - l.y - my) * VH) / l.h];
  },
});
/** Dónde está la mano de una persona, en el lienzo. */
export const neonHand = (l: PersonLayer, t: number, seed: string, which: 'left' | 'right', beat: number, rest: boolean): [number, number] => {
  const [x, y] = neonMotion(l.who, actOf(l, t), seed, t, beat, rest).hand(which);
  const [mx, my] = moved(l, t);
  return [l.x + mx + ((x - 180) * l.h) / VH, l.y + my + ((y - VH / 2) * l.h) / VH];
};

export const PersonBody: React.FC<{l: PersonLayer; seed: string}> = ({l, seed}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return <Person who={l.who} act={actOf(l, frame / fps)} h={l.h} seed={seed} t={frame / fps} />;
};

/* ------------------------------------------------------------------ multitud */

const pick = <T,>(k: string, a: T[]) => a[Math.floor(random(k) * a.length)];
/** Persona al azar, siempre la misma para la misma semilla. */
export const randomLook = (k: string): PersonLook => {
  const old = random(`${k}age`) < 0.18;
  return {
    age: old ? 'old' : random(`${k}age`) > 0.86 ? 'kid' : 'adult',
    skin: pick(`${k}s`, ['#f0c39a', '#dca273', '#c98a5b', '#a86a41', '#7c4a2c', '#5a3422']),
    hair: pick(`${k}h`, ['short', 'side', 'curly', 'afro', 'long', 'bob', 'bun', 'braid', 'buzz', 'bald']),
    hairColor: old ? undefined : pick(`${k}hc`, ['#1d1524', '#3a2416', '#5b3218', '#2a1c4a', '#8a4a1c']),
    beard: random(`${k}be`) < 0.16 ? pick(`${k}bk`, ['full', 'mustache', 'goatee']) : undefined,
    glasses: random(`${k}g`) < 0.25 ? pick(`${k}gk`, ['round', 'square']) : undefined,
    outfit: pick(`${k}o`, ['tee', 'sweater', 'shirt', 'dress', 'tee']),
    top: pick(`${k}t`, ['#ff4a1f', '#ffa51f', '#3f51ff', '#19a08c', '#8a6bff', '#e8e4ff', '#d8327a']),
    bottom: pick(`${k}b`, ['#3b3f8f', '#4b4660', '#6a4b3a', '#2f6f7a']),
  };
};

/** Fila(s) de gente al fondo. Con `vanishAt` se van apagando una por una. */
export const CrowdBody: React.FC<{l: CrowdLayer; seed: string}> = ({l, seed}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const s = l.seed ?? seed;
  const rows = l.rows ?? 2;
  const per = Math.ceil(l.count / rows);
  const people = useMemo(() => new Array(l.count).fill(0).map((_, i) => ({row: Math.floor(i / per), col: i % per, look: {...randomLook(`${s}${i}`), ...(l.kids === false ? {age: 'adult' as const} : {}), ...(random(`${s}bn${i}`) < (l.beanies ?? 0) ? {hat: 'beanie' as const, hatColor: pick(`${s}bc${i}`, ['#ff4a1f', '#3f51ff', '#19a08c', '#d8327a', '#ffa51f'])} : {})}, j: random(`${s}j${i}`), v: random(`${s}v${i}`)})), [l.count, per, s, l.beanies, l.kids]);
  return (
    <div style={{position: 'absolute', filter: `brightness(${l.dim ?? 0.55}) saturate(0.85)`}}>
      {people.map((p, i) => {
        const back = rows - 1 - p.row; // la primera fila en dibujarse es la de atrás
        const h = l.h * (1 - back * 0.14);
        const x = ((p.col + 0.5 + (back % 2) * 0.5 + (p.j - 0.5) * 0.3) / per - 0.5) * l.w;
        const gone = l.vanishAt === undefined ? 0 : interpolate(t, [l.vanishAt + p.v * (l.vanishDur ?? 1.2), l.vanishAt + p.v * (l.vanishDur ?? 1.2) + 0.25], [0, 1], clamp);
        if (gone >= 1) return null;
        return (
          <div key={i} style={{position: 'absolute', left: x - (h * VW) / VH / 2, top: -h - back * l.h * 0.13, opacity: 1 - gone, transform: `translateY(${-gone * 60}px) scale(${1 - gone * 0.3})`}}>
            <Person who={p.look} act={{face: l.face ?? 'happy', pose: l.pose, look: l.look, dance: l.dance, dances: l.dances}} h={h} seed={`${s}${i}`} t={t} plain />
          </div>
        );
      })}
    </div>
  );
};
