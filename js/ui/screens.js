// 화면별 HTML을 문자열로 만든다. 이벤트는 main.js에서 data-act로 위임 처리한다.
import { icon, stars } from './icons.js';
import { CHARS, HERO_ID, levelCap, DEPTS, TRAITS, RANKS, charStats } from '../data/characters.js';
import { ITEMS, GROWTH, PROMO_KINDS, PROMO_COST, TIERS, itemInfo, promoKey } from '../data/items.js';
import { ZONES, ZONE_NAME, EVENT_STAGES, YEAR_ENEMY, HH_ORDER, HH_COUNT, hhStagesOf, stageById } from '../data/stages.js';
import { charView, expForNext, applyExp, growthExp, expToCap, stageStatus, currentStage, stagePower, teamPower, isStageUnlocked, promoInfo } from '../game/progress.js';
import { linkPairs, deptCounts, leaderInfo, groupOfSlot } from '../game/party.js';

export const num = (n) => Number(n).toLocaleString('ko-KR');
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const NAV = [
  { id: 'home', label: '홈', icon: 'house' },
  { id: 'stage', label: '스테이지', icon: 'building-2' },
  { id: 'character', label: '캐릭터', icon: 'user-round' },
  { id: 'bag', label: '가방', icon: 'backpack' },
];

export function navHtml(active) {
  return `<nav class="nav" aria-label="메인 메뉴">${NAV.map((n) =>
    `<button class="nv${n.id === active ? ' on' : ''}" data-act="nav" data-to="${n.id}" ${n.id === active ? 'aria-current="page"' : ''}>${icon(n.icon)}${n.label}</button>`).join('')}</nav>`;
}

// 경험치 바: from→to(%)로 차오르는 애니메이션. up은 올라간 레벨 수(그만큼 바가 가득 찬 뒤 다시 시작). anim.js의 playBars가 재생한다.
export const expBar = (from, to, up = 0) => `<div class="bar"><i data-from="${from.toFixed(1)}" data-to="${to.toFixed(1)}" data-up="${up}" style="width:${to.toFixed(1)}%;background:var(--ac)"></i></div>`;
export const stageLabel = (st) => (st.event ? '이벤트' : `${ZONE_NAME} ${st.floor}F`);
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
  const lead = CHARS[state.chars[state.team.leader] ? state.team.leader : HERO_ID]; // 홈 배경은 리더 캐릭터
  const stage = currentStage(state);
  const need = expForNext(hero.lv);
  const n = Object.keys(state.chars).length;
  return `<section class="screen">
    <div class="home-hero">
      <img class="cover" src="${lead.art}" alt="${esc(lead.name)}" style="object-position:50% 14%">
      <div class="fade"></div>
      <div class="topbar">
        <img class="avatar" src="assets/art/kimjihun_face.jpg" alt="${hero.name}">
        <div class="shadow-t" style="flex:1;min-width:0;display:flex;flex-direction:column"><b style="font-size:14px">${hero.name}</b><span style="font-size:11px;opacity:.85">Lv.${hero.lv} · ${RANKS[state.rank].name}</span></div>
        <span class="chip">${icon('wallet')}${num(state.gold)}</span>
        <button class="iconbtn" data-act="settings" aria-label="설정">${icon('settings')}</button>
      </div>
      <div class="home-info">
        <div class="eyebrow-row"><span class="eyebrow">NEXT · ${ZONE_NAME} ${stage.floor}F${stage.exam ? ' · 승진 시험' : ''}</span><span class="line"></span></div>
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
  </section>`;
}

// ---- 스테이지 ----
export function stageScreen(ctx) {
  const { state, ui } = ctx;
  const sel = stageById(ui.selected);
  const stat = stageStatus(state, sel);
  const zone = ZONES[0];
  const isEv = ui.zone === 'event';
  const hhCur = (charId) => hhStagesOf(charId).find((h) => !state.cleared[h.id]) ?? hhStagesOf(charId)[HH_COUNT - 1];
  const evRows = () => {
    const row = (e, { th, name, sb, right, on }) => {
      const st = stageStatus(state, e);
      return `<button class="row${on ? ' sel' : ''}${st === 'locked' ? ' locked' : ''}" data-act="pick-stage" data-id="${e.id}"><div class="th"><img class="px" src="${th}" alt=""></div>
        <div class="txt"><div class="nm">${name}</div><div class="sb">${sb}</div></div>${st === 'locked' ? icon('lock') : right}</button>`;
    };
    const out = [];
    for (const e of EVENT_STAGES.filter((x) => x.event === 'growth' || x.event === 'support')) {
      out.push(row(e, { th: e.sprite, name: esc(e.name), on: e.id === sel.id, right: `<span class="state">${state.cleared[e.id] ? `${state.cleared[e.id].count}회` : '도전 가능'}</span>`,
        sb: `Lv.${e.lv} · 권장 ${stagePower(e)} · ${e.event === 'growth' ? '강화봉투' : '지원 아이템'} 드랍↑` }));
    }
    // 헤드헌터·연말결산은 각각 한 줄로 묶고, 누르면 캐릭터를 고르는 창이 뜬다.
    const hhOwned = HH_ORDER.filter((id) => state.chars[id]).length;
    const nextHh = HH_ORDER.find((id) => !state.chars[id]) ?? HH_ORDER[0];
    out.push(row(hhCur(nextHh), { th: CHARS[nextHh].sprite, name: '헤드헌터', on: sel.event === 'hh', right: icon('chevron-right'),
      sb: `영입 ${hhOwned}/${HH_ORDER.length} · 새 동료를 영입해요` }));
    const owned = Object.keys(CHARS).filter((id) => state.chars[id]);
    const yearDone = owned.filter((id) => state.cleared[`ev-year-${id}-normal`]).length;
    out.push(row(EVENT_STAGES.find((x) => x.id === `ev-year-${HERO_ID}-normal`), { th: CHARS[HERO_ID].sprite, name: '연말결산', on: sel.event === 'year', right: icon('chevron-right'),
      sb: `보유 ${owned.length}/${Object.keys(CHARS).length} · NORMAL ${yearDone}명 클리어 · 진급 재료` }));
    return out.join('');
  };
  const rows = isEv ? evRows() : [...zone.stages].reverse().map((s) => {
    const st = stageStatus(state, s);
    const right = st === 'locked' ? icon('lock') : st === 'cleared' ? stars(state.cleared[s.id].stars) : '<span class="state">도전 가능</span>';
    return `<button class="row${s.id === sel.id ? ' sel' : ''}${st === 'locked' ? ' locked' : ''}" data-act="pick-stage" data-id="${s.id}" ${s.id === sel.id ? 'aria-current="true"' : ''}>
      <div class="th"><img class="px" src="${s.sprite}" alt=""></div>
      <div class="txt"><div class="nm">${s.floor}F ${esc(s.name)}${s.exam ? ' · 승진 시험' : ''}</div><div class="sb">Lv.${s.lv} · 권장 ${stagePower(s)}</div></div>
      ${right}</button>`;
  }).join('');
  const lockedNote = isEv && stageStatus(state, sel) === 'locked' ? '<div class="sb" style="text-align:center;padding:8px">1층을 클리어하면 이벤트가 열려요</div>' : '';
  return `<section class="screen">
    <div class="stage-top">
      <img class="cover" src="${sel.art}" alt="${esc(sel.name)}" style="object-position:50% 18%">
      <div class="fade"></div>
      <div class="head"><h1 class="shadow-t">스테이지</h1><button class="iconbtn" data-act="monster" data-id="${sel.id}" aria-label="${esc(sel.name)} 정보">${icon('info')}</button></div>
      <div class="foot">
        <div class="l">
          <span class="eyebrow">${sel.event ? '이벤트' : `${ZONE_NAME} · ${sel.floor}F${sel.exam ? ' · 승진 시험' : ''}`}</span>
          <span class="name">${sel.event === 'hh' ? '헤드헌터' : sel.event === 'year' ? '연말결산' : esc(sel.name)}</span>
          <div class="meta-row"><span>Lv.${sel.lv}</span><span>권장 전투력 ${stagePower(sel)}</span><span>내 전투력 ${teamPower(state)}</span></div>
        </div>
        <div class="r">
          <img class="px" src="${sel.sprite}" alt="${esc(sel.name)} 도트 캐릭터">
          <button class="btn" style="width:118px" data-act="${sel.event === 'year' ? 'year-hub' : sel.event === 'hh' ? 'hh-hub' : 'to-form'}" data-id="${sel.id}" ${stat === 'locked' ? 'disabled' : ''}>${icon(stat === 'locked' ? 'lock' : 'swords')}${stat === 'locked' ? '잠김' : sel.event === 'year' || sel.event === 'hh' ? '캐릭터 선택' : '도전'}</button>
        </div>
      </div>
    </div>
    <div class="stage-bottom">
      <div class="tabs" role="tablist">
        <button class="tab${isEv ? '' : ' on'}" role="tab" aria-selected="${!isEv}" data-act="zone-tab" data-zone="main">${ZONE_NAME}</button>
        <button class="tab${isEv ? ' on' : ''}" role="tab" aria-selected="${isEv}" data-act="zone-tab" data-zone="event">이벤트</button>
      </div>
      <div class="stage-list scroll-y" id="stage-list">${lockedNote}${rows}</div>
    </div>
  </section>`;
}

// 허브: 캐릭터 고르기 (헤드헌터 / 연말결산)
export function hhHubSheet(ctx) {
  const { state } = ctx;
  const rows = HH_ORDER.map((id) => {
    const c = CHARS[id], done = hhStagesOf(id).filter((h) => state.cleared[h.id]).length, owned = Boolean(state.chars[id]);
    return `<button class="opt" data-act="hh-pick" data-char="${id}">
      <div class="th" style="width:44px;height:44px"><img class="px" src="${c.sprite}" alt="" style="width:100%;height:100%;object-fit:contain"></div>
      <div class="tx"><b>${esc(c.name)}</b><small>${esc(c.title)} · ${done}/${HH_COUNT} 클리어</small></div>
      <div class="r">${owned ? `${icon('check')}<br>영입 완료` : '영입 도전'}</div></button>`;
  }).join('');
  return `<div class="sheet" role="dialog" aria-label="헤드헌터"><h2>헤드헌터</h2><div class="sub">영입할 동료를 고르세요. ${HH_COUNT}단계를 모두 깨면 합류해요.</div>${rows}<button class="btn2" data-act="close-overlay">닫기</button></div>`;
}
export function yearHubSheet(ctx) {
  const { state } = ctx;
  const rows = Object.keys(CHARS).map((id) => {
    const c = CHARS[id], has = Boolean(state.chars[id]);
    const n = state.cleared[`ev-year-${id}-normal`] ? 1 : 0, h = state.cleared[`ev-year-${id}-hard`] ? 1 : 0;
    return `<button class="opt${has ? '' : ' locked'}" data-act="year-pick" data-char="${id}" ${has ? '' : 'disabled'}>
      <div class="th" style="width:44px;height:44px"><img class="px" src="${c.sprite}" alt="" style="width:100%;height:100%;object-fit:contain${has ? '' : ';filter:brightness(0) opacity(.5)'}"></div>
      <div class="tx"><b>${esc(c.name)}의 연말결산</b><small>${has ? `NORMAL ${n ? '클리어' : '미클리어'} · HARD ${h ? '클리어' : n ? '도전 가능' : '잠김'}` : '아직 영입하지 못한 동료예요'}</small></div>
      <div class="r">${has ? icon('chevron-right') : icon('lock')}</div></button>`;
  }).join('');
  return `<div class="sheet" role="dialog" aria-label="연말결산"><h2>연말결산</h2><div class="sub">진급시킬 캐릭터를 고르세요. 상대는 그 캐릭터 본인이에요.</div>${rows}<button class="btn2" data-act="close-overlay">닫기</button></div>`;
}

// 헤드헌터: 10단계 목록. 앞 단계를 깨야 다음이 열리고, 10단계를 처음 깨면 영입된다.
export function hhSheet(ctx, charId) {
  const { state } = ctx;
  const c = CHARS[charId], owned = Boolean(state.chars[charId]);
  const rows = hhStagesOf(charId).map((h) => {
    const locked = !isStageUnlocked(state, h), done = state.cleared[h.id]?.count ?? 0;
    return `<button class="opt hh${h.final ? ' final' : ''}" data-act="to-form" data-id="${h.id}" ${locked ? 'disabled' : ''}>
      <div class="th" style="width:40px;height:40px"><img class="px" src="${h.sprite}" alt="" style="width:100%;height:100%;object-fit:contain"></div>
      <div class="tx"><b>${h.n}. ${esc(h.name)}${h.final ? ' · 영입전' : ''}</b><small>Lv.${h.lv} · 권장 ${stagePower(h)}${done ? ` · ${done}회 클리어` : ''}</small></div>
      <div class="r">${locked ? icon('lock') : done ? icon('check') : '도전'}</div></button>`;
  }).join('');
  return `<div class="sheet" role="dialog" aria-label="헤드헌터 ${esc(c.name)}"><div class="sh-item"><img class="px" src="${c.sprite}" alt="" style="height:56px;object-fit:contain"><div><h2>헤드헌터 · ${esc(c.name)}</h2><div class="sb">${owned ? '영입 완료 · 아이템 파밍용으로 계속 도전할 수 있어요' : `${HH_COUNT}단계를 모두 깨면 영입돼요`}</div></div></div>
    <div class="sub">1~${HH_COUNT - 1}단계는 강화·지원 아이템을 줘요.</div><div class="hhlist">${rows}</div><button class="btn2" data-act="hh-hub">뒤로</button></div>`;
}

// 연말결산: 난이도 선택 (HARD는 NORMAL 클리어 후)
export function yearSheet(ctx, charId) {
  const { state } = ctx;
  const c = CHARS[charId];
  const opt = (mode) => {
    const st = EVENT_STAGES.find((e) => e.id === `ev-year-${charId}-${mode}`);
    const locked = !isStageUnlocked(state, st);
    const e = YEAR_ENEMY[mode], reward = mode === 'hard' ? PROMO_KINDS.trophy : PROMO_KINDS.coin;
    const done = state.cleared[st.id]?.count ?? 0;
    return `<button class="opt yr ${mode}" data-act="to-form" data-id="${st.id}" ${locked ? 'disabled' : ''}>
      <div class="th" style="width:48px;height:48px"><img class="px" src="${c.sprite}" alt="" style="width:100%;height:100%;object-fit:contain"></div>
      <div class="tx"><b>${mode.toUpperCase()} <span class="tg">${TIERS[e.tier].name} Lv.${e.lv} ${esc(c.name)}</span></b>
        <small>권장 전투력 ${stagePower(st)} · 클리어 ${done}회 · 보상 ${reward.label} 1개</small></div>
      <div class="r">${locked ? `${icon('lock')}<br>NORMAL 클리어 필요` : '도전'}</div></button>`;
  };
  return `<div class="sheet" role="dialog" aria-label="${esc(c.name)}의 연말결산"><h2>${esc(c.name)}의 연말결산</h2>
    <div class="sub">상대는 진급시키려는 ${esc(c.name)} 본인이에요. 난이도를 고르세요.</div>${opt('normal')}${opt('hard')}
    <button class="btn2" data-act="year-hub">뒤로</button></div>`;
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
  const items = [0, 1].map((k) => {
    const id = form.items[k];
    if (!id) return `<button class="itm none" data-act="item-pick">${icon('plus')}아이템 선택</button>`;
    const it = ITEMS[id];
    return `<button class="itm" data-act="item-pick"><div class="ic"><img class="pxi" src="${it.img}" alt=""></div><div><b>${it.name}</b><small>${Math.min(2, state.items[id] ?? 0)}회 · 보유 ${state.items[id] ?? 0}</small></div></button>`;
  }).join('');
  return `<section class="screen">
    <div class="hdr"><button class="bk" data-act="back-stage" aria-label="뒤로">${icon('chevron-left')}</button><h1>팀 편성</h1><span class="chip">${stageLabel(stage)} · ${esc(stage.name)}</span></div>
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
      <div class="ic"><img class="pxi" src="${it.img}" alt=""></div><div class="tx"><b>${it.name}</b><small>${esc(it.desc)}</small></div>
      <div class="r ${n > 0 ? '' : 'no'}">${on ? '선택됨 · ' : ''}보유 ${n}</div></button>`;
  }).join('');
  return `<div class="sheet" role="dialog" aria-label="아이템 선택"><h2>전투 아이템</h2><div class="sub">2종까지 고를 수 있고, 종류당 최대 2회 쓸 수 있어요. (${sel.length}/2)</div>${rows}<button class="btn" data-act="close-overlay">완료</button></div>`;
}

// ---- 캐릭터 ----
// 보유 캐릭터는 도트 스프라이트가 들어간 사각 카드(레벨·진급 단계 표시)로 나열한다.
function charCards(state, selId) {
  return Object.keys(CHARS).map((k) => {
    if (!state.chars[k]) return `<div class="ccard lock" aria-label="아직 만나지 못한 동료"><div class="cs">${icon('lock')}</div><div class="cl"><span>???</span></div></div>`;
    const c = charView(state, k);
    return `<button class="ccard tier${c.tier}${k === selId ? ' on' : ''}" data-act="pick-char" data-id="${k}" aria-label="${c.name} Lv.${c.lv}">
      <div class="cs"><img class="px" src="${c.sprite}" alt=""></div>
      <div class="cl"><span class="lv">Lv.${c.lv}</span><span class="tr">${TIERS[c.tier].name}</span></div><b class="cn">${c.name}</b></button>`;
  }).join('');
}

export function characterScreen(ctx) {
  const { state, ui } = ctx;
  return `<section class="screen">
    <div class="page-head"><h1>캐릭터</h1><span>보유 ${Object.keys(state.chars).length} / ${Object.keys(CHARS).length}</span></div>
    <div class="page-body scroll-y">
      <div class="cgrid" role="list" aria-label="동료 목록">${charCards(state, ui.charId)}</div>
      <div class="sb" style="text-align:center;padding:4px">카드를 누르면 캐릭터 카드가 열려요 · 새 동료는 이벤트의 헤드헌터에서 영입해요</div>
    </div>
  </section>`;
}

// 캐릭터 카드: 가운데 팝업. 우상단 '성장' 버튼으로 강화/진급 화면으로 간다.
export function charCardSheet(ctx, id, menuOpen = false) {
  const { state } = ctx;
  const c = charView(state, id);
  const cap = levelCap(c.tier), need = expForNext(c.lv), maxed = c.lv >= cap;
  const dept = DEPTS[c.dept];
  const pr = promoInfo(state, id);
  const ready = !pr.max && pr.can;
  return `<div class="modal ccardm tier${c.tier}" role="dialog" aria-label="${esc(c.name)} 캐릭터 카드">
    <div class="cc-art"><img src="${c.art}" alt="${esc(c.name)} 일러스트"><div class="cc-fade"></div>
      <button class="cc-x" data-act="close-overlay" aria-label="닫기">${icon('x')}</button>
      <div class="cc-grow">
        <button class="gro${menuOpen ? ' open' : ''}" data-act="card-growth" data-id="${id}" aria-expanded="${menuOpen}">${icon('trending-up')}성장${ready ? '<i class="dot"></i>' : ''}</button>
        ${menuOpen ? `<div class="gro-menu"><button data-act="open-train" data-id="${id}">${icon('trending-up')}강화</button><button data-act="open-promote" data-id="${id}">${icon('arrow-up')}진급${ready ? '<i class="dot"></i>' : ''}</button></div>` : ''}
      </div>
      <div class="cc-name"><span class="eyebrow">${c.dept} · ${TIERS[c.tier].name}${c.hero ? ` · ${RANKS[state.rank].name}` : ''}</span><b>${esc(c.name)}</b><small>${esc(c.title)}</small></div>
    </div>
    <div class="cc-body">
      <div class="cc-lv"><b>Lv.${c.lv}<small>/${cap}</small></b><div style="flex:1">${expBar((c.exp / need) * 100, maxed ? 100 : (c.exp / need) * 100, 0)}</div><span>${maxed ? 'MAX' : `${c.exp}/${need}`}</span></div>
      <div class="sg">${statRow('heart', 'HP', c.stats.hp)}${statRow('sword', '공격력', c.stats.atk)}${statRow('shield', '방어력', c.stats.def)}${statRow('footprints', '행동력', c.stats.agi)}</div>
      <div class="cc-pw"><span>전투력</span><b>${c.power}</b></div>
      <div class="leadline"><span class="dep on">${c.dept}</span><span>리더일 때 ${esc(dept.text)}</span></div>
      <div class="tchips" aria-label="특성">${c.traits.map((t) => `<button class="tchip" data-act="trait-info" data-id="${t}">${esc(TRAITS[t].name)}</button>`).join('')}</div>
    </div></div>`;
}

// ---- 강화 / 진급 전용 화면 ----
const STAT_LABEL = [['hp', 'HP'], ['atk', '공격력'], ['def', '방어력'], ['agi', '행동력']];
const statCompare = (cur, nxt) => `<div class="cmp">${STAT_LABEL.map(([k, l]) => {
  const d = nxt[k] - cur[k];
  return `<div class="cr"><span>${l}</span><b>${cur[k]}</b><i>${icon('chevron-right')}</i><b class="${d > 0 ? 'up' : ''}">${nxt[k]}</b><em>${d > 0 ? `+${d}` : ''}</em></div>`;
}).join('')}</div>`;
const hdr = (title, c) => `<div class="hdr"><button class="bk" data-act="back-char" aria-label="뒤로">${icon('chevron-left')}</button><h1>${title}</h1><span class="chip">${esc(c.name)} · ${TIERS[c.tier].name}</span></div>`;

export function trainScreen(ctx) {
  const { state, ui } = ctx;
  const id = state.chars[ui.charId] ? ui.charId : HERO_ID;
  const c = charView(state, id);
  const cap = levelCap(c.tier);
  const counts = ui.train ?? {};
  const gain = growthExp(counts);
  const after = applyExp(c.lv, c.exp, c.tier, gain);
  const nstats = charStats(id, after.lv, state.rank, c.tier);
  const need = expForNext(c.lv);
  const toPct = after.lv >= cap ? 100 : (after.exp / expForNext(after.lv)) * 100;
  const left = expToCap(c.lv, c.exp, c.tier);
  const anim = ui.expAnim && ui.expAnim.id === id ? ui.expAnim : null;
  const rows = Object.values(GROWTH).map((g) => {
    const have = state.items[g.id] ?? 0, n = counts[g.id] ?? 0;
    return `<div class="mrow"><img class="pxi" src="${g.img}" alt=""><div class="mi"><b>${g.name}</b><small>EXP +${g.exp} · 보유 ${have}</small></div>
      <div class="step"><button data-act="tr-step" data-item="${g.id}" data-d="-1" ${n <= 0 ? 'disabled' : ''} aria-label="${g.name} 빼기">${icon('minus')}</button><b>${n}</b>
      <button data-act="tr-step" data-item="${g.id}" data-d="1" ${n >= have || after.lv >= cap ? 'disabled' : ''} aria-label="${g.name} 더하기">${icon('plus')}</button></div></div>`;
  }).join('');
  const full = c.lv >= cap;
  return `<section class="screen sub-screen">
    ${hdr('강화', c)}
    <div class="sc-body scroll-y">
      <div class="pn hero-card">
        <div class="portrait"><img src="${c.art}" alt=""><span class="lvtag">Lv.${c.lv}<small>/${cap}</small></span></div>
        <div class="hc-r">
          <div class="hc-t"><b>${esc(c.name)}</b><span>${TIERS[c.tier].name}</span></div>
          ${statCompare(c.stats, nstats)}
        </div>
      </div>
      <div class="pn gauge-card">
        <div class="gl"><span>Lv.${c.lv}${after.lv > c.lv ? ` → <b class="up">Lv.${after.lv}</b>` : ''}</span><span>${full ? '상한 도달' : `상한까지 EXP ${left}`}</span></div>
        ${anim ? expBar(Math.min(100, (anim.expBefore / expForNext(anim.lvBefore)) * 100), toPct, anim.lvAfter - anim.lvBefore) : expBar((c.exp / need) * 100, toPct, after.lv - c.lv)}
        <div class="gl sm"><span>획득 경험치</span><b class="${gain ? 'up' : ''}">+${gain}</b></div>
      </div>
      <div class="grp" style="padding:0;margin:2px 0 0"><b>강화 재료</b><span>봉투를 골라 수량을 정하세요</span></div>
      <div class="pn mats">${rows}</div>
    </div>
    <div class="form-foot"><button class="btn2" style="flex:1" data-act="tr-max" ${full ? 'disabled' : ''}>최대치로</button><button class="btn2" style="flex:1" data-act="tr-reset" ${gain ? '' : 'disabled'}>초기화</button>
      <button class="btn" style="flex:2" data-act="tr-go" ${gain && !full ? '' : 'disabled'}>${icon('trending-up')}강화하기</button></div>
  </section>`;
}

export function promoteScreen(ctx) {
  const { state, ui } = ctx;
  const id = state.chars[ui.charId] ? ui.charId : HERO_ID;
  const c = charView(state, id);
  const pr = promoInfo(state, id);
  const justNow = ui.promoFx === id;
  if (pr.max) {
    return `<section class="screen sub-screen">${hdr('진급', c)}<div class="sc-body"><div class="pn promo-done${justNow ? ' pop' : ''}"><img class="px" src="${c.sprite}" alt=""><b>${TIERS[c.tier].name}</b><span class="sb">최고 단계예요. 레벨 상한 ${levelCap(c.tier)}</span></div></div>
      <div class="form-foot"><button class="btn2" style="flex:1" data-act="back-char">돌아가기</button></div></section>`;
  }
  const nextStats = charStats(id, c.lv, state.rank, pr.next.id);
  const slots = Array.from({ length: pr.need }, (_, i) => `<span class="slot${i < pr.have ? ' on' : ''}"><img class="pxi" src="${PROMO_KINDS[pr.kind].img}" alt=""></span>`).join('');
  return `<section class="screen sub-screen">
    ${hdr('진급', c)}
    <div class="sc-body scroll-y">
      <div class="pn evo">
        <div class="ev now"><img class="px" src="${c.sprite}" alt=""><b>${TIERS[pr.tier].name}</b><small>Lv.${c.lv} / ${pr.cap}</small></div>
        <div class="arrow">${icon('chevron-right')}${icon('chevron-right')}</div>
        <div class="ev nxt"><img class="px" src="${c.sprite}" alt=""><b>${pr.next.name}</b><small>상한 Lv.${levelCap(pr.next.id)}</small></div>
      </div>
      ${statCompare(c.stats, nextStats).replace('class="cmp"', 'class="cmp pn"')}
      <div class="grp" style="padding:0;margin:2px 0 0"><b>진급 조건</b><span>두 가지를 모두 채우세요</span></div>
      <div class="pn cond">
        <div class="cd ${pr.lvOk ? 'ok' : ''}"><span class="ck">${icon(pr.lvOk ? 'check' : 'minus')}</span><div style="flex:1"><b>${TIERS[pr.tier].name} 레벨 상한 도달</b><small>Lv.${c.lv} / ${pr.cap}</small></div></div>
        <div class="cd ${pr.have >= pr.need ? 'ok' : ''}"><span class="ck">${icon(pr.have >= pr.need ? 'check' : 'minus')}</span><div style="flex:1"><b>${esc(c.name)}의 ${PROMO_KINDS[pr.kind].label} ${pr.need}개</b><small>보유 ${pr.have} / ${pr.need}</small></div></div>
        <div class="slots10">${slots}</div>
      </div>
      <button class="btn2" data-act="goto-year" data-id="${id}" style="min-height:44px">${icon('swords')}${esc(c.name)}의 연말결산 가기 · ${pr.kind === 'coin' ? 'NORMAL' : 'HARD'}에서 획득</button>
    </div>
    <div class="form-foot"><button class="btn" style="flex:1" data-act="promote" data-id="${id}" ${pr.can ? '' : 'disabled'}>${icon('arrow-up')}${pr.next.name}으로 진급</button></div>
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
        <div><span class="eyebrow">LV.${stage.lv} · ${stageLabel(stage)}</span><div class="n">${esc(stage.name)}</div></div>
        <div class="pw"><div class="l">${esc(stage.title)}</div></div>
      </div>
      <div class="sg">
        ${statRow('heart', 'HP', stage.hp)}${statRow('sword', '공격력', stage.atk)}
        ${statRow('shield', '방어력', stage.def)}${statRow('footprints', '행동력', stage.agi)}
        ${statRow('skull', '유형', stage.exam ? '시험관' : '일반')}${statRow('gift', '영입', stage.final ? esc(CHARS[stage.charId].name) : '없음')}
      </div>
      ${skillCards(stage.skills)}
      <button class="btn" data-act="to-form" data-id="${stage.id}" ${locked ? 'disabled' : ''}>${icon(locked ? 'lock' : 'swords')}${locked ? '이전 스테이지를 먼저 깨세요' : '도전하기'}</button>
    </div>
  </section>`;
}

// ---- 가방 / 회사 ----
const bagTile = (key, n, extra = '') => {
  const it = itemInfo(key);
  return `<button class="bt${n > 0 ? '' : ' zero'}" data-act="bag-item" data-key="${key}" aria-label="${esc(it.name)} ${n}개"><img class="pxi" src="${it.img}" alt=""><span class="n">${n}</span><span class="nm">${esc(it.name)}</span>${extra}</button>`;
};

export function bagScreen(ctx) {
  const { state } = ctx;
  const own = (k) => state.items[k] ?? 0;
  const promoKeys = Object.keys(state.items).filter((k) => (k.startsWith('coin:') || k.startsWith('trophy:')) && state.items[k] > 0);
  const sec = (title, sub, body) => `<div class="grp"><b>${title}</b><span>${sub}</span></div><div class="bgrid">${body}</div>`;
  return `<section class="screen">
    <div class="page-head"><h1>가방</h1><span>아이템</span></div>
    <div class="page-body scroll-y">
      ${sec('지원 아이템', '전투 중 사용 · 행동 소모 없음', Object.keys(ITEMS).map((k) => bagTile(k, own(k))).join(''))}
      ${sec('강화 아이템', '캐릭터 경험치', Object.keys(GROWTH).map((k) => bagTile(k, own(k))).join(''))}
      ${sec('진급 아이템', '연말결산 클리어로 획득', promoKeys.length ? promoKeys.map((k) => bagTile(k, own(k))).join('') : '<div class="sb" style="grid-column:1/-1;padding:6px 2px">아직 없어요. 이벤트의 연말결산을 클리어해 보세요.</div>')}
      <div class="pn item-row" style="opacity:.7;margin-top:12px"><div class="ic">${icon('lock')}</div>
        <div style="flex:1;min-width:0"><div class="nm">장비</div><div class="sb">무기, 옷, 소품 장착은 아직 준비 중이에요.</div></div></div>
    </div>
  </section>`;
}

// 아이템 상세: 강화봉투는 캐릭터를 골라 바로 쓸 수 있다.
export function bagItemSheet(ctx, key) {
  const { state } = ctx;
  const it = itemInfo(key), n = state.items[key] ?? 0;
  let action = '';
  if (GROWTH[key]) {
    action = `<div class="sub">누구에게 쓸까요?</div>` + Object.keys(state.chars).map((id) => {
      const c = charView(state, id);
      return `<button class="opt" data-act="use-growth" data-item="${key}" data-id="${id}" data-from="bag" ${n <= 0 || c.lv >= levelCap(c.tier) ? 'disabled' : ''}>
        <div class="th" style="width:44px;height:44px"><img class="px" src="${c.sprite}" alt="" style="width:100%;height:100%;object-fit:contain"></div>
        <div class="tx"><b>${c.name}</b><small>Lv.${c.lv}${c.lv >= levelCap(c.tier) ? ' · MAX' : ` · ${c.exp} / ${expForNext(c.lv)}`}</small></div></button>`;
    }).join('');
  } else if (it.promo) action = '<div class="sub">캐릭터 화면의 진급 칸에서 사용해요.</div>';
  else action = '<div class="sub">전투 편성에서 고르면 전투 중에 쓸 수 있어요.</div>';
  return `<div class="sheet" role="dialog" aria-label="${esc(it.name)}"><div class="sh-item"><img class="pxi" src="${it.img}" alt=""><div><h2>${esc(it.name)}</h2><div class="sb">보유 ${n}개</div></div></div>
    <div class="pn" style="padding:12px;font-size:14px;line-height:1.6">${esc(it.desc)}</div>${action}<button class="btn2" data-act="close-overlay">닫기</button></div>`;
}

// ---- 결과 (팝업이 아니라 별도 화면) ----
export function resultScreen(ctx) {
  const { state, ui } = ctx;
  const r = ui.result;
  const stage = stageById(r.stageId);
  const win = r.result === 'win';
  const art = win ? CHARS[HERO_ID].art : stage.art;
  const next = stage.event ? null : ZONES[0].stages[ZONES[0].stages.indexOf(stage) + 1];
  const canNext = win && next && isStageUnlocked(state, next);
  const rewards = win ? `
    <div class="res-grid"><div class="pn"><div class="l">월급</div><div class="v">${icon('wallet')}+${num(r.gold)}</div></div>
      <div class="pn"><div class="l">경험치</div><div class="v">${icon('trending-up')}+${r.exp}</div></div>
      ${Object.entries(r.items).map(([k, n]) => { const it = itemInfo(k); return `<div class="pn drop"><img class="pxi" src="${it.img}" alt=""><div><div class="l">${esc(it.name)}</div><div class="v">+${n}</div></div></div>`; }).join('')}</div>
    ${r.newAlly ? `<div class="pn newally"><div class="ph"><img src="${CHARS[r.newAlly].art}" alt=""></div><div style="flex:1;min-width:0"><span class="eyebrow">NEW 동료</span><div style="font-size:16px;font-weight:800">${CHARS[r.newAlly].name}</div><div class="sb">${CHARS[r.newAlly].dept} · ${esc(CHARS[r.newAlly].title)}</div></div>${icon('gift')}</div>` : ''}
    ${r.promoted ? `<div class="pn promo"><div style="display:flex;align-items:center;gap:8px"><span class="eyebrow">PROMOTION</span></div><div style="font-size:18px;font-weight:800">대리 승진!</div><div class="sb">${esc(stage.name)}의 시험을 통과했어요. 사원 → 대리</div><div class="row2"><span class="dep on">HP +30</span><span class="dep on">공격력 +4</span><span class="dep on">방어력 +3</span><span class="dep on">보너스 +${num(r.promotionBonus)}</span></div><div class="sb">${icon('lock', 'sm')} 기획팀은 다음 단계에서 열려요 (준비 중)</div></div>` : ''}
    <div style="display:flex;justify-content:space-between;align-items:baseline;margin-top:2px"><b style="font-size:13px">파티 경험치</b><span class="sb">전원 균등 +${r.exp}</span></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${r.chars.map((x) => {
      const c = CHARS[x.id];
      const up = x.lvAfter > x.lvBefore;
      const to = Math.min(100, (x.expAfter / expForNext(x.lvAfter)) * 100);
      const from = Math.min(100, (x.expBefore / expForNext(x.lvBefore)) * 100);
      return `<div class="rrow"><div class="av"><img src="${c.art}" alt=""></div><div class="rt2"><div class="t"><span>${c.name}</span><em>+${x.gain}</em></div>${expBar(from, to, x.lvAfter - x.lvBefore)}<small>${up ? `Lv.${x.lvBefore} → Lv.${x.lvAfter} 레벨 업!` : `Lv.${x.lvAfter}`}</small></div></div>`;
    }).join('')}</div>`
    : `<div class="pn" style="padding:12px;font-size:13px;line-height:1.5;color:var(--mu)">쓴 아이템은 돌아오지 않아요. 같은 팀으로 다시 도전하거나, 편성을 바꿔서 도전해 보세요.</div>`;
  return `<section class="screen">
    <div class="res-top"><img class="cover" src="${art}" alt="" style="object-position:50% 12%${win ? '' : ';filter:grayscale(.8) brightness(.6)'}"><div class="fade"></div>
      <div class="c"><span class="eyebrow">${win ? 'VICTORY' : 'DEFEAT'}</span><h1>${win ? '승리!' : '쓰러졌어요'}</h1>${win ? stars(r.stars) : '<span class="sb" style="font-size:13px">조합을 바꿔서 다시 도전해 보세요.</span>'}<span class="sb">${stageLabel(stage)} · ${esc(stage.name)} · ${r.turns}턴</span></div></div>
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
