// The host's brain: phases, fish in the sea, money. No DOM. main.js feeds it commands and time; sim and tests use it too.
import { THINGS } from './town.js'; import { FISH, launch, fly } from './flight.js';
export const MODE = { relaxed: { casts: 8, goal: 32000, wide: 1.35, dots: 66 }, normal: { casts: 6, goal: 40000, wide: 1, dots: 46 }, nasty: { casts: 5, goal: 40000, wide: .8, dots: 30 } };
export const WIN = [0, 230, 180, 140, 105, 80], RING = [0, 1700, 1650, 1600, 1500, 1400]; // the tug: how far off you may be (ms), and how long the ring takes
export const THING = Object.fromEntries(THINGS.map((t) => [t.id, t])), SPOTS = [ // where the two of you stand to throw. x, y: the fish on the rod; foot: under your feet
  { n: 'the pier', x: -1, y: 3.2, foot: 0 }, { n: 'the house roof', x: 24.2, y: 11.4, foot: 8.1 }, { n: 'the bakery roof', x: 49.6, y: 9, foot: 5 }, { n: 'the town hall roof', x: 64, y: 11.6, foot: 8 },
], START = SPOTS[0], SEA = { x0: -37, x1: -7.5, y0: -14.6, y1: -2 };
export const NEED = { 3: 'tuna', 4: 'shark' };
export const cap = (s) => s[0].toUpperCase() + s.slice(1); export const a = (n) => (/^[aeiou]/i.test(n) ? 'an ' : 'a ') + n, money = (n) => '$' + Math.round(n).toLocaleString('en-US');
export const tugWin = (k, mode) => WIN[FISH[k].size] * MODE[mode].wide;
// One place further into town is open after every throw; you stand where the most is still in one piece.
export const bestSpot = (cast, gone) => { let b = 0, v = -1; SPOTS.forEach((s, i) => { if (i > cast) return; const w = THINGS.reduce((a, t) => a + (gone[t.id] || Math.hypot(t.x - s.x, t.y - s.y) > 19 ? 0 : t.pay * (t.need ? .4 : 1)), 0); if (w > v) { v = w; b = i; } }); return b; };
export const payOf = (S, id) => THING[id].pay;
const rnd = (p, q) => p + Math.random() * (q - p), clamp = (v, p, q) => (v < p ? p : v > q ? q : v), rid = () => Math.random().toString(36).slice(2, 8);
let uid = 0; const SWIM = ['sardine', 'bass', 'flyer', 'sardine', 'puffer', 'tuna', 'bass', 'sword', 'shark', 'whale'], DEEP = [0, -3.4, -6, -8.6, -11, -13.3];
export class Core {
  constructor({ mode = 'normal', resume = null, cards = true, out = () => {} } = {}) {
    this.out = out; this.tgt = [-20, -3]; this.t = 0; this.wait = 0;
    this.S = resume ? { ...resume, ok: [0, 0] } : { rid: rid(), pn: 0, phase: 'cards', mode, cast: 0, spot: 0, casts: MODE[mode].casts, goal: MODE[mode].goal, money: 0, gone: {}, stuck: [], stack: ['worm'], rod: 0, link: 0, row: 0, from: null, calls: [null, null], hits: [], last: null, ok: [0, 0], pick: [null, null], tug: null, fl: null, forced: false, stats: { aimed: [0, 0], swings: [0, 0], row: 0, best: null, launches: 0, lost: 0, bumps: 0, cow: 0 }, over: null };
    if (!resume && !cards) this.S.phase = 'sea'; if (this.S.phase === 'land') { if (this.S.stack.length) { this.S.link++; this.S.phase = 'aim'; } else this.S.phase = 'count'; } if (this.S.phase === 'fly') this.S.phase = 'aim'; if (this.S.phase === 'tug') this.S.phase = 'sea'; this.fill(); this.go(this.S.phase);
  }
  get aimer() { return (this.S.rod + this.S.link) % 2; }
  go(phase) { const S = this.S; S.phase = phase; S.pn++; S.ok = [0, 0]; if (phase === 'choose') S.pick = [null, null]; S.aimer = this.aimer; this.wait = 0; this.push(); }
  push() { this.out(this.S); }
  // ---- the sea ----
  fill() { this.bait = { x: -13, y: -2.4 }; this.fish = SWIM.map((k, i) => this.swimmer(k, SEA.x0 + (i * 7.7 + rnd(0, 4)) % (SEA.x1 - SEA.x0))); }
  swimmer(k, x) { const f = FISH[k], d = Math.random() < .5 ? -1 : 1; return { id: ++uid, k, x: x ?? (d > 0 ? SEA.x0 - 5 : SEA.x1 + 5), y: DEEP[f.size] + rnd(-.8, .8), d, v: rnd(1.7, 2.9) - f.size * .12, o: 0, ph: rnd(0, 6) }; }
  sea(dt) {
    const S = this.S, b = this.bait, me = FISH[S.stack.at(-1)]; for (const [k, q, sp] of [['x', this.tgt[0], 11], ['y', this.tgt[1], 9]]) { const d = clamp(q, SEA[k + '0'], SEA[k + '1']) - b[k]; b[k] += clamp(d * 5, -sp, sp) * dt; }
    for (let i = 0; i < this.fish.length; i++) {
      const f = this.fish[i], F = FISH[f.k], mx = f.x + f.d * F.r * 1.5, dx = b.x - mx, dy = b.y - f.y, dist = Math.hypot(dx, dy), front = dx * f.d > -F.r * .5, eats = F.size > me.size && S.phase === 'sea';
      f.x += f.d * f.v * (eats && front && dist < 5 ? 1.25 : 1) * dt; if (eats && front && dist < 4.5) f.y += clamp(dy, -1, 1) * 2.4 * dt; else f.y += (DEEP[F.size] + Math.sin(this.t * .7 + f.ph) * .7 - f.y) * .5 * dt; f.y = Math.min(f.y, -2); if (!eats && dist < 3.5 + F.r) f.y += (dy > 0 ? -1 : 1) * 2.2 * dt;
      f.o += ((eats && front && dist < 6 ? 1 : .15) - f.o) * Math.min(1, dt * 7); if (f.x < SEA.x0 - 6 || f.x > SEA.x1 + 6) this.fish[i] = this.swimmer(f.k);
      if (eats && front && dist < F.r * .85 + me.r * .6 + .25) { this.fish.splice(i, 1); S.tug = { k: f.k, x: f.x, y: f.y, d: f.d, pr: [null, null] }; this.go('tug'); return; }
    }
  }
  tug() { const S = this.S, T = S.tug; if (T.pr[0] === null || T.pr[1] === null || this.wait) return; const ok = T.pr[0].ok && T.pr[1].ok; T.res = ok ? 'up' : 'gone'; this.wait = ok ? 1.3 : 2.4; this.push(); }
  tugDone() { const S = this.S, T = S.tug; S.tug = null; const size = FISH[T.k].size; this.fish.push(this.swimmer(T.k));
    if (T.res === 'up') { S.stack.push(T.k); S.last = { t: 'up', k: T.k }; if (size === 5) return this.go('call'); return this.go('choose'); }
    S.stats.lost++; S.last = { t: 'gone', k: T.k, n: Math.max(0, S.stack.length - 2) }; if (S.stack.length < 2) return this.go('sea'); S.stack = S.stack.slice(0, 2); this.go('call'); }
  // ---- the town ----
  start() { const S = this.S; S.link = 0; S.row = 0; S.hits = []; const P = SPOTS[S.spot || 0]; S.from = { x: P.x, y: P.y }; S.last = null; this.go('aim'); }
  fire(a, p) { const S = this.S, k = S.stack.at(-1); if (S.link && S.stuck.length) S.stuck.at(-1).a = Math.round(a * 100) / 100; S.fl = { id: S.pn + 1, k, x: S.from.x, y: S.from.y, a: Math.round(a * 1e4) / 1e4, p: Math.round(clamp(p, .3, 1) * 1e3) / 1e3 }; S.stats.launches++; this.go('fly'); }
  // s: the finished flight, worked out from the line inputs
  landed(s) {
    const S = this.S, F = S.fl; if (S.phase !== 'fly' || !F) return; const k = S.stack.pop(), got = [], who = this.aimer; if (s.swung) S.stats.swings[1 - who]++;
    for (const id of s.got) { if (S.gone[id]) continue; const T = THING[id], called = S.calls.includes(id); S.row++; const pay = payOf(S, id) * S.row * (called ? 3 : 1) * (s.swung ? 2 : 1), h = { id, k, base: payOf(S, id), row: S.row, called, swung: s.swung, pay }; S.gone[id] = S.cast + 1; S.total = (S.total || 0) + 1; S.money += pay; S.hits.push(h); got.push(h); S.stats.aimed[who]++; if (id === 'cow') S.stats.cow++; if (!S.stats.best || pay > S.stats.best.pay) S.stats.best = { id, pay }; } S.stats.row = Math.max(S.stats.row, S.row);
    if (!got.length) S.row = 0; S.last = { t: 'hit', k, got, weak: got.length ? null : s.weak?.[0] || null, how: s.done, swung: s.swung };
    S.from = { x: Math.round(s.x * 100) / 100, y: Math.round(s.y * 100) / 100 }; S.stuck.push({ k, x: S.from.x, y: S.from.y, a: null }); this.go('land'); this.wait = got.length ? 1.9 : 1.5;
  }
  next() { const S = this.S; S.fl = null; if (!S.stack.length || Object.keys(S.gone).length === THINGS.length) return this.go('count'); S.link++; this.go('aim'); }
  newCast() { const S = this.S, all = Object.keys(S.gone).length === THINGS.length; S.cast++; if (S.cast >= S.casts) { S.over = { won: S.money >= S.goal, all }; return this.go('end'); } S.spot = bestSpot(S.cast, S.gone); S.fresh = 0; if (S.cast >= 3) { const P = SPOTS[S.spot], d = (id) => Math.hypot(THING[id].x - P.x, THING[id].y - P.y); for (const id of Object.keys(S.gone).filter((id) => THING[id].need < 4 && d(id) > 5).sort((p, q) => d(p) - d(q)).slice(0, 6)) { delete S.gone[id]; (S.twice ??= {})[id] = 1; S.fresh++; } } S.rod = 1 - S.rod; S.link = 0; S.stack = ['worm']; S.calls = [null, null]; S.hits = []; S.last = null; S.from = null; this.bait = { x: -13, y: -2.4 }; this.go('sea'); }
  // ---- what the players send ----
  cmd(w, c, d, n) { // n: the phase the player was looking at; a press meant for an earlier screen does not count
    if (n !== undefined && n !== this.S.pn) return;
    const S = this.S, both = () => S.ok[0] && S.ok[1];
    if (c === 'mv') { this.tgt[w === S.rod ? 0 : 1] = d; return; }
    if (c === 'ok') { if (!['cards', 'call', 'count', 'end'].includes(S.phase)) { if (S.phase === 'land' && this.wait > .1 && this.wait < 1.4) this.wait = .1; return; } S.ok[w] = d ? 1 : 0; if (!both()) return this.push(); if (S.phase === 'cards') return this.go('sea'); if (S.phase === 'call') return this.start(); if (S.phase === 'count') return this.newCast(); const n = new Core({ mode: S.mode, cards: false }); this.S = { ...n.S, pn: S.pn + 1, rod: 1 - S.rod }; this.fill(); return this.go('sea'); }
    if (c === 'tug' && S.phase === 'tug' && S.tug.pr[w] === null && !this.wait) { S.tug.pr[w] = d; this.push(); return this.tug(); }
    if (c === 'pick' && S.phase === 'choose' && (d === 'more' || d === 'land')) { S.pick[w] = S.pick[w] === d ? null : d; if (S.pick[0] && S.pick[0] === S.pick[1]) return this.go(d === 'more' ? 'sea' : 'call'); return this.push(); }
    if (c === 'call' && S.phase === 'call') { if (d && (S.gone[d] || !THING[d])) return; S.calls[w] = S.calls[w] === d ? null : d; if (d && S.calls[1 - w] === d) S.calls[1 - w] = null; S.ok = [0, 0]; return this.push(); }
    if (c === 'fire' && S.phase === 'aim' && w === this.aimer && d?.pn === S.pn) return this.fire(d.a, d.p);
  }
  tick(dt) { this.t += dt; const S = this.S; if (this.wait > 0) { this.wait -= dt; if (this.wait <= 0) { this.wait = 0; if (S.phase === 'tug') this.tugDone(); else if (S.phase === 'land') this.next(); } } if (S.phase === 'sea' || S.phase === 'tug' || S.phase === 'choose') this.sea(dt); }
  // the flight could not be finished (somebody left): aim again
  undo() { if (this.S.phase === 'fly') { this.S.fl = null; this.go('aim'); } }
}
// One line that says what happened and why.
export function told(S) {
  const L = S.last; if (!L) return ''; if (L.t === 'up') return `Got ${a(FISH[L.k].n)}!`;
  if (L.t === 'gone') return S.stack.length < 2 ? 'It got away. Try another fish.' : L.n ? `It got away and took ${L.n > 1 ? L.n + ' fish' : 'a fish'} with it.` : `The ${FISH[L.k].n} got away.`;
  if (L.got.length) return L.got.map((h) => `${cap(THING[h.id].n)}: ${money(h.base)}${h.row > 1 ? ` x${h.row} in a row` : ''}${h.swung ? ' x2 swing' : ''}${h.called ? ' x3 called' : ''} = ${money(h.pay)}`).slice(-2).join('   ');
  if (L.weak) return `Too small! The ${THING[L.weak].n} needs a ${NEED[THING[L.weak].need]}.`; return L.how === 'sea' ? 'Missed. It fell in the water.' : 'Missed. Nothing broke.';
}
