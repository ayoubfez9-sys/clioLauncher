import sys,numpy as np,cv2,glob
def tm(x,e=1.0): x=np.maximum(x.astype(np.float32)*e,0); y=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14); return (np.clip(y,0,1)**(1/2.2)*255).astype(np.uint8)
if __name__=='__main__':
    out,cols,e=sys.argv[1],int(sys.argv[2]),float(sys.argv[3]); ims=[]
    for f in sys.argv[4:]:
        a=np.load(f).astype(np.float32); a=a[...,:3]; ims.append(tm(a,e)[...,::-1])
    w=max(i.shape[1] for i in ims); h=max(i.shape[0] for i in ims); W=np.zeros((h*((len(ims)+cols-1)//cols),w*cols,3),np.uint8)
    for i,im in enumerate(ims): y,x=i//cols*h,i%cols*w; W[y:y+im.shape[0],x:x+im.shape[1]]=im
    cv2.imwrite(out,W)
