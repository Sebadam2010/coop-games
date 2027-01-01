// The ambulance: arcade driving with drift, boost and jumps (pure). Yaw 0 looks along -z; turning left makes yaw bigger.
import { ground, rough, WALLS, PROPS, WATER, shore, clamp, turn, START, CANAL, LEAP } from './town.js';
export const TOP = 25, G = 9.2, CAP = 11.5; const sgn = Math.sign, KEYS = ['x', 'y', 'z', 'yaw', 'vx', 'vz', 'vy', 'r', 'air', 'drift', 'dt', 'boost', 'steer', 'wet', 'pitch', 'roll'];
export class Van {
  constructor() { Object.assign(this, { ...START, y: 0, vx: 0, vz: 0, vy: 0, r: 0, air: 0, drift: 0, dt: 0, boost: 0, steer: 0, wet: 0, pitch: 0, roll: 0, vp: 0, vr: 0, sq: 0, vs: 0, al: 0, fx: 0, fz: 0, fy: -9.8, jolt: 0, u: 0, w: 0, t: 0, hits: [], sp: 0, gp: 0, safe: [START.x, START.z, START.yaw] }); }
  pack() { return KEYS.map((k) => Math.round(this[k] * 1e3) / 1e3); } unpack(a) { KEYS.forEach((k, i) => { this[k] = a[i]; }); return this; }
  place(x, z, yaw) { Object.assign(this, { x, z, yaw, y: Math.max(0, ground(x, z)), vx: 0, vz: 0, vy: 0, r: 0, air: 0, drift: 0, dt: 0, boost: 0, wet: 0, steer: 0 }); }
  // I: gas, brake, hb (0/1), steer -1 (right) .. 1 (left), kick = a tug at the wheel; gone = Set of props knocked away; cars = [{x, z, yaw, hit}]
  step(dt, I, gone, cars = []) {
    this.t += dt; this.hits.length = 0; const ev = (k, o = {}) => this.hits.push({ k, ...o });
    if (this.wet > 0) { this.wet -= dt; this.vx *= .96; this.vz *= .96; this.x += this.vx * dt; this.z += this.vz * dt; this.y += (WATER + .5 + Math.sin(this.t * 4) * .12 - this.y) * Math.min(1, dt * 5); this.feelTo(dt, Math.sin(this.t * 3) * 2, 0, -9.8); if (this.wet <= 0) { const s = shore(this.x, this.z, this.yaw); this.place(s.x, s.z, s.yaw); ev('out'); } return this; }
    const want = clamp((I.steer || 0) + (I.kick || 0), -1.3, 1.3); this.steer += (want - this.steer) * Math.min(1, dt * (Math.abs(want) > Math.abs(this.steer) ? 9 : 13));
    let sn = Math.sin(this.yaw), cs = Math.cos(this.yaw), u = -sn * this.vx - cs * this.vz, w = cs * this.vx - sn * this.vz, u0 = u; const s = this.steer, flying = this.air > 0;
    if (!flying) {
      // ---- pedals
      const top = this.boost > 0 ? 34 : TOP, r0 = rough(this.x, this.z); if (I.gas) u += (this.boost > 0 ? 26 * (1 - clamp(u / 36, 0, 1) ** 4) : u < 0 ? 22 : 12.5 * (1 - clamp(u / top, 0, 1) ** 2.2) + 1) * dt; if (I.brake) u += u > .6 ? -Math.min(u / dt, 19) * dt : u > -8 ? -9 * dt : 0;
      if (!I.gas && !I.brake) u -= sgn(u) * Math.min(Math.abs(u), 2.6 * dt); if (u > top) u += (top - u) * Math.min(1, dt * (this.boost > 0 ? 5 : 1.2)); if (r0 > .65 && r0 < .75) u -= u * .12 * dt; if (I.hb && !this.drift) u -= sgn(u) * Math.min(Math.abs(u), 7 * dt); this.boost = Math.max(0, this.boost - dt);
      // ---- drift: SPACE in a bend. It carries on until SPACE is let go; the longer, the bigger the push afterwards
      if (!this.drift && I.hb && Math.abs(s) > .25 && u > 7.5) { this.drift = sgn(s); this.dt = 0; this.sq = Math.min(this.sq, -.04); ev('drift'); }
      if (this.drift && (!I.hb || u < 5)) { if (u >= 5 && this.dt > .55) { this.boost = this.dt > 1.5 ? 1.25 : .7; ev('boost', { big: this.dt > 1.5, sec: this.dt }); } else ev('grip'); this.drift = 0; this.dt = 0; }
      let yr; if (this.drift) { const a = this.dt; this.dt += dt; if (a < .55 && this.dt >= .55) ev('spark', { n: 1 }); if (a < 1.5 && this.dt >= 1.5) ev('spark', { n: 2 }); yr = this.drift * 1.22 + s * .78; } else { const v = Math.abs(u); yr = s * Math.min(v * .22, Math.max(.72, 1.55 - v * .034)) * (u < -.5 ? -1 : 1); }
      this.r += (yr - this.r) * (1 - Math.exp(-dt * (this.drift ? 7 : 10))); const b = turn(Math.atan2(-this.vx, -this.vz) - this.yaw); void b;
      // ---- the side slides, the tyres pull it back
      this.yaw = turn(this.yaw + this.r * dt); w *= Math.exp(-dt * (this.drift ? 2.1 : 7.5)); if (this.drift) u -= u * .1 * dt;
      // old velocity stays, the nose turns under it
      const c = Math.cos(this.r * dt), q = Math.sin(this.r * dt); [u, w] = [u * c - w * q * 1, w * c + u * q]; const side = this.drift ? .5 : .2; u += Math.abs(w) * side * dt * 2;
      sn = Math.sin(this.yaw); cs = Math.cos(this.yaw); this.vx = -sn * u + cs * w; this.vz = -cs * u - sn * w;
    } else { this.air += dt; this.r += (s * .9 - this.r) * dt * 1.6; this.yaw = turn(this.yaw + this.r * dt); this.boost = Math.max(0, this.boost - dt * .3); }
    this.x += this.vx * dt; this.z += this.vz * dt; this.solid(gone, cars, ev);
    // ---- up and down
    const g = ground(this.x, this.z), gv = (g - this.y) / dt; if (!flying) {
      if (gv < this.vy - G * dt * 1.6 - .9 && this.vy > 2.3 || g < this.y - .6) { this.vy = Math.min(9, this.vy * 1.28 + .5); if (Math.abs(this.x - LEAP) < 3.6 && this.sp > 8 && this.sp < 15) { const q = 15 / this.sp; this.vx *= q; this.vz *= q; this.vy = Math.max(this.vy, 4.6); } /* the loading ramps help a slow van over */ this.air = dt; this.up = this.y; this.y += this.vy * dt; ev('jump', { v: this.vy }); if (this.drift) { this.drift = 0; this.dt = 0; } }
      else { if (g > this.y + .9) { this.x -= this.vx * dt * 2; this.z -= this.vz * dt * 2; this.vx *= -.3; this.vz *= -.3; ev('crash', { v: 6 }); } else { this.vy += (gv - this.vy) * Math.min(1, dt * 30); this.y = g; } }
    } else { this.vy -= G * dt; this.y += this.vy * dt; if (g > WATER && this.y <= g || g <= WATER && this.y < WATER + .3) { if (g <= WATER) { this.wet = 2.2; this.air = 0; this.drift = 0; ev('splash', { v: -this.vy }); this.vx *= .25; this.vz *= .25; this.vy = 0; } else if (g > this.y + 1.1) { this.y = this.y; this.vx *= -.35; this.vz *= -.35; this.x += this.vx * dt * 3; this.z += this.vz * dt * 3; ev('crash', { v: 9 }); } else { const v = -this.vy; ev('land', { v, sec: this.air }); this.air = 0; this.y = g; this.vy = 0; this.vs -= Math.min(2.6, v * .34); this.jolt = Math.min(8, v); } } }
    sn = Math.sin(this.yaw); cs = Math.cos(this.yaw); u = this.u = -sn * this.vx - cs * this.vz; w = this.w = cs * this.vx - sn * this.vz; this.sp = Math.hypot(this.vx, this.vz);
    // ---- the soft body on its springs, and what a thing in the back feels (made smaller and capped, never the true forces)
    const rg = this.air ? 0 : rough(this.x, this.z) * clamp(this.sp / 16, 0, 1.2), shake = rg * (Math.sin(this.t * 31) + Math.sin(this.t * 47.3 + 1) * .8 + Math.sin(this.t * 19.1 + 2) * .7); this.al += ((u - u0) / dt - this.al) * Math.min(1, dt * 12);
    const lat = this.air ? 0 : this.drift ? this.u * this.r * .5 : clamp(this.u * this.r * .36, -6.5, 6.5); this.feelTo(dt, lat, this.al * .62, this.air ? 1.6 : -9.8, shake); this.jolt = Math.max(0, this.jolt - dt * 40); this.shake = rg;
    const sl = this.air ? clamp(this.vy * .035, -.2, .25) : (ground(this.x - sn * 1.6, this.z - cs * 1.6) - ground(this.x + sn * 1.6, this.z + cs * 1.6)) / 3.2, gp = this.air ? sl : Math.abs(sl) < .6 ? Math.atan(sl) : 0; this.gp += (gp - this.gp) * Math.min(1, dt * (this.air ? 3 : 14));
    this.vp += ((this.gp + clamp(this.al * .0085, -.11, .09) - this.pitch) * 95 - this.vp * 8) * dt; this.pitch += this.vp * dt; this.vr += ((-this.fx * .0125 + shake * .006 - this.roll) * 80 - this.vr * 7) * dt; this.roll += this.vr * dt; this.vs += (-this.sq * 130 - this.vs * 8 + shake * 2.2) * dt; this.sq = clamp(this.sq + this.vs * dt, -.24, .2);
    if (!this.air && ground(this.x, this.z) < .1 && Math.abs(this.z) > CANAL + 3) this.safe = [this.x, this.z, this.yaw]; return this;
  }
  // x: + means thrown to the right side of the van (that is a LEFT bend); z: + means thrown to the back
  feelTo(dt, x, z, y, shake = 0) { const k = Math.min(1, dt * 9); this.fx += (clamp(x, -CAP, CAP) - this.fx) * k; this.fz += (clamp(z, -9, 9) - this.fz) * k; this.fy += (y - this.jolt * 3 + shake * 1.6 - this.fy) * Math.min(1, dt * 16); }
  solid(gone, cars, ev) {
    for (const f of [1.75, 0, -1.75]) { const R = 1.06; let cx = this.x - Math.sin(this.yaw) * f, cz = this.z - Math.cos(this.yaw) * f;
      const push = (nx, nz, d, what, o) => { this.x += nx * d; this.z += nz * d; cx += nx * d; cz += nz * d; const vn = this.vx * nx + this.vz * nz; if (vn < 0) { const hard = -vn, b = hard > 3 ? 1.38 : 1.04; this.vx -= b * vn * nx; this.vz -= b * vn * nz; const sn = Math.sin(this.yaw), cs = Math.cos(this.yaw); this.r += (nx * cs - nz * sn) * -sgn(f || 1) * Math.min(1.6, hard * .1); if (hard > 1.2) { ev('crash', { v: hard, what, ...o, x: cx - nx * R, z: cz - nz * R }); this.fx += clamp((nx * cs - nz * sn) * -hard * .8, -7, 7); this.fz += clamp((nx * sn + nz * cs) * -hard * .8, -7, 7); if (hard > 6) { this.drift = 0; this.dt = 0; this.boost = 0; } } } };
      for (const w of WALLS) { if (cx < w[0] - R || cx > w[2] + R || cz < w[1] - R || cz > w[3] + R || this.y > w[4] - .2) continue; if (w[5] === 'rail' && this.air && this.y > .8) continue; const px = clamp(cx, w[0], w[2]), pz = clamp(cz, w[1], w[3]); let dx = cx - px, dz = cz - pz, d = Math.hypot(dx, dz); if (d >= R) continue; if (d < .001) { const e = [cx - w[0], w[2] - cx, cz - w[1], w[3] - cz], i = e.indexOf(Math.min(...e)); push([-1, 1, 0, 0][i], [0, 0, -1, 1][i], e[i] + R, w[5]); } else push(dx / d, dz / d, R - d, w[5]); }
      if (this.y < 1.3) for (const p of PROPS) { if (gone?.has(p.id)) continue; const dx = cx - p.x, dz = cz - p.z, m = R + p.r, d = Math.hypot(dx, dz); if (d >= m || d < .01) continue; if (p.soft) { if (this.sp < 1) continue; gone?.add(p.id); this.vx *= p.r > 1 ? .9 : .97; this.vz *= p.r > 1 ? .9 : .97; ev('prop', { id: p.id, kind: p.kind, v: this.sp, vx: this.vx, vz: this.vz }); } else push(dx / d, dz / d, m - d, p.kind); }
      if (this.y < 1.2) for (const c of cars) for (const q of [1.1, -1.1]) { const px = c.x - Math.sin(c.yaw) * q, pz = c.z - Math.cos(c.yaw) * q, dx = cx - px, dz = cz - pz, m = R + 1, d = Math.hypot(dx, dz); if (d >= m || d < .01) continue; const nx = dx / d, nz = dz / d, cvx = c.vx || 0, cvz = c.vz || 0, rel = (this.vx - cvx) * nx + (this.vz - cvz) * nz; this.x += nx * (m - d) * .5; this.z += nz * (m - d) * .5; c.x -= nx * (m - d) * .6; c.z -= nz * (m - d) * .6; if (rel < 0) { this.vx -= rel * nx * .5; this.vz -= rel * nz * .5; c.vx = cvx + rel * nx * 1.15; c.vz = cvz + rel * nz * 1.15; c.vr = (Math.random() - .5) * 5; c.out = 5; if (-rel > 2) { ev('crash', { v: -rel * .6, what: 'car', x: px, z: pz }); const sn = Math.sin(this.yaw), cs = Math.cos(this.yaw); this.fz += clamp((nx * sn + nz * cs) * rel * .5, -7, 7); this.fx += clamp((nx * cs - nz * sn) * rel * .5, -7, 7); } } } }
  }
  feel() { return [this.fx, this.fy, this.fz]; }
}
