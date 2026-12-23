"""remplace l'affiche du mur gauche dans les couches de la régie : rapport des deux dessins, l'éclairage reste celui du rendu"""
import numpy as np,cv2,sys
from PIL import Image
XW=float(sys.argv[1]); C=(-XW+.012,1.36,1.52); W_,H_=.50,.71; EYE=np.array([0,-1.5,1.3])
lin=lambda f:(np.asarray(Image.open(f).convert('RGB')).astype(np.float32)/255)**2.2
to,tn=lin('tex/poster_41.png'),lin('tex/poster.png'); h,w=to.shape[:2]
def go(n,mode=None,save=True):
    a=np.load(f'final/{n}.npy').astype(np.float32); H,W=848,2048; a0=a
    if a.shape[1]<W: b=np.zeros((H,W,a.shape[2]),np.float32); b[:a.shape[0],:a.shape[1]]=a; a=b
    y,x=np.mgrid[0:H,0:W].astype(np.float32); lo=np.radians((x+.5)/W*140-70); la=np.radians(29-(y+.5)/H*58); d=np.stack([np.sin(lo)*np.cos(la),np.cos(lo)*np.cos(la),np.sin(la)],-1); t=(C[0]-EYE[0])/np.minimum(d[...,0],-1e-4); P=EYE+d*t[...,None]; u=(P[...,1]-C[1])/W_+.5; v=(P[...,2]-C[2])/H_+.5; m=(u>.0)&(u<1)&(v>0)&(v<1)&(d[...,0]<0)
    best=None
    for fu in ((0,1) if mode is None else (mode,)):
        U=(1-u if fu else u); mx=(U*w-.5).astype(np.float32); my=((1-v)*h-.5).astype(np.float32); k=9; A=cv2.remap(cv2.GaussianBlur(to,(k,k),0),mx,my,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); B=cv2.remap(cv2.GaussianBlur(tn,(k,k),0),mx,my,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
        q=np.corrcoef(np.log(a[m][:,:3].ravel()+1e-4),np.log(A[m].ravel()+.02))[0,1]
        if best is None or q>best[0]: best=(q,fu,A,B)
    q,fu,A,B=best; r=np.clip((B+.02)/(A+.02),.05,14); e=cv2.erode(m.astype(np.uint8),np.ones((3,3)))[...,None]; a[...,:3]=np.where(e>0,a[...,:3]*r,a[...,:3]); print(n,'corrélation',round(q,3),'miroir',fu,int(m.sum()),'px')
    if save: np.save(f'final/{n}.npy',a[:a0.shape[0],:a0.shape[1]].astype(np.float16))
    return fu,a
import os,shutil
f,_=go('o_neon',save=False)
for n in ('o_desk','o_neon','o_hallL','o_blk','o_vide','o_air2'):
    if not os.path.exists(f'final41/{n}.npy'): shutil.copy(f'final/{n}.npy',f'final41/{n}.npy')
    shutil.copy(f'final41/{n}.npy',f'final/{n}.npy'); go(n,f)
from tone import tm
a=np.load('final/o_neon.npy').astype(np.float32)[250:560,150:520]; b=np.load('final41/o_neon.npy').astype(np.float32)[250:560,150:520]; cv2.imwrite('nm/reg.jpg',tm(np.hstack([b,a])*2.5,1.)[...,::-1])
