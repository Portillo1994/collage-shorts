// Uso: npm run render -- videos/volcanes.json [out/volcanes.mp4]
import {spawnSync} from 'node:child_process';
import {mkdirSync} from 'node:fs';
import {basename, resolve} from 'node:path';
import {browserArgs, composicion} from './_common.mjs';

const args = process.argv.slice(2);
const json = args.find((a) => a.endsWith('.json'));
if (!json) {
  console.error('Uso: npm run render -- videos/<video>.json [salida.mp4]');
  process.exit(1);
}
const comp = composicion(json);
const name = basename(json, '.json');
const out = args.find((a) => a.endsWith('.mp4')) ?? `out/${name}.mp4`;
mkdirSync('out', {recursive: true});

const propsPath = resolve(json);

const r = spawnSync(
  'npx',
  ['remotion', 'render', 'src/index.ts', comp.id, out, `--props=${propsPath}`, '--codec=h264', '--crf=18', ...browserArgs()],
  {stdio: 'inherit'},
);
process.exit(r.status ?? 1);
