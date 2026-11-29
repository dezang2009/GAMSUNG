// 6인 파티 턴제 전투 엔진. DOM을 모르는 순수 로직이다.
// 한 턴: 출전한 조(A=홀수 턴, B=짝수 턴)의 캐릭터가 왼쪽부터 차례로 공격/아이템 -> 적 행동 -> 턴 종료.
// 공격은 게이지 판정(perfect/good/miss)을 입력으로 받는다. 애니메이션 시간은 엔진이 모른다.
import { createRng } from './rng.js';
import { CHARS, DEPTS, charStats } from '../data/characters.js';
import { ITEMS, ITEM_LIMIT_PER_BATTLE } from '../data/items.js';
import { GROUPS, neighbors } from './party.js';

export const TUNING = {
  DEF_K: 30, CRIT_BASE: 0.05, CRIT_PER_AGI: 0.004, CRIT_MULT: 1.5,
  ENRAGE_START: 12, ENRAGE_STEP: 0.08,
  JUDGE: { perfect: 1.5, good: 1, miss: 0.5 },
  GOOD_W: 0.3, PERFECT_FRAC: 0.4, PERIOD_MS: 1500,
};

const BASIC = { id: 'basic', name: '공격', tag: '일반', icon: 'sword', desc: '기본 공격입니다.', kind: 'attack', dmg: 1 };
const STAT_NAME = { atk: '공격력', def: '방어력', agi: '행동력' };
const modText = (mods) => mods.map((m) => `${STAT_NAME[m.stat]} ${m.pct > 0 ? '+' : ''}${Math.round(m.pct)}%`).join(', ');

// ---- 구성원 ----
function makeMember(slot, id, info, rank) {
  const c = CHARS[id];
  return {
    slot, id, name: c.name, dept: c.dept, lv: info.lv,
    base: charStats(id, info.lv, rank, info.tier ?? 0),
    hp: 0, maxHp: 0,
    traits: [...c.traits],
    effects: [], dots: [],
    stunned: false, down: false,
    st: { streak: 0, nextBonus: false, loyal: false, survived: false },
  };
}

export function createBattle({ team, chars, stage, items = {}, rank = 'staff', seed } = {}) {
  const rng = createRng(seed ?? Date.now());
  const members = team.slots.map((id, slot) => (id && chars[id] ? makeMember(slot, id, chars[id], rank) : null));
  const b = {
    rng, stage, members,
    leaderSlot: members.findIndex((m) => m && m.id === team.leader),
    turn: 1,
    enemy: { name: stage.name, hp: stage.hp, maxHp: stage.hp, atk: stage.atk, def: stage.def, agi: stage.agi, effects: [], dots: [] },
    // 이번 전투에 가져온 아이템: 고른 종류만, 종류당 min(2, 보유)
    items: {}, itemStart: {},
    over: null, stars: 0,
    field: [], queue: [], intent: null,
    firstAttackDone: false, patternIdx: 0, turnsPlayed: 0, turnStartCount: 0,
  };
  for (const id of (team.items ?? []).slice(0, 2)) {
    const n = Math.min(ITEM_LIMIT_PER_BATTLE, items[id] ?? 0);
    if (n > 0) { b.items[id] = n; b.itemStart[id] = n; }
  }
  if (b.leaderSlot < 0) b.leaderSlot = members.findIndex(Boolean);
  // 최대 HP: 리더 버프와 체력단련(연결 시) 반영
  for (const m of members) {
    if (!m) continue;
    let pct = leaderBuff(b, m).hpPct ?? 0;
    if (linked(b, m, 'fitness')) pct += 10;
    m.maxHp = Math.round(m.base.hp * (1 + pct / 100));
    m.hp = m.maxHp;
  }
  b.alive = () => members.filter((m) => m && !m.down);
  startTurn(b, []);
  return b;
}

function leaderBuff(b, m) {
  const L = b.members[b.leaderSlot];
  if (!L || L.dept !== m.dept) return {};
  return DEPTS[L.dept].buff;
}

// 이웃한(같은 조, 좌우) 살아 있는 캐릭터 중 같은 특성을 가진 쪽이 있으면 발동 상태
export function linked(b, m, traitId) {
  if (!m.traits.includes(traitId)) return false;
  return neighbors(m.slot).some((s) => { const n = b.members[s]; return n && !n.down && n.traits.includes(traitId); });
}

export const effMod = (actor, stat) =>
  actor.effects.reduce((sum, e) => sum + e.mods.filter((x) => x.stat === stat).reduce((a, x) => a + x.pct, 0), 0);

// 캐릭터의 현재 전투 능력치(리더 버프, 특성, 상태 효과 모두 반영)
export function derive(b, m, ctx = {}) {
  const lb = leaderBuff(b, m);
  let atkPct = lb.atkPct ?? 0, defPct = lb.defPct ?? 0, crit = lb.crit ?? 0, dodge = lb.dodge ?? 0;
  let ignore = lb.ignoreDef ?? 0, taken = 0, zone = lb.zone ?? 0;
  const L = (id) => linked(b, m, id);
  const hpRate = m.hp / m.maxHp;
  if (L('overtime')) atkPct += 10;
  if (L('achiever')) crit += 8;
  if (L('rival') && hpRate <= 0.5) atkPct += 15;
  if (L('analyst')) ignore += 10;
  if (L('flow')) atkPct += 5 * Math.min(3, m.st.streak);
  if (L('tough')) defPct += 10;
  if (L('ironwall')) defPct += 15;
  if (L('patience')) taken += 4;
  if (L('rapport')) taken += 4;
  if (L('humor')) taken += 5;
  if (L('stamina') && hpRate <= 0.3) taken += 15;
  if (L('nunchi')) dodge += 8;
  if (L('meticulous')) zone += 20;
  if (L('habit') && !b.firstAttackDone) zone += 30;
  if (L('tidy') && m.st.nextBonus) atkPct += 10;
  if (m.st.loyal) atkPct += 20;
  if (ctx.first && L('grit')) atkPct += 15;
  atkPct += effMod(m, 'atk');
  defPct += effMod(m, 'def');
  return {
    atk: Math.max(1, m.base.atk * (1 + atkPct / 100)),
    def: Math.max(1, m.base.def * (1 + defPct / 100)),
    crit: TUNING.CRIT_BASE + m.base.agi * TUNING.CRIT_PER_AGI + crit / 100,
    dodge: Math.min(0.6, dodge / 100), ignore: Math.min(60, ignore) / 100,
    taken: Math.min(60, taken) / 100, zone: zone / 100,
  };
}

const enemyStat = (b, stat) => Math.max(1, b.enemy[stat] * (1 + effMod(b.enemy, stat) / 100));
export const enrage = (b) => Math.max(0, b.turn - TUNING.ENRAGE_START) * TUNING.ENRAGE_STEP;

// ---- 게이지 ----
// 공격 직전에 호출. 성공 구간(good) 안쪽이 완벽(perfect) 구간이다. 위치는 0~1.
export function prepareAttack(b) {
  const m = b.queue.length ? b.members[b.queue[0]] : null;
  const zone = m ? derive(b, m).zone : 0;
  const goodW = Math.min(0.7, TUNING.GOOD_W * (1 + zone));
  const center = b.rng.range(0.2 + goodW / 2, 0.8 - goodW / 2);
  const good = [center - goodW / 2, center + goodW / 2];
  const pw = goodW * TUNING.PERFECT_FRAC;
  let period = TUNING.PERIOD_MS;
  if (m && linked(b, m, 'sense')) period *= 1.25;
  return { good, perfect: [center - pw / 2, center + pw / 2], period };
}
export function judge(params, pos) {
  if (pos >= params.perfect[0] && pos <= params.perfect[1]) return 'perfect';
  if (pos >= params.good[0] && pos <= params.good[1]) return 'good';
  return 'miss';
}

// ---- 턴 진행 ----
const snap = (b) => ({ m: b.members.map((m) => (m ? m.hp : null)), e: b.enemy.hp, f: [...b.field], turn: b.turn, q: b.queue[0] ?? null });
const push = (b, events, ev) => events.push({ ...ev, s: snap(b) });

function pickGroup(b) {
  const idx = (b.turn - 1) % 2;
  const aliveIn = (g) => g.filter((s) => b.members[s] && !b.members[s].down);
  const first = aliveIn(GROUPS[idx]);
  return first.length ? first : aliveIn(GROUPS[1 - idx]);
}

function startTurn(b, events) {
  b.field = pickGroup(b);
  b.queue = [...b.field];
  b.turnStartCount = b.field.length;
  for (const s of b.field) {
    const m = b.members[s];
    if (b.turn > 1 && linked(b, m, 'teamwork')) {
      const heal = Math.min(m.maxHp - m.hp, Math.round(m.maxHp * 0.05));
      if (heal > 0) { m.hp += heal; push(b, events, { type: 'heal', target: s, amount: heal, trait: 'teamwork', text: `${m.name}: 팀워크 발동! HP ${heal} 회복.` }); }
    }
    if (b.turn > 1 && linked(b, m, 'cheer')) {
      addEffect(b, m, 'cheer', '격려', [{ stat: 'atk', pct: 10 }], 1, false);
      push(b, events, { type: 'status', target: s, trait: 'cheer', text: `${m.name}: 격려 발동! 이번 턴 공격력 +10%.` });
    }
  }
  b.intent = pickIntent(b);
}

function pickIntent(b) {
  const p = b.stage.pattern;
  const key = p[b.patternIdx % p.length];
  const act0 = key === 'basic' ? BASIC : b.stage.skills[key];
  let target = null;
  if (act0.kind !== 'buffSelf' && b.field.length) target = act0.aoe ? 'all' : b.field[Math.floor(b.rng() * b.field.length)];
  return { act: act0, target };
}

function addEffect(b, m, key, label, mods, turns, fresh = true) {
  const harmful = mods.some((x) => x.pct < 0);
  let mm = mods;
  let tt = turns;
  if (m.id && harmful) {
    if (linked(b, m, 'easygoing')) mm = mods.map((x) => ({ ...x, pct: x.pct < 0 ? x.pct * 0.7 : x.pct }));
    if (linked(b, m, 'nerve')) tt = Math.max(1, turns - 1);
  }
  m.effects = m.effects.filter((e) => e.key !== key);
  m.effects.push({ key, label, mods: mm, turns: tt, fresh });
}

function markDown(b, m, events) {
  // 쓰러지기 직전에 이웃을 확인해야 의리가 발동한다.
  for (const s of neighbors(m.slot)) {
    const n = b.members[s];
    if (n && !n.down && n.traits.includes('loyalty') && m.traits.includes('loyalty')) {
      n.st.loyal = true;
      push(b, events, { type: 'status', target: s, trait: 'loyalty', text: `${n.name}: 의리 발동! 공격력 +20%.` });
    }
  }
  m.down = true;
  m.hp = 0;
  push(b, events, { type: 'down', target: m.slot, text: `${m.name}이(가) 쓰러졌다.` });
}

function hitMember(b, m, raw, events) {
  m.hp -= raw;
  if (m.hp <= 0) {
    if (linked(b, m, 'optimist') && !m.st.survived) {
      m.st.survived = true; m.hp = 1;
      push(b, events, { type: 'status', target: m.slot, trait: 'optimist', text: `${m.name}: 낙천 발동! HP 1로 버텼다.` });
    } else markDown(b, m, events);
  }
}

// 현재 행동할 캐릭터의 행동. action: {type:'attack', judge} | {type:'item', id, target}
export function act(b, action) {
  if (b.over) return { ok: false, reason: 'over' };
  const slot = b.queue[0];
  const m = b.members[slot];
  if (!m) return { ok: false, reason: 'noActor' };
  const events = [];

  if (action.type === 'attack') {
    doAttack(b, m, TUNING.JUDGE[action.judge] != null ? action.judge : 'good', events);
  } else if (action.type === 'item') {
    const it = ITEMS[action.id];
    if (!it || (b.items[it.id] ?? 0) <= 0) return { ok: false, reason: 'item' };
    let tgt = null;
    if (it.target === 'ally') {
      tgt = b.members[action.target];
      if (!tgt || tgt.down) return { ok: false, reason: 'target' };
    }
    b.items[it.id] -= 1;
    doItem(b, m, it, tgt, events);
    // 지원 아이템은 행동을 소모하지 않는다: 같은 캐릭터가 이어서 공격할 수 있다.
    if (b.enemy.hp <= 0) return finish(b, 'win', events);
    return { ok: true, events, free: true };
  } else return { ok: false, reason: 'unknown' };

  b.queue.shift();
  if (b.enemy.hp <= 0) return finish(b, 'win', events);
  advance(b, events);
  return { ok: true, events };
}

function doAttack(b, m, jd, events) {
  const first = b.queue.length === b.turnStartCount;
  const d = derive(b, m, { first });
  let mult = TUNING.JUDGE[jd];
  if (jd === 'perfect' && linked(b, m, 'focus')) mult += 0.2;
  const def = enemyStat(b, 'def') * (1 - d.ignore);
  let dmg = d.atk * mult * (TUNING.DEF_K / (TUNING.DEF_K + def)) * b.rng.range(0.9, 1.1);
  const crit = b.rng.chance(d.crit);
  if (crit) dmg *= TUNING.CRIT_MULT;
  dmg = Math.max(1, Math.round(dmg));
  b.enemy.hp = Math.max(0, b.enemy.hp - dmg);
  m.st.streak += 1;
  m.st.nextBonus = false;
  b.firstAttackDone = true;
  const jtext = jd === 'perfect' ? '완벽한 타이밍으로 ' : jd === 'miss' ? '빗나가듯 ' : '';
  push(b, events, { type: 'dmg', target: 'enemy', from: m.slot, amount: dmg, crit, judge: jd,
    text: `${m.name}의 공격! ${jtext}${b.enemy.name}에게 ${dmg} 피해${crit ? ' (치명타)' : ''}.` });
}

function healMember(b, user, tgt, amount, events, name) {
  let a = amount;
  if (linked(b, user, 'caffeine')) a = Math.round(a * 1.2);
  const real = Math.min(tgt.maxHp - tgt.hp, a);
  tgt.hp += real;
  push(b, events, { type: 'heal', target: tgt.slot, amount: real, text: `${user.name}: ${name}! ${tgt.name}의 HP ${real} 회복.` });
  if (linked(b, user, 'firstaid')) {
    for (const s of neighbors(user.slot)) {
      const n = b.members[s];
      if (n && !n.down && n.slot !== tgt.slot) {
        const r = Math.min(n.maxHp - n.hp, Math.round(a * 0.2));
        if (r > 0) { n.hp += r; push(b, events, { type: 'heal', target: s, amount: r, trait: 'firstaid', text: `응급처치 발동! ${n.name}도 HP ${r} 회복.` }); }
      }
    }
  }
}

function doItem(b, m, it, tgt, events) {
  const e = it.effect;
  if (e.kind === 'healPct') healMember(b, m, tgt, Math.round(tgt.maxHp * e.pct / 100), events, it.name);
  else if (e.kind === 'buff') {
    // 이번 턴 출전한 캐릭터 전원에게, 이번 턴이 끝날 때까지
    for (const s of b.field) {
      const t = b.members[s];
      if (t && !t.down) addEffect(b, t, `item-${it.id}`, it.name, e.mods, 1, false);
    }
    push(b, events, { type: 'status', target: m.slot, text: `${m.name}: ${it.name}! 이번 턴 출전 전원 ${modText(e.mods)}.` });
  }
}

// 다음 행동할 캐릭터로 넘어가고, 모두 끝났으면 적 행동과 턴 종료를 처리한다.
function advance(b, events) {
  for (;;) {
    while (b.queue.length) {
      const m = b.members[b.queue[0]];
      if (m.stunned) {
        m.stunned = false;
        b.queue.shift();
        push(b, events, { type: 'skip', target: m.slot, text: `${m.name}은(는) 정신을 차리지 못해 행동하지 못했다.` });
      } else return; // 입력 대기
    }
    enemyPhase(b, events);
    if (b.over) return;
    endTurn(b, events);
    if (b.over) return;
    startTurn(b, events);
  }
}

function enemyPhase(b, events) {
  const { act: a, target } = b.intent;
  const E = b.enemy;
  if (a.kind === 'buffSelf') {
    E.effects = E.effects.filter((e) => e.key !== a.id);
    E.effects.push({ key: a.id, label: a.name, mods: a.mods, turns: a.turns, fresh: true });
    push(b, events, { type: 'status', target: 'enemy', text: `${E.name}의 ${a.name}! ${a.turns}턴 동안 ${modText(a.mods)}.` });
    return;
  }
  const list = target === 'all' ? b.field.map((s) => b.members[s]) : [b.members[target]];
  for (const m of list.filter((x) => x && !x.down)) {
    if (a.dmg) {
      const d = derive(b, m);
      if (b.rng.chance(d.dodge)) { push(b, events, { type: 'dodge', target: m.slot, text: `${m.name}은(는) ${E.name}의 ${a.name}을(를) 피했다!` }); continue; }
      const atk = enemyStat(b, 'atk') * (1 + enrage(b));
      let dmg = atk * a.dmg * (TUNING.DEF_K / (TUNING.DEF_K + d.def)) * b.rng.range(0.9, 1.1);
      const crit = b.rng.chance(TUNING.CRIT_BASE + E.agi * TUNING.CRIT_PER_AGI);
      if (crit) dmg *= TUNING.CRIT_MULT;
      dmg = Math.max(1, Math.round(dmg * (1 - d.taken)));
      push(b, events, { type: 'dmg', target: m.slot, amount: dmg, crit, text: `${E.name}의 ${a.name}! ${m.name}에게 ${dmg} 피해${crit ? ' (치명타)' : ''}.` });
      hitMember(b, m, dmg, events);
      if (m.down) { if (b.alive().length === 0) { finish(b, 'lose', events); return; } continue; }
    }
    if (a.kind === 'debuffPlayer' && a.mods) {
      addEffect(b, m, a.id, a.name, a.mods, a.turns);
      push(b, events, { type: 'status', target: m.slot, text: `${m.name}: ${a.turns}턴 동안 ${modText(a.mods)}.` });
    }
    if (a.dot) {
      m.dots.push({ ...a.dot });
      push(b, events, { type: 'status', target: m.slot, text: `${m.name}: ${a.dot.turns}턴 동안 매 턴 ${a.dot.dmg} 피해.` });
    }
    if (a.stun) {
      m.stunned = true;
      push(b, events, { type: 'status', target: m.slot, text: `${m.name}은(는) 다음 행동을 할 수 없다!` });
    }
  }
}

function endTurn(b, events) {
  for (const m of b.members) {
    if (!m || m.down) continue;
    for (const d of m.dots) {
      d.turns -= 1;
      push(b, events, { type: 'dmg', target: m.slot, amount: d.dmg, text: `${m.name}은(는) 지속 피해로 ${d.dmg} 피해.` });
      hitMember(b, m, d.dmg, events);
      if (m.down) break;
    }
    m.dots = m.dots.filter((d) => d.turns > 0);
  }
  if (b.alive().length === 0) { finish(b, 'lose', events); return; }
  for (const who of [...b.members.filter((m) => m && !m.down), b.enemy]) {
    for (const e of who.effects) { if (e.fresh) e.fresh = false; else e.turns -= 1; }
    who.effects = who.effects.filter((e) => e.turns > 0);
  }
  b.turn += 1;
  b.patternIdx += 1;
  b.turnsPlayed += 1;
}

function finish(b, result, events) {
  b.over = result;
  if (result === 'win') {
    const all = b.members.filter(Boolean);
    const downed = all.filter((m) => m.down).length;
    const ratio = all.reduce((s, m) => s + m.hp, 0) / all.reduce((s, m) => s + m.maxHp, 0);
    b.stars = downed === 0 && ratio >= 0.6 ? 3 : downed <= 1 && ratio >= 0.3 ? 2 : 1;
    push(b, events, { type: 'win', text: `${b.enemy.name}을(를) 물리쳤다!` });
  } else push(b, events, { type: 'lose', text: '파티가 전멸했다…' });
  return { ok: true, events };
}

export function flee(b) {
  b.over = 'flee';
  return { ok: true, events: [{ type: 'flee', text: '슬그머니 자리를 떠났다. 퇴근!', s: snap(b) }] };
}

// 지금 행동할 캐릭터
export const actor = (b) => (b.queue.length ? b.members[b.queue[0]] : null);

// 사용한 아이템 수 (전투 후 인벤토리 차감용)
export function itemsUsed(b) {
  const used = {};
  for (const [id, n] of Object.entries(b.itemStart)) if (n - (b.items[id] ?? 0) > 0) used[id] = n - (b.items[id] ?? 0);
  return used;
}

// 승리 시 특성 보너스 (야망/절약/행운) — 전투 종료 시점의 연결 상태 기준
export function victoryBonuses(b) {
  const any = (id) => b.members.some((m) => m && !m.down && linked(b, m, id));
  return { exp: any('ambition') ? 0.1 : 0, gold: any('thrift') ? 0.1 : 0, lucky: any('lucky') };
}

// 자동 전투: 게이지는 항상 good, HP가 낮으면 회복 아이템
export function autoChoose(b) {
  const field = b.field.map((s) => b.members[s]).filter((x) => x && !x.down);
  const low = field.slice().sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)[0];
  if (low && low.hp / low.maxHp < 0.4) {
    for (const id of ['sleeppill', 'bonus']) if ((b.items[id] ?? 0) > 0) return { type: 'item', id, target: low.slot };
  }
  return { type: 'attack', judge: 'good' };
}
