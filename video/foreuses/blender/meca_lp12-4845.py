# Plans « comment ça marche » de la BTI LP12 : films/lp12-4845-long.blend (1 248 images, 52 s : deux angles par mécanisme)
#   blender -b --factory-startup -P meca_lp12-4845.py -- lp12-4845
# Pièces des manuels : P028 porteur (moteur diesel, pompe à cylindrée variable P087, essieux), P123 moteur de roue à pistons radiaux,
# P189 vérin de direction, P014 glissière et vérin d'avance, P024 tête XHS, P022 mandrin 12HH, P012 treuil XW-900.
# Schémas de principe : vilebrequin du diesel, dedans de la pompe et du moteur de rotation. La transmission Fairfield est celle de la feuille P021 de la DR600-MU.
PLANS=dict(M1=(1,216),M2=(217,456),M3=(457,648),M4=(649,888),M5=(889,1056),M6=(1057,1248))
import os; exec(compile(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'atelier.py'),encoding='utf-8').read(),'atelier.py','exec'))
T=Matrix.Translation; Rot=Matrix.Rotation
AX=Matrix(((0,0,1,0),(1,0,0,0),(0,1,0,0),(0,0,0,1)))
def rampe(p,v,f0,df): return lambda f:v*(0. if f<f0 else (f-f0)**2/(2*df) if f<f0+df else f-f0-df/2)
gros=lambda o,n=600:len(o.data.vertices)>=n
print('M1',flush=True)
# ================================================================ M1 : le diesel à quatre cylindres entraîne la pompe à cylindrée variable
p='M1'; c=col[p]; a0,b0=PLANS[p]; Z=.62; g=lot('l4-porteur',c,lambda r:r in('2/1/1','2/2/16','2/2/17') or r.startswith('7/3/1/'),T((1.15,0,Z-1.38))); fini()
for r,l in g.items():
    for o in l:
        if r=='2/1/1': peint(o,FR)
        elif r in('2/2/16','2/2/17'): peint(o,F1)
        elif r in('7/3/1/3','7/3/1/2/4','7/3/1/1/16'): peint(o,F1)
        elif r.startswith('7/3/1/1/') or r.startswith('7/3/1/4/'): pass
        elif r=='7/3/1/2/3': cache(o)
        elif not gros(o): cache(o)
        else: peint(o,F2)
rep=vide('repD',(0,0,Z),c); V1=.022; nt=lambda f:V1*(f-a0+1); vb=vilebrequin(p,Z,[-.62+i*.125 for i in range(4)],.0635,.215,.0525,nt,rep)
sous(cyl('volant',-.012,.030,.165,c,fonce,72),vb); sous(couronne('cour_v',.170,132,-.008,.012,.164,c,acier,-.004),vb); sous(cyl('arbreP',-.18,.66,.0175,c,acier),vb); sous(tube('accouplement',.16,.24,.050,.0175,c,laiton),vb); sous(tube('elast',.193,.207,.053,.0175,c,fonce),vb)
incl=lambda f:math.radians(2.5+14.5*ease(min(1.,max(0.,(f-a0-22)/50.)))*(1.-.62*ease(min(1.,max(0.,(f-a0-168)/26.)))) )
pompe(p,vb,'V',.385,.92,Z,nt,incl)
xp=.385+.075*.92+.02; ze=.066; ch=tube('huileC',0,1,.0100,.0,c,hP,28); ch.location=(0,0,Z+ze); q=tourne('piston_c',[(0,0),(.006,.009),(.012,.0098),(.075,.0098),(.075,0)],c,acier,28); q.location=(0,0,Z+ze); xf=xp+.115; tube('fut_c',xp+.045,xf+.004,.0135,.0104,c,FV,32).location.z=Z+ze
for f in images(p): x_=xp+math.tan(incl(f))*ze+.004; q.location.x=x_; q.keyframe_insert('location',index=0,frame=f); ch.location.x=x_+.075; ch.scale.x=max(.001,xf-x_-.075); ch.keyframe_insert('location',index=0,frame=f); ch.keyframe_insert('scale',index=0,frame=f)
print('M2',flush=True)
# ================================================================ M2 : les quatre moteurs de roue, puis l'un d'eux ouvert : dix pistons radiaux dans une came à neuf lobes
p='M2'; c=col[p]; a0,b0=PLANS[p]; CA=96; q90=(0,0,-math.pi/2)
def porteur(p,car=None,fixe=None):
    """Le porteur en radiographie ; car(partie avant ?) → repère porteur, roues sur leurs essieux ; renvoie les quatre roues."""
    c=col[p]; g=lot('l4-porteur',c,lambda r:r.split('/')[0] in('1','16','12','13','14','18')); fini(); R_={}
    for av in(0,1):
        for s in(-1,1): R_[av,s]=sous(vide(f'roue{av}{s}',(2.59 if av else -1.62,s*.84,.56),c,q90),car(av))
    bpy.context.view_layer.update()
    for r,l in g.items():
        t=r.split('/')
        for o in l:
            m_=np.mean([list(v.co) for v in list(o.data.vertices)[::7]],axis=0); av=int(m_[0]>.6 or t[0]=='16'); s=1 if m_[1]>0 else -1; mot=t[0] in('13','14') and len(t)>2
            if t[0]=='12': sous(o,R_[av,s],True); peint(o,F2)
            elif mot and (t[-1] in('1105','9150') or r in('13/13/5','14/2/5')): sous(o,R_[av,s],True)
            else:
                sous(o,car(av),True)
                if mot: (peint(o,laiton) if r in('13/13/1','14/2/1') else None)
                elif r in('1','16/2','16/3','16/1','16/5'): peint(o,FR)
                elif gros(o,900) : peint(o,F2)
                else: cache(o)
    return R_
veh=vide('vehicule',(0,0,0),c); R2=porteur(p,lambda av:veh); cles(veh,'location',[(a0-1,(-1.7,0,0)),(a0+CA+4,(-.4,0,0))],'LINEAR')
for o in R2.values(): suit(o,p,lambda f:-min(1.,(f-a0+1)/(CA+5))*1.3/(2*math.pi*.56))
XR,ZR_=14.,.5; g=lot('l4-roue',c,None,T((XR,0,ZR_))@Matrix(((0,-1,0,0),(1,0,0,0),(0,0,1,0),(0,0,0,1)))); fini(); rep=vide('repR',(XR,0,ZR_),c); blo=vide('bloc',(XR,0,ZR_),c); F0=a0+CA; nb=rampe(p,.0030,F0+8,20); bpy.context.view_layer.update(); pis=[]
for r,l in g.items():
    for o in l:
        t=r.split('/')
        if r=='1/3010': m_=np.mean([list(v.co) for v in o.data.vertices],axis=0); peint(o,mBol); pis.append((o,math.atan2(m_[2]-ZR_,m_[1])))
        elif r=='1/3505': peint(o,mJ)
        elif r=='1/3005': peint(o,FV); sous(o,blo,True)
        elif r=='1/9305': cache(o)
        elif r in('2/1105','2/9150','5','3/2205','3/9210'): sous(o,blo,True); (peint(o,F1) if r=='2/1105' else cache(o) if r in('5','2/9150') else None)
        elif r in('2/1005','4/4005'): peint(o,F2)
        elif r=='3/2005': peint(o,F1)
        else: cache(o)
came_radiale(p,rep,XR-.0325,9,.1135,.0065,.0095,10,blo,nb,pis); suit(blo,p,nb)
sous(tube('moyeuB',-.060,-.006,.0465,.036,c,acier,56),blo); an=np.linspace(0,2*np.pi,40)
print('M3',flush=True)
# ================================================================ M3 : la direction articulée à deux vérins croisés, puis le vérin d'avance de 41 po
p='M3'; c=col[p]; a0,b0=PLANS[p]; CA3=100; arr,ava=vide('arriere',(0,0,0),c),vide('avant',(0,0,0),c); R3=porteur(p,lambda av:ava if av else arr)
def phi(f): u=(f-a0)/CA3; return math.radians(30)*(ease(min(1,max(0,(u-.05)/.40)))-1.55*ease(min(1,max(0,(u-.52)/.42))))
for f in images(p): ava.rotation_euler.z=phi(f); ava.keyframe_insert('rotation_euler',index=2,frame=f)
def bt(s): return lambda f:(.134*math.cos(phi(f))-s*.259*math.sin(phi(f)),.134*math.sin(phi(f))+s*.259*math.cos(phi(f)),.68)
mV=simple('vert_sombre',(.055,.058,.064),.8,.34)
for s in(-1,1): verin_libre(p,f'dir{s}',lambda f,s=s:(-.854,s*.416,.68),bt(s),1.0,.70,.608,.057,.0495,.0238,mV,mV)
XG,ZG=14.,.42; g=lot('l4-mat',c,lambda r:r.split('/')[0] in('1','2','4','7','10','11','22','23','20','5'),T((XG+1.2,0,ZG))); fini(); char,fixe=vide('chariot',(0,0,0),c),vide('fixe',(0,0,0),c); bpy.context.view_layer.update()
for r,l in g.items():
    t=r.split('/')[0]
    for o in l:
        if t in('1','4','22','23','20'):
            sous(o,char,True)
            if r in('4/1','4/reste','4/6'): peint(o,FR)
            elif t=='20': pass
            elif t in('22','23') or r in('1/10','1/20','1/18','1/16','1/p9/8','1/p9/9','1/p9/5'): peint(o,F1)
            else: cache(o)
        elif r=='7/reste': peint(o,FR)
        elif r in('7/1',): pass
        elif t in('10','11','2') and gros(o,500): peint(o,F2)
        else: cache(o)
CO_=1.0; cles(char,'location',[(a0-1,(-CO_,0,0)),(a0+CA3+4,(-CO_,0,0)),(b0-4,(0,0,0)),(b0+1,(0,0,0))]); X_=XG+1.2
verin(p,'avance',0,ZG-.003,X_-2.09,X_-.548,X_-.50,X_-2.035,.0455,.0381,.019,char,fixe,False)
o=tube('oeil',-.062,.062,.029,.0225,c,fonce); o.rotation_euler=(0,0,math.pi/2); o.location=(X_-.50,0,ZG-.003)
ti=sous(vide('tiges',(0,0,ZG+.34),c),char); tige(p,X_-2.6,X_+1.3,0,ti,traits=(X_-2.5,X_-.3)); suit(ti,p,rampe(p,.045,a0+CA3-6,14))
print('M4',flush=True)
# ================================================================ M4 : la tête XHS ; transmission à deux vitesses, chaîne double de 10 à 28 dents, broche
p='M4'; c=col[p]; a0,b0=PLANS[p]; CA4=120; Y0=1.235; YD,ZD=-.322,Y0+.016; g=lot('l4-tete',c,None,T((0,0,Y0))); fini()
bro=vide('broche',(0,0,Y0),c); W=.019; no,nm,sor,sol,XT=fairfield(p,T((.1345,YD,ZD))@AX,(.1345,YD,ZD),W,a0+CA4+42,10); nr=lambda f:no(f)*10/28; suit(bro,p,nr)
for r,l in g.items():
    for o in l:
        if r in('17','22','23','12','13','15','8','7','9','29','19','21'): sous(o,bro,True)
        elif r=='24': sous(o,sor,True)
        elif r in('3','4','5','6'): pass
        elif r=='10': peint(o,FR)
        elif r in('16','20'): peint(o,F1)
        elif r in('18','14'): peint(o,F2)
        elif r in('p9/8','p9/9','p9/5'): peint(o,F1); sous(o,bro,True)
        else: cache(o)
moteur_brise(p,vide('repMo',(.354,YD,ZD),c),W*(b0-a0+2))
rc=lambda n:.0254/2/math.sin(math.pi/n); chaine(p,'double',0,Y0,rc(28),YD,ZD,rc(10),vide('repCh',(0,0,0),c),.0254,.0115,.0118,.0079,nr,(-.0148,.0148))
tige(p,-1.5,1.6,0,bro)
print('M5',flush=True)
# ================================================================ M5 : le mandrin Boyles 12HH ; dix-huit ressorts serrent, l'huile desserre
mandrin_boyles('M5')
print('M6',flush=True)
# ================================================================ M6 : le treuil XW-900 ; chaîne de 14 à 50 dents, vis à filets croisés, galets du guide
p='M6'; c=col[p]; a0,b0=PLANS[p]; HZ=.10; g=lot('l4-treuil',c,None,T((0,0,HZ))@Matrix(((0,1,0,0),(-1,0,0,0),(0,0,1,0),(0,0,0,1)))); fini(); DY,DZ_,VY,VZ=-.006,HZ+.178,-.282,HZ+.132
tam,vm,gui=vide('tambour',(0,DY,DZ_),c),vide('visE',(0,VY,VZ),c),vide('guide',(0,0,0),c); bpy.context.view_layer.update()
for r,l in g.items():
    for o in l:
        if r in('6','40','16','1','33','28'): sous(o,tam,True)
        elif r in('8/4','21','7','2','22','29','8/21','8/5'): sous(o,vm,True)
        elif r.startswith('8/') and r[2:] in('6','7','8','10','11','12','13','24','15','26','18','20','19','27','28','16','17'): sous(o,gui,True)
        elif r in('4','5'): peint(o,F1)
        elif r in('15','3','39','8/1','8/3'): peint(o,F2)
        elif r in('36','9','38','37','8/9','8/14'): pass
        else: cache(o)
nT=5.; nV=nT*14/50; tour(tam,a0,b0,0,nT); tour(vm,a0,b0,0,nV); rs=lambda n:.0127/2/math.sin(math.pi/n)
chaine(p,'rs40',VY,VZ,rs(50),DY,DZ_,rs(14),vide('repR',(.2705,0,0),c),.0127,.0052,.0057,.0039,nV)
cable(p,tam,.132,.1815,.063); dG=nV*.0289
G_=V((0,-.3375,HZ+.2605-.0168)); d_=G_-V((0,DY,DZ_)); al=math.atan2(d_.z,d_.y)-math.acos(.1287/math.hypot(d_.y,d_.z)); A_=V((0,DY+.1287*math.cos(al),DZ_+.1287*math.sin(al))); H_=V((0,-.3375-.0168,HZ+.2605)); br=vide('brins',(0,0,0),c)
for n_,u,v in(('b1',A_,G_),('b2',G_,H_),('b3',H_,H_+V((0,0,2.4)))): o=cyl(n_,0,(v-u).length,.0032,c,mCab,12); o.rotation_mode='QUATERNION'; o.rotation_quaternion=(v-u).to_track_quat('X','Z'); o.location=u; sous(o,br)
for o in(gui,br): cles(o,'location',[(a0-1,(-dG/2,0,0)),(b0+1,(dG/2,0,0))],'LINEAR')
gerotor(p,vide('repGe',(0,DY,DZ_),c),-.350,nT); sous(cyl('arbreH',-.37,-.18,.0125,c,acier),tam)
# ---------------------------------------------------------------- décor, lumières, caméras
studio()
trio('M1',(-.1,0,.70),50,1.2,1,True); trio('M2',(-.1,0,.6),420,3.6,1,True); trio('M2',(XR,0,ZR_),14,.62); trio('M3',(-.1,0,.6),420,3.6,1,True); trio('M3',(XG-.2,0,.6),80,1.5); trio('M4',(.10,-.15,Y0),34,.9); trio('M5',(.17,0,Y0),18,.66); trio('M6',(0,-.12,.32),30,.9)
termine((('M1',132,lerpc((-1.85,-1.45,1.35),(.95,-1.35,1.20),(-.40,0,.74),(-.02,0,.68),30,34,.25),4.), ('M1',216,lerpc((.05,-.62,.98),(.90,-.50,.84),(.46,0,Z+.01),(.51,0,Z),42,50),5.6),
  ('M2',CA,lerpc((-4.4,-4.6,2.5),(2.2,-4.9,1.9),(-.6,0,.55),(.4,0,.55),32,34,.2),8.), ('M2',240,lerpc((XR+.75,-.42,ZR_+.26),(XR+.62,.16,ZR_+.20),(XR-.03,0,ZR_),(XR-.03,0,ZR_),52,60),5.6),
  ('M3',CA3,lerpc((-2.6,-3.3,3.6),(1.9,-2.9,3.1),(-.1,0,.6),(-.15,0,.62),30,36),8.), ('M3',192,lerpc((XG-1.55,-1.05,1.12),(XG+1.05,-1.05,1.08),(XG-.95,0,.46),(XG+.25,0,.46),30,34),5.6),
  ('M4',CA4,lerpc((-.80,-1.35,1.78),(.85,-1.20,1.72),(.05,-.14,Y0),(.16,-.20,Y0),36,38,.1),5.6), ('M4',240,lerpc((.62,-.92,1.60),(.02,-.90,1.64),(.23,YD,Y0+.02),(.22,YD,Y0+.02),50,58),5.6),
  ('M5',92,lerpc((.66,-.74,1.58),(.20,-.80,1.60),(.17,0,Y0),(.17,0,Y0),46,50),5.6), ('M5',168,lerpc((.74,-.34,1.46),(.10,-.62,1.53),(.24,-.01,1.250),(.21,-.01,1.255),54,48),5.6),
  ('M6',100,lerpc((1.15,-1.25,.95),(-.60,-1.35,.90),(.03,-.12,.30),(-.03,-.12,.30),36,38),5.6), ('M6',192,lerpc((.95,-.78,.66),(.50,-.98,.80),(.17,-.16,.28),(.06,-.16,.30),38,40),5.6)),'lp12-4845-long')
