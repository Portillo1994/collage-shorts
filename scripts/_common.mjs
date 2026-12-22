import {existsSync, readFileSync} from 'node:fs';

/** Chromium ya instalado en la nube de Claude Code; en tu compu Remotion baja el suyo. */
export function browserArgs() {
  const candidates = [
    process.env.REMOTION_BROWSER,
    '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell',
  ].filter(Boolean);
  const found = candidates.find((p) => existsSync(p));
  return found ? [`--browser-executable=${found}`] : [];
}

/** Composición y fps según el formato del JSON ("vuelo" = una sola toma; si no, collage por escenas). */
export function composicion(json) {
  const v = JSON.parse(readFileSync(json, 'utf8'));
  return {id: v.formato === 'vuelo' ? 'Vuelo' : 'CollageShort', fps: v.fps ?? 30};
}
