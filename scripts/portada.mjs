// Portada 1080×1920 desde "cover" del JSON.
// Uso: npm run portada -- videos/apolo-celular.json
import {spawnSync} from 'node:child_process';
import {mkdirSync, readFileSync} from 'node:fs';
import {basename, resolve} from 'node:path';
import {browserArgs} from './_common.mjs';

const json = process.argv[2];
const video = json ? JSON.parse(readFileSync(json, 'utf8')) : {};
if (!video.cover) {
  console.error('Uso: npm run portada -- videos/<video>.json   (el JSON necesita "cover")');
  process.exit(1);
}
mkdirSync('out/portadas', {recursive: true});
const out = `out/portadas/${basename(json, '.json')}.png`;
const frame = Math.round((video.cover.at ?? 1) * (video.fps ?? 30));
const r = spawnSync('npx', ['remotion', 'still', 'src/index.ts', 'Portada', out, `--props=${resolve(json)}`, `--frame=${frame}`, ...browserArgs()], {stdio: ['ignore', 'ignore', 'inherit']});
if (r.status !== 0) process.exit(r.status ?? 1);
console.log(out);
