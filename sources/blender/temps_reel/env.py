import sys; sys.path.insert(0,'/home/claude/b3d'); sys.argv=['x']
from render_all import *
import os
reset(); o=build_office(); office_cam()
for k in ('shutL','shutR','vshut'):
    for x in o[k].children: x.hide_render=True
setl(o,desk=.75,scr=1,blk=2.2)
area('mo',(-2.4,.3,2.2),(0,.2,1.2),.5,34,(.42,.58,1)); area('fc',(.15,-1.35,.55),(-.1,.2,1.6),.25,3.0,(.80,.88,1)); area('bk',(1.4,1.5,2.4),(-.2,.3,1.6),.4,20,(1,.62,.32))
shot('o_vide',PW,PH,48); print('VIDE FINI',flush=True)
