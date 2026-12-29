// Scrapball core: the whole game without pictures or sound. One Core runs on each PC.
// Host (me = 0) owns robots, machines, hearts and rooms. The BALL belongs to whoever is pulling it (b.auth): his PC moves it,
// judges his release, and reports what it hit. Handover happens during the whip-round, which the releaser's screen stretches by the
// round trip time so that the other PC's ball arrives exactly when the whip ends.
import { W, D, PR, clamp, wrap, radius, sizeOf, has, RSPD, RWORTH, UPS, ROOMS, MODE, GOLD, GOLD_T, EVENTS, SHIELD_SIZE, PANEL_SIZE, machR, windowOf, PERFECT, modeOf, speedFor, HEART_COINS, mutate, pushCircle, pushBox, inBox, aimAt, mulberry } from './rules.js';
const H = Math.hypot, clone = (o) => JSON.parse(JSON.stringify(o)), BDELAY = .07;
export const SWARM = 6, SWARM_T = 6;
export const newPlayer = (i) => ({ x: i ? 8 : -8, z: 0, vx: 0, vz: 0, a: i ? -Math.PI / 2 : Math.PI / 2, h: 0, hc: 0, flat: 0, inv: 0, cool: 0, lock: 0, sq: 0 });

export class Core {
  constructor({ me = 0, send = () => {}, fast = () => {}, seed = Date.now(), mode = 'normal', lesson = true, resume = null, onSave = () => {} } = {}) {
    this.mode = mode; this.lesson = lesson; this.onSave = onSave;
    this.me = me; this.host = me === 0; this.send = send; this.fast = fast; this.rand = mulberry(seed); this.t = 0; this.tick = 0; this.online = true; this.rtt = 0;
    this.out = []; this.input = { mx: 0, mz: 0, hold: false }; this.pl = [newPlayer(0), newPlayer(1)]; this.robots = []; this.byId = new Map(); this.dead = new Map(); this.lanes = []; this.flames = []; this.rid = 0;
    this.b = { m: 'idle', p: -1, last: -1, x: 0, z: 0, y: 1, vx: 0, vz: 0, dx: 1, dz: 0, q: 0, auth: 0, t: 0, V: 12, perf: 0, eta: 9, r: radius(1.5) }; this.vb = { x: 0, y: 1, z: 0 }; this.err = { x: 0, y: 0, z: 0 }; this.src = ''; this.buf = []; this.off = null; this.ghost = 0; this.idleT = 0;
    this.pend = []; this.evn = 0; this.ack = 0; this.dirty = 0; this.S = null;
    if (this.host) { if (!(resume && this.load(resume))) this.newRun(); }
  }
  get R() { return ROOMS[this.S.room]; }
  get size() { return sizeOf(this.S.mass); }
  say(k, d = {}) { this.out.push({ k, ...d }); if (this.host) this.send('fx', { k, ...d }); }

  // ---------- run and rooms (host) ----------
  // Everything needed to carry on after the host's page was closed. The room starts again, but broken machines, coins, ball size and the hearts it began with stay.
  save() { const S = this.S; if (!this.host || !S || S.phase === 'win') return; const lost = S.phase === 'lose'; this.onSave({ id: S.id, room: S.room, tut: S.tut, phase: S.phase === 'pick' ? 'pick' : '', offer: S.offer, machines: lost ? null : S.machines, panels: lost ? null : S.panels, coins: S.coins, barrels: lost ? null : S.barrels, hearts: lost ? S.maxH : Math.max(1, S.hearts), maxH: S.maxH, mass: S.mass, best: S.best, purse: S.purse, ups: S.ups, st: S.st, conts: S.conts + (lost ? 1 : 0) }, `Room ${S.room + 1} of ${ROOMS.length}`, S.mode); }
  load(d) { if (!ROOMS[d.room]) return false; this.newRun(d.room, { ...d, conts: (d.conts || 0) - 1 }, d); return true; }
  newRun(room = 0, keep, back) {
    const st = { kills: 0, passes: [0, 0], perfect: [0, 0], flats: [0, 0], early: [0, 0], hurts: [0, 0], machines: 0, coins: 0, time: 0, biggest: 1 };
    this.S = { id: keep?.id || Date.now().toString(36) + Math.floor(this.rand() * 1e6).toString(36), mode: this.mode, rid: this.rid ||= 1 + Math.floor(this.rand() * 1e9), run: (this.S?.run || 0) + 1, hearts: MODE[this.mode].hearts, maxH: MODE[this.mode].hearts, mass: keep ? back ? keep.mass : Math.max(2, keep.mass) : 1.5, streak: 0, best: keep?.best || 0, purse: keep?.purse || 0, ups: keep?.ups || [], st: keep?.st || st, conts: keep ? keep.conts + 1 : 0, fire: 0, tut: 0, tt: 0 };
    if (keep) { this.S.hearts = this.S.maxH = keep.maxH; } if (back) this.S.tut = back.tut || 0; this.startRoom(room, back);
    if (!room && !back && !this.lesson) { const S = this.S; S.tut = 5; S.mass = 2; for (const m of S.machines) delete m.off; } this.lesson = false; this.save();
  }
  startRoom(i, back) {
    const S = this.S, R = ROOMS[i]; Object.assign(S, { room: i, phase: 'intro', pt: i ? 4.2 : 2.2, machines: clone(R.machines).map((m) => (m.late && (m.off = 1), m)), barrels: [], coins: [], panels: R.panels ? R.panels.map(() => 1) : null, cling: [0, 0], sw: [0, 0], fire: 0, offer: null, votes: null, again: [0, 0], stun: 4, streak: 0, rt: 0 });
    if (i > 0) { S.tut = 9; if (S.hearts < S.maxH && modeOf(S).heal) S.hearts++; } if (back) { S.pt = 2.6; S.hearts = clamp(back.hearts || S.maxH, 1, S.maxH); for (const k of ['machines', 'panels', 'coins', 'barrels']) if (back[k] && (k !== 'machines' || back[k].length === R.machines.length)) S[k] = clone(back[k]); } S.h0 = S.hearts;
    this.robots = []; this.byId.clear(); this.spawnT = 0; this.respT = 16; this.laneT = 7; this.nid ??= 1; this.lanes = []; this.flames = [];
    for (let k = S.barrels.length; k < R.barrels; k++) this.placeItem(S.barrels, 1.2); for (let k = S.coins.length; k < R.coins; k++) this.placeItem(S.coins, .6);
    const [bx, bz] = R.ball || [0, 0]; this.setBall({ q: this.b.q + 1, auth: 0, m: 'idle', p: -1, x: bx, z: bz }, true); this.say('room', { i, back: back ? 1 : 0 }); this.applyRoom(i); this.dirty = 1;
    if (back?.phase === 'pick' && back.offer) Object.assign(S, { phase: 'pick', pt: 30, offer: back.offer, votes: [-1, -1] }); else if (S.machines.every((m) => !m.n)) Object.assign(S, { phase: 'clear', pt: 1.2 });
    this.evt = !back && i > 0 && !R.boss && this.rand() < .5 ? { k: EVENTS.filter((k) => k !== this.lastEvt)[Math.floor(this.rand() * (this.lastEvt ? 2 : 3))], at: 10 + this.rand() * 12 } : null; if (!back) this.save();
  }
  // Surprises. The golden robot runs about for 10 seconds; coin rain puts every coin back; a power surge sets the ball on fire.
  surprise(k) { const S = this.S; this.lastEvt = k; this.dirty = 1; let x = 0, z = 0;
    if (k === 'gold') { const far = this.R.hatches.map((c) => [Math.min(...this.pl.map((p) => H(p.x - c[0], p.z - c[1]))), c]).sort((a, b) => b[0] - a[0])[0][1]; [x, z] = [clamp(far[0], -W + 1, W - 1), clamp(far[1], -D + 1, D - 1)]; const r = { id: this.nid++, ty: 4, st: 0, t: 0, p: 0, x, z, vx: 0, vz: 0, a: 0, tx: 0, tz: 0, stun: 0, go: 99, k: 1 }; this.robots.push(r); this.byId.set(r.id, r); }
    if (k === 'rain') S.coins.forEach((c, i) => { if (!c[2]) this.placeItem(S.coins, .6, i); }); if (k === 'surge') S.fire = 9;
    this.say('event', { e: k, x, z }); }
  bank(n) { const S = this.S; S.purse += n; if (S.purse >= HEART_COINS) { S.purse -= HEART_COINS; if (S.hearts < S.maxH) { S.hearts++; this.say('heart', {}); } else { S.mass = Math.min(14, S.mass + 1); this.say('bonus', {}); } } }
  golden(at) { const g = at.find((a) => a[2] === 4); if (g && this.S.phase === 'play') { this.S.st.coins += GOLD; this.say('gold', { x: g[0], z: g[1], n: GOLD }); this.bank(GOLD); } }
  applyRoom(i) { const [sx, sz] = ROOMS[i].start || [8, 0], me = this.me; Object.assign(this.pl[me], newPlayer(me), { x: me ? sx : -sx, z: sz, hc: this.pl[me].hc + 1, lock: 1 }); this.lanes = []; this.flames = []; this.dead.clear(); }
  free(x, z, r) { const S = this.S, R = this.R, o = { x, z }; const hit = (c, cr) => H(x - c.x, z - c.z) < r + cr; return !(S.machines.some((m) => hit(m, machR(m) + .6)) || R.pillars?.some((p) => hit(p, p.r)) || R.panels?.some((p) => inBox(o, p, r)) || R.shred?.some((p) => inBox(o, p, r + .5)) || S.barrels.some((b) => H(b[0] - x, b[1] - z) < 2 + r)); }
  placeItem(arr, r, idx = -1) { for (let k = 0; k < 40; k++) { const x = (this.rand() * 2 - 1) * (W - 2), z = (this.rand() * 2 - 1) * (D - 1.6); if (this.free(x, z, r) && H(x, z) > 2) { const v = [+x.toFixed(2), +z.toFixed(2), 1]; if (idx < 0) arr.push(v); else arr[idx] = v; return; } } }

  // ---------- network ----------
  hello() { if (this.host) return; this.send('hello', {}); }
  recv(type, d) {
    const S = this.S, o = 1 - this.me;
    if (type === 'hello' && this.host) { this.ack = 0; this.pl[1].hc = 0; this.pl[1].h = 0; this.send('S', { ...S, ack: 0 }); this.send('own', { ...this.packBall(), force: 1 }); this.lastS = this.t; return; }
    if (type === 'S' && !this.host) { let old = S; if (d.rid !== this.rid) { const again = this.rid && S; this.rid = d.rid; this.pend = []; this.evn = 0; this.b.q = -1; this.b.auth = 0; this.b.m = 'idle'; this.buf = []; this.off = null; this.dead.clear(); this.later = null; old = null; this.pl[0] = newPlayer(0); if (again) this.hello(); } this.S = d; this.pend = this.pend.filter((e) => e.n > d.ack); for (const e of this.pend) mutate(d, { ...e }); if (old && old.room === d.room && old.run === d.run && old.phase === d.phase) return; if (!old || old.room !== d.room || old.run !== d.run) { this.applyRoom(d.room); this.robots = []; this.byId.clear(); if (!old && !S) this.out.push({ k: 'room', i: d.room }); } return; }
    if (!S) return;
    if (type === 'pl') { const p = this.pl[o]; p.nx = d.x; p.nz = d.z; p.vx = d.vx; p.vz = d.vz; p.flat = d.f; p.inv = d.i; p.na = d.a; p.nt = this.t; p.sw = d.w; if (d.c >= p.hc) { p.hc = d.c; p.h = d.h; } if (H(p.x - d.x, p.z - d.z) > 6) { p.x = d.x; p.z = d.z; } return; }
    if (type === 'h') { const p = this.pl[o]; if (d.c >= p.hc) { p.hc = d.c; p.h = d.h; } return; }
    if (type === 'own') { const b = this.b; if (d.q > b.q || d.force || (d.q === b.q && !this.host)) this.setBall(d); return; }
    if (type === 'b') { const b = this.b; if (d.q !== b.q || b.auth === this.me) return; // a snapshot newer than its handover message: wait for that message
      const of = this.t - d.t; this.off = this.off === null || Math.abs(of - this.off) > 1 ? of : Math.min(this.off + .0007, of); this.buf.push(d); if (this.buf.length > 24) this.buf.shift(); return; }
    if (type === 'r' && !this.host) return this.recvRobots(d);
    if (type === 'fx' && !this.host) { this.fxIn(d); return; }
    if (type === 'ev' && this.host) { this.ack = Math.max(this.ack, d.n); this.apply(d, 1); return; }
    if (type === 'cmd' && this.host) this.cmd(d.c, 1, d.v);
  }
  fxIn(d) { if (d.k === 'free' && d.p === this.me) this.unflat(); if (d.k === 'lane') this.lanes.push({ ...d, t: 0 }); if (d.k === 'kill') for (const id of d.ids) { this.dead.set(id, this.t); } this.out.push(d); }
  recvRobots(d) {
    const seen = new Set(); for (let i = 0; i < d.length; i += 6) { const id = d[i], x = d[i + 3] / 50, z = d[i + 4] / 50; seen.add(id); if (this.dead.has(id)) continue; let r = this.byId.get(id); if (!r) { r = { id, x, z, vx: 0, vz: 0, a: d[i + 5] / 20, t: 0 }; this.byId.set(id, r); this.robots.push(r); }
      r.ty = d[i + 1]; r.st = d[i + 2] & 7; r.p = d[i + 2] >> 3; r.nx = x; r.nz = z; r.na = d[i + 5] / 20; }
    for (let i = this.robots.length - 1; i >= 0; i--) { const r = this.robots[i]; if (!seen.has(r.id) || this.dead.has(r.id)) { this.robots.splice(i, 1); this.byId.delete(r.id); } } for (const [id, t] of this.dead) if (this.t - t > 1.5) this.dead.delete(id);
  }
  packBall() { const b = this.b, q = (v) => Math.round(v * 1000) / 1000; return { q: b.q, auth: b.auth, m: b.m, p: b.p, last: b.last, x: q(b.x), y: q(b.y), z: q(b.z), vx: q(b.vx), vz: q(b.vz), dx: q(b.dx), dz: q(b.dz), t0: q(b.t), V: q(b.V), perf: b.perf, dud: b.dud ? 1 : 0, wh: b.wh, ca: b.ca, wind: b.wind }; }
  setBall(d, own) { const b = this.b; Object.assign(b, { q: d.q, auth: d.auth, m: d.m, p: d.p, last: d.last ?? b.last, x: d.x, z: d.z, y: d.y ?? b.r, vx: d.vx || 0, vz: d.vz || 0, dx: d.dx ?? b.dx, dz: d.dz ?? b.dz, t: d.t0 || 0, V: d.V || b.V, perf: d.perf || 0, dud: d.dud, wh: d.wh, ca: d.ca, wind: d.wind || 0, eta: 9 }); this.buf = []; this.src = ''; this.ghost = b.auth === this.me ? 0 : 1;
    if (own) return this.send('own', this.packBall());
    // The ball was handed to me but I am not holding: hands off, so it flies on the way it was going.
    if (b.auth === this.me && b.m === 'whip' && !this.pl[this.me].h && !d.force) { const w = b.wh; this.handsOff(b, w.ax, w.az, w.ux, w.uz, w.from); this.claim(this.me); } }
  claim(auth) { this.b.q++; this.b.auth = auth; this.buf = []; this.ghost = auth === this.me ? 0 : 1; this.send('own', this.packBall()); }

  // ---------- events ----------
  // Something my ball or my body did. The guest predicts it at once; the host makes it real.
  ev(e) { if (this.host) return this.apply(e, 0); e.n = ++this.evn; this.pend.push(e); mutate(this.S, e); this.send('ev', e); if (e.k === 'kill') for (const id of e.ids) this.kill1(id); if (e.k !== 'hurt') this.out.push({ mine: 1, ...e }); }
  kill1(id) { const r = this.byId.get(id); if (!r) return null; this.byId.delete(id); this.robots.splice(this.robots.indexOf(r), 1); this.dead.set(id, this.t); return r; }
  apply(e, from) {
    const S = this.S, st = S.st; delete e.r; this.dirty = 1; const echo = (d) => { this.out.push(d); if (from === 0) this.send('fx', d); };
    if (e.k === 'kill') { const ids = [], w = [], at = []; e.ids.forEach((id, i) => { const r = this.kill1(id); if (r) { ids.push(id); w.push(RWORTH[r.ty]); at.push(e.at[i]); if (this.b.thief === id) this.b.thief = 0; } }); if (!ids.length) return; Object.assign(e, { ids, w, at }); mutate(S, e); st.kills += ids.length; st.biggest = Math.max(st.biggest, sizeOf(S.mass)); echo(e); this.golden(at); return; }
    if (S.phase !== 'play' && e.k !== 'rel') { if (e.k === 'flat') echo(e); return; }
    if (e.k === 'coin') st.coins += e.i.filter((i) => S.coins[i]?.[2]).length;
    if (e.k === 'barrel' && !S.barrels[e.i]?.[2]) return;
    if (e.k === 'hurt') return this.hurt(e.p, e.how);
    mutate(S, e); echo(e);
    if (e.k === 'coin') this.bank(0);
    if (e.k === 'barrel') this.boom(S.barrels[e.i][0], S.barrels[e.i][1], 4.3, 'barrel');
    if (e.k === 'clang') { const r = this.byId.get(e.id); if (r) { r.stun = 1.1; r.vx = e.vx * .5; r.vz = e.vz * .5; } }
    if (e.k === 'rel') { st.passes[e.p]++; if (e.perf) st.perfect[e.p]++; const near = this.robots.filter((r) => r.st === 2 && r.p === e.p); if (e.perf && has(S, 'boom')) { near.push(...this.robots.filter((r) => r.st !== 2 && H(r.x - e.x, r.z - e.z) < 4.6)); this.say('boom', { x: e.x, z: e.z, r: 4.6 }); } if (near.length) this.hostKill(near, 'shake', e.x, e.z);
      if (has(S, 'zap') && S.streak % 3 === 0) { const l = [...this.robots].sort((a, b) => H(a.x - this.b.x, a.z - this.b.z) - H(b.x - this.b.x, b.z - this.b.z)).slice(0, 6); if (l.length) { this.say('zap', { x: this.b.x, z: this.b.z, to: l.map((r) => [+r.x.toFixed(1), +r.z.toFixed(1)]) }); this.hostKill(l, 'zap', this.b.x, this.b.z); } }
      if (S.tut === 1 && e.p === 0 || S.tut === 2 && e.p === 1) { S.tut++; S.streak = 0; this.say('tut', { s: S.tut }); } else if (S.tut === 3 && S.streak >= 4) { S.tut = 4; this.say('tut', { s: 4 }); } }
    if (e.k === 'early') st.early[e.p]++;
    if (e.k === 'flat') { st.flats[e.p]++; if (!e.inv) this.hurt(e.p, 'flat'); }
    if (e.k === 'free') { if (e.p === this.me) this.unflat(); }
    if (e.k === 'mach' && (e.r === 'break' || e.r === 'stage' || e.r === 'hit')) { if (e.r !== 'hit') st.machines++; const m = S.machines[e.i]; this.boom(m.x, m.z, e.r === 'stage' ? 7 : e.r === 'hit' ? 3.5 : 6, 'mach'); if (e.r === 'stage') { S.stun = 5; } if (S.tut === 4 && e.r === 'break') { S.tut = 5; for (const k of S.machines) delete k.off; this.say('tut', { s: 5 }); } this.save(); }
  }
  hostKill(list, how, x, z) { const e = { k: 'kill', how, x, z, ids: list.map((r) => r.id), w: list.map((r) => RWORTH[r.ty]), at: list.map((r) => [+r.x.toFixed(2), +r.z.toFixed(2), r.ty]) }; for (const id of e.ids) { this.kill1(id); if (this.b.thief === id) this.b.thief = 0; } mutate(this.S, e); this.S.st.kills += list.length; this.dirty = 1; this.out.push(e); this.send('fx', e); this.golden(e.at); }
  boom(x, z, r, why) { this.say('boom', { x, z, r, why }); const l = this.robots.filter((o) => H(o.x - x, o.z - z) < r); if (l.length) this.hostKill(l, 'boom', x, z); this.S.barrels.forEach((b, i) => { if (b[2] && H(b[0] - x, b[1] - z) < r) { b[2] = 0; this.later ??= []; this.later.push([.16, () => { this.say('barrel', { i }); this.boom(b[0], b[1], 4.3, 'barrel'); }]); } }); }
  hurt(p, how) { const S = this.S; if (S.phase !== 'play') return; S.st.hurts[p]++; if (S.room > 0) S.hearts--; S.streak = 0; this.dirty = 1; this.say('hurt', { p, how, left: S.hearts }); if (S.hearts <= 0) { S.phase = 'lose'; S.pt = 2; this.say('lose', {}); this.save(); } }
  unflat() { const p = this.pl[this.me]; if (p.flat > 0) { p.flat = 0; p.inv = 2; } }
  cmd(c, p = this.me, v) {
    if (!this.host) { this.send('cmd', { c, v }); if (c === 'vote' && this.S.votes) this.S.votes[this.me] = v; if (c === 'again') this.S.again[this.me] = v; return; }
    const S = this.S; this.dirty = 1; if (c === 'vote' && S.phase === 'pick') S.votes[p] = v; if (c === 'again' && (S.phase === 'win' || S.phase === 'lose')) S.again[p] = v; if (c === 'skip' && S.room === 0 && S.tut < 5) { S.tut = 5; S.mass = Math.max(S.mass, 2); for (const k of S.machines) delete k.off; this.say('tut', { s: 5 }); }
  }

  // ---------- step ----------
  step(dt) {
    if (!this.S || !this.online) return; this.t += dt; this.tick++; const S = this.S;
    this.stepMe(dt); this.stepOther(dt); if (!this.host) this.stepRobotsView(dt); this.stepBall(dt); if (this.host) this.stepHost(dt);
    if (S.fire > 0) S.fire = Math.max(0, S.fire - dt); for (let i = this.lanes.length - 1; i >= 0; i--) { const l = this.lanes[i]; l.t += dt; if (l.t > l.tel + l.dur) this.lanes.splice(i, 1); }
    if (this.tick % 4 === 0) { const p = this.pl[this.me], b = this.b, q = (v) => Math.round(v * 100) / 100; this.fast('pl', { x: q(p.x), z: q(p.z), vx: q(p.vx), vz: q(p.vz), a: q(p.a), h: p.h, c: p.hc, f: q(p.flat), i: q(p.inv) }); if (b.auth === this.me) this.fast('b', { q: b.q, t: q(this.t) + 0, m: b.m, p: b.p, x: q(b.x), y: q(b.y), z: q(b.z), vx: q(b.vx), vz: q(b.vz), eta: q(b.eta), V: q(b.V), perf: b.perf }); }
    if (this.host) { if (this.tick % 8 === 0) { const a = []; for (const r of this.robots) a.push(r.id, r.ty, r.st | (r.p || 0) << 3, Math.round(r.x * 50), Math.round(r.z * 50), Math.round(wrap(r.a) * 20)); this.fast('r', a); } if (this.dirty && this.t - (this.lastS || 0) > .06 || this.t - (this.lastS || 0) > 1) { this.dirty = 0; this.lastS = this.t; this.send('S', { ...S, ack: this.ack }); } }
  }
  allowed(p) { const S = this.S; return S.phase === 'play' && !(S.tut === 0 || S.tut === 1 && p === 1 || S.tut === 2 && p === 0); }
  stepMe(dt) {
    const p = this.pl[this.me], S = this.S, R = this.R, i = this.input; p.flat = Math.max(0, p.flat - dt); p.inv = Math.max(0, p.inv - dt); p.cool = Math.max(0, p.cool - dt); p.turn = this.b.last === 1 - this.me || this.pl[1 - this.me].flat > 0 || S.tut < 3 ? 0 : Math.max(0, (p.turn || 0) - dt); // after my throw it is my brother's turn for a moment
    if (!i.hold) p.lock = 0; const h = i.hold && !p.lock && p.flat <= 0 && S.phase === 'play' ? 1 : 0; if (h !== p.h) { p.h = h; p.hc++; this.send('h', { h, c: p.hc }); }
    const cl = S.cling[this.me] || 0, swarmed = cl >= SWARM, stuck = p.flat > 0 || S.phase === 'pick' || S.phase === 'lose' || S.phase === 'win'; let l = H(i.mx, i.mz) || 1; if (l < 1) l = 1;
    const v = (p.h ? 5 : 8.6) * (has(S, 'boots') ? 1.25 : 1) * (1 - Math.min(cl, SWARM) * .08), tx = stuck ? 0 : i.mx / l * v, tz = stuck ? 0 : i.mz / l * v, k = 1 - Math.exp(-dt * (R.ice && !stuck ? 2.4 : 16));
    p.vx += (tx - p.vx) * k; p.vz += (tz - p.vz) * k; let ex = 0, ez = 0; for (const b of R.belts || []) if (inBox(p, b)) ex += b.vx * (p.flat > 0 ? .5 : 1);
    if (swarmed && R.shred) { let s = R.shred[0]; for (const o of R.shred) if (H(o.x - p.x, o.z - p.z) < H(s.x - p.x, s.z - p.z)) s = o; const d = H(s.x - p.x, s.z - p.z) || 1; ex += (s.x - p.x) / d * 2.6; ez += (s.z - p.z) / d * 2.6; }
    p.x += (p.vx + ex) * dt; p.z += (p.vz + ez) * dt; this.solid(p, PR); if (H(p.vx, p.vz) > .6) p.a = Math.atan2(p.vx, p.vz); const bb = this.b; if (p.h) p.a = Math.atan2(bb.x - p.x, bb.z - p.z);
    if (S.phase !== 'play') return;
    if (R.shred && p.inv <= 0) for (const s of R.shred) if (inBox(p, s, -.1)) { this.ev({ k: 'hurt', p: this.me, how: 'shred' }); const [sx, sz] = R.start || [8, 0]; this.out.push({ k: 'respawn', x: p.x, z: p.z }); Object.assign(p, { x: this.me ? sx : -sx, z: sz, vx: 0, vz: 0, flat: 1.2, inv: 4, lock: 1 }); }
    for (const l of this.lanes) if (l.t > l.tel && p.inv <= 0 && this.inLane(p, l, PR * .6)) { this.ev({ k: 'hurt', p: this.me, how: 'burn' }); p.flat = 1.6; p.inv = 4; p.lock = 1; }
    if (this.tick % 6 === 0) { const c = []; S.coins.forEach((o, i) => { if (o[2] && H(o[0] - p.x, o[1] - p.z) < 1.25) c.push(i); }); if (c.length) this.ev({ k: 'coin', i: c, p: this.me }); }
  }
  inLane(o, l, m = 0) { const dx = l.x2 - l.x, dz = l.z2 - l.z, L = H(dx, dz) || 1, a = ((o.x - l.x) * dx + (o.z - l.z) * dz) / L, c = Math.abs((o.x - l.x) * dz - (o.z - l.z) * dx) / L; return a > 0 && a < L && c < l.w / 2 + m; }
  solid(o, r) { const S = this.S, R = this.R; for (const m of S.machines) if (m.n && !m.off) pushCircle(o, r, m, machR(m)); for (const p of R.pillars || []) pushCircle(o, r, p, p.r); R.panels?.forEach((b, i) => { if (S.panels[i]) pushBox(o, r, b); }); o.x = clamp(o.x, -W + r, W - r); o.z = clamp(o.z, -D + r, D - r); }
  stepOther(dt) { const p = this.pl[1 - this.me]; if (p.nx === undefined) return; const a = Math.min(.12, this.t - p.nt), k = 1 - Math.exp(-dt * 14); p.x += p.vx * dt; p.z += p.vz * dt; p.x += (p.nx + p.vx * a - p.x) * k; p.z += (p.nz + p.vz * a - p.z) * k; let da = wrap(p.na - p.a); if (da > Math.PI) da -= Math.PI * 2; p.a += da * k; }
  stepRobotsView(dt) { const k = 1 - Math.exp(-dt * 10); for (const r of this.robots) { r.t += dt; if (r.st === 2) { this.clingPos(r); continue; } r.x += (r.nx - r.x) * k; r.z += (r.nz - r.z) * k; let da = wrap(r.na - r.a); if (da > Math.PI) da -= Math.PI * 2; r.a += da * k; } }
  clingPos(r) { const p = this.pl[r.p], a = r.id * 2.4; r.x = p.x + Math.cos(a) * .62; r.z = p.z + Math.sin(a) * .62; r.a = Math.atan2(p.x - r.x, p.z - r.z); }

  // ---------- the ball ----------
  stepBall(dt) {
    const b = this.b, S = this.S, me = this.pl[this.me], pv = { x: b.x, z: b.z }; const tr = radius(S.mass); b.r += (tr - b.r) * (1 - Math.exp(-dt * 7));
    // pull it if it is free
    if (me.h && this.allowed(this.me) && me.cool <= 0 && !(me.turn > 0) && (b.m === 'idle' || b.m === 'carry' && !(b.ca?.lock && !b.dud && b.t < 1.2) && !(b.last === this.me && b.t < .9 && !b.dud))) this.startPull();
    b.t += dt;
    if (b.auth === this.me) this.moveBall(dt, true); else this.followBall(dt);
    const key = b.auth + ':' + this.ghost + ':' + b.q, v = this.vb, e = this.err; if (key !== this.src) { this.src = key; if (H(v.x - b.x, v.z - b.z) < 40 && S.phase === 'play') { e.x = v.x - b.x; e.y = v.y - b.y; e.z = v.z - b.z; } else e.x = e.y = e.z = 0; } else if (H(b.x - pv.x, b.z - pv.z) > .55) { e.x += pv.x - b.x; e.z += pv.z - b.z; } // a push out of a wall or machine glides instead of snapping
    const f = Math.exp(-dt * 9); e.x *= f; e.y *= f; e.z *= f; v.x = b.x + e.x; v.y = b.y + e.y; v.z = b.z + e.z;
  }
  startPull() {
    const b = this.b, p = this.pl[this.me], v = this.vb; b.x = v.x; b.z = v.z; b.y = Math.max(b.r, v.y); const dx = p.x - b.x, dz = p.z - b.z, d = H(dx, dz) || 1; let ux = dx / d, uz = dz / d;
    if (b.m === 'carry' && H(b.vx, b.vz) > 3) { const s = H(b.vx, b.vz); b.dx = b.vx / s; b.dz = b.vz / s; } else if (d < 7) { b.dx = -ux; b.dz = -uz; } else { b.dx = ux; b.dz = uz; }
    b.thief = 0; b.m = 'fly'; b.armed = 0; b.p = this.me; b.t = 0; b.wind = 1; b.perf = 0; b.dud = 0; b.V = speedFor(this.S); b.eta = 9; this.claim(this.me); this.out.push({ k: 'pull', p: this.me }); if (this.host) this.send('fx', { k: 'pull', p: 0 }); 
  }
  followBall(dt) {
    const b = this.b, B = this.buf, whipping = this.ghost === 1 && b.m === 'whip' && b.t < b.wh.T;
    if (!whipping && B.length) { const t = this.t - this.off - BDELAY; let i = B.length - 1; while (i > 0 && B[i].t > t) i--; const a = B[i], c = B[i + 1]; if (t >= a.t && !(this.ghost && a.m === 'whip')) { this.ghost = 0; const k = c ? clamp((t - a.t) / (c.t - a.t || 1), 0, 1) : 0, ex = c ? 0 : Math.min(.15, t - a.t); b.x = c ? a.x + (c.x - a.x) * k : a.x + a.vx * ex; b.z = c ? a.z + (c.z - a.z) * k : a.z + a.vz * ex; b.y = c ? a.y + (c.y - a.y) * k : a.y; b.vx = a.vx; b.vz = a.vz; if (b.m !== a.m) { b.m = a.m; b.t = 0; } b.p = a.p; b.eta = a.eta; b.V = a.V; b.perf = a.perf; return; } }
    if (this.ghost && !(b.m === 'smash' && !b.ca)) this.moveBall(dt, false);
  }
  etaOf(b, p) { const gap = H(b.x - p.x, b.z - p.z) - b.r - PR, closing = (b.dx * (p.x - b.x) + b.dz * (p.z - b.z)) > 0; return closing && b.armed ? gap / b.V : 9; }
  // live = this PC owns the ball: judge and report. Otherwise just predict the picture.
  moveBall(dt, live) {
    const b = this.b, S = this.S, R = this.R, me = this.pl[this.me]; this.thud = 0;
    if (b.m === 'idle') { b.vx = b.vz = 0; b.y += (b.r - b.y) * Math.min(1, dt * 14); if (live && this.host) this.idleBall(dt); return; }
    if (b.m === 'smash') { b.vx = b.vz = 0; if (b.t > b.ca.hold && live) { const c = b.ca; b.dud = 1; this.carry(b, c.nx, c.nz, 0, b.last, 1); } return; }
    if (b.m === 'whip') { const w = b.wh, k = Math.min(1, b.t / w.T), a = w.th + w.s * w.sweep * k ** (w.e || 1), q = Math.min(1, k * 2.2), rr = w.d0 + (w.r1 - w.d0) * q * q * (3 - 2 * q), ox = b.x, oz = b.z; b.x = clamp(w.ax + Math.cos(a) * rr, -W + b.r * .7, W - b.r * .7); b.z = clamp(w.az + Math.sin(a) * rr, -D + b.r * .6, D - b.r * .6); b.y = b.r + Math.sin(k * Math.PI) * 1.4; b.vx = (b.x - ox) / dt; b.vz = (b.z - oz) / dt; if (live) this.sweep(ox, oz, .45);
      if (k >= 1) { b.dx = -Math.sin(a) * w.s; b.dz = Math.cos(a) * w.s; b.m = 'fly'; b.t = 0; b.wind = 0; b.armed = 0; b.p = w.to; } return; }
    if (b.m === 'fly') { const p = this.pl[b.p]; if (!p) { b.m = 'idle'; return; } const dx = p.x - b.x, dz = p.z - b.z, d = H(dx, dz) || 1, k = 1 - Math.exp(-dt * (3.2 + 46 / d + b.t * 2.2)); let ux = dx / d, uz = dz / d;
      if (b.p === this.me && live) { b.eta = this.etaOf(b, p); if (!p.h) return this.release(); }
      if (d > 5) for (const r of this.robots) if (r.ty === 3 && r.st === 1) { const mx = r.x - b.x, mz = r.z - b.z, m = H(mx, mz); if (m < 6 && m > .1) { const f = 1.1 * (1 - m / 6); ux += mx / m * f; uz += mz / m * f; } }
      // Never arrive without warning: a ball that starts too close first swings away, and only then counts as incoming.
      if (!b.armed) { const gap = d - b.r - PR; if (gap > 4.5 + b.V * .1 || gap > 3 && b.t > 1.2) b.armed = 1; else { const c = H(b.x, b.z) || 1; ux = -ux - b.x / c * .9; uz = -uz - b.z / c * .9; const l = H(ux, uz) || 1; ux /= l; uz /= l; } }
      if (b.dx * ux + b.dz * uz < -.85) { ux += b.dz * 1.2; uz -= b.dx * 1.2; } // flying straight away: turn in a curve, never stay balanced
      b.dx += (ux - b.dx) * k; b.dz += (uz - b.dz) * k; const n = H(b.dx, b.dz) || 1; b.dx /= n; b.dz /= n; const w = b.wind ? Math.min(1, b.t / .45) : 1, sp = b.V * (!b.armed && d < 6 ? .8 : b.wind ? .12 + .88 * w * w : 1); b.vx = b.dx * sp; b.vz = b.dz * sp; const ox = b.x, oz = b.z; b.x += b.vx * dt; b.z += b.vz * dt; b.y += (b.r + (b.wind && w < 1 ? Math.abs(Math.sin(b.t * 24)) * .12 : 0) - b.y) * Math.min(1, dt * 16);
      if (b.leap > 0) { b.leap -= dt; b.y += (b.r + 1.6 - b.y) * Math.min(1, dt * 20); } this.obstacles(b, live); if (b.m !== 'fly') return; if (H(b.x - ox, b.z - oz) < sp * dt * .3) { b.stuck = (b.stuck || 0) + dt; if (b.stuck > .22) { b.stuck = 0; b.leap = .7; } } else b.stuck = 0; // wedged: jump over
      if (live) { this.sweep(ox, oz, .4); b.eta = this.etaOf(b, p); if (b.armed && b.eta < -modeOf(S).late && b.p === this.me) this.flatten(); else if (b.t > 7) { this.carry(b, b.dx, b.dz, 0, b.p, 1); this.claim(this.me); } } return; }
    if (b.m === 'carry') { const c = b.ca; if (!c) { b.m = 'idle'; return; } const f = clamp(1 - (c.s - c.range * .55) / (c.range * .45), .1, 1), sp = c.V * f, ox = b.x, oz = b.z, was = c.s; c.s += sp * dt; b.dx = c.ux; b.dz = c.uz; b.vx = c.ux * sp; b.vz = c.uz * sp; b.x += b.vx * dt; b.z += b.vz * dt; const hop = c.L > 0 && c.s < c.L; b.y = b.r + (hop ? Math.sin(c.s / c.L * Math.PI) * (1.7 + b.r * .15) : 0); if (c.L > 0 && was < c.L && c.s >= c.L) { this.thud = 1; if (live) { this.sweep(b.x, b.z, 1.4); this.ev({ k: 'thud', x: b.x, z: b.z, sz: this.size }); if (b.m !== 'carry') return; } }
      this.obstacles(b, live); if (b.m !== 'carry') return; if (live && !(hop && b.y - b.r > 1.1)) this.sweep(ox, oz, b.dud ? .1 : .4); if (c.s >= c.range && live) { b.m = 'idle'; b.vx = b.vz = 0; b.p = -1; b.t = 0; this.claim(0); } }
  }
  obstacles(b, live) {
    const S = this.S, R = this.R, fly = b.m === 'fly', c = b.ca;
    const slide = (n) => { if (!fly) { const dot = c.ux * n.nx + c.uz * n.nz; if (dot < 0) { c.ux -= 1.7 * dot * n.nx; c.uz -= 1.7 * dot * n.nz; const l = H(c.ux, c.uz) || 1; c.ux /= l; c.uz /= l; c.V *= .8; } return; } let tx = -n.nz, tz = n.nx, d = b.dx * tx + b.dz * tz; if (Math.abs(d) < .05) d = 1; if (d < 0) { tx = -tx; tz = -tz; } if (b.dx * n.nx + b.dz * n.nz < 0) { b.dx = tx * .97 + n.nx * .1; b.dz = tz * .97 + n.nz * .1; } };
    if (!(fly && b.leap > 0)) for (const p of R.pillars || []) { const n = pushCircle(b, b.r * .85, p, p.r); if (n) { slide(n); if (live) { if (p.hot && S.fire < 5) this.ev({ k: 'fire', x: p.x, z: p.z }); this.scrape(b, n); } } }
    for (let i = 0; i < S.machines.length; i++) { const m = S.machines[i]; if (!m.n || m.off || fly && b.leap > 0) continue; const o = { x: b.x, z: b.z }, n = pushCircle(o, b.r * .9, m, machR(m)); if (!n) continue; if (fly || b.dud || !live) { if (fly || b.dud) { b.x = o.x; b.z = o.z; slide(n); if (live) this.scrape(b, n); } continue; }
      b.x = o.x; b.z = o.z; const e = { k: 'mach', i, x: b.x, z: b.z, sz: this.size, p: b.last }; b.m = 'smash'; b.t = 0; const spin = (this.rand() - .5) * .9, a = Math.atan2(n.nz, n.nx) + spin; const pre = this.S.machines[i].n <= this.size; b.ca = { nx: Math.cos(a), nz: Math.sin(a), hold: pre ? (m.boss ? .55 : .3) : .1 }; this.ev(e); this.send('own', this.packBall()); return; }
    if (R.panels) for (let i = 0; i < R.panels.length; i++) if (S.panels[i]) { const o = { x: b.x, z: b.z }, n = pushBox(o, b.r * .7, R.panels[i]); if (!n) continue; if (this.size >= PANEL_SIZE && !b.dud) { if (live) this.ev({ k: 'panel', i, vx: b.vx, vz: b.vz }); else continue; } else { b.x = o.x; b.z = o.z; if (!fly) { slide(n); continue; } if (live) { this.ev({ k: 'bonk', x: b.x - n.nx * b.r * .7, z: b.z - n.nz * b.r * .7 }); this.pl[this.me].cool = .8; const p = b.p; b.dud = 1; this.carry(b, n.nx, n.nz, 0, p, 1); this.claim(this.me); return; } } }
    const mx = W - b.r * .8, mz = D - b.r * .7; let hit = null; if (Math.abs(b.x) > mx) { hit = { nx: -Math.sign(b.x), nz: 0 }; b.x = clamp(b.x, -mx, mx); } if (Math.abs(b.z) > mz) { hit = { nx: 0, nz: -Math.sign(b.z) }; b.z = clamp(b.z, -mz, mz); }
    if (hit && !fly) { const dot = c.ux * hit.nx + c.uz * hit.nz; if (dot < 0) { c.ux -= 2 * dot * hit.nx; c.uz -= 2 * dot * hit.nz; if (live && c.V * -dot > 5) this.ev({ k: 'wall', x: b.x - hit.nx * b.r, z: b.z - hit.nz * b.r, sz: this.size }); c.V *= .5; c.range = Math.min(c.range, c.s + 3.5); } }
  }
  scrape(b, n) { if (this.t - (this.scT || 0) > .1) { this.scT = this.t; this.out.push({ k: 'scrape', x: b.x - n.nx * b.r, z: b.z - n.nz * b.r }); } }
  // Everything the ball rolled over since the last step
  sweep(ox, oz, extra) {
    const b = this.b, S = this.S, tier = Math.min(3, Math.floor(S.streak / 5)), kr = b.r + extra + (has(S, 'spikes') ? .75 : 0) + (b.perf ? .3 : 0) + tier * .12 + (S.fire > 0 ? .4 : 0); if (S.phase !== 'play') return;
    const dx = b.x - ox, dz = b.z - oz, l2 = dx * dx + dz * dz, ids = [], w = [], at = [], sp = H(b.vx, b.vz) || 1;
    for (const r of this.robots) { let k = l2 > 0 ? ((r.x - ox) * dx + (r.z - oz) * dz) / l2 : 0; k = clamp(k, 0, 1); if (H(r.x - ox - dx * k, r.z - oz - dz * k) > kr) continue;
      if (r.ty === 1 && r.st !== 2 && S.fire <= 0 && this.size < SHIELD_SIZE && b.m !== 'whip') { if (r.cl > this.t) continue; const f = Math.sin(r.a) * b.vx / sp + Math.cos(r.a) * b.vz / sp; if (f < -.35) { r.cl = this.t + .8; this.ev({ k: 'clang', id: r.id, x: r.x, z: r.z, vx: b.vx, vz: b.vz }); continue; } }
      ids.push(r.id); w.push(RWORTH[r.ty]); at.push([+r.x.toFixed(2), +r.z.toFixed(2), r.ty]); }
    if (ids.length) this.ev({ k: 'kill', how: 'ball', ids, w, at, x: +b.x.toFixed(2), z: +b.z.toFixed(2), vx: +b.vx.toFixed(1), vz: +b.vz.toFixed(1) });
    S.barrels.forEach((o, i) => { if (o[2] && H(o[0] - b.x, o[1] - b.z) < b.r + .5) this.ev({ k: 'barrel', i }); });
    if (this.tick % 4 === 0) { const c = []; S.coins.forEach((o, i) => { if (o[2] && H(o[0] - b.x, o[1] - b.z) < b.r + .7) c.push(i); }); if (c.length) this.ev({ k: 'coin', i: c, p: -1 }); }
    const m = this.pl[1 - this.me]; if (m.flat > .3 && H(m.x - b.x, m.z - b.z) < b.r + 2 && !(this.freeT > this.t)) { this.freeT = this.t + 1; this.ev({ k: 'free', p: 1 - this.me }); }
    if (S.fire <= 0) for (const l of this.lanes) if (l.t > l.tel && this.inLane(b, l, b.r)) { this.ev({ k: 'fire', x: b.x, z: b.z }); break; }
  }
  carry(b, ux, uz, d0, from, dud = 0) { b.m = 'carry'; b.last = from; b.p = -1; b.t = 0; b.dud = dud; const V = dud ? 7 : Math.max(13, b.V * 1.12); b.ca = { ux, uz, s: 0, L: dud ? 0 : 2 * d0, V, range: dud ? (this.R.ice ? 5.5 : 3.2) : d0 + (this.R.ice ? 14 : 10.5) }; b.wh = null; }
  handsOff(b, ax, az, ux, uz, from) { const S = this.S, i = aimAt(S, ax, az, ux, uz, b.r); if (i >= 0) { const m = S.machines[i], x = m.x - b.x, z = m.z - b.z, l = H(x, z) || 1; ux = x / l; uz = z / l; } this.carry(b, ux, uz, H(b.x - ax, b.z - az), from); b.ca.lock = i >= 0 && sizeOf(S.mass) >= S.machines[i].n ? 1 : 0; } // locked: a ball on its way to a smash cannot be called back
  release() {
    const b = this.b, S = this.S, p = this.pl[this.me], bro = this.pl[1 - this.me], dx = p.x - b.x, dz = p.z - b.z, d = H(dx, dz) || 1, ux = dx / d, uz = dz / d, eta = b.eta;
    if (eta > windowOf(S)) { if (!b.armed || b.wind && b.t < .4) { b.m = 'carry'; this.carry(b, b.dx, b.dz, 0, this.me, 1); b.ca.V = 3; b.ca.range = 1; this.claim(this.me); return; } this.ev({ k: 'early', p: this.me, x: b.x, z: b.z, eta: +eta.toFixed(2) }); this.carry(b, b.dx, b.dz, 0, this.me, 1); b.ca.V = 9; b.ca.range = 4; p.cool = .5; this.claim(this.me); return; }
    const perf = eta <= PERFECT ? 1 : 0; p.cool = .35; p.turn = 2.6; b.perf = perf; this.ev({ k: 'rel', p: this.me, perf, eta: +eta.toFixed(3), x: p.x, z: p.z, to: bro.h ? 1 - this.me : -1, sz: this.size }); b.V = speedFor(S) * (perf ? 1.14 : 1); b.last = this.me;
    if (bro.h && bro.flat <= 0 && this.allowed(1 - this.me)) {
      const th = Math.atan2(b.z - p.z, b.x - p.x), tb = Math.atan2(bro.z - p.z, bro.x - p.x); let best = null; for (const s of [1, -1]) { let sw = wrap(s * (tb - s * Math.PI / 2 - th)); if (sw < .9) sw += Math.PI * 2; if (!best || sw < best.sw) best = { s, sw }; }
      const r1 = b.r * .5 + 1.35, e = clamp(d / r1, 1, 2.4) ** .7, T = clamp(best.sw * (.35 * d + .65 * r1) / (b.V * 1.9), .3, .72) - Math.min(.1, this.rtt * .3); b.wh = { e, ax: p.x, az: p.z, th, s: best.s, sweep: best.sw, d0: d, r1, T, from: this.me, to: 1 - this.me, ux, uz }; b.m = 'whip'; b.t = 0; b.p = 1 - this.me; this.claim(1 - this.me); b.wh = { ...b.wh, T: T + this.rtt + .06 }; // stretched on my screen only
    } else { this.handsOff(b, p.x, p.z, ux, uz, this.me); this.claim(this.me); }
  }
  flatten() { const b = this.b, p = this.pl[this.me], inv = p.inv > 0 ? 1 : 0; this.ev({ k: 'flat', p: this.me, x: p.x, z: p.z, inv, sz: this.size }); p.flat = this.S.room === 0 ? 1.6 : 5; p.lock = 1; p.h = 0; p.hc++; this.send('h', { h: 0, c: p.hc }); if (this.S.room === 0) p.inv = 2.5; this.carry(b, b.dx, b.dz, 0, this.me, 1); b.ca.V = 8; b.ca.range = 4.5; this.claim(this.me); }

  // ---------- host only ----------
  idleBall(dt) {
    const b = this.b, S = this.S, R = this.R; if (S.phase !== 'play') return; for (const o of R.belts || []) if (inBox(b, o)) b.x += o.vx * dt; for (const o of R.shred || []) if (inBox(b, o, b.r * .6) && S.mass > 1.05) { S.mass = Math.max(1, S.mass - dt * .9); this.dirty = 1; if (this.tick % 30 === 0) this.say('chew', { x: o.x, z: b.z }); }
    b.x = clamp(b.x, -W + b.r * .8, W - b.r * .8); b.z = clamp(b.z, -D + b.r * .7, D - b.r * .7); for (const m of S.machines) if (m.n && !m.off) pushCircle(b, b.r * .9, m, machR(m)); for (const q of R.pillars || []) pushCircle(b, b.r * .85, q, q.r);
    const r = b.thief && this.byId.get(b.thief); if (r) { b.x += (r.x - b.x) * Math.min(1, dt * 6); b.z += (r.z - b.z) * Math.min(1, dt * 6); }
  }
  stepHost(dt) {
    const S = this.S, R = this.R, b = this.b; S.rt += dt; if (this.later) { for (const l of this.later) l[0] -= dt; const now = this.later.filter((l) => l[0] <= 0); this.later = this.later.filter((l) => l[0] > 0); for (const l of now) if (S.phase === 'play') l[1](); }
    if (S.phase === 'intro') { S.pt -= dt; if (S.pt <= 0) { S.phase = 'play'; S.tt = 0; this.dirty = 1; this.say('go', {}); } return; }
    if (S.phase === 'clear') { S.pt -= dt; if (S.pt <= 0) { this.dirty = 1; if (S.room === ROOMS.length - 1) { S.phase = 'win'; this.say('win', {}); } else { S.phase = 'pick'; S.pt = 30; const pool = Object.keys(UPS).filter((u) => !S.ups.includes(u)); S.offer = []; while (S.offer.length < 3) S.offer.push(pool.splice(Math.floor(this.rand() * pool.length), 1)[0]); S.votes = [-1, -1]; this.say('pick', {}); this.save(); } } return; }
    if (S.phase === 'pick') { S.pt -= dt; const [a, c] = S.votes; if (a >= 0 && a === c) { if (S.pt > 1.1) { S.pt = 1.1; this.dirty = 1; this.say('agree', { v: a }); } } else if (a >= 0 && c >= 0 && S.pt > 8) { S.pt = 8; this.dirty = 1; } if (S.pt <= 0) { const v = a >= 0 && c >= 0 ? (this.rand() < .5 ? a : c) : a >= 0 ? a : c >= 0 ? c : Math.floor(this.rand() * 3), u = S.offer[v]; S.ups.push(u); if (u === 'heart') { S.maxH++; S.hearts = S.maxH; } this.startRoom(S.room + 1); } return; }
    if (S.phase === 'win' || S.phase === 'lose') { S.pt -= dt; const [a, c] = S.again; if (a && a === c) { if (a === 2 && S.phase === 'lose') this.newRun(S.room, S); else this.newRun(0); if (S.st) this.S.seen = 1; } return; }
    S.st.time += dt; S.tt += dt; if (this.tick % 240 === 0) this.save(); this.idleT = b.m === 'idle' ? this.idleT + dt : 0; if (this.idleT > 4 && S.streak) { S.streak = 0; this.dirty = 1; }
    if (S.room === 0 && S.tut === 0) { const ok = this.pl.every((p, i) => H(p.x - (i ? 8.5 : -8.5), p.z) < 2) && S.tt > 1; if (ok || S.tt > 14) { S.tut = 1; this.dirty = 1; this.say('tut', { s: 1 }); } }
    if (S.room === 0 && S.tut > 0 && S.tut < 4) { if (S.tut !== this.tutS) { this.tutS = S.tut; this.tutT = 0; } this.tutT += dt; if (this.tutT > (S.tut === 3 ? 60 : 30)) { S.tut++; this.dirty = 1; this.say('tut', { s: S.tut }); } } // never stuck in the lesson
    if (S.machines.every((m) => !m.n)) { S.phase = 'clear'; S.pt = R.boss ? 5.5 : 3.4; this.dirty = 1; this.say('clear', { boss: R.boss ? 1 : 0 }); this.lanes = []; if (this.robots.length) this.hostKill([...this.robots], 'boom', 0, 0); return; }
    if (this.evt && S.rt > this.evt.at + 4) { const k = this.evt.k; this.evt = null; this.surprise(k); } this.spawn(dt); if (this.tick % 2 === 0) this.stepRobots(dt * 2);
    this.respT -= dt; if (this.respT <= 0 && S.room) { this.respT = 14; S.coins.forEach((c, i) => { if (!c[2] && this.rand() < .7) this.placeItem(S.coins, .6, i); }); S.barrels.forEach((c, i) => { if (!c[2] && this.rand() < .7) this.placeItem(S.barrels, 1.2, i); }); this.dirty = 1; }
    if (R.boss) { S.stun = Math.max(0, S.stun - dt); if (S.stun <= 0) { this.laneT -= dt; const m = S.machines[0]; if (this.laneT <= 0) { this.laneT = (8.5 - m.st * 1.2) * modeOf(S).lane; const n = m.st ? 2 : 1, f = this.rand() < .5 ? 0 : 1; for (let i = 0; i < n; i++) { const p = this.pl[(f + i) % 2], dx = p.x - m.x, dz = p.z - m.z, d = H(dx, dz) || 1; const l = { x: m.x + dx / d * 2, z: m.z + dz / d * 2, x2: m.x + dx / d * 24, z2: m.z + dz / d * 24, w: 2.8, tel: (1.7 - m.st * .15) * modeOf(S).tel, dur: .9 }; this.lanes.push({ ...l, t: 0 }); this.say('lane', l); } } } }
    if (has(S, 'fire') && H(b.vx, b.vz) > 6 && this.tick % 14 === 0) this.flames.push({ x: b.x, z: b.z, t: 2 }); if (this.flames.length) { for (const f of this.flames) f.t -= dt; this.flames = this.flames.filter((f) => f.t > 0); if (this.tick % 10 === 0) { const l = this.robots.filter((r) => this.flames.some((f) => H(f.x - r.x, f.z - r.z) < 1)); if (l.length) this.hostKill(l, 'burn', b.x, b.z); } }
  }
  spawn(dt) {
    const S = this.S, R = this.R; if (S.tut < 3) return; const max = S.tut < 5 ? 9 : Math.min(60, R.max + Math.floor(S.tt / 25)); this.spawnT -= dt; if (this.spawnT > 0 || this.robots.length > max - 3) return; this.spawnT = R.every * (this.robots.length < max * .4 ? .55 : 1);
    let n = R.squad[0] + Math.floor(this.rand() * (R.squad[1] - R.squad[0] + 1)), h = null; for (let k = 0; k < 6; k++) { const c = R.hatches[Math.floor(this.rand() * R.hatches.length)]; if (!h || this.pl.every((p) => H(p.x - c[0], p.z - c[1]) > 5)) h = c; }
    const tx = (this.rand() * 2 - 1) * (W - 4), tz = (this.rand() * 2 - 1) * (D - 3), cnt = [0, 0, 0, 0]; for (const r of this.robots) if (r.ty < 4) cnt[r.ty]++; const cap = [99, 12, 4, 3];
    while (n--) { let x = this.rand(), ty = 0; for (let i = 0; i < 4; i++) { x -= R.mix[i]; if (x < 0) { ty = i; break; } } if (cnt[ty] >= cap[ty]) ty = 0; cnt[ty]++; const r = { id: this.nid++, ty, st: 0, t: 0, p: 0, x: clamp(h[0] + (this.rand() - .5) * 3, -W + .6, W - .6), z: clamp(h[1] + (this.rand() - .5) * 3, -D + .6, D - .6), vx: 0, vz: 0, a: 0, tx, tz, stun: 0, go: 5 + this.rand() * 6, k: .85 + this.rand() * .3 }; this.robots.push(r); this.byId.set(r.id, r); }
    this.say('hatch', { x: h[0], z: h[1] });
  }
  stepRobots(dt) {
    const S = this.S, R = this.R, b = this.b, L = this.robots, cl = [0, 0], idle = b.m === 'idle', slow = (S.room < 2 ? .85 : 1 + Math.max(0, S.room - 3) * .06) * modeOf(S).robots;
    const late = L.find((r) => r.ty === 4 && r.t > GOLD_T); if (late) { this.kill1(late.id); this.say('goldgone', { x: late.x, z: late.z }); }
    for (const r of L) { r.t += dt; if (r.st === 0) { if (r.t > .7) r.st = 1; continue; } if (r.st === 2) { const p = this.pl[r.p]; if (p.flat > 0 && p.inv <= 0 || S.phase !== 'play') { r.st = 1; r.stun = 1; r.vx = Math.cos(r.id * 2.4) * 5; r.vz = Math.sin(r.id * 2.4) * 5; continue; } cl[r.p]++; this.clingPos(r); continue; }
      if (r.stun > 0) { r.stun -= dt; r.vx *= 1 - dt * 3; r.vz *= 1 - dt * 3; } else {
        let bp = null, bd = 1e9; for (let i = 0; i < 2; i++) { const p = this.pl[i]; if (p.flat > 0) continue; const d = H(p.x - r.x, p.z - r.z) * (b.m === 'fly' && b.p === i ? .75 : 1); if (d < bd) { bd = d; bp = i; } }
        const chase = r.t > r.go || bd < 6.5, p = bp === null ? null : this.pl[bp]; let gx = r.tx, gz = r.tz, sp = RSPD[r.ty] * slow * r.k;
        if (r.ty === 2) { if (b.thief === r.id) { let h = R.hatches[0]; for (const c of R.hatches) if (H(c[0] - r.x, c[1] - r.z) < H(h[0] - r.x, h[1] - r.z)) h = c; gx = h[0]; gz = h[1]; sp = 2.6; if (H(gx - r.x, gz - r.z) < 1.2) { b.thief = 0; S.mass = Math.max(1, S.mass - 1); this.say('stolen', { x: r.x, z: r.z }); this.dirty = 1; this.kill1(r.id); continue; } } else if (idle && !b.thief && S.room) { gx = b.x; gz = b.z; if (H(b.x - r.x, b.z - r.z) < b.r + .7) { b.thief = r.id; this.say('thief', { x: r.x, z: r.z }); } } else { if (H(r.tx - r.x, r.tz - r.z) < 1.5) { r.tx = (this.rand() * 2 - 1) * (W - 2); r.tz = (this.rand() * 2 - 1) * (D - 2); } sp *= .6; } }
        else if (r.ty === 4) { if (H(r.tx - r.x, r.tz - r.z) < 1.5) { r.tx = (this.rand() * 2 - 1) * (W - 4); r.tz = (this.rand() * 2 - 1) * (D - 2.5); } } else if (r.ty === 3) { if (H(r.tx - r.x, r.tz - r.z) < 1.5) { r.tx = (this.rand() * 2 - 1) * (W - 5); r.tz = (this.rand() * 2 - 1) * (D - 3); } }
        else if (chase && p) { gx = p.x; gz = p.z; } else if (H(r.tx - r.x, r.tz - r.z) < 1.5) { r.tx = (this.rand() * 2 - 1) * (W - 4); r.tz = (this.rand() * 2 - 1) * (D - 3); }
        const dx = gx - r.x, dz = gz - r.z, d = H(dx, dz) || 1, k = 1 - Math.exp(-dt * (R.ice ? 2.5 : 6)); r.vx += (dx / d * sp - r.vx) * k; r.vz += (dz / d * sp - r.vz) * k;
        const want = r.ty === 1 && p ? Math.atan2(p.x - r.x, p.z - r.z) : Math.atan2(r.vx, r.vz); let da = wrap(want - r.a); if (da > Math.PI) da -= Math.PI * 2; r.a += clamp(da, -dt * (r.ty === 1 ? 1.7 : 7), dt * (r.ty === 1 ? 1.7 : 7));
        if (p && r.ty < 3 && b.thief !== r.id && bd < 1.05 && S.tut > 4 && p.inv <= 0 && H(p.x - r.x, p.z - r.z) < 1.05) { let c = 0; for (const o of L) if (o.st === 2 && o.p === bp) c++; if (c < (S.room === 1 ? 5 : 8) && S.room) { r.st = 2; r.p = bp; this.say('cling', { p: bp }); } } }
      r.x += r.vx * dt; r.z += r.vz * dt; for (const o of R.belts || []) if (inBox(r, o)) r.x += o.vx * dt; }
    for (let i = 0; i < L.length; i++) { const a = L[i]; if (a.st === 2) continue; for (let j = i + 1; j < L.length; j++) { const c = L[j]; if (c.st === 2) continue; const dx = c.x - a.x, dz = c.z - a.z; if (Math.abs(dx) > .9 || Math.abs(dz) > .9) continue; const d = H(dx, dz) || .01; if (d < .9) { const f = (.9 - d) * .5 / d; a.x -= dx * f; a.z -= dz * f; c.x += dx * f; c.z += dz * f; } } }
    let shr = null; for (const r of L) if (r.st !== 2) { this.solid(r, .42); if (R.shred) for (const s of R.shred) if (inBox(r, s)) (shr ??= []).push(r); }
    if (shr) for (const r of shr) { this.kill1(r.id); this.say('shredbot', { x: r.x, z: r.z }); }
    for (let i = 0; i < 2; i++) { if (cl[i] !== S.cling[i]) { S.cling[i] = cl[i]; this.dirty = 1; } const w = S.sw[i]; S.sw[i] = cl[i] >= SWARM ? w + dt : 0; if (!w && S.sw[i]) this.say('swarm', { p: i }); if (S.sw[i] > SWARM_T) { const l = L.filter((r) => r.st === 2 && r.p === i); S.sw[i] = 0; for (const r of l) this.kill1(r.id); this.hurt(i, 'swarm'); this.say('burst', { p: i }); } }
  }
}
