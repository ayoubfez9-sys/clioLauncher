"""Voix en anglais (Kokoro), sous-titres en français. Même traitement que voix.py."""
import re,json,numpy as np,soundfile as sf,sherpa_onnx
src=open('voix.py').read(); a=src.index("SR=24000; rs="); b=src.index("CALLS={"); exec("import numpy as np\nfrom scipy.signal import butter,sosfilt,sosfiltfilt,resample_poly,fftconvolve,lfilter\n"+src[a:b])
D='/home/claude/tts/kokoro-int8-en-v0_19/'
K=sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(kokoro=sherpa_onnx.OfflineTtsKokoroModelConfig(model=D+'model.int8.onnx',voices=D+'voices.bin',tokens=D+'tokens.txt',data_dir=D+'espeak-ng-data'),num_threads=2)))
S=dict(gerard=10,femme=2,annonce=7,hote=9,enfant=4)
def say(v,t,sp=1.):
    x=np.array(K.generate(t,sid=S[v],speed=sp).samples,np.float32); i=np.where(np.abs(x)>.012)[0]; x=x[max(0,i[0]-300):i[-1]+1600]; return x/np.abs(x).max()*.8
G='gerard'
CALLS={
1:[(G,"Hello? ... Is this thing recording? ... Good. Welcome to Studio Nine.",.86,"Allô ? Ça enregistre ? Bon. Bienvenue au Studio 9."),(G,"My name's Gerard. I had the night shift... before you.",.86,"Moi, c'est Gérard. Je faisais les nuits… avant vous."),
   (G,"So. There were costumes, for the show. Nobody wears them anymore. And at night... they walk.",.84,"Alors. Il y avait des costumes, pour l'émission. Plus personne ne les porte. Et la nuit… ils marchent."),
   (G,"The Stag comes from the left. Keep a camera on him, and he won't move. When you hear his antlers scrape the door... shut it.",.88,"Le Cerf arrive par la gauche. Tant qu'une caméra le filme, il ne bouge pas. Quand ses bois raclent la porte… fermez."),
   (G,"The Horse comes from the right. He can't stand the light. Shine it on him, and hold it.",.88,"Le Cheval arrive par la droite. Il ne supporte pas la lumière. Éclairez-le, et tenez."),
   (G,"Save the battery. And if something out there talks to you... don't answer. Good night.",.84,"Économisez la batterie. Et si quelque chose vous parle… ne répondez pas. Bonne nuit.")],
2:[(G,"It's Gerard again. You made it. Good.",.85,"C'est encore Gérard. Vous avez tenu. C'est bien."),(G,"Did you hear water, inside the walls? That's the Drowned Man. He comes through the vents. When the scratching gets loud, close the grate. Right away.",.88,"Vous avez entendu de l'eau, dans les murs ? C'est le Noyé. Il passe par la ventilation. Quand ça gratte fort, fermez la grille. Tout de suite."),
   (G,"And then there's the other one. The one who whistles. He was never part of the show.",.82,"Et puis il y a l'autre. Celui qui siffle. Lui, il n'a jamais fait partie de l'émission."),(G,"When the whistle is loud, he's far away. When you can barely hear it... he's already here.",.82,"Quand le sifflement est fort, il est loin. Quand vous l'entendez à peine… il est déjà là."),
   (G,"So you put on the mask. He will count his bones. One. Two. Three. Never take it off before three.",.82,"Alors vous mettez le masque. Il va compter ses os. Un, deux, trois. N'enlevez jamais le masque avant trois.")],
3:[(G,"There's a new one tonight. The Raven.",.83,"Il y en a un nouveau, ce soir. Le Corbeau."),(G,"Doors mean nothing to him. He comes for the noise. Every door you slam, he hears it.",.86,"Les portes, il s'en fiche. C'est le bruit qui l'attire. Chaque porte qui claque, il l'entend."),
   (G,"If the red light goes on, he's behind the glass. Play a sound on camera one, two, or seven. He'll follow it.",.88,"Si le voyant rouge s'allume, il est derrière la vitre. Lancez un son sur la caméra 1, 2 ou 7. Il ira voir."),(G,"He repeats what he hears. If he speaks with my voice... it isn't me.",.80,"Il répète ce qu'il entend. S'il parle avec ma voix… ce n'est pas moi.")],
4:[(G,"You're still here. I didn't think you'd still be here.",.80,"Vous êtes encore là. Je ne pensais pas que vous seriez encore là."),(G,"My last night was the fourth one. I remember it well. It was cold.",.78,"Moi, ma dernière nuit, c'était la quatrième. Je m'en souviens bien. Il faisait froid."),
   (G,"If you see an empty costume, sitting on the floor... don't look at it. Raise the monitor. And pray it's gone.",.82,"Si vous voyez un costume vide, assis par terre… ne le regardez pas. Levez l'écran. Et priez pour qu'il soit parti.")],
5:[(G,"Gerard is gone.",.74,"Gérard n'est plus là."),(G,"Gerard never called.",.72,"Gérard n'a jamais appelé."),('femme',"We did. Since the very first night.",.78,"C'est nous, qui appelons. Depuis la première nuit."),(G,"There is one empty costume left. It is your size.",.74,"Il reste un costume vide. Il est à votre taille.")],
}
if __name__=='__main__':
    meta={}
    for n,L in CALLS.items():
        out=[np.zeros(int(.25*SR))]; t=.25; subs=[]; cl=lambda:bp(rs.randn(int(.03*SR))*np.exp(-np.arange(int(.03*SR))/80.),600,3000)*1.2; out.append(cl()); t+=.03; out.append(np.zeros(int(.35*SR))); t+=.35
        for i,(v,tx,sp,fr) in enumerate(L):
            x=say(v,tx,sp)
            if n==4: x=pitch(x,.955)
            if n==5: k=[.84,.72,.86,.64][i]; a_=pitch(x,k); d=pitch(x,k*.5); d=np.interp(np.arange(len(a_)),np.arange(len(d))*(len(a_)/len(d)),d); x=a_*.75+d*.45; x*=1+.40*np.sign(np.sin(2*np.pi*31*np.arange(len(x))/SR))*(i>0)
            subs.append([round(t,2),round(t+len(x)/SR+.25,2),re.sub(r' ([?!])','\u00a0\\1',fr)]); out.append(x*.9); gap=.55 if n<4 else 1.0; out.append(np.zeros(int(gap*SR))); t+=len(x)/SR+gap
        out.append(cl()); y=phone(np.concatenate(out),.012 if n<4 else .03)
        if n==5: y=y+phone(rev(np.concatenate(out),2.5,.6)[:len(y)],0)*.35
        y=y/np.abs(y).max()*.72; sf.write(f'out/call{n}.wav',y,SR); meta[n]=subs; print(n,round(len(y)/SR,1),'s',flush=True)
    json.dump(meta,open('out/calls.json','w'),ensure_ascii=False); subs={}
    W=dict(m1=("Smile.","Souriez."),m2=("Good evening, my darlings.","Bonsoir, mes chéris."),m3=("I can see you.","Je te vois."),m4=("Come closer. ... Closer.","Approche. Approche."),m5=("Look at me.","Regarde-moi."),m6=("It's so cold in here.","Il fait si froid, ici."))
    for k,(tx,fr) in W.items():
        x=say('femme',tx,.72); y=whisper(x); y=y+.08*np.interp(np.arange(len(y)),np.arange(len(x)),x,right=0); y=rev(y,1.4,.32,6000); y=sosfilt(butter(2,250,'highpass',fs=SR,output='sos'),y); sf.write(f'out/{k}.wav',y/np.abs(y).max()*.6,SR); subs[k]=[fr,round(len(x)/SR+.5,2)]
    # le Corbeau imite les voix : timbre serré, syrinx qui racle, bouts de phrase répétés
    A_=dict(a1=('hote',"Good evening, ladies and gentlemen.","Bonsoir, mesdames et messieurs."),a2=('hote',"We are live.","Nous sommes en direct."),a3=(G,"Hello? Is anybody there?","Allô ? Il y a quelqu'un ?"),a4=(G,"Open the door. It's Gerard.","Ouvrez la porte. C'est Gérard."),a5=('hote',"Stay with us.","Restez avec nous."))
    def corbeau(x,seed):
        r=np.random.RandomState(seed); a=pitch(x,1.10); t=np.arange(len(a))/SR; j=np.cumsum(r.randn(len(a)))*.0; m=np.sin(2*np.pi*np.cumsum(74+18*np.interp(t,np.linspace(0,t[-1],40),r.rand(40)))/SR); y=np.tanh(a*4)*(.55+.45*np.sign(m)); w=whisper(np.concatenate([a,np.zeros(700)]))[:len(a)]; y=bp(y,620,4600,2)+.55*bp(w,900,6000,2); y=np.tanh(y*2.2)*.6
        i=int(len(y)*r.uniform(.25,.5)); g=int(.13*SR); y=np.concatenate([y[:i+g],y[i:i+g]*.9,y[i:i+g]*.8,y[i:]]); return y
    for i,(k,(v,tx,fr)) in enumerate(A_.items()): x=corbeau(say(v,tx,.86),i+3); y=rev(x,1.3,.30,4500); sf.write(f'out/{k}.wav',y/np.abs(y).max()*.7,SR); subs[k]=[re.sub(r' ([?!])','\u00a0\\1',fr),round(len(x)/SR+.4,2)]
    x=say('annonce',"It is six A M. Studio Nine wishes you a pleasant day.",.90); y=bp(x,180,6500,2); y=np.tanh(y*1.6)*.6; y=rev(y,.8,.15); sf.write('out/six.wav',y/np.abs(y).max()*.7,SR); subs['six']=["Il est six heures. Le Studio 9 vous souhaite une bonne journée.",round(len(x)/SR+.6,2)]
    def kids(tx,sp=1.):
        P=[pitch(say('enfant',tx,sp*r_),p) for p,r_ in ((1.32,.80),(1.42,.78),(1.25,.84),(1.52,.74))]; n=max(len(p) for p in P)+3000; y=np.zeros(n)
        for p in P: o=rs.randint(0,2200); y[o:o+len(p)]+=p*.5
        return y
    for k,tx,sp,rv,fr in (('kids1',"Hello, Studio Nine!",1.,(1.8,.5),"Bonjour, Studio 9 !"),('kids2',"Will you come and play with us?",.9,(2.6,.65,2600),"Tu viens jouer avec nous ?")): x=kids(tx,sp); y=rev(x,*rv); sf.write(f'out/{k}.wav',y/np.abs(y).max()*.6,SR); subs[k]=[re.sub(r' ([?!])','\u00a0\\1',fr),round(len(x)/SR+.5,2)]
    json.dump(subs,open('out/sous.json','w'),ensure_ascii=False); print('ok',subs)
