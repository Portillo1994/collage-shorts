import React, {useLayoutEffect, useRef} from 'react';
import {continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {drawAjolote, drawGlow} from '../lib/ajolote';
import {drawCabina} from '../lib/cabina';
import {drawCanal} from '../lib/canal';
import {drawCaricatura} from '../lib/caricaturas';
import {drawDj} from '../lib/dj';
import {drawInocentes} from '../lib/inocentes';
import {drawParalello} from '../lib/paralello';
import {drawPintado} from '../lib/paralelloPintado';
import {drawCuadros} from '../lib/peludoCuadros';
import {drawEscena} from '../lib/peludoEscena';
import {drawPeludo} from '../lib/peludoPrueba';
import {drawWarp} from '../lib/warp';
import type {AjoloteLayer, CabinaLayer, CanalLayer, CaricaturaLayer, DjLayer, InocentesLayer, ParalelloLayer, PeludoLayer, WarpLayer} from '../types';

/** Capas dibujadas por completo en cada cuadro (lienzo entero). */
export const Dibujo: React.FC<{l: AjoloteLayer | CabinaLayer | CanalLayer | CaricaturaLayer | DjLayer | InocentesLayer | ParalelloLayer | PeludoLayer | WarpLayer; id: string}> = ({l, id}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const html = l.type === 'caricatura' ? drawCaricatura(l, t + (l.t0 ?? 0), id, staticFile) : l.type === 'peludo' && l.escena ? drawEscena(l, t + (l.t0 ?? 0), id, staticFile) : l.type === 'peludo' && l.cuadros ? drawCuadros(l, t + (l.t0 ?? 0), id, staticFile) : l.type === 'peludo' ? drawPeludo(l, t + (l.t0 ?? 0), id) : l.type === 'paralello' && l.pintado ? drawPintado(l, t + (l.t0 ?? 0), id, staticFile) : l.type === 'paralello' ? drawParalello(l, t + (l.t0 ?? 0), id) : l.type === 'inocentes' ? drawInocentes(l, t + (l.t0 ?? 0), id) : l.type === 'cabina' ? drawCabina(l, t + (l.t0 ?? 0), id) : l.type === 'warp' ? drawWarp(l, t + (l.t0 ?? 0), id) : l.type === 'dj' ? drawDj(l, t, id) : l.type === 'canal' ? drawCanal(l, t, id) : drawAjolote(l, t, id) + drawGlow(l, t, id);
  const ref = useRef<SVGSVGElement>(null);
  // si el dibujo trae imágenes, el cuadro espera a que estén listas
  useLayoutEffect(() => {
    const imgs = [...(ref.current?.querySelectorAll('image') ?? [])];
    if (!imgs.length) return;
    const espera = delayRender('imágenes del dibujo');
    let listo = false;
    const sigue = () => { if (!listo) { listo = true; continueRender(espera); } };
    Promise.all(imgs.map((i) => (i as unknown as HTMLImageElement).decode())).then(() => requestAnimationFrame(sigue), sigue);
    return sigue;
  }, [html]);
  return <svg ref={ref} width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible', zIndex: l.z}} dangerouslySetInnerHTML={{__html: html}} />;
};
