// 6인 파티 턴제 전투 엔진. DOM을 모르는 순수 로직이다.
// 한 턴: 출전한 조(A=홀수 턴, B=짝수 턴)의 캐릭터가 왼쪽부터 차례로 공격/아이템 -> 적 행동 -> 턴 종료.
// 공격은 게이지 판정(perfect/good/miss)을 입력으로 받는다. 애니메이션 시간은 엔진이 모른다.
import { createRng } from './rng.js';
import { CHARS, DEPTS, charStats } from '../data/characters.js';
import { ITEMS, ITEM_LIMIT_PER_BATTLE } from '../data/items.js';
import { faceOf } from '../data/dice.js';
import { GROUPS, neighbors } from './party.js';

export const TUNING = {
  DEF_K: 30, CRIT_BASE: 0.05, CRIT_PER_AGI: 0.004, CRIT_MULT: 1.5,
  ENRAGE_START: 12, ENRAGE_STEP: 0.08,
  TRIPLE: 1.5, // 주사위 3개가 모두 같은 눈이면 효과 +50%
};

const BASIC = { id: 'basic', name: '공격', tag: '일반', icon: 'sword', desc: '기본 공격입니다.', kind: 'attack', dmg: 1 };
const STAT_NAME = { atk: '공격력', def: '방어력', agi: '행동력', taken: '받는 피해', vuln: '받는 피해', crit: '치명타', counter: '반사' };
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
    st: { streak: 0, nextBonus: false, loyal: false, survived: false, deathSave: false },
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
    field: [], intent: null,
    firstAttackDone: false, patternIdx: 0, turnsPlayed: 0,
    dice: [], phase: 'assign', taunt: null, bonusExp: 0, tripleNow: false,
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
  let ignore = lb.ignoreDef ?? 0, taken = 0;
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
  if (L('meticulous')) crit += 5;
  if (L('habit') && !b.firstAttackDone) crit += 10;
  if (L('sense')) dodge += 6;
  if (L('tidy') && m.st.nextBonus) atkPct += 10;
  if (m.st.loyal) atkPct += 20;
  if (ctx.first && L('grit')) atkPct += 15;
  atkPct += effMod(m, 'atk');
  defPct += effMod(m, 'def');
  crit += effMod(m, 'crit');
  taken -= effMod(m, 'taken'); // 받는 피해 효과: 음수 = 피해 감소
  return {
    atk: Math.max(1, m.base.atk * (1 + atkPct / 100)),
    def: Math.max(1, m.base.def * (1 + defPct / 100)),
    crit: TUNING.CRIT_BASE + m.base.agi * TUNING.CRIT_PER_AGI + crit / 100,
    dodge: Math.min(0.6, dodge / 100), ignore: Math.min(60, ignore) / 100,
    taken: Math.min(60, taken) / 100,
  };
}

const enemyStat = (b, stat) => Math.max(1, b.enemy[stat] * (1 + effMod(b.enemy, stat) / 100));
export const enrage = (b) => Math.max(0, b.turn - TUNING.ENRAGE_START) * TUNING.ENRAGE_STEP;

// ---- 턴 진행 ----
const snap = (b) => ({ m: b.members.map((m) => (m ? m.hp : null)), e: b.enemy.hp, f: [...b.field], turn: b.turn });
const push = (b, events, ev) => events.push({ ...ev, s: snap(b) });

function pickGroup(b) {
  const idx = (b.turn - 1) % 2;
  const aliveIn = (g) => g.filter((s) => b.members[s] && !b.members[s].down);
  const first = aliveIn(GROUPS[idx]);
  return first.length ? first : aliveIn(GROUPS[1 - idx]);
}

function startTurn(b, events) {
  b.field = pickGroup(b);
  b.dice = [1, 2, 3].map(() => 1 + Math.floor(b.rng() * 6));
  b.tripleNow = b.dice[0] === b.dice[1] && b.dice[1] === b.dice[2];
  b.phase = 'assign';
  b.taunt = null;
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
    if (m.st.deathSave) {
      m.st.deathSave = false; m.hp = 1;
      push(b, events, { type: 'status', target: m.slot, text: `${m.name}: 낙천 일격! HP 1로 버텼다.` });
    } else if (linked(b, m, 'optimist') && !m.st.survived) {
      m.st.survived = true; m.hp = 1;
      push(b, events, { type: 'status', target: m.slot, trait: 'optimist', text: `${m.name}: 낙천 발동! HP 1로 버텼다.` });
    } else markDown(b, m, events);
  }
}

// 아이템 사용(행동을 소모하지 않는다). 주사위를 나누기 전(assign 단계)에만 쓸 수 있다.
export function act(b, action) {
  if (b.over) return { ok: false, reason: 'over' };
  if (b.phase !== 'assign') return { ok: false, reason: 'phase' };
  const events = [];
  if (action.type !== 'item') return { ok: false, reason: 'unknown' };
  const it = ITEMS[action.id];
  if (!it || (b.items[it.id] ?? 0) <= 0) return { ok: false, reason: 'item' };
  let tgt = null;
  if (it.target === 'ally') {
    tgt = b.members[action.target];
    if (!tgt || tgt.down) return { ok: false, reason: 'target' };
  }
  const user = b.field.map((s) => b.members[s]).find((m) => m && !m.down);
  if (!user) return { ok: false, reason: 'noActor' };
  b.items[it.id] -= 1;
  doItem(b, user, it, tgt, events);
  if (linked(b, user, 'tidy')) user.st.nextBonus = true;
  return { ok: true, events, free: true };
}

// ---- 주사위 ----
// 같은 조 안에서만 자리를 바꿀 수 있다(배정 단계). 이웃 특성은 바뀐 배치로 다시 계산된다.
export function moveMember(b, from, to) {
  if (b.over || b.phase !== 'assign' || from === to) return false;
  if (!b.field.includes(from) || !b.field.includes(to)) return false;
  [b.members[from], b.members[to]] = [b.members[to], b.members[from]];
  if (b.members[from]) b.members[from].slot = from;
  if (b.members[to]) b.members[to].slot = to;
  if (b.leaderSlot === from) b.leaderSlot = to; else if (b.leaderSlot === to) b.leaderSlot = from;
  return true;
}

// 출전 중인(살아 있는) 캐릭터 슬롯
export const fieldAlive = (b) => b.field.filter((s) => b.members[s] && !b.members[s].down);

// 눈금 → 행동 효과 (트리플이면 수치 +50%)
function fxFor(b, m, die) {
  let fx = faceOf(m.id, die).fx;
  fx = fx.flatMap((e) => (e.t === 'random' ? e.options[Math.floor(b.rng() * e.options.length)] : [e]));
  if (!b.tripleNow) return fx;
  const k = TUNING.TRIPLE;
  return fx.map((e) => {
    if (e.t === 'atk') return { ...e, mult: e.mult * k };
    if (['guard', 'heal', 'buff', 'debuff', 'counter'].includes(e.t)) return { ...e, pct: Math.round(e.pct * k) };
    return e;
  });
}

// 자동 배정: 눈금별 행동 가치를 점수로 매겨 탐욕적으로 배정
export function autoAssign(b) {
  const slots = fieldAlive(b);
  const hurt = b.members.some((x) => x && !x.down && x.hp / x.maxHp < 0.6);
  const score = (m, die) => {
    let v = 0;
    for (const e of faceOf(m.id, die).fx) {
      if (e.t === 'atk') v += e.mult * (e.hits ?? 1) * 3 + (e.sure ? 0.5 : 0) + (e.crit ?? 0) / 100;
      else if (e.t === 'heal') v += (e.pct / 100) * 6 * (hurt ? 2 : 0.4);
      else if (['guard', 'buff', 'debuff', 'counter'].includes(e.t)) v += (e.pct / 100) * 3;
      else v += 0.4;
    }
    return v;
  };
  const pairs = [];
  for (const s of slots) for (let i = 0; i < b.dice.length; i++) pairs.push([score(b.members[s], b.dice[i]), s, i]);
  pairs.sort((x, y) => y[0] - x[0]);
  const out = {}, used = new Set();
  for (const [, s, i] of pairs) { if (out[s] != null || used.has(i)) continue; out[s] = i; used.add(i); }
  return out;
}

// 턴 해결. assign: { [슬롯]: 주사위 번호(0~2) } — 출전한 캐릭터마다 서로 다른 주사위 하나.
export function resolveTurn(b, assign) {
  if (b.over) return { ok: false, reason: 'over' };
  if (b.phase !== 'assign') return { ok: false, reason: 'phase' };
  const slots = fieldAlive(b);
  const picked = slots.map((s) => assign?.[s]);
  if (picked.some((i) => !Number.isInteger(i) || i < 0 || i >= b.dice.length) || new Set(picked).size !== picked.length) return { ok: false, reason: 'assign' };
  b.phase = 'resolve';
  const events = [];
  const die = {};
  for (const s of slots) die[s] = b.dice[assign[s]];

  // 1) 주사위 조정(일정 조정/지휘): 다른 캐릭터의 가장 낮은 눈을 +1
  for (const s of slots) {
    const m = b.members[s];
    if (m.stunned || !faceOf(m.id, die[s]).fx.some((e) => e.t === 'nudge')) continue;
    const others = slots.filter((x) => x !== s && die[x] < 6).sort((x, y) => die[x] - die[y]);
    if (others.length) {
      const t = others[0];
      die[t] += 1;
      push(b, events, { type: 'status', target: s, text: `${m.name}: ${b.members[t].name}의 주사위를 ${die[t] - 1} → ${die[t]}(으)로 조정!` });
    }
  }
  // 2) 행동 결정
  const plans = slots.map((s) => {
    const m = b.members[s];
    if (m.stunned) { m.stunned = false; push(b, events, { type: 'skip', target: s, text: `${m.name}은(는) 정신을 차리지 못해 행동하지 못했다.` }); return null; }
    const face = faceOf(m.id, die[s]);
    push(b, events, { type: 'face', target: s, die: die[s], name: face.name, text: `${m.name}: 주사위 ${die[s]} — ${face.name}!` });
    return { m, die: die[s], fx: fxFor(b, m, die[s]) };
  }).filter(Boolean);
  if (b.tripleNow) push(b, events, { type: 'status', target: null, text: '트리플! 모든 효과가 50% 강해진다.' });

  // 3) 지원 효과 먼저, 공격은 나중에
  for (const pl of plans) for (const e of pl.fx) if (e.t !== 'atk') applyFx(b, pl.m, e, events);
  let first = true;
  for (const pl of plans) {
    for (const e of pl.fx) {
      if (e.t !== 'atk') continue;
      strike(b, pl.m, e, pl.die, first, events);
      first = false;
      if (b.enemy.hp <= 0) { finish(b, 'win', events); return { ok: true, events }; }
    }
  }
  // 4) 적 행동 → 턴 종료 → 다음 턴
  enemyPhase(b, events);
  if (b.over) return { ok: true, events };
  endTurn(b, events);
  if (b.over) return { ok: true, events };
  startTurn(b, events);
  return { ok: true, events };
}

function applyFx(b, m, e, events) {
  const mates = () => fieldAlive(b).map((s) => b.members[s]);
  const targets = (who) => (who === 'self' ? [m] : who === 'team' ? mates() : [mates().sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)[0]].filter(Boolean));
  switch (e.t) {
    case 'guard':
      for (const t of targets(e.who)) addEffect(b, t, `guard-${m.slot}`, '방어 태세', [{ stat: 'taken', pct: -e.pct }], 1, false);
      push(b, events, { type: 'status', target: m.slot, text: `${m.name}: ${e.who === 'team' ? '출전 전원' : '본인'} 받는 피해 −${e.pct}%.` });
      break;
    case 'heal':
      for (const t of targets(e.who)) healMember(b, m, t, Math.round(t.maxHp * e.pct / 100), events, '회복');
      break;
    case 'buff':
      for (const t of targets(e.who)) addEffect(b, t, `buff-${m.slot}-${e.stat}`, '버프', [{ stat: e.stat, pct: e.pct }], e.turns, false);
      push(b, events, { type: 'status', target: m.slot, text: `${m.name}: ${e.who === 'team' ? '출전 전원' : '본인'} ${STAT_NAME[e.stat]} +${e.pct}%.` });
      break;
    case 'debuff': {
      const E = b.enemy;
      E.effects = E.effects.filter((x) => x.key !== `deb-${e.stat}`);
      E.effects.push({ key: `deb-${e.stat}`, label: '약화', mods: [{ stat: e.stat, pct: e.stat === 'vuln' ? e.pct : -e.pct }], turns: e.turns, fresh: false });
      push(b, events, { type: 'status', target: 'enemy', text: `${m.name}: ${E.name}${e.stat === 'vuln' ? `이(가) 받는 피해 +${e.pct}%` : `의 ${STAT_NAME[e.stat]} −${e.pct}%`} (${e.turns}턴).` });
      break;
    }
    case 'taunt': b.taunt = m.slot; push(b, events, { type: 'status', target: m.slot, text: `${m.name}: 도발! 적의 단일 공격을 대신 맞는다.` }); break;
    case 'counter':
      addEffect(b, m, 'counter', '반격', [{ stat: 'counter', pct: e.pct }], 1, false);
      push(b, events, { type: 'status', target: m.slot, text: `${m.name}: 반격 태세! 받은 피해의 ${e.pct}%를 되돌린다.` });
      break;
    case 'survive': m.st.deathSave = true; break;
    case 'selfdmg': {
      const d = Math.min(m.hp - 1, Math.round(m.maxHp * e.pct / 100));
      if (d > 0) { m.hp -= d; push(b, events, { type: 'dmg', target: m.slot, amount: d, text: `${m.name}: 반동으로 HP ${d} 소모.` }); }
      break;
    }
    case 'exp': b.bonusExp += e.pct; break;
    default:
  }
}

function strike(b, m, fx, die, first, events) {
  const d = derive(b, m, { first });
  const E = b.enemy;
  const hits = fx.hits ?? 1;
  for (let h = 0; h < hits; h++) {
    let mult = fx.mult;
    if (die === 6 && linked(b, m, 'focus')) mult += 0.2;
    const def = enemyStat(b, 'def') * (1 - Math.min(0.8, d.ignore + (fx.ignore ?? 0) / 100));
    let dmg = d.atk * mult * (TUNING.DEF_K / (TUNING.DEF_K + def)) * b.rng.range(0.9, 1.1) * (1 + effMod(E, 'vuln') / 100);
    const crit = fx.sure || b.rng.chance(d.crit + (fx.crit ?? 0) / 100);
    if (crit) dmg *= TUNING.CRIT_MULT;
    dmg = Math.max(1, Math.round(dmg));
    E.hp = Math.max(0, E.hp - dmg);
    m.st.streak += 1; m.st.nextBonus = false; b.firstAttackDone = true;
    push(b, events, { type: 'dmg', target: 'enemy', from: m.slot, amount: dmg, crit, hit: h + 1, hits, text: `${m.name}의 공격! ${E.name}에게 ${dmg} 피해${crit ? ' (치명타)' : ''}${hits > 1 ? ` [${h + 1}/${hits}]` : ''}.` });
    if (E.hp <= 0) return;
  }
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

function enemyPhase(b, events) {
  const { act: a, target } = b.intent;
  const E = b.enemy;
  if (a.kind === 'buffSelf') {
    E.effects = E.effects.filter((e) => e.key !== a.id);
    E.effects.push({ key: a.id, label: a.name, mods: a.mods, turns: a.turns, fresh: true });
    push(b, events, { type: 'status', target: 'enemy', text: `${E.name}의 ${a.name}! ${a.turns}턴 동안 ${modText(a.mods)}.` });
    return;
  }
  let tgt = target;
  if (tgt !== 'all' && b.taunt != null && b.members[b.taunt] && !b.members[b.taunt].down) tgt = b.taunt; // 도발
  const list = tgt === 'all' ? b.field.map((s) => b.members[s]) : [b.members[tgt]];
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
      const ctr = effMod(m, 'counter');
      if (ctr > 0 && !m.down) {
        const back = Math.max(1, Math.round(dmg * ctr / 100));
        E.hp = Math.max(0, E.hp - back);
        push(b, events, { type: 'dmg', target: 'enemy', from: m.slot, amount: back, text: `${m.name}의 반격! ${E.name}에게 ${back} 피해.` });
        if (E.hp <= 0) { finish(b, 'win', events); return; }
      }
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
  for (const m of b.members) if (m) m.st.deathSave = false;
  b.taunt = null;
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

// 사용한 아이템 수 (전투 후 인벤토리 차감용)
export function itemsUsed(b) {
  const used = {};
  for (const [id, n] of Object.entries(b.itemStart)) if (n - (b.items[id] ?? 0) > 0) used[id] = n - (b.items[id] ?? 0);
  return used;
}

// 승리 시 특성 보너스 (야망/절약/행운) — 전투 종료 시점의 연결 상태 기준
export function victoryBonuses(b) {
  const any = (id) => b.members.some((m) => m && !m.down && linked(b, m, id));
  return { exp: (any('ambition') ? 0.1 : 0) + b.bonusExp / 100, gold: any('thrift') ? 0.1 : 0, lucky: any('lucky') };
}

// 자동 전투: HP가 낮으면 회복 아이템을 먼저 쓰고, 주사위는 자동 배정으로 나눈다.
export function autoChoose(b) {
  const field = fieldAlive(b).map((s) => b.members[s]);
  const low = field.slice().sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)[0];
  if (low && low.hp / low.maxHp < 0.4) {
    for (const id of ['sleeppill', 'bonus']) if ((b.items[id] ?? 0) > 0) return { type: 'item', id, target: low.slot };
  }
  return { type: 'resolve', assign: autoAssign(b) };
}
// 자동 전투 한 걸음(아이템 또는 턴 해결)
export const autoStep = (b) => { const a = autoChoose(b); return a.type === 'item' ? act(b, a) : resolveTurn(b, a.assign); };
