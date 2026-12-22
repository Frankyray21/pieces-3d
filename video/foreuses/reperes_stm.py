# Ajuste les repères de meca.py après lecture des images : ancres des plans 3 et 5, relevées à l'écran.
#   python3 reperes_stm.py reperes.json sortie.json
import json,sys,numpy as np
r=json.load(open(sys.argv[1],encoding='utf-8')); r['M1']['l'][3]['d']=[-1,1]
def piste(P,t,s,d,a,pts,o=None):
    f=np.arange(r[P]['a'],r[P]['b']+1); q=np.array(pts); xy=np.stack([np.interp(f,q[:,0],q[:,1]),np.interp(f,q[:,0],q[:,2])],1); z=np.pad(xy,((4,4),(0,0)),'edge'); xy=np.stack([np.convolve(z[:,k],np.ones(9)/9,'valid') for k in(0,1)],1)
    return dict(t=t,s=s,d=d,a=a,o=o,xy=xy.round(4).tolist())
r['M3']['l']=[piste('M3','HUILE DE RETOUR','elle rentre au réservoir',(-1,-1),256,[(254,.81,.645),(266,.80,.613),(282,.835,.592),(300,.93,.579),(312,1.05,.57)],(-70,135)),
  piste('M3','HUILE SOUS PRESSION','elle pousse la tête vers le trou',(-1,-1),268,[(254,.45,.565),(300,.45,.605),(334,.45,.595)],(-70,135))]
r['M5']['l']=[piste('M5','18 RESSORTS','ils ferment les mors',(1,1),444,[(448,.51,.285),(460,.505,.245),(466,.485,.259),(480,.50,.213),(502,.505,.173)],(170,-130)),
  piste('M5','HUILE SUR LE PISTON','elle les ouvre',(-1,1),454,[(448,.366,.253),(460,.355,.219),(466,.345,.221),(480,.307,.173),(502,.28,.133)]),
  piste('M5','MORS','trois mors coniques',(1,1),464,[(460,.498,.413),(466,.495,.413),(480,.49,.427),(502,.528,.40)],(500,-150))]
for P,i,z in(('M2',0,214),('M2',1,212),('M4',0,398)): r[P]['l'][i]['z']=z   # libellés qui se croiseraient en fin de plan
json.dump(r,open(sys.argv[2],'w',encoding='utf-8'),ensure_ascii=False)
