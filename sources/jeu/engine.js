/* =====================================================================
   HORS ANTENNE — v4
   Images de synthèse calculées à l'avance (Blender/Cycles) puis éclairées
   en direct : chaque lampe est une couche que l'on additionne en lumière
   linéaire. Très léger pour le téléphone, aucun calcul 3D au lancement.

   1. RÉGLAGES  2. OUTILS  3. CHARGEMENT  4. RENDU WebGL  5. AUDIO
   6. ÉTAT      7. IA      8. ACTIONS     9. IMAGE PAR IMAGE
   10. INTERFACE  11. BOUCLE
   ===================================================================== */

/* ---------- 1. RÉGLAGES ---------- */
const CFG = {
  hourLen: 50, testHourLen: 20,                      // secondes par heure de jeu
  drain: { base:0.11, door:0.13, light:0.15, vent:0.12, monitor:0.07, scratch:0.25 },  // % par seconde
  overload: 0.12,                                    // +12 % par système allumé au-delà du premier
  noise: { door:0.25, open:0.08, vent:0.3, decay:0.08 },
  lure: { cooldown:10, cost:2, fascinate:8 },
  stare: { warn:9, jam:14, jamLen:7 },               // regarder trop longtemps la même caméra la brouille
  ghost: { react:3.4, cost:18 },                     // le costume vide
  silbon: { gap:6.2, grace:5.8, back:.22 },   // El Silbón, secondes
  nights: [null,[3,2,0,0,0],[5,4,3,0,4],[7,6,5,4,6],[10,8,8,7,8],[13,11,11,10,11],[16,14,14,13,14]],  // [Cerf, Cheval, Noyé, Corbeau, El Silbón]
};
const CAM = {1:'PLATEAU A',2:'COULISSES',3:'COULOIR OUEST',4:'LOGE',5:'COULOIR EST',6:'GAINE',7:'ARCHIVES'};
const SPEAKER = {1:1,2:1,7:1}, ROOMCAM = {plateau:1,coulisses:2,archives:7}, CAMROOM = {1:'plateau',2:'coulisses',7:'archives'};
const NEXT_AUDI = {plateau:['coulisses','archives'],coulisses:['sas'],archives:['sas']};
const DATES = {1:'Mercredi 20 novembre 1996',2:'Jeudi 21 novembre 1996',3:'Vendredi 22 novembre 1996',4:'Samedi 23 novembre 1996',5:'Dimanche 24 novembre 1996',6:'Émission spéciale',7:'Nuit personnalisée'};
const INTRO = {
  1:"Le Studio 9 cherche un gardien de nuit. Le précédent n'est pas revenu.",
  2:"Personne n'a voulu vous dire pourquoi les portes ferment de l'intérieur.",
  3:"Ce matin, quelqu'un avait rangé les cassettes. Il en manque une à votre nom.",
  4:"Sur l'avis de recherche, la photo vous ressemble un peu plus qu'hier.",
  5:"L'émission reprend mercredi. Il reste un costume à remplir.",
  6:"Tous les costumes sont debout. Le public est installé.",
  7:"Vous l'aurez voulu.",
};
const DEATH = {
  bobo:['LE CERF',"Il est entré par la porte de gauche. Il se fige tant que vous le filmez : surveillez les caméras 1, 2 et 3, et fermez dès que ses bois raclent la porte."],
  power:['LE CERF',"Plus de batterie. Chaque système allumé en plus coûte plus cher : fermez et éclairez seulement quand il le faut."],
  mira:['LE CHEVAL',"Il attendait debout dans le noir, à droite. Si vous l'entendez souffler tout près, éclairez à droite et tenez la lumière sur lui."],
  rat:['LE NOYÉ',"Il est passé par la grille. Quand ça gratte et que ça coule fort au-dessus de vous, vous avez trois secondes pour la fermer."],
  audi:['LE CORBEAU',"Il était derrière la vitre. Quand ON AIR s'allume ou que ça frappe au carreau, lancez un leurre sur la caméra 1, 2 ou 7. Les portes qui claquent l'attirent."],
  silbon:['EL SILBÓN',"Il sifflait tout bas : il était déjà là. Dès que le sifflement devient à peine audible, mettez le masque."],
  silbon2:['EL SILBÓN',"Vous avez enlevé le masque trop tôt. Attendez qu'il ait compté ses trois os."],
};

/* ---------- 2. OUTILS ---------- */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const rand = (a,b) => a+Math.random()*(b-a), pick = a => a[Math.floor(Math.random()*a.length)];
const clamp = (v,a,b) => Math.max(a,Math.min(b,v)), lerp = (a,b,t) => a+(b-a)*t, DEG = Math.PI/180;
const ease = (v,t,k,dt) => v+(t-v)*(1-Math.exp(-k*dt));
const store = { get(k,d){ try{ const v=localStorage.getItem('ha4.'+k); return v==null?d:JSON.parse(v); }catch(e){ return d; } }, set(k,v){ try{ localStorage.setItem('ha4.'+k,JSON.stringify(v)); }catch(e){} } };
const OPT = { vol:store.get('vol',.85), calm:store.get('calm',matchMedia('(prefers-reduced-motion:reduce)').matches), subs:store.get('subs',true) };

/* ---------- 3. CHARGEMENT ---------- */
const A = JSON.parse($('#assets').textContent); $('#assets').remove();
const META = A.meta, IMG = {}, LOAD = {done:0,total:1,ready:false};
function b64bytes(s){ const b=atob(s), u=new Uint8Array(b.length); for (let i=0;i<b.length;i++) u[i]=b.charCodeAt(i); return u; }
function loadImg(n,dec){
  if (IMG[n]) return IMG[n].p;
  const o=IMG[n]={im:new Image(),ok:false};
  o.p=new Promise(res=>{ o.im.onload=()=>{ const f=()=>{ o.ok=true; res(o); }; dec&&o.im.decode?o.im.decode().then(f,f):f(); }; o.im.onerror=()=>res(o); });
  o.im.src='data:image/webp;base64,'+A.img[n]; A.img[n]=null; return o.p;
}
async function loadAll(){
  const first=['desk','neon','hall','air','blk','mask','atlas','t_0','t_1','t_2','t_3'], rest=Object.keys(A.img).filter(n=>!first.includes(n)), snd=Object.keys(A.snd);
  LOAD.total=first.length+rest.length+snd.length;
  await Promise.all(first.map(n=>loadImg(n,true).then(()=>LOAD.done++)));
  AU.create();
  for (const k of snd){ await AU.decode(k,A.snd[k]); A.snd[k]=null; LOAD.done++; }
  for (let i=0;i<rest.length;i+=6) await Promise.all(rest.slice(i,i+6).map(n=>loadImg(n).then(()=>LOAD.done++)));
  LOAD.ready=true;
}

/* ---------- 4. RENDU WebGL ---------- */
const cv=$('#cv'), GAMMA=2.4;
const VS='attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}';
const HEAD=`#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v;uniform float T;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec3 lin(vec3 c){return pow(c,vec3(${GAMMA}));}
vec3 tone(vec3 x){x=max(x,0.);return pow(clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.),vec3(1./2.2));}
`;
// Régie : panorama équirectangulaire 140° x 58°, couches de lumière additionnées
const FS_OFFICE=HEAD+`
uniform sampler2D tDesk,tNeon,tHall,tAir,tBlk,tMask,tAtlas,tSil;
uniform vec3 SIL;          // la régie sous l'éclairage d'El Silbón : présence, échelle, lumière
uniform vec4 V;            // lacet, tangage, roulis, tan(fov/2)
uniform float ASP,EXPO;
uniform float wDesk,wNeon,wL,wR,wAir,wBlk;
uniform float sDesk,sNeon,sHall,sAir,sBlk;
uniform vec4 SHUT;         // rideau gauche, droit, grille, costume
uniform vec4 ENT;          // bobo présent, mira présente, rat, neige
uniform vec4 aSLd,aSLn,aSRd,aSRn,aVd,aVn,aGd,aGn,aFd,aFn; // origine xy + échelle de lumière (z)
uniform vec2 zD,zV,zG,zF;  // tailles dans l'atlas
vec3 at(vec4 o,vec2 z,vec2 q){return lin(texture2D(tAtlas,o.xy+clamp(q,.004,.996)*z).rgb)/o.z;}
vec2 rc(vec2 d,vec4 r){return vec2((d.x-r.x)/(r.y-r.x),(r.w-d.y)/(r.w-r.z));}
float inr(vec2 q){return step(0.,q.x)*step(q.x,1.)*step(0.,q.y)*step(q.y,1.);}
float fe(vec2 q,float f){vec2 e=min(q,1.-q);return clamp(min(e.x,e.y)/f,0.,1.);}
void main(){
  vec2 p=(v*2.-1.)*vec2(ASP,1.)*V.w; float cr=cos(V.z),sr=sin(V.z); p=mat2(cr,sr,-sr,cr)*p;
  vec3 d=normalize(vec3(p,1.)); float cp=cos(V.y),sp=sin(V.y); d=vec3(d.x,d.y*cp+d.z*sp,-d.y*sp+d.z*cp);
  vec2 L=vec2(atan(d.x,d.z)+V.x,asin(d.y))*57.29578;
  vec2 P=vec2((L.x+70.)/140.,(29.-L.y)/58.); if(P.x<0.||P.x>1.||P.y<0.||P.y>1.){gl_FragColor=vec4(0.,0.,0.,1.);return;}
  vec3 dk=lin(texture2D(tDesk,P).rgb)/sDesk, ne=lin(texture2D(tNeon,P).rgb)/sNeon, ha=lin(texture2D(tHall,P).rgb)/sHall, ai=lin(texture2D(tAir,P).rgb)/sAir, bl=lin(texture2D(tBlk,P).rgb)/sBlk;
  vec3 mk=texture2D(tMask,P).rgb; float side=step(.5,P.x), wh=mix(wL,wR,side); vec3 ex=vec3(0.); float open=1.;
  // ventilateur (moyenne de deux images : flou de mouvement)
  vec2 q=rc(L,vec4(-30.,-18.,-11.,3.));
  if(inr(q)>.5){ float f=fe(q,.08); dk=mix(dk,at(aFd,zF,q),f); ne=mix(ne,at(aFn,zF,q),f); }
  // portes
  q=side<.5?rc(L,vec4(-61.,-35.,-29.,29.)):rc(L,vec4(35.,61.,-29.,29.));
  if(inr(q)>.5){
    float f=fe(q,.03), s=mix(SHUT.x,SHUT.y,side), h=(mk.r-.08)/.92, in_=step(.075,mk.r), cl=in_*step(h,s*1.04-.02)*step(.001,s);
    vec3 cd=at(side<.5?aSLd:aSRd,zD,q), cn=at(side<.5?aSLn:aSRn,zD,q);
    dk=mix(dk,cd,cl*f); ne=mix(ne,cn,cl*f); open=1.-cl; ha*=mix(1.,.0,cl); ai*=mix(1.,.25,cl); bl*=mix(1.,.10,cl);
    float ed=smoothstep(.03,.0,abs(h-s))*step(.02,s)*step(s,.98)*in_; ne*=1.+ed*2.;
  }
  // grille de ventilation
  q=rc(L,vec4(16.,34.,6.,21.));
  if(inr(q)>.5){ float f=fe(q,.12), cl=step(.075,mk.g)*step((mk.g-.08)/.92,SHUT.z*1.04-.02)*step(.001,SHUT.z);
    if(ENT.z>.01){ float vm=step(.04,mk.g); dk*=1.-.92*vm*ENT.z; ne*=1.-.92*vm*ENT.z; }
    dk=mix(dk,at(aVd,zV,q),cl); ne=mix(ne,at(aVn,zV,q),cl); }
  // le costume vide
  if(SHUT.w>.01){ q=rc(L,vec4(4.,40.,-29.,10.)); if(inr(q)>.5){ float f=fe(q,.05)*SHUT.w; dk=mix(dk,at(aGd,zG,q),f); ne=mix(ne,at(aGn,zG,q),f); ha*=1.-f; } }
  float sn=h1(floor(P*vec2(1120.,464.))+floor(T*24.)); dk*=1.+mk.b*(sn*1.7-.85)*ENT.w;
  vec3 c=dk*wDesk+ne*wNeon+ha*wh+ai*wAir+bl*wBlk+ex;
  if(SIL.x>.01){ vec3 e=lin(texture2D(tSil,P).rgb)/SIL.y; float cl_=side<.5?step(.075,mk.r)*step((mk.r-.08)/.92,SHUT.x*1.04-.02)*step(.001,SHUT.x):0.; c=mix(c,e*SIL.z,SIL.x*(1.-cl_)); }
  gl_FragColor=vec4(tone(c*EXPO),1.);
}`;
// Caméras : image vide + différences dues aux personnages, en lumière linéaire
const FS_CAM=HEAD+`
uniform sampler2D t0,tH;uniform float HK;uniform vec3 S;uniform vec4 U;uniform float EXPO,JAM,ROLL,NV,FL;
vec3 sc(vec2 u){vec3 c=lin(texture2D(t0,u).rgb)/S.x;if(HK>0.){vec4 h=texture2D(tH,vec2(u.x,1.-u.y));c=mix(c,pow(h.rgb/max(h.a,.02),vec3(2.2))/HK,h.a);}return c;}
void main(){
  vec2 s=v; s.y=fract(s.y+ROLL); float ln=floor(s.y*270.); float bd=fract(T*.11); float nb=exp(-pow((s.y-bd)*14.,2.));
  float j=(h1(vec2(ln,floor(T*30.)))-.5); float sh=sin(s.y*38.+T*5.)*.0011*(1.+JAM*7.)+j*(nb*.018+JAM*.05*step(.72,h1(vec2(floor(ln/7.),floor(T*16.)))));
  sh+=step(s.y,.028)*(j*.10+.03); vec2 u=U.xy+vec2(s.x+sh,1.-s.y)*U.zw;
  vec3 c=sc(u)*FL; float g=dot(c,vec3(.30,.59,.11)); c=mix(c,vec3(.80,1.02,.84)*g,NV);
  c=tone(c*EXPO); float n=h1(v*vec2(640.,360.)+fract(T*7.)); c+=(n-.5)*(.07+JAM*.42); c=mix(c,vec3(n*.62),clamp(JAM*JAM*1.05,0.,.96));
  c+=nb*.05; c*=1.-step(.9992,h1(vec2(ln*3.1,floor(T*20.))))*-1.8*step(.2,h1(vec2(floor(s.x*18.),ln)));
  gl_FragColor=vec4(c,1.);
}`;
// Jumpscare, titre : image simple avec transparence, zoom, flou radial
const FS_SPR=HEAD+`
uniform sampler2D t0,tBg;uniform float S,EXPO,BG,BLUR,TINT;uniform vec4 U;uniform vec3 X;uniform float RAW,FILL;
void main(){
  vec2 q=(v-.5); float c=cos(X.z),s=sin(X.z); vec2 u=mat2(c,s,-s,c)*(q*U.zw)+U.xy+X.xy; u.y=1.-u.y;
  if(RAW>.5){ vec4 t=texture2D(t0,clamp(u,.002,.998)); float ou=step(u.x,0.)+step(1.,u.x)+step(u.y,0.); if(ou>.5)t.a=1.; if(u.y>1.)t=vec4(0.,0.,0.,FILL); vec3 g=texture2D(tBg,v).rgb; gl_FragColor=vec4(tone(lin(t.rgb)/S*EXPO)*t.a+g*(1.-t.a),1.); return; }
  vec4 a=vec4(0.);
  for(int i=0;i<7;i++){ vec2 w=mix(u,vec2(.5),float(i)*BLUR/7.); float in_=step(0.,w.x)*step(w.x,1.)*step(0.,w.y)*step(w.y,1.); vec4 t=texture2D(t0,w)*in_; a+=vec4(lin(t.rgb)/S*t.a,t.a); }
  a/=7.; vec3 b=texture2D(tBg,v).rgb; b=pow(b,vec3(2.2))*BG; vec3 r=b*(1.-a.a)+a.rgb*EXPO; r=mix(r,r*vec3(1.6,.35,.28),TINT); gl_FragColor=vec4(tone(r),1.);
}`;
const FS_DOWN=HEAD+`uniform sampler2D t0;uniform vec2 D;uniform float K;void main(){vec3 c=vec3(0.);float w=0.;for(int i=-5;i<=5;i++){float f=exp(-float(i*i)/11.);vec3 s=texture2D(t0,v+D*float(i)).rgb;c+=max(s-K,0.)*f;w+=f;}gl_FragColor=vec4(c/w,1.);}`;
const FS_POST=HEAD+`
uniform sampler2D t0,tB;uniform float ABR,GRAIN,WARP,VIG,PULSE,DARK,FLASH,INV,BLOOM,CRT,DESAT;uniform vec2 RES;
void main(){
  vec2 q=v-.5; float r2=dot(q,q); vec2 u=.5+q*(1.+CRT*.10*r2); u=.5+(u-.5)*(1.-CRT*.02);
  float ln=floor(v.y*200.); u.x+=WARP*(.010*sin(v.y*34.+T*43.)+.07*(h1(vec2(ln,floor(T*22.)))-.5)*step(.62,h1(vec2(floor(ln/5.),floor(T*13.)))));
  vec2 d=q*(ABR*.010)*(.35+2.4*r2)+vec2(ABR*.0011,0.);
  vec3 c=vec3(texture2D(t0,u+d).r,texture2D(t0,u).g,texture2D(t0,u-d).b);
  vec3 b=texture2D(tB,u).rgb; c+=b*BLOOM; float hz=b.r+b.g+b.b; c+=vec3(.05,.045,.035)*hz*BLOOM*.5;
  c*=mix(1.,.86+.14*sin(v.y*RES.y*1.5708),CRT);
  float l=dot(c,vec3(.3,.59,.11)); c=mix(c,vec3(l),DESAT);
  float g=h1(v*RES+fract(T*3.7)*91.); c+=(g-.5)*GRAIN*(1.15-l);
  c*=clamp(1.-r2*(VIG+PULSE*2.3),0.,1.); c.r+=PULSE*r2*.16;
  c=mix(c,1.-c,INV); c=mix(c,vec3(.55,.01,.01),FLASH); c*=1.-DARK;
  gl_FragColor=vec4(c,1.);
}`;
const GLX = {
  gl:null, P:{}, tex:{}, scale:1, w:0, h:0, lost:false,
  init(){
    const o={alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'default'}, gl=cv.getContext('webgl2',o)||cv.getContext('webgl',o); if (!gl) return false;
    this.gl=gl; this.P={}; this.tex={}; this.w=0;
    const b=this.quad=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,b); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
    for (const [k,fs] of Object.entries({office:FS_OFFICE,cam:FS_CAM,spr:FS_SPR,down:FS_DOWN,post:FS_POST})) this.P[k]=this.prog(fs);
    this.black=this.mk(); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,255]));
    this.fb={}; try{ G3.init(); }catch(e){ console.error('3D : '+e.message); } return true;
  },
  prog(fs){
    const gl=this.gl, c=(t,s)=>{ const o=gl.createShader(t); gl.shaderSource(o,s); gl.compileShader(o); if (!gl.getShaderParameter(o,gl.COMPILE_STATUS)&&!gl.isContextLost()) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const p=gl.createProgram(); gl.attachShader(p,c(gl.VERTEX_SHADER,VS)); gl.attachShader(p,c(gl.FRAGMENT_SHADER,fs)); gl.bindAttribLocation(p,0,'a'); gl.linkProgram(p); if (!gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
    const u={}, n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS)||0; for (let i=0;i<n;i++){ const a=gl.getActiveUniform(p,i); u[a.name]={l:gl.getUniformLocation(p,a.name),t:a.type}; } return {p,u};
  },
  mk(){ const gl=this.gl, t=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,t); for (const [k,x] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D,k,x); return t; },
  t(n){ // texture d'une image (envoyée à la carte graphique à la première utilisation)
    if (!n) return this.black; if (this.tex[n]) { this.tex[n].used=performance.now(); return this.tex[n].t; }
    const o=IMG[n]; if (!o||!o.ok) return this.black; const gl=this.gl, t=this.mk(); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,o.im); this.tex[n]={t,used:performance.now(),keep:/^(desk|neon|hall|air|blk|mask|atlas)$/.test(n)}; this.gc(); return t;
  },
  gc(){ const l=Object.entries(this.tex).filter(([,o])=>!o.keep); if (l.length<26) return; l.sort((a,b)=>a[1].used-b[1].used); for (const [k,o] of l.slice(0,8)){ this.gl.deleteTexture(o.t); delete this.tex[k]; } },
  size(){
    const r=cv.getBoundingClientRect(), d=Math.min(2,devicePixelRatio||1), H=clamp(Math.round(r.height*d*this.scale),240,1080), W=Math.max(2,Math.round(H*r.width/Math.max(1,r.height)));
    if (W===this.w&&H===this.h) return; this.w=W; this.h=H; cv.width=W; cv.height=H; const gl=this.gl;
    const f=(k,w,h)=>{ const o=this.fb[k]||(this.fb[k]={f:gl.createFramebuffer(),t:this.mk()}); gl.bindTexture(gl.TEXTURE_2D,o.t); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null); gl.bindFramebuffer(gl.FRAMEBUFFER,o.f); gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,o.t,0); o.w=w; o.h=h; };
    f('a',W,H); f('b',W,H); f('s',Math.max(1,W>>2),Math.max(1,H>>2)); f('u',Math.max(1,W>>2),Math.max(1,H>>2));
  },
  draw(pn,to,un){ const gl=this.gl, P=this.P[pn], o=to?this.fb[to]:null; gl.bindFramebuffer(gl.FRAMEBUFFER,o?o.f:null); gl.viewport(0,0,o?o.w:this.w,o?o.h:this.h); gl.useProgram(P.p); let k=0;
    for (const n in P.u){ const {l,t}=P.u[n], x=un[n]; if (x===undefined) continue;
      if (t===gl.SAMPLER_2D){ gl.activeTexture(gl.TEXTURE0+k); gl.bindTexture(gl.TEXTURE_2D,x); gl.uniform1i(l,k++); } else if (t===gl.FLOAT) gl.uniform1f(l,x); else if (t===gl.FLOAT_VEC2) gl.uniform2fv(l,x); else if (t===gl.FLOAT_VEC3) gl.uniform3fv(l,x); else gl.uniform4fv(l,x); }
    gl.drawArrays(gl.TRIANGLES,0,3); },
};
cv.addEventListener('webglcontextlost',e=>{ e.preventDefault(); GLX.lost=true; setPause(true); });
cv.addEventListener('webglcontextrestored',()=>{ GLX.init(); GLX.lost=false; });

/*SALLES*/
/*CORPS*/
/*SILANIM*/
/*BETES*/
/* ---------- 5. AUDIO ---------- */
let VOX=null;      // réplique en cours : texte français affiché
const AU = {
  c:null, b:{}, bus:{}, loops:{},
  create(){ const C=window.AudioContext||window.webkitAudioContext; if (!C||this.c) return; try{ this.c=new C({latencyHint:'interactive'}); }catch(e){ return; } const c=this.c;
    this.master=c.createGain(); this.master.gain.value=OPT.vol; const l=c.createDynamicsCompressor(); l.threshold.value=-9; l.ratio.value=12; l.attack.value=.002; l.release.value=.18; this.master.connect(l); l.connect(c.destination);
    for (const k of ['room','far','ui','scare']){ const g=c.createGain(); this.bus[k]=g; if (k==='room'||k==='far'){ const f=c.createBiquadFilter(); f.type='lowpass'; f.frequency.value=18000; g.connect(f); f.connect(this.master); g.f=f; } else g.connect(this.master); } },
  decode(k,s){ return new Promise(r=>{ if (!this.c) return r(); let done=false; const ok=b=>{ if(!done){ done=true; if (b) this.b[k]=b; r(); } }; try{ const p=this.c.decodeAudioData(b64bytes(s).buffer,ok,()=>ok()); if (p&&p.then) p.then(ok,()=>ok()); }catch(e){ ok(); } }); },
  wake(){ if (this.c&&this.c.state!=='running') this.c.resume().catch(()=>{}); },
  // az : direction en degrés dans la pièce (0 = devant). Le son tourne avec la tête.
  node(vol,az,bus){ const c=this.c, g=c.createGain(); g.gain.value=vol; let o=g; if (az!=null&&c.createStereoPanner){ const p=c.createStereoPanner(); p.pan.value=this.pan(az); g.connect(p); o=p; g.p=p; } o.connect(this.bus[bus]||this.bus.room); g.az=az; return g; },
  pan(az){ return clamp(Math.sin((az-(G.yaw||0)/DEG)*DEG)*.95,-1,1); },
  play(k,{v=1,az=null,bus='room',rate=1,at=0}={}){ if (!this.c||!this.b[k]) return null; const s=this.c.createBufferSource(); s.buffer=this.b[k]; s.playbackRate.value=rate; const g=this.node(v,az,bus); s.connect(g); s.start(this.c.currentTime+at); const q=A.sous&&A.sous[k]; if (q&&v>.12&&k[0]!=='n') VOX={s:'« '+q[0]+' »',a:at,t:q[1]/rate,k}; s.onended=()=>{ try{ g.disconnect(); g.p&&g.p.disconnect(); }catch(e){} }; s.g=g; return s; },
  loop(k,v,az=null,bus='room'){ // volume cible d'une boucle ; créée à la demande
    if (!this.c||!this.b[k]) return; let L=this.loops[k]; if (!L){ if (v<=.001) return; const s=this.c.createBufferSource(); s.buffer=this.b[k]; s.loop=true; s.loopStart=.12; s.loopEnd=s.buffer.duration-.18; const g=this.node(0,az,bus); s.connect(g); s.start(0,.12+Math.random()*(s.buffer.duration-.4)); L=this.loops[k]={s,g,v:0}; }
    if (Math.abs(L.v-v)>.004){ L.v=v; L.g.gain.setTargetAtTime(v,this.c.currentTime,.12); } if (L.g.p&&az!=null) L.g.p.pan.setTargetAtTime(this.pan(az),this.c.currentTime,.06); },
  stopLoops(){ for (const k in this.loops){ const L=this.loops[k]; try{ L.g.gain.setTargetAtTime(0,this.c.currentTime,.05); L.s.stop(this.c.currentTime+.4); }catch(e){} } this.loops={}; },
  muffle(on){ for (const k of ['room']){ const f=this.bus[k]&&this.bus[k].f; if (f) f.frequency.setTargetAtTime(on?1500:18000,this.c.currentTime,.08); } },
  vol(v){ if (this.master) this.master.gain.setTargetAtTime(v,this.c.currentTime,.03); },
  call:null, hang(){ if (this.call){ try{ this.call.stop(); }catch(e){} this.call=null; } },
};

/* ---------- 6. ÉTAT ---------- */
const G={ state:'load', night:1, custom:[5,5,5,5,5], test:false, paused:false, t:0, hour:0, hourLen:50, yaw:0, pitch:0, yawT:0, monA:0, glitch:0, danger:0, pulse:0, dark:1, flash:0 };
let E=null;
const levels=n=>n===7?G.custom:CFG.nights[n];
const lvl=e=>e.base>0?Math.min(22,e.base+G.hour):0;
const roll=(l,k=1)=>Math.random()*20<l*k;
function entities(n){ const L=levels(n); return {
  bobo:{base:L[0],pos:'plateau',spot:0,moveT:rand(5,7),int:5,atkT:0,atk0:1,cue:2,shown:0},
  mira:{base:L[1],pos:'loge',spot:0,moveT:rand(5,7),int:4.6,atkT:0,atk0:1,cue:3,expo:0,pat:0,glint:1,shown:0},
  rat:{base:L[2],stage:0,spot:0,moveT:rand(4,6),int:3.3,atkT:0,atk0:1,shown:0},
  audi:{base:L[3],pos:'plateau',spot:0,moveT:rand(6,8),int:5,atkT:0,atk0:1,fasc:0,cue:2,shown:0},
  silbon:{base:L[4],ph:'idle',d:0,t:n===2?14:rand(32,55),spot:0,cam:0,seen:0,back:0,k:-1,safe:false} }; }
function newNight(n){
  SB.stop(); TROIS.arret(); G.env=0; VOX=null; Object.assign(DIR,{m:0,calme:0,elan:0});
  Object.assign(G,{state:'play',night:n,paused:false,t:0,hour:0,hourLen:G.test?CFG.testHourLen:CFG.hourLen,power:100,usage:1,doorL:false,doorR:false,vent:false,lightL:false,lightR:false,monitor:false,cam:1,camT:0,jam:{},static:.5,roll:0,noise:0,lureCD:0,out:null,js:null,
    shL:0,shR:0,shV:0,neon:1,neonT:rand(4,9),flick:0,monA:0,glitch:.6,danger:0,pulse:0,dark:1,flash:0,inv:0,shake:0,hb:1,hal:null,halT:rand(24,40),amb:rand(9,16),ghost:0,ghostT:0,ghostCD:rand(40,80),subs:[],subI:0,callT:null,callAt:G.test?1.5:3.2,hourMsg:0,fan:0,mask:false,maskA:0,maskT:0,blink:0,yawT:0,pitchT:0,wl:0,wr:0,red:'',redT:0,camPan:Math.random()*6});
  E=entities(n); AU.wake(); AU.stopLoops(); AU.hang(); AU.muffle(false); show(null); sync(true);
}

/* ---------- 7. IA ---------- */
const watching=c=>G.monitor&&G.monA>.8&&G.cam===c&&!G.jam[c];
const bump=(...c)=>{ if (G.monitor&&c.includes(G.cam)){ G.static=.7; G.glitch=Math.max(G.glitch,.5); AU.play('zap',{v:.55,bus:'ui'}); } };
const spot=()=>Math.random()<.17+G.hour*.025?2:Math.random()<.5?0:1;
function appear(){ if (Math.random()<.42){ G.glitch=.25; G.pulse=.8; return; } AU.play('sting',{v:.65,bus:'scare'}); G.glitch=.6; G.shake=.3; }
function upBobo(dt){
  const e=E.bobo, L=lvl(e); if (!L) return;
  if (e.pos==='door'){
    if (G.lightL&&!G.doorL&&!e.shown){ e.shown=1; appear(); }
    e.atkT-=dt; if (e.atkT>0) return;
    if (G.doorL){ AU.play('bang',{v:1,az:-55}); G.shake=.9; G.glitch=.35; e.pos=pick(['plateau','coulisses']); e.spot=0; e.moveT=e.int+rand(3,5); setTimeout(()=>G.state==='play'&&AU.play('steps',{v:.35,az:-70}),3200); } else die('bobo');
    return;
  }
  const c={plateau:1,coulisses:2,couloir:3}[e.pos]; e.moveT-=dt; if (e.moveT>0) return; e.moveT=e.int*rand(.85,1.15);
  if (watching(c)||!roll(L)) return;
  const nx={plateau:'coulisses',coulisses:'couloir',couloir:'door'}[e.pos];
  if (e.pos==='couloir'&&e.spot<1){ e.spot=1; bump(3); AU.play('steps',{v:.4,az:-65}); return; }    // il remonte le couloir en deux temps
  bump(c,{coulisses:2,couloir:3}[nx]); e.pos=nx; e.spot=nx==='couloir'?0:spot(); e.shown=0;
  if (nx==='door'){ e.atkT=e.atk0=Math.max(3.4,8.2-L*.22); AU.play('steps',{v:1,az:-58}); } else AU.play('steps',{v:nx==='couloir'?.42:.18,az:-60,bus:'far'});
}
function upMira(dt){
  const e=E.mira, L=lvl(e); G.scratch=false; if (!L) return;
  if (e.pos!=='loge'){ e.cue-=dt; if (e.cue<=0){ e.cue=rand(9,14); if (Math.random()<.78) AU.play('hum',{v:e.pos==='door'?.80:.34,az:58}); else AU.play(pick(['m1','m2','m3','m4','m5','m6']),{v:e.pos==='door'?.85:.35,az:62}); } }
  if (e.pos==='door'){
    e.glint-=dt; if (e.glint<-rand(1.6,3)) e.glint=.28;
    if (G.doorR){ G.scratch=true; e.pat-=dt; if (Math.random()<dt*.5) AU.play('creak',{v:.5,az:58}); if (e.pat<=0) retreat(); return; }
    if (G.lightR){ if (!e.shown){ e.shown=1; appear(); } e.expo+=dt; if (e.expo>1.25){ AU.play('hum',{v:1,az:58,rate:1.35}); G.glitch=.5; retreat(); return; } }
    e.atkT-=dt; if (e.atkT<=0) die('mira'); return;
  }
  e.moveT-=dt; if (e.moveT>0) return; e.moveT=e.int*rand(.85,1.15); if (!roll(L)) return;
  if (e.pos==='loge'){ bump(4,5); e.pos='couloir'; e.spot=0; e.cue=rand(1,3); AU.play('heels',{v:.4,az:60,bus:'far'}); }
  else if (e.spot<1){ e.spot=1; bump(5); AU.play('heels',{v:.55,az:60}); }
  else { bump(5); e.pos='door'; e.atkT=e.atk0=Math.max(3.6,7.6-L*.18); e.pat=rand(7,10); e.expo=0; e.shown=0; e.glint=.3; e.cue=rand(.6,1.6); AU.play('heels',{v:1,az:58}); }
}
function retreat(){ const e=E.mira; e.pos='loge'; e.spot=spot(); e.moveT=e.int+rand(2,4); e.expo=0; AU.play('heels',{v:.6,az:65,rate:1.2}); }
function upRat(dt){
  const e=E.rat, L=lvl(e); if (!L) return;
  if (e.stage===2){ if (!e.shown&&!G.monitor&&Math.abs(G.yaw/DEG-26)<30){ e.shown=1; } e.atkT-=dt; if (e.atkT<=0){ if (G.vent){ e.stage=0; e.moveT=e.int+rand(1,3); AU.play('bang',{v:.45,az:26,rate:1.7}); G.shake=.4; } else die('rat'); } return; }
  e.moveT-=dt; if (e.stage===1) e.spot=Math.max(e.spot,e.moveT<1.1&&!watching(6)?1:0);
  if (e.moveT>0) return; e.moveT=e.int*rand(.8,1.2); if (!roll(L)) return; bump(6);
  if (e.stage===0){ e.stage=1; e.spot=0; } else if (e.spot<2&&Math.random()<.45){ e.spot++; } else if (G.vent){ e.stage=0; AU.play('vent',{v:.4,az:26}); } else { e.stage=2; e.shown=0; e.atkT=e.atk0=Math.max(3.2,5.4-L*.11); AU.play('creak',{v:.5,az:26,rate:1.6}); }
}
function upAudi(dt){
  const e=E.audi, L=lvl(e); if (!L) return;
  if (e.pos==='sas'){ e.cue-=dt; if (e.cue<=0){ e.cue=rand(3,4.2); AU.play(pick(['a1','a2','a3','a4','a5','clap','laugh']),{v:.7,az:-6}); AD.dit=2; } e.atkT-=dt; if (e.atkT<=0) die('audi'); return; }
  if (watching(ROOMCAM[e.pos])&&Math.random()<dt*.16) { AU.play(pick(['a2','a5','laugh']),{v:.28,bus:'ui'}); AD.dit=1.6; }
  if (e.fasc>0){ e.fasc-=dt; return; }
  e.moveT-=dt; if (e.moveT>0) return; e.moveT=e.int*rand(.85,1.15); if (!roll(L,1+G.noise*1.5)) return;
  const nx=pick(NEXT_AUDI[e.pos]); bump(ROOMCAM[e.pos],ROOMCAM[nx]); e.pos=nx; e.spot=spot();
  if (nx==='sas'){ e.atkT=e.atk0=Math.max(4.7,9.6-L*.2); e.cue=1.1; AU.play('zap',{v:1,az:0}); AU.play('lamp',{v:.8,az:0}); if (!G.monitor) appear(); } else AU.play('steps',{v:.14,az:0,bus:'far',rate:1.2});
}
/* El Silbón. e.d = distance réelle : 1 très loin … 4 dans la pièce. Le sifflement ment : plus il est fort, plus il est loin. */
const SIF=[null,['sil1',.95,'On siffle. Fort.'],['sil2',.62,'On siffle, plus loin.'],['sil3',.42,'On siffle, très loin.'],['sil4',.30,'On siffle… à peine.']];
const hush=()=>E.silbon.ph==='in'||(E.silbon.ph==='come'&&E.silbon.d===4);
function whistle(){ const e=E.silbon, s=SIF[e.d]; AU.play(s[0],{v:s[1],az:e.d===1?rand(-25,25):e.d===4?-20:rand(-70,-20),bus:'far'}); G.cap=s[2]; G.capT=3.6; }
function upSilbon(dt){
  const e=E.silbon, L=lvl(e), C=CFG.silbon; if (!L) return;
  if (e.ph==='in') return silbonIn(dt);
  if (e.ph==='idle'){ if (G.callT<1e8||G.ghost) return; e.t-=dt; if (e.t>0) return; const c=[3,5].filter(c=>!['bobo','mira'].some(k=>camOf(k)===c)); Object.assign(e,{ph:'come',d:1,t:C.gap,back:0,seen:0,cam:c.length?pick(c):0}); if (e.cam) SB.corridor(e.cam); whistle(); return; }
  if (SB.on&&SB.scene==='cam'){ if (e.d===1&&e.cam) SB.direct(dt); else SB.stop(); }
  if (e.d===1&&e.cam&&watching(e.cam)&&(e.seen+=dt)>3.4){ G.jam[e.cam]=6; e.cam=0; AU.play('zap',{v:1,bus:'ui'}); G.glitch=1; }      // il vous a vu le regarder
  e.t-=dt; if (e.t>0) return;
  if (e.d===4) return silbonEnter();
  const bk=e.d>1&&!e.back&&Math.random()<C.back; if (bk) e.back=1; e.d+=bk?-1:1; e.cam=0;
  if (bk&&e.d===1&&Math.random()<.6){ whistle(); e.ph='idle'; e.t=rest(L); return; }                                             // fausse alerte
  e.t=e.d===4?Math.max(3.8,C.grace-L*.09):Math.max(4.8,C.gap-L*.06); whistle();
  if (e.d===4){ G.ghost=0; GLX.t('masque'); G3.warm(SB); }
}
const rest=L=>Math.max(24,rand(52,78)-L*1.5);
function silbonEnter(){ const e=E.silbon; Object.assign(e,{ph:'in',t:0,k:-1,safe:false}); if (G.monitor){ G.monitor=false; AU.muffle(G.mask); AU.play('mondn',{v:.6,bus:'ui'}); } if (G.doorL){ G.doorL=false; AU.play('open',{v:.9,az:-55}); } G.lightL=G.lightR=false; G.flick=.8;
  // les mascottes le fuient
  if (E.bobo.pos==='door'){ E.bobo.pos='coulisses'; E.bobo.spot=0; } if (E.mira.pos==='door'){ E.mira.pos='loge'; E.mira.spot=0; } if (E.rat.stage===2) E.rat.stage=0; if (E.audi.pos==='sas') E.audi.pos='plateau'; for (const k of ['bobo','mira','rat','audi']) E[k].moveT=Math.max(E[k].moveT,E[k].int+rand(1,3));
  SB.enter(); }
function silbonIn(dt){ const e=E.silbon; e.t+=dt; SB.direct(dt); follow();
  if (!G.mask&&!e.safe&&e.t>TL.peek-.15) return die('silbon');                 // il vous a vu sans masque
  for (let i=0;i<3;i++){ const t0=TL.n[i]+TL.say; if (e.t>=t0-.5&&e.k<i+1){ e.k=i+1; AU.play('n'+(i+1),{v:1,az:0,bus:'ui'}); } if (e.t>=t0&&!e['s'+i+e.t0]){ e['s'+i+e.t0]=1; G.cap=['« Un. »','« Deux. »','« Trois. »'][i]; G.capT=1.5; if (navigator.vibrate) try{ navigator.vibrate(35); }catch(x){} } }
  if (!e.safe&&e.t>=TL.safe) e.safe=true; if (e.t>TL.gone-1.1&&Math.random()<dt*9) G.flick=.25; if (e.t>=TL.gone) silbonGone(); }
// le regard du joueur accompagne El Silbón, sauf s'il tourne lui-même la tête
function follow(b=SB){ if (G.drag&&G.state==='play') return; const h=b.W.head; if (!h) return; const x=h[3], y=h[7]+1.5, z=h[11]-1.3-.06; G.yawT=Math.atan2(x,Math.max(.2,y))*.92; G.pitchT=clamp(Math.atan2(z,Math.hypot(x,y))*.8,-.09,G.mask?.15:.095); }
function silbonGone(){ const e=E.silbon; Object.assign(e,{ph:'idle',t:rest(lvl(e)),d:0,k:-1,safe:false,t0:(e.t0||0)+1}); SB.stop(); G.pitchT=0; G.yawT=0; G.blink=1; G.flick=.9; G.glitch=.5; AU.play('lamp',{v:.8,az:0}); AU.play('sil1',{v:.5,az:-30,bus:'far',at:1.2}); }
function danger(){ if (E.silbon.ph==='in') return .8; const f=e=>clamp(1-e.atkT/e.atk0,0,1); let d=0; const {bobo:b,mira:m,rat:r,audi:a}=E;
  if (lvl(b)&&b.pos==='door') d=Math.max(d,.35+.65*f(b)); if (lvl(m)&&m.pos==='door') d=Math.max(d,.35+.65*f(m)); if (lvl(r)&&r.stage===2) d=Math.max(d,.5+.5*f(r)); if (lvl(a)&&a.pos==='sas') d=Math.max(d,.35+.65*f(a)); if (G.ghost) d=Math.max(d,.8); if (G.out) d=Math.max(d,G.out.ph?.95:.5); return d; }

/* La tension monte et redescend. Quand elle a trop duré, tout se tait : les monstres se retirent, l'ambiance se coupe.
   Le silence dure assez longtemps pour qu'on commence à respirer, puis un seul bruit, et ils reviennent plus vite. */
const DIR={m:0,calme:0,elan:0,dos:0};
function tension(dt){
  const w=G.danger>.3; DIR.m=clamp(DIR.m+dt*(w?.030+.036*G.danger:G.hour<1?-.012:.004),0,1.2); DIR.elan=Math.max(0,DIR.elan-dt);
  const L=[['bobo',e=>e.pos!=='door'],['mira',e=>e.pos!=='door'],['rat',e=>e.stage!==2],['audi',e=>e.pos!=='sas']];
  if (DIR.calme>0){ DIR.calme-=dt; for (const [k,ok] of L) if (ok(E[k])) E[k].moveT+=dt*.92;
    if (DIR.calme<=0){ DIR.calme=0; DIR.m=.1; DIR.elan=16; const x=Math.random(); if (x<.34) AU.play('hum',{v:.42,az:180}); else if (x<.60) AU.play('steps',{v:.30,az:pick([-150,150]),bus:'far'}); else if (x<.80) AU.play('clap',{v:.22,az:0,bus:'far'}); else AU.play('m3',{v:.38,az:180}); G.flick=.5; G.pulse=.5; } return; }
  if (DIR.elan>0) for (const [k,ok] of L) if (ok(E[k])) E[k].moveT-=dt*.22;
  if (DIR.m>=1&&!w&&!G.out&&E.silbon.ph==='idle'){ DIR.calme=rand(11,19); G.amb=Math.max(G.amb,DIR.calme+rand(2,6)); G.halT=Math.max(G.halT,DIR.calme+rand(4,10)); AU.play('creux',{v:.30,bus:'far'}); }
}
function update(dt){
  G.t+=dt; if (VOX){ if (VOX.a>0) VOX.a-=dt; else if ((VOX.t-=dt)<=0) VOX=null; } const h=Math.min(6,Math.floor(G.t/G.hourLen)); if (h!==G.hour){ G.hour=h; if (h>=6) return win(); G.hourMsg=3; AU.play('click',{v:.6,bus:'ui'}); if (DIR.calme<=0) AU.play('chime',{v:.05,az:20,bus:'far'}); }
  for (const k of ['static','lureCD','flick','hourMsg','shake','flash','redT']) G[k]=Math.max(0,G[k]-dt*(k==='shake'?1.6:k==='flash'?3:1));
  G.roll=Math.max(0,G.roll-dt*3); G.glitch=Math.max(0,G.glitch-dt*2); G.dark=Math.max(0,G.dark-dt*.7); G.pulse=Math.max(0,G.pulse-dt*2.4); G.inv=Math.max(0,G.inv-dt*12); G.noise=Math.max(0,G.noise-CFG.noise.decay*dt);
  for (const c in G.jam){ G.jam[c]-=dt; if (G.jam[c]<=0) delete G.jam[c]; }
  // appel de Gérard
  if (G.callT==null){ G.callAt-=dt; if (G.callAt<=0&&A.calls[G.night]&&!G.out){ G.callT=-2.4; AU.play('ring',{v:.55,az:-17}); } else if (!A.calls[G.night]) G.callT=1e9; }
  else if (G.callT<1e8){ const p=G.callT; G.callT+=dt; if (p<0&&G.callT>=0){ AU.play('pick',{v:.7,az:-17}); AU.call=AU.play('call'+G.night,{v:1,az:-12,at:.15}); } }
  G.danger=danger(); G.hb-=dt; if (G.danger>.2&&G.hb<=0){ G.hb=1.1-.62*G.danger; AU.play('heart',{v:.35+.65*G.danger,bus:'ui'}); G.pulse=.35+.65*G.danger; }
  AU.loop('tens',clamp(G.danger*.55+(G.hour>=4?.08:0)+(G.power<15?.10:0),0,.65),null,'ui');
  if (G.out) return blackout(dt);
  // batterie
  const d=CFG.drain, n=G.doorL+G.doorR+G.vent+G.lightL+G.lightR+G.monitor; let r=d.base+(G.doorL+G.doorR)*d.door+(G.lightL+G.lightR)*d.light+G.vent*d.vent+G.monitor*d.monitor; r*=1+CFG.overload*Math.max(0,n-1); if (G.scratch) r+=d.scratch; G.power-=r*dt; G.usage=Math.min(5,1+n); if (hush()) G.power=Math.max(.6,G.power); if (G.power<=0) return powerOut();
  upSilbon(dt); if (G.state!=='play') return; const hs=hush(); G.capT=Math.max(0,(G.capT||0)-dt); G.maskT=Math.max(0,G.maskT-dt);
  AU.loop('mbreath',G.mask?.55:0,null,'ui'); tension(dt); AU.loop('amb',hs?.10:DIR.calme>0?.03:E.silbon.ph==='come'&&E.silbon.d===3?.32:.72);
  if (!hs){ upBobo(dt); if (G.state!=='play') return; upMira(dt); if (G.state!=='play') return; upRat(dt); if (G.state!=='play') return; upAudi(dt); if (G.state!=='play') return; } else G.scratch=false;
  TROIS.tick(dt);
  AU.loop('breath',!hs&&lvl(E.bobo)&&E.bobo.pos==='door'?(G.doorL?.35:.85):0,-58); AU.loop('crawl',!hs&&lvl(E.rat)?(E.rat.stage===2?1:E.rat.stage===1?.22:0):0,26);
  AU.loop('buzz',(G.lightL||G.lightR)?.28:0,G.lightL?-55:55); AU.loop('stat',G.monitor?.07+.30*interf():0,null,'ui');
  // regarder trop longtemps la même caméra
  if (G.monitor){ G.camT+=dt; const c=CFG.stare; if (G.camT>c.warn&&G.camT-dt<=c.warn){ for (const k of ['bobo','mira','rat','audi']) if (camOf(k)===G.cam){ E[k].spot=Math.min(2,E[k].spot+1); bump(G.cam); } } if (G.camT>c.jam&&!G.jam[G.cam]){ G.jam[G.cam]=c.jamLen; G.camT=0; AU.play('zap',{v:1,bus:'ui'}); } }
  // le costume vide : à partir de la nuit 4, en baissant l'écran
  if (hs) return;
  G.ghostCD-=dt; if (G.ghost){ G.ghostT+=dt; if (G.ghostT>CFG.ghost.react){ G.ghost=0; G.ghostCD=rand(50,90); G.power=Math.max(1,G.power-CFG.ghost.cost); face('bobo',.42); AU.play('scr_bobo',{v:.45,rate:.55,bus:'scare'}); G.flick=1.6; } }
  // ambiance et hallucinations
  G.neonT-=dt; if (G.neonT<=0){ G.neonT=rand(3,11); G.flick=rand(.15,.7); if (Math.random()<.5) AU.play('lamp',{v:.25,az:0}); }
  G.amb-=dt; if (G.amb<=0){ G.amb=rand(11,24)/(1+G.hour*.08); const x=Math.random(), az=rand(-90,90); if (x<.35) AU.play('creak',{v:.35,az,bus:'far',rate:rand(.7,1.1)}); else if (x<.55) AU.play('steps',{v:.10,az,bus:'far',rate:.8}); else if (x<.7) AU.play('giggle',{v:.10,az,bus:'far'}); else if (x<.82) AU.play('kids2',{v:.13,az,bus:'far'}); else if (x<.92) AU.play('bang',{v:.07,az,bus:'far',rate:.7}); else AU.play('jingle',{v:.05,az,bus:'far',rate:.8}); }
  G.halT-=dt; if (G.halT<=0){ G.halT=rand(26,52)/(1+G.hour*.2+(G.power<25?.6:0)+(G.night>=4?.3:0)); if ((G.hour>=1||G.night>=3)&&!G.mask&&E.silbon.ph==='idle') hallu(); }
  if (G.hal){ G.hal.t+=dt; if (G.hal.t>G.hal.d) G.hal=null; }
}
function hallu(){ const k=pick(G.monitor?['face','txt','txt']:['face','doorL','doorR','glass','txt','kids']);
  if (k==='face') face(pick(['bobo','mira','rat','audi']),.13); else if (k==='kids') AU.play('kids1',{v:.4,az:180}); else if (k==='txt'){ G.red=pick(['IL TE VOIT','SOURIEZ','GÉRARD ?','RETOURNE-TOI','ON EST EN DIRECT','NE TE RETOURNE PAS','IL RESTE UN COSTUME','NE SIFFLE PAS']); G.redT=1.3; G.glitch=.6; AU.play(pick(['m1','m3','m5']),{v:.5,az:rand(-120,120)}); }
  else { G.hal={k,t:0,d:k==='glass'?.22:.55}; G.flick=.8; AU.play('zap',{v:.4,az:k==='doorL'?-55:k==='doorR'?55:0}); if (k!=='glass') AU.play('m5',{v:.4,az:k==='doorL'?-60:60,rate:.8}); } }
function face(who,d){ if (OPT.calm) d*=.6; G.face={who,t:0,d,f:8}; G.glitch=1; AU.play('whoosh',{v:.35,bus:'scare',rate:1.5}); }
function powerOut(){ G.power=0; G.out={ph:0,t:0,mus:rand(8,15),wait:rand(2.5,6)}; Object.assign(G,{doorL:false,doorR:false,vent:false,lightL:false,lightR:false,monitor:false,mask:false,ghost:0}); AU.hang(); AU.stopLoops(); AU.muffle(false); AU.play('down',{v:1}); AU.play('sparks',{v:.7,az:0}); G.shake=.8; G.glitch=1; G.flash=OPT.calm?0:.2; sync(true); }
function blackout(dt){ const p=G.out; p.t+=dt; TROIS.tick(dt); AU.loop('amb',.35); if (p.ph===0&&p.t>4){ p.ph=1; p.t=0; AU.play('steps',{v:.8,az:-58}); p.m=AU.play('mbox',{v:.95,az:-55}); look(-46); } else if (p.ph===1&&p.t>p.mus){ p.ph=2; p.t=0; if (p.m) try{ p.m.stop(); }catch(e){} AU.play('click',{v:.8,az:-50}); } else if (p.ph===2){ if (p.t>p.wait*.5&&!p.s){ p.s=1; AU.play('steps',{v:1,az:-30}); } if (p.t>p.wait) die('power'); } }

/* ---------- 8. ACTIONS ---------- */
function look(deg){ G.yawT=deg*DEG; }
function act(a,v){
  if (G.state!=='play'||G.paused) return; AU.wake(); const no=!!G.out; if (G.mask&&a!=='mask'&&a!=='hang') return;
  if (a==='doorL'||a==='doorR'){ if (no||G.monitor) return; const L=a==='doorL'; G[a]=!G[a]; AU.play(G[a]?'door':'open',{v:.9,az:L?-55:55}); G.shake=G[a]?.45:.15; G.noise=Math.min(1,G.noise+(G[a]?CFG.noise.door:CFG.noise.open)); look(L?-44:44); }
  else if (a==='vent'){ if (no||G.monitor) return; G.vent=!G.vent; AU.play('vent',{v:.8,az:26,rate:G.vent?1:.85}); if (G.vent) G.noise=Math.min(1,G.noise+CFG.noise.vent); look(22); }
  else if (a==='lightL'||a==='lightR'){ if (no||G.monitor){ G[a]=false; return; } if (!!v===G[a]) return; G[a]=!!v; if (v){ AU.play('lamp',{v:.8,az:a==='lightL'?-55:55}); look(a==='lightL'?-46:46); } }
  else if (a==='mon'){ if (no) return; G.monitor=!G.monitor; G.lightL=G.lightR=false; G.static=.45; G.camT=0; AU.play(G.monitor?'monup':'mondn',{v:.7,bus:'ui'}); AU.muffle(G.monitor);
    if (G.monitor){ if (G.ghost){ G.ghost=0; G.ghostCD=rand(45,80); AU.play('giggle',{v:.4,az:30}); } } else if (G.ghostCD<=0&&(G.night>=4||Math.random()<.04)&&G.t>40){ G.ghost=1; G.ghostT=0; look(20); AU.play('kids2',{v:.6,az:25}); AU.play('sting',{v:.35,bus:'scare',rate:.7}); } }
  else if (a==='cam'){ if (!G.monitor||G.cam===v) return; G.cam=v; G.camT=0; G.static=.3; G.roll=.35; G.camPan=Math.random()*6; AU.play('click',{v:.7,bus:'ui'}); AU.play('zap',{v:.22,bus:'ui'}); }
  else if (a==='lure'){ if (!G.monitor||G.lureCD>0||!SPEAKER[G.cam]||G.jam[G.cam]||G.power<CFG.lure.cost) return; G.lureCD=CFG.lure.cooldown; G.power-=CFG.lure.cost; AU.play('jingle',{v:.6,az:{1:-15,2:-40,7:50}[G.cam],bus:'far'}); if (Math.random()<.5) AU.play('kids1',{v:.4,az:0,bus:'far',at:1.6}); const e=E.audi; if (lvl(e)){ const r=CAMROOM[G.cam]; if (e.pos!==r){ bump(ROOMCAM[e.pos],G.cam); e.pos=r; e.spot=pick([0,1]); } e.fasc=CFG.lure.fascinate; e.moveT=e.int; } }
  else if (a==='mask'){ const e=E.silbon; if (no||!lvl(e)||G.maskT>0) return; G.maskT=.45;
    if (G.mask){ if (e.ph==='in'&&!e.safe) return die('silbon2'); G.mask=false; AU.play('maskoff',{v:.8,bus:'ui'}); AU.muffle(false); }
    else { if (G.monitor) AU.play('mondn',{v:.6,bus:'ui'}); Object.assign(G,{monitor:false,lightL:false,lightR:false,mask:true}); AU.play('maskon',{v:.9,bus:'ui'}); AU.muffle(true); look(-14); } }
  else if (a==='hang'){ AU.hang(); G.callT=1e9; AU.play('pick',{v:.7,az:-17}); }
  sync(true);
}
function die(w){ if (G.state!=='play') return; const who=w==='power'?'bobo':w==='silbon2'?'silbon':w; if (who!=='silbon') SB.stop(); const b=who==='silbon'?SB:BETES[who]; if (who==='silbon') SB.attack(); else b.attaque(); G.maskA=0; Object.assign(G,{state:'scare',js:{who,t:0,f:0,b},why:w,at:clock(),monitor:false,lightL:false,lightR:false,mask:false,ghost:0,red:'',hal:null}); document.body.classList.remove('playing'); AU.hang(); AU.stopLoops(); AU.muffle(false); AU.play('scr_'+who,{v:who==='rat'?.75:1,bus:'scare'}); if (navigator.vibrate) try{ navigator.vibrate([60,30,300]); }catch(e){} sync(true); }
function win(){ G.state='win'; G.wt=0; AU.stopLoops(); AU.hang(); AU.play('chime',{v:.9,bus:'ui'}); AU.play('six',{v:.8,bus:'ui',at:5.2}); const n=G.night; if (n<=6&&n>store.get('best',0)) store.set('best',n); setTimeout(()=>{ if (G.state!=='win') return; $('#winTitle').textContent=n===5?'FIN DE LA SEMAINE':n===6?'FIN DE L\'ÉMISSION':'6 h 00'; $('#winTxt').textContent=n===5?"Vous avez tenu. Au vestiaire, on vous tend une enveloppe et un costume à votre taille. « À mercredi. » La nuit 6 est ouverte.":n===6?"Le public se lève. Les lumières s'éteignent. Sur la chaise, il y a votre nom.":"Les mascottes ont regagné le plateau. "+(n<5?"Demain, elles sauront où vous êtes.":""); $('#nextBtn').hidden=n>=6; show('#win'); if (n===5||n===6) G.group=1; },3400); sync(true); }

/* ---------- 9. IMAGE PAR IMAGE ---------- */
const clock=()=>{ const m=Math.min(360,Math.floor(G.t/G.hourLen*60)); return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0'); };
function camOf(k){ const e=E[k]; if (!lvl(e)) return 0; if (k==='bobo') return {plateau:1,coulisses:2,couloir:3}[e.pos]||0; if (k==='mira') return e.pos==='loge'?4:e.pos==='couloir'?5:0; if (k==='rat') return e.stage===1?6:0; if (k==='silbon') return e.ph==='come'&&e.d===1?e.cam:0; return ROOMCAM[e.pos]||0; }
function interf(){ let v=.10+G.static*1.3+G.danger*.12; if (G.jam[G.cam]) v=1; else if (G.cam===5&&camOf('mira')===5) v+=.16+.14*Math.random(); if (camOf('silbon')===G.cam) v+=.14+E.silbon.seen*.12*Math.random(); return Math.min(1,v); }
const AR=META.atlas.r, av=n=>{ const r=AR[n]; return [r[0],r[1],r[8],0]; }, az=n=>{ const r=AR[n]; return [r[2],r[3]]; };
function drawOffice(t,dt,to){
  const o=!!G.out, low=G.power<12&&Math.random()<.1?.3:1; const tgt=G.flick>0?(Math.random()<.45?.12:.8):1; G.neon=ease(G.neon,o?0:tgt,G.flick>0?60:12,dt);
  const hL=G.hal&&G.hal.k==='doorL', hR=G.hal&&G.hal.k==='doorR', fl=k=>(E[k].pos==='door'&&Math.random()<.13)?.35:1;
  const lL=(G.lightL||hL)&&!o?fl('bobo'):0, lR=(G.lightR||hR)&&!o?fl('mira'):0; G.wl=ease(G.wl,lL,lL>G.wl?34:20,dt); G.wr=ease(G.wr,lR,lR>G.wr?34:20,dt);
  const sas=lvl(E.audi)&&E.audi.pos==='sas'&&!o||(G.hal&&G.hal.k==='glass'), outP=o&&G.out.ph===1, bd=lvl(E.bobo)&&E.bobo.pos==='door', md=lvl(E.mira)&&E.mira.pos==='door';
  G.airW=ease(G.airW||0,sas?1.15*(.82+.18*Math.sin(t*31)*Math.sin(t*7.3)):0,sas?22:12,dt);
  const f=Math.floor(t*22)%4; const mus=outP?clamp(.35+.65*Math.sin(t*9.1)*Math.sin(t*3.7),0,1):0, u=GLX, W=cv.width/cv.height; const si=Math.max(SB.on&&SB.scene!=='cam'?SB.lit:0,G.env||0), wk=(.92+.08*Math.sin(t*17)*Math.sin(t*5.3))*(G.flick>0&&Math.random()<.4?.35:1), sg=1.75*wk, mx=(a,b)=>lerp(a,b,si), bk=1-G.blink*G.blink; G.blink=Math.max(0,G.blink-dt*2.6);
  const vf=(W<1?52:46)*(G.zoom||1), sw=1+G.danger*1.6; const at=G.state==='scare'?1:0; const yaw=G.yaw+Math.sin(t*.31)*.006*sw+Math.sin(t*.83)*.002, pit=G.pitch+Math.sin(t*.53)*.0045*sw, sh=G.shake*.03;
  const Vw=[yaw+(Math.random()-.5)*sh,pit+(Math.random()-.5)*sh,Math.sin(t*.27)*.004*sw+(Math.random()-.5)*sh*.6,Math.tan(vf*.5*DEG)]; u.draw('office',to,{T:t%997,ASP:W,EXPO:1.8*bk,tSil:u.t(si>0?'vide':''),SIL:[si,META.vide?META.vide.s:1,sg],V:Vw,
    tDesk:u.t('desk'),tNeon:u.t('neon'),tHall:u.t('hall'),tAir:u.t('air'),tBlk:u.t('blk'),tMask:u.t('mask'),tAtlas:u.t('atlas'),sDesk:META.desk.s,sNeon:META.neon.s,sHall:META.hall.s,sAir:META.air.s,sBlk:META.blk.s,
    wDesk:o?0:mx(1.25*low,.75*sg),wNeon:G.neon*.62*(hush()?.55:1)*(1-si),wL:G.wl*1.5*(1-G.shL*.0)+(outP?mus*.16:0),wR:G.wr*1.5,wAir:G.airW,wBlk:o?(G.out.ph===2?.10:1.5):mx(.18,2.2*sg),
    SHUT:[G.shL,G.shR,G.shV,G.ghost?1:0],ENT:[bd||outP||hL?1:0,md||hR?1:0,lvl(E.rat)&&E.rat.stage===2&&!o?1:0,o?0:1],
    aSLd:av('shLd'),aSLn:av('shLn'),aSRd:av('shRd'),aSRn:av('shRn'),aVd:av('vd'),aVn:av('vn'),aGd:av('ghostd'),aGn:av('ghostn'),aFd:av('fand'+f),aFn:av('fann'+f),zD:az('shLd'),zV:az('vd'),zG:az('ghostd'),zF:az('fand0')});
  if (G3.ok){ const l=TROIS.regie({neon:G.neon*.62*(hush()?.55:1)*(1-si),desk:o?0:1.25*low,blk:o?(G.out.ph===2?.10:1.5):.18,L:G.wl,R:G.wr,L2:G.wr,air:G.airW,mus,out:o,wk},at,bk); if (SB.on&&SB.scene!=='cam'){ const L=SB.lamps(wk,at); L.expo=1.8*bk*1.75; l.push({b:SB,li:L}); } G3.office(to,Vw,W,l); }
}
const CAMX={1:2.0,2:3.0,3:3.3,4:2.0,5:4.2,6:1.35,7:3.0};
function drawCam(t,to){
  const c=G.cam, base='c'+c, W=cv.width/cv.height, IA=16/9, z=.90;
  let uw=z,uh=z; if (W<IA) uw=z*W/IA; else uh=z*IA/W; const px=(1-uw)*(.5+.5*Math.sin(t*.22+G.camPan)), py=(1-uh)*.5; const sway=c===2?1+.16*Math.sin(t*1.9)*Math.sin(t*.7):1, fl=(c===3||c===1)&&Math.random()<.05?.45:c===5?.72+.28*Math.sign(Math.sin(t*2.6)):1;
  let tH=null; if (G3.ok){ const l=TROIS.camera(c); if (camOf('silbon')===c&&SB.on&&SB.scene==='cam'&&SB.cam===c) l.push({b:SB,li:SB.camLamps(c)}); if (l.length) tH=G3.camera(c,l); }
  GLX.draw('cam',to,{tH:tH||GLX.black,HK:tH?2:0,T:t%997,t0:GLX.t(base),S:[META[base].s,1,1],U:[px,py,uw,uh],EXPO:CAMX[c],JAM:interf()*.62+(G.jam[c]?.5:0),ROLL:G.roll>0?G.roll*G.roll*2:0,NV:.62,FL:sway*fl});
}
function sprite(n,to,bg,o){ const W=cv.width/cv.height, IA=(IMG[n]&&IMG[n].im.width||16)/(IMG[n]&&IMG[n].im.height||9); let uw=1,uh=1; if (o.fit==='h'){ uw=W/IA; } else if (W<IA) uw=W/IA; else uh=IA/W; const z=1/(o.z||1); GLX.draw('spr',to,{T:performance.now()/1000%997,t0:GLX.t(n),tBg:bg||GLX.black,S:META[n].s,EXPO:o.e||1.4,BG:o.bg||0,BLUR:o.blur||0,TINT:o.tint||0,U:[.5+(o.x||0),.5+(o.y||0),uw*z,uh*z],X:[o.sx||0,o.sy||0,o.r||0]}); }
function drawMask(t){ // l'intérieur du masque, par-dessus la scène
  const W=cv.width/cv.height, IA=16/9, p=W<1, z=p?1.75:1, a=1-Math.pow(1-G.maskA,3), br=Math.sin(t*2.79); let uw=1,uh=1; if (p) uh=IA/W; else if (W<IA) uw=W/IA; else uh=IA/W; uw/=z; uh/=z;
  GLX.draw('spr','b',{T:t%997,t0:GLX.t('masque'),tBg:GLX.fb.a.t,S:META.masque.s,EXPO:.9+.25*(E.silbon.ph==='in'?1:0),RAW:1,FILL:G.maskA>.97?1:0,BG:0,BLUR:0,TINT:0,U:[.5+(p?.0:0),.5,uw,uh],X:[(G.yawT-G.yaw)*.12,-(1-a)*1.15*uh+br*.006,(G.yawT-G.yaw)*.10+br*.003]}); }
// l'attaque : plus d'images, le corps vous fonce dessus en direct
function lunge(t,dt,fx){ const j=G.js, T=j.t, s=OPT.calm?.4:1, b=j.b, on=T>b.rush*.8; if (b!==SB) G.env=ease(G.env||0,1,9,dt); b.direct(dt); follow(b); G.yaw=ease(G.yaw,G.yawT,14,dt); G.pitch=ease(G.pitch,G.pitchT,12,dt); G.shake=on?.9*s:.25; if (Math.random()<.10) G.flick=.12; drawOffice(t,dt,'a');
  Object.assign(fx,{ABR:on?1.2+Math.random()*1.3:.9,GRAIN:.12,WARP:on&&Math.random()<.18*s?.5:.02,VIG:1.0,BLOOM:.45,FLASH:on&&Math.random()<.08*s?.35:0,INV:!OPT.calm&&T>b.rush&&T<b.rush+.035?1:0}); post('a',t,fx);
  if (T>b.rush+1.45){ b.stop(); G.env=0; G.state='over'; G.ot=0; AU.play('dead',{v:.8,bus:'ui'}); setTimeout(over,1500); } }
function render(t,dt){
  if (GLX.lost||G.state==='intro') return; GLX.size(); const u=GLX, fx={ABR:.9,GRAIN:.075,WARP:0,VIG:1.15,PULSE:0,DARK:0,FLASH:0,INV:0,BLOOM:.55,CRT:0,DESAT:0};
  if (G.state==='load'||G.state==='menu'){ const p=(t*1000|0)%9700, tw=p>9450?3:p>5200&&p<5330?1:p>7300&&p<7380?2:0, W=cv.width/cv.height; sprite('t_'+tw,'a',null,{e:1.5*(Math.random()<.04?.5:1),x:W>1.2?-.02:.03,y:0,z:1.02+.02*Math.sin(t*.3),fit:W<1.2?'h':'',sx:tw?(Math.random()-.5)*.02:0}); fx.WARP=tw?.7:.02; fx.GRAIN=.13; fx.CRT=.8; fx.ABR=tw?3:1.1; fx.DARK=G.state==='load'?.45:0; G.glitch=0; }
  else if (G.state==='scare'){ const j=G.js; j.t+=dt; return lunge(t,dt,fx); }
  else if (G.state==='over'){ G.ot+=dt; sprite('t_group','a',null,{e:1.5*clamp((G.ot-1.2)*.8,0,1)*(Math.random()<.05?.4:1),z:1.05+G.ot*.004,fit:cv.width<cv.height?'h':''}); Object.assign(fx,{ABR:1.6,GRAIN:.18,WARP:G.ot<1.2?1:.04,CRT:1,DARK:G.ot<.9?.75:0,VIG:1.5,DESAT:.35}); }
  else if (G.state==='win'){ G.wt+=dt; if (G.group) sprite('t_group','a',null,{e:1.6,z:1.08}); else { drawOffice(t,dt,'a'); } Object.assign(fx,{DARK:G.group?0:clamp(1-G.wt*.6,.86,1),CRT:.6,GRAIN:.12}); }
  else {
    G.monA=clamp(G.monA+(G.monitor?dt:-dt)*5.2,0,1); for (const [k,d] of [['shL','doorL'],['shR','doorR']]) G[k]=clamp(G[k]+(G[d]?dt*7.5:-dt*3.4),0,1); G.shV=clamp(G.shV+(G.vent?dt*8:-dt*4.5),0,1);
    const lim=lookLimit(); G.yawT=clamp(G.yawT,-lim,lim); G.yaw=ease(G.yaw,G.yawT,G.drag?22:7.5,dt); G.pitch=ease(G.pitch,G.pitchT||0,6,dt);
    if (G.monA<.55) drawOffice(t,dt,'a'); else drawCam(t,'a');
    if (G.monA>0&&G.monA<1){ fx.DARK=Math.max(fx.DARK,1-Math.abs(G.monA-.55)*2.2); fx.WARP=.8*(1-Math.abs(G.monA-.55)*2); }
    const cam=G.monA>=.55; Object.assign(fx,{ABR:(cam?1.5:.8)+G.danger*1.3+G.glitch*4,GRAIN:(cam?.09:.075)+G.danger*.03,CRT:cam?1:0,VIG:cam?1.35:1.05,PULSE:G.pulse,DESAT:G.out?.25:0}); fx.WARP=Math.max(fx.WARP,G.glitch*.8,G.danger>.88?.12:0); fx.DARK=Math.max(fx.DARK,G.dark); fx.FLASH=G.flash;
    G.maskA=clamp(G.maskA+(G.mask?dt*3.6:-dt*4.2),0,1); if (G.maskA>0&&G.monA<=0){ drawMask(t); fx.VIG=.9; fx.ABR=.8+G.glitch*2; fx.WARP=G.glitch*.5; post('b',t,fx); return; }
    if (G.face){ const F=G.face; F.t+=dt; if (F.t>F.d) G.face=null; else { u.gl.bindTexture; sprite(`j_${F.who}${F.f}`,'b',u.fb.a.t,{e:1.1,bg:.25,z:1.2,sx:(Math.random()-.5)*.04,sy:(Math.random()-.5)*.04,tint:.6,fit:cv.width<cv.height?'h':''}); post('b',t,fx); return; } }
  }
  post('a',t,fx);
}
function post(src,t,fx){ const u=GLX, w=u.fb.s.w, h=u.fb.s.h; u.draw('down','s',{t0:u.fb[src].t,D:[1.6/w,0],K:.42}); u.draw('down','u',{t0:u.fb.s.t,D:[0,1.6/h],K:0}); u.draw('post',null,{...fx,T:t%997,t0:u.fb[src].t,tB:u.fb.u.t,RES:[u.w,u.h]}); }
function lookLimit(){ const W=cv.width/Math.max(1,cv.height), vf=(W<1?52:46)*.5*DEG; return Math.max(6*DEG,68*DEG-Math.atan(Math.tan(vf)*W)); }

/* ---------- 10. INTERFACE ---------- */
const PAN=['#menu','#manual','#custom','#intro','#pause','#over','#win'];
function show(s){ PAN.forEach(x=>{ $(x).hidden=x!==s; }); document.body.classList.toggle('playing',s===null); }
const btns=$$('[data-act]');
btns.forEach(b=>{ const a=b.dataset.act, v=b.dataset.v?+b.dataset.v:undefined, hold=a==='lightL'||a==='lightR';
  b.addEventListener('contextmenu',e=>e.preventDefault());
  b.addEventListener('pointerdown',e=>{ e.preventDefault(); if (hold){ try{ b.setPointerCapture(e.pointerId); }catch(_){} act(a,true); } else act(a,v); });
  if (hold) for (const k of ['pointerup','pointercancel','lostpointercapture']) b.addEventListener(k,()=>act(a,false));
  b.addEventListener('keydown',e=>{ if (!hold&&(e.key==='Enter'||e.key===' ')){ e.preventDefault(); e.stopPropagation(); act(a,v); } }); });
let last$='';
function sync(force){
  const P=G.state==='play'; const cam=P&&G.monitor; document.body.classList.toggle('cams',cam); document.body.classList.toggle('blackout',P&&!!G.out); document.body.classList.toggle('masked',P&&G.mask); $('#maskBtn').hidden=!P||!!G.out||!lvl(E.silbon); document.body.classList.toggle('hasM',P&&lvl(E.silbon)>0);
  $('#hud').hidden=!P; $('#office').hidden=!P||cam; $('#cams').hidden=!cam; if (!P) { $('#sub').textContent=''; $('#red').textContent=''; return; }
  const p=Math.ceil(G.power), key=[clock(),p,G.usage,Math.round(G.noise*20),G.cam,Math.ceil(G.lureCD),G.doorL,G.doorR,G.vent,G.lightL,G.lightR,G.monitor,!!G.out,G.mask,E.silbon.safe,Object.keys(G.jam).join()].join('|');
  if (key!==last$||force){ last$=key; $('#clock').textContent=clock(); $('#nightN').textContent=G.night===7?'NUIT PERSO':'NUIT '+G.night; $('#pct').textContent=p+' %'; $('#bat').style.setProperty('--p',G.power/100); $('#hud').classList.toggle('low',p<=20);
    $$('#use i').forEach((x,i)=>x.classList.toggle('on',i<G.usage)); $('#use').dataset.l=G.usage; $('#noise').style.setProperty('--n',G.noise);
    for (const b of btns){ const a=b.dataset.act; if (a==='cam'){ const n=+b.dataset.v; b.classList.toggle('on',n===G.cam); b.classList.toggle('jam',!!G.jam[n]); } else if (a==='lure'){ b.disabled=!SPEAKER[G.cam]||G.lureCD>0||!!G.jam[G.cam]; $('#lureL').textContent=!SPEAKER[G.cam]?'pas de haut-parleur ici':G.lureCD>0?`recharge ${Math.ceil(G.lureCD)} s`:'attirer Le Corbeau ici · −2 %'; } else if (a==='mon') b.disabled=!!G.out; else if (a==='mask'){ b.classList.toggle('on',G.mask); b.classList.toggle('safe',G.mask&&E.silbon.ph==='in'&&E.silbon.safe); b.textContent=G.mask?'Enlever':'Masque'; b.setAttribute('aria-pressed',G.mask); } else if (a!=='hang'){ b.classList.toggle('on',!!G[a]); b.setAttribute('aria-pressed',!!G[a]); b.disabled=!!G.out; } }
    $('#camName').textContent=`CAM ${G.cam} · ${CAM[G.cam]}`; }
  // sous-titres
  let s=''; if (G.callT>0&&G.callT<1e8&&A.calls[G.night]){ const L=A.calls[G.night], c=L.find(x=>G.callT>=x[0]&&G.callT<x[1]+.35); if (c&&OPT.subs) s='— '+c[2]; if (G.callT>L[L.length-1][1]+1) G.callT=1e9; }
  if (!s&&G.capT>0&&OPT.subs) s=G.cap[0]==='«'?G.cap:'('+G.cap+')';
  if (!s&&VOX&&VOX.a<=0&&OPT.subs) s=(VOX.k[0]==='a'?'(Le Corbeau) ':'')+VOX.s;
  if ($('#sub').textContent!==s) $('#sub').textContent=s; $('#hang').hidden=!(G.callT>0&&G.callT<1e8)||cam;
  const r=G.redT>0?G.red:G.jam[G.cam]&&cam?'SIGNAL PERDU':''; if ($('#red').textContent!==r) $('#red').textContent=r; $('#hourMsg').hidden=!(G.hourMsg>0); if (G.hourMsg>0) $('#hourMsg').textContent=G.hour+' h';
  $('#rec').hidden=Math.sin(performance.now()/260)<0;
}
function over(){ if (G.state!=='over') return; const d=DEATH[G.why]; $('#overWho').textContent=d[0]; $('#overTip').textContent=d[1]; $('#overAt').textContent=(G.night===7?'Nuit perso':'Nuit '+G.night)+' · '+G.at; show('#over'); }
function start(n){ G.night=n; AU.create(); AU.wake(); G.test=$('#test').checked; $('#introN').textContent=n===6?'NUIT 6':n===7?'NUIT PERSO':'NUIT '+n; $('#introD').textContent=DATES[n]; $('#introT').textContent=INTRO[n]; show('#intro'); G.state='intro'; AU.stopLoops(); AU.play('dead',{v:.5,bus:'ui'}); clearTimeout(start.t); start.t=setTimeout(go,G.test?1400:4600); }
function go(){ clearTimeout(start.t); if (G.state==='intro') newNight(G.night); }
function menu(){ G.state='menu'; G.group=0; G.paused=false; AU.stopLoops(); AU.hang(); AU.loop('amb',.4,null,'ui'); nightsUI(); show('#menu'); sync(true); }
function setPause(p){ if (G.state!=='play'||G.paused===p) return; G.paused=p; G.lightL=G.lightR=false; show(p?'#pause':null); if (AU.c) (p?AU.c.suspend():AU.c.resume()).catch(()=>{}); }
function nightsUI(){ const best=store.get('best',0); $('#nights').innerHTML=[1,2,3,4,5,6].map(n=>{ const lock=n===6&&best<5; return `<button data-n="${n}" class="${n===G.night?'sel':''}" ${lock?'disabled title="Finissez la nuit 5"':''}>${n}${n<=best?'<em>✓</em>':''}</button>`; }).join('')+`<button data-n="7" class="wide ${G.night===7?'sel':''}">Perso</button>`; $('#nightD').textContent=DATES[G.night]; }
$('#nights').addEventListener('click',e=>{ const b=e.target.closest('[data-n]'); if (!b||b.disabled) return; G.night=+b.dataset.n; AU.wake(); AU.play('click',{v:.6,bus:'ui'}); nightsUI(); if (G.night===7) show('#custom'); });
$('#startBtn').addEventListener('click',()=>LOAD.ready&&start(G.night)); $('#intro').addEventListener('click',go);
$('#manBtn').addEventListener('click',()=>show('#manual')); $$('.back').forEach(b=>b.addEventListener('click',()=>show('#menu')));
$('#custGo').addEventListener('click',()=>start(7)); $$('#custom input').forEach((r,i)=>{ r.value=G.custom[i]; r.addEventListener('input',()=>{ G.custom[i]=+r.value; r.nextElementSibling.textContent=r.value; }); });
$('#retry').addEventListener('click',()=>start(G.night)); $('#nextBtn').addEventListener('click',()=>{ G.group=0; start(Math.min(6,G.night+1)); }); $$('.toMenu').forEach(b=>b.addEventListener('click',()=>{ if (AU.c) AU.c.resume().catch(()=>{}); menu(); }));
$('#pauseBtn').addEventListener('click',()=>setPause(true)); $('#resume').addEventListener('click',()=>setPause(false));
$$('.vol').forEach(r=>{ r.value=OPT.vol*100; r.addEventListener('input',()=>{ OPT.vol=r.value/100; store.set('vol',OPT.vol); AU.vol(OPT.vol); $$('.vol').forEach(x=>x.value=r.value); }); });
$('#calm').checked=OPT.calm; $('#calm').addEventListener('change',e=>{ OPT.calm=e.target.checked; store.set('calm',OPT.calm); });
document.addEventListener('visibilitychange',()=>{ if (document.hidden) setPause(true); });
window.__back=()=>{ if (G.state==='play') setPause(!G.paused); else if (!$('#manual').hidden||!$('#custom').hidden) show('#menu'); else if (G.state==='over'||G.state==='win') menu(); };
// Regard : souris au bord de l'écran, ou glisser du doigt. Toucher un objet de la pièce l'actionne.
let P0=null;
cv.addEventListener('pointerdown',e=>{ AU.wake(); P0={x:e.clientX,y:e.clientY,yaw:G.yawT,t:performance.now(),m:0,type:e.pointerType}; try{ cv.setPointerCapture(e.pointerId); }catch(_){} });
cv.addEventListener('pointermove',e=>{ const r=cv.getBoundingClientRect(); if (P0&&P0.type!=='mouse'){ const dx=e.clientX-P0.x; P0.m=Math.max(P0.m,Math.abs(dx)); if (P0.m>6){ G.drag=true; G.yawT=P0.yaw-dx/r.height*(r.width<r.height?52:46)*DEG*1.5; } } else if (e.pointerType==='mouse'&&!(E&&E.silbon.ph==='in')){ const x=(e.clientX-r.left)/r.width*2-1, y=(e.clientY-r.top)/r.height*2-1, a=Math.max(0,Math.abs(x)-.18)/.82; G.yawT=Math.sign(x)*Math.pow(a,1.15)*lookLimit()*1.02; G.pitchT=-y*.025; } });
const up=e=>{ G.drag=false; if (P0&&P0.m<=6&&performance.now()-P0.t<400&&G.state==='play'&&!G.monitor) tap(e); P0=null; }; cv.addEventListener('pointerup',up); cv.addEventListener('pointercancel',()=>{ P0=null; G.drag=false; });
function tap(e){ const r=cv.getBoundingClientRect(), W=r.width/r.height, f=Math.tan((W<1?52:46)*.5*DEG), x=((e.clientX-r.left)/r.width*2-1)*W*f, y=(1-(e.clientY-r.top)/r.height*2)*f, lo=(Math.atan2(x,1)+G.yaw)/DEG, la=Math.asin(y/Math.hypot(x,y,1))/DEG;
  if (lo>-57&&lo<-39&&la<20) act('doorL'); else if (lo>39&&lo<57&&la<20) act('doorR'); else if (lo>17&&lo<33&&la>8&&la<20) act('vent'); else if (Math.abs(lo)<7&&la>-16&&la<0) act('mon'); else if (lo>-37&&lo<-31&&la>-8&&la<12){ AU.play('kids1',{v:.35,az:-34}); G.noise=Math.min(1,G.noise+.05); } }
const KEYS={q:'lightL',e:'lightR'};
document.addEventListener('keydown',e=>{ if (e.repeat) return; const k=e.key.toLowerCase(); if (k==='p'||k==='escape'){ if (G.state==='play') setPause(!G.paused); return; } if (G.state==='intro'&&(k==='enter'||k===' ')) return go(); if (G.state!=='play') return;
  if (KEYS[k]) return act(KEYS[k],true); if (k==='a') act('doorL'); else if (k==='d') act('doorR'); else if (k==='g') act('vent'); else if (k==='f') act('mask'); else if (k===' '||k==='c'){ e.preventDefault(); act('mon'); } else if (k==='l') act('lure'); else if (k==='m') act('hang'); else if (k>='1'&&k<='7') act('cam',+k); else if (k==='arrowleft') look(-46); else if (k==='arrowright') look(46); else if (k==='arrowup'||k==='arrowdown') look(0); });
document.addEventListener('keyup',e=>{ const k=e.key.toLowerCase(); if (KEYS[k]) act(KEYS[k],false); });

/* ---------- 11. BOUCLE ---------- */
let last=0, acc=0, cnt=0, slow=0; window.__HA={G,get E(){return E},AU,GLX,LOAD,act,update,newNight,die,win,hallu,face,look,menu,start,CFG,silbonEnter,SB,TL,render,BB,MI,RA,AD,TROIS,G3,camOf,META,PLI,OUV,tension,DIR,get VOX(){return VOX}};
function frame(now){
  requestAnimationFrame(frame); const dt=Math.min(.1,Math.max(0,(now-last)/1000)); last=now;
  if (G.state==='load'){ const p=LOAD.done/LOAD.total; $('#startBtn').textContent=LOAD.ready?'Prendre son poste':`Rembobinage… ${Math.round(p*100)} %`; $('#startBtn').disabled=!LOAD.ready; if (LOAD.ready) G.state='menu'; if (!IMG.t_0||!IMG.t_0.ok) return; }
  if (G.state==='play'&&!G.paused){ update(dt); sync(); }
  if (!G.paused){ render(now/1000,dt); if (E&&G.state!=='play') sync(); }
  // qualité automatique : si l'appareil peine, on baisse la définition
  acc+=dt; if (++cnt===45){ const m=acc/cnt; acc=cnt=0; if (m>.030&&G.state==='play'){ if (++slow>=2&&GLX.scale>.45){ GLX.scale=Math.max(.45,GLX.scale*.8); slow=0; } } else slow=0; }
}
nightsUI(); show('#menu');
if (!GLX.init()){ $('#startBtn').textContent='WebGL indisponible'; $('#startBtn').disabled=true; $('#noGL').hidden=false; } else { requestAnimationFrame(frame); loadAll(); }
