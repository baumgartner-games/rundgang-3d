import cv2,numpy as np
U='/mnt/user-data/uploads/'; O='/home/claude/rundgang-3d/augustfehn/tex/'; rng=np.random.default_rng(7); f=np.float32
def sp(n,a,q=84): cv2.imwrite(O+n+'.jpg',np.clip(a,0,255).astype(np.uint8),[1,q])
def ziel(a,rgb,kontrast=1.):
    a=a.astype(f); m=a.reshape(-1,3).mean(0); return (a/m-1)*kontrast*np.array(rgb[::-1],f)+np.array(rgb[::-1],f)
def flach(a,s):
    a=a.astype(f); k=cv2.resize(a,None,fx=.125,fy=.125,interpolation=cv2.INTER_AREA); g=cv2.GaussianBlur(k,(0,0),s/8); return a/cv2.resize(g,(a.shape[1],a.shape[0]))*a.reshape(-1,3).mean(0)
def peri(h,w,sx,sy,seed):  # weiches periodisches Rauschen
    r=np.random.default_rng(seed).normal(size=(h,w)).astype(f); F=np.fft.rfft2(r); fy=np.fft.fftfreq(h)[:,None]; fx=np.fft.rfftfreq(w)[None]; F*=np.exp(-2*np.pi**2*((fx*sx)**2+(fy*sy)**2)); r=np.fft.irfft2(F,(h,w)).astype(f); return r/r.std()
# ---- Boden aus dem Musterfoto
b=flach(cv2.imread(U+'7f91bb03-image.jpg'),170)
Q=[[(80,452),(1798,529),(1808,733),(48,653)],[(2,88),(1505,132),(1509,312),(2,249)],[(2,878),(1832,964),(1844,1192),(2,1108)],[(694,688),(2012,748),(2012,962),(676,901)],[(906,293),(2012,428),(2012,526),(894,484)],[(949,1156),(2012,1207),(2012,1447),(937,1401)]]
Q[4]=[(906,293),(2012,350),(2012,526),(894,484)]
PH,PW=122,1022
P=[cv2.warpPerspective(b,cv2.getPerspectiveTransform(np.array(q,f),np.array([(0,0),(PW,0),(PW,PH),(0,PH)],f)),(PW,PH),flags=cv2.INTER_AREA) for q in Q]
P=[p/p.reshape(-1,3).mean(0)*b.reshape(-1,3).mean(0) for p in P]
B=np.zeros((8*(PH+1),2*(PW+2),3),f); alle=[(i,k) for i in range(6) for k in range(4)]; ordn=[(0,0),(2,2),(1,1),(3,0),(2,1),(0,3),(5,2),(1,0),(3,3),(4,0),(0,2),(2,3),(1,2),(5,1),(3,2),(2,0)]
fuge=np.array([42,50,58],f)*.9
for r in range(8):
    z=np.zeros((PH+1,B.shape[1],3),f)+fuge
    for s in range(2):
        i,k=ordn[r*2+s]; p=P[i]; p=p[::-1] if k&1 else p; p=p[:,::-1] if k&2 else p; z[:PH,s*(PW+2):s*(PW+2)+PW]=p*(1+rng.uniform(-.07,.07))
    B[r*(PH+1):(r+1)*(PH+1)]=np.roll(z,[0,700,1250,330,980,1600,520,1130][r],1)
boden=ziel(B,(181,157,128),.82); sp('boden_eiche',boden,86); print('boden',B.shape)
g=B.mean(2,keepdims=True); d=ziel(np.repeat(g,3,2),(112,104,97),1.25); sp('boden_grau',d[:, :],80)
# ---- Eiche und Nussbaum als Stabplatte aus denselben Dielen
def stab(rgb,kon,seed,fug,n=16,lang=(420,760),hh=44):
    r=np.random.default_rng(seed); H,W=1024,2048; h=H//n; a=np.zeros((H,W,3),f)
    for i in range(n):
        x=0; z=np.zeros((h,W,3),f)
        while x<W:
            l=int(r.integers(*lang)); l=W-x if W-x-l<300 else l; p=P[int(r.integers(6))]; y=int(r.integers(0,PH-hh)); l0=min(l,PW-1); x0=int(r.integers(0,PW-l0)); s=cv2.resize(p[y:y+hh,x0:x0+l0],(l,h),interpolation=cv2.INTER_CUBIC)
            if r.random()<.5: s=s[:,::-1]
            s=(s/s.reshape(-1,3).mean(0))*p.reshape(-1,3).mean(0)*(1+r.uniform(-.09,.09)); z[:,x:x+l]=s; z[:,x:x+1]*=fug; x+=l
        z[:1]*=fug; a[i*h:(i+1)*h]=np.roll(z,int(r.integers(W)),1)
    g_=.7 if n==16 else .15; a=a.mean(2,keepdims=True)*g_+a*(1-g_); return ziel(a,rgb,kon)
sp('platte_eiche',stab((181,157,128),.78,3,.72,8,(820,1300),104),85); sp('platte_nuss',stab((104,73,53),.8,5,.82),85)
# ---- gefleckte Platte: aus dem Musterfoto nahtlos zusammengesetzt
q=np.array([(292,560),(1218,690),(1030,1935),(110,1745)],f); w,h=470,612
t=cv2.warpPerspective(cv2.imread(U+'82f7539e-image.jpg'),cv2.getPerspectiveTransform(q,np.array([(0,0),(w,0),(w,h),(0,h)],f)),(w,h),flags=cv2.INTER_AREA); t=flach(t,45)
t=cv2.GaussianBlur(t,(0,0),.5); N,BL,OV=1024,256,72; ST=BL-OV; n=int(np.ceil(N/ST)); ST=N/n; C=np.zeros((N,N,3),f); M=np.zeros((N,N),bool)
def schnitt(e): # guenstigster Weg von oben nach unten, True = neue Kachel
    k=e.copy()
    for i in range(1,len(k)): l=np.r_[9e9,k[i-1,:-1]]; r=np.r_[k[i-1,1:],9e9]; k[i]+=np.minimum(np.minimum(l,r),k[i-1])
    m=np.zeros(e.shape,bool); j=int(k[-1].argmin())
    for i in range(len(k)-1,-1,-1):
        m[i,j:]=True
        if i: a=max(0,j-1); j=a+int(k[i-1,a:j+2].argmin())
    return m
for r in range(n):
    for c in range(n):
        yy=(np.arange(BL)+int(r*ST))%N; xx=(np.arange(BL)+int(c*ST))%N; ix=np.ix_(yy,xx); da=M[ix]; alt=C[ix]; best=None
        for _ in range(60):
            y,x=int(rng.integers(0,h-BL)),int(rng.integers(0,w-BL)); p=t[y:y+BL,x:x+BL]; e=((p-alt)**2).sum(2)*da; v=e.sum()
            if best is None or v<best[0]: best=(v,p,e)
        _,p,e=best; nimm=np.ones((BL,BL),bool)
        for d_ in range(4): # vier Raender
            ee=np.rot90(e,d_); dd=np.rot90(da,d_)
            if dd[:,:20].mean()>.5: m=np.ones((BL,BL),bool); m[:,:OV]=schnitt(ee[:,:OV]); nimm&=np.rot90(m,-d_)
        nimm|=~da; C[ix]=np.where(nimm[...,None],p,alt); M[ix]=True
sp('platte_gefleckt',ziel(C,(196,190,180),1.15),88)
# ---- Marmor (Plan), Schiefer, Travertin
def marmor():
    n=1024; k=np.zeros((n,n),f)
    for s,(a,st) in enumerate(((60,.9),(26,.6))):
        u=peri(n,n,a,a,s+11)+.30*peri(n,n,a/3,a/3,s+51)+.12*peri(n,n,a/9,a/9,s+61); k+=st*np.exp(-(np.abs(u)/.03)**1.0)*np.clip(peri(n,n,90,90,s+31)*.6+.25,0,1)
    w=peri(n,n,120,120,3)*2.5; a=np.stack([236+w,238+w,240+w],2); return a-cv2.GaussianBlur(k,(0,0),1.1)[...,None]*np.array([70,78,82],f)
sp('platte_marmor',marmor(),88)
n=1024; s=peri(n,n,40,40,2)*3+peri(n,n,3,3,4)*2.2+peri(n,n,14,2,8)*1.8; sp('platte_schiefer',np.stack([62+s,60+s,58+s],2),86)
s=peri(n,n,190,5,21)*4+peri(n,n,90,2.2,22)*3+peri(n,n,40,40,23)*2; po=np.clip((peri(n,n,7,1.6,24)-2.5)*1.2,0,1)*26; a=np.stack([186+s*1.2-po,204+s-po,217+s*.9-po],2); sp('platte_travertin',a,88)
# ---- Paneeldecke, Wandpaneel, Kacheln, Tapete
def paneel(n,bret,rgb,holz,quer,seed,tief):
    a=np.ones((n,n),f); b_=n//bret; r=np.random.default_rng(seed)
    if holz: a+=peri(n,n,1.0,60,seed)*holz
    for i in range(bret):
        a[:,i*b_:i*b_+3]*=tief; a[:,i*b_+3:i*b_+5]*=1.03; a[:,(i+1)*b_-2:(i+1)*b_]*=.93
        if quer: y=int(r.integers(n)); a[y:y+2,i*b_:(i+1)*b_]*=tief
    return a[...,None]*np.array(rgb[::-1],f)
sp('paneel_decke',np.rot90(paneel(1024,8,(232,231,227),.004,1,1,.62)),86); sp('paneel_wand',paneel(1024,10,(176,193,199),.045,0,2,.55),84)
def kacheln(rgb):
    n=1024; k=np.random.default_rng(9); W_,H_=64,256; a=np.zeros((n,n,3),f); 
    for i in range(n//W_):
        for j in range(n//H_):
            y=(j*H_+(i%2)*H_//2)%n; v=1+k.normal()*.07; z=np.ones((H_,W_,1),f)*v; z[:3]=z[-2:]=1.32; z[:,:2]=z[:,-2:]=1.32; idx=(np.arange(H_)+y)%n; a[idx,i*W_:(i+1)*W_]=z*np.array(rgb[::-1],f)
    return a*(1+peri(n,n,14,30,5)*.035)[...,None]
sp('kacheln',kacheln((158,170,150)),86)
s=peri(512,512,.7,3,1)*2.2+peri(512,512,3,.7,2)*2.2; sp('tapete',np.stack([206+s,211+s,212+s],2),82)
for q_,z_,s_ in(('eiche','furnier',1024),('rasen','rasen',768),('leinen','leinen',512)): 
    im=cv2.resize(cv2.imread(f'x/{q_}.jpg'),(s_,s_),interpolation=cv2.INTER_AREA); sp(z_,ziel(im,{'eiche':(199,160,115),'rasen':(92,112,58),'leinen':(205,198,188)}[q_],.8 if q_=='eiche' else 1),80)
s=cv2.resize(cv2.imread('x/eiche.jpg'),(1024,1024)); sp('buffet',ziel(s,(156,92,48),1.2),80)
a=np.ones((256,512,3),f)*np.array([110,112,108],f); st=a.copy()
for x0,b0 in((40,34),(200,14),(260,14),(400,34)): st[:,x0:x0+b0]=(168,178,180)
sp('streifen',st*(1+peri(256,512,1,1,3)*.05)[...,None],84)
