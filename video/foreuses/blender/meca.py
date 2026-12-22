# Plans « comment ça marche » de la STM-1500 : films/stm-1500-long.blend (1 248 images, 52 s : deux angles par mécanisme)
#   blender -b --factory-startup -P meca.py -- stm-1500
# Les pièces viennent des éclatés du manuel (P069 moteur et pompes, P010 foreuse, P048 tête, P052 mandrin, P021 vérin d'avance, P042 treuil).
# Ce que le manuel ne dessine pas (dedans du moteur, des pompes, de la boîte de vitesses) est un schéma de principe.
import os,sys
R=os.path.dirname(os.path.abspath(__file__)); S=open(R+'/film.py',encoding='utf-8').read()
c1=S.index('mRoche=roche('); c2=S.index('# matériau des machines'); c3=S.index('pieces=charge(ID,cM)')
exec(compile(S[:c1].replace('__file__','R+"/x"')+S[c2:c3],'film.py','exec'))
def bout(a,b): i=S.index(a); return S[i:S.index(b,i)]
exec(bout('def courbes(o):',"f0,f1=PLANS['B']")); exec(bout('def ease(t)','def secousse'))
PLANS=dict(M1=(1,216),M2=(217,456),M3=(457,648),M4=(649,888),M5=(889,1056),M6=(1057,1248)); K1,K2,K4=216/96,240/96,240/96
exec(bout('def aire(','froid,chaud=')); froid=(.72,.84,1.)
OR,BL,CU=(1.,.30,.02),(.03,.30,1.),(.75,.32,.14)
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
def lot(nom,c,garde=None):
    """Charge un sous-ensemble ; renvoie {repère: [objets]}, sommets dans le repère du monde."""
    r={}; L=charge(nom,c); bpy.context.view_layer.update()
    for o in L:
        if garde and not garde(o['ref']): bpy.data.objects.remove(o); continue
        if o.data.users>1: o.data=o.data.copy()
        pose(o,Matrix()); r.setdefault(o['ref'],[]).append(o)
    return r
def fini():
    for m in list(bpy.data.materials):
        if '~' in m.name and not m.get('ok'): habille(m)
print('M1',flush=True)
# ================================================================ M1 : moteur électrique, accouplement, trois pompes à pistons
c=col['M1']; g=lot('stm-pompes',c); fini(); Z=.28; a0,b0=PLANS['M1']
for r,l in g.items():
    for o in l:
        if r in('9','10','12','40','41'): continue
        if r in('17',): peint(o,F1)
        elif r in('13','14'): peint(o,F2)
        elif r in('21','22','27'): peint(o,F1)
        elif r in('18','26','20','19','32','30'): peint(o,fantome('asp'+o.name,BL,.9,.35,.05))
        elif r in('37','2'): peint(o,fantome('ref'+o.name,OR,1.1,.35,.07))
        else: o.hide_render=True; o['cache']=1
arb=vide('arbre',(0,0,Z),c)
for r in('9','10','12','40','41'):
    for o in g.get(r,[]): sous(o,arb,True)
sous(cyl('arbre_long',-1.03,.93,.017,c,acier),arb)
# rotor à barres, stator et ses bobines de cuivre
ro=.118; sous(tourne('rotor',[(-.80,.02),(-.80,ro),(-.24,ro),(-.24,.02)],c,fonce,56),arb)
for i in range(28):
    a=i/28*6.283; o=cyl(f'barre{i}',-.81,-.23,.0055,c,cuivre,10); sous(o,arb); o.location=(0,(ro-.001)*math.cos(a),(ro-.001)*math.sin(a))
for xx in(-.82,-.222): sous(tube('bague',xx-.008,xx+.008,ro,.085,c,cuivre),arb)
for i in range(8): # ailettes du ventilateur
    o=mesh('pale',[(-.99,.03,-.002),(-.93,.03,.002),(-.93,.15,.002),(-.99,.15,-.002)],[(0,1,2,3)],c,laiton); sous(o,arb); o.rotation_euler.x=i/8*6.283
mSt=coupe(simple('tole',(.30,.32,.35),.9,.4),vide('repSt',(0,0,Z),c),(.25,.30,.36)); o=tube('stator',-.78,-.26,.205,ro+.006,c,mSt,72); o.location.z=Z
mBo=coupe(cuivre,bpy.data.objects['repSt'],CU)
for i in range(36):
    a=(i+.5)/36*6.283
    for x0,x1 in((-.86,-.18),):
        o=cyl(f'bobine{i}',x0,x1,.0085,c,mBo,10); o.location=(0,.150*math.cos(a),Z+.150*math.sin(a))
for xx in(-.855,-.185):
    bpy.ops.mesh.primitive_torus_add(major_radius=.150,minor_radius=.024,major_segments=72,minor_segments=14,rotation=(0,math.pi/2,0),location=(xx,0,0)); o=bpy.context.object; [q.objects.unlink(o) for q in list(o.users_collection)]; link(o,c); bpy.ops.object.transform_apply(location=True,rotation=True); o.data.materials.append(mBo); o.location.z=Z
tour(arb,a0,b0,0,1.6*K1)
def pompe(n,x0,L,e,tr):
    """Pompe à pistons axiaux : plateau incliné fixe, barillet à neuf pistons entraîné par l'arbre."""
    Rp=.050*e; rp=.0125*e; an=math.radians(17); xp=x0+.075*e+.02; bL=.085*e; xb=xp+.052*e
    o=tourne(n+'plateau',[(-.012*e,.02),(-.012*e,.075*e),(.004*e,.075*e),(.004*e,.02)],c,laiton,56); o.location=(xp,0,Z); o.rotation_euler=(0,an,0)
    sous(tourne(n+'barillet',[(xb,.019),(xb,Rp+rp*1.75),(xb+bL,Rp+rp*1.75),(xb+bL,.019)],c,FV,56),arb)
    sous(cyl(n+'moyeu',xb,xb+bL,.026*e,c,acier),arb)
    tube(n+'glace',xb+bL+.001,xb+bL+.010*e,Rp+rp*1.9,.02,c,laiton).location.z=Z
    P=[]
    for i in range(9):
        a=i/9*6.283; py,pz=Rp*math.cos(a),Rp*math.sin(a)
        p=tourne(f'{n}p{i}',[(-.008*e,0),(-.006*e,.011*e),(.002*e,.012*e),(.006*e,.007*e),(.014*e,rp*.8),(.018*e,rp),(.075*e,rp),(.075*e,0)],c,acier,20); sous(p,arb); p.location=(xp,py,pz)
        h=cyl(f'{n}h{i}',0,1,rp*.98,c,mObj,16); sous(h,arb); P.append((p,h,a,py,pz))
    for f in range(a0-1,b0+2):
        th=(f-a0+1)/(b0-a0+2)*1.6*K1*2*math.pi
        for p,h,a,py,pz in P:
            zz=Rp*math.sin(a+th); dx=.006*e+math.tan(an)*zz; p.location=(xp+dx,py,pz); p.keyframe_insert('location',index=0,frame=f)
            xf=xp+dx+.075*e; h.location=(xf,py,pz); h.scale=(max(.002,xb+bL-xf),1,1); h.keyframe_insert('location',index=0,frame=f); h.keyframe_insert('scale',index=0,frame=f)
            mo=math.cos(a+th)>0; h.color=(*(OR if mo else BL),1); h.keyframe_insert('color',frame=f)
    return xp
x1=pompe('A',.235,.34,1.02,0); x2=pompe('B',.565,.2,.70,0); x3=pompe('C',.765,.2,.70,0)
print('M2',flush=True)
# ================================================================ M2 : le circuit d'huile de la machine entière
c=col['M2']; g=lot('stm-1500',c); fini(); solide=lambda r: r.startswith('2/29/') and r.split('/')[2] in('17','21','22','27','13') or r in('1/9','1/17') or r.startswith('1/4/9') or r=='1/18/18'
rest=[]
for r,l in g.items():
    for o in l:
        if r=='reste': rest.append(o); continue
        peint(o,(FR if r in('1/9','1/16') else F1) if solide(r) or r=='1/16' or r.startswith('3/17') else F2)
        if len(o.data.vertices)<400 and not solide(r): o.hide_render=True; o['cache']=1
# chaque boyau : distance le long du tube depuis sa source, par plus court chemin sur ses arêtes
import heapq
NOMS=['PRESSION','RETOUR','DRAIN','ROT_A','ROT_B','PRESSION_3','AVANCE_A','AVANCE_B','INCL_A','INCL_B','WIRE_LINE','VERIN_A','VERIN_B']
print('reste',[(o.name,len(o.data.vertices),[m.name for m in o.data.materials]) for o in rest],flush=True)
comps=[]
for o in rest:
    me=o.data; nv=len(me.vertices); co=np.empty(nv*3,np.float32); me.vertices.foreach_get('co',co); co=co.reshape(-1,3); u,inv=np.unique(np.round(co,4),axis=0,return_inverse=True); inv=inv.ravel()
    ne=len(me.edges); ed=np.empty(ne*2,np.int32); me.edges.foreach_get('vertices',ed); ed=inv[ed].reshape(-1,2); par=np.arange(len(u))
    def rac_(i):
        while par[i]!=i: par[i]=par[par[i]]; i=par[i]
        return i
    for a,b in ed:
        ra,rb=rac_(a),rac_(b)
        if ra!=rb: par[ra]=rb
    rr=np.array([rac_(i) for i in range(len(u))]); adj=[[] for _ in range(len(u))]
    for a,b in ed:
        d=float(np.linalg.norm(u[a]-u[b])); adj[a].append((b,d)); adj[b].append((a,d))
    for q in dict.fromkeys(rr[inv].tolist()):
        ids=np.nonzero(rr==q)[0]; ext=np.ptp(u[ids],axis=0); comps.append((o,ids,u,inv,adj,ext))
comps=[k for k in comps if np.linalg.norm(k[5])>.35]; print('boyaux',len(comps),[(len(k[1]),[round(float(e),2) for e in k[5]],[round(float(e),2) for e in k[2][k[1]].min(0)]) for k in comps],flush=True)
def geod(k,src):
    o,ids,u,inv,adj,_=k; D_={int(src):0.}; h=[(0.,int(src))]
    while h:
        d,i=heapq.heappop(h)
        if d>D_.get(i,9e9): continue
        for j,l in adj[i]:
            if d+l<D_.get(j,9e9): D_[j]=d+l; heapq.heappush(h,(d+l,j))
    return D_
GR=np.array([3.4,4.5,.6]); CO=np.array([1.,3.25,.6]); champ={}
RET={'RETOUR','DRAIN','ROT_B','AVANCE_B','INCL_B','VERIN_B'}
for i,k in enumerate(comps):
    o,ids,u,inv,adj,_=k; nom=NOMS[i] if i<len(NOMS) else 'X'; ref_=GR if i<3 else CO if i<11 else np.array([-.3,0,.2])
    s=ids[np.argmin(np.linalg.norm(u[ids]-ref_,axis=1))]; D0=geod(k,s); s=max(D0,key=D0.get); 
    # source = bout le plus proche de la référence
    D1=geod(k,s); e=max(D1,key=D1.get); src,fin=(s,e) if np.linalg.norm(u[s]-ref_)<np.linalg.norm(u[e]-ref_) else (e,s); D2=geod(k,src); Lh=max(D2.values()); ret=nom in RET
    dep=0. if i<3 else 3.4 if i<11 else 7.2
    A=champ.setdefault(o.name,[o,np.zeros(len(o.data.vertices),np.float32),np.zeros(len(o.data.vertices),np.float32),np.zeros(len(o.data.vertices),np.float32)])
    loc={int(q):v for q,v in D2.items()}; msk=np.isin(inv,ids); vi=np.nonzero(msk)[0]; dv=np.array([loc.get(int(inv[q]),0.) for q in vi],np.float32)
    A[1][vi]=dep+dv; A[2][vi]=1. if ret else 0.; A[3][vi]=1.
    print(nom,round(Lh,2),flush=True)
x=N('flux'); at=lambda n: x.a('Attribute',attribute_name=n).outputs['Fac']; tps=x.a('Value'); tps.name='front'; ph=x.a('Value'); ph.name='phase'; d_=at('dist'); rt_=at('retour'); ok_=at('boyau')
on=x.M('MULTIPLY',x.ramp(x.M('SUBTRACT',tps.outputs[0],d_),(0.,0.),(.25,1.)),ok_); sg=x.M('SUBTRACT',1.,x.M('MULTIPLY',rt_,2.)); on_e=x.ramp(x.M('SUBTRACT',tps.outputs[0],d_),(0.,1.),(.5,0.))
b_=x.M('POWER',x.M('MULTIPLY_ADD',x.M('SINE',x.M('MULTIPLY',x.M('SUBTRACT',d_,x.M('MULTIPLY',ph.outputs[0],sg)),17.)),.5,.5),3.)
cc=x.mix(rt_,OR,BL); tete_=x.M('MULTIPLY',on,on_e); mFl=x.p(Base_Color=(.012,.012,.014),Roughness=.35,Emission_Color=x.mix(tete_,cc,(1,.9,.7)),Emission_Strength=x.M('ADD',x.M('MULTIPLY',on,x.M('MULTIPLY_ADD',b_,1.5,.32)),x.M('MULTIPLY',tete_,4.)))
a0,b0=PLANS['M2']
for s_,ks in((tps.outputs[0],((a0,0.),(a0+10,.3),(a0+175,14.),(b0,19.))),(ph.outputs[0],((a0,0.),(b0,4.6*K2)))):
    for f,v in ks: s_.default_value=v; s_.keyframe_insert('default_value',frame=f)
interp(x.t,'LINEAR')
for o,A,B,C_ in champ.values():
    for n_,v in(('dist',A),('retour',B),('boyau',C_)): t=o.data.attributes.new(n_,'FLOAT','POINT'); t.data.foreach_set('value',v)
    peint(o,mFl)
tv=vide('tambour',(1.76,0,.34),c,(0,0,0))
print('M3',flush=True)
# ================================================================ M3 : vérin d'avance, tubes fendus, tête qui descend
c=col['M3']; g=lot('stm-foreuse',c); fini(); a0,b0=PLANS['M3']
char,tubc=vide('chariot',(0,0,0),c),vide('tubeC',(0,0,0),c); YV=.852; repV=vide('repV',(0,0,YV),c); repC=vide('repC',(0,0,YV),c); sous(repC,char)
CEN={'1','26','21','16','9','14','12','19'}; FIX={'24','25','18','10','4','3','5'}
def tous(o,rep): 
    for i,m in enumerate(o.data.materials):
        if m: o.data.materials[i]=cp(m,rep)
_cp={}
def cp(m,rep):
    k=(m.name,rep.name)
    if k not in _cp: _cp[k]=coupe(m,rep,*((tuple(q*.9 for q in OR),1.) if m is hP else (tuple(q*.9 for q in BL),1.) if m is hR else ()))
    return _cp[k]
for r,l in g.items():
    t,*q=r.split('/'); q=q[0] if q else ''
    for o in l:
        if t=='17':
            if q in FIX and o.name: pass
            coudes=q=='13' and abs(np.mean([v.co.x for v in o.data.vertices]))<.6
            if q in('11','6','7','8'): peint(o,FR)
            if q in CEN: sous(o,tubc,True)
            elif q in FIX or (q=='13' and not coudes): continue
            else: sous(o,char,True)
            if q in('2','23','1','26','22','17','11','15','9','14','16','21'): tous(o,repC if q not in CEN else repV)
        elif t in('9','20','11'):
            sous(o,char,True)
            if t in('11','20'): peint(o,FR)
        elif t in('2','10','3','15'): peint(o,FR if t=='2' else F2)
        elif t=='16': pass
        else: peint(o,F2)
        if t in('1','4','5','18','12','19','14','13') and len(o.data.vertices)<600: o.hide_render=True; o['cache']=1
st1,st2=.50,.25  # courses montrées : tube central sur les tiges, fût sur le tube central
ks=lambda v:((a0-1,v),(a0+14,v),(b0-10,0.),(b0+1,0.))
cles(tubc,'location',[(f,(v,0,0)) for f,v in ks(st1)]); cles(char,'location',[(f,(v,0,0)) for f,v in ks(st1+st2)])
def chambre(n,ri,re,xa_,xb_,m):
    """Huile entre deux abscisses mobiles (fonctions de l'image)."""
    o=tube(n,0,1,re,ri,c,m,40); o.location.z=YV
    for f in range(a0-1,b0+2,1):
        u=lambda s:s*0; bpy.context.scene.frame_set(f); A_,B_=xa_(),xb_(); o.location.x=A_; o.scale.x=max(.001,B_-A_); o.keyframe_insert('location',index=0,frame=f); o.keyframe_insert('scale',index=0,frame=f)
    interp(o,'LINEAR'); return o
tx,cx=lambda:tubc.location.x,lambda:char.location.x
chambre('inP',.0258,.0442,lambda:tx()-.44,lambda:.899,cp(hP,repV)); chambre('inR',.0258,.0442,lambda:.961,lambda:max(.962,tx()+.92),cp(hR,repV))
chambre('exP',.0512,.0632,lambda:cx()-.118,lambda:tx()+.226,cp(hP,repV)); chambre('exR',.0512,.0632,lambda:tx()+.264,lambda:cx()+.28,cp(hR,repV))
ti=vide('tiges',(0,0,1.235),c); sous(ti,char); o=tube('tigeF',-2.6,1.55,.0349,.030,c,acier); sous(o,ti)
for xx in(-1.6,-.05+1.45): sous(tube('jt',xx-.045,xx+.045,.0354,.030,c,laiton),ti)
for q in range(3): o=mesh('trait',[(xx,.0352*math.cos(q*2.09+d),.0352*math.sin(q*2.09+d)) for xx in(-2.5,-1.7) for d in(-.12,0,.12)],[(0,1,4,3),(1,2,5,4)],c,laiton); sous(o,ti)
tour(ti,a0,b0,0,10)
print('M4',flush=True)
# ================================================================ M4 : la tête, du moteur hydraulique à la broche
c=col['M4']; g=lot('stm-tete',c); fini(); a0,b0=PLANS['M4']; Y0,YE,ZE,ZM=1.235,.349,1.270,1.290
bro,ent=vide('broche',(0,0,Y0),c),vide('entree',(0,YE,ZE),c)
for r,l in g.items():
    t,*q=r.split('/')
    for o in l:
        if t=='47': peint(o,FR)
        if t in('37','38','39','47','14','51','52','22','42','46','53','54','55','21','50') and t!='50': sous(o,bro,True)
        elif t in('59','60'): sous(o,ent,True)
        elif t=='6': o.hide_render=True; o['cache']=1
        elif t in('40','41','57','3'): pass
        elif t in('36','13','44','45'): peint(o,FR)
        elif t in('2','4','56','58','17'): peint(o,F1)
        elif t in('35',): y=np.mean([v.co.y for v in o.data.vertices]); peint(o,hP if y>YE else hR)
        else: o.hide_render=True; o['cache']=1
n1=1.15*K4; tour(bro,a0,b0,0,n1); tour(ent,a0,b0,0,2*n1)
# chaîne triple : maillons sur la trajectoire autour des deux pignons (26 et 13 dents)
R1,R2=.101,.051; dy,dz=YE,ZE-Y0; Dc=math.hypot(dy,dz); th=math.atan2(dz,dy); al=math.acos((R1-R2)/Dc); pt=[]
def arcp(cy_,cz_,r,A,B):
    for i in range(240): a=A+(B-A)*i/239; pt.append((cy_+r*math.cos(a),cz_+r*math.sin(a)))
arcp(0,0,R1,th+al,th+2*math.pi-al); arcp(dy,dz,R2,th-al,th+al); pt.append(pt[0]); pt=np.array(pt); sg_=np.r_[0,np.cumsum(np.hypot(*np.diff(pt,axis=0).T))]; Lc=sg_[-1]; Nm=2*round(Lc/.0245/2); pm=Lc/Nm
pch=lambda s:(np.interp(s%Lc,sg_,pt[:,0]),np.interp(s%Lc,sg_,pt[:,1])); print('maillons',Nm,round(pm*1000,2),flush=True)
def plaque(xj,e): # maillon oblong
    n=14; a=np.linspace(-np.pi/2,np.pi/2,n); h=.0098; p=[(pm/2+h*math.cos(t),h*math.sin(t)) for t in a]+[(-pm/2-h*math.cos(t),-h*math.sin(t)) for t in a]; k=len(p); v=[(xj+s*.0014,u,w) for s in(-1,1) for u,w in p]; return v,[tuple(range(k))[::-1],tuple(range(k,2*k))]+[(i,(i+1)%k,k+(i+1)%k,k+i) for i in range(k)]
mpl=simple('plaque',(.40,.41,.43),1.,.27); dd=[]
for ty in(0,1):
    v,f=[],[]
    for j in range(3):
        for s in(-1,1):
            a,b=plaque(-.122+j*.032+s*(.008 if ty else .011),0); f+=[tuple(i+len(v) for i in q) for q in b]; v+=a
        ns=12; k0=len(v); v+=[(-.122+j*.032+s*.012,-pm/2+.0075*math.cos(i/ns*6.283),.0075*math.sin(i/ns*6.283)) for s in(-1,1) for i in range(ns)]; f+=[(k0+i,k0+(i+1)%ns,k0+ns+(i+1)%ns,k0+ns+i) for i in range(ns)]
    me=bpy.data.meshes.new(f'maillon{ty}'); me.from_pydata(v,[],f); me.materials.append(mpl); dd.append(me)
w1=n1*2*math.pi/(b0-a0+2)
for i in range(Nm):
    o=link(bpy.data.objects.new(f'mail{i}',dd[i%2]),c); pa=None
    for f in range(a0-1,b0+2):
        s=i*pm+(f-a0+1)*w1*R1; y1_,z1_=pch(s); y2_,z2_=pch(s+pm); an=math.atan2(z2_-z1_,y2_-y1_)
        while pa is not None and an-pa>math.pi: an-=2*math.pi
        while pa is not None and an-pa<-math.pi: an+=2*math.pi
        pa=an; o.location=(0,(y1_+y2_)/2,Y0+(z1_+z2_)/2); o.rotation_euler=(an,0,0); o.keyframe_insert('location',frame=f); o.keyframe_insert('rotation_euler',frame=f)
    interp(o,'LINEAR')
# boîte à quatre rapports : arbre du moteur, arbre intermédiaire, arbre de sortie (schéma)
mo=.0052; ZC=ZM-.108; mot,ctr=vide('arbreM',(0,YE,ZM),c),vide('arbreI',(0,YE,ZC),c); nd=lambda r:round(2*r/mo)
sous(cyl('am',.265,.46,.016,c,acier),mot); sous(cyl('ai',.045,.345,.015,c,acier),ctr); sous(cyl('ao',.03,.255,.015,c,acier),ent)
rA=.054; sous(engr('eA',rA,nd(rA),.285,.318,c,laiton),mot); o=engr('eB',rA,nd(rA),.285,.318,c,laiton); sous(o,ctr)
RAP=[(.026,.062),(.034,.054),(.044,.044),(.053,.035)]; eng=2; lum=N('engage').p(Base_Color=(.5,.2,.03),Metallic=.8,Roughness=.3,Emission_Color=OR,Emission_Strength=.6); nc=2*n1*RAP[eng][1]/RAP[eng][0]; tour(mot,a0,b0,0,nc); tour(ctr,a0,b0,0,-nc)
for i,(r1_,r2_) in enumerate(RAP):
    x0=.058+i*.050; m=lum if i==eng else acier; sous(engr(f'i{i}',r1_,nd(r1_),x0,x0+.030,c,m),ctr); h=vide(f'fou{i}',(0,YE,ZE),c); sous(engr(f's{i}',r2_,nd(r2_),x0,x0+.030,c,m,ri=.016),h); tour(h,a0,b0,0,nc*r1_/r2_)
# moteur à axe brisé : plateau et barillet à sept pistons
ax=math.radians(-17); bz=vide('axeB',(.560,YE,ZM+.018),c,(0,ax,0)); bar=vide('barB',(0,0,0),c); sous(bar,bz); tour(bar,a0,b0,0,nc)
sous(tourne('platM',[(.452,0),(.452,.066),(.470,.066),(.470,0)],c,laiton),mot); sous(tourne('barM',[(.010,.012),(.010,.064),(.100,.064),(.100,.012)],c,FV),bar); sous(cyl('axm',-.03,.1,.010,c,acier),bar)
def frm(o,p,q): d=q-p; o.location=p; o.rotation_mode='QUATERNION'; o.rotation_quaternion=d.to_track_quat('X','Z'); return d.length
Mb=Matrix.Translation((.560,YE,ZM+.018))@Matrix.Rotation(ax,4,'Y'); PI_=[]
for i in range(7): PI_.append((tourne(f'pm{i}',[(0,0),(0,.0075),(.02,.0055),(.045,.0125),(.085,.0125),(.085,0)],c,acier,18),cyl(f'hm{i}',0,1,.0125,c,mObj,14),i/7*6.283))
for f in range(a0-1,b0+2):
    t=(f-a0+1)/(b0-a0+2)*nc*2*math.pi
    for p,h,a in PI_:
        A_=V((.470,YE+.048*math.cos(a+t),ZM+.048*math.sin(a+t))); B_=Mb@V((.105,.046*math.cos(a+t),.046*math.sin(a+t))); L_=frm(p,A_,B_); q=A_+(B_-A_).normalized()*.085; frm(h,q,B_); h.scale=(max(.002,L_-.085),1,1); mo_=math.cos(a+t)>0; h.color=(*(OR if mo_ else BL),1)
        for z_ in('location','rotation_quaternion'): p.keyframe_insert(z_,frame=f); h.keyframe_insert(z_,frame=f)
        h.keyframe_insert('scale',frame=f); h.keyframe_insert('color',frame=f)
o=tube('tigeT',-1.6,1.9,.0349,.030,c,acier); sous(o,bro)
print('M5',flush=True)
# ================================================================ M5 : le mandrin serre la tige
c=col['M5']; hors=('2','4','5','6','7','8','9'); g=lot('stm-mandrin',c,lambda r:r not in hors); g2=lot('stm-tete',c,lambda r:r.split('/')[0] in('37','46')); fini(); a0,b0=PLANS['M5']
man=vide('mandrin',(0,0,Y0),c); repM=vide('repM',(0,0,Y0),c); bol=vide('bolM',(0,0,0),c); sous(bol,man)
MOB={'21','24','16','30','26','27','28','29','31','25','18','32'}
resE=None; bpy.context.view_layer.update()
for r,l in [*g.items(),*g2.items()]:
    for o in l:
        if r=='33': peint(o,bpy.data.materials.get('ressort') or simple('ressort',(.05,.55,.16),.3,.35))
        if r!='3': tous(o,repM)
        if r in('3','12'): o.hide_render=True; o['cache']=1; continue # refaits plus bas d'après la coupe A-A
        if r=='33': # ressorts : appuyés sur le corps, écrasés quand l'huile ouvre le mandrin
            if resE is None: resE=sous(vide('ressorts',(min(v.co.x for v in o.data.vertices),0,0),c),man); LR=max(v.co.x for v in o.data.vertices)-resE.location.x
            sous(o,resE,True); continue
        if r in('37','46'): sous(o,man,True); continue
        sous(o,bol if r in MOB else man,True)
# sens lu sur la coupe A-A : les ressorts poussent le bol vers le chapeau (+x), son cône referme les mors ; l'huile tire le bol à l'opposé
KC=.0155; cles(bol,'location',[(a0-1,(-KC,0,0)),(a0+50,(-KC,0,0)),(a0+66,(0,0,0)),(b0+1,(0,0,0))]); cles(resE,'scale',[(a0-1,(1-KC/LR,1,1)),(a0+50,(1-KC/LR,1,1)),(a0+66,(1,1,1)),(b0+1,(1,1,1))])
def usine(n,base,rug,sens=1.,gr=.05):
    """Acier usiné : fines stries de tour, taches d'huile, petites rayures."""
    x=N(n); o=x.a('TexCoord').outputs['Object']; mp=x.a('Mapping'); x.set(mp,0,o); mp.inputs['Scale'].default_value=(900*sens,14,14); st=x.noise(mp.outputs[0],1.,2); ta=x.noise(o,55,4); fi=x.noise(o,420,3)
    b=x.a('Bump'); b.inputs['Strength'].default_value=gr; b.inputs['Distance'].default_value=.0004; x.set(b,'Height',x.M('ADD',st,x.M('MULTIPLY',fi,.35)))
    return x.p(Base_Color=x.mix(x.ramp(ta,(.35,0.),(.68,1.)),tuple(q*.62 for q in base),base),Metallic=1.,Roughness=x.M('ADD',x.M('MULTIPLY_ADD',st,.16,rug-.08),x.M('MULTIPLY',ta,.10)),Normal=b.outputs[0])
mJ,mCb,mBol=usine('mors',(.50,.505,.52),.30,1.,.10),usine('carbure',(.17,.175,.19),.26,.6,.05),usine('bol',(.44,.45,.47),.27,1.,.06)
Xu=lambda u:.413-u; cone=lambda u:.0800-(u-.062)*math.tan(math.radians(12.6))
o=tourne('bol',[(Xu(u),q) for u,q in((.050,.084),(.046,.112),(.052,.134),(.064,.134),(.068,.106),(.072,.101),(.142,.101),(.142,cone(.142)),(.140,cone(.140)-.0006),(.060,cone(.060)),(.050,.084))],c,cp(mBol,repM),96); sous(o,bol)
def morceau(n,prof,a,da,m,k=44):
    """Secteur de révolution fermé : profil (x, r, matière) balayé de a-da à a+da."""
    an=np.linspace(a-da,a+da,k); q=len(prof); v=[(p[0],p[1]*math.cos(t),p[1]*math.sin(t)) for t in an for p in prof]; f=[(i*q+j,i*q+(j+1)%q,(i+1)*q+(j+1)%q,(i+1)*q+j) for i in range(k-1) for j in range(q)]; mi=[prof[j][2] for i in range(k-1) for j in range(q)]; f+=[tuple(range(q))[::-1],tuple((k-1)*q+j for j in range(q))]; mi+=[0,0]
    me=bpy.data.meshes.new(n); me.from_pydata(v,[],f); [me.materials.append(z) for z in m]; me.polygons.foreach_set('material_index',mi); me.polygons.foreach_set('use_smooth',[True]*len(f)); me.update(); import bmesh; bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free()
    o=link(bpy.data.objects.new(n,me),c); w=o.modifiers.new('w','EDGE_SPLIT'); w.split_angle=math.radians(24); return o
UA,UB,RI=.066,.132,.0366; pr=[(Xu(UA),RI+.0035,0),(Xu(UA),cone(UA)-.0032,0),(Xu(UA+.0014),cone(UA+.0014)-.0010,0)]
for u,dp in((.083,0),(.0836,-.0016),(.0862,-.0016),(.0868,0),(.108,0),(.1086,-.0016),(.1112,-.0016),(.1118,0)): pr.append((Xu(u),cone(u)-.0008+dp,0)) # deux gorges de graissage
pr+=[(Xu(UB-.0014),cone(UB-.0014)-.0010,0),(Xu(UB),cone(UB)-.0030,0),(Xu(UB),RI+.0035,0),(Xu(UB-.003),RI+.0004,0)]; no=20; pg=(UB-UA-.010)/no
for i in range(no): u=UB-.005-i*pg; pr+=[(Xu(u),RI+.0002,1),(Xu(u-.15*pg),RI-.0014,1),(Xu(u-.45*pg),RI-.0014,1),(Xu(u-.9*pg),RI+.0002,1)] # denture de serrage
pr.append((Xu(UA+.003),RI+.0004,0))
for q in range(3):
    a=math.radians(90+q*120); o=morceau(f'mors{q}',pr,a,math.radians(51),(mJ,mCb)); sous(o,man); e=V((0,math.cos(a),math.sin(a)))*.0036
    for f,u in((a0-1,1.),(a0+50,1.),(a0+66,0.),(b0+1,0.)): o.location=e*u; o.keyframe_insert('location',frame=f)
ch=tube('huileM',-1,0,.1195,.1072,c,cp(hP,repM),60); sous(ch,man); ch.location=(.153,0,0) # huile entre l'épaulement du cylindre et le piston
cles(ch,'scale',[(a0-1,(KC,1,1)),(a0+50,(KC,1,1)),(a0+66,(.0004,1,1)),(b0+1,(.0004,1,1))])
tg=vide('tigeM',(0,0,Y0),c); o=tube('tigeN',-1.7,1.5,.0349,.030,c,acier); sous(o,tg)
for q in range(4): o=mesh('trait',[(xx,.0352*math.cos(q*1.57+d),.0352*math.sin(q*1.57+d)) for xx in(.43,1.3) for d in(-.14,0,.14)],[(0,1,4,3),(1,2,5,4)],c,laiton); sous(o,tg)
cles(tg,'location',[(a0-1,(.42,0,Y0)),(a0+42,(0,0,Y0)),(b0+1,(0,0,Y0))])
for o in(man,tg):
    for f,n in((a0+72,0.),(b0+1,.95)): o.rotation_euler.x=n*2*math.pi; o.keyframe_insert('rotation_euler',index=0,frame=f)
print('M6',flush=True)
# ================================================================ M6 : le treuil à câble, du moteur White au guide-câble
c=col['M6']; g=lot('stm-treuil',c); fini(); a0,b0=PLANS['M6']; TX,TZ,MX,MZ=.546,.245,.186,.168; ca,sa=math.cos(math.radians(40.9)),math.sin(math.radians(40.9)); VX,VZ=TX+.4*ca,TZ+.4*sa; q90=(0,0,-math.pi/2)
tam,mtr,vm,gui=vide('tambour',(TX,0,TZ),c,q90),vide('moteurT',(MX,0,MZ),c,q90),vide('visMere',(VX,0,VZ),c,q90),vide('guide',(0,0,0),c)
x=N('cable'); o_=x.a('TexCoord').outputs['Object']; mCab=x.p(Base_Color=x.mix(x.noise(o_,160,2),(.05,.05,.055),(.62,.61,.58)),Metallic=1.,Roughness=.32)
for r,l in g.items():
    for o in l:
        if r=='9': # tambour ; l'amorce de câble du modèle est remplacée par un brin qui suit le guide
            bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-5); bpy.ops.mesh.separate(type='LOOSE'); bpy.ops.object.mode_set(mode='OBJECT')
            for m_ in list(bpy.context.selected_objects):
                w=np.empty(len(m_.data.vertices)*3); m_.data.vertices.foreach_get('co',w); w=w.reshape(-1,3); rr=np.hypot(w[:,0]-TX,w[:,2]-TZ).max(); print('tambour',m_.name,len(w),round(float(rr),3),flush=True)
                if rr>.26: m_.hide_render=True; m_['cache']=1; continue
                if .13<rr<.16: peint(m_,mCab)
                sous(m_,tam,True)
        elif r in('12','14','21','24/2','24/4','24/6'): sous(o,tam,True)
        elif r in('11','15','22'): sous(o,mtr,True)
        elif r in('25/5','24/3','24/5'): sous(o,vm,True)
        elif r in('16','24/8'): o.hide_render=True; o['cache']=1
        elif r.startswith('25/') and r[3:] in('16','17','18','19','20','21','22','23','24'): sous(o,gui,True)
        elif r in('18','17'): peint(o,F1)
        elif r in('25/1','25/2','10','23/2','23/6','24/1','24/7','23/8'): peint(o,F2)
        elif r in('8','25/3','25/4','13'): peint(o,F1)
nT=3.2; nV=nT*11/70; tour(tam,a0,b0,0,nT); tour(mtr,a0,b0,0,2*nT); tour(vm,a0,b0,0,nV); dG=nV*.0447
def chaine(n,cx1,cz1,r1,cx2,cz2,r2,y_,pas,e,h,rl,nt):
    """Chaîne à rouleaux dans le plan x-z autour de deux pignons ; nt tours du pignon 1."""
    dx,dz=cx2-cx1,cz2-cz1; D_=math.hypot(dx,dz); th=math.atan2(dz,dx); al=math.acos((r1-r2)/D_); p=[(cx1+r1*math.cos(a),cz1+r1*math.sin(a)) for a in np.linspace(th+al,th+2*math.pi-al,300)]+[(cx2+r2*math.cos(a),cz2+r2*math.sin(a)) for a in np.linspace(th-al,th+al,300)]; p.append(p[0]); p=np.array(p); cu=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))]; L_=cu[-1]; k_=2*round(L_/pas/2); pm_=L_/k_; dd=[]
    for ty in(0,1):
        v,f=[],[]
        for s in(-1,1):
            yy=s*(e*.62 if ty else e); a=np.linspace(-np.pi/2,np.pi/2,10); q=[(pm_/2+h*math.cos(t),h*math.sin(t)) for t in a]+[(-pm_/2-h*math.cos(t),-h*math.sin(t)) for t in a]; m=len(q); b=len(v); v+=[(yy+w*e*.12,u,z) for w in(-1,1) for u,z in q]; f+=[tuple(b+i for i in range(m))[::-1],tuple(b+m+i for i in range(m))]+[(b+i,b+(i+1)%m,b+m+(i+1)%m,b+m+i) for i in range(m)]
        b=len(v); v+=[(s*e,-pm_/2+rl*math.cos(i/12*6.283),rl*math.sin(i/12*6.283)) for s in(-1,1) for i in range(12)]; f+=[(b+i,b+(i+1)%12,b+12+(i+1)%12,b+12+i) for i in range(12)]
        me=bpy.data.meshes.new(n+str(ty)); me.from_pydata(v,[],f); me.materials.append(mpl); dd.append(me)
    P_=lambda s:(np.interp(s%L_,cu,p[:,0]),np.interp(s%L_,cu,p[:,1])); print(n,k_,round(pm_*1000,2),flush=True); rep=vide(n+'R',(0,y_,0),c,q90)
    for i in range(k_):
        o=sous(link(bpy.data.objects.new(f'{n}_{i}',dd[i%2]),c),rep); pa=None
        for f in range(a0-1,b0+2):
            s=i*pm_+(f-a0+1)/(b0-a0+2)*nt*2*math.pi*r1; u1,w1_=P_(s); u2,w2=P_(s+pm_); an=math.atan2(w2-w1_,u2-u1)
            while pa is not None and an-pa>math.pi: an-=2*math.pi
            while pa is not None and an-pa<-math.pi: an+=2*math.pi
            pa=an; o.location=(0,(u1+u2)/2,(w1_+w2)/2); o.rotation_euler=(an,0,0); o.keyframe_insert('location',frame=f); o.keyframe_insert('rotation_euler',frame=f)
        interp(o,'LINEAR')
chaine('ch80',TX,TZ,.1134,MX,MZ,.057,-.262,.0254,.0125,.0115,.0079,nT); chaine('ch35',VX,VZ,.1062,TX,TZ,.0169,-.434,.009525,.0045,.0043,.0025,nV)
# brin de câble : tangent au tambour, entre les rouleaux du guide, puis vers la poulie du mât
y0g=.10; cles(gui,'location',[(a0-1,(0,y0g,0)),(b0+1,(0,y0g-dG,0))],'LINEAR'); rT,pg=.149,V((.36,0,.122)); al=math.atan2(pg.z,pg.x)+math.acos(rT/math.hypot(pg.x,pg.z)); pt_=V((rT*math.cos(al),0,rT*math.sin(al))); cap_=lambda v:V((TX+v.x*ca-v.z*sa,0,TZ+v.x*sa+v.z*ca)); A_=cap_(pt_); B_=cap_(pg); u=(B_-A_).normalized(); br=cyl('brin',0,3.2,.0032,c,mCab,12); br.rotation_mode='QUATERNION'; br.rotation_quaternion=u.to_track_quat('X','Z')
cles(br,'location',[(a0-1,A_+V((0,y0g,0))),(b0+1,A_+V((0,y0g-dG,0)))],'LINEAR')
# moteur White à rouleaux : rotor à six lobes qui orbite dans sept rouleaux (schéma)
ym=-.140; e_=.0035; rep=vide('gerotor',(MX,ym,MZ),c,q90); fix=[]
for i in range(7):
    a=i/7*6.283; o=cyl(f'rl{i}',-.016,.016,.0085,c,acier,18); sous(o,rep); o.location=(0,.0405*math.cos(a),.0405*math.sin(a)); h=cyl(f'po{i}',-.013,.013,.0082,c,mObj,16); sous(h,rep); a+=6.283/14; h.location=(0,.0375*math.cos(a),.0375*math.sin(a)); fix.append((h,a))
sous(tube('stat',-.017,.017,.056,.047,c,fonce,56),rep); an=np.linspace(0,2*np.pi,120,endpoint=False); ra=.0305+.0034*np.cos(6*an); v=[(s*.015,q*math.cos(a),q*math.sin(a)) for s in(-1,1) for q,a in zip(ra,an)]; me=bpy.data.meshes.new('rotorW'); me.from_pydata(v,[],[tuple(range(120))[::-1],tuple(range(120,240))]+[(i,(i+1)%120,120+(i+1)%120,120+i) for i in range(120)]); me.materials.append(laiton); ro_=link(bpy.data.objects.new('rotorW',me),c); sous(ro_,rep)
for f in range(a0-1,b0+2):
    t=(f-a0+1)/(b0-a0+2)*2*nT*2*math.pi; ro_.location=(0,e_*math.cos(-6*t),e_*math.sin(-6*t)); ro_.rotation_euler=(t,0,0); ro_.keyframe_insert('location',frame=f); ro_.keyframe_insert('rotation_euler',frame=f)
    for h,a in fix: h.color=(*(OR if math.sin(a+6*t)>0 else BL),1); h.keyframe_insert('color',frame=f)
interp(ro_,'LINEAR'); sous(cyl('arbreW',-.03,.19,.0125,c,acier),mtr)
# ---------------------------------------------------------------- décor, lumières, caméras
exec(bout("x=N('miroir')",'bpy.ops.mesh.primitive_torus_add').replace('cVide','cVide'))
w=bpy.data.worlds.new('noir'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.0012,.0016,.0026,1)
def trio(p,t,e,k=1.,cote=1):
    t=V(t); aire('cle'+p,t+V((-.9*k,-1.7*k,1.5*k)),t,.9*k,.5*k,e,(1,.96,.9),(p,)); aire('bordO'+p,t+V((1.6*k*cote,1.3*k,.8*k)),t,.35*k,1.6*k,e*(.29 if p in('M1','M2') else 1.3),(1,.42,.10),(p,)); aire('bordB'+p,t+V((-1.6*k*cote,1.2*k,1.0*k)),t,.35*k,1.6*k,e*(.72 if p in('M1','M2') else 1.2),(.25,.55,1.),(p,)); aire('haut'+p,t+V((0,-.1,2.2*k)),t,2.2*k,.5*k,e*.8,froid,(p,))
trio('M1',(.1,0,.28),40,1.1); trio('M2',(1.5,2.,1.),420,3.2); trio('M3',(.2,0,1.),70,1.3); trio('M4',(.1,.17,1.25),34,.9); trio('M5',(.25,0,Y0),16,.62); trio('M6',(.5,0,.35),38,1.0)
def lerpc(P0,P1,T0,T1,l0,l1,arc=0.):
    P0,P1,T0,T1=map(V,(P0,P1,T0,T1))
    def g(t,f): e=ease(t)*.75+t*.25; return P0.lerp(P1,e)+V((0,-1,.35))*arc*math.sin(math.pi*e),T0.lerp(T1,e),l0+(l1-l0)*e,0.
    return g
foc=lambda p,q,f:(q-p).length
SUITE=(('M1',132,lerpc((-1.55,-1.35,.95),(1.02,-.80,.62),(-.55,0,.30),(.56,0,.27),32,42,.25),4.), ('M1',216,lerpc((.98,-.34,.56),(.02,-.52,.44),(.52,0,.28),(.36,0,.28),48,52),5.6),
  ('M2',146,lerpc((7.0,.9,2.3),(-2.9,-2.7,1.5),(3.2,4.2,.7),(.55,.7,.95),27,26,.6),8.), ('M2',240,lerpc((-2.2,-2.9,.7),(1.5,-2.9,2.5),(.1,.3,.7),(-.1,.1,1.05),30,34),8.),
  ('M3',108,lerpc((1.45,-1.75,1.40),(.30,-1.70,1.12),(.62,0,.98),(.25,0,.98),33,33,.1),5.6), ('M3',192,lerpc((1.35,-1.12,1.12),(-.62,-1.02,.90),(.78,0,.90),(-.05,0,.90),40,40),5.6),
  ('M4',138,lerpc((1.55,-.75,1.95),(-1.25,-.72,1.62),(.42,.30,1.28),(-.02,.12,1.25),38,40,.25),5.6), ('M4',240,lerpc((1.15,1.10,1.75),(-.42,1.22,1.62),(.42,.35,1.27),(.02,.22,1.25),44,44),5.6),
  ('M5',92,lerpc((.98,-.92,1.66),(.62,-.66,1.50),(.28,0,1.235),(.27,0,1.25),44,50),5.6), ('M5',168,lerpc((.80,-.40,1.46),(.16,-.60,1.52),(.30,-.01,1.250),(.27,-.01,1.255),58,50),5.6),
  ('M6',100,lerpc((-.75,-1.50,.95),(.50,-1.66,1.0),(.40,-.1,.31),(.57,-.1,.36),40,38),5.6), ('M6',192,lerpc((1.75,-.95,1.05),(1.10,.75,1.25),(.70,0,.40),(.66,0,.38),38,38,.0),5.6))
PL0=PLANS; av={}
for k_,(p,n_,g_,fs) in enumerate(SUITE):
    a=PL0[p][0]; nom=f'{p}{"ab"[p in av]}'; PLANS={nom:(a+av.get(p,0),a+n_-1)}; av[p]=n_; k=cam(nom,g_,foc); k.data.dof.aperture_fstop=fs
PLANS=PL0
def montre(o,p):
    if o.get('cache'): return
    for n,(a,b) in PLANS.items(): o.hide_render=n!=p; o.keyframe_insert('hide_render',frame=a)
    for fc in courbes(o):
        if fc.data_path=='hide_render':
            for k in fc.keyframe_points: k.interpolation='CONSTANT'
for p,c in col.items():
    for o in c.objects:
        if o.type=='MESH': montre(o,p)
exec(bout('r=sc.render; r.engine',"# repères des libellés")); sc.frame_start=1; sc.frame_end=1248; cy.transparent_max_bounces=48; cy.max_bounces=8
bpy.ops.wm.save_as_mainfile(filepath=f'{R}/films/stm-1500-long.blend',compress=False)
print('FIN',len(bpy.data.objects),flush=True)
