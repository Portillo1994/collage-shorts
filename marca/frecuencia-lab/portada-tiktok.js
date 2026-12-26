// Portadas verticales 1080×1920 para TikTok con el logo como sol. Uso: node marca/frecuencia-lab/portada-tiktok.js
// Todo lo importante cae en el recorte 3:4 de la cuadrícula del perfil (y de 240 a 1680).
const {chromium} = require('playwright');
const fs = require('fs');
const D = __dirname + '/';
const font = (f) => `url(data:font/woff2;base64,${fs.readFileSync(`${D}../../public/fonts/${f}`).toString('base64')})`;
const mark = fs.readFileSync(D + 'logo.svg', 'utf8').replace(/<\/?svg[^>]*>/g, '').replace(/<rect[^>]*\/>/, '');
const sol = (cy, r) => `<svg width="1080" height="1920" style="position:absolute;inset:0"><defs>
<linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d0b22"/><stop offset=".42" stop-color="#3a1f7a"/><stop offset=".7" stop-color="#c23a86"/><stop offset=".88" stop-color="#ff7a3d"/><stop offset="1" stop-color="#ffc24a"/></linearGradient>
<radialGradient id="b" gradientUnits="userSpaceOnUse" cx="540" cy="${cy}" r="${r * 1.42}"><stop offset=".7" stop-color="#fff0c0"/><stop offset=".76" stop-color="#ffc24a" stop-opacity=".6"/><stop offset=".86" stop-color="#ff6a8a" stop-opacity=".25"/><stop offset="1" stop-color="#c23a86" stop-opacity="0"/></radialGradient></defs>
<rect width="1080" height="1920" fill="url(#s)"/><rect width="1080" height="1920" fill="url(#b)"/><circle cx="540" cy="${cy}" r="${r}" fill="#09080d"/>
<g transform="translate(540 ${cy}) scale(${(r * 3.95) / 452}) translate(-160.12 -161.48)">${mark}</g></svg>`;
const V = {
  'tiktok-3-suns-later': sol(1170, 425) + `<div class="t"><div class="k">Frecuencia Lab</div><div class="l">3 SUNS</div><div class="l" style="color:#dcff2e">LATER</div></div>`,
  'tiktok-logo': sol(960, 450),
};
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({viewport: {width: 1080, height: 1920}});
  for (const [n, h] of Object.entries(V)) {
    await p.setContent(`<style>@font-face{font-family:W;font-weight:100 900;font-stretch:62% 125%;src:${font('archivo-latin-wdth-normal.woff2')}}@font-face{font-family:J;font-weight:100 900;src:${font('jetbrains-mono-latin-800-normal.woff2')}}
body{margin:0}.t{position:absolute;top:285px;left:90px;width:900px;text-align:center}.k{font:800 58px J;color:#dcff2e;margin-bottom:10px}
.l{font:900 170px/1.02 W;font-stretch:125%;letter-spacing:-.01em;color:#fff;white-space:pre;text-shadow:0 7px 0 rgba(0,0,0,.45),0 0 34px rgba(0,0,0,.6)}</style>${h}`);
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({path: `${D}miniaturas/${n}.png`});
  }
  await b.close();
})();
