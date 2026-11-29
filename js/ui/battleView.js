// 전투 화면 컨트롤러 (주사위 전투). 엔진(game/battle.js)이 돌려준 이벤트를 순서대로 연출한다.
// 흐름: 주사위 3개 굴리기 → 캐릭터 카드로 끌어서(또는 눌러서) 나눠 주기 / 카드를 끌어 자리 바꾸기 → 결정 → 연출.
import { icon } from './icons.js';
import { ITEMS } from '../data/items.js';
import { CHARS, TRAITS } from '../data/characters.js';
import { DICE, describe } from '../data/dice.js';
import { createBattle, act, autoChoose, autoAssign, resolveTurn, moveMember, fieldAlive, flee, enrage } from '../game/battle.js';
import { applyBattleResult } from '../game/progress.js';
import { GROUPS } from '../game/party.js';
import { openOverlay, closeOverlay, toast } from './modal.js';
import { esc } from './screens.js';

const STAT = { atk: '공격력', def: '방어력', agi: '행동력', taken: '받는 피해', vuln: '받는 피해', crit: '치명타', counter: '반사' };
// 주사위 눈 위치(3x3 격자, 1~9)
const PIPS = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
const pipHtml = (v) => `<span class="pips">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<i${PIPS[v].includes(n) ? ' class="on"' : ''}></i>`).join('')}</span>`;

export class BattleView {
  constructor(ctx, stage, seed) {
    this.ctx = ctx;
    this.stage = stage;
    const { state } = ctx;
    this.b = createBattle({ team: state.team, chars: state.chars, stage, items: state.items, rank: state.rank, seed });
    this.busy = false; this.auto = false; this.speed = 1; this.dead = false;
    this.log = [];
    this.phase = 'rolling'; // rolling | assign | resolving
    this.assign = {}; // 멤버 id → 주사위 번호
    this.sel = null;  // 눌러서 고른 주사위
    this.drag = null;
    this.shownDice = null;
    this.shownField = null;
    this.flick = 0;
  }

  // ---- 뼈대 ----
  html() {
    const { stage } = this;
    return `<section class="screen" id="battle">
      <div class="battle-art" id="b-art">
        <img class="cover" src="${stage.art}" alt="${esc(stage.name)}" style="object-position:50% 12%">
        <div class="fade"></div>
        <div class="chips"><span class="chip">${stage.event ? '이벤트' : `${stage.floor}F${stage.exam ? ' · 승진 시험' : ''}`}</span><span class="chip" id="b-turn"></span><span class="chip nextchip" id="b-next"></span></div>
        <div class="hpwrap">
          <div class="namerow"><span class="en">${esc(stage.name)}</span><span class="el">Lv.${stage.lv}</span></div>
          <div class="intentrow"><span class="intent" id="b-intent"></span></div>
          <div class="top"><span style="color:var(--mu)">HP</span><div class="tags" id="b-etags"></div><b id="b-ehp-t"></b></div>
          <div class="bar"><i id="b-ehp" style="background:var(--hp)"></i></div>
        </div>
      </div>
      <div class="pn logbox" aria-live="polite" style="min-height:48px"><span class="k">LOG</span><div class="t" id="b-log"></div></div>
      <div class="field" id="b-field"></div>
      <div class="dice-wrap" id="b-dice"></div>
      <div class="bench" id="b-bench"></div>
    </section>`;
  }

  mount() {
    const q = (id) => document.getElementById(id);
    this.el = { root: q('battle'), art: q('b-art'), turn: q('b-turn'), next: q('b-next'), intent: q('b-intent'), ehp: q('b-ehp'), ehpT: q('b-ehp-t'), etags: q('b-etags'),
      log: q('b-log'), field: q('b-field'), dice: q('b-dice'), bench: q('b-bench') };
    this.onDown = (e) => this.pointerDown(e);
    this.onMove = (e) => this.pointerMove(e);
    this.onUp = (e) => this.pointerUp(e);
    this.el.root.addEventListener('pointerdown', this.onDown);
    window.addEventListener('pointermove', this.onMove);
    window.addEventListener('pointerup', this.onUp);
    window.addEventListener('pointercancel', this.onUp);
    this.say(`${this.stage.name}이(가) 앞을 가로막는다!`);
    this.beginTurn();
  }
  destroy() {
    this.dead = true; clearInterval(this.flick);
    window.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('pointerup', this.onUp);
    window.removeEventListener('pointercancel', this.onUp);
    this.dragCleanup();
  }

  say(text) {
    this.log.push(text); this.log = this.log.slice(-2);
    const last = this.log.length - 1;
    this.el.log.innerHTML = this.log.map((l, i) => `<div class="${i === last ? '' : 'old'}">${esc(l)}</div>`).join('');
  }
  delay(ms) { return new Promise((r) => setTimeout(r, ms / this.speed)); }

  // ---- 그리기 ----
  tagsFor(who) {
    const t = [];
    for (const e of who.effects) {
      const net = e.mods.reduce((a, m) => a + (m.stat === 'taken' ? -m.pct : m.pct), 0);
      t.push(`<span class="tag ${net >= 0 ? 'buff' : 'debuff'}">${e.mods.map((m) => `${STAT[m.stat] ?? m.stat} ${m.pct > 0 ? '+' : ''}${Math.round(m.pct)}%`).join(' ')} · ${e.turns}턴</span>`);
    }
    return t.join('');
  }

  intentText() {
    const { b } = this;
    const { act: a, target } = b.intent;
    let to = '';
    if (a.kind !== 'buffSelf') to = target === 'all' ? ' → 출전 전원' : target != null && b.members[target] ? ` → ${b.members[target].name}` : '';
    return `${icon(a.icon)}다음 행동 · ${esc(a.name)}${to}`;
  }

  faceOfMember(m) {
    const di = this.assign[m.id];
    return di == null ? null : DICE[m.id][this.b.dice[di] - 1];
  }

  fieldHtml(s) {
    const { b } = this;
    const fieldSlots = s ? s.f : b.field;
    const live = !s && this.phase === 'assign';
    return fieldSlots.map((slot) => {
      const m = b.members[slot];
      const hp = s ? s.m[slot] : m.hp;
      const di = this.assign[m.id];
      const face = live ? this.faceOfMember(m) : null;
      const tag = m.down ? '쓰러짐' : m.stunned ? '행동 불능' : face ? face.name : live ? '주사위를 주세요' : '';
      return `<div class="fcard${m.down ? ' down' : ''}${face ? ' has' : ''}" data-slot="${slot}"><img src="${CHARS[m.id].art}" alt=""><div class="sh"></div>
        ${tag ? `<span class="tag2${face ? ' ok' : ''}">${esc(tag)}</span>` : ''}
        ${live && di != null ? `<span class="mini die-s">${pipHtml(b.dice[di])}</span>` : ''}
        ${slot === b.leaderSlot ? `<span class="crown">${icon('crown')}</span>` : ''}${this.traitChips(m)}
        <div class="meta">${esc(m.name)}<div class="bar"><i data-hp style="width:${Math.max(0, (hp / m.maxHp) * 100)}%;background:var(--hp)"></i></div></div></div>`;
    }).join('');
  }

  traitChips(m) {
    const act = m.traits.filter((t) => this.linkedNow(m, t));
    const eff = m.effects.map((e) => `<i class="${e.mods.some((x) => (x.stat === 'taken' ? x.pct > 0 : x.pct < 0)) ? 'bad' : 'good'}">${esc(e.label)}</i>`);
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

  nextHtml() {
    const { b } = this;
    const idx = b.turn % 2; // 다음 턴에 나올 조
    let g = GROUPS[idx].filter((s) => b.members[s] && !b.members[s].down);
    let label = idx ? 'B' : 'A';
    if (!g.length) { g = fieldAlive(b); label = b.field[0] < 3 ? 'A' : 'B'; }
    return `다음 ${label}조 ${g.map((s) => `<img src="${CHARS[b.members[s].id].art}" alt="${esc(b.members[s].name)}">`).join('')}`;
  }

  benchHtml() {
    const { b } = this;
    const items = Object.keys(b.itemStart).map((id) => {
      const n = b.items[id] ?? 0, it = ITEMS[id];
      return `<button class="itbtn" data-act="b-item" data-id="${id}" ${n > 0 && this.phase === 'assign' && !this.busy && !this.auto ? '' : 'disabled'}><img class="pxi" src="${it.img}" alt=""><span>${it.name}<small>${n}회</small></span></button>`;
    }).join('');
    return `<div class="items">${items}</div><span class="sp"></span>
      <button class="pill${this.auto ? ' on' : ''}" data-act="b-auto" aria-pressed="${this.auto}">${icon('bot')}자동</button>
      <button class="pill${this.speed === 2 ? ' on' : ''}" data-act="b-speed" aria-label="배속">${icon('fast-forward')}x${this.speed}</button>
      <button class="pill" data-act="b-flee" aria-label="퇴근">${icon('door-open')}</button>`;
  }

  diceHtml({ rolling = false } = {}) {
    const { b } = this;
    const used = new Set(Object.values(this.assign));
    const alive = fieldAlive(b).length;
    const done = Object.keys(this.assign).length >= alive && alive > 0;
    const dice = b.dice.map((v, i) => `<button class="die${rolling ? ' rolling' : ''}${used.has(i) ? ' used' : ''}${this.sel === i ? ' sel' : ''}" data-i="${i}" style="--dl:${i * 90}ms;--dur:${760 + i * 130}ms;--tw:${i % 2 ? 1 : -1}" aria-label="주사위 ${v}"><span class="cube">${pipHtml(v)}</span></button>`).join('');
    const tip = rolling ? '주사위를 굴리는 중…' : b.tripleNow ? '트리플! 모든 효과 +50%' : alive === 1 ? '주사위 하나를 캐릭터에게 주세요 (나머지는 버려져요)' : '주사위를 캐릭터 카드로 끌어다 놓으세요 · 카드를 끌면 자리가 바뀌어요';
    return `<div class="dice-tray${b.tripleNow && !rolling ? ' triple' : ''}">${dice}</div>
      <div class="dice-tip">${tip}</div>
      <div class="dice-act"><button class="btn2" data-act="b-autoassign" ${rolling || this.phase !== 'assign' || this.auto ? 'disabled' : ''}>${icon('repeat')}자동 배정</button>
        <button class="btn" data-act="b-decide" ${done && this.phase === 'assign' && !this.auto ? '' : 'disabled'}>${icon('swords')}결정</button></div>`;
  }

  paintHp(s) {
    const { b, el } = this;
    el.ehp.style.width = `${Math.max(0, (s.e / b.enemy.maxHp) * 100)}%`;
    el.ehpT.textContent = `${s.e} / ${b.enemy.maxHp}`;
    el.field.querySelectorAll('.fcard').forEach((c) => {
      const slot = Number(c.dataset.slot), m = b.members[slot];
      const bar = c.querySelector('[data-hp]');
      if (bar && s.m[slot] != null) bar.style.width = `${Math.max(0, (s.m[slot] / m.maxHp) * 100)}%`;
    });
  }
  currentSnap() { const b = this.b; return { m: b.members.map((m) => (m ? m.hp : null)), e: b.enemy.hp, f: [...b.field], turn: b.turn }; }

  refreshHeader() {
    const { b, el } = this;
    el.turn.innerHTML = `${icon('users')}${b.field.length && b.field[0] < 3 ? 'A' : 'B'}조 · 턴 ${b.turn}`;
    el.next.innerHTML = this.nextHtml();
    el.intent.className = `intent${b.intent.act.stun ? ' stun' : ''}`;
    el.intent.innerHTML = this.intentText();
    const rage = Math.round(enrage(b) * 100);
    el.etags.innerHTML = this.tagsFor(b.enemy) + (rage ? `<span class="tag debuff">초조함 공격력 +${rage}%</span>` : '');
  }
  refreshField() {
    this.el.field.innerHTML = this.fieldHtml(null);
    this.shownField = this.b.field.join(',');
    this.paintHp(this.currentSnap());
  }
  refreshDice() { this.el.dice.innerHTML = this.diceHtml(); }
  refreshBench() { this.el.bench.innerHTML = this.benchHtml(); }
  refreshAll() { this.refreshHeader(); this.refreshField(); this.refreshDice(); this.refreshBench(); }

  // ---- 턴 시작: 주사위 굴리기 ----
  async beginTurn() {
    if (this.dead || this.b.over) return;
    this.phase = 'rolling'; this.assign = {}; this.sel = null; this.busy = true;
    this.refreshHeader(); this.refreshField(); this.refreshBench();
    // 굴리는 동안 눈이 빠르게 바뀌다가 서서히 멈춘다
    const real = [...this.b.dice];
    this.el.dice.innerHTML = this.diceHtml({ rolling: true });
    const cubes = [...this.el.dice.querySelectorAll('.die .cube')];
    const total = 1000 / this.speed;
    const t0 = performance.now();
    let last = 0;
    clearInterval(this.flick);
    await new Promise((res) => {
      this.flick = setInterval(() => {
        const t = performance.now() - t0;
        if (this.dead) { clearInterval(this.flick); return res(); }
        if (t >= total) { clearInterval(this.flick); return res(); }
        const gap = 60 + 160 * (t / total) ** 2; // 점점 느려짐
        if (t - last < gap) return;
        last = t;
        cubes.forEach((c, i) => { if (t < total - (2 - i) * 120 / this.speed) c.innerHTML = pipHtml(1 + Math.floor(Math.random() * 6)); else c.innerHTML = pipHtml(real[i]); });
      }, 30);
    });
    if (this.dead) return;
    this.phase = 'assign'; this.busy = false;
    this.refreshAll();
    if (this.b.tripleNow) this.say('트리플! 같은 눈 3개 — 모든 효과가 50% 강해져요.');
    if (this.auto) this.autoTurn();
  }

  // ---- 입력: 끌어서 나누기 / 자리 바꾸기 ----
  pointerDown(e) {
    if (this.phase !== 'assign' || this.busy || this.auto) return;
    const die = e.target.closest('.die'), card = e.target.closest('.fcard');
    const src = die ? { kind: 'die', i: Number(die.dataset.i), el: die } : card ? { kind: 'card', slot: Number(card.dataset.slot), el: card } : null;
    if (!src) return;
    this.drag = { src, x0: e.clientX, y0: e.clientY, moved: false, ghost: null };
  }
  pointerMove(e) {
    const d = this.drag;
    if (!d) return;
    if (!d.moved && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) > 8) {
      d.moved = true;
      const g = d.src.el.cloneNode(true);
      g.classList.add('ghost'); g.classList.remove('sel', 'used', 'rolling');
      const r = d.src.el.getBoundingClientRect();
      g.style.width = `${r.width}px`; g.style.height = `${r.height}px`;
      document.body.appendChild(g);
      d.ghost = g; d.w = r.width; d.h = r.height;
      d.src.el.classList.add('lifted');
    }
    if (d.moved) {
      e.preventDefault?.();
      d.ghost.style.transform = `translate(${e.clientX - d.w / 2}px, ${e.clientY - d.h / 2}px) scale(1.08) rotate(${(e.clientX - d.x0) / 25}deg)`;
      this.el.field.querySelectorAll('.fcard.drop').forEach((c) => c.classList.remove('drop'));
      const over = this.cardAt(e.clientX, e.clientY);
      if (over && !(d.src.kind === 'card' && Number(over.dataset.slot) === d.src.slot)) over.classList.add('drop');
    }
  }
  cardAt(x, y) { const el = document.elementFromPoint(x, y); return el ? el.closest('.fcard') : null; }
  dragCleanup() {
    const d = this.drag;
    if (d?.ghost) d.ghost.remove();
    d?.src.el.classList.remove('lifted');
    this.el?.field?.querySelectorAll('.fcard.drop').forEach((c) => c.classList.remove('drop'));
    this.drag = null;
  }
  pointerUp(e) {
    const d = this.drag;
    if (!d) return;
    const over = d.moved ? this.cardAt(e.clientX, e.clientY) : null;
    this.dragCleanup();
    if (this.phase !== 'assign' || this.busy) return;
    if (!d.moved) {
      if (d.src.kind === 'die') { this.sel = this.sel === d.src.i ? null : d.src.i; this.refreshDice(); }
      else if (this.sel != null) this.giveDie(d.src.slot, this.sel);
      else this.openFaces(d.src.slot);
      return;
    }
    if (d.src.kind === 'die' && over) this.giveDie(Number(over.dataset.slot), d.src.i);
    else if (d.src.kind === 'card' && over) {
      const to = Number(over.dataset.slot);
      if (moveMember(this.b, d.src.slot, to)) { this.refreshField(); this.refreshHeader(); this.el.field.querySelectorAll('.fcard').forEach((c) => { c.classList.add('swapped'); setTimeout(() => c.classList.remove('swapped'), 360); }); this.say('자리를 바꿨다. 이웃 특성이 다시 계산돼요.'); }
    }
  }
  giveDie(slot, di) {
    const m = this.b.members[slot];
    if (!m || m.down) return;
    for (const [id, i] of Object.entries(this.assign)) if (i === di) delete this.assign[id]; // 같은 주사위는 한 명에게만
    this.assign[m.id] = di;
    this.sel = null;
    this.refreshField(); this.refreshDice();
  }
  openFaces(slot) {
    const m = this.b.members[slot];
    if (!m) return;
    const cur = this.assign[m.id] != null ? this.b.dice[this.assign[m.id]] : null;
    const rows = DICE[m.id].map((f, i) => `<div class="face${cur === i + 1 ? ' cur' : ''}"><span class="die-s">${pipHtml(i + 1)}</span><div><b>${esc(f.name)}</b><small>${esc(describe(f.fx))}</small></div></div>`).join('');
    openOverlay(`<div class="sheet" role="dialog" aria-label="${esc(m.name)} 주사위 표"><h2>${esc(m.name)} · 눈금별 행동</h2><div class="sub">트리플(같은 눈 3개)이면 효과가 50% 강해져요.</div>${rows}<button class="btn2" data-act="close-overlay">닫기</button></div>`);
  }

  // ---- 진행 ----
  slotAssign() {
    const out = {};
    for (const s of fieldAlive(this.b)) out[s] = this.assign[this.b.members[s].id];
    return out;
  }
  decide() {
    if (this.phase !== 'assign' || this.busy) return;
    const slots = fieldAlive(this.b);
    if (slots.some((s) => this.assign[this.b.members[s].id] == null)) return toast('모든 캐릭터에게 주사위를 나눠 주세요');
    this.resolve();
  }
  autoAssignUi() {
    const a = autoAssign(this.b);
    this.assign = {};
    for (const [s, di] of Object.entries(a)) this.assign[this.b.members[Number(s)].id] = di;
    this.sel = null;
    this.refreshField(); this.refreshDice();
  }
  async autoTurn() {
    if (this.dead || this.b.over || this.phase !== 'assign' || this.busy) return;
    await this.delay(350);
    if (this.dead || !this.auto || this.phase !== 'assign') return;
    const a = autoChoose(this.b);
    if (a.type === 'item') { await this.useItemNow(a.id, a.target); return this.autoTurn(); }
    this.autoAssignUi();
    await this.delay(550);
    if (!this.dead && this.auto && this.phase === 'assign') this.resolve();
  }

  async runEvents(events) {
    let lastShown = this.shownField;
    for (const ev of events) {
      if (this.dead) return;
      const f = ev.s.f.join(',');
      if (f !== lastShown) { lastShown = f; this.el.field.innerHTML = this.fieldHtml(ev.s); await this.delay(200); }
      this.paintHp(ev.s);
      this.say(ev.text);
      this.animate(ev);
      await this.delay(ev.type === 'dmg' ? 520 : ev.type === 'face' ? 480 : 380);
    }
  }

  async resolve() {
    this.phase = 'resolving'; this.busy = true;
    const r = resolveTurn(this.b, this.slotAssign());
    if (!r.ok) { toast('지금은 할 수 없어요'); this.phase = 'assign'; this.busy = false; return; }
    this.refreshDice();
    this.el.dice.innerHTML = '<div class="dice-tip" style="padding:18px 0">행동 중…</div>';
    await this.runEvents(r.events);
    if (this.dead) return;
    this.busy = false;
    if (this.b.over) { await this.delay(500); if (!this.dead) this.finish(); return; }
    this.beginTurn();
  }

  async useItemNow(id, target) {
    const r = act(this.b, { type: 'item', id, target });
    if (!r.ok) { toast('지금은 쓸 수 없어요'); return; }
    this.busy = true;
    await this.runEvents(r.events);
    if (this.dead) return;
    this.busy = false;
    this.refreshHeader(); this.refreshField(); this.refreshDice(); this.refreshBench();
  }

  animate(ev) {
    const card = (slot) => this.el.field.querySelector(`.fcard[data-slot="${slot}"]`);
    if (ev.type === 'face') {
      const c = card(ev.target);
      if (c) { c.classList.remove('flash'); void c.offsetWidth; c.classList.add('flash'); this.floatOn(c, ev.name, 'face', `🎲${ev.die}`.replace('🎲', ''), { left: '6px', top: '44px', small: true }); }
    } else if (ev.type === 'dmg' && ev.target === 'enemy') {
      this.floatOn(this.el.art, `−${ev.amount}`, ev.crit ? 'crit' : '', ev.crit ? 'CRITICAL' : '', { right: '20px', top: '38%' });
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
    if (pos.small) f.style.fontSize = '20px';
    host.appendChild(f);
    setTimeout(() => f.remove(), 1000);
  }

  // ---- 버튼 ----
  handle(actName, el) {
    switch (actName) {
      case 'b-decide': return this.decide();
      case 'b-autoassign': if (this.phase === 'assign' && !this.busy) this.autoAssignUi(); return;
      case 'b-item': return this.useItem(el.dataset.id);
      case 'b-item-target': closeOverlay(); return this.useItemNow(el.dataset.id, Number(el.dataset.slot));
      case 'b-auto':
        this.auto = !this.auto;
        this.refreshDice(); this.refreshBench();
        if (this.auto && this.phase === 'assign' && !this.busy && !this.b.over) this.autoTurn();
        return;
      case 'b-speed': this.speed = this.speed === 1 ? 2 : 1; this.refreshBench(); return;
      case 'b-flee': return this.askFlee();
      case 'b-flee-ok': return this.confirmFlee();
      default:
    }
  }

  useItem(id) {
    if (this.busy || this.b.over || this.phase !== 'assign') return;
    const it = ITEMS[id];
    if ((this.b.items[id] ?? 0) <= 0) return toast('남은 횟수가 없어요');
    if (it.target === 'group') return this.useItemNow(id);
    const rows = fieldAlive(this.b).map((s) => this.b.members[s]).map((m) => `
      <button class="opt" data-act="b-item-target" data-id="${id}" data-slot="${m.slot}">
        <div class="th" style="width:44px;height:44px"><img src="${CHARS[m.id].art}" alt="" style="width:100%;height:100%;object-fit:cover;object-position:50% 6%;border-radius:8px"></div>
        <div class="tx"><b>${esc(m.name)}</b><small>HP ${m.hp} / ${m.maxHp}</small></div></button>`).join('');
    openOverlay(`<div class="sheet" role="dialog" aria-label="${it.name} 대상"><h2>${it.name}</h2><div class="sub">${esc(it.desc)} 누구에게 쓸까요? (턴을 소모하지 않아요)</div>${rows}<button class="btn2" data-act="close-overlay">취소</button></div>`);
  }

  askFlee() {
    if (this.dead) return;
    openOverlay(`<div class="modal" role="dialog" aria-label="퇴근"><div class="result-head"><h2>퇴근할까요?</h2><span style="color:var(--mu);font-size:13px">도망치면 보상은 없고, 쓴 아이템도 돌아오지 않아요.</span></div>
      <div class="btns"><button class="btn2" data-act="close-overlay">계속 싸우기</button><button class="btn" data-act="b-flee-ok">퇴근</button></div></div>`, { center: true });
  }
  confirmFlee() {
    closeOverlay();
    this.dead = true; clearInterval(this.flick);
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
