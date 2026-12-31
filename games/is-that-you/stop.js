// One stop, played on the PC of the brother in the lift. No pictures here, so sim-stop.mjs can test it in node.
import { LEN, LINE, CLOSE, OPEN, PACE } from './rules.js';
export class Stop { constructor(plan, mode, { ev, done, quick = 1 }) { Object.assign(this, { plan, ev, done, pace: (PACE[mode] || PACE.normal) * quick, t: 0, ph: 'arrive', gap: 0, wasGap: 0, closing: false, speed: 1, turnT: 0, back: 0, backT: 0, backDone: false, backHit: false, desk: 0, deskT: 0, deskTurn: 0, deskDone: false, deskHit: false, dark: 0, flick: 0, endT: -1, walkT: 0, over: false }); this.v = plan.v.map((v, i) => ({ v, d: LEN + (i ? v.gap : 0), s: 'walk', st: 0, stopped: false, said: false, rev: 0, stepD: 0, hurry: 1, after: -1, q: [] })); this.shut = false; this.ev('arrive'); }
  jump(d) { const k = this.v[0].d - d; for (const x of this.v) x.d -= k; }
  snap() { return { d: this.v.map((x) => +x.d.toFixed(2)), s: this.v.map((x) => x.s), rev: this.v.map((x) => x.rev), gap: +this.gap.toFixed(3), back: this.back, turn: this.turned ? 1 : 0, dark: this.dark > 0 ? 1 : 0, desk: this.desk, deskT: +this.deskT.toFixed(2) }; }
  outside() { return this.v.filter((x) => x.s === 'walk' || x.s === 'pause' || x.s === 'run'); }
  step(dt0, inp) { if (this.over) return; for (let left = dt0 * this.speed; left > 1e-6; left -= .02) this.one(Math.min(left, .02), inp); }
  one(dt, inp) { this.t += dt; this.flick = Math.max(0, this.flick - dt); this.dark = Math.max(0, this.dark - dt); this.turned = !!inp.turn; const E = this.ev;
    if (this.ph === 'arrive') { if (this.t > 1.9 && !this.op) { this.op = true; E('open'); } if (this.op) this.gap = Math.min(1, this.gap + dt / OPEN); if (this.gap >= 1) this.ph = 'walk'; return; }
    this.walkT += dt; this.behind(dt, inp);
    if (this.ph === 'walk') { // the doors: hold to close, let go and they open again
      const want = inp.shut || this.auto; if (want && !this.closing) { this.closing = true; E('close'); for (const x of this.outside()) if (x.s !== 'run') this.startRun(x); else x.safe = x.d >= LINE * this.gap; } if (!want && this.closing && this.gap > 0) { this.closing = false; E('reopen'); }
      this.gap = Math.max(0, Math.min(1, this.gap + (this.closing ? -dt / CLOSE : dt / OPEN))); if (this.gap === 0) return this.closed(); }
    for (const [i, x] of this.v.entries()) this.move(x, i, dt);
    if (this.ph === 'walk' && !this.outside().length) { this.idle = (this.idle || 0) + dt; if (this.idle > (this.v.length ? 1.6 : 26)) this.auto = true; }
    if (this.ph === 'shut') this.after(dt); }
  startRun(x) { x.safe = x.d >= LINE * this.gap; x.late = .45; }
  move(x, i, dt) { const v = x.v, E = this.ev; if (x.s === 'in' || x.s === 'out' || x.s === 'gone') return; const open = this.ph === 'walk';
    if (this.closing || this.ph === 'shut') { if (x.s !== 'run' && (x.late -= dt) < 0 && (x.d < 20 || x.v.kind)) { x.s = 'run'; if (open) E('run', i, v, x.d); } } else if (x.s === 'run') { x.s = 'walk'; x.hurry = 1.35; }
    let sp = this.pace * x.hurry * (v.gait === 'limp' ? .95 : 1); if (x.s === 'run') { const rem = this.gap * CLOSE; sp = open ? (x.safe ? Math.min(5.2, Math.max(.3, (x.d - .5) / (rem + .12))) : 5.2) : 6; }
    if (!x.said && x.d < v.sayAt && x.s !== 'run') { x.said = true; E('say', i, v, x.d); }
    if (v.gait === 'stop' && !x.stopped && x.d < v.stopAt && x.s !== 'run') { x.s = 'pause'; x.st += dt; if (x.st > v.stopFor) { x.stopped = true; x.s = 'walk'; } else return; }
    const lead = i ? this.v[i - 1] : null; if (lead && this.outside().includes(lead) && x.d - lead.d < 3 && x.s === 'walk') sp = Math.min(sp, this.pace * .8);
    const o = x.d; x.d = Math.max(0, x.d - sp * dt); x.stepD += o - x.d; const len = x.s === 'run' ? 1.05 : v.gait === 'limp' ? .62 : .69; if (x.stepD > len) { x.stepD -= len; if (v.kind !== 'nobodyLift') E('step', i, v, x.d); else E('stepcam', i, v, x.d); }
    if (open && this.closing && v.kind && x.safe && this.gap < .34 && x.d < 5 && !x.rev) { x.rev = 1; E('reveal', i, v, x.d); }
    if (x.d <= .02) { if (open && this.gap > .12 && !(x.safe && this.closing)) { x.s = 'in'; x.at = this.t; if (this.gap < .97) { this.closing = false; E('block', i, v, 0); this.gap = Math.max(this.gap, .5); } E(v.kind ? 'gotin' : 'inside', i, v, 0); } else { x.s = 'out'; if (v.kind && this.ph === 'shut') E('slam', i, v, 0); } } }
  closed() { this.ph = 'shut'; this.shut = true; this.closing = false; this.shutT = 0; this.ev('shut'); for (const [i, x] of this.v.entries()) { if (x.s === 'in') { if (x.v.kind) x.q.push([1.4, 'dark']); x.len = x.v.kind ? 6.8 : 1.2; } else { if (!x.v.kind) x.q.push([.5, 'beg'], [4, 'taken']); else x.q.push([2.6, 'slam2'], [4.6, 'claws']); x.len = x.v.kind ? 5.6 : 6.6; if (x.s === 'out' && x.v.kind) this.ev('slam', i, x.v, 0); } } }
  after(dt) { this.shutT += dt; for (const [i, x] of this.v.entries()) while (x.q.length && this.shutT > x.q[0][0]) { const n = x.q.shift()[1]; if (n === 'dark') { this.dark = 3.1; } if (n === 'claws' && x.d > 3) continue; this.ev(n, i, x.v, x.d); } if (this.shutT > Math.max(1.2, ...this.v.map((x) => x.len)) && !this.back && !this.desk) { this.over = true; this.done({ in: this.v.map((x) => x.s === 'in'), back: this.backHit, desk: this.deskHit }); } }
  // the one behind you: only the camera shows it. Turn round for a moment and it is gone.
  behind(dt, inp) { const E = this.ev; // and the same at the cameras (night 3): only the small screen in the lift shows it, and the guard has to turn round
    if (this.plan.desk && !this.desk && !this.deskDone && this.walkT > this.plan.desk && this.ph === 'walk') { this.desk = 1; this.deskT = 0; E('desk'); } this.deskTurn = inp.dturn ? this.deskTurn + dt : 0; if (this.desk) { this.deskT += dt; if (this.deskTurn > .7) { this.desk = 0; this.deskDone = true; E('daway'); } else if (this.deskT > 19) { this.desk = 0; this.deskDone = true; this.deskHit = true; E('dtouch'); } }
    if (this.plan.back && !this.back && !this.backDone && this.walkT > this.plan.back && this.ph === 'walk') { this.back = 1; this.backT = 0; E('back'); }
    this.turnT = inp.turn ? this.turnT + dt : 0; if (!this.back) return; this.backT += dt; if (this.backT > 6 && !this.b2) { this.b2 = true; E('back2'); } if (this.turnT > .7) { this.back = 0; this.backDone = true; this.flick = .55; E('away'); } else if (this.backT > 17) { this.back = 0; this.backDone = true; this.backHit = true; this.dark = 2.2; E('touch'); } } }
