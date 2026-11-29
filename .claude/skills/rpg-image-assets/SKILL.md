---
name: rpg-image-assets
description: 2D RPG 스프라이트·이펙트·아이콘 이미지 에셋 생성/가공/최적화 워크플로우. 새 이미지 추가·교체·용량 최적화 시 사용.
---
# rpg-image-assets

## 0. 재활용 우선
- 새로 만들기 전 `ls assets/sprites assets/art` + Grep으로 기존 에셋/참조 확인. 색 변형·플립·크롭으로 해결 가능하면 재사용.
- 현황: `assets/sprites/*.png`(캐릭터 도트, 투명 PNG, 예 296x536), `assets/art/*.jpg`(일러스트), 아이콘은 `js/ui/icons.js`(Lucide 인라인 SVG). 빌드 시 `www/`로 복사(`npm run build:web`) — `www/`는 직접 수정 금지.

## 1. 규격
- 스프라이트/이펙트/아이콘: **투명 배경 PNG(또는 WebP)**, 프레임 크기 균일, 시트는 가로 정렬 그리드(예 64x64 × N), 피벗 = 하단 중앙, 가장자리 1~2px 패딩(블리딩 방지).
- 도트 느낌 유지: 리사이즈는 nearest-neighbor(`-filter point`), 정수 배율만.
- 이름: `소문자_스네이크.png`, 시트는 `name_{w}x{h}_{frames}.png`.
- 아이콘은 가능하면 SVG(Lucide) 우선, 래스터는 48/96px 2종.

## 2. 생성
- 생성: `python3 scripts/gen-image.py "프롬프트" out.png [--size 1024x1024] [--opaque]` (OpenAI gpt-image-1, 기본 투명 PNG). 키는 환경 네트워크 시크릿(api.openai.com)으로 주입, 코드/커밋에 하드코딩 금지. 프롬프트 예: "pixel art, side view, single sprite, transparent background, no text". 생성 후 3~4단계(트림·최적화) 적용, 기존 에셋과 스타일 일치 확인.
- 이펙트는 절차적 생성(Python PIL 방사형 그라디언트/스파크/슬래시)이 AI 생성보다 일관·경량.

## 3. 가공 (ImageMagick `convert`, PIL 설치됨)
- 배경 제거: `convert in.png -fuzz 8% -transparent "#ffffff" out.png`
- 트림: `convert in.png -trim +repage out.png`
- 리사이즈: `convert in.png -filter point -resize 200% out.png`
- 시트 합치기: `convert f*.png +append sheet.png`

## 4. 최적화
- 최적화 스크립트: `python3 scripts/optimize-assets.py <경로...> [--webp] [--max 512]` (투명 유지, 최대 변 제한, 팔레트/optimize PNG, 용량 전후 출력).
- 일러스트(불투명)는 JPG q80~85 또는 WebP q80, 스프라이트는 PNG 팔레트(≤256색)/WebP lossless. 모바일 기준 개당 ≤100KB 목표.
- 적용 후 `npm run build:web`, 참조 경로 확인(Grep).
