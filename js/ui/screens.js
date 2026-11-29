// 화면별 HTML을 문자열로 만든다. 이벤트는 main.js에서 data-act로 위임 처리한다.
import { icon, stars } from './icons.js';
import { CHARS, HERO_ID, DEPTS, TRAITS, RANKS } from '../data/characters.js';
import { ITEMS } from '../data/items.js';
import { ZONES, stageById } from '../data/stages.js';
import { charView, expForNext, stageStatus, currentStage, stagePower, teamPower, isStageUnlocked } from '../game/progress.js';
import { linkPairs, activeTraitList, deptCounts, leaderInfo, groupOfSlot } from '../game/party.js';

export const num = (n) => Number(n).toLocaleString('ko-KR');
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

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

function skillCards(skills) {
  return `<div class="sks">${skills.map((s, i) => `
    <button class="sk" data-act="skill-info" data-i="${i}" aria-label="${esc(s.name)} 설명 보기">
      <div class="ic">${icon(s.icon)}</div><div><b>${esc(s.name)}</b><small>${esc(s.tag)}</small></div>
    </button>`).join('')}</div>`;
}

// ---- 홈 ----
export function homeScreen(ctx) {
  const { state } = ctx;
  const hero = charView(state, HERO_ID);
  const stage = currentStage(state);
  const need = expForNext(hero.lv);
  const n = Object.keys(state.chars).length;
  return `<section class="screen">
    <div class="home-hero">
      <img class="cover" src="${stage.art}" alt="${esc(stage.name)}" style="object-position:50% 14%">
      <div class="fade"></div>
      <div class="topbar">
        <img class="avatar" src="assets/art/kimjihun_face.jpg" alt="${hero.name}">
        <div class="shadow-t" style="flex:1;min-width:0;display:flex;flex-direction:column"><b style="font-size:14px">${hero.name}</b><span style="font-size:11px;opacity:.85">Lv.${hero.lv} · ${RANKS[state.rank].name}</span></div>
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
      <img class="px" src="${CHARS[HERO_ID].sprite}" alt="${hero.name} 도트 캐릭터">
      <div class="rows">
        <div class="sr">${icon('users')}<span style="flex:1">파티 ${n}명</span><b>전투력 ${teamPower(state)}</b></div>
        <div class="sr">${icon('heart')}<div class="bar"><i style="width:100%;background:var(--hp)"></i></div><b>${hero.stats.hp}</b></div>
        <div class="sr">${icon('award')}<div class="bar"><i style="width:${Math.min(100, (hero.exp / need) * 100)}%;background:var(--ac)"></i></div><b>${hero.exp} / ${need}</b></div>
      </div>
    </div>
    <div class="cta-row"><button class="btn big" data-act="to-form" data-id="${stage.id}">${icon('swords')}출근하기</button></div>
  </section>`;
}

// ---- 스테이지 ----
export function stageScreen(ctx) {
  const { state, ui } = ctx;
  const sel = stageById(ui.selected);
  const stat = stageStatus(state, sel);
  const zone = ZONES[0];
  const rows = [...zone.stages].reverse().map((s) => {
    const st = stageStatus(state, s);
    const right = st === 'locked' ? icon('lock') : st === 'cleared' ? stars(state.cleared[s.id].stars) : '<span class="state">도전 가능</span>';
    return `<button class="row${s.id === sel.id ? ' sel' : ''}${st === 'locked' ? ' locked' : ''}" data-act="pick-stage" data-id="${s.id}" ${s.id === sel.id ? 'aria-current="true"' : ''}>
      <div class="th"><img class="px" src="${s.sprite}" alt=""></div>
      <div class="txt"><div class="nm">${s.floor}F ${esc(s.name)}${s.exam ? ' · 승진 시험' : ''}</div><div class="sb">Lv.${s.lv} · 권장 ${stagePower(s)}${s.ally && st !== 'cleared' ? ` · 동료 ${esc(CHARS[s.ally].name)}` : ''}</div></div>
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
          <div class="meta-row"><span>Lv.${sel.lv}</span><span>권장 전투력 ${stagePower(sel)}</span><span>내 전투력 ${teamPower(state)}</span></div>
        </div>
        <div class="r">
          <img class="px" src="${sel.sprite}" alt="${esc(sel.name)} 도트 캐릭터">
          <button class="btn" style="width:118px" data-act="to-form" data-id="${sel.id}" ${stat === 'locked' ? 'disabled' : ''}>${icon(stat === 'locked' ? 'lock' : 'swords')}${stat === 'locked' ? '잠김' : '도전'}</button>
        </div>
      </div>
    </div>
    <div class="stage-bottom">
      <div class="tabs" role="tablist">
        <button class="tab on" role="tab" aria-selected="true">영업팀</button>
        <button class="tab" role="tab" data-act="zone-locked" data-zone="planning">${icon('lock')}기획팀</button>
        <button class="tab" role="tab" data-act="zone-locked" data-zone="exec">${icon('lock')}임원층</button>
      </div>
      <div class="stage-list scroll-y" id="stage-list">${rows}</div>
    </div>
  </section>`;
}

// ---- 팀 편성 ----
function slotCard(id, i, form, state) {
  if (!id) return `<button class="pslot empty" data-act="slot" data-i="${i}" aria-label="${i + 1}번 칸 비어 있음">${icon('plus')}<span>비어 있음</span></button>`;
  const c = charView(state, id);
  return `<button class="pslot${form.leader === id ? ' sel' : ''}" data-act="slot" data-i="${i}" aria-label="${i + 1}번 칸 ${c.name}">
    <img src="${c.art}" alt=""><div class="sh"></div><span class="dept">${c.dept}</span>
    ${form.leader === id ? `<span class="crown">${icon('crown')}</span>` : ''}
    <div class="meta"><b>${c.name}</b><span>Lv.${c.lv}</span></div></button>`;
}

export function formationScreen(ctx) {
  const { state, ui } = ctx;
  const form = ui.form;
  const stage = stageById(ui.formStage);
  const pairs = linkPairs(form.slots);
  const badges = (g) => pairs.filter((p) => groupOfSlot(p.a) === g).map((p) => {
    const first = TRAITS[p.traits[0]].name + (p.traits.length > 1 ? ` +${p.traits.length - 1}` : '');
    return `<div class="lk ${p.a % 3 === 0 ? 'b1' : 'b2'}">${icon('link')}${esc(first)}</div>`;
  }).join('');
  const li = leaderInfo(form.slots, form.leader);
  const counts = deptCounts(form.slots);
  const act = activeTraitList(form.slots);
  const nA = pairs.filter((p) => groupOfSlot(p.a) === 0).length, nB = pairs.length - nA;
  const items = [0, 1].map((k) => {
    const id = form.items[k];
    if (!id) return `<button class="itm none" data-act="item-pick">${icon('plus')}아이템 선택</button>`;
    const it = ITEMS[id];
    return `<button class="itm" data-act="item-pick"><div class="ic">${icon(it.icon)}</div><div><b>${it.name}</b><small>${Math.min(2, state.items[id] ?? 0)}회 · 보유 ${state.items[id] ?? 0}</small></div></button>`;
  }).join('');
  return `<section class="screen">
    <div class="hdr"><button class="bk" data-act="back-stage" aria-label="뒤로">${icon('chevron-left')}</button><h1>팀 편성</h1><span class="chip">영업팀 ${stage.floor}F · ${esc(stage.name)}</span></div>
    <div class="form-body">
      <div class="grp"><b>A조 <span style="margin-left:6px">홀수 턴 출전</span></b><span>이웃한 칸끼리 특성 연결</span></div>
      <div class="slots">${[0, 1, 2].map((i) => slotCard(form.slots[i], i, form, state)).join('')}${badges(0)}</div>
      <div class="grp"><b>B조 <span style="margin-left:6px">짝수 턴 출전</span></b><span>교대로 들어와요</span></div>
      <div class="slots">${[3, 4, 5].map((i) => slotCard(form.slots[i], i, form, state)).join('')}${badges(1)}</div>
      <div class="pn lcard">
        <div class="cr">${icon('crown')}</div>
        <div style="flex:1;min-width:0"><div style="font-size:11px;color:var(--mu)">리더 · ${li ? CHARS[li.id].name : '없음'}</div><div style="font-size:14px;font-weight:800;line-height:1.3">${li ? esc(`${li.dept} 부서 ${DEPTS[li.dept].text.replace('같은 부서 ', '')}`) : '리더를 정하세요'}</div></div>
        <div style="display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end;max-width:112px">${Object.entries(counts).map(([d, n]) => `<span class="dep${li && li.dept === d ? ' on' : ''}">${d} ${n}</span>`).join('')}</div>
      </div>
      <div class="grp" style="margin-top:12px"><b>발동 예정 특성</b><span>A조 ${nA}쌍 · B조 ${nB}쌍</span></div>
      <div class="chips-row">${act.length ? act.map((t) => `<span class="dep on" title="${esc(t.desc)}">${t.group ? 'B' : 'A'} · ${esc(t.name)} · ${esc(t.desc)}</span>`).join('') : '<span class="sb" style="padding:4px 2px">이웃한 칸에 같은 특성을 가진 동료를 붙여 보세요.</span>'}</div>
      <div class="grp" style="margin-top:12px"><b>전투 아이템</b><span>2종 · 종류당 최대 2회</span></div>
      <div style="display:flex;gap:10px;padding:0 14px">${items}</div>
    </div>
    <div class="form-foot"><button class="btn2" style="flex:1" data-act="auto-form">${icon('repeat')}자동 편성</button><button class="btn" style="flex:2" data-act="start-battle" data-id="${stage.id}">${icon('swords')}전투 시작</button></div>
  </section>`;
}

export function slotPickerSheet(ctx, slot) {
  const { state, ui } = ctx;
  const form = ui.form;
  const cur = form.slots[slot];
  const rows = Object.keys(state.chars).map((id) => {
    const c = charView(state, id);
    const at = form.slots.indexOf(id);
    const where = at >= 0 ? `${groupOfSlot(at) ? 'B' : 'A'}조 ${(at % 3) + 1}번` : '대기';
    return `<button class="opt" data-act="slot-set" data-i="${slot}" data-id="${id}">
      <div class="th" style="width:44px;height:44px"><img src="${c.art}" alt="" style="width:100%;height:100%;object-fit:cover;object-position:50% 6%;border-radius:8px"></div>
      <div class="tx"><b>${c.name}${cur === id ? ' · 현재' : ''}</b><small>${c.dept} · Lv.${c.lv} · ${c.traits.map((t) => TRAITS[t].name).join(' ')}</small></div>
      <div class="r">${where}</div></button>`;
  }).join('');
  const locked = Object.keys(CHARS).length - Object.keys(state.chars).length;
  return `<div class="sheet" role="dialog" aria-label="${slot + 1}번 칸 선택"><h2>${groupOfSlot(slot) ? 'B' : 'A'}조 ${(slot % 3) + 1}번 칸</h2>
    <div class="sub">고르면 이 칸에 배치돼요. 이미 편성된 동료는 서로 자리가 바뀝니다.</div>${rows}
    ${locked > 0 ? `<div class="sb" style="text-align:center;padding:2px">아직 만나지 못한 동료 ${locked}명 · 스테이지를 클리어하면 합류해요</div>` : ''}
    ${cur && form.leader !== cur ? `<button class="btn2" data-act="set-leader" data-id="${cur}">${icon('crown')}${CHARS[cur].name}을(를) 리더로</button>` : ''}
    ${cur ? `<button class="btn2" data-act="slot-clear" data-i="${slot}" style="color:var(--bad)">${icon('minus')}이 칸 비우기</button>` : ''}
    <button class="btn2" data-act="close-overlay">닫기</button></div>`;
}

export function itemPickSheet(ctx) {
  const { state, ui } = ctx;
  const sel = ui.form.items;
  const rows = Object.values(ITEMS).map((it) => {
    const n = state.items[it.id] ?? 0;
    const on = sel.includes(it.id);
    return `<button class="opt" data-act="item-toggle" data-id="${it.id}" ${n <= 0 && !on ? 'disabled' : ''} aria-pressed="${on}" style="${on ? 'border-color:var(--ac);background:var(--sel)' : ''}">
      <div class="ic">${icon(it.icon)}</div><div class="tx"><b>${it.name}</b><small>${esc(it.desc)}</small></div>
      <div class="r ${n > 0 ? '' : 'no'}">${on ? '선택됨 · ' : ''}보유 ${n}</div></button>`;
  }).join('');
  return `<div class="sheet" role="dialog" aria-label="아이템 선택"><h2>전투 아이템</h2><div class="sub">2종까지 고를 수 있고, 종류당 최대 2회 쓸 수 있어요. (${sel.length}/2)</div>${rows}<button class="btn" data-act="close-overlay">완료</button></div>`;
}

// ---- 캐릭터 ----
export function characterScreen(ctx) {
  const { state, ui } = ctx;
  const id = state.chars[ui.charId] ? ui.charId : HERO_ID;
  const c = charView(state, id);
  const need = expForNext(c.lv);
  const roster = Object.keys(CHARS).map((k) => state.chars[k]
    ? `<button class="rs${k === id ? ' on' : ''}" data-act="pick-char" data-id="${k}" aria-label="${CHARS[k].name}"><img src="${CHARS[k].art}" alt=""></button>`
    : `<div class="rs lock" aria-label="아직 만나지 못한 동료">${icon('lock')}</div>`).join('');
  const dept = DEPTS[c.dept];
  return `<section class="screen">
    <div class="info-top">
      <img class="cover" src="${c.art}" alt="${c.name} 일러스트" style="object-position:50% 10%">
      <div class="fade"></div>
      <div class="head">캐릭터 정보</div>
      <div class="roster" role="tablist" aria-label="동료 선택">${roster}</div>
    </div>
    <div class="info-bottom">
      <div class="info-name">
        <div><span class="eyebrow">LV.${c.lv}${c.hero ? ` · ${RANKS[state.rank].name}` : ''} · ${c.dept}</span><div class="n">${c.name}</div></div>
        <div class="pw"><div class="l">전투력</div><div class="v">${c.power}</div></div>
      </div>
      <div class="sg">
        ${statRow('heart', 'HP', c.stats.hp)}${statRow('sword', '공격력', c.stats.atk)}
        ${statRow('shield', '방어력', c.stats.def)}${statRow('footprints', '행동력', c.stats.agi)}
      </div>
      <div class="leadline"><span class="dep on">${c.dept}</span><span>리더일 때 ${esc(dept.text)}</span></div>
      <div class="tchips" aria-label="특성">${c.traits.map((t) => `<button class="tchip" data-act="trait-info" data-id="${t}">${esc(TRAITS[t].name)}</button>`).join('')}</div>
      <div class="sb">경험치 ${c.exp} / ${need}</div>
    </div>
  </section>`;
}

export function traitSheet(id) {
  const t = TRAITS[id];
  const holders = Object.values(CHARS).filter((c) => c.traits.includes(id)).map((c) => c.name).join(', ');
  return `<div class="sheet" role="dialog" aria-label="${esc(t.name)}"><h2>${esc(t.name)}</h2><div class="sub">${t.cat} 특성 · 이웃한 칸에 같은 특성을 가진 동료가 있을 때 발동</div>
    <div class="pn" style="padding:14px;font-size:14px;line-height:1.6">${esc(t.desc)}</div>
    <div class="sb">가진 동료: ${esc(holders)}</div><button class="btn2" data-act="close-overlay">닫기</button></div>`;
}

// ---- 몬스터 ----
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
        ${statRow('heart', 'HP', stage.hp)}${statRow('sword', '공격력', stage.atk)}
        ${statRow('shield', '방어력', stage.def)}${statRow('footprints', '행동력', stage.agi)}
        ${statRow('skull', '유형', stage.exam ? '시험관' : '일반')}${statRow('gift', '동료 보상', stage.ally ? esc(CHARS[stage.ally].name) : '없음')}
      </div>
      ${skillCards(stage.skills)}
      <button class="btn" data-act="to-form" data-id="${stage.id}" ${locked ? 'disabled' : ''}>${icon(locked ? 'lock' : 'swords')}${locked ? '이전 스테이지를 먼저 깨세요' : '도전하기'}</button>
    </div>
  </section>`;
}

// ---- 가방 / 회사 ----
export function bagScreen(ctx) {
  const rows = Object.values(ITEMS).map((it) => `
    <div class="pn item-row"><div class="ic">${icon(it.icon)}</div>
      <div style="flex:1;min-width:0"><div class="nm">${it.name}</div><div class="sb">${it.desc}</div></div>
      <span class="cnt">${ctx.state.items[it.id] ?? 0}</span></div>`).join('');
  return `<section class="screen">
    <div class="page-head"><h1>가방</h1><span>소모품</span></div>
    <div class="page-body scroll-y">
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

// ---- 결과 (팝업이 아니라 별도 화면) ----
export function resultScreen(ctx) {
  const { state, ui } = ctx;
  const r = ui.result;
  const stage = stageById(r.stageId);
  const win = r.result === 'win';
  const art = win ? CHARS[HERO_ID].art : stage.art;
  const next = ZONES[0].stages[ZONES[0].stages.indexOf(stage) + 1];
  const canNext = win && next && isStageUnlocked(state, next);
  const rewards = win ? `
    <div class="res-grid"><div class="pn"><div class="l">월급</div><div class="v">${icon('wallet')}+${num(r.gold)}</div></div>
      <div class="pn"><div class="l">경험치</div><div class="v">${icon('trending-up')}+${r.exp}</div></div>
      ${r.items.coffee ? `<div class="pn"><div class="l">커피</div><div class="v">${icon('coffee')}+${r.items.coffee}</div></div>` : ''}</div>
    ${r.newAlly ? `<div class="pn newally"><div class="ph"><img src="${CHARS[r.newAlly].art}" alt=""></div><div style="flex:1;min-width:0"><span class="eyebrow">NEW 동료</span><div style="font-size:16px;font-weight:800">${CHARS[r.newAlly].name}</div><div class="sb">${CHARS[r.newAlly].dept} · ${esc(CHARS[r.newAlly].title)}</div></div>${icon('gift')}</div>` : ''}
    ${r.promoted ? `<div class="pn promo"><div style="display:flex;align-items:center;gap:8px"><span class="eyebrow">PROMOTION</span></div><div style="font-size:18px;font-weight:800">대리 승진!</div><div class="sb">${esc(stage.name)}의 시험을 통과했어요. 사원 → 대리</div><div class="row2"><span class="dep on">HP +30</span><span class="dep on">공격력 +4</span><span class="dep on">방어력 +3</span><span class="dep on">보너스 +${num(r.promotionBonus)}</span></div><div class="sb">${icon('lock', 'sm')} 기획팀은 다음 단계에서 열려요 (준비 중)</div></div>` : ''}
    <div style="display:flex;justify-content:space-between;align-items:baseline;margin-top:2px"><b style="font-size:13px">파티 경험치</b><span class="sb">전원 균등 +${r.exp}</span></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${r.chars.map((x) => {
      const c = CHARS[x.id];
      const up = x.lvAfter > x.lvBefore;
      const pct = Math.min(100, (x.expAfter / expForNext(x.lvAfter)) * 100);
      return `<div class="rrow"><div class="av"><img src="${c.art}" alt=""></div><div class="rt2"><div class="t"><span>${c.name}</span><em>+${x.gain}</em></div><div class="bar"><i style="width:${pct}%;background:var(--ac)"></i></div><small>${up ? `Lv.${x.lvBefore} → Lv.${x.lvAfter} 레벨 업!` : `Lv.${x.lvAfter}`}</small></div></div>`;
    }).join('')}</div>`
    : `<div class="pn" style="padding:12px;font-size:13px;line-height:1.5;color:var(--mu)">쓴 아이템은 돌아오지 않아요. 같은 팀으로 다시 도전하거나, 편성을 바꿔서 도전해 보세요.</div>`;
  return `<section class="screen">
    <div class="res-top"><img class="cover" src="${art}" alt="" style="object-position:50% 12%${win ? '' : ';filter:grayscale(.8) brightness(.6)'}"><div class="fade"></div>
      <div class="c"><span class="eyebrow">${win ? 'VICTORY' : 'DEFEAT'}</span><h1>${win ? '승리!' : '쓰러졌어요'}</h1>${win ? stars(r.stars) : '<span class="sb" style="font-size:13px">조합을 바꿔서 다시 도전해 보세요.</span>'}<span class="sb">영업팀 ${stage.floor}F · ${esc(stage.name)} · ${r.turns}턴</span></div></div>
    <div class="res-body">${rewards}</div>
    <div class="res-foot"><button class="btn2" data-act="nav" data-to="stage">${icon('building-2')}스테이지</button><button class="btn2" data-act="to-form" data-id="${stage.id}">${icon('users')}편성</button>
      ${canNext ? `<button class="btn" data-act="to-form" data-id="${next.id}">다음 스테이지${icon('arrow-right')}</button>` : `<button class="btn" data-act="start-battle-now" data-id="${stage.id}">다시 도전${icon('arrow-right')}</button>`}</div>
  </section>`;
}

export function skillSheet(skill) {
  return `<div class="sheet" role="dialog" aria-label="${esc(skill.name)}">
    <h2>${esc(skill.name)}</h2><div class="sub">${esc(skill.tag)}</div>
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
