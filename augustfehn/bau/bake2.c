// Lichtberechnung Augustfehn: Dreiecke mit BVH, Tageslicht ueber Fensterflaechen, Sonne, vier Lampengruppen
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
typedef float F; typedef struct{F a[3],e[3],f[3],n[3],al[3];}T; typedef struct{F lo[3],hi[3];int l,r,s,c;}N;
static T*t;static int nt;static N*b;static int nb;
#define D(a,b)((a)[0]*(b)[0]+(a)[1]*(b)[1]+(a)[2]*(b)[2])
static inline void X(const F*a,const F*b,F*c){c[0]=a[1]*b[2]-a[2]*b[1];c[1]=a[2]*b[0]-a[0]*b[2];c[2]=a[0]*b[1]-a[1]*b[0];}
static inline unsigned rs(unsigned*s){*s^=*s<<13;*s^=*s>>17;*s^=*s<<5;return*s;}
static inline F rf(unsigned*s){return(rs(s)>>8)*(1.f/16777216.f);}
static int ax;static int cmp(const void*p,const void*q){const T*a=p,*c=q;F x=3*a->a[ax]+a->e[ax]+a->f[ax],y=3*c->a[ax]+c->e[ax]+c->f[ax];return x<y?-1:x>y;}
static int bau(int s,int c){int i=nb++;N*n=b+i;for(int k=0;k<3;k++)n->lo[k]=1e9,n->hi[k]=-1e9;for(int j=s;j<s+c;j++)for(int k=0;k<3;k++){F v[3]={t[j].a[k],t[j].a[k]+t[j].e[k],t[j].a[k]+t[j].f[k]};for(int m=0;m<3;m++){if(v[m]<n->lo[k])n->lo[k]=v[m];if(v[m]>n->hi[k])n->hi[k]=v[m];}}
 for(int k=0;k<3;k++)n->lo[k]-=1e-5,n->hi[k]+=1e-5;n->s=s;n->c=c;n->l=n->r=-1;if(c<=3)return i;
 F best=1e30;int bx=0,bm=c/2;for(int k=0;k<3;k++){ax=k;qsort(t+s,c,sizeof(T),cmp);F*A=malloc(c*4);F lo[3]={1e9,1e9,1e9},hi[3]={-1e9,-1e9,-1e9};
  for(int d=0;d<2;d++){for(int m=0;m<3;m++)lo[m]=1e9,hi[m]=-1e9;for(int q=0;q<c-1;q++){int j=d?s+c-1-q:s+q;for(int m=0;m<3;m++){F v[3]={t[j].a[m],t[j].a[m]+t[j].e[m],t[j].a[m]+t[j].f[m]};for(int z=0;z<3;z++){if(v[z]<lo[m])lo[m]=v[z];if(v[z]>hi[m])hi[m]=v[z];}}F x=hi[0]-lo[0],y=hi[1]-lo[1],z=hi[2]-lo[2],ar=(x*y+y*z+z*x)*(q+1);if(!d)A[q]=ar;else{int m=c-1-q;F co=A[m-1]+ar;if(co<best){best=co;bx=k;bm=m;}}}}free(A);}
 ax=bx;qsort(t+s,c,sizeof(T),cmp);int l=bau(s,bm),r=bau(s+bm,c-bm);b[i].l=l;b[i].r=r;b[i].c=0;return i;}
static int hit(const F*o,const F*d,F mx,F*tt,int any){int st[64],sp=0,h=-1;st[sp++]=0;F iv[3]={1/(d[0]?d[0]:1e-9f),1/(d[1]?d[1]:1e-9f),1/(d[2]?d[2]:1e-9f)};
 while(sp){N*n=b+st[--sp];F a=1e-4f,z=mx;for(int k=0;k<3;k++){F p=(n->lo[k]-o[k])*iv[k],q=(n->hi[k]-o[k])*iv[k];if(p>q){F w=p;p=q;q=w;}if(p>a)a=p;if(q<z)z=q;}if(a>z)continue;
  if(n->c){for(int i=n->s;i<n->s+n->c;i++){T*k=t+i;F P[3];X(d,k->f,P);F det=D(k->e,P);if(fabsf(det)<1e-12f)continue;det=1/det;F s[3]={o[0]-k->a[0],o[1]-k->a[1],o[2]-k->a[2]};F u=D(s,P)*det;if(u<0||u>1)continue;F Q[3];X(s,k->e,Q);F v=D(d,Q)*det;if(v<0||u+v>1)continue;F w=D(k->f,Q)*det;if(w<8e-4f||w>=mx)continue;mx=w;h=i;if(any)return i;}}
  else{int l=n->l,r=n->r;if(d[0]*(b[l].lo[0]+b[l].hi[0]-b[r].lo[0]-b[r].hi[0])+d[1]*(b[l].lo[1]+b[l].hi[1]-b[r].lo[1]-b[r].hi[1])+d[2]*(b[l].lo[2]+b[l].hi[2]-b[r].lo[2]-b[r].hi[2])<0){st[sp++]=r;st[sp++]=l;}else{st[sp++]=l;st[sp++]=r;}}}
 *tt=mx;return h;}
static F po[8][10];static int np;/* o,u,v,Flaeche */ static F li[64][8];static int nl,g0[4],gn[4];/* pos,r,kraft,art(0 kugel,1 nach unten),gruppe,- */
static F so[3],soE;
static void sky(const F*d,F*c){if(d[1]>0){F s=D(d,so);s=s>0?s*s*s*s:0;F k=.75f+.5f*s;c[0]=k*.93f;c[1]=k*1.0f;c[2]=k*1.10f;}else{c[0]=.30f;c[1]=.33f;c[2]=.24f;}}
static void licht(const F*p,const F*n,const F*w,F*o,unsigned*s,int erst){
 F tt;for(int q=0;q<(erst?np:1);q++){int i=erst?q:(int)(rf(s)*np);F g=erst?1:np;F a=rf(s),c=rf(s),l[3];for(int k=0;k<3;k++)l[k]=po[i][k]+a*po[i][3+k]+c*po[i][6+k]-p[k];F d2=D(l,l),d=sqrtf(d2);for(int k=0;k<3;k++)l[k]/=d;F c1=D(l,n);if(c1<=0)continue;F m[3];X(po[i]+3,po[i]+6,m);F ml=sqrtf(D(m,m)),c2=fabsf(D(l,m))/ml;if(hit(p,l,d-.002f,&tt,1)>=0)continue;F e[3];sky(l,e);F k=g*c1*c2*ml/(d2>.01f?d2:.01f)/3.14159f;for(int j=0;j<3;j++)o[j]+=w[j]*e[j]*k;}
 F c=D(so,n);if(c>0){F d[3];for(int k=0;k<3;k++)d[k]=so[k]+(rf(s)-.5f)*.02f;if(hit(p,d,50,&tt,1)<0){F k=c*soE;o[0]+=w[0]*k;o[1]+=w[1]*k*.93f;o[2]+=w[2]*k*.80f;}}
 F wm=(w[0]*1.1f+w[1]+w[2]*.7f)/2.8f;for(int g=0;g<4;g++)if(gn[g]){F*L=li[g0[g]+(int)(rf(s)*gn[g])];F z=2*rf(s)-1,ph=6.2831853f*rf(s),r=sqrtf(1-z*z);F l[3]={L[0]+L[3]*r*cosf(ph)-p[0],L[1]+(L[5]>1?0:L[3]*z)-p[1],L[2]+L[3]*r*sinf(ph)-p[2]};F d2=D(l,l),d=sqrtf(d2);for(int k=0;k<3;k++)l[k]/=d;F c=D(l,n);if(c<=0)continue;F f=1;if(L[5]>.5f){F q=l[1];if(q<=.02f)continue;f=L[5]>1.5f?q*q*q:q;}if(hit(p,l,d-L[3]*1.2f-.004f,&tt,1)>=0)continue;o[3+g]+=wm*gn[g]*L[4]*f*c/(d2>.004f?d2:.004f);}}
int main(int c,char**a){FILE*f=fopen(a[1],"rb");int np_,q,sp=atoi(a[3]);fread(&nt,4,1,f);fread(&np,4,1,f);fread(&nl,4,1,f);fread(&np_,4,1,f);t=calloc(nt,sizeof(T));for(int i=0;i<nt;i++){F v[12];fread(v,4,12,f);T*k=t+i;for(int j=0;j<3;j++){k->a[j]=v[j];k->e[j]=v[3+j]-v[j];k->f[j]=v[6+j]-v[j];k->al[j]=v[9+j];}X(k->e,k->f,k->n);F l=sqrtf(D(k->n,k->n));if(l<1e-12f)l=1;for(int j=0;j<3;j++)k->n[j]/=l;}
 for(int i=0;i<np;i++)fread(po[i],4,9,f);for(int i=0;i<nl;i++){fread(li[i],4,7,f);int g=li[i][6];if(!gn[g]++)g0[g]=i;}fread(so,4,3,f);fread(&soE,4,1,f);F*P=malloc(np_*24l);fread(P,24,np_,f);fclose(f);b=malloc(sizeof(N)*(2*nt+4));bau(0,nt);F*O=calloc(np_,28);
 #pragma omp parallel for schedule(dynamic,512)
 for(int i=0;i<np_;i++){unsigned s=(i*2654435761u)^0x9e3779b9u;if(!s)s=1;for(int j=0;j<8;j++)rs(&s);F o[7]={0};for(int k=0;k<sp;k++){F p[3],n[3],w[3]={1,1,1};memcpy(p,P+6l*i,12);memcpy(n,P+6l*i+3,12);for(int z=0;z<5;z++){for(int j=0;j<3;j++)p[j]+=n[j]*.0015f;if(!z)licht(p,n,w,o,&s,1);else{F q[7]={0};licht(p,n,w,q,&s,0);for(int j=0;j<7;j++)o[j]+=q[j]>2.5f?2.5f:q[j];}if(z==4)break;
   F r1=rf(&s),ph=6.2831853f*rf(&s),r=sqrtf(r1),y=sqrtf(1-r1),h[3]={fabsf(n[0])<.8f,fabsf(n[0])>=.8f,0},u[3],v[3];X(h,n,u);F l=1/sqrtf(D(u,u));for(int j=0;j<3;j++)u[j]*=l;X(n,u,v);F d[3];for(int j=0;j<3;j++)d[j]=u[j]*r*cosf(ph)+v[j]*r*sinf(ph)+n[j]*y;F tt;int x=hit(p,d,60,&tt,0);if(x<0)break;T*m=t+x;for(int j=0;j<3;j++){w[j]*=m->al[j];p[j]+=d[j]*tt;n[j]=m->n[j];}if(D(n,d)>0)for(int j=0;j<3;j++)n[j]=-n[j];if(w[0]+w[1]+w[2]<.02f)break;}}
  for(int j=0;j<7;j++)O[7l*i+j]=o[j]/sp;}
 f=fopen(a[2],"wb");fwrite(O,28,np_,f);fclose(f);return 0;}
