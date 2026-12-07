#!/usr/bin/env python3
"""SWORDOS 도트 무기 50종 생성기 (64x64, 5단계 회색, 투명 배경, 우상단 45도)."""
import math, json, os
from PIL import Image
S=64; C=31.5; R2=math.sqrt(2)
PAL=[(0,0,0),(0x3A,)*3,(0x7A,)*3,(0xC8,)*3,(255,255,255)]
def tr(x,y):
    dx=x-C; dy=y-C
    return (dx-dy)/R2,(dx+dy)/R2   # t: 우상단 방향, s: 우하단 방향(음수=밝은 좌상단)
# ---------- 기본 도형 (모두 f(t,s)->팔레트 인덱스 또는 None) ----------
def _c(col,t,s,rs):
    return col(t,s,rs) if callable(col) else col
def B(t0,t1,hw,col,off=None):
    def m(t,s):
        if t<t0 or t>t1: return None
        o=off(t) if off else 0
        h=hw(t) if callable(hw) else hw
        if h<=0.05 or abs(s-o)>h: return None
        return _c(col,t,s,(s-o)/h)
    return m
def D(ct,cs,r,col):
    def m(t,s):
        d=math.hypot(t-ct,s-cs)
        return _c(col,t,s,(s-cs)/r) if d<=r else None
    return m
def R(ct,cs,r,w,col):
    def m(t,s):
        d=math.hypot(t-ct,s-cs)
        return _c(col,t,s,(s-cs)/r) if r-w<=d<=r else None
    return m
def P(pts,col):
    def m(t,s):
        ins=False; n=len(pts); j=n-1
        for i in range(n):
            ti,si=pts[i]; tj,sj=pts[j]
            if (si>s)!=(sj>s) and t<(tj-ti)*(s-si)/(sj-si)+ti: ins=not ins
            j=i
        return _c(col,t,s,0) if ins else None
    return m
def L(p0,p1,w,col):
    (t0,s0),(t1,s1)=p0,p1
    def m(t,s):
        dt,ds=t1-t0,s1-s0; l2=dt*dt+ds*ds or 1
        u=max(0,min(1,((t-t0)*dt+(s-s0)*ds)/l2))
        d=math.hypot(t-(t0+u*dt),s-(s0+u*ds))
        return _c(col,t,s,(s-s0)/max(w,1)) if d<=w/2 else None
    return m
def CR(a,b,col):  # 초승달: a(원) 안에서 b(원) 제외. a,b=(ct,cs,r)
    def m(t,s):
        if math.hypot(t-a[0],s-a[1])<=a[2] and math.hypot(t-b[0],s-b[1])>b[2]:
            return _c(col,t,s,(s-a[1])/a[2])
        return None
    return m
def dia(ct,cs,r,col):
    return P([(ct+r,cs),(ct,cs+r*.8),(ct-r,cs),(ct,cs-r*.8)],col)
def frags(pts,col=4):
    return [dia(t,s,r,col) for (t,s,r) in pts]
# ---------- 음영 ----------
def cyl(pal=(4,3,2,1)):
    return lambda t,s,rs: pal[0] if rs<-.5 else pal[1] if rs<0 else pal[2] if rs<.5 else pal[3]
WOOD=cyl((3,2,2,1)); METAL=cyl((4,3,2,1)); DARKM=cyl((3,2,1,1))
def sph(ct,cs,r,pal=(4,3,2,1)):
    def f(t,s,rs):
        v=(cs-s)/r+ (t-ct)/r*0.35
        return pal[0] if v>.6 else pal[1] if v>.15 else pal[2] if v>-.45 else pal[3]
    return f
def blade_col(fuller=False,mode='std',rust=False,L=None,t0=0):
    def f(t,s,rs):
        if mode=='split':
            if int((t-t0)//5)%2==0: return 4 if rs<0 else 0
            return 0 if rs<0 else 4
        if mode=='dark':
            if abs(rs)>.62: return 4
            return 1 if rs<0 else 0
        if rust and (int(t*3)*7+int(s*5)*13)%9==0: return 1
        if fuller and abs(rs)<.16: return 1
        return 4 if rs<-.72 else 3 if rs<-.1 else 2 if rs<.72 else 1
    return f
def taper(t0,L,w,tip):
    return lambda t: w if t<t0+L-tip else max(0,w*(1-(t-(t0+L-tip))/tip))
def grip(t0,t1,w=2):
    return B(t0,t1,w,lambda t,s,rs: 1 if int(t//3)%2==0 else 2)
# ---------- 검/단검 빌더 ----------
def sword(L,hw,tip,curve=0,gw=7,gtype='cross',gr=10,fuller=False,mode='std',rust=False,pommel=3,shift=0,wave=0,edge2=False):
    total=gr+3+L; st=-total/2+shift
    tg=st+gr; tb=tg+1.5
    if wave: off=lambda t: wave*math.sin((t-tb)*0.55)
    elif curve: off=lambda t: curve*((t-tb)/L)**2
    else: off=None
    P_=[B(tb,tb+L,taper(tb,L,hw,tip),blade_col(fuller,mode,rust,t0=tb),off)]
    if gtype=='cross':
        P_+= [B(tg-1.5,tg+1.5,gw,METAL), B(tg-2.5,tg+2.5,gw*0.4,METAL)]
    elif gtype=='tsuba':
        P_+= [D(tg,0,gw,cyl((3,2,2,1))), R(tg,0,gw,1.2,3)]
    elif gtype=='cup':
        P_+= [D(tg+.5,0,gw,cyl((3,2,1,1))), R(tg+.5,0,gw,1.5,4), B(tg-1.5,tg+1.5,gw+3,METAL)]
    elif gtype=='knuckle':
        P_+= [B(tg-1.5,tg+1.5,gw,METAL), B(tg-gr+1,tg,0.9,METAL,off=lambda t: gw-1)]
    elif gtype=='wing':
        for sg in (-1,1):
            P_.append(P([(tg-1,0),(tg+3,sg*gw),(tg+7,sg*(gw-1)),(tg+4,sg*3),(tg+1,sg*2)],METAL))
            P_.append(P([(tg-3,0),(tg-1,sg*(gw-2)),(tg+1,sg*gw*.6)],cyl((3,2,2,1))))
        P_.append(B(tg-2,tg+2,3,METAL))
    P_.append(grip(tg-gr,tg-1.5))
    P_.append(D(tg-gr-1,0,pommel,sph(tg-gr-1,0,pommel)))
    return P_,tb,L
def leaf(tb,L,w,col,off=None,pw=0.8):
    return B(tb,tb+L,lambda t: w*math.sin(math.pi*min(1,max(0,(t-tb)/L)))**pw,col,off)
# ---------- 각 무기 ----------
W={}
def reg(i): 
    def d(f): W[i]=f; return f
    return d
@reg(1)
def _():  # 녹슨 철검
    p,_,_=sword(30,3,5,gw=5,gr=10,rust=True,pommel=2.5); return p
@reg(2)
def _():
    p,_,_=sword(36,3.3,6,gw=7,gr=11,fuller=True); return p
@reg(3)  # 카타나
def _():
    p,_,_=sword(40,2.4,5,curve=-6,gw=5,gtype='tsuba',gr=14,fuller=False,pommel=2); return p
@reg(4)  # 세이버
def _():
    p,_,_=sword(38,3.2,7,curve=-8,gw=6,gtype='knuckle',gr=11,fuller=True); return p
@reg(5)  # 바스타드
def _():
    p,_,_=sword(38,4.6,6,gw=10,gr=14,fuller=True,pommel=3.5); return p
@reg(6)  # 레이피어
def _():
    p,_,_=sword(48,1.4,6,gtype='cup',gw=6.5,gr=9,pommel=2.5,shift=-1); return p
@reg(7)  # 그레이트소드
def _():
    p,_,_=sword(40,6.4,9,gw=12,gr=14,fuller=True,pommel=4); 
    p.append(B(-20,-14,12.5,METAL)); return p
@reg(8)  # 모노크롬
def _():
    p,tb,L=sword(40,5.4,8,gw=11,gtype='wing',gr=12,mode='split',pommel=3.5)
    p+= [dia(tb+6,0,3,0),dia(tb+6,0,1.5,4)]; return p
@reg(9)  # 이클립스
def _():
    p,tb,L=sword(40,5.8,9,gw=12,gtype='wing',gr=12,mode='dark',pommel=4)
    p+= [D(tb+16,0,3.8,4),D(tb+16.8,-.4,3.2,0)]
    p+= frags([(tb+30,-11,1.8),(tb+20,12,1.5),(tb+8,-12,1.3)]); return p
@reg(10) # 제니스 소버린
def _():
    p,tb,L=sword(40,6,10,gw=14,gtype='wing',gr=12,mode='dark',pommel=4.5)
    p+= [dia(tb+14,0,4.5,4),dia(tb+14,0,2.4,0)]
    p+= [P([(tb+26,3),(tb+34,7),(tb+28,0)],4),P([(tb+26,-3),(tb+34,-7),(tb+28,0)],4)]
    p+= frags([(tb+40,-12,2),(tb+30,13,1.8),(tb+10,-13,1.5),(tb+46,8,1.2)]); return p
# --- 단검
@reg(11)
def _():
    p,_,_=sword(16,2.8,5,gw=4.5,gr=9,pommel=2.4); return p
@reg(12)
def _():
    p,_,_=sword(26,1.9,10,gw=5,gr=10,fuller=True,pommel=2.4); return p
@reg(13)  # 쿠나이
def _():
    tb=-4;P_=[leaf(tb,26,4.2,blade_col(True),pw=.55), B(-12,-3,2.2,METAL),
      grip(-26,-12,1.9), R(-31,0,4.2,1.6,cyl((4,3,3,2)))]
    return P_
@reg(14)  # 쿠크리
def _():
    p,tb,L=sword(30,5.2,6,curve=-8,gw=5.5,gr=9,fuller=True)
    p[0]=B(tb,tb+L,lambda t: (3+3*math.sin(math.pi*(t-tb)/L)**0.7)*(1 if t<tb+L-6 else max(0,(tb+L-t)/6)),blade_col(True),lambda t:-8*((t-tb)/L)**2)
    return p
@reg(15)  # 쌍날
def _():
    tb=-6; c=blade_col(True)
    return [B(tb,tb+28,taper(tb,28,2,7),c,lambda t:-3),B(tb,tb+21,taper(tb,21,2,7),c,lambda t:3),
      B(tb-1.5,tb+1.5,8,METAL),grip(tb-14,tb-1.5),D(tb-15,0,2.6,sph(tb-15,0,2.6))]
@reg(16)  # 섀도우 크라이스
def _():
    p,tb,L=sword(34,2.6,7,gw=5,gr=9,mode='dark',wave=2.4,pommel=2.8)
    p[0]=B(tb,tb+L,lambda t:2.8*(1 if t<tb+L-8 else max(0,(tb+L-t)/8)),blade_col(mode='dark'),lambda t:2.4*math.sin((t-tb)*0.55))
    return p
@reg(17)  # 차크람
def _():
    P_=[]
    n=14
    for k in range(n):
        a=k*2*math.pi/n; a2=a+math.pi/n
        P_.append(P([(18*math.cos(a-.12),18*math.sin(a-.12)),(24*math.cos(a2-.05),24*math.sin(a2-.05)),(18*math.cos(a+.3),18*math.sin(a+.3))],4))
    P_+= [R(0,0,19,5,cyl((4,3,2,1))),R(0,0,12.5,1.2,1),R(0,0,10,2,3)]
    P_+= [D(0,0,3,0),D(0,0,1.6,4)]
    return P_
@reg(18)  # 팬텀 나이프
def _():
    p,tb,L=sword(30,2.8,7,gw=5,gr=9,fuller=True,shift=6)
    gh=[]
    for k,c in ((1,2),(2,1)):
        gh.append(B(tb-8*k,tb+L-8*k,taper(tb-8*k,L,2.2,7),lambda t,s,rs,c=c: c if (int(t)+int(s))%2==0 else None))
    return gh+p
@reg(19)  # 보이드 팽
def _():
    p,tb,L=sword(32,5.4,3,curve=-9,gw=6,gr=9,mode='dark',pommel=3)
    p[0]=B(tb,tb+L,lambda t:5.2*(1-((t-tb)/L)**1.4)+.3,blade_col(mode='dark'),lambda t:-9*((t-tb)/L)**2)
    p+= [D(tb-.5,0,2.4,4),D(tb-.5,0,1.2,0)]; return p
@reg(20)  # 아스트랄 엣지
def _():
    tb=-6;P_=[B(tb-10,tb+34,lambda t:5*math.sin(math.pi*(t-(tb-10))/44)**.8,blade_col(True,'dark')),
      B(tb-14,tb-8,5.5,METAL),grip(-30,tb-14,1.6),
      dia(tb+10,0,3.6,4),dia(tb+10,0,1.8,0)]
    P_+= frags([(tb+32,-10,1.8),(tb+26,10,1.5),(tb-8,-11,1.5),(tb-16,10,1.3),(tb+42,5,1.2)])
    P_.append(D(-31,0,2.6,sph(-31,0,2.6)))
    return P_
# --- 둔기
def haft(t0,t1,w=2.1,col=WOOD): return B(t0,t1,w,col)
@reg(21)
def _():
    return [B(-34,28,lambda t:2.1 if t<-6 else min(7,2.1+(t+6)*.18) if t<20 else max(0,7-(t-20)*0.9),WOOD),
            D(-34,0,2.8,sph(-34,0,2.8,(3,2,2,1))),B(-14,-12,2.6,1)]
@reg(22)
def _():
    P_=[haft(-34,12),D(-34,0,2.8,sph(-34,0,2.8)),B(8,12,3.5,METAL),B(12,30,5.6,METAL),B(12,14,6.4,DARKM),B(24,26,6.4,DARKM),
        D(30,0,5.6,sph(30,0,5.6))]
    for k in range(3): P_.append(dia(19+k*0,(k-1)*3.6,1,0))
    return P_
@reg(23)
def _():
    hc=lambda t,s,rs:4 if t>22.5 else 3 if t>18 else 2 if t>15.5 else 1
    return [haft(-35,18,2.2),D(-35,0,2.8,sph(-35,0,2.8,(3,2,2,1))),B(14,25,11,hc),B(25,26.5,10,0),B(14,15.5,10.5,0),B(10,14,2.6,METAL)]
@reg(24)  # 플레일
def _():
    P_=[haft(-34,-6),D(-34,0,2.8,sph(-34,0,2.8,(3,2,2,1))),B(-9,-5,2.8,METAL)]
    for i,t in enumerate((-2,3,8,13)): P_.append(R(t,(1.2 if i%2 else -1.2),2.6,1.3,cyl((4,3,3,2))))
    P_+= [D(24,0,9,sph(24,0,9))]
    for a in range(0,360,60):
        P_.append(D(24+5.5*math.cos(math.radians(a)),5.5*math.sin(math.radians(a)),1.2,0))
    P_.append(D(24,0,2,3))
    return P_
@reg(25)  # 워해머
def _():
    f=lambda t,s,rs:4 if t>20 else 3 if t>16 else 2
    return [haft(-35,20,2.2),D(-35,0,2.8,sph(-35,0,2.8,(3,2,2,1))),
      B(12,26,5.2,cyl((3,2,2,1))),B(11,27,3,METAL),
      B(12,26,3.4,f,off=lambda t:8.2), B(11,27,1,0,off=lambda t:11.6),
      P([(14,-5),(21,-5),(18,-16)],METAL),P([(14,-5),(21,-5),(18,-12)],cyl((3,3,2,2))),
      P([(26,-2),(26,2),(34,0)],METAL),B(8,12,2.8,METAL)]
@reg(26)  # 모닝스타
def _():
    P_=[haft(-34,8),D(-34,0,2.8,sph(-34,0,2.8,(3,2,2,1))),B(6,12,3,METAL)]
    cx=22
    for a in range(0,360,30):
        r=math.radians(a); P_.append(P([(cx+8*math.cos(r-.25),8*math.sin(r-.25)),(cx+14.5*math.cos(r),14.5*math.sin(r)),(cx+8*math.cos(r+.25),8*math.sin(r+.25))],cyl((3,3,2,1)) ))
    P_+= [D(cx,0,9,sph(cx,0,9)),R(cx,0,9,1,0),D(cx,0,2,0)]
    return P_
@reg(27)  # 스매셔
def _():
    P_=[haft(-35,14,3),D(-35,0,3.6,sph(-35,0,3.6,(3,2,2,1))),B(10,16,4.2,METAL),B(14,34,10,METAL),B(14,16.5,11,DARKM),B(30,32.5,11,DARKM),B(21,23,11,DARKM),D(34,0,10,sph(34,0,10))]
    for t in (19,27):
        for s in (-5.5,0,5.5): P_.append(dia(t,s,1.5,0))
    return P_
@reg(28)  # 아이언 앤빌 해머
def _():
    top=lambda t,s,rs:4 if t>25 else 3 if t>22 else 2
    return [haft(-35,10,2.2),D(-35,0,2.8,sph(-35,0,2.8,(3,2,2,1))),
      B(10,14,10,METAL),B(14,20,5.5,DARKM),B(19,25,10,METAL),
      B(25,31,13,top),P([(25,-13),(31,-13),(26,-24)],cyl((3,3,2,2))),B(25,26,13,0),
      B(10,11,10,0),B(30.5,31.5,13,4),B(14,20,1.6,1)]
@reg(29)  # 그래비티 몰
def _():
    P_=[haft(-35,6,2.4),D(-35,0,3,sph(-35,0,3,(3,2,2,1)))]
    for sg in (-1,1):
        P_.append(P([(8,sg*2),(14,sg*17),(30,sg*19),(34,sg*10),(26,sg*4),(20,sg*2)],METAL))
        P_.append(P([(14,sg*11),(30,sg*14),(28,sg*7),(18,sg*6)],DARKM))
    P_+= [D(21,0,9,sph(21,0,9,(4,3,2,1))),R(21,0,9,1.2,0),D(21,0,5,0),D(21,0,2.6,4),R(21,0,13,1,3)]
    return P_
@reg(30)  # 오메가 임팩트
def _():
    P_=[haft(-35,2,2.6),B(-12,-9,3.4,METAL),B(-26,-23,3.4,METAL),D(-35,0,3.4,sph(-35,0,3.4))]
    for sg in (-1,1):
        P_.append(P([(2,sg*2),(8,sg*18),(32,sg*21),(37,sg*10),(28,sg*5),(14,sg*3)],METAL))
        P_.append(P([(10,sg*12),(31,sg*15),(30,sg*8),(16,sg*5)],DARKM))
        P_.append(P([(31,sg*20),(36,sg*14),(35,sg*21)],4))
    P_+= [R(21,0,10.5,2.4,4),D(21,0,8,0),D(21,0,4,4),D(21,0,2,0)]
    P_+= frags([(34,0,1.8),(6,-14,1.3),(6,14,1.3)]); return P_
# --- 창
SH=lambda: WOOD
@reg(31)
def _():
    return [haft(-36,26,1.9),B(26,37,lambda t:max(0,2.4-(t-26)*.21),cyl((3,3,2,1))),B(24,26,2.4,1),D(-36,0,2.3,sph(-36,0,2.3,(3,2,2,1)))]
@reg(32)
def _():
    return [haft(-36,24,1.9),B(22,26,3,METAL),leaf(24,14,4.4,blade_col(True),pw=.6),D(-36,0,2.3,sph(-36,0,2.3,(3,2,2,1)))]
@reg(33)
def _():
    P_=[haft(-36,22,1.9),B(20,23,3,METAL),B(22,38,taper(22,16,3.3,11),blade_col(True))]
    for t in (-26,-12,2): P_.append(B(t,t+1.4,2.8,1))
    P_.append(D(-36,0,2.4,sph(-36,0,2.4)));return P_
@reg(34)  # 할버드
def _():
    P_=[haft(-36,26,1.9),B(24,27,2.8,METAL),B(26,38,taper(26,12,2.2,9),blade_col(True)),
      P([(14,2),(14,13),(20,12),(26,6),(26,2)],METAL),P([(15,3),(15,10),(19,9),(24,5),(24,3)],cyl((3,3,3,2))),
      P([(17,-2),(25,-2),(25,-9),(22,-7)],METAL),B(12,15,2.8,METAL),D(-36,0,2.4,sph(-36,0,2.4))]
    return P_
@reg(35)  # 글레이브
def _():
    tb=12
    return [haft(-36,tb+2,1.9),B(tb-2,tb+2,2.8,METAL),
      B(tb,tb+25,lambda t:4.6*(1-((t-tb)/25)**2.2)+.4 if t<tb+22 else max(0,(tb+25-t)/3*1.2),blade_col(True),lambda t:-7*((t-tb)/25)**2+0),
      D(-36,0,2.4,sph(-36,0,2.4))]
@reg(36)  # 파르티잔
def _():
    P_=[haft(-36,20,1.9),B(18,21,2.8,METAL),B(21,38,taper(21,17,3.4,11),blade_col(True))]
    for sg in (-1,1): P_.append(P([(20,sg*1.5),(26,sg*8),(30,sg*7),(26,sg*2)],METAL))
    P_.append(D(-36,0,2.4,sph(-36,0,2.4)));return P_
@reg(37)  # 랜스
def _():
    P_=[B(-36,12,lambda t:3.4+(t+36)*0.03,METAL),B(10,38,taper(10,28,5.6,26),METAL),B(10,12,6,DARKM),
      B(6,9,9,METAL),B(6,7,9.5,0),B(-16,-12,4.8,DARKM),D(-36,0,3.6,sph(-36,0,3.6))]
    P_.append(B(12,36,0.8,1)); return P_
@reg(38)  # 트라이던트
def _():
    P_=[haft(-36,20,1.9),B(18,21,3.2,METAL),B(21,24,7.6,METAL),B(22,40,taper(22,18,1.8,8),blade_col(True))]
    for sg in (-1,1):
        P_.append(B(22,34,1.4,blade_col(True),off=lambda t,sg=sg:sg*7*(1 if t<28 else 1)))
        P_.append(P([(34,sg*5.6),(34,sg*8.4),(40,sg*7)],4))
        P_.append(B(21,24,1.8,METAL,off=lambda t,sg=sg:sg*6.8))
    P_.append(D(-36,0,2.4,sph(-36,0,2.4)));return P_
@reg(39)  # 발키리 랜스
def _():
    P_=[haft(-36,18,2.1),B(16,19,3.2,METAL),B(18,40,taper(18,22,3.2,14),blade_col(True))]
    for sg in (-1,1):
        for k,(t,w) in enumerate(((19,15),(22,13),(25,10),(28,7))):
            P_.append(P([(t,sg*2),(t+3,sg*w),(t+8,sg*(w-3)),(t+6,sg*2)],cyl((4,3,3,2)) if k%2==0 else METAL))
    P_+= [D(26,0,2.2,0),D(26,0,1,4),D(-36,0,2.4,sph(-36,0,2.4))]
    return P_
@reg(40)  # 세레스티얼 스피어
def _():
    P_=[haft(-36,14,2.2,METAL),B(-20,-17,3,DARKM),B(-6,-3,3,DARKM),B(14,42,taper(14,28,4.2,18),blade_col(True,'dark')),
      B(12,16,3.6,METAL),R(20,0,8.5,1.6,4),D(20,0,4,0),D(20,0,2,4),D(-36,0,2.6,sph(-36,0,2.6))]
    for sg in (-1,1): P_.append(P([(14,sg*2),(24,sg*13),(22,sg*3)],METAL))
    P_+= frags([(36,-9,1.6),(30,10,1.4),(4,-10,1.4),(-6,9,1.2)]);return P_
# --- 특수
@reg(41)  # 합성 코어 스톤
def _():
    hexp=[(math.sin(a)*21,math.cos(a)*21) for a in [k*math.pi/3 for k in range(6)]]
    P_=[P([(s_,t_) for (t_,s_) in hexp],4)]
    for k in range(6):
        a=k*math.pi/3; b=(k+1)*math.pi/3
        c=[3,2,1,2,3,4][k]
        P_.append(P([(0,0),(21*math.sin(a)*1,21*math.cos(a)),(21*math.sin(b),21*math.cos(b))],c))
    P_+= [P([(0,-8),(8,0),(0,8),(-8,0)],0),P([(0,-5),(5,0),(0,5),(-5,0)],4),D(0,0,1.8,0)]
    return P_
@reg(42)  # 기어 엣지
def _():
    P_=[haft(-36,-12,2.2,METAL),D(-36,0,2.8,sph(-36,0,2.8)),B(-4,36,taper(-4,40,4.6,12),blade_col(True))]
    ct=-6
    n=10
    for k in range(n):
        a=k*2*math.pi/n
        P_.append(P([(ct+11*math.cos(a-.22),11*math.sin(a-.22)),(ct+16*math.cos(a-.12),16*math.sin(a-.12)),(ct+16*math.cos(a+.12),16*math.sin(a+.12)),(ct+11*math.cos(a+.22),11*math.sin(a+.22))],METAL))
    P_+= [D(ct,0,12.5,sph(ct,0,12.5)),R(ct,0,12.5,1.2,0),D(ct,0,6,0),D(ct,0,3,4)]
    return P_
@reg(43)  # 링 블레이드
def _():
    P_=[haft(-36,-12,2.4,METAL),D(-36,0,3,sph(-36,0,3)),B(-14,-9,3.6,METAL)]
    ct=10
    P_+= [R(ct,0,21,6,cyl((4,3,2,1))),R(ct,0,21,1.2,0),R(ct,0,15.5,1.2,0),R(ct,0,18.5,1,4)]
    n=12
    for k in range(n):
        a=k*2*math.pi/n+0.2
        P_.append(P([(ct+15*math.cos(a-.15),15*math.sin(a-.15)),(ct+10*math.cos(a),10*math.sin(a)),(ct+15*math.cos(a+.15),15*math.sin(a+.15))],4))
    P_+= [D(-8,0,3,0),D(-8,0,1.5,4)]
    return P_
@reg(44)  # 프리즘 셰이버
def _():
    P_=[haft(-36,-8,2.2,METAL),D(-36,0,2.8,sph(-36,0,2.8)),B(-12,-6,4,METAL)]
    pts=[(-6,0),(8,9),(36,0),(8,-9)]
    P_+= [P(pts,4),P([(-6,0),(8,9),(36,0)],2),P([(-6,0),(8,-9),(36,0)],3),P([(8,-9),(36,0),(8,0)],4),P([(8,9),(36,0),(8,0)],1),
          L((-6,0),(36,0),1,0),L((8,-9),(8,9),1,0)]
    return P_
@reg(45)  # 코어 해머
def _():
    P_=[haft(-36,12,2.2),D(-36,0,2.8,sph(-36,0,2.8,(3,2,2,1))),B(6,12,3,METAL)]
    for sg in (-1,1):
        P_.append(B(14,32,7.5,METAL,off=lambda t,sg=sg:sg*13.5)); P_.append(B(14,32,7.5,DARKM if sg>0 else METAL,off=lambda t,sg=sg:sg*13.5))
        P_.append(B(14,15.4,7.6,0,off=lambda t,sg=sg:sg*13.5)); P_.append(B(30.6,32,7.6,0,off=lambda t,sg=sg:sg*13.5))
    P_+= [B(14,32,6,cyl((3,2,2,1))),D(23,0,8.5,sph(23,0,8.5)),R(23,0,8.5,1.2,0),D(23,0,4.4,0),D(23,0,2.4,4)]
    return P_
@reg(46)  # 아크 낫
def _():
    P_=[haft(-36,24,2,METAL),D(-36,0,2.6,sph(-36,0,2.6)),B(-20,-17,3,DARKM),B(-6,-3,3,DARKM),B(22,26,3.2,METAL)]
    a=(18,18,18); 
    P_.append(CR((24,15,17),(30,22,15),blade_col(True)))
    P_.append(CR((24,15,17),(30,22,15),lambda t,s,rs:4 if math.hypot(t-30,s-22)<15.9 else (3 if (s-15)<-0 else 2)))
    P_.append(P([(28,2),(34,-4),(26,5)],METAL))
    return P_
@reg(47)  # 오비탈 글레이브
def _():
    P_=[haft(-36,12,2,METAL),D(-36,0,2.6,sph(-36,0,2.6)),B(10,13,3,METAL)]
    P_+= [B(10,40,taper(10,30,3.8,14),blade_col(True,'dark')),R(16,0,10,1.6,4),R(16,0,6.5,1,3),D(16,0,2.6,0),D(16,0,1.2,4)]
    for sg in (-1,1): P_.append(P([(12,sg*2),(18,sg*8),(16,sg*2)],METAL))
    P_+= frags([(34,-10,1.8),(27,11,1.6),(4,-10,1.5),(-4,10,1.3),(38,7,1.2)]);return P_
@reg(48)  # 퀀텀 크레센트
def _():
    P_=[haft(-36,-8,2.4,METAL),D(-36,0,3,sph(-36,0,3)),B(-24,-21,3.2,DARKM),B(-14,-11,3.2,DARKM)]
    A=(8,0,25);Bc=(17,0,20)
    P_.append(CR(A,Bc,lambda t,s,rs:4 if math.hypot(t-17,s)<21.4 else (1 if rs<0 else 0)))
    P_.append(CR(A,(15,0,21),lambda t,s,rs:2 if (math.hypot(t-8,s)<22 and math.hypot(t-8,s)>19) else None))
    P_+= [D(-2,0,3.4,0),D(-2,0,1.8,4)]
    P_+= frags([(30,-4,1.3),(30,4,1.3)],4)
    return P_
@reg(49)  # 에테르 시어
def _():
    P_=[]
    for sg in (-1,1):
        P_.append(L((-20,-sg*13),(36,sg*8),5,blade_col(True,'std')))
        P_.append(L((-20,-sg*13),(36,sg*8),5,lambda t,s,rs:None))
    # 대칭 교차 날: 중앙 피벗
    P_=[L((-8,-12),(38,8),5.4,lambda t,s,rs:4 if rs<-.2 else 2), L((-8,12),(38,-8),5.4,lambda t,s,rs:3 if rs<0 else 1)]
    P_+= [R(-18,-12,6,2.2,METAL),R(-18,12,6,2.2,METAL),L((-14,-9),(-4,-2),3,METAL),L((-14,9),(-4,2),3,METAL)]
    P_+= [D(6,0,3.4,0),D(6,0,1.8,4)]
    P_+= frags([(30,0,1.5),(-26,0,1.3)]);return P_
@reg(50)  # 퓨전 아포칼립스
def _():
    P_=[haft(-36,-12,2.4,METAL),D(-36,0,3,sph(-36,0,3)),B(-26,-23,3.6,DARKM)]
    P_+= [B(-12,42,taper(-12,54,5,20),blade_col(True,'dark')),B(-14,-9,9,METAL)]
    for sg in (-1,1):
        P_.append(P([(-8,sg*3),(8,sg*18),(26,sg*16),(14,sg*3)],METAL))
        P_.append(P([(2,sg*7),(10,sg*14),(22,sg*13),(12,sg*5)],DARKM))
        P_.append(P([(22,sg*3),(32,sg*10),(30,sg*3)],4))
    P_+= [R(12,0,12,1.6,4),R(12,0,16.5,1,3),D(12,0,7,0),D(12,0,4.4,4),D(12,0,2.2,0)]
    P_+= frags([(40,-9,1.6),(34,10,1.5),(-4,14,1.3),(-4,-14,1.3),(46,6,1.1)]);return P_
# ---------- 렌더 ----------
def render(parts):
    k=1.0
    while True:
        out=_render(parts,k)
        edge=any(out[y][x] is not None for y in range(S) for x in (0,S-1)) or any(out[y][x] is not None for x in range(S) for y in (0,S-1))
        if not edge or k<0.6: return out
        k-=0.03
def _render(parts,k):
    grid=[[None]*S for _ in range(S)]
    for y in range(S):
        for x in range(S):
            t,s=tr(x,y); t/=k; s/=k; c=None
            for p in parts:
                v=p(t,s)
                if v is not None: c=v
            grid[y][x]=c
    out=[[None]*S for _ in range(S)]
    for y in range(S):
        for x in range(S):
            if grid[y][x] is not None: out[y][x]=grid[y][x]; continue
            for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)):
                xx,yy=x+dx,y+dy
                if 0<=xx<S and 0<=yy<S and grid[yy][xx] is not None: out[y][x]=0;break
    return out
def save(out,path):
    im=Image.new('RGBA',(S,S),(0,0,0,0))
    for y in range(S):
        for x in range(S):
            if out[y][x] is not None: im.putpixel((x,y),PAL[out[y][x]]+(255,))
    im.save(path)
    return im
EN="""rusted_iron_sword forged_longsword katana saber bastard_sword rapier greatsword monochrome_blade eclipse_sword zenith_sovereign
pocket_dagger stiletto kunai kukri twin_edge_dagger shadow_kris chakram_edge phantom_knife void_fang astral_edge
wooden_club iron_mace smithy_hammer flail warhammer morning_star smasher_mace iron_anvil_hammer gravity_maul omega_impact
wooden_spear iron_spear spear halberd glaive partisan lance trident valkyrie_lance celestial_spear
synthesis_core_stone gear_edge ring_blade prism_shaver core_hammer arc_scythe orbital_glaive quantum_crescent aether_shear fusion_apocalypse""".split()
if __name__=='__main__':
    import sys
    here=os.path.dirname(os.path.abspath(__file__))
    cat=json.load(open(os.path.join(here,'weapons_50_catalog.json'),encoding='utf8'))
    od=os.path.join(here,'output_weapons_png'); os.makedirs(od,exist_ok=True)
    ims=[]
    for it in cat:
        n=it['no']; out=render(W[n]())
        edge=any(out[y][x] is not None for y in range(S) for x in (0,S-1)) or any(out[y][x] is not None for x in range(S) for y in (0,S-1))
        if edge: print('WARN 가장자리 접촉',it['id'])
        ims.append(save(out,os.path.join(od,f"{it['id'].lower()}_{EN[n-1]}.png")))
    sheet=Image.new('RGBA',(10*68,5*68),(120,150,190,255))
    for i,im in enumerate(ims): sheet.alpha_composite(im,((i%10)*68+2,(i//10)*68+2))
    sheet=sheet.resize((sheet.width*2,sheet.height*2),Image.NEAREST); sheet.save(os.path.join(here,'sheet.png'))
