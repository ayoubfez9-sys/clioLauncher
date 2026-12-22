import sys,asyncio,json
from playwright.async_api import async_playwright
SC=json.load(open(sys.argv[1])); W,H=int(sys.argv[2]),int(sys.argv[3]); pre=sys.argv[4]; mob=len(sys.argv)>5
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio','--autoplay-policy=no-user-gesture-required'])
        c=await b.new_context(viewport={'width':W,'height':H},has_touch=mob,is_mobile=mob); pg=await c.new_page(); ms=[]
        pg.on('console',lambda m:ms.append(m.type+': '+m.text[:300]) if m.type in('error','warning') and 'GPU stall' not in m.text else None); pg.on('pageerror',lambda e:ms.append('ERR '+str(e)[:400]))
        await pg.goto('file:///home/claude/v4/hors-antenne.html'); await pg.wait_for_function('window.__HA&&__HA.LOAD.ready',timeout=120000,polling=300)
        for n,js,w in SC:
            if js: await pg.evaluate('()=>{const H=__HA,G=H.G;'+js+'}')
            await pg.wait_for_timeout(w); await pg.screenshot(path=f'sh/{pre}{n}.png')
        print('\n'.join(ms[:12]) or 'aucune erreur'); print(await pg.evaluate("[__HA.G.state,__HA.GLX.scale,__HA.GLX.w,__HA.GLX.h,Object.keys(__HA.AU.b).length]")); await b.close()
asyncio.run(main())
