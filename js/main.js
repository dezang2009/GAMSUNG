import { spriteSvg } from './ui/icons.js';
import { loadState, saveState, defaultState, currentStage, isStageUnlocked } from './game/progress.js';
import { HERO, stageById } from './data/stages.js';
import { homeScreen, stageScreen, characterScreen, monsterScreen, bagScreen, companyScreen, navHtml, skillSheet, settingsSheet } from './ui/screens.js';
import { BattleView } from './ui/battleView.js';
import { openOverlay, closeOverlay, toast } from './ui/modal.js';

const app = document.getElementById('app');
const storage = (() => { try { return window.localStorage; } catch { return null; } })();
const params = new URLSearchParams(location.search);
let seedCounter = params.has('seed') ? Number(params.get('seed')) : null;

const state = loadState(storage);
const ui = { screen: 'home', selected: state.selected, monsterId: null };
let battle = null;

const ctx = {
  state, ui,
  save: () => saveState(storage, state),
  go, startBattle, toast,
};

const SCREENS = {
  home: homeScreen, stage: stageScreen, character: characterScreen,
  monster: monsterScreen, bag: bagScreen, company: companyScreen,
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

function startBattle(stageId) {
  const stage = stageById(stageId);
  if (!stage || !isStageUnlocked(state, stage)) { toast('이전 스테이지를 먼저 깨야 해요'); return; }
  closeOverlay();
  battle?.destroy();
  state.selected = stage.id;
  battle = new BattleView(ctx, stage, seedCounter == null ? undefined : seedCounter++);
  ui.screen = 'battle';
  render();
}

function resetGame() {
  const keep = state.theme;
  Object.keys(state).forEach((k) => delete state[k]);
  Object.assign(state, defaultState(), { theme: keep });
  ui.selected = state.selected;
  ctx.save();
  applyTheme();
  closeOverlay();
  go('home');
}

const BATTLE_RESULT_ACTS = new Set(['b-flee-ok', 'b-result-stage', 'b-promo-ok', 'b-next', 'b-retry']);

app.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const act = el.dataset.act;

  if (act.startsWith('b-') && battle) {
    if (BATTLE_RESULT_ACTS.has(act)) battle.handleResult(act, el); else battle.handle(act, el);
    return;
  }
  switch (act) {
    case 'nav': go(el.dataset.to); break;
    case 'close-overlay': closeOverlay(); break;
    case 'start-current': startBattle(currentStage(state).id); break;
    case 'start-stage': startBattle(el.dataset.id); break;
    case 'pick-stage': {
      const list = document.getElementById('stage-list');
      const top = list?.scrollTop ?? 0;
      ui.selected = el.dataset.id;
      state.selected = el.dataset.id;
      ctx.save();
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
      const skills = el.dataset.who === 'hero' ? HERO.skills : stageById(ui.monsterId).skills;
      openOverlay(skillSheet(skills[Number(el.dataset.i)]));
      break;
    }
    case 'settings': openOverlay(settingsSheet(state)); break;
    case 'theme':
      state.theme = el.dataset.v; ctx.save(); applyTheme();
      openOverlay(settingsSheet(state));
      break;
    case 'reset':
      openOverlay(`<div class="modal" role="dialog" aria-label="초기화"><div class="result-head"><h2>처음부터 다시 할까요?</h2><span style="color:var(--mu);font-size:13px">레벨, 월급, 클리어 기록이 모두 사라져요.</span></div>
        <div class="btns"><button class="btn2" data-act="close-overlay">취소</button><button class="btn" data-act="reset-ok">초기화</button></div></div>`, { center: true });
      break;
    case 'reset-ok': resetGame(); break;
    default:
  }
});

// 첫 화면
app.innerHTML = `${spriteSvg()}<div class="view" id="view"></div><div id="navwrap"></div>`;
applyTheme();
render();
window.__gamsung = { ctx, get battle() { return battle; } }; // 개발/검증용 접근점
