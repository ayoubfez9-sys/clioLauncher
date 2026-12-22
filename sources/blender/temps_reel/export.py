"""El Silbón -> modèle temps réel : maillage allégé par articulation, normales/couleurs/rugosité/occlusion cuites depuis la version détaillée."""
import sys,os,json,time; sys.path.insert(0,'/home/claude/b3d')
from lib import *; from silbon import build_silbon
T0=time.time(); log=lambda *a:print(f'[{time.time()-T0:6.0f}s]',*a,flush=True)
OUT='/home/claude/b3d/rt/'; TS=int(sys.argv[1]) if len(sys.argv)>1 else 2048
s=reset(); p=build_silbon(1.0); bpy.context.view_layer.update(); log('construit')
J={}                                                   # articulation -> objet vide
for k in ('root','hips','chest','neck','head','jaw','hat','shL','elL','haL','shR','elR','haR','hpL','knL','hpR','knR'): J[k]=p[k]
for sd in 'LR':
    for i,ch in enumerate(p['f'+sd]):
        for j in range(3): J[f'f{sd}{i}{j}']=ch[j]
for sd,sx in (('L',-1),('R',1)): J['an'+sd]=empty('an'+sd,(0,.0,-.555),p['kn'+sd])     # cheville ajoutée
J['sack']=p['sackF']; J['bone']=empty('bonej',(0,0,0),None)
bpy.context.view_layer.update()
inv={o.name:k for k,o in J.items()}
def joint(o):
    if o.name==p['hbone'].name: return 'bone'
    q=o
    while q is not None:
        if q.name in inv: return inv[q.name]
        if q==p['sackB']: return None
        q=q.parent
dg=bpy.context.evaluated_depsgraph_get(); G={}
hair=None; hk=0
for o in list(s.objects):
    if o.type=='CURVES': hair=o; continue
    if o.type not in('MESH','CURVE'): continue
    k=joint(o)
    if k is None: continue
    ev=o.evaluated_get(dg); me=bpy.data.meshes.new_from_object(ev,preserve_all_data_layers=False,depsgraph=dg)
    if k=='bone': M=Matrix.Identity(4)
    else: M=J[k].matrix_world.inverted()@o.matrix_world
    ft=o.name.startswith(('sft','sto'))
    if ft: k='an'+k[-1]; M=J[k].matrix_world.inverted()@o.matrix_world
    me.transform(M); G.setdefault(k,[]).append((o.name,me))
log({k:sum(len(m.polygons) for _,m in v) for k,v in G.items()})
# budget de triangles par morceau
def budget(k,n,a,name):
    d={'head':62000,'jaw':60000,'hat':4200,'chest':6500,'neck':16000,'sack':3800,'bone':14000,'hips':7000}.get(k,0)
    if k[0]=='f' and k[1] in 'LR': d=70000
    if k[:2] in('ha',): d=42000
    if k[:2] in('sh','el'): d=10000
    if k[:2] in('hp','kn'): d=6500
    if k[:2]=='an': d=20000
    if name.startswith('st') and k in('head','jaw') : d=200000
    return max(12 if n<60 else 28,min(n,int(a*d)))
HI={}; LO={}; tot=0
col=s.collection
for k,l in G.items():
    his=[];los=[]
    for nm,me in l:
        a=sum(q.area for q in me.polygons); h=bpy.data.objects.new('hi',me); col.objects.link(h); his.append(h)
        lm=me.copy(); lo=bpy.data.objects.new('lo',lm); col.objects.link(lo); tm=lo.modifiers.new('t','TRIANGULATE'); b=budget(k,len(me.polygons)*2,a,nm)
        import bmesh; bm=bmesh.new(); bm.from_mesh(lm); nt=sum(len(f.verts)-2 for f in bm.faces); bm.free()
        if nt>b: dm=lo.modifiers.new('d','DECIMATE'); dm.ratio=b/nt
        bpy.context.view_layer.update(); m2=bpy.data.meshes.new_from_object(lo.evaluated_get(bpy.context.evaluated_depsgraph_get())); lo.modifiers.clear(); lo.data=m2; los.append(lo)
    bpy.ops.object.select_all(action='DESELECT')
    for x in los: x.select_set(True)
    bpy.context.view_layer.objects.active=los[0]
    if len(los)>1: bpy.ops.object.join()
    lo=bpy.context.view_layer.objects.active; lo.name='LO_'+k; W=J[k].matrix_world.copy() if k!='bone' else Matrix.Translation((3,0,1)); lo.matrix_world=W
    for h in his: h.matrix_world=W
    lo.data.materials.clear(); lo.data.shade_smooth(); HI[k]=his; LO[k]=lo; tot+=len(lo.data.polygons)
log('triangles',tot,{k:len(o.data.polygons) for k,o in LO.items()})
for o in list(s.objects):
    if not (o.name.startswith('LO_') or o.name.startswith('hi')): 
        if o.type in('MESH','CURVE','CURVES'): o.hide_render=True; o.hide_set(True)
# dépliage
dens={'head':2.6,'jaw':2.4,'neck':1.3,'hat':.62,'chest':.85,'sack':.55,'bone':1.0,'hips':.6}
bpy.ops.object.select_all(action='DESELECT')
for k,o in LO.items():
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(84),island_margin=0.0,scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
    me=o.data; n=len(me.loops); uv=np.empty(n*2,np.float32); me.uv_layers[0].data.foreach_get('uv',uv); uv=uv.reshape(-1,2); V=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',V); V=V.reshape(-1,3); L=np.empty(n,np.int32); me.loops.foreach_get('vertex_index',L); t=L.reshape(-1,3); u=uv.reshape(-1,3,2)
    A=np.linalg.norm(np.cross(V[t[:,1]]-V[t[:,0]],V[t[:,2]]-V[t[:,0]]),axis=1).sum()/2; e1=u[:,1]-u[:,0]; e2=u[:,2]-u[:,0]; a=np.abs(e1[:,0]*e2[:,1]-e1[:,1]*e2[:,0]).sum()/2
    d=dens.get(k,1.15 if k[:2] in('ha',) or k[0]=='f' else .8); uv*=math.sqrt(A/max(a,1e-9))*d; me.uv_layers[0].data.foreach_set('uv',uv.reshape(-1))
bpy.ops.object.select_all(action='DESELECT')
for o in LO.values(): o.select_set(True)
bpy.context.view_layer.objects.active=LO['head']; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True,scale=True,margin_method='FRACTION',margin=.0016,shape_method='CONVEX'); bpy.ops.object.mode_set(mode='OBJECT')
us=[]
for o in LO.values():
    n=len(o.data.loops); uv=np.empty(n*2,np.float32); o.data.uv_layers[0].data.foreach_get('uv',uv); us.append(uv.reshape(-1,3,2))
u=np.concatenate(us); e1=u[:,1]-u[:,0]; e2=u[:,2]-u[:,0]; log('atlas rempli',float(np.abs(e1[:,0]*e2[:,1]-e1[:,1]*e2[:,0]).sum()/2),u.min(),u.max())
# cuisson
s.render.engine='CYCLES'; c=s.cycles; c.device='CPU'; c.use_denoising=False; b=s.render.bake; b.use_selected_to_active=True; b.use_clear=False; b.margin=6; b.margin_type='EXTEND'
if s.world is None: s.world=bpy.data.worlds.new('w')
s.world.light_settings.distance=.35
lm=bpy.data.materials.new('low'); lm.use_nodes=True; tn=lm.node_tree.nodes.new('ShaderNodeTexImage'); lm.node_tree.nodes.active=tn
for o in LO.values(): o.data.materials.append(lm)
mats=[m for m in bpy.data.materials if m.use_nodes and m!=lm]; info={}
for m in mats:
    t=m.node_tree; pb=next((n for n in t.nodes if n.type=='BSDF_PRINCIPLED'),None); em=next((n for n in t.nodes if n.type=='EMISSION'),None); ou=next((n for n in t.nodes if n.type=='OUTPUT_MATERIAL'),None)
    if ou is None: continue
    e2=t.nodes.new('ShaderNodeEmission'); info[m.name]=(t,pb,em,ou,e2,ou.inputs[0].links[0].from_socket if ou.inputs[0].links else None)
def route(what):
    for t,pb,em,ou,e2,orig in info.values():
        for l in list(e2.inputs[0].links): t.links.remove(l)
        if what is None:
            if orig: t.links.new(orig,ou.inputs[0])
            continue
        if pb is None: v=(1,.93,.7,1) if what=='Base Color' else (0,0,0,1)
        else:
            i=pb.inputs[what]
            if i.links: t.links.new(i.links[0].from_socket,e2.inputs[0]); v=None
            else: q=i.default_value; v=tuple(q) if hasattr(q,'__len__') else (q,q,q,1)
        if v is not None: e2.inputs[0].default_value=v
        t.links.new(e2.outputs[0],ou.inputs[0])
def bake(name,typ,size,spp,ext=.006,**kw):
    im=bpy.data.images.new(name,size,size,float_buffer=True,is_data=True); tn.image=im; c.samples=spp
    for k,lo in LO.items():
        bpy.ops.object.select_all(action='DESELECT')
        for h in HI[k]: h.select_set(True)
        lo.select_set(True); bpy.context.view_layer.objects.active=lo; b.cage_extrusion=.004 if k[0]=='f' else ext; b.max_ray_distance=.03
        for q,o2 in LO.items(): o2.hide_render=q!=k
        if typ!='AO':
            for q,hh in HI.items():
                for h in hh: h.hide_render=q!=k
        else:
            for q,hh in HI.items():
                for h in hh: h.hide_render=(q in('sack','bone'))!=(k in('sack','bone')) if q!=k else False
        t1=time.time(); bpy.ops.object.bake(type=typ,**kw)
        if time.time()-t1>4: log('  ',name,k,round(time.time()-t1,1))
    a=np.empty(size*size*4,np.float32); im.pixels.foreach_get(a); a=a.reshape(size,size,4)[::-1,:,:3]; np.save(OUT+name+'.npy',a.astype(np.float16)); log('cuit',name)
route(None); bake('nor','NORMAL',TS,1,normal_space='OBJECT')
route('Base Color'); bake('col','EMIT',TS,2)
route('Roughness'); bake('rou','EMIT',TS//2,1)
route('Metallic'); bake('met','EMIT',TS//2,1)
route(None); bake('ao','AO',TS//2,48)
# export
D={'joints':{},'parts':{},'order':list(LO)}; rest={}
par={'root':None}; 
for k,o in J.items():
    if k in('bone',): D['joints'][k]=[None,[1,0,0,0,0,1,0,0,0,0,1,0]]; continue
    q=o.parent
    while q is not None and q.name not in inv: q=q.parent
    pk=inv.get(q.name) if q is not None else None; M=(J[pk].matrix_world.inverted() if pk else Matrix.Identity(4))@o.matrix_world
    D['joints'][k]=[pk,[round(v,6) for r in M[:3] for v in r]]
allv=[];alli=[];nv=0
for k,o in LO.items():
    me=o.data; n=len(me.loops); uv=np.empty(n*2,np.float32); me.uv_layers[0].data.foreach_get('uv',uv); uv=uv.reshape(-1,2); V=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',V); V=V.reshape(-1,3); L=np.empty(n,np.int32); me.loops.foreach_get('vertex_index',L)
    N=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('normal',N); N=N.reshape(-1,3)
    key=np.concatenate([L[:,None].astype(np.int64),np.round(uv*32767).astype(np.int64)],1); un,ix,iv=np.unique(key,axis=0,return_index=True,return_inverse=True); vv=V[L[ix]]; uu=uv[ix]; nn=N[L[ix]]
    allv.append(np.concatenate([vv,uu,nn],1).astype(np.float32)); alli.append(iv.reshape(-1).astype(np.uint32)); D['parts'][k]=[nv,len(vv),int(sum(len(x) for x in alli[:-1])),len(iv)]; nv+=len(vv)
np.save(OUT+'vert.npy',np.concatenate(allv)); np.save(OUT+'idx.npy',np.concatenate(alli))
# cheveux : racine (repère tête) + décalages
hv=hair.data; n=len(hv.curves); P=np.empty(len(hv.points)*3,np.float32); hv.attributes['position'].data.foreach_get('vector',P); np.save(OUT+'hair.npy',P.reshape(n,-1,3)); log('mèches',n)
D['hipsz']=1.22; json.dump(D,open(OUT+'rig.json','w')); log('FINI sommets',nv,'indices',sum(len(x) for x in alli))
