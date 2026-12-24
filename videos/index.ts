import type {Video} from '../src/types';
import volcanes from './volcanes.json';
import naves from './naves-cortes.json';
import navesDoc from './naves-cortes-doc.json';
import conejo from './conejo-luna.json';
import nochebuena from './nochebuena.json';
import camara from './camara-demo.json';
import reparto from './reparto-noche.json';

/** Registra aquí cada video para verlo en el Studio. El primero es el que abre por defecto. */
export const videos: Array<{id: string; video: Video}> = [
  {id: 'volcanes', video: volcanes as unknown as Video},
  {id: 'naves-cortes', video: naves as unknown as Video},
  {id: 'conejo-luna', video: conejo as unknown as Video},
  {id: 'nochebuena', video: nochebuena as unknown as Video},
  {id: 'camara-demo', video: camara as unknown as Video},
  {id: 'reparto-noche', video: reparto as unknown as Video},
  {id: 'naves-cortes-doc', video: navesDoc as unknown as Video},
];
