// 스테이지 데이터: 영업팀 5개 층. 파티 구성원은 data/characters.js, 아이템은 data/items.js.
// 적 능력치는 이미지 시트의 숫자를 그대로 쓰지 않고 초반 밸런스에 맞게 조정한 값이다.
// (시트 원본은 data/characters.source.json)

export { MAX_LEVEL, RANKS } from './characters.js';
export { ITEMS, START_ITEMS } from './items.js';

// 적 행동. kind: attack | buffSelf | debuffPlayer
// dmg는 공격 배율(없으면 피해 없음), dot은 {dmg, turns}, stun은 대상의 다음 행동 불능, aoe는 출전 전원 공격.
const A = (o) => o;

export const ZONES = [
  {
    id: 'sales',
    name: '영업팀',
    stages: [
      {
        id: 'sales-1', ally: 'parkminsu', floor: 1, name: '지하철 빌런', title: '공공장소의 무법자', enemyId: 'subway',
        lv: 2, hp: 85, atk: 18, def: 3, agi: 8, exp: 60, pay: 800,
        art: 'assets/art/subway.jpg', sprite: 'assets/sprites/subway.png',
        pattern: ['basic', 0, 'basic', 1, 'basic', 2],
        skills: [
          A({ id: 'noise', name: '민폐 소음', tag: '디버프', icon: 'megaphone', desc: '피해를 주고 3턴 동안 대상의 공격력을 15% 낮춥니다.', kind: 'debuffPlayer', dmg: 0.5, mods: [{ stat: 'atk', pct: -15 }], turns: 3 }),
          A({ id: 'stink', name: '악취 공격', tag: '디버프', icon: 'flame', desc: '약한 피해를 주고 3턴 동안 지속 피해를 입힙니다.', kind: 'attack', dmg: 0.5, dot: { dmg: 4, turns: 3 } }),
          A({ id: 'seat', name: '자리 독차지', tag: '버프', icon: 'shield', desc: '3턴 동안 자신의 방어력이 25% 오릅니다.', kind: 'buffSelf', mods: [{ stat: 'def', pct: 25 }], turns: 3 }),
        ],
      },
      {
        id: 'sales-2', ally: 'choisujin', floor: 2, name: '악성 민원인', title: '끝없는 억지와 고집', enemyId: 'complainer',
        lv: 3, hp: 200, atk: 36, def: 5, agi: 9, exp: 90, pay: 1200,
        art: 'assets/art/complainer.jpg', sprite: 'assets/sprites/complainer.png',
        pattern: ['basic', 0, 'basic', 1, 'basic', 2],
        skills: [
          A({ id: 'shout', name: '고성방가', tag: '디버프', icon: 'megaphone', desc: '3턴 동안 상대의 공격력과 방어력을 10% 낮춥니다.', kind: 'debuffPlayer', dmg: 0.6, mods: [{ stat: 'atk', pct: -10 }, { stat: 'def', pct: -10 }], turns: 3 }),
          A({ id: 'insist', name: '억지 주장', tag: '버프', icon: 'frown', desc: '3턴 동안 자신의 방어력이 20% 오릅니다.', kind: 'buffSelf', mods: [{ stat: 'def', pct: 20 }], turns: 3 }),
          A({ id: 'complaint', name: '무한 민원 제기', tag: '스킬', icon: 'file-text', desc: '피해를 주고 2턴 동안 대상의 공격력을 25% 낮춥니다.', kind: 'debuffPlayer', dmg: 0.8, mods: [{ stat: 'atk', pct: -25 }], turns: 2 }),
        ],
      },
      {
        id: 'sales-3', ally: 'kangjunho', floor: 3, name: '갑질 사모님', title: '안하무인의 재벌가 사모님', enemyId: 'madam',
        lv: 4, hp: 340, atk: 56, def: 7, agi: 10, exp: 130, pay: 1800,
        art: 'assets/art/madam.jpg', sprite: 'assets/sprites/madam.png',
        pattern: ['basic', 1, 'basic', 0, 2, 'basic'],
        skills: [
          A({ id: 'abuse', name: '폭언과 욕박', tag: '스킬', icon: 'megaphone', desc: '강한 피해를 주고 3턴 동안 공격력을 10% 낮춥니다.', kind: 'debuffPlayer', dmg: 1.5, mods: [{ stat: 'atk', pct: -10 }], turns: 3 }),
          A({ id: 'demand', name: '무리한 요구', tag: '디버프', icon: 'scale', desc: '3턴 동안 상대의 공격력과 방어력을 20% 낮춥니다.', kind: 'debuffPlayer', dmg: 0.6, mods: [{ stat: 'atk', pct: -20 }, { stat: 'def', pct: -20 }], turns: 3 }),
          A({ id: 'status', name: '재벌의 위세', tag: '버프', icon: 'sparkles', desc: '3턴 동안 자신의 공격력이 15%, 방어력이 25% 오릅니다.', kind: 'buffSelf', mods: [{ stat: 'atk', pct: 15 }, { stat: 'def', pct: 25 }], turns: 3 }),
        ],
      },
      {
        id: 'sales-4', ally: 'hannari', floor: 4, name: '악덕 임대인', title: '돈밖에 모르는 건물주', enemyId: 'landlord',
        lv: 5, hp: 410, atk: 76, def: 10, agi: 11, exp: 180, pay: 2600,
        art: 'assets/art/landlord.jpg', sprite: 'assets/sprites/landlord.png',
        pattern: ['basic', 1, 'basic', 0, 'basic', 2],
        skills: [
          A({ id: 'rent', name: '과도한 월세 인상', tag: '디버프', icon: 'wallet', desc: '피해를 주고 3턴 동안 대상의 공격력을 20% 낮춥니다.', kind: 'debuffPlayer', dmg: 0.9, mods: [{ stat: 'atk', pct: -20 }], turns: 3 }),
          A({ id: 'contract', name: '부당 계약 강요', tag: '디버프', icon: 'file-text', desc: '3턴 동안 상대의 방어력을 25% 낮춥니다.', kind: 'debuffPlayer', dmg: 0.6, mods: [{ stat: 'def', pct: -25 }], turns: 3 }),
          A({ id: 'evict', name: '강제 퇴거', tag: '스킬', icon: 'door-open', desc: '강한 피해를 주고 3턴 동안 지속 피해를 입힙니다.', kind: 'attack', dmg: 1.4, dot: { dmg: 5, turns: 3 } }),
        ],
      },
      {
        id: 'sales-5', ally: 'leedohyun', floor: 5, name: '박영희 팀장', title: '냉혈한 성과주의자', enemyId: 'parkyounghee',
        lv: 7, hp: 580, atk: 108, def: 13, agi: 13, exp: 300, pay: 5000,
        boss: true, exam: true,
        art: 'assets/art/parkyounghee.jpg', sprite: 'assets/sprites/parkyounghee.png',
        pattern: ['basic', 0, 'basic', 1, 2, 'basic'],
        skills: [
          A({ id: 'pressure', name: '강도 높은 압박', tag: '디버프', icon: 'gavel', desc: '출전 중인 전원에게 피해를 주고 4턴 동안 공격력과 방어력을 10% 낮춥니다.', kind: 'debuffPlayer', aoe: true, dmg: 0.5, mods: [{ stat: 'atk', pct: -10 }, { stat: 'def', pct: -10 }], turns: 4 }),
          A({ id: 'scold', name: '즉각적인 질책', tag: '스킬', icon: 'skull', desc: '강한 피해를 주고 대상이 다음 행동을 못 하게 합니다.', kind: 'attack', dmg: 1.2, stun: true }),
          A({ id: 'push', name: '성과 독촉', tag: '버프', icon: 'trending-up', desc: '2턴 동안 자신의 공격력이 40% 오릅니다.', kind: 'buffSelf', mods: [{ stat: 'atk', pct: 40 }], turns: 2 }),
        ],
      },
    ],
  },
];

export const ALL_STAGES = ZONES.flatMap((z) => z.stages);
// 최초 클리어 동료 보상(임시 배정): ally 필드. 획득 순서는 나중에 확정한다.
export const stageById = (id) => ALL_STAGES.find((s) => s.id === id);
