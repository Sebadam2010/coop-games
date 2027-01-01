// CRUMBS: one small person. Runs, jumps, holds on to edges, swings on the cable. Pure, 120 steps a second.
//   b.in = { mx, mz (wanted way, length up to 1), jump (number of presses), held, dive, act }   b.step(dt, W)   W: { S: shapes, spoon, rope }   b.ev: what happened
import { side } from './maps.js';
export const H = 2, R = .42, G = { up: 31, down: 35, run: 11.5, acc: 105, stop: 125, air: 40, airStop: 12, jump: 12.4, fall: 62, reach: 3.1, step: .62 };
const N = { nx: 0, nz: 0 }, M = { nx: 0, nz: 0 }, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const turn = (a, b, k) => a + angle(b - a) * k;
// pushes a standing cylinder out of everything; says what it stands on and what it ran into. py: height before the move
export function collide(b, S, py, r = R, h = H) {
  let ground = null, wall = null;
  for (const s of S) {
    if (b.y >= s.y1 + .002 || b.y + h <= s.y0) continue; const d = side(s, b.x, b.z, N); if (d >= r) continue; const rise = s.y1 - b.y;
    if (b.vy <= 1.5 && d < r * .6 && (py >= s.y1 - .06 || rise < G.step && b.grounded)) { b.y = s.y1; ground = s; continue; }
    if (b.vy > 0 && py + h <= s.y0 + .3 && d < r * .6) { b.y = s.y0 - h; b.vy = -1; b.bonk = true; continue; }
    if (b.grounded && b.vy <= 1.5 && rise < G.step) continue; const nx = N.nx, nz = N.nz; b.x += nx * (r - d); b.z += nz * (r - d); const v = (b.vx - (s.vx || 0)) * nx + (b.vz - (s.vz || 0)) * nz; if (v < 0) { b.vx -= v * nx; b.vz -= v * nz; } wall = { s, nx, nz, v };
  }
  if (S.hf) { const q = field(b, S.hf, r); ground = q.ground || ground; wall = q.wall || wall; }
  if (ground && b.vy < 0) { b.hitV = -b.vy; b.vy = 0; } return { ground, wall };
}
// things with a measured shape (plates, board, croissant): walk over what is low, slide along what is steep
function field(b, F, r) {
  if (b.y < -.6) return { ground: null, wall: null };
  let wall = null; const lim = b.grounded ? .8 : .45; for (let i = 0; i < 8; i++) { const a = i * .7854, c = Math.cos(a), s = Math.sin(a); if (F.at(b.x + c * r, b.z + s * r) - b.y <= lim) continue; let q = r; for (let k = .75; k > .1; k -= .25) if (F.at(b.x + c * r * k, b.z + s * r * k) - b.y > lim) q = r * k; const p = r - q + .03; b.x -= c * p; b.z -= s * p; const v = b.vx * c + b.vz * s; if (v > 0) { b.vx -= c * v; b.vz -= s * v; } if (!wall || -v < wall.v) wall = { s: F.g, nx: -c, nz: -s, v: -v }; }
  const h = F.at(b.x, b.z); let ground = null; if (h > .03 && b.vy <= 1.5 && (b.y <= h || b.grounded && b.y - h < .3)) { b.y = h; F.g.y1 = h; ground = F.g; } return { ground, wall };
}
export class Body {
  constructor(x = 0, y = 0, z = 0) { Object.assign(this, { x, y, z, vx: 0, vy: 0, vz: 0, yaw: 0, mode: 'run', grounded: true, on: null, t: 0, air: 0, coy: 0, buf: 9, jc: 0, seen: 0, cap: G.run, slow: 1, launch: 0, rs: 0, ev: [], pre: 9, own: false, full: false, wait: 0, squash: 0, no: 0 }); this.in = { mx: 0, mz: 0, jump: 0, held: false, dive: false, up: 0 }; }
  put(x, y, z) { Object.assign(this, { x, y, z, vx: 0, vy: 0, vz: 0, mode: 'run', grounded: true, on: null, air: 0, launch: 0, led: null }); this.seen = this.in.jump; }
  say(k, d) { this.ev.push({ k, ...d }); }
  // thrown up: by the spoon, the towels, the vacuum
  kick(v, { vx = 0, vz = 0, cap = 17 } = {}) { this.mode = 'air'; this.grounded = false; this.on = null; this.vy = v; this.vx += vx; this.vz += vz; this.air = 0; this.coy = 9; this.buf = 9; this.cap = Math.max(cap, G.run); this.launch++; this.own = false; this.top = this.y; this.from = this.y; this.led = null; }
  step(dt, W) {
    const I = this.in; this.t += dt; this.wait = Math.max(0, this.wait - dt); this.no = Math.max(0, this.no - dt); this.rno = Math.max(0, (this.rno || 0) - dt); this.buf += dt; this.pre += dt; if (I.jump !== this.seen) { this.seen = I.jump; this.buf = 0; this.pre = 0; }
    if (this.mode === 'hang' || this.mode === 'climb') return this.ledge(dt, W); if (this.mode === 'rope') return this.swing(dt, W); if (this.mode === 'pair' || this.mode === 'sucked') return;
    const l = Math.hypot(I.mx, I.mz), k = l > 1 ? 1 / l : 1, max = this.grounded ? G.run * this.slow : Math.max(G.run * this.slow, this.cap), tx = I.mx * k * max, tz = I.mz * k * max, acc = this.grounded ? (l > .05 ? G.acc : G.stop) : l > .05 ? G.air : G.airStop, px = this.on?.vx || 0, pz = this.on?.vz || 0; let dx = tx + (this.grounded ? px : 0) - this.vx, dz = tz + (this.grounded ? pz : 0) - this.vz; const d = Math.hypot(dx, dz), q = acc * dt; if (d > q) { dx *= q / d; dz *= q / d; } this.vx += dx; this.vz += dz;
    if (l > .05) this.yaw = turn(this.yaw, Math.atan2(I.mx, I.mz), 1 - Math.exp(-dt * (this.grounded ? 20 : 9)));
    if (this.grounded) { this.coy = 0; this.air = 0; } else { this.coy += dt; this.air += dt; }
    if (this.buf < .13 && this.coy < .11 && this.vy < 8) { this.vy = G.jump * (this.full ? .86 : 1); if (this.on?.vx || this.on?.vz) this.cap = 17; else this.cap = G.run; this.grounded = false; this.on = null; this.buf = 9; this.coy = 9; this.own = true; this.from = this.top = this.y; this.say('jump'); }
    if (!this.grounded) { const cut = this.own && !I.held && this.vy > 5; this.vy -= (this.vy > 0 ? G.up : G.down) * (cut ? 2.1 : 1) * dt; if (I.dive) { if (!this.dv) { this.dv = true; this.vy = Math.min(this.vy, 0) - 12; this.say('dive'); } this.vy -= 30 * dt; } this.vy = Math.max(-G.fall, this.vy); this.top = Math.max(this.top ?? this.y, this.y); }
    const py = this.y, was = this.grounded, v0 = this.vy; this.x += this.vx * dt; this.z += this.vz * dt; this.y += was ? -.02 : this.vy * dt; this.bonk = false; this.hitV = 0; if (was) this.vy = -.01;
    const c = collide(this, W.S, py); let g = c.ground; if (this.bonk) this.say('bonk');
    // the spoon: a thin thing you can stand on, never in the way
    const sp = W.spoon; this.end = 0; if (sp) { const q = sp.at(this.x, this.z); if (q) { const y = sp.top(q.s) - q.dip; if (v0 <= 1.5 && (py >= y - .5 || was && Math.abs(py - y) < 1.1) && this.y <= y + (was ? .5 : .01)) { if (!was) this.hitV = Math.max(this.hitV, -v0); this.y = y; this.vy = 0; g = sp; this.end = Math.abs(q.s) > 2.4 ? Math.sign(q.s) : 0; } } }
    if (g) { if (!was) { this.say('land', { v: this.hitV, on: g, end: this.end, fell: (this.top ?? this.y) - this.y, h: (this.top ?? this.y) - (this.from ?? this.y), l: this.launch, air: this.air }); this.cap = G.run; this.squash = Math.min(1, this.hitV / 40); if (!this.own) { this.launch = this.launch; } } this.grounded = true; this.on = g; this.dv = false; if (g.vx || g.vz) { this.x += g.vx * dt; this.z += g.vz * dt; } }
    else { if (was) { this.from = this.top = this.y; this.own = false; this.cap = G.run; this.vy = 0; } this.grounded = false; this.on = null; }
    if (!this.grounded && !this.full) { this.grabEdge(W, c.wall, l); if (this.mode === 'air' || this.mode === 'run') this.grabRope(W); } if (this.mode === 'run' && !this.grounded) this.mode = 'air'; else if (this.mode === 'air' && this.grounded) this.mode = 'run';
  }
  // hands find an edge by themselves: near it, and wanting to go there (or flying at it)
  grabEdge(W, wall, l) {
    if (this.no > 0 || this.vy > 9 || this.in.dive) return; let best = null, bd = 9; const I = this.in, sp = Math.hypot(this.vx, this.vz), wx = l > .05 ? I.mx / l : sp > 2 ? this.vx / sp : Math.sin(this.yaw), wz = l > .05 ? I.mz / l : sp > 2 ? this.vz / sp : Math.cos(this.yaw);
    for (const s of W.S) { const up = s.y1 - this.y; if (s.no || up < .5 || up > G.reach) continue; const d = side(s, this.x, this.z, N), nx = N.nx, nz = N.nz; if (d > 1.25 || d < -.1 || d >= bd) continue; if (wx * -nx + wz * -nz < .25 && !(wall?.s === s && l > .05)) continue; const tx = this.x - nx * (d + .75), tz = this.z - nz * (d + .75); if (W.S.some((o) => o !== s && o.y0 < s.y1 + H && o.y1 > s.y1 + .7 && side(o, tx, tz, M) < R)) continue; bd = d; best = { s, nx, nz, d }; }
    const F = W.S.hf; if (F && !best && (l > .05 || sp > 2)) for (let d = .3; d < 1.7; d += .15) { const h = F.at(this.x + wx * d, this.z + wz * d) - this.y; if (h < .5) continue; const q = F.at(this.x + wx * (d + .55), this.z + wz * (d + .55)), up = q - this.y; if (h <= G.reach && up >= .5 && up <= G.reach && F.at(this.x + wx * (d + 1), this.z + wz * (d + 1)) < q + .9) best = { s: { name: 'hf', x: 0, z: 0, y1: q }, nx: -wx, nz: -wz, d: d - .07 }; break; }
    if (!best) return; const { s, nx, nz, d } = best; this.led = { s, nx, nz, t: 0, y0: this.y, x0: this.x, z0: this.z, hx: this.x - nx * (d - R - .06), hz: this.z - nz * (d - R - .06), ox: s.x, oz: s.z }; this.mode = 'hang'; this.say('edge', { v: Math.hypot(this.vx, this.vy, this.vz) }); this.hv = this.vy; this.vx = this.vy = this.vz = 0; this.dv = false;
  }
  ledge(dt, W) {
    const e = this.led, s = e.s, I = this.in; e.t += dt; const mx = s.x - e.ox, mz = s.z - e.oz; e.ox = s.x; e.oz = s.z; for (const k of ['x0', 'hx']) e[k] += mx; for (const k of ['z0', 'hz']) e[k] += mz; this.yaw = turn(this.yaw, Math.atan2(-e.nx, -e.nz), 1 - Math.exp(-dt * 22)); const hy = s.y1 - 1.78;
    if (this.mode === 'hang') { const k = Math.min(1, e.t / .07), sag = Math.sin(Math.min(1, e.t / .22) * Math.PI) * clamp(-(this.hv || 0) * .012, 0, .38); this.x = e.x0 + (e.hx - e.x0) * k; this.z = e.z0 + (e.hz - e.z0) * k; this.y = e.y0 + (hy - e.y0) * k - sag; const to = -(I.mx * e.nx + I.mz * e.nz); if (e.t > .1 && (to > .2 || this.buf < .15)) { this.mode = 'climb'; e.t = 0; e.y0 = this.y; this.buf = 9; this.say('pull'); } else if (e.t > .15 && (to < -.5 || I.dive)) { this.mode = 'air'; this.no = .35; this.grounded = false; this.vx = e.nx * 3; this.vz = e.nz * 3; this.top = this.from = this.y; } return; }
    const T = .1 + .15 * clamp((s.y1 - e.y0) / 1.8, .2, 1), k = Math.min(1, e.t / T), up = 1 - (1 - Math.min(1, k * 1.25)) ** 2, a = clamp((k - .5) * 2, 0, 1); this.y = e.y0 + (s.y1 + .02 - e.y0) * up; this.x = e.hx - e.nx * .95 * a; this.z = e.hz - e.nz * .95 * a;
    if (k >= 1) { this.mode = 'run'; this.y = s.y1; this.grounded = true; this.on = s; this.coy = 0; this.vx = -e.nx * 6 + (s.vx || 0); this.vz = -e.nz * 6 + (s.vz || 0); this.vy = 0; this.top = this.from = this.y; this.led = null; this.cap = G.run; this.say('over', { on: s }); }
  }
  grabRope(W) {
    const r = W.rope; if (!r || !r.down || this.no > 0 || this.rno > 0 || this.in.dive) return; const q = r.near(this.x, this.y + 1.5, this.z); if (!q || q.d > (this.air > .35 || !this.own ? 2.5 : 1.7)) return;
    this.mode = 'rope'; this.rs = clamp(q.s, 3, r.len - .6); this.grounded = false; this.on = null; this.say('rope', { v: Math.hypot(this.vx, this.vy, this.vz) }); this.rx = this.x; this.ry = this.y; this.rz = this.z; this.rt = 0; this.ropeV(r, 1);
  }
  ropeV(r) { const dx = this.x - r.x, dy = this.y + 1.6 - r.y, dz = this.z - r.z, l = Math.hypot(dx, dy, dz) || 1, v = (this.vx * dx + this.vy * dy + this.vz * dz) / l; this.vx -= v * dx / l; this.vy -= v * dy / l; this.vz -= v * dz / l; return [dx / l, dy / l, dz / l, l]; }
  swing(dt, W) {
    const r = W.rope, I = this.in, l = Math.hypot(I.mx, I.mz), k = l > 1 ? 1 / l : 1; this.rt += dt;
    if (I.up) { this.rs = clamp(this.rs - I.up * 9.5 * dt, 2.6, r.len - .5); this.pull = (this.pull || 0) + dt * 9.5; }
    this.vy -= 31 * dt; const dir = Math.hypot(this.vx, this.vz), same = dir > .5 && l > .05 ? (this.vx * I.mx + this.vz * I.mz) / dir / Math.max(l, .01) : 1, push = 13 + 9 * Math.max(0, same); this.vx += I.mx * k * push * dt; this.vz += I.mz * k * push * dt; const f = Math.exp(-dt * .16); this.vx *= f; this.vy *= f; this.vz *= f; const v = Math.hypot(this.vx, this.vy, this.vz); if (v > 34) { const q = 34 / v; this.vx *= q; this.vy *= q; this.vz *= q; }
    const py = this.y; this.x += this.vx * dt; this.y += this.vy * dt; this.z += this.vz * dt; const [ax, ay, az, len] = this.ropeV(r), e = (this.rs - len) * (1 - Math.exp(-dt * (this.rt < .25 ? 12 : 40))); this.x += ax * e; this.y += ay * e; this.z += az * e;
    this.bonk = false; const g = this.grounded; this.grounded = false; const c = collide(this, W.S, py); this.grounded = false; if (c.wall && c.wall.v < -5) { this.vx += c.wall.nx * -c.wall.v * .35; this.vz += c.wall.nz * -c.wall.v * .35; this.say('bonk'); }
    if (dir > 1.5) this.yaw = turn(this.yaw, l > .05 ? Math.atan2(I.mx, I.mz) : Math.atan2(this.vx, this.vz), 1 - Math.exp(-dt * 6));
    const off = this.buf < .13 && this.rt > .12; if (off || I.dive || c.ground && this.rt > .5 && this.hitV > 4) { this.mode = 'air'; this.no = .2; this.rno = 1.1; /* hands off the cable for a moment, edges are fine */ this.own = false; this.cap = Math.max(17, Math.hypot(this.vx, this.vz)); if (off) { this.vx *= 1.1; this.vz *= 1.1; this.vy = Math.max(this.vy, 0) * 1.05 + 10.5; } this.buf = 9; this.coy = 9; this.air = 0; this.top = this.from = this.y; this.say('off'); }
  }
}
