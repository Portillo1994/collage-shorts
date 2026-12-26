// Miniatura horizontal 1920×1080 para YouTube desde "cover" del JSON (escena en coordenadas de 1920×1080).
// Uso: npm run miniatura -- videos/miniaturas/amanecer-a.json
import {spawnSync} from 'node:child_process';
import {mkdirSync, readFileSync} from 'node:fs';
import {basename, resolve} from 'node:path';
import {browserArgs} from './_common.mjs';

const json = process.argv[2];
const video = json ? JSON.parse(readFileSync(json, 'utf8')) : {};
if (!video.cover?.scene) {
  console.error('Uso: npm run miniatura -- videos/miniaturas/<nombre>.json   (el JSON necesita "cover.scene")');
  process.exit(1);
}
mkdirSync('out/miniaturas', {recursive: true});
const out = `out/miniaturas/${basename(json, '.json')}.jpg`;
const frame = Math.round((video.cover.at ?? 1) * (video.fps ?? 30));
const r = spawnSync('npx', ['remotion', 'still', 'src/index.ts', 'Miniatura', out, `--props=${resolve(json)}`, `--frame=${frame}`, '--image-format=jpeg', '--jpeg-quality=92', ...browserArgs()], {stdio: ['ignore', 'ignore', 'inherit']});
if (r.status !== 0) process.exit(r.status ?? 1);
console.log(out);
