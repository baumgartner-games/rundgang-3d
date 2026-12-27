import sys; from teile import *; from mats import alle; alle()
mat('front_c','#ddd3c3',.45); mat('front_i','#5a675c',.42); mat('wandwarm','#eee8de',.93); mat('wandton','#c7a48d',.93); mat('lamelle','#ffffff',.5,0,'furnier',[1.5,1.5],'#c7a073'); mat('polster','#7b8276',.95); mat('teppich','#e4dccd',.98,0,'leinen',[.4,.4],'#cfc5b4')
s=Bau(); huelle(s,dict(bodenK='boden_eiche',deckeK='decke',wandK='wandwarm',balken='wandwarm',bodenE='boden_eiche',deckeE='decke',wandE='wandwarm',wandR='wandton',rahmen='furnier',tuer='weiss'))
s.raum='kueche'; C='front_c'; F_='furnier'; X,N=(1,0,0),(0,0,1); P='platte'
def kreis(cx,cz,r,n=48): return [(cx+r*np.cos(a),cz+r*np.sin(a)) for a in np.linspace(0,2*np.pi,n,endpoint=False)]
def polyplatte(m,pts,y0,y1,d=72,dreh=0,unten=1,kante=None):
    p=np.array(pts); a,b=p.min(0),p.max(0); S=lambda y:[(a[0],y,a[1]),(b[0],y,a[1]),(b[0],y,b[1]),(a[0],y,b[1])]; q=[((x-a[0])/(b[0]-a[0]),(z-a[1])/(b[1]-a[1])) for x,z in pts]
    # Reihenfolge so, dass die Oberseite nach oben zeigt
    f_=sum(q[i][0]*q[(i+1)%len(q)][1]-q[(i+1)%len(q)][0]*q[i][1] for i in range(len(q))); q=q if f_>0 else q[::-1]; pts=pts if f_>0 else pts[::-1]
    s.q(m,*S(y1),hin=(0,1,0),poly=q,dicht=d,dreh=dreh); 
    if unten: s.q(m,*S(y0),hin=(0,-1,0),poly=q)
    c=(a+b)/2
    for i in range(len(pts)):
        u,v=V(*pts[i]),V(*pts[(i+1)%len(pts)]); t=v-u; n=V(t[1],0,-t[0]); s.q(kante or m,(u[0],y0,u[1]),(v[0],y0,v[1]),(v[0],y1,v[1]),(u[0],y1,u[1]),hin=n if n[0]*(u[0]-c[0])+n[2]*(u[1]-c[1])>0 else -n,dicht=d)
# ---- Schrankwand in Eiche bis unter die Decke
g=dict(stil='glatt',m=F_,hoch=1); HO=2.42
korpus(s,(0,.08,0),(.60,1.96,.58),'+z',F_,'-x,-z,-y,+x,+y',(.45,.80,1.15,1.5)); korpus(s,(.60,.08,0),(1.20,1.96,.58),'+z',F_,'-x,-z,-y,+x,+y'); korpus(s,(1.20,1.36,0),(1.80,1.96,.58),'+z',F_,'-x,-z,-y,+y'); korpus(s,(1.20,.08,0),(1.80,.76,.58),'+z',F_,'-x,-z,-y,+y'); s.r(F_,0,1.80,(0,.58),(.76,1.36),1,dreh=1)
for i in range(3): korpus(s,(.6*i,1.96,0),(.6*i+.6,HO,.58),'+z',F_,'-x,-z,-y,+y'+('' if i==2 else ',+x'))
tuer(s,(0,.08,.58),X,N,.60,1.88,'l','Kühlschrank',winkel=72,**g)
t=s.teil('Vorratsauszug','schub',(.60,.08,.58),weg=[0,0,.50]); front(s,(.60,.08,.58),X,N,.60,1.88,t,'glatt',F_,hoch=1)
for y in(.05,.45,.85,1.25,1.58): ibox(s,'kasten',(.63,.08+y,.575),X,N,.54,.07,.50,t); inhalt(s,(.63,.08+y,.575),X,N,.54,.07,.50,t,'vorrat')
for i in range(3): tuer(s,(.6*i,1.96,.58),X,N,.60,HO-1.96,'l','Oberes Fach',winkel=72 if i==0 else 100,**g)
tuer(s,(1.20,1.36,.58),X,N,.60,.60,'l','Schrank',**g); backofen(s,(1.20,.76,.58),.60,.60); schub(s,(1.20,.42,.58),X,N,.60,.34,'Auszug',fuell='teller',**g); schub(s,(1.20,.08,.58),X,N,.60,.34,'Auszug',fuell='toepfe',**g)
s.box(F_,(0,HO,0),(1.80,H,.57),ohne='-z,-x,+y,-y'); s.box('schwarzmatt',(0,0,0),(1.80,.08,.53),ohne='-y,+y,-x,-z'); s.kol(0,1.8,0,H,0,.60)
# ---- Zeile in Creme mit Griffleiste
def zeile_(lo,hi,zu,ohne): korpus(s,lo,hi,zu,C,ohne)
k=dict(stil='glatt',m=C)
for x0 in(1.80,2.715): zeile_((x0,.08,0),(x0+.915,.84,.58),'+z','-x,-z,-y,+x,+y')
for i,x0 in enumerate((1.80,2.715)): schub(s,(x0,.08,.58),X,N,.915,.40,'Auszug',fuell=['toepfe','vorrat'][i],**k); schub(s,(x0,.48,.58),X,N,.915,.36,'Auszug',fuell=['besteck','teller'][i],kh=.14,**k)
XF=W-.58; s.box(C,(3.63,.08,0),(XF,.84,.60),ohne='-x,-z,-y,+y,+x') ; s.box(C,(XF-.002,.08,.56),(W,.84,.66),ohne='+x,-y,+y,-z,+z')
s.box('messing',(1.80,.84,0),(3.70,.88,.545),ohne='-x,+x,-y,+y,-z'); s.box('messing',(XF+.035,.84,.545),(W,.88,2.44),ohne='+x,-y,+y,-z')
s.box('schwarzmatt',(1.80,0,0),(3.70,.08,.53),ohne='-x,+x,-y,+y,-z'); s.box('schwarzmatt',(XF+.05,0,.53),(W,.08,2.43),ohne='+x,-y,+y,-z')
R,NR=(0,0,1),(-1,0,0)
for z0,z1 in((.66,.95),(.95,1.85),(1.85,2.45)): korpus(s,(XF,.08,z0),(W,.84,z1),'-x',C,'+x,-z,-y,+y'+('' if z1>2 else ',+z'))
tuer(s,(XF,.08,.66),R,NR,.29,.76,'r','Unterschrank',**k); schub(s,(XF,.08,.95),R,NR,.90,.40,'Spülenauszug',fuell='vorrat',**k); schub(s,(XF,.48,.95),R,NR,.90,.36,'Spülenauszug',fuell=None,kh=.10,**k)
klappe(s,(XF,.08,1.85),R,NR,.60,.76,'Geschirrspüler',**k); s.box('stahl',(XF+.004,.10,1.86),(XF+.03,.83,2.44),ohne='+x,-x',art='innen',occ=0); s.r('kasten',0,XF+.028,(1.87,2.43),(.11,.82),-1,art='innen',occ=0)
for i in range(12): s.rohr('metall',[(XF+.02,.35,1.90+i*.045),(XF+.02,.45,1.90+i*.045)],.003,n=5,art='innen',tid=0)
s.kol(1.8,W,0,.92,0,.62); s.kol(3.63,W,0,.92,.6,2.47)
platte(s,P,(1.80,.88,0),(3.64,.92,.61),ohne='-z,-x,+x'); L=(3.76,4.16,1.0,1.70); mitloch(s,P,.88,.92,3.64,W,0,2.47,L,aussen='-x,+z'); becken(s,P,3.76,4.16,1.0,1.70,.917,rand=.008); hahn(s,(4.195,.92,1.35),(-1,0,0),'messing')
# Kacheln und Regalbrett
s.r('kacheln',2,.008,(1.80,W),(.92,1.50),1); s.r('kacheln',0,W-.008,(0,2.47),(.92,1.50),-1); s.r('kacheln',2,2.47,(W-.008,W),(.92,1.5),1); s.box(F_,(W-.03,1.50,.24),(W,1.52,2.47),ohne='+x')
s.box(F_,(1.80,1.50,0),(W,1.54,.25),ohne='-z,+x,-x'); s.box('led',(1.84,1.494,.03),(W-.04,1.4995,.045),ohne='+y',art='mod')
def vase(x,y,z,m,pr,h=.2): s.glatt(m,(x,y,z),pr); r=max(p[0] for p in pr); s.schatten((x-r*.7,y,z-r*.7),(x+r*.7,y+h,z+r*.7))
SCH=[(0,0),(.045,0),(.075,.028),(.10,.07),(.094,.07),(.065,.03),(0,.014)]; VAS=[(0,0),(.05,0),(.072,.05),(.068,.11),(.035,.17),(.026,.20),(.034,.23),(.028,.23),(.0,.1)]; KAN=[(0,0),(.05,0),(.052,.13),(.045,.15),(0,.152)]
vase(2.05,1.54,.13,'ton',VAS); vase(2.32,1.54,.13,'keramik',SCH,.06); vase(2.32,1.575,.13,'fenchel',SCH,.06); vase(2.9,1.54,.13,'glaeser',KAN,.0); vase(3.03,1.54,.13,'keramik',KAN,.14); vase(3.16,1.54,.13,'ton',[(a*.9,b*.8) for a,b in KAN],.12); vase(3.75,1.54,.13,'keramik',[(a*1.1,b*.9) for a,b in VAS])
def pflanze(x,y,z,r,h,n,seed,topf='ton',bl=.05):
    rg=np.random.default_rng(seed); s.glatt(topf,(x,y,z),[(0,0),(r*.7,0),(r,h),(r*.92,h),(r*.85,h*.85),(0,h*.85)]); s.schatten((x-r*.7,y,z-r*.7),(x+r*.7,y+h,z+r*.7)); PP,NN,II=[],[],[]
    for i in range(n):
        a=rg.uniform(0,6.283); st=V(np.cos(a),0,np.sin(a)); w=rg.uniform(.2,1)*r*1.7; hh=h*.9+rg.uniform(.3,1)*r*2.6-w*.5; c=V(x,y+hh,z)+st*w; t=st*np.cos(.5-w*3)+Y*np.sin(.7-w*4); t/=np.linalg.norm(t); q=np.cross(t,Y); q/=np.linalg.norm(q); nn=np.cross(q,t); nn=nn if nn[1]>0 else -nn; b=bl*rg.uniform(.7,1.3); k_=len(PP)
        for u,v in((0,0),(.45,.5),(1.3,0),(.45,-.5)): PP.append(c+t*b*u+q*b*v-Y*b*.25*u*u); NN.append(nn)
        II+=[[k_,k_+1,k_+2],[k_,k_+2,k_+3]]
    s.netz('blatt',PP,NN,II)
pflanze(4.02,.92,.20,.07,.12,90,1); pflanze(3.42,1.54,.125,.055,.10,60,5,'keramik',.04)
vase(2.15,.92,.20,'furnier',KAN,.15); [s.rohr('furnier',[(2.15+a*.5,.95,.20),(2.15+a*2,1.17,.2-a)],.006,n=8) for a in(-.02,0,.02)]
s.box(F_,(2.42,.92,.03),(2.70,.94,.05),ohne='-y'); s.box(F_,(2.42,.94,.03),(2.70,1.28,.05),dreh=1)
# ---- runde Insel mit Kochfeld
IX0,IX1,IZ0,IZ1=.88,2.71,2.02,2.56
def rund(x0,x1,z0,z1,r,r2=0,n=12):
    p=[]
    for cx,cz,a0,rr in((x1,z1,0,r),(x0,z1,.5,r),(x0,z0,1,r2),(x1,z0,1.5,r2)):
        if not rr: p.append((cx,cz)); continue
        ox=cx-rr if cx==x1 else cx+rr; oz=cz-rr if cz==z1 else cz+rr; p+=[(ox+rr*np.cos(np.pi*(a0+t)),oz+rr*np.sin(np.pi*(a0+t))) for t in np.linspace(0,.5,n)]
    return p
polyplatte(P,rund(.82,2.77,1.99,2.88,.42,.03,10),.88,.92); NI,LI=(0,0,-1),(-1,0,0); I_='front_i'
B2=(IX1-IX0)/2
for i in range(2):
    x0=IX0+i*B2; korpus(s,(x0,.08,IZ0),(x0+B2,.84,IZ0+.30),'-z',I_,'-x,+x,-y,+y,+z'); schub(s,(x0+B2,.08,IZ0),LI,NI,B2,.40,'Auszug','glatt',I_,tief=.30,fuell='toepfe'); schub(s,(x0+B2,.48,IZ0),LI,NI,B2,.36,'Auszug','glatt',I_,tief=.30,fuell='besteck',kh=.10)
s.r('messing',2,IZ0+.035,(IX0,IX1),(.84,.88),-1); s.r('schwarzmatt',2,IZ0+.05,(IX0+.03,IX1-.03),(0,.08),-1)
U_=rund(IX0,IX1,IZ0,IZ1,.36)[:24]; U_=[(IX1,IZ0)]+U_+[(IX0,IZ0)]; U_=[p for i,p in enumerate(U_) if i==0 or np.hypot(p[0]-U_[i-1][0],p[1]-U_[i-1][1])>1e-6]; pts=[V(*p) for p in U_]; ln=[np.linalg.norm(pts[i+1]-pts[i]) for i in range(len(pts)-1)]; ges=sum(ln); nL=int(ges/.040)
def bei(t):
    for i,l in enumerate(ln):
        if t<=l or i==len(ln)-1: d=(pts[i+1]-pts[i])/l; return pts[i]+d*t,d
        t-=l
for i in range(nL):
    w=ges/nL; a,da=bei(i*w); b,db=bei((i+.68)*w); c,dc=bei((i+1)*w-1e-6); aus=lambda d:V(d[1],-d[0])*(1 if V(d[1],-d[0])@(a-V(1.795,2.1))>0 else -1); na,nb=aus(da),aus(db); A,B_=a+na*.016,b+nb*.016; y=(.06,.88); z=lambda p,h:(p[0],h,p[1]); N3=lambda n:(n[0],0,n[1])
    s.q('lamelle',z(A,y[0]),z(B_,y[0]),z(B_,y[1]),z(A,y[1]),hin=N3(na),dreh=1,dicht=40); s.q('lamelle',z(a,y[0]),z(A,y[0]),z(A,y[1]),z(a,y[1]),hin=N3(-da),dreh=1,dicht=34); s.q('lamelle',z(b,y[0]),z(B_,y[0]),z(B_,y[1]),z(b,y[1]),hin=N3(db),dreh=1,dicht=34); s.q('schwarzmatt',z(b,0),z(c,0),z(c,.88),z(b,.88),hin=N3(nb),dicht=34); s.q('schwarzmatt',z(a,0),z(b,0),z(b,.06),z(a,.06),hin=N3(na),dicht=34)
s.kol(.86,2.73,0,.92,2.0,2.86)
kochfeld(s,1.40,2.20,2.06,2.56,.92); s.box('schwarz',(1.775,.925,2.08),(1.825,.9275,2.54),ohne='-y',dicht=60)
for x in(1.18,1.80,2.42): # Hocker
    z=3.06; s.dreh('furnier',(x,.62,z),[(0,0),(.165,0),(.175,.012),(.175,.026),(.165,.036),(0,.036)],n=36); s.schatten((x-.15,.62,z-.15),(x+.15,.655,z+.15),.5)
    for a in range(4): w=np.pi/4+a*np.pi/2; e=V(np.cos(w),0,np.sin(w)); s.rohr('schwarzmatt',[V(x,.62,z)+e*.12,V(x,0,z)+e*.19],.010,n=8)
    q=[V(x,.24,z)+V(np.cos(w),0,np.sin(w))*.163 for w in np.linspace(0,2*np.pi,25)]; s.rohr('messing',q,.006,n=8); s.kol(x-.17,x+.17,0,.66,z-.17,z+.17)
KU=lambda r:[(r*np.sin(a),-r*np.cos(a)) for a in np.linspace(0,np.pi,18)]
for x in(1.38,2.22): s.glatt('licht',(x,1.78,2.42),KU(.085)); s.dreh('messing',(x,1.855,2.42),[(0,.05),(.022,.05),(.03,.0),(0,0)][::-1]); s.rohr('schwarzmatt',[(x,1.90,2.42),(x,H,2.42)],.0022,n=6); s.dreh('messing',(x,H-.02,2.42),[(0,0),(.045,0),(.045,.02)])
SP=[(2.4,.95),(3.6,.95),(.9,1.2),(3.4,2.1)]; [s.dreh('spot',(x,H-.003,z),[(0,0),(.032,0)],n=20) or s.dreh('weiss',(x,H-.004,z),[(.032,0),(.043,0),(.046,.004)],n=24) for x,z in SP]
# ---- Essbereich
s.raum='essen'; SE=[(.8,3.5),(3.4,3.5),(3.4,5.6),(.9,6.0)]; [s.dreh('spot',(x,H-.003,z),[(0,0),(.032,0)],n=20) or s.dreh('weiss',(x,H-.004,z),[(.032,0),(.043,0),(.046,.004)],n=24) for x,z in SE]
TM=(1.75,4.85); polyplatte(F_,kreis(*TM,.64),.725,.76,unten=1); polyplatte('teppich',kreis(*TM,1.22),0,.010,d=52,unten=0)
s.glatt(F_,(TM[0],.01,TM[1]),[(.0,0),(.30,0),(.30,.025),(.15,.07),(.085,.20),(.08,.45),(.13,.68),(.20,.716)],n=36); s.schatten((TM[0]-.2,.01,TM[1]-.2),(TM[0]+.2,.06,TM[1]+.2)); s.schatten((TM[0]-.07,.06,TM[1]-.07),(TM[0]+.07,.72,TM[1]+.07)); s.kol(TM[0]-.52,TM[0]+.52,0,.76,TM[1]-.52,TM[1]+.52)
for d,(dx,dz) in enumerate(((0,.82),(-.82,0),(0,-.82),(.82,0))): tisch_stuhl(s,(TM[0]+dx,TM[1]+dz),[0,1,2,3][d],F_,'polster')
s.glatt('schwarzmatt',(TM[0],1.55,TM[1]),[(.27,0),(.262,.05),(.225,.12),(.15,.175),(.06,.20),(.03,.24),(0,.245)],n=44); s.glatt('messing',(TM[0],1.55,TM[1]),[(.266,.001),(.258,.05),(.22,.118),(.145,.171),(0,.195)][::-1],n=44); s.glatt('licht',(TM[0],1.64,TM[1]),KU(.055)); s.rohr('schwarzmatt',[(TM[0],1.79,TM[1]),(TM[0],H,TM[1])],.003,n=6); s.dreh('schwarzmatt',(TM[0],H-.025,TM[1]),[(0,0),(.055,0),(.055,.025)])
vase(TM[0]-.05,.76,TM[1]+.05,'ton',[(a*1.5,b*.9) for a,b in SCH],.05); pflanze(TM[0]+.2,.76,TM[1]-.12,.05,.09,50,9,'keramik',.04)
def vorhang(z0,z1,m,tiefe=.05,x=.09):
    n=int((z1-z0)/.05)//2*2; zz=np.linspace(z0,z1,n+1)
    for i in range(n): a,b=x+(tiefe if i%2 else 0),x+(0 if i%2 else tiefe); p=[(a,.015,zz[i]),(b,.015,zz[i+1]),(b,2.47,zz[i+1]),(a,2.47,zz[i])]; s.q(m,*p,hin=(1,0,0)); s.q(m,*p,hin=(-1,0,0))
vorhang(3.42,3.78,'vorhang_hell'); vorhang(5.82,6.25,'vorhang_hell'); s.box('weiss',(.05,2.47,3.35),(.18,H,6.35),ohne='+y')
s.box('weiss',(.03,.25,2.92),(.075,2.0,3.32)); [s.box('fuge',(.0755,.27,2.92+.066*i),(.0757,1.98,2.925+.066*i),ohne='-x,-y,+y,-z,+z') for i in range(1,6)]
# langes Sideboard, Fernseher, Regal
s.box(F_,(.12,.16,Z3-.42),(1.66,.62,Z3),ohne='+z'); [s.box(C,(.135+i*.507,.175,Z3-.436),(.135+i*.507+.500,.605,Z3-.42),ohne='+z') for i in range(3)]; s.box('schwarzmatt',(.20,0,Z3-.36),(1.58,.16,Z3-.05),ohne='-y,+y'); s.kol(.12,1.66,0,.62,6.17,Z3); s.box('screen',(.32,1.02,Z3-.05),(1.46,1.67,Z3-.015),ohne='+z')
vase(1.50,.62,Z3-.2,'keramik',VAS); 
for x in(3.14,4.12): s.box(F_,(x,0,Z3-.32),(x+.03,2.10,Z3),ohne='+z,-y',dreh=1)
for i,y in enumerate((.10,.50,.90,1.30,1.70,2.07)): s.box(F_,(3.17,y,Z3-.31),(4.12,y+.03,Z3),ohne='+z,-x,+x')
s.box(C,(3.172,.13,Z3-.315),(3.64,.50,Z3-.30),ohne='+z'); s.box(C,(3.65,.13,Z3-.315),(4.118,.50,Z3-.30),ohne='+z')
rg=np.random.default_rng(4); FB=['ton','fenchel','papier','front_c','polster','front_i','wandton']
for y,x,e in((.53,3.20,3.62),(.93,3.66,4.08),(1.33,3.20,3.55),(1.73,3.70,4.05)):
    while x<e: b=rg.uniform(.018,.042); h_=rg.uniform(.19,.29); s.box(FB[int(rg.integers(len(FB)))],(x,y,Z3-.24),(x+b-.002,y+h_,Z3-.04),ohne='+z,-y',dicht=40); x+=b
for a in((3.85,.53,'keramik',VAS),(3.36,.93,'ton',SCH),(3.85,1.33,'fenchel',VAS),(3.36,1.73,'keramik',KAN)): vase(a[0],a[1],Z3-.17,a[2],a[3],.12)
s.kol(3.14,4.15,0,2.1,6.28,Z3); pflanze(2.98+.02,0,3.0,.001,.001,0,1) if 0 else None
leiste(s,'weiss',[('x',0,(Z2,3.75),1),('x',0,(5.85,Z3),1),('x',W,(Z2,4.48),-1),('x',W,(5.52,Z3),-1),('z',Z3,(3.02,3.14),-1)])
s.raum='wohnen'; s.box(F_,(.45,.10,8.95),(3.4,.62,Z5),ohne='+z'); s.kol(.45,3.4,0,1,8.95,Z5); s.glatt('licht',(2.3,H,8.1),[(0,-.12),(.10,-.11),(.17,-.06),(.2,0)],n=30); leiste(s,'weiss',[('x',W,(Z4,Z5),-1)])
LA=[(x,H-.02,z,.03,1,2,0) for x,z in SP]+[(x,1.78,2.42,.09,.25,0,0) for x in(1.38,2.22)]+[(TM[0],1.62,TM[1],.05,1.6,1,1)]+[(x,H-.02,z,.03,.8,2,1) for x,z in SE]+[(2.3,2.36,8.1,.1,1,1,2)]+[(x,1.488,.04,.01,.5,2,3) for x in np.linspace(1.95,4.1,8)]
ORTE={'ueberblick':['Überblick',3.35,3.75,28,-.16,3.35,3.75],'herd':['Kochinsel',1.8,1.35,180,-.45,1.8,1.95],'spuele':['Spüle',3.1,1.35,-90,-.5,3.95,1.35],'hoch':['Schrankwand',1.25,1.72,14,-.05,.9,.3],'zeile':['Regal',2.9,1.5,0,-.05,2.9,.3],'essen':['Essplatz',3.3,5.9,52,-.2,1.75,4.45]}
STAT=[{'ort':'Überblick','y':0,'steh':[3.2,3.7],'blick':[1.9,1.1,.3],'auf':[]},{'ort':'Schrankwand','y':0,'steh':[1.25,1.6],'auf':['Kühlschrank','Vorratsauszug']},{'ort':'Regal','y':0,'steh':[2.9,1.5],'blick':[2.9,1.2,.1],'auf':['Auszug']},{'ort':'Spüle','y':0,'steh':[3.0,1.4],'blick':[4.0,.85,1.4],'auf':['Wasserhahn','Geschirrspüler']},{'ort':'Kochinsel','y':0,'steh':[1.8,1.2],'blick':[1.8,.85,2.3],'auf':['Kochfeld']},{'ort':'Essplatz','y':0,'steh':[3.3,5.6],'blick':[1.75,.9,4.6],'auf':[]}]
s.fertig('/home/claude/rundgang-3d/augustfehn/','vorschlag',PORT,LA,SONNE,{'schalter':[[W,1.08,4.34,'essen']],'orte':ORTE,'stationen':STAT},int(sys.argv[1]))
