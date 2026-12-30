// The rules, run by the host only. No DOM, no three.js. Everything a player does comes in through cmd(who, kind, data).
import { trace, newThings, bound, dist, YARD } from './flight.js'; import { YARDS, GADGETS, THINGS, world, thing, nameOf } from './yard.js';
export const VIDEOS = 3, CIRCLE = 3, PAY = 100; // the first new thing pays 100, the next 200, the next 300 ...
export const MODE = { relaxed: { speed: 5.6, spare: 2, goal: 6000 }, normal: { speed: 5, spare: 1, goal: 7500 }, nasty: { speed: 4.6, spare: 0, goal: 7500 } };
export const KIT = [[], ['pan', 'tramp'], ['pan', 'tramp', 'gutter']]; // gadgets per video
// Two new things in one hit pay double, three or more pay triple.
export const gainOf = (n, k) => { let s = 0; for (let i = 1; i <= k; i++) s += n + i; return PAY * s * Math.min(3, k); }, H = Math.hypot;
// Every video has one wanted thing: touch it and catch the ball, and you win a spare ball.
export const WANTED = ['bell', 'stall', 'coop'];
export const slim = (P, t) => ({ a: P.a.filter((a) => a[0] < t), c: P.c.filter((c) => c.t < t).map(({ t, id, p }) => ({ t, id, p })), T: Math.round(t * 1e3) / 1e3, end: 'caught', land: P.land });
export const fits = (S, k, x, z) => { if (!(Math.abs(x) < YARD.x - 1.2 && z > YARD.z0 + 1.5 && z < YARD.z1 - 1.2) || H(x - S.at[0], z - S.at[2]) < 2.6) return false; const r = k === 'gutter' ? 1.5 : 1.3; for (const [id, a] of Object.entries(YARDS[S.yard].at)) for (const s of thing(id, a).s) if (dist(s, x, 1.2, z) < r) return false; return S.gads.every((g) => g[0] === k || H(g[1] - x, g[2] - z) > 2.8); };
export class Rules {
  constructor({ mode = 'normal', first = 0, saved = null, out = () => {}, save = () => {} } = {}) { this.out = out; this.saveFn = save; if (saved?.S?.v === 1) { this.S = saved.S; this.legs = saved.legs; const S = this.S; if (S.phase === 'fly') S.phase = 'aim'; S.ready = false; S.post = [0, 0]; S.next = [0, 0]; S.n++; } else { this.legs = []; this.S = { v: 1, id: Math.random().toString(36).slice(2, 9), mode, phase: 'cards', n: 1, video: 0, total: 0, goal: MODE[mode].goal, first, results: [], next: [0, 0], post: [0, 0], stats: { hits: [0, 0], catches: [0, 0], dives: [0, 0], misses: [0, 0], best: 0, combo: 0, run: 0 } }; this.video(0); this.S.phase = 'cards'; } }
  video(v) { const S = this.S; this.legs = []; Object.assign(S, { phase: 'aim', video: v, yard: v % YARDS.length, hitter: (S.first + v) % 2, at: [YARDS[v % 3].start[0], 1.3, YARDS[v % 3].start[1]], used: [], pot: 0, spare: MODE[S.mode].spare, ready: false, post: [0, 0], next: [0, 0], gads: [], locked: [], kit: KIT[v] || KIT[2], wanted: WANTED[v % 3], last: null, miss: null }); }
  get W() { return world(this.S.yard, this.S.gads); }
  up(quiet) { this.S.n++; this.out(this.S, this.legs); if (!quiet) this.save(); }
  save() { this.saveFn({ S: this.S, legs: this.legs }, `Video ${this.S.video + 1} of ${VIDEOS}, ${this.S.total.toLocaleString('en')} likes`); }
  cmd(w, k, d) { const S = this.S, H1 = S.hitter === w; if (w !== 0 && w !== 1) return false;
    if (k === 'next') { if (!['cards', 'posted', 'lost', 'end'].includes(S.phase) || d?.p !== S.phase) return false; S.next[w] = d.on === false ? 0 : 1; if (S.next[0] && S.next[1]) this.go(); this.up(); return true; }
    if (S.phase === 'aim') {
      if (k === 'ready' && !H1) { if (S.ready === !!d.on) return false; S.ready = !!d.on; if (S.ready) S.post = [0, 0]; this.up(true); return true; }
      if (k === 'post' && S.pot > 0) { S.post[w] = d.on ? 1 : 0; if (d.on) S.ready = false; if (S.post[0] && S.post[1]) this.post(); this.up(); return true; }
      if (k === 'hit' && H1) { if (!S.ready || !d?.P?.a?.length || H(d.P.a[0][1] - S.at[0], d.P.a[0][3] - S.at[2]) > .1) return false; S.phase = 'fly'; S.P = d.P; S.post = [0, 0]; S.stats.hits[w]++; this.up(true); return true; }
      if (k === 'gad' && !H1) { const [t, x, z, y] = d.g; if (!S.kit.includes(t) || S.locked.includes(t)) return false; const rest = S.gads.filter((g) => g[0] !== t); if (d.off) S.gads = rest; else if (fits(S, t, x, z)) S.gads = [...rest, [t, x, z, y].map((v) => typeof v === 'number' ? Math.round(v * 1e3) / 1e3 : v)]; else return false; this.up(true); return true; }
      return false; }
    if (S.phase === 'fly') { if (k === 'done' && !H1) { this.done(w, d); this.up(); return true; } if (k === 'stop') { S.phase = 'aim'; S.ready = false; S.P = null; this.up(); return true; } }
    return false; }
  // The catcher's own page decides whether he had it: he is judged by what he saw.
  done(w, d) { const S = this.S, P = S.P, h = 1 - w; S.P = null; S.ready = false; S.post = [0, 0]; S.stats.run += d.run || 0; if (d.dive) S.stats.dives[w]++;
    if (d.ok) { const got = newThings(P, S.used, d.t), pot0 = S.pot; S.pot += gainOf(S.used.length, got.length); S.used = [...S.used, ...got]; for (const c of P.c) if (c.t < d.t && c.id[0] === '+' && !S.locked.includes(c.id.slice(1))) S.locked.push(c.id.slice(1)); const want = S.wanted && got.includes(S.wanted); if (want) { S.spare++; S.wanted = null; } this.legs.push({ by: h, x: S.at[0], z: S.at[2], y: S.at[1], got, P: slim(P, d.t) }); S.stats.catches[w]++; S.stats.combo = Math.max(S.stats.combo, got.length); S.at = [Math.round(d.x * 1e3) / 1e3, 1.3, Math.round(d.z * 1e3) / 1e3]; S.hitter = w; S.miss = null; S.last = { ok: 1, got, gain: S.pot - pot0, want, dive: !!d.dive, by: w, n: S.n };
      if (S.gads.some((g) => H(g[1] - S.at[0], g[2] - S.at[2]) < 1)) S.gads = S.gads.filter((g) => S.locked.includes(g[0]) || H(g[1] - S.at[0], g[2] - S.at[2]) >= 1); S.phase = 'aim'; }
    else { S.stats.misses[w]++; S.miss = { a: P.a, c: P.c.map(({ t, id, p }) => ({ t, id, p })), T: P.T, land: P.land, end: P.end }; S.last = { ok: 0, d: Math.round((d.d || 0) * 10) / 10, end: P.end, by: w, n: S.n, x: d.x, z: d.z }; if (S.spare > 0) { S.spare--; S.phase = 'aim'; } else { S.phase = 'lost'; S.last.lost = S.pot; S.results.push(0); S.next = [0, 0]; } } }
  post() { const S = this.S; S.total += S.pot; S.results.push(S.pot); S.stats.best = Math.max(S.stats.best, S.used.length); S.phase = 'posted'; S.next = [0, 0]; }
  go() { const S = this.S; S.next = [0, 0]; if (S.phase === 'cards') S.phase = 'aim'; else if (S.phase === 'end') { const m = S.mode, f = 1 - S.first; this.S = new Rules({ mode: m, first: f }).S; this.S.n = S.n; this.S.phase = 'aim'; this.legs = []; } else if (S.video + 1 >= VIDEOS) { S.phase = 'end'; S.won = S.total >= S.goal; } else this.video(S.video + 1); }
}
