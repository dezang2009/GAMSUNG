// 진행 상태: 캐릭터별 레벨/경험치, 보유 동료, 편성, 직급, 클리어 기록, 저장/불러오기.
import { CHARS, HERO_ID, MAX_LEVEL, RANKS, charStats, power as powerOf } from '../data/characters.js';
import { START_ITEMS } from '../data/items.js';
import { ZONES, ALL_STAGES, stageById } from '../data/stages.js';
import { autoTeam, SLOTS } from './party.js';
import { itemsUsed, victoryBonuses } from './battle.js';

export const SAVE_KEY = 'gamsung.save.v2';
const OLD_KEY_V1 = 'gamsung.save.v1';

export const expForNext = (level) => 40 + 25 * (level - 1);

export function defaultState() {
  return {
    v: 2, theme: 'dark', gold: 0, rank: 'staff',
    items: { ...START_ITEMS },
    chars: { [HERO_ID]: { lv: 1, exp: 0 } },
    team: { slots: [HERO_ID, null, null, null, null, null], leader: HERO_ID, items: ['coffee', 'tonic'] },
    cleared: {}, // stageId -> { stars, count }
    unlocked: { planning: false },
    selected: 'sales-1',
  };
}

export const heroLevel = (state) => state.chars[HERO_ID].lv;
export const ownedIds = (state) => Object.keys(state.chars);

export function charView(state, id) {
  const info = state.chars[id];
  const stats = charStats(id, info.lv, state.rank);
  return { ...CHARS[id], lv: info.lv, exp: info.exp, stats, power: powerOf(stats) };
}

// 편성의 실제 전투력: 한 턴에 나오는 조의 전투력 평균 (한 조뿐이면 그 조의 합)
export function teamPower(state, team = state.team) {
  const p = (slots) => slots.reduce((s, id) => s + (id ? charView(state, id).power : 0), 0);
  const a = p(team.slots.slice(0, 3)), b = p(team.slots.slice(3));
  return b === 0 ? a : a === 0 ? b : Math.round((a + b) / 2);
}
export const stagePower = (stage) => powerOf(stage);

export function isStageUnlocked(state, stage) {
  const zone = ZONES.find((z) => z.stages.includes(stage));
  const idx = zone.stages.indexOf(stage);
  return idx === 0 || Boolean(state.cleared[zone.stages[idx - 1].id]);
}
export function stageStatus(state, stage) {
  if (state.cleared[stage.id]) return 'cleared';
  return isStageUnlocked(state, stage) ? 'available' : 'locked';
}
export function currentStage(state) {
  const zone = ZONES[0];
  return zone.stages.find((s) => !state.cleared[s.id]) ?? zone.stages[zone.stages.length - 1];
}

// 편성 정리: 없는 캐릭터와 중복 제거, 리더가 빠졌으면 첫 멤버로, 아이템은 보유한 종류만
export function normalizeTeam(state, team) {
  const seen = new Set();
  const slots = Array.from({ length: SLOTS }, (_, i) => {
    const id = team.slots?.[i];
    if (!id || !state.chars[id] || seen.has(id)) return null;
    seen.add(id);
    return id;
  });
  if (!slots.some(Boolean)) slots[0] = HERO_ID;
  const leader = slots.includes(team.leader) ? team.leader : slots.find(Boolean);
  const items = [...new Set(team.items ?? [])].filter((id) => START_ITEMS[id] != null).slice(0, 2);
  return { slots, leader, items };
}

export function autoFormation(state) {
  const t = autoTeam(ownedIds(state), (id) => charView(state, id).power);
  return normalizeTeam(state, { ...t, items: state.team.items });
}

// 동료를 새로 얻는다. 얻을 때의 레벨은 주인공 레벨(임시 규칙). 빈 칸이 있으면 편성에 자동으로 넣는다.
export function grantAlly(state, id) {
  if (!CHARS[id] || state.chars[id]) return false;
  state.chars[id] = { lv: heroLevel(state), exp: 0 };
  const empty = state.team.slots.indexOf(null);
  if (empty >= 0) state.team.slots[empty] = id;
  return true;
}

function addExpTo(state, id, amount) {
  const c = state.chars[id];
  const before = { lv: c.lv, exp: c.exp };
  c.exp += amount;
  while (c.lv < MAX_LEVEL && c.exp >= expForNext(c.lv)) { c.exp -= expForNext(c.lv); c.lv += 1; }
  if (c.lv >= MAX_LEVEL) c.exp = Math.min(c.exp, expForNext(MAX_LEVEL) - 1);
  return { id, lvBefore: before.lv, expBefore: before.exp, lvAfter: c.lv, expAfter: c.exp, gain: amount };
}

// 전투 결과를 상태에 반영하고 결과 화면에 보여줄 요약을 돌려준다.
export function applyBattleResult(state, stage, b, rng = Math.random) {
  const sum = {
    result: b.over, stageId: stage.id, turns: b.turnsPlayed, stars: 0, firstClear: false,
    exp: 0, gold: 0, items: {}, chars: [], newAlly: null, promoted: false, promotionBonus: 0,
  };
  // 쓴 아이템은 승패와 관계없이 차감
  for (const [id, n] of Object.entries(itemsUsed(b))) state.items[id] = Math.max(0, (state.items[id] ?? 0) - n);
  if (b.over !== 'win') return sum;

  const prev = state.cleared[stage.id];
  sum.firstClear = !prev;
  sum.stars = b.stars;
  const bonus = victoryBonuses(b);
  const rate = prev ? 0.5 : 1;
  sum.exp = Math.round(stage.exp * rate * (1 + bonus.exp));
  sum.gold = Math.round(stage.pay * rate * (1 + bonus.gold));
  state.gold += sum.gold;
  for (const id of b.members.filter(Boolean).map((m) => m.id)) sum.chars.push(addExpTo(state, id, sum.exp));

  let coffee = prev ? (rng() < 0.4 ? 1 : 0) : 2;
  if (bonus.lucky && rng() < 0.5) coffee += 1;
  if (coffee) { state.items.coffee = (state.items.coffee ?? 0) + coffee; sum.items.coffee = coffee; }

  state.cleared[stage.id] = { stars: Math.max(prev?.stars ?? 0, b.stars), count: (prev?.count ?? 0) + 1 };

  if (!prev && stage.ally && grantAlly(state, stage.ally)) sum.newAlly = stage.ally;
  if (stage.exam && !prev && state.rank === 'staff') {
    state.rank = 'assoc';
    state.unlocked.planning = true;
    state.gold += 10000;
    sum.promoted = true;
    sum.promotionBonus = 10000;
  }
  const next = ALL_STAGES[ALL_STAGES.indexOf(stage) + 1];
  if (next && ZONES[0].stages.includes(next)) state.selected = next.id;
  return sum;
}

// ---- 저장 ----
export function migrateV1(old) {
  const s = defaultState();
  s.theme = old.theme ?? 'dark';
  s.gold = old.gold ?? 0;
  s.rank = old.rank ?? 'staff';
  s.items = { ...START_ITEMS, ...(old.items ?? {}) };
  s.cleared = old.cleared ?? {};
  s.unlocked = { planning: false, ...(old.unlocked ?? {}) };
  s.selected = stageById(old.selected) ? old.selected : 'sales-1';
  s.chars[HERO_ID] = { lv: Math.max(1, Math.min(MAX_LEVEL, old.level ?? 1)), exp: old.exp ?? 0 };
  // 이미 깬 층의 동료 보상은 받은 것으로 처리 (보상은 최초 클리어 1회뿐이라 놓치면 영영 못 받는다)
  for (const st of ALL_STAGES) if (s.cleared[st.id] && st.ally) grantAlly(s, st.ally);
  const t = autoFormation(s);
  s.team = { ...t, items: ['coffee', 'tonic'] };
  return s;
}

export function loadState(storage) {
  try {
    const raw = storage?.getItem(SAVE_KEY);
    if (raw) {
      const d = JSON.parse(raw);
      if (d?.v === 2 && d.chars?.[HERO_ID]) {
        const s = { ...defaultState(), ...d, items: { ...START_ITEMS, ...d.items }, unlocked: { planning: false, ...d.unlocked } };
        if (!stageById(s.selected)) s.selected = 'sales-1';
        s.team = normalizeTeam(s, s.team ?? {});
        return s;
      }
    }
    const rawOld = storage?.getItem(OLD_KEY_V1);
    if (rawOld) {
      const old = JSON.parse(rawOld);
      if (old?.v === 1) return migrateV1(old);
    }
  } catch { /* 깨진 저장은 새로 시작 */ }
  return defaultState();
}

export function saveState(storage, state) {
  try { storage?.setItem(SAVE_KEY, JSON.stringify(state)); } catch { /* 저장 실패는 무시 */ }
}

export { RANKS };
