// Uso: npm run render -- videos/volcanes.json [out/volcanes.mp4] [--sin-volumen] [--4k]
// Al terminar deja el volumen final en −14 LUFS con pico real menor a −1 dB (scripts/volumen.mjs).
import {spawnSync} from 'node:child_process';
import {mkdirSync} from 'node:fs';
import {basename, resolve} from 'node:path';
import {browserArgs} from './_common.mjs';
import {finalVolume} from './volumen.mjs';

const args = process.argv.slice(2);
const json = args.find((a) => a.endsWith('.json'));
if (!json) {
  console.error('Uso: npm run render -- videos/<video>.json [salida.mp4]');
  process.exit(1);
}
const name = basename(json, '.json');
const out = args.find((a) => a.endsWith('.mp4')) ?? `out/${name}${args.includes('--4k') ? '-4k' : ''}.mp4`;
mkdirSync('out', {recursive: true});

const propsPath = resolve(json);

const r = spawnSync(
  'npx',
  ['remotion', 'render', 'src/index.ts', 'CollageShort', out, `--props=${propsPath}`, '--codec=h264', '--crf=18', '--concurrency=100%', ...(args.includes('--4k') ? ['--scale=2', '--jpeg-quality=95'] : []), ...browserArgs()],
  {stdio: 'inherit'},
);
if (r.status !== 0) process.exit(r.status ?? 1);
if (!args.includes('--sin-volumen')) finalVolume(out);
