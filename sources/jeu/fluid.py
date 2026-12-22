"""mesure la fluidité : déplacement et rotation de chaque partie du corps d'une image à la suivante, à 60 images/s"""
import asyncio,json
from playwright.async_api import async_playwright
JS='''()=>{const H=__HA,G=H.G,S=H.SB,out={};H.AU.play=()=>null;H.newNight(3);G.callT=1e9;
 const K=['hips','chest','head','hat','jaw','elL','haL','elR','haR','knL','anL','knR','anR','sack','fR02','fL02'];
 const run=(nm,init,T,tick)=>{init();const L={},R=[];let P=null,PV={};for(let i=0;i<T*60;i++){tick(1/60);const N={};for(const k of K)N[k]=S.W[k].slice();for(let b=0;b<(S.boneM||[]).length;b++)N['os'+b]=S.boneM[b].slice();if(P)for(const k in N)if(P[k]){const a=N[k],b=P[k],v=[a[3]-b[3],a[7]-b[7],a[11]-b[11]],d=Math.hypot(...v),tr=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[4]*b[4]+a[5]*b[5]+a[6]*b[6]+a[8]*b[8]+a[9]*b[9]+a[10]*b[10],r=Math.acos(Math.max(-1,Math.min(1,(tr-1)/2)))*57.3,ac=PV[k]?Math.hypot(v[0]-PV[k][0],v[1]-PV[k][1],v[2]-PV[k][2]):0;PV[k]=v;if(isNaN(d))return out[nm]='NaN '+k+' '+S.q;(L[k]=L[k]||[0,0,0,0,0,0]);if(d>L[k][0]){L[k][0]=d;L[k][1]=S.q}if(ac>L[k][2]){L[k][2]=ac;L[k][3]=S.q}if(r>L[k][4]){L[k][4]=r;L[k][5]=S.q}}P=N;}out[nm]=Object.entries(L).map(([k,v])=>k.padEnd(6)+' vitesse max '+(v[0]*100).toFixed(1)+' cm/img à '+v[1].toFixed(2)+'s | à-coup '+(v[2]*100).toFixed(1)+' cm à '+v[3].toFixed(2)+'s | rotation '+v[4].toFixed(1)+'° à '+v[5].toFixed(2)+'s').join('\\n');};
 run('VISITE',()=>S.enter(),15.8,dt=>S.direct(dt)); run('ATTAQUE depuis la porte',()=>{S.enter();for(let i=0;i<78;i++)S.direct(1/60);S.attack()},1.8,dt=>S.direct(dt)); run('COULOIR',()=>S.corridor(3),5.5,dt=>S.direct(dt));
 // pieds : glissent-ils au sol ?
 S.enter();let gl=0,n=0,q0=null;for(let i=0;i<60*15.5;i++){S.direct(1/60);const f=['anL','anR'].map(k=>S.W[k].slice());if(q0)f.forEach((m,j)=>{const w=S.walk,F=S.F[j?'R':'L'];if(F&&F.p[2]<.001&&!(w&&w.sd===(j?'R':'L'))){gl=Math.max(gl,Math.hypot(m[3]-q0[j][3],m[7]-q0[j][7]));n++}});q0=f}out['PIEDS']='glissement max du pied posé '+(gl*100).toFixed(2)+' cm/img sur '+n+' images';S.stop();G.state='menu';return out}'''
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio']); pg=await b.new_page(viewport={'width':320,'height':180}); pg.on('pageerror',lambda e:print('ERR',str(e)[:300]))
        await pg.goto('file:///home/claude/v4/hors-antenne.html'); await pg.wait_for_function('window.__HA&&__HA.LOAD.ready',timeout=120000,polling=300)
        for k,v in (await pg.evaluate(JS)).items(): print('==',k); print(v)
        await b.close()
asyncio.run(main())
