from lib import *
def m_porcelain(name,face=False):
    k=N(name); b=k.bsdf(Roughness=.18,Coat_Weight=.7); b.inputs['Coat Roughness'].default_value=.08; b.inputs['Subsurface Weight'].default_value=.12; b.inputs['Subsurface Scale'].default_value=.008
    base=k.ramp(k.noise(5,8,.65,.5),[(.3,(.40,.35,.28)),(.55,(.66,.61,.53)),(.8,(.74,.70,.62))])
    vo=k.n('ShaderNodeTexVoronoi'); vo.feature='DISTANCE_TO_EDGE'; vo.inputs['Scale'].default_value=9 if face else 7
    # fissures : bord de Voronoi déformé
    nz=k.n('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=11; nz.inputs['Detail'].default_value=6; co=k.coord(); k.l(co,nz.inputs['Vector']); mv=k.n('ShaderNodeVectorMath'); mv.operation='MULTIPLY_ADD'; k.l(nz.outputs[1],mv.inputs[0]); mv.inputs[1].default_value=(.10,)*3; k.l(co,mv.inputs[2]); k.l(mv.outputs[0],vo.inputs['Vector'])
    cr=k.ramp(vo.outputs[0],[(.004,G3(1)),(.014,G3(0))]); where=k.ramp(k.noise(3.1,3,.5,0,None),[(.47,G3(0)),(.56,G3(1))]); c=k.math('MULTIPLY',cr,where)
    col=k.mix(c,base,(.012,.008,.006)); gr=k.ramp(k.noise(16,9,.75,1.),[(.52,G3(0)),(.75,G3(1))]); col=k.mix(k.math('MULTIPLY',gr,.5),col,(.10,.065,.035)); return k,col,c
def finish(k,col,c):
    k.l(col,k.b.inputs['Base Color']); k.bump(k.math('SUBTRACT',1.0,c),.8,.003); return k.m
def build_mira(detail=1.0):
    k,col,c=m_porcelain('porc'); por=finish(k,col,c)
    # visage : maquillage peint selon la position
    k,col,c=m_porcelain('face',True); tc=k.n('ShaderNodeTexCoord'); sp=k.n('ShaderNodeSeparateXYZ'); k.l(tc.outputs['Object'],sp.inputs[0]); X,Y,Z=sp.outputs[0],sp.outputs[1],sp.outputs[2]
    M=k.math; ax=M('ABSOLUTE',X); front=k.ramp(M('MULTIPLY',Y,-1.0),[(.02,G3(0)),(.05,G3(1))])
    # joues roses
    ch=M('SQRT',M('ADD',M('POWER',M('SUBTRACT',ax,.062),2.),M('POWER',M('ADD',Z,.028),2.))); col=k.mix(M('MULTIPLY',k.ramp(ch,[(.0,G3(.75)),(.036,G3(0))]),front),col,(.42,.075,.07))
    # ombre à paupières bleu nuit + coulures noires
    ey=M('SQRT',M('ADD',M('POWER',M('SUBTRACT',ax,.0465),2.),M('POWER',M('MULTIPLY',M('SUBTRACT',Z,.031),1.15),2.))); col=k.mix(M('MULTIPLY',k.ramp(ey,[(.024,G3(1)),(.040,G3(0))]),front),col,(.018,.02,.035))
    st=k.noise(1,5,.6,0,k.coord((140,1,5))); run=M('MULTIPLY',k.ramp(st,[(.52,G3(0)),(.60,G3(1))]),M('MULTIPLY',k.ramp(M('ABSOLUTE',M('SUBTRACT',ax,.046)),[(.012,G3(1)),(.026,G3(0))]),M('MULTIPLY',k.ramp(M('ADD',Z,.2),[(.085,G3(0)),(.13,G3(1))]),k.ramp(M('ADD',Z,.2),[(.225,G3(1)),(.235,G3(0))]))))
    col=k.mix(M('MULTIPLY',run,front),col,(.006,.006,.008))
    # lèvres : le long de la fente
    ln=M('ADD',Z,M('SUBTRACT',.0755,M('MULTIPLY',M('POWER',ax,2.),4.6))); lip=k.ramp(M('ABSOLUTE',ln),[(.009,G3(1)),(.0165,G3(0))]); lip=M('MULTIPLY',lip,k.ramp(ax,[(.074,G3(1)),(.088,G3(0))])); smear=k.ramp(k.noise(38,6,.7,1.),[(.40,G3(.25)),(.6,G3(1))]); col=k.mix(M('MULTIPLY',M('MULTIPLY',lip,smear),front),col,(.24,.004,.012))
    facem=finish(k,col,c)
    void=m_plain('mvoid',(.003,.002,.002),.8,bump=0); met=m_metal('mmet',(.45,.42,.38),.5); gold=m_metal('gold',(.65,.42,.14),.2)
    cloth=N('blazer'); cloth.bsdf(Roughness=.85,Sheen_Weight=.05); w1=cloth.n('ShaderNodeTexWave'); w1.inputs['Scale'].default_value=260; w1.bands_direction='DIAGONAL'; cloth.l(cloth.coord(),w1.inputs['Vector'])
    cc=cloth.ramp(cloth.noise(6,8,.7,.8),[(.35,(.035,.004,.008)),(.6,(.12,.010,.022)),(.8,(.16,.02,.035))]); cloth.l(cc,cloth.b.inputs['Base Color']); cloth.bump(cloth.math('ADD',cloth.math('MULTIPLY',w1.outputs[1],.3),cloth.noise(30,8)),.5,.003); cloth=cloth.m
    blouse=m_plain('blouse',(.42,.37,.29),.8,scale=9,bump=.5,var=.6); skirt=m_plain('skirt',(.014,.013,.016),.85,scale=9,bump=.6,Sheen_Weight=.05); shoe=m_plain('shoe',(.006,.006,.006),.2,coat=.7)
    hairm=m_hair('mhair',[(.006,.005,.005),(.014,.011,.010),(.009,.007,.007)],.32,(.004,.004,.004)); hairm.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value=.6
    R=empty('mira'); hips=empty('hips',(0,0,1.02),R); chest=empty('chest',(0,0,.14),hips)
    # buste : veste cintrée à épaulettes
    def jac(P):
        q=P.copy(); q[:,1]*=1.35
        d=S.cap(q,(0,0,.0),(0,0,.20),.118,.150); d=smin(d,S.ell(q,(0,0,.30),(.165,.14,.12)),.08); d=smin(d,S.ell(q,(0,.0,-.10),(.165,.16,.10)),.09)
        for sx in (-1,1): d=smin(d,S.ell(P,(sx*.165,.0,.395),(.085,.070,.040),(0,sx*.12,0)),.05); d=smin(d,S.ell(P,(sx*.065,-.085,.235),(.062,.055,.062)),.045)
        fold=np.sin(P[:,2]*95+np.abs(P[:,0])*50+fbm(P,8)*9)*.0032*np.clip(1-np.abs(P[:,2]-.05)/.15,0,1)
        d=d+fold+(fbm(P,14)-.5)*.010
        v=np.maximum(np.abs(P[:,0])-np.clip((P[:,2]-.13)*.36,0,.12),-(P[:,2]-.13)); v=np.maximum(v,P[:,1]+.02); d=smax(d,-v,.004)     # encolure en V
        return np.maximum(np.maximum(d,-(P[:,2]+.165)),-(d+.014)) if False else np.maximum(d,-(P[:,2]+.165))
    sdf_obj('jacket',jac,(-.29,-.2,-.19),(.29,.19,.48),.0062,cloth,chest)
    sdf_obj('blouse',lambda P:S.cap(P*np.array([1,1.35,1],np.float32),(0,0,.12),(0,0,.33),.118,.128)+np.sin(P[:,0]*150)*.0016,(-.16,-.16,.0),(.16,.16,.47),.006,blouse,chest)
    for sx in (-1,1):  # revers
        me=bpy.data.meshes.new('lap'); v=[(sx*.012,-.128,.13),(sx*.045,-.140,.20),(sx*.115,-.118,.33),(sx*.135,-.088,.385),(sx*.080,-.075,.43),(sx*.050,-.108,.33),(sx*.028,-.128,.22)]
        me.from_pydata(v,[],[(0,1,6),(1,2,5,6),(2,3,4,5)]); o=bpy.data.objects.new('lap',me); me.materials.append(cloth); link(o,chest); so=o.modifiers.new('s','SOLIDIFY'); so.thickness=.008; su=o.modifiers.new('u','SUBSURF'); su.levels=su.render_levels=2; me.shade_smooth()
    for z in (.105,.045,-.015): sphere('btn',(.0,-.103 if z<.05 else -.113,z),.0105,gold,chest,20,(1,.45,1))
    box('badge',(.088,-.137,.285),(.055,.004,.022),m_plain('bdg',(.35,.33,.28),.4),chest,.002,(.25,0,.35))
    sdf_obj('skirt',lambda P:np.maximum(S.cap(P*np.array([1,1.2,1],np.float32),(0,0,.02),(0,0,-.36),.158,.128)+np.sin(np.arctan2(P[:,0],P[:,1])*13+P[:,2]*6)*.004+(fbm(P,9)-.5)*.014,np.abs(P[:,2]+.19)-.235),(-.2,-.18,-.45),(.2,.18,.07),.0075,skirt,hips)
    for sx,nm in ((-1,'L'),(1,'R')):   # jambes de mannequin
        hp=empty('hp'+nm,(sx*.072,0,-.38),hips); cyl('leg',(0,0,.05),(0,0,-.10),.052,por,hp,.043,32); sphere('kn',(0,0,-.125),.043,por,hp,32); torus('kr',(0,0,-.125),.0415,.003,met,hp,(0,PI/2,0))
        sdf_obj('calf',lambda P:smin(S.cap(P,(0,0,-.16),(0,.004,-.54),.043,.024),S.ell(P,(0,.014,-.25),(.045,.047,.10)),.03),(-.07,-.07,-.6),(.07,.08,-.1),.0055,por,hp)
        sdf_obj('foot',lambda P:smin(S.cap(P,(0,.0,-.56),(0,-.075,-.612),.026,.022),S.ell(P,(0,-.10,-.618),(.034,.055,.020)),.02),(-.05,-.17,-.65),(.05,.05,-.52),.0045,shoe if nm=='L' else por,hp)
        if nm=='L': cyl('heel',(0,.018,-.57),(0,.022,-.638),.012,shoe,hp,.006)
    # cou segmenté, beaucoup trop long
    neck=empty('neck',(0,.01,.40),chest); segs=[]; par=neck
    for i in range(6):
        g=empty(f'nk{i}',(0,0,.046 if i else 0),par); segs.append(g); par=g
        sdf_obj('nks',lambda P:smax(S.cap(P,(0,0,.0),(0,0,.032),.040-.0012*i),np.abs(P[:,2]-.016)-.0195,.006),(-.06,-.06,-.03),(.06,.06,.07),.004,por,g); cyl('nkj',(0,0,-.012),(0,0,.045),.021,met,g)
    head=empty('head',(0,0,.050),par)
    EY=[(-.0465,-.094,.133),(.0465,-.094,.133)]; hz=.102
    def shell(P):   # P relatif au centre du visage
        d=S.ell(P,(0,.005,.022),(.103,.118,.128)); d=smin(d,S.ell(P,(0,-.030,-.070),(.066,.070,.058)),.045)
        for sx in (-1,1): d=smin(d,S.ell(P,(sx*.050,-.070,-.022),(.032,.028,.030)),.028)
        d=smin(d,S.ell(P,(0,-.088,-.103),(.022,.018,.016)),.022)
        d=smin(d,S.cap(P,(0,-.108,.038),(0,-.131,-.010),.009,.0125),.016); d=smin(d,S.ell(P,(0,-.124,-.016),(.018,.012,.010)),.010)
        for sx in (-1,1): d=smax(d,-S.ell(P,(sx*.0465,-.118,.031),(.0265,.045,.0235)),.007)
        d=smin(d,S.ell(P,(0,-.100,-.062),(.036,.016,.0085)),.010); d=smin(d,S.ell(P,(0,-.098,-.086),(.028,.016,.0095)),.010)
        return d
    cut=lambda P:P[:,2]+.0755-4.6*P[:,0]**2             # courbe du sourire
    miss=lambda P:S.ell(P,(.064,-.066,.090),(.042,.075,.036))+(vnoise(P,38)-.5)*.030
    up=lambda P:np.maximum(np.maximum(np.maximum(shell(P),-(cut(P)-.0012)),-miss(P)),-(shell(P)+.0085))
    def lo(P): return np.maximum(np.maximum(shell(P),cut(P)+.0012),-(shell(P)+.0085))
    A,B=(-.13,-.16,-.15),(.13,.15,.17)
    sdf_obj('mface',up,A,B,.0030,facem,head,(0,0,hz),1)
    jaw=empty('jaw',(0,.02,hz-.045),head); sdf_obj('mjaw',lo,A,B,.0030,facem,jaw,(0,-.02,.045),1)
    sphere('inner',(0,.012,hz+.015),.088,void,head,32,(1,1,1.15)); sphere('inner2',(0,-.02,-.018),.052,void,jaw,24)
    # dents minuscules, trop nombreuses
    tm=m_plain('mt',(.50,.42,.28),.25,scale=60,coat=.6,var=.6,bump=.1); r=random.Random(3)
    for row in (0,1):
        for side,par_,z0,sg in ((0,head,hz-.074,-1),(1,jaw,-.031,1)):
            n=26
            for i in range(n):
                a=-1.12+2.24*(i+.5)/n; x=math.sin(a)*(.074-.010*row); y=-math.cos(a)*(.090-.014*row)-.002; zz=z0+4.6*x*x; L=.0125*(1+r.uniform(-.25,.35))
                o=box('mt',(x,y,zz+sg*(-.0005+L*.4)),(.0052,.0036,L),tm,par_,.0014,(r.uniform(-.15,.15),r.uniform(-.12,.12),a),1)
    # yeux de poupée
    k=N('meye'); b=k.bsdf(Roughness=.04,Coat_Weight=1.); tc=k.n('ShaderNodeTexCoord'); sp=k.n('ShaderNodeSeparateXYZ'); k.l(tc.outputs['Object'],sp.inputs[0]); q=k.math('MULTIPLY',k.math('SQRT',k.math('ADD',k.math('POWER',sp.outputs[0],2.),k.math('POWER',sp.outputs[2],2.))),40.)
    k.l(k.ramp(q,[(0,(0,0,0)),(.10,(0,0,0)),(.12,(.55,.60,.62)),(.38,(.30,.36,.40)),(.44,(.004,.004,.004)),(.48,(.40,.36,.30)),(1,(.42,.34,.26))]),b.inputs['Base Color']); eyem=k.m; pg=m_emit('pg',(.85,.95,1),9)
    eyes=[]
    for i,c_ in enumerate(EY):
        e=empty('meye'+'LR'[i],(c_[0],c_[1]+.012,hz+.031),head); sphere('me',(0,0,0),.0225,eyem,e,40); sphere('mg',(0,-.0222,0),.0014,pg,e,10); eyes.append(e)
        for j in range(9):
            a=-1.15+2.3*j/8; x=math.sin(a)*.026; z=math.cos(a)*.021+.031; tube('lash',[(c_[0]+x*.95,-.103,hz+z-.001),(c_[0]+x*1.18,-.119,hz+z+.004),(c_[0]+x*1.4,-.127,hz+z+.013)],.0009,shoe,head,taper=lambda t:1-.8*t,res=1)
    P_={'root':R,'hips':hips,'chest':chest,'neck':neck,'head':head,'jaw':jaw,'eyes':eyes,'segs':segs,'hz':hz,'hairm':hairm}
    # bras : manches puis avant-bras de porcelaine, doigts interminables
    for sx,nm in ((-1,'L'),(1,'R')):
        sh=empty('sh'+nm,(sx*.20,0,.375),chest)
        sdf_obj('slv',lambda P:S.cap(P,(0,0,.0),(0,0,-.30),.057,.046)+np.sin(P[:,2]*80+P[:,0]*60+fbm(P,9)*8)*.0030+(fbm(P,16)-.5)*.010,(-.09,-.09,-.37),(.09,.09,.08),.0055,cloth,sh)
        el=empty('el'+nm,(0,0,-.34),sh); sphere('elb',(0,0,0),.037,por,el,32); torus('elr',(0,0,0),.036,.0028,met,el,(0,PI/2,0))
        sdf_obj('mfa',lambda P:smin(S.cap(P,(0,0,-.03),(0,0,-.36),.032,.0205),S.ell(P,(0,0,-.10),(.036,.034,.08)),.02),(-.06,-.06,-.41),(.06,.06,.03),.0045,por,el)
        ha=empty('ha'+nm,(0,0,-.385),el); sphere('wr',(0,0,0),.0215,por,ha,24)
        sdf_obj('mpalm',lambda P:smin(S.ell(P,(0,0,-.052),(.036,.0155,.046)),S.ell(P,(sx*-.024,-.008,-.038),(.016,.014,.028)),.015),(-.06,-.04,-.12),(.06,.04,.02),.0035,por,ha)
        fing=[]
        for i in range(5):
            th=i==4; x=(-.027+i*.018) if not th else sx*-.034; b0=(x,-.002,-.090 if not th else -.045); g=empty('f',b0,ha,(0,(-.10+i*.066)*-1 if not th else sx*.75,0)); chain=[g]
            for s_,L in enumerate((.072,.060,.052) if not th else (.050,.045,.034)):
                r1=.0088-.0016*s_; cyl('ph',(0,0,-.003),(0,0,-L+.003),r1,por,chain[-1],r1*.82,16); sphere('kj',(0,0,0),r1*1.12,por,chain[-1],14); torus('kjr',(0,0,0),r1*1.1,.0009,met,chain[-1],(0,PI/2,0),seg=16)
                nx=empty('fj',(0,0,-L),chain[-1]); chain.append(nx)
            tube('nail',[(0,-.001,.004),(0,-.004,-.012),(0,-.009,-.028)],.0052,m_plain('nailm',(.10,.003,.008),.15,coat=1.),chain[-1],taper=lambda t:1-.85*t,res=2); fing.append(chain)
        P_['sh'+nm]=sh; P_['el'+nm]=el; P_['ha'+nm]=ha; P_['f'+nm]=fing
    return P_
def mira_hair(p,detail=1.0,seed=8,wind=(0,0,0)):
    """Cheveux calculés après la pose : ils tombent selon la gravité et glissent sur le crâne."""
    if p.get('hair'): bpy.data.objects.remove(p['hair'],do_unlink=True)
    bpy.context.view_layer.update(); head=p['head']; hz=p['hz']; M=np.array(head.matrix_world.to_3x3()); gl=M.T@np.array([wind[0],wind[1],-1.0]); gl/=np.linalg.norm(gl)
    rs=np.random.RandomState(seed); n=int(17000*detail); th=rs.uniform(-PI,PI,n); ph=np.arccos(rs.uniform(-.25,1,n)); d0=np.stack([np.sin(ph)*np.sin(th),-np.sin(ph)*np.cos(th),np.cos(ph)],1)
    keep=~((d0[:,1]<-.30)&(d0[:,2]<.62)); d0=d0[keep]; n=len(d0); E=np.array([.108,.124,.134]); C=np.array([0,.006,hz+.022]); pos=d0*E+C
    grp=(np.floor(np.arctan2(d0[:,0],-d0[:,1])*7+rs.randn(n)*.35)).astype(int); gr=np.random.RandomState(3).randn(200,3)[grp%200]
    L=rs.uniform(.42,.70,n)+gr[:,0]*.05; K=22; pts=np.empty((n,K,3),np.float32); side=np.where(d0[:,0]>-.12,1.0,-1.0); lock=(rs.rand(n)<.028)&(d0[:,1]<.1)&(d0[:,2]>.4)&(d0[:,0]<.1)
    vel=np.stack([side*.9,np.where(d0[:,1]<0,.10,.35),np.zeros(n)],1)*np.clip(d0[:,2],0,1)[:,None]
    vel[lock]=np.array([-.30,-.9,0])
    for i in range(K):
        pts[:,i]=pos; t=i/(K-1); st=(L/(K-1))[:,None]
        d=gl[None]*(.55+t)+vel*(1-t)**3*1.4+gr*.10+rs.randn(n,3)*.05; d/=np.linalg.norm(d,axis=1)[:,None]; pos=pos+d*st
        q=(pos-C)/(E*1.05); r=np.linalg.norm(q,axis=1); ins=r<1; q[ins]=q[ins]/r[ins][:,None]*(1+.03*rs.rand(ins.sum()))[:,None]; pos=np.where(ins[:,None],q*E*1.05+C,pos)
        fr=(pos[:,1]<-.035)&(np.abs(pos[:,0])<.100)&(pos[:,2]<hz+.085)&(pos[:,2]>hz-.17)&~lock; pos[fr,0]=np.where(side[fr]>0,1,-1)*(.100+.02*rs.rand(fr.sum())); 
        nk=(np.hypot(pos[:,0],pos[:,1])<.055)&(pos[:,2]<hz-.10); sc=.055/np.maximum(np.hypot(pos[nk,0],pos[nk,1]),1e-3); pos[nk,0]*=sc; pos[nk,1]*=sc
    # adoucir
    for _ in range(3): pts[:,1:-1]=(pts[:,:-2]+2*pts[:,1:-1]+pts[:,2:])/4
    hc=bpy.data.hair_curves.new('mhair'); hc.add_curves([K]*n); hc.attributes['position'].data.foreach_set('vector',pts.reshape(-1).astype(np.float32)); ra=hc.attributes.get('radius') or hc.attributes.new('radius','FLOAT','POINT'); ra.data.foreach_set('value',np.tile(np.linspace(.0007,.0003,K),n).astype(np.float32)); hc.materials.append(p['hairm']); p['hair']=link(bpy.data.objects.new('mhair',hc),head)
def pose_mira(p,name='stand'):
    d=math.radians; z=lambda k,r:setattr(p[k],'rotation_euler',tuple(d(a) for a in r))
    base=dict(hips=(0,0,0),chest=(4,2,0),neck=(6,0,0),head=(0,16,0),jaw=(3,0,0),shL=(2,9,0),elL=(-10,0,0),haL=(0,0,0),shR=(4,-9,0),elR=(-14,0,0),haR=(0,0,0)); curl=8; sg=(0,2.0,0); eye=(0,0)
    ex={'stand':({},8,(0,2,0),(0,0)),
      'stare':(dict(chest=(8,-4,0),head=(-6,24,0),jaw=(7,0,0),shR=(-40,-20,0),elR=(-88,0,0),haR=(-14,0,0)),14,(2,4,0),(0,0)),
      'door':(dict(chest=(12,4,-4),neck=(4,4,0),head=(-8,14,4),jaw=(9,0,0),shL=(-62,34,0),elL=(-52,0,0),haL=(-20,0,0),shR=(-70,-16,0),elR=(-40,0,0),haR=(-34,0,0)),20,(1,3,0),(0,0)),
      'lunge':(dict(chest=(22,0,0),neck=(10,0,0),head=(-26,-14,0),jaw=(38,0,0),shL=(-92,46,0),elL=(-46,0,0),haL=(-20,0,0),shR=(-90,-44,0),elR=(-42,0,0),haR=(-20,0,0)),24,(3,-3,0),(0,0)),
      'mirror':(dict(chest=(2,0,0),head=(6,-10,0),shL=(4,12,0),shR=(-60,-10,0),elR=(-100,0,0)),18,(1,-2,0),(0,0))}[name]
    base.update(ex[0])
    for k_,r in base.items(): z(k_,r)
    for g in p['segs']: g.rotation_euler=tuple(d(a) for a in ex[2])
    for s_ in 'LR':
        for i,ch in enumerate(p['f'+s_]):
            for j,g in enumerate(ch[:-1]): g.rotation_euler=(d(-ex[1]*(1+.15*i)*(1 if j else .6)),g.rotation_euler[1],g.rotation_euler[2])
    mira_hair(p)
if __name__=='__main__':
    import time; t=time.time(); s=reset(); p=build_mira(); pose_mira(p,'door'); print('build',time.time()-t)
    area('key',(-1.4,-2.2,2.9),(0,0,1.7),.4,70,(1,.86,.70)); area('rim',(1.5,1.4,2.6),(0,0,1.6),.6,90,(.5,.68,1)); area('fill',(1.5,-2.5,.8),(0,0,1.4),1.5,4,(.6,.7,1))
    m=m_plain('bg',(.05,.055,.05),.7); box('floor',(0,0,-.05),(6,6,.1),m); box('wall',(0,2.2,1.5),(6,.1,4),m)
    camera((-.2,-3.6,1.5),(0,0,1.12),42); render('out/mira_full.png',560,860,24)
    hw=p['head'].matrix_world@Vector((0,-.05,.10)); camera((hw.x-.1,hw.y-1.0,hw.z-.02),hw,62); render('out/mira_face.png',720,720,24)
