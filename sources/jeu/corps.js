/* =====================================================================
   LES CORPS EN 3D — cinq personnages animés en direct
   Squelettes, pieds et mains placés par cinématique inverse, ressorts
   pour l'inertie, fourrure en rubans, ombres portées, miroir, écran télé,
   occultation par la profondeur du décor. Repère : x à droite, y au fond, z en haut.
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


/* ---- décompression (deflate) : le modèle est rangé serré dans la page ---- */
function inflate(src,n){ const out=new Uint8Array(n); let p=0, bit=0, val=0, o=0; const bits=k=>{ while (bit<k){ val|=src[p++]<<bit; bit+=8; } const r=val&((1<<k)-1); val>>>=k; bit-=k; return r; };
  const tree=len=>{ const c=new Uint16Array(16), s=new Uint16Array(len.length), of=new Uint16Array(16); for (const l of len) c[l]++; c[0]=0; for (let i=1;i<16;i++) of[i]=of[i-1]+c[i-1]; for (let i=0;i<len.length;i++) if (len[i]) s[of[len[i]]++]=i; return {c,s}; };
  const sym=t=>{ let code=0, first=0, idx=0; for (let l=1;l<16;l++){ if (!bit){ val=src[p++]; bit=8; } code|=val&1; val>>>=1; bit--; const c=t.c[l]; if (code-c<first) return t.s[idx+code-first]; idx+=c; first+=c; first<<=1; code<<=1; } return -1; };
  const LB=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258], LX=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0], DB=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577], DX=[0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13], CO=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];
  for (let last=0;!last;){ last=bits(1); const ty=bits(2); if (ty===0){ val=0; bit=0; let l=src[p]|src[p+1]<<8; p+=4; while (l--) out[o++]=src[p++]; continue; } let lt, dt;
    if (ty===1){ const l=new Uint8Array(288).fill(8); l.fill(9,144,256); l.fill(7,256,280); lt=tree(l); dt=tree(new Uint8Array(30).fill(5)); }
    else { const nl=bits(5)+257, nd=bits(5)+1, nc=bits(4)+4, cl=new Uint8Array(19); for (let i=0;i<nc;i++) cl[CO[i]]=bits(3); const ct=tree(cl), L=new Uint8Array(nl+nd); for (let i=0;i<nl+nd;){ const s=sym(ct); if (s<16) L[i++]=s; else { const pr=s===16?L[i-1]:0; let r=s===16?3+bits(2):s===17?3+bits(3):11+bits(7); while (r--) L[i++]=pr; } } lt=tree(L.subarray(0,nl)); dt=tree(L.subarray(nl)); }
    for (;;){ const s=sym(lt); if (s<256){ out[o++]=s; continue; } if (s===256) break; let l=LB[s-257]+bits(LX[s-257]); const d=sym(dt), q=DB[d]+bits(DX[d]); while (l--){ out[o]=out[o-q]; o++; } } }
  return out; }

const TOUS=[];
class Corps{
  constructor(id,C){ this.id=id; this.C=Object.assign({hx:.075,hz:-.03,L1:.60,L2:.555,AH:.078,ff:.15,fb:.03,U:.42,F:.47,eyeO:[0,-.04,.08],nk:.38,lat:.10,sc:1,fingers:true,eyes:[]},C); this.ok=false; this.on=false; this.scene=''; this.view=''; this.w={}; this.W={}; this.clock=Math.random()*20; TOUS.push(this); }
  /* ---- données ---- */
  load(){ if (this.rig) return true; const g=A.geo&&A.geo[this.id]; if (!g) return false; this.rig=g.rig; const Z=inflate(b64bytes(g.z),g.n), P=g.rig.parts, nv=g.nv, ni=g.ni; let at=0; const plane=n=>{ const lo=at, hi=at+n; at+=2*n; return i=>Z[lo+i]|Z[hi+i]<<8; }, zz=v=>(v>>>1)^-(v&1);
    // sommets : écarts successifs, octets de poids faible puis fort
    const vb=new Int16Array(nv*6), uv=new Uint16Array(vb.buffer), mul=[4,4,4,1,8,8]; for (let c=0;c<6;c++){ const f=plane(nv); let a=0; for (let i=0;i<nv;i++){ a+=zz(f(i)); if (c<4) vb[i*6+c]=a*mul[c]; else uv[i*6+c]=a*mul[c]; } } this.vb=vb;
    const ix=new Uint32Array(ni), f=plane(ni); for (const k in P){ const [v0,,i0,n]=P[k]; let hw=0; for (let i=0;i<n;i++){ const c=f(i0+i), v=hw-c; if (!c) hw++; ix[i0+i]=v0+v; } } this.ix=ix;
    if (g.nf){ const q=new Int16Array(g.nf*4), o=new Int8Array(g.nf*4); for (let c=0;c<4;c++){ const h=plane(g.nf); for (let i=0;i<g.nf;i++) q[i*4+c]=h(i)<<16>>16; } for (let c=0;c<3;c++) for (let i=0;i<g.nf;i++) o[i*4+c]=Z[at++]<<24>>24; for (let i=0;i<g.nf;i++) o[i*4+3]=(i*79)%127; this.fq=q; this.fo=o; }
    if (g.nh){ // cheveux : rubans qui font face à la caméra
      const K=g.K, n=g.nh, h=new Int16Array(n*K*3), S=1/16000, V=[], I=[]; for (let c=0;c<3;c++){ const w=plane(n*K); let a=0; for (let i=0;i<n*K;i++){ a+=zz(w(i)); h[i*3+c]=a; } }
      for (let s=0;s<n;s++){ const b=s*K*3, r=[h[b]*S,h[b+1]*S,h[b+2]*S]; if (this.C.noFront&&r[1]<-.012-.03*(s%7)/7) continue; const b0=V.length/12; for (let k=0;k<K;k++){ const o=[h[b+k*3]*S-r[0],h[b+k*3+1]*S-r[1],h[b+k*3+2]*S-r[2]], q=Math.max(0,k-1)*3, e=Math.min(K-1,k+1)*3, tg=[h[b+e]-h[b+q],h[b+e+1]-h[b+q+1],h[b+e+2]-h[b+q+2]], c=s*.618%1; for (const sd of [-1,1]) V.push(...r,...o,...vnrm(tg),sd,k/(K-1),c); if (k<K-1){ const a=b0+k*2; I.push(a,a+1,a+2,a+1,a+3,a+2); } } } this.hv=new Float32Array(V); this.hi=new Uint32Array(I); }
    if (g.rig.scr){ this.sv=new Float32Array(g.rig.scr.v.flat()); this.si=new Uint16Array(g.rig.scr.i); }
    A.geo[this.id]=null; const J=this.rig.joints; this.order=[]; const add=k=>{ if (this.order.includes(k)) return; if (J[k][0]) add(J[k][0]); this.order.push(k); }; Object.keys(J).forEach(add); this.reset(); return true; }
  init(){ this.ok=false; if (!this.load()) return; const gl=G3.gl, buf=(t,d)=>{ const b=gl.createBuffer(); gl.bindBuffer(t,b); gl.bufferData(t,d,gl.STATIC_DRAW); return b; }; this.bv=buf(gl.ARRAY_BUFFER,this.vb); this.bi=buf(gl.ELEMENT_ARRAY_BUFFER,this.ix); if (this.hv){ this.bh=buf(gl.ARRAY_BUFFER,this.hv); this.bhi=buf(gl.ELEMENT_ARRAY_BUFFER,this.hi); } if (this.fq){ this.bfq=buf(gl.ARRAY_BUFFER,this.fq); this.bfo=buf(gl.ARRAY_BUFFER,this.fo); } if (this.sv){ this.bsv=buf(gl.ARRAY_BUFFER,this.sv); this.bsi=buf(gl.ELEMENT_ARRAY_BUFFER,this.si); } this.ok=true; }
  /* ---- état du corps ---- */
  reset(){ this.R={x:0,y:0,z:0,h:0}; this.s={ hz:new Spr(this.C.hz0||1.12,8), hx:new Spr(0,7), hr:new Spr3([0,0,0],7), ch:new Spr3([0,0,0],7), nk:new Spr3([0,0,0],8), jaw:new Spr(4,16,.8), yaw:new Spr(0,9,.9), pit:new Spr(0,9,.9), rol:new Spr(0,6,.8), HL:new Spr3([-.3,-.05,.55],8), HR:new Spr3([.3,-.05,.55],8), cL:new Spr(16,12), cR:new Spr(16,12), fx:new Spr3([0,0,0],11,.35), hair:new Spr3([0,0,0],6,.4), str:new Spr(1,7,.8), sgx:new Spr(0,7), sgy:new Spr(0,7), pen:new Spr3([0,0,0],9,.12) };
    this.H={L:{fd:[0,-.2,-1],pn:[.3,-1,0],pole:[-.6,.9,-.2]},R:{fd:[0,-.2,-1],pn:[-.3,-1,0],pole:[.6,.9,-.2]}}; this.F={L:null,R:null}; this.sackM=null; this.sackK=0; this.bones=[]; this.eye=1; this.look=1; this.hm=null; this.hw=9; this.ny=null; this.drop=null; this.lastHead=null; this.jit=null; this.tgt=null; this.walk=null; this.gait=null; this.KM={L:{},R:{}}; this.first=true; }
  root(){ const R=this.R, k=1/this.C.sc; return mrot(0,0,R.h,[R.x*k,R.y*k,(R.z||0)*k]); }
  /* deux os articulés vers un point : D droite épaule->main, coude ou genou du côté de « pole » */
  ik(p,t,pole,a,b,leg,mem,st){ let D=vsub(t,p), d=vlen(D); D=vmul(D,1/(d||1)); { const m=a+b-.002, q=.035, k=m-q; if (d>k) d=k+q*(1-Math.exp(-(d-k)/q)); d=Math.max(d,Math.abs(a-b)+.02); } let P=vsub(pole,vmul(D,vdot(pole,D))); P=vnrm(P); if (mem){ if (mem.P){ const q=vnrm(vsub(mem.P,vmul(D,vdot(mem.P,D)))), an=Math.acos(clamp(vdot(q,P),-1,1)); if (an>st) P=vnrm(vadd(vmul(q,Math.sin(an-st)),vmul(an>3.0?vx(D,q):P,Math.sin(st)))); } mem.P=P; } const c=clamp((a*a+d*d-b*b)/(2*a*d),-1,1), s=Math.sqrt(1-c*c), d1=vadd(vmul(D,c),vmul(P,s)), k=vadd(p,vmul(d1,a)), e=vadd(p,vmul(D,d)), d2=vnrm(vsub(e,k)), X=vnrm(leg?vx(P,D):vx(D,P)); const f=(dir,o)=>{ const Z=vmul(dir,-1); return maxes(X,vx(Z,X),Z,o); }; return [f(d1,p),f(d2,k),e]; }
  solve(dt){ // pose -> matrices
    const C=this.C, K=1/C.sc, J=this.rig.joints, W=this.w, s=this.s, r=this.root(), L=(k,M)=>W[k]=M, loc=(k)=>J[k][1], t=this.clock, br=Math.sin(t*1.9), R3=(v,x=0,y=0,z=0)=>mrot((v[0]+x)*DG,(v[1]+y)*DG,(v[2]+z)*DG);
    L('root',r); { let H=mm(r,mrot(s.hr.v[0]*DG,s.hr.v[1]*DG,s.hr.v[2]*DG,[s.hx.v,0,s.hz.v])), dr=0; for (const sd of ['L','R']){ const F=this.F[sd]; if (!F) continue; const p=mp(H,[sd==='L'?-C.hx:C.hx,0,C.hz]), dx=Math.hypot(p[0]-F.p[0]*K,p[1]-F.p[1]*K), mx=Math.sqrt(Math.max(.05,Math.pow((C.L1+C.L2)*.966,2)-dx*dx))+F.p[2]*K+C.AH+(F.a>0?(C.ff-.02)*Math.sin(F.a):0); dr=Math.max(dr,p[2]-mx); } this.drop=this.first||this.drop==null?dr:Math.max(dr,ease(this.drop,dr,9,dt)); H[11]-=this.drop; L('hips',H); } L('chest',mm(mm(W.hips,loc('chest')),R3(s.ch.v,br*1.1+wob(t,1)*.8,wob(t*.7,4)*1.2,wob(t*.6,7)*1.2)));
    // la tête cherche le joueur : le cou prend un tiers, la tête le reste, sans limite humaine
    const eye=vmul(this.tgt||EYE,K), NB=mm(W.chest,loc('neck')), dirL=(M,o)=>mtd(M,vnrm(vsub(eye,o)));
    const nd=dirL(NB,mp(NB,[0,0,.3])), nh=Math.hypot(nd[0],nd[1]), nt=clamp(Math.atan2(nd[0],-nd[1]),-1.3,1.3)*C.nk*nh*nh*this.look; this.ny=this.first||this.ny==null?nt:ease(this.ny,nt,7,dt); L('neck',mm(NB,R3(s.nk.v,wob(t*.9,3)*1.5,0,this.ny/DG)));
    // tête : toujours droite vers l'œil du joueur, même quand le corps tourne le dos
    let NP=W.neck; if (C.segs){ const st=s.str.v, rx=s.sgx.v*DG, ry=s.sgy.v*DG; for (let i=0;i<C.segs;i++){ const q=loc('nk'+i).slice(); q[11]*=st; NP=mm(NP,mm(q,mrot(rx,ry,0))); const D=NP.slice(); D[2]*=st; D[6]*=st; D[10]*=st; L('nk'+i,D); } } const hl=loc('head').slice(); if (C.segs) hl[11]*=s.str.v; const HB=mm(NP,hl), hp=[HB[3],HB[7],HB[11]], Y=vmul(vnrm(vsub(eye,mp(HB,C.eyeO))),-1), X=vnrm(vx(Y,[0,0,1])), TT=maxes(X,Y,vx(X,Y),hp), BB=mm(HB,mrot(this.bp==null?-.3:this.bp,this.br||0,this.by||0)), tm=mblend(BB,TT,this.look); this.hm=this.first||!this.hm?tm:mblend(this.hm,tm,1-Math.exp(-dt*(this.hw||9))); this.hm[3]=hp[0]; this.hm[7]=hp[1]; this.hm[11]=hp[2];
    s.yaw.t=this.jit?this.jit[0]:0; s.pit.t=this.jit?this.jit[1]:0; if (this.first){ s.yaw.set(0); s.pit.set(0); } else { s.yaw.step(dt); s.pit.step(dt); } L('head',mm(this.hm,mm(mrot(0,0,s.yaw.v+wob(t*.8,9)*.02),mrot(s.pit.v+wob(t*1.1,2)*.015,0,0)))); W.head=mm(W.head,mrot(0,s.rol.v*DG,0));
    if (J.jaw) L('jaw',mm(mm(W.head,loc('jaw')),mrot((s.jaw.v+Math.max(0,br)*1.5)*DG,0,0))); if (J.hat) L('hat',mm(W.head,loc('hat')));
    if (J.eyeR){ const ez=this.ez||[0,0]; for (const k of ['eyeR','eyeL']) if (k==='eyeL'&&C.pend) L(k,mm(W.head,mm(loc(k),mrot(s.pen.v[0]*DG,s.pen.v[1]*DG,0)))); else L(k,mm(W.head,mm(loc(k),mrot(ez[1]*DG,0,ez[0]*DG)))); }
    for (const sd of ['L','R']){ const sx=sd==='L'?-1:1, H=this.H[sd], T=mp(r,s['H'+sd].v), sp=mp(W.chest,[J['sh'+sd][1][3],J['sh'+sd][1][7],J['sh'+sd][1][11]]), [a,b,e]=this.ik(sp,T,md(r,H.pl=H.pl&&!this.first?vmix(H.pl,H.pole,1-Math.exp(-dt*(H.k||10)*.8)):H.pole.slice()),C.U,C.F,false,H,this.first?9:dt*8); L('sh'+sd,a); L('el'+sd,b);
      let Z=vnrm(vmul(md(r,H.fd),-1)), Y=vmul(md(r,H.pn),-1); Y=vnrm(vsub(Y,vmul(Z,vdot(Y,Z)))); H.m=H.m?mblend(H.m,maxes(vx(Y,Z),Y,Z,e),1-Math.exp(-dt*(H.k||10))):maxes(vx(Y,Z),Y,Z,e); H.m[3]=e[0]; H.m[7]=e[1]; H.m[11]=e[2]; L('ha'+sd,H.m);
      const c=s['c'+sd].v; if (C.fingers) for (let i=0;i<5;i++) for (let j=0;j<3;j++){ const k=`f${sd}${i}${j}`, cu=c*(1+.12*i)*(j?1:.7)+wob(t*1.4+i*.9,i*2+j)*3+(H.tap?Math.max(0,Math.sin(t*9-i*1.1))*-16*(j===0):0)+(H.spread&&j===0?-4:0); L(k,mm(W[J[k][0]],mm(loc(k),mrot(-cu*DG,H.spread&&i<4?(i-1.5)*H.spread*DG:0,0)))); }
      // jambes
      const hp_=mp(W.hips,[sx*C.hx,0,C.hz]), F=this.F[sd]||{p:vmul(mp(r,[sx*C.hx*1.6,0,0]),C.sc),h:this.R.h+sx*.12,a:0}; const fh=F.h, fa=F.a||0, AH=C.AH, tf=C.ff, tb=C.fb; const fm=mm(mrot(0,0,fh,[F.p[0]*K,F.p[1]*K,F.p[2]*K]),mm(mrot(0,0,0,[0,fa>0?-tf:tb,.0]),mm(mrot(fa,0,0),mrot(0,0,0,[0,fa>0?tf:-tb,AH])))); const an=[fm[3],fm[7],fm[11]], [c1,c2,c3]=this.ik(hp_,an,md(mrot(0,0,this.R.h+clamp(Math.atan2(Math.sin(fh-this.R.h),Math.cos(fh-this.R.h)),-.9,.9)*.5),[sx*.18,-1,.1]),C.L1,C.L2,true,this.KM[sd],this.first?9:dt*(this.scene==='attack'||this.scene==='attaque'?22:9)); L('hp'+sd,c1); L('kn'+sd,c2); fm[3]=c3[0]; fm[7]=c3[1]; fm[11]=c3[2]; L('an'+sd,fm); }
    if (this.extra) this.extra(W,loc,r);
    // inertie du chapeau et des cheveux
    const hd=[W.head[3],W.head[7],W.head[11]]; if (this.lastHead&&dt>0){ const v=vmul(vsub(hd,this.lastHead),1/dt), a=mtd(W.hat||W.head,v); this.s.fx.to([clamp(-a[0]*.05,-.10,.10),clamp(-a[1]*.05,-.10,.10),clamp(-a[2]*.06,-.10,.10)]); this.s.hair.to([clamp(-v[0]*.10,-.14,.14),clamp(-v[1]*.10,-.14,.14),clamp(-v[2]*.05,-.05,.05)]); } if (this.lastHead&&dt>0&&C.pend){ const v=vmul(vsub(hd,this.lastHead),1/dt), a=mtd(W.head,v); s.pen.to([clamp(a[1]*14,-40,40),clamp(-a[0]*14,-40,40),0]); s.pen.step(dt); } this.lastHead=hd; this.s.fx.step(dt); this.s.hair.step(dt);
    if (this.extra2) this.extra2(W);
    this.fin(W); this.first=false; }
  // passage à l'échelle du monde et position des yeux
  fin(W){ const c=this.C.sc; if (c===1) this.W=W; else for (const k in W){ const o=this.W[k]||(this.W[k]=new Array(12)), w=W[k]; for (let i=0;i<12;i++) o[i]=w[i]*c; } this.eyes=this.C.eyes.map(e=>({p:mp(this.W[e.j],e.p),d:md(this.W[e.j],e.d||[0,-1,0]),r:e.r,c:e.c,k:e.k==null?1:e.k,co:e.co||.075})); }
  step(dt){ const s=this.s; for (const k of ['hz','hx','hr','ch','nk','jaw','rol','HL','HR','cL','cR','str','sgx','sgy']) s[k].step(dt); this.clock+=dt; for (const b of this.bones) b.k=Math.min(1,b.k+dt*(b.v||5)); this.solve(dt); }
  snap(){ this.KM={L:{},R:{}}; const s=this.s; for (const k of ['hz','hx','jaw','rol','cL','cR','str','sgx','sgy']) s[k].set(s[k].t); for (const k of ['hr','ch','nk','HL','HR']) s[k].set(s[k].a.map(q=>q.t)); this.first=true; this.hm=null; this.H.L.m=this.H.R.m=this.H.L.P=this.H.R.P=this.H.L.pl=this.H.R.pl=null; this.lastHead=null; }
  /* ---- marche : chaque pied reste planté pendant que le corps avance ---- */
  path(P){ const pts=[], q=(a,b,c,d,t)=>.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t); for (let i=0;i<P.length-1;i++){ const a=P[Math.max(0,i-1)], b=P[i], c=P[i+1], d=P[Math.min(P.length-1,i+2)]; for (let k=0;k<16;k++) pts.push([q(a[0],b[0],c[0],d[0],k/16),q(a[1],b[1],c[1],d[1],k/16)]); } pts.push(P[P.length-1]); const L=[0]; for (let i=1;i<pts.length;i++) L.push(L[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1])); const len=L[L.length-1];
    return {len,at:s=>{ if (s>=len){ const n=pts.length-1, dx=pts[n][0]-pts[n-1][0], dy=pts[n][1]-pts[n-1][1], l=Math.hypot(dx,dy)||1, e=s-len; return [pts[n][0]+dx/l*e,pts[n][1]+dy/l*e,Math.atan2(dx,-dy)]; } let i=1; while (i<L.length-1&&L[i]<s) i++; const u=clamp((s-L[i-1])/((L[i]-L[i-1])||1),0,1), a=pts[i-1], b=pts[i]; return [lerp(a[0],b[0],u),lerp(a[1],b[1],u),Math.atan2(b[0]-a[0],-(b[1]-a[1]))]; }}; }
  startWalk(P,o){ const w=this.walk=Object.assign({P:this.path(P),n:6,dur:.48,t:0,lift:.12,drag:.045,first:'L',end:null,heavy:.6},o); w.h=w.P.len/w.n; const hd=w.P.at(0)[2]; for (const sd of ['L','R']) if (!this.F[sd]) this.F[sd]={p:vadd(w.P.at(0).slice(0,2).concat(this.gz(...w.P.at(0))),md(mrot(0,0,hd),[(sd==='L'?-1:1)*this.C.hx*1.6,0,0])),h:hd,a:0}; w.k=-1; w.total=typeof w.dur==='number'?w.dur*(w.n+1):w.dur.reduce((a,b)=>a+b,0); this.stepDone=0; }
  doWalk(dt){ const w=this.walk; if (!w) return false; w.t+=dt; const D=i=>typeof w.dur==='number'?w.dur:w.dur[Math.min(i,w.dur.length-1)]; let k=0, t0=0; while (k<=w.n&&w.t>=t0+D(k)) t0+=D(k++); if (k>w.n){ this.land(w.k); this.walk=null; const e=w.end; if (e){ this.R.x=e[0]; this.R.y=e[1]; this.R.h=e[2]; } this.s.hx.t=0; return false; }
    const u=(w.t-t0)/D(k), sd=(k%2===0)===(w.first==='L')?'L':'R', sx=sd==='L'?-1:1; if (k!==w.k){ this.land(w.k); w.k=k; w.sd=sd; const F=this.F[sd]; w.a={p:F.p.slice(),h:F.h}; let b; if (k===w.n&&w.end) b=[w.end[0],w.end[1],w.end[2]]; else { const sp=Math.min(w.P.len,(k+1)*w.h+(k<w.n-1?w.h*.42:0)); b=w.P.at(sp); if (k===w.n-1&&w.end) b=[w.end[0],w.end[1],lerp(b[2],w.end[2],.9)]; } const o=md(mrot(0,0,b[2]),[sx*(k>=w.n-1?this.C.hx*2:this.C.hx*1.35),k>=w.n-1?(sx<0?-.05:.05):0,0]); w.b={p:[b[0]+o[0],b[1]+o[1],this.gz(b[0]+o[0],b[1]+o[1])],h:b[2]+sx*.10}; }
    const se=lerp(u,sst(0,1,u),w.heavy), s=Math.min(w.P.len,(k+se)*w.h); if (k<w.n||!w.end){ const q=w.P.at(s); this.R.x=q[0]; this.R.y=q[1]; let h=q[2]; if (w.end&&k===w.n-1){ const e=w.end[2]; h=lerp(h,e,sst(0,1,u)*.7); } const dh=Math.atan2(Math.sin(h-this.R.h),Math.cos(h-this.R.h)); const lim=(w.turn||3.4)*dt; this.R.h+=clamp(dh*(1-Math.exp(-dt*7)),-lim,lim); } else { const f=Math.max(1-Math.exp(-dt*9)*1,dt/Math.max(dt,D(k)-(w.t-t0)+dt)); this.R.x=lerp(this.R.x,w.end[0],f); this.R.y=lerp(this.R.y,w.end[1],f); this.R.h+=Math.atan2(Math.sin(w.end[2]-this.R.h),Math.cos(w.end[2]-this.R.h))*f; }
    // pied en l'air : le gauche traîne
    const v=clamp((u-.10)/.80,0,1), m=sm5(v), lift=sd==='L'?w.drag:w.lift, F=this.F[sd]; F.p=[lerp(w.a.p[0],w.b.p[0],m),lerp(w.a.p[1],w.b.p[1],m),lerp(w.a.p[2],w.b.p[2],clamp(m*1.6,0,1))+(lift+Math.abs(w.a.p[2]-w.b.p[2])*.35)*Math.pow(Math.sin(Math.PI*v),.85)]; F.h=w.a.h+Math.atan2(Math.sin(w.b.h-w.a.h),Math.cos(w.b.h-w.a.h))*m; F.a=v<.45?.55*Math.sin(Math.PI*clamp(v/.45,0,1)):-.26*Math.sin(Math.PI*clamp((v-.45)/.55,0,1));
    const S=this.s, gain=w.sway==null?1:w.sway; S.hx.t=-sx*.045*Math.sin(Math.PI*u)*gain; this.R.z=ease(this.R.z||0,this.gz(this.R.x,this.R.y),6,dt); this.gait={u,sx,g:gain}; return true; }
  land(k){ if (k<0||!this.walk) return; const w=this.walk, F=this.F[w.sd]; F.p=w.b.p.slice(); F.h=w.b.h; F.a=0; this.s.hz.d-=.35*(w.weight==null?1:w.weight); if (w.onStep) w.onStep(w.sd,k); }
  gz(){ return 0; }                                    // hauteur du sol
  /* ---- réglages de pose, en degrés ---- */
  pose(o){ const s=this.s, g=this.gait&&this.walk?this.gait:{u:0,sx:1,g:0}, sw=Math.sin(Math.PI*g.u)*g.g; for (const k in o){ const v=o[k]; if (k==='hips') s.hr.to([v[0]+sw*2,v[1]-g.sx*sw*3.5,v[2]+g.sx*Math.cos(Math.PI*g.u)*7*g.g]); else if (k==='chest') s.ch.to([v[0]+sw*2,v[1]+g.sx*sw*4,v[2]-g.sx*Math.cos(Math.PI*g.u)*9*g.g]); else if (k==='neck') s.nk.to(v); else if (k==='hz'||k==='jaw'||k==='rol') s[k].t=v; else if (k==='cL'||k==='cR') s[k].t=v; else if (k==='HL'||k==='HR'){ const sd=k[1], H=this.H[sd]; s[k].to(v[0]); if (v[1]) H.fd=v[1]; if (v[2]) H.pn=v[2]; if (v[3]) H.pole=v[3]; } else this[k]=v; } }
  toRoot(p){ const r=this.root(); return mtd(r,vsub(vmul(p,1/this.C.sc),[r[3],r[7],r[11]])); }
  swing(sd,amp=.16){ const g=this.gait&&this.walk?this.gait:{u:0,sx:1,g:0}, sx=sd==='L'?-1:1; return -sx*g.sx*Math.cos(Math.PI*g.u)*amp*g.g; }
  once(k){ if (this.fl[k]) return false; return this.fl[k]=true; }
  snd(k,v,az,o){ if (AU.play) AU.play(k,Object.assign({v,az,bus:'scare'},o)); }
  stop(){ this.on=false; this.scene=''; this.view=''; this.walk=null; }
  direct(dt){ if (!this.on||!this.rig) return; this.q+=dt; const f=this[this.scene+'_']; if (f) f.call(this,this.q,dt); this.step(dt); }
}

/* ---- shaders ---- */
const LUMI=`
#define NL 8
uniform vec4 LP[NL];uniform vec4 LD[NL];uniform vec3 LC[NL];uniform mat4 SM0,SM1;uniform vec4 SI;uniform vec3 CAM,AMB,AMG;uniform sampler2D tS0,tS1;
float up(vec4 c){return dot(c,vec4(1.,1./255.,1./65025.,1./16581375.));}
float con(vec4 q,vec3 l){return q.w<-1.5?1.:q.w<-.5?max(-dot(l,q.xyz),0.):smoothstep(q.w,q.w+.3,-dot(l,q.xyz));}
`;
const VS3=`precision highp float;uniform mat4 VP;uniform vec4 M0,M1,M2;uniform vec3 FX;varying vec3 wp;varying vec2 uv;
vec3 xf(vec3 p){vec4 h=vec4(p,1.);return vec3(dot(M0,h),dot(M1,h),dot(M2,h));}
vec3 xr(vec3 p){return vec3(dot(M0.xyz,p),dot(M1.xyz,p),dot(M2.xyz,p));}
`;
const BODYV=`attribute vec4 p;attribute vec2 q;uniform vec4 N0,N1,N2;uniform vec4 SP;varying float vw;
void main(){vec3 l=p.xyz;if(SP.x>.5){float r=length(l.xy);float k=smoothstep(.10,.42,r);l.z+=k*k*(dot(l.xy/.42,FX.xy)+FX.z);}
  if(SP.z>0.){float w=p.w;l+=vec3(sin(w*5.5-SP.w)*w*w*SP.z,0.,(cos(w*4.1-SP.w*.7)*.5+.2)*w*w*SP.z);}
  wp=xf(l);vw=0.;if(SP.y>.5){vec4 h=vec4(l,1.);wp=mix(wp,vec3(dot(N0,h),dot(N1,h),dot(N2,h)),p.w);vw=p.w;}uv=q;gl_Position=VP*vec4(wp,1.);}`;
const HAIRV=`attribute vec3 p;attribute vec3 q;attribute vec3 o;attribute vec3 g;uniform vec3 CAM;uniform float PX;uniform vec4 HP;uniform vec2 HW;varying vec3 tg;varying vec4 hc;
void main(){float t=g.y;vec3 r=xf(p),w=xr(q);float L=length(q)*HW.y;vec3 bk=vec3(M0.y,M1.y,M2.y),sd=vec3(M0.x,M1.x,M2.x)*sign(p.x);float k=HP.x*smoothstep(HP.w,HP.w+.5,t);w=mix(w,vec3(0.,0.,-L*.92)+bk*L*HP.y+sd*L*HP.z,k);w+=FX*t*t;vec3 c=r+w;vec3 T=normalize(vec3(w.xy*.6,w.z-.02));vec3 V=CAM-c;float d=length(V);vec3 S=normalize(cross(T,V));float hw=mix(HW.x,HW.x*.4,t);float mn=PX*d*.55;hc=vec4(g.z,clamp(hw/mn,.25,1.),g.x,HW.x);wp=c+S*g.x*max(hw,mn);tg=T;uv=vec2(t);gl_Position=VP*vec4(wp,1.);}`;
// fourrure : chaque ruban porte plusieurs poils ; lumière calculée au sommet pour rester légère
const FURV=`precision highp float;attribute vec2 p;attribute vec4 q;attribute vec4 o;uniform mat4 VP;uniform vec4 M0,M1,M2,FC;uniform vec3 FX;uniform float PX;uniform vec3 FP[4];uniform vec4 FW;varying vec3 wp;varying vec3 fc;varying vec4 fu;`+LUMI+`
vec3 xr(vec3 v){return vec3(dot(M0.xyz,v),dot(M1.xyz,v),dot(M2.xyz,v));}
float sh1(sampler2D t,mat4 m,vec3 w,float rg){vec4 h=m*vec4(w,1.);vec3 s=h.xyz/h.w*.5+.5;if(h.w<=0.||s.x<0.||s.x>1.||s.y<0.||s.y>1.)return 1.;return step(h.w/rg-.006,up(texture2D(t,s.xy)));}
void main(){float t=p.y,rn=o.w;vec4 h=vec4(q.xyz,1.);vec3 r=vec3(dot(M0,h),dot(M1,h),dot(M2,h)),d=xr(o.xyz)*.064;float L=length(d)*FW.y*(.8+.45*rn);d=normalize(d);vec3 n=normalize(xr(normalize((q.xyz-FC.xyz)*vec3(1.,1.,FC.w))));vec3 dt=normalize(d+vec3(0.,0.,-.42*t)+FX*t+n*.18);vec3 c=r+dt*L*t;vec3 V=CAM-c;float ds=length(V);V/=ds;vec3 S=cross(dt,V);S=normalize(S+vec3(1e-4));float hw=max(FW.x*(FW.w>.5?1.:1.-.5*t),PX*ds*.7);wp=c+S*p.x*hw;
  vec3 nn=normalize(n+dt*.25);float s0=sh1(tS0,SM0,r+n*.03,SI.x),s1=sh1(tS1,SM1,r+n*.03,SI.y),tv=dot(dt,V);vec3 dif=vec3(0.),sp=vec3(0.);
  for(int i=0;i<NL;i++){vec3 l=LP[i].xyz-c;float d2=dot(l,l);l/=sqrt(d2);float f=con(LD[i],l)*(i==0?s0:i==1?s1:1.);vec3 E=LC[i]*(f/(d2+.03));float tl=dot(dt,l),sl=sqrt(max(0.,1.-tl*tl)),nl=clamp((dot(nn,l)+.30)/1.30,0.,1.);dif+=E*nl*(.45+.65*sl);sp+=E*nl*pow(max(0.,sl*sqrt(max(0.,1.-tv*tv))-tl*tv),14.);}
  float kd=step(.5,q.w),st=clamp(fract(q.w*2.)*1.02,0.,1.);vec3 al=mix(mix(FP[0],FP[1],rn),mix(FP[2],FP[3],rn),kd);al=mix(al,vec3(.016,.0028,.0022),st*.95);float ao=mix(.28,1.12,t);
  fc=al*(dif+mix(AMG,AMB,nn.z*.5+.5))*ao+sp*FW.z*ao*(.4+st*.8);fu=vec4(p.x,t,rn,dot(n,V));gl_Position=VP*vec4(wp,1.);}`;
const FSH=`#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec3 wp;
uniform sampler2D tDep,tMask;uniform float EXPO,CAMV,GAM,FADE;uniform vec4 DP,SHUT,WIN;uniform vec2 WIY;uniform mat4 DM;uniform vec3 CAMF;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec3 tone(vec3 x){x=max(x,0.);return pow(clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.),vec3(1./2.2));}
vec3 fin(vec3 c){return GAM>.5?pow(clamp(c,0.,1.),vec3(1./2.2)):tone(c);}
// le décor cache-t-il ce point ? WIN : ouverture dans un plan y (grille, miroir)
void hide(){
  float r=length(wp-CAMF),lim=r;
  if(WIY.x>-90.&&wp.y>WIY.x){float k=(WIY.x-CAMF.y)/(wp.y-CAMF.y);vec3 q=CAMF+(wp-CAMF)*k;if(q.x<WIN.x||q.x>WIN.y||q.z<WIN.z||q.z>WIN.w)discard;if(SHUT.z>0.&&(WIN.w-q.z)/(WIN.w-WIN.z)<SHUT.z)discard;lim=length(q-CAMF)-WIY.y;}
  if(DP.x<=0.)return;
  if(CAMV<.5){ vec3 d=(wp-CAMF)/r;vec2 L=vec2(atan(d.x,d.y),asin(d.z))*57.29578;vec2 P=vec2((L.x+70.)/140.,(29.-L.y)/58.);
    if(P.x>0.&&P.x<1.&&P.y>0.&&P.y<1.){float z=exp2(texture2D(tDep,P).r*DP.x+DP.y);if(lim>z+DP.z)discard;
      float s=wp.x<-2.2?SHUT.x:wp.x>2.2?SHUT.y:0.;if(s>.001){float k=texture2D(tMask,P).r;if(k>.075&&(k-.08)/.92<s*1.04-.02)discard;}}
  } else { vec4 q=DM*vec4(wp,1.);vec2 P=q.xy/q.w*.5+.5;P.y=1.-P.y;float z=exp2(texture2D(tDep,P).r*DP.x+DP.y);if(lim>z+DP.z*3.)discard; }
}
`;
const FS3=LUMI+`
varying vec2 uv;uniform sampler2D tCol,tNor,tOrm;uniform vec4 M0,M1,M2;uniform float RIM,EMK;
float shad(sampler2D t,mat4 m,vec3 p,float range,float soft,float rnd){vec4 q=m*vec4(p,1.);vec3 s=q.xyz/q.w*.5+.5;if(q.w<=0.||s.x<0.||s.x>1.||s.y<0.||s.y>1.)return 1.;float z=q.w/range-.0035;float a=rnd*6.283,o=0.;vec2 d=vec2(cos(a),sin(a));for(int i=0;i<6;i++){float r=(float(i)+.5)/6.;o+=step(z,up(texture2D(t,s.xy+d*sqrt(r)*soft)));d=mat2(-.737,.676,-.676,-.737)*d;}return o/6.;}
#ifdef CORPS
uniform vec4 N0,N1,N2;uniform vec4 SP;varying float vw;
#else
varying vec3 tg;varying vec4 hc;uniform vec3 HC0,HC1;uniform vec2 HS;
#endif
void main(){
  hide();float rn=h1(gl_FragCoord.xy);vec3 V=normalize(CAM-wp);vec3 alb,n;float ao=1.,ro=.5,me=0.,al=1.;
#ifdef CORPS
  alb=pow(texture2D(tCol,uv).rgb,vec3(2.2));vec3 b=texture2D(tNor,uv).rgb*2.-1.;n=vec3(dot(M0.xyz,b),dot(M1.xyz,b),dot(M2.xyz,b));if(SP.y>.5)n=mix(n,vec3(dot(N0.xyz,b),dot(N1.xyz,b),dot(N2.xyz,b)),vw);n=normalize(n);vec3 orm=texture2D(tOrm,uv).rgb;ao=orm.r;ro=orm.g;me=orm.b;
  if(ro<.055){ gl_FragColor=vec4(fin(alb*EMK*EXPO),1.);return; } ro=clamp(ro,.12,1.);
#else
  float hx=hc.z*.5+.5,hi=floor(hx*3.),hf=abs(fract(hx*3.)-.5)*2.;alb=mix(HC0,HC1,fract(hc.x*7.+hi*.37))*mix(.45,1.,uv.x);n=normalize(V-tg*dot(V,tg));al=hc.y*(1.-.6*uv.x*uv.x);if(hc.w>.0015)al*=smoothstep(1.02,.45,hf);ao=mix(.45,1.,uv.x);ro=.42;
#endif
  float s0=shad(tS0,SM0,wp+n*.010,SI.x,SI.z,rn),s1=shad(tS1,SM1,wp+n*.010,SI.y,SI.z,rn+.37);
  vec3 dif=vec3(0.),spe=vec3(0.);vec3 f0=mix(vec3(.038),alb,me);float nv=clamp(dot(n,V),.02,1.),a=ro*ro,a2=a*a;
  for(int i=0;i<NL;i++){vec3 l=LP[i].xyz-wp;float d2=dot(l,l);l/=sqrt(d2);float sh=i==0?s0:i==1?s1:1.;vec3 E=LC[i]*(con(LD[i],l)*sh/(d2+.03));
#ifdef CORPS
    float nl=dot(n,l);dif+=E*clamp((nl+.12)/1.25,0.,1.)*mix(vec3(1.),vec3(1.12,.96,.88),clamp(1.-abs(nl)*3.,0.,1.));nl=max(nl,0.);vec3 h=normalize(l+V);float nh=max(dot(n,h),0.),D=a2/(3.1416*pow(nh*nh*(a2-1.)+1.,2.)),k=a*.5+.05,G=.25/((nl*(1.-k)+k)*(nv*(1.-k)+k));vec3 F=f0+(1.-f0)*pow(1.-max(dot(h,V),0.),5.);spe+=E*F*min(D*G,12.)*nl*3.1416;
#else
    float tl=dot(tg,l),tv=dot(tg,V),sl=sqrt(max(0.,1.-tl*tl));dif+=E*sl*.75;spe+=E*HS.x*pow(max(0.,sl*sqrt(max(0.,1.-tv*tv))-tl*tv),HS.y);
#endif
  }
  vec3 am=mix(AMG,AMB,n.z*.5+.5);vec3 c=alb*(1.-me)*(dif*mix(.55,1.,ao)+am*ao*ao)+spe*mix(.4,1.,ao)+am*f0*ao*2.2+RIM*AMB*pow(1.-nv,3.)*ao;
  c*=EXPO;al*=FADE;gl_FragColor=vec4(fin(c)*al,al);
}`;
const FSF=FSH.replace('varying vec3 wp;','varying vec3 wp;varying vec3 fc;varying vec4 fu;')+`uniform float A2C,PLU;
void main(){if(PLU>.5){float e=abs(fu.x),t=fu.y,w=sqrt(clamp(t*7.,0.,1.))*(1.-pow(max(0.,(t-.5)/.5),2.2));w*=1.-.42*step(.80,h1(vec2(floor(t*8.+fu.z*31.),sign(fu.x)*3.+floor(fu.z*97.))));float a=smoothstep(w,w-.20,e);if(a<(A2C>.5?.12:.5))discard;hide();float b=sin(t*95.-e*17.+fu.z*40.);vec3 c=fc*(.78+.22*b)*(.62+.38*smoothstep(.0,.55,t));c=mix(c,fc*2.1,smoothstep(.12,.03,e)*(1.-t));c*=EXPO;gl_FragColor=vec4(fin(c),A2C>.5?a:1.);return;}
  float x=(fu.x*.5+.5)*4.,id=floor(x),f=abs(fract(x)-.5)*2.,ln=.62+.38*h1(vec2(fu.z*31.7+id,id*3.1));float t=fu.y/ln;float a=smoothstep(1.,.55,f/max(.05,1.-t*.85))*step(t,1.);if(a<(A2C>.5?.12:.5))discard;hide();vec3 c=fc*(.72+.5*h1(vec2(id+fu.z*17.,2.7)))*EXPO;gl_FragColor=vec4(fin(c),A2C>.5?a:1.);}`;
// téléviseur d'Audimat
const TVV=`attribute vec3 p;attribute vec2 q;uniform mat4 VP;uniform vec4 M0,M1,M2;varying vec3 wp;varying vec2 uv;void main(){vec4 h=vec4(p,1.);wp=vec3(dot(M0,h),dot(M1,h),dot(M2,h));uv=vec2(q.x,1.-q.y);gl_Position=VP*vec4(wp,1.);}`;
const TVF=FSH+`varying vec2 uv;uniform sampler2D tA,tB;uniform vec4 TV;uniform vec3 TW;   // TV : cri, parole, parasites, temps ; TW : regard x,y, force
void main(){hide();vec2 u=uv;float T=TV.w,ln=floor(u.y*150.);u.x+=(h1(vec2(ln,floor(T*24.)))-.5)*TV.z*.16*step(.55,h1(vec2(floor(ln/9.),floor(T*13.))))+sin(u.y*42.+T*9.)*.0022;u.y+=TV.z*.05*sin(T*31.);
  vec2 k=(u-.5)*(1.-.05*TV.y);k-=TW.xy*vec2(.05,.03)*(1.-dot(k,k)*2.);u=k+.5;float lo=smoothstep(.56,.80,u.y);u.y-=lo*TV.y*.075;u.x=mix(u.x,.5+(u.x-.5)*(1.+.10*TV.y),lo);
  vec3 a=vec3(texture2D(tA,u+vec2(.004,0.)).r,texture2D(tA,u).g,texture2D(tA,u-vec2(.004,0.)).b),b=texture2D(tB,(u-.5)*(1.-.06*sin(T*40.)*TV.x)+.5).rgb;float m=clamp(TV.x+(h1(vec2(floor(uv.y*12.),floor(T*20.)))-.5)*TV.z*1.4,0.,1.);vec3 c=pow(mix(a,b,step(.5,m)),vec3(2.2));
  float n=h1(uv*vec2(320.,240.)+fract(T*7.));c=mix(c,vec3(n*n*.55),clamp(TV.z*.75,0.,.9));c*=.80+.20*sin(uv.y*480.);c*=.92+.08*sin(T*50.);vec2 e=uv-.5;c*=1.-dot(e,e)*1.1;c+=vec3(.35,.5,.6)*.05*pow(max(0.,1.-length((uv-vec2(.28,.22))*vec2(1.4,2.))*3.),2.);gl_FragColor=vec4(fin(c*TW.z*EXPO),1.);}`;
const FSS=`precision highp float;varying vec3 wp;varying vec2 uv;uniform float FAR;uniform vec4 FW;void main(){float z=clamp(dot(vec4(wp,1.),FW)/FAR,0.,.9999);vec4 e=fract(z*vec4(1.,255.,65025.,16581375.));e-=e.yzww*vec4(1./255.,1./255.,1./255.,0.);gl_FragColor=e;}`;
const VSQ=`attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,1.,1.);}`;
// ombre des personnages sur le décor : la position 3D de chaque pixel est retrouvée grâce à la profondeur
const FSD=`precision highp float;varying vec2 v;uniform sampler2D tDep,tS0,tS1;uniform vec4 DP,SI;uniform mat4 SM0,SM1;uniform vec3 CAM,CR,CU,CF,SK;uniform vec4 BL;uniform float CAMV;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float up(vec4 c){return dot(c,vec4(1.,1./255.,1./65025.,1./16581375.));}
float shad(sampler2D t,mat4 m,vec3 p,float range,float rnd){vec4 q=m*vec4(p,1.);vec3 s=q.xyz/q.w*.5+.5;if(q.w<=0.||s.x<.01||s.x>.99||s.y<.01||s.y>.99)return 0.;float z=q.w/range-.012;float a=rnd*6.283,o=0.;vec2 d=vec2(cos(a),sin(a));for(int i=0;i<10;i++){float r=(float(i)+.5)/10.;o+=1.-step(z,up(texture2D(t,s.xy+d*sqrt(r)*.016)));d=mat2(-.737,.676,-.676,-.737)*d;}return o/10.;}
void main(){vec2 n=v*2.-1.;vec3 d=normalize(CF+CR*n.x+CU*n.y);vec2 P=vec2(v.x,1.-v.y);if(CAMV<.5){vec2 L=vec2(atan(d.x,d.y),asin(d.z))*57.29578;P=vec2((L.x+70.)/140.,(29.-L.y)/58.);}float z=exp2(texture2D(tDep,P).r*DP.x+DP.y);vec3 w=CAM+d*z;float rn=h1(gl_FragCoord.xy);
  float f=(1.-SK.x*shad(tS0,SM0,w,SI.x,rn))*(1.-SK.y*shad(tS1,SM1,w,SI.y,rn+.4));vec2 q=(w.xy-BL.xy);f*=1.-SK.z*exp(-dot(q,q)*BL.w)*exp(-abs(w.z-BL.z)*2.6);gl_FragColor=vec4(0.,0.,0.,1.-f);}`;
const FSC=`precision mediump float;varying vec2 v;uniform sampler2D t0;void main(){gl_FragColor=texture2D(t0,v);}`;
const VSE=`attribute float p;uniform vec4 C;uniform vec2 S;varying vec2 e;void main(){e=vec2(mod(p,2.)*2.-1.,floor(p/2.)*2.-1.);gl_Position=vec4(C.xy+e*S*C.w,C.z,C.w);}`;
const FSE=`precision mediump float;varying vec2 e;uniform vec3 K;uniform float CORE;void main(){float r=length(e);float g=pow(max(0.,1.-r),3.)*.55+smoothstep(CORE,CORE*.45,r)*1.4;gl_FragColor=vec4(K*g,min(1.,g)*.25);}`;
const m2=(m,r)=>Math.hypot(m[r],m[4+r],m[8+r]);
const refl=y=>[1,0,0,0,0,-1,0,2*y,0,0,1,0];

/* ---- dessin, partagé par tous les corps ---- */
const G3={
  gl:null, ok:false, tx:{}, fb:{}, nf:0,
  init(){ const gl=this.gl=GLX.gl; this.ok=false; this.w2=typeof WebGL2RenderingContext!=='undefined'&&gl instanceof WebGL2RenderingContext; if (!this.w2&&!gl.getExtension('OES_element_index_uint')) return; this.an=gl.getExtension('EXT_texture_filter_anisotropic'); const I=this.w2?null:gl.getExtension('ANGLE_instanced_arrays'); this.inst=this.w2||!!I; this.div=this.w2?(i,n)=>gl.vertexAttribDivisor(i,n):I?(i,n)=>I.vertexAttribDivisorANGLE(i,n):()=>{}; this.dai=this.w2?(m,a,n,c)=>gl.drawArraysInstanced(m,a,n,c):I?(m,a,n,c)=>I.drawArraysInstancedANGLE(m,a,n,c):()=>{};
    const pr=(vs,fs)=>{ const c=(t,s)=>{ const o=gl.createShader(t); gl.shaderSource(o,s); gl.compileShader(o); if (!gl.getShaderParameter(o,gl.COMPILE_STATUS)&&!gl.isContextLost()) throw new Error(gl.getShaderInfoLog(o)); return o; }, p=gl.createProgram(); gl.attachShader(p,c(gl.VERTEX_SHADER,vs)); gl.attachShader(p,c(gl.FRAGMENT_SHADER,fs)); ['p','q','o','g'].forEach((n,i)=>gl.bindAttribLocation(p,i,n)); gl.linkProgram(p); if (!gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p)); const u={}, n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS)||0; for (let i=0;i<n;i++){ const a=gl.getActiveUniform(p,i), k=a.name.replace('[0]',''); u[k]={l:gl.getUniformLocation(p,a.name),t:a.type,n:a.size}; } return {p,u}; };
    this.pB=pr(VS3+BODYV,'#define CORPS\n'+FSH+FS3); this.pH=pr(VS3+HAIRV,FSH+FS3); this.pS=pr(VS3+BODYV,FSS); this.pD=pr(VSQ,FSD); this.pC=pr(VSQ,FSC); this.pE=pr(VSE,FSE); this.pT=pr(TVV,TVF); this.pF=null; try{ if (this.inst&&gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS)>=2) this.pF=pr(FURV,FSF); }catch(e){ console.warn('fourrure : '+e.message); }
    this.sm=[0,1].map(()=>{ const N=1024, t=GLX.mk(); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,N,N,0,gl.RGBA,gl.UNSIGNED_BYTE,null); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST); const r=gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER,r); gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,N,N); const f=gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER,f); gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,r); return {t,f,N,m:null}; });
    const buf=d=>{ const b=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,b); gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW); return b; }; this.eb=buf(new Float32Array([0,1,2,3])); this.fq=buf(new Float32Array([-1,0,1,0,-1,.5,1,.5,-1,1,1,1])); this.fb={}; this.tx={}; for (const c of TOUS) c.init(); this.ok=true; },
  tex(n){ const h=this.tx[n]; if (h){ h.u=performance.now(); return h.t; } const o=IMG[n], gl=this.gl; if (!o||!o.ok) return GLX.black;
    const l=Object.entries(this.tx).filter(([k])=>/_(col|nor|orm)$/.test(k)); if (l.length>=9){ l.sort((a,b)=>a[1].u-b[1].u); for (const [k,v] of l.slice(0,3)){ gl.deleteTexture(v.t); delete this.tx[k]; } }      // trois personnages au plus en mémoire vidéo
    const t=GLX.mk(), sq=o.im.width===o.im.height, pot=sq&&(o.im.width&(o.im.width-1))===0; gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,o.im); if (pot||(sq&&this.w2)){ gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR); if (this.an) gl.texParameterf(gl.TEXTURE_2D,this.an.TEXTURE_MAX_ANISOTROPY_EXT,4); } this.tx[n]={t,u:performance.now()}; return t; },
  warm(b){ for (const n of ['col','nor','orm']) this.tex(b.id+'_'+n); },
  target(W,H){ const gl=this.gl, key=W+'x'+H, o=this.fb[key]; if (o){ o.u=++this.nf; return o; } const l=Object.entries(this.fb); if (l.length>=2){ l.sort((a,b)=>a[1].u-b[1].u); const [k,q]=l[0]; gl.deleteTexture(q.t); gl.deleteFramebuffer(q.f); gl.deleteRenderbuffer(q.d); if (q.c){ gl.deleteRenderbuffer(q.c); gl.deleteFramebuffer(q.r); } delete this.fb[k]; }
    const n={w:W,h:H,t:GLX.mk(),r:gl.createFramebuffer(),u:++this.nf}; gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,W,H,0,gl.RGBA,gl.UNSIGNED_BYTE,null); gl.bindFramebuffer(gl.FRAMEBUFFER,n.r); gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,n.t,0); n.d=gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER,n.d);
    if (this.w2){ const s=Math.min(4,gl.getParameter(gl.MAX_SAMPLES)); gl.renderbufferStorageMultisample(gl.RENDERBUFFER,s,gl.DEPTH_COMPONENT24,W,H); n.c=gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER,n.c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER,s,gl.RGBA8,W,H); n.f=gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER,n.f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,n.c); } else { gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,W,H); n.f=n.r; }
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,n.d); return this.fb[key]=n; },
  set(P,un){ const gl=this.gl; let k=0; for (const n in P.u){ const {l,t}=P.u[n], x=un[n]; if (t===gl.SAMPLER_2D){ gl.activeTexture(gl.TEXTURE0+k); gl.bindTexture(gl.TEXTURE_2D,x||GLX.black); gl.uniform1i(l,k++); } else if (x===undefined) continue; else if (t===gl.FLOAT) gl.uniform1f(l,x); else if (t===gl.FLOAT_VEC2) gl.uniform2fv(l,x); else if (t===gl.FLOAT_VEC3) gl.uniform3fv(l,x); else if (t===gl.FLOAT_MAT4) gl.uniformMatrix4fv(l,false,x); else gl.uniform4fv(l,x); } },
  mat(U,m,a='M'){ const gl=this.gl; gl.uniform4f(U[a+'0'].l,m[0],m[1],m[2],m[3]); gl.uniform4f(U[a+'1'].l,m[4],m[5],m[6],m[7]); gl.uniform4f(U[a+'2'].l,m[8],m[9],m[10],m[11]); },
  attr(l){ const gl=this.gl; for (let i=0;i<4;i++){ const q=l[i]; if (q){ gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i,...q); } else gl.disableVertexAttribArray(i); } },
  parts(P,b,X){ // un appel par morceau rigide
    const gl=this.gl, S=b.rig.parts, U=P.u, W=b.W, C=b.C, x=m=>X?mm(X,m):m, one=(k,m)=>{ const q=S[k]; this.mat(U,x(m)); const bl=C.blend&&C.blend[k]; if (bl&&U.N0) this.mat(U,x(mm(W[bl[0]],[1,0,0,-bl[1][0],0,1,0,-bl[1][1],0,0,1,-bl[1][2]])),'N'); if (U.SP) gl.uniform4f(U.SP.l,k==='hat'?1:0,bl?1:0,k==='tail'?b.tailA||.12:0,b.clock*3.1); gl.drawElements(gl.TRIANGLES,q[3],gl.UNSIGNED_INT,q[2]*4); };
    gl.bindBuffer(gl.ARRAY_BUFFER,b.bv); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b.bi); this.attr([[4,gl.SHORT,true,12,0],[2,gl.UNSIGNED_SHORT,true,12,8]]); if (U.FX) gl.uniform3fv(U.FX.l,b.s.fx.v);
    for (const k in S) if (k!=='bone'&&!(b.hide&&b.hide[k])) one(k,W[k]||W[C.alias&&C.alias[k]]); for (const m of b.boneM||[]) one('bone',m); },
  hair(P,b,X){ const gl=this.gl, U=P.u, m=X?mm(X,b.W.head):b.W.head; gl.bindBuffer(gl.ARRAY_BUFFER,b.bh); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b.bhi); this.attr([[3,gl.FLOAT,false,48,0],[3,gl.FLOAT,false,48,12],[3,gl.FLOAT,false,48,24],[3,gl.FLOAT,false,48,36]]); this.mat(U,m); gl.uniform3fv(U.FX.l,b.s.hair.v); gl.drawElements(gl.TRIANGLES,b.hi.length,gl.UNSIGNED_INT,0); },
  fur(P,b,X,k){ const gl=this.gl, U=P.u, F=b.rig.fur; for (const j in F){ const [o,n]=F[j], c=Math.max(8,Math.floor(n*k)), f=b.C.furC[j]||b.C.furC[j.slice(0,2)]||[0,0,-.12,.35]; this.mat(U,X?mm(X,b.W[j]):b.W[j]); gl.uniform4fv(U.FC.l,f); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.enableVertexAttribArray(2); gl.disableVertexAttribArray(3); gl.bindBuffer(gl.ARRAY_BUFFER,this.fq); gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0); gl.bindBuffer(gl.ARRAY_BUFFER,b.bfq); gl.vertexAttribPointer(1,4,gl.SHORT,true,8,o*8); gl.bindBuffer(gl.ARRAY_BUFFER,b.bfo); gl.vertexAttribPointer(2,4,gl.BYTE,true,4,o*4); this.div(1,1); this.div(2,1); this.dai(gl.TRIANGLE_STRIP,0,6,c); } this.div(1,0); this.div(2,0); },
  persp(o,r,u,f,tx,ty,zn=.04,zf=16){ const A_=(zf+zn)/(zf-zn), B_=-2*zf*zn/(zf-zn), R=[r[0]/tx,r[1]/tx,r[2]/tx,-vdot(r,o)/tx], U=[u[0]/ty,u[1]/ty,u[2]/ty,-vdot(u,o)/ty], F=[f[0],f[1],f[2],-vdot(f,o)], Z=[F[0]*A_,F[1]*A_,F[2]*A_,F[3]*A_+B_]; return new Float32Array([R[0],U[0],Z[0],F[0],R[1],U[1],Z[1],F[1],R[2],U[2],Z[2],F[2],R[3],U[3],Z[3],F[3]]); },
  shadow(b,i,o){ const gl=this.gl, S=this.sm[i], q=b.W.chest, k=b.C.rad||1.45, c=[q[3],q[7],q[11]-(b.C.low==null?.15:b.C.low)], f=vnrm(vsub(c,o)), d=vlen(vsub(c,o)), r=vnrm(vx(f,Math.abs(f[2])>.95?[0,1,0]:[0,0,1])), u=vx(r,f), t=Math.min(1.6,k*b.C.sc/Math.max(.7,d)); const m=this.persp(o,r,u,f,t,t,.05,14); S.m=m; S.far=11; S.o=o;
    gl.bindFramebuffer(gl.FRAMEBUFFER,S.f); gl.viewport(0,0,S.N,S.N); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clearColor(1,1,1,1); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT); gl.useProgram(this.pS.p); this.set(this.pS,{VP:m,FAR:S.far,FW:[f[0],f[1],f[2],-vdot(f,o)]}); this.parts(this.pS,b); },
  done(){ const gl=this.gl; gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true); for (let i=1;i<4;i++) gl.disableVertexAttribArray(i); gl.enableVertexAttribArray(0); gl.bindBuffer(gl.ARRAY_BUFFER,GLX.quad); gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0); gl.clearColor(0,0,0,1); },
  quad(P,un){ const gl=this.gl; for (let i=1;i<4;i++) gl.disableVertexAttribArray(i); gl.enableVertexAttribArray(0); gl.bindBuffer(gl.ARRAY_BUFFER,GLX.quad); gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0); gl.useProgram(P.p); this.set(P,un); gl.drawArrays(gl.TRIANGLES,0,3); },
  lights(l){ const LP=new Float32Array(32), LD=new Float32Array(32), LC=new Float32Array(24); l.slice(0,8).forEach((q,i)=>{ LP.set([...q.p,1],i*4); const d=q.to?vnrm(vsub(q.to,q.p)):q.d||[0,0,-1]; LD.set([...d,q.k==='area'?-1:q.k==='spot'?q.c:-2],i*4); const k=q.w/(q.k==='area'?9.87:39.5); LC.set(q.c3.map(v=>v*k),i*3); }); return {LP,LD,LC}; },
  // cam : {o,r,u,f,tx,ty,VP,dep,camv,shut,px} ; liste : [{b, li, mir, win}]
  draw(cam,list,F,gam){ const gl=this.gl; this.fr=(this.fr||0)+1; const dp=META[cam.dep].dp.concat(0,0).slice(0,4), slow=GLX.scale<.6;
    gl.bindFramebuffer(gl.FRAMEBUFFER,F.f); gl.viewport(0,0,F.w,F.h); gl.clearColor(0,0,0,0); gl.depthMask(true); gl.enable(gl.DEPTH_TEST); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT); gl.depthFunc(gl.LEQUAL);
    for (const it of list){ const {b,li}=it, W0=b.W, e0=b.eyes; if (it.W) b.W=it.W; if (it.eyes) b.eyes=it.eyes; const X=it.mir!=null?refl(it.mir):null, L=this.lights(li.l); for (const i of [0,1]) this.shadow(b,i,li.l[i].p);
      let SM=[this.sm[0].m,this.sm[1].m]; if (X){ const f4=m=>{ const o=new Float32Array(m); for (let r=0;r<4;r++){ o[4+r]=-m[4+r]; o[12+r]=m[12+r]+m[4+r]*2*it.mir; } return o; }; SM=SM.map(f4); for (let i=0;i<8;i++){ L.LP[i*4+1]=2*it.mir-L.LP[i*4+1]; L.LD[i*4+1]*=-1; } }
      gl.bindFramebuffer(gl.FRAMEBUFFER,F.f); gl.viewport(0,0,F.w,F.h); gl.enable(gl.DEPTH_TEST);
      if (!X&&li.sk){ gl.enable(gl.BLEND); gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); const h=b.W.hips, R=b.R; this.quad(this.pD,{tDep:this.tex(cam.dep),tS0:this.sm[0].t,tS1:this.sm[1].t,DP:dp,SI:[this.sm[0].far,this.sm[1].far,0,0],SM0:SM[0],SM1:SM[1],CAM:cam.o,CR:vmul(cam.r,cam.tx),CU:vmul(cam.u,cam.ty),CF:cam.f,SK:li.sk,BL:[h[3],h[7],R.z||0,it.ao||7],CAMV:cam.camv?1:0}); }
      gl.depthMask(true); gl.disable(gl.BLEND); const w=it.win, un={VP:cam.VP,CAM:cam.o,CAMF:cam.o,tCol:this.tex(b.id+'_col'),tNor:this.tex(b.id+'_nor'),tOrm:this.tex(b.id+'_orm'),tDep:this.tex(cam.dep),tMask:GLX.t('mask'),tS0:this.sm[0].t,tS1:this.sm[1].t,SM0:SM[0],SM1:SM[1],SI:[this.sm[0].far,this.sm[1].far,.0045,0],...L,AMB:li.amb,AMG:li.amg,EXPO:li.expo*(X?.62:1),CAMV:cam.camv?1:0,SHUT:cam.shut?[cam.shut[0],cam.shut[1],w&&w.shut||0,0]:[0,0,0,0],WIN:w?w.r:[0,0,0,0],WIY:w?[w.y,w.e||.05]:[-99,0],GAM:gam?1:0,DP:it.free?[0,0,0,0]:dp,DM:cam.VP,FADE:1,RIM:li.rim||0,EMK:b.C.emk||6,PX:cam.px};
      gl.useProgram(this.pB.p); this.set(this.pB,un); this.parts(this.pB,b,X);
      if (b.sv){ const tv=b.tv||{}; gl.useProgram(this.pT.p); this.set(this.pT,{...un,tA:this.tex('tv_a'),tB:this.tex('tv_b'),TV:[tv.cri||0,tv.mot||0,tv.par||0,b.clock%997],TW:[tv.x||0,tv.y||0,tv.w==null?2.2:tv.w]}); this.mat(this.pT.u,X?mm(X,b.W.head):b.W.head); gl.bindBuffer(gl.ARRAY_BUFFER,b.bsv); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b.bsi); this.attr([[3,gl.FLOAT,false,20,0],[2,gl.FLOAT,false,20,12]]); gl.drawElements(gl.TRIANGLES,b.si.length,gl.UNSIGNED_SHORT,0); }
      if (b.fq&&this.pF){ const d=Math.max(.4,vlen(vsub([b.W.head[3],b.W.head[7],b.W.head[11]],cam.o))), k=clamp((slow?1.1:2.0)/d,.30,slow?.6:1), f=b.C.fur; if (this.w2) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.useProgram(this.pF.p); this.set(this.pF,{...un,FP:f.pal,FW:[f.w/Math.sqrt(k),f.len,f.sp,f.plume?1:0],PLU:f.plume?1:0,FX:b.s.hair.v.map(v=>v*3),A2C:this.w2?1:0}); this.fur(this.pF,b,X,k); if (this.w2) gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); }
      gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      if (b.hv){ const h=b.C.hair; gl.useProgram(this.pH.p); this.set(this.pH,{...un,HP:h.p,HW:h.w,HC0:h.c0,HC1:h.c1,HS:h.s}); this.hair(this.pH,b,X); }
      if (b.eye>0&&li.ek!==0) this.glow(b,cam,li,X); gl.depthMask(true); b.W=W0; b.eyes=e0; }
    if (this.w2){ gl.bindFramebuffer(gl.READ_FRAMEBUFFER,F.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,F.r); gl.blitFramebuffer(0,0,F.w,F.h,0,0,F.w,F.h,gl.COLOR_BUFFER_BIT,gl.NEAREST); } gl.disable(gl.DEPTH_TEST); return F.t; },
  glow(b,cam,li,X){ const gl=this.gl, m=cam.VP; gl.blendFunc(gl.ONE,gl.ONE); gl.useProgram(this.pE.p); this.attr([]); gl.enableVertexAttribArray(0); gl.bindBuffer(gl.ARRAY_BUFFER,this.eb); gl.vertexAttribPointer(0,1,gl.FLOAT,false,0,0);
    for (const e of b.eyes){ const p0=X?mp(X,e.p):e.p, dn=vnrm(X?md(X,e.d):e.d), to=vnrm(vsub(cam.o,p0)), fa=clamp((vdot(dn,to)-.05)*2.2,0,1)*(e.k||0); if (fa<=0||(!X&&!this.seen(cam,p0))) continue; const p=vadd(p0,vmul(to,.022)), c=[0,1,2,3].map(r=>m[r]*p[0]+m[4+r]*p[1]+m[8+r]*p[2]+m[12+r]); if (c[3]<.05) continue; const R=Math.max(e.r*(cam.camv?1.15:1)*b.C.sc,.02*c[3]), k=fa*b.eye*(li.ek==null?1:li.ek); this.set(this.pE,{C:c,S:[R*m2(m,0)/c[3],R*m2(m,1)/c[3]],K:e.c.map(v=>v*k),CORE:e.co}); gl.drawArrays(gl.TRIANGLE_STRIP,0,4); } },
  seen(cam,e){ if (cam.camv) return true; const s=cam.shut||[0,0]; if (Math.abs(e[0])<2.12) return true; if (s[e[0]<0?0:1]>.35) return false; const u=(2.2-Math.abs(cam.o[0]))/(Math.abs(e[0])-Math.abs(cam.o[0])), y=lerp(cam.o[1],e[1],u), z=lerp(cam.o[2],e[2],u); return y>.05&&y<.95&&z<2.04; },
  // dans la régie, par-dessus l'image « a »
  office(to,V,ASP,list){ if (!this.ok||!list.length) return; const gl=this.gl, [yw,pi,ro,tn]=V, cy=Math.cos(yw), sy=Math.sin(yw), cp=Math.cos(pi), sp=Math.sin(pi), cr=Math.cos(ro), sr=Math.sin(ro);
    const ax=(x,y,z)=>{ const a=cr*x-sr*y, b=sr*x+cr*y, y2=b*cp+z*sp, z2=-b*sp+z*cp; return [a*cy+z2*sy,-a*sy+z2*cy,y2]; }, r=ax(1,0,0), u=ax(0,1,0), f=ax(0,0,1), F=this.target(GLX.w,GLX.h), cam={o:EYE,r,u,f,tx:ASP*tn,ty:tn,VP:this.persp(EYE,r,u,f,ASP*tn,tn),dep:'d_bur',shut:[G.shL,G.shR],px:2*tn/GLX.h};
    const t=this.draw(cam,list,F,false), fb=GLX.fb[to]; gl.bindFramebuffer(gl.FRAMEBUFFER,fb.f); gl.viewport(0,0,fb.w,fb.h); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA); this.quad(this.pC,{t0:t}); this.done(); },
  // sur une caméra : image RVBA séparée, mélangée par le shader des caméras
  camera(n,list){ if (!this.ok||!list.length) return null; const q=CAMS3[n].m, o=[q[3],q[7],q[11]], r=[q[0],q[4],q[8]], u=[q[1],q[5],q[9]], f=[-q[2],-q[6],-q[10]], tx=18/CAMS3[n].lens, ty=tx*9/16, w=Math.min(1280,Math.max(480,GLX.w))&~1, F=this.target(w,Math.round(w*9/16)), t=this.draw({o,r,u,f,tx,ty,VP:this.persp(o,r,u,f,tx,ty),dep:'d_c'+n,camv:1,px:2*ty/F.h},list,F,true); this.done(); return t; },
};
