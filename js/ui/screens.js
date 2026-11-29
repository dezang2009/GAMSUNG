// 화면별 HTML을 문자열로 만든다. 이벤트는 main.js에서 data-act로 위임 처리한다.
import { icon, stars } from './icons.js';
import { HERO, ITEMS, ZONES, stageById } from '../data/stages.js';
import { heroView, expForNext, stageStatus, currentStage, stagePower, isStageUnlocked } from '../game/progress.js';

const num = (n) => Number(n).toLocaleString('ko-KR');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const NAV = [
  { id: 'home', label: '홈', icon: 'house' },
  { id: 'stage', label: '스테이지', icon: 'building-2' },
  { id: 'character', label: '캐릭터', icon: 'user-round' },
  { id: 'bag', label: '가방', icon: 'backpack' },
  { id: 'company', label: '회사', icon: 'messages-square' },
];

export function navHtml(active) {
  return `<nav class="nav" aria-label="메인 메뉴">${NAV.map((n) =>
    `<button class="nv${n.id === active ? ' on' : ''}" data-act="nav" data-to="${n.id}" ${n.id === active ? 'aria-current="page"' : ''}>${icon(n.icon)}${n.label}</button>`).join('')}</nav>`;
}

const statRow = (ic, label, value) => `<div class="sv">${icon(ic)}<span>${label}</span><b>${value}</b></div>`;

function skillCards(skills, who) {
  return `<div class="sks">${skills.map((s, i) => `
    <button class="sk" data-act="skill-info" data-who="${who}" data-i="${i}" aria-label="${esc(s.name)} 설명 보기">
      <div class="ic">${icon(s.icon)}</div><div><b>${esc(s.name)}</b><small>${esc(s.tag)}</small></div>
    </button>`).join('')}</div>`;
}

export function homeScreen(ctx) {
  const { state } = ctx;
  const hero = heroView(state);
  const stage = currentStage(state);
  const need = expForNext(state.level);
  return `<section class="screen">
    <div class="home-hero">
      <img class="cover" src="${stage.art}" alt="${esc(stage.name)}" style="object-position:50% 14%">
      <div class="fade"></div>
      <div class="topbar">
        <img class="avatar" src="assets/art/kimjihun_face.jpg" alt="${hero.name}">
        <div class="shadow-t" style="flex:1;min-width:0;display:flex;flex-direction:column"><b style="font-size:14px">${hero.name}</b><span style="font-size:11px;opacity:.85">Lv.${hero.level} · ${hero.rank.name}</span></div>
        <span class="chip">${icon('wallet')}${num(state.gold)}</span>
        <button class="iconbtn" data-act="settings" aria-label="설정">${icon('settings')}</button>
      </div>
      <div class="home-info">
        <div class="eyebrow-row"><span class="eyebrow">NEXT · 영업팀 ${stage.floor}F${stage.exam ? ' · 승진 시험' : ''}</span><span class="line"></span></div>
        <span class="h-name">${esc(stage.name)}</span>
        <div class="meta-row"><span>${esc(stage.title)}</span><span class="hl">Lv.${stage.lv} · 권장 전투력 ${stagePower(stage)}</span></div>
      </div>
    </div>
    <div class="pn status-card">
      <img class="px" src="${HERO.sprite}" alt="${hero.name} 도트 캐릭터">
      <div class="rows">
        <div class="sr">${icon('heart')}<div class="bar"><i style="width:100%;background:var(--hp)"></i></div><b>${hero.stats.hp} / ${hero.stats.hp}</b></div>
        <div class="sr">${icon('zap')}<div class="bar"><i style="width:100%;background:var(--mp)"></i></div><b>${hero.stats.mp} / ${hero.stats.mp}</b></div>
        <div class="sr">${icon('award')}<div class="bar"><i style="width:${Math.min(100, (state.exp / need) * 100)}%;background:var(--ac)"></i></div><b>${state.exp} / ${need}</b></div>
      </div>
    </div>
    <div class="cta-row"><button class="btn big" data-act="start-current">${icon('swords')}출근하기</button></div>
  </section>`;
}

export function stageScreen(ctx) {
  const { state, ui } = ctx;
  const sel = stageById(ui.selected);
  const hero = heroView(state);
  const stat = stageStatus(state, sel);
  const zone = ZONES[0];
  const rows = [...zone.stages].reverse().map((s) => {
    const st = stageStatus(state, s);
    const right = st === 'locked' ? icon('lock') : st === 'cleared' ? stars(state.cleared[s.id].stars) : '<span class="state">도전 가능</span>';
    return `<button class="row${s.id === sel.id ? ' sel' : ''}${st === 'locked' ? ' locked' : ''}" data-act="pick-stage" data-id="${s.id}" ${s.id === sel.id ? 'aria-current="true"' : ''}>
      <div class="th"><img class="px" src="${s.sprite}" alt=""></div>
      <div class="txt"><div class="nm">${s.floor}F ${esc(s.name)}${s.exam ? ' · 승진 시험' : ''}</div><div class="sb">Lv.${s.lv} · 권장 ${stagePower(s)}</div></div>
      ${right}</button>`;
  }).join('');
  return `<section class="screen">
    <div class="stage-top">
      <img class="cover" src="${sel.art}" alt="${esc(sel.name)}" style="object-position:50% 18%">
      <div class="fade"></div>
      <div class="head"><h1 class="shadow-t">스테이지</h1><button class="iconbtn" data-act="monster" data-id="${sel.id}" aria-label="${esc(sel.name)} 정보">${icon('info')}</button></div>
      <div class="foot">
        <div class="l">
          <span class="eyebrow">영업팀 · ${sel.floor}F${sel.exam ? ' · 승진 시험' : ''}</span>
          <span class="name">${esc(sel.name)}</span>
          <div class="meta-row"><span>Lv.${sel.lv}</span><span>권장 전투력 ${stagePower(sel)}</span><span>내 전투력 ${hero.power}</span></div>
        </div>
        <div class="r">
          <img class="px" src="${sel.sprite}" alt="${esc(sel.name)} 도트 캐릭터">
          <button class="btn" style="width:118px" data-act="start-stage" data-id="${sel.id}" ${stat === 'locked' ? 'disabled' : ''}>${icon(stat === 'locked' ? 'lock' : 'swords')}${stat === 'locked' ? '잠김' : '도전'}</button>
        </div>
      </div>
    </div>
    <div class="stage-bottom">
      <div class="tabs" role="tablist">
        <button class="tab on" role="tab" aria-selected="true">영업팀</button>
        <button class="tab" role="tab" data-act="zone-locked" data-zone="planning">${state.unlocked.planning ? '' : icon('lock')}기획팀</button>
        <button class="tab" role="tab" data-act="zone-locked" data-zone="exec">${icon('lock')}임원층</button>
      </div>
      <div class="stage-list scroll-y" id="stage-list">${rows}</div>
    </div>
  </section>`;
}

export function characterScreen(ctx) {
  const { state } = ctx;
  const hero = heroView(state);
  const need = expForNext(state.level);
  const s = hero.stats;
  return `<section class="screen">
    <div class="info-top">
      <img class="cover" src="${HERO.art}" alt="${hero.name} 일러스트" style="object-position:50% 10%">
      <div class="fade"></div>
      <div class="head">캐릭터 정보</div>
    </div>
    <div class="info-bottom">
      <div class="info-name">
        <div><span class="eyebrow">LV.${hero.level} · ${hero.rank.name}</span><div class="n">${hero.name}</div></div>
        <div class="pw"><div class="l">전투력</div><div class="v">${hero.power}</div></div>
      </div>
      <div class="sg">
        ${statRow('heart', 'HP', s.hp)}${statRow('zap', 'MP', s.mp)}
        ${statRow('sword', '공격력', s.atk)}${statRow('shield', '방어력', s.def)}
        ${statRow('footprints', '행동력', s.agi)}${statRow('trending-up', '경험치', `${state.exp}/${need}`)}
      </div>
      ${skillCards(HERO.skills, 'hero')}
    </div>
  </section>`;
}

export function monsterScreen(ctx) {
  const stage = stageById(ctx.ui.monsterId);
  const locked = !isStageUnlocked(ctx.state, stage);
  return `<section class="screen">
    <div class="info-top">
      <img class="cover" src="${stage.art}" alt="${esc(stage.name)}" style="object-position:50% 10%">
      <div class="fade"></div>
      <div class="head"><button class="iconbtn" data-act="back-stage" aria-label="뒤로">${icon('chevron-left')}</button><span>몬스터 정보</span></div>
    </div>
    <div class="info-bottom">
      <div class="info-name">
        <div><span class="eyebrow">LV.${stage.lv} · 영업팀 ${stage.floor}F</span><div class="n">${esc(stage.name)}</div></div>
        <div class="pw"><div class="l">${esc(stage.title)}</div></div>
      </div>
      <div class="sg">
        ${statRow('heart', 'HP', stage.hp)}${statRow('zap', 'MP', stage.mp)}
        ${statRow('sword', '공격력', stage.atk)}${statRow('shield', '방어력', stage.def)}
        ${statRow('footprints', '행동력', stage.agi)}${statRow('skull', '유형', stage.exam ? '시험관' : stage.boss ? '보스' : '일반')}
      </div>
      ${skillCards(stage.skills, 'enemy')}
      <button class="btn" data-act="start-stage" data-id="${stage.id}" ${locked ? 'disabled' : ''}>${icon(locked ? 'lock' : 'swords')}${locked ? '이전 스테이지를 먼저 깨세요' : '도전하기'}</button>
    </div>
  </section>`;
}

export function bagScreen(ctx) {
  const { state } = ctx;
  const rows = Object.values(ITEMS).map((it) => `
    <div class="pn item-row"><div class="ic">${icon(it.icon)}</div>
      <div style="flex:1;min-width:0"><div class="nm">${it.name}</div><div class="sb">${it.desc}</div></div>
      <span class="cnt">${state.items[it.id] ?? 0}</span></div>`).join('');
  return `<section class="screen">
    <div class="page-head"><h1>가방</h1><span>소모품</span></div>
    <div class="page-body">
      ${rows}
      <div class="pn item-row" style="opacity:.7"><div class="ic">${icon('lock')}</div>
        <div style="flex:1;min-width:0"><div class="nm">장비</div><div class="sb">무기, 옷, 소품 장착은 아직 준비 중이에요.</div></div></div>
    </div>
  </section>`;
}

export function companyScreen() {
  return `<section class="screen">
    <div class="page-head"><h1>회사</h1><span>준비 중</span></div>
    <div class="empty">${icon('lock')}<b>회사 생활은 아직 열리지 않았어요</b><span>회의, 회식, 동료와의 관계가 이곳에 생길 예정이에요.</span></div>
  </section>`;
}

export function skillSheet(skill) {
  const meta = [];
  if (skill.cost != null) meta.push(skill.cost ? `MP ${skill.cost}` : 'MP 소모 없음');
  if (skill.cd) meta.push(`${skill.cd}턴 대기`);
  if (skill.once) meta.push('전투당 1회');
  return `<div class="sheet" role="dialog" aria-label="${esc(skill.name)}">
    <h2>${esc(skill.name)}</h2><div class="sub">${esc(skill.tag)}${meta.length ? ' · ' + meta.join(' · ') : ''}</div>
    <div class="pn" style="padding:14px;font-size:14px;line-height:1.6">${esc(skill.desc)}</div>
    <button class="btn2" data-act="close-overlay">닫기</button></div>`;
}

export function settingsSheet(state) {
  return `<div class="sheet" role="dialog" aria-label="설정">
    <h2>설정</h2>
    <div class="sub">화면 테마</div>
    <div class="seg"><button data-act="theme" data-v="dark" class="${state.theme === 'dark' ? 'on' : ''}">${icon('moon')}다크</button>
      <button data-act="theme" data-v="light" class="${state.theme === 'light' ? 'on' : ''}">${icon('sun')}라이트</button></div>
    <div class="sub" style="margin-top:6px">진행 기록</div>
    <button class="btn2" data-act="reset" style="color:var(--bad)">${icon('rotate-ccw')}처음부터 다시 하기</button>
    <button class="btn2" data-act="close-overlay">닫기</button></div>`;
}
