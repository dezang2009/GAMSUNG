#!/usr/bin/env python3
"""OpenAI gpt-image 생성. 사용: gen-image.py "프롬프트" out.png [--size 1024x1024] [--opaque] [--model gpt-image-1]
키는 프록시가 주입(환경변수 OPENAI_API_KEY 있으면 사용, 없으면 더미). 기본: 투명 배경 PNG."""
import sys, os, json, base64, urllib.request
a = sys.argv[1:]
def opt(n, d): return a[a.index(n) + 1] if n in a else d
pos = [x for i, x in enumerate(a) if not x.startswith("--") and (i == 0 or a[i-1] not in ("--size", "--model"))]
if len(pos) < 2: sys.exit(__doc__)
body = {"model": opt("--model", "gpt-image-1"), "prompt": pos[0], "size": opt("--size", "1024x1024"), "n": 1}
if "--opaque" not in a:
    body.update(background="transparent", output_format="png")
req = urllib.request.Request("https://api.openai.com/v1/images/generations", json.dumps(body).encode(),
    {"Content-Type": "application/json", "Authorization": "Bearer " + os.environ.get("OPENAI_API_KEY", "dummy")})
try:
    d = json.load(urllib.request.urlopen(req, timeout=180))
except urllib.error.HTTPError as e:
    sys.exit(f"HTTP {e.code}: {e.read()[:300].decode()}")
open(pos[1], "wb").write(base64.b64decode(d["data"][0]["b64_json"]))
print("saved", pos[1])
