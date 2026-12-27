# Werkzeug: Flaechen sammeln, Lightmap-Atlas packen, Licht rechnen, GLB schreiben
import numpy as np,json,struct,subprocess,os,cv2
f=np.float32; V=lambda *a:np.array(a,float); Y=V(0,1,0)
MAT={}
def lin(h): c=np.array([int(h[i:i+2],16) for i in(1,3,5)])/255; return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def mat(n,farbe,rauh=.5,metall=0,tex=None,gr=None,alb=None): MAT[n]={'farbe':farbe,'rauh':rauh,'metall':metall,**({'tex':tex,'gr':gr} if tex else {})}; MAT[n]['_a']=lin(alb or farbe)*.95
class Bau:
    def __init__(s): s.F=[]; s.T=[None]; s.piv=[None]; s.col=[]; s.mods={}; s.prox=[]; s.raum='kueche'; s.k=0
    def teil(s,name,typ,piv,**k): s.T.append({'name':name,'room':s.raum,'pivot':[round(float(x),4) for x in piv],'typ':typ,**k}); return len(s.T)-1
    # allgemeines Viereck p00,p10,p11,p01. ref = Lichtfleck einer anderen Flaeche uebernehmen
    def q(s,m,p00,p10,p11,p01,tid=0,art='egM',hin=None,dicht=None,ref=None,dreh=0,poly=None,occ=1,nn=None,bezug=None):
        P=[np.array(x,float) for x in(p00,p10,p11,p01)]; n=np.cross(P[1]-P[0],P[3]-P[0])
        if np.linalg.norm(n)<1e-9: n=np.cross(P[2]-P[1],P[3]-P[1])
        if np.linalg.norm(n)<1e-9: return len(s.F)-1
        if hin is not None and n@np.array(hin,float)<0: P=[P[0],P[3],P[2],P[1]]; n=-n; poly=[(b,a) for a,b in poly][::-1] if poly else None; dreh=1-dreh
        s.F.append(dict(m=m,P=P,n=n/np.linalg.norm(n),tid=tid,art=art,raum=s.raum,d=dicht,ref=ref,dreh=dreh,poly=poly,occ=occ,nn=nn,bz=bezug)); return len(s.F)-1
    # Rechteck senkrecht zu einer Achse
    def r(s,m,ax,c,a,b,vz,**k): # ax 0:x (a=z,b=y) 1:y (a=x,b=z) 2:z (a=x,b=y)
        if ax==0: p=[(c,b[0],a[0]),(c,b[0],a[1]),(c,b[1],a[1]),(c,b[1],a[0])]; h=(vz,0,0)
        if ax==1: p=[(a[0],c,b[0]),(a[1],c,b[0]),(a[1],c,b[1]),(a[0],c,b[1])]; h=(0,vz,0)
        if ax==2: p=[(a[0],b[0],c),(a[1],b[0],c),(a[1],b[1],c),(a[0],b[1],c)]; h=(0,0,vz)
        return s.q(m,*p,hin=h,**k)
    def wand(s,m,ax,c,a,b,vz,loch=(),**k):
        A=sorted({*a,*[v for l in loch for v in l[0]]}); B=sorted({*b,*[v for l in loch for v in l[1]]})
        for i in range(len(A)-1):
            z=[j for j in range(len(B)-1) if not any(l[0][0]<=A[i] and l[0][1]>=A[i+1] and l[1][0]<=B[j] and l[1][1]>=B[j+1] for l in loch)]
            while z:
                j=z.pop(0); e=j
                while z and z[0]==e+1: e=z.pop(0)
                s.r(m,ax,c,(A[i],A[i+1]),(B[j],B[e+1]),vz,**k)
    def box(s,m,lo,hi,ohne='',**k):
        x0,y0,z0=lo;x1,y1,z1=hi;o=ohne.split(',');e=[]
        for n,ax,c,a,b,vz in(('-x',0,x0,(z0,z1),(y0,y1),-1),('+x',0,x1,(z0,z1),(y0,y1),1),('-y',1,y0,(x0,x1),(z0,z1),-1),('+y',1,y1,(x0,x1),(z0,z1),1),('-z',2,z0,(x0,x1),(y0,y1),-1),('+z',2,z1,(x0,x1),(y0,y1),1)):
            if n not in o: e.append(s.r(m,ax,c,a,b,vz,**k))
        return e
    def kol(s,x0,x1,y0,y1,z0,z1): s.col.append([round(float(v),3) for v in(x0,x1,y0,y1,z0,z1)])
    def schatten(s,lo,hi,alb=.3):
        n=len(s.F); s.box('_',lo,hi); s.prox+=s.F[n:]; del s.F[n:]
        for q in s.prox[-6:]: q['al']=[alb]*3
    # runde Dinge, Licht aus der Sonde. ziel: ('mod',0) oder ('egM',tid,ref) oder ('innen',tid)
    def netz(s,m,P,N,I,art='mod',tid=0,ref=None):
        g=s.mods.setdefault((art,s.raum,tid,m,ref),[[],[],[]]); b=len(g[0]); g[0]+=list(P); g[1]+=list(N); g[2]+=[[b+x for x in t] for t in I]
    def dreh(s,m,c,prof,n=28,**k): # Profil (r,y) um senkrechte Achse
        P,N,I=[],[],[]; pr=[np.array(p,float) for p in prof]; c=np.array(c,float)
        for i in range(len(pr)-1):
            a,b=pr[i],pr[i+1]; t=b-a; l=np.hypot(*t)
            if l<1e-9: continue
            nr=V(t[1],-t[0])/l; q=len(P)
            for j in range(n+1):
                w=2*np.pi*j/n; e=V(np.cos(w),0,np.sin(w))
                for z in(a,b): P.append(c+e*z[0]+Y*z[1]); N.append(e*nr[0]+Y*nr[1])
            for j in range(n): x=q+2*j; I+=[[x,x+1,x+3],[x,x+3,x+2]]
        s.netz(m,P,N,I,**k)
    def glatt(s,m,c,prof,n=28,**k): # wie dreh, aber weich ueber das Profil
        pr=np.array(prof,float); t=np.gradient(pr,axis=0); nn=np.c_[t[:,1],-t[:,0]]; nn/=np.linalg.norm(nn,axis=1)[:,None]+1e-9; c=np.array(c,float); P,N,I=[],[],[]
        for j in range(n+1):
            w=2*np.pi*j/n; e=V(np.cos(w),0,np.sin(w))
            for z,q in zip(pr,nn): P.append(c+e*z[0]+Y*z[1]); N.append(e*q[0]+Y*q[1])
        L=len(pr)
        for j in range(n):
            for i in range(L-1): x=j*L+i; I+=[[x,x+1,x+L+1],[x,x+L+1,x+L]]
        s.netz(m,P,N,I,**k)
    def rohr(s,m,W,r,n=14,**k):
        W=[np.array(p,float) for p in W]; P,N,I=[],[],[]; u=None
        for i,p in enumerate(W):
            t=(W[min(i+1,len(W)-1)]-W[max(i-1,0)]); t/=np.linalg.norm(t); u=(np.cross(t,V(0,0,1) if abs(t[2])<.9 else V(1,0,0)) if u is None else u-t*(u@t)); u/=np.linalg.norm(u); v=np.cross(t,u)
            for j in range(n+1): w=2*np.pi*j/n; d=u*np.cos(w)+v*np.sin(w); P.append(p+d*r); N.append(d)
        for i in range(len(W)-1):
            for j in range(n): x=i*(n+1)+j; I+=[[x,x+1,x+n+2],[x,x+n+2,x+n+1]]
        for e,sg in((0,-1),(len(W)-1,1)):
            t=W[e]-W[e-1] if e else W[1]-W[0]; t=t/np.linalg.norm(t)*sg; q=len(P); P.append(W[e]); N.append(t)
            for j in range(n+1): P.append(P[e*(n+1)+j]); N.append(t)
            for j in range(n): I.append([q,q+1+j,q+2+j] if sg<0 else [q,q+2+j,q+1+j])
        s.netz(m,P,N,I,**k)
    # ---------- fertigstellen
    def fertig(s,ziel,name,portale,lampen,sonne,extra,sp,G=2048,D0=52):
        FL=s.F; bake=[i for i,q in enumerate(FL) if q['art']=='egM' and q['ref'] is None]
        reg={}; mass={}
        for i in bake:
            P=FL[i]['P']; a=max(np.linalg.norm(P[1]-P[0]),np.linalg.norm(P[2]-P[3])); b=max(np.linalg.norm(P[3]-P[0]),np.linalg.norm(P[2]-P[1])); d=FL[i]['d'] or D0; mass[i]=(max(3,int(np.ceil(a*d))+1),max(3,int(np.ceil(b*d))+1))
        x=2; y=6; zh=0
        for i in sorted(bake,key=lambda i:(-min(mass[i]),-max(mass[i]))):
            w,h=mass[i]; dr=h>w; w_,h_=(h,w) if dr else (w,h); w_=min(w_,G-8)
            if x+w_+3>G: x=2; y+=zh+3; zh=0
            assert y+h_<G,('Atlas voll',len(bake)); reg[i]=(x,y,w_,h_,dr); x+=w_+3; zh=max(zh,h_)
        print(name,'Flaechen',len(bake),'Zeile',y+zh,'Punkte',sum(r[2]*r[3] for r in reg.values()))
        def bil(P,a,c): return P[0]*((1-a)*(1-c))[...,None]+P[1]*(a*(1-c))[...,None]+P[2]*(a*c)[...,None]+P[3]*((1-a)*c)[...,None]
        PT=[]
        for i in bake:
            x,y,w_,h_,dr=reg[i]; q=FL[i]; gx,gy=np.meshgrid(np.linspace(0,1,w_),np.linspace(0,1,h_)); a,c=(gy,gx) if dr else (gx,gy); P=q['P']; ea=min(.3,.005/max(1e-6,np.linalg.norm(P[1]-P[0]))); ec=min(.3,.005/max(1e-6,np.linalg.norm(P[3]-P[0]))); a=np.clip(a,ea,1-ea); c=np.clip(c,ec,1-ec)
            p=bil(P,a,c)+q['n']*(.002 if not q['occ'] else .0004); PT.append(np.c_[p.reshape(-1,3),np.tile(q['nn'] if q['nn'] is not None else q['n'],(w_*h_,1))])
        PT=np.concatenate(PT).astype(f); TR=[]
        for q in [q for q in FL if q['art']=='egM' and q['occ']]+s.prox:
            al=q.get('al') if 'al' in q else MAT[q['m']]['_a']; P=q['P']
            if q['poly']: E=[bil(P,np.array(a),np.array(c)) for a,c in q['poly']]; TR+=[[*E[0],*E[k],*E[k+1],*al] for k in range(1,len(E)-1)]
            else: TR+=[[*P[0],*P[1],*P[2],*al],[*P[0],*P[2],*P[3],*al]]
        TR=np.array(TR,f)
        with open(name+'.in','wb') as d: d.write(struct.pack('<iiii',len(TR),len(portale),len(lampen),len(PT))); d.write(TR.tobytes()); d.write(np.array(portale,f).tobytes()); d.write(np.array(sorted(lampen,key=lambda l:l[6]),f).tobytes()); so=np.array(sonne[0],float); d.write((so/np.linalg.norm(so)).astype(f).tobytes()); d.write(np.array([sonne[1]],f).tobytes()); d.write(PT.tobytes())
        (sp>0 and subprocess.run(['./bake2',name+'.in',name+'.out',str(sp)],check=True)); sp=sp or 128; E=np.fromfile(name+'.out',f).reshape(-1,7)
        K=np.zeros((G,G,7),f); da=np.zeros((G,G),np.uint8); k=0; sm={}
        for i in bake:
            x,y,w_,h_,dr=reg[i]; v=E[k:k+w_*h_].reshape(h_,w_,7).copy(); k+=w_*h_
            if min(w_,h_)>=8: # Punkte, die in anderen Dingen stecken, aus der Umgebung fuellen
                su=v[...,1]/max(1e-6,float(np.median(v[...,1])))+v[...,3:6].sum(2)/max(1e-6,float(np.median(v[...,3:6].sum(2)))); gut=(su>.09).astype(np.uint8)
                if .15<gut.mean()<1:
                    gut=cv2.erode(gut,np.ones((3,3),np.uint8),borderValue=1); g=gut.astype(f)
                    for _ in range(10):
                        if g.min()>0: break
                        W_=cv2.blur(g,(3,3)); nv=np.stack([cv2.blur(v[...,c]*g,(3,3)) for c in range(7)],2)/np.maximum(W_,1e-6)[...,None]; neu=(g==0)&(W_>0); v[neu]=nv[neu]; g[neu]=1
            for c in range(7): # im Wurzelraum glaetten, Sonnenkanten bleiben stehen
                z=np.sqrt(np.maximum(v[...,c],0)); m_=max(float(z.mean()),1e-4)
                if min(w_,h_)>=8: z=cv2.medianBlur(z,5); z=cv2.bilateralFilter(z,11,(.16 if sp>60 else .35)*m_,3.2)
                elif max(w_,h_)>=8:
                    L=z if h_<=w_ else z.T; L=cv2.medianBlur(np.ascontiguousarray(np.repeat(L.mean(0,keepdims=True),3,0)),5)[1:2]; L=cv2.bilateralFilter(np.repeat(L,9,0),9,.30*m_,3.)[4:5]; r=(z if h_<=w_ else z.T).mean(1,keepdims=True)/max(float(L.mean()),1e-5); Q=L*np.clip(r,.0,3); z=Q if h_<=w_ else Q.T
                v[...,c]=z*z
            K[y:y+h_,x:x+w_]=v; da[y:y+h_,x:x+w_]=1; q=FL[i]
            if q['tid']==0 and w_*h_>1500: a=sm.setdefault(q['raum'],[0,0]); a[0]=a[0]+np.minimum(v,np.median(v.reshape(-1,7),0)*4+1e-4).sum((0,1)); a[1]+=w_*h_
        mw={r:a[0]/a[1] for r,a in sm.items()}
        sk=np.ones(7); sk[:3]=.20/(mw['kueche'][:3].mean()*.5+mw['essen'][:3].mean()*.5); sk[3]=.40/mw['kueche'][3]; sk[4]=.38/mw['essen'][4]; sk[5]=.30/mw['wohnen'][5]; sk[6]=.075/mw['kueche'][6]; K*=sk.astype(f)
        print({r:np.round(v*sk,3).tolist() for r,v in mw.items()})
        K[0:4,0:4,:3]=1.0; K[0:4,0:4,3:]=0; da[0:4,0:4]=1
        for _ in range(2): m=cv2.dilate(K[...,:3]*da[...,None],np.ones((3,3))),cv2.dilate(K[...,3:]*da[...,None],np.ones((3,3))); nd=cv2.dilate(da,np.ones((3,3),np.uint8)); K=np.where(da[...,None]>0,K,np.concatenate(m,2)); da=nd
        enc=lambda a,sc:(np.clip((np.maximum(a,0)/sc)**(1/3.5),0,1)*255+.5).astype(np.uint8)
        Z=np.zeros_like(K[...,0]); up=lambda n,a:cv2.imwrite(ziel+n,a[...,::-1],[1,90,cv2.IMWRITE_JPEG_SAMPLING_FACTOR,cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444])
        up(f'{name}_tag.jpg',enc(K[...,:3],5)); up(f'{name}_lampe.jpg',enc(K[...,3:6],4)); up(f'{name}_stimm.jpg',enc(np.stack([K[...,6],Z,Z],2),2))
        # ---- GLB
        mi={}; NO={}; buf=bytearray(); A=[]; BV=[]
        def acc(x,ty,ct,tg):
            nonlocal buf
            buf+=b'\0'*(-len(buf)%4); b=np.ascontiguousarray(x).tobytes(); BV.append({'buffer':0,'byteOffset':len(buf),'byteLength':len(b),'target':tg}); buf+=b; a={'bufferView':len(BV)-1,'componentType':ct,'count':len(x),'type':ty}
            if ty=='VEC3': a['min']=x.min(0).tolist(); a['max']=x.max(0).tolist()
            A.append(a); return len(A)-1
        def fleck(i,a=.5,c=.5):
            while FL[i]['ref'] is not None: i=FL[i]['ref']
            if FL[i]['art']!='egM': return (2/G,2/G)
            x,y,w_,h_,dr=reg[i]; gx,gy=(c,a) if dr else (a,c); return ((x+.5+gx*(w_-1))/G,(y+.5+gy*(h_-1))/G)
        for i,q in enumerate(FL):
            g=NO.setdefault((q['art'],q['raum'],q['tid']),{}).setdefault(q['m'],[[],[],[],[],[]]); P=q['P']; piv=np.array(s.T[q['tid']]['pivot']) if q['tid'] else 0; b=len(g[0]); lu,lv=np.linalg.norm(P[1]-P[0]),np.linalg.norm(P[3]-P[0]); og=P[0]
            ec=q['poly'] or [(0,0),(1,0),(1,1),(0,1)]; du,dv=(P[1]-P[0])/max(lu,1e-9),None; dv=np.cross(q['n'],du)
            for a,c in ec:
                p=bil(P,np.array(a,float),np.array(c,float)); g[0].append(p-piv); g[1].append(q['n'] if q['nn'] is None else q['nn'])
                # Weltbezug, damit Muster ueber Teilflaechen durchlaufen
                bz=q['bz']; pb=p-np.array(bz,float) if bz else p; u,v=pb@du,pb@dv; g[2].append((v,u) if q['dreh'] else (u,v)); g[3].append(fleck(q['ref']) if q['ref'] is not None else ((2/G,2/G) if q['art'] in('ext','innen') else fleck(i,a,c)))
            g[4]+=[[b,b+k,b+k+1] for k in range(1,len(ec)-1)]
        for (art,raum,tid,m,ref),(P,N,I) in s.mods.items():
            g=NO.setdefault((art,raum,tid),{}).setdefault(m,[[],[],[],[],[]]); piv=np.array(s.T[tid]['pivot']) if tid else 0; b=len(g[0]); g[0]+=[p-piv for p in P]; g[1]+=list(N); g[2]+=[(p[0],p[2]) if abs(n[1])>.7 else (p[0]+p[2],p[1]) for p,n in zip(P,N)]; uv=fleck(ref) if ref is not None else (2/G,2/G); g[3]+=[uv]*len(P); g[4]+=[[b+x for x in t] for t in I]
        nodes=[]; ms=[]
        for (art,raum,tid),gs in NO.items():
            pr=[]
            for m,(P,N,T,L,I) in gs.items():
                assert len(P)<65000; mi.setdefault(m,len(mi)); N=np.array(N,f); N/=np.linalg.norm(N,axis=1)[:,None]+1e-12
                at={'POSITION':acc(np.array(P,f),'VEC3',5126,34962),'NORMAL':acc(N,'VEC3',5126,34962),'TEXCOORD_0':acc(np.array(T,f),'VEC2',5126,34962)}
                if art in('egM','ext'): at['TEXCOORD_1']=acc(np.array(L,f),'VEC2',5126,34962)
                pr.append({'attributes':at,'indices':acc(np.array(I).reshape(-1).astype(np.uint16),'SCALAR',5123,34963),'material':mi[m]})
            ms.append({'name':f'Netz_{len(ms)}','primitives':pr}); n={'mesh':len(ms)-1,'name':f'{art}__{raum}__{tid}'}
            if tid: n['translation']=s.T[tid]['pivot']
            if art=='mod': n['extras']={'room':raum}
            nodes.append(n)
        j={'asset':{'version':'2.0'},'scene':0,'scenes':[{'nodes':list(range(len(nodes)))}],'nodes':nodes,'meshes':ms,'materials':[{'name':m} for m in mi],'accessors':A,'bufferViews':BV}
        buf+=b'\0'*(-len(buf)%4); j['buffers']=[{'byteLength':len(buf)}]; js=json.dumps(j,separators=(',',':')).encode(); js+=b' '*(-len(js)%4)
        open(ziel+name+'.glb','wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(buf))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(buf),0x004E4942)+bytes(buf))
        li={r:{'tag':(v*sk)[:3].round(4).tolist(),'lampe':(v*sk)[3:6].round(4).tolist(),'stimm':[round(float((v*sk)[6]),4),0,0]} for r,v in mw.items()}
        json.dump({'teile':s.T,'col':s.col,'licht':li,'material':{m:{k:v for k,v in MAT[m].items() if k[0]!='_'} for m in mi},**extra},open(ziel+name+'.json','w'),separators=(',',':'),ensure_ascii=False)
        print('ok',name,len(nodes),'Knoten',sum(len(x['primitives']) for x in ms),'Netze',sum(len(q) for q in[FL]),'GLB',len(buf)//1024,'KB')
