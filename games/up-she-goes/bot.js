// Plays one man through his mouse only (a point to move to and the button). For the tests; both bots read the same picture and so agree on a plan.
import { chord, JOBS, ITEMS, CHIM, SPIRE, SEA, TABLE, POOL, FISH, R, G, dur, clamp, cap, ground, throwOf } from './rules.js';
const N = () => { let a = 0; for (let i = 0; i < 6; i++) a += Math.random(); return (a - 3) / .7; };
export class Bot {
  constructor(me, skill = .6) { this.me = me; this.k = skill; this.x = me ? 4 : -4; this.y = 4; this.fn = 0; this.err = 0; this.wob = 0; this.wt = 0; this.want = null; this.hold = false; this.t = 0; }
  // returns { x, y, hold }: where the hand is now
  think(s, dt) {
    this.t += dt; const me = this.me, side = me ? 1 : -1, J = JOBS[s.job], bad = 1 - this.k; if ((this.wt -= dt) < 0) { this.wt = .5 + Math.random() * .8; this.wob = N() * bad * 1.1; }
    const c = chord(s), g = G(s), fl = s.o.filter((o) => !o.s && !o.gone && !o.over && !o.out), inn = s.o.filter((o) => o.s && o.k !== 'cake'), cap0 = cap(s, c.mid) - 3.2; let w = J.id === 'moon' ? 4.4 : 3.5, mx = J.scroll ? c.mid : J.mid, y = 4.3 + (J.id === 'harbour' ? Math.max(0, ground(s, c.mid - 4), ground(s, c.mid), ground(s, c.mid + 4)) : 0), tilt = 0, hold = false, tx, ty, fast = 24 + this.k * 14;
    const goal = this.aim(s, c, inn); if (goal) tilt = goal;
    // the next thing to come down
    let low = null, lt = 9; for (const o of fl) { if (o.h && o.y > 9) continue; const h = o.y - R(o) - y, t = (o.vy + Math.sqrt(Math.max(0, o.vy * o.vy + 2 * g * (o.gk || 1) * Math.max(0, h)))) / (g * (o.gk || 1)); if (t < lt) { lt = t; low = o; } }
    if (inn.length) { mx = c.mid; } else if (low) { const same = fl.filter((o) => Math.abs(o.y - low.y) < 4 && Math.abs(o.x - low.x) < 9); mx = (lt < 1 || same.length < 2 ? low.x + low.vx * lt * .8 : same.reduce((a, o) => a + o.x, 0) / same.length); if (low.b) w = 3; }
    const heavy = s.cr ? s.cr.m : low ? ITEMS[low.k].m : 1; if (heavy > 7) { w += .6; y += 1.5; }
    if (s.cr) { const cr = s.cr; if (this.fn !== cr.n) { this.fn = cr.n; this.err = N() * (.025 + bad * .17); this.skip = Math.random() < bad * .28; } const left = cr.D / 2 - cr.t; if (!this.skip && left + this.err < .05) { w += 3.4; y += .5; fast = 60; } }
    else if (s.last && s.last.t < .12 && !this.skip) { w += 3.4; fast = 60; }
    y = Math.min(y, cap0 + 3); tx = clamp(mx, J.x0 + w, J.x1 - w) + side * w + this.wob * .7; ty = y + side * tilt + this.wob * .5;
    if (J.id === 'wedding') { const cake = s.o.find((o) => o.k === 'cake'), tier = fl.find((o) => o.k === 'tier' && (!o.gold || this.k > .5)); let m2 = c.mid; const j = s.j; if (tier && Math.abs(tier.x - c.mid) < 16) m2 += clamp(tier.x - c.mid, -3, 3); else if (cake && (j.di >= 3) && !fl.length) m2 += j.wait > 0 ? 0 : clamp(TABLE.x - c.mid, -1.5, 1.5 + this.k); let lean = cake ? cake.a * 5 + cake.w * 3.2 + j.wind * .35 : 0; lean = clamp(lean + this.wob * .25, -2.4, 2.4); w = 4.2; tx = m2 + side * w; ty = 4.8 + side * lean; if (j.near && Math.abs(c.mid - TABLE.x) < 2.6) ty = 2.6 + side * lean; fast = 14; }
    // IN: twins in the air
    const pair = this.pair(s, fl); if (pair && !s.cr) { const [a, b] = pair, mine = (a.x <= b.x) === (me === (c.L ? 1 : 0)) ? a : b, other = mine === a ? b : a, meAt = s.men[me], high = Math.min(a.y, b.y) > (J.id === 'harbour' ? y + 4.5 : 8.6), T = (mine.vy + Math.sqrt(Math.max(0, mine.vy ** 2 + 2 * g * Math.max(0, mine.y - 4)))) / g; if (s.men[me].g === mine.i) { hold = true; tx = other.x + (other.x - mine.x) * .6; ty = other.y; fast = 34; } else if (high && T > .75 && this.k > .1) { tx = mine.x + Math.sign(mine.x - other.x) * (R(mine) + .4); ty = mine.y + mine.vy * .1; fast = 40; hold = Math.hypot(tx - meAt.x, ty - meAt.y) < 1.4; } if (hold && (T < .45 || Math.max(a.y, b.y) < 5)) hold = false; }
    const kk = fl.find((o) => o.kick === 2); if (kk && !pair && (me === (kk.x > c.mid ? (c.L ? 0 : 1) : (c.L ? 1 : 0))) && this.k > .45) { tx = kk.x + side * R(kk); ty = kk.y; hold = Math.hypot(tx - s.men[me].x, ty - s.men[me].y) < 1.6; fast = 38; }
    if (this.k > .55 && !s.cr && low && lt > 1.5 && !pair) { if (J.id === 'farm' && s.j.cock && me === (c.L ? 0 : 1) && c.mid > -3) { tx = 5; ty = SPIRE.h + 1; } if (J.id === 'moon' && s.j.star && Math.abs(s.j.star.x - s.men[me].x) < 7) { tx = s.j.star.x; ty = s.j.star.y; hold = true; } }
    const dx = tx - this.x, dy = ty - this.y, d = Math.hypot(dx, dy), st = Math.min(d, fast * dt, d * Math.min(1, dt * (fast > 50 ? 30 : 14))); if (d > .01) { this.x += dx / d * st; this.y += dy / d * st; } this.hold = hold; return this;
  }
  pair(s, fl) { const by = {}; let best = null; for (const o of fl) { if (!ITEMS[o.k].up) continue; const p = by[o.k]; if (p && Math.abs(p.x - o.x) < 16 && Math.abs(p.y - o.y) < 9) { const c = p.x <= o.x ? [p, o] : [o, p]; if (!best || ITEMS[o.k].m > ITEMS[best[0].k].m) best = c; } else by[o.k] = o; } return best; }
  aim(s, c, inn) { // how much higher this side's man should be than the middle; + means the RIGHT man goes up, which throws left
    const J = JOBS[s.job]; if (!s.cr || !inn.length) return 0; const V = s.cr.V, o = inn[0], to = (X) => { let best = 0, bd = 1e9; for (let t = -2.6; t <= 2.6; t += .2) { const sl = t * 2 / 7.4, r = throwOf(s, V, s.cr.m, [.7, .7], false, sl); const e = X(r, o.x); if (e < bd) { bd = e; best = t; } } return bd < 900 ? best : 0; }, at = (r, x0, X) => { const t = (X - x0) / (r.vx || 1e-6); return t > 0 && t < 9 ? { t, y: c.my + R(o) + r.v * t - G(s) * t * t / 2, vy: r.v - G(s) * t } : null; };
    if (J.id === 'street' && s.les < 0) { const t = Math.max(...inn.map((q) => ITEMS[q.k].m)); if (inn.length > 1 || (t < 8 && this.k > .35) || (t < 5) || V < 11 && t < 13 && 0) return 0; return to((r, x) => { const p = at(r, x, CHIM.x - R(o) * .5); return p && p.y > 1 && p.y < 5 + 8.5 * s.j.hp / 12 ? Math.abs(p.y - 6) : 1e3; }); }
    if (J.id === 'farm') return to((r, x) => { const p = at(r, x, SPIRE.x), q = at(r, x, SPIRE.x - 4); return p && p.y - R(o) > SPIRE.h + 1 && q && q.y > SPIRE.body + 2 ? p.y : 1e3; });
    if (J.id === 'harbour') return Math.abs(c.mid - s.men.reduce((a, m) => a + m.x / 2, 0)) < 9 ? to((r, x) => { const T = 2 * r.v / G(s); return Math.abs(r.vx * T - (c.mid > 84 ? 16 : 6.5 + this.k * 3)); }) : 0;
    if (J.id === 'hotel') { const d = c.mid + (o.x - c.mid) * .5 > 0 ? 1 : -1; return to((r, x) => { const T = 2 * r.v / G(s), X = x + r.vx * T; return Math.abs(X - d * 14); }); }
    return 0; }
}
