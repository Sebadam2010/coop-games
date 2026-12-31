// The rules of BEAT BACK. No DOM, no sound: node can test it. Bars are counted from the start of the song's clock, x is a place in it (12.5 = the middle of bar 12).
// G.segs says what every bar is for: [{ph, b}] sorted, the last one with b <= bar counts.
//   warm (free, both ready) > prep (the maker tries things, no clock) > make > echo > copy > join > prep of the other ... > jam > end;   lost: over
import * as VS from './versus.js'; import { BARS } from './show.js';
export const STEPS = 16, LAYERS = 8, JAM = BARS, MIN = 3, MAX = 12;
export const MODE = { relaxed: { win: .125, strings: 5 }, normal: { win: .105, strings: 3 }, nasty: { win: .075, strings: 3 } };
// what the four things of a style are called
export const NAMES = { street: ['pan', 'bucket', 'bottle', 'chicken'], pond: ['duck', 'drop', 'frog', 'bug'], arcade: ['coin', 'robot', 'ray gun', 'bomb'], own: ['yellow noise', 'blue noise', 'green noise', 'red noise'] };
export const NEW = { street: { 0: 'bell', 2: 'spring' }, pond: { 1: 'bird', 3: 'crab' }, arcade: { 0: 'star', 2: 'alien' }, own: { 1: 'bucket', 3: 'chicken' } };
export const kitOf = (G) => (G.vs ? G.turn >= 4 : G.layers.length >= 4) ? 1 : 0; // the second half: two things are new
export const nameOf = (G, l) => kitOf(G) && NEW[G.song]?.[l] || (NAMES[G.song] || NAMES.street)[l];
export const TOUR = ['street', 'pond', 'arcade', 'own'], nextOf = (id) => TOUR[(TOUR.indexOf(id) + 1) % TOUR.length]; // a finished song leads to the next level
export const dareT = (G) => G.dare && DARES[G.dare] ? DARES[G.dare].t.replace(/#(\d)/, (_, l) => nameOf(G, +l)) : '';
const has = (p, l) => p.filter((n) => n.l === l).length, kinds = (p) => new Set(p.map((n) => n.l)).size;
// show: rows to light up, no: columns that must stay empty, want: columns that need a hit. bad(p): already lost while playing.
export const DARES = {
  chicken: { t: 'Use the #3.', e: 1, ok: (p) => has(p, 3) > 0, show: [3] },
  bottle: { t: 'Hit the #2 2 times.', e: 1, ok: (p) => has(p, 2) > 1, show: [2] },
  bucket: { t: 'Hit the #1 3 times.', e: 1, ok: (p) => has(p, 1) > 2, show: [1] },
  late: { t: 'Leave the first 4 boxes empty.', e: 1, ok: (p) => !p.some((n) => n.s < 4), no: [0, 4], bad: (p) => p.some((n) => n.s < 4) },
  end: { t: 'Hit something in the last 4 boxes.', e: 1, ok: (p) => p.some((n) => n.s > 11), want: [12, 16] },
  two: { t: 'Use only 2 things.', e: 1, ok: (p) => kinds(p) === 2, bad: (p) => kinds(p) > 2 },
  three: { t: 'Use 3 different things.', e: 1, ok: (p) => kinds(p) >= 3 },
  four: { t: 'Use all 4 things.', ok: (p) => kinds(p) === 4, show: [0, 1, 2, 3] },
  six: { t: 'Make 6 hits or more.', ok: (p) => p.length >= 6 },
  both: { t: 'Hit 2 things at once.', ok: (p) => p.some((n, i) => p.some((m, j) => j > i && m.s === n.s)) },
  squawk: { t: 'Hit the #3 3 times.', ok: (p) => has(p, 3) > 2, show: [3] },
  hole: { t: 'Leave the middle 4 boxes empty.', ok: (p) => !p.some((n) => n.s > 5 && n.s < 10), no: [6, 10], bad: (p) => p.some((n) => n.s > 5 && n.s < 10) },
};
export const rng = (a) => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export function newSong({ seed = 1, mode = 'normal', warm = true, first = 0, song = 'street', vs = 0, lv = 1 } = {}) {
  const r = rng(seed), mix = (a) => a.map((v) => [r(), v]).sort((p, q) => p[0] - q[0]).map((v) => v[1]), id = Object.keys(DARES);
  const easy = mix(id.filter((k) => DARES[k].e)), all = mix([...easy.slice(3), ...id.filter((k) => !DARES[k].e)]);
  const G = { v: 1, n: 0, sid: seed, mode, song, lv, t0: 0, segs: [], who: first, turn: 0, dares: [...(lv > 1 ? [] : [null, null]), ...easy.slice(0, 3), ...all], dare: null, cur: null, tr: 1, layers: [], strings: MODE[mode].strings, max: MODE[mode].strings, fans: 0, ready: [0, 0], res: null, why: '', stat: [{ ok: 0, no: 0, made: 0 }, { ok: 0, no: 0, made: 0 }] };
  if (vs) Object.assign(G, { vs: 1, life: [VS.LIVES, VS.LIVES], old: [], step: 'proof', proof: 0, win: null }); if (warm) G.segs = [{ ph: 'warm', b: 0 }]; else prep(G, 0); return G;
}
export const segAt = (G, bar) => { let s = G.segs[0]; for (const q of G.segs) if (q.b <= bar) s = q; return s; };
const cut = (G, b) => { G.segs = G.segs.filter((s) => s.b < b).slice(-6); };
const put = (G, b, ...ph) => { cut(G, b); ph.forEach((p, i) => G.segs.push({ ph: p, b: b + i, by: G.who, ...(G.vs ? { pl: G.step === 'proof' ? G.who : 1 - G.who } : 0) })); }; // by: who makes the beat
function prep(G, b, why = '') { put(G, b, 'prep'); G.dare = G.vs ? null : G.dares[G.turn % G.dares.length] ?? null; if (G.vs) G.step = 'proof'; G.cur = null; G.tr = 1; G.why = why; G.mk = null; }
// The next bar line that both PCs can still hear about in time.
const soon = (x) => Math.ceil(x + .4);
export const sig = (p) => p.map((n) => n.s * 4 + n.l).sort((a, b) => a - b);
export function check(G, pat) { // '' = fine, or one plain line
  if (pat.length < MIN) return `Too few hits. Make ${MIN} or more.`; if (pat.length > MAX) return `Too many hits. ${MAX} at most.`;
  const a = sig(pat); for (const L of G.vs ? G.old.map((pat) => ({ pat })) : G.layers) { const b = sig(L.pat), same = a.filter((v) => b.includes(v)).length; if (a.length + b.length - 2 * same <= 1) return 'You had that beat already. Change it.'; }
  if (G.vs && !VS.enough(G, pat)) return `Not enough: ${VS.needT(G)}`; const d = G.dare && DARES[G.dare]; return d && !d.ok(pat) ? dareT(G) : '';
}
export const worth = (p) => p.length * 2 + p.filter((n) => n.s % 2).length * 3 + p.filter((n) => n.s % 4 === 2).length + (kinds(p) - 1) * 3; // fans: more hits, off-beats and things bring more
export const slips = (n) => n >= 9 ? 2 : 1; // forgiven mistakes
// Everything a player (or the clock) can do. All return true when G changed.
export function space(G, p, x) {
  const s = segAt(G, Math.floor(x)), last = G.segs[G.segs.length - 1];
  if (last.ph === 'warm') { G.ready[p] = G.ready[p] ? 0 : 1; if (G.ready[0] && G.ready[1]) { G.ready = [0, 0]; prep(G, soon(x)); } return true; }
  if (last.ph === 'prep' && G.who === p && x >= last.b - .2) { const b = soon(x); G.mk = b; put(G, b, 'make', 'echo', 'copy', 'join'); G.why = ''; return true; }
  if (s.ph === 'jam' && x < last.b - 1) { G.ready[p] = G.ready[p] ? 0 : 1; if (G.re || G.ready[0] && G.ready[1]) { G.ready = [0, 0]; const b = soon(x); cut(G, b); G.segs.push({ ph: 'end', b }); } return true; }
  return false;
}
export function made(G, p, { b, pat }, x = b + 1) {
  if (p !== G.who || G.cur || G.mk !== b) return false; const bad = check(G, pat); if (bad) { prep(G, Math.max(b + 1, Math.floor(x)), bad); return true; }
  G.cur = pat.map((n) => ({ ...n })); G.stat[p].made += pat.length; return true;
}
export function verdict(G, p, { b, ok, none, miss = 0, tr }, x = b + 1) {
  const nx = Math.max(b + 2, soon(x)); // a very late message must not write bars into the past
  const s = segAt(G, b); if (p !== VS.plOf(s) || s.ph !== 'copy' || s.b !== b || G.res?.b === b || !G.cur) return false;
  if (none) { put(G, soon(x), 'echo', 'copy', 'join'); G.why = 'The beat came late. Listen again.'; return true; } // his PC never got the beat: no fault of his
  const st = G.stat[p]; G.ready = [0, 0];
  if (G.vs) { const go = VS.settle(G, { b, ok: !!ok, miss, tr }); if (!go) { cut(G, nx); G.segs.push({ ph: 'replay', b: nx, by: G.who }, { ph: 'end', b: nx + 1 }); if (!G.res.tr) G.segs.splice(-2, 1), G.segs.at(-1).b = nx; return true; } if (G.step === 'try' && G.res.step === 'proof') { put(G, nx, ...go); return true; }
    cut(G, nx); if (go.length) G.segs.push({ ph: 'replay', b: nx, by: G.who }); const keep = G.segs; G.who = 1 - G.who; G.turn++; prep(G, nx + go.length); G.segs = [...keep, G.segs.at(-1)].slice(-8); return true; }
  if (ok) { const pts = worth(G.cur); G.layers.push({ by: G.who, pat: G.cur, at: b + 1, pts, kit: kitOf(G) }); G.fans += pts; st.ok++; G.res = { b, kind: 'got', pts, miss }; }
  else if (G.tr === 1) { G.res = { b, kind: 'again', miss }; G.tr = 2; put(G, nx, 'echo', 'copy', 'join'); G.why = ''; return true; }
  else { G.strings--; st.no++; G.res = { b, kind: 'broke', miss }; if (G.strings <= 0) { put(G, nx, 'over'); return true; } }
  if (G.layers.length >= LAYERS) { G.solo = [[], []]; G.last = [0, 0]; cut(G, nx); G.segs.push({ ph: 'jam', b: nx }, { ph: 'end', b: nx + JAM }); return true; }
  G.who = 1 - G.who; G.turn++; prep(G, nx); return true;
}
// Host, all the time: a message that is late gets one more bar instead of a verdict.
export function tick(G, x) {
  const L = G.segs[G.segs.length - 1]; if (L.ph === 'end' && x >= L.b && G.segs.length > 1) { G.segs = [L]; G.ready = [0, 0]; return true; }
  const b = Math.floor(x), f = x - b, s = segAt(G, b);
  if (s.ph === 'echo' && !G.cur && f > .55 && s.b === b) { G.late = (G.late || 0) + 1; if (G.late > 4) { G.late = 0; prep(G, b + 1, 'The beat got lost. Make it again.'); } else put(G, b + 1, 'echo', 'copy', 'join'); return true; }
  if (s.ph === 'join' && s.b === b && G.res?.b !== b - 1 && G.res?.b !== b - 1 - (s.w || 0) && f > .5) { const w = (s.w || 0) + 1; if (w > 4) { put(G, b + 1, 'echo', 'copy', 'join'); G.why = 'Connection was slow. Listen again.'; } else { cut(G, b + 1); G.segs.push({ ph: 'join', b: b + 1, w, by: s.by }); } return true; }
  if (G.cur) G.late = 0; return false;
}
// After a lost connection or a refresh: go on from bar b at a safe place.
export function rewind(G, b) {
  if (G.vs && G.win !== null) { delete G.at; G.ready = [0, 0]; G.segs = [{ ph: 'end', b }]; return true; } const p = G.at || (G.segs.some((s) => s.ph === 'jam') ? 'jam' : G.segs[G.segs.length - 1].ph); delete G.at; G.ready = [0, 0]; if (G.res) G.res.b = -99;
  if (p === 'warm' || p === 'over' || p === 'end') G.segs = [{ ph: p, b }]; else if (G.layers.length >= LAYERS) G.last = [0, 0], G.segs = [{ ph: 'jam', b }, { ph: 'end', b: b + JAM }]; else if (G.cur) { G.segs = []; put(G, b, 'echo', 'copy', 'join'); } else { G.segs = []; prep(G, b); }
  return true;
}
// Judges one copy while it is played. t = seconds from the start of the bar as the player hears it, at(n) = when a note of the beat sounds.
export class Judge {
  constructor(pat, win, at) { this.N = pat.map((n) => ({ s: n.s, l: n.l, t: at(n), st: 0, e: 0 })); this.win = win; this.x = []; this.done = false; }
  hit(l, t) {
    let q = null; for (const n of this.N) if (!n.st && n.l === l && Math.abs(n.t - t) <= this.win && (!q || Math.abs(n.t - t) < Math.abs(q.t - t))) q = n;
    if (q) { q.st = 1; q.e = t - q.t; return { k: 'g', i: this.N.indexOf(q), e: q.e }; }
    for (const n of this.N) if (!n.st && Math.abs(n.t - t) <= this.win * .8 && (!q || Math.abs(n.t - t) < Math.abs(q.t - t))) q = n; // the right moment, the wrong thing: one mistake, not two
    if (q) { q.st = 2; this.x.push({ l, t, w: 1 }); return { k: 'w', i: this.N.indexOf(q) }; }
    this.x.push({ l, t }); return { k: 'x' };
  }
  pass(t) { const m = []; for (const n of this.N) if (!n.st && t > n.t + this.win) { n.st = 3; m.push(this.N.indexOf(n)); } return m; }
  end(free = slips(this.N.length)) { this.pass(99); const miss = this.N.filter((n) => n.st > 1).length + this.x.filter((x) => !x.w).length; this.done = true; return { ok: miss <= free, miss, off: this.N.filter((n) => n.st === 1).map((n) => n.e) }; }
}
