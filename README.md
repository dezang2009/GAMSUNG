# 직장인 RPG

모바일 세로 화면용 턴제 RPG. 웹(HTML/CSS/JS)으로 만들고 나중에 Capacitor로 APK 변환한다.

## 실행
```
npm start          # http://localhost:8080 (빌드 없음, 의존성 없음)
npm test           # 전투/진행 로직 테스트
npm run sim        # 밸런스 시뮬레이션 (자동 전투 300회)
```
## APK 만들기 (Capacitor)
```
export ANDROID_HOME=/path/to/android-sdk   # platforms;android-34, build-tools;34.0.0 필요, JDK 17+
npm install
npm run apk        # android/app/build/outputs/apk/debug/app-debug.apk
```
디버그 서명 APK라 직접 설치(사이드로드)용이다. 스토어 배포에는 릴리스 서명이 필요하다.

ES 모듈을 쓰므로 `file://`로는 열리지 않는다. 반드시 `npm start`로 연다.

## 진행 단계
1. 전투 + 승진 던전 핵심 루프 — 완료
1.5. 6인 파티 개편(편성, 게이지 공격, 부서 리더, 특성 30개, 결과 화면) — **완료(확인 대기)**
2. 장비·성장
3. 회사 생활 시스템 (주식은 제외로 결정)
4. 환생·도감·업적
5. APK 변환

## 아이템
- 지원(커피 +15% / 비타민 +30% 공격력, 수면제 30% / 보너스 50% 회복): 전투 중 사용, 행동 소모 없음. 일반 스테이지 30%, 지원축제 50% 드랍(종류당 2~5개)
- 강화(하얀/노란/빨간 봉투 EXP 20/50/100): 일반 15/10/5%, 강화축제 40/25/15% 드랍(2~5개). 가방·캐릭터 화면에서 사용
- 진급(캐릭터별 기념주화/트로피): 이벤트 `OOO의 연말결산` NORMAL/HARD 클리어 시 1개, 10개로 일반형→승진형→완성형 (능력치 ×1.2 / ×1.45)
- 이벤트 스테이지는 영업팀 1F 클리어 후 열림 (`js/data/stages.js` EVENT_STAGES). 도트 아이콘은 `python3 scripts/make-item-icons.py`로 생성

## 구조
- `js/game/` 순수 로직 (battle, party, progress, rng) — DOM 없음
- `js/data/characters.js` 캐릭터 8명, 부서 리더 버프, 특성 30개 / `items.js` 아이템 / `stages.js` 스테이지 밸런스
- `js/ui/` 화면, 전투 연출
- `data/characters.source.json` 이미지 시트에서 옮긴 원본 수치 (밸런스에 직접 쓰지 않음)
- `assets/` 폰트, 일러스트, 도트 (출처는 THIRD_PARTY.md)
