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
    E=lambda cx,cy,rx,ry,c:d.ellipse([x+(cx-rx)*s,y+(cy-ry)*s,x+(cx+rx)*s,y+(cy+ry)*s],fill=c); L=lambda pts,w,c:d.line([(x+a*s,y+b*s) for a,b in pts],fill=c,width=max(2,int(s*w)),joint='curve'); P=lambda pts,c:d.polygon([(x+a*s,y+b*s) for a,b in pts],fill=c)
    eye=lambda ex,ey,r=1.:[(E(sx*ex,ey,.065*r,.080*r,'#fff'),E(sx*ex*.95,ey+.015,.034*r,.044*r,'#111')) for sx in(-1,1)]
    if k=='cerf':
        for sx in(-1,1): L([(sx*.12,-.30),(sx*.24,-.46),(sx*.38,-.52),(sx*.50,-.66)],.045,'#6b4a26'); L([(sx*.24,-.46),(sx*.20,-.66)],.04,'#6b4a26'); L([(sx*.38,-.52),(sx*.36,-.70)],.035,'#6b4a26'); E(sx*.34,-.14,.13,.075,'#9a6a38')
        E(0,-.06,.27,.28,'#a9743e'); E(0,.20,.17,.20,'#c9965c'); E(0,.30,.070,.050,'#1c120c'); eye(.12,-.06); d.arc([x-.10*s,y+.26*s,x+.10*s,y+.42*s],15,165,fill='#1c120c',width=max(2,int(s*.025)))
    if k=='cheval':
        for sx in(-1,1): P([(sx*.10,-.34),(sx*.20,-.58),(sx*.27,-.28)],'#e4ddd0')
        E(0,-.10,.26,.30,'#efe8da'); E(0,.22,.19,.22,'#f6dcd0'); P([(-.12,-.44),(.12,-.44),(.05,-.02),(-.02,-.14),(-.09,-.04)],'#3a2a22'); eye(.14,-.05); [E(sx*.07,.24,.026,.034,'#a07068') for sx in(-1,1)]; d.chord([x-.12*s,y+.26*s,x+.12*s,y+.42*s],0,180,fill='#8a2a2a'); d.rectangle([x-.07*s,y+.335*s,x+.07*s,y+.37*s],fill='#fff')
    if k=='noye':
        E(0,-.02,.36,.34,'#6f93ad'); E(0,.14,.25,.19,'#dfe9ee'); E(0,.10,.15,.085,'#7ea2bb'); P([(-.05,-.34),(.10,-.56),(.12,-.28)],'#6f93ad'); eye(.17,-.08); d.arc([x-.20*s,y+.02*s,x+.20*s,y+.28*s],15,165,fill='#23414f',width=max(2,int(s*.025))); E(0,-.30,.03,.015,'#23414f')
    if k=='corbeau':
        P([(-.10,-.34),(-.16,-.54),(-.01,-.40),(.05,-.58),(.10,-.36)],'#1b1b24'); E(0,-.04,.33,.34,'#22222e'); E(-.13,-.08,.12,.14,'#3a3a4c'); E(.13,-.08,.12,.14,'#3a3a4c'); eye(.12,-.08); P([(-.11,.06),(.11,.06),(0,.34)],'#eeb22e'); L([(-.09,.12),(.09,.12)],.012,'#9a6a10')
def ray_bg(w,h,c1,c2,cx=.5,cy=.55,n=24):
    im=Image.new('RGB',(w,h),c1); d=ImageDraw.Draw(im); R=w+h
    for i in range(n):
        if i%2: a=i/n*2*math.pi; b=(i+1)/n*2*math.pi; d.polygon([(w*cx,h*cy),(w*cx+R*math.cos(a),h*cy+R*math.sin(a)),(w*cx+R*math.cos(b),h*cy+R*math.sin(b))],fill=c2)
    return im
def ctext(d,x,y,t,sz,fill,stroke=None,sw=0): d.text((x,y),t,font=F(sz),fill=fill,anchor='mm',stroke_fill=stroke,stroke_width=sw)

if __name__=='__main__':
    im=ray_bg(720,1020,'#f2b438','#ee8f2e'); d=ImageDraw.Draw(im); ctext(d,360,95,'LES COPAINS',84,'#fff','#b02a1a',9); ctext(d,360,185,'DU MERCREDI',76,'#fff','#b02a1a',9)
    mascot(d,'cerf',215,470,330); mascot(d,'cheval',515,470,320); mascot(d,'noye',210,755,290); mascot(d,'corbeau',510,770,290); d.rectangle([0,920,720,1020],fill='#b02a1a'); ctext(d,360,970,'TOUS LES MERCREDIS · 14 H 30',38,'#ffe9b0'); age(im,1,1).save('tex/poster.png')
    im=ray_bg(720,1020,'#3a6fb0','#5a90d0'); d=ImageDraw.Draw(im); ctext(d,360,110,'ON T\'ATTEND',86,'#ffe25a','#12305c',9); mascot(d,'cerf',360,560,600); ctext(d,360,900,'VIENS AVEC NOUS',62,'#fff','#12305c',7); age(im,1,2).save('tex/poster2.png')
