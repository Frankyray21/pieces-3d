# Plans « comment ça marche » des Cubex : films/<id>-long.blend (1 248 images, 52 s : deux angles par mécanisme)
#   blender -b --factory-startup -P meca_cubex-mri-6200.py -- cubex-mri-6200      (la 5200 passe par meca_cubex-mri-5200.py)
# Pièces des manuels : F10 moteur électrique et pompes A10VO71 et A10VO28, F05 et F07 chenille et son moteur OMS, F14 mât, F18 tête, F09 surcompresseur
# (5200 seulement), taillant 4 1/2 po du train ITH ; vérins stabilisateurs de la 6200 d'après l'ensemble P01.
# Aucun manuel ne montre l'intérieur : moteurs, pompes, réducteur de barbotin, engrenages, marteau et surcompresseur sont des schémas de principe.
NOM=globals().get('NOM','cubex-mri-6200'); C5=NOM=='cubex-mri-5200'
PLANS=dict(M1=(1,216),M2=(217,456),M3=(457,648),M4=(649,888),M5=(889,1056),M6=(1057,1248))
import os; exec(compile(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'atelier.py'),encoding='utf-8').read(),'atelier.py','exec'))
T=Matrix.Translation; Rot=Matrix.Rotation; rad=math.radians; P2=2*math.pi
def part(f,a,b): return ease(min(1.,max(0.,(f-a)/(b-a))))
def mat3(r,t=(0,0,0)): return T(t)@Matrix(r).to_4x4()
def anneaux(n,x0,k,pas,r,ri,c,m,par):
    for i in range(k): sous(tube(f'{n}{i}',x0+i*pas,x0+i*pas+pas*.42,r,ri,c,m),par)
def flux(p,n,ch,k,v,r,m,al=1.,graine=1):
    """Grains emportés par l'air : ch(u, hasard) → point ; k grains, v : part du trajet parcourue à chaque image."""
    c=col[p]; g=np.random.default_rng(graine); s=cyl(n,-.5,.5,1.,c,m,8); me=s.data; bpy.data.objects.remove(s)
    if al<=1.5:
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=1); b=bpy.context.object; me=b.data; bpy.data.objects.remove(b); me.materials.clear(); me.materials.append(m)
        for w in me.vertices: w.co*=.7+.6*g.random()
    for i in range(k):
        h=g.random(4); o=link(bpy.data.objects.new(f'{n}{i}',me),c); q=r*(.6+.8*h[3]); o.scale=(q*al*2 if al>1.5 else q,q,q); dv=.8+.4*h[2]; pre=None
        for f in images(p):
            u=(i/k+h[0]/k+f*v*dv)%1.; o.location=ch(u,h); o.rotation_euler=(0,0,0) if al>1.5 else (f*.3*h[1],f*.4*h[2],0); saut=pre is not None and u<pre; pre=u
            o.keyframe_insert('location',frame=f)
            if al<=1.5: o.keyframe_insert('rotation_euler',frame=f)
        interp(o,'LINEAR')
        for fc in courbes(o): # pas de traînée au retour en tête de file
            if fc.data_path=='location':
                kp=fc.keyframe_points; ax=[z for z in courbes(o) if z.data_path=='location' and z.array_index==0][0].keyframe_points
                for a_,b_,z in zip(ax,ax[1:],kp):
                    if abs(b_.co[1]-a_.co[1])>.5*abs(max(w.co[1] for w in ax)-min(w.co[1] for w in ax)): z.interpolation='CONSTANT'
x=N('air'); mAir=x.p(Base_Color=(.05,.08,.12),Emission_Color=(.45,.75,1.,1.)[:3],Emission_Strength=3.2)
x=N('eclat'); o_=x.a('ObjectInfo').outputs['Random']; mEc=x.p(Base_Color=x.mix(o_,(.16,.13,.11),(.46,.42,.37)),Roughness=.8)
x=N('rocDur'); o_=x.a('TexCoord').outputs['Object']; b=x.a('Bump'); b.inputs['Strength'].default_value=.55; b.inputs['Distance'].default_value=.004; x.set(b,'Height',x.M('ADD',x.noise(o_,70,9),x.M('MULTIPLY',x.noise(o_,420,4),.45)))
mRoc=x.p(Base_Color=x.mix(x.ramp(x.noise(o_,46,11),(.32,0.),(.72,1.)),(.030,.030,.033),(.135,.125,.118)),Roughness=.86,Normal=b.outputs[0])
print('M1',flush=True)
# ================================================================ M1 : le moteur électrique et ses deux pompes en ligne
p='M1'; c=col[p]; a0,b0=PLANS[p]; Z=.312; g=lot('c5-moteur',c,None,mat3(((0,-1,0),(1,0,0),(0,0,1)),(0,-.112,Z-1.112))); fini(); tours=4.; arb=vide('arbre',(0,0,Z),c)
for r,l in g.items():
    for o in l:
        if r in('1','2','3','4'): cache(o) if not C5 else sous(o,arb,True)
        elif r in('6','7','8','9','10'): cache(o)
        elif r=='5': peint(o,F1)
        elif r=='11': peint(o,FR)
        else: peint(o,F2)
sous(cyl('arbre_long',-.80 if C5 else -.70,.86,.018,c,acier),arb); moteur_elec(p,arb,-.60,.06,.205,Z,tours); ventilo(p,arb,.115,.17); tour(arb,a0,b0,0,tours)
incl=lambda f:rad(3+14*part(f,a0+20,a0+75)-8*part(f,a0+160,a0+192))
pompe(p,arb,'V',.355,1.05,Z,tours,incl); pompe(p,arb,'S',.635,.82,Z,tours)
for u,v in((.183,.222),(.236,.277)): sous(tube('mch',u,v,.050,.017,c,laiton),arb)
sous(tube('elast',.222,.236,.046,.020,c,fonce),arb)
print('M2',flush=True)
# ================================================================ M2 : les chenilles ; un moteur orbital, un frein, deux trains, et le barbotin tire la chaîne
p='M2'; c=col[p]; a0,b0=PLANS[p]; CA2=122; g=lot('c5-chenille',c); fini(); xa,xb,yc,Rc,ne_=-1.178,.724,.362,.297,36; LD=xb-xa; TOUR=2*LD+P2*Rc; PAS=TOUR/ne_
V1,V2=.0105,.0022; dep=lambda f,a0=a0:V1*min(f-a0,CA2)+(V2*(f-a0-CA2) if f>a0+CA2 else 0.)
def surT(s):
    s%=TOUR; q=math.pi*Rc
    if s<LD: return xb-s,yc-Rc
    s-=LD
    if s<q: a=s/Rc; return xa-math.sin(a)*Rc,yc-math.cos(a)*Rc
    s-=q
    if s<LD: return xa+s,yc+Rc-.012*math.sin(s/LD*math.pi*3)**2*(1 if LD*.15<s<LD*.85 else .4)
    a=(s-LD)/Rc; return xb+math.sin(a)*Rc,yc+math.cos(a)*Rc
def maillon(s): u,v=surT(s),surT(s+PAS); return T(((u[0]+v[0])/2,0,(u[1]+v[1])/2))@Rot(-math.atan2(v[1]-u[1],v[0]-u[0]),4,'Y')
march=vide('marche',(0,0,0),c)
for f in(a0-1,a0+CA2,b0+1): march.location.x=dep(f); march.keyframe_insert('location',index=0,frame=f)
interp(march,'LINEAR'); K0=5; inv0=maillon(K0*PAS).inverted(); src=[]; dents=[]; galets=[]
for r,l in g.items():
    for o in l:
        if r.startswith('1/'):
            if r in('1/3','1/4','1/10','1/11','1/12','1/13'): cache(o); continue
            q=eclats(o,lambda m,u,v,s:'c' if m[2]<.20 and int(math.floor((xb-m[0]+.012)/PAS))==K0 else None)
            if q: w=q['c']; pose(w,inv0); src.append(w)
            continue
        y0=tableau(o); m=(y0.min(0)+y0.max(0))/2
        if r in('6','17','22'):
            for i,(k_,w) in enumerate(eclats(o,lambda m_,u,v,s:0 if m_[1]<0 else 1).items() if len(l)<3 and r!='22' else [(0,o)]):
                z=tableau(w); ce=(z.min(0)+z.max(0))/2; ax=(xa if r=='6' else ce[0],ce[1],yc if r=='6' else ce[2]); e=sous(vide('roule'+r,ax,c),march); w.data.transform(T([-t for t in ax])); sous(w,e); R_=Rc if r=='6' else .27 if r=='17' else .088
                for f in(a0-1,a0+CA2,b0+1): e.rotation_euler.y=dep(f)/R_; e.keyframe_insert('rotation_euler',index=1,frame=f)
                interp(e,'LINEAR')
                if r!='6': peint(w,F1)
            continue
        peint(o,FR if r in('18','19') else F2 if r in('7','28','27','25') else F1); sous(o,march)
for i in range(ne_):
    e=sous(vide(f'mai{i}',(0,0,0),c),march); pr=None
    for f in images(p):
        e.matrix_basis=maillon(i*PAS+dep(f)); q=e.rotation_euler.copy()
        if pr: q.make_compatible(pr); e.rotation_euler=q
        pr=q; e.keyframe_insert('location',frame=f); e.keyframe_insert('rotation_euler',index=1,frame=f)
    interp(e,'LINEAR')
    for w in src: z=w.copy(); c.objects.link(z); z.parent=e
for w in src: bpy.data.objects.remove(w)
print('  maillons',len(src),flush=True)
# le réducteur, côté machine tourné vers la caméra : X = de l'intérieur vers l'extérieur
rep=sous(vide('repB',(xa,0,yc),c,(0,0,-math.pi/2)),march); KZ=15/57; ntB=lambda f:dep(f)/(P2*Rc); n1=lambda f:-ntB(f)/KZ*(1+2*KZ)/KZ; n2=lambda f:-ntB(f)/KZ
mo_,sB,moy=[sous(vide(q,(0,0,0),c),rep) for q in('arbB','solB','moyB')]; suit(mo_,p,n1); suit(sB,p,n2); suit(moy,p,ntB); fixe=sous(vide('fixeB',(0,0,0),c),rep)
gerotor(p,rep,.455,n1); sous(tube('carM',.435,.476,.064,.0565,c,cp(fonce,rep),64),rep); sous(cyl('arbM',.44,.795,.0125,c,acier),mo_)
anneaux('dt',.500,5,.0125,.070,.020,c,laiton,mo_); anneaux('df',.5062,5,.0125,.088,.034,c,cp(acier,rep),fixe); sous(tube('carF',.492,.566,.100,.089,c,cp(fonce,rep),64),rep)
train(p,'A',.752,.782,15,21,.0045,3,mo_,moy,sB,n1,ntB,rep,n2,.142); train(p,'B',.690,.726,15,21,.0045,4,sB,moy,fixe,n2,ntB,rep,lambda f:0.,.142)
sous(tube('solT',.726,.752,.030,.014,c,acier),sB); sous(tourne('coqB',[(.60,.10),(.60,.152),(.796,.152),(.796,.143),(.612,.143),(.612,.10),(.60,.10)],c,usine('fonteB',(.30,.31,.33),.4),64),moy)
print('M3',flush=True)
# ================================================================ M3 : l'avance ; le fût du vérin à double tige monte et descend avec la tête
p='M3'; c=col[p]; a0,b0=PLANS[p]; CA3=100; D3=.75; MT=((0,0,1),(0,-1,0),(1,0,0)); g=lot('c5-mat',c,None,mat3(MT,(0,0,D3))); fini()
cour=lambda f:.50-.95*part(f,a0+2,a0+CA3+28)+.80*part(f,a0+CA3+36,b0+12); ch=vide('chariot',(0,0,0),c); desc=lambda f:cour(f+1)<=cour(f-1)
for f in images(p): ch.location.x=cour(f); ch.keyframe_insert('location',index=0,frame=f)
interp(ch,'LINEAR'); ZA=D3+.522; ZV=D3-.0195
for r,l in g.items():
    for o in l:
        if r=='3': cache(o)
        elif r.split('/')[0] in('1','2'): sous(o,ch)
        elif r.startswith('F16'):
            sous(o,ch); peint(o,F2) if r!='F16/2' else None
        elif r=='4/M': peint(o,FR)
        else: peint(o,F2 if r.startswith('5') or r in('4/36','4/39','4/40','4/41') else F1)
repV=vide('repV',(0,0,ZV),c); repC=sous(vide('repC',(0,0,ZV),c),ch); mF=simple('futA',(.055,.058,.064),.8,.34); chrA=simple('chromeA',(.80,.81,.83),1.,.09); rt,ri,re=.0505,.086,.100; u0,u1,XP=.985,2.238,1.6115
o=cyl('tigeA',.30,3.10,rt,c,chrA,56); sous(o,repV); sous(cyl('tigeB',1.2,1.21,rt*.9,c,chrA),repV)
g_=lambda n,pr,m,par:sous(tourne(n,pr,c,m,64),par)
g_('futV',[(u0+.03,ri),(u0+.03,re),(u1-.03,re),(u1-.03,ri),(u0+.03,ri)],cp(mF,repC),repC)
for i,(a,b) in enumerate(((u0,u0+.045),(u1-.045,u1))): g_(f'boutV{i}',[(a,rt+.0004),(a,re*1.1),(b,re*1.1),(b,rt+.0004),(a,rt+.0004)],cp(fonce,repC),repC)
g_('pisV',[(XP-.032,0),(XP-.032,ri*.97),(XP-.028,ri-.0003),(XP+.028,ri-.0003),(XP+.032,ri*.97),(XP+.032,0)],laiton,repV)
for q in(-.018,0,.018): g_('segV',[(XP+q-.003,ri*.9),(XP+q-.003,ri+.0002),(XP+q+.003,ri+.0002),(XP+q+.003,ri*.9)],fonce,repV)
ima=lambda:bpy.context.scene.frame_current; bas,haut=(lambda:u0+.046+cour(ima()),lambda:XP-.033),(lambda:XP+.033,lambda:u1-.046+cour(ima()))
for i,(k_,m_,s_) in enumerate(((bas,hP,1),(bas,hR,0),(haut,hR,1),(haut,hP,0))): # le fût descend quand l'huile pousse son fond du bas
    chambre(p,f'hA{i}',rt+.0003,ri-.0002,k_[0],(lambda k_=k_,s_=s_:k_[1]() if desc(ima())==bool(s_) else k_[0]()),cp(m_,repC),ZV)
trn=sous(vide('tourneA',(0,0,ZA),c),ch); suit(trn,p,lambda f:.02*(f-a0)); sous(tube('tigeF',-2.6,1.365,.0445,.034,c,mpl),trn)
for u in(-1.55,-.05): sous(tube('jointF',u,u+.16,.0452,.034,c,laiton),trn)
print('M4',flush=True)
# ================================================================ M4 : la tête ; deux moteurs orbitaux, une grande roue, une broche creuse où passe l'air
p='M4'; c=col[p]; a0,b0=PLANS[p]; CA4=112; D4=.35; ZT=D4+.522; g=lot('c5-tete',c,None,mat3(MT,(0,0,D4))); fini(); m4=.41/58; nM=lambda f:.021*(f-a0); nG=lambda f:-nM(f)*17/41
for r,l in g.items():
    for o in l: peint(o,FR if r=='3' else F1 if r in('4','6') else F2) if r in('2','3','4','6','7','5') else None if r=='1' else peint(o,F2)
bro=vide('broche',(0,0,ZT),c); suit(bro,p,nG); repT=vide('repT',(0,0,ZT),c); sous(engr('roue',.205*41/58,41,1.605,1.655,c,usine('roueD',(.55,.55,.57),.28),m4*2.1,ri=.047),bro)
for r in('1',):
    for o in g.get(r,[]): sous(o,bro,True)
sous(tourne('brocheC',[(1.47,.024),(1.47,.047),(1.70,.047),(1.70,.040),(1.80,.040),(1.80,.034),(2.02,.034),(2.02,.024),(1.47,.024)],c,cp(acier,repT),64),repT)
for u in(1.50,1.70):
    sous(tube('bagE',u,u+.034,.092,.080,c,cp(fonce,repT)),repT); sous(tube('bagI',u,u+.034,.058,.0475,c,cp(fonce,repT)),repT)
    for i in range(14): b_=sous(cyl(f'rlx{i}',u+.004,u+.030,.0105,c,acier,18),sous(vide('cage',(0,0,0),c,(i/14*P2,0,0)),bro)); b_.location=(0,.069,0)
for s in(-1,1):
    r_=vide(f'mot{s}',(0,s*.205,ZT-.0),c); a_=sous(vide(f'arbT{s}',(0,0,0),c),r_); suit(a_,p,lambda f,s=s:nM(f)); sous(engr(f'pig{s}',.205*17/58,17,1.600,1.660,c,laiton,m4*2.1,ri=.013),a_); sous(cyl('arbO',1.58,1.80,.0125,c,acier),a_)
    gerotor(p,r_,1.835,lambda f:nM(f)); sous(tube('carO',1.812,1.858,.064,.0565,c,cp(fonce,r_),64),r_)
flux(p,'airT',lambda u,h:(2.05-1.0*u,.016*(h[1]-.5)*1.6,ZT+.016*(h[3]-.5)*1.6),60,.020,.0016,mAir,7.)
print('M5',flush=True)
# ================================================================ M5 : le marteau fond de trou ; l'air lance le piston sur le taillant, puis remonte les déblais
p='M5'; c=col[p]; a0,b0=PLANS[p]; CA5=84; ZM=.55; repM=vide('repM',(0,0,ZM),c); PER=24; COUP=66
g=lot('tf-bits',c,lambda r:r.split('/')[0]=='2',mat3(((0,0,-1),(0,1,0),(1,0,0)),(0,0,.4105+ZM))); fini(); tri5=vide('taill',(0,0,ZM),c); rec=sous(vide('recul',(0,0,0),c),tri5); suit(tri5,p,lambda f:.0045*(f-a0))
bitO=[o for l in g.values() for o in l]; print('  taillant',[(o['ref'],[round(float(z),3) for z in np.concatenate([tableau(o).min(0),tableau(o).max(0)])]) for o in bitO],flush=True)
bpy.context.view_layer.update()
for o in bitO: sous(o,rec,True)
def levee(f):
    u=((f-a0-COUP)%PER)/PER; return .095*(math.sin(u/.62*math.pi/2) if u<.62 else 1-((u-.62)/.38)**2)
morceau('roche',[(.004,.0572,0),(-1.9,.0572,0),(-1.9,.30,0),(.24,.30,0),(.24,.0005,0),(.004,.0005,0)],rad(315),rad(135),[mRoc],c,90).location=(0,0,ZM)
aci=usine('acierM',(.34,.35,.37),.34); t_=lambda n,pr,m,par=repM:sous(tourne(n,pr,c,m,72),par)
t_('corpsM',[(-1.02,.0415),(-1.02,.050),(-.20,.050),(-.20,.0415),(-1.02,.0415)],cp(aci,repM)); t_('mandM',[(-.215,.0365),(-.215,.0412),(-.20,.0412),(-.20,.050),(-.125,.050),(-.125,.0365),(-.215,.0365)],cp(laiton,repM))
t_('bagM',[(-.295,.0325),(-.295,.0413),(-.262,.0413),(-.262,.0325),(-.295,.0325)],cp(laiton,repM)); t_('teteM',[(-1.15,.018),(-1.15,.0445),(-1.02,.0445),(-1.02,.050),(-1.00,.050),(-1.00,.0413),(-.93,.0413),(-.93,.018),(-1.15,.018)],cp(aci,repM))
t_('distM',[(-.94,.0065),(-.94,.034),(-.925,.034),(-.925,.0095),(-.74,.0095),(-.74,.0065),(-.94,.0065)],cp(laiton,repM)); t_('tigM',[(-2.1,.034),(-2.1,.0445),(-1.15,.0445),(-1.15,.034),(-2.1,.034)],cp(mpl,repM))
pis=sous(vide('piston',(0,0,0),c),repM); LP=.36; X0=-.313; lisse=usine('pistonM',(.66,.67,.69),.16)
t_('pisM',[(X0,.0115),(X0,.029),(X0-.004,.031),(X0-.11,.031),(X0-.125,.0408),(X0-.20,.0408),(X0-.20,.037),(X0-.235,.037),(X0-.235,.0408),(X0-LP,.0408),(X0-LP,.0115),(X0,.0115)],lisse,pis)
tubes={}
for n,mt in(('bP',hP),('bR',hR),('hP',hP),('hR',hR)): tubes[n]=sous(tube('air'+n,0,1,.0412,.0312 if n[0]=='b' else .0118,c,cp(mt,repM),48),repM)
ecl=link(bpy.data.objects.new('choc',bpy.data.lights.new('choc','POINT')),c); ecl.location=(-.01,-.075,ZM+.045); ecl.data.color=(1.,.62,.28); ecl.data.shadow_soft_size=.02
for f in images(p):
    s=levee(f); u=((f-a0-COUP)%PER)/PER; pis.location.x=-s; pis.keyframe_insert('location',index=0,frame=f); monte=u<.55
    ks=dict(b=(X0-.125-s+.001,-.2955),h=(-.9245,X0-LP-s-.001))
    for n,o in tubes.items():
        a,b=ks[n[0]]; ok=(n[1]=='P')==(monte if n[0]=='b' else not monte); o.location.x=min(a,b); o.scale.x=max(.0005,b-a) if ok else .0005; o.keyframe_insert('location',index=0,frame=f); o.keyframe_insert('scale',index=0,frame=f)
    k=(f-a0-COUP)%PER; rec.location.x=.0035*math.exp(-k/2.5); rec.keyframe_insert('location',index=0,frame=f); ecl.data.energy=9*math.exp(-k/1.8); ecl.data.keyframe_insert('energy',frame=f)
for o in[pis,rec,*tubes.values()]: interp(o,'LINEAR')
flux(p,'airD',lambda u,h:(-2.05+2.02*u,.012*(h[1]-.5),ZM+.012*(h[3]-.5)),70,.016,.0014,mAir,7.,3)
def annu(u,h): a=h[1]*P2; q=.0538+.0016*(h[3]-.5) if u>.05 else .02+.034*u/.05; w=a+u*1.5; return (.001-2.0*u,q*math.cos(w),ZM+q*math.sin(w))
flux(p,'debl',annu,260,.0095,.0026,mEc,1.,5); flux(p,'airA',annu,60,.013,.0010,mAir,5.,8)
print('M6',flush=True)
p='M6'; c=col[p]; a0,b0=PLANS[p]; CA6=96
if C5:
    # ================================================================ M6 : le surcompresseur ; trois cylindres en W, un seul maneton, entraînés par courroies
    Z6=.42; DZ=Z6-1.172; mr=((0,-1,0),(1,0,0),(0,0,1)); g=lot('c5-plancher',c,lambda r:r in('21','22','24','25','29','F10/4','F10/1','F10/5'),mat3(mr,(0,.572,DZ))); fini(); nV=lambda f:.013*(f-a0); vol=vide('volant',(0,0,Z6),c); suit(vol,p,nV); pou=vide('poulie',(0,.684,Z6-.06),c); suit(pou,p,lambda f:nV(f)*.352/.115)
    for r,l in g.items():
        for o in l:
            if r=='24':
                for k_,w in eclats(o,lambda m,u,v,s:'v' if abs(m[1])<.33 and abs(m[2]-Z6)<.33 and v[1]-u[1]<.72 and v[1]<.36 else 'c').items(): sous(w,vol,True) if k_=='v' else None
            elif r in('F10/4','F10/1'): sous(o,pou,True)
            else: peint(o,FR if r=='21' else F2 if r!='22' else F1)
    sous(cyl('arbS',-.80,-.36,.026,c,acier),vol)
    for i,(an,X_,lb,h_) in enumerate(((rad(57),-.505,.196,.115),(0,-.420,.240,.17),(rad(-57),-.455,.196,.115))):
        ca=vide(f'tete{i}',(0,0,Z6),c,(an,0,0)); rp=sous(vide(f'repS{i}',(0,0,0),c,(0,0,math.pi/2)),ca); rp.location=(X_,0,0); bpy.context.view_layer.update(); av=set(c.objects); vilebrequin(p,0.,[X_],.045,lb,.047,lambda f,an=an:nV(f)-an/P2,rp,temps4=False)
        for o in set(c.objects)-av:
            if o.parent is None: o.parent=ca
else:
    # ================================================================ M6 : les quatre vérins stabilisateurs soulèvent la machine
    g=lot('cubex-mri-6200',c); fini(); lev=vide('leve',(0,0,0),c); H=lambda f:.085*part(f,a0+8,a0+CA6-6)+.085*part(f,a0+CA6+4,b0-22); VE=[(.39,.645,.817),(.39,-.645,.817),(2.96,1.035,.937),(2.96,-1.035,.937)]; pres=lambda m:min(math.hypot(m[0]-x_,m[1]-y_) for x_,y_,_ in VE)
    for f in images(p): lev.location.z=H(f); lev.keyframe_insert('location',index=2,frame=f)
    interp(lev,'LINEAR')
    for r,l in g.items():
        for o in l:
            if r=='10':
                for k_,w in eclats(o,lambda m,u,v,s:'pied' if v[2]<.085 else None if pres(m)<.03 else 'patte').items():
                    if k_=='patte': peint(w,F2); sous(w,lev)
                continue
            sous(o,lev); peint(o,FR if r in('1','5') else F1 if r.startswith(('2','4','7')) else F2)
    mV=simple('futR',(.42,.035,.02),.3,.38)
    for i,(x_,y_,z_) in enumerate(VE): av=z_>.9; verin_libre(p,f'st{i}',lambda f,x_=x_,y_=y_,z_=z_:(x_,y_,z_+H(f)),lambda f,x_=x_,y_=y_:(x_,y_,.07),1.,.675 if av else .555,.517 if av else .467,.057,.047,.0315,mV,mV,globals().get('QR',0.))
print('rendu',flush=True)
# ---------------------------------------------------------------- lumière et caméras
studio()
trio('M1',(-.05,0,.36),42,1.1,1,True); trio('M2',(-.2,0,.5),420,3.4,1,True); trio('M2',(xa,-.75,yc),16,.7); trio('M3',(1.1,0,ZA),300,3.0,1,True); trio('M3',(1.6,0,ZV),30,1.0); trio('M4',(1.68,0,ZT),22,.75); trio('M5',(-.45,0,ZM),13,.62)
aire('fond5',V((.25,-.55,ZM+.45)),V((-.02,0,ZM)),.25,.25,5,(1,.95,.88),('M5',))
if C5: trio('M6',(-.45,0,Z6),26,.85)
else: trio('M6',(1.9,0,1.),420,3.8,1,True); trio('M6',(2.96,-1.035,.5),14,.7)
for o in list(cLum.objects):
    if any(o.name.startswith(q+'M2') for q in('cle','bordO','bordB','haut')): o.parent=march
def avec(g): return lambda t,f:(lambda q:(q[0]+V((dep(f),0,0)),q[1]+V((dep(f),0,0)),q[2],q[3]))(g(t,f))
xh,zh=xa,yc
suite=[('M1',120,lerpc((-1.45,-1.55,1.12),(1.10,-1.50,1.02),(-.05,0,.38),(.10,0,.36),30,32,.2),4.),('M1',216,lerpc((.12,-.72,.74),(1.02,-.62,.62),(.48,0,Z+.01),(.62,0,Z),42,48),5.6),
  ('M2',CA2,avec(lerpc((2.9,-3.0,.55),(-2.4,-3.3,1.35),(-.1,-.2,.42),(-.3,-.2,.42),34,36,.2)),8.),('M2',240,avec(lerpc((-1.95,-1.95,.88),(-1.45,-2.0,.62),(xh+.02,-.70,zh),(xh+.02,-.72,zh),52,62)),5.6),
  ('M3',CA3,lerpc((-1.3,-3.1,1.75),(3.0,-3.3,2.15),(1.0,0,1.02),(1.45,0,1.02),30,33),8.),('M3',192,lerpc((.55,-1.35,1.42),(2.25,-1.40,1.30),(1.35,0,ZV+.04),(1.70,0,ZV+.04),36,38),5.6),
  ('M4',CA4,lerpc((.75,-1.15,1.42),(2.35,-1.20,1.30),(1.66,0,ZT),(1.72,0,ZT),36,40),5.6),('M4',240,lerpc((1.22,-.62,1.30),(1.36,-.72,1.18),(1.66,-.06,ZT),(1.72,-.10,ZT),44,48),5.6),
  ('M5',CA5,lerpc((-1.35,-.95,.98),(-.35,-1.05,.90),(-.74,0,ZM),(-.40,0,ZM),46,52),5.6),('M5',168,lerpc((.10,-.48,.80),(-.22,-.52,.76),(-.12,0,ZM+.01),(-.20,0,ZM),44,46),5.6)]
suite+=[('M6',CA6,lerpc((.95,-1.55,.95),(-.05,-1.75,1.00),(-.45,.02,Z6+.02),(-.52,.10,Z6),36,34,.1),5.6),('M6',192,lerpc((.55,-.45,.80),(.42,.40,.86),(-.45,0,Z6+.06),(-.45,0,Z6+.06),38,40,0.),5.6)] if C5 else \
  [('M6',CA6,lerpc((6.2,-4.6,1.3),(3.6,-5.6,1.5),(1.9,0,1.0),(1.7,0,.95),30,32),8.),('M6',192,lerpc((4.0,-2.35,.85),(3.35,-2.7,.70),(2.86,-1.0,.55),(2.90,-1.0,.55),32,34),5.6)]
termine(suite,NOM+'-long')
