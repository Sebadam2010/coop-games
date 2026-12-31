// HIGH BAR: one PC's side of the game, without pictures: its own body, the brother as he was a moment ago, the bars, the rules on the host. Runs in node too.
//   const g = new Game({ me, host, send, fast });  g.input = {...};  g.step() 60 times a second;  g.recv(type, data);  g.act({ a: ... });  g.out: [{ k, ... }] for the view
import { Body, LEVELS, LV } from './swing.js'; import { town, yard, make, startBar } from './town.js'; import { fresh, act, backTo } from './rules.js'; import { nameOf } from './names.js';
const PI = Math.PI, near = (a, b) => b + Math.atan2(Math.sin(a - b), Math.cos(a - b)), r3 = (v) => Math.round(v * 1000) / 1000;
export class Game {
  constructor({ me, host, send, fast, rnd = Math.random, state = null }) {
    Object.assign(this, { me, host, send, fast, rnd }); this.s = state || fresh(1 + (rnd() * 8 | 0)); this.ready = host; this.input = { grip: false, kick: 0, tuck: false, twist: 0 }; this.out = []; this.clock = 0; this.T = 0; this.key = ''; this.buf = []; this.late = []; this.off = null; this.him = null; this.rtt = 0; this.n = 0; this.saved = 0; this.row = 0; this.lift = 0; this.pend = 0; this.now = null; this.sync();
  }
  seed() { return 1 + (this.rnd() * 8 | 0); }
  // the state says where we are: build the bars when that changed
  sync() {
    const s = this.s, key = s.ph === 'menu' ? 'menu' : s.mode + s.n + '/' + s.lv + '/' + s.seed; if (key !== this.key) {
      this.key = key; this.tw = s.ph === 'menu' || s.mode === 'copy' ? yard() : town(s.lv, s.seed); this.bars = make(this.tw); this.body = new Body(this.bars, LEVELS[LV[s.ph === 'menu' ? 0 : s.lv]]); this.row = 0; this.lift = 0; this.pend = 0; this.k = s.c?.k; this.buf = []; this.him = null; this.late = [];
      const at = s.mode === 'tour' && s.t && s.ph !== 'menu' ? s.t.at[this.me] : 1; this.put(Math.min(at, this.bars.length - 1)); this.out.push({ k: 'build' }); }
    if (s.c && s.c.k !== this.k) { this.k = s.c.k; this.pend = 1.1; }
  }
  put(i) { this.body.in.twist = this.input.twist; this.body.hang(i, -.12); this.out.push({ k: 'put', bar: i }); this.tell({ k: 'put', bar: i }); }
  tell(d) { this.send('e', { n: this.key, t: r3(this.clock), ...d }); }
  act(a) { if (this.host) this.judge(this.me, a); else this.send('a', a); }
  judge(who, a) { if (a.a === 'start' || a.a === 'next') a = { ...a, seed: this.seed() }; const out = []; act(this.s, who, a, out); this.push(out); }
  push(out = []) { this.send('s', { s: this.s, out }); this.dirty = true; this.hear(out); this.sync(); }
  hear(out) { for (const [k, d] of out) { this.out.push({ k: 'rule', n: k, d }); if (k === 'carry' && d.who === this.me) this.skipTo = d.bar; if (k === 'old' && d.who === this.me) this.pend = 1.1; } }
  recv(t, d) {
    if (t === 's' && !this.host) { this.s = d.s; this.ready = true; this.sync(); this.hear(d.out || []); }
    else if (t === 'a' && this.host) this.judge(1 - this.me, d);
    else if (t === 'hello' && this.host) this.push();
    else if (t === 'e') this.late.push(d);
    else if (t === 'b') { if (d.n !== this.key) return; const o = this.clock - d.t; this.off = this.off === null || o < this.off || o > this.off + 1 ? o : this.off + (o - this.off) * .004; this.buf.push(d); if (this.buf.length > 40) this.buf.shift(); if (!this.host) { const w = d.T + this.rtt / 2, e = w - this.T; this.T = Math.abs(e) > .5 ? w : this.T + e * .06; } }
  }
  step() {
    const dt = 1 / 60, b = this.body, s = this.s; this.clock += dt; this.T += dt; const ending = s.ph === 'end' && s.mode === 'tour'; Object.assign(b.in, this.input); if (ending && b.on >= 0) { b.in.grip = true; b.auto = true; }
    if (ending) { this.lift += dt; const l = this.bars.at(-1), v = Math.min(2.2, this.lift * .8); if (this.lift < 6) { l.y += v * dt; l.x += v * .35 * dt; } }
    const ev = []; b.step(ev); for (const x of this.bars) x.t = this.T;
    for (const e of ev) {
      this.out.push(e);
      if (e.k === 'release') this.tell({ k: 'release', bar: e.bar, b: e.b.map(r3) });
      if (e.k === 'catch') { e.trick.over = Math.max(0, Math.abs(e.bar - e.from) - 1); this.row++; const n = e.name = nameOf(e.trick); this.tell({ k: 'catch', bar: e.bar, name: n }); if (s.ph === 'copy' && e.bar === this.bars.length - 1) this.pend = 1.1; /* the end of the row: back to the start */ if (s.ph !== 'menu') this.act({ a: 'catch', bar: e.bar, trick: e.trick, n: s.n, k: s.c?.k }); }
      if (e.k === 'fall') { this.row = 0; this.fell = e; this.tell({ k: 'fall', x: r3(e.x), v: r3(e.v), why: e.why }); if (s.ph === 'tour' || s.ph === 'copy') this.act({ a: 'fall', last: e.last, tried: e.tried, n: s.n, k: s.c?.k }); }
    }
    if (b.down > .95 || b.y < -9) { const st = this.s; this.put(ending || st.ph === 'end' && st.mode === 'tour' ? this.bars.length - 1 : Math.min(this.bars.length - 1, st.ph === 'tour' ? backTo(st, this.tw, b.last) : 1)); }
    if (this.pend > 0 && (this.pend -= dt) <= 0) { if (b.on < 0 && !b.down) this.pend = .05; else if (!b.down && b.on !== 1) this.put(1); }
    if (this.skipTo !== undefined && !b.down) { this.put(this.skipTo); this.skipTo = undefined; }
    // the brother: shown a little late; what he did to a bar happens at that same moment
    const at = this.off === null ? null : this.clock - this.off - .1 - Math.min(.08, this.rtt * .15); this.view(at);
    this.late = this.late.filter((e) => { if (e.n !== this.key) return this.clock - (e.seen ??= this.clock) < 1; if (at !== null && e.t > at && this.clock - (e.seen ??= this.clock) < .6) return true; if (e.k === 'release' && b.on !== e.bar && this.bars[e.bar]) this.bars[e.bar].set(...e.b); this.out.push({ ...e, k: 'his', what: e.k }); return false; });
    for (let i = 0; i < this.bars.length; i++) this.bars[i].help = s.ph === 'tour' && this.him?.on === i; if (this.him && this.him.on >= 0 && this.him.on !== b.on && this.him.bar) this.bars[this.him.on]?.set(...this.him.bar);
    if (++this.n % 2 === 0) this.fast('b', { n: this.key, t: r3(this.clock), T: r3(this.T), p: [b.x, b.y, b.th, b.psi, ...b.q, ...b.hand()].map(r3), on: b.on, d: b.down ? 1 : 0, g: this.input.grip ? 1 : 0, o: b.air ? b.air.goal : -1, u: b.in.tuck ? 1 : 0, bar: b.on >= 0 ? [this.bars[b.on].bx, this.bars[b.on].by, this.bars[b.on].vx, this.bars[b.on].vy].map(r3) : 0, i: b.in.kick });
    if (this.host && s.ph === 'tour') { s.t.sec += dt; if (this.n % 300 === 0) this.dirty = true; }
  }
  view(at) {
    const B = this.buf; if (at === null || !B.length) return; while (B.length > 2 && B[1].t <= at) B.shift(); const a = B[0], z = B[1]; if (!z || at <= a.t) { this.him = { ...a, bar: a.bar, stale: at - a.t }; return; }
    const k = Math.min(1.5, (at - a.t) / (z.t - a.t)), l = (x, y) => x + (y - x) * k, far = Math.hypot(a.p[0] - z.p[0], a.p[1] - z.p[1]) > 1.2, p = far ? z.p : a.p.map((v, i) => (i === 2 || i === 3 ? l(v, near(z.p[i], v)) : l(v, z.p[i]))); this.him = { ...(k < .5 ? a : z), p, bar: a.bar && z.bar && a.on === z.on ? a.bar.map((v, i) => l(v, z.bar[i])) : k < .5 ? a.bar : z.bar, stale: Math.max(0, at - z.t) };
  }
}
