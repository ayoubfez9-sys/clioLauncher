from lib import *
import os
def build_face(expr='smile'):
    """Tête humaine lisse et fausse (affichée par le téléviseur d'Audimat)."""
    k=N('hskin'); b=k.bsdf(Roughness=.42); b.inputs['Subsurface Weight'].default_value=.35; b.inputs['Subsurface Scale'].default_value=.012; tc=k.n('ShaderNodeTexCoord'); sp=k.n('ShaderNodeSeparateXYZ'); k.l(tc.outputs['Object'],sp.inputs[0]); M=k.math; ax=M('ABSOLUTE',sp.outputs[0]); Z=sp.outputs[2]
    col=k.ramp(k.noise(9,8,.65),[(.3,(.40,.27,.20)),(.7,(.62,.47,.38))]); ey=M('SQRT',M('ADD',M('POWER',M('SUBTRACT',ax,.040),2.),M('POWER',M('SUBTRACT',Z,.030),2.))); col=k.mix(k.ramp(ey,[(.020,G3(.92)),(.050,G3(0))]),col,(.055,.018,.022)); k.l(col,b.inputs['Base Color']); k.bump(k.math('ADD',k.noise(90,5),k.noise(24,6)),.25,.002); skin=k.m
    void=m_plain('hv',(.002,.001,.001),.9,bump=0); gum=m_plain('hg',(.22,.03,.03),.2,coat=.8,scale=30); th=m_plain('ht',(.62,.55,.40),.15,scale=30,coat=.9,var=.35,bump=0)
    R=empty('hface'); scream=expr=='scream'; mo=.052 if scream else .0
    cv=lambda P,z0,c:P[:,2]-z0-c*P[:,0]**2
    def f(P):
        d=S.ell(P,(0,.01,.03),(.082,.105,.115)); d=smin(d,S.ell(P,(0,-.030,-.055-mo*.8),(.060,.066,.060+mo*.5)),.05)
        for sx in (-1,1):
            d=smin(d,S.ell(P,(sx*.050,-.062,-.008),(.028,.028,.026)),.03); d=smin(d,S.ell(P,(sx*.036,-.088,.057),(.034,.016,.010),(0,sx*(.25 if not scream else -.35),0)),.018); d=smin(d,S.ell(P,(sx*.088,.012,.012),(.010,.022,.032)),.012)
        d=smin(d,S.cap(P,(0,-.094,.045),(0,-.118,.000),.009,.0125),.016); 
        for sx in (-1,1): d=smin(d,S.ell(P,(sx*.0125,-.106,-.003),(.0085,.0095,.0075)),.009); d=smax(d,-S.ell(P,(sx*.007,-.119,-.010),(.0036,.010,.0036)),.003); d=smax(d,-S.ell(P,(sx*.040,-.104,.030),(.0230,.040,.0190 if not scream else .0235)),.007)
        if scream: m=S.ell(P,(0,-.09,-.074-mo*.55),(.046,.07,.034+mo*.80)); d=smin(d,S.tor(P*np.array([1,1,.62],np.float32),(0,-.083,(-.070-mo*.6)*.62),.043,.009,(PI/2,0,0)),.012)
        else:
            zc=cv(P,-.066,7.2); m=np.maximum(np.maximum(np.abs(zc)-.0135*np.clip(1-(np.abs(P[:,0])/.070)**2.5,0,1),np.abs(P[:,0])-.068),P[:,1]+.02)
            lip=np.maximum(np.abs(np.abs(zc)-.0165*np.clip(1.05-(np.abs(P[:,0])/.072)**2.5,0,1))-.0045,np.abs(P[:,0])-.07); d=smin(d,np.maximum(lip,d-.006),.006)
        f.m=m; f.d=d
        return smax(d,-m,.004)
    sdf_obj('hf',f,(-.12,-.15,-.20),(.12,.14,.17),.0026,skin,R,smooth=1); sphere('hin',(0,.012,-.0),.074,void,R,32,(1,1,1.25))
    def vd(P): f(P); return np.maximum(f.m-.0022,f.d+.0045)
    sdf_obj('hvoid',vd,(-.12,-.15,-.20),(.12,.14,.17),.0026,void,R,smooth=1)
    if scream:
        for sx in (-1,1): sphere('hsk',(sx*.040,-.071,.030),.0245,void,R,32); sphere('hpt',(sx*.040,-.0965,.031),.0022,m_emit('hpe',(1,.95,.9),14),R,12)

    k=N('he'); b=k.bsdf(Roughness=.05,Coat_Weight=1.); tc=k.n('ShaderNodeTexCoord'); sp=k.n('ShaderNodeSeparateXYZ'); k.l(tc.outputs['Object'],sp.inputs[0]); q=k.math('MULTIPLY',k.math('SQRT',k.math('ADD',k.math('POWER',sp.outputs[0],2.),k.math('POWER',sp.outputs[2],2.))),40.); ve=k.ramp(k.noise(170,6,.7,2.5),[(.42,(.55,.05,.03)),(.50,(.74,.66,.56))])
    ir=k.ramp(q,[(0,(0,0,0)),(.055,(0,0,0)),(.075,(.42,.50,.52)),(.24,(.16,.22,.24)),(.27,(.01,.01,.01))]); k.l(k.mix(k.ramp(q,[(.27,G3(0)),(.30,G3(1))]),ir,ve),b.inputs['Base Color'])
    for sx in (-1,1): sphere('hey',(sx*.040,-.070,.030),.0235,k.m,R,48)
    r=random.Random(2)
    if scream:
        for row,zz,sg in ((0,-.050,-1),(1,-.070-mo*1.75,1)):
            for i in range(16):
                a=-1.05+2.1*(i+.5)/16; x=math.sin(a)*.036; box('ht',(x,-.060-math.cos(a)*.022,zz+sg*.006+(.0 if row==0 else 7*x*x)),(.0050,.006,.017*(1+r.uniform(-.2,.3))),th,R,.0016,(0,0,a),2)
    else:
        for i in range(24):
            x=-.0655+.131*(i+.5)/24; y=-.092+7.0*x*x; z=-.066+7.2*x*x
            for sg in (-1,1): box('ht',(x,y,z+sg*.0070),(.0052,.006,.0135*(1-.35*(abs(x)/.066)**2)),th,R,.0016,(0,r.uniform(-.08,.08)-x*8*0,x*12),2)
    return R
def m_screen(img,strength=2.2):
    k=N('screen'); im=k.n('ShaderNodeTexImage'); im.image=bpy.data.images.load(os.path.abspath(img)); im.extension='EXTEND'; k.l(k.coord(1,False),im.inputs[0]); e=k.n('ShaderNodeEmission'); e.inputs[1].default_value=strength; k.l(im.outputs[0],e.inputs[0]); g=k.n('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value=.06; g.inputs[0].default_value=(.06,.06,.06,1); a=k.n('ShaderNodeAddShader'); k.l(e.outputs[0],a.inputs[0]); k.l(g.outputs[0],a.inputs[1]); k.l(a.outputs[0],k.out.inputs[0]); return k.m
def screen_mesh(name,w,h,bulge,mat,parent,loc,nx=24,ny=18,round_=.22):
    """dalle cathodique bombée avec UV, coins arrondis"""
    me=bpy.data.meshes.new(name); V=[];F=[];UV=[]
    for j in range(ny+1):
        for i in range(nx+1):
            u=i/nx*2-1; v=j/ny*2-1; cu=u*math.sqrt(1-round_*v*v*.5); cv=v*math.sqrt(1-round_*u*u*.5); V.append((cu*w/2,-bulge*(1-.5*(u*u+v*v)),cv*h/2)); UV.append((i/nx,j/ny))
    for j in range(ny):
        for i in range(nx): a=j*(nx+1)+i; F.append((a,a+1,a+nx+2,a+nx+1))
    me.from_pydata(V,[],F); ul=me.uv_layers.new(); 
    for p in me.polygons:
        for li in p.loop_indices: ul.data[li].uv=UV[me.loops[li].vertex_index]
    me.materials.append(mat); me.shade_smooth(); o=bpy.data.objects.new(name,me); o.location=loc; return link(o,parent)
def tv(parent,img,mats,w=.46,h=.38,dp=.36,strength=2.2,knobs=True):
    """vieux téléviseur ; centre en (0,0,0), écran vers -Y"""
    plastic,dark,met=mats
    def cab(P):
        d=S.box(P,(0,0,0),(w/2,dp*.30,h/2),.022); d=smin(d,S.box(P,(0,dp*.36,-.01),(w*.34,dp*.30,h*.34),.05),.05); sx=-.045 if knobs else 0; sw=w*.36 if knobs else w*.42
        d=smax(d,-S.box(P,(sx,-dp*.32,0),(sw,.045,h*.405),.045),.010); d=smax(d,-S.box(P,(sx,-dp*.30,0),(sw-.014,.075,h*.405-.014),.04),.006); return d
    sdf_obj('cab',cab,(-w*.56,-dp*.40,-h*.58),(w*.56,dp*.75,h*.58),.0052,plastic,parent,smooth=1); sx=-.045 if knobs else 0; sw=w*.36 if knobs else w*.42
    sc=screen_mesh('scr',(sw-.010)*2,(h*.405-.010)*2,.022,m_screen(img,strength),parent,(sx,-dp*.30+.030,0))
    if knobs:
        for z in (.10,.03): cyl('knob',(w*.40,-dp*.28,z),(w*.40,-dp*.37,z),.021,dark,parent,.018,bevel=.003); box('kn2',(w*.40,-dp*.375,z),(.006,.008,.032),met,parent,.001,(0,.5+z*7,0))
        for i in range(7): box('gr',(w*.40,-dp*.303,-.045-i*.014),(.052,.006,.006),dark,parent,.001)
    for i in range(6): box('vent',(-.10+.04*i,dp*.05,h*.5+.001),(.026,.09,.003),dark,parent,.001)
    return sc
def build_audi(img='tex/smile.png',detail=1.0,strength=2.2):
    met=m_metal('amet',(.5,.5,.48),.4); dark=m_plain('adark',(.010,.010,.010),.35,coat=.3)
    k=N('plast'); k.bsdf(Roughness=.4); g=k.ramp(k.noise(7,9,.7,.7),[(.38,G3(0)),(.62,G3(1))]); k.l(k.mix(g,(.30,.255,.17),(.085,.058,.030)),k.b.inputs['Base Color']); k.bump(k.noise(160,3),.12,.001); plastic=k.m
    def suitm(name,c1,c2,stripe):
        k=N(name); k.bsdf(Roughness=.8); w=k.n('ShaderNodeTexWave'); w.inputs['Scale'].default_value=11; w.bands_direction='X'; k.l(k.coord(),w.inputs['Vector']); st=k.ramp(w.outputs[1],[(.965,G3(0)),(.985,G3(1))]); base=k.ramp(k.noise(6,8,.7,.6),[(.35,c1),(.65,c2)]); k.l(k.mix(k.math('MULTIPLY',st,.35),base,stripe),k.b.inputs['Base Color']); wv=k.noise(420,2); k.bump(k.math('ADD',wv,k.noise(26,7)),.45,.003); return k.m
    suit=suitm('suit',(.006,.007,.011),(.026,.030,.044),(.20,.20,.22)); shirt=m_plain('shirt',(.48,.44,.36),.8,scale=8,bump=.5,var=.55); tie=m_plain('tie',(.20,.008,.010),.55,scale=14,bump=.4,var=.6); glove=m_plain('glove',(.52,.49,.42),.85,scale=9,bump=.7,var=.6); shoe=m_plain('ashoe',(.006,.005,.005),.18,coat=.8)
    W=[m_plain('ac%d'%i,c,.35,scale=5,bump=0) for i,c in enumerate([(.30,.015,.012),(.015,.04,.20),(.36,.25,.015),(.010,.010,.010)])]; rs=random.Random(6)
    R=empty('audi'); hips=empty('hips',(0,0,1.0),R); chest=empty('chest',(0,0,.12),hips); fold=lambda P,a,b:np.sin(P[:,2]*a+fbm(P,7)*11+P[:,0]*b)*.0040
    def jac(P):
        q=P.copy(); q[:,1]*=1.4; d=S.cap(q,(0,0,-.12),(0,0,.18),.175,.190); d=smin(d,S.ell(q,(0,0,.32),(.215,.19,.13)),.09)
        for sx in (-1,1): d=smin(d,S.ell(P,(sx*.205,.0,.385),(.080,.085,.050),(0,sx*.15,0)),.05)
        d=d+fold(P,60,25)*np.clip(1.2-np.abs(P[:,2]-.02)/.2,0,1)+(fbm(P,12)-.5)*.014; v=np.maximum(np.abs(P[:,0])-np.clip((P[:,2]-.06)*.33,0,.12),-(P[:,2]-.06)); d=smax(d,-np.maximum(v,P[:,1]+.02),.005)
        gap=np.maximum(np.abs(P[:,0]-.006-(-.02-P[:,2])*.18*(P[:,2]<0))-.004,np.maximum(P[:,2]-.06,P[:,1])); return np.maximum(smax(d,-gap,.004),-(P[:,2]+.285+.012*np.sin(P[:,0]*12)))
    sdf_obj('ajac',jac,(-.33,-.22,-.32),(.33,.22,.49),.0068,suit,chest); sdf_obj('ashirt',lambda P:S.cap(P*np.array([1,1.4,1],np.float32),(0,0,.0),(0,0,.33),.165,.150)+np.sin(P[:,2]*70+P[:,0]*30)*.002,(-.2,-.16,-.1),(.2,.16,.49),.0075,shirt,chest)
    for sx in (-1,1):
        me=bpy.data.meshes.new('lap'); v=[(sx*.010,-.142,.045),(sx*.060,-.156,.16),(sx*.140,-.140,.29),(sx*.115,-.142,.315),(sx*.150,-.112,.365),(sx*.085,-.085,.445),(sx*.055,-.120,.33),(sx*.026,-.142,.17)]; me.from_pydata(v,[],[(0,1,7),(1,2,3,6,7),(3,4,5,6)]); me.materials.append(suit); o=link(bpy.data.objects.new('lap',me),chest); so=o.modifiers.new('s','SOLIDIFY'); so.thickness=.010; su=o.modifiers.new('u','SUBSURF'); su.levels=su.render_levels=2; me.shade_smooth()
        me=bpy.data.meshes.new('col'); v=[(sx*.006,-.105,.415),(sx*.050,-.128,.345),(sx*.085,-.095,.425),(sx*.060,-.050,.465)]; me.from_pydata(v,[],[(0,1,2,3)]); me.materials.append(shirt); o=link(bpy.data.objects.new('col',me),chest); so=o.modifiers.new('s','SOLIDIFY'); so.thickness=.006; su=o.modifiers.new('u','SUBSURF'); su.levels=su.render_levels=2; su.subdivision_type='SIMPLE'; me.shade_smooth()
    sdf_obj('atie',lambda P:np.minimum(S.box(P,(0,0,0),(.022,.014,.024),.008),np.maximum(S.box(P,(0,.002,-.19),(.050,.007,.175),.004),np.abs(P[:,0])-.016-np.clip(-P[:,2],0,1)*.095)),(-.06,-.03,-.4),(.06,.03,.04),.0045,tie,chest,(.004,-.130,.385))
    for z in (-.02,-.11): sphere('abt',(.018,-.140,z),.012,dark,chest,20,(1,.45,1))
    box('poc',(-.105,-.150,.225),(.060,.010,.016),tie,chest,.002,(.18,0,-.2))
    for i in range(7): torus('anr',(0,0,.44+i*.020),.040-.002*(i%2),.0065,dark if i%2 else met,chest)
    neck=empty('neck',(0,.0,.46),chest); 
    for i in range(16):
        a=rs.uniform(0,6.28); r0=rs.uniform(.03,.06); tube('aw',[(math.cos(a)*r0,math.sin(a)*r0,-.04),(math.cos(a+.6)*(r0+.05),math.sin(a+.6)*(r0+.04),.05),(math.cos(a+1)*.05,math.sin(a+1)*.05,.17)],rs.choice([.0035,.005,.0065]),rs.choice(W),neck,res=2)
    head=empty('head',(0,-.01,.32),neck); cyl('apost',(0,0,-.34),(0,.02,-.17),.022,met,head); scr=tv(head,img,(plastic,dark,met),.50,.42,.38,strength)
    for sx,L in ((-1,.36),(1,.42)): cyl('ant',(sx*.03,.05,.20),(sx*(.03+L*.55),.05,.20+L*.83),.0035,met,head,.0022,12); sphere('antb',(sx*(.03+L*.55),.05,.20+L*.83),.008,met,head,12)
    sphere('antbase',(0,.05,.205),.045,dark,head,24,(1,1,.45))
    P_=dict(root=R,hips=hips,chest=chest,neck=neck,head=head,scr=scr)
    for sx,nm in ((-1,'L'),(1,'R')):
        sh=empty('sh'+nm,(sx*.245,0,.375),chest); el=empty('el'+nm,(0,0,-.315),sh)
        sdf_obj('asl',lambda P:S.cap(P,(0,0,.0),(0,0,-.32),.073,.061)+fold(P,48,30)*1.3+(fbm(P,13,sx*2.)-.5)*.014,(-.11,-.11,-.41),(.11,.11,.10),.0068,suit,sh); sdf_obj('afa',lambda P:np.maximum(S.cap(P,(0,0,.0),(0,0,-.29),.062,.052)+fold(P,55,40)*1.2+(fbm(P,13,sx*4.)-.5)*.013,-(P[:,2]+.275)),(-.09,-.09,-.30),(.09,.09,.09),.0065,suit,el)
        cyl('cuff',(0,0,-.25),(0,0,-.298),.044,shirt,el,.046,28,.003); cyl('awr',(0,0,-.28),(0,0,-.33),.014,met,el); ha=empty('ha'+nm,(0,0,-.325),el)
        def hnd(P):
            d=S.ell(P,(0,0,-.045),(.046,.026,.050)); d=smin(d,S.cap(P,(0,0,.02),(0,0,-.02),.034,.036),.02)
            for i in range(4): x=-.034+i*.0225; j1=np.array([x*1.12,-.012,-.135]); d=smin(d,S.cap(P,(x,0,-.075),j1,.0128,.0118),.010); d=smin(d,S.cap(P,j1,(x*1.18,-.050,-.178-.010*(i in(1,2))),.0118,.0102),.006)
            j1=np.array([sx*-.066,-.022,-.075]); d=smin(d,S.cap(P,(sx*-.030,-.005,-.030),j1,.0145,.0128),.012); d=smin(d,S.cap(P,j1,(sx*-.076,-.048,-.112),.0128,.0108),.006); return d+np.sin(P[:,2]*160+fbm(P,20)*9)*.0009+(fbm(P,26)-.5)*.004
        sdf_obj('ahd',hnd,(-.10,-.08,-.21),(.10,.05,.06),.0038,glove,ha)
        P_.update({'sh'+nm:sh,'el'+nm:el,'ha'+nm:ha}); hp=empty('hp'+nm,(sx*.095,0,-.14),hips)
        sdf_obj('atr',lambda P:np.maximum(S.cap(P,(0,0,.06),(0,0,-.84),.104,.066)+fold(P,34,30)*1.6+(fbm(P,9,sx*5.)-.5)*.016,-(P[:,2]+.80)),(-.15,-.15,-.84),(.15,.15,.17),.009,suit,hp); sdf_obj('ash',lambda P:np.maximum(smin(S.ell(P,(0,-.055,-.835),(.048,.125,.036)),S.ell(P,(0,.02,-.810),(.044,.055,.052)),.03),-(P[:,2]+.860)),(-.07,-.2,-.87),(.07,.09,-.74),.0055,shoe,hp); P_['hp'+nm]=hp
    # micro tenu dans la main droite
    ha=P_['haR']; cyl('mic',(0,-.036,-.105),(-.10,-.050,-.095),.0135,dark,ha,.017,24,.002); sphere('micb',(-.125,-.0525,-.092),.030,m_metal('grille',(.5,.5,.5),.2,.3),ha,32); torus('micr',(-.103,-.050,-.095),.0255,.003,met,ha,(0,PI/2,0)); tube('micw',[(.0,-.036,-.105),(.06,-.02,-.12),(.09,.04,-.30),(.02,.1,-.6)],.0045,W[3],ha,res=2)
    return P_
def pose_audi(p,name='stand'):
    d=math.radians; base=dict(chest=(3,0,0),neck=(4,0,0),head=(-2,9,3),shL=(2,8,0),elL=(-10,0,0),haL=(0,0,0),shR=(-18,-10,8),elR=(-112,0,16),haR=(0,0,20))
    ex={'stand':{},'stare':dict(head=(-6,-25,0),chest=(8,-3,0),neck=(12,0,0)),'glass':dict(chest=(10,0,0),neck=(16,0,0),head=(-14,17,0),shL=(-104,18,0),elL=(-48,0,0),haL=(-28,0,0),shR=(-40,-12,10)),
     'lunge':dict(chest=(24,0,0),neck=(18,0,0),head=(-34,-8,0),shL=(-88,56,0),elL=(-44,0,0),haL=(-30,0,0),shR=(-86,-56,0),elR=(-44,0,0),haR=(-30,0,0))}[name]
    base.update(ex)
    for k,r in base.items(): p[k].rotation_euler=tuple(d(a) for a in r)
def make_textures():
    import cv2; os.makedirs('tex',exist_ok=True)
    for ex in ('smile','scream'):
        reset(); build_face(ex); area('k',(-.30,-.62,.62),(0,0,0),.08,2.6,(1,.95,.9)); area('u',(.10,-.5,-.62),(0,0,-.02),.08,2.4,(.75,.9,1)); area('r',(.6,.3,.2),(0,0,0),.2,2.2,(.6,.8,1)); camera((0,-1.05,-.01),(0,0,-.012 if ex=='smile' else -.03),118 if ex=='smile' else 104); render(f'tex/{ex}_raw.png',640,520,48,view='Standard')
        im=cv2.imread(f'tex/{ex}_raw.png').astype(np.float32)/255; h,w=im.shape[:2]; rs=np.random.RandomState(1)
        g=im.mean(2,keepdims=True); im=im*.45+g*.55; im=np.clip(im*1.35,0,1)**1.12; bg=np.array([.16,.12,.07]) if ex=='smile' else np.array([.03,.02,.20]); im=im+bg*(1-np.clip(g*3,0,1))
        b=cv2.GaussianBlur(im,(0,0),1.1); im[:,:,0]=np.roll(b[:,:,0],-5,1); im[:,:,2]=np.roll(b[:,:,2],6,1); im[:,:,1]=b[:,:,1]
        if ex=='scream': im=im*np.array([.55,.60,1.55])
        for y in range(h):
            s_=int(2*math.sin(y*.09)+ (rs.randn()*2 if 330<y<350 or 90<y<104 else 0)*6); im[y]=np.roll(im[y],s_,0)
        im*=(.80+.20*np.sin(np.arange(h)*PI*.5))[:,None,None]; im+=rs.randn(h,w,1)*.045; yy,xx=np.mgrid[0:h,0:w]; vg=1-.55*(((xx/w-.5)*2)**2+((yy/h-.5)*2)**2)*.6; im*=vg[...,None]; cv2.imwrite(f'tex/{ex}.png',(np.clip(im,0,1)*255).astype(np.uint8))
if __name__=='__main__':
    import time,sys
    if not os.path.exists('tex/smile.png') or 'tex' in sys.argv: make_textures()
    t=time.time(); reset(); p=build_audi(); pose_audi(p,'stand'); print('build',time.time()-t)
    area('key',(-1.6,-2.2,2.9),(0,0,1.4),.4,70,(1,.86,.70)); area('rim',(1.5,1.4,2.6),(0,0,1.5),.6,100,(.5,.68,1)); area('fill',(1.5,-2.5,.8),(0,0,1.4),1.5,4,(.6,.7,1))
    m=m_plain('bg',(.05,.055,.05),.7); box('floor',(0,0,-.05),(6,6,.1),m); box('wall',(0,2.2,1.5),(6,.1,4),m); bpy.context.view_layer.update()
    camera((-.3,-3.9,1.4),(0,0,1.18),42); render('out/audi_full.png',600,860,24)
    hw=p['head'].matrix_world@Vector((0,-.1,-.1)); camera((hw.x-.35,hw.y-1.35,hw.z-.02),hw,48); render('out/audi_face.png',720,720,24)
