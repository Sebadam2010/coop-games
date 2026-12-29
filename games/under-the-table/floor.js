// The floor under the table: sliding cards (Rapier), feet, chair legs, the dog, magnetic catches. No DOM, no three.js: node can run it.
// Host seat is at z = +SEAT, guest at z = -SEAT. Cards are flat round pucks for the physics; their yaw is only for show.
export const SEAT = 4.7, REACH = 3.6, HANDZ = 3.6, HALFX = 4.6, HALFZ = 6, CR = .46, MAXV = 19;
export const FLOORS = {
  wood: { mu: 9.5, rest: .62, name: 'Wood floor' }, carpet: { mu: 15.5, rest: .4, name: 'Thick carpet' }, boat: { mu: 6.2, rest: .6, tilt: 6.6, name: 'Rocking boat' }, ice: { mu: 1.7, rest: .86, name: 'Solid ice' },
};
export const inReach = (p, x, z, slack = 0) => { const s = p ? -1 : 1; return z * s > 1 - slack && Math.hypot(x, (z - s * SEAT) * .95) < REACH + slack; };
export const handPos = (p, i, n) => { const s = p ? -1 : 1; return { x: s * (i - (n - 1) / 2) * 1.25, z: s * HANDZ }; };
// Turns a raw aim (unit dx,dz and power 0..1) into the real shot. Generous: near your brother's shoe it locks on and picks the right weight.
export function shot(x, z, dx, dz, pw, floor, tgt, { wax = 0, help = 1 } = {}) {
  const f = FLOORS[floor], maxv = MAXV * (f.mu < 3 ? .72 : 1) * (wax ? 1.2 : 1); let v = (.22 + .78 * pw) * maxv, lock = false; const tx = tgt.x - x, tz = tgt.z - z, D = Math.hypot(tx, tz), need = Math.sqrt(2 * f.mu * D + 20);
  const a = Math.atan2(dx, dz), b = Math.atan2(tx, tz), e = Math.atan2(Math.sin(b - a), Math.cos(b - a)), cone = (wax ? .3 : .21) * help;
  if (Math.abs(e) < cone && pw > .3) { lock = true; const k = Math.abs(e) < cone * .7 ? 1 : 1 - (Math.abs(e) - cone * .7) / (cone * .3) * .6, na = a + e * k; dx = Math.sin(na); dz = Math.cos(na); if (v > need * .55) v = Math.min(maxv, Math.max(need, Math.min(v, need * 1.18))); }
  return { dx, dz, v, lock };
}
// Cheap 2D forecast for the aiming dots and for the guest's instant response. obs: [{x,z,r}]
export function predict(x, z, vx, vz, floor, obs, { tilt = () => 0, T = 1.6, dt = 1 / 60, bounces = 2 } = {}) {
  const f = FLOORS[floor], pts = [[x, z]], hits = [];
  for (let t = 0; t < T; t += dt) { const sp = Math.hypot(vx, vz); if (sp < .15) break; const k = Math.max(0, sp - f.mu * dt) / sp; vx = vx * k + tilt(t) * dt; vz *= k; x += vx * dt; z += vz * dt;
    if (Math.abs(x) > HALFX - CR && x * vx > 0) { vx *= -f.rest; hits.push(pts.length); } if (Math.abs(z) > HALFZ - CR && z * vz > 0) { vz *= -f.rest; hits.push(pts.length); }
    for (const o of obs) { const ox = x - o.x, oz = z - o.z, d = Math.hypot(ox, oz), R = o.r + CR; if (d < R && d > 0) { const nx = ox / d, nz = oz / d, vn = vx * nx + vz * nz; if (vn < 0) { vx -= (1 + f.rest) * vn * nx; vz -= (1 + f.rest) * vn * nz; x = o.x + nx * R; z = o.z + nz * R; hits.push(pts.length); } } }
    pts.push([x, z]); if (hits.length > bounces) break; }
  return { pts, hits, dt };
}
export const MSEATS = [[-1, 2.3], [-1, -2.3], [1, 0]];
export function layout(table) { // obstacles for a table. Shoes come in pairs per mark (m); legs, posts and the dog stand still
  const o = [];
  MSEATS.forEach(([sx, z], m) => { for (const d of [-.75, .75]) o.push({ k: 'leg', x: sx * 3.75, z: z + d, r: .15, m }); for (const d of [-.42, .42]) o.push({ k: 'shoe', x: sx * 3, z: z + d, r: .4, m, s: sx, hz: z + d, tx: sx * 3, tz: z + d }); });
  if (table === 0) o.push({ k: 'dog', x: 3.1, z: -3.1, r: .82 });
  if (table === 1) o.push({ k: 'dog', x: -2.1, z: .1, r: .82 }, { k: 'post', x: 1.75, z: -2.6, r: .24 }, { k: 'post', x: 1.75, z: 2.6, r: .24 });
  if (table === 2) o.push({ k: 'post', x: -1.6, z: 0, r: .3 }, { k: 'post', x: 1.6, z: 0, r: .3 }, { k: 'dog', x: 3, z: 3.2, r: .82 });
  if (table === 3) o.push({ k: 'post', x: -1.75, z: 1.2, r: .3 }, { k: 'post', x: 1.75, z: -1.2, r: .3 }, { k: 'dog', x: 3.1, z: 3.4, r: .82 });
  return o;
}
export class Floor {
  constructor(R, rand = Math.random) { this.R = R; this.rand = rand; this.on = () => {}; this.slow = 0; this.T = 0; this.reset(0, 'wood'); }
  reset(table, floor) {
    this.world?.free(); this.q?.free(); const R = this.R, w = this.world = new R.World({ x: 0, y: 0, z: 0 }); w.timestep = 1 / 60; this.q = new R.EventQueue(true); this.floor = floor; this.f = FLOORS[floor]; this.cards = new Map(); this.byCol = new Map(); this.obs = layout(table);
    const wall = (x, z, hx, hz) => { const c = w.createCollider(R.ColliderDesc.cuboid(hx, 1, hz).setTranslation(x, 0, z).setRestitution(this.f.rest).setFriction(0)); this.byCol.set(c.handle, { k: 'wall' }); }; wall(HALFX + .5, 0, .5, 8); wall(-HALFX - .5, 0, .5, 8); wall(0, HALFZ + .5, 8, .5); wall(0, -HALFZ - .5, 8, .5);
    for (const o of this.obs) { o.body = w.createRigidBody((o.k === 'shoe' ? R.RigidBodyDesc.kinematicPositionBased() : R.RigidBodyDesc.fixed()).setTranslation(o.x, 0, o.z)); const c = w.createCollider(R.ColliderDesc.cylinder(1, o.r).setRestitution(o.k === 'dog' ? .5 : this.f.rest + .1).setFriction(.1), o.body); this.byCol.set(c.handle, o); }
  }
  dropMark(m) { for (const o of this.obs) if (o.m === m && !o.gone) { o.gone = true; o.x = o.tx = 50; o.z = o.tz = 50 + m; o.body.setTranslation({ x: 50, y: 0, z: 50 + m }, true); } }
  shift(amount) { for (const o of this.obs) if (o.k === 'shoe' && !o.gone) { const inn = this.rand() < .5 ? this.rand() * amount : 0; o.tx = o.s * (3 - inn); o.tz = o.hz + (this.rand() - .5) * .5; } }
  clear() { for (const c of [...this.cards.keys()]) this.remove(c); }
  add(c, x, z, { vx = 0, vz = 0, spin = 0, from = -1 } = {}) {
    this.remove(c); const R = this.R, b = this.world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x, 0, z).setLinvel(vx, 0, vz).setAngvel({ x: 0, y: spin, z: 0 }).setCcdEnabled(true).enabledTranslations(true, false, true).enabledRotations(false, true, false).setAngularDamping(1.6).setCanSleep(false));
    const col = this.world.createCollider(R.ColliderDesc.cylinder(.1, CR).setRestitution(this.f.rest).setFriction(.15).setDensity(1).setActiveEvents(R.ActiveEvents.COLLISION_EVENTS), b), k = { c, body: b, pin: -1, from, hits: 0, near: 0, t: 0, col: col.handle }; this.cards.set(c, k); this.byCol.set(col.handle, k); return k;
  }
  remove(c) { const k = this.cards.get(c); if (!k) return; this.byCol.delete(k.col); this.world.removeRigidBody(k.body); this.cards.delete(c); }
  has(c) { return this.cards.has(c); }
  get(c) { const k = this.cards.get(c); if (!k) return null; const t = k.body.translation(); return { x: t.x, z: t.z, pin: k.pin, from: k.from }; }
  list() { return [...this.cards.keys()]; }
  pinned(p) { return [...this.cards.values()].filter((k) => k.pin === p).map((k) => k.c); }
  moving() { for (const k of this.cards.values()) { const v = k.body.linvel(); if (k.pin < 0 && Math.hypot(v.x, v.z) > 1.7) return true; } return false; }
  rescue(p) { for (const k of this.cards.values()) { const t = k.body.translation(), v = k.body.linvel(); if (k.pin < 0 && Math.abs(t.z) < 1.3 && Math.hypot(v.x, v.z) < .2) { const to = k.from >= 0 ? 1 - k.from : p, L = Math.hypot(t.x, SEAT), s = to ? -1 : 1; k.from = 1 - to; k.t = 0; k.body.setLinvel({ x: -t.x / L * 10, y: 0, z: s * 10 }, true); } } } // first hand only: frees a card stuck in the middle
  tilt(t = 0) { return this.f.tilt ? Math.sin((this.T + t) * .55) * this.f.tilt : 0; }
  // shoes: [{x,z,r}]: where each brother's shoe is and how wide it catches
  step(dt, shoes) {
    if (this.slow > 0) { this.slow -= dt; this.acc = (this.acc || 0) + .3; if (this.acc < 1) return; this.acc -= 1; }
    this.T += dt; const tx = this.tilt(), slide = Math.abs(tx) > this.f.mu * .8;
    for (const o of this.obs) if (o.k === 'shoe' && !o.gone) { const k = 1 - Math.exp(-dt * 7); o.x += (o.tx - o.x) * k; o.z += (o.tz - o.z) * k; o.body.setNextKinematicTranslation({ x: o.x, y: 0, z: o.z }); }
    for (const k of this.cards.values()) {
      const t = k.body.translation(), v = k.body.linvel(); k.t += dt; if (k.pin >= 0) { const s = shoes[k.pin]; k.body.setTranslation({ x: t.x + (s.x - t.x) * .25, y: 0, z: t.z + (s.z - t.z) * .25 }, true); k.body.setLinvel({ x: 0, y: 0, z: 0 }, true); continue; }
      let { x: vx, z: vz } = v; const sp = Math.hypot(vx, vz), dec = this.f.mu * (Math.abs(t.z) > 5 ? 2 : 1) * dt;
      if (sp > dec || slide) { const m = sp > 0 ? Math.max(0, sp - dec) / sp : 0; vx = vx * m + (sp > .3 || slide ? tx * dt : 0); vz *= m; } else vx = vz = 0;
      if (Math.abs(t.z) > 3.9 && sp < 1.6) vz = -Math.sign(t.z) * 1.5; // cards behind a chair creep back into view
      if (k.from >= 0) { const p = 1 - k.from, s = shoes[p], dx = s.x - t.x, dz = s.z - t.z, d = Math.hypot(dx, dz);
        if (d < s.r) { const q = 1 - Math.exp(-dt * 16), w = Math.max(5, sp * .85); vx += (dx / (d || 1) * w - vx) * q; vz += (dz / (d || 1) * w - vz) * q; if (d < .6) { k.pin = p; k.body.setLinvel({ x: 0, y: 0, z: 0 }, true); this.on('catch', { p, c: k.c, hits: k.hits, near: k.near, sp, t: k.t }); continue; } }
        else if (sp > 7 && !k.near) for (const o of this.obs) { if (o.gone) continue; const nx = o.x - t.x, nz = o.z - t.z, n = Math.hypot(nx, nz), g = n - o.r - CR; if (g > 0 && g < .13 && Math.abs(nx * vx + nz * vz) / (n * sp) < .25) { k.near = 1; this.slow = .3; this.on('near', { c: k.c, x: t.x, z: t.z }); break; } } }
      k.body.setLinvel({ x: vx, y: 0, z: vz }, true);
    }
    this.world.step(this.q);
    this.q.drainCollisionEvents((a, b, on) => { if (!on) return; const A = this.byCol.get(a), B = this.byCol.get(b); if (!A || !B) return; const k = A.c !== undefined ? A : B, o = k === A ? B : A; if (k.c === undefined || k.pin >= 0 || k.t < .02) return; const v = k.body.linvel(), t = k.body.translation(), sp = Math.hypot(v.x, v.z);
      if (o.c !== undefined) { const [hitter, still] = k.from >= 0 && k.t < o.t ? [k, o] : [o, k]; if (hitter.from >= 0) { hitter.hits++; if (still.pin < 0 && Math.abs(still.body.translation().z) < 1.4) { still.from = hitter.from; still.t = 0; still.hits = 1; } } this.on('hit', { c: k.c, k: 'card', x: t.x, z: t.z, sp }); return; }
      if (k.from >= 0 && sp > 1) k.hits++; this.on('hit', { c: k.c, k: o.k, m: o.m ?? -1, x: t.x, z: t.z, sp, from: k.from }); });
  }
}
