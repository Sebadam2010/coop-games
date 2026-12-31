// The "keep looking at it" floor, played on the PC of the one in the lift. No pictures here: sim-watch.mjs tests it in node.
// The doors are stuck. He pulls them shut (loud), or lets go and hears where it is: left, right or behind him.
// Only a camera shows it, and it comes closer only while the right camera is not on it. Now and then the cameras fail and it is somewhere else.
export const PULL = 28, DARK = 5, SWITCH = 2.5, LIMIT = { relaxed: 6, normal: 4.4, nasty: 3.4 }, LOUD = 1.6;
export class Watch { constructor(plan, mode, { ev, done, rnd = Math.random }) { Object.assign(this, { plan, ev, done, rnd, limit: LIMIT[mode] || LIMIT.normal, v: [], t: 0, ph: 'arrive', gap: 0, pulled: 0, near: 0, p: Math.floor(rnd() * 3), fail: DARK + 1.5, calm: 0, wait: 0, tick: 0, cam: 0, camT: 0, jumps: 0, speed: 1, dark: 0, flick: 0, endT: 0, over: false }); this.newWait(); ev('arrive'); }
  newWait() { this.wait = 3.6 + this.rnd() * 2.2; }
  jump() {} outside() { return []; }
  // which camera the guard has chosen; after a change its picture needs a moment
  setCam(c, free) { if (c === this.cam) return; this.cam = c; this.camT = free ? 0 : SWITCH; } // free: put right after a refresh
  get seen() { return this.fail <= 0 && this.camT <= 0 && this.cam === this.p; }
  snap() { return { d: [], s: [], rev: [], gap: +this.gap.toFixed(3), back: 0, turn: this.turned ? 1 : 0, dark: this.dark > 0 ? 1 : 0, w: { p: this.p, near: +Math.min(1, this.near / this.limit).toFixed(3), fail: this.fail > 0 ? 1 : 0, sw: this.camT > 0 ? 1 : 0, cam: this.cam, pull: this.pulling ? 1 : 0, j: this.jumps, end: this.ph === 'got' ? 1 : 0 } }; }
  step(dt0, inp) { for (let left = dt0 * this.speed; left > 1e-6 && !this.over; left -= .02) this.one(Math.min(left, .02), inp); }
  one(dt, inp) { const E = this.ev; this.t += dt; this.turned = !!inp.turn; this.flick = Math.max(0, this.flick - dt); this.dark = Math.max(0, this.dark - dt);
    if (this.ph === 'arrive') { if (this.t > 1.9 && !this.op) { this.op = true; E('open'); } if (this.op) this.gap = Math.min(1, this.gap + dt / 2.4); if (this.gap >= 1) { this.ph = 'watch'; E('stuck'); } return; }
    if (this.ph !== 'watch') { this.endT += dt; if (this.endT > (this.ph === 'got' ? 4.2 : 3.4)) { this.over = true; this.done({ in: [], back: this.ph === 'got' }); } return; }
    const was = this.pulling; this.pulling = !!inp.shut; if (this.pulling !== was) E(this.pulling ? 'pull' : 'let'); if (this.pulling) { this.pulled += dt; this.gap = Math.max(0, 1 - this.pulled / PULL); this.tick = .35; }
    else if ((this.tick -= dt) < 0) { this.tick = 1.5 + this.rnd() * .5; E('hear', this.p, null, this.near / this.limit); }
    // a change of camera while they all fail costs nothing: that is the time to talk
    if (this.fail > 0) { this.camT = 0; this.fail -= dt; } else if (this.camT > 0) this.camT -= dt;
    if (this.seen) { this.calm += dt; if (this.calm > this.wait) { this.calm = 0; this.newWait(); this.jumps++; this.fail = DARK; this.flick = .4; this.p = (this.p + 1 + Math.floor(this.rnd() * 2)) % 3; this.tick = .7; E('gone'); } }
    else if (this.fail <= 0) { this.near += dt * (this.pulling ? LOUD : 1); if (this.near >= this.limit) { this.ph = 'got'; this.dark = 4; this.pulling = false; return E('touch'); } }
    if (this.gap <= 0) { this.ph = 'shut'; this.pulling = false; E('let'); E('shut'); E('slam'); } } }
