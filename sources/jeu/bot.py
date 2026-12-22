import asyncio,json,sys
from playwright.async_api import async_playwright
N=int(sys.argv[1]) if len(sys.argv)>1 else 60
cfg=dict(N=N,nights=[1,2,3,4,5,6],sk={'bon':dict(r0=.5,r1=1.2,miss=.01,scan=9),'moyen':dict(r0=.9,r1=2.2,miss=.03,scan=8)})
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio']); pg=await b.new_page(viewport={'width':320,'height':180}); pg.on('pageerror',lambda e:print('ERR',str(e)[:300]))
        await pg.goto('file:///home/claude/v4/hors-antenne.html'); await pg.wait_for_function('window.__HA&&__HA.LOAD.ready',timeout=120000,polling=300)
        r=await pg.evaluate(open('bot.js').read().strip(),cfg)
        for k,v in r.items(): print(k,v)
        await b.close()
asyncio.run(main())
