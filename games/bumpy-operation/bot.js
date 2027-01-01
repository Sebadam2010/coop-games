// Two players made of code. skill 0..1. The driver goes round the outer ring: left corners, two bridges, long smooth streets, the hospital.
import { clamp, turn, BAY } from './town.js'; import { CX, BZ, FACE, HOOK, TRU, LOB, BALL } from './back.js';
const WAY = [[95, 82], [91, -82], [-95, -82], [-91, 82]];
export class Bot {
  constructor(G, { skill = .7, careful = 0 } = {}) { Object.assign(this, { G, skill, careful, w: null, t: 0, seenRun: 0 }); }
  step() { const G = this.G; this.t += 1 / 60; if (G.S.ph !== 'go') return; if (G.seat === 0) this.drive(); else this.operate(); }
  drive() {
    const G = this.G, v = G.van, i = G.in, b = G.back; if (this.w === null || this.seenRun !== G.S.run) { this.seenRun = G.S.run; let m = 1e9; WAY.forEach((p, k) => { const dx = p[0] - v.x, dz = p[1] - v.z, d = Math.hypot(dx, dz), a = Math.abs(turn(Math.atan2(-dx, -dz) - v.yaw)); if (d + a * 60 < m) { m = d + a * 60; this.w = k; } }); }
    Object.assign(i, { gas: 0, brake: 0, hb: 0, left: 0, right: 0 }); if (v.wet) return; let [tx, tz] = WAY[this.w]; const nw = WAY[(this.w + 1) % 4]; let d = Math.hypot(tx - v.x, tz - v.z), home = b.shut && this.w === 2; let want = this.careful ? 8.5 : 17;
    if (home) { if (v.x > BAY.x + 13) { tx = BAY.x + 9; tz = -82; d = 50; want = v.x > BAY.x + 30 ? 14 : 7; } else { tx = BAY.x; tz = BAY.z - .5; want = Math.hypot(tx - v.x, tz - v.z) < 3.5 ? 0 : 5; } if (v.x < BAY.x - 9) home = false; }
    const needs = b.need(), corner = !home && d < 17 + v.sp * .25; if (needs.includes(TRU) && !this.careful) want = 13.5; if (!this.careful && !needs.includes(TRU) && needs.includes(LOB)) want = 21; if (corner) want = this.careful ? 5 : 13; const dist0 = this.careful ? 8 : 12.5; if (!home && d < dist0) { this.w = (this.w + 1) % 4; this.turning = 1; } [tx, tz] = home ? [tx, tz] : WAY[this.w];
    // stay on the left lane line between the corners
    let aim = Math.atan2(-(tx - v.x), -(tz - v.z)); const e = turn(aim - v.yaw); if (this.turning && Math.abs(e) < .25) this.turning = 0; if (this.turning && !this.careful && v.sp > 8) { i.hb = Math.abs(e) > .45 ? 1 : 0; i.gas = 1; }
    const s = e > .06 ? 1 : e < -.06 ? -1 : 0; if (s > 0) i.left = 1; if (s < 0) i.right = 1; if (Math.abs(e) < .2 && Math.sin(this.t * 40) > Math.abs(e) * 8) { i.left = i.right = 0; } if (v.sp < want) i.gas = 1; else if (v.sp > want + 2.5) i.brake = 1; if (home && want === 0) { i.gas = 0; i.brake = v.sp > .8 ? 1 : 0; }
    if (v.sp < .8 && !(home && want === 0)) { this.still = (this.still || 0) + 1; if (this.still > 100) { i.gas = 0; i.brake = 1; i.left = i.right = 0; if (this.still > 190) { this.still = 0; if (Math.random() < .5) { G.reset_van(); this.w = null; } } } } else if (v.u > 1) this.still = 0; else if (v.u < -1 && this.still) { this.still++; i.gas = 0; i.brake = 1; i.left = e < 0 ? 1 : 0; i.right = e > 0 ? 1 : 0; if (this.still > 190) this.still = 0; }
    if (b.T[LOB].st === 'cab') { const q = Math.sin(this.t * 14) > 0; i.left = q ? 1 : 0; i.right = q ? 0 : 1; }
  }
  // the hand goes there like a hand: not at once, not exactly
  go(x, z, sp = 1.5) { const b = this.G.back, h = b.h, dx = x - h.x, dz = z - h.z, l = Math.hypot(dx, dz), m = Math.min(l, sp * (.6 + this.skill * .6) / 60); if (l > .001) this.G.mouse(-dz / l * m / .00125, dx / l * m / .00125); return l < .035; }
  operate() {
    const G = this.G, b = G.back, h = b.h, T = b.T, rest = () => this.wait = .12 + (1 - this.skill) * .5; this.wait = Math.max(0, (this.wait || 0) - 1 / 60); if (h.hurt) { G.btn(false); rest(); return; }
    if (h.hold === 'mask') { this.go(FACE[0], FACE[2], 2.2); return; } if ((b.warn > 0 || b.fit > 0) && h.hold === null && !b.shut) { if (this.go(HOOK[0], HOOK[2], 2.5)) { h.down ? 0 : G.btn(true); if (h.go === null && h.hold === null) G.btn(false); } return; }
    if (typeof h.hold === 'number' && T[h.hold].st === 'held') { if (T[h.hold].hid) { this.go(CX + .2, BZ - .1); return; } if (!this.fling) { if (this.go(.05, .45)) this.fling = 1; } else { this.go(-.6, .45, 4.5); if (h.v[0] < -1.5 || ++this.fling > 50) { this.fling = 0; G.btn(false); rest(); } } return; } this.fling = 0;
    const grab = (t) => { this.go(t.p[0], t.p[2], 2); const d = Math.hypot(h.p[0] - t.p[0], h.p[2] - t.p[2]); if (d < .075 && !this.wait) { h.down ? G.btn(false) : G.btn(true); this.wait = .3; } else if (h.down && !h.go) G.btn(false); };
    const zip = (o) => { const z = b.zipZ(); if (h.hold === 'zip') { this.go(CX, o ? BZ - .36 : BZ + .36, 1); return; } if (this.go(CX, z)) { if (!this.wait) { h.down ? G.btn(false) : G.btn(true); rest(); } } }; if (b.shut && !['free', 'walk'].includes(T[LOB].st)) { G.btn(false); this.go(.2, .1); return; } if (!b.was) return zip(1); if (b.shut) return grab(T[LOB]); const need = b.need(); if (!need.length) { if (T[LOB].st !== 'cab') return zip(0); return; }
    if (h.hold === TRU) { const g = b.tp3(), L = b.limit() * (.55 + this.skill * .3); if (b.shake > 4) { G.btn(false); return; } this.go(g[0] - L * .5, g[2] - L * .8, 1.2); return; } if (h.hold !== null) { G.btn(false); return; }
    const lob = T[LOB]; if (['free', 'walk'].includes(lob.st) && lob.p[1] > .85) return grab(lob); const ball = T[BALL]; if (need.includes(BALL) && ball.p[0] > CX + .02 && ball.p[1] > .85) return grab(ball); if (need.includes(TRU) && b.shake < 2.6 && T[TRU].st === 'stuck') { const g = b.tp3(); if (this.go(g[0], g[2])) { if (!this.wait) { h.down ? G.btn(false) : G.btn(true); this.wait = .25; } } return; } if (h.down && !h.go) G.btn(false); this.go(need.includes(LOB) ? CX + .02 : CX + .05, need.includes(LOB) ? BZ - .14 : BZ);
  }
}
