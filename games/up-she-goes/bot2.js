// A stand-in player. He moves a mouse the way a hand does: late, in curves, too far and then back. He knows nothing the screen does not show.
import { JOBS, TASKS, LINE, CART, comes, clamp, lerp } from './rules2.js';
export class Bot {
  constructor(me, skill = .8, seed = 7, quick = 0) { /* quick: flicks as fast and as far as a real wrist */ this.me = me; this.k = skill; this.q = seed * 7919 + me * 104729 + 1; this.x = null; this.up = null; this.lift = 2.2; this.tilt = quick ? 1 : 1.6; this.quick = quick; if (quick) this.lift = 3; this.seen = 0; this.d = 0; this.wob = 0; this.sway = 0; }
  r() { this.q = (this.q * 16807) % 2147483647; return this.q / 2147483647; } n() { return (this.r() + this.r() + this.r() - 1.5) * 1.15; }
  think(s, sh, dt) { // s: rules, sh: the sheet as he sees it (duo.view). -> { x, y }: where his mouse is now, in metres
    const me = this.me, m = sh.hands[me], h = sh.hands[1 - me], J = JOBS[s.job]; if (this.x === null) { this.x = m.x; this.y = m.y; } if (s.ph !== 'play') return this; const left = m.x < h.x || m.x === h.x && !me, dir = left ? -1 : 1, T = s.job === 'yard' ? TASKS[s.j.task].id : ''; this.t = (this.t || 0) + dt;
    const n = s.o.find((q) => !q.in && !q.gone && !q.down), o = n && sh.things.find((q) => q.id === n.i), far = T === 'cart' || T === 'load', c = clamp((sh.hands[0].x + sh.hands[1].x) / 2, J.x0 + 4, far ? J.x1 - 3.6 : J.x1 - 4), sp = 3.5; let gx = (far ? J.x1 - 4 : J.mid) + dir * sp, gy = 4.2;
    if (o) { const p = comes(s, o, 3.6); if (o.on) { gx = o.x * .6 + c * .4 + dir * sp; } else if (p && !(far && p.x > CART.x0 - 2)) { gx = p.x + dir * sp; if (p.t > .9 && !n.fresh) gx = lerp(gx, (far ? J.x1 - 4 : J.mid) + dir * sp, .15); } }
    // learn from the last throw
    if (o && this.oi !== o.id) { this.oi = o.id; this.was = 0; } if (o) { const w = o.on; if (!w && this.was && !n.fresh) this.flew = 1; this.was = w; if (far && this.flew && !o.on && o.vy < 0 && o.y < CART.h + 2) { this.flew = 0; const e = CART.x0 + 4.2 - o.x; if (o.x > 6) this.lift = clamp(this.lift + e * .09, 1, 5); else if (e > 0) this.lift = clamp(this.lift + .25, 1, 5); } }
    if (far && o && (o.on || !n.fresh)) gy += -dir * this.tilt * (left ? 1 : 1); gx = clamp(gx, J.x0, J.x1); gy = Math.max(1.6, gy);
    // the flick: when the thing in the sheet stops sinking; each has his own delay, and it goes too far and comes back
    const L = T === 'bounce' ? 1.5 : T === 'high' ? 2.6 : this.lift; if (o && o.on && !this.up && o.vy > -2.5 && this.armed) { this.armed = 0; this.up = { t: -.02 - this.r() * .09 * (2 - this.k) - (this.r() < .12 * (1 - this.k) ? .15 : 0), y: this.y, L: L * (1 + this.n() * .16 * (1.6 - this.k)), d: (this.quick ? .07 : .13) + this.r() * .05, sx: this.n() * .7 }; } if (!o || !o.on) { this.armed = 1; this.lay = 0; } else if ((this.lay = (this.lay || 0) + dt) > 1.6) { this.armed = 1; this.lay = 0; }
    this.sway += (this.n() * 14 - this.sway * 3) * dt; if (this.up) { const u = this.up; u.t += dt; const a = clamp(u.t / u.d, 0, 1), e = a * a * (3 - 2 * a), b = clamp((u.t - u.d) / .1, 0, 1), over = Math.sin(b * Math.PI) * .12; this.y = u.y + u.L * (e + over); this.x += u.sx * dt / u.d * (a > 0 && a < 1 ? 1 : 0); if (u.t > u.d + .22) this.up = null; }
    else { const v = 13 + 10 * this.k, dx = gx + this.sway * .15 - this.x, dy = gy + this.sway * .1 - this.y, d = Math.hypot(dx, dy), k = Math.min(1, (d > 2 ? v : v * .4 + d * 4) * dt / (d || 1)); this.x += dx * k; this.y += dy * k; } return this;
  }
}
