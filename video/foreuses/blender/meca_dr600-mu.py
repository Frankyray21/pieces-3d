# Plans « comment ça marche » de la DR600-MU : films/dr600-mu-long.blend (1 248 images, 52 s : deux angles par mécanisme)
#   blender -b --factory-startup -P meca_dr600-mu.py -- dr600-mu
# Pièces du manuel : P003 compartiment moteur, P005 et P006 roues Brevini, P016 mât, P018 tête XHS, P021 transmission Fairfield,
# mandrin 12HH, P024 treuil. Le dedans du moteur, des pompes et des moteurs hydrauliques est un schéma de principe.
PLANS=dict(M1=(1,216),M2=(217,456),M3=(457,648),M4=(649,888),M5=(889,1056),M6=(1057,1248))
import os; exec(compile(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'atelier.py'),encoding='utf-8').read(),'atelier.py','exec'))
T=Matrix.Translation; Rot=Matrix.Rotation
AX=Matrix(((0,0,1,0),(1,0,0,0),(0,1,0,0),(0,0,0,1))) # axe Y du modèle le long de X ; x du modèle le long de Y, z vers le bas
def rampe(p,v,f0,df):
    """Tours cumulés d'un arbre qui part à l'image f0 et atteint v tours par image en df images."""
    return lambda f:v*(0. if f<f0 else (f-f0)**2/(2*df) if f<f0+df else f-f0-df/2)
print('M1',flush=True)
# ================================================================ M1 : moteur électrique de 100 HP, pompe hydrostatique et pompe auxiliaire en ligne
p='M1'; c=col[p]; Z=.405; g=lot('d6-moteur',c,lambda r:r in('3','9','36','37','27'),T((1.0,0,-.25))); fini(); a0,b0=PLANS[p]
trie(g,[(('3',),FR),(('9','36','37'),F1),(('27',),F2)])
arb=vide('arbre',(0,0,Z),c); sous(cyl('arbre_long',-.80,.62,.018,c,acier),arb); tours=3.6
moteur_elec(p,arb,-.60,.02,.205,Z,tours); ventilo(p,arb,-.665,.17); tour(arb,a0,b0,0,tours)
pompe(p,arb,'A',.205,1.05,Z,tours); pompe(p,arb,'B',.445,.82,Z,tours)
for u,v in((.060,.108),(.118,.166)): sous(tube('mch',u,v,.055,.017,c,laiton),arb)
sous(tube('elast',.106,.120,.050,.020,c,fonce),arb)
print('M2',flush=True)
# ================================================================ M2 : les quatre roues motrices, puis le réducteur Brevini ouvert
p='M2'; c=col[p]; a0,b0=PLANS[p]; CA=96; g=lot('d6-buggy',c); fini(); veh=vide('vehicule',(0,0,0),c); q90=(0,0,-math.pi/2); es=[sous(vide(f'essieu{i}',(x,0,.37),c,q90),veh) for i,x in enumerate((0.,1.377))]
for r,l in g.items():
    t=r.split('/')[0]
    for o in l:
        x_=np.mean([v.co.x for v in o.data.vertices])
        if t in('12-A','12-B','9'):
            sous(o,es[int(x_>.7)],True)
            if t!='9': peint(o,F2)
        else:
            sous(o,veh,True)
            if t=='10': peint(o,laiton)
            elif t=='1': peint(o,FR)
            elif t in('2','15'): peint(o,F1)
            elif t in('5','6','14','3') or r in('7/07-01','7/07-02'): peint(o,F2)
            else: cache(o)
cles(veh,'location',[(a0-1,(-1.15,0,0)),(a0+CA+4,(-.15,0,0))],'LINEAR')
for e in es: suit(e,p,lambda f:-min(1.,(f-a0+1)/(CA+5))*1.0/(2*math.pi*.37))
XR,ZR_=12.,.5; g=lot('d6-roue',c,None,T((XR,0,ZR_))@AX); fini(); rep=vide('repR',(XR,0,ZR_),c)
F0=a0+CA; ne=rampe(p,.021,F0+34,14); nh=lambda f:-ne(f)*18/318; nc=lambda f:-3*nh(f) # solaire A 18 dents, couronnes du moyeu 66 et 60 dents, porte-satellites B fixe
entr,moy,pA,pB=[vide(n,(XR,0,ZR_),c) for n in('entreeR','moyeuR','porteA','porteB')]; suit(entr,p,ne); suit(moy,p,nh); suit(pA,p,nc)
pist=vide('pistonR',(0,0,0),c); resR=vide('ressortsR',(XR-.038,0,ZR_),c); bpy.context.view_layer.update(); LB=.0045; ks=((F0-1,0.),(F0+16,0.),(F0+30,1.),(b0+1,1.))
for r,l in g.items():
    for o in l:
        if r in('A','B','B1','110','108','12','19','37','42','48','43','40'): cache(o); continue
        if r not in('8','64'): tous(o,rep)
        if r in('3','6','4','31','5','7','45','59','44'): sous(o,moy,True)
        elif r in('8','64','27'): sous(o,entr,True)
        elif r in('15','23','25'): sous(o,pist,True)
        elif r=='17': sous(o,resR,True)
train(p,'A',.189,.206,18,24,.0985*2/66,3,entr,moy,pA,ne,nc,rep,nh,.1008); train(p,'B',.154,.179,20,20,.0985*2/60,4,pA,moy,pB,nc,lambda f:0.,rep,nh,.1008)
cles(pist,'location',[(f,(-LB*u,0,0)) for f,u in ks]); cles(resR,'scale',[(f,(1-LB*u/.0185,1,1)) for f,u in ks])
chambre(p,'huileF',.0665,.0745,lambda:XR-.0125+pist.location.x,lambda:XR-.0062,cp(hP,rep),ZR_)
rg=vide('repG',(XR,0,ZR_),c); gerotor(p,rg,-.105,ne); sous(cyl('arbreG',-.125,-.03,.0125,c,acier),entr); sous(tube('carterG',-.165,-.048,.066,.0572,c,F1,64),rg)
print('M3',flush=True)
# ================================================================ M3 : le vérin de rallonge pose le mât au front, puis le vérin d'avance de 40 po tire la table
p='M3'; c=col[p]; a0,b0=PLANS[p]; CA3=96; DX,DZ=-1.2,.42; g=lot('d6-mat',c,lambda r:r.split('/')[0] not in('3','7','10','9'),T((DX,0,DZ))@Matrix(((0,0,1,0),(-1,0,0,0),(0,-1,0,0),(0,0,0,1)))); fini()
mat=vide('mat',(0,0,0),c); char=sous(vide('chariot',(0,0,0),c),mat); fixe=vide('fixe',(0,0,0),c); bpy.context.view_layer.update()
for r,l in g.items():
    t=r.split('/')[0]
    for o in l:
        nv=len(o.data.vertices); x_=np.mean([v.co.x for v in o.data.vertices])-DX
        if t=='11': peint(o,F1)
        elif t=='19': sous(o,mat,True) if x_<1.1 else None
        elif t in('4','12','13','15','16','14'):
            sous(o,char,True)
            if t=='12': peint(o,FR)
            elif r in('4/reste','4/20','4/22/1D','4/44/12','4/44/9','4/44/10','4/44/14','4/38','4/12'): peint(o,F1)
            elif t=='14': pass
            else: cache(o)
        else:
            sous(o,mat,True)
            if t=='1': peint(o,FR)
            elif t=='8': pass
            elif r in('5/22','5/23','5/9','5/10','5/36','2/10','2/3','2/16','2/9') or t=='6': peint(o,F2)
            else: cache(o)
CR,CO_=.40,.96; cles(mat,'location',[(a0-1,(0,0,0)),(a0+10,(0,0,0)),(a0+80,(-CR,0,0)),(b0+1,(-CR,0,0))]); cles(char,'location',[(a0-1,(CO_,0,0)),(a0+CA3+2,(CO_,0,0)),(b0-4,(0,0,0)),(b0+1,(0,0,0))])
verin(p,'avance',0,DZ,DX+1.38,DX+.20,DX+.105,DX+1.31,.041,.0345,.0205,char,mat,False)
verin(p,'rallonge',-.1,DZ,DX+1.50,DX+.785,DX+.54,DX+1.44,.0285,.0235,.0155,fixe,mat,True)
for xx,e,pr in((.095,(0,DZ),mat),(1.62,(-.1,DZ),fixe),(.52,(-.1,DZ),mat)):
    o=tube('oeil',-.045 if e[0]==0 else -.022,.045 if e[0]==0 else .022,.034 if e[0]==0 else .029,.0205 if e[0]==0 else .0162,c,fonce); o.rotation_euler=(0,0,math.pi/2); o.location=(DX+xx,e[0],e[1]); sous(o,pr)
sous(cyl('queue',DX+1.545,DX+1.60,.018,c,fonce),fixe).location=(0,-.1,DZ)
ti=sous(vide('tiges',(0,0,DZ+.45),c),char); tige(p,-2.0,1.5,0,ti,traits=(-1.9,-.2)); suit(ti,p,rampe(p,.045,a0+CA3-6,14))
print('M4',flush=True)
# ================================================================ M4 : la tête XHS ; transmission à deux vitesses, chaîne double de 11 à 23 dents, broche
p='M4'; c=col[p]; a0,b0=PLANS[p]; CA4=120; Y0=1.235; YD=-.25; HT=T((0,0,Y0))@AX; g=lot('d6-tete',c,None,HT); tr=lot('d6-trans',c,None,HT@T((YD,0,.1255))); fini()
W=.019; FS=a0+CA4+42; DS=10 # vitesse du moteur (tours par image), image et durée du changement de rapport
out=[0.]; hi=lambda f:0. if f<FS else 1. if f>FS+DS else ease((f-FS)/DS)
for f in range(a0,b0+3): out.append(out[-1]+W*(1/3.5+(1-1/3.5)*hi(f)))
no=lambda f:out[max(0,min(len(out)-1,f-a0+1))]; nm=lambda f:W*(f-a0+1); npo=lambda f:nm(f)/3.5; nb=lambda f:no(f)*11/23
bro=vide('broche',(0,0,Y0),c); sor,sol,por=[vide(n,(0,YD,Y0),c) for n in('sortieT','solaireT','porteT')]; suit(bro,p,nb); suit(sor,p,no); suit(sol,p,nm); suit(por,p,npo)
for r,l in g.items():
    t=r.split('/')[0]
    for o in l:
        if r in('37','16','18','15','14','10','7','6','5','4','3','2','1','39','43'): sous(o,bro,True)
        elif r=='26': sous(o,sor,True)
        elif r in('13','40','25','27'): pass
        elif r=='reste': peint(o,FR)
        elif r in('12','38','42','20','50'): peint(o,F1)
        elif r in('24','28','31'): peint(o,F2)
        elif r in('44/12','44/9','44/10'): peint(o,F1); sous(o,bro,True)
        elif r in('44/14','44/13'): peint(o,F2)
        else: cache(o)
E_=.000434; XT=lambda px:.1255+(px-235)*E_; repT=vide('repT',(0,YD,Y0),c); bal=vide('baladeur',(0,0,0),c); cole=sous(vide('collier',(0,YD,Y0),c),bal); suit(cole,p,no); bpy.context.view_layer.update(); JB=.0105
sats=[sous(vide(f'satT{i}',(0,111*E_*math.cos(i*2*math.pi/3),-111*E_*math.sin(i*2*math.pi/3)),c),por) for i in range(3)]; bpy.context.view_layer.update(); cs=[s.matrix_world.translation.copy() for s in sats]
for s in sats: suit(s,p,lambda f:-(nm(f)-npo(f))*24/18)
for r,l in tr.items():
    for o in l:
        if r in('16','14','1G','10','7','8','6'): cache(o); continue
        ce=V(np.mean([list(v.co) for v in o.data.vertices],axis=0)); entier=r in('1A','5','2E','2D','2C','2B')
        if not entier: tous(o,repT)
        if r=='1A': sous(o,sor,True)
        elif r in('5','13','11'): sous(o,sol,True)
        elif r=='2E': peint(o,laiton); sous(o,sats[min(range(3),key=lambda i:(cs[i]-V((0,ce.y,ce.z))).length)],True)
        elif r in('2A','2D','2C','2B','2F','2G'): sous(o,por,True)
        elif r in('3K','3J','3L','3M','3P','3N'): sous(o,cole,True)
        elif r.startswith('3'): sous(o,bal,True)
cles(bal,'location',[(a0-1,(-JB,0,0)),(FS,(-JB,0,0)),(FS+DS,(0,0,0)),(b0+1,(0,0,0))]); r0,r1=175*E_,199*E_
def ch2(n,u,v,m,actif): # l'huile change de côté au moment du passage
    z=lambda q:(lambda:(q() if actif(bpy.context.scene.frame_current) else u())); chambre(p,n,r0,r1,u,z(v),cp(m,repT),Y0,YD)
bas=(lambda:XT(371),lambda:XT(417)+bal.location.x); haut=(lambda:XT(457)+bal.location.x,lambda:XT(491)); av=lambda f:f<FS-4; ap=lambda f:f>=FS-4
ch2('hb1',*bas,hR,av); ch2('hb2',*bas,hP,ap); ch2('hh1',*haut,hP,av); ch2('hh2',*haut,hR,ap)
mot=moteur_brise(p,vide('repMo',(.345,YD,Y0),c),W*(b0-a0+2)); sous(cyl('entreeT',XT(570),.30,34*E_,c,acier),sol)
rc=lambda n:.0254/2/math.sin(math.pi/n); chaine(p,'double',0,Y0,rc(23),YD,Y0,rc(11),vide('repCh',(.012,0,0),c),.0254,.0115,.0118,.0079,nb,(-.0146,.0146))
tige(p,-1.6,1.1,0,bro)
print('M5',flush=True)
# ================================================================ M5 : le mandrin Boyles 12HH ; dix-huit ressorts serrent, l'huile desserre
mandrin_boyles('M5')
print('M6',flush=True)
# ================================================================ M6 : le treuil à câble ; chaîne de 14 à 60 dents, vis à filets croisés, moteur en bout
p='M6'; c=col[p]; a0,b0=PLANS[p]; TZ=.30; g=lot('d6-treuil',c,None,T((0,0,TZ))); fini(); VY,VZ=-.05,TZ+.225; tam,vm,gui=vide('tambour',(0,0,TZ),c),vide('visE',(0,VY,VZ),c),vide('guide',(0,0,0),c); bpy.context.view_layer.update()
for r,l in g.items():
    for o in l:
        if r in('21','12','15'): sous(o,tam,True)
        elif r in('8/11','16','26','24','22','20','17','30'): sous(o,vm,True)
        elif r.startswith('8/') and r[2:] in('16','17','10','9','1','5','4','8','7','13-A','2','22','3','13-B'): sous(o,gui,True)
        elif r in('3','4','25'): peint(o,F1)
        elif r in('13','8/20','8/21'): peint(o,F2)
        elif r in('10','23','11','27','8/12','8/15'): pass
        else: cache(o)
nT=5.; nV=nT*14/60; tour(tam,a0,b0,0,nT); tour(vm,a0,b0,0,nV); rs=lambda n:.0127/2/math.sin(math.pi/n)
chaine(p,'rs40',VY,VZ,rs(60),0,TZ,rs(14),vide('repR',(-.262,0,0),c),.0127,.0052,.0057,.0039,nV)
cable(p,tam,.137,.163,.086); br=cyl('brin',0,2.6,.0032,c,mCab,12); br.rotation_euler=(0,-math.pi/2,0); dG=nV*.030; yc=-.1337
cles(gui,'location',[(a0-1,(0,0,0)),(b0+1,(dG,0,0))],'LINEAR'); cles(br,'location',[(a0-1,(-.115,yc,TZ)),(b0+1,(-.115+dG,yc,TZ))],'LINEAR')
gerotor(p,vide('repGe',(0,0,TZ),c),.375,nT); sous(cyl('arbreH',.20,.40,.0125,c,acier),tam)
# ---------------------------------------------------------------- décor, lumières, caméras
studio()
trio('M1',(-.05,0,.40),40,1.1,1,True); trio('M2',(.4,0,.5),150,2.2,1,True); trio('M2',(XR+.05,0,ZR_),14,.62); trio('M3',(-.4,0,.6),80,1.5); trio('M4',(.05,-.12,Y0),32,.85); trio('M5',(.17,0,Y0),18,.66); trio('M6',(0,0,.42),30,.9)
termine((('M1',132,lerpc((-1.65,-1.30,1.05),(.95,-.95,.85),(-.45,0,.42),(.30,0,.40),32,42,.25),4.), ('M1',216,lerpc((-.18,-.60,.80),(.92,-.42,.66),(.20,0,.405),(.38,0,.405),46,50),5.6),
  ('M2',CA,lerpc((-2.7,-2.9,1.75),(1.5,-3.2,1.35),(-.2,0,.42),(.65,0,.42),32,34,.2),8.), ('M2',240,lerpc((XR+.62,-.60,ZR_+.42),(XR-.28,-.66,ZR_+.50),(XR+.05,0,ZR_+.01),(XR+.06,0,ZR_+.02),50,56),5.6),
  ('M3',CA3,lerpc((.75,-1.75,1.30),(-.60,-1.60,1.20),(-.05,-.05,.50),(-.40,-.05,.50),30,32,.1),5.6), ('M3',192,lerpc((.55,-1.25,1.30),(-1.45,-1.35,1.20),(.45,0,.55),(-.75,0,.52),30,32),5.6),
  ('M4',CA4,lerpc((-.95,-1.10,1.75),(.75,-1.15,1.72),(-.02,-.10,Y0),(.10,-.16,Y0),36,38,.1),5.6), ('M4',240,lerpc((.62,-.82,1.62),(-.02,-.80,1.66),(.22,YD,Y0+.01),(.21,YD,Y0+.01),50,58),5.6),
  ('M5',92,lerpc((-.42,-.78,1.62),(-.05,-.72,1.56),(.15,0,Y0),(.17,0,Y0),46,50),5.6), ('M5',168,lerpc((.05,-.62,1.55),(.66,-.42,1.48),(.20,-.01,Y0+.015),(.23,-.01,Y0+.015),50,54),5.6),
  ('M6',100,lerpc((-1.25,-1.10,1.02),(.55,-1.35,.95),(-.05,0,.38),(.03,0,.38),36,38),5.6), ('M6',192,lerpc((-.95,-.52,.78),(-.55,-.80,.82),(-.20,-.04,.42),(-.08,-.06,.42),38,40),5.6)),'dr600-mu-long')
