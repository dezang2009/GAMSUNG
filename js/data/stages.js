// 스테이지 데이터: 영업팀 5개 층. 파티 구성원은 data/characters.js, 아이템은 data/items.js.
// 적 능력치는 이미지 시트의 숫자를 그대로 쓰지 않고 초반 밸런스에 맞게 조정한 값이다.
// (시트 원본은 data/characters.source.json)

import { CHARS, charStats } from './characters.js';
export { MAX_LEVEL, RANKS } from './characters.js';
export { ITEMS, START_ITEMS } from './items.js';

// 적 행동. kind: attack | buffSelf | debuffPlayer
// dmg는 공격 배율(없으면 피해 없음), dot은 {dmg, turns}, stun은 대상의 다음 행동 불능, aoe는 출전 전원 공격.
const A = (o) => o;

export const ZONES = [
  {
    id: 'main',
    name: '진상 퇴치 로드',
    stages: [
      {
        id: 'sales-1', floor: 1, name: '지하철 빌런', title: '공공장소의 무법자', enemyId: 'subway',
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
        id: 'sales-2', floor: 2, name: '악성 민원인', title: '끝없는 억지와 고집', enemyId: 'complainer',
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
        id: 'sales-3', floor: 3, name: '갑질 사모님', title: '안하무인의 재벌가 사모님', enemyId: 'madam',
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
        id: 'sales-4', floor: 4, name: '악덕 임대인', title: '돈밖에 모르는 건물주', enemyId: 'landlord',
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
        id: 'sales-5', floor: 5, name: '박영희 팀장', title: '냉혈한 성과주의자', enemyId: 'parkyounghee',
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
      {
        id: 'sales-6', floor: 6, name: '서민철 과장', title: '능구렁이 같은 사내 정치의 달인', enemyId: 'seominchul',
        lv: 8, hp: 700, atk: 126, def: 15, agi: 14, exp: 360, pay: 6000,
        art: 'assets/art/seominchul.jpg', sprite: 'assets/sprites/seominchul.png',
        pattern: ['basic', 0, 'basic', 1, 2, 'basic'],
        skills: [
          A({ id: 'sweet', name: '달콤한 유혹', tag: '디버프', icon: 'sparkles', desc: '출전 중인 전원에게 피해를 주고 3턴 동안 방어력을 20% 낮춥니다.', kind: 'debuffPlayer', aoe: true, dmg: 0.5, mods: [{ stat: 'def', pct: -20 }], turns: 3 }),
          A({ id: 'split', name: '이간질', tag: '스킬', icon: 'skull', desc: '피해를 주고 대상이 다음 행동을 못 하게 합니다.', kind: 'attack', dmg: 0.9, stun: true }),
          A({ id: 'smoke', name: '연막 작전', tag: '버프', icon: 'shield', desc: '3턴 동안 자신의 방어력이 35% 오릅니다.', kind: 'buffSelf', mods: [{ stat: 'def', pct: 35 }], turns: 3 }),
        ],
      },
      {
        id: 'sales-7', floor: 7, name: '악덕 건설사 소장', title: '안전 불감증의 현장의 왕', enemyId: 'foreman',
        lv: 9, hp: 830, atk: 144, def: 18, agi: 14, exp: 430, pay: 7200,
        art: 'assets/art/foreman.jpg', sprite: 'assets/sprites/foreman.png',
        pattern: ['basic', 1, 'basic', 0, 'basic', 2],
        skills: [
          A({ id: 'shoddy', name: '부실 공사 지시', tag: '디버프', icon: 'gavel', desc: '출전 중인 전원에게 피해를 주고 4턴 동안 방어력을 25% 낮추며 지속 피해를 입힙니다.', kind: 'debuffPlayer', aoe: true, dmg: 0.5, mods: [{ stat: 'def', pct: -25 }], turns: 4, dot: { dmg: 7, turns: 3 } }),
          A({ id: 'cutcost', name: '안전 비용 절감', tag: '디버프', icon: 'megaphone', desc: '피해를 주고 3턴 동안 대상의 공격력을 30% 낮춥니다.', kind: 'debuffPlayer', dmg: 0.8, mods: [{ stat: 'atk', pct: -30 }], turns: 3 }),
          A({ id: 'forced', name: '강제 노동', tag: '버프', icon: 'flame', desc: '3턴 동안 자신의 공격력이 30% 오릅니다.', kind: 'buffSelf', mods: [{ stat: 'atk', pct: 30 }], turns: 3 }),
        ],
      },
      {
        id: 'sales-8', floor: 8, name: '안진수 부장', title: '권위적이고 고지식한 구시대의 상사', enemyId: 'ahnjinsu',
        lv: 10, hp: 950, atk: 162, def: 20, agi: 15, exp: 500, pay: 8600,
        art: 'assets/art/ahnjinsu.jpg', sprite: 'assets/sprites/ahnjinsu.png',
        pattern: ['basic', 0, 'basic', 1, 2, 'basic'],
        skills: [
          A({ id: 'warn', name: '엄중 경고', tag: '스킬', icon: 'skull', desc: '강한 피해를 주고 3턴 동안 대상의 행동력을 40% 낮춥니다.', kind: 'debuffPlayer', dmg: 1.1, mods: [{ stat: 'agi', pct: -40 }], turns: 3 }),
          A({ id: 'authority', name: '권위의 압박', tag: '디버프', icon: 'gavel', desc: '출전 중인 전원에게 피해를 주고 3턴 동안 행동력을 30% 낮춥니다.', kind: 'debuffPlayer', aoe: true, dmg: 0.5, mods: [{ stat: 'agi', pct: -30 }], turns: 3 }),
          A({ id: 'watch', name: '상시 감시', tag: '버프', icon: 'shield', desc: '4턴 동안 자신의 방어력이 25% 오릅니다.', kind: 'buffSelf', mods: [{ stat: 'def', pct: 25 }], turns: 4 }),
        ],
      },
      {
        id: 'sales-9', floor: 9, name: '악덕 프랜차이즈 사장', title: '갑질과 착취의 제왕', enemyId: 'franchise',
        lv: 11, hp: 1080, atk: 180, def: 22, agi: 15, exp: 580, pay: 10000,
        art: 'assets/art/franchise.jpg', sprite: 'assets/sprites/franchise.png',
        pattern: ['basic', 1, 'basic', 0, 'basic', 2],
        skills: [
          A({ id: 'cancel', name: '일방적 계약 해지', tag: '스킬', icon: 'skull', desc: '출전 중인 전원에게 피해를 주고 대상이 다음 행동을 못 하게 합니다.', kind: 'attack', aoe: true, dmg: 0.6, stun: true }),
          A({ id: 'fee', name: '과도한 수수료 징수', tag: '디버프', icon: 'wallet', desc: '피해를 주고 3턴 동안 대상의 공격력과 방어력을 20% 낮춥니다.', kind: 'debuffPlayer', dmg: 0.8, mods: [{ stat: 'atk', pct: -20 }, { stat: 'def', pct: -20 }], turns: 3 }),
          A({ id: 'hq', name: '본사 권력 강화', tag: '버프', icon: 'shield', desc: '4턴 동안 자신의 방어력이 30% 오릅니다.', kind: 'buffSelf', mods: [{ stat: 'def', pct: 30 }], turns: 4 }),
        ],
      },
      {
        id: 'sales-10', floor: 10, name: '철거용역 대장', title: '무자비한 철거 현장의 지배자', enemyId: 'demolition',
        lv: 12, hp: 1220, atk: 198, def: 25, agi: 16, exp: 670, pay: 11500,
        art: 'assets/art/demolition.jpg', sprite: 'assets/sprites/demolition.png',
        pattern: ['basic', 0, 'basic', 2, 1, 'basic'],
        skills: [
          A({ id: 'demolish', name: '강제 철거', tag: '스킬', icon: 'gavel', desc: '강한 피해를 주고 4턴 동안 대상의 방어력을 35% 낮추며 지속 피해를 입힙니다.', kind: 'debuffPlayer', dmg: 1.1, mods: [{ stat: 'def', pct: -35 }], turns: 4, dot: { dmg: 8, turns: 3 } }),
          A({ id: 'roar', name: '위협적인 고함', tag: '디버프', icon: 'megaphone', desc: '출전 중인 전원에게 피해를 주고 3턴 동안 공격력을 20% 낮춥니다.', kind: 'debuffPlayer', aoe: true, dmg: 0.5, mods: [{ stat: 'atk', pct: -20 }], turns: 3 }),
          A({ id: 'violence', name: '폭력 행사', tag: '버프', icon: 'flame', desc: '3턴 동안 자신의 공격력이 35% 오릅니다.', kind: 'buffSelf', mods: [{ stat: 'atk', pct: 35 }], turns: 3 }),
        ],
      },
      {
        id: 'sales-11', floor: 11, name: '김철수 부장', title: '악덕 회사 부장', enemyId: 'kimcheolsu',
        lv: 13, hp: 1360, atk: 216, def: 27, agi: 16, exp: 760, pay: 13000,
        art: 'assets/art/kimcheolsu.jpg', sprite: 'assets/sprites/kimcheolsu.png',
        pattern: ['basic', 1, 'basic', 0, 2, 'basic'],
        skills: [
          A({ id: 'nag', name: '갈구기', tag: '일반', icon: 'frown', desc: '정신적 피해를 줍니다.', kind: 'attack', dmg: 1.3 }),
          A({ id: 'paper', name: '서류 던지기', tag: '디버프', icon: 'file-text', desc: '피해를 주고 3턴 동안 대상의 공격력을 20% 낮춥니다.', kind: 'debuffPlayer', dmg: 0.8, mods: [{ stat: 'atk', pct: -20 }], turns: 3 }),
          A({ id: 'weekend', name: '주말 특근 지시', tag: '스킬', icon: 'skull', desc: '피해를 주고 3턴 동안 대상의 행동력을 40% 낮추며 지속 피해를 줍니다.', kind: 'debuffPlayer', dmg: 0.9, mods: [{ stat: 'agi', pct: -40 }], turns: 3, dot: { dmg: 9, turns: 3 } }),
        ],
      },
      {
        id: 'sales-12', floor: 12, name: '악덕 의료재단 이사장', title: '생명을 담보로 돈을 버는 자', enemyId: 'hospital',
        lv: 14, hp: 1520, atk: 236, def: 30, agi: 17, exp: 860, pay: 15000,
        boss: true,
        art: 'assets/art/hospital.jpg', sprite: 'assets/sprites/hospital.png',
        pattern: ['basic', 0, 'basic', 1, 2, 'basic'],
        skills: [
          A({ id: 'bill', name: '진료비 인상', tag: '디버프', icon: 'wallet', desc: '출전 중인 전원에게 피해를 주고 4턴 동안 공격력을 15% 낮춥니다.', kind: 'debuffPlayer', aoe: true, dmg: 0.6, mods: [{ stat: 'atk', pct: -15 }], turns: 4 }),
          A({ id: 'overtreat', name: '과잉 진료 강요', tag: '디버프', icon: 'megaphone', desc: '강한 피해를 주고 3턴 동안 대상의 공격력과 행동력을 30% 낮춥니다.', kind: 'debuffPlayer', dmg: 1.1, mods: [{ stat: 'atk', pct: -30 }, { stat: 'agi', pct: -30 }], turns: 3 }),
          A({ id: 'maximize', name: '재단 수익 극대화', tag: '버프', icon: 'shield', desc: '4턴 동안 자신의 방어력이 40% 오릅니다.', kind: 'buffSelf', mods: [{ stat: 'def', pct: 40 }], turns: 4 }),
        ],
      },
      {
        id: 'sales-13', floor: 13, name: '이지은 사원', title: '소문의 중심', enemyId: 'leejieun',
        lv: 15, hp: 1680, atk: 256, def: 32, agi: 17, exp: 950, pay: 17000,
        art: 'assets/art/leejieun.jpg', sprite: 'assets/sprites/leejieun.png',
        pattern: ['basic', 0, 'basic', 1, 2, 'basic'],
        skills: [
          A({ id: 'secret', name: '비밀 폭로', tag: '일반', icon: 'megaphone', desc: '사소한 사생활을 폭로해 피해를 주고 3턴 동안 대상의 집중력(공격력)을 15% 낮춥니다.', kind: 'debuffPlayer', dmg: 0.8, mods: [{ stat: 'atk', pct: -15 }], turns: 3 }),
          A({ id: 'fakerumor', name: '거짓 소문', tag: '디버프', icon: 'frown', desc: '출전 중인 전원에게 피해를 주고 3턴 동안 협동력(행동력)을 20% 낮춥니다.', kind: 'debuffPlayer', aoe: true, dmg: 0.4, mods: [{ stat: 'agi', pct: -20 }], turns: 3 }),
          A({ id: 'split2', name: '이간질', tag: '스킬', icon: 'skull', desc: '갈등을 유발해 피해를 주고 4턴 동안 대상의 방어력을 20% 낮춥니다.', kind: 'debuffPlayer', dmg: 0.9, mods: [{ stat: 'def', pct: -20 }], turns: 4 }),
        ],
      },
      {
        id: 'sales-14', floor: 14, name: '강순자', title: '안하무인 맘', enemyId: 'kangsunja',
        lv: 16, hp: 1850, atk: 276, def: 35, agi: 18, exp: 1050, pay: 19000,
        art: 'assets/art/kangsunja.jpg', sprite: 'assets/sprites/kangsunja.png',
        pattern: ['basic', 1, 'basic', 0, 'basic', 2],
        skills: [
          A({ id: 'noise2', name: '민폐 소음', tag: '디버프', icon: 'megaphone', desc: '출전 중인 전원에게 피해를 주고 3턴 동안 방어력을 15% 낮춥니다.', kind: 'debuffPlayer', aoe: true, dmg: 0.4, mods: [{ stat: 'def', pct: -15 }], turns: 3 }),
          A({ id: 'seat2', name: '자리 독차지', tag: '버프', icon: 'shield', desc: '3턴 동안 자신의 방어력이 25% 오릅니다.', kind: 'buffSelf', mods: [{ stat: 'def', pct: 25 }], turns: 3 }),
          A({ id: 'reflect', name: '방어 반사', tag: '스킬', icon: 'gavel', desc: '"애가 어려서 그렇다"며 피해를 주고 3턴 동안 대상의 행동력을 25% 낮춥니다.', kind: 'debuffPlayer', dmg: 1.0, mods: [{ stat: 'agi', pct: -25 }], turns: 3 }),
        ],
      },
      {
        id: 'sales-15', floor: 15, name: '정민수 사원', title: '아부의 화신', enemyId: 'jeongminsu',
        lv: 17, hp: 2030, atk: 296, def: 38, agi: 18, exp: 1160, pay: 21500,
        art: 'assets/art/jeongminsu.jpg', sprite: 'assets/sprites/jeongminsu.png',
        pattern: ['basic', 0, 'basic', 2, 1, 'basic'],
        skills: [
          A({ id: 'flatter', name: '극딜 아부', tag: '버프', icon: 'sparkles', desc: '3턴 동안 자신의 방어력이 35% 오릅니다.', kind: 'buffSelf', mods: [{ stat: 'def', pct: 35 }], turns: 3 }),
          A({ id: 'trip', name: '발목 잡기', tag: '디버프', icon: 'frown', desc: '피해를 주고 3턴 동안 대상의 행동력을 30% 낮춥니다.', kind: 'debuffPlayer', dmg: 0.9, mods: [{ stat: 'agi', pct: -30 }], turns: 3 }),
          A({ id: 'nunchi100', name: '눈치 100단', tag: '스킬', icon: 'shield', desc: '불리한 책임에서 빠져나가며 3턴 동안 자신의 방어력이 20%, 행동력이 30% 오릅니다.', kind: 'buffSelf', mods: [{ stat: 'def', pct: 20 }, { stat: 'agi', pct: 30 }], turns: 3 }),
        ],
      },
      {
        id: 'sales-16', floor: 16, name: '스몸비 최 씨', title: '보행로의 무법 좀비', enemyId: 'smombie',
        lv: 18, hp: 2220, atk: 316, def: 41, agi: 19, exp: 1270, pay: 24000,
        art: 'assets/art/smombie.jpg', sprite: 'assets/sprites/smombie.png',
        pattern: ['basic', 0, 'basic', 1, 2, 'basic'],
        skills: [
          A({ id: 'smombiewalk', name: '스몸비 보행', tag: '일반', icon: 'megaphone', desc: '출전 중인 전원에게 피해를 주고 3턴 동안 행동력을 20% 낮춥니다.', kind: 'debuffPlayer', aoe: true, dmg: 0.4, mods: [{ stat: 'agi', pct: -20 }], turns: 3 }),
          A({ id: 'shoulder', name: '어깨빵', tag: '물리', icon: 'flame', desc: '앞을 보지 않고 부딪쳐 강한 피해를 줍니다.', kind: 'attack', dmg: 1.4 }),
          A({ id: 'blame', name: '적반하장 소리치기', tag: '디버프', icon: 'frown', desc: '피해를 주고 3턴 동안 대상의 공격력을 25% 낮춥니다.', kind: 'debuffPlayer', dmg: 0.8, mods: [{ stat: 'atk', pct: -25 }], turns: 3 }),
        ],
      },
      {
        id: 'sales-17', floor: 17, name: '김민준 대리', title: '회장님 조카', enemyId: 'kimminjun',
        lv: 19, hp: 2420, atk: 336, def: 44, agi: 19, exp: 1390, pay: 27000,
        art: 'assets/art/kimminjun.jpg', sprite: 'assets/sprites/kimminjun.png',
        pattern: ['basic', 0, 'basic', 1, 'basic', 2],
        skills: [
          A({ id: 'infdef', name: '무한 방어', tag: '일반', icon: 'shield', desc: '"난 모른다"며 4턴 동안 자신의 방어력이 40% 오릅니다.', kind: 'buffSelf', mods: [{ stat: 'def', pct: 40 }], turns: 4 }),
          A({ id: 'dumpwork', name: '업무 떠넘기기', tag: '디버프', icon: 'file-text', desc: '피해를 주고 3턴 동안 행동력을 40% 낮추며 피로(지속 피해)를 쌓습니다.', kind: 'debuffPlayer', dmg: 0.7, mods: [{ stat: 'agi', pct: -40 }], turns: 3, dot: { dmg: 12, turns: 3 } }),
          A({ id: 'backing', name: '빽의 위력', tag: '버프', icon: 'gavel', desc: '삼촌(회장님)을 언급해 출전 중인 전원에게 피해를 주고 3턴 동안 공격력을 20% 낮춥니다.', kind: 'debuffPlayer', aoe: true, dmg: 0.5, mods: [{ stat: 'atk', pct: -20 }], turns: 3 }),
        ],
      },
      {
        id: 'sales-18', floor: 18, name: '한상진', title: '갑질 VIP', enemyId: 'hansangjin',
        lv: 20, hp: 2630, atk: 356, def: 47, agi: 20, exp: 1510, pay: 30000,
        art: 'assets/art/hansangjin.jpg', sprite: 'assets/sprites/hansangjin.png',
        pattern: ['basic', 1, 'basic', 0, 2, 'basic'],
        skills: [
          A({ id: 'callmgr', name: '책임자 호출', tag: '일반', icon: 'megaphone', desc: '출전 중인 전원에게 피해를 주고 3턴 동안 공격력을 10% 낮춥니다.', kind: 'debuffPlayer', aoe: true, dmg: 0.5, mods: [{ stat: 'atk', pct: -10 }], turns: 3 }),
          A({ id: 'unreasonable', name: '억지 컴플레인', tag: '디버프', icon: 'gavel', desc: '피해를 주고 3턴 동안 대상의 방어력과 사기(공격력)를 20% 낮춥니다.', kind: 'debuffPlayer', dmg: 0.9, mods: [{ stat: 'def', pct: -20 }, { stat: 'atk', pct: -20 }], turns: 3 }),
          A({ id: 'kingguest', name: '고객은 왕', tag: '버프', icon: 'flame', desc: '3턴 동안 자신의 공격력이 35% 오릅니다.', kind: 'buffSelf', mods: [{ stat: 'atk', pct: 35 }], turns: 3 }),
        ],
      },
      {
        id: 'sales-19', floor: 19, name: '박서윤 팀장', title: '교묘한 지배자', enemyId: 'parkseoyun',
        lv: 21, hp: 2850, atk: 376, def: 50, agi: 21, exp: 1640, pay: 33500,
        art: 'assets/art/parkseoyun.jpg', sprite: 'assets/sprites/parkseoyun.png',
        pattern: ['basic', 0, 'basic', 1, 2, 'basic'],
        skills: [
          A({ id: 'gaslight', name: '가스라이팅 화법', tag: '디버프', icon: 'sparkles', desc: '자존감을 깎아 피해를 주고 4턴 동안 대상의 공격력을 25% 낮춥니다.', kind: 'debuffPlayer', dmg: 1.0, mods: [{ stat: 'atk', pct: -25 }], turns: 4 }),
          A({ id: 'shift', name: '무한 책임 전가', tag: '일반', icon: 'file-text', desc: '출전 중인 전원에게 피해를 주고 3턴 동안 공격력을 15% 낮춥니다.', kind: 'debuffPlayer', aoe: true, dmg: 0.6, mods: [{ stat: 'atk', pct: -15 }], turns: 3 }),
          A({ id: 'erode', name: '자아 잠식', tag: '지속', icon: 'skull', desc: '피해를 주고 4턴 동안 매 턴 정신력을 갉아먹는 지속 피해를 줍니다.', kind: 'attack', dmg: 0.6, dot: { dmg: 20, turns: 4 } }),
        ],
      },
      {
        id: 'sales-20', floor: 20, name: '오동현 실장', title: '전세 사기꾼', enemyId: 'ohdonghyun',
        lv: 22, hp: 3100, atk: 400, def: 54, agi: 22, exp: 1780, pay: 37000,
        art: 'assets/art/ohdonghyun.jpg', sprite: 'assets/sprites/ohdonghyun.png',
        pattern: ['basic', 0, 'basic', 1, 2, 'basic'],
        skills: [
          A({ id: 'fakelisting', name: '허위 매물 미끼', tag: '일반', icon: 'file-text', desc: '판단력을 흐려 피해를 주고 3턴 동안 대상의 행동력을 30% 낮춥니다.', kind: 'debuffPlayer', dmg: 1.0, mods: [{ stat: 'agi', pct: -30 }], turns: 3 }),
          A({ id: 'flip', name: '말 바꾸기', tag: '디버프', icon: 'megaphone', desc: '출전 중인 전원에게 피해를 주고 3턴 동안 방어력을 20% 낮춥니다.', kind: 'debuffPlayer', aoe: true, dmg: 0.5, mods: [{ stat: 'def', pct: -20 }], turns: 3 }),
          A({ id: 'vanish', name: '잠적 준비', tag: '스킬', icon: 'shield', desc: '4턴 동안 자신의 행동력이 50%, 방어력이 20% 오릅니다.', kind: 'buffSelf', mods: [{ stat: 'agi', pct: 50 }, { stat: 'def', pct: 20 }], turns: 4 }),
        ],
      },
      {
        id: 'sales-21', floor: 21, name: '고봉팔 사장', title: '보증금 사냥꾼', enemyId: 'gobongpal',
        lv: 23, hp: 3350, atk: 424, def: 57, agi: 23, exp: 1930, pay: 41000,
        art: 'assets/art/gobongpal.jpg', sprite: 'assets/sprites/gobongpal.png',
        pattern: ['basic', 0, 'basic', 1, 2, 'basic'],
        skills: [
          A({ id: 'bait', name: '허위 매물 미끼', tag: '디버프', icon: 'file-text', desc: '존재하지 않는 매물로 유인해 피해를 주고 3턴 동안 대상의 행동력을 30% 낮춥니다.', kind: 'debuffPlayer', dmg: 0.9, mods: [{ stat: 'agi', pct: -30 }], turns: 3 }),
          A({ id: 'emptylease', name: '깡통 전세 계약', tag: '디버프', icon: 'gavel', desc: '위험한 계약을 체결해 피해를 주고 4턴 동안 방어력을 25% 낮추며 재산 포인트를 지속적으로 깎습니다.', kind: 'debuffPlayer', dmg: 0.8, mods: [{ stat: 'def', pct: -25 }], turns: 4, dot: { dmg: 20, turns: 3 } }),
          A({ id: 'runaway', name: '먹튀 잠적', tag: '회피', icon: 'shield', desc: '계약금을 챙긴 뒤 자취를 감춰 3턴 동안 자신의 행동력이 60%, 방어력이 20% 오릅니다.', kind: 'buffSelf', mods: [{ stat: 'agi', pct: 60 }, { stat: 'def', pct: 20 }], turns: 3 }),
        ],
      },
      {
        id: 'sales-22', floor: 22, name: '박동식 교수', title: '학연 지상주의자', enemyId: 'parkdongsik',
        lv: 24, hp: 3620, atk: 448, def: 60, agi: 23, exp: 2090, pay: 45000,
        art: 'assets/art/parkdongsik.jpg', sprite: 'assets/sprites/parkdongsik.png',
        pattern: ['basic', 1, 'basic', 0, 2, 'basic'],
        skills: [
          A({ id: 'filter', name: '학맥 필터링', tag: '디버프', icon: 'skull', desc: '출신 학교를 따져 피해를 주고 3턴 동안 대상의 행동력을 45% 낮춥니다.', kind: 'debuffPlayer', dmg: 1.0, mods: [{ stat: 'agi', pct: -45 }], turns: 3 }),
          A({ id: 'paperhijack', name: '논문 가로채기', tag: '반사', icon: 'file-text', desc: '연구 성과를 가로채 피해를 주고 3턴 동안 대상의 공격력을 25% 낮춥니다.', kind: 'debuffPlayer', dmg: 1.1, mods: [{ stat: 'atk', pct: -25 }], turns: 3 }),
          A({ id: 'authority2', name: '절대적인 권위', tag: '패시브', icon: 'gavel', desc: '출전 중인 전원에게 피해를 주고 3턴 동안 공격력을 15%, 방어력을 20% 낮춥니다.', kind: 'debuffPlayer', aoe: true, dmg: 0.5, mods: [{ stat: 'atk', pct: -15 }, { stat: 'def', pct: -20 }], turns: 3 }),
        ],
      },
      {
        id: 'sales-23', floor: 23, name: '마봉춘 사장', title: '열정페이 강요자', enemyId: 'mabongchun',
        lv: 25, hp: 3900, atk: 472, def: 64, agi: 24, exp: 2260, pay: 49500,
        art: 'assets/art/mabongchun.jpg', sprite: 'assets/sprites/mabongchun.png',
        pattern: ['basic', 0, 'basic', 1, 2, 'basic'],
        skills: [
          A({ id: 'passion', name: '열정 강요', tag: '디버프', icon: 'flame', desc: '출전 중인 전원에게 피해를 주고 4턴 동안 행동력을 35% 낮추며 체력을 지속적으로 깎습니다.', kind: 'debuffPlayer', aoe: true, dmg: 0.5, mods: [{ stat: 'agi', pct: -35 }], turns: 4, dot: { dmg: 12, turns: 3 } }),
          A({ id: 'slavecontract', name: '노예 계약', tag: '지속', icon: 'file-text', desc: '부당한 계약으로 피해를 주고 4턴 동안 방어력을 30% 낮추며 매 턴 추가 피해를 입힙니다.', kind: 'debuffPlayer', dmg: 0.8, mods: [{ stat: 'def', pct: -30 }], turns: 4, dot: { dmg: 22, turns: 4 } }),
          A({ id: 'unfair', name: '부당 해고', tag: '디버프', icon: 'megaphone', desc: '출전 중인 전원에게 피해를 주고 3턴 동안 공격력을 25% 낮춥니다.', kind: 'debuffPlayer', aoe: true, dmg: 0.6, mods: [{ stat: 'atk', pct: -25 }], turns: 3 }),
        ],
      },
      {
        id: 'sales-24', floor: 24, name: '최만식 원장', title: '의료계의 제왕', enemyId: 'choimansik',
        lv: 26, hp: 4200, atk: 500, def: 68, agi: 25, exp: 2440, pay: 55000,
        boss: true,
        art: 'assets/art/choimansik.jpg', sprite: 'assets/sprites/choimansik.png',
        pattern: ['basic', 0, 'basic', 1, 2, 'basic'],
        skills: [
          A({ id: 'obey', name: '절대 복종 강요', tag: '디버프', icon: 'skull', desc: '권위로 강한 피해를 주고 대상이 다음 행동을 못 하게 합니다.', kind: 'attack', dmg: 1.2, stun: true }),
          A({ id: 'unfairhr', name: '부당 인사 명령', tag: '디버프', icon: 'gavel', desc: '출전 중인 전원에게 피해를 주고 4턴 동안 공격력과 방어력을 20% 낮춥니다.', kind: 'debuffPlayer', aoe: true, dmg: 0.6, mods: [{ stat: 'atk', pct: -20 }, { stat: 'def', pct: -20 }], turns: 4 }),
          A({ id: 'medabuse', name: '의료 갑질', tag: '지속', icon: 'flame', desc: '피해를 주고 5턴 동안 매 턴 정신력을 갉아먹는 지속 피해를 줍니다.', kind: 'attack', dmg: 0.8, dot: { dmg: 26, turns: 5 } }),
        ],
      },
    ],
  },
];

// ---- 추가 빌런 5명: 난이도 순서에 맞는 자리에 끼워 넣는다 (id는 새로 부여, 층 번호는 순서대로 다시 매김) ----
const mk = (id, name, title, st, pattern, skills) => ({
  id: `v-${id}`, name, title, enemyId: id, ...st, art: `assets/art/${id}.jpg`, sprite: `assets/sprites/${id}.png`, pattern, skills,
});
const INSERT_AFTER = {
  'sales-2': [
    mk('kimnongddaeng', '김농땡 대리', '영업지원팀의 월급루팡', { lv: 4, hp: 260, atk: 30, def: 8, agi: 9, exp: 260, pay: 1500 }, ['basic', 0, 'basic', 1, 'basic', 2], [
      A({ id: 'ghost', name: '유령 모드', tag: '일반', icon: 'shield', desc: '바쁜 척하며 시선을 차단해 2턴 동안 자신의 방어력이 60% 오릅니다.', kind: 'buffSelf', mods: [{ stat: 'def', pct: 60 }], turns: 2 }),
      A({ id: 'tossmaster', name: '토스마스터', tag: '스킬', icon: 'file-text', desc: '자신의 업무를 넘겨 피해를 주고 3턴 동안 대상의 공격력을 25% 낮춥니다.', kind: 'debuffPlayer', dmg: 0.6, mods: [{ stat: 'atk', pct: -25 }], turns: 3 }),
      A({ id: 'clockcheck', name: '시계 확인', tag: '버프', icon: 'flame', desc: '퇴근 시간이 다가올수록 3턴 동안 자신의 행동력이 80% 오릅니다.', kind: 'buffSelf', mods: [{ stat: 'agi', pct: 80 }], turns: 3 }),
    ]),
    mk('yoonjiho', '윤지호 선임', '개발팀의 업무 회피 장인', { lv: 5, hp: 310, atk: 40, def: 14, agi: 10, exp: 320, pay: 2000 }, ['basic', 1, 'basic', 0, 'basic', 2], [
      A({ id: 'scopewall', name: '업무 범위 칼차단', tag: '일반', icon: 'shield', desc: '"그건 제 업무 범위가 아닌데요?" 3턴 동안 자신의 방어력이 50% 오릅니다.', kind: 'buffSelf', mods: [{ stat: 'def', pct: 50 }], turns: 3 }),
      A({ id: 'readignore', name: '읽씹 방패', tag: '스킬', icon: 'megaphone', desc: '급박한 요청을 읽고 무시해 피해를 주고 3턴 동안 대상의 행동력을 30% 낮춥니다.', kind: 'debuffPlayer', dmg: 0.8, mods: [{ stat: 'agi', pct: -30 }], turns: 3 }),
      A({ id: 'myway', name: '마이웨이', tag: '버프', icon: 'sparkles', desc: '주변 눈치를 보지 않고 3턴 동안 자신의 방어력과 행동력이 30% 오릅니다.', kind: 'buffSelf', mods: [{ stat: 'def', pct: 30 }, { stat: 'agi', pct: 30 }], turns: 3 }),
    ]),
  ],
  'sales-6': [
    mk('seodohyun', '서도현 과장', '기획팀의 성과 강탈자', { lv: 8, hp: 760, atk: 135, def: 17, agi: 14, exp: 680, pay: 6600 }, ['basic', 0, 'basic', 1, 2, 'basic'], [
      A({ id: 'stealcredit', name: '공로 가로채기', tag: '일반', icon: 'file-text', desc: '팀원의 성과를 자신의 것으로 둔갑시켜 피해를 주고 3턴 동안 대상의 공격력을 30% 낮춥니다.', kind: 'debuffPlayer', dmg: 0.9, mods: [{ stat: 'atk', pct: -30 }], turns: 3 }),
      A({ id: 'upperappeal', name: '윗선 어필', tag: '스킬', icon: 'sparkles', desc: '상사에게 성과를 포장해 3턴 동안 자신의 방어력이 35% 오릅니다.', kind: 'buffSelf', mods: [{ stat: 'def', pct: 35 }], turns: 3 }),
      A({ id: 'dodgeblame', name: '책임 회피', tag: '버프', icon: 'gavel', desc: '책임을 재빠르게 넘겨 피해를 주고 3턴 동안 대상의 방어력을 25% 낮춥니다.', kind: 'debuffPlayer', dmg: 0.8, mods: [{ stat: 'def', pct: -25 }], turns: 3 }),
    ]),
  ],
  'sales-8': [
    mk('choimansikcha', '최만식 차장', '영업1팀의 잔소리 폭격기', { lv: 10, hp: 1010, atk: 172, def: 21, agi: 15, exp: 800, pay: 9300 }, ['basic', 1, 'basic', 0, 2, 'basic'], [
      A({ id: 'latte', name: '라떼 시전', tag: '일반', icon: 'megaphone', desc: '"나 때는 말이야"로 정신적 피해를 주고 3턴 동안 대상의 공격력을 10% 낮춥니다.', kind: 'debuffPlayer', dmg: 1.0, mods: [{ stat: 'atk', pct: -10 }], turns: 3 }),
      A({ id: 'forcedparty', name: '강제 회식', tag: '스킬', icon: 'flame', desc: '출전 중인 전원에게 피해를 주고 3턴 동안 행동력을 20% 낮춥니다.', kind: 'debuffPlayer', aoe: true, dmg: 0.6, mods: [{ stat: 'agi', pct: -20 }], turns: 3 }),
      A({ id: 'mentalhit', name: '멘탈 공격', tag: '버프', icon: 'skull', desc: '3턴 동안 자신의 행동력이 30% 오릅니다.', kind: 'buffSelf', mods: [{ stat: 'agi', pct: 30 }], turns: 3 }),
    ]),
  ],
  'sales-9': [
    mk('hansangwoo', '한상우 수석', '전략기획팀의 회의 빌런', { lv: 12, hp: 1150, atk: 188, def: 23, agi: 16, exp: 880, pay: 10800 }, ['basic', 0, 'basic', 1, 2, 'basic'], [
      A({ id: 'endlessmeeting', name: '끝없는 토의', tag: '일반', icon: 'megaphone', desc: '출전 중인 전원에게 피해를 주고 3턴 동안 공격력을 15% 낮춥니다.', kind: 'debuffPlayer', aoe: true, dmg: 0.5, mods: [{ stat: 'atk', pct: -15 }], turns: 3 }),
      A({ id: 'extraagenda', name: '추가 안건 투척', tag: '스킬', icon: 'file-text', desc: '회의 직전 새 안건을 던져 피해를 주고 4턴 동안 대상의 행동력을 35% 낮춥니다.', kind: 'debuffPlayer', dmg: 0.9, mods: [{ stat: 'agi', pct: -35 }], turns: 4 }),
      A({ id: 'lateleave', name: '퇴근 시간 연장', tag: '버프', icon: 'gavel', desc: '출전 중인 전원에게 피해를 주고 3턴 동안 행동력을 30% 낮춥니다.', kind: 'debuffPlayer', aoe: true, dmg: 0.5, mods: [{ stat: 'agi', pct: -30 }], turns: 3 }),
    ]),
  ],
};
{
  const list = ZONES[0].stages;
  for (const [afterId, ins] of Object.entries(INSERT_AFTER)) list.splice(list.findIndex((x) => x.id === afterId) + 1, 0, ...ins);
  // 층 번호는 순서대로 다시 매기고, 초반 성장 곡선에 맞춰 경험치를 다듬는다.
  const EARLY_EXP = [50, 120, 170, 210, 260, 320, 420]; // 1~7층: 클리어 한 번에 대략 1레벨씩 오르도록
  list.forEach((st, i) => {
    st.floor = i + 1;
    if (i < EARLY_EXP.length) st.exp = EARLY_EXP[i];
    else st.exp = Math.max(st.exp, list[i - 1].exp + 30);
  });
}

export const ZONE_NAME = ZONES[0].name;
export const ALL_STAGES = ZONES.flatMap((z) => z.stages);

// ---- 이벤트 스테이지 ----
// 기존 몬스터(그림·스킬)를 재활용해 능력치만 올린 판이다. 일반 스테이지보다 어렵게 잡는다.
// event: 'growth'(강화축제) | 'support'(지원축제) | 'year'(캐릭터별 연말결산, mode: normal|hard)
const base = (id) => ALL_STAGES.find((s) => s.id === id);
function scaled(src, o) {
  const k = o.k;
  return {
    ...src, id: o.id, event: o.event, mode: o.mode, charId: o.charId, name: o.name, title: o.title,
    ally: undefined, exam: undefined, boss: undefined, floor: undefined,
    lv: src.lv + (o.lv ?? 0), hp: Math.round(src.hp * k.hp), atk: Math.round(src.atk * k.atk), def: Math.round(src.def * k.def), agi: src.agi + (o.agi ?? 0),
    exp: Math.round(src.exp * (o.exp ?? 1)), pay: Math.round(src.pay * (o.pay ?? 1)),
  };
}
// ---- 헤드헌터: 동료 영입 ----
// 캐릭터마다 10개 스테이지. 1~9는 강화/지원 아이템을 주고, 10번째를 처음 깨면 그 캐릭터가 합류한다.
// 영입 순서가 뒤일수록(k) 훨씬 어렵다. 난이도는 메인 스테이지 능력치를 소수 층수(F)로 보간해서 뽑는다.
export const HH_ORDER = ['parkminsu', 'leedohyun', 'choisujin', 'kangjunho', 'hannari', 'ohminseok', 'jeongdaeun'];
export const HH_COUNT = 10;
function curve(F, key) {
  const i = Math.max(0, Math.min(ALL_STAGES.length - 2, Math.floor(F) - 1));
  const t = Math.min(1, Math.max(0, F - 1 - i));
  return ALL_STAGES[i][key] + (ALL_STAGES[i + 1][key] - ALL_STAGES[i][key]) * t;
}
function hhStage(charId, k, n) {
  const F = 1 + k * 1.2 + (n - 1) * 0.3;
  const src = ALL_STAGES[(n - 1 + k * 2) % ALL_STAGES.length];
  const last = n === HH_COUNT;
  const m = last ? { hp: 1.25, atk: 1.12 } : { hp: 1, atk: 1 };
  return {
    ...src, id: `ev-hh-${charId}-${n}`, event: 'hh', charId, n, final: last, boss: last || undefined, exam: undefined, floor: undefined,
    title: `헤드헌터 · ${CHARS[charId].name} 영입 ${n}/${HH_COUNT}`,
    lv: Math.round(curve(F, 'lv')), hp: Math.round(curve(F, 'hp') * m.hp), atk: Math.round(curve(F, 'atk') * m.atk),
    def: Math.round(curve(F, 'def')), agi: Math.round(curve(F, 'agi')),
    exp: Math.round(curve(F, 'exp') * 0.9), pay: Math.round(curve(F, 'pay') * 0.9),
  };
}
export const HH_STAGES = HH_ORDER.flatMap((id, k) => Array.from({ length: HH_COUNT }, (_, i) => hhStage(id, k, i + 1)));
export const hhStagesOf = (charId) => HH_STAGES.filter((s) => s.charId === charId);

// 연말결산: 적은 진급시키려는 캐릭터 본인. NORMAL = 일반형 만렙(Lv.50), HARD = 승진형 만렙(Lv.70).
// 기존 몬스터의 스킬 패턴을 재활용하고, 능력치는 캐릭터 성장식에서 가져와 체력만 배율로 올린다.
export const YEAR_ENEMY = { normal: { tier: 0, lv: 50 }, hard: { tier: 1, lv: 70 } };
const YEAR_HP_MULT = { normal: 3, hard: 4 };
function yearStage(c, mode) {
  const { tier, lv } = YEAR_ENEMY[mode];
  const st = charStats(c.id, lv, 'staff', tier);
  const hard = mode === 'hard';
  const src = base(hard ? 'sales-4' : 'sales-2');
  return {
    ...src, id: `ev-year-${c.id}-${mode}`, event: 'year', mode, charId: c.id, enemyId: c.id,
    name: `${c.name}의 연말결산`, title: hard ? `HARD · 승진형 Lv.${lv}` : `NORMAL · 일반형 Lv.${lv}`,
    ally: undefined, exam: undefined, boss: undefined, floor: undefined,
    lv, hp: Math.round(st.hp * YEAR_HP_MULT[mode]), atk: st.atk, def: st.def, agi: st.agi,
    exp: hard ? 800 : 500, pay: hard ? 6000 : 3000, art: c.art, sprite: c.sprite,
  };
}
export const EVENT_STAGES = [
  scaled(base('sales-3'), { id: 'ev-growth', event: 'growth', name: '강화축제', title: '봉투가 쏟아지는 사내 축제', k: { hp: 1.5, atk: 1.3, def: 1.25 }, lv: 2, agi: 2, exp: 1.3, pay: 1.4 }),
  scaled(base('sales-4'), { id: 'ev-support', event: 'support', name: '지원축제', title: '복지 물품이 쏟아지는 사내 축제', k: { hp: 1.5, atk: 1.3, def: 1.25 }, lv: 2, agi: 2, exp: 1.3, pay: 1.4 }),
  ...Object.values(CHARS).flatMap((c) => [yearStage(c, 'normal'), yearStage(c, 'hard')]),
  ...HH_STAGES,
];
// 밸런스: 메인 스테이지 6층부터는 동료가 모인 뒤의 파티 기준으로 체력·공격을 한 번 더 올린다.
// (헤드헌터·연말결산 능력치는 위에서 이미 원본 값으로 계산해 두었으므로 영향받지 않는다)
for (const st of ALL_STAGES) if (st.floor >= 6) { st.hp = Math.round(st.hp * 1.3); st.atk = Math.round(st.atk * 1.25); }

export const EVENT_UNLOCK_STAGE = 'sales-1'; // 이 스테이지를 깨면 이벤트가 열린다
export const stageById = (id) => ALL_STAGES.find((s) => s.id === id) ?? EVENT_STAGES.find((s) => s.id === id);
