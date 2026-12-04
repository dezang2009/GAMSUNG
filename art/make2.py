from sprite_lib import *
H=hx
CH=[
('A',make(H('#2c2a3e'),H('#2b2d4a'),H('#3a3550'),H('#e8b84a'),H('#2a2e5a'),'short',coat='open')),
('B',make(H('#4e3d70'),H('#e6ecff'),H('#fafcff'),H('#5a7ad8'),H('#2f3f8a'),'bob',gear='phones',pants=H('#4a5a90'))),
('C',make(H('#85604a'),H('#30354f'),H('#2a2f44'),H('#e8b84a'),H('#4a3a2a'),'long',ears='cat')),
('D',make(H('#94704c'),H('#244350'),H('#1f3038'),H('#e0b040'),H('#3a4a3a'),'bob')),
('E',make(H('#202c62'),H('#e8f0ff'),H('#ffffff'),H('#4a72dc'),H('#2a46b0'),'short',gear='headset',pants=H('#4a5a90'))),
('F',make(H('#f2cc66'),H('#2c2f4c'),H('#3a3a58'),H('#f0c44a'),H('#3a56c0'),'bob',ears='round')),
]
sheet=Image.new('RGBA',(W*6*6,H_:=52*6),(201,211,255,255))
for i,(n,c) in enumerate(CH):
    im=c.img(6);sheet.alpha_composite(im,(i*W*6,0));c.img(10).save(f'sprite_{n}.png')
sheet.save('sprites_pilot.png')
from PIL import ImageDraw
src=Image.open('/root/.claude/uploads/529b137e-86ba-580e-80c5-ce60bedf1498/a6b5ffd6-image.png').convert('RGBA')
d=ImageDraw.Draw(src)
for i in range(6):
    cx=255+i*73;d.ellipse((cx+10,28,cx+34,52),fill=(40,200,110,255),outline=(255,255,255,255),width=2)
    d.line((cx+16,41,cx+21,46,cx+29,34),fill=(255,255,255,255),width=3)
src.save('checked_sheet.png')
