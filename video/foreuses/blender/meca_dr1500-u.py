# Plans « comment ça marche » de la DR1500-U : films/dr1500-u-long.blend (1 248 images, 52 s : deux angles par mécanisme)
#   blender -b --factory-startup -P meca_dr1500-u.py -- dr1500-u
# Pièces du manuel : P007 groupe, P004 et P005 mât et table, P012 tête XBH, P011 transmission, P018 mandrin 12HH, P014 treuil XW-2100.
# Ce que le manuel ne dessine pas (dedans du moteur, des pompes, de la transmission, du vérin) est un schéma de principe.
PLANS=dict(M1=(1,216),M2=(217,456),M3=(457,648),M4=(649,888),M5=(889,1056),M6=(1057,1248))
import os; exec(compile(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'atelier.py'),encoding='utf-8').read(),'atelier.py','exec'))
T=Matrix.Translation; Rot=Matrix.Rotation; PO=.0254
print('M1',flush=True)
# ================================================================ M1 : moteur électrique 125 HP et ses deux pompes en ligne
p='M1'; c=col[p]; Z=.405; g=lot('dr-groupe',c,None,T((0,-.045,0))@Rot(math.pi,4,'Z')); fini(); a0,b0=PLANS[p]
trie(g,[(('10','11'),F1),(('12','13'),F2),(('2','8'),F2),(('1',),FR)])
arb=vide('arbre',(0,0,Z),c); sous(cyl('arbre_long',-.93,.545,.018,c,acier),arb); tours=3.6
moteur_elec(p,arb,-.79,-.27,.225,Z,tours); ventilo(p,arb,-.87,.185); tour(arb,a0,b0,0,tours)
pompe(p,arb,'A',-.025,1.08,Z,tours); pompe(p,arb,'B',.305,.98,Z,tours)
for xx in(-.235,.285): sous(tube('mch',xx-.022,xx+.022,.036,.017,c,laiton),arb)
print('M2',flush=True)
# ================================================================ M2 : les boyaux, du groupe à la foreuse
p='M2'; c=col[p]; g=lot('dr1500-u',c,lambda r:not r.startswith('3')); fini(); rest=[]
gros=lambda r:r in('1/13','1/5/1','1/3/1') or r.startswith(('1/2/p11','1/2/1','2/1','2/10','2/12','2/13','1/14/4'))
for r,l in g.items():
    for o in l:
        if r=='reste': rest.append(o); continue
        peint(o,(FR if r.split('/')[-1] in('1','13') else F1) if gros(r) else F2)
        if len(o.data.vertices)<400 and not gros(r): cache(o)
def classe(u,v):
    d=[min(np.linalg.norm(z-np.array(q)) for q in((-3.3,2.3,.6),)) for z in(u,v)]; z=u if d[0]<d[1] else v
    if min(d)>.42: return None # eau et câble de commande : pas d'huile
    h=float(z[2]); return z,(h<.81 if h>.65 else h<.43),0.
boyaux(p,rest,classe,8.5)
print('M3',flush=True)
# ================================================================ M3 : le vérin d'avance de 61 po ; la tige tient au mât, le corps tire la table
p='M3'; c=col[p]; g=lot('dr1500-u',c,lambda r:r.split('/')[:2] in(['1','5'],['1','3'],['1','2'],['1','10'],['1','16'],['1','6'])); fini(); a0,b0=PLANS[p]; ZV=.915
char,repV=vide('chariot',(0,0,0),c),vide('repV',(0,0,ZV),c); repC=sous(vide('repC',(0,0,ZV),c),char)
for r,l in g.items():
    t=r.split('/')
    for o in l:
        if t[1] in('3','2'):
            sous(o,char,True); petit=len(o.data.vertices)<600
            if t[1]=='3': peint(o,FR if t[2]=='1' else F1)
            elif r in('1/2/1','1/2/p11/1','1/2/p11/2'): peint(o,F1)
            elif petit: cache(o)
            else: peint(o,F2)
        elif r in('1/5/3','1/5/7'): pass
        elif r=='1/5/8': cache(o)
        elif r=='1/5/1': peint(o,FR)
        elif len(o.data.vertices)<600: cache(o)
        else: peint(o,F2)
CO_=1.25; cles(char,'location',[(f,(v,0,0)) for f,v in((a0-1,-CO_),(a0+14,-CO_),(b0-10,0.),(b0+1,0.))]); cx=lambda:char.location.x
noir=simple('fut',(.055,.058,.064),.8,.34); chrome=simple('chrome',(.80,.81,.83),1.,.09); XP=-1.955
def fixe(n,prof,m,par=None): o=tourne(n,prof,c,m,64); o.location.z=0 if par else ZV; sous(o,par) if par else None; return o
def corps(n,prof,m): o=tourne(n,prof,c,cp(m,repC),64); o.location.z=ZV; return sous(o,char)
corps('fut',[(-2.04,.0445),(-2.04,.0508),(-.27,.0508),(-.27,.0445),(-2.04,.0445)],noir); corps('fond',[(-2.12,0),(-2.12,.047),(-2.035,.047),(-2.035,.0445),(-2.02,.0445),(-2.02,0)],noir)
corps('presse',[(-.29,.0320),(-.29,.0445),(-.262,.0445),(-.262,.058),(-.205,.058),(-.205,.0320),(-.29,.0320)],fonce); corps('joint1',[(-.262,.0320),(-.262,.0345),(-.250,.0345),(-.250,.0320)],laiton)
fixe('tigeV',[(XP-.02,0),(XP-.02,.0318),(-.15,.0318),(-.15,0)],chrome); fixe('piston',[(XP-.028,0),(XP-.028,.043),(XP-.024,.0442),(XP+.024,.0442),(XP+.028,.043),(XP+.028,0)],laiton)
for dx in(-.014,0,.014): fixe('seg',[(XP+dx-.003,.040),(XP+dx-.003,.0446),(XP+dx+.003,.0446),(XP+dx+.003,.040)],fonce)
o=tube('oeil',-.065,.065,.049,.0325,c,noir); o.rotation_euler=(0,0,math.pi/2); o.location=(-.105,0,ZV)
chambre(p,'P',.0320,.0443,lambda:XP+.029,lambda:-.291+cx(),cp(hP,repC),ZV); chambre(p,'R',0.,.0443,lambda:-2.019+cx(),lambda:XP-.029,cp(hR,repC),ZV)
ti=sous(vide('tiges',(0,0,1.29),c),char); tige(p,-3.4,1.9,0,ti,traits=(-3.3,-1.35)); tour(ti,a0,b0,0,8)
print('M4',flush=True)
# ================================================================ M4 : la tête XBH, moteur, transmission, chaîne triple, broche
p='M4'; c=col[p]; Y0=1.235; g=lot('dr-tete',c,None,T((0,0,Y0))); fini(); a0,b0=PLANS[p]; YE,ZE,XC,XM=-.342,Y0+.085,-.735,-1.1905
bro,ent=vide('broche',(0,0,Y0),c),vide('entree',(0,YE,ZE),c)
for r,l in g.items():
    for o in l:
        if r in('9','10','12','37','39','23','22','24','26','25','29','30','11'): sous(o,bro,True)
        elif r in('41','p11/3'): sous(o,ent,True)
        elif r in('3','5','13'): pass
        elif r=='1': peint(o,FR)
        elif r in('6','7','8','14','44','20'): peint(o,F1)
        elif r=='p11/4': peint(o,F1)
        elif r in('p11/1','p11/2'): peint(o,F2)
        elif r in('p18/12','p18/9','p18/10'): peint(o,F1); sous(o,bro,True)
        elif r in('p18/14','p18/13/2'): peint(o,F2)
        else: cache(o)
n1=.9; tour(bro,a0,b0,0,n1); tour(ent,a0,b0,0,2*n1)
rc=lambda n:PO/2/math.sin(math.pi/n); ec=1.153*PO; chaine(p,'triple',0,Y0,rc(24),YE,ZE,rc(12),vide('repCh',(XC,0,0),c),PO,.0125,.0115,.0079,n1,(-ec,0.,ec))
# la transmission (étage planétaire, schéma) et le moteur à axe brisé regardent vers l'arrière
rT=vide('repT',(XM,YE,ZE),c,(0,0,math.pi)); K=1+50/24; mot=moteur_brise(p,rT,-2*n1*K); sor=sous(vide('sortie',(0,0,0),c),rT); tour(sor,a0,b0,0,-2*n1)
planetaire(p,rT,-.145,.050,24,13,.0034,acier,mot,sor,-2*n1*K); sous(cyl('ae',-.150,-.09,.015,c,acier),mot); sous(cyl('as',-.30,-.160,.0165,c,acier),sor)
for i in range(9): sous(tube(f'disque{i}',-.082+i*.0052,-.0785+i*.0052,.120 if i%2 else .112,.088 if i%2 else .096,c,cp(laiton if i%2 else acier,rT),64),rT)
sous(tube('huileE',-.034,-.027,.118,.090,c,cp(hP,rT),64),rT)
tige(p,-1.9,.7,0,bro)
print('M5',flush=True)
# ================================================================ M5 : le mandrin Boyles 12HH ; dix-huit ressorts serrent, l'huile desserre
mandrin_boyles('M5')
print('M6',flush=True)
# ================================================================ M6 : le treuil XW-2100, chaîne de 14 à 52 dents et vis à filets croisés
p='M6'; c=col[p]; TZ=.30; g=lot('dr-treuil',c,None,T((0,0,TZ))); fini(); a0,b0=PLANS[p]; VX,VZ=-.300,TZ-.130; q90=(0,0,-math.pi/2)
tam,vm,gui=vide('tambour',(0,0,TZ),c,q90),vide('visE',(VX,0,VZ),c,q90),vide('guide',(0,0,0),c)
for r,l in g.items():
    for o in l:
        if r in('4','23','21','22','36'): sous(o,tam,True)
        elif r in('7','5','10','11','32','34','6/4','6/5','6/6'): sous(o,vm,True)
        elif r.startswith('6/') and r[2:] in('7','8','9','11','12','13','14','15','17','18','19','20','21','23','24','25','26'): sous(o,gui,True)
        elif r=='2': peint(o,F1)
        elif r in('13','15'): peint(o,F2)
        elif r in('14','16','17','18','19','29','26','reste'): cache(o)
nT=5.; nV=nT*14/52; tour(tam,a0,b0,0,nT); tour(vm,a0,b0,0,nV); dG=nV*.0415
rs=lambda n:.0127/2/math.sin(math.pi/n); chaine(p,'rs40',VX,VZ,rs(52),0,TZ,rs(14),vide('repR',(0,-.334,0),c,q90),.0127,.0062,.0057,.0039,nV)
dc,Lt=.0066,.250; n_=int(2*Lt/dc); pr=[(-Lt,.088)]+[(-Lt+(i+q/6)*dc,.147+.0033*math.sin(math.pi*q/6)) for i in range(n_) for q in range(6)]+[(Lt,.088)]; sous(tourne('cable_enroule',pr,c,mCab,72),tam) # câble enroulé, spires jointives
G_=V((VX,0,VZ+.1035)); d_=G_-V((0,0,TZ)); al=math.atan2(d_.z,d_.x)+math.acos(.150/math.hypot(d_.x,d_.z)); A_=V((.150*math.cos(al),0,TZ+.150*math.sin(al))); u=(G_-A_).normalized(); br=cyl('brin',0,3.2,.0032,c,mCab,12); br.rotation_mode='QUATERNION'; br.rotation_quaternion=u.to_track_quat('X','Z')
cles(gui,'location',[(a0-1,(0,.06,0)),(b0+1,(0,.06-dG,0))],'LINEAR'); cles(br,'location',[(a0-1,A_+V((0,.04,0))),(b0+1,A_+V((0,.04-dG,0)))],'LINEAR')
# ---------------------------------------------------------------- décor, lumières, caméras
studio()
trio('M1',(-.1,0,.40),40,1.1,1,True); trio('M2',(-2.6,.6,.9),420,3.2,1,True); trio('M3',(-1.0,0,1.),80,1.5); trio('M4',(-.95,-.15,1.27),34,.9); trio('M5',(.17,0,Y0),18,.66); trio('M6',(-.05,0,.32),34,.95)
termine((('M1',132,lerpc((-1.75,-1.35,1.08),(.78,-.86,.78),(-.62,0,.42),(.30,0,.40),32,42,.25),4.), ('M1',216,lerpc((.72,-.36,.72),(-.10,-.56,.58),(.24,0,.405),(.10,0,.405),46,50),5.6),
  ('M2',146,lerpc((-7.2,-1.7,2.5),(-3.4,-2.6,1.7),(-3.9,1.7,.5),(-2.2,.3,.7),27,27,.4),8.), ('M2',240,lerpc((-3.7,-2.5,.75),(.9,-2.9,2.2),(-1.8,.1,.7),(-1.1,0,1.1),30,32),8.),
  ('M3',108,lerpc((.30,-1.45,1.45),(-.85,-1.55,1.22),(-1.35,0,.98),(-1.15,0,1.0),33,33,.1),5.6), ('M3',192,lerpc((-.45,-1.05,1.22),(-1.75,-.98,1.15),(-1.25,0,.93),(-1.85,0,.93),36,40),5.6),
  ('M4',138,lerpc((.02,-1.22,1.78),(-1.50,-1.15,1.58),(-.92,-.20,1.27),(-1.05,-.24,1.30),40,40,.15),5.6), ('M4',240,lerpc((-1.75,-.98,1.62),(-.35,-1.02,1.72),(-1.20,-.33,1.31),(-.82,-.18,1.28),42,42),5.6),
  ('M5',92,lerpc((.74,-.72,1.60),(.46,-.60,1.52),(.17,0,1.235),(.17,0,1.25),46,50),5.6), ('M5',168,lerpc((.74,-.34,1.46),(.10,-.62,1.53),(.24,-.01,1.250),(.21,-.01,1.255),54,48),5.6),
  ('M6',100,lerpc((-1.15,-1.35,.95),(.35,-1.50,.92),(-.12,-.08,.28),(-.05,-.08,.30),38,38),5.6), ('M6',192,lerpc((-1.10,-.62,.80),(-.95,.42,.88),(-.26,0,.22),(-.22,0,.24),38,38),5.6)),'dr1500-u-long')
