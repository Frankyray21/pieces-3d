# Outils communs des plans « comment ça marche » (toutes les foreuses sauf la STM-1500, qui a son propre meca.py).
#   Le script d'une foreuse (meca_<id>.py) définit PLANS (tableau : première et dernière image), puis exécute ce fichier.
#   Convention : chaque mécanisme est chargé avec une matrice qui met son arbre le long de X, à y = 0.
import os,sys
_P=PLANS
R=os.path.dirname(os.path.abspath(__file__)); S=open(R+'/film.py',encoding='utf-8').read()
c1=S.index('mRoche=roche('); c2=S.index('# matériau des machines'); c3=S.index('pieces=charge(ID,cM)')
exec(compile(S[:c1].replace('__file__','R+"/x"')+S[c2:c3],'film.py','exec'))
def bout(a,b): i=S.index(a); return S[i:S.index(b,i)]
exec(bout('def courbes(o):',"f0,f1=PLANS['B']")); exec(bout('def ease(t)','def secousse'))
exec(bout('def aire(','froid,chaud=')); froid=(.72,.84,1.)
PLANS=_P; OR,BL,CU=(1.,.30,.02),(.03,.30,1.),(.75,.32,.14)
col={p:coll(p) for p in PLANS}
# ---------------------------------------------------------------- matériaux
def fantome(n,c=(.25,.42,.62),f=.55,bord=.32,fond=.012):
    """Radiographie : seuls les bords de la pièce brillent."""
    x=N(n); lw=x.a('LayerWeight'); x.set(lw,0,bord); e=x.a('Emission'); e.inputs[0].default_value=(*c,1); e.inputs[1].default_value=f
    t=x.a('BsdfTransparent'); m=x.a('MixShader'); x.set(m,0,x.M('MULTIPLY_ADD',x.M('POWER',lw.outputs[1],2.2),.55,fond)); x.l.new(t.outputs[0],m.inputs[1]); x.l.new(e.outputs[0],m.inputs[2]); x.l.new(m.outputs[0],x.o.inputs[0]); return x.m
F1=fantome('f1'); F2=fantome('f2',f=.30,fond=.004); FR=fantome('fr',(.9,.12,.05),.5); FV=fantome('fv',(.7,.8,1.),.5,.25,.02)
def huile(n,c,f=.85):
    x=N(n); lw=x.a('LayerWeight'); x.set(lw,0,.4); o=x.a('NewGeometry').outputs['Position']; b=x.noise(o,38,3)
    return x.p(Base_Color=tuple(q*.3 for q in c),Roughness=.15,Emission_Color=c,Emission_Strength=x.M('MULTIPLY',x.M('MULTIPLY_ADD',b,1.2,.4),f))
hP,hR=huile('huileP',OR),huile('huileR',BL)
acier=simple('acierP',(.62,.62,.63),1.,.22); fonce=simple('fonce',(.10,.105,.115),.9,.36); laiton=simple('laitonP',(.80,.52,.20),1.,.25); cuivre=simple('cuivre',CU,1.,.3)
x=N('parObjet'); oc=x.a('ObjectInfo').outputs['Color']; mObj=x.p(Base_Color=(.02,.02,.02),Emission_Color=oc,Emission_Strength=.95)
def usinee(x,rep,sec):
    """Face de coupe usinée. On voit le dos de la paroi du fond : le point où le regard traverse le plan de coupe est recalculé, puis strié et éclairé."""
    bpy.context.view_layer.update(); W=rep.matrix_world; O=W.translation; ax=[W.to_3x3().col[i].normalized() for i in range(3)]
    def vm(op,*q):
        n=x.a('VectorMath',operation=op)
        for i,z in enumerate(q):
            if isinstance(z,(int,float)): n.inputs['Scale'].default_value=z
            elif isinstance(z,(tuple,list,V)): n.inputs[i].default_value=tuple(z)
            else: x.l.new(z,n.inputs[i])
        return n.outputs['Value' if op=='DOT_PRODUCT' else 'Vector']
    g=x.a('NewGeometry'); P,I=vm('SUBTRACT',g.outputs['Position'],tuple(O)),g.outputs['Incoming']; py,pz,iy,iz=[vm('DOT_PRODUCT',q,tuple(a)) for q in(P,I) for a in ax[1:]]
    t=lambda p,i,s: x.M('MULTIPLY',x.M('DIVIDE',x.M('MULTIPLY',p,-1.),i),x.M('GREATER_THAN' if s else 'LESS_THAN',p,0.)); ty,tz=t(py,iy,1),t(pz,iz,0); tm=x.M('MAXIMUM',x.M('MAXIMUM',ty,tz),0.)
    n_=x.a('VectorMath',operation='SCALE'); x.l.new(I,n_.inputs[0]); x.set(n_,'Scale',tm); q=vm('ADD',P,n_.outputs['Vector']); face=x.M('GREATER_THAN',ty,tz)
    al=x.a('ObjectInfo').outputs['Random']; k=x.a('CombineXYZ'); x.set(k,0,vm('DOT_PRODUCT',q,tuple(ax[0]))); x.set(k,1,x.M('ADD',vm('DOT_PRODUCT',q,tuple(ax[1])),vm('DOT_PRODUCT',q,tuple(ax[2])))); x.set(k,2,x.M('MULTIPLY',al,9.))
    mp=x.a('Mapping'); x.set(mp,0,k.outputs[0]); mp.inputs['Scale'].default_value=(1500,26,1); st=x.noise(mp.outputs[0],1.,2); ta=x.noise(k.outputs[0],24,4)
    mv=x.a('Mix',data_type='VECTOR'); x.l.new(face,mv.inputs[0]); mv.inputs[4].default_value=tuple(ax[2]); mv.inputs[5].default_value=tuple(-ax[1]); no=mv.outputs[1]
    b=x.a('VectorMath',operation='SCALE'); b.inputs[0].default_value=tuple(ax[0]); x.set(b,'Scale',x.M('MULTIPLY_ADD',st,.34,-.17)); no=vm('NORMALIZE',vm('ADD',no,b.outputs['Vector'])); neg=vm('SCALE',I,-1.); rf=vm('REFLECT',neg,no)
    lob=lambda d,e: x.M('POWER',x.M('MAXIMUM',vm('DOT_PRODUCT',rf,tuple(V(d).normalized())),0.),e)
    f=x.M('ADD',x.M('ADD',.085,x.M('MULTIPLY',lob((-.35,-.75,.55),3.),.50)),x.M('ADD',x.M('MULTIPLY',lob((.55,-.25,.80),7.),.60),x.M('MULTIPLY',lob((-.75,-.35,.1),6.),.22)))
    f=x.M('MULTIPLY',f,x.M('MULTIPLY',x.M('MULTIPLY_ADD',al,.42,.70),x.M('MULTIPLY',x.M('MULTIPLY_ADD',st,.5,.75),x.M('MULTIPLY_ADD',ta,.7,.62)))); mx=max(sec); e=x.a('Emission'); e.inputs[0].default_value=(*[z/mx for z in sec],1) if mx>.7 else (.93,.96,1.,1); x.set(e,1,f); return e
def coupe(m,rep=None,sec=(.42,.48,.58),fo=.36):
    """Copie du matériau dont le quart avant (y<0 et z>0 dans le repère donné) est enlevé ; l'intérieur du métal est peint en couleur de coupe."""
    k=m.copy(); k.name=m.name+'_c'; t=k.node_tree; x=N.__new__(N); x.m=k; x.t=t; x.n=t.nodes; x.l=t.links; x.o=next(n for n in x.n if n.type=='OUTPUT_MATERIAL'); s=x.o.inputs[0].links[0].from_socket
    tc=x.a('TexCoord'); tc.object=rep; sp=x.a('SeparateXYZ'); x.set(sp,0,tc.outputs['Object']); q=x.M('MULTIPLY',x.M('LESS_THAN',sp.outputs[1],0.),x.M('GREATER_THAN',sp.outputs[2],0.))
    
    if fo<.9 and rep: e=usinee(x,rep,sec)
    else: e=x.a('Emission'); e.inputs[0].default_value=(*sec,1); e.inputs[1].default_value=fo
    g=x.a('NewGeometry'); a=x.a('MixShader'); x.set(a,0,g.outputs['Backfacing']); x.l.new(s,a.inputs[1]); x.l.new(e.outputs[0],a.inputs[2])
    tr=x.a('BsdfTransparent'); b=x.a('MixShader'); x.set(b,0,q); x.l.new(a.outputs[0],b.inputs[1]); x.l.new(tr.outputs[0],b.inputs[2]); x.l.new(b.outputs[0],x.o.inputs[0]); return k
def peint(o,m): o.data.materials.clear(); o.data.materials.append(m); o.data.polygons.foreach_set('material_index',np.zeros(len(o.data.polygons),np.int32))
# ---------------------------------------------------------------- formes et mouvements
def tourne(n,prof,c,m,ns=48,lisse=True):
    """Solide de révolution autour de X : prof = [(x, r)…]."""
    a=np.linspace(0,2*np.pi,ns,endpoint=False); p=np.array(prof,float); v=np.stack([np.repeat(p[:,0],ns),np.outer(p[:,1],np.cos(a)).ravel(),np.outer(p[:,1],np.sin(a)).ravel()],1); k=len(p); f=[(i*ns+j,(i+1)*ns+j,(i+1)*ns+(j+1)%ns,i*ns+(j+1)%ns) for i in range(k-1) for j in range(ns)]
    o=mesh(n,v,f,c,m,lisse); md=o.modifiers.new('b','EDGE_SPLIT'); md.split_angle=.6; return o
def cyl(n,x0,x1,r,c,m,ns=40): return tourne(n,[(x0,0),(x0,r),(x1,r),(x1,0)],c,m,ns)
def tube(n,x0,x1,r,ri,c,m,ns=48): return tourne(n,[(x0,ri),(x0,r),(x1,r),(x1,ri),(x0,ri)],c,m,ns)
def engr(n,r,nd,x0,x1,c,m,hd=.0055,ri=.012):
    ang=[];
    for i in range(nd):
        for q,rr in((-.30,-1),(-.16,1),(.16,1),(.30,-1)): ang.append(((i+q)/nd*2*np.pi,r+rr*hd/2))
    k=len(ang); v=[(xx,rr*math.cos(a),rr*math.sin(a)) for xx in(x0,x1) for a,rr in ang]+[(xx,ri*math.cos(a),ri*math.sin(a)) for xx in(x0,x1) for a,rr in ang]
    f=[]
    for j in range(k): h=(j+1)%k; f+= [(j,h,k+h,k+j),(2*k+j,2*k+h,h,j),(k+j,k+h,3*k+h,3*k+j)]
    return mesh(n,v,f,c,m)
def vide(n,p,c,rot=(0,0,0)): o=link(bpy.data.objects.new(n,None),c); o.location=p; o.rotation_euler=rot; o.empty_display_size=.05; return o
def sous(o,p,monde=False):
    o.parent=p
    if monde: bpy.context.view_layer.update(); o.matrix_parent_inverse=p.matrix_world.inverted()
    return o
def tour(o,a,b,n0,n1):
    for f,n in((a-1,n0),(b+1,n1)): o.rotation_euler.x=n*2*math.pi; o.keyframe_insert('rotation_euler',index=0,frame=f)
    interp(o,'LINEAR')
def cles(o,ch,ks,t='BEZIER'):
    for f,v in ks: setattr(o,ch,v); o.keyframe_insert(ch,frame=f)
    interp(o,t)
def pose(o,M): o.data.transform(M@o.matrix_world); o.matrix_world=Matrix(); return o
def lot(nom,c,garde=None,M=Matrix()):
    """Charge un sous-ensemble, posé par M ; renvoie {repère: [objets]}, sommets dans le repère du monde."""
    r={}; L=charge(nom,c); bpy.context.view_layer.update()
    for o in L:
        if garde and not garde(o['ref']): bpy.data.objects.remove(o); continue
        if o.data.users>1: o.data=o.data.copy()
        pose(o,M); r.setdefault(o['ref'],[]).append(o)
    return r
def fini():
    for m in list(bpy.data.materials):
        if '~' in m.name and not m.get('ok'): habille(m)
def usine(n,base,rug,sens=1.,gr=.05):
    """Acier usiné : fines stries de tour, taches d'huile, petites rayures."""
    x=N(n); o=x.a('TexCoord').outputs['Object']; mp=x.a('Mapping'); x.set(mp,0,o); mp.inputs['Scale'].default_value=(900*sens,14,14); st=x.noise(mp.outputs[0],1.,2); ta=x.noise(o,55,4); fi=x.noise(o,420,3)
    b=x.a('Bump'); b.inputs['Strength'].default_value=gr; b.inputs['Distance'].default_value=.0004; x.set(b,'Height',x.M('ADD',st,x.M('MULTIPLY',fi,.35)))
    return x.p(Base_Color=x.mix(x.ramp(ta,(.35,0.),(.68,1.)),tuple(q*.62 for q in base),base),Metallic=1.,Roughness=x.M('ADD',x.M('MULTIPLY_ADD',st,.16,rug-.08),x.M('MULTIPLY',ta,.10)),Normal=b.outputs[0])
mpl=simple('plaque',(.40,.41,.43),1.,.27)
x=N('cable'); o_=x.a('TexCoord').outputs['Object']; mCab=x.p(Base_Color=x.mix(x.noise(o_,160,2),(.05,.05,.055),(.62,.61,.58)),Metallic=1.,Roughness=.32)
def cache(o): o.hide_render=True; o['cache']=1
def trie(g,regles,defaut=None):
    """regles : [(repères ou fonction, matériau ou None pour garder le sien)] ; le reste prend defaut, ou disparaît."""
    for r,l in g.items():
        for o in l:
            for q,m in regles:
                if (q(r) if callable(q) else r in q):
                    if m: peint(o,m)
                    break
            else: peint(o,defaut) if defaut else cache(o)
_cp={}
def cp(m,rep):
    """Matériau m, quart avant enlevé dans le repère rep ; l'huile garde sa couleur dans la coupe."""
    k=(m.name,rep.name)
    if k not in _cp: _cp[k]=coupe(m,rep,*((tuple(q*.9 for q in OR),1.) if m is hP else (tuple(q*.9 for q in BL),1.) if m is hR else ()))
    return _cp[k]
def tous(o,rep):
    for i,m in enumerate(o.data.materials):
        if m: o.data.materials[i]=cp(m,rep)
def anime(p,f0=1):
    """Avancement 0→1 du tableau p à l'image f."""
    a,b=PLANS[p]; return lambda f:(f-a+1)/(b-a+2)
def images(p): a,b=PLANS[p]; return range(a-1,b+2)
# ---------------------------------------------------------------- mécanismes
def moteur_elec(p,arb,x0,x1,re,Z,tours):
    """Moteur à cage : rotor à barres sur l'arbre, stator et bobines coupés."""
    c=col[p]; ro=re*.56; rep=vide('repSt'+p,(0,0,Z),c); L=x1-x0
    sous(tourne('rotor',[(x0+.06*L,.02),(x0+.06*L,ro),(x1-.06*L,ro),(x1-.06*L,.02)],c,fonce,56),arb)
    for i in range(28):
        a=i/28*6.283; o=cyl(f'barre{i}',x0+.045*L,x1-.045*L,.0055,c,cuivre,10); sous(o,arb); o.location=(0,(ro-.001)*math.cos(a),(ro-.001)*math.sin(a))
    for xx in(x0+.035*L,x1-.035*L): sous(tube('bague',xx-.008,xx+.008,ro,ro*.72,c,cuivre),arb)
    st=coupe(simple('tole'+p,(.30,.32,.35),.9,.4),rep,(.25,.30,.36)); bo=coupe(cuivre,rep,CU); tube('stator',x0+.09*L,x1-.09*L,re*.97,ro+.006,c,st,72).location.z=Z; rb=ro+.032
    for i in range(36):
        a=(i+.5)/36*6.283; o=cyl(f'bobine{i}',x0,x1,.0085,c,bo,10); o.location=(0,rb*math.cos(a),Z+rb*math.sin(a))
    for xx in(x0,x1):
        bpy.ops.mesh.primitive_torus_add(major_radius=rb,minor_radius=.024,major_segments=72,minor_segments=14,rotation=(0,math.pi/2,0),location=(xx,0,0)); o=bpy.context.object; [q.objects.unlink(o) for q in list(o.users_collection)]; link(o,c); bpy.ops.object.transform_apply(location=True,rotation=True); o.data.materials.append(bo); o.location.z=Z
def ventilo(p,arb,x,r):
    for i in range(8):
        o=mesh('pale',[(x-.03,.03,-.002),(x+.03,.03,.002),(x+.03,r,.002),(x-.03,r,-.002)],[(0,1,2,3)],col[p],laiton); sous(o,arb); o.rotation_euler.x=i/8*6.283
def pompe(p,arb,n,x0,e,Z,tours,incl=None):
    """Pompe à pistons axiaux : barillet à neuf pistons entraîné par l'arbre ; tours : total ou fonction de l'image ; incl : inclinaison (rad) du plateau à l'image f, 17° sinon."""
    c=col[p]; Rp=.050*e; rp=.0125*e; an=math.radians(17); xp=x0+.075*e+.02; bL=.085*e; xb=xp+.052*e; ph=tours if callable(tours) else lambda f:anime(p)(f)*tours
    o=tourne(n+'plateau',[(-.012*e,.02),(-.012*e,.075*e),(.004*e,.075*e),(.004*e,.02)],c,laiton,56); o.location=(xp,0,Z); o.rotation_euler=(0,an,0); pl=o
    sous(tourne(n+'barillet',[(xb,.019),(xb,Rp+rp*1.75),(xb+bL,Rp+rp*1.75),(xb+bL,.019)],c,FV,56),arb); sous(cyl(n+'moyeu',xb,xb+bL,.026*e,c,acier),arb); tube(n+'glace',xb+bL+.001,xb+bL+.010*e,Rp+rp*1.9,.02,c,laiton).location.z=Z
    P=[]
    for i in range(9):
        a=i/9*6.283; py,pz=Rp*math.cos(a),Rp*math.sin(a)
        q=tourne(f'{n}p{i}',[(-.008*e,0),(-.006*e,.011*e),(.002*e,.012*e),(.006*e,.007*e),(.014*e,rp*.8),(.018*e,rp),(.075*e,rp),(.075*e,0)],c,acier,20); sous(q,arb); q.location=(xp,py,pz)
        h=cyl(f'{n}h{i}',0,1,rp*.98,c,mObj,16); sous(h,arb); P.append((q,h,a,py,pz))
    for f in images(p):
        th=ph(f)*2*math.pi
        if incl: an=incl(f); pl.rotation_euler=(0,an,0); pl.keyframe_insert('rotation_euler',frame=f)
        for q,h,a,py,pz in P:
            dx=.006*e+math.tan(an)*Rp*math.sin(a+th); q.location=(xp+dx,py,pz); q.keyframe_insert('location',index=0,frame=f); xf=xp+dx+.075*e; h.location=(xf,py,pz); h.scale=(max(.002,xb+bL-xf),1,1); h.keyframe_insert('location',index=0,frame=f); h.keyframe_insert('scale',index=0,frame=f)
            h.color=(*(OR if math.cos(a+th)>0 else BL),1); h.keyframe_insert('color',frame=f)
def moteur_brise(p,rep,tours):
    """Moteur à axe brisé, sept pistons ; repère rep : arbre le long de +X, bride à x = 0."""
    c=col[p]; mot,bz=sous(vide('arbreMB'+p,(0,0,0),c),rep),sous(vide('axeB'+p,(.138,0,.018),c,(0,math.radians(-17),0)),rep); bar=sous(vide('barB'+p,(0,0,0),c),bz); tour(mot,*PLANS[p],0,tours); tour(bar,*PLANS[p],0,tours); u=anime(p)
    sous(cyl('am',-.10,.038,.016,c,acier),mot); sous(tourne('platM',[(.030,0),(.030,.066),(.048,.066),(.048,0)],c,laiton),mot); sous(tourne('barM',[(.010,.012),(.010,.064),(.100,.064),(.100,.012)],c,FV),bar); sous(cyl('axm',-.03,.1,.010,c,acier),bar)
    Mb=Matrix.Translation((.138,0,.018))@Matrix.Rotation(math.radians(-17),4,'Y'); P=[]
    for i in range(7): P.append((sous(tourne(f'pm{i}',[(0,0),(0,.0075),(.02,.0055),(.045,.0125),(.085,.0125),(.085,0)],c,acier,18),rep),sous(cyl(f'hm{i}',0,1,.0125,c,mObj,14),rep),i/7*6.283))
    def frm(o,a,b): d=b-a; o.location=a; o.rotation_mode='QUATERNION'; o.rotation_quaternion=d.to_track_quat('X','Z'); return d.length
    for f in images(p):
        t=u(f)*tours*2*math.pi
        for q,h,a in P:
            A_=V((.048,.048*math.cos(a+t),.048*math.sin(a+t))); B_=Mb@V((.105,.046*math.cos(a+t),.046*math.sin(a+t))); L_=frm(q,A_,B_); z=A_+(B_-A_).normalized()*.085; frm(h,z,B_); h.scale=(max(.002,L_-.085),1,1); h.color=(*(OR if math.cos(a+t)>0 else BL),1)
            for k in('location','rotation_quaternion'): q.keyframe_insert(k,frame=f); h.keyframe_insert(k,frame=f)
            h.keyframe_insert('scale',frame=f); h.keyframe_insert('color',frame=f)
    return mot
def couronne(n,r,nd,x0,x1,re,c,m,hd=.006):
    """Couronne à denture intérieure."""
    ang=[((i+q)/nd*2*np.pi,r-rr*hd/2) for i in range(nd) for q,rr in((-.30,-1),(-.16,1),(.16,1),(.30,-1))]; k=len(ang); v=[(xx,rr*math.cos(a),rr*math.sin(a)) for xx in(x0,x1) for a,rr in ang]+[(xx,re*math.cos(a),re*math.sin(a)) for xx in(x0,x1) for a,rr in ang]; f=[]
    for j in range(k): h=(j+1)%k; f+=[(h,j,k+j,k+h),(2*k+j,2*k+h,3*k+h,3*k+j),(j,h,2*k+h,2*k+j),(k+h,k+j,3*k+j,3*k+h)]
    return mesh(n,v,f,c,m)
def planetaire(p,rep,x0,L,zs,zp,mo,m_ent,ent,sor,tours):
    """Étage planétaire : solaire mené par ent, couronne fixe, porte-satellites sur sor. tours : ceux de l'entrée."""
    c=col[p]; rs,rq=zs*mo/2,zp*mo/2; zc=zs+2*zp; rc=zc*mo/2; hd=mo*1.8; sous(engr('sol',rs,zs,x0,x0+L,c,m_ent,hd),ent); sous(couronne('cour',rc,zc,x0,x0+L,rc+.010,c,cp(fonce,rep),hd),rep)
    ts=tours*zs/(zs+zc)
    for i in range(4):
        a=i/4*6.283; e=sous(vide(f'sat{i}{p}',(0,(rs+rq)*math.cos(a),(rs+rq)*math.sin(a)),c),sor); sous(engr(f'sa{i}',rq,zp,x0,x0+L,c,laiton,hd,ri=.006),e); sous(cyl(f'ax{i}',x0-.012,x0+L+.004,.006,c,acier,20),e); tour(e,*PLANS[p],0,-ts*zc/zp)
    sous(tube('porte',x0-.018,x0-.008,rs+rq+.014,.014,c,acier),sor); return ts
def train(p,n,x0,x1,zs,zp,m,npl,sol,cour,por,ns,nc,rep,nr=lambda f:0.,re=None):
    """Train épicycloïdal dont les trois membres peuvent tourner ; sol, cour, por : repères déjà animés ; ns, nc, nr : tours à l'image f. Dentures calées."""
    c=col[p]; rs,rq=zs*m/2,zp*m/2; zc=zs+2*zp; rc=zc*m/2; hd=m*1.8; P2=2*math.pi; sous(engr(n+'sol',rs,zs,x0,x1,c,acier,hd,ri=rs*.45),sol);
    for i in range(npl):
        a=i/npl*P2; ph=a+math.pi-(.5-(a*zs/P2)%1.)*P2/zp; e=sous(vide(f'{n}s{i}',(0,(rs+rq)*math.cos(a),(rs+rq)*math.sin(a)),c),por); g=sous(engr(f'{n}p{i}',rq,zp,x0,x1,c,laiton,hd,ri=rq*.42),e); sous(cyl(f'{n}a{i}',x0-.004,x1+.003,rq*.40,c,acier,24),e)
        suit(e,p,lambda f,ph=ph:ph/P2-(ns(f)-nc(f))*zs/zp)
        if i==0: psi=-((-ph*zp/P2)-.5)*P2/zc
    k=couronne(n+'cour',rc,zc,x0,x1,re or rc+.008,c,cp(acier,rep),hd); k.data.transform(Matrix.Rotation(psi,4,'X')); sous(k,cour)
    for u,v in((x0-.006,x0-.002),(x1+.001,x1+.004)): sous(tube(n+'porte',u,v,rs+rq+rq*.55,rs*1.15,c,cp(fonce,rep)),por)
def chaine(p,n,cx1,cz1,r1,cx2,cz2,r2,rep,pas,e,h,rl,nt,rangs=(0.,)):
    """Chaîne à rouleaux dans le plan y-z du repère rep, autour de deux pignons ; nt : tours du pignon 1, ou fonction de l'image."""
    ph=nt if callable(nt) else lambda f:anime(p)(f)*nt; c=col[p]; dx,dz=cx2-cx1,cz2-cz1; D_=math.hypot(dx,dz); th=math.atan2(dz,dx); al=math.acos((r1-r2)/D_)
    q_=[(cx1+r1*math.cos(a),cz1+r1*math.sin(a)) for a in np.linspace(th+al,th+2*math.pi-al,300)]+[(cx2+r2*math.cos(a),cz2+r2*math.sin(a)) for a in np.linspace(th-al,th+al,300)]; q_.append(q_[0]); q_=np.array(q_); cu=np.r_[0,np.cumsum(np.hypot(*np.diff(q_,axis=0).T))]; L_=cu[-1]; k_=2*round(L_/pas/2); pm_=L_/k_; dd=[]
    for ty in(0,1):
        v,f=[],[]
        for xr in rangs:
            for s in(-1,1):
                yy=xr+s*(e*.62 if ty else e); a=np.linspace(-np.pi/2,np.pi/2,10); q=[(pm_/2+h*math.cos(t),h*math.sin(t)) for t in a]+[(-pm_/2-h*math.cos(t),-h*math.sin(t)) for t in a]; m=len(q); b=len(v); v+=[(yy+w*e*.12,y,z) for w in(-1,1) for y,z in q]; f+=[tuple(b+i for i in range(m))[::-1],tuple(b+m+i for i in range(m))]+[(b+i,b+(i+1)%m,b+m+(i+1)%m,b+m+i) for i in range(m)]
            b=len(v); v+=[(xr+s*e,-pm_/2+rl*math.cos(i/12*6.283),rl*math.sin(i/12*6.283)) for s in(-1,1) for i in range(12)]; f+=[(b+i,b+(i+1)%12,b+12+(i+1)%12,b+12+i) for i in range(12)]
        me=bpy.data.meshes.new(n+str(ty)); me.from_pydata(v,[],f); me.materials.append(mpl); dd.append(me)
    P_=lambda s:(np.interp(s%L_,cu,q_[:,0]),np.interp(s%L_,cu,q_[:,1])); print(n,k_,'maillons, pas',round(pm_*1000,2),flush=True)
    for i in range(k_):
        o=sous(link(bpy.data.objects.new(f'{n}_{i}',dd[i%2]),c),rep); pa=None
        for f in images(p):
            s=i*pm_+ph(f)*2*math.pi*r1; u1,w1=P_(s); u2,w2=P_(s+pm_); an=math.atan2(w2-w1,u2-u1)
            while pa is not None and an-pa>math.pi: an-=2*math.pi
            while pa is not None and an-pa<-math.pi: an+=2*math.pi
            pa=an; o.location=(0,(u1+u2)/2,(w1+w2)/2); o.rotation_euler=(an,0,0); o.keyframe_insert('location',frame=f); o.keyframe_insert('rotation_euler',frame=f)
        interp(o,'LINEAR')
def chambre(p,n,ri,re,xa,xb,m,ZV,YV=0.):
    """Huile entre deux abscisses mobiles (fonctions sans argument, lues image par image)."""
    o=tube(n,0,1,re,ri,col[p],m,40); o.location=(0,YV,ZV)
    for f in images(p): bpy.context.scene.frame_set(f); a,b=xa(),xb(); o.location.x=a; o.scale.x=max(.001,b-a); o.keyframe_insert('location',index=0,frame=f); o.keyframe_insert('scale',index=0,frame=f)
    interp(o,'LINEAR'); return o
def tige(p,x0,x1,Z,parent,r=.0349,traits=(),Y=0.):
    o=tube('tige'+p,x0,x1,r,r-.0049,col[p],acier); sous(o,parent)
    for q in range(4):
        if traits: sous(mesh('trait',[(xx,(r+.0003)*math.cos(q*1.57+d),(r+.0003)*math.sin(q*1.57+d)) for xx in traits for d in(-.14,0,.14)],[(0,1,4,3),(1,2,5,4)],col[p],laiton),parent)
    return o
def morceau(n,prof,a,da,m,c,k=44,larg=None):
    """Secteur fermé d'une pièce de révolution : profil (x, r, matière) balayé de a-da à a+da ; avec larg, lame à flancs parallèles."""
    t_=np.linspace(-1,1,k); q=len(prof); v=[]
    for t in t_:
        for z in prof:
            w=(t*larg/2,math.sqrt(max(1e-9,z[1]**2-(t*larg/2)**2))) if larg else (z[1]*math.sin(t*da),z[1]*math.cos(t*da)); v.append((z[0],w[1]*math.cos(a)-w[0]*math.sin(a),w[1]*math.sin(a)+w[0]*math.cos(a)))
    f=[(i*q+j,i*q+(j+1)%q,(i+1)*q+(j+1)%q,(i+1)*q+j) for i in range(k-1) for j in range(q)]; mi=[prof[j][2] for i in range(k-1) for j in range(q)]+[0,0]; f+=[tuple(range(q))[::-1],tuple((k-1)*q+j for j in range(q))]
    import bmesh; me=bpy.data.meshes.new(n); me.from_pydata(v,[],f); [me.materials.append(z) for z in m]; me.polygons.foreach_set('material_index',mi); me.polygons.foreach_set('use_smooth',[True]*len(f)); me.update(); bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free()
    o=link(bpy.data.objects.new(n,me),c); w=o.modifiers.new('w','EDGE_SPLIT'); w.split_angle=math.radians(24); return o
def grains(n,x0,x1,larg,r,a,c,m,nx=60,ny=20):
    """Plaquette de grip : pointes de carbure serrées, tirées au hasard (toujours les mêmes)."""
    g=np.random.default_rng(int(abs(x0)*1e5)+int(a*100)); X=np.linspace(x0,x1,nx); T_=np.linspace(-larg/2,larg/2,ny); v=[]
    for i,xx in enumerate(X):
        for j,t in enumerate(T_):
            b=i in(0,nx-1) or j in(0,ny-1); q=math.sqrt(r*r-t*t)+(.0016 if b else -g.random()**1.6*.0016); v.append((xx,q*math.cos(a)-t*math.sin(a),q*math.sin(a)+t*math.cos(a)))
    return mesh(n,v,[(i*ny+j,i*ny+j+1,(i+1)*ny+j+1,(i+1)*ny+j) for i in range(nx-1) for j in range(ny-1)],c,m)
mJ,mCb,mBol=usine('mors',(.50,.505,.52),.30,1.,.10),usine('carbure',(.17,.175,.19),.26,.6,.05),usine('bol',(.44,.45,.47),.27,1.,.06)
import heapq
def boyaux(p,objs,classe,duree,phases=4.6):
    """Le circuit d'huile : chaque boyau s'allume depuis sa source. classe(bout a, bout b) → (source, retour ?, départ en m) ou None (éteint)."""
    c=col[p]; comps=[]; champ={}
    for o in objs:
        me=o.data; nv=len(me.vertices); co=np.empty(nv*3,np.float32); me.vertices.foreach_get('co',co); co=co.reshape(-1,3); u,inv=np.unique(np.round(co,4),axis=0,return_inverse=True); inv=inv.ravel()
        ne=len(me.edges); ed=np.empty(ne*2,np.int32); me.edges.foreach_get('vertices',ed); ed=inv[ed].reshape(-1,2); par=np.arange(len(u))
        def rac_(i):
            while par[i]!=i: par[i]=par[par[i]]; i=par[i]
            return i
        for a,b in ed:
            ra,rb=rac_(a),rac_(b)
            if ra!=rb: par[ra]=rb
        rr=np.array([rac_(i) for i in range(len(u))]); adj=[[] for _ in range(len(u))]
        for a,b in ed: d=float(np.linalg.norm(u[a]-u[b])); adj[a].append((b,d)); adj[b].append((a,d))
        champ[o.name]=[o]+[np.zeros(nv,np.float32) for _ in range(3)]
        for q in dict.fromkeys(rr[inv].tolist()):
            ids=np.nonzero(rr==q)[0]
            if np.linalg.norm(np.ptp(u[ids],axis=0))>.35: comps.append((o,ids,u,inv,adj))
    def geod(adj,src):
        D_={int(src):0.}; h=[(0.,int(src))]
        while h:
            d,i=heapq.heappop(h)
            if d>D_.get(i,9e9): continue
            for j,l in adj[i]:
                if d+l<D_.get(j,9e9): D_[j]=d+l; heapq.heappush(h,(d+l,j))
        return D_
    for o,ids,u,inv,adj in comps:
        D0=geod(adj,ids[0]); s=max(D0,key=D0.get); D1=geod(adj,s); e=max(D1,key=D1.get); k=classe(u[s],u[e]); print('boyau',[round(float(z),2) for z in u[s]],[round(float(z),2) for z in u[e]],round(D1[e],2),k,flush=True)
        if not k: continue
        src=s if np.linalg.norm(u[s]-np.array(k[0]))<np.linalg.norm(u[e]-np.array(k[0])) else e; D2=geod(adj,src); vi=np.nonzero(np.isin(inv,ids))[0]; A=champ[o.name]; A[1][vi]=k[2]+np.array([D2.get(int(inv[z]),0.) for z in vi],np.float32); A[2][vi]=float(k[1]); A[3][vi]=1.
    x=N('flux'); at=lambda n: x.a('Attribute',attribute_name=n).outputs['Fac']; tps=x.a('Value'); tps.name='front'; ph=x.a('Value'); ph.name='phase'; d_=at('dist'); rt_=at('retour'); ok_=at('boyau')
    on=x.M('MULTIPLY',x.ramp(x.M('SUBTRACT',tps.outputs[0],d_),(0.,0.),(.25,1.)),ok_); sg=x.M('SUBTRACT',1.,x.M('MULTIPLY',rt_,2.)); on_e=x.ramp(x.M('SUBTRACT',tps.outputs[0],d_),(0.,1.),(.5,0.))
    b_=x.M('POWER',x.M('MULTIPLY_ADD',x.M('SINE',x.M('MULTIPLY',x.M('SUBTRACT',d_,x.M('MULTIPLY',ph.outputs[0],sg)),17.)),.5,.5),3.); cc=x.mix(rt_,OR,BL); t_=x.M('MULTIPLY',on,on_e)
    m=x.p(Base_Color=(.012,.012,.014),Roughness=.35,Emission_Color=x.mix(t_,cc,(1,.9,.7)),Emission_Strength=x.M('ADD',x.M('MULTIPLY',on,x.M('MULTIPLY_ADD',b_,1.5,.32)),x.M('MULTIPLY',t_,4.))); a0,b0=PLANS[p]
    for s_,ks in((tps.outputs[0],((a0,0.),(a0+10,.3),(a0+.73*(b0-a0),duree),(b0,duree+5.))),(ph.outputs[0],((a0,0.),(b0,phases*(b0-a0+1)/96)))):
        for f,v in ks: s_.default_value=v; s_.keyframe_insert('default_value',frame=f)
    interp(x.t,'LINEAR')
    for o,A,B,C_ in champ.values():
        for n_,v in(('dist',A),('retour',B),('boyau',C_)): o.data.attributes.new(n_,'FLOAT','POINT').data.foreach_set('value',v)
        peint(o,m)
def suit(o,p,fn):
    """Rotation autour de X donnée image par image : fn(image) en tours."""
    for f in images(p): o.rotation_euler.x=fn(f)*2*math.pi; o.keyframe_insert('rotation_euler',index=0,frame=f)
    interp(o,'LINEAR')
def verin(p,n,Y,Z,F,G,E,P,re,ri,rt,corps_,tige_,pousse,m=None):
    """Vérin le long de X, coupé : fond F, presse-étoupe G, œil de tige E, piston P (abscisses à la position de repos des porteurs corps_ et tige_). pousse : l'huile sous pression est du côté du fond."""
    c=col[p]; s=1 if G>F else -1; rep=sous(vide('repV'+n,(0,Y,Z),c),corps_); m=m or simple('fut'+n,(.055,.058,.064),.8,.34); chr_=bpy.data.materials.get('chrome') or simple('chrome',(.80,.81,.83),1.,.09)
    def t(nom,pr,mt,par): o=tourne(n+nom,pr if s>0 else [(x,r) for x,r in pr[::-1]],c,mt,64); o.location=(0,Y,Z); return sous(o,par)
    a=lambda q:s*q
    t('fut',[(F,ri),(F,re),(G-a(.02),re),(G-a(.02),ri),(F,ri)],cp(m,rep),corps_); t('fond',[(F-a(.05),0),(F-a(.05),re*.93),(F,re*.93),(F,ri),(F+a(.015),ri),(F+a(.015),0)],cp(m,rep),corps_)
    t('presse',[(G-a(.03),rt+.0003),(G-a(.03),ri),(G-a(.01),ri),(G-a(.01),re*1.12),(G+a(.035),re*1.12),(G+a(.035),rt+.0003),(G-a(.03),rt+.0003)],cp(fonce,rep),corps_)
    t('tige',[(P,0),(P,rt),(E,rt),(E,0)],chr_,tige_); e=ri*.5; t('piston',[(P-a(e),0),(P-a(e),ri*.97),(P-a(e*.85),ri-.0003),(P+a(e*.85),ri-.0003),(P+a(e),ri*.97),(P+a(e),0)],laiton,tige_)
    for q in(-.45,0,.45): t('seg',[(P+a(e*q-.0025),ri*.9),(P+a(e*q-.0025),ri+.0002),(P+a(e*q+.0025),ri+.0002),(P+a(e*q+.0025),ri*.9)],fonce,tige_)
    xc,xt=lambda:corps_.matrix_world.translation.x,lambda:tige_.matrix_world.translation.x
    def ch(nom,r0,u,v,mt): chambre(p,n+nom,r0,ri-.0002,(u if s>0 else v),(v if s>0 else u),cp(mt,rep),Z,Y)
    ch('hF',0.,lambda:F+a(.016)+xc(),lambda:P-a(e+.001)+xt(),hP if pousse else hR); ch('hG',rt,lambda:P+a(e+.001)+xt(),lambda:G-a(.031)+xc(),hR if pousse else hP)
def verin_libre(p,n,A,B,L0,Lf,lt,re,ri,rt,m,mg,quart=0.):
    """Vérin articulé aux deux bouts, coupé : A(f) et B(f) sont les axes du fond et de la tige, Lf la longueur du fût depuis A, lt celle de la tige depuis B. L'huile rouge est du côté qui pousse ; quart : angle du quart enlevé autour de l'axe."""
    c=col[p]; fu,ti=vide('fut'+n,(0,0,0),c),vide('tig'+n,(0,0,0),c); rep=sous(vide('repL'+n,(0,0,0),c,(quart,0,0)),fu); chr_=bpy.data.materials.get('chrome') or simple('chrome',(.80,.81,.83),1.,.09); g=lambda nom,pr,mt,par:sous(tourne(n+nom,pr,c,mt,56),par); x0=.055
    V_=[(f,V(A(f)),V(B(f))) for f in images(p)]; q0=(V_[0][2]-V_[0][1]).to_track_quat('X','Z'); fu.rotation_mode=ti.rotation_mode='QUATERNION'; fu.location=V_[0][1]; fu.rotation_quaternion=q0
    g('fut',[(x0,ri),(x0,re),(Lf-.03,re),(Lf-.03,ri),(x0,ri)],cp(m,rep),fu); g('fond',[(.02,0),(.02,re*.95),(x0,re*.95),(x0,ri),(x0+.012,ri),(x0+.012,0)],cp(m,rep),fu); g('presse',[(Lf-.055,rt+.0003),(Lf-.055,ri),(Lf-.03,ri),(Lf-.03,re*1.1),(Lf+.015,re*1.1),(Lf+.015,rt+.0003),(Lf-.055,rt+.0003)],cp(fonce,rep),fu)
    g('tige',[(-lt,0),(-lt,rt),(-.02,rt),(-.02,0)],chr_,ti); e=ri*.45; g('piston',[(-lt-e,0),(-lt-e,ri*.97),(-lt-e*.85,ri-.0003),(-lt+e*.85,ri-.0003),(-lt+e,ri*.97),(-lt+e,0)],laiton,ti)
    for q,par in((0.,fu),(0.,ti)): o=sous(tube(n+'oeil',-.03,.03,re*.75,re*.38,c,m),par); o.rotation_euler=(0,math.pi/2,0)
    ch=[sous(tube(n+nom,0,1,ri-.0002,a,c,cp(mt,rep),40),fu) for nom,a,mt in(('hF1',0.,hP),('hF2',0.,hR),('hG1',rt,hR),('hG2',rt,hP))]; av=None
    for i,(f,a,b) in enumerate(V_):
        L=(b-a).length; q=(b-a).to_track_quat('X','Z'); u=(V_[min(i+1,len(V_)-1)][2]-V_[min(i+1,len(V_)-1)][1]).length-(V_[max(0,i-1)][2]-V_[max(0,i-1)][1]).length; s=u>=0 if abs(u)>1e-6 or av is None else av; av=s
        for o,w in((fu,a),(ti,b)): o.location=w; o.rotation_quaternion=q; o.keyframe_insert('location',frame=f); o.keyframe_insert('rotation_quaternion',frame=f)
        P=L-lt
        for o,ok,u0,u1 in((ch[0],s,x0+.013,P-e-.001),(ch[1],not s,x0+.013,P-e-.001),(ch[2],s,P+e+.001,Lf-.056),(ch[3],not s,P+e+.001,Lf-.056)): o.location=(u0,0,0); o.scale=(max(.0005,u1-u0) if ok else .0005,1,1); o.keyframe_insert('location',frame=f); o.keyframe_insert('scale',frame=f)
def vilebrequin(p,Z,xs,rc,lb,al,tours,rep,Y=0.,ordre=(0,2,3,1),temps4=True):
    """Moteur (ou compresseur) à pistons en ligne : vilebrequin le long de X, cylindres vers le haut, chemises coupées ; tours : tours à l'image f."""
    c=col[p]; vb=vide('vileb'+p,(0,Y,Z),c); suit(vb,p,tours); n=len(xs); pas=xs[1]-xs[0] if n>1 else al*2.2; ph=[0.,.5,.5,0.] if n==4 else [i/n for i in range(n)]; w=pas*.13; VT=Matrix.Rotation(-math.pi/2,4,'Y'); mP=usine('culot',(.60,.61,.63),.25); H=rc+lb
    for i in range(n+1): xx=xs[0]-pas/2+i*pas; sous(cyl(f'tour{i}',xx-pas*.2,xx+pas*.2,rc*.55,c,acier,36),vb)
    Q=[]
    for i,x in enumerate(xs):
        a=ph[i]*2*math.pi; cy_,cz_=-math.sin(a)*rc,math.cos(a)*rc; o=sous(cyl(f'man{i}',x-pas*.18,x+pas*.18,rc*.45,c,acier,32),vb); o.location=(0,cy_,cz_)
        for s in(-1,1):
            t=np.linspace(-1.15,1.15,14); pr=[(math.sin(u)*rc*.62,rc+math.cos(u)*rc*.62) for u in t]+[(rc*.95*math.sin(u),-rc*.55-rc*.75*max(0,math.cos(u-math.pi))) for u in np.linspace(math.pi/2,3*math.pi/2,14)]; k=len(pr); x0=x+s*pas*.25-w/2
            me=mesh(f'joue{i}',[(xx,-(u*math.cos(a)+v*math.sin(a)),-u*math.sin(a)+v*math.cos(a)) for xx in(x0,x0+w) for u,v in pr],[(j,(j+1)%k,k+(j+1)%k,k+j) for j in range(k)],c,fonce); sous(me,vb)
            fa=bpy.data.meshes.new('jf'); fa.from_pydata([(xx,-(u*math.cos(a)+v*math.sin(a)),-u*math.sin(a)+v*math.cos(a)) for xx in(x0,x0+w) for u,v in pr],[],[tuple(range(k))[::-1],tuple(range(k,2*k))]); fa.materials.append(fonce); sous(link(bpy.data.objects.new(f'jf{i}',fa),c),vb)
        hP_=al*1.05; pi=tourne(f'pist{i}',[(-hP_*.45,0),(-hP_*.45,al*.8),(-hP_*.6,al*.985)]+[(z,al*.985-(.0025 if (j%2) else 0)) for j,z in enumerate((.30*hP_,.30*hP_+.0001,.36*hP_,.36*hP_+.0001,.42*hP_,.42*hP_+.0001,.48*hP_,.48*hP_+.0001,.55*hP_))]+[(.6*hP_,al*.96),(.6*hP_,al*.6),(.52*hP_,al*.5),(.52*hP_,0)],c,mP,56); pi.data.transform(VT); pi.location.x=x; pi.location.y=Y
        bi=tourne(f'biel{i}',[(0,0),(0,.016),(lb,.012),(lb,0)],c,acier,20); bi.data.transform(VT); te=cyl('tete',-pas*.15,pas*.15,rc*.66,c,acier,32); te.parent=bi; pe=cyl('pied',-pas*.12,pas*.12,rc*.42,c,acier,28); pe.parent=bi; pe.location.z=lb
        h0=H+hP_*.62+.006; hu=tourne(f'gaz{i}',[(0,0),(0,al*.97),(1,al*.97),(1,0)],c,mObj,40); hu.data.transform(VT); hu.location=(x,Y,0)
        ch=tourne(f'chem{i}',[(H-2*rc-hP_*.75,al),(H-2*rc-hP_*.75,al+.007),(H+hP_*.75,al+.007),(H+hP_*.75,al),(H-2*rc-hP_*.75,al)],c,fonce,56); ch.data.transform(VT); ch.location=(x,Y,Z); peint(ch,cp(fonce,rep))
        Q.append((pi,bi,hu,a,h0,ordre.index(i)/n*2 if temps4 and n==4 else 0.,hP_))
    for f in images(p):
        t=tours(f)
        for pi,bi,hu,a,h0,dec,hP_ in Q:
            th=a+t*2*math.pi; y_,z_=-rc*math.sin(th),rc*math.cos(th); zp=z_+math.sqrt(lb*lb-y_*y_); pi.location.z=Z+zp; bi.location=(pi.location.x,Y+y_,Z+z_); bi.rotation_euler=(math.atan2(y_,zp-z_),0,0)
            zt=zp+hP_*.6; hu.location.z=Z+zt; hu.scale.z=max(.002,h0-zt); cy2=(t+a/(2*math.pi))%1.; tour2=int(math.floor(t+a/(2*math.pi)+1e-6)) ; feu=((tour2+int(round(dec)))%2==0) if temps4 else False
            if temps4: q=max(0.,1-cy2/.42) if feu and cy2<.42 else 0.; hu.color=(.02+1.6*q,.03+.55*q,.06+.08*q,1)
            else: hu.color=(*(BL if cy2<.5 else OR),1)
            for o,chs in((pi,('location',)),(bi,('location','rotation_euler')),(hu,('location','scale','color'))):
                for k_ in chs: o.keyframe_insert(k_,frame=f)
    return vb
def came_radiale(p,rep,x0,nl,rm,am,rg,np_,blo,tours,pist,long=.0155):
    """Moteur à came et pistons radiaux : l'huile sous un piston le pousse quand son galet descend un lobe. pist : [(objet, angle)] ; tours : tours du bloc à l'image f."""
    c=col[p]; L=[]
    for i,(o,a) in enumerate(pist):
        e=sous(vide(f'rad{i}',(x0,0,0),c,(a,0,0)),blo); g=sous(vide(f'gal{i}',(0,0,0),c),e); bpy.context.view_layer.update(); o.parent=g; o.matrix_parent_inverse=g.matrix_world.inverted()
        h=tourne(f'hr{i}',[(0,0),(0,long),(1,long),(1,0)],c,mObj,28); h.data.transform(Matrix.Rotation(math.pi/2,4,'Z')); sous(h,e); h.location=(0,.047,0); L.append((g,h,a))
    for f in images(p):
        t=tours(f)*2*math.pi
        for g,h,a in L:
            q=nl*(a+t); r=rm+am*math.cos(q)-rg; d=r-.1015; g.location.y=d; h.scale.y=max(.002,.063+d-.0475); h.color=(*(OR if math.sin(q)<0 else BL),1); g.keyframe_insert('location',frame=f); h.keyframe_insert('scale',frame=f); h.keyframe_insert('color',frame=f)
def gerotor(p,rep,x0,tours):
    """Moteur orbital : rotor à six lobes dans sept rouleaux ; repère rep, arbre le long de X, tranche centrée en x0 ; tours : total, ou fonction de l'image."""
    ph=tours if callable(tours) else lambda f:anime(p)(f)*tours; c=col[p]; fix=[]
    for i in range(7):
        a=i/7*6.283; o=sous(cyl(f'rl{i}',x0-.016,x0+.016,.0085,c,acier,18),rep); o.location=(0,.0405*math.cos(a),.0405*math.sin(a)); a+=6.283/14; h=sous(cyl(f'po{i}',x0-.013,x0+.013,.0082,c,mObj,16),rep); h.location=(0,.0375*math.cos(a),.0375*math.sin(a)); fix.append((h,a))
    sous(tube('stat',x0-.017,x0+.017,.056,.047,c,fonce,56),rep); an=np.linspace(0,2*np.pi,120,endpoint=False); ra=.0305+.0034*np.cos(6*an); me=bpy.data.meshes.new('rotorW'); me.from_pydata([(x0+s*.015,q*math.cos(a),q*math.sin(a)) for s in(-1,1) for q,a in zip(ra,an)],[],[tuple(range(120))[::-1],tuple(range(120,240))]+[(i,(i+1)%120,120+(i+1)%120,120+i) for i in range(120)]); me.materials.append(laiton); ro=sous(link(bpy.data.objects.new('rotorW',me),c),rep)
    for f in images(p):
        t=ph(f)*2*math.pi; ro.location=(0,.0035*math.cos(-6*t),.0035*math.sin(-6*t)); ro.rotation_euler=(t,0,0); ro.keyframe_insert('location',frame=f); ro.keyframe_insert('rotation_euler',frame=f)
        for h,a in fix: h.color=(*(OR if math.sin(a+6*t)>0 else BL),1); h.keyframe_insert('color',frame=f)
    interp(ro,'LINEAR')
def cable(p,tam,r,Lt,ri,dc=.0066):
    """Câble enroulé sur le tambour, spires jointives."""
    n=int(2*Lt/dc); sous(tourne('cable_enroule',[(-Lt,ri)]+[(-Lt+(i+q/6)*dc,r-.0033+.0033*math.sin(math.pi*q/6)) for i in range(n) for q in range(6)]+[(Lt,ri)],col[p],mCab,72),tam)
def fairfield(p,HT,O,W,FS,DS):
    """Transmission Fairfield à deux vitesses (feuille P021 de la DR600-MU, pièces d6-trans) ; HT : pose du modèle, O : axe et origine dans le monde.
    W : tours du moteur par image ; à l'image FS, l'huile change de côté et le baladeur passe du porte-satellites (1/3,5) au solaire (prise directe) en DS images. Renvoie (tours de sortie, tours du moteur, repères)."""
    c=col[p]; a0,b0=PLANS[p]; X0,YD,Y0=O; tr=lot('d6-trans',c,None,HT); fini(); out=[0.]; hi=lambda f:0. if f<FS else 1. if f>FS+DS else ease((f-FS)/DS)
    for f in range(a0,b0+3): out.append(out[-1]+W*(1/3.5+(1-1/3.5)*hi(f)))
    no=lambda f:out[max(0,min(len(out)-1,f-a0+1))]; nm=lambda f:W*(f-a0+1); npo=lambda f:nm(f)/3.5
    sor,sol,por=[vide(n,(0,YD,Y0),c) for n in('sortieT','solaireT','porteT')]
    E_=.000434; XT=lambda px:X0+(px-235)*E_; repT=vide('repT',(0,YD,Y0),c); bal=vide('baladeur',(0,0,0),c); cole=sous(vide('collier',(0,YD,Y0),c),bal); bpy.context.view_layer.update(); JB=.0105
    sats=[sous(vide(f'satT{i}',(0,111*E_*math.cos(i*2*math.pi/3),-111*E_*math.sin(i*2*math.pi/3)),c),por) for i in range(3)]; bpy.context.view_layer.update(); cs=[s.matrix_world.translation.copy() for s in sats]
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
    for o,fn in((sor,no),(sol,nm),(por,npo),(cole,no)): suit(o,p,fn) # après l'attache des pièces : leurs axes sont relevés au repos
    for o in sats: suit(o,p,lambda f:-(nm(f)-npo(f))*24/18)
    cles(bal,'location',[(a0-1,(-JB,0,0)),(FS,(-JB,0,0)),(FS+DS,(0,0,0)),(b0+1,(0,0,0))]); r0,r1=175*E_,199*E_
    def ch2(n,u,v,m,actif): # l'huile change de côté au moment du passage
        z=lambda q:(lambda:(q() if actif(bpy.context.scene.frame_current) else u())); chambre(p,n,r0,r1,u,z(v),cp(m,repT),Y0,YD)
    bas=(lambda:XT(371),lambda:XT(417)+bal.location.x); haut=(lambda:XT(457)+bal.location.x,lambda:XT(491)); av=lambda f:f<FS-4; ap=lambda f:f>=FS-4
    ch2('hb1',*bas,hR,av); ch2('hb2',*bas,hP,ap); ch2('hh1',*haut,hP,av); ch2('hh2',*haut,hR,ap)
    sous(cyl('entreeT',XT(570),X0+.175,34*E_,c,acier),sol); return no,nm,sor,sol,XT
def eclats(o,regle):
    """Défait une pièce fondue en morceaux : regle(centre, mini, maxi, sommets) → clé, ou None pour l'enlever. Renvoie {clé: objet}."""
    import bmesh
    me=o.data; n=len(me.vertices); co=np.empty(n*3,np.float32); me.vertices.foreach_get('co',co); co=co.reshape(-1,3); u,inv=np.unique(np.round(co,5),axis=0,return_inverse=True); inv=inv.ravel(); ed=np.empty(len(me.edges)*2,np.int32); me.edges.foreach_get('vertices',ed); ed=inv[ed].reshape(-1,2); par=np.arange(len(u))
    while True: # étiquettes propagées par sauts de pointeurs
        q=par.copy(); np.minimum.at(q,ed[:,0],par[ed[:,1]]); np.minimum.at(q,ed[:,1],par[ed[:,0]]); q=q[q]
        if (q==par).all(): break
        par=q
    et=par[inv]; cle={}; ordre=np.argsort(et,kind='stable'); lim=np.nonzero(np.diff(et[ordre]))[0]+1
    for ids in np.split(ordre,lim): v=co[ids]; cle[int(et[ids[0]])]=regle((v.min(0)+v.max(0))/2,v.min(0),v.max(0),v)
    r={}
    for k in dict.fromkeys(cle.values()):
        if k is None: continue
        bon={e for e,z in cle.items() if z==k}; m2=me.copy(); bm=bmesh.new(); bm.from_mesh(m2); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm,geom=[v for v in bm.verts if int(et[v.index]) not in bon],context='VERTS'); bm.to_mesh(m2); bm.free()
        w=o.copy(); w.data=m2; [c_.objects.link(w) for c_ in o.users_collection]; r[k]=w
    bpy.data.objects.remove(o); return r
def prisme(n,pts,xh,c,m,biseau=.0016):
    """Prisme le long de X (de -xh à xh), contour pts = [(y, z)…]."""
    k=len(pts); me=bpy.data.meshes.new(n); me.from_pydata([(x_,y,z) for x_ in(-xh,xh) for y,z in pts],[],[tuple(range(k))[::-1],tuple(range(k,2*k))]+[(i,(i+1)%k,k+(i+1)%k,k+i) for i in range(k)]); me.update(); me.materials.append(m); o=link(bpy.data.objects.new(n,me),c); w=o.modifiers.new('b','BEVEL'); w.width=biseau; w.segments=2; w.limit_method='ANGLE'; w.angle_limit=.6; return o
def helice(n,r,nd,x0,x1,pas,c,m,hd=.004,ri=.01,ns=28):
    """Cannelures en hélice : nd filets, un tour tous les pas (signe : le sens)."""
    prf=[((i+q)/nd*2*math.pi,r+w*hd/2) for i in range(nd) for q,w in((-.32,-1),(-.18,1),(.18,1),(.32,-1))]; k=len(prf); v=[]
    for j in range(ns+1): x_=x0+(x1-x0)*j/ns; t=2*math.pi*(x_-x0)/pas; v+=[(x_,q*math.cos(a+t),q*math.sin(a+t)) for a,q in prf]
    v+=[(x_,ri*math.cos(a),ri*math.sin(a)) for x_ in(x0,x1) for a,q in prf]; b=(ns+1)*k; f=[(j*k+i,(j+1)*k+i,(j+1)*k+(i+1)%k,j*k+(i+1)%k) for j in range(ns) for i in range(k)]
    f+=[(i,(i+1)%k,b+(i+1)%k,b+i) for i in range(k)]+[(ns*k+(i+1)%k,ns*k+i,b+k+i,b+k+(i+1)%k) for i in range(k)]; return mesh(n,v,f,c,m)
def actionneur(p,n,P,x0,x1,re,arbre,tr,pas=.22,sens=1):
    """Actionneur rotatif à piston hélicoïdal, coupé : l'huile pousse le manchon, ses cannelures font tourner l'arbre. P : (y, z) de l'axe ; tr(f) : tours de l'arbre."""
    c=col[p]; rep=vide('repA'+n,(0,*P),c); fut=simple('futA'+n,(.42,.43,.46),.9,.35); ri=re*.80; g=lambda nom,pr,mt:sous(tourne(n+nom,pr,c,mt,64),rep); L=x1-x0; xm=x0+L*.60
    g('fut',[(x0+.012,ri),(x0+.012,re),(x1-.012,re),(x1-.012,ri),(x0+.012,ri)],cp(fut,rep)); rs=re*.36
    for a,b in((x0-.006,x0+.012),(x1-.012,x1+.006)): g('bout',[(a,rs+.002),(a,re*1.04),(b,re*1.04),(b,rs+.002),(a,rs+.002)],cp(fonce,rep))
    g('bague',[(xm,re*.66),(xm,ri),(xm+.045,ri),(xm+.045,re*.66),(xm,re*.66)],cp(laiton,rep))
    sous(helice(n+'arb',rs,9,x0+.02,x1-.02,pas*sens,c,acier,.0045,.004),arbre); sous(cyl(n+'bouts',x0-.05,x1+.05,rs*.93,c,acier,48),arbre)
    man=sous(vide('manch'+n,(0,0,0),c),rep); f0,f1=PLANS[p]; t=[tr(f) for f in images(p)]; t0,t1=min(t),max(t); mc=cp(usine('manchA'+n,(.55,.42,.20),.28),rep); d=pas*(t1-t0)/2; xa=x0+.022
    m1=sous(helice(n+'man',re*.63,15,xa+.022,xa+.022+L*.52,-pas*sens,c,mc,.0045,rs+.003),man); m2=sous(tourne(n+'pis',[(xa,rs+.003),(xa,ri-.0004),(xa+.020,ri-.0004),(xa+.020,rs+.003),(xa,rs+.003)],c,mc,64),man); sous(tourne(n+'seg',[(xa+.007,ri*.9),(xa+.007,ri-.0001),(xa+.013,ri-.0001),(xa+.013,ri*.9)],c,cp(fonce,rep),64),man)
    ha,hb=[sous(tube(n+q,0,1,ri-.0006,rs+.003,c,cp(mt,rep),48),rep) for q,mt in(('hA',hP),('hB',hR))]
    for f,q in zip(images(p),t):
        s=(q-t0)*pas/2*1.0; man.location.x=s; man.rotation_euler.x=-q*math.pi*sens*0.; man.keyframe_insert('location',index=0,frame=f); man.keyframe_insert('rotation_euler',index=0,frame=f)
        for o,u,v in((ha,x0+.0125,xa+s-.0005),(hb,xa+s+.0205,xm-.001)): o.location.x=u; o.scale.x=max(.001,v-u); o.keyframe_insert('location',index=0,frame=f); o.keyframe_insert('scale',index=0,frame=f)
    return rep
def mandrin_boyles(p,Y0=1.235):
    """Mandrin Boyles 12HH, feuille 055A : dix-huit ressorts serrent, l'huile desserre. Pièces : dr-mandrin."""
    T,Rot,PO=Matrix.Translation,Matrix.Rotation,.0254; c=col[p]; g=lot('dr-mandrin',c,None,T((0,0,Y0))@Rot(math.pi/2,4,'Y')); fini(); a0,b0=PLANS[p]; XB=(1435-318)/97.3*PO; px=lambda y:(1435-y)/97.3*PO; X_=lambda u:XB+u*PO
    man,repM=vide('mandrin',(0,0,Y0),c),vide('repM',(0,0,Y0),c); bol=sous(vide('bolM',(0,0,0),c),man); pis=vide('piston',(0,0,0),c); vert=simple('ressort',(.05,.55,.16),.3,.35); resE=None; bpy.context.view_layer.update()
    for r,l in g.items():
        for o in l:
            if r=='reste': # les mors du modèle sont refaits plus bas ; la bague du calibre reste
                import bmesh; bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.x<X_(.8)],context='VERTS'); bm.to_mesh(o.data); bm.free(); peint(o,mBol)
            if r=='11': peint(o,mBol)
            if r=='28': peint(o,vert)
            tous(o,repM)
            if r=='28':
                if resE is None: x0=min(v.co.x for q in l for v in q.data.vertices); LR=max(v.co.x for q in l for v in q.data.vertices)-x0; resE=sous(vide('ressorts',(x0,0,0),c),man); bpy.context.view_layer.update()
                sous(o,resE,True)
            elif r in('11','18','17','5','6','13/13','13/11','13/12','13/14'): sous(o,bol,True)
            elif r in('13/3','13/6','13/7'): sous(o,pis,True)
            elif r in('14','4','1') or r.startswith('13/'): pass
            else: sous(o,man,True)
    KC=.6*PO; ks=((a0-1,1.),(a0+50,1.),(a0+66,0.),(b0+1,0.)) # 1 : ouvert par l'huile ; 0 : serré par les ressorts
    for o in(bol,pis): cles(o,'location',[(f,(-KC*u,0,0)) for f,u in ks])
    cles(resE,'scale',[(f,(1-KC*u/LR,1,1)) for f,u in ks])
    RI=1.390*PO; dos=lambda u:(2.08+(u+4.08)*.98/4.48)*PO; pr=[(X_(-4.08),RI+.0012,0),(X_(-4.08),dos(-4.08)-.0015,0),(X_(-4.03),dos(-4.03),0)]
    for u in(-3.35,-1.75,-.55): pr+=[(X_(u-.09),dos(u-.09),0),(X_(u-.07),dos(u)-.0014,0),(X_(u+.07),dos(u)-.0014,0),(X_(u+.09),dos(u+.09),0)] # gorges de graissage
    pr+=[(X_(.34),dos(.34),0),(X_(.40),dos(.40)-.0018,0),(X_(.40),RI+.0012,0),(X_(.36),RI,0),(X_(-4.04),RI,0)]
    for i in range(9): # neuf mors à flancs parallèles, trois plaquettes de carbure et trois perçages, comme sur la feuille 055A
        a=math.radians(90+i*40); e=V((0,math.cos(a),math.sin(a))); mo_=sous(vide(f'mors{i}',(0,0,0),c),man); sous(morceau(f'lame{i}',pr,a,0,(mJ,),c,25,.74*PO),mo_)
        for u in(-.42,-2.05,-3.62): sous(grains(f'grip{i}',X_(u-.42),X_(u+.42),.60*PO,.0366,a,c,mCb),mo_)
        q=V((0,-math.sin(a),math.cos(a)))
        for u in(-.4,-1.6,-3.1):
            for s in(-1,1): o=sous(tube('trou',0,.0012,.0062,.0048,c,acier,28),mo_); o.location=V((X_(u),0,0))+e*2.12*PO+q*s*.3695*PO; o.rotation_mode='QUATERNION'; o.rotation_quaternion=(q*s).to_track_quat('X','Z'); o=sous(cyl('fond',0,.0006,.0048,c,fonce,28),mo_); o.location=V((X_(u),0,0))+e*2.12*PO+q*s*.3702*PO; o.rotation_mode='QUATERNION'; o.rotation_quaternion=(q*s).to_track_quat('X','Z')
        cles(mo_,'location',[(f,e*KC*math.tan(math.radians(12.5))*u) for f,u in ks])
    ch=tube('huileM',-1,0,.1268,.1048,c,cp(hP,repM),72); ch.location=(px(1018),0,Y0); cles(ch,'scale',[(f,(max(.0004,KC*u),1,1)) for f,u in ks])
    tg=vide('tigeM',(0,0,Y0),c); tige(p,-1.7,1.5,0,tg,traits=(.40,1.3)); cles(tg,'location',[(a0-1,(.42,0,Y0)),(a0+42,(0,0,Y0)),(b0+1,(0,0,Y0))])
    for o in(man,tg):
        for f,n in((a0+72,0.),(b0+1,.95)): o.rotation_euler.x=n*2*math.pi; o.keyframe_insert('rotation_euler',index=0,frame=f)
# ---------------------------------------------------------------- lumières, caméras, enregistrement
def studio():
    exec(bout("x=N('miroir')",'bpy.ops.mesh.primitive_torus_add'),globals()); w=bpy.data.worlds.new('noir'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.0012,.0016,.0026,1)
def trio(p,t,e,k=1.,cote=1,doux_=False):
    t=V(t); q,r=(.29,.72) if doux_ else (1.3,1.2); aire('cle'+p,t+V((-.9*k,-1.7*k,1.5*k)),t,.9*k,.5*k,e,(1,.96,.9),(p,)); aire('bordO'+p,t+V((1.6*k*cote,1.3*k,.8*k)),t,.35*k,1.6*k,e*q,(1,.42,.10),(p,)); aire('bordB'+p,t+V((-1.6*k*cote,1.2*k,1.0*k)),t,.35*k,1.6*k,e*r,(.25,.55,1.),(p,)); aire('haut'+p,t+V((0,-.1,2.2*k)),t,2.2*k,.5*k,e*.8,froid,(p,))
def lerpc(P0,P1,T0,T1,l0,l1,arc=0.):
    P0,P1,T0,T1=map(V,(P0,P1,T0,T1))
    def g(t,f): e=ease(t)*.75+t*.25; return P0.lerp(P1,e)+V((0,-1,.35))*arc*math.sin(math.pi*e),T0.lerp(T1,e),l0+(l1-l0)*e,0.
    return g
def termine(suite,nom):
    """suite : (tableau, dernière image relative, trajectoire, ouverture) ; enregistre films/<nom>.blend."""
    global PLANS
    base=PLANS; av={}
    for p,n_,g_,fs in suite:
        a=base[p][0]; k_=p+'ab'[p in av]; PLANS={k_:(a+av.get(p,0),a+n_-1)}; av[p]=n_; k=cam(k_,g_,lambda p,q,f:(q-p).length); k.data.dof.aperture_fstop=fs
    PLANS=base
    for p,c in col.items():
        for o in c.objects:
            if o.type!='MESH' or o.get('cache'): continue
            for n,(a,b) in PLANS.items(): o.hide_render=n!=p; o.keyframe_insert('hide_render',frame=a)
            for fc in courbes(o):
                if fc.data_path=='hide_render':
                    for k in fc.keyframe_points: k.interpolation='CONSTANT'
    exec(bout('r=sc.render; r.engine',"# repères des libellés"),globals()); sc.frame_start=1; sc.frame_end=max(b for a,b in PLANS.values()); cy.transparent_max_bounces=48; cy.max_bounces=8
    bpy.ops.wm.save_as_mainfile(filepath=f'{R}/films/{nom}.blend',compress=False); print('FIN',len(bpy.data.objects),flush=True)
