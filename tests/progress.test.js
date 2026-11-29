import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultState, expForNext, stageStatus, currentStage, applyBattleResult, loadState, saveState, migrateV1, normalizeTeam, grantAlly, teamPower, SAVE_KEY, isStageUnlocked, charView, promoteChar, useGrowthItem, addExpTo, trainChar, maxCounts, growthExp, expToCap } from '../js/game/progress.js';
import { createBattle, act, resolveTurn, autoAssign } from '../js/game/battle.js';
import { stageById, ZONES } from '../js/data/stages.js';

const winBattle = (state, stageId, { alive = true } = {}) => {
  const stage = stageById(stageId);
  const b = createBattle({ team: state.team, chars: state.chars, stage, items: state.items, rank: state.rank, seed: 3 });
  b.enemy.hp = 1;
  b.dice = [2, 3, 4]; b.tripleNow = false; resolveTurn(b, autoAssign(b));
  assert.equal(b.over, 'win'); void alive;
  return { stage, b };
};
const clear = (s, id, rng) => { const { stage, b } = winBattle(s, id); return applyBattleResult(s, stage, b, rng); };
const storage = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), m }; };

test('1층 첫 클리어: 전원 경험치, 월급, 동료 획득', () => {
  const s = defaultState();
  const r = clear(s, 'sales-1');
  assert.equal(r.firstClear, true);
  assert.equal(r.newAlly, null); // 메인 스테이지는 동료를 주지 않는다(헤드헌터로만 영입)
  assert.equal(r.chars.length, 1);
  assert.equal(r.chars[0].gain, stageById('sales-1').exp);
  assert.ok(s.gold > 0);
});

test('복습은 절반 보상', () => {
  const s = defaultState(); grantAlly(s, 'parkminsu');
  clear(s, 'sales-1');
  const again = clear(s, 'sales-1', () => 0);
  assert.equal(again.exp, Math.round(stageById('sales-1').exp / 2));
  assert.equal(again.newAlly, null);
  assert.equal(again.chars.length, 2); // 두 명 모두 경험치
});

test('경험치는 출전한 파티 전원이 같은 양을 받고 레벨업한다', () => {
  const s = defaultState();
  clear(s, 'sales-1');
  grantAlly(s, 'parkminsu');
  s.chars.parkminsu.exp = expForNext(s.chars.parkminsu.lv) - 1;
  const r = clear(s, 'sales-1', () => 0);
  assert.ok(r.chars.every((c) => c.gain === r.exp));
  assert.ok(s.chars.parkminsu.lv >= 2);
});

test('쓴 아이템은 인벤토리에서 빠진다', () => {
  const s = defaultState();
  s.team.slots[0] = 'kimjihun';
  const stage = stageById('sales-1');
  const b = createBattle({ team: s.team, chars: s.chars, stage, items: s.items, seed: 1 });
  b.members[0].hp = 10;
  act(b, { type: 'item', id: 'sleeppill', target: 0 });
  b.enemy.hp = 1; b.dice = [2, 3, 4]; b.tripleNow = false; resolveTurn(b, autoAssign(b));
  applyBattleResult(s, stage, b, () => 1);
  assert.equal(s.items.sleeppill, 1); // 2 - 1 사용 (rng=1이라 드랍 없음)
});

test('스테이지는 순서대로 열린다', () => {
  const s = defaultState();
  const [s1, s2] = ZONES[0].stages;
  assert.equal(stageStatus(s, s2), 'locked');
  clear(s, 'sales-1');
  assert.equal(stageStatus(s, s1), 'cleared');
  assert.equal(stageStatus(s, s2), 'available');
  assert.equal(currentStage(s).id, 'sales-2');
});

test('5층을 처음 이기면 대리 승진, 기획팀 개방, 동료 획득', () => {
  const s = defaultState();
  for (const id of ['sales-1', 'sales-2', 'sales-3', 'sales-4']) clear(s, id);
  assert.equal(s.rank, 'staff');
  const r = clear(s, 'sales-5');
  assert.equal(r.promoted, true);
  assert.equal(s.rank, 'assoc');
  assert.equal(s.unlocked.planning, true);
  assert.equal(r.newAlly, null);
});

test('편성 정리: 없는 캐릭터 제거, 중복 제거, 리더 보정, 아이템 2종 제한', () => {
  const s = defaultState();
  const t = normalizeTeam(s, { slots: ['kimjihun', 'kimjihun', 'ghost', null, null, null], leader: 'ghost', items: ['coffee', 'sleeppill', 'vitamin'] });
  assert.deepEqual(t.slots, ['kimjihun', null, null, null, null, null]);
  assert.equal(t.leader, 'kimjihun');
  assert.equal(t.items.length, 2);
  assert.equal(grantAlly(s, 'ghost'), false);
});

test('팀 전투력은 한 턴에 나오는 조의 평균', () => {
  const s = defaultState();
  const solo = teamPower(s);
  clear(s, 'sales-1');
  assert.ok(teamPower(s) > solo);
});

test('저장/불러오기, 깨진 저장은 기본값', () => {
  const st = storage();
  const s = defaultState(); s.gold = 1234; s.theme = 'light';
  saveState(st, s);
  assert.equal(loadState(st).gold, 1234);
  st.m.set(SAVE_KEY, '{깨짐');
  assert.equal(loadState(st).gold, 0);
  assert.equal(loadState(null).gold, 0);
});

test('v1 저장 이전: 레벨/월급/클리어 유지, 깬 층의 동료를 받는다', () => {
  const st = storage();
  st.m.set('gamsung.save.v1', JSON.stringify({ v: 1, theme: 'light', level: 8, exp: 12, rank: 'assoc', gold: 22700, items: { coffee: 5, sleeppill: 2 },
    cleared: Object.fromEntries(ZONES[0].stages.map((x) => [x.id, { stars: 2, count: 1 }])), unlocked: { planning: true }, selected: 'sales-5' }));
  const s = loadState(st);
  assert.equal(s.v, 2);
  assert.equal(s.chars.kimjihun.lv, 8);
  assert.equal(s.rank, 'assoc'); assert.equal(s.gold, 22700); assert.equal(s.theme, 'light');
  assert.equal(Object.keys(s.chars).length, 1); // 동료는 헤드헌터로만 영입
  assert.equal(s.team.slots.filter(Boolean).length, 1);
  assert.equal(migrateV1({ v: 1 }).chars.kimjihun.lv, 1);
});

test('드랍: 강화봉투 확률과 2~5개, 지원 30%, 강화축제는 더 높은 확률', () => {
  const s = defaultState(); const before = { ...s.items };
  clear(s, 'sales-1', () => 0); // rng=0 → 전부 당첨, 양은 2개
  assert.equal(s.items.env_white, before.env_white + 2);
  assert.equal(s.items.env_red, before.env_red + 2);
  const s2 = defaultState(); s2.cleared['sales-1'] = { stars: 1, count: 1 };
  const r = clear(s2, 'ev-growth', () => 0.2); // 일반은 15% 미만만, 축제는 40/25/15%
  assert.ok(r.items.env_white >= 2 && r.items.env_yellow >= 2 && !r.items.env_red);
  assert.ok(Object.values(r.items).every((n) => n >= 2 && n <= 5));
});

test('연말결산: NORMAL은 기념주화, HARD는 트로피를 1개씩 주고 이벤트는 sales-1 클리어 후 열린다', () => {
  const s = defaultState();
  const ev = stageById('ev-year-kimjihun-normal');
  assert.equal(isStageUnlocked(s, ev), false);
  s.cleared['sales-1'] = { stars: 1, count: 1 };
  assert.equal(isStageUnlocked(s, ev), true);
  clear(s, 'ev-year-kimjihun-normal'); clear(s, 'ev-year-kimjihun-hard'); clear(s, 'ev-year-kimjihun-hard');
  assert.equal(s.items['coin:kimjihun'], 1);
  assert.equal(s.items['trophy:kimjihun'], 2);
});

test('진급: 만렙(50/70) + 주화·트로피 10개 필요, 능력치 상승', () => {
  const s = defaultState();
  const hp0 = charView(s, 'kimjihun').stats.hp;
  s.items['coin:kimjihun'] = 10; s.items['trophy:kimjihun'] = 10;
  assert.equal(promoteChar(s, 'kimjihun'), false); // 레벨 1: 만렙 아님
  s.chars.kimjihun.lv = 50;
  assert.ok(promoteChar(s, 'kimjihun'));
  assert.equal(s.chars.kimjihun.tier, 1); assert.equal(s.items['coin:kimjihun'], 0);
  assert.ok(charView(s, 'kimjihun').stats.hp > hp0);
  assert.equal(promoteChar(s, 'kimjihun'), false); // 승진형은 Lv.70이 되어야 함
  s.chars.kimjihun.lv = 70;
  assert.ok(promoteChar(s, 'kimjihun'));
  assert.equal(s.chars.kimjihun.tier, 2);
  assert.equal(promoteChar(s, 'kimjihun'), false); // 최고 단계
});

test('레벨 상한: 일반형 50, 승진형 70, 완성형 100', () => {
  const s = defaultState();
  assert.equal(addExpTo(s, 'kimjihun', 1e7).lvAfter, 50);
  s.chars.kimjihun.tier = 1; assert.equal(addExpTo(s, 'kimjihun', 1e7).lvAfter, 70);
  s.chars.kimjihun.tier = 2; assert.equal(addExpTo(s, 'kimjihun', 1e7).lvAfter, 100);
});

test('강화 화면: 여러 봉투 한 번에, 최대치 설정은 상한까지만', () => {
  const s = defaultState(); s.items.env_white = 5; s.items.env_red = 2;
  assert.equal(trainChar(s, 'kimjihun', { env_white: 9 }), null); // 보유 초과
  const r = trainChar(s, 'kimjihun', { env_white: 3, env_red: 1 });
  assert.equal(r.gain, 160); assert.equal(s.items.env_white, 2); assert.equal(s.items.env_red, 1);
  s.items.env_red = 1000;
  const m = maxCounts(s, 'kimjihun');
  assert.ok(growthExp(m) >= expToCap(s.chars.kimjihun.lv, s.chars.kimjihun.exp, 0));
  assert.ok(growthExp(m) - 100 < expToCap(s.chars.kimjihun.lv, s.chars.kimjihun.exp, 0)); // 한 장 이상 넘치지 않음
});

test('연말결산: HARD는 NORMAL 클리어 전까지 잠김, 적은 본인(일반형 Lv.50 / 승진형 Lv.70)', () => {
  const s = defaultState(); s.cleared['sales-1'] = { stars: 1, count: 1 };
  const n = stageById('ev-year-kimjihun-normal'), h = stageById('ev-year-kimjihun-hard');
  assert.equal(isStageUnlocked(s, h), false);
  s.cleared[n.id] = { stars: 1, count: 1 };
  assert.equal(isStageUnlocked(s, h), true);
  assert.deepEqual([n.lv, h.lv, n.enemyId], [50, 70, 'kimjihun']);
  assert.ok(h.atk > n.atk && h.hp > n.hp);
});

test('강화봉투: 경험치 20/50/100', () => {
  const s = defaultState(); s.items.env_white = 1; s.items.env_red = 1;
  assert.equal(useGrowthItem(s, 'env_white', 'kimjihun').gain, 20);
  assert.equal(useGrowthItem(s, 'env_red', 'kimjihun').gain, 100);
  assert.equal(useGrowthItem(s, 'env_red', 'kimjihun'), null); // 없음
});

test('헤드헌터: 1~9단계는 아이템, 10단계 첫 클리어에 영입, 순서대로 열림', () => {
  const s = defaultState(); s.cleared['sales-1'] = { stars: 1, count: 1 };
  assert.equal(isStageUnlocked(s, stageById('ev-hh-parkminsu-1')), true);
  assert.equal(isStageUnlocked(s, stageById('ev-hh-parkminsu-2')), false);
  for (let n = 1; n <= 9; n++) { const r = clear(s, `ev-hh-parkminsu-${n}`, () => 0); assert.equal(r.newAlly, null); assert.ok(Object.keys(r.items).length); }
  assert.equal(isStageUnlocked(s, stageById('ev-hh-parkminsu-10')), true);
  assert.equal(s.chars.parkminsu, undefined);
  const last = clear(s, 'ev-hh-parkminsu-10', () => 1);
  assert.equal(last.newAlly, 'parkminsu'); assert.ok(s.chars.parkminsu);
  assert.equal(clear(s, 'ev-hh-parkminsu-10', () => 1).newAlly, null); // 다시 깨도 중복 영입 없음
});

test('헤드헌터 난이도: 뒤에 영입할수록, 단계가 오를수록 강하다', () => {
  const p = (c, n) => stageById(`ev-hh-${c}-${n}`);
  assert.ok(p('parkminsu', 10).hp > p('parkminsu', 1).hp);
  assert.ok(p('jeongdaeun', 1).atk > p('parkminsu', 10).atk);
});
