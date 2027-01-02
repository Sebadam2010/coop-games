// A wet bar of soap in your hands. Pure.
// u = where the soap sits in the palms (right, forward); it slides when the hands are jolted, creeps back to the middle while it is calm.
// Squeezing holds it fast, but pressure builds up: squeeze too long and it shoots out.
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const LEVELS = { easy: { name: 'Easy', slip: .72, sq: 1.9, bet: 12, creep: 2.6, wind: 2.4, crew: 1, auto: 1 }, normal: { name: 'Normal', slip: 1.12, sq: 1.35, bet: 8, creep: 3.4, wind: 1.9, crew: 1, auto: 0 }, hard: { name: 'Hard', slip: 1.32, sq: 1.1, bet: 5, creep: 4, wind: 1.6, crew: 2, auto: 0 }, insane: { name: 'Insane', slip: 1.5, sq: .9, bet: 3, creep: 4.6, wind: 1.5, crew: 2, auto: 0 } };
export const EDGE = .074;
export class Hold {
  constructor(i, m = 1) { this.i = i; this.m = m; this.ux = this.uz = this.vx = this.vz = 0; this.p = 0; this.h = 0; this.age = 0; this.tw = 0; }
  edge(two) { return EDGE * (two ? .8 : 1); }
  size() { return Math.hypot(this.ux, this.uz); }
  jolt(x, z, sq, L) { const k = L.slip * (1.35 - this.m * .35) * (sq ? .22 : 1); this.vx += x * k; this.vz += z * k; }
  // ax, az: how the hands speed up (own right, own forward). Returns null or why it got away: 'slip' | 'pop'
  step(dt, ax, az, sq, two, L) {
    this.age += dt; const c = .24 * L.slip * (1.35 - this.m * .35) * (two ? 1.25 : 1), k = sq ? 190 : 42, d = sq ? 22 : 2.6, cf = sq ? 3 : .55;
    let fx = -c * ax - k * this.ux - d * this.vx, fz = -c * az - k * this.uz - d * this.vz; const v = Math.hypot(this.vx, this.vz), f = Math.hypot(fx, fz);
    if (v < .004 && f < cf && !sq) { this.vx = this.vz = 0; this.ux *= 1 - dt * .9; this.uz *= 1 - dt * .9; } else { const s = Math.min(cf, v / dt) / (v || 1); fx -= this.vx * s; fz -= this.vz * s; this.vx += fx * dt; this.vz += fz * dt; this.ux += this.vx * dt; this.uz += this.vz * dt; }
    const T = L.sq * (.65 + .35 * this.m); this.p = cl(this.p + (sq ? dt / T : -dt * 1.7), 0, 1); this.h = this.p ** 2.2 * .05;
    if (this.p >= 1) return 'pop'; return this.size() > this.edge(two) ? 'slip' : null;
  }
}
