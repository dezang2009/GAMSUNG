import csv,colorsys,numpy as np
from PIL import Image,ImageDraw
Z=['동굴','광산','지하 호수','용암 지대','심연']
HID={44,76}
def cat(i):
    a=np.asarray(Image.open(f'monsters/monster_{i:03d}.png').convert('RGBA')).astype(float)
    m=a[...,3]>200;px=a[m][:,:3];lum=px.mean(1)
    dark=(lum<75).mean();body=px[lum>=75]
    if len(body)==0:return 4,dark
    hs=[colorsys.rgb_to_hsv(*(p/255)) for p in body[::3]]
    sat=np.mean([h[1] for h in hs]);val=np.mean([h[2] for h in hs])
    # 채도 가중 색상
    w=np.array([h[1]*h[2] for h in hs])+1e-6;hue=np.angle(np.sum(w*np.exp(2j*np.pi*np.array([h[0] for h in hs]))))/(2*np.pi)%1
    if sat>.28:
        if hue<.04 or hue>.93:c=3
        elif hue<.11:c=3
        elif hue<.18:c=1
        elif hue<.45:c=0
        elif hue<.68:c=2
        else:c=4
    else:c=2 if val>.62 else 0
    if dark>.55:c=4
    return c,dark
items=[(i,)+cat(i) for i in range(1,103) if i not in HID]
items.sort(key=lambda t:(t[1],t[2]))      # 구역 순 → 어두운 정도
zone={}
for k,(i,c,d) in enumerate(items):zone[i]=k//20
area={i:np.asarray(Image.open(f'monsters/monster_{i:03d}.png'))[...,3].astype(bool).sum() for i in zone}
boss={z:max((i for i in zone if zone[i]==z),key=lambda i:area[i]) for z in range(5)}
PRE=[['이끼','어둠','축축한','뼈','안개','그림자','녹슨','늙은','굶주린','작은','붉은눈','떠도는','깊은','거미줄','검은','부러진','잠든','낡은','수상한'],
['광부','녹슨','먼지','곡괭이','철광','폭파','갱도','구리','석탄','철통','탈선한','깨진','용접','쇠사슬','볼트','야근','불꽃','기름','정비'],
['물안개','푸른','잠수','이슬','얼음','고요한','물결','심해','파랑','진주','맑은','거품','달빛','비늘','안개 낀','호숫가','젖은','차가운','흐르는'],
['불씨','용암','화염','재','검붉은','숯','분노한','끓는','화산','불꽃','뜨거운','타오르는','그을린','마그마','연기','홍염','붉은','잿빛','폭발'],
['허무','공허','심연','그림자','망각','보랏빛','끝없는','침묵','균열','잊힌','어둠속','별빛','일그러진','속삭임','역류','밤','무한','빛바랜','저주받은']]
NOUN=[['박쥐','고블린','슬라임','늑대','쥐','버섯','도마뱀','거미','유령','골렘'],['감시자','드릴러','광부','인형','기계병','수리공','채굴꾼','잡역부','고철병','운반꾼'],['정령','수호병','인어','잠수부','해파리','사제','개구리','방랑자','수문병','물귀신'],['악마','도깨비','화염병','파수꾼','용병','불도마뱀','사냥꾼','재투성이','잔불','전사'],['그림자','방랑자','추종자','사도','악몽','파편','예언자','순례자','망령','기사']]
BOSS=['동굴 군주','광산 감독관','호수의 수호자','용암 대군주','심연의 지배자']
rows=[];cnt=[0]*5;used=set()
for i in sorted(zone):
    z=zone[i]
    if i==boss[z]:n=BOSS[z];g='보스'
    else:
        k=cnt[z];cnt[z]+=1;n=PRE[z][k%19]+' '+NOUN[z][(k*3+k//10)%10];g='일반'
        while n in used:k+=7;n=PRE[z][k%19]+' '+NOUN[z][(k*3+1)%10]
    used.add(n);rows.append((f'monster_{i:03d}',n,Z[z],g))
rows.append(('monster_044','유리상자 수집가','히든','히든'));rows.append(('monster_076','떠도는 접시','히든','히든'))
rows.sort()
with open('monsters.csv','w',newline='',encoding='utf-8-sig') as f:
    w=csv.writer(f);w.writerow(['파일','이름','구역','구분']);w.writerows(rows)
# 미리보기
sheet=Image.new('RGBA',(21*72//1,6*100),(30,32,56,255));from PIL import ImageFont;d=ImageDraw.Draw(sheet);F=ImageFont.truetype('/usr/share/fonts/opentype/unifont/unifont.otf',16)
import collections
by=collections.defaultdict(list)
for f,n,zn,g in rows:by[zn].append((f,g))
y=0
for zn in Z+['히든']:
    d.text((6,y+0),zn+(f' ({len(by[zn])})'),fill=(255,255,255,255),font=F)
    for k,(f,g) in enumerate(by[zn]):
        im=Image.open(f'monsters/{f}.png').resize((48,55),Image.NEAREST);sheet.alpha_composite(im,(6+k*72,y+16))
        if g=='보스':d.rectangle((6+k*72,y+16,6+k*72+48,y+71),outline=(255,200,60,255))
    y+=100 if zn!='히든' else 0
sheet.crop((0,0,sheet.width,y+100)).save('monsters_zones.png')
print(collections.Counter(r[2] for r in rows))
