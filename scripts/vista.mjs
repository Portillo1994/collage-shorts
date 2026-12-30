// Vista rápida de los dibujos de Historia MX y de Universo Paralello, sin Remotion (medio segundo por cuadro).
//   node scripts/vista.mjs --elenco [salida.png]                       hoja con todos los personajes
//   node scripts/vista.mjs --mx [itzel chipil …]                      hoja del Elenco México (out/elenco-mx.png) y, por nombre, poses y gestos (out/actua-*.png)
//   node scripts/vista.mjs --giros [plumon alok …]                     hojas de cada personaje desde todos los lados: out/giros-*.png
//   node scripts/vista.mjs videos/inocentes.json 0 1.8 4 [--guia]      cuadros del video (sin subtítulos) en una tira: out/vista.png
//   node scripts/vista.mjs videos/inocentes.json --portada             portada 1080×1920 y recorte 3:4 en out/portadas/
import {createRequire} from 'node:module';
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const RAIZ = path.resolve(import.meta.dirname, '..');
const {buildSync} = require('esbuild');
const {chromium} = require('playwright');
const args = process.argv.slice(2);
const cargar = (arch) => {
  const js = buildSync({entryPoints: [path.join(RAIZ, arch)], bundle: true, write: false, format: 'cjs', platform: 'node', logLevel: 'error'}).outputFiles[0].text;
  const m = {exports: {}};
  new Function('module', 'exports', 'require', js)(m, m.exports, require);
  return m.exports;
};
const F = [['Playfair Display', 900, 'playfair-display-latin-900-normal'], ['Playfair Display', 700, 'playfair-display-latin-700-normal'], ['Unbounded', 800, 'unbounded-latin-800-normal'], ['Inter', 700, 'inter-latin-700-normal'], ['Caveat', 600, 'caveat-latin-600-normal'], ['IM Fell English', 400, 'im-fell-english-latin-400-normal'], ['Playfair Display', 400, 'playfair-display-latin-400-italic', 'italic']];
const css = F.map(([a, w, x, s]) => `@font-face{font-family:'${a}';font-weight:${w};font-style:${s ?? 'normal'};src:url(data:font/woff2;base64,${readFileSync(path.join(RAIZ, 'public/fonts', `${x}.woff2`)).toString('base64')})}`).join('') + 'body{margin:0;background:#111}';
const nav = await chromium.launch();
const foto = async (html, w, h, sal, esc = 1) => {
  const pg = await nav.newPage({viewport: {width: w, height: h}, deviceScaleFactor: esc});
  await pg.setContent(`<style>${css}</style>${html}`);
  await pg.evaluate(async (fs) => { await Promise.all(fs.map(([a, k, , s]) => document.fonts.load(`${s ?? ''} ${k} 40px '${a}'`))); }, F);
  await pg.evaluate(() => Promise.all([...document.querySelectorAll('image')].map((i) => i.decode())));
  await pg.screenshot({path: sal, clip: {x: 0, y: 0, width: w, height: h}});
  await pg.close();
};
mkdirSync(path.join(RAIZ, 'out/portadas'), {recursive: true});
if (args[0] === '--elenco') {
  const {hojaElenco} = cargar('src/lib/inocentes.ts');
  await foto(`<svg width="2160" height="1920">${hojaElenco()}</svg>`, 2160, 1920, args[1] ?? path.join(RAIZ, 'out/elenco.png'));
} else if (args[0] === '--mx') {
  await foto(`<svg width="2600" height="1500">${cargar('src/lib/elencoMx.ts').hojaMx()}</svg>`, 2600, 1500, path.join(RAIZ, 'out/elenco-mx.png'));
  const {hojaActor} = cargar('src/lib/actores.ts');
  for (const q of args.slice(1)) await foto(`<svg width="2400" height="1700">${hojaActor(q)}</svg>`, 2400, 1700, path.join(RAIZ, `out/actua-${q}.png`));
} else if (args[0] === '--giros') {
  const m = cargar('src/lib/giros.ts');
  const solo = args.slice(1);
  const hojas = [['peludo', 'PELUDO', m.peludoGira], ['swarup', 'SWARUP', m.swarupGira], ...cargar('src/lib/girosElenco.ts').HOJAS, ...cargar('src/lib/elencoMx.ts').HOJAS_MX].filter(([a]) => !solo.length || solo.includes(a));
  await Promise.all(hojas.map(([a, nom, fn]) => foto(`<svg width="2400" height="1560">${m.hojaGiros(nom, fn)}</svg>`, 2400, 1560, path.join(RAIZ, `out/giros-${a}.png`))));
} else {
  const v = JSON.parse(readFileSync(args[0], 'utf8'));
  const capa = v.scenes.flatMap((s) => s.layers).find((l) => ['inocentes', 'paralello', 'peludo'].includes(l.type));
  const {drawInocentes, portada} = cargar('src/lib/inocentes.ts');
  const png = (a) => `data:image/png;base64,${readFileSync(path.join(RAIZ, 'public', a)).toString('base64')}`;
  const pintado = capa.pintado && cargar('src/lib/paralelloPintado.ts');
  const dibuja = pintado ? (l, t, id) => pintado.drawPintado(l, t, id, png) : capa.escena ? (l, t, id) => cargar('src/lib/peludoEscena.ts').drawEscena(l, t, id, png) : capa.cuadros ? (l, t, id) => cargar('src/lib/peludoCuadros.ts').drawCuadros(l, t, id, png) : capa.type === 'peludo' ? cargar('src/lib/peludoPrueba.ts').drawPeludo : capa.type === 'paralello' ? cargar('src/lib/paralello.ts').drawParalello : drawInocentes;
  if (args.includes('--portada')) {
    const s = `<svg width="1080" height="1920">${portada(capa)}</svg>`;
    const nom = path.basename(args[0], '.json');
    await foto(s, 1080, 1920, path.join(RAIZ, `out/portadas/${nom}.png`));
    await foto(`<div style="margin-top:-240px">${s}</div>`, 1080, 1440, path.join(RAIZ, `out/portadas/${nom}-3x4.png`));
  } else {
    const ts = args.slice(1).filter((a) => !a.startsWith('--')).map(Number);
    const c = Math.min(6, ts.length);
    const filas = Math.ceil(ts.length / c);
    const guia = args.includes('--guia') ? '<rect y="250" x="90" width="900" height="230" fill="#fff" opacity=".55"/><path d="M0 220H1080M0 1520H1080M930 720V1520" stroke="red" stroke-width="4" fill="none"/>' : '';
    const k = 0.42;
    await foto(ts.map((t, i) => `<svg style="position:absolute;left:${(i % c) * 1080 * k}px;top:${Math.floor(i / c) * 1920 * k}px" width="${1080 * k}" height="${1920 * k}" viewBox="0 0 1080 1920">${dibuja(capa, t, `v${i}`)}${guia}<text x="20" y="60" font-size="50" font-family="Inter" fill="#fff" stroke="#000" stroke-width="8" paint-order="stroke">${t}</text></svg>`).join(''), Math.round(c * 1080 * k), Math.round(filas * 1920 * k), path.join(RAIZ, 'out/vista.png'));
  }
}
await nav.close();
