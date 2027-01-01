"""Carrera de 24 dibujos del corredor (Historia MX) a partir de sus dos láminas de 12.
    python3 scripts/corredor-24.py <lámina 1-10 y 23-24> <lámina 11-22> <carpeta>
Alinea por el listón (x) y por el piso de cada renglón (y), así se conservan los brincos; iguala la piel entre láminas y
combina torso y brazos de una con las piernas de la otra donde el brazo salió del lado equivocado (dibujos 11 a 15)."""
import sys,json
import numpy as np
from PIL import Image
from scipy import ndimage as nd
def saca(f):
    im=Image.open(f).convert('RGBA'); a=np.asarray(im); al=a[...,3]>10
    n,c=nd.label(nd.binary_dilation(al,iterations=8)); ob=nd.find_objects(n); L=[]
    for k,o in enumerate(ob):
        m=(n[o]==k+1)&al[o]
        if m.sum()<20000: continue
        ys,xs=np.where(m); y0,x0=o[0].start,o[1].start
        L.append(dict(y0=y0+ys.min(),y1=y0+ys.max(),x0=x0+xs.min(),x1=x0+xs.max(),k=k+1))
    med=np.median([(d['y0']+d['y1'])/2 for d in L]); filas=[sorted([d for d in L if ((d['y0']+d['y1'])/2<a.shape[0]/2)==s],key=lambda d:d['x0']) for s in (True,False)]
    R=[]
    for fi in filas:
        piso=max(d['y1'] for d in fi)
        for d in fi:
            s=(slice(d['y0'],d['y1']+1),slice(d['x0'],d['x1']+1)); p=a[s].copy(); p[n[s]!=d['k']]=0
            r,g,b=[p[...,i].astype(int) for i in range(3)]
            t=(b>r+40)&(g>r+40)&(p[...,3]>200); ty,tx=np.where(t); 
            cab=(np.abs(r-0)<400)
            R.append(dict(img=p,dy=int(piso-d['y1']),tx=float(tx.mean()),ty=float(ty.mean()),tw=int(tx.max()-tx.min()),alto=d['y1']-d['y0'],piso=piso-d['y0'],x0=d['x0'],w=d['x1']-d['x0']))
    return R
import numpy as np, json
from PIL import Image
from scipy import ndimage as nd
A,B=saca(sys.argv[1]),saca(sys.argv[2])
def piel(p):
    q=p.astype(int); m=(q[...,0]>185)&(q[...,1]>120)&(q[...,2]<140)&(q[...,0]-q[...,2]>70)&(q[...,3]>200); return np.median(p[m][:,:3],0)
META=piel(A[0]['img'])
for d in A+B:
    k=META/piel(d['img']); f=d['img'].astype(float); c=(f[...,:3].max(2)-f[...,:3].min(2)>45)[...,None]; f[...,:3]=np.where(c,np.clip(f[...,:3]*k,0,255),f[...,:3]); d['img']=f.astype('uint8')
    print(np.round(k,3))
def partes(d):
    p=d['img']; q=p.astype(int); r,g,b,a=[q[...,k] for k in range(4)]
    op=a>10; negro=(r<95)&(g<85)&(b<85); fill=op&~negro&(a>200)
    red=fill&(r>120)&(g<105)&(b<95)&(r-g>55); ry,rx=np.where(nd.binary_opening(red,iterations=3)); top=np.percentile(ry,2)
    n,c=nd.label(fill); ar=np.bincount(n.ravel()); o=nd.find_objects(n); cls=np.zeros(c+1,int)
    for k in range(1,c+1):
        if ar[k]<1200 and not (ar[k]>60 and red[n==k].mean()>.5 and o[k-1][0].start>top-130): continue
        y0=o[k-1][0].start; rojo=red[n==k].mean()>.5
        cls[k]=2 if (rojo and y0>top-130) or y0>=top+15 else 1
    m=cls[n]; idx=nd.distance_transform_edt(m==0,return_distances=False,return_indices=True); cerca=m[idx[0],idx[1]]
    yy=np.arange(p.shape[0])[:,None]; rb=nd.binary_dilation(nd.binary_opening(red,iterations=2)&(yy>top-120),iterations=12); cerca=np.where((yy<top-60)&~rb,1,cerca)     # pelo
    linea=op&(negro|(a<=200))
    up=op&((cerca==1)|(nd.binary_dilation(cerca==1,iterations=10)&linea)); lo=op&((cerca==2)|(nd.binary_dilation((m==2),iterations=9)&linea))
    # borde derecho y altura del cinturón, para encajar
    # encaje: borde derecho del cinturón (rojo limpio) y su altura en ese borde
    l,k=nd.label(nd.binary_opening(red,iterations=3)); z=np.bincount(l.ravel()); z[0]=0; banda=l==z.argmax() if z.max()>1500 else red
    xr=np.where(nd.binary_opening(red,iterations=3)&(np.arange(p.shape[0])[:,None]<top+90))[1].max(); col=np.where((nd.binary_opening(red,iterations=3))[:,xr-25])[0]
    d['red']=red; return p,up,lo,col.min(),xr
def pon(lz,p,mask,x,y):
    q=p.copy(); q[...,3]=np.where(mask,q[...,3],0); lz.alpha_composite(Image.fromarray(q,'RGBA'),(int(round(x)),int(round(y))))
W,H,CX,PISO=1000,1180,500,1130
def entero(d,sube=0):
    lz=Image.new('RGBA',(W,H)); lz.alpha_composite(Image.fromarray(d['img'],'RGBA'),(int(round(CX-d['tx'])),int(round(PISO-d['piso']-sube)))); return lz
def junta(c,u,sube=0,nudo=None):
    p1,_,lo,t1,x1=partes(c); p2,up,_,t2,x2=partes(u); lz=Image.new('RGBA',(W,H))
    ux=CX-u['tx']; lx=ux+x2-x1; ly=PISO-c['piso']-sube; uy=ly+t1-t2+7
    pon(lz,p2,up,ux,uy); 
    if nudo is None: pon(lz,p1,lo,lx,ly); return lz
    p3,_,lo3,t3,x3=partes(nudo); X1=np.arange(p1.shape[1])[None,:]; X3=np.arange(p3.shape[1])[None,:]; an=118
    rojo1=nd.binary_dilation(c['red'],iterations=9)&(X1<x1-an); pon(lz,p1,lo&~rojo1,lx,ly)
    rojo3=nd.binary_dilation(nd.binary_opening(nudo['red'],iterations=2),iterations=9)&lo3&(X3<x3-an+6); pon(lz,p3,rojo3,lx+x1-x3,ly+t1-t3); return lz
def limpia(lz):
    a=np.asarray(lz).copy(); op=a[...,3]>40
    n,c=nd.label(op); ar=np.bincount(n.ravel()); a[(ar[n]<1500)&(n>0)]=0
    cer=nd.binary_closing(a[...,3]>40,iterations=7); g=cer&(a[...,3]<250); n,c=nd.label(g); ar=np.bincount(n.ravel())
    ys,_=np.where((a[...,0]>130)&(a[...,1]<100)&(a[...,2]<90)&(a[...,3]>200)); y0=np.percentile(ys,2)
    zona=np.zeros_like(g); zona[int(y0)-22:int(y0)+40]=True
    h=g&zona&(ar[n]<2500); h=h&(nd.binary_erosion(cer,iterations=3))
    a[h]=(20,16,16,255); return Image.fromarray(a,'RGBA')
F=[entero(d) for d in A[:10]]+[junta(B[0],A[9],57),junta(B[1],A[8],35),junta(B[2],A[6]),junta(B[3],A[5]),junta(B[4],A[4],0,B[3])]+[entero(d) for d in B[5:10]]+[entero(B[10],15),entero(B[11],45)]+[entero(A[10]),entero(A[11])]
for i in range(10,15): F[i]=limpia(F[i])
for i,f in enumerate(F): f.save(f'{sys.argv[3]}/corre-{i+1}.png')
