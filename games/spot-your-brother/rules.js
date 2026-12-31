// Spot Your Brother: the crowd and one round. No DOM, no three.js. The PC of the SNEAK runs this and streams every figure alike,
// so the Spotter's page never knows which figure is his brother (only the end of the round tells it).
export const N = 45, TIME = 90, FUSE = 5, PRANK = 1.3, NETS = 3, BELLS = 2, NET_R = 1.15, FLY = .85, SPEED = 1.6, TURN = 3.6, W = 12.6, D = 8;
export const ACT = { stand: 0, walk: 1, look: 2, sip: 3, lean: 4, chat: 5, prank: 6, wave: 7, gasp: 8, net: 9, bump: 6 };
export const HATS = ['top hat', 'straw hat', 'party hat'], COATS = ['red', 'blue', 'yellow'];
// things people stand around. prank: one of the four the Sneak has to do
export const THINGS = [
  { id: 'statue', name: "the mayor's statue", x: -7.4, z: -3.7, r: 1.1, prank: 1, slots: 8 },
  { id: 'punch', name: 'the punch', x: 7.2, z: -4.1, r: 1.2, prank: 1, slots: 8 },
  { id: 'balloon', name: 'the balloon', x: 7.9, z: 3.5, r: 1.3, prank: 1, slots: 8 },
  { id: 'cake', name: 'the cake', x: -7.6, z: 3.8, r: 1.1, prank: 1, slots: 8 },
  { id: 'fountain', name: 'the fountain', x: 0, z: 0, r: 1.8, slots: 8 },
  { id: 'coffee', name: 'the coffee cart', x: -2.1, z: -5.7, r: 1.2, slots: 5 },
  { id: 'flowers', name: 'the flowers', x: 3.3, z: 5.6, r: 1.1, slots: 5 },
  { id: 'easel', name: 'the painting', x: -3, z: 5.5, r: .8, slots: 4 },
  { id: 'board', name: 'the notice board', x: 2.9, z: -5.9, r: .8, slots: 4 }];
export const PRANKS = THINGS.filter((t) => t.prank);
export const rng = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hyp = (a, b) => Math.sqrt(a * a + b * b), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
export const slotAt = (th, k) => { const a = (k + .5) / th.slots * Math.PI * 2; return { x: th.x + Math.sin(a) * (th.r + .5), z: th.z + Math.cos(a) * (th.r + .5) }; };
const GAP = .38; // people keep this far from things while they walk
// a way round the things: the first thing in the way gets a corner beside it, up to six times
export function route(ax, az, bx, bz) {
  const out = []; let x = ax, z = az;
  for (let i = 0; i < 6; i++) {
    const dx = bx - x, dz = bz - z, L = hyp(dx, dz); if (L < .01) break; let hit = null, at = 9e9;
    for (const t of THINGS) { const k = ((t.x - x) * dx + (t.z - z) * dz) / L; if (k <= .05 || k >= L) continue; const off = hyp(x + dx / L * k - t.x, z + dz / L * k - t.z); if (off < t.r + GAP - .04 && k < at) { at = k; hit = t; } }
    if (!hit) break;
    const s = ((hit.x - x) * dz - (hit.z - z) * dx) > 0 ? 1 : -1, R = (hit.r + GAP) * 1.22, a0 = Math.atan2(x - hit.x, z - hit.z), a1 = Math.atan2(bx - hit.x, bz - hit.z); let d = wrap(a1 - a0); if (Math.abs(d) > 2.6) d = Math.abs(d) * (s > 0 ? 1 : -1);
    const a = a0 + Math.sign(d) * Math.min(Math.abs(d) * .5, .95); x = clamp(hit.x + Math.sin(a) * R, -W, W); z = clamp(hit.z + Math.cos(a) * R, -D, D); out.push({ x, z });
  }
  out.push({ x: bx, z: bz }); return out;
}
export const free = (x, z) => { x = clamp(x, -W, W); z = clamp(z, -D, D); for (const t of THINGS) { const d = hyp(x - t.x, z - t.z), R = t.r + .5; if (d < R) { const k = d < .01 ? 0 : R / d; x = t.x + (x - t.x) * k; z = t.z + (z - t.z) * k + (k ? 0 : R); } } return { x, z }; };

export class Round {
  constructor(seed) {
    const r = this.r = rng(seed); this.t = -40; this.ev = []; this.done = {}; this.fuses = []; this.nets = NETS; this.bells = BELLS; this.bellAt = -99; this.air = 0; this.clues = 0; this.over = null; this.casual = true; this.holding = 0; this.waved = true;
    const looks = Array.from({ length: N }, (_, i) => i % 9); for (let i = N - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [looks[i], looks[j]] = [looks[j], looks[i]]; }
    this.p = looks.map((k, i) => { const a = free((r() * 2 - 1) * W, (r() * 2 - 1) * D); return { i, x: a.x, z: a.z, h: r() * 6.28, v: 0, path: null, act: 0, actT: 0, plan: [], hat: k % 3, coat: Math.floor(k / 3), th: -1, slot: -1, face: null, waveAt: 1e9, over: 0, overAct: 0, out: false, pranking: false, moving: 0, near: 0, dur: 1, fan: r() < .8 ? .84 + r() * .16 : .3 + r() * .4, slow: .7 + r() * .9, seen: 0 }; });
    this.me = Math.floor(r() * N); while (this.t < -1e-6) this.step(1 / 30); this.t = 0; this.ev = [];
  }
  taken(ti, k) { return this.p.some((q) => q.th === ti && q.slot === k && !q.out); }
  // ---- one walker for everybody: the same speed, turns, stops and way round things
  walkTo(q, x, z, th = -1, slot = -1) { q.th = th; q.slot = slot; q.path = route(q.x, q.z, x, z); q.plan = []; q.act = ACT.walk; q.actT = q.near = q.moving = 0; q.face = th >= 0 ? THINGS[th] : null; }
  toThing(q, ti) { const t = THINGS[ti], o = []; for (let k = 0; k < t.slots; k++) if (!this.taken(ti, k) || (q.th === ti && q.slot === k)) o.push(k); if (!o.length || ((q.i !== this.me || this.casual) && o.length < 2)) return false; /* one place is always left free, so nobody can be locked out */
    let k = o[Math.floor(this.r() * o.length)]; if (this.r() < .7) k = o.reduce((a, b) => { const A = slotAt(t, a), B = slotAt(t, b); return hyp(A.x - q.x, A.z - q.z) < hyp(B.x - q.x, B.z - q.z) ? a : b; }); const s = slotAt(t, k); this.walkTo(q, s.x, s.z, ti, k); return true; }
  // what a person does when he has arrived: a few small things, one after the other
  idle(q, stay) { const r = this.r, plan = [[ACT.stand, .4 + r() * .9]]; let left = stay; if (this.r() < .28 && (q.i !== this.me || this.casual)) { plan[0][1] = .5 + this.r() * 1.6; left = 0; } /* a short stop, only passing */ while (left > 0) { const k = r(), a = q.th >= 0 && k < .45 ? ACT.lean : k < .65 ? ACT.sip : k < .85 ? ACT.look : ACT.chat, d = a === ACT.lean ? 1.7 + r() * 1.3 : 1.3 + r() * 1.4; plan.push([a, d]); if (a === ACT.lean && q.th >= 0 && THINGS[q.th].prank && r() < .26) plan.push([ACT.bump, .35 + r() * .6]); /* clumsy: shakes the thing too, but only for a moment */ plan.push([ACT.stand, .3 + r() * 1.2]); left -= d + .9; } q.plan = plan; const f = plan.shift(); q.act = f[0]; q.actT = 0; q.dur = f[1]; }
  // everybody is a sightseer: mostly the four big things, each once, then again; in between small things and empty places
  roam(q) { const r = this.r; for (let n = 0; n < 8; n++) { const k = r(); if (k < .9) { let ti; if (r() < q.fan) { if (q.seen === 15) q.seen = 0; const o = [0, 1, 2, 3].filter((i) => !(q.seen >> i & 1) && i !== q.th); if (!o.length) { q.seen = 0; continue; } ti = r() < .55 ? o.reduce((a, b) => hyp(THINGS[a].x - q.x, THINGS[a].z - q.z) < hyp(THINGS[b].x - q.x, THINGS[b].z - q.z) ? a : b) : o[Math.floor(r() * o.length)]; } else ti = 4 + Math.floor(r() * (THINGS.length - 4)); if (ti === q.th) continue; if (this.toThing(q, ti)) { if (ti < 4) q.seen |= 1 << ti; return; } } else { const a = free((r() * 2 - 1) * W, (r() * 2 - 1) * D); return this.walkTo(q, a.x, a.z); } } const a = free((r() * 2 - 1) * W, (r() * 2 - 1) * D); this.walkTo(q, a.x, a.z); }
  move(q, dt) {
    const w = q.path[0], last = q.path.length === 1, dx = w.x - q.x, dz = w.z - q.z, L = hyp(dx, dz); let want = Math.atan2(dx, dz), stop = false;
    for (const o of this.p) { if (o === q || o.out) continue; const ox = o.x - q.x, oz = o.z - q.z; if (ox > 1.1 || ox < -1.1 || oz > 1.1 || oz < -1.1) continue; const d = hyp(ox, oz); if (d < 1.1 && d > .01 && L > .8) { const rel = wrap(Math.atan2(ox, oz) - q.h); if (Math.abs(rel) < .8) want += (rel > 0 ? -1 : 1) * .7 * (1.1 - d) / .6; if (Math.abs(rel) < .35 && d < .5) stop = true; } }
    const e = wrap(want - q.h); q.h = wrap(q.h + clamp(e, -TURN * dt, TURN * dt)); const goal = (Math.abs(e) > 1.2 ? .25 : 1) * (stop ? .35 : 1) * SPEED * (last ? clamp(L / .45, .25, 1) : 1);
    q.v += clamp(goal - q.v, -4 * dt, 2.6 * dt); q.x += Math.sin(q.h) * q.v * dt; q.z += Math.cos(q.h) * q.v * dt;
    for (const o of this.p) { if (o === q) continue; const ox = q.x - o.x, oz = q.z - o.z; if (ox > .66 || ox < -.66 || oz > .66 || oz < -.66) continue; const d = hyp(ox, oz); if (d < .66 && d > .001) { const k = Math.min(.8 * dt, .66 - d) / d; q.x += ox * k; q.z += oz * k; } }
    for (const t of THINGS) { const d = hyp(q.x - t.x, q.z - t.z), R = t.r + .3; if (d < R && d > .01) { q.x = t.x + (q.x - t.x) * R / d; q.z = t.z + (q.z - t.z) * R / d; } }
    q.x = clamp(q.x, -W, W); q.z = clamp(q.z, -D, D); q.moving += dt;
    if (L < (last ? .14 : .4) || (last && L < .6 && (q.near += dt) > 1.6) || q.moving > 24) { /* somebody is in the way: good enough */ if (q.moving > 24) { q.path.length = 1; if (L > .7) { q.th = q.slot = -1; q.face = null; } } q.near = 0; q.path.shift(); if (!q.path.length) { q.path = null; q.v = 0; q.moving = 0; return true; } } return false;
  }
  step(dt) {
    if (this.over) return; this.t += dt; const r = this.r;
    for (const q of this.p) {
      if (q.out) continue; const me = q.i === this.me && this.t >= 0;
      if (q.waveAt <= this.t) { q.waveAt = 1e9; q.over = 1.5; q.overAct = ACT.wave; q.pranking = false; }
      if (q.over > 0) { q.over -= dt; q.v = 0; continue; } // waving or gasping: everybody stops for it, then goes on
      if (q.path) { if (this.move(q, dt)) this.idle(q, me && !this.casual ? 5 : (.8 + r() * r() * 6) * q.slow); else if ((!me || this.casual) && r() < dt * .02) this.roam(q); /* people change their mind too */ continue; }
      if (q.face) { const e = wrap(Math.atan2(q.face.x - q.x, q.face.z - q.z) - q.h); q.h = wrap(q.h + clamp(e, -TURN * dt, TURN * dt)); }
      q.actT += dt; if (me && this.holding && this.canPrank() >= 0) { if (!q.pranking) { q.pranking = true; q.act = ACT.prank; q.actT = 0; } else if (q.actT >= PRANK) { q.pranking = false; this.pranked(q); } continue; }
      if (me && q.act === ACT.prank && q.pranking) { q.pranking = false; this.idle(q, 1); continue; }
      if (q.actT >= (q.dur)) { const f = q.plan.shift(); if (f) { q.act = f[0]; q.actT = 0; q.dur = f[1]; } else if (me && !this.casual) this.idle(q, 5); else this.roam(q); }
    }
    if (this.t < 0) return;
    for (const f of this.fuses) if (!f.pop && this.t >= f.at) { f.pop = true; this.clues++; this.ev.push({ e: 'pop', th: f.th, k: this.clues, clue: this.clue(this.clues) }); }
    const popped = this.fuses.filter((f) => f.pop).length; if (this.air > 0) { this.airT -= dt; if (this.airT < 0) this.air = 0; else return; } // a net in the air decides first
    if (popped === PRANKS.length) this.end('pranks'); else if (this.nets <= 0) this.end('nets'); else if (this.t >= TIME && this.fuses.every((f) => f.pop)) this.end('time');
  }
  // what the witness says: after each prank one more thing that is true
  clue(n) { const q = this.p[this.me], o = (v) => (v + 1 + Math.floor(this.r() * 2)) % 3; return n === 1 ? { notCoat: o(q.coat) } : n === 3 ? { notHat: o(q.hat) } : null; } // 45 people, then 30, then 20
  end(why, extra) { this.over = { why, me: this.me, won: why === 'pranks' || why === 'nets' ? 'sneak' : 'spotter', done: this.fuses.length, t: this.t, ...extra }; this.ev.push({ e: 'end', ...this.over }); }
  // ---- the Sneak
  canPrank() { const q = this.p[this.me]; if (q.path || q.th < 0 || q.out || !THINGS[q.th].prank || this.done[q.th] || this.t < 0 || this.t >= TIME) return -1; return q.th; }
  go(x, z) { const q = this.p[this.me]; if (q.out || this.over) return; this.casual = false; this.holding = 0; q.pranking = false; let best = -1, bd = .95; THINGS.forEach((t, i) => { const d = hyp(x - t.x, z - t.z) - t.r; if (d < bd) { bd = d; best = i; } });
    if (best >= 0) { if (best === q.th && !q.path) return; const t = THINGS[best]; let s = null, sd = 9e9; for (let k = 0; k < t.slots; k++) { if (this.taken(best, k) && !(q.th === best && q.slot === k)) continue; const a = slotAt(t, k), d = hyp(a.x - q.x, a.z - q.z) * .35 + hyp(a.x - x, a.z - z); if (d < sd) { sd = d; s = { ...a, k }; } } if (s) return this.walkTo(q, s.x, s.z, best, s.k); }
    const a = free(x, z); this.walkTo(q, a.x, a.z); }
  beCasual() { if (!this.casual) { this.casual = true; const q = this.p[this.me]; this.holding = 0; if (!q.path && !q.plan.length) this.idle(q, 2); } }
  hold(on) { this.holding = on ? 1 : 0; }
  pranked(q) { this.done[q.th] = true; this.fuses.push({ th: q.th, at: this.t + (this.fuses.length === 3 ? 2 : FUSE), did: this.t, by: { x: q.x, z: q.z } }); this.holding = 0; this.ev.push({ e: 'done', th: q.th }); this.idle(q, 2); }
  wave() { if (this.waved || this.t - this.bellAt > 3.5) return false; this.waved = true; this.p[this.me].waveAt = this.t; return true; }
  // ---- the Spotter
  bell() { if (this.bells <= 0 || this.t - this.bellAt < 8 || this.over || this.t < 0) return false; this.bells--; this.bellAt = this.t; this.waved = false; for (const q of this.p) if (q.i !== this.me && !q.out && this.r() > .1) q.waveAt = this.t + .4 + this.r() * 1.35; this.ev.push({ e: 'bell', left: this.bells }); return true; }
  shot() { if (this.nets <= 0 || this.over || this.air > 0) return false; this.nets--; this.air = 1; this.airT = 6; return true; }
  // ids: who was under the net on the Spotter's own screen
  land(x, z, ids) { if (!this.air) return; this.air = 0; const hit = ids.filter((i) => this.p[i] && !this.p[i].out); for (const i of hit) { const q = this.p[i]; q.out = true; q.act = ACT.net; q.over = 0; q.path = null; q.th = q.slot = -1; } for (const q of this.p) if (!q.out && hyp(q.x - x, q.z - z) < 3.2) { q.over = .8 + this.r() * .5; q.overAct = ACT.gasp; } const got = hit.includes(this.me); this.ev.push({ e: 'net', ids: hit, got, left: this.nets, x, z }); if (got) this.end('caught'); }
  // ---- what goes over the line: the same four numbers for everybody
  snap() { const a = []; for (const q of this.p) a.push(Math.round(q.x * 100), Math.round(q.z * 100), Math.round(q.h * 100), q.out ? ACT.net : q.over > 0 ? q.overAct : q.act); return a; }
  looks() { return this.p.map((q) => q.coat * 3 + q.hat); }
}

// ---- the match: rounds, swapping, who has won
export const newMatch = (rounds = 4) => ({ n: 0, ph: 'cards', rounds, round: 0, wins: [0, 0], pranks: [0, 0], log: [], id: Math.random().toString(36).slice(2, 9), next: [false, false] });
export const sneakOf = (s) => (s.round % 2 === 0 ? 1 : 0); // the guest sneaks first
export function addResult(s, res) { const k = sneakOf(s), w = res.won === 'sneak' ? k : 1 - k; s.wins[w]++; s.pranks[k] += res.done; s.log.push({ w, k, why: res.why, done: res.done, t: Math.round(res.t) }); return s; }
export const decided = (s) => { const [a, b] = s.wins, left = s.rounds - s.log.length; return left <= 0 || (s.log.length % 2 === 0 && Math.abs(a - b) > left); };
export const winner = (s) => { const [a, b] = s.wins; if (a !== b) return a > b ? 0 : 1; const [p, q] = s.pranks; return p === q ? -1 : p > q ? 0 : 1; };
