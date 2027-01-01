// CRUMBS: players for the tests. They press the same keys as people do, and only know what is on the screen.
import { side } from './maps.js'; import { G } from './body.js';
const N = { nx: 0, nz: 0 }, hyp = Math.hypot, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export class Bot {
  constructor(g, role, rnd = Math.random) { Object.assign(this, { g, role, rnd, t: 0, hop: 0, think: 0, log: {} }); }
  note(k) { this.log[k] = (this.log[k] || 0) + 1; }
  jump() { if (this.hop > 0) return; this.g.in.jump++; this.g.in.held = true; this.hop = .5; }
  // walk or steer there; jumps when something is in the way
  go(x, z, { slow = 1.2, stop = .5, hopOver = true } = {}) { const g = this.g, b = g.b, I = g.in, dx = x - b.x, dz = z - b.z, d = hyp(dx, dz); if (d < stop) { I.mx = I.mz = 0; return d; } const k = Math.min(1, d / slow); I.mx = dx / d * k; I.mz = dz / d * k; I.yaw = Math.atan2(dx, dz);
    if (hopOver && b.grounded && !g.pair) for (const s of g.S) { if (s.y1 - b.y < .7 || s.y0 > b.y + 2 || s.y1 - b.y > 5.3) continue; const e = side(s, b.x, b.z, N); if (e < 1.3 && -(N.nx * I.mx + N.nz * I.mz) > .3) { this.jump(); break; } } return d; }
  // in the air: be over the place when coming down
  steer(x, z, y) { const g = this.g, b = g.b, h = b.y - y, t = Math.max(.1, (b.vy + Math.sqrt(Math.max(0, b.vy * b.vy + 66 * Math.max(0, h)))) / 33), ax = x - b.x - b.vx * t, az = z - b.z - b.vz * t, d = hyp(ax, az); g.in.mx = d > .8 ? ax / Math.max(d, 4) : 0; g.in.mz = d > .8 ? az / Math.max(d, 4) : 0; if (b.y > y - 3 && b.y < y && b.vy < 9) { const e = hyp(x - b.x, z - b.z) || 1; g.in.mx = (x - b.x) / e; g.in.mz = (z - b.z) / e; } }
  step() {
    const g = this.g, b = g.b, I = g.in, s = g.s, dt = 1 / 60; this.t += dt; this.hop -= dt; if (this.hop < .1) I.held = b.mode === 'air' && !b.own; I.mx = I.mz = 0; I.dive = false; I.up = 0; if (s.ph !== 'play') return; if (b.mode === 'sucked') return;
    const M = g.M, c = g.cookie, h = g.v, sp = g.spoon, top = b.y > 26 && b.x > 30; if (b.mode === 'hang') { const e = b.led; I.mx = -e.nx; I.mz = -e.nz; return; }
    if (b.mode === 'rope') return this.rope(); if (g.pair || g.hold === c) return this.carry(); if (s.awake) return this.help();
    if (s.cable) { // up the cable, over to the oven
      if (top) { const d = this.go(c.x, c.z, { stop: 1.4 }); if (d < 2.4 && (this.role === 'fly' || this.t > this.pick) && h && h.y > 20) { if (c.hold < 0) { g.in.yaw = Math.atan2(c.x - b.x, c.z - b.z); b.yaw = g.in.yaw; g.hand(); this.note('took'); } } return; }
      const r = g.rope, q = r.p.reduce((a, p) => (Math.abs(p.y - b.y - 1.5) < Math.abs(a.y - b.y - 1.5) ? p : a)); if (b.mode === 'air' && b.x > 27 && b.y > 20) return this.steer(36, 14, 27); if (b.y < 20 && b.mode === 'run' && Math.abs(b.z - 42) > 4 && (b.x - 8) * (q.x - 8) < 0 && Math.abs(b.x - 8) < 20) { return void this.go(8, 43); } const d = this.go(q.x, q.z, { stop: .1 }); if (b.grounded && d < (b.y > 20 ? 9.8 : 2.6) && b.y > 20 ? b.x > 12.3 : d < 2.4) this.jump(); return; }
    if (b.y > 21 && b.y < 26 && b.x < 16) { const o = M.cable.coil; if (this.go(o[0], o[2], { stop: .8 }) < 1.6) { g.hand(); this.note('cable'); } return; }
    const low = sp.end(sp.side), hi = sp.end(-sp.side), on = b.on === sp, q = sp.at(b.x, b.z), hl = h && h.on === 'spoon';
    if (this.role === 'fly') {
      if (b.mode === 'air') { if (b.launch && !b.own && b.top + Math.max(0, b.vy) ** 2 / 62 > 17) return this.steer(clamp(b.x, -17, 8), 6.5, 21.8); return b.y > 3 ? this.steer(low[0], low[2], 1) : void this.go(low[0], low[2]); }
      if (on && Math.sign(q.s) === sp.side && Math.abs(q.s) > 4) { I.yaw = Math.atan2(-3 - b.x, 5 - b.z); return; } const a = hyp(b.x - hi[0], b.z - hi[2]), l = hyp(b.x - low[0], b.z - low[2]); if (b.y < 2 && a < l && l > 5) return void this.go(low[0] + (low[2] - hi[2]) * .5, low[2] - (low[0] - hi[0]) * .5); this.go(low[0], low[2], { stop: .4 }); return;
    }
    // the one who jumps: up the books, onto the tin, and down on the high end
    if (b.mode === 'air' && b.y > 3 && (this.dropped || b.y > 9)) { this.steer(hi[0], hi[2], 3.4); if (this.hard && b.vy < 0 && hyp(b.x - hi[0], b.z - hi[2]) < 1.5) I.dive = true; return; }
    if (b.y > 9) { const wait = !(hl && Math.sign(sp.at(h.x, h.z)?.s || 0) === sp.side && h.g); if (wait) { this.ready = .25; return; } this.ready -= dt; if (this.ready > 0) return; const d = this.go(hi[0], hi[2]), T = g.S.find((s) => s.name === 'tin'); if (T && side(T, b.x, b.z, N) > -1.2) { this.dropped = true; this.jump(); } return; }
    this.dropped = false; if (b.mode === 'air' && b.y < 9) { if (b.y > 4) this.go(-39.5, 11, { hopOver: false }); else this.go(b.y > 2 ? -49 : -48, b.y > 2 ? 9 : 12, { hopOver: false }); return; } if (b.y > 4.5) return void this.go(-39.5, 11); if (b.y > 2) return void this.go(-50, 8.5); if (b.x > -44 || b.z < 14) return void this.go(-48, 21, { stop: .3 }) ?? 0; this.go(-49, 9);
  }
  rope() { const g = this.g, b = g.b, r = g.rope, I = g.in, dx = b.x - r.x, want = 23; if (b.y < 22.5 || b.rs > r.y - want - 2) { if (b.rs > r.y - want - 1.6) I.up = 1; } this.hang = (this.hang || 0) + 1 / 60; if (b.rs > r.y - want + 2) return; I.mx = b.vx >= -.3 ? 1 : -1; const reach = b.vx * 1.1, vy = Math.max(b.vy, 0) + 10.5, t = (vy + Math.sqrt(Math.max(0, vy * vy + 66 * (b.y + 2.6 - 27)))) / 33; if (b.vx > 5 && b.y + vy * vy / 62 > 25 && b.x + reach * t > 32.5) { I.mx = 1; this.jump(); } }
  // with the cookie: to the edge, throw or jump down, then to the hole
  carry() {
    const g = this.g, b = g.b, h = g.v, I = g.in, H0 = g.M.hole; if (b.y > 15) { if (!g.pair && h && h.y < 3 && h.x > 20 && h.g && this.role === 'fly' && !this.jumpy) { const d = this.go(34, 27, { stop: 1 }); if (b.z > 24.5) { I.yaw = Math.atan2(h.x - b.x, h.z - b.z); I.pitch = 0; this.wait = (this.wait || 0) + 1; if (this.wait > 20) { g.hand(); this.note('threw'); this.wait = 0; } } return; } this.go(40, 30, { hopOver: false }); return; }
    const x = b.x > 14 ? 13 : b.x > 3 ? 1 : H0.x, z = b.x > 3 ? 43 : H0.z; this.go(x, z, { hopOver: false, stop: .6 }); if (!g.pair && this.vacNear(7) && b.grounded) this.jump(); if (g.pair && this.vacNear(8)) this.jump();
  }
  vacNear(d) { const v = this.g.vac, b = this.g.b; return v && v.awake && v.v > 2 && v.mouth(b.x - Math.sin(v.yaw) * 2, b.y, b.z - Math.cos(v.yaw) * 2); }
  // the other one has it: be below for the catch, take the other side, or pick it up
  help() {
    const g = this.g, b = g.b, c = g.cookie, h = g.v, H0 = g.M.hole; if (b.y > 15 && c.y > 15) { if (this.role !== 'fly' || this.t < 0) { this.go(36, 30, { hopOver: false }); } else if (c.hold < 0) { if (this.go(c.x, c.z, { stop: 1.2 }) < 2) g.hand(); } return; }
    if (b.y > 15) return void this.go(36, 30, { hopOver: false }); if (c.y > 15 && c.hold >= 0) { this.go(36, 34); return; } if (c.hold >= 0 && b.x < H0.x + 20 && c.x < H0.x + 20) return void this.go(H0.x + 1, H0.z + 1.5); if (c.to === g.me && c.hold < 0 && !c.rest) return void this.go(c.x + c.vx * .2, c.z + c.vz * .2, { hopOver: false }); const d = this.go(c.x, c.z, { stop: 1.3, hopOver: true }); if (d < 3 && Math.abs(c.y - b.y) < 4) { this.think -= 1 / 60; if (this.think <= 0) { this.think = .7; b.yaw = Math.atan2(c.x - b.x, c.z - b.z); const r = g.reach(); if (r && r.k !== 'drag' && r.k !== 'cable') { this.note(r.k); g.hand(); } } } if (this.vacNear() && b.grounded) this.jump();
  }
}
export function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
