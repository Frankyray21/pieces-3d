# Film long sans aucun texte : images 1-384 du premier film, tableaux mécaniques, puis images 385-720 du premier film.
#   python3 montage_long.py <id> images.mp4 musique.wav sortie.mp4 coupes [image,image… → planche d'essai]
#   coupes : première image de chaque tableau dans la partie mécanique, puis son nombre d'images (ex. 1,217,457,649,889,1057,1248)
import os,sys
os.environ['SANS_TEXTE']='1'; CO=[int(q) for q in sys.argv[5].split(',')]; ES=sys.argv[6:7]; sys.argv=sys.argv[:5]+ES
from montage import *
NM=CO.pop(); TOT=720+NM
def meca(im,f):
    im=cv2.add(im,halo(im,.62)); im=cv2.LUT(im,LUT); gr=cv2.cvtColor(cv2.cvtColor(im,cv2.COLOR_BGR2GRAY),cv2.COLOR_GRAY2BGR); im=cv2.addWeighted(im,1.12,gr,-.12,0); im=((im.astype(np.uint16)*VIG)>>8).clip(0,255).astype(np.uint8)
    a=max(c for c in CO if c<=f); b=min([c for c in CO if c>f]+[NM+1]); k=lisse(-1,7,f-a)*(1-.85*lisse(-7,0,f-b))   # passage au noir très court entre deux tableaux
    im=(im*k).astype(np.uint8) if k<1 else im
    return np.clip(im.astype(np.int16)+GRAIN[f%6],0,255).astype(np.uint8)
def tout(im,f):
    if im.shape[1]!=W: im=cv2.resize(im,(W,H),interpolation=cv2.INTER_CUBIC)
    return image(im,f) if f<=384 else meca(im,f-384) if f<=384+NM else image(im,f-NM)
if __name__=='__main__':
    if ESSAI:
        ims=[cv2.resize(tout(une(lit(True,max(0,(f-1)/FPS-.004))),f),(960,540),interpolation=cv2.INTER_AREA) for f in ESSAI]
        while len(ims)%4: ims.append(np.zeros_like(ims[0]))
        cv2.imwrite(OUT,np.vstack([np.hstack(ims[i:i+4]) for i in range(0,len(ims),4)]),[1,88]); sys.exit()
    from multiprocessing import Pool
    p=lit(); s=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i',WAV,'-c:v','libx264','-preset','medium','-crf','20','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-vf','scale=out_color_matrix=bt709','-c:a','aac','-b:a','256k','-movflags','+faststart','-t',f'{TOT/FPS:.3f}',OUT],stdin=subprocess.PIPE); cv2.setNumThreads(1)
    with Pool(4) as Q:
        f=1
        while f<=TOT:
            lot=[]
            while len(lot)<24 and f<=TOT: lot.append((une(p),f)); f+=1
            for r in Q.starmap(tout,lot): s.stdin.write(r.tobytes())
    s.stdin.close(); s.wait(); print('ok',OUT)
