import subprocess,sys,bpy
R=r"C:\Users\Frank\Claude code\videos-foreuses"
def go(cmds,log):
    """Enchaîne des commandes Blender dans un même processus détaché."""
    b='"'+bpy.app.binary_path+'"'; t='@echo off\ncd /d "'+R+'"\n'+'\n'.join(b+' '+c for c in cmds)+'\necho quit\n'
    f=R+'\\'+log+'.cmd'; open(f,'w').write(t); return subprocess.Popen(['cmd','/c',f],stdout=open(R+'\\'+log+'.log','w'),stderr=subprocess.STDOUT,creationflags=0x08000000).pid
def film(i): return f'-b --factory-startup --python-exit-code 3 -P film.py -- {i}'
def rend(i,fr,out,*a): return f'-b films\\{i}.blend -P rendu.py -- {fr} {out} '+' '.join(map(str,a))
PL=['1:48','49:96','97:168','169:240','241:324','325:384','385:470','471:552','553:636','637:720']
def tout(i,pc=100,ech=64): return [rend(i,p,f'rendus\\{i}',pc,ech) for p in PL]
