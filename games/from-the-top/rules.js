// The conductor and what the band has done to deserve him. Pure, runs on the host. Time is always seconds of the song (negative or before `from` while he counts in).
// Everything that will be seen is announced ahead with its own time, so that both PCs show it at the same beat.
import { BEAT, BAR, barAt, barOf, SONG, END, riff } from './song.js';
export const BOTS = ['dennis', 'walter'], THINGS = ['stand', 'chair', 'trombone', 'cymbal', 'bass', 'chair', 'stand'];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), rng = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const onBeat = (s, two = false) => { const u = BEAT * (two ? 2 : 1); return SONG.lead + Math.ceil((s - SONG.lead) / u - 1e-6) * u; };
// how fast he boils over while he stares, and what a wrong note costs, by level
const BOIL = [14, 11, 9, 7.5], COST = [.07, .085, .1, .11];
// until when he comes down to you: then the stop, or the last bars, where he says goodbye in his own way
export const hushOf = (stopped) => stopped ? barAt(37) : barAt(SONG.stop) - 1, riffBar = (s) => barOf(s + 1.5) + 1, riffFits = (s, stopped) => barAt(riffBar(s) + 2) < hushOf(stopped), LAST = barAt(40) + BEAT * 2;
export const fresh = () => ({ hit: 0, fine: 0, miss: 0, stray: 0, thrown: 0, ducked: 0, stare: 0, saved: 0, best: 0, run: 0 });
export class Band {
  constructor({ seed = 1, lv = [1, 1], parts = ['drums', 'horn'], stats, dents, temper, stopped = false } = {}) { Object.assign(this, { r: rng(seed), lv, parts, stopped, out: [], log: [], last: -99, id: 0, n: 0, temper: temper || [0, 0], stats: stats || [fresh(), fresh()], dents: dents || [0, 0], con: { k: 'podium', at: -99, until: -99 }, thr: null, riff: null, cool: [-99, -99], demo: false, botNext: barAt(10) + 2, visits: 0 }); }
  say(k, d = {}) { const e = { k, ...d }; this.out.push(e); return e; }
  take() { return this.out.splice(0); }
  go(k, s, sec, d = {}) { const at = d.at ?? s; this.con = { k, at, until: at + sec, ...d }; this.say('con', { con: { ...this.con } }); }
  // `from`: the song is (again) started there
  start(from) { this.now = from - 9; this.ended = false; this.cool = [-99, -99]; this.fin = false; this.flying = []; this.thr = null; this.riff = null; this.demo = from > barAt(3); this.botNext = Math.max(this.botNext, from + BAR); this.temper = this.temper.map((v) => Math.min(v, .3)); this.go('podium', from - 9, 9); this.free = from + BAR * 1.5; }
  // verdict of a player's own PC
  note(p, e, s = this.now) { const S = this.stats[p], T = this.con, here = T.k === 'stare' && T.who === p, c = COST[this.lv[p]] * (here ? 1.4 : 1); let d = 0;
    if (e.k === 'hit') { S.hit++; if (e.fine) S.fine++; S.run++; S.best = Math.max(S.best, S.run); d = e.fine ? -.012 : -.005; } else if (e.k === 'miss' || e.k === 'wrong') { S.miss++; S.run = 0; d = c; } else if (e.k === 'stray') { S.stray++; S.run = 0; d = c * .6; } else if (e.k === 'cut') d = c * .4;
    if (d > 0 && !e.free) this.log.push({ who: p, t: s }); this.temper[p] = clamp(this.temper[p] + (e.free ? 0 : d)); }
  bot(who, s, sec = BEAT) { this.log.push({ who, t: s }); this.say('clam', { who, at: s, sec }); }
  // the brother's risky riff: only while he stares at the other one
  canRiff(p, s) { return this.con.k === 'stare' && this.con.who === 1 - p && !this.riff && s > this.cool[p] && riffFits(s, this.stopped); }
  hush() { return hushOf(this.stopped); }
  askRiff(p, s) { if (!this.canRiff(p, s)) return false; const bar = riffBar(s); this.riff = { p, bar, hit: 0, all: riff(this.parts[p], this.lv[p], bar).length, end: barAt(bar + 2) }; this.say('riff', { p, bar }); return true; }
  riffHit(p) { if (this.riff?.p === p) this.riff.hit++; }
  // did the one it was thrown at get down in time? His own PC says so
  ducked(id, ok, s) { const t = this.flying?.find((x) => x.id === id && !x.done); if (!t) return; t.done = true; const p = t.who, S = this.stats[p]; S.thrown++; if (ok) { S.ducked++; } else { this.dents[p]++; } const bump = ok && this.r() < .75 ? BOTS[Math.floor(this.r() * 2)] : null; this.say('thrown', { id, who: p, ok, bump, obj: t.obj, dents: [...this.dents] }); if (bump) this.say('clam', { who: bump, at: s, sec: BEAT * 4, hurt: true }); }
  hurl(who, at, sec = .55, x = {}) { const obj = x.obj || THINGS[this.n++ % THINGS.length], e = { id: ++this.id, who, at, obj, fly: sec, ...x }; (this.flying ??= []).push({ ...e }); this.say('throw', e); return e; }
  tick(s) { const dt = clamp(s - (this.now ?? s), 0, .2), c = this.con; this.now = s; if (this.ended) return;
    if (s > END + 2) { this.ended = true; this.say('end'); return; }
    if (!this.stopped && s >= barAt(SONG.stop)) { this.stopped = true; this.ended = true; this.say('stop', { truth: this.truth(s) }); return; }
    for (const t of this.flying || []) if (!t.done && typeof t.who === 'number' && s > t.at + 2) this.ducked(t.id, false, s); // no word from his PC
    if (this.riff && s > this.riff.end + .7) { const { p, hit, all } = this.riff, ok = hit / all >= .6; this.riff = null; this.cool[p] = s + BAR; this.say('riffed', { p, ok, hit, all }); if (ok) { this.stats[p].saved++; this.temper[1 - p] *= .25; if (this.con.k === 'stare' && this.con.who === 1 - p) { this.temper[p] = Math.max(.3, this.temper[p] * .6); const hit = onBeat(s + 2.9, true); if (hit > this.hush() - 5) this.go('leave', s, BAR, { who: 1 - p, calm: true }); else { const b = BOTS[this.visits % 2]; this.go('leave', s, hit - s, { who: 1 - p, victim: b, next: p, hit }); this.hurl(b, hit, .55, { rage: true }); } } } else this.temper[p] = clamp(this.temper[p] + .15); return; }
    if (this.stopped && !this.fin && s >= barAt(38)) { this.fin = true; this.go('leave', s, LAST - s, { who: null, victim: 'both', hit: LAST, calm: false }); this.hurl(0, LAST, .55, { fin: true }); this.hurl(1, LAST, .55, { fin: true }); return; } // the last word is his
    if (this.fin) return; if (s < this.free && c.k === 'podium') return;
    if (c.k === 'podium') { if (s > this.hush() - 9) { /* too late for a whole visit */ } else {
        if (!this.demo && s > barAt(3)) { this.demo = true; this.bot('dennis', barAt(4) + BEAT * 2, BEAT * 1.4); this.visit('dennis', barAt(4) + BEAT * 3); return; }
        const p = this.temper[0] >= this.temper[1] ? 0 : 1, due = s - c.at > (this.visits ? BAR * 3.5 : BAR * 2.5); if (this.demo && (this.temper[p] > .42 || due)) { this.visit(this.temper[0] === this.temper[1] ? (this.visits + (this.r() < .5 ? 0 : 1)) % 2 : p, s); return; } }
      if (s > this.botNext) { this.botNext = s + BAR * (3 + this.r() * 4); this.bot(BOTS[Math.floor(this.r() * 2)], onBeat(s + .4)); } }
    if (c.k === 'walk' && s >= c.until) { const bot = typeof c.who === 'string'; this.go('stare', s, bot ? BAR * 1.6 : 60, { who: c.who }); if (!bot) { this.temper[c.who] = Math.max(.25, Math.min(.5, this.temper[c.who])); this.say('stare', { who: c.who }); } }
    if (c.k === 'stare') { const p = c.who; if (typeof p === 'number') { this.stats[p].stare += dt; if (this.riff) this.temper[p] = Math.min(.97, this.temper[p]); else this.temper[p] = clamp(this.temper[p] + dt / BOIL[this.lv[p]]); }
      const bot = typeof p === 'string'; if (s > this.hush()) this.go('leave', s, BAR, { who: p, calm: true }); else if (bot ? s >= c.until : this.temper[p] >= 1) { const go = s, hit = onBeat(s + 3.1, true); if (!bot && hit > this.hush() + .6) { this.go('leave', s, BAR, { who: p, calm: true }); return; } this.go('leave', go, hit - go, { who: p, hit }); this.hurl(p, hit); if (!bot) this.temper[p] = .1; } }
    if (c.k === 'leave' && s >= c.until) { const w = c.victim ?? c.who; if (!c.calm && typeof w === 'string') this.say('clam', { who: w, at: s, sec: BEAT * 4, hurt: true }); if (c.next !== undefined) { this.visit(c.next, s + .4, null); return; } this.go('podium', s, 99, {}); this.free = s + BAR; } }
  visit(who, s, was = this.con.who) { const at = onBeat(s); this.visits += typeof who === 'number' ? 1 : 0; this.go('walk', s, BEAT * 5, { at, who, was }); }
  truth(s) { const l = this.log.filter((x) => x.t > s - BAR * 8); return l.at(-1)?.who ?? 'dennis'; }
}
// "Who was that?" a and b: 0, 1 (a player) or the name of a bot. Same story works, even if it is a lie. Different stories: a chair for each.
// Blaming one of the band for your own mistake works half of the time (roll: 0 to 1).
export function verdict(a, b, truth, roll = 1) { if (a !== b) return { k: 'split', chairs: [0, 1] }; if (typeof a === 'string' && typeof truth === 'number' && roll < .5) return { k: 'caught', who: a, lie: true, chairs: [0, 1] }; if (typeof a === 'string') return { k: 'bot', who: a, lie: a !== truth, chairs: [] }; return { k: a === truth ? 'honest' : 'martyr', who: a, lie: a !== truth, chairs: [a] }; }
// how the evening went, 0 to 5
export const marks = (st) => { const all = st.reduce((q, s) => q + s.hit + s.miss, 0), a = st.reduce((q, s) => q + s.hit, 0) / (all || 1), f = st.reduce((q, s) => q + s.fine, 0) / (all || 1); return { acc: a, stars: a < .5 ? 0 : a < .68 ? 1 : a < .8 ? 2 : a < .9 ? 3 : a < .96 || f < .4 ? 4 : 5 }; };
