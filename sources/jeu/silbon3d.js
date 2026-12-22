/* =====================================================================
   EL SILBÓN EN 3D — modèle animé en direct
   Squelette de 50 articulations, pieds et mains placés par cinématique
   inverse, ressorts pour l'inertie, deux ombres portées, occultation par
   la profondeur du décor. Repère : x à droite, y au fond, z en haut.
   ===================================================================== */
const DG=Math.PI/180, EYE=[0,-1.5,1.3];
const vadd=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], vsub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], vmul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k], vdot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
  vx=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], vlen=a=>Math.hypot(a[0],a[1],a[2]), vnrm=a=>{ const l=vlen(a)||1; return [a[0]/l,a[1]/l,a[2]/l]; }, vmix=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
// matrices 3x4, rangées par lignes
const mm=(a,b)=>{ const o=new Array(12); for (let r=0;r<3;r++) for (let c=0;c<4;c++) o[r*4+c]=a[r*4]*b[c]+a[r*4+1]*b[4+c]+a[r*4+2]*b[8+c]+(c===3?a[r*4+3]:0); return o; };
const mp=(m,p)=>[m[0]*p[0]+m[1]*p[1]+m[2]*p[2]+m[3],m[4]*p[0]+m[5]*p[1]+m[6]*p[2]+m[7],m[8]*p[0]+m[9]*p[1]+m[10]*p[2]+m[11]];
const md=(m,p)=>[m[0]*p[0]+m[1]*p[1]+m[2]*p[2],m[4]*p[0]+m[5]*p[1]+m[6]*p[2],m[8]*p[0]+m[9]*p[1]+m[10]*p[2]];
const mtd=(m,p)=>[m[0]*p[0]+m[4]*p[1]+m[8]*p[2],m[1]*p[0]+m[5]*p[1]+m[9]*p[2],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]];   // rotation inverse
const mrot=(x,y,z,t=[0,0,0])=>{ const a=Math.cos(x),b=Math.sin(x),c=Math.cos(y),d=Math.sin(y),e=Math.cos(z),f=Math.sin(z); return [e*c,e*d*b-f*a,e*d*a+f*b,t[0],f*c,f*d*b+e*a,f*d*a-e*b,t[1],-d,c*b,c*a,t[2]]; };
const maxes=(X,Y,Z,T)=>[X[0],Y[0],Z[0],T[0],X[1],Y[1],Z[1],T[1],X[2],Y[2],Z[2],T[2]];
const mortho=(m)=>{ let Z=vnrm([m[2],m[6],m[10]]), X=[m[0],m[4],m[8]]; const Y=vnrm(vx(Z,X)); X=vx(Y,Z); return maxes(X,Y,Z,[m[3],m[7],m[11]]); };
const mblend=(a,b,t)=>t<=0?a:t>=1?b:mortho(a.map((v,i)=>lerp(v,b[i],t)));
const sst=(a,b,t)=>{ t=clamp((t-a)/(b-a),0,1); return t*t*(3-2*t); }, sm5=t=>{ t=clamp(t,0,1); return t*t*t*(t*(t*6-15)+10); };
const keys=(t,k)=>{ if (t<=k[0][0]) return k[0][1]; for (let i=1;i<k.length;i++) if (t<k[i][0]){ const u=sm5((t-k[i-1][0])/(k[i][0]-k[i-1][0])), a=k[i-1][1], b=k[i][1]; return Array.isArray(a)?a.map((v,j)=>lerp(v,b[j],u)):lerp(a,b,u); } return k[k.length-1][1]; };
// bruit continu (jamais immobile)
const wob=(t,s)=>Math.sin(t*1.31+s)*.5+Math.sin(t*2.17+s*2.3)*.3+Math.sin(t*3.71+s*5.1)*.2;
class Spr{ constructor(v,w=9,z=1){ this.v=v; this.d=0; this.w=w; this.z=z; this.t=v; } step(dt){ const n=Math.max(1,Math.ceil(dt/.012)), h=dt/n; for (let i=0;i<n;i++){ this.d+=((this.t-this.v)*this.w*this.w-2*this.z*this.w*this.d)*h; this.v+=this.d*h; } return this.v; } set(v){ this.v=this.t=v; this.d=0; } }
class Spr3{ constructor(v,w=9,z=1){ this.a=v.map(x=>new Spr(x,w,z)); } set w(w){ this.a.forEach(s=>s.w=w); } to(v){ this.a.forEach((s,i)=>s.t=v[i]); } step(dt){ this.a.forEach(s=>s.step(dt)); return this.v; } get v(){ return this.a.map(s=>s.v); } set(v){ this.a.forEach((s,i)=>s.set(v[i])); } }

const SB={
  ok:false, on:false, mode:'', W:{}, T:0, clock:0, plants:null, ev:0,
  /* ---- données ---- */
  load(){ const g=A.geo; if (!g||this.rig) return !!this.rig; this.rig=g.rig; const u8=b64bytes(g.v), ib=b64bytes(g.i), hb=b64bytes(g.h); A.geo=null;
    this.vb=u8; const i16=new Uint16Array(ib.buffer), P=this.rig.parts, ix=new Uint32Array(i16.length); for (const k in P){ const [v0,,i0,n]=P[k]; for (let i=0;i<n;i++) ix[i0+i]=i16[i0+i]+v0; } this.ix=ix;
    // cheveux : rubans qui font face à la caméra
    const h=new Int16Array(hb.buffer), K=this.rig.hairK, n=h.length/3/K, S=1/16000, V=[], I=[]; for (let s=0;s<n;s++){ const b=s*K*3, r=[h[b]*S,h[b+1]*S,h[b+2]*S]; if (r[1]<-.012-.03*(s%7)/7) continue; const b0=V.length/12; for (let k=0;k<K;k++){ const o=[h[b+k*3]*S-r[0],h[b+k*3+1]*S-r[1],h[b+k*3+2]*S-r[2]], q=Math.max(0,k-1)*3, e=Math.min(K-1,k+1)*3, tg=[h[b+e]-h[b+q],h[b+e+1]-h[b+q+1],h[b+e+2]-h[b+q+2]], c=Math.random()*.0+(s*.618%1); for (const sd of [-1,1]) V.push(...r,...o,...vnrm(tg),sd,k/(K-1),c); if (k<K-1){ const a=b0+k*2; I.push(a,a+1,a+2,a+1,a+3,a+2); } } } this.hv=new Float32Array(V); this.hi=new Uint32Array(I);
    const J=this.rig.joints; this.order=[]; const add=k=>{ if (this.order.includes(k)) return; if (J[k][0]) add(J[k][0]); this.order.push(k); }; Object.keys(J).forEach(add); this.reset(); return true; },
  init(){ // carte graphique
    const gl=GLX.gl; this.ok=false; if (!this.load()) return; this.w2=typeof WebGL2RenderingContext!=='undefined'&&gl instanceof WebGL2RenderingContext; if (!this.w2&&!gl.getExtension('OES_element_index_uint')) return; this.an=gl.getExtension('EXT_texture_filter_anisotropic');
    const buf=(t,d)=>{ const b=gl.createBuffer(); gl.bindBuffer(t,b); gl.bufferData(t,d,gl.STATIC_DRAW); return b; }; this.bv=buf(gl.ARRAY_BUFFER,this.vb); this.bh=buf(gl.ARRAY_BUFFER,this.hv); this.bi=buf(gl.ELEMENT_ARRAY_BUFFER,this.ix); this.bhi=buf(gl.ELEMENT_ARRAY_BUFFER,this.hi);
    const pr=(vs,fs)=>{ const c=(t,s)=>{ const o=gl.createShader(t); gl.shaderSource(o,s); gl.compileShader(o); if (!gl.getShaderParameter(o,gl.COMPILE_STATUS)&&!gl.isContextLost()) throw new Error(gl.getShaderInfoLog(o)); return o; }, p=gl.createProgram(); gl.attachShader(p,c(gl.VERTEX_SHADER,vs)); gl.attachShader(p,c(gl.FRAGMENT_SHADER,fs)); ['p','q','o','g','s'].forEach((n,i)=>gl.bindAttribLocation(p,i,n)); gl.linkProgram(p); if (!gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p)); const u={}, n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS)||0; for (let i=0;i<n;i++){ const a=gl.getActiveUniform(p,i), k=a.name.replace('[0]',''); u[k]={l:gl.getUniformLocation(p,a.name),t:a.type,n:a.size}; } return {p,u}; };
    this.pB=pr(VS3+BODYV,'#define CORPS\n'+FSH+FS3); this.pH=pr(VS3+HAIRV,FSH+FS3); this.pS=pr(VS3+BODYV,FSS); this.pD=pr(VSQ,FSD); this.pC=pr(VSQ,FSC); this.pE=pr(VSE,FSE);
    this.sm=[0,1].map(()=>{ const N=1024, t=GLX.mk(); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,N,N,0,gl.RGBA,gl.UNSIGNED_BYTE,null); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST); const r=gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER,r); gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,N,N); const f=gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER,f); gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,r); return {t,f,N,m:null}; });
    this.eb=buf(gl.ARRAY_BUFFER,new Float32Array([0,1,2,3])); this.fbo=null; this.tx={}; this.ok=true; },
  tex(n){ if (this.tx[n]) return this.tx[n]; const o=IMG[n], gl=GLX.gl; if (!o||!o.ok) return GLX.black; const t=GLX.mk(), pot=(o.im.width&(o.im.width-1))===0&&o.im.width===o.im.height; gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,o.im); if (pot){ gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR); if (this.an) gl.texParameterf(gl.TEXTURE_2D,this.an.TEXTURE_MAX_ANISOTROPY_EXT,4); } return this.tx[n]=t; },
  target(W,H){ const gl=GLX.gl, o=this.fbo; if (o&&o.w===W&&o.h===H) return o; if (o){ gl.deleteTexture(o.t); gl.deleteFramebuffer(o.f); gl.deleteRenderbuffer(o.d); if (o.c){ gl.deleteRenderbuffer(o.c); gl.deleteFramebuffer(o.r); } }
    const n={w:W,h:H,t:GLX.mk(),r:gl.createFramebuffer()}; gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,W,H,0,gl.RGBA,gl.UNSIGNED_BYTE,null); gl.bindFramebuffer(gl.FRAMEBUFFER,n.r); gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,n.t,0); n.d=gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER,n.d);
    if (this.w2){ const s=Math.min(4,gl.getParameter(gl.MAX_SAMPLES)); gl.renderbufferStorageMultisample(gl.RENDERBUFFER,s,gl.DEPTH_COMPONENT24,W,H); n.c=gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER,n.c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER,s,gl.RGBA8,W,H); n.f=gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER,n.f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,n.c); } else { gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,W,H); n.f=n.r; }
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,n.d); return this.fbo=n; },

  /* ---- état du corps ---- */
  reset(){ this.R={x:-2.75,y:2.4,h:0}; this.s={ hz:new Spr(1.12,8), hx:new Spr(0,7), hr:new Spr3([8,0,0],7), ch:new Spr3([26,0,0],7), nk:new Spr3([16,0,0],8), jaw:new Spr(4,16,.8), yaw:new Spr(0,9,.9), pit:new Spr(0,9,.9), rol:new Spr(0,6,.8), HL:new Spr3([-.3,-.05,.55],8), HR:new Spr3([.25,.1,1.6],8), cL:new Spr(20,12), cR:new Spr(40,12), fx:new Spr3([0,0,0],11,.35), hair:new Spr3([0,0,0],6,.4) };
    this.H={L:{fd:[0,-.2,-1],pn:[.3,-1,0],pole:[-.6,.9,-.2]},R:{fd:[0,-.2,-1],pn:[-.3,-1,0],pole:[.6,.9,-.2]}}; this.F={L:null,R:null}; this.sackM=null; this.sackK=0; this.bones=[]; this.eye=1; this.look=1; this.hm=null; this.hw=9; this.ny=null; this.lastHead=null; this.first=true; },
  root(){ const R=this.R; return mrot(0,0,R.h,[R.x,R.y,0]); },
  /* deux os articulés vers un point : D droite épaule->main, coude ou genou du côté de « pole » */
  ik(p,t,pole,a,b,leg,mem,st){ let D=vsub(t,p), d=vlen(D); D=vmul(D,1/(d||1)); { const m=a+b-.002, q=.035, k=m-q; if (d>k) d=k+q*(1-Math.exp(-(d-k)/q)); d=Math.max(d,Math.abs(a-b)+.02); } let P=vsub(pole,vmul(D,vdot(pole,D))); P=vnrm(P); if (mem){ if (mem.P){ const q=vnrm(vsub(mem.P,vmul(D,vdot(mem.P,D)))), an=Math.acos(clamp(vdot(q,P),-1,1)); if (an>st) P=vnrm(vadd(vmul(q,Math.sin(an-st)),vmul(an>3.0?vx(D,q):P,Math.sin(st)))); } mem.P=P; } const c=clamp((a*a+d*d-b*b)/(2*a*d),-1,1), s=Math.sqrt(1-c*c), d1=vadd(vmul(D,c),vmul(P,s)), k=vadd(p,vmul(d1,a)), e=vadd(p,vmul(D,d)), d2=vnrm(vsub(e,k)), X=vnrm(leg?vx(P,D):vx(D,P)); const f=(dir,o)=>{ const Z=vmul(dir,-1); return maxes(X,vx(Z,X),Z,o); }; return [f(d1,p),f(d2,k),e]; },
  solve(dt){ // pose -> matrices
    const J=this.rig.joints, W=this.W, s=this.s, r=this.root(), L=(k,M)=>W[k]=M, loc=(k)=>J[k][1], t=this.clock, br=Math.sin(t*1.9), R3=(v,x=0,y=0,z=0)=>mrot((v[0]+x)*DG,(v[1]+y)*DG,(v[2]+z)*DG);
    L('root',r); { let H=mm(r,mrot(s.hr.v[0]*DG,s.hr.v[1]*DG,s.hr.v[2]*DG,[s.hx.v,0,s.hz.v])), dr=0; for (const sd of ['L','R']){ const F=this.F[sd]; if (!F) continue; const p=mp(H,[sd==='L'?-.075:.075,0,-.03]), dx=Math.hypot(p[0]-F.p[0],p[1]-F.p[1]), mx=Math.sqrt(Math.max(.05,1.115*1.115-dx*dx))+F.p[2]+.078+(F.a>0?.13*Math.sin(F.a):0); dr=Math.max(dr,p[2]-mx); } this.drop=this.first||this.drop==null?dr:Math.max(dr,ease(this.drop,dr,9,dt)); H[11]-=this.drop; L('hips',H); } L('chest',mm(mm(W.hips,loc('chest')),R3(s.ch.v,br*1.1+wob(t,1)*.8,wob(t*.7,4)*1.2,wob(t*.6,7)*1.2)));
    // la tête cherche le joueur : le cou prend un tiers, la tête le reste, sans limite humaine
    const eye=this.tgt||EYE, NB=mm(W.chest,loc('neck')), dirL=(M,o)=>mtd(M,vnrm(vsub(eye,o))), _=0;
    const nd=dirL(NB,mp(NB,[0,0,.3])), nh=Math.hypot(nd[0],nd[1]), nt=clamp(Math.atan2(nd[0],-nd[1]),-1.3,1.3)*.38*nh*nh*this.look; this.ny=this.first||this.ny==null?nt:ease(this.ny,nt,7,dt); L('neck',mm(NB,R3(s.nk.v,wob(t*.9,3)*1.5,0,this.ny/DG)));
    // tête : toujours droite vers l'œil du joueur, même quand le corps tourne le dos
    const HB=mm(W.neck,loc('head')), hp=[HB[3],HB[7],HB[11]], Y=vmul(vnrm(vsub(eye,mp(HB,[0,-.04,.08]))),-1), X=vnrm(vx(Y,[0,0,1])), TT=maxes(X,Y,vx(X,Y),hp), BB=mm(HB,mrot(-.3,0,0)), tm=mblend(BB,TT,this.look); this.hm=this.first||!this.hm?tm:mblend(this.hm,tm,1-Math.exp(-dt*(this.hw||9))); this.hm[3]=hp[0]; this.hm[7]=hp[1]; this.hm[11]=hp[2];
    s.yaw.t=this.jit?this.jit[0]:0; s.pit.t=this.jit?this.jit[1]:0; if (this.first){ s.yaw.set(0); s.pit.set(0); } else { s.yaw.step(dt); s.pit.step(dt); } L('head',mm(this.hm,mm(mrot(0,0,s.yaw.v+wob(t*.8,9)*.02),mrot(s.pit.v+wob(t*1.1,2)*.015,0,0)))); W.head=mm(W.head,mrot(0,s.rol.v*DG,0));
    L('jaw',mm(mm(W.head,loc('jaw')),mrot((s.jaw.v+Math.max(0,br)*1.5)*DG,0,0))); L('hat',mm(W.head,loc('hat')));
    for (const sd of ['L','R']){ const sx=sd==='L'?-1:1, H=this.H[sd], T=mp(r,s['H'+sd].v), sp=mp(W.chest,[J['sh'+sd][1][3],J['sh'+sd][1][7],J['sh'+sd][1][11]]), [a,b,e]=this.ik(sp,T,md(r,H.pl=H.pl&&!this.first?vmix(H.pl,H.pole,1-Math.exp(-dt*(H.k||10)*.8)):H.pole.slice()),.42,.47,false,H,this.first?9:dt*8); L('sh'+sd,a); L('el'+sd,b);
      let Z=vnrm(vmul(md(r,H.fd),-1)), Y=vmul(md(r,H.pn),-1); Y=vnrm(vsub(Y,vmul(Z,vdot(Y,Z)))); H.m=H.m?mblend(H.m,maxes(vx(Y,Z),Y,Z,e),1-Math.exp(-dt*(H.k||10))):maxes(vx(Y,Z),Y,Z,e); H.m[3]=e[0]; H.m[7]=e[1]; H.m[11]=e[2]; L('ha'+sd,H.m);
      const c=s['c'+sd].v; for (let i=0;i<5;i++) for (let j=0;j<3;j++){ const k=`f${sd}${i}${j}`, cu=c*(1+.12*i)*(j?1:.7)+wob(t*1.4+i*.9,i*2+j)*3+(H.tap?Math.max(0,Math.sin(t*9-i*1.1))*-16*(j===0):0)+(H.spread&&j===0?-4:0); L(k,mm(W[J[k][0]],mm(loc(k),mrot(-cu*DG,H.spread&&i<4?(i-1.5)*H.spread*DG:0,0)))); }
      // jambes
      const hp_=mp(W.hips,[sx*.075,0,-.03]), F=this.F[sd]||{p:mp(r,[sx*.13,0,0]),h:this.R.h+sx*.12,a:0}; const fh=F.h, fa=F.a||0, AH=.078; const fm=mm(mrot(0,0,fh,[F.p[0],F.p[1],F.p[2]]),mm(mrot(0,0,0,[0,fa>0?-.15:.03,.0]),mm(mrot(fa,0,0),mrot(0,0,0,[0,fa>0?.15:-.03,AH])))); const an=[fm[3],fm[7],fm[11]], [c1,c2,c3]=this.ik(hp_,an,md(mrot(0,0,this.R.h+Math.atan2(Math.sin(fh-this.R.h),Math.cos(fh-this.R.h))*.5),[sx*.18,-1,.1]),.60,.555,true); L('hp'+sd,c1); L('kn'+sd,c2); fm[3]=c3[0]; fm[7]=c3[1]; fm[11]=c3[2]; L('an'+sd,fm); }
    // sac : sur le dos (0) ou au sol (1)
    const bk=mm(W.chest,mrot(.16,-.24,.3,[.10,.33,-.02])); this.backM=bk; if (this.sackK<=0||!this.sackG) L('sack',bk); else { const g=this.sackG, k=this.sackK, a=sm5(k), m=mblend(bk,g,a), out=md(r,[.42*Math.sin(Math.PI*k),.12*Math.sin(Math.PI*k),.10*Math.sin(Math.PI*k)]); m[3]+=out[0]; m[7]+=out[1]; m[11]+=out[2]; L('sack',m); }
    // inertie du chapeau et des cheveux
    const hd=[W.head[3],W.head[7],W.head[11]]; if (this.lastHead&&dt>0){ const v=vmul(vsub(hd,this.lastHead),1/dt), a=mtd(W.hat,v); this.s.fx.to([clamp(-a[0]*.05,-.10,.10),clamp(-a[1]*.05,-.10,.10),clamp(-a[2]*.06,-.10,.10)]); this.s.hair.to([clamp(-v[0]*.10,-.14,.14),clamp(-v[1]*.10,-.14,.14),clamp(-v[2]*.05,-.05,.05)]); } this.lastHead=hd; this.s.fx.step(dt); this.s.hair.step(dt);
    // os tenus
    const inR=mm(W.haR,mrot(0,Math.PI/2-.15,.1,[0,-.036,-.105])), inL=i=>mm(W.haL,mrot(.25*(i-1),Math.PI/2+.10-.26*(i-1),-.1+.1*i,[.01*(i-1),-.034-.024*i,-.10-.012*i])); const at=(w,i)=>w==='L'?inL(i):w==='R'?inR:mm(W.sack,mrot(.25,Math.PI/2-.35,.5*i,[.03*(i-1),0,.46])); this.boneM=this.bones.map(b=>mblend(at(b.from,b.i),at(b.to,b.i),sm5(b.k)));
    this.eyes=[[-.0353,-.0838,.075],[.0353,-.0838,.075]].map(p=>mp(W.head,p)); this.first=false; },
  step(dt){ const s=this.s; for (const k of ['hz','hx','hr','ch','nk','jaw','rol','HL','HR','cL','cR']) s[k].step(dt); this.clock+=dt; for (const b of this.bones) b.k=Math.min(1,b.k+dt*(b.v||5)); this.solve(dt); },
  snap(){ const s=this.s; for (const k of ['hz','hx','jaw','rol','cL','cR']) s[k].set(s[k].t); for (const k of ['hr','ch','nk','HL','HR']) s[k].set(s[k].a.map(q=>q.t)); this.first=true; this.hm=null; this.H.L.m=this.H.R.m=this.H.L.P=this.H.R.P=this.H.L.pl=this.H.R.pl=null; this.lastHead=null; },

  /* ---- marche : chaque pied reste planté pendant que le corps avance ---- */
  path(P){ const pts=[], q=(a,b,c,d,t)=>.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t); for (let i=0;i<P.length-1;i++){ const a=P[Math.max(0,i-1)], b=P[i], c=P[i+1], d=P[Math.min(P.length-1,i+2)]; for (let k=0;k<16;k++) pts.push([q(a[0],b[0],c[0],d[0],k/16),q(a[1],b[1],c[1],d[1],k/16)]); } pts.push(P[P.length-1]); const L=[0]; for (let i=1;i<pts.length;i++) L.push(L[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1])); const len=L[L.length-1];
    return {len,at:s=>{ if (s>=len){ const n=pts.length-1, dx=pts[n][0]-pts[n-1][0], dy=pts[n][1]-pts[n-1][1], l=Math.hypot(dx,dy)||1, e=s-len; return [pts[n][0]+dx/l*e,pts[n][1]+dy/l*e,Math.atan2(dx,-dy)]; } let i=1; while (i<L.length-1&&L[i]<s) i++; const u=clamp((s-L[i-1])/((L[i]-L[i-1])||1),0,1), a=pts[i-1], b=pts[i]; return [lerp(a[0],b[0],u),lerp(a[1],b[1],u),Math.atan2(b[0]-a[0],-(b[1]-a[1]))]; }}; },
  startWalk(P,o){ const w=this.walk=Object.assign({P:this.path(P),n:6,dur:.48,t:0,lift:.12,drag:.045,first:'L',end:null,heavy:.6},o); w.h=w.P.len/w.n; const hd=w.P.at(0)[2]; for (const sd of ['L','R']) if (!this.F[sd]) this.F[sd]={p:vadd(w.P.at(0).slice(0,2).concat(0),md(mrot(0,0,hd),[sd==='L'?-.12:.12,0,0])),h:hd,a:0}; w.k=-1; w.total=typeof w.dur==='number'?w.dur*(w.n+1):w.dur.reduce((a,b)=>a+b,0); this.stepDone=0; },
  doWalk(dt){ const w=this.walk; if (!w) return false; w.t+=dt; const D=i=>typeof w.dur==='number'?w.dur:w.dur[Math.min(i,w.dur.length-1)]; let k=0, t0=0; while (k<=w.n&&w.t>=t0+D(k)) t0+=D(k++); if (k>w.n){ this.land(w.k); this.walk=null; const e=w.end; if (e){ this.R.x=e[0]; this.R.y=e[1]; this.R.h=e[2]; } this.s.hx.t=0; return false; }
    const u=(w.t-t0)/D(k), sd=(k%2===0)===(w.first==='L')?'L':'R', sx=sd==='L'?-1:1; if (k!==w.k){ this.land(w.k); w.k=k; w.sd=sd; const F=this.F[sd]; w.a={p:F.p.slice(),h:F.h}; let b; if (k===w.n&&w.end) b=[w.end[0],w.end[1],w.end[2]]; else { const sp=Math.min(w.P.len,(k+1)*w.h+(k<w.n-1?w.h*.42:0)); b=w.P.at(sp); if (k===w.n-1&&w.end) b=[w.end[0],w.end[1],lerp(b[2],w.end[2],.9)]; } const o=md(mrot(0,0,b[2]),[sx*(k>=w.n-1?.15:.10),k>=w.n-1?(sx<0?-.05:.05):0,0]); w.b={p:[b[0]+o[0],b[1]+o[1],0],h:b[2]+sx*.10}; }
    const se=lerp(u,sst(0,1,u),w.heavy), s=Math.min(w.P.len,(k+se)*w.h); if (k<w.n||!w.end){ const q=w.P.at(s); this.R.x=q[0]; this.R.y=q[1]; let h=q[2]; if (w.end&&k===w.n-1){ const e=w.end[2]; h=lerp(h,e,sst(0,1,u)*.7); } const dh=Math.atan2(Math.sin(h-this.R.h),Math.cos(h-this.R.h)); const lim=(w.turn||3.4)*dt; this.R.h+=clamp(dh*(1-Math.exp(-dt*7)),-lim,lim); } else { const f=Math.max(1-Math.exp(-dt*9)*1,dt/Math.max(dt,D(k)-(w.t-t0)+dt)); this.R.x=lerp(this.R.x,w.end[0],f); this.R.y=lerp(this.R.y,w.end[1],f); this.R.h+=Math.atan2(Math.sin(w.end[2]-this.R.h),Math.cos(w.end[2]-this.R.h))*f; }
    // pied en l'air : le gauche traîne
    const v=clamp((u-.10)/.80,0,1), m=sm5(v), lift=sd==='L'?w.drag:w.lift, F=this.F[sd]; F.p=[lerp(w.a.p[0],w.b.p[0],m),lerp(w.a.p[1],w.b.p[1],m),lift*Math.pow(Math.sin(Math.PI*v),.85)]; F.h=w.a.h+Math.atan2(Math.sin(w.b.h-w.a.h),Math.cos(w.b.h-w.a.h))*m; F.a=v<.45?.55*Math.sin(Math.PI*clamp(v/.45,0,1)):-.26*Math.sin(Math.PI*clamp((v-.45)/.55,0,1));
    const S=this.s, gain=w.sway==null?1:w.sway; S.hx.t=-sx*.045*Math.sin(Math.PI*u)*gain; S.hr.t; this.gait={u,sx,g:gain}; return true; },
  land(k){ if (k<0||!this.walk) return; const w=this.walk, F=this.F[w.sd]; F.p=w.b.p.slice(); F.h=w.b.h; F.a=0; this.s.hz.d-=.35*(w.weight==null?1:w.weight); if (w.onStep) w.onStep(w.sd,k); },

  /* ---- réglages de pose, en degrés ---- */
  pose(o){ const s=this.s, g=this.gait&&this.walk?this.gait:{u:0,sx:1,g:0}, sw=Math.sin(Math.PI*g.u)*g.g; for (const k in o){ const v=o[k]; if (k==='hips') s.hr.to([v[0]+sw*2,v[1]-g.sx*sw*3.5,v[2]+g.sx*Math.cos(Math.PI*g.u)*7*g.g]); else if (k==='chest') s.ch.to([v[0]+sw*2,v[1]+g.sx*sw*4,v[2]-g.sx*Math.cos(Math.PI*g.u)*9*g.g]); else if (k==='neck') s.nk.to(v); else if (k==='hz'||k==='jaw'||k==='rol') s[k].t=v; else if (k==='cL'||k==='cR') s[k].t=v; else if (k==='HL'||k==='HR'){ const sd=k[1], H=this.H[sd]; s[k].to(v[0]); if (v[1]) H.fd=v[1]; if (v[2]) H.pn=v[2]; if (v[3]) H.pole=v[3]; } else this[k]=v; } },
  toRoot(p){ const r=this.root(); return mtd(r,vsub(p,[r[3],r[7],0])).map((v,i)=>v); },
  swing(sd,amp=.16){ const g=this.gait&&this.walk?this.gait:{u:0,sx:1,g:0}, sx=sd==='L'?-1:1; return -sx*g.sx*Math.cos(Math.PI*g.u)*amp*g.g; },
};

/* ---- shaders ---- */
const VS3=`precision highp float;uniform mat4 VP;uniform vec4 M0,M1,M2;uniform vec3 FX;varying vec3 wp;varying vec2 uv;
vec3 xf(vec3 p){vec4 h=vec4(p,1.);return vec3(dot(M0,h),dot(M1,h),dot(M2,h));}
`;
const BODYV=`attribute vec4 p;attribute vec2 q;uniform float HAT;
void main(){vec3 l=p.xyz;if(HAT>.5){float r=length(l.xy);float k=smoothstep(.10,.42,r);l.z+=k*k*(dot(l.xy/.42,FX.xy)+FX.z);}wp=xf(l);uv=q;gl_Position=VP*vec4(wp,1.);}`;
const HAIRV=`attribute vec3 p;attribute vec3 q;attribute vec3 o;attribute vec3 g;uniform vec3 CAM;uniform float PX;varying vec3 tg;varying vec2 hc;
void main(){float t=g.y;vec3 r=xf(p),w=xf(p+q)-r;float L=length(q);vec3 dn=vec3(0.,0.,-L);vec3 bk=vec3(M0.y,M1.y,M2.y),sd=vec3(M0.x,M1.x,M2.x)*sign(p.x);w=mix(w,dn*.92+bk*L*.30+sd*L*.10,.66*smoothstep(0.,.5,t));w+=FX*t*t;vec3 c=r+w;vec3 T=normalize(vec3(w.xy*.6,w.z-.02));vec3 V=CAM-c;float d=length(V);vec3 S=normalize(cross(T,V));float hw=mix(.0011,.0004,t);float mn=PX*d*.55;hc=vec2(g.z,clamp(hw/mn,.25,1.));wp=c+S*g.x*max(hw,mn);tg=T;uv=vec2(t);gl_Position=VP*vec4(wp,1.);}`;
const FSH=`#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
#define NL 8
varying vec3 wp;varying vec2 uv;
uniform sampler2D tCol,tNor,tOrm,tDep,tS0,tS1,tMask;
uniform vec4 M0,M1,M2;uniform vec3 CAM;
uniform vec4 LP[NL];uniform vec4 LD[NL];uniform vec3 LC[NL];uniform mat4 SM0,SM1;uniform vec4 SI;   // SI : portée 0, portée 1, taille
uniform vec3 AMB,AMG;uniform float EXPO,CAMV,SHUTL,GAM,FADE,RIM;uniform vec4 DP;uniform mat4 DM;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float up(vec4 c){return dot(c,vec4(1.,1./255.,1./65025.,1./16581375.));}
float shad(sampler2D t,mat4 m,vec3 p,float range,float soft,float rnd){vec4 q=m*vec4(p,1.);vec3 s=q.xyz/q.w*.5+.5;if(q.w<=0.||s.x<0.||s.x>1.||s.y<0.||s.y>1.)return 1.;float z=q.w/range-.0035;float a=rnd*6.283,o=0.;vec2 d=vec2(cos(a),sin(a));for(int i=0;i<6;i++){float r=(float(i)+.5)/6.;o+=step(z,up(texture2D(t,s.xy+d*sqrt(r)*soft)));d=mat2(-.737,.676,-.676,-.737)*d;}return o/6.;}
vec3 tone(vec3 x){x=max(x,0.);return pow(clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.),vec3(1./2.2));}
// le décor cache-t-il ce point ?
void hide(){
  if(CAMV<.5){ vec3 d=wp-CAM;float r=length(d);d/=r;vec2 L=vec2(atan(d.x,d.y),asin(d.z))*57.29578;vec2 P=vec2((L.x+70.)/140.,(29.-L.y)/58.);
    if(P.x>0.&&P.x<1.&&P.y>0.&&P.y<1.){float z=exp2(texture2D(tDep,P).r*DP.x+DP.y);if(r>z+DP.z)discard;
      if(wp.x<-2.2&&SHUTL>.001){float k=texture2D(tMask,P).r;if(k>.075&&(k-.08)/.92<SHUTL*1.04-.02)discard;}}
  } else { vec4 q=DM*vec4(wp,1.);vec2 P=q.xy/q.w*.5+.5;P.y=1.-P.y;float z=exp2(texture2D(tDep,P).r*DP.x+DP.y);if(length(wp-CAM)>z+DP.z*3.)discard; }
}
`;
const FS3=`
#ifndef CORPS
varying vec3 tg;varying vec2 hc;
#endif
void main(){
  hide();float rn=h1(gl_FragCoord.xy);vec3 V=normalize(CAM-wp);vec3 alb,n;float ao=1.,ro=.5,me=0.,al=1.;
#ifdef CORPS
  alb=pow(texture2D(tCol,uv).rgb,vec3(2.2));vec3 b=texture2D(tNor,uv).rgb*2.-1.;n=normalize(vec3(dot(M0.xyz,b),dot(M1.xyz,b),dot(M2.xyz,b)));vec3 orm=texture2D(tOrm,uv).rgb;ao=orm.r;ro=clamp(orm.g,.12,1.);me=orm.b;
#else
  alb=mix(vec3(.022,.020,.018),vec3(.085,.078,.070),hc.x)*mix(.45,1.,uv.x);n=normalize(V-tg*dot(V,tg));al=hc.y*(1.-.6*uv.x*uv.x);ao=mix(.45,1.,uv.x);ro=.42;
#endif
  float s0=shad(tS0,SM0,wp+n*.010,SI.x,SI.z,rn),s1=shad(tS1,SM1,wp+n*.010,SI.y,SI.z,rn+.37);
  vec3 dif=vec3(0.),spe=vec3(0.);vec3 f0=mix(vec3(.038),alb,me);float nv=clamp(dot(n,V),.02,1.),a=ro*ro,a2=a*a;
  for(int i=0;i<NL;i++){vec3 l=LP[i].xyz-wp;float d2=dot(l,l);l/=sqrt(d2);float f=LD[i].w<-1.5?1.:LD[i].w<-.5?max(-dot(l,LD[i].xyz),0.):smoothstep(LD[i].w,LD[i].w+.3,-dot(l,LD[i].xyz));float sh=i==0?s0:i==1?s1:1.;vec3 E=LC[i]*(f*sh/(d2+.03));
#ifdef CORPS
    float nl=dot(n,l);dif+=E*clamp((nl+.12)/1.25,0.,1.)*mix(vec3(1.),vec3(1.12,.96,.88),clamp(1.-abs(nl)*3.,0.,1.));nl=max(nl,0.);vec3 h=normalize(l+V);float nh=max(dot(n,h),0.),D=a2/(3.1416*pow(nh*nh*(a2-1.)+1.,2.)),k=a*.5+.05,G=.25/((nl*(1.-k)+k)*(nv*(1.-k)+k));vec3 F=f0+(1.-f0)*pow(1.-max(dot(h,V),0.),5.);spe+=E*F*min(D*G,12.)*nl*3.1416;
#else
    float tl=dot(tg,l),tv=dot(tg,V),sl=sqrt(max(0.,1.-tl*tl));dif+=E*sl*.75;spe+=E*.045*pow(max(0.,sl*sqrt(max(0.,1.-tv*tv))-tl*tv),26.);
#endif
  }
  vec3 am=mix(AMG,AMB,n.z*.5+.5);vec3 c=alb*(1.-me)*(dif*mix(.55,1.,ao)+am*ao*ao)+spe*mix(.4,1.,ao)+am*f0*ao*2.2+RIM*AMB*pow(1.-nv,3.)*ao;
  c*=EXPO;vec3 o=GAM>.5?pow(clamp(c,0.,1.),vec3(1./2.2)):tone(c);al*=FADE;gl_FragColor=vec4(o*al,al);
}`;
const FSS=`precision highp float;varying vec3 wp;varying vec2 uv;uniform vec3 CAM;uniform float FAR;uniform vec4 FW;void main(){float z=clamp(dot(vec4(wp,1.),FW)/FAR,0.,.9999);vec4 e=fract(z*vec4(1.,255.,65025.,16581375.));e-=e.yzww*vec4(1./255.,1./255.,1./255.,0.);gl_FragColor=e;}`;
const VSQ=`attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
// ombre du personnage sur le décor : on retrouve la position 3D de chaque pixel grâce à la profondeur
const FSD=`precision highp float;varying vec2 v;uniform sampler2D tDep,tS0,tS1;uniform vec4 V;uniform float ASP;uniform vec4 DP,SI;uniform mat4 SM0,SM1;uniform vec3 CAM,K0,K1,L0,L1;uniform vec4 BL;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float up(vec4 c){return dot(c,vec4(1.,1./255.,1./65025.,1./16581375.));}
float shad(sampler2D t,mat4 m,vec3 p,float range,float rnd){vec4 q=m*vec4(p,1.);vec3 s=q.xyz/q.w*.5+.5;if(q.w<=0.||s.x<.01||s.x>.99||s.y<.01||s.y>.99)return 0.;float z=q.w/range-.012;float a=rnd*6.283,o=0.;vec2 d=vec2(cos(a),sin(a));for(int i=0;i<10;i++){float r=(float(i)+.5)/10.;o+=1.-step(z,up(texture2D(t,s.xy+d*sqrt(r)*.016)));d=mat2(-.737,.676,-.676,-.737)*d;}return o/10.;}
void main(){vec2 p=(v*2.-1.)*vec2(ASP,1.)*V.w;float cr=cos(V.z),sr=sin(V.z);p=mat2(cr,sr,-sr,cr)*p;vec3 d=normalize(vec3(p,1.));float cp=cos(V.y),sp=sin(V.y);d=vec3(d.x,d.y*cp+d.z*sp,-d.y*sp+d.z*cp);float cy=cos(V.x),sy=sin(V.x);d=vec3(d.x*cy+d.z*sy,d.y,-d.x*sy+d.z*cy);
  vec2 L=vec2(atan(d.x,d.z),asin(d.y))*57.29578;vec2 P=vec2((L.x+70.)/140.,(29.-L.y)/58.);float z=exp2(texture2D(tDep,P).r*DP.x+DP.y);vec3 w=CAM+vec3(d.x,d.z,d.y)*z;float rn=h1(gl_FragCoord.xy);
  vec3 f=(1.-K0*shad(tS0,SM0,w,SI.x,rn))*(1.-K1*shad(tS1,SM1,w,SI.y,rn+.4));vec2 q=(w.xy-BL.xy);f*=1.-BL.z*exp(-dot(q,q)*7.)*exp(-w.z*2.2);gl_FragColor=vec4(f,1.);}`;
const FSC=`precision mediump float;varying vec2 v;uniform sampler2D t0;void main(){gl_FragColor=texture2D(t0,v);}`;
// lueur des yeux
const VSE=`attribute float p;uniform vec4 C;uniform vec2 S;varying vec2 e;void main(){e=vec2(mod(p,2.)*2.-1.,floor(p/2.)*2.-1.);gl_Position=vec4(C.xy+e*S*C.w,C.z,C.w);}`;
const FSE=`precision mediump float;varying vec2 e;uniform vec3 K;uniform float CORE;void main(){float r=length(e);float g=pow(max(0.,1.-r),3.)*.55+smoothstep(CORE,CORE*.45,r)*1.4;gl_FragColor=vec4(K*g,min(1.,g)*.25);}`;

/* ---- dessin ---- */
Object.assign(SB,{
  set(P,un){ const gl=GLX.gl; let k=0; for (const n in P.u){ const {l,t}=P.u[n], x=un[n]; if (x===undefined) continue; if (t===gl.SAMPLER_2D){ gl.activeTexture(gl.TEXTURE0+k); gl.bindTexture(gl.TEXTURE_2D,x); gl.uniform1i(l,k++); } else if (t===gl.FLOAT) gl.uniform1f(l,x); else if (t===gl.FLOAT_VEC2) gl.uniform2fv(l,x); else if (t===gl.FLOAT_VEC3) gl.uniform3fv(l,x); else if (t===gl.FLOAT_MAT4) gl.uniformMatrix4fv(l,false,x); else gl.uniform4fv(l,x); } },
  parts(P,sel){ // un appel par morceau rigide
    const gl=GLX.gl, S=this.rig.parts, U=P.u, W=this.W, one=(k,m)=>{ const q=S[k]; gl.uniform4f(U.M0.l,m[0],m[1],m[2],m[3]); gl.uniform4f(U.M1.l,m[4],m[5],m[6],m[7]); gl.uniform4f(U.M2.l,m[8],m[9],m[10],m[11]); if (U.HAT) gl.uniform1f(U.HAT.l,k==='hat'?1:0); gl.drawElements(gl.TRIANGLES,q[3],gl.UNSIGNED_INT,q[2]*4); };
    gl.bindBuffer(gl.ARRAY_BUFFER,this.bv); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,this.bi); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,4,gl.SHORT,true,12,0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1,2,gl.UNSIGNED_SHORT,true,12,8); if (U.FX) gl.uniform3fv(U.FX.l,this.s.fx.v);
    for (const k in S) if (k!=='bone') one(k,W[k]); for (const m of this.boneM||[]) one('bone',m); },
  hair(P){ const gl=GLX.gl, U=P.u, m=this.W.head; gl.bindBuffer(gl.ARRAY_BUFFER,this.bh); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,this.bhi); [[0,3,0],[1,3,12],[2,3,24],[3,3,36]].forEach(([i,n,o])=>{ gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i,n,gl.FLOAT,false,48,o); }); gl.uniform4f(U.M0.l,m[0],m[1],m[2],m[3]); gl.uniform4f(U.M1.l,m[4],m[5],m[6],m[7]); gl.uniform4f(U.M2.l,m[8],m[9],m[10],m[11]); gl.uniform3fv(U.FX.l,this.s.hair.v); gl.drawElements(gl.TRIANGLES,this.hi.length,gl.UNSIGNED_INT,0); },
  persp(o,r,u,f,tx,ty,zn=.04,zf=16){ // matrice colonne : repère caméra (droite, haut, avant)
    const A_=(zf+zn)/(zf-zn), B_=-2*zf*zn/(zf-zn), R=[r[0]/tx,r[1]/tx,r[2]/tx,-vdot(r,o)/tx], U=[u[0]/ty,u[1]/ty,u[2]/ty,-vdot(u,o)/ty], F=[f[0],f[1],f[2],-vdot(f,o)], Z=[F[0]*A_,F[1]*A_,F[2]*A_,F[3]*A_+B_]; return new Float32Array([R[0],U[0],Z[0],F[0],R[1],U[1],Z[1],F[1],R[2],U[2],Z[2],F[2],R[3],U[3],Z[3],F[3]]); },
  shadow(i,o){ const gl=GLX.gl, S=this.sm[i], c=[this.W.chest[3],this.W.chest[7],this.W.chest[11]-.15], f=vnrm(vsub(c,o)), d=vlen(vsub(c,o)), r=vnrm(vx(f,Math.abs(f[2])>.95?[0,1,0]:[0,0,1])), u=vx(r,f), t=Math.min(1.6,1.45/Math.max(.9,d)); const m=this.persp(o,r,u,f,t,t,.05,12); S.m=m; S.far=9; S.o=o;
    gl.bindFramebuffer(gl.FRAMEBUFFER,S.f); gl.viewport(0,0,S.N,S.N); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.clearColor(1,1,1,1); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT); gl.useProgram(this.pS.p); this.set(this.pS,{VP:m,CAM:o,FAR:S.far,FW:[f[0],f[1],f[2],-vdot(f,o)]}); this.parts(this.pS); },
  done(){ const gl=GLX.gl; gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); for (let i=1;i<4;i++) gl.disableVertexAttribArray(i); gl.bindBuffer(gl.ARRAY_BUFFER,GLX.quad); gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0); gl.clearColor(0,0,0,1); },
  quad(P,un){ const gl=GLX.gl; for (let i=1;i<4;i++) gl.disableVertexAttribArray(i); gl.bindBuffer(gl.ARRAY_BUFFER,GLX.quad); gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0); gl.useProgram(P.p); this.set(P,un); gl.drawArrays(gl.TRIANGLES,0,3); },
  lights(l){ const LP=new Float32Array(32), LD=new Float32Array(32), LC=new Float32Array(24); l.slice(0,8).forEach((q,i)=>{ LP.set([...q.p,1],i*4); const d=q.to?vnrm(vsub(q.to,q.p)):[0,0,-1]; LD.set([...d,q.k==='area'?-1:q.k==='spot'?q.c:-2],i*4); const k=q.w/(q.k==='area'?9.87:39.5); LC.set(q.c3.map(v=>v*k),i*3); }); return {LP,LD,LC}; },
  // cam : {o, VP, dep, DM?, camv, px} ; éclairage : {l:[...], amb, amg, expo}
  draw3D(cam,li,F,gam){ const gl=GLX.gl, L=this.lights(li.l); this.nf=(this.nf||0)+1; for (const i of [0,1]) if (GLX.scale>.6||!this.sm[i].m||(this.nf+i)%2) this.shadow(i,li.l[i].p);   // appareil lent : une ombre sur deux
    gl.bindFramebuffer(gl.FRAMEBUFFER,F.f); gl.viewport(0,0,F.w,F.h); gl.clearColor(0,0,0,0); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND);
    const un={VP:cam.VP,CAM:cam.o,tCol:this.tex('sk_col'),tNor:this.tex('sk_nor'),tOrm:this.tex('sk_orm'),tDep:this.tex(cam.dep),tMask:GLX.t('mask'),tS0:this.sm[0].t,tS1:this.sm[1].t,SM0:this.sm[0].m,SM1:this.sm[1].m,SI:[this.sm[0].far,this.sm[1].far,.0045,0],...L,AMB:li.amb,AMG:li.amg,EXPO:li.expo,CAMV:cam.camv?1:0,SHUTL:cam.shut||0,GAM:gam?1:0,DP:META[cam.dep].dp.concat(0,0).slice(0,4),DM:cam.VP,FADE:1,RIM:li.rim||0,PX:cam.px};
    gl.useProgram(this.pB.p); this.set(this.pB,un); this.parts(this.pB); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.useProgram(this.pH.p); this.set(this.pH,un); this.hair(this.pH); gl.depthMask(true);
    // yeux
    if (this.eye>0){ gl.blendFunc(gl.ONE,gl.ONE); gl.depthMask(false); gl.useProgram(this.pE.p); for (let i=1;i<4;i++) gl.disableVertexAttribArray(i); gl.bindBuffer(gl.ARRAY_BUFFER,this.eb); gl.vertexAttribPointer(0,1,gl.FLOAT,false,0,0); const m=cam.VP, hf=md(this.W.head,[0,-1,0]); for (const e0 of this.eyes){ const to=vnrm(vsub(cam.o,e0)), fa=clamp((vdot(hf,to)-.05)*2.2,0,1); if (fa<=0) continue; const e=vadd(e0,vmul(to,.022)), c=[0,1,2,3].map(r=>m[r]*e[0]+m[4+r]*e[1]+m[8+r]*e[2]+m[12+r]); if (c[3]<.05) continue; const R=Math.max(cam.camv?.06:.052,.02*c[3]); if (!this.seen(cam,e)) continue; this.set(this.pE,{C:c,S:[R*m2(m,0)/c[3],R*m2(m,1)/c[3]],K:[1*fa*this.eye*li.ek,.93*fa*this.eye*li.ek,.74*fa*this.eye*li.ek],CORE:.075}); gl.drawArrays(gl.TRIANGLE_STRIP,0,4); } gl.depthMask(true); }
    if (this.w2){ gl.bindFramebuffer(gl.READ_FRAMEBUFFER,F.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,F.r); gl.blitFramebuffer(0,0,F.w,F.h,0,0,F.w,F.h,gl.COLOR_BUFFER_BIT,gl.NEAREST); } gl.disable(gl.DEPTH_TEST); return F.t; },
  seen(cam,e){ if (cam.camv) return true; const d=vsub(e,cam.o); return !(e[0]<-2.12&&(cam.shut||0)>.35)&&this.clear(cam.o,e); },
  clear(o,e){ // ligne de vue par l'ouverture de la porte
    if (e[0]>-2.15) return true; const u=(-2.2-o[0])/(e[0]-o[0]), y=lerp(o[1],e[1],u), z=lerp(o[2],e[2],u); return y>.05&&y<.95&&z<2.04; },
  // dans la régie, par-dessus l'image « a »
  office(to,V,ASP,li){ if (!this.ok||!this.on) return; const gl=GLX.gl, [yw,pi,ro,tn]=V, cy=Math.cos(yw), sy=Math.sin(yw), cp=Math.cos(pi), sp=Math.sin(pi), cr=Math.cos(ro), sr=Math.sin(ro);
    // axes de la caméra dans le monde (même suite de rotations que le décor)
    const ax=(x,y,z)=>{ const a=cr*x-sr*y, b=sr*x+cr*y, y2=b*cp+z*sp, z2=-b*sp+z*cp; return [a*cy+z2*sy,-a*sy+z2*cy,y2]; }, r=ax(1,0,0), u=ax(0,1,0), f=ax(0,0,1), F=this.target(GLX.w,GLX.h), cam={o:EYE,VP:this.persp(EYE,r,u,f,ASP*tn,tn),dep:'d_bur',shut:G.shL,px:2*tn/GLX.h};
    const t=this.draw3D(cam,li,F,false), fb=GLX.fb[to]; gl.bindFramebuffer(gl.FRAMEBUFFER,fb.f); gl.viewport(0,0,fb.w,fb.h); gl.enable(gl.BLEND);
    gl.blendFunc(gl.DST_COLOR,gl.ZERO); this.quad(this.pD,{tDep:this.tex('d_bur'),tS0:this.sm[0].t,tS1:this.sm[1].t,V,ASP,DP:META.d_bur.dp.concat(0,0).slice(0,4),SI:[this.sm[0].far,this.sm[1].far,0,0],SM0:this.sm[0].m,SM1:this.sm[1].m,CAM:EYE,K0:li.k0,K1:li.k1,BL:[this.W.hips[3],this.W.hips[7],.55*li.sh,0]});
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA); this.quad(this.pC,{t0:t}); this.done(); },
  // sur une caméra : image RVBA séparée, mélangée par le shader des caméras
  camera(n,li){ if (!this.ok||!this.on) return null; const q=META['d_c'+n].cam, o=[q[3],q[7],q[11]], r=[q[0],q[4],q[8]], u=[q[1],q[5],q[9]], f=[-q[2],-q[6],-q[10]], w=Math.min(1280,Math.max(480,GLX.w)), F=this.target(w,Math.round(w*9/16)), t=this.draw3D({o,VP:this.persp(o,r,u,f,.9,.9*9/16),dep:'d_c'+n,camv:1,px:2*.9*9/16/F.h},li,F,true); this.done(); return t; },
});
const m2=(m,r)=>Math.hypot(m[r],m[4+r],m[8+r]);
