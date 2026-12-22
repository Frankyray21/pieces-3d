# Montage de la version « comment ça marche » : textes repérés sur les pièces, étalonnage et titres de montage.py.
#   python3 montage_meca.py stm-1500 images.mp4 musique.wav sortie.mp4 reperes.json [image,image… → planche d'essai]
# images.mp4 : 1-48 et 505-720 viennent du premier film (images 1-48, 481-552 et 553-696), 49-504 de meca.py.
import sys,json
REP=json.load(open(sys.argv[5],encoding='utf-8')); ES=sys.argv[6:7]; sys.argv=sys.argv[:5]+ES
from montage import *
OR,BU=(40,140,255),(255,150,70)   # BGR : pression, retour
CH={'M1':('L’ÉLECTRICITÉ DEVIENT PRESSION','Mouvement ralenti · intérieur en schéma de principe'),'M2':('L’HUILE PART VERS LA FOREUSE','Trajet des boyaux du modèle'),'M3':('LE VÉRIN AVANCE LA TÊTE','Vérin à deux tubes, l’un dans l’autre · course en accéléré'),'M4':('L’HUILE DEVIENT ROTATION','Mouvement ralenti · boîte et moteur en schéma de principe'),'M5':('LE MANDRIN SERRE LA TIGE','Principe : les ressorts serrent, l’huile desserre')}
def ligne(im,p,q,col,a,e=2):
    x0,x1=sorted((p[0],q[0])); y0,y1=sorted((p[1],q[1])); x0,y0,x1,y1=max(0,int(x0)-8),max(0,int(y0)-8),min(W,int(x1)+9),min(H,int(y1)+9)
    if x1<=x0 or y1<=y0 or a<=0: return
    m=np.zeros((y1-y0,x1-x0),np.uint8); cv2.line(m,(int(p[0]-x0),int(p[1]-y0)),(int(q[0]-x0),int(q[1]-y0)),255,e,cv2.LINE_AA); pose(im,m,x0,y0,col,a)
def disque(im,x,y,r,col,a): m=np.zeros((2*r+5,2*r+5),np.uint8); cv2.circle(m,(r+2,r+2),r,255,-1,cv2.LINE_AA); pose(im,m,x-r-2,y-r-2,col,a)
def repere(im,q,i,f,fin):
    fin=min(fin,q.get('z',fin))   # 'z' : le libellé s'efface avant la fin du plan
    if f<q['a'] or f>fin: return
    x,y=q['xy'][min(i,len(q['xy'])-1)]; x*=W; y*=H; k=lisse(q['a'],q['a']+8,f)*(1-lisse(fin-7,fin,f))*lisse(-10,70,min(x,W-x))*lisse(-10,60,min(y,H-y))
    if k<=.01: return
    u=lisse(q['a'],q['a']+10,f); dx,dy=q['d']; t=T(q['t'],700,44,3); s=T(q['s'],500,32,1) if q['s'] else None; lw=max(t.shape[1],s.shape[1] if s is not None else 0); hb=58+(44 if s is not None else 0)
    o=q.get('o') if isinstance(q.get('o'),(list,tuple)) else (dx*70,-dy*90); X,Y=x+o[0],y+o[1]; Y=min(max(Y,130),H-330)
    if dx>0 and X+lw+30>W-50: X=W-80-lw
    if dx<0 and X-lw-30<50: X=80+lw
    k*=1-lisse(0,60,(X-x)*-dx) if not isinstance(q.get('o'),(list,tuple)) else 1   # le libellé s'efface quand la pièce sort du cadre
    if k<=.01: return
    ligne(im,(x,y),(x+(X-x)*u,y+(Y-y)*u),BL,k*.85); ligne(im,(X,Y),(X+dx*(lw-10)*u,Y),COL[::-1],k*.95,3); disque(im,x,y,6,BL,k); disque(im,x,y,3,COL[::-1],k)
    tx=X if dx>0 else X-lw; poseO(im,t,tx-10,Y-64,BL,k,u)
    if s is not None: poseO(im,s,tx-10,Y+2,COL[::-1],k,lisse(q['a']+4,q['a']+16,f))
def meca(im,f):
    P,R_=next((p,r) for p,r in REP.items() if r['a']<=f<=r['b']); n=int(P[1]); a,b=R_['a'],R_['b']
    im=cv2.add(im,halo(im,.62)); im=cv2.LUT(im,LUT); gr=cv2.cvtColor(cv2.cvtColor(im,cv2.COLOR_BGR2GRAY),cv2.COLOR_GRAY2BGR); im=cv2.addWeighted(im,1.12,gr,-.12,0)
    im=((im.astype(np.uint16)*VIG)>>8).clip(0,255).astype(np.uint8); im=(im*(1-(BAS*.55)[...,None])).astype(np.uint8)
    for q in R_['l']: repere(im,q,f-a,f,b)
    k=lisse(a+2,a+12,f)*(1-lisse(b-6,b,f)); poseO(im,T(str(n),700,150),76,H-236,COL[::-1],k); poseO(im,T(CH[P][0],700,60,4),168,H-190,BL,k,lisse(a+4,a+22,f)); pose(im,T(CH[P][1],500,28,2),170,H-108,(190,196,202),k*.9,lisse(a+12,a+28,f))
    if P!='M5':
        for i,(s,c) in enumerate((('HUILE SOUS PRESSION',OR),('HUILE DE RETOUR',BU))): m=T(s,500,28,4); x=W-90-m.shape[1]; y=H-150+i*44; disque(im,x-14,y+25,8,c,k); pose(im,m,x,y,BL,k*.9)
    for i in range(5): w=(f-a)/(b-a) if i==n-1 else float(i<n-1); trait(im,90+i*352,H-44,90+i*352+332,H-41,(95,95,95),.7); trait(im,90+i*352,H-45,90+i*352+332*w,H-40,COL[::-1],1)
    e=.42*math.exp(-(f-a)/1.8)
    if e>.02: im=cv2.add(cv2.convertScaleAbs(im,alpha=1+.6*e),np.broadcast_to(((255-(255-C)*.5)*e*.7).astype(np.uint8),im.shape).copy())
    return np.clip(im.astype(np.int16)+GRAIN[f%6],0,255).astype(np.uint8)
def eveil(im,f):
    im=cv2.add(im,halo(im,.75)); im=cv2.LUT(im,LUT); im=((im.astype(np.uint16)*VIG)>>8).clip(0,255).astype(np.uint8); im=(im*(1-(BAS*.7)[...,None])).astype(np.uint8); k=lisse(8,18,f)*(1-lisse(42,48,f))
    m=T(NOM,700,150,8); poseO(im,m,(W-m.shape[1])/2,H*.70,BL,k,lisse(8,22,f)); m=T('COMMENT ÇA MARCHE',500,54,16); poseO(im,m,(W-m.shape[1])/2,H*.85,COL[::-1],k,lisse(16,32,f))
    return (np.clip(im.astype(np.int16)+GRAIN[f%6],0,255)*lisse(0,10,f)).astype(np.uint8)
def tout(im,f):
    if im.shape[1]!=W: im=cv2.resize(im,(W,H),interpolation=cv2.INTER_CUBIC)
    if f<=48: return eveil(im,f)
    if f<=504: return meca(im,f)
    im=image(im,f-24); v=1-lisse(700,719,f); return im if v>=1 else (im*v).astype(np.uint8)
if __name__=='__main__':
    if ESSAI:
        ims=[cv2.resize(tout(une(lit(True,(f-1)/FPS+.004)),f),(960,540),interpolation=cv2.INTER_AREA) for f in ESSAI]
        while len(ims)%3: ims.append(np.zeros_like(ims[0]))
        cv2.imwrite(OUT,np.vstack([np.hstack(ims[i:i+3]) for i in range(0,len(ims),3)]),[1,88]); sys.exit()
    from multiprocessing import Pool
    p=lit(); s=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i',WAV,'-c:v','libx264','-preset','medium','-crf','20','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-vf','scale=out_color_matrix=bt709','-c:a','aac','-b:a','256k','-movflags','+faststart','-t','30',OUT],stdin=subprocess.PIPE); cv2.setNumThreads(1)
    with Pool(4) as Q:
        f=1
        while f<=N:
            lot=[]
            while len(lot)<24 and f<=N: lot.append((une(p),f)); f+=1
            for r in Q.starmap(tout,lot): s.stdin.write(r.tobytes())
    s.stdin.close(); s.wait(); print('ok',OUT)
