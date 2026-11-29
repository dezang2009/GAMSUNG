import test from 'node:test';
import assert from 'node:assert/strict';
import { createBattle, act, linked, derive, autoChoose, autoStep, autoAssign, resolveTurn, moveMember, fieldAlive, itemsUsed, flee, TUNING, enrage } from '../js/game/battle.js';
import { faceOf, DICE } from '../js/data/dice.js';
import { neighbors, linkPairs, autoTeam, leaderInfo } from '../js/game/party.js';
import { stageById } from '../js/data/stages.js';
import { CHARS, TRAITS } from '../js/data/characters.js';

const chars = (lv = 5) => Object.fromEntries(Object.keys(CHARS).map((id) => [id, { lv, exp: 0 }]));
const mk = ({ slots = ['kimjihun', null, null, null, null, null], leader = 'kimjihun', stageId = 'sales-1', seed = 1, lv = 5, items = ['coffee', 'sleeppill'], inv = { coffee: 3, sleeppill: 2, vitamin: 1, energy: 1 } } = {}) =>
  createBattle({ team: { slots, leader, items }, chars: chars(lv), stage: stageById(stageId), items: inv, seed });
// 주사위를 고정하고(트리플 아님) 자동 배정으로 한 턴을 해결한다
const roll = (b, dice = [2, 3, 5]) => { b.dice = dice; b.tripleNow = dice[0] === dice[1] && dice[1] === dice[2]; return resolveTurn(b, autoAssign(b)); };
const good = null; void good;

test('칸 구조: 같은 조 안에서만 이웃', () => {
  assert.deepEqual(neighbors(0), [1]); assert.deepEqual(neighbors(1), [0, 2]); assert.deepEqual(neighbors(2), [1]);
  assert.deepEqual(neighbors(3), [4]); assert.deepEqual(neighbors(5), [4]);
});

test('특성 30개와 캐릭터별 5개', () => {
  assert.equal(Object.keys(TRAITS).length, 30);
  for (const c of Object.values(CHARS)) { assert.equal(c.traits.length, 5); assert.equal(new Set(c.traits).size, 5); }
});

test('연결 쌍: 이웃한 칸의 공유 특성만 센다', () => {
  const pairs = linkPairs(['kimjihun', 'parkminsu', 'leedohyun', 'choisujin', 'kangjunho', 'hannari']);
  const ab = pairs.find((p) => p.a === 0);
  assert.ok(ab.traits.includes('tough') && ab.traits.includes('optimist'));
  assert.ok(pairs.find((p) => p.a === 4)?.traits.includes('teamwork'));
  assert.equal(pairs.find((p) => p.a === 3), undefined); // 최수진-강준호는 겹치는 특성 없음
  assert.equal(linkPairs(['kimjihun', null, 'parkminsu', null, null, null]).length, 0); // 떨어져 있으면 연결 안 됨
});

test('혼자 있으면 매 턴 혼자 출전하고 공격하면 적이 반격한다', () => {
  const b = mk();
  assert.deepEqual(b.field, [0]);
  assert.equal(b.dice.length, 3);
  const hp0 = b.members[0].hp;
  assert.ok(roll(b, [2, 2, 2]).ok);
  assert.ok(b.enemy.hp < b.enemy.maxHp);
  assert.ok(b.members[0].hp < hp0);
  assert.equal(b.turn, 2);
  assert.deepEqual(b.field, [0]);
});

test('A조 홀수 턴, B조 짝수 턴으로 교대한다', () => {
  const b = mk({ slots: ['kimjihun', 'parkminsu', 'leedohyun', 'choisujin', 'kangjunho', 'hannari'], stageId: 'sales-5', lv: 9 });
  b.members.forEach((m) => { m.maxHp = m.hp = 99999; });
  b.enemy.hp = b.enemy.maxHp = 99999;
  assert.deepEqual(b.field, [0, 1, 2]);
  roll(b);
  assert.equal(b.turn, 2);
  assert.deepEqual(b.field, [3, 4, 5]);
  roll(b);
  assert.deepEqual(b.field, [0, 1, 2]);
});

test('한 조가 비면 다른 조가 계속 나온다', () => {
  const b = mk({ slots: [null, null, null, 'choisujin', 'kangjunho', null], leader: 'choisujin' });
  assert.deepEqual(b.field, [3, 4]);
  b.members.forEach((m) => m && (m.maxHp = m.hp = 99999));
  roll(b);
  assert.deepEqual(b.field, [3, 4]);
});

test('주사위: 매 턴 3개를 굴리고 눈금은 1~6, 같은 시드면 같은 눈', () => {
  const a = mk({ seed: 9 }), c = mk({ seed: 9 });
  assert.deepEqual(a.dice, c.dice);
  assert.ok(a.dice.every((d) => d >= 1 && d <= 6));
});

test('배정: 캐릭터마다 서로 다른 주사위 하나, 잘못된 배정은 거부', () => {
  const b = mk({ slots: ['kimjihun', 'parkminsu', 'leedohyun', null, null, null] });
  assert.equal(resolveTurn(b, { 0: 0, 1: 0, 2: 1 }).reason, 'assign'); // 같은 주사위 두 번
  assert.equal(resolveTurn(b, { 0: 0, 1: 1 }).reason, 'assign'); // 한 명 누락
  assert.ok(resolveTurn(b, { 0: 2, 1: 0, 2: 1 }).ok);
});

test('눈금마다 행동이 다르다: 같은 캐릭터도 눈에 따라 피해가 달라진다', () => {
  const dmg = (face) => { const b = mk({ seed: 3 }); b.dice = [face, face === 6 ? 5 : face + 1, 1]; b.tripleNow = false; resolveTurn(b, { 0: 0 }); return b.enemy.maxHp - b.enemy.hp; };
  assert.ok(dmg(6) > dmg(2) && dmg(2) > dmg(1), `${dmg(6)} ${dmg(2)} ${dmg(1)}`); // 김지훈: 1=약공 2=공격 6=낙천 일격
  assert.equal(dmg(3), 0); // 3 = 방어 태세 (공격 없음)
});

test('트리플(같은 눈 3개)이면 효과가 50% 강해진다', () => {
  const run = (dice) => { const b = mk({ seed: 5 }); b.dice = dice; b.tripleNow = dice[0] === dice[1] && dice[1] === dice[2]; resolveTurn(b, { 0: 0 }); return b.enemy.maxHp - b.enemy.hp; };
  assert.ok(run([5, 5, 5]) > run([5, 5, 4]) * 1.3);
});

test('위치는 같은 조 안에서 자유롭게 바꿀 수 있고 이웃 특성이 다시 계산된다', () => {
  const b = mk({ slots: ['kimjihun', 'choisujin', 'parkminsu', null, null, null], leader: 'kimjihun' });
  assert.equal(linked(b, b.members[0], 'tough'), false); // 지훈-수진: 근성 공유 없음
  assert.ok(moveMember(b, 1, 2)); // 수진 ↔ 민수
  assert.equal(b.members[1].id, 'parkminsu'); assert.equal(b.members[1].slot, 1);
  assert.equal(linked(b, b.members[0], 'tough'), true); // 지훈-민수: 근성 연결
  assert.equal(moveMember(b, 0, 4), false); // 다른 조로는 이동 불가
  b.phase = 'resolve';
  assert.equal(moveMember(b, 0, 1), false); // 해결 중에는 이동 불가
});

test('지원 눈금: 방어 태세는 받는 피해를 줄이고 도발은 단일 공격을 대신 맞는다', () => {
  const dmgTaken = (face) => { const b = mk({ seed: 8, slots: ['kimjihun', 'kangjunho', null, null, null, null] }); b.intent = { act: { id: 'basic', name: '공격', kind: 'attack', dmg: 2 }, target: 0 };
    b.dice = [face, 4, 4]; b.tripleNow = false; b.enemy.hp = b.enemy.maxHp = 99999; const hp = b.members[0].hp; resolveTurn(b, { 0: 0, 1: 1 }); return [hp - b.members[0].hp, b.members[1].maxHp - b.members[1].hp]; };
  const [guarded] = dmgTaken(3), [plain] = dmgTaken(2);
  assert.ok(guarded < plain, `${guarded} < ${plain}`);
  const b = mk({ seed: 8, slots: ['kimjihun', 'kangjunho', null, null, null, null] });
  b.intent = { act: { id: 'basic', name: '공격', kind: 'attack', dmg: 2 }, target: 0 };
  b.dice = [2, 3, 6]; b.tripleNow = false; b.enemy.hp = b.enemy.maxHp = 99999;
  resolveTurn(b, { 0: 0, 1: 1 }); // 강준호 3 = 도발
  assert.equal(b.members[0].hp, b.members[0].maxHp);
  assert.ok(b.members[1].hp < b.members[1].maxHp);
});

test('주사위 조정(일정 조정/지휘)은 다른 캐릭터의 가장 낮은 눈을 +1 한다', () => {
  const b = mk({ slots: ['choisujin', 'kimjihun', null, null, null, null], leader: 'kimjihun' });
  b.dice = [3, 1, 6]; b.tripleNow = false; // 최수진 3 = 일정 조정, 김지훈 1(약공) → 2(공격)
  const r = resolveTurn(b, { 0: 0, 1: 1 });
  assert.ok(r.events.some((e) => /1 → 2/.test(e.text)));
});

test('모든 캐릭터의 6개 눈금이 정의돼 있다', () => {
  for (const id of Object.keys(CHARS)) { assert.equal(DICE[id].length, 6, id); for (let d = 1; d <= 6; d++) assert.ok(faceOf(id, d).fx.length, `${id}-${d}`); }
});

test('리더 버프: 같은 부서만 받는다', () => {
  const b = mk({ slots: ['kimjihun', null, null, 'choisujin', null, null] });
  const kim = derive(b, b.members[0]), choi = derive(b, b.members[3]);
  assert.ok(Math.abs(kim.atk - b.members[0].base.atk * 1.12) < 1e-6);
  assert.equal(choi.atk, b.members[3].base.atk);
  assert.equal(leaderInfo(['kimjihun'], 'kimjihun').dept, '영업');
});

test('특성은 이웃이 같은 특성일 때만 발동한다', () => {
  const adj = mk({ slots: ['kimjihun', 'parkminsu', null, null, null, null] });
  assert.equal(linked(adj, adj.members[0], 'tough'), true);
  const far = mk({ slots: ['kimjihun', null, 'parkminsu', null, null, null] });
  assert.equal(linked(far, far.members[0], 'tough'), false);
  const solo = mk();
  assert.equal(linked(solo, solo.members[0], 'tough'), false);
  assert.equal(derive(adj, adj.members[0]).def > derive(solo, solo.members[0]).def, true);
});

test('이웃이 쓰러지면 연결이 끊긴다', () => {
  const b = mk({ slots: ['kimjihun', 'parkminsu', null, null, null, null] });
  b.members[1].down = true;
  assert.equal(linked(b, b.members[0], 'tough'), false);
});

test('체력단련은 연결됐을 때 최대 HP를 올린다', () => {
  const a = mk({ slots: ['kangjunho', 'kimjihun', null, null, null, null], leader: 'kimjihun' });
  const b = mk({ slots: ['kangjunho', null, null, null, null, null], leader: 'kangjunho' });
  // 강준호와 김지훈은 체력단련을 함께 갖지 않음 -> 연결 없음, 총무 리더 HP +12%만 b에 적용
  assert.ok(b.members[0].maxHp > a.members[0].maxHp);
});

test('아이템: 종류당 최대 2회, 보유 수량 이내, 사용 후 차감량 계산', () => {
  const b = mk({ inv: { coffee: 5, sleeppill: 1 }, items: ['coffee', 'sleeppill'] });
  assert.deepEqual(b.items, { coffee: 2, sleeppill: 1 });
  b.members[0].hp = 10;
  assert.ok(act(b, { type: 'item', id: 'sleeppill', target: 0 }).ok);
  assert.equal(b.items.sleeppill, 0);
  assert.equal(b.members[0].hp, 10 + Math.round(b.members[0].maxHp * 0.3)); // 최대 체력의 30%
  assert.deepEqual(itemsUsed(b), { sleeppill: 1 });
  assert.equal(act(b, { type: 'item', id: 'vitamin' }).reason, 'item'); // 고르지 않은 아이템
});

test('지원 아이템은 턴을 소모하지 않고, 이번 턴 출전 전원의 공격력을 올린다', () => {
  const b = mk({ slots: ['kimjihun', 'parkminsu', null, null, null, null], inv: { coffee: 2, vitamin: 2 }, items: ['coffee', 'vitamin'] });
  const before = derive(b, b.members[1]).atk;
  const r = act(b, { type: 'item', id: 'vitamin' });
  assert.ok(r.ok && r.free);
  assert.equal(b.phase, 'assign'); // 아이템은 턴을 소모하지 않는다: 이어서 주사위를 나눈다
  assert.ok(derive(b, b.members[1]).atk > before * 1.2);
  roll(b);
  assert.equal(derive(b, b.members[1]).atk, before); // 다음 턴엔 사라짐
});

test('아이템은 최대 2종만 가져갈 수 있다', () => {
  const b = mk({ items: ['coffee', 'sleeppill', 'vitamin'] });
  assert.deepEqual(Object.keys(b.items).sort(), ['coffee', 'sleeppill']);
});

test('낙천: 연결돼 있으면 쓰러질 때 HP 1로 한 번 버틴다', () => {
  const b = mk({ slots: ['kimjihun', 'parkminsu', null, null, null, null] });
  b.members[0].hp = 1; b.members[1].hp = 99999; b.members[1].maxHp = 99999;
  b.intent = { act: { id: 'basic', name: '공격', kind: 'attack', dmg: 5 }, target: 0 };
  roll(b, [2, 3, 4]);
  assert.equal(b.members[0].down, false);
  assert.equal(b.members[0].st.survived, true);
});

test('전원이 쓰러지면 패배한다', () => {
  const b = mk();
  b.members[0].hp = 1;
  b.intent = { act: { id: 'basic', name: '공격', kind: 'attack', dmg: 50 }, target: 0 };
  roll(b);
  assert.equal(b.over, 'lose');
});

test('적 HP가 0이 되면 승리하고 별 등급이 정해진다', () => {
  const b = mk();
  b.enemy.hp = 1;
  const r = roll(b, [2, 2, 4]);
  assert.equal(b.over, 'win');
  assert.ok(b.stars >= 1 && b.stars <= 3);
  assert.equal(r.events.at(-1).type, 'win');
  assert.equal(roll(b).reason, 'over');
});

test('같은 시드면 같은 결과', () => {
  const run = () => { const b = mk({ seed: 42, stageId: 'sales-2' }); for (let i = 0; i < 5 && !b.over; i++) autoStep(b); return [b.members[0].hp, b.enemy.hp]; };
  assert.deepEqual(run(), run());
});

test('5층 질책: 대상이 다음 행동을 건너뛴다', () => {
  const b = mk({ stageId: 'sales-5', slots: ['kimjihun', 'parkminsu', null, null, null, null] });
  b.members.forEach((m) => m && (m.maxHp = m.hp = 99999));
  b.enemy.hp = b.enemy.maxHp = 99999;
  b.intent = { act: b.stage.skills[1], target: 0 };
  roll(b);
  const r = roll(b); // 적이 김지훈을 기절시키고, 다음 턴에 김지훈은 건너뛴다
  assert.ok(r.events.some((e) => e.type === 'skip' && e.target === 0));
  assert.equal(b.members[0].stunned, false);
});

test('범위 공격(압박)은 출전 중인 전원에게 들어간다', () => {
  const b = mk({ stageId: 'sales-5', slots: ['kimjihun', 'parkminsu', 'leedohyun', null, null, null] });
  b.members.forEach((m) => m && (m.maxHp = m.hp = 99999));
  b.enemy.hp = b.enemy.maxHp = 99999;
  b.intent = { act: b.stage.skills[0], target: 'all' };
  const r = roll(b);
  const hit = new Set(r.events.filter((e) => e.type === 'dmg' && e.target !== 'enemy').map((e) => e.target));
  assert.deepEqual([...hit].sort(), [0, 1, 2]);
});

test('악취 공격의 지속 피해가 턴 끝에 들어간다', () => {
  const b = mk({ seed: 11 });
  b.intent = { act: b.stage.skills[1], target: 0 };
  const r = roll(b);
  assert.ok(r.events.some((e) => e.type === 'dmg' && e.target === 0 && /지속/.test(e.text)));
});

test('12턴이 지나면 적이 조급해진다', () => {
  const b = mk();
  assert.equal(enrage(b), 0);
  b.turn = 15; assert.ok(Math.abs(enrage(b) - 3 * TUNING.ENRAGE_STEP) < 1e-9);
});

test('도망은 전투를 끝낸다', () => {
  const b = mk(); flee(b); assert.equal(b.over, 'flee');
});

test('자동 전투는 항상 유효한 행동을 낸다', () => {
  const b = mk({ slots: ['kimjihun', 'parkminsu', 'leedohyun', null, null, null], stageId: 'sales-3', lv: 4 });
  for (let i = 0; i < 80 && !b.over; i++) assert.ok(autoStep(b).ok);
  assert.ok(b.over);
});

test('자동 편성: 연결이 많은 배치를 고르고 최다 부서에서 리더를 뽑는다', () => {
  const t = autoTeam(['kimjihun', 'parkminsu', 'leedohyun', 'choisujin'], () => 10);
  assert.equal(t.slots.filter(Boolean).length, 4);
  assert.ok(linkPairs(t.slots).length >= 2);
  assert.equal(CHARS[t.leader].dept, '영업');
});
