"""Bobo, Mira, Ratacâble, Audimat -> modèles temps réel (maillage, textures cuites, poils, squelette). usage : export2.py nom [taille]"""
import sys,os,json,time; sys.path.insert(0,'/home/claude/b3d'); os.chdir('/home/claude/b3d')
from lib import *; from mathutils import kdtree; import bmesh
WHO=sys.argv[1]; TS=int(sys.argv[2]) if len(sys.argv)>2 else 1536; OUT=f'/home/claude/b3d/rt/{WHO}/'; os.makedirs(OUT,exist_ok=True); T0=time.time(); log=lambda *a:print(f'[{time.time()-T0:6.0f}s]',*a,flush=True)
s=reset(); O=bpy.data.objects
import nouveaux; nouveaux.Q=1; p=getattr(nouveaux,'build_'+WHO)()
J={k:o for k,o in p.items() if k in ('root','hips','chest','neck','head','jaw','tail','shL','elL','haL','shR','elR','haR','hpL','knL','anL','hpR','knR','anR') or (k[0]=='f' and len(k)==4)}; MV={}
def add(k,loc,par): J[k]=empty('J'+k,loc,par); return J[k]
bpy.context.view_layer.update(); inv={o.name:k for k,o in J.items()}
def joint(o):
    n=o.name
    for q,k in MV.items():
        if n==q or n.startswith(q+'_') : return k
    q=o
    while q is not None:
        if q.name in inv: return inv[q.name]
        q=q.parent
dg=bpy.context.evaluated_depsgraph_get(); G={}; FUR={}; scr=None
# poils : racines et pointes, dans le repère du maillage qui les porte
def curves(o):
    h=o.data; n=len(h.curves); P=np.empty(len(h.points)*3,np.float32); h.attributes['position'].data.foreach_get('vector',P); P=P.reshape(n,-1,3); st=np.zeros(n,np.float32)
    if 'stain' in h.attributes: h.attributes['stain'].data.foreach_get('value',st)
    k=h.materials[0].node_tree; rp=next(x for x in k.nodes if x.type=='VALTORGB' and x.inputs[0].links and x.inputs[0].links[0].from_node.type=='HAIR_INFO' and x.inputs[0].links[0].from_socket.name=='Random'); c=np.array([e.color[:3] for e in rp.color_ramp.elements],np.float32); return P,st,c
for o in list(s.objects):
    if o.type!='CURVES' or '_fur' not in o.name: continue
    FUR.setdefault(o.name.replace('_fur','').split('.')[0]+'|'+str(tuple(round(v,3) for v in o.matrix_world.translation)),[]).append(o)
PAL=[]; hairs=[]
for o in list(s.objects):
    if o.type not in('MESH','CURVE'): continue
    k=joint(o)
    if k is None: continue
    ev=o.evaluated_get(dg); me=bpy.data.meshes.new_from_object(ev,preserve_all_data_layers=False,depsgraph=dg); key=o.name.split('.')[0]+'|'+str(tuple(round(v,3) for v in o.matrix_world.translation)); fl=FUR.get(key)
    if fl:   # couleur du pelage peinte sous les poils, peau visible là où il n'y en a pas
        R_=[];C_=[]
        for f in fl:
            P,st,c=curves(f); m=c.mean(0)*.62; R_.append(P[:,0]); C_.append(m[None]*(1-st[:,None])+np.array([.016,.0028,.0022],np.float32)[None]*st[:,None])
        R_=np.concatenate(R_); C_=np.concatenate(C_); ss=np.random.RandomState(1).permutation(len(R_))[:60000]; R_=R_[ss]; C_=C_[ss]; kd=kdtree.KDTree(len(R_)); [kd.insert(q,i) for i,q in enumerate(R_)]; kd.balance()
        at=me.color_attributes.new('furc','FLOAT_COLOR','POINT'); V=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',V); V=V.reshape(-1,3); A=np.empty((len(V),4),np.float32)
        for i,q in enumerate(V): _,ix,d=kd.find(q); A[i,:3]=C_[ix]; A[i,3]=np.clip(1-(d-.006)/.012,0,1)
        at.data.foreach_set('color',A.reshape(-1)); base=me.materials[0]; nm=base.name+'_poil'; mt=bpy.data.materials.get(nm)
        if mt is None:
            mt=base.copy(); mt.name=nm; t=mt.node_tree; b=next(x for x in t.nodes if x.type=='BSDF_PRINCIPLED'); a=t.nodes.new('ShaderNodeAttribute'); a.attribute_name='furc'; mx=t.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; i=b.inputs['Base Color']; src=i.links[0].from_socket; t.links.new(src,mx.inputs[6]); t.links.new(a.outputs['Color'],mx.inputs[7]); t.links.new(a.outputs['Alpha'],mx.inputs[0]); t.links.new(mx.outputs[2],i)
        me.materials.clear(); me.materials.append(mt)
        jm=J[k].matrix_world.inverted()
        for f in fl:
            P,st,c=curves(f); lo=0; M=np.array(jm@f.matrix_world,np.float32); P=P@M[:3,:3].T+M[:3,3]; w={'headm':1.5,'jawm':1.6,'rface':1.7,'rjaw':1.5,'earL':1.2}.get(o.name.split('.')[0],1.0); hairs.append((k,P,st,lo,len(P)*w*float(np.linalg.norm(P[:,-1]-P[:,0],axis=1).mean())**.6))
    G.setdefault(k,[]).append((o.name,me,o.matrix_world.copy()))
log({k:sum(len(m.polygons) for _,m,_ in v) for k,v in G.items()})
if 'poils' in sys.argv:
    D=json.load(open(OUT+'rig.json'))
    if hairs:   # échantillon de poils : [articulation, racine, pointe, tache, clair/foncé]
        N_={'cerf':21000,'corbeau':15000}[WHO]; tw=sum(h[4] for h in hairs); rs=np.random.RandomState(4); H=[]
        for k,P,st,lo,w in hairs:
            n=min(len(P),int(N_*w/tw)); ix=rs.permutation(len(P))[:n]; H.append((k,np.concatenate([P[ix,0],P[ix,-1]-P[ix,0],st[ix,None],np.full((n,1),lo,np.float32)],1)))
        D['fur']={}; o0=0; arr=[]
        for k in dict.fromkeys(h[0] for h in H): a=np.concatenate([h[1] for h in H if h[0]==k]); a=a[rs.permutation(len(a))]; D['fur'][k]=[o0,len(a)]; o0+=len(a); arr.append(a)
        np.save(OUT+'fur.npy',np.concatenate(arr).astype(np.float32)); log('poils',o0)
    json.dump(D,open(OUT+'rig.json','w')); print({k:v[1] for k,v in D['fur'].items()}); sys.exit()
D0=dict(cerf=dict(head=21000,jaw=26000,chest=4200,neck=9000,hips=6000,ha=30000,f=52000,sh=8000,el=11000,hp=5200,kn=9000,an=22000),
  cheval=dict(head=19000,jaw=19000,chest=15000,neck=22000,hips=8000,ha=30000,f=56000,sh=10000,el=12000,hp=6500,kn=9000,an=24000),
  noye=dict(head=42000,jaw=42000,chest=14000,neck=14000,hips=9000,tail=9000,ha=34000,sh=11000,el=12000),
  corbeau=dict(head=26000,jaw=22000,chest=4200,neck=6000,hips=4200,ha=26000,sh=9000,el=12000,hp=4200,kn=9000,an=20000))[WHO]
def dens0(k):
    for q in (k,k[:2],k[:1]):
        if q in D0: return D0[q]
    return 9000
HI={};LO={};tot=0; col=s.collection; W2={}
for k,l in G.items():
    his=[];los=[]; W=J[k].matrix_world.copy()
    for nm,me,MW in l:
        h=O.new('hi',me); col.objects.link(h); h.matrix_world=MW; his.append(h); lm=me.copy(); lm.transform(W.inverted()@MW); a=sum(q.area for q in lm.polygons); lo=O.new('lo',lm); col.objects.link(lo); lo.modifiers.new('t','TRIANGULATE'); b=int(a*dens0(k)); nt=sum(len(q.vertices)-2 for q in lm.polygons); b=max(12 if nt<60 else 24,min(nt,b))
        if nt>b: dm=lo.modifiers.new('d','DECIMATE'); dm.ratio=b/nt
        bpy.context.view_layer.update(); m2=bpy.data.meshes.new_from_object(lo.evaluated_get(bpy.context.evaluated_depsgraph_get())); lo.modifiers.clear(); lo.data=m2; los.append(lo)
    bpy.ops.object.select_all(action='DESELECT'); [x.select_set(True) for x in los]; bpy.context.view_layer.objects.active=los[0]
    if len(los)>1: bpy.ops.object.join()
    lo=bpy.context.view_layer.objects.active; lo.name='LO_'+k; lo.matrix_world=W; lo.data.materials.clear(); lo.data.shade_smooth()
    for ca in list(lo.data.color_attributes): lo.data.color_attributes.remove(ca)
    HI[k]=his; LO[k]=lo; tot+=len(lo.data.polygons)
log('triangles',tot,'dry' if 'dry' in sys.argv else '',{k:len(o.data.polygons) for k,o in LO.items()})
if 'dry' in sys.argv: sys.exit()
for o in list(s.objects):
    if not (o.name.startswith('LO_') or o.name.startswith('hi')) or o.name.startswith('hips'):
        if o.type in('MESH','CURVE','CURVES'): o.hide_render=True; o.hide_set(True)
dn=dict(cerf=dict(head=1.9,jaw=1.8,chest=.42,hips=.42,neck=.5,hp=.42,sh=.55,el=.8,kn=.7,ha=1.2,f=.8,an=.9),cheval=dict(head=2.2,jaw=2.0,chest=1.35,neck=1.3,hips=.6,hp=.5,kn=.6,sh=.85,el=.9,ha=1.2,f=.8,an=.9),noye=dict(head=2.4,jaw=2.2,chest=1.1,hips=.7,tail=.65,sh=.9,el=.9,ha=1.2),corbeau=dict(head=2.1,jaw=1.7,chest=.35,hips=.32,neck=.4,hp=.32,sh=.6,el=.6,ha=.7,kn=.7,an=1.0))[WHO]
def dd(k):
    for q in (k,k[:2],k[:1]):
        if q in dn: return dn[q]
    return .8
for k,o in LO.items():
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(80),island_margin=0.0,scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
    me=o.data; n=len(me.loops); uv=np.empty(n*2,np.float32); me.uv_layers[0].data.foreach_get('uv',uv); uv=uv.reshape(-1,2); V=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',V); V=V.reshape(-1,3); L=np.empty(n,np.int32); me.loops.foreach_get('vertex_index',L); t=L.reshape(-1,3); u=uv.reshape(-1,3,2)
    A=np.linalg.norm(np.cross(V[t[:,1]]-V[t[:,0]],V[t[:,2]]-V[t[:,0]]),axis=1).sum()/2; e1=u[:,1]-u[:,0]; e2=u[:,2]-u[:,0]; a=np.abs(e1[:,0]*e2[:,1]-e1[:,1]*e2[:,0]).sum()/2; uv*=math.sqrt(A/max(a,1e-9))*dd(k); me.uv_layers[0].data.foreach_set('uv',uv.reshape(-1))
bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in LO.values()]
bpy.context.view_layer.objects.active=LO['head']; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True,scale=True,margin_method='FRACTION',margin=.0018,shape_method='CONVEX'); bpy.ops.object.mode_set(mode='OBJECT'); log('déplié')
s.render.engine='CYCLES'; c=s.cycles; c.device='CPU'; c.use_denoising=False; b=s.render.bake; b.use_selected_to_active=True; b.use_clear=False; b.margin=5; b.margin_type='EXTEND'; s.world.light_settings.distance=.35
lm=bpy.data.materials.new('low'); lm.use_nodes=True; tn=lm.node_tree.nodes.new('ShaderNodeTexImage'); lm.node_tree.nodes.active=tn
for o in LO.values(): o.data.materials.append(lm)
info={}
for m in [m for m in bpy.data.materials if m.use_nodes and m!=lm]:
    t=m.node_tree; pb=next((n for n in t.nodes if n.type=='BSDF_PRINCIPLED'),None); em=next((n for n in t.nodes if n.type=='EMISSION'),None); ou=next((n for n in t.nodes if n.type=='OUTPUT_MATERIAL'),None)
    if ou is None: continue
    info[m.name]=(t,pb,em,ou,t.nodes.new('ShaderNodeEmission'),ou.inputs[0].links[0].from_socket if ou.inputs[0].links else None)
def route(what):
    for t,pb,em,ou,e2,orig in info.values():
        for l in list(e2.inputs[0].links): t.links.remove(l)
        if what is None:
            if orig: t.links.new(orig,ou.inputs[0])
            continue
        if pb is None: q=em.inputs[0].default_value if em else (1,1,1,1); v=tuple(q) if what=='Base Color' else (0,0,0,1)
        else:
            i=pb.inputs[what]
            if i.links: t.links.new(i.links[0].from_socket,e2.inputs[0]); v=None
            else: q=i.default_value; v=tuple(q) if hasattr(q,'__len__') else (max(q,.12),)*3+(1,) if what=='Roughness' else (q,q,q,1)
        if v is not None: e2.inputs[0].default_value=v
        t.links.new(e2.outputs[0],ou.inputs[0])
def bake(name,typ,size,spp,**kw):
    im=bpy.data.images.new(name,size,size,float_buffer=True,is_data=True); tn.image=im; c.samples=spp
    for k,lo in LO.items():
        bpy.ops.object.select_all(action='DESELECT'); [h.select_set(True) for h in HI[k]]; lo.select_set(True); bpy.context.view_layer.objects.active=lo; b.cage_extrusion=.004 if k[0]=='f' or k in('eyeL','eyeR') else .007; b.max_ray_distance=.03
        for q,o2 in LO.items(): o2.hide_render=q!=k
        for q,hh in HI.items():
            for h in hh: h.hide_render=(q!=k) if typ!='AO' else False
        bpy.ops.object.bake(type=typ,**kw)
    a=np.empty(size*size*4,np.float32); im.pixels.foreach_get(a); a=a.reshape(size,size,4)[::-1,:,:3]; np.save(OUT+name+'.npy',a.astype(np.float16)); log('cuit',name)
route(None); bake('nor','NORMAL',TS,1,normal_space='OBJECT'); route('Base Color'); bake('col','EMIT',TS,2); route('Roughness'); bake('rou','EMIT',TS//2,1); route('Metallic'); bake('met','EMIT',TS//2,1); route(None); bake('ao','AO',TS//2,40)
D={'joints':{},'parts':{},'order':list(LO)}
for k,o in J.items():
    q=o.parent
    while q is not None and q.name not in inv: q=q.parent
    pk=inv.get(q.name) if q is not None else None; M=(J[pk].matrix_world.inverted() if pk else Matrix.Identity(4))@o.matrix_world; D['joints'][k]=[pk,[round(v,6) for r in M[:3] for v in r]]
allv=[];alli=[];nv=0
for k,o in LO.items():
    me=o.data; n=len(me.loops); uv=np.empty(n*2,np.float32); me.uv_layers[0].data.foreach_get('uv',uv); uv=uv.reshape(-1,2); V=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',V); V=V.reshape(-1,3); L=np.empty(n,np.int32); me.loops.foreach_get('vertex_index',L)
    key=np.concatenate([L[:,None].astype(np.int64),np.round(uv*8191).astype(np.int64)],1); un,ix,iv=np.unique(key,axis=0,return_index=True,return_inverse=True); vv=V[L[ix]]; uu=uv[ix]; w=np.zeros(len(vv),np.float32)
    if k=='tail': w=np.clip(np.linalg.norm(vv,axis=1)/1.05,0,1)
    allv.append(np.concatenate([vv,uu,w[:,None]],1).astype(np.float32)); alli.append(iv.reshape(-1).astype(np.uint32)); D['parts'][k]=[nv,len(vv),int(sum(len(x) for x in alli[:-1])),len(iv)]; nv+=len(vv)
np.save(OUT+'vert.npy',np.concatenate(allv)); np.save(OUT+'idx.npy',np.concatenate(alli))
if hairs:   # échantillon de poils : [articulation, racine, pointe, tache, clair/foncé]
    N_={'cerf':21000,'corbeau':15000}[WHO]; tw=sum(h[4] for h in hairs); rs=np.random.RandomState(4); H=[]
    for k,P,st,lo,w in hairs:
        n=min(len(P),int(N_*w/tw)); ix=rs.permutation(len(P))[:n]; H.append((k,np.concatenate([P[ix,0],P[ix,-1]-P[ix,0],st[ix,None],np.full((n,1),lo,np.float32)],1)))
    D['fur']={}; o0=0; arr=[]
    for k in dict.fromkeys(h[0] for h in H): a=np.concatenate([h[1] for h in H if h[0]==k]); a=a[rs.permutation(len(a))]; D['fur'][k]=[o0,len(a)]; o0+=len(a); arr.append(a)
    np.save(OUT+'fur.npy',np.concatenate(arr).astype(np.float32)); log('poils',o0)
if 'meches' in p: np.save(OUT+'hair.npy',p['meches']); log('mèches',len(p['meches']))
D['yeux']=p['yeux']
json.dump(D,open(OUT+'rig.json','w')); log('FINI sommets',nv,'indices',sum(len(x) for x in alli))
