// Portadas v2 de «¿Tenochtitlan y Teotihuacan son la misma ciudad?»: composición por capas en HTML, sin créditos.
// Uso: node scripts/portadas-teotihuacan-v2.mjs   → out/portadas-teotihuacan-v2/*_9x16.png y *_3x4.png
// Todo lo importante vive en el recorte central 3:4 (y 240–1680).
import {createRequire} from 'node:module';
import {mkdirSync, readFileSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');

const uri = (f, m) => `data:${m};base64,${readFileSync(resolve('public', f)).toString('base64')}`;
const MAPA = uri('assets/tlaxcala-aliados/lamina-tenochtitlan.jpg', 'image/jpeg');
const PIR = uri('assets/teotihuacan/rec-piramide.png', 'image/png');
const MEX = uri('assets/teotihuacan/rec-mexicas.png', 'image/png');
const FUEGO = uri('assets/teotihuacan/ia-incendio.jpg', 'image/jpeg');

// borde rasgado: polígono con ruido determinista
let s = 7;
const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
const linea = (x0, y0, x1, y1, amp, n = 46) =>
  Array.from({length: n + 1}, (_, i) => {
    const t = i / n;
    return [x0 + (x1 - x0) * t + (rnd() - 0.5) * amp, y0 + (y1 - y0) * t + (rnd() - 0.5) * amp];
  });
const pts = (a) => a.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ');
const rayos = (cx, cy, n, r, c, op = 1) =>
  `<g opacity="${op}">${Array.from({length: n}, (_, i) => {
    const a = (i / n) * 2 * Math.PI, b = a + Math.PI / n;
    return `<polygon points="${cx},${cy} ${cx + r * Math.cos(a)},${cy + r * Math.sin(a)} ${cx + r * Math.cos(b)},${cy + r * Math.sin(b)}" fill="${c}"/>`;
  }).join('')}</g>`;
const anillo = (cx, cy, r, amp, n = 120) =>
  pts(Array.from({length: n}, (_, i) => { const a = (i / n) * 2 * Math.PI, q = r + (rnd() - 0.5) * amp; return [cx + q * Math.cos(a), cy + q * Math.sin(a)]; }));
// título con volumen: sombra dura + contorno
const T = (t, y, size, fill, {x = 540, rot = 0, st = '#1a0f0b', sw = 26, d = 12, anchor = 'middle'} = {}) =>
  `<g transform="rotate(${rot} ${x} ${y})" font-family="Unb" font-weight="800" font-size="${size}" text-anchor="${anchor}" stroke-linejoin="round">
   <text x="${x + d}" y="${y + d}" fill="${st}" stroke="${st}" stroke-width="${sw}">${t}</text>
   <text x="${x}" y="${y}" fill="${st}" stroke="${st}" stroke-width="${sw}">${t}</text>
   <text x="${x}" y="${y}" fill="${fill}">${t}</text></g>`;
const etiqueta = (t, x, y, w, rot, bg, c, size = 40) =>
  `<g transform="translate(${x} ${y}) rotate(${rot})" filter="url(#sm)"><polygon points="${pts([...linea(-w / 2, -36, w / 2, -36, 5, 14), ...linea(w / 2, 36, -w / 2, 36, 5, 14)])}" fill="${bg}"/>
   <text y="${size * 0.36}" text-anchor="middle" font-family="Unb" font-weight="800" font-size="${size}" fill="${c}">${t}</text></g>`;
const defs = `<defs>
  <filter id="sh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="22" stdDeviation="20" flood-color="#000" flood-opacity=".6"/></filter>
  <filter id="sm" x="-30%" y="-60%" width="160%" height="240%"><feDropShadow dx="4" dy="8" stdDeviation="6" flood-color="#000" flood-opacity=".5"/></filter>
  <filter id="st" x="-10%" y="-10%" width="120%" height="120%"><feMorphology in="SourceAlpha" operator="dilate" radius="9" result="d"/><feFlood flood-color="#fbf6ea"/><feComposite in2="d" operator="in" result="b"/>
    <feMerge result="m"><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge><feDropShadow in="m" dx="0" dy="18" stdDeviation="16" flood-color="#000" flood-opacity=".65"/></filter>
  <filter id="gr"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  .9 0 0 0 -.25"/></filter>
  <filter id="pa"><feTurbulence type="fractalNoise" baseFrequency=".012 .02" numOctaves="4" seed="9"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.4 0 0 0 -.55"/></filter>
  <pattern id="ht" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="7" cy="7" r="2.6" fill="#000"/></pattern>
  <radialGradient id="vi" cx=".5" cy=".48" r=".78"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".62"/></radialGradient>
  </defs>`;
const acabado = `<rect width="1080" height="1920" filter="url(#pa)" opacity=".22" style="mix-blend-mode:multiply"/><rect width="1080" height="1920" fill="url(#vi)"/><rect width="1080" height="1920" filter="url(#gr)" opacity=".2" style="mix-blend-mode:overlay"/>`;
// lo que va después de <!--T--> (título y etiquetas) queda por encima de la textura
const svg = (c) => `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">${defs}${c.replace('<!--T-->', acabado)}</svg>`;
// el mapa mide 1200×1267 y el centro del lago cae en (613, 627), radio ≈ 535
const mapa = (cx, cy, r, extra = '') => { const k = r / 535; return `<image href="${MAPA}" x="${cx - 613 * k}" y="${cy - 627 * k}" width="${1200 * k}" height="${1267 * k}" ${extra}/>`; };
const pir = (cx, base, w, extra = '') => `<image href="${PIR}" x="${cx - w / 2}" y="${base - (w * 522) / 1400}" width="${w}" height="${(w * 522) / 1400}" ${extra}/>`;

const portadas = {
  // 1 · el lago de Tenochtitlan es el sol detrás de la pirámide de Teotihuacan
  '1-fusion': svg(`
    <radialGradient id="b1" cx=".5" cy=".5" r=".75"><stop offset="0" stop-color="#f7a531"/><stop offset=".55" stop-color="#d9481f"/><stop offset="1" stop-color="#6d1710"/></radialGradient>
    <rect width="1080" height="1920" fill="url(#b1)"/>${rayos(540, 930, 22, 1500, '#ffcf5a', 0.42)}
    <rect width="1080" height="1920" fill="url(#ht)" opacity=".1"/>
    <g filter="url(#sh)"><polygon points="${anillo(540, 930, 462, 16)}" fill="#fbf6ea"/></g>
    <clipPath id="c1"><circle cx="540" cy="930" r="440"/></clipPath><g clip-path="url(#c1)">${mapa(540, 930, 440, 'style="filter:saturate(1.35) contrast(1.12)"')}</g>
    ${pir(540, 1420, 1180, 'filter="url(#st)" style=""')}
    <image href="${MEX}" x="265" y="1130" width="550" height="639" filter="url(#st)"/>
    <g filter="url(#sh)"><polygon points="${pts([...linea(-20, 1700, 1100, 1672, 26), [1100, 1940], [-20, 1940]])}" fill="#1a0f0b"/></g>
    <!--T-->${etiqueta('TENOCHTITLAN', 300, 760, 430, -6, '#12507a', '#fbf3dd', 40)}${etiqueta('TEOTIHUACAN', 600, 1090, 410, 3, '#1a0f0b', '#fbf3dd', 40)}
    ${T('¿LA MISMA', 400, 134, '#fbf3dd', {rot: -2})}${T('CIUDAD?', 555, 168, '#ffd23f', {rot: -2})}`),
  // 2 · choque: las dos ciudades partidas por un rasgón
  '2-choque': (() => {
    const c = linea(-20, 1120, 1100, 800, 34);
    const borde = [...c, ...c.map(([x, y]) => [x, y + 34 + rnd() * 16]).reverse()];
    return svg(`
    <clipPath id="ca"><polygon points="${pts([...c, [1100, -20], [-20, -20]])}"/></clipPath><clipPath id="cb"><polygon points="${pts([...c, [1100, 1940], [-20, 1940]])}"/></clipPath>
    <g clip-path="url(#ca)"><rect width="1080" height="1920" fill="#1d4e89"/>${mapa(540, 640, 760, 'style="filter:saturate(1.4) contrast(1.12) brightness(.92)"')}</g>
    <g clip-path="url(#cb)"><image href="${FUEGO}" x="-300" y="640" width="1680" height="1312" preserveAspectRatio="xMidYMid slice" style="filter:sepia(.5) saturate(1.9) brightness(.62)"/>
      ${rayos(540, 1500, 18, 1400, '#ff9d2e', 0.28)}</g>
    <g filter="url(#sh)"><polygon points="${pts(borde)}" fill="#fbf6ea"/></g>
    ${pir(560, 1640, 1160, 'filter="url(#st)"')}
    <!--T-->${etiqueta('TENOCHTITLAN', 330, 690, 480, -6, '#1a0f0b', '#fbf3dd', 44)}
    ${etiqueta('TEOTIHUACAN', 640, 1130, 460, -6, '#fbf3dd', '#8e1f12', 44)}
    ${T('¿LA MISMA', 390, 134, '#fbf3dd', {rot: -4})}${T('CIUDAD?', 545, 168, '#ffd23f', {rot: -4})}`);
  })(),
  // 3 · reflejo: Teotihuacan se refleja como Tenochtitlan en el lago
  '3-reflejo': svg(`
    <linearGradient id="b3" x2="0" y2="1"><stop offset="0" stop-color="#3a0f2b"/><stop offset=".3" stop-color="#c23b2a"/><stop offset=".56" stop-color="#ffb63d"/></linearGradient>
    <linearGradient id="w3" x2="0" y2="1"><stop offset="0" stop-color="#2d86a8"/><stop offset="1" stop-color="#0a2540"/></linearGradient>
    <rect width="1080" height="1920" fill="url(#b3)"/>${rayos(540, 1080, 26, 1500, '#ffe08a', 0.25)}
    <circle cx="540" cy="830" r="250" fill="#ffe27a"/><rect y="1080" width="1080" height="840" fill="url(#w3)"/>
    <rect width="1080" height="1920" fill="url(#ht)" opacity=".08"/>
    <mask id="mr"><image href="${PIR}" x="-20" y="-1656" width="1120" height="576" preserveAspectRatio="none" transform="scale(1 -1)" style="filter:brightness(40)"/></mask>
    <g filter="url(#st)"><g mask="url(#mr)">${mapa(540, 1330, 575, 'style="filter:saturate(1.5) contrast(1.15) brightness(1.08)"')}</g></g>
    ${pir(540, 1090, 1120, 'filter="url(#st)"')}
    <g filter="url(#sm)"><polygon points="${pts([...linea(-20, 1078, 1100, 1078, 12), ...linea(1100, 1100, -20, 1100, 12)])}" fill="#fbf6ea"/></g>
    <!--T-->${T('¿LA MISMA', 400, 134, '#fbf3dd')}${T('CIUDAD?', 555, 168, '#ffd23f')}
    ${etiqueta('TEOTIHUACAN', 300, 1010, 440, -3, '#1a0f0b', '#fbf3dd', 42)}
    ${etiqueta('TENOCHTITLAN', 700, 1190, 470, -3, '#fbf3dd', '#12507a', 42)}`),
};
mkdirSync('out/portadas-teotihuacan-v2', {recursive: true});
const font = readFileSync('public/fonts/unbounded-latin-800-normal.woff2').toString('base64');
const b = await chromium.launch();
const p = await b.newPage({viewport: {width: 1080, height: 1920}});
for (const [n, h] of Object.entries(portadas)) {
  await p.setContent(`<style>@font-face{font-family:Unb;font-weight:800;src:url(data:font/woff2;base64,${font})}*{margin:0}svg{display:block}</style>${h}`);
  await p.evaluate(() => document.fonts.load('800 100px Unb').then(() => document.fonts.ready));
  await p.waitForTimeout(400);
  await p.screenshot({path: `out/portadas-teotihuacan-v2/${n}_9x16.png`});
  await p.screenshot({path: `out/portadas-teotihuacan-v2/${n}_3x4.png`, clip: {x: 0, y: 240, width: 1080, height: 1440}});
  console.log(n);
}
await b.close();
