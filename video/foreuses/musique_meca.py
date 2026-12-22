# Musique de la version « comment ça marche » : mêmes instruments que musique.py, partition calée sur les cinq coupes.
#   python3 musique_meca.py stm-1500 sortie.wav
# Coupes (s) : 2 moteur et pompes · 6 circuit d'huile · 10 vérin · 14 tête · 18 mandrin (serrage à 19,33) · 21 plongée · 24 aurore
import os
S=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'musique.py'),encoding='utf-8').read()
exec(S[:S.index('# ---- 0-4 s')])
fen=lambda t,d,a,r: np.minimum(1,t/a)*np.minimum(1,np.maximum(0,(d-t)/r))
# ---- 0-2 s : l'éveil
t=T(2.2); met((np.sin(2*np.pi*A*t)+.35*filt(scie(A,2.2,(-6,7)),180))*fen(t,2.2,.5,.2),0,.26,rev=.1); met(impact(.5,44,2.4),0.,.55,rev=.35)
for i in range(4): met(metal(1.,40+i%3),i*.5+.02,.06,(-.6,.5,.1)[i%3],rev=.6)
met(filt(bruit(.9),3000)*np.linspace(0,1,int(.9*SR))**3,1.1,.30)
# ---- 2-6 s : le moteur démarre, les neuf pistons battent l'huile
met(impact(.8,40,2.8),2.,.75,rev=.3)
d=8.2; t=T(d); v=1-np.exp(-t*.9); ph=np.cumsum(58+62*v)/SR
met((filt(((ph*4)%1)*2-1,900)*.35+np.sin(2*np.pi*ph*2)*.6)*fen(t,d,.3,1.6),2.,.085,-.2,rev=.2)              # ronflement électrique
met(filt(bruit(d),[500,1500],'band')*(.5+.5*np.sin(2*np.pi*np.cumsum(3+6*v)/SR))**3*fen(t,d,1.,1.5),2.,.13,.35,rev=.2)  # débit des pompes
def basse(t0,t1,g=.17,co=700):
    x=t0
    while x<t1-.01:
        c=PROG[int((x-2)//2)%4][0]; met(np.tanh(filt(scie(f(c),.24,(-6,6)),co)*3)*np.exp(-T(.24)*7),x,g*(1 if round(x*4)%2==0 else .75)); x+=.25
basse(2.,6.,.15,520); basse(6.,10.,.18,850)
for x in np.arange(2.,6.,.5): met(taiko(1.,58),x,.20+.03*(x-2),rev=.12); met(cymb(),x+.25,.08,.3)
# ---- 6-10 s : l'huile court dans les boyaux
met(impact(.7,42,2.2),6.,.6,rev=.3); met(monte(4.,1.),6.,.26,rev=.15)
for i in range(16): met(accord((PROG[(i//8)%4][(0,1,2,1)[i%4]]+(12 if i%8>3 else 0),),.5,2600,.01,.3,(2,)),6+i*.25,.16,(-.7,.7,-.3,.3)[i%4],rev=.9)
for i in range(4): z=T(1.); met(filt(bruit(1.),[250,1800],'band')*np.sin(np.pi*z)**2,6.+i,.16,(-.9,.9)[i%2],rev=.3)
for x in np.arange(6.,9.7,.25): met(taiko(1.,62+3*(x-6)),x,(.30 if round(x*4)%2==0 else .14)+.03*(x-6),rng.uniform(-.4,.4),rev=.12); met(cymb(),x+.125,.07,.3)
met(filt(bruit(.9),3000)*np.linspace(0,1,int(.9*SR))**3,9.05,.35)
# ---- 10-18 s : le grand thème, vérin puis chaîne
MOT=(0,.75,1.5)
def rythme(t0,t1,g=1.,double=False):
    x=t0
    while x<t1-.01:
        for q in MOT:
            if x+q<t1: met(taiko(1.,54 if q==0 else 70),x+q,.52*g,rng.uniform(-.25,.25),rev=.16)
        for q in np.arange(0,2,.25):
            if x+q<t1: met(cymb(.07),x+q,(.13 if q%.5 else .07)*g,.35 if q%.5 else -.3)
        for q in(.5,1.5):
            if x+q<t1: met(np.tanh(filt(bruit(.35),[700,6000],'band')*np.exp(-T(.35)*13)*1.6),x+q,.24*g,rev=.35)
        if double:
            for q in np.arange(0,2,.125):
                if x+q<t1: met(taiko(1.,95),x+q,.13*g,rng.uniform(-.7,.7),rev=.1)
        x+=2
met(impact(1.2,34,4.),10.,.95,rev=.35); met(impact(.9,38,3.),14.,.75,rev=.3); rythme(10.,18.)
for i in range(4):
    c=PROG[i%4]; b=10+2*i; met(cuivre(c[0],1.9),b,.44,rev=.25); met(cuivre(c[0]+12,1.9),b,.14,-.3,rev=.3); met(accord(c,2.15,2400,.08,.3),b,.48,rev=.35)
    for j in range(8): met(np.tanh(filt(scie(f(c[0]),.23,(-7,7)),900)*2.5)*np.exp(-T(.23)*6),b+j*.25,.20)
mel=[(0,7),(1.,10),(1.5,12),(2.,8),(3.,7),(4.,3),(4.5,5),(5.,7),(6.,10),(7.,14)]
for a,(q,n_) in enumerate(mel): d=(mel[a+1][0] if a+1<len(mel) else 8)-q; met(accord((n_,),d+.15,3000,.04,.15,(2,)),10+q,.30,rev=.6)
z=T(3.4); met(filt(bruit(3.4),[180,900],'band')*fen(z,3.4,.4,.5),10.3,.17,-.2,rev=.2)       # l'huile pousse le vérin
for x in np.arange(14.,17.95,.125): met(metal(.8,(5,9)[int(round(x*8))%2])*np.exp(-T(.9)*20),x,.075,(-.4,.4)[int(round(x*8))%2],rev=.2)   # la chaîne
# ---- 18-21 s : le mandrin, tout se retient puis claque
met(impact(.6,42,2.),18.,.55,rev=.3); t=T(3.2); met((np.sin(2*np.pi*A*t)+.4*filt(scie(A,3.2,(-6,7)),240))*fen(t,3.2,.1,.3),18.,.22)
z=T(.8); met(filt(bruit(.8),2600)*np.exp(-z*4)*np.minimum(1,z/.02),18.85,.20,.3,rev=.4)
met(metal(1.3,3),19.33,.40,rev=.5); met(metal(1.,17),19.36,.26,.3,rev=.5); met(impact(.9,46,1.8),19.33,.75,rev=.3)
for x in np.arange(19.5,21.,.25): met(taiko(1.,60),x,.26+.12*(x-19.5),rng.uniform(-.3,.3),rev=.12)
met(accord(PROG[2],3.,1500,.6,.3),18.,.30,rev=.5)
# ---- 21-24 s : la plongée
met(impact(.7,40,2.),21.,.6,rev=.2); met(monte(2.95,1.),21.,.42,rev=.1); rythme(21.,23.,.8,True)
t=T(2.95); ph=np.cumsum(A*2**(t/2.95*.58))/SR; bz=np.tanh(filt(((ph%1)*2-1)+(((ph*1.01)%1)*2-1),700)*1.7)*filt(.5+.5*np.sign(np.sin(2*np.pi*8*t)),40); met(bz*np.minimum(1,t/.2),21.,.22,rev=.08)
s=filt(bruit(2.95),[2600,5200],'band')*(.6+.4*np.sin(2*np.pi*13*t))+.35*np.sin(2*np.pi*(880+240*t/3.)*t)*.4; met(s*(t/2.95)**1.3,21.,.13,rev=.3)
met(filt(bruit(1.),4000)*np.linspace(0,1,SR)**4,23.,.42)
# ---- 24-30 s : l'aurore, puis le titre à 25,9 s
i0=S.index('# ---- 23-30 s'); i1=S.index('# ---- bruitages calés'); _met=met
def met(x,t,g=1.,pan=0.,rev=.0): _met(x,t+(.9 if t==25. else 1.),g,pan,rev)
exec(S[i0:i1]); met=_met
# ---- réverbération, mastérisation
M=S[S.index('# ---- réverbération'):].replace('[0,4,9.9,10,16,16.3,22.9,23,30],[.42,.62,.95,1.15,1.1,.8,1.0,1.15,1.]','[0,2,6,9.9,10,17.9,18,19.3,21,23.9,24,30],[.45,.66,.8,.95,1.12,1.12,.72,.85,.9,1.0,1.15,1.]').replace('((0,4),(4,10),(10,16),(16,23),(23,30))','((0,2),(2,6),(6,10),(10,14),(14,18),(18,21),(21,24),(24,30))')
exec(M)
