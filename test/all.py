# Un robot joue les 20 niveaux en entier dans la vraie boucle de jeu (pas de temps irrégulier), sans rendu.
import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=await (await b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)).new_page()
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
        await pg.goto('file:///home/claude/lumiroll/dist/test.html?autotest=1'); await pg.wait_for_function('window.__app&&window.__app.game&&window.__app.game.L',timeout=60000)
        await pg.evaluate("()=>{const a=__app;a.loop=()=>{};for(let m=0;m<20;m++)a.save.level('L'+String(m+1).padStart(2,'0')).unlocked=true;}")
        ok=0
        for i in range(20):
            r=await pg.evaluate("""(i)=>{const a=__app,g=a.game;g.load(i);const tx=new Map(__TEST_PATHS[i].map(p=>[p[0],p[1]]));let last=-1;g.bot={control(b){const r=Math.floor(b.z+1e-9);if(r!==last){last=r;if(tx.has(r+1))b.tx=tx.get(r+1);}}};
              g._go();a.testClock.t=g.ball.t;const R=a.renderer.render;a.renderer.render=()=>{};let n=0,mx=0;const t0=performance.now();while(g.state==='play'&&n<2e5){const dt=(1/90)*(0.6+1.3*Math.random());a.testClock.t+=dt;const q=performance.now();g.frame(dt);mx=Math.max(mx,performance.now()-q);n++;}
              a.renderer.render=R;return {n:i+1,etat:g.state,mort:g.ball.death,obst:g.ball.hitObs&&g.ball.hitObs.k,p:g.progress(),etoiles:g.runStats.stars.join(''),msMoy:+((performance.now()-t0)/n).toFixed(2),mem:a.renderer.r.info.memory.geometries};}""",i)
            ok+=r['etat']=='won'; print(json.dumps(r,ensure_ascii=False))
        # contrôle tactile réel : glisser de 80 px doit déplacer la balle de ~80 px à l'écran
        await pg.evaluate("()=>{const g=__app.game;g.load(0);g.bot=null;__app.ui.show('game');document.getElementById('loading').classList.add('off');}")
        c=await pg.context.new_cdp_session(pg)
        T=lambda t,x:c.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[] if t=='touchEnd' else [{'x':x,'y':600}]})
        await T('touchStart',150); px=await pg.evaluate("()=>{const g=__app.game;window.PX=()=>{const v=g.ballView.group.position.clone().project(__app.renderer.camera);return (v.x+1)/2*innerWidth};g.frame(1/60);g.rig.update=((f)=>function(...a){return f.apply(this,a)})(g.rig.update);return [g.state,PX(),g.ball.x]}")
        for x in range(158,238,8): await T('touchMove',x)
        q=await pg.evaluate("()=>{const g=__app.game,cam=__app.renderer.camera.clone();for(let k=0;k<4;k++){__app.testClock.t+=1/60;g.frame(1/60)}const v=g.ballView.group.position.clone().project(cam);return [(v.x+1)/2*innerWidth,g.ball.x]}")
        print('tactile',px,q); print('gagnés',ok,'/ 20',errs[:5] or 'aucune erreur'); await b.close()
asyncio.run(main())
