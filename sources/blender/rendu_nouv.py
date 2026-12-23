import sys,time; W0=sys.argv[1:]; sys.argv=['x']
from render_all import *
import nouveaux as NV; from nmlib import strands
rad=math.radians
def yeux(p,k=6.,r=.0045):
    for c in p['yeux']: sphere('oeil_l',c,r,m_emit('ol%d'%int(k*10),(1,.93,.80),k),p['head'],14)
def rot(p,**a):
    for k,v in a.items(): p[k].rotation_euler=tuple(rad(q) for q in v)
def poils(p,parts=('chest','neck','hips'),n=9000,L=(.12,.34),mat=None):
    for k in parts:
        o=[x for x in p[k].children if x.type=='MESH' and x.name.split('.')[0] in('corps','col','bas')]
        if not o: continue
        o=o[0]; me=o.data; V=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',V); V=V.reshape(-1,3); N_=np.empty(len(V)*3,np.float32); me.vertices.foreach_get('normal',N_); N_=N_.reshape(-1,3); q=np.random.RandomState(3); ii=q.randint(0,len(V),n if k=='chest' else n//2); strands('pl',V[ii],N_[ii],q.uniform(*L,len(ii)),mat,p[k],rad=.0009,K=12,wav=.005,clump=40,seed=4,lead=.35,fall=.9)
def meches(p,mat,r=.0011):
    P=p['meches']; hc=bpy.data.hair_curves.new('m'); hc.add_curves([22]*len(P)); hc.attributes['position'].data.foreach_set('vector',P.reshape(-1)); ra=hc.attributes.new('radius','FLOAT','POINT'); ra.data.foreach_set('value',np.full(len(P)*22,r,np.float32)); hc.materials.append(mat); link(bpy.data.objects.new('mm',hc),p['head'])
def make(w):
    p=getattr(NV,'build_'+w)(); noir=m_hair('phn',[(.012,.011,.010),(.040,.035,.031),(.022,.019,.017)],.45,(.008,.006,.005))
    if w=='cerf': poils(p,mat=noir); meches(p,m_plain('bande',(.016,.013,.011),.35,bump=0),.0016)
    if w=='cheval': meches(p,m_hair('cr2',[(.012,.011,.010),(.034,.030,.027)],.35))
    if w=='corbeau':
        pl=NV.m_plume(); r=random.Random(4)
        for k,n,L in (('chest',1500,.20),('neck',420,.24),('hips',700,.20)):
            o=[x for x in p[k].children if x.type=='MESH' and x.name.split('.')[0] in('corps','col','bas')][0]; me=o.data; A=NV.Plumes(5)
            for _ in range(n): v=me.vertices[r.randrange(len(me.vertices))]; nn=v.normal; A.add(v.co,Vector((nn.x*.4,nn.y*.4,-1))+nn*(.12 if k!='neck' else .6),nn,L*r.uniform(.8,1.25),.050 if k!='neck' else .032,curl=-.03+.08*r.random(),rag=.5)
            A.obj('pl_'+k,pl,p[k])
    return p
def fauteuil(p,loc,rz): p['root'].location=loc; p['root'].rotation_euler=(0,0,rad(rz)); bpy.context.view_layer.update()
def ghost():
    if have(['o_ghostd','o_ghostn']): return
    reset(); o=build_office(); office_cam()
    for k in ('shutL','shutR','vshut'):
        for x in o[k].children: x.hide_render=True
    p=make('cerf'); fauteuil(p,(1.02,.52,-.93),-24); rot(p,hips=(-10,0,0),chest=(26,-5,0),neck=(26,0,0),head=(16,16,8),shL=(6,8,0),elL=(-10,0,0),shR=(10,-10,0),elR=(-8,0,0),hpL=(-90,-9,0),hpR=(-86,12,0),knL=(12,0,0),knR=(16,0,0)); p['jaw'].rotation_euler=(rad(24),0,0); bpy.context.view_layer.update(); setl(o,desk=1,scr=1); shot('o_ghostd',PW,PH,48,BG); setl(o,neon=1); shot('o_ghostn',PW,PH,40,BG)
def titre():
    if not have([f't_{i}' for i in range(4)]):
        reset(); p=make('cerf'); yeux(p,7.); rot(p,chest=(16,0,0),neck=(12,0,0)); area('k',(-1.7,-1.5,2.75),(.05,-.2,2.0),.25,46,(1,.90,.78)); area('r',(1.5,1.0,2.9),(0,0,2.1),.4,70,(.45,.62,1)); area('f',(1.5,-2.2,1.2),(0,0,1.9),1.0,1.6,(.5,.65,1))
        V=[dict(head=(-16,7,10),jaw=5),dict(head=(-22,24,4),jaw=30),dict(head=(-8,-14,-34),jaw=3),dict(head=(-30,3,2),jaw=17,neck=(20,0,0),chest=(26,0,0))]
        for i,v in enumerate(V):
            v=dict(v); j=v.pop('jaw'); rot(p,**v); p['jaw'].rotation_euler=(rad(j),0,0); bpy.context.view_layer.update()
            if i==0: hw=p['head'].matrix_world@Vector((0,-.12,.0)); camera((hw.x-.52,hw.y-1.75,hw.z-.16),(hw.x-.40,hw.y,hw.z+.06),33)
            shot(f't_{i}',1280,720,60 if i==0 else 42)
    if not have(['t_group']):
        reset(); cam1()
        for w,loc,rz,R in (('cerf',(-1.30,2.15,.42),-14,dict(chest=(14,0,0),neck=(12,0,0),head=(-14,6,0))),('cheval',(-.45,2.60,.42),-6,dict(chest=(10,0,0),neck=(8,0,0),head=(-10,-10,0))),('corbeau',(.55,2.45,.42),6,dict(chest=(12,0,0),neck=(8,0,0),head=(-10,9,-8),shL=(14,7,0),elL=(-34,0,0),shR=(14,-7,0),elR=(-34,0,0))),('noye',(1.35,1.55,.10),22,dict(chest=(52,0,0),neck=(-34,0,0),head=(-20,8,0),shL=(-46,0,0),shR=(-42,0,0),elL=(-12,0,0),elR=(-14,0,0)))):
            p=make(w); yeux(p,5.,.006); fauteuil(p,loc,rz); rot(p,**R)
            if w in('cerf','cheval'): rot(p,shL=(-6,5,0),shR=(-6,-5,0),elL=(-8,0,0),elR=(-8,0,0))
        M=base_mats(); folding_chair((-.05,.55,.0),PI,M); spot('chs',(-.05,-.2,4.3),(-.05,.55,.3),900,26,.35,(1,.92,.80),.05); [setattr(l.data,'energy',l.data.energy*.16) for l in bpy.data.objects if l.type=='LIGHT' and not l.name.startswith('chs')]; spot('grp',(0,-2.6,3.6),(0,2.2,1.4),150,60,.7,(1,.90,.78),.06); camera((-.1,-3.1,1.35),(-.02,2.0,1.35),25); shot('t_group',1280,720,48)
def faces():
    for w,k,fd,R,j in (('cerf','bobo',1.02,dict(head=(-10,8,0)),34),('cheval','mira',.98,dict(head=(-6,-10,0)),34),('noye','rat',.52,dict(head=(-10,9,30)),9),('corbeau','audi',1.05,dict(head=(-12,-9,0)),28)):
        if have([f'j_{k}8']): continue
        reset(); p=make(w); yeux(p,9.,.006); rot(p,**R); p['jaw'].rotation_euler=(rad(j),0,0); bpy.context.view_layer.update(); hw=p['head'].matrix_world@Vector((0,-.10,-.06)); area('top',hw+Vector((-.7,-1.5,.75)),hw,.25,30,(1,.95,.88)); area('und',hw+Vector((.35,-1.3,-.8)),hw,.2,12,(1,.82,.66)); area('rr',hw+Vector((1.1,.5,.4)),hw,.4,34,(1,.30,.18)); area('rl',hw+Vector((-1.2,.6,.2)),hw,.4,38,(.40,.58,1)); camera(hw+Vector((.02,-fd,-.03)),hw+Vector((0,0,.0)),24,.05); shot(f'j_{k}8',854,480,40,alpha=True)
    icone()
def icone():
    if have(['icone']): return
    reset(); p=make('cerf'); yeux(p,9.,.0055); rot(p,chest=(16,0,0),neck=(12,0,0),head=(-20,5,24)); p['jaw'].rotation_euler=(rad(9),0,0); bpy.context.view_layer.update(); hw=p['head'].matrix_world@Vector((0,-.12,.02)); area('k',hw+Vector((-1.5,-1.3,.8)),hw,.25,40,(1,.90,.78)); area('r',hw+Vector((1.4,1.1,.8)),hw,.4,70,(.45,.62,1)); area('f',hw+Vector((1.3,-1.8,-.7)),hw,1.0,2.4,(.5,.65,1)); camera(hw+Vector((-.10,-1.30,-.06)),hw+Vector((.0,0,.03)),52); shot('icone',720,720,64)
def cams():
    for n in (6,2,3,4):
        if not have([f'c{n}']): reset(); CAMS[n](); shot(f'c{n}',960,540,40)
def prof():
    import runpy
    src=open('/home/claude/b3d/rt/depth.py').read().split("reset(); o=build_office()")[0]; g=dict(globals()); exec(src,g)
    for n in (2,6): g['reset'](); g['C'].CAMS[n](); g['dep'](f'c{n}',960,540)
for f in W0 or ('cams','prof','titre','faces','ghost'):
    try: globals()[f]()
    except Exception: import traceback; traceback.print_exc()
print('FINI NOUV',flush=True)
