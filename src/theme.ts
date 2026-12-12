import {loadFont} from '@remotion/fonts';
import {staticFile} from 'remotion';
import type {Palette} from './types';

export const W = 1080;
export const H = 1920;

// Fuentes incluidas en /public/fonts (licencia OFL), así el render no depende de internet.
const files: Array<[string, string, string]> = [
  ['Unbounded', 'unbounded-latin-500-normal.woff2', '500'],
  ['Unbounded', 'unbounded-latin-800-normal.woff2', '800'],
  ['Caveat', 'caveat-latin-600-normal.woff2', '600'],
  ['IBM Plex Mono', 'ibm-plex-mono-latin-500-normal.woff2', '500'],
  ['DM Serif Display', 'dm-serif-display-latin-400-normal.woff2', '400'],
  ['Inter', 'inter-latin-500-normal.woff2', '500'],
  ['Inter', 'inter-latin-700-normal.woff2', '700'],
];
for (const [family, file, weight] of files) {
  loadFont({family, url: staticFile(`fonts/${file}`), weight}).catch((e) => console.error(e));
}

export const fonts = {
  extended: 'Unbounded, sans-serif',
  script: 'Caveat, cursive',
  mono: '"IBM Plex Mono", monospace',
  serif: '"DM Serif Display", serif',
  ui: 'Inter, sans-serif',
};

export const defaultPalette: Palette = {
  ink: '#16130f',
  paper: '#ece4d4',
  cream: '#f4eedf',
  mustard: '#c99a2e',
  sky: '#3d7fd1',
  accent: '#e8643c',
};
