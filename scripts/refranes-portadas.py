"""Las tres portadas de videos/refranes.json y su recorte 3:4, en out/portadas/. Uso: python3 scripts/refranes-portadas.py"""
import json, subprocess, tempfile
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
S = tempfile.mkdtemp()
v=json.load(open('videos/refranes.json'))
O=[('refranes',None,None,v['cover']['at']),('refranes-2-camaron','Camarón que se duerme',[[['¿Llegas',None]],[['tarde?','#ffc83d']]],35.05),('refranes-3-abuela','Tu abuela y sus refranes',[[['Nunca',None]],[['le ganas','#ffc83d']]],41.0)]
def una(o):
    n,k,l,at=o
    w=json.loads(json.dumps(v)); w['cover']['at']=at
    if k: w['cover'].update(kicker=k,lines=l)
    p=f'{S}/{n}.json'; json.dump(w,open(p,'w'),ensure_ascii=False)
    r=subprocess.run(['node','scripts/portada.mjs',p],capture_output=True,text=True); print(r.stdout,r.stderr[-300:])
    im=Image.open(f'out/portadas/{n}.png').convert('RGB'); im.crop((0,240,1080,1680)).save(f'out/portadas/{n}-3x4.png')
list(ThreadPoolExecutor(3).map(una,O))
