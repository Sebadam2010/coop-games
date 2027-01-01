// CRUMBS: one PC's side of the game, without pictures. Runs in node too.
// Who decides what:  my body: my PC.  A loose thing: the PC of the one who touched it last (o.own, o.n counts the changes of hands; the higher number wins, the host wins a tie).
// The spoon's kick: the PC of the one who lands on it. The vacuum, two carrying one cookie, and the rules: the host.
import { MAPS, side } from './maps.js'; import { Body, collide, turn, G, H, R } from './body.js'; import { Spoon, Rope, Thing, Vac, power, heightOf, KIND } from './things.js'; import { fresh, act } from './rules.js';
const r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => Math.round(v * 1000) / 1000, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), N = { nx: 0, nz: 0 }, hyp = Math.hypot, near = (a, b) => b + Math.atan2(Math.sin(a - b), Math.cos(a - b));
const up = (o) => (o.big ? 2.22 : 2.1 + o.r * .8), MODE = ['run', 'air', 'hang', 'climb', 'rope', 'pair', 'sucked'], ARM = 1.62, V6 = ['x', 'y', 'z', 'vx', 'vy', 'vz'];
export class Game {
  constructor({ me, host, send, fast, state = null }) {
    Object.assign(this, { me, him: 1 - me, host, send, fast }); this.s = state || { ...fresh(), v: 2 }; this.in = { mx: 0, mz: 0, jump: 0, held: false, dive: false, up: 0, yaw: 0, pitch: .1 }; this.out = []; this.clock = 0; this.rtt = 0; this.key = ''; this.tick = 0; this.ready = host; this.load();
  }
  // ------------------------------------------------ the place
  load() {
    this.bl = null;
    const s = this.s, M = this.M = MAPS[s.map]; this.key = s.map + s.n; this.vac = M.vac ? new Vac(M.vac) : null; this.S = [...M.shapes, ...(this.vac ? [this.vac] : [])]; this.S.hf = M.shapes.hf; this.spoon = new Spoon(M.spoon); this.rope = M.cable ? new Rope(M.cable) : null; this.T = M.obs.map((o, i) => new Thing(i, o)); if (this.S.hf) for (const o of this.T) { o.y = Math.max(0, this.S.hf.at(o.x, o.z)) + o.r; o.home[1] = o.y; } this.cookie = this.T.find((o) => o.kind === 'cookie');
    this.W = { S: this.S, spoon: this.spoon, rope: this.rope }; const at = s.at?.[this.me] || [M.start[this.me][0], 0, M.start[this.me][1]]; this.b = new Body(...at); this.b.in = { ...this.b.in, jump: this.in.jump }; this.b.seen = this.in.jump; this.b.yaw = 1.2; this.hold = null; this.drag = null; this.pair = null; this.pn = this.pn || 0;
    this.buf = []; this.late = []; this.off = null; this.v = null; this.ghost = null; this.ho = [0, 0, 0]; this.row = 0; this.grace = 2; this.bite = 0; this.askT = 0; this.kn = 0;
    if (s.cable) this.rope?.drop(true); if (this.vac) this.vac.awake = !!s.awake; if (s.obs) for (const d of s.obs) { const o = this.T[d[0]]; if (o) { [o.x, o.y, o.z] = d.slice(1, 4); o.n = d[4] || 0; o.own = 0; } } if (s.spoon) this.spoon.set(...s.spoon); this.out.push({ k: 'build' });
  }
  say(k, d) { this.out.push({ ...d, k }); }
  tell(k, d = {}) { this.send('e', { g: this.key, t: r3(this.clock), k, ...d }); }
  act(a) { a = { n: this.s.n, ...a }; if (this.host) this.judge(this.me, a); else this.send('a', a); }
  judge(who, a) { const out = []; act(this.s, who, a, out); this.push(out); }
  push(out = []) { this.pack(); this.send('s', { s: this.s, out }); this.dirty = true; this.hear(out); }
  // what a later refresh needs
  pack() { const s = this.s, p = (b) => b && [r2(b.x), r2(b.y), r2(b.z)]; if (this.key !== s.map + s.n) { s.at = s.obs = s.spoon = null; return; } s.at = [0, 1].map((i) => (i === this.me ? (this.b.grounded || !s.at ? p(this.b) : s.at[i]) : this.v && (this.v.g || !s.at) ? p(this.v) : s.at?.[i] || null)); s.obs = this.T.map((o) => [o.id, r2(o.x), r2(o.y), r2(o.z), o.n]); s.spoon = [r2(this.spoon.x), r2(this.spoon.z), r3(this.spoon.yaw)]; }
  hear(out) { if (this.key !== this.s.map + this.s.n) this.load(); for (const [k, d] of out) { if (k === 'cable') this.rope?.drop(); if (k === 'wake' && this.vac) this.vac.awake = true; if (k === 'steal' && this.host) { if (this.pair) this.unpair(this.me); const c = this.cookie; if (this.hold === c) { this.hold = null; this.b.full = false; this.b.slow = 1; } this.pass(c, this.me, 2); this.bite = 2; this.vac.rest = 0; this.vac.dash = 1.2; } if (k === 'steal') this.lost = this.clock; this.say('rule', { n: k, d }); } }
  // everything, for a brother who came back
  full() { this.push([]); this.send('w', { g: this.key, T: this.T.map((o) => this.ser(o)), sp: [this.spoon.x, this.spoon.z, this.spoon.yaw, this.spoon.side, this.spoon.n] }); }
  recv(t, d) {
    if (t === 's' && !this.host) { this.s = d.s; this.ready = true; if (this.rope && d.s.cable && !this.rope.down && this.key === d.s.map + d.s.n && !d.out.length) this.rope.drop(true); this.hear(d.out || []); if (this.vac) this.vac.awake = !!this.s.awake; }
    else if (t === 'a' && this.host) this.judge(this.him, d);
    else if (t === 'hello' && this.host) { if (this.pair) this.unpair(this.me); for (const o of this.T) if (o.own === this.him) { o.own = this.me; o.hold = -1; o.rest = false; o.n++; } this.v = null; this.buf = []; this.off = null; this.spoon.own = -1; this.full(); }
    else if (t === 'w' && d.g === this.key) { for (const o of d.T) this.take(o, true); const [x, z, yaw, sd, n] = d.sp; this.spoon.set(x, z, yaw); this.spoon.side = sd; this.spoon.n = n; }
    else if (d?.g !== this.key) return;
    else if (t === 'o') this.take(d.o);
    else if (t === 'e') this.late.push(d);
    else if (t === 'p') this.pairMsg(d);
    else if (t === 'b') this.news(d);
  }
  news(d) {
    const o = this.clock - d.t; if (this.off === null || Math.abs(o - this.off) > 1.5) { this.off = o; this.buf = []; } else this.off = o < this.off ? o : this.off + (o - this.off) * .004; this.buf.push(d); if (this.buf.length > 60) this.buf.shift(); this.last = d; if (d.hc !== undefined) this.hisIn = d;
    for (const q of d.o || []) { const th = this.T[q[0]]; if (th && q[1] === th.n && th.own === this.him) { th.buf.push({ t: d.t, p: q.slice(2) }); if (th.buf.length > 60) th.buf.shift(); } } if (d.pr && this.pair && !this.host && d.pr.n === this.pair.n) this.fix(d.pr);
  }
  // ------------------------------------------------ loose things
  ser(o) { return { id: o.id, n: o.n, own: o.own, hold: o.hold, rest: o.rest, to: o.to, by: this.me, p: V6.map((k) => r2(o[k])) }; }
  pass(o, own, hold, to = -1) { o.n++; o.own = own; o.hold = hold; o.to = to; o.buf = []; o.seen = false; o.rest = false; o.still = 0; this.send('o', { g: this.key, o: this.ser(o) }); }
  take(d, all) {
    const o = this.T[d.id]; if (!o || !(d.n > o.n || d.n === o.n && (all || (!this.host && d.own !== o.own)))) return; const was = o.hold === this.me, dx = o.x - d.p[0], dy = o.y - d.p[1], dz = o.z - d.p[2]; o.n = d.n; o.own = d.own; o.hold = d.hold; o.rest = d.rest; o.to = d.to; o.buf = []; o.seen = false; o.still = 0; if (was && o.hold !== this.me) { this.hold = null; this.b.full = false; this.b.slow = 1; }
    V6.forEach((k, i) => { o[k] = d.p[i]; }); if (o.own === this.me && o.hold === this.me) { this.hold = o; this.b.full = true; this.b.slow = o.slow; } o.ox = dx; o.oy = dy; o.oz = dz; if (hyp(dx, dy, dz) > 14 || all) o.ox = o.oy = o.oz = 0; if (d.by !== this.me) this.say('moved', { id: o.id, hold: o.hold, to: o.to });
  }
  stepThings(dt) {
    for (const o of this.T) {
      o.ox = (o.ox || 0) * Math.exp(-dt * 5); o.oy = (o.oy || 0) * Math.exp(-dt * 5); o.oz = (o.oz || 0) * Math.exp(-dt * 5); if (this.pair && o === this.cookie) continue;
      if (o.hold === 2) { const v = this.vac; o.x = v.x; o.z = v.z; o.y = v.y1 + o.r + .05; o.vx = v.vx; o.vy = 0; o.vz = v.vz; continue; } if (o.hold === this.me) { const b = this.b; o.x = b.x + Math.sin(b.yaw) * .55; o.z = b.z + Math.cos(b.yaw) * .55; o.y = b.y + up(o); o.vx = b.vx; o.vy = b.vy; o.vz = b.vz; continue; } if (o.hold === this.him) { const v = this.v; if (v) { o.x = v.x + Math.sin(v.yaw) * .55; o.z = v.z + Math.cos(v.yaw) * .55; o.y = v.y + up(o); } continue; } if (o.rest) { if (this.spoon && o.own === this.me) this.onSpoon(o); continue; }
      if (o.own === this.me) { for (let i = 0; i < 2; i++) o.step(dt / 2, this.W, (v, on, end, wall) => this.bump(o, v, on, end, wall)); this.onSpoon(o); this.bounds(o); if (o.rest) this.send('o', { g: this.key, o: { ...this.ser(o), n: ++o.n } }); this.catchIt(o); }
      else { const at = this.at, B = o.buf; if (B.length && at !== null) { while (B.length > 2 && B[1].t <= at) B.shift(); const a = B[0], z = B[1] || a, k = z === a ? 0 : clamp((at - a.t) / (z.t - a.t), 0, 1.3); if (at >= a.t || o.seen) { const p = a.p.map((v, i) => v + (z.p[i] - v) * k); if (!o.seen) { o.seen = true; o.ox = o.x - p[0]; o.oy = o.y - p[1]; o.oz = o.z - p[2]; } V6.forEach((n, i) => { o[n] = p[i]; }); continue; } } o.seen = false; for (let i = 0; i < 2; i++) o.step(dt / 2, this.W, () => {}); o.rest = false; }
    }
  }
  onSpoon(o) { const sp = this.spoon, q = sp.at(o.x, o.z); if (!q) return; const y = sp.top(q.s) + o.r; if (Math.abs(o.y - y) < 1.3 && o.vy <= 0) { o.y = y; o.end = Math.abs(q.s) > 2 ? Math.sign(q.s) : 0; } }
  bump(o, v, on, end, wall) {
    this.say('bump', { o, v, on, wall }); this.tell('bump', { id: o.id, v: r2(v), x: r2(o.x) }); if (wall) return;
    if (end && end === -this.spoon.side && v > 4) this.kick(end, v * o.m, o);
    if (o === this.cookie && v > 19 && !on.soft && on !== this.spoon) this.act({ a: 'break', why: 'drop' });
  }
  // what the vacuum cannot drive through
  blocks() { const M = this.M; if (!M.block) return M.shapes; this.bl ??= [...M.block, { k: 'cyl', name: 'cork', r: 1.3, y0: 0, y1: 2 }]; this.bl.at(-1).x = this.spoon.x; this.bl.at(-1).z = this.spoon.z; return this.bl; }
  // out of the sink, to the side that is nearer
  out2(o, k = .55) { const k0 = this.M.sink, r = o.x > k0[0] + 20; return [((r ? k0[1] + 7 : k0[0] - 15) - o.x) * k, ((r ? 24 : 31) - o.z) * k * .7]; }
  // over the front edge: the towels throw everything back
  sunk(o) { const k = this.M.sink; return k && o.y < -9 && o.x > k[0] - 1 && o.x < k[1] + 1 && o.z > k[2] - 1 && o.z < k[3] + 1; }
  bounds(o) { if (o.out && o.y - o.r > .1) { [o.vx, o.vz] = o.out; o.out = null; } if (this.sunk({ x: o.x, y: o.y - o.r, z: o.z })) { o.y = -9 + o.r; o.vy = 33; o.vx = o.vz = 0; o.out = this.out2(o); if (o === this.cookie) this.act({ a: 'break', why: 'sink' }); this.say('towel', { o, x: o.x, z: o.z }); } if (o.z > this.M.D + .5 && o.y - o.r < -9) { o.y = -9 + o.r; const v = 33; o.vy = v; o.vz = -11; this.say('towel', { o, x: o.x, z: o.z }); } }
  catchIt(o) { const b = this.b; if (this.hold || this.drag || this.pair || o.hold >= 0 || o.to !== this.me || b.mode === 'sucked') return; if (hyp(o.x - b.x, o.z - b.z) < 2.6 && o.y > b.y - .4 && o.y < b.y + 4.4) { if (b.mode === 'rope' || b.mode === 'hang') return; this.grab(o); this.say('caught', { o }); this.tell('caught', { id: o.id }); } }
  grab(o) { o.to = -1; this.pass(o, this.me, this.me); this.hold = o; this.b.full = true; this.b.slow = o.slow; this.say('grab', { o }); if (o === this.cookie && !this.s.awake) this.act({ a: 'wake' }); }
  // what the hand can do right now
  reach() {
    const b = this.b; if (this.hold || this.drag || this.pair) return null; if (['rope', 'hang', 'climb', 'sucked'].includes(b.mode)) return null; let best = null, bd = 9; const fx = Math.sin(b.yaw), fz = Math.cos(b.yaw);
    for (const o of this.T) { const dx = o.x - b.x, dz = o.z - b.z, dy = o.y - b.y - 1, d = hyp(dx, dz) - o.r; if (d > (b.grounded ? 2.1 : 3) || Math.abs(dy) > (b.grounded ? 2.4 : 3.4)) continue; const k = d - (dx * fx + dz * fz) / (hyp(dx, dz) || 1) * .8 - (o === this.cookie ? 1 : 0); if (o.hold === this.him && o !== this.cookie || o.hold === 2 && this.clock - (this.lost ?? -9) < 2.2) continue; if (k < bd) { bd = k; best = { k: o.hold === this.him ? 'join' : 'take', o }; } }
    const c = this.M.cable; if (c && !this.s.cable && (this.M.block ? b.y > 11.3 && b.z < 20 && b.x > this.M.onShelf[0] && b.x < this.M.onShelf[1] : hyp(b.x - c.coil[0], b.z - c.coil[2]) < 3.4 && Math.abs(b.y - c.coil[1]) < 1.5)) return { k: 'cable' }; if (best) return best; const sp = this.spoon; if (b.grounded && b.on !== sp && b.y < .5 && hyp(sp.x - b.x, sp.z - b.z) < 3.6 && sp.own !== this.him && !(this.v && this.v.on === 'spoon')) return { k: 'drag' }; return null;
  }
  // left mouse: take; with something in the hands: throw
  hand() {
    if (this.pair) { this.unpair(this.me); return 'let'; } if (this.drag) { this.dropSpoon(); return 'set'; } if (this.hold) return this.toss(); const r = this.reach(); if (!r) { this.say('miss'); return null; }
    if (r.k === 'take') this.grab(r.o); else if (r.k === 'join') this.join(); else if (r.k === 'cable') { this.act({ a: 'cable' }); this.say('push'); } else if (r.k === 'drag') { const sp = this.spoon, b = this.b; sp.own = this.me; sp.n++; const a = Math.atan2(sp.x - b.x, sp.z - b.z); this.drag = { rel: sp.yaw - a, d: Math.max(2.9, hyp(sp.x - b.x, sp.z - b.z)) }; b.yaw = a; this.b.slow = .72; this.b.full = true; this.say('lift'); this.tell('spoon', { own: this.me, n: sp.n, p: [sp.x, sp.z, sp.yaw] }); }
    return r.k;
  }
  dropSpoon() { const sp = this.spoon; this.drag = null; this.b.slow = 1; this.b.full = false; sp.own = -1; sp.n++; this.tell('spoon', { own: -1, n: sp.n, p: [r2(sp.x), r2(sp.z), r3(sp.yaw)] }); this.say('setdown'); }
  down() { const o = this.hold; if (!o) return this.pair || this.drag ? this.hand() : null; const b = this.b, f = b.r0 = o.r + .7; this.hold = null; b.full = false; b.slow = 1; o.x = b.x + Math.sin(b.yaw) * f; o.z = b.z + Math.cos(b.yaw) * f; o.y = b.y + o.r + .1; o.vx = b.vx * .3; o.vz = b.vz * .3; o.vy = 0; this.pass(o, this.me, -1); this.say('put', { o }); }
  // where a throw would go: [velocity, aimed at the brother]
  aim(o = this.hold) {
    const I = this.in, b = this.b, k = o.far, up = clamp(.5 + I.pitch * 1.1, .12, 1.25), f = 25 * k, c = Math.cos(up), v = [Math.sin(I.yaw) * f * c + b.vx * .35, Math.sin(up) * f + Math.max(0, b.vy) * .3, Math.cos(I.yaw) * f * c + b.vz * .35]; const h = this.v; if (!h || h.h >= 0 || ['rope', 'sucked', 'pair'].includes(h.mode)) return [v, false];
    // near him: make it come down in his arms
    const lx = h.x + h.vx * .25 - o.x, lz = h.z + h.vz * .25 - o.z, ly = h.y + 2 - o.y, d = hyp(lx, lz), a = Math.abs(near(Math.atan2(lx, lz), I.yaw) - I.yaw); if (d > 34 * k || d < 1.5 || a > .42) return [v, false]; let t = clamp(d / (15 + d * .25), .35, 1.7), vy = (ly + 16 * t * t) / t; if (ly > 0) { const need = Math.sqrt(2 * 32 * (ly + 1.5)); if (vy < need) { vy = need; t = (vy + Math.sqrt(Math.max(0, vy * vy - 64 * ly))) / 32; } } if (ly > 13 * k) return [v, false]; // higher, if an edge is in the way
    for (let i = 0; i < 12 && !this.free2(o, lx / t, vy, lz / t, t); i++) { t += .12; vy = (ly + 16 * t * t) / t; } if (vy > 33 * k) return [v, false]; return [[lx / t, vy, lz / t], true];
  }
  free2(o, vx, vy, vz, T) { for (let i = 1; i < 20; i++) { const t = T * i / 20 * .96, x = o.x + vx * t, y = o.y + vy * t - 16 * t * t, z = o.z + vz * t; if (this.S.hf && y - o.r < this.S.hf.at(x, z) + .1) return false; for (const s of this.S) if (y - o.r < s.y1 && y + o.r > s.y0 && side(s, x, z, N) < o.r + .25) return false; } return true; }
  toss() { const o = this.hold, b = this.b, [v, hit] = this.aim(); this.hold = null; b.full = false; b.slow = 1; b.yaw = this.in.yaw; [o.vx, o.vy, o.vz] = v; this.pass(o, hit ? this.him : this.me, -1, hit ? this.him : -1); o.seen = false; this.say('throw', { o, hit }); return 'throw'; }
  // ------------------------------------------------ two carry the cookie. One frame, both push it; the host's frame counts, the guest's runs ahead and is put right gently
  join() { const c = this.cookie, b = this.b, v = this.v; if (!v) return; if (!this.host) { if (this.askT <= 0) { this.askT = .8; this.send('p', { g: this.key, k: 'ask' }); } return; } this.start(this.host ? c : null); }
  start() { const v = this.v, b = this.b, c = this.cookie, holder = c.hold; if (holder < 0 || this.pair || !v) return; const h = holder === this.me ? b : v, j = holder === this.me ? v : b; if (Math.abs(h.y - j.y) > 1.8) return; let dx = j.x - h.x, dz = j.z - h.z; const l = hyp(dx, dz) || 1; const a = Math.atan2(dx / l, dz / l), x = h.x + dx / l * ARM, z = h.z + dz / l * ARM; c.n++; this.pn++; this.begin({ n: this.pn, cn: c.n, x, y: h.y, z, vx: h.vx, vy: 0, vz: h.vz, yaw: a, h: holder }); this.send('p', { g: this.key, k: 'on', p: this.pairS() }); }
  // the one who held it is at the back (-), the other at the front (+)
  begin(p) { const b = this.b; this.pair = { ...p, w: 0, g: true, on: null, hist: [], ms: p.h === this.me ? -1 : 1, jc: this.in.jump, hj: this.hisIn?.hc || 0, px: b.x - (p.x + Math.sin(p.yaw) * ARM * (p.h === this.me ? -1 : 1)), pz: b.z - (p.z + Math.cos(p.yaw) * ARM * (p.h === this.me ? -1 : 1)), top: p.y }; const c = this.cookie; c.hold = -1; c.n = p.cn; c.own = 0; c.rest = false; c.buf = []; this.hold = null; b.mode = 'pair'; b.full = true; b.slow = 1; this.ho = [0, 0, 0]; if (this.v) { const q = this.hand2(this.pair, -this.pair.ms); this.ho = [this.v.x - q[0], this.v.y - q[1], this.v.z - q[2]]; } this.say('pair'); }
  pairS() { const p = this.pair; return { n: p.n, cn: p.cn, h: p.h, x: r3(p.x), y: r3(p.y), z: r3(p.z), vx: r3(p.vx), vy: r3(p.vy), vz: r3(p.vz), yaw: r3(p.yaw), g: p.g ? 1 : 0, a: r3(this.hisIn?.t || 0) }; }
  hand2(p, s) { return [p.x + Math.sin(p.yaw) * ARM * s, p.y, p.z + Math.cos(p.yaw) * ARM * s]; }
  pairMsg(d) { if (d.k === 'ask' && this.host) { if (this.cookie.hold === this.me) this.start(); } else if (d.k === 'on') { this.pn = d.p.n; this.begin(d.p); } else if (d.k === 'toss' && this.pair) { this.pair.vy = 25; this.pair.g = false; } else if (d.k === 'off' && this.pair && d.n === this.pair.n) this.endPair(d.keep, d.cn); }
  unpair(who) { const p = this.pair; this.send('p', { g: this.key, k: 'off', n: p.n, keep: 1 - who, cn: p.cn + 1 }); this.endPair(1 - who, p.cn + 1); }
  endPair(keep, cn) { const p = this.pair, b = this.b, c = this.cookie; this.pair = null; b.mode = p.g ? 'run' : 'air'; b.grounded = p.g; b.vx = p.vx; b.vy = p.vy; b.vz = p.vz; b.seen = this.in.jump; b.on = null; b.top = b.from = b.y; b.own = false; c.n = cn; c.own = keep; c.hold = keep; c.buf = []; c.rest = false; const mine = keep === this.me; this.hold = mine ? c : null; b.full = mine; b.slow = mine ? c.slow : 1; if (this.v) { this.ho = [this.hx - this.v.x, this.hy - this.v.y, this.hz - this.v.z]; } this.say('unpair', { mine }); }
  stepPair(dt) {
    const p = this.pair, I = this.in, h = this.hisIn || { i: [0, 0] }, q = h.i || [0, 0], mine = [I.mx, I.mz], f = p.ms > 0 ? mine : q, k = p.ms > 0 ? q : mine; /* f: front man, k: back man */ let tx = (f[0] + k[0]) / 2, tz = (f[1] + k[1]) / 2; const l = hyp(tx, tz); if (l > 1) { tx /= l; tz /= l; } const both = clamp((f[0] * k[0] + f[1] * k[1] + .2), 0, 1), max = 8 + both * 4.2, sx = Math.sin(p.yaw), sz = Math.cos(p.yaw), dx = f[0] - k[0], dz = f[1] - k[1];
    const wt = clamp((dx * sz - dz * sx) * 1.9, -3.4, 3.4); p.w += (wt - p.w) * (1 - Math.exp(-dt * 9)); p.yaw += p.w * dt; let ax = tx * max - p.vx, az = tz * max - p.vz; const a = hyp(ax, az), lim = (p.g ? 75 : 22) * dt; if (a > lim) { ax *= lim / a; az *= lim / a; } p.vx += ax; p.vz += az;
    let j = false; if (I.jump !== p.jc) { p.jc = I.jump; p.jb = .14; } if ((h.hc || 0) !== p.hj) { p.hj = h.hc || 0; p.jb = .14; } p.jb = (p.jb || 0) - dt; if (p.jb > 0 && p.g) { p.vy = 11.6; p.g = false; p.jb = 0; p.top = p.y; this.say('jump'); this.tell('hop'); } if (!p.g) p.vy = Math.max(-G.fall, p.vy - 32 * dt); p.top = Math.max(p.top, p.y); p.fx = (p.fx || 0);
    for (let n = 0; n < 2; n++) { const d = dt / 2; p.x += p.vx * d; p.z += p.vz * d; const y0 = p.y; p.y += p.g ? -.02 : p.vy * d; let gr = null, v = 0; for (const s of [-1, 1]) { const o = { x: p.x + sx * ARM * s, z: p.z + sz * ARM * s, y: p.y, vx: p.vx, vy: p.g ? -.01 : p.vy, vz: p.vz, grounded: p.g }, x = o.x, z = o.z, c = collide(o, this.S, y0); p.x += (o.x - x) * .7; p.z += (o.z - z) * .7; p.vx = o.vx; p.vz = o.vz; if (c.ground) { gr = c.ground; p.y = Math.max(p.y, o.y); v = Math.max(v, o.hitV || 0); } else if (o.bonk) p.vy = -1; } if (gr) { if (!p.g) { this.say('land', { v: -p.vy, on: gr, end: 0, pair: 1 }); if (this.host && p.vy < -27 && !gr.soft) this.act({ a: 'break', why: 'drop' }); } p.vy = 0; p.g = true; p.on = gr; if (gr.vx || gr.vz) { p.x += gr.vx * d; p.z += gr.vz * d; } } else if (p.g) { p.g = false; p.vy = 0; p.top = p.y; } }
    if (p.out && p.y > .1) { [p.vx, p.vz] = p.out; p.out = null; } if (this.sunk(p)) { p.y = -9; p.vy = 36; p.vx = p.vz = 0; p.g = false; p.out = this.out2(p); this.say('towel', { x: p.x, z: p.z, sink: 1 }); if (this.host) this.act({ a: 'break', why: 'sink' }); }
    if (p.z > this.M.D + .5 && p.y < -9) { p.y = -9; p.vy = 33; p.vz = -11; p.g = false; this.say('towel', { x: p.x, z: p.z }); }
    const e = Math.exp(-dt * 7); p.px *= e; p.pz *= e; if (p.cx) { const q = 1 - Math.exp(-dt * 6); for (const k of ['x', 'y', 'z', 'yaw']) { const m = p['c' + k] * q; p[k] += m; p['c' + k] -= m; for (const o of p.hist) o[k] += m; } }
    if (!this.host) { p.hist.push({ t: this.clock, x: p.x, y: p.y, z: p.z, yaw: p.yaw, g: p.g }); if (p.hist.length > 120) p.hist.shift(); }
    const b = this.b, m = this.hand2(p, p.ms); b.x = m[0] + p.px; b.y = p.y; b.z = m[2] + p.pz; b.vx = p.vx; b.vy = p.vy; b.vz = p.vz; b.grounded = p.g; b.on = p.on; b.yaw = turn(b.yaw, hyp(p.vx, p.vz) > 2 ? Math.atan2(p.vx, p.vz) : Math.atan2(-sx * p.ms, -sz * p.ms), 1 - Math.exp(-dt * 10)); const c = this.cookie; c.x = p.x; c.z = p.z; c.y = p.y + 2.22; c.vx = p.vx; c.vy = p.vy; c.vz = p.vz;
  }
  // the host's frame, compared with where mine was when the host knew as much about me
  fix(S) { const p = this.pair; let o = null; for (const q of p.hist) if (q.t <= S.a + .02) o = q; if (!o) return; const e = { x: S.x - o.x, y: S.y - o.y, z: S.z - o.z, yaw: Math.atan2(Math.sin(S.yaw - o.yaw), Math.cos(S.yaw - o.yaw)) }; if (hyp(e.x, e.y, e.z) > 9) { Object.assign(p, { x: S.x, y: S.y, z: S.z, vx: S.vx, vy: S.vy, vz: S.vz, yaw: S.yaw, g: !!S.g, hist: [] }); p.cx = p.cy = p.cz = p.cyaw = 0; return; } const calm = S.g && o.g && p.g; p.cx = e.x; p.cz = e.z; p.cyaw = e.yaw; p.cy = calm && Math.abs(e.y) > .05 ? e.y : 0; this.pe = hyp(e.x, e.z); p.bad = !calm && Math.abs(e.y) > 3 ? (p.bad || 0) + 1 : 0; if (p.bad > 30) { p.y = S.y; p.vy = S.vy; p.g = !!S.g; p.bad = 0; } }
  // ------------------------------------------------ the spoon
  // somebody or something came down on the high end
  kick(end, v, by) { this.kn++; const id = this.me + '-' + this.kn; this.spoon.flip(end); this.fly(end, power(v), id, true); this.tell('kick', { end, v: r2(power(v)), id }); this.say('kick', { end, v: power(v), by }); }
  fly(end, v, id, mine) {
    const sp = this.spoon, b = this.b, q = sp.at(b.x, b.z), low = q && Math.sign(q.s) === -end && Math.abs(q.s) > 2; this.free = 0;
    if (low && b.mode !== 'pair' && b.y < sp.top(q.s) + 3.2 && (b.on === sp || b.pre < .32 || b.y < sp.top(q.s) + 1)) { const good = b.pre < .22 || undefined; if (good) this.shot(b, v, true); else { this.shot(b, v, false); this.chance = .2; } this.row++; }
    for (const o of this.T) if (o.own === this.me && o.hold < 0 && !(this.pair && o === this.cookie)) { const q = sp.at(o.x, o.z); if (q && Math.sign(q.s) === -end && Math.abs(q.s) > 1.6 && o.y - o.r < 3.6) { o.vy = Math.min(46, v * .98); o.vx += sp.sn * end * 3.4; o.vz += sp.c * end * 3.4; this.pass(o, this.me, -1); this.say('sent', { o }); } }
    // my view of the brother who goes up: he flies now, not when the news gets here
    const h = this.v; if (mine && h && h.on === 'spoon' && !this.pair) { const q = sp.at(h.x, h.z); if (q && Math.sign(q.s) === -end && Math.abs(q.s) > 2) { this.ghost = { t: 0, x: this.hx, y: this.hy, z: this.hz, vy: v, l: h.l }; } }
  }
  shot(b, v, good) { const sp = this.spoon, s = Math.sign(sp.at(b.x, b.z)?.s || 1); b.kick(v * (good ? 1.1 : 1), { vx: -sp.sn * s * 1.5, vz: -sp.c * s * 1.5, cap: 17 }); this.flyV = v; this.say('up', { v: b.vy, h: heightOf(b.vy), good }); this.tell('up', { v: r2(b.vy), good: good ? 1 : 0 }); }
  // ------------------------------------------------ one step, 60 a second
  step() {
    const dt = 1 / 60, b = this.b, I = this.in, s = this.s; this.clock += dt; this.grace -= dt; this.bite -= dt; this.askT -= dt; this.at = this.off === null ? null : this.clock - this.off - .09 - Math.min(.07, this.rtt * .12);
    this.view(dt); this.hearLate(); Object.assign(b.in, { mx: I.mx, mz: I.mz, jump: I.jump, held: I.held, dive: I.dive, up: I.up });
    const sp = this.spoon; sp.step(dt); if (this.rope) { const r = this.rope, v = this.v; this.rope.step(dt, [b.mode === 'rope' && { s: b.rs, x: b.x, y: b.y + 1.6, z: b.z }, v && v.mode === 'rope' && !this.ghost && { s: v.rs, x: this.hx, y: this.hy + 1.6, z: this.hz }]); }
    if (this.vac) this.stepVac(dt);
    if (this.pair) { b.pre += dt; this.stepPair(dt); } else if (b.mode === 'sucked') { b.sk -= dt; const v = this.vac; b.x += (v.x - b.x) * .2; b.z += (v.z - b.z) * .2; b.y += (2.2 - b.y) * .2; if (b.sk <= 0) { b.y = v.y1 + .1; b.x = v.x; b.z = v.z; const a = (this.clock * 7.3) % 6.283; const back = this.M.hunt && this.hold === this.cookie; /* with the cookie: back to where it came from */ b.kick(33, { vx: back ? -10 : Math.sin(a) * 6, vz: back ? -3 : Math.cos(a) * 6 }); this.safe = true; this.say('spat'); this.tell('spat'); } }
    else {
      this.magnet(dt); if (b.grounded && b.on === sp) b.pre = b.pre; for (let i = 0; i < 2; i++) b.step(dt / 2, this.W); for (const e of b.ev) this.body(e); b.ev.length = 0; if (this.chance > 0) { this.chance -= dt; if (b.pre < .03 && b.mode === 'air') { this.chance = 0; const add = this.flyV * .1; b.vy += add; this.say('late', { h: heightOf(this.flyV * 1.1) }); this.tell('late'); } }
      if (b.out && b.y > .1) { [b.vx, b.vz] = b.out; b.out = null; } /* over the rim first, then to the side */
      if (this.sunk(b)) { b.y = -9; b.vx = b.vz = 0; b.kick(36, { cap: 17 }); this.safe = true; b.out = this.out2(b); if (this.hold === this.cookie) this.act({ a: 'break', why: 'sink' }); this.say('towel', { x: b.x, z: b.z, sink: 1 }); this.tell('towel', { x: r2(b.x) }); }
      if (b.z > this.M.D + .5 && b.y < -9) { b.y = -9; b.kick(34, { vz: -Math.max(0, b.vz) - 7, cap: 15 }); this.safe = true; this.say('towel', { x: b.x, z: b.z }); this.tell('towel', { x: r2(b.x) }); }
      if (this.drag) { const d = this.drag, a = b.yaw; let x = b.x + Math.sin(a) * d.d, z = b.z + Math.cos(a) * d.d; for (const q of this.S) if (q.y1 > .3 && q.y0 < 3) { const e = side(q, x, z, N); if (e < 2) { x += N.nx * (2 - e); z += N.nz * (2 - e); } } x = clamp(x, this.M.L + 2, this.M.R - 2); z = clamp(z, 2, this.M.D - 2); const F = this.S.hf; if (F && [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].some(([i, j]) => F.at(x + i, z + j) > .6)) { x = sp.x; z = sp.z; } sp.set(sp.x + (x - sp.x) * .5, sp.z + (z - sp.z) * .5, turn(sp.yaw, a + d.rel, .35)); if (b.y > 1.5 || hyp(sp.x - b.x, sp.z - b.z) > 6.5 || !b.grounded && b.air > .4) this.dropSpoon(); }
      if (!b.grounded && b.launch && b.mode === 'air' && b.top > (this.peak || 0)) this.peak = b.top;
    }
    this.apart(); this.tip(dt); this.stepThings(dt); this.goal();
    if (++this.tick % 2 === 0) this.tx(); if (this.host && s.ph === 'play' && this.v) { s.sec += dt; if (this.tick % 240 === 0) { this.pack(); this.dirty = true; } }
  }
  body(e) {
    const b = this.b, sp = this.spoon; this.say(e.k, e); if (e.k === 'land') {
      if (e.on === sp && e.end && e.end === -sp.side) this.kick(e.end, Math.max(9, e.v), 'me'); else if (e.on !== sp) this.row = 0; if (e.h > 6) this.act({ a: 'high', h: e.h, row: this.row }); this.tell('land', { v: r2(e.v), x: r2(b.x) }); if (this.hold === this.cookie && e.v > 21 && !e.on.soft && e.on !== sp && !this.safe) this.act({ a: 'break', why: 'jump', k: e.v > 24 ? 2 : 1 }); this.safe = false; this.peak = 0; }
    if (['jump', 'edge', 'rope', 'dive', 'off'].includes(e.k)) this.tell(e.k);
  }
  // two bodies are not in one place: each steps aside a little by himself
  apart() { const b = this.b, h = this.v; if (!h || this.pair || !b.grounded || !h.g || b.mode !== 'run' || h.mode !== 'run' || b.on === this.spoon || Math.abs(this.hy - b.y) > 1.6) return; let dx = b.x - this.hx, dz = b.z - this.hz, d = hyp(dx, dz); if (d > 1.25) return; if (d < .05) { dx = this.me ? 1 : -1; dz = 0; d = 1; } const k = (1.25 - Math.min(d, 1.25) || .6) * .16; b.x += dx / d * k; b.z += dz / d * k; }
  // a little help to come down on the end of the spoon you fall towards
  magnet(dt) { const b = this.b, sp = this.spoon; if (b.mode !== 'air' || b.vy > 2 || b.y < 1) return; for (const e of [-1, 1]) { const [x, y, z] = sp.end(e), dx = x - b.x, dz = z - b.z, d = hyp(dx, dz); if (b.y < y || d > Math.max(1.5, 3.4 - this.s.runs * .35) || d < .05) continue; const I = this.in, away = I.mx * dx + I.mz * dz < -.3 * d; if (away && d > 2.1) continue; const t = Math.max(.12, (b.y - y) / Math.max(8, -b.vy)), k = Math.min(1, dt * 9); b.vx += (dx / Math.max(t, .18) - b.vx) * k; b.vz += (dz / Math.max(t, .18) - b.vz) * k; } }
  // a person alone on the high end, slowly: it goes down under him. Nobody on it: the heavy bowl goes down again
  tip(dt) { const sp = this.spoon, b = this.b, h = this.v, q = b.on === sp ? sp.at(b.x, b.z) : null, hq = h?.on === 'spoon' ? sp.at(h.x, h.z) : null; if (q && Math.abs(q.s) > 1.5 && Math.sign(q.s) === -sp.side) { const o = hq && Math.sign(hq.s) === sp.side; if (!o) { sp.flip(Math.sign(q.s)); this.say('tip'); this.tell('tip', { end: sp.side }); } else if (Math.abs(q.s) > 3.5) { this.free += dt; if (this.free > .15) { this.free = 0; this.kick(Math.sign(q.s), 9, 'me'); } } } else if (this.host && !q && !hq) { this.idle = (this.idle || 0) + dt; if (this.idle > 2.5 && sp.side === 1 && !this.T.some((o) => o.end === 1 && sp.at(o.x, o.z))) { sp.flip(-1); this.tell('tip', { end: -1 }); } } else this.idle = 0; }
  stepVac(dt) {
    const v = this.vac, b = this.b, c = this.cookie, h = this.v; if (this.host) { const goal = this.hunt(1 / 60); const rider = b.on === v ? [this.in.mx, this.in.mz] : h?.on === 'vac' ? this.hisIn?.i || [0, 0] : null; for (let i = 0; i < 2; i++) v.step(dt / 2, this.M, this.blocks(), goal, rider, this.calm ? 0 : 7.4 + this.s.runs * .6); if (!v.awake) v.vx = v.vz = 0; }
    else if (this.vq) { const q = this.vq; v.vx = (q[0] - v.x) / dt; v.vz = (q[1] - v.z) / dt; if (Math.abs(v.vx) + Math.abs(v.vz) > 120) v.vx = v.vz = 0; v.x = q[0]; v.z = q[1]; v.yaw = q[2]; v.v = hyp(v.vx, v.vz); }
    if (!v.awake || this.bite > 0 || c.hold === 2 || this.s.ph !== 'play') return; const eat = (x, y, z) => v.mouth(x, y, z); 
    if (this.pair) { const p = this.pair; if (this.host && (eat(...this.hand2(p, 1)) || eat(...this.hand2(p, -1)) || eat(p.x, p.y, p.z))) { this.bite = 2.5; p.vy = 25; p.g = false; this.act({ a: 'break', why: 'vac' }); this.say('spat'); this.tell('spat'); this.send('p', { g: this.key, k: 'toss' }); } }
    else if (b.mode !== 'sucked' && b.mode !== 'rope' && b.mode !== 'hang' && b.mode !== 'climb' && eat(b.x, b.y, b.z)) { this.bite = 3.2; b.mode = 'sucked'; b.sk = .38; b.grounded = false; b.on = null; if (this.drag) this.dropSpoon(); if (this.hold === c) this.act({ a: 'break', why: 'vac' }); this.say('sucked'); this.tell('sucked'); }
    if (c.hold < 0 && !this.pair && c.own === this.me && eat(c.x, c.y - c.r, c.z)) { this.bite = 2; c.rest = false; c.vy = 30; c.vx = (this.M.hole.x > c.x ? -1 : 1) * 7; c.vz = (c.z > 25 ? -1 : 1) * 4; this.pass(c, this.me, -1); this.act({ a: 'break', why: 'vac' }); this.say('spat'); this.tell('spat'); }
  }
  // what the vacuum wants: the cookie. Can it not get there, then the one who runs about near it; if nobody does, it waits at the only way out.
  // With a run up it dashes. With the last piece on its back it runs away
  hunt(dt) {
    const v = this.vac, c = this.cookie, b = this.b, h = this.v; if (!v.awake || this.s.ph !== 'play') return null; const A = this.M.hunt; if (c.hold === 2) this.had = true; else if (this.had) { this.had = false; v.rest = 1.8; this.bite = 2.4; } v.rest -= dt; v.dash -= dt;
    const P = [b, h].filter((p) => p && p.y < 9); if (c.hold === 2) { const Q = A ? A.run : [[v.x + 9, v.z], [v.x - 9, v.z]]; v.ft = (v.ft || 0) - dt; if (!v.flee || v.ft < 0 || hyp(v.flee[0] - v.x, v.flee[1] - v.z) < 2) { v.ft = 2.2; v.flee = Q.map((q) => [q, Math.min(...P.map((p) => hyp(p.x - q[0], p.z - q[1])), 30) - hyp(q[0] - v.x, q[1] - v.z) * .3 + (hyp(q[0] - v.x, q[1] - v.z) < 4 ? -9 : 0)]).sort((a, b) => b[1] - a[1])[0][0]; } return { x: v.flee[0], z: v.flee[1] }; }
    if (!A) return { x: c.x, z: c.z }; const can = (o, y) => o.x > A.x0 && o.x < A.x1 && o.y < y && (o.x > 5 || o.z > 20); let t = null; if (can(c, 6)) t = c; else { let d = 99; for (const p of P) if (can(p, 3)) { const q = hyp(p.x - v.x, p.z - v.z); if (q < d) { d = q; t = p; } } }
    if (!t) { const g = c.x > A.x1 ? A.east : A.west, d = hyp(g[0] - v.x, g[1] - v.z); v.wait = d < (v.wait ? 3 : 1); return v.wait ? { stay: 1, face: Math.atan2(c.x - v.x, c.z - v.z) } : { x: g[0], z: g[1] }; }
    v.wait = false; const d = hyp(t.x - v.x, t.z - v.z), e = Math.abs(near(Math.atan2(t.x - v.x, t.z - v.z), v.yaw) - v.yaw); v.load -= dt; if (v.load < 0 && e < .3 && d > 6 && d < 17 && !this.calm) { v.load = 4.2; v.rest = .45; v.dash = 1.5; this.say('dash'); this.tell('dash'); } return { x: t.x, z: t.z };
  }
  goal() { const s = this.s, h = this.M.hole, c = this.cookie, b = this.b; if (s.ph !== 'play' || !h || this.won) return; const inn = (o) => hyp(o.x - h.x, o.z - h.z) < 4.6 && o.y < 6; if (this.host && inn(c) && inn(b) && this.v && inn(this.v)) this.act({ a: 'home' }); }
  // ------------------------------------------------ the line
  tx() {
    const b = this.b, v = this.vac, on = b.on === this.spoon ? 1 : b.on === v ? 2 : 0; const d = { g: this.key, t: r3(this.clock), p: [r3(b.x), r3(b.y), r3(b.z), r3(b.yaw), r2(b.vx), r2(b.vy), r2(b.vz)], m: MODE.indexOf(b.mode), on, gr: b.grounded ? 1 : 0, l: b.launch, h: this.hold ? this.hold.id : this.drag ? 99 : -1, i: [r2(this.in.mx), r2(this.in.mz)], hc: this.in.jump, lk: r2(this.in.yaw), dv: b.dv ? 1 : 0 };
    if (b.mode === 'rope') d.rs = r2(b.rs); if (this.drag) d.sp = [r3(this.spoon.x), r3(this.spoon.z), r3(this.spoon.yaw)]; if (this.host && v) d.v = [r3(v.x), r3(v.z), r3(v.yaw)]; if (this.host && this.pair) d.pr = this.pairS(); const o = []; for (const t of this.T) if (t.own === this.me && t.hold < 0 && !t.rest && !(this.pair && t === this.cookie)) o.push([t.id, t.n, ...V6.map((k) => r2(t[k]))]); if (o.length) d.o = o; this.fast('b', d);
  }
  hearLate() { const at = this.at; this.late = this.late.filter((e) => { e.seen ??= this.clock; if (at !== null && e.t > at && this.clock - e.seen < .5) return true;
    if (e.k === 'kick') { this.spoon.flip(e.end); this.fly(e.end, e.v, e.id, false); } if (e.k === 'tip') this.spoon.flip(e.end);
    if (e.k === 'spoon') { const sp = this.spoon; if (e.n > sp.n || e.n === sp.n && !this.host) { if (this.drag && e.own === this.him) { this.drag = null; this.b.slow = 1; this.b.full = false; } sp.n = e.n; sp.own = e.own; if (e.own < 0) this.spTo = e.p; } }
    this.say('his', { ...e, what: e.k }); return false; }); }
  // the brother and the vacuum, a moment ago
  view(dt) {
    const B = this.buf, at = this.at; if (at === null || !B.length) return; while (B.length > 2 && B[1].t <= at) B.shift(); const a = B[0], z = B[1] || a, k = z === a || at <= a.t ? 0 : Math.min(1.6, (at - a.t) / (z.t - a.t)), far = hyp(a.p[0] - z.p[0], a.p[1] - z.p[1], a.p[2] - z.p[2]) > 6, p = far ? z.p : a.p.map((v, i) => v + ((i === 3 ? near(z.p[3], v) : z.p[i]) - v) * k), c = k < .5 ? a : z; const o = this.v, l0 = o?.l;
    this.v = { x: p[0], y: p[1], z: p[2], yaw: p[3], vx: p[4], vy: p[5], vz: p[6], mode: MODE[c.m], on: ['', 'spoon', 'vac'][c.on], g: !!c.gr, l: c.l, h: c.h, rs: a.rs && z.rs ? a.rs + (z.rs - a.rs) * k : c.rs || 0, dv: c.dv, lk: c.lk, stale: this.clock - this.off - this.buf.at(-1).t }; if (c.v) { const q = z.v && a.v ? a.v.map((v, i) => v + ((i === 2 ? near(z.v[2], v) : z.v[i]) - v) * k) : c.v; this.vq = q; } const sp = this.spoon; if (c.sp && sp.own === this.him) { const q = z.sp && a.sp ? a.sp.map((v, i) => v + ((i === 2 ? near(z.sp[2], v) : z.sp[i]) - v) * k) : c.sp; sp.set(...q); } else if (this.spTo) { sp.set(...this.spTo); this.spTo = null; }
    const v = this.v; if (this.ghost) { const g = this.ghost; g.t += dt; g.vy -= (g.vy > 0 ? G.up : G.down) * dt; g.y = Math.max(0, g.y + g.vy * dt); if (v.l !== g.l || g.t > 1.6) { this.ghost = null; this.ho = [g.x - v.x, g.y - v.y, g.z - v.z]; } else { this.hx = g.x; this.hy = g.y; this.hz = g.z; return; } }
    const hl = Math.exp(-dt * (this.pair ? 7 : 4.2)); this.ho = this.ho.map((q) => q * hl); if (this.pair) { const m = this.hand2(this.pair, -this.pair.ms); this.hx = m[0] + this.ho[0]; this.hy = m[1] + this.ho[1]; this.hz = m[2] + this.ho[2]; } else { this.hx = v.x + this.ho[0]; this.hy = v.y + this.ho[1]; this.hz = v.z + this.ho[2]; }
  }
}
export { heightOf, power, H, R };
