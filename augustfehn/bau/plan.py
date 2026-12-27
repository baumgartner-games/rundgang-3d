import sys; from teile import *; from mats import alle; alle()
mat('front_u','#56635a',.42); mat('front_h','#56635a',.42); [mat(n,'#b3a89b',.40) for n in('front_o',)]; mat('balken','#b3a89b',.6)
s=Bau(); huelle(s,dict(bodenK='boden_eiche',deckeK='decke',wandK='wandweiss',balken='balken',bodenE='boden_grau',deckeE='paneel_decke',wandE='tapete',wandR='tapete',rahmen='rahmen',tuer='tuerholz'))
s.raum='kueche'; U='front_u'; O='front_o'; G_='griff'; X,N=(1,0,0),(0,0,1); g=dict(gm=G_)
# ---- Hochschraenke
hk='front_h'; HO=2.25; B=dict(stil='rahmen',m='front_h',gm=G_)
korpus(s,(0,.10,0),(.60,.80,.58),'+z',hk,'-x,-z,-y,+x,+y',(.42,)); korpus(s,(0,.80,0),(.60,1.79,.58),'+z',hk,'-x,-z,-y,+x,+y',(1.1,1.35,1.58)); korpus(s,(0,1.79,0),(.60,HO,.58),'+z',hk,'-x,-z,-y,+x',(2.02,))
korpus(s,(.60,.10,0),(.90,HO,.58),'+z',hk,'-x,-z,-y,+x'); korpus(s,(.90,1.61,0),(1.50,HO,.58),'+z',hk,'-x,-z,-y',(1.93,)); korpus(s,(.90,1.22,0),(1.50,1.61,.58),'+z',hk,'-x,-z,-y,+y'); korpus(s,(.90,.10,0),(1.50,.62,.58),'+z',hk,'-x,-z,-y,+y'); s.r(hk,0,1.50,(0,.58),(.62,1.22),1)
tuer(s,(0,.10,.58),X,N,.60,.70,'l','Gefrierschrank',winkel=100,go=(.72,'oben'),**B); tuer(s,(0,.80,.58),X,N,.60,.99,'l','Kühlschrank',go=(.72,'unten'),hoch=1,**B); tuer(s,(0,1.79,.58),X,N,.60,HO-1.79,'l','Oberes Fach',go=(.72,'unten'),**B)
t=s.teil('Vorratsauszug','schub',(.60,.10,.58),weg=[0,0,.50]); front(s,(.60,.10,.58),X,N,.30,HO-.10,t,'rahmen','front_h',gm=G_,go=(.5,.44,0),hoch=1)
for y in(.06,.52,.98,1.44,1.85): ibox(s,'kasten',(.63,.10+y,.575),X,N,.24,.07,.50,t); inhalt(s,(.63,.10+y,.575),X,N,.24,.07,.50,t,'vorrat')
tuer(s,(.90,1.61,.58),X,N,.60,HO-1.61,'l','Oberschrank',go=(.72,'unten'),**B); klappe(s,(.90,1.22,.58),X,N,.60,.39,'Klappfach',go=(.5,'unten'),**B) ; backofen(s,(.90,.62,.58),.60,.60)
schub(s,(.90,.50,.58),X,N,.60,.12,'Schublade',fuell='besteck',go=(.5,'oben'),**B); schub(s,(.90,.10,.58),X,N,.60,.40,'Schublade',fuell='toepfe',go=(.5,'oben'),**B)
s.box('front_h',(0,.0,.0),(1.50,.10,.53),ohne='-y,+y,-x,-z'); s.kol(0,1.5,0,HO,0,.60)
# ---- Unterschraenke Rueckwand
def dreier(o,l,n,w,m=U,fu=('besteck','teller','toepfe'),tief=.52,**k):
    y=o[1]
    for h,f_,nn in((.39,fu[2],'Auszug'),(.26,fu[1],'Auszug'),(.13,fu[0],'Schublade')): schub(s,(o[0],y,o[2]),l,n,w,h,nn,'rahmen',m,fuell=f_,go=(.5,'oben'),gm=G_,tief=tief,**k); y+=h
for x0,x1 in((1.50,2.30),(2.30,3.10),(3.10,3.60)): korpus(s,(x0,.10,0),(x1,.88,.58),'+z',U,'-z,-x,+x,+y,-y')
dreier((1.50,.10,.58),X,N,.80); dreier((2.30,.10,.58),X,N,.80,fu=('besteck','toepfe','toepfe')); tuer(s,(3.10,.10,.58),X,N,.50,.78,'l','Unterschrank','rahmen',U,go=(.5,'oben'),**g)
s.box(U,(3.60,.10,0),(3.66,.88,.585),ohne='-z,-y,+y,-x,+x'); s.box(U,(1.5,0,0),(3.66,.10,.53),ohne='-y,+y,-z,-x,+x')
# ---- rechte Zeile
R,NR=(0,0,1),(-1,0,0); XF=W-.58; s.box(U,(XF-.005,.10,.60),(W,.88,.66),ohne='+x,-y,+y,-z,+z')
for z0,z1 in((.66,1.56),(1.56,1.85)): korpus(s,(XF,.10,z0),(W,.88,z1),'-x',U,'+x,-z,+z,+y,-y')
tuer(s,(XF,.10,1.56),R,NR,.29,.78,'r','Unterschrank','rahmen',U,go=(.0,.85,0),**g); s.r(U,0,XF-T,(.662,1.558),(.802,.878),-1,dicht=70)
schub(s,(XF,.10,.66),R,NR,.90,.36,'Spülenauszug','rahmen',U,fuell='vorrat',go=(.5,'oben'),**g); schub(s,(XF,.46,.66),R,NR,.90,.34,'Spülenauszug','rahmen',U,fuell=None,kh=.12,go=(.5,'oben'),**g); s.box(U,(XF+.05,0,.60),(W,.10,2.45),ohne='-y,+y,+x,-z')
korpus(s,(XF,.10,1.85),(W,.49,2.45),'-x',U,'+x,-y,+y'); s.box(U,(XF,.49,1.85),(W,1.27,2.45),ohne='+x,-y,-x')
s.box('stahl',(XF+.03,.52,1.87),(W-.03,1.25,2.43),ohne='-x',art='innen',occ=0); s.box('stahl',(XF+.004,.50,1.86),(XF+.03,1.265,2.44),ohne='+x,-x',art='innen',occ=0); s.r('kasten',0,XF+.028,(1.87,2.43),(.51,1.26),-1,art='innen',occ=0)
for y in(.66,.98):
    for i in range(12): s.rohr('metall',[(XF+.02,y,1.90+i*.045),(XF+.02,y+.10,1.90+i*.045)],.003,n=5,art='innen',tid=0)
schub(s,(XF,.10,1.85),R,NR,.60,.39,'Auszug','rahmen',U,fuell='toepfe',go=(.5,'oben'),**g); klappe(s,(XF,.49,1.85),R,NR,.60,.78,'Geschirrspüler','rahmen',U,go=(.5,'oben'),**g)
s.kol(1.5,W,0,.92,0,.62); s.kol(3.63,W,0,1.31,.6,2.47)
# ---- Arbeitsplatten
P='platte'; f_=.007; K=dict(dicht=80); s.r(P,1,.92,(1.50,3.63+f_),(0,.62-f_),1,**K); s.q(P,(1.5,.92-f_,.62),(3.63,.92-f_,.62),(3.63+f_,.92,.62-f_),(1.5,.92,.62-f_),hin=(0,1,1),**K); s.r(P,2,.62,(1.5,3.63),(.88,.92-f_),1,**K); s.r(P,1,.88,(1.5,3.64),(.55,.62),-1)
L=(3.76,4.16,.70,1.52); s.wand(P,1,.92,(3.63+f_,W),(0,1.85),1,loch=[(L[:2],L[2:])],dreh=1,**K); s.q(P,(3.63,.92-f_,.62),(3.63,.92-f_,1.85),(3.63+f_,.92,1.85),(3.63+f_,.92,.62-f_),hin=(-1,1,0),**K); s.r(P,0,3.63,(.62,1.85),(.88,.92-f_),-1,**K); s.r(P,1,.88,(3.63,3.68),(.6,1.85),-1)
becken(s,'schwarzmatt',*L,.92); rundplatte(s,P,3.63,W,1.83,2.47,1.27,1.31,(.06,0,0,.06)); hahn(s,(4.195,.92,1.11),(-1,0,0),'schwarzmatt')
FM='fliese_m'; s.r(FM,2,.008,(1.50,W),(.92,1.44),1,bezug=(1.5,0,0),**K); s.r('backstein',2,.004,(0,1.50),(2.25,H),1); s.r('backstein',2,.004,(1.50,W),(1.44,H),1); s.r(FM,0,W-.008,(.008,1.83),(.92,1.44),-1,**K); s.box('griff',(W-.010,1.44,.335),(W,1.444,1.83),ohne='+x')
s.r('backstein',0,W-.004,(.335,1.83),(1.444,H),-1); s.r('backstein',0,W-.004,(1.83,Z1),(1.31,H),-1); s.r('backstein',0,W-.004,(0,.335),(2.25,H),-1); s.r('backstein',0,W-.004,(2.47,Z1),(0,1.31),-1); maschine(s,1.90,1.31); kochfeld(s,2.32,3.08,.06,.56,.92)
# ---- Oberschraenke Vicenza Sandgrau
def ober(x0,x1,li,na):
    korpus(s,(x0,1.44,0),(x1,2.25,.33),'+z',O,'-z',(1.70,1.96)); tuer(s,(x0,1.44,.33),X,N,x1-x0,.81,li,na,'rahmen',O,go=(.68 if li=='l' else .32,'unten'),hoch=1,**g)
ober(1.50,1.90,'l','Oberschrank'); ober(1.90,2.30,'l','Oberschrank'); ober(3.10,3.65,'r','Oberschrank'); ober(3.65,4.20,'r','Oberschrank'); s.box(O,(4.20,1.44,0),(W,2.25,.335),ohne='-z,+x,-x')
# Haube schraeg, schwarzes Glas
A=[(2.32,1.46,.40),(3.08,1.46,.40),(3.08,1.84,.27),(2.32,1.84,.27)]; D=[(a,b,c-.03) for a,b,c in A]; s.q('schwarzglas',*A,hin=(0,.3,1)); s.q('schwarzglas',*D,hin=(0,-.3,-1))
for i in range(4): z=(i+1)%4; m=(V(*A[i])+V(*A[z]))/2-V(2.70,1.65,.33); s.q('schwarzglas',A[i],A[z],D[z],D[i],hin=m)
s.box('schwarz',(2.40,1.47,0),(3.00,1.60,.355),ohne='-z'); s.box('schwarz',(2.40,1.60,0),(3.00,1.80,.285),ohne='-z,-y'); s.box('schwarz',(2.55,1.80,0),(2.85,H,.27),ohne='-z,-y,+y')
# ---- Insel
KI=(.20,2.60); zf=2.06; NI=(0,0,-1); LI=(-1,0,0)
for i in range(3): x0=.20+i*.80; korpus(s,(x0,.10,zf),(x0+.80,.88,zf+.58),'-z',U,'-x,+x,+y,-y,+z'); dreier((x0+.80,.10,zf),LI,NI,.80,fu=[('besteck','teller','teller'),('besteck','vorrat','toepfe'),('besteck','vorrat','teller')][i],tief=.52)
s.r(U,0,2.60,(zf-.019,2.74),(0,.88),1,dreh=1); s.r(U,2,2.74,(.0,2.60),(0,.88),1); s.r(U,2,zf-.0,(0,.20),(0,.88),-1); s.r(U,2,zf+.05,(.20,2.60),(0,.10),-1)
rundplatte(s,P,0,2.65,2.02,2.80,.88,.92,(0,.10,.10,0)); s.kol(0,2.64,0,.92,2.04,2.78); handtuchhalter(s,2.60,2.12,2.62,.79)
s.box('fuge',(2.601,0,zf-.02),(2.602,.1,zf+.05),ohne='-x,-y,+y')
# ---- Lampe, Dinge in der Kueche
s.glatt('licht',(2.0,H,1.35),[(0,-.10),(.07,-.095),(.13,-.065),(.165,-.02),(.17,0)],n=36); s.dreh('metall',(2.0,H,1.35),[(.172,-.012),(.178,-.012),(.178,0)],n=36)
s.glatt('keramik',(1.72,.92,.28),[(0,0),(.05,0),(.085,.03),(.12,.075),(.113,.075),(.07,.03),(0,.012)]); s.schatten((1.64,.92,.20),(1.80,.97,.36))
s.dreh('furnier',(3.32,.92,.14),[(0,0),(.045,0),(.05,.13),(.043,.13),(.04,.01)]); s.schatten((3.28,.92,.10),(3.36,1.05,.18))
for a in(-.02,.0,.022): s.rohr('buffet',[(3.32+a*.5,.95,.14),(3.32+a*2.2,1.19,.14-a)],.006,n=8)
for x,h,m in((3.46,.26,'glaeser'),(3.54,.23,'blatt')): s.glatt(m,(x,.92,.12),[(0,0),(.032,0),(.033,h*.6),(.013,h*.78),(.013,h),(0,h)],n=18)
s.schatten((3.43,.92,.09),(3.57,1.08,.15))

# ---- Essbereich, vereinfacht nach den Fotos
s.raum='essen'
s.box('paneel_wand',(W-.018,0,Z2),(W,1.05,4.45),ohne='+x,-y,-z',dreh=0); s.box('paneel_wand',(W-.03,1.05,Z2),(W,1.075,4.47),ohne='+x,-z')
s.box('weiss',(.03,.25,2.98),(.075,2.0,3.44),ohne=''); [s.box('fuge',(.0755,.27,2.98+.066*i),(.0757,1.98,2.985+.066*i),ohne='-x,-y,+y,-z,+z') for i in range(1,7)]
def vorhang(z0,z1,m,tiefe=.045,x=.10):
    n=int((z1-z0)/.055)//2*2; zz=np.linspace(z0,z1,n+1)
    for i in range(n): a,b=x+(tiefe if i%2 else 0),x+(0 if i%2 else tiefe); p=[(a,.02,zz[i]),(b,.02,zz[i+1]),(b,2.38,zz[i+1]),(a,2.38,zz[i])]; s.q(m,*p,hin=(1,0,0)); s.q(m,*p,hin=(-1,0,0))
vorhang(3.50,3.80,'vorhang'); vorhang(5.80,6.12,'vorhang'); s.rohr('metall',[(.125,2.40,3.45),(.125,2.40,6.2)],.011)
# Sofa
s.box('streifen',(.70,.16,2.84),(2.45,.44,3.55),ohne='-z'); s.box('streifen',(.70,.44,2.84),(2.45,.86,3.04),ohne='-z,-y'); [s.box('streifen',a,b,ohne='-y') for a,b in(((.70,.44,3.04),(.88,.62,3.55)),((2.27,.44,3.04),(2.45,.62,3.55)))]; s.box('streifen',(.89,.44,3.05),(1.57,.53,3.56),ohne='-y,-z'); s.box('streifen',(1.58,.44,3.05),(2.26,.53,3.56),ohne='-y,-z')
for x in(.76,2.34): s.box('buffet',(x,0,3.44),(x+.05,.16,3.49),ohne='-y,+y')
s.kol(.70,2.45,0,.86,2.80,3.56)
# Tisch mit Tischdecke, Stuehle
TX,TZ=(.85,2.45),(3.86,4.78); s.box('tischdecke',(TX[0],.745,TZ[0]),(TX[1],.76,TZ[1])); s.box('tischdecke',(TX[0]-.004,.52,TZ[0]-.004),(TX[1]+.004,.745,TZ[1]+.004),ohne='-y,+y'); s.box('leinen',(TX[0]+.1,.7605,4.17),(TX[1]-.1,.762,4.47),ohne='-y')
for x in TX:
    for z in TZ: a=x+.02 if x<1 else x-.09; c=z+.02 if z<4 else z-.09; s.box('buffet',(a,0,c),(a+.07,.745,c+.07),ohne='-y,+y',dreh=1)
s.kol(TX[0],TX[1],0,.76,*TZ); tisch_stuhl(s,(1.25,5.02),0,'rahmen','schwarzmatt'); tisch_stuhl(s,(2.02,5.02),0,'rahmen','schwarzmatt'); tisch_stuhl(s,(.62,4.32),1,'rahmen','vorhang')
s.glatt('ton',(1.35,.762,4.32),[(0,0),(.06,0),(.14,.06),(.15,.075),(.14,.07),(.06,.012),(0,.012)]); s.schatten((1.25,.762,4.22),(1.45,.82,4.42))
s.box('licht',(1.18,1.56,4.27),(2.12,1.70,4.37),art='mod'); s.box('metall',(1.45,H-.05,4.27),(1.85,H,4.37),ohne='+y'); [s.rohr('metall',[(x,1.70,4.32),(x,H-.05,4.32)],.0022,n=6) for x in(1.5,1.8)]
# Buffet
b='buffet'; s.box(b,(3.17,.10,6.10),(4.15,.88,Z3),ohne='+z,-y'); s.box(b,(3.14,.88,6.07),(4.18,.915,Z3),ohne='+z'); s.box(b,(3.17,1.18,6.27),(4.15,1.78,Z3),ohne='+z'); s.box(b,(3.17,.915,6.27),(3.20,1.18,Z3),ohne='+z,-y,+y'); s.box(b,(4.12,.915,6.27),(4.15,1.18,Z3),ohne='+z,-y,+y'); s.box(b,(3.14,1.78,6.24),(4.18,1.81,Z3),ohne='+z'); s.box(b,(3.20,0,6.16),(4.12,.10,Z3),ohne='+z,-y,+y')
for x0,x1,y0,y1,z in((3.19,3.655,.12,.60,6.10),(3.665,4.13,.12,.60,6.10),(3.19,3.655,.62,.86,6.10),(3.665,4.13,.62,.86,6.10)): s.box(b,(x0,y0,z-.014),(x1,y1,z),ohne='+z',dreh=1 if y1-y0>.3 else 0); s.dreh('messing',(x1-.05 if x0<3.6 else x0+.05,(y0+y1)/2,z-.03),[(0,-.012),(.012,0),(0,.012)],n=14)
for x0,x1 in((3.19,3.655),(3.665,4.13)): s.box(b,(x0,1.20,6.256),(x1,1.76,6.27),ohne='+z',dreh=1); s.r('schwarzglas',2,6.2555,(x0+.05,x1-.05),(1.25,1.71),-1,occ=0)
s.kol(3.14,4.2,0,1.8,6.05,Z3)
# Fernseher und Sideboard
s.box('screen',(.38,1.12,Z3-.06),(1.52,1.77,Z3-.02),ohne='+z'); s.box('weiss',(.30,.12,Z3-.38),(1.58,.72,Z3),ohne='+z'); s.box('fuge',(.93,.14,Z3-.3805),(.935,.70,Z3-.38),ohne='+z'); s.box('weiss',(.27,.72,Z3-.40),(1.61,.745,Z3),ohne='+z'); s.box('schwarzmatt',(.33,0,Z3-.35),(1.55,.12,Z3),ohne='+z,-y,+y'); s.kol(.27,1.62,0,.75,6.2,Z3)
leiste(s,'weiss',[('x',0,(Z2,3.75),1),('x',0,(5.85,Z3),1),('x',W,(5.52,Z3),-1),('z',Z3,(0,1.68),-1),('z',Z3,(3.02,W),-1)])
s.raum='wohnen'; s.box('rahmen',(.45,.10,8.95),(1.15,2.0,Z5),ohne='+z'); s.box('rahmen',(1.15,.10,9.0),(3.4,.62,Z5),ohne='+z'); s.kol(.45,3.4,0,2,8.95,Z5); s.glatt('licht',(2.3,H,8.1),[(0,-.12),(.10,-.11),(.17,-.06),(.2,0)],n=30); leiste(s,'weiss',[('x',W,(Z4,Z5),-1)])
for x,y,z in((1.70,1.44,.20),(2.10,1.44,.20),(3.375,1.44,.20),(3.925,1.44,.20),(2.52,1.47,.27),(2.88,1.47,.27)): s.raum='kueche'; s.dreh('led',(x,y-.002,z),[(0,0),(.027,0)],n=20)
LA=[(2.0,2.36,1.35,.10,1,1,0)]+[(x,1.53,4.32,.04,.25,0,1) for x in np.linspace(1.24,2.06,4)]+[(x,1.62,z,.03,.05,0,1) for x in(1.4,1.9) for z in(4.22,4.42)]+[(2.3,2.36,8.1,.1,1,1,2)]+[(x,1.432,.20,.012,1,2,3) for x in(1.70,2.10,3.375,3.925)]+[(x,1.462,.24,.012,.8,2,3) for x in(2.52,2.88)]
ORTE={'ueberblick':['Überblick',3.35,3.75,28,-.16,3.35,3.75],'herd':['Kochfeld',2.7,1.35,0,-.35,2.7,.3],'spuele':['Spüle',3.1,1.35,-80,-.5,3.95,1.1],'hoch':['Hochschränke',1.15,1.72,22,-.05,.75,.3],'insel':['Insel',3.1,2.35,75,-.45,1.35,2.4],'essen':['Essplatz',3.3,5.7,48,-.15,1.65,4.35]}
STAT=[{'ort':'Überblick','y':0,'steh':[3.2,3.7],'blick':[1.9,1.1,.3],'auf':[]},{'ort':'Hochschränke','y':0,'steh':[1.25,1.72],'auf':['Kühlschrank','Vorratsauszug']},{'ort':'Backofen','y':0,'steh':[1.7,1.72],'blick':[1.2,.95,.5],'auf':['Backofentür']},{'ort':'Kochfeld','y':0,'steh':[2.75,1.5],'blick':[2.7,.95,.2],'auf':['Kochfeld','Auszug']},{'ort':'Spüle','y':0,'steh':[2.95,1.45],'blick':[4.0,.85,1.25],'auf':['Wasserhahn','Geschirrspüler']},{'ort':'Kaffee','y':0,'steh':[3.12,2.3],'blick':[3.95,1.42,2.12],'auf':['Kaffeemaschine']},{'ort':'Essplatz','y':0,'steh':[3.2,5.6],'blick':[1.7,1.0,3.9],'auf':[]}]
s.fertig('/home/claude/rundgang-3d/augustfehn/','plan',PORT,LA,SONNE,{'schalter':[[W,1.08,4.34,'essen']],'orte':ORTE,'stationen':STAT},int(sys.argv[1]))
