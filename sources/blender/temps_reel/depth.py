import sys; sys.path.insert(0,'/home/claude/b3d')
from rooms import *; import cams as C
def dep(name,w,h):
    s=bpy.context.scene; m=bpy.data.materials.new('dep'); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); cd=t.nodes.new('ShaderNodeCameraData'); e=t.nodes.new('ShaderNodeEmission'); o=t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(cd.outputs['View Distance'],e.inputs[0]); t.links.new(e.outputs[0],o.inputs[0]); s.view_layers[0].material_override=m
    for l in s.objects:
        if l.type=='LIGHT' or l.name.startswith('ri'): l.hide_render=True
    r=s.render; r.resolution_x=w; r.resolution_y=h; r.resolution_percentage=100; c=s.cycles; c.device='CPU'; c.samples=1; c.use_denoising=False; c.use_adaptive_sampling=False; c.max_bounces=0; c.pixel_filter_type='BOX'; c.filter_width=.01; r.image_settings.file_format='OPEN_EXR'; r.image_settings.color_depth='32'; r.image_settings.color_mode='RGB'; r.filepath='/tmp/dep.exr'; bpy.ops.render.render(write_still=True)
    im=bpy.data.images.load('/tmp/dep.exr'); a=np.empty(im.size[0]*im.size[1]*4,np.float32); im.pixels.foreach_get(a); a=a.reshape(im.size[1],im.size[0],4)[::-1,:,0]; bpy.data.images.remove(im); np.save('/home/claude/b3d/rt/dep_'+name+'.npy',a); print('PROF',name,a.min(),np.median(a),a.max(),flush=True)
    cam=s.camera; M=cam.matrix_world; print('CAM',name,[round(v,5) for r_ in M for v in r_],cam.data.lens,cam.data.sensor_width,flush=True)
reset(); o=build_office(); office_cam()
for k in ('shutL','shutR','vshut'):
    for x in o[k].children: x.hide_render=True
print('LAMPE',o['lamp'][0].matrix_world.translation,o['lamp'][0].type if hasattr(o['lamp'][0],'type') else '',o['lamp'][0].data.type,[ (l.name,tuple(l.matrix_world.translation)) for l in o['blk']])
for l in bpy.context.scene.objects:
    if l.type=='LIGHT': print('LUM office',l.name,l.data.type,[round(v,2) for v in l.location],[round(v,2) for v in l.data.color],round(l.data.energy,1))
dep('bur',2048,848)
for n in (3,5):
    reset(); C.CAMS[n]()
    for l in bpy.context.scene.objects:
        if l.type=='LIGHT': print('LUM',n,l.name,l.data.type,[round(v,2) for v in l.matrix_world.translation],[round(v,2) for v in l.data.color],round(l.data.energy,1),[round(v,2) for v in (l.matrix_world.to_3x3()@Vector((0,0,-1)))])
    dep(f'c{n}',960,540)
