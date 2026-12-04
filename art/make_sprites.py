"""도트 캐릭터 생성기: 32x40 격자, 레이어(몸→머리→머리카락→소품)를 쌓고 외곽선을 자동으로 두른다."""
from PIL import Image, ImageDraw
W,H=32,40
OUT=(26,24,44,255)
def hexc(h,a=255):
    h=h.lstrip('#');return tuple(int(h[i:i+2],16) for i in (0,2,4))+(a,)
def shade(c,f):return tuple(max(0,min(255,int(v*f))) for v in c[:3])+(255,)

class Spr:
    def __init__(s):s.p={}
    def put(s,x,y,c):
        if 0<=x<W and 0<=y<H:s.p[(x,y)]=c
    def rect(s,x0,y0,x1,y1,c):
        for y in range(y0,y1+1):
            for x in range(x0,x1+1):s.put(x,y,c)
    def px(s,pts,c):
        for x,y in pts:s.put(x,y,c)
    def mirror(s,pts,c):
        for x,y in pts:s.put(x,y,c);s.put(W-1-x,y,c)
    def render(s,scale=8,bg=None):
        im=Image.new('RGBA',(W,H),(0,0,0,0))
        keys=set(s.p)
        for (x,y),c in s.p.items():im.putpixel((x,y),c)
        for (x,y) in list(keys):
            for dx,dy in((1,0),(-1,0),(0,1),(0,-1)):
                n=(x+dx,y+dy)
                if n not in keys and 0<=n[0]<W and 0<=n[1]<H:im.putpixel(n,OUT)
        im=im.resize((W*scale,H*scale),Image.NEAREST)
        if bg:
            b=Image.new('RGBA',im.size,bg);b.alpha_composite(im);return b
        return im

SKIN=hexc('#ffe3cf');SKIN_S=hexc('#f2b9a0');BLUSH=hexc('#ff9f9a');EYE=hexc('#1b1d3a');WHITE=hexc('#ffffff')

def draw(hair,outfit,trim,style='short',ears=None,gear=None,under=None):
    s=Spr()
    hl=shade(hair,1.35);hd=shade(hair,.7)
    ol,od=outfit,shade(outfit,.7)
    pants=under or hexc('#3b3f66');sh=hexc('#5a4a4a')
    # 다리·신발
    s.rect(11,31,14,35,pants);s.rect(17,31,20,35,pants);s.rect(11,36,14,37,sh);s.rect(17,36,20,37,sh)
    # 몸통(상의)
    s.rect(10,23,21,31,ol);s.rect(10,29,21,31,od);s.rect(15,23,16,31,trim)
    s.px([(13,25),(18,25),(13,28),(18,28)],trim)
    # 팔·손
    s.rect(8,24,9,30,ol);s.rect(22,24,23,30,ol);s.rect(8,31,9,32,SKIN);s.rect(22,31,23,32,SKIN)
    # 머리(피부)
    for y in range(6,23):
        inset=0 if 8<=y<=19 else (1 if y in(7,20) else (2 if y in(6,21) else 3))
        s.rect(6+inset,y,25-inset,y,SKIN)
    s.rect(8,20,23,22,SKIN)
    # 눈
    for ex in(10,19):
        s.rect(ex,15,ex+2,18,EYE);s.put(ex,15,WHITE);s.put(ex+1,15,hexc('#6c78d8'));s.put(ex+2,18,hexc('#3a4a9a'))
    s.px([(15,20),(16,20)],hexc('#c9786f'))
    s.px([(9,18),(10,18),(21,18),(22,18)],BLUSH)
    # 머리카락 기본(윗부분)
    for y in range(3,12):
        inset={3:6,4:4,5:3,6:2,7:1}.get(y,0)
        s.rect(5+inset,y,26-inset,y,hair)
    s.rect(8,4,12,5,hl);s.rect(8,5,10,5,hl)
    # 앞머리
    if style in('short','bob','long'):
        s.rect(6,12,25,12,hair)
        for x in range(6,26):
            d=[1,3,4,3,2,3,4,3,1,2,3,4,2,1,2,4,3,2,3,4]
            s.rect(x,12,x,12+(d[(x-6)%len(d)]//2),hair)
        s.px([(15,13),(16,13)],SKIN)
    # 옆머리
    side={'short':14,'bob':20,'long':30}[style]
    for y in range(12,side):
        c=hair if y<side-3 else hd
        s.rect(5,y,6,y,c);s.rect(25,y,26,y,c)
    if style=='long':
        s.rect(4,20,6,side,hair);s.rect(25,20,27,side,hair);s.rect(5,side,6,side+1,hd);s.rect(25,side,26,side+1,hd)
    if style=='bob':
        s.rect(5,side-1,7,side,hd);s.rect(24,side-1,26,side,hd)
    # 머리 하이라이트·그림자
    s.rect(7,10,9,10,hl)
    s.rect(6,11,25,11,hd)
    # 소품
    if ears=='cat':
        s.px([(6,1),(6,2),(7,2),(6,3),(7,3),(8,3),(7,4),(8,4),(9,4)],hair);s.px([(7,3)],hexc('#ffb0b8'))
        s.px([(25,1),(25,2),(24,2),(25,3),(24,3),(23,3),(24,4),(23,4),(22,4)],hair);s.px([(24,3)],hexc('#ffb0b8'))
    if ears=='round':
        s.rect(3,3,6,6,hair);s.rect(25,3,28,6,hair);s.px([(4,4),(27,4)],hl)
    if gear=='phones':
        s.rect(3,13,4,19,hexc('#2c2f55'));s.rect(27,13,28,19,hexc('#2c2f55'));s.rect(4,9,5,12,hexc('#2c2f55'));s.rect(26,9,27,12,hexc('#2c2f55'))
        s.rect(5,8,26,8,hexc('#2c2f55'));s.px([(3,14),(28,14)],hexc('#6c78d8'))
    if gear=='headset':
        s.rect(3,13,4,18,hexc('#dfe6ff'));s.rect(27,13,28,18,hexc('#dfe6ff'));s.rect(5,8,26,8,hexc('#dfe6ff'))
        s.rect(26,19,27,22,hexc('#dfe6ff'));s.rect(24,22,27,22,hexc('#6c78d8'))
    return s

CHARS=[
 ('A',draw(hexc('#2a2a3c'),hexc('#2b2d4a'),hexc('#f0c44a'),'short')),
 ('B',draw(hexc('#4b3a6a'),hexc('#e8eeff'),hexc('#5a78d0'),'bob',gear='phones',under=hexc('#4a5a90'))),
 ('C',draw(hexc('#7a5440'),hexc('#2f3350'),hexc('#f0c44a'),'long',ears='cat')),
 ('D',draw(hexc('#8a6a4a'),hexc('#24404a'),hexc('#e0b040'),'bob')),
 ('E',draw(hexc('#1e2a5c'),hexc('#eaf0ff'),hexc('#4a70d8'),'short',gear='headset',under=hexc('#4a5a90'))),
 ('F',draw(hexc('#f0c860'),hexc('#2b2d4a'),hexc('#f0c44a'),'bob',ears='round')),
]
if __name__=='__main__':
    sheet=Image.new('RGBA',(W*6*6,H*6),hexc('#c9d3ff'))
    for i,(n,s) in enumerate(CHARS):
        im=s.render(6);sheet.alpha_composite(im,(i*W*6,0))
        s.render(8).save(f'sprite_{n}.png')
    sheet.save('sprites_pilot.png')
    # 원본 시트에 체크 표시
    src=Image.open('/root/.claude/uploads/529b137e-86ba-580e-80c5-ce60bedf1498/a6b5ffd6-image.png').convert('RGBA')
    d=ImageDraw.Draw(src)
    for i in range(6):
        cx=255+i*73;d.ellipse((cx+10,28,cx+34,52),fill=(40,200,110,255),outline=(255,255,255,255),width=2)
        d.line((cx+16,41,cx+21,46,cx+29,34),fill=(255,255,255,255),width=3)
    src.save('checked_sheet.png')
