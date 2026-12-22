# Rendu d'images d'un film :  blender -b films/<id>.blend -P rendu.py -- <images> <dossier> [pourcentage] [échantillons]
#   images : « 1:48 », « 10,200,300 » ; une image déjà rendue est sautée.
import bpy,sys,os,time
a=sys.argv[sys.argv.index('--')+1:]; spec,out=a[0],a[1]; pc=int(a[2]) if len(a)>2 else 100
fr=[f for s in spec.split(',') for f in (range(int(s.split(':')[0]),int(s.split(':')[1])+1) if ':' in s else [int(s)])]
sc=bpy.context.scene; p=bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type='OPTIX'; p.get_devices()
for d in p.devices: d.use=d.type=='OPTIX'
sc.render.resolution_percentage=pc
if len(a)>3: sc.cycles.samples=int(a[3])
if len(fr)<12: sc.render.use_persistent_data=False
out=os.path.abspath(out).replace('\\','/'); os.makedirs(out,exist_ok=True)
M=sorted(sc.timeline_markers,key=lambda m:m.frame)
for f in fr:
    q=f'{out}/f_{f:04d}.jpg'
    if os.path.exists(q) and os.path.getsize(q)>0: continue
    t=time.time(); sc.camera=[m.camera for m in M if m.frame<=f][-1]; sc.frame_set(f); sc.render.filepath=q; bpy.ops.render.render(write_still=True); print('IMG',f,round(time.time()-t,2),flush=True)
print('FIN',flush=True)
