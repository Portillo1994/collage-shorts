// Portadas horizontales 1920×1080 solo con el logo. Uso: node marca/frecuencia-lab/portadas-logo.js
const {chromium} = require('playwright');
const fs = require('fs');
const D = __dirname + '/';
// centro del dibujo en el lienzo de 320: (160, 148)
const mark = fs.readFileSync(D + 'logo.svg', 'utf8').replace(/<\/?svg[^>]*>/g, '').replace(/<rect[^>]*\/>/, '');
const put = (cx, cy, k) => `<g transform="translate(${cx} ${cy}) scale(${k}) translate(-160 -148)">${mark}</g>`;
const glow = (id, cx, cy, r, stops) => `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${r}">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</radialGradient>`;
const full = (f) => `<rect width="1920" height="1080" fill="${f}"/>`;
const V = {
  'logo-negro': full('#09080d') + `<defs>${glow('a', 960, 540, 900, [[0, '#10f4ff', 0.16], [0.5, '#7a2bff', 0.1], [1, '#09080d', 0]])}</defs>` + full('url(#a)') + put(960, 548, 4.5),
  'logo-amanecer': `<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d0b22"/><stop offset=".42" stop-color="#3a1f7a"/><stop offset=".7" stop-color="#c23a86"/><stop offset=".88" stop-color="#ff7a3d"/><stop offset="1" stop-color="#ffc24a"/></linearGradient>${glow('b', 960, 540, 640, [[0.7, '#fff0c0', 1], [0.76, '#ffc24a', 0.6], [0.86, '#ff6a8a', 0.25], [1, '#c23a86', 0]])}</defs>` + full('url(#s)') + full('url(#b)') + '<circle cx="960" cy="540" r="452" fill="#09080d"/>' + put(960, 490, 3.95),
  'logo-grande': full('#09080d') + `<defs>${glow('c', 960, 700, 1100, [[0, '#10f4ff', 0.2], [0.6, '#7a2bff', 0.14], [1, '#09080d', 0]])}</defs>` + full('url(#c)') + put(960, 760, 7.6),
};
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({viewport: {width: 1920, height: 1080}});
  for (const [n, s] of Object.entries(V)) {
    await p.setContent(`<style>body{margin:0}svg{display:block}</style><svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080">${s}</svg>`);
    await p.screenshot({path: `${D}miniaturas/${n}.png`});
  }
  await b.close();
})();
