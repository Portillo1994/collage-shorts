// Uso: npm run render -- videos/volcanes.json [out/volcanes.mp4] [--ui]
import {spawnSync} from 'node:child_process';
import {readFileSync, mkdirSync, writeFileSync} from 'node:fs';
import {basename, resolve} from 'node:path';
import {browserArgs} from './_common.mjs';

const args = process.argv.slice(2);
const json = args.find((a) => a.endsWith('.json'));
if (!json) {
  console.error('Uso: npm run render -- videos/<video>.json [salida.mp4] [--ui]');
  process.exit(1);
}
const name = basename(json, '.json');
const out = args.find((a) => a.endsWith('.mp4')) ?? `out/${name}.mp4`;
mkdirSync('out', {recursive: true});

let propsPath = resolve(json);
if (args.includes('--ui')) {
  const v = JSON.parse(readFileSync(json, 'utf8'));
  v.ui ??= {chat: {prompt: v.title}, timeline: true, badge: 'Hecho en código'};
  propsPath = resolve(`out/${name}.ui.props.json`);
  writeFileSync(propsPath, JSON.stringify(v));
}

const r = spawnSync(
  'npx',
  ['remotion', 'render', 'src/index.ts', 'CollageShort', out, `--props=${propsPath}`, '--codec=h264', '--crf=18', ...browserArgs()],
  {stdio: 'inherit'},
);
process.exit(r.status ?? 1);
