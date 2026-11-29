// 밸런스 시뮬레이션: 동료 보상까지 모델링한 캠페인. 판정 분포(완벽/좋음/실패)를 바꿔 가며 확인한다.
// 사용: node tests/sim.mjs [횟수]
import { ZONES } from '../js/data/stages.js';
import { createBattle, act, autoChoose, actor } from '../js/game/battle.js';
import { defaultState, applyBattleResult, currentStage, autoFormation } from '../js/game/progress.js';
import { createRng } from '../js/game/rng.js';

export const PLAYERS = {
  decent: { perfect: 0.3, good: 0.5 },
  casual: { perfect: 0.1, good: 0.5 },
  auto: { perfect: 0, good: 1 },
};

export function fight(state, stage, seed, dist = PLAYERS.decent) {
  const b = createBattle({ team: state.team, chars: state.chars, stage, items: state.items, rank: state.rank, seed });
  const jr = createRng(seed ^ 0x9e3779b9);
  let guard = 0;
  while (!b.over && guard++ < 400) {
    let a = autoChoose(b);
    if (a.type === 'attack') { const r = jr(); a = { type: 'attack', judge: r < dist.perfect ? 'perfect' : r < dist.perfect + dist.good ? 'good' : 'miss' }; }
    if (!act(b, a).ok) act(b, { type: 'attack', judge: 'good' });
  }
  void actor;
  return b;
}

export function runCampaign(seed, dist) {
  const state = defaultState();
  const rng = createRng(seed);
  const log = [];
  for (let safety = 0; safety < 300; safety++) {
    const stage = currentStage(state);
    if (state.cleared[stage.id] && stage.exam) break;
    state.team = autoFormation(state);
    const b = fight(state, stage, rng.range(1, 1e9) | 0, dist);
    const sum = applyBattleResult(state, stage, b, rng);
    log.push({ floor: stage.floor, result: b.over, turns: b.turnsPlayed, lv: state.chars.kimjihun.lv, party: Object.keys(state.chars).length });
    if (b.over !== 'win') {
      const back = ZONES[0].stages.filter((s) => state.cleared[s.id]).at(-1) ?? ZONES[0].stages[0];
      state.team = autoFormation(state);
      const rb = fight(state, back, rng.range(1, 1e9) | 0, dist);
      applyBattleResult(state, back, rb, rng);
      log.push({ floor: back.floor, result: rb.over, turns: rb.turnsPlayed, lv: state.chars.kimjihun.lv, replay: true, party: Object.keys(state.chars).length });
    }
    if (sum.promoted) break;
  }
  return { state, log };
}

export function report(N, dist, label) {
  const byFloor = {};
  let battles = 0, losses = 0, ok = 0, bossLv = 0, nb = 0;
  for (let i = 1; i <= N; i++) {
    const { state, log } = runCampaign(i, dist);
    if (state.rank === 'assoc') ok++;
    battles += log.length; losses += log.filter((l) => l.result !== 'win').length;
    for (const l of log.filter((x) => !x.replay)) {
      byFloor[l.floor] ??= { n: 0, w: 0, t: 0 };
      byFloor[l.floor].n++; byFloor[l.floor].t += l.turns; if (l.result === 'win') byFloor[l.floor].w++;
      if (l.floor === 5) { bossLv += l.lv; nb++; }
    }
  }
  console.log(`[${label}] ${N}회: 승진 ${ok}, 전투 ${(battles / N).toFixed(1)}회/캠페인, 패배 ${(losses / N).toFixed(2)}, 5층 도전 시 Lv ${(bossLv / Math.max(1, nb)).toFixed(1)}`);
  console.log('   ' + Object.keys(byFloor).map((f) => `${f}F ${(100 * byFloor[f].w / byFloor[f].n).toFixed(0)}% ${(byFloor[f].t / byFloor[f].n).toFixed(1)}턴`).join(' | '));
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const N = Number(process.argv[2] ?? 200);
  report(N, PLAYERS.decent, '보통 30/50/20');
  report(N, PLAYERS.casual, '서툰 10/50/40');
  report(N, PLAYERS.auto, '자동 0/100/0');
}
