// SEND IT!: two PCs. No DOM. My runner lives here and moves at once; the brother's arrives 30 times a second as a finished picture (pelvis + 15 turns)
// and is shown a little late, mixed between two pictures: so his hands and feet are ON the boxes as they were at his place, whatever the line does.
import { pack, unpack, mixPack, Body } from './body.js'; import * as R from './rules.js';
const MODE = ['run', 'plan', 'air', 'roll', 'swing', 'hang', 'perch', 'down', 'help', 'swim'];
export class Late { // t: his clock in ms, which has its own zero: `late` is no delay, `wait` is what this page adds on top of the line. late = quickest way seen lately + a cushion for uneven arrival
  constructor() { this.b = []; this.tr = []; this.off = null; this.body = new Body(); }
  push(p, now) { this.tr.push(now - p.t); if (this.tr.length > 90) this.tr.shift(); if (this.b.length && p.t <= this.b[this.b.length - 1].t) return; this.b.push(p); if (this.b.length > 40) this.b.shift(); }
  get(now) { const b = this.b; if (!b.length) return null; const s = [...this.tr].sort((x, y) => x - y), want = s[Math.min(s.length - 1, Math.floor(s.length * .92))] + 40; if (this.off === null || Math.abs(want - this.off) > 500) this.off = want; else { const d = Math.min(.05, Math.max(0, (now - (this.at ?? now)) / 1000)); this.off += Math.max(-40 * d, Math.min(120 * d, want - this.off)); } this.at = now; const t = now - this.off; let i = b.length - 1; while (i > 0 && b[i].t > t) i--; const A = b[i], B = b[i + 1]; let s2 = A.s; if (B && t > A.t) { const far = Math.abs(A.s[0] - B.s[0]) + Math.abs(A.s[1] - B.s[1]) > 2.2; s2 = far ? B.s : mixPack(A.s, B.s, (t - A.t) / (B.t - A.t)); } unpack(this.body, s2); return { body: this.body, mode: MODE[A.m], vx: A.v, flip: A.f, n: A.n, x: s2[0], y: s2[1], z: s2[2], dir: A.d, fl: A.g, tp: A.tp, late: this.off, wait: Math.max(0, this.off - s[0]), age: t - A.t }; }
}
export const shot = (r, now, n = 0) => ({ t: Math.round(now), s: pack(r.body), m: MODE.indexOf(r.mode), v: +r.vx.toFixed(1), f: r.mode === 'air' && r.air?.flip ? 1 : 0, n, d: r.dir, g: +r.feet.toFixed(2), tp: r.tpn || 0 });
export class Session {
  constructor({ net, now, lesson = true, resume = null, save = () => {} }) { this.net = net; this.now = now; this.save = save; this.me = net.me; this.host = net.isHost; this.s = resume?.v === 1 ? resume : R.fresh(lesson); this.late = new Late(); this.out = []; this.mem = {}; this.sent = 0; this.tick = 0; const N = net;
    N.on('r', (p) => this.late.push(p, now())); N.on('@open', () => { this.late.b = []; this.late.tr = []; this.late.off = null; if (this.host) this.push(); else N.send('hello', 1); }); N.on('hello', () => { if (this.host) this.push(); });
    if (this.host) { N.on('act', (a) => this.act(a, 1)); N.on('feel', (e) => this.feel(e, 1)); this.push(); } else { N.on('s', (d) => { this.s = d.s; this.out.push({ k: 'state' }, ...d.o); this.save(d.s); }); N.send('hello', 1); } N.on('see', (e) => this.out.push({ k: 'his', e })); }
  push(o = []) { if (!this.host) return; this.net.send('s', { s: this.s, o }); this.out.push({ k: 'state' }, ...o); this.save(this.s); }
  act(a, who = this.me) { if (!this.host) return this.net.send('act', a); const o = []; R.act(this.s, who, a, o); this.push(o); }
  feel(e, who = this.me) { if (who === this.me && e.k !== 'at') this.net.send('see', e); if (!this.host) return this.net.send('feel', e); const o = []; R.feel(this.s, who, e, o, this.now() / 1000, this.mem); if (e.k !== 'at' || o.length) this.push(o); }
  // how old the shown picture of the brother is, in seconds: half the round trip + what the buffer adds
  age(H) { return Math.min(.6, ((this.net.rtt || 0) / 2 + (H?.wait || 0)) / 1000); }
  frame(r, n) { const t = this.now(); if (t - this.sent > 32) { this.sent = t; this.net.fast('r', shot(r, t, n)); } if (this.host && t - this.tick > 100) { const o = []; const c = R.step(this.s, Math.min(.3, (t - this.tick) / 1000), o); this.tick = t; if (c || o.length) this.push(o); } }
}
