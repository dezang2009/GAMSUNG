// 전투 화면 컨트롤러. 엔진(game/battle.js)이 돌려준 이벤트를 순서대로 연출한다.
import { icon, stars } from './icons.js';
import { HERO, ITEMS, ALL_STAGES } from '../data/stages.js';
import { createBattle, playerAction, autoChoose, skillState, enrage } from '../game/battle.js';
import { heroView, applyBattleResult, isStageUnlocked } from '../game/progress.js';
import { openOverlay, closeOverlay, toast } from './modal.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const STAT = { atk: '공격력', def: '방어력', agi: '행동력' };
const REASON = {
  mp: 'MP가 부족해요', cd: '아직 쓸 수 없어요', once: '이번 전투에서 이미 썼어요',
  item: '아이템이 없어요', stunned: '지금은 행동할 수 없어요',
};

export class BattleView {
  constructor(ctx, stage, seed) {
    this.ctx = ctx;
    this.stage = stage;
    this.hero = heroView(ctx.state);
    this.b = createBattle({ hero: this.hero, stage, items: ctx.state.items, seed });
    this.busy = false;
    this.auto = false;
    this.speed = 1;
    this.dead = false;
    this.logLines = [];
  }

  html() {
    const { stage, hero } = this;
    return `<section class="screen" id="battle">
      <div class="battle-art" id="b-art">
        <img class="cover" src="${stage.art}" alt="${esc(stage.name)}" style="object-position:50% 12%">
        <div class="fade"></div>
        <div class="chips"><span class="chip">영업팀 ${stage.floor}F · ${stage.exam ? '승진 시험' : '스테이지'}</span><span class="chip" id="b-round">턴 1</span></div>
        <div class="title">
          <div class="n">${esc(stage.name)}</div>
          <div class="s">Lv.${stage.lv}</div>
        </div>
        <div class="hpwrap">
          <div class="intentrow"><span class="intent" id="b-intent"></span><span class="idesc" id="b-intent-desc"></span></div>
          <div class="top"><span style="color:var(--mu)">HP</span><div class="tags" id="b-etags"></div><b id="b-ehp-t"></b></div>
          <div class="bar"><i id="b-ehp" style="background:var(--hp)"></i></div>
        </div>
      </div>
      <div class="pn logbox" aria-live="polite"><span class="k">LOG</span><div class="t" id="b-log"></div></div>
      <div class="pn pcard" id="b-pcard">
        <img class="sp px" src="${hero.sprite}" alt="${hero.name}">
        <div class="rows">
          <div class="sr">${icon('heart')}<div class="bar"><i id="b-php" style="background:var(--hp)"></i></div><b id="b-php-t"></b></div>
          <div class="sr">${icon('zap')}<div class="bar"><i id="b-pmp" style="background:var(--mp)"></i></div><b id="b-pmp-t"></b></div>
          <div class="tags" id="b-ptags"></div>
        </div>
        <img class="sp px" src="${stage.sprite}" alt="" style="opacity:.92">
      </div>
      <div class="acts">
        <div class="grid">
          <button class="at main" data-act="b-attack" id="b-btn-attack">${icon('sword')}공격<small>기본 공격</small></button>
          <button class="at" data-act="b-skills" id="b-btn-skill">${icon('sparkles')}스킬<small>3가지</small></button>
          <button class="at" data-act="b-guard" id="b-btn-guard">${icon('shield')}방어<small>받는 피해 절반</small></button>
          <button class="at" data-act="b-items" id="b-btn-item">${icon('coffee')}아이템<small id="b-item-sm"></small></button>
        </div>
        <div class="subacts">
          <button class="pill" data-act="b-auto" id="b-auto" aria-pressed="false">${icon('bot')}자동 전투</button>
          <button class="pill" data-act="b-speed" id="b-speed">${icon('fast-forward')}배속 x1</button>
          <button class="pill" data-act="b-flee">${icon('door-open')}퇴근(도망)</button>
        </div>
      </div>
    </section>`;
  }

  mount() {
    const q = (id) => document.getElementById(id);
    this.el = {
      art: q('b-art'), round: q('b-round'), intent: q('b-intent'), intentDesc: q('b-intent-desc'),
      ehp: q('b-ehp'), ehpT: q('b-ehp-t'), etags: q('b-etags'),
      php: q('b-php'), phpT: q('b-php-t'), pmp: q('b-pmp'), pmpT: q('b-pmp-t'), ptags: q('b-ptags'),
      log: q('b-log'), pcard: q('b-pcard'), itemSm: q('b-item-sm'),
      btns: [...document.querySelectorAll('#battle .acts .at')],
      auto: q('b-auto'), speedBtn: q('b-speed'),
    };
    this.say(`${this.stage.name}이(가) 앞을 가로막는다!`);
    this.paint({ ph: this.b.player.hp, pm: this.b.player.mp, eh: this.b.enemy.hp, em: this.b.enemy.mp });
    this.meta();
  }

  destroy() { this.dead = true; }

  // ---- 화면 갱신 ----
  paint(s) {
    const { b, el } = this;
    el.php.style.width = `${(s.ph / b.player.maxHp) * 100}%`;
    el.phpT.textContent = `${s.ph}/${b.player.maxHp}`;
    el.pmp.style.width = `${(s.pm / b.player.maxMp) * 100}%`;
    el.pmpT.textContent = `${s.pm}/${b.player.maxMp}`;
    el.ehp.style.width = `${(s.eh / b.enemy.maxHp) * 100}%`;
    el.ehpT.textContent = `${s.eh} / ${b.enemy.maxHp}`;
  }

  tagsFor(actor, isPlayer) {
    const t = [];
    for (const e of actor.effects) {
      const net = e.mods.reduce((a, m) => a + m.pct, 0);
      t.push(`<span class="tag ${net >= 0 ? 'buff' : 'debuff'}">${e.mods.map((m) => `${STAT[m.stat]} ${m.pct > 0 ? '+' : ''}${m.pct}%`).join(' ')} · ${e.turns}턴</span>`);
    }
    for (const d of actor.dots) t.push(`<span class="tag debuff">지속 피해 ${d.dmg} · ${d.turns}턴</span>`);
    if (isPlayer && actor.stunned) t.push('<span class="tag debuff">행동 불능</span>');
    return t.join('');
  }

  meta() {
    const { b, el, stage } = this;
    el.round.textContent = `턴 ${b.round}`;
    const it = b.intent;
    const stun = Boolean(it.stun);
    el.intent.className = `intent${stun ? ' stun' : ''}`;
    el.intent.innerHTML = `${icon(it.icon)}다음 행동 · ${esc(it.name)}`;
    el.intentDesc.textContent = it.desc;
    const rage = Math.round(enrage(b) * 100);
    el.etags.innerHTML = this.tagsFor(b.enemy, false) + (rage ? `<span class="tag debuff">초조함 공격력 +${rage}%</span>` : '');
    el.ptags.innerHTML = this.tagsFor(b.player, true) + (b.player.guard ? '<span class="tag buff">방어 중</span>' : '');
    const coffee = b.items.coffee ?? 0, tonic = b.items.tonic ?? 0;
    el.itemSm.textContent = `커피 ${coffee} · 박카스 ${tonic}`;
    this.setButtons(!this.busy && !b.over && !b.player.stunned);
    void stage;
  }

  setButtons(on) {
    for (const bt of this.el.btns) bt.disabled = !on;
    for (const id of ['b-btn-attack', 'b-btn-skill', 'b-btn-guard', 'b-btn-item']) document.getElementById(id).disabled = !on;
  }

  say(text) {
    this.logLines.push(text);
    this.logLines = this.logLines.slice(-3);
    const last = this.logLines.length - 1;
    this.el.log.innerHTML = this.logLines.map((l, i) => `<div class="${i === last ? '' : 'old'}">${esc(l)}</div>`).join('');
  }

  floatText(target, text, kind = '', sub = '') {
    const host = target === 'enemy' ? this.el.art : this.el.pcard;
    const f = document.createElement('div');
    f.className = `float ${kind}`;
    f.innerHTML = `${esc(text)}${sub ? `<small>${sub}</small>` : ''}`;
    if (target === 'enemy') { f.style.right = '22px'; f.style.top = '52%'; }
    else { f.style.left = '14px'; f.style.top = '-6px'; f.style.fontSize = '30px'; }
    host.appendChild(f);
    setTimeout(() => f.remove(), 1000);
  }

  delay(ms) { return new Promise((r) => setTimeout(r, ms / this.speed)); }

  // ---- 진행 ----
  async act(action) {
    if (this.busy || this.b.over || this.dead) return;
    const r = playerAction(this.b, action);
    if (!r.ok) { if (r.reason !== 'over') toast(REASON[r.reason] ?? '지금은 할 수 없어요'); return; }
    this.busy = true;
    this.setButtons(false);
    let lastPhase = null;
    for (const ev of r.events) {
      if (this.dead) return;
      if (lastPhase && ev.phase !== lastPhase) await this.delay(260);
      lastPhase = ev.phase;
      this.paint(ev.s);
      this.say(ev.text);
      if (ev.type === 'dmg' && ev.target === 'enemy') {
        this.floatText('enemy', `−${ev.amount}`, ev.crit ? 'crit' : '', ev.crit ? 'CRITICAL' : '');
        this.el.art.classList.remove('shake'); void this.el.art.offsetWidth; this.el.art.classList.add('shake');
      } else if (ev.type === 'dmg' && ev.target === 'player') {
        this.floatText('player', `−${ev.amount}`, ev.crit ? 'crit' : '');
        this.el.pcard.classList.remove('flash'); void this.el.pcard.offsetWidth; this.el.pcard.classList.add('flash');
      } else if (ev.type === 'heal' && ev.amount) {
        this.floatText('player', `+${ev.amount}`, 'heal');
      } else if (ev.type === 'mp' && ev.target === 'player' && ev.amount) {
        this.floatText('player', `${ev.amount > 0 ? '+' : '−'}${Math.abs(ev.amount)}`, 'mp');
      }
      await this.delay(ev.type === 'dmg' ? 560 : 420);
    }
    if (this.dead) return;
    this.busy = false;
    this.meta();
    if (this.b.over) { await this.delay(450); if (!this.dead) this.finish(); return; }
    if (this.b.player.stunned) { await this.delay(500); return this.act({ type: 'skip' }); }
    if (this.auto) { await this.delay(350); if (!this.dead && this.auto) this.act(autoChoose(this.b)); }
  }

  handle(act, el) {
    switch (act) {
      case 'b-attack': return this.act({ type: 'attack' });
      case 'b-guard': return this.act({ type: 'guard' });
      case 'b-skills': return this.openSkills();
      case 'b-items': return this.openItems();
      case 'b-skill': closeOverlay(); return this.act({ type: 'skill', id: el.dataset.id });
      case 'b-item': closeOverlay(); return this.act({ type: 'item', id: el.dataset.id });
      case 'b-auto':
        this.auto = !this.auto;
        this.el.auto.classList.toggle('on', this.auto);
        this.el.auto.setAttribute('aria-pressed', String(this.auto));
        if (this.auto && !this.busy && !this.b.over) this.act(autoChoose(this.b));
        return;
      case 'b-speed':
        this.speed = this.speed === 1 ? 2 : 1;
        this.el.speedBtn.innerHTML = `${icon('fast-forward')}배속 x${this.speed}`;
        this.el.speedBtn.classList.toggle('on', this.speed === 2);
        return;
      case 'b-flee': return this.flee();
      default:
    }
  }

  openSkills() {
    if (this.busy || this.b.over) return;
    const rows = HERO.skills.map((s) => {
      const st = skillState(this.b, s);
      const cost = s.cost ? `MP ${s.cost}` : '무료';
      return `<button class="opt" data-act="b-skill" data-id="${s.id}" ${st.usable ? '' : 'disabled'}>
        <div class="ic">${icon(s.icon)}</div>
        <div class="tx"><b>${esc(s.name)}</b><small>${esc(s.desc)}</small></div>
        <div class="r ${st.usable ? '' : 'no'}">${st.usable ? cost : esc(st.reason)}</div></button>`;
    }).join('');
    openOverlay(`<div class="sheet" role="dialog" aria-label="스킬"><h2>스킬</h2><div class="sub">현재 MP ${this.b.player.mp}</div>${rows}<button class="btn2" data-act="close-overlay">닫기</button></div>`);
  }

  openItems() {
    if (this.busy || this.b.over) return;
    const rows = Object.values(ITEMS).map((it) => {
      const n = this.b.items[it.id] ?? 0;
      return `<button class="opt" data-act="b-item" data-id="${it.id}" ${n > 0 ? '' : 'disabled'}>
        <div class="ic">${icon(it.icon)}</div>
        <div class="tx"><b>${esc(it.name)}</b><small>${esc(it.desc)}</small></div>
        <div class="r ${n > 0 ? '' : 'no'}">${n}개</div></button>`;
    }).join('');
    openOverlay(`<div class="sheet" role="dialog" aria-label="아이템"><h2>아이템</h2>${rows}<button class="btn2" data-act="close-overlay">닫기</button></div>`);
  }

  flee() {
    if (this.busy || this.dead) return;
    openOverlay(`<div class="modal" role="dialog" aria-label="퇴근"><div class="result-head"><h2>퇴근할까요?</h2><span style="color:var(--mu);font-size:13px">도망치면 보상은 없고, 쓴 아이템도 돌아오지 않아요.</span></div>
      <div class="btns"><button class="btn2" data-act="close-overlay">계속 싸우기</button><button class="btn" data-act="b-flee-ok">퇴근</button></div></div>`, { center: true });
  }

  confirmFlee() {
    closeOverlay();
    this.dead = true;
    this.b.over = 'flee';
    applyBattleResult(this.ctx.state, this.stage, this.b);
    this.ctx.save();
    this.ctx.go('stage');
  }

  // ---- 결과 ----
  finish() {
    const { ctx, stage, b } = this;
    const sum = applyBattleResult(ctx.state, stage, b);
    ctx.save();
    this.summary = sum;
    const win = sum.result === 'win';
    const rewards = win ? `
      <div class="rw">${icon('trending-up')}<span>경험치</span><b>+${sum.exp}</b></div>
      <div class="rw">${icon('wallet')}<span>월급</span><b>+${sum.gold.toLocaleString('ko-KR')}</b></div>
      ${sum.items.coffee ? `<div class="rw">${icon('coffee')}<span>커피</span><b>+${sum.items.coffee}</b></div>` : ''}
      ${sum.levelUps.map((lv) => `<div class="rw lv">${icon('award')}<span>레벨 업!</span><b>Lv.${lv}</b></div>`).join('')}`
      : `<div class="rw">${icon('frown')}<span>다음에는 더 단단히 준비해서 오세요.</span></div>`;
    const next = ALL_STAGES[ALL_STAGES.indexOf(stage) + 1];
    const canNext = win && next && next.id.startsWith('sales') && isStageUnlocked(ctx.state, next);
    const primary = win
      ? (canNext ? `<button class="btn" data-act="b-next" data-id="${next.id}">다음 스테이지</button>` : `<button class="btn" data-act="b-retry">${sum.promoted ? '계속' : '다시 도전'}</button>`)
      : '<button class="btn" data-act="b-retry">다시 도전</button>';
    const el = openOverlay(`<div class="modal" role="dialog" aria-label="결과">
      <div class="result-head"><h2>${win ? '승리!' : '쓰러졌어요'}</h2>${win ? stars(sum.stars) : ''}
        <span style="color:var(--mu);font-size:13px">${esc(stage.name)} · ${stage.floor}F</span></div>
      <div class="result-body">${rewards}</div>
      <div class="btns"><button class="btn2" data-act="b-result-stage">스테이지로</button>${primary}</div></div>`, { center: true });
    el.dataset.dismiss = 'no';
  }

  showPromotion() {
    const hero = heroView(this.ctx.state);
    const el = openOverlay(`<div class="modal" role="dialog" aria-label="승진">
      <div class="promo-art"><img class="cover" src="${HERO.art}" alt="" style="object-position:50% 8%"><div class="fade"></div></div>
      <div class="result-head" style="padding-top:0"><span class="eyebrow">PROMOTION</span><h2>대리 승진!</h2>
        <span style="color:var(--mu);font-size:13px;line-height:1.5">박영희 팀장의 시험을 통과했어요.<br>사원 → 대리</span></div>
      <div class="result-body">
        <div class="rw">${icon('heart')}<span>HP</span><b>+30</b></div>
        <div class="rw">${icon('sword')}<span>공격력</span><b>+4</b></div>
        <div class="rw">${icon('shield')}<span>방어력</span><b>+3</b></div>
        <div class="rw">${icon('wallet')}<span>승진 보너스</span><b>+10,000</b></div>
        <div class="rw" style="opacity:.8">${icon('lock')}<span>기획팀은 다음 단계에서 열려요 (준비 중)</span></div>
        <div class="sb" style="text-align:center">현재 ${hero.rank.name} · Lv.${hero.level} · 전투력 ${hero.power}</div></div>
      <div class="btns"><button class="btn" data-act="b-promo-ok">확인</button></div></div>`, { center: true });
    el.dataset.dismiss = 'no';
  }

  handleResult(act, el) {
    switch (act) {
      case 'b-flee-ok': return this.confirmFlee();
      case 'b-result-stage': closeOverlay(); if (this.summary?.promoted) return this.showPromotion(); return this.ctx.go('stage');
      case 'b-promo-ok': closeOverlay(); return this.ctx.go('stage');
      case 'b-next': closeOverlay(); if (this.summary?.promoted) { this.afterPromo = el.dataset.id; return this.showPromotion(); } return this.ctx.startBattle(el.dataset.id);
      case 'b-retry': closeOverlay(); if (this.summary?.promoted) return this.showPromotion(); return this.ctx.startBattle(this.stage.id);
      default:
    }
  }
}
