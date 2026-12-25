import {existsSync} from 'node:fs';

/** Chromium ya instalado en la nube de Claude Code; en tu compu Remotion baja el suyo. */
export function browserArgs() {
  const candidates = [
    process.env.REMOTION_BROWSER,
    '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell',
  ].filter(Boolean);
  const found = candidates.find((p) => existsSync(p));
  return found ? [`--browser-executable=${found}`] : [];
}
