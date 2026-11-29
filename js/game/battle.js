// 턴제 전투 엔진. DOM을 모르는 순수 로직이라 테스트와 시뮬레이션에 그대로 쓴다.
// 한 라운드: 플레이어 행동 -> 적 행동 -> 라운드 종료(지속 피해, 효과 시간 감소).
import { createRng } from './rng.js';
import { ITEMS } from '../data/stages.js';

// 밸런스 값. 피해 = 공격 * 배율 * K/(K+방어)
export const TUNING = { DEF_K: 30, GUARD_RATE: 0.5, CRIT_BASE: 0.05, CRIT_PER_AGI: 0.004, CRIT_MULT: 1.5, ENRAGE_START: 12, ENRAGE_STEP: 0.08 };

const BASIC = { id: 'basic', name: '공격', tag: '일반', icon: 'sword', desc: '기본 공격입니다.', kind: 'attack', dmg: 1 };

function makeActor(name, s) {
  return {
    name,
    hp: s.hp, maxHp: s.hp, mp: s.mp, maxMp: s.mp,
    atk: s.atk, def: s.def, agi: s.agi,
    effects: [], // {key, label, mods:[{stat,pct}], turns, fresh}
    dots: [],    // {dmg, turns}
    guard: false,
    stunned: false,
    cd: {},
    used: {},
  };
}

export function effStat(actor, stat) {
  const pct = actor.effects.reduce(
    (sum, e) => sum + e.mods.filter((m) => m.stat === stat).reduce((a, m) => a + m.pct, 0), 0);
  return Math.max(1, actor[stat] * (1 + pct / 100));
}

export function createBattle({ hero, stage, items = {}, seed } = {}) {
  const rng = createRng(seed ?? Date.now());
  const b = {
    rng, stage, hero,
    round: 1,
    patternIdx: 0,
    player: makeActor(hero.name, hero.stats),
    enemy: makeActor(stage.name, stage),
    items: { ...items },
    over: null, // 'win' | 'lose' | 'flee'
    stars: 0,
    intent: null,
  };
  b.intent = pickIntent(b);
  return b;
}

export function enemyAction(stage, key) {
  if (key === 'basic') return BASIC;
  return stage.skills[key];
}

function pickIntent(b) {
  const p = b.stage.pattern;
  return enemyAction(b.stage, p[b.patternIdx % p.length]);
}

// 12라운드가 넘어가면 적이 조급해져 라운드마다 공격력이 8%씩 오른다(전투가 늘어지는 것을 막는다).
export function enrage(b) {
  return Math.max(0, b.round - TUNING.ENRAGE_START) * TUNING.ENRAGE_STEP;
}

function damage(b, attacker, defender, mult, canCrit = true) {
  const atk = effStat(attacker, 'atk') * (attacker === b.enemy ? 1 + enrage(b) : 1);
  const def = effStat(defender, 'def');
  let dmg = atk * mult * (TUNING.DEF_K / (TUNING.DEF_K + def)) * b.rng.range(0.9, 1.1);
  const crit = canCrit && b.rng.chance(TUNING.CRIT_BASE + attacker.agi * TUNING.CRIT_PER_AGI);
  if (crit) dmg *= TUNING.CRIT_MULT;
  dmg = Math.max(1, Math.round(dmg));
  let guarded = false;
  if (defender.guard) { dmg = Math.max(1, Math.round(dmg * TUNING.GUARD_RATE)); guarded = true; }
  defender.hp = Math.max(0, defender.hp - dmg);
  return { dmg, crit, guarded };
}

function addEffects(actor, key, label, mods, turns) {
  actor.effects = actor.effects.filter((e) => e.key !== key);
  actor.effects.push({ key, label, mods, turns, fresh: true });
}

const STAT_NAME = { atk: '공격력', def: '방어력', agi: '행동력' };
const modText = (mods) => mods.map((m) => `${STAT_NAME[m.stat]} ${m.pct > 0 ? '+' : ''}${m.pct}%`).join(', ');

export function playerAction(b, action) {
  if (b.over) return { ok: false, reason: 'over' };
  const events = [];
  const snap = () => ({ ph: b.player.hp, pm: b.player.mp, eh: b.enemy.hp, em: b.enemy.mp });
  const emit = (ev) => { events.push({ ...ev, s: snap() }); };
  const P = b.player, E = b.enemy;

  if (P.stunned && action.type !== 'skip') return { ok: false, reason: 'stunned' };

  // ---- 플레이어 행동 ----
  switch (action.type) {
    case 'skip':
      if (!P.stunned) return { ok: false, reason: 'notStunned' };
      P.stunned = false;
      emit({ type: 'log', phase: 'player', text: `${P.name}은(는) 정신을 차리지 못해 행동하지 못했다.` });
      break;
    case 'attack': {
      const r = damage(b, P, E, 1);
      emit({ type: 'dmg', phase: 'player', target: 'enemy', amount: r.dmg, crit: r.crit,
        text: `${P.name}의 공격! ${E.name}에게 ${r.dmg} 피해${r.crit ? ' (치명타)' : ''}.` });
      break;
    }
    case 'guard': {
      P.guard = true;
      const gain = Math.min(4, P.maxMp - P.mp);
      P.mp += gain;
      emit({ type: 'guard', phase: 'player', target: 'player', text: `${P.name}은(는) 이어폰을 끼고 방어 자세를 취했다.` });
      break;
    }
    case 'skill': {
      const sk = b.hero.skills.find((s) => s.id === action.id);
      if (!sk) return { ok: false, reason: 'unknown' };
      if ((P.cd[sk.id] ?? 0) > 0) return { ok: false, reason: 'cd' };
      if (sk.once && P.used[sk.id]) return { ok: false, reason: 'once' };
      if (P.mp < sk.cost) return { ok: false, reason: 'mp' };
      P.mp -= sk.cost;
      if (sk.cd) P.cd[sk.id] = sk.cd + 1;
      if (sk.once) P.used[sk.id] = true;
      applySelfEffect(b, P, sk.effect, sk.name, emit, sk.id);
      break;
    }
    case 'item': {
      const it = ITEMS[action.id];
      if (!it || (b.items[it.id] ?? 0) <= 0) return { ok: false, reason: 'item' };
      b.items[it.id] -= 1;
      applySelfEffect(b, P, it.effect, it.name, emit, it.id, true);
      break;
    }
    case 'flee':
      b.over = 'flee';
      emit({ type: 'flee', phase: 'player', text: `${P.name}은(는) 슬그머니 자리를 떠났다. 퇴근!` });
      return { ok: true, events };
    default:
      return { ok: false, reason: 'unknown' };
  }

  if (E.hp <= 0) return finish(b, 'win', events, emit);

  // ---- 적 행동 ----
  const act = b.intent;
  runEnemy(b, act, emit);
  if (P.hp <= 0) return finish(b, 'lose', events, emit);

  // ---- 라운드 종료 ----
  endRound(b, emit);
  if (P.hp <= 0) return finish(b, 'lose', events, emit);
  if (E.hp <= 0) return finish(b, 'win', events, emit);

  b.round += 1;
  b.patternIdx += 1;
  b.intent = pickIntent(b);
  return { ok: true, events };
}

function applySelfEffect(b, actor, eff, name, emit, key, isItem = false) {
  const verb = isItem ? `${name}을(를) 사용했다.` : `${name}!`;
  if (eff.kind === 'heal') {
    const amount = Math.min(eff.amount, actor.maxHp - actor.hp);
    actor.hp += amount;
    emit({ type: 'heal', phase: 'player', target: 'player', amount, text: `${verb} HP ${amount} 회복.` });
  } else if (eff.kind === 'restoreMp') {
    const amount = Math.min(eff.amount, actor.maxMp - actor.mp);
    actor.mp += amount;
    emit({ type: 'mp', phase: 'player', target: 'player', amount, text: `${verb} MP ${amount} 회복.` });
  } else if (eff.kind === 'buffSelf') {
    addEffects(actor, key, name, eff.mods, eff.turns);
    emit({ type: 'status', phase: 'player', target: 'player', text: `${verb} ${eff.turns}턴 동안 ${modText(eff.mods)}.` });
  }
}

function runEnemy(b, act, emit) {
  const P = b.player, E = b.enemy;
  const turnsLabel = (n) => `${n}턴 동안`;
  const hit = (mult) => {
    const r = damage(b, E, P, mult);
    emit({ type: 'dmg', phase: 'enemy', target: 'player', amount: r.dmg, crit: r.crit, guarded: r.guarded,
      text: `${E.name}의 ${act.name}! ${P.name}에게 ${r.dmg} 피해${r.crit ? ' (치명타)' : ''}${r.guarded ? ' (방어)' : ''}.` });
  };
  if (act.kind === 'buffSelf') {
    addEffects(E, act.id, act.name, act.mods, act.turns);
    emit({ type: 'status', phase: 'enemy', target: 'enemy', text: `${E.name}의 ${act.name}! ${turnsLabel(act.turns)} ${modText(act.mods)}.` });
    return;
  }
  if (act.dmg) hit(act.dmg);
  if (P.hp <= 0) return;
  if (act.kind === 'debuffPlayer') {
    addEffects(P, act.id, act.name, act.mods, act.turns);
    emit({ type: 'status', phase: 'enemy', target: 'player', text: `${P.name}: ${turnsLabel(act.turns)} ${modText(act.mods)}.` });
  }
  if (act.kind === 'drainMp') {
    const lost = Math.min(act.amount, P.mp);
    P.mp -= lost;
    emit({ type: 'mp', phase: 'enemy', target: 'player', amount: -lost, text: `${P.name}의 MP가 ${lost} 줄었다.` });
  }
  if (act.dot) {
    P.dots.push({ ...act.dot });
    emit({ type: 'status', phase: 'enemy', target: 'player', text: `${P.name}: ${act.dot.turns}턴 동안 매 턴 ${act.dot.dmg} 피해.` });
  }
  if (act.stun) {
    if (P.guard) {
      emit({ type: 'log', phase: 'enemy', text: `방어 자세 덕분에 ${P.name}은(는) 행동 불능을 막아냈다!` });
    } else {
      P.stunned = true;
      emit({ type: 'status', phase: 'enemy', target: 'player', text: `${P.name}은(는) 다음 행동을 할 수 없다!` });
    }
  }
}

function endRound(b, emit) {
  for (const [who, actor] of [['player', b.player], ['enemy', b.enemy]]) {
    for (const d of actor.dots) {
      actor.hp = Math.max(0, actor.hp - d.dmg);
      d.turns -= 1;
      emit({ type: 'dmg', phase: 'end', target: who, amount: d.dmg, crit: false, text: `${actor.name}은(는) 지속 피해로 ${d.dmg} 피해.` });
    }
    actor.dots = actor.dots.filter((d) => d.turns > 0);
    for (const e of actor.effects) { if (e.fresh) e.fresh = false; else e.turns -= 1; }
    actor.effects = actor.effects.filter((e) => e.turns > 0);
    for (const k of Object.keys(actor.cd)) actor.cd[k] = Math.max(0, actor.cd[k] - 1);
    actor.guard = false;
  }
}

function finish(b, result, events, emit) {
  b.over = result;
  if (result === 'win') {
    const ratio = b.player.hp / b.player.maxHp;
    b.stars = ratio >= 0.7 ? 3 : ratio >= 0.4 ? 2 : 1;
    emit({ type: 'win', phase: 'end', text: `${b.enemy.name}을(를) 물리쳤다!` });
  } else {
    emit({ type: 'lose', phase: 'end', text: `${b.player.name}은(는) 쓰러졌다…` });
  }
  return { ok: true, events };
}

export function skillState(b, sk) {
  const P = b.player;
  if (b.over) return { usable: false, reason: '' };
  if ((P.cd[sk.id] ?? 0) > 0) return { usable: false, reason: `${P.cd[sk.id]}턴 대기` };
  if (sk.once && P.used[sk.id]) return { usable: false, reason: '사용함' };
  if (P.mp < sk.cost) return { usable: false, reason: 'MP 부족' };
  return { usable: true, reason: '' };
}

// 자동 전투용 단순 AI
export function autoChoose(b) {
  const P = b.player, E = b.enemy;
  if (P.stunned) return { type: 'skip' };
  const hpRatio = P.hp / P.maxHp;
  const sk = (id) => b.hero.skills.find((s) => s.id === id);
  const canSkill = (id) => skillState(b, sk(id)).usable;
  const incoming = b.intent.stun ? 'stun' : '';
  if (incoming === 'stun') return { type: 'guard' };
  if (hpRatio < 0.4) {
    if (canSkill('coffee')) return { type: 'skill', id: 'coffee' };
    if ((b.items.coffee ?? 0) > 0) return { type: 'item', id: 'coffee' };
  }
  const hasAtkBuff = P.effects.some((e) => e.key === 'overtime');
  if (!hasAtkBuff && E.hp / E.maxHp > 0.5 && hpRatio > 0.6 && canSkill('overtime')) return { type: 'skill', id: 'overtime' };
  if (P.mp < 10 && canSkill('offwork')) return { type: 'skill', id: 'offwork' };
  return { type: 'attack' };
}
