// Portadas sobrias de «¿Sabías que vetaron a las luchadoras?»: una imagen, una pregunta y la letra del video. Sin créditos.
// Uso: node scripts/portadas-luchadoras.mjs   → out/portadas-luchadoras-sobrias/*_9x16.png y *_3x4.png
// Todo lo importante vive en el recorte central 3:4 (y 240–1680). Sin la máscara de El Santo (ver FUENTES.md).
import {createRequire} from 'node:module';
import {mkdirSync, readFileSync} from 'node:fs';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');

const b64 = (f) => readFileSync(`public/${f}`).toString('base64');
const img = (f, css) => `<img src="data:image/webp;base64,${b64(`assets/${f}.webp`)}" style="${css}">`;
const capa = (css) => `<div style="inset:0;${css}"></div>`;
const texto = (y, chico, grande, size, abajo = '') => `<div class="t" style="top:${y}px"><p>${chico}</p><h1 style="font-size:${size}px">${grande}</h1>${abajo && `<p>${abajo}</p>`}</div>`;

const portadas = {
  // 1 · el cartel vetado, solo en la pared
  '1-cartel':
    img('lucha/cielo', 'width:100%;height:100%;object-fit:cover;filter:brightness(.5) saturate(.75)') +
    capa('background:radial-gradient(60% 38% at 50% 36%,rgba(255,205,140,.42),transparent 75%)') +
    img('historia-lucha/cartel', 'left:215px;top:300px;width:650px;transform:rotate(-2deg);filter:brightness(.93) drop-shadow(0 26px 30px rgba(15,3,14,.75))') +
    img('historia-lucha/sello', 'left:285px;top:838px;width:520px;transform:rotate(-8deg);mix-blend-mode:multiply') +
    capa('background:linear-gradient(rgba(18,4,18,.35),transparent 22%,transparent 52%,rgba(18,4,18,.85) 80%)') +
    texto(1160, '¿Sabías que vetaron<br>a las luchadoras', 'más de 30 años?', 178),
  // 2 · las luchadoras de los años 30, a media luz
  '2-ellas':
    img('lucha/cielo', 'width:100%;height:100%;object-fit:cover;filter:brightness(.42) saturate(.7)') +
    capa('background:radial-gradient(62% 36% at 50% 38%,rgba(255,190,120,.5),transparent 78%)') +
    img('historia-lucha/duelo', 'left:60px;top:330px;width:960px;filter:brightness(.86) saturate(.85) drop-shadow(0 20px 34px rgba(15,3,14,.7))') +
    capa('background:linear-gradient(rgba(18,4,18,.3),transparent 25%,transparent 42%,rgba(18,4,18,.94) 68%)') +
    texto(1150, '¿Sabías que estuvieron', 'vetadas', 285, 'más de 30 años?'),
  // 3 · el ring vacío
  '3-ring':
    img('historia-lucha/vieja', 'left:-170px;top:-290px;width:1420px;filter:brightness(.72) saturate(.8)') +
    capa('background:radial-gradient(58% 24% at 50% 45%,rgba(255,214,150,.36),transparent 80%);mix-blend-mode:screen') +
    capa('background:linear-gradient(rgba(16,6,8,.86) 12%,rgba(16,6,8,.5) 34%,transparent 46%,transparent 66%,rgba(16,6,8,.85))') +
    texto(330, '¿Dónde quedaron', 'las luchadoras?', 184),
};

const D = 'out/portadas-luchadoras-sobrias';
mkdirSync(D, {recursive: true});
const fuente = (n, f) => `@font-face{font-family:${n};src:url(data:font/woff2;base64,${b64(`fonts/${f}.woff2`)})}`;
const css = `${fuente('Tit', 'instrument-serif-latin-400-italic')}${fuente('Maq', 'courier-prime-latin-400-normal')}
*{margin:0;font-weight:400;font-style:normal}body{width:1080px;height:1920px;overflow:hidden;background:#120412;position:relative}img,div{position:absolute}
.t{left:40px;width:1000px;text-align:center;color:#ffe9c4;text-shadow:0 3px 5px rgba(18,4,18,.8),0 0 36px rgba(18,4,18,.75)}
p{font:68px/1.15 Maq;letter-spacing:-1.5px;color:#fff3dc}h1{font-family:Tit;line-height:1.02;letter-spacing:-.02em;white-space:nowrap}`;
const b = await chromium.launch();
await Promise.all(Object.entries(portadas).map(async ([n, c]) => {
  const p = await b.newPage({viewport: {width: 1080, height: 1920}});
  await p.setContent(`<style>${css}</style>${c}`);
  await p.evaluate(() => Promise.all([document.fonts.load('100px Tit'), document.fonts.load('60px Maq')]).then(() => document.fonts.ready));
  await p.waitForTimeout(400);
  await p.screenshot({path: `${D}/${n}_9x16.png`});
  await p.screenshot({path: `${D}/${n}_3x4.png`, clip: {x: 0, y: 240, width: 1080, height: 1440}});
  console.log(n);
}));
await b.close();
