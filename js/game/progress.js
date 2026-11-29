// 진행 상태: 레벨, 경험치, 직급, 클리어 기록, 저장/불러오기.
import { HERO, RANKS, ALL_STAGES, ZONES, MAX_LEVEL, START_ITEMS, stageById } from '../data/stages.js';

export const SAVE_KEY = 'gamsung.save.v1';

export function defaultState() {
  return {
    v: 1,
    theme: 'dark',
    level: 1,
    exp: 0,
    rank: 'staff',
    gold: 0,
    items: { ...START_ITEMS },
    cleared: {}, // stageId -> { stars, count }
    unlocked: { planning: false }, // 승진 후 열리는 다음 구역
    selected: 'sales-1',
  };
}

export const expForNext = (level) => 40 + 25 * (level - 1);

export function heroStats(level, rankId) {
  const g = HERO.growth, b = HERO.base, r = RANKS[rankId].bonus;
  const n = level - 1;
  return {
    hp: Math.round(b.hp + g.hp * n) + r.hp,
    mp: Math.round(b.mp + g.mp * n) + r.mp,
    atk: Math.round(b.atk + g.atk * n) + r.atk,
    def: Math.round(b.def + g.def * n) + r.def,
    agi: Math.round(b.agi + g.agi * n) + r.agi,
  };
}

export const power = (s) => Math.round(s.hp * 0.5 + s.mp * 0.2 + s.atk * 5 + s.def * 4 + s.agi * 2);

export function heroView(state) {
  const stats = heroStats(state.level, state.rank);
  return {
    ...HERO,
    level: state.level,
    rank: RANKS[state.rank],
    stats,
    power: power(stats),
  };
}

export const stagePower = (stage) => power(stage);

export function isStageUnlocked(state, stage) {
  const zone = ZONES.find((z) => z.stages.includes(stage));
  const idx = zone.stages.indexOf(stage);
  if (idx === 0) return true;
  return Boolean(state.cleared[zone.stages[idx - 1].id]);
}

export function stageStatus(state, stage) {
  if (state.cleared[stage.id]) return 'cleared';
  return isStageUnlocked(state, stage) ? 'available' : 'locked';
}

// 홈의 "출근하기"가 가는 곳: 아직 안 깬 첫 스테이지, 다 깼다면 마지막 스테이지
export function currentStage(state) {
  const zone = ZONES[0];
  return zone.stages.find((s) => !state.cleared[s.id]) ?? zone.stages[zone.stages.length - 1];
}

// 경험치를 더하고 오른 레벨 수를 돌려준다.
export function addExp(state, amount) {
  const gained = [];
  state.exp += amount;
  while (state.level < MAX_LEVEL && state.exp >= expForNext(state.level)) {
    state.exp -= expForNext(state.level);
    state.level += 1;
    gained.push(state.level);
  }
  if (state.level >= MAX_LEVEL) state.exp = Math.min(state.exp, expForNext(MAX_LEVEL) - 1);
  return gained;
}

// 전투 결과를 상태에 반영하고 화면에 보여줄 요약을 돌려준다.
export function applyBattleResult(state, stage, battle, rng = Math.random) {
  const summary = { result: battle.over, firstClear: false, exp: 0, gold: 0, items: {}, levelUps: [], promoted: false, stars: 0 };
  // 남은 소지품은 결과와 상관없이 반영(승리/패배/도망 모두)
  state.items = { ...battle.items };
  if (battle.over !== 'win') return summary;

  const prev = state.cleared[stage.id];
  summary.firstClear = !prev;
  summary.stars = battle.stars;
  const rate = prev ? 0.5 : 1;
  summary.exp = Math.round(stage.exp * rate);
  summary.gold = Math.round(stage.pay * rate);
  state.gold += summary.gold;
  summary.levelUps = addExp(state, summary.exp);

  const drop = prev ? (rng() < 0.4 ? 1 : 0) : 2;
  if (drop) { state.items.coffee = (state.items.coffee ?? 0) + drop; summary.items.coffee = drop; }

  state.cleared[stage.id] = { stars: Math.max(prev?.stars ?? 0, battle.stars), count: (prev?.count ?? 0) + 1 };

  if (stage.exam && !prev && state.rank === 'staff') {
    state.rank = 'assoc';
    state.unlocked.planning = true;
    state.gold += 10000;
    summary.promoted = true;
    summary.promotionBonus = 10000;
  }
  const next = ALL_STAGES[ALL_STAGES.indexOf(stage) + 1];
  if (next && ZONES[0].stages.includes(next)) state.selected = next.id;
  return summary;
}

export function loadState(storage) {
  try {
    const raw = storage?.getItem(SAVE_KEY);
    if (!raw) return defaultState();
    const d = JSON.parse(raw);
    if (d?.v !== 1) return defaultState();
    const s = { ...defaultState(), ...d, items: { ...START_ITEMS, ...d.items }, unlocked: { planning: false, ...d.unlocked } };
    if (!stageById(s.selected)) s.selected = 'sales-1';
    return s;
  } catch {
    return defaultState();
  }
}

export function saveState(storage, state) {
  try { storage?.setItem(SAVE_KEY, JSON.stringify(state)); } catch { /* 저장 실패는 무시 */ }
}
