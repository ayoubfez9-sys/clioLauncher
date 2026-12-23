"""parcours réels : on laisse le jeu tourner et on vérifie que les corps suivent l'état du jeu, sans erreur"""
import asyncio
from playwright.async_api import async_playwright
JS='''()=>{const H=__HA,G=H.G,B={bobo:H.BB,mira:H.MI,rat:H.RA,audi:H.AD},out=[],n={};H.AU.play=()=>null;H.AU.loop=()=>{};let pb=[];
 for(let k=0;k<14;k++){H.newNight(6);G.callT=1e9;let t=0,last='';while(G.state==='play'&&t<330){H.update(1/30);t+=1/30;const E=H.E;
   if(Math.random()<.01)H.act('mon');if(G.monitor&&Math.random()<.02)H.act('cam',1+Math.random()*7|0);if(!G.monitor){if((E.bobo.pos==='door')!==G.doorL&&Math.random()<.05)H.act('doorL');if((E.rat.stage===2)!==G.vent&&Math.random()<.1)H.act('vent');const m=E.mira.pos==='door';if(m!==G.lightR&&Math.random()<.05)H.act('lightR',m)}else if(E.audi.pos==='sas'&&Math.random()<.05){H.act('cam',1);H.act('lure')}
   const s=E.silbon;if(s.ph==='come'&&s.d===4&&!G.mask&&Math.random()<.05){H.act('mask')}if(G.mask&&(s.safe||s.ph==='idle')){G.maskT=0;H.act('mask')}
   for(const q in B){const b=B[q],c=H.camOf(q);if(b.on){for(const j of ['hips','head','chest']){const w=b.W[j];if(!w||w.some(x=>!isFinite(x))){pb.push('NaN '+q+' '+b.scene);b.stop()}}const h=b.W.head;if(h&&Math.abs(h[3])+Math.abs(h[7])>18)pb.push(q+' trop loin '+b.scene+' '+h[3].toFixed(1)+','+h[7].toFixed(1))}
     if(c&&!b.on)n[q+' absent']=(n[q+' absent']||0)+1;if(c&&b.on&&b.view!==c&&b.view!=='office')n[q+' mauvaise vue']=(n[q+' mauvaise vue']||0)+1;n[q+' '+(b.on?b.scene+(typeof b.view==='number'?b.view:''):'-')]=(n[q+' '+(b.on?b.scene+(typeof b.view==='number'?b.view:''):'-')]||0)+1}
   if(pb.length>5)break}
  if(G.state==='scare'){const b=G.js.b;let m=9;for(let i=0;i<120&&G.state==='scare';i++){b.direct(1/60);if(b.on){const h=b.W.head,d=Math.hypot(h[3],h[7]+1.5,h[11]-1.3);if(i>50)m=Math.min(m,d)}}out.push(G.js.who+' '+t.toFixed(0)+'s tête à '+m.toFixed(2)+' m');H.TROIS.arret();H.SB.stop()}else out.push(G.state+' '+t.toFixed(0)+'s')}
 G.state='menu';return [out,n,pb]}'''
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio']); pg=await b.new_page(viewport={'width':320,'height':180}); pg.on('pageerror',lambda e:print('ERR',str(e)[:300]))
        await pg.goto('file:///home/claude/v4/hors-antenne.html'); await pg.wait_for_function('window.__HA&&__HA.LOAD.ready',timeout=120000,polling=300); await pg.evaluate("__HA.G.paused=true")
        o,n,pb=await pg.evaluate(JS); print(o); print({k:n[k] for k in sorted(n)}); print('problèmes',pb[:8]); await b.close()
try: asyncio.run(main())
except Exception as e: print('ECHEC',str(e)[:900])
