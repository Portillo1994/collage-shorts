// Portada 1080×1920 desde "cover" del JSON.
// Uso: npm run portada -- videos/apolo-celular.json   (con "covers" salen también <video>-b.png, <video>-c.png…)
import {spawnSync} from 'node:child_process';
import {mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {basename, resolve} from 'node:path';
import {browserArgs} from './_common.mjs';

const json = process.argv[2];
const video = json ? JSON.parse(readFileSync(json, 'utf8')) : {};
if (!video.cover) {
  console.error('Uso: npm run portada -- videos/<video>.json   (el JSON necesita "cover")');
  process.exit(1);
}
mkdirSync('out/portadas', {recursive: true});
for (const [i, cover] of [video.cover, ...(video.covers ?? [])].entries()) {
  const out = `out/portadas/${basename(json, '.json')}${i ? `-${'abcdefgh'[i]}` : ''}.png`;
  const props = `${out}.json`;
  writeFileSync(props, JSON.stringify({...video, cover, covers: undefined}));
  const frame = Math.round((cover.at ?? 1) * (video.fps ?? 30));
  const r = spawnSync('npx', ['remotion', 'still', 'src/index.ts', 'Portada', out, `--props=${resolve(props)}`, `--frame=${frame}`, ...browserArgs()], {stdio: ['ignore', 'ignore', 'inherit']});
  rmSync(props);
  if (r.status !== 0) process.exit(r.status ?? 1);
  console.log(out);
}
