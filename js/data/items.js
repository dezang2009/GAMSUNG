import { CHARS } from './characters.js';
// 아이템 3종류: 지원(전투 중 사용) / 강화(경험치) / 진급(캐릭터별 주화·트로피).
// 지원 아이템: 쓰는 데 행동을 소모하지 않는다(쓴 뒤에도 그 캐릭터는 공격할 수 있다).
// target: 'ally'(출전 중인 아군 한 명 선택) | 'group'(이번 턴 출전 전원)
export const ITEMS = {
  coffee: { id: 'coffee', name: '커피', icon: 'coffee', img: 'assets/items/coffee.png', target: 'group', desc: '이번 턴 출전 캐릭터 전원의 공격력이 15% 오릅니다.', effect: { kind: 'buff', mods: [{ stat: 'atk', pct: 15 }] } },
  vitamin: { id: 'vitamin', name: '비타민', icon: 'sparkles', img: 'assets/items/vitamin.png', target: 'group', desc: '이번 턴 출전 캐릭터 전원의 공격력이 30% 오릅니다.', effect: { kind: 'buff', mods: [{ stat: 'atk', pct: 30 }] } },
  sleeppill: { id: 'sleeppill', name: '수면제', icon: 'moon', img: 'assets/items/sleeppill.png', target: 'ally', desc: '고른 캐릭터의 체력이 최대 체력의 30% 회복됩니다.', effect: { kind: 'healPct', pct: 30 } },
  bonus: { id: 'bonus', name: '보너스', icon: 'wallet', img: 'assets/items/bonus.png', target: 'ally', desc: '고른 캐릭터의 체력이 최대 체력의 50% 회복됩니다.', effect: { kind: 'healPct', pct: 50 } },
};
export const SUPPORT_IDS = Object.keys(ITEMS);

// 강화 아이템: 캐릭터 한 명의 경험치를 올린다 (가방/캐릭터 화면에서 사용)
export const GROWTH = {
  env_white: { id: 'env_white', name: '하얀봉투', img: 'assets/items/env_white.png', exp: 20, rate: [0.15, 0.40], desc: '캐릭터의 경험치를 20 올립니다.' },
  env_yellow: { id: 'env_yellow', name: '노란봉투', img: 'assets/items/env_yellow.png', exp: 50, rate: [0.10, 0.25], desc: '캐릭터의 경험치를 50 올립니다.' },
  env_red: { id: 'env_red', name: '빨간봉투', img: 'assets/items/env_red.png', exp: 100, rate: [0.05, 0.15], desc: '캐릭터의 경험치를 100 올립니다.' },
};
export const GROWTH_IDS = Object.keys(GROWTH);

// 진급 아이템: 캐릭터별로 따로 보유한다. 보유 키는 `coin:<캐릭터id>` / `trophy:<캐릭터id>`.
// 연말결산 스테이지 NORMAL 클리어 → 기념주화, HARD 클리어 → 트로피. 진급마다 PROMO_COST개 필요.
export const PROMO_COST = 10;
export { TIERS } from './characters.js';
export const promoKey = (kind, charId) => `${kind}:${charId}`;
export const PROMO_KINDS = {
  coin: { label: '기념주화', img: 'assets/items/coin.png', from: 0, mode: 'normal' },
  trophy: { label: '트로피', img: 'assets/items/trophy.png', from: 1, mode: 'hard' },
};

// 지원 아이템 지급 규칙 (한 번에 종류당 2~5개)
export const DROP_AMOUNT = [2, 5];
export const NORMAL_DROP = { support: 0.30 };       // 일반 스테이지: 지원 30%(무작위 한 종류)
export const FESTIVAL_DROP = { support: 0.50 };     // 지원축제: 50%(무작위 한 종류)

export const START_ITEMS = { coffee: 3, vitamin: 2, sleeppill: 2, bonus: 1, env_white: 2, env_yellow: 1, env_red: 0 };
export const ITEM_LIMIT_PER_BATTLE = 2;
export const ITEM_TYPES_PER_BATTLE = 2;

// 이름·이미지 조회 (지원/강화/진급 공통)
export function itemInfo(key) {
  if (ITEMS[key]) return { name: ITEMS[key].name, img: ITEMS[key].img, desc: ITEMS[key].desc };
  if (GROWTH[key]) return { name: GROWTH[key].name, img: GROWTH[key].img, desc: GROWTH[key].desc };
  const [kind, id] = key.split(':');
  return PROMO_KINDS[kind] ? { name: `${CHARS[id]?.name ?? id}의 ${PROMO_KINDS[kind].label}`, img: PROMO_KINDS[kind].img, desc: '캐릭터 진급에 쓰는 아이템입니다.', promo: { kind, id } } : null;
}
