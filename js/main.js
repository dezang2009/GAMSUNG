import { spriteSvg } from './ui/icons.js';
import { loadState, saveState, defaultState, currentStage, isStageUnlocked, normalizeTeam, autoFormation, useGrowthItem, promoteChar, trainChar, maxCounts } from './game/progress.js';
import { GROWTH } from './data/items.js';
import { playBars } from './ui/anim.js';
import { watchFocus } from './ui/focus.js';
import { HERO_ID, CHARS } from './data/characters.js';
import { stageById } from './data/stages.js';
import {
  homeScreen, stageScreen, characterScreen, monsterScreen, bagScreen, formationScreen, resultScreen,
  navHtml, skillSheet, settingsSheet, slotPickerSheet, itemPickSheet, traitSheet, bagItemSheet, trainScreen, promoteScreen, yearSheet, hhSheet, hhHubSheet, yearHubSheet, charCardSheet,
} from './ui/screens.js';
import { BattleView } from './ui/battleView.js';
import { openOverlay, closeOverlay, toast } from './ui/modal.js';

const app = document.getElementById('app');
const storage = (() => { try { return window.localStorage; } catch { return null; } })();
const params = new URLSearchParams(location.search);
let seedCounter = params.has('seed') ? Number(params.get('seed')) : null;

const state = loadState(storage);
const ui = { screen: 'home', zone: 'main', expAnim: null, cardMenu: false, train: {}, promoFx: null, selected: state.selected, monsterId: null, charId: HERO_ID, formStage: null, form: null, result: null };
let battle = null;

const ctx = { state, ui, save: () => saveState(storage, state), go, startBattle, toast };

const SCREENS = {
  home: homeScreen, stage: stageScreen, character: characterScreen, monster: monsterScreen,
  bag: bagScreen, train: trainScreen, promote: promoteScreen, formation: formationScreen, result: resultScreen,
};
const NAV_SCREENS = new Set(['home', 'stage', 'character', 'bag']);

function applyTheme() {
  document.documentElement.dataset.theme = state.theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', state.theme === 'dark' ? '#0E0C0A' : '#F4F1EA');
}

// 화면 전환 방향: 하위 화면으로 들어가면 오른쪽에서, 돌아오면 왼쪽에서, 탭 이동은 페이드+살짝 이동
const DEPTH = { home: 0, stage: 0, character: 0, bag: 0, monster: 1, formation: 1, train: 1, promote: 1, battle: 2, result: 3 };
let enterAnim = null;
let navShown = null;
function render() {
  const s = ui.screen;
  const html = s === 'battle' ? battle.html() : SCREENS[s](ctx);
  const view = document.getElementById('view');
  const prevEl = enterAnim ? view.firstElementChild : null;
  const ghost = prevEl && !matchMedia('(prefers-reduced-motion: reduce)').matches ? prevEl.cloneNode(true) : null;
  view.innerHTML = html;
  if (enterAnim) {
    view.firstElementChild?.setAttribute('data-enter', enterAnim);
    if (ghost) { ghost.classList.add('ghost'); ghost.removeAttribute('data-enter'); view.appendChild(ghost); ghost.addEventListener('animationend', () => ghost.remove(), { once: true }); setTimeout(() => ghost.remove(), 500); }
    enterAnim = null;
  }
  playBars(view);
  const navKey = NAV_SCREENS.has(s) ? s : '';
  if (navKey !== navShown) { document.getElementById('navwrap').innerHTML = navKey ? navHtml(s) : ''; navShown = navKey; }
  if (s === 'battle') battle.mount();
  if (s === 'stage') centerSelected();
}

function centerSelected() {
  const list = document.getElementById('stage-list');
  const sel = list?.querySelector('.row.sel');
  if (list && sel) list.scrollTop += sel.getBoundingClientRect().top - list.getBoundingClientRect().top - (list.clientHeight - sel.clientHeight) / 2;
}

function go(screen) {
  const a = DEPTH[ui.screen] ?? 0, b = DEPTH[screen] ?? 0;
  if (screen !== ui.screen) enterAnim = b > a ? 'forward' : b < a ? 'back' : 'tab';
  if (ui.screen === 'battle') { battle?.destroy(); battle = null; }
  closeOverlay();
  ui.screen = screen;
  if (screen === 'stage') { if (!stageById(ui.selected)?.event) ui.selected = state.selected; ui.zone = stageById(ui.selected)?.event ? 'event' : 'main'; }
  render();
}

function openFormation(stageId) {
  const stage = stageById(stageId);
  if (!stage || !isStageUnlocked(state, stage)) { toast('이전 스테이지를 먼저 깨야 해요'); return; }
  ui.formStage = stageId;
  ui.form = JSON.parse(JSON.stringify(normalizeTeam(state, state.team)));
  go('formation');
}

function startBattle(stageId) {
  const stage = stageById(stageId);
  if (!stage || !isStageUnlocked(state, stage)) { toast('이전 스테이지를 먼저 깨야 해요'); return; }
  closeOverlay();
  battle?.destroy();
  if (!stage.event) state.selected = stage.id;
  ui.selected = stage.id;
  ctx.save();
  battle = new BattleView(ctx, stage, seedCounter == null ? undefined : seedCounter++);
  ui.screen = 'battle';
  render();
}

function resetGame() {
  const keep = state.theme;
  Object.keys(state).forEach((k) => delete state[k]);
  Object.assign(state, defaultState(), { theme: keep });
  ui.selected = state.selected; ui.charId = HERO_ID;
  ctx.save();
  applyTheme();
  closeOverlay();
  go('home');
}

function refreshForm() { render(); }
const afterFormChange = () => { ui.form = normalizeTeam(state, ui.form); };

const BATTLE_ACTS = new Set(['b-decide', 'b-autoassign', 'b-item', 'b-item-target', 'b-auto', 'b-speed', 'b-flee', 'b-flee-ok']);

app.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const act = el.dataset.act;

  if (BATTLE_ACTS.has(act) && battle) {
    battle.handle(act, el);
    return;
  }
  switch (act) {
    case 'nav': go(el.dataset.to); break;
    case 'close-overlay': closeOverlay(); break;
    case 'to-form': openFormation(el.dataset.id); break;
    case 'start-battle':
      state.team = normalizeTeam(state, ui.form);
      ctx.save();
      startBattle(el.dataset.id);
      break;
    case 'start-battle-now': startBattle(el.dataset.id); break;
    case 'pick-stage': {
      const list = document.getElementById('stage-list');
      const top = list?.scrollTop ?? 0;
      ui.selected = el.dataset.id; if (!stageById(el.dataset.id).event) { state.selected = el.dataset.id; ctx.save(); }
      render();
      const nl = document.getElementById('stage-list');
      if (nl) nl.scrollTop = top;
      break;
    }
    case 'zone-tab': {
      ui.zone = el.dataset.zone;
      ui.selected = ui.zone === 'event' ? 'ev-growth' : state.selected;
      render();
      break;
    }
    case 'monster': ui.monsterId = el.dataset.id; go('monster'); break;
    case 'back-stage': go('stage'); break;
    case 'skill-info': {
      const skills = stageById(ui.monsterId).skills;
      openOverlay(skillSheet(skills[Number(el.dataset.i)]));
      break;
    }
    case 'pick-char': ui.charId = el.dataset.id; ui.expAnim = null; ui.cardMenu = false; openOverlay(charCardSheet(ctx, ui.charId, false)); break;
    case 'card-growth': ui.cardMenu = !ui.cardMenu; openOverlay(charCardSheet(ctx, el.dataset.id, ui.cardMenu)); break;
    case 'hh-hub': openOverlay(hhHubSheet(ctx)); break;
    case 'year-hub': openOverlay(yearHubSheet(ctx)); break;
    case 'hh-pick': openOverlay(hhSheet(ctx, el.dataset.char)); break;
    case 'bag-item': openOverlay(bagItemSheet(ctx, el.dataset.key)); break;
    case 'use-growth': {
      const r = useGrowthItem(state, el.dataset.item, el.dataset.id);
      if (!r) { toast('지금은 쓸 수 없어요'); break; }
      ctx.save();
      ui.charId = el.dataset.id; ui.expAnim = r;
      const fromBag = el.dataset.from === 'bag';
      if (fromBag) { closeOverlay(); ui.screen = 'character'; enterAnim = 'tab'; }
      render();
      toast(`${CHARS[r.id].name} 경험치 +${GROWTH[el.dataset.item].exp}${r.lvAfter > r.lvBefore ? ` · Lv.${r.lvAfter} 레벨 업!` : ''}`);
      break;
    }
    case 'open-train': ui.charId = el.dataset.id; ui.train = {}; ui.expAnim = null; go('train'); break;
    case 'open-promote': ui.charId = el.dataset.id; ui.promoFx = null; go('promote'); break;
    case 'back-char': ui.expAnim = null; go('character'); break;
    case 'tr-step': {
      const k = el.dataset.item, d = Number(el.dataset.d);
      ui.train[k] = Math.max(0, Math.min(state.items[k] ?? 0, (ui.train[k] ?? 0) + d));
      render();
      break;
    }
    case 'tr-max': ui.train = maxCounts(state, ui.charId); render(); break;
    case 'tr-reset': ui.train = {}; render(); break;
    case 'tr-go': {
      const r = trainChar(state, ui.charId, ui.train);
      if (!r) { toast('지금은 강화할 수 없어요'); break; }
      ctx.save(); ui.train = {};
      ui.expAnim = r;
      render();
      toast(r.lvAfter > r.lvBefore ? `Lv.${r.lvBefore} → Lv.${r.lvAfter} 레벨 업!` : `경험치 +${r.gain}`);
      break;
    }
    case 'promote':
      if (promoteChar(state, el.dataset.id)) { ctx.save(); ui.promoFx = el.dataset.id; render(); toast(`${CHARS[el.dataset.id].name} 진급 완료!`); }
      break;
    case 'goto-year':
      ui.zone = 'event'; ui.selected = `ev-year-${el.dataset.id}-normal`; go('stage');
      break;
    case 'year-pick': openOverlay(yearSheet(ctx, el.dataset.char)); break;
    case 'trait-info': openOverlay(traitSheet(el.dataset.id)); break;

    // ---- 편성 ----
    case 'slot': openOverlay(slotPickerSheet(ctx, Number(el.dataset.i))); break;
    case 'slot-set': {
      const i = Number(el.dataset.i), id = el.dataset.id, slots = ui.form.slots;
      const from = slots.indexOf(id);
      const old = slots[i];
      if (from >= 0) slots[from] = old ?? null;
      slots[i] = id;
      afterFormChange(); closeOverlay(); refreshForm();
      break;
    }
    case 'slot-clear': {
      const i = Number(el.dataset.i);
      const only = ui.form.slots.filter(Boolean).length === 1;
      if (only) { toast('최소 한 명은 출전해야 해요'); break; }
      ui.form.slots[i] = null; afterFormChange(); closeOverlay(); refreshForm();
      break;
    }
    case 'set-leader': ui.form.leader = el.dataset.id; closeOverlay(); refreshForm(); break;
    case 'auto-form': {
      const t = autoFormation(state);
      ui.form = JSON.parse(JSON.stringify({ ...t, items: ui.form.items }));
      refreshForm(); toast('이웃 특성이 가장 많이 이어지게 배치했어요');
      break;
    }
    case 'item-pick': openOverlay(itemPickSheet(ctx)); break;
    case 'item-toggle': {
      const id = el.dataset.id, it = ui.form.items;
      const at = it.indexOf(id);
      if (at >= 0) it.splice(at, 1);
      else if (it.length >= 2) { toast('아이템은 2종까지만 고를 수 있어요'); break; }
      else it.push(id);
      openOverlay(itemPickSheet(ctx)); refreshForm();
      break;
    }

    // ---- 설정 ----
    case 'settings': openOverlay(settingsSheet(state)); break;
    case 'theme':
      state.theme = el.dataset.v; ctx.save(); applyTheme();
      openOverlay(settingsSheet(state));
      break;
    case 'reset':
      openOverlay(`<div class="modal" role="dialog" aria-label="초기화"><div class="result-head"><h2>처음부터 다시 할까요?</h2><span style="color:var(--mu);font-size:13px">레벨, 월급, 동료, 클리어 기록이 모두 사라져요.</span></div>
        <div class="btns"><button class="btn2" data-act="close-overlay">취소</button><button class="btn" data-act="reset-ok">초기화</button></div></div>`, { center: true });
      break;
    case 'reset-ok': resetGame(); break;
    default:
  }
});

// ---- 뒤로가기(안드로이드 하드웨어 버튼 / 브라우저 뒤로) ----
// 팝업이 열려 있으면 닫고, 하위 화면이면 한 단계 위로, 전투 중이면 퇴근 확인, 홈에서는 두 번 눌러 종료.
const BACK_PARENT = { monster: 'stage', formation: 'stage', result: 'stage', train: 'character', promote: 'character', stage: 'home', character: 'home', bag: 'home' };
let lastHomeBack = 0;
function handleBack() {
  if (document.getElementById('overlay')) { closeOverlay(); return 'handled'; }
  const s = ui.screen;
  if (s === 'battle') { battle?.askFlee(); return 'handled'; }
  if (s === 'train' || s === 'promote') ui.expAnim = null;
  if (BACK_PARENT[s]) { go(BACK_PARENT[s]); return 'handled'; }
  const now = Date.now();
  if (now - lastHomeBack < 2000) return 'exit';
  lastHomeBack = now;
  toast('뒤로가기를 한 번 더 누르면 종료돼요');
  return 'handled';
}
const capApp = window.Capacitor?.Plugins?.App;
if (capApp?.addListener) {
  capApp.addListener('backButton', () => { if (handleBack() === 'exit') capApp.exitApp(); });
} else {
  // 브라우저: 안전 칸을 하나 더 쌓아 두고 뒤로가기를 가로챈다
  history.replaceState({ base: true }, '');
  history.pushState({ guard: true }, '');
  window.addEventListener('popstate', () => {
    if (handleBack() === 'exit') return; // 더 뒤로 가면 브라우저가 알아서 떠난다
    history.pushState({ guard: true }, '');
  });
}

// 전체화면: 브라우저는 사용자 입력이 있어야 허용하므로 첫 터치에서 켠다 (앱/설치형은 이미 전체화면이라 무시됨).
function enterFullscreen() {
  const el = document.documentElement;
  try {
    if (!document.fullscreenElement && el.requestFullscreen) el.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
    screen.orientation?.lock?.('portrait').catch(() => {});
  } catch { /* 지원하지 않는 환경은 무시 */ }
}
document.addEventListener('pointerup', enterFullscreen, { once: true });

app.innerHTML = `${spriteSvg()}<div class="view" id="view"></div><div id="navwrap"></div>`;
applyTheme();
render();
watchFocus(app);
void currentStage; void CHARS;
window.__gamsung = { ctx, get battle() { return battle; } }; // 개발/검증용 접근점
