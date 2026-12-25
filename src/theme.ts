import {loadFont} from '@remotion/fonts';
import {staticFile} from 'remotion';
import type {Palette} from './types';

export const W = 1080;
export const H = 1920;

// Fuentes incluidas en /public/fonts (licencia OFL), así el render no depende de internet.
const files: Array<[string, string, string]> = [
  ['JetBrains Mono', 'jetbrains-mono-latin-800-normal.woff2', '800'],
  ['Unbounded', 'unbounded-latin-500-normal.woff2', '500'],
  ['Unbounded', 'unbounded-latin-800-normal.woff2', '800'],
  ['Caveat', 'caveat-latin-600-normal.woff2', '600'],
  ['IBM Plex Mono', 'ibm-plex-mono-latin-500-normal.woff2', '500'],
  ['DM Serif Display', 'dm-serif-display-latin-400-normal.woff2', '400'],
  ['Inter', 'inter-latin-500-normal.woff2', '500'],
  ['Inter', 'inter-latin-700-normal.woff2', '700'],
  ['Playfair Display', 'playfair-display-latin-700-normal.woff2', '700'],
  ['Playfair Display', 'playfair-display-latin-900-normal.woff2', '900'],
  ['Courier Prime', 'courier-prime-latin-400-normal.woff2', '400'],
  ['Courier Prime', 'courier-prime-latin-700-normal.woff2', '700'],
  ['IM Fell English', 'im-fell-english-latin-400-normal.woff2', '400'],
  ['IM Fell English SC', 'im-fell-english-sc-latin-400-normal.woff2', '400'],
  ['Old Standard TT', 'old-standard-tt-latin-400-normal.woff2', '400'],
  ['Old Standard TT', 'old-standard-tt-latin-700-normal.woff2', '700'],
];
for (const [family, file, weight] of files) {
  loadFont({family, url: staticFile(`fonts/${file}`), weight}).catch((e) => console.error(e));
}
loadFont({
  family: 'Playfair Display',
  url: staticFile('fonts/playfair-display-latin-400-italic.woff2'),
  weight: '400',
  style: 'italic',
}).catch((e) => console.error(e));
for (const [family, file] of [
  ['IM Fell English', 'im-fell-english-latin-400-italic.woff2'],
  ['Old Standard TT', 'old-standard-tt-latin-400-italic.woff2'],
]) {
  loadFont({family, url: staticFile(`fonts/${file}`), weight: '400', style: 'italic'}).catch((e) => console.error(e));
}

// variable: peso y ancho (titulares anchos del estilo neon)
/** se resuelve cuando la fuente ancha ya se puede medir (portadas) */
export const wideReady = loadFont({family: 'Archivo', url: staticFile('fonts/archivo-latin-wdth-normal.woff2'), weight: '100 900', stretch: '62% 125%'}).catch((e) =>
  console.error(e),
);

export const fonts = {
  /** titular ancho: usar con fontWeight 900 y fontStretch '125%' */
  wide: 'Archivo, sans-serif',
  jet: '"JetBrains Mono", monospace',
  extended: 'Unbounded, sans-serif',
  script: 'Caveat, cursive',
  mono: '"IBM Plex Mono", monospace',
  serif: '"DM Serif Display", serif',
  ui: 'Inter, sans-serif',
  playfair: '"Playfair Display", serif',
  typewriter: '"Courier Prime", monospace',
  /** Imprenta antigua (siglos XVI–XIX) para recortes y documentos. */
  fell: '"IM Fell English", serif',
  fellSC: '"IM Fell English SC", serif',
  /** Periódico del XIX. */
  oldstd: '"Old Standard TT", serif',
};

/** Paleta del canal (historia de México). */
export const mx = {
  paper: '#EAE2CD',
  ink: '#2A241C',
  terracota: '#A8452E',
  ocre: '#A8813A',
  salvia: '#8A9A7B',
  sepiaA: '#d8c39a',
  sepiaB: '#a98b5d',
};

/** Paleta del estilo neon (ciencia y tecnología). */
export const neon = {
  night: '#0d0d18',
  orange: '#ff4a1f',
  amber: '#ffa51f',
  blue: '#2b3dff',
  lime: '#dcff2e',
};

/** Paleta de «Códice de noche» (mitos, prehistoria y palabras del náhuatl). */
export const noche = {
  obsidiana: '#0B0A10',
  hueso: '#F3E6CC',
  turquesa: '#2FD6C3',
  cempasuchil: '#FFB02E',
  grana: '#E0355F',
  brasa: '#FF7A45',
  tenue: '#a59cc4',
};

export const defaultPalette: Palette = {
  ink: '#16130f',
  paper: '#ece4d4',
  cream: '#f4eedf',
  mustard: '#c99a2e',
  sky: '#3d7fd1',
  accent: '#e8643c',
};
