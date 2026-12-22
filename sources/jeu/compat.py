import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio'])
        for nm,init in (('WebGL 1 seulement',"const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,o){return t==='webgl2'?null:g.call(this,t,o)}"),('WebGL 2',''),('sans WebGL',"HTMLCanvasElement.prototype.getContext=()=>null")):
            pg=await b.new_page(viewport={'width':640,'height':360}); er=[]
            pg.on('pageerror',lambda e:er.append('ERR '+str(e)[:200])); pg.on('console',lambda m:er.append(m.text[:200]) if m.type=='error' or 'INVALID' in m.text else None)
            if init: await pg.add_init_script(init)
            await pg.goto('file:///home/claude/v4/hors-antenne.html')
            if nm=='sans WebGL': await pg.wait_for_timeout(1500); print(nm,await pg.evaluate("document.querySelector('#startBtn').textContent"),er or 'aucune erreur'); continue
            await pg.wait_for_function('window.__HA&&__HA.LOAD.ready',timeout=120000,polling=300)
            await pg.evaluate("()=>{const H=__HA,G=H.G;H.newNight(3);G.callT=1e9;G.mask=true;H.silbonEnter();for(let i=0;i<430;i++)H.update(1/60)}"); await pg.wait_for_timeout(1500); await pg.screenshot(path=f'sh/c_{"1" if "1" in nm else "2"}.png'); r=[await pg.evaluate("[__HA.SB.ok,!!__HA.SB.w2,__HA.G.state]")]
            if nm=='WebGL 2':
                await pg.evaluate("()=>{window.lx=__HA.GLX.gl.getExtension('WEBGL_lose_context');lx.loseContext()}"); await pg.wait_for_timeout(600); r.append(await pg.evaluate("['pause',__HA.G.paused]")); await pg.evaluate("lx.restoreContext()"); await pg.wait_for_timeout(1200); await pg.evaluate("document.querySelector('#resume').click()"); await pg.wait_for_timeout(1500); await pg.screenshot(path='sh/c_3.png'); r.append(await pg.evaluate("[__HA.SB.ok,__HA.G.paused,__HA.GLX.lost]"))
            print(nm,r,er[:4] or 'aucune erreur'); await pg.close()
        await b.close()
asyncio.run(main())
