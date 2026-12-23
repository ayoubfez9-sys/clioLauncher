import sys; sys.path.insert(0,'/home/claude/b3d'); sys.argv=['x']
from render_all import *
reset(); o=build_office(); office_cam()
for k in ('shutL','shutR','vshut'):
    for x in o[k].children: x.hide_render=True
setl(o,air=1); shot('o_air2',PW,PH,56); print('AIR FINI',flush=True)
