# Construit le film de 30 s d'une foreuse (720 images à 24 i/s) : films/<id>.blend
#   blender -b --factory-startup -P film.py -- <id>
import bpy, sys, os, json, math, random
import numpy as np
from mathutils import Vector, Matrix, Quaternion, Euler
R=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,R)
import config
ID=sys.argv[sys.argv.index('--')+1]; C=config.F[ID]; ITH=C['type']=='ITH'
rng=np.random.default_rng(abs(hash(ID))%2**31 if False else sum(map(ord,ID))); random.seed(7)
V=Vector
PLANS=dict(A1=(1,48),A2=(49,96),B=(97,240),C1=(241,324),C2=(325,384),D=(385,552),E=(553,720))
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene; sc.frame_start=1; sc.frame_end=720; sc.render.fps=24
P,D=V(C['P']),V(C['D']).normalized(); ya=P.y; T=P+D*C['L']
AC,AC2=C['accent'],C['accent2']
def coll(n):
    c=bpy.data.collections.new(n); sc.collection.children.link(c); return c
cM,cG,cPl,cVide,cBloc,cAcc,cTrou,cCam,cLum=[coll(n) for n in ('machine','galerie','plancher','vide','bloc','accessoires','trou','cameras','lumieres')]
def link(o,c): c.objects.link(o); return o
def mesh(n,v,f,c,mat=None,smooth=False):
    me=bpy.data.meshes.new(n); v=np.asarray(v,np.float32); f=np.asarray(f,np.int32)
    me.vertices.add(len(v)); me.vertices.foreach_set('co',v.ravel())
    k=f.shape[1]; me.loops.add(f.size); me.loops.foreach_set('vertex_index',f.ravel())
    me.polygons.add(len(f)); me.polygons.foreach_set('loop_start',np.arange(0,f.size,k,dtype=np.int32))
    if smooth: me.polygons.foreach_set('use_smooth',np.ones(len(f),bool))
    me.update(calc_edges=True); me.validate()
    if mat: me.materials.append(mat)
    return link(bpy.data.objects.new(n,me),c)

# ---------------------------------------------------------------- bruit (numpy)
def _h(i,j,k):
    n=(i*374761393+j*668265263+k*2147483647*0+k*1274126177)&0xffffffff; n=((n^(n>>13))*1274126177)&0xffffffff
    return ((n^(n>>16))&0xffff)/65535.
def bruit(x,y,z):
    x,y,z=[np.asarray(a,np.float64) for a in np.broadcast_arrays(x,y,z)]
    i,j,k=[np.floor(a).astype(np.int64) for a in (x,y,z)]; u,v,w=x-i,y-j,z-k; u,v,w=[t*t*(3-2*t) for t in (u,v,w)]
    r=0
    for a in (0,1):
        for b in (0,1):
            for c in (0,1): r=r+_h(i+a,j+b,k+c)*(u if a else 1-u)*(v if b else 1-v)*(w if c else 1-w)
    return r*2-1
def fbm(x,y,z,o=4,g=.5):
    r,a=0,1
    for q in range(o): r=r+a*bruit(x*2**q+q*17.3,y*2**q+q*5.1,z*2**q-q*9.7); a*=g
    return r

# ---------------------------------------------------------------- matériaux
class N:
    def __init__(s,n):
        s.m=bpy.data.materials.new(n); s.m.use_nodes=True; s.t=s.m.node_tree; s.n=s.t.nodes; s.l=s.t.links
        s.b=next(x for x in s.n if x.type=='BSDF_PRINCIPLED'); s.o=next(x for x in s.n if x.type=='OUTPUT_MATERIAL')
    def a(s,k,**kw):
        x=s.n.new('ShaderNode'+k)
        for q,v in kw.items(): setattr(x,q,v)
        return x
    def set(s,x,i,v):
        if isinstance(v,bpy.types.NodeSocket): s.l.new(v,x.inputs[i])
        else: x.inputs[i].default_value=v
    def M(s,op,a,b=0.,c=0.):
        x=s.a('Math',operation=op); s.set(x,0,a); s.set(x,1,b)
        if op in('MULTIPLY_ADD','SMOOTH_MIN','COMPARE'): s.set(x,2,c)
        return x.outputs[0]
    def noise(s,vec,sc,det=4,rough=.55,**kw):
        x=s.a('TexNoise',**kw); s.set(x,'Vector',vec); s.set(x,'Scale',sc); s.set(x,'Detail',det); s.set(x,'Roughness',rough); return x.outputs[0]
    def ramp(s,f,*st):
        x=s.a('ValToRGB'); s.set(x,0,f); e=x.color_ramp.elements
        while len(e)<len(st): e.new(.5)
        for q,(p,c) in zip(e,st): q.position=p; q.color=(*c,1) if hasattr(c,'__len__') else (c,c,c,1)
        return x.outputs[0]
    def mix(s,f,a,b,bl='MIX'):
        x=s.a('Mix',data_type='RGBA',blend_type=bl); s.set(x,0,f); s.set(x,6,a if not isinstance(a,tuple) else (*a,1)); s.set(x,7,b if not isinstance(b,tuple) else (*b,1)); return x.outputs[2]
    def bump(s,h,st=.5,d=.02,nor=None):
        x=s.a('Bump'); s.set(x,'Strength',st); s.set(x,'Distance',d); s.set(x,'Height',h)
        if nor: s.set(x,'Normal',nor)
        return x.outputs[0]
    def p(s,**kw):
        for k,v in kw.items():
            k=k.replace('_',' ')
            k={'Specular':'Specular IOR Level','Coat':'Coat Weight','Transmission':'Transmission Weight'}.get(k,k)
            s.set(s.b,k,(*v,1) if isinstance(v,tuple) and len(v)==3 else v)
        return s.m
def simple(n,c,met=0.,r=.5,**kw): return N(n).p(Base_Color=c,Metallic=met,Roughness=r,**kw)
def emis(n,c,f):
    x=N(n); return x.p(Base_Color=(0,0,0),Emission_Color=c,Emission_Strength=f)
TX=os.path.join(R,'..','textures_polyhaven')
def img(p,nc=False):
    i=bpy.data.images.load(os.path.join(TX,p),check_existing=True)
    if nc: i.colorspace_settings.name='Non-Color'
    return i
def roche(n,teinte=(1,1,1),sol=False):
    x=N(n); pos=x.a('NewGeometry').outputs['Position']
    def tex(p,s,nc=False):
        m=x.a('VectorMath',operation='SCALE'); x.set(m,0,pos); m.inputs[3].default_value=s
        t=x.a('TexImage',projection='BOX',projection_blend=.35); t.image=img(p,nc); x.set(t,0,m.outputs[0]); return t.outputs[0]
    d='dark_rock/dark_rock'
    col=tex(d+'_diff_2k.jpg',.34 if not sol else 1.15); var=x.noise(pos,.35,5)
    col=x.mix(1.,col,x.ramp(var,(.3,tuple(.62*c for c in teinte)),(.7,tuple(1.5*c for c in teinte))),'MULTIPLY')
    if sol:
        eau=x.ramp(x.noise(pos,.55,3,.5),(.50,0.),(.565,1.)); col=x.mix(x.M('MULTIPLY',eau,.75),col,(.012,.011,.010))
        r=x.mix(eau,(.75,)*3,(.035,)*3); gv=x.a('TexVoronoi'); x.set(gv,'Vector',pos); x.set(gv,'Scale',34); gv2=x.a('TexVoronoi'); x.set(gv2,'Vector',pos); x.set(gv2,'Scale',90)
        col=x.mix(.55,col,x.ramp(gv.outputs[1],(0.,.35),(1.,1.5)),'MULTIPLY'); h=x.M('ADD',x.M('MULTIPLY',x.noise(pos,5,7,.6),.7),x.M('ADD',x.M('MULTIPLY',x.M('SUBTRACT',1.,gv.outputs[0]),.20),x.M('MULTIPLY',x.M('SUBTRACT',1.,gv2.outputs[0]),.08))); h2=x.M('MULTIPLY',h,x.M('SUBTRACT',1.,eau))
        return x.p(Base_Color=col,Roughness=r,Specular=.6,Normal=x.bump(h2,.8,.05))
    hum=x.ramp(x.noise(pos,.8,4),(.40,.82),(.66,.42)); w=x.a('TexNoise'); x.set(w,'Vector',pos); x.set(w,'Scale',1.7); x.set(w,'Detail',6); ws=x.a('VectorMath',operation='MULTIPLY_ADD'); x.set(ws,0,w.outputs[1]); ws.inputs[1].default_value=(.55,)*3; x.set(ws,2,pos)
    def ecl(sc_):
        v=x.a('TexVoronoi',distance='CHEBYCHEV'); x.set(v,'Vector',ws.outputs[0]); x.set(v,'Scale',sc_); return v.outputs[0]
    h=x.M('ADD',x.M('MULTIPLY',ecl(2.1),.6),x.M('ADD',x.M('MULTIPLY',ecl(6.5),.22),x.M('ADD',x.M('MULTIPLY',ecl(19.),.075),x.M('MULTIPLY',x.noise(pos,60,5,.65),.05))))
    return x.p(Base_Color=col,Roughness=hum,Specular=.4,Normal=x.bump(h,1.,.16))
mRoche=roche('roche',(.95,.98,1.05)); mSol=roche('sol',(1.,.88,.74),True)
def acier_use(n,c,met=1.,r=.38,rouille=.35):
    x=N(n); o=x.a('TexCoord').outputs['Object']; q=x.ramp(x.noise(o,14,8,.7),(.5,0.),(.72,1.)); rr=x.M('MULTIPLY',q,rouille)
    return x.p(Base_Color=x.mix(rr,c,(.16,.06,.022)),Metallic=met,Roughness=x.M('MULTIPLY_ADD',x.noise(o,40,4),.35,r-.12),Normal=x.bump(x.noise(o,60,5),.15,.002))
mGalva=simple('galva',(.55,.57,.6),.9,.42)
def bois():
    x=N('bois'); oi=x.a('ObjectInfo').outputs['Random']; g=x.a('NewGeometry'); pos=g.outputs['Position']
    at=x.a('Attribute',attribute_name='lot').outputs['Fac']
    m=x.a('Mapping'); x.set(m,0,pos); m.inputs['Scale'].default_value=(9,.6,9)
    v=x.a('CombineXYZ'); x.set(v,0,x.M('MULTIPLY',at,37.)); ad=x.a('VectorMath',operation='ADD'); x.set(ad,0,m.outputs[0]); x.set(ad,1,v.outputs[0])
    f=x.noise(ad.outputs[0],3,8,.65,noise_type='FBM') if False else x.noise(ad.outputs[0],3,8,.65)
    c=x.ramp(f,(.3,(.10,.052,.022)),(.55,(.30,.175,.08)),(.75,(.42,.27,.135)))
    c=x.mix(1.,c,x.ramp(at,(0.,(.5,.47,.44)),(1.,(1.05,1.,.95))),'MULTIPLY')
    eau=x.ramp(x.noise(pos,.7,5,.6),(.47,0.),(.6,1.)); c=x.mix(x.M('MULTIPLY',eau,.6),c,(.035,.022,.012))
    return x.p(Base_Color=c,Roughness=x.mix(eau,(.7,)*3,(.13,)*3),Normal=x.bump(f,.45,.004))
mBois=bois()

# matériau des machines : poussière en haut des surfaces, boue en bas, vernis inégal ; étiquettes et couleurs gardées
def habille(m):
    if m.get('ok'): return
    m['ok']=1
    if not m.use_nodes: return
    b=next((n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None)
    if not b: return
    nom=m.name.split('~')[-1]; x=N.__new__(N); x.m=m; x.t=m.node_tree; x.n=x.t.nodes; x.l=x.t.links; x.b=b
    bc=b.inputs['Base Color']; met=b.inputs['Metallic'].default_value; r0=b.inputs['Roughness'].default_value
    base=bc.links[0].from_socket if bc.links else tuple(bc.default_value[:3])
    if any(k in nom.lower() for k in('led','voyant','ecran','facade')) and 'eteint' not in nom.lower() and 'plaque' not in nom.lower():
        if bc.links: x.l.new(bc.links[0].from_socket,b.inputs['Emission Color'])
        else: b.inputs['Emission Color'].default_value=bc.default_value
        b.inputs['Emission Strength'].default_value=1.6; return
    if m.get('verre') or b.inputs['Alpha'].default_value<.99: b.inputs['Roughness'].default_value=.05; return
    g=x.a('NewGeometry'); pos=g.outputs['Position']; sp=x.a('SeparateXYZ'); x.set(sp,0,g.outputs['Normal']); sq=x.a('SeparateXYZ'); x.set(sq,0,pos)
    n1=x.noise(pos,3.1,6,.62); n2=x.noise(pos,38,4,.6)
    haut=x.M('MULTIPLY',x.M('MAXIMUM',sp.outputs[2],0.),x.ramp(n1,(.38,0.),(.7,.55)))
    bas=x.M('MULTIPLY',x.ramp(x.M('MULTIPLY',sq.outputs[2],.55),(0.,.85),(.5,0.)),x.ramp(n1,(.4,0.),(.6,1.)))
    f=x.M('MINIMUM',x.M('ADD',haut,bas),.72)
    if isinstance(base,tuple) and met<.4 and max(base)-min(base)>.15: base=tuple(c*.52 for c in base); b.inputs['Coat Weight'].default_value=.55; b.inputs['Coat Roughness'].default_value=.12; r0=min(r0,.42)
    x.set(b,'Base Color',x.mix(f,base,(.115,.10,.085)))
    x.set(b,'Roughness',x.M('ADD',x.M('MULTIPLY_ADD',n2,.22,r0-.11),x.M('MULTIPLY',f,.5)))
    if met>.4: x.set(b,'Metallic',x.M('MULTIPLY',x.M('SUBTRACT',1.,f),met))
    if b.inputs['Emission Strength'].default_value and max(b.inputs['Emission Color'].default_value[:3])>0: b.inputs['Emission Strength'].default_value=min(3,b.inputs['Emission Strength'].default_value)

# ---------------------------------------------------------------- machine : pièces réunies en grappes
def charge(nom,col):
    with bpy.data.libraries.load(f'{R}/blend/{nom}.blend') as (a,b): b.objects=[o for o in a.objects]
    r=[]
    for o in b.objects:
        if o and o.type=='MESH' and o.get('piece'): link(o,col); r.append(o)
        elif o: bpy.data.objects.remove(o)
    return r
def tableau(o):
    n=len(o.data.vertices); a=np.empty(n*3,np.float32); o.data.vertices.foreach_get('co',a); a=a.reshape(-1,3); M=np.array(o.matrix_world); return a@M[:3,:3].T+M[:3,3]
def reunit(objs,nom):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        if o.data.users>1: o.data=o.data.copy()
        o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0]
    if len(objs)>1: bpy.ops.object.join()
    objs[0].name=nom; return objs[0]
pieces=charge(ID,cM)
for o in [o for o in pieces if str(o['ref']).split('/')[0] in C.get('sans',())]: pieces.remove(o); bpy.data.objects.remove(o) # pièces de rechange posées au sol
bpy.context.view_layer.update()
par={}
for o in pieces: par.setdefault(o['piece'],[]).append(o)
noms=list(par); cent=np.array([np.mean([[*(o.matrix_world@(sum((V(c) for c in o.bound_box),V())/8))] for o in par[n]],0) for n in noms])
K=min(420,len(noms)); ctr=cent[rng.choice(len(noms),K,replace=False)]
if K<len(noms):
    for _ in range(8):
        lab=np.concatenate([np.argmin(((cent[i:i+500,None]-ctr[None])**2).sum(-1),1) for i in range(0,len(cent),500)])
        for k in range(K):
            if (lab==k).any(): ctr[k]=cent[lab==k].mean(0)
else: lab=np.argmin(((cent[:,None]-ctr[None])**2).sum(-1),1); lab=np.arange(K)
grappes=[]
for k in range(K):
    os_=[o for n,l in zip(noms,lab) if l==k for o in par[n]]
    if not os_: continue
    o=reunit(os_,f'g{k:03d}'); a=tableau(o); lo,hi=a.min(0),a.max(0); c=V((lo+hi)/2)
    M=o.matrix_world.copy(); o.data.transform(Matrix.Translation(-c)@M); o.matrix_world=Matrix.Translation(c); grappes.append((o,c,float(np.linalg.norm(hi-lo))))
for m in bpy.data.materials:
    if '~' in m.name and not m.get('ok'): habille(m)
print('grappes',len(grappes),flush=True)
allc=np.array([g[1] for g in grappes]); CM=V(np.median(allc,0)); XMIN,XMAX=allc[:,0].min(),allc[:,0].max()

# ---------------------------------------------------------------- galerie
s=C['sens']; mur=C['mur']; xa,xb=sorted((mur,mur-s*(C['xl']+abs(mur)+4))); y0,y1=C['yr']; y0-=1.; H=C['H']; zs=-.27 if C['plancher'] else -.04
def profil(u):
    """Profil de la galerie (u de 0 à 1, du bas du mur avant au bas du mur arrière) : y, z, normale vers l'intérieur."""
    W=y1-y0; r=min(W,H)*.36; h=H-zs; L=[h-r,math.pi/2*r,W-2*r,math.pi/2*r,h-r]; S=np.cumsum([0]+L); t=np.asarray(u)*S[-1]
    y=np.empty_like(t); z=y.copy(); ny=y.copy(); nz=y.copy()
    for i in range(5):
        m=(t>=S[i]-1e-9)&(t<=S[i+1]+1e-9); q=t[m]-S[i]
        if i==0: y[m]=y0; z[m]=zs+q; ny[m]=1; nz[m]=0
        if i==1: a=q/r; y[m]=y0+r-r*np.cos(a); z[m]=H-r+r*np.sin(a); ny[m]=np.cos(a); nz[m]=-np.sin(a)
        if i==2: y[m]=y0+r+q; z[m]=H; ny[m]=0; nz[m]=-1
        if i==3: a=q/r; y[m]=y1-r+r*np.sin(a); z[m]=H-r+r*np.cos(a); ny[m]=-np.sin(a); nz[m]=-np.cos(a)
        if i==4: y[m]=y1; z[m]=H-r-q; ny[m]=-1; nz[m]=0
    return y,z,ny,nz,S[-1]
def relief(x,y,z): 
    b=fbm(x*.55,y*.55,z*.55,5,.52); a=np.abs(fbm(x*1.1+9,y*1.1,z*1.1,4,.5))
    c=np.abs(fbm(x*2.6+3,y*2.6,z*2.6+7,3,.55)); f=np.round((b+a*.5)*4)/4
    return b*.26-a*.26-c*.10+f*.10-.02
def paroi(u,x,ret=0.):
    y,z,ny,nz,_=profil(u); d=relief(x,y,z)+ret; return y-ny*(-d),z-nz*(-d)
per=profil(np.array([0.]))[4]; nu,nx=int(per/.075),int((xb-xa)/.075)
U,X=np.meshgrid(np.linspace(0,1,nu+1),np.linspace(xa,xb,nx+1),indexing='ij'); Y,Z=paroi(U.ravel(),X.ravel()); v=np.stack([X.ravel(),Y,Z],1)
I=np.arange((nu+1)*(nx+1)).reshape(nu+1,nx+1); q=np.stack([I[:-1,:-1],I[:-1,1:],I[1:,1:],I[1:,:-1]],-1).reshape(-1,4)
av=v[q,1].mean(1)<ya
gAr=mesh('galerie_ar',v,q[~av],cG,mRoche,True); gAv=mesh('galerie_av',v,q[av],cG,mRoche,True)
def grille(fx,fy,x0,x1,y0_,y1_,pas):
    a=np.arange(x0,x1+pas/2,pas); b=np.arange(y0_,y1_+pas/2,pas); A,B=np.meshgrid(a,b,indexing='ij'); return A,B
# sol
def solz(x,y): return zs+.05*fbm(x*.8,y*.8,3.3,4)+.02*fbm(x*5,y*5,1.,3)
for nom,a,b in(('sol_ar',ya,y1+.8),('sol_av',y0-.8,ya)):
    A,B=np.meshgrid(np.arange(xa,xb,.06),np.linspace(a,b,int((b-a)/.06)+1),indexing='ij'); v=np.stack([A.ravel(),B.ravel(),solz(A,B).ravel()],1)
    J=np.arange(A.size).reshape(A.shape); mesh(nom,v,np.stack([J[:-1,:-1],J[1:,:-1],J[1:,1:],J[:-1,1:]],-1).reshape(-1,4),cG,mSol,True)
# corniche : tranche du sol sous la moitié avant (visible seulement dans la coupe)
yc=y0+.5
A,B=np.meshgrid(np.arange(xa,xb,.12),np.linspace(0,1,24),indexing='ij'); t=B; yy=np.where(t<.25,yc,yc+(ya+.4-yc)*(t-.25)/.75); zz=np.where(t<.25,zs-.02-.9*t/.25,zs-.92-1.6*((t-.25)/.75)**1.6)
dd=relief(A,yy,zz)*.7*np.minimum(1,t*8); v=np.stack([A.ravel(),(yy-dd*.6).ravel(),(zz+dd*.5).ravel()],1); J=np.arange(A.size).reshape(A.shape)
corn=mesh('corniche',v,np.stack([J[:-1,:-1],J[1:,:-1],J[1:,1:],J[:-1,1:]],-1).reshape(-1,4),cBloc,mRoche,True)
# fronts de taille (bouts de la galerie)
for x0,sg,nom in((mur,s,'front'),(xa if mur==xb else xb,-s,'fond')):
    for a,b,sf in((y0-.9,ya,'_av'),(ya,y1+.9,'_ar')):
        A,B=np.meshgrid(np.linspace(a,b,int((b-a)/.08)+1),np.arange(zs-.3,H+1,.08),indexing='ij'); d=relief(x0+0*A,A*1.0+4,B)*1.3
        v=np.stack([(x0-sg*(.10-d)).ravel(),A.ravel(),B.ravel()],1); J=np.arange(A.size).reshape(A.shape)
        mesh(nom+sf,v,np.stack([J[:-1,:-1],J[1:,:-1],J[1:,1:],J[:-1,1:]],-1).reshape(-1,4),cG,mRoche,True)
# treillis de soutènement, boulons et plaques
def fils(pts,r):
    """Tubes à trois faces le long de polylignes (n, m, 3)."""
    n,m,_=pts.shape; tg=np.gradient(pts,axis=1); tg/=np.linalg.norm(tg,axis=2,keepdims=True)+1e-9
    ref=np.where(np.abs(tg[...,:1])>.7,np.array([0.,0,1]),np.array([1.,0,0])); a=np.cross(tg,ref); a/=np.linalg.norm(a,axis=2,keepdims=True)+1e-9; b=np.cross(tg,a)
    ring=np.stack([pts+r*(a*math.cos(k*2.094)+b*math.sin(k*2.094)) for k in range(3)],2); vv=ring.reshape(-1,3)
    J=np.arange(n*m*3).reshape(n,m,3); f=[np.stack([J[:,:-1,k],J[:,1:,k],J[:,1:,(k+1)%3],J[:,:-1,(k+1)%3]],-1).reshape(-1,4) for k in range(3)]; return vv,np.concatenate(f)
umin=1.3/per
for nom,cond in(('ar',1),('av',0)):
    ul=np.arange(umin,1-umin,.1016/per); yy,zz,*_=profil(ul); ul=ul[(yy>=ya)==bool(cond)]
    xs=np.arange(xa+.2,xb-.2,.12); P1=np.stack([np.stack([xs,*paroi(np.full_like(xs,u),xs,.055)],1) for u in ul])
    v1,f1=fils(P1,.0032); xl=np.arange(xa+.2,xb-.2,.1016); uu=np.linspace(ul.min(),ul.max(),int((ul.max()-ul.min())*per/.12))
    P2=np.stack([np.stack([np.full_like(uu,x),*paroi(uu,np.full_like(uu,x),.05)],1) for x in xl]); v2,f2=fils(P2,.0032)
    mesh('treillis_'+nom,np.concatenate([v1,v2]),np.concatenate([f1,f2+len(v1)]),cG,mGalva,True)
bpy.ops.mesh.primitive_cube_add(size=1); pl=bpy.context.object; pl.scale=(.15,.15,.012); bpy.ops.object.transform_apply(); bpy.ops.mesh.primitive_cylinder_add(radius=.018,depth=.09,vertices=12,location=(0,0,.045)); bo=bpy.context.object
bpy.ops.mesh.primitive_cone_add(radius1=.04,radius2=.022,depth=.03,vertices=16,location=(0,0,.018)); bpy.ops.object.select_all(action='SELECT'); 
bpy.ops.object.select_all(action='DESELECT')
co=bpy.context.object
for o in(pl,bo,co): o.select_set(True)
bpy.context.view_layer.objects.active=pl; bpy.ops.object.join(); pl.data.materials.clear(); pl.data.materials.append(acier_use('plaque',(.36,.36,.37),.9,.5,.8)); mp=pl.data; bpy.data.objects.remove(pl)
for i,x in enumerate(np.arange(xa+.7,xb-.4,1.22)):
    for u in np.arange(umin+.03+(.5*1.22/per if i%2 else 0),1-umin,1.22/per):
        y,z,ny,nz,_=profil(np.array([u])); Yb,Zb=paroi(np.array([u]),np.array([x]),.06); o=link(bpy.data.objects.new('boulon',mp),cG)
        o.location=(x,Yb[0],Zb[0]); o.rotation_euler=(V((rng.normal()*.12,ny[0],nz[0]))).to_track_quat('Z','Y').to_euler()
        if Yb[0]<ya: o.name='boulon_av'
# conduite de ventilation et tuyaux au mur
def tube(nom,pts,r,mat,c,seg=16):
    cu=bpy.data.curves.new(nom,'CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=seg//4; sp=cu.splines.new('POLY'); sp.points.add(len(pts)-1)
    for q,p in zip(sp.points,pts): q.co=(*p,1)
    cu.materials.append(mat); return link(bpy.data.objects.new(nom,cu),c)
xx=np.arange(xa+.4,xb-.4,.05); th=np.linspace(0,2*np.pi,40,endpoint=False); X_,T_=np.meshgrid(xx,th,indexing='ij')
rr=.36*(1+.025*np.cos(X_*2*np.pi/.6)**8*1.5+.03*fbm(X_*2,np.cos(T_)*1.4,np.sin(T_)*1.4,3)); yv,zv=y1-1.55,H-.72
v=np.stack([X_.ravel(),(yv+rr*np.cos(T_)).ravel(),(zv-.05*np.sin(X_*1.7)+rr*np.sin(T_)*.96).ravel()],1); J=np.arange(X_.size).reshape(X_.shape); Jn=np.roll(J,-1,1)
mesh('ventilation',v,np.stack([J[:-1],J[1:],Jn[1:],Jn[:-1]],-1).reshape(-1,4),cG,simple('toile',(.55,.30,.03),0,.55),True)
for k,(h,r,c) in enumerate(((2.55,.055,(.05,.22,.45)),(2.78,.042,(.07,.3,.12)))):
    tube(f'tuyau{k}',[(x,y1-.28,h) for x in(xa+.3,xb-.3)],r,acier_use(f'mtuyau{k}',c,.1,.45,.5),cG)
ampoules=[]
for i,x in enumerate(np.arange(xa+1.2,xb-.8,2.4)): ampoules.append((x,y1-.42,3.35))
tube('fil',[(x,y1-.36,3.5-.12*math.sin((x-xa-1.2)/2.4*math.pi)**2) for x in np.arange(xa+.3,xb-.3,.1)],.009,simple('gaine',(.01,.01,.01),0,.6),cG)
bpy.ops.mesh.primitive_uv_sphere_add(radius=.055,segments=20,ring_count=12); amp=bpy.context.object.data; bpy.data.objects.remove(bpy.context.object); amp.materials.append(emis('ampoule',(1,.62,.28),45))
for i,p in enumerate(ampoules): o=link(bpy.data.objects.new(f'ampoule{i}',amp),cG); o.location=p
# éclats de roche au pied des murs
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3,radius=1); ic=bpy.context.object; me=ic.data; bpy.data.objects.remove(ic); a=np.empty(len(me.vertices)*3); me.vertices.foreach_get('co',a); a=a.reshape(-1,3); cail=[]
for k in range(5):
    m2=me.copy(); d=1+.55*fbm(a[:,0]*1.1+k*7,a[:,1]*1.1,a[:,2]*1.1,3); b=np.round(a*d[:,None]*2.2)/2.2*.35+a*d[:,None]*.65; m2.vertices.foreach_set('co',b.ravel()); m2.materials.append(mRoche); m2.update(); cail.append(m2)
for i in range(420):
    cote=rng.random()<.5; e=abs(rng.normal())*.32; y=y1-.12-e if cote else y0+.12+e; x=rng.uniform(xa,xb); r=.03+.13*rng.random()**3
    o=link(bpy.data.objects.new('caillou'+('' if y>ya else '_av'),cail[i%5]),cG); o.location=(x,y,float(solz(np.array(x),np.array(y)))+r*.4); o.scale=(r,)*3; o.rotation_euler=rng.uniform(0,6,3)
# plancher de bois : madriers 3 x 8 en travers sur lambourdes 6 x 6
if C['plancher']:
    x0,x1,py0,py1=C['plancher']; vv=[];ff=[];lot=[]
    def boite(a,b,l):
        i=len(vv); vv.extend([(a[0] if q&1 else b[0],a[1] if q&2 else b[1],a[2] if q&4 else b[2]) for q in range(8)]); ff.extend([[i+z for z in t] for t in((0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3))]); lot.extend([l]*8)
    x=x0
    while x<x1:
        l=rng.random(); dz=rng.uniform(-.004,0); boite((x+.002,py0+rng.uniform(0,.05),-.076+dz),(x+.195,py1-rng.uniform(0,.05),dz),l); x+=.2
    for y in np.arange(py0+.2,py1,.81): boite((x0+.05,y,-.24),(x1-.05,y+.14,-.078),rng.random())
    o=mesh('plancher',vv,ff,cPl,mBois); at=o.data.attributes.new('lot','FLOAT','POINT'); at.data.foreach_set('value',lot)
    bv=o.modifiers.new('b','BEVEL'); bv.width=.005; bv.segments=2

# ---------------------------------------------------------------- accessoires de la place de travail (modèles du catalogue)
for nom,pos,rot in C['acc']:
    os_=charge(nom,cAcc); garde=[]
    for o in os_:
        mt={m.name.split('~')[-1].split('.')[0] for m in o.data.materials if m}
        if nom=='rack-tiges-dd' and (o['ref'] in('M','S') or mt&{'roc-saute','sol-concasse'} or any(q.startswith('bois') or q.startswith('wood') for q in mt)): bpy.data.objects.remove(o); continue
        garde.append(o)
    for m in bpy.data.materials:
        if '~' in m.name and not m.get('ok'): habille(m)
    bpy.context.view_layer.update(); o=reunit(garde,'acc_'+nom); a=tableau(o); lo,hi=a.min(0),a.max(0)
    piv=V(((lo[0]+hi[0])/2,(lo[1]+hi[1])/2,lo[2])); M=o.matrix_world.copy(); o.data.transform(Matrix.Translation(-piv)@M); o.matrix_world=Matrix.Translation(V(pos)+V((0,0,0 if C['plancher'] or nom=='poste-secours' else zs)))@Matrix.Rotation(math.radians(rot),4,'Z')

# ---------------------------------------------------------------- bloc de roche en coupe, minerai, surface
ZS=13.; BX=28.; ZB=-34. if abs(D.z)>.5 else -26.
xc=(P.x+T.x)/2; bx0,bx1=xc-BX,xc+BX
RT=.062 if not ITH else .078
def mat_coupe():
    x=N('coupe'); pos=x.a('NewGeometry').outputs['Position']; sp=x.a('SeparateXYZ'); x.set(sp,0,pos)
    w=x.a('TexNoise'); x.set(w,'Vector',pos); x.set(w,'Scale',.09); x.set(w,'Detail',5); wc=x.a('VectorMath',operation='SCALE'); x.set(wc,0,w.outputs[1]); wc.inputs[3].default_value=9
    p2=x.a('VectorMath',operation='ADD'); x.set(p2,0,pos); x.set(p2,1,wc.outputs[0]); mp_=x.a('Mapping'); x.set(mp_,0,p2.outputs[0]); mp_.inputs['Rotation'].default_value=(0,.32,0); mp_.inputs['Scale'].default_value=(.05,.4,.42)
    st=x.noise(mp_.outputs[0],1.6,9,.6); g=AC
    base=x.ramp(st,(.28,(.012,.014,.018)),(.40,(.05,.055,.065)),(.47,(.10,.085,.075)),(.52,(.028,.032,.042)),(.60,(.15,.145,.14)),(.70,(.03,.035,.05)))
    gr=x.a('TexVoronoi'); x.set(gr,'Vector',pos); x.set(gr,'Scale',26); base=x.mix(.55,base,x.ramp(gr.outputs[1],(0.,.25),(1.,1.6)),'MULTIPLY')
    # distance au minerai
    dv=x.a('VectorMath',operation='DISTANCE'); dv.inputs[1].default_value=T; x.set(dv,0,p2.outputs[0] if False else pos); dist=dv.outputs['Value']
    dn=x.M('ADD',dist,x.M('MULTIPLY',x.M('SUBTRACT',x.noise(pos,.16,7,.62),.5),26.)); ore=x.ramp(x.M('DIVIDE',dn,14.),(.05,1.),(.32,.35),(.75,0.))
    # filons : bruit replié
    def filon(sc,l,seed):
        m=x.a('Mapping'); x.set(m,0,p2.outputs[0]); m.inputs['Location'].default_value=(seed,)*3; m.inputs['Scale'].default_value=(.7,1,1.5); n=x.noise(m.outputs[0],sc,7,.55); return x.ramp(x.M('ABSOLUTE',x.M('SUBTRACT',n,.5)),(0.,1.),(l,0.))
    f1=x.M('MULTIPLY',filon(.22,.010,3.),x.ramp(x.noise(pos,.16,2),(.42,0.),(.58,1.))); f2=x.M('MULTIPLY',filon(.8,.03,11.),ore); f3=x.M('MULTIPLY',x.ramp(x.noise(pos,5,6,.65),(.56,0.),(.66,1.)),ore)
    v_=x.M('MINIMUM',x.M('ADD',x.M('ADD',f1,f2),x.M('MULTIPLY',f3,.8)),1.)
    ond=x.a('Value'); ond.name=ond.label='onde'; tps=x.a('Value'); tps.name=tps.label='temps'
    vag=x.M('POWER',x.M('MAXIMUM',x.M('SINE',x.M('SUBTRACT',x.M('MULTIPLY',dist,2.6),tps.outputs[0])),0.),14.); vag=x.M('MULTIPLY',x.M('MULTIPLY',vag,ond.outputs[0]),x.ramp(x.M('DIVIDE',dist,16.),(.02,1.),(.8,0.)))
    glow=x.a('Value'); glow.name='lueur'; glow.outputs[0].default_value=1.
    em=x.M('ADD',x.M('MULTIPLY',x.M('MULTIPLY',v_,x.M('MULTIPLY_ADD',ore,-.25,.85)),glow.outputs[0]),x.M('MULTIPLY',vag,1.5))
    quartz=x.mix(v_,base,tuple(.03+.62*c for c in g))
    h=x.M('MULTIPLY_ADD',x.noise(pos,1.3,9,.6),.6,x.M('MULTIPLY',v_,.4))
    x.p(Base_Color=quartz,Roughness=x.ramp(x.noise(pos,2.,6),(.35,.16),(.65,.42)),Specular=.6,Emission_Color=x.mix(x.ramp(x.noise(pos,1.1,3),(.4,0.),(.65,1.)),AC,AC2),Emission_Strength=em,Normal=x.bump(h,.55,.09))
    # trou : bande transparente autour de l'axe
    r=x.a('VectorMath',operation='SUBTRACT'); x.set(r,0,pos); r.inputs[1].default_value=P; cr=x.a('VectorMath',operation='CROSS_PRODUCT'); x.set(cr,0,r.outputs[0]); cr.inputs[1].default_value=D
    ln=x.a('VectorMath',operation='LENGTH'); x.set(ln,0,cr.outputs[0]); dt=x.a('VectorMath',operation='DOT_PRODUCT'); x.set(dt,0,r.outputs[0]); dt.inputs[1].default_value=D
    ins=x.M('MULTIPLY',x.M('LESS_THAN',ln.outputs['Value'],RT*1.0),x.M('MULTIPLY',x.M('GREATER_THAN',dt.outputs['Value'],0.),x.M('LESS_THAN',dt.outputs['Value'],C['L']+.02)))
    tr=x.a('BsdfTransparent'); mx=x.a('MixShader'); x.set(mx,0,ins); x.l.new(x.b.outputs[0],mx.inputs[1]); x.l.new(tr.outputs[0],mx.inputs[2]); x.l.new(mx.outputs[0],x.o.inputs[0]); return x.m
mCoupe=mat_coupe()
def surf(x,y): return ZS+1.6*fbm(x*.045,y*.05,2.,4)+.16*np.maximum(0,y-ya)+.05*fbm(x*.9,y*.9,5.,3)
def cz(x): # plafond de la galerie dans le plan de coupe
    uu=np.linspace(0,1,1500); yy,zz,*_=profil(uu); k=np.where((yy>=ya)&(zz>H*.5))[0]; u=uu[k[0]]; return paroi(np.full_like(x,u),x)[1]
def pan(nom,xs,z0,z1,n):
    xs=np.asarray(xs); t=np.linspace(0,1,n); a0=z0(xs) if callable(z0) else np.full_like(xs,z0); a1=z1(xs) if callable(z1) else np.full_like(xs,z1)
    A=np.repeat(xs[:,None],n,1); B=a0[:,None]+(a1-a0)[:,None]*t[None]; v=np.stack([A.ravel(),np.full(A.size,ya),B.ravel()],1); J=np.arange(A.size).reshape(A.shape)
    return mesh(nom,v,np.stack([J[:-1,:-1],J[1:,:-1],J[1:,1:],J[:-1,1:]],-1).reshape(-1,4),cBloc,mCoupe,True)
sf=lambda x:surf(x,np.full_like(x,ya)); xi=np.arange(xa,xb+.05,.1); xi[-1]=xb
pan('coupe_haut',xi,cz,sf,60); zbf=lambda x:ZB+3.2*fbm(np.asarray(x)*.12,0*np.asarray(x),4.,5)
pan('coupe_bas',xi,zbf,lambda x:solz(x,np.full_like(x,ya)),60); pan('coupe_g',np.linspace(bx0,xa,90),zbf,sf,60); pan('coupe_d',np.linspace(xb,bx1,90),zbf,sf,60)
prof=15.
for nom,x in(('flanc_g',bx0),('flanc_d',bx1)):
    A,B=np.meshgrid(np.linspace(0,1,40),np.linspace(ya,ya+prof,24),indexing='ij'); v=np.stack([np.full(A.size,x),B.ravel(),(ZB+(surf(np.full_like(B,x),B)-ZB)*A).ravel()],1); J=np.arange(A.size).reshape(A.shape); mesh(nom,v,np.stack([J[:-1,:-1],J[1:,:-1],J[1:,1:],J[:-1,1:]],-1).reshape(-1,4),cBloc,mCoupe,True)
x=N('neige'); pos=x.a('NewGeometry').outputs['Position']; mNeige=x.p(Base_Color=x.ramp(x.noise(pos,.5,6),(.3,(.42,.47,.55)),(.7,(.8,.85,.95))),Roughness=.55,Specular=.4,Normal=x.bump(x.noise(pos,3,8),.4,.1))
A,B=np.meshgrid(np.linspace(bx0,bx1,260),np.linspace(ya,ya+prof,90),indexing='ij'); v=np.stack([A.ravel(),B.ravel(),surf(A,B).ravel()],1); J=np.arange(A.size).reshape(A.shape)
mesh('neige',v,np.stack([J[:-1,:-1],J[1:,:-1],J[1:,1:],J[:-1,1:]],-1).reshape(-1,4),cBloc,mNeige,True)
# épinettes
mAig=simple('aiguilles',(.012,.03,.018),0,.8); sap=[]
for k in range(4):
    vv=[];ff=[];mi=[]; h=1.; nb=9
    for e in range(nb):
        z=.12+e/nb*.86; r=.23*(1-e/nb)**.85+.02; m=14; i0=len(vv); vv.append((0,0,z+.16)); 
        for q in range(m): 
            an=q/m*6.283+e; rk=r*(1. if q%2 else .55)*rng.uniform(.8,1.15); vv.append((rk*math.cos(an),rk*math.sin(an),z-.05*(1 if q%2 else 0)))
        for q in range(m): ff.append((i0,i0+1+q,i0+1+(q+1)%m)); mi.append(1 if rng.random()<.42 else 0)
    o=mesh(f'sapin{k}',vv,ff,cBloc,mAig); o.data.materials.append(mNeige); o.data.polygons.foreach_set('material_index',mi); sap.append(o.data); bpy.data.objects.remove(o)
for i in range(1500):
    x=rng.uniform(bx0+.3,bx1-.3); y=ya+.35+rng.random()**1.2*(prof-.6)
    if fbm(np.array(x*.12),np.array(y*.12),np.array(8.),3)<-.12: continue
    o=link(bpy.data.objects.new('sapin',sap[i%4]),cBloc); h=rng.uniform(.8,2.3); o.scale=(h*.8,h*.8,h); o.location=(x,y,float(surf(np.array(x),np.array(y)))-.03); o.rotation_euler=(0,0,rng.uniform(0,6))
# cristaux au bout du trou
x=N('cristal'); lw=x.a('LayerWeight'); x.set(lw,0,.35); ob=x.a('ObjectInfo').outputs['Random']
mCri=x.p(Base_Color=tuple(.03+.75*c for c in AC),Roughness=.05,Transmission=.85,IOR=1.55,Emission_Color=x.mix(ob,AC,AC2),Emission_Strength=x.M('MULTIPLY_ADD',lw.outputs[1],.32,.02))
vv=[];m=6
for z,r in((0,.16),(.72,.17),(1.,.0)):
    for q in range(m): vv.append((r*math.cos(q/m*6.283),r*math.sin(q/m*6.283),z+(.05*math.sin(q*2.1) if z==.72 else 0)))
ff=[(a*m+q,a*m+(q+1)%m,(a+1)*m+(q+1)%m,(a+1)*m+q) for a in(0,1) for q in range(m)]
o=mesh('cristal',vv,ff,cTrou,mCri); mc=o.data; bpy.data.objects.remove(o)
e1=D; e2=V((0,-1,0)); e3=D.cross(e2).normalized()
for i in range(230):
    an=rng.uniform(0,6.283); r=.17+2.6*rng.random()**2.2; q=T+(e1*math.cos(an)+e3*math.sin(an))*r
    if (q-P).dot(D)<C['L']-.05 and abs((q-P).dot(e3))<RT+.11: continue
    o=link(bpy.data.objects.new('cristal',mc),cTrou); L_=rng.uniform(.05,.2)*(1+r*.55); o.scale=(L_*.8,L_*.8,L_)
    dr=(e2*rng.uniform(.5,1.2)+(q-T).normalized()*rng.uniform(-.1,.9)+e3*rng.normal()*.3); o.location=q-e2*(-.0)-e2*.02; o.rotation_euler=dr.to_track_quat('Z','Y').to_euler()

# ---------------------------------------------------------------- trou, train de tiges, couronne ou marteau
Q=D.to_track_quat('-Z','Y')   # repère du trou : -Z = sens du forage, origine au fond (T)
rac=link(bpy.data.objects.new('trou',None),cTrou); rac.location=T; rac.rotation_mode='QUATERNION'; rac.rotation_quaternion=Q
spin=link(bpy.data.objects.new('train',None),cTrou); spin.parent=rac
def sous(o,p): o.parent=p; return o
def revol(nom,pr,mat,c=cTrou,n=48,a0=0,a1=2*math.pi):
    ferme=abs(a1-a0-2*math.pi)<1e-6; k=n if ferme else n+1; an=[a0+(a1-a0)*i/n for i in range(k)]; vv=[(r*math.cos(t),r*math.sin(t),z) for r,z in pr for t in an]; m=len(pr); ff=[]
    for i in range(m-1):
        for j in range(n): ff.append((i*k+j,i*k+(j+1)%k,(i+1)*k+(j+1)%k,(i+1)*k+j))
    o=mesh(nom,vv,ff,c,mat,True); bpy.context.view_layer.objects.active=o; o.select_set(True); bpy.ops.object.shade_auto_smooth(angle=.6) if False else None; return o
Ltot=C['L']-C['s0']
# paroi du trou (demi-cylindre derrière le plan) : côté caché = -e2, soit loin de la caméra
loc=lambda v: Q.inverted()@v
fond=loc(V((0,1,0))); af=math.atan2(fond.y,fond.x)
xm=N('paroi_trou'); pos=xm.a('NewGeometry').outputs['Position']; mPar=xm.p(Base_Color=xm.ramp(xm.noise(pos,9,6),(.3,(.02,.02,.024)),(.7,(.10,.095,.09))),Roughness=.25,Normal=xm.bump(xm.noise(pos,30,6),.7,.01))
sous(revol('trou_paroi',[(RT,.0),(RT,C['L'])] if False else [(RT,z) for z in np.linspace(-.02,C['L'],200)],mPar,n=24,a0=af-math.pi/2,a1=af+math.pi/2),rac)
o=mesh('fond_trou',[(RT*1.02*math.cos(af-math.pi/2+math.pi*i/24),RT*1.02*math.sin(af-math.pi/2+math.pi*i/24),-.019) for i in range(25)],[(0,i,i+1) for i in range(1,24)],cTrou,mPar); sous(o,rac)
rt=.035 if not ITH else .0445
if ITH: mT=N('tige_ith'); o_=mT.a('TexCoord').outputs['Object']; u=mT.ramp(mT.noise(o_,11,9,.72),(.47,0.),(.6,1.)); mT=mT.p(Base_Color=mT.mix(u,(.78,.42,.015),(.13,.075,.05)),Metallic=mT.M('MULTIPLY',u,.7),Roughness=.42,Coat=.3)
else: mT=acier_use('tige_dd',(.42,.40,.38),1.,.32,.55)
mJ=simple('joint',(.62,.61,.6),1.,.22)
bas=1.75 if ITH else 2.6; pas=1.83 if ITH else 3.; z=bas
while z<Ltot:
    h=min(z+pas,Ltot); sous(revol('tige',[(rt,z+.05),(rt,h-.05)],mT,n=40),spin)
    if h>z+.2: sous(revol('joint',[(rt,z-.05),(rt*1.012,z-.045),(rt*1.012,z-.004),(rt*.93,z-.002),(rt*.93,z+.002),(rt*1.012,z+.004),(rt*1.012,z+.045),(rt,z+.05)],mJ,n=40),spin)
    for q in range(3): # méplats et rayures brillantes : la rotation se voit
        a=q*2.09+z; b=mesh('trait',[(rt*1.004*math.cos(a+da),rt*1.004*math.sin(a+da),zz) for zz in(z+.12,z+.42) for da in(-.16,-.08,0,.08,.16)],[(i,i+1,i+6,i+5) for i in range(4)],cTrou,mJ,True); sous(b,spin)
    z=h
if ITH:
    os_=charge('train-forage-ith',cTrou); mrt=[o for o in os_ if o['piece']=='p0013']; bit=[o for o in os_ if o['piece']=='p0049']
    for o in os_:
        if o not in mrt and o not in bit: bpy.data.objects.remove(o)
    for m in bpy.data.materials:
        if '~' in m.name and not m.get('ok'): habille(m)
    bpy.context.view_layer.update()
    for nom,l,zb in(('bit',bit,0.),('marteau',mrt,.30)):
        o=reunit(l,nom); a=tableau(o); lo,hi=a.min(0),a.max(0); c_=V(((lo[0]+hi[0])/2,(lo[1]+hi[1])/2,lo[2])); M=o.matrix_world.copy(); o.data.transform(Matrix.Translation(-c_)@M); o.matrix_world=Matrix(); o.location=(0,0,zb); sous(o,spin)
        aa=np.empty(len(o.data.vertices)*3); o.data.vertices.foreach_get('co',aa); aa=aa.reshape(-1,3); r_=np.hypot(aa[:,0],aa[:,1]); hz=hi[2]-lo[2]; print(nom,'haut',round(float(hz),3),'r bas',round(float(r_[aa[:,2]<hz*.25].max()),3),'r haut',round(float(r_[aa[:,2]>hz*.75].max()),3),flush=True)
        if nom=='bit' and r_[aa[:,2]<hz*.25].max()<r_[aa[:,2]>hz*.75].max(): o.data.transform(Matrix.Rotation(math.pi,4,'X')); o.data.transform(Matrix.Translation((0,0,hz)))
    sous(revol('raccord',[(rt,1.28),(.049,1.30),(.049,1.5),(rt,1.56),(rt,1.8)],mJ,n=40),spin)
else:
    ro,ri=.0379,.0238; mCou=N('matrice'); o_=mCou.a('TexCoord').outputs['Object']; vo=mCou.a('TexVoronoi'); mCou.set(vo,'Vector',o_); mCou.set(vo,'Scale',420); dia=mCou.ramp(vo.outputs[0],(.12,1.),(.2,0.))
    mCou=mCou.p(Base_Color=mCou.mix(dia,(.62,.34,.13),(1.,1.,1.)),Metallic=mCou.M('SUBTRACT',1.,dia),Roughness=mCou.mix(dia,(.34,)*3,(.03,)*3),Emission_Color=(1,.95,.85),Emission_Strength=mCou.M('MULTIPLY',dia,.7),Normal=mCou.bump(dia,.6,.0015))
    ns=10
    for i in range(ns): # segments imprégnés de diamants séparés par des passages d'eau
        a0=i/ns*6.283; a1=a0+6.283/ns*.80; sous(revol('segment',[(ri,.016),(ri,.001),(ri+.002,0),(ro-.002,0),(ro,.001),(ro,.016)],mCou,n=8,a0=a0,a1=a1),spin)
        for a in(a0,a1): sous(mesh('flanc',[(r*math.cos(a),r*math.sin(a),zz) for r,zz in((ri,.0005),(ro,.0005),(ro,.016),(ri,.016))],[(0,1,2,3)],cTrou,mCou),spin)
    sous(revol('corps',[(ri,.016),(ro,.016),(ro,.05),(ro-.0015,.052),(ro-.0015,.11),(ri,.11)],acier_use('corps',(.62,.6,.57),1.,.24,.1)),spin)
    # tube carottier vu aux rayons X, carotte de granite et d'or
    x=N('rayonx'); lw=x.a('LayerWeight'); x.set(lw,0,.22); em=x.a('Emission'); em.inputs[0].default_value=(*[.4+.6*c for c in AC],1); em.inputs[1].default_value=1.1; tr=x.a('BsdfTransparent'); mx=x.a('MixShader'); x.set(mx,0,x.M('MULTIPLY',lw.outputs[1],.55)); x.l.new(tr.outputs[0],mx.inputs[1]); x.l.new(em.outputs[0],mx.inputs[2]); x.l.new(mx.outputs[0],x.o.inputs[0])
    sous(revol('carottier',[(rt,.11),(rt,2.55)],x.m,n=40),spin)
    x=N('carotte'); o_=x.a('TexCoord').outputs['Object']; vo=x.a('TexVoronoi'); x.set(vo,'Vector',o_); x.set(vo,'Scale',130); w=x.noise(o_,7,7,.6); fl=x.ramp(x.M('ABSOLUTE',x.M('SUBTRACT',w,.5)),(0.,1.),(.03,0.))
    b_=x.mix(.8,(.5,.49,.47),x.ramp(vo.outputs[1],(0.,.12),(.5,.7),(1.,1.5)),'MULTIPLY'); x.p(Base_Color=x.mix(fl,b_,tuple(.4+.6*c for c in AC)),Roughness=.18,Emission_Color=AC,Emission_Strength=x.M('MULTIPLY',fl,5.))
    car=sous(revol('carotte',[(0,2.45),(.0205,2.448)]+[(.0205,z) for z in np.linspace(2.44,.0,60)],x.m,n=40),rac)
# déblais (ITH) ou eau (DD) qui remontent
mDeb=mRoche if ITH else simple('goutte',(.75,.88,1.),0,.03,Transmission=1.,IOR=1.33)
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=1); bi=bpy.context.object; bm=bi.data; bpy.data.objects.remove(bi); ba=np.empty(len(bm.vertices)*3); bm.vertices.foreach_get('co',ba); ba=ba.reshape(-1,3); bf=np.array([p.vertices[:] for p in bm.polygons])
vv=[];ff=[];n=0
for i in range(2600 if ITH else 2200):
    a=af+math.pi+rng.uniform(-1.9,1.9); r=rng.uniform(rt+.012,RT*.97); z=rng.random()*20 if i%3 else rng.random()*3; t=(.0022+.007*rng.random()**2.5) if ITH else (.0015+.0045*rng.random()**2)
    vv.append(ba*(t*(rng.uniform(.6,1.3,3) if ITH else np.array([1,1,1.7])))+[r*math.cos(a),r*math.sin(a),z]); ff.append(bf+n); n+=len(ba)
deb=mesh('deblais',np.concatenate(vv),np.concatenate(ff),cTrou,mDeb,not ITH); sous(deb,rac)
# étincelles : gerbes qui s'ouvrent au fond du trou, en boucle
mE=emis('etincelle',tuple(.35+.65*c for c in AC2),22); gerbes=[]
for g in range(4):
    vv=[];ff=[];n=0
    for i in range(150):
        a=af+math.pi+rng.uniform(-1.6,1.6); el=rng.uniform(-.1,.9); d=np.array([math.cos(a)*math.cos(el),math.sin(a)*math.cos(el),math.sin(el)*.8+.1]); q=d*rng.uniform(.25,1.); t=rng.uniform(.0009,.0022); vv.append(ba*t+q*.42); ff.append(bf+n); n+=len(ba)
    o=mesh(f'gerbe{g}',np.concatenate(vv),np.concatenate(ff),cTrou,mE); sous(o,rac); o.location=(0,0,.012); gerbes.append(o)

bpy.ops.mesh.primitive_cube_add(size=1,location=((xa+xb)/2,(y0+y1)/2,H/2)); br=bpy.context.object; br.name='brume'; br.scale=(xb-xa-.6,y1-y0+1,H+.6); [c_.objects.unlink(br) for c_ in list(br.users_collection)]; link(br,cAcc)
x=N('brume'); x.n.remove(x.b); vs_=x.a('VolumeScatter'); vs_.inputs['Color'].default_value=(.8,.86,1,1); vs_.inputs['Density'].default_value=.0065; vs_.inputs['Anisotropy'].default_value=.35; x.l.new(vs_.outputs[0],x.o.inputs['Volume']); br.data.materials.append(x.m); br.display_type='BOUNDS'
# ---------------------------------------------------------------- vide noir (assemblage)
x=N('miroir'); pos=x.a('NewGeometry').outputs['Position']; mMir=x.p(Base_Color=(.008,.009,.011),Roughness=x.ramp(x.noise(pos,.7,6),(.35,.04),(.7,.34)),Specular=.7,Normal=x.bump(x.noise(pos,5,6),.08,.02))
o=mesh('sol_vide',[(-60,-60,-.004),(60,-60,-.004),(60,60,-.004),(-60,60,-.004)],[(0,1,2,3)],cVide,mMir)
bpy.ops.mesh.primitive_torus_add(major_radius=1,minor_radius=.006,major_segments=200,minor_segments=8); an_=bpy.context.object; am=an_.data; bpy.data.objects.remove(an_); am.materials.append(emis('anneau',AC,7)); anneaux=[]
for i in range(3): o=link(bpy.data.objects.new(f'anneau{i}',am),cVide); o.location=(CM.x,CM.y,.03); anneaux.append(o)
# poussière en suspension
vv=[];ff=[];n=0
for i in range(2600): 
    q=np.array([rng.uniform(xa,xb),rng.uniform(y0,y1),rng.uniform(.1,H-.4)]); vv.append(ba[:12]*rng.uniform(.0008,.0026)+q); ff.append(bf+n); n+=len(ba)
mPou=emis('poussiere',(.9,.85,.75),.55); pou=mesh('poussiere',np.concatenate(vv),np.concatenate(ff),cAcc,mPou)

# ---------------------------------------------------------------- animation
def cle(o,ch,f,v,interp='LINEAR',idx=-1):
    setattr(o,ch,v) if idx<0 else None; o.keyframe_insert(ch,frame=f)
def courbes(o):
    ad=o.animation_data
    if not ad or not ad.action: return []
    try: return list(ad.action.fcurves)
    except AttributeError: return [fc for ly in ad.action.layers for st in ly.strips for cb in st.channelbags for fc in cb.fcurves]
def interp(o,t,ease=None):
    for fc in courbes(o):
        for k in fc.keyframe_points:
            k.interpolation=t
            if ease: k.easing=ease
f0,f1=PLANS['B']; mode=C['mode']
zmax=float(allc[:,2].max())
for i,(o,c,t) in enumerate(grappes):
    u=rng.random(); d=(c-CM); xn=(c.x-XMIN)/(XMAX-XMIN+1e-6)
    ordre={'cyclone':.25*u+.75*min(1,c.z/zmax),'pluie':.35*u+.65*min(1,c.z/zmax),'murs':.5*u+.5*min(1,abs(d.x)/4),'onde':.2*u+.8*xn}[mode]
    fin=f0+34+int(ordre*92)+int(rng.integers(0,6)); deb_=fin-int(26+14*rng.random())
    if mode=='cyclone':
        an=rng.uniform(1.8,3.6); ray=rng.uniform(1.7,2.9); hh=c.z*.9+rng.uniform(.2,2.6)
        pts=[]
        for k in range(6):
            e=k/5; q=e*e*(3-2*e); a=an*(1-q); r=1+(ray-1)*(1-q); h2=V((d.x,d.y,0)); h2.rotate(Euler((0,0,a))); pts.append((h2.x*r+CM.x+(1-q)*.6*math.cos(a+i),h2.y*r+CM.y+(1-q)*.9*math.sin(a+i),c.z+(hh-c.z)*(1-q)))
    else:
        if mode=='pluie': st=c+V((rng.normal()*.5,rng.normal()*.5,3.2+3.8*rng.random()))
        elif mode=='murs': st=c+V((rng.normal()*.9,(1 if d.y>0 else -1)*rng.uniform(1.6,4.2),rng.uniform(-.1,2.0)))
        else: st=c+V((-C['sens']*rng.uniform(1.,3.),rng.normal()*1.4,rng.uniform(.3,3.0)))
        pts=[tuple(st+(c-st)*q) for q in(0,0,.55,.9,1.,1.)]
    rot0=Euler(rng.normal(0,1.1,3))
    o.location=c; o.rotation_euler=(0,0,0)
    der=[rng.normal()*.12,rng.normal()*.12,rng.normal()*.12]
    o.keyframe_insert('location',frame=1); o.keyframe_insert('rotation_euler',frame=1); o.keyframe_insert('location',frame=f0-1); o.keyframe_insert('rotation_euler',frame=f0-1)
    p0=pts[0]; o.location=(p0[0]+der[0],p0[1]+der[1],p0[2]+der[2]); o.rotation_euler=[r*1.35 for r in rot0]; o.keyframe_insert('location',frame=f0); o.keyframe_insert('rotation_euler',frame=f0)
    for k,p in enumerate(pts):
        if mode!='cyclone' and k in(0,5): continue
        e=k/5; o.location=p; fr=deb_+(fin-deb_)*(k/5 if mode=='cyclone' else (0,0,.42,.75,1.,1.)[k]); o.keyframe_insert('location',frame=fr)
    if mode!='cyclone': o.location=pts[0]; o.keyframe_insert('location',frame=deb_)
    o.rotation_euler=rot0; o.keyframe_insert('rotation_euler',frame=deb_); o.rotation_euler=(0,0,0); o.keyframe_insert('rotation_euler',frame=fin-1)
    for fc in courbes(o):
        for k in fc.keyframe_points: k.interpolation='BEZIER' if k.co[0]>=f0 else 'CONSTANT'; k.handle_left_type=k.handle_right_type='AUTO_CLAMPED'
# train de tiges : rotation, puis avance dans le minerai
tours=2.2 if ITH else 5.
def rz(o,f,a): o.rotation_euler=(0,0,a); o.keyframe_insert('rotation_euler',frame=f)
rz(spin,241,0); rz(spin,720,tours*2*math.pi*20); interp(spin,'LINEAR')
av_=.12
for f,z in((241,av_),(385,av_),(540,-.014),(720,-.014)): spin.location=(0,0,z); spin.keyframe_insert('location',frame=f)
interp(spin,'LINEAR')
if ITH: # frappe du marteau : le taillant recule et frappe
    b=bpy.data.objects['bit']
    for f in range(480,560): b.location=(0,0,(.010 if f%3 else 0)); b.keyframe_insert('location',frame=f)
for f,z in((385,0),(552,9. if ITH else 6.)): deb.location=(0,0,z-6); deb.keyframe_insert('location',frame=f)
interp(deb,'LINEAR')
for g,o in enumerate(gerbes):
    for c0 in range(486+g*4,556,16):
        for f,e in((c0,.02),(c0+13,1.),(c0+15,1.02),(c0+15.5,.001)): o.scale=(e,)*3; o.keyframe_insert('scale',frame=f)
        o.rotation_euler=(0,0,rng.uniform(-.4,.4)); o.keyframe_insert('rotation_euler',frame=c0)
    interp(o,'LINEAR')
    o.scale=(.001,)*3; o.keyframe_insert('scale',frame=1)
nt=mCoupe.node_tree; t_=nt.nodes['temps'].outputs[0]; w_=nt.nodes['onde'].outputs[0]; l_=nt.nodes['lueur'].outputs[0]
for s_,f,v in((t_,385,0.),(t_,720,2*math.pi*(335/24)*(4 if ITH else 2)/2),(w_,440,0.),(w_,500,1. if ITH else .35),(w_,560,1.),(w_,640,.5),(l_,385,.8),(l_,490,.8),(l_,520,.30),(l_,552,.34),(l_,553,1.),(l_,590,1.3),(l_,720,2.6)): s_.default_value=v; s_.keyframe_insert('default_value',frame=f)
for i,o in enumerate(anneaux):
    a=222+i*5
    for f,r in((f0,.001),(a,.001),(a+18,9+i*3)): o.scale=(r,r,1); o.keyframe_insert('scale',frame=f)
pou.location=(0,0,0); pou.keyframe_insert('location',frame=241); pou.location=(.5,-.25,.1); pou.keyframe_insert('location',frame=384); interp(pou,'LINEAR')
# visibilité par plan
def visible(col,plans,filtre=lambda n:True):
    for o in col.objects:
        if not filtre(o.name): continue
        for n,(a,b) in PLANS.items(): o.hide_render=n not in plans; o.keyframe_insert('hide_render',frame=a)
        for fc in courbes(o):
            if fc.data_path=='hide_render':
                for k in fc.keyframe_points: k.interpolation='CONSTANT'
AVANT=lambda n: any(q in n for q in('_av','boulon_av'))
visible(cG,('C1','C2','D','E'),lambda n:not AVANT(n)); visible(cG,('C1','C2'),lambda n:AVANT(n) and n!='sol_av'); visible(cG,('C1','C2','D','E'),lambda n:n=='sol_av')
visible(cPl,('C1','C2','D','E')); visible(cAcc,('C1','C2','D','E'),lambda n:n not in('poussiere','brume')); visible(cAcc,('C1','C2'),lambda n:n in('poussiere','brume'))
visible(cVide,('A1','A2','B')); visible(cBloc,('D','E')); visible(cTrou,('C1','C2','D','E'),lambda n:not n.startswith(('cristal','gerbe','deblais'))); visible(cTrou,('D','E'),lambda n:n.startswith(('cristal','gerbe','deblais')))

# ---------------------------------------------------------------- lumières
def aire(nom,p,vers,sx,sy,e,c,plans,par=None,etal=None):
    l=bpy.data.lights.new(nom,'AREA'); l.shape='RECTANGLE'; l.size=sx; l.size_y=sy; l.color=c; o=link(bpy.data.objects.new(nom,l),cLum); o.location=p; o.rotation_euler=(V(vers)-V(p)).to_track_quat('-Z','Y').to_euler(); l.energy=e
    if etal: l.spread=etal
    o.visible_camera=False
    for n,(a,b) in PLANS.items(): o.hide_render=n not in plans; o.keyframe_insert('hide_render',frame=a)
    interp(o,'CONSTANT'); return o
froid,chaud=(.72,.84,1.),(1.,.72,.42)
def energie(o,ks):
    for f,e in ks: o.data.energy=e; o.data.keyframe_insert('energy',frame=f)
# A : barre lumineuse qui balaie les pièces
for k,pl_ in enumerate(('A1','A2')):
    tg,d0,d1,fo=C['macro'][k]; tg=V(tg); a,b=PLANS[pl_]; lat=(V(d1)-V(d0)).normalized()
    o=aire('barre'+pl_,tg,tg,.07,2.4,34,(1,1,1),(pl_,)); 
    for f,q in((a,-1.9),(b,1.7)): o.location=tg+lat*q+V((0,-.55,1.05)); o.rotation_euler=(tg-o.location).to_track_quat('-Z','Y').to_euler(); o.keyframe_insert('location',frame=f); o.keyframe_insert('rotation_euler',frame=f)
    interp(o,'LINEAR'); hr=[fc for fc in courbes(o) if fc.data_path=='hide_render']
    aire('lisere'+pl_,tg+V((1.2*(1 if k else -1),1.5,1.7)),tg,.5,.5,60,AC,(pl_,)); aire('fond'+pl_,tg+V((0,-2.6,2.2)),tg,2.5,1.,2.2,froid,(pl_,))
# B : cercle de lumière au-dessus, contre-jours de couleur
o=aire('plafond',CM+V((0,0,5.5)),CM,8,4,900,froid,('B',)); energie(o,((f0,420),(f0+90,1500),(236,2200),(240,8000)))
o=aire('contre1',CM+V((-6,5,3)),CM,.6,4,620,AC,('B',)); o=aire('contre2',CM+V((6.5,4.5,2)),CM,.6,4,600,AC2,('B',)); aire('face',CM+V((1,-7,3)),CM,5,1.5,850,(1,.95,.9),('B',))
# C : la galerie s'allume d'un coup, projecteurs DEL en rafale
for i,p in enumerate(ampoules):
    l=bpy.data.lights.new('pt','POINT'); l.color=(1,.62,.3); l.shadow_soft_size=.06; o=link(bpy.data.objects.new(f'pt{i}',l),cLum); o.location=V(p)+V((0,-.08,0)); t0=241+4*i; energie(o,((240,0),(t0,0),(t0+1,85),(t0+3,20),(t0+5,60)))
    interp(l,'CONSTANT')
s_=C['sens']
o=aire('del1',(P.x-s_*4.8,y0+.7,H-1.1),(P.x-s_*.6,ya+.3,1.),.9,.5,600,(.86,.93,1.),('C1','C2')); energie(o,((240,0),(248,0),(249,900),(252,200),(254,560))); interp(o.data,'CONSTANT')
o=aire('del2',(P.x+s_*1.9 if ITH else P.x+s_*.2,y0+.8,H-1.3),(P.x-s_*1.2,ya,.9),.7,.4,520,(.9,.95,1.),('C1','C2')); energie(o,((240,0),(260,0),(261,520),(263,120),(265,340))); interp(o.data,'CONSTANT')
o=aire('del3',(CM.x-s_*max(3.2,(XMAX-XMIN)*.62),y0+1.3,H-1.2),(CM.x-s_*1.2,ya-.4,.9),.8,.5,420,(.9,.95,1.),('C1','C2')); energie(o,((240,0),(270,0),(271,560),(273,160),(275,420))); interp(o.data,'CONSTANT')
aire('contreC',(P.x-s_*2.,y1-1.,H-.9),(P.x-s_*1.,ya,.8),2.4,.4,330,AC,('C1','C2')); aire('fondC',((xa+xb)/2,ya,H-.5),((xa+xb)/2,ya,0),(xb-xa)*.8,1.5,130,froid,('C1','C2','D','E'))
# la galerie vue de l'extérieur
aire('vitrine',(P.x-s_*2.5,ya-4.5,4.4),(P.x-s_*2.,ya+1,.8),5,.8,620,(1,.93,.84),('D','E'))
# E : lune rasante, aurore, balayage de la coupe
aire('lune',(xc-30,ya-26,34),(xc,ya,-6),16,16,42000,(.55,.70,1.),('E',)); aire('auroreL',(xc+18,ya+4,44),(xc,ya+6,ZS),40,10,24000,C['aurore'][0],('E',))
o=aire('rasante',(xc,ya-3.5,-30),(xc,ya,-10),40,1.2,9000,AC,('E',))
for f,z in((553,-36),(720,16)): o.location=(xc,ya-4.5,z); o.keyframe_insert('location',frame=f)

# ---------------------------------------------------------------- monde : aurore boréale et étoiles
w=bpy.data.worlds.new('ciel'); sc.world=w; w.use_nodes=True; x=N.__new__(N); x.t=w.node_tree; x.n=x.t.nodes; x.l=x.t.links
bg=next(n for n in x.n if n.type=='BACKGROUND'); g=x.a('TexCoord').outputs['Generated']; sp=x.a('SeparateXYZ'); x.set(sp,0,g); z=sp.outputs[2]
tw=x.a('Value'); tw.name='taurore'; mp_=x.a('Mapping'); x.set(mp_,0,g); mp_.inputs['Scale'].default_value=(3.2,3.2,.12); cz_=x.a('CombineXYZ'); x.set(cz_,0,tw.outputs[0]); x.set(cz_,1,x.M('MULTIPLY',tw.outputs[0],.4)); x.set(mp_,1,cz_.outputs[0])
rd=x.noise(mp_.outputs[0],2.2,4,.55); rid=x.M('POWER',x.ramp(x.M('ABSOLUTE',x.M('SUBTRACT',rd,.5)),(0.,1.),(.16,0.)),1.5); fin_=x.noise(mp_.outputs[0],26,3); rid=x.M('MULTIPLY',rid,x.M('MULTIPLY_ADD',fin_,1.1,.35))
zz_=x.M('ADD',z,.3); env=x.ramp(zz_,(.10,0.),(.21,1.),(.42,.75),(.8,0.)); au=x.mix(x.ramp(zz_,(.22,0.),(.46,1.)),C['aurore'][0],C['aurore'][1])
vs=x.a('TexVoronoi'); x.set(vs,0,g); x.set(vs,'Scale',190); et=x.M('MULTIPLY',x.ramp(vs.outputs[0],(.0,1.),(.055,0.)),x.M('MULTIPLY',x.ramp(zz_,(.1,0.),(.3,1.)),2.2))
c_=x.mix(1.,x.mix(x.M('MINIMUM',x.M('MULTIPLY',rid,env),1.),(0,0,0),au),x.mix(et,(.0008,.0012,.0025),(1,1,1)),'ADD'); x.set(bg,0,c_); st_=bg.inputs[1]
for f,v in((1,.0),(240,.0),(241,.0),(384,.0),(385,0.),(552,0.),(553,1.),(720,1.)): st_.default_value=v; st_.keyframe_insert('default_value',frame=f)
interp(w.node_tree,'CONSTANT')
for f,v in((553,0.),(720,.42)): tw.outputs[0].default_value=v; tw.outputs[0].keyframe_insert('default_value',frame=f)

# ---------------------------------------------------------------- caméras : une par plan, une clé par image
def ease(t): t=min(1,max(0,t)); return t*t*(3-2*t)
def cam(nom,fn,dof=None):
    cd=bpy.data.cameras.new(nom); cd.sensor_width=36; cd.clip_start=.02; cd.clip_end=600; o=link(bpy.data.objects.new(nom,cd),cCam); o.rotation_mode='QUATERNION'; a,b=PLANS[nom]; pq=None
    for f in range(a-1,b+2):
        pos,vis_,foc,roul=fn((f-a)/(b-a),f); q=(vis_-pos).to_track_quat('-Z','Y')@Quaternion((0,0,1),roul)
        if pq and pq.dot(q)<0: q=-q
        pq=q; o.location=pos; o.rotation_quaternion=q; o.keyframe_insert('location',frame=f); o.keyframe_insert('rotation_quaternion',frame=f)
        cd.lens=foc; cd.keyframe_insert('lens',frame=f)
        if dof: cd.dof.focus_distance=max(.05,dof(pos,vis_,f)); cd.dof.keyframe_insert('focus_distance',frame=f)
    if dof: cd.dof.use_dof=True
    m=sc.timeline_markers.new(nom,frame=a); m.camera=o
    return o
def secousse(f,f_,a,dur): 
    k=max(0,1-(f-f_)/dur) if f>=f_ else 0; return V((math.sin(f*2.9),math.cos(f*3.7),math.sin(f*4.3+1)))*a*k*k
for k,n in enumerate(('A1','A2')):
    tg,d0,d1,fo=C['macro'][k]; tg,d0,d1=V(tg),V(d0),V(d1)
    c=cam(n,lambda t,f,tg=tg,d0=d0,d1=d1,fo=fo:(tg+d0.lerp(d1,t),tg+(d1-d0)*.12*(t-.5),fo,.05*(t-.5)),lambda p,q,f:(q-p).length*.93); c.data.dof.aperture_fstop=1.6
bbl=np.array([[*(o.matrix_world.translation)] for o,_,_ in grappes]); CB=V((bbl.min(0)+bbl.max(0))/2); CB.z=bbl[:,2].max()*.42; dg=float(np.hypot(*(bbl.max(0)-bbl.min(0))[:2])); ray=dg*.56+3.1
def fB(t,f):
    a=math.radians(-150*(1 if C['sens']>0 else -1)*(1-ease(t*.92+.04))-62 if C['sens']>0 else 150*(1-ease(t*.92+.04))-118); e=ease(t); r=ray*(1.10-.16*e)
    return CB+V((r*math.cos(a),r*math.sin(a),0))+V((0,0,-CB.z+.5+1.7*math.sin(math.pi*min(1,t*1.05))))+secousse(f,238,.03,10), CB+V((0,0,.25-.15*e)),25+3*e,-.12*(1-e)
cam('B',fB)
def fC(q):
    v_,a_,b_,fo=[V(z) if hasattr(z,'__len__') else z for z in C[q]]
    def g(t,f):
        e=t+.0*t; m=(a_+b_)/2+V((0,-.35,.1)); p=a_*(1-e)**2+m*2*e*(1-e)+b_*e*e; return p+secousse(f,241,.05,12),v_,fo,0
    return g
c=cam('C1',fC('c1'),lambda p,q,f:(q-p).length); c.data.dof.aperture_fstop=3.5
c=cam('C2',fC('c2'),lambda p,q,f:(q-p).length); c.data.dof.aperture_fstop=2.8
# D : plongée le long des tiges jusqu'au fond du trou
prs=e3 if e3.z>.2 or abs(D.z)>.9 else -e3   # côté d'où regarde la caméra
sD=lambda t: (0. if t<.10 else (((t-.10)/.72) if t<.82 else 1.))
def fD(t,f):
    k=sD(t); k=k**2.1*(3.1-2.1*k) if k<1 else 1.; k=min(1,k); s0=C['s0'] if not ITH else max(C['s0'],-.2); sx=s0+(C['L']-s0-(.10 if not ITH else .16))*k
    q=P+D*sx; dist=1.25+(1.9*math.sin(math.pi*min(1,k))**1.2) if k<1 else 1.25; fin_d=.52 if not ITH else .95; z_=ease((t-.70)/.30); dist=dist*(1-z_)+fin_d*z_
    arr=-D*(.55*(1-k)+.55*math.sin(math.pi*k)) ; off=V((0,-1,0))*dist+prs*(.30*dist)+arr
    fr=.007*(ease((f-480)/40)) ; tr=V((math.sin(f*2.1),0,math.cos(f*2.7)))*fr*(1. if ITH else .45)
    return q+off+tr*.6, q+D*(.9*math.sin(math.pi*k))+tr*.3, 30+14*z_, .28*math.sin(math.pi*k)
c=cam('D',fD,lambda p,q,f:(q-p).length if f>470 else 6.); c.data.dof.aperture_fstop=5.6
# lumières qui accompagnent la plongée
for nom,dec,sx_,e,col in(('cleD',V((-.75,.75,.25)),.5,62,(1,.96,.9)),('liseD',V((1.0,-.6,.3)),.25,40,AC),('largeD',V((0,1.6,1.2)),2.2,170,(.8,.88,1.))):
    o=aire(nom,(0,0,0),(0,0,-1),sx_,sx_*2.2,e,col,('D',)); energie(o,((385,e*.18),(405,e*.22),(425,e),(480,e),(515,e*.27),(552,e*.24))); o.parent=c; o.location=dec; o.rotation_euler=(V((0,0,-1.25))-dec).to_track_quat('-Z','Y').to_euler()
# E : recul jusqu'au bloc entier sous l'aurore
vE0=P+D*(-1.2)+V((0,0,.1)); fin_c=V((xc,ya,-1.5)); 
def fE(t,f):
    k=ease(min(1,t/.80)); k=k**1.5; r=4.2*(72/4.2)**k*(1+.05*t); az=math.radians(-90+(-34*(1-ease(t))+7)*C['sens']); el=math.radians(5+5*math.sin(math.pi*k)+7*k); v_=vE0.lerp(fin_c,ease(k)**1.0)
    return v_+V((math.cos(az)*math.cos(el),math.sin(az)*math.cos(el),math.sin(el)))*r, v_, 30, 0
cam('E',fE)

# ---------------------------------------------------------------- rendu
r=sc.render; r.engine='CYCLES'; r.resolution_x,r.resolution_y=1920,1080; r.use_motion_blur=True; r.motion_blur_shutter=.45; r.film_transparent=False
cy=sc.cycles; cy.device='GPU'; cy.samples=72; cy.use_adaptive_sampling=True; cy.adaptive_threshold=.03; cy.use_denoising=True; cy.denoiser='OPTIX'; cy.volume_bounces=0; cy.max_bounces=6; cy.diffuse_bounces=2; cy.glossy_bounces=3; cy.transmission_bounces=4; cy.transparent_max_bounces=12; cy.sample_clamp_indirect=4.; cy.sample_clamp_direct=0.; cy.blur_glossy=.8; cy.caustics_reflective=False; cy.caustics_refractive=False; cy.use_light_tree=True
sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.view_settings.exposure=0
r.image_settings.file_format='JPEG'; r.image_settings.quality=95; r.use_persistent_data=True
# repères des libellés (position à l'écran calculée au rendu)
sc['id']=ID; sc['ancres']=json.dumps({'tete':[*(P+D*max(C['s0'],-1.2))]})
for o in [o for o in bpy.data.objects if not o.users_collection]: bpy.data.objects.remove(o)
for o in list(sc.collection.objects): sc.collection.objects.unlink(o)
bpy.ops.file.pack_all() if False else None
bpy.ops.wm.save_as_mainfile(filepath=f'{R}/films/{ID}.blend',compress=False)
print('FIN',len(bpy.data.objects),flush=True)
