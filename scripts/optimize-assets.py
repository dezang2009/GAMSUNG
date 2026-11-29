#!/usr/bin/env python3
"""투명 유지 이미지 최적화. 사용: optimize-assets.py <파일|폴더>... [--webp] [--max N]"""
import sys, os
from PIL import Image
args = sys.argv[1:]
webp = "--webp" in args
mx = int(args[args.index("--max") + 1]) if "--max" in args else 0
paths = [a for i, a in enumerate(args) if not a.startswith("--") and (i == 0 or args[i-1] != "--max")]
files = []
for p in paths:
    if os.path.isdir(p):
        files += [os.path.join(d, f) for d, _, fs in os.walk(p) for f in fs if f.lower().endswith((".png", ".jpg", ".jpeg"))]
    else:
        files.append(p)
for f in files:
    im = Image.open(f); before = os.path.getsize(f)
    if mx and max(im.size) > mx:
        im.thumbnail((mx, mx), Image.LANCZOS)
    ext = os.path.splitext(f)[1].lower()
    out = os.path.splitext(f)[0] + (".webp" if webp else ext)
    if webp:
        im.save(out, "WEBP", quality=80, lossless=(im.mode == "RGBA"))
    elif ext == ".png":
        im.save(out, "PNG", optimize=True)
    else:
        im.convert("RGB").save(out, "JPEG", quality=82, optimize=True)
    print(f"{f}: {before//1024}KB -> {os.path.getsize(out)//1024}KB")
