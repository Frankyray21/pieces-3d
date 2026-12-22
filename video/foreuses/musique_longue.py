# Musique du film long (82 s, sans texte) : ouverture, plongée et aurore de musique.py, et six tableaux mécaniques entre les deux.
#   python3 musique_longue.py stm-1500 sortie.wav
# Coupes (s) : 10 place de travail · 16 moteur et pompes · 25 circuit d'huile · 35 vérin · 43 tête · 53 mandrin (serrage 55,75) · 60 treuil · 68 plongée · 75 aurore
import os
S=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'musique.py'),encoding='utf-8').read().replace('DUR=30.;','DUR=82.;')
P=lambda a,b: S[S.index(a):S.index(b)]
exec(S[:S.index('# ---- 0-4 s')]); exec(P('# ---- 0-4 s','# ---- 16-23 s'))
fen=lambda t,d,a,r: np.minimum(1,t/a)*np.minimum(1,np.maximum(0,(d-t)/r))
souffle=lambda t0,d=.9,g=.32: met(filt(bruit(d),3000)*np.linspace(0,1,int(d*SR))**3,t0-d,g)
def basse(t0,t1,g=.17,co=700):
    x=t0
    while x<t1-.01: c=PROG[int((x-t0)//2)%4][0]; met(np.tanh(filt(scie(f(c),.24,(-6,6)),co)*3)*np.exp(-T(.24)*7),x,g*(1 if round((x-t0)*4)%2==0 else .72)); x+=.25
def arpege(t0,t1,g=.15,pas=.25,co=2600):
    x,i=t0,0
    while x<t1-.01: c=PROG[int((x-t0)//2)%4]; met(accord((c[(0,1,2,1)[i%4]]+(12 if i%8>3 else 0),),.5,co,.01,.3,(2,)),x,g,(-.7,.7,-.3,.3)[i%4],rev=.9); x+=pas; i+=1
def nappe(t0,t1,g=.40,co=1700):
    x,i=t0,0
    while x<t1-.01: d=min(2.,t1-x); met(accord(PROG[i%4],d+.35,co,.25,.45),x,g,rev=.45); x+=2; i+=1
def melodie(t0,notes,fin,g=.26):
    for a,(q,n_) in enumerate(notes): d=(notes[a+1][0] if a+1<len(notes) else fin)-q; met(accord((n_,),d+.15,3000,.04,.15,(2,)),t0+q,g,rev=.6)
def gouttes(t0,t1,g=.12):
    x=t0
    while x<t1: z=T(1.); met(filt(bruit(1.),[250,1800],'band')*np.sin(np.pi*z)**2,x,g,rng.uniform(-.9,.9),rev=.3); x+=1.
# ---- 16-25 s : le moteur démarre, les pistons battent l'huile
souffle(16.); met(impact(.9,40,3.),16.,.8,rev=.3); d=9.3; t=T(d); v=1-np.exp(-t*.8); ph=np.cumsum(58+62*v)/SR
met((filt(((ph*4)%1)*2-1,900)*.35+np.sin(2*np.pi*ph*2)*.6)*fen(t,d,.3,1.2),16.,.075,-.2,rev=.2); met(filt(bruit(d),[500,1500],'band')*(.5+.5*np.sin(2*np.pi*np.cumsum(3+6*v)/SR))**3*fen(t,d,1.,1.),16.,.11,.35,rev=.2)
basse(16.,25.,.17,560); nappe(18.,25.,.26,1100)
for x in np.arange(16.,25.,.5): met(taiko(1.,58),x,.24,rev=.12); met(cymb(),x+.25,.09,.3)
for i in range(18): met(metal(1.,(5,9,7)[i%3])*np.exp(-T(.9)*14),21.5+i*.1944,.045,(-.5,.5,0)[i%3],rev=.3)
# ---- 25-35 s : l'huile court dans les boyaux
souffle(25.); met(impact(.8,42,2.6),25.,.7,rev=.3); arpege(25.,35.,.16); basse(25.,35.,.15,800); gouttes(25.,34.5); nappe(29.,35.,.30,1500)
for x in np.arange(27.,35.,.5): met(taiko(1.,62),x,.30,rng.uniform(-.3,.3),rev=.12); met(cymb(),x+.25,.09,.3)
met(monte(4.,1.),31.,.24,rev=.15)
# ---- 35-43 s : le vérin, le thème s'installe
souffle(35.); met(impact(1.15,34,4.),35.,.95,rev=.35); rythme(35.,43.,.85); nappe(35.,43.,.46,2300)
for i in range(4): met(cuivre(PROG[i%4][0],1.9),35.+2*i,.40,rev=.25)
melodie(35.,[(0,7),(1.,10),(1.5,12),(2.,8),(3.,7),(4.,3),(4.5,5),(5.,7),(6.,10),(7.,14)],8.)
z=T(7.6); met(filt(bruit(7.6),[180,900],'band')*fen(z,7.6,.6,.6),35.3,.13,-.2,rev=.2)
# ---- 43-53 s : la tête, engrenages et chaîne
souffle(43.); met(impact(1.,38,3.),43.,.85,rev=.3); rythme(43.,53.,.95,True); nappe(43.,53.,.44,2500); arpege(48.75,53.,.10,.125,3200)
for i in range(5): met(cuivre(PROG[i%4][0],1.9),43.+2*i,.42,rev=.25); met(cuivre(PROG[i%4][0]+12,1.9),43.+2*i,.13,-.3,rev=.3)
melodie(43.,[(0,12),(1.5,10),(2.,8),(3.,12),(4.,15),(5.,14),(5.5,12),(6.,10),(7.,7),(8.,12),(9.,14)],10.,.28)
for x in np.arange(43.,52.95,.125): met(metal(.8,(5,9)[int(round(x*8))%2])*np.exp(-T(.9)*20),x,.065,(-.4,.4)[int(round(x*8))%2],rev=.2)
# ---- 53-60 s : le mandrin, tout se retient puis claque
met(impact(.6,42,2.),53.,.55,rev=.3); t=T(7.2); met((np.sin(2*np.pi*A*t)+.4*filt(scie(A,7.2,(-6,7)),240))*fen(t,7.2,.1,.3),53.,.20); met(accord(PROG[2],3.,1500,.6,.3),53.,.30,rev=.5)
z=T(.8); met(filt(bruit(.8),2600)*np.exp(-z*4)*np.minimum(1,z/.02),55.05,.20,.3,rev=.4); met(metal(1.3,3),55.73,.40,rev=.5); met(metal(1.,17),55.76,.26,.3,rev=.5); met(impact(.9,46,1.8),55.73,.75,rev=.3)
nappe(56.,60.,.30,1500); basse(56.,60.,.15,600)
for x in np.arange(56.,60.,.25): met(taiko(1.,60),x,.20+.05*(x-56),rng.uniform(-.3,.3),rev=.12); met(cymb(),x+.125,.05,.3)
# ---- 60-68 s : le treuil, le thème revient en entier
souffle(60.); met(impact(1.15,36,4.),60.,.95,rev=.35); rythme(60.,68.,1.); nappe(60.,68.,.46,2500); arpege(60.,68.,.09,.125,3000)
for i in range(4): met(cuivre(PROG[i%4][0],1.9),60.+2*i,.44,rev=.25); met(cuivre(PROG[i%4][0]+12,1.9),60.+2*i,.15,-.3,rev=.3)
melodie(60.,[(0,7),(1.,10),(1.5,12),(2.,15),(3.,14),(4.,12),(5.,10),(5.5,12),(6.,14),(7.,19)],8.,.30)
for x in np.arange(60.,67.95,.25): met(metal(.7,11)*np.exp(-T(.9)*22),x+.125,.05,.5,rev=.2)
# ---- 68-75 et 75-82 s : plongée et aurore du premier film, décalées de 52 s
_m=met
def met(x,t,g=1.,pan=0.,rev=.0): _m(x,t+52.,g,pan,rev)
exec(P('# ---- 16-23 s','# ---- bruitages')); met=_m
exec(P('# ---- bruitages','# ---- réverbération'))
M=S[S.index('# ---- réverbération'):].replace('[0,4,9.9,10,16,16.3,22.9,23,30],[.42,.62,.95,1.15,1.1,.8,1.0,1.15,1.]','[0,4,9.9,10,15.9,16,25,34.9,35,52.9,53,55.7,60,67.9,68,74.9,75,82],[.42,.62,.95,1.15,1.1,1.25,1.3,1.2,1.12,1.15,.80,.85,1.15,1.15,.85,1.0,1.15,1.]').replace('(30-tt)/1.6','(82-tt)/1.8')
M=M.replace('((0,4),(4,10),(10,16),(16,23),(23,30))','((0,4),(4,10),(10,16),(16,25),(25,35),(35,43),(43,53),(53,60),(60,68),(68,75),(75,82))'); exec(M)
