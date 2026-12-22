"""Textures dessinées : affiches, décors, écrans, signalétique."""
import os,math,random,numpy as np,cv2
from PIL import Image,ImageDraw,ImageFont,ImageFilter
os.makedirs('tex',exist_ok=True)
import glob
def F(sz,b=True):
    for p in ('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf','/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'):
        if os.path.exists(p): return ImageFont.truetype(p,sz)
    g=glob.glob('/usr/share/fonts/**/*.ttf',recursive=True); return ImageFont.truetype(g[0],sz)
def age(im,a=1.0,seed=0,fold=True):
    x=np.asarray(im.convert('RGB')).astype(np.float32)/255; h,w=x.shape[:2]; rs=np.random.RandomState(seed); n=np.zeros((h,w),np.float32)
    for k in (4,9,20,50): n+=cv2.resize(rs.rand(max(2,k*h//w),k).astype(np.float32),(w,h),interpolation=cv2.INTER_CUBIC)/4
    st=np.clip((n-.52)*6,0,1)[...,None]*a; x=x*(1-st*.55)+np.array([.25,.16,.07])*st*.45; x*=(.80+.3*n)[...,None]
    if fold:
        for q in (.5,): x[int(h*q)-1:int(h*q)+1]*=1.25; x[:,int(w*q)-1:int(w*q)+1]*=.75
    return Image.fromarray((np.clip(x,0,1)*255).astype(np.uint8))
def mascot(d,k,x,y,s):
    E=lambda cx,cy,rx,ry,c:d.ellipse([x+(cx-rx)*s,y+(cy-ry)*s,x+(cx+rx)*s,y+(cy+ry)*s],fill=c)
    if k=='bobo':
        for sx in(-1,1): E(sx*.32,-.36,.17,.17,'#7a4a24'); E(sx*.32,-.36,.09,.09,'#c08a55')
        E(0,0,.46,.42,'#7a4a24'); E(0,.15,.24,.17,'#c99a66'); E(0,.07,.08,.055,'#1c120c')
        for sx in(-1,1): E(sx*.17,-.08,.075,.09,'#fff'); E(sx*.16,-.06,.04,.05,'#111')
        d.arc([x-.14*s,y+.06*s,x+.14*s,y+.28*s],20,160,fill='#1c120c',width=max(2,int(s*.03)))
        d.polygon([(x,y+.47*s),(x-.2*s,y+.36*s),(x-.2*s,y+.58*s)],fill='#d02028'); d.polygon([(x,y+.47*s),(x+.2*s,y+.36*s),(x+.2*s,y+.58*s)],fill='#d02028')
    if k=='mira':
        E(0,.02,.42,.50,'#141018'); E(0,.03,.29,.35,'#f7e9da'); d.pieslice([x-.32*s,y-.42*s,x+.32*s,y+.20*s],180,360,fill='#141018')
        for sx in(-1,1): E(sx*.12,.02,.05,.06,'#fff'); E(sx*.12,.03,.03,.04,'#224'); E(sx*.17,.15,.06,.04,'#f0a0a0')
        d.chord([x-.12*s,y+.10*s,x+.12*s,y+.26*s],0,180,fill='#d01838')
    if k=='rat':
        for sx in(-1,1): E(sx*.34,-.30,.22,.22,'#777'); E(sx*.34,-.30,.14,.14,'#e8a0a8')
        E(0,.02,.38,.36,'#777'); E(0,.16,.18,.14,'#aaa'); E(0,.09,.06,.05,'#e07080'); d.rectangle([x-.05*s,y+.25*s,x+.05*s,y+.36*s],fill='#fff')
        for sx in(-1,1): E(sx*.15,-.05,.06,.075,'#fff'); E(sx*.15,-.04,.035,.045,'#111')
    if k=='audi':
        d.line([x,y-.36*s,x-.2*s,y-.62*s],fill='#555',width=max(2,int(s*.025))); d.line([x,y-.36*s,x+.2*s,y-.62*s],fill='#555',width=max(2,int(s*.025)))
        d.rounded_rectangle([x-.44*s,y-.36*s,x+.44*s,y+.34*s],int(s*.08),fill='#c9b078'); d.rounded_rectangle([x-.36*s,y-.28*s,x+.22*s,y+.26*s],int(s*.1),fill='#9fdcef'); E(.33,-.15,.05,.05,'#443'); E(.33,.02,.05,.05,'#443')
        for sx in(-1,1): E(-.07+sx*.11,-.08,.04,.055,'#123')
        d.arc([x-.24*s,y-.08*s,x+.10*s,y+.18*s],15,165,fill='#123',width=max(2,int(s*.03)))
def ray_bg(w,h,c1,c2,cx=.5,cy=.55,n=24):
    im=Image.new('RGB',(w,h),c1); d=ImageDraw.Draw(im); R=w+h
    for i in range(n):
        if i%2: a=i/n*2*math.pi; b=(i+1)/n*2*math.pi; d.polygon([(w*cx,h*cy),(w*cx+R*math.cos(a),h*cy+R*math.sin(a)),(w*cx+R*math.cos(b),h*cy+R*math.sin(b))],fill=c2)
    return im
def ctext(d,x,y,t,sz,fill,stroke=None,sw=0): d.text((x,y),t,font=F(sz),fill=fill,anchor='mm',stroke_fill=stroke,stroke_width=sw)
im=ray_bg(720,1020,'#f2b438','#ee8f2e'); d=ImageDraw.Draw(im); ctext(d,360,95,'LES COPAINS',84,'#fff','#b02a1a',9); ctext(d,360,185,'DU MERCREDI',76,'#fff','#b02a1a',9)
mascot(d,'bobo',220,430,330); mascot(d,'mira',520,430,300); mascot(d,'rat',210,740,270); mascot(d,'audi',510,750,300); d.rectangle([0,920,720,1020],fill='#b02a1a'); ctext(d,360,970,'TOUS LES MERCREDIS · 14 H 30',38,'#ffe9b0'); age(im,1,1).save('tex/poster.png')
im=ray_bg(720,1020,'#3a6fb0','#5a90d0'); d=ImageDraw.Draw(im); ctext(d,360,110,'ON T\'ATTEND',86,'#ffe25a','#12305c',9); mascot(d,'bobo',360,500,600); ctext(d,360,900,'VIENS AVEC NOUS',62,'#fff','#12305c',7); age(im,1,2).save('tex/poster2.png')
im=Image.new('RGB',(720,1020),'#d9d2be'); d=ImageDraw.Draw(im); ctext(d,360,90,'AVIS DE RECHERCHE',60,'#8a1410'); d.rectangle([150,170,570,680],fill='#5a5a56'); 
g=np.zeros((510,420),np.float32); yy,xx=np.mgrid[0:510,0:420]; g+=.35; e=((xx-210)/105)**2+((yy-220)/140)**2; g[e<1]=.72; g[((xx-210)/170)**2+((yy-520)/160)**2<1]=.22; g[(((xx-168)/20)**2+((yy-205)/11)**2<1)|(((xx-252)/20)**2+((yy-205)/11)**2<1)]=.12; g[(((xx-210)/40)**2+((yy-290)/6)**2<1)]=.3; g=cv2.GaussianBlur(g,(0,0),9); g+=np.random.RandomState(3).randn(510,420)*.07; im.paste(Image.fromarray((np.clip(g,0,1)*255).astype(np.uint8)).convert('RGB'),(150,170))
ctext(d,360,740,'GÉRARD V., 47 ANS',52,'#222'); ctext(d,360,800,'Régisseur de nuit, Studio 9',36,'#444'); ctext(d,360,860,'Disparu le 13 novembre 1996',36,'#444'); ctext(d,360,940,'Tél. 01 99 00 19 96',40,'#222'); age(im,1,3).save('tex/missing.png')
im=Image.new('RGB',(600,760),'#e6dfcc'); d=ImageDraw.Draw(im); d.rectangle([0,0,600,150],fill='#7a1a16'); ctext(d,300,75,'NOVEMBRE 1996',58,'#fff'); 
for i in range(30):
    c=(i+4)%7; r=(i+4)//7; x=50+c*83; y=230+r*98; ctext(d,x,y,str(i+1),38,'#222')
    if i<19: d.line([x-24,y-24,x+24,y+24],fill='#a01818',width=5); d.line([x-24,y+24,x+24,y-24],fill='#a01818',width=5)
    if i==19: d.ellipse([x-36,y-36,x+36,y+36],outline='#a01818',width=6)
age(im,.7,4,False).save('tex/calendar.png')
im=Image.new('RGB',(1600,220),'#c83a28'); d=ImageDraw.Draw(im); d.rectangle([14,14,1586,206],outline='#ffd84a',width=10); ctext(d,800,112,'LES COPAINS DU MERCREDI',104,'#ffd84a','#5a120c',8); age(im,.8,5,False).save('tex/banner.png')
im=Image.new('RGB',(2048,900)); a=np.zeros((900,2048,3),np.float32); t=np.linspace(0,1,900)[:,None]; 
for i,(p,q) in enumerate(((.36,.66),(.62,.80),(.86,.90))): a[:,:,i]=p*(1-t)+q*t*1.0
im=Image.fromarray((a*255).astype(np.uint8)); d=ImageDraw.Draw(im); rr=random.Random(4)
for cx,cy,s in ((260,190,1.2),(760,120,.8),(1250,230,1.3),(1780,150,1.),(520,360,.7),(1560,400,.8)):
    for k in range(7): x=cx+(k-3)*46*s; r=(60-abs(k-3)*10)*s; d.ellipse([x-r,cy-r*.8,x+r,cy+r*.8],fill='#f4f4ee')
for i in range(9): x=i*270-60; d.ellipse([x,650+30*(i%3),x+460,1100],fill=['#5fae4e','#74c25c','#4c9a44'][i%3])
age(im,.75,6,False).save('tex/backdrop.png')
im=Image.new('RGBA',(700,700),(0,0,0,0)); d=ImageDraw.Draw(im)
for i in range(16): a=i/16*2*math.pi; d.polygon([(350+215*math.cos(a-.13),350+215*math.sin(a-.13)),(350+340*math.cos(a),350+340*math.sin(a)),(350+215*math.cos(a+.13),350+215*math.sin(a+.13))],fill='#f0a020')
d.ellipse([125,125,575,575],fill='#ffd23c'); 
for sx in(-1,1): d.ellipse([350+sx*85-34,265,350+sx*85+34,345],fill='#fff'); d.ellipse([350+sx*85-13,295,350+sx*85+13,327],fill='#111')
d.chord([210,290,490,510],8,172,fill='#7a1a10'); d.rectangle([255,408,445,430],fill='#fff'); x=age(im.convert('RGB'),.8,7,False).convert('RGBA'); x.putalpha(im.split()[3]); x.save('tex/sun.png')
cols=['#c0c0c0','#c0c000','#00c0c0','#00c000','#c000c0','#c00000','#0000c0']; im=Image.new('RGB',(560,420)); d=ImageDraw.Draw(im)
for i,c in enumerate(cols): d.rectangle([i*80,0,i*80+80,300],fill=c)
for i,c in enumerate(['#0000c0','#131313','#c000c0','#131313','#00c0c0','#131313','#c0c0c0']): d.rectangle([i*80,280,i*80+80,320],fill=c)
d.rectangle([0,320,560,420],fill='#131313'); d.rectangle([100,320,200,420],fill='#fff'); im.save('tex/bars.png')
im=Image.new('RGB',(560,420),'#0a1a8a'); d=ImageDraw.Draw(im); ctext(d,280,190,'PAS DE',60,'#cfd6ff'); ctext(d,280,260,'SIGNAL',60,'#cfd6ff'); im.save('tex/nosig.png')
n=np.random.RandomState(1).rand(105,140)**1.4; n=cv2.resize((n*255).astype(np.uint8),(560,420),interpolation=cv2.INTER_NEAREST); Image.fromarray(n).convert('RGB').save('tex/snow.png')
im=Image.new('RGB',(560,420),'#031006'); d=ImageDraw.Draw(im); ctext(d,280,60,'CAM · VEILLE',44,'#6fe08a'); 
for i,(a,b,c,e) in enumerate(((200,110,360,190),(90,150,180,250),(100,280,170,380),(390,130,480,220),(395,250,460,380),(200,320,360,350),(480,300,540,360))): d.rectangle([a,b,c,e],outline='#3fae5a',width=4)
d.rectangle([225,230,335,300],outline='#bfffcf',width=5); im.save('tex/map.png')
im=Image.new('RGB',(600,180),'#3a0806'); d=ImageDraw.Draw(im); d.rounded_rectangle([8,8,592,172],18,outline='#ff6a50',width=8); ctext(d,300,92,'ON AIR',120,'#ffd8cc'); im.save('tex/onair.png')
im=Image.new('RGB',(400,150),'#0a5a28'); d=ImageDraw.Draw(im); ctext(d,200,76,'SORTIE',84,'#eafff0'); im.save('tex/exit.png')
im=Image.new('RGBA',(900,360),(0,0,0,0)); d=ImageDraw.Draw(im); 
for dx,dy in ((0,0),(3,2),(-2,3)): d.text((450+dx,150+dy),'SOURIEZ',font=F(150),fill=(170,8,20,215),anchor='mm')
d.arc([300,190,600,340],15,165,fill=(170,8,20,230),width=16)
for i in range(16): x=rr.randint(80,820); y=rr.randint(180,230); d.line([x,y,x+rr.randint(-2,2),y+rr.randint(20,110)],fill=(150,6,16,170),width=rr.randint(3,8))
im.filter(ImageFilter.GaussianBlur(1.2)).save('tex/lip.png')
im=Image.new('RGB',(2048,512),'#0c0c0c'); d=ImageDraw.Draw(im); x=0
while x<2048:
    w=rr.randint(22,30); d.rectangle([x,0,x+w-2,511],fill=rr.choice(['#141414','#1c1c1e','#101012','#221d18'])); lb=rr.choice(['#d8d2bc','#cfc7a8','#e2dccb','#b9a878','#c9b9a0']); d.rectangle([x+4,90,x+w-6,400],fill=lb)
    t=Image.new('RGBA',(300,w),(0,0,0,0)); td=ImageDraw.Draw(t); td.text((150,w/2),rr.choice(['COPAINS #%d'%rr.randint(1,214),'PLATEAU A %d/96'%rr.randint(1,11),'BOBO - ESSAIS','NE PAS EFFACER','MIRA CASTING','AUDIMAT 3','RUSHES %d'%rr.randint(1,60),'13/11 - NUIT','GÉRARD - PREUVE']),font=F(14),fill='#1a1a3a',anchor='mm'); t=t.rotate(90,expand=True); im.paste(t,(x,95),t); x+=w
age(im,.6,8,False).save('tex/vhs.png')
im=Image.new('RGB',(512,512)); d=ImageDraw.Draw(im)
for j in range(4):
    for i in range(4): d.rectangle([i*128,j*128,i*128+127,j*128+127],fill='#8f8a7c' if (i+j)%2 else '#3b4a48'); d.rectangle([i*128,j*128,i*128+127,j*128+127],outline='#23251f')
im.save('tex/lino.png')
for n,(c,t) in enumerate((('#c33','A'),('#36a','B'),('#c9a227','C'),('#3a8a4a','O'))):
    im=Image.new('RGB',(256,256),c); d=ImageDraw.Draw(im); d.rectangle([14,14,241,241],outline='#fff',width=10); ctext(d,128,132,t,170,'#fff'); age(im,1,20+n,False).save(f'tex/cube{n}.png')
print(sorted(os.listdir('tex')))
