# acabamento: brilho das luzes (feito em um quarto do tamanho), contraste leve, WebP
import cv2,numpy as np,glob,os,sys
from PIL import Image
P='/home/claude/portifolio-costelinhaa/para/loja-de-festas/'
os.makedirs(P+'filme',exist_ok=True)
lut=np.array([np.clip(255*((x/255)*1.055+.02*np.sin((x/255-.5)*np.pi*2)*.9+.004),0,255) for x in range(256)],'uint8')
def trata(a,s,q,b):
    i=cv2.imread(a); h,w=i.shape[:2]; m=cv2.resize(i,(w//4,h//4),interpolation=cv2.INTER_AREA)
    k=cv2.subtract(m,np.full_like(m,222)); k=cv2.convertScaleAbs(k,alpha=2.6*b)
    g=cv2.addWeighted(cv2.GaussianBlur(k,(0,0),w/170),.5,cv2.GaussianBlur(k,(0,0),w/50),.8,0)
    i=cv2.LUT(cv2.add(i,cv2.resize(g,(w,h),interpolation=cv2.INTER_LINEAR)),lut)
    Image.fromarray(cv2.cvtColor(i,cv2.COLOR_BGR2RGB)).save(s,quality=q,method=6)
N={'hero-p':'abertura-p','hero-l':'abertura-l'}
for a in sorted(glob.glob('out/*.png')):
    b=os.path.basename(a)[:-4]
    if b[0] in 'pl' and b[1:].isdigit(): s=P+'filme/'+b+'.webp'; q=74; t=int(b[1:])/((56 if b[0]=='p' else 44)-1); u=max(0,min(1,(t-.66)/.29)); g=u*u*(3-2*u)
    else: s=P+'img/'+N.get(b,b)+'.webp'; q=84; g=float(b in ('hero-p','hero-l','det-mesa','det-painel'))
    if not os.path.exists(s) or os.path.getmtime(s)<os.path.getmtime(a): trata(a,s,q,g)
