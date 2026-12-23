// Portadas de «¿Sabías que vetaron a las luchadoras?»: capas del propio video compuestas en HTML, sin créditos.
// Uso: node scripts/portadas-luchadoras.mjs   → out/portadas-luchadoras/*_9x16.png y *_3x4.png
// Todo lo importante vive en el recorte central 3:4 (y 240–1680). Sin la máscara de El Santo (ver FUENTES.md).
import {createRequire} from 'node:module';
import {mkdirSync, readFileSync} from 'node:fs';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');

const A = (f) => `data:image/webp;base64,${readFileSync(`public/assets/${f}.webp`).toString('base64')}`;
const img = (f, x, y, w, h, extra = '') => `<image href="${A(f)}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" ${extra}/>`;
const LUCHADORA = 2075 / 1200, CENSOR = 1802 / 1300, DUELO = 1478 / 1500, POSTE = 1683 / 620;

let s = 11; // ruido determinista para los bordes rasgados
const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
const pts = (a) => a.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ');
const linea = (x0, y0, x1, y1, amp, n = 40) => Array.from({length: n + 1}, (_, i) => [x0 + ((x1 - x0) * i) / n + (rnd() - 0.5) * amp, y0 + ((y1 - y0) * i) / n + (rnd() - 0.5) * amp]);
const rayos = (cx, cy, n, r, c, op) => `<g opacity="${op}">${Array.from({length: n}, (_, i) => {
  const a = (i / n) * 2 * Math.PI, b = a + Math.PI / n;
  return `<polygon points="${pts([[cx, cy], [cx + r * Math.cos(a), cy + r * Math.sin(a)], [cx + r * Math.cos(b), cy + r * Math.sin(b)]])}" fill="${c}"/>`;
}).join('')}</g>`;
const tira = (x, y, w, h, rot, c) => `<polygon transform="translate(${x} ${y}) rotate(${rot})" filter="url(#sm)" fill="${c}" points="${pts([...linea(-w / 2, -h / 2, w / 2, -h / 2, 9, 26), ...linea(w / 2, h / 2, -w / 2, h / 2, 9, 26)])}"/>`;
// título con volumen: sombra dura + contorno
const T = (t, y, size, fill, {x = 540, rot = 0, st = '#1c0618', sw = 28, d = 12} = {}) =>
  `<g transform="rotate(${rot} ${x} ${y})" font-family="Unb" font-size="${size}" text-anchor="middle" stroke-linejoin="round">
   <text x="${x + d}" y="${y + d}" fill="${st}" stroke="${st}" stroke-width="${sw}">${t}</text><text x="${x}" y="${y}" fill="${st}" stroke="${st}" stroke-width="${sw}">${t}</text><text x="${x}" y="${y}" fill="${fill}">${t}</text></g>`;
const etiqueta = (t, x, y, w, rot, bg, c, size) => `${tira(x, y, w, size * 1.8, rot, bg)}<text transform="translate(${x} ${y}) rotate(${rot})" y="${size * 0.36}" text-anchor="middle" font-family="Unb" font-size="${size}" fill="${c}">${t}</text>`;

const defs = `<defs>
  <filter id="sm" x="-20%" y="-40%" width="140%" height="190%"><feDropShadow dx="5" dy="12" stdDeviation="9" flood-color="#12020e" flood-opacity=".6"/></filter>
  <filter id="sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="20" stdDeviation="22" flood-color="#12020e" flood-opacity=".75"/></filter>
  <filter id="rec" x="-10%" y="-10%" width="120%" height="120%"><feMorphology in="SourceAlpha" operator="dilate" radius="9" result="d"/><feFlood flood-color="#fff3dc"/><feComposite in2="d" operator="in" result="b"/><feMerge result="m"><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge><feDropShadow in="m" dx="0" dy="18" stdDeviation="18" flood-color="#12020e" flood-opacity=".75"/></filter>
  <filter id="tinta" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="4" seed="5"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -7 0 0 0 5.9"/><feComposite in="SourceGraphic" operator="in"/></filter>
  <filter id="pa"><feTurbulence type="fractalNoise" baseFrequency=".012 .02" numOctaves="4" seed="9"/><feColorMatrix values="0 0 0 0 .35 0 0 0 0 .2 0 0 0 0 .1 1.4 0 0 0 -.55"/></filter>
  <filter id="gr"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 .9 0 0 0 -.25"/></filter>
  <radialGradient id="vi" cx=".5" cy=".48" r=".78"><stop offset=".55" stop-color="#12020e" stop-opacity="0"/><stop offset="1" stop-color="#12020e" stop-opacity=".7"/></radialGradient>
  <radialGradient id="foco" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffdf9a" stop-opacity=".95"/><stop offset=".45" stop-color="#ff9a3d" stop-opacity=".45"/><stop offset="1" stop-color="#ff7a2d" stop-opacity="0"/></radialGradient>
</defs>`;
const grano = `<rect width="1080" height="1920" fill="url(#vi)"/><rect width="1080" height="1920" filter="url(#gr)" opacity=".18" style="mix-blend-mode:overlay"/>`;

const portadas = {
  // 1 · ella rompe la portada desde adentro
  '1-rompe': (() => {
    const cx = 540, cy = 1290, n = 90;
    const hoyo = (k, amp) => Array.from({length: n}, (_, i) => { const a = (i / n) * 2 * Math.PI, q = k + (rnd() - 0.5) * amp; return [cx + 455 * q * Math.cos(a), cy + 560 * q * Math.sin(a)]; });
    const papel = (h) => `M-40,-40H1120V1960H-40Z M${pts(h).split(' ').join(' L')}Z`;
    // pedazos doblados hacia afuera alrededor del hoyo
    const flecos = Array.from({length: 13}, (_, i) => {
      const a = (i / 13) * 2 * Math.PI + (rnd() - 0.5) * 0.2, d = 0.15 + rnd() * 0.05, L = 1.2 + rnd() * 0.16, P = (b, q) => [cx + 455 * q * Math.cos(b), cy + 560 * q * Math.sin(b)];
      const base = [P(a - d, 0.99), P(a + d, 0.99)], punta = P(a + (rnd() - 0.5) * 0.16, L);
      return `<polygon points="${pts([base[0], ...linea(...base[0], ...punta, 12, 7), ...linea(...punta, ...base[1], 12, 7)])}" fill="${i % 2 ? '#fff6e2' : '#ecd9b0'}" filter="url(#sm)"/>`;
    }).join('');
    const w = 1010, x = 545 - w / 2, y = 685;
    const ella = img('historia-lucha/luchadora', x, y, w, w * LUCHADORA);
    return `${img('lucha/cielo', 0, 0, 1080, 1920, 'style="filter:saturate(1.25)"')}${rayos(cx, 1150, 20, 1400, '#ffd98a', 0.32)}
    <circle cx="540" cy="1080" r="560" fill="url(#foco)"/><g filter="url(#sh)">${ella}</g>
    <g filter="url(#sh)"><path d="${papel(hoyo(1, 0.07))}" fill="#fff6e2" fill-rule="evenodd"/></g>
    <clipPath id="pc"><path d="${papel(hoyo(1.035, 0.05))}" clip-rule="evenodd"/></clipPath>
    <g clip-path="url(#pc)"><rect width="1080" height="1920" fill="#f3d79b"/>${rayos(cx, cy, 24, 1700, '#d81e68', 0.9)}<rect width="1080" height="1920" filter="url(#pa)" opacity=".5"/></g>
    ${flecos}<clipPath id="arr"><path d="M0,0H1080V1500H880V1330H0Z"/></clipPath><g clip-path="url(#arr)"><g filter="url(#sh)">${ella}</g></g>
    ${grano}${T('¿VETADAS', 392, 148, '#fff3dc', {rot: -3})}${T('30 AÑOS?', 656, 156, '#ffd23f', {rot: -3})}${etiqueta('MÁS DE', 300, 482, 330, -3, '#c3122f', '#fff3dc', 56)}`;
  })(),
  // 2 · el censor señala a quien mira
  '2-peligro': (() => {
    const w = 1010;
    return `${img('lucha/arena', -60, 0, 1200, 2133, 'style="filter:brightness(.42) saturate(.9)"')}<rect width="1080" height="1920" fill="#5b0a1c" opacity=".5"/>
    ${rayos(540, 1000, 20, 1500, '#ff3b2f', 0.3)}<circle cx="540" cy="960" r="620" fill="url(#foco)"/>
    <g filter="url(#rec)">${img('historia-lucha/censor', 540 - w / 2 + 5, 640, w, w * CENSOR)}</g>
    ${grano}${etiqueta('LAS LUCHADORAS', 540, 306, 780, -2, '#fff3dc', '#a50f2a', 58)}${T('¿UN PELIGRO', 468, 112, '#fff3dc', {rot: -2})}${T('MORAL?', 650, 180, '#ffd23f', {rot: -2})}`;
  })(),
  // 3 · la palabra es el sello
  '3-sello': (() => {
    const w = 1000, rojo = '#c3122f';
    return `${img('lucha/cielo', 0, 0, 1080, 1920, 'style="filter:saturate(1.3) brightness(.8)"')}${rayos(540, 1050, 22, 1500, '#ffb35c', 0.3)}<circle cx="540" cy="1090" r="600" fill="url(#foco)"/>
    <g style="filter:brightness(.8)">${img('lucha/poste', -190, 640, 420, 420 * POSTE, 'transform="rotate(-6 20 1200)"')}<g transform="translate(1080 0) scale(-1 1)">${img('lucha/poste', -190, 640, 420, 420 * POSTE, 'transform="rotate(-6 20 1200)"')}</g></g>
    <g filter="url(#rec)">${img('historia-lucha/duelo', 540 - w / 2, 705, w, w * DUELO)}</g>
    ${grano}${T('¿POR QUÉ LAS', 370, 104, '#fff3dc', {rot: -2})}
    ${tira(540, 560, 1010, 270, -5, '#fff3dc')}<g transform="translate(540 560) rotate(-5)" filter="url(#tinta)"><rect x="-462" y="-104" width="924" height="208" rx="10" fill="none" stroke="${rojo}" stroke-width="13"/><rect x="-440" y="-82" width="880" height="164" rx="6" fill="none" stroke="${rojo}" stroke-width="5"/>
    <text y="50" text-anchor="middle" font-family="Unb" font-size="142" textLength="840" lengthAdjust="spacingAndGlyphs" fill="${rojo}" stroke="${rojo}" stroke-width="5">VETARON?</text></g>`;
  })(),
};

const D = 'out/portadas-luchadoras';
mkdirSync(D, {recursive: true});
const font = readFileSync('public/fonts/unbounded-latin-800-normal.woff2').toString('base64');
const b = await chromium.launch();
await Promise.all(Object.entries(portadas).map(async ([n, c]) => {
  const p = await b.newPage({viewport: {width: 1080, height: 1920}});
  await p.setContent(`<style>@font-face{font-family:Unb;src:url(data:font/woff2;base64,${font})}*{margin:0}svg{display:block}</style><svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">${defs}${c}</svg>`);
  await p.evaluate(() => document.fonts.load('100px Unb').then(() => document.fonts.ready));
  await p.waitForTimeout(500);
  await p.screenshot({path: `${D}/${n}_9x16.png`});
  await p.screenshot({path: `${D}/${n}_3x4.png`, clip: {x: 0, y: 240, width: 1080, height: 1440}});
  console.log(n);
}));
await b.close();
