// DOUBLE BOUNCE: two gymnasts on two PCs. No DOM, no three.js: main.js draws it, rules-check.mjs plays it in node.
// All contact with physics.js, tricks.js and pilot.js is in class Floor.
//
// MINE is simulated here, now, by my keys. HIS arrives 30 times a second, stamped with his clock; his body is carried on
// from the newest state to this very moment (a flight is exact physics) and corrected softly. Only what is older than
// AHEAD ms is not guessed: on a slow line he is shown that much late. Each lives in a World of his
// own: his late picture can never push my bed. On a shared bed the drawn sheet is both sheets together (class Blend).
// THE DOUBLE BOUNCE on a shared bed: both touch-downs are known in real time, before they happen (a flight is a parabola).
// launch() rates how well they fell together; anything between "together in truth" and "together on the launcher's
// screen" is perfect. The flyer's PC decides, throws him, and tells the other, who shouts the same thing.
import { World } from './physics.js'; import { Judge, nameOf } from './tricks.js'; import { Pilot, MOVES } from './pilot.js';
import * as R from './rules.js'; import * as M from './modes.js'; import * as MM from './mode-more.js'; import * as D from './ladder.js'; import { launch } from './beat.js'; Object.assign(MOVES, D.EXTRA);
const clamp = R.clamp, G = 9.81, PI = Math.PI;

// ------------------------------------------------------------ clocks and the late picture
// how far his clock is from mine: the quickest of the last pings tells it best
export class Clock {
  constructor() { this.reset(); } reset() { this.l = []; this.off = null; this.rtt = 0; }
  pong(t0, his, now) {
    const rtt = now - t0; if (rtt < 0 || rtt > 5000) return;
    this.l.push([rtt, his - (t0 + now) / 2]); if (this.l.length > 24) this.l.shift();
    let b = this.l.reduce((a, c) => (c[0] < a[0] ? c : a));
    if (this.l.length >= 3 && this.l.slice(-3).every((x) => Math.abs(x[1] - b[1]) > 250)) { this.l = this.l.slice(-3); b = this.l.reduce((a, c) => (c[0] < a[0] ? c : a)); }
    this.off = this.off === null || Math.abs(this.off - b[1]) > 60 ? b[1] : this.off + (b[1] - this.off) * .3; this.rtt = b[0];
  }
  guess(his, now) { if (this.off === null) this.off = his - now + 40; }                                    // before the first answer
  mine(his) { return his - (this.off || 0); }
}
const QUAT = 3, TAIL = 14;      // in gym.state(): where the root rotation stands, and how many last numbers are flags
export function mixState(a, b, k) {
  if (a.length !== b.length) return k < .5 ? a : b; const o = new Array(a.length), n = a.length - TAIL; let d = 0; for (let i = 0; i < 4; i++) d += a[QUAT + i] * b[QUAT + i]; const s = d < 0 ? -1 : 1; d = Math.min(1, Math.abs(d));
  const w = Math.acos(d), q = Math.sin(w), ka = q > 1e-4 ? Math.sin((1 - k) * w) / q : 1 - k, kb = (q > 1e-4 ? Math.sin(k * w) / q : k) * s; let l = 0; for (let i = QUAT; i < QUAT + 4; i++) { o[i] = a[i] * ka + b[i] * kb; l += o[i] * o[i]; } l = 1 / Math.sqrt(l || 1);
  for (let i = 0; i < a.length; i++) if (i >= QUAT && i < QUAT + 4) o[i] *= l; else o[i] = i < n ? a[i] + (b[i] - a[i]) * k : a[i]; return o;
}
export const AHEAD = 180;
export class Track {
  constructor() { this.reset(); } reset() { this.b = []; this.late = 40; this.tr = []; this.last = 0; this.was = null; }
  push(p, mine, now, raw = mine) {
    const last = this.b[this.b.length - 1];
    if (last) {
      if (raw <= last.raw) { if (now - this.last < 1500) return; this.b = []; this.tr = []; this.was = null; }
      else if (mine <= last.at || Math.abs(mine - last.at - (raw - last.raw)) > 40) {
        const shift = (mine - last.at) - (raw - last.raw);
        if (Math.abs(shift) > 1000 || now - this.last > 1500) { this.b = []; this.tr = []; this.was = null; }
        else { for (const x of this.b) x.at += shift; this.tr = this.tr.map((d) => d - shift); }
      }
    }
    this.tr.push(now - mine); if (this.tr.length > 45) this.tr.shift();
    if (this.b.length && mine <= this.b[this.b.length - 1].at) return;
    this.b.push({ at: mine, raw, ...p }); if (this.b.length > 24) this.b.shift(); this.last = now;
  }
  get(now, dt) {
    if (!this.b.length) return null; const want = clamp([...this.tr].sort((a, b) => a - b)[Math.floor(this.tr.length * .85)] + 34 - AHEAD, 0, 420); this.late += clamp(want - this.late, -(40 + Math.max(0, this.late - want) * 2) * dt, 160 * dt); const t = now - this.late, b = this.b; let i = b.length - 1; while (i > 0 && b[i].at > t) i--; const a = b[i], c = b[i + 1];
    if (!c || t <= a.at) { const same = this.was === a; this.was = a; return { p: a, s: a.s, age: clamp((t - a.at) / 1000, 0, 9), same }; } this.was = null; return { p: a, s: mixState(a.s, c.s, (t - a.at) / (c.at - a.at)), age: 0 };
  }
}
// ------------------------------------------------------------ the double bounce
export { launch };
export const BOOST = .95, CAP = 10.2;                                                       // share of the launcher's energy; fastest throw (m/s) on Earth
export const thrown = (v, vl, q, cap = CAP) => Math.max(v, Math.min(cap, Math.sqrt(v * v + BOOST * q * vl * vl)));

// the drawn sheet of a shared bed: near each pair of feet his own sheet, between them a mix
export class Blend {
  constructor(a, b, y) { Object.assign(this, { a, b, x: a.x, z: a.z, nx: a.nx, nz: a.nz, h: new Float32Array(a.h.length).fill(y), y, w: 4.3, d: 2.15, k: [0, 0] }); }
  mix(gy) {
    const { a, b, nx, nz, h, y } = this, P = gy.map((g, i) => { this.k[i] += ((g && g.phase !== 'air' ? 1 : .02) - this.k[i]) * .35; return g ? [g.centre[0] + g.home - this.x, g.centre[1]] : [0, 0]; });
    for (let i = 0; i < nx; i++) { const x = (i / (nx - 1) - .5) * this.w; for (let j = 0; j < nz; j++) { const o = i * nz + j, z = (j / (nz - 1) - .5) * this.d, p = a.h[o] - y, q = b.h[o] - y, ra = (x - P[0][0]) ** 2 + (z - P[0][1]) ** 2 + .03, rb = (x - P[1][0]) ** 2 + (z - P[1][1]) ** 2 + .03, wa = this.k[0] / (ra * ra), wb = this.k[1] / (rb * rb); h[o] = y + (p * wa + q * wb) / (wa + wb); } }
  }
}

// ------------------------------------------------------------ the floor: beds, both gymnasts, my tricks
// left on the keys is a BACK somersault only while he faces right: after a half twist it is the other way round
export const facing = (name, face) => { const m = MOVES[name]; return m && face < 0 && m.dir ? { name, ...m, dir: -m.dir } : name; };
export class Floor {
  constructor(me, { assist = .75 } = {}) { this.me = me; this.assist = assist; this.skill = {}; this.keys = { push: false, tuck: false, pike: false, straight: false, left: false, right: false, reset: false }; this.taps = 0; this.auto = false; this.out = []; this.st = null; this.good = 0; }
  // new beds: both start on their feet
  stage(st, skill) {
    this.st = st; this.skill = skill; this.gv = st.g || G; this.up = this.gv < 9 ? 1.2 : undefined; const one = st.beds.length === 1; this.shared = one; const put = (i) => { const x = one ? 0 : st.beds[i], w = new World({ beds: [{ x, z: 0 }], gravity: st.g || G }), g = w.add({ id: i, assist: this.assist, skill: { ...skill } }); g.spot = one ? (i ? .95 : -.95) : x; g.place = { x: g.spot, z: 0 }; g.info.home = g.spot; g.stand(undefined, undefined, this.up); return [w, g]; };
    [this.w, this.g] = put(this.me); [this.hw, this.hg] = put(1 - this.me); this.J = new Judge(this.me); this.pilot = null; this.touches = []; this.his = []; this.period = 1.2; this.push = 0; this.hisLeft = null; this.vt = 0; this.db = null; this.popped = -1;
    const y = 1.15; this.blend = one ? new Blend(this.me ? this.hw.beds[0] : this.w.beds[0], this.me ? this.w.beds[0] : this.hw.beds[0], y) : null; this.beds = one ? [this.blend] : this.me ? [this.hw.beds[0], this.w.beds[0]] : [this.w.beds[0], this.hw.beds[0]]; this.gyms = this.me ? [this.hg, this.g] : [this.g, this.hg]; this.fresh = true;
  }
  again() { this.g.stand(undefined, undefined, this.up); this.J.reset(); this.pilot = null; this.touches = []; this.his = []; this.hisCall = ''; this.fresh = true; }
  level(skill) { this.skill = skill; Object.assign(this.g.skill, skill); this.g.assist = this.assist; }
  show(move) { this.pilot = new Pilot(this.g, 'perfect'); this.pilot.want(facing(move, this.g.info.face)); this.demo = 2; }
  // one 1/60 s; now: ms on my clock at this step;  track: his states;  late: how far behind I see him (s)
  step(now, his) {
    const { g, w, keys: k, st } = this, u = g.input, f = g.info; this.now = now;
    if (this.pilot) { this.pilot.step(); D.help(this.pilot, f, u); if (this.pilot.stage === 'done' && !this.pilot.move) { this.pilot = null; this.demo = 1; this.out.push({ k: 'shown' }); } this.taps = 0; }
    else { u.push = this.auto ? this.autoPush(f) : k.push; u.tuck = k.tuck; u.pike = k.pike; u.straight = k.straight; this.early(f, k, u); u.lean = this.load(f, (k.right ? 1 : 0) - (k.left ? 1 : 0)); u.twist += this.taps; this.taps = 0; u.reset = k.reset; }
    if (this.push) { const a = Math.abs(this.push) < .4 ? this.push : this.push * .45; g.kick(a); this.push -= a; }
    w.step60(); const ev = w.events.splice(0), sec = (e) => now / 1000 - (w.t - e.t);
    for (const e of ev) {
      if (e.k === 'land') { const at = sec(e) - .036; if (this.touches.length) this.period = clamp(at - this.touches[this.touches.length - 1].at, .4, 2.6); this.touches.push({ at, v: e.speed }); if (this.touches.length > 4) this.touches.shift(); this.db = null; this.out.push({ k: 'touch', at, flight: e.flight, part: e.part, bad: e.bad || 0, v: e.speed, x: e.x, d: this.late }); }
      else if (e.k === 'leave') { if (this.demo === 1) this.demo = 0; this.leave(e, sec(e)); }
      else if (e.k === 'push') this.out.push({ k: 'push', q: e.q });
      else if (e.k === 'crash') { this.pilot = null; this.out.push({ k: 'crash', where: e.where, at: sec(e) }); } else if (e.k === 'spring') this.out.push({ k: 'spring' }); else if (e.k === 'up') this.out.push({ k: 'up' });
    }
    for (const t of this.J.step(f, ev)) if (t.fell && t.k === 'fell') this.out.push({ k: 'fell' }); else { const { split, of, ...r } = t; this.out.push({ ...r, k: 'trick', at: this.touches.length ? this.touches[this.touches.length - 1].at : now / 1000, d: this.late }); }
    const top = st.high?.[this.me]; if (top && f.phase === 'air' && f.height >= top && this.popped !== st.pk) { this.popped = st.pk; this.out.push({ k: 'pop', i: st.pi }); }
    // his gymnast, a moment late
    if (his) { this.late = his.late / 1000; if (!his.same) this.hg.feed(his.s, clamp(his.age, 0, .2)); this.hw.step60(); this.hw.events.length = 0; this.hisCall = his.age > .35 ? '' : his.p.c || ''; } else { this.hisCall = ''; if (this.hg.puppet === false) { this.hw.step60(); this.hw.events.length = 0; } } // old news is no news: no name over his head
    if (this.blend) this.blend.mix(this.gyms.map((x) => { x.info.home = x.spot; return x.info; }));
  }
  // letting go a little too soon is forgiven for his first ten somersaults: he stays small until the moment is there (never on Nasty)
  early(f, k, u) { const h = k.tuck ? 'tuck' : k.pike ? 'pike' : ''; if (h || f.phase !== 'air' || k.straight) { this.small = f.phase === 'air' ? h : ''; return; } if (!this.small || !this.help || this.good > 9) return; const o = this.open(); if (o && o.bent && o.x > .012 && o.x < this.help) u[this.small] = true; else this.small = ''; }
  // low flights: a beginner's tap goes on by itself until it is enough for one whole turn, and holding on never becomes too much
  load(f, l) {
    if (f.phase !== 'bed') { this.held = 0; this.lean = 0; return l; } const help = this.help && !this.st.lp && f.next * Math.sqrt(this.gv / G) < 1.35, need = .28; if (!help) { if (l) this.held = (this.held || 0) + 1 / 60; return l; }
    if (l) this.lean = l; else if (!(this.good < 3 && f.next > .7)) this.lean = 0; if (!this.lean) return 0; this.held = (this.held || 0) + 1 / 60; return this.held > need ? 0 : this.lean;
  }
  autoPush(f) { if (f.phase !== 'bed') { this.vt = 0; return false; } this.vt = Math.min(this.vt, f.vy); return f.vy > this.vt * .55; }
  // he told me: his real touch-down, or how long he still flies
  heard(at, v) { this.his.push({ at, v }); if (this.his.length > 1) this.hisPeriod = clamp(at - this.his[this.his.length - 2].at, .4, 2.6); if (this.his.length > 4) this.his.shift(); this.hisLeft = null; }
  ahead(at, left, vy) { this.hisLeft = left > 0 ? { at: at + left, v: Math.abs(vy - this.gv * left) } : null; }
  // his touch-down nearest to a moment, real or still to come
  near(t) { let b = null; for (const x of [...this.his, this.hisLeft]) if (x && (!b || Math.abs(x.at - t) < Math.abs(b.at - t))) b = x; return b; }
  leave(e, at) {
    const me = this.touches[this.touches.length - 1], { st } = this; this.out.push({ k: 'leave', at, v: e.v, pushed: e.pushed, H: e.H, part: e.part }); if (!me) return; if (M.leave(this, e, me)) return;
    if (this.shared && st.fly >= 0) {
      const o = this.near(me.at); if (!o || Math.abs(o.at - me.at) > .7) return;
      if (st.fly === this.me) { const dt = o.at - me.at, q = launch(dt, this.hisLate || this.late || .1), v = thrown(e.v, Math.min(o.v, 9), q, this.gv < 9 ? 6.8 : CAP), dh = (v * v - e.v * e.v) / (2 * this.gv); if (q > .12) this.push = v - e.v; this.out.push({ k: 'db', q: Math.round(q * 100) / 100, dh: Math.round(dh * 10) / 10, off: Math.round(dt * 100) / 100 }); }
      else { const q = launch(me.at - o.at, this.late || .1); if (q > .12) this.push = -e.v * (1 - Math.sqrt(1 - .6 * q)); }
    } else if (st.nudge && e.part === 'feet') {                                            // both drift a little towards the same beat (never on Nasty)
      const last = this.his[this.his.length - 1]; if (!last) return; const mine = at + 2 * e.v / this.gv; let t = this.hisLeft && this.hisLeft.at > at ? this.hisLeft.at : last.at + (this.hisPeriod || 1.2); const d = t - mine; if (Math.abs(d) < .4) this.push = clamp(d * this.gv / 2 * .5, -st.nudge, st.nudge);
    }
  }
  packet() { const i = this.g.info; return { s: this.g.state(3), l: i.phase === 'air' ? Math.round(i.left * 1000) / 1000 : 0, v: Math.round((i.vy || 0) * 100) / 100, c: this.call(), d: Math.round((this.late || 0) * 1000) / 1000 }; }
  // the name of the trick while it grows
  call() {
    const i = this.g.info, f = this.J.f; if (i.phase !== 'air' || !f) return ''; const n = Math.floor(Math.abs(i.som) + .38), h = Math.round(Math.abs(i.twist) * 2 - .1), tw = h ? ['', 'half', 'full', '1½', 'double', '2½', 'triple'][Math.min(6, h)] : '', back = i.som * f.face > 0; let s = '';
    if (!n) s = h ? tw + ' twist' : i.hip > 1.2 && i.flight > .15 ? (i.knee > 1.1 ? 'Tuck' : i.shape === 'pike' ? 'Pike' : '') : '';
    else { s = [back ? 'Back' : h === 1 ? 'Barani' : h === 3 ? 'Rudy' : h === 5 ? 'Randy' : 'Front', 'Double', 'Triple', 'Quad'][Math.min(4, n) - 1]; if (n > 1) s += h ? '... ' + (f.split[0] < 1 && f.split.length ? (h === 1 ? 'half-in' : 'full-in') : (h === 1 ? (back ? 'half-out' : 'Barani out') : tw + ' out')) : (Math.abs(i.som) < n - .05 ? '...' : back ? ' back' : ' front'); else if (h && s === 'Back' || s === 'Front' && h) s += ' ' + tw; else if (!h && Math.abs(i.som) > .8) s += ' somersault'; }
    return s;
  }
  // when to open: seconds until the open body will just arrive on its feet (below 0: now, or late); null when nothing turns
  open() {
    const i = this.g.info, H = Math.abs(i.L[2]), sp = Math.abs(i.spin); if (i.phase !== 'air' || H < 10 || i.left < .08) return null; const slow = H / 8.2, t = Math.abs(i.som) * 2 * PI, T = i.left, back = i.som * (this.J.f?.face || 1) > 0, sw = Math.max(0, sp - slow) * .085; let n = Math.max(1, Math.ceil((t + sw + slow * T - .7) / (2 * PI))); const end = 2 * PI * n - (back ? .38 : .3), x = (end - t - sw - slow * (T + .01)) / Math.max(1.5, sp - slow);
    return { x, n, bent: i.hip > 1.15 || i.shape === 'tuck' || i.shape === 'pike', T };
  }
}

// ------------------------------------------------------------ the session: rules on the host, messages, pause and return
// save(state) is called on both PCs. fx: [name, data, sure] for the view, taken with take().
export class Session {
  constructor({ net, now, mode = 'normal', lesson = false, resume = null, save = () => {} }) {
    this.net = net; this.now = now; this.host = net.isHost; this.me = net.me; this.save = save; this.clock = new Clock(); this.track = new Track(); this.fx = []; this.late = []; this.away = false; this.wait = 1.2; this.s = null; this.n = 0; this.t = now(); this.dirty = true; this.pend = []; this.saveT = 0; this.pingT = 0; this.sentT = 0; this.sid = 0; this.stateT = this.t; this.askT = this.t; this.helloT = this.t;
    if (this.host) { this.s = resume && resume.v === 1 ? R.revive(resume) : R.newRun({ mode, lesson }); if (resume) this.s.mode = mode; this.night(); } this.floor = new Floor(this.me, { assist: R.TUNE[mode].assist }); if (this.host) this.fit();
    net.on('g', (p) => { const t = now(); this.clock.guess(p.t, t); if (p.id !== this.sid) return; const at = this.clock.mine(p.t); this.track.push({ s: p.s, c: p.c }, at, t, p.t); this.floor.ahead(at / 1000, p.l, p.v); this.floor.hisLate = p.d; });
    net.on('pi', (t) => net.fast('po', [t, now()])); net.on('po', ([a, b]) => this.clock.pong(a, b, now()));
    net.on('ev', (e) => this.heard(e)); net.on('act', (a) => { if (this.host) this.doAct(1 - this.me, a); });
    net.on('s', (m) => { if (this.host) return; const first = !this.s; this.s = m.s; this.stateT = now(); this.wait = Math.max(this.wait, m.w); this.away = false; this.fit(); if (first) this.fx.push(['joined', {}]); }); net.on('e', (l) => { for (const [k, d] of l) this.show(k, d); });
    net.on('hello', () => { net.seqIn = {}; if (!this.host) return; const t = now(); if (this.away || t - this.helloT > 1500) this.back(); this.helloT = t; this.dirty = true; this.flush(); });
    net.on('sync', () => { if (!this.host) return; this.dirty = true; this.flush(); });
    net.on('@close', () => { this.away = true; this.keep(); }); net.on('@open', () => { this.clock.reset(); this.track.reset(); this.pingT = 0; this.n = 0; this.stateT = this.askT = now(); if (!this.host) { net.send('hello', 1); this.back(); } });
    if (!this.host) net.send('hello', 1);
  }
  back() { M.back(this.floor, this.host ? this.s : null); this.clock.reset(); this.track.reset(); if (this.away) { this.away = false; this.wait = 2.6; this.floor.st && this.floor.again(); this.fx.push(['back', {}]); } }
  get paused() { return this.away || !this.net.connected || !this.s; }
  fit() { const st = MM.dress(R.stage(this.s), this.s), sk = R.skills(this.s); if (st.id !== this.sid) { this.sid = st.id; this.track.reset(); this.floor.stage(st, sk); this.fx.push(['stage', st]); } else this.floor.st = st; const tu = R.TUNE[this.s.mode]; this.floor.assist = tu.assist; this.floor.help = this.s.ph === 'lesson' ? Math.max(.34, tu.early) : tu.early; this.floor.lead = this.s.ph === 'lesson' ? .24 : tu.lead; this.floor.level(sk); }
  act(a) { if (this.host) this.doAct(this.me, a); else this.net.send('act', a); }
  doAct(who, a) { const o = []; R.act(this.s, who, a, o); this.tell(o, true); }
  tell(o, dirty) { for (const x of o) if (x[0] === 'go') x[1].at = this.now() / 1000 + .5; if (o.length || dirty) { this.dirty = true; this.flush(); if (!this.net.connected) this.fit(); } if (o.length) { this.net.send('e', o); for (const [k, d] of o) this.show(k, d); } }
  night() { if (this.host) { const m = this.s.eve?.at; R.evening(this.s, Date.now()); if (!m || this.s.eve.at - m > 288e5) this.dirty = true; } }
  // what belongs to his body waits until his picture gets there
  show(k, d) { if (k === 'go') { const t = this.now(), ms = this.host ? d.at * 1000 : this.clock.off === null ? t + 450 : clamp(this.clock.mine(d.at * 1000), t, t + 1500); return void this.late.push([ms, k, d]); } const his = d.who === 1 - this.me && ['db', 'pop', 'new', 'tick', 'pass'].includes(k); this.late.push([this.now() + (his ? this.track.late * .6 : 0), k, d]); }
  heard(e) {
    const t = this.now(); if (e.at !== undefined && this.clock.off === null) this.clock.guess(e.at * 1000, t);
    const at = e.at === undefined ? t / 1000 : this.clock.mine(e.at * 1000) / 1000;
    if (this.host) this.rule(1 - this.me, { ...e, at: e.at === undefined ? 0 : at });
    M.heard(this.floor, { ...e, mine: at }); if (e.k === 'touch') { this.floor.heard(at, e.v); this.floor.hisFlight = e.flight; } this.late.push([clamp(at * 1000 + this.track.late, t, t + 1000), 'his', e]);
  }
  rule(who, e) { const o = []; if (!this.paused && this.wait <= 0) R.feel(this.s, who, e, o); const b = o.length > 0; this.tell(o, b); if (b) this.fit(); }
  // call often; runs every 1/60 s that has passed. lock: this screen draws at 60, so one step for each picture
  run(lock, before) {
    const t = this.now(); let dt = Math.min(250, t - this.t); if (dt < 0) dt = 0; if (lock && dt > 11 && dt < 23) { before?.(); this.t = t; this.tick(t); return 1; } let n = 0; while (this.t + 1000 / 60 <= t) { before?.(); this.t = Math.max(this.t + 1000 / 60, t - 250); this.tick(this.t); n++; } return n;
  }
  tick(t) {
    const dt = 1 / 60; for (let i = 0; i < this.late.length; i++) if (this.late[i][0] <= t) { const [, k, d] = this.late.splice(i--, 1)[0]; if (k === 'go') { this.floor.again(); M.go(this.floor, d, t); } this.fx.push([k, d]); }
    if (!this.host && this.net.connected && t - this.askT > 700) { if (!this.s) { this.askT = t; this.net.send('hello', 1); } else if (t - this.stateT > 2600) { this.askT = t; this.net.send('sync', 1); } }
    if (this.net.connected && t - this.pingT > (this.clock.l.length < 8 ? 120 : 900)) { this.pingT = t; this.net.fast('pi', t); }
    if (this.paused) { const F = this.floor; if (this.s && F.g) { F.step(t, null); for (const e of F.out.splice(0)) this.fx.push(['mine', e]); } return; } const F = this.floor, h = this.track.get(t, dt); if (h) h.late = this.track.late; F.step(t, h); M.body(F, t); this.n++;
    if (this.n % 2 === 0) this.net.fast('g', { t: Math.round(t * 10) / 10, id: this.sid, ...F.packet() });
    if (this.wait > 0) { this.wait -= dt; F.out.length = 0; if (this.host) this.flush(); return; }
    for (const e of F.out.splice(0)) { this.fx.push(['mine', e]); if (!['push', 'up', 'spring', 'shown', 'leave'].includes(e.k)) { if (F.demo && e.k !== 'touch') continue; const m = F.demo ? { ...e, flight: 0, bad: 1 } : e; this.net.send('ev', m); if (this.host) this.rule(this.me, m); } }
    const s = this.s; if (this.host) { const o = [], ph = s.ph; R.step(s, dt, o); this.tell(o, ph !== s.ph); this.fit(); this.flush(); } else { s.pt += dt; if (s.ph === 'play' && s.run) { s.run.t -= dt; s.run.spent += dt; } if (s.cc) s.cc.t -= dt; M.run(s, dt); }
    if (t - this.saveT > 2000) { this.saveT = t; this.night(); this.keep(); }
  }
  flush() { const t = this.now(); if (!this.dirty && t - this.sentT < 1000 || !this.net.connected) return; this.dirty = false; this.sentT = t; this.net.send('s', { w: Math.max(0, this.wait), s: this.s }); this.fit(); }
  keep() { if (this.s) this.save(this.s); }
  take() { return this.fx.splice(0); }
}
// a bot at the keys: tests and "somebody has to jump". put(keys, taps) gets what a hand would do.
export class Hands {
  constructor(se, level, rnd = Math.random, put = null) { this.se = se; this.level = level; this.r = rnd; this.fake = { info: null, input: { push: false, lean: 0, twist: 0 }, mass: 60 }; this.p = null; this.g = null; this.want = ''; this.plan = 0; se.net.on('bot', (t) => { this.plan = se.clock.mine(t); }); this.put = put || ((k, taps) => { Object.assign(se.floor.keys, k); se.floor.taps += taps; }); }
  hear(k, d, t) { if (k === 'beat') { this.near = Math.abs(d.dt) < .3; this.beatT = t; } if (k === 'ccused') this.pick = undefined; }
  step(t) {
    const F = this.se.floor; if (!F.g) return; F.good = Math.max(F.good, 12); if (this.g !== F.g) { this.g = F.g; this.fake.info = F.g.info; this.fake.world = F.g.world; this.p = new Pilot(this.fake, this.level, this.r); this.want = ''; }
    const u = this.fake.input, was = u.twist, p = this.p, w = this.order || this.wish(), i = F.g.info; if (w !== this.want || w && !p.move && p.stage !== 'go') { this.want = w; if (w && w !== 'STOP') { if (p.stage !== 'go') p.want(facing(w, i.face)); } else { p.move = null; if (p.stage !== 'go') p.stage = 'idle'; } }
    const s0 = this.se.s, T0 = s0?.ph === 'play' ? R.task(s0) : null; p.flyMax = 9; let brake = false; if (T0?.kind === 'chart') { const h = T0.list[s0.run.turn === this.se.me ? s0.run.i : s0.run.i + 1] ?? 1.5, T = Math.sqrt(8 * h / F.gv); p.flyMax = T - .05; brake = i.next > T * 1.12; } else if (T0?.kind === 'relay') p.flyMax = (MOVES[R.WANT[T0.list[s0.run.i + (s0.run.turn === this.se.me ? 0 : 1)]]?.move]?.fly || 1.2) * Math.sqrt(G / F.gv) + .1; else if (s0?.ph === 'lesson' && R.LESSON[s0.les.i].id === 'pair') p.flyMax = Math.max(.9, (F.hisFlight || 0) + .04); else if (['sync', 'final', 'catch'].includes(T0?.kind) && !T0.either) { const w = this.wish(), m = MOVES[w] || MOVES[R.WANT[T0.want]?.move], hi = T0.kind === 'catch' ? Math.sqrt(8 * (Math.max(...(T0.list[s0.run.i] || [2])) + .3) / F.gv) : 0; p.flyMax = Math.max((m?.fly || .9) * Math.sqrt(G / F.gv) + .08, hi, (F.hisFlight || 0) + .04); }
    p.step(); D.help(p, i, u); M.rival(this, u, was); if (brake && i.phase === 'bed') { u.tuck = true; u.push = false; } if (w === 'STOP' && i.phase !== 'down') { u.push = i.next < .8 && !this.high; u.tuck = !!this.high && i.phase === 'bed'; if (i.next > .8) this.high = 1; if (i.next < .45) this.high = 0; }
    const s = this.se.s; if (s?.ph === 'play' && ['sync', 'final'].includes(R.task(s).kind) && !R.task(s).either && t - (this.beatT || 0) > 2600) { this.near = false; if (this.se.me && !w && i.next > .7) u.push = false; }
    this.put({ push: !!u.push, tuck: !!u.tuck, pike: !!u.pike, straight: !!u.straight, left: u.lean < 0, right: u.lean > 0 }, u.twist - was);
  }
  wish() {
    const s = this.se.s, me = this.se.me, F = this.se.floor; if (!s) return ''; if (M.on(s)) return M.wish(this); if (s.ph === 'lesson') { const l = R.LESSON[s.les.i]; return s.les.ok[me] ? '' : l.id === 'stop' ? 'STOP' : l.want ? R.WANT[l.want].move : ''; }
    if (s.ph === 'play') { const T = R.task(s), r = s.run, slow = Math.sqrt(G / F.gv), SHOW = T.rank ? D.SHOW[T.rank] : ['Back somersault (tuck)', 'Half twist jump', 'Front somersault (tuck)', 'Full twist jump', 'Back somersault (pike)', 'Barani (straight)'];
      if (T.kind === 'echo') { if (r.want) return r.turn === me ? '' : D.moveOf(r.want) || Object.keys(MOVES).find((m) => m.toLowerCase().startsWith(r.want.name.toLowerCase())) || (r.want.name[0] === 'B' ? 'Back somersault (tuck)' : 'Half twist jump'); return r.turn === me ? SHOW[r.n % 4] : ''; }
      if (T.kind === 'score') return SHOW[(r.n + me * 3) % 6]; if (T.kind === 'final' && !r.left[me]) return ''; if (T.either) return R.WANT[T.want].move;
      if (T.kind === 'sync' || T.kind === 'final') { const f = F.g.info, t = this.se.now(), go = this.p.stage === 'go' || this.p.stage === 'load', touch = f.phase === 'air' ? t + f.left * 1000 : t, m = T.kind === 'final' ? SHOW[(r.left[me] || 0) % 3] : R.WANT[T.want].move, need = MOVES[m].fly * slow - .02;
        if (!me && !go && this.near && f.phase === 'air' && f.left > .3 && f.next > need && (F.hisFlight || 0) > need - .1 && t > this.plan + 900) { this.plan = touch; this.se.net.send('bot', touch); } if (T.kind === 'final' && (!r.left[1 - me] || r.spent > 25 && f.next > need)) return m; return go || Math.abs(touch - this.plan) < 450 && f.next > need - .1 ? m : ''; }
      return T.kind === 'relay' && s.run.turn === me ? R.WANT[T.list[s.run.i]].move : ''; }
    if (s.ph === 'copy') { const c = s.cc; if (c.step === 'lead' && c.lead === me) return this.pick ??= [...D.SHOW[D.get(s, 'copy')], 'Half twist jump', 'Back somersault (tuck)', 'Seat drop', 'Front somersault (tuck)', 'Pike jump', 'Full twist jump', 'Double back (tuck)', 'Back somersault (pike)', 'Double front (tuck)', 'Tuck jump', 'Back drop', 'Front drop', 'Barani (straight)', 'Back somersault (straight)', 'Back full (straight)', 'Double back (pike)', 'Half-out (tuck)', 'Rudy (straight)', 'Double full (straight)', 'Full-out (tuck)', 'Triple back (tuck)', 'Triple front (tuck)'].find((m) => !(this.tried ??= new Set()).has(m) && !c.used.some((u) => D.moveOf(u) === m || m.toLowerCase().startsWith(u.name.toLowerCase())) && this.tried.add(m)) || (this.tried.clear(), D.SHOW[D.get(s, 'copy')][0] || 'Back somersault (tuck)'); this.pick = undefined; if (c.step === 'copy' && c.lead !== me) return D.moveOf(c.want) || Object.keys(MOVES).find((m) => m.toLowerCase().startsWith(c.want.name.toLowerCase())) || 'Tuck jump'; }
    return '';
  }
}
export { nameOf, Pilot };
