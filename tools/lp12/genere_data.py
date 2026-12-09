# Génère public/equipment/lp12-4845/data.json (foreuse BTI LP12, unité MRI 4845).
# Sources (dossier sources/, texte tiré des PDF par « pdftotext -layout ») :
#   manuel-2011076.txt            manuel de pièces du porteur BTI (239 pages, séparées par des sauts de page) ;
#   listes-ga035-dr0119-xhs.txt   listes du bras GA035, de la glissière DR-0119 et de l'unité de rotation 96-200,
#                                 relues sur les pages (une section « ### » par page) ;
#   dr0119-page9.txt, -page10.txt mandrin et serre-tiges Boyles (pages 9 et 10 du manuel DR-0119).
# Feuilles du site : P001 à P027 (plan hydraulique, cadre avant, GA035, DR-0119, 96-200, faisceau), P028 à P230
# (pages 7 à 209 du PDF du porteur : une paire dessin + liste par assemblage), P231 à P237 (schémas en fin de manuel),
# P238 à P271 (plans électriques PA-UNI et PA6371A). Les renvois « ( Page N ) » des listes font la hiérarchie.
# Usage : python3 tools/lp12/genere_data.py
import json, re
import os
ICI=os.path.dirname(os.path.abspath(__file__))
L=os.path.join(ICI,'sources')+'/'
SORTIE=os.path.join(ICI,'..','..','public','equipment','lp12-4845','data.json')
pm=open(L+'manuel-2011076.txt').read().split('\f')

# ---------- listes GA / DR / XHS (lists.txt) ----------
sec={};cur=None
for line in open(L+'listes-ga035-dr0119-xhs.txt'):
    line=line.rstrip('\n')
    if line.startswith('### '): cur=line[4:];sec[cur]=[];continue
    if line.strip(): sec[cur].append(line)
def clean(s): return re.sub(r'\s+',' ',s).strip()
def parse_dr(key, weights=False):
    out=[]
    for l in sec[key]:
        f=[clean(x) for x in l.split('|')]
        ref=f[0].replace('A 7','7') if f[0].startswith('A ') else f[0]
        pn=f[1]
        rest=f[2:]
        # cas « ... Bo | lt 1 | 0.120 » : description coupée
        qty=None; w=None
        if weights:
            # pn | desc | qty | poids (desc parfois coupée)
            nums=[x for x in rest if re.fullmatch(r'[\d.]+',x)]
            m=re.match(r'^(.*?)\s*(lt|ew|w)\s+(\d+)$',rest[-2]) if len(rest)>=2 else None
            if re.fullmatch(r'\d+',rest[-1]) and not re.fullmatch(r'[\d.]+',rest[-2]):
                out.append([ref,pn,int(rest[-1]),' '.join(rest[:-1]),{}]); continue
            if m:
                desc=' '.join(rest[:-2])+m.group(2); qty=int(m.group(3)); w=rest[-1]
            else:
                desc=' '.join(rest[:-2]); qty=int(rest[-2]); w=rest[-1]
            out.append([ref,pn,qty,desc,{'weightLb':float(w)} if float(w)>0 else {}]); continue
        last=rest[-1]
        m=re.match(r'^(.*?)\s*(\d+)$',last)
        qty=int(m.group(2)); lastdesc=m.group(1)
        mid=[x for x in rest[:-1] if not re.fullmatch(r'[A-Z]',x)]
        if lastdesc: mid.append(lastdesc)
        desc=mid[-1] if mid else pn
        if not desc or re.fullmatch(r'[A-Z]',desc): desc=pn
        out.append([ref,pn,qty,desc,{}])
    return out

def pm_list(m):
    rows=[]
    for l in pm[m+4-1].splitlines():
        r=re.match(r'^\s*(\d+)\s+(\S+)\s+(.+?)(?:\s{2,}|(?<=\))\s+)(\d+)\s*$',l)
        if r:
            a,b,c,d=r.groups()
            rows.append([a,b,int(d),clean(c),{}])
    return rows

def fix(rows):
    for r in rows:
        if r[1].startswith('HFBOLT') or r[1].startswith('HBOLT') or r[1].startswith('HNUT') or 'LW' in r[1] or 'FW' in r[1]:
            if r[3] in ('A','') : r[3]=r[1]
    return rows

GA={k:fix(parse_dr('GA %d'%k)) for k in range(2,9)}
GA[9]=parse_dr('GA 9',True); GA[10]=parse_dr('GA 10',True)
DR={k:fix(parse_dr('DR %d'%k)) for k in (2,3,4,5,6)}
DR[8]=parse_dr('DR 8',True)
XHS=parse_dr('XHS 1',True)
def parse_boyles(key):
    out=[]
    for l in sec[key]:
        f=[clean(x) for x in l.split('|')]
        ref=f[0].split()[-1]
        # ref | pn | desc | qty | atlas | mirow
        desc=f[2]; q=f[3]; extra={}
        m=re.match(r'^(.*?)\s*(ew|w)\s+(\d+)$',f[3])
        if m: desc=f[2]+m.group(2); q=m.group(3)
        if f[2].startswith('Wear Ring,') and f[3].startswith('8-1/4'): desc='Wear Ring, 8-1/4"'; q=f[4]; f=f[:3]+f[4:]
        if len(f)>4: extra['supplier']=f[4]
        if len(f)>5: extra['mirow']=f[5]
        out.append([ref,f[1],int(q),desc,extra])
    return out
# Mandrin et serre-tiges : listes relues dans la couche texte du PDF (pages 9 et 10), lists.txt en avait perdu des lignes.
def boyles_pdf(pg):
    t=open(L+'dr0119-page%d.txt'%pg).read()
    hdr=[l for l in t.splitlines() if re.search(r'Item ?#',l) and 'Qty' in l][0]
    col=re.search(r'Item ?#',hdr).start()-3
    out=[]
    for l in t.splitlines():
        m=re.match(r'^\s*(A )?(\d{1,2})\s{2,}(\S+)\s{2,}(.+?)\s{1,}(\d+)(?:\s{2,}(\S+))?(?:\s{2,}(\S+))?\s*$',l[col:])
        if not m: continue
        kit,ref,pn,desc,q,atlas,mirow=m.groups()
        ex={}
        if atlas and re.fullmatch(r'\d{7}',atlas): ex['supplier']=atlas
        elif atlas: mirow=atlas
        if mirow: ex['mirow']=mirow
        if kit: ex['note']='Pièce de la trousse de joints 55-0058 (repérée « A » au manuel).'
        out.append([ref,pn,int(q),clean(desc),ex])
    return out
CHUCK=boyles_pdf(9); CLAMP=boyles_pdf(10)
assert [r[0] for r in CHUCK]==[str(i) for i in range(1,32)], [r[0] for r in CHUCK]
assert [r[0] for r in CLAMP]==[str(i) for i in range(1,35)], [r[0] for r in CLAMP]
for r in CHUCK:
    if r[1] in ('13-VL220','55-0017','55-0018','55-0019','55-0020','13-7415'): r[4]['note']='Pièce de la trousse de joints 55-0022 (repérée « * » au manuel).'
    if r[1]=='15-51130': r[4]['note']='À garnir de graisse avant la pose dans le mandrin (« ** » au manuel).'
# Poulie M.V (page 4) : lignes 9 et 10 perdues dans lists.txt
DR[4][8:8]=[['9','MP0455',3,'SPACER POULIE M.C.',{}],['10','Preferred Wide FW 0.5',3,'Preferred Wide FW 0.5',{}]]
assert [r[0] for r in DR[4]]==[str(i) for i in range(1,20)], [r[0] for r in DR[4]]

# ---------- assemblages ----------
A={}
def asm(id,title,titleFr,pn,sheets,parts,note=None):
    A[id]={'title':title,'titleFr':titleFr,'pn':pn,'sheets':sheets,'parts':parts}
    if note: A[id]['note']=note

DOCS=[]
def doc(id,title,titleFr,sheets,parts,note=None):
    d={'id':id,'title':title,'titleFr':titleFr,'sheets':sheets,'columns':['ref','pn','qty','desc'],'parts':parts}
    if note: d['note']=note
    DOCS.append(d)

PHOTO='Hors liste : relevé sur les photos de la MRI 4845 envoyées par le client.'
asm('P001','LP12 drill rig MRI 4845','Foreuse BTI LP12 MRI 4845 : porteur, bras de positionnement, glissière et équipement de forage','',['P001','P002'],[
 ['1','2011076',1,'LP12 BASE CARRIER (porteur BTI, manuel 2011076)',{'link':'P028'}],
 ['2','GA035',1,'BRAS DE POSITIONNEMENT (DR Fab, rév. B)',{'link':'P004'}],
 ['3','DR-0119-A-00001',1,'"V" GUIDED FEED FRAME (glissière DR Fab, rév. B)',{'link':'P014'}],
 ['4','206-0xx',1,'TREUIL DE CÂBLE (WIRELINE HOIST) ET VIS D\'ENROULEMENT XW-900 / XW-1300 (GA035, pages 9 et 10)',{'link':'P012'}],
 ['5','',1,'CASSETTE DE FORAGE (châssis posé sur les 4 pions de centrage du cadre 628-2450)',{'note':PHOTO+' Châssis gris posé sur les pions 626-9422 du cadre avant et verrouillé par les 4 verrous 625-8217 du manuel 2011076 ; garde-boue gris des roues avant avec bandes réfléchissantes.'}],
 ['6','',1,'MOTEUR ÉLECTRIQUE ET POMPES HYDRAULIQUES EN TANDEM (plan hydraulique DR600-MU-HYD-114)',{'note':PHOTO+' Moteur électrique bleu monté en long, cloche d\'accouplement et deux pompes noires en tandem, côté droit (côté « MRI4845 »).'}],
 ['7','',1,'POMPE À EAU TRIPLEX INOX (plan hydraulique DR600-MU-HYD-114)',{'note':PHOTO+' Pompe triplex en inox sur un support gris, entraînée par moteur hydraulique.'}],
 ['8','',1,'REFROIDISSEUR D\'HUILE À DEUX VENTILATEURS (plan hydraulique DR600-MU-HYD-114)',{'note':PHOTO+' Cadre tubulaire gris ; la grille donne sur le côté droit, les deux ventilateurs sur le côté gauche.'}],
 ['9','PA-UNI',1,'PANNEAU ÉLECTRIQUE INOX « UNI-DRILL » (plans électriques PA-UNI 2023-09-29)',{'note':PHOTO+' Arrêt d\'urgence, boutons, clavier du variateur, sectionneur principal et prise, côté gauche.'}],
 ['10','',1,'RÉSERVOIR HYDRAULIQUE DE FORAGE, FILTRES ET BOÎTE DU CHARGEUR (plan hydraulique DR600-MU-HYD-114)',{'note':PHOTO+' Réservoir rouge, deux boîtiers de filtre (Stauff) sur le dessus, boîte Rittal grise du chargeur de batterie Scanreco.'}],
 ['11','',1,'BLOCS DE DISTRIBUTEURS DE LA FOREUSE (plan hydraulique DR600-MU-HYD-114)',{'note':PHOTO+' Distributeurs à leviers sur la cassette, côté droit.'}],
],note="Regroupement ajouté pour le site : la machine complète n'a pas de liste dans les documents reçus. Pages 1 et 2 : plan hydraulique DR600-MU-HYD-114 (Uni-Draulik, S. Robitaille, 2022-10-27 ; page 2 : « traction and positionning »). Lignes 5 à 11 : équipement de la cassette de forage que les listes ne détaillent pas ; il figure au plan hydraulique et aux plans électriques PA-UNI, et sa forme est relevée sur les photos de la MRI 4845. Position de transport : mât couché sur la machine, rotation reculée.")


# ----- porteur 2011076 : toutes les pages du manuel (PDF 7 à 209 → P028 à P230) -----
SID=lambda pdf: 'P%03d'%(pdf+21)          # page du PDF → feuille du site
MID=lambda man: 'P%03d'%(man+25)          # page imprimée du manuel → feuille du site (PDF = page + 4)
FR={'628-2439':'Installation du moteur CAT C4.4','628-2439-A':'Installation du moteur CAT C4.4, section A','626-9361':'Circuit de carburant CAT',
'626-1525':'Installation du réservoir de carburant','626-0520':'Réservoir de carburant','628-0510':'Installation du radiateur','1012311':"Vase d'expansion",
'1012310':'Radiateur','626-5321':'Tuyauterie du radiateur','628-2646':'Capots et garde-boue','628-2713':'Pédales','628-2439-B':'Installation du moteur CAT C4.4, section B',
'OPS-011-001':'Cabine ROPS/FOPS (option)','628-0596':'Installation de la cabine','626-5180':'Console de commande','628-4040':"Siège de l'opérateur",'1013808':'Siège à suspension',
'628-4041':'Siège du passager','2011076-ELEC':'Groupe électrique','626-9709':"Installation de l'alternateur",'628-3096':'Tableau de bord','628-3098':'Boîtier électrique arrière',
'628-3100':'Faisceau électrique','628-3101':'Installation des composants électriques','2011076-HYD':'Groupe hydraulique','628-2442':'Tuyauterie hydraulique 628-2442 (pompe, filtre, distributeur)',
'1013338':'Pompe à cylindrée variable','1013338-A':'Pompe : section de commande','1013338-B':'Pompe : arbre, bride auxiliaire et couvercle arrière','1013338-C':"Pompe : carter et joint d'arbre",
'1013338-D':'Pompe : limiteur de cylindrée','1012564':'Valve logique','1010750':'Filtre de pression 70 gal/min, 6000 lb/po²','1007088':'Distributeur de commande','157B3171':'Levier du distributeur',
'157B2265':'Clapet antichoc et anticavitation PVLP','157B5301':"Section d'entrée du distributeur",'157B6630':'Module de base PVB','157B7004':'Tiroir principal PVBS','157B0001':'Couvercle PVMD',
'157B8001':'Module PVAS','628-2443':'Tuyauterie hydraulique 628-2443 (moteurs de roue, direction)','1012934':'Moteur de roue hydraulique 1012934','1012934-A':'Bloc-cylindres du moteur 1012934',
'1012933-B':'Support de roulement du moteur de roue','1012933-C':'Frein du moteur de roue','1012933-D':'Couvercle de distribution du moteur de roue','1012933':'Moteur hydraulique 1012933',
'1012933-A':'Bloc-cylindres du moteur 1012933','1013412':'Filtre de pression 1013412','628-3877':'Système de filtration portatif','628-4087':'Rangement de la lance de remplissage hydraulique',
'628-2705':'Installation hydraulique','628-2444':'Réservoir hydraulique 628-2444','FS-005-001':"Extinction d'incendie 6 buses (option)",'626-4704':"Installation de l'extinction d'incendie 6 buses",
'628-5150':'Pressostat','1014892':"Pressostat du système d'extinction",'628-3847':'Installation du réservoir hydraulique','628-3848':'Réservoir hydraulique 628-3848','216-0223':'Modification du filtre de retour',
'CGS-001-LP12':'Graissage automatique du porteur (option)','628-2192':'Installation du graissage automatique','1011156':'Pompe à graisse','1011156-A':'Pompe à graisse, section A',
'1011156-B':'Pompe à graisse, section B','1013234':'Répartiteur de graisse 8 points','FE-20':'Extincteur 20 lb (option)','625-9464':'Extincteur 20 lb ABC','628-2445':'Roue',
'628-2446':'Essieu oscillant','628-2447':'Installation des roues avant','628-2448':'Autocollants','626-0514':'Vérins de direction','815-0217':'Vérin hydraulique de direction',
'815-0218':'Tube du vérin de direction','815-0224':'Tige du vérin de direction','626-1027':'Axe du vérin de direction','626-0515':"Axes d'articulation",
'626-0516':"Goupille de verrouillage d'articulation",'626-0536':'Graissage des axes','625-8217':'Verrou de cassette','EX-007-CA':'Échappement CAT C4.4 (option)',
'626-9340':"Installation de l'échappement",'EX-008-CA':'Couverture isolante Firwin (option)','1013232':'Jeu de couvertures Firwin','628-2747':'Batteries','626-2204':'Bride de batterie',
'WC-001-MPV':'Cales de roue (option)','628-3121':'Installation des cales de roue','628-3124':'Porte-bâton lumineux','628-3500':'Direction','628-3569':"Admission d'air",
'628-3878':'Capteur de direction','628-3882':'Capteur rotatif'}
def pm_rows(pdf):
    rows=[]
    for l in pm[pdf-1].splitlines():
        r=re.match(r'^\s*(\d+)\s+(\S+)\s+(.+?)(?:\s{2,}|(?<=\))\s+)(\S+)\s*$',l)
        if not r or re.match(r'^\s*ITEM\s',l): continue
        a,b,c,d=r.groups(); c=clean(c); ex={}
        m=re.search(r'\( Page (\d+) \)',c)
        if m: ex['link']=MID(int(m.group(1))); c=re.sub(r'\s*\( Page (\d+) \)',r' (page \1)',c)
        if re.fullmatch(r'\d+',d): q=int(d)
        elif re.fullmatch(r"[\d.]+'",d): q=float(d[:-1]); ex['uom']='pi'
        elif re.fullmatch(r'[\d.]+"',d): q=float(d[:-1]); ex['uom']='po'
        elif re.fullmatch(r'\.\d+|\d+\.\d+',d): q=float(d); ex['uom']='m' if 'metres' in c else ''
        else:
            q=None
            ex['note']=('Pièce de référence (« REF » au manuel) : montrée sur le dessin pour situer le montage, fournie par un autre ensemble.' if d=='REF' else f'Quantité au manuel : « {d} ».')
            if not re.search(r'\d',b): c=clean((b if 'REF' not in b else '')+' '+c); b=''
        if isinstance(q,float) and q==int(q): q=int(q)
        if isinstance(q,int) and 'uom' not in ex:
            for mot,u in (('(inches)','po'),('(feet)','pi'),('(metres)','m'),('(litres)','L'),('(gallons)','gal')):
                if mot in c: ex['uom']=u
        if b and not re.search(r'\d',b): c=clean(b+' '+c); b=''   # colonne du numéro vide : le premier mot est la désignation
        rows.append([a,b,q,c,ex])
    return rows
main=pm_rows(7)
assert len(main)==31, len(main)
frFr={1:'Cadre motorisé (châssis arrière)',16:'Cadre avant (châssis porte-cassette)',28:'Autocollant de ventilation 11 800 pi³/min'}
carrier=[]
for r in main:
    n=int(r[0]); ex=r[4]
    desc=re.sub(r'\s*\(page \d+\)','',r[3])
    m=re.search(r'\(page (\d+)\)',r[3])
    if n==16: ex['link']='P003'
    ex['note']=frFr.get(n) or (FR[r[1]]+(f' : page {m.group(1)} du manuel 2011076.' if m else ''))
    carrier.append([r[0],r[1],r[2],desc,ex])
asm('P028','LP12 Base Carrier Total Equipment Services','Porteur BTI LP12 (Total Equipment Services), liste principale 2011076','2011076',['P028'],carrier,
 note="Page 3 du manuel 2011076 (la vue d'ensemble de la page 2 est vide dans le PDF). Chaque ligne qui renvoie à une page du manuel ouvre son assemblage (dessin, liste et 3D). Disposition : articulation au centre, cadre avant 628-2450 porte-cassette, cadre motorisé à l'arrière avec le moteur CAT C4.4 sous capot et la cabine ROPS ouverte au bout ; cotes du cadre avant prises au dessin 628-2450, le reste relevé sur les dessins du manuel et les photos de la MRI 4845.")
# paires dessin + liste (PDF 8/9 … 208/209) ; même numéro sur plusieurs paires = un seul assemblage
CAR={}
for pdf in range(8,209,2):
    head=[clean(l) for l in pm[pdf].splitlines() if l.strip()][:2]   # page de liste = pdf+1
    pn,title=head[0],head[1]
    rows=pm_rows(pdf+1)
    if pn in CAR: CAR[pn]['sheets']+= [SID(pdf),SID(pdf+1)]; CAR[pn]['parts']+=rows; continue
    CAR[pn]={'id':SID(pdf),'title':title,'sheets':[SID(pdf),SID(pdf+1)],'parts':rows,'man':pdf-4}
for pn,c in CAR.items():
    pages=', '.join(str(int(s[1:])-25) for s in c['sheets'])
    asm(c['id'],c['title'],FR[pn],pn,c['sheets'],c['parts'],note=f'Pages {pages} du manuel 2011076 (dessins et listes). Liste relevée du texte du PDF.')
# Renvois vers les schémas en fin de manuel (documents) et lignes sans objet (logiciel)
for a in A.values():
    for r in a['parts']:
        if 'See back of Manual' in r[3] and r[1] in ('628-2440','628-2441','628-3095'):
            r[4]['link']={'628-2440':'T231','628-2441':'T232','628-3095':'T233'}[r[1]]
        if r[1]=='1012948': r[4]['no3d']=True; r[4]['note']='Logiciel du contrôleur : sans objet 3D.'
A[CAR['628-3100']['id']]['sheets']+=['P026','P027']
A[CAR['628-3100']['id']]['note']+=' Pages P026 et P027 : dessin du faisceau 628-3100 (LP12 C4.4 HWD) fourni pour l\'unité 4845.'
doc('T231','SCHEMATIC-HYDRAULIC 628-2440','Schéma hydraulique du porteur 628-2440',['P231'],[],note='Schéma hydraulique en fin de manuel 2011076.')
doc('T232','SCHEMATIC-HYDRAULIC TRAM CIRCUIT 628-2441','Schéma hydraulique du circuit de translation 628-2441',['P232'],[],note='Schéma hydraulique en fin de manuel 2011076.')
doc('T233','SCHEMATIC 628-3095','Schéma électrique du porteur 628-3095 (IQAN-MD3)',['P233','P234','P235','P236','P237'],[],note='Schéma électrique en fin de manuel 2011076 (5 feuilles).')
doc('T238','PA-UNI 2023-09-29','Plans électriques du panneau UNI-DRILL (PA-UNI, 2023-09-29)',['P%03d'%i for i in range(238,255)],[],note='17 feuilles : disposition des panneaux, liste du matériel, puissance, commande, borniers, câbles.')
doc('T255','PA6371A 2022-10-27 R05','Plans électriques de la foreuse DR600MU (Pro-Automation PA6371A, rév. 05, 2022-10-27)',['P%03d'%i for i in range(255,272)],[],note='17 feuilles (Pro-Automation, projet DRILL DR600MU).')

# ----- cadre 628-2450 -----
frame=[['1','628-0156',1,'WELDMENT-REAR FRAME BASE ARTICULATION',{}],['2','628-2508',1,'PLATE-SIDE RH (B)',{}],['3','628-2509',1,'PLATE-SIDE LH (B)',{'mirrorOf':'2'}],
 ['4','628-2693',2,'PLATE-CROSSER (B)',{}],['5','626-9424',1,'PLATE-BUMPER (BENT)',{}],['6','626-9423',1,'PLATE-DUAL LIGHT MOUNT (BENT)',{}],['7','626-9422',4,'WELDMENT-LOCATING PIN',{}],
 ['8','626-5423',2,'PLATE-STOP',{}],['9','626-5591',2,'PLATE-PIN REATTACH LP12 CASSETTE',{}],['10','628-2511',1,'PLATE-MOUNT WHEEL MOTOR (B)',{}],['11','628-2524',1,'PLATE-BOTTOM WHEEL MOTOR (B)',{}],
 ['12','628-2510',2,'PLATE-PAD WHEEL MOTOR',{}],['13','628-2694',1,'PLATE-BULKHEAD',{}],['14','628-2525',6,'BAR-ROUND HOSE GUARD (B)',{}],['15','628-2718',1,'BAR-ROUND HOSE GUARD (B)',{}],['16','628-3979',1,'PLATE-BELLY PAN LP12 HDW MPV (B)',{}]]
frame[2][4]={}
asm('P003','FRAME IMPLEMENT LP12 HDW MPV','Cadre avant 628-2450 (porte-cassette), soudé','628-2450',['P003'],frame,
 note="Dessin 628-2450 de Breaker Technology (1 page, 3727,6 lb). Cotes reprises du dessin : pions de centrage à 52-1/4 et 142-1/4 po de l'axe d'articulation, entraxe 33-1/2 po ; axe des moteurs de roue à 102-1/16 po ; flancs de 38-3/8 po hors tout, 32-1/16 po au bout avant ; plaques de moteur de roue à 51-3/16 po hors tout ; hauteur en bout 30-1/8 po.")

# ----- GA035 -----
g=GA[2]
links={'1':'P006','2':'P007','3':'P008','7':'P009','9':'P010','11':'P011'}
fr_ga={'1':'Base pivot du bras','2':'Bras de positionnement','3':'Support IMO horizontal (rotation du mât, entraînement d\'orientation WDH300)','4':'Axe d\'attache IMO haut','6':'Swivel hydraulique SAE 06, 4 voies','7':'Structure en « L » IMO (deuxième entraînement d\'orientation)','8':'Support du mode transport','9':'Glissière du mât (base et glissière, 4 brides en V)','10':'Garde du vérin','11':'Patte de stiff (béquille télescopique)','12':'Pied de patte de stiff','13':'Vérin de levée du bras (DR-HBU5010)','14':'Vérin d\'inclinaison (DR-HBU4030)','15':'Distributeur sélecteur 6/2'}
for r in g:
    if r[0] in links: r[4]['link']=links[r[0]]
    r[4]['note']=fr_ga[r[0]]
    if r[3]==r[1] and r[0] in ('13','14'): r[3]='VÉRIN HYDRAULIQUE'
for r in g:
    if r[0] in ('11','12'):
        r[4]['no3d']=True
        r[4]['note']+=" : jambe télescopique en tiges de forage posée sous la glissière en position de forage (dessin de la page 1) ; elle n'est pas montée en position de transport et n'apparaît pas sur les photos."
g+=[['16','',2,'STABILISATEUR HYDRAULIQUE (support, bras et vérin)',{'note':PHOTO+" Bras gris foncé articulé sous l'avant du cadre, relevé par un vérin, de chaque côté ; bande réfléchissante sur le bras."}],
    ['17','',2,'PIED DENTÉ DE STABILISATEUR',{'note':PHOTO+' Semelle à dents au bout de chaque stabilisateur.'}],
    ['18','',1,'SOCLE COULISSANT ET DALLE DU BRAS',{'note':PHOTO+' Socle gris foncé posé sur le cadre avant et dalle rouge boulonnée qui porte la base pivot du bras et le banc de distributeurs.'}]]
asm('P004','GA035 - BRAS DE POSITIONNEMENT','Bras de positionnement GA035 (DR Fab, rév. B, 2022-12-19)','GA035',['P004','P005'],g,
 note="Pages 1 et 2 du manuel GA035. Les sous-ensembles (base pivot, bras, support IMO, structure en L, glissière, patte de stiff) ont leurs listes aux pages 3 à 8, ouvertes par les renvois des lignes. Pas d'article 5 dans la liste du manuel. Lignes 16 à 18 : ajoutées pour le site, hors liste, d'après les photos.")
asm('P006','GA036 - BASE PIVOT BRAS','Base pivot du bras GA036','GA036',['P006'],GA[3])
asm('P007','GA038 - BRAS DE POSITIONNEMENT','Bras de positionnement GA038','GA038',['P007'],GA[4])
asm('P008','GA051 - SUPPORT IMO HOR','Support IMO horizontal GA051','GA051',['P008'],GA[5])
asm('P009','GA058 - STRUCTURE EN "L" IMO','Structure en « L » IMO GA058','GA058',['P009'],GA[6])
asm('P010','GA046 - ASSEM GLISSIÈRE','Glissière du mât GA046','GA046',['P010'],GA[7])
asm('P011','SA616 - PATTE DE STIFF','Patte de stiff SA616','SA616',['P011'],GA[8])
asm('P012','Wireline Hoist XW-900 / XW-1300','Treuil de câble (wireline hoist) XW-900 / XW-1300','XW-900 / XW-1300',['P012'],GA[9],note='Page 9 du manuel GA035 (dessin et liste X-Spec, poids unitaires en lb). Vis d\'enroulement : page 10.')
asm('P013','Winding Screw Assy XW-900 / XW-1300','Vis d\'enroulement du treuil 206-019','206-019',['P013'],GA[10],note='Page 10 du manuel GA035.')

# ----- DR-0119 -----
d=DR[2]
links={'1':'P024','2':'P017','4':'P016','5':'P018','7':'P019','11':'P023'}
fr_dr={'1':'Boîtier de forage (unité de rotation XHS)','2':'Poulie M.V (poulie du câble, à bascule)','3':'Kit de plaque d\'ancrage','4':'Table du mât (chariot de la rotation)','5':'Support de tige à rouleau','6':'Support des stingers','7':'Mât 110 po tubulaire, glissière en V','8':'Stinger (vérin télescopique d\'appui)','9':'Vérin d\'avance 3 po × 41 po','10':'Base du serre-tiges avec barre de sécurité','11':'Serre-tiges Boyles (rod clamp)','12':'Assise de stinger','13':'Rallonge 12 po de stinger','14':'Guide des stingers','15':'Axe','16':'Filtre du boîtier 20 µm','17':'Valve 3 voies 1/2 po','18':'Moteur de la pompe de circulation','19':'Axe à chape','20':'Entretoise du vérin','21':'Garde de lubrification','22':'Moteur Rexroth 80 cm³','23':'Transmission Fairfield'}
for r in d:
    if r[0] in links: r[4]['link']=links[r[0]]
    r[4]['note']=fr_dr[r[0]]
    if r[3]==r[1] and r[0] in ('8','12','13'): r[3]={'8':'STINGER','12':'ASSISE STINGER','13':'RALLONGE 12PO STINGER'}[r[0]]
    if r[0]=='11': r[3]='BOYLES ROD CLAMP'
asm('P014','DR-0119-A-00001 - "V" GUIDED FEED FRAME','Glissière guidée en « V » DR-0119-A-00001 (DR Fab, rév. B, 2022-12-20)','DR-0119-A-00001',['P014','P015'],d,
 note="Pages 1 et 2 du manuel DR-0119. Listes de la table (p. 3), de la poulie (p. 4), du support de tige (p. 5), du mât (p. 6), de l'unité de rotation (p. 7 et 8), du mandrin (p. 9) et du serre-tiges (p. 10). Pièces remplaçables de la base MA053 : axe de pivot 55-0083, bague 25-886414, boulon à œil 12-12-2750, écrou 400806, axe du boulon à œil 90-132.")
asm('P016','DR-0119-A-00018 - TABLE MAT TUB. M.V','Table du mât DR-0119-A-00018','DR-0119-A-00018',['P016'],DR[3])
asm('P017','DR-0119-A-00009 - POULIE M.V','Poulie M.V DR-0119-A-00009','DR-0119-A-00009',['P017'],DR[4])
asm('P018','DR-0119-A-00020 - SUPPORT ROD TUB. M.V','Support de tige DR-0119-A-00020','DR-0119-A-00020',['P018'],DR[5])
asm('P019','DR-0119-A-00022 - MAT 110PO TUB. SLIDE V','Mât 110 po DR-0119-A-00022','DR-0119-A-00022',['P019'],DR[6])
asm('P022','Boyles 12HH chuck','Mandrin Boyles 12HH (page 9 du DR-0119)','12HH',['P022'],CHUCK,note='Numéros Atlas Copco (fournisseur) et MIROW en colonnes supplémentaires du manuel.')
asm('P023','A8287 Boyles rod clamp','Serre-tiges Boyles A8287 (page 10 du DR-0119)','A8287',['P023'],CLAMP,note='Numéros Atlas Copco (fournisseur) et MIROW en colonnes supplémentaires du manuel.')

# ----- XHS 96-200 -----
x=[r for r in XHS]
x.append(['p9','',1,'BOYLES 12HH CHUCK (DR-0119, page 9)',{'link':'P022','pseudo':True,'label':'p. 9'}])
asm('P024','96-100 XHS Rotation Unit','Unité de rotation XHS (Usinage X-Spec, dessin C8164, 2023-01-13)','96-200',['P024','P025','P020','P021'],x,
 note="Dessin X-Spec 96-200 (cartouche 96-100, fichier C8164), repris aux pages 7 et 8 du manuel DR-0119 (DR-0117-A-00001). Le moteur Rexroth AA6VM80 et la transmission Fairfield T2A5C43S sont des lignes de la glissière (P014, lignes 22 et 23). Écart de la broche d'entraînement à la broche principale tiré de la chaîne 80-2 de 44 pas.")

data={'id':'lp12-4845','name':'BTI LP12 — foreuse MRI 4845','manufacturer':'Breaker Technology (porteur) ; DR Fabrication (bras, glissière) ; Usinage X-Spec (rotation)',
 'category':'Foreuse souterraine sur porteur articulé','serial':'Unité MRI 4845',
 'document':{'title':'BTI LP12 MRI 4845 — manuels de pièces','reference':'2011076 / GA035 / DR-0119-A-00001 / 96-200','client':'MRI','preparedBy':'Breaker Technology (porteur LP12, cadre 628-2450, faisceau 628-3100) ; DR Fabrication, Val-d\'Or (bras GA035, glissière DR-0119) ; Uni-Draulik (plan hydraulique DR600-MU-HYD-114) ; Pro-Automation (plans électriques PA6371A et PA-UNI) ; Usinage X-Spec (unité de rotation XHS)','sheets':271,'pagePattern':'pages/{sheet}.webp'},
 'specs':[['Porteur','BTI LP12 Base Carrier (Total Equipment Services), manuel 2011076, articulé, cabine ROPS/FOPS ouverte'],['Moteur du porteur','CAT C4.4, filtre à air Donaldson, échappement sous couverture Firwin'],
  ['Pneus','12.00-20, quatre roues motrices hydrauliques'],['Cadre avant','628-2450 « Frame Implement LP12 HDW MPV », 3727,6 lb'],['Bras','GA035 DR Fab : 2 entraînements d\'orientation WDH300, vérins DR-HBU5010 et DR-HBU4030'],
  ['Glissière','DR-0119-A-00001 : mât tubulaire 110 po à guidage en V, vérin d\'avance 3 × 41 po, 2 stingers'],['Rotation','XHS X-Spec 96-200, moteur Rexroth AA6VM80, transmission Fairfield T2A5C43S, chaîne 80-2 de 44 pas'],
  ['Serrage','Mandrin et serre-tiges Boyles 12HH'],['Groupe de forage','Moteur électrique, pompes en tandem, refroidisseur à deux ventilateurs, panneau UNI-DRILL, pompe à eau triplex']],
 'weights':[['Cadre avant 628-2450','3727,6 lb'],['Boîtier XHS 96-201','156,085 lb'],['Tambour du treuil 206-017','84,608 lb']],
 'sheetTitles':{},'root':'P001','assemblies':A,'documents':DOCS}
st={'P001':'Plan hydraulique DR600-MU-HYD-114, page 1','P002':'Plan hydraulique, page 2 (traction et positionnement)','P003':'Cadre avant 628-2450'}
for i in range(10): st['P%03d'%(4+i)]=f'Bras GA035, page {i+1}'
for i in range(10): st['P%03d'%(14+i)]=f'Glissière DR-0119, page {i+1}'
st['P024']='Rotation XHS 96-200, page 1';st['P025']='Rotation XHS 96-200, page 2';st['P026']='Faisceau 628-3100, page 1';st['P027']='Faisceau 628-3100, page 2'
st['P028']='Porteur LP12 2011076, liste principale (p. 3)'
for pn,c in CAR.items():
    sh=c['sheets']
    for k,s in enumerate(sh):
        man=int(s[1:])-25
        st[s]=f"{FR[pn]} : {'dessin' if k%2==0 else 'liste'}{'' if len(sh)==2 else ' '+str(k//2+1)} (p. {man})"
st['P231']='Schéma hydraulique 628-2440';st['P232']='Schéma hydraulique du circuit de translation 628-2441'
for i in range(5): st['P%03d'%(233+i)]=f'Schéma électrique 628-3095, feuille {i+1}'
for i in range(17): st['P%03d'%(238+i)]=f'Plans électriques PA-UNI, feuille {i+1} de 17'
for i in range(17): st['P%03d'%(255+i)]=f'Plans électriques PA6371A, feuille {i+1} de 17'
st.update({
 'P001':'Plan hydraulique DR600-MU-HYD-114 (Uni-Draulik), page 1/3 : groupe moteur électrique 125 HP et pompes, distributeur de forage, rotation, lubrification de la transmission, refroidisseur, réservoir',
 'P002':'Plan hydraulique DR600-MU-HYD-114 (Uni-Draulik), page 2/3 : traction et positionnement (pattes, tractions, bras, table, mât, stinger, eau et mélangeur)',
 'P231':'Schéma hydraulique 628-2440 : circuit ouvert de la direction et des équipements','P232':'Schéma hydraulique 628-2441 : circuit fermé de translation',
 'P233':'Schéma électrique 628-3095, feuille 1/5 : batteries et coupe-batterie, alternateur, démarreur et préchauffage, alimentation du moteur CAT (ECM), arrêt d\'urgence, klaxon, frein de stationnement (échelons 1 à 40)',
 'P234':'Schéma électrique 628-3095, feuille 2/5 : phares et feux de gabarit, pompe de remplissage d\'huile hydraulique, électrovannes de rapport 4RM, alarme sonore, contrôleur IQAN-MD3 (échelons 41 à 80)',
 'P235':'Schéma électrique 628-3095, feuille 3/5 : alarme de recul, électrovannes de cylindrée de la pompe 4RM, module Smart Drive Easy Plus, pédales électroniques, capteurs de pression (échelons 81 à 120)',
 'P236':'Schéma électrique 628-3095, feuille 4/5 : valves de contrôle de traction, capteurs de vitesse des roues, module Smart Drive, capteur de position de la direction (échelons 121 à 160)',
 'P237':'Schéma électrique 628-3095, feuille 5/5 : tableau des fils, pièces sans dessin, brochages des connecteurs, minuterie du graissage du porteur'})
UNI=['Panneau HPU : vues, plaques signalétiques','Panneau secondaire : vues','Liste du matériel du panneau principal','Puissance 600 V : sectionneur, démarreur progressif du moteur 150 HP, transformateur 5 kVA, défaut à la terre, marche, arrêt et arrêt d\'urgence','Transducteur de tension, alimentations 24 V c.c., ventilateurs','Panneau HMI (IFM CR1201), communication CAN Scanreco, acquisition Logixs','Boucles d\'arrêt d\'urgence, télécommande G3 Scanreco, chargeurs de batteries','CTRL1, câble ST : entrées','CTRL1, câble ST : sorties','CTRL1, câble EX : entrées','CTRL1, câble EX : sorties','CTRL2 : entrées','CTRL2 : sorties','Connecteurs : HMI et panneau principal','Connecteurs : câbles CJACK et W106','Connecteurs : câble W52, capteur Temposonic','Liste des câbles']
PA=['Vues des panneaux, plaques signalétiques','Liste du matériel','Liste du matériel (suite)','Puissance 600 V, démarreur progressif du moteur 125 HP, transformateur 5 kVA, défaut à la terre, marche et arrêt','Transducteur de tension, alimentations 24 V c.c., ventilateurs','Batterie 12 V et commutateur principal, convertisseur 12-24 V, éclairage, arrêts d\'urgence, extinction, télécommande Scanreco','Panneau HMI, communication Scanreco, arrêt du diesel, acquisition Logixs','CTRL1, câble ST : entrées','CTRL1, câble ST : sorties','CTRL1, câble EX : entrées','CTRL1, câble EX : sorties','CTRL2 : entrées','CTRL2 : sorties','Connecteurs : HMI','Connecteurs : CJACK et CL6','Connecteurs : W52, Temposonic, W106','Liste des câbles']
for i,t in enumerate(UNI): st['P%03d'%(238+i)]=f'Plans électriques PA-UNI, feuille {i+1}/17 : {t}'
for i,t in enumerate(PA): st['P%03d'%(255+i)]=f'Plans électriques PA6371A, feuille {i+1}/17 : {t}'
st=dict(sorted(st.items()))
data['sheetTitles']=st
P1=A['P001']
N1={'5': "Hors liste : relevé sur les photos de la MRI 4845 envoyées par le client. Châssis gris posé sur les pions 626-9422 du cadre avant et verrouillé par les 4 verrous 625-8217 du manuel 2011076 ; plancher gris foncé à bandes réfléchissantes, caissons latéraux rouges « Machines Roger », garde-boue gris des roues avant, seconde bouteille du système d'extinction et pompe à main rouge.", '6': "Hors liste : relevé sur les photos de la MRI 4845 envoyées par le client. Moteur électrique bleu monté en travers de la cassette : capot du ventilateur à grille perforée du côté gauche, boîte à bornes sur le dessus, cloche d'accouplement en aluminium et deux pompes noires en tandem vers le côté droit.", '7': "Hors liste : relevé sur les photos de la MRI 4845 envoyées par le client. Pompe triplex en aluminium avec garde rouge de l'accouplement, sur un support gris du côté droit, entraînée par moteur hydraulique.", '8': "Hors liste : relevé sur les photos de la MRI 4845 envoyées par le client. Refroidisseur surélevé sur un support gris, du côté droit : la grille donne vers l'extérieur (côté droit), les deux ventilateurs vers l'intérieur de la machine.", '9': "Hors liste : relevé sur les photos de la MRI 4845 envoyées par le client. Armoire inox à toit débordant, du côté gauche : arrêt d'urgence, boutons, clavier du variateur, sectionneur principal, hublot et prise inclinée ; boîtier inox du récepteur de la télécommande sur un poteau à l'avant.", '10': 'Hors liste : relevé sur les photos de la MRI 4845 envoyées par le client. Réservoir rouge du côté droit, deux têtes de filtre en aluminium sur le dessus, écusson « Machines Roger » sur la face avant et boîte grise du chargeur de batterie sur la face extérieure.', '11': 'Hors liste : relevé sur les photos de la MRI 4845 envoyées par le client. Banc de distributeurs à leviers posé sur la dalle du bras, du côté droit, et bloc collecteur noir sur la cassette ; boyaux sous gaine spiralée vers la tête de rotation.'}
for r in P1['parts']:
    if r[0] in N1: r[4]['note']=N1[r[0]]
    if r[0]=='7': r[3]=r[3].replace('TRIPLEX INOX','TRIPLEX')
P1['note']="Regroupement ajouté pour le site : la machine complète n'a pas de liste dans les documents reçus. Pages 1 et 2 : plan hydraulique DR600-MU-HYD-114 (Uni-Draulik, S. Robitaille, 2022-10-27 ; page 2 : « traction and positionning »). Lignes 5 à 11 : équipement de la cassette de forage que les listes ne détaillent pas ; il figure au plan hydraulique et aux plans électriques PA-UNI, et sa forme est relevée sur les photos de la MRI 4845. Position de transport, comme sur les photos : mât couché du côté droit de la machine, incliné d'environ 7,5° vers l'avant, tête de rotation reculée sous le mandrin, stabilisateurs relevés."
P1['parts']+=[['12','',2,'VÉRIN STABILISATEUR ARRIÈRE (tube vertical au coin avant de la cabine)',{'note':PHOTO+" Vérin noir debout de chaque côté du porteur, devant le montant avant de la cabine, pied près du sol ; le distributeur des pattes du plan hydraulique a quatre sections (deux stabilisateurs avant, deux arrière)."}],
 ['13','',2,"NUMÉRO D'UNITÉ « MRI4845 » (lettrage sur les flancs du cadre avant)",{'note':PHOTO+" Lettrage noir sur les deux flancs en V du cadre avant, au-dessus de l'avertissement d'articulation."}]]
P1['note']=P1['note'].replace('Lignes 5 à 11','Lignes 5 à 13')
# le treuil et sa vis d'enroulement : la vis est une ligne du treuil
for r in P1['parts']:
    if r[0]=='4': r[4]['no3d']=True; r[4]['note']="Treuil de câble du manuel GA035 (pages 9 et 10) : il n'apparaît pas sur les photos de la MRI 4845, il n'est donc pas posé sur la machine ; son assemblage et sa vis d'enroulement s'ouvrent par ce renvoi."
for r in A['P012']['parts']:
    if '206-019' in r[1] or 'WINDING SCREW' in r[3].upper(): r[4]['link']='P013'
json.dump(data,open(SORTIE,'w'),ensure_ascii=False,indent=1)
for k,v in A.items(): print(k,len(v['parts']))
for dd in DOCS: print(dd['id'],len(dd['parts']))
print(len(A),'assemblages',sum(len(v['parts']) for v in A.values()),'lignes')
