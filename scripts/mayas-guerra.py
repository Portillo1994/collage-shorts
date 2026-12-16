import json, sys
INK='#28241d'; CREAM='#e9decd'; COPPER='#a8633d'
def W(shape, x, y, w, h, par, z, **kw):
    d={"type":"wood","shape":shape,"x":x,"y":y,"w":w,"h":h,"parallax":par,"z":z,"enter":kw.pop('enter','none'),"dof":False}
    d.update(kw); return d
def P(look, x, y, h, z, **kw):
    d={"type":"puppet","look":look,"x":x,"y":y,"h":h,"z":z,"enter":kw.pop('enter','none'),"dof":False}
    d.update(kw); return d
def word(text, at, y, size, color, style='extended', **kw):
    d={"text":text,"at":at,"y":y,"x":kw.pop('x',540),"size":size,"style":style,"color":color,"z":20}; d.update(kw); return d
def cam(*keys, shake=()):
    """keys: (t, (x,y), escala[, rotación][, ease]) · ease = curva para llegar: 'out' = punch-in rápido.
    shake: [(t, px)] sacudidas en golpes y apariciones."""
    ks=[]
    for k in keys:
        d=dict(t=k[0],focus=list(k[1]),scale=k[2])
        for v in k[3:]:
            if isinstance(v,str): d["ease"]=v
            else: d["rotate"]=v
        ks.append(d)
    c={"keys":ks}
    if shake: c["shake"]=[{"t":t,"amount":a} for t,a in shake]
    return c
MARCH={"shoulderF":-12,"elbowF":-78,"shoulderB":8,"elbowB":-70}

scenes=[]
# E1 gancho
scenes.append({"id":"e01","duration":4.0,"narration":"¿Te dijeron que los mayas solo miraban las estrellas?",
 "bg":{"type":"paper","color":INK},"handheld":0.5,
 "camera":cam((0,(470,975),2.1,-1.5),(0.75,(480,965),1.75,-0.5,'linear'),(1.15,(540,960),1.0,0,'out'),(2.05,(530,935),1.08,0,'linear'),
     (2.4,(500,880),1.24,0.6,'out'),(4.0,(330,640),1.35,1.2),shake=[(2.1,14)]),
 "layers":[W('backdrop',540,960,1600,2200,0.3,0,tone='dusk'),W('star',250,330,160,160,0.35,1),
  W('cloud',640,420,380,150,0.4,1,drift=30,seed=1),W('cloud',120,640,300,120,0.42,1,drift=24,seed=2),W('cloud',960,230,260,110,0.38,1,drift=20,seed=3),
  W('jungle',540,1030,1800,320,0.5,2,tone='far',seed=4),W('temple',790,830,560,760,0.65,3),W('jungle',60,1060,760,380,0.72,4,tone='near',seed=5),
  W('plaza',540,1560,2000,760,0.85,5),
  P('astronomo',520,1290,820,6,facing=-1,pose='hold-codex',expression='smile',poses=[{"t":0.9,"pose":"point-up","ease":0.6}],expressions=[{"t":0.8,"expression":"wonder"}]),
  W('leaves',540,1720,1300,620,1.5,8,tone='both',seed=6)],
 "words":[word("LOS MAYAS",1.9,600,56,INK),word("¿PACÍFICOS?",2.1,700,100,CREAM)]})
# E2 version romantica
scenes.append({"id":"e02","duration":3.6,"transition":"whip","narration":"Durante décadas, algunos investigadores los imaginaron como sabios en paz.",
 "bg":{"type":"paper","color":CREAM},"handheld":0.4,
 "camera":cam((0,(540,820),1.45,-1),(0.9,(540,900),1.0,0,'out'),(1.6,(540,905),1.04,0,'linear'),
     (2.3,(420,860),1.42,-0.8),(3.0,(670,850),1.45,0.8),(3.6,(600,900),1.25,0)),
 "layers":[W('backdrop',540,960,1500,2200,0.4,0,tone='paper'),
  W('backdrop',540,860,640,760,0.9,1,tone='night',seed=7),W('star',720,600,90,90,0.9,2),
  W('temple',540,900,280,380,0.9,2),W('fog',540,980,640,500,0.9,4,seed=8),
  P('astronomo',410,1010,420,3,pose='hold-codex',expression='smile'),
  P('astronomo',670,1010,420,3,facing=-1,pose='point-up',expression='smile'),
  W('frame',540,860,780,920,0.9,6),
  {"type":"paper","x":220,"y":1450,"w":300,"h":200,"color":"#efe6d2","rotate":-8,"z":7,"parallax":1.2,"texture":"lines","enter":"glide-up","at":0.3},
  {"type":"paper","x":860,"y":1480,"w":280,"h":190,"color":"#e3d4bd","rotate":6,"z":7,"parallax":1.25,"texture":"lines","enter":"glide-up","at":0.5}],
 "words":[word("SABIOS EN PAZ",1.0,1420,130,INK,style='script')]})
# E3 astronomos
scenes.append({"id":"e03","duration":3.4,"transition":"tear","narration":"Astrónomos, matemáticos, filósofos… y sin guerras.",
 "bg":{"type":"paper","color":INK},"handheld":0.3,
 "camera":cam((0,(470,1060),1.6,-1),(0.35,(600,960),1.3,0,'out'),(1.0,(720,1000),1.25,0.6,'linear'),(1.6,(540,960),1.0,0,'out'),
     (3.4,(540,924),1.12,0,'linear')),
 "layers":[W('backdrop',540,960,1600,2200,0.3,0,tone='night',seed=9),W('star',820,380,200,200,0.35,1),
  W('jungle',540,1080,1800,320,0.5,2,tone='far',seed=10),W('plaza',540,1600,2000,700,0.85,3),
  P('astronomo',400,1170,900,5,pose='write',expression='smile'),
  W('numeral',780,780,150,150,1.1,6,value=7,at=0.3,enter='pop',sway=3),
  W('numeral',900,1010,150,150,1.15,6,value=13,at=0.6,enter='pop',sway=3),
  W('numeral',760,1240,150,150,1.2,6,value=19,at=0.9,enter='pop',sway=3),
  {"type":"scribble","x":0,"y":0,"at":2.4,"points":[[150,650],[540,610],[930,590]],"color":"#c0392b","width":22,"z":30,"front":True,"dur":0.32}],
 "words":[word("SIN GUERRAS",1.7,620,110,CREAM)]})
# E4 ilegible
scenes.append({"id":"e04","duration":3.4,"transition":"whip","narration":"El problema: nadie podía leer lo que ellos mismos escribieron.",
 "bg":{"type":"paper","color":INK},"handheld":0.5,
 "camera":cam((0,(540,700),1.9,-2),(1.0,(480,880),1.55,1,'linear'),(1.3,(540,1000),1.15,0,'out'),(3.4,(560,980),1.05,0.5,'linear'),shake=[(1.2,10)]),
 "layers":[W('backdrop',540,960,1600,2200,0.3,0,tone='dusk',seed=11),W('jungle',540,880,1800,360,0.5,1,tone='far',seed=12),
  W('jungle',540,1160,1900,420,0.7,2,tone='near',seed=13),W('stela',540,1020,360,780,0.85,3,tone='moss',seed=14),
  W('plaza',540,1640,2000,600,0.9,2),W('fog',540,1000,1500,1000,1.0,5,seed=15),W('leaves',540,1720,1400,640,1.5,8,tone='both',seed=16)],
 "words":[word("ILEGIBLE",1.2,1380,130,CREAM)]})
# E5 desciframiento
scenes.append({"id":"e05","duration":3.6,"transition":"tear","narration":"Entre los años cincuenta y sesenta, por fin se descifraron sus glifos.",
 "bg":{"type":"paper","color":CREAM},"handheld":0.4,
 "camera":cam((0,(540,960),1.0),(0.6,(420,820),1.35,0,'out'),(1.2,(620,930),1.45),(2.4,(440,1150),1.45,-1),(3.0,(600,1200),1.4,1),
     (3.6,(560,1060),1.15,0,'out'),shake=[(1.0,8),(1.8,8)]),
 "layers":[W('backdrop',540,960,1500,2200,0.4,0,tone='paper',seed=17),
  W('glyphs',540,990,840,1120,0.9,2,drawAt=0.6,seed=18),
  W('lens',380,780,360,360,1.1,5,moves=[{"t":0,"x":0,"y":0},{"t":1.2,"x":260,"y":160},{"t":2.4,"x":40,"y":420},{"t":3.4,"x":300,"y":560}])],
 "words":[word("1952",1.0,1470,110,COPPER,x=300),word("1960",1.8,1470,110,COPPER,x=780)]})
# E6 reyes
scenes.append({"id":"e06","duration":3.4,"transition":"cut","narration":"Y las estelas no hablaban de estrellas: hablaban de reyes.","rgbAt":[1.5],
 "bg":{"type":"paper","color":INK},"handheld":0.4,
 "camera":cam((0,(78,1060),1.7,-2),(0.75,(1002,1060),1.7,2),(1.5,(560,860),1.6,0,'out'),(3.4,(540,920),1.3,0,'linear'),shake=[(1.5,26)]),
 "layers":[W('backdrop',540,960,1600,2200,0.3,0,tone='dusk',seed=19),W('jungle',540,1000,1800,320,0.5,1,tone='far',seed=20),
  W('plaza',540,1560,2000,760,0.85,2),
  W('stela',170,1060,220,560,0.8,3,tone='ruler'),W('stela',910,1060,220,560,0.8,3,tone='ruler'),
  W('stela',540,990,380,900,0.9,4,tone='ruler'),W('smoke',880,700,320,700,0.95,5)],
 "words":[word("REYES",1.5,640,190,CREAM)]})
# E7 batallas y prisioneros
scenes.append({"id":"e07","duration":3.4,"transition":"whip","narration":"Reyes que presumían batallas… y prisioneros.",
 "bg":{"type":"paper","color":INK},"handheld":0.6,
 "camera":cam((0,(250,1000),1.35,-1.5),(1.2,(400,960),1.15,0,'linear'),(1.5,(560,1000),1.0,0,'out'),(1.9,(760,930),1.5,1.5,'out'),
     (2.6,(380,880),1.45,-1),(3.4,(560,980),1.2,0),shake=[(1.9,20)]),
 "layers":[W('backdrop',540,960,1600,2200,0.3,0,tone='blood',seed=21),W('jungle',540,1000,1800,320,0.5,1,tone='far',seed=22),
  W('smoke',300,760,300,700,0.55,1),W('smoke',820,700,260,640,0.55,1),W('plaza',540,1580,2000,720,0.85,2),
  P('rey',380,1180,900,5,expression='fierce',walk={"from":0,"to":1.2,"speed":1.6},
    pose=dict(MARCH,x=-260),poses=[{"t":1.2,"pose":dict(MARCH,x=0),"ease":1.2},{"t":1.8,"pose":"proud","ease":0.5}],expressions=[{"t":1.8,"expression":"proud"}]),
  P('cautivo',780,1220,820,6,pose='bound',at=1.4,enter='glide-left',enterDur=14),
  W('spears',540,1700,1500,700,1.4,8,seed=23)],
 "words":[word("CAUTIVOS",1.9,640,150,CREAM)]})
# E8 Bonampak
scenes.append({"id":"e08","duration":4.0,"transition":"tear","narration":"En Bonampak, los murales pintan una batalla y a los cautivos ante su señor.",
 "bg":{"type":"paper","color":INK},"handheld":0.4,
 "camera":cam((0,(200,1060),1.6,-1),(1.0,(330,950),1.55,0,'linear'),(1.5,(500,860),1.5,0.5,'linear'),(2.3,(540,960),1.0,0,'out'),
     (3.0,(700,820),1.35,1,'out'),(4.0,(700,880),1.25,0,'linear')),
 "layers":[W('backdrop',540,960,1700,2200,0.4,0,tone='mural',seed=24),
  W('spears',820,780,500,560,0.6,1,seed=25),
  W('steps',560,1330,900,420,0.9,2),
  P('cautivo',240,1175,520,3,pose='kneel'),P('cautivo',380,1070,520,3,pose='kneel'),P('cautivo',520,965,520,3,pose='kneel'),
  P('senor',740,770,700,4,facing=-1,pose='present',expression='proud')],
 "words":[word("BONAMPAK",0.8,560,110,CREAM,sub="c. 790 d. C.")]})
# E9 Quirigua 738
scenes.append({"id":"e09","duration":4.2,"transition":"whip","narration":"En setecientos treinta y ocho, Quiriguá capturó al rey de Copán… y lo sacrificó.","rgbAt":[0.4],
 "bg":{"type":"paper","color":INK},"handheld":0.5,
 "camera":cam((0,(150,420),1.55,-1.5),(1.0,(150,820),1.45,0,'linear'),(1.4,(540,960),1.0,0,'out'),(1.8,(560,960),1.05,0,'linear'),
     (2.3,(720,760),1.45,1.5,'out'),(3.1,(520,1000),1.6,-1,'in'),shake=[(2.3,16),(3.3,30)]),
 "layers":[W('backdrop',540,960,1600,2200,0.3,0,tone='blood',seed=26),W('jungle',540,1000,1800,320,0.5,1,tone='far',seed=27),
  W('stela',250,820,300,1100,0.7,2,tone='ruler'),W('plaza',540,1580,2000,720,0.85,3),
  P('cautivo',400,1250,760,4,pose='kneel'),
  P('rey',780,1170,900,5,facing=-1,pose='idle',holdF='axe',expression='serious',poses=[{"t":1.8,"pose":"raise-axe","ease":0.8}],expressions=[{"t":1.6,"expression":"fierce"}]),
  {"type":"paper","x":540,"y":960,"w":4000,"h":5000,"color":INK,"tornSides":[],"z":40,"at":3.3,"enter":"none","parallax":0}],
 "words":[word("738",0.3,640,210,CREAM,sub="QUIRIGUÁ  ·  COPÁN",until=3.3)]})
# E10 Tikal vs Calakmul
scenes.append({"id":"e10","duration":3.6,"transition":"cut","narration":"Tikal y Calakmul se enfrentaron durante más de un siglo.",
 "bg":{"type":"paper","color":INK},"handheld":0.4,
 "camera":cam((0,(290,1080),1.5,-1),(0.5,(300,1040),1.4,0,'linear'),(1.5,(780,700),1.45,1),(2.0,(780,720),1.55,0,'linear'),
     (2.4,(540,960),1.0,0,'out'),(3.6,(540,990),1.1,0,'linear'),shake=[(2.3,12)]),
 "layers":[W('backdrop',540,960,1600,2200,0.4,0,tone='paper',seed=28),
  W('mapa',540,900,960,1000,0.9,2,drawAt=0.6,seed=29),
  P('guerrero',170,1380,520,4,expression='fierce',walk={"speed":1.5},pose='march'),
  P('guerrero',910,1380,520,4,facing=-1,expression='fierce',walk={"speed":1.5},pose='march'),
  W('spears',540,1760,1500,600,1.4,8,seed=30)],
 "words":[word("MÁS DE UN SIGLO",2.2,1470,76,INK)]})
# E11 guerra estrella
scenes.append({"id":"e11","duration":3.6,"transition":"tear","narration":"Hasta un glifo con una estrella marcaba sus grandes guerras.",
 "bg":{"type":"paper","color":INK},"handheld":0.4,
 "camera":cam((0,(760,380),1.7,1.5),(0.8,(700,480),1.45,0.5,'linear'),(1.1,(540,960),1.0,0,'out'),(1.8,(560,860),1.3,0,'out'),
     (2.8,(560,830),1.42,-0.8,'linear'),(3.6,(380,1000),1.3,-1.5),shake=[(1.1,18)]),
 "layers":[W('backdrop',540,960,1600,2200,0.3,0,tone='night',seed=31),W('star',760,360,260,260,0.35,1),
  W('jungle',540,1060,1800,320,0.5,2,tone='far',seed=32),W('temple',820,1010,480,680,0.6,3),W('plaza',540,1600,2000,700,0.85,4),
  P('astronomo',260,1220,760,5,pose='point-up',expression='wonder',silhouette=True),
  P('guerrero',470,1250,700,5,pose='spear-stand',silhouette=True),
  W('starwar',560,860,480,580,1.0,8,at=1.1,enter='pop',drawAt=0.1)],
 "words":[word("GUERRA ESTRELLA",1.8,1400,70,CREAM)]})
# E12 cierre
scenes.append({"id":"e12","duration":3.8,"transition":"whip","narration":"Sí, miraban el cielo… ¿pero sabías para qué?",
 "bg":{"type":"paper","color":INK},"handheld":0.5,
 "camera":cam((0,(540,930),1.0,0),(0.6,(820,820),1.35,1),(1.1,(880,1080),1.7,0,'out'),(1.6,(540,960),1.05,0,'out'),
     (3.8,(470,975),2.1,-1.5),shake=[(1.1,14)]),
 "layers":[W('backdrop',540,960,1600,2200,0.3,0,tone='dusk'),W('star',250,330,160,160,0.35,1),
  W('cloud',640,420,380,150,0.4,1,drift=30,seed=1),W('cloud',120,640,300,120,0.42,1,drift=24,seed=2),
  W('jungle',540,1030,1800,320,0.5,2,tone='far',seed=4),W('temple',790,830,560,760,0.65,3),W('smoke',800,560,380,700,0.66,3),
  W('jungle',60,1060,760,380,0.72,4,tone='near',seed=5),W('plaza',540,1560,2000,760,0.85,5),
  P('cautivo',900,1210,380,6,pose='kneel'),
  P('astronomo',520,1290,820,7,facing=-1,pose='point-up',expression='wonder',poses=[{"t":1.3,"pose":"hold-codex","ease":0.6}],expressions=[{"t":1.2,"expression":"serious"}],gaze=[-0.3,0]),
  W('leaves',540,1720,1300,620,1.5,8,tone='both',seed=6)],
 "words":[word("¿PARA QUÉ?",1.1,700,120,CREAM)]})

# ---- Voz en una sola toma: cada escena empieza 0.2 s antes de su frase y sus tiempos se estiran a la voz ----
import pathlib
ROOT=pathlib.Path(__file__).resolve().parent.parent
WORDS=json.load(open(ROOT/'videos/mayas-guerra.words.json'))
FIRST=['¿Te','Durante','Astrónomos,','El','Entre','Y','Reyes','En','En','Tikal','Hasta','Sí,']
idx=[];i=0
for f in FIRST:
    while WORDS[i][0]!=f: i+=1
    idx.append(i); i+=1
CUT=[0.0]+[round(WORDS[k][1]-0.2,2) for k in idx[1:]]
END=round(WORDS[-1][2]+1.2,2)
BOUNDS=list(zip(CUT,CUT[1:]+[END]))

def tw(n, word, k=0, end=False):
    """segundo (relativo a la escena n) en que empieza/termina la k-ésima palabra que empieza con `word`."""
    a,b=BOUNDS[n]; hits=[w for w in WORDS if a<=w[1]<b and w[0].lower().strip('¿?.,:…').startswith(word.lower())]
    return round((hits[k][2] if end else hits[k][1])-a,3)

# viejo segundo de la escena → palabra de la voz (el resto se estira lineal entre estos puntos)
ANCHOR={
 0:lambda:[(1.9,tw(0,'mayas')+0.25),(2.1,tw(0,'miraban'))],
 1:lambda:[],  # se estira parejo; solo el texto espera a «sabios»
 2:lambda:[(0.3,tw(2,'astr')),(0.6,tw(2,'matem')),(0.9,tw(2,'filó')),(1.7,tw(2,'filó')+0.25),(2.4,tw(2,'sin'))],  # el tachón cae al decir «sin guerras»
 3:lambda:[(1.2,tw(3,'leer'))],
 4:lambda:[(1.0,tw(4,'cincuenta')),(1.8,tw(4,'sesenta'))],
 5:lambda:[(1.5,tw(5,'reyes'))],
 6:lambda:[(1.4,tw(6,'prisioneros')-0.4),(1.9,tw(6,'prisioneros'))],
 7:lambda:[(0.8,tw(7,'bonampak')),(3.0,tw(7,'señor')-0.3)],
 8:lambda:[(0.3,tw(8,'setecientos')),(1.4,tw(8,'quirigu')),(2.3,tw(8,'rey')),(3.3,tw(8,'sacrific')+0.1)],
 9:lambda:[(2.2,tw(9,'más'))],
 10:lambda:[(1.1,tw(10,'glifo')),(1.8,tw(10,'estrella'))],
 11:lambda:[(1.1,tw(11,'pero'))],
}
TKEYS={'t','at','until','drawAt'}
def retime(n, sc):
    old=sc['duration']; new=round(BOUNDS[n][1]-BOUNDS[n][0],2)
    pts=sorted([(0,0)]+ANCHOR[n]()+[(old,new)])
    def f(t):
        for (a,A),(b,B) in zip(pts,pts[1:]):
            if t<=b: return round(A+(B-A)*(t-a)/max(1e-6,b-a),3)
        return round(pts[-1][1]+(t-pts[-1][0]),3)
    def walk(o, key=None):
        if isinstance(o,dict):
            for k,v in o.items():
                if k in TKEYS and isinstance(v,(int,float)): o[k]=f(v)
                elif k=='walk' and isinstance(v,dict):
                    for kk in ('from','to'):
                        if kk in v: v[kk]=f(v[kk])
                elif k=='rgbAt': o[k]=[f(x) for x in v]
                else: walk(v)
        elif isinstance(o,list):
            for x in o: walk(x)
    walk({k:v for k,v in sc.items() if k!='duration'})
    sc['duration']=new
    a,b=BOUNDS[n]
    sc['captionWords']=[{"word":w,"start":round(s0-a,3),"end":round(s1-a,3)} for w,s0,s1 in WORDS if a<=s0<b]

KEYWORDS=[['mayas','estrellas?'],['sabios','paz.'],['guerras.'],['leer'],['glifos.'],['reyes.'],['prisioneros.'],
          ['Bonampak,','cautivos'],['Copán…','sacrificó.'],['siglo.'],['estrella','guerras.'],['qué?']]
for n,sc in enumerate(scenes):
    retime(n,sc); sc['captionKeywords']=KEYWORDS[n]
    if n==1: sc['words'][0]['at']=tw(1,'sabios')
    sc.pop('narration',None)

video={"title":"¿Los mayas eran pacíficos? — madera 2D","fps":30,"grain":0.06,"sfx":False,
 "voiceover":"audio/mayas-guerra.mp3","music":"audio/mayas-guerra-musica.mp3","musicVolume":0.08,
 "musicKeys":[{"t":0,"v":1.0},{"t":END-1.4,"v":1.0},{"t":END-1.0,"v":2.2},{"t":END,"v":0}],
 "captions":{"mode":"phrase"},"scenes":scenes}
json.dump(video,open(sys.argv[1],'w'),ensure_ascii=False,indent=1)
print(sum(s['duration'] for s in scenes))
