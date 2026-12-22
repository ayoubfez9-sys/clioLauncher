# Capture chaque niveau demandé à plusieurs instants. usage: worlds.py "0,2,4" "0.2,0.5,0.8" sortie.png
import asyncio, sys
from playwright.async_api import async_playwright
from PIL import Image
pairs=[a.split(':') for a in sys.argv[1].split(',')]; out=sys.argv[2]; q='high'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=await (await b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)).new_page()
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
        await pg.goto('file:///home/claude/lumiroll/dist/test.html?autotest=1'); await pg.wait_for_function('window.__app&&window.__app.game&&window.__app.game.L',timeout=60000)
        await pg.evaluate("""(q)=>{const a=window.__app;a.loop=()=>{};a.save.data.settings.quality=q;a.applySettings(true);for(let m=0;m<20;m++)a.save.level('L'+String(m+1).padStart(2,'0')).unlocked=true;}""",q)
        ims=[]
        for i,f in pairs:
            if True:
                i=int(i)
                r=await pg.evaluate("""([i,f])=>{const a=window.__app,g=a.game;g.load(i);a.ui.show('game');document.getElementById('loading').classList.add('off');
                 const tx=new Map(window.__TEST_PATHS[i].map(p=>[p[0],p[1]]));let last=-1;g.bot={control(b){const r=Math.floor(b.z+1e-9);if(r!==last){last=r;if(tx.has(r+1))b.tx=tx.get(r+1);}}};
                 g._go();a.testClock.t=g.ball.t;const L=g.L,os=L.obs.filter(o=>o.k===f&&o.r>40);const o=os[Math.floor(os.length/2)];const T=(o.r-6.5)/L.speed;const R=a.renderer.render;a.renderer.render=()=>{};
                 while(g.ball.t<T&&g.state==='play'){a.testClock.t=g.ball.t+1/60;g.frame(1/60);}
                 a.renderer.render=R;a.testClock.t=g.ball.t+1/60;g.frame(1/60);document.querySelectorAll('.toast').forEach(t=>t.remove());
                 const inf=a.renderer.r.info.render;return [g.state,g.ball.death,inf.calls,inf.triangles,a.renderer.canvas.toDataURL('image/jpeg',.9).length];}""",[i,f])
                await pg.wait_for_timeout(60)
                fn=f'test/w_{i}_{f}.png'; await pg.screenshot(path=fn); ims.append(Image.open(fn).convert('RGB')); print(i,f,r)
        print(errs[:8] or 'ok'); await b.close()
        W,H=ims[0].size; n=5 if len(ims)>8 else 4; rows=-(-len(ims)//n); k=.62
        S=Image.new('RGB',(int(W*k)*n,int(H*k)*rows))
        for j,im in enumerate(ims): S.paste(im.resize((int(W*k),int(H*k))),((j%n)*int(W*k),(j//n)*int(H*k)))
        S.save(out)
asyncio.run(main())
