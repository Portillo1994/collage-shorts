import type {Video} from '../src/types';
import volcanes from './volcanes.json';
import naves from './naves-cortes.json';
import navesDoc from './naves-cortes-doc.json';
import editorialDemo from './editorial-demo.json';
import juarez from './juarez.json';
import benitoJuarez from './benito-juarez.json';

/** Registra aquí cada video para verlo en el Studio. El primero es el que abre por defecto. */
export const videos: Array<{id: string; video: Video}> = [
  {id: 'volcanes', video: volcanes as unknown as Video},
  {id: 'naves-cortes', video: naves as unknown as Video},
  {id: 'naves-cortes-doc', video: navesDoc as unknown as Video},
  {id: 'editorial-demo', video: editorialDemo as unknown as Video},
  {id: 'juarez', video: juarez as unknown as Video},
  {id: 'benito-juarez', video: benitoJuarez as unknown as Video},
];
