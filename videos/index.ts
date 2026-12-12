import type {Video} from '../src/types';
import volcanes from './volcanes.json';

/** Registra aquí cada video para verlo en el Studio. El primero es el que abre por defecto. */
export const videos: Array<{id: string; video: Video}> = [{id: 'volcanes', video: volcanes as unknown as Video}];
