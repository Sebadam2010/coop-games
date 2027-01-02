// COFFIN RUN: one PC's side of the game, without pictures. Runs in node too.
//   const g = new Game({ me, host, send, fast });  g.input = { f, r, run, duck };  g.step() 60 times a second;  g.recv(type, data);  g.act('again');  g.out: what happened, for the view
// Each PC moves its own body at once. The brother is shown where he should be NOW: his last message, run on with his keys for as long as it was under way.
// The host keeps the lid, the dangers and the crashes. Each PC tells what happened to its own player ("I was hit"), the host decides what follows.
import { Way, LEN, GRAVE, FORK, ISLE, stones } from './path.js';
export const DT = 1 / 60, D0 = 2.9, JOG = 3.4, RUN = 5.5, FAR = 1.35, RIP = 3, DOWN = 1.9; const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r3 = (v) => Math.round(v * 1000) / 1000, turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const lives = (hard) => (hard > 1 ? 2 : 3), HOLD = 2.4, STEPS = [0, 2, 3], harder = (h) => STEPS.find((x) => x > h) ?? 3;
export const fresh = (seed, run = 1, hard = 0, lead = 1) => ({ run, seed, hard, ph: 'run', lead, lead0: lead, turned: false, lid: 0, at: 4, next: 0, crash: [], bumps: 0, sec: 0, n: 0, lives: lives(hard) });
// one step of a body: dir = where he looks, e = how much too far the brother is (0 = right), pull = the small help that keeps both at the same pace
export function move(b, i, e, dt) {
  const dx = Math.sin(b.yaw), dz = -Math.cos(b.yaw), sp = (i.run && (!i.duck || b.hunt) ? RUN : JOG) * (b.duck > .5 ? (b.hunt ? .78 : .62) : 1) /* hunted: bent down he still runs */ * (b.trip > 0 ? .45 : 1); let f = i.f * sp; /* going towards him: keep his pace. Going away: a stretched coffin gets heavy. Round him: stay on the circle. No key: nothing ever moves you */ if (i.f > 0) f += clamp(e * .9, -1.6, 1); else if (i.f < 0) f += Math.min(sp, e < 1 ? Math.max(-.5, e * .9) : .9 + (e - 1) * 1.7); else if (i.r) f = clamp(e * 1.6, -1.5, 1.5); let r = i.r * 2.5; const n = Math.hypot(f, r), m = sp + .9; if (n > m) { f *= m / n; r *= m / n; }
  const tx = dx * f - dz * r, tz = dz * f + dx * r, ax = tx - b.vx, az = tz - b.vz, a = Math.hypot(ax, az), k = (i.f || i.r ? 6.5 : 10.5) * dt; /* a full coffin: slow to get going */ if (a > k) { b.vx += ax / a * k; b.vz += az / a * k; } else { b.vx = tx; b.vz = tz; }
  b.x += b.vx * dt; b.z += b.vz * dt; b.duck += clamp((i.duck ? 1 : 0) - b.duck, -dt * 6, dt * 8);
}
export class Game {
  constructor({ me, host, send, fast, rnd = Math.random, state = null }) {
    Object.assign(this, { me, host, send, fast, rnd }); this.s = state || fresh(1 + (rnd() * 1e6 | 0)); if (state) { this.s = { ...state }; if (this.s.ph === 'run') this.s.lid = Math.min(.3, this.s.lid); this.s.lives ||= lives(this.s.hard); this.renext = true; }
    this.input = { f: 0, r: 0, run: false, duck: false }; this.out = []; this.clock = 0; this.off = null; this.rtt = 0; this.him = null; this.last = null; this.key = ''; this.nn = 0; this.q = host ? 1 + (Math.random() * 1e6 | 0) : 0; /* number of the last placing: where the other one was before it does not count any more */ this.ready = host; this.sync(); if (this.renext) { const n = this.way.items.findIndex((i) => i.s > this.s.at); this.s.next = n < 0 ? 99 : n; }
  }
  sync() { const s = this.s, k = s.run + '/' + s.seed + '/' + s.hard; if (k === this.key) return; this.key = k; this.way = new Way(s.seed, s.hard, s.run); this.d = null; this.gap = 99; this.down = 0; this.safe = 2; this.him = this.last = null; this.seen = {}; this.tries = {}; this.hits = {}; this.b = { x: 0, z: 0, vx: 0, vz: 0, yaw: 0, duck: 0, trip: 0, s: 0, l: 0 }; this.put(s.at); this.out.push({ k: 'build' }); }
  get lead() { return this.s.lead; }                                    // who runs backwards, in front
  spot(p, at) { const a = this.way.at(at + (p === this.lead ? D0 / 2 : -D0 / 2), this.freeL(at)); return { ...a, yaw: a.h + (p === this.lead ? Math.PI : 0) }; }
  freeL(at) { let l = 0; for (const i of this.way.still) { if (i.k === 'stones' && Math.abs(i.s - at) < 3.5) l = i.gap; if (i.k === 'fork' && at > i.s - 4 && at < i.s + FORK + 2) l = i.safe * 2.4; } return l; }
  put(at) { const b = this.b, a = this.spot(this.me, at); Object.assign(b, { x: a.x, z: a.z, vx: 0, vz: 0, yaw: a.yaw, duck: 0, trip: 0, s: at }); Object.assign(b, this.way.find(b.x, b.z, at)); this.down = 0; this.safe = 1.6; const h = this.spot(1 - this.me, at); this.him = { x: h.x, z: h.z, vx: 0, vz: 0, yaw: h.yaw, duck: 0, s: this.way.find(h.x, h.z, at).s }; this.last = null; this.e = 0; this.seen = {}; this.low = this.rest = 0; this.out.push({ k: 'put' }); }
  hello() { this.send('hello', { r: this.ready, n: this.s.run, c: this.s.crash.length, q: this.q }); }
  place(at) { this.tell({ k: 'put', at, q: ++this.q }); }
  act(a) { if (this.host) this.judge(a); else this.send('a', a); }
  judge(a) { const s = this.s; if (/^hard[0-3]$/.test(a)) { if (s.ph === 'run' && s.at < 9 && !s.crash.length && +a[4] !== s.hard) { this.s = fresh(1 + (this.rnd() * 1e6 | 0), s.run, +a[4], s.lead0); this.sync(); this.push(); } return; } if ((a === 'again' || a === 'harder') && s.ph === 'end') { this.s = fresh(1 + (this.rnd() * 1e6 | 0), s.run + 1, a === 'harder' ? harder(s.hard) : s.hard, 1 - s.lead0); this.sync(); this.push(); } }
  push() { this.s.n++; this.s.q = this.q; this.send('s', this.s); this.dirty = true; }
  tell(e) { this.send('e', { n: this.s.run, ...e }); this.on(e); }        // host: something happened, for both
  recv(t, d) {
    if (t === 's' && !this.host) { const was = this.s.ph, moved = this.ready && d.q !== this.q; this.s = d; this.q = d.q; this.ready = true; this.sync(); /* the host's page is a new one: start where it starts */ if (moved && d.ph === 'run') this.put(d.at); if (was !== d.ph && d.ph === 'end') this.out.push({ k: 'end' }); }
    else if (t === 'a' && this.host) this.judge(d);
    else if (t === 'hello' && this.host) { this.push(); /* a short break in the line: he is still where he was, nobody is moved. A fresh page, or a crash he missed: both start again from here */ if (d?.r && d.n === this.s.run && d.c === this.s.crash.length && d.q === this.q) return; this.safe = 2; if (this.s.ph === 'run') this.place(this.s.at); }
    else if (t === 'h' && this.host) { if (d.n === this.s.run) this.hit(d); }
    else if (t === 'e') { if (d.n === this.s.run) this.on(d); }
    else if (t === 'b') { if (d.n !== this.s.run || d.c !== this.s.crash.length || d.q !== this.q) return; /* the quickest message of the last second or two tells how his clock stands to mine: a stall of either PC is forgotten after that */ const low = (k, v, sec) => { const m = (this.lo ??= {})[k] ??= { a: v, b: v, t: this.clock }; if (this.clock - m.t > sec) { m.b = m.a; m.a = v; m.t = this.clock; } m.a = Math.min(m.a, v); return Math.min(m.a, m.b); };
      this.off = low('off', this.clock - d.t, 1); if (d.pt) { const x = this.clock - d.pt - d.ph; if (x > 0 && x < 3) this.rt = low('rt', x, 2); } this.pt = d.t; this.pc = this.clock; /* he still lies there and I am up already: his old place means nothing */ if (!d.w || this.down > 0) this.last = d; if (!this.host) { this.s.lid = d.lid; this.s.at = d.at; this.s.sec = d.sec; this.gap = d.gap; } }
  }
  // what both hear of: a danger begins, a crash, a stumble, ends swapped
  on(e) {
    const s = this.s; this.out.push(e);
    if (e.k === 'tired' && this.d?.k === 'hound') this.d.t = Math.max(this.d.t, this.d.w); if (e.k === 'free') this.d = null; if (e.k === 'd') this.dl = e.id; if (e.k === 'd') this.d = { ...e, k: e.d, t: 0, still: 0 };
    if (e.k === 'crash') { if (!this.host) { s.crash = [...s.crash.slice(0, e.c - 1), e.x]; } if (!this.down) this.fall(e.x.why); this.to = e.to; if (e.lead !== undefined) s.lead = e.lead; this.d = null; this.gap = 99; }
    if (e.k === 'put') { this.q = e.q; this.d = null; this.gap = 99; this.put(e.at); } if (e.k === 'lead') { s.lead = e.lead; s.turned = e.turned; }
  }
  fall(why) { this.down = DOWN; this.to = undefined; this.out.push({ k: 'fall', why }); this.b.fx = this.b.vx; this.b.fz = this.b.vz; this.b.vx = this.b.vz = 0; }
  // something got me. Shown here at once; the host makes it count
  mine(why, item) { if (this.down || this.safe > 0 || this.s.ph !== 'run') return; const e = { n: this.s.run, c: this.s.crash.length, why, who: this.me, item }; if (why === 'stone') { this.b.trip = .7; this.safe = .7; this.out.push({ k: 'trip' }); } else if (!this.host) this.fall(why); if (this.host) this.hit(e); else this.send('h', e); }
  hit({ why, who, item, c }) {
    const s = this.s; if (s.ph !== 'run' || c !== s.crash.length) return; if (why === 'free') { if (this.d?.k === 'cling') this.tell({ k: 'free', who }); return; } if (why === 'stone') { s.bumps++; s.lid += .3; this.gap -= 2.5; this.tell({ k: 'bump', who }); if (s.lid >= 1) this.hit({ why: 'lid', who, c }); return; }
    const it = this.way.items[item]; let to = s.at - 6; if (why === 'branch' || why === 'pit') to = it.s - 11; else if (why === 'hole') to = GRAVE - 9; else if (why !== 'lid' && why !== 'apart' && this.dl !== undefined) to = this.way.items[this.dl].s - 3;
    // back before the danger, and it comes again. No lives left: back to the gate, or to the start
    const first = s.turned ? this.way.turn + 7 : 4, lost = why !== 'hole' && --s.lives <= 0; if (lost) { s.lives = lives(s.hard); to = first; } for (let k = 0; k < 4; k++) for (const b of this.way.still) { if (b.k === 'fork' ? to > b.s - 3 && to < b.s + FORK + 2 : Math.abs(b.s - to) < 3) to = b.s - (b.k === 'fork' ? 5 : 3.1); } to = Math.max(first, to); if (!s.turned) to = Math.min(to, this.way.turn - 2);
    s.crash.push({ why, who }); s.lid = 0; if (why === 'hound') { const t = (this.tries ??= {}); t[this.dl] = Math.min(4, (t[this.dl] || 0) + 1); } s.next = this.way.items.findIndex((i) => i.s > to); if (s.next < 0) s.next = this.way.items.length; s.at = to; /* both get up at their proper ends, also when they had run round each other */ const lead = s.turned ? 1 - s.lead0 : s.lead0; this.tell({ k: 'crash', c: s.crash.length, x: { why, who }, to, lost, lead }); this.push();
  }
  // where the brother should be now
  guess() {
    const d = this.last; if (!d) return null; const age = Math.min(.45, this.clock - this.off - d.t + this.rtt / 2), b = { x: d.x, z: d.z, vx: d.vx, vz: d.vz, yaw: d.y, duck: d.d, trip: d.tr || 0, hunt: this.d?.k === 'hound' }, i = { f: d.f, r: d.r, run: d.u, duck: d.k }; for (let t = age; t > 1e-4 && !d.w; t -= DT * 2) move(b, i, d.e, Math.min(DT * 2, t)); return b;
  }
  step() {
    const b = this.b, s = this.s, W = this.way, dt = DT, i = this.now = { ...this.input }; this.clock += dt; if (this.rt !== undefined) this.rtt = this.rt; if (!this.ready) return;
    if (this.down > 0) { this.down -= dt; if (this.down <= 0) { if (this.to === undefined && (this.waited = (this.waited || 0) + dt) > 2) this.to = s.at; if (this.to === undefined) this.down = 1e-6; else { this.waited = 0; this.put(this.to); } } this.net(); return; }
    this.safe -= dt; b.trip -= dt;
    // nobody runs bent down for long: after a while he has to stand up, and the key must be let go first
    if (this.rest > 0) { if (!i.duck) this.rest -= dt; i.duck = false; } else if (i.duck && s.ph === 'run' && Math.hypot(b.vx, b.vz) > 1) { this.low = (this.low || 0) + dt; if (this.low > HOLD) { this.low = 0; this.rest = .3; i.duck = false; this.out.push({ k: 'up' }); } } else if (!i.duck) this.low = 0;
    const h = this.him, g = this.guess(); if (g) { const far = Math.hypot(g.x - h.x, g.z - h.z); if (far > 3.5) Object.assign(h, { x: g.x, z: g.z }); /* a spring pulls his picture to where he should be, so that a wrong guess never shows as a jerk */ let ax = (g.x - h.x) * 70 + (g.vx - h.vx) * 17, az = (g.z - h.z) * 70 + (g.vz - h.vz) * 17; const n = Math.hypot(ax, az), q = n > 22 ? 22 / n : 1; h.vx += ax * q * dt; h.vz += az * q * dt; h.x += h.vx * dt; h.z += h.vz * dt; h.duck += (g.duck - h.duck) * .25; h.yaw += turn(g.yaw - h.yaw) * .2; h.s = W.find(h.x, h.z, h.s).s; }
    const dx = h.x - b.x, dz = h.z - b.z, dist = Math.hypot(dx, dz) || 1e-3; this.e = dist - D0; b.yaw = turn(b.yaw + turn(Math.atan2(dx, -dz) - b.yaw) * (1 - Math.exp(-dt / .2)));
    b.hunt = this.d?.k === 'hound'; if (s.ph === 'run') move(b, i, this.e, dt); else { b.vx *= .8; b.vz *= .8; b.duck += ((i.duck ? .6 : 0) - b.duck) * .1; }
    // no closer than the coffin allows: you stop, you are never thrown back
    if (dist < 2) { const ux = dx / dist, uz = dz / dist, v = b.vx * ux + b.vz * uz, hv = Math.max(0, h.vx * ux + h.vz * uz); if (v > hv) { b.vx -= ux * (v - hv); b.vz -= uz * (v - hv); b.x -= ux * (v - hv) * dt; b.z -= uz * (v - hv) * dt; } }
    /* pushed into each other all the same (a slow line): both step back, softly */ if (dist < 1.8 && s.ph === 'run') { const q = Math.min(1.5, (1.8 - dist) * 4) * dt; b.x -= dx / dist * q; b.z -= dz / dist * q; }
    const was = b.s; Object.assign(b, W.find(b.x, b.z, b.s)); this.walls(b, was); if (s.ph === 'run') this.dangers(b, was, dt); if (this.host && s.ph === 'run' && !(this.down > 0)) this.rule(dt); this.net();
  }
  walls(b) {
    const W = this.way, s = this.s; let l = b.l, q = b.s; const w = W.half(q) - .3; l = clamp(l, -w, w); q = clamp(q, 1, s.turned ? LEN - 4 : W.turn + 1.7);
    /* ends are swapped at the gate only: anywhere else nobody slips past the other by mistake */ if (this.him && s.ph === 'run' && (s.turned || q < W.turn - 10)) { const k = s.lead === this.me ? 1 : -1, short = 1.1 - (q - this.him.s) * k; if (short > 0) q += k * Math.min(short, .05); }
    for (const f of W.still) if (f.k === 'fork' && q > f.s - .3 && q < f.s + FORK + .3 && Math.abs(l) < ISLE + .3) { if (b.s > f.s && b.s < f.s + FORK && (q - f.s > .5) && (f.s + FORK - q > .5)) l = (l < 0 ? -1 : 1) * (ISLE + .3); else if (Math.abs(l) < .75 && (q < f.s + 1 || q > f.s + FORK - 1)) { q = q < f.s + 1 ? f.s - .3 : f.s + FORK + .3; /* pushing into the thicket: he slips off to one side, so nobody gets stuck */ if (this.input.f) l += (l < 0 ? -1 : 1) * 2 * DT; } else l = (l < 0 ? -1 : 1) * (ISLE + .3); }
    const dl = l - b.l, dq = q - b.s, h = W.at(b.s).h, off = (d, x, z) => { if (!d) return; b.x += x * d; b.z += z * d; const v = (b.vx * x + b.vz * z) * Math.sign(d); if (v < 0) { b.vx -= x * v * Math.sign(d); b.vz -= z * v * Math.sign(d); } }; off(dl, Math.cos(h), Math.sin(h)); off(dq, Math.sin(h), -Math.cos(h)); b.s = q; b.l = l;
  }
  // my own player against what stands or comes here, as this screen shows it
  dangers(b, was, dt) {
    const W = this.way; for (const it of W.still) { if (Math.abs(it.s - b.s) > 20) continue;
      if (it.k === 'branch') { const c = this.seen; if ((was - it.s) * (b.s - it.s) <= 0 && was !== b.s && !c['b' + it.id]) c['b' + it.id] = { t: .3 + .1 * Math.min(4, this.hits?.[it.id] || 0), ok: b.duck > .45 }; const x = c['b' + it.id]; if (x && !x.done) { x.t -= dt; if (b.duck > .45) x.ok = true; if (x.ok || x.t <= 0) { x.done = true; if (!x.ok) { const h = (this.hits ??= {}); h[it.id] = (h[it.id] || 0) + 1; this.mine('branch', it.id); } else this.out.push({ k: 'under' }); } } }
      if (it.k === 'stones' && Math.abs(b.s - it.s) < .5) for (const l of stones(it)) if (Math.hypot(b.s - it.s, b.l - l) < .5) this.mine('stone', it.id);
      if (it.k === 'fork' && b.s > it.s + 4 && b.s < it.s + 8 && b.l * it.safe < -ISLE) this.mine('pit', it.id); }
    if (this.s.turned && Math.abs(b.s - GRAVE) < .8 && Math.abs(b.l) < .5) this.mine('hole');
    const d = this.d, i = this.now; if (!d) return; d.t += dt; const going = Math.hypot(b.vx, b.vz) > .7 || this.input.f && Math.hypot(b.vx, b.vz) > .3;
    if (d.k === 'watch' || d.k === 'knock' && !d.lie) { if (d.t > d.w + .3 && d.t < d.w + d.len && going) this.mine(d.k); }
    /* it sits on my back and only he sees on which side: that way, and it falls off. The wrong way, or too late, and it bites */ if (d.k === 'cling' && d.who === this.me && !d.done && d.t > .5) { const r = i.r * d.side; d.good = Math.max(0, (d.good || 0) + (r > 0 ? dt : -dt * .5)); d.ill = Math.max(0, (d.ill || 0) + (r < 0 ? dt : -dt * .5)); if (d.good > .55) { d.done = true; const e = { n: this.s.run, c: this.s.crash.length, why: 'free', who: this.me }; if (this.host) this.hit(e); else { this.send('h', e); this.out.push({ k: 'loose' }); } return; } if (d.ill > .55 || d.t > d.w) { d.done = true; this.mine('cling'); } }
    if (d.k === 'fly') { if (d.t > d.w - .08 && d.t < d.w + .34 && b.duck > .45) d.ok = true; if (d.t > d.w + .34 && !d.ok && !d.done) { d.done = true; this.mine('fly'); } }
    if (d && this.d && d.t > d.w + d.len + .9 && d.k !== 'hound') this.d = null; if (d.k === 'hound' && d.t > d.w + 1.2) this.d = null;
  }
  // host: lid, swapped ends, new dangers, the one who chases, the grave
  rule(dt) {
    const s = this.s, b = this.b, h = this.him, L = this.last, W = this.way; s.sec += dt; const live = L && this.clock - this.off - L.t < .6; s.at = (b.s + h.s) / 2; const v = Math.hypot(b.vx, b.vz), hv = Math.hypot(h.vx, h.vz);
    // too far apart only counts when BOTH screens show it: what the delay alone does is on one screen only
    const far = live && !this.down ? Math.min(this.e, L.e) : 0; // it opens while somebody pulls away, never while one comes closer; and only after they had the time to see it and to answer, which is longer on a slow line
    const open = far > FAR && (this.input.f < 0 || L.f < 0), gr = Math.min(.6, this.rtt); this.farT = clamp((this.farT || 0) + (open ? dt : -2 * dt), 0, 2 + gr); const late = this.farT > .5 + gr * 1.3; this.far = open && late ? far : 0;
    if (this.safe <= 0) { if (this.far) s.lid += (.22 + (far - FAR) * .55) * dt; else s.lid += v > 4.4 && hv > 4.4 ? .035 * dt : v < .3 && hv < .3 ? -.14 * dt : -.05 * dt; s.lid = Math.max(0, s.lid); if (this.far && far > RIP + gr) return this.hit({ why: 'apart', who: -1, c: s.crash.length }); if (s.lid >= 1) return this.hit({ why: 'lid', who: -1, c: s.crash.length }); }
    const df = b.s - h.s, lead = Math.abs(df) < 1.4 ? s.lead : df > 0 ? this.me : 1 - this.me; if (lead !== s.lead) { const gate = !s.turned && lead !== s.lead0 && s.at > W.turn - 9; this.tell({ k: 'lead', lead, turned: s.turned || gate, gate }); if (gate) s.lives = lives(s.hard); this.push(); }
    if (!s.turned && s.at > W.turn - 6 && s.lead !== s.lead0) { this.tell({ k: 'lead', lead: s.lead, turned: true, gate: true }); s.lives = lives(s.hard); this.push(); }
    const it = W.items[s.next]; if (it && s.at > it.s - 1 && this.safe <= 0) { if (['branch', 'stones', 'fork', 'turn'].includes(it.k)) s.next++; else if (!this.d) { s.next++; const w = Math.max(1.95, 2.65 - s.hard * .2) + Math.min(.9, this.rtt * 1.5); const o = { k: 'd', d: it.k, id: it.id, w, len: 2, ahead: !!it.ahead }; if (it.k === 'knock') { o.lie = !!it.lie; o.w = w + .7; o.len = 1.7; } if (it.k === 'cling') { o.who = it.rear ? 1 - s.lead : s.lead; o.side = it.side; o.w = 5.2 - s.hard * .4 + Math.min(.8, this.rtt * 1.5); o.len = .3; } if (it.k === 'fly') o.len = .5; if (it.k === 'hound') { o.w = 8.5; o.len = 1; this.gap = (s.run > 1 ? 5.8 : 6.3) + this.rtt * 3.6 + (this.tries?.[it.id] || 0) * 2.5; /* a little more room each time it got them here */ this.gapMax = this.gap + 2.5; } this.tell(o); } }
    const d = this.d; if (d?.k === 'hound') { const u = this.way.at(s.at).h, vs = ((b.vx + h.vx) * Math.sin(u) - (b.vz + h.vz) * Math.cos(u)) / 2; this.gap += (vs - (4.78 + s.hard * .04)) * dt; this.gap = Math.min(this.gap, this.gapMax || 11); if (d.t < d.w && W.still.some((f) => f.k === 'fork' && f.s - s.at < 15 && f.s > s.at - 2)) this.tell({ k: 'tired' }); /* she comes: it lets go, one thing at a time */ if (d.t > d.w) this.gap += 6 * dt; if (this.gap <= .6) return this.hit({ why: 'hound', who: 1 - s.lead, c: s.crash.length }); } else this.gap = 99;
    if (d?.k === 'knock' && d.lie && d.t > d.w && d.t < d.w + d.len) { /* a lie: he pushes the lid up for as long as not both of them really run */ const slow = Math.min(v, hv); if (slow < 3.9) { s.lid += (slow < 1.5 ? .64 : .3 + s.hard * .03) * dt; /* who stands loses a life, who only jogs on sees the lid come up */ d.still += dt; if (s.lid >= 1) return this.hit({ why: 'lie', who: -1, c: s.crash.length }); } }
    if (s.turned && Math.abs(s.at - GRAVE) < 1 && b.duck > .8 && h.duck > .8 && v < 1 && hv < 1 && Math.abs(b.l + this.way.find(h.x, h.z, h.s).l) < 2.6) { s.ph = 'end'; s.at = GRAVE; s.lid = 0; this.out.push({ k: 'end' }); this.push(); }
  }
  net() {
    if (++this.nn % 2) return; const b = this.b, i = this.down > 0 || this.s.ph !== 'run' ? { f: 0, r: 0 } : this.now || this.input, o = { n: this.s.run, c: this.s.crash.length, q: this.q, t: r3(this.clock), x: r3(b.x), z: r3(b.z), vx: r3(b.vx), vz: r3(b.vz), y: r3(b.yaw), d: r3(b.duck), f: i.f, r: i.r, u: i.run ? 1 : 0, k: i.duck ? 1 : 0, e: r3(this.e || 0), tr: r3(Math.max(0, b.trip)), w: this.down > 0 ? 1 : 0, pt: this.pt, ph: r3(this.clock - (this.pc || 0)) };
    if (this.host) Object.assign(o, { lid: r3(this.s.lid), at: r3(this.s.at), sec: r3(this.s.sec), gap: r3(this.gap) }); this.fast('b', o);
  }
}
