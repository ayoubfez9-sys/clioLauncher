"""Le Corbeau : un crâne au bout d'un manteau de plumes, derrière la vitre."""
from nm2lib import *
def m_os(name='os',dark=None):
    k=N(name); k.bsdf(Roughness=.50,Coat_Weight=.15); c=k.ramp(k.noise(9,9,.7,.5),[(.28,(.17,.125,.080)),(.50,(.42,.36,.27)),(.74,(.60,.54,.44))]); su=k.ramp(k.noise(13,3,.5,2.6),[(.492,G3(0)),(.5,G3(1)),(.508,G3(0))]); c=k.mix(k.math('MULTIPLY',su,.6),c,(.035,.022,.013))
    if dark: t=k.n('ShaderNodeTexCoord'); s=k.n('ShaderNodeSeparateXYZ'); k.l(t.outputs['Object'],s.inputs[0]); h=k.math('ADD',k.math('MULTIPLY',s.outputs[1],-1.),k.math('MULTIPLY',k.math('SUBTRACT',k.noise(26,7),.5),.10)); f=k.ramp(h,[(dark[0],G3(0)),(dark[1],G3(1))]); c=k.mix(f,c,(.020,.016,.014)); k.l(k.math('SUBTRACT',.5,k.math('MULTIPLY',f,.26)),k.b.inputs['Roughness'])
    k.l(c,k.b.inputs['Base Color']); k.bump(k.math('SUBTRACT',k.math('MULTIPLY',k.noise(80,6),.5),k.math('MULTIPLY',su,.6)),.4,.002); return k.m
def m_plume():
    k=N('plume'); k.bsdf(Roughness=.58,Coat_Weight=.10); k.b.inputs['Coat Roughness'].default_value=.3; t=k.n('ShaderNodeTexCoord'); s=k.n('ShaderNodeSeparateXYZ'); k.l(t.outputs['UV'],s.inputs[0]); u=k.math('ABSOLUTE',k.math('SUBTRACT',s.outputs[0],.5)); w=k.math('SINE',k.math('MULTIPLY',k.math('ADD',s.outputs[1],k.math('MULTIPLY',u,-.35)),420.)); ra=k.ramp(u,[(.035,G3(1)),(.06,G3(0))])
    c=k.ramp(k.noise(3,6,.6,.3),[(.3,(.010,.010,.012)),(.7,(.034,.034,.040))]); k.l(k.mix(ra,c,(.10,.085,.070)),k.b.inputs['Base Color']); k.bump(k.math('ADD',k.math('MULTIPLY',w,.35),k.math('MULTIPLY',ra,1.5)),.55,.002); return k.m
class Plumes:
    def __init__(s,seed=1): s.V=[];s.F=[];s.U=[]; s.r=random.Random(seed)
    def add(s,root,d,n,L,W,curl=.10,droop=.0,rag=.25,seg=12):
        r=s.r; d=Vector(d).normalized(); n=Vector(n); n=(n-d*n.dot(d)).normalized(); x=d.cross(n); root=Vector(root); b=len(s.V); cut=[(r.uniform(.25,.95),r.choice((-1,1)),r.uniform(.3,1.)*rag) for _ in range(4)]; tw=r.uniform(-.25,.25)
        for i in range(seg+1):
            t=i/seg; w=W*.5*min(1,(t*5+.18))*(1-max(0,(t-.62)/.38)**2.2)+.0008; c=root+d*L*t+n*(curl*L*(t*t))+Vector((0,0,-droop*L*t*t))
            xx=(x*math.cos(tw*t)+n*math.sin(tw*t))
            for j,u in enumerate((-1,-.5,0,.5,1)):
                k=1.
                for ct,sd,am in cut:
                    if u*sd>0 and abs(t-ct)<.045: k=1-am*abs(u)
                s.V.append(tuple(c+xx*w*u*k-n*abs(u)*w*.22-d*L*.05*abs(u)*(t>.0)*-1)); s.U.append((.5+.5*u,t*L/.5))
            if i<seg:
                for j in range(4): a=b+i*5+j; s.F.append((a,a+1,a+6,a+5))
    def obj(s,name,mat,par=None):
        me=bpy.data.meshes.new(name); me.from_pydata(s.V,[],s.F); ul=me.uv_layers.new(); L=np.empty(len(me.loops),np.int32); me.loops.foreach_get('vertex_index',L); ul.data.foreach_set('uv',np.array(s.U,np.float32)[L].reshape(-1)); me.materials.append(mat); me.shade_smooth(); return link(bpy.data.objects.new(name,me),par)
def crane(P):
    x=np.abs(P[:,0]); q=np.stack([x,P[:,1],P[:,2]],1); d=S.ell(P,(0,.048,.022),(.060,.080,.058)); d=smin(d,S.ell(P,(0,-.030,.014),(.038,.050,.034)),.022)
    t=np.clip((-P[:,1]-.030)/.310,0,1); top=.040-.004*t-.066*t**3.2; bot=-.020-.002*t-.034*t**7; w=.031*(1-t)**.72+.0030; h=np.maximum((top-bot)/2,.0025); c=(top+bot)/2; bk=(np.sqrt((P[:,0]/w)**2+((P[:,2]-c)/h)**2)-1)*np.minimum(w,h)*.85; bk=np.maximum(np.maximum(bk,P[:,1]+.030),-(P[:,1]+.342)); d=smin(d,bk,.016)
    d=smax(d,-S.ell(q,(.030,-.112,.012),(.020,.030,.0088),(.10,0,0)),.003); d=smax(d,-S.ell(q,(.0475,-.0180,.0290),(.0300,.0325,.0300),(0,0,.6)),.004); d=smin(d,S.cap(q,(.010,-.052,.044),(.040,.012,.066),.0075),.010)
    return smin(d,chain(q,[(.027,-.058,-.020),(.047,.0,-.024),(.050,.052,-.022)],[.0045,.0040,.0050],.004),.005)
def machoire(P):
    q=np.stack([np.abs(P[:,0]),P[:,1],P[:,2]],1); d=chain(q,[(.046,.050,-.004),(.036,-.020,-.012),(.016,-.110,-.008),(.0,-.200,-.004),(.0,-.318,.000)],[.0070,.0095,.0095,.0095,.0030],.012); return np.maximum(d,P[:,2]-.004)
if __name__=='__main__':
    reset(); K=mats(); r=random.Random(3); cam=Vector((.03,-2.00,1.40)); os_=m_os('os',(.23,.36)); pl=m_plume(); skin=m_plain('peaun',(.022,.019,.018),.6,scale=14,var=.6,bump=.8); pat=m_plain('patte',(.055,.047,.042),.45,scale=30,var=.6,bump=.9,coat=.3); grf=m_plain('serre',(.012,.010,.009),.15,coat=.9)
    H=empty('tete',(.0,.06,1.86),None,(math.radians(37),math.radians(10),math.radians(1))); H.scale=(1.95,)*3
    sdf_obj('crane',lambda P:crane(P)+(fbm(P,30)-.5)*.0028,(-.08,-.36,-.07),(.08,.15,.10),.0021,os_,H,smooth=1); J=empty('mach',(0,.0,-.034),H,(math.radians(5),0,0)); sdf_obj('machb',lambda P:machoire(P)+(fbm(P,30)-.5)*.0024,(-.07,-.34,-.04),(.07,.07,.02),.0021,os_,J,smooth=1)
    for s in (-1,1):
        for i in range(14): a=i/14*2*PI; box('scl',(s*(.0420+.006*math.cos(a)-.004*math.sin(a)),-.0195+math.cos(a)*.0165,.028+math.sin(a)*.0170),(.0030,.0085,.0065),os_,H,.001,(a,0,s*.40))
        sphere('creux',(s*.024,-.010,.024),.0262,K['void'],H,24); c=Vector((s*.0400,-.0215,.0290)); a=aim(H,c,cam).normalized(); sphere('pt',tuple(c+a*.009),.0027,m_emit('pte',(1,.93,.82),4.),H,12)
    bpy.context.view_layer.update(); M=H.matrix_world; nk=M@Vector((0,.095,-.005)); C=Vector((0,.58,1.02)); RR=Vector((.38,.30,.80))
    def corps(P): return smin(S.ell(P,tuple(C),tuple(RR)),chain(P,[tuple(nk),(0,.36,1.86),(0,.54,1.70)],[.080,.150,.24],.05),.10)
    sdf_obj('corps',corps,(-.47,.05,.40),(.47,.97,2.05),.016,skin); PL=Plumes(4)
    def surf(p):
        q=np.array([p],np.float32)
        for _ in range(14):
            d=corps(q); g=np.stack([corps(q+np.array(v,np.float32)*.004)-d for v in np.eye(3)],1); g/=np.linalg.norm(g,axis=1)[:,None]+1e-6; q=q-g*d[:,None]
        return Vector([float(v) for v in q[0]]),Vector([float(v) for v in g[0]])
    for i in range(int(2300)):
        th=r.uniform(-2.0,2.0); z=r.uniform(.62,1.92); p,n=surf((math.sin(th)*.45,.50-math.cos(th)*.42,z)); up=max(0,(p.z-1.52)/.4); d=Vector((n.x*.5,n.y*.4,-1))+n*(.10+.32*up)+Vector((r.uniform(-.22,.22),0,0)); L=(.16+.10*r.random())*(1+.35*up); PL.add(p+n*.004*r.random(),d,n,L,.052-.022*up,curl=-.05+.12*r.random(),rag=.5)
    for i in range(420):   # collerette hérissée
        a=r.uniform(-PI,PI); f=r.uniform(0,.8); c=nk.lerp(Vector((0,.36,1.84)),f); n=Vector((math.sin(a),-math.cos(a)*.7,.35)); p=c+n.normalized()*(.085+.075*f)*.85; PL.add(p,n*.75+Vector((0,.30,-.85+.5*r.random())),n,r.uniform(.18,.36),.030,curl=.10,rag=.7)
    for s in (-1,1):
        sh,el,wr=Vector((s*.30,.58,1.78)),Vector((s*.62,.60,1.74)),Vector((s*.80,.22,2.12)); limb('aile',[tuple(sh),tuple(el),tuple(wr)],[.075,.050,.032],skin,.010,.05,.012,12)
        for k in range(10): t=k/9; b=wr.lerp(el,.10*t); d=Vector((s*(.62-.62*t),-.10+.02*k,-.86-.1*t)); PL.add(b+Vector((0,.010*k,0)),d,(0,-1,.05),1.16-.16*abs(t-.35),.115,curl=-.06,rag=.6,seg=18)
        for k in range(12): t=k/11; b=wr.lerp(el,.15+.85*t).lerp(el.lerp(sh,max(0,t-.6)*2),.5); PL.add(b+Vector((0,.05,0)),(s*(-.05-.12*t),.05,-1),(0,-1,0),.80-.08*t,.115,curl=-.05,rag=.5,seg=16)
        for row,(L,W,dy) in enumerate(((.34,.075,-.02),(.22,.060,-.035),(.13,.045,-.045))):
            for k in range(26):
                t=k/25; b=(wr.lerp(el,t*1.6) if t<.62 else el.lerp(sh,(t-.62)/.38)); PL.add(b+Vector((0,dy,.012*row)),(s*(.38-.75*t)+r.uniform(-.1,.1),-.06,-1),(0,-1,.15),L*r.uniform(.85,1.15),W,curl=-.03,rag=.5)
        for k in range(26): t=k/25; b=wr.lerp(el,t*1.6) if t<.62 else el.lerp(sh,(t-.62)/.38); PL.add(b+Vector((0,-.02,.03)),(s*.5,-.2,.35-.5*t),(0,-.6,.8),.09,.034,rag=.5)
    PL.obj('plumes',pl)
    W=m_wall('mur',((.12,.115,.10),(.20,.19,.165)),1.8); fr=m_plain('cadre',(.10,.095,.088),.45,var=.5,scale=9); X,Z0,Z1=.92,.80,2.26; WY=-.46
    box('mg',(-X-1.5,WY-.02,1.4),(3.,.14,2.9),W,bevel=0); box('md',(X+1.5,WY-.02,1.4),(3.,.14,2.9),W,bevel=0); box('mh',(0,WY-.02,Z1+.5),(2*X,.14,1.),W,bevel=0); box('mb',(0,WY-.02,Z0-.5),(2*X,.14,1.),W,bevel=0)
    for s in (-1,1): box('f',(s*(X-.02),WY-.10,(Z0+Z1)/2),(.06,.05,Z1-Z0+.06),fr,bevel=.006)
    for z in (Z0,Z1): box('f',(0,WY-.10,z),(2*X+.02,.05,.06),fr,bevel=.006)
    camera(cam,(.0,0,1.53),33,-.03); torch(cam,(.0,.1,1.60),150,58,1.,(-.36,.05,.20)); area('fd',(.9,1.7,2.4),(0,.4,1.7),.5,34,(.6,.75,1)); area('fd2',(-1.1,1.5,1.9),(0,.4,1.6),.4,22,(.6,.75,1))
    fin('corbeau',seed=33,key=.25,box=(.36,.26,.64,.60))
