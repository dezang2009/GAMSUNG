import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultState, expForNext, addExp, heroStats, stageStatus, currentStage, applyBattleResult, loadState, saveState, SAVE_KEY } from '../js/game/progress.js';
import { stageById, ZONES, MAX_LEVEL } from '../js/data/stages.js';

const win = (items = {}, stars = 3) => ({ over: 'win', stars, items });

test('레벨업: 경험치가 넘치면 여러 레벨이 오르고 만렙에서 멈춘다', () => {
  const s = defaultState();
  assert.deepEqual(addExp(s, expForNext(1) + expForNext(2)), [2, 3]);
  assert.equal(s.level, 3);
  addExp(s, 999999);
  assert.equal(s.level, MAX_LEVEL);
  assert.ok(s.exp < expForNext(MAX_LEVEL));
});

test('능력치는 레벨과 직급에 따라 오른다', () => {
  const a = heroStats(1, 'staff'), b = heroStats(5, 'staff'), c = heroStats(5, 'assoc');
  assert.ok(b.atk > a.atk && b.hp > a.hp);
  assert.ok(c.hp > b.hp && c.def > b.def);
});

test('스테이지는 순서대로 열린다', () => {
  const s = defaultState();
  const [s1, s2] = ZONES[0].stages;
  assert.equal(stageStatus(s, s1), 'available');
  assert.equal(stageStatus(s, s2), 'locked');
  applyBattleResult(s, s1, win());
  assert.equal(stageStatus(s, s1), 'cleared');
  assert.equal(stageStatus(s, s2), 'available');
  assert.equal(currentStage(s).id, 'sales-2');
});

test('첫 클리어는 전액, 복습은 절반 보상', () => {
  const s = defaultState();
  const st = stageById('sales-1');
  const first = applyBattleResult(s, st, win());
  assert.equal(first.exp, st.exp);
  assert.equal(first.gold, st.pay);
  assert.equal(first.items.coffee, 2);
  const again = applyBattleResult(s, st, win(), () => 0);
  assert.equal(again.exp, Math.round(st.exp / 2));
  assert.equal(again.firstClear, false);
});

test('패배와 도망은 보상이 없고 남은 아이템만 반영', () => {
  const s = defaultState();
  const r = applyBattleResult(s, stageById('sales-1'), { over: 'lose', items: { coffee: 0, tonic: 2 } });
  assert.equal(r.exp, 0);
  assert.equal(s.gold, 0);
  assert.equal(s.items.coffee, 0);
  assert.equal(Object.keys(s.cleared).length, 0);
});

test('5층 시험관을 처음 이기면 대리로 승진하고 기획팀이 열린다', () => {
  const s = defaultState();
  for (const st of ZONES[0].stages.slice(0, 4)) applyBattleResult(s, st, win());
  assert.equal(s.rank, 'staff');
  const r = applyBattleResult(s, stageById('sales-5'), win());
  assert.equal(r.promoted, true);
  assert.equal(s.rank, 'assoc');
  assert.equal(s.unlocked.planning, true);
  const r2 = applyBattleResult(s, stageById('sales-5'), win(), () => 1);
  assert.equal(r2.promoted, false);
});

test('저장과 불러오기, 깨진 저장은 기본값', () => {
  const store = new Map();
  const storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  const s = defaultState();
  s.gold = 1234; s.theme = 'light';
  saveState(storage, s);
  assert.equal(loadState(storage).gold, 1234);
  assert.equal(loadState(storage).theme, 'light');
  store.set(SAVE_KEY, '{깨짐');
  assert.equal(loadState(storage).gold, 0);
  assert.equal(loadState(null).gold, 0);
});
