from kern import *
W,H=4.25,2.50; Z1,Z2,Z3=2.55,2.80,6.60; T=.019
def griff(s,m,p,l,n,ab,tid,ref,L=.16): # Griffmuschel aus dem Plan: Platte mit schraeg zulaufender Lippe
    p,l,n,ab=[np.array(x,float) for x in(p,l,n,ab)]; a,b=L/2,L/2-.022; t=.024; k=dict(tid=tid,ref=ref,occ=0)
    A=[p-l*a,p+l*a,p+l*b+n*t,p-l*b+n*t]; s.q(m,*A,hin=-ab,**k); s.q(m,*[x+ab*.005 for x in A],hin=ab,**k)
    c=ab*.022; s.q(m,p-l*b+n*t,p+l*b+n*t,p+l*(b-.012)+n*t+c,p-l*(b-.012)+n*t+c,hin=n,**k); s.q(m,p-l*b+n*(t-.004),p+l*b+n*(t-.004),p+l*(b-.012)+n*(t-.004)+c,p-l*(b-.012)+n*(t-.004)+c,hin=-n,**k)
    for g in(-1,1): s.q(m,p+l*a*g,p+l*b*g+n*t,p+l*b*g+n*t+ab*.005,p+l*a*g+ab*.005,hin=l*g,**k)
def front(s,o,l,n,w,h,tid,stil,m,gm=None,go=None,gl=.16,hoch=0,mr=None,fug=.0015):
    # o = Ecke unten links auf der Korpusebene, stil glatt | rahmen | beide
    o,l,n=[np.array(x,float) for x in(o,l,n)]; o=o+l*fug+Y*fug; w-=2*fug; h-=2*fug; X=lambda a,b,t=T: o+l*a+Y*b+n*t; k=dict(tid=tid); d=70
    ref=None
    if stil in('rahmen','beide') and min(w,h)>.17:
        mm=mr or m; r=min(.082,.27*min(w,h)); bv,ti=.010,.006; g=[]
        for a0,a1,b0,b1 in((0,w,0,r),(0,w,h-r,h),(0,r,r,h-r),(w-r,w,r,h-r)): g.append(s.q(mm,X(a0,b0),X(a1,b0),X(a1,b1),X(a0,b1),hin=n,dicht=d,dreh=1 if hoch else 0,**k))
        q=r+bv; I=[(r,r),(w-r,r),(w-r,h-r),(r,h-r)]; J=[(q,q),(w-q,q),(w-q,h-q),(q,h-q)]
        for i in range(4): z=(i+1)%4; s.q(mm,X(*I[i]),X(*I[z]),X(*J[z],T-ti),X(*J[i],T-ti),hin=n,dicht=d,**k)
        s.q(mm,X(q,q,T-ti),X(w-q,q,T-ti),X(w-q,h-q,T-ti),X(q,h-q,T-ti),hin=n,dicht=d,dreh=1 if hoch else 0,**k); ref=g[1]
    if ref is None or stil=='beide':
        e=s.q(m,X(0,0),X(w,0),X(w,h),X(0,h),hin=n,dicht=d,dreh=1 if hoch else 0,occ=0 if ref is not None else 1,**k); ref=ref if ref is not None else e
    mk=m if stil!='beide' else m+'_k'
    for a,b,c,e,hn in((X(0,0,0),X(w,0,0),X(w,0),X(0,0),-Y),(X(0,h,0),X(w,h,0),X(w,h),X(0,h),Y),(X(0,0,0),X(0,h,0),X(0,h),X(0,0),-l),(X(w,0,0),X(w,h,0),X(w,h),X(w,0),l),(X(0,0,0),X(w,0,0),X(w,h,0),X(0,h,0),-n)): s.q(mk,a,b,c,e,hin=hn,ref=ref,occ=0,**k)
    e=.0028; i_=.0012; tf=T-.0035
    for a0,a1,b0,b1 in((-e,w+e,-e,i_),(-e,w+e,h-i_,h+e),(-e,i_,i_,h-i_),(w-i_,w+e,i_,h-i_)): s.q('fuge',X(a0,b0,tf),X(a1,b0,tf),X(a1,b1,tf),X(a0,b1,tf),hin=n,ref=ref,occ=0,**k)
    if gm and len(go)==2: a,b=go; ob=b=='oben'; griff(s,gm,X(a*w,h-.012 if ob else .012),l,n,-Y if ob else Y,tid,ref,gl)
    if gm and len(go)==3: griff(s,gm,X(.012 if go[0]<.5 else w-.012,go[1]*h),Y,n,l if go[0]<.5 else -l,tid,ref,gl)
    return ref
def kippsinn(ax,ab,n): return 1 if np.cross(ax,ab)@n>0 else -1
def tuer(s,o,l,n,w,h,anschlag,name,stil,m,winkel=100,**k):
    o,l,n=[np.array(x,float) for x in(o,l,n)]; li=anschlag=='l'; p=o+(0 if li else l*w); d=l if li else -l
    t=s.teil(name,'tuer',p,achse='y',winkel=winkel*kippsinn(Y,d,n)); front(s,o,l,n,w,h,t,stil,m,**k); return t
def klappe(s,o,l,n,w,h,name,stil,m,winkel=85,**k):
    o,l,n=[np.array(x,float) for x in(o,l,n)]; a='x' if abs(l[0])>.5 else 'z'; ax=V(1,0,0) if a=='x' else V(0,0,1); t=s.teil(name,'tuer',o,achse=a,winkel=winkel*kippsinn(ax,Y,n))
    if stil: front(s,o,l,n,w,h,t,stil,m,**k)
    return t
def ibox(s,m,p0,l,n,w,h,tief,tid,ohne_oben=1): # offener Kasten hinter der Front, innen und aussen
    p0,l,n=[np.array(x,float) for x in(p0,l,n)]; X=lambda a,b,c: p0+l*a+Y*b-n*c; k=dict(tid=tid,art='innen')
    for sg in(1,-1):
        s.q(m,X(0,0,0),X(w,0,0),X(w,0,tief),X(0,0,tief),hin=Y*sg,**k); s.q(m,X(0,0,0),X(0,0,tief),X(0,h,tief),X(0,h,0),hin=l*sg,**k); s.q(m,X(w,0,0),X(w,0,tief),X(w,h,tief),X(w,h,0),hin=-l*sg,**k); s.q(m,X(0,0,tief),X(w,0,tief),X(w,h,tief),X(0,h,tief),hin=n*sg,**k)
def inhalt(s,p0,l,n,w,h,tief,tid,art):
    rg=np.random.default_rng(int(abs(p0[0]*100+p0[1]*1000+p0[2]*77))%9999); p0,l,n=[np.array(x,float) for x in(p0,l,n)]; X=lambda a,c:p0+l*a-n*c+Y*.004
    if art=='besteck':
        for i in range(int((w-.04)/.085)): s.dreh('innen',X(.05+i*.085,tief*.5),[(.032,0),(.034,.02),(0,.02)],n=4,art='innen',tid=tid); s.rohr('metall',[X(.05+i*.085,tief*.25)+Y*.03,X(.05+i*.085,tief*.75)+Y*.03],.006,n=6,art='innen',tid=tid)
    elif art=='teller':
        a=.13
        while a<w-.1: s.glatt('keramik',X(a,tief*.45),[(0,0),(.07,0),(.115,.05+.02*rg.random()),(.112,.055),(.0,.05)],n=22,art='innen',tid=tid); a+=.255
    elif art=='toepfe':
        a=.15
        while a<w-.1: r=.09+.03*rg.random(); hh=min(h*.95,.09+.05*rg.random()); s.dreh('stahl',X(a,tief*.5),[(0,0),(r,0),(r,hh),(r+.006,hh),(r-.004,hh-.004),(r-.004,.004),(0,.004)],n=22,art='innen',tid=tid); a+=.27
    elif art=='vorrat':
        a=.06
        while a<w-.04:
            for c in(.12,.27,.42):
                if c<tief-.05: s.dreh(['glaeser','keramik','ton','papier'][int(rg.integers(4))],X(a,c),[(0,0),(.036,0),(.036,.13),(.03,.15),(0,.15)],n=12,art='innen',tid=tid)
            a+=.095
def schub(s,o,l,n,w,h,name,stil,m,tief=.50,fuell='teller',kh=None,**k):
    o,l,n=[np.array(x,float) for x in(o,l,n)]; t=s.teil(name,'schub',o,weg=[round(float(x),4) for x in n*(tief-.06)]); front(s,o,l,n,w,h,t,stil,m,**k)
    kh=kh or max(.06,h-.07); p=o+l*.022+Y*.022-n*.001; ibox(s,'kasten',p,l,n,w-.044,min(kh,.20),tief-.02,t)
    if fuell: inhalt(s,p,l,n,w-.044,min(kh,.2),tief-.02,t,fuell)
    return t
def korpus(s,lo,hi,zu,m,ohne='',boeden=(),m2=None): # zu = offene Seite, z.B. '+z'
    s.box(m,lo,hi,ohne=zu+','+ohne); a=.016; lo2=[v+a for v in lo]; hi2=[v-a for v in hi]; i='xyz'.index(zu[1])
    if zu[0]=='+': hi2[i]=hi[i]-.001
    else: lo2[i]=lo[i]+.001
    n0=len(s.F); s.box('innen',lo2,hi2,ohne=zu,art='innen',occ=0)
    for q in s.F[n0:]: q['P']=[q['P'][k] for k in(0,3,2,1)]; q['n']=-q['n']; q['dreh']=1-q['dreh']
    c=hi2[i] if zu[0]=='+' else lo2[i]; o=[k for k in range(3) if k!=i]; vz=1 if zu[0]=='+' else -1; e=dict(art='innen',occ=0)
    b=[(lo[0],hi[0]),(lo[1],hi[1]),(lo[2],hi[2])]
    def rnd(x0,x1,y0,y1): s.r('innen',i,c,(x0,x1),(y0,y1),vz,**e)
    h=b[2] if i==0 else b[0]; rnd(h[0],h[0]+a,*b[1]); rnd(h[1]-a,h[1],*b[1]); rnd(*h,b[1][0],b[1][0]+a); rnd(*h,b[1][1]-a,b[1][1])
    for y in boeden: l3=list(lo2);h3=list(hi2); l3[1]=y;h3[1]=y+a; (h3 if vz>0 else l3).__setitem__(i,c-.02*vz); s.box('innen',l3,h3,art='innen',occ=0)
def platte(s,m,lo,hi,dreh=0,ohne='',tid=0,d=72):
    s.box(m,lo,hi,ohne=ohne,dreh=dreh,dicht=d,tid=tid)
def kochfeld(s,x0,x1,z0,z1,y):
    t=s.teil('Kochfeld','an',((x0+x1)/2,y,(z0+z1)/2)); e=s.box('schwarzglas',(x0,y,z0),(x1,y+.005,z1),ohne='-y',tid=t)[-2]
    c=(x0+x1)/2; b=(x1-x0)
    for a,g,r in((-.27,.28,.105),(-.27,-.25,.08),(.27,.28,.08),(.27,-.25,.105)):
        p=(c+a*b,y+.0056,(z0+z1)/2+g*(z1-z0)); s.dreh('markierung',p,[(r+.002,0),(r-.001,0)][::-1],n=40,art='egM',tid=t,ref=e); s.dreh('glut',(p[0],p[1]+.0004,p[2]),[(0,0),(r-.004,0)],n=36,art='innen',tid=t)
def hahn(s,p,aus,m,raum='kueche',hoch=.30,weit=.20): # p Fuss, aus = Richtung des Auslaufs
    p=np.array(p,float); aus=np.array(aus,float); t=s.teil('Wasserhahn','an',p); q=np.cross(Y,aus); k=dict(art='mod',tid=0)
    e=s.r(m,1,p[1]+.004,(p[0]-.026,p[0]+.026),(p[2]-.026,p[2]+.026),1,tid=t); K=dict(art='egM',tid=t,ref=e)
    s.dreh(m,p,[(.027,0),(.027,.012),(.021,.014),(.021,.075),(0,.075)],**K)
    r=.055; B=[p+Y*.05,p+Y*(hoch-r)]+[p+Y*(hoch-r+r*np.sin(a))+aus*(r-r*np.cos(a)) for a in np.linspace(.15,np.pi/2,8)]+[p+Y*hoch+aus*weit]; s.rohr(m,B,.0125,**K); s.rohr(m,[p+Y*(hoch+.004)+aus*(weit-.012),p+Y*(hoch-.035)+aus*(weit-.012)],.014,**K); s.rohr(m,[p+Y*.05+q*.02,p+Y*.058+q*.085],.007,**K)
    s.rohr('wasser',[p+Y*(hoch-.036)+aus*(weit-.012),p-Y*.15+aus*(weit-.012)],.006,n=10,art='innen',tid=t)
def becken(s,m,x0,x1,z0,z1,y,tief=.19,rand=.012): # nur das Innere und der Rand
    a=rand
    for l,h in(((x0,z0),(x1,z0+a)),((x0,z1-a),(x1,z1)),((x0,z0+a),(x0+a,z1-a)),((x1-a,z0+a),(x1,z1-a))): s.r(m,1,y+.003,(l[0],h[0]),(l[1],h[1]),1,dicht=80)
    for ax,c,q,v in((0,x0+a,(z0+a,z1-a),1),(0,x1-a,(z0+a,z1-a),-1),(2,z0+a,(x0+a,x1-a),1),(2,z1-a,(x0+a,x1-a),-1)): s.r(m,ax,c,q,(y-tief,y+.003),v,dicht=80)
    s.r(m,1,y-tief,(x0+a,x1-a),(z0+a,z1-a),1,dicht=80); s.dreh('stahl',((x0+x1)/2,y-tief+.002,(z0+z1)/2),[(0,.002),(.036,.002),(.04,0)])
def mitloch(s,m,y0,y1,x0,x1,z0,z1,l,dreh=1,aussen='-x,+x,-z,+z',d=72): # Arbeitsplatte mit Ausschnitt fuers Becken
    s.wand(m,1,y1,(x0,x1),(z0,z1),1,loch=[((l[0],l[1]),(l[2],l[3]))],dreh=dreh,dicht=d); s.r(m,1,y0,(x0,x1),(z0,z1),-1,dreh=dreh)
    if '-x' in aussen: s.r(m,0,x0,(z0,z1),(y0,y1),-1,dicht=d)
    if '+x' in aussen: s.r(m,0,x1,(z0,z1),(y0,y1),1,dicht=d)
    if '-z' in aussen: s.r(m,2,z0,(x0,x1),(y0,y1),-1,dicht=d)
    if '+z' in aussen: s.r(m,2,z1,(x0,x1),(y0,y1),1,dicht=d)
def backofen(s,o,w,h): # Front +z
    x,y,z=o; N=(0,0,1); s.box('schwarz',(x+.02,y+.02,z-.50),(x+w-.02,y+h-.02,z-.03),ohne='+z',art='innen',occ=0)
    n0=len(s.F); s.box('ofen_innen',(x+.04,y+.03,z-.48),(x+w-.04,y+h-.13,z-.002),ohne='+z',art='innen',occ=0)
    for q in s.F[n0:]: q['P']=[q['P'][k] for k in(0,3,2,1)]; q['n']=-q['n']
    for hh in(.14,.27): s.box('metall',(x+.05,y+hh,z-.46),(x+w-.05,y+hh+.006,z-.03),art='innen',occ=0)
    s.box('schwarzglas',(x+.003,y+h-.115,z-.02),(x+w-.003,y+h-.003,z+.022),ohne='-z',dicht=80); s.r('anzeige',2,z+.0226,(x+w/2-.055,x+w/2+.055),(y+h-.072,y+h-.042),1,dicht=60)
    t=klappe(s,(x+.003,y+.003,z),(1,0,0),N,w-.006,h-.122,'Backofentür',None,None,winkel=88); e=s.box('schwarzglas',(x+.003,y+.003,z),(x+w-.003,y+h-.119,z+.022),tid=t,dicht=80); g=y+h-.160; s.rohr('stahl',[(x+.05,g,z+.052),(x+w-.05,g,z+.052)],.009,art='egM',tid=t,ref=e[-1])
    for a in(x+.07,x+w-.07): s.rohr('stahl',[(a,g,z+.02),(a,g,z+.052)],.007,art='egM',tid=t,ref=e[-1])
# ---------- Raumhuelle, fuer beide Fassungen gleich gross
FK=((.85,2.10),(.95,2.15)); FT=((3.75,5.85),(0,2.15)); TW=((4.55,5.45),(0,2.05)); DF=((1.75,2.95),(0,2.08)); FW=((1.3,3.3),(.9,2.1)); XL=.3; Z4,Z5=6.80,9.40
def fensterrahmen(s,x,z0,z1,y0,y1,teilung,tuer=0,raum='kueche'):
    a=.07; b=.05; xa,xb=x-.13,x-.06; m='weiss'; g=[z0]+[z0+(z1-z0)*(i+1)/teilung for i in range(teilung)]
    s.box(m,(xa,y0,z0),(xb,y0+a,z1)); s.box(m,(xa,y1-a,z0),(xb,y1,z1))
    for i,z in enumerate(g): w0=z if i==0 else z-a if i==teilung else z-a*.7; s.box(m,(xa,y0+a,w0),(xb,y1-a,w0+(a if i in(0,teilung) else a*1.4)))
    s.r('glas',0,x-.095,(z0,z1),(y0,y1),1,art='glas',occ=0)
    for i in range(teilung): zz=g[i]+.055; s.rohr('metall',[(xb+.0,(y0+y1)/2-.02 if not tuer else 1.05,zz),(xb+.035,(y0+y1)/2-.02 if not tuer else 1.05,zz)],.008); s.rohr('metall',[(xb+.035,(y0+y1)/2-.02 if not tuer else 1.05,zz),(xb+.035,(y0+y1)/2-.13 if not tuer else .94,zz)],.009)
def laibung(s,m,z,y,unten=1,t=.24):
    s.r(m,2,z[0],(-t,0),y,1); s.r(m,2,z[1],(-t,0),y,-1); s.r(m,1,y[1],(-t,0),z,-1)
    if unten: s.r('weiss' if y[0]>.1 else 'stein',1,y[0],(-t,.0),z,1)
def huelle(s,m):
    s.raum='kueche'
    s.r(m['bodenK'],1,0,(0,W),(0,Z2),1,dicht=60); s.r(m['deckeK'],1,H,(0,W),(0,Z1),-1); s.r(m['wandK'],2,0,(0,W),(0,H),1); s.wand(m['wandK'],0,0,(0,Z1),(0,H),1,loch=[FK]); s.r(m['wandK'],0,W,(0,Z1),(0,H),-1)
    laibung(s,m['wandK'],*FK); s.box('weiss',(0,FK[1][0]-.03,FK[0][0]-.04),(.05,FK[1][0],FK[0][1]+.04),ohne='-x'); fensterrahmen(s,0,*FK[0],*FK[1],1)
    b=m['balken']; s.r(b,1,2.26,(0,W),(Z1,Z2),-1); s.r(b,2,Z1,(0,W),(2.26,H),-1); s.r(b,2,Z2,(0,W),(2.26,H),1)
    for x,v in((.20,1),(W-.14,-1)):
        a=(0,x) if v>0 else (x,W); s.r(b,0,x,(Z1,Z2),(0,2.26),v); s.r(b,2,Z1,a,(0,2.26),-1); s.r(b,2,Z2,a,(0,2.26),1); s.kol(*a,0,H,Z1,Z2)
    s.raum='essen'
    s.r(m['bodenE'],1,0,(0,W),(Z2,Z3+.1),1,dicht=60); s.r(m['deckeE'],1,H,(0,W),(Z2,Z3),-1); s.wand(m['wandE'],0,0,(Z2,Z3),(0,H),1,loch=[FT]); s.wand(m['wandE'],0,W,(Z2,Z3),(0,H),-1); s.wand(m['wandR'],2,Z3,(0,W),(0,H),-1,loch=[DF])
    laibung(s,m['wandE'],*FT); fensterrahmen(s,0,*FT[0],*FT[1],2,1)
    # Durchgang mit Holzrahmen
    r=m['rahmen']
    for x,v in((DF[0][0],1),(DF[0][1],-1)): s.r(r,0,x,(Z3,Z4),(0,2.08),v,dreh=1); a=(x-.07*v,x) if v>0 else (x,x+.07); s.box(r,(min(a),0,Z3-.018),(max(a),2.15,Z3),ohne='+z,-y',dreh=1)
    s.r(r,1,2.08,DF[0],(Z3,Z4),-1); s.box(r,(DF[0][0],2.08,Z3-.018),(DF[0][1],2.15,Z3),ohne='+z,-x,+x')
    # Zimmertuer rechts, geschlossen
    t=m['tuer']; z0,z1=TW[0]; s.box(t,(W-.022,0,z0-.07),(W,2.12,z0),ohne='+x,-y',dreh=1); s.box(t,(W-.022,0,z1),(W,2.12,z1+.07),ohne='+x,-y',dreh=1); s.box(t,(W-.022,2.05,z0),(W,2.12,z1),ohne='+x,-z,+z'); x=W-.012
    for a,c in(((z0,z0+.17),(0,2.05)),((z1-.17,z1),(0,2.05)),((z0+.17,z1-.17),(0,.34)),((z0+.17,z1-.17),(1.90,2.05))): s.r(t,0,x,a,c,-1,dreh=1)
    s.r('tuerglas',0,x+.006,(z0+.17,z1-.17),(.34,1.90),-1); s.rohr('metall',[(x,1.04,z0+.08),(x-.05,1.04,z0+.08)],.009); s.rohr('metall',[(x-.05,1.04,z0+.075),(x-.05,1.04,z0+.20)],.0095)
    s.box('schalter',(W-.010,1.04,4.30),(W,1.12,4.38),ohne='+x'); 
    s.raum='wohnen'
    s.r(m['bodenE'],1,0,(XL,W),(Z3+.1,Z5),1); s.r('decke',1,H,(XL,W),(Z4,Z5),-1); s.wand(m['wandE'],2,Z4,(XL,W),(0,H),1,loch=[DF]); s.r(m['wandE'],0,XL,(Z4,Z5),(0,H),1); s.r(m['wandE'],0,W,(Z4,Z5),(0,H),-1); s.wand(m['wandE'],2,Z5,(XL,W),(0,H),-1,loch=[FW])
    (x0,x1),(y0,y1)=FW; w=m['wandE']; s.r(w,0,x0,(Z5,Z5+.24),FW[1],1); s.r(w,0,x1,(Z5,Z5+.24),FW[1],-1); s.r(w,1,y1,FW[0],(Z5,Z5+.24),-1); s.r('weiss',1,y0,FW[0],(Z5,Z5+.24),1)
    for a in((x0,x0+.07),((x0+x1)/2-.05,(x0+x1)/2+.05),(x1-.07,x1)): s.box('weiss',(a[0],y0,Z5+.06),(a[1],y1,Z5+.12))
    for a in((y0,y0+.07),(y1-.07,y1)): s.box('weiss',(x0,a[0],Z5+.06),(x1,a[1],Z5+.12))
    s.r('glas',2,Z5+.09,FW[0],FW[1],-1,art='glas',occ=0)
    # Waende fuer die Kollision
    for k in((-.2,0,0,H,-.2,Z3+.2),(W,W+.2,0,H,-.2,Z5+.2),(-.2,W+.2,0,H,-.2,0),(0,DF[0][0],0,H,Z3,Z4),(DF[0][1],W,0,H,Z3,Z4),(XL-.2,XL,0,H,Z4,Z5+.2),(0,W,0,H,Z5,Z5+.2)): s.kol(*k)
    # draussen
    s.raum='essen'; k=dict(art='ext',occ=0)
    s.r('terrasse',1,-.06,(-3.2,-.05),(1.9,7.4),1,**k); s.r('rasen',1,-.10,(-26,-.05),(-22,30),1,**k); s.r('rasen',1,-.10,(-.05,14),(Z5+.25,30),1,**k); s.box('hecke',(-11.5,-.1,-14),(-10.6,1.75,22),ohne='-y',**k); s.box('zaun_h',(-10.6,-.1,-5.2),(-.6,1.75,-5.1),ohne='-y',**k); s.box('hecke',(-6,-.1,15),(12,1.8,16),ohne='-y',**k)
def leiste(s,m,strecken):
    for ax,c,a,vz in strecken: lo=[0,0,0];hi=[0,.06,0]; o='xyz'.index(ax); e=2-o; lo[o]=min(c,c+vz*.013);hi[o]=max(c,c+vz*.013); lo[e],hi[e]=a; s.box(m,lo,hi,ohne='-y,'+('-' if vz>0 else '+')+ax)
PORT=[(-.232,FK[1][0],FK[0][0],0,FK[1][1]-FK[1][0],0,0,0,FK[0][1]-FK[0][0]),(-.232,.02,FT[0][0],0,2.1,0,0,0,FT[0][1]-FT[0][0]),(FW[0][0],FW[1][0],Z5+.232,FW[0][1]-FW[0][0],0,0,0,FW[1][1]-FW[1][0],0)]
SONNE=((-.74,.55,.30),2.6)
def tisch_stuhl(s,p,gier,holz,pol): # einfacher Stuhl aus Kaesten, gedreht in 90 Grad Schritten
    x,z=p; c,sn=[(1,0),(0,1),(-1,0),(0,-1)][gier]; 
    def b(m,lo,hi,**k):
        P=[(lo[0],lo[2]),(hi[0],hi[2])]; Q=[(x+a*c-b_*sn,z+a*sn+b_*c) for a,b_ in P]; s.box(m,(min(Q[0][0],Q[1][0]),lo[1],min(Q[0][1],Q[1][1])),(max(Q[0][0],Q[1][0]),hi[1],max(Q[0][1],Q[1][1])),**k)
    for a in(-.21,.175):
        b(holz,(a,0,-.21),(a+.035,.44,-.175),ohne='-y,+y',dreh=1); b(holz,(a,0,.18),(a+.035,.88,.215),ohne='-y',dreh=1)
    b(pol,(-.22,.44,-.22),(.22,.49,.215)); b(pol,(-.175,.62,.185),(.175,.86,.210)); b(holz,(-.175,.40,-.21),(.175,.44,-.19)); q=[x-.25,x+.25,z-.25,z+.25]; s.kol(q[0],q[1],0,.8,q[2],q[3])

def rundplatte(s,m,x0,x1,z0,z1,y0,y1,rad,d=80,f_=.007): # Arbeitsplatte mit runden Ecken (rad: x0z0,x1z0,x1z1,x0z1) und gebrochener Kante, freie Kanten rundum
    def um(i):
        p=[]
        for (cx,cz,sx,sz,a0),r in zip(((x0,z0,1,1,np.pi),(x1,z0,-1,1,1.5*np.pi),(x1,z1,-1,-1,0),(x0,z1,1,-1,.5*np.pi)),rad):
            if r<=0: p.append((cx+sx*i*(cx!=0),cz+sz*i)); continue
            for t in np.linspace(0,np.pi/2,9): p.append((cx+sx*r+(r-i)*np.cos(a0+t),cz+sz*r+(r-i)*np.sin(a0+t)))
        return p
    A,B=um(0),um(f_); q=[((x-x0)/(x1-x0),(z-z0)/(z1-z0)) for x,z in B][::-1]; S=lambda y:[(x0,y,z0),(x1,y,z0),(x1,y,z1),(x0,y,z1)]
    fl=sum(q[i][0]*q[(i+1)%len(q)][1]-q[(i+1)%len(q)][0]*q[i][1] for i in range(len(q))); q=q if fl>0 else q[::-1]
    s.q(m,*S(y1),hin=(0,1,0),poly=q,dicht=d); s.q(m,*S(y0),hin=(0,-1,0),poly=q)
    mx,mz=(x0+x1)/2,(z0+z1)/2
    for i in range(len(A)):
        k=(i+1)%len(A); a,b=V(*A[i]),V(*A[k]); c,e=V(*B[i]),V(*B[k]); t=b-a
        if np.linalg.norm(t)<1e-6: continue
        n=V(t[1],0,-t[0]); n=n if n[0]*(a[0]-mx)+n[2]*(a[1]-mz)>0 else -n; n/=np.linalg.norm(n); g=lambda p,y:(p[0],y,p[1])
        s.q(m,g(a,y0),g(b,y0),g(b,y1-f_),g(a,y1-f_),hin=n,dicht=d); s.q(m,g(a,y1-f_),g(b,y1-f_),g(e,y1),g(c,y1),hin=n+Y,dicht=d)
def maschine(s,z0,y,x0=3.75): # Kaffeevollautomat, Front nach -x, freie Gestaltung ohne Marke
    t=s.teil('Kaffeemaschine','an',(x0,y,z0+.14)); z1=z0+.28; k=dict(tid=t,dicht=110); zm=(z0+z1)/2
    s.box('schwarzmatt',(x0+.13,y,z0),(x0+.45,y+.345,z1),ohne='-y,+y,-x',**k); s.box('silber',(x0+.05,y+.345,z0-.002),(x0+.45,y+.362,z1+.002),**k)
    s.box('silber',(x0,y,z0+.004),(x0+.14,y+.045,z1-.004),ohne='-y,+x',**k); s.box('schwarzmatt',(x0+.012,y+.045,z0+.02),(x0+.125,y+.049,z1-.02),ohne='-y',**k)
    for i in range(9): zz=z0+.034+i*.0265; s.box('schwarz',(x0+.016,y+.049,zz),(x0+.121,y+.0515,zz+.009),ohne='-y',tid=t)
    s.r('silber',0,x0+.13,(z0+.004,z1-.004),(y+.045,y+.205),-1,**k); s.box('silber',(x0+.05,y+.205,z0),(x0+.45,y+.248,z1),ohne='+y,+x',**k); sg=s.box('schwarzglas',(x0+.047,y+.248,z0),(x0+.45,y+.345,z1),ohne='+x,-y',**k)[0]
    s.r('anzeige',0,x0+.0465,(zm-.045,zm+.045),(y+.262,y+.290),-1,tid=t,occ=0)
    for i in range(7): s.r('markierung',0,x0+.0465,(z0+.028+i*.034,z0+.046+i*.034),(y+.306,y+.324),-1,tid=t,occ=0)
    s.box('silber',(x0+.028,y+.150,zm-.058),(x0+.13,y+.235,zm+.058),ohne='+x',**k); K=dict(art='egM',tid=t,ref=sg); xs=x0+.066
    for a in(-.040,.040): s.dreh('schwarz',(xs,y+.128,zm+a),[(0,0),(.009,0),(.011,.024)],n=16,**K); s.rohr('kaffee',[(xs,y+.129,zm+a),(xs,y+.080,zm+a)],.0022,n=8,art='innen',tid=t)
    for a in(-.040,.040):
        s.dreh('tassenglas',(xs,y+.0516,zm+a),[(0,.001),(.024,.001),(.031,.066),(.029,.066),(.0225,.006)],n=24,**K); s.dreh('kaffee',(xs,y+.0516,zm+a),[(0,.006),(.0225,.006),(.026,.034),(0,.034)],n=24,art='innen',tid=t)
    c=(x0+.27,y+.362,zm); s.glatt('schwarzglas',c,[(.098,0),(.102,.008),(.098,.020),(.09,.022)],n=36,**K); s.glatt('glaeser',c,[(.09,.021),(.072,.038),(.035,.045),(0,.046)],n=36,**K); s.glatt('silber',(c[0],c[1]+.045,c[2]),[(.017,0),(.017,.008),(.010,.014),(0,.015)],n=20,**K)
    b=(x0+.10,y,z1+.075); s.dreh('silber',b,[(0,0),(.047,0),(.047,.135),(0,.135)],n=32,**K); s.dreh('schwarzmatt',b,[(.049,.135),(.049,.165),(.045,.172),(0,.172)],n=32,**K)
    W=[V(x0+.045,y+.192,zm+.058),V(x0+.045,y+.195,zm+.09),V(x0+.05,y+.222,zm+.135),V(x0+.075,y+.225,zm+.185),V(x0+.095,y+.205,zm+.212),V(b[0],y+.172,b[2])]
    q=[]
    for i in range(len(W)-1):
        p0,p1,p2,p3=W[max(i-1,0)],W[i],W[i+1],W[min(i+2,len(W)-1)]
        for u in np.linspace(0,1,7)[:-1]: q.append(.5*((2*p1)+(p2-p0)*u+(2*p0-5*p1+4*p2-p3)*u*u+(3*p1-p0-3*p2+p3)*u**3))
    s.rohr('schwarz',q+[W[-1]],.0035,n=10,**K); s.schatten((b[0]-.035,y,b[2]-.035),(b[0]+.035,y+.16,b[2]+.035)); return t
def handtuchhalter(s,x,z0,z1,y): # Stange an der Stirnseite der Insel, Handtuch darueber
    m='griff'
    for z in(z0+.02,z1-.02): s.dreh(m,(x,y,z),[(0,0)]*2) if 0 else None; s.rohr(m,[(x,y,z),(x+.052,y,z)],.007); s.rohr(m,[(x,y,z),(x+.004,y,z)],.019,n=22)
    xs=x+.052; s.rohr(m,[(xs,y,z0),(xs,y,z1)],.0075)
    a,b=z0+.07,z0+.33; r=.0115; pr=[(-r,-.40),(-r-.002,-.20),(-r,0)]+[(-r*np.cos(w),r*np.sin(w)) for w in np.linspace(.3,np.pi-.3,7)]+[(r,0),(r+.004,-.22),(r+.002,-.46)]
    for (p,q),(u,v) in zip(pr[:-1],pr[1:]):
        L=V(u-p,v-q); n=V(-L[1],L[0],0); n/=np.linalg.norm(n); P=[(xs+p,y+q,a),(xs+p,y+q,b),(xs+u,y+v,b),(xs+u,y+v,a)]; s.q('handtuch',*P,hin=n,dicht=70); s.q('handtuch',*[(c-n[0]*.003,d-n[1]*.003,e) for c,d,e in P],hin=-n,dicht=40)
    for h in(-.415,-.40): s.q('fenchel',(xs+r+.0035,y+h,a),(xs+r+.0035,y+h,b),(xs+r+.0037,y+h+.008,b),(xs+r+.0037,y+h+.008,a),hin=(1,0,0),occ=0)
