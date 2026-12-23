"""Le Cerf, Le Cheval, Le Noyé, Le Corbeau : modèles articulés pour le jeu. Chaque os pointe vers -Z, le visage vers -Y."""
from nm2lib import *
from nm2_corbeau import m_os,m_plume,crane,machoire,Plumes
def V3(*a): return Vector(a)
def mains(p,sx,nm,skin,nail,k=1.,palm=(.036,.0165,.055)):
    ha=p['ha'+nm]; sdf_obj('spa',lambda P:smin(S.ell(P,(0,0,-.052*k),tuple(v*k for v in palm)),S.ell(P,(sx*-.026*k,-.008,-.035*k),(.016*k,.014*k,.032*k)),.015)+(fbm(P,26)-.5)*.005,(-.065*k,-.04*k,-.13*k),(.065*k,.04*k,.025),.0035,skin,ha)
    for i in range(5):
        tb=i==4; x=((-.028+i*.0187)if not tb else sx*-.036)*k; par=ha; q=empty(f'f{nm}{i}0',(x,-.002,(-.098 if not tb else -.045)*k),ha,(0,(-.12+i*.08)*-1 if not tb else sx*.8,0)); p[f'f{nm}{i}0']=q
        for s_,L in enumerate((.088,.074,.062) if not tb else (.055,.050,.040)):
            L*=k; r1=(.0098-.0016*s_)*k**.6; sdf_obj('sph',lambda P:smin(S.cap(P,(0,0,0),(0,0,-L),r1*.80,r1*.68),S.ell(P,(0,0,0),(r1*1.20,)*3),.006)+(vnoise(P,120)-.5)*.0012,(-.02,-.02,-L-.012),(.02,.02,.016),.0024,skin,q,smooth=1)
            if s_<2: n=empty(f'f{nm}{i}{s_+1}',(0,0,-L),q); p[f'f{nm}{i}{s_+1}']=n; q=n
        tube('snl',[(0,-.001,-L+.004),(0,-.004,-L-.016),(0,-.012,-L-.044)],.0060*k**.5,nail,q,taper=lambda t:1-.88*t,res=2)
def bipede(name,hz,L1,L2,hx,hzz,ch,sh,U,F,nk,hd):
    R=empty(name); p=dict(root=R); p['hips']=empty('hips',(0,0,hz),R); p['chest']=empty('chest',ch,p['hips']); p['neck']=empty('neck',nk,p['chest']); p['head']=empty('head',hd,p['neck'])
    for sx,nm in ((-1,'L'),(1,'R')):
        p['sh'+nm]=empty('sh'+nm,(sx*sh[0],sh[1],sh[2]),p['chest']); p['el'+nm]=empty('el'+nm,(0,0,-U),p['sh'+nm]); p['ha'+nm]=empty('ha'+nm,(0,0,-F),p['el'+nm]); p['hp'+nm]=empty('hp'+nm,(sx*hx,0,hzz),p['hips']); p['kn'+nm]=empty('kn'+nm,(0,0,-L1),p['hp'+nm]); p['an'+nm]=empty('an'+nm,(0,0,-L2),p['kn'+nm])
    return p
def bras(p,nm,sx,U,F,skin,r=(.045,.031,.027,.019),o=0.):
    limb('sua',[(0,0,.0),(0,0,-U*.35),(0,0,-U)],[r[0],r[0]*.84,r[1]],skin,.0050,.03,.009,18,p['sh'+nm],lambda P,d:smin(d,S.ell(P,(0,0,.0),(r[0]*1.18,r[0]*1.1,r[0]*1.15)),.03),o)
    limb('sfa',[(0,0,.0),(0,0,-F*.25),(0,0,-F*.68),(0,0,-F)],[r[1],r[1]*1.05,r[2]*.86,r[3]],skin,.0048,.02,.008,20,p['el'+nm],lambda P,d:smin(smin(d,S.ell(P,(0,.004,0),(r[1]*1.12,r[1]*1.2,r[1]*1.2)),.012),S.cap(P,(sx*.010,.004,-F*.3),(sx*.009,.003,-F*.96),r[2]*.52,r[3]*.55),.010),o+3)
    sphere('poi',(0,0,0),r[3]*1.12,skin,p['ha'+nm],20)
def torse(par,skin,L=.66,w=1.,dz=-.10,res=.0062,name='torse'):
    T=empty('tt',(0,0,dz),par); return torso(T,skin,L,w,res=res,name=name)
def eyes_(p,sub,pts,extra):
    bpy.context.view_layer.update(); M=p['head'].matrix_world.inverted()@sub.matrix_world; p['yeux']=[[round(v,4) for v in M@Vector(c)] for c in pts]
# ------------------------------------------------------------------ LE CERF
def build_cerf():
    import re
    src=open('/home/claude/b3d/nm2_cerf.py').read(); U,F,L1,L2=.46,.50,.53,.50; r=random.Random(6)
    p=bipede('cerf',1.12,L1,L2,.085,-.04,(0,0,.10),(.215,.01,.52),U,F,(0,.0,.57),(0,-.075,.20))
    skin=m_plain('peaun',(.075,.064,.056),.55,scale=14,var=.65,bump=.9,coat=.15); dark=m_plain('noirp',(.020,.017,.015),.8,scale=10,var=.6,bump=.8); nail=m_plain('ong',(.030,.024,.020),.35,coat=.4); hm=m_hair('poil',[(.010,.009,.008),(.030,.026,.023),(.018,.015,.013)],.5,(.008,.006,.005)); void=m_plain('noir',(.0015,.001,.001),.7,bump=0)
    env=dict(globals()); a=src.index("bone=N('os')"); b=src.index("tooth_=m_plain"); exec(src[a:b],env); bone,ant=env['bone'],env['ant']; tooth_=m_plain('dtc',(.46,.38,.25),.35,scale=60,coat=.4,var=.55,bump=.2); env.update(tooth_=tooth_,r=r,K=dict(void=void))
    H=empty('cr',(0,.0,.0),p['head'],(math.radians(33),0,0)); H.scale=(1.42,)*3; env['H']=H; env['m_emit']=lambda *a:void; env['cam']=(0,-9,0)
    a=src.index("def skull(P):"); b=src.index("J=empty('mach'"); exec(src[a:b],env)
    J=empty('jaw',(0,.045,-.030),H,(math.radians(5),0,0)); p['jaw']=J; env['J']=J; a=src.index("def jw(P):"); b=src.index("for s in (-1,1):\n    for i in range(7)"); exec(src[a:b],env)
    a=b; b=src.index("    sphere('creux'"); exec(src[a:b],env)
    for s in (-1,1): sphere('creux',(s*.060,-.036,.012),.0235,void,H,20)
    a=src.index("def antler("); b=src.index("bpy.context.view_layer.update(); M=H.matrix_world"); exec(src[a:b],env); A1,A2=env['A1'],env['A2']
    eyes_(p,H,[(s*.0655,-.064,.014) for s in (-1,1)],0)
    # corps : cage maigre sous un manteau de poils
    c=sdf_obj('corps',lambda P:smin(smin(S.ell(P,(0,.02,.34),(.185,.135,.27)),S.cap(P,(-.19,.02,.51),(.19,.02,.51),.070),.09),S.cap(P,(0,.02,-.05),(0,.02,.2),.10,.12),.08)+(fbm(P,8)-.5)*.022,(-.31,-.2,-.2),(.31,.22,.66),.0095,dark,p['chest']); fur(c,60000,.060,hm,comb=(0,-.15,-1),lift=.40,clump=.55,rad=.0006,seed=2,segs=4)
    c=limb('col',[(0,.03,-.08),(0,.0,.06),(0,-.045,.19)],[.110,.085,.070],dark,.0070,.05,.014,12,p['neck']); fur(c,26000,.058,hm,comb=(0,-.1,-1),lift=.5,clump=.5,rad=.0006,seed=3,segs=4)
    c=sdf_obj('bas',lambda P:smin(S.ell(P,(0,.015,.0),(.135,.105,.12)),S.cap(P,(-.06,.0,-.05),(.06,.0,-.05),.07),.05)+(fbm(P,9)-.5)*.018,(-.2,-.17,-.2),(.2,.18,.18),.009,dark,p['hips']); fur(c,26000,.060,hm,comb=(0,0,-1),lift=.35,clump=.55,rad=.0006,seed=4,segs=4)
    for sx,nm in ((-1,'L'),(1,'R')):
        bras(p,nm,sx,U,F,skin,(.048,.032,.027,.019),sx*2.); mains(p,sx,nm,skin,nail,1.22); o=[x for x in p['sh'+nm].children if x.name.startswith('sua')][0]; fur(o,16000,.056,hm,lambda P:np.clip((P[:,2]+.30)*6,0,1),comb=(0,0,-1),lift=.4,clump=.5,rad=.0006,seed=6,segs=4)
        t=limb('cui',[(0,0,.0),(0,0,-L1*.5),(0,0,-L1)],[.085,.062,.040],dark,.0075,.05,.014,12,p['hp'+nm]); fur(t,16000,.056,hm,lambda P:np.clip((P[:,2]+.46)*6,0,1),comb=(0,0,-1),lift=.35,clump=.5,rad=.0006,seed=7,segs=4)
        limb('tib',[(0,0,0),(0,.012,-L2*.3),(0,.0,-L2)],[.042,.036,.024],skin,.0060,.03,.010,18,p['kn'+nm],lambda P,d:smin(d,S.ell(P,(0,-.006,0),(.044,.046,.052)),.02))
        sdf_obj('sab',lambda P:smax(smin(S.cap(P,(0,0,.0),(0,-.02,-.045),.026,.030),np.minimum(S.ell(P,(-.020,-.045,-.072),(.021,.050,.034)),S.ell(P,(.020,-.045,-.072),(.021,.050,.034))),.012),-(P[:,2]+.098),.004)+(fbm(P,30)-.5)*.005,(-.06,-.12,-.105),(.06,.05,.04),.0042,nail,p['an'+nm])
    # rubans de bande magnétique accrochés aux bois
    M=p['head'].matrix_world.inverted()@H.matrix_world; q=np.random.RandomState(5); pts=[]
    for k in range(54):
        a=(A1 if k%2 else A2); b=np.array(M@Vector(a[q.randint(12,58)])); L=q.uniform(.25,.85); t=np.linspace(0,1,22)[:,None]; sw=q.uniform(-.05,.05,2)
        for j in range(3): pts.append(b+np.concatenate([sw[0]*t**1.5+q.normal()*.004,sw[1]*t**1.5+q.normal()*.004,-L*t],1))
    p['meches']=np.array(pts,np.float32); return p
# ------------------------------------------------------------------ LE CHEVAL
def build_cheval():
    U,F,L1,L2=.47,.50,.52,.50; r=random.Random(2); p=bipede('cheval',1.10,L1,L2,.080,-.03,(0,0,.10),(.205,.010,.545),U,F,(0,.012,.60),(0,-.10,.20))
    skin=m_pale(); hsk=m_pale('tetep',((.085,.070,.060),(.20,.165,.14),(.31,.265,.23),(.38,.34,.30)),.25,9); nail=m_plain('ong',(.030,.024,.020),.4,coat=.3); teeth=m_plain('dt',(.46,.41,.30),.35,scale=40,coat=.4,var=.5,bump=.2); void=m_plain('noir',(.002,.0015,.0015),.25,coat=.6,bump=0); thr=m_plain('fil',(.012,.010,.009),.7); pan=m_plain('pantalon',(.020,.018,.018),.9,scale=9,var=.6,bump=.7)
    torse(p['chest'],skin,.70,1.02); limb('cou',[(0,.0,-.05),(0,-.012,.07),(0,-.085,.17)],[.066,.064,.082],hsk,.0052,.03,.012,18,p['neck'],lambda P,d:d+np.sin(P[:,2]*110+fbm(P,9)*8)*.0024)
    for i in range(17): a=-1.7+i*.2125; q=V3(math.sin(a)*.070,-math.cos(a)*.069-.002,.030+.006*math.sin(i*3)); n=V3(math.sin(a),-math.cos(a),0); tube('pt',[q+V3(.004,0,-.018),q+n*.006,q+V3(-.004,0,.018)],.0021,thr,p['neck'],res=2)
    H=empty('cr',(0,0,0),p['head'],(math.radians(21),0,0)); H.scale=(1.18,)*3; lip=lambda y:-.043+.016*np.clip((-y-.30)/.18,0,1)
    sdf_obj('face',lambda P:np.maximum(horse(P),np.where(P[:,1]<-.10,lip(P[:,1])-P[:,2],-9.))+(fbm(P,20)-.5)*.007+np.sin(P[:,1]*170+fbm(P,14)*9)*.0009,(-.14,-.53,-.15),(.14,.17,.16),.0031,hsk,H,smooth=1)
    J=empty('jaw',(0,-.02,-.055),H,(math.radians(3),0,0)); p['jaw']=J
    def jw(P): d=smin(chain(P,[(-.052,.02,-.01),(-.040,-.16,-.024),(-.022,-.39,-.014)],[.030,.021,.021],.02),chain(P,[(.052,.02,-.01),(.040,-.16,-.024),(.022,-.39,-.014)],[.030,.021,.021],.02),.03); return np.maximum(smin(d,S.ell(P,(0,-.40,-.018),(.040,.036,.026)),.02),P[:,2]-.002)
    sdf_obj('machb',lambda P:jw(P)+(fbm(P,20)-.5)*.006,(-.10,-.46,-.07),(.10,.08,.03),.0033,hsk,J,smooth=1); sdf_obj('noirg',lambda P:S.ell(P,(0,-.20,-.030),(.042,.225,.030)),(-.06,-.45,-.07),(.06,.05,.02),.005,void,H)
    for par,z,sg,k,n in ((H,-.030,-1,1.,6),(J,-.002,1,.86,6)):
        for i in range(n): a=(-(n-1)/2+i)*.34; tooth(par,(math.sin(a)*.036*k,-.424-math.cos(a)*.034+(.03 if sg>0 else 0),z),(math.sin(a)*.10+r.uniform(-.06,.06),-.18+r.uniform(-.05,.05),sg),.044*r.uniform(.9,1.12),.0165,teeth,.6,r,taper=.12)
        for s in (-1,1):
            for i in range(6): tooth(par,(s*.040*k,-.375+i*.036,z-.006*sg),(r.uniform(-.06,.06),r.uniform(-.06,.06),sg),.024,.020,teeth,.8,r,taper=.1)
    for s in (-1,1):
        sphere('creux',(s*.066,-.098,.048),.036,void,H,26); e=sdf_obj('oreille',lambda P:np.maximum(smax(S.ell(P,(0,0,.065),(.026,.016,.078)),-S.ell(P,(0,-.015,.070),(.018,.015,.064)),.004),-(P[:,2]+.005))+(vnoise(P,40)-.5)*.005,(-.05,-.04,-.02),(.05,.04,.16),.0036,hsk,H,(s*.056,.050,.105)); e.rotation_euler=(-.55,s*.75,s*.3)
    eyes_(p,H,[(s*.082,-.131,.052) for s in (-1,1)],0)
    sdf_obj('bassin',lambda P:np.maximum(S.ell(P,(0,.005,-.03),(.158,.120,.140))+np.sin(P[:,0]*60+fbm(P,7)*9)*.004+(fbm(P,12)-.5)*.02,P[:,2]-.055+(vnoise(P,18)-.5)*.02),(-.20,-.17,-.20),(.20,.17,.09),.0068,pan,p['hips'],smooth=2)
    fo=lambda P:np.sin(P[:,2]*30+P[:,0]*24+fbm(P,7)*9)*.006
    for sx,nm in ((-1,'L'),(1,'R')):
        bras(p,nm,sx,U,F,skin,(.044,.032,.027,.019),sx*2.); mains(p,sx,nm,skin,nail,1.15)
        limb('cui',[(0,0,.0),(0,0,-L1*.5),(0,0,-L1)],[.108,.088,.076],pan,.0085,.05,.03,9,p['hp'+nm],lambda P,d:d+fo(P),sx*2.,smooth=2); limb('jam',[(0,0,0),(0,0,-L2*.55),(0,0,-L2*.90)],[.078,.072,.070],pan,.0085,.05,.03,9,p['kn'+nm],lambda P,d:np.maximum(np.abs(d+fo(P))-.004,-(P[:,2]+L2*.86)+(vnoise(P,16)-.5)*.10),sx*3.,smooth=2); limb('tib',[(0,0,-.05),(0,.0,-L2)],[.038,.023],skin,.006,.03,.008,18,p['kn'+nm])
        sdf_obj('pied',lambda P:smax(smin(smin(S.ell(P,(0,.012,-.022),(.028,.040,.040)),S.cap(P,(0,-.01,-.020),(0,-.12,-.060),.026,.019),.02),S.ell(P,(0,-.115,-.062),(.040,.050,.016)),.02),-(P[:,2]+.079),.004)+(fbm(P,24)-.5)*.006,(-.07,-.2,-.085),(.07,.08,.05),.0048,skin,p['an'+nm])
        for i in range(5): x=-.032+i*.016; tube('ort',[(x,-.150,-.062),(x*1.2,-.185,-.060),(x*1.25,-.205,-.068)],.0095,skin,p['an'+nm],taper=lambda t:1-.4*t,res=2)
    n=1500; q=np.random.RandomState(4); t=q.rand(n); side=np.where(q.rand(n)<.62,-1.,1.); hm=m_hair('crinm',[(.010,.009,.009),(.030,.026,.024)],.35); o=strands('crin',np.stack([q.randn(n)*.012,.00+.11*t,.124-.05*t],1),np.stack([side*.75,-.15+0*t,.2+0*t],1),q.uniform(.26,.66,n),hm,H,rad=.0010,K=22,wav=.005,clump=36,lead=.55,fall=.8,avoid=horse,grav=(0,-.34,-.94)); h=o.data; P=np.empty(len(h.points)*3,np.float32); h.attributes['position'].data.foreach_get('vector',P); bpy.context.view_layer.update(); M=np.array(p['head'].matrix_world.inverted()@H.matrix_world,np.float32); P=P.reshape(-1,3)@M[:3,:3].T+M[:3,3]; p['meches']=P.reshape(n,22,3); bpy.data.objects.remove(o); return p
# ------------------------------------------------------------------ LE NOYÉ
def build_noye():
    src=open('/home/claude/b3d/nm2_noye.py').read(); env=dict(globals()); a=src.index("def m_wet(name):"); b=src.index("wet=m_wet('mouille')"); exec(src[a:b],env); wet=env['m_wet']('mouille'); U,F=.30,.31; r=random.Random(4)
    gum=m_skin('gen',[(.05,.012,.014),(.15,.045,.045),(.24,.09,.085)],.2,.2,.4,(.05,.0,.02),1.); K=dict(teeth=m_plain('dt2',(.66,.60,.47),.25,scale=60,coat=.7,var=.35,bump=.1)); nail=m_plain('ong',(.030,.024,.020),.3,coat=.6); void=m_plain('noir',(.0015,.001,.001),.7,bump=0)
    R=empty('noye'); p=dict(root=R); p['hips']=empty('hips',(0,.12,.42),R); p['chest']=empty('chest',(0,-.03,.12),p['hips']); p['neck']=empty('neck',(0,-.02,.50),p['chest']); p['head']=empty('head',(0,-.05,.13),p['neck'])
    H=empty('cr',(0,0,0),p['head'],(math.radians(4),0,0)); H.scale=(1.20,)*3; env.update(H=H,wet=wet,gum=gum,K=K,r=r,cam=(0,-9,0)); env['eye2']=lambda *a,**k:None
    a=src.index("EY=lambda s:"); b=src.index("J=empty('mach'"); exec(src[a:b],env); J=empty('jaw',(0,-.004,-.030),H,(math.radians(3),0,0)); p['jaw']=J; env['J']=J; env['off']=np.array([0,-.004,-.030],np.float32)
    a=src.index("sdf_obj('machb'"); b=src.index("    c=EY(s); eye2("); exec(src[a:b],env); EY=env['EY']
    for s in (-1,1):
        c=(s*.0385,-.0585,.0095); eye(H,c,.0132,(s*.18,-1,.0),(.035,.026,.018),(.20,.165,.14),.34,ri=.66)
        def lids(P): q=P-np.array(c,np.float32); op=.0068*np.clip(1-(q[:,0]/.0158)**2,0,1)**.6; return np.maximum(np.maximum(np.abs(S.ell(q,(0,0,0),(.0158,)*3))-.0016,-(np.abs(q[:,2]+.0018-.0010*s*0)-op)),q[:,1]-.004)
        sdf_obj('paup',lids,(c[0]-.020,c[1]-.020,c[2]-.020),(c[0]+.020,c[1]+.010,c[2]+.020),.0013,wet,H,smooth=1)
    eyes_(p,H,[(s*.0390,-.0750,.0105) for s in (-1,1)],0)
    torse(p['chest'],wet,.60,1.02,-.10,.0066); limb('cou',[(0,.02,-.06),(0,.0,.05),(0,-.03,.13)],[.082,.078,.088],wet,.0062,.04,.010,16,p['neck'],lambda P,d:d-.004*np.exp(-((np.abs(P[:,0])-.055)/.010)**2)*(P[:,1]<.02))
    for sx,nm in ((-1,'L'),(1,'R')):
        p['sh'+nm]=empty('sh'+nm,(sx*.195,.0,.455),p['chest']); p['el'+nm]=empty('el'+nm,(0,0,-U),p['sh'+nm]); p['ha'+nm]=empty('ha'+nm,(0,0,-F),p['el'+nm]); bras(p,nm,sx,U,F,wet,(.048,.034,.028,.020),sx*2.)
        hand(p['ha'+nm],(0,0,.0),(0,.0,-1),(0,1,0),.30,wet,nail,.42,(.06,.10,.14),.0112,5+sx,-sx,res=.0034)
        for i in range(3): x=-.024+.024*i; me=bpy.data.meshes.new('palme'); q=[(x-.012,.0,-.115),(x+.012,.0,-.115),(x*1.75+.013,-.004,-.180),(x*1.75-.013,-.004,-.180)]; me.from_pydata(q,[],[(0,1,2,3)]); me.materials.append(wet); o=link(bpy.data.objects.new('palme',me),p['ha'+nm]); m=o.modifiers.new('s','SOLIDIFY'); m.thickness=.003
        p['hp'+nm]=empty('hp'+nm,(sx*.15,.02,-.02),p['hips']); p['kn'+nm]=empty('kn'+nm,(0,0,-.24),p['hp'+nm]); p['an'+nm]=empty('an'+nm,(0,0,-.23),p['kn'+nm])
    sdf_obj('bas',lambda P:smin(S.ell(P,(0,.03,.0),(.135,.110,.14)),S.cap(P,(0,.04,-.05),(0,.14,-.16),.115,.110),.05)+(fbm(P,10)-.5)*.010,(-.2,-.16,-.32),(.2,.32,.2),.0085,wet,p['hips'])
    p['tail']=empty('tail',(0,.10,-.12),p['hips'])
    def queue(P):
        d=chain(P,[(0,.0,.0),(0,.26,-.115),(0,.56,-.185),(0,.88,-.205)],[.122,.105,.066,.032],.05); x=np.abs(P[:,0]); y=P[:,1]-.90; fl=S.ell(np.stack([x-.13,y-.02-(x)*.42,P[:,2]+.205],1),(0,0,0),(.17,.060,.0135),(0,0,.42)); d=smin(d,fl,.03); do=S.ell(P,(0,.40,-.06),(.010,.085,.085)); return smin(d,do,.02)+(fbm(P,12)-.5)*.008
    sdf_obj('queue',queue,(-.36,-.14,-.30),(.36,1.12,.14),.0085,wet,p['tail']); return p
# ------------------------------------------------------------------ LE CORBEAU
def build_corbeau():
    U,F,L1,L2=.42,.50,.46,.44; r=random.Random(3); p=bipede('corbeau',1.02,L1,L2,.120,-.05,(0,0,.10),(.225,.03,.520),U,F,(0,.0,.56),(0,-.085,.22))
    os_=m_os('os',(.23,.36)); pl=m_plume(); skin=m_plain('peaun',(.022,.019,.018),.6,scale=14,var=.6,bump=.8); pat=m_plain('patte',(.055,.047,.042),.45,scale=30,var=.6,bump=.9,coat=.3); grf=m_plain('serre',(.012,.010,.009),.15,coat=.9); hm=m_hair('duvet',[(.012,.012,.014),(.036,.035,.040),(.022,.022,.026)],.4,(.008,.008,.009)); void=m_plain('noir',(.0015,.001,.001),.7,bump=0)
    H=empty('cr',(0,0,0),p['head'],(math.radians(34),0,0)); H.scale=(1.80,)*3
    sdf_obj('crane',lambda P:crane(P)+(fbm(P,30)-.5)*.0028,(-.08,-.36,-.07),(.08,.15,.10),.0021,os_,H,smooth=1); J=empty('jaw',(0,.0,-.034),H,(math.radians(2),0,0)); p['jaw']=J; sdf_obj('machb',lambda P:machoire(P)+(fbm(P,30)-.5)*.0024,(-.07,-.34,-.04),(.07,.07,.02),.0021,os_,J,smooth=1); sdf_obj('gosier',lambda P:S.ell(P,(0,-.02,-.026),(.030,.075,.012)),(-.05,-.12,-.05),(.05,.08,.0),.004,void,H)
    for s in (-1,1):
        for i in range(12): a=i/12*2*PI; box('scl',(s*(.0420+.006*math.cos(a)-.004*math.sin(a)),-.0195+math.cos(a)*.0165,.028+math.sin(a)*.0170),(.0030,.0085,.0065),os_,H,.001,(a,0,s*.40))
        sphere('creux',(s*.024,-.010,.024),.0262,void,H,22)
    eyes_(p,H,[(s*.0440,-.0330,.0330) for s in (-1,1)],0)
    c=sdf_obj('corps',lambda P:smin(smin(S.ell(P,(0,.05,.26),(.235,.190,.36)),S.cap(P,(-.17,.03,.50),(.17,.03,.50),.085),.09),S.ell(P,(0,.09,-.05),(.205,.190,.24)),.12)+(fbm(P,8)-.5)*.014,(-.32,-.2,-.36),(.32,.34,.68),.011,skin,p['chest']); fur(c,70000,.062,hm,comb=(0,-.05,-1),lift=.30,clump=0,rad=.0006,seed=2,segs=3,curl=.05)
    c=limb('col',[(0,.03,-.10),(0,.02,.07),(0,-.050,.20)],[.150,.110,.085],skin,.0080,.05,.010,12,p['neck']); fur(c,34000,.063,hm,comb=(0,.10,-1),lift=.85,clump=0,rad=.0006,seed=3,segs=3,curl=.1)
    c=sdf_obj('bas',lambda P:S.ell(P,(0,.07,-.06),(.20,.185,.26))+(fbm(P,9)-.5)*.014,(-.25,-.16,-.36),(.25,.30,.24),.011,skin,p['hips']); fur(c,40000,.062,hm,comb=(0,0,-1),lift=.25,clump=0,rad=.0006,seed=4,segs=3,curl=.05)
    for sx,nm in ((-1,'L'),(1,'R')):
        rn=random.Random(5)
        o=limb('hum',[(0,0,.02),(0,.01,-U*.5),(0,0,-U)],[.082,.064,.048],skin,.008,.05,.010,12,p['sh'+nm]); fur(o,20000,.060,hm,comb=(0,.8,-.6),lift=.35,clump=0,rad=.0006,seed=5,segs=3,curl=.05)
        o=limb('rad',[(0,0,.0),(0,.0,-F*.5),(0,0,-F)],[.048,.040,.028],skin,.007,.04,.008,12,p['el'+nm]); fur(o,22000,.058,hm,comb=(0,1,-.4),lift=.30,clump=0,rad=.0006,seed=6,segs=3,curl=.05); o=limb('man',[(0,0,.0),(0,.01,-.10),(0,.0,-.20)],[.030,.026,.012],skin,.006,.03,.006,12,p['ha'+nm]); fur(o,9000,.050,hm,comb=(0,1,-.6),lift=.3,clump=0,rad=.0006,seed=7,segs=3,curl=.05); tube('pouce',[(0,-.01,-.05),(0,-.035,-.09),(0,-.045,-.14)],.010,grf,p['ha'+nm],taper=lambda t:1-.9*t,res=3)
        # rémiges : la main porte les longues, l'avant-bras et le bras les autres. +Y = bord de fuite
        A=Plumes(7+(sx>0)); 
        for k in range(10): t=k/9; A.add((sx*.0014*k,.008+.010*t,-.19+.19*t),(sx*-.02+rn.uniform(-.03,.03),.10+1.0*t+rn.uniform(-.05,.05),-1.05+.72*t),(sx,0,0),(.86-.30*abs(t-.3)-.10*t)*rn.uniform(.88,1.06),.145,curl=.03,rag=.75,seg=12)
        A.obj('remiges',pl,p['ha'+nm]); A=Plumes(9+(sx>0))
        for k in range(12): t=k/11; A.add((sx*(.014+.0014*k),.012,-F+.02+(F-.02)*t),(rn.uniform(-.03,.03),1,-.36+.16*t+rn.uniform(-.09,.09)),(sx,0,0),(.60+.06*t)*rn.uniform(.84,1.10),.150,curl=.03,rag=.75,seg=10)
        A.obj('second',pl,p['el'+nm]); A=Plumes(11+(sx>0))
        for k in range(8): t=k/7; A.add((sx*(.032+.0014*k),.015,-U+.02+(U-.06)*t),(rn.uniform(-.03,.03),1,-.55+.1*t+rn.uniform(-.09,.09)),(sx,0,0),(.52-.12*t)*rn.uniform(.84,1.10),.150,curl=.03,rag=.75,seg=9)
        A.obj('tert',pl,p['sh'+nm])
        c=limb('cui',[(0,.0,.02),(0,.0,-L1*.5),(0,0,-L1)],[.115,.085,.034],skin,.0085,.05,.012,12,p['hp'+nm]); fur(c,18000,.058,hm,lambda P:np.clip((P[:,2]+.42)*6,0,1),comb=(0,0,-1),lift=.25,clump=0,rad=.0006,seed=8,segs=3,curl=.05)
        limb('tar',[(0,0,0),(0,0,-L2*.5),(0,0,-L2)],[.032,.024,.026],pat,.0055,.02,.006,30,p['kn'+nm],lambda P,d:d+np.sin(P[:,2]*150)*.0018)
        for a,L in ((-.55,.17),(0,.20),(.55,.17),(PI,.11)): d=V3(math.sin(a),-math.cos(a),0); q=[V3(0,0,-.010),d*L*.45+V3(0,0,-.022),d*L*.85+V3(0,0,-.044),d*L+V3(0,0,-.046)]; limb('doigt',[tuple(v) for v in q],[.027,.021,.017,.014],pat,.0045,.012,.006,34,p['an'+nm],lambda P,d_:d_+np.sin((P[:,1]+P[:,2])*170)*.0016); tube('serre',[q[-1],q[-1]+d*.040+V3(0,0,.010),q[-1]+d*.085+V3(0,0,-.012)],.0120,grf,p['an'+nm],taper=lambda t:1-.93*t,res=3)
    return p
if __name__=='__main__':
    w=sys.argv[1]; Q=.4; t=time.time(); reset(); p=globals()['build_'+w](); print('modele',round(time.time()-t),'s',p.get('yeux'),len(bpy.data.objects))
    def rot(k,*a): p[k].rotation_euler=tuple(math.radians(v) for v in a)
    if w in('cerf','cheval'):
        rot('chest',10,0,0); [rot('sh'+s,-12,sx*-6,0) for s,sx in (('L',-1),('R',1))]; [rot('el'+s,-14,0,0) for s in 'LR']
    if w=='corbeau':
        for s,sx in (('L',-1),('R',1)): rot('sh'+s,0,sx*-62,0); rot('el'+s,0,sx*-66,0); rot('ha'+s,0,sx*40,0)
    if w=='noye': rot('chest',58,0,0); rot('neck',-30,0,0); rot('head',-35,0,0); [rot('sh'+s,-40,0,0) for s in 'LR']
    bpy.context.view_layer.update(); area('k',(-1.4,-2.6,2.6),(0,0,1.2),.4,120,(1,.95,.88)); area('r',(1.8,1.2,2.6),(0,0,1.3),.5,120,(.6,.75,1)); area('f',(1.6,-2.4,.8),(0,0,1.),1.2,16)
    if 'meches' in p:
        P=p['meches']; hc=bpy.data.hair_curves.new('m'); hc.add_curves([22]*len(P)); hc.attributes['position'].data.foreach_set('vector',P.reshape(-1)); ra=hc.attributes.new('radius','FLOAT','POINT'); ra.data.foreach_set('value',np.full(len(P)*22,.0012,np.float32)); hc.materials.append(m_plain('mm',(.02,.018,.017),.5)); link(bpy.data.objects.new('mm',hc),p['head'])
    z=.6 if w=='noye' else 1.15; camera((-1.1,-3.3,1.5 if z>1 else 1.0),(0,.1,z),30 if z>1 else 38); render(f'nm/rig_{w}.png',700,900,14,exposure=.6)
