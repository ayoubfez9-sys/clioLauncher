from lib import *
def build_bobo(detail=1.0,ghost=False):
    """Bobo, l'ours en feutrine. Face vers -Y, pieds en z=0, ~2 m. Renvoie les pivots."""
    met=m_metal('bmetal',(.5,.49,.46),.45); dark=m_metal('bdark',(.12,.12,.12),.3,.5)
    if ghost: hm=m_hair('bfur',[(.34,.30,.22),(.5,.45,.34),(.42,.38,.30),(.60,.55,.42)],.6,(.12,.09,.05)); hl=hm
    else:
        hm=m_hair('bfur',[(.10,.048,.02),(.19,.095,.042),(.13,.062,.026),(.25,.135,.062)],.55,(.025,.010,.006))
        hl=m_hair('bfur2',[(.33,.21,.11),(.42,.28,.15),(.27,.165,.085),(.48,.33,.19)],.55,(.05,.018,.01))
    skin=N('bskin'); skin.bsdf(Roughness=.9); skin.b.inputs['Sheen Weight'].default_value=.3
    sc=skin.ramp(skin.noise(14,8,.7),[(.35,(.022,.012,.007)),(.65,(.085,.05,.028))] if not ghost else [(.35,(.12,.10,.07)),(.65,(.30,.26,.19))])
    wv=skin.n('ShaderNodeTexVoronoi'); wv.inputs['Scale'].default_value=260; skin.l(skin.coord(),wv.inputs['Vector'])
    skin.l(sc,skin.b.inputs['Base Color']); skin.bump(wv.outputs[0],.6,.0015); skin=skin.m
    gum=m_plain('gum',(.045,.008,.007),.28,coat=.6,scale=30,var=.7); void=m_plain('void',(.004,.003,.003),.9,bump=0)
    tooth=N('tooth'); tooth.bsdf(Roughness=.28,Coat_Weight=.5); z=tooth.n('ShaderNodeTexCoord'); g=tooth.noise(24,6,.7)
    tooth.l(tooth.ramp(g,[(.36,(.035,.018,.008)),(.50,(.26,.17,.07)),(.68,(.50,.40,.22))]),tooth.b.inputs['Base Color']); tooth.b.inputs['Subsurface Weight'].default_value=.15; tooth.b.inputs['Subsurface Scale'].default_value=.01; tooth=tooth.m
    red=m_plain('bow',(.085,.006,.008),.85,scale=16,bump=.7,var=.8,Sheen_Weight=.06); foam=m_plain('foam',(.42,.34,.18),.95,scale=30,bump=.8)
    wr=m_plain('wr',(.35,.02,.015),.35,scale=5,bump=0); wb=m_plain('wb',(.02,.05,.25),.35,scale=5,bump=0); wy=m_plain('wy',(.42,.30,.02),.35,scale=5,bump=0); wk=m_plain('wk',(.012,.012,.012),.35,scale=5,bump=0)
    R=empty('bobo'); hips=empty('hips',(0,0,1.0),R); chest=empty('chest',(0,0,.35),hips); 
    res=.011/detail**.33
    hole=(.07,-.27,.02)
    # --- torse
    def torso(P):
        d=S.ell(P,(0,0,-.03),(.275,.25,.30)); d=smin(d,S.ell(P,(0,.02,.30),(.265,.185,.19)),.12); d=smin(d,S.ell(P,(0,0,-.2),(.25,.22,.17)),.12)
        d=d+(fbm(P,7)-.5)*.03
        h=S.ell(P,hole,(.105,.16,.15))+(vnoise(P,28)-.5)*.055+(vnoise(P,70)-.5)*.02
        inner=d+.022
        return np.maximum(smax(d,-h,.008),-inner)   # coque creuse, trouée
    t=sdf_obj('torso',torso,(-.42,-.40,-.48),(.42,.36,.60),res,skin,chest,(0,0,-.05))
    def dt(P):
        h=S.ell(P,hole,(.12,.2,.165)); b=(fbm(P,5.2,9.)>.60)*.92
        return np.clip(h*60,0,1)*(1-b)*(P[:,1]<9)
    belly=lambda P:np.clip((1-np.sqrt((P[:,0]/.19)**2+((P[:,2]+.03)/.24)**2))*6,0,1)*(P[:,1]<0)
    fur(t,95000*detail,.034,hm,lambda P:dt(P)*(1-belly(P)),seed=1,stain=lambda P:np.clip(.55-S.ell(P,hole,(.10,.2,.15))*7+(fbm(P,12)-.5)*1.6-np.clip(P[:,2]-.1,0,1)*4,0,1)*.9); fur(t,60000*detail,.028,hl,lambda P:dt(P)*belly(P),seed=2,stain=lambda P:np.clip(.55-S.ell(P,hole,(.10,.2,.15))*7+(fbm(P,12)-.5)*1.6-np.clip(P[:,2]-.1,0,1)*4,0,1)*.9)
    for i in range(5):   # côtes et colonne
        zc=-.13+i*.065; torus(f'rib{i}',(0,.02,zc),.165+.012*math.sin(i*1.2),.0085,met,chest,(.12,0,PI*1.0),PI*1.0)
        torus(f'ribf{i}',(0,.02,zc),.17,.0085,met,chest,(-.12,0,PI),PI)
    for i in range(9): cyl(f'sp{i}',(0,.05,-.36+i*.095),(0,.05,-.30+i*.095),.028,dark if i%2 else met,chest,bevel=.004)
    cyl('servo',(.07,-.10,-.10),(.07,-.10,.0),.042,dark,chest,bevel=.006); cyl('servo2',(.07,-.10,.0),(.07,-.10,.02),.03,met,chest)
    box('pcb',(-.03,-.10,.05),(.10,.012,.12),m_plain('pcb',(.012,.07,.03),.4,scale=60),chest,.002)
    for i in range(6): box(f'chip{i}',(-.06+.035*(i%2),-.109,.02+.035*(i//2)),(.022,.008,.018),wk,chest,.001)
    led=m_emit('bled',(1,.05,.02),30); sphere('led1',(-.01,-.112,.095),.005,led,chest,12)
    rs=random.Random(4)
    for i in range(16):
        x0=rs.uniform(-.02,.14); z0=rs.uniform(.02,.12); a=(x0,-.09,z0); e=(rs.uniform(-.03,.17),rs.uniform(-.36,-.24),rs.uniform(-.34,-.10))
        mid=((a[0]+e[0])/2+rs.uniform(-.05,.05),-.25-rs.random()*.08,(a[2]+e[2])/2+rs.uniform(-.02,.08)); tube(f'w{i}',[a,(a[0],-.17,a[2]+.02),mid,(e[0],e[1],e[2]+.06),e],rs.choice([.0028,.0035,.0045]),rs.choice([wr,wb,wy,wk,wk]),chest,res=2)
        if i%3==0: cyl(f'wc{i}',e,(e[0],e[1],e[2]-.012),.0018,m_metal('cop',(.75,.32,.12),.1),chest,seg=8)
    f=sdf_obj('foam',lambda P:np.minimum(S.ell(P,(.10,-.255,-.115),(.075,.05,.035)),S.ell(P,(.0,-.25,-.105),(.05,.04,.03)))+(vnoise(P,45)-.5)*.045,(-.1,-.36,-.22),(.22,-.16,-.04),.006,foam,chest)
    # --- nœud papillon
    def bow(P):
        w=.03+.10*np.clip(np.abs(P[:,0])/.13,0,1); d=S.box(P,(0,0,0),(.135,.03,.075),.02); d=np.maximum(d,np.abs(P[:,2])-w*.62)
        d=np.minimum(d,S.ell(P,(0,-.012,0),(.032,.034,.036))); return d+.008*np.sin(P[:,0]*70+P[:,2]*20)+(vnoise(P,30)-.5)*.012
    b=sdf_obj('bow',bow,(-.17,-.08,-.12),(.17,.08,.12),.0055,red,chest,(0,-.235,.345)); b.rotation_euler=(-.35,.16,0)
    # --- cou
    neck=empty('neck',(0,-.02,.47),chest)
    for dx,dy in ((-.045,.02),(.045,.02),(0,-.035)): cyl('nk',(dx,dy,-.08),(dx,dy,.13),.013,met,neck)
    for i in range(4): torus(f'nr{i}',(0,0,-.03+i*.035),.062,.007,dark,neck)
    for i in range(5):
        a=i*1.3; tube(f'nw{i}',[(math.cos(a)*.07,math.sin(a)*.07,-.08),(math.cos(a)*.11,math.sin(a)*.10,.02),(math.cos(a)*.06,math.sin(a)*.06,.12)],.0045,[wr,wk,wb,wk,wy][i],neck,res=2)
    # --- tête
    head=empty('head',(0,-.03,.22),neck)
    sk=[(-.092,-.205,.045),(.092,-.205,.045)]
    def hs(P):
        d=S.ell(P,(0,.01,.05),(.262,.235,.232)); d=smin(d,S.ell(P,(0,-.17,-.055),(.150,.145,.088)),.06)
        d=smin(d,S.ell(P,(-.10,-.19,.115),(.105,.055,.036),(0,.28,0)),.045); d=smin(d,S.ell(P,(.10,-.19,.115),(.105,.055,.036),(0,-.28,0)),.045)
        d=smin(d,S.ell(P,(-.17,-.11,-.05),(.085,.09,.075)),.06); d=smin(d,S.ell(P,(.17,-.11,-.05),(.085,.09,.075)),.06)
        for c in sk: d=smax(d,-S.ell(P,c,(.066,.10,.058)),.014)
        d=np.maximum(d,-(S.box(P,(0,-.12,-.205),(.155,.30,.095),.03)))            # logement de la mâchoire
        cr=S.ell(P,(.20,-.02,.21),(.09,.12,.075))+(vnoise(P,26)-.5)*.05; d2=smax(d,-cr,.006)
        d2=d2+(fbm(P,9)-.5)*.014
        return np.maximum(d2,-(d+.020))
    hd=sdf_obj('headm',hs,(-.34,-.40,-.24),(.34,.30,.34),.0075,skin,head)
    def dh(P):
        e=np.ones(len(P))
        for c in sk: e*=np.clip((S.ell(P,c,(.068,.12,.060)))*55,0,1)
        cr=np.clip(S.ell(P,(.20,-.02,.21),(.10,.13,.085))*50,0,1); nose=np.clip(S.ell(P,(0,-.31,-.005),(.05,.04,.036))*80,0,1)
        return e*cr*nose*(1-(fbm(P,6,3.)>.63)*.9)
    muz=lambda P:np.clip((1-np.sqrt((P[:,0]/.15)**2+((P[:,2]+.07)/.092)**2))*5,0,1)*(P[:,1]<-.14)
    fur(hd,90000*detail,.024,hm,lambda P:dh(P)*(1-muz(P)),comb=(0,.5,-.35),seed=3,stain=lambda P:np.clip(1.25-np.sqrt((P[:,0]/.16)**2+((P[:,2]+.12)/.11)**2+((P[:,1]+.24)/.2)**2)+(vnoise(P,22)-.5)*1.1,0,1)*.93); fur(hd,42000*detail,.016,hl,lambda P:dh(P)*muz(P),comb=(0,.5,-.6),seed=4,stain=lambda P:np.clip(1.25-np.sqrt((P[:,0]/.16)**2+((P[:,2]+.12)/.11)**2+((P[:,1]+.24)/.2)**2)+(vnoise(P,22)-.5)*1.1,0,1)*.93)
    sdf_obj('nose',lambda P:smin(S.ell(P,(0,0,0),(.043,.028,.026)),S.ell(P,(0,.01,-.020),(.018,.026,.022)),.02),(-.07,-.06,-.07),(.07,.06,.05),.004,m_plain('nz',(.008,.007,.007),.45,coat=.15,scale=60,bump=.8),head,(0,-.318,.0))
    # crâne métallique interne + dents supérieures
    sphere('skull',(0,.02,.05),.17,dark,head,32,(1,.75,.95)); 
    for c in sk: torus('orb',(c[0],-.165,c[2]),.052,.007,met,head,(PI/2,0,0)); cyl('orbc',(c[0],-.09,c[2]),(c[0],-.16,c[2]),.05,void,head)
    box('plate',(.20,-.02,.215),(.10,.13,.012),met,head,.004,(0,.75,0)); 
    for i in range(4): sphere('bolt',(.165+.05*(i%2),-.06+.08*(i//2),.243-.045*(i%2)),.008,met,head,10)
    def gumf(P,s=1):
        r=np.hypot(P[:,0]/.118,(P[:,1])/.185); return np.maximum(np.maximum(np.abs(r-1)*.13-.018,np.abs(P[:,2])-.017),P[:,1]-.02)+(vnoise(P,60)-.5)*.004
    sdf_obj('gumU',gumf,(-.16,-.22,-.03),(.16,.06,.03),.004,gum,head,(0,-.10,-.098))
    def teeth(par,zc,dirz,n,seed,L=.034):
        r=random.Random(seed)
        for i in range(n):
            a=PI+ (i+.5)/n*PI; x=math.cos(a)*.112; y=math.sin(a)*.178; 
            if r.random()<.10: continue
            w=.0135 if abs(i-n/2+.5)<3 else .0115; l=L*(1+r.uniform(-.18,.22)); 
            if i in (3,n-4): l*=1.35; w*=.9
            nx,ny=x/.112**2,y/.178**2; k=math.hypot(nx,ny); ang=math.atan2(ny,nx)+PI/2
            o=sdf_obj('th',lambda P:smax(S.box(P,(0,0,-l*.45),(w*(1.0),.0075,l*.55),.006),-P[:,2]*0-1,.001)+np.clip(-P[:,2]/l,0,1)*.0022,(-.025,-.016,-l*1.15),(.025,.016,.014),.0026,tooth,par,(x,-.10+y,zc),1)
            o.rotation_euler=(r.uniform(-.12,.12)+(0 if dirz<0 else PI),r.uniform(-.10,.10),ang+r.uniform(-.1,.1))
    teeth(head,-.106,-1,16,2)
    # oreilles
    def ear(P): d=S.ell(P,(0,0,0),(.092,.038,.092)); d=smax(d,-S.ell(P,(0,-.045,-.005),(.058,.035,.058)),.012); return d+(fbm(P,12)-.5)*.012
    for sx,kind in ((-1,0),(1,1)):
        if kind==0: 
            e=sdf_obj('earL',ear,(-.12,-.07,-.12),(.12,.07,.12),.007,skin,head,(-.195,.0,.235)); e.rotation_euler=(0,-.42,0); fur(e,22000*detail,.022,hm,comb=(0,.2,1),seed=6)
        else:
            tear=lambda P:np.maximum(ear(P),-(P[:,2]*.8+P[:,0]*.5-.02+(vnoise(P,40)-.5)*.05)*-1) if False else np.maximum(ear(P),(P[:,2]-.012+P[:,0]*.5)+(vnoise(P,45)-.5)*.05)
            e=sdf_obj('earR',tear,(-.12,-.07,-.12),(.12,.07,.12),.0065,skin,head,(.205,.0,.215)); e.rotation_euler=(0,.5,0); fur(e,9000*detail,.022,hm,comb=(0,.2,1),seed=7)
            cyl('earrod',(.19,.0,.20),(.245,.0,.33),.007,met,head); cyl('earrod2',(.225,.0,.285),(.27,.0,.275),.005,met,head)
    # yeux
    def eye_mats(iris):
        k=N('eye'); b=k.bsdf(Roughness=.06,Coat_Weight=1.0); tc=k.n('ShaderNodeTexCoord'); sp=k.n('ShaderNodeSeparateXYZ'); k.l(tc.outputs['Object'],sp.inputs[0])
        rr=k.math('SQRT',k.math('ADD',k.math('POWER',sp.outputs[0],2.),k.math('POWER',sp.outputs[2],2.)))
        q=k.math('MULTIPLY',rr,1/.044); vein=k.ramp(k.noise(34,8,.75,4.5),[(.40,(.30,.03,.015)),(.47,(.50,.36,.20)),(.7,(.58,.47,.31))])
        c=k.ramp(q,[(.0,(0,0,0)),(.17,(.0,.0,.0)),(.20,iris),(.42,tuple(i*.35 for i in iris)),(.47,(.01,.01,.01)),(.5,(.6,.5,.4))]); m=k.ramp(q,[(.49,G3(0)),(.51,G3(1))])
        k.l(k.mix(m,c,vein),b.inputs['Base Color']); return k.m
    eyes=[]
    ml=eye_mats((.30,.30,.32)); mr=eye_mats((.5,.06,.02))
    eR=empty('eyeR',(sk[1][0],-.178,sk[1][2]),head); sphere('er',(0,0,0),.044,mr,eR,48); 
    if not ghost:
        gl=m_emit('glow',(1,.07,.02),55); sphere('erg',(0,-.0432,0),.0078,gl,eR,20,(1,.4,1)); mr.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value=(1,.03,.01,1); mr.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=.12
    lidm=skin
    for ex,nm in ((sk[1][0],'R'),):
        lid=sdf_obj('lid'+nm,lambda P:np.maximum(np.abs(np.linalg.norm(P,axis=1)-.049)-.0028,-(P[:,2]-.016+P[:,0]*.28)),(-.06,-.06,-.06),(.06,.06,.06),.0035,lidm,head,(ex,-.178,sk[1][2]))
    # œil gauche arraché, pendu à ses câbles
    hang=(-.118,-.315,-.075)
    if not ghost:
        eL=empty('eyeL',hang,head,(.25,0,-.25)); sphere('el',(0,0,0),.043,ml,eL,48); cyl('elc',(0,.03,.012),(0,.055,.03),.018,met,eL)
        for i in range(4): tube(f'ew{i}',[(sk[0][0]+.006*i,-.14,sk[0][2]),(sk[0][0]-.012,-.245,sk[0][2]+.012-.006*i),(-.110+.006*i,-.29,.0),(hang[0]+.004*i,hang[1]+.05,hang[2]+.03)],.0036,[wr,wk,wb,wr][i],head,res=2)
        sphere('deep',(sk[0][0],-.12,sk[0][2]),.006,m_emit('deepg',(1,.2,.08),6),head,10)
    # --- mâchoire
    jaw=empty('jaw',(0,.02,-.115),head)
    def js(P):
        d=S.ell(P,(0,-.17,-.045),(.150,.165,.062)); d=smin(d,S.ell(P,(0,-.05,-.035),(.17,.11,.055)),.05)
        d=smax(d,-S.ell(P,(0,-.17,.02),(.118,.15,.055)),.012); d=np.maximum(d,P[:,2]-.004); return d+(fbm(P,10)-.5)*.012
    j=sdf_obj('jawm',js,(-.22,-.38,-.13),(.22,.10,.05),.0068,skin,jaw)
    fur(j,42000*detail,.018,hl,lambda P:np.clip(-(P[:,2]+.002)*90,0,1)*(1-(fbm(P,7,5.)>.6)*.9),comb=(0,.5,-.5),seed=8,stain=lambda P:np.clip(1.15-np.sqrt((P[:,0]/.15)**2+((P[:,2]+.0)/.09)**2)+(vnoise(P,20)-.5)*1.2,0,1)*.93)
    sdf_obj('gumL',gumf,(-.16,-.22,-.03),(.16,.06,.03),.004,gum,jaw,(0,-.115,-.012)); teeth(jaw,.0,1,15,7,.030)
    sdf_obj('tongue',lambda P:S.ell(P,(0,-.12,-.012),(.07,.13,.018))+(vnoise(P,40)-.5)*.006,(-.1,-.28,-.05),(.1,.04,.03),.006,gum,jaw)
    for sx in (-1,1): cyl('jh',(sx*.165,.0,0),(sx*.185,.0,0),.024,met,jaw,bevel=.003); cyl('jrod',(sx*.12,-.05,-.02),(sx*.12,.02,.10),.006,met,jaw)
    # --- bras
    P_={}
    for sx,nm in ((-1,'L'),(1,'R')):
        sh=empty('sh'+nm,(sx*.27,0,.285),chest); sphere('shb',(0,0,0),.055,dark,sh)
        def up(P): return smin(S.cap(P,(0,0,.0),(0,0,-.27),.082,.058),S.ell(P,(0,0,.0),(.10,.10,.095)),.05)+(fbm(P,9,sx*3.)-.5)*.022
        u=sdf_obj('ua'+nm,up,(-.14,-.14,-.37),(.14,.14,.13),.0095,skin,sh); fur(u,30000*detail,.030,hm,lambda P:1-(fbm(P,6,sx*2.)>.61)*.9,seed=10+sx)
        cyl('hum',(0,0,-.2),(0,0,-.42),.017,met,sh)
        el=empty('el'+nm,(0,0,-.42),sh); cyl('elb',(-.045,0,0),(.045,0,0),.030,met,el,bevel=.004); torus('elr',(0,0,0),.036,.006,dark,el,(0,PI/2,0))
        for i in range(3): tube('ew',[(.02*(i-1),.03,.12),(.03*(i-1),.075,.0),(.02*(i-1),.03,-.12)],.004,[wk,wr,wk][i],el,res=2)
        bare=(nm=='R')   # avant-bras droit pelé jusqu'au squelette
        def fa(P):
            d=S.cap(P,(0,0,-.07),(0,0,-.33),.056,.064)+(fbm(P,9,sx*5.)-.5)*.022
            if bare: d=np.maximum(d,(P[:,2]+.155)*-1+(vnoise(P,28)-.5)*.10)
            return d
        a=sdf_obj('fa'+nm,fa,(-.12,-.12,-.44),(.12,.12,.03),.0085,skin,el); fur(a,(9000 if bare else 26000)*detail,.028,hm,lambda P:1-(fbm(P,6,sx*4.)>.62)*.9,seed=14+sx)
        cyl('rad',(-.018,0,0),(-.018,0,-.40),.011,met,el); cyl('uln',(.018,0,0),(.018,0,-.40),.011,met,el); cyl('pist',(0,-.03,-.05),(0,-.03,-.17),.013,dark,el); cyl('pist2',(0,-.03,-.17),(0,-.03,-.27),.006,met,el)
        ha=empty('ha'+nm,(0,0,-.395),el); P_['sh'+nm]=sh; P_['el'+nm]=el; P_['ha'+nm]=ha
        if not bare:
            def hnd(P):
                d=S.ell(P,(0,0,-.06),(.078,.052,.075))
                for i in range(4): x=-.054+i*.036; d=smin(d,S.cap(P,(x,-.01,-.09),(x*1.15,-.035,-.165-.008*(i in (1,2))),.0225,.020),.018)
                return smin(d,S.cap(P,(sx*-.06,-.02,-.05),(sx*-.10,-.05,-.10),.024,.020),.02)+(fbm(P,14)-.5)*.010
            h=sdf_obj('hd'+nm,hnd,(-.14,-.10,-.22),(.14,.08,.04),.006,skin,ha); fur(h,26000*detail,.017,hm,lambda P:(1-(fbm(P,8,1.)>.62)*.9),seed=18)
            tips=[(-.054*1.15,-.035,-.18),(-.018*1.15,-.035,-.19),(.018*1.15,-.035,-.19),(.054*1.15,-.035,-.18),(sx*-.10,-.05,-.115)]
            for i,tp in enumerate(tips): tube('claw',[(tp[0],tp[1]+.012,tp[2]+.02),(tp[0],tp[1]-.004,tp[2]-.018),(tp[0],tp[1]-.03,tp[2]-.045)],.0085,met,ha,taper=lambda t:1-.93*t,res=3)
        else:
            box('palm',(0,0,-.055),(.10,.03,.085),dark,ha,.008)
            for i in range(5):
                th=i==4; x=-.042+i*.028 if not th else sx*-.06; b0=Vector((x,-.005,-.095 if not th else -.04)); dirv=Vector((x*.9,-.12,-1)) if not th else Vector((sx*-.8,-.5,-.7)); dirv.normalize(); q=b0
                for s_,L in enumerate((.052,.042,.034)):
                    e=q+dirv*L; cyl('ph',q,e,.0085-.0012*s_,met,ha,.0075-.0012*s_,seg=12); sphere('kn',q,.0105-.001*s_,dark,ha,12); q=e; dirv=(dirv+Vector((0,-.38,.10))).normalized()
                tube('cl',[q,q+dirv*.02,q+(dirv+Vector((0,-.5,-.1))).normalized()*.048],.007,met,ha,taper=lambda t:1-.95*t,res=3)
    # --- jambes
    for sx,nm in ((-1,'L'),(1,'R')):
        hp=empty('hp'+nm,(sx*.135,0,-.13),hips)
        def th(P): return S.cap(P,(0,0,.0),(0,0,-.30),.112,.080)+(fbm(P,8,sx*7.)-.5)*.024
        u=sdf_obj('th'+nm,th,(-.17,-.17,-.42),(.17,.17,.14),.011,skin,hp); fur(u,30000*detail,.030,hm,lambda P:1-(fbm(P,6,sx*8.)>.6)*.9,seed=20+sx)
        kn=empty('kn'+nm,(0,0,-.45),hp); cyl('kb',(-.055,0,0),(.055,0,0),.036,met,kn,bevel=.004); cyl('kc',(0,0,-.10),(0,0,.12),.02,met,kn)
        def sh_(P): return S.cap(P,(0,0,-.10),(0,0,-.32),.080,.092)+(fbm(P,8,sx*9.)-.5)*.022
        l=sdf_obj('sh_'+nm,sh_,(-.15,-.15,-.43),(.15,.15,.02),.011,skin,kn); fur(l,24000*detail,.030,hm,lambda P:1-(fbm(P,6,sx*11.)>.6)*.9,seed=24+sx)
        def ft(P): d=S.ell(P,(0,-.06,-.355),(.10,.17,.062)); return np.maximum(d,-(P[:,2]+.405))+(fbm(P,10)-.5)*.014
        fo=sdf_obj('ft'+nm,ft,(-.14,-.26,-.42),(.14,.14,-.26),.009,skin,kn); fur(fo,20000*detail,.024,hm,lambda P:np.clip((P[:,2]+.40)*60,0,1),seed=28+sx)
        P_['hp'+nm]=hp; P_['kn'+nm]=kn
    P_.update(root=R,hips=hips,chest=chest,neck=neck,head=head,jaw=jaw,eyeR=eR)
    return P_
def pose_bobo(p,name='stand'):
    d=math.radians
    z=lambda k,r:setattr(p[k],'rotation_euler',tuple(d(a) for a in r))
    base=dict(chest=(8,0,0),neck=(14,0,0),head=(-12,14,6),jaw=(12,0,0),shL=(4,14,0),elL=(-14,0,0),shR=(2,-13,0),elR=(-18,0,0),hpL=(0,3,0),hpR=(0,-3,0),knL=(3,0,0),knR=(3,0,0),haL=(0,0,0),haR=(0,0,0),hips=(0,0,0))
    extra={'stand':{}, 'stare':dict(head=(-20,-22,-4),jaw=(20,0,0),neck=(22,0,0),chest=(14,0,0),elR=(-55,0,0)),
     'door':dict(chest=(14,4,4),neck=(12,0,0),head=(-20,20,-6),jaw=(22,0,0),shL=(-46,30,0),elL=(-46,0,0),shR=(-8,-18,0),elR=(-50,0,0)),
     'lunge':dict(chest=(26,0,0),neck=(18,0,0),head=(-34,0,0),jaw=(46,0,0),shL=(-88,46,0),elL=(-46,0,0),shR=(-92,-46,0),elR=(-40,0,0),haL=(-30,0,0),haR=(-30,0,0))}[name]
    base.update(extra)
    for k,r in base.items(): z(k,r)
if __name__=='__main__':
    import time,sys; t=time.time(); s=reset(); p=build_bobo(1.0); pose_bobo(p,'door'); print('build',time.time()-t)
    area('key',(-1.6,-2.2,2.9),(0,0,1.5),.5,85,(1,.82,.62)); area('rim',(1.5,1.6,2.4),(0,0,1.4),.6,90,(.5,.68,1)); area('fill',(1.5,-2.5,.8),(0,0,1.2),1.5,5,(.6,.7,1))
    m=m_plain('bg',(.05,.055,.05),.7); box('floor',(0,0,-.05),(6,6,.1),m); box('wall',(0,2.2,1.5),(6,.1,4),m)
    camera((-.15,-3.0,1.35),(0,0,1.05),42); t=time.time(); render('out/bobo_full.png',620,860,24); print('r1',time.time()-t)
    camera((-.12,-1.25,1.72),(0.0,-.1,1.66),46); t=time.time(); render('out/bobo_face.png',720,720,24); print('r2',time.time()-t)
