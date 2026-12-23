"""Le Cerf : un crâne sous des bois trop larges pour la porte."""
from nm2lib import *
reset(); K=mats(); r=random.Random(6); cam=Vector((.0,-1.62,1.36))
bone=N('os'); bone.bsdf(Roughness=.52,Coat_Weight=.12); nz=bone.noise(9,9,.7,.5); c=bone.ramp(nz,[(.28,(.17,.125,.080)),(.50,(.42,.36,.27)),(.74,(.60,.54,.44))]); su=bone.ramp(bone.noise(13,3,.5,2.6),[(.492,G3(0)),(.5,G3(1)),(.508,G3(0))]); c=bone.mix(bone.math('MULTIPLY',su,.65),c,(.035,.022,.013)); bone.l(c,bone.b.inputs['Base Color']); bone.bump(bone.math('SUBTRACT',bone.math('MULTIPLY',bone.noise(80,6),.5),bone.math('MULTIPLY',su,.6)),.4,.002); bone=bone.m
ant=N('bois'); ant.bsdf(Roughness=.7); ant.l(ant.ramp(ant.noise(12,8,.65,.3),[(.3,(.060,.042,.028)),(.7,(.23,.18,.13))]),ant.b.inputs['Base Color']); ant.bump(ant.noise(30,7,.7,.2,ant.coord((3,3,.6))),.9,.005); ant=ant.m
tooth_=m_plain('dtc',(.46,.38,.25),.35,scale=60,coat=.4,var=.55,bump=.2); fur_=m_hair('poil',[(.010,.009,.008),(.030,.026,.023),(.018,.015,.013)],.5,(.008,.006,.005)); skin=m_plain('peaun',(.17,.145,.125),.55,scale=14,var=.6,bump=.8,coat=.15); tape=m_plain('bande',(.016,.013,.011),.55,bump=0)
W=m_wall('mur',((.12,.115,.10),(.20,.19,.165)),1.8); wd=m_plain('ch',(.10,.085,.065),.5,var=.55,scale=7); x0,x1,zt=-.50,.50,2.10
box('mg',(x0-1.55,.30,1.4),(3.0,.16,2.8),W,bevel=0); box('md',(x1+1.55,.30,1.4),(3.0,.16,2.8),W,bevel=0); box('mh',(0,.30,zt+.9),(x1-x0+.4,.158,1.8),W,bevel=0)
for x in (x0,x1): box('c',(x+(-.045 if x<0 else .045),.21,zt/2),(.10,.05,zt),wd,bevel=.008)
box('c',(0,.21,zt+.045),(x1-x0+.19,.05,.10),wd,bevel=.008); box('sol',(0,0,-.05),(7,9,.1),m_wall('sl',((.02,.017,.014),(.05,.042,.034)),2,rough=.4),bevel=0)
H=empty('tete',(.0,.0,1.63),None,(math.radians(36),math.radians(-12),math.radians(-17))); H.scale=(1.42,)*3
def skull(P):
    x=np.abs(P[:,0]); q=np.stack([x,P[:,1],P[:,2]],1); d=S.ell(P,(0,.055,.018),(.055,.075,.052)); d=smin(d,S.ell(P,(0,-.015,.030),(.060,.060,.034)),.03)
    sn=np.stack([P[:,0]*1.18,P[:,1],P[:,2]],1); d=smin(d,chain(sn,[(0,-.050,.016),(0,-.150,-.004),(0,-.262,-.026)],[.046,.032,.0165],.02),.03)
    d=smin(d,S.ell(q,(.060,-.040,.014),(.020,.036,.032)),.014); d=smax(d,-S.ell(q,(.070,-.048,.012),(.030,.0265,.0255)),.005); d=smax(d,-S.ell(q,(.040,-.094,.006),(.010,.017,.008),(0,0,.4)),.006)
    d=smin(d,chain(q,[(.064,-.020,-.010),(.066,.020,-.018),(.052,.062,-.014)],[.0070,.0060,.0070],.006),.008); d=smax(d,-S.ell(P,(0,-.222,.002),(.0135,.056,.0150),(-.20,0,0)),.005); d=smin(d,S.box(P,(0,-.205,-.014),(.0016,.05,.010)),.002)
    for s in (-1,1): d=smin(d,S.cap(P,(s*.0085,-.245,-.034),(s*.0100,-.312,-.046),.0062,.0040),.006)
    d=smin(d,S.ell(q,(.024,-.115,-.026),(.012,.062,.013)),.010); return smin(d,S.cap(q,(.034,.026,.052),(.040,.030,.078),.0165,.0165),.012)
sdf_obj('crane',lambda P:skull(P)+(fbm(P,30)-.5)*.0030,(-.11,-.33,-.08),(.11,.15,.10),.0021,bone,H,smooth=1)
J=empty('mach',(0,.045,-.030),H,(math.radians(7),0,math.radians(1)))
def jw(P): q=np.stack([np.abs(P[:,0]),P[:,1],P[:,2]],1); d=chain(q,[(.053,.0,.010),(.050,-.010,-.045),(.034,-.120,-.050),(.012,-.240,-.040),(.009,-.318,-.030)],[.0075,.012,.0095,.0070,.0062],.010); return smin(d,S.ell(q,(.048,-.018,-.030),(.006,.030,.034)),.010)
sdf_obj('machb',lambda P:jw(P)+(fbm(P,30)-.5)*.0026,(-.08,-.34,-.08),(.08,.03,.04),.0022,bone,J,smooth=1)
for s in (-1,1):
    for i in range(7): t=i/6; tooth(H,(s*(.026-.006*t+.004),-.070-.092*t,-.036+.0*t),(0,0,-1),.0150*(1-.2*t),.0125,tooth_,.8,r,taper=.25); tooth(J,(s*(.036-.013*t),-.105-.095*t,-.042),(0,0,1),.0125*(1-.2*t),.0115,tooth_,.8,r,taper=.25)
    for i in range(3): tooth(J,(s*(.0030+.0052*i),-.318+.004*i,-.027),(s*.12*i,-.55,1),.0150,.0062,tooth_,.5,r)
    sphere('creux',(s*.060,-.036,.012),.0235,K['void'],H,24); c=Vector((s*.064,-.046,.012)); a=aim(H,c,cam).normalized(); a=(a+Vector((s*.55,0,.1))).normalized(); sphere('pt',tuple(c+a*.0245),.0030,m_emit('pte',(1,.93,.82),4.),H,12)
# bois immenses, asymétriques
def antler(s,seed):
    q=random.Random(seed); b=[(s*.040,.030,.078),(s*.085,.075,.150),(s*.190,.120,.215),(s*.310,.100,.300),(s*.375,.030,.420),(s*.360,-.050,.535)]; b=[b[0]]+[tuple(v+q.uniform(-.018,.018) for v in p) for p in b[1:]]; p=spline(b,60); m=len(p); rr=[.0170*(1-.72*i/(m-1)) for i in range(m)]; limb('ram',p,rr,ant,.0042,.006,.006,34,H)
    for f,dv,L in ((.05,(s*.10,-.75,.55),.135),(.30,(s*-.05,-.55,.90),.190),(.50,(s*.15,-.50,1.),.240),(.70,(s*.70,-.10,.75),.200),(.86,(s*-.45,-.25,.9),.150)):
        i=int(f*(m-1)); a=Vector(p[i]); d=Vector([v+q.uniform(-.12,.12) for v in dv]).normalized(); u=Vector((0,-.25,.5)); t=[a,a+d*L*.35,a+d*L*.7+u*L*.12,a+d*L+u*L*.32]; t=spline([tuple(v) for v in t],15); limb('and',t,[rr[i]*.80*(1-.80*k/(len(t)-1)) for k in range(len(t))],ant,.0040,.005,.004,34,H)
    return p
A1,A2=antler(-1,3),antler(1,8)
torus('mol',(-.041,.031,.082),.0200,.0050,ant,H,(.2,-.4,0),seg=20); torus('mol',(.041,.031,.082),.0200,.0050,ant,H,(.2,.4,0),seg=20)
bpy.context.view_layer.update(); M=H.matrix_world
# bande magnétique accrochée aux bois
for k in range(13):
    p=M@Vector((A1 if k%2 else A2)[r.randint(16,58)]); L=r.uniform(.25,.75); sw=r.uniform(-.05,.05); pts=[p+Vector((0,0,.012)),p+Vector((sw*.4,-.012,-L*.3)),p+Vector((sw*1.2,.006,-L*.65)),p+Vector((sw,-.01,-L))]; pp=spline([tuple(v) for v in pts],24); V=[];F=[]; a0=r.uniform(0,3)
    for i,q_ in enumerate(pp): a=a0+i*.16; dx=Vector((math.cos(a),math.sin(a),0))*.0050; V+=[tuple(Vector(q_)-dx),tuple(Vector(q_)+dx)]
    F=[(2*i,2*i+1,2*i+3,2*i+2) for i in range(len(pp)-1)]; me=bpy.data.meshes.new('b'); me.from_pydata(V,[],F); me.materials.append(tape); me.shade_smooth(); link(bpy.data.objects.new('bande',me))
# corps noir : cou de poils, épaules, bras interminables
def corps(P): d=S.ell(P,(0,.80,1.42),(.30,.22,.34)); d=smin(d,S.cap(P,(-.30,.80,1.62),(.30,.80,1.62),.095),.10); return smin(d,chain(P,[tuple(M@Vector((0,.085,.0))),(0,.42,1.74),(0,.80,1.60)],[.085,.115,.16],.05),.08)
co=sdf_obj('corps',lambda P:corps(P)+(fbm(P,8)-.5)*.03,(-.48,.05,.95),(.48,1.10,1.95),.013,skin)
n=int(15000*Q+4000); q=np.random.RandomState(3); me=co.data; V=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',V); V=V.reshape(-1,3); Nn=np.empty(len(V)*3,np.float32); me.vertices.foreach_get('normal',Nn); Nn=Nn.reshape(-1,3); ii=q.randint(0,len(V),n); strands('poils',V[ii],Nn[ii]+[0,-.25,0],q.uniform(.12,.36,n),fur_,None,rad=.0009,K=12,wav=.005,clump=40,seed=4,lead=.35,fall=.9)
for s in (-1,1):
    x=x0 if s<0 else x1; z=1.18 if s<0 else .98; A=(s*.33,.80,1.60); B_=(s*.44,.86,z+.02); C=(x-s*.034,.485,z); arm((A,B_,C),skin,(.052,.038,.032,.021),s*2.); hand(None,C,(s*.06,-1,.08),(-s,-.05,.05),.46,skin,K['nail'],.18,(.12,1.15,.42),.0112,6+s,-s*-1 if s<0 else 1,tsp=.5)
camera(cam,(.0,.2,1.55),30,.03); torch(cam,(0,.1,1.62),80,60,1.,(-.24,.02,.16)); area('fd',(.5,2.6,2.0),(0,.7,1.7),.5,7,(.6,.75,1)); area('fd2',(-.7,1.9,2.1),(0,.4,1.9),.4,4,(.6,.75,1))
fin('cerf',seed=5,key=.24,box=(.38,.30,.62,.60))
