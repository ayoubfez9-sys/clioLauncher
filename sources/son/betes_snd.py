"""Bruits des quatre nouveaux monstres : brame du Cerf, hennissement du Cheval, eau et cliquetis du Noyé, ailes et croassement du Corbeau."""
src=open('sfx.py').read(); exec(src[:src.index("# ---- ambiances")]); import subprocess,sys
T=1.9; t=tt(T); boom=np.zeros(n_(T)); put(boom,modal(1.6,[31,47,66],[.7,.45,.3],[3,2,1.2]),0); boom[:n_(.05)]+=N(.05)*3
nz=lambda x:x/(np.sqrt((x**2).mean())+1e-9); rough=lambda f,d=.9:1-d*.5+d*.5*np.sign(np.sin(PI2*np.cumsum(f*(1+.2*slow(T,12,int(f))))/SR))
F=np.load('scr_f.npy'); Mx=np.load('scr_m.npy')
def grab(x,r,T): n=n_(T); i=(np.arange(n)*r*24000/SR); L=len(x)-6000; return np.interp(3000+i%L,np.arange(len(x)),x)
def mix(*p): y=sum(a*g for a,g in p); y=np.tanh(y/np.sqrt((y**2).mean())*1.5); y=y*np.minimum(1,t*400)*np.clip((T-t)*2.2,0,1); return rev(y*.9,'plate',.28)[:n_(2.6)]
def saw(f,det=(1,),nse=.5): 
    s=sum(((np.cumsum(f*d)/SR)%1)*2-1 for d in det)/len(det); return s+nse*N(len(f)/SR)[:len(f)]
form=lambda s,q,*fm:sum(res(s,a,q)*g*3 for a,g in fm)
# le Cerf : un brame qui part du ventre et finit en sifflement
f=np.interp(t,[0,.10,.35,.8,1.3,1.9],[95,140,420,1650,2150,1500])*(1+.025*np.sin(PI2*9*t)); y1=form(saw(f,(1,1.006,.5),.35),9,(700,1),(1500,1.2),(2400,1),(3600,.6)); g=np.interp(t,[0,.2,1,1.9],[52,88,74,50]); y2=form(saw(g,(1,.503,1.5),.7),5,(210,1.4),(480,1.2),(1050,.7),(2300,.5))
save('scr_bobo',mix((nz(y1)*rough(41,.6),1.05),(nz(y2)*rough(27),1.0),(nz(grab(Mx,.60,T))*rough(33),.45),(boom,.9)),1)
# le Cheval : hennissement qui se casse
f=np.interp(t,[0,.12,.5,1.2,1.9],[900,1900,1750,900,380])*(1+.16*np.sin(PI2*np.cumsum(np.interp(t,[0,1.9],[15,9]))/SR)); y1=form(saw(f,(1,1.01),.5),8,(1200,1),(2300,1),(3500,.8),(5000,.5)); g=f*.5; y2=form(saw(g,(1,.51),.6),5,(520,1.2),(1100,1),(2600,.6)); trem=.55+.45*np.sin(PI2*np.cumsum(np.interp(t,[0,1.9],[15,9]))/SR)
save('scr_mira',mix((nz(y1)*trem*rough(61,.7),1.1),(nz(y2)*trem,.8),(nz(grab(F,1.25,T))*rough(47),.40),(boom,.8)),1)
# le Noyé : cri de dauphin, clics serrés, gorge pleine d'eau
y1=np.zeros(n_(T)); q=0
while q<T-.25: d=rs.uniform(.16,.30); a=rs.uniform(2300,4200); g=np.interp(tt(d),[0,d*.4,d],[a,a*rs.uniform(1.3,1.8),a*rs.uniform(.7,1.1)]); put(y1,(np.sin(PI2*np.cumsum(g)/SR)+.5*np.sign(np.sin(PI2*np.cumsum(g*.5)/SR)))*np.sin(np.pi*tt(d)/d)**.4,q); q+=d*.75
cr=np.interp(t,[0,.5,1.9],[38,170,60]); cl=(np.diff(np.floor(np.cumsum(cr)/SR),prepend=0)>0)*1.; y2=res(cl,2600,6)*3+res(cl,5200,6)*2+res(cl,900,5)*2; bub=np.zeros(n_(T))
def bulle(f0,d): u=tt(d); return np.sin(PI2*np.cumsum(f0*(1+1.6*(u/d)**2))/SR)*np.exp(-u*(9/d*.45))*np.minimum(1,u*300)
[put(bub,bulle(rs.uniform(160,620),rs.uniform(.05,.14)),rs.rand()*(T-.2),rs.uniform(.3,1)) for _ in range(60)]
save('scr_rat',mix((nz(y1)*rough(71,.7),.85),(nz(y2),.8),(nz(form(saw(np.interp(t,[0,.2,1.9],[120,260,130]),(1,.51),.8),5,(400,1.2),(950,1),(2100,.7)))*rough(36),.8),(nz(bub),.45),(boom,.7)),1)
# le Corbeau : croassement énorme
def croa(d,f0,f1,seed): u=tt(d); f=np.interp(u,[0,d*.25,d],[f0,f1,f0*.75])*(1+.05*(slow(d,60,seed)-.5)); k=(np.diff(np.floor(np.cumsum(f)/SR),prepend=0)>0)*(.5+rs.rand(n_(d))); s=k*6+.25*N(d); return form(s,6,(780,1.2),(1450,1.5),(2500,1),(3900,.6))*np.minimum(1,u*60)*np.clip((d-u)*9,0,1)
y1=np.zeros(n_(T)); put(y1,croa(.75,62,120,1),0); put(y1,croa(.80,66,135,2),.62,1.); put(y1,croa(.5,60,110,3),1.35,.9); ai=np.zeros(n_(T)); [put(ai,bp(N(.16),120,1800)*np.sin(np.pi*tt(.16)/.16)**2,q,1) for q in np.arange(0,1.8,.17)]
save('scr_audi',mix((nz(y1),1.25),(nz(y1*np.sin(PI2*31*t)),.5),(nz(ai),.6),(nz(grab(Mx,1.05,T))*rough(58),.35),(boom,.9)),1)
z=np.zeros(n_(2.6)); put(z,croa(.55,44,78,5),.05,1); put(z,croa(.6,42,72,6),.85,.9); save('laugh',rev(z,'plate',.5),.6)
z=np.zeros(n_(3.4)); q=.05
for k in range(7): put(z,bp(N(.26),90,1500)*np.sin(np.pi*tt(.26)/.26)**1.6,q,rs.uniform(.7,1)); put(z,bp(N(.10),1800,6000)*np.sin(np.pi*tt(.10)/.10),q+.10,.10); q+=.26+.05*k
save('clap',rev(z,'big',.35),.6)
# pas : sabots du Cerf, pieds nus du Cheval
def sabot(g=1): x=modal(.5,[92,171,540,1130,1950],[.10,.07,.030,.018,.010],[1.6,1,.8,.5,.3]); put(x,modal(.2,[610,1320,2150],[.022,.014,.008],[.7,.5,.3]),.045); return x*g
z=np.zeros(n_(3.4)); [put(z,sabot(),q,g) for q,g in ((.25,1),(1.05,.85),(1.90,1.05))]; save('steps',rev(z,'hall',.75),.8)
def nu(): x=bp(N(.10),350,2600)*np.exp(-tt(.10)*48); y=np.zeros(n_(.4)); put(y,x,0,1.); put(y,modal(.3,[74,128],[.07,.05],[1.4,.8]),0,1.1); put(y,bp(N(.09),1500,5200)*np.sin(np.pi*tt(.09)/.09)**2,.07,.12); return y
z=np.zeros(n_(2.8)); [put(z,nu(),q,g) for q,g in ((.05,.9),(.66,1),(1.24,.9),(1.86,.8))]; save('heels',rev(z,'hall',1.0),.6)
# souffle du Cheval : renâclement, lèvres qui claquent
def ebroue(): d=1.1; u=tt(d); fl=.5+.5*np.sign(np.sin(PI2*np.cumsum(np.interp(u,[0,d],[29,17]))/SR)); s=N(d)*np.sin(np.pi*np.minimum(1,u/d)**.55)**1.1; return (res(s,420,4)*2+res(s,1250,5)*1.3+bp(s,1800,5200)*.22)*(.35+.65*fl)
z=np.zeros(n_(4.2)); a=N(1.3)*np.sin(np.pi*tt(1.3)/1.3)**1.6; put(z,res(a,560,5)*2+res(a,1500,7),.05,.5); put(z,ebroue(),1.45,1.); g=np.interp(tt(1.0),[0,.3,1.],[150,120,62]); put(z,form(saw(g,(1,.5),.4),6,(330,1.3),(820,1))*np.sin(np.pi*tt(1.0))**.7*(.5+.5*np.sign(np.sin(PI2*13*tt(1.)))),2.55,.35); save('hum',rev(z,'hall',.8),.55)
# respiration du Cerf + bois qui raclent le chambranle
def breath(T):
    y=np.zeros(n_(T)); q=.1; k=0
    while q<T-3.0:
        a=N(1.35)*np.sin(np.pi*tt(1.35)/1.35)**1.5; b=N(1.5)*np.sin(np.pi*np.minimum(1,tt(1.5)/1.5)**.55)**1.2; put(y,res(a,380,5)*2+res(a,980,7)*1.0,q,.6); gr=1+.8*np.sign(np.sin(PI2*np.cumsum(19+5*slow(1.5,6,int(q*10)))/SR)); put(y,(res(b,260,5)*2.6+res(b,720,6)*1.2+lp(b,190)*1.0)*gr,q+1.4,1)
        d=rs.uniform(.5,1.1); u=tt(d); st=(np.diff(np.floor(np.cumsum(np.linspace(30,95,n_(d))*(.6+.8*slow(d,7,k)))/SR),prepend=0)>0)*(.4+rs.rand(n_(d))); put(y,(res(st,610,12)*3+res(st,1480,14)*2.2+res(st,2900,12)*1.2+bp(N(d),1200,4200)*.05)*np.sin(np.pi*u/d)**.5,q+rs.uniform(.4,1.7),.85); q+=3.2; k+=1
    return rev(y,'room',.35,0)
loop('breath',breath,9.6,.62)
# gaine : eau qui clapote, corps qui se traîne, ongles sur la tôle
def crawl(T):
    y=np.zeros(n_(T))
    for i in range(int(T*1.7)): d=rs.uniform(.25,.5); put(y,bp(N(d),260,2400)*np.sin(np.pi*tt(d)/d)**1.4,rs.rand()*(T-.6),rs.uniform(.25,.8))
    for i in range(int(T*9)): put(y,bulle(rs.uniform(220,900),rs.uniform(.03,.10)),rs.rand()*(T-.3),rs.uniform(.08,.35))
    for i in range(int(T*3.2)): m=rs.randint(3,6); q=rs.rand()*(T-.6); [put(y,bp(N(.045),rs.uniform(1300,2400),rs.uniform(3200,6500))*np.exp(-tt(.045)*55),q+j*.06,rs.uniform(.3,.9)) for j in range(m)]
    for i in range(int(T*1.6)): put(y,modal(.4,[150,268,395,760],[.11,.08,.06,.03],[1,.7,.5,.3]),rs.rand()*(T-.5),rs.uniform(.2,.6))
    return rev(y,'duct',1.0,0)
loop('crawl',crawl,6,.62)
z=np.zeros(n_(1.3)); put(z,(lambda d:res((np.diff(np.floor(np.cumsum(np.linspace(60,240,n_(d)))/SR),prepend=0)>0)*1.,2300,6)*3)(.55),0,.8); put(z,bp(N(.4),500,3000)*np.sin(np.pi*tt(.4)/.4)**2,.55,.5); save('renifle2',rev(z,'duct',.6),.5)
# silence : tout s'arrête, il ne reste qu'un son très grave
save('creux',rev(modal(4.5,[29,37,43],[2.0,1.7,1.3],[1,.7,.5])*np.minimum(1,tt(4.5)*3),'big',.4),.7)
exec(open('n_en.py').read()[len(open('n_en.py').read().split('# El Silbón compte')[0]):])
