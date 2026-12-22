# Import des modèles exportés : un .blend par équipement, et trois vues orthogonales cotées pour le repérage.
import bpy, sys, os, json, math
from mathutils import Vector
R=os.path.dirname(os.path.abspath(__file__))
for nom in sys.argv[sys.argv.index('--')+1:]:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene
    bpy.ops.import_scene.gltf(filepath=f'{R}/exp/{nom}.glb')
    info=json.load(open(f'{R}/exp/{nom}.json',encoding='utf-8'))
    refs={p['nom']:p for p in info['pieces']}
    # aplati : chaque maillage à la racine, nommé d'après sa pièce, y compris la direction d'éclatement
    col=bpy.data.collections.new(nom); sc.collection.children.link(col)
    for o in [o for o in bpy.data.objects if o.type=='MESH']:
        p=o
        while p and p.name.split('.')[0] not in refs: p=p.parent
        M=o.matrix_world.copy(); o.parent=None; o.matrix_world=M
        for c in list(o.users_collection): c.objects.unlink(o)
        col.objects.link(o)
        if p:
            r=refs[p.name.split('.')[0]]; o['ref']=r['ref']; o['piece']=r['nom']
            d=r['dir'] or [0,0,0]; o['dir']=[d[0],-d[2],d[1]]
    for o in [o for o in bpy.data.objects if o.type!='MESH']: bpy.data.objects.remove(o)
    bpy.context.view_layer.update()
    bpy.ops.wm.save_as_mainfile(filepath=f'{R}/blend/{nom}.blend',compress=True)
    lo=Vector((1e9,)*3); hi=-lo
    for o in col.objects:
        for c in o.bound_box:
            w=o.matrix_world@Vector(c); lo=Vector(map(min,lo,w)); hi=Vector(map(max,hi,w))
    print(nom,'min',[round(x,2) for x in lo],'max',[round(x,2) for x in hi],len(col.objects),flush=True)
    c=(lo+hi)/2; s=hi-lo
    cam=bpy.data.objects.new('c',bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera=cam
    cam.data.type='ORTHO'; cam.data.clip_end=200
    sc.render.engine='BLENDER_WORKBENCH'; sh=sc.display.shading; sh.color_type='MATERIAL'; sh.show_cavity=True; sh.light='STUDIO'
    sc.render.image_settings.file_format='JPEG'
    # grille d'un mètre
    m=bpy.data.materials.new('g'); m.diffuse_color=(0,0.6,1,1)
    vues={'cote':(Vector((0,-1,0)),0,2),'dessus':(Vector((0,0,1)),0,1),'face':(Vector((1,0,0)),1,2),'pers':(Vector((.75,-.8,.45)),0,2)}
    for k,(d,a,b) in vues.items():
        d=d.normalized(); cam.location=c+d*60; cam.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler() if k!='dessus' else (0,0,0)
        w=max(s[a],.1)*1.06; h=max(s[b],.1)*1.06
        if k=='pers': w=h=s.length*.95; h*=.66
        ech=max(w,h*1.5); cam.data.ortho_scale=ech
        sc.render.resolution_x=1200; sc.render.resolution_y=800
        g=[]
        if k!='pers':
            for ax,lo1,hi1 in ((a,lo[a],hi[a]),(b,lo[b],hi[b])):
                for i in range(math.ceil(lo1),math.floor(hi1)+1):
                    o=bpy.data.objects.new('t',bpy.data.curves.new('t','FONT')); o.data.body=str(i); o.data.size=ech*.022; o.data.materials.append(m)
                    p=c.copy(); p[ax]=i; ot=b if ax==a else a; p[ot]=c[ot]-(ech/1.5/2 if ot==b else ech/2)*.98; p+=d*50
                    o.location=p; o.rotation_euler=cam.rotation_euler; sc.collection.objects.link(o); g.append(o)
                    e=bpy.data.objects.new('l',bpy.data.meshes.new('l')); v=[p.copy(),p.copy()]; v[1][ot]+=ech*1.2
                    n=Vector((0,0,0)); n[ax]=ech*.0006
                    e.data.from_pydata([v[0]-n,v[1]-n,v[1]+n,v[0]+n],[],[(0,1,2,3)]); e.data.materials.append(m); sc.collection.objects.link(e); g.append(e)
        sc.render.filepath=f'{R}/vues/{nom}-{k}.jpg'; bpy.ops.render.render(write_still=True)
        for o in g: bpy.data.objects.remove(o)
print('FIN',flush=True)
