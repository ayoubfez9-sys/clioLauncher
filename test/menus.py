import asyncio
from playwright.async_api import async_playwright
from PIL import Image
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=await (await b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)).new_page()
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('file:///home/claude/lumiroll/dist/test.html?autotest=1'); await pg.wait_for_timeout(5000)
        ims=[]
        async def sh(n): await pg.wait_for_timeout(700); await pg.screenshot(path=f'test/m_{n}.png'); ims.append(Image.open(f'test/m_{n}.png').convert('RGB'))
        await sh('menu')
        await pg.evaluate("for(let m=0;m<7;m++){const l=__app.save.level('L'+String(m+1).padStart(2,'0'));l.unlocked=true;if(m<5){l.best=100;l.done=true;l.stars=[1,m%2,1]}}__app.save.data.diamonds=1240")
        for s in ['levels','balls','settings']: await pg.evaluate(f"__app.ui.show('{s}')"); await sh(s)
        await pg.evaluate("__app.ui.openDetail(4)"); await sh('detail')
        await pg.evaluate("__app.startLevel(3)"); await pg.wait_for_timeout(1500); await sh('ready')
        await pg.evaluate("__app.loop=()=>{};const g=__app.game;g._go();g.ball.t=g.L.finishRow*.62/g.L.speed;g.ball.z=g.L.finishRow*.62;g.runStats.diamonds=64;g._die();__app.ui.showDefeat(g)"); await sh('defeat')
        await pg.evaluate("const g=__app.game;g.runStats.stars=[1,1,0];g._win();__app.ui.showVictory(g,g.result)"); await sh('win')
        print(errs or 'ok'); await b.close(); W,H=ims[0].size; k=.77
        S=Image.new('RGB',(int(W*k)*4,int(H*k)*2))
        for j,im in enumerate(ims): S.paste(im.resize((int(W*k),int(H*k))),((j%4)*int(W*k),(j//4)*int(H*k)))
        S.save('test/menus.png')
asyncio.run(main())
