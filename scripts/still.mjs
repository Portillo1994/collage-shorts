// Saca cuadros sueltos para revisar sin renderizar todo.
// Uso: npm run still -- videos/volcanes.json 1.5 4 7.2 [--safe]   (segundos; --safe dibuja las zonas de la app)
import {spawnSync} from 'node:child_process';
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {basename, resolve} from 'node:path';
import {browserArgs, composicion} from './_common.mjs';

const argv = process.argv.slice(2);
const safe = argv.includes('--safe');
const [json, ...times] = argv.filter((a) => a !== '--safe');
if (!json) {
  console.error('Uso: npm run still -- videos/<video>.json <seg> [<seg> ...]');
  process.exit(1);
}
const comp = composicion(json);
const name = basename(json, '.json');
mkdirSync('out/stills', {recursive: true});
let props = resolve(json);
if (safe) {
  const v = JSON.parse(readFileSync(json, 'utf8'));
  v.safeZone = true;
  props = resolve(`out/stills/${name}.safe.json`);
  writeFileSync(props, JSON.stringify(v));
}
for (const t of times.length ? times : ['1']) {
  const frame = Math.round(Number(t) * comp.fps);
  const out = `out/stills/${name}_${t}s.png`;
  const r = spawnSync(
    'npx',
    ['remotion', 'still', 'src/index.ts', comp.id, out, `--props=${props}`, `--frame=${frame}`, ...browserArgs()],
    {stdio: ['ignore', 'ignore', 'inherit']},
  );
  if (r.status !== 0) process.exit(r.status ?? 1);
  console.log(out);
}
