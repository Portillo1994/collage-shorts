import React, {useMemo} from 'react';
import {Easing, Img, interpolate, random, staticFile} from 'remotion';
import type {VideoVuelo, VueloObjeto} from '../types';
import {FOCAL, pose, proyectar} from './camara';
import {romper} from './romper';

/** Paso con el que se mide la velocidad (medio cuadro de 30 fps ≈ obturador de 180°). */
const DT = 1 / 60;

const entrada = (o: VueloObjeto, t: number) => {
  if (!o.enter) return {dx: 0, dy: 0, r: 0, e: 1};
  const k = 1 - Easing.out(Easing.back(1.25))(Math.min(1, Math.max(0, (t - o.enter.at) / (o.enter.dur ?? 0.7))));
  return {dx: (o.enter.dx ?? 0) * k, dy: (o.enter.dy ?? 0) * k, r: (o.enter.rotate ?? 0) * k, e: 1 + ((o.enter.scale ?? 1) - 1) * k};
};

/** Dibuja su contenido en (x, y) con desenfoque de profundidad y barrido en la dirección en que se mueve. */
const Barrido: React.FC<{
  id: string;
  x: number;
  y: number;
  s: number;
  vx: number;
  vy: number;
  blur: number;
  rot: number;
  w: number;
  h: number;
  children: React.ReactNode;
}> = ({id, x, y, s, vx, vy, blur, rot, w, h, children}) => {
  const v = Math.hypot(vx, vy);
  const largo = Math.min(75, v * 0.3); // sigma del barrido en px de pantalla
  const ang = (Math.atan2(vy, vx) * 180) / Math.PI;
  const R = Math.hypot(w, h) / 2 + 20;
  const mueve = largo > 1;
  const sx = Math.hypot(blur, mueve ? largo : 0) / s;
  const sy = blur / s;
  const filtro = sx > 0.35 || sy > 0.35;
  const a = mueve ? ang : 0;
  return (
    <div style={{position: 'absolute', left: 0, top: 0, transform: `translate(${x}px, ${y}px) scale(${s}) rotate(${a}deg)`}}>
      {filtro && (
        <svg width={0} height={0} style={{position: 'absolute'}}>
          <filter id={id} x="-12%" y="-12%" width="124%" height="124%" colorInterpolationFilters="sRGB">
            <feGaussianBlur stdDeviation={`${sx.toFixed(2)} ${sy.toFixed(2)}`} />
          </filter>
        </svg>
      )}
      <div style={{position: 'absolute', left: -R, top: -R, width: 2 * R, height: 2 * R, filter: filtro ? `url(#${id})` : undefined}}>
        <div style={{position: 'absolute', left: R, top: R, transform: `rotate(${rot - a}deg)`}}>{children}</div>
      </div>
    </div>
  );
};

export const Pieza: React.FC<{v: VideoVuelo; o: VueloObjeto; t: number}> = ({v, o, t}) => {
  const h = o.w * o.ratio;
  const pedazos = useMemo(
    () => (o.shatter ? romper(o.w, h, o.shatter.pieces ?? 9, o.shatter.seed ?? o.id) : []),
    [o, h],
  );
  if (t < (o.from ?? -1) || t > (o.to ?? 1e9) || (o.enter?.scale !== undefined && t < o.enter.at)) return null;

  const cam = pose(v, t);
  const cam0 = pose(v, t - DT);
  const e = entrada(o, t);
  const e0 = entrada(o, t - DT);
  const fase = random(o.id) * 6.28;
  let rot = (o.rotate ?? 0) + e.r + (o.sway ?? 0) * Math.sin(t * 1.5 + fase);
  let tx = 0;
  let ty = 0;
  if (o.shake && t > o.shake.at && t < o.shake.at + o.shake.dur) {
    const k = 1 - (t - o.shake.at) / o.shake.dur;
    tx = Math.sin(t * 71) * o.shake.amp * k;
    ty = Math.cos(t * 83) * o.shake.amp * 0.5 * k;
    rot += Math.sin(t * 60) * o.shake.amp * 0.06 * k;
  }

  const luz = o.light ? interpolate(t, [o.light.at, o.light.at + (o.light.dur ?? 0.5)], [o.light.from, o.light.to ?? 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) : 1;
  const brillo = (o.brightness ?? 1) * luz;
  const img: React.CSSProperties = {
    position: 'absolute',
    left: -o.w / 2,
    top: -h / 2,
    width: o.w,
    height: h,
    maxWidth: 'none',
    transform: o.flip ? 'scaleX(-1)' : undefined,
    filter: brillo !== 1 ? `brightness(${brillo})` : undefined,
  };
  const profundidad = (z: number, s: number) =>
    o.dof === false ? 0 : Math.min(26, Math.max(0, Math.abs(FOCAL / (FOCAL + z) - 1) - 0.06) * 19) * Math.min(1.4, s);
  // el zoom y el giro también barren un poco
  const extra = Math.min(9, Math.abs(cam.roll - cam0.roll) * 1.6 + Math.abs(cam.zoom - cam0.zoom) * 60);
  const fuera = (x: number, y: number, s: number, r: number) => Math.hypot(Math.max(0, Math.abs(x) - r * s), Math.max(0, Math.abs(y) - r * s)) > 1150;

  if (!o.shatter || t < o.shatter.at) {
    const p = proyectar(o, o.x + e.dx + tx, o.y + e.dy + ty, cam);
    const p0 = proyectar(o, o.x + e0.dx, o.y + e0.dy, cam0);
    if (fuera(p.x, p.y, p.s, Math.max(o.w, h) / 2)) return null;
    return (
      <Barrido id={`b-${o.id}`} x={p.x} y={p.y} s={p.s * e.e} vx={p.x - p0.x - tx} vy={p.y - p0.y - ty} blur={profundidad(o.z ?? 0, p.s) + extra} rot={rot} w={o.w} h={h}>
        <Img src={staticFile(o.src)} style={img} />
      </Barrido>
    );
  }

  // rota en pedazos: se abren hacia afuera y se acercan a la cámara
  const dur = o.shatter.dur ?? 1.6;
  const avance = (q: number) => {
    const d = Math.max(0, q - o.shatter!.at);
    return 0.05 * Math.min(1, d / 0.09) + 0.95 * Easing.out(Easing.quad)(Math.min(1, Math.max(0, d - 0.12) / dur));
  };
  const k = avance(t);
  const k0 = avance(t - DT);
  const rad = (rot * Math.PI) / 180;
  return (
    <>
      {pedazos.map((d, i) => {
        const lx = (d.cx - o.w / 2) * (o.flip ? -1 : 1);
        const ly = d.cy - h / 2;
        const bx = lx * Math.cos(rad) - ly * Math.sin(rad);
        const by = lx * Math.sin(rad) + ly * Math.cos(rad);
        const r = (n: string) => random(`${o.id}-${i}-${n}`);
        const lejos = 1.0 + r('d') * 0.6;
        const pos = (q: number) => ({
          x: o.x + bx * (1 + q * lejos * 1.5) + (r('x') - 0.5) * 260 * q,
          y: o.y + by * (1 + q * lejos * 1.0) + (r('y') - 0.5) * 200 * q + (o.shatter!.fall ?? 160) * q * q,
          z: (o.z ?? 0) - q * (150 + r('z') * 520),
        });
        const a = pos(k);
        const b = pos(k0);
        const p = proyectar(a, a.x, a.y, cam);
        const p0 = proyectar(b, b.x, b.y, cam0);
        if (fuera(p.x, p.y, p.s, Math.max(o.w, h) / 3)) return null;
        return (
          <Barrido key={i} id={`b-${o.id}-${i}`} x={p.x} y={p.y} s={p.s} vx={p.x - p0.x} vy={p.y - p0.y} blur={profundidad(a.z, p.s) * 0.8 + extra} rot={rot + (r('r') - 0.5) * 150 * k} w={o.w * 0.6} h={h * 0.6}>
            <Img
              src={staticFile(o.src)}
              style={{...img, left: -d.cx, top: -d.cy, clipPath: d.clip, transformOrigin: `${d.cx}px ${d.cy}px`}}
            />
          </Barrido>
        );
      })}
    </>
  );
};
