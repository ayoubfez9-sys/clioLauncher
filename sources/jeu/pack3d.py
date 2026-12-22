"""modèle temps réel d'El Silbón -> assets3d.json (maillage, squelette, textures, profondeurs)"""
import numpy as np,json,base64,io,sys,os,cv2
from PIL import Image
R=(sys.argv[1] if len(sys.argv)>1 else '/home/claude/b3d/rt')+'/'; b64=lambda b:base64.b64encode(b).decode(); out={'img':{},'meta':{}}
def webp(a,**k): b=io.BytesIO(); Image.fromarray(a).save(b,'WEBP',method=6,**k); return b.getvalue()
L=lambda n:np.load(R+n+'.npy').astype(np.float32)
rig=json.load(open(R+'rig.json')); v=np.load(R+'vert.npy'); ix=np.load(R+'idx.npy')
buf=np.zeros(len(v),dtype=[('p','<i2',4),('u','<u2',2)]); buf['p'][:,:3]=np.round(np.clip(v[:,:3],-1,1)*32767); buf['u'][:,0]=np.round(np.clip(v[:,3],0,1)*65535); buf['u'][:,1]=np.round(np.clip(1-v[:,4],0,1)*65535)
h=np.load(R+'hair.npy'); n=min(760,len(h)); h=h[np.random.RandomState(3).permutation(len(h))[:n]][:,[0,1,2,4,6,8]]; rig['hairK']=6; hb=np.round(np.clip(h,-2,2)*16000).astype('<i2').tobytes()
out['geo']={'rig':rig,'v':b64(buf.tobytes()),'i':b64(ix.astype('<u2').tobytes()),'h':b64(hb)}
def add(k,b,**m): out['img'][k]=b64(b); out['meta'][k]=m; print(k,len(b)//1024,'Ko')
c=L('col'); add('sk_col',webp((np.clip(c,0,1)**(1/2.2)*255+.5).astype(np.uint8),quality=86))
nn=L('nor'); H=nn.shape[0]; mk=np.zeros((H,H),np.uint8)   # flou léger du tissage (sac, vêtements) : évite les rayures
for k in ('sack','chest','shL','shR','hpL','hpR','hat'):
    v0,_,i0,nI=rig['parts'][k]; t=ix[i0:i0+nI].reshape(-1,3)+v0; uv=np.stack([v[:,3],1-v[:,4]],1)[t]*H; cv2.fillPoly(mk,[q for q in np.round(uv).astype(np.int32)],255) if False else [cv2.fillConvexPoly(mk,q,255) for q in np.round(uv).astype(np.int32)]
bl=cv2.GaussianBlur(nn,(0,0),3.2); m=(cv2.dilate(mk,np.ones((3,3)))/255.*.72)[...,None]; nn=nn*(1-m)+bl*m
add('sk_nor',webp((np.clip(nn,0,1)*255+.5).astype(np.uint8),quality=80))
ao=L('ao')[...,0]; ao=cv2.bilateralFilter(ao,5,.15,2); ro=L('rou')[...,0]; me=L('met')[...,0]; add('sk_orm',webp((np.clip(np.stack([ao,ro,me],-1),0,1)*255+.5).astype(np.uint8),quality=84))
cams=json.load(open('cams3d.json'))
for k,f in (('d_bur','dep_bur'),('d_c3','dep_c3'),('d_c5','dep_c5')):
    d=np.load('/home/claude/b3d/rt/'+f+'.npy'); d=np.where(d<.05,14,d); lo,hi=np.log2(max(.3,d.min()*.98)),np.log2(d.max()*1.02); q=np.round((np.log2(np.clip(d,.3,None))-lo)/(hi-lo)*255).clip(0,255).astype(np.uint8); add(k,webp(np.repeat(q[...,None],3,-1),lossless=True),dp=[float(hi-lo),float(lo),.05 if k=='d_bur' else .12],**({'cam':cams[k[2:]]} if k!='d_bur' else {}))
json.dump(out,open('assets3d.json','w')); print('géométrie',len(out['geo']['v'])//1024,len(out['geo']['i'])//1024,'total',os.path.getsize('assets3d.json')//1024,'Ko')
