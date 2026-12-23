from rooms import *
from bobo import build_bobo,pose_bobo
from mira import build_mira,pose_mira,mira_hair
from rat import build_rat,pose_rat
from audi import build_audi,pose_audi
BUILD=dict(bobo=build_bobo,mira=build_mira,rat=build_rat,audi=build_audi); POSE=dict(bobo=pose_bobo,mira=pose_mira,rat=pose_rat,audi=pose_audi)
def ircam(loc,target,lens,power=11,col=(.80,.92,1)):
    l=Vector(loc); d=(Vector(target)-l).normalized(); s=spot('ir',l+d*.05+Vector((.05,0,.07)),target,power,115,.9,col,.03); return camera(loc,target,lens)
def tree(o):
    r=[o]
    for c in o.children: r+=tree(c)
    return r
def show(p,v):
    for x in tree(p['root']): x.hide_render=not v
def place(p,kind,loc,rz,pose,extra=None):
    p['root'].location=loc; p['root'].rotation_euler=(0,0,math.radians(rz)); 
    if kind=='mira': bpy.context.view_layer.update()
    POSE[kind](p,pose)
    if extra:
        for k,r in extra.items(): 
            e=p[k].rotation_euler; p[k].rotation_euler=(e[0]+math.radians(r[0]),e[1]+math.radians(r[1]),e[2]+math.radians(r[2]))
    if kind=='mira' and extra: mira_hair(p)
    bpy.context.view_layer.update()
def door(c,rz,M,mat,num=None,ajar=0):
    e=empty('door',c,None,(0,0,rz)); box('dfr',(0,0,1.05),(1.02,.10,2.16),M.dark,e,.006); d=empty('dl',(-.45,-.05,0),e,(0,0,-ajar)); box('dd',(.45,0,1.02),(.90,.045,2.04),mat,d,.004); cyl('dk',(.82,-.03,1.0),(.82,-.075,1.0),.012,M.met,d); sphere('dk2',(.82,-.09,1.0),.028,M.met,d,16); 
    if ajar: box('blk',(0,.02,1.02),(.90,.02,2.04),M.black,e,0)
    return e
def cam1():
    M=base_mats(); fl=N('stfl'); fl.bsdf(Roughness=.25); fl.l(fl.ramp(fl.noise(1.2,9,.7,.5),[(.35,(.05,.028,.018)),(.7,(.17,.10,.065))]),fl.b.inputs['Base Color']); fl.l(fl.ramp(fl.noise(3,6),[(.4,G3(.12)),(.65,G3(.5))]),fl.b.inputs['Roughness']); plane('f',(0,0,0),14,14,fl.m,None,(0,0,0))
    plane('bd',(0,4.3,2.0),10.5,4.2,m_img('bdm','tex/backdrop.png',.8)); plane('w',(-5.2,0,2.2),12,5,m_wall('w1',(.03,.03,.035),(.05,.05,.055)),None,(PI/2,0,PI/2)); plane('w2',(5.2,0,2.2),12,5,m_wall('w2',(.03,.03,.035),(.05,.05,.055)),None,(PI/2,0,-PI/2)); plane('c',(0,0,4.6),14,14,M.black,None,(PI,0,0))
    cyl('pod',(0,2.3,0),(0,2.3,.22),2.6,m_plain('pod',(.30,.05,.06),.5,scale=5,var=.6),None,2.6,96,.02); cyl('pod2',(0,2.5,.22),(0,2.5,.42),1.75,m_plain('pod2',(.36,.24,.04),.5,scale=5,var=.6),None,1.75,96,.02)
    for i,c in enumerate(((.42,.04,.03),(.45,.18,.02),(.46,.36,.03),(.05,.26,.06),(.03,.12,.38),(.20,.04,.26))): torus('arc',(-2.3,3.9,.22),1.55-.13*i,.062,m_plain('ar%d'%i,c,.45,scale=7,var=.6),None,(PI/2,0,0),PI)
    plane('sun',(2.4,4.0,2.9),1.7,1.7,m_img('sunm','tex/sun.png',.7,True),None,(PI/2,.12,0)); plane('ban',(0,3.7,3.62),4.6,.63,m_img('banm','tex/banner.png',.6),None,(PI/2,-.05,0)); 
    for x in (-2.2,2.2): cyl('rope',(x,3.7,3.7),(x,3.7,4.6),.008,M.rub)
    for i,(x,y,z,rz) in enumerate(((1.75,2.9,.22,.3),(2.25,2.7,.22,-.2),(2.0,2.85,.72,.12),(-1.1,1.1,.22,.6))): b=box('cu',(x,y,z+.25),(.5,.5,.5),m_plain('cub%d'%i,[(.38,.04,.04),(.04,.12,.36),(.42,.30,.04),(.05,.25,.08)][i],.5,scale=6,var=.5),None,.03,(0,0,rz)); [plane('cl',(x+math.sin(rz+a)*.2505*1.003,y-math.cos(rz+a)*.2505*1.003,z+.25),.36,.36,m_img('cb%d%d'%(i,q),'tex/cube%d.png'%i,.5),None,(PI/2,0,rz+a)) for q,a in enumerate((0,-PI/2,PI/2))]
    r=random.Random(3)
    for i in range(9): x,y=r.uniform(-3.5,3.5),r.uniform(-.8,1.4); bm=m_plain('bal%d'%i,[(.4,.03,.03),(.03,.10,.4),(.42,.32,.03)][i%3],.2,coat=.6,bump=0); sphere('bal',(x,y,.09+.05*(i%3)),.11+.04*(i%3),bm,None,28,(1,1,.75 if i%2 else 1.1))
    for i in range(160): x,y=r.uniform(-4,4),r.uniform(-1.5,3); plane('cf',(x,y,.006 if (x**2+(y-2.3)**2)>6.7 else .228),.05,.03,[M.paper,bm][i%2],None,(r.uniform(-.2,.2),0,r.uniform(0,6)))
    # caméra de plateau et gradins (silhouettes au premier plan)
    e=empty('scam',(2.3,-.7,0),None,(0,0,.55)); cyl('p',(0,0,.05),(0,0,1.15),.07,M.black,e,.05); cyl('bs',(0,0,0),(0,0,.12),.34,M.black,e,.28); box('cb',(0,.05,1.38),(.28,.62,.32),M.dark,e,.02); cyl('cl',(0,.36,1.38),(0,.62,1.38),.09,M.black,e,.11); box('vf',(-.02,-.25,1.62),(.22,.22,.18),M.black,e,.01); box('tl',(.0,.24,1.565),(.08,.03,.04),m_emit('tal',(1,.02,.01),5),e,.003); cable([(2.3,-.7,.3),(2.7,-1.4,.02),(1.6,-1.9,.02),(3,-2.8,.02)],.018,M.rub)
    for j in range(2): 
        box('gr',(-.9,-1.7-.75*j,.22+.02*j),(3.4,.34,.06),M.wood,None,.006); [box('gl',(-.9+x,-1.7-.75*j,.10),(.06,.30,.20),M.black,None,0) for x in (-1.5,0,1.5)]
    for x in (-3,-1,1,3): cyl('gd',(-5,1.0+.0*x,4.25),(5,1.0,4.25),.03,M.black) if x==-3 else None; projector((x,1.0,3.95),(x*.35,2.6,.4),M,560 if x==-1 else (420 if x==3 else 0),(1,.90,.74) if x==-1 else (.62,.78,1),1.35)
    area('amb',(0,-2,4.3),(0,2,0),4,26,(.45,.55,.75)); ircam((-3.35,-3.05,3.25),(.25,2.1,.95),22,26)
    return {'bobo':[((-.75,2.35,.42),-32,'stand',None),((-.75,2.35,.42),-34,'stare',{'head':(-14,0,-8)}),((-2.05,-1.35,.0),-36,'door',{'head':(-22,0,0),'neck':(-10,0,0)})],
            'audi':[((1.15,2.0,.42),-48,'stand',None),((1.15,2.0,.42),-46,'stare',{'head':(-10,0,0)}),((-1.55,-1.55,.0),-50,'glass',{'head':(-26,0,0),'neck':(-10,0,0)})]}
def cam2():
    M=base_mats(); k=N('brick'); k.bsdf(Roughness=.8); br=k.n('ShaderNodeTexBrick'); br.inputs['Color1'].default_value=(.10,.045,.032,1); br.inputs['Color2'].default_value=(.055,.028,.022,1); br.inputs['Mortar'].default_value=(.05,.047,.042,1); br.inputs['Scale'].default_value=1.0; br.inputs['Brick Width'].default_value=.24; br.inputs['Row Height'].default_value=.075; br.inputs['Mortar Size'].default_value=.007
    k.l(k.coord(1,True),br.inputs[0]); d=k.ramp(k.noise(1.4,8,.7,.4),[(.35,G3(.35)),(.7,G3(1.2))]); k.l(k.mix(1.,br.outputs[0],d,'MULTIPLY'),k.b.inputs['Base Color']); k.bump(k.math('SUBTRACT',k.noise(40,5),k.math('MULTIPLY',br.outputs[1],1.4)),.6,.006); bk=k.m
    plane('f',(0,0,0),7,7,m_floor('f2',(.8,.8,.8),.3,(.9,.8,.7)),None,(0,0,0)); plane('w',(0,2.4,1.5),6,3.2,bk); plane('w',(-2.6,0,1.5),6,3.2,bk,None,(PI/2,0,PI/2)); plane('w',(2.6,0,1.5),6,3.2,bk,None,(PI/2,0,-PI/2)); plane('c',(0,0,3.0),7,7,M.wood,None,(PI,0,0))
    for i in range(4): box('po',(0,-2+1.3*i,2.9),(5.4,.12,.18),M.wood,None,.01)
    # portant de costumes
    cyl('pt',(-2.2,1.55,1.78),(-.05,1.55,1.78),.018,M.met); [cyl('pl',(x,1.55,0),(x,1.55,1.78),.018,M.met) for x in (-2.15,-.1)]; r=random.Random(2)
    for i in range(9):
        c=[(.20,.02,.03),(.02,.05,.16),(.24,.16,.03),(.03,.03,.035),(.10,.05,.12),(.03,.10,.06)][i%6]; ph=r.random()*6; L=r.uniform(.85,1.2); g=empty('co',(-2.0+.225*i,1.55,1.72),None,(0,0,r.uniform(-.25,.25))); m_=m_plain('co%d'%i,c,.85,scale=10,var=.6,bump=.5)
        sdf_obj('cos',lambda P:np.maximum(S.box(P,(0,0,-L/2),(.050+.018*np.sin(P[:,2]*9+ph),.20+.05*np.clip(-P[:,2],0,1)+.012*np.sin(P[:,2]*22+ph),L/2),.03)+np.sin(P[:,1]*42+P[:,2]*3+ph)*.010,-9.+0*P[:,0]) if False else np.maximum(np.abs(P[:,0])-(.045+.016*np.sin(P[:,1]*34+P[:,2]*2+ph)),np.maximum(np.abs(P[:,1])-(.19+.06*np.clip(-P[:,2],0,1)-.10*np.clip(1+P[:,2]*7,0,1)),np.abs(P[:,2]+L/2)-L/2+.01*np.sin(P[:,1]*20+ph))),(-.10,-.33,-L-.05),(.10,.33,.04),.014,m_,g,smooth=6); tube('ho',[(0,0,-.01),(0,0,.03),(0,.02,.06),(0,.02,.085)],.004,M.met,g,res=1)
    # étagère de têtes de rechange (Bobo sans yeux)
    box('sh',(1.45,2.16,1.52),(2.0,.42,.035),M.wood,None,.004); [box('eq',(x,2.2,1.38),(.03,.3,.25),M.met,None,.003) for x in (.65,1.45,2.25)]; import nouveaux; b=nouveaux.build_cerf(); hd=b['head']; keep=set(tree(hd))
    M4=[]
    for i,(x,rz,tl) in enumerate(((.78,.35,.0),(1.42,-.1,.12),(2.08,-.45,-.06))):
        g=empty('hh',(x,2.06,1.66),None,(.30,tl,rz)); g.scale=(.56,)*3; mp={hd:g}
        for ob in [q for q in tree(hd) if q is not hd]:
            if ob.name.startswith(('eyeL','eyeR')): 
                continue
            n=ob.copy(); par=ob.parent; n.parent=mp.get(par,g); n.matrix_local=ob.matrix_local; bpy.context.scene.collection.objects.link(n); mp[ob]=n
    for ob in tree(b['root']): bpy.data.objects.remove(ob,do_unlink=True)
    crate((1.75,1.55,0),(.80,.60,.55),M,.12); crate((1.95,1.50,.55),(.5,.42,.36),M,-.2); crate((1.05,1.85,0),(.5,.45,.42),M,-.1,M.card); crate((-1.9,.4,0),(.55,.7,.5),M,.05)
    folding_chair((.35,1.6,0),2.7,M); tube('rope',[(-2.4+.0*i,2.0-.0*i,2.9-.35*i) for i in range(6)],.016,M.crate); [torus('rp',(-2.42,1.95,1.05+.0*i),.13+.012*i,.013,M.crate,None,(0,PI/2,.1*i)) for i in range(4)]
    projector((2.1,.35,.42),(1.2,-.6,.5),M,0,s=1.2); lad=empty('lad',(2.40,.9,0),None,(0,-.16,PI/2)); [cyl('m',(x,0,0),(x,0,2.7),.022,M.met,lad) for x in (-.2,.2)]; [cyl('b',(-.2,0,.3+.3*i),(.2,0,.3+.3*i),.013,M.met,lad) for i in range(8)]
    for i in range(4): cable([(-2.5,-.5+.2*i,.02),(-1.2,-.2+.3*i,.02),(.2,.3-.2*i,.02),(1.6,-.4+.2*i,.02)],.012,M.rub)
    plane('ps',(-.95,2.385,2.35) if False else (-2.585,-.5,1.7),.55,.78,m_img('ps2','tex/poster.png',.6),None,(PI/2,.06,PI/2))
    bx=(.25,.55,2.12); cable([(.05,.55,2.95),(.12,.55,2.6),bx],.006,M.rub); cyl('sk',(bx[0],bx[1],bx[2]+.05),(bx[0]+.004,bx[1],bx[2]-.01),.020,M.dark); sphere('bulb',(bx[0]+.01,bx[1],bx[2]-.045),.036,m_emit('bm',(1,.70,.36),60)); point('bl',(bx[0]+.01,bx[1],bx[2]-.10),62,(1,.74,.44),.035); area('amb',(0,-2,2.8),(0,1,1),2,5,(.4,.5,.75))
    ircam((-1.75,-2.35,2.55),(.45,1.35,1.02),19,12)
    return {'bobo':[((-.15,1.05,0),-26,'stand',None),((-.15,1.05,0),-30,'stare',{'head':(-12,0,0)}),((-.95,-1.05,0),-26,'door',{'head':(-26,0,0),'neck':(-12,0,0)})],
            'audi':[((1.15,.85,0),-46,'stand',None),((1.15,.85,0),-44,'stare',{'head':(-8,0,0)}),((-.55,-1.25,0),-44,'glass',{'head':(-26,0,0),'neck':(-12,0,0)})]}
def corridor(L,W,H,M,wallm,flm,ceilm):
    plane('f',(0,L/2-2,0),W,L,flm,None,(0,0,0)); plane('wl',(-W/2,L/2-2,H/2),L,H,wallm,None,(PI/2,0,PI/2)); plane('wr',(W/2,L/2-2,H/2),L,H,wallm,None,(PI/2,0,-PI/2)); plane('c',(0,L/2-2,H),W,L,ceilm,None,(PI,0,0)); plane('e',(0,L-2,H/2),W,H,wallm)
    for sx in (-1,1): box('rl',(sx*(W/2-.012),L/2-2,.92),(.03,L,.09),M.wood,None,.004); box('pl',(sx*(W/2-.01),L/2-2,.06),(.02,L,.12),M.dark,None,.003)
    for i in range(3): cyl('pi',(-W/2+.10+.09*i,-2,H-.10-.03*i),(-W/2+.10+.09*i,L-2,H-.10-.03*i),.030-.006*i,M.met)
def cam3():
    M=base_mats(); w=m_wall('w3',(.10,.105,.08),(.17,.17,.13),1.8,.6,(.05,.03,.015),.7); corridor(13,2.3,2.6,M,w,m_floor('f3',(1.1,1.1,1.1),.95),m_wall('c3',(.10,.095,.08),(.17,.16,.14),1.5,.9,(.06,.035,.012),.8)); dm=m_plain('dm',(.10,.035,.025),.4,scale=5,var=.6)
    door((-1.12,3.2,0),-PI/2,M,dm,ajar=0); door((1.12,2.0,0),PI/2,M,dm,ajar=0); door((1.12,6.0,0),PI/2,M,dm,ajar=.5); door((0,10.93,0),0,M,dm)
    plane('ex',(0,10.85,2.28),.52,.20,m_img('exm','tex/exit.png',.4,False,3.0)); point('exl',(0,10.5,2.2),4,(.1,1,.35),.05)
    plane('p1',(-1.135,1.6,1.55),.56,.79,m_img('p31','tex/poster2.png',.5),None,(PI/2,.04,PI/2)); plane('p2',(1.135,3.8,1.55),.56,.79,m_img('p32','tex/poster.png',.5),None,(PI/2,-.03,-PI/2)); plane('p3',(-1.135,5.0,1.55),.46,.65,m_img('p33','tex/missing.png',.5),None,(PI/2,0,PI/2))
    neon((0,4.4,2.56),1.25,M,60,(.86,1,.90),'y'); neon((0,8.9,2.56),1.25,M,10,(.86,1,.90),'y'); e,a,t=neon((0,.6,2.56),1.25,M,0.0001,(.86,1,.90),'y')
    tube('hc',[(.25,7.3,2.6),(.28,7.32,2.1),(.18,7.28,1.75),(.30,7.3,1.55)],.010,M.rub); box('dl',(.35,7.0,2.35),(.58,.58,.02),M.cream,None,.003,(.7,.2,0)); crate((-.78,7.8,0),(.5,.5,.42),M,.2,M.card); crate((-.80,7.75,.42),(.4,.38,.3),M,-.2,M.card)
    cyl('bk',(.80,3.0,0),(.80,3.0,.26),.13,m_plain('bkm',(.04,.12,.22),.4),None,.16,32); cyl('mop',(.83,3.02,.05),(1.10,3.25,1.45),.013,M.wood); folding_chair((-.80,2.35,0),1.35,M)
    area('amb',(0,-1.6,2.3),(0,3,1),1,2.5,(.5,.7,.6)); ircam((.42,-1.35,2.38),(-.05,3.6,.98),20,12)
    return {'bobo':[((-.10,7.6,0),4,'stand',None),((-.05,3.9,0),6,'stare',{'head':(-6,0,0)}),((.10,.10,0),10,'door',{'head':(-26,0,0),'neck':(-14,0,0)})]}
def cam4():
    M=base_mats(); w=m_wall('w4',(.13,.065,.055),(.20,.11,.09),2.,.6,(.04,.02,.015),.6); plane('f',(0,0,0),6,6,m_floor('f4',(1,1,1),.5,(1,.8,.8)),None,(0,0,0)); plane('w',(0,2.0,1.4),5,2.9,w); plane('w',(-2.2,0,1.4),5,2.9,w,None,(PI/2,0,PI/2)); plane('w',(2.2,0,1.4),5,2.9,w,None,(PI/2,0,-PI/2)); plane('w',(0,-2.6,1.4),5,2.9,w,None,(PI/2,0,PI)); plane('c',(0,0,2.75),6,6,M.cream,None,(PI,0,0))
    mir=N('mir'); mir.bsdf(Metallic=1.0,Roughness=.03); mir.b.inputs['Base Color'].default_value=(.75,.78,.76,1); mir.l(mir.ramp(mir.noise(4,8,.7,.7),[(.45,G3(.02)),(.75,G3(.28))]),mir.b.inputs['Roughness']); plane('mir',(0,1.955,1.55),2.0,1.05,mir.m); box('mf',(0,1.975,1.55),(2.22,.03,1.27),M.dark,None,.01); lp=plane('lip',(-.10,1.945,1.72),1.1,.44,m_img('lipm','tex/lip.png',.3,True))
    bon=m_emit('bon',(1,.80,.52),14); boff=m_plain('boff',(.35,.33,.28),.1,coat=1); r=random.Random(5)
    for i in range(9): x=-1.05+.2625*i; [sphere('b',(x,1.935,z),.036,bon if r.random()>.35 else boff,None,20) for z in (2.135,)]
    for j in range(4): [sphere('b',(sx*1.06,1.935,1.10+.27*j),.036,bon if r.random()>.3 else boff,None,20) for sx in (-1,1)]
    area('ml',(0,1.85,2.15),(0,0,1.0),1.9,26,(1,.82,.58),.08); area('ml2',(-1.0,1.85,1.5),(0,0,1.2),.1,7,(1,.82,.58),.9)
    box('tb',(0,1.62,.78),(2.5,.66,.045),M.wood,None,.006); [box('tl',(sx*1.18,1.62,.39),(.05,.6,.78),M.wood,None,.004) for sx in (-1,1)]; box('dr',(.75,1.33,.62),(.7,.04,.22),M.wood,None,.004)
    pc=m_plain('mann',(.52,.48,.40),.3,coat=.4,scale=14); hm=m_hair('wig',[(.02,.012,.008),(.05,.03,.018),(.03,.018,.01)],.4); 
    for i,(x,y,c) in enumerate(((-.88,1.66,(.30,.17,.05)),(-.48,1.76,(.012,.010,.010)),(.95,1.70,(.16,.02,.01)))):
        g=empty('mh',(x,y,.80),None,(0,0,[.4,-.1,-.5][i])); o_=sdf_obj('mann',lambda P:smin(smin(S.ell(P,(0,0,.27),(.078,.095,.118)),S.cap(P,(0,.01,.02),(0,.01,.2),.046),.03),smin(S.cap(P,(0,-.09,.285),(0,-.105,.25),.010),S.box(P,(0,.01,.012),(.085,.085,.014),.01),.02),.02),(-.13,-.15,-.01),(.13,.13,.42),.006,pc,g)
        wg=sdf_obj('wg',lambda P:np.maximum(np.abs(S.ell(P,(0,.012,.285),(.088,.104,.122)))-.003,-np.maximum(P[:,2]-.30,-9)*1-.0+np.clip(-(P[:,1]+.02),0,1)*3-.06),(-.12,-.14,.12),(.12,.14,.43),.006,None,g); h2=m_hair('wig%d'%i,[tuple(q*.6 for q in c),c,tuple(min(1,q*1.5) for q in c)],.4,tuple(q*.3 for q in c)); wg.data.materials.append(h2); fur(wg,14000,.20,h2,comb=(0,.3,-1),lift=.12,clump=.7,seed=i,segs=8,rad=.0004)
    for i in range(16): x=r.uniform(-.25,.7); y=r.uniform(1.42,1.8); c=[(.3,.02,.03),(.35,.25,.08),(.03,.03,.04),(.4,.36,.32)][i%4]; cyl('pot',(x,y,.803),(x,y,.803+r.uniform(.03,.13)),r.uniform(.012,.028),m_plain('pt%d'%i,c,.25,coat=.6,bump=0),None,bevel=.002)
    folding_chair((1.35,.75,0),2.2,M); cyl('st',(-.12,.72,0),(-.12,.72,.46),.03,M.met); cyl('st2',(-.12,.72,.46),(-.12,.72,.52),.19,m_plain('stm',(.20,.02,.03),.5,coat=.3),None,bevel=.015); crate((-1.75,.9,0),(.55,.5,.5),M,.1,M.card)
    cyl('ck',(1.95,1.2,0),(1.95,1.2,1.8),.02,M.met); [cyl('ch',(1.95,1.2,1.7),(1.95+.18*math.cos(a),1.2+.18*math.sin(a),1.82),.01,M.met) for a in (0,2.1,4.2)]; plane('pp',(2.185,.1,1.55),.56,.79,m_img('p41','tex/poster.png',.5),None,(PI/2,.05,-PI/2))
    area('amb',(0,-2.2,2.6),(0,1,1),1.5,1.6,(.5,.6,.9)); ircam((-1.65,-1.95,2.42),(.22,1.25,1.12),19,11)
    return {'mira':[((.05,1.02,0),180,'mirror',{'head':(10,0,0)}),((.10,.62,0),-32,'stare',{'head':(-8,0,0)}),((-.75,-.75,-.12),-32,'door',{'head':(-22,0,0),'neck':(-8,0,0)})]}
def cam5():
    M=base_mats(); w=m_wall('w5',(.055,.065,.075),(.10,.115,.125),1.8,.5,(.03,.022,.015),.8); corridor(13,2.2,2.6,M,w,m_floor('f5',(1.1,1.1,1.1),1.0,(.7,.8,.9)),m_wall('c5',(.07,.07,.07),(.12,.12,.12),1.5,.9,(.04,.025,.012),.8)); dm=m_plain('dm5',(.035,.05,.065),.4,scale=5,var=.6)
    door((-1.07,2.4,0),-PI/2,M,dm,ajar=.45); door((1.07,4.6,0),PI/2,M,dm); door((-1.07,6.6,0),-PI/2,M,dm); plane('p1',(1.085,1.9,1.55),.46,.65,m_img('p51','tex/missing.png',.5),None,(PI/2,.05,-PI/2)); plane('p2',(1.085,2.9,1.50),.46,.65,m_img('p52','tex/missing.png',.5),None,(PI/2,-.08,-PI/2)); plane('p2',(1.085,3.5,1.62),.46,.65,m_img('p53','tex/missing.png',.5),None,(PI/2,.02,-PI/2))
    k=N('pl'); tr=k.n('ShaderNodeBsdfTranslucent'); tr.inputs[0].default_value=(.55,.60,.62,1); t2=k.n('ShaderNodeBsdfTransparent'); gl=k.n('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value=.12; m1=k.n('ShaderNodeMixShader'); m1.inputs[0].default_value=.5; k.l(t2.outputs[0],m1.inputs[1]); k.l(tr.outputs[0],m1.inputs[2]); m2=k.n('ShaderNodeMixShader'); m2.inputs[0].default_value=.14; k.l(m1.outputs[0],m2.inputs[1]); k.l(gl.outputs[0],m2.inputs[2]); k.l(m2.outputs[0],k.out.inputs[0])
    for x0,y0,w_ in ((-1.05,5.2,.95),(.25,5.35,.8)):
        nx,nz=60,24; V=[(x0+w_*i/nx,y0+.05*math.sin(i*.9)+.025*math.sin(i*2.3+j*.3)*(j/nz),2.58-2.45*j/nz) for j in range(nz+1) for i in range(nx+1)]; Fc=[(j*(nx+1)+i,j*(nx+1)+i+1,(j+1)*(nx+1)+i+1,(j+1)*(nx+1)+i) for j in range(nz) for i in range(nx)]; me=bpy.data.meshes.new('ri'); me.from_pydata(V,[],Fc); me.materials.append(k.m); me.shade_smooth(); link(bpy.data.objects.new('ri',me))
    plane('ex',(0,10.85,2.28),.52,.20,m_img('exm5','tex/exit.png',.4,False,3.0)); point('exl',(0,10.3,2.15),16,(.1,1,.35),.05); al=box('al',(-1.03,4.0,2.28),(.10,.24,.16),m_emit('alm',(1,.04,.02),9),None,.01); point('all',(-.85,4.0,2.24),30,(1,.05,.02),.05)
    wh=empty('gur',(.62,3.2,0),None,(0,0,.4)); box('gb',(0,0,.72),(.52,1.5,.07),M.cream,wh,.02); [cyl('gl',(sx*.22,sy*.65,.05),(sx*.22,sy*.65,.7),.014,M.met,wh) for sx in (-1,1) for sy in (-1,1)]; [torus('gw',(sx*.22,sy*.65,.05),.045,.012,M.rub,wh,(0,PI/2,0)) for sx in (-1,1) for sy in (-1,1)]
    for i in range(5): cable([(-.9+.3*i,2.2,2.6),(-.8+.3*i,2.25,2.2-.1*i),(-.7+.3*i,2.3,1.9-.12*i)],.008,M.rub)
    area('amb',(0,-1.6,2.3),(0,3,1),1,1.3,(.4,.55,.8)); ircam((-.42,-1.35,2.38),(.05,3.6,.98),20,13)
    return {'mira':[((.05,7.4,0),-3,'stand',None),((-.28,3.55,0),-6,'stare',{'head':(-6,0,0)}),((-.05,.05,0),-12,'door',{'head':(-26,0,0),'neck':(-8,0,0)})]}
def cam6():
    M=base_mats(); g=N('galva'); g.bsdf(Metallic=.9); vo=g.n('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value=14; g.l(g.coord(),vo.inputs['Vector']); c=g.ramp(vo.outputs[1],[(.2,G3(.16)),(.8,G3(.34))]); ru=g.ramp(g.noise(2.6,9,.72,.6),[(.48,G3(0)),(.68,G3(1))]); g.l(g.mix(ru,c,(.075,.032,.014)),g.b.inputs['Base Color']); g.l(g.math('SUBTRACT',.9,g.math('MULTIPLY',ru,.8)),g.b.inputs['Metallic']); g.l(g.math('ADD',.28,g.math('MULTIPLY',ru,.5)),g.b.inputs['Roughness']); g.bump(g.noise(5,5),.5,.02); gm=g.m
    W=1.25;H=1.0;L=9
    for i in range(9):
        y=-.8+i*1.0; 
        for (p,w,h,r) in (((0,y+.5,0),W,.985,(0,0,0)),((0,y+.5,H),W,.985,(PI,0,0)),((-W/2,y+.5,H/2),.985,H,(PI/2,0,PI/2)),((W/2,y+.5,H/2),.985,H,(PI/2,0,-PI/2))): plane('d',p,w,h,gm,None,r)
        for (c,s) in (((0,y,.012),(W,.05,.024)),((0,y,H-.012),(W,.05,.024)),((-W/2+.012,y,H/2),(.024,.05,H)),((W/2-.012,y,H/2),(.024,.05,H))): box('br',c,s,M.steel,None,.004)
        for q in range(6): [sphere('rv',(-W/2+.12+q*.2,y,z),.012,M.met,None,10) for z in (.026,H-.026)]; [sphere('rv',(sx*(W/2-.026),y,.10+q*.16),.012,M.met,None,10) for sx in (-1,1)]
    fe=empty('fan',(0,6.6,H/2)); torus('fr',(0,0,0),.44,.03,M.steel,fe,(PI/2,0,0)); cyl('fh',(0,-.06,0),(0,.06,0),.07,M.dark,fe); 
    for i in range(5): b=box('fb',(.0,0,0),(.40,.012,.17),M.steel,fe,.004); a=i*2*PI/5+.3; b.rotation_mode='QUATERNION'; b.matrix_local=Matrix.Rotation(a,4,'Y')@Matrix.Translation((.24,0,0))@Matrix.Rotation(.55,4,'X')
    area('bk',(0,7.7,.5),(0,0,.45),.9,150,(.70,.85,1)); area('gr',(.2,2.9,.97),(.2,2.9,0),.35,7,(1,.78,.48)); area('gr2',(-.2,.9,.97),(-.1,1.1,0),.3,2.2,(1,.78,.48)); area('fr',(0,-.9,.8),(0,2,.4),.3,1.5,(.6,.75,1)); r=random.Random(6)
    for i in range(6): x=-.52+.05*i; cable([(x,-1,.03),(x+.05*math.sin(i),1.5,.03),(x+.10,3.6,.03),(x-.02,6.2,.03)],.014-.001*i,[M.rub,m_plain('cr%d'%i,(.25,.02,.02),.4,bump=0),M.rub][i%3])
    for i in range(26): sphere('db',(r.uniform(-.5,.5),r.uniform(.2,5),.012),r.uniform(.006,.022),M.crate,None,8)
    ew=N('eau'); ew.bsdf(Roughness=.045,Coat_Weight=1.); ew.b.inputs['Base Color'].default_value=(.004,.0045,.004,1); ew.bump(ew.math('ADD',ew.noise(3.4,4,.5,.4),ew.math('MULTIPLY',ew.noise(11,4,.5,.3),.35)),.32,.05); plane('eau',(0,3.4,.165),1.25,9.6,ew.m,None,(0,0,0))
    ircam((.12,-.62,.66),(-.02,3,.40),20,1.6)
    return {'rat':[((.02,4.3,-.02),6,'stand',{'chest':(14,0,0)}),((-.06,2.35,-.02),8,'crawl',{'head':(-10,0,0)}),((.0,.78,-.20),4,'crawl',{'head':(-6,-14,0),'neck':(-6,0,0)})]}
def cam7():
    M=base_mats(); w=m_wall('w7',(.07,.07,.06),(.12,.12,.10),2.,.7); plane('f',(0,1,0),8,9,m_floor('f7',(1,1,1),.6,(.8,.85,.8)),None,(0,0,0)); plane('w',(0,4.4,1.4),7,2.9,w); plane('w',(-2.7,1,1.4),8,2.9,w,None,(PI/2,0,PI/2)); plane('w',(2.7,1,1.4),8,2.9,w,None,(PI/2,0,-PI/2)); plane('c',(0,1,2.75),8,9,M.black,None,(PI,0,0)); vm=m_img('vm','tex/vhs.png',.4,False,0,(1,1,1),0,False,.2); r=random.Random(8)
    def shelf(c,rz,L):
        e=empty('she',c,None,(0,0,rz)); [box('up',(sx*(L/2),0,1.15),(.035,.32,2.3),M.steel,e,.003) for sx in (-1,0,1)]
        for j in range(6):
            z=.10+.38*j; box('sb',(0,0,z),(L,.32,.02),M.steel,e,.003)
            for seg in range(2):
                n=int(L/2/.026)-2; x0=-L/2+.03 if seg==0 else .03
                i=0
                while i<n:
                    if r.random()<.06: i+=r.randint(2,6); continue
                    x=x0+i*.026+.012; tl=r.choice([0]*9+[.12,-.1]); b=box('v',(x,-.02+r.uniform(-.012,.012),z+.107),(.0245,.185,.190),vm,e,0,(0,tl,0)); u=r.random()*.98; ul=b.data.uv_layers.new(); [setattr(ul.data[k],'uv',(u+.0125*(b.data.vertices[b.data.loops[k].vertex_index].co.x>0),b.data.vertices[b.data.loops[k].vertex_index].co.z/.19+.5)) for k in range(len(ul.data))]; i+=1
        return e
    shelf((-1.0,4.05,0),0,3.0); shelf((1.75,3.6,0),-.32,1.9); shelf((-2.45,2.0,0),PI/2,3.2); shelf((2.45,1.2,0),-PI/2,2.6)
    tc=empty('cart',(1.15,2.05,0),None,(0,0,-.55)); [box('cs',(0,0,z),(.75,.52,.03),M.dark,tc,.005) for z in (.25,.85)]; [cyl('cp',(sx*.35,sy*.23,.06),(sx*.35,sy*.23,1.0),.014,M.met,tc) for sx in (-1,1) for sy in (-1,1)]; t=empty('tv',(0,0,1.09),tc); tv(t,'tex/snow.png',(M.cream,M.dark,M.met),.62,.46,.42,3.0); sl=area('tvl',(0,-.30,1.09),(0,-2,.7),.4,30,(.72,.86,1),.32,tc); box('vcr',(0,-.02,.93-.62),(.42,.32,.09),M.black,tc,.005)
    for i in range(26): a=r.uniform(-1.7,1.6); y=r.uniform(-.6,2.6); b=box('vf',(a,y,.014+.02*(i%2)),(.187,.103,.025),M.dark,None,.002,(0,r.uniform(-.06,.06),r.uniform(0,6))); tube('bd',[(a,y,.03),(a+r.uniform(-.3,.3),y+.2,.05),(a+r.uniform(-.4,.4),y-.2,.02),(a+.3,y+.1,.012)],.004,M.rub,None,res=1) if i%4==0 else None
    crate((-1.65,.75,0),(.55,.45,.36),M,.3,M.card); crate((-1.6,.8,.36),(.42,.36,.28),M,-.1,M.card); folding_chair((.45,1.35,0),-.5,M); neon((-.6,1.8,2.68),1.2,M,16,(.80,.95,1),'y'); area('amb',(0,-1.8,2.6),(0,2,1),1.5,2.5,(.5,.6,.85)); ircam((-1.45,-1.95,2.45),(.25,2.1,.98),19,11)
    return {'audi':[((-.10,2.55,0),-22,'stand',None),((-.10,2.55,0),-24,'stare',{'head':(-6,0,0)}),((-.72,-.72,0),-28,'glass',{'head':(-26,0,0),'neck':(-12,0,0)})]}
CAMS={1:cam1,2:cam2,3:cam3,4:cam4,5:cam5,6:cam6,7:cam7}
if __name__=='__main__':
    import sys,time
    for n in map(int,sys.argv[1].split(',')):
        t=time.time(); reset(); sp=CAMS[n](); render(f'out/c{n}_empty.png',480,270,10); print('cam',n,time.time()-t,flush=True)
        for k,l in sp.items():
            p=BUILD[k](detail=.5)
            for i,(loc,rz,pose,ex) in enumerate(l): place(p,k,loc,rz,pose,ex); render(f'out/c{n}_{k}{i}.png',480,270,10)
            show(p,False); print(k,time.time()-t,flush=True)
