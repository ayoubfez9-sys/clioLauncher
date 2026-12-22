import asyncio, sys, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=await (await b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)).new_page()
        pg.on('pageerror',lambda e:print('ERR',e))
        await pg.goto('file:///home/claude/lumiroll/dist/test.html?autotest=1'); await pg.wait_for_function('window.__app&&window.__app.game&&window.__app.game.L',timeout=60000)
        for i in [0,5,11,19]:
            r=await pg.evaluate("""(i)=>{const a=window.__app,g=a.game;a.loop=()=>{};a.save.data.settings.quality='medium';a.applySettings(true);g.load(i);
             const tx=new Map(window.__TEST_PATHS[i].map(p=>[p[0],p[1]]));let last=-1;g.bot={control(b){const r=Math.floor(b.z+1e-9);if(r!==last){last=r;if(tx.has(r+1))b.tx=tx.get(r+1);}}};
             g._go();a.testClock.t=g.ball.t;const T=g.L.finishRow*.5/g.L.speed;const R=a.renderer.render;a.renderer.render=()=>{};let n=0;const t0=performance.now();
             while(g.ball.t<T&&g.state==='play'){a.testClock.t=g.ball.t+1/60;g.frame(1/60);n++;}
             const cpu=(performance.now()-t0)/n;a.renderer.render=R;a.renderer.r.info.autoReset=false;a.renderer.r.info.reset();g.frame(1/60);const f=a.renderer.r.info.render;return {i,cpuMsParImage:+cpu.toFixed(2),drawCalls:f.calls,triangles:f.triangles};}""",i)
            print(json.dumps(r))
        await b.close()
asyncio.run(main())
