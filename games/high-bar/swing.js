// HIGH BAR: the body and the bars. No DOM, no three.js, runs in node and in the page. Metres, kg, seconds, y up, x = along the town.
// The body is a chain seen from the side (arms, trunk with head, thighs, shins) whose joints are driven by muscles; everything else is honest:
// its centre flies, its spin (momentum) is kept, and on a bar the hands pull at a real springy bar. The twist is a turn round his long axis.
//   const b = new Body(bars, LEVELS.easy);  b.hang(i);   each 1/60 s:  b.in = { grip, kick: -1|0|1, tuck, twist: taps so far };  b.step(events)
//   bars: [new Bar({ x, y, kind, rope, move })]     a bar steps with the body that hangs on it, the free ones by bar.step()
export const G = 9.81, GA = 7.4, POP = 1.1, DT = 1 / 600, SUB = 10, PI = Math.PI;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), sgn = (v) => (v < 0 ? -1 : 1);
// reach: how near the hands must be (m). grab: how long a grab lasts (s, 0 = as long as he holds). spot: help to come out of the turn facing the bar. boost: spin of a tuck
export const LEVELS = {
  easy: { reach: .62, grab: 0, spot: 1, boost: 14 }, medium: { reach: .46, grab: 0, spot: .75, boost: 13.5 },
  hard: { reach: .38, grab: .6, spot: .55, boost: 13 }, insane: { reach: .29, grab: .42, spot: .4, boost: 12.5 },
};
export const LV = ['easy', 'medium', 'hard', 'insane'];
export const LEN = { arm: .6, trunk: .47, thigh: .39, shin: .44 };
const M = [6, 34, 12, 8], MASS = 60, IS = [.18, 1.35, .2, .16];                                       // arms, trunk + head, thighs, shins + feet
// poses: a = shoulders (0: arms over the head, + to the front), h = hips (+ bent forward), k = knees
const POSE = { hang: [0, .06, .06], pike: [.12, 1.45, .12], arch: [-.3, -.55, .75], tuck: [.1, 2.05, 2.2], fly: [.35, .12, .1], ball: [2.5, 2.1, 2.3], limp: [1.3, .7, .9] };
// kinds: k = stiffness, c = damping, m = weight of the bar. A bar with a rope swings on it.
export const KIND = {
  bar: { k: 24000, c: 260, m: 7 }, lamp: { k: 15000, c: 180, m: 7 }, crane: { k: 20000, c: 220, m: 9 }, heli: { k: 20000, c: 240, m: 9 },
  line: { k: 3200, c: 14, m: 4 }, swing: { k: 26000, c: 120, m: 6 },
};
export class Bar {
  constructor(o) { Object.assign(this, { kind: 'bar', rope: 0, move: null, t: 0 }, o); this.K = KIND[this.kind]; this.px = this.x; this.py = this.y + this.rope; this.bx = this.x; this.by = this.y; this.vx = 0; this.vy = 0; this.pvx = 0; this.pvy = 0; this.place(); this.bx = this.px; this.by = this.py - this.rope; }
  // move: { ax, ay, w, ph }: the point it hangs from goes to and fro by itself, by the shared clock t
  place() { const m = this.move; if (!m) return; const s = m.w * this.t + (m.ph || 0); this.px = this.x + (m.ax || 0) * Math.sin(s); this.py = this.y + this.rope + (m.ay || 0) * Math.sin(s * 1.3 + 1); this.pvx = (m.ax || 0) * m.w * Math.cos(s); this.pvy = (m.ay || 0) * m.w * 1.3 * Math.cos(s * 1.3 + 1); }
  force(dt) {                                                                                          // spring or rope, and its own weight
    const { k, c, m } = this.K; let fx, fy;
    if (this.rope) { const dx = this.bx - this.px, dy = this.by - this.py, d = Math.hypot(dx, dy) || 1, nx = dx / d, ny = dy / d, v = (this.vx - this.pvx) * nx + (this.vy - this.pvy) * ny, T = d > this.rope ? Math.max(0, k * (d - this.rope) + c * v) : 0; fx = -T * nx - .55 * (this.vx - this.pvx); fy = -T * ny - m * G; this.load = T; } else { fx = -k * (this.bx - this.px) - c * (this.vx - this.pvx); fy = -k * (this.by - this.py) - c * (this.vy - this.pvy); }
    this.vx += fx / m * dt; this.vy += fy / m * dt;
  }
  step() { this.t += SUB * DT; this.place(); for (let i = 0; i < SUB; i++) { this.force(DT); this.bx += this.vx * DT; this.by += this.vy * DT; } }
  set(bx, by, vx, vy) { this.bx = bx; this.by = by; this.vx = vx; this.vy = vy; }
  copy() { return Object.assign(Object.create(Bar.prototype), this); }
}
export class Body {
  constructor(bars, level = LEVELS.easy) { this.bars = bars; this.L = level; this.in = { grip: true, kick: 0, tuck: false, twist: 0 }; this.q = [0, 0, 0]; this.qd = [0, 0, 0]; this.s = [0, 0]; this.r = new Float64Array(8); this.t = 0; this.net = -4.6; this.x = this.y = this.vx = this.vy = this.th = this.H = this.w = 0; this.psi = 0; this.tw = 0; this.psid = 0; this.on = -1; this.last = -1; this.hist = []; this.air = null; this.ex = this.ey = 0; this.grabT = 9; this.was = true; this.auto = false; this.down = 0; this.rounds = 0; this.shape(); }
  copy() { const b = Object.assign(Object.create(Body.prototype), this); b.bars = this.bars.map((x) => x.copy()); b.q = [...this.q]; b.qd = [...this.qd]; b.s = [...this.s]; b.r = this.r.slice(); b.in = { ...this.in }; b.hist = null; b.air = this.air && { ...this.air }; return b; }
  get face() { return Math.cos(this.psi); }
  // where the parts are, measured from the grip with the trunk upright; s = centre, I = inertia about it
  shape() {
    const f = Math.cos(this.psi), [a, h, k] = this.q, r = this.r, A = f * a, up = PI;                  // angles as "direction the part points to", 0 = up, anticlockwise +
    const sa = -A, tx = -Math.sin(sa), ty = Math.cos(sa), shx = -tx * LEN.arm, shy = -ty * LEN.arm;    // shoulders seen from the hands
    const t1 = up + f * h, t2 = up + f * (h - k), hx = shx, hy = shy - LEN.trunk, kx = hx - Math.sin(t1) * LEN.thigh, ky = hy + Math.cos(t1) * LEN.thigh;
    r[0] = shx * .55; r[1] = shy * .55; r[2] = shx; r[3] = shy - .17; r[4] = (hx + kx) / 2; r[5] = (hy + ky) / 2; r[6] = kx - Math.sin(t2) * LEN.shin * .55; r[7] = ky + Math.cos(t2) * LEN.shin * .55;
    let x = 0, y = 0; for (let i = 0; i < 4; i++) { x += r[i * 2] * M[i]; y += r[i * 2 + 1] * M[i]; } this.s[0] = x / MASS; this.s[1] = y / MASS; let I = 0; for (let i = 0; i < 4; i++) I += IS[i] + M[i] * ((r[i * 2] - this.s[0]) ** 2 + (r[i * 2 + 1] - this.s[1]) ** 2); this.I = I;
  }
  hang(i, amp = 0) { const b = this.bars[i]; this.on = this.last = i; this.th = amp; this.w = 0; this.q = [...POSE.hang]; this.qd = [0, 0, 0]; this.psi = this.tw = Math.cos(this.psi) < 0 ? PI : 0; this.in.twist = this.in.twist | 0; this.tw0 = this.in.twist; this.base = this.psi; this.shape(); const c = Math.cos(amp), s = Math.sin(amp); this.x = b.bx + c * this.s[0] - s * this.s[1]; this.y = b.by + s * this.s[0] + c * this.s[1]; this.vx = b.vx; this.vy = b.vy; this.H = 0; this.air = null; this.auto = true; this.down = 0; this.held = 0; this.ex = this.ey = 0; this.rounds = 0; this.hist = this.hist && []; this.turn0 = this.th; }
  hand() { const c = Math.cos(this.th), s = Math.sin(this.th); return [this.x - c * this.s[0] + s * this.s[1], this.y - s * this.s[0] - c * this.s[1]]; }
  // the bar he is about to reach
  aim() { let best = -1, bd = 9; const T = .28; for (let i = 0; i < this.bars.length; i++) { const b = this.bars[i]; if (i === this.last && this.air && this.air.t < .3) continue; const dx = b.bx - this.x - this.vx * T, dy = b.by - this.y - this.vy * T + .5 * GA * T * T, d = Math.hypot(dx, dy) + (i === this.last ? .4 : 0); if (d < bd) { bd = d; best = i; } } return best; }
  step(ev = []) {
    this.t += SUB * DT; for (let i = 0; i < this.bars.length; i++) if (i !== this.on) this.bars[i].step(); else { this.bars[i].t += SUB * DT; this.bars[i].place(); }
    const I = this.in; if (I.grip && !this.was) { this.auto = false; this.grabT = 0; if (this.on < 0) ev.push({ k: 'grab' }); } else this.grabT += SUB * DT; this.was = I.grip; if (I.grip && this.on >= 0 && this.held > .35) this.auto = false; if (this.on >= 0) this.held += SUB * DT;
    if (this.down) { this.down += SUB * DT; } else if (this.on >= 0 && !I.grip && !this.auto) this.release(ev);
    if (this.hist && this.on >= 0) { if (++this.hn % 2 === 0 || !this.hn) { this.hn = 0; this.hist.push([this.x, this.y, this.vx, this.vy, this.th, this.H, ...this.q, this.bars[this.on].bx, this.bars[this.on].by, this.bars[this.on].vx, this.bars[this.on].vy]); if (this.hist.length > 28) this.hist.shift(); } }
    let P = POSE.hang; if (this.down) P = POSE.limp; else if (this.on >= 0) P = I.tuck ? POSE.tuck : I.kick ? (I.kick * this.face > 0 ? POSE.pike : POSE.arch) : POSE.hang; else P = I.tuck ? POSE.ball : POSE.fly;
    this.pose = P; const A = this.air; let goal = -1, ga = P[0];
    if (A) {
      A.t += SUB * DT; A.top = Math.max(A.top, this.y); goal = this.aim(); A.goal = goal;
      const taps = I.twist - this.tw0; if (taps !== A.taps) { if (!this.down) { ev.push({ k: 'twist' }); A.taps = taps; } } this.tw = this.base + A.taps * PI;
      if (I.tuck && !A.tucked && !this.down) { A.tucked = true; ev.push({ k: 'tuck' }); } if (I.tuck) A.tuckT += SUB * DT; else if (I.kick * this.face > 0 && !this.down) { P = POSE.pike; A.pikeT += SUB * DT; ga = .5; }
      if (!I.tuck && !this.down && goal >= 0 && A.t > .08) { const b = this.bars[goal], sx = this.x, sy = this.y, u = Math.atan2(-(b.bx - sx), b.by - sy); ga = clamp(-wrap(u - this.th) * this.face, -.5, 2.9); if (Math.hypot(b.bx - sx, b.by - sy) > 3.2) ga = P[0]; }
      this.spot(I, goal);
    }
    this.low = this.on >= 0 ? clamp(1.25 - (this.y - this.bars[this.on].by + 1.05 + (this.vx ** 2 + this.vy ** 2) / (2 * G)) / .45, 0, 1) : 0;   // from a dead hang the first kicks help most
    const T = [ga, P[1], P[2]], W = this.down ? 7 : 15;
    // twist: quick when straight, slow when tucked
    const dt = DT;
    for (let n = 0; n < SUB; n++) {
      const x0 = this.r.slice(), f0 = this.psi; const vm = this.on >= 0 ? 14 : 11 - 4 * clamp(this.q[1], 0, 1); this.psid = clamp((this.tw - this.psi) * 16, -vm, vm); this.psi += this.psid * dt;
      for (let j = 0; j < 3; j++) { this.qd[j] += ((T[j] - this.q[j]) * W * W - 2 * W * this.qd[j]) * dt; this.qd[j] = clamp(this.qd[j], -13, 13); this.q[j] += this.qd[j] * dt; }
      const sx0 = this.s[0], sy0 = this.s[1]; this.shape(); const r = this.r; let h = 0; const sdx = (this.s[0] - sx0) / dt, sdy = (this.s[1] - sy0) / dt;
      if (f0 === this.psi || Math.abs(this.psid) < .01) for (let i = 0; i < 4; i++) { const rx = r[i * 2] - this.s[0], ry = r[i * 2 + 1] - this.s[1]; h += M[i] * (rx * ((r[i * 2 + 1] - x0[i * 2 + 1]) / dt - sdy) - ry * ((r[i * 2] - x0[i * 2]) / dt - sdx)); }
      this.vy -= (this.on < 0 && !this.down ? GA : G) * dt; this.H *= 1 - .02 * dt; let w = (this.H - h) / this.I;
      if (this.on >= 0) {
        const b = this.bars[this.on]; b.force(dt); const c = Math.cos(this.th), s = Math.sin(this.th), px = c * this.s[0] - s * this.s[1], py = s * this.s[0] + c * this.s[1];   // from hands to centre
        if (I.kick && !this.down) { const g = MASS * (w * I.kick < -.4 ? 3.2 : 2 * (1 + 2.2 * this.low) * clamp((w * I.kick + .5) / 1.2, 0, 1)); this.H += g * I.kick * dt; if (b.rope && this.vx * I.kick > -.5) this.vx += 2.6 * I.kick * dt; w = (this.H - h) / this.I; }                       // muscles help a kick with the swing
        const ux = c * sdx - s * sdy, uy = s * sdx + c * sdy, vx = this.vx + w * py - ux, vy = this.vy - w * px - uy, ex = b.vx - vx, ey = b.vy - vy;                             // hands' speed against the bar's
        const mi = 1 / MASS + 1 / b.K.m, a = mi + py * py / this.I, d = mi + px * px / this.I, o = -px * py / this.I, D = a * d - o * o, Px = (d * ex - o * ey) / D, Py = (a * ey - o * ex) / D;
        this.vx += Px / MASS; this.vy += Py / MASS; b.vx -= Px / b.K.m; b.vy -= Py / b.K.m; this.H += -px * Py + py * Px; w = (this.H - h) / this.I; this.pull = Math.hypot(Px, Py) / dt;
        b.bx += b.vx * dt; b.by += b.vy * dt; this.ex *= 1 - 14 * dt; this.ey *= 1 - 14 * dt; this.th += w * dt; const c2 = Math.cos(this.th), s2 = Math.sin(this.th);
        this.x = b.bx + this.ex + c2 * this.s[0] - s2 * this.s[1]; this.y = b.by + this.ey + s2 * this.s[0] + c2 * this.s[1]; this.H *= 1 - .035 * dt;
      } else { this.x += this.vx * dt; this.y += this.vy * dt; this.th += w * dt; if (this.down) this.netPush(dt); }
      this.w = w;
      if (this.on < 0 && !this.down && n % 3 === 0) this.touch(ev);
    }
    if (this.on >= 0) { const n = Math.floor(Math.abs(this.th - this.turn0) / (2 * PI) + .02); if (n > this.rounds) { this.rounds = n; ev.push({ k: 'round', n }); } }
    else if (!this.down && this.y < this.net + .35) { this.down = .001; const why = this.why(); ev.push({ k: 'fall', why, x: this.x, v: -this.vy, last: this.last, tried: !!A && (A.tucked || A.taps !== 0) }); }
    return ev;
  }
  // out of the turn he looks for the bar: his spin is steered a little so that his hands point at it. In a tuck he spins fast.
  spot(I, goal) {
    const A = this.air, L = this.L, dt = SUB * DT; if (this.down) return;
    if (I.tuck) { const d = I.kick || A.dir; if (this.I < 9 && this.w * d < L.boost) this.H += Math.min((L.boost - this.w * d) * this.I, 260 * dt) * d; return; }
    if (goal < 0 || A.t < .06) return; const b = this.bars[goal]; let T = .05, bd = 9; for (let t = .04; t < 1; t += .06) { const d = Math.hypot(b.bx + (b.rope ? b.vx * t : 0) - this.x - this.vx * t, b.by - this.y - this.vy * t + .5 * GA * t * t); if (d < bd) { bd = d; T = t; } }
    const ax = b.bx + (b.rope ? b.vx * T : 0) - this.x - this.vx * T, ay = b.by - this.y - this.vy * T + .5 * GA * T * T, u = bd < 2.2 ? clamp(Math.atan2(-ax, Math.max(ay, .15)), -1, 1) : 0, e = u - this.th, k = this.w * T, n = Math.round((A.tucked ? this.th + k * .8 - u : clamp(this.th, -PI * .99, PI * .99)) / (2 * PI)), need = (e + n * 2 * PI) / Math.max(T, .1), dw = clamp(need - this.w, -30 * L.spot * dt, 30 * L.spot * dt);
    this.H += dw * this.I;
  }
  release(ev) { const b = this.bars[this.on]; this.th = wrap(this.th); this.vx *= POP; this.vy *= POP; if (!this.in.tuck) this.H *= .4; const sp = Math.hypot(this.vx, this.vy); this.air = { t: 0, from: this.on, th0: this.th, psi0: this.psi, dir: sgn(this.w), tuckT: 0, pikeT: 0, tucked: false, taps: 0, top: this.y, x0: this.x, goal: -1, rounds: this.rounds, sp, clear: 0 }; this.tw0 = this.in.twist; this.base = this.tw; ev.push({ k: 'release', bar: this.on, v: sp, w: this.w, b: [b.bx, b.by, b.vx, b.vy] }); this.last = this.on; this.on = -1; this.grabT = 9; this.near = 9; this.ghost = this.hist && { hist: this.hist, body: null }; this.shut = 0; }
  touch(ev) {
    const A = this.air, I = this.in, [hx, hy] = this.hand(); let bi = -1, bd = 9;
    for (let i = 0; i < this.bars.length; i++) { const b = this.bars[i], d = Math.hypot(b.bx - hx, b.by - hy); if (i === A.from) { A.clear = Math.max(A.clear, Math.hypot(b.bx - this.x, b.by - this.y)); if (A.t < .32) continue; } if (d < bd) { bd = d; bi = i; } }
    if (bi < 0) return; if (bd < this.near) { this.near = bd; A.nearI = bi; A.nearT = A.t; }
    // arms can bend and reach: what counts is the hands, or the bar passing between hands and shoulders
    const rc = this.L.reach * (this.bars[bi].help ? 1.5 : 1); if (bd >= rc) return;   // his brother hangs there and pulls him in A.inside = true; if (I.tuck) { A.shut = 'tuck'; return; } if (Math.abs(wrap((this.psi - this.tw))) > 1.1) { A.shut = 'twist'; return; } if (!I.grip) { if (!A.shut) A.shut = 'open'; return; } if (this.L.grab && this.grabT > this.L.grab) { A.shut = 'early'; return; }
    this.catch(bi, bd, ev);
  }
  catch(i, d, ev) {
    const b = this.bars[i], A = this.air, [hx, hy] = this.hand(), v0 = Math.hypot(this.vx - b.vx, this.vy - b.vy); this.on = this.last = i; this.ex = hx - b.bx; this.ey = hy - b.by; this.air = null; this.held = 0; this.rounds = 0; this.auto = false; this.hist = this.hist && [];
    const turns = (this.th - A.th0) / (2 * PI), n = this.som = Math.round(turns), halves = Math.round((this.tw - A.psi0) / PI); this.th = wrap(this.th); this.turn0 = this.th; this.psi -= this.tw; this.tw = Math.abs(halves + Math.round(A.psi0 / PI)) & 1 ? PI : 0; this.psi += this.tw; this.base = this.tw; this.tw0 = this.in.twist;
    ev.push({ k: 'catch', bar: i, from: A.from, d, v: v0, q: 1 - d / this.L.reach, t: A.t, trick: { som: n, halves, face: sgn(Math.cos(A.psi0)), shape: A.tuckT > .1 ? 'tuck' : A.pikeT > .16 ? 'pike' : 'straight', same: i === A.from, rounds: A.rounds, dist: Math.abs(this.x - A.x0), top: A.top - b.by, t: A.t } });
  }
  netPush(dt) { const g = this.net - (this.y - .25); if (g > 0) { this.vy += (g * 95 - (this.vy > 0 ? 7 : 2.4) * this.vy) * dt; this.vx *= 1 - 2.5 * dt; this.H *= 1 - 3 * dt; } }
  // why did he miss? Let go a little sooner or later in the same swing: would that have caught? -> early | late | slow | open | tuck | twist | grab
  why() {
    const A = this.air; if (!A) return 'slow'; if (A.inside) return A.shut === 'early' ? 'grab' : A.shut || 'open'; const h = this.ghost?.hist; if (!h) return 'slow';
    const tr = (k) => { const s = h[k], b = this.copy(); b.set(s, A.from); b.in = { grip: true, kick: 0, tuck: false, twist: 0 }; return b; };
    for (let k = h.length - 2; k >= 0; k--) { const b = tr(k); if (b.fly(1.7, A.from) >= 0) return 'late'; }
    if (h.length) { const b = tr(h.length - 1); b.air = null; b.on = A.from; b.auto = true; for (let i = 0; i < 9; i++) { for (let j = 0; j < 3; j++) b.step(); const c = b.copy(); if (c.fly(1.7, A.from) >= 0) return 'early'; } } return 'slow';
  }
  set(s, from) { [this.x, this.y, this.vx, this.vy, this.th, this.H] = s; this.q = s.slice(6, 9); this.qd = [0, 0, 0]; this.on = from; this.down = 0; this.auto = false; this.ex = this.ey = 0; this.psi = this.tw = this.base = Math.abs(wrap(this.air?.psi0 || 0)) > 1 ? PI : 0; this.bars[from].set(...s.slice(9)); this.shape(); this.was = true; }
  // let go now, holding on for the next bar: which one does he catch? (-1: none). Changes this body: call it on a copy.
  fly(sec = 1.6, not = this.on, tuck = 0) { const ev = []; if (this.on >= 0) this.release(ev); this.in = { ...this.in, grip: true, kick: 0, tuck: tuck > 0 }; this.L = { ...this.L, grab: 0 }; this.was = true; const y0 = this.bars.reduce((m, b) => Math.min(m, b.by), 1e9) - 2.4; for (let i = 0; i < sec * 60; i++) { this.in.tuck = i < tuck * 60; this.step(ev); if (this.on >= 0) return this.on === not && !tuck ? -1 : this.on; if (this.down || this.y < y0 && this.vy < 0) return -1; } return -1; }
  would(tuck = 0) { if (this.on < 0) return -1; const c = this.copy(); return c.fly(1.6, this.on, tuck); }
}
