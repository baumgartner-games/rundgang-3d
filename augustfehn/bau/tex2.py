# Fliesenspiegel in Marmoroptik und Backsteintapete
import cv2,numpy as np
O='/home/claude/rundgang-3d/augustfehn/tex/'; f=np.float32
def sp(n,a,q=86): cv2.imwrite(O+n+'.jpg',np.clip(a,0,255).astype(np.uint8),[1,q])
def peri(h,w,sx,sy,seed):
    r=np.random.default_rng(seed).normal(size=(h,w)).astype(f); F=np.fft.rfft2(r); fy=np.fft.fftfreq(h)[:,None]; fx=np.fft.rfftfreq(w)[None]; F*=np.exp(-2*np.pi**2*((fx*sx)**2+(fy*sy)**2)); r=np.fft.irfft2(F,(h,w)).astype(f); return r/r.std()
# Marmor mit schraegen Adern, jede Fliese ein eigener Ausschnitt. 4 x 2 Fliesen zu 52 x 26 cm
n=1536; y,x=np.mgrid[0:n,0:n].astype(f); k=np.zeros((n,n),f)
br=peri(n,n,120,120,71)*70+peri(n,n,42,42,72)*26+peri(n,n,13,13,73)*9+peri(n,n,4,4,74)*3
for i,(per,wi,st,b) in enumerate(((330,.62,1.0,.020),(210,.80,.55,.016),(120,.45,.30,.018))):
    q=(x*np.cos(wi)+y*np.sin(wi)+br*(1+.3*i)+peri(n,n,70,70,80+i)*30)/per; v=np.abs(q-np.round(q)); s_=np.clip(peri(n,n,60,60,i+33)*.55+.55,.05,1.3); k+=st*s_*(np.exp(-v/b)+.30*np.exp(-v/(b*7)))
w=peri(n,n,130,70,9)*3.6+peri(n,n,40,24,10)*1.8; k=cv2.GaussianBlur(k,(0,0),1.2); A=np.stack([233+w,235+w,236+w],2)-k[...,None]*np.array([80,76,71],f)
W_,H_=1024,512; T=np.zeros((512,3072,3),f); r=np.random.default_rng(6) # drei grosse Fliesen zu 104 x 52 cm, weisser Marmor
for i,(y0,x0) in enumerate(((60,40),(900,420),(470,180))):
    z=A[y0:y0+H_,x0:x0+W_]*(1+r.uniform(-.012,.012)); z=z.copy(); z[:2]*=.86; z[-1:]*=.86; z[:,:2]*=.86; z[:,-1:]*=.86; T[:,i*W_:(i+1)*W_]=z
sp('fliese_marmor_gross',np.roll(T,-int(round((.92/.52%1)*512)),0),88)
# Backstein: 12 Lagen je Meter, Laeuferverband
def stein(name,farben,fuge,seed,streu,ruhe=1):
    N=1024; r=np.random.default_rng(seed); L=N/12; a=np.zeros((N,N,3),f); hoehe=np.zeros((N,N),f); F_=np.array([c[::-1] for c in farben],f)
    for i in range(12):
        for j in range(4):
            y0,y1=int(i*L+5),int((i+1)*L-5); x0=int(j*256+(128 if i%2 else 0)+5); x1=x0+246; c=F_[int(r.integers(len(F_)))]*(1+r.normal()*streu); xs=np.arange(x0,x1)%N; a[np.ix_(np.arange(y0,y1),xs)]=c; hoehe[np.ix_(np.arange(y0,y1),xs)]=1
    m=cv2.GaussianBlur(np.tile(hoehe,(3,3)),(0,0),1.6)[N:2*N,N:2*N]; m=np.clip((m+peri(N,N,3,3,seed+1)*.10-.38)*4,0,1)
    no=1+peri(N,N,1.1,1.1,seed+2)*.045*ruhe+peri(N,N,9,5,seed+3)*.055*ruhe+peri(N,N,40,14,seed+4)*.03*ruhe; fl=np.clip(peri(N,N,3.2,2.2,seed+5)-1.7,0,1)*.28*ruhe
    mo=np.array(fuge[::-1],f)*(1+peri(N,N,1.3,1.3,seed+6)*.05)[...,None]; b=np.where(a>0,a,mo)*(no-fl)[...,None]; o=mo*(1-m[...,None])+b*m[...,None]
    g=cv2.GaussianBlur(np.tile(m,(3,3)),(0,0),1.3)[N:2*N,N:2*N]; d=np.roll(g,2,0)-np.roll(g,-2,0); sp(name,o*(1-d*.20)[...,None],86)
stein('backstein',[(146,92,74),(156,102,82),(136,84,70),(166,114,92),(128,82,70),(150,97,76)],(186,176,163),2,.05)
stein('backstein_weiss',[(238,236,231),(233,230,224),(242,240,236),(229,226,219),(236,233,228)],(217,213,206),5,.012,.38)
