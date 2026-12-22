from lib import *
import os
from audi import m_screen,screen_mesh,tv
def m_img(name,path,rough=.7,alpha=False,emit=0,scale=(1,1,1),bump=0,obj=False,coat=0):
    k=N(name); b=k.bsdf(Roughness=rough,Coat_Weight=coat); im=k.n('ShaderNodeTexImage'); im.image=bpy.data.images.load(os.path.abspath(path)); im.image.colorspace_settings.name='sRGB'; k.l(k.coord(scale,obj),im.inputs[0]); k.l(im.outputs[0],b.inputs['Base Color'])
    if alpha: k.l(im.outputs[1],b.inputs['Alpha'])
    if emit: k.l(im.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=emit
    return k.m
def m_wall(name,c1,c2,scale=2.2,rough=.75,stain=(.05,.035,.02),amount=.5):
    k=N(name); k.bsdf(Roughness=rough); base=k.ramp(k.noise(scale*4,8,.6),[(.35,c1),(.65,c2)]); dr=k.ramp(k.noise(1,8,.7,.4,k.coord((scale*3,scale*3,scale*.45))),[(.50,G3(0)),(.72,G3(1))]); col=k.mix(k.math('MULTIPLY',dr,amount),base,stain)
    pe=k.ramp(k.noise(scale*1.7,10,.7,.6),[(.60,G3(0)),(.615,G3(1))]); col=k.mix(k.math('MULTIPLY',pe,.7),col,tuple(c*.45 for c in c1)); k.l(col,k.b.inputs['Base Color']); k.bump(k.math('ADD',k.noise(60,6),k.math('MULTIPLY',pe,-1.2)),.35,.004); return k.m
def m_floor(name,scale=(1,1,1),wet=.5,tint=(1,1,1)):
    k=N(name); k.bsdf(Roughness=.4); im=k.n('ShaderNodeTexImage'); im.image=bpy.data.images.load(os.path.abspath('tex/lino.png')); k.l(k.coord(scale,True),im.inputs[0]); d=k.ramp(k.noise(1.6,9,.7,.5),[(.35,G3(.25)),(.7,G3(1))]); c=k.mix(1.0,im.outputs[0],d,'MULTIPLY'); c=k.mix(1.0,c,(tint[0]*.42,tint[1]*.42,tint[2]*.42),'MULTIPLY'); k.l(c,k.b.inputs['Base Color']); k.l(k.ramp(k.noise(2.4,7,.65),[(.40,G3(.10+.25*(1-wet))),(.62,G3(.65))]),k.b.inputs['Roughness']); k.bump(k.noise(50,6),.12,.002); return k.m
def plane(name,c,w,h,mat,parent=None,rot=(PI/2,0,0)):
    me=bpy.data.meshes.new(name); me.from_pydata([(-w/2,-h/2,0),(w/2,-h/2,0),(w/2,h/2,0),(-w/2,h/2,0)],[],[(0,1,2,3)]); ul=me.uv_layers.new(); [setattr(ul.data[i],'uv',uv) for i,uv in enumerate(((0,0),(1,0),(1,1),(0,1)))]; me.materials.append(mat); o=bpy.data.objects.new(name,me); o.location=c; o.rotation_euler=rot; return link(o,parent)
class Mats: pass
def base_mats():
    m=Mats(); m.met=m_metal('emet',(.42,.42,.40),.45); m.steel=m_metal('steel',(.30,.31,.31),.25,.3); m.dark=m_plain('edark',(.012,.012,.013),.45); m.black=m_plain('eblack',(.006,.006,.006),.6,bump=.1); m.rub=m_plain('rub',(.010,.010,.010),.55,scale=6,bump=0)
    m.wood=N('wood'); m.wood.bsdf(Roughness=.45); m.wood.l(m.wood.ramp(m.wood.noise(1,9,.6,1.2,m.wood.coord((3,40,40))),[(.35,(.035,.017,.008)),(.65,(.13,.065,.03))]),m.wood.b.inputs['Base Color']); m.wood.bump(m.wood.noise(60,5),.15,.002); m.wood=m.wood.m
    m.crate=m_plain('crate',(.20,.13,.07),.8,scale=12,bump=.5,var=.6); m.card=m_plain('card',(.26,.18,.10),.85,scale=8,bump=.3,var=.5); m.cream=m_plain('cream',(.42,.38,.28),.4,scale=9,var=.5); m.paper=m_plain('paper',(.62,.58,.46),.85,scale=9,var=.3); m.foam=m_plain('ac',(.028,.028,.032),.95,scale=30,bump=.4); m.white=m_plain('wh',(.6,.6,.58),.5); m.haz=None
    k=N('haz'); k.bsdf(Roughness=.45); w=k.n('ShaderNodeTexWave'); w.bands_direction='DIAGONAL'; w.inputs['Scale'].default_value=1.7; k.l(k.coord(),w.inputs['Vector']); s=k.ramp(w.outputs[1],[(.49,(.42,.27,.01)),(.51,(.010,.010,.010))]); d=k.ramp(k.noise(14,8,.7),[(.45,G3(1)),(.7,G3(.25))]); k.l(k.mix(1.,s,d,'MULTIPLY'),k.b.inputs['Base Color']); k.bump(k.noise(40,6),.2,.002); m.haz=k.m
    return m
def cable(pts,r,mat,parent=None): return tube('cab',pts,r,mat,parent,res=3)
def crate(c,s,mats,rz=0,mat=None):
    e=empty('crate',c,None,(0,0,rz)); mt=mat or mats.crate; box('cb',(0,0,s[2]/2),(s[0]-.03,s[1]-.03,s[2]-.02),mt,e,.004)
    if mat is None:
        for z in (.035,s[2]-.035):
            for sy in (-1,1): box('sl',(0,sy*s[1]/2,z),(s[0],.02,.07),mt,e,.004); box('sl',(sy*s[0]/2,0,z),(.02,s[1],.07),mt,e,.004)
        for sx in (-1,1):
            for sy in (-1,1): box('sl',(sx*(s[0]/2-.03),sy*s[1]/2,s[2]/2),(.06,.024,s[2]),mt,e,.004)
    return e
def folding_chair(c,rz,mats):
    e=empty('fc',c,None,(0,0,rz)); 
    for sx in (-.21,.21): cyl('l',(sx,.16,0),(sx,-.20,.46),.011,mats.met,e); cyl('l',(sx,-.20,0),(sx,.20,.86),.011,mats.met,e)
    box('s',(0,-.02,.45),(.41,.38,.02),mats.steel,e,.006); box('b',(0,.175,.76),(.41,.018,.18),mats.steel,e,.006,(-.22,0,0)); return e
def projector(c,target,mats,power=0,col=(1,.93,.8),s=1.0,on=True):
    e=empty('pj',c); e.rotation_euler=(Vector(target)-Vector(c)).to_track_quat('-Z','Y').to_euler(); cyl('pb',(0,0,.16*s),(0,0,-.10*s),.10*s,mats.black,e,.115*s,32); torus('pr',(0,0,-.10*s),.115*s,.008*s,mats.black,e); 
    for i in range(4): a=i*PI/2; b=box('bd',(math.cos(a)*.17*s,math.sin(a)*.17*s,-.15*s),(.10*s,.17*s,.004),mats.black,e,0,(0,-.75,0)); b.rotation_euler=(0,0,0); b.matrix_local=Matrix.Rotation(a,4,'Z')@Matrix.Translation((.165*s,0,-.15*s))@Matrix.Rotation(.75,4,'Y')
    cyl('lens',(0,0,-.085*s),(0,0,-.09*s),.10*s,m_emit('ln',col,6 if on and power else .0) if power else mats.dark,e)
    if power: l=spot('ps',(0,0,0),(0,0,-1),power,62,.6,col,.05); l.parent=e; l.location=(0,0,-.12*s); l.rotation_euler=(0,0,0)
    return e
def neon(c,L,mats,power,col=(.82,1,.93),along='x',tilt=0):
    e=empty('neon',c,None,(0,tilt,0 if along=='x' else PI/2)); box('nb',(0,0,.03),(L,.16,.05),mats.white,e,.005)
    tm=m_emit('ntube',col,power*.06)
    for sy in (-.045,.045): cyl('nt',(-L/2+.04,sy,-.012),(L/2-.04,sy,-.012),.013,tm,e)
    a=area('nl',(0,0,-.03),(0,0,-1),L*.95,power,col,.10); a.parent=e; a.location=(0,0,-.035); a.rotation_euler=(0,0,0); return e,a,tm
# =====================================================================  RÉGIE
def build_office():
    """Caméra en (0,-1.5,1.30) regardant +Y. Portes sur les murs x=±2.15, vitre au fond (y=1.75)."""
    M=base_mats(); o={}; H=2.62; XW=2.15; YB=1.75; YF=-2.6
    wall=m_wall('owall',(.060,.072,.062),(.105,.118,.100),2.2,.7); low=m_wall('olow',(.030,.040,.036),(.050,.062,.055),2.5,.5); ceil=m_wall('oceil',(.12,.115,.10),(.20,.19,.165),1.5,.9,(.09,.055,.02),.75); fl=m_floor('ofl',(1.25,1.25,1.25))
    plane('fl',(0,-.4,0),6,6,fl,None,(0,0,0)); 
    # plafond en dalles
    for i in range(-4,4):
        for j in range(-5,4): 
            if (i,j) in ((-1,0),(0,0)): continue
            box('dal',(i*.6+.3,j*.6+.2,H+.01+(.0 if (i*7+j*3)%11 else .012)),(.585,.585,.02),ceil,None,.004,(0 if (i,j)!=(2,1) else .10,0,0))
    for i in range(-4,5): box('t',(i*.6,-.3,H-.002),(.022,5.2,.012),M.cream,None,0)
    for j in range(-5,5): box('t',(0,j*.6-.1,H-.002),(4.9,.022,.012),M.cream,None,0)
    # mur du fond avec ouverture de la vitre
    wx,z0,z1=.98,1.16,2.10; GY=YB
    for c,s in (((0,YB+.06,z0/2),(4.4,.12,z0)),((0,YB+.06,(z1+H)/2),(4.4,.12,H-z1)),((-(wx+2.2)/2,YB+.06,(z0+z1)/2),(2.2-wx,.12,z1-z0)),(((wx+2.2)/2,YB+.06,(z0+z1)/2),(2.2-wx,.12,z1-z0))): box('wb',c,s,wall,None,0)
    for z in (z0,z1): box('fr',(0,YB-.005,z),(2*wx+.10,.10,.05),M.steel,None,.006)
    for x in (-wx,0,wx): box('fr',(x,YB-.005,(z0+z1)/2),(.045,.09,z1-z0),M.steel,None,.006)
    g=N('glass'); gb=g.n('ShaderNodeBsdfGlossy'); gb.inputs['Roughness'].default_value=.03; tr=g.n('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value=(.86,.92,.90,1); mx=g.n('ShaderNodeMixShader'); g.l(g.ramp(g.noise(5,8,.7,.6),[(.4,G3(.06)),(.75,G3(.22))]),mx.inputs[0]); g.l(tr.outputs[0],mx.inputs[1]); g.l(gb.outputs[0],mx.inputs[2]); g.l(mx.outputs[0],g.out.inputs[0]); plane('gl',(0,YB+.03,(z0+z1)/2),2*wx,z1-z0,g.m)
    # studio visible derrière
    st=m_wall('stw',(.018,.020,.026),(.030,.034,.044),1.5); plane('sfl',(0,4,.0),9,4.4,m_plain('sfl',(.035,.035,.04),.25,scale=4),None,(0,0,0)); plane('scy',(0,5.6,1.8),9,4,m_img('bd','tex/backdrop.png',.8)); plane('sce',(0,4,3.4),9,4.4,M.black,None,(0,0,0))
    for x in (-2.3,-.9,.9,2.3): projector((x,3.6,2.75),(x*.4,5.2,0),M,0); 
    cyl('grid',(-4,3.6,2.95),(4,3.6,2.95),.025,M.black); s=plane('sun',(1.5,5.1,1.75),1.5,1.5,m_img('sunm','tex/sun.png',.8,True)); 
    for i,(x,z,rz) in enumerate(((-1.7,.0,.3),(-1.25,.0,-.2),(-1.5,.42,.1))): box('cu',(x,4.6,z+.21),(.42,.42,.42),m_img('cu%d'%i,'tex/cube%d.png'%i,.6,False,0,(1,1,1),0,False) if False else m_plain('cub%d'%i,[(.35,.05,.05),(.05,.12,.32),(.4,.3,.05)][i],.6),None,.02,(0,0,rz))
    cyl('camp',(-.55,3.9,.0),(-.55,3.9,1.05),.05,M.black); box('camb',(-.55,3.85,1.22),(.24,.55,.28),M.black,None,.02); cyl('caml',(-.55,3.55,1.22),(-.55,3.38,1.22),.07,M.dark)
    # soubassement et plinthe
    box('lw',(0,YB-.01,.45),(4.3,.02,.90),low,None,.003); box('rl',(0,YB-.02,.915),(4.3,.03,.03),M.steel,None,.004)
    # murs latéraux avec portes
    DY0,DY1,DZ=.02,.98,2.06
    for sx,nm in ((-1,'L'),(1,'R')):
        X=sx*(XW+.06)
        for (ya,yb,za,zb) in ((YF,DY0,0,H),(DY1,YB+.1,0,H),(DY0,DY1,DZ,H)): box('sw',(X,(ya+yb)/2,(za+zb)/2),(.12,yb-ya,zb-za),wall,None,0)
        for (ya,yb) in ((YF,DY0-.08),(DY1+.08,YB)): box('slw',(sx*(XW-.008),(ya+yb)/2,.45),(.02,yb-ya,.9),low,None,.002); box('srl',(sx*(XW-.02),(ya+yb)/2,.915),(.03,yb-ya,.03),M.steel,None,.004)
        for y in (DY0-.04,DY1+.04): box('df',(sx*(XW-.005),y,DZ/2),(.16,.08,DZ),M.haz,None,.006)
        box('df',(sx*(XW-.005),(DY0+DY1)/2,DZ+.06),(.18,DY1-DY0+.16,.14),M.haz,None,.006); box('dh',(sx*(XW-.06),(DY0+DY1)/2,DZ+.21),(.20,DY1-DY0+.10,.16),M.steel,None,.01)
        # couloir
        hw=m_wall('hw'+nm,(.085,.080,.062),(.14,.13,.10),2.); hx=sx*(XW+.12); 
        plane('hf',(sx*3.4,.5,.002),2.4,7,m_floor('hfl'+nm,(1.25,1.25,1.25)),None,(0,0,0)); plane('hb',(sx*3.75,.5,1.3),7,2.6,hw,None,(PI/2,0,-sx*PI/2)); plane('hc',(sx*3.,.5,2.55),2.4,7,ceil,None,(PI,0,0)); plane('he',(sx*3.,3.6,1.3),2.4,2.6,hw,None,(PI/2,0,0)); plane('he2',(sx*3.,-2.6,1.3),2.4,2.6,hw,None,(PI/2,0,PI))
        plane('ps',(sx*3.735,1.02,1.45),.50,.70,m_img('ps'+nm,'tex/poster2.png' if sx<0 else 'tex/missing.png',.6),None,(PI/2,0,-sx*PI/2)); cyl('pipe',(sx*3.68,-2.5,2.3),(sx*3.68,3.5,2.3),.04,M.met); cyl('pipe',(sx*3.68,-2.5,2.42),(sx*3.68,3.5,2.42),.025,M.met)
        lh=empty('lampe'+nm,(sx*2.85,.42,2.50)); cyl('lp',(0,0,.0),(0,0,-.12),.05,M.met,lh,.13,28); bulbm=m_emit('hb'+nm,(1,.80,.52),0); sphere('bl',(0,0,-.12),.035,bulbm,lh,16); hl=spot('hl'+nm,(sx*2.85,.42,2.34),(sx*2.75,.44,0),0,130,.6,(1,.80,.54),.05); hl2=point('hl2'+nm,(sx*2.62,.30,1.95),0,(1,.80,.54),.10); fx=spot('hl3'+nm,(sx*1.92,-.22,2.16),(sx*2.42,.58,1.25),0,82,.7,(1,.88,.70),.04); o['hall'+nm]=(hl,hl2,bulbm); o['key'+nm]=fx
        # rideau (fermé) et masque
        sh=empty('shut'+nm,(sx*(XW+.035),(DY0+DY1)/2,0)); o['shut'+nm]=sh
        for i in range(13): z=.085+i*.158; b=box('lam',(0,0,z),(.035,DY1-DY0,.150),M.steel,sh,.010)
        box('lamh',(-sx*.004,0,.07),(.046,DY1-DY0,.14),M.haz,sh,.006); box('win',(-sx*.005,0,1.50),(.05,.34,.22),M.dark,sh,.01)
        for i in range(5): tube('scr',[(-sx*.026,-.18+i*.05,1.25-.03*i),(-sx*.027,-.15+i*.055,1.0),(-sx*.026,-.17+i*.052,.72+.02*i)],.0035,M.met,sh,res=1) if sx>0 else None
        if sx<0:
            for (y,z,r) in ((.05,1.25,.11),(-.14,1.05,.09),(.15,.92,.07)): sphere('dent',(-sx*.0,y,z),r,M.steel,sh,24,(.22,1,1))
        # boîtier de commande
        bx=box('bt',(sx*(XW-.03),DY0-.30,1.28),(.07,.17,.30),M.steel,None,.008); 
        for z,c in ((1.355,(.5,.02,.02)),(1.215,(.55,.48,.25))): cyl('btn',(sx*(XW-.06),DY0-.30,z),(sx*(XW-.085),DY0-.30,z),.034,m_plain('bb',c,.35,coat=.5),None,bevel=.004)
        cable([(sx*(XW-.03),DY0-.30,1.43),(sx*(XW-.03),DY0-.31,1.9),(sx*(XW-.03),DY0-.2,DZ+.2)],.010,M.rub)
    # mousse acoustique de part et d'autre de la vitre
    me=bpy.data.meshes.new('pyr'); V=[];Fc=[]
    for x0,x1,zz0,zz1 in ((-2.08,-1.06,1.0,2.45),(1.06,2.08,1.0,1.80)):
        n=int((x1-x0)/.068); mz=int((zz1-zz0)/.068)
        for i in range(n):
            for j in range(mz): b=len(V); x=x0+i*.068; z=zz0+j*.068; V+= [(x,0,z),(x+.066,0,z),(x+.066,0,z+.066),(x,0,z+.066),(x+.033,-.045,z+.033)]; Fc+=[(b,b+1,b+4),(b+1,b+2,b+4),(b+2,b+3,b+4),(b+3,b,b+4)]
    me.from_pydata(V,[],Fc); me.materials.append(M.foam); link(bpy.data.objects.new('pyr',me)).location=(0,YB-.004,0)
    # grille de ventilation
    VX,VZ=1.55,2.16; box('vh',(VX,YB+.10,VZ),(.62,.30,.40),M.black,None,0); 
    for sx in (-1,1): box('vf',(VX+sx*.31,YB-.02,VZ),(.05,.05,.46),M.steel,None,.004)
    for sz in (-1,1): box('vf',(VX,YB-.02,VZ+sz*.205),(.66,.05,.05),M.steel,None,.004)
    gr=empty('grille',(VX,YB-.015,VZ)); o['grille']=gr
    for i in range(6): box('vs',(0,0,-.155+i*.062),(.58,.012,.030),M.met,gr,.002,(.65,0,0))
    vs=empty('vshut',(VX,YB-.045,VZ)); o['vshut']=vs; box('vp',(0,0,0),(.62,.014,.40),M.steel,vs,.006); box('vp2',(0,-.012,0),(.50,.012,.05),M.haz,vs,.003)
    for sx in (-1,1): 
        for sz in (-1,1): sphere('vb',(sx*.28,-.012,sz*.17),.012,M.met,vs,12)
    # console de mixage
    dk=empty('desk',(0,1.12,0)); box('dt',(0,.24,.77),(3.0,.62,.05),M.wood,dk,.008); box('df',(0,-.02,.55),(3.0,.04,.45),M.black,dk,.006); 
    for sx in (-1,1): box('ds',(sx*1.5,.18,.40),(.05,.70,.80),M.wood,dk,.008)
    cs=empty('cons',(0,-.06,.80),dk,(.24,0,0)); box('cbody',(0,.13,.0),(2.9,.50,.07),m_plain('cpan',(.040,.043,.045),.45,scale=20,var=.3),cs,.010); r=random.Random(5)
    cols=[m_plain('kn%d'%i,c,.4,scale=30,bump=0) for i,c in enumerate([(.30,.30,.28),(.25,.02,.02),(.02,.07,.20),(.32,.22,.02),(.02,.02,.02)])]; leds=[m_emit('led%d'%i,c,0) for i,c in enumerate([(1,.05,.02),(.1,1,.15),(1,.5,.03)])]; o['leds']=leds; o['ledpos']=[]
    bd=[None]
    for i in range(38):
        x=-1.38+i*.0745
        if abs(x+.0)<.33 and False: continue
        box('sep',(x+.037,.13,.036),(.002,.47,.001),M.black,cs,0)
        for j in range(5): y=.345-j*.040; ck=cols[(i*3+j*2)%5 if j%2 else 0]; cyl('kn',(x,y,.034),(x,y,.052),.0125,ck,cs,.010,12); 
        for j in range(2): 
            m_=leds[r.choice([0,0,1,1,2])]; on=r.random()<.55; b=box('lb',(x-.014+.028*j,.135,.038),(.018,.014,.010),m_ if on else M.dark,cs,.002)
            if on: o['ledpos'].append(b)
        box('fs',(x,-.012,.0355),(.006,.21,.002),M.black,cs,0); fy=-.10+.17*r.random(); box('fd',(x,fy,.046),(.022,.036,.018),cols[0] if i%6 else cols[1],cs,.004); box('fl',(x,fy,.0555),(.022,.003,.001),M.black,cs,0)
    for sx in (-1,1):
        for q in range(2): e=empty('vu',(sx*(.62+.30*q),.42,.085),cs,(-.55,0,0)); box('vb',(0,0,0),(.24,.03,.13),M.dark,e,.006); plane('vf',(0,-.017,.0),.20,.095,m_plain('vf',(.60,.50,.26),.5,scale=14),e); o.setdefault('vu',[]).append(e); cyl('ndl',(0,-.020,-.04),(-.05-.02*q,-.020,.028),.0018,M.black,e,seg=8)
    # moniteur principal
    mm=(M.cream,M.dark,M.met); e=empty('mon',(.0,.20,1.045),dk,(-.06,0,.0)); o['mon_scr']=tv(e,'tex/map.png',mm,.52,.42,.40,1.0,False); box('mb',(0,.02,-.235),(.34,.28,.05),M.cream,e,.01)
    # baie de moniteurs à gauche de la vitre
    rk=empty('rack',(-1.62,.42,1.12),dk,(0,0,.30)); box('rs',(0,.06,-.33),(.78,.44,.02),M.steel,rk,.004); o['scr']=[]
    for i,(im,s_) in enumerate((('snow',.8),('bars',.7),('nosig',.9),('snow',.8))): e=empty('tv%d'%i,(-.19+.38*(i%2),0,-.145+.33*(i//2)),rk); o['scr'].append(tv(e,f'tex/{im}.png',(M.cream if i in(0,3) else M.dark,M.dark,M.met),.36,.30,.34,s_,False))
    for i in range(7): cable([(-1.9+.12*i,1.70,1.0),(-1.85+.12*i,1.62,.8-.02*i),(-1.7+.15*i,1.68,.5),(-1.5+.12*i,1.70,.2)],.010-.0008*i,M.rub)
    # objets
    tl=empty('tel',(-.86,.0,.93),dk,(.20,0,.25)); sdf_obj('tb',lambda P:S.box(P,(0,0,0),(.095,.105,.034),.02),(-.12,-.13,-.05),(.12,.13,.05),.005,m_plain('tm',(.10,.012,.010),.25,coat=.7,scale=20),tl); hs=sdf_obj('th',lambda P:smin(S.cap(P,(-.085,0,.0),(.085,0,.0),.014),smin(S.ell(P,(-.088,0,-.012),(.030,.030,.024)),S.ell(P,(.088,0,-.012),(.030,.030,.024)),.01),.02),(-.13,-.05,-.05),(.13,.05,.04),.004,m_plain('tm2',(.09,.010,.009),.25,coat=.7),tl,(0,.045,.062))
    for i in range(12): box('tk',(-.032+.032*(i%3),-.018-.021*(i//3),.036),(.022,.014,.008),M.cream,tl,.002)
    tube('tc',[(-.10+.012*math.sin(i*1.9),.05-.01*i+.014*math.cos(i*1.9),.04-.012*i) for i in range(22)],.0035,M.rub,tl,res=2)
    cyl('mug',(.66,.08,.915),(.66,.08,1.01),.040,M.white,dk,.043,32,.002); torus('mugh',(.705,.08,.962),.026,.006,M.white,dk,(PI/2,0,0)); cyl('cof',(.66,.08,1.0),(.66,.08,1.001),.038,m_plain('cof',(.02,.009,.004),.08),dk)
    for i,(x,y,rz,t) in enumerate(((-.48,-.14,.25,'paper'),(.40,-.16,-.3,'paper'),(.47,-.13,.1,'paper'))): plane('pp',(x,y+.05,.905+.012*(i%2)+(y+.14)*.24),.17,.24,M.paper,dk,(.22,0,rz))
    for i in range(4): e=box('vhs',(.98+.012*(i%2),.03,.93+.028*i),(.19,.105,.026),M.dark,dk,.003,(0,0,.1*(i%3)-.1)); box('vl',(.98+.012*(i%2),-.024,.93+.028*i),(.14,.002,.018),M.paper,dk,0,(0,0,.1*(i%3)-.1))
    # lampe de bureau
    LP=Vector((1.22,.10,.90)); cyl('lb',LP,LP+Vector((0,0,.02)),.085,M.dark,dk,bevel=.005); j1=LP+Vector((.10,.12,.34)); j2=LP+Vector((-.10,.0,.60)); cyl('la',LP+Vector((0,0,.02)),j1,.008,M.met,dk); cyl('la',j1,j2,.008,M.met,dk); sphere('lj',j1,.016,M.dark,dk,16); dr=Vector((-.35,-.30,-1)).normalized(); cyl('ls',j2-dr*.03,j2+dr*.13,.028,m_plain('ls',(.02,.09,.05),.3,coat=.6),dk,.095,36); bm_=m_emit('lbm',(1,.72,.38),0); sphere('lbu',j2+dr*.122,.034,bm_,dk,20); wl=dk.location+j2+dr*.150; o['lamp']=(spot('ld',wl,wl+dr,0,125,.7,(1,.72,.40),.035),bm_)
    # ventilateur
    fe=empty('fan',(-1.22,.12,1.10),dk,(0,0,.35)); cyl('fb',(0,0,-.20),(0,0,-.17),.09,M.dark,fe); cyl('fp',(0,.03,-.18),(0,.03,-.02),.013,M.dark,fe); cyl('fm',(0,.0,.0),(0,.10,.0),.045,M.dark,fe); 
    for R_ in (.045,.085,.125,.150): torus('fg',(0,-.045,0),R_,.0022,M.met,fe,(PI/2,0,0)); torus('fg2',(0,.03,0),.150,.0035,M.met,fe,(PI/2,0,0)) if R_==.150 else None
    for i in range(16): a=i/16*2*PI; tube('fw',[(math.cos(a)*.03,-.050,math.sin(a)*.03),(math.cos(a)*.13,-.045,math.sin(a)*.13),(math.cos(a)*.150,.0,math.sin(a)*.150),(math.cos(a)*.150,.03,math.sin(a)*.150)],.0014,M.met,fe,res=1)
    fbl=empty('blades',(0,-.012,0),fe); o['blades']=fbl; cyl('hub',(0,-.01,0),(0,.01,0),.028,M.dark,fbl)
    for i in range(4): e=empty('b',(0,0,0),fbl,(0,i*PI/2,0)); b=sphere('bl',(.075,0,0),.055,m_plain('fbm',(.10,.16,.20),.35),e,20,(1.,.05,.72),(.45,0,0))
    # murs : affiche, calendrier, horloge, sortie de câbles
    plane('pos',(-XW+.012,1.36,1.52),.50,.71,m_img('pom','tex/poster.png',.55),None,(PI/2,0,PI/2)); plane('cal',(XW-.012,1.36,1.50),.42,.53,m_img('cam','tex/calendar.png',.7),None,(PI/2,0,-PI/2)); plane('mis',(-XW+.012,-.72,1.55),.42,.60,m_img('mim','tex/missing.png',.6),None,(PI/2,.03,PI/2)); plane('pos2',(XW-.012,-.80,1.55),.50,.71,m_img('po2','tex/poster2.png',.55),None,(PI/2,-.03,-PI/2))
    ck=empty('clock',(-1.55,YB-.06,2.36)) if False else None
    sg=empty('onair',(0,YB-.07,2.29)); box('oab',(0,0,0),(.50,.09,.17),M.dark,sg,.008); oam=m_img('oam','tex/onair.png',.4,False,.0001); o['onair']=(oam,area('oal',(0,YB-.16,2.26),(0,-.6,1.3),.4,0,(1,.06,.03),.12)); plane('oap',(0,-.047,0),.46,.138,oam,sg); oam.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=0
    o['neon']=neon((0,.35,H-.02),1.15,M,1.0)
    cable([(-2.1,-.6,2.5),(-1.4,.2,2.36),(-.6,.9,2.52),(-.3,1.7,2.42)],.014,M.rub); cable([(2.1,-.9,2.48),(1.6,.0,2.30),(1.1,.8,2.50),(.7,1.7,2.4)],.011,M.rub)
    # chaise du gardien poussée sur le côté, corbeille, cartons
    crate((1.72,-.75,0),(.46,.40,.34),M,.2,M.card); crate((1.68,-.72,.335),(.36,.32,.26),M,-.15,M.card); crate((-1.80,-1.15,0),(.42,.42,.40),M,.1,M.card)
    cyl('bin',(-1.62,-.45,0),(-1.62,-.45,.32),.12,M.steel,None,.14,28)
    # lune / secours pour la panne
    o['blk']=[area('bk1',(-3.2,1.6,1.9),(-1.4,.0,.8),.5,0,(.35,.5,1)),area('bk2',(0,5.0,3.0),(0,1.6,1.4),1.2,0,(.35,.5,1))]
    o['studio3']=spot('st3',(-1.1,1.95,2.45),(-.42,2.55,1.75),0,85,.6,(.70,.84,1),.05); o['studio']=[spot('st1',(-.9,3.0,3.1),(.0,3.0,0),0,80,.7,(.75,.86,1),.08),area('st2',(.0,4.9,2.6),(0,2.4,1.5),.8,0,(.45,.62,1))]
    return o
def office_cam():
    c=bpy.data.cameras.new('pano'); c.type='PANO'; c.clip_start=.02
    c.panorama_type='EQUIRECTANGULAR'; c.latitude_min=math.radians(-29); c.latitude_max=math.radians(29); c.longitude_min=math.radians(-70); c.longitude_max=math.radians(70)
    ob=bpy.data.objects.new('pano',c); ob.location=(0,-1.5,1.30); ob.rotation_euler=(PI/2,0,0); link(ob); bpy.context.scene.camera=ob; return ob
def setl(o,**kw):
    """états d'éclairage de la régie"""
    v=dict(desk=0,neon=0,hallL=0,hallR=0,air=0,blk=0,scr=0); v.update(kw)
    l,m=o['lamp']; l.data.energy=70*v['desk']; m.node_tree.nodes['Emission'].inputs[1].default_value=30*v['desk']
    _,a,tm=o['neon']; a.data.energy=42*v['neon']; tm.node_tree.nodes['Emission'].inputs[1].default_value=7*v['neon']
    for s in 'LR': a1,a2,bm=o['hall'+s]; q=v['hall'+s]; o['key'+s].data.energy=62*q; a1.data.energy=150*q; a2.data.energy=9*q; bm.node_tree.nodes['Emission'].inputs[1].default_value=40*q
    m,al=o['onair']; m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=2.6*v['air']; al.data.energy=7*v['air']
    for q,l in zip((60,120),o['studio']): l.data.energy=q*v['air']
    o['studio3'].data.energy=26*v['air']
    for q,l in zip((9,40),o['blk']): l.data.energy=q*v['blk']
    for m in o['leds']: m.node_tree.nodes['Emission'].inputs[1].default_value=4*v['scr']
    for x in o['scr']+[o['mon_scr']]:
        e=x.active_material.node_tree.nodes['Emission']; e['b']=e.get('b',e.inputs[1].default_value); e.inputs[1].default_value=e['b']*v['scr']
if __name__=='__main__':
    import time; t=time.time(); reset(); o=build_office(); office_cam(); print('build',time.time()-t)
    o['shutL'].location.z=3; o['shutR'].location.z=3; o['vshut'].location.z=9
    for k in ('shutL','shutR','vshut'):
        for c in o[k].children: c.hide_render=True
    setl(o,desk=1,neon=.55,scr=1,hallL=.8,air=0); t=time.time(); render('out/office.png',1400,580,20); print('r',time.time()-t)
