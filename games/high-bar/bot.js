// HIGH BAR: players made of numbers. clumsy | average | skilled. They see the swing late, press at the wrong moment and learn from "too early", "too late".
import { LEVELS } from './swing.js';
const SK = { clumsy: { lag: .17, sd: .1, miss: .15, learn: .5, flip: 0, seen: .1 }, average: { lag: .1, sd: .055, miss: .04, learn: .6, flip: .25, seen: .055 }, skilled: { lag: .05, sd: .018, miss: 0, learn: .8, flip: 1, seen: .02 } };
export class Bot {
  constructor(body, kind = 'average', rnd = Math.random) { this.b = body; this.k = SK[kind]; this.kind = kind; this.r = rnd; this.dir = 1; this.sw = 0; this.kick = 0; this.ang = .75; this.min = kind === 'clumsy' ? 2.6 : 3; this.go = -1; this.glow = false; this.want = null; this.regrab = 0; this.taps = 0; this.need = 0; this.hold = 0; this.wait = 0; this.plan = 0; }
  n() { return (this.r() + this.r() + this.r() + this.r() - 2) * 1.73; }
  // glow: s until the right moment (null: none in sight)
  step(glow = null) {
    const b = this.b, k = this.k, dt = 1 / 60, I = b.in;
    if (b.down) { this.go = -1; this.hold = 0; I.kick = 0; I.tuck = false; return; }
    if (b.on >= 0) {
      this.hold += dt; I.tuck = false; I.grip = true; const d = b.w > 0 ? 1 : -1; if (d !== this.dir) { this.dir = d; this.sw = Math.max(0, k.lag + this.n() * k.sd); this.lazy = this.r() < k.miss; } if ((this.sw -= dt) <= 0 && !this.lazy) this.kick = this.dir; if (this.hold < .1) this.kick = 0; const a0 = Math.atan2(Math.sin(b.th), Math.cos(b.th)); if (b.w < 0 && (a0 < -1.8 || a0 > 1.8)) this.stop = true; if (b.w > 0) this.stop = false; I.kick = this.stop ? 1 : this.kick || 1;
      if (this.go < 0) {
        if (this.kind === 'skilled') { if (b.w > 0 && this.hold > .25 && ++this.nn % 2) { const big = this.trick ? this.trick : 0; if (big && this.hold < 7) { const c = b.copy(), e = c.air, n = c.fly(1.8, b.on, big); if (n > b.on && Math.abs(c.som) >= 1) { this.go = 0; this.tk = big; } } else if (b.would() === b.on + 1) { this.go = 0; this.tk = 0; } } this.nn |= 0; }
        else if (glow !== null) { if (glow < .3) { this.go = Math.max(0, glow + .03 + this.n() * k.seen * 1.2); this.tk = 0; } }
        else { const v = Math.hypot(b.vx, b.vy), th = Math.atan2(Math.sin(b.th), Math.cos(b.th)), low = Math.abs(th) < .3; if (low && b.w > 0) this.fast = v; if (this.fast > this.min && b.w > .3 && th > this.ang - b.w * .1 && th < this.ang + .5 && this.hold > .3) { this.go = Math.max(0, .1 + this.n() * k.seen); this.tk = this.r() < k.flip && this.fast > 4.6 ? .3 : 0; this.fast = 0; } }
      } else if ((this.go -= dt) <= 0) { I.grip = false; I.kick = 0; this.go = -1; this.kick = 0; this.regrab = .13 + .1 * this.r() + (this.kind === 'clumsy' ? .1 : 0); this.fl = 0; }
    } else { this.fl += dt; this.hold = 0; if (b.L.grab ? this.close() : this.fl > this.regrab) I.grip = true; I.tuck = this.tk > 0 && this.fl < this.tk + (this.kind === 'skilled' ? 0 : this.n() * k.sd * .5) && this.fl > .02; this.dir = 1; this.sw = 0; }
  }
  close() { const b = this.b, a = b.air; if (!a || a.goal < 0) return false; const g = b.bars[a.goal], [x, y] = b.hand(), lead = this.kind === 'skilled' ? .08 : .13 + this.n() * this.k.sd * .6, d = Math.hypot(g.bx - x - b.vx * lead, g.by - y - b.vy * lead); return d < b.L.reach || b.in.grip; }
  hear(e) { if (e.k === 'fall') { if (e.why === 'early') this.ang += .13 * this.k.learn; if (e.why === 'late') this.ang -= .13 * this.k.learn; if (e.why === 'slow') this.min = Math.min(5.4, this.min + .5 * this.k.learn); this.ang = Math.max(.3, Math.min(1.4, this.ang)); } }
}
export const rng = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// how long until letting go is right, if he goes on like this? looks .45 s ahead, a little each frame; null: not in this swing
export class Glow {
  constructor(body) { this.b = body; this.c = null; this.t = 0; this.at = null; this.clock = 0; }
  step() { const b = this.b; this.clock += 1 / 60; if (b.on < 0) { this.c = this.at = null; return null; }
    if (!this.c || this.on !== b.on) { this.on = b.on; this.c = b.copy(); this.t = this.clock; this.a = null; this.z = 0; }
    const c = this.c; for (let i = 0; i < 3; i++) c.step(); const ahead = (this.z += .05); const w = c.w > 0 && c.would(); if (w === b.on + 1) { this.a ??= this.t + ahead; this.e = this.t + ahead; } if (ahead > .5 || w !== b.on + 1 && this.a !== null) { this.at = this.a === null ? null : [this.a, this.e]; this.c = null; }
    if (!this.at) return null; const s = this.at[0] - this.clock, e = this.at[1] - this.clock; if (e < -.05) { this.at = null; return null; } return (s + e) / 2; }
}
