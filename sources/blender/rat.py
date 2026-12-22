from lib import *
def build_rat(detail=1.0):
    """Ratacâble : rat bossu ~1,35 m, à moitié écorché jusqu'au métal. Face -Y."""
    met=m_metal('rmet',(.46,.45,.43),.6); dark=m_metal('rdark',(.10,.10,.10),.35,.5); cop=m_metal('rcop',(.70,.30,.10),.25)
    hm=m_hair('rfur',[(.020,.018,.017),(.055,.050,.046),(.035,.031,.029),(.085,.078,.070)],.45,(.010,.007,.005))
    k=N('rskin'); k.bsdf(Roughness=.42); k.l(k.ramp(k.noise(16,9,.7,.8),[(.35,(.045,.018,.016)),(.55,(.16,.075,.065)),(.72,(.24,.13,.11))]),k.b.inputs['Base Color']); k.b.inputs['Subsurface Weight'].default_value=.25; k.b.inputs['Subsurface Scale'].default_value=.006; k.bump(k.math('ADD',k.noise(70,6,.7),k.noise(18,4)),.7,.003); skin=k.m
    gum=m_plain('rgum',(.09,.014,.014),.22,coat=.7,scale=30,var=.6); void=m_plain('rvoid',(.003,.002,.002),.9,bump=0); tooth=m_plain('rtooth',(.26,.17,.055),.3,scale=38,coat=.5,var=.9)
    W=[m_plain('c%d'%i,c,.35,scale=5,bump=0) for i,c in enumerate([(.30,.015,.012),(.015,.04,.20),(.36,.25,.015),(.010,.010,.010),(.02,.12,.03)])]
    red=m_emit('reye',(1,.004,.0),2.6); rs=random.Random(9)
    R=empty('rat'); hips=empty('hips',(0,.12,.42),R); chest=empty('chest',(0,-.10,.20),hips)
    def body(P):
        d=S.ell(P,(0,.04,-.05),(.215,.23,.27)); d=smin(d,S.ell(P,(0,-.12,.20),(.185,.20,.24)),.16); d=smin(d,S.ell(P,(0,-.05,.33),(.15,.18,.13)),.10)
        d=d+(fbm(P,8)-.5)*.045; h=S.ell(P,(.17,-.10,.10),(.12,.22,.19))+(vnoise(P,20)-.5)*.08; return np.maximum(smax(d,-h,.008),-(d+.018))
    b=sdf_obj('rbody',body,(-.32,-.42,-.42),(.32,.36,.54),.0095,skin,chest)
    fur(b,85000*detail,.040,hm,lambda P:(1-(fbm(P,5,2.)>.55)*.95)*np.clip(S.ell(P,(.17,-.10,.10),(.14,.24,.21))*30,0,1),comb=(0,.8,-.7),seed=1,clump=.7,rad=.00042)
    for i in range(6): zc=-.06+i*.062; torus(f'rr{i}',(0,-.05,zc),.150-.006*abs(i-2),.0075,met,chest,(.45,0,PI*.5),PI*1.9)
    for i in range(11):
        t=i/10; box('vert',(0,.17-.16*t**2+.02,-.24+.70*t),(.045,.05,.040),met if i%2 else dark,chest,.006,(.3+.5*t,0,0))
        tube('spine',[(0,.20-.16*t**2,-.24+.70*t),(0,.27-.17*t**2,-.225+.72*t)],.013,met,chest,taper=lambda u:1-.85*u,res=3)
    cyl('rmot',(.06,-.08,.02),(.06,-.08,.16),.05,dark,chest,bevel=.006); cyl('rmot2',(.06,-.08,.16),(.06,-.08,.185),.03,cop,chest)
    for i in range(26):
        a=(rs.uniform(.0,.12),rs.uniform(-.12,.02),rs.uniform(-.05,.25)); e=(rs.uniform(.12,.34),rs.uniform(-.32,.08),rs.uniform(-.30,.20)); m_=(rs.uniform(.16,.30),rs.uniform(-.28,.0),rs.uniform(-.1,.3)); tube('rw',[a,((a[0]+m_[0])/2,a[1]-.05,a[2]+.05),m_,(e[0],e[1],e[2]+.05),e],rs.choice([.003,.004,.0055]),rs.choice(W),chest,res=2)
        if i%2: cyl('rwc',e,(e[0]+.003,e[1],e[2]-.014),.0018,cop,chest,seg=8)
    # cou et tête
    neck=empty('neck',(0,-.18,.36),chest); sdf_obj('rnk',lambda P:S.cap(P,(0,.08,-.05),(0,-.12,.07),.105,.082)+(fbm(P,12)-.5)*.03,(-.15,-.24,-.2),(.15,.22,.2),.008,skin,neck)
    head=empty('head',(0,-.13,.07),neck)
    def hsd(P):
        d=S.ell(P,(0,.0,.03),(.122,.135,.108)); d=smin(d,S.cap(P,(0,-.06,.012),(0,-.285,-.028),.080,.036),.06); d=smin(d,S.ell(P,(0,-.300,-.022),(.036,.028,.030)),.02)
        for sx in (-1,1): d=smin(d,S.ell(P,(sx*.070,-.095,.060),(.044,.052,.022),(0,sx*.35,sx*.3)),.025); d=smax(d,-S.ell(P,(sx*.070,-.118,.030),(.033,.045,.029)),.010); d=smin(d,S.ell(P,(sx*.034,-.265,-.040),(.024,.040,.024)),.015)
        for i in range(5): d=d-.0045*np.exp(-((P[:,1]+.150+i*.026)/.006)**2)*(P[:,2]>.005)*np.clip(1-np.abs(P[:,0])/.05,0,1)     # babines froncées
        d=np.maximum(d,-(S.box(P,(0,-.15,-.095+0),(.10,.22,.058),.02)+(vnoise(P,22,9.)-.5)*.02))
        half=np.maximum(-(P[:,0]-.012+(vnoise(P,32)-.5)*.040),-(P[:,2]-.0+(vnoise(P,26,5)-.5)*.05-(-P[:,1]-.05)*.10)); d2=np.maximum(d,-np.maximum(d-1,-half)) if False else d
        return d2+(fbm(P,16)-.5)*.010
    def flesh(P):
        d=hsd(P); peel=(P[:,0]-.020+(vnoise(P,34)-.5)*.045); peel=np.minimum(peel,(P[:,2]+.02+(vnoise(P,28,4)-.5)*.06)); peel=np.minimum(peel,(P[:,1]+.205+(vnoise(P,30,8)-.5)*.05)); return np.maximum(np.maximum(d,peel),-(d+.012))
    h=sdf_obj('rface',flesh,(-.17,-.36,-.11),(.17,.17,.17),.0048,skin,head)
    fur(h,46000*detail,.018,hm,lambda P:np.clip(((P[:,1]+.27)*14),0,1)*(1-(fbm(P,8,4.)>.57)*.95)*np.clip(np.minimum(S.ell(P,(-.07,-.118,.03),(.034,.05,.03)),S.ell(P,(.07,-.118,.03),(.034,.05,.03)))*70,0,1),comb=(0,1,-.15),seed=3,lift=.3,rad=.0004)
    sdf_obj('rskull',lambda P:hsd(P)+.014,(-.17,-.36,-.11),(.17,.17,.17),.0055,met,head)
    for i in range(9): a=rs.uniform(-.15,.05); sphere('rb',(.075+rs.uniform(-.015,.03),a,.075+rs.uniform(-.02,.02)),.0055,dark,head,10)
    for sx in (-1,1):
        torus('rorb',(sx*.070,-.118,.030),.029,.0045,dark,head,(PI/2,0,sx*.35)); sphere('rsock',(sx*.066,-.094,.030),.031,void,head,24); sphere('reye',(sx*.070,-.117,.030),.0155,red,head,24); torus('riris',(sx*.0705,-.1315,.030),.0095,.0022,dark,head,(PI/2,0,sx*.2))
    sdf_obj('rnose',lambda P:smax(S.ell(P,(0,0,0),(.026,.020,.019)),-np.minimum(S.ell(P,(-.012,-.018,-.004),(.006,.010,.006)),S.ell(P,(.012,-.018,-.004),(.006,.010,.006))),.003),(-.04,-.03,-.03),(.04,.03,.03),.0022,m_plain('rnz',(.10,.030,.030),.18,coat=.9,scale=50,bump=.5),head,(0,-.330,-.014))
    # oreilles : une rongée, une remplacée par une armature
    def ear(P): d=smax(S.ell(P,(0,0,0),(.085,.016,.098)),-S.ell(P,(0,-.020,0),(.076,.018,.088)),.004); return np.maximum(d,-(S.ell(P,(.055,0,.070),(.036,.05,.030))+(vnoise(P,60)-.5)*.02))
    e=sdf_obj('rearL',ear,(-.1,-.04,-.11),(.1,.04,.11),.0042,skin,head,(-.105,.045,.135)); e.rotation_euler=(-.15,-.42,.35); fur(e,5000*detail,.010,hm,comb=(0,.2,1),seed=5)
    torus('rearR',(.110,.045,.135),.078,.0055,met,head,(PI/2-.15,.42,-.3)); 
    for a in (0,1.05,2.1): o=cyl('rspk',(-.078*math.cos(a),0,-.078*math.sin(a)),(.078*math.cos(a),0,.078*math.sin(a)),.003,met,head); g=empty('g',(.110,.045,.135),head,(-.15,.42,-.3)); o.parent=g
    # mâchoire et dents
    jaw=empty('jaw',(0,.005,-.045),head)
    def jd(P): d=smin(S.cap(P,(0,-.02,-.022),(0,-.235,-.020),.066,.026),S.ell(P,(0,-.02,-.02),(.085,.06,.035)),.03); d=np.maximum(smax(d,-S.cap(P,(0,-.03,.012),(0,-.225,.008),.050,.018),.006),P[:,2]-.006); return d+(fbm(P,18)-.5)*.009
    j=sdf_obj('rjaw',jd,(-.11,-.29,-.10),(.11,.08,.03),.0045,skin,jaw); fur(j,16000*detail,.014,hm,lambda P:np.clip(-(P[:,2]+.008)*90,0,1)*(1-(fbm(P,8,6.)>.56)*.95),comb=(0,1,-.4),seed=6)
    sdf_obj('rgumu',lambda P:np.maximum(S.cap(P,(0,-.03,0),(0,-.285,-.012),.060,.028),np.abs(P[:,2]+.042)-.013)+(vnoise(P,60)-.5)*.004,(-.08,-.33,-.08),(.08,.05,-.02),.004,gum,head)
    sdf_obj('rtong',lambda P:S.cap(P*np.array([1,1,1.8],np.float32),(0,-.03,.0),(0,-.205,.010),.040,.022)+(vnoise(P,50)-.5)*.004,(-.06,-.25,-.04),(.06,.03,.04),.004,gum,jaw)
    for sx in (-1,1):
        def inc(P): x=P[:,1]-5.5*P[:,2]**2; return np.maximum(S.box(np.stack([P[:,0],x,P[:,2]],1),(0,0,-.030),(.0085,.0055,.046),.0035),np.abs(P[:,0])*1.2-(P[:,2]+.078))
        o=sdf_obj('incU',inc,(-.02,-.03,-.095),(.02,.02,.02),.0026,tooth,head,(sx*.0145,-.300,-.045),1); o.rotation_euler=(.10,0,sx*.06)
        o=sdf_obj('incL',inc,(-.02,-.03,-.095),(.02,.02,.02),.0026,tooth,jaw,(sx*.0125,-.232,-.010),1); o.rotation_euler=(PI-.25,0,sx*.05); o.scale=(.85,1,.95)
        for i in range(10):
            t=i/9; y=-.075-.185*t; x=sx*(.056-.030*t); L=.034+.016*rs.random()
            tube('nU',[(x,y,-.036),(x*1.04,y-.003,-.040-L*.6),(x*.98,y-.007,-.042-L)],.0044,met if i%3==0 else tooth,head,taper=lambda u:1-.93*u,res=2)
            y2=-.060-.165*t; x2=sx*(.050-.027*t); tube('nL',[(x2,y2,-.004),(x2*1.04,y2-.002,-.004+L*.6),(x2*.98,y2-.005,-.004+L)],.0042,tooth if i%3 else met,jaw,taper=lambda u:1-.93*u,res=2)
        for i in range(6): z=-.030+i*.006; tube('wh',[(sx*.030,-.275,z),(sx*.10,-.29+.01*i,z+.012*(i-2)),(sx*(.19+.02*(i%2)),-.24+.02*i,z-.01+.022*(i-2))],.0011,cop,head,res=1)
        # bras avant, longs et métalliques
        nm='L' if sx<0 else 'R'; sh=empty('sh'+nm,(sx*.155,-.16,.24),chest); sphere('rsb',(0,0,0),.05,dark,sh,24)
        u=sdf_obj('rua',lambda P:S.cap(P,(0,0,-.0),(0,0,-.16),.062,.036)+(fbm(P,12,sx*2.)-.5)*.03+np.clip(-(P[:,2]+.12)*3,0,.1)*vnoise(P,30),(-.1,-.1,-.23),(.1,.1,.08),.007,skin,sh); fur(u,14000*detail,.030,hm,lambda P:1-(fbm(P,7,sx*3.)>.56)*.95,seed=8+sx,clump=.7)
        cyl('rh',(0,0,-.1),(0,0,-.27),.0125,met,sh); el=empty('el'+nm,(0,0,-.27),sh); cyl('rel',(-.03,0,0),(.03,0,0),.021,dark,el,bevel=.003)
        for dx in (-.011,.011): cyl('rfo',(dx,0,0),(dx,0,-.29),.0075,met,el)
        cyl('rpi',(0,-.022,-.03),(0,-.022,-.14),.010,dark,el); cyl('rpi2',(0,-.022,-.14),(0,-.010,-.25),.004,cop,el)
        for i in range(3): tube('raw',[(.01*(i-1),.02,.08),(.022*(i-1),.045,-.05),(.01*(i-1),.015,-.24)],.0035,W[i],el,res=2)
        ha=empty('ha'+nm,(0,0,-.30),el); sdf_obj('rpalm',lambda P:S.ell(P,(0,0,-.028),(.036,.018,.036))+(vnoise(P,50)-.5)*.006,(-.05,-.03,-.075),(.05,.03,.02),.0038,skin,ha)
        for i in range(5):
            th=i==4; x=-.027+i*.018 if not th else sx*-.030; q=Vector((x,0,-.052 if not th else -.02)); dv=Vector((x*5,-.25,-1)) if not th else Vector((sx*-1,-.5,-.6)); dv.normalize()
            for s_,L in enumerate((.040,.034)):
                e_=q+dv*L; cyl('rp',q,e_,.0072,skin,ha,.006,12); sphere('rk',q,.0088,skin,ha,12); q=e_; dv=(dv+Vector((0,-.40,-.05))).normalized()
            tube('rcl',[q,q+dv*.022,q+(dv+Vector((0,-.55,-.3))).normalized()*.058],.0065,tooth if i%2 else met,ha,taper=lambda t:1-.94*t,res=3)
        # pattes arrière
        hp=empty('hp'+nm,(sx*.15,.02,-.02),hips,(-.75,0,sx*.25)); u=sdf_obj('rth',lambda P:S.ell(P,(0,0,-.10),(.088,.105,.165))+(fbm(P,9,sx*5.)-.5)*.035,(-.13,-.15,-.30),(.13,.15,.10),.0095,skin,hp); fur(u,22000*detail,.036,hm,lambda P:1-(fbm(P,6,sx*6.)>.56)*.95,seed=12+sx,clump=.7)
        kn=empty('kn'+nm,(0,0,-.24),hp,(1.45,0,0)); cyl('rsh',(0,0,.02),(0,0,-.23),.016,met,kn); cyl('rk2',(-.03,0,0),(.03,0,0),.024,dark,kn,bevel=.003); an=empty('an'+nm,(0,0,-.23),kn,(-.70,0,0)); sdf_obj('rft',lambda P:smin(S.cap(P,(0,.02,-.012),(0,-.17,-.022),.022,.018),S.ell(P,(0,-.15,-.022),(.038,.04,.016)),.02),(-.06,-.21,-.06),(.06,.06,.03),.005,skin,an)
        for i in range(4): x=-.03+i*.02; tube('rtc',[(x,-.17,-.02),(x*1.3,-.215,-.012),(x*1.4,-.25,-.036)],.0085,tooth,an,taper=lambda t:1-.9*t,res=3)
    # queue : faisceau de câbles gainé
    cp=[(0,.14,-.10),(.05,.36,-.22),(.22,.55,-.33),(.46,.52,-.36),(.60,.30,-.34),(.52,.08,-.36),(.66,-.10,-.38)]
    tube('tail',cp,.026,W[3],hips,taper=lambda t:1-.62*t,res=5)
    for i in range(4): tube('tw',[(x+.022*math.sin(j*2.1+i*1.6)*(1-j*.09),y+.022*math.cos(j*2.1+i*1.6)*(1-j*.09),z+.020*math.sin(j*1.7+i)) for j,(x,y,z) in enumerate(cp)],.0055,W[i if i<3 else 4],hips,res=2)
    for i in range(5): x,y,z=cp[-1]; tube('tf',[(x,y,z),(x+.03,y-.05,z+rs.uniform(-.01,.03)),(x+rs.uniform(0,.09),y-rs.uniform(.07,.13),z+rs.uniform(-.01,.07))],.0024,cop,hips,res=1)
    return dict(root=R,hips=hips,chest=chest,neck=neck,head=head,jaw=jaw,**{k_+nm:bpy.data.objects[k_+nm] for nm in 'LR' for k_ in ('sh','el','ha','hp','kn','an')})
def pose_rat(p,name='stand'):
    d=math.radians
    base=dict(chest=(24,0,0),neck=(-6,0,0),head=(-8,10,4),jaw=(20,0,0),shL=(-34,12,0),elL=(-30,0,0),haL=(20,0,0),shR=(-24,-12,0),elR=(-42,0,0),haR=(20,0,0))
    ex={'stand':{},'stare':dict(head=(-6,-24,-12),jaw=(33,0,0),neck=(-14,0,0),shR=(-60,-14,0)),'crawl':dict(chest=(58,0,0),neck=(-36,0,0),head=(-24,8,0),jaw=(30,0,0),shL=(-96,18,0),elL=(-14,0,0),haL=(-30,0,0),shR=(-60,-18,0),elR=(-54,0,0),haR=(20,0,0)),
     'lunge':dict(chest=(40,0,0),neck=(-24,0,0),head=(-30,0,0),jaw=(52,0,0),shL=(-104,62,0),elL=(-40,0,0),haL=(-20,0,0),shR=(-100,-62,0),elR=(-40,0,0),haR=(-20,0,0))}[name]
    base.update(ex)
    for k,r in base.items(): p[k].rotation_euler=tuple(d(a) for a in r)
if __name__=='__main__':
    import time; t=time.time(); s=reset(); p=build_rat(); pose_rat(p,'stare'); print('build',time.time()-t)
    area('key',(-1.4,-2.0,2.0),(0,0,.7),.4,55,(1,.86,.70)); area('rim',(1.5,1.4,1.9),(0,0,.7),.6,80,(.5,.68,1)); area('fill',(1.5,-2.5,.8),(0,0,.8),1.5,4,(.6,.7,1))
    m=m_plain('bg',(.05,.055,.05),.7); box('floor',(0,0,-.05),(6,6,.1),m); box('wall',(0,2.2,1.5),(6,.1,4),m); bpy.context.view_layer.update()
    camera((-1.0,-2.3,1.0),(0,-.1,.58),42); render('out/rat_full.png',760,860,24)
    hw=p['head'].matrix_world@Vector((0,-.16,0)); camera((hw.x-.34,hw.y-.72,hw.z+.03),hw,52); render('out/rat_face.png',720,720,24)
