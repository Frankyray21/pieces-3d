# Musique et bruitages d'un film de 30 s, entièrement synthétisés et calés sur les plans (120 bpm, 24 i/s).
#   python3 musique.py <id> sortie.wav
import sys, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve, sosfiltfilt
from scipy.io import wavfile
SR=48000; DUR=30.; N=int(SR*DUR); ID,OUT=sys.argv[1:3]
# tonique (demi-tons sous la), mode, caractère rythmique : une couleur par foreuse
STY={'stm-1500':(-7,'min',0),'dr1500-u':(-5,'dor',1),'dr600-mu':(-9,'min',2),'epiroc-diamec-u6':(-2,'lyd',1),'lp12-4845':(-10,'phr',0),
     'cubex-mri-5200':(-8,'min',3),'cubex-mri-6200':(-4,'dor',3),'du311':(-6,'phr',3),'du311-std':(-3,'min',3)}
ton,mode,ry=STY[ID]; ITH=ID.startswith(('cubex','du')); rng=np.random.default_rng(sum(map(ord,ID)))
PROG={'min':[(0,3,7),(-4,0,3),(3,7,10),(-2,2,5)],'dor':[(0,3,7),(5,9,12),(-2,2,5),(0,3,7)],'phr':[(0,3,7),(1,5,8),(-4,0,3),(-2,1,5)],'lyd':[(0,4,7),(2,6,9),(-3,0,4),(-5,-1,2)]}[mode]
A=55*2**(ton/12)
if A<34: A*=2
f=lambda d:A*2**(d/12)
L=np.zeros((N,2)); REV=np.zeros((N,2))
def filt(x,fc,t='low',o=2): return sosfilt(butter(o,np.clip(np.array(fc)/(SR/2),1e-4,.99),t,output='sos'),x,axis=0)
def met(x,t,g=1.,pan=0.,rev=.0):
    i=int(t*SR); x=np.asarray(x); 
    if x.ndim==1: x=np.stack([x*np.cos((pan+1)*np.pi/4),x*np.sin((pan+1)*np.pi/4)],1)*1.2
    if i<0: x=x[-i:]; i=0
    n=min(len(x),N-i); 
    if n<=0: return
    L[i:i+n]+=x[:n]*g; REV[i:i+n]+=x[:n]*g*rev
T=lambda d:np.arange(int(d*SR))/SR
def bruit(d): return rng.standard_normal(int(d*SR))
def scie(fr,d,det=(0,),ph=True):
    t=T(d); o=0
    for q in det:
        p=(fr*2**(q/1200)*t+(rng.random() if ph else 0))%1; o=o+(2*p-1)
    return o/len(det)
def impact(g=1.,gr=38,d=3.6):
    t=T(d); s=np.sin(2*np.pi*(gr*t+60*(1-np.exp(-t*22))/22))*np.exp(-t*1.5); n=filt(bruit(d),2200)*np.exp(-t*7)*.8; c=filt(bruit(d),[2500,9000],'band')*np.exp(-t*28)*.5
    m=sum(np.sin(2*np.pi*fr*t+rng.random()*6)*np.exp(-t*k) for fr,k in((183,3),(271,3.6),(422,4.2),(640,6),(1131,8)))*.10
    return np.tanh((s*1.5+n+c+m)*1.5)*g
def taiko(g=1.,fr=62): 
    t=T(.8); return np.tanh((np.sin(2*np.pi*(fr*t+fr*.9*(1-np.exp(-t*30))/30))*np.exp(-t*6.5)+filt(bruit(.8),900)*np.exp(-t*38)*.7)*1.8)*g
def metal(g=1.,k=0):
    t=T(.9); r=np.random.default_rng(k); fs=r.uniform(380,3600,7); return (sum(np.sin(2*np.pi*q*t)*np.exp(-t*r.uniform(8,24)) for q in fs)/5+filt(bruit(.9),3500,'high')*np.exp(-t*70)*.4)*g
def cymb(d=.09): t=T(d); return filt(bruit(d),7500,'high')*np.exp(-t*55)
def monte(d,g=1.):  # montée : bruit filtré et dents de scie qui grimpent
    t=T(d); u=t/d; n=bruit(d); o=np.zeros_like(n); nb=30; e=len(n)//nb
    for i in range(nb+1):
        a=n[i*e:(i+2)*e]
        if len(a)<8: continue
        o[i*e:i*e+len(a)]+=(filt(a,[200*20**(i/nb),500*20**(i/nb)],'band')*np.hanning(len(a)+2)[1:-1]*2)
    ph=np.cumsum(A*2*2**(2.*u**1.6))/SR; s=((ph%1)*2-1+((ph*1.007)%1)*2-1)*.5; return (filt(o,3200)*.42*u**2+filt(s,2200)*u**2.*.75)*g
def accord(ds,d,coupe=1200,att=.6,rel=1.2,oct=(1,2),g=1.):
    t=T(d); e=np.minimum(1,t/att)*np.minimum(1,np.maximum(0,(d-t)/rel)); G=np.zeros(len(t)); D=G.copy()
    for q in ds:
        for o in oct: G+=scie(f(q)*o*2,d,(-9,4,13)); D+=scie(f(q)*o*2,d,(9,-4,-13))
    x=np.stack([G,D],1)/len(ds)/len(oct); return filt(x,coupe)*e[:,None]*g
def choeur(ds,d,g=1.):
    t=T(d); e=np.minimum(1,t/1.2)*np.minimum(1,(d-t)/2.); o=np.zeros((len(t),2))
    for q in ds:
        for c in(0,1):
            v=1+.004*np.sin(2*np.pi*(4.6+rng.random())*t+rng.random()*6); s=((np.cumsum(f(q)*4*v)/SR)%1)*2-1; o[:,c]+=sum(filt(s,[a*.85,a*1.15],'band')*k for a,k in((650,1.),(1080,.6),(2700,.25)))
    return o*e[:,None]*g/len(ds)
def cuivre(q,d,g=1.):
    t=T(d); e=np.minimum(1,t/.05)*np.exp(-t*.55)*np.minimum(1,(d-t)/.25); s=scie(f(q),d,(-7,0,8))+.7*scie(f(q)*2,d,(-5,6)); n=len(s); b=filt(s,320)*.8+filt(s,2100)*np.exp(-t*2.3)[:n]; return np.tanh(b*2.2)*e*g
# ---- 0-4 s : l'éveil
t=T(10.4); dr=(np.sin(2*np.pi*A*t)+.5*np.sin(2*np.pi*A*2.003*t)+.35*filt(scie(A,10.4,(-6,7)),180+0))*np.minimum(1,t/2.)*np.minimum(1,(10.4-t)/.35); met(dr,0,.24,rev=.1)
met(filt(bruit(10.2),[90,420],'band')*(.5+.5*np.sin(2*np.pi*.13*T(10.2)))*np.minimum(1,T(10.2)/1.5),0,.10,rev=.3)
for i,q in enumerate((0.,2.)): met(impact(.45,44,2.6),q,.55,rev=.35)
for i in range(8): met(metal(1.,40+i%3),i*.5+.02,.045+.012*i,(-.6,.5,.1)[i%3],rev=.6)
met(filt(scie(f(PROG[0][1])*8,3.8,(-5,6)),900)*np.minimum(1,T(3.8)/3)*np.minimum(1,(3.8-T(3.8))/.4),.1,.05,rev=.8)
# ---- 4-10 s : l'assemblage, percussions mécaniques qui accélèrent
met(monte(6.,1.),4.,.36,rev=.15); met(impact(.6,42,2.4),4.,.6,rev=.3)
x=4.
k=0
while x<9.72:
    u=(x-4)/6; pas=.5 if u<.33 else .25 if u<.72 else .125; met(metal(1.,k%5+7),x,.10+.13*u,rng.uniform(-.8,.8),rev=.35)
    if k%2==0 or u>.6: met(taiko(1.,58+20*u),x,.16+.30*u,rev=.12)
    met(cymb(),x+pas/2,.05+.1*u,.3); x+=pas; k+=1
for i in range(12): b=4+i*.5; met(np.tanh(filt(scie(f(PROG[(i//4)%4][0]),.24,(-6,6)),500+130*i)*3)*np.exp(-T(.24)*7),b,.16+.012*i); met(np.tanh(filt(scie(f(PROG[(i//4)%4][0]),.24,(-6,6)),500+130*i)*3)*np.exp(-T(.24)*7),b+.25,.12+.012*i)
# souffle inversé puis silence d'un quart de temps
w=filt(bruit(.9),3000)*np.linspace(0,1,int(.9*SR))**3; met(w,9.05,.35)
# ---- 10-16 s : la place de travail (grand thème)
met(impact(1.25,34,4.5),10.,1.,rev=.35)
MOT={0:(0,.75,1.5),1:(0,.5,1.25,1.5),2:(0,.75,1.,1.75),3:(0,.25,.75,1.,1.5)}[ry]
def rythme(t0,t1,g=1.,double=False):
    x=t0
    while x<t1-.01:
        for q in MOT: 
            if x+q<t1: met(taiko(1.,54 if q==0 else 70),x+q,.52*g,rng.uniform(-.25,.25),rev=.16)
        for q in np.arange(0,2,.25): 
            if x+q<t1: met(cymb(.07),x+q,(.13 if q%.5 else .07)*g,.35 if q%.5 else -.3)
        for q in(.5,1.5): 
            if x+q<t1: c=filt(bruit(.35),[700,6000],'band')*np.exp(-T(.35)*13); met(np.tanh(c*1.6),x+q,.24*g,rev=.35)
        if double:
            for q in np.arange(0,2,.125):
                if x+q<t1: met(taiko(1.,95),x+q,.13*g,rng.uniform(-.7,.7),rev=.1)
        x+=2
rythme(10.,16.)
for i in range(3):
    c=PROG[i%4]; b=10+2*i; met(cuivre(c[0],1.9),b,.44,rev=.25); met(cuivre(c[0]+12,1.9),b,.14,-.3,rev=.3); met(accord(c,2.15,2400,.08,.3),b,.50,rev=.35)
    for j in range(8): met(np.tanh(filt(scie(f(c[0]),.23,(-7,7)),900)*2.5)*np.exp(-T(.23)*6),b+j*.25,.20)
mel=[(0,7),(1.,10),(1.5,12),(2.,8),(3.,7),(4.,3),(4.5,5),(5.,7)]
for a,(q,n_) in enumerate(mel): d=(mel[a+1][0] if a+1<len(mel) else 6)-q; met(accord((n_,),d+.15,3000,.04,.15,(2,)),10+q,.30,rev=.6)
# ---- 16-23 s : la plongée
met(filt(bruit(1.6),1200)*np.sin(np.pi*T(1.6)/1.6)**2,15.7,.35,rev=.3); met(monte(6.8,1.),16.1,.40,rev=.1)
met(impact(.7,40,2.),16.,.6,rev=.2); rythme(18.,22.,.78,True)
t=T(6.9); ph=np.cumsum(A*2**(.6*np.sin(2*np.pi*.12*t)*0+t/6.9*.58))/SR; bz=np.tanh(filt(((ph%1)*2-1)+(((ph*1.01)%1)*2-1),700)*1.7); g_=.5+.5*np.sign(np.sin(2*np.pi*(4+4*(t>3.5))*t)); g_=filt(g_,40); met(bz*g_*np.minimum(1,t/1.5),16.,.22,rev=.08)
met(filt(bruit(7.),[60,260],'band')*np.minimum(1,T(7.)/2)*np.minimum(1,(7.-T(7.))/.2),16.,.55,rev=.1)   # grondement de la roche
if ITH: # frappe du marteau fond-de-trou
    x=19.9
    while x<22.95: met(taiko(1.,120)*np.exp(-T(.8)*9),x,.13+.09*(x-19.9),rng.uniform(-.2,.2),rev=.12); met(metal(1.,3)*np.exp(-T(.9)*18),x,.05,rev=.2); x+=.125/1.5 if x>21.5 else .125
else:   # couronne au diamant : sifflement et grain
    t=T(3.1); s=filt(bruit(3.1),[2600,5200],'band')*(.6+.4*np.sin(2*np.pi*13*t))+.35*np.sin(2*np.pi*(880+240*t/3.1)*t)*.4; met(s*(t/3.1)**1.6,19.9,.13,rev=.3)
w=filt(bruit(1.),4000)*np.linspace(0,1,SR)**4; met(w,22.,.42)
# ---- 23-30 s : l'aurore
met(impact(1.2,36,4.),23.,.95,rev=.45)
c=[PROG[0],PROG[1],PROG[2]]
for i,(b,d) in enumerate(((23.,2.6),(25.,2.6),(27.,3.))):
    met(accord(c[i],d,2200,.5,.7,(1,2,4)),b,.52,rev=.6); met(choeur(c[i],d),b,.95,rev=.7); met(np.sin(2*np.pi*f(c[i][0])*T(d))*np.minimum(1,T(d)/.2)*np.minimum(1,(d-T(d))/.6),b,.13)
    met(taiko(1.,50),b,.55,rev=.35)
for q,n_ in((23.,19),(24.,22),(24.5,24),(25.,20),(26.,19),(27.,24)): met(accord((n_,),1.6,4200,.03,1.,(2,)),q,.10,rev=1.)
for i in range(26): q=23.2+rng.random()*5.5; fr=f(rng.choice(PROG[0])+36+12*rng.integers(0,2)); t=T(1.6); met(np.sin(2*np.pi*fr*t)*np.exp(-t*4),q,.022,rng.uniform(-1,1),rev=1.2)
met(impact(.7,36,3.),25.,.55,rev=.5)   # le titre
# ---- bruitages calés à l'image : passage des pièces, anneaux, lampes
for i in range(9): q=4.6+i*.55; d=.6; met(filt(bruit(d),[300,2600],'band')*np.sin(np.pi*T(d)/d)**3,q,.13,-.9 if i%2 else .9,rev=.2)
for i in range(6): met(metal(.6,60+i),10.02+i*.167,.07,-.5+.2*i,rev=.5)
# ---- réverbération, mastérisation
t=T(3.2); ir=np.stack([rng.standard_normal(len(t)),rng.standard_normal(len(t))],1)*(np.exp(-t*2.1)*np.minimum(1,t/.012))[:,None]; ir=filt(filt(ir,5200),180,'high'); ir/=np.sqrt((ir**2).sum(0))
W=np.stack([fftconvolve(REV[:,k],ir[:,k])[:N] for k in(0,1)],1); x=L+W*.8
x=filt(x,30,'high'); x=x*.50+filt(x,220,'high',1)*.75+filt(x,2400,'high',1)*.45; auto=np.interp(np.arange(N)/SR,[0,4,9.9,10,16,16.3,22.9,23,30],[.42,.62,.95,1.15,1.1,.8,1.0,1.15,1.]); x*=auto[:,None]; env=np.sqrt(filt((x**2).mean(1),6,o=1).clip(1e-9)); x*=(np.minimum(1,(.22/env))**.22)[:,None]
x/=np.percentile(np.abs(x),99.7); x=np.tanh(x*1.15)*.89; tt=np.arange(N)/SR; x*=np.minimum(1,np.minimum(tt/.03,(30-tt)/1.6).clip(0))[:,None]
wavfile.write(OUT,SR,(x*32000).astype(np.int16)); print(ID,'rms par segment',[round(float(np.sqrt((x[int(a*SR):int(b*SR)]**2).mean())),3) for a,b in((0,4),(4,10),(10,16),(16,23),(23,30))])
