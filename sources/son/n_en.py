"""Bruits des quatre nouveaux monstres : brame du Cerf, hennissement du Cheval, eau et cliquetis du Noyé, ailes et croassement du Corbeau."""
src=open('sfx.py').read(); exec(src[:src.index("# ---- ambiances")]); import subprocess,sys
# El Silbón compte en anglais
import voix_en as V
def up(x): return resample_poly(x,4,3)
from scipy.signal import resample_poly
def clack(seed,g=1): r=np.random.RandomState(seed); z=np.zeros(n_(.9)); [put(z,modal(.22,[r.uniform(620,900),r.uniform(1300,1700),r.uniform(2400,3100),r.uniform(3900,4600)],[.030,.022,.014,.008],[1,.8,.55,.3]),q,k) for q,k in ((0,1),(.055+r.rand()*.02,.45),(.12+r.rand()*.05,.25))]; return z*g
import json
su=json.load(open('out/sous.json'))
def coupe():
    for tx in ('One. Two. Three.','One... Two... Three.','One! Two! Three!'):
        for sp in (.80,.72,.88):
            x=V.say('gerard',tx,sp); e=np.convolve(np.abs(x),np.ones(900)/900,'same'); on=e>e.max()*.07; ed=np.flatnonzero(np.diff(np.concatenate([[0],on.astype(int),[0]]))); m=[]
            for p,q in zip(ed[::2],ed[1::2]):
                if m and p-m[-1][1]<24000*.10: m[-1]=(m[-1][0],q)
                else: m.append((p,q))
            m=[z for z in m if z[1]-z[0]>24000*.12]
            if len(m)==3: print('coupe',tx,sp,[round((q-p)/24000,2) for p,q in m]); return [x[max(0,p-1200):q+2200] for p,q in m]
TR=coupe()
for i,(k,tx,fr) in enumerate((('n1','One...','Un.'),('n2','Two...','Deux.'),('n3','Three...','Trois.'))):
    x=TR[i]; sf.write('/tmp/a.wav',x,24000); subprocess.run(['ffmpeg','-y','-loglevel','error','-i','/tmp/a.wav','-af','atempo=0.78','/tmp/b.wav']); x,_=sf.read('/tmp/b.wav'); x=np.interp(np.arange(int(len(x)/.90))*.90,np.arange(len(x)),x); y=up(x); y=y/np.abs(y).max(); u=np.arange(len(y))/SR; y=y*(1+.05*np.sin(PI2*26*u))+bp(rs.randn(len(y)),900,4800)*.025*np.convolve(np.abs(y),np.ones(600)/600,'same'); y=np.tanh(fade(y,.01,.05)*1.2)
    z=np.zeros(len(y)+n_(.75)); put(z,clack(20+i,.55),0); put(z,y*.95,.50); save(k,rev(z,'room',.14),.9); su[k]=[fr,round(.5+len(y)/SR+.4,2)]
json.dump(su,open('out/sous.json','w'),ensure_ascii=False); print('\nFINI')
