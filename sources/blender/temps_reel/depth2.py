import sys; sys.path.insert(0,'/home/claude/b3d'); exec(open('/home/claude/b3d/rt/depth.py').read().split("reset(); o=build_office()")[0])
import json; R={}
def lums():
    bpy.context.view_layer.update(); L=[]
    for l in bpy.context.scene.objects:
        if l.type=='LIGHT' and l.data.energy>1e-3:
            M=l.matrix_world; d=(M.to_3x3()@Vector((0,0,-1))).normalized(); e={'n':l.name,'k':{'AREA':'area','POINT':'pt','SPOT':'spot','SUN':'sun'}[l.data.type],'p':[round(v,3) for v in M.translation],'d':[round(v,3) for v in d],'c3':[round(v,3) for v in l.data.color],'w':round(l.data.energy,2)}
            if l.data.type=='SPOT': e['c']=round(math.cos(l.data.spot_size/2),3)
            L.append(e)
    return L
if 'bur' in sys.argv or 1:
    reset(); o=build_office(); office_cam()
    for k in ('shutL','shutR','vshut'):
        for x in o[k].children: x.hide_render=True
    for kk in ('desk','neon','hallL','hallR','air','blk'): setl(o,**{kk:1}); R['bur_'+kk]=lums()
    for x in bpy.context.scene.objects:
        if x.type=='MESH' and x.data.materials and x.data.materials[0] and x.data.materials[0].name.startswith('glass'): x.hide_render=True; print('VITRE',x.name)
    dep('bur2',2048,848)
for n in range(1,8):
    reset(); C.CAMS[n](); R['c%d'%n]=lums(); 
    if n not in (3,5): dep(f'c{n}',960,540)
    cam=bpy.context.scene.camera; R['cam%d'%n]={'m':[round(v,5) for r_ in cam.matrix_world for v in r_][:12],'lens':cam.data.lens}
json.dump(R,open('/home/claude/b3d/rt/lums.json','w')); print('FINI PROF')
