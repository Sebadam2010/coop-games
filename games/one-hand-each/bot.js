// Two players made of code. They use the same mouse, buttons and keys as people: look at a thing, press, pull. sloppy 0..1: forgets the clutch, yanks the wheel.
import { at, bend, GATE, BOX, clamp, turn } from './road.js'; import { LOCK, BASE, MAXRPM, TOP, roadAngle } from './car.js'; import { WHEEL, STICK, KEY, rim, lever, knob } from './cabin.js'; import { slot } from './play.js';
export const wantSpeed = (G) => { const c = G.car; if (!G.W.on) return 0; let v = 15.5; for (let a = 0; a < 30; a += 2) { const b = Math.abs(bend(c.s + a)); if (b > .004) v = Math.min(v, Math.sqrt((3.6 / b) + a * 5)); } const stop = G.S.gate && c.s < GATE ? 288.3 : 546; const d = stop - c.s; return d < 0 ? 0 : Math.min(v, Math.sqrt(Math.max(0, d - .3) * 2 * 2.6)); };
// keeps its mind until the gear is in
export const wantGear = (G) => { const w = think(G), g = G.P.gear, m = (G.mind ??= { g: 0, t: -9 }); if (w !== m.g && (w <= 0 || G.clock - m.t > 2.2)) { m.g = w; m.t = G.clock; } return m.g; };
const think = (G) => { const c = G.car, g = G.P.gear, v = wantSpeed(G); if (G.S.ph !== 'go') return g; if (v < .6 && Math.abs(c.u) < 1.2) return 0; if (c.s > BOX[1] - .5) return 0; if (!c.on && Math.abs(c.u) < 2) return 0; if (g <= 0) return c.u > 7 ? 2 : 1; if (c.rpm > 4200 && g < 4 && c.u < v - .5 && (c.pitch < .05 || g < 2)) return g + 1; if (g > 1 && c.u * MAXRPM / TOP[g] < 1500) return g - 1; return g; };
export class Bot {
  constructor(G, { sloppy = 0, slow = .25, tidy = .55 } = {}) { this.G = G; this.tidy = tidy; this.sloppy = sloppy; this.slow = slow; this.t = 0; this.wait = 0; this.press = 0; this.hitT = 0; this.cl = 0; this.cr = 0; }
  aim(p, tol = .03) { const h = this.G.hand, e = h.eye(), yaw = Math.atan2(p[0] - e[0], e[2] - p[2]), pit = Math.atan2(p[1] - e[1], Math.hypot(p[0] - e[0], p[2] - e[2])), a = yaw - h.yaw, b = pit - h.pitch; this.G.mouse(clamp(a / .0021 * .2, -70, 70), clamp(-b / .0021 * .2, -70, 70)); return Math.abs(a) + Math.abs(b) < tol; }
  free() { if (this.G.hand.hold || this.G.hand.down) this.G.btn(false); this.G.hand.latch = false; this.btn = 0; }
  grab(id, p) { const h = this.G.hand; if (h.hold === id) return true; if (h.hold) { this.free(); return false; } if (h.go) return false; if (this.btn) { this.free(); return false; } if (this.aim(p, .05)) { h.aim(this.G.targets()); this.btn = 1; this.G.btn(true); } return false; }
  poke(id, p) { const h = this.G.hand; this.hitT -= 1 / 60; if (h.hold) { this.free(); return; } if (h.go || this.hitT > 0) return; if (this.aim(p, .04)) { this.G.btn(true); this.G.btn(false); this.hitT = .45; } }
  step() { const G = this.G; if (!G.ready) return; this.t += 1 / 60; if (G.S.ph !== 'go') return this.free(); G.in.peek = 0; G.seat === 0 ? this.left() : this.right(); }
  left() {
    const G = this.G, c = G.car, i = G.in, W = G.W, tw = G.T[1]; if (!W.on) { if (tw.by !== G.him) { if (G.grab, this.grab('t1', tw.p)) this.aim(WHEEL.c); } } else if (G.hand.hold === 't1') this.free(); else if (this.grab('wheel', rim(c.sw + .9))) this.steer();
    const v = wantSpeed(G), w = wantGear(G), g = G.P.gear; this.cl = w !== g || (v < .6 && Math.abs(c.u) < 1.5) ? .12 : this.cl - 1 / 60; i.clutch = this.cl > 0 ? 1 : 0; if (this.sloppy && Math.random() < this.sloppy * .01) this.cr = .7; this.cr -= 1 / 60; if (this.cr > 0) i.clutch = 0;
    const stop = v < .6; i.gas = !stop && g && !i.clutch && c.u < v && G.P.hb < .5 ? 1 : 0; if (g === 1 && G.P.hb >= .5 && !stop) i.clutch = 1; i.brake = c.u > v + .8 || (stop && !c.off) || (!g && c.pitch > .05) || (G.P.hb < .6 && i.clutch && c.pitch > .05 && Math.abs(c.u) < 1) ? 1 : 0; if (!stop && g && i.gas) i.brake = 0; if (G.T[0].wedged && this.t % 1 < .3) i.brake = 0;
  }
  steer() { const G = this.G, c = G.car, p = at(c.s + 4.5 + Math.abs(c.u) * .55, 1.35), l = c.local(p.x, 0, p.z), a = Math.atan2(l[0], -l[2]), d = Math.atan(2 * BASE * Math.sin(a) / Math.hypot(l[0], l[2])); let lo = -LOCK, hi = LOCK; for (let n = 0; n < 16; n++) { const m = (lo + hi) / 2; roadAngle(m) < d ? lo = m : hi = m; } let k = clamp(lo - c.sw, -.09, .09); if (this.sloppy && !(this.yank > 0) && Math.random() < this.sloppy * .006) this.yank = .2; if ((this.yank -= 1 / 60) > 0) k = (this.yank > .1 ? .3 : -.3); if (Math.abs(k) > .004) G.mouse(k / .0056, 0); }
  right() {
    const G = this.G, { P, W, S, car: c, hand: h } = G, t0 = G.T[0], ts = G.T[2], out = [1.3, 1.25, -.1]; G.btnDown = this.btn;
    if (!P.on) { if (this.grab('t2', ts.p)) this.aim([STICK.base[0], STICK.base[1] + .2, STICK.base[2]]); return; } if (h.hold === 't2') return this.free();
    if (h.hold === 't0') { if (this.aim(out, .15)) this.free(); return; }
    if (t0.wedged) return void this.grab('t0', t0.p); if (h.hold === 't1') return this.free();
    if (!c.on && !(c.s > BOX[0] && Math.abs(c.u) < .3)) { if (P.gear && Math.abs(c.u) < 2) return this.gear(0); if (this.grab('key', KEY) && !P.key) this.free(); return; } if (h.hold === 'key') return this.free();
    const end = c.s > BOX[0] + 1 && Math.abs(c.u) < .15, moving = wantSpeed(G) > .6, stand = !moving && Math.abs(c.u) < .2;
    if (stand && P.hb < .8 || moving && P.hb > .05 && P.gear === 1 && c.on) { if (this.grab('hb', lever(P.hb))) { G.mouse(0, stand ? -14 : 14); } return; } if (h.hold === 'hb') return this.free();
    if (end) { if (c.on) this.grab('key', KEY); return; } const b = G.button(); if (S.gate && b && stand) return this.poke('gate', b);
    if (W.on && W.loose > this.tidy && G.bro.hold === 'wheel' && !this.need()) return this.poke('horn', WHEEL.c); if (P.loose > this.tidy && !this.need() && P.gear) return this.poke('collar', STICK.base.map((x, i) => x + (i === 1 ? .1 : 0)));
    this.gear(wantGear(G));
  }
  need() { return wantGear(this.G) !== this.G.P.gear; }
  gear(w) { const G = this.G, P = G.P, h = G.hand; if (w === P.gear) { this.late = 0; this.bad = Math.random() < this.sloppy * .6 ? .9 : 0; if (h.hold === 'stick' && P.gear === 0 && Math.abs(P.gy) > .1) G.mouse(0, -P.gy * 30); return; } this.late = (this.late || 0) + 1 / 60; if (!this.grab('stick', knob(P.gx, P.gy))) return; if (this.late < this.slow) return; if (this.late < this.slow + .3 && this.bad) this.rush = this.bad; if (this.rush > 0) this.rush -= 1 / 60; else if (!G.ped.clutch) return;
    const [x, y] = slot(w); if (P.gear) return G.mouse(0, -Math.sign(P.gy) * 30); if (!w) return; if (Math.abs(P.gx - x) > .25) { if (Math.abs(P.gy) > .25) G.mouse(0, -Math.sign(P.gy) * 14); else G.mouse(clamp((x - P.gx) * 60, -16, 16), 0); } else G.mouse(0, y * 14); }
}
