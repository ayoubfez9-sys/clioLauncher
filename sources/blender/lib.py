"""Boîte à outils Blender : SDF -> maillage, fourrure en courbes, matériaux usés."""
import bpy, math, numpy as np, random
from mathutils import Vector, Matrix, Euler, noise as mn
from skimage.measure import marching_cubes
PI=math.pi

def reset(engine='CYCLES'):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene; s.render.engine=engine
    w=bpy.data.worlds.new('W'); s.world=w; w.use_nodes=True
    w.node_tree.nodes['Background'].inputs[0].default_value=(0,0,0,1)
    return s
def link(o,parent=None,col=None):
    (col or bpy.context.scene.collection).objects.link(o)
    if parent is not None: o.parent=parent
    return o
def empty(name,loc=(0,0,0),parent=None,rot=(0,0,0)):
    o=bpy.data.objects.new(name,None); o.location=loc; o.rotation_euler=rot; o.empty_display_size=.05; return link(o,parent)

# ---------- SDF (numpy) ----------
class S:
    """petit langage SDF : chaque fonction prend P (N,3) et rend d (N,)"""
    @staticmethod
    def ell(P,c,r,rot=None):
        q=P-np.array(c,np.float32)
        if rot is not None: q=q@np.array(Euler(rot).to_matrix(),np.float32)
        r=np.array(r,np.float32); k0=np.linalg.norm(q/r,axis=1); k1=np.linalg.norm(q/(r*r),axis=1)
        return k0*(k0-1)/np.maximum(k1,1e-5)
    @staticmethod
    def cap(P,a,b,ra,rb=None):
        a=np.array(a,np.float32); b=np.array(b,np.float32); rb=ra if rb is None else rb
        pa=P-a; ba=b-a; h=np.clip(pa@ba/(ba@ba),0,1); return np.linalg.norm(pa-h[:,None]*ba,axis=1)-(ra+(rb-ra)*h)
    @staticmethod
    def box(P,c,b,r=0.0,rot=None):
        q=P-np.array(c,np.float32)
        if rot is not None: q=q@np.array(Euler(rot).to_matrix(),np.float32)
        q=np.abs(q)-(np.array(b,np.float32)-r); return np.linalg.norm(np.maximum(q,0),axis=1)+np.minimum(q.max(1),0)-r
    @staticmethod
    def tor(P,c,R,r,rot=None):
        q=P-np.array(c,np.float32)
        if rot is not None: q=q@np.array(Euler(rot).to_matrix(),np.float32)
        return np.hypot(np.hypot(q[:,0],q[:,1])-R,q[:,2])-r
def smin(a,b,k):
    h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def smax(a,b,k): return -smin(-a,-b,k)
_rs=np.random.RandomState(5); _G=_rs.rand(32,32,32).astype(np.float32)
def vnoise(P,f,o=0.0):
    p=P*f+o; i=np.floor(p).astype(int); t=p-i; t=t*t*(3-2*t); r=0
    for dx in (0,1):
        for dy in (0,1):
            for dz in (0,1):
                w=(t[:,0] if dx else 1-t[:,0])*(t[:,1] if dy else 1-t[:,1])*(t[:,2] if dz else 1-t[:,2])
                r=r+w*_G[(i[:,0]+dx)%32,(i[:,1]+dy)%32,(i[:,2]+dz)%32]
    return r
def fbm(P,f,o=0.0,n=4):
    s=0;a=.5
    for k in range(n): s=s+a*vnoise(P,f,o+k*7.3); f*=2.03; a*=.5
    return s

def sdf_obj(name,fn,lo,hi,res,mat,parent=None,loc=(0,0,0),smooth=2):
    lo=np.array(lo,float); hi=np.array(hi,float); n=np.ceil((hi-lo)/res).astype(int)+1
    ax=[lo[i]+np.arange(n[i])*res for i in range(3)]
    X,Y,Z=np.meshgrid(*ax,indexing='ij'); P=np.stack([X.ravel(),Y.ravel(),Z.ravel()],1).astype(np.float32)
    D=np.empty(len(P),np.float32)
    for k in range(0,len(P),2000000): D[k:k+2000000]=fn(P[k:k+2000000])
    D=D.reshape(n); D[0]=D[-1]=1;D[:,0]=D[:,-1]=1;D[:,:,0]=D[:,:,-1]=1
    v,f,_,_=marching_cubes(D,0.0); v=v*res+lo
    me=bpy.data.meshes.new(name); me.from_pydata(v.tolist(),[],f.tolist()); me.update()
    me.shade_smooth()
    o=bpy.data.objects.new(name,me); o.location=loc; link(o,parent)
    if mat: me.materials.append(mat)
    if smooth:
        m=o.modifiers.new('s','SMOOTH'); m.iterations=smooth; m.factor=.5
    return o

# ---------- primitives ----------
def _bm(name,build,mat,parent,smooth=True):
    import bmesh
    bm=bmesh.new(); build(bm,bmesh); me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    if smooth: me.shade_smooth()
    if mat: me.materials.append(mat)
    return link(bpy.data.objects.new(name,me),parent)
def sphere(name,c,r,mat,parent=None,seg=32,scale=(1,1,1),rot=(0,0,0)):
    o=_bm(name,lambda b,m:m.ops.create_uvsphere(b,u_segments=seg,v_segments=seg//2,radius=r),mat,parent); o.location=c; o.scale=scale; o.rotation_euler=rot; return o
def box(name,c,size,mat,parent=None,bevel=.004,rot=(0,0,0),seg=2):
    o=_bm(name,lambda b,m:m.ops.create_cube(b,size=1),mat,parent,False)
    o.data.transform(Matrix.Diagonal((*size,1))); o.location=c; o.rotation_euler=rot
    if bevel: 
        m=o.modifiers.new('b','BEVEL'); m.width=bevel; m.segments=seg; m.limit_method='ANGLE'
        o.data.shade_smooth(); w=o.modifiers.new('w','WEIGHTED_NORMAL')
    return o
def cyl(name,a,b,r,mat,parent=None,r2=None,seg=24,bevel=0.0):
    a=Vector(a);b=Vector(b);d=b-a;L=d.length
    o=_bm(name,lambda bm,m:m.ops.create_cone(bm,cap_ends=True,segments=seg,radius1=r,radius2=r if r2 is None else r2,depth=L),mat,parent,False)
    o.location=(a+b)/2; o.rotation_mode='QUATERNION'; o.rotation_quaternion=d.to_track_quat('Z','Y')
    o.data.shade_smooth(); 
    if bevel:
        m=o.modifiers.new('b','BEVEL'); m.width=bevel; m.segments=2; m.limit_method='ANGLE'
    e=o.modifiers.new('e','EDGE_SPLIT'); e.split_angle=.7
    return o
def tube(name,pts,r,mat,parent=None,taper=None,res=4,cyclic=False):
    cu=bpy.data.curves.new(name,'CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=res; cu.resolution_u=8; cu.use_fill_caps=True
    sp=cu.splines.new('NURBS'); sp.points.add(len(pts)-1)
    for i,p in enumerate(pts): sp.points[i].co=(*p,1); sp.points[i].radius=1 if taper is None else taper(i/(len(pts)-1))
    sp.order_u=min(4,len(pts)); sp.use_endpoint_u=not cyclic; sp.use_cyclic_u=cyclic
    if mat: cu.materials.append(mat)
    return link(bpy.data.objects.new(name,cu),parent)
def torus(name,c,R,r,mat,parent=None,rot=(0,0,0),arc=2*PI,seg=48):
    pts=[(math.cos(a)*R,math.sin(a)*R,0) for a in np.linspace(0,arc,seg,endpoint=arc<2*PI-1e-3)]
    o=tube(name,pts,r,mat,parent,cyclic=arc>=2*PI-1e-3); o.location=c; o.rotation_euler=rot; return o

# ---------- fourrure ----------
def fur(obj,n,length,mat,density=None,comb=(0,-.15,-1),lift=.45,clump=.5,rad=.00045,seed=1,segs=5,lenfn=None,curl=.25,stain=None):
    """Sème n poils sur obj (dans son repère local). density(P)->0..1, lenfn(P)->facteur."""
    rs=np.random.RandomState(seed); dg=bpy.context.evaluated_depsgraph_get(); me=obj.evaluated_get(dg).to_mesh()
    V=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',V); V=V.reshape(-1,3)
    me.calc_loop_triangles(); T=np.empty(len(me.loop_triangles)*3,np.int32); me.loop_triangles.foreach_get('vertices',T); T=T.reshape(-1,3)
    N=np.empty(len(V)*3,np.float32); me.vertices.foreach_get('normal',N); N=N.reshape(-1,3); obj.evaluated_get(dg).to_mesh_clear()
    A,B,C=V[T[:,0]],V[T[:,1]],V[T[:,2]]; ar=np.linalg.norm(np.cross(B-A,C-A),axis=1); p=ar/ar.sum()
    k=rs.choice(len(T),int(n),p=p); u=rs.rand(len(k)); w=rs.rand(len(k)); fl=u+w>1; u[fl]=1-u[fl]; w[fl]=1-w[fl]
    P=A[k]+(B-A)[k]*u[:,None]+(C-A)[k]*w[:,None]; Nn=N[T[k,0]]*(1-u-w)[:,None]+N[T[k,1]]*u[:,None]+N[T[k,2]]*w[:,None]
    Nn/=np.linalg.norm(Nn,axis=1)[:,None]+1e-9
    if density is not None:
        keep=rs.rand(len(P))<density(P); P=P[keep]; Nn=Nn[keep]
    m=len(P); cb=np.array(comb,np.float32); cb=cb/np.linalg.norm(cb); tan=cb-Nn*(Nn@cb)[:,None]; tan/=np.linalg.norm(tan,axis=1)[:,None]+1e-3
    sw=np.stack([vnoise(P,9,1.),vnoise(P,9,20.),vnoise(P,9,40.)],1)-.5
    d=tan+sw*1.6+rs.randn(m,3)*.22; d-=Nn*(d*Nn).sum(1)[:,None]*.7; d/=np.linalg.norm(d,axis=1)[:,None]+1e-6
    L=length*(.55+.6*rs.rand(m))*(1 if lenfn is None else lenfn(P)); 
    # mèches : les pointes convergent vers des centres
    cell=length*1.1; ck=np.floor(P/cell+.5*vnoise(P,30,3.)[:,None]); cc=(ck+.5)*cell
    pts=np.empty((m,segs,3),np.float32); cur=P-Nn*length*.05
    rc=rs.randn(m,3)*curl
    for i in range(segs):
        t=i/(segs-1); pts[:,i]=cur
        dd=Nn*(lift*(1-t)+.08)+d*(.35+t)+rc*t; dd/=np.linalg.norm(dd,axis=1)[:,None]
        cur=cur+dd*(L/(segs-1))[:,None]
    tip=pts[:,-1]; off=(cc-P); off-=Nn*(off*Nn).sum(1)[:,None]
    for i in range(segs): pts[:,i]+=off*clump*(i/(segs-1))**1.6
    hc=bpy.data.hair_curves.new(obj.name+'_fur'); hc.add_curves([segs]*m)
    hc.attributes['position'].data.foreach_set('vector',pts.reshape(-1).astype(np.float32))
    ra=hc.attributes.get('radius') or hc.attributes.new('radius','FLOAT','POINT')
    rr=np.tile(rad*np.linspace(1,.25,segs),m)*np.repeat(.7+.6*rs.rand(m),segs); ra.data.foreach_set('value',rr.astype(np.float32))
    if stain is not None:
        sa=hc.attributes.new('stain','FLOAT','CURVE'); sa.data.foreach_set('value',np.clip(stain(P),0,1).astype(np.float32))
    hc.materials.append(mat); o=bpy.data.objects.new(obj.name+'_fur',hc); link(o,obj.parent); o.matrix_local=obj.matrix_local.copy() if obj.parent else obj.matrix_world.copy(); o.location=obj.location; o.rotation_euler=obj.rotation_euler; o.scale=obj.scale
    return o

# ---------- matériaux ----------
class N:
    def __init__(s,name):
        s.m=bpy.data.materials.new(name); s.m.use_nodes=True; s.t=s.m.node_tree; s.t.nodes.clear(); s.out=s.n('ShaderNodeOutputMaterial'); 
    def n(s,typ,**kw):
        x=s.t.nodes.new(typ)
        for k,v in kw.items():
            if hasattr(x,k): setattr(x,k,v)
        return x
    def l(s,a,b): s.t.links.new(a,b); return b
    def bsdf(s,**kw):
        b=s.n('ShaderNodeBsdfPrincipled'); 
        for k,v in kw.items(): b.inputs[k.replace('_',' ')].default_value=v
        s.l(b.outputs[0],s.out.inputs[0]); s.b=b; return b
    def coord(s,scale=1.0,obj=True):
        c=s.n('ShaderNodeTexCoord'); m=s.n('ShaderNodeMapping'); m.inputs['Scale'].default_value=(scale,)*3 if not isinstance(scale,(tuple,list)) else scale
        s.l(c.outputs['Object' if obj else 'UV'],m.inputs[0]); return m.outputs[0]
    def noise(s,scale,detail=6,rough=.6,dist=0,vec=None,w=0):
        x=s.n('ShaderNodeTexNoise'); x.inputs['Scale'].default_value=scale; x.inputs['Detail'].default_value=detail; x.inputs['Roughness'].default_value=rough; x.inputs['Distortion'].default_value=dist
        if vec is None: vec=s.coord()
        s.l(vec,x.inputs['Vector']); return x.outputs[0]
    def ramp(s,fac,stops):
        r=s.n('ShaderNodeValToRGB'); e=r.color_ramp.elements
        while len(e)<len(stops): e.new(.5)
        for i,(p,c) in enumerate(stops):
            e[i].position=p; e[i].color=(*c,1) if len(c)==3 else c
        s.l(fac,r.inputs[0]); return r.outputs[0]
    def mix(s,fac,a,b,mode='MIX'):
        x=s.n('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type=mode
        for v,i in ((fac,0),(a,6),(b,7)):
            if hasattr(v,'node'): s.l(v,x.inputs[i])
            else: x.inputs[i].default_value=v if i==0 else ((*v,1) if len(v)==3 else v)
        return x.outputs[2]
    def math(s,op,a,b=None):
        x=s.n('ShaderNodeMath'); x.operation=op
        for i,v in enumerate((a,b)):
            if v is None: continue
            if hasattr(v,'node'): s.l(v,x.inputs[i])
            else: x.inputs[i].default_value=v
        return x.outputs[0]
    def bump(s,h,strength=.4,dist=.004,prev=None):
        x=s.n('ShaderNodeBump'); x.inputs['Strength'].default_value=strength; x.inputs['Distance'].default_value=dist; s.l(h,x.inputs['Height'])
        if prev is not None: s.l(prev,x.inputs['Normal'])
        s.l(x.outputs[0],s.b.inputs['Normal']); return x.outputs[0]

G3=lambda v:(v,v,v)
def m_metal(name='metal',base=(.45,.44,.42),rust=.5,rough=.35):
    k=N(name); k.bsdf(Metallic=1.0); f=k.ramp(k.noise(9,10,.65,.4),[(.62-rust*.3,G3(0)),(.80-rust*.25,G3(1))])
    g=k.ramp(k.noise(40,6),[(.3,tuple(c*.55 for c in base)),(.7,base)]); r=k.ramp(k.noise(26,8),[(.3,(.05,.018,.008)),(.7,(.20,.075,.028))])
    k.l(k.mix(f,g,r),k.b.inputs['Base Color']); k.l(k.math('SUBTRACT',1.0,k.math('MULTIPLY',f,.85)),k.b.inputs['Metallic'])
    k.l(k.math('ADD',k.math('MULTIPLY',f,.5),k.math('ADD',rough-.12,k.math('MULTIPLY',k.noise(60,4),.25))),k.b.inputs['Roughness'])
    k.bump(k.noise(90,8,.7),.25,.002); return k.m
def m_plain(name,col,rough=.5,metal=0,coat=0,var=.35,scale=20,bump=.15,**kw):
    k=N(name); k.bsdf(Metallic=metal,**kw); k.l(k.ramp(k.noise(scale,8,.65),[(.3,tuple(c*(1-var) for c in col)),(.7,tuple(min(1,c*(1+var*.5)) for c in col))]),k.b.inputs['Base Color'])
    k.l(k.math('ADD',rough-.12,k.math('MULTIPLY',k.noise(scale*2.3,5),.25)),k.b.inputs['Roughness']); k.b.inputs['Coat Weight'].default_value=coat
    if bump: k.bump(k.noise(scale*5,6),bump,.002)
    return k.m
def m_emit(name,col,strength):
    k=N(name); e=k.n('ShaderNodeEmission'); e.inputs[0].default_value=(*col,1); e.inputs[1].default_value=strength; k.l(e.outputs[0],k.out.inputs[0]); return k.m
def m_hair(name,cols,rough=.55,dirt=(.03,.012,.006)):
    k=N(name); hi=k.n('ShaderNodeHairInfo'); b=k.bsdf(Roughness=rough); b.inputs['Specular IOR Level'].default_value=.25; b.inputs['Sheen Weight'].default_value=.15
    c=k.ramp(hi.outputs['Random'],[(i/(len(cols)-1),c) for i,c in enumerate(cols)])
    big=k.ramp(k.noise(3.2,5,.6,.6),[(.42,G3(0)),(.62,G3(1))]); c=k.mix(k.math('MULTIPLY',big,.8),c,dirt)
    root=k.ramp(hi.outputs['Intercept'],[(0,G3(.35)),(.6,G3(1))]); c=k.mix(1.0,c,root,'MULTIPLY')
    at=k.n('ShaderNodeAttribute'); at.attribute_name='stain'; c=k.mix(at.outputs['Fac'],c,(.016,.0028,.0022)); k.l(k.math('SUBTRACT',rough,k.math('MULTIPLY',at.outputs['Fac'],.3)),b.inputs['Roughness'])
    k.l(c,b.inputs['Base Color']); return k.m

# ---------- lumière, caméra, rendu ----------
def area(name,loc,target,size,power,col=(1,1,1),size_y=None,parent=None):
    l=bpy.data.lights.new(name,'AREA'); l.energy=power; l.color=col; l.size=size
    if size_y: l.shape='RECTANGLE'; l.size_y=size_y
    o=bpy.data.objects.new(name,l); o.location=loc; o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return link(o,parent)
def spot(name,loc,target,power,angle=60,blend=.5,col=(1,1,1),r=.03):
    l=bpy.data.lights.new(name,'SPOT'); l.energy=power; l.color=col; l.spot_size=math.radians(angle); l.spot_blend=blend; l.shadow_soft_size=r
    o=bpy.data.objects.new(name,l); o.location=loc; o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return link(o)
def point(name,loc,power,col=(1,1,1),r=.05):
    l=bpy.data.lights.new(name,'POINT'); l.energy=power; l.color=col; l.shadow_soft_size=r; o=bpy.data.objects.new(name,l); o.location=loc; return link(o)
def camera(loc,target,lens=35,roll=0,sensor=36):
    c=bpy.data.cameras.new('cam'); c.lens=lens; c.sensor_width=sensor; c.clip_start=.01; o=bpy.data.objects.new('cam',c); o.location=loc
    q=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y'); o.rotation_mode='QUATERNION'; o.rotation_quaternion=q@Euler((0,0,roll)).to_quaternion(); link(o); bpy.context.scene.camera=o; return o
def render(path,w,h,spp=32,transparent=False,exposure=0,bounces=4,view='AgX',look=None,border=None,fmt='PNG'):
    s=bpy.context.scene; r=s.render; r.resolution_x=w; r.resolution_y=h; r.resolution_percentage=100; r.film_transparent=transparent
    c=s.cycles; c.device='CPU'; c.samples=spp; c.use_adaptive_sampling=True; c.adaptive_threshold=.05; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'
    c.max_bounces=bounces; c.diffuse_bounces=min(3,bounces); c.glossy_bounces=min(3,bounces); c.transmission_bounces=4; c.transparent_max_bounces=6; c.caustics_reflective=False; c.caustics_refractive=False
    c.sample_clamp_indirect=4; r.use_persistent_data=True; r.threads_mode='AUTO'; c.debug_use_spatial_splits=False
    s.cycles_curves.shape='RIBBONS'
    s.view_settings.view_transform=view; s.view_settings.exposure=exposure
    if look: s.view_settings.look=look
    r.use_border=border is not None
    if border: r.border_min_x,r.border_min_y,r.border_max_x,r.border_max_y=border; r.use_crop_to_border=True
    r.image_settings.file_format=fmt; r.image_settings.color_mode='RGBA' if transparent else 'RGB'; r.filepath=path
    bpy.ops.render.render(write_still=True)
