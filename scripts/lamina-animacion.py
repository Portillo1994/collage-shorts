"""Recorta la lámina de animación de la mamá y el niño (public/assets/personajes-mx/mapa-animacion.png) en cuadros PNG sin fondo.
    python3 scripts/lamina-animacion.py <carpeta de salida>
Los ciclos de la lámina no alternan piernas (siempre va la misma al frente) y algunos cuadros traen extremidades de más.
Orden que sí camina, a 12 dibujos por segundo y ~320 px/s con la mamá de 760 px de alto (número = posición en la fila):
    mamá camina: camina 3, 2, 5, idle 1, camina 6, 4      (no usar camina 1 ni 7)
    niño camina: camina 4, 1, idle 2, camina 6, 2         (no usar camina 5 ni 7)
    niño corre:  corre 3, 1, 7, 6                         niño salta: salta 2, 3, 2 (idle aplastado antes y después)
    abrazo: ambos 5. El niño mira a la izquierda; la mamá, a la derecha.
Para que no brinque, cada cuadro se escala al mismo ancho de cabeza y se alinea por su centro."""
import json
import os
import sys
from importlib import import_module
from multiprocessing import Pool
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd

pm = import_module('personajes-mx')
SRC = Path(__file__).resolve().parent.parent / 'public/assets/personajes-mx/mapa-animacion.png'
OUT = sys.argv[1] if len(sys.argv) > 1 else 'cuadros'
os.makedirs(OUT, exist_ok=True)
F={'mama-idle':((300,85,895,199),7),'mama-camina':((300,258,900,371),7),'mama-saluda':((295,416,880,549),6),
'mama-habla':((282,610,562,669),5),'mama-rie':((580,612,800,669),4),'mama-sorp':((815,612,983,669),3),
'mama-sienta':((50,736,500,830),5),'mama-levanta':((550,722,985,830),6),
'nino-idle':((1290,88,1895,200),7),'nino-camina':((1290,264,1895,371),7),'nino-saluda':((1290,428,1895,543),6),
'nino-habla':((1270,612,1562,668),6),'nino-rie':((1580,612,1797,668),4),'nino-sorp':((1815,612,1975,668),3),
'nino-corre':((1015,738,1435,822),7),'nino-salta':((1545,725,1985,828),6),
'mama-expa':((10,918,422,983),6),'mama-expb':((10,1010,422,1077),6),'nino-expa':((440,918,820,983),6),'nino-expb':((440,1010,820,1077),6),
'mama-giro':((838,925,1165,1066),5),'nino-giro':((1182,935,1480,1050),5),'ambos':((1495,915,1990,1054),5)}
K=4
def fila(n):
    (x0,y0,x1,y1),c=F[n]; im=Image.open(SRC).convert('RGB'); e=im.width/2000
    y=pm.limpia(im.crop([int(v*e) for v in (x0,y0,x1,y1)]),K)
    a=y.astype(int); papel=(a.min(2)>196)&(a.max(2)-a.min(2)<26)
    lab,_=nd.label(papel); b=set(np.unique(np.r_[lab[0],lab[-1],lab[:,0],lab[:,-1]]))-{0}
    fig=nd.binary_opening(~np.isin(lab,list(b)),iterations=4)
    lf,nf=nd.label(fig); tam=nd.sum(fig,lf,range(1,nf+1)); ids=sorted(np.argsort(tam)[-c:]+1,key=lambda i:np.where((lf==i).any(0))[0].mean())
    r=[]
    for j,i in enumerate(ids):
        m=nd.binary_erosion(lf==i,iterations=2); v,u=np.where(m); s=np.s_[v.min():v.max()+1,u.min():u.max()+1]
        al=np.clip(nd.gaussian_filter(m[s].astype(float),1.2)*2-.5,0,1)
        Image.fromarray(np.dstack([y[s],(al*255).astype('uint8')])).save(f'{OUT}/{n}-{j+1}.png'); r.append((u.min(),v.min(),u.max(),v.max()))
    return n,r
if __name__=='__main__':
    with Pool(4) as p: D=dict(p.imap_unordered(fila,F))
    json.dump({k:[[int(q) for q in b] for b in v] for k,v in D.items()},open(OUT+'/cajas.json','w'))
