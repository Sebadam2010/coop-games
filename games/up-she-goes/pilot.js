// One player's own removal man. He answers the mouse at once on his own PC; the other PC is told where he is.
// Also here, because only this PC knows what its player SAW: reading a flick, judging it against the bounce on this screen, and choosing what to grab.
import { chord, cap, maxLen, ITEMS, MODE, JOBS, clamp, has, R, ground } from './rules.js';
export const LABEL = ['PERFECT', 'GOOD', 'OK', 'EARLY', 'LATE'];
export class Pilot {
  constructor(me, x = me ? 4 : -4) { this.me = me; this.t = { x, y: 4 }; this.m = { x, y: 4, vx: 0, vy: 0, tx: x, ty: 4, g: 0, hb: 0 }; this.H = 18; this.hold = false; this.now = 0; this.hist = []; this.fl = null; this.bots = {}; this.used = 0; this.bn = 0; this.bq = 0; this.blastT = 0; this.bl = 0; this.high = 0; this.pend = null; }
  move(dx, dy) { this.t.x += dx; this.t.y += dy; }
  // someone else's word for where the man is: after a refresh, or at the start of a job
  put(x, y) { Object.assign(this.t, { x, y }); Object.assign(this.m, { x, y, vx: 0, vy: 0, tx: x, ty: y, g: 0 }); this.hist = []; }
  blast(dir) { this.blastT = .34; this.bl = dir; }
  update(dt, s) {
    this.now += dt; const me = this.me, m = this.m, t = this.t, J = JOBS[s.job], mate = s.men[1 - me], left = m.x <= mate.x, side = left ? -1 : 1, moon = J.id === 'moon'; let snap = null;
    if (this.blastT > 0) { const k = Math.min(dt, this.blastT); this.blastT -= dt; t.x += this.bl * 13 * k; }
    // walls, the length of the sheet, and the most a loaded sheet can be lifted
    if (J.scroll) { const d = s.j.cam - (this.cam ?? s.j.cam); this.cam = s.j.cam; if (Math.abs(d) < 1.5) t.x += d; } else this.cam = undefined;
    const ml = maxLen(s); if (Math.abs(t.x - mate.x) > ml) t.x = mate.x + Math.sign(t.x - mate.x) * ml; if (J.scroll) t.x = clamp(t.x, s.j.cam - 12.5, s.j.cam + 12.5); t.x = clamp(t.x, J.x0, J.x1); const gy = Math.max(ground(s, t.x), 0); t.y = clamp(t.y, gy + 1.6, moon ? 34 : gy + 30);
    // the flick is read from the hand, not from the man
    this.hist.push([this.now, t.x - (this.cam || 0), t.y]); while (this.hist.length > 2 && this.now - this.hist[0][0] > .055) this.hist.shift(); const h0 = this.hist[0], hd = Math.max(.012, this.now - h0[0]), k = 17 / clamp(this.H, 14, 34), hx = (t.x - (this.cam || 0) - h0[1]) / hd * k, hy = (t.y - h0[2]) / hd * k; let out = hx * side, c = this.blastT > 0 || this.hold ? 0 : Math.max(out, hy * .9, (out + hy) * .74);
    const cr = s.cr; if (cr) { this.bots[cr.n] = this.now + cr.D / 2 - cr.t; if (this.pend && this.now - this.pend.t < .2 && 1) { snap = this.judge(s, cr.n, this.pend); } this.pend = null; }
    if (!this.fl && c > 7.5) this.fl = { t: this.now, p: c, x: t.x, y: t.y, s: this.now, prev: this.pf }; if (this.fl) { const f = this.fl; if (c > f.p) { f.p = c; f.t = this.now; } if (!f.done && (c < f.p * .72 || this.now - f.s > .15)) { f.done = 1; if (!cr && !(s.last && this.now - (this.bots[s.last.n] ?? -9) < .6)) this.pend = f; else { snap = this.judge(s, cr ? cr.n : s.last.n, f); } } if (f.done && c < 4) { this.pf = f; this.fl = null; } }
    // grabbing: the nearest flying thing in reach while the button is down
    m.hb = this.hold ? 1 : 0; let ob = m.g ? s.o.find((o) => o.i === m.g && !o.s && !o.gone && o.k !== 'cake') : null; if (!this.hold || !ob) m.g = 0; if (this.hold && !m.g) { let best = (has(s, 'gloves') ? 3.3 : 2.1), pick = null; for (const o of s.o) { if (o.s || o.gone || o.k === 'cake' || o.age < .15) continue; let d = Math.hypot(o.x - m.x, o.y - m.y) - R(o); if (mate.g === o.i) d += 1.2; if (d < best) { best = d; pick = o; } } if (pick) { m.g = pick.i; ob = pick; this.gs = Math.sign(m.x - pick.x) || side; this.grabbed = pick; } }
    // where the man goes: hard after the mouse, dragged in and down by what lies in the sheet
    let gx = t.x, gyy = t.y, rate = 26; if (cr || s.o.some((o) => o.k === 'cake' && !o.gone)) { const f = cr ? (.2 + .8 * Math.min(1, cr.m / 14)) * Math.sin(Math.PI * Math.min(1, cr.t / cr.D)) : .3, top = cap(s, m.x); gx -= side * 1.3 * f; gyy -= 1.7 * f; this.high = this.high > top ? Math.max(top, this.high - 11 * dt) : top; gyy = Math.min(gyy, this.high); if (t.y > this.high + 2) t.y = this.high + 2; } else this.high = Math.max(cap(s, m.x), m.y);
    if (ob && m.g) { gx = ob.x + this.gs * (R(ob) * .8 + .5); gyy = ob.y; rate = 34; } const px = m.x, py = m.y, q = 1 - Math.exp(-rate * dt), step = 60 * dt; m.x += clamp((gx - m.x) * q, -step, step); m.y += clamp((gyy - m.y) * q, -step, step); m.y = Math.max(m.y, Math.max(0, ground(s, m.x)) + (J.id === 'farm' && m.x > 2.6 ? 1.6 + Math.min(1, (m.x - 2.6) / 1.4) * 6 : 1.6));
    const e = 1 - Math.exp(-30 * dt); m.vx += ((m.x - px) / Math.max(dt, .004) - m.vx) * e; m.vy += ((m.y - py) / Math.max(dt, .004) - m.vy) * e; m.tx = t.x; m.ty = t.y; return snap;
  }
  judge(s, n, f) { const w = MODE[s.mode].win, d = f.t - .025 - (this.bots[n] ?? f.t), a = Math.abs(d) / w, pw = clamp(f.p / 15, .72, 1); let l = a < .085 ? 0 : a < .165 ? 1 : a < .27 ? 2 : d < 0 ? 3 : 4; const wig = f.prev && f.s - f.prev.s < .32 && f.prev.p > f.p * .6 ? 1 : 0; /* shaking the mouse is not "one, two, UP": a flick right after another strong one is only OK */ if (wig) l = Math.max(l, 2); const q = Math.min(wig ? .6 : 1, [1, .84, .6, .34, .34][l] * (l ? pw : Math.max(.92, pw))); if (n !== this.bn) { this.bn = n; this.bq = 0; } if (q <= this.bq) return null; this.bq = q; return { n, q: +q.toFixed(3), e: +d.toFixed(3), l }; }
}
