"""npy -> webp (gamma 2.4, échelle par image) + mp3 -> assets.json (base64)"""
import numpy as np,cv2,sys,json,base64,subprocess,os,glob
D=sys.argv[1]; G=2.4; out={'img':{},'snd':{},'meta':{}}
from PIL import Image
import io
L=lambda n:np.load(f'/home/claude/b3d/{D}/{n}.npy').astype(np.float32)
def enc(a,q=78,pct=99.7,scale=None,floor=.02):
    rgb=np.maximum(a[...,:3],0); s=scale or 1/max(floor,np.percentile(rgb.max(-1),pct)); y=(np.clip(rgb*s,0,1)**(1/G)*255+.5).astype(np.uint8)
    if a.shape[2]==4: 
        al=np.clip(a[...,3:],0,1); un=np.where(al>.004,rgb/np.maximum(al,.004),0); y=(np.clip(un*s,0,1)**(1/G)*255+.5).astype(np.uint8); y=np.concatenate([y,(al*255).astype(np.uint8)],-1)
    b=io.BytesIO(); Image.fromarray(y).save(b,'WEBP',quality=q,method=5,alpha_quality=80); return b.getvalue(),float(s)
def add(n,data,**m): out['img'][n]=base64.b64encode(data).decode(); out['meta'][n]=m; return len(data)
T=0
d=L('o_desk'); H,W=d.shape[:2]
for n in ('desk','neon','air','blk'): b,s=enc(L('o_'+n+('2' if n=='air' and os.path.exists(f'/home/claude/b3d/{D}/o_air2.npy') else '')),90 if n!='blk' else 84); T+=add(n,b,s=s)
hl,hr=L('o_hallL'),L('o_hallR'); h=np.zeros_like(d); h[:,:hl.shape[1]]=hl; h[:,W-hr.shape[1]:]=hr; b,s=enc(h,88); T+=add('hall',b,s=s)
m=np.clip(L('o_mask'),0,1); io_=io.BytesIO(); Image.fromarray((m*255+.5).astype(np.uint8)).save(io_,'WEBP',lossless=True); T+=add('mask',io_.getvalue())
# atlas des découpes ; rect source en degrés (lon0,lon1,lat0,lat1)
R=dict(shLd=(-61,-35,-29,29),shLn=(-61,-35,-29,29),shRd=(35,61,-29,29),shRn=(35,61,-29,29),vd=(16,34,6,21),vn=(16,34,6,21),ghostd=(4,40,-29,10),ghostn=(4,40,-29,10),**{f'fan{l}{i}':(-30,-18,-11,3) for l in 'dn' for i in range(4)})
P={n:L('o_'+n)[...,:3] for n in R}; pad=4; x=y=rowh=0; AW=max(1024,int(8*P['shLd'].shape[1]*.64)); pos={}
for n in sorted(P,key=lambda n:-P[n].shape[0]):
    h_,w_=P[n].shape[:2]
    if x+w_+pad>AW: x=0;y+=rowh+pad;rowh=0
    pos[n]=(x,y); x+=w_+pad; rowh=max(rowh,h_)
AH=y+rowh; A=np.zeros((AH,AW,3),np.float32); rects={}
grp={'d':['shLd','shRd','vd','ghostd']+[f'fand{i}' for i in range(4)],'n':['shLn','shRn','vn','ghostn']+[f'fann{i}' for i in range(4)]}
sc={}
for n in P:
    k=n.rstrip('0123') if n.startswith('fan') else n; g=[q for q in P if (q.rstrip('0123') if q.startswith('fan') else q)==k]; s=1/max(.02,np.percentile(np.stack([P[q].max(-1) for q in g]),99.8 if n not in('boboE','miraE') else 99.98)); sc[n]=float(s); x,y=pos[n]; h_,w_=P[n].shape[:2]; A[y:y+h_,x:x+w_]=np.clip(P[n]*s,0,1)
    rects[n]=[x/AW,y/AH,w_/AW,h_/AH,*R[n],float(s)]
b,_=enc(A,90,scale=1.0); T+=add('atlas',b,r=rects); print('atlas',AW,AH,len(b)//1024,'Ko')
for f in sorted(glob.glob(f'/home/claude/b3d/{D}/c*.npy')):
    if '_' in os.path.basename(f): continue
    n=os.path.basename(f)[:-4]; b,s=enc(L(n),86,99.6); T+=add(n,b,s=s)
for f in sorted(glob.glob(f'/home/claude/b3d/{D}/[jt]_*.npy')):
    if 'silbon' in f or (os.path.basename(f)[0]=='j' and not f.endswith('8.npy')): continue
    n=os.path.basename(f)[:-4]; b,s=enc(L(n),84 if n[0]=='j' else 90,99.6); T+=add(n,b,s=s)
b,s=enc(L('o_vide'),88,99.7); T+=add('vide',b,s=s)
b,s=enc(L('mask'),84,99.6); T+=add('masque',b,s=s)
print('images',T//1024,'Ko',len(out['img']))
S='/home/claude/snd/out/'; TS=0
for f in sorted(glob.glob(S+'*.wav')):
    n=os.path.basename(f)[:-4]; br='48k' if n.startswith('call') else '96k' if n.startswith('scr') else '64k'; subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f,'-ac','1','-b:a',br,'-write_xing','0','/tmp/x.mp3'],check=True); b=open('/tmp/x.mp3','rb').read(); TS+=len(b); out['snd'][n]=base64.b64encode(b).decode()
out['calls']=json.load(open(S+'calls.json')); out['sous']=json.load(open(S+'sous.json')); print('sons',TS//1024,'Ko',len(out['snd']))
t3=json.load(open('assets3d.json')); out['img'].update(t3['img']); out['meta'].update(t3['meta']); out['geo']=t3['geo']; json.dump(out,open(f'assets_{D}.json','w')); print('total json',os.path.getsize(f'assets_{D}.json')//1024,'Ko')
