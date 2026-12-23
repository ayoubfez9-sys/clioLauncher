/* ---- mise en scène ---- */
const DO=[0,.20], SACK=[.50,.02];          // où il s'arrête, où il pose le sac (repère du corps)
const TL={peek:1.45,sack:4.75,n:[5.35,7.35,9.35],say:1.5,safe:11.45,bye:12.6,gone:15.9};   // secondes depuis son arrivée
const SB=new Corps('sk',{noFront:true,hz0:1.12,eyes:[{j:'head',p:[-.0353,-.0838,.075],r:.052,c:[1,.93,.74]},{j:'head',p:[.0353,-.0838,.075],r:.052,c:[1,.93,.74]}],hair:{p:[.66,.30,.10,0],w:[.0011,1],c0:[.022,.020,.018],c1:[.085,.078,.070],s:[.045,26]}});
Object.assign(SB,{
  extra(W,loc,r){    // sac : sur le dos (0) ou au sol (1)
    const bk=mm(W.chest,mrot(.16,-.24,.3,[.10,.33,-.02])); this.backM=bk; if (this.sackK<=0||!this.sackG) W.sack=bk; else { const g=this.sackG, k=this.sackK, a=sm5(k), m=mblend(bk,g,a), out=md(r,[.42*Math.sin(Math.PI*k),.12*Math.sin(Math.PI*k),.10*Math.sin(Math.PI*k)]); m[3]+=out[0]; m[7]+=out[1]; m[11]+=out[2]; W.sack=m; } },
  extra2(W){    // os tenus
    const inR=mm(W.haR,mrot(0,Math.PI/2-.15,.1,[0,-.036,-.105])), inL=i=>mm(W.haL,mrot(.25*(i-1),Math.PI/2+.10-.26*(i-1),-.1+.1*i,[.01*(i-1),-.034-.024*i,-.10-.012*i])); const at=(w,i)=>w==='L'?inL(i):w==='R'?inR:mm(W.sack,mrot(.25,Math.PI/2-.35,.5*i,[.03*(i-1),0,.46])); this.boneM=this.bones.map(b=>mblend(at(b.from,b.i),at(b.to,b.i),sm5(b.k))); },
  begin(scene){ this.reset(); this.view=scene==='cam'?'cam':'office'; this.on=true; this.scene=scene; this.q=0; this.walk=null; this.gait=null; this.tgt=null; this.jit=null; this.lit=0; this.fl={}; this.attackT=0; },
  stop(){ this.on=false; this.scene=''; this.walk=null; },
  once(k){ if (this.fl[k]) return false; return this.fl[k]=true; },
  carry(){ // il tient le sac sur l'épaule, l'autre bras pend
    const sw=this.swing('L'); this.pose({HR:[[.15,-.06,1.70+this.s.hz.v-1.12],[-.1,1,.15],[0,-.2,-1],[.7,-.3,-.7]],cR:46,HL:[[-.33,-.12+sw,.66+this.s.hz.v-1.08],[.05,-.25,-1],[.55,-.8,.1],[-.5,.8,.1]],cL:18}); },
  // il passe la tête, marche jusqu'à vous
  enter(){ this.begin('in'); Object.assign(this.R,{x:-2.86,y:2.15,h:0,z:0}); this.F={L:{p:[-2.98,2.25,0],h:-.1,a:0},R:{p:[-2.74,2.0,0],h:.1,a:0}}; this.pose({hz:1.06,hips:[10,0,0],chest:[22,0,0],neck:[14,0,0],jaw:4,rol:-16}); this.carry(); this.solve(0); this.in_(0,0); this.fl={}; this.snap(); this.solve(0); },
  direct(dt){ if (!this.on) return; this.q+=dt; const q=this.q, s=this.s, R=this.R; this[this.scene+'_'](q,dt); this.step(dt); },
  in_(q,dt){ const s=this.s, R=this.R; this.lit=Math.min(1,this.lit+dt*1.6);
    if (q<TL.peek){ // les doigts sur le chambranle, puis la tête
      const a=sst(.35,1.0,q), w=p=>this.toRoot(p); s.HR.w=11; this.pose({chest:[24+34*a,0,10*a],hips:[10+6*a,0,0],neck:[14-4*a,0,0],hz:1.06-.05*a,rol:-20+34*sst(.9,1.35,q),HR:[w([-2.40,.99,1.62]),[1,-.12,.12],[.1,1,0],[-.3,.4,-1]],cR:30-16*Math.max(0,Math.sin(q*5)),HL:[[-.30,-.1,.62],[0,-.3,-1],[.6,-.8,0],[-.5,.8,.1]],cL:22}); this.H.R.tap=1; this.H.R.k=16; if (this.once('tap')) this.snd('griffe',.7,-52); if (q>.95&&this.once('snap')){ s.yaw.d+=5; this.snd('craque',.55,-50); } return; }
    this.H.R.tap=0; s.HR.w=8; this.H.R.k=10;
    if (this.once('go')) this.startWalk([[R.x,R.y],[-2.82,1.25],[-2.50,.60],[-1.85,.48],[-.95,.44],[DO[0]-.05,DO[1]+.05]],{n:6,dur:[.50,.48,.48,.46,.46,.48,.44],end:[DO[0],DO[1],0],first:'R',onStep:sd=>this.foot(sd)});
    if (q<TL.sack){ this.doWalk(dt); const dk=sst(-2.98,-2.62,R.x)*(1-sst(-1.75,-1.15,R.x))*(R.y<1.1?1:.4), nr=sst(-1.1,-.1,R.x); this.pose({hz:1.10-.10*dk-.09*nr,hips:[8+10*dk+6*nr,0,0],chest:[24+24*dk+12*nr,0,0],neck:[14-8*dk,0,0],rol:10*Math.sin(q*1.7),jaw:12}); this.carry(); return; }
    if (this.walk&&q<TL.bye) this.doWalk(dt);
    if (this.once('sackG')) this.sackG=mm(mrot(0,0,.25,[R.x+SACK[0],R.y+SACK[1],0]),mrot(0,0,0));
    if (q<TL.bye){ this.sackK=clamp((q-TL.sack)/.62,0,1);
      if (this.sackK<1){ const h=mp(this.W.sack,[0,0,.60]); this.pose({hips:[16,4,0],chest:[37,10,-14],neck:[14,0,0],hz:1.0,HR:[this.toRoot(h),[0,-.2,-1],[-.7,-.5,0],[.7,.6,.1]],cR:50,HL:[[-.36,-.18,.72],[0,-.4,-1],[.5,-.8,0],[-.6,.7,0]],cL:20}); s.HR.w=24; return; }
      if (this.once('thud')){ this.snd('sackdrop',.8,18); G.shake=Math.max(G.shake,.35); s.hz.d-=.5; } s.HR.w=9;
      let i=2; while (i>0&&q<TL.n[i]) i--; const u=q-TL.n[i], near=i===2?1:0, c=i===2?sst(.75,1.5,u):0; this.count(i,u,c); return; }
    // il range ses os, reprend le sac et s'en va sans vous quitter des yeux
    const v=q-TL.bye; if (this.once('bag')){ this.bones.forEach(b=>{ b.from=b.to; b.to='sack'; b.k=0; b.v=2.4; }); this.snd('bones',.5,15); this.y0=this.R.y; }
    if (v<1.0){ this.R.y=lerp(this.y0,DO[1],sm5(v/.8)); const d=sst(.0,.35,v)*(1-sst(.55,.95,v)); this.sackK=1-clamp((v-.40)/.55,0,1); if (v>.5) this.bones=[]; const h=mp(this.W.sack,[0,0,.60]); s.HR.w=v>.35?22:10; this.pose({hz:1.08-.12*d,hips:[12+8*d,4*d,0],chest:[28+18*d,8*d,-12*d],neck:[12,0,0],jaw:14,rol:-10,HR:[this.toRoot(h),[0,-.2,-1],[-.7,-.5,0],[.7,.6,.1]],cR:48,HL:[v<.4?[.30,-.20,.95]:[-.34,-.1,.68],[.1,-.3,-1],[.5,-.8,0],[-.5,.8,0]],cL:v<.4?40:20}); return; }
    this.sackK=0; s.HR.w=9; if (this.once('out')) this.startWalk([[R.x,R.y],[-.75,.36],[-1.75,.46],[-2.45,.52],[-2.84,1.15],[-2.86,2.9]],{n:7,dur:[.40,.36,.34,.34,.34,.34,.34,.34],end:null,first:'L',lift:.10,onStep:sd=>this.foot(sd)});
    if (this.walk&&!this.doWalk(dt)){} const dk=1-sst(-1.75,-1.15,R.x); this.pose({hz:1.09-.10*dk*(R.y<1?1:.5),hips:[8+8*dk,0,0],chest:[24+22*dk,0,0],neck:[12-6*dk,0,0],rol:14*Math.sin(q*3.1),jaw:16}); this.carry(); if (v>1.5&&this.once('crk')) this.snd('craque',.6,-30); },
  // un, deux, trois
  count(i,u,c){ const s=this.s, B=this.bones, d=sst(0,.40,u)*(1-sst(.70,1.15,u)), show=sst(.70,1.10,u), give=i<2?sst(1.62,1.95,u):0, say=Math.exp(-Math.pow((u-TL.say-.16)/.14,2));
    if (u>.42&&this.once('dig'+i)){ this.snd('bones',.32,18); } if (u>.62&&this.once('get'+i)) B.push({from:'sack',to:'R',k:0,v:3.2,i}); if (i<2&&u>1.80&&this.once('give'+i)){ const b=B[i]; b.from='R'; b.to='L'; b.k=0; b.v=6; }
    const hand=u<.42?[.47,-.05,.96]:u<.66?[.48,.01,.60]:u<.80?[.46,-.12,1.0]:give>0?[-.10,-.50,1.00+.02*i]:[.05-.02*i,-.56-.07*c,1.20-.12*c]; s.HR.w=u<.66?13:10;
    this.pose({hz:.99-.07*d-.09*c,hips:[17+8*d+5*c,5*d,-4*d],chest:[37+11*d+11*c,10*d-5*show*(1-c),-13*d+(i?6:-6)*show*(1-c)],neck:[15-3*c,0,0],jaw:13+20*say+9*c,rol:[-9,13,-24][i]*sst(.8,1.5,u)+(i===2?0:0),
      HR:[hand,u<.80?[0,-.1,-1]:[-.55,-.35,.75],u<.80?[-.6,-.6,0]:[.15,-.55,-.65],[.8,.35,-.45]],cR:u<.60?14:46,HL:[[-.29-.03*c,-.47-.08*c,.98-.08*c],[.45,-.45,.75],[.2,-.6,-.6],[-.85,.35,-.4]],cL:i||give>0?48:26});
    this.R.y=lerp(DO[1],DO[1]-.36,c); if (say>.5&&this.once('say'+i)) s.pit.d+=1.2; if (i===2){ for (const [j,t0] of [[0,2.15],[1,2.42],[2,2.72]]) if (u>t0&&this.once('sn'+j)){ s.pit.d-=2.6; if (!j) this.snd('renifle',.8,0); } if (u>1.05&&this.once('ck')){ s.rol.d-=160; this.snd('craque',.7,0); } } },
  // attaque : il fonce sur vous depuis l'endroit où il est
  attack(){ if (!this.on) this.enter(); this.scene='attack'; this.q=0; const R=this.R, d=Math.hypot(R.x,R.y+.42); this.rush=clamp(.16+d*.12,.24,.62); this.from=[R.x,R.y,R.h]; for (const b of this.bones) if (b.to!=='sack'){ b.from=b.to; b.to='sack'; b.k=0; b.v=5; } this.walk=null; this.sackG=this.sackG||mm(mrot(0,0,.3,[R.x+.2,R.y+.3,0]),mrot(0,0,0)); this.k0=this.sackK; const s=this.s; for (const k of ['hz','hx','jaw','rol','cL','cR']) s[k].w=20; for (const k of ['hr','ch','nk']) s[k].w=17; s.HL.w=s.HR.w=17; s.yaw.w=s.pit.w=34; this.hw=24; this.H.L.k=this.H.R.k=22; this.lit=1;
    if (d>.9){ const P=R.x<-2.1&&R.y>.9?[[R.x,R.y],[-2.6,.72],[-1.5,.12],[0,-.42]]:[[R.x,R.y],[R.x*.5,(R.y-.42)*.5+.05],[0,-.42]]; const n=Math.max(3,Math.round(d/.62)); this.startWalk(P,{n,dur:this.rush/(n+1),end:[0,-.42,0],lift:.22,drag:.18,heavy:.1,weight:0,sway:1.4,turn:16}); } },
  attack_(q,dt){ const s=this.s, T=this.rush, R=this.R, a=sst(0,T,q), b=sst(T*.55,T+.05,q); if (this.walk) this.doWalk(dt); else if (q<T||Math.abs(R.y+.42)>.01||Math.abs(R.x)>.01){ R.x=lerp(R.x,0,1-Math.exp(-dt*14)); R.y=lerp(R.y,-.42,1-Math.exp(-dt*14)); R.h*=Math.exp(-dt*12); for (const sd of ['L','R']) this.F[sd]={p:mp(this.root(),[sd==='L'?-.2:.2,sd==='L'?.12:-.05,0]),h:R.h,a:0}; }
    this.sackK=Math.min(1,this.sackK+dt*3.5); const sh=b*(OPT.calm?.35:1), n=(k,f)=>(Math.sin(q*f+k)+Math.sin(q*f*1.73+k*2.1))*.5; this.jit=[n(1,71)*.20*sh,n(4,83)*.10*sh]; const p=Math.max(0,q-T);
    this.pose({hz:lerp(.94,.83,b)+n(3,60)*.012*sh,hips:[lerp(16,22,b),n(2,47)*3*sh,n(5,51)*4*sh],chest:[lerp(24,37,b)+n(7,66)*3*sh+Math.min(5,p*4),n(8,44)*4*sh,n(6,57)*5*sh],neck:[lerp(8,12,b),0,0],jaw:lerp(20,64,sst(.05,T*.9,q))+n(9,90)*4*sh,rol:n(3,38)*13*sh+Math.sin(p*3)*10,
      HL:[[lerp(-.42,-.36,b),lerp(-.72,-.98,b),lerp(1.55,1.36,b)+n(2,62)*.02*sh],[.12,-.55,.85],[.25,-1,-.35],[-.9,.3,-.5]],HR:[[lerp(.42,.36,b),lerp(-.66,-.96,b),lerp(1.45,1.40,b)+n(6,58)*.02*sh],[-.12,-.55,.85],[-.25,-1,-.35],[.9,.3,-.5]],cL:lerp(6,24,sst(T,T+.25,q)),cR:lerp(6,24,sst(T,T+.25,q))}); this.H.L.spread=this.H.R.spread=11; s.fx.a[1].d-=dt*60*(1-b); },
  // sur les caméras 3 et 5 : il remonte le couloir, et s'arrête quand il se sent filmé
  corridor(n){ this.begin('cam'); this.cam=n; const x=n===3?.04:.02, y=n===3?7.4:5.0, L=n===3?4.6:2.7; Object.assign(this.R,{x,y,h:0}); this.F={L:null,R:null}; const q=CAMS3[n].m; this.tgt=[q[3],q[7],q[11]]; this.look=0; this.lit=1; this.startWalk([[x,y],[x+.10,y-L*.35],[x-.08,y-L*.7],[x,y-L]],{n:n===3?8:6,dur:.70,first:'R',onStep:sd=>{}}); this.pose({hz:1.10,hips:[8,0,0],chest:[27,0,0],neck:[20,0,0],jaw:4,rol:0}); this.carry(); this.solve(0); this.snap(); this.solve(0); },
  cam_(q,dt){ const s=this.s, e=E&&E.silbon, seen=e?e.seen:0; if (seen>.9){ if (this.once('stop')) this.hw=15; this.look=Math.min(1,this.look+dt*6); if (this.walk&&this.walk.t/.70%1<.12) this.walk=null; this.pose({hz:1.12,hips:[4,0,0],chest:[16,0,0],neck:[10,0,0],rol:24*sst(1.2,1.9,seen),jaw:6+16*sst(1.6,2.2,seen)}); } else this.pose({hz:1.09,hips:[9,0,0],chest:[27,0,0],neck:[20,0,0],rol:8*Math.sin(q*1.3),jaw:4}); if (this.walk) this.doWalk(dt); this.carry(); },
  foot(sd){ this.snd(sd==='L'?'pas1':'pas2',.75,Math.atan2(this.R.x,this.R.y+1.5)/DG); if (this.R.x>-1.2) G.shake=Math.max(G.shake,.10); },
  snd(k,v,az){ if (AU.play) AU.play(k,{v,az,bus:'scare'}); },
  /* ---- lumières, d'après l'état de la régie ---- */
  lamps(fl,at){ const a=this.lit, k=fl; return {l:[
      {k:'area',p:[-2.35,.30,2.25],to:[0,.2,1.1],w:36*a*k,c3:[.42,.58,1]},{k:'area',p:[1.45,1.45,2.4],to:[-.2,.3,1.6],w:24*a*k,c3:[1,.62,.32]},{k:'area',p:[.15,-1.38,.50],to:[-.1,.2,1.6],w:4.2*a*k+at*2.6,c3:at?[1,.84,.74]:[.80,.88,1]},
      {k:'area',p:[-3.15,1.7,2.1],to:[-1.6,.2,.9],w:26*k,c3:[.35,.5,1]},{k:'pt',p:[1.05,.95,.95],w:5*k,c3:[1,.70,.40]},{k:'pt',p:[-1.05,.98,1.15],w:4.5*k,c3:[.55,.68,1]},{k:'pt',p:[0,.90,1.05],w:2.2*k,c3:[.35,1,.5]},{k:'area',p:[.9,-1.2,2.3],to:[0,.1,1.3],w:3+at*4,c3:at?[1,.45,.34]:[.6,.7,1]}],
    amb:[.011*k,.014*k,.021*k],amg:[.007*k,.006*k,.005*k],expo:0,rim:.35,ek:1,sk:[.58*a,.28*a,.50*a]}; },
  camLamps(n){ return n===3?{l:[{k:'spot',c:.30,p:[.47,-1.3,2.45],to:[-.05,3.6,.98],w:26,c3:[.80,.92,1]},{k:'area',p:[0,4.4,2.54],to:[0,4.5,0],w:95,c3:[.86,1,.90]},{k:'area',p:[0,8.9,2.54],to:[0,8.8,0],w:26,c3:[.86,1,.90]},{k:'pt',p:[0,10.4,2.2],w:14,c3:[.1,1,.35]}],amb:[.022,.028,.022],amg:[.010,.011,.009],expo:2,rim:.6,ek:1,sk:[.45,.55,.5]}
    :{l:[{k:'spot',c:.30,p:[-.37,-1.3,2.45],to:[.05,3.6,.98],w:28,c3:[.80,.92,1]},{k:'pt',p:[-.80,3.9,2.24],w:70,c3:[1,.05,.02]},{k:'pt',p:[0,10.2,2.15],w:34,c3:[.1,1,.35]}],amb:[.020,.022,.030],amg:[.010,.009,.010],expo:2,rim:.6,ek:1,sk:[.5,.4,.5]}; },
});
