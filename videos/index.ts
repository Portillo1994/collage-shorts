import type {Video} from '../src/types';
import volcanes from './volcanes.json';
import naves from './naves-cortes.json';
import navesDoc from './naves-cortes-doc.json';
import drop from './desarma-el-drop.json';

/** Registra aquí cada video para verlo en el Studio. El primero es el que abre por defecto. */
export const videos: Array<{id: string; video: Video}> = [
  {id: 'volcanes', video: volcanes as unknown as Video},
  {id: 'naves-cortes', video: naves as unknown as Video},
  {id: 'naves-cortes-doc', video: navesDoc as unknown as Video},
  {id: 'desarma-el-drop', video: drop as unknown as Video},
];
