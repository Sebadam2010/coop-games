// CRUMBS: the spoon, the cable, the vacuum and the loose things. Pure.
import { side } from './maps.js'; import { G } from './body.js';
const N = { nx: 0, nz: 0 }, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2;
// The spoon lies on a cork. Bowl at s = -L, handle at s = +L. side: the end that is down. Something lands on the high end: what is on the low end flies.
export const power = (v, heavy = 1) => clamp(7.5 + 1.28 * v * heavy, 13, 53), heightOf = (v) => v * v / (2 * G.up);
export class Spoon {
  constructor(o) { this.name = 'spoon'; this.n = 0; this.own = -1; this.L = 7.4; this.ph = 1.9; this.side = -1; this.a = -1; this.va = 0; this.free = 0; this.set(o.x, o.z, o.yaw); this.vx = this.vz = 0; }
  set(x, z, yaw) { this.x = x; this.z = z; this.yaw = yaw; this.c = Math.cos(yaw); this.sn = Math.sin(yaw); }
  at(x, z) { const dx = x - this.x, dz = z - this.z, s = dx * this.sn + dz * this.c, t = dx * this.c - dz * this.sn; return Math.abs(s) < this.L + 1.1 && Math.abs(t) < (s < -3.6 ? 2.4 : 1.25) ? { s, t, dip: .5 * Math.max(0, 1 - ((s + 5.35) / 2.62) ** 2) ** .75 * (1 - Math.min(1, Math.abs(t) / 1.55) ** 2.2) } : null; }
  top(s) { return this.ph + .28 - s * this.a * (this.ph - .1) / this.L; }
  end(e) { return [this.x + this.sn * this.L * e * .86, this.top(this.L * e * .86), this.z + this.c * this.L * e * .86]; }
  flip(side) { this.side = side; this.va = side * 24; }
  step(dt) { this.va += ((this.side - this.a) * 900 - this.va * 26) * dt; this.a += this.va * dt; if (this.a * this.side > 1) { this.a = this.side; this.va *= -.32; if (Math.abs(this.va) < 1.5) this.va = 0; } }
}
// The cable: a chain of points for the eye; whoever hangs on it pulls it along.
export class Rope {
  constructor(o) { Object.assign(this, o); this.n = 16; this.down = false; this.p = []; for (let i = 0; i <= this.n; i++) { const a = i * 1.1; this.p.push({ x: o.coil[0] + Math.cos(a) * 1.6, y: o.coil[1] + .2 + i * .03, z: o.coil[2] + Math.sin(a) * 1.6, ox: 0, oy: 0, oz: 0 }); } for (const q of this.p) { q.ox = q.x; q.oy = q.y; q.oz = q.z; } }
  drop(now) { this.down = true; if (now) this.p.forEach((q, i) => { q.x = q.ox = this.x; q.z = q.oz = this.z; q.y = q.oy = this.y - this.len * i / this.n; }); }
  step(dt, pins) { if (!this.down) { const q = this.p[0]; q.x = this.x; q.y = this.y; q.z = this.z; return; } const P = this.p, sl = this.len / this.n, f = Math.exp(-dt * .9); for (const q of P) { const vx = (q.x - q.ox) * f, vy = (q.y - q.oy) * f, vz = (q.z - q.oz) * f; q.ox = q.x; q.oy = q.y; q.oz = q.z; q.x += vx; q.y += vy - 31 * dt * dt; q.z += vz; }
    for (let it = 0; it < 14; it++) { P[0].x = this.x; P[0].y = this.y; P[0].z = this.z; for (let i = 0; i < this.n; i++) { const a = P[i], b = P[i + 1], dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dx, dy, dz) || 1e-6, e = (d - sl) / d * (i ? .5 : 1); if (i) { a.x += dx * e; a.y += dy * e; a.z += dz * e; } b.x -= dx * e; b.y -= dy * e; b.z -= dz * e; } for (const k of pins) if (k) { const i = clamp(Math.round(k.s / sl), 1, this.n); const q = P[i]; q.x = k.x; q.y = k.y; q.z = k.z; } } for (const q of P) { if (q.y < .2) q.y = .2; if (q.z < .2) q.z = .2; } }
  near(x, y, z) { let b = null, bd = 99; const sl = this.len / this.n; for (let i = 0; i < this.n; i++) { const a = this.p[i], c = this.p[i + 1], dx = c.x - a.x, dy = c.y - a.y, dz = c.z - a.z, k = clamp(((x - a.x) * dx + (y - a.y) * dy + (z - a.z) * dz) / (dx * dx + dy * dy + dz * dz || 1), 0, 1), d = Math.hypot(a.x + dx * k - x, a.y + dy * k - y, a.z + dz * k - z); if (d < bd) { bd = d; b = { s: (i + k) * sl, d }; } } return b; }
}
// r: size, m: how hard it hits the spoon, slow: how fast you run with it, far: how far it flies
export const KIND = { cookie: { r: .95, m: .85, slow: .8, far: .9, big: 1 }, biscuit: { r: .95, m: .85, slow: .85, far: .95, big: 1 }, walnut: { r: 1.45, m: 1.25, slow: .72, far: .72 }, sugar: { r: .75, m: .72, slow: .97, far: 1.08 } };
export class Thing {
  constructor(id, [kind, x, y, z]) { Object.assign(this, KIND[kind], { id, kind, x, y: y + KIND[kind].r, z, vx: 0, vy: 0, vz: 0, own: 0, n: 0, hold: -1, rest: true, sp: 0, home: [x, y + KIND[kind].r, z], buf: [], off: null, to: -1 }); }
  low() { return this.y - this.r; }
  // one step; hit(v, what, end) when it lands
  step(dt, W, hit) {
    this.vy = Math.max(-G.fall, this.vy - 32 * dt); const py = this.y; this.x += this.vx * dt; this.y += this.vy * dt; this.z += this.vz * dt; const r = this.r; let on = null, v = 0, end = 0;
    for (const s of W.S) { if (this.y - r >= s.y1 || this.y + r <= s.y0) continue; const d = side(s, this.x, this.z, N); if (d >= r * .9) continue; if (py - r >= s.y1 - .35 - Math.abs(this.vy * dt) && d < r * .5) { this.y = s.y1 + r; on = s; if (this.vy < 0) v = Math.max(v, -this.vy); } else if (py + r <= s.y0 + .3 && this.vy > 0) { this.y = s.y0 - r; this.vy *= -.3; } else { const nx = N.nx, nz = N.nz, q = this.vx * nx + this.vz * nz; this.x += nx * (r * .9 - d); this.z += nz * (r * .9 - d); if (q < 0) { this.vx -= 1.45 * q * nx; this.vz -= 1.45 * q * nz; if (q < -6) hit?.(-q * .5, s, 0, true); } } }
    const F = W.S.hf; if (F && py - r > -1) { const h = F.at(this.x, this.z); if (h > .03 && this.y - r < h) { if (h - this.y + r < .6 + Math.abs(this.vy * dt) || py - r >= h - .5) { this.y = h + r; on = F.g; F.g.y1 = h; if (this.vy < 0) v = Math.max(v, -this.vy); } else { const a = Math.hypot(this.vx, this.vz); this.x -= this.vx * dt * 1.5; this.z -= this.vz * dt * 1.5; this.vx *= -.4; this.vz *= -.4; if (a > 6) hit?.(a * .5, F.g, 0, true); } } }
    const q = W.spoon?.at(this.x, this.z); if (q) { const y = W.spoon.top(q.s) + r; if (this.vy <= 1 && py >= y - .6 && this.y <= y + .01) { v = Math.max(v, -this.vy); this.y = y; on = W.spoon; end = Math.abs(q.s) > 2 ? Math.sign(q.s) : 0; } }
    this.on = on; this.end = end; if (on) { if (v > 2.5) hit?.(v, on, end); this.vy = v > 7 && on !== W.spoon ? v * (on.soft ? .12 : this.big ? .22 : .32) : 0; const f = Math.exp(-dt * (on === W.spoon ? 14 : this.big ? 5 : 3.2)); this.vx *= f; this.vz *= f; if (on.vx || on.vz) { this.x += on.vx * dt; this.z += on.vz * dt; } const a = Math.hypot(this.vx, this.vz); this.still = a < .6 && this.vy === 0 && !(on.vx || on.vz) ? (this.still || 0) + dt : 0; if (this.still > .18) { this.rest = true; this.vx = this.vz = this.vy = 0; } } else this.still = 0;
  }
}
// The crumb vacuum: sleeps until the cookie is taken. Then it drives to the cookie. Whoever stands on it steers it.
export class Vac {
  constructor(o) { Object.assign(this, { k: 'cyl', name: 'vac', r: 4.3, y0: .25, y1: 3.3, x: o.x, z: o.z, yaw: o.yaw, vx: 0, vz: 0, v: 0, awake: false, rest: 0, dash: 0, load: 3, look: null, stuck: 0, back: 0 }); }
  mouth(x, y, z) { const dx = x - this.x, dz = z - this.z, d = Math.hypot(dx, dz); return y < 2.2 && d < this.r + 1.3 && d > 1 && (dx * Math.sin(this.yaw) + dz * Math.cos(this.yaw)) / d > .55; }
  step(dt, M, S, to, ride, speed) {
    let gx = to?.x ?? this.x, gz = to?.z ?? this.z; const g = M.gap; if (!ride && g && to && (this.x - g.x) * (gx - g.x) < 0 && Math.abs(this.x - g.x) > 2.5) { gx = g.x + Math.sign(to.x - this.x) * (Math.abs(this.z - g.z) < 2.5 ? 9 : -6); gz = g.z; if (Math.abs(this.z - g.z) < 2.5) gx = g.x + Math.sign(to.x - this.x) * 9; } else if (!ride && g && to && Math.abs(this.x - g.x) <= 7.5) { gx = g.x + Math.sign(gx - g.x) * 14; gz = g.z; }
    const want = ride ? (Math.hypot(ride[0], ride[1]) > .1 ? Math.atan2(ride[0], ride[1]) : null) : to ? (to.stay ? to.face : Math.atan2(gx - this.x, gz - this.z)) : null; let e = want === null ? 0 : Math.atan2(Math.sin(want - this.yaw), Math.cos(want - this.yaw)); this.yaw += clamp(e, -1, 1) * Math.min(1, dt * 60) * dt * (ride ? 3.2 : 2.4); const go = this.awake && want !== null && !(this.rest > 0) && !(to?.stay && !ride) ? (ride ? 12.5 : speed * (this.dash > 0 ? 1.9 : 1)) * (Math.abs(e) > 1.1 ? .25 : 1 - Math.abs(e) * .35) : 0; this.back = Math.max(0, this.back - dt); this.v += ((this.back > 0 ? -5 : go) - this.v) * (1 - Math.exp(-dt * 4)); const ox = this.x, oz = this.z; this.x += Math.sin(this.yaw) * this.v * dt; this.z += Math.cos(this.yaw) * this.v * dt;
    for (const s of S) { if (s === this || s.y0 > 3 || s.y1 < .5) continue; const d = side(s, this.x, this.z, N); if (d < this.r) { this.x += N.nx * (this.r - d); this.z += N.nz * (this.r - d); } } this.z = Math.min(this.z, M.D - this.r - .2); this.x = clamp(this.x, M.L + this.r, M.R - this.r); this.vx = (this.x - ox) / dt; this.vz = (this.z - oz) / dt; if (go > 2 && Math.hypot(this.vx, this.vz) < 1) { this.stuck += dt; if (this.stuck > .7) { this.back = .5; this.yaw += .8; this.stuck = 0; } } else this.stuck = 0;
  }
}
