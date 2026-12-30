// Finds and plays shots: which angle, which power, when to pull the line tight and when to let go. Used by the simulation and the browser test only.
import { THINGS } from './town.js'; import { launch, fly, step, FISH, inThing } from './flight.js';
const ALL = Object.fromEntries(THINGS.map((t) => [t.id, true])), T = Object.fromEntries(THINGS.map((t) => [t.id, t]));
const go = (s, seq, n) => { const f = FISH[s.k]; while (!s.done && n-- > 0) { step(s, ALL); for (const t of THINGS) if (Math.abs(t.x - s.x) < t.w + f.r && Math.abs(t.y - s.y) < t.h + f.r && !seq.some((q) => q[0] === t.id) && inThing(t, s.x, s.y, f.r)) seq.push([t.id, s.x, s.y]); } };
const r1 = (v) => Math.round(v * 10) / 10, clone = (s) => ({ ...s, got: [], weak: undefined });
// All flights from one place with every thing passable. {a (degrees), p, log, sw (swung), seq: things on the way, x, y: where it ends}
export function options(kind, x, y, { da = 12, pows = [.72, 1], dr = 7, holds = [0, 20], line = true } = {}) {
  const out = []; for (let a = -40; a <= 220; a += da) for (const p of pows) {
    const L = () => launch(kind, x, y, a * Math.PI / 180, p), put = (log, s, seq, sw) => out.push({ a, p, log, sw, seq: seq.slice(0, 5).map(([i, x, y]) => [i, r1(x), r1(y)]), x: r1(s.x), y: r1(s.y) }); { const s = L(), q = []; go(s, q, 500); put([], s, q, false); } if (!line) continue; let was = -1;
    for (const h of p < 1 ? holds.slice(0, 1) : holds) { const s = L(), q = []; while (!s.done && s.n < 160 && s.post < 0) { s.held = s.n >= h; go(s, q, 1); } if (s.post < 0 || s.n === was) continue; was = s.n; for (let i = 0; s.post >= 0 && i < 150; i++) { if (i % dr === 2) { const c = clone(s), r = q.slice(); c.held = false; go(c, r, 400); put([[h, 1], [s.n, 0]], c, r, true); } go(s, q, 1); } if (s.done) put([[h, 1]], s, q, true); }
  } return out;
}
export const SLOW = .5; // time runs at half speed while a fish swings on the line
export const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.2832 * Math.random());
export const SKILL = { bad: { ang: 5, pow: .08, ms: 95, tries: 0 }, average: { ang: 2.5, pow: .05, ms: 55, tries: 5 }, good: { ang: 1.2, pow: .025, ms: 28, tries: 10 } };
// The same shot, done by a human hand: a bit off in angle, power and timing.
export function human(kind, x, y, gone, o, k) { const s = launch(kind, x, y, (o.a + gauss() * k.ang) * Math.PI / 180, Math.max(.3, Math.min(1, o.p + gauss() * k.pow))), d = () => gauss() * k.ms / 16.7, log = o.log.map(([n, h]) => [Math.max(0, Math.round(n + (h ? (n ? d() : 0) : d() * SLOW))), h]); if (log.length === 2 && log[1][0] <= log[0][0]) log[1][0] = log[0][0] + 1; return fly(s, log, gone, 700); }
export const cache = new Map(); export function shots(kind, x, y, line = true) { const like = kind === 'flyer' ? 'flyer' : FISH[kind].size > 3 ? 'shark' : 'bass', k = [like, Math.round(x / 1.5), Math.round(y / 1.5), line].join(); let o = cache.get(k); if (!o) cache.set(k, o = options(like, x, y, { line })); return o; }
// called: {id: true}. row: hits in a row so far. more: something is burped after this one, so where it lands counts too.
export function choose(kind, x, y, gone, called, row, more, k, line = true) {
  const size = FISH[kind].size, best = {}; for (const o of shots(kind, x, y, line)) { let f = { id: null, x: o.x, y: o.y }; for (const [id, X, Y] of o.seq) if (!gone[id]) { f = { id: size >= T[id].need ? id : null, x: X, y: Y }; break; } const key = f.id ? (o.sw ? 's' : '') + f.id : 'x' + Math.round(f.x / 6); (best[key] ??= { v: f.id ? T[f.id].pay * (called[f.id] ? 3 : 1) * (o.sw ? 2 : 1) * (row + 1) : 0, f, l: [] }).l.push(o); }
  const near = (f) => THINGS.filter((t) => !gone[t.id] && t.id !== f.id && Math.hypot(t.x - f.x, t.y - f.y) < 17).length; let top = null; const c = Object.values(best).map((b) => ({ ...b, v: b.v + (more ? Math.min(4, near(b.f)) * 50 * (row + 1.5) : 0) })).sort((p, q) => q.v - p.v).slice(0, k.tries ? 6 : 2);
  for (const b of c) for (let i = 0; i < (k.tries ? 4 : 1); i++) { const o = b.l[Math.floor(Math.random() * b.l.length)]; let h = 0; for (let j = 0; j < k.tries; j++) { const s = human(kind, x, y, gone, o, k); if (b.f.id ? s.got.includes(b.f.id) : Math.abs(s.x - b.f.x) < 4) h++; } const e = k.tries ? h / k.tries * b.v : b.v; if (!top || e > top.e) top = { e, o, want: b.f.id, p: k.tries ? h / k.tries : null }; }
  return top;
}
