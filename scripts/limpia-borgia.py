# quita migajas sueltas del contorno (no añade ni completa trazos)
import numpy as np;from PIL import Image,ImageDraw;from scipy import ndimage as nd
import sys;f=sys.argv[1]  # luna-borgia.png, después de calca-borgia.py
a=np.asarray(Image.open(f).convert('RGBA')).copy();k=1300/900
Z=[[(806,524),(838,524),(836,640),(800,652)],[(748,697),(800,697),(778,738),(748,738)],[(704,755),(727,755),(727,777),(704,777)],[(176,748),(232,772),(232,794),(204,790),(176,768)],[(98,316),(114,316),(114,334),(98,334)],[(610,824),(640,824),(640,848),(622,850)]]
m=Image.new('L',(1300,1300));d=ImageDraw.Draw(m)
for p in Z:d.polygon([(x*k,y*k) for x,y in p],fill=255)
m=np.asarray(m)>0;br=(a[...,:3].max(2)>75)&(a[...,3]>12)&m;br=nd.binary_dilation(br,iterations=5)&m
i=nd.distance_transform_edt(br,return_distances=False,return_indices=True);a=np.where(br[...,None],a[i[0],i[1]],a)
Image.fromarray(a).save(f,optimize=True)
