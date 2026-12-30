import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {drawAjolote, drawGlow} from '../lib/ajolote';
import {drawCabina} from '../lib/cabina';
import {drawCanal} from '../lib/canal';
import {drawDj} from '../lib/dj';
import {drawInocentes} from '../lib/inocentes';
import {drawParalello} from '../lib/paralello';
import {drawPeludo} from '../lib/peludoPrueba';
import {drawWarp} from '../lib/warp';
import type {AjoloteLayer, CabinaLayer, CanalLayer, DjLayer, InocentesLayer, ParalelloLayer, PeludoLayer, WarpLayer} from '../types';

/** Capas dibujadas por completo en cada cuadro (lienzo entero). */
export const Dibujo: React.FC<{l: AjoloteLayer | CabinaLayer | CanalLayer | DjLayer | InocentesLayer | ParalelloLayer | PeludoLayer | WarpLayer; id: string}> = ({l, id}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const html = l.type === 'peludo' ? drawPeludo(l, t + (l.t0 ?? 0), id) : l.type === 'paralello' ? drawParalello(l, t + (l.t0 ?? 0), id) : l.type === 'inocentes' ? drawInocentes(l, t + (l.t0 ?? 0), id) : l.type === 'cabina' ? drawCabina(l, t + (l.t0 ?? 0), id) : l.type === 'warp' ? drawWarp(l, t + (l.t0 ?? 0), id) : l.type === 'dj' ? drawDj(l, t, id) : l.type === 'canal' ? drawCanal(l, t, id) : drawAjolote(l, t, id) + drawGlow(l, t, id);
  return <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible', zIndex: l.z}} dangerouslySetInnerHTML={{__html: html}} />;
};
