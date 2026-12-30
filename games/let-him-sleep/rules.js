// The rules of a night. Only the host runs this. No DOM: the page, the tests and sim.mjs all drive the same class.
//   new Core({ R, heaps, send, save, rnd, garden, resume })      core.cmd(player, type, data)      core.tick() a few times a second: works out the lights bit by bit
// Out: send('S', state) after every change, send('F', piece) for a film (see pack), send('P', path) for the puller's dotted line.
// Nothing here has a clock. A film is worked out in full when it starts. The man with the STOP decides which frame counts: he sends the frame HE saw, so lag can never steal a save.
import { film, at, rest, creep, without, sets, moved, fit, lowest, KIND, START, copy, q } from './phys.js';
export const GHOST = 60; // the puller's outlines: this many frames (60 = one second) ahead
const the = (k) => 'the ' + KIND[k].n;

// ---------- films over the wire: every second frame, two bytes a number, in pieces under 12 KB ----------
export function pack(F, fid) { const n = Math.ceil((F.n - 1) / 2) + 1, m = F.ids.length * 3, a = new Int16Array(n * m); for (let i = 0; i < n; i++) { const f = F.f[Math.min(F.n - 1, i * 2)]; for (let j = 0; j < m; j++) a[i * m + j] = Math.max(-32767, Math.min(32767, Math.round(f[j] * (j % 3 === 2 ? 1000 : 1600)))); } const b = new Uint8Array(a.buffer), out = []; for (let i = 0; i < b.length; i += 9000) out.push({ fid, i, len: b.length, last: F.n - 1, ids: F.ids, d: btoa(String.fromCharCode(...b.subarray(i, i + 9000))) }); return out; }
export class Unpack { constructor() { this.fid = 0; this.got = 0; } add(p) { if (p.fid !== this.fid) { this.fid = p.fid; this.b = new Uint8Array(p.len); this.got = 0; this.last = p.last; this.ids = p.ids; } if (!p.i && this.got >= this.b.length) return; const s = atob(p.d); for (let i = 0; i < s.length; i++) this.b[p.i + i] = s.charCodeAt(i); this.got += s.length; if (this.got >= this.b.length) this.a = new Int16Array(this.b.buffer); }
  get ready() { return this.b && this.got >= this.b.length; }
  // pose of every thing at frame n (may be between two frames): { id: [x, y, a] }
  pose(n) { const m = this.ids.length * 3, N = this.a.length / m, t = Math.max(0, Math.min(N - 1, n >= this.last ? N - 1 : n / 2)), i = Math.floor(t), k = t - i, j = Math.min(N - 1, i + 1), o = {}; this.ids.forEach((id, z) => { const g = (c, s) => { const A = this.a[i * m + z * 3 + c] / s, B = this.a[j * m + z * 3 + c] / s; return A + (B - A) * k; }; o[id] = [g(0, 1600), g(1, 1600), g(2, 1000)]; }); return o; } }

export class Core {
  constructor({ R, heaps, send = () => {}, save = () => {}, rnd = Math.random, garden = null, resume = null }) { Object.assign(this, { R, heaps, send, save, rnd }); this.F = null; this.todo = []; this.S = resume ? copy(resume) : null; if (!this.S) { this.S = { n: 0, round: 0, puller: 0, garden: garden || { gold: 0, best: 0, things: [], rounds: 0, wakes: 0 }, seen: [] }; this.deal(); } else this.wake(); }
  // after a refresh: work the lost films out again from the kept moment
  wake() { const S = this.S; if (S.ph === 'film' || S.ph === 'film2') { this.F = film(this.R, S.H, S.act); this.sendFilm(); } if (S.ph === 'look') this.lights(); this.out(); }
  out() { this.S.n++; this.send('S', this.S); this.save(this.S); }
  full() { if (this.S.film && this.F) this.sendFilm(); this.send('S', this.S); }
  sendFilm() { for (const p of pack(this.F, this.S.film.fid)) this.send('F', p); }
  deal(i) {
    const S = this.S; if (i === undefined) { let left = this.heaps.map((_, k) => k).filter((k) => !S.seen.includes(k)); if (!left.length) { S.seen = S.seen.slice(-1); left = this.heaps.map((_, k) => k).filter((k) => !S.seen.includes(k)); } i = S.round ? left[Math.floor(this.rnd() * left.length)] : 0; }
    S.seen.push(i); S.round++; Object.assign(S, { heap: i, ph: 'look', H: copy(this.heaps[i]), cart: START.map((k, j) => ({ id: 100 + j, k })), nid: 110, pulls: 0, gold: 0, got: [], lights: {}, armed: null, hold: false, act: null, film: null, frz: null, vote: [null, null], home: [false, false], say: null, stops: 0, clean: 0, last: null, end: null }); this.lights(); this.out();
  }
  lights() { this.S.lights = {}; this.todo = this.S.H.b.filter((b) => b.id).map((b) => b.id); }
  tick() { if (this.S.ph !== 'look' || !this.todo.length) return; const id = this.todo.shift(), L = without(this.R, this.S.H, id, 1.6); this.S.lights[id] = L.ids; this.send('L', { h: this.S.pulls, id, l: L.ids }); if (!this.todo.length) this.out(); }
  get stopper() { return 1 - this.S.puller; }

  cmd(pl, t, d = {}) {
    const S = this.S, puller = pl === S.puller; if (!d) d = {};
    if (S.ph === 'look') {
      if (t === 'aim' && puller) { const b = S.H.b.find((b) => b.id === d.id && b.id); if (!b) return; const F = film(this.R, S.H, { pull: { id: d.id, a: +d.a, p: +d.p }, sec: 3, look: 1 }), i = F.ids.indexOf(d.id) * 3, n = F.out > 0 ? F.out : F.n - 1, pts = []; for (let k = 0; k <= 14; k++) { const f = F.f[Math.round(n * k / 14)]; pts.push([q(f[i], 100), q(f[i + 1], 100)]); } this.send('P', { id: d.id, a: d.a, p: d.p, pts, out: F.out > 0, to: pl }); return; }
      if (t === 'arm' && puller) { if (d.id === undefined || !S.H.b.some((b) => b.id && b.id === d.id)) { S.armed = null; return this.out(); } S.armed = { id: d.id, a: q(+d.a), p: q(Math.max(0, Math.min(1, +d.p))) }; S.armed.l = sets(this.R, S.H, S.armed); S.home = [false, false]; if (S.hold) return this.go1(); return this.out(); }
      if (t === 'hold' && !puller) { if (S.hold === !!d.on) return; S.hold = !!d.on; if (S.hold && S.armed) return this.go1(); return this.out(); }
      if (t === 'home' && S.pulls) { S.home[pl] = !S.home[pl]; if (S.home[0] && S.home[1]) return this.finish(false); return this.out(); } return;
    }
    if (S.ph === 'film' && !puller && d.fid === S.film.fid) { if (t === 'stop') return this.stop(d.n | 0); if (t === 'end') return this.settle(); return; }
    if (S.ph === 'freeze') { const z = S.frz;
      if (t === 'put' && !puller) { if (d.id === undefined) { z.put = null; } else { const c = S.cart.find((c) => c.id === d.id); if (!c) return; const f = fit(S.H.b, c.k, +d.x, +d.y, +d.a); if (!f.ok) return this.out(); z.put = { id: c.id, k: c.k, x: f.x, y: f.y, a: f.a }; } z.go = [false, false]; return this.out(); }
      if (t === 'tug' && puller) { if (d.id === undefined || !z.loose.includes(d.id)) z.tug = null; else z.tug = { id: d.id, a: q(+d.a), p: q(Math.max(0, Math.min(1, +d.p))) }; z.go = [false, false]; return this.out(); }
      if (t === 'go') { z.go[pl] = !z.go[pl]; if (z.go[0] && z.go[1]) return this.go2(); return this.out(); } return; }
    if (S.ph === 'film2' && t === 'end' && d.fid === S.film.fid) { S.film.seen[pl] = true; if (S.film.seen[0] && S.film.seen[1]) return this.settle(); return; }
    if (S.ph === 'after' && t === 'vote') { S.vote[pl] = S.vote[pl] === d.v ? null : d.v; if (S.vote[0] && S.vote[0] === S.vote[1]) { if (S.vote[0] === 'home') return this.finish(false); S.puller = 1 - S.puller; S.ph = 'look'; S.vote = [null, null]; S.armed = null; S.hold = false; S.film = null; S.frz = null; S.act = null; this.lights(); } return this.out(); }
    if (S.ph === 'end' && t === 'next') { S.vote[pl] = S.vote[pl] ? null : 'next'; if (S.vote[0] && S.vote[1]) { S.puller = 1 - S.puller; return this.deal(); } return this.out(); }
  }
  start(ph, act) { const S = this.S; S.ph = ph; S.act = act; this.F = film(this.R, S.H, act); S.film = { fid: (S.film?.fid || S.fid || 0) + 1, last: this.F.n - 1, out: this.F.out, first: this.F.first < 0 ? 1e9 : this.F.first, seen: [false, false], pull: act.pull?.id }; S.fid = S.film.fid; this.sendFilm(); this.out(); }
  go1() { const S = this.S; S.start = copy(S.H); S.last = { k: S.H.b.find((b) => b.id === S.armed.id).k, id: S.armed.id }; S.say = null; S.used = null; S.home = [false, false]; this.start('film', { pull: S.armed }); }
  stop(n) {
    const S = this.S, F = this.F; if (n < Math.min(F.first < 0 ? 1e9 : F.first, 60) || n < 6) { Object.assign(S, { ph: 'look', hold: false, film: null, act: null, say: { t: 'Too early. Nothing had moved yet.', s: 'Hold SPACE again.' } }); return this.out(); } // costs nothing: the pull is still ready
    n = Math.max(1, Math.min(n, F.n - 1)); const act = S.act; this.take(n); S.H = at(S.H, F, n, act); const pull = S.H.b.some((b) => b.id === act.pull.id) && !F.stuck ? { ...act.pull, gx: S.start.b[0].x } : null, G = film(this.R, S.H, { pull, sec: GHOST / 60, look: 1 }), g = at(S.H, G, G.n - 1, { pull }).b;
    S.frz = { n, pull, ghost: g.map((b) => [b.id, q(b.x, 100), q(b.y, 100), q(b.a)]), loose: g.filter((b) => { const o = S.H.b.find((x) => x.id === b.id); return b.id !== pull?.id && Math.hypot(o.x - b.x, o.y - b.y) + Math.abs(o.a - b.a) > .1; }).map((b) => b.id), put: null, tug: null, go: [false, false] }; S.ph = 'freeze'; S.stops++; S.film = null; S.hold = false; this.out();
  }
  // the pulled thing has left the heap: it is on the cart
  take(n) { const S = this.S, F = this.F, p = S.act.pull; if (!p || F.out < 0 || n < F.out || S.taken === p.id) return; const b = [...S.H.b].find((b) => b.id === p.id); if (!b || S.cart.some((c) => c.id === b.id)) return; S.cart.push({ id: b.id, k: b.k }); S.got.push(b.k); if (KIND[b.k].gold) S.gold = S.cart.filter((c) => KIND[c.k].gold).length; }
  go2() { const S = this.S, z = S.frz, act = {}; if (z.pull) act.pull = z.pull; if (z.put) { act.put = z.put; S.used = z.put; S.cart = S.cart.filter((c) => c.id !== z.put.id); S.gold = S.cart.filter((c) => KIND[c.k].gold).length; } if (z.tug) act.tug = z.tug; this.start('film2', act); }
  settle() {
    const S = this.S, F = this.F; this.take(F.n - 1); const act = S.act, H = at(S.H, F, F.n - 1, act); S.cause = this.why(F, H);
    if (F.wake > 0) { S.H = H; S.pulls++; return this.finish(true); }
    // Nothing may be waiting to fall later: let it run on until an untouched copy really stands still.
    let K = rest(H); for (let i = 0; i < 4 && creep(this.R, K, 2) > .03; i++) { const E = film(this.R, H, { sec: 6 }); if (E.wake > 0) { S.H = at(H, E, E.n - 1); S.pulls++; return this.finish(true); } K = rest(at(H, E, E.n - 1)); }
    S.H = K; S.pulls++; const sunk = moved(S.start, K), got = S.cart.some((c) => c.id === S.last.id), still = sunk < .22; let t, s; const n = the(S.last.k);
    t = got ? `You got ${n}!` : `${n[0].toUpperCase() + n.slice(1)} got stuck.`; const low = lowest(K.b[0]);
    if (S.used && still && got) { const k = S.used.k; S.clean++; t = 'CLEAN SWAP!'; if (KIND[k].gold) s = `He did not move. ${the(k)[0].toUpperCase() + the(k).slice(1)} is under him now.`; /* gold is never copied */ else { S.cart.push({ id: S.nid++, k }); s = `He did not move. You get ${the(k)} back.`; } } else if (S.used) s = `${the(S.used.k)[0].toUpperCase() + the(S.used.k).slice(1)} is under him now. He still sleeps.`; else s = still ? 'He did not move.' : `He sank, but he still sleeps.`;
    S.say = { t, s, clean: t === 'CLEAN SWAP!', low: q(low.y, 10) }; S.ph = 'after'; S.vote = [null, null]; S.film = null; S.frz = null; S.act = null; S.armed = null; S.hold = false; this.out();
  }
  // Who fell first, second, and what touched the grass. Plain words.
  why(F, H) { const S = this.S, i0 = F.ids, t = {}; i0.forEach((id, i) => { if (id === S.last?.id) return; for (let n = 1; n < F.n; n++) { const f = F.f[n], a = F.f[0]; if (Math.hypot(f[i * 3] - a[i * 3], f[i * 3 + 1] - a[i * 3 + 1]) > .15) { t[id] = n; break; } } }); const l = Object.keys(t).map(Number).filter((id) => id && H.b.some((b) => b.id === id && id !== S.used?.id)).sort((a, b) => t[a] - t[b]); return { first: l.slice(0, 2).map((id) => H.b.find((b) => b.id === id).k), by: F.by }; }
  finish(woke) {
    const S = this.S, g = S.garden; S.ph = 'end'; S.vote = [null, null]; g.rounds++; const by = { hand: 'hand', foot: 'foot', legs: 'leg', head: 'head', belly: 'belly' }[S.cause?.by] || 'back', gold = S.cart.filter((c) => KIND[c.k].gold).length;
    if (woke) { g.wakes++; const f = S.cause.first; S.end = { won: false, t: 'HE WOKE UP!', s: `You took ${the(S.last.k)}.${f.length ? ` Then ${f.map(the).join(' and ')} moved.` : ''} His ${by} touched the grass.`, lost: S.cart.map((c) => c.k), gold }; S.cart = []; S.gold = 0; }
    else { const keep = S.cart.filter((c) => c.id < 100).map((c) => c.k); g.things = [...g.things, ...keep].slice(-24); g.gold += gold; g.best = Math.max(g.best, gold); S.end = { won: gold > 0, t: gold ? `HOME WITH ${gold} GOLD!` : 'HOME, BUT NO GOLD', s: gold === 3 ? 'All three! He is still asleep.' : gold ? `He is still asleep. ${3 - gold} gold ${gold === 2 ? 'thing is' : 'things are'} still under him.` : 'Next time bring a gold thing.', gold, keep }; }
    S.film = null; S.frz = null; this.out();
  }
}
