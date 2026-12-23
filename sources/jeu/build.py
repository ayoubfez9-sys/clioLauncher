import sys,base64,glob,os
D=sys.argv[1]; b=lambda p:base64.b64encode(open(glob.glob(f'/home/claude/v4/f_*{p}*/package/files/{p}-latin-400-normal.woff2')[0],'rb').read()).decode()
s=open('shell.html').read().replace('/*VT*/',b('vt323')).replace('/*AN*/',b('anton')).replace('/*ENGINE*/',open('engine.js').read().replace('/*SALLES*/',open('salles.js').read()).replace('/*CORPS*/',open('corps.js').read()).replace('/*SILANIM*/',open('silanim.js').read()).replace('/*BETES*/',open('betes.js').read())).replace('/*ASSETS*/',open(f'assets_{D}.json').read())
open('hors-antenne.html','w').write(s); print('page',len(s.encode())/1048576,'Mio')
