// One PC's side of the game: no DOM, no three.js, so two of these play in node (play-test.mjs).
// Who decides: the DRIVER's PC owns the van, the other cars and what the van knocks over. The SURGEON's PC owns everything in the back: hand, patient, loose things.
// Each sends the whole state of his half many times a second, so a lost message or a refresh never loses anything.
import { Van } from './van.js'; import { Back, LOB, LV } from './back.js'; import { LOOPS, LOOPLEN, along, clamp, turn, BAY } from './town.js';
export const DT = 1 / 60, TO = ['bau', 'brr']; const R2 = (x) => Math.round(x * 100) / 100;
const fresh = () => ({ sec: 0, drift: 0, air: 0, prop: 0, crash: 0, car: 0, splash: 0, win: 0, slip: 0, toot: 0, fit: 0, pinch: 0, bonk: 0, lob: 0, chain: 0 });
export class Game {
  constructor({ me, host, send, fast, state = null, lv = 1 }) { Object.assign(this, { me, him: 1 - me, host, send, fast, rtt: .1, out: [], clock: 0, q: 0, ready: false, dirty: false }); this.in = { gas: 0, brake: 0, hb: 0, left: 0, right: 0 }; this.mx = this.my = 0; this.chain = { n: 0, t: 0 }; this.S = this.newS(1, 0, lv); this.reset(); if (host) { if (state) this.load(state); this.ready = true; } }
  newS(run, drv, lv) { return { run, drv, lv, seed: Math.random() * 14 | 0, ph: 'go', gone: [], st: fresh() }; }
  get seat() { return this.S.drv === this.me ? 0 : 1; }
  reset() { const S = this.S; this.van = new Van(); this.back = new Back(S.lv, S.seed || 0); this.gone = new Set(S.gone); this.f = [0, -9.8, 0]; this.fT = [0, -9.8, 0]; this.to = null; this.kick = 0; this.kickT = 0; this.alt = 0; this.altD = 0; this.altT = 0; this.cars = []; const n = LV[S.lv].cars; for (let i = 0; i < n; i++) { const k = i % LOOPS.length, s = (i * 173 + 260) % LOOPLEN[k], p = along(k, s); this.cars.push({ id: i, k, s, off: 0, aside: 0, v: 7, out: 0, vx: 0, vz: 0, vr: 0, ...p }); } }
  emit(k, o = {}) { this.out.push({ k, ...o }); } ev(k, o = {}) { const d = { ...o, k, run: this.S.run }; this.send('e', d); this.event(d, this.me); }
  // ---------------------------------------------------------------- start, again, refresh
  full() { return { S: { ...this.S, gone: [...this.gone] }, van: this.van.pack(), back: this.back.pack() }; }
  load(f) { const same = this.ready && f.S.run === this.S.run, keepV = same && this.seat === 0 ? this.van : null, keepB = same && this.seat === 1 ? this.back : null, g = same ? [...this.gone] : [], cars = this.cars; this.S = { ...f.S, st: { ...fresh(), ...f.S.st } }; if (same) { for (const id of g) if (!this.S.gone.includes(id)) this.S.gone.push(id); } this.reset(); if (keepV) { this.van = keepV; this.cars = cars; } else this.van.unpack(f.van); if (keepB) this.back = keepB; else this.back.load(f.back); this.ready = true; if (!same) this.emit('build'); }
  push() { if (this.host) this.send('full', this.full()); } hello() { this.send('hello', 1); }
  again(swap, lv = this.S.lv) { if (this.host) { this.S = this.newS(this.S.run + 1, swap ? 1 - this.S.drv : this.S.drv, lv); this.reset(); this.dirty = true; this.push(); this.emit('build'); } else this.send('again', { swap, lv, run: this.S.run }); }
  recv(t, d) {
    if (t === 'hello') this.push(); else if (t === 'full') { if (!this.host) this.load(d); } else if (t === 'again') { if (d.run === this.S.run) this.again(d.swap, d.lv); } if (!this.ready) return;
    if (t === 'e') { if (d.run === this.S.run) this.event(d, this.him); } else if (d.run !== this.S.run) return;
    if (t === 'v' && this.seat === 1) { this.to = d; d.at = this.clock; this.fT = d.f; if (d.c) d.c.forEach((a, i) => { const c = this.cars[i]; if (c) c.to = a; }); this.S.st.sec = d.sec; } if (t === 'b' && this.seat === 0) { this.back.unpack(d, .6); }
  }
  // ---------------------------------------------------------------- mouse of the surgeon
  mouse(dx, dy) { this.mx += dx; this.my += dy; } btn(d) { if (this.seat === 1 && this.S.ph === 'go') this.back.press(d); }
  reset_van() { if (this.seat === 0 && this.S.ph === 'go' && !this.van.wet) { const [x, z, y] = this.van.safe; this.van.place(x, z, y); this.ev('tow'); } }
  // ---------------------------------------------------------------- one step, 60 a second
  step() {
    if (!this.ready) return; this.clock += DT; const drv = this.seat === 0, go = this.S.ph === 'go'; if (drv) this.drive(go); else this.treat(go); this.q++; if (this.chain.n && this.clock - this.chain.t > 5) this.chain.n = 0;
    if (drv && this.q % 2 === 0) this.fast('v', { run: this.S.run, v: this.van.pack(), f: this.van.feel().map(R2), sec: R2(this.S.st.sec), ...(this.q % 6 === 0 ? { c: this.cars.map((c) => [R2(c.x), R2(c.z), R2(c.yaw)]) } : {}) }); if (!drv && this.q % 3 === 0) this.fast('b', { run: this.S.run, ...this.back.pack() });
  }
  drive(go) {
    const v = this.van, i = this.in, b = this.back, S = this.S, st = S.st; if (go) st.sec += DT; let kick = 0; this.kickT = Math.max(0, this.kickT - DT); if (this.kickT > 0) kick += this.kick; if (b.fit > 0 && go) { kick += (Math.sin(this.clock * 7.5) > 0 ? 1 : -1) * .55; }
    if (b.T[LOB].st === 'cab' && go) { kick += Math.sin(this.clock * 2.7) * .5 + Math.sin(this.clock * 6.1) * .25; const d = i.left - i.right; this.altT += DT; if (this.altT > 1.1) this.alt = 0; if (d && d !== this.altD) { this.altD = d; this.altT = 0; if (++this.alt >= 5) { this.alt = 0; this.ev('shaken'); } } } else this.alt = 0;
    this.tugging = kick; this.traffic(); v.step(DT, go ? { gas: i.gas, brake: i.brake, hb: i.hb, steer: i.left - i.right, kick } : { brake: Math.abs(v.u) > .3 ? 1 : 0 }, this.gone, this.cars); if (v.drift) st.drift = Math.max(st.drift, v.dt);
    for (const h of v.hits) { const { k, ...o } = h; for (const q in o) if (typeof o[q] === 'number') o[q] = R2(o[q]); this.ev('v_' + k, o); }
    if (go && !v.air) for (const c of this.cars) { const d = Math.hypot(v.x - c.x, v.z - c.z); if (d < 9 && !c.out) { c.nm = Math.min(c.nm ?? 9, d); if (c.nm > 0 && d > c.nm + 1.2 && c.nm < 3.7 && v.sp > 13) { c.nm = -1; this.ev('near', { id: c.id }); } } else if (d > 12) c.nm = 9; else if (c.out) c.nm = -1; }
    if (go && Math.abs(v.x - BAY.x) < BAY.w && Math.abs(v.z - BAY.z) < BAY.d && v.sp < 1.6 && !v.air) { if (b.shut) this.ev('end', { st }); else if (this.clock - (this.toldBay || -9) > 6) { this.toldBay = this.clock; this.emit('notyet'); } }
  }
  treat(go) {
    const v = this.van, t = this.to, B = this.back; if (t) { const g = (this.ghost ??= new Van()).unpack(t.v), age = clamp(this.clock - t.at + this.rtt / 2, 0, .3), x = g.x + g.vx * age, z = g.z + g.vz * age, y = g.y + (g.air ? g.vy * age : 0), yaw = g.yaw + g.r * age, far = Math.hypot(x - v.x, z - v.z) > 9, k = far ? 1 : 1 - Math.exp(-DT * 11); v.x += v.vx * DT * (far ? 0 : 1); v.z += v.vz * DT * (far ? 0 : 1); v.x += (x - v.x) * k; v.z += (z - v.z) * k; v.y += (y - v.y) * (far ? 1 : 1 - Math.exp(-DT * 18)); v.yaw = turn(v.yaw + turn(yaw - v.yaw) * k); for (const q of ['pitch', 'roll', 'steer', 'r']) v[q] += (g[q] - v[q]) * (far ? 1 : .25); for (const q of ['vx', 'vz', 'vy', 'air', 'drift', 'dt', 'boost', 'wet']) v[q] = g[q]; v.sp = Math.hypot(g.vx, g.vz); v.u = -Math.sin(v.yaw) * v.vx - Math.cos(v.yaw) * v.vz; }
    for (let i = 0; i < 3; i++) this.f[i] += (this.fT[i] - this.f[i]) * (1 - Math.exp(-DT * (i === 1 ? 30 : 16))); for (const c of this.cars) if (c.to) { const k = Math.hypot(c.to[0] - c.x, c.to[1] - c.z) > 12 ? 1 : 1 - Math.exp(-DT * 7); c.x += (c.to[0] - c.x) * k; c.z += (c.to[1] - c.z) * k; c.yaw = turn(c.yaw + turn(c.to[2] - c.yaw) * k); }
    if (!go) return; if (!this.back.h.hurt) B.move(this.mx, this.my); this.mx = this.my = 0; B.step(DT, this.f, { sp: v.sp, air: v.air }); for (const e of B.out) { const { k, ...o } = e; if (k === 'knock' || k === 'pat') this.emit(k, o); else this.ev('b_' + k, o); } B.out.length = 0;
  }
  // ---------------------------------------------------------------- the other cars
  traffic() {
    const v = this.van; for (const c of this.cars) { const d = Math.hypot(v.x - c.x, v.z - c.z); c.aside = Math.max(0, c.aside - DT); if (c.out > 0) { c.x += c.vx * DT; c.z += c.vz * DT; c.yaw = turn(c.yaw + c.vr * DT); const q = Math.exp(-DT * 1.7); c.vx *= q; c.vz *= q; c.vr *= q; c.out -= d > 45 ? DT * 3 : DT * .2; if (c.out <= 0) { c.out = 0; c.vx = c.vz = c.vr = 0; } continue; }
      const sn = Math.sin(c.yaw), cs = Math.cos(c.yaw), dx = v.x - c.x, dz = v.z - c.z, ahead = -sn * dx - cs * dz, side = cs * dx - sn * dz; let want = c.aside ? 2.5 : 8; if (ahead > 0 && ahead < 13 && Math.abs(side) < 2.4) { want = 0; if (!c.honk) { c.honk = 6; this.ev('honk', { id: c.id }); } } for (const o of this.cars) if (o !== c && o.k === c.k) { const g = ((o.s - c.s) % LOOPLEN[c.k] + LOOPLEN[c.k]) % LOOPLEN[c.k]; if (g < 8) want = 0; } c.honk = Math.max(0, (c.honk || 0) - DT); c.v += (want - c.v) * Math.min(1, DT * (want < c.v ? 5 : 1.2)); c.s += c.v * DT; c.off += ((c.aside ? 2.9 : 0) - c.off) * Math.min(1, DT * 2.6);
      const p = along(c.k, c.s), q = along(c.k, c.s + 4), yw = Math.atan2(-(q.x - p.x), -(q.z - p.z)), lx = -Math.cos(p.yaw) * c.off, lz = Math.sin(p.yaw) * c.off; c.x += (p.x + lx - c.x) * Math.min(1, DT * 9); c.z += (p.z + lz - c.z) * Math.min(1, DT * 9); c.yaw = turn(c.yaw + turn(yw + (c.aside ? .25 * (c.off < 2 ? 1 : 0) : 0) - c.yaw) * Math.min(1, DT * 6)); c.vx = -sn * c.v; c.vz = -cs * c.v; }
  }
  // ---------------------------------------------------------------- what happened, on both PCs
  event(d, who) {
    const { S } = this, st = S.st, mine = who === this.me, k = d.k; if (S.ph !== 'go' && k !== 'end') return;
    { const n = k === 'near' ? 2 : k === 'v_boost' ? (d.big ? 2 : 1) : k === 'v_land' ? (d.sec > 1.5 ? 2 : d.sec > .7 ? 1 : 0) : k === 'v_prop' && this.clock - (this.propT ?? -9) > .7 ? 1 : 0, c = this.chain; if (n && k === 'v_prop') this.propT = this.clock; if (n) { c.n += n; c.t = this.clock; st.chain = Math.max(st.chain, c.n); this.emit('chain', { n: c.n }); } if (k === 'v_crash' && d.v > 6 || k === 'v_splash') c.n = 0; }
    if (k === 'v_prop') { this.gone.add(d.id); st.prop++; } if (k === 'v_crash' && d.v > 3) { st.crash++; if (d.what === 'car') st.car++; if (this.seat === 1 && d.v > 5) this.back.tickle(.08); } if (k === 'v_splash') st.splash++; if (k === 'v_land') { st.air = Math.max(st.air, d.sec); if (this.seat === 1 && d.sec > .5) this.back.tickle(.06); } if (k === 'v_boost') st.drift = Math.max(st.drift, d.sec);
    if (k === 'b_window') st.win++; if (k === 'b_slip') st.slip++; if (k === 'b_fit') st.fit++; if (k === 'b_pinch') st.pinch++; if (k === 'b_cab') st.lob++; if (k === 'b_bonk') { st.bonk++; if (this.seat === 0) { this.kick = (Math.random() < .5 ? -1 : 1) * .8; this.kickT = .28; } } if (k === 'shaken' && this.seat === 1) this.back.shaken();
    if (k === 'b_toot') { st.toot++; if (this.seat === 0) { const v = this.van; let n = 0; for (const c of this.cars) { const dx = c.x - v.x, dz = c.z - v.z, l = Math.hypot(dx, dz); if (l < 55 && !c.out && (-Math.sin(v.yaw) * dx - Math.cos(v.yaw) * dz > -6)) { c.aside = 4.5; n++; } } if (n) this.ev('moved', { n }); } }
    if (k === 'end') { if (S.ph === 'end') return; S.ph = 'end'; S.st = { ...st, sec: d.st.sec, drift: Math.max(st.drift, d.st.drift), air: Math.max(st.air, d.st.air), chain: Math.max(st.chain, d.st.chain || 0) }; this.back.h.hold = null; }
    this.emit(k, { ...d, who, mine }); if (/^(end|b_out|b_shut|b_opened|v_prop)$/.test(k)) this.dirty = true;
  }
}
