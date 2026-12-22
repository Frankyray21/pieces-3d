# Montage d'un film : étalonnage, halo, textes et compteurs incrustés, musique.
#   python3 montage.py <id> images.mp4 musique.wav sortie.mp4 [image,image… → planche d'essai au lieu du film]
import os, sys, subprocess, math, numpy as np, cv2, json
from PIL import Image, ImageDraw, ImageFont
W,H,FPS,N=1920,1080,24,720; POL='/tmp/pol/b%d.ttf'
ID,SRC,WAV,OUT=sys.argv[1:5]; ESSAI=[int(q) for q in sys.argv[5].split(',')] if len(sys.argv)>5 else None
F={ # nom, fabricant, fiche (données du catalogue), couleur, pièces du modèle, refait par Opus 5.6
'stm-1500':('STM-1500','USINAGE MARCOTTE',['Moteur électrique · 125 HP, 575 V','Tête Boyles · 1 200 tr/min max','Treuil · 10 000 pi de câble','Avance à vérin « top feed »'],(255,150,40),701,1),
'dr1500-u':('DR1500-U','DR FABRICATION',['Groupe hydraulique · 125 HP','Tête de forage XBH 91-100','Mandrin Boyles 12HH','Treuil XW-2100'],(60,240,175),773,1),
'dr600-mu':('DR600-MU','DR FABRICATION',['Moteur électrique · 100 HP, 600 V','Diesel Hatz pour les déplacements','Mât de 102 po','Commande à distance, écran tactile'],(180,115,255),615,1),
'epiroc-diamec-u6':('DIAMEC SMART 6','EPIROC',['Rotation · 1 640 tr/min','Avance · 65 kN','Groupe électrique · 90 kW','Manipulateur de tiges RHS'],(80,170,255),43,1),
'lp12-4845':('BTI LP12','FOREUSE MRI 4845',['Porteur articulé · moteur CAT C4.4','Mât tubulaire · 110 po','Rotation XHS X-Spec 96-200','Mandrin et serre-tiges 12HH'],(255,70,70),3773,0),
'cubex-mri-5200':('CUBEX 5200','MACHINES ROGER INTERNATIONAL',['Moteur électrique · 115 HP','Air requis · 700 CFM à 90 PSI','Pression d’air max. · 350 PSI','Compresseur dans la foreuse'],(255,110,35),462,1),
'cubex-mri-6200':('CUBEX 6200','MACHINES ROGER INTERNATIONAL',['Foreuse ITH sur chenilles','Air fourni par compresseur externe','Plaque principale · 7/8 po d’acier','Réservoir hydraulique · 830 lb'],(60,205,255),371,1),
'du311':('DU311-TVK','SANDVIK',['Groupe de pompage · 60 HP, 575 V','Diesel Deutz D914L04','Tête de rotation RH6230-A','Surpresseur d’air Le Roi'],(255,215,60),2341,0),
'du311-std':('DU311','SANDVIK',['Groupe de pompage · 60 HP, 575 V','Diesel Mercedes 904 · 174 HP','Avance de 6 pi, carrousel de tiges','Tête de rotation RH6230-A'],(255,85,200),7607,0)}
NOM,FAB,FICHE,COL,NP,REF=F[ID]; ITH=ID.startswith(('cubex','du')); LT=20. if ITH else (21. if ID=='stm-1500' else 24.)
C=np.array(COL[::-1],np.float32)  # BGR
TXT=os.environ.get('SANS_TEXTE')!='1'   # SANS_TEXTE=1 : animation seule, ni titre ni compteur
def pol(w,t): return ImageFont.truetype(POL%w,t)
def lisse(a,b,x): t=min(1,max(0,(x-a)/(b-a))); return t*t*(3-2*t)
def texte(s,f,esp=0):
    """Masque du texte (uint8) avec interlettrage."""
    xs=[];x=0
    for c in s: xs.append(x); x+=f.getlength(c)+esp
    a,d=f.getmetrics(); m=Image.new('L',(int(x-esp)+24,a+d+12)); dr=ImageDraw.Draw(m)
    for c,q in zip(s,xs): dr.text((12+q,6),c,font=f,fill=255)
    return np.asarray(m)
CACHE={}
def T(s,w,t,esp=0):
    k=(s,w,t,esp)
    if k not in CACHE: CACHE[k]=texte(s,pol(w,t),esp)
    return CACHE[k]
def pose(im,m,x,y,col,a,larg=1.):
    """Pose un masque à (x, y), opacité a, découvert de gauche à droite sur la fraction larg."""
    if a<=0 or larg<=0 or not TXT: return
    x,y=int(round(x)),int(round(y)); h,w=m.shape; w=max(1,int(w*min(1,larg))); x0,y0=max(0,x),max(0,y); x1,y1=min(W,x+w),min(H,y+h)
    if x1<=x0 or y1<=y0: return
    r=im[y0:y1,x0:x1].astype(np.float32); k=(m[y0-y:y1-y,x0-x:x1-x].astype(np.float32)*(a/255))[...,None]; im[y0:y1,x0:x1]=(r*(1-k)+np.asarray(col,np.float32)*k).astype(np.uint8)
OMB={}
def poseO(im,m,x,y,col,a,larg=1.):
    """Texte avec une ombre douce, pour rester lisible sur une image claire ou chargée."""
    k=id(m)
    if k not in OMB: g=cv2.copyMakeBorder(m,24,24,24,24,cv2.BORDER_CONSTANT,value=0); OMB[k]=(cv2.convertScaleAbs(cv2.GaussianBlur(cv2.dilate(g,np.ones((5,5),np.uint8)),(0,0),8),alpha=1.15),m)
    pose(im,OMB[k][0],x-24,y-22,(0,0,0),a*.72,larg); pose(im,m,x,y,col,a,larg)
def trait(im,x0,y0,x1,y1,col,a):
    x0,x1,y0,y1=[int(round(v)) for v in(x0,x1,y0,y1)]
    if a<=0 or x1<=x0 or y1<=y0 or not TXT: return
    r=im[y0:y1,x0:x1].astype(np.float32); im[y0:y1,x0:x1]=(r*(1-a)+np.asarray(col,np.float32)*a).astype(np.uint8)
BL=(245,248,250)
yy,xx=np.mgrid[0:H,0:W].astype(np.float32); rr=((xx/W-.5)**2*1.1+(yy/H-.5)**2*1.25); VIG=(np.clip(1.06-rr*.95,.45,1.0)*256).astype(np.uint16)[...,None]
BAS=np.clip((yy-H*.52)/(H*.48),0,1)**1.3; GAU=np.clip(1-xx/(W*.44),0,1)**1.4
if not TXT: BAS*=0; GAU*=0
g=np.random.default_rng(1); GRAIN=[cv2.resize(g.normal(0,3.0,(H//2*1,W//2*1)).astype(np.float32),(W,H),interpolation=cv2.INTER_LINEAR)[...,None].astype(np.int16) for _ in range(6)]
# courbe : noirs plus denses, un peu de contraste
x=np.arange(256)/255.; LUT=np.clip(((x**1.10)*(1-.30)+.30*(x*x*(3-2*x)))*1.05*255,0,255).astype(np.uint8)
def halo(im,force):
    p=cv2.resize(im,(W//4,H//4),interpolation=cv2.INTER_AREA).astype(np.float32); s=np.clip(p-168,0,None)*1.6; force/=1+max(0.,float(s.mean())-4)/9   # grandes plages claires : halo retenu
    b=cv2.GaussianBlur(s,(0,0),4)*.55+cv2.GaussianBlur(s,(0,0),16)*.55; b+=cv2.resize(cv2.GaussianBlur(cv2.resize(s,(W//16,H//16),interpolation=cv2.INTER_AREA),(0,0),12),(W//4,H//4))*.5
    return cv2.resize(np.clip(b*force,0,255).astype(np.uint8),(W,H),interpolation=cv2.INTER_LINEAR)
def image(im,f):
    if im.shape[1]!=W: im=cv2.resize(im,(W,H),interpolation=cv2.INTER_CUBIC)
    # onde de choc : décalage des couleurs aux coupes fortes
    ch=max(math.exp(-(f-241)/4.) if f>=241 else 0,math.exp(-(f-553)/5.) if f>=553 else 0,.55*lisse(405,470,f)*(1-lisse(490,515,f)))
    if ch>.04:
        for k,s in((2,1+.010*ch),(0,1-.010*ch)):
            M=np.float32([[s,0,W/2*(1-s)],[0,s,H/2*(1-s)]]); im[...,k]=cv2.warpAffine(im[...,k],M,(W,H),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    im=cv2.add(im,halo(im,1.0 if f>384 else .75)); im=cv2.LUT(im,LUT)
    gr=cv2.cvtColor(cv2.cvtColor(im,cv2.COLOR_BGR2GRAY),cv2.COLOR_GRAY2BGR); im=cv2.addWeighted(im,1.16,gr,-.16,0)
    im=((im.astype(np.uint16)*VIG)>>8).clip(0,255).astype(np.uint8)
    # --- A : l'éveil
    for s,a,b in(('SOUS LA FORÊT BORÉALE…',10,47),('…UNE MACHINE S’ÉVEILLE',57,95)):
        k=lisse(a,a+12,f)*(1-lisse(b-8,b,f))
        if k>0: m=T(s,500,50,14); pose(im,m,(W-m.shape[1])/2+(f-a)*.25,H*.80,BL,k*.92)
    # --- B : compteur de pièces
    if 100<=f<=240:
        k=lisse(100,112,f)*(1-lisse(236,240,f)); n=int(round(NP*lisse(122,232,f))); s=f'{n:,}'.replace(',',' ')
        poseO(im,T(s,700,120,2),92,H-262,BL,k); poseO(im,T('PIÈCES EN PLACE' if n>1 else 'PIÈCE EN PLACE',500,34,7),98,H-122,COL[::-1],k); trait(im,110,H-74,110+520,H-71,(90,90,90),k*.6); trait(im,110,H-75,110+520*n/NP,H-70,COL[::-1],k)
    # --- C : la fiche
    if 252<=f<=384:
        k=lisse(252,262,f)*(1-lisse(376,384,f)); im=(im*(1-(GAU*.8*k)[...,None])).astype(np.uint8)
        t=100 if len(NOM)<11 else 84; poseO(im,T(NOM,700,t,2),80,H*.50-130,BL,k,lisse(252,268,f)); poseO(im,T(FAB,500,34,8),86,H*.50-6,COL[::-1],k,lisse(258,276,f)); trait(im,98,H*.50+52,98+430*lisse(262,280,f),H*.50+55,COL[::-1],k)
        for i,l in enumerate(FICHE):
            a=272+i*12; q=lisse(a,a+10,f); poseO(im,T(l,500,38,1),86-30*(1-q),H*.50+78+i*54,BL,k*q)
    # --- D : la plongée
    if 408<=f<=552:
        k=lisse(408,418,f)*(1-lisse(547,552,f)); u=min(1,max(0,((f-385)/167-.10)/.72)); u=u**2.1*(3.1-2.1*u) if u<1 else 1; d=LT*min(1,u); s=f'{d:.1f}'.replace('.',','); m=T(s,700,150,0); mm=T('m',500,70)
        poseO(im,m,W-210-m.shape[1],H-290,BL,k); poseO(im,mm,W-200,H-218,COL[::-1],k); mt=T('DANS LE ROC',500,34,8); poseO(im,mt,W-120-mt.shape[1],H-124,BL,k*.9)
        for i in range(25): trait(im,W-74,H*.16+i*H*.026,W-(50 if i%5 else 36),H*.16+i*H*.026+2,BL,k*(.9 if i/24<=d/LT else .25))
        y=H*.16+24*H*.026*d/LT; trait(im,W-92,y-2,W-30,y+3,COL[::-1],k)
        if f>=508: q=lisse(508,520,f); s='MARTEAU FOND-DE-TROU' if ITH else 'COURONNE AU DIAMANT'; poseO(im,T(s,700,62,4),80,H-172,BL,k*q,q); poseO(im,T('L’air fait frapper le taillant sur le roc' if ITH else 'La carotte monte dans le tube',500,34,2),84,H-96,COL[::-1],k*q,lisse(516,532,f))
    # --- E : le titre
    if f>=598:
        k=lisse(598,612,f); im=(im*(1-(BAS*.80*k)[...,None])).astype(np.uint8); esp=int(26-14*lisse(598,660,f)); t=230 if len(NOM)<9 else 200 if len(NOM)<11 else 170
        kk=(f-600)/110; m=T(NOM,700,t,6); sc=1.12-.12*lisse(598,622,f)+.02*kk; mw,mh=int(m.shape[1]*sc),int(m.shape[0]*sc); M=cv2.resize(m,(mw,mh),interpolation=cv2.INTER_LINEAR); X,Y=(W-mw)/2,H*.735-mh/2
        B=120; lu=cv2.GaussianBlur(cv2.resize(cv2.copyMakeBorder(M,B,B,B,B,cv2.BORDER_CONSTANT,value=0),((mw+2*B)//4,(mh+2*B)//4),interpolation=cv2.INTER_AREA),(0,0),7); pose(im,cv2.resize(lu,(mw+2*B,mh+2*B)),X-B,Y-B,COL[::-1],k*.65)
        pose(im,M,X,Y,BL,k)
        c=(f-618)/42*(mw+500)-250   # reflet qui traverse le titre
        if -250<c<mw+250: b=np.exp(-((np.arange(mw)[None]-c-(np.arange(mh)[:,None]*-.35))/70.)**2); pose(im,(M*b).astype(np.uint8),X,Y,COL[::-1],k)
        q=lisse(612,628,f); m=T(FAB,500,46,16); pose(im,m,(W-m.shape[1])/2,H*.845,COL[::-1],q)
        q=lisse(634,650,f); s='CATALOGUE ÉQUIPEMENT 3D'+('  ·  MODÈLE 3D FAIT PAR OPUS 5.6' if REF else ''); m=T(s,500,28,6); pose(im,m,(W-m.shape[1])/2,H*.912,(215,220,225),q*.9)
    # éclairs, fondus, grain
    e=max(.9*math.exp(-(f-241)/2.2) if f>=241 else 0,1.*math.exp(-(f-553)/3.) if f>=553 else 0,.7*math.exp(-(f-600)/2.) if f>=600 and TXT else 0,.8*lisse(544,552,f) if f<=552 else 0)
    if e>.02: im=cv2.add(cv2.convertScaleAbs(im,alpha=1+.5*e),np.broadcast_to(((255-(255-C)*.45)*e*.8).astype(np.uint8),im.shape).copy())   # éclair ajouté, sans voile gris
    v=lisse(0,14,f)*(1-lisse(700,719,f))
    im=np.clip(im.astype(np.int16)+GRAIN[f%6],0,255).astype(np.uint8)
    return im if v>=1 else (im*v).astype(np.uint8)
def lit(vf=None,ss=0): return subprocess.Popen(['ffmpeg','-v','error']+(['-ss',str(ss)] if ss else [])+['-i',SRC]+(['-frames:v','1'] if vf else [])+['-f','rawvideo','-pix_fmt','bgr24','-'],stdout=subprocess.PIPE)
def une(p,w=W,h=H): b=p.stdout.read(w*h*3); return np.frombuffer(b,np.uint8).reshape(h,w,3).copy() if len(b)==w*h*3 else None
if __name__=='__main__':
    if ESSAI:
        ims=[]
        for f in ESSAI: p=lit(True,(f-1)/FPS+.004); ims.append(cv2.resize(image(une(p),f),(960,540),interpolation=cv2.INTER_AREA))
        while len(ims)%3: ims.append(np.zeros_like(ims[0]))
        cv2.imwrite(OUT,np.vstack([np.hstack(ims[i:i+3]) for i in range(0,len(ims),3)]),[1,88]); sys.exit()
    from multiprocessing import Pool
    p=lit(); s=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i',WAV,'-c:v','libx264','-preset','medium','-crf','20','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-vf','scale=out_color_matrix=bt709','-c:a','aac','-b:a','256k','-movflags','+faststart','-t','30',OUT],stdin=subprocess.PIPE)
    cv2.setNumThreads(1)
    def src():
        for f in range(1,N+1):
            im=une(p)
            if im is None: break
            yield im,f
    with Pool(4) as P:
        lot=[]
        def vide(l):
            for r in P.starmap(image,l): s.stdin.write(r.tobytes())
        for q in src():
            lot.append(q)
            if len(lot)==24: vide(lot); lot=[]
        if lot: vide(lot)
    s.stdin.close(); s.wait(); print('ok',OUT)
