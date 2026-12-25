import type {Video} from '../src/types';
import volcanes from './volcanes.json';
import naves from './naves-cortes.json';
import navesDoc from './naves-cortes-doc.json';

/** Registra aquí cada video para verlo en el Studio. El primero es el que abre por defecto. */
import demoCamara from './demo-camara.json';
import demoPersonas from './demo-personas.json';
import apolo from './apolo-celular.json';
import luna from './luna-navidad.json';
import maccabi from './maccabi-house.json';
import dayZero from './day-zero.json';

export const videos: Array<{id: string; video: Video}> = [
  {id: 'volcanes', video: volcanes as unknown as Video},
  {id: 'naves-cortes', video: naves as unknown as Video},
  {id: 'naves-cortes-doc', video: navesDoc as unknown as Video},
  {id: 'apolo-celular', video: apolo as unknown as Video},
  {id: 'luna-navidad', video: luna as unknown as Video},
  {id: 'maccabi-house', video: maccabi as unknown as Video},
  {id: 'day-zero', video: dayZero as unknown as Video},
  {id: 'demo-camara', video: demoCamara as unknown as Video},
  {id: 'demo-personas', video: demoPersonas as unknown as Video},
];
