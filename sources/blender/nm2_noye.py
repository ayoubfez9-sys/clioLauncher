"""Le Noyé : mi-homme, mi-dauphin, dans la gaine inondée. Il remonte respirer."""
from nm2lib import *
reset(); K=mats(); K['teeth']=m_plain('dt2',(.66,.60,.47),.25,scale=60,coat=.7,var=.35,bump=.1); cam=Vector((-.02,-1.02,.50)); r=random.Random(4); ZW=.350
def m_wet(name):
    k=N(name); k.bsdf(Roughness=.20,Coat_Weight=.9); k.b.inputs['Coat Roughness'].default_value=.06; t=k.n('ShaderNodeTexCoord'); s=k.n('ShaderNodeSeparateXYZ'); k.l(t.outputs['Object'],s.inputs[0]); h=k.math('ADD',k.math('MULTIPLY',s.outputs[2],5.),k.math('MULTIPLY',k.noise(9,8,.65,.8),.55))
    c=k.ramp(h,[(.02,(.40,.375,.345)),(.26,(.27,.255,.24)),(.46,(.115,.115,.118)),(.80,(.060,.062,.068))]); sc=k.n('ShaderNodeTexNoise'); sc.inputs['Scale'].default_value=30; sc.inputs['Detail'].default_value=2; k.l(k.coord((.25,2.2,1.4)),sc.inputs['Vector']); c=k.mix(k.math('MULTIPLY',k.ramp(sc.outputs[0],[(.60,G3(0)),(.625,G3(1)),(.65,G3(0))]),.5),c,(.40,.37,.34)); v=k.ramp(k.noise(15,6,.6,3.),[(.485,G3(0)),(.5,G3(1)),(.515,G3(0))]); c=k.mix(k.math('MULTIPLY',v,.35),c,(.10,.05,.07)); k.l(c,k.b.inputs['Base Color']); k.b.inputs['Subsurface Weight'].default_value=.12; k.b.inputs['Subsurface Scale'].default_value=.01; k.bump(k.math('ADD',k.noise(50,7,.6),k.math('MULTIPLY',k.noise(170,3),.5)),.30,.002); return k.m
wet=m_wet('mouille'); gum=m_skin('gen',[(.05,.012,.014),(.15,.045,.045),(.24,.09,.085)],.2,.2,.4,(.05,.0,.02),1.)
H=empty('tete',(.05,.03,.482),None,(math.radians(3),math.radians(-9),math.radians(-27))); H.scale=(1.36,)*3
EY=lambda s:(s*.0385,-.0610,.0100)
line=lambda y:-.052+.030*np.clip((y+.085)/.085,0,1)**1.7-.010*np.clip((-y-.09)/.17,0,1)
def upper(P):
    x=np.abs(P[:,0]); q=np.stack([x,P[:,1],P[:,2]],1); d=S.ell(P,(0,.018,.036),(.0720,.094,.078)); d=smin(d,S.ell(P,(0,-.020,-.026),(.058,.060,.066)),.03); d=smin(d,S.ell(P,(0,-.056,.034),(.040,.040,.034)),.025)
    d=smin(d,chain(P,[(0,-.050,-.018),(0,-.125,-.036),(0,-.200,-.046),(0,-.262,-.050)],[.040,.0250,.0170,.0125],.02),.028)
    d=smin(d,S.cap(q,(.012,-.082,.030),(.058,-.050,.030),.0085,.0075),.014); d=smin(d,S.cap(q,(.060,-.022,-.006),(.030,-.090,-.026),.0090,.006),.018); d=smax(d,-S.ell(q,(.0400,-.0800,.0090),(.0190,.0220,.0140)),.009)
    d=smax(d,-S.ell(P,(.002,-.070,.076),(.0095,.0050,.016),(.9,0,0)),.004); d=smin(d,smax(S.ell(q,(.0750,.014,-.002),(.0060,.0150,.0220),(0,0,.35)),-S.ell(q,(.0820,.008,.0),(.0060,.0090,.0150)),.003),.005); return d
def cutU(P): return np.where(P[:,1]<-.004,line(P[:,1])-P[:,2],-9.)
def lower(P): return smin(chain(P,[(0,.012,-.066),(0,-.060,-.074),(0,-.140,-.068),(0,-.248,-.069)],[.046,.032,.0180,.0105],.02),S.ell(P,(0,.02,-.075),(.052,.05,.035)),.02)
lips=lambda P:.0032*np.exp(-((P[:,2]-line(P[:,1]))/.0042)**2)*(P[:,1]<-.02)
rough=lambda P,o:(fbm(P,26,o)-.5)*.0052+(vnoise(P,90,o)-.5)*.0008
sdf_obj('face',lambda P:np.maximum(upper(P)-lips(P),cutU(P)+(vnoise(P,60)-.5)*.003)+rough(P,0),(-.100,-.300,-.100),(.100,.125,.130),.0021,wet,H,smooth=1)
J=empty('mach',(0,-.004,-.030),H,(math.radians(8),0,math.radians(3))); off=np.array([0,-.004,-.030],np.float32)
sdf_obj('machb',lambda P:np.maximum(lower(P+off)-lips(P+off),np.where(P[:,1]+off[1]<-.004,P[:,2]+off[2]-line(P[:,1]+off[1]),-9.)+(vnoise(P,60,3.)-.5)*.003)+rough(P,4.),(-.075,-.28,-.10),(.075,.09,.05),.0022,wet,J,smooth=1)
sdf_obj('palais',lambda P:np.maximum(upper(P)+.0045,np.abs(P[:,2]-line(P[:,1])-.004)-.004),(-.07,-.29,-.09),(.07,.0,.0),.0026,gum,H); sdf_obj('plancher',lambda P:np.maximum(lower(P+off)+.0040,np.abs(P[:,2]+off[2]-line(P[:,1]+off[1])+.005)-.004),(-.07,-.28,-.07),(.07,.0,.03),.0026,gum,J)
def edge(fn,y,z):
    for x in np.linspace(.06,.001,120):
        if fn(np.array([[x,y,z]],np.float32))[0]<.0015: return x
    return .004
for s in (-1,1):
    for i in range(25):
        t=i/24; y=-.262+.205*t
        if r.random()>.08: zl=float(line(np.array([y]))[0]); x=edge(upper,y,zl+.002)-.0022; L=.0125*r.uniform(.7,1.25)*(1-.25*t); tube('d',[(s*x,y,zl+.004),(s*x*1.02,y-.0004,zl-L*.45),(s*(x-.0008),y+.0016,zl-L)],.0024,K['teeth'],H,taper=lambda u:1-.86*u,res=2)
        y2=-.250+.195*t; zl=float(line(np.array([y2]))[0])
        if r.random()>.08: x=edge(lower,y2,zl-.003)-.0022; L=.0115*r.uniform(.7,1.25)*(1-.25*t); tube('d',[tuple(Vector((s*x,y2,zl-.004))-Vector(off)),tuple(Vector((s*x*1.02,y2,zl+L*.45))-Vector(off)),tuple(Vector((s*(x-.0008),y2+.0016,zl+L))-Vector(off))],.0022,K['teeth'],J,taper=lambda u:1-.86*u,res=2)
    c=EY(s); eye2(H,c,.0132,cam,1.6,(.075,.055,.035),(.62,.56,.49),.15,ri=.42)
    def lids(P): q=P-np.array(c,np.float32); return np.maximum(np.maximum(np.abs(S.ell(q,(0,0,0),(.0154,)*3))-.0012,-(np.abs(q[:,2]+.0006)-.0088*np.clip(1-(q[:,0]/.0160)**2,0,1)**.6)),q[:,1]-.004)
    sdf_obj('paup',lids,(c[0]-.019,c[1]-.019,c[2]-.019),(c[0]+.019,c[1]+.010,c[2]+.019),.0012,wet,H,smooth=1)
bpy.context.view_layer.update(); M=H.matrix_world; n0=M@Vector((0,.045,-.06))
limb('cou',[tuple(M@Vector((0,.035,-.01))),tuple(n0),(.03,.22,.26)],[.082,.080,.092],wet,.006,.03,.012,16)
sdf_obj('epaules',lambda P:smin(S.cap(P,(-.27,.34,.315),(.31,.36,.325),.062,.062),S.ell(P,(.02,.42,.27),(.22,.20,.13)),.06)+(fbm(P,12)-.5)*.014,(-.40,.12,.20),(.44,.66,.45),.0072,wet)
# une main sort de l'eau, juste devant
hand(None,(-.235,-.12,.275),(.10,-.62,.78),(.0,.80,.60),.40,wet,K['nail'],.30,(.30,.55,.50),.0118,5,-1)
# eau noire
nx=260; V=[];F=[]; q=np.random.RandomState(3); X,Y=np.meshgrid(np.linspace(-.62,.62,nx),np.linspace(-1.1,2.6,nx*2)); P2=np.stack([X.ravel(),Y.ravel(),0*X.ravel()],1).astype(np.float32); hx,hy=.06,.0; R1=np.hypot(X-hx,Y-hy); R2=np.hypot(X+.22,Y+.18); Zz=ZW+.0045*np.sin(R1*70)*np.exp(-R1*3.2)+.0035*np.sin(R2*95)*np.exp(-R2*6)+((vnoise(P2,7)-.5)*.006).reshape(X.shape)
V=np.stack([X.ravel(),Y.ravel(),Zz.ravel()],1).tolist(); w_=nx; F=[(j*w_+i,j*w_+i+1,(j+1)*w_+i+1,(j+1)*w_+i) for j in range(2*nx-1) for i in range(nx-1)]; eau=N('eau'); eau.bsdf(Roughness=.035,Coat_Weight=1.); eau.b.inputs['Base Color'].default_value=(.0025,.0028,.0025,1); me=bpy.data.meshes.new('eau'); me.from_pydata(V,[],F); me.materials.append(eau.m); me.shade_smooth(); link(bpy.data.objects.new('eau',me))
duct=m_metal('tole',(.13,.13,.125),.6,.40); w,h=.62,1.0
for s in (-1,1): box('g',(s*(w+.03),1.2,h/2),(.06,6,h),duct,bevel=0)
box('g',(0,1.2,h+.03),(2*w,6,.06),duct,bevel=0)
for y in (-.50,.62,1.75):
    for s in (-1,1): box('n',(s*(w-.012),y,h/2),(.024,.05,h),duct)
    box('n',(0,y,h-.012),(2*w,.05,.024),duct)
camera(cam,(-.015,0,.455),32,.03); torch(cam,(.02,0,.50),34,50,1.,(.15,.02,.05)); area('fd',(0,2.4,.9),(0,.4,.45),.4,2.2,(.6,.75,1)); fin('noye',seed=8,key=.24,box=(.3,.25,.7,.6))
