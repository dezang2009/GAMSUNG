// 전투 아이템. 전투 전에 2종을 고르고, 종류당 최대 2회(보유 수량 이내)까지 쓴다.
// target: 'ally'(출전 중인 아군 한 명 선택) | 'group'(출전 중 전원)
export const ITEMS = {
  coffee: { id: 'coffee', name: '커피', icon: 'coffee', target: 'ally', desc: 'HP를 50 회복합니다.', effect: { kind: 'heal', amount: 50 } },
  tonic: { id: 'tonic', name: '박카스', icon: 'flask-conical', target: 'ally', desc: 'HP를 30 회복합니다.', effect: { kind: 'heal', amount: 30 } },
  vitamin: { id: 'vitamin', name: '비타민', icon: 'sparkles', target: 'group', desc: '출전 중인 전원의 HP를 20 회복합니다.', effect: { kind: 'healGroup', amount: 20 } },
  energy: { id: 'energy', name: '에너지 드링크', icon: 'zap', target: 'ally', desc: '3턴 동안 대상의 공격력이 25% 오릅니다.', effect: { kind: 'buff', mods: [{ stat: 'atk', pct: 25 }], turns: 3 } },
};
export const START_ITEMS = { coffee: 3, tonic: 2, vitamin: 1, energy: 1 };
export const ITEM_LIMIT_PER_BATTLE = 2;
export const ITEM_TYPES_PER_BATTLE = 2;
