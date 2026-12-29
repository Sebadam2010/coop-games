// Under the Table: pure rules (no DOM). The host runs one Game; the guest sends the same intents through act().
//   const g = new Game({ floor, rand }); g.on = (type, data) => {}; g.start(); g.step(1/60); g.act(player, { k: 'duck', v: 1 })
import { deck, evaluate, card, rankOf } from '../../kit/cards.js';
import { inReach, shot, SEAT } from './floor.js';
export const RAISE_FROM = 3, BOSS_FROM = 2, STRAY_FROM = 2; // hand numbers at which things first appear in a first run
export const MARKS = {
  cowboy: { name: 'Tex', model: 'mark_cowboy', trait: 'stubborn', tip: 'Never folds' }, heiress: { name: 'Ruby', model: 'mark_heiress', trait: 'nervous', tip: 'Folds to raises' },
  magician: { name: 'Mystico', model: 'boss_magician', trait: 'bluffer', tip: 'Raises on nothing' }, lady: { name: 'Madame Noir', model: 'boss_lady', trait: 'cheat', tip: 'Holds 3 cards' },
};
export const TABLES = [
  { name: 'The Back Room', floor: 'wood', rule: 'A clean wooden floor', base: 10, raise: 10, stack: 60, marks: ['cowboy', 'heiress', 'magician'], gap: [6.5, 10], warn: 1.4, stare: 2, fine: 20, shift: .5, sec: 66 },
  { name: "Grandma's Parlour", floor: 'carpet', rule: 'Thick carpet: cards slide short. Pull right back', base: 30, raise: 30, stack: 180, marks: ['heiress', 'lady', 'cowboy'], gap: [5.5, 9], warn: 1.3, stare: 2.1, fine: 50, shift: .9, sec: 63 },
  { name: 'The Riverboat', floor: 'boat', rule: 'The floor tilts. Cards drift left and right', base: 100, raise: 100, stack: 650, marks: ['cowboy', 'magician', 'lady'], gap: [5, 8], warn: 1.2, stare: 2.3, fine: 150, shift: 1, sec: 60 },
  { name: 'The Ice Bar', floor: 'ice', rule: 'Solid ice: cards bounce off everything. And everybody cheats: 3 cards each', base: 300, raise: 300, stack: 1900, cheats: 1, marks: ['magician', 'lady', 'heiress'], gap: [4, 7], warn: 1.1, stare: 2.4, fine: 400, shift: 1.2, sec: 60 },
];
export const MULT = [1, 1, 1, 1, 2, 2, 3, 4, 5];
export const TOOLS = {
  wax: { name: 'Waxed Cards', text: 'Flicks fly faster and curve towards your brother\'s shoe.' }, sock: { name: 'Sticky Shoes', text: 'Your shoes catch cards from much further away.' },
  sleeve: { name: 'False Sleeve', text: 'Three cards at showdown is fine. Your best two count.' }, stray: { name: 'Hole in the Deck', text: 'One more stray card on the floor every hand.' },
  brandy: { name: 'Boss\'s Brandy', text: 'The pit boss turns round much more slowly.' }, talk: { name: 'Big Talker', text: 'Every raise is twice as big.' },
  badge: { name: 'Fake Badge', text: 'The first time you are caught at each table, he lets you go.' }, mirror: { name: 'Toe Mirror', text: 'Under the table you can see who the boss is looking at.' },
};
export const START_BANK = 180;
// Difficulty: multipliers on the tables. rig: added chance that a useful loose card lies on the floor. normal changes nothing.
export const MODES = {
  relaxed: { name: 'Relaxed', bank: 1.35, stack: .85, sec: 1.3, warn: 1.35, gap: 1.3, stare: .85, rig: .12, loss: 2 / 3 }, normal: { name: 'Normal', bank: 1, stack: 1, sec: 1, warn: 1, gap: 1, stare: 1, rig: 0, loss: 1 },
  nasty: { name: 'Nasty', bank: .9, stack: 1.1, sec: .85, warn: .85, gap: .8, stare: 1.1, rig: -.33, loss: 1.5 },
};
const T2 = (g) => 2 * g.T().base, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const best2 = (cs, board) => { let b = null; for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) { const e = evaluate([cs[i], cs[j], ...board]); if (!b || e.score > b.e.score) b = { e, cs: [cs[i], cs[j]] }; } return b; };
// How good can the two brothers get with these cards? Used to rig the strays and by the bots.
export function plan(cards, board) { let top = null; const n = cards.length, ev = []; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) ev.push({ i, j, e: evaluate([cards[i], cards[j], ...board]) }); ev.sort((a, b) => b.e.score - a.e.score); for (const a of ev) { const b = ev.find((b) => b.i !== a.i && b.i !== a.j && b.j !== a.i && b.j !== a.j); if (b && (!top || a.e.score > top.a.score || a.e.score === top.a.score && b.e.score > top.b.score)) top = { a: a.e, b: b.e, ca: [cards[a.i], cards[a.j]], cb: [cards[b.i], cards[b.j]] }; if (top) break; } return top; }
const LESSON = { hands: [['Ah', '4c'], ['6h', '4d']], marks: [['Kd', '8s'], ['Jd', '10d'], ['9d', '2c']], board: ['Kh', '9h', '4s', 'Jc', '3h'] };

// One house rule at each table from the second on, never the same twice in a run. Where a rule helps you the guests bring more chips and rigged floor cards get rarer, so a run stays as hard as before.
export const RULES = {
  hearts: { name: 'Hearts pay double', text: 'Win with a heart in your hand and everybody pays double.', stack: 1.4, rig: -.25 }, sleepy: { name: 'Sleepy boss', text: 'The pit boss had a long day. He looks round half as often.', stack: 1 },
  spill: { name: 'Clumsy waiter', text: 'One more loose card on the floor every hand.', stack: 1.25, rig: -.35 }, trick: { name: 'Bounce bonus', text: 'The first card each hand that bounces and still arrives earns you a bonus.', stack: 1.05 },
};
export class Game {
  constructor({ floor, rand = Math.random }) { this.floor = floor; this.rand = rand; this.on = () => {}; this.shoes = [{ x: 0, z: SEAT }, { x: 0, z: -SEAT }]; this.lagGrace = 0; this.S = { phase: 'wait' }; this.dirty = true; this.runs = 0; floor.on = (t, d) => this.floorEvent(t, d); }
  r(a, b) { return a + this.rand() * (b - a); }
  start(lesson = this.runs === 0, mode = this.S.mode || 'normal') {
    this.runs++; this.S = { phase: 'deal', lesson, mode: MODES[mode] ? mode : 'normal', id: Math.random().toString(36).slice(2) + this.runs, run: this.runs, table: 0, n: 0, ht: 0, bank: Math.round(START_BANK * MODES[mode].bank / 10) * 10, watch: 1, tools: [], marks: [], board: [], shown: 0, hands: [[], []], dead: ['', ''], duck: [0, 0], ready: [0, 0], stake: 0, raised: 0, canRaise: 0, boss: { st: 'off', tgt: -1, k: 0 }, clock: 0, len: 60, street: 0, ff: 0, offer: [], pick: ['', ''], again: [0, 0], R: null, first: {},
      stats: { hands: 0, won: 0, doubles: 0, flicks: [0, 0], catches: 0, caught: [0, 0], dog: 0, bank: 0, bestCat: -1, bestName: '', stolen: 0, raises: 0, bigPay: 0, time: 0 } };
    this.table(0);
  }
  has(t) { return this.S.tools.includes(t); }
  T() { const t = TABLES[this.S.table], k = this.S.mode + this.S.table + this.S.rule; if (this.Tk !== k) { const m = MODES[this.S.mode], h = RULES[this.S.rule]; this.Tk = k; this.Tv = m === MODES.normal && !h ? t : { ...t, stack: Math.round(t.stack * m.stack * (h?.stack || 1) / 5) * 5, sec: Math.round(t.sec * m.sec), warn: t.warn * m.warn, stare: t.stare * m.stare, gap: t.gap.map((g) => g * m.gap * (this.S.rule === 'sleepy' ? 2 : 1)) }; } return this.Tv; }
  // Safe points: 'deal' (deal this hand again), 'show' (paid out, go on from there), 'tools'
  save() { return JSON.stringify({ at: this.S.phase === 'deal' ? 'deal' : this.S.phase, S: this.S }); }
  load(j) {
    const { at, S } = typeof j === 'string' ? JSON.parse(j) : j; this.S = S; this.runs = S.run; this.dirty = true; this.floor.reset(S.table, TABLES[S.table].floor); S.marks.forEach((m, i) => { if (m.out && at !== 'show') this.floor.dropMark?.(i); }); S.duck = [0, 0]; S.ready = [0, 0];
    if (at === 'deal') { S.n--; S.ht--; S.stats.hands--; this.deal(); } else if (at === 'show') this.after(); else if (at === 'tools') { this.pickT = 60; if (!S.chosen) S.pick = ['', '']; else S.t = 2; } else this.deal();
  }
  table(i) { const S = this.S; S.table = i; S.rules ??= []; S.rule = ''; if (i && !this.noRules) { const p = Object.keys(RULES).filter((r) => !S.rules.includes(r)); S.rule = p[Math.floor(this.rand() * p.length)]; S.rules.push(S.rule); } const T = this.T(); S.ht = 0; S.badge = this.has('badge') ? 1 : 0; S.marks = T.marks.map((id) => ({ id, stack: T.stack, max: T.stack, out: 0, folded: 0, put: 0, cards: [], tap: 0 })); this.floor.reset(i, T.floor); S.obs = this.floor.obs?.map((o) => ({ k: o.k, x: o.x, z: o.z, r: o.r, m: o.m ?? -1 })) || []; this.on('table', { i }); this.deal(); }
  deal() {
    const S = this.S, T = this.T(); S.n++; S.ht++; S.stats.hands++; S.phase = 'deal'; S.t = S.ht === 1 ? (S.rule ? 5.6 : 4.2) : 1.7; S.bonus = S.rule === 'trick' ? 1 : 0; S.R = null; S.shown = 0; S.street = 0; S.ff = 0; S.dead = ['', '']; S.duck = [0, 0]; S.ready = [0, 0]; S.raised = 0; S.stake = T.base; this.expo = [0, 0]; this.stun = [0, 0]; this.passed = 0; this.settleT = 0; this.held = [0, 0]; this.sinceDuck = [0, 0]; this.bumped = 0;
    S.lessonHand = S.lesson && S.n === 1 ? 1 : 0; S.bossOn = !S.lesson || S.n >= BOSS_FROM ? 1 : 0; S.canRaise = !S.lesson || S.n >= RAISE_FROM ? 1 : 0; const strays = S.lesson && S.n < STRAY_FROM ? 0 : 2 + (this.has('stray') ? 1 : 0) + (S.rule === 'spill' ? 1 : 0);
    this.floor.clear(); const live = S.marks.filter((m) => !m.out);
    if (S.lessonHand) { S.hands = LESSON.hands.map((h) => h.map(card)); S.board = LESSON.board.map(card); S.marks.forEach((m, i) => { m.cards = LESSON.marks[i].map(card); }); this.strays = []; }
    else this.shuffleUp(live, strays);
    for (const m of S.marks) { m.folded = 0; m.put = 0; } this.floor.shift(T.shift); S.len = S.lesson && S.n <= 3 ? Math.max(T.sec, [90, 84, 78][S.n - 1]) : T.sec; S.clock = S.len; S.hold = S.lessonHand;
    this.strays.forEach((c, i) => { const p = (i + S.n) % 2 ? -1 : 1, mid = i > 0 && !S.lesson | S.n > 4 && this.rand() < .3; let x, z, tries = 0; do { x = mid ? this.r(-1.6, 1.6) : (this.rand() < .5 ? -1 : 1) * this.r(1.75, 2.5); z = mid ? this.r(-.6, .6) : p * this.r(1.5, 2.9); } while (++tries < 40 && ((this.floor.obs || []).some((o) => Math.hypot((o.tx ?? o.x) - x, (o.tz ?? o.z) - z) < o.r + (o.k === 'dog' ? 1.15 : .85)) || this.floor.list().some((k) => { const q = this.floor.get(k); return Math.hypot(q.x - x, q.z - z) < 1.3; }))); this.floor.add(c, x, z); });
    S.boss = { st: S.bossOn ? 'idle' : 'off', tgt: -1, k: 0 }; this.bt = this.r(...T.gap) + (S.lesson && S.n === 2 ? 3 : 1); this.tap(); this.dirty = true; this.on('deal', { n: S.n });
  }
  // Deal fair cards to everybody, then pick strays out of a few honest draws so that a useful swap usually exists.
  shuffleUp(live, strays) {
    const S = this.S, d = deck(this.rand); S.hands = [[d.pop(), d.pop()], [d.pop(), d.pop()]]; S.marks.forEach((m) => { m.cards = m.out ? [] : [d.pop(), d.pop()]; if (!m.out && (MARKS[m.id].trait === 'cheat' || this.T().cheats)) m.cards.push(d.pop()); }); S.board = [d.pop(), d.pop(), d.pop(), d.pop(), d.pop()];
    const mine = S.hands.flat(), mk = Math.max(...live.map((m) => this.markBest(m).e.score)), now = S.hands.map((h) => evaluate([...h, ...S.board])), nb = Math.max(...now.map((e) => e.score)), want = this.rand() < [.8, .65, .5, .45][S.table] + MODES[S.mode].rig + (RULES[S.rule]?.rig || 0); let pick = null;
    for (let t = 0; t < (want ? 10 : 1); t++) { const cs = []; const pool = d.slice(); for (let i = 0; i < strays; i++) cs.push(pool.splice(Math.floor(this.rand() * pool.length), 1)[0]); const b = plan([...mine, ...cs], S.board); pick = cs; if (b.a.score > mk && b.a.score > nb && (nb < mk || MULT[b.a.cat] > MULT[Math.max(...now.map((e) => e.cat))])) break; }
    this.strays = pick || [];
  }
  markBest(m, b = this.S.board) { return m.cards.length > 2 ? best2(m.cards, b) : { e: evaluate([...m.cards, ...b]), cs: m.cards }; }
  strength(m) { const S = this.S, b = S.board.slice(0, S.shown), used = [...m.cards, ...b]; let w = 0; const N = 24, d = deck(this.rand).filter((c) => !used.includes(c)); for (let i = 0; i < N; i++) { const o = [], pick = () => { let c; do c = d[Math.floor(this.rand() * d.length)]; while (o.includes(c)); o.push(c); return c; }; const bb = b.concat(Array.from({ length: 5 - b.length }, pick)), a = this.markBest(m, bb).e.score, x = evaluate([pick(), pick(), ...bb]).score; w += a > x ? 1 : a === x ? .5 : 0; } return w / N; }
  tap() { const S = this.S; for (const m of S.marks) { if (m.out) continue; const v = evaluate([...m.cards, ...S.board.slice(0, S.shown)]); m.tap = S.table >= 1 && S.shown >= 3 && v.cat === 0 ? 1 : 0; } }
  floorEvent(t, d) {
    const S = this.S; if (t === 'catch') { this.passed = 1; S.hold = 0; S.stats.catches++; if (d.hits > 0 && this.lastFlick?.c === d.c) { const tip = Math.min(3, d.hits) * [5, 10, 25, 60][S.table] + (S.bonus ? T2(this) : 0); S.bonus = 0; S.bank += tip; S.stats.bank++; this.on('trick', { p: d.p, c: d.c, tip }); this.dirty = true; } if (S.duck[d.p]) this.scoop(d.p); else this.on('pin', d); return; }
    if (t === 'hit' && d.k === 'dog' && d.sp > 2) { S.stats.dog++; this.on('dog', d); if (S.bossOn && S.phase === 'play' && S.boss.st === 'idle' && !S.ff && S.table > 0) this.bt = Math.min(this.bt, .15); return; }
    this.on(t, d);
  }
  scoop(p) { const S = this.S; for (const c of this.floor.pinned(p)) if (S.hands[p].length < 4) { this.floor.remove(c); S.hands[p].push(c); this.on('scoop', { p, c }); this.dirty = true; } }
  act(p, a) {
    const S = this.S; if (a.k === 'again') { S.again[p] = 1; this.dirty = true; if (S.again[0] && S.again[1] && /win|lose/.test(S.phase)) this.start(); return; }
    if (a.k === 'pick' && S.phase === 'tools' && S.offer.includes(a.id) && !S.chosen) { S.pick[p] = a.id; this.on('pick', { p, id: a.id }); this.pickT = S.pick[0] && S.pick[1] && S.pick[0] !== S.pick[1] ? 14 : 45; this.dirty = true; return; }
    if (a.k === 'skip' && S.phase === 'show' && S.t < S.showLen - S.skipAt) { S.ready[p] = 1; this.dirty = true; if (S.ready[0] && S.ready[1]) S.t = 0; return; }
    if (S.phase !== 'play') { if (a.k === 'duck' && !a.v) S.duck[p] = 0; return; }
    if (a.k === 'duck') { const v = a.v && !S.ff && this.stun[p] <= 0 ? 1 : 0; if (v === S.duck[p]) return; S.duck[p] = v; this.expo[p] = 0; if (v) { S.ready[p] = 0; this.scoop(p); } this.on('duck', { p, v }); this.dirty = true; return; }
    if (a.k === 'hook') { const q = this.floor.get(a.c); if (!S.duck[p] || !q || S.hands[p].length >= 4 || q.pin === 1 - p || !inReach(p, q.x, q.z, 1)) return; this.floor.remove(a.c); S.hands[p].push(a.c); this.on('hook', { p, c: a.c }); this.dirty = true; return; }
    if (a.k === 'flick') {
      const i = S.hands[p].indexOf(a.c), q = this.floor.get(a.c); if (!S.duck[p] || (i < 0 && (!q || q.pin === 1 - p || !inReach(p, q.x, q.z, 1.2)))) return; let { x, z } = a; if (i >= 0) S.hands[p].splice(i, 1); else if (Math.hypot(q.x - x, q.z - z) > 1.5) { x = q.x; z = q.z; } const L = Math.hypot(a.dx, a.dz) || 1;
      const o = shot(x, z, a.dx / L, a.dz / L, clamp(a.pw, 0, 1), this.T().floor, this.shoes[1 - p], { wax: this.has('wax'), help: S.n <= 3 ? 1.35 : 1 }); this.floor.add(a.c, x, z, { vx: o.dx * o.v, vz: o.dz * o.v, spin: (this.rand() < .5 ? -1 : 1) * (4 + 14 * a.pw), from: p }); S.stats.flicks[p]++; this.lastFlick = { p, c: a.c }; this.on('flick', { p, c: a.c, v: o.v, lock: o.lock }); this.dirty = true; return;
    }
    if (a.k === 'raise') {
      if (!S.canRaise || S.raised || S.duck[p] || S.ff || S.shown < 3) return; const add = this.T().raise * (this.has('talk') ? 2 : 1); S.raised = 1; S.stake += add; S.stats.raises++; const folds = this.answer(p, add); if (S.bossOn && this.stun[p] <= 0) { const save = S.boss.tgt === 1 - p && S.boss.st !== 'idle' && S.duck[1 - p]; S.boss = { st: 'stare', tgt: p, k: 1 }; this.bt = 3.2; this.expo = [0, 0]; if (save) this.on('save', { p }); }
      this.on('raise', { p, add, stake: S.stake, folds }); this.dirty = true; if (S.marks.every((m) => m.out || m.folded)) this.settle(); return;
    }
    if (a.k === 'ready') { if (S.duck[p] || S.hold) return; S.ready[p] = S.ready[p] ? 0 : 1; this.on('ready', { p, v: S.ready[p] }); this.dirty = true; if (S.ready[0] && S.ready[1]) { S.ff = 1; S.boss.st = S.bossOn ? 'idle' : 'off'; S.boss.tgt = -1; this.on('ff'); } }
  }
  answer(p, add) { const S = this.S, folds = []; S.marks.forEach((m, i) => { if (m.out || m.folded) return; const e = this.strength(m), t = MARKS[m.id].trait, lim = { stubborn: -1, nervous: .5, bluffer: .24, cheat: .38 }[t]; if (e < lim + (S.stake > m.stack ? .06 : 0)) { m.folded = 1; m.put = S.stake - add; folds.push(i); } }); return folds; }
  settle() { const S = this.S; if (S.phase !== 'play') return; S.phase = 'settle'; this.settleT = 0; S.boss.st = S.bossOn ? 'idle' : 'off'; this.on('time'); this.dirty = true; }
  caught(p) {
    const S = this.S, fine = this.T().fine; S.stats.caught[p]++; this.stun[p] = 2.4; S.duck[p] = 0; this.expo = [0, 0]; S.boss = { st: 'caught', tgt: p, k: 1 }; this.bt = 2.4;
    if (S.badge) { S.badge = 0; this.on('caught', { p, fine: 0, badge: 1 }); this.dirty = true; return; }
    const pay = Math.min(S.bank, fine); S.bank -= pay; S.dead[p] = 'caught'; const cs = S.hands[p]; S.hands[p] = []; this.on('caught', { p, fine: pay, cards: cs }); this.dirty = true; if (S.dead[0] && S.dead[1]) this.settle();
  }
  step(dt) {
    const S = this.S; S.stats && (S.stats.time += dt);
    if (S.phase === 'deal') { S.t -= dt; if (S.t <= 0) { S.phase = 'play'; S.shown = 3; this.tap(); this.on('street', { n: 3 }); this.dirty = true; } this.floor.step(dt, this.sh()); return; }
    if (S.phase === 'play') {
      if (!S.hold) S.clock -= dt * (S.ff ? 16 : 1); else { this.holdT = (this.holdT || 0) + dt; if (this.holdT > 150) S.hold = 0; } const f = 1 - S.clock / S.len, need = f > .68 ? 5 : f > .34 ? 4 : 3;
      if (S.shown < need) { S.shown = Math.min(need, S.shown + 1); S.raised = 0; if (!S.ff) this.floor.shift(this.T().shift); this.tap(); this.on('street', { n: S.shown }); if (S.table > 0 && !S.ff && !this.bumped && S.canRaise) { const i = S.marks.findIndex((m) => !m.out && !m.folded && MARKS[m.id].trait === 'bluffer'); if (i >= 0 && this.rand() < .45) { this.bumped = 1; S.stake += Math.round(this.T().raise / 10) * 5; this.on('bump', { m: i, stake: S.stake }); } } this.dirty = true; }
      if (S.lessonHand && (this.resc = (this.resc || 0) + dt) > 1.6) { this.resc = 0; this.floor.rescue?.(0); }
      this.boss(dt); for (const p of [0, 1]) if (this.stun[p] > 0) this.stun[p] -= dt; this.floor.step(dt, this.sh()); if (S.phase === 'play' && S.clock <= 0) this.settle(); return;
    }
    if (S.phase === 'settle') { this.settleT += dt; this.floor.step(dt, this.sh()); if (this.settleT > 2.6 || this.settleT > .35 && !this.floor.moving()) this.resolve(); return; }
    if (S.phase === 'show') { S.t -= dt; if (S.t <= 0) this.after(); return; }
    if (S.phase === 'tools') { if (S.chosen) { S.t -= dt; if (S.t <= 0) this.table(S.table + 1); return; } const [a, b] = S.pick; if (a && a === b) return this.choose(a); this.pickT -= dt; if (this.pickT <= 0) this.choose(a && b ? (this.rand() < .5 ? a : b) : a || b || S.offer[0]); }
  }
  choose(id) { const S = this.S; S.chosen = id; S.tools.push(id); S.t = 2; this.on('tool', { id }); this.dirty = true; }
  catchR(p) { const S = this.S; return (S.duck[p] ? 1.55 : 1.9) + (this.has('sock') ? 1 : 0); }
  sh() { return this.shoes.map((s, p) => ({ x: s.x, z: s.z, r: this.catchR(p) })); }
  boss(dt) {
    const S = this.S, T = this.T(), B = S.boss; if (!S.bossOn || S.ff) return; for (const p of [0, 1]) this.sinceDuck[p] = S.duck[p] ? this.sinceDuck[p] + dt : 0;
    this.bt -= dt; const warn = (S.lesson && S.n <= 3 ? 1.9 : T.warn) * (this.has('brandy') ? 1.55 : 1);
    if (B.st === 'idle') { if (this.bt <= 0) { const [a, b] = S.duck, t = a && b ? (this.sinceDuck[0] > this.sinceDuck[1] ? 0 : 1) : a || b ? (this.rand() < .78 ? (a ? 0 : 1) : (a ? 1 : 0)) : this.rand() < .5 ? 0 : 1; S.boss = { st: 'warn', tgt: t, k: 0 }; this.bt = warn; this.on('warn', { p: t, t: warn }); this.dirty = true; } }
    else if (B.st === 'warn') { B.k = clamp(1 - this.bt / warn, 0, 1); if (this.bt <= 0) { S.boss = { st: 'stare', tgt: B.tgt, k: 1 }; this.bt = T.stare; this.on('stare', { p: B.tgt }); this.dirty = true; } }
    else if (B.st === 'stare') { const p = B.tgt; if (S.duck[p] && !S.dead[p]) { this.expo[p] += dt; if (this.expo[p] > .55 + (p ? this.lagGrace : 0)) return this.caught(p); } if (this.bt <= 0) this.away(); }
    else if (B.st === 'caught' && this.bt <= 0) this.away();
  }
  away() { const T = this.T(), S = this.S; S.boss = { st: 'idle', tgt: -1, k: 0 }; this.bt = this.r(...T.gap) + (S.lesson && S.n <= 3 ? 2 : 0); this.on('away'); this.dirty = true; }
  resolve() {
    const S = this.S, st = S.stats, live = S.marks.map((m, i) => ({ m, i })).filter(({ m }) => !m.out), act = live.filter(({ m }) => !m.folded), ev = [], notes = ['', '']; S.duck = [0, 0]; S.boss.st = S.bossOn ? 'idle' : 'off'; S.shown = 5;
    for (const p of [0, 1]) { if (S.dead[p]) continue; let h = S.hands[p]; for (const c of this.floor.pinned(p)) if (h.length < 2) { this.floor.remove(c); h.push(c); } if (h.length === 3 && this.has('sleeve') && best2(h, S.board) || h.length > 2 && S.lessonHand) { h = S.hands[p] = best2(h, S.board).cs; notes[p] = 'sleeve'; } if (h.length !== 2) { S.dead[p] = h.length > 2 ? 'many' : 'few'; continue; } const e = evaluate([...h, ...S.board]); ev.push({ who: p, bro: 1, ...e }); }
    for (const { m, i } of act) { const b = this.markBest(m); ev.push({ who: i, bro: 0, use: b.cs, ...b.e }); } ev.sort((a, b) => b.score - a.score || b.bro - a.bro);
    const bros = ev.filter((e) => e.bro), mk = ev.filter((e) => !e.bro), top = mk[0]?.score ?? -1, fold = !act.length, win = bros.length ? bros[0].score >= top : fold, dbl = win && bros.length === 2 && !fold && bros[1].score >= top;
    const cat = win && bros.length && !fold ? bros[0].cat : 0, heart = S.rule === 'hearts' && win && !fold && bros.length && S.hands[bros[0].who].some((c) => Math.floor(c / 13) === 1) ? 1 : 0, mult = MULT[cat] * (dbl ? 2 : 1) * (heart ? 2 : 1), R = { heart, win, dbl, fold, cat, mult, ev, notes, stake: S.stake, bank0: S.bank, pay: S.marks.map(() => 0), bust: [], total: 0, who: ev[0]?.who ?? 0, bro: win, name: win ? bros[0]?.name || '' : mk[0]?.name || '', detail: (win ? bros[0] : mk[0])?.detail || '' };
    if (win) { for (const { m, i } of live) { const x = Math.min(m.stack, m.folded ? m.put : S.stake * mult); R.pay[i] = x; m.stack -= x; R.total += x; if (m.stack <= 0) { m.out = 1; R.bust.push(i); } } S.bank += R.total; st.won++; st.stolen += R.total; st.bigPay = Math.max(st.bigPay, R.total); if (dbl) st.doubles++; if (bros[0] && (cat > st.bestCat)) { st.bestCat = cat; st.bestName = bros[0].name + ' ' + bros[0].detail; } if (dbl && !S.first.dbl) { S.first.dbl = 1; if (S.lesson) R.firstDbl = 1; } }
    else { const w = mk[0]?.who ?? act[0]?.i ?? 0, lm = MULT[mk[0]?.cat ?? 0], x = Math.min(S.bank, Math.round(2 * S.stake * lm * MODES[S.mode].loss)); R.mult = lm; R.total = -x; R.who = w; S.bank -= x; S.marks[w].stack = Math.min(S.marks[w].max * 1.5, S.marks[w].stack + x); }
    R.clear = S.marks.every((m) => m.out); S.R = R; S.phase = 'show'; S.showLen = win ? (fold ? 5 : 8.4 + (dbl ? .8 : 0) + (heart ? .65 : 0) + (R.firstDbl ? 2.5 : 0) + (R.bust.length ? 1.2 : 0) + (cat >= 4 ? .8 : 0)) : 7.4; S.skipAt = win && !fold ? 6.5 : 3.5; S.t = S.showLen; S.ready = [0, 0]; this.dirty = true; this.on('show', {});
  }
  after() {
    const S = this.S; S.marks.forEach((m, i) => { if (m.out) this.floor.dropMark?.(i); });
    if (S.marks.every((m) => m.out)) { if (S.table >= TABLES.length - 1) return this.end('win'); this.floor.clear(); S.phase = 'tools'; S.chosen = ''; S.pick = ['', '']; this.pickT = 60; const pool = Object.keys(TOOLS).filter((t) => !this.has(t)); S.offer = []; while (S.offer.length < 3) S.offer.push(pool.splice(Math.floor(this.rand() * pool.length), 1)[0]); this.on('clear', { table: S.table }); this.dirty = true; return; }
    if (S.bank <= 0) { if (S.watch) { S.watch = 0; S.bank = this.T().base * 5 + 20; this.on('watch', { amt: S.bank }); } else return this.end('lose'); }
    this.deal();
  }
  end(w) { const S = this.S; S.phase = w; S.again = [0, 0]; this.floor.clear(); this.on(w); this.dirty = true; }
}
