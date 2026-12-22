# Plans « comment ça marche » de la Diamec Smart 6 : films/epiroc-diamec-u6-long.blend (1 248 images, 52 s : deux angles par mécanisme)
#   blender -b --factory-startup -P meca_epiroc-diamec-u6.py -- epiroc-diamec-u6
# Pièces des manuels : P04 groupe PU6E (moteur électrique, pompe principale et pompe de service en ligne), P02 unité de forage (positionneur,
# rotation 80CC, porte-tige à ouverture hydraulique et fermeture au gaz), P03 manipulateur de tiges RHS, P01 l'ensemble et ses boyaux.
# Aucun manuel ne montre l'intérieur : moteur, pompes, engrenages, coins du porte-tige et actionneur rotatif sont des schémas de principe.
PLANS=dict(M1=(1,216),M2=(217,456),M3=(457,648),M4=(649,888),M5=(889,1056),M6=(1057,1248))
import os; exec(compile(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'atelier.py'),encoding='utf-8').read(),'atelier.py','exec'))
T=Matrix.Translation; Rot=Matrix.Rotation; rad=math.radians
def rampe(p,v,f0,df): return lambda f:v*(0. if f<f0 else (f-f0)**2/(2*df) if f<f0+df else f-f0-df/2)
def part(f,a,b): return ease(min(1.,max(0.,(f-a)/(b-a))))
diag=lambda a,b:float(np.linalg.norm(b-a))
print('M1',flush=True)
# ================================================================ M1 : le groupe PU6E ; un moteur électrique, deux pompes en ligne
p='M1'; c=col[p]; a0,b0=PLANS[p]; Z=.356; g=lot('e6-groupe',c,None,Rot(math.pi,4,'Z')); fini(); tours=3.9
for r,l in g.items():
    for o in l:
        if r in('B','A'): cache(o) if r=='B' else peint(o,F2)
        elif r=='D': peint(o,FR)
        elif r=='C':
            for q in eclats(o,lambda m,u,v,s:None if (m[0]>.3 and m[2]<.62) or diag(u,v)<.05 else 'c').values(): peint(q,F2)
        else: peint(o,F1)
arb=vide('arbre',(0,0,Z),c); sous(cyl('arbre_long',-.80,.76,.018,c,acier),arb); moteur_elec(p,arb,-.60,-.02,.192,Z,tours); ventilo(p,arb,-.685,.165); tour(arb,a0,b0,0,tours)
incl=lambda f:rad(3+14*part(f,a0+25,a0+80)-8*part(f,a0+165,a0+195))
pompe(p,arb,'V',.36,.98,Z,tours,incl); pompe(p,arb,'S',.60,.66,Z,tours)
for u,v in((.13,.18),(.195,.245)): sous(tube('mch',u,v,.055,.017,c,laiton),arb)
sous(tube('elast',.180,.195,.050,.020,c,fonce),arb)
print('M2',flush=True)
# ================================================================ M2 : l'huile, du groupe au capot des vannes, puis à chaque vérin et chaque moteur
p='M2'; c=col[p]; g=lot('epiroc-diamec-u6',c); fini(); bo=[]
for r,l in g.items():
    for o in l:
        if r in('1/15','6','2/J'): bo.append(o)
        elif r in('2/T',): pass
        elif r in('1/1','2/A','1/6'): peint(o,FR)
        elif r in('1/5','1/2','1/3','1/12','2/B','3/D','3/C'): peint(o,F1)
        elif len(o.data.vertices)>300: peint(o,F2)
        else: cache(o)
# plaque du capot des vannes : (x, y, z) et sens, d'après boyaux du modèle
PR=[((-.008,.575,.655),0),((-.008,.575,.605),0),((-.008,.575,.535),1),((-.008,.505,.61),0),((-.008,.505,.56),0),((-.008,.505,.50),1),((-.008,.45,.605),1),((-.008,.45,.555),0),((-.008,.45,.505),0),((-.008,.395,.62),0),((-.008,.395,.575),1),((-.008,.335,.62),0),((-.008,.335,.575),1),((-.008,.335,.375),0),((-.008,.335,.325),1),((-.72,.25,.50),0),((-.72,.25,.43),1),((-.86,.25,.42),0),((-.86,.25,.35),1),((-.79,.25,.54),0),((-.79,.25,.47),1)]
def classe(u,v):
    h,b=(u,v) if u[2]>v[2] else (v,u)
    if max(u[1],v[1])>1.4 and max(u[0],v[0])<.80 and h[2]<.7: z=u if u[1]>v[1] else v; return (z,z[2]<.51,0.) if z[2]>.45 else None # pression et retour, du groupe au capot
    if u[1]<-.3 and v[1]<-.3 and min(u[0],v[0])>-.7: return b,int(round(h[2]*30+h[0]*33))%2,3.7 # du coffret du manipulateur à ses vérins
    if max(u[0],v[0])>1.2 or (min(u[1],v[1])<-.4 and max(u[2],v[2])<.6 and any(abs(z[2]-.413)<.02 for z in(u,v))): return None # câbles électriques
    d=[(min(np.linalg.norm(z-np.array(q)) for q,_ in PR),i) for i,z in enumerate((u,v))]; k=min(d)[1]; z=(u,v)[k]
    if min(d)[0]>.075: return None
    q,rt=min(PR,key=lambda w:np.linalg.norm(z-np.array(w[0]))); w=(v,u)[k]
    return (w,rt,0.) if w[1]>1.2 else (z,rt,1.9)
boyaux(p,bo,classe,7.2)
print('M3',flush=True)
# ================================================================ M3 : le positionneur ; deux vérins lèvent le bras, un vérin bascule la glissière
p='M3'; c=col[p]; a0,b0=PLANS[p]; CA3=100; PX,PZ,LB=.11,.32,1.188; g=lot('e6-foreuse',c); fini(); B0,I0=rad(30.8),rad(55)
br=lambda x,z,b:(PX+x*math.cos(b)+z*math.sin(b),PZ-x*math.sin(b)+z*math.cos(b)); te=lambda b:br(-LB,0,b)
def bc(x,z,b,i): t=te(b); return (t[0]+x*math.cos(i)-z*math.sin(i),t[1]+x*math.sin(i)+z*math.cos(i))
Bf=lambda f:rad(16)+rad(20)*part(f,a0+2,a0+CA3*.55)-rad(8)*part(f,a0+CA3+4,a0+CA3+44)+rad(9)*part(f,a0+CA3+50,b0)
If=lambda f:rad(60)*part(f,a0+CA3*.22,a0+CA3*.95)-rad(30)*part(f,a0+CA3+4,a0+CA3+46)+rad(26)*part(f,a0+CA3+50,b0)
bras=vide('bras',(PX,0,PZ),c,(0,B0,0)); bx,bz=te(B0); ber=vide('berceau',(bx,0,bz),c,(0,-I0,0)); rot=sous(vide('rotation',(0,0,0),c),ber); bpy.context.view_layer.update()
A1,A2=(PX-.232,PZ-.034),br(-.33,-.16,B0); AXV=[(np.array((A1[0],s*.105,A1[1])),np.array((br(-.768,-.13,B0)[0],s*.105,br(-.768,-.13,B0)[1]))) for s in(-1,1)]+[(np.array((A2[0],0,A2[1])),np.array((bc(-.224,-.066,B0,I0)[0],0,bc(-.224,-.066,B0,I0)[1])))]
MiB=np.array(bras.matrix_world.inverted())
def tri(m,u,v,s):
    for A,B in AXV:
        d=B-A; L=np.linalg.norm(d); d=d/L; t=(s-A)@d; h=np.linalg.norm(s-A-np.outer(t,d),axis=1)
        if h.max()<.125 and t.min()>-.06 and t.max()<L+.05 and .03<(t.min()+t.max())/2/L<.97: return None
    q=s@MiB[:3,:3].T+MiB[:3,3]
    if q[:,0].min()>-1.27 and q[:,0].max()<.09 and (q[:,2].min()>-.125 or q[:,0].min()>-.90): return 'bras'
    return 'ber'
for r,l in g.items():
    for o in l:
        if r=='12':
            for k,q in eclats(o,tri).items(): sous(q,bras if k=='bras' else ber,True); peint(q,FR if k=='bras' else F1)
        elif r in('1','14','9','10','4'): sous(o,ber,True); peint(o,F1 if r in('1','4') else F2)
        elif r=='2': sous(o,rot,True)
        elif r=='3': sous(o,ber,True)
        elif r=='8': sous(o,bras,True); peint(o,F2)
        elif r in('6','13'): peint(o,F1 if r=='13' else F2)
        elif r=='5': peint(o,F2)
        else: cache(o)
rot.location=(0,0,0); cles(rot,'location',[(a0-1,(.75,0,0)),(a0+60,(.75,0,0)),(a0+CA3,(-.55,0,0)),(a0+CA3+20,(-.55,0,0)),(b0+1,(.4,0,0))])
for f in images(p):
    b,i=Bf(f),If(f); t=te(b); bras.rotation_euler.y=b; ber.location=(t[0],0,t[1]); ber.rotation_euler.y=-i
    bras.keyframe_insert('rotation_euler',index=1,frame=f); ber.keyframe_insert('location',frame=f); ber.keyframe_insert('rotation_euler',index=1,frame=f)
mV=simple('vert_sombre',(.055,.058,.064),.8,.34)
for s in(-1,1): verin_libre(p,f'lev{s}',lambda f,s=s:(A1[0],s*.105,A1[1]),lambda f,s=s:(br(-.768,-.13,Bf(f))[0],s*.105,br(-.768,-.13,Bf(f))[1]),.56,.44,.395,.042,.034,.022,mV,mV,-math.pi/2)
verin_libre(p,'bas',lambda f:(br(-.33,-.16,Bf(f))[0],0,br(-.33,-.16,Bf(f))[1]),lambda f:(bc(-.224,-.066,Bf(f),If(f))[0],0,bc(-.224,-.066,Bf(f),If(f))[1]),.9,.44,.69,.044,.036,.024,mV,mV,-math.pi/2)
print('M4',flush=True)
# ================================================================ M4 : la rotation 80CC ; moteur à pistons à cylindrée variable, engrenages, broche creuse
p='M4'; c=col[p]; a0,b0=PLANS[p]; CA4=120; Z0=1.0; tx,tz=te(B0); GL=T((tx,0,tz))@Rot(-I0,4,'Y')@T((-1.0,0,.524)); YS=-.045; ZM=Z0+.178
g=lot('e6-foreuse',c,lambda r:r=='2',T((0,YS,Z0))@T((-1.12,0,0))@GL.inverted()); fini()
def tri4(m,u,v,s):
    d=diag(u,v); rs=math.hypot(m[1]-YS,m[2]-Z0); rm=math.hypot(m[1],m[2]-ZM)
    if u[0]>.572 and m[2]>Z0+.06: return 'mot' if d>.05 else None
    if v[0]<.245 and rs<.03 and u[2]>Z0-.14: return 'man' if d>.10 else None
    if rs<.03 and v[2]-u[2]<.18: return None
    if d<.07: return None
    return 'boite' if u[0]>.18 and u[2]>Z0-.16 and m[1]<.14 else 'base'
for o in g['2']:
    for k,q in eclats(o,tri4).items(): peint(q,{'mot':F2,'man':F1,'boite':FR,'base':F2}[k])
bro,ab=vide('broche',(0,YS,Z0),c),vide('arbreM',(0,0,ZM),c); W=.020; z1,z2=24,56; E_=math.hypot(.178,.045); md=2*E_/(z1+z2); nm=rampe(p,W,a0+4,24); al=math.atan2(.178,.045); dp=((al+math.pi)/(2*math.pi/z1))%1; f0=al-(2*math.pi/z2)*(.5-dp)
for u,v in((.300,.345),): sous(engr('pignon',z1*md/2,z1,u,v,c,laiton,md*2.0),ab); sous(engr('roue',z2*md/2,z2,u,v,c,acier,md*2.0,ri=.047),bro)
sous(cyl('axeM',.262,.80,.016,c,acier),ab); sous(tube('brocheT',.02,.635,.046,.039,c,acier,72),bro)
for u in(.262,.372,.50): sous(tube('roulM',u,u+.018,.034,.016,c,fonce),ab)
for u in(.245,.385,.535): o=tube('roulB',u,u+.022,.068,.0465,c,fonce); o.location=(0,YS,Z0)
suit(ab,p,nm); suit(bro,p,lambda f:-nm(f)*z1/z2+f0/(2*math.pi)); incl4=lambda f:rad(17)-rad(9.5)*part(f,a0+CA4+45,a0+CA4+80)
pompe(p,ab,'M',.600,.96,ZM,nm,incl4)
tige(p,-1.4,1.7,0,bro,traits=(-.35,-.12,.70,.95))
print('M5',flush=True)
# ================================================================ M5 : le porte-tige ; l'azote pousse le coin et serre, l'huile le recule et desserre
p='M5'; c=col[p]; a0,b0=PLANS[p]; Y5=1.0; XM=.135; g=lot('e6-foreuse',c,lambda r:r=='3',T((0,0,Y5))@T((-XM,0,0))@GL.inverted()); fini()
def tri5(m,u,v,s):
    rs=max(abs(m[1]),abs(m[2]-Y5))
    if diag(u,v)<.045 or (abs(m[0])<.02 and abs(m[1])<.02 and .03<abs(m[2]-Y5)<.08) or (m[1]>.18 and abs(m[2]-Y5)<.02): return None
    return 'c'
for o in g['3']:
    for q in eclats(o,tri5).values(): peint(q,F2)
hN=huile('azote',(.10,.85,.38)); PE=.25; se=lambda f:1.-part(f,a0+50,a0+66)+part(f,a0+112,a0+128)-part(f,a0+146,a0+158); CO=.016
coin=vide('coin',(0,0,Y5),c); mK=simple('coin',(.50,.51,.53),1.,.34)
for s in(-1,1):
    o=prisme('barre',[(-.10,s*.112),(.165,s*.112),(.165,s*(.068-PE*.165)),(-.10,s*(.068+PE*.10))][::s],.042,c,mK); sous(o,coin)
    a=[math.pi/2+t for t in np.linspace(-.72,.72,15)]; mo=sous(vide(f'machoire{s}',(0,0,Y5),c),None); q=[(.0366*math.cos(t),s*.0366*math.sin(t)) for t in a]; o=prisme('mach',(q+[(-.031,s*(.0675+PE*.031)),(.031,s*(.0675-PE*.031))])[::s],.045,c,mBol); sous(o,mo); sous(grains('carb',-.040,.040,.044,.0362,s*math.pi/2,c,mCb),mo)
    for f in images(p): mo.location=(0,0,Y5+s*PE*CO*se(f)); mo.keyframe_insert('location',frame=f)
sous(prisme('traverse',[(.165,-.112),(.182,-.112),(.182,.112),(.165,.112)],.030,c,mK),coin); q90=(0,0,math.pi/2); rep=vide('repG',(0,0,Y5),c,q90); ax=sous(vide('axeG',(0,0,0),c,q90),coin)
sous(cyl('tigeP',.180,.232,.017,c,acier),ax); sous(tourne('pistonG',[(.230,0),(.230,.0528),(.248,.0528),(.248,0)],c,laiton,64),ax); sous(tourne('jointG',[(.236,.05),(.236,.0533),(.242,.0533),(.242,.05)],c,fonce,64),ax)
mF=simple('fut_gaz',(.62,.46,.05),.6,.36); sous(tourne('futG',[(.200,.018),(.200,.066),(.306,.066),(.314,.056),(.314,0),(.298,0),(.298,.0535),(.212,.0535),(.212,.018),(.200,.018)],c,cp(mF,rep),72),rep)
hg=sous(tube('gaz',0,1,.0533,0,c,cp(hN,rep),56),rep); hh=sous(tube('huileG',0,1,.0533,.0172,c,cp(hP,rep),56),rep)
for f in images(p):
    s=se(f)*CO; coin.location=(0,s,Y5); coin.keyframe_insert('location',frame=f)
    for o,u,v in((hg,.2485+s,.2978),(hh,.2122,.2298+s)): o.location.x=u; o.scale.x=v-u; o.keyframe_insert('location',index=0,frame=f); o.keyframe_insert('scale',index=0,frame=f)
tg=vide('tigeT',(0,0,Y5),c); tige(p,-1.5,.17,0,tg,traits=(-.55,.08)); cles(tg,'location',[(a0-1,(.22,0,Y5)),(a0+48,(0,0,Y5)),(a0+129,(0,0,Y5)),(a0+145,(-.09,0,Y5)),(b0+1,(-.09,0,Y5))])
suit(tg,p,lambda f:.012*min(f-a0,48)+.012*max(0,min(f-a0-129,16)))
print('M6',flush=True)
# ================================================================ M6 : le manipulateur RHS ; l'actionneur à piston hélicoïdal balance la tige sur l'axe
p='M6'; c=col[p]; a0,b0=PLANS[p]; CA6=104; ZF=1.05; YP,ZPV=-.72,ZF-.37
g=lot('e6-foreuse',c,lambda r:r in('1','2','3'),T((0,0,ZF))@GL.inverted()); h=lot('e6-rhs',c,None,T((0,0,ZF))); fini()
for r,l in g.items():
    for o in l:
        if r=='2': o.data.transform(T((-.786,0,0)))
        peint(o,FR if r=='1' else F2)
cha=vide('chariotR',(0,0,0),c); pv=sous(vide('pivotR',(0,YP,ZPV),c),cha); XA=(1.802,2.062); bpy.context.view_layer.update()
def tri6(m,u,v,s):
    rp=math.hypot(m[1]-YP,m[2]-ZPV)
    if rp<.07 and XA[0]-.01<m[0]<XA[1]+.045 and v[0]-u[0]<.3: return None
    if abs(m[0]-1.70)<.07 or abs(m[0]-2.93)<.07: return 'bras'
    return 'cha' if 1.5<m[0]<2.2 and m[2]<ZF-.33 and m[1]<-.3 else 'bras'
for r,l in h.items():
    for o in l:
        if r=='A': peint(o,F1)
        elif r=='B':
            for k,q in eclats(o,tri6).items(): sous(q,cha if k=='cha' else pv,True); (peint(q,F2) if k=='cha' else None)
        elif r in('E','F','D','C','T'): sous(o,pv,True)
        elif r in('G','H'): sous(o,cha,True); peint(o,F2)
        else: cache(o)
ang=lambda f:rad(118)*(1-part(f,a0+4,a0+66))+(0. if f<a0+CA6 else rad(46)*part(f,a0+CA6+3,a0+CA6+42)-rad(42)*part(f,a0+CA6+46,b0+1)); tr=lambda f:ang(f)/(2*math.pi); suit(pv,p,tr)
cles(cha,'location',[(a0-1,(0,0,0)),(a0+68,(0,0,0)),(a0+CA6-3,(-.30,0,0)),(a0+CA6,(-.30,0,0)),(a0+CA6+1,(0,0,0)),(b0+1,(0,0,0))],'LINEAR')
ab6=sous(vide('arbreA',(0,0,0),c),pv); ra=actionneur(p,'pivot',(YP,ZPV),XA[0],XA[1],.066,ab6,tr,.26); sous(ra,cha,True)
# ---------------------------------------------------------------- décor, lumières, caméras
studio()
trio('M1',(-.05,0,.40),42,1.1,1,True); trio('M2',(.1,0,.6),420,3.6,1,True); trio('M3',(-.6,0,1.1),520,3.6,1,True); trio('M3',(-.45,0,.55),26,.95); trio('M4',(.35,-.03,Z0+.05),30,.85); trio('M5',(0,.05,Y5),14,.55); trio('M6',(1.9,-.3,ZF),300,3.0,1,True); trio('M6',(1.93,YP,ZPV),7,.42)
aire('grille',V((.55,.55,Y5+.65)),V((0,.12,Y5)),.35,.35,9,(1,.95,.88),('M5',))
termine((('M1',132,lerpc((-1.45,-1.55,1.15),(1.05,-1.45,1.05),(-.12,0,.42),(.08,0,.40),32,34,.2),4.), ('M1',216,lerpc((.05,-.70,.74),(.86,-.58,.62),(.44,0,Z+.01),(.55,0,Z),44,50),5.6),
  ('M2',132,lerpc((3.6,-3.9,2.7),(-2.6,-4.6,2.3),(.35,.1,.6),(-.1,0,.75),34,36,.3),8.), ('M2',240,lerpc((1.55,2.35,1.55),(-1.75,2.5,1.5),(.10,.45,.50),(-.55,.25,.75),40,42,-.2),5.6),
  ('M3',CA3,lerpc((-3.4,-4.3,1.5),(.9,-4.9,1.7),(-.35,0,1.05),(-.45,0,1.30),38,34),8.), ('M3',192,lerpc((-1.25,-1.55,.62),(.45,-1.60,1.02),(-.46,-.05,.55),(-.50,-.05,.60),44,48),5.6),
  ('M4',CA4,lerpc((-.75,-1.25,1.62),(1.25,-1.10,1.55),(.30,-.02,Z0+.06),(.42,-.02,Z0+.09),38,40,.1),5.6), ('M4',240,lerpc((.98,-.62,1.42),(.30,-.72,1.38),(.56,0,ZM-.01),(.60,0,ZM-.02),46,50),5.6),
  ('M5',92,lerpc((.95,-.38,1.30),(.88,.30,1.22),(0,.07,Y5),(0,.09,Y5),46,50),5.6), ('M5',168,lerpc((.70,.04,1.17),(.62,.34,1.22),(0,.08,Y5),(0,.11,Y5),46,50),5.6),
  ('M6',CA6,lerpc((-.9,-3.5,2.5),(4.3,-3.4,2.2),(1.9,-.45,1.05),(1.6,-.25,1.0),38,36),8.), ('M6',192,lerpc((2.45,-1.42,1.12),(1.55,-1.50,1.05),(1.94,YP,ZPV),(1.93,YP,ZPV),40,42),5.6)),'epiroc-diamec-u6-long')
