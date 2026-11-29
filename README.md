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

## 구조
- `js/game/` 순수 로직 (battle, party, progress, rng) — DOM 없음
- `js/data/characters.js` 캐릭터 8명, 부서 리더 버프, 특성 30개 / `items.js` 아이템 / `stages.js` 스테이지 밸런스
- `js/ui/` 화면, 전투 연출
- `data/characters.source.json` 이미지 시트에서 옮긴 원본 수치 (밸런스에 직접 쓰지 않음)
- `assets/` 폰트, 일러스트, 도트 (출처는 THIRD_PARTY.md)
