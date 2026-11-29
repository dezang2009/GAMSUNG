#!/usr/bin/env python3
"""아이템 도트 아이콘(16x16 → 4배 확대 64x64, 투명 PNG)을 절차적으로 만든다. 사용: python3 scripts/make-item-icons.py"""
from PIL import Image, ImageDraw
import os
OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'items')
os.makedirs(OUT, exist_ok=True)
K = (38, 28, 20, 255)  # 외곽선

def canvas(): 
    im = Image.new('RGBA', (16, 16), (0, 0, 0, 0)); return im, ImageDraw.Draw(im)
def save(im, name): im.resize((64, 64), Image.NEAREST).save(os.path.join(OUT, name + '.png'), optimize=True)

def envelope(name, c, shade):
    im, d = canvas()
    d.rectangle([1, 4, 14, 13], fill=K); d.rectangle([2, 5, 13, 12], fill=c)
    d.polygon([(2, 5), (13, 5), (8, 9)], fill=shade)
    d.line([(2, 5), (8, 9), (13, 5)], fill=K)
    d.rectangle([7, 8, 8, 9], fill=(214, 60, 60, 255) if name != 'env_red' else (250, 220, 90, 255))
    save(im, name)
envelope('env_white', (250, 248, 240, 255), (222, 218, 205, 255))
envelope('env_yellow', (250, 208, 70, 255), (226, 172, 40, 255))
envelope('env_red', (216, 58, 58, 255), (176, 36, 40, 255))

# 기념주화
im, d = canvas()
d.ellipse([1, 1, 14, 14], fill=K); d.ellipse([2, 2, 13, 13], fill=(244, 196, 60, 255))
d.ellipse([4, 4, 11, 11], outline=(200, 150, 30, 255)); d.rectangle([7, 5, 8, 10], fill=(200, 150, 30, 255))
d.point([(4, 3), (5, 3), (3, 4)], fill=(255, 240, 170, 255)); save(im, 'coin')

# 트로피
im, d = canvas()
d.rectangle([4, 1, 11, 8], fill=K); d.rectangle([5, 2, 10, 7], fill=(244, 196, 60, 255))
d.arc([0, 2, 5, 8], 90, 270, fill=K); d.arc([10, 2, 15, 8], 270, 90, fill=K)
d.rectangle([6, 8, 9, 11], fill=K); d.rectangle([7, 8, 8, 11], fill=(214, 164, 40, 255))
d.rectangle([4, 12, 11, 14], fill=K); d.rectangle([5, 12, 10, 13], fill=(150, 98, 52, 255))
d.point([(6, 3), (6, 4)], fill=(255, 240, 170, 255)); save(im, 'trophy')

# 커피
im, d = canvas()
d.rectangle([2, 5, 11, 13], fill=K); d.rectangle([3, 6, 10, 12], fill=(250, 248, 240, 255)); d.rectangle([3, 6, 10, 7], fill=(120, 74, 40, 255))
d.arc([9, 6, 15, 12], 270, 90, fill=K); d.rectangle([1, 14, 12, 14], fill=K)
d.line([(5, 1), (5, 3)], fill=(190, 190, 190, 255)); d.line([(8, 2), (8, 4)], fill=(190, 190, 190, 255)); save(im, 'coffee')

# 비타민 (병 + 알약)
im, d = canvas()
d.rectangle([4, 5, 11, 14], fill=K); d.rectangle([5, 6, 10, 13], fill=(255, 168, 60, 255)); d.rectangle([5, 9, 10, 11], fill=(255, 250, 235, 255))
d.rectangle([5, 2, 10, 4], fill=K); d.rectangle([6, 3, 9, 3], fill=(250, 250, 250, 255)); d.point([(6, 7), (6, 8)], fill=(255, 220, 160, 255)); save(im, 'vitamin')

# 수면제 (초승달 + 알약)
im, d = canvas()
d.ellipse([1, 1, 13, 13], fill=K); d.ellipse([2, 2, 12, 12], fill=(120, 130, 220, 255)); d.ellipse([6, 0, 15, 9], fill=(0, 0, 0, 0))
d.rectangle([7, 9, 14, 13], fill=K); d.rectangle([8, 10, 13, 12], fill=(250, 250, 250, 255)); d.rectangle([8, 10, 10, 12], fill=(240, 120, 150, 255)); save(im, 'sleeppill')

# 보너스 (돈다발)
im, d = canvas()
d.rectangle([1, 4, 14, 12], fill=K); d.rectangle([2, 5, 13, 11], fill=(110, 190, 110, 255))
d.rectangle([2, 7, 13, 9], fill=(250, 220, 90, 255)); d.rectangle([7, 6, 8, 10], fill=(200, 150, 30, 255)); d.point([(3, 6), (12, 10)], fill=(220, 255, 220, 255)); save(im, 'bonus')
print('ok', sorted(os.listdir(OUT)))
