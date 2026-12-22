# Capture chaque niveau demandé à plusieurs instants. usage: worlds.py "0,2,4" "0.2,0.5,0.8" sortie.png
import asyncio, sys
from playwright.async_api import async_playwright
from PIL import Image
import json,base64,io
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=await (await b.new_context(viewport={'width':390,'height':520},has_touch=True,is_mobile=True)).new_page()
        await pg.goto('file:///home/claude/lumiroll/dist/test.html?autotest=1'); await pg.wait_for_function('window.__app&&window.__app.game&&window.__app.game.L',timeout=60000)
        await pg.evaluate("""()=>{const a=window.__app;a.loop=()=>{};a.save.data.settings.quality='high';a.applySettings(true);document.getElementById('ui').style.display='none';document.getElementById('loading').style.display='none';document.getElementById('flash').style.display='none';for(let m=0;m<20;m++)a.save.level('L'+String(m+1).padStart(2,'0')).unlocked=true;}""")
        out=[]
        for i in range(20):
            await pg.evaluate("""(i)=>{const a=window.__app,g=a.game;g.load(i);const tx=new Map(window.__TEST_PATHS[i].map(p=>[p[0],p[1]]));let last=-1;g.bot={control(b){const r=Math.floor(b.z+1e-9);if(r!==last){last=r;if(tx.has(r+1))b.tx=tx.get(r+1);}}};
              g._go();a.testClock.t=g.ball.t;const h=g.L.obs.filter(o=>o.k==='hammer'&&o.r>60);const row=(h[Math.floor(h.length/2)]||{r:200}).r-9;const R=a.renderer.render;a.renderer.render=()=>{};
              while(g.ball.z<row&&g.state==='play'){a.testClock.t=g.ball.t+1/60;g.frame(1/60);}a.renderer.render=R;a.testClock.t=g.ball.t+1/60;g.frame(1/60);}""",i)
            await pg.wait_for_timeout(40)
            im=Image.open(io.BytesIO(await pg.screenshot())).convert('RGB').resize((270,360),Image.LANCZOS); f=io.BytesIO(); im.save(f,'JPEG',quality=74); out.append('data:image/jpeg;base64,'+base64.b64encode(f.getvalue()).decode())
        json.dump(out,open('src/thumbs.json','w')); print(len(json.dumps(out))//1024,'Ko'); await b.close()
asyncio.run(main())
