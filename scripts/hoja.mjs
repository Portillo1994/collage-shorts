// Hoja de contacto: muchos cuadros de una vez (empaqueta una sola vez y los saca en paralelo).
// Uso: node scripts/hoja.mjs videos/<v>.json 0 1.5 4 … [--safe] [--escala 0.4] [--cols 5]   → out/stills/<v>_hoja.png
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import {spawnSync} from 'node:child_process';
import {mkdirSync, readFileSync} from 'node:fs';
import {basename, resolve} from 'node:path';
import {browserArgs} from './_common.mjs';

const argv = process.argv.slice(2);
const opt = (n, d) => {
  const i = argv.indexOf(n);
  return i < 0 ? d : Number(argv.splice(i, 2)[1]);
};
const escala = opt('--escala', 0.4);
const cols = opt('--cols', 5);
const safe = argv.includes('--safe');
const [json, ...times] = argv.filter((a) => a !== '--safe');
const name = basename(json, '.json');
const inputProps = {...JSON.parse(readFileSync(json, 'utf8')), ...(safe ? {safeZone: true} : {})};
const browserExecutable = browserArgs()[0]?.split('=')[1];
mkdirSync('out/stills', {recursive: true});
const serveUrl = await bundle({entryPoint: resolve('src/index.ts')});
const composition = await selectComposition({serveUrl, id: 'CollageShort', inputProps, browserExecutable});
const cola = times.map((t, i) => ({t: Number(t), out: `out/stills/${name}_h${String(i).padStart(2, '0')}.png`}));
const files = cola.map((q) => q.out);
await Promise.all(
  Array.from({length: 4}, async () => {
    for (let q = cola.shift(); q; q = cola.shift())
      await renderStill({serveUrl, composition, inputProps, browserExecutable, output: q.out, frame: Math.min(composition.durationInFrames - 1, Math.round(q.t * 30)), scale: escala});
  }),
);
const filas = Math.ceil(files.length / cols);
const hoja = `out/stills/${name}_hoja.png`;
spawnSync('ffmpeg', ['-v', 'error', '-y', ...files.flatMap((f) => ['-i', f]), '-filter_complex', files.length > 1 ? `${files.map((_, i) => `[${i}]`).join('')}xstack=inputs=${files.length}:fill=white:layout=${files.map((_, i) => `${i % cols ? Array(i % cols).fill('w0').join('+') : 0}_${Math.floor(i / cols) ? Array(Math.floor(i / cols)).fill('h0').join('+') : 0}`).join('|')}` : 'null', '-frames:v', '1', hoja], {stdio: 'inherit'});
console.log(hoja, `${cols}x${filas}`);
process.exit(0);
