// 전투 화면 컨트롤러. 엔진(game/battle.js)이 돌려준 이벤트를 순서대로 연출한다.
// 공격은 게이지 미니게임: 움직이는 바를 초록 구간에서 멈춘다. 판정은 터치(pointerdown) 순간에 한다.
import { icon } from './icons.js';
import { ITEMS } from '../data/items.js';
import { CHARS, TRAITS } from '../data/characters.js';
import { createBattle, act, autoChoose, prepareAttack, judge, actor, flee, enrage } from '../game/battle.js';
import { applyBattleResult } from '../game/progress.js';
import { GROUPS } from '../game/party.js';
import { openOverlay, closeOverlay, toast } from './modal.js';
import { esc } from './screens.js';
import { ZONE_NAME } from '../data/stages.js';

const STAT = { atk: '공격력', def: '방어력', agi: '행동력' };
const JTEXT = { perfect: 'PERFECT', good: 'GOOD', miss: 'MISS' };

export class BattleView {
  constructor(ctx, stage, seed) {
    this.ctx = ctx;
    this.stage = stage;
    const { state } = ctx;
    this.b = createBattle({ team: state.team, chars: state.chars, stage, items: state.items, rank: state.rank, seed });
    this.busy = false; this.auto = false; this.speed = 1; this.dead = false;
    this.log = [];
    this.shownField = null;
    this.raf = 0; this.phase = 0; this.lastT = 0; this.params = null; this.stopped = false;
    this.forceJudge = null; // 테스트용
  }

  // ---- 뼈대 ----
  html() {
    const { stage } = this;
    return `<section class="screen" id="battle">
      <div class="battle-art" id="b-art">
        <img class="cover" src="${stage.art}" alt="${esc(stage.name)}" style="object-position:50% 12%">
        <div class="fade"></div>
        <div class="chips"><span class="chip">${stage.event ? '이벤트' : `${ZONE_NAME} ${stage.floor}F · ${stage.exam ? '승진 시험' : '스테이지'}`}</span><span class="chip" id="b-turn"></span></div>
        <div class="hpwrap">
          <div class="namerow"><span class="en">${esc(stage.name)}</span><span class="el">Lv.${stage.lv}</span></div>
          <div class="intentrow"><span class="intent" id="b-intent"></span></div>
          <div class="top"><span style="color:var(--mu)">HP</span><div class="tags" id="b-etags"></div><b id="b-ehp-t"></b></div>
          <div class="bar"><i id="b-ehp" style="background:var(--hp)"></i></div>
        </div>
      </div>
      <div class="pn logbox" aria-live="polite" style="min-height:48px"><span class="k">LOG</span><div class="t" id="b-log"></div></div>
      <div class="field" id="b-field"></div>
      <div class="gauge-wrap" id="b-gwrap"></div>
      <div class="bench" id="b-bench"></div>
    </section>`;
  }

  mount() {
    const q = (id) => document.getElementById(id);
    this.el = { art: q('b-art'), turn: q('b-turn'), intent: q('b-intent'), ehp: q('b-ehp'), ehpT: q('b-ehp-t'), etags: q('b-etags'),
      log: q('b-log'), field: q('b-field'), gwrap: q('b-gwrap'), bench: q('b-bench') };
    this.say(`${this.stage.name}이(가) 앞을 가로막는다!`);
    this.refresh();
  }
  destroy() { this.dead = true; cancelAnimationFrame(this.raf); }

  say(text) {
    this.log.push(text); this.log = this.log.slice(-2);
    const last = this.log.length - 1;
    this.el.log.innerHTML = this.log.map((l, i) => `<div class="${i === last ? '' : 'old'}">${esc(l)}</div>`).join('');
  }

  // ---- 그리기 ----
  tagsFor(who) {
    const t = [];
    for (const e of who.effects) {
      const net = e.mods.reduce((a, m) => a + m.pct, 0);
      t.push(`<span class="tag ${net >= 0 ? 'buff' : 'debuff'}">${e.mods.map((m) => `${STAT[m.stat]} ${m.pct > 0 ? '+' : ''}${Math.round(m.pct)}%`).join(' ')} · ${e.turns}턴</span>`);
    }
    return t.join('');
  }

  intentText() {
    const { b } = this;
    const { act: a, target } = b.intent;
    let to = '';
    if (a.kind !== 'buffSelf') to = target === 'all' ? ' → 출전 전원' : target != null ? ` → ${b.members[target].name}` : '';
    return `${icon(a.icon)}다음 행동 · ${esc(a.name)}${to}`;
  }

  fieldHtml(s) {
    const { b } = this;
    const fieldSlots = s ? s.f : b.field;
    const done = (slot) => { const q = s ? s.q : b.queue[0]; const order = fieldSlots; return q == null ? true : order.indexOf(slot) < order.indexOf(q); };
    return fieldSlots.map((slot) => {
      const m = b.members[slot];
      const hp = s ? s.m[slot] : m.hp;
      const isCur = (s ? s.q : b.queue[0]) === slot && !b.over;
      const cls = `${isCur ? ' act' : ''}${m.down ? ' down' : done(slot) && !isCur && !b.over ? ' done' : ''}`;
      const tag = m.down ? '쓰러짐' : isCur ? '공격 차례' : m.stunned ? '행동 불능' : done(slot) ? '행동 완료' : '대기';
      const fx = this.traitChips(m);
      return `<div class="fcard${cls}" data-slot="${slot}"><img src="${CHARS[m.id].art}" alt=""><div class="sh"></div><span class="tag2">${tag}</span>
        ${slot === b.leaderSlot ? `<span class="crown">${icon('crown')}</span>` : ''}${fx}
        <div class="meta">${esc(m.name)}<div class="bar"><i data-hp style="width:${Math.max(0, (hp / m.maxHp) * 100)}%;background:var(--hp)"></i></div></div></div>`;
    }).join('');
  }

  traitChips(m) {
    const act = m.traits.filter((t) => this.linkedNow(m, t));
    const eff = m.effects.map((e) => `<i class="${e.mods.some((x) => x.pct < 0) ? 'bad' : 'good'}">${esc(e.label)}</i>`);
    const tr = act.slice(0, 3).map((t) => `<i>${esc(TRAITS[t].name)}</i>`);
    if (!tr.length && !eff.length) return '';
    return `<div class="fx">${tr.join('')}${eff.join('')}</div>`;
  }
  linkedNow(m, t) {
    const b = this.b;
    return [m.slot - 1, m.slot + 1].some((s) => {
      if (Math.floor(s / 3) !== Math.floor(m.slot / 3)) return false;
      const n = b.members[s]; return n && !n.down && n.traits.includes(t) && m.traits.includes(t);
    });
  }

  benchHtml() {
    const { b } = this;
    const bench = b.members.filter((m) => m && !b.field.includes(m.slot));
    const next = GROUPS[b.turn % 2].filter((s) => b.members[s] && !b.members[s].down).length ? '다음 조' : '대기';
    if (!bench.length) return `<span class="l">파티 ${b.members.filter(Boolean).length}명 · 출전 중</span><span class="sp"></span>${this.autoBtn()}`;
    return `<span class="l">${next}</span>${bench.map((m) => `<div class="bt${m.down ? ' down' : ''}"><img src="${CHARS[m.id].art}" alt="${esc(m.name)}"><i style="width:${(m.hp / m.maxHp) * 100}%"></i></div>`).join('')}<span class="sp"></span>${this.autoBtn()}`;
  }
  autoBtn() {
    return `<button class="pill${this.auto ? ' on' : ''}" data-act="b-auto" aria-pressed="${this.auto}">${icon('bot')}자동</button><button class="pill${this.speed === 2 ? ' on' : ''}" data-act="b-speed">${icon('fast-forward')}x${this.speed}</button><button class="pill" data-act="b-flee">${icon('door-open')}퇴근</button>`;
  }

  gaugeHtml() {
    const { b } = this;
    const m = actor(b);
    if (b.over || !m) return '';
    const p = this.params;
    const idx = b.field.length - b.queue.length + 1;
    const items = Object.keys(b.itemStart).map((id) => {
      const n = b.items[id] ?? 0, it = ITEMS[id];
      return `<button class="itbtn" data-act="b-item" data-id="${id}" ${n > 0 && !this.auto ? '' : 'disabled'}><img class="pxi" src="${it.img}" alt=""><span>${it.name}<small>${n}회</small></span></button>`;
    }).join('');
    const pad = Object.keys(b.itemStart).length < 2 ? '<span class="itbtn" style="visibility:hidden"></span>'.repeat(2 - Object.keys(b.itemStart).length) : '';
    return `<div class="gauge-top"><b>${esc(m.name)}의 ${m.stunned ? '차례' : '공격'}</b><span>${idx} / ${b.field.length} · 초록 구간에서 멈추세요</span></div>
      <div class="gauge" id="b-gauge"><div class="z1" style="left:${p.good[0] * 100}%;width:${(p.good[1] - p.good[0]) * 100}%"></div><div class="z2" style="left:${p.perfect[0] * 100}%;width:${(p.perfect[1] - p.perfect[0]) * 100}%"></div><div class="mk" id="b-mk" style="left:0%"></div></div>
      <div class="btnrow"><button class="btn" id="b-stop" data-act="b-stop" ${this.auto ? 'disabled' : ''}>${icon('target')}멈추기</button>${items}${pad}</div>`;
  }

  paintHp(s) {
    const { b, el } = this;
    el.ehp.style.width = `${(s.e / b.enemy.maxHp) * 100}%`;
    el.ehpT.textContent = `${s.e} / ${b.enemy.maxHp}`;
    el.field.querySelectorAll('.fcard').forEach((c) => {
      const slot = Number(c.dataset.slot), m = b.members[slot];
      const bar = c.querySelector('[data-hp]');
      if (bar && s.m[slot] != null) bar.style.width = `${Math.max(0, (s.m[slot] / m.maxHp) * 100)}%`;
    });
  }

  currentSnap() { const b = this.b; return { m: b.members.map((m) => (m ? m.hp : null)), e: b.enemy.hp, f: [...b.field], turn: b.turn, q: b.queue[0] ?? null }; }

  refresh() {
    const { b, el } = this;
    const s = this.currentSnap();
    el.turn.innerHTML = `${icon('users')}${b.field.length && b.field[0] < 3 ? 'A' : 'B'}조 출전 · 턴 ${b.turn}`;
    el.intent.className = `intent${b.intent.act.stun ? ' stun' : ''}`;
    el.intent.innerHTML = this.intentText();
    const rage = Math.round(enrage(b) * 100);
    el.etags.innerHTML = this.tagsFor(b.enemy) + (rage ? `<span class="tag debuff">초조함 공격력 +${rage}%</span>` : '');
    el.field.innerHTML = this.fieldHtml(null);
    el.bench.innerHTML = this.benchHtml();
    this.shownField = s.f.join(',');
    this.paintHp(s);
    if (b.over) { el.gwrap.innerHTML = ''; return; }
    this.params = prepareAttack(b);
    el.gwrap.innerHTML = this.gaugeHtml();
    this.startGauge();
  }

  // ---- 게이지 ----
  startGauge() {
    cancelAnimationFrame(this.raf);
    this.phase = 0; this.lastT = performance.now(); this.stopped = false;
    if (this.auto) return;
    const tick = (t) => {
      if (this.dead || this.stopped || this.busy || document.getElementById('overlay')) { this.lastT = t; if (!this.dead && !this.stopped) this.raf = requestAnimationFrame(tick); return; }
      this.phase += (t - this.lastT) / this.params.period; this.lastT = t;
      const mk = document.getElementById('b-mk');
      if (mk) mk.style.left = `${this.pos() * 100}%`;
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }
  pos() { const p = this.phase % 1; return p < 0.5 ? p * 2 : (1 - p) * 2; }

  stop() {
    if (this.busy || this.stopped || this.b.over || this.auto) return;
    // pointerdown 시점의 위치를 그대로 쓴다.
    const now = performance.now();
    this.phase += (now - this.lastT) / this.params.period; this.lastT = now;
    const pos = this.pos();
    this.stopped = true;
    cancelAnimationFrame(this.raf);
    const jd = this.forceJudge ?? judge(this.params, pos);
    const gauge = document.getElementById('b-gauge');
    const mk = document.getElementById('b-mk');
    if (mk) mk.style.left = `${pos * 100}%`;
    if (gauge) gauge.insertAdjacentHTML('beforeend', `<div class="jt">${JTEXT[jd]}</div>`);
    this.perform({ type: 'attack', judge: jd }, 380);
  }

  // ---- 진행 ----
  delay(ms) { return new Promise((r) => setTimeout(r, ms / this.speed)); }

  async perform(action, pre = 0) {
    if (this.busy || this.b.over || this.dead) return;
    const r = act(this.b, action);
    if (!r.ok) { toast('지금은 할 수 없어요'); this.stopped = false; this.startGauge(); return; }
    this.busy = true;
    cancelAnimationFrame(this.raf);
    if (pre) await this.delay(pre);
    let lastShown = this.shownField;
    for (const ev of r.events) {
      if (this.dead) return;
      const f = ev.s.f.join(',');
      if (f !== lastShown) {
        lastShown = f;
        this.el.field.innerHTML = this.fieldHtml(ev.s);
        await this.delay(200);
      }
      this.paintHp(ev.s);
      this.say(ev.text);
      this.animate(ev);
      await this.delay(ev.type === 'dmg' ? 520 : 380);
    }
    if (this.dead) return;
    this.busy = false;
    this.refresh();
    if (this.b.over) { await this.delay(500); if (!this.dead) this.finish(); return; }
    if (this.auto) { await this.delay(350); if (!this.dead && this.auto && !this.busy) this.perform(autoChoose(this.b)); }
  }

  animate(ev) {
    const card = (slot) => this.el.field.querySelector(`.fcard[data-slot="${slot}"]`);
    if (ev.type === 'dmg' && ev.target === 'enemy') {
      this.floatOn(this.el.art, `−${ev.amount}`, ev.crit || ev.judge === 'perfect' ? 'crit' : '', ev.crit ? 'CRITICAL' : ev.judge === 'perfect' ? 'PERFECT' : '', { right: '20px', top: '38%' });
      this.el.art.classList.remove('shake'); void this.el.art.offsetWidth; this.el.art.classList.add('shake');
    } else if (ev.type === 'dmg') {
      const c = card(ev.target); if (c) { this.floatOn(c, `−${ev.amount}`, '', '', { left: '8px', top: '8px', small: true }); c.classList.remove('flash'); void c.offsetWidth; c.classList.add('flash'); }
    } else if (ev.type === 'heal' && ev.amount) {
      const c = card(ev.target); if (c) this.floatOn(c, `+${ev.amount}`, 'heal', '', { left: '8px', top: '8px', small: true });
    } else if (ev.type === 'dodge') {
      const c = card(ev.target); if (c) this.floatOn(c, 'MISS', 'mp', '', { left: '8px', top: '8px', small: true });
    }
    if (ev.trait) { const c = card(ev.target); if (c) { c.classList.remove('flash'); void c.offsetWidth; c.classList.add('flash'); } }
  }

  floatOn(host, text, kind, sub, pos) {
    const f = document.createElement('div');
    f.className = `float ${kind}`;
    f.innerHTML = `${esc(text)}${sub ? `<small>${sub}</small>` : ''}`;
    Object.assign(f.style, { right: pos.right, left: pos.left, top: pos.top });
    if (pos.small) f.style.fontSize = '24px';
    host.appendChild(f);
    setTimeout(() => f.remove(), 1000);
  }

  // ---- 입력 ----
  handle(actName, el) {
    switch (actName) {
      case 'b-stop': return this.stop();
      case 'b-item': return this.useItem(el.dataset.id);
      case 'b-item-target': closeOverlay(); return this.perform({ type: 'item', id: el.dataset.id, target: Number(el.dataset.slot) });
      case 'b-auto':
        this.auto = !this.auto;
        this.refresh();
        if (this.auto && !this.busy && !this.b.over) this.perform(autoChoose(this.b));
        return;
      case 'b-speed': this.speed = this.speed === 1 ? 2 : 1; this.el.bench.innerHTML = this.benchHtml(); return;
      case 'b-flee': return this.askFlee();
      case 'b-flee-ok': return this.confirmFlee();
      default:
    }
  }

  useItem(id) {
    if (this.busy || this.b.over) return;
    const it = ITEMS[id];
    if ((this.b.items[id] ?? 0) <= 0) return toast('남은 횟수가 없어요');
    if (it.target === 'group') return this.perform({ type: 'item', id });
    const rows = this.b.field.map((s) => this.b.members[s]).filter((m) => !m.down).map((m) => `
      <button class="opt" data-act="b-item-target" data-id="${id}" data-slot="${m.slot}">
        <div class="th" style="width:44px;height:44px"><img src="${CHARS[m.id].art}" alt="" style="width:100%;height:100%;object-fit:cover;object-position:50% 6%;border-radius:8px"></div>
        <div class="tx"><b>${esc(m.name)}</b><small>HP ${m.hp} / ${m.maxHp}</small></div></button>`).join('');
    openOverlay(`<div class="sheet" role="dialog" aria-label="${it.name} 대상"><h2>${it.name}</h2><div class="sub">${esc(it.desc)} 누구에게 쓸까요? (쓴 뒤에도 공격할 수 있어요)</div>${rows}<button class="btn2" data-act="close-overlay">취소</button></div>`);
  }

  askFlee() {
    if (this.busy || this.dead) return;
    openOverlay(`<div class="modal" role="dialog" aria-label="퇴근"><div class="result-head"><h2>퇴근할까요?</h2><span style="color:var(--mu);font-size:13px">도망치면 보상은 없고, 쓴 아이템도 돌아오지 않아요.</span></div>
      <div class="btns"><button class="btn2" data-act="close-overlay">계속 싸우기</button><button class="btn" data-act="b-flee-ok">퇴근</button></div></div>`, { center: true });
  }
  confirmFlee() {
    closeOverlay();
    this.dead = true; cancelAnimationFrame(this.raf);
    flee(this.b);
    applyBattleResult(this.ctx.state, this.stage, this.b);
    this.ctx.save();
    this.ctx.go('stage');
  }

  // ---- 결과: 별도 화면으로 ----
  finish() {
    const { ctx, stage, b } = this;
    const sum = applyBattleResult(ctx.state, stage, b);
    ctx.save();
    ctx.ui.result = sum;
    ctx.go('result');
  }
}
