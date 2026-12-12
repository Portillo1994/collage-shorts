import type {Video} from '../src/types';
import volcanes from './volcanes.json';

const v = volcanes as unknown as Video;

/** Registra aquí cada video para verlo en el Studio. El primero es el que abre por defecto. */
export const videos: Array<{id: string; video: Video}> = [
  {id: 'volcanes', video: v},
  {
    id: 'volcanes-ui',
    video: {
      ...v,
      ui: {
        comment: {user: 'seguidor', text: '¿Editores, estamos fritos?'},
        chat: {prompt: 'Hazme un collage animado de la leyenda.', files: ['volcanes.mp4', 'timeline']},
        badge: 'Hecho en código',
        timeline: true,
      },
    },
  },
];
