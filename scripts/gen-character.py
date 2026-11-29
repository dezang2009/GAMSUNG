#!/usr/bin/env python3
"""새 캐릭터 일러스트 + 도트 스프라이트를 OpenAI 이미지 API로 만든다 (기존 캐릭터와 같은 화풍을 참고 이미지로 넘긴다).
키는 환경변수 OPENAI_API_KEY (코드/저장소에 넣지 않는다).
사용: OPENAI_API_KEY=... python3 scripts/gen-character.py <id> "<외모 설명>" [--art-only|--sprite-only] [--quality medium]
결과: assets/art/<id>.jpg (612x890), assets/sprites/<id>.png (252x370, 투명)"""
import os, sys, json, subprocess, base64, tempfile
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
KEY = os.environ.get('OPENAI_API_KEY')
if not KEY: sys.exit('OPENAI_API_KEY 환경변수가 필요합니다')
args = sys.argv[1:]
if len(args) < 2: sys.exit(__doc__)
cid, desc = args[0], args[1]
quality = args[args.index('--quality') + 1] if '--quality' in args else 'medium'
ART_REFS = ['jeongdaeun', 'hannari', 'kangjunho', 'ohminseok']
SPR_REFS = ['jeongdaeun', 'kangjunho']

def edit(prompt, refs, size, out_png, transparent=False):
    cmd = ['curl', '-sS', '-m', '300', 'https://api.openai.com/v1/images/edits', '-H', f'Authorization: Bearer {KEY}',
           '-F', 'model=gpt-image-1', '--form-string', f'prompt={prompt}', '-F', f'size={size}', '-F', f'quality={quality}', '-F', 'n=1']
    if transparent: cmd += ['-F', 'background=transparent', '-F', 'output_format=png']
    for r in refs: cmd += ['-F', f'image[]=@{r}']
    res = json.loads(subprocess.run(cmd, capture_output=True, text=True).stdout or '{}')
    if 'data' not in res: sys.exit('API 오류: ' + json.dumps(res, ensure_ascii=False)[:400])
    open(out_png, 'wb').write(base64.b64decode(res['data'][0]['b64_json']))

tmp = tempfile.mkdtemp()
art_png = os.path.join(tmp, f'{cid}_art.png')
art_jpg = os.path.join(ROOT, 'assets', 'art', f'{cid}.jpg')
if '--sprite-only' not in args:
    prompt = ('Create a NEW, different character in exactly the same art style as the reference images: polished semi-realistic anime illustration of a Korean office worker, '
              'waist-up portrait, bright modern city office district with glass skyscrapers behind, daylight, wearing an employee ID card on a lanyard. '
              'The new character must have a clearly different face, hairstyle, hair color, age and personality from every reference image. '
              f'Character: {desc}. Vertical portrait, no text, no watermark.')
    edit(prompt, [os.path.join(ROOT, 'assets', 'art', f'{r}.jpg') for r in ART_REFS], '1024x1536', art_png)
    im = Image.open(art_png).convert('RGB'); im = im.resize((612, 890), Image.LANCZOS); im.save(art_jpg, quality=86, optimize=True)
    print('art ->', art_jpg, os.path.getsize(art_jpg) // 1024, 'KB')
if '--art-only' not in args:
    src = art_jpg
    prompt = ('Turn the FIRST image (the new character) into a chibi pixel-art sprite in the same style as the other reference sprites: '
              'chunky pixels with dark outline, big head, small body, full-body front view standing, same outfit and hair colors as the first image, employee ID lanyard. '
              'Transparent background, no ground shadow, no text.')
    spr_png = os.path.join(tmp, f'{cid}_spr.png')
    edit(prompt, [src] + [os.path.join(ROOT, 'assets', 'sprites', f'{r}.png') for r in SPR_REFS], '1024x1536', spr_png, transparent=True)
    im = Image.open(spr_png).convert('RGBA')
    bbox = im.getbbox()
    if bbox: im = im.crop(bbox)
    # 칸이 큼직한 도트 느낌: 작게 줄였다가 최근접으로 키운다
    w = 84; h = max(1, round(im.height * w / im.width)); small = im.resize((w, h), Image.LANCZOS)
    a = small.getchannel('A').point(lambda v: 255 if v > 110 else 0); small.putalpha(a)
    scale = 370 / h if h * 3 > 370 else 3
    big = small.resize((round(w * scale), round(h * scale)), Image.NEAREST)
    if big.height > 370 or big.width > 252:
        big.thumbnail((252, 370), Image.NEAREST)
    out = os.path.join(ROOT, 'assets', 'sprites', f'{cid}.png'); big.save(out, optimize=True)
    print('sprite ->', out, big.size, os.path.getsize(out) // 1024, 'KB')
