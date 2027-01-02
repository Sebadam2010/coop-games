// The duel: who solos when, what the groove opens, what he takes and what you win back. Pure rules, no sound, no DOM.
// A round is 4 bars. Bars 1-2: HE calls. Bars 3-4: ONE of you answers with the same shape. The other one plays the groove all 4 bars.
// The groove lights lamps (0..4). Every solo note needs 0..4 lamps: with too few it stays shut and cannot be played.
import { ROUNDS, soloist, roundAt, roundBar, barAt, BAR, BEAT, END, CUTS, FINALE, LAST } from './song.js';
// the last bar of a solo is decided only when the solo starts, so the groove before it counts to its end
export const due = (n, s) => n.t - s >= LOCK && (n.t < barAt(roundBar(n.r) + 3) - .05 || s >= barAt(roundBar(n.r) + 2) - .1);
export const LOCK = 1.15; // seconds before a solo note at which it is decided whether it is open
// how long he plays over the solo: nobody hit the red bar = all that is left, one did = a moment
export const OVER = [9, 1.3];
export const PUSH = [.19, .205, .22, .235], GAIN = .225, CUTWIN = [.2, .18, .16, .14];
// The lamps of one groove player. n = groove notes in the first two bars: playing them all from nothing lights all four
export class Lamps { constructor(f = 0) { this.f = f; } get on() { return Math.floor(this.f + 1e-6); }
  hit(n) { this.f = Math.min(4.6, this.f + 4.7 / Math.max(4, n)); } miss(n) { this.f = Math.max(0, this.f - 5.5 / Math.max(6, n)); } stray() { this.f = Math.max(0, this.f - .3); } next() { this.f = Math.min(1.5, this.f * .4); } }
export const fresh = () => ({ hit: 0, fine: 0, miss: 0, stray: 0, best: 0, run: 0, open: 0, solo: 0, soloAll: 0, lamps: 0, echo: 0, cuts: 0, cutsAll: 0 });
export class Duel {
  // lv: levels of both, parts: ['drums','sax'], size: (p, round) => { groove, solo, echo } how many notes there are
  constructor({ lv, parts, size, room = 0, stats }) { Object.assign(this, { lv, parts, size, room, stats: stats || [fresh(), fresh()], out: [], ended: false, rounds: [] }); this.cut = {}; }
  start(from) { this.r = -1; this.last = from; this.ended = false; this.cut = {}; this.lamps = new Lamps(from > barAt(6) ? 1 : 0); this.echo = 0; this.won = 0; this.hot = -1; }
  say(k, x = {}) { this.out.push({ k, ...x }); } take() { return this.out.splice(0); }
  // the one who leads is pushed harder: it stays a fight until the last round
  get push() { return (PUSH[this.lv[0]] + PUSH[this.lv[1]]) / 2 * (1 + (this.room > 0 ? .5 : .3) * this.room); }
  move(d) { this.room = Math.max(-1, Math.min(1, this.room + d)); }
  who(r) { return this.parts.indexOf(soloist(r)); } // which player solos
  // what a player's own PC judged. d: { k: hit|miss|wrong|stray|shut, kind: groove|solo|echo|final, r, fine, n: notes of this kind in the round }
  note(p, d) { const s = this.stats[p], good = d.k === 'hit'; if (d.kind === 'echo') { if (good) { s.echo++; if (d.r === this.r) this.echo = Math.min(1, this.echo + 1 / Math.max(1, d.n)); } return; }
    if (d.k === 'shut') { s.soloAll++; return; } if (good) { s.hit++; if (d.fine) s.fine++; s.run++; s.best = Math.max(s.best, s.run); } else { s.run = 0; if (d.k === 'miss') s.miss++; else s.stray++; }
    if (d.kind === 'groove') { const b = this.lamps.on; if (good) this.lamps.hit(d.n); else if (d.k === 'stray') this.lamps.stray(); else this.lamps.miss(d.n); if (this.lamps.on > b) s.lamps++; }
    if (d.kind === 'solo' || d.kind === 'final') { if (d.k !== 'stray') s.soloAll++; if (good) { s.solo++; const g = GAIN * (d.kind === 'final' ? .9 : 1) / Math.max(1, d.n) * (d.fine ? 1.1 : .95) * (d.kind === 'final' ? 1 : (.72 + .075 * this.lamps.on) * (this.hot === d.r ? 1.35 : 1)); this.move(g); this.won += g; } else if (d.k !== 'shut') this.move(-.004); } }
  // both must press SPACE on his bar. Every PC judges its own hand
  space(p, id, ok) { const c = this.cut[id] ??= { a: [null, null] }; if (c.a[p] === null) c.a[p] = ok; }
  settle(c, s) { const q = this.cut[c.id] ??= { a: [null, null] }; if (q.done) return; if (q.a.every((x) => x !== null) || s > c.t + .75) { q.done = true; const n = q.a.filter(Boolean).length; for (const p of [0, 1]) { this.stats[p].cutsAll++; if (q.a[p]) this.stats[p].cuts++; } const d = c.last ? [-.06, .03, .12][n] : [-.13, -.05, .05][n]; if (n === 2 && !c.last) this.hot = c.id; this.move(d); this.say('cut', { id: c.id, t: c.t, n, a: q.a.map(Boolean), last: !!c.last, room: this.room }); } }
  tick(s) { if (this.ended) return; const dt = Math.max(0, Math.min(.2, s - this.last)); this.last = s; const r = roundAt(s);
    if (r !== this.r && r >= 0 && r < ROUNDS) { if (this.r >= 0) this.close(); this.r = r; this.echo = 0; this.won = 0; this.lamps.next(); this.say('round', { r, solo: this.who(r), room: this.room }); }
    if (r >= ROUNDS && this.r >= 0 && this.r < ROUNDS) { this.close(); this.r = ROUNDS; this.lamps.f = Math.max(2, this.lamps.f); this.say('finale', { room: this.room }); }
    // his call: the room turns to him. Echoing him takes away up to a third of it
    if (r >= 0 && r < ROUNDS) { const u = s - barAt(roundBar(r)); if (u < 2 * BAR) this.move(-this.push * dt / (2 * BAR) * (1 - .35 * this.echo)); }
    for (const c of CUTS) if (s > c.t + .05 && s < c.t + 3) this.settle(c, s);
    if (s > END) { this.ended = true; this.say('end', { room: this.room, won: this.room > 0 }); } }
  close() { const q = { r: this.r, won: this.won }; this.rounds.push(q); this.say('answer', { r: this.r, solo: this.who(this.r), won: this.won, full: this.won / GAIN, room: this.room }); }
}
// stars: 1 for the end, the rest for what you did
export const marks = (st, room) => { const a = st.reduce((s, x) => s + x.hit, 0) / Math.max(1, st.reduce((s, x) => s + x.hit + x.miss + x.stray, 0)); return { acc: a, stars: room <= 0 ? (room > -.35 ? 2 : 1) : a > .95 && room > .7 ? 5 : a > .85 && room > .35 ? 4 : 3 }; };
