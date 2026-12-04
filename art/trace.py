"""원본 시트의 캐릭터를 원본 도트 격자 크기로 환산해 다시 찍는다(배경 제거 → 격자 환산 → 팔레트 정리 → 외곽선 정돈)."""
from PIL import Image, ImageFilter
import numpy as np, sys
SRC='/root/.claude/uploads/529b137e-86ba-580e-80c5-ce60bedf1498/a6b5ffd6-image.png'
def cut(im,cx,cy,w=70,h=80):
    return im.crop((cx-w//2,cy-h//2,cx+w//2,cy+h//2)).convert('RGB')
def fg_mask(c):
    a=np.asarray(c).astype(int);h,w,_=a.shape
    bg=np.median(np.concatenate([a[0],a[-1],a[:,0],a[:,-1]]),axis=0)
    d=np.abs(a-bg).sum(2)>70
    # 가장자리에서 이어진 배경만 제거(캐릭터 안쪽 밝은 부분 보호)
    from collections import deque
    seen=np.zeros((h,w),bool);q=deque()
    for x in range(w):
        for y in(0,h-1):
            if not d[y,x]:q.append((y,x));seen[y,x]=True
    for y in range(h):
        for x in(0,w-1):
            if not d[y,x] and not seen[y,x]:q.append((y,x));seen[y,x]=True
    while q:
        y,x=q.popleft()
        for dy,dx in((1,0),(-1,0),(0,1),(0,-1)):
            ny,nx=y+dy,x+dx
            if 0<=ny<h and 0<=nx<w and not seen[ny,nx] and not d[ny,nx]:seen[ny,nx]=True;q.append((ny,nx))
    return ~seen
def trace(c,target_h=62,colors=32,k=2):
    m=fg_mask(c);ys,xs=np.where(m)
    box=(xs.min(),ys.min(),xs.max()+1,ys.max()+1)
    c=c.crop(box);m=Image.fromarray((m[box[1]:box[3],box[0]:box[2]]*255).astype('uint8'))
    sc=target_h*k/c.height;big=(max(k,round(c.width*sc)),target_h*k)
    big=(big[0]//k*k,big[1])
    cb=c.resize(big,Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.2,120,2));mb=np.asarray(m.resize(big,Image.LANCZOS))>128
    q=cb.quantize(colors,method=Image.MEDIANCUT,dither=Image.NONE)
    idx=np.asarray(q);pal=np.array(q.getpalette()[:colors*3]).reshape(-1,3)
    h,w=idx.shape[0]//k,idx.shape[1]//k
    out=np.zeros((h,w,4),np.uint8)
    for y in range(h):
        for x in range(w):
            blk=idx[y*k:(y+1)*k,x*k:(x+1)*k];mk=mb[y*k:(y+1)*k,x*k:(x+1)*k]
            if mk.sum()*2<k*k:continue
            v=blk[mk];cnt=np.bincount(v,minlength=len(pal));col=pal[cnt.argmax()]
            if col.sum()<170:col=np.array([22,20,34])   # 외곽선 통일
            out[y,x,:3]=col;out[y,x,3]=255
    return Image.fromarray(out,'RGBA')
def run(centers,cy,names,scale=10,label='sprite'):
    im=Image.open(SRC)
    outs=[]
    for cx,n in zip(centers,names):
        t=trace(cut(im,cx,cy));outs.append(t)
        t.resize((t.width*scale,t.height*scale),Image.NEAREST).save(f'{label}_{n}.png')
    return outs
if __name__=='__main__':
    cs=[255+73*i for i in range(6)]
    outs=run(cs,68,list('ABCDEF'))
    im=Image.open(SRC)
    S=5;sheet=Image.new('RGBA',(6*60*S//2+10,2*80*3+10),(201,211,255,255))
    cmp=Image.new('RGBA',(6*340,2*300),(201,211,255,255))
    for i,(cx,t) in enumerate(zip(cs,outs)):
        o=cut(im,cx,68).resize((70*4,80*4),Image.LANCZOS).convert('RGBA');cmp.alpha_composite(o,(i*340,0))
        tt=t.resize((t.width*5,t.height*5),Image.NEAREST);cmp.alpha_composite(tt,(i*340,300))
    cmp.save('trace_compare.png')
