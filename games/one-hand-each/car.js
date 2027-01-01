// The car: one body on the ground, engine, clutch, gears, soft springs (pure, runs in node). Speeds in metres a second.
import { find, lift, PROPS, GATE, clamp, turn, at, HALF } from './road.js';
export const TOP = { '-1': -5, 0: 0, 1: 6.2, 2: 12, 3: 18.5, 4: 26 }, MAXRPM = 5200, LOCK = 2.95, BASE = 2.25, G = 9.8;
const torque = (r) => clamp(.62 + .5 * Math.sin(clamp(r / MAXRPM, 0, 1.12) * 2.75) - Math.max(0, r - 5000) / 500, 0, 1.1), sgn = Math.sign;
// how far the front wheels turn for a turn of the steering wheel: gentle around the middle
export const roadAngle = (sw) => { const a = clamp(sw / LOCK, -1, 1); return .6 * (.27 * a + .73 * a * a * a); };
const KEYS = ['x', 'z', 'yaw', 'u', 'w', 'r', 'rpm', 'on', 'e', 'sw', 'crank', 's', 'l', 'px', 'pz', 'pp', 'pr'];
export class Car {
  constructor(s = 12, l = 1.3) { const p = at(s, l); Object.assign(this, { x: p.x, z: p.z, yaw: p.h, u: 0, w: 0, r: 0, rpm: 0, on: 0, e: 0, sw: 0, crank: 0, s, l, t: 0, pitch: 0, roll: 0, y: p.y, pz: 0, px: 0, pp: 0, pr: 0, al: 0, aa: 0, jolt: 0, hits: [], slip: 0, squeal: 0 }); this.ground(0, 1); }
  pack() { return KEYS.map((k) => Math.round(this[k] * 1e4) / 1e4); }
  unpack(a) { KEYS.forEach((k, i) => { this[k] = a[i]; }); return this; }
  copy(o) { for (const k of KEYS) this[k] = o[k]; return this; }
  // I: gas, brake 0..1, clutch (foot down), gear, hb 0..1, key (starter turning), cut (key off), free (no hand on the wheel), blocked (something under the brake), gate (closed), gone (Set of props knocked away)
  step(dt, I, quiet = false) {
    this.t += dt; const g = I.gear, k = g ? MAXRPM / TOP[g] : 0, ug = g < 0 ? -1 : 1; if (!quiet) this.hits.length = 0;
    // ---- engine and clutch: two turning masses and a plate between them
    this.e = I.clutch ? Math.max(0, this.e - dt * 14) : Math.min(1, this.e + dt * (I.gas > .1 ? 2.1 : 1.5)); if (I.cut) this.on = 0;
    const wr = this.u * k, slip = this.rpm - wr; let tc = g && (this.on || this.rpm > 60) ? this.e * clamp(slip / 420, -1, 1) * 1.2 : 0, a = 0, jerk = 0;
    if (I.key && !this.on) { const free = !g || this.e < .2; this.crank += dt; this.rpm += ((free ? 260 : 120) - this.rpm) * dt * 9; if (free && this.crank > 1.15) { this.on = 1; this.rpm = 1500; this.crank = 0; if (!quiet) this.hits.push({ k: 'start' }); } if (!free) { jerk = ug * Math.max(0, Math.sin(this.crank * 13)) * 3.4; tc = 0; } } else this.crank = 0;
    if (this.on) { const idle = clamp((900 - this.rpm) / 260, 0, .42), te = I.gas * torque(this.rpm) + idle - .08 - this.rpm / MAXRPM * .2; this.rpm += (te - tc) * 8200 * dt; if (this.rpm < 380) { this.on = 0; if (!quiet) this.hits.push({ k: 'stall' }); } } else if (!I.key) { this.rpm += (-tc * 8200 - this.rpm * 3) * dt; }
    this.rpm = clamp(this.rpm, 0, 5700); a = tc * (19.5 / (TOP[g] || 1)); if (this.on && this.e > .5 && g && this.rpm < 1050) jerk += Math.sin(this.t * 26) * (1050 - this.rpm) / 1050 * 3.2; // it bucks when the gear is too high
    // ---- along the road
    const q = find(this.x, this.z, this.s), off = Math.abs(q.l) > HALF + .5, dy = this.slopes(q), pull = -G * dy.f; this.s = q.s; this.l = q.l; this.off = off;
    const hold = I.brake * (I.blocked ? .7 : 7.2) + I.hb * 5.2 + .13, drag = this.u * Math.abs(this.u) * .0016 + this.u * (off ? .34 : .012); let du = (a + jerk + pull - drag) * dt, dh = hold * (off ? .8 : 1) * dt, u0 = this.u;
    let u = this.u + du; u = Math.abs(u) <= dh ? 0 : u - sgn(u) * dh; this.u = u;
    // ---- round the bend
    const d = roadAngle(this.sw), grip = (off ? 4.6 : 7.8), want = -this.u * Math.tan(d) / BASE, lim = grip / Math.max(1, Math.abs(this.u)), rt = clamp(want, -lim, lim), over = (want - rt) * this.u; this.r += (rt - this.r) * (1 - Math.exp(-dt * 8));
    this.w += (-G * dy.r * (off ? .7 : .25) + clamp(over, -9, 9) * .55) * dt; this.w *= Math.exp(-dt * (off ? 2.5 : 3.6)); if (Math.abs(this.u) < .3) this.w *= Math.exp(-dt * 8); this.squeal = clamp(Math.abs(over) * .12 + Math.abs(this.w) * .25 - .1, 0, 1) * (off ? .3 : 1);
    this.yaw = turn(this.yaw + this.r * dt); const sn = Math.sin(this.yaw), cs = Math.cos(this.yaw); this.x += (-sn * this.u + cs * this.w) * dt; this.z += (-cs * this.u - sn * this.w) * dt;
    // ---- steering wheel: pulled back to the middle by the speed, and a little to the right because it is an old car
    const v = Math.abs(this.u), back = I.free ? 1.1 + v * .32 : .1 + v * .035, lean = I.free && v > 1 ? .16 + .1 * Math.sin(this.t * .9) : 0; this.sw += (lean - this.sw) * (1 - Math.exp(-dt * (v > .4 ? back : 0))); this.sw = clamp(this.sw, -LOCK, LOCK);
    this.bumps(I, quiet); this.al += ((this.u - u0) / dt - this.al) * Math.min(1, dt * 22); this.aa += (-this.u * this.r - this.aa) * Math.min(1, dt * 16); this.ground(dt); return this;
  }
  slopes(q) { const e = 1.1, sn = Math.sin(this.yaw), cs = Math.cos(this.yaw), h = (f, r) => { const x = this.x - sn * f + cs * r, z = this.z - cs * f - sn * r; return lift(find(x, z, q.s), x, z); }; return { f: (h(e, 0) - h(-e, 0)) / (2 * e), r: (h(0, .7) - h(0, -.7)) / 1.4 }; }
  // what is in the way
  bumps(I, quiet) {
    const sn = Math.sin(this.yaw), cs = Math.cos(this.yaw), hit = (px, pz, pr, soft, id, kind) => { for (const f of [1.25, 0, -1.25]) { const cx = this.x - sn * f, cz = this.z - cs * f, dx = cx - px, dz = cz - pz, d = Math.hypot(dx, dz), m = pr + .78; if (d >= m || d < .01) continue;
      const nx = dx / d, nz = dz / d, vx = -sn * this.u + cs * this.w, vz = -cs * this.u - sn * this.w, vn = vx * nx + vz * nz, hard = -vn; if (soft) { if (hard < .15 && Math.hypot(vx, vz) < .3) continue; if (!quiet) this.hits.push({ k: 'prop', id, kind, v: Math.hypot(vx, vz) }); this.u *= .93; I.gone?.add(id); return; }
      this.x += nx * (m - d); this.z += nz * (m - d); if (vn < 0) { const b = 1.22 * vn, wx = vx - b * nx, wz = vz - b * nz; this.u = -wx * sn - wz * cs; this.w = (wx * cs - wz * sn) * .6; this.r += (nx * cs - nz * sn) * sgn(-f || 1) * hard * .12; if (hard > 1 && !quiet) this.hits.push({ k: 'crash', kind, v: hard }); } return; } };
    for (const p of PROPS) if (Math.abs(p.s - this.s) < 6 && !I.gone?.has(p.id)) hit(p.x, p.z, p.r, p.soft, p.id, p.kind);
    if (I.gate && Math.abs(this.s + 1.95 - GATE) < 1.2 && this.l > -.8) { const v = this.u; if (v > 6.5) { I.gate = false; this.u *= .75; if (!quiet) this.hits.push({ k: 'barrier', v }); } else if (v > 0 && this.s + 1.95 > GATE) { this.u = -v * .25; if (v > .8 && !quiet) this.hits.push({ k: 'crash', kind: 'bar', v }); } }
  }
  // height, and a soft body that leans, dives and bounces on its springs
  ground(dt, snap) {
    const q = { s: this.s }, sn = Math.sin(this.yaw), cs = Math.cos(this.yaw), h = (f, r) => { const x = this.x - sn * f + cs * r, z = this.z - cs * f - sn * r; return lift(find(x, z, q.s), x, z); }, a = h(1.15, -.6), b = h(1.15, .6), c = h(-1.15, -.6), d = h(-1.15, .6), y = (a + b + c + d) / 4, pi = Math.atan((a + b - c - d) / 4.6), ro = Math.atan((b + d - a - c) / 2.4);
    if (snap) { Object.assign(this, { y, pitch: pi, roll: ro, hy: y, vy: 0, bp: 0, br: 0, vp: 0, vr: 0, gp: pi, gr: ro, jolt: 0 }); return; }
    const yv = (y - this.y) / dt, was = this.vg || 0; this.vg = yv; this.jolt = clamp((yv - was) * .5, -4, 4); this.y = y; this.gp = pi; this.gr = ro; this.vy += (-(this.hy - y) * 130 - this.vy * 9 + yv * 9) * dt; this.hy += this.vy * dt; this.hy = clamp(this.hy, y - .09, y + .12);
    const tp = this.al * .0105, tr = this.aa * .0125, K = 75, D = 5.2; this.vp += ((pi + tp - this.pitch) * K - (this.vp) * D * 1.4) * dt; this.pitch += this.vp * dt; this.vr += ((ro + tr - this.roll) * K - this.vr * D * 1.4) * dt; this.roll += this.vr * dt;
  }
  // what a thing inside feels, in the car's own axes (x right, y up, z back)
  feel() { return [-(this.aa * 1.15) - G * Math.sin(this.roll), -G, this.al * 1.1 + G * Math.sin(this.pitch)]; }
  kmh() { return Math.abs(this.u) * 3.6; }
  // world place -> the car's own axes
  local(x, y, z) { const dx = x - this.x, dz = z - this.z, sn = Math.sin(this.yaw), cs = Math.cos(this.yaw); return [dx * cs - dz * sn, y - this.hy, dx * sn + dz * cs]; }
}
