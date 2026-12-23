"""outils communs aux nouveaux monstres : membres, peau, yeux, dents, décors, lumière de flash"""
from lib import *
import sys,time
def chain(P,pts,rad,k=.02):
    d=None
    for i in range(len(pts)-1):
        c=S.cap(P,pts[i],pts[i+1],rad[i],rad[i+1]); d=c if d is None else smin(d,c,k)
    return d
def spline(pts,n=24):
    """Catmull-Rom"""
    p=[np.array(q,float) for q in pts]; p=[2*p[0]-p[1]]+p+[2*p[-1]-p[-2]]; o=[]
    for i in range(1,len(p)-2):
        for t in np.linspace(0,1,n//(len(pts)-1)+1)[(0 if i==1 else 1):]:
            a,b,c,d=p[i-1:i+3]; o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return [tuple(q) for q in o]
def limb(name,pts,rad,mat,res=.007,k=.03,amp=.01,f=14,parent=None,extra=None,o=0.,smooth=1):
    a=np.array(pts); m=max(rad)+.05+amp; lo=a.min(0)-m; hi=a.max(0)+m
    def fn(P):
        d=chain(P,pts,rad,k)
        if extra is not None: d=extra(P,d)
        return d+(fbm(P,f,o)-.5)*amp
    return sdf_obj(name,fn,lo,hi,res,mat,parent,smooth=smooth)
def m_skin(name,cols,rough=.45,sss=.12,vein=.5,veincol=(.05,.03,.06),wet=.3,bump=.7,sc=8):
    k=N(name); k.bsdf(Roughness=rough,Coat_Weight=wet); k.b.inputs['Coat Roughness'].default_value=.25
    c=k.ramp(k.noise(sc,10,.7,.9),[(.28+.46*i/(len(cols)-1),q) for i,q in enumerate(cols)])
    v=k.ramp(k.noise(sc*1.7,6,.6,3.2),[(.483,G3(0)),(.5,G3(1)),(.517,G3(0))]); c=k.mix(k.math('MULTIPLY',v,vein),c,veincol)
    red=k.ramp(k.noise(sc*.6,6,.7,.5),[(.52,G3(0)),(.72,G3(1))]); c=k.mix(k.math('MULTIPLY',red,.45),c,(.20,.030,.024))
    k.l(c,k.b.inputs['Base Color']); k.b.inputs['Subsurface Weight'].default_value=sss; k.b.inputs['Subsurface Scale'].default_value=.012
    k.bump(k.math('ADD',k.math('MULTIPLY',k.noise(sc*4,8,.7),.8),k.noise(sc*16,5,.7)),bump,.004); return k.m
def eye(par,c,r,look,iris=(.10,.07,.03),white=(.55,.48,.38),pupil=.30,bar=None,lid=None,shine=1.,glow=0,ri=.5):
    """globe humide, iris et veines peints dans le shader ; look = direction dans le repère du parent ; bar=(largeur,hauteur) pupille horizontale"""
    C0=c; k=N('eye'); k.bsdf(Roughness=.08,Coat_Weight=shine); k.b.inputs['Coat Roughness'].default_value=.02
    t=k.n('ShaderNodeTexCoord'); sx=k.n('ShaderNodeSeparateXYZ'); k.l(t.outputs['Object'],sx.inputs[0]); x,y,z=sx.outputs
    rr=k.math('SQRT',k.math('ADD',k.math('MULTIPLY',x,x),k.math('MULTIPLY',y,y))); rn=k.math('DIVIDE',rr,r)
    ve=k.ramp(k.noise(3.2/r*.05*20,6,.6,2.5),[(.47,G3(0)),(.5,G3(1)),(.53,G3(0))]); w=k.mix(k.math('MULTIPLY',ve,k.ramp(rn,[(.45,G3(0)),(.95,G3(1))])),white,(.35,.02,.015)); w=k.mix(k.ramp(rn,[(.62,G3(0)),(1.,G3(1))]),w,(.22,.06,.04))
    ir=k.mix(k.ramp(rn,[(ri*.36,G3(0)),(ri,G3(1))]),tuple(min(1,q*2.6) for q in iris),tuple(q*.25 for q in iris)); c=k.mix(k.ramp(rn,[(ri,G3(0)),(ri+.04,G3(1))]),ir,w)
    if bar: ax=k.math('DIVIDE',k.math('ABSOLUTE',x),bar[0]*r); ay=k.math('DIVIDE',k.math('ABSOLUTE',y),bar[1]*r); p=k.math('MAXIMUM',ax,ay); c=k.mix(k.ramp(k.math('MULTIPLY',p,.5),[(.47,G3(0)),(.53,G3(1))]),(.001,.001,.001),c)
    else: c=k.mix(k.ramp(rn,[(pupil-.02,G3(0)),(pupil+.02,G3(1))]),(.001,.001,.001),c)
    front=k.math('GREATER_THAN',z,0.0); c=k.mix(front,(.25,.08,.06),c); k.l(c,k.b.inputs['Base Color'])
    if glow: k.l(c,k.b.inputs['Emission Color']); k.b.inputs['Emission Strength'].default_value=glow
    o=sphere('eye',C0,r,k.m,par,40); o.rotation_mode='QUATERNION'; o.rotation_quaternion=Vector(look).to_track_quat('Z','Y'); return o
def tooth(par,base,dir,L,w,mat,flat=.55,rs=random,root=.004,taper=.35):
    """dent humaine : couronne aplatie, légèrement courbe"""
    def f(P): 
        t=np.clip(P[:,2]/L,0,1); s=1-taper*t; return S.box(np.stack([P[:,0]/s,P[:,1]/s,P[:,2]],1),(0,0,L*.42),(w*.5,w*.5*flat,L*.58),w*.24)+(vnoise(P,240,rs.random()*9)-.5)*w*.06
    o=sdf_obj('dent',f,(-w,-w,-L*.3),(w,w,L*1.12),w/7,mat,par,base,1); d=Vector(dir); o.rotation_mode='QUATERNION'; o.rotation_quaternion=d.to_track_quat('Z','Y') ; return o
def hand(par,c,palm_dir,up,L,mat,nail,spread=.35,curl=(.25,.35,.35),r=.011,seed=1,thumb=1,n=5,res=.0032,wide=.29,tsp=.9):
    """main humaine trop longue : palm_dir = du poignet vers les doigts, up = dos de la main"""
    rs=random.Random(seed); d=Vector(palm_dir).normalized(); u=Vector(up); u=(u-d*u.dot(d)).normalized(); s=d.cross(u); c=Vector(c); segs=[]; nails=[]
    pl=L*.42; pw=pl*wide; seg=[]
    for i in range(n):
        th=thumb and i==n-1
        if th: b=c+d*pl*.30+s*(-pw*.95*thumb); dv=(d*(1.0-.5*tsp)-s*thumb*tsp-u*.1).normalized(); LL=[L*.20,L*.16]
        else: q=(i-(n-2)/2)/max(1,(n-2)/2); b=c+d*pl*(1-.08*q*q)+s*q*pw*thumb; dv=(d+s*q*spread*thumb+u*.10).normalized(); k=1-.13*q*q+rs.uniform(-.05,.05); LL=[L*.27*k,L*.20*k,L*.15*k]
        p=[b]; ax=dv.cross(u).normalized()
        for j,l in enumerate(LL): dv=(Matrix.Rotation(-curl[j]*(1+rs.uniform(-.25,.25))*(.6 if th else 1),3,ax)@dv).normalized(); p.append(p[-1]+dv*l)
        seg.append([tuple(x) for x in p]); nails.append((p[-1],dv.copy(),(ax.cross(dv)).normalized()))
    def fn(P):
        X=P-np.array(c,np.float32); R_=np.array([s,d,u],np.float32); q=X@R_.T; dd=S.ell(q,(0,pl*.52,-.002),(pw*1.22,pl*.62,r*1.7)); dd=smin(dd,S.cap(q,(0,-.02,0),(0,pl*.3,0),r*2.2,r*2.2),.02)
        for p in seg:
            m=len(p)-1
            for j in range(m):
                a=r*(1.05-.12*j); dd=smin(dd,S.cap(P,p[j],p[j+1],a*.86,a*.74),.010 if j==0 else .003); dd=smin(dd,S.ell(P,p[j],(a*1.12,)*3),.006)
            dd=smin(dd,S.cap(P,tuple(c+(Vector(p[0])-c)*.25+u*r*1.2),tuple(Vector(p[0])+u*r*.4),r*.35,r*.42),.008)
        return dd+(fbm(P,40)-.5)*r*.28
    A=np.array([q for p in seg for q in p]+[tuple(c)]); m=r*2.4+.02; sdf_obj('main',fn,A.min(0)-m,A.max(0)+m,res,mat,par,smooth=1)
    H_=[[tuple(x) for x in p] for p in seg]
    for e,dv,uu in nails: tube('ongle',[e-dv*r*1.1+uu*r*.55,e+dv*r*.3+uu*r*.62,e+dv*r*1.7+uu*r*.1],r*.62,nail,par,taper=lambda t:1-.8*t,res=2)
    return H_
def stitches(par,pts,mat,w=.012,r=.0014,n=14,normal=(0,-1,0),h=.003):
    p=spline(pts,n*2); nn=Vector(normal)
    for i in range(1,len(p)-1,2):
        a=Vector(p[i]); t=(Vector(p[i+1])-Vector(p[i-1])).normalized(); s=t.cross(nn).normalized(); s=(s+t*.25*(-1)**i).normalized(); tube('pt',[a-s*w-nn*.002,a-s*w*.5+nn*h,a+s*w*.5+nn*h,a+s*w-nn*.002],r,mat,par,res=2)
def m_wall(name,cols,sc=1.6,stain=(.03,.022,.014),rough=.8,bump=.35):
    k=N(name); k.bsdf(Roughness=rough); c=k.ramp(k.noise(sc*3,10,.65,.4),[(.3,cols[0]),(.7,cols[1])]); s=k.ramp(k.noise(sc,8,.7,1.2,k.coord((1,1,.35))),[(.50,G3(0)),(.72,G3(1))]); k.l(k.mix(k.math('MULTIPLY',s,.85),c,stain),k.b.inputs['Base Color']); k.bump(k.math('ADD',k.noise(sc*20,8,.7),k.math('MULTIPLY',k.noise(sc*4,5),1.5)),bump,.006); return k.m
def corridor(w=2.1,h=2.5,L=9,y0=-4,wall=((.20,.17,.13),(.33,.29,.22)),floor=((.03,.028,.026),(.08,.074,.066)),low=(.07,.085,.075)):
    W=m_wall('mur',wall); Fm=m_wall('sol',floor,2.4,rough=.35,bump=.2); Cm=m_wall('plaf',((.13,.125,.115),(.22,.21,.19)),1.3); Lo=m_wall('bas',(tuple(c*.6 for c in low),low),2.2,rough=.5); wd=m_plain('plinthe',(.05,.035,.022),.5,var=.6); y=y0+L/2
    for s in (-1,1): box('m',(s*(w/2+.05),y,h/2),(.1,L,h),W,bevel=0); box('ml',(s*(w/2-.006),y,.5),(.02,L,1.0),Lo,bevel=.004); box('mr',(s*(w/2-.014),y,1.02),(.04,L,.05),wd); box('pl',(s*(w/2-.012),y,.07),(.03,L,.14),wd)
    box('s',(0,y,-.05),(w,L,.1),Fm,bevel=0); box('c',(0,y,h+.05),(w,L,.1),Cm,bevel=0); box('f',(0,y0+L,h/2),(w,.1,h),W,bevel=0)
def flash(cam,power=60,off=(.10,.05,.16),r=.035,col=(1,.95,.86)):
    c=Vector(cam)+Vector(off); return point('flash',c,power,col,r)
def go(name,w,h,spp,exposure=0,look='AgX - Medium High Contrast'):
    t=time.time(); bpy.context.view_layer.update(); render(f'nm/{name}.png',w,h,spp,exposure=exposure,look=look,bounces=3); print('RENDU',name,round(time.time()-t),'s',flush=True)
def strands(name,base,out,L,mat,par=None,grav=(0,0,-1),stiff=.25,rad=.0006,K=12,seed=1,wav=.02,clump=6,avoid=None,lead=1.,fall=.25):
    """cheveux longs : partent dans la direction out puis tombent ; avoid(P)=sdf à ne pas traverser"""
    q=np.random.RandomState(seed); base=np.array(base,np.float32); n=len(base); d=np.array(out,np.float32)+q.randn(n,3)*.18; d/=np.linalg.norm(d,axis=1)[:,None]; L=np.array(L,np.float32)*np.ones(n); g=np.array(grav,np.float32); c=q.randint(0,max(1,n//clump),n); cn=q.randn(n//clump+1,3)[c]; pts=np.empty((n,K,3),np.float32); cur=base.copy()
    for i in range(K):
        t=i/(K-1); pts[:,i]=cur; a=stiff if i else 0; dd=d*lead*(1-t)**2*(1+stiff*3)+g*(fall+t)+cn*.16*t+np.sin(t*9+cn*5)*wav*4*t; dd/=np.linalg.norm(dd,axis=1)[:,None]; cur=cur+dd*(L/(K-1))[:,None]
        if avoid is not None:
            for _ in range(2):
                s0=avoid(cur); e=.01; gr=np.stack([avoid(cur+np.array(v,np.float32)*e)-s0 for v in np.eye(3)],1); gr/=np.linalg.norm(gr,axis=1)[:,None]+1e-6; cur=cur+gr*np.clip(.006-s0,0,.2)[:,None]
    hc=bpy.data.hair_curves.new(name); hc.add_curves([K]*n); hc.attributes['position'].data.foreach_set('vector',pts.reshape(-1)); ra=hc.attributes.get('radius') or hc.attributes.new('radius','FLOAT','POINT'); ra.data.foreach_set('value',np.tile(np.linspace(rad,rad*.4,K),n).astype(np.float32)); hc.materials.append(mat); return link(bpy.data.objects.new(name,hc),par)
def aim(par,c,cam):
    bpy.context.view_layer.update(); return par.matrix_world.inverted()@Vector(cam)-Vector(c)
Q=float(sys.argv[2]) if len(sys.argv)>2 else .35
