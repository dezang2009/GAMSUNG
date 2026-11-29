---
name: game-feel-vfx
description: 2D 웹 RPG 타격감·이펙트(히트스톱, 카메라 흔들림, 화이트 플래시, 스쿼시/스트레치, 데미지 넘버/파티클 풀링, onHit 중앙화). 전투 연출 추가·개선 시 사용.
---
# game-feel-vfx

> 대상: Phaser 2D 웹 RPG. 이 저장소(GAMSUNG)는 현재 Phaser 없는 DOM/JS 구조(`js/ui/battleView.js`, `js/game/battle.js`) → Phaser 용어는 CSS/WAAPI/rAF로 대응해 적용. 먼저 Grep으로 기존 연출 코드 확인 후 확장.

## 규칙
1. **onHit 중앙화**: 모든 피격은 `onHit({target, dmg, crit, source})` 한 곳으로. 여기서만 히트스톱·흔들림·플래시·넘버·파티클을 트리거(전투 로직과 연출 분리).
2. **히트스톱**: 일반 40~70ms, 크리 90~120ms. Phaser: `scene.time.timeScale`/tween `timeScale`을 잠깐 0.05~0.1로, 복구는 `time.delayedCall`. 중첩 시 최대값만 유지(타이머 갱신, 누적 금지).
3. **카메라 흔들림 감쇠**: `camera.shake(dur, intensity)` 재호출로 덮어쓰지 말 것. 강도 = 기본 × 감쇠(0.9^연속타수), 상한 clamp(≈0.01). 크리만 강하게.
4. **화이트 플래시**: Phaser `setTintFill(0xffffff)` → 60~80ms 후 `clearTint()`(DOM은 `filter: brightness(10)`). 진행 중 타이머 있으면 취소 후 재시작.
5. **스쿼시/스트레치**: 대상별 활성 트윈 핸들 저장 → 새 트윈 전 `stop()` + 원래 scale로 리셋(누적 변형 방지). 예: scaleX 1.15/scaleY 0.85 → 1, 100~140ms, `Back.easeOut`.
6. **풀링**: 데미지 넘버(Text)·파티클은 `Group`/배열 풀에서 `get()`→`setActive/Visible`, 종료 시 `kill`/반납. 생성/destroy 금지. 풀 크기 상한 초과 시 가장 오래된 것 재사용.
7. **성능**: 모바일 기준 동시 파티클 ≤ 40, 트윈 완료 콜백에서 반드시 정리. 연출 값은 상수 객체 한 곳(`FEEL = {...}`)에 모아 튜닝.

## 체크리스트
- [ ] 연타 시 스케일/틴트가 안 남는가 · [ ] 흔들림 폭주 없음 · [ ] 오브젝트 생성 없이 풀 재사용 · [ ] onHit 외부에 연출 호출 없음
