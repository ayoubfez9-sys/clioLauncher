import render_all as ra; from render_all import *
from silbon import build_silbon,pose_silbon,ground,tree_
BS=B(-64,42,-29,29)
def office_s():
    if have([f'o_sil{i}' for i in range(4)]): return
    reset(); o=build_office(); office_cam()
    for k in ('shutL','shutR','vshut'):
        for x in o[k].children: x.hide_render=True
    p=build_silbon(); setl(o,desk=.75,scr=1,blk=2.2)
    area('mo',(-2.4,.3,2.2),(0,.2,1.2),.5,34,(.42,.58,1)); area('fc',(.15,-1.35,.55),(-.1,.2,1.6),.25,3.0,(.80,.88,1)); area('bk',(1.4,1.5,2.4),(-.2,.3,1.6),.4,20,(1,.62,.32))
    for i,(ps,loc,rz,dz) in enumerate((('enter',(-1.22,.72,0),30,0),('one',(-.30,.46,0),6,.22),('two',(-.12,.12,0),2,.40),('three',(.02,-.10,0),-2,.33))):
        p['root'].location=loc; p['root'].rotation_euler=(0,0,math.radians(rz)); pose_silbon(p,ps); ground(p); p['root'].location.z-=dz; p['sackF'].location.z+=dz; bpy.context.view_layer.update(); hw=p['head'].matrix_world@Vector((0,-.08,.06)); print(ps,hw,(hw-Vector((0,-1.5,1.3))).length,flush=True); shot(f'o_sil{i}',PW,PH,48,BS)
def cams_s():
    for n,loc,rz,pw in ((3,(.06,6.3,0),0,34),(5,(.06,5.7,0),0,34)):
        if have([f'c{n}_silbon0']): continue
        reset(); CAMS[n](); p=build_silbon(.5); p['root'].location=loc; pose_silbon(p,'walk'); ground(p); area('sb',(loc[0]-.3,loc[1]+1.6,2.3),(loc[0],loc[1],1.5),.5,pw,(.5,.7,1)); area('sf',(loc[0]+.5,loc[1]-1.6,2.4),(loc[0],loc[1],1.6),.3,5,(.85,.9,1)); shot(f'c{n}_silbon0',960,540,40)
def mask():
    if have(['mask']): return
    reset(); fe=m_plain('mf',(.10,.058,.030),.95,scale=30,bump=.9,var=.6); st=m_plain('ms',(.30,.24,.15),.8,scale=30); hm=m_hair('mh',[(.10,.055,.026),(.19,.11,.055),(.06,.034,.017)],.7,(.02,.01,.005))
    def hole(P): return -smax(-S.ell(P,(-.0285,.095,.003),(.0325,.08,.0295),(0,-.10,0)),-S.ell(P,(.0285,.095,.003),(.0325,.08,.0295),(0,.10,0)),.014)
    def f(P):
        d=np.abs(S.ell(P,(0,.015,0),(.125,.085,.115)))-.004
        d=smax(d,-(hole(P)+(vnoise(P,90)-.5)*.004),.003)
        m=np.maximum(np.abs(P[:,2]+.056)-.0028,np.abs(P[:,0])-.030); return np.maximum(np.maximum(d,-m),-(P[:,1]-.0))
    o=sdf_obj('mk',f,(-.14,0,-.13),(.14,.12,.13),.0016,fe,None)
    fur(o,60000,.010,hm,lambda P:(hole(P)>.001)*1.0,comb=(0,0,-1),lift=.7,rad=.00016,clump=.5)
    for sx in (-1,1):
        for i in range(16):
            a=i/16*2*PI; x=sx*.0285+math.cos(a)*.0365; z=.003+math.sin(a)*.0335
            if sx*x<.014: continue
            tube('stc',[(x-math.cos(a)*.0022,.083,z-math.sin(a)*.0022),(x,.0805,z),(x+math.cos(a)*.0028,.083,z+math.sin(a)*.0028)],.00055,st)
    area('i',(0,.40,.02),(0,0,0),.30,.55,(.75,.85,1)); area('i2',(-.05,-.05,-.09),(0,.08,0),.05,.012,(1,.8,.6)); c=camera((0,0,.002),(0,1,.002),24); c.data.dof.use_dof=True; c.data.dof.focus_distance=1.1; c.data.dof.aperture_fstop=5.6; c.data.clip_start=.002
    shot('mask',1280,720,60,alpha=True)
def jump_s():
    if have([f'j_silbon{i}' for i in range(11)]): return
    reset(); p=build_silbon(); r=random.Random(4); pose_silbon(p,'lunge'); ground(p); hc=Vector((0,-.075,.030)); area('top',(-.7,-1.7,.55),(0,0,0),.25,24,(.80,.90,1)); area('und',(.25,-1.2,-.9),(0,0,0),.2,26,(1,.86,.68)); area('rr',(1.1,.5,.4),(0,0,0),.4,50,(1,.12,.05)); area('rl',(-1.2,.6,.1),(0,0,0),.4,50,(.25,.45,1)); camera((0,-1,0),(0,0,0),24); cam=bpy.context.scene.camera; base={q:tuple(p[q].rotation_euler) for q in ('head','neck','chest','shL','shR','elL','elR')}; jb=p['jaw'].rotation_euler[0]
    for i in range(11):
        u=min(1,i/6); e=u**1.7; sh=i>=6
        for q,b in base.items(): a=.10 if sh else .035; p[q].rotation_euler=tuple(x+r.uniform(-a,a)*(1.5 if q=='head' else .6) for x in b)
        if i<3:
            for q in ('shL','shR'): p[q].rotation_euler=(p[q].rotation_euler[0]*(.45+.2*i),p[q].rotation_euler[1],p[q].rotation_euler[2])
        p['jaw'].rotation_euler=(jb*(.2+.8*min(1,i/5))*(1+(r.uniform(-.12,.12) if sh else 0)),0,0); bpy.context.view_layer.update(); hw=p['head'].matrix_world@hc; D=1.9+(.33-1.9)*e; cam.location=hw+Vector((r.uniform(-.03,.03)*u,-D,-.10*u)); cam.rotation_quaternion=((hw+Vector((0,0,-.01))-cam.location).to_track_quat('-Z','Y'))@Euler((0,0,r.uniform(-.10,.10)*u)).to_quaternion()
        for l in bpy.data.objects:
            if l.type=='LIGHT':
                if 'o0' not in l: l['o0']=list(l.location)
                l.location=hw+Vector(l['o0'])
        shot(f'j_silbon{i}',854,480,26,alpha=True)
if __name__=='__main__':
    for f in (mask,office_s,cams_s,jump_s):
        try: f()
        except Exception: import traceback; traceback.print_exc()
    print('FINI SILBON')
