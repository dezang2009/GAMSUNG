"""고퀄 도트 렌더러 v2: 40x52 격자, 부위별 마스크 → 자동 음영(하이라이트/그림자) → 선택적 외곽선(sel-out)."""
from PIL import Image
W,H=40,52
def hx(h):h=h.lstrip('#');return tuple(int(h[i:i+2],16) for i in(0,2,4))
def sh(c,f,tint=(0,0,6)):return tuple(max(0,min(255,int(v*f+t))) for v,t in zip(c,tint))
def mix(a,b,t):return tuple(int(x*(1-t)+y*t) for x,y in zip(a,b))
def ell(cx,cy,rx,ry,ymin=-99,ymax=99):
    return {(x,y) for y in range(H) for x in range(W) if ymin<=y<=ymax and ((x-cx)/rx)**2+((y-cy)/ry)**2<=1}
def rect(x0,y0,x1,y1):return {(x,y) for y in range(y0,y1+1) for x in range(x0,x1+1)}
def mir(S):return S|{(W-1-x,y) for x,y in S}
class C:
    def __init__(s):s.p={}
    def fill(s,S,base,hi=1.22,lo=.78,deep=.62):
        for (x,y) in S:
            if (x-1,y-1) not in S or (x,y-1) not in S and (x-1,y) not in S:c=sh(base,hi)
            elif (x+1,y+1) not in S and (x,y+1) not in S:c=sh(base,deep)
            elif (x+1,y) not in S or (x,y+1) not in S:c=sh(base,lo)
            else:c=base
            s.p[(x,y)]=c
    def flat(s,S,c):
        for q in S:s.p[q]=c
    def pts(s,L,c):
        for q in L:s.p[q]=c
    def img(s,scale=6,bg=None):
        im=Image.new('RGBA',(W,H),(0,0,0,0));keys=s.p
        for q,c in keys.items():im.putpixel(q,c+(255,))
        for (x,y),c in list(keys.items()):
            for dx,dy in((1,0),(-1,0),(0,1),(0,-1)):
                n=(x+dx,y+dy)
                if n not in keys and 0<=n[0]<W and 0<=n[1]<H:
                    im.putpixel(n,sh(c,.3,(8,6,22))+(255,))
        im=im.resize((W*scale,H*scale),Image.NEAREST)
        if bg:
            b=Image.new('RGBA',im.size,bg+(255,));b.alpha_composite(im);return b
        return im

SKIN=hx('#ffdcc8')
def fringe(style,cx=19.5):
    S=set()
    for x in range(7,33):
        d=abs(x-cx)
        depth=13+min(d,7)*0.85+(1 if x%3==0 else 0)
        if style=='side':depth=13+ (d if x<cx else d*0.5)*0.8
        if style=='bangs':depth=18+(x%4==0)
        for y in range(6,int(depth)+1):S.add((x,y))
    return S

def make(hair,outfit,inner,trim,eye,style='short',ears=None,gear=None,pants=None,skin=SKIN,coat='open',acc=None):
    c=C();pants=pants or hx('#3a3f68')
    hl=sh(hair,1.45,(10,8,0))
    # 뒤머리
    back=ell(19.5,18,14.5,13,ymax=31)
    if style=='long':back|=rect(5,18,34,38)&ell(19.5,26,15.5,14)
    if style=='bob':back|=rect(5,18,34,31)&ell(19.5,24,15,9)
    c.fill(back,sh(hair,.8))
    # 다리·신발
    for x0 in(13,22):
        c.fill(rect(x0,41,x0+4,47),pants);c.fill(rect(x0-1,48,x0+5,50),hx('#4a3a3a'),hi=1.4)
    # 몸통
    torso=rect(12,32,27,42)&ell(19.5,38,9,8)|rect(12,32,27,40)
    c.fill(torso,outfit)
    if coat=='open':
        c.fill(rect(17,32,22,42),inner)
        c.fill(rect(16,32,17,42),sh(outfit,.7));c.fill(rect(22,32,23,42),sh(outfit,.7))
    c.pts([(19,34),(20,34),(19,37),(20,37),(19,40),(20,40)],trim)
    c.fill(rect(12,41,27,42),sh(outfit,.7))
    c.pts([(14,36),(15,36),(24,36),(25,36),(14,37),(25,37)],sh(outfit,.62))   # 주머니
    c.pts([(14,35),(15,35),(24,35),(25,35)],trim)
    # 팔
    for xs,side in(((9,10,11),-1),((28,29,30),1)):
        arm={(x,y) for y in range(33,41) for x in xs}
        c.fill(arm,outfit);c.fill({(xs[0] if side<0 else xs[2],y) for y in range(33,41)},sh(outfit,.72))
        c.pts([(x,40) for x in xs],trim)
        hand=rect(xs[0]-(1 if side<0 else 0),41,xs[2]+(0 if side<0 else 1),43)
        c.fill(hand,skin)
    # 목·얼굴
    c.fill(rect(17,30,22,32),sh(skin,.85,(6,0,0)))
    face=ell(19.5,21,12.5,10.5,ymax=30)
    c.fill(face,skin,hi=1.02,lo=.96,deep=.9)
    c.fill(rect(6,22,7,25)|rect(32,22,33,25),skin,hi=1,lo=.9)
    # 이마 그림자(앞머리 아래)
    for x in range(9,31):
        c.p[(x,16)]=sh(skin,.86,(10,0,0)) if (x,16) in face else c.p.get((x,16))
    # 눈
    LID=sh(hx('#2a2236'),1)
    for mirror in(False,True):
        def X(x):return W-1-x if mirror else x
        for y in range(21,26):
            for x in range(12,17):
                c.p[(X(x),y)]=hx('#f6eef0')
        for y in range(21,26):
            for x in(13,14,15):
                f=1.0 if y>22 else .8
                c.p[(X(x),y)]=sh(eye,f)
        c.p[(X(14),24)]=sh(eye,1.5,(20,20,30));c.p[(X(15),24)]=sh(eye,1.5,(20,20,30));c.p[(X(14),25)]=sh(eye,1.3,(14,14,24))
        c.p[(X(13),22)]=hx('#ffffff');c.p[(X(14),21)]=hx('#ffffff')
        for x in range(11,17):c.p[(X(x),20)]=LID
        c.p[(X(11),21)]=LID
        for x in range(12,17):c.p[(X(x),18)]=sh(hair,.7)   # 눈썹
    c.pts([(18,28),(19,28),(20,28),(21,28)],hx('#c06a68'))
    c.pts([(10,26),(11,26),(12,26),(27,26),(28,26),(29,26)],mix(skin,hx('#ff8a90'),.55))
    # 앞머리·윗머리
    top=ell(19.5,15,14.5,10.5,ymax=19)|(fringe(style)&ell(19.5,17,14.2,11.5))
    top=(top&rect(4,0,35,26))
    hairS={q for q in top if not(q in face and q[1]>=int(13+min(abs(q[0]-19.5),7)*.85+(1 if q[0]%3==0 else 0))+1)}
    if style=='bangs':
        hairS=top
    c.fill(hairS,hair,hi=1.18)
    # 가르마·가닥
    for x in range(9,31):
        for y in range(8,19):
            if (x,y) in hairS and y>=12 and (x+y*2)%11==0:c.p[(x,y)]=sh(hair,.8)
    c.pts([(10,10),(11,9),(13,8),(23,8),(26,9),(28,10),(14,9),(25,9)],hl)
    c.pts([(12,13),(27,13)],mix(hair,hx('#e0a860'),.5))
    # 옆머리
    side={'short':25,'bob':31,'long':36,'bangs':27}[style]
    for y in range(15,side):
        w=2 if y<side-2 else 3
        c.fill(rect(6,y,6+w-1,y),sh(hair,.9)) if False else None
    sl=rect(5,14,8,side)&back;sr=rect(31,14,34,side)&back
    if style=='short':sl=rect(5,14,7,24)&back;sr=rect(32,14,34,24)&back
    c.fill(sl,hair,hi=1.1);c.fill(sr,hair,hi=1.1)
    # 소품
    if ears=='cat':
        for sx in(0,1):
            P=[(8,3),(8,4),(9,4),(8,5),(9,5),(10,5),(9,6),(10,6),(11,6),(10,7),(11,7),(12,7)]
            P=[(W-1-x,y) if sx else (x,y) for x,y in P]
            c.pts(P,hair);c.pts([P[3],P[4],P[6]],hx('#ffb4bc'))
    if ears=='round':
        for sx in(0,1):
            E=ell(7 if not sx else 32,8,3.5,3.2);c.fill(E,hair);c.pts([(7 if not sx else 32,8)],hx('#ffd060'))
    if gear=='phones':
        P=hx('#2d3158');c.fill(rect(3,19,6,26),P);c.fill(rect(33,19,36,26),P)
        c.fill(rect(4,9,6,19),P);c.fill(rect(33,9,35,19),P);c.fill(rect(6,5,33,7),P);c.pts([(4,22),(35,22)],hx('#7c88ff'))
    if gear=='headset':
        P=hx('#e4eaff');c.fill(rect(3,19,6,25),P);c.fill(rect(33,19,36,25),P);c.fill(rect(6,5,33,6),P)
        c.fill(rect(34,25,36,29),P);c.fill(rect(30,29,35,30),hx('#6c78d8'))
    return c
