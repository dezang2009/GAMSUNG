// 진행 상태: 캐릭터별 레벨/경험치, 보유 동료, 편성, 직급, 클리어 기록, 저장/불러오기.
import { CHARS, HERO_ID, levelCap, RANKS, TIERS, charStats, power as powerOf } from '../data/characters.js';
import { START_ITEMS, SUPPORT_IDS, GROWTH, GROWTH_IDS, PROMO_COST, promoKey, DROP_AMOUNT, NORMAL_DROP, FESTIVAL_DROP } from '../data/items.js';
import { ZONES, ALL_STAGES, EVENT_UNLOCK_STAGE, stageById } from '../data/stages.js';
import { autoTeam, SLOTS } from './party.js';
import { itemsUsed, victoryBonuses } from './battle.js';

export const SAVE_KEY = 'gamsung.save.v2';
const OLD_KEY_V1 = 'gamsung.save.v1';

// 9레벨까지는 가파르게, 그 뒤로는 레벨당 +5씩 완만하게 (50/70/100 상한까지 가는 긴 육성용)
export const expForNext = (level) => (level <= 9 ? 40 + 25 * (level - 1) : 240 + 5 * (level - 9));

export function defaultState() {
  return {
    v: 2, theme: 'dark', gold: 0, rank: 'staff',
    items: { ...START_ITEMS },
    chars: { [HERO_ID]: { lv: 1, exp: 0, tier: 0 } },
    team: { slots: [HERO_ID, null, null, null, null, null], leader: HERO_ID, items: ['coffee', 'sleeppill'] },
    cleared: {}, // stageId -> { stars, count }
    unlocked: { planning: false },
    selected: 'sales-1',
  };
}

export const heroLevel = (state) => state.chars[HERO_ID].lv;
export const ownedIds = (state) => Object.keys(state.chars);

export function charView(state, id) {
  const info = state.chars[id];
  const tier = info.tier ?? 0;
  const stats = charStats(id, info.lv, state.rank, tier);
  return { ...CHARS[id], lv: info.lv, exp: info.exp, tier, stats, power: powerOf(stats) };
}

// 편성의 실제 전투력: 한 턴에 나오는 조의 전투력 평균 (한 조뿐이면 그 조의 합)
export function teamPower(state, team = state.team) {
  const p = (slots) => slots.reduce((s, id) => s + (id ? charView(state, id).power : 0), 0);
  const a = p(team.slots.slice(0, 3)), b = p(team.slots.slice(3));
  return b === 0 ? a : a === 0 ? b : Math.round((a + b) / 2);
}
export const stagePower = (stage) => powerOf(stage);

export function isStageUnlocked(state, stage) {
  if (stage.event) {
    if (!state.cleared[EVENT_UNLOCK_STAGE]) return false;
    if (stage.event === 'hh') return stage.n === 1 || Boolean(state.cleared[`ev-hh-${stage.charId}-${stage.n - 1}`]); // 앞 단계를 깨야 다음이 열림
    if (!stage.charId) return true;
    if (!state.chars[stage.charId]) return false;
    return stage.mode !== 'hard' || Boolean(state.cleared[`ev-year-${stage.charId}-normal`]); // HARD는 NORMAL 클리어 후
  }
  const zone = ZONES.find((z) => z.stages.includes(stage));
  const idx = zone.stages.indexOf(stage);
  // 앞 칸을 깼거나, 이미 더 뒤의 스테이지를 깬 기록이 있으면(새 스테이지가 중간에 끼워진 옛 저장) 열려 있다.
  return idx === 0 || Boolean(state.cleared[zone.stages[idx - 1].id]) || zone.stages.slice(idx).some((x) => state.cleared[x.id]);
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
  const items = [...new Set(team.items ?? [])].filter((id) => SUPPORT_IDS.includes(id)).slice(0, 2);
  return { slots, leader, items };
}

export function autoFormation(state) {
  const t = autoTeam(ownedIds(state), (id) => charView(state, id).power);
  return normalizeTeam(state, { ...t, items: state.team.items });
}

// 동료를 새로 얻는다. 얻을 때의 레벨은 주인공 레벨(임시 규칙). 빈 칸이 있으면 편성에 자동으로 넣는다.
export function grantAlly(state, id) {
  if (!CHARS[id] || state.chars[id]) return false;
  state.chars[id] = { lv: heroLevel(state), exp: 0, tier: 0 };
  const empty = state.team.slots.indexOf(null);
  if (empty >= 0) state.team.slots[empty] = id;
  return true;
}

// 경험치 계산(순수 함수): 상한에 닿으면 남는 경험치는 버린다.
export function applyExp(lv, exp, tier, amount) {
  const cap = levelCap(tier);
  let l = lv, e = exp + amount;
  while (l < cap && e >= expForNext(l)) { e -= expForNext(l); l += 1; }
  if (l >= cap) e = 0;
  return { lv: l, exp: e };
}
// 상한까지 남은 경험치
export function expToCap(lv, exp, tier) {
  let need = -exp;
  for (let l = lv; l < levelCap(tier); l++) need += expForNext(l);
  return Math.max(0, need);
}
export function addExpTo(state, id, amount) {
  const c = state.chars[id];
  const before = { lv: c.lv, exp: c.exp };
  const r = applyExp(c.lv, c.exp, c.tier ?? 0, amount);
  c.lv = r.lv; c.exp = r.exp;
  return { id, lvBefore: before.lv, expBefore: before.exp, lvAfter: c.lv, expAfter: c.exp, gain: amount };
}

function addItem(state, sum, key, n) {
  state.items[key] = (state.items[key] ?? 0) + n;
  sum.items[key] = (sum.items[key] ?? 0) + n;
}
const amount = (rng) => DROP_AMOUNT[0] + Math.floor(rng() * (DROP_AMOUNT[1] - DROP_AMOUNT[0] + 1));

// 클리어 보상 아이템 굴리기. (헤드헌터 1~10단계는 강화축제와 같은 확률로 강화봉투, 50%로 지원 아이템)
// 일반: 강화봉투 종류별 확률(15/10/5%) + 지원 30%(무작위 한 종류). 강화축제: 40/25/15%. 지원축제: 지원 50%.
// 연말결산: NORMAL은 기념주화, HARD는 트로피를 1개씩. 한 번에 얻는 양은 종류당 2~5개(연말결산 제외).
function rollDrops(state, stage, sum, rng) {
  if (stage.event === 'year') {
    addItem(state, sum, promoKey(stage.mode === 'hard' ? 'trophy' : 'coin', stage.charId), 1);
    return;
  }
  const growthCol = stage.event === 'growth' || stage.event === 'hh' ? 1 : 0;
  if (stage.event !== 'support') for (const id of GROWTH_IDS) if (rng() < GROWTH[id].rate[growthCol]) addItem(state, sum, id, amount(rng));
  const supportRate = stage.event === 'support' || stage.event === 'hh' ? FESTIVAL_DROP.support : stage.event === 'growth' ? 0 : NORMAL_DROP.support;
  if (supportRate && rng() < supportRate) addItem(state, sum, SUPPORT_IDS[Math.floor(rng() * SUPPORT_IDS.length)], amount(rng));
}

// 강화봉투 사용: 캐릭터 경험치 증가. 돌려주는 값은 결과 화면과 같은 형태(레벨업 연출용).
export function useGrowthItem(state, itemId, charId) {
  const g = GROWTH[itemId];
  if (!g || !state.chars[charId] || (state.items[itemId] ?? 0) <= 0) return null;
  if (state.chars[charId].lv >= levelCap(state.chars[charId].tier ?? 0)) return null;
  state.items[itemId] -= 1;
  return addExpTo(state, charId, g.exp);
}

// 강화 화면: 여러 봉투를 한 번에 쓴다. counts = { env_white: n, ... }
export const growthExp = (counts) => Object.entries(counts).reduce((t, [k, n]) => t + (GROWTH[k]?.exp ?? 0) * n, 0);
export function trainChar(state, charId, counts) {
  const c = state.chars[charId];
  if (!c || c.lv >= levelCap(c.tier ?? 0)) return null;
  const use = Object.entries(counts).filter(([k, n]) => GROWTH[k] && n > 0);
  if (!use.length || use.some(([k, n]) => (state.items[k] ?? 0) < n)) return null;
  for (const [k, n] of use) state.items[k] -= n;
  return addExpTo(state, charId, growthExp(counts));
}
// "최대치로 설정": 상한까지 필요한 만큼을 큰 봉투부터 채운다(보유 수량 이내, 마지막 한 장은 넘쳐도 허용).
export function maxCounts(state, charId) {
  const c = state.chars[charId];
  let need = expToCap(c.lv, c.exp, c.tier ?? 0);
  const out = {};
  for (const g of Object.values(GROWTH).sort((a, b) => b.exp - a.exp)) {
    const have = state.items[g.id] ?? 0;
    const n = Math.min(have, Math.ceil(need / g.exp));
    if (n > 0) { out[g.id] = n; need -= n * g.exp; }
    if (need <= 0) break;
  }
  return out;
}

// 진급: 일반형→승진형은 기념주화, 승진형→완성형은 트로피 PROMO_COST개
export function promoInfo(state, charId) {
  const c = state.chars[charId];
  const tier = c?.tier ?? 0;
  if (tier >= TIERS.length - 1) return { tier, max: true };
  const kind = tier === 0 ? 'coin' : 'trophy';
  const have = state.items[promoKey(kind, charId)] ?? 0;
  const cap = levelCap(tier), lvOk = c.lv >= cap;
  return { tier, kind, have, need: PROMO_COST, lv: c.lv, cap, lvOk, can: lvOk && have >= PROMO_COST, next: TIERS[tier + 1] };
}
export function promoteChar(state, charId) {
  const p = promoInfo(state, charId);
  if (p.max || !p.can) return false;
  state.items[promoKey(p.kind, charId)] -= PROMO_COST;
  state.chars[charId].tier = p.tier + 1;
  return true;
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
  const rate = prev && !stage.event ? 0.5 : 1;
  sum.exp = Math.round(stage.exp * rate * (1 + bonus.exp));
  sum.gold = Math.round(stage.pay * rate * (1 + bonus.gold));
  state.gold += sum.gold;
  for (const id of b.members.filter(Boolean).map((m) => m.id)) sum.chars.push(addExpTo(state, id, sum.exp));

  rollDrops(state, stage, sum, rng);
  if (bonus.lucky && rng() < 0.5) addItem(state, sum, SUPPORT_IDS[Math.floor(rng() * SUPPORT_IDS.length)], 1);

  state.cleared[stage.id] = { stars: Math.max(prev?.stars ?? 0, b.stars), count: (prev?.count ?? 0) + 1 };

  if (!prev && stage.event === 'hh' && stage.final && grantAlly(state, stage.charId)) sum.newAlly = stage.charId; // 헤드헌터 마지막 단계: 영입
  if (!stage.event && stage.exam && !prev && state.rank === 'staff') {
    state.rank = 'assoc';
    state.unlocked.planning = true;
    state.gold += 10000;
    sum.promoted = true;
    sum.promotionBonus = 10000;
  }
  const next = stage.event ? null : ALL_STAGES[ALL_STAGES.indexOf(stage) + 1];
  if (next && ZONES[0].stages.includes(next)) state.selected = next.id;
  return sum;
}

// ---- 저장 ----
// 옛 저장의 아이템 정리: 없어진 종류(박카스 등)는 새 종류로 옮기고, 시작 수량으로 채운다.
const isKnown = (k) => START_ITEMS[k] != null || k.startsWith('coin:') || k.startsWith('trophy:');
function cleanItems(old = {}) {
  const items = { ...START_ITEMS };
  for (const [k, n] of Object.entries(old)) {
    if (k === 'tonic') items.sleeppill = Math.max(items.sleeppill, n);
    else if (k === 'energy') items.bonus = Math.max(items.bonus, n);
    else if (isKnown(k)) items[k] = n;
  }
  return items;
}
export function migrateV1(old) {
  const s = defaultState();
  s.theme = old.theme ?? 'dark';
  s.gold = old.gold ?? 0;
  s.rank = old.rank ?? 'staff';
  s.items = cleanItems(old.items);
  s.cleared = old.cleared ?? {};
  s.unlocked = { planning: false, ...(old.unlocked ?? {}) };
  s.selected = stageById(old.selected) ? old.selected : 'sales-1';
  s.chars[HERO_ID] = { lv: Math.max(1, Math.min(levelCap(0), old.level ?? 1)), exp: old.exp ?? 0 };
  // 이미 깬 층의 동료 보상은 받은 것으로 처리 (보상은 최초 클리어 1회뿐이라 놓치면 영영 못 받는다)
  for (const st of ALL_STAGES) if (s.cleared[st.id] && st.ally) grantAlly(s, st.ally);
  const t = autoFormation(s);
  s.team = { ...t, items: ['coffee', 'sleeppill'] };
  return s;
}

export function loadState(storage) {
  try {
    const raw = storage?.getItem(SAVE_KEY);
    if (raw) {
      const d = JSON.parse(raw);
      if (d?.v === 2 && d.chars?.[HERO_ID]) {
        const s = { ...defaultState(), ...d, items: cleanItems(d.items), unlocked: { planning: false, ...d.unlocked } };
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
