"""modèles temps réel -> assets3d.json. usage : pack3d.py silbon mira bobo audi rat"""
import numpy as np,json,base64,io,sys,os,cv2,zlib,time
from PIL import Image
RT='/home/claude/b3d/rt/'; ID=dict(silbon='sk',cerf='bb',cheval='mi',noye='ra',corbeau='au'); b64=lambda b:base64.b64encode(b).decode()
CF=dict(silbon=dict(ts=2048,q=(80,70,80)),cerf=dict(ts=1536,q=(82,74,78)),cheval=dict(ts=1536,q=(84,76,80)),noye=dict(ts=1536,q=(84,76,80)),corbeau=dict(ts=1536,q=(82,74,78)))
def webp(a,**k): b=io.BytesIO(); Image.fromarray(a).save(b,'WEBP',method=6,**k); return b.getvalue()
def zz(v): v=v.astype(np.int64); return ((v<<1)^(v>>63)).astype(np.uint16)
def planes(u): u=u.astype(np.uint16); return (u&255).astype(np.uint8).tobytes()+(u>>8).astype(np.uint8).tobytes()
def order(idx,nv):
    """triangles voisins à la suite, sommets renumérotés dans l'ordre d'apparition"""
    t=idx.reshape(-1,3).tolist(); ed={}
    for i,(a,b,c) in enumerate(t):
        for e in ((a,b),(b,c),(c,a)): ed.setdefault((min(e),max(e)),[]).append(i)
    used=[False]*len(t); out=[]
    for s in range(len(t)):
        if used[s]: continue
        st=[s]; used[s]=True
        while st:
            i=st.pop(); a,b,c=t[i]; out.append(i)
            for e in ((a,b),(b,c),(c,a)):
                for j in ed[(min(e),max(e))]:
                    if not used[j]: used[j]=True; st.append(j)
    r=np.array(t,np.int64)[out]; mp=np.full(nv,-1,np.int64); n=0; inv=[]
    f=r.reshape(-1)
    for v in f.tolist():
        if mp[v]<0: mp[v]=n; n+=1; inv.append(v)
    return mp[f],np.array(inv,np.int64)
def model(w):
    D=RT if w=='silbon' else RT+w+'/'; rig=json.load(open(D+'rig.json')); v=np.load(D+'vert.npy'); ix=np.load(D+'idx.npy').astype(np.int64)
    if w=='silbon': v=np.concatenate([v[:,:5],np.zeros((len(v),1),np.float32)],1)
    V=[];I=[];parts={};n0=i0=0
    for k,(a,n,b,m) in rig['parts'].items():
        r,inv=order(ix[b:b+m],n); V.append(v[a:a+n][inv]); hw=0; c=np.empty(m,np.int64); rl=r.tolist()
        for q,x in enumerate(rl): c[q]=hw-x; hw+=(x==hw)
        I.append(c); parts[k]=[n0,len(inv),i0,m]; n0+=len(inv); i0+=m
    v=np.concatenate(V); c=np.concatenate(I); rig['parts']=parts; q=np.empty((len(v),6),np.int64); q[:,:3]=np.round(np.clip(v[:,:3],-.999,.999)*32767/4); q[:,3]=np.round(np.clip(v[:,5],0,1)*32767); q[:,4]=np.round(np.clip(v[:,3],0,1)*65535/8); q[:,5]=np.round(np.clip(1-v[:,4],0,1)*65535/8)
    buf=b''.join(planes(zz(np.diff(q[:,i],prepend=0))) for i in range(6))+planes(c); g=dict(nv=len(v),ni=len(c)); assert c.max()<65536
    if os.path.exists(D+'fur.npy') and w!='silbon':
        f=np.load(D+'fur.npy')
        if w=='corbeau':   # collerette : rien sur le crâne, et des plumes plus couchées
            nf={};L_=[];o_=0
            for k_,(a_,n_) in rig['fur'].items():
                q_=f[a_:a_+n_].copy()
                if k_=='neck': q_=q_[(q_[:,2]<.085)|((q_[:,1]>.03)&(q_[:,2]<.13))]; q_[:,5]-=.022; q_[:,3:6]*=.80
                nf[k_]=[o_,len(q_)]; o_+=len(q_); L_.append(q_)
            f=np.concatenate(L_); rig['fur']=nf
        r=np.round(np.clip(f[:,:3],-.999,.999)*32767).astype(np.int64); inf=np.round((np.clip(f[:,6],0,.98)*.5+.5*f[:,7])*32767).astype(np.int64); buf+=b''.join(planes(r[:,i]&65535) for i in range(3))+planes(inf); t=np.round(np.clip(f[:,3:6]/.064,-1,1)*127).astype(np.int8); buf+=b''.join(t[:,i].tobytes() for i in range(3)); g['nf']=len(f)
    if os.path.exists(D+'hair.npy'):
        h=np.load(D+'hair.npy'); K,N,idx=(6,760,[0,1,2,4,6,8]) if w=='silbon' else (6,162,[0,4,8,12,17,21]) if w=='cerf' else (8,1500,[0,2,5,8,11,14,17,21]); h=h[np.random.RandomState(3).permutation(len(h))[:N]][:,idx]; H=np.round(np.clip(h,-2,2)*16000).astype(np.int64).reshape(-1,3); buf+=b''.join(planes(zz(np.diff(H[:,i],prepend=0))) for i in range(3)); g.update(nh=len(h),K=K)
    co=zlib.compressobj(9,zlib.DEFLATED,-15,9); z=co.compress(buf)+co.flush(); g.update(rig=rig,z=b64(z),n=len(buf)); rig.pop('order',None); print(w,'géométrie',len(buf)//1024,'->',len(z)//1024,'Ko, sommets',len(v)); return g,v,rig,D
old=json.load(open('assets3d.json')) if os.path.exists('assets3d.json') and 'v' not in json.load(open('assets3d.json')).get('geo',{}) else {'img':{},'meta':{},'geo':{}}
def add(k,b,**m): old['img'][k]=b64(b); old['meta'][k]=m; print('  ',k,len(b)//1024,'Ko')
for w in [a for a in sys.argv[1:] if a in ID]:
    g,v,rig,D=model(w); p=ID[w]; old['geo'][p]=g; L=lambda n:np.load(D+n+'.npy').astype(np.float32); ts=CF[w]['ts']; q=CF[w]['q']; rs=lambda a,s:a if a.shape[0]==s else cv2.resize(a,(s,s),interpolation=cv2.INTER_AREA)
    cc=L('col')
    if w=='noye': cc=cc*.66
    add(p+'_col',webp((np.clip(rs(cc,ts),0,1)**(1/2.2)*255+.5).astype(np.uint8),quality=q[0])); nn=L('nor'); H=nn.shape[0]
    fl={'silbon':('sack','chest','shL','shR','hpL','hpR','hat'),'cerf':('chest','hips','hpL','hpR','neck'),'cheval':('chest','hips','hpL','hpR','knL','knR'),'noye':('chest','hips','tail'),'corbeau':('chest','hips','neck','hpL','hpR')}[w]; mk=np.zeros((H,H),np.uint8)
    ix0=np.load(D+'idx.npy').astype(np.int64); v0=np.load(D+'vert.npy'); r0=json.load(open(D+'rig.json'))
    for k in fl:
        a,_,b,m=r0['parts'][k]; t=ix0[b:b+m].reshape(-1,3)+a; uv=np.stack([v0[:,3],1-v0[:,4]],1)[t]*H; [cv2.fillConvexPoly(mk,x,255) for x in np.round(uv).astype(np.int32)]
    bl=cv2.GaussianBlur(nn,(0,0),2.6); m=(cv2.dilate(mk,np.ones((3,3)))/255.*.70)[...,None]; nn=nn*(1-m)+bl*m; add(p+'_nor',webp((np.clip(rs(nn,ts),0,1)*255+.5).astype(np.uint8),quality=q[1]))
    ao=cv2.bilateralFilter(L('ao')[...,0],5,.15,2); ro=L('rou')[...,0]; em=ro<.01; cov=L('col').sum(-1); cov=rs(cov,ro.shape[0])>1e-4; ro=np.where(em&cov,0,np.maximum(ro,.14)); me=L('met')[...,0]; s=min(ts//2,ro.shape[0]); add(p+'_orm',webp((np.clip(rs(np.stack([ao,ro,me],-1),s),0,1)*255+.5).astype(np.uint8),quality=q[2]))
if 'tv' in sys.argv:
    for k,f in (('tv_a','smile'),('tv_b','scream')): im=cv2.imread(f'/home/claude/b3d/tex/{f}.png')[...,::-1]; add(k,webp(cv2.resize(im,(512,416),interpolation=cv2.INTER_AREA),quality=84))
if 'prof' in sys.argv:
    for k,f in [('d_bur','dep_bur2')]+[(f'd_c{n}',f'dep_c{n}') for n in range(1,8)]:
        d=np.load(RT+f+'.npy'); d=np.where(d<.05,14,d); lo,hi=np.log2(max(.3,d.min()*.98)),np.log2(d.max()*1.02); u=np.round((np.log2(np.clip(d,.3,None))-lo)/(hi-lo)*255).clip(0,255).astype(np.uint8); add(k,webp(np.repeat(u[...,None],3,-1),lossless=True),dp=[float(hi-lo),float(lo),.05 if k=='d_bur' else .07])
json.dump(old,open('assets3d.json','w')); print('total',os.path.getsize('assets3d.json')//1024,'Ko')
