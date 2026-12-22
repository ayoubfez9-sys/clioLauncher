import sys,time,os,json
from cams import *
Q='quick' in sys.argv; K=.34 if Q else 1.0; SP=float(os.environ.get('SP','.42')); OUT='q' if Q else 'final'; os.makedirs(OUT,exist_ok=True); T0=time.time()
def shot(name,w,h,spp,border=None,alpha=False,bounces=4,denoise=True):
    p=f'{OUT}/{name}.npy'
    if os.path.exists(p): return
    t=time.time(); s=bpy.context.scene; w=int(round(w*K/2)*2); h=int(round(h*K/2)*2); f=f'/tmp/_{OUT}.exr'
    render(f,w,h,max(6,int(spp*(.3 if Q else SP))),alpha,0,bounces,border=border,fmt='OPEN_EXR')
    im=bpy.data.images.load(f); a=np.empty(im.size[0]*im.size[1]*4,np.float32); im.pixels.foreach_get(a); a=a.reshape(im.size[1],im.size[0],4)[::-1]; bpy.data.images.remove(im); np.save(p,(a if alpha else a[...,:3]).astype(np.float16)); print(f'{name} {w}x{h} {time.time()-t:.0f}s total {(time.time()-T0)/60:.1f}min',flush=True)
have=lambda ns:all(os.path.exists(f'{OUT}/{n}.npy') for n in ns)
PW,PH=2048,848; lon=lambda a:(a+70)/140; lat=lambda a:(a+29)/58; B=lambda a,b,c,d:(lon(a),lat(c),lon(b),lat(d))
BL=B(-61,-35,-29,29); BR=B(35,61,-29,29); BV=B(16,34,6,21); BF=B(-30,-18,-11,3); BG=B(4,40,-29,10)
def office():
    names=['o_desk','o_neon','o_hallL','o_hallR','o_air','o_blk','o_shLd','o_shLn','o_shRd','o_shRn','o_vd','o_vn','o_bobo','o_boboE','o_mira','o_miraE','o_rat','o_ghostd','o_ghostn','o_mask']+[f'o_fan{l}{i}' for l in 'dn' for i in range(4)]
    if have(names): return
    reset(); o=build_office(); office_cam()
    def vis(k,v):
        for x in o[k].children: x.hide_render=not v
    for k in ('shutL','shutR','vshut'): vis(k,False)
    setl(o,desk=1,scr=1); shot('o_desk',PW,PH,56); setl(o,neon=1); shot('o_neon',PW,PH,48)
    setl(o,hallL=1); shot('o_hallL',PW,PH,48,(0,0,.5,1)); setl(o,hallR=1); shot('o_hallR',PW,PH,48,(.5,0,1,1)); setl(o,blk=1); shot('o_blk',PW,PH,40)
    for i in range(4):
        o['blades'].rotation_euler=(0,i*PI/8,0); setl(o,desk=1,scr=1); shot(f'o_fand{i}',PW,PH,40,BF); setl(o,neon=1); shot(f'o_fann{i}',PW,PH,32,BF)
    o['blades'].rotation_euler=(0,0,0)
    vis('shutL',True); vis('shutR',True); vis('vshut',True)
    setl(o,desk=1,scr=1); shot('o_shLd',PW,PH,48,BL); shot('o_shRd',PW,PH,48,BR); shot('o_vd',PW,PH,40,BV); setl(o,neon=1); shot('o_shLn',PW,PH,40,BL); shot('o_shRn',PW,PH,40,BR); shot('o_vn',PW,PH,40,BV)
    for k in ('shutL','shutR','vshut'): vis(k,False)
    if not have(['o_bobo','o_boboE']):
        p=build_bobo(); p['root'].scale=(.88,)*3; place(p,'bobo',(-2.30,.52,0),50,'door',{'head':(4,-6,-8)}); setl(o,hallL=1); shot('o_bobo',PW,PH,56,BL); setl(o); shot('o_boboE',PW,PH,24,BL); show(p,False)
    if not have(['o_mira','o_miraE']):
        p=build_mira(); p['root'].scale=(.90,)*3; place(p,'mira',(2.28,.52,.0),-48,'door',{'head':(2,0,8)}); setl(o,hallR=1); shot('o_mira',PW,PH,56,BR); setl(o); shot('o_miraE',PW,PH,24,BR); show(p,False)
    if not have(['o_air']):
        p=build_audi(); place(p,'audi',(-.44,2.42,.0),9,'glass',{'head':(4,-8,0),'shL':(34,40,0),'elL':(-14,0,0)}); setl(o,air=1); shot('o_air',PW,PH,56); show(p,False)
    if not have(['o_rat']):
        p=build_rat(.7); p['root'].location=(1.55,2.22,1.62); pose_rat(p,'crawl'); p['root'].rotation_euler=(0,0,-.17); p['jaw'].rotation_euler=(.62,0,0); bpy.context.view_layer.update()
        hw=p['head'].matrix_world@Vector((0,-.18,0)); p['root'].location=Vector(p['root'].location)+Vector((1.53,1.66,2.13))-hw
        for nm in ('hips',): pass
        for x in bpy.data.objects:
            if x.name.startswith(('wb','vh','vs')): x.hide_render=True
        kp=set(tree(p['neck']))
        for x in tree(p['root']): x.hide_render=x not in kp
        l=point('rl',(1.20,1.10,1.95),2.2,(1,.70,.50),.05); setl(o); shot('o_rat',PW,PH,48,BV); l.hide_render=True; show(p,False)
    if not have(['o_ghostd','o_ghostn']):
        p=build_bobo(ghost=True); p['root'].location=(.98,.42,-.80); p['root'].rotation_euler=(0,0,math.radians(-26)); d=math.radians
        pose_bobo(p,'stand'); R=dict(hips=(-8,0,0),chest=(18,-6,0),neck=(24,0,0),head=(14,18,10),jaw=(26,0,0),shL=(8,10,0),elL=(-12,0,0),shR=(12,-14,0),elR=(-8,0,0),hpL=(-92,-10,0),hpR=(-88,14,0),knL=(10,0,0),knR=(14,0,0))
        for k,r in R.items(): p[k].rotation_euler=tuple(d(a) for a in r)
        bpy.context.view_layer.update(); setl(o,desk=1,scr=1); shot('o_ghostd',PW,PH,48,BG); setl(o,neon=1); shot('o_ghostn',PW,PH,40,BG); show(p,False)
    # masque : R = hauteur sur les rideaux (haut 0 -> bas 1), G = grille, B = écrans à neige
    blk=m_emit('mk0',(0,0,0),0)
    def grad(nm,ch,z0,z1):
        k=N(nm); g=k.n('ShaderNodeNewGeometry'); sp=k.n('ShaderNodeSeparateXYZ'); k.l(g.outputs['Position'],sp.inputs[0]); v=k.math('DIVIDE',k.math('SUBTRACT',z1,sp.outputs[2]),z1-z0); v=k.math('ADD',.08,k.math('MULTIPLY',v,.92)); cb=k.n('ShaderNodeCombineXYZ'); k.l(v,cb.inputs[ch]); e=k.n('ShaderNodeEmission'); k.l(cb.outputs[0],e.inputs[0]); k.l(e.outputs[0],k.out.inputs[0]); return k.m
    for k in ('shutL','shutR','vshut'): vis(k,True)
    gm=grad('mkr',0,0,2.06); gv=grad('mkg',1,1.96,2.36); sb=m_emit('mkb',(0,0,1),1); snow=[o['scr'][0],o['scr'][3]]
    for ob in bpy.data.objects:
        if ob.type in ('MESH','CURVE','CURVES') and not ob.hide_render:
            par=ob.parent; m=gm if par in (o['shutL'],o['shutR']) else gv if par==o['vshut'] else sb if ob in snow else blk
            if ob.name.startswith('gl') and len(ob.data.materials) and ob.data.materials[0].name.startswith('glass'): ob.hide_render=True; continue
            ob.data.materials.clear(); ob.data.materials.append(m)
    for l in bpy.data.lights: l.energy=0
    shot('o_mask',1024,424,20)
def cams_all(order=(1,2,3,4,5,6,7)):
    for n in order:
        ex=[]; 
        ks={1:('bobo','audi'),2:('bobo','audi'),3:('bobo',),4:('mira',),5:('mira',),6:('rat',),7:('audi',)}[n]
        if have([f'c{n}']+[f'c{n}_{k}{i}' for k in ks for i in range(3)]): continue
        reset(); sp=CAMS[n](); shot(f'c{n}',960,540,40)
        for k,l in sp.items():
            if have([f'c{n}_{k}{i}' for i in range(3)]): continue
            p=BUILD[k](detail=.9)
            for i,(loc,rz,pose,ex) in enumerate(l): place(p,k,loc,rz,pose,ex); shot(f'c{n}_{k}{i}',960,540,34)
            show(p,False)
def jumps():
    NF=11
    for k in ('bobo','mira','rat','audi'):
        if have([f'j_{k}{i}' for i in range(NF)]): continue
        reset(); p=BUILD[k]('tex/scream.png',strength=2.6) if k=='audi' else BUILD[k]()
        for x in bpy.data.objects:
            if x.name.startswith('mic'): x.hide_render=True
        r=random.Random(3); POSE[k](p,'lunge'); bpy.context.view_layer.update()
        hc=dict(bobo=Vector((0,-.20,-.01)),mira=Vector((0,-.09,.085)),rat=Vector((0,-.17,.0)),audi=Vector((0,-.12,0)))[k]
        area('top',(-.7,-1.7,.85),(0,0,0),.25,30,(.86,.93,1)); area('und',(.35,-1.4,-.8),(0,0,0),.2,16,(1,.80,.62)); area('rr',(1.1,.5,.4),(0,0,0),.4,60,(1,.10,.05)); area('rl',(-1.2,.6,.1),(0,0,0),.4,40,(.25,.45,1))
        far,near=dict(bobo=(1.9,.62),mira=(1.7,.42),rat=(1.6,.46),audi=(2.1,.74))[k]; camera((0,-1,0),(0,0,0),24)
        cam=bpy.context.scene.camera
        base={q:tuple(p[q].rotation_euler) for q in ('head','neck','chest','shL','shR','elL','elR') if q in p}; jb=tuple(p['jaw'].rotation_euler) if 'jaw' in p else None
        for i in range(NF):
            u=min(1,i/6); e=u**1.7; sh=(i>=6)
            for q,b in base.items(): a=(.10 if sh else .035); p[q].rotation_euler=tuple(x+r.uniform(-a,a)*(1.6 if q=='head' else .6) for x in b)
            if i<3: 
                for q in ('shL','shR'): p[q].rotation_euler=(p[q].rotation_euler[0]*(.45+.2*i),p[q].rotation_euler[1],p[q].rotation_euler[2])
            if jb: p['jaw'].rotation_euler=(jb[0]*(.25+.75*min(1,i/5))*(1+(r.uniform(-.12,.12) if sh else 0)),0,0)
            bpy.context.view_layer.update()
            if k=='mira': mira_hair(p,1.0,wind=(r.uniform(-.3,.3),1.6*u))
            bpy.context.view_layer.update(); hw=p['head'].matrix_world@hc; D=far+(near-far)*e
            cam.location=hw+Vector((r.uniform(-.03,.03)*u,-D,-.05*u)); q=(hw+Vector((0,0,-.02))-cam.location).to_track_quat('-Z','Y'); cam.rotation_quaternion=q@Euler((0,0,r.uniform(-.10,.10)*u)).to_quaternion()
            for l in bpy.data.objects:
                if l.type=='LIGHT':
                    if 'o0' not in l: l['o0']=list(l.location)
                    l.location=hw+Vector(l['o0'])
            shot(f'j_{k}{i}',854,480,26,alpha=True)
def title():
    names=[f't_{i}' for i in range(4)]
    if have(names+['t_group']): return
    if not have(names):
        reset(); p=build_bobo(1.3); pose_bobo(p,'stand'); area('k',(-1.5,-1.2,2.5),(.1,-.2,1.75),.22,34,(1,.80,.60)); area('r',(1.3,.9,2.4),(0,0,1.7),.4,55,(.40,.60,1)); area('f',(1.4,-2.0,1.0),(0,0,1.6),1.0,1.4,(.5,.65,1))
        V=[dict(head=(-14,10,6),jaw=(11,0,0)),dict(head=(-16,30,2),jaw=(34,0,0)),dict(head=(-6,-24,-14),jaw=(16,0,0)),dict(head=(-26,4,0),jaw=(42,0,0),neck=(22,0,0),chest=(20,0,0))]
        for i,v in enumerate(V):
            for k,r in v.items(): p[k].rotation_euler=tuple(math.radians(a) for a in r)
            bpy.context.view_layer.update()
            if i==0: hw=p['head'].matrix_world@Vector((0,-.12,.0)); camera((hw.x-.42,hw.y-1.42,hw.z-.10),(hw.x-.34,hw.y,hw.z-.05),36)
            shot(f't_{i}',1280,720,56 if i==0 else 40)
    if not have(['t_group']):
        reset(); cam1(); L=[('bobo',(-1.25,2.1,.42),-14,'stare',{'head':(-6,10,0)}),('mira',(-.42,2.55,.42),-6,'stand',{'head':(-4,0,0)}),('audi',(.50,2.45,.42),4,'stand',None),('rat',(1.22,1.75,.42),16,'stare',{'head':(0,14,8)})]
        for k,l,rz,ps,ex in L: q=BUILD[k](detail=.8); place(q,k,l,rz,ps,ex)
        M=base_mats(); folding_chair((-.05,.55,.0),PI,M); spot('chs',(-.05,-.2,4.3),(-.05,.55,.3),900,26,.35,(1,.92,.80),.05); spot('grp',(0,-2.6,3.6),(0,2.2,1.2),420,60,.7,(1,.85,.68),.06); camera((-.1,-3.1,1.35),(-.02,2.0,1.12),27); shot('t_group',1280,720,48)
if __name__=='__main__':
    st=[a for a in sys.argv[1:] if a!='quick'] or ['office','cams','jumps','title']
    for s_ in st:
        try: dict(office=office,cams=cams_all,jumps=jumps,title=title)[s_]()
        except Exception: import traceback; traceback.print_exc()
    print('FINI',(time.time()-T0)/60)
