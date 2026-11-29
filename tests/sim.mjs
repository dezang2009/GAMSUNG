// 밸런스 시뮬레이션: 자동 전투 AI로 1~5층을 순서대로 깨며, 필요하면 복습(반복)한다.
// 사용: node tests/sim.mjs [시드 개수]
import { ZONES } from '../js/data/stages.js';
import { createBattle, playerAction, autoChoose } from '../js/game/battle.js';
import { defaultState, heroView, applyBattleResult, currentStage } from '../js/game/progress.js';
import { createRng } from '../js/game/rng.js';

export function fight(state, stage, seed) {
  const hero = heroView(state);
  const b = createBattle({ hero, stage, items: state.items, seed });
  let guard = 0;
  while (!b.over && guard++ < 200) {
    const r = playerAction(b, autoChoose(b));
    if (!r.ok) playerAction(b, { type: 'attack' });
  }
  return b;
}

export function runCampaign(seed) {
  const state = defaultState();
  const rng = createRng(seed);
  const log = [];
  let safety = 0;
  while (safety++ < 400) {
    const stage = currentStage(state);
    if (state.cleared[stage.id] && stage.exam) break;
    const b = fight(state, stage, rng.range(1, 1e9) | 0);
    const sum = applyBattleResult(state, stage, b, rng);
    log.push({ floor: stage.floor, result: b.over, round: b.round, hpLeft: b.player.hp, lv: state.level });
    if (b.over !== 'win') {
      // 졌으면 가장 쉬운 이미 깬 층(없으면 1층)에서 복습
      const back = ZONES[0].stages.filter((s) => state.cleared[s.id]).at(-1) ?? ZONES[0].stages[0];
      const rb = fight(state, back, rng.range(1, 1e9) | 0);
      applyBattleResult(state, back, rb, rng);
      log.push({ floor: back.floor, result: rb.over, round: rb.round, hpLeft: rb.player.hp, lv: state.level, replay: true });
    }
    if (sum.promoted) break;
  }
  return { state, log };
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const N = Number(process.argv[2] ?? 200);
  let promoted = 0, battles = 0, losses = 0, replays = 0, lvAtBoss = 0;
  const bossResults = { win: 0, lose: 0 };
  for (let i = 1; i <= N; i++) {
    const { state, log } = runCampaign(i);
    if (state.rank === 'assoc') promoted++;
    battles += log.length;
    losses += log.filter((l) => l.result !== 'win').length;
    replays += log.filter((l) => l.replay).length;
    const boss = log.filter((l) => l.floor === 5 && !l.replay);
    boss.forEach((l) => { bossResults[l.result === 'win' ? 'win' : 'lose']++; });
    if (boss.length) lvAtBoss += boss[0].lv;
  }
  const byFloor = {};
  for (let i = 1; i <= N; i++) {
    for (const l of runCampaign(i).log.filter((x) => !x.replay)) {
      byFloor[l.floor] ??= { n: 0, win: 0, rounds: 0 };
      byFloor[l.floor].n++; byFloor[l.floor].rounds += l.round;
      if (l.result === 'win') byFloor[l.floor].win++;
    }
  }
  console.log(`캠페인 ${N}회: 승진 성공 ${promoted}, 평균 전투 수 ${(battles / N).toFixed(1)}, 패배 ${(losses / N).toFixed(2)}/회, 복습 ${(replays / N).toFixed(2)}/회`);
  console.log(`5층 첫 도전 시 평균 레벨 ${(lvAtBoss / N).toFixed(1)}, 5층 도전 승/패 ${bossResults.win}/${bossResults.lose}`);
  for (const f of Object.keys(byFloor)) {
    const x = byFloor[f];
    console.log(`  ${f}층 첫 도전 승률 ${(100 * x.win / x.n).toFixed(0)}%, 평균 ${(x.rounds / x.n).toFixed(1)}라운드`);
  }
}
