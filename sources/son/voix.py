"""Voix : TTS français puis traitement (téléphone, chuchotement LPC, téléviseur)."""
import numpy as np, sherpa_onnx, json, os, soundfile as sf
from scipy.signal import butter,sosfilt,sosfiltfilt,resample_poly,fftconvolve,lfilter
T='/home/claude/tts/vits-piper-fr_FR-'
def tts(v):
    d=T+v+'-medium/'; m=d+f'fr_FR-{v}-medium.onnx'
    return sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(vits=sherpa_onnx.OfflineTtsVitsModelConfig(model=m,tokens=d+'tokens.txt',data_dir=d+'espeak-ng-data',noise_scale=.75,noise_scale_w=.95),num_threads=1)))
V={'tom':tts('tom'),'siwis':tts('siwis')}
def say(v,t,speed=1.0):
    a=V[v].generate(t,sid=0,speed=speed); x=np.array(a.samples,np.float32); sr=a.sample_rate
    if sr!=24000: from math import gcd; g=gcd(sr,24000); x=resample_poly(x,24000//g,sr//g)
    i=np.where(np.abs(x)>.01)[0]; x=x[max(0,i[0]-300):i[-1]+1200]; return x/np.abs(x).max()*.8
SR=24000; rs=np.random.RandomState(1)
bp=lambda x,a,b,n=4:sosfilt(butter(n,[a,b],'bandpass',fs=SR,output='sos'),x)
def pitch(x,r):  # vitesse+hauteur
    n=int(len(x)/r); return np.interp(np.arange(n)*r,np.arange(len(x)),x)
def phone(x,noise=.012):
    y=bp(x,320,3200); y=np.tanh(y*2.6)*.6; n=bp(rs.randn(len(y)),300,3300)*noise; cr=(rs.rand(len(y))<.00035)*rs.randn(len(y))*.5; return y+n+bp(cr,500,3000)
def ir(T_,lp=4000,pre=.01,seed=0):
    n=int(T_*SR); r=np.random.RandomState(seed).randn(n)*np.exp(-6.9*np.arange(n)/n); r=sosfilt(butter(2,lp,fs=SR,output='sos'),r); return np.concatenate([np.zeros(int(pre*SR)),r/np.sqrt((r**2).sum())])
def rev(x,T_=1.6,wet=.35,lp=3500,seed=0): 
    y=fftconvolve(np.concatenate([x,np.zeros(int(T_*SR))]),ir(T_,lp,seed=seed))[:len(x)+int(T_*SR)]; y*=wet; y[:len(x)]+=x*(1-wet*.4); return y
def whisper(x,order=26):  # LPC : on remplace les cordes vocales par du souffle
    N=600;H=150; w=np.hanning(N); y=np.zeros(len(x)+N); n=rs.randn(len(x)+N)
    pre=lfilter([1,-.95],[1],x)
    for i in range(0,len(x)-N,H):
        f=pre[i:i+N]*w; r=np.correlate(f,f,'full')[N-1:N+order]; 
        if r[0]<1e-6: continue
        r[0]*=1.0001; a=np.zeros(order+1);a[0]=1;e=r[0]
        for k in range(1,order+1):
            l=-(a[:k]@r[k:0:-1])/e; a[1:k+1]=a[1:k+1]+l*np.concatenate([a[k-1:0:-1],[1]]) if k>1 else np.array([l]); e*=1-l*l
        s=lfilter([1],a,n[i:i+N]); g=np.sqrt(r[0]/N)/(np.sqrt((s**2).mean())+1e-9); y[i:i+N]+=s*g*w
    y=lfilter([1],[1,-.55],y); return y/np.abs(y).max()*.7
CALLS={
1:[("tom","Allô ? Allô, ça enregistre ? Bon. Bienvenue au Studio neuf.",.95),("tom","Moi, c'est Gérard. Je faisais les nuits avant vous.",.95),
   ("tom","Alors. Les mascottes de l'émission, la nuit, elles se promènent. C'est… c'est un problème de moteurs.",.95),
   ("tom","Bobo, l'ours, il arrive par la gauche. Quand il est à la porte, vous fermez. Et tant que vous le filmez, il ne bouge pas.",.98),
   ("tom","Mira, la speakerine, c'est à droite. Elle déteste la lumière. Vous éclairez, vous tenez, elle s'en va.",.98),
   ("tom","Économisez la batterie. Et si vous entendez chanter, ne répondez pas. Bonne nuit.",.92)],
2:[("tom","C'est encore Gérard. Vous avez tenu. C'est bien.",.95),("tom","Vous avez entendu gratter, dans les murs ? C'est Ratacâble. Il passe par la ventilation. Quand ça gratte fort, vous fermez la grille. Tout de suite.",.98),
   ("tom","Et puis il y a l'autre. Celui qui siffle. Lui, il n'est pas de l'émission.",.90),("tom","Quand le sifflement est fort, il est loin. Quand vous l'entendez à peine… il est là.",.90),
   ("tom","Alors vous mettez le masque. Il va compter ses os. Un, deux, trois. N'enlevez jamais le masque avant trois.",.92)],
3:[("tom","Bon. Il y a un nouveau, ce soir. Audimat. Le présentateur.",.93),("tom","Les portes, il s'en fiche. Lui, c'est le bruit qui l'attire. Chaque porte qui claque, il l'entend.",.97),
   ("tom","Si le voyant rouge s'allume, il est derrière la vitre. Lancez un leurre sur une caméra. La une, la deux, ou la sept.",.98),("tom","Ah, et l'affiche dans le couloir. L'avis de recherche. Ne faites pas attention à la photo.",.88)],
4:[("tom","Vous êtes encore là. Je ne pensais pas que vous seriez encore là.",.88),("tom","Moi, ma dernière nuit, c'était la quatrième. Je m'en souviens bien. Il faisait froid.",.85),
   ("tom","Si vous voyez un costume vide, assis par terre… ne le regardez pas. Levez l'écran. Et priez pour qu'il soit parti.",.90)],
5:[("tom","Gérard n'est plus là.",.78),("tom","Gérard n'a jamais appelé.",.76),("siwis","C'est nous, qui appelons. Depuis le début.",.80),("tom","Il reste une place, dans l'émission. Souriez. Vous êtes en direct.",.78)],
}
meta={}
for n,L in CALLS.items():
    out=[np.zeros(int(.25*SR))]; t=.25; subs=[]
    cl=lambda:bp(rs.randn(int(.03*SR))*np.exp(-np.arange(int(.03*SR))/80.),600,3000)*1.2
    out.append(cl()); t+=.03; out.append(np.zeros(int(.35*SR))); t+=.35
    for i,(v,tx,sp) in enumerate(L):
        x=say(v,tx,sp)
        if n==4: x=pitch(x,.955)
        if n==5:
            k=[.80,.70,.86,.62][i]; a=pitch(x,k); b=np.interp(np.arange(len(a)),np.arange(len(x))*(len(a)/len(x)),x) ; d=pitch(x,k*.5); d=np.interp(np.arange(len(a)),np.arange(len(d))*(len(a)/len(d)),d); x=a*.75+d*.45; x*=1+.45*np.sign(np.sin(2*np.pi*31*np.arange(len(x))/SR))*(i>0)
        subs.append([round(t,2),round(t+len(x)/SR+.25,2),tx.replace(" ?","\u00a0?").replace(" !","\u00a0!")]); out.append(x*.9); gap=.45 if n<4 else .9; out.append(np.zeros(int(gap*SR))); t+=len(x)/SR+gap
    out.append(cl()); y=phone(np.concatenate(out),.012 if n<4 else .03)
    if n==5: y=y+phone(rev(np.concatenate(out),2.5,.6)[:len(y)],0)*.35
    y=y/np.abs(y).max()*.72; sf.write(f'out/call{n}.wav',y,SR); meta[n]=subs; print(n,round(len(y)/SR,1),'s')
json.dump(meta,open('out/calls.json','w'),ensure_ascii=False)
W=dict(m1="Souriez.",m2="Bonsoir, mes chéris.",m3="Je te vois.",m4="Approche. Approche.",m5="Regarde-moi.",m6="Il fait froid, ici.")
for k,tx in W.items():
    x=say('siwis',tx,.72); y=whisper(x); y=y+.10*np.interp(np.arange(len(y)),np.arange(len(x)),pitch(x,1.0),right=0); y=rev(y,1.4,.32,6000); y=sosfilt(butter(2,250,'highpass',fs=SR,output='sos'),y); sf.write(f'out/{k}.wav',y/np.abs(y).max()*.6,SR)
A=dict(a1="Bonsoir, mesdames et messieurs !",a2="Nous sommes en direct !",a3="Applaudissez-le bien fort !",a4="Et maintenant… vous.",a5="Restez avec nous.")
def tv(x,seed=0):
    r=np.random.RandomState(seed); a=pitch(x,.80); t=np.arange(len(a))/SR; a=np.interp(np.arange(len(a))+14*np.sin(2*np.pi*3.1*t)*8+9*np.sin(2*np.pi*.7*t)*8,np.arange(len(a)),a); d=pitch(x,.53); d=np.interp(np.arange(len(a)),np.arange(len(d))*(len(a)/len(d)),d); y=a+.45*d; y*=1+.30*np.sin(2*np.pi*50*t); y=bp(y,240,4200,2); y=np.tanh(y*3)*.5
    for _ in range(int(len(y)/SR*2.2)): i=r.randint(0,max(1,len(y)-4000)); g=r.randint(700,2200); c=y[i:i+g].copy(); k=r.randint(2,5); m=min(len(y)-i,g*k); y[i:i+m]=np.tile(c,k)[:m]     # bégaiement de la bande
    return y+bp(r.randn(len(y)),900,6000,2)*.03
for i,(k,tx) in enumerate(A.items()): y=rev(tv(say('tom',tx,.92),i),1.2,.28,4500); sf.write(f'out/{k}.wav',y/np.abs(y).max()*.7,SR)
x=say('siwis',"Il est six heures. Le Studio neuf vous souhaite une bonne journée.",.92); y=bp(x,180,6500,2); y=np.tanh(y*1.6)*.6; y=rev(y,.8,.15)+0; sf.write('out/six.wav',y/np.abs(y).max()*.7,SR)
# enfants : même voix, plus aiguë, plusieurs prises décalées
def kids(tx,sp=1.0):
    P=[pitch(say('siwis',tx,sp*r_),p) for p,r_ in ((1.32,.80),(1.42,.78),(1.25,.84),(1.52,.74))]; n=max(len(p) for p in P)+3000; y=np.zeros(n)
    for p in P: o=rs.randint(0,2200); y[o:o+len(p)]+=p*.5
    return y
sf.write('out/kids1.wav',(lambda y:y/np.abs(y).max()*.6)(rev(kids("Les copains du mercredi !"),1.8,.5)),SR); sf.write('out/kids2.wav',(lambda y:y/np.abs(y).max()*.6)(rev(kids("Tu viens jouer avec nous ?",.9),2.6,.65,2600)),SR)
np.save('scr_f.npy',say('siwis',"Aaaaaaaaaaaah !",.6)); np.save('scr_m.npy',say('tom',"Aaaaaaaaaaaah !",.6)); print('ok')
