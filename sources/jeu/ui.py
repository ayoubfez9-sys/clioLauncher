import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio'])
        for mob,W,H in ((True,844,390),(True,390,844),(False,1280,720)):
            c=await b.new_context(viewport={'width':W,'height':H},has_touch=mob,is_mobile=mob); pg=await c.new_page(); er=[]
            pg.on('pageerror',lambda e:er.append(str(e)[:300])); pg.on('console',lambda m:er.append(m.text[:200]) if m.type=='error' else None)
            await pg.goto('file:///home/claude/v4/hors-antenne.html'); await pg.wait_for_function('window.__HA&&__HA.LOAD.ready',timeout=120000,polling=300); await pg.wait_for_timeout(500)
            t=lambda s:(pg.tap(s) if mob else pg.click(s)); st=lambda k:pg.evaluate(f'__HA.G.{k}'); res=[]
            await t('[data-n="2"]'); await t('#startBtn'); res.append(await st('state')); await t('#intro'); await pg.wait_for_timeout(600); res.append(await st('state')); await pg.evaluate("__HA.G.callT=1e9;__HA.E.silbon.t=999")
            await t('[data-act=doorL]'); res.append(('porteG',await st('doorL'))); await t('[data-act=doorL]'); await t('[data-act=vent]'); res.append(('grille',await st('vent'))); await t('[data-act=vent]')
            await t('[data-act=mon]'); await pg.wait_for_timeout(500); await t('[data-act=cam][data-v="2"]'); res.append(('cam',await st('cam'))); await t('#lure'); res.append(('leurre',round(await st('lureCD')))); await t('#maskBtn'); await pg.wait_for_timeout(600); res.append(('masque',await st('mask'),'écran',await st('monitor'))); await pg.wait_for_timeout(300); await t('#maskBtn'); res.append(('masque',await st('mask')))
            if not mob:
                await pg.keyboard.down('q'); await pg.wait_for_timeout(200); res.append(('lumQ',await st('lightL'))); await pg.keyboard.up('q'); res.append(('lumQ',await st('lightL'))); await pg.wait_for_timeout(500); await pg.keyboard.press('f'); res.append(('F',await st('mask'))); await pg.wait_for_timeout(500); await pg.keyboard.press('f')
            else:
                bx=await pg.locator('[data-act=lightR]').bounding_box(); s=await c.new_cdp_session(pg); P=[{'x':bx['x']+20,'y':bx['y']+20}]; await s.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':P}); await pg.wait_for_timeout(250); res.append(('lumD',await st('lightR'))); await s.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]}); await pg.wait_for_timeout(80); res.append(('lumD',await st('lightR')))
                y0=await st('yawT'); await s.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':W/2,'y':170}]}); 
                for i in range(6): await s.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':W/2-18*i,'y':170}]})
                await s.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]}); res.append(('regard',round(y0,2),round(await st('yawT'),2)))
            await t('#pauseBtn'); res.append(('pause',await st('paused'))); await t('#resume'); res.append(('pause',await st('paused'))); print(W,H,res,er or 'aucune erreur')
            # débordements : boutons visibles hors écran ou superposés
            for nm,js in (('régie',''),('caméras',"__HA.act('mon')")):
                if js: await pg.evaluate(js); await pg.wait_for_timeout(400)
                print('  ',nm,await pg.evaluate('''()=>{const q=[...document.querySelectorAll('button,#pw,#time')].filter(e=>e.offsetParent!==null&&getComputedStyle(e).visibility!=='hidden').map(e=>[e.dataset.act?e.dataset.act+(e.dataset.v||''):e.id,e.getBoundingClientRect()]);const o=[];for(const[a,r]of q){if(r.left<-1||r.top<-1||r.right>innerWidth+1||r.bottom>innerHeight+1)o.push('hors écran '+a);for(const[b,s]of q)if(a<b&&r.left<s.right-1&&s.left<r.right-1&&r.top<s.bottom-1&&s.top<r.bottom-1)o.push(a+'×'+b);}return o.join(', ')||'rien ne se chevauche'}'''))
            await c.close()
        await b.close()
asyncio.run(main())
