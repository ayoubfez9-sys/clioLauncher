"""Le Cheval : au bout du couloir. Il se tient debout."""
from nm2lib import *
reset(); r=random.Random(2); cam=Vector((.05,-1.50,1.50)); skin=m_pale(); hsk=m_pale('tetep',((.085,.070,.060),(.20,.165,.14),(.31,.265,.23),(.38,.34,.30)),.25,9); nail=m_plain('ong',(.030,.024,.020),.4,coat=.3); teeth=m_plain('dt',(.42,.37,.27),.35,scale=40,coat=.4,var=.55,bump=.2); void=m_plain('noir',(.002,.0015,.0015),.25,coat=.6,bump=0); thr=m_plain('fil',(.012,.010,.009),.7); hair=m_hair('crin',[(.010,.009,.009),(.030,.026,.024)],.35,(.01,.008,.006))
corridor(1.75,2.52,14,-4,wall=((.13,.125,.105),(.21,.20,.17)),low=(.055,.062,.055),floor=((.02,.018,.017),(.055,.05,.045)))
T=empty('T',(0,1.42,1.14),None,(math.radians(7),0,math.radians(4))); L=.70; torso(T,skin,L,1.02); bpy.context.view_layer.update(); M=T.matrix_world
sh=[M@Vector((s*.205,.010,L-.055)) for s in (-1,1)]
for s,A in zip((-1,1),sh):
    B_=Vector((s*.315,1.42,1.235)); C=Vector((s*.300,1.33,.735)); arm((A,B_,C),skin,(.044,.032,.027,.019),s*2.); hand(None,C,(s*.02,-.03,-1),(s*.75,-.65,0),.46,skin,nail,.16,(.06,.10,.12),.0118,4+s,s,tsp=.35)
legs(T,[((s*.080,1.42,1.10),(s*.125,1.36,.60),(s*.120,1.45,.075)) for s in (-1,1)],skin)
pan=m_plain('pantalon',(.012,.011,.011),.9,scale=9,var=.6,bump=.7)
sdf_obj('bassin',lambda P:np.maximum(S.ell(P,(0,.005,-.03),(.158,.120,.140))+np.sin(P[:,0]*60+fbm(P,7)*9)*.004+(fbm(P,12)-.5)*.02,P[:,2]-.055+(vnoise(P,18)-.5)*.02),(-.20,-.17,-.20),(.20,.17,.09),.0068,pan,T,smooth=2)
for s in (-1,1): limb('jambe',[(s*.080,1.42,1.10),(s*.125,1.36,.60),(s*.120,1.44,.16)],[.108,.078,.070],pan,.0085,.05,.045,9,None,lambda P,d:np.maximum(d+np.sin(P[:,2]*30+P[:,0]*24+fbm(P,7)*9)*.007,.17-P[:,2]+(vnoise(P,16)-.5)*.10),s*2.,smooth=2)
# cou d'homme cousu à une tête de cheval
N0=M@Vector((0,.012,L-.03)); H=empty('tete',(.0,1.14,2.045),None,(math.radians(31),math.radians(-13),math.radians(3))); H.scale=(1.14,)*3; bpy.context.view_layer.update(); N1=H.matrix_world@Vector((0,.07,-.045))
limb('cou',[tuple(N0),tuple(N0.lerp(N1,.5)+Vector((0,.03,0))),tuple(N1)],[.066,.064,.080],hsk,.0052,.03,.012,18,None,lambda P,d:d+np.sin(P[:,2]*110+fbm(P,9)*8)*.0024)
mid=N0.lerp(N1,.36)+Vector((0,.018,0))
for i in range(15): a=-1.5+i*.215; p=mid+Vector((math.sin(a)*.071,-math.cos(a)*.069,.006*math.sin(i*3))); tube('pt',[p+Vector((.004,0,-.018)),p+Vector((math.sin(a),-math.cos(a),0))*.006,p+Vector((-.004,0,.018))],.0019,thr,res=2)
lip=lambda y:-.043+.016*np.clip((-y-.30)/.18,0,1)
sdf_obj('face',lambda P:np.maximum(horse(P),np.where(P[:,1]<-.10,lip(P[:,1])-P[:,2],-9.))+(fbm(P,20)-.5)*.007+np.sin(P[:,1]*170+fbm(P,14)*9)*.0009,(-.14,-.53,-.15),(.14,.17,.16),.0031,hsk,H,smooth=1)
J=empty('mach',(0,-.02,-.055),H,(math.radians(6),0,math.radians(-3)))
def jw(P): d=smin(chain(P,[(-.052,.02,-.01),(-.040,-.16,-.024),(-.022,-.39,-.014)],[.030,.021,.021],.02),chain(P,[(.052,.02,-.01),(.040,-.16,-.024),(.022,-.39,-.014)],[.030,.021,.021],.02),.03); return np.maximum(smin(d,S.ell(P,(0,-.40,-.018),(.040,.036,.026)),.02),P[:,2]-.002)
sdf_obj('machb',lambda P:jw(P)+(fbm(P,20)-.5)*.006,(-.10,-.46,-.07),(.10,.08,.03),.0033,hsk,J,smooth=1); sdf_obj('noirg',lambda P:S.ell(P,(0,-.20,-.030),(.042,.225,.030)),(-.06,-.45,-.07),(.06,.05,.02),.005,void,H)
for par,z,sg,k,n in ((H,-.030,-1,1.,6),(J,-.002,1,.86,6)):
    for i in range(n): a=(-(n-1)/2+i)*.34; tooth(par,(math.sin(a)*.036*k,-.424-math.cos(a)*.034+(.03 if sg>0 else 0),z),(math.sin(a)*.10+r.uniform(-.06,.06),-.18+r.uniform(-.05,.05),sg),.044*r.uniform(.9,1.12),.0165,teeth,.6,r,taper=.12)
    for s in (-1,1):
        for i in range(6): tooth(par,(s*.040*k,-.375+i*.036,z-.006*sg),(r.uniform(-.06,.06),r.uniform(-.06,.06),sg),.024,.020,teeth,.8,r,taper=.1)
for s in (-1,1):
    sphere('creux',(s*.066,-.098,.048),.036,void,H,30); sphere('pup',tuple(Vector((s*.071,-.106,.049))+aim(H,(s*.071,-.106,.049),cam).normalized()*.0335),.0034,m_emit('pt',(1,.95,.86),2.2),H,12)
    e=sdf_obj('oreille',lambda P:np.maximum(smax(S.ell(P,(0,0,.065),(.026,.016,.078)),-S.ell(P,(0,-.015,.070),(.018,.015,.064)),.004),-(P[:,2]+.005))+(vnoise(P,40)-.5)*.005,(-.05,-.04,-.02),(.05,.04,.16),.0036,hsk,H,(s*.056,.050,.105)); e.rotation_euler=(-.55,s*.75,s*.3)
n=int(700*Q+200); q=np.random.RandomState(4); t=q.rand(n); side=np.where(q.rand(n)<.6,-1.,1.); strands('crin',np.stack([q.randn(n)*.012,.02+.09*t,.122-.05*t],1),np.stack([side*.7,-.1+0*t,.2+0*t],1),q.uniform(.25,.60,n),hair,H,rad=.0010,K=14,wav=.006,clump=40,avoid=horse)
camera(cam,(-.01,1.2,1.60),36,.045); torch(cam,(0,1.2,1.62),210,50,1.); area('fd',(.3,5.5,2.2),(0,1.4,1.4),.5,5,(.6,.75,1))
fin('cheval',seed=3,key=.13,box=(.35,.2,.65,.8))
