// The rules of an evening. Only the host runs this. No DOM: the page, the tests and sim.mjs all drive the same class.
//   new Core({ R, brain, send, fast, onSave, onHouse, rnd, mode, lesson, house, resume })   brain: { fan(W), look(W,a,p,want) } -> promises (a worker in the page)
//   core.cmd(player, type, data)   core.tick(dt)   core.view() -> pose to draw
// Out: send('S', state) on every change, send('ev', [events]) with the host clock t, fast('b', {t, p}) while things move.
import { Sim, layout, arrange, DEF, DT, BR, pays, ways, calls, MAPS } from './house.js';
import { LADDER, MODE, rung, needFor, candleFor, goalFor, topRung, twists, modsFor, record, win, lose, owned, placeFor, newStats, newHouse, mend } from './rules.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, copy = (o) => JSON.parse(JSON.stringify(o));
const HURRY = ['drive', 'good', 'keep', 'drop', 'moon', 'rewind'], without = (h, k) => { if (!k) return h; const items = { ...h.items }; delete items[k]; return { ...h, items }; };
export const ASK = 3; // no question while the prize is smaller than the trampoline: straight on to the next kick (KEEP stays as a button)
export const WIND = .3; // the boot swings this long before it lands: it also hides the network delay
export class Core {
  constructor(o) {
    Object.assign(this, { send() {}, fast() {}, onSave() {}, onHouse() {}, rnd: Math.random }, o); this.clock = 0; this.acc = 0; this.pt = 0; this.evs = []; this.online = true; this.dirty = true; this.sim = null; this.k = 0; this.ask = 0; this.lastRev = -1;
    if (this.resume?.S) { const S = this.S = this.resume.S; S.house = mend(S.house) || newHouse(); this.W = this.resume.W; S.rid = this.rnd().toString(36).slice(2); S.pays = null; S.need ??= 1; S.top ??= LADDER.length - 1; S.log ??= []; S.touch ??= 0; S.via ??= []; S.vp ??= null; S.ff = [0, 0]; if (!S.pick) { S.pick = [null, null]; if (S.phase === 'aim') S.phase = 'choose'; } /* a version 1 save: there you kept or risked while aiming */ if (!this.adopt(this.house)) { if (!MAPS[this.W?.map] || !this.W.room) this.moveIn(); this.settle(); } }
    else { this.S = { house: mend(this.house) || newHouse(), mode: this.mode || 'normal' }; this.evening(!!this.lesson); }
  }
  // A saved evening from the old, small house: the van, its prize and everything won stay; only the furniture stands where it stands now.
  moveIn() { const S = this.S, items = { ...S.house.items }, on = ['drive', 'aim', 'fly', 'good', 'choose'].includes(S.phase); if (on && S.stake !== 'teapot' && items[S.stake] && !items[S.stake].gold) delete items[S.stake]; if (S.phase === 'place' && S.move) delete items[S.move]; this.W = layout(items, modsFor(S.house, on ? S.twist : 'none'), this.room(Math.max(1, S.van))); S.pays = null; if (S.phase === 'place') this.spot(S.place?.x ?? 1, S.place?.f || 0); }
  room(v) { const S = this.S; if (S.room?.v !== v) S.room = { v, ...arrange(this.rnd, S.house.items) }; return S.room; } // the furniture and the ball's place for van v: decided once, so a refresh finds the same room
  // A newer house (from this PC or the brother's) always wins over the one in a saved evening. What was on the van belonged to the old house, so that van is let go.
  adopt(h) { const S = this.S; h = mend(h); if (!h || h.rev <= S.house.rev) return false; S.house = h; S.room = null; S.move = S.owed = null; S.votes = [null, null]; S.stake = 'teapot'; this.sim?.free?.(); this.sim = null; this.kicked = false; this.hush = false; this.ask++; S.pays = null; if (S.phase === 'intro' || S.phase === 'stake' || S.phase === 'end') { this.W = layout(h.items, modsFor(h, 'none'), this.room(Math.max(1, S.van))); this.go(S.phase, this.clock_(S.phase)); } else this.rewind(); return true; }
  // ---------- an evening ----------
  evening(lesson) {
    const old = this.S, M = MODE[old.mode], vans = M.vans + (lesson ? 1 : 0), tw = twists(M.vans, this.rnd); if (lesson) tw.unshift('none');
    this.S = { rid: old.rid || this.rnd().toString(36).slice(2), id: this.rnd().toString(36).slice(2), mode: old.mode, house: old.house, lesson: lesson ? 1 : 0, phase: '', pn: old.pn || 0, T: null, max: 0, van: 0, vans, twists: tw, twist: tw[0], ...goalFor(old.house, old.mode), top: topRung(old.house), log: [], ff: [0, 0], move: null, moved: 0, done: false, big: 0, room: null, pick: [null, null], caller: old.caller ?? (this.rnd() < .5 ? 0 : 1), stake: 'teapot', prize: 0, kicks: 0, used: [], touch: 0, call: null, via: [], vp: null, and: null, andOk: false, pokes: 0, poked: null, pays: null, votes: [null, null], leave: [0, 0], warned: null, place: null, last: null, hint: null, ok: [0, 0], stats: newStats(), start: owned(old.house) };
    this.S.house.evenings++; this.S.house.rev++; this.W = layout(this.S.house.items, modsFor(this.S.house, 'none'), this.room(1)); this.go('intro');
  }
  clock_(p) { return this.S.mode !== 'nasty' ? null : { stake: 45, choose: 25, place: 30 }[p] ?? null; } // only Nasty has clocks
  go(phase, T = null) { const S = this.S; S.phase = phase; S.pn++; S.T = T; S.max = T; this.pt = 0; this.dirty = true; this.saved = false; }
  settle() { // after a refresh: back to the last frozen moment
    const S = this.S, p = S.phase; this.sim = null; S.ok = [0, 0]; if (p === 'fly' || p === 'aim') { S.and = null; S.andOk = false; S.poked = null; this.aim(); } else if (p === 'good' || p === 'choose') { if (S.kicks > 0) this.choose(); else this.aim(); } else if (p === 'drive') this.drive(); else if (p === 'lose' || p === 'rewind' || p === 'drop') this.rewind(); else { S.T = S.max; S.pn++; } this.dirty = true;
  }
  ev(k, d = {}) { this.evs.push({ t: Math.round(this.clock), k, ...d }); }
  // ---------- a van ----------
  stakePhase() { const S = this.S; if (S.van >= S.vans) return this.end(); S.van++; S.twist = S.twists[S.van - 1] || 'none'; S.votes = [null, null]; S.stake = 'teapot'; S.prize = 0; S.last = null; S.warned = null; this.W = layout(S.house.items, modsFor(S.house, S.twist), this.room(S.van)); if (!owned(S.house).some((k) => k !== 'moon' && k !== 'teapot')) return this.drive(); this.go('stake', this.clock_('stake')); }
  drive() { const S = this.S, items = { ...S.house.items }; S.owed = null; if (S.stake !== 'teapot' && items[S.stake] && !items[S.stake].gold) delete items[S.stake]; S.prize = Math.max(0, rung(S.stake)); S.kicks = 0; S.used = []; S.warned = null; S.last = null; this.W = layout(items, modsFor(S.house, S.twist), this.room(S.van)); this.go('drive', S.twist === 'none' && S.van < S.vans ? 2 : 3.4); this.think(); }
  // The heart of it: after every hit both say KEEP or RISK, and nothing happens until they say the same.
  choose() { const S = this.S; S.pick = [null, null]; S.call = S.and = null; S.via = []; S.vp = null; S.andOk = false; S.poked = null; S.leave = [0, 0]; S.hint = null; if (S.prize >= S.top) return this.bank(); this.go('choose', this.clock_('choose')); if (!S.pays && this.asking !== this.W) this.think(); }
  aim() { const S = this.S; S.call = null; S.via = []; S.vp = null; S.and = null; S.andOk = false; S.poked = null; S.leave = [0, 0]; S.pokes = MODE[S.mode].pokes; S.hint = null; this.aiming = null; this.go('aim', S.lesson && S.van < 3 ? null : candleFor(S.mode, S.kicks)); if (!S.pays && this.asking !== this.W) this.think(); }
  // Ask the brain what every object is worth from here.
  think() { const S = this.S, n = ++this.ask; S.pays = null; this.fan = null; const W = this.asking = this.W; Promise.resolve(this.brain.fan(W)).then((f) => { if (n !== this.ask) return; this.asking = null; this.fan = f; this.price(); }).catch((e) => { console.error(e); if (n !== this.ask) return; this.asking = null; this.fan = {}; for (const [k, x, y] of W.b) this.fan[k] = { n: 1, straight: 0, share: Math.hypot(x - W.ball[0], y - W.ball[1]) < 6 ? .1 : .01, best: null, kicks: [] }; this.price(); }); }
  price() {
    const S = this.S, plus = S.twist === 'happy' ? 1 : 0; let t = S.lesson && S.van < 3 ? 0 : needFor(S.mode, S.van, S.kicks, S.prize); while (t && Object.keys(this.fan).filter((k) => !S.used.includes(k) && ways(this.fan[k], t) > 0).length < 2) t--; /* never ask for what this room cannot give */ S.touch = t; const N = {}, few = t ? 1 : 2; /* one way in the fan is enough when bounces are asked: the fan is coarse and knows no spin */ for (const k in this.fan) N[k] = ways(this.fan[k], t); const p = pays(this.fan, S.prize, plus, t), good = (k) => p[k] && !S.used.includes(k) && N[k] >= few; if (Object.keys(p).filter(good).length < (t ? 3 : 4)) for (const k in p) if (!p[k] && N[k] >= few) p[k] = 1 + plus; /* there is always a choice: with few targets left, the easy ones count as well */ let can = Object.keys(p).filter(good);
    if (!can.length && !this.fetched && (S.phase === 'good' || S.phase === 'aim' || S.phase === 'choose')) { this.fetched = true; const at = this.W.room.at; this.W.ball = [at[0], at[1] + BR, 0, 0, 0, 0]; delete this.W.st.gun; this.ev('dog'); this.dirty = true; return this.think(); }
    if (!can.length) { S.used = S.used.slice(-1); can = Object.keys(p).filter(good); if (!can.length) for (const k in p) if (!p[k] && N[k]) p[k] = 1 + plus; } // everything used up: open it again
    for (const k in p) if (N[k] < few) p[k] = p[k] ? -p[k] : 0; // negative: a long shot, at most one kick in 84 does it
    S.pays = p; this.dirty = true;
  }
  // ---------- what the brothers do ----------
  cmd(who, type, d) {
    const S = this.S, kicker = 1 - S.caller; if (!this.online && type !== 'hello') return; this.dirty = true;
    if (type === 'ff') { S.ff[who] = d ? 1 : 0; return; }
    if (type === 'ok') { if (['intro', 'end', 'lose'].includes(S.phase)) { S.ok[who] = d === 0 ? 0 : 1; this.ev('next', { who, on: S.ok[who] }); if (S.ok[0] && S.ok[1]) { S.ok = [0, 0]; if (S.phase === 'intro') this.stakePhase(); else if (S.phase === 'lose') this.rewind(); else this.evening(false); } } return; }
    if (type === 'choose' && S.phase === 'choose') { if (d !== 'keep' && d !== 'risk' && d !== null) return; S.pick[who] = d; this.ev('pick', { who, d }); if (d && S.pick[0] === S.pick[1]) { if (d === 'keep') this.bank(); else { S.risks = (S.risks || 0) + 1; this.aim(); } } return; }
    if (type === 'mode' && S.phase === 'end' && MODE[d]) { S.mode = d; return; }
    if (type === 'pull') { S.house.pull = !!d; S.house.rev++; if (S.phase === 'stake') this.W.mods = modsFor(S.house, S.twist); return; }
    if (type === 'vote' && S.phase === 'stake') { const mv = String(d).startsWith('mv '), k = mv ? d.slice(3) : d; if (k !== 'teapot' && (!S.house.items[k] || k === 'moon') || mv && (!S.house.items[k] || S.moved === S.van) || !mv && rung(k) >= S.top) return; S.votes[who] = d; S.T = S.max; this.ev('vote', { who, id: k }); if (S.votes[0] === S.votes[1]) { if (mv) return this.moving(k); S.stake = d; this.drive(); } return; }
    if (S.phase === 'aim' && S.pays) {
      if (type === 'call' && who === S.caller) { if (!DEF[d] || !S.pays[d] || S.used.includes(d) || S.pays[d] === undefined) return this.ev('no', { who, id: d, why: S.used.includes(d) ? 'used' : 'easy' }); if (S.call === d) return; S.call = d; S.via = []; S.vp = S.lesson && S.van < 3 ? null : calls(this.fan?.[d], S.touch, this.W.b.map((b) => b[0]).filter((k) => k !== d)); S.and = null; S.andOk = false; S.leave[who] = 0; S.hint = S.lesson && S.van < 3 ? this.fan?.[d]?.best || null : null; return this.ev('call', { id: d, who }); }
      if (type === 'uncall' && who === S.caller && S.call) { S.call = S.and = S.vp = null; S.via = []; S.andOk = false; return this.ev('via', { who }); }
      // The called shot: things the ball must touch on its way. At most two; saying one again takes it back.
      if (type === 'via' && who === S.caller && S.call && S.vp?.[d] && !S.and) { const i = S.via.indexOf(d); if (i >= 0) S.via.splice(i, 1); else if (S.via.length < 2) S.via.push(d); else return this.ev('no', { who, id: d, why: 'two' }); return this.ev('via', { who, id: d, on: i < 0 ? 1 : 0 }); }
      if (type === 'leave' && S.kicks > 0) { S.leave[who] = S.leave[who] ? 0 : 1; if (S.leave[who]) { this.ev('leave', { who }); S.warned = who; if (who === S.caller) { S.call = null; S.via = []; S.vp = null; S.and = null; S.andOk = false; } if (S.leave[0] && S.leave[1]) this.bank(); } return; }
      if (type === 'kick' && who === kicker) { if (!S.call) return this.ev('no', { who, why: 'call' }); if (d.call && d.call !== S.call || d.via !== undefined && d.via !== S.via.join()) { this.aiming = null; return this.ev('no', { who, why: 'changed' }); } return this.boot(+d.a || 0, clamp(+d.p || 0, 0, 1), clamp(+d.s || 0, -1, 1)); }
    }
    if (type === 'and' && who === kicker && (S.phase === 'aim' || S.phase === 'fly') && S.call && !S.andOk && !S.via.length) { if (!DEF[d] || d === S.call || S.used.includes(d) || !this.W.b.some((b) => b[0] === d) || this.sim && this.sim.went[d] !== undefined) return; S.and = d; S.stats.ands++; return this.ev('and', { id: d, who }); }
    if (type === 'take' && who === S.caller && S.and && !S.andOk && (S.phase === 'aim' || S.phase === 'fly') && this.sim?.went[S.and] === undefined) { S.andOk = true; S.stats.took++; this.look = null; return this.ev('take', { id: S.and }); }
    if (type === 'poke' && who === S.caller && S.phase === 'fly' && this.sim) { if (!this.kicked) return; // the boot is still swinging
      if (S.pokes < 1) return this.ev('no', { who, why: 'poked' }); if (d.id === S.call || S.andOk && d.id === S.and) return this.ev('no', { who, id: d.id, why: 'cheat' }); if (!this.sim.poke(d.id, +d.dx || 0, +d.dy || 0)) return this.ev('no', { who, id: d.id, why: 'fixed' }); S.pokes--; S.poked = d.id; S.stats.pokes++; this.scale = 1; return; }
    if (type === 'place' && S.phase === 'place' && who === S.steer) { this.spot(+d.x || 0, clamp(d.f | 0, 0, 2)); return; }
    if (type === 'drop' && S.phase === 'place' && who !== S.steer && this.pt > .5) return this.drop(); if (type === 'lawn' && S.phase === 'place' && this.pt > .5) { S.place = null; return this.drop(); }
    this.dirty = this.dirty || type === 'hello';
  }
  boot(a, p, s = 0) { const S = this.S; this.aiming = null; this.kicked = false; this.near = null; S.last = null; S.kick = [a, p, s]; S.stats.kicks[1 - S.caller]++; S.stats.calls[S.caller]++; this.go('fly'); this.look = null; const n = this.ask, want = [S.call]; Promise.resolve(this.brain.look(this.W, a, p, want, s, S.touch, [...S.via])).then((l) => { if (n === this.ask && S.phase === 'fly') { this.look = l; } }).catch(() => {}); this.base = null; this.sim = new Sim(this.R, this.W); this.prev = this.now = this.sim.pose(); this.acc = 0; this.scale = 1; this.hush = false; this.ev('boot', { a, p, x: this.W.ball[0], y: this.W.ball[1], who: 1 - S.caller }); }
  // ---------- time ----------
  tick(dt) {
    if (!this.online) return this.flush(); this.clock += dt * 1000; this.pt += dt; const S = this.S;
    if (S.phase === 'fly') this.fly(dt); else if (S.phase === 'good') this.good(dt, S.ff[0] || S.ff[1] ? 2.5 : 1);
    else if (S.phase === 'aim' && !S.pays) { /* the candle waits for the prices */ if (this.pt > 6) { this.fan = this.fan || {}; for (const [k] of this.W.b) this.fan[k] ??= { n: 1, share: .05, straight: 0 }; this.price(); } }
    else if (S.T !== null) { S.T -= (S.ff[0] || S.ff[1]) && HURRY.includes(S.phase) ? dt * 3.5 : dt; const hold = S.phase === 'aim' && S.call && this.aiming && this.aiming.p > .12 && S.T > -1.6; if (S.T <= 0 && !hold) this.timeUp(); }
    this.flush(dt);
  }
  timeUp() { const S = this.S; switch (S.phase) {
    case 'stake': S.stake = 'teapot'; return this.drive(); // nothing you own is risked unless both said so
    case 'drive': return this.aim(); case 'aim': case 'choose': return this.bank(); case 'keep': return this.rewind(); case 'place': return this.drop(); case 'drop': return this.rewind(); case 'moon': return this.rewind(); case 'rewind': return this.stakePhase(); case 'end': S.T = null; } }
  run(dt, scale) { this.acc += dt * scale; while (this.acc >= DT) { this.acc -= DT; this.sim.step(); if (this.S.phase === 'fly' && this.sim.went[this.S.call] === undefined && this.sim.b[this.S.call]) { const g = this.sim.gap(this.S.call); if (!this.near || g < this.near.d) { const p = this.sim.ball.translation(); this.near = { d: Math.round(g * 100) / 100, x: Math.round(p.x * 100) / 100, y: Math.round(p.y * 100) / 100 }; } } this.prev = this.now; this.now = this.sim.pose(); for (const e of this.sim.take()) { this.ev(e.k, { ...e, k: undefined }); if (e.k === 'go') { this.S.stats.hits[e.id] = (this.S.stats.hits[e.id] || 0) + 1; this.S.stats.broke++; } } if (this.sim.done) return; } }
  fly(dt) {
    const S = this.S; if (this.pt < WIND) return; if (!this.kicked) { this.kicked = true; this.sim.kick(...S.kick); this.ev('kick', { p: S.kick[1], x: this.W.ball[0], y: this.W.ball[1] }); }
    const s = this.sim, l = this.look, tense = l?.tense && !S.poked && !S.andOk && s.t > l.tense - .5 && s.t < l.tense + .12; if (tense !== this.hush) { this.hush = tense; this.ev('hush', { on: tense ? 1 : 0 }); if (tense) S.stats.brink++; } const lost = l && l.won === null && !S.poked && !S.andOk && s.t > Math.max(2.6, l.nt + .7); /* a sure miss, and the nearest moment is over: nobody has to watch the rest slowly */ this.scale = tense ? .3 : lost ? 4 : 1;
    this.run(dt, this.scale); if (S.and && !S.andOk && s.went[S.and] !== undefined) { S.and = null; this.dirty = true; } // too late to take that dare
    if (s.went[S.call] !== undefined && !s.fair(S.call, S.touch, S.via)) return this.straight();
    const A = s.went[S.call] !== undefined, B = S.andOk && s.went[S.and] !== undefined; if (S.andOk && A !== B && (A ? 1 : 2) !== S.half) { S.half = A ? 1 : 2; this.ev('half', { id: A ? S.call : S.and }); }
    if (S.andOk ? A && B : A) return this.win(); if (s.done) return this.miss();
  }
  win() {
    const S = this.S, d = S.andOk, v = (k) => Math.abs(S.pays[k] || 1), t = this.sim.touches(S.call), trick = this.sim.trick(S.call), extra = S.poked ? 0 : Math.min(1, Math.max(0, t - Math.max(S.touch, S.via.length))), called = S.via.reduce((n, k) => n + Math.abs(S.vp?.[k] || 1), 0), gain = S.poked ? 0 : v(S.call) + extra + called + (d ? 2 * v(S.and) : 0), from = S.prize, st = S.stats, k = 1 - S.caller; S.prize = Math.min(S.top, from + gain); S.kicks++; S.used.push(S.call); if (d) { S.used.push(S.and); st.doubles++; } let fresh = 0; if (trick && !S.poked) { const B = S.house.tricks ??= {}; fresh = B[trick] ? 0 : 1; B[trick] = (B[trick] || 0) + 1; S.house.rev++; (st.tricks ??= []).push(trick); } st.good[k]++; st.came[S.caller]++; st.longest = Math.max(st.longest, S.kicks); if (S.prize > rung(st.top)) st.top = LADDER[S.prize];
    if (S.poked && this.look) { if (this.look.won === null) st.saves++; else st.needless++; } const m = Math.round(this.sim.way[S.call]?.len || 0), rec = S.via.length && !S.poked ? record(S.house, { m, via: [...S.via], t: S.call }) : 0; if (S.via.length && !S.poked) st.called = (st.called || 0) + 1; S.last = { hit: 1, gain, extra, via: S.via.length && !S.poked ? [...S.via] : null, m, rec, touch: t, trick: trick && !S.poked ? trick : '', fresh, from, to: S.prize, call: S.call, and: d ? S.and : null, chain: this.sim.chain(S.call), walls: this.sim.seq.filter((q) => q.length === 1).length, poked: S.poked, needed: S.poked && this.look ? this.look.won === null : null, volley: this.sim.ball.linvel && Math.hypot(this.sim.ball.linvel().x, this.sim.ball.linvel().y) > 2 };
    if (this.hush) { this.hush = false; this.ev('hush', { on: 0, won: 1 }); } this.ev('win', { ...S.last, n: S.kicks }); this.kicked = false; S.half = 0; this.go('good', gain > 3 ? 2.6 : 1.9); this.frozen = false;
  }
  good(dt, fast) { const S = this.S; if (!this.frozen) { if (this.pt < .75 && !this.sim.done && !(this.pt > .3 && this.sim.st.gun)) this.run(dt, Math.max(.12, .8 - this.pt)); else { this.freeze(); S.pays = null; if (S.prize < S.top) { this.fetched = false; this.think(); } } } S.T -= dt * fast; if (S.T <= 0 && this.frozen) { S.caller = 1 - S.caller; if (S.stake === 'teapot' && S.prize < ASK && !(S.lesson && S.van < 3)) this.aim(); else this.choose(); } }
  freeze() { this.W = this.sim.save(); this.sim.free(); this.sim = null; this.frozen = true; this.kicked = false; this.dirty = true; }
  // Hit, but without the bounces the dealer asked for: nothing gained, nothing lost, the van goes.
  straight() { const S = this.S; this.hush = false; S.half = 0; this.ev('straight', { id: S.call, off: S.via.find((k) => !this.sim.pre(S.call).includes(k)) || '', keep: LADDER[S.prize] }); this.freeze(); this.bank(); }
  miss() { const S = this.S, st = S.stats; S.log.push([S.stake, LADDER[S.prize], 0]); if (S.poked && this.look && this.look.won !== null) st.silly++; if (S.prize > 0 || S.stake !== 'teapot') st.lost.push(LADDER[S.prize]); S.last = { lost: LADDER[S.prize], call: S.call, and: S.andOk ? S.and : null, poked: S.poked, touch: S.touch, via: S.via.length ? [...S.via] : null, ruined: !!(S.poked && this.look && this.look.won !== null), warned: S.warned, half: S.half || 0, stake: S.stake, near: this.near?.d, at: this.near ? [this.near.x, this.near.y] : null }; if (S.house.items[S.stake] && S.stake !== 'teapot') lose(S.house, S.stake); S.half = 0; this.hush = false; this.freeze(); this.ev('lose', S.last); S.caller = 1 - S.caller; S.ok = [0, 0]; this.go('lose'); }
  bank() {
    const S = this.S, kind = LADDER[S.prize], mine = S.house.items[S.stake] && S.stake !== 'teapot'; S.stats.won.push(kind); S.log.push([S.stake, kind, 1]); S.pick = [null, null]; S.last = { kept: kind, stake: S.stake, kicks: S.kicks }; if (kind === 'moon') { if (mine) this.trade(); const had = S.house.items.moon; win(S.house, 'moon'); if (!had) S.stats.moon = 1; this.met(kind); this.ev('moon', {}); return this.go('moon', 9); }
    if (kind === S.stake && mine) { this.ev('back', { id: kind }); return this.go('keep', 2.6); } this.met(kind);
    if (S.house.items[kind]) { if (mine) this.trade(); const had = S.house.items[kind].gold; win(S.house, kind); this.ev('gold', { id: kind, had: had ? 1 : 0 }); return this.go('keep', 3.6); }
    S.owed = mine ? S.stake : null; // paid when the new one lands, so closing the page in between loses nothing
    S.steer = S.caller; this.ev('bank', { id: kind, n: rung(kind) >= rung(S.goal) ? S.big : 0 }); S.place = { kind }; this.spot(kind === 'cow' ? 1 : 5, S.prize % 3); this.go('place', this.clock_('place'));
  }
  trade() { const h = this.S.house, it = h.items[this.S.stake]; if (it.gold) delete it.gold; else delete h.items[this.S.stake]; h.rev++; }
  met(kind) { const S = this.S; if (rung(kind) < rung(S.goal)) return; S.big++; if (!S.done && S.big >= S.need) { S.done = true; S.house.won++; S.house.rev++; this.ev('goal', { id: kind }); } }
  // Between vans, one thing you own can go somewhere else. Both must want it.
  moving(k) { const S = this.S, items = { ...S.house.items }; delete items[k]; S.moved = S.van; S.move = k; S.steer = S.caller; S.votes = [null, null]; this.W = layout(items, modsFor(S.house, 'none'), this.room(S.van)); S.place = { kind: k }; this.spot(S.house.items[k].x ?? 5, S.house.items[k].f || 0); this.go('place', this.clock_('place')); }
  spot(x, f) { const S = this.S, kind = S.move || LADDER[S.prize], p = placeFor(without(S.house, S.move || S.owed && !S.house.items[S.owed]?.gold && S.owed), kind, x, f, this.W.room); S.place = p ? { kind, ...p } : { kind, out: 1 }; }
  drop() { const S = this.S, kind = S.move || LADDER[S.prize], p = S.place && !S.place.out && S.place.x !== undefined ? S.place : null; if (S.move) { const g = S.house.items[kind]?.gold; S.house.items[kind] = p ? { x: p.x, f: p.f } : { out: 1 }; if (g) S.house.items[kind].gold = 1; S.house.rev++; } else { if (S.owed) this.trade(); S.owed = null; win(S.house, kind, p); } S.dropped = { kind, ...(p ? { x: p.x, f: p.f } : { out: 1 }) }; this.ev('drop', S.dropped); this.go('drop', 2.8); }
  rewind() { const S = this.S; if (S.move) { S.move = null; S.van--; } this.W = layout(S.house.items, modsFor(S.house, 'none'), this.room(S.van + 1)); S.place = null; S.dropped = null; this.ev('rewind'); this.go('rewind', 1.1); }
  end() { const S = this.S; if (!S.done && S.stats.moon) S.done = true; this.ev('end', { won: S.done ? 1 : 0 }); S.ok = [0, 0]; S.end = { won: S.done }; this.go('end'); }
  // ---------- out ----------
  view() { if (!this.sim) return null; const k = clamp(this.acc / DT, 0, 1), a = this.prev, b = this.now; return a.length === b.length ? b.map((v, i) => { let d = v - a[i]; if (i % 3 === 2 && Math.abs(d) > 3) return v; return a[i] + d * k; }) : b; }
  state() { return { ...this.S, W: this.W, live: !!this.sim }; }
  flush() {
    const S = this.S; if (this.evs.length) { const e = this.evs; this.evs = []; this.onEv?.(e); this.send('ev', e); }
    if (this.sim && this.online && (this.fl = !this.fl)) this.fast('b', { t: this.clock, p: this.view() }); this.n = (this.n || 0) + 1;
    if (this.dirty || this.n % 60 === 0) { const on = this.dirty; this.dirty = false; if (on) this.ver = (this.ver || 0) + 1; this.send('S', this.state()); if (on && S.house.rev !== this.lastRev) { this.lastRev = S.house.rev; this.onHouse(copy(S.house)); } if (on && !this.saved && S.phase !== 'fly' && S.phase !== 'good') { this.saved = true; this.save(); } }
  }
  text() { const S = this.S; return `Van ${Math.max(1, S.van)} of ${S.vans}`; }
  save() { if (this.S.phase === 'end') return this.onSave(null); this.onSave({ S: copy(this.S), W: this.W }, this.text(), this.S.mode); }
}
