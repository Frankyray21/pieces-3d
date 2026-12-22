# Attend la fin d'un autre enchaînement :  blender -b -P attends.py -- <journal>
import sys,time,os
j=sys.argv[sys.argv.index('--')+1]; t=time.time()
while time.time()-t<6*3600:
    if os.path.exists(j) and open(j,errors='ignore').read().rstrip().endswith('\nquit'): break
    time.sleep(10)
