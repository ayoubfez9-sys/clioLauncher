(cfg)=>{ const H=__HA,G=H.G,out={}; H.AU.play=()=>null; H.AU.loop=()=>{}; H.AU.muffle=()=>{}; 
 const run=(n,sk)=>{ H.newNight(n); G.callT=1e9; let seen={}, busy=0, scan=4, mode=null, mT=0, t=0; const R=()=>sk.r0+Math.random()*(sk.r1-sk.r0), dt=.05;
  const cue=(k,on)=>{ if (!on){ delete seen[k]; return false; } if (seen[k]===undefined) seen[k]=t+(Math.random()<sk.miss?R()+3.5:R()); return t>=seen[k]; };
  let pMin=100;
  while (G.state==='play'&&t<420){ const E=H.E; H.update(dt); t+=dt; if (G.state!=='play') break; busy-=dt; if (busy>0) continue; const s=E.silbon, a=(k,v)=>{ H.act(k,v); busy=.3; };
   const sB=cue('b',E.bobo.pos==='door'), sM=cue('m',E.mira.pos==='door'), sR=cue('r',E.rat.stage===2), sA=cue('a',E.audi.pos==='sas'), sS=cue('s',s.ph==='come'&&s.d===4), sG=cue('g',!!G.ghost), sSafe=cue('sf',s.safe);
   if (G.out) continue;
   if (G.mask){ if ((s.ph==='in'&&sSafe)||(s.ph==='idle')) a('mask'); continue; }
   if (sS){ a('mask'); continue; }
   if (G.lightR&&E.mira.pos!=='door'){ a('lightR',false); continue; }
   if (G.monitor&&(sB&&!G.doorL||sR&&!G.vent||sM&&!G.lightR)&&mode!=='lure'){ a('mon'); mode=null; continue; }
   if (sG&&!G.monitor){ a('mon'); mode='scan'; mT=t+.6; continue; }
   if (!G.monitor){ if (sR&&!G.vent){ a('vent'); continue; } if (sB&&!G.doorL){ a('doorL'); continue; } if (sM&&!G.lightR){ a('lightR',true); continue; }
     if (G.vent&&E.rat.stage!==2){ if (cue('vo',true)){ a('vent'); delete seen.vo; } continue; } if (G.doorL&&E.bobo.pos!=='door'){ if (cue('do',true)){ a('doorL'); delete seen.do; } continue; }
     if (sA&&G.lureCD<=0){ a('mon'); mode='lure'; mT=t+.5; continue; }
     scan-=.3; if (t>scan&&!sB&&!sM){ a('mon'); mode='scan'; mT=t+2.2+Math.random()*2; scan=t+sk.scan*(.7+.6*Math.random()); } }
   else { if (mode==='lure'){ if (t>mT){ if (!G.jam[1]&&G.cam!==1){ a('cam',1); mT=t+.3; } else if (G.cam===1&&G.jam[1]){ a('cam',2); mT=t+.3; } else { a('lure'); mode='scan'; mT=t+.3; } } }
     else if (t>mT){ a('mon'); mode=null; } else if (Math.random()<.04) a('cam',[1,2,3,5,6,7][Math.random()*6|0]); }
   pMin=G.power; }
  const r=G.state==='win'?'ok':G.why; return [r,Math.round(t),Math.round(G.power)]; };
 for (const [nm,sk] of Object.entries(cfg.sk)) for (const n of cfg.nights){ const c={}; let pw=0,k=0; for (let i=0;i<cfg.N;i++){ const [r,,p]=run(n,sk); c[r]=(c[r]||0)+1; if (r==='ok'){ pw+=p; k++; } } out[nm+' nuit '+n]=JSON.stringify(c)+' batterie restante '+(k?Math.round(pw/k):'-'); }
 G.state='menu'; return out; }
