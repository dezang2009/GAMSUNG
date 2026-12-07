#!/usr/bin/env python3
"""
Claude Code 도트 몬스터 30종 자동 검증 스크립트:
파일 수, 투명 배경 RGBA, 무채색 팔레트 여부를 검증합니다.
"""
import json
import os
from PIL import Image

CATALOG_PATH = "monsters_30_catalog.json"
OUTPUT_DIR = "output_monsters_png"

def is_grayscale_pixel(r, g, b, a):
    if a == 0:
        return True
    return r == g == b

def verify():
    with open(CATALOG_PATH, "r", encoding="utf-8") as f:
        catalog = json.load(f)

    files = sorted(os.listdir(OUTPUT_DIR)) if os.path.exists(OUTPUT_DIR) else []
    png_files = [fn for fn in files if fn.lower().endswith(".png")]

    missing = []
    invalid_mode = []
    colored_files = []

    for item in catalog:
        mid = item["id"].lower()
        matched = [fn for fn in png_files if fn.lower().startswith(mid)]
        if not matched:
            missing.append(item["id"])
            continue
        path = os.path.join(OUTPUT_DIR, matched[0])
        img = Image.open(path)
        if img.mode != "RGBA":
            invalid_mode.append(matched[0])
            img = img.convert("RGBA")
        pixels = list(img.getdata())
        if any(not is_grayscale_pixel(r, g, b, a) for (r, g, b, a) in pixels):
            colored_files.append(matched[0])

    print(f"총 카탈로그: {len(catalog)}종 / 생성된 PNG: {len(png_files)}개")
    print(f"누락 ID ({len(missing)}): {missing}")
    print(f"RGBA 아님 ({len(invalid_mode)}): {invalid_mode}")
    print(f"채색 픽셀 포함 ({len(colored_files)}): {colored_files}")

if __name__ == "__main__":
    verify()
