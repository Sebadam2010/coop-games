// One player's head and his one good arm: look, reach, grab, pull, hit, hold, throw. Pure; knows nothing about cars.
// h.to: a point the full hand stretches out to (where the part belongs).
//   h.press(targets) / h.letGo()   the mouse button      h.step(dt, goalOfWhatIsHeld)   h.look(dx, dy)
// A target: { id, kind: 'hold' | 'thing' | 'hit', p: [x,y,z], r: size in metres, far: how far this one may be }
// Events come back from step(): { k: 'take' | 'hit' | 'drop' | 'miss', id, v }. The picture only needs p (hand), grip 0..1, lean, yaw, pitch.
import { EYE, SHOULDER, REST, REACH, dist } from './cabin.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TAP = .2;
export class Hand {
  constructor(seat) { this.sit(seat); }
  sit(seat) { this.seat = seat; this.yaw = 0; this.pitch = -.12; this.p = [...REST[seat]]; this.v = [0, 0, 0]; this.lean = [0, 0, 0]; this.lv = [0, 0, 0]; this.hold = null; this.holdKind = ''; this.go = null; this.down = false; this.held = 0; this.latch = false; this.grip = .25; this.view = null; this.back = 0; this.tg = null; this.mem = []; }
  eye() { const e = EYE[this.seat], l = this.lean; return [e[0] + l[0] * .8, e[1] + l[1] * .85, e[2] + l[2] * .75]; }
  dir() { const c = Math.cos(this.pitch); return [Math.sin(this.yaw) * c, Math.sin(this.pitch), -Math.cos(this.yaw) * c]; }
  shoulder() { const s = SHOULDER[this.seat], l = this.lean; return [s[0] + l[0], s[1] + l[1], s[2] + l[2]]; }
  look(dx, dy, k = .0021) { this.yaw = clamp(this.yaw + dx * k, -2.2, 2.2); this.pitch = clamp(this.pitch - dy * k, -1.35, 1.0); this.view = null; }
  glance(p) { if (!p) { this.view = null; return; } const e = EYE[this.seat]; this.view = typeof p[0] === 'number' && p.length === 2 ? p : [Math.atan2(p[0] - e[0], e[2] - p[2]), Math.atan2(p[1] - e[1], Math.hypot(p[0] - e[0], p[2] - e[2]))]; }
  // what is under the little dot? Near things win, small things get help
  aim(targets) { const e = this.eye(), d = this.dir(); let best = null, bs = 1; for (const t of targets) { const x = [t.p[0] - e[0], t.p[1] - e[1], t.p[2] - e[2]], l = Math.hypot(...x), dot = (x[0] * d[0] + x[1] * d[1] + x[2] * d[2]) / l; if (dot < .5) continue; const a = Math.acos(Math.min(1, dot)) / (Math.atan(t.r / l) + .045 + (t.help || 0)) / (t.first || 1); if (a < bs) { bs = a; best = t; } } if (best) best.near = dist(best.p, SHOULDER[this.seat]) < (best.far || 1.45); return this.tg = best; }
  press(targets) { this.down = true; this.held = 0; this.rel = this.hold !== null; if (this.rel) { this.latch = false; return; } const t = this.aim(targets); this.go = t && t.near ? { id: t.id, kind: t.kind, t: 0 } : { id: null, t: 0 }; }
  letGo() { this.down = false; if (!this.rel && this.held < TAP && (this.hold || this.go?.kind && this.go.kind !== 'hit')) { this.latch = true; } }
  drop() { this.hold = null; this.holdKind = ''; this.latch = false; this.go = null; }
  take(id, kind) { this.hold = id; this.holdKind = kind; this.go = null; }
  speed() { let n = this.mem.length; if (!n) return [0, 0, 0]; const s = [0, 0, 0]; for (const m of this.mem) for (let i = 0; i < 3; i++) s[i] += m[i] / n; return s; }
  // find(id) -> where a target is now (or null); fixed = where the held fixture's grip is; box(p) keeps the hand out of walls
  step(dt, find, fixed = null, box = null) {
    const out = [], e = this.eye(), d = this.dir(); this.held += dt; this.back = Math.max(0, this.back - dt); let goal = null, open = .25, stiff = 15;
    if (this.view) { const k = 1 - Math.exp(-dt * 9), a = this.view[0] - this.yaw, b = this.view[1] - this.pitch; this.yaw += a * k; this.pitch += b * k; if (Math.abs(a) + Math.abs(b) < .01) this.view = null; }
    if (this.hold !== null && !this.down && !this.latch) { const s = this.speed(), v = this.holdKind === 'thing' ? s.map((x, i) => clamp(x * 1.15, -7, 7) + d[i] * 1.5 + (i === 1 ? .5 : 0)) : null; out.push({ k: 'drop', id: this.hold, v }); this.drop(); }
    if (this.hold !== null) { stiff = 34; open = 1; if (fixed) goal = fixed; else if (this.to) { goal = this.to; stiff = 16; } else { goal = [0, 1, 2].map((i) => e[i] + d[i] * .46 - (i === 1 ? .1 : 0)); if (this.hold === 't1') { goal[0] += this.seat ? -.12 : .15; goal[1] += .08; } } }
    else if (this.go) { const g = this.go; g.t += dt; const p = g.id !== null ? find(g.id) : null; if (g.id !== null && !p) this.go = null; else if (p) { goal = p; stiff = 24; open = g.kind === 'hit' ? 1 : 0; if (dist(this.p, p) < (g.kind === 'hit' ? .05 : .04) || g.t > .55 && dist(this.p, p) < .15) { if (g.kind === 'hit') { const v = Math.hypot(...this.v); out.push({ k: 'hit', id: g.id, v }); this.go = null; this.back = .1; this.v = this.v.map((x) => -x * .35); } else if (!this.down && !this.latch) this.go = null; else out.push({ k: 'take', id: g.id, kind: g.kind }); } else if (g.t > 1.1) this.go = null; }
      else if (this.down) { goal = [0, 1, 2].map((i) => e[i] + d[i] * .6 - (i === 1 ? .06 : 0)); stiff = 20; open = 0; if (g.t < .02) out.push({ k: 'miss' }); } else this.go = null; }
    if (!goal) { const r = REST[this.seat], k = this.tg?.near && this.back <= 0 ? .22 : 0; goal = r.map((x, i) => x + this.lean[i] * .6 + (k ? (this.tg.p[i] - x) * k : 0)); }
    if (box && !fixed) goal = box(goal);
    // the body leans as far as the arm is too short
    const s0 = SHOULDER[this.seat], need = [goal[0] - s0[0], goal[1] - s0[1], goal[2] - s0[2]], l = Math.hypot(...need), m = clamp(l - REACH + .03, 0, .95), busy = this.hold !== null || this.go; for (let i = 0; i < 3; i++) { const t = busy ? need[i] / l * m : 0; this.lv[i] += ((t - this.lean[i]) * 150 - this.lv[i] * 22) * dt; this.lean[i] += this.lv[i] * dt; }
    const w = stiff, n = 2, h = dt / n; for (let s = 0; s < n; s++) for (let i = 0; i < 3; i++) { this.v[i] += ((goal[i] - this.p[i]) * w * w - 2 * w * .85 * this.v[i]) * h; this.p[i] += this.v[i] * h; } if (fixed) { const k = Math.min(1, dt * 22); for (let i = 0; i < 3; i++) this.p[i] += (fixed[i] - this.p[i]) * k; }
    const sh = this.shoulder(), a = [0, 1, 2].map((i) => this.p[i] - sh[i]), al = Math.hypot(...a), max = REACH + .03; if (al > max) for (let i = 0; i < 3; i++) this.p[i] = sh[i] + a[i] / al * max;
    this.grip += (open - this.grip) * Math.min(1, dt * 18); this.mem.push([...this.v]); if (this.mem.length > 5) this.mem.shift(); return out;
  }
}
