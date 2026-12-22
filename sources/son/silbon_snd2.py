src=open('sfx.py').read(); exec(src[:src.index('# ---- ambiances')])
def clack(seed,g=1): r=np.random.RandomState(seed); z=np.zeros(n_(.9)); [put(z,modal(.22,[r.uniform(620,900),r.uniform(1300,1700),r.uniform(2400,3100),r.uniform(3900,4600)],[.030,.022,.014,.008],[1,.8,.55,.3]),q,k) for q,k in ((0,1),(.055+r.rand()*.02,.45),(.12+r.rand()*.05,.25))]; return z*g
# pas : pied nu, lourd, l'un claque, l'autre traîne
z=np.zeros(n_(.9)); put(z,modal(.5,[48,82,141],[.09,.06,.035],[2,1.1,.5]),.05); put(z,bp(N(.10),500,3200)*np.exp(-tt(.10)*48),.05,.55); put(z,clack(41,.10),.09); save('pas1',rev(z,'room',.30),.72)
z=np.zeros(n_(1.0)); sl=bp(N(.34),700,4200)*np.sin(np.pi*np.clip(tt(.34)/.34,0,1))**.7; put(z,sl,.0,.22); put(z,modal(.5,[44,76,128],[.10,.07,.04],[2.2,1.2,.5]),.24); put(z,clack(43,.13),.29); save('pas2',rev(z,'room',.30),.72)
# doigts qui tapotent le chambranle en métal, l'un après l'autre
z=np.zeros(n_(1.6)); r=np.random.RandomState(8)
for b in (.10,.62):
    for i in range(4): put(z,modal(.35,[r.uniform(1500,1800),r.uniform(2900,3300),r.uniform(4700,5200)],[.05,.03,.018],[1,.6,.4]),b+i*.085+r.rand()*.01,.5+.12*i); put(z,modal(.2,[210,340],[.03,.02],[1,.6]),b+i*.085,.35)
put(z,bp(N(.5),1800,6200)*np.linspace(0,1,n_(.5))**2*np.exp(-np.clip(tt(.5)-.42,0,1)*60)*(1+.8*np.sin(PI2*70*tt(.5))),1.02,.20); save('griffe',rev(z,'room',.35),.6)
# vertèbres
z=np.zeros(n_(.8)); r=np.random.RandomState(12)
for i in range(9): q=.03+.028*i+r.rand()*.02; put(z,bp(N(.02),900,5200)*np.exp(-tt(.02)*220),q,r.uniform(.5,1.1)); put(z,modal(.08,[r.uniform(380,620),r.uniform(1100,1600)],[.012,.008],[1,.7]),q,r.uniform(.4,.9))
save('craque',rev(z,'room',.22),.75)
# il renifle : trois petites, une longue
z=np.zeros(n_(2.2))
for q,d,g in ((.02,.16,.7),(.28,.16,.8),(.56,.75,1.0)): e=np.sin(np.pi*np.clip(tt(d)/d,0,1)**.7); put(z,(bp(N(d),900,3000)+bp(N(d),2600,6500)*.55)*e*(1+.25*np.sin(PI2*31*tt(d))),q,g)
put(z,lp(N(.7),700)*np.sin(np.pi*tt(.7)/.7)**.8,1.42,.9); save('renifle',rev(z,'room',.20),.65)
