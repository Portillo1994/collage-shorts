"""Tres portadas 9:16 del video de los mayas, dibujadas con el mismo código (sin créditos).
  python3 scripts/mayas-guerra-portadas.py videos/mayas-guerra-portadas.json
  npm run still -- videos/mayas-guerra-portadas.json 1.6 4.6 7.6
Todo lo importante vive en el recorte central 3:4 (y 240–1680) y lejos del borde derecho."""
import json, sys
INK='#28241d'; CREAM='#e9decd'; COPPER='#a8633d'; MARIGOLD='#e0a43a'
def W(shape, x, y, w, h, par, z, **kw):
    d={"type":"wood","shape":shape,"x":x,"y":y,"w":w,"h":h,"parallax":par,"z":z,"enter":"none","dof":False}; d.update(kw); return d
def P(look, x, y, h, z, **kw):
    d={"type":"puppet","look":look,"x":x,"y":y,"h":h,"z":z,"enter":"none","dof":False}; d.update(kw); return d
def word(text, y, size, color, style='extended', **kw):
    d={"text":text,"at":0.0,"y":y,"x":kw.pop('x',540),"size":size,"style":style,"color":color,"z":20}; d.update(kw); return d
STILL={"keys":[{"t":0,"focus":[540,960],"scale":1.0}]}
scenes=[
 # A · contraste: «¿PACÍFICOS?» y el astrónomo que señala a Venus
 {"id":"a-pacificos","duration":3.0,"bg":{"type":"paper","color":INK},"camera":STILL,
  "layers":[W('backdrop',540,960,1600,2200,1,0,tone='dusk'),W('star',300,800,180,180,1,1),
   W('cloud',800,330,360,140,1,1,seed=1),W('cloud',170,1040,280,110,1,1,seed=2),
   W('jungle',540,1190,1800,320,1,2,tone='far',seed=4),W('temple',800,1080,420,580,1,3),
   W('plaza',540,1690,2000,640,1,5),
   P('astronomo',560,1270,700,6,facing=-1,pose='point-up',expression='wonder'),
   W('leaves',540,1840,1300,520,1,8,tone='both',seed=6)],
  "words":[word("LOS MAYAS",430,74,CREAM),word("¿PACÍFICOS?",560,100,CREAM)]},
 # B · objeto: el glifo de «guerra estrella»
 {"id":"b-glifo","duration":3.0,"bg":{"type":"paper","color":INK},"camera":STILL,
  "layers":[W('backdrop',540,960,1600,2200,1,0,tone='night',seed=31),W('star',800,330,170,170,1,1),
   W('jungle',540,1270,1800,320,1,2,tone='far',seed=32),W('plaza',540,1730,2000,620,1,4),
   P('astronomo',200,1350,600,5,pose='point-up',expression='wonder',silhouette=True),
   P('guerrero',850,1370,580,5,facing=-1,pose='spear-stand',silhouette=True),
   W('starwar',540,1090,430,520,1,8,drawAt=-2)],
  "words":[word("GUERRA",430,140,CREAM),word("ESTRELLA",580,140,MARIGOLD)]},
 # C · fuente: lo que contaban las estelas — reyes y cautivos
 {"id":"c-reyes","duration":3.0,"bg":{"type":"paper","color":INK},"camera":STILL,
  "layers":[W('backdrop',540,960,1600,2200,1,0,tone='blood',seed=21),W('jungle',540,1140,1800,320,1,1,tone='far',seed=22),
   W('stela',170,1020,240,600,1,2,tone='ruler'),
   W('plaza',540,1710,2000,640,1,3),
   P('rey',420,1240,740,5,pose='proud',expression='proud'),
   P('cautivo',750,1290,610,6,pose='bound',expression='sad'),
   W('spears',540,1850,1500,520,1,8,seed=23)],
  "words":[word("REYES",420,170,CREAM),word("Y CAUTIVOS",570,92,MARIGOLD)]},
]
video={"title":"Portadas — mayas","fps":30,"grain":0.06,"sfx":False,"captions":False,"scenes":scenes}
json.dump(video,open(sys.argv[1],'w'),ensure_ascii=False,indent=1)
