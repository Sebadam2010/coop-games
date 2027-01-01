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
    if (g.M.block) return this.kitchen();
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
  // ---- the real kitchen
  kitchen() {
    const g = this.g, b = g.b, I = g.in, s = g.s, M = g.M, c = g.cookie, h = g.v, sp = g.spoon, jar = b.x < -27 && b.y > 9 && b.z < 20, lid = b.y > 11 && b.x > -12 && b.x < 7 && b.z < 20; if (b.mode === 'hang') { const e = b.led; I.mx = -e.nx; I.mz = -e.nz; return; }
    if (b.mode === 'rope') { const r = g.rope, want = b.y > 12.5 ? 14.5 : 15; if (b.y < want && b.rs > 8) I.up = 1; else if (b.y > want + 2) I.up = -1; if (b.y < 11) return; const dx = -33 - b.x; I.mx = b.vx <= .3 ? -1 : 1; I.mz = clamp((11.5 - b.z) * .3, -.4, .4); const vy = Math.max(b.vy, 0) + 10.5, t = (vy + Math.sqrt(Math.max(0, vy * vy + 66 * (b.y - 12)))) / 33, x = b.x + b.vx * 1.1 * t; if (b.vx < -3 && x < -28.5 && x > -40) { I.mx = -1; this.jump(); } return; }
    if (g.pair || g.hold === c) return this.flee(); if (s.awake) return this.aid(jar);
    if (s.cable) {
      if (jar) { const d = this.go(c.x, c.z, { stop: 1.4, hopOver: false }); if (d < 2.6 && (this.role === 'fly' || this.t > this.pick) && h && (h.y < 3 || this.t > 90)) { I.yaw = b.yaw = Math.atan2(c.x - b.x, c.z - b.z); g.hand(); this.note('took'); } return; }
      if (this.role === 'drop') { if (b.y > 2 && b.x < -7) return void this.go(-5, 24.5, { hopOver: false }); if (b.x > -6) return void this.go(-7, 21.2, { hopOver: false, stop: .3 }); this.go(-21, 17.5, { hopOver: false }); return; }
      if (b.mode === 'air' && b.y > 9 && b.x < -22) return this.steer(-33, 11.5, 12); const r = g.rope, q = r.p.reduce((a, p) => (Math.abs(p.y - b.y - 1.5) < Math.abs(a.y - b.y - 1.5) ? p : a));
      if (lid) { const d = this.go(q.x, q.z, { stop: .1, hopOver: false }); if (b.grounded && b.x < -6.3 && d < 12) this.jump(); return; } if (b.mode === 'air' && b.y > 6) return void this.go(q.x, q.z, { stop: .1 });
      if (b.x > -7 && b.z > 20) return void this.go(-8, 21.2, { hopOver: false, stop: .3 }); if (this.go(q.x, q.z + .5, { stop: .1, hopOver: false }) < 2.4) this.jump(); return;
    }
    if (lid) { const o = M.cable.coil; if (b.grounded && this.go(o[0], o[2], { stop: 1.4, hopOver: false }) < 3) { g.hand(); this.note('cable'); } return; }
    const low = sp.end(sp.side), hi = sp.end(-sp.side), on = b.on === sp, q = sp.at(b.x, b.z), hl = h && h.on === 'spoon';
    if (this.role === 'fly') {
      if (b.mode === 'air') { if (b.launch && !b.own && b.top + Math.max(0, b.vy) ** 2 / 62 > 15.2) return this.steer(-3, 13.6, 15); return b.y > 3 ? this.steer(low[0], low[2], 1) : void this.go(low[0], low[2]); }
      if (on && Math.sign(q.s) === sp.side && Math.abs(q.s) > 4) { I.yaw = Math.atan2(-3 - b.x, 11 - b.z); return; } const a = hyp(b.x - hi[0], b.z - hi[2]), l = hyp(b.x - low[0], b.z - low[2]); if (b.y < 2 && a < l && l > 5) return void this.go(low[0] + 4, low[2] + 5); this.go(low[0], low[2], { stop: .4, hopOver: false }); return;
    }
    // the one who jumps: onto the board, up the croissant, down on the high end
    if (b.mode === 'air' && b.y > 3 && this.dropped) { this.steer(hi[0], hi[2], 3.4); if (this.hard && b.vy < 0 && hyp(b.x - hi[0], b.z - hi[2]) < 1.5) I.dive = true; return; }
    if (b.grounded && b.y > 6.2 && b.x < -9) { const wait = !(hl && Math.sign(sp.at(h.x, h.z)?.s || 0) === sp.side && h.g); if (wait) { this.ready = .25; return; } this.ready -= 1 / 60; if (this.ready > 0) return; this.go(hi[0], hi[2], { hopOver: false }); this.fall = (this.fall || 0) + 1; if (b.x > -13.6 || this.fall > 40) { this.dropped = true; this.fall = 0; this.jump(); } return; }
    this.dropped = false; this.fall = 0; if (b.y > 2.8 || b.mode === 'air') { this.go(-16, 32.6, { hopOver: false }); if (b.grounded && this.t % .6 < .02) this.jump(); return; } if (b.x < -4 && b.z < 42) { this.go(-16, 33, { hopOver: false }); if (b.grounded && b.x < -6) this.jump(); return; } this.go(-5.5, 38, { stop: .3 }) < .6 && this.go(-16, 35);
  }
  // with the cookie: down to the brother, around the teapot, over the wooden spoon, into the hole
  flee() {
    const g = this.g, b = g.b, h = g.v, I = g.in; if (b.y > 9 && b.x < -25) { if (!g.pair && h && h.y < 3 && h.g && h.x < -14 && !this.jumpy) { const d = this.go(-28.6, 15, { stop: .7, hopOver: false }); I.yaw = Math.atan2(h.x - b.x, h.z - b.z); I.pitch = 0; this.wait = (this.wait || 0) + 1; if (d < 1 && this.wait > 20 || this.wait > 120) { g.hand(); this.note('threw'); this.wait = 0; } return; } this.go(-22, 18, { hopOver: false }); return; }
    { const v = g.vac; if (!g.pair && b.x > -9 && b.x < -3 && b.y < 2 && v.x < 13 && h && h.x < 26 && (this.hide = (this.hide || 0) + 1) < 420) return void this.go(-6.5, 21.2, { hopOver: false, stop: .4 }); if (b.x > 0) this.hide = 0; } const W = [[-9, 21.2], [3, 21.2], [9.5, 27], [22.5, 27.6], [26, 27.4]]; if (b.y > 2.8 && b.x < -7 && b.z > 22) return void this.go(-9, 20.6, { hopOver: false }); if (b.x > 56.5 || b.x > 49 && b.y > .2 && b.x > 58) return void this.go(71, b.z > 6 || Math.abs(b.x - 71) < 1.5 ? 1.2 : 7, { hopOver: false, stop: .6 }); if (b.x > 23 && b.y > .3) return void this.bridge();
    const v = g.vac; let w = W.find((p) => p[0] > b.x + .8) || W.at(-1); this.go(w[0], w[1], { hopOver: false, stop: .5 }); if (b.grounded && b.x > 22.6) this.jump(); if (b.grounded && v && hyp(v.x - b.x, v.z - b.z) < 6.4 && v.x > b.x - 2) this.jump(); if (!g.pair && this.vacNear(7) && b.grounded) this.jump();
  }
  bridge() { const g = this.g, b = g.b, F = g.S.hf; let best = null; for (let z = 20; z < 34; z += .25) { const y = F ? F.at(b.x + 1.2, z) : 1; if (y > .8 && (!best || y - Math.abs(z - b.z) * .15 > best.q)) best = { q: y - Math.abs(z - b.z) * .15, z }; } let a = 0, n = 0; if (best) for (let z = best.z - 3; z < best.z + 3; z += .25) if (F.at(b.x + 1.2, z) > .8) { a += z; n++; } this.go(b.x + 1.2, n ? a / n : 27.5, { hopOver: false, slow: .5, stop: .05 }); }
  // the vacuum has the last piece: run after it, jump, take
  snatch() { const g = this.g, b = g.b, c = g.cookie, v = g.vac; if (b.x < -5 && b.y > 6) return void this.go(-22, 18, { hopOver: false }); if (b.x < 3 || b.x > 27) return b.x > 27 ? void (b.y > .3 && b.x < 61 ? this.go(b.x - 1.2, 27.6, { hopOver: false }) : this.go(62, 24)) : this.flee(); const d = this.go(v.x + v.vx * .25, v.z + v.vz * .25, { hopOver: false, stop: .2 }); if (d < 6.6 && b.grounded) this.jump(); const r = g.reach(); if (r?.o === c) { g.hand(); this.note('back'); } }
  // the other one has it
  aid(jar) {
    const g = this.g, b = g.b, c = g.cookie, h = g.v; if (c.hold === 2) return this.snatch(); if (c.hold === g.him && c.y < 6 && c.x < 24 && b.y < 6) { if (b.x < 3) return this.flee(); const v = g.vac, a = Math.atan2(v.z - 34, v.x - 15); return void this.go(15 + Math.cos(a + 2.4) * 8, 35 + Math.sin(a + 2.4) * 5.5, { stop: .5 }); } if (jar && c.y > 9) { if (this.role === 'fly' && c.hold < 0 && c.to < 0) { if (this.go(c.x, c.z, { stop: 1.3, hopOver: false }) < 2.6) g.hand(); } else this.go(-22, 18, { hopOver: false }); return; } if (c.y > 9) return void this.go(-21, 17.5, { hopOver: false });
    if (c.to === g.me && c.hold < 0 && !c.rest) return void this.go(c.x + c.vx * .2, c.z + c.vz * .2, { hopOver: false }); if (c.hold >= 0) { if (c.x > 20 || b.x > 20) return this.flee(); return this.flee(); }
    const far = b.x < 26 && c.x > 50 || b.x > 50 && c.x < 30; if (far) return b.x < 26 ? this.flee() : void (b.y > .3 && b.x < 61 ? this.go(b.x - 1.2, 27.6, { hopOver: false }) : this.go(62, 24)); if (b.x > 23 && b.x < 58 && b.y > .3) return this.bridge(); const d = this.go(c.x, c.z, { stop: 1.3, hopOver: false }); if (b.grounded && this.t % 1.1 < .02) this.jump(); if (d < 3 && Math.abs(c.y - b.y) < 4) { this.think -= 1 / 60; if (this.think <= 0) { this.think = .7; b.yaw = Math.atan2(c.x - b.x, c.z - b.z); const r = g.reach(); if (r && r.k !== 'drag' && r.k !== 'cable') { this.note(r.k); g.hand(); } } }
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
