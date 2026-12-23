"""film.py sortie colonnes largeur 'js de départ' t0 t1 n [scene] : avance le jeu à pas fixe et prend n images entre t0 et t1"""
import sys,asyncio,base64,io
from playwright.async_api import async_playwright
from PIL import Image
out,cols,W,setup,t0,t1,n=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4],float(sys.argv[5]),float(sys.argv[6]),int(sys.argv[7]); H=int(W*9/16) if len(sys.argv)<9 else int(sys.argv[8]); vid=len(sys.argv)>9
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio']); pg=await b.new_page(viewport={'width':W,'height':H}); er=[]
        pg.on('console',lambda m:er.append(m.text[:400]) if m.type=='error' or 'GL' in m.text and 'stall' not in m.text else None); pg.on('pageerror',lambda e:er.append('ERR '+str(e)[:400]+(e.stack or '')[:300]))
        await pg.goto('file:///home/claude/v4/hors-antenne.html'); await pg.wait_for_function('window.__HA&&__HA.LOAD.ready',timeout=120000,polling=300)
        if er: print('\n'.join(er[:4]))
        await pg.evaluate("()=>{const H=__HA,G=H.G;H.newNight(3);G.callT=1e9;G.dark=0;G.shL=0;for(const k of ['bobo','mira','rat','audi'])H.E[k].base=0;H.GLX.scale=1;window.CL=0;window.FULL="+('true' if vid else 'false')+";"+setup+";G.paused=true;window.adv=(to,dt)=>{while(CL<to-1e-6){CL+=dt;if(G.state==='play')H.update(dt);else if(G.state!=='scare')return;if(FULL||G.state==='scare'||CL>=to-1e-6){if(!FULL&&G.state==='play'){G.yaw=G.yawT;G.pitch=G.pitchT||0;G.maskA=G.mask?1:0;G.monA=G.monitor?1:0;G.shL=G.doorL?1:0;}H.render(CL,dt);}}return document.querySelector('#cv').toDataURL('image/jpeg',.9)}}")
        ims=[]
        for i in range(n):
            t=t0+(t1-t0)*i/max(1,n-1); u=await pg.evaluate(f"adv({t},{'1/30' if vid else '1/20'})")
            if not u: break
            ims.append(Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGB'))
            if vid: ims[-1].save(f'{out}_{i:04d}.jpg',quality=92)
        print('\n'.join(er[:6]) or 'aucune erreur',len(ims)); await b.close()
        if not vid:
            w,h=ims[0].size; S=Image.new('RGB',(w*cols,h*((len(ims)+cols-1)//cols)))
            for i,m in enumerate(ims): S.paste(m,(i%cols*w,i//cols*h))
            S.save(out)
try: asyncio.run(main())
except Exception as e: print('ECHEC',str(e)[:700])
