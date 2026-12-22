from lib import *
def femur(P,L=.34,r=.013):
    d=S.cap(P,(0,0,-L/2),(0,0,L/2),r)
    for s in (-1,1):
        for x in (-1,1): d=smin(d,S.ell(P,(x*r*1.15,0,s*(L/2+.004)),(r*1.35,r*1.25,r*1.55)),.012)
    return smin(d,S.ell(P,(r*2.2,0,L/2+.010),(r*1.5,)*3),.012)
def build_silbon(detail=1.0):
    """El Silbón, d'après la légende des Llanos : ~2,5 m, chapeau large, sac d'os, tuyaux de sifflet dans la gorge."""
    k=N('sskin'); k.bsdf(Roughness=.62); v=k.noise(7,10,.7,.9); col=k.ramp(v,[(.30,(.030,.024,.020)),(.48,(.105,.092,.078)),(.62,(.175,.162,.142)),(.80,(.24,.225,.20))])
    ve=k.ramp(k.noise(16,6,.6,3.5),[(.485,G3(0)),(.50,G3(1)),(.515,G3(0))]); col=k.mix(k.math('MULTIPLY',ve,.55),col,(.028,.022,.040)); k.l(col,k.b.inputs['Base Color']); k.b.inputs['Subsurface Weight'].default_value=.06; k.b.inputs['Subsurface Scale'].default_value=.006
    wr=k.n('ShaderNodeTexWave'); wr.inputs['Scale'].default_value=34; wr.inputs['Distortion'].default_value=9; wr.inputs['Detail'].default_value=4; wr.bands_direction='Z'; k.l(k.coord(),wr.inputs['Vector']); k.bump(k.math('ADD',k.math('MULTIPLY',wr.outputs[1],.22),k.noise(60,8,.7)),.75,.004); skin=k.m
    bone=N('sbone'); bone.bsdf(Roughness=.5,Coat_Weight=.15); bone.l(bone.ramp(bone.noise(13,9,.72,.5),[(.32,(.055,.030,.014)),(.50,(.30,.225,.13)),(.72,(.54,.46,.33))]),bone.b.inputs['Base Color']); bone.bump(bone.noise(60,7),.4,.002); bone=bone.m
    def cloth(name,c1,c2,sc=9,weave=1500,st=(.035,.016,.010)):
        k=N(name); k.bsdf(Roughness=.93); base=k.ramp(k.noise(sc,9,.7,.7),[(.32,c1),(.68,c2)]); s_=k.ramp(k.noise(3.4,8,.7,.8),[(.50,G3(0)),(.68,G3(1))]); k.l(k.mix(k.math('MULTIPLY',s_,.75),base,st),k.b.inputs['Base Color']); a=k.n('ShaderNodeTexWave'); a.inputs['Scale'].default_value=weave/6.3; a.bands_direction='X'; b=k.n('ShaderNodeTexWave'); b.inputs['Scale'].default_value=weave/6.3; b.bands_direction='Z'
        for w in (a,b): w.inputs['Distortion'].default_value=1.2; k.l(k.coord(),w.inputs['Vector'])
        k.bump(k.math('ADD',k.math('MULTIPLY',k.math('ADD',a.outputs[1],b.outputs[1]),.5),k.noise(24,7)),.7,.004); return k.m
    linen=cloth('linen',(.16,.135,.095),(.34,.30,.225)); trous=cloth('trous',(.014,.011,.009),(.050,.040,.031)); burl=cloth('burl',(.085,.055,.026),(.21,.145,.075),7,620,(.040,.008,.006)); felt=m_plain('felt',(.030,.023,.017),.95,scale=11,bump=.8,var=.7); brass=m_metal('sbrass',(.52,.33,.11),.55,.3); met=m_metal('smet',(.30,.29,.28),.7); void=m_plain('svoid',(.003,.002,.002),.9,bump=0); rope=m_plain('rope',(.22,.15,.075),.9,scale=30,bump=.8); tooth=m_plain('stooth',(.36,.25,.10),.35,scale=40,coat=.4,var=.85); gum=m_plain('sgum',(.050,.012,.014),.3,coat=.6,scale=30,var=.6)
    R=empty('silbon'); hips=empty('hips',(0,0,1.22),R); chest=empty('chest',(0,0,.10),hips); rs=random.Random(7)
    def body(P,infl=0.0):
        d=S.ell(P,(0,.0,.40),(.170,.118,.190)); d=smin(d,S.cap(P,(0,.02,.0),(0,.02,.30),.070,.090),.06); d=smin(d,S.ell(P,(0,.01,-.08),(.130,.088,.075)),.06); d=smin(d,S.cap(P,(-.19,.01,.535),(.19,.01,.535),.040,.040),.05)
        if infl==0:
            z=P[:,2]; rib=np.sin((z+np.abs(P[:,0])*.35)*105)*.0085*np.clip((z-.20)*12,0,1)*np.clip((.52-z)*14,0,1); d=d-rib; d=d+.012*np.exp(-((P[:,0])/.016)**2)*(P[:,1]<0)*np.clip((z-.18)*9,0,1)
            for sx in (-1,1): d=smin(d,S.cap(P,(sx*.02,-.085,.525),(sx*.185,-.02,.560),.011),.016)
            d=smin(d,S.cap(P,(0,.110,-.05),(0,.125,.55),.014),.02)
        return d
    sdf_obj('sbody',lambda P:body(P)+(fbm(P,14)-.5)*.008,(-.28,-.2,-.2),(.28,.2,.66),.0062,skin,chest)
    def shirt(P):
        fo=np.sin(P[:,2]*30+np.arctan2(P[:,0],P[:,1])*5+fbm(P,7)*10)*.0065+(fbm(P,11)-.5)*.022; d=np.abs(body(P,1)-.022+fo)-.0035
        op=np.maximum(np.abs(P[:,0]+.012+.02*np.sin(P[:,2]*14))-np.clip(.035+(P[:,2]-.02)*.13+(vnoise(P,18)-.5)*.05,.004,.11),P[:,1]+.01); hem=-(P[:,2]+.10-.13*np.abs(vnoise(P,17)-.5)-.06*np.sin(P[:,0]*22)); d=np.maximum(np.maximum(d,-op),hem)
        hole=.115-np.sqrt((P[:,0]-.13)**2+(P[:,2]-.20)**2)+(vnoise(P,30)-.5)*.09; return np.maximum(np.maximum(d,np.where(P[:,1]<0,hole,-1)),P[:,2]-.575)
    sdf_obj('sshirt',shirt,(-.30,-.23,-.26),(.30,.22,.62),.0062,linen,chest,smooth=3)
    for i in range(3): torus('rop',(0,.008,-.055+.013*i),.128,.0085,rope,chest,(.05*i,.03,0)); 
    tube('rope2',[(-.05,-.105,-.05),(-.06,-.14,-.10),(-.055,-.135,-.22),(-.07,-.13,-.33)],.0075,rope,chest); 
    for i in range(3): o=sdf_obj('fb',lambda P:femur(P,.09,.005),(-.03,-.02,-.07),(.03,.02,.07),.003,bone,chest,(.045+.03*i,-.118,-.13),1); o.rotation_euler=(0,.25-.2*i,0)
    # cou, tuyaux d'orgue
    neck=empty('neck',(0,.0,.565),chest); sdf_obj('sneck',lambda P:smin(S.cap(P,(0,.02,-.06),(0,-.01,.17),.045,.036),np.minimum(S.cap(P,(-.030,-.030,-.05),(-.022,-.028,.15),.009),S.cap(P,(.030,-.030,-.05),(.022,-.028,.15),.009)),.012)+(fbm(P,20)-.5)*.006,(-.08,-.09,-.13),(.08,.09,.22),.0045,skin,neck)
    for i,(x,L) in enumerate(((-.036,.125),(-.014,.165),(.010,.145),(.033,.105))): e=empty('pp',(x,-.040,-.005),neck,(.30,x*4,0)); cyl('pip',(0,0,0),(0,0,L),.0095,brass,e,seg=20); cyl('pin',(0,0,L-.001),(0,0,L+.001),.0075,void,e,seg=16); box('pl',(0,-.0085,L*.30),(.012,.004,.009),void,e,0); torus('pr',(0,0,L*.12),.0108,.0025,met,e,seg=20)
    for i in range(3): torus('nst',(0,-.018,.0+.045*i),.047,.0022,met,neck,(.2,.05,0))
    # tête
    head=empty('head',(0,-.015,.185),neck); EY=((-.036,-.083,.075),(.036,-.083,.075))
    def hs(P):
        d=S.ell(P,(0,.012,.095),(.083,.104,.098)); d=smin(d,S.ell(P,(0,-.045,.030),(.054,.056,.055)),.035)
        for sx in (-1,1): d=smin(d,S.cap(P,(sx*.044,-.078,.040),(sx*.076,-.010,.052),.0125,.010),.018); d=smin(d,S.cap(P,(sx*.012,-.096,.103),(sx*.062,-.074,.106),.0125),.018); d=smax(d,-S.ell(P,(sx*.036,-.096,.074),(.0245,.034,.0205)),.008); d=smax(d,-S.ell(P,(sx*.060,-.050,.006),(.020,.034,.026)),.022)
        d=smin(d,S.cap(P,(0,-.096,.085),(0,-.112,.045),.0065,.009),.012); d=smax(d,-np.minimum(S.ell(P,(-.007,-.114,.034),(.0052,.018,.011)),S.ell(P,(.007,-.114,.034),(.0052,.018,.011))),.004); d=np.maximum(d,-(P[:,2]-.004)); return d+(fbm(P,24)-.5)*.0055+np.sin(P[:,2]*190+fbm(P,16)*8)*.0006
    sdf_obj('shead',hs,(-.12,-.15,-.02),(.12,.14,.22),.0034,skin,head,smooth=1); sphere('sin',(0,.0,.07),.066,void,head,24)
    for i,c in enumerate(EY): sphere('se',(c[0],c[1]+.014,c[2]),.0145,m_plain('seye',(.17,.155,.12),.12,coat=1.,scale=60,var=.5),head,28); sphere('sp',(c[0]*.98,c[1]-.0008,c[2]),.0020,m_emit('spe',(1,.93,.70),16),head,10)
    jaw=empty('jaw',(0,-.005,.012),head)
    def js(P): d=smin(S.cap(P,(-.045,.012,.0),(-.018,-.080,-.052),.0125,.0145),S.cap(P,(.045,.012,.0),(.018,-.080,-.052),.0125,.0145),.012); d=smin(d,S.ell(P,(0,-.080,-.054),(.026,.018,.018)),.014); sk=np.maximum(np.abs(S.ell(P,(0,-.040,-.022),(.047,.060,.042)))-.0032,P[:,2]+.002); return smin(d,sk,.010)+(fbm(P,24)-.5)*.005
    sdf_obj('sjaw',js,(-.08,-.12,-.09),(.08,.06,.03),.0034,skin,jaw,smooth=1); r=random.Random(3)
    for row,(par,z0,sg) in enumerate(((head,.004,-1),(jaw,-.014,1))):
        for i in range(13):
            a=-1.15+2.3*i/12; x=math.sin(a)*(.035-.004*row); y=-.050-math.cos(a)*(.042-.004*row); 
            if r.random()<.16: continue
            L=.018*(1+r.uniform(-.25,.7)); tube('st',[(x,y,z0),(x*1.02,y-.002,z0+sg*L*.6),(x+r.uniform(-.002,.002),y-.001,z0+sg*L)],.0036,tooth,par,taper=lambda u:1-.75*u,res=2)
        torus('sg',(0,-.045,z0+.002*sg*-1),.036,.0062,gum,par,(0,0,PI*1.06),PI*.88)
    # cheveux rares et longs
    n=int(1500*detail); q=np.random.RandomState(5); th=q.uniform(-PI,PI,n); base=np.stack([np.sin(th)*.080,-np.cos(th)*.098+.012,q.uniform(.085,.125,n)],1); keep=(base[:,1]>-.055); base=base[keep]; n=len(base); K=9; L=q.uniform(.12,.34,n); pts=np.stack([base+np.stack([base[:,0]*.25*t,base[:,1]*.1*t,-L*t],1)+q.randn(n,3)*.006*t for t in np.linspace(0,1,K)],1).astype(np.float32)
    hc=bpy.data.hair_curves.new('shair'); hc.add_curves([K]*n); hc.attributes['position'].data.foreach_set('vector',pts.reshape(-1)); ra=hc.attributes.get('radius') or hc.attributes.new('radius','FLOAT','POINT'); ra.data.foreach_set('value',np.tile(np.linspace(.0006,.0003,K),n).astype(np.float32)); hc.materials.append(m_hair('shm',[(.05,.045,.04),(.14,.13,.12),(.08,.07,.06)],.45,(.02,.015,.012))); link(bpy.data.objects.new('shair',hc),head)
    # chapeau à large bord, effrangé
    hat=empty('hat',(0,.012,.142),head,(-.10,.10,0)); nr,na=16,120; V=[];Fc=[]; q=np.random.RandomState(9); edge=.415+.022*np.sin(np.linspace(0,2*PI,na,endpoint=False)*5+1)+q.randn(na)*.007
    for a in (17,18,19,63,64,96,97,98,99): edge[a]*=q.uniform(.72,.86)
    for i in range(nr+1):
        for j in range(na): t=i/nr; a=j/na*2*PI; rr=.088+(edge[j]-.088)*t; V.append((math.cos(a)*rr*.98,math.sin(a)*rr*1.05,-.012-.075*t**2*(1+.5*math.sin(2*a+.4))+.016*math.sin(5*a+1)*t**2+.055*t**3*max(0,math.cos(a-1.9)))) 
    for i in range(nr):
        for j in range(na): Fc.append((i*na+j,i*na+(j+1)%na,(i+1)*na+(j+1)%na,(i+1)*na+j))
    me=bpy.data.meshes.new('brim'); me.from_pydata(V,[],Fc); me.materials.append(felt); me.shade_smooth(); o=link(bpy.data.objects.new('brim',me),hat); so=o.modifiers.new('s','SOLIDIFY'); so.thickness=.0065
    sdf_obj('crown',lambda P:np.maximum(np.maximum(np.abs(smax(S.cap(P*np.array([1.05,.92,1],np.float32),(0,0,-.05),(0,0,.075),.094,.080),P[:,2]-.128+.030*np.exp(-(P[:,0]/.035)**2),.02)+(fbm(P,12)-.5)*.014)-.004,-(P[:,2]+.02)),-1),(-.13,-.14,-.03),(.13,.14,.17),.0045,felt,hat); torus('band',(0,0,.006),.094,.0095,m_plain('band',(.11,.010,.010),.8,scale=20,var=.7),hat); hat.scale=(1,1,1)
    for i in range(3): o=sdf_obj('hb',lambda P:femur(P,.075,.0045),(-.03,-.02,-.06),(.03,.02,.06),.0028,bone,hat,(-.06+.028*i,-.098-.004*i,.022),1); o.rotation_euler=(.15,.5-.4*i,0)
    P_=dict(root=R,hips=hips,chest=chest,neck=neck,head=head,jaw=jaw,hat=hat)
    for sx,nm in ((-1,'L'),(1,'R')):
        sh=empty('sh'+nm,(sx*.205,.01,.530),chest); UL,FL=.42,.46
        sdf_obj('sua',lambda P:smin(smin(S.cap(P,(0,0,0),(0,0,-UL),.036,.026),S.ell(P,(0,0,.0),(.050,.046,.050)),.03),S.ell(P,(0,.008,-.15),(.032,.034,.09)),.03)+(fbm(P,18,sx*2.)-.5)*.010,(-.08,-.08,-UL-.05),(.08,.08,.08),.0048,skin,sh)
        sdf_obj('ssl',lambda P:np.maximum(np.maximum(np.abs(S.cap(P,(0,0,.02),(0,0,-.30),.066,.060)+np.sin(P[:,2]*46+fbm(P,9)*9)*.006+(fbm(P,12)-.5)*.016)-.0032,-(P[:,2]+.27-.16*vnoise(P,20))),-(.05-np.sqrt((P[:,0]-sx*.05)**2+(P[:,2]+.12)**2)+(vnoise(P,34)-.5)*.05)*-1 if False else -9.),(-.11,-.11,-.36),(.11,.11,.12),.0055,linen,sh,smooth=3)
        el=empty('el'+nm,(0,0,-UL),sh); sphere('elb',(0,0,0),.030,skin,el,24,(1,1.1,1.15)); cyl('ela',(-.036,0,0),(.036,0,0),.0085,met,el); torus('elr',(0,0,0),.029,.0035,met,el,(0,PI/2,0))
        sdf_obj('sfa',lambda P:smin(S.cap(P,(-.011,0,-.02),(-.009,0,-FL),.0165,.0125),S.cap(P,(.012,.004,-.02),(.010,0,-FL),.0155,.012),.012)+(fbm(P,18,sx*4.)-.5)*.009,(-.05,-.05,-FL-.04),(.05,.05,.02),.0042,skin,el)
        for z in (-.12,-.30): cyl('scr',(0,-.012,z),(0,-.026,z),.0065,met,el,seg=12)
        ha=empty('ha'+nm,(0,0,-FL-.01),el); sdf_obj('spa',lambda P:smin(S.ell(P,(0,0,-.052),(.036,.0165,.055)),S.ell(P,(sx*-.026,-.008,-.035),(.016,.014,.032)),.015)+(fbm(P,26)-.5)*.006-np.sin(P[:,0]*260)*.0012*(P[:,1]>0),(-.06,-.04,-.13),(.06,.04,.02),.0035,skin,ha); fing=[]
        for i in range(5):
            tb=i==4; x=(-.028+i*.0187) if not tb else sx*-.036; g=empty('f',(x,-.002,-.098 if not tb else -.045),ha,(0,(-.12+i*.08)*-1 if not tb else sx*.8,0)); ch=[g]
            for s_,L in enumerate((.085,.070,.058) if not tb else (.055,.050,.040)):
                r1=.0098-.0016*s_; sdf_obj('sph',lambda P:smin(S.cap(P,(0,0,0),(0,0,-L),r1*.80,r1*.68),S.ell(P,(0,0,0),(r1*1.18,)*3),.006)+(vnoise(P,120)-.5)*.0012,(-.018,-.018,-L-.012),(.018,.018,.016),.0022,skin,ch[-1],smooth=1); nx=empty('fj',(0,0,-L),ch[-1]); ch.append(nx)
            tube('snl',[(0,-.001,.004),(0,-.004,-.016),(0,-.012,-.040)],.0058,m_plain('snm',(.050,.034,.018),.35,coat=.5,var=.8),ch[-1],taper=lambda t:1-.88*t,res=2); fing.append(ch)
        P_.update({'sh'+nm:sh,'el'+nm:el,'ha'+nm:ha,'f'+nm:fing}); hp=empty('hp'+nm,(sx*.075,.0,-.03),hips); TL,SL=.60,.58
        sdf_obj('sth',lambda P:S.cap(P,(0,0,.0),(0,0,-TL),.050,.034)+(fbm(P,14,sx*3.)-.5)*.012,(-.08,-.08,-TL-.05),(.08,.08,.06),.0055,skin,hp)
        sdf_obj('str',lambda P:np.maximum(np.abs(S.cap(P,(0,0,.04),(0,0,-TL-.05),.098,.075)+np.sin(P[:,2]*34+P[:,0]*30+fbm(P,8)*10)*.008+(fbm(P,10,sx*7.)-.5)*.022)-.0035,-(P[:,2]+TL-.02-.20*vnoise(P,16,sx*2.)+.05)),(-.14,-.14,-TL-.12),(.14,.14,.15),.0066,trous,hp,smooth=3)
        kn=empty('kn'+nm,(0,0,-TL),hp); sphere('skn',(0,-.006,0),.041,skin,kn,24,(1,1.05,1.2)); cyl('ska',(-.048,0,0),(.048,0,0),.0095,met,kn)
        sdf_obj('ssh',lambda P:smin(S.cap(P,(0,0,-.02),(0,0,-SL),.027,.019),S.ell(P,(0,.016,-.16),(.027,.033,.11)),.03)+(fbm(P,16,sx*5.)-.5)*.010,(-.06,-.06,-SL-.03),(.06,.08,.02),.005,skin,kn); sdf_obj('sft',lambda P:smin(S.cap(P,(0,.02,-SL),(0,-.150,-SL-.035),.024,.016),S.ell(P,(0,-.12,-SL-.036),(.040,.050,.013)),.02)+(fbm(P,24)-.5)*.007,(-.07,-.22,-SL-.07),(.07,.07,-SL+.05),.0048,skin,kn)
        for i in range(5): x=-.032+i*.016; tube('sto',[(x,-.155,-SL-.036),(x*1.25,-.200,-SL-.032),(x*1.3,-.228,-SL-.044)],.0095,skin,kn,taper=lambda t:1-.55*t,res=2)
        P_['hp'+nm]=hp; P_['kn'+nm]=kn
    # sac d'os (sur l'épaule ou posé)
    def sack(par,open_):
        e=empty('sack'+('F' if open_ else 'B'),(0,0,0),par)
        def sf(P):
            d=S.ell(P,(0,0,.27),(.25,.235,.27)); d=smin(d,S.ell(P,(0,0,.10),(.27,.255,.13)),.08); a=np.arctan2(P[:,0],P[:,1]); d=smin(d,S.cap(P,(0,0,.45),(0,0,.62),.115 if open_ else .07,.15 if open_ else .10),.09); d=d+np.sin(a*9+P[:,2]*7+fbm(P,6)*6)*.012*np.clip(P[:,2]*2.2,0,1)+(fbm(P,8)-.5)*.040-.5*0; d=np.maximum(d,-(P[:,2]+.0)); lump=(vnoise(P,9,2.)-.5)*.045; d=d+lump
            return np.maximum(np.abs(d)-.006,P[:,2]-(.60 if open_ else .64)+(vnoise(P,14)-.5)*.05) if open_ else np.maximum(d,P[:,2]-.63+(vnoise(P,14)-.5)*.05)
        sdf_obj('sac',sf,(-.36,-.34,-.02),(.36,.34,.70),.0095,burl,e,smooth=3)
        if not open_: torus('st',(0,0,.475),.082,.012,rope,e); torus('st',(0,0,.495),.080,.012,rope,e,(.1,0,0))
        r=random.Random(5 if open_ else 6)
        for i in range(9 if open_ else 6):
            a=r.uniform(0,6.28); L=r.uniform(.22,.38); rd=r.uniform(.02,.09); o=sdf_obj('bo',lambda P:femur(P,L,r.choice([.010,.012,.014])),(-.06,-.04,-L/2-.05),(.06,.04,L/2+.05),.0048,bone,e,(math.cos(a)*rd,math.sin(a)*rd,.56+r.uniform(-.03,.07)),1); o.rotation_euler=(r.uniform(-.55,.55),r.uniform(-.55,.55),a)
        for i in range(4): a=r.uniform(0,6.28); tube('rib',[(math.cos(a)*.05,math.sin(a)*.05,.50),(math.cos(a)*.13,math.sin(a)*.13,.66),(math.cos(a+.7)*.16,math.sin(a+.7)*.16,.74),(math.cos(a+1.3)*.10,math.sin(a+1.3)*.10,.79)],.0062,bone,e,taper=lambda t:1-.5*t)
        if open_:
            def sk(P):
                d=S.ell(P,(0,.01,.05),(.066,.084,.070)); d=smin(d,S.ell(P,(0,-.045,-.01),(.042,.042,.036)),.02)
                for sx in (-1,1): d=smax(d,-S.ell(P,(sx*.026,-.078,.030),(.017,.03,.016)),.005)
                return smax(d,-S.ell(P,(0,-.092,.0),(.009,.02,.013)),.004)+(fbm(P,20)-.5)*.004
            o=sdf_obj('skl',sk,(-.09,-.12,-.07),(.09,.11,.14),.0045,bone,e,(-.05,-.10,.60)); o.rotation_euler=(.25,.2,-.3)
        return e
    sb=sack(chest,False); sb.location=(.10,.34,.02); sb.rotation_euler=(.10,-.24,.3); sb.scale=(1.0,1.0,.98); sf_=sack(R,True); sf_.location=(.52,-.02,0); P_['sackB']=sb; P_['sackF']=sf_
    hb=sdf_obj('hbone',lambda P:femur(P,.36,.0145),(-.07,-.05,-.24),(.07,.05,.24),.0048,bone,P_['haR'],(0,-.036,-.105),1); hb.rotation_euler=(0,PI/2-.15,.1); P_['hbone']=hb
    return P_
def ground(p):
    """pose les pieds au sol"""
    bpy.context.view_layer.update(); z=min((o.matrix_world@Vector(c)).z for k in 'LR' for o in p['kn'+k].children if o.name.startswith('sft') for c in o.bound_box); p['root'].location.z-=z; p['sackF'].location.z=-p['root'].location.z; bpy.context.view_layer.update()
def tree_(o):
    r=[o]
    for c in o.children: r+=tree_(c)
    return r
def pose_silbon(p,name='walk'):
    d=math.radians; base=dict(hips=(6,0,0),chest=(20,0,0),neck=(16,0,0),head=(-26,8,0),jaw=(10,0,0),shL=(-14,10,0),elL=(-22,0,0),haL=(-8,0,0),shR=(-14,-12,0),elR=(-22,0,0),haR=(-8,0,0),hpL=(-14,3,0),knL=(20,0,0),hpR=(6,-3,0),knR=(12,0,0)); curl=14; floor=False; bone=False
    ex={'walk':(dict(shR=(-46,-16,0),elR=(-128,0,0),hips=(10,0,0),chest=(26,0,0),head=(-34,12,0)),40,0,0),
     'enter':(dict(shR=(-62,-16,0),elR=(-124,0,0),hips=(20,0,0),chest=(44,0,0),neck=(16,0,0),head=(-72,12,8),jaw=(14,0,0),shL=(-46,16,0),elL=(-16,0,0),hpL=(-52,4,0),knL=(56,0,0),hpR=(-22,-3,0),knR=(58,0,0)),40,0,0),
     'stand':(dict(hips=(2,0,0),chest=(10,0,0),neck=(14,0,0),head=(-18,-16,0),hpL=(-3,4,0),knL=(5,0,0),hpR=(-3,-4,0),knR=(5,0,0),shR=(-46,-16,0),elR=(-128,0,0)),40,0,0),
     'one':(dict(hips=(18,0,0),chest=(34,-6,0),neck=(14,0,0),head=(-46,-14,-20),jaw=(8,0,0),shR=(-74,-14,14),elR=(-78,0,0),haR=(-6,0,0),shL=(-36,22,0),elL=(-30,0,0),hpL=(-52,8,0),knL=(66,0,0),hpR=(-40,-8,0),knR=(58,0,0)),46,1,1),
     'two':(dict(hips=(16,0,0),chest=(38,0,0),neck=(18,0,0),head=(-73,13,0),jaw=(16,0,0),shR=(-58,-34,0),elR=(-112,0,0),haR=(-10,0,0),shL=(-70,26,0),elL=(-34,0,0),hpL=(-42,8,0),knL=(58,0,0),hpR=(-30,-8,0),knR=(48,0,0)),44,1,1),
     'three':(dict(hips=(20,0,0),chest=(44,0,0),neck=(14,0,0),head=(-66,-20,0),jaw=(26,0,0),shR=(-70,-42,0),elR=(-114,0,0),haR=(-10,0,0),shL=(-72,58,0),elL=(-58,0,0),haL=(-34,0,0),hpL=(-34,8,0),knL=(50,0,0),hpR=(-24,-8,0),knR=(40,0,0)),40,1,1),
     'lunge':(dict(hips=(10,0,0),chest=(30,0,0),neck=(10,0,0),head=(-40,0,0),jaw=(66,0,0),shL=(-88,50,0),elL=(-46,0,0),haL=(-22,0,0),shR=(-86,-50,0),elR=(-46,0,0),haR=(-22,0,0)),26,-1,0)}[name]
    base.update(ex[0])
    for k,r in base.items(): p[k].rotation_euler=tuple(d(a) for a in r)
    for s_ in 'LR':
        for i,ch in enumerate(p['f'+s_]):
            c=ex[1] if (s_=='R' or ex[1]<30) else 16
            for j,g in enumerate(ch[:-1]): g.rotation_euler=(d(-c*(1+.12*i)*(1 if j else .7)),g.rotation_euler[1],g.rotation_euler[2])
    for x in tree_(p['sackB']): x.hide_render=ex[2]!=0
    for x in tree_(p['sackF']): x.hide_render=ex[2]!=1
    p['hbone'].hide_render=ex[3]!=1
if __name__=='__main__':
    import time; t=time.time(); s=reset(); p=build_silbon(); pose_silbon(p,'walk'); print('build',time.time()-t)
    area('key',(-1.6,-2.4,2.6),(0,0,1.4),.4,75,(1,.86,.68)); area('rim',(1.6,1.5,2.8),(0,0,1.5),.6,120,(.45,.62,1)); area('fill',(1.5,-2.5,.8),(0,0,1.4),1.5,6,(.6,.7,1))
    m=m_plain('bg',(.05,.055,.05),.7); box('floor',(0,0,-.05),(7,7,.1),m); box('wall',(0,2.4,1.5),(7,.1,4),m); bpy.context.view_layer.update()
    camera((-.7,-3.9,1.45),(0,0,1.22),40); render('out/silbon_full.png',600,860,12)
    pose_silbon(p,'one'); bpy.context.view_layer.update(); camera((-.2,-2.9,1.25),(.12,-.2,.95),36); render('out/silbon_one.png',700,860,12)
    pose_silbon(p,'stand'); bpy.context.view_layer.update(); hw=p['head'].matrix_world@Vector((0,-.07,.06)); camera((hw.x-.20,hw.y-.80,hw.z-.12),hw,46); render('out/silbon_face.png',860,860,12)
