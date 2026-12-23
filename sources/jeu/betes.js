/* =====================================================================
   LE CERF, LE CHEVAL, LE NOYÉ, LE CORBEAU — mise en scène en direct (clés internes : bobo, mira, rat, audi)
   Le jeu dit où ils sont (E.bobo.pos, spot…) ; ici on décide comment ils
   s'y rendent, ce qu'ils y font, et comment ils attaquent.
   ===================================================================== */
const FC={cerf:{chest:[0,.02,.25,.5],neck:[0,0,.05,.7],hips:[0,0,0,.7],sh:[0,0,-.12,.25],hp:[0,0,-.22,.2]},corb:{chest:[0,.05,.22,.5],neck:[0,0,.05,.7],hips:[0,.07,-.06,.7],sh:[0,0,-.2,.15],el:[0,0,-.25,.1],ha:[0,0,-.1,.3],hp:[0,0,-.22,.2]}};
// Le Cerf (porte gauche)
const BB=new Corps('bb',{hx:.085,hz:-.04,L1:.53,L2:.50,AH:.098,ff:.07,fb:.02,U:.46,F:.50,eyeO:[0,-.10,-.02],nk:.28,hz0:1.09,rad:1.6,low:-.12,sc:1,
  eyes:[-1,1].map(s=>({j:'head',p:[s*.093,-.087,-.033],r:.046,c:[1,.92,.76],co:.15})),fur:{pal:[.010,.009,.008,.030,.026,.023,.010,.009,.008,.030,.026,.023],w:.0062,len:3.4,sp:.05},furC:FC.cerf,hair:{p:[1,0,0,0],w:[.0042,1],c0:[.006,.005,.0045],c1:[.020,.016,.014],s:[.07,18]}});
// Le Cheval (porte droite)
const MI=new Corps('mi',{hx:.080,hz:-.03,L1:.52,L2:.50,AH:.079,ff:.13,U:.47,F:.50,eyeO:[0,-.14,0],nk:.28,hz0:1.075,rad:1.4,low:0,sc:1,
  eyes:[-1,1].map(s=>({j:'head',p:[s*.097,-.166,.002],r:.036,c:[1,.95,.86],co:.15})),hair:{p:[.72,.05,.02,.25],w:[.0034,1.02],c0:[.0045,.004,.004],c1:[.013,.011,.010],s:[.12,34]}});
// Le Noyé (gaine)
const RA=new Corps('ra',{hx:.15,hz:-.02,L1:.24,L2:.23,AH:.03,U:.30,F:.31,eyeO:[0,-.10,0],nk:.2,hz0:.26,rad:1.15,low:.05,sc:1,
  eyes:[-1,1].map(s=>({j:'head',p:[s*.047,-.091,.006],r:.022,c:[.9,1,.92],co:.16,k:.8}))});
// Le Corbeau (vitre)
const AD=new Corps('au',{hx:.120,hz:-.05,L1:.46,L2:.44,AH:.052,ff:.17,fb:.06,U:.42,F:.50,eyeO:[0,-.12,-.02],nk:.34,hz0:.985,fingers:false,rad:1.7,low:-.05,sc:1,
  eyes:[-1,1].map(s=>({j:'head',p:[s*.079,-.0825,.016],r:.046,c:[1,.92,.76],co:.15})),fur:{pal:[.010,.010,.012,.034,.034,.040,.010,.010,.012,.034,.034,.040],w:.021,len:3.1,sp:.10,plume:1},furC:FC.corb});
const BETES={bobo:BB,mira:MI,rat:RA,audi:AD}, SPOTS={
  bobo:{1:[[-.75,2.35,-32],[-1.15,.75,-34],[-1.62,-.62,-36]],2:[[-.15,1.05,-26],[-.30,.45,-28],[-.55,-.42,-27]],3:[[-.10,7.6,4],[-.05,3.9,6],[.10,1.05,9]]},
  audi:{1:[[1.15,2.0,-48],[.25,.45,-45],[-1.10,-.85,-49]],2:[[1.15,.85,-46],[.75,.35,-44],[.10,-.30,-43]],7:[[-.10,2.55,-22],[-.20,1.4,-24],[-.42,.25,-27]]},
  mira:{4:[[.05,1.10,180],[.10,.45,-32],[-.74,-.74,-32]],5:[[.05,7.4,-3],[-.28,3.55,-6],[-.05,.08,-12]]},
  rat:{6:[[.02,4.3,6],[-.06,2.35,8],[0,1.34,4]]} };
const DOU={bobo:{1:[-3.4,1.0],2:[1.7,.9],3:[.1,10.2]},audi:{1:[3.6,1.2],2:[1.9,.5],7:[1.7,1.2]},mira:{4:[1.7,-.4],5:[.1,10.0]},rat:{6:[.05,7.0]}};     // d'où ils entrent dans la salle
const sol1=(x,y)=>Math.hypot(x+1.85,y+1.42)<1.5?.52*(1-sst(.45,1.5,Math.hypot(x+1.85,y+1.42))):Math.hypot(x,y-2.5)<1.75?.42:Math.hypot(x,y-2.3)<2.6?.22:0;                                                                     // l'estrade du plateau
const reg=(b,o)=>Object.assign(b,o), deg=a=>a*DG, tete=b=>[b.W.head[3],b.W.head[7],b.W.head[11]];

/* ---- tronc commun ---- */
const COMMUN={
  begin(view,scene,at){ const g=this.rig&&this.reset(); if (!this.rig) return false; this.on=true; this.view=view; this.scene=scene; this.q=0; this.fl={}; this.frz=0; this.lit=1; this.gz=view===1?sol1:()=>0; this.C.sc=typeof view==='number'?1:this.C.scP||1; Object.assign(this.R,{x:at[0],y:at[1],h:deg(at[2]),z:this.gz(at[0],at[1])}); this.F={L:null,R:null}; this.look=1; this.tgt=typeof view==='number'?[CAMS3[view].m[3],CAMS3[view].m[7],CAMS3[view].m[11]]:null; this.spot=0; this.H.L.spread=this.H.R.spread=0; this.H.L.k=this.H.R.k=10; for (const k of ['hz','hx','jaw','rol','cL','cR']) this.s[k].w={hz:8,hx:7,jaw:16,rol:6,cL:12,cR:12}[k]; for (const k of ['hr','ch','nk','HL','HR']) this.s[k].w=k[0]==='H'?8:7; this.s.yaw.w=this.s.pit.w=9; this.plant(); return true; },
  plant(){ for (const sd of ['L','R']){ const o=md(mrot(0,0,this.R.h),[(sd==='L'?-1:1)*this.C.hx*1.7*this.C.sc,sd==='L'?-.03:.05,0]); this.F[sd]={p:[this.R.x+o[0],this.R.y+o[1],this.gz(this.R.x+o[0],this.R.y+o[1])],h:this.R.h+(sd==='L'?-.10:.10),a:0}; } },
  settle(){ this.solve(0); this[this.scene+'_'](this.q,0); this.snap(); this.solve(0); },
  // aller à une place : on marche si c'est la même salle, on entre par le fond sinon
  part_(q,dt){ if (this.walk) this.doWalk(dt); else return this.stop(); this.look=this===BB?.0:.5; this.pose({hz:1.04,hips:[7,0,0],chest:[22,0,0],neck:[14,0,0],rol:4*Math.sin(q*2),jaw:3,...this.air(1)});},
  goTo(at,o){ const d=Math.hypot(at[0]-this.R.x,at[1]-this.R.y); if (d<.12){ return; } const st=(o&&o.st||.62)*this.C.sc, n=Math.max(2,Math.round(d/st)); this.startWalk(o&&o.via?[[this.R.x,this.R.y],...o.via,[at[0],at[1]]]:[[this.R.x,this.R.y],[(this.R.x+at[0])/2+.06*d,(this.R.y+at[1])/2],[at[0],at[1]]],Object.assign({n:o&&o.via?Math.round(d*1.15/st):n,dur:.5,end:[at[0],at[1],deg(at[2])]},o)); },
  // tient la tête à un point précis (gros plans des attaques)
  servo(t,k,dt){ const h=tete(this), f=1-Math.exp(-dt*k); this.R.x+=(t[0]-h[0])*f; this.R.y+=(t[1]-h[1])*f; this.s.hz.t+=(t[2]-h[2])*f/this.C.sc; this.s.hz.t=clamp(this.s.hz.t,.35,1.6); for (const sd of ['L','R']){ const F=this.F[sd]; if (F&&!this.walk){ const o=md(mrot(0,0,this.R.h),[(sd==='L'?-1:1)*.2,sd==='L'?.2:.32,0]); F.p=vmix(F.p,[this.R.x+o[0],this.R.y+o[1],0],f); } } },
  shake(q,T,a){ const s=(q>T?1:0)*(OPT.calm?.35:1); return (k,f)=>(Math.sin(q*f+k)+Math.sin(q*f*1.73+k*2.1))*.5*a*s; },
  vite(m){ const s=this.s; for (const k of ['hz','hx','jaw','rol','cL','cR']) s[k].w=20*m; for (const k of ['hr','ch','nk','HL','HR']) s[k].w=17*m; s.yaw.w=s.pit.w=34; this.hw=24; this.H.L.k=this.H.R.k=22; },
  pas(k,v,o){ return sd=>{ const vu=this.view==='office'||(G.monitor&&G.cam===this.view); if (vu) this.snd(k,v*(this.view==='office'?1:.45),this.view==='office'?Math.atan2(this.R.x,this.R.y+1.5)/DG:null,Object.assign({rate:rand(.92,1.08)},o,this.view==='office'?{}:{bus:'ui'})); }; },
};
for (const b of [BB,MI,RA,AD]) reg(b,COMMUN);

/* =========================== LE CERF =========================== */
BB.C.scP=.86;
reg(BB,{
  air(lean=0){ return {HL:[[-.29-.02*lean,-.02-.05*lean+this.swing('L',.12),.80],[0,-.12,-1],[.75,-.6,0],[-.5,.85,0]],cL:20,HR:[[.29+.02*lean,-.01-.05*lean+this.swing('R',.12),.80],[0,-.12,-1],[-.75,-.6,0],[.5,.85,0]],cR:20}; },
  // sur les caméras : une statue. Plus on le regarde, plus sa tête se tourne vers l'objectif.
  cam_(q,dt){ const vu=G.monitor&&G.cam===this.view&&!G.jam[this.view], t=this.clock; this.vuT=vu?(this.vuT||0)+dt:Math.max(0,(this.vuT||0)-dt*.5); this.frz=this.walk?0:sst(.2,.5,this.vuT);
    if (this.walk){ this.doWalk(dt); this.look=ease(this.look,.1,3,dt); this.bp=.10; this.hw=6; this.pose({hz:1.065,hips:[6,0,0],chest:[17,0,0],neck:[14,0,0],rol:3*Math.sin(q*2),jaw:3,...this.air(1)}); return; }
    const reg_=sst(1.1,3.4,this.vuT), pr=this.spot===2; this.look=ease(this.look,pr?1:reg_,pr?5:9,dt); this.hw=pr?6:3.2; this.bp=.28; this.by=this.spot?-.5:.65;
    if (pr) this.pose({hz:1.00,hips:[10,0,0],chest:[27+1.5*Math.sin(t*.9),0,0],neck:[16,0,0],rol:-17+4*Math.sin(t*.5),jaw:5+9*sst(1.5,4,this.vuT),HL:[[-.44,-.62,1.36],[.12,-.75,.62],[.3,-.8,-.5],[-.8,.5,-.4]],cL:22+6*Math.sin(t*1.1),HR:[[.36,-.20,.92],[0,-.3,-1],[-.6,-.7,0],[.6,.8,0]],cR:26});
    else this.pose({hz:1.075,hips:[3,0,0],chest:[13+1.2*Math.sin(t*.8),0,0],neck:[12,0,0],rol:(this.spot?10:-8)*reg_,jaw:2+5*reg_,...this.air()}); },
  // à votre porte : il baisse la tête pour passer les bois, puis il attend
  porte_(q,dt){ const e=E.bobo, t=this.clock, d=e?clamp(1-e.atkT/Math.max(.1,e.atk0),0,1):.5; if (this.walk){ this.doWalk(dt); this.look=ease(this.look,.6,3,dt); this.pose({hz:1.04,hips:[7,0,0],chest:[24,0,0],neck:[16,0,0],rol:4*Math.sin(q*2),jaw:3,...this.air(1)}); return; }
    const mus=this.chante?Math.max(0,Math.sin(t*9.1)*Math.sin(t*3.7)):0, br=Math.sin(t*1.15), tap=G.shL>.9?Math.pow(Math.max(0,Math.sin(t*2.1)),8):0; this.look=1; this.hw=2.6; this.rk=(this.rk||2)-dt; if (this.rk<0){ this.rk=rand(2.4,4.6); this.tr=rand(-24,24); }
    this.pose({hz:1.00+.010*br,hips:[8,0,0],chest:[27+2*br-7*d,0,2*Math.sin(t*.4)],neck:[14+6*d,0,0],rol:(this.tr||-14)+8*mus,jaw:3+3*br+12*d+14*mus+10*tap,
      HL:[[-.66,-.36-.14*tap,1.42+.10*tap],[-.12,-.5,.95],[.15,-1,-.1],[-.8,.5,-.3]],cL:24-14*tap+3*br,HR:[[.34,-.34-.26*d,.96+.34*d],[0,-.55,-.5+.8*d],[-.4,-.8,-.2],[.8,.6,0]],cR:18-10*d}); },
  attaque(){ const v=this.view!=='office'; if (!this.on||v){ if (!this.begin('office','porte',[-2.42,.50,50])) return; this.settle(); } this.scene='attaque'; this.q=0; this.fl={}; this.walk=null; this.vite(1); this.H.L.spread=this.H.R.spread=11; const d=Math.hypot(this.R.x,this.R.y+.5); this.rush=clamp(.20+d*.13,.3,.58); this.startWalk([[this.R.x,this.R.y],[this.R.x*.55,(this.R.y-.4)*.5+.05],[0,-.30]],{n:4,dur:this.rush/5,end:[0,-.30,0],lift:.2,drag:.16,heavy:.15,weight:.5,sway:1.8,turn:16}); },
  attaque_(q,dt){ const T=this.rush, b=sst(T*.5,T+.03,q), n=this.shake(q,T,1), p=q-T; if (this.walk) this.doWalk(dt);
    let m=0; for (const x of [.22,.60,.95,1.25]) m=Math.max(m,Math.exp(-Math.pow((p-x)/.085,2))); let av=0; for (const x of [.10,.48,.84,1.14]) av=Math.max(av,Math.exp(-Math.pow((p-x)/.10,2)));
    this.jit=[n(1,57)*.09,n(4,69)*.06-.16*b]; this.look=1; this.pose({hips:[lerp(14,22,b),n(2,47)*3,0],chest:[lerp(22,34,b),n(8,44)*4,n(6,57)*4],neck:[lerp(8,14,b),0,0],jaw:lerp(6,26,sst(.05,T*.9,q))*(1-.86*m)+6*av,rol:n(3,31)*6+13*Math.sin(p*4.2)*b,
      HL:[[lerp(-.60,-.46,b),lerp(-.55,-1.04,b),lerp(1.85,1.52,b)+n(2,52)*.03],[.12,-.6,.8],[.3,-1,-.3],[-.9,.3,-.4]],cL:lerp(4,20,b),HR:[[lerp(.60,.46,b),lerp(-.50,-1.00,b),lerp(1.72,1.48,b)+n(6,48)*.03],[-.12,-.6,.8],[-.3,-1,-.3],[.9,.3,-.4]],cR:lerp(4,20,b)});
    if (q>T*.8) this.servo([n(5,37)*.03,-1.5+.86-.20*m,1.47],q>T?16:9,dt); if (p>0) for (let i=0;i<4;i++) if (p>[.22,.60,.95,1.25][i]&&this.once('m'+i)){ G.shake=1; if (!OPT.calm&&i%2===0) G.flick=.08; } },
});

/* =========================== LE CHEVAL =========================== */
MI.C.scP=.88;
reg(MI,{
  bras(){ return {HL:[[-.27,-.02+this.swing('L',.08),.80],[.02,-.1,-1],[.7,-.65,0],[-.5,.85,0]],cL:12,HR:[[.27,-.02+this.swing('R',.08),.80],[-.02,-.1,-1],[-.7,-.65,0],[.5,.85,0]],cR:12}; },
  tic(dt){ this.tk=(this.tk==null?3:this.tk)-dt; if (this.tk<0){ this.tk=rand(2.6,6.5); this.tr=pick([-22,-15,14,20,-6,0]); this.s.rol.d+=this.tr*4; if (G.monitor?G.cam===this.view:this.view==='office') this.snd('craque',.14,this.view==='office'?58:null); } },
  // devant le miroir, la main posée sur la glace. Son reflet, lui, vous regarde.
  cam_(q,dt){ const t=this.clock; this.tic(dt); this.frz=0; const vu=G.monitor&&G.cam===this.view; this.vuT=vu?(this.vuT||0)+dt:0; if (this.walk){ this.doWalk(dt); this.look=ease(this.look,1,2,dt); this.pose({hz:1.06,hips:[2,0,0],chest:[8,0,0],neck:[6,0,0],rol:this.tr||0,jaw:2,...this.bras()}); return; }
    if (this.view===4&&this.spot===0){ this.look=0; this.bp=.05+.03*Math.sin(t*.5); this.by=.06*Math.sin(t*.31); this.br=.05*Math.sin(t*.43); this.pose({hz:1.065,hips:[2,0,1.5*Math.sin(t*.35)],chest:[7,0,1.5*Math.sin(t*.35)],neck:[8,0,0],rol:3*Math.sin(t*.4),jaw:2,...this.bras(),HR:[[.22,-.66,1.52],[0,-.12,1],[0,-1,0],[.8,.5,-.4]],cR:3+3*Math.sin(t*1.3)}); return; }
    const n=this.spot===2; this.look=ease(this.look,1,2.5,dt); this.hw=n?6:3; this.pose({hz:n?1.02:1.065,hips:[n?6:2,0,0],chest:[n?20:8,0,2*Math.sin(t*.4)],neck:[n?12:8,0,0],rol:this.tr||9,jaw:n?6+12*sst(1.2,3.5,this.vuT||0):2,...(n?{HL:[[-.34,-.56,1.30],[.1,-.7,.7],[.2,-1,-.4],[-.8,.4,-.4]],cL:16+5*Math.sin(t*1.2),HR:[[.30,-.10,.86],[0,-.2,-1],[-.6,-.7,0],[.6,.8,0]],cR:18}:this.bras())}); },
  apres(){ // le reflet croise votre regard
    this.refl=null; if (this.view!==4||this.spot!==0||this.walk) return; const c=CAMS3[4].m, ym=1.955, w=this.W, h=w.head, eye=[c[3],2*ym-c[7],c[11]], p=[h[3],h[7],h[11]], Y=vmul(vnrm(vsub(eye,mp(h,[0,-.12,.0]))),-1), X=vnrm(vx(Y,[0,0,1])), a=sst(2.4,3.6,this.vuT||0), T=mm(maxes(X,Y,vx(X,Y),p),mrot(0,.20*a,0)), H=mblend(h,T,a), iv=m=>{ const l=mtd(h,vsub([m[3],m[7],m[11]],p)); const o=[]; for (let r=0;r<3;r++) for (let q=0;q<3;q++) o[r*4+q]=h[r]*m[q]+h[4+r]*m[4+q]+h[8+r]*m[8+q]; o[3]=l[0]; o[7]=l[1]; o[11]=l[2]; return o; };
    const W2=Object.assign({},w,{head:H}); W2.jaw=mm(mm(H,iv(w.jaw)),mrot(.22*a,0,0)); this.refl={W:W2,eyes:this.C.eyes.map(e=>({p:mp(W2[e.j],e.p),d:md(W2[e.j],[0,-1,0]),r:e.r,c:e.c,k:.4+.6*a,co:e.co}))}; },
  porte_(q,dt){ const e=E.mira, t=this.clock, d=e?clamp(1-e.atkT/Math.max(.1,e.atk0),0,1):.5, lu=G.lightR?clamp(this.e0=(this.e0||0)+dt*2.2,0,1):(this.e0=Math.max(0,(this.e0||0)-dt*2)); this.tic(dt); this.look=1; this.hw=lu>.05?9:3.2;
    if (this.walk){ this.doWalk(dt); this.pose({hz:1.05,hips:[2,0,0],chest:[12,0,0],neck:[8,0,0],rol:this.tr||0,jaw:2,...this.bras()}); return; }
    // il reste planté là, dans le noir, et se penche de plus en plus ; la lumière lui brûle les yeux
    const gr=G.doorR?Math.pow(Math.max(0,Math.sin(t*5)),2):0; this.pose({hz:1.04-.03*lu,hips:[4-8*lu,0,0],chest:[12+16*d-26*lu,0,2*Math.sin(t*.5)],neck:[8+7*d-14*lu,0,0],rol:(this.tr||14)*(1-.5*lu),jaw:2+7*d+15*lu,
      HL:[lu>.05?[-.13,-.40,1.93+.02*Math.sin(t*31)]:[-.36,-.40-.1*d,1.30],lu>.05?[.35,-.1,1]:[-.05,-.6,.9],lu>.05?[0,-1,0]:[.1,-1,-.1],[-.8,.4,-.4]],cL:lu>.05?14:20,HR:[lu>.05?[.14,-.38,1.89]:[.20,-.50-.14*gr-.1*d,1.12+.30*gr],lu>.05?[-.35,-.1,1]:[-.1,-.8,.5],lu>.05?[0,-1,0]:[-.2,-1,-.3],[.8,.4,-.4]],cR:lu>.05?14:24-10*gr}); },
  recule_(q,dt){ this.look=1; this.hw=9; if (this.walk){ this.doWalk(dt); } const t=this.clock; this.pose({hz:1.05,hips:[-3,0,0],chest:[-9+4*Math.sin(t*21),0,6*Math.sin(t*17)],neck:[-4,0,0],rol:20*Math.sin(t*13),jaw:17,HL:[[-.12,-.38,1.92],[.35,-.1,1],[0,-1,0],[-.8,.4,-.4]],cL:12,HR:[[.13,-.36,1.88],[-.35,-.1,1],[0,-1,0],[.8,.4,-.4]],cR:12}); if (q>2.4) this.stop(); },
  attaque(){ if (!this.on||this.view!=='office'){ if (!this.begin('office','porte',[2.42,.50,-50])) return; this.settle(); } this.scene='attaque'; this.q=0; this.fl={}; this.walk=null; this.vite(1); const d=Math.hypot(this.R.x,this.R.y+.4); this.rush=clamp(.18+d*.12,.28,.52); this.startWalk([[this.R.x,this.R.y],[this.R.x*.55,(this.R.y-.2)*.5+.1],[0,-.05]],{n:6,dur:this.rush/7,end:[0,-.05,0],lift:.12,drag:.12,heavy:.1,weight:.2,sway:.8,turn:16}); this.H.L.spread=this.H.R.spread=12; },
  attaque_(q,dt){ const T=this.rush, b=sst(T*.35,T,q), n=this.shake(q,T,1), p=q-T; if (this.walk) this.doWalk(dt); let av=0; for (const x of [.26,.52,.74,1.02,1.26]) av=Math.max(av,Math.exp(-Math.pow((p-x)/.07,2)));
    this.jit=[n(1,83)*.12,n(4,97)*.06-.16*b]; this.look=1; this.pose({hips:[lerp(5,18,b),0,0],chest:[lerp(10,30,b),n(8,54)*3,n(6,67)*4],neck:[12,0,0],jaw:lerp(5,19,sst(0,T*.8,q))*(1-.8*av)+4*Math.max(0,Math.sin(q*24))*b,rol:n(3,43)*12+24*Math.sin(p*4.8)*b,
      HL:[[lerp(-.44,-.30,b),lerp(-.60,-1.00,b),lerp(1.70,1.30,b)+n(2,62)*.03],[.16,-.85,.45],[.25,-.55,-.8],[-.9,.3,-.5]],HR:[[lerp(.44,.30,b),lerp(-.54,-.98,b),lerp(1.60,1.24,b)+n(6,58)*.03],[-.16,-.85,.45],[-.25,-.55,-.8],[.9,.3,-.5]],cL:lerp(4,22,sst(T,T+.3,q)),cR:lerp(4,22,sst(T,T+.3,q))});
    if (q>T*.7) this.servo([n(5,57)*.02,-1.5+1.10-.22*av,1.40],q>T?18:9,dt); if (p>0) for (let i=0;i<4;i++) if (p>[.26,.52,.74,1.02][i]&&this.once('g'+i)) G.shake=.95; },
});

/* =========================== LE NOYÉ =========================== */
reg(RA,{
  // quatre pattes : deux par deux en diagonale
  neutre:{L:[-.27,-.66],R:[.27,-.66],l:[-.18,.10],r:[.18,.10]},
  quatre(){ this.P4={}; const r=mrot(0,0,this.R.h,[this.R.x,this.R.y,0]); for (const k in this.neutre){ const p=mp(r,[...this.neutre[k],0]); this.P4[k]={p,a:p,b:p,s:0}; } this.dist=0; },
  avance(dt,v){ const S=.60; this.dist+=Math.abs(v)*dt; const r=mrot(0,0,this.R.h,[this.R.x,this.R.y,0]), f=md(r,[0,-1,0]), sg=Math.sign(v)||1; for (const k in this.P4){ const g=(k==='L'||k==='r')?0:.5, u=((this.dist/S+g)%1+1)%1, P=this.P4[k]; const on=u<.46&&Math.abs(v)>.01; if (on&&!P.on){ P.a=P.p.slice(); if (Math.random()<.7&&(k==='L'||k==='R')&&this.view===G.cam&&G.monitor) this.snd('griffe',.05,null,{rate:rand(1.6,2.2),bus:'ui'}); } P.on=on; if (on){ const w=sm5(u/.46), n=mp(r,[...this.neutre[k],0]), b=vadd(n,vmul(f,sg*S*.27)); P.p=[lerp(P.a[0],b[0],w),lerp(P.a[1],b[1],w),.13*Math.sin(Math.PI*w)]; } } },
  begin(view,scene,at){ if (!COMMUN.begin.call(this,view,scene,at)) return false; this.R.z=view===6?-.02:0; this.quatre(); this.hang=0; return true; },
  plant(){}, // les pattes sont gérées à part
  pose4(o){ const s=this.s; for (const k in o){ const v=o[k]; if (k==='hips') s.hr.to(v); else if (k==='chest') s.ch.to(v); else if (k==='neck') s.nk.to(v); else if (k==='hz'||k==='jaw'||k==='rol') s[k].t=v; else this[k]=v; } },
  solve(dt){ const C=this.C, J=this.rig.joints, W=this.w, s=this.s, t=this.clock, r=this.root(), loc=k=>J[k][1], L=(k,m)=>W[k]=m, e3=(v,x=0,y=0,z=0)=>mrot((v[0]+x)*DG,(v[1]+y)*DG,(v[2]+z)*DG), br=Math.sin(t*4.6);
    if (this.first&&!this.P4) this.quatre(); L('root',r); const h0=loc('hips'); L('hips',mm(r,mm([1,0,0,0,0,1,0,h0[7],0,0,1,s.hz.v],e3(s.hr.v,0,wob(t*1.3,2)*1.5,wob(t,5)*2)))); L('chest',mm(mm(W.hips,loc('chest')),e3(s.ch.v,br*1.2,wob(t*1.1,1)*1.6,wob(t*.9,3)*2)));
    const eye=this.tgt||EYE; L('neck',mm(mm(W.chest,loc('neck')),e3(s.nk.v,wob(t*1.7,4)*2,0,0))); const HB=mm(W.neck,loc('head')), hp=[HB[3],HB[7],HB[11]], Y=vmul(vnrm(vsub(eye,mp(HB,C.eyeO))),-1), X=vnrm(vx(Y,[0,0,1])), T=maxes(X,Y,vx(X,Y),hp), B=mm(HB,mrot(this.bp||0,0,this.by||0)), m=mblend(B,T,this.look); this.hm=this.first||!this.hm?m:mblend(this.hm,m,1-Math.exp(-dt*(this.hw||9))); this.hm[3]=hp[0]; this.hm[7]=hp[1]; this.hm[11]=hp[2];
    s.yaw.t=this.jit?this.jit[0]:0; s.pit.t=this.jit?this.jit[1]:0; s.yaw.step(dt); s.pit.step(dt); L('head',mm(mm(this.hm,mm(mrot(0,0,s.yaw.v+wob(t*1.9,9)*.04),mrot(s.pit.v+wob(t*2.3,2)*.03,0,0))),mrot(0,s.rol.v*DG,0))); L('jaw',mm(mm(W.head,loc('jaw')),mrot((s.jaw.v+(this.claque?6*Math.max(0,Math.sin(t*38)):0))*DG,0,0)));
    for (const sd of ['L','R']){ const sx=sd==='L'?-1:1, H=this.H[sd], P=this.P4[sd], q=loc('sh'+sd), sp=mp(W.chest,[q[3],q[7],q[11]]), sol=vadd([P.p[0],P.p[1],P.p[2]+(this.R.z||0)],[0,0,.045]), tg=H.w>0?vmix(sol,mp(r,s['H'+sd].v),H.w):sol, [a,b,e]=this.ik(sp,tg,md(r,H.w>.5?H.pole:[sx*.75,.75,.25]),C.U,C.F,false,H,this.first?9:dt*9); L('sh'+sd,a); L('el'+sd,b);
      const fd=H.w>.5?md(r,H.fd):vadd(md(r,[sx*.1,-1,0]),[0,0,-.25-(P.on?1.1:0)]), pn=H.w>.5?md(r,H.pn):[0,0,-1]; let Z=vnrm(vmul(fd,-1)), Yy=vmul(pn,-1); Yy=vnrm(vsub(Yy,vmul(Z,vdot(Yy,Z)))); const M=maxes(vx(Yy,Z),Yy,Z,e); H.m=H.m&&!this.first?mblend(H.m,M,1-Math.exp(-dt*(H.k||14))):M; H.m[3]=e[0]; H.m[7]=e[1]; H.m[11]=e[2]; L('ha'+sd,H.m);
      const K=sd==='L'?'l':'r', G_=this.P4[K], hj=mp(W.hips,[sx*.15,.02,-.02]), ap=this.saut?mp(W.hips,[sx*.24,-.05-.2*this.saut,-.38]):[G_.p[0],G_.p[1],G_.p[2]+(this.R.z||0)+C.AH], [c1,c2,c3]=this.ik(hj,ap,md(r,[sx*.45,-1,.2]),C.L1,C.L2,true); L('hp'+sd,c1); L('kn'+sd,c2); const F=mm(mrot(0,0,this.R.h+sx*.2,c3),mrot(G_.on?.7:0,0,0)); L('an'+sd,F); }
    L('tail',mm(mm(W.hips,loc('tail')),mrot(-(s.hr.v[0]-6)*DG+.05*Math.sin(t*1.1),.05*Math.sin(t*.9),.16*Math.sin(t*1.2)))); this.tailA=.17+.05*Math.sin(t*.8); this.fin(W); if (this.lastHead&&dt>0){ const v=vmul(vsub(hp,this.lastHead),1/dt); s.hair.to(v.map(x=>clamp(-x*.05,-.08,.08))); } this.lastHead=hp; s.hair.step(dt); this.first=false; },
  settle(){ this.solve(0); this[this.scene+'_'](this.q,0); this.snap(); this.solve(0); },
  // dans la gaine inondée : il glisse sous l'eau, puis il remonte, sans un bruit
  cam_(q,dt){ const at=SPOTS.rat[6][this.spot], t=this.clock, vu=G.monitor&&G.cam===6; this.vuT=vu?(this.vuT||0)+dt:0; const d=this.R.y-at[1]; let v=0; if (d>.02){ v=Math.min(1.25,.35+d*1.1)*(.55+.45*Math.sin(t*2.6)); this.vv=ease(this.vv||0,v,5,dt); const m=Math.min(d,this.vv*dt); this.R.y-=m; this.R.x=ease(this.R.x,at[0]+.05*Math.sin(t*1.4),2,dt); this.avance(dt,m/Math.max(dt,1e-3)); } else { this.vv=0; this.avance(dt,0); }
    const n=this.spot===2, bas=d>.25?.0:this.spot===0?.03:.0, haut=sst(.0,.25,.25-d); this.em=ease(this.em==null?0:this.em,haut*(n?1:this.spot?.75:.45),n?1.6:.9,dt); this.R.h=ease(this.R.h,deg(at[2])+.05*Math.sin(t*.8),4,dt); this.R.z=ease(this.R.z,-.29+.15*this.em-bas,3,dt);
    this.nz=(this.nz||3)-dt; if (this.nz<0){ this.nz=rand(2.5,6); this.tr=rand(-15,15); if (vu&&Math.random()<.6) this.snd('renifle2',.20,null,{bus:'ui'}); }
    this.look=ease(this.look,1,2,dt); this.hw=3.5; this.by=0; this.bp=-.2; this.claque=n&&this.vuT>2.2&&Math.sin(t*1.7)>.55; this.pose4({hz:.30,hips:[14,0,0],chest:[n?50:62,0,3*Math.sin(t*.7)],neck:[n?-30:-42,0,0],rol:this.tr||-6,jaw:n?6+20*sst(1.4,3.2,this.vuT):3}); },
  // la grille : la tête sort, les griffes s'accrochent, il s'extirpe
  grille_(q,dt){ const e=E.rat, a=this.demi!=null?this.demi:e?clamp(1-e.atkT/Math.max(.1,e.atk0),0,1):.6, t=this.clock, so=this.fuit?1-sst(0,.35,this.fu=(this.fu||0)+dt):sst(0,.55,a), spr=Math.sin(t*2.1)*.012+Math.sin(t*3.7)*.008; this.R.h=deg(-22); const but=[1.55-.08*so+spr*.5,lerp(2.10,1.42,so)-.16*sst(.6,1,a),2.12-.03*so+spr*.4], h=tete(this), f=this.first?1:1-Math.exp(-dt*9); this.R.x+=(but[0]-h[0])*f; this.R.y+=(but[1]-h[1])*f; this.R.z+=(but[2]-h[2])*f; for (const k in this.P4){ const p=mp(this.root(),[...this.neutre[k],0]); this.P4[k].p=[p[0],p[1],0]; this.P4[k].on=false; }
    const g=so>.35||this.fuit?1:0; for (const sd of ['L','R']){ const sx=sd==='L'?-1:1, H=this.H[sd]; H.w=ease(H.w||0,g,9,dt); const w=this.toRoot([1.55+sx*.17,1.67,2.02+(sd==='L'?.03*Math.max(0,Math.sin(t*5)):.03*Math.max(0,Math.sin(t*5+2)))]); this.s['H'+sd].to(w); H.fd=[sx*.05,-.35,-1]; H.pn=[0,1,-.3]; H.pole=[sx*.25,1,.35]; }
    this.nz=(this.nz||.4)-dt; if (this.nz<0){ this.nz=rand(.8,2.0); this.s.yaw.d+=rand(-4,4); this.tr=rand(-30,30); } this.look=1; this.hw=8; this.claque=a>.55; this.pose4({hz:.30,hips:[10,0,0],chest:[66+3*Math.sin(t*2),0,4*Math.sin(t*1.6)],neck:[-30,0,4*Math.sin(t*1.3)],rol:this.tr||0,jaw:5+24*a+4*Math.sin(t*2.4)}); if (this.fuit&&this.fu>.5) this.stop(); },
  attaque(){ if (!this.on||this.view!=='office'){ if (!this.begin('office','grille',[1.55,2.2,-22])) return; this.R.z=1.7; this.demi=1; this.settle(); for (let i=0;i<40;i++) this.direct(.016); } this.demi=null; this.scene='attaque'; this.q=0; this.fl={}; this.vite(1.2); this.rush=.40; this.d0=tete(this); this.fuit=0; this.demi=null; },
  attaque_(q,dt){ const T=this.rush, u=clamp(q/T,0,1), a=u*u*(3-2*u), p=q-T, n=this.shake(q,T,1); let m=0; for (const x of [.10,.24,.38,.55,.70,.86,1.02,1.2]) m=Math.max(m,Math.exp(-Math.pow((p-x)/.045,2))); const but=u<1?[lerp(this.d0[0],0,a),lerp(this.d0[1],-.80,a),lerp(this.d0[2],1.31,a)+.22*Math.sin(Math.PI*u)]:[n(5,41)*.030,-1.5+.62-.15*m,1.30+n(4,37)*.02], h=tete(this), f=u<1?1:1-Math.exp(-dt*26);
    this.R.x+=(but[0]-h[0])*f; this.R.y+=(but[1]-h[1])*f; this.R.z+=(but[2]-h[2])*f; this.R.h=ease(this.R.h,0,12,dt); this.saut=ease(this.saut||0,1,14,dt); for (const sd of ['L','R']){ const sx=sd==='L'?-1:1, H=this.H[sd]; H.w=1; const hr=this.toRoot(h); this.s['H'+sd].to([sx*lerp(.42,.33,a)+n(sx,60)*.03,hr[1]-lerp(.05,.30,a),hr[2]+lerp(.10,-.20,a)+n(sx+3,52)*.04]); H.fd=[-sx*.12,-.9,lerp(.6,.12,a)]; H.pn=[-sx*.2,-.35,-1]; H.pole=[sx*1,.3,-.2]; }
    this.jit=[n(1,53)*.10+.42*Math.sin(p*5.3+.6)*(u<1?0:1),n(4,67)*.07-.05*a]; this.look=1; this.claque=false; this.pose4({hz:.33,hips:[lerp(10,-24,a),0,0],chest:[lerp(60,26,a),n(8,54)*5,n(6,47)*8],neck:[lerp(-26,-6,a),0,0],rol:n(3,39)*24+30*Math.sin(p*6)*(u<1?0:1),jaw:lerp(9,19,a)*(1-.9*m)+5*Math.max(0,Math.sin(q*21))*(u<1?0:1)}); if (p>0&&this.once('g')) G.shake=1; },
});

/* =========================== LE CORBEAU =========================== */
const PLI=(b,lean=0)=>({HL:[[-.33-.03*lean,.16+b.swing('L',.05),.90],[-.03,.30,-1],[.25,-1,-.3],[-.30,1,.25]],HR:[[.33+.03*lean,.16+b.swing('R',.05),.90],[.03,.30,-1],[-.25,-1,-.3],[.30,1,.25]]});              // ailes repliées dans le dos
const AILE=(s,k,f)=>[[s*lerp(.40,1.02,k),lerp(.08,-.10,k)+f*.10,lerp(1.0,1.70,k)+f*.20],[s*lerp(.05,.80,k),lerp(.3,-.05,k),lerp(-1,-.62,k)],[s*lerp(-.25,.55,k),lerp(-1,-.12,k),lerp(-.3,.85,k)],[s*.22,lerp(1,.18,k),lerp(.2,-1,k)]];
const OUV=(k,f=0)=>({HL:AILE(-1,k,f),HR:AILE(1,k,f)});   // ailes ouvertes, k : 0 à 1
reg(AD,{
  // une tête d'oiseau : elle saute d'un angle à l'autre, puis plus rien
  bec(dt,k=1){ this.sz=(this.sz==null?1.5:this.sz)-dt; if (this.sz<0){ this.sz=rand(1.1,3.6)/k; this.tr=pick([-32,-20,-8,12,24,36]); this.by=rand(-.7,.7); this.s.yaw.d+=rand(-3,3)*k; } this.s.rol.w=26; this.dit=Math.max(0,(this.dit||0)-dt); return this.dit>0?Math.max(0,Math.sin(this.clock*15)*.6+Math.sin(this.clock*26)*.4)*13:0; },
  cam_(q,dt){ const t=this.clock, vu=G.monitor&&G.cam===this.view; this.vuT=vu?(this.vuT||0)+dt:0; const p=this.bec(dt), n=this.spot===2; if (this.walk){ this.doWalk(dt); this.look=ease(this.look,.3,3,dt); this.bp=.1; this.pose({hz:.96,hips:[6,0,0],chest:[12,0,0],neck:[8,0,0],rol:this.tr||0,jaw:p,...PLI(this,1)}); return; }
    this.look=ease(this.look,n?1:sst(1.0,1.15,this.vuT),n?6:24,dt); this.hw=20; this.bp=.12; const o=n?sst(1.2,3.0,this.vuT):0; this.pose({hz:n?.93:.97,hips:[n?8:3,0,0],chest:[n?20:8+1.2*Math.sin(t*.9),0,0],neck:[n?10:6,0,0],rol:this.tr||0,jaw:(n?4+8*o:1)+p,...(n?OUV(.15+.75*o,.10*Math.sin(t*1.4)):PLI(this))}); },
  part_(q,dt){ if (this.walk) this.doWalk(dt); else return this.stop(); this.look=.4; this.pose({hz:.96,hips:[6,0,0],chest:[12,0,0],neck:[8,0,0],rol:this.tr||0,jaw:2,...PLI(this,1)}); },
  // derrière la vitre : il se redresse, ses ailes mangent toute la lumière, et il frappe au carreau
  vitre_(q,dt){ const e=E.audi, t=this.clock, d=e?clamp(1-e.atkT/Math.max(.1,e.atk0),0,1):.5, p=this.bec(dt,1+d); if (this.walk){ this.doWalk(dt); this.look=ease(this.look,.8,3,dt); this.hw=14; this.pose({hz:.96,hips:[5,0,0],chest:[12,0,0],neck:[8,0,0],rol:this.tr||0,jaw:p,...PLI(this,1)}); return; }
    this.look=1; this.hw=18; const c=(t*(.42+.4*d))%1, tp=Math.max(Math.exp(-Math.pow((c-.12)/.030,2)),Math.exp(-Math.pow((c-.26)/.030,2)),d>.5?Math.exp(-Math.pow((c-.40)/.030,2)):0); if (tp>.7&&!this.tq){ this.tq=1; this.snd('click',.75,-8,{rate:.42}); } if (tp<.2) this.tq=0;
    const o=sst(.10,.75,d); this.pose({hz:.955+.02*o,hips:[3+4*tp,0,0],chest:[8+7*tp+4*d,0,0],neck:[5+20*tp,0,0],rol:(this.tr||0)*(1-.8*tp),jaw:2+p+10*sst(.75,1,d),...OUV(.34+.66*o,.05*Math.sin(t*1.2))}); },
  attaque(){ if (!this.on||this.view!=='office'){ if (!this.begin('office','vitre',[-.30,2.30,6])) return; this.settle(); } this.scene='attaque'; this.q=0; this.fl={}; this.walk=null; this.vite(1); this.rush=.44; this.p0=[this.R.x,this.R.y]; this.snd('clap',.9,0,{rate:1.5}); this.snd('sparks',.7,0); G.shake=.8; },
  attaque_(q,dt){ const T=this.rush, u=clamp(q/T,0,1), a=u*u*(3-2*u), p=q-T, n=this.shake(q,T,1); let m=0; for (const x of [.12,.36,.60,.84,1.10]) m=Math.max(m,Math.exp(-Math.pow((p-x)/.055,2)));
    if (u<1){ this.R.x=lerp(this.p0[0],0,a); this.R.y=lerp(this.p0[1],-.20,a); this.R.h=ease(this.R.h,0,12,dt); for (const sd of ['L','R']) this.F[sd]={p:[this.R.x+(sd==='L'?-.2:.2),this.R.y+.25+(sd==='L'?.2:0),.9*Math.sin(Math.PI*u)],h:0,a:.3}; } else this.servo([n(5,33)*.03,-1.5+1.14-.34*m,1.50-.03*m],24,dt);
    this.s.rol.w=20; const f=Math.sin(q*13); this.jit=[n(1,61)*.08,n(4,73)*.05-.10*a+.16*m]; this.look=1; this.pose({hz:u<1?.98+.1*Math.sin(Math.PI*u):this.s.hz.t,hips:[lerp(6,16,a),0,0],chest:[lerp(10,22,a)+6*m,n(8,44)*4,n(6,57)*4],neck:[lerp(4,10,a)+10*m,0,0],rol:n(3,29)*9+16*Math.sin(p*4.7)*(u<1?0:1),jaw:lerp(6,34,a)*(1-.9*m),...OUV(.92+.08*f,f*.9)}); if (p>0) for (let i=0;i<5;i++) if (p>[.12,.36,.60,.84,1.10][i]&&this.once('m'+i)) G.shake=1; },
});

/* =========================== QUI EST OÙ =========================== */
const TROIS={
  // l'état du jeu change : le corps suit
  sync(k,dt){ const b=BETES[k], e=E[k]; if (!b.rig) return; if (b.scene==='attaque') return; let v=null, sc=null; const L=lvl(e)>0, c=L?camOf(k):0, hal=G.hal&&G.hal.k;
    if (k==='bobo'&&((L&&e.pos==='door')||(G.out&&G.out.ph===1)||hal==='doorL')){ v='office'; sc='porte'; } else if (k==='mira'&&((L&&e.pos==='door')||hal==='doorR')){ v='office'; sc='porte'; } else if (k==='rat'&&L&&e.stage===2){ v='office'; sc='grille'; } else if (k==='audi'&&((L&&e.pos==='sas')||hal==='glass')){ v='office'; sc='vitre'; } else if (c){ v=c; sc='cam'; }
    if (G.out&&G.out.ph!==1&&v==='office') v=null; b.chante=!!G.out;
    if (v!==b.view||(v&&!b.on)||(b.sort&&v==='office')){ const de=b.view, enc=b.on;
      if (enc&&de==='office'&&v!=='office'){ if (b.sort) return; if (b.fantome){ b.stop(); } else { b.sort=1; b.q=0; b.fl={};
          if (k==='mira'){ b.scene='recule'; b.startWalk([[b.R.x,b.R.y],[2.78,1.1],[2.90,2.8]],{n:7,dur:.17,end:null,first:'L',lift:.05,weight:0}); } else if (k==='rat') b.fuit=1, b.fu=0;
          else { b.scene='part'; b.startWalk(k==='bobo'?[[b.R.x,b.R.y],[-2.86,1.3],[-2.92,3.2]]:[[b.R.x,b.R.y],[-1.1,3.3],[-1.7,4.6]],{n:6,dur:.42,end:null,lift:.09,drag:.05,heavy:.6,weight:k==='bobo'?1.1:.4,sway:1.2}); } return; } }
      if (!v){ if (b.on) b.stop(); return; }
      const h=!!hal||!!(G.out&&G.out.ph===1); b.fuit=0; b.demi=null; b.sort=0; b.fantome=!!hal;
      if (v==='office'){ if (k==='bobo'){ if (h){ b.begin(v,sc,[-2.42,.50,50]); b.settle(); } else { b.begin(v,sc,[-2.92,2.9,0]); b.walkIn=1; b.settle(); b.startWalk([[-2.92,2.9],[-2.88,1.35],[-2.42,.50]],{n:5,dur:.46,end:[-2.42,.50,deg(50)],lift:.09,drag:.05,heavy:.75,weight:1.2,sway:1.5}); } }
        else if (k==='mira'){ if (h){ b.begin(v,sc,[2.42,.50,-50]); b.settle(); } else { b.begin(v,sc,[2.92,2.9,0]); b.settle(); b.startWalk([[2.92,2.9],[2.88,1.35],[2.42,.50]],{n:9,dur:.23,end:[2.42,.50,deg(-50)],lift:.04,drag:.04,heavy:.5,weight:.15,sway:.4}); } }
        else if (k==='rat'){ b.begin(v,sc,[1.60,2.9,-22]); b.R.z=1.72; b.settle(); }
        else { if (h){ b.begin(v,sc,[-.44,2.30,9]); b.settle(); } else { b.begin(v,sc,[-1.5,4.3,20]); b.settle(); b.hide=null; b.startWalk([[-1.5,4.3],[-1.0,3.3],[-.44,2.30]],{n:4,dur:.46,end:[-.44,2.30,deg(9)],lift:.08,drag:.07,heavy:.4,sway:.8,weight:.5}); } } G3.ok&&G3.warm(b); }
      else { const at=SPOTS[k][v][e.spot]||SPOTS[k][v][0], src=DOU[k][v], neuf=enc||e.neuf; b.hide=null; b.begin(v,sc,neuf?[src[0],src[1],Math.atan2(at[0]-src[0],-(at[1]-src[1]))/DG]:at); b.spot=e.spot; b.vuT=0; b.settle(); if (neuf&&k!=='rat') b.goTo(at,this.allure(k)); } e.neuf=1; return; }
    // même salle, autre place
    if (typeof v==='number'&&b.spot!==e.spot){ b.spot=e.spot; b.frz=0; if (k!=='rat') b.goTo(SPOTS[k][v][e.spot],this.allure(k)); }
  },
  allure(k){ return k==='bobo'?{st:.62,dur:.50,lift:.10,drag:.05,heavy:.75,weight:1.2,sway:1.5,onStep:BB.pas('pas2',.5,{rate:.8})}:k==='mira'?{st:.30,dur:.26,lift:.04,drag:.04,heavy:.5,weight:.15,sway:.4,onStep:MI.pas('click',.10,{rate:1.5})}:{st:.60,dur:.44,lift:.09,drag:.08,heavy:.35,sway:.9,weight:.5,onStep:AD.pas('click',.16,{rate:.7})}; },
  tick(dt){ for (const k in BETES){ const b=BETES[k]; this.sync(k,dt); if (b.on&&b.scene!=='attaque'){ const f=1-(b.frz||0); b.q+=dt; b[b.scene+'_'](b.q,dt); if (!b.on) continue; const c=b.clock; b.step(dt); b.clock=c+dt*f; if (b.apres) b.apres(); } } },
  arret(){ for (const k in BETES){ BETES[k].stop(); BETES[k].fuit=0; BETES[k].sort=0; BETES[k].hide=null; BETES[k].fantome=false; } },
  /* ---- lumière de la régie, d'après ses vraies lampes ---- */
  lampes(k,w,at){ const n=w.neon, d=w.desk, bl=w.blk, l=[]; const L=w.L*1.5, R=w.R*1.5;
    if (at){ const o=SB.lamps.call({lit:1},w.wk,1), q=o.l; q[2].c3=[1,.92,.84]; for (const z of q) z.w*={bobo:.62,mira:.55,rat:.34,audi:.8}[k]; q[7].c3=[1,.74,.62]; return o; }
    const neon={k:'area',p:[0,.35,2.56],d:[0,0,-1],w:42*n,c3:[.82,1,.93]}, bur={k:'pt',p:[1.05,.95,.95],w:5*d,c3:[1,.70,.40]}, ecr={k:'pt',p:[-1.05,.98,1.15],w:4*d,c3:[.55,.68,1]}, bk1={k:'area',p:[-3.2,1.6,1.9],d:[.68,-.604,-.415],w:9*bl,c3:[.35,.5,1]};
    if (k==='bobo') l.push({k:'spot',c:.755,p:[-1.92,-.22,2.16],d:[-.381,.61,-.694],w:62*L,c3:[1,.88,.7]},{k:'spot',c:.423,p:[-2.85,.42,2.34],d:[.043,.009,-.999],w:150*L,c3:[1,.8,.54]},{k:'pt',p:[-2.62,.3,1.95],w:9*L,c3:[1,.8,.54]},bk1,{...neon,w:neon.w*.4},{...bur,w:bur.w*.4},{...ecr,w:ecr.w*.4},{k:'pt',p:[-1.4,-.4,1.2],w:3*L+6*w.mus,c3:[1,.7,.45]});
    else if (k==='mira') l.push({k:'spot',c:.755,p:[1.92,-.22,2.16],d:[.381,.61,-.694],w:62*R,c3:[1,.88,.7]},{k:'spot',c:.423,p:[2.85,.42,2.34],d:[-.043,.009,-.999],w:150*R,c3:[1,.8,.54]},{k:'pt',p:[2.62,.3,1.95],w:9*R,c3:[1,.8,.54]},{...neon,w:neon.w*.4},{...bur,w:bur.w*.4},{...ecr,w:ecr.w*.4},{k:'pt',p:[1.4,-.4,1.2],w:3*R,c3:[1,.7,.45]});
    else if (k==='rat') l.push({k:'pt',p:[1.10,1.05,1.75],w:9,c3:[1,.72,.5]},{...neon,w:42*n+5},bur,{k:'pt',p:[1.3,.6,2.5],w:3,c3:[.6,.75,1]},{k:'pt',p:[1.55,2.05,2.05],w:.8,c3:[1,.2,.1]});
    else { const a=w.air, h=AD.W.head||[1,0,0,0,0,1,0,2,0,0,1,1.7], f=[-h[1],-h[5],-h[9]]; l.push({k:'spot',c:.766,p:[-.9,3.0,3.1],d:[.279,0,-.96],w:75*a,c3:[.75,.86,1]},{k:'area',p:[0,4.9,2.6],d:[0,-.915,-.403],w:210*a,c3:[.45,.62,1]},{k:'spot',c:.737,p:[-1.1,1.95,2.45],d:[.594,.524,-.611],w:30*a,c3:[.7,.84,1]},{k:'area',p:[0,1.59,2.26],d:[0,.3,-.95],w:2.4*a,c3:[1,.10,.05]},{k:'pt',p:[h[3]+f[0]*.7,h[7]+f[1]*.7,h[11]+.25],w:5*a+.8,c3:[.8,.88,1]},{k:'pt',p:[0,1.2,1.3],w:2*d,c3:[.5,.9,.6]}); }
    return {l,amb:[.010*(.4+n+d),.013*(.4+n+d),.016*(.4+n+d)],amg:[.006*(.4+d),.005*(.4+d),.004*(.4+d)],rim:.3,ek:1,sk:k==='rat'?null:[.5,.45,.5]}; },
  salle(n,k){ const m=[0,1,1,1.2,1.15,2.3,1,1.1][n], l=LUM[n].map((q,i)=>({...q,w:q.w*m*(q.k==='spot'&&q.c<.6?(n===1?5:n===6?7:2):n===6&&i===4?5:1)}));  return {l,amb:[.018,.021,.024],amg:[.010,.009,.009],expo:2,rim:.5,ek:1,sk:n===6?null:[.55,.45,.55]}; },
  regie(w,at,bk){ const l=[]; for (const k in BETES){ const b=BETES[k]; if (!b.on||b.view!=='office'||!b.W.head) continue; const li=this.lampes(k,w,at); li.expo=1.8*bk*(at?1.75:1); const it={b,li}; if (k==='bobo') b.eye=at?1:w.out?w.mus*2.2:.35+.65*(1-Math.min(1,w.L)); if (k==='mira') b.eye=at?1.2:w.L2>.2?.8:E.mira.glint>0?2.2:.12; if (k==='rat'){ if (at===0) it.win={r:[1.26,1.84,1.985,2.335],y:1.71,e:.3,shut:G.shV>0?G.shV*1.04:0}; } l.push(it); } return l; },
  camera(c){ const l=[]; for (const k in BETES){ const b=BETES[k]; if (!b.on||b.view!==c||!b.W.head) continue; const li=this.salle(c,k); b.eye=k==='rat'?1:1.7; l.push({b,li}); if (k==='mira'&&b.refl) l.unshift({b,li,mir:1.955,W:b.refl.W,eyes:b.refl.eyes,win:{r:[-.99,.99,1.03,2.07],y:1.955,e:.05}}); else if (k==='mira'&&c===4) l.unshift({b,li,mir:1.955,win:{r:[-.99,.99,1.03,2.07],y:1.955,e:.05}}); } return l; },
};
