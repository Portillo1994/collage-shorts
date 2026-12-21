import type {Video} from '../src/types';
import volcanes from './volcanes.json';
import naves from './naves-cortes.json';
import navesDoc from './naves-cortes-doc.json';
import tlaxcala from './tlaxcala-aliados.json';
import traidores from './tlaxcala-traidores.json';
import teotihuacan from './teotihuacan.json';

/** Registra aquí cada video para verlo en el Studio. El primero es el que abre por defecto. */
export const videos: Array<{id: string; video: Video}> = [
  {id: 'volcanes', video: volcanes as unknown as Video},
  {id: 'naves-cortes', video: naves as unknown as Video},
  {id: 'naves-cortes-doc', video: navesDoc as unknown as Video},
  {id: 'tlaxcala-aliados', video: tlaxcala as unknown as Video},
  {id: 'tlaxcala-traidores', video: traidores as unknown as Video},
  {id: 'teotihuacan', video: teotihuacan as unknown as Video},
];
