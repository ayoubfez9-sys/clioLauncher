"""corps humains trop grands, photo au flash dans le noir, et vieillissement de l'image"""
from nmlib import *
import os; os.environ["OPENCV_IO_ENABLE_OPENEXR"]="1"
import cv2
def m_pale(name='pale',cols=((.10,.085,.078),(.24,.205,.185),(.36,.32,.29),(.44,.40,.37)),wet=.18,sc=6,**k): return m_skin(name,list(cols),.48,.16,.75,(.075,.065,.10),wet,.85,sc)
def torso(T,skin,L=.66,w=1.,front=True,res=.0062,extra=None,name='torse'):
    """buste décharné, repère local de T : bassin à l'origine, cou en z=L, face -Y"""
    def f(P):
        P=P*np.array([1/w,1,1],np.float32); d=S.ell(P,(0,.015,.0),(.128,.090,.095))
        for s in (-1,1): d=smin(d,S.cap(P,(s*.060,-.055,-.035),(s*.112,-.030,.055),.016),.05)
        d=smin(d,S.cap(P,(0,.030,.04),(0,.030,.30),.066,.070),.06); d=smin(d,S.ell(P,(0,.005,.44),(.146,.106,.195)),.06); d=smin(d,S.cap(P,(-.175,.010,L-.050),(.175,.010,L-.050),.040),.055)
        z=P[:,2]; x=np.abs(P[:,0]); m=np.clip((z-.27)*11,0,1)*np.clip((L-.075-z)*12,0,1); d=d+np.sin((z+np.where(P[:,1]<0,x*.45,-x*.40))*104)*.0068*m*np.clip((x-.012)*30,0,1)+.009*np.exp(-(x/.013)**2)*m*(P[:,1]<0)
        for s in (-1,1):
            d=smin(d,S.cap(P,(s*.018,-.082,L-.070),(s*.170,-.022,L-.030),.0105),.015); d=smin(d,S.ell(P,(s*.090,.088,L-.16),(.055,.024,.090),(-.15,s*.2,s*-.3)),.022); d=smax(d,-S.ell(P,(s*.075,-.085,L-.018),(.045,.030,.018)),.02)
        for i in range(10): d=smin(d,S.ell(P,(0,.104+.012*math.sin(i*.7),.03+i*.058),(.013,.018,.019)),.014)
        if extra is not None: d=extra(P,d)
        return d+(fbm(P,15)-.5)*.010
    return sdf_obj(name,f,(-.25*w,-.17,-.14),(.25*w,.17,L+.04),res,skin,T,smooth=1)
def arm(p,skin,r=(.044,.031,.026,.019),o=0.,par=None):
    A,B_,C=map(Vector,p); limb('bras',[tuple(A),tuple(A.lerp(B_,.35)),tuple(B_)],[r[0],r[0]*.84,r[1]*.92],skin,.0054,.03,.010,18,par,None,o); u=(C-B_).normalized(); s=u.cross(Vector((0,1,.2))).normalized()*.011
    limb('avb',[tuple(B_),tuple(B_.lerp(C,.25)),tuple(B_.lerp(C,.68)),tuple(C)],[r[1],r[1]*1.06,r[2]*.86,r[3]],skin,.0050,.02,.008,20,par,lambda P,d:smin(smin(d,S.ell(P,tuple(B_),(r[1]*1.10,)*3),.014),chain(P,[tuple(B_.lerp(C,.3)+s),tuple(C+s*.8)],[r[2]*.55,r[3]*.55],.01),.010),o+3)
def legs(T,pts,skin,r=(.075,.044,.040,.024)):
    for A,B_,C in pts:
        limb('cuisse',[A,tuple(Vector(A).lerp(Vector(B_),.5)),B_],[r[0],r[0]*.78,r[1]],skin,.0075,.04,.014,14); limb('tibia',[B_,tuple(Vector(B_).lerp(Vector(C),.35)),C],[r[1]*.92,r[2],r[3]],skin,.0068,.03,.012,16,None,lambda P,d:smin(d,S.ell(P,(B_[0],B_[1]-.012,B_[2]),(r[1]*1.1,r[1]*1.05,r[1]*1.35)),.02))
        limb('pied',[C,(C[0],C[1]-.09,.028),(C[0]*1.05,C[1]-.20,.018)],[r[3]*1.15,.028,.020],skin,.006,.03,.008,24)
def eye2(par,c,r,cam,shine=.0,iris=(.05,.045,.04),white=(.34,.31,.27),pup=.13,ring=None,ri=.5):
    """petit œil terne ; shine = reflet du flash au fond de l'œil"""
    o=eye(par,c,r,aim(par,c,cam),iris,white,pup,ri=ri)
    if shine:
        a=(par.matrix_world.inverted()@Vector(cam)-Vector(c)).normalized(); k=m_emit('reflet',(1,.93,.80),shine); s=sphere('refl',tuple(Vector(c)+a*r*.955),r*pup*1.05,k,par,16); 
    return o
def exr(src):
    im=bpy.data.images.load(os.path.abspath(src)); im.colorspace_settings.name='Non-Color'; w,h=im.size; a=np.empty(w*h*im.channels,np.float32); im.pixels.foreach_get(a); a=a.reshape(h,w,-1)[::-1,:,:3].copy(); bpy.data.images.remove(im); return a
def photo(src,dst,seed=1,key=.42,box=(.2,.1,.8,.9),tint=(1.,.955,.90),sat=.30,black=.030,gain=1.25,blur=1.0,grain=.036,mot=(0,0),gamma=1.12,vig=.75,w=900,h=1200,tape=True,rot=0,fade=.035):
    q=np.random.RandomState(seed); a=exr(src); a=cv2.resize(np.minimum(a,60),(w,h),interpolation=cv2.INTER_AREA if a.shape[0]>h else cv2.INTER_LINEAR); a=np.maximum(a,0); a=a*(key/np.percentile(a.mean(2)[int(h*box[1]):int(h*box[3]),int(w*box[0]):int(w*box[2])],96))
    g=a@np.array([.3,.59,.11],np.float32); a=g[...,None]*(1-sat)+a*sat; a=np.maximum(a*gain-black*.12,0)
    b=cv2.GaussianBlur(np.maximum(a-.30,0),(0,0),w/38); a=a+b*.55+cv2.GaussianBlur(a,(0,0),w/14)*.07
    a=cv2.GaussianBlur(a,(0,0),blur)
    if mot[0]: k=np.zeros((41,41),np.float32); c=(20,20); cv2.line(k,(int(20-mot[0]),int(20-mot[1])),(int(20+mot[0]),int(20+mot[1])),1,1,cv2.LINE_AA); a=a*.45+.55*cv2.filter2D(a,-1,k/k.sum())
    yy,xx=np.mgrid[0:h,0:w].astype(np.float32); rr=((xx/w-.5)**2*1.2+(yy/h-.5)**2*1.1); a=a*np.clip(1-vig*rr*2.2,0,1)[...,None]
    a=np.clip(a/(1+a*.35)*1.2,0,1)**(gamma/2.2); a=a*np.array(tint,np.float32)
    n=cv2.GaussianBlur(q.randn(h,w).astype(np.float32),(0,0),.9)*1.8+.7*cv2.resize(q.randn(h//3,w//3).astype(np.float32),(w,h),interpolation=cv2.INTER_CUBIC); a=a+(n*grain*(.30+1.1*np.sqrt(np.clip(g,0,1))))[...,None]
    if tape:
        a*=(1-.05*(np.sin(yy*PI/1.5)>0))[...,None]; ln=cv2.GaussianBlur(q.randn(h,1).astype(np.float32),(0,0),2.2)*.022; a+=ln[...,None]
        sh=np.round(cv2.GaussianBlur(q.randn(h,1).astype(np.float32),(0,0),6)[:,0]*4).astype(int)
        for y in range(h):
            if sh[y]: a[y]=np.roll(a[y],sh[y],0)
        y0=int(h*q.uniform(.90,.96)); a[y0:y0+7]+=np.abs(cv2.GaussianBlur(q.randn(7,w).astype(np.float32),(0,0),3))[...,None]*.35
        c=a.copy(); a[:,3:,0]=c[:,:-3,0]; a[:,:-3,2]=c[:,3:,2]
    a=fade+a*(1-fade); o=(np.clip(a,0,1)*255).astype(np.uint8); _,j=cv2.imencode('.jpg',cv2.resize(o,(w*4//5,h*4//5),interpolation=cv2.INTER_AREA)[...,::-1],[1,68]); o=cv2.resize(cv2.imdecode(j,1),(w,h),interpolation=cv2.INTER_CUBIC); cv2.imwrite(dst,o,[1,92])
def fin(name,**k):
    t=time.time(); bpy.context.view_layer.update(); w,h=int(900*max(.5,Q)),int(1200*max(.5,Q)); render(f'nm/{name}.exr',w,h,int(16+40*Q),bounces=3,fmt='OPEN_EXR',look=None); print('RENDU',name,round(time.time()-t),'s',flush=True); photo(f'nm/{name}.exr',f'nm/{name}.jpg',**k)
def horse(P):
    """crâne de cheval sous une peau trop fine"""
    d=S.ell(P,(0,.02,.010),(.092,.130,.118)); d=smin(d,chain(P,[(0,-.05,.050),(0,-.25,.020),(0,-.42,-.008)],[.080,.054,.048],.03),.05)
    for s in (-1,1): d=smin(d,S.ell(P,(s*.054,-.02,-.055),(.036,.090,.072)),.03); d=smin(d,S.cap(P,(s*.056,-.055,.104),(s*.086,-.132,.086),.016,.012),.02); d=smax(d,-S.ell(P,(s*.090,-.112,.050),(.036,.050,.036)),.014); d=smin(d,S.cap(P,(s*.082,-.155,.012),(s*.046,-.31,.0),.011,.007),.02); d=smax(d,-S.ell(P,(s*.066,-.24,-.018),(.026,.090,.030)),.03); d=smin(d,S.ell(P,(s*.034,-.448,.004),(.030,.046,.038)),.02); d=smax(d,-S.ell(P,(s*.040,-.480,.012),(.014,.034,.024),(0,0,s*.4)),.008)
    return smin(d,S.ell(P,(0,-.462,-.018),(.050,.042,.034)),.02)

EYP=lambda s:(s*.0310,-.0690,.0060)
def human(P,smile=.0,open_=.0,wm=.030,eyes=1,gaunt=1.,age=1.,sock=1.):
    """visage humain : 23 cm de haut, face -Y, origine au centre de la tête"""
    x=np.abs(P[:,0]); z=P[:,2]; y=P[:,1]
    d=S.ell(P,(0,.018,.036),(.0735,.094,.080)); d=smin(d,S.ell(P,(0,-.028,-.028),(.056,.058,.078)),.030)
    d=smin(d,chain(np.stack([x,y,z],1),[(.054,.006,-.034),(.044,-.022,-.082),(.012,-.066,-.103)],[.013,.013,.013],.01),.018); d=smin(d,S.ell(P,(0,-.074,-.100),(.017,.013,.013)),.014)
    Q_=np.stack([x,y,z],1)
    d=smin(d,S.cap(Q_,(.060,-.026,-.004),(.034,-.069,-.016),.0095),.018); d=smin(d,S.cap(Q_,(.008,-.0835,.0245),(.050,-.060,.0290),.0085,.0075),.013)
    d=smin(d,S.ell(P,(0,-.060,-.056),(.034,.031,.026)),.018)
    d=smax(d,-S.ell(Q_,(.0315,-.0900,.0055),(.0185*sock,.0215,.0135*sock)),.008); d=smax(d,-S.ell(Q_,(.060,-.046,-.050),(.017*gaunt,.034,.026)),.020); d=smax(d,-S.ell(Q_,(.076,-.030,.030),(.014*gaunt,.030,.026)),.020)
    d=smin(d,chain(P,[(0,-.0830,.0180),(0,-.0950,-.0020),(0,-.1040,-.0240)],[.0052,.0060,.0085],.008),.010); d=smin(d,S.ell(Q_,(.0100,-.0935,-.0275),(.0070,.0090,.0062)),.006); d=smax(d,-S.ell(Q_,(.0058,-.0985,-.0335),(.0036,.0060,.0050)),.002)
    zm=-.0575+smile*.030*np.clip(x/max(wm,.001),0,1)**1.7; u=np.clip(1-(x/wm)**2,0,1)**.5; dz=z-zm; hu=.0008+open_*.012*u; hl=.0008+open_*.030*u; slit=np.maximum(np.maximum(dz-hu,-dz-hl),x-wm)
    lipf=np.clip((wm*1.02-x)/(wm*.45),0,1); lips=(np.exp(-((dz-hu-.0045)/.0040)**2)*.0036+np.exp(-((dz+hl+.0050)/.0048)**2)*.0046)*lipf*(y<-.03); d=d-lips*(1-.35*smile); d=smax(d,-np.maximum(slit,y+.030),.0018)
    if smile>0: d=smin(d,S.ell(Q_,(.036,-.066,-.026),(.016,.013,.013)),.014); d=d+.0022*np.exp(-((x-wm-.0045)/.0030)**2)*np.clip(1-np.abs(dz)/.016,0,1)*(y<-.02)
    d=d+(.0016*np.exp(-((x-.024-.35*(-.034-z))/.0030)**2)*np.clip(1-np.abs(z+.044)/.020,0,1)*(y<-.03))*age*(1+smile)
    d=d+np.sin(z*620+np.sin(x*60)*1.4)*.00022*age*(z>.040)*(y<0)*np.clip((.075-z)*60,0,1)
    d=smin(d,smax(S.ell(Q_,(.0765,.014,-.002),(.0070,.0180,.0300),(0,0,.35)),-S.ell(Q_,(.0850,.008,.0),(.0070,.0110,.0200)),.003),.004)
    return d
def head(H,skin,cam,seed=1,smile=0.,open_=0.,wm=.030,eyes=1,gaunt=1.,age=1.,sock=1.,lid=.0085,iris=(.06,.055,.05),white=(.50,.46,.40),pup=.15,glint=1.2,ri=.40,res=.0019,teeth=None,gum=None,void=None,tl=.0105,extra=None,cut=None):
    r=random.Random(seed); f=lambda P:human(P,smile,open_,wm,eyes,gaunt,age,sock)
    def g(P):
        d=f(P)
        if extra is not None: d=extra(P,d)
        return d+(fbm(P,34)-.5)*.0036+(vnoise(P,210)-.5)*.0005
    sdf_obj('face',g,(-.100,-.125,-.130),(.100,.125,.130),res,skin,H,smooth=1); sphere('noirt',(0,-.012,-.050),.040,void,H,24,(1.,1.,.85))
    if eyes:
        for s in (-1,1):
            c=EYP(s); eye2(H,c,.0125,cam,glint,iris,white,pup,ri=ri); a=aim(H,c,cam).normalized()
            def lids(P): q=P-np.array(c,np.float32); b=S.ell(q,(0,0,0),(.0146,)*3); return np.maximum(np.maximum(np.abs(b)-.0011,np.minimum(q[:,2]+lid*.80,-(q[:,2]-lid))*-1 if 0 else -np.maximum(np.abs(q[:,2]-.0006)-lid*np.clip(1-(q[:,0]/.0150)**2,0,1)**.6,0)*1e3*0-(np.abs(q[:,2]-.0006)-lid*np.clip(1-(q[:,0]/.0150)**2,0,1)**.6)),q[:,1]-.004)
            sdf_obj('paup',lids,(c[0]-.018,c[1]-.018,c[2]-.018),(c[0]+.018,c[1]+.010,c[2]+.018),.0011,skin,H,smooth=1)
    if open_>0 or smile>0:
        n=11; w0=wm*.93
        for sg in (1,-1):
            for i in range(-n,n+1):
                x=(i+.0)/n*w0; ax=abs(x); y=-.0800+.55*ax**2/.05+.0; zc=-.0575+smile*.030*min(1,ax/wm)**1.7; u=max(0,1-(ax/wm)**2)**.5; z0=zc+(.0008+open_*.012*u+.0040 if sg>0 else -(.0008+open_*.030*u+.0040)); L=tl*(1.35 if sg>0 else 1)*(1-.35*(ax/w0)**2)*r.uniform(.88,1.12)
                tooth(H,(x,y+.001,z0),(r.uniform(-.05,.05),r.uniform(-.05,.05)-.05,-sg),L,w0/n*1.02*r.uniform(.92,1.05),teeth,.7,r,taper=.10)
    return f
def torch(cam,tgt,power,ang=34,blend=.95,off=(-.22,.02,.20),r=.018,col=(1,.96,.90)): return spot('torche',Vector(cam)+Vector(off),tgt,power,ang,blend,col,r)
def mats(): return dict(teeth=m_plain('dt',(.46,.40,.29),.30,scale=60,coat=.5,var=.45,bump=.15),void=m_plain('noir',(.0015,.001,.001),.7,bump=0),nail=m_plain('ong',(.030,.024,.020),.4,coat=.3),hair=m_hair('chv',[(.010,.009,.009),(.026,.023,.022),(.015,.013,.013)],.30,(.008,.006,.005)))
