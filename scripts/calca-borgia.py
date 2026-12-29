"""Calca encendida de la Luna del Códice Borgia (lám. 10) para «Códice de noche».

Uso: python3 scripts/calca-borgia.py Codex_Borgia_page_10.jpg public/assets/conejo-luna
Necesita numpy, scipy, pillow y scikit-image. El dibujo sale del escaneo; solo cambian los colores.
Las coordenadas son de esta lámina (1624x1624); para otra pieza hay que volver a trazar las zonas.
"""
import sys
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as nd
from skimage import color,measure
K=1600
im=Image.open(sys.argv[1]).convert('RGB').crop((1205,820,1545,1160)).resize((K,K),Image.LANCZOS)
a=np.asarray(im).astype(float)/255
a=np.stack([nd.gaussian_filter(a[...,i],2.2) for i in range(3)],-1)
lab=color.rgb2lab(a);L=lab[...,0]/100;A=lab[...,1];B=lab[...,2]
s=K/1000
def poly(p):
    m=Image.new('L',(K,K));ImageDraw.Draw(m).polygon([(x*s,y*s) for x,y in p],fill=255);return np.asarray(m)>0
ss=lambda x,l,h:np.clip((x-l)/(h-l),0,1)**2*(3-2*np.clip((x-l)/(h-l),0,1))
# zona del disco + vasija (sin trono ni marco rojo)
disc=poly([(318,50),(790,75),(790,190),(850,250),(985,240),(1000,1000),(0,1000),(0,240),(280,215),(330,190)])
# conejo
rz=poly([(535,165),(562,205),(560,262),(596,212),(618,235),(612,275),(570,330),(578,400),(570,440),(610,470),(612,600),(628,665),(580,735),(555,715),(500,680),(492,755),(440,750),(345,745),(340,690),(425,665),(425,605),(385,605),(335,575),(350,510),(395,530),(480,490),(490,470),(435,450),(392,410),(440,340),(478,320)])
teal=(A<-5.5)
r=rz&~nd.binary_opening(teal,iterations=3)
r=nd.binary_closing(r,iterations=10);r=nd.binary_fill_holes(r);r=nd.binary_opening(r,iterations=4)
lb,n=nd.label(r);r=lb==(1+np.argmax(nd.sum(r,lb,range(1,n+1))))
# agua
w=nd.binary_closing((A<-4.5)&disc,iterations=12);w=nd.binary_fill_holes(w|r)&disc
lb,n=nd.label(w);w=lb==lb[int(600*s),int(320*s)]
# hueso (vasija): blanco conectado a los rizos
wh=(L>.80)&disc&~w
wh=nd.binary_opening(wh,iterations=3);lb,n=nd.label(wh)
ids={lb[int(y*s),int(x*s)] for x,y in [(355,225),(205,560),(700,275),(560,840),(790,600)]}-{0}
print('ids',ids,[int((lb==i).sum()) for i in ids])
bone=np.isin(lb,list(ids))
red=(A>22)&disc
# tinta por contraste local
bh=nd.grey_closing(L,size=(34,34))-L
ink=ss(bh,.10,.26)*disc
# ---------------------------------------------------------------- luz
K=L.shape[0];s=K/1000;yy,xx=np.mgrid[:K,:K]/s
G=nd.gaussian_filter
soft=lambda b,k:ss(G(b.astype(float),k),.35,.65)
ell=((xx-497)/425)**2+((yy-545)/402)**2<1
curl=(yy<330)&(yy>190)&(xx>275)&(xx<800)
bone=bone&(ell|curl)&~((xx>775)&(yy<330)); bone=nd.binary_opening(bone,iterations=8)
lb,n=nd.label(bone);bone=lb==1+np.argmax(nd.sum(bone,lb,range(1,n+1)));bc=nd.binary_closing(bone,iterations=16);bone=nd.binary_fill_holes(nd.binary_closing(bone,iterations=2)|(bc&(xx>640)&(yy>340)&(yy<870)&(np.hypot((xx-505)/250,(yy-530)/290)<1.18)))&~nd.binary_dilation(w,iterations=6)
def clean(b,mn):
    l,n=nd.label(b);z=nd.sum(b,l,range(1,n+1));return np.isin(l,1+np.where(z>mn)[0])
I=G(ink,1.6)*clean(ink>.35,420)*(1-((xx<62)&(yy<600)&(yy>470)))*(1-((xx<16)))
D=G(L,3)-G(np.where(w,L,np.nan_to_num(L)),26)
wv=ss(G((D<-.02).astype(float),5),.42,.62)*clean(G((D<-.02).astype(float),5)>.45,2600)
def edge(b,k=5,wd=2.6):
    g=G(b.astype(float),k);d=np.abs(g-.5)/(np.hypot(*np.gradient(g))+1e-4);return 1-ss(d,wd,wd+2)
out=np.zeros((K,K,3));al=np.zeros((K,K))
def add(col,a):
    global out,al
    c=np.array([int(col[i:i+2],16) for i in(1,3,5)])/255
    out=out*(1-a[...,None])+c*a[...,None]; al=np.maximum(al,a)
R=soft(r,5);W=soft(w,4)*(1-R);Bn=soft(bone,5)*(1-R)*(1-W)
fade=ss(yy,30,120)
ring=ell&~bone&~w
add('#1c1838',.9*soft(ring|((((xx-497)/425)**2+((yy-545)/402)**2<1)&~bone&~w),4)*(1-Bn)*(1-W))
add('#0a2b33',W*.96*fade)
add('#2FD6C3',W*wv*.95*fade*nd.binary_erosion(w,iterations=5))
add('#d9f5ee',Bn*(.20+.10*(1-yy/1000)))
add('#F3E6CC',edge(bone,5,3.2)*(1-R))
# conejo encendido: hueso → cempasúchil
lum=ss(G(L,2),.42,.80)
add('#7a3a08',R); add('#FFB02E',R*(.35+.65*lum)); add('#FFF3D6',R*lum*.9)
add('#FFD680',edge(r,5,3))
# estrellas-ojo del borde
out_eye=I*(~ell)*(((xx-497)/530)**2+((yy-545)/490)**2<1)*(yy>240)
add('#F3E6CC',np.clip(out_eye*1.2,0,1)); add('#E0355F',soft(red&(~w)&(((xx-497)/520)**2+((yy-545)/480)**2<1),4)*.95)
ey=red&r; add('#E0355F',soft(clean(ey,150),3))
arr=(np.dstack([out/np.maximum(al,1e-3)[...,None]*np.where(al>0,1,0)[...,None],al]).clip(0,1)*255).astype('u1')
# color sin premultiplicar aproximado: out ya mezcla sobre negro
arr[...,:3]=(np.clip(out,0,1)*255).astype('u1'); 
# ---------------------------------------------------------------- salida
from pathlib import Path
D=Path(sys.argv[2]);D.mkdir(parents=True,exist_ok=True)
Image.fromarray(arr).resize((1300,1300),Image.LANCZOS).save(D/'luna-borgia.png',optimize=True)
print('listo',D)
