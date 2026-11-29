// 캐릭터(주인공과 동료), 부서, 특성 데이터.
// 능력치는 data/characters.source.json 시트의 비율을 참고해 초반 밸런스용으로 줄인 값이다.

// 레벨 상한: 일반형 50 / 승진형 70 / 완성형 100. 진급하려면 현재 단계의 상한에 도달해야 한다.
export const LEVEL_CAP = [50, 70, 100];
export const levelCap = (tier = 0) => LEVEL_CAP[tier] ?? LEVEL_CAP[0];
export const MAX_LEVEL = LEVEL_CAP[LEVEL_CAP.length - 1];

// 부서별 리더 버프: 리더와 같은 부서인 파티원 전원에게 적용된다.
export const DEPTS = {
  영업: { id: '영업', buff: { atkPct: 12 }, text: '같은 부서 공격력 +12%' },
  기획: { id: '기획', buff: { crit: 8, zone: 15 }, text: '같은 부서 치명타 +8%, 게이지 구간 +15%' },
  데이터: { id: '데이터', buff: { ignoreDef: 15 }, text: '같은 부서 적 방어 15% 무시' },
  디자인: { id: '디자인', buff: { dodge: 10 }, text: '같은 부서 회피 +10%' },
  총무: { id: '총무', buff: { hpPct: 12, defPct: 10 }, text: '같은 부서 최대 HP +12%, 방어력 +10%' },
};

// 특성 30개. 이웃한 두 캐릭터가 같은 특성을 가지고 있으면 둘 다 효과를 받는다.
export const TRAITS = {
  // 공격
  overtime: { name: '야근형', cat: '공격', desc: '공격력 +10%' },
  achiever: { name: '성과주의', cat: '공격', desc: '치명타 확률 +8%' },
  grit: { name: '패기', cat: '공격', desc: '그 턴에 가장 먼저 공격하면 피해 +15%' },
  rival: { name: '승부욕', cat: '공격', desc: 'HP 50% 이하일 때 공격력 +15%' },
  meticulous: { name: '꼼꼼함', cat: '공격', desc: '게이지 성공 구간이 20% 넓어짐' },
  focus: { name: '집중력', cat: '공격', desc: '완벽 판정 피해 +20%p' },
  analyst: { name: '분석력', cat: '공격', desc: '적 방어력 10% 무시' },
  flow: { name: '몰입', cat: '공격', desc: '연속 공격마다 피해 +5% (최대 3회)' },
  // 방어
  tough: { name: '근성', cat: '방어', desc: '방어력 +10%' },
  patience: { name: '인내', cat: '방어', desc: '받는 피해 −4%' },
  ironwall: { name: '철벽', cat: '방어', desc: '방어력 +15%' },
  nunchi: { name: '눈치', cat: '방어', desc: '회피 확률 +8%' },
  nerve: { name: '배짱', cat: '방어', desc: '받는 상태이상이 1턴 짧아짐' },
  fitness: { name: '체력단련', cat: '방어', desc: '최대 HP +10%' },
  stamina: { name: '맷집', cat: '방어', desc: 'HP 30% 이하일 때 받는 피해 −15%' },
  easygoing: { name: '무던함', cat: '방어', desc: '받는 약화 효과가 30% 약해짐' },
  // 지원
  caffeine: { name: '커피 중독', cat: '지원', desc: '아이템 회복량 +20%' },
  teamwork: { name: '팀워크', cat: '지원', desc: '교대로 들어올 때 최대 HP의 5% 회복' },
  cheer: { name: '격려', cat: '지원', desc: '교대로 들어오는 턴에 공격력 +10%' },
  tidy: { name: '정리정돈', cat: '지원', desc: '아이템을 쓴 뒤 다음 공격 +10%' },
  rapport: { name: '소통', cat: '지원', desc: '받는 피해 −4%' },
  habit: { name: '보고 습관', cat: '지원', desc: '전투의 첫 공격에서 게이지 구간 +30%' },
  loyalty: { name: '의리', cat: '지원', desc: '이웃이 쓰러지면 공격력 +20%' },
  firstaid: { name: '응급처치', cat: '지원', desc: '아이템으로 회복할 때 이웃도 회복량의 20% 회복' },
  // 특수
  humor: { name: '유머', cat: '특수', desc: '적에게 받는 피해 −5%' },
  sense: { name: '센스', cat: '특수', desc: '게이지가 20% 천천히 움직임' },
  ambition: { name: '야망', cat: '특수', desc: '승리 경험치 +10%' },
  thrift: { name: '절약', cat: '특수', desc: '승리 월급 +10%' },
  lucky: { name: '행운', cat: '특수', desc: '승리 시 커피를 추가로 얻을 확률 50%' },
  optimist: { name: '낙천', cat: '특수', desc: '쓰러질 때 HP 1로 한 번 버팀 (전투당 1회)' },
};

// 호환용: 이름으로 찾기
export const traitByName = (name) => Object.entries(TRAITS).find(([, t]) => t.name === name)?.[0];
const T = (...names) => names.map(traitByName);

export const CHARS = {
  kimjihun: {
    id: 'kimjihun', name: '김지훈', dept: '영업', title: '평범한 회사원', hero: true,
    art: 'assets/art/kimjihun.jpg', sprite: 'assets/sprites/kimjihun.png',
    base: { hp: 100, atk: 12, def: 8, agi: 10 },
    traits: T('근성', '인내', '커피 중독', '눈치', '낙천'),
  },
  parkminsu: {
    id: 'parkminsu', name: '박민수', dept: '영업', title: '열정 가득한 신입사원',
    art: 'assets/art/parkminsu.jpg', sprite: 'assets/sprites/parkminsu.png',
    base: { hp: 90, atk: 12, def: 6, agi: 12 },
    traits: T('패기', '야근형', '격려', '근성', '낙천'),
  },
  leedohyun: {
    id: 'leedohyun', name: '이도현', dept: '영업', title: '진급형 대리',
    art: 'assets/art/leedohyun.jpg', sprite: 'assets/sprites/leedohyun.png',
    base: { hp: 115, atk: 14, def: 10, agi: 12 },
    traits: T('성과주의', '야망', '팀워크', '패기', '격려'),
  },
  choisujin: {
    id: 'choisujin', name: '최수진', dept: '기획', title: '철저한 기획팀 대리',
    art: 'assets/art/choisujin.jpg', sprite: 'assets/sprites/choisujin.png',
    base: { hp: 90, atk: 10, def: 9, agi: 9 },
    traits: T('꼼꼼함', '분석력', '눈치', '정리정돈', '커피 중독'),
  },
  kangjunho: {
    id: 'kangjunho', name: '강준호', dept: '총무', title: '든든한 행동대장',
    art: 'assets/art/kangjunho.jpg', sprite: 'assets/sprites/kangjunho.png',
    base: { hp: 130, atk: 12, def: 10, agi: 9 },
    traits: T('체력단련', '철벽', '근성', '팀워크', '인내'),
  },
  hannari: {
    id: 'hannari', name: '한나리', dept: '기획', title: '유능한 프로젝트 리더',
    art: 'assets/art/hannari.jpg', sprite: 'assets/sprites/hannari.png',
    base: { hp: 105, atk: 11, def: 9, agi: 10 },
    traits: T('소통', '격려', '성과주의', '팀워크', '집중력'),
  },
  ohminseok: {
    id: 'ohminseok', name: '오민석', dept: '데이터', title: '냉철한 데이터 분석가',
    art: 'assets/art/ohminseok.jpg', sprite: 'assets/sprites/ohminseok.png',
    base: { hp: 100, atk: 10, def: 7, agi: 10 },
    traits: T('분석력', '꼼꼼함', '집중력', '보고 습관', '무던함'),
  },
  jeongdaeun: {
    id: 'jeongdaeun', name: '정다은', dept: '디자인', title: '통통 튀는 크리에이티브 디자이너',
    art: 'assets/art/jeongdaeun.jpg', sprite: 'assets/sprites/jeongdaeun.png',
    base: { hp: 90, atk: 11, def: 6, agi: 12 },
    traits: T('센스', '유머', '행운', '몰입', '낙천'),
  },
};
export const HERO_ID = 'kimjihun';

// 대리 승진 보너스(주인공 전용)
export const RANKS = {
  staff: { id: 'staff', name: '사원', bonus: { hp: 0, atk: 0, def: 0, agi: 0 } },
  assoc: { id: 'assoc', name: '대리', bonus: { hp: 30, atk: 4, def: 3, agi: 2 } },
};

// 레벨별 능력치: 주인공의 성장 폭에 각자의 기본 능력치 비율을 곱한다.
const HERO_GROWTH = { hp: 14, atk: 3, def: 1.5, agi: 1 };
// 진급 단계: 일반형 > 승진형 > 완성형. 능력치 배율이 붙는다.
export const TIERS = [
  { id: 0, name: '일반형', mult: 1 },
  { id: 1, name: '승진형', mult: 1.2 },
  { id: 2, name: '완성형', mult: 1.45 },
];
export function charStats(id, level, rankId = 'staff', tier = 0) {
  const c = CHARS[id], hb = CHARS[HERO_ID].base, n = level - 1;
  const out = {};
  for (const k of ['hp', 'atk', 'def', 'agi']) {
    out[k] = Math.round((c.base[k] + HERO_GROWTH[k] * (c.base[k] / hb[k]) * n) * (TIERS[tier]?.mult ?? 1)) + (c.hero ? RANKS[rankId].bonus[k] : 0);
  }
  return out;
}
export const power = (s) => Math.round(s.hp * 0.5 + s.atk * 5 + s.def * 4 + s.agi * 2);
