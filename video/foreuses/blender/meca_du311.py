# Plans « comment ça marche » des DU311 : films/<id>-long.blend (1 248 images, 52 s : deux angles par mécanisme)
#   blender -b --factory-startup -P meca_du311.py -- du311      (TVK sur chenilles ; la DU311 sur roues passe par meca_du311-std.py)
# Feuilles des manuels : TVK P208 pompes, P336 et P338 chenille et réducteur à trois trains, P130 et P132 mât et vérin télescopique, P142 et P140 tête et
# émerillon, P070 bras de tiges ; roues P246 moteur et pompes, P058 et P070, P108 et P090 carrousel et sa croix de Malte, P174 actionneur à crémaillères ;
# P282 surcompresseur Le Roi pour les deux. Intérieurs absents des feuilles, donc schémas de principe : pompes, moteur électrique, moteurs orbitaux,
# cylindres du moteur diesel, vérins rotatifs du bras. Les trains du réducteur suivent les nombres de satellites et les rayons de P338.
NOM=globals().get('NOM','du311'); STD=NOM=='du311-std'
PLANS=dict(M1=(1,216),M2=(217,456),M3=(457,648),M4=(649,888),M5=(889,1056),M6=(1057,1248))
import os; exec(compile(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'atelier.py'),encoding='utf-8').read(),'atelier.py','exec'))
T=Matrix.Translation; Rot=Matrix.Rotation; rad=math.radians; P2=2*math.pi
def part(f,a,b): return ease(min(1.,max(0.,(f-a)/(b-a))))
def mat3(r,t=(0,0,0)): return T(t)@Matrix(r).to_4x4()
def cle1(o,ch,i,p,fn):
    """Une seule composante animée image par image."""
    for f in images(p): getattr(o,ch)[i]=fn(f); o.keyframe_insert(ch,index=i,frame=f)
    interp(o,'LINEAR'); return o
def flux(p,n,ch,k,v,r,m,al=7.,graine=1):
    """Traits de lumière emportés par l'air : ch(u, hasard) → point."""
    c=col[p]; g=np.random.default_rng(graine); s=cyl(n,-.5,.5,1.,c,m,8); me=s.data; bpy.data.objects.remove(s)
    for i in range(k):
        h=g.random(4); o=link(bpy.data.objects.new(f'{n}{i}',me),c); q=r*(.6+.8*h[3]); o.scale=(q*al*2,q,q); pre=None; sauts=[]
        for f in images(p):
            u=(i/k+f*v)%1.
            if pre is not None and u<pre: sauts.append(f-1)
            pre=u; o.location=ch(u,h); o.keyframe_insert('location',frame=f)
        for fc in courbes(o):
            for z in fc.keyframe_points: z.interpolation='CONSTANT' if round(z.co[0]) in sauts else 'LINEAR'
x=N('air'); mAir=x.p(Base_Color=(.05,.08,.12),Emission_Color=(.45,.75,1.),Emission_Strength=3.2)
chrA=simple('chrome',(.80,.81,.83),1.,.09); mF=simple('futA',(.055,.058,.064),.8,.34); MT=((0,0,1),(0,-1,0),(1,0,0)) # la hauteur du manuel passe le long de X
suite=[]; LUM=[]
def vues(p,na,ga,fa,gb,fb): n=PLANS[p][1]-PLANS[p][0]+1; suite.extend([(p,na,ga,fa),(p,n,gb,fb)])
# ================================================================ TVK : le moteur électrique et ses deux pompes
def pompes(p):
    c=col[p]; a0,b0=PLANS[p]; Z=.312; g=lot('dk-pompe',c,None,mat3(((0,0,-1),(0,-1,0),(-1,0,0)),(0,0,Z))); fini(); tours=4.; arb=vide('arbre',(0,0,Z),c)
    trie(g,[(('4',),F1),(('5',),FR),(('1','2','3'),F2)])
    sous(cyl('arbre_long',-.70,.80,.018,c,acier),arb); moteur_elec(p,arb,-.58,.02,.175,Z,tours); ventilo(p,arb,-.665,.155); tour(arb,a0,b0,0,tours)
    incl=lambda f:rad(3+14*part(f,a0+20,a0+75)-8*part(f,a0+160,a0+192)); pompe(p,arb,'V',.262,1.05,Z,tours,incl); pompe(p,arb,'S',.560,.88,Z,tours)
    for u,v in((.060,.105),(.120,.165)): sous(tube('mch',u,v,.052,.017,c,laiton),arb)
    sous(tube('elast',.105,.120,.047,.020,c,fonce),arb); LUM.append((p,(-.05,0,.36),42,1.1,1,True))
    vues(p,120,lerpc((-1.40,-1.45,1.10),(1.05,-1.42,1.00),(-.05,0,.36),(.08,0,.34),30,32,.2),4.,lerpc((.05,-.72,.74),(.92,-.62,.62),(.40,0,Z+.01),(.55,0,Z),42,48),5.6)
# ================================================================ roues : le moteur diesel et ses deux pompes en bout de vilebrequin
def diesel(p):
    c=col[p]; a0,b0=PLANS[p]; Z=.565; g=lot('ds-moteur',c,None,mat3(((0,1,0),(-1,0,0),(0,0,1)),(0,-1.605,Z-1.515))); fini(); n=lambda f:.026*(f-a0); rep=vide('repD',(0,0,Z),c); arb=vide('arbD',(0,0,Z),c); suit(arb,p,n)
    trie(g,[(('2',),F1),(('36',),FR),(('3','5','6','14','13','74','73','15'),F2)])
    vilebrequin(p,Z,[-.60,-.462,-.324,-.186],.065,.208,.051,n,rep); sous(cyl('arbL',-.74,.86,.019,c,acier),arb); sous(tourne('volD',[(.075,.02),(.075,.185),(.105,.185),(.105,.02)],c,fonce,72),arb); ventilo(p,arb,-.735,.19)
    pompe(p,arb,'V',.385,1.02,Z,n,lambda f:rad(3+14*part(f,a0+20,a0+75)-8*part(f,a0+160,a0+192))); pompe(p,arb,'S',.665,.86,Z,n)
    LUM.append((p,(-.1,0,.70),44,1.2,1,True)); vues(p,120,lerpc((-1.55,-1.75,1.30),(.85,-1.80,1.20),(-.22,0,.70),(-.02,0,.68),32,33,.2),4.,lerpc((.98,-.72,1.02),(.10,-.92,.92),(.56,0,Z+.01),(-.10,0,Z+.08),42,38),5.6)
# ================================================================ TVK : la chenille roule ; trois trains épicycloïdaux dans le barbotin
def chenille(p):
    c=col[p]; a0,b0=PLANS[p]; CA=122; g=lot('dk-chenille',c); fini(); xa,xb,yc,Rc,ne=-159/169.9,157/169.9,.386,.288,36; LD=xb-xa; TOUR=2*LD+P2*Rc; PAS=TOUR/ne; V1,V2=.0095,.00030; dep=lambda f:V1*min(f-a0,CA)+(V2*(f-a0-CA) if f>a0+CA else 0.)
    def surT(s):
        s%=TOUR; q=math.pi*Rc
        if s<LD: return xb-s,yc-Rc
        s-=LD
        if s<q: a=s/Rc; return xa-math.sin(a)*Rc,yc-math.cos(a)*Rc
        s-=q
        if s<LD: return xa+s,yc+Rc-.014*math.sin(s/LD*P2)**2
        a=(s-LD)/Rc; return xb+math.sin(a)*Rc,yc+math.cos(a)*Rc
    def maillon(s): s+=.04; u,v=surT(s),surT(s+PAS); return T(((u[0]+v[0])/2,0,(u[1]+v[1])/2))@Rot(-math.atan2(v[1]-u[1],v[0]-u[0]),4,'Y')
    march=vide('marche',(0,0,0),c); cles(march,'location',[(f,(dep(f),0,0)) for f in(a0-1,a0+CA,b0+1)],'LINEAR'); K0=5; inv0=maillon(K0*PAS).inverted(); ouK=lambda m:int(math.floor((xb+.01-.04-m[0])/PAS)) if m[2]<.20 else -1; src=[]
    for r,l in g.items():
        for o in l:
            z=tableau(o); m=(z.min(0)+z.max(0))/2
            if r=='16':
                q=eclats(o,lambda m,u,v,s:'c' if ouK(m)==K0 else None)
                if q: w=q['c']; pose(w,inv0); src.append(w)
            elif r in('17','18','19'):
                if ouK(m)==K0: pose(o,inv0); src.append(o)
                else: bpy.data.objects.remove(o)
            elif r in('13','14','15'):
                e=sous(vide('barb',(xa,0,yc),c),march); o.data.transform(T((-xa,0,-yc))); sous(o,e); cles(e,'rotation_euler',[(f,(0,dep(f)/Rc,0)) for f in(a0-1,a0+CA,b0+1)],'LINEAR')
            elif r in('10','11','12'): cache(o)
            else: peint(o,FR if r in('1','2') else F1 if r in('20','25') else F2); sous(o,march)
    for i in range(ne):
        e=sous(vide(f'mai{i}',(0,0,0),c),march); pr=None
        for f in images(p):
            e.matrix_basis=maillon(i*PAS+dep(f)); q=e.rotation_euler.copy()
            if pr: q.make_compatible(pr); e.rotation_euler=q
            pr=q; e.keyframe_insert('location',frame=f); e.keyframe_insert('rotation_euler',index=1,frame=f)
        interp(e,'LINEAR')
        for w in src: z=w.copy(); c.objects.link(z); z.parent=e
    for w in src: bpy.data.objects.remove(w)
    print('  maillon :',len(src),'pièces, pas',round(PAS,4),flush=True)
    # le réducteur : X de l'intérieur vers l'extérieur, le regard entre par le couvercle avant, ôté
    rep=sous(vide('repB',(xa,-.598,yc),c,(0,0,-math.pi/2)),march); r_=lot('dk-roue',c,lambda r:r.split('/')[0]=='51',T((xa,-.598,yc))); fini(); [sous(o,march) for l in r_.values() for o in l]
    nB=lambda f:dep(f)/(P2*Rc); n3=lambda f:-nB(f)*73/17; mene=lambda n:lambda f:6*n(f)-5*nB(f); n2=mene(n3); n1=mene(n2); fixe=sous(vide('fixeB',(0,0,0),c),rep)
    s1,s2,s3,moy=[sous(vide(q,(0,0,0),c),rep) for q in('sol1','sol2','sol3','moyB')]; [suit(o,p,n) for o,n in((s1,n1),(s2,n2),(s3,n3),(moy,nB))]; print('  rapport',round(n1(b0)/nB(b0),1),flush=True)
    train(p,'A',.198,.222,15,30,.132/45,3,s1,moy,s2,n1,nB,rep,n2,.1262); train(p,'B',.148,.172,15,30,.140/45,3,s2,moy,s3,n2,nB,rep,n3,.1262); train(p,'C',.092,.126,17,28,.144/45,3,s3,moy,fixe,n3,nB,rep,lambda f:0.,.1262)
    sous(cyl('arb1',.055,.236,.008,c,acier),s1); sous(tube('arb2',.172,.198,.020,.0095,c,acier),s2); sous(tube('arb3',.126,.148,.022,.0095,c,acier),s3)
    sous(tourne('coqB',[(.085,.128),(.085,.186),(.104,.186),(.108,.150),(.232,.142),(.232,.1262),(.085,.1262)],c,usine('fonteB',(.30,.31,.33),.4),72),moy)
    for i in range(10): o=sous(cyl(f'trou{i}',.2322,.2326,.0042,c,fonce,18),moy); a=i/10*P2; o.location=(0,.134*math.cos(a),.134*math.sin(a))
    LUM.extend([(p,(-.1,0,.45),400,3.2,1,True),(p,(xa,-.80,yc),13,.6)])
    avec=lambda g:lambda t,f:(lambda q:(q[0]+V((dep(f),0,0)),q[1]+V((dep(f),0,0)),q[2],q[3]))(g(t,f))
    vues(p,CA,avec(lerpc((2.8,-3.0,.60),(-2.3,-3.2,1.30),(-.05,-.2,.40),(-.25,-.2,.40),33,36,.2)),8.,avec(lerpc((xa-.62,-1.95,.80),(xa+.10,-2.0,.62),(xa+.02,-.80,yc),(xa+.01,-.82,yc),62,74)),5.6); globals()['marcheM']=march
# ================================================================ le vérin d'avance télescopique : deux étages poussés à la suite
def avance(p):
    c=col[p]; a0,b0=PLANS[p]; CA=100; D=1.1; K=.712 if STD else .50; XC=-.374 if STD else -.58; ZV=D+XC; ch,mi,fx=[vide(n,(0,0,0),c) for n in('mobile','etage','fixe')]; rO,rI,rF=[sous(vide('rep'+n,(0,0,ZV),c),q) for n,q in(('O',ch),('I',mi),('F',fx))]
    c0,c1,c2=(.86,-.86,.55) if STD else (-.06,-1.20,-.25); co=lambda f:c0+(c1-c0)*part(f,a0+2,a0+CA+28)+(c2-c1)*part(f,a0+CA+36,b0+12); desc=lambda f:co(f+1)<=co(f-1); cle1(ch,'location',0,p,co); cle1(mi,'location',0,p,lambda f:K*co(f))
    m=lot('ds-basemat' if STD else 'dk-mat',c,None,mat3(MT,(0,0,D))); fini()
    for r,l in m.items():
        q=r.split('/')[0]
        for o in l:
            if (q in('2','14','1') and not STD) or q=='22': cache(o)
            elif q=='4' and not STD: sous(o,ch); peint(o,F2)
            else: peint(o,FR if q==('4' if STD else '6') else F1 if q=='5' else F2)
    g=lot('ds-avance' if STD else 'dk-avance',c,None,mat3(MT,(0,0,ZV))); fini(); mTr=simple('tourillon',(.42,.05,.02),.25,.4)
    O_,I_,RO,PI=(('7','3','6'),('11','2'),('9','8'),('1',)) if STD else (('6','2','1'),('7','4','8','9','3'),('12','13'),('14',)); pis=('8','9','3') if not STD else ()
    for r,l in g.items():
        q=r.split('/')[0]
        for o in l:
            if q.split('.')[0]=='22': cache(o); continue
            if q in O_: peint(o,mTr if q==O_[2] else fonce if q==O_[1] else mF); tous(o,rO) if q!=O_[2] else None; sous(o,ch)
            elif q in I_: peint(o,laiton if q in pis else fonce if q==I_[1] else chrA); tous(o,rI); sous(o,mi)
            elif q in RO: peint(o,chrA)
            elif q in PI: peint(o,laiton)
            elif q in(('10','13','14','16') if STD else ('5','13','15')): pass # brides et raccords des bouts fixes
            else: sous(o,ch)
    # huile : l'étage extérieur sur le piston du tube intérieur, le tube intérieur sur le piston de la tige
    if STD: e1,h1,pm,ph,rI1,re1=1.295,1.965,1.565,1.695,.0545,.0635; e2,h2,qm,qh,rt,ri2=.930,2.330,1.59,1.67,.0222,.0402
    else: e1,h1,pm,ph,rI1,re1=2.185,2.895,2.108,2.212,.0637,.0760; e2,h2,qm,qh,rt,ri2=1.515,2.925,2.20,2.31,.0320,.0543
    im=lambda:bpy.context.scene.frame_current; cO,cI=lambda:co(im()),lambda:K*co(im())
    for n,ra,rb,bas,haut,rp in(('E',rI1,re1,(lambda:e1+cO(),lambda:pm+cI()),(lambda:ph+cI(),lambda:h1+cO()),rO),('T',rt,ri2,(lambda:e2+cI(),lambda:qm),(lambda:qh,lambda:h2+cI()),rI)):
        for i,(k_,m_,s_) in enumerate(((bas,hP,1),(bas,hR,0),(haut,hR,1),(haut,hP,0))): chambre(p,f'h{n}{i}',ra+.0004,rb-.0002,k_[0],(lambda k_=k_,s_=s_:max(k_[0]()+.001,k_[1]()) if desc(im())==bool(s_) else k_[0]()),cp(m_,rp),ZV)
    # la tête de rotation, en radiographie, et le train de tiges qu'elle pousse
    XH=1.64 if STD else 2.53; h=lot('dk-tete',c,lambda r:r.split('/')[0] in('6','11','12','13'),mat3(MT,(XH,0,D))); fini(); trn=sous(vide('trn',(0,0,D),c),ch); suit(trn,p,lambda f:.02*(f-a0))
    for r,l in h.items():
        for o in l: peint(o,F1); sous(o,ch)
    sous(tube('tigeF',XH-3.6,XH-.24,.0445,.034,c,mpl),trn); [sous(tube('jointF',XH-.24-u,XH-.08-u,.0452,.034,c,laiton),trn) for u in(1.0,2.5)]
    LUM.extend([(p,(1.4,0,D),300,3.0,1,True),(p,((e1+h1)/2-.3,0,ZV),30,1.0)]); xm=(e1+h1)/2
    vues(p,CA,lerpc((-.9,-3.3,2.15),(3.3,-3.4,2.45),(1.35,0,D-.18),(1.65,0,D-.18),29,32),8.,lerpc((xm-1.15,-1.45,ZV+.95),(xm+.25,-1.50,ZV+.80),(xm-.42,0,ZV+.03),(xm-.12,0,ZV+.03),36,38),5.6)
# ================================================================ la tête de rotation : deux pignons, une grande roue, l'air au centre
def tete(p):
    c=col[p]; a0,b0=PLANS[p]; CA=112; Z=.75; g=lot('dk-tete',c,None,mat3(MT,(0,0,Z))); e=lot('dk-emerillon',c,lambda r:r.split('/')[0] not in('27','28'),mat3(MT,(.1154,0,Z))); fini(); rep=vide('repT',(0,0,Z),c); bro=vide('broche',(0,0,Z),c); nM=lambda f:.021*(f-a0); nG=lambda f:-nM(f)*15/74; suit(bro,p,nG); pg={}
    bpy.context.view_layer.update()
    for s in(-1,1):
        r_=vide(f'mot{s}',(0,s*.1957,Z),c); a_=sous(vide(f'arbM{s}',(0,0,0),c),r_); pg[s]=a_; bpy.context.view_layer.update(); sous(cyl('arbO',.03,.235,.0135,c,acier),a_); gerotor(p,r_,.165,nM)
        for u,v in((.066,.142),(.186,.250)): sous(tube('carO',u,v,.056,.020,c,F2,64),r_)
    for r,l in g.items():
        q=r.split('/')[0]
        for o in l:
            z=tableau(o); y=(z.min(0)[1]+z.max(0)[1])/2
            if q in('2','3','1','19','21','22','25','26'): cache(o)
            elif q=='4': peint(o,usine('roueD',(.55,.55,.57),.28)); sous(o,bro,True)
            elif q in('11','7','8','9','10','18'): peint(o,usine('arbreD',(.62,.62,.64),.24) if q=='11' else acier if q=='18' else laiton); sous(o,bro,True)
            elif q=='5': peint(o,laiton); sous(o,pg[1 if y>0 else -1],True)
            else: tous(o,rep)
    for s in pg: suit(pg[s],p,nM)
    for r,l in e.items():
        q=r.split('/')[0]
        for o in l:
            tous(o,rep)
            if q in('3','5','26','23','18'): sous(o,bro,True)
    sous(tube('tigeT',-1.35,-.245,.0445,.034,c,cp(mpl,rep)),rep); flux(p,'airT',lambda u,h:(.47-1.75*u,.010*(h[1]-.5)*1.7,Z+.010*(h[2]-.5)*1.7),70,.018,.0016,mAir)
    LUM.append((p,(0,0,Z),22,.75)); vues(p,CA,lerpc((-.90,-1.10,1.72),(.78,-1.15,1.60),(.02,0,Z),(.08,0,Z),35,38),5.6,lerpc((-.42,-.62,1.32),(-.20,-.80,1.16),(-.04,-.08,Z),(.03,-.10,Z),42,46),5.6)
# ================================================================ TVK : le bras de tiges ; deux vérins rotatifs, deux pinces
def bras(p):
    global vide
    c=col[p]; a0,b0=PLANS[p]; CA=84; ax,ay=-.422,.4745; cd,sd=math.cos(rad(9)),math.sin(rad(9)); gx,gz=.425,.01; AN=math.atan2(.4745,.422)-math.atan2(gx*sd+gz*cd,.2085+gx*cd-gz*sd); dl=lambda f:rad(-128)*(1-part(f,a0+4,a0+66)); ouv=lambda f:rad(-56)*part(f,a0+104,a0+134) # rad ; l'angle du manuel croît de X vers Z
    m=lot('dk-mat',c,lambda r:r.split('/')[0] in('6','5')); fini(); [peint(o,FR if r=='6' else F2) for r,l in m.items() for o in l]
    g=lot('dk-bras',c,lambda r:r.split('/')[0]!='A'); fini(); pv=vide('pivot',(ax,ay,0),c); PZ=(.7555,1.5135); cap=AN+rad(9); ox,oz=ax+.2085*math.cos(AN),-.4745+.2085*math.sin(AN)
    W=lambda x,z,y:V((ox+x*math.cos(cap)-z*math.sin(cap),-(oz+x*math.sin(cap)+z*math.cos(cap)),y)) # de la pince vers le monde, au repos
    mors=[]
    bpy.context.view_layer.update()
    for y in PZ: e=vide('mors',W(.3426,-.0539,y),c); bpy.context.view_layer.update(); mors.append(e)
    for r,l in g.items():
        q=r.split('/')
        for o in l:
            z=tableau(o); k=0 if (z.min(0)[2]+z.max(0)[2])/2<1.13 else 1
            if q[0]=='1': peint(o,F1 if max(z.max(0)-z.min(0))>.05 else F2)
            elif q[0]=='11' and len(q)>1 and q[1]=='3': cache(o)
            elif r=='11/8': peint(o,FR); sous(o,pv,True) # le corps soudé laisse voir le vérin et le mors
            elif q[0]=='11' and len(q)>1 and q[1] in('9','5','2'): sous(o,mors[k],True)
            elif q[0] in('7','8','20','26','11','10','5','22','29','9','2','3','19'): sous(o,pv,True)
    tg=tube('tigeB',.18,2.55,.0632,.050,c,simple('tubeB',(.72,.73,.76),.75,.34)); tg.data.transform(Rot(-math.pi/2,4,'Y')); bpy.context.view_layer.update()
    for u in(.18,2.36): o=tube('joint',u,u+.19,.0638,.050,c,laiton); o.data.transform(Rot(-math.pi/2,4,'Y')); sous(o,pv,True)
    sous(tg,pv,True)
    for e in mors: sous(e,pv,True); cle1(e,'rotation_euler',2,p,ouv)
    cle1(pv,'rotation_euler',2,p,lambda f:-dl(f)) # après l'attache des pièces, relevées au repos
    tourne_=lambda v,f:Rot(-dl(f),4,'Z')@(v-V((ax,ay,0)))+V((ax,ay,0)); gt=lambda f:rad(228)+ouv(f)
    for i,y in enumerate(PZ): verin_libre(p,f'pin{i}',lambda f,y=y:tuple(tourne_(W(-.0403,-.1321,y),f)),lambda f,y=y:tuple(tourne_(W(.3426+.0622*math.cos(gt(f)),-.0539-.0622*math.sin(gt(f)),y),f)),.36,.272,.200,.034,.0265,.0145,mF,mF,-math.pi/2)
    v0=vide
    for i,(y,s) in enumerate(((1.698,1),(.674,-1))): # les vérins rotatifs, debout : leur X descend
        base=v0(f'baseV{i}',(ax,ay,y),c,(0,math.pi/2,0)); bpy.context.view_layer.update()
        def vide(n,q,c_,rot=(0,0,0),base=base): o=v0(n,q,c_,rot); o.parent=base; return o
        a_=vide(f'arbV{i}',(0,0,0),c); actionneur(p,f'V{i}',(0,0),-.100,.100,.090,a_,lambda f:dl(f)/P2,.20); suit(a_,p,lambda f:dl(f)/P2)
    vide=v0; LUM.extend([(p,(-.15,.1,1.15),150,2.2,1,True),(p,(-.1,.1,1.55),10,.6)])
    vues(p,CA,lerpc((1.6,-2.7,2.45),(.7,-2.75,1.95),(-.12,.25,1.18),(-.18,.15,1.18),32,35),5.6,lerpc((.92,.62,2.10),(.66,.86,2.16),(-.10,.12,1.53),(-.12,.14,1.52),40,46),5.6)
# ================================================================ le surcompresseur Le Roi : trois cylindres en éventail sur un vilebrequin
def booster(p):
    c=col[p]; a0,b0=PLANS[p]; CA=(b0-a0+1)//2; Z=.42; g=lot('dk-booster',c,None,T((0,0,Z))); fini(); nV=lambda f:.013*(f-a0); vol=vide('volant',(0,0,Z),c); suit(vol,p,nV); bpy.context.view_layer.update()
    for r,l in g.items():
        q=r.split('/')
        for o in l:
            if q[0] in('2','25','23','24','41','39','40','29','30','26','27','28') or r.startswith(('11/5','11/8')): cache(o)
            elif q[0] in('9','19','20','21','22','42','43'): sous(o,vol,True)
            else: peint(o,F1 if r.startswith('11/6') else FR if q[0]=='7' or r.startswith('11/3') else F2)
    sous(cyl('arbS',-.30,.16,.022,c,acier),vol)
    for i,(an,X_) in enumerate(((0,0.),(rad(60),-.035),(rad(-60),.035))): # +60° : vers le regard
        ca=vide(f'tete{i}',(0,0,Z),c,(an,0,0)); rp=sous(vide(f'repS{i}',(0,0,0),c,(0,0,math.pi/2)),ca); rp.location=(X_,0,0); bpy.context.view_layer.update(); av=set(c.objects); vilebrequin(p,0.,[X_],.0381,.228,.0495,lambda f,an=an:nV(f)-an/P2,rp,temps4=False)
        for o in set(c.objects)-av:
            if o.parent is None: o.parent=ca
    LUM.append((p,(0,0,Z+.05),24,.8)); vues(p,CA,lerpc((1.30,-1.15,.95),(.35,-1.65,.90),(0,0,Z+.05),(-.02,0,Z+.06),37,38,.1),5.6,lerpc((.80,-.42,.78),(.72,.38,.84),(0,0,Z+.09),(0,0,Z+.09),38,41,0.),5.6)
# ================================================================ roues : le carrousel ; la croix de Malte amène la tige suivante
def carrousel(p):
    c=col[p]; a0,b0=PLANS[p]; CA=84; g=lot('ds-carrousel',c); g2=lot('ds-etoile',c); fini(); D=V((-.11,.143,0)); C,r=D.length,D.length*math.sin(rad(15)); de=math.atan2(D.y,D.x); psi=lambda f:P2*(f-a0-51)/72
    def malte(t): t=max(-rad(75),min(rad(75),t)); q=D+r*V((math.cos(de+math.pi+t),math.sin(de+math.pi+t),0)); return (math.atan2(q.y,q.x)-de+math.pi)%P2-math.pi
    def phi(f): t=psi(f); k=round(t/P2); return k*2*malte(rad(75))+malte(t-P2*k)
    tam,men=vide('tambour',(0,0,0),c),vide('meneur',tuple(D),c); bpy.context.view_layer.update()
    for r_,l in g.items():
        q=r_.split('/')[0]
        for o in l:
            if q in('10','18','14'): sous(o,tam,True); peint(o,usine('malte',(.60,.60,.62),.26)) if q=='18' else None
            elif q=='19': peint(o,laiton); sous(o,men,True)
            elif q in('20','24','6','26','1','29','35','4','32'): cache(o)
            elif q=='21': peint(o,FR)
            elif q in('11','13'): peint(o,F1)
            else: peint(o,F2)
    for l in g2.values(): [sous(o,tam,True) for o in l]
    t0=[tube('tigeC',.032,1.99,.0445,.034,c,simple('tubeC',(.72,.73,.76),.75,.34)),*[tube('jointC',u,u+.13,.0449,.034,c,laiton) for u in(.032,1.86)]]
    for o in t0: o.data.transform(Rot(-math.pi/2,4,'Y'))
    for i in range(12):
        for R_ in((.2525,.1465) if i in(1,3,5,8,10) else (.2525,)):
            for o in t0: z=o.copy(); c.objects.link(z); z.parent=tam; z.location=(R_*math.cos(-i*rad(30)),R_*math.sin(-i*rad(30)),0)
    for o in t0: bpy.data.objects.remove(o)
    cle1(tam,'rotation_euler',2,p,phi); cle1(men,'rotation_euler',2,p,psi); rg=vide('repG',tuple(D),c,(0,-math.pi/2,0)); rg.scale=(1,.82,.82); bpy.context.view_layer.update(); gerotor(p,rg,2.215,lambda f:psi(f)/P2); o=sous(cyl('arbG',2.05,2.29,.0125,c,acier),rg); suit(o,p,lambda f:psi(f)/P2)
    LUM.extend([(p,(0,0,1.15),260,1.9,1,True),(p,(-.05,.05,2.07),8,.5)]); vues(p,CA,lerpc((1.6,-3.2,2.7),(-.9,-3.3,2.45),(.05,0,1.08),(.02,0,1.10),31,34),5.6,lerpc((.42,-.62,2.72),(.10,-.72,2.66),(-.03,.05,2.05),(-.04,.06,2.05),40,46),5.6)
# ================================================================ roues : l'actionneur à deux crémaillères qui tourne le mât
def cremailleres(p):
    c=col[p]; a0,b0=PLANS[p]; CA=96; Z=.55; YT=.0907; g=lot('ds-actionneur',c,None,mat3(((0,0,1),(-1,0,0),(0,-1,0)),(0,-.357,Z))); fini(); RP=24*.01748/P2
    s=lambda f:.205*part(f,a0+4,a0+62)-.41*part(f,a0+70,a0+160)+.12*part(f,a0+168,b0+10); arb=vide('arbreA',(0,0,Z),c); bpy.context.view_layer.update(); por={}; rp={}
    for k in(-1,1): por[k]=vide(f'crem{k}',(0,0,0),c); rp[k]=vide(f'repA{k}',(0,0,Z+k*YT),c,(0,0,0) if k>0 else (math.pi/2*0,0,0))
    bpy.context.view_layer.update()
    for r,l in g.items():
        q=r.split('/')[0]
        for o in l:
            z=tableau(o); k=1 if (z.min(0)[2]+z.max(0)[2])/2>Z else -1
            if q in('8','10','30','26','22'): peint(o,usine('cremA',(.60,.60,.62),.25) if q=='8' else laiton if q=='10' else fonce); sous(o,por[k],True)
            elif q in('7','34'): peint(o,usine('arbreA',(.66,.62,.52),.24)) if q=='7' else None; sous(o,arb,True)
            elif q=='11': tous(o,rp[k])
            elif q in('13','14','12'): tous(o,rp[k])
            elif q=='9': peint(o,laiton)
            elif q in('6','16'): peint(o,FR)
            elif q in('1','5','46','23','35','24'): peint(o,F2)
            elif q in('40','41') : tous(o,rp[k])
            else: cache(o)
    for k in(-1,1): cle1(por[k],'location',0,p,lambda f,k=k:k*s(f))
    cle1(arb,'rotation_euler',1,p,lambda f:s(f)/RP); im=lambda:bpy.context.scene.frame_current; av=lambda f:s(f+1)>=s(f-1)
    for k in(-1,1):
        for bt in(-1,1): # la chambre pousse quand la crémaillère s'éloigne d'elle
            for n,mt in(('P',hP),('R',hR)):
                act=lambda k=k,bt=bt,n=n:((av(im())==(k>0))==(bt<0))==(n=='P'); lo=(lambda k=k:-.7125) if bt<0 else (lambda k=k:.476+k*s(im())); hi=(lambda k=k:-.476+k*s(im())) if bt<0 else (lambda k=k:.7125)
                chambre(p,f'hC{k}{bt}{n}',.0006,.0632,lo,(lambda lo=lo,hi=hi,act=act:max(lo()+.001,hi()) if act() else lo()),cp(mt,rp[k]),Z+k*YT)
    LUM.extend([(p,(0,0,Z),30,1.0,1,True),(p,(0,-.1,Z),6,.45)]); vues(p,CA,lerpc((-1.15,-1.75,1.25),(.95,-1.80,1.05),(-.02,0,Z),(.02,0,Z),36,38,.1),5.6,lerpc((.34,-.95,.98),(-.24,-.98,.86),(0,0,Z),(0,0,Z),48,56,0.),5.6)
SC=dict(M1=diesel,M2=booster,M3=avance,M4=tete,M5=carrousel,M6=cremailleres) if STD else dict(M1=pompes,M2=chenille,M3=avance,M4=tete,M5=bras,M6=booster)
for p_,f_ in SC.items(): print(p_,f_.__name__,flush=True); f_(p_)
studio(); [trio(*q) for q in LUM]
if not STD:
    aire('dosM5',V((1.2,1.0,2.6)),V((-.1,.15,1.5)),.6,.4,22,(1,.96,.9),('M5',))
    for o in list(cLum.objects):
        if any(o.name.startswith(q+'M2') for q in('cle','bordO','bordB','haut')): o.parent=marcheM
termine(suite,NOM+'-long')
