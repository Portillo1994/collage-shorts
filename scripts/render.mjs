// Uso: npm run render -- videos/volcanes.json [out/volcanes.mp4] [--frames=690-820]  (--frames: solo ese tramo, para probar una escena)
import {spawnSync} from 'node:child_process';
import {mkdirSync} from 'node:fs';
import {basename, resolve} from 'node:path';
import {browserArgs} from './_common.mjs';

const args = process.argv.slice(2);
const json = args.find((a) => a.endsWith('.json'));
if (!json) {
  console.error('Uso: npm run render -- videos/<video>.json [salida.mp4]');
  process.exit(1);
}
const name = basename(json, '.json');
const out = args.find((a) => a.endsWith('.mp4')) ?? `out/${name}.mp4`;
mkdirSync('out', {recursive: true});

const propsPath = resolve(json);
const frames = args.filter((a) => a.startsWith('--frames='));

const r = spawnSync(
  'npx',
  ['remotion', 'render', 'src/index.ts', 'CollageShort', out, `--props=${propsPath}`, '--codec=h264', '--crf=18', ...frames, ...browserArgs()],
  {stdio: 'inherit'},
);
process.exit(r.status ?? 1);
