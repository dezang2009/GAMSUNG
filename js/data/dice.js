// 주사위 전투: 한 턴에 주사위 3개를 굴리고, 출전한 캐릭터에게 하나씩 나눠 준다.
// 캐릭터마다 눈금(1~6)별 행동이 다르다. 행동은 효과(fx) 목록이다.
//  atk{mult,hits,crit,sure,ignore}  공격. mult=공격 배율, hits=타수, crit=치명타 +%p, sure=치명타 확정, ignore=방어 무시 %
//  guard{who,pct}   이번 턴 받는 피해 −pct%          heal{who,pct}  최대 HP의 pct% 회복 (who: self|one|team, one=가장 아픈 아군)
//  buff{who,stat,pct,turns}  아군 능력치 +pct%       debuff{stat,pct,turns}  적 능력치 −pct% (stat: atk|def|vuln=받는 피해 증가)
//  taunt  적의 단일 공격을 대신 맞음     counter{pct}  이번 턴 받은 피해의 pct% 반사
//  nudge  다른 아군 주사위 중 가장 낮은 눈 +1(최대 6)   survive  이번 턴 쓰러지면 HP 1로 버팀
//  selfdmg{pct}  최대 HP의 pct% 소모     exp{pct}  승리 경험치 +pct%     random{options}  무작위 한 가지
const atk = (mult, o = {}) => ({ t: 'atk', mult, ...o });
const F = (name, ...fx) => ({ name, fx });

export const DICE = {
  kimjihun: [
    F('약공', atk(0.8)), F('공격', atk(1)), F('방어 태세', { t: 'guard', who: 'self', pct: 20 }),
    F('공격·회복', atk(1), { t: 'heal', who: 'self', pct: 10 }), F('강공', atk(1.3)), F('낙천 일격', atk(1.6), { t: 'survive' }),
  ],
  parkminsu: [
    F('허둥지둥', atk(0.5, { hits: 2 })), F('공격', atk(1)), F('격려', { t: 'buff', who: 'team', stat: 'atk', pct: 10, turns: 1 }),
    F('연타', atk(0.7, { hits: 2 })), F('야근', { t: 'buff', who: 'self', stat: 'atk', pct: 20, turns: 2 }, atk(0.8)), F('패기 폭발', atk(2), { t: 'selfdmg', pct: 10 }),
  ],
  leedohyun: [
    F('보고서 제출', atk(0.9)), F('공격', atk(1)), F('성과 압박', { t: 'debuff', stat: 'def', pct: 15, turns: 2 }, atk(0.7)),
    F('강공', atk(1.3)), F('승진 심사', atk(1.1), { t: 'exp', pct: 5 }), F('실적 폭발', atk(1.9, { crit: 20 })),
  ],
  choisujin: [
    F('공격', atk(0.9)), F('분석', { t: 'debuff', stat: 'def', pct: 20, turns: 2 }, atk(0.6)), F('일정 조정', { t: 'nudge' }, atk(0.6)),
    F('공격', atk(1)), F('정밀 타격', atk(1.2, { sure: true })), F('완벽한 기획', { t: 'buff', who: 'team', stat: 'atk', pct: 15, turns: 1 }, atk(0.8)),
  ],
  kangjunho: [
    F('방어 태세', { t: 'guard', who: 'self', pct: 30 }), F('공격', atk(0.9)), F('도발', { t: 'taunt' }, { t: 'guard', who: 'self', pct: 20 }),
    F('반격 태세', { t: 'counter', pct: 40 }), F('강공', atk(1.2), { t: 'buff', who: 'self', stat: 'def', pct: 15, turns: 1 }), F('철벽', { t: 'guard', who: 'team', pct: 25 }),
  ],
  hannari: [
    F('소통', { t: 'heal', who: 'team', pct: 8 }), F('공격', atk(0.9)), F('격려', { t: 'buff', who: 'team', stat: 'atk', pct: 12, turns: 1 }),
    F('회복', { t: 'heal', who: 'one', pct: 15 }), F('지휘', { t: 'nudge' }, { t: 'buff', who: 'team', stat: 'atk', pct: 6, turns: 1 }),
    F('프로젝트 승인', { t: 'buff', who: 'team', stat: 'atk', pct: 20, turns: 1 }, { t: 'guard', who: 'team', pct: 10 }),
  ],
  ohminseok: [
    F('공격', atk(0.9)), F('데이터 수집', { t: 'buff', who: 'self', stat: 'crit', pct: 25, turns: 2 }, atk(0.6)),
    F('분석 리포트', { t: 'debuff', stat: 'vuln', pct: 10, turns: 3 }), F('공격', atk(1.1)), F('정밀 분석', atk(1.4, { ignore: 20 })), F('예측 모델', atk(1.6, { ignore: 20, crit: 10 })),
  ],
  jeongdaeun: [
    F('낙서', atk(0.7)), F('공격', atk(1)), F('개그', { t: 'debuff', stat: 'atk', pct: 10, turns: 2 }, atk(0.6)),
    F('센스 연타', atk(0.6, { hits: 2 })), F('행운의 일격', atk(1.2, { crit: 45 })),
    F('대박 이벤트', { t: 'random', options: [[atk(2)], [{ t: 'heal', who: 'team', pct: 15 }], [{ t: 'buff', who: 'team', stat: 'atk', pct: 20, turns: 1 }]] }),
  ],
};
export const faceOf = (charId, die) => DICE[charId]?.[die - 1] ?? DICE.kimjihun[die - 1];

// 효과 설명(화면 표시용)
const WHO = { self: '본인', one: '아군 한 명', team: '출전 전원' };
const STAT = { atk: '공격력', def: '방어력', crit: '치명타', vuln: '받는 피해' };
export function describe(fx) {
  return fx.map((e) => {
    switch (e.t) {
      case 'atk': return `공격 ${Math.round(e.mult * 100)}%${e.hits > 1 ? `×${e.hits}` : ''}${e.sure ? ' 치명타 확정' : ''}${e.crit ? ` 치명타+${e.crit}%` : ''}${e.ignore ? ` 방무${e.ignore}%` : ''}`;
      case 'guard': return `${WHO[e.who]} 받는 피해 −${e.pct}%`;
      case 'heal': return `${WHO[e.who]} HP ${e.pct}% 회복`;
      case 'buff': return `${WHO[e.who]} ${STAT[e.stat]} +${e.pct}%`;
      case 'debuff': return e.stat === 'vuln' ? `적이 받는 피해 +${e.pct}%` : `적 ${STAT[e.stat]} −${e.pct}%`;
      case 'taunt': return '적 공격을 대신 맞음';
      case 'counter': return `받은 피해 ${e.pct}% 반사`;
      case 'nudge': return '낮은 주사위 +1';
      case 'survive': return 'HP 1로 버팀';
      case 'selfdmg': return `본인 HP −${e.pct}%`;
      case 'exp': return `경험치 +${e.pct}%`;
      case 'random': return '무작위 효과';
      default: return '';
    }
  }).filter(Boolean).join(' · ');
}
