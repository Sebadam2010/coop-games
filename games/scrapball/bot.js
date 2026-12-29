// Test players. Used by sim.mjs and by the browser tests (never in a real game).
import { W, D, sizeOf, machR, aimAt, clamp } from './rules.js';
const H = Math.hypot;
export const SKILL = { low: { sd: .115, miss: .03, think: .5, aim: .9 }, mid: { sd: .085, miss: .013, think: .3, aim: .5 }, good: { sd: .055, miss: .004, think: .15, aim: .25 } };
// A bot sees only its own screen.
export class Bot {
  constructor(core, sk, rand, idle) { this.c = core; this.k = sk; this.r = rand; this.idle = idle; this.t = 0; this.goal = null; this.err = 0; }
  gauss() { return Math.sqrt(-2 * Math.log(1 - this.r())) * Math.cos(6.283 * this.r()); }
  step(dt) {
    const c = this.c, S = c.S, i = c.input; this.t -= dt; if (!S) return; i.mx = i.mz = 0;
    if (S.phase === 'pick') { i.hold = false; if (S.votes && S.votes[c.me] < 0) c.cmd('vote', c.me, c.me ? (S.votes[0] >= 0 ? S.votes[0] : -1) : 0); return; } if (S.phase !== 'play') { i.hold = false; return; }
    if (this.idle === 'idle') return; if (this.idle === 'hold') { i.hold = true; return; }
    const me = c.pl[c.me], bro = c.pl[1 - c.me], b = c.b, size = sizeOf(S.mass), mine = b.m === 'fly' && b.p === c.me, his = (b.m === 'fly' || b.m === 'whip') && b.p === 1 - c.me;
    if (S.tut === 0) { this.go((c.me ? 8.5 : -8.5) - me.x, -me.z); return; }
    const target = S.machines.map((m, k) => ({ m, k })).filter((o) => o.m.n && !o.m.off).sort((a, d) => a.m.n - d.m.n)[0], ready = target && size >= target.m.n;
    // whose turn is next, and is this a smash?
    const lined = (p, from) => { if (!ready) return false; const dx = p.x - from.x, dz = p.z - from.z, d = H(dx, dz) || 1; return S.machines[aimAt(S, p.x, p.z, dx / d, dz / d, b.r)]?.n <= size && H(target.m.x - p.x, target.m.z - p.z) < 8; };
    if (mine) { const eta = b.eta; if (this.err === null) this.err = this.r() < this.k.miss ? -.2 : clamp(.13 + this.gauss() * this.k.sd, -.3, .8); i.hold = eta > this.err || b.t < .1 && b.wind; if (!i.hold) this.err = null; if (ready) this.spot(target.m, me); return; }
    if (this.err === undefined) this.err = null; this.err = null;
    if (his) { const hands = lined(bro, b); const eta = b.eta; this.eta = eta; i.hold = !hands && b.m === 'fly' && eta < .65; } else { // free ball
      const mineTurn = b.last === 1 - c.me || b.last < 0 && c.me === 0 || (c.idleW = (c.idleW || 0) + dt) > 1.6; i.hold = b.m === 'carry' && !b.dud && b.last !== c.me && ready && b.t < .8 ? false : !!mineTurn; if (b.m === 'fly') c.idleW = 0; if (me.flat > 0) i.hold = false; }
    if (this.t <= 0 || !this.goal) { this.t = this.k.think + this.r() * .5; this.goal = ready ? this.smashSpot(target.m) : this.best(his ? bro : b); this.goal.x += this.gauss() * this.k.aim; this.goal.z += this.gauss() * this.k.aim; }
    for (const l of c.lanes) if (c.inLane(me, l, 1)) { const dx = l.x2 - l.x, dz = l.z2 - l.z, s = ((me.x - l.x) * dz - (me.z - l.z) * dx) > 0 ? 1 : -1, L = H(dx, dz); this.go(dz / L * s * 3, -dx / L * s * 3); i.hold = false; return; }
    this.go(this.goal.x - me.x, this.goal.z - me.z);
  }
  go(x, z) { const l = H(x, z); if (l < .3) return; this.c.input.mx = x / l; this.c.input.mz = z / l; }
  spot(m, me) { const g = this.smashSpot(m); this.go(g.x - me.x, g.z - me.z); }
  smashSpot(m) { const cx = -m.x, cz = -m.z, l = H(cx, cz) || 1, q = machR(m) + 1.6; return { x: m.x + cx / l * q, z: m.z + cz / l * q }; }
  best(from) { const c = this.c; let bs = -1, g = { x: 0, z: 0 }; for (let k = 0; k < 14; k++) { const x = (this.r() * 2 - 1) * (W - 2.5), z = (this.r() * 2 - 1) * (D - 2), dx = x - from.x, dz = z - from.z, L = H(dx, dz); if (L < 7) continue; if (c.R.shred?.some((s) => H(s.x - x, s.z - z) < 4)) continue; let n = -L * .05 - H(x - c.pl[c.me].x, z - c.pl[c.me].z) * .12; for (const r of c.robots) { const t = clamp(((r.x - from.x) * dx + (r.z - from.z) * dz) / (L * L), 0, 1); if (H(r.x - from.x - dx * t, r.z - from.z - dz * t) < c.b.r + .5) n++; } if (n > bs) { bs = n; g = { x, z }; } } return g; }
}
