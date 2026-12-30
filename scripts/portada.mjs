// Portadas 1080×1920 desde "cover" (una) o "covers" (varias, una por clave) del JSON, con su recorte 3:4 de la cuadrícula de Instagram.
// Uso: npm run portada -- videos/vacio.json [clave …] [--safe]
import {spawnSync} from 'node:child_process';
import {mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {basename, resolve} from 'node:path';
import {browserArgs} from './_common.mjs';

const argv = process.argv.slice(2);
const safe = argv.includes('--safe');
const [json, ...solo] = argv.filter((a) => a !== '--safe');
const video = json ? JSON.parse(readFileSync(json, 'utf8')) : {};
const covers = video.covers ?? (video.cover ? {'': video.cover} : {});
const claves = Object.keys(covers).filter((k) => !solo.length || solo.includes(k));
if (!claves.length) {
  console.error('Uso: npm run portada -- videos/<video>.json [clave …]   (el JSON necesita "cover" o "covers")');
  process.exit(1);
}
mkdirSync('out/portadas', {recursive: true});
for (const k of claves) {
  const cover = covers[k];
  const base = `out/portadas/${basename(json, '.json')}${k && `-${k}`}`;
  const out = `${base}${safe ? '.safe' : ''}.png`;
  const props = resolve(`${base}.props.json`);
  writeFileSync(props, JSON.stringify({...video, cover, safeZone: safe}));
  const frame = Math.round((cover.at ?? 1) * (video.fps ?? 30));
  const r = spawnSync('npx', ['remotion', 'still', 'src/index.ts', 'Portada', out, `--props=${props}`, `--frame=${frame}`, ...browserArgs()], {stdio: ['ignore', 'ignore', 'inherit']});
  rmSync(props);
  if (r.status !== 0) process.exit(r.status ?? 1);
  console.log(out);
  if (safe) continue;
  const c = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', out, '-vf', 'crop=1080:1440', `${base}-3x4.png`], {stdio: 'inherit'});
  if (c.status === 0) console.log(`${base}-3x4.png`);
  else console.error('Sin recorte 3:4: falta ffmpeg');
}
