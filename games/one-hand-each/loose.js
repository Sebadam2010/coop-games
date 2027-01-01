// Loose things in the cabin: balls and rollers that live in the car's own axes and only FEEL the car (made-up inertia), never free bodies in a moving car. Pure.
import { BOXES, GLASS, FLOOR, UNDER, PEDAL } from './cabin.js';
export const KIND = { can: { r: .034, bounce: .35, roll: .35, name: 'CAN' }, wheel: { r: .07, bounce: .25, roll: 4, name: 'WHEEL' }, stick: { r: .03, bounce: .3, roll: 1.6, name: 'GEAR STICK' } };
const rnd = (a, b) => a + Math.random() * (b - a);
export class Thing {
  constructor(id, kind, p) { Object.assign(this, { id, kind, p: [...p], v: [0, 0, 0], a: rnd(-3, 3), ta: 0, spin: 0, roll: 0, by: -1, own: 0, n: 0, rest: 0, out: false, wedged: false, air: 0, hits: [] }); this.k = KIND[kind]; }
  // f = what it feels (car.feel()), jolt = a knock from below, heads = [{p, r, id}]
  step(dt, f, jolt, heads = []) {
    this.hits.length = 0; const { p, v, k } = this, r = k.r; if (this.out) { this.air += dt; v[1] -= 9.8 * dt; for (let i = 0; i < 3; i++) p[i] += v[i] * dt; return; } if (this.by >= 0 || this.wedged) return;
    const was = p[1] <= FLOOR + r + .012; for (let i = 0; i < 3; i++) v[i] += f[i] * (was && i !== 1 ? .8 : 1) * dt; if (was && Math.abs(jolt) > .25) { v[1] += Math.min(2.4, Math.abs(jolt) * .9); v[0] += rnd(-.3, .3); }
    if (was && p[2] < -.5) v[0] += (PEDAL.brake[0] - p[0]) * 2.6 * dt; // the old floor has a dip at the pedals
    const sp = Math.hypot(...v), n = Math.min(6, 1 + (sp * dt / (r * .7) | 0)), h = dt / n; let ground = false;
    for (let s = 0; s < n; s++) { for (let i = 0; i < 3; i++) p[i] += v[i] * h; for (const b of BOXES) if (this.box(b) === 1) ground = true;
      const g = (p[1] - GLASS.y) * GLASS.ny + (p[2] - GLASS.z) * GLASS.nz - r; if (g < 0 && p[1] > .95 && p[1] < 1.5) this.push([0, GLASS.ny, GLASS.nz], -g, 'glass');
      for (const q of heads) { const d = [p[0] - q.p[0], p[1] - q.p[1], p[2] - q.p[2]], l = Math.hypot(...d); if (l < q.r + r && l > .001) this.push(d.map((x) => x / l), q.r + r - l, q.id); } }
    if (ground) { const q = Math.exp(-k.roll * h * n); v[0] *= q; v[2] *= q; } const fl = Math.hypot(v[0], v[2]); this.roll += fl * dt / r; if (fl > .12) { let a = Math.atan2(v[0], v[2]) - this.a; a = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(a) > Math.PI / 2) a -= Math.sign(a) * Math.PI; this.a += a * Math.min(1, dt * 7); }
    this.rest = sp < .06 ? this.rest + dt : 0; if (Math.abs(p[0]) > .86 || p[2] < -1.1) this.out = true; if (![...p, ...v].every(Number.isFinite)) { p.splice(0, 3, 0, .5, -.5); v.fill(0); }
  }
  box(b) { const { p, k } = this, r = k.r, c = [0, 1, 2].map((i) => Math.max(b[i], Math.min(b[i + 3], p[i]))), d = [p[0] - c[0], p[1] - c[1], p[2] - c[2]], l = Math.hypot(...d); if (l >= r) return 0;
    if (l > 1e-6) { const n = d.map((x) => x / l); this.push(n, r - l, 'box'); return n[1] > .7 ? 1 : 2; } let best = 9, ax = 1, s = 1; for (let i = 0; i < 3; i++) { const lo = p[i] - b[i], hi = b[i + 3] - p[i]; if (lo < best) { best = lo; ax = i; s = -1; } if (hi < best) { best = hi; ax = i; s = 1; } } const n = [0, 0, 0]; n[ax] = s; this.push(n, best + r, 'box'); return ax === 1 && s > 0 ? 1 : 2; }
  push(n, d, what) { const { p, v, k } = this; for (let i = 0; i < 3; i++) p[i] += n[i] * d; const vn = v[0] * n[0] + v[1] * n[1] + v[2] * n[2]; if (vn < 0) { const b = vn < -.35 ? k.bounce : 0; for (let i = 0; i < 3; i++) v[i] -= (1 + b) * vn * n[i]; if (vn < -.45) this.hits.push({ what, v: -vn }); } }
  under() { return !this.out && this.by < 0 && UNDER(this.p); }
  pack() { const q = (x) => Math.round(x * 1000) / 1000; return [this.id, this.n, ...this.p.map(q), ...this.v.map(q), q(this.a), this.out ? 1 : 0, this.wedged ? 1 : 0]; }
}
