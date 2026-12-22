import re
src=open('sfx.py').read(); exec(src[:src.index('# ---- ambiances')])            # outils (réverbération, filtres, save…)
SRV=24000
def whistle(slow_=1.0,seed=1):
    """sifflement humain : do ré mi fa sol la si, puis il retombe"""
    r=np.random.RandomState(seed); N_=[(1046.5,.40),(1174.7,.34),(1318.5,.34),(1396.9,.34),(1568,.40),(1760,.46),(1975.5,1.25)]; T=sum(d for _,d in N_)*slow_+.9; n=n_(T); f=np.zeros(n); a=np.zeros(n); q=.05; prev=None
    for i,(g,d) in enumerate(N_):
        d*=slow_; i0,i1=n_(q),n_(q+d); m=i1-i0; x=np.linspace(0,1,m); gl=np.minimum(1,x*d/.055); base=(prev or g*.97)+(g-(prev or g*.97))*gl**.6
        if i==6: base=base*(1-.075*np.clip((x-.42)/.58,0,1)**1.7)
        f[i0:i1]=base; en=np.minimum(1,x*d/.030)*np.minimum(1,(1-x)*d/(.06 if i<6 else .42)); a[i0:i1]=en*(.62+.06*i); prev=g; q+=d+.018
    f[f==0]=np.interp(np.where(f==0)[0],np.where(f>0)[0],f[f>0]); t=np.arange(n)/SR; sl=np.interp(np.arange(n),np.linspace(0,n,int(T*9)+3),r.rand(int(T*9)+3))-.5
    f=f*(1+.0065*np.sin(PI2*5.3*t)*np.clip(t-.8,0,1)+.006*sl); ph=PI2*np.cumsum(f)/SR; y=np.sin(ph)+.055*np.sin(2*ph)+.018*np.sin(3*ph); br=r.randn(n); nb=np.zeros(n)
    for i0 in range(0,n-1024,512): fc=f[i0+512]; seg=br[i0:i0+1024]*np.hanning(1024); F_=np.fft.rfft(seg); w=np.exp(-((np.fft.rfftfreq(1024,1/SR)-fc)/170)**2)+.10*np.exp(-((np.fft.rfftfreq(1024,1/SR)-2*fc)/500)**2); nb[i0:i0+1024]+=np.fft.irfft(F_*w,1024)
    y=y*(1+.18*sl)+nb*.20/ (np.std(nb)+1e-9)*.5+hp(br,3000)*.012; return y*a
w=whistle(); 
# fort et sec = il est loin ; à peine audible, étouffé et plein d'écho = il est tout près
save('sil1',rev(w*1.0,'room',.18,.6),.80)
save('sil2',rev(lp(whistle(1.05,2),5200),'hall',.65),.60)
save('sil3',rev(lp(whistle(1.12,3),3000)*.45,'big',1.5),.45)
save('sil4',rev(lp(whistle(1.22,4),2300)*.22,'big',2.3),.40)
import sherpa_onnx
exec(open('voix.py').read().split("CALLS={")[0].split('SR=24000')[0]); 
from scipy.signal import resample_poly
def up(x): return resample_poly(x,4,3)
def clack(seed,g=1): r=np.random.RandomState(seed); z=np.zeros(n_(.9)); [put(z,modal(.22,[r.uniform(620,900),r.uniform(1300,1700),r.uniform(2400,3100),r.uniform(3900,4600)],[.030,.022,.014,.008],[1,.8,.55,.3]),q,k) for q,k in ((0,1),(.055+r.rand()*.02,.45),(.12+r.rand()*.05,.25))]; return z*g
import types; vx={}
import subprocess
def split3():
    best=None
    for tx in ("Un. Deux. Trois.","Un, … deux, … trois.","Un. Deux. Trois."):
        x=say('tom',tx,.85); e=np.convolve(np.abs(x),np.ones(700)/700,'same'); th=e.max()*.10; on=e>th; ed=np.flatnonzero(np.diff(np.concatenate([[0],on.astype(int),[0]]))); seg=[(ed[i],ed[i+1]) for i in range(0,len(ed),2)]
        m=[seg[0]]
        for p,q in seg[1:]:
            if p-m[-1][1]<24000*.07: m[-1]=(m[-1][0],q)
            else: m.append((p,q))
        m=[z for z in m if z[1]-z[0]>24000*.09]
        if len(m)==3: best=[x[max(0,p-900):q+1500] for p,q in m]; print('coupe',[round((q-p)/24000,2) for p,q in m]); break
    return best
W3=split3()
for i,(k,x) in enumerate(zip(('n1','n2','n3'),W3)):
    sf.write('/tmp/a.wav',x,24000); subprocess.run(['ffmpeg','-y','-loglevel','error','-i','/tmp/a.wav','-af','atempo=0.72','/tmp/b.wav']); x,_=sf.read('/tmp/b.wav'); x=np.interp(np.arange(int(len(x)/.86))*.86,np.arange(len(x)),x); y=up(x); y=y/np.abs(y).max(); t=np.arange(len(y))/SR; y=y*(1+.10*np.sin(PI2*26*t))+bp(rs.randn(len(y)),900,4800)*.035*np.convolve(np.abs(y),np.ones(600)/600,'same'); y=np.tanh(fade(y,.01,.05)*1.3)
    z=np.zeros(len(y)+n_(.75)); put(z,clack(20+i,.55),0); put(z,y*.95,.50); save(k,rev(z,'room',.14),.9)
z=np.zeros(n_(3.2)); r=np.random.RandomState(4)
for q in np.sort(r.rand(34)*2.6): put(z,clack(int(r.rand()*9999),r.uniform(.15,.7)),q)
for q in (.2,1.15,2.1): put(z,bp(N(.55),180,1300)*np.sin(np.pi*tt(.55)/.55)**.7,q,.30); put(z,modal(.4,[52,88,160],[.08,.06,.04],[1.4,.8,.4]),q+.45,.8)
save('bones',rev(z,'room',.4),.7)
z=np.zeros(n_(2.0)); put(z,modal(.7,[46,74,130],[.13,.10,.06],[2,1.2,.6]),.0,1); [put(z,clack(300+i,r.uniform(.2,.8)),.02+r.rand()*.35) for i in range(16)]; put(z,bp(N(.5),200,1600)*np.exp(-tt(.5)*7),.0,.5); save('sackdrop',rev(z,'room',.4),.75)
z=np.zeros(n_(.8)); put(z,bp(N(.30),300,2600)*np.sin(np.pi*tt(.30)/.30),0,.8); put(z,modal(.2,[130,240],[.04,.03],[1,.6]),.22,.7); save('maskon',z,.55); save('maskoff',z[::-1][n_(.2):],.5)
def mbre(T):
    y=np.zeros(n_(T)); q=.15
    while q<T-2.0: put(y,(bp(N(.95),350,1500)*1.0+bp(N(.95),1800,3600)*.25)*np.sin(np.pi*tt(.95)/.95)**1.3,q,.55); put(y,(lp(N(1.05),900)*1.4+bp(N(1.05),600,1700)*.5)*np.sin(np.pi*np.minimum(1,tt(1.05)/1.05)**.55),q+1.0,.75); q+=2.25
    return lp(rev(y,'room',.25,0),2600)
loop=eval('lambda:0'); 
def loopw(k,f,T,pk): x=f(T+2.0); a=x[:n_(T)].copy(); m=n_(2.0); w_=np.linspace(0,1,m); a[:m]=a[:m]*np.sqrt(w_)+x[n_(T):n_(T)+m]*np.sqrt(1-w_); y=np.concatenate([a,a[:n_(.3)]]); sf.write(f'out/{k}.wav',y/np.abs(y).max()*pk,SR); print(k)
loopw('mbreath',mbre,9.0,.55)
T=1.9; t=tt(T); f=1046*2**(np.clip(t*3.2,0,1)*1.35)*(1+.06*np.sin(PI2*13*t)*np.clip(t*3-.5,0,1)); ph=PI2*np.cumsum(f)/SR; wh=np.tanh((np.sin(ph)+.6*np.sin(1.507*ph)+.5*np.sin(.5*ph))*2.2)+.5*N(T); Mx=np.load('scr_m.npy'); F=np.load('scr_f.npy')
def grab(x,r_,T): n=n_(T); i=(np.arange(n)*r_*24000/SR); L=len(x)-6000; return np.interp(3000+i%L,np.arange(len(x)),x)
ro=lambda f_:1-.45+.45*np.sign(np.sin(PI2*f_*t)); nz=lambda x:x/np.sqrt((x**2).mean()); boom=np.zeros(n_(T)); put(boom,modal(1.6,[31,47,66],[.7,.45,.3],[3,2,1.2]),0); bo=np.zeros(n_(T)); [put(bo,clack(700+i,r.uniform(.3,1)),r.rand()*1.3) for i in range(40)]
y=nz(bp(wh,700,9000))*ro(61)*1.0+nz(grab(Mx,.80,T))*ro(37)*.85+nz(grab(F,1.45,T))*ro(53)*.6+boom*.8+nz(bo)*.45; y=np.tanh(y/np.sqrt((y**2).mean())*1.5)*np.minimum(1,t*400)*np.clip((T-t)*2.2,0,1); save('scr_silbon',rev(y*.9,'plate',.28)[:n_(2.6)],1)
