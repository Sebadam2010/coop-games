// Bots for the simulations and page tests. Sneaks act on the Round; the Spotter only gets what his page gets (snapshots, events).
import { ACT, THINGS, PRANKS, N, TIME, rng, NET_R, FLY } from './rules.js';
export const OFF = {}; // what the Spotter bot is not allowed to use (to see what gives the Sneak away)
const hyp = (a, b) => Math.sqrt(a * a + b * b);
// care 0 = rushes from prank to prank and fidgets, 1 = behaves like the people around him
export class SneakBot {
  constructor(R, seed, care) { this.R = R; this.r = rng(seed); this.c = care; this.at = 1 + this.r() * 4 * care; this.decoy = 0; this.wait = 0; this.react = null; }
  step(dt, aim) { const R = this.R, q = R.p[R.me], r = this.r, c = this.c; if (R.over) return;
    if (R.t - R.bellAt < 3 && !R.waved) { this.react ??= R.t + .45 + r() * (1.9 - 1.3 * c); if (R.t >= this.react) { R.wave(); this.react = null; } } else this.react = null;
    if (R.holding || q.pranking) return; if (q.over > 0) return;
    if (q.path) { this.go1 = 1; if (r() < dt * .35 * (1 - c)) this.go(); return; }
    if (this.go1) { this.go1 = 0; this.at = R.t + c * (r() < .3 ? .5 + r() : .8 + r() * 4); } if (R.t < this.at) return; const can = R.canPrank(), left = TIME - R.t, todo = PRANKS.length - R.fuses.length;
    if (can >= 0) { const t = THINGS[can], seen = aim && aim.zoom && hyp(aim.x - t.x, aim.z - t.z) < 4; if (seen && c > .3 && this.wait < 7 * c && left > todo * 11.5) { this.wait += dt; return; } this.wait = 0; R.hold(true); this.at = R.t + 2 + (.2 + c * r() * 3); this.rest = true; return; }
    if (this.rest) this.rest = false; this.go(); this.at = R.t; }
  go() { const R = this.R, r = this.r, left = TIME - R.t, todo = PRANKS.map((t) => THINGS.indexOf(t)).filter((i) => !R.done[i]); const q = R.p[R.me]; if (!todo.length) { R.beCasual(); return; }
    const spare = left - todo.length * 11.5; if (r() < this.c * .5 && spare > 11) { if (r() < .35) R.go((r() * 2 - 1) * 11, (r() * 2 - 1) * 7); else { const t = THINGS[4 + Math.floor(r() * 5)]; R.go(t.x + r() - .5, t.z + t.r); } return; }
    todo.sort((a, b) => hyp(THINGS[a].x - q.x, THINGS[a].z - q.z) - hyp(THINGS[b].x - q.x, THINGS[b].z - q.z)); const t = THINGS[todo[this.c > .3 && r() < .4 ? Math.floor(r() * todo.length) : 0]], a = r() * 6.28; R.go(t.x + Math.sin(a) * t.r, t.z + Math.cos(a) * t.r); } }
// skill 0..1: how often he sees the tell, how well he remembers who stood where, how patient he is with his nets
export class SpotBot {
  constructor(looks, seed, skill) { this.r = rng(seed); this.k = skill; this.look = looks; this.s = looks.map(() => 0); this.aim = { x: 0, z: 0, zoom: 0 }; this.till = 0; this.hist = []; this.pops = 0; this.nets = 3; this.bellT = 12 + this.r() * 20; this.bells = 2; this.shotT = -9; this.done = {}; this.out = new Set(); this.waves = null; this.tick = 0; }
  // returns a wish: {bell} or {shoot:{x,z,ids}}
  step(dt, t, a) { const r = this.r, k = this.k; this.tick -= dt; if (this.tick > 0) return null; this.tick = .25;
    const at = (i) => ({ x: a[i * 4] / 100, z: a[i * 4 + 1] / 100, act: a[i * 4 + 3] });
    if (t > this.till) { const todo = [0, 1, 2, 3].filter((i) => !this.done[i]), best = this.top(); if (best.s > 1.2 && r() < .5) this.follow = best.i; else { this.follow = -1; const T = THINGS[todo.length ? todo[Math.floor(r() * todo.length)] : 0]; this.aim = { x: T.x, z: T.z, zoom: 1 }; } this.till = t + 2.5 + r() * 4; }
    if (this.follow >= 0) { const f = at(this.follow); this.aim = { x: f.x, z: f.z, zoom: 1 }; }
    const near = []; for (let i = 0; i < N; i++) { if (this.out.has(i)) continue; const p = at(i), d = hyp(p.x - this.aim.x, p.z - this.aim.z), see = d < 3.4; if (see) near.push(i);
      const c = this.cnt ??= {}; if (p.act !== ACT.prank) c[i] = 0; else if (!OFF.tell && r() < (see ? .15 + .6 * k : .01 + .08 * k)) { c[i]++; if (c[i] === 2) this.s[i] += 1; if (c[i] === 4) this.s[i] += 2.4; }
      if (this.waves && see) { if (p.act === ACT.wave) this.waves.add(i); (this.watched ??= new Set()).add(i); } }
    if (this.waves && t > this.waveEnd) { for (const i of this.watched || []) if (!OFF.bell && !this.waves.has(i) && r() < .3 + .6 * k) this.s[i] += 1.7; this.waves = null; this.watched = null; }
    this.hist.push({ t, near }); const cur = this.s.map((_, i) => at(i)), prev = this.cur; this.old = prev; this.cur = cur; if (this.hist.length > 60) this.hist.shift();
    const b = this.top(), sure = b.p; if (t - this.shotT > 3 && this.nets > 0 && t < TIME + 4) { const press = this.pops >= 3 ? .24 : this.pops === 2 ? .42 : .5 + .15 * k; if (sure > press * (.7 + .4 * k) + (3 - this.nets) * .04 || (this.pops >= 3 && t - this.lastPop > 6 + 6 * r() && sure > .15)) { const p = at(b.i), o = this.old?.[b.i], lead = o && p.act === ACT.walk ? FLY * k / .25 : 0; if (o) { p.x += (p.x - o.x) * lead; p.z += (p.z - o.z) * lead; } const x = p.x + (r() - .5) * (1.7 - k), z = p.z + (r() - .5) * (1.7 - k); this.shotT = t; this.nets--; return { shoot: { x, z } }; } }
    if (this.bells > 0 && t > this.bellT) { this.bells--; this.bellT = t + 15 + r() * 20; this.waves = new Set(); this.waveEnd = t + 1.9; return { bell: 1 }; } return null; }
  top() { let sum = 0, bi = -1, bs = -99; this.s.forEach((s, i) => { if (this.out.has(i)) return; const e = Math.exp(s); sum += e; if (s > bs) { bs = s; bi = i; } }); return { i: bi, s: bs, p: Math.exp(bs) / sum }; }
  event(e, t) { if (e.e === 'net') e.ids.forEach((i) => this.out.add(i)); if (e.e === 'pop') { this.done[e.th] = 1; this.pops = e.k; this.lastPop = t; const h = this.hist.filter((x) => x.t > t - 7.6 && x.t < t - 4.8), T = THINGS[e.th]; if (!OFF.memory && hyp(this.aim.x - T.x, this.aim.z - T.z) < 9) { const c = {}; for (const x of h) for (const i of x.near) c[i] = 1; for (const i in c) if (this.r() < .25 + .65 * this.k) this.s[i] += 1.1; }
      const c = e.clue; if (c && !OFF.clue) this.look.forEach((l, i) => { const hat = l % 3, coat = Math.floor(l / 3); if ((c.notHat !== undefined && hat === c.notHat) || (c.hat !== undefined && hat !== c.hat) || (c.notCoat !== undefined && coat === c.notCoat)) this.s[i] -= 3 + 3 * this.k; }); } } }
export { NET_R, FLY };
