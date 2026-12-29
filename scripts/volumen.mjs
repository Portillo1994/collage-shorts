// Volumen final de un MP4: −14 LUFS y pico real < −1 dB, sin compresión (solo ganancia + limitador de picos). La imagen no se toca.
// Lo usa render.mjs; también solo: node scripts/volumen.mjs out/x.mp4
import {spawnSync} from 'node:child_process';
import {renameSync, rmSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

const META = -14;
const PICO = -1;

const ffmpeg = (args) => spawnSync('ffmpeg', ['-hide_banner', '-nostats', ...args], {encoding: 'utf8'});

/** Volumen integrado y pico real; null si no hay ffmpeg, no hay audio o es silencio. */
export function measure(file) {
  const r = ffmpeg(['-i', file, '-vn', '-af', 'ebur128=peak=true:framelog=quiet', '-f', 'null', '-']);
  if (r.error || r.status !== 0) return null;
  const lufs = Number(r.stderr.match(/I:\s+(-?[\d.]+) LUFS/)?.[1]);
  const peak = Number(r.stderr.match(/Peak:\s+(-?[\d.]+) dBFS/)?.[1]);
  return Number.isFinite(lufs) && Number.isFinite(peak) && lufs > -60 ? {lufs, peak} : null;
}

export function finalVolume(file) {
  const before = measure(file);
  if (!before) {
    console.log('Volumen: sin audio que medir (o falta ffmpeg); el archivo queda igual.');
    return;
  }
  if (Math.abs(before.lufs - META) <= 0.5 && before.peak <= PICO) {
    console.log(`Volumen: ya estaba bien (${before.lufs} LUFS, pico ${before.peak} dB).`);
    return;
  }
  const tmp = file.replace(/\.mp4$/, '.volumen.mp4');
  let gain = META - before.lufs;
  let after = null;
  // el limitador se come un poco de volumen: se corrige y se repite, siempre desde el audio original
  for (let i = 0; i < 3; i++) {
    const r = ffmpeg(['-y', '-i', file, '-map', '0:v', '-map', '0:a', '-c:v', 'copy', '-af',
      `aresample=192000,volume=${gain.toFixed(2)}dB,alimiter=limit=0.79:attack=1:release=40:level=0:latency=1,aresample=48000`,
      '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', tmp]);
    after = r.status === 0 ? measure(tmp) : null;
    if (!after || Math.abs(after.lufs - META) <= 0.3) break;
    gain += META - after.lufs;
  }
  if (!after) {
    rmSync(tmp, {force: true});
    console.warn('Volumen: no se pudo ajustar; el archivo queda como salió.');
    return;
  }
  renameSync(tmp, file);
  console.log(`Volumen: de ${before.lufs} a ${after.lufs} LUFS, pico ${after.peak} dB.`);
  if (after.peak > PICO) console.warn('Ojo: el pico real pasa de −1 dB.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) finalVolume(process.argv[2]);
