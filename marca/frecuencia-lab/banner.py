#!/usr/bin/env python3
"""Banner de YouTube de Frecuencia Lab (2560×1440). Lo importante va en la zona segura central de 1546×423.
Las barras son la onda real de «Amanecer en Teotihuacán». Uso: python3 marca/frecuencia-lab/banner.py"""
import base64, re, subprocess
import numpy as np
D = 'marca/frecuencia-lab/'
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', 'musica/maccabi-house/amanecer-en-teotihuacan.mp3', '-ss', '160', '-t', '42', '-ac', '1', '-ar', '11025', '-f', 'f32le', '-'], capture_output=True, check=True).stdout
x = np.abs(np.frombuffer(raw, np.float32))
n = 80
h = np.array([np.percentile(c, 97) for c in np.array_split(x[:n * 1450], n)])
h = (h - h.min()) / (h.max() - h.min())
bars = ''
for i, v in enumerate(h):
    if abs(16 + i * 32 - 1280) < 790: continue            # la zona segura queda limpia
    cx = 16 + i * 32
    lejos = min(1, abs(cx - 1280) / 1280)
    alto = 60 + v * 330 * (0.35 + 0.65 * lejos)
    c = '#fa3e7b' if i % 13 == 6 else '#10f4ff'
    bars += f'<rect x="{cx - 8}" y="{1010 - alto / 2:.0f}" width="16" height="{alto:.0f}" rx="8" fill="{c}" opacity="{0.16 + 0.6 * lejos ** 1.5:.2f}"/>'
logo = re.sub(r'<rect[^>]*/>', '', open(D + 'logo.svg').read())
logo = logo.replace('viewBox="0 0 320 320"', 'viewBox="58 58 204 170"')
f = lambda p: 'data:font/woff2;base64,' + base64.b64encode(open('public/fonts/' + p, 'rb').read()).decode()
html = f'''<meta charset="utf-8"><style>
@font-face{{font-family:U;src:url({f('unbounded-latin-800-normal.woff2')})}}
@font-face{{font-family:I;src:url({f('inter-latin-700-normal.woff2')})}}
body{{margin:0;width:2560px;height:1440px;background:radial-gradient(1100px 620px at 50% 50%,#1d1640 0,#100c22 48%,#09080d 100%);position:relative;overflow:hidden}}
.b{{position:absolute;inset:0;transform:translateY(-290px)}}
.s{{position:absolute;left:507px;top:508px;width:1546px;height:423px;display:flex;align-items:center;justify-content:center;gap:56px}}
.s svg{{width:336px;height:280px;flex:none}}
h1{{font:800 98px/1.05 U;color:#f2f2f7;margin:0;letter-spacing:-1px;white-space:nowrap}} h1 b{{color:#10f4ff;font-weight:800}}
p{{font:700 39px/1.3 I;color:#d5d3e6;margin:22px 0 0}} .d{{display:inline-block;margin-top:20px;background:#dcff2e;color:#0e1017;font:700 32px/1 I;padding:13px 20px;border-radius:10px}}
.v{{position:absolute;inset:0;background:radial-gradient(900px 300px at 50% 50%,#130e2aee 55%,#130e2a00 100%)}}</style>
<svg class="b" width="2560" height="1440">{bars}</svg><div class="v"></div>
<div class="s">{logo}<div><h1>FRECUENCIA <b>LAB</b></h1><p>Historias de la música electrónica desde México</p><span class="d">Nuevo LAB lun, mié y vie</span></div></div>'''
open('out/banner.html', 'w').write(html)
js = "const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:2560,height:1440}});await p.goto('file://'+process.cwd()+'/out/banner.html');await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:'%sbanner-youtube.png'});await b.close()})()" % D
subprocess.run(['node', '-e', js], check=True)
