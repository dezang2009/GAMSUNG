// 파티 편성 계산(순수 함수): 칸 구조, 이웃, 특성 연결, 리더 버프.
import { CHARS, DEPTS, TRAITS } from '../data/characters.js';

export const SLOTS = 6;
export const GROUPS = [[0, 1, 2], [3, 4, 5]]; // A조(홀수 턴), B조(짝수 턴)
export const groupOfSlot = (slot) => (slot < 3 ? 0 : 1);

// 같은 조에서 좌우로 붙어 있는 칸
export function neighbors(slot) {
  const g = groupOfSlot(slot);
  return [slot - 1, slot + 1].filter((s) => s >= g * 3 && s < g * 3 + 3);
}

export const sharedTraits = (idA, idB) =>
  CHARS[idA].traits.filter((t) => CHARS[idB].traits.includes(t));

// slots: [charId|null ×6] -> [{a, b, traits}] (이웃한 두 칸 중 공유 특성이 있는 쌍)
export function linkPairs(slots) {
  const out = [];
  for (const g of GROUPS) {
    for (let k = 0; k < 2; k++) {
      const a = g[k], b = g[k + 1];
      if (slots[a] && slots[b]) {
        const traits = sharedTraits(slots[a], slots[b]);
        if (traits.length) out.push({ a, b, traits });
      }
    }
  }
  return out;
}

export function deptCounts(slots) {
  const c = {};
  for (const id of slots) if (id) c[CHARS[id].dept] = (c[CHARS[id].dept] ?? 0) + 1;
  return c;
}

export function leaderInfo(slots, leaderId) {
  if (!leaderId || !slots.includes(leaderId)) return null;
  const dept = CHARS[leaderId].dept;
  const n = slots.filter((id) => id && CHARS[id].dept === dept).length;
  return { id: leaderId, dept, count: n, text: DEPTS[dept].text, buff: DEPTS[dept].buff };
}

// 편성 화면에 보여줄 "발동 예정 특성" (조별)
export function activeTraitList(slots) {
  const seen = new Set();
  const list = [];
  for (const p of linkPairs(slots)) {
    for (const t of p.traits) {
      const key = `${groupOfSlot(p.a)}-${t}`;
      if (seen.has(key)) continue;
      seen.add(key);
      list.push({ group: groupOfSlot(p.a), id: t, name: TRAITS[t].name, desc: TRAITS[t].desc });
    }
  }
  return list;
}

// 자동 편성: 가진 캐릭터 중 강한 순으로 최대 6명을 뽑아, 이웃 특성 연결이 가장 많은 배치를 찾는다.
export function autoTeam(owned, powerOf) {
  const ids = [...owned].sort((a, b) => powerOf(b) - powerOf(a)).slice(0, SLOTS);
  const n = ids.length;
  let best = null;
  const perm = (arr, used = [], out = []) => {
    if (used.length === n) { out.push(used); return out; }
    for (let i = 0; i < arr.length; i++) perm(arr.filter((_, j) => j !== i), [...used, arr[i]], out);
    return out;
  };
  const all = n <= 6 ? perm(ids) : [ids];
  for (const order of all) {
    const slots = Array.from({ length: SLOTS }, (_, i) => order[i] ?? null);
    // 비어 있는 칸은 뒤로(B조 쪽). 한 조가 비면 상대 조가 계속 나오므로 A조를 먼저 채운다.
    const score = linkPairs(slots).reduce((s, p) => s + p.traits.length, 0);
    if (!best || score > best.score) best = { score, slots };
  }
  const slots = best?.slots ?? Array(SLOTS).fill(null);
  const counts = deptCounts(slots);
  const topDept = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
  const leader = slots.filter(Boolean).filter((id) => CHARS[id].dept === topDept).sort((a, b) => powerOf(b) - powerOf(a))[0] ?? null;
  return { slots, leader };
}
