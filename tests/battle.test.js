import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../js/game/rng.js';
import { createBattle, playerAction, effStat, skillState, autoChoose } from '../js/game/battle.js';
import { stageById, ITEMS } from '../js/data/stages.js';
import { defaultState, heroView } from '../js/game/progress.js';

const mk = (stageId = 'sales-1', seed = 1, level = 1, items = { coffee: 3, tonic: 2 }) =>
  createBattle({ hero: heroView({ ...defaultState(), level }), stage: stageById(stageId), items, seed });

test('난수 생성기는 같은 시드에서 같은 값을 낸다', () => {
  const a = createRng(7), b = createRng(7);
  assert.deepEqual([a(), a(), a()], [b(), b(), b()]);
});

test('공격은 적 HP를 줄이고 적도 반격한다', () => {
  const b = mk();
  const before = { e: b.enemy.hp, p: b.player.hp };
  const r = playerAction(b, { type: 'attack' });
  assert.ok(r.ok);
  assert.ok(b.enemy.hp < before.e);
  assert.ok(b.player.hp < before.p);
  assert.equal(b.round, 2);
});

test('같은 시드면 전투 결과가 같다', () => {
  const run = () => { const b = mk('sales-2', 42, 3); for (let i = 0; i < 6; i++) playerAction(b, { type: 'attack' }); return [b.player.hp, b.enemy.hp]; };
  assert.deepEqual(run(), run());
});

test('방어하면 받는 피해가 줄고 MP가 조금 돈다', () => {
  const a = mk('sales-3', 5, 3), g = mk('sales-3', 5, 3);
  a.player.mp = g.player.mp = 10;
  // 라운드 1의 적 행동은 'basic' 공격
  playerAction(a, { type: 'attack' });
  playerAction(g, { type: 'guard' });
  const lostA = a.player.maxHp - a.player.hp, lostG = g.player.maxHp - g.player.hp;
  assert.ok(lostG < lostA, `방어 ${lostG} < 공격 ${lostA}`);
  assert.equal(g.player.mp, 14);
});

test('스킬: MP 부족, 재사용 대기, 전투당 1회 제한', () => {
  const b = mk('sales-1', 3, 5);
  b.player.mp = 3;
  assert.equal(playerAction(b, { type: 'skill', id: 'coffee' }).reason, 'mp');
  b.player.mp = 50;
  assert.ok(playerAction(b, { type: 'skill', id: 'coffee' }).ok);
  assert.equal(playerAction(b, { type: 'skill', id: 'coffee' }).reason, 'cd');
  b.player.mp = 0;
  assert.ok(playerAction(b, { type: 'skill', id: 'offwork' }).ok);
  assert.ok(b.player.mp >= 40);
  assert.equal(playerAction(b, { type: 'skill', id: 'offwork' }).reason, 'once');
});

test('야근 모드는 공격력을 올리고 방어력을 내린 뒤 시간이 지나면 풀린다', () => {
  const b = mk('sales-1', 9, 5);
  const atk0 = effStat(b.player, 'atk'), def0 = effStat(b.player, 'def');
  playerAction(b, { type: 'skill', id: 'overtime' });
  assert.ok(effStat(b.player, 'atk') > atk0);
  assert.ok(effStat(b.player, 'def') < def0);
  // 3턴 유지 후 해제: 이후 3라운드를 더 돈다
  for (let i = 0; i < 3 && !b.over; i++) { b.intent = { id: 'basic', name: '공격', kind: 'attack', dmg: 1 }; b.enemy.hp = b.enemy.maxHp; b.player.hp = b.player.maxHp; playerAction(b, { type: 'guard' }); }
  assert.equal(effStat(b.player, 'atk'), atk0);
});

test('아이템을 쓰면 개수가 줄고 HP가 오른다. 없으면 실패', () => {
  const b = mk('sales-1', 2, 3, { coffee: 1 });
  b.player.hp = 10;
  assert.ok(playerAction(b, { type: 'item', id: 'coffee' }).ok);
  assert.equal(b.items.coffee, 0);
  assert.ok(b.player.hp > 10);
  assert.equal(playerAction(b, { type: 'item', id: 'coffee' }).reason, 'item');
});

test('적 HP가 0이 되면 승리하고 별 등급이 정해진다', () => {
  const b = mk('sales-1', 4, 5);
  b.enemy.hp = 1;
  const r = playerAction(b, { type: 'attack' });
  assert.equal(b.over, 'win');
  assert.ok(b.stars >= 1 && b.stars <= 3);
  assert.equal(r.events.at(-1).type, 'win');
  assert.equal(playerAction(b, { type: 'attack' }).reason, 'over');
});

test('플레이어 HP가 0이면 패배', () => {
  const b = mk('sales-5', 6, 1);
  b.player.hp = 1;
  playerAction(b, { type: 'attack' });
  assert.equal(b.over, 'lose');
});

test('도망은 전투를 끝낸다', () => {
  const b = mk();
  playerAction(b, { type: 'flee' });
  assert.equal(b.over, 'flee');
});

test('악취 공격의 지속 피해가 라운드 끝에 들어간다', () => {
  const b = mk('sales-1', 11, 5);
  b.patternIdx = 3; b.intent = b.stage.skills[1]; // 악취 공격
  const r = playerAction(b, { type: 'guard' });
  assert.ok(r.events.some((e) => e.type === 'dmg' && e.phase === 'end' && e.target === 'player'));
  assert.equal(b.player.dots.length, 1);
});

test('5층 보스의 질책은 방어하면 행동 불능을 막는다', () => {
  const stage = stageById('sales-5');
  const a = mk('sales-5', 8, 6), g = mk('sales-5', 8, 6);
  for (const b of [a, g]) { b.intent = stage.skills[1]; b.player.hp = b.player.maxHp = 9999; }
  playerAction(a, { type: 'attack' });
  playerAction(g, { type: 'guard' });
  assert.equal(a.player.stunned, true);
  assert.equal(g.player.stunned, false);
  assert.equal(playerAction(a, { type: 'attack' }).reason, 'stunned');
  assert.ok(playerAction(a, { type: 'skip' }).ok);
  assert.equal(a.player.stunned, false);
});

test('skillState와 자동 전투 선택이 유효한 행동을 낸다', () => {
  const b = mk('sales-2', 12, 4);
  for (let i = 0; i < 60 && !b.over; i++) {
    const act = autoChoose(b);
    assert.ok(playerAction(b, act).ok, JSON.stringify(act));
  }
  assert.ok(b.over);
  assert.equal(skillState(b, b.hero.skills[0]).usable, false);
  assert.ok(ITEMS.coffee);
});

test('12라운드를 넘기면 적 공격력이 라운드마다 오른다', async () => {
  const { enrage } = await import('../js/game/battle.js');
  const b = mk('sales-1', 1, 5);
  assert.equal(enrage(b), 0);
  b.round = 12; assert.equal(enrage(b), 0);
  b.round = 15; assert.ok(Math.abs(enrage(b) - 0.24) < 1e-9);
});
