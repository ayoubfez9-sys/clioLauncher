"""Bruitages et ambiances synthétisés hors ligne, avec réverbération et niveaux mesurés."""
import numpy as np, soundfile as sf, os
from scipy.signal import butter,sosfilt,fftconvolve,lfilter
SR=32000; rs=np.random.RandomState(7); PI2=2*np.pi
n_=lambda T:int(T*SR); tt=lambda T:np.arange(n_(T))/SR; N=lambda T:rs.randn(n_(T))
lp=lambda x,f,o=2:sosfilt(butter(o,f,fs=SR,output='sos'),x); hp=lambda x,f,o=2:sosfilt(butter(o,f,'highpass',fs=SR,output='sos'),x); bp=lambda x,a,b,o=2:sosfilt(butter(o,[a,b],'bandpass',fs=SR,output='sos'),x)
def ir(T,f=3500,seed=0,pre=.012):
    n=n_(T); r=np.random.RandomState(seed).randn(n)*np.exp(-6.9*np.arange(n)/n); r=lp(r,f); e=np.zeros(n)
    for k in range(9): e[int((.007+.011*k*(1+.3*np.sin(k*9)))*SR)]+=.7**k*3
    r=r/np.sqrt((r**2).sum())+e/12; return np.concatenate([np.zeros(n_(pre)),r])
IR={k:ir(*v) for k,v in dict(room=(.5,5000,1),hall=(1.9,2800,2),big=(3.2,2200,3),duct=(1.1,1800,4),plate=(2.2,7000,5)).items()}
def rev(x,k='hall',wet=.4,tail=None):
    h=IR[k]; y=fftconvolve(np.concatenate([x,np.zeros(len(h) if tail is None else n_(tail))]),h)[:len(x)+(len(h) if tail is None else n_(tail))]*wet; y[:len(x)]+=x; return y
def res(x,f,q): w=PI2*f/SR; r=np.exp(-w/(2*q)); return lfilter([1-r],[1,-2*r*np.cos(w),r*r],x)
def modal(T,fs,ds,am,ex=None):
    t=tt(T); y=np.zeros(len(t)); 
    for f,d,a in zip(fs,ds,am): y+=a*np.sin(PI2*f*t+rs.rand()*6)*np.exp(-t/d)
    return y
def put(y,x,at,g=1): i=n_(at); m=min(len(x),len(y)-i); y[i:i+m]+=x[:m]*g if m>0 else 0
def fade(x,a=.003,b=.02): x=x.copy(); k=n_(a); x[:k]*=np.linspace(0,1,k); k=n_(b); x[-k:]*=np.linspace(1,0,k); return x
def save(k,x,pk=.8): x=fade(np.asarray(x)); x=x-lp(x,18,1); x=x/np.abs(x).max()*pk; sf.write(f'out/{k}.wav',x,SR); print(k,round(len(x)/SR,2),end=' · ')
def loop(k,f,T,pk=.5):   # f(T total) périodique -> on recouvre la fin et le début
    x=f(T+2.0); a=x[:n_(T)].copy(); m=n_(2.0); w=np.linspace(0,1,m); a[:m]=a[:m]*np.sqrt(w)+x[n_(T):n_(T)+m]*np.sqrt(1-w); y=np.concatenate([a,a[:n_(.3)]]); y=y/np.abs(y).max()*pk; sf.write(f'out/{k}.wav',y,SR); print(k,'boucle',T,end=' · ')
slow=lambda T,f,s=0:np.interp(np.arange(n_(T)),np.linspace(0,n_(T),int(T*f)+3),np.random.RandomState(s).rand(int(T*f)+3))
# ---- ambiances
def amb(T):
    t=tt(T); y=lp(N(T),130)*2.2*(.6+.5*slow(T,.3,1)); y+=bp(N(T),240,900)*.055*(.5+slow(T,.25,2)); y+=.020*np.sin(PI2*50*t)+.034*np.sin(PI2*100*t)*(.8+.2*slow(T,1,3))+.010*np.sin(PI2*300*t)
    for i in range(int(T/6)): put(y,rev(modal(2.5,[41+rs.rand()*14,63,97],[1.2,.8,.5],[1,.5,.2])*np.minimum(1,tt(2.5)*6),'big',1.2),rs.rand()*(T-7),.10)
    for i in range(int(T/9)): f=rs.uniform(180,420); d=1.6; tq=tt(d); g=np.sin(PI2*np.cumsum(f*(1+.10*np.sin(tq*2.2+rs.rand()*6)))/SR)*np.sin(np.pi*tq/d)**2*(1+.6*np.sign(np.sin(PI2*23*tq))); put(y,rev(bp(g,150,1500),'big',1.6),rs.rand()*(T-6),.022)
    return y
loop('amb',amb,26,.42)
def tens(T):   # cordes frottées dissonantes, montée lente
    t=tt(T); y=np.zeros(len(t))
    for i,f in enumerate((110,116.6,164.8,174.7,233.2,246.9,349.5)):
        w=1+.004*np.sin(PI2*(.11+.03*i)*t+i)+.0025*(slow(T,7,20+i)-.5)*2; ph=np.cumsum(f*w)/SR; s=((ph%1)*2-1)+.35*N(T)*(.4+.6*slow(T,9,40+i)); y+=bp(s,f*.8,f*7)*(.25+slow(T,.35,60+i))*(.9**i)
    return rev(y,'big',.9,0)*1.0
loop('tens',tens,18,.5)
def shep(T):
    t=tt(T); y=np.zeros(len(t))
    for i in range(8): x=((i+t/T*8/1.0*0+ (t/18))/8)%1; f=34*2**(x*8*.95); y+=np.sin(PI2*np.cumsum(f)/SR)*np.exp(-((x-.45)/.19)**2/2)
    return y
loop('stat',lambda T:(hp(N(T),900)*(.55+.45*slow(T,14,5))+(rs.rand(n_(T))<.0012)*rs.randn(n_(T))*5+.12*np.sin(PI2*15625/2*tt(T))),7,.5)
loop('buzz',lambda T:bp(np.sign(np.sin(PI2*50*tt(T)))+.8*np.sign(np.sin(PI2*100*tt(T)+.4))+.25*N(T),180,3800)*(.75+.25*slow(T,18,8)),5,.4)
def crawl(T):
    y=np.zeros(n_(T))
    for i in range(int(T*8.5)): m=rs.randint(2,5); q=rs.rand()*(T-.5); [put(y,fade(bp(N(.03+.03*rs.rand()),rs.uniform(1500,2600),rs.uniform(3200,6500))*np.hanning(n_(.03+.03*0)+0)[0:0].size*0+0 if False else bp(N(.045),rs.uniform(1300,2400),rs.uniform(3200,6500))*np.exp(-tt(.045)*55),.002,.01),q+j*.055,rs.uniform(.3,1)) for j in range(m)]
    for i in range(int(T*2.2)): put(y,modal(.35,[190,318,455,840],[.09,.07,.05,.03],[1,.7,.5,.3])*.5,rs.rand()*(T-.5),rs.uniform(.2,.7))
    return rev(y,'duct',1.0,0)
loop('crawl',crawl,6,.6)
def breath(T):
    y=np.zeros(n_(T)); q=.1
    while q<T-2.7:
        a=N(1.15)*np.sin(np.pi*tt(1.15)/1.15)**1.4; b=N(1.35)*np.sin(np.pi*np.minimum(1,tt(1.35)/1.35)**.6)**1.2
        put(y,res(a,620,5)*2+res(a,1700,7)*1.1+bp(a,300,3000)*.10,q,.7); gr=1+.8*np.sign(np.sin(PI2*np.cumsum(27+6*slow(1.35,6,int(q*10)))/SR)); put(y,(res(b,430,5)*2.4+res(b,1150,6)*1.2+lp(b,260)*.8)*gr,q+1.2,1); q+=2.95
    return rev(y,'room',.35,0)
loop('breath',breath,8.85,.6)
# ---- impacts
def slam(o=1): x=modal(1.4,[58,92,147,231,388,612,1190,2230],[.20,.28,.34,.30,.22,.17,.10,.06],[1.6,1.1,.9,.8,.5,.4,.25,.15]); x[:n_(.09)]+=N(.09)*np.exp(-tt(.09)*42)*2.2; put(x,bp(N(.5),1400,5200)*np.exp(-tt(.5)*7),.02,.12); return rev(x,'hall',.55)
rail=lambda T:bp(N(T),500,3600)*(.5+.5*np.sign(np.sin(PI2*np.cumsum(np.linspace(26,64,n_(T)))/SR)))*np.linspace(.4,1,n_(T))
x=np.zeros(n_(1.7)); put(x,rail(.17),0,.42); y=slam(); z=np.zeros(n_(.16)+len(y)); z[:n_(.17)]+=rail(.17)*.4; put(z,y,.16); save('door',z,.85)
z=np.zeros(n_(2.2)); put(z,rail(.24)[::-1],.03,.45); put(z,modal(.5,[120,205,410],[.06,.07,.04],[1,.7,.4]),0,.7); put(z,modal(.6,[95,170,330],[.10,.09,.05],[1,.7,.4]),.26,.8); save('open',rev(z,'hall',.4,.6),.6)
z=np.zeros(n_(1.0)); put(z,bp(N(.13),900,4800)*np.linspace(.2,1,n_(.13)),0,.35); put(z,modal(.8,[210,345,560,905,1480],[.10,.12,.10,.07,.04],[1,.9,.7,.5,.3]),.12); save('vent',rev(z,'duct',.5,.5),.7)
bang=lambda s:np.concatenate([rev(modal(1.5,np.array([44,71,118,189,302,505])*s,[.32,.34,.30,.24,.18,.12],[2,1.5,1,.8,.6,.4])+np.concatenate([N(.06)*np.exp(-tt(.06)*60)*2,np.zeros(n_(1.5)-n_(.06))]),'hall',.7)])
z=np.zeros(n_(4.6)); [put(z,bang(s),q,g) for q,s,g in ((0,1,1),(.62,.95,.85),(1.08,1.06,1.1))]; save('bang',z,.95)
def stepf(lowf,m): x=modal(.5,[lowf,lowf*1.7,lowf*2.9],[.09,.07,.04],[1.5,.8,.4]); x+=np.concatenate([lp(N(.12),420)*np.exp(-tt(.12)*26)*2,np.zeros(n_(.5)-n_(.12))]); put(x,bp(N(.10),1800,5200)*np.sin(np.pi*tt(.10)/.10),.05,.10*m); return x
servo=lambda T,a,b:bp(np.sign(np.sin(PI2*np.cumsum(np.linspace(a,b,n_(T))*(1+.02*slow(T,20,3)))/SR))+.4*N(T),300,3300)*np.sin(np.pi*tt(T)/T)**.6
z=np.zeros(n_(3.4)); [ (put(z,stepf(46+3*rs.randn(),1),q,1.1),put(z,servo(.32,240,410),q-.30,.05)) for q in (.35,1.12,1.93)]; save('steps',rev(z,'hall',.75),.8)
z=np.zeros(n_(2.6)); [put(z,modal(.16,[1900,3120,4700,310],[.012,.010,.007,.03],[1,.8,.5,.9]),q,g) for q,g in ((0.05,.8),(.58,1),(1.06,.9),(1.62,.7))]; save('heels',rev(z,'hall',1.0),.55)
def creak(T,a,b): k=np.cumsum(np.linspace(a,b,n_(T))*(.6+.9*slow(T,5,9)))/SR; pl=(np.diff(np.floor(k),prepend=0)>0)*1.0; x=pl*(.5+rs.rand(len(pl))); return res(x,430,14)*3+res(x,890,16)*2.4+res(x,1710,14)*1.3
save('creak',rev(creak(1.7,38,130)*np.sin(np.pi*tt(1.7)/1.7)**.5,'hall',.8),.5)
save('click',modal(.09,[1450,2300,3900],[.008,.006,.004],[1,.7,.5])+np.concatenate([np.zeros(n_(.04)),modal(.05,[1100,1900],[.006,.005],[.6,.4])]),.45)
z=np.concatenate([bp(N(.20),700,9000)*np.exp(-tt(.20)*9),np.zeros(n_(.1))]); z+=.25*np.sin(PI2*np.cumsum(np.linspace(200,60,len(z)))/SR); save('zap',z,.5)
z=np.zeros(n_(.9)); put(z,modal(.4,[70,130,260],[.07,.06,.04],[1.5,1,.6]),0); put(z,np.sin(PI2*np.cumsum(np.linspace(1800,7600,n_(.7)))/SR)*np.exp(-tt(.7)*3.5),.04,.10); put(z,hp(N(.45),1200)*np.exp(-tt(.45)*6),.03,.35); save('monup',rev(z,'room',.3),.55)
z=np.zeros(n_(.6)); put(z,hp(N(.10),1500)*np.exp(-tt(.10)*30),0,.4); put(z,np.sin(PI2*np.cumsum(np.linspace(5200,300,n_(.22)))/SR)*np.exp(-tt(.22)*9),0,.18); put(z,modal(.4,[82,150],[.06,.05],[1.4,.8]),.05); save('mondn',rev(z,'room',.3),.5)
z=np.zeros(n_(1.2)); put(z,modal(.12,[950,1700,2900],[.01,.008,.006],[1,.7,.5]),0); put(z,bp(np.sign(np.sin(PI2*100*tt(.35)))+.5*N(.35),300,4500)*(rs.rand(n_(.35))<.6)*np.exp(-tt(.35)*5),.03,.22); save('lamp',z,.45)
hb=lambda:modal(.6,[47,62,88],[.09,.07,.05],[2,1.2,.6])*np.minimum(1,tt(.6)*90); z=np.zeros(n_(.95)); put(z,hb(),0); put(z,hb(),.27,.72); save('heart',lp(z,190),.8)
z=np.zeros(n_(6.2)); f=np.concatenate([np.linspace(1,.03,n_(3.2))**1.6]); s_=np.zeros(n_(3.2)); 
for h in (1,2,3,5,7): s_+=np.sin(PI2*np.cumsum(100*h*f)/SR)/h
put(z,s_*np.linspace(1,.2,len(s_)),.0,.8); put(z,slam(),.02,.9); put(z,bp(N(.5),1500,8000)*(rs.rand(n_(.5))<.25)*np.exp(-tt(.5)*4),.05,.8); [put(z,modal(1,[60,113],[.2,.15],[1,.6]),q,.5) for q in (1.1,1.9,2.6)]; save('down',rev(z,'big',.5),.9)
z=np.zeros(n_(4.2)); [put(z,(np.sum([np.sin(PI2*f*tt(1.55))*(np.sin(PI2*22*tt(1.55))>0) for f in (1390,1745)],0)*np.minimum(1,tt(1.55)*200)),q,.5) for q in (.0,2.3)]; save('ring',rev(z,'room',.5),.5)
z=np.zeros(n_(.25)); put(z,modal(.2,[210,480,1300,2700],[.03,.02,.01,.008],[1,.8,.6,.4]),0); put(z,modal(.15,[260,900,2100],[.02,.012,.008],[.7,.6,.4]),.05); save('pick',z,.5)
# ---- stingers
def sting(T=2.6):
    y=np.zeros(n_(T)); 
    for i,f in enumerate((233,247,311,330,466,494,659,698)): ph=np.cumsum(f*(1+.012*np.sin(PI2*6.5*tt(T)+i))*np.linspace(1.03,.97,n_(T)))/SR; y+=bp((ph%1)*2-1+.25*N(T),f*.9,min(9000,f*9))
    y*=np.minimum(1,tt(T)*180)*np.exp(-tt(T)*1.7); put(y,modal(1.8,[34,51,69],[.6,.5,.3],[3,2,1]),0,3.0); return rev(y,'plate',.5)
save('sting',sting(),.85)
r_=np.concatenate([(hp(N(1.0),400)*np.linspace(0,1,n_(1.0))**3)+.8*np.sin(PI2*np.cumsum(np.linspace(90,900,n_(1.0))**1)/SR)*np.linspace(0,1,n_(1.0))**2,np.zeros(n_(.02))]); save('whoosh',np.concatenate([r_,slam()*2.0]),.8)
# ---- boîte à musique de Bobo (air original, mineur, qui ralentit)
def mb(notes,st,det=0,slowdown=0,oct_=1):
    T=sum(d for _,d in notes)*st*(1+slowdown)+2.5; y=np.zeros(n_(T)); q=.05; k=0
    for f,d in notes:
        if f: u=q/T; g=2**((f-69)/12)*440*oct_*(1+det*np.sin(q*2.1)*.01)*(1-slowdown*.10*u); put(y,modal(1.9,[g,g*2.76,g*5.4,g*8.9],[.75,.30,.10,.05],[1,.32,.12,.05])*np.minimum(1,tt(1.9)*700),q,1); put(y,modal(.03,[3100,5200],[.004,.003],[1,.6]),q,.10)
        q+=d*st*(1+slowdown*q/T)
    return y
A=[(76,1),(74,1),(72,1),(71,1),(72,1),(69,2),(0,1),(69,1),(72,1),(76,1),(77,1),(76,1),(74,2),(0,1),(74,1),(72,1),(71,1),(69,1),(71,1),(68,2),(64,1),(69,1),(71,1),(72,1),(71,1),(69,3),(0,1)]
save('mbox',rev(mb(A,.27,1.2,.55),'hall',.7),.6)
J=[(72,1),(76,1),(79,1),(84,2),(79,1),(81,1),(84,1),(79,2),(76,1),(72,1),(74,1),(76,1),(74,2),(0,.5)]; t=mb(J,.17,1.6,0); org=np.zeros(len(t)); q=.05
for f,d in J: g=2**((f-69)/12)*440; put(org,np.sum([np.sin(PI2*g*h*tt(d*.17))/h for h in (.5,1,2,3)],0)*np.sin(np.pi*tt(d*.17)/(d*.17))**.3,q,.35); q+=d*.17
save('jingle',rev(bp(t*.8+org,250,4200),'big',.8),.6)
hum=[(64,3),(67,1),(66,2),(64,2),(62,2),(64,4),(59,3),(60,1),(64,2),(63,4)]; y=np.zeros(n_(sum(d for _,d in hum)*.36+1)); q=.1; ph=0
for f,d in hum: T=d*.36+.12; g=2**((f-69)/12)*440*(1+.011*np.sin(PI2*5.1*tt(T))*np.minimum(1,tt(T)*2)); src=np.sum([np.sin(np.cumsum(PI2*g*h/SR))/h**1.9 for h in range(1,8)],0)+.05*N(T); put(y,(res(src,320,4)*2+res(src,1050,9)*.6)*np.sin(np.pi*np.minimum(1,tt(T)/T))**.4,q); q+=d*.36
save('hum',rev(y,'hall',1.1),.5)
# ---- rires, applaudissements en boîte
def laugh(p,T=2.6):
    y=np.zeros(n_(T)); q=.05; f0=p
    while q<T-.4: d=.085; g=f0*(1+.25*np.sin(np.pi*tt(d)/d)); s=((np.cumsum(g)/SR)%1)*2-1+.5*N(d); put(y,(res(s,780,6)*2+res(s,1250,7)*1.4+res(s,2700,8)*.7)*np.sin(np.pi*tt(d)/d),q,.6+.4*rs.rand()); q+=.145+.03*rs.rand(); f0*=.985
    return y
y=np.zeros(n_(2.8)); [put(y,laugh(p),o,g) for p,o,g in ((310,0,1),(395,.05,.8),(265,.09,.8),(440,.12,.5))]; save('giggle',rev(y,'big',.9),.55)
save('laugh',rev(np.tanh(laugh(98,3.0)*3)*.5+bp(N(3.0),800,5000)*.02,'plate',.5),.6)
y=np.zeros(n_(4.0)); [put(y,bp(N(.03),rs.uniform(700,1500),rs.uniform(2200,4200))*np.exp(-tt(.03)*110),rs.rand()*3.5*(.3+.7*rs.rand()),rs.uniform(.3,1)) for _ in range(900)]; y*=np.minimum(1,tt(4)*3)*np.minimum(1,(4-tt(4))*1.2); save('clap',rev(bp(y,300,4200),'big',.35),.5)
# ---- cris
F=np.load('scr_f.npy'); Mx=np.load('scr_m.npy'); 
def grab(x,r,T): n=n_(T); i=(np.arange(n)*r*24000/SR)+3000; L=len(x)-6000; return np.interp(3000+(i-3000)%L,np.arange(len(x)),x)
T=1.9; t=tt(T); envs=lambda a,b,p=1:np.minimum(1,t*a)*np.clip((T-t)*b,0,1)**p
rough=lambda f,d=.9:1-d*.5+d*.5*np.sign(np.sin(PI2*np.cumsum(f*(1+.2*slow(T,12,int(f))))/SR))
boom=np.zeros(n_(T)); put(boom,modal(1.6,[31,47,66],[.7,.45,.3],[3,2,1.2]),0); boom[:n_(.05)]+=N(.05)*3
def shriek(f0,f1,det,seed,q=7,fm=((900,1),(1500,.9),(2900,.8),(4100,.5))):
    r=slow(T,30,seed); f=(f0+(f1-f0)*np.minimum(1,t*7)*np.exp(-t*.35))*(1+.10*(r-.5))*(1+.03*np.sin(PI2*11*t)); s=np.zeros(len(t)); 
    for d in det: s+=((np.cumsum(f*d)/SR)%1)*2-1
    s=s/len(det)+.6*N(T); return sum(res(s,a,q)*g*3 for a,g in fm)
def mix(*p): y=sum(a*g for a,g in p); y=np.tanh(y/np.sqrt((y**2).mean())*1.5); y=y*envs(400,2.2); return rev(y*.9,'plate',.28)[:n_(2.6)]
nz=lambda x:x/np.sqrt((x**2).mean())
save('scr_bobo',mix((nz(shriek(62,118,(1,.503,1.497,1.01),1,5,((420,1.4),(860,1.2),(2300,.8),(3400,.6))))*rough(31),1.1),(nz(shriek(480,840,(1,1.013),2,16,((1230,1),(2470,.9),(3710,.7))))*rough(47),.55),(nz(grab(Mx,.62,T))*rough(24),.7),(boom,.9)),1)
save('scr_mira',mix((nz(shriek(620,1180,(1,1.007,1.5),3,9))*rough(69),1.0),(nz(grab(F,1.75,T))*rough(43),.95),(nz(grab(F,.86,T)),.45),(boom,.7)),1)
def chirps(): 
    y=np.zeros(n_(T)); q=0
    while q<T-.2: d=rs.uniform(.05,.13); a=rs.uniform(1900,3300); g=np.linspace(a,a*rs.uniform(1.15,1.7),n_(d)); s=np.sign(np.sin(PI2*np.cumsum(g)/SR))+.5*N(d); put(y,bp(s,1500,8500)*np.sin(np.pi*tt(d)/d)**.4,q,1); q+=d*rs.uniform(.55,.95)
    return y
save('scr_rat',mix((nz(chirps()),1.0),(nz(shriek(1050,2050,(1,1.02),4,8,((2100,1),(3300,1),(5200,.6))))*rough(83),.75),(nz(shriek(120,240,(1,.51),5,5))*rough(38),.55),(boom,.6)),1)
sweep=np.sin(PI2*np.cumsum(1000*(1+.35*np.sign(np.sin(PI2*9*t))))/SR); save('scr_audi',mix((nz(grab(Mx,1.18,T))*rough(50),1.0),(nz(grab(Mx,.59,T))*rough(25),.7),(nz(hp(N(T),800))*(.4+.6*(slow(T,22,9)>.5)),.55),(nz(np.sign(sweep)),.28),(boom,.9)),1)
y=np.zeros(n_(5)); z=modal(4.6,[36,54,73,109],[1.6,1.2,.8,.5],[2,1.6,1,.5]); put(y,z,0); put(y,hp(N(4.6),700)*np.exp(-tt(4.6)*1.2),.0,.10); save('dead',rev(y,'big',.6),.8)
for k,g in enumerate((0,5,9)): pass
bell=lambda f:modal(4,[f,f*2.0,f*2.76,f*.5,f*5.4],[1.6,1.0,.5,1.9,.25],[1,.5,.35,.5,.12])*np.minimum(1,tt(4)*400)
y=np.zeros(n_(9.5)); [put(y,bell(f),i*.92) for i,f in enumerate((659.3,523.3,587.3,392.0,392.0,587.3))]; save('chime',rev(y,'big',.6),.6)
save('sparks',rev(sum((lambda z:(put(z,hp(N(.03),2500)*np.exp(-tt(.03)*90),rs.rand()*.5,rs.uniform(.3,1)),z)[1])(np.zeros(n_(.8))) for _ in range(26)),'room',.3),.6)
print()
