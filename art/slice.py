"""원본 시트를 캐릭터별 투명 PNG로 분리 (배경 제거, 발 기준 정렬)."""
from PIL import Image
import numpy as np, os
from trace import SRC, fg_mask
im=Image.open(SRC).convert('RGB')
COLS=[255+74.25*i for i in range(17)]
ROWS={'surface':[68,150,228,302,376,450],'under':[572,650,725,800,872,950]}
os.makedirs('sprites',exist_ok=True)  # 이후 companions/, monsters/ 로 정리됨
CW,CH=72,82
n=0
for zone,ys in ROWS.items():
    for r,cy in enumerate(ys):
        for c,cx in enumerate(COLS):
            x0=int(cx-CW/2);y0=int(cy-CH/2)
            cell=im.crop((x0,y0,x0+CW,y0+CH))
            m=fg_mask(cell)
            a=np.asarray(cell);out=np.dstack([a,(m*255).astype('uint8')])
            o=Image.fromarray(out,'RGBA');bb=o.getbbox()
            if not bb:continue
            o=o.crop(bb);cv=Image.new('RGBA',(CW,CH),(0,0,0,0))
            cv.alpha_composite(o,((CW-o.width)//2,CH-4-o.height))
            cv.save(f'sprites/{zone}_r{r+1}_c{c+1:02d}.png');n+=1
print(n)
# 확인용 시트
files=sorted(os.listdir('sprites'))
sheet=Image.new('RGBA',(17*CW,12*CH),(201,211,255,255))
for f in files:
    z,r,c=f[:-4].split('_');r=int(r[1:])-1+(6 if z=='under' else 0);c=int(c[1:])-1
    sheet.alpha_composite(Image.open('sprites/'+f),(c*CW,r*CH))
sheet.save('sprites_sheet.png')
