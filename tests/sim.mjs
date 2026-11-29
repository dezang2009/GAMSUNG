// 밸런스 시뮬레이션 (주사위 전투): 파티가 같은 레벨일 때 스테이지별 자동 전투 승률과, 승률 80%에 필요한 최소 레벨.
// 사용: node tests/sim.mjs [반복횟수]
import { createBattle, autoStep } from '../js/game/battle.js';
import { ALL_STAGES, stageById, hhStagesOf, HH_ORDER, EVENT_STAGES } from '../js/data/stages.js';
import { levelCap } from '../js/data/characters.js';

const RUNS = Number(process.argv[2] ?? 60);
const PARTIES = {
  solo: ['kimjihun'],
  duo: ['kimjihun', 'parkminsu'],
  trio: ['kimjihun', 'parkminsu', 'kangjunho'],
  six: ['kimjihun', 'parkminsu', 'kangjunho', 'leedohyun', 'choisujin', 'hannari'],
};

function winRate(stage, ids, lv, tier = 0, runs = RUNS) {
  let w = 0;
  for (let i = 0; i < runs; i++) {
    const chars = Object.fromEntries(ids.map((id) => [id, { lv, exp: 0, tier }]));
    const slots = [...ids, ...Array(6 - ids.length).fill(null)];
    const b = createBattle({ team: { slots, leader: ids[0], items: [] }, chars, stage, items: {}, seed: 1000 + i });
    for (let g = 0; g < 300 && !b.over; g++) autoStep(b);
    if (b.over === 'win') w++;
  }
  return w / runs;
}
// 승률 80% 이상이 되는 최소 레벨 (상한까지)
function minLevel(stage, ids, tier = 0, target = 0.8) {
  const cap = levelCap(tier);
  for (let lv = 1; lv <= cap; lv++) if (winRate(stage, ids, lv, tier, Math.max(20, RUNS / 2)) >= target) return lv;
  return `>${cap}`;
}

console.log('== 메인 스테이지: 80% 승률에 필요한 최소 레벨 (일반형, 전원 같은 레벨) ==');
console.log('층  적                      solo  duo  trio  six');
for (const s of ALL_STAGES) {
  console.log(`${String(s.floor).padStart(2)}  ${s.name.padEnd(14)}  ${['solo', 'duo', 'trio', 'six'].map((k) => String(minLevel(s, PARTIES[k])).padStart(4)).join('  ')}`);
}
console.log('\n== 헤드헌터: 단계별 최소 레벨 (solo / trio) ==');
for (const id of HH_ORDER) {
  const hs = hhStagesOf(id);
  console.log(`${id.padEnd(11)} 1단계 ${minLevel(hs[0], PARTIES.solo)}/${minLevel(hs[0], PARTIES.trio)} · 5단계 ${minLevel(hs[4], PARTIES.solo)}/${minLevel(hs[4], PARTIES.trio)} · 10단계 ${minLevel(hs[9], PARTIES.solo)}/${minLevel(hs[9], PARTIES.trio)}`);
}
void stageById; void EVENT_STAGES;
