import type {Video} from '../src/types';
import volcanes from './volcanes.json';
import naves from './naves-cortes.json';
import navesDoc from './naves-cortes-doc.json';
import solomun from './solomun.json';
import historiaDjs from './historia-djs.json';

/** Registra aquí cada video para verlo en el Studio. El primero es el que abre por defecto. */
export const videos: Array<{id: string; video: Video}> = [
  {id: 'volcanes', video: volcanes as unknown as Video},
  {id: 'naves-cortes', video: naves as unknown as Video},
  {id: 'naves-cortes-doc', video: navesDoc as unknown as Video},
  {id: 'solomun', video: solomun as unknown as Video},
  {id: 'historia-djs', video: historiaDjs as unknown as Video},
];
