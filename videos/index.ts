import type {Video} from '../src/types';
import volcanes from './volcanes.json';
import naves from './naves-cortes.json';
import navesDoc from './naves-cortes-doc.json';
import conejo from './conejo-luna.json';
import nochebuena from './nochebuena.json';
import nochebuena9 from './nochebuena-v9.json';
import camara from './camara-demo.json';
import reparto from './reparto-noche.json';

/** Registra aquí cada video para verlo en el Studio. El primero es el que abre por defecto. */
import demoCamara from './demo-camara.json';
import demoActuacion from './demo-actuacion.json';
import demoAjolote from './demo-ajolote.json';
import demoDj from './demo-dj.json';
import timeWarp from './time-warp.json';
import blackCoffee from './black-coffee.json';
import demoFlex from './demo-flex.json';
import demoFlexAntes from './demo-flex-antes.json';
import demoPersonas from './demo-personas.json';
import apolo from './apolo-celular.json';
import luna from './luna-navidad.json';
import maccabi from './maccabi-house.json';
import paralello from './universo-paralello.json';
import dayZero from './day-zero.json';
import inocentes from './inocentes.json';
import chipil from './chipil.json';
import dayZeroDisco from './day-zero-disco.json';

export const videos: Array<{id: string; video: Video}> = [
  {id: 'volcanes', video: volcanes as unknown as Video},
  {id: 'naves-cortes', video: naves as unknown as Video},
  {id: 'conejo-luna', video: conejo as unknown as Video},
  {id: 'nochebuena', video: nochebuena as unknown as Video},
  {id: 'nochebuena-v9', video: nochebuena9 as unknown as Video},
  {id: 'camara-demo', video: camara as unknown as Video},
  {id: 'reparto-noche', video: reparto as unknown as Video},
  {id: 'naves-cortes-doc', video: navesDoc as unknown as Video},
  {id: 'apolo-celular', video: apolo as unknown as Video},
  {id: 'luna-navidad', video: luna as unknown as Video},
  {id: 'maccabi-house', video: maccabi as unknown as Video},
  {id: 'chipil', video: chipil as unknown as Video},
  {id: 'inocentes', video: inocentes as unknown as Video},
  {id: 'universo-paralello', video: paralello as unknown as Video},
  {id: 'day-zero', video: dayZero as unknown as Video},
  {id: 'day-zero-disco', video: dayZeroDisco as unknown as Video},
  {id: 'demo-camara', video: demoCamara as unknown as Video},
  {id: 'demo-actuacion', video: demoActuacion as unknown as Video},
  {id: 'demo-ajolote', video: demoAjolote as unknown as Video},
  {id: 'demo-dj', video: demoDj as unknown as Video},
  {id: 'black-coffee', video: blackCoffee as unknown as Video},
  {id: 'time-warp', video: timeWarp as unknown as Video},
  {id: 'demo-flex', video: demoFlex as unknown as Video},
  {id: 'demo-flex-antes', video: demoFlexAntes as unknown as Video},
  {id: 'demo-personas', video: demoPersonas as unknown as Video},
];
