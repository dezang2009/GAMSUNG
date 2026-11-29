import { spriteSvg } from './ui/icons.js';
import { loadState, saveState, defaultState, currentStage, isStageUnlocked, normalizeTeam, autoFormation } from './game/progress.js';
import { HERO_ID, CHARS } from './data/characters.js';
import { stageById } from './data/stages.js';
import {
  homeScreen, stageScreen, characterScreen, monsterScreen, bagScreen, companyScreen, formationScreen, resultScreen,
  navHtml, skillSheet, settingsSheet, slotPickerSheet, itemPickSheet, traitSheet,
} from './ui/screens.js';
import { BattleView } from './ui/battleView.js';
import { openOverlay, closeOverlay, toast } from './ui/modal.js';

const app = document.getElementById('app');
const storage = (() => { try { return window.localStorage; } catch { return null; } })();
const params = new URLSearchParams(location.search);
let seedCounter = params.has('seed') ? Number(params.get('seed')) : null;

const state = loadState(storage);
const ui = { screen: 'home', selected: state.selected, monsterId: null, charId: HERO_ID, formStage: null, form: null, result: null };
let battle = null;

const ctx = { state, ui, save: () => saveState(storage, state), go, startBattle, toast };

const SCREENS = {
  home: homeScreen, stage: stageScreen, character: characterScreen, monster: monsterScreen,
  bag: bagScreen, company: companyScreen, formation: formationScreen, result: resultScreen,
};
const NAV_SCREENS = new Set(['home', 'stage', 'character', 'bag', 'company']);

function applyTheme() {
  document.documentElement.dataset.theme = state.theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', state.theme === 'dark' ? '#0E0C0A' : '#F4F1EA');
}

function render() {
  const s = ui.screen;
  const html = s === 'battle' ? battle.html() : SCREENS[s](ctx);
  document.getElementById('view').innerHTML = html;
  document.getElementById('navwrap').innerHTML = NAV_SCREENS.has(s) ? navHtml(s) : '';
  if (s === 'battle') battle.mount();
  if (s === 'stage') centerSelected();
}

function centerSelected() {
  const list = document.getElementById('stage-list');
  const sel = list?.querySelector('.row.sel');
  if (list && sel) list.scrollTop = sel.offsetTop - list.clientHeight / 2 + sel.clientHeight / 2;
}

function go(screen) {
  if (ui.screen === 'battle') { battle?.destroy(); battle = null; }
  closeOverlay();
  ui.screen = screen;
  if (screen === 'stage') ui.selected = state.selected;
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
  state.selected = stage.id;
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

const BATTLE_ACTS = new Set(['b-stop', 'b-item', 'b-item-target', 'b-auto', 'b-speed', 'b-flee', 'b-flee-ok']);

// 게이지는 터치한 순간에 멈춰야 하므로 pointerdown으로 받는다.
app.addEventListener('pointerdown', (e) => {
  const el = e.target.closest('[data-act="b-stop"]');
  if (el && !el.disabled && battle && ui.screen === 'battle') { e.preventDefault(); battle.handle('b-stop', el); }
});

app.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const act = el.dataset.act;

  if (BATTLE_ACTS.has(act) && battle) {
    if (act === 'b-stop') return; // pointerdown에서 처리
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
      ui.selected = el.dataset.id; state.selected = el.dataset.id; ctx.save();
      render();
      const nl = document.getElementById('stage-list');
      if (nl) nl.scrollTop = top;
      break;
    }
    case 'monster': ui.monsterId = el.dataset.id; go('monster'); break;
    case 'back-stage': go('stage'); break;
    case 'zone-locked':
      toast(el.dataset.zone === 'planning' && state.unlocked.planning ? '기획팀은 다음 단계에서 열려요 (준비 중)' : '승진 시험을 통과하면 열려요');
      break;
    case 'skill-info': {
      const skills = stageById(ui.monsterId).skills;
      openOverlay(skillSheet(skills[Number(el.dataset.i)]));
      break;
    }
    case 'pick-char': ui.charId = el.dataset.id; render(); break;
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

app.innerHTML = `${spriteSvg()}<div class="view" id="view"></div><div id="navwrap"></div>`;
applyTheme();
render();
void currentStage; void CHARS;
window.__gamsung = { ctx, get battle() { return battle; } }; // 개발/검증용 접근점
