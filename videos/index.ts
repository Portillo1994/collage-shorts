import type {Video} from '../src/types';
import volcanes from './volcanes.json';
import naves from './naves-cortes.json';
import navesDoc from './naves-cortes-doc.json';
import mayasE01 from './mayas-guerra-e01.json';
import mayasE01Madera from './mayas-guerra-e01-madera.json';
import mayasE01Codigo from './mayas-guerra-e01-codigo.json';
import mayasMunecos from './mayas-guerra-munecos.json';
import mayasGuerra from './mayas-guerra.json';

/** Registra aquí cada video para verlo en el Studio. El primero es el que abre por defecto. */
export const videos: Array<{id: string; video: Video}> = [
  {id: 'volcanes', video: volcanes as unknown as Video},
  {id: 'naves-cortes', video: naves as unknown as Video},
  {id: 'naves-cortes-doc', video: navesDoc as unknown as Video},
  {id: 'mayas-guerra-e01', video: mayasE01 as unknown as Video},
  {id: 'mayas-guerra-e01-madera', video: mayasE01Madera as unknown as Video},
  {id: 'mayas-guerra-e01-codigo', video: mayasE01Codigo as unknown as Video},
  {id: 'mayas-guerra-munecos', video: mayasMunecos as unknown as Video},
  {id: 'mayas-guerra', video: mayasGuerra as unknown as Video},
];
