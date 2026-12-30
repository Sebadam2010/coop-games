// The house as physics: everything moves on one flat plane (x right, y up). No DOM and no three.js, so node, the worker and both pages run the same code.
// A frozen moment is plain JSON ("W"). new Sim(R, W) always continues from it in exactly the same way: that is what makes the dotted line honest.
import { MAPS } from './maps.js';
export { MAPS }; export const BR = .45, DT = 1 / 60, KMIN = 3.5, KMAX = 21.5, LEVELS = MAPS.home.F, mapOf = (W) => MAPS[W?.map] || MAPS.home;
// The storey a height belongs to: 0 = ground (and garden).
export const storey = (y, M = MAPS.home) => { let f = 0; M.F.forEach((v, i) => { if (y > v - .15) f = i; }); return f; }, footOf = (f, M = MAPS.home) => M.F[f] ?? 0;
export const roofLine = (x, M = MAPS.home) => M.ridge - Math.abs(x - (M.L + M.R) / 2) * (M.ridge - M.eave) / ((M.R - M.L) / 2);
// Everything that can be called. w,h size; m mass; fix = never moves. Where the furniture stands is in maps.js.
export const DEF = {
  clock: { n: 'the clock', w: 1, h: 2.7, m: 13 }, wardrobe: { n: 'the wardrobe', w: 1.5, h: 2.6, m: 13 }, bath: { n: 'the bath', w: 2.7, h: 1.05, fix: 1 }, loo: { n: 'the loo', w: 1.1, h: 1.45, fix: 1 }, window: { n: 'the window', w: .3, h: 1.7, fix: 1, wall: 1 },
  lamp: { n: 'the lamp', w: 1.5, h: 1.2, m: 4 }, plates: { n: 'the plates', w: 2, h: .9, fix: 1, wall: 1 }, telly: { n: 'the telly', w: 1.6, h: 1.4, m: 7 }, vase: { n: 'the vase', w: .75, h: 1.6, m: 3 }, fridge: { n: 'the fridge', w: 1.3, h: 2.6, m: 15 },
  gnome: { n: 'the gnome', w: .8, h: 1.3, m: 3 }, pool: { n: 'the pool', w: 3, h: .8, fix: 1 }, sheets: { n: 'the washing', w: 3.2, h: 1.7, fix: 1, wall: 1 }, hoop: { n: 'the hoop', w: 1.7, h: 1.5, fix: 1, wall: 1 }, sofa: { n: 'the sofa', w: 2.8, h: 1.1, fix: 1 }, bed: { n: 'the bed', w: 3, h: 1.1, fix: 1 }, books: { n: 'the bookcase', w: 1.2, h: 2.4, m: 9 },
  teapot: { n: 'the teapot', w: .95, h: .8, m: 2.5 }, cat: { n: 'the cat', w: .9, h: .95, m: 2.5, up: 1 }, goose: { n: 'the goose', w: 1, h: 1.2, m: 3.5, up: 1 }, trampoline: { n: 'the trampoline', w: 2.1, h: .7, fix: 1 }, jukebox: { n: 'the jukebox', w: 1.2, h: 1.9, m: 10 }, piano: { n: 'the piano', w: 2.1, h: 1.6, m: 11, fr: .02 }, cow: { n: 'the cow', w: 2.1, h: 1.6, m: 9 },
  hottub: { n: 'the hot tub', w: 2.6, h: 1.1, fix: 1 }, car: { n: 'the car', w: 2.9, h: 1.35, m: 14, fr: .04 }, cannon: { n: 'the cannon', w: 1.9, h: 1.3, fix: 1 }, helicopter: { n: 'the helicopter', w: 2.8, h: 1.6, m: 9, up: 1 }, whale: { n: 'the whale', w: 3.1, h: 1.7, m: 22 }, moon: { n: 'the moon', w: 3, h: 3 },
};
export const BASE = ['clock', 'wardrobe', 'bath', 'loo', 'window', 'lamp', 'plates', 'telly', 'vase', 'fridge', 'gnome', 'pool', 'sheets', 'hoop', 'sofa', 'bed', 'books'];
export const RULES = { g: 15 };
const q = (v, k = 1e4) => Math.round(v * k) / k, H = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// ---------- where things stand ----------
export function gaps(floor, items = {}, M = MAPS.home) { // free stretches of floor: not where furniture stands, nor where a kick may start
  const used = []; for (const k in M.things) { const d = DEF[k], at = M.things[k]; if (d.wall || k === 'lamp') continue; if (Math.abs(at[1] - M.F[floor]) < .1) used.push([at[0] - d.w / 2, at[0] + d.w / 2]); }
  for (const k in items) { const p = items[k]; if (p && p.f === floor && p.x !== undefined) used.push([p.x - DEF[k].w / 2, p.x + DEF[k].w / 2]); } for (const [x, y] of M.spots) if (y === M.F[floor]) used.push([x - .6, x + .6]);
  used.sort((a, b) => a[0] - b[0]); const out = []; for (const [p0, p1] of M.put[floor]) { let x = p0; for (const [a, b] of used) { if (b < p0 || a > p1) continue; if (a > x) out.push([x, a]); x = Math.max(x, b); } if (x < p1) out.push([x, p1]); } return out;
}
export function snapPlace(kind, x, floor, items, M = MAPS.home) { const w = DEF[kind].w + .16; let best = null; const fs = M.F.map((_, i) => i).sort((a, b) => Math.abs(a - floor) - Math.abs(b - floor) || b - a); for (const f of fs) { for (const [a, b] of gaps(f, items, M)) { if (b - a < w) continue; const nx = clamp(x, a + w / 2, b - w / 2), d = Math.abs(nx - x); if (!best || d < best.d) best = { x: q(nx, 100), f, d }; } if (best) break; } return best && { x: best.x, f: best.f }; }
// The house at rest. items: {kind: {x, f}} for prizes standing in it. mods: {moon, slick, rubber}
// spot = which of the house's kicking places the ball lies on.
export function layout(items = {}, mods = {}, spot = 0, map = 'home') {
  const M = MAPS[map], b = Object.entries(M.things).map(([k, at]) => [k, at[0], at[1] + DEF[k].h / 2, 0, 0, 0, 0, 0]); for (const k of Object.keys(DEF)) { const p = items[k]; if (!p || BASE.includes(k) || k === 'moon' || p.x === undefined) continue; b.push([k, p.x, footOf(p.f, M) + DEF[k].h / 2, 0, 0, 0, 0, 0]); }
  const at = M.spots[spot] || M.spots[0]; return { map, spot, b, ball: [at[0], at[1] + BR, 0, 0, 0, 0], mods, st: {}, flood: 0 };
}
export const kickV = (a, p) => { const s = KMIN + (KMAX - KMIN) * clamp(p, 0, 1); return [Math.cos(a) * s, Math.sin(a) * s]; };

// ---------- the physics ----------
export class Sim {
  constructor(R, W) {
    this.R = R; const M = this.M = mapOf(W); this.map = W.map || 'home'; this.spot = W.spot || 0; this.by = {}; const w = this.w = new R.World({ x: 0, y: -RULES.g * (W.mods.moon ? .55 : 1), z: 0 }); w.timestep = DT; this.q = new R.EventQueue(true); this.t = 0; this.n = 0; this.ev = []; this.went = {}; this.touch = new Set(); this.who = new Map(); this.st = JSON.parse(JSON.stringify(W.st || {})); this.flood = W.flood || 0; this.mods = W.mods; this.still = 0; this.first = null; this.contacts = 0; this.seq = []; this.fl = W.b.length;
    const C = R.ColliderDesc, rub = W.mods.rubber, wall = (x, y, hx, hy, a = 0) => { const c = w.createCollider(C.cuboid(hx, hy, 1).setTranslation(x, y, 0).setRotation({ x: 0, y: 0, z: Math.sin(a / 2), w: Math.cos(a / 2) }).setFriction(W.mods.slick ? .03 : .55).setRestitution(rub ? .8 : .5)); this.who.set(c.handle, 'wall'); return c; };
    for (const [x0, y0, x1, y1] of M.box) wall((x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2);
    const plank = (x0, y0, x1, y1, t, bounce) => { const l = H(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0), c = wall((x0 + x1) / 2 + Math.sin(a) * t / 2, (y0 + y1) / 2 - Math.cos(a) * t / 2, l / 2, Math.abs(t) / 2, a); if (bounce) c.setRestitution(bounce); };
    for (const [x0, y0, x1, y1, t, , bounce] of M.plank) plank(x0, y0, x1, y1, t, bounce); const mid = (M.L + M.R) / 2, over = .7, yo = roofLine(M.L - over, M); if (M.ridge) { plank(M.L - over, yo, mid, M.ridge, -.6); plank(mid, M.ridge, M.R + over, yo, -.6); }
    for (const [cx, cy, r, a0, a1] of M.arc) { const n = 9, st = (a1 - a0) / n * Math.PI / 180, hl = Math.tan(st / 2) * (r + .3) * 1.02; for (let i = 0; i < n; i++) { const a = a0 * Math.PI / 180 + st * (i + .5); wall(cx + Math.cos(a) * (r + .15), cy + Math.sin(a) * (r + .15), .15, hl, a); } }
    const body = (k, x, y, a, vx, vy, va) => { const d = DEF[k], still = Math.abs(vx) + Math.abs(vy) + Math.abs(va) < .02; let D = d.fix ? R.RigidBodyDesc.fixed() : R.RigidBodyDesc.dynamic().enabledTranslations(true, true, false).enabledRotations(false, false, !d.up).setLinearDamping(.25).setAngularDamping(1.3).setLinvel(vx, vy, 0).setAngvel({ x: 0, y: 0, z: va }); if (!d.fix && still) D = D.setSleeping(true); return w.createRigidBody(D.setTranslation(x, y, 0).setRotation({ x: 0, y: 0, z: Math.sin(a / 2), w: Math.cos(a / 2) })); };
    const col = (desc, b, id, d) => { const c = w.createCollider(desc.setFriction(d.fr ?? (W.mods.slick ? .05 : .5)).setFrictionCombineRule(d.fr !== undefined ? R.CoefficientCombineRule.Min : R.CoefficientCombineRule.Average).setRestitution(d.fix ? .5 : .25).setActiveEvents(R.ActiveEvents.COLLISION_EVENTS), b); this.who.set(c.handle, id); return c; };
    this.b = {}; this.ids = []; for (const [k, x, y, a, vx, vy, va] of W.b) { const d = DEF[k], b = this.b[k] = body(k, x, y, a, vx, vy, va); this.ids.push(k); const hw = d.w / 2, hh = d.h / 2, r = .06, m = (c, f = 1) => d.fix ? c : c.setMass(d.m * f);
      if (k === 'hoop') { this.who.set(w.createCollider(C.cuboid(.08, .75, .5).setTranslation(-.72, .1, 0).setRestitution(.6), b).handle, 'wall'); this.who.set(w.createCollider(C.ball(.07).setTranslation(.78, -.2, 0).setRestitution(.6), b).handle, 'wall'); col(C.cuboid(.5, .05, .4).setTranslation(.06, -.5, 0).setSensor(true), b, k, d); }
      else if (k === 'sheets') col(C.cuboid(hw - .1, hh, .4).setSensor(true), b, k, d);
      else if (k === 'bath' || k === 'hottub' || k === 'pool') { col(C.cuboid(hw - .25, .22, .6).setTranslation(0, -hh + .22, 0), b, k, d); for (const s of [-1, 1]) col(C.cuboid(.14, hh, .6).setTranslation(s * (hw - .14), 0, 0), b, k, d); }
      else if (k === 'lamp') { col(m(C.ball(.62)), b, k, d); }
      else if (k === 'whale') { col(m(C.capsule(hw - hh, hh - .02).setRotation({ x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 })).setRestitution(.7), b, k, d); }
      else if (k === 'cow') { col(m(C.roundCuboid(hw - .1, hh * .6 - .1, .5, .1).setTranslation(0, hh * .4, 0), .8), b, k, d); col(m(C.cuboid(hw * .62, hh * .35, .4).setTranslation(0, -hh * .65, 0), .2), b, k, d); }
      else col(m(C.roundCuboid(hw - r, hh - r, .5, r)), b, k, d);
      if (k === 'lamp') { const an = w.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(M.things.lamp[0], M.hang.lamp, 0)); w.createImpulseJoint(R.JointData.revolute({ x: 0, y: 0, z: 0 }, { x: 0, y: M.hang.lamp - M.things.lamp[1] - d.h / 2, z: 0 }, { x: 0, y: 0, z: 1 }), an, b, true); } }
    const [bx, by, ba, bvx, bvy, bw] = W.ball, bb = this.ball = w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(bx, by, 0).setRotation({ x: 0, y: 0, z: Math.sin(ba / 2), w: Math.cos(ba / 2) }).enabledTranslations(true, true, false).enabledRotations(false, false, true).setLinvel(bvx, bvy, 0).setAngvel({ x: 0, y: 0, z: bw }).setLinearDamping(this.flood ? .02 : .1).setAngularDamping(.5).setCcdEnabled(true));
    const bc = this.ballC = w.createCollider(C.ball(BR).setMass(8).setFriction(.12).setFrictionCombineRule(R.CoefficientCombineRule.Min).setRestitution(rub ? .86 : .56).setRestitutionCombineRule(R.CoefficientCombineRule.Max).setActiveEvents(R.ActiveEvents.COLLISION_EVENTS), bb); this.who.set(bc.handle, 'ball'); this.pv = {}; this.remember();
  }
  free() { this.q.free(); this.w.free(); }
  body(id) { return id === 'ball' ? this.ball : this.b[id]; }
  remember() { for (const k of [...this.ids, 'ball']) { const b = this.body(k), v = b.linvel(), p = b.translation(), s = this.pv[k] ??= {}; s.x = p.x; s.y = p.y; s.vx = v.x; s.vy = v.y; s.w = b.angvel().z; } }
  // spin: -1 (backspin) to 1 (topspin). It bends the flight and bites on the first landing.
  kick(a, p, spin = 0) { this.spin = spin ? -Math.sign(Math.cos(a) || 1) * spin : 0; const [vx, vy] = kickV(a, p), b = this.ball; if (this.st.gun) delete this.st.gun; b.setLinvel({ x: vx, y: vy, z: 0 }, true); b.setAngvel({ x: 0, y: 0, z: spin ? this.spin * 22 : -vx * 1.2 }, true); this.kicked = [vx, vy]; const pb = b.translation(); // kicking something the ball already leans on
    for (const k of this.ids) { const c = this.b[k].collider(0), r = c.projectPoint(pb, true), dx = r.point.x - pb.x, dy = r.point.y - pb.y, d = H(dx, dy); if (d < BR + .05 && (dx * vx + dy * vy) / ((d || 1) * H(vx, vy)) > .4) { this.lean ??= []; this.lean.push(k); } } }
  // The caller's finger: a shove away from where he pressed.
  poke(id, dx, dy) { const b = this.body(id); if (!b || DEF[id]?.fix) return false; const l = H(dx, dy) || 1, v = b.linvel(), k = id === 'ball' ? 6.5 : 5; b.wakeUp(); b.setLinvel({ x: v.x * .4 + dx / l * k, y: v.y * .4 + dy / l * k * .8 + 2.2, z: 0 }, true); if (id !== 'ball' && !DEF[id].up) b.setAngvel({ x: 0, y: 0, z: -dx / l * 1.6 }, true); this.ev.push({ k: 'poke', id, x: b.translation().x, y: b.translation().y }); return true; }
  // Something was set off. by = what hit it.
  go(id, by, v, x, y) {
    const again = this.went[id] !== undefined; if (!again) { this.went[id] = this.t; this.by[id] = by; } const s = this.st[id] ??= {}; if (s.cd > this.n) return; s.cd = this.n + 24; const me = this.b[id], p = me.translation(), hx = this.pv[by]?.x ?? p.x - 1, dir = Math.sign(p.x - hx) || 1; this.ev.push({ k: 'go', id, by, v: q(v, 10), x: q(x ?? p.x, 100), y: q(y ?? p.y, 100), again });
    if (id === 'teapot') { s.jet = 36; s.dx = dir; } else if (id === 'cat' && this.n > (s.leap || 0)) this.leap(dir); else if (id === 'goose') s.mad = this.n + 100; else if (id === 'jukebox') { const f = storey(p.y, this.M); for (const k of this.ids) { const b = this.b[k]; if (DEF[k].fix || k === 'lamp' || storey(b.translation().y, this.M) !== f) continue; const o = b.linvel(); b.setLinvel({ x: o.x, y: o.y + 4.6, z: 0 }, true); } const o = this.ball.linvel(); if (by !== 'ball') this.ball.setLinvel({ x: o.x, y: o.y + 4.6, z: 0 }, true); }
    else if (id === 'hottub') { this.flood = 1; this.ball.setLinearDamping(.02); const f = storey(p.y, this.M); for (const k of [...this.ids, 'ball']) { const b = this.body(k), o = b.translation(); if (DEF[k]?.fix || k === 'lamp' || storey(o.y, this.M) !== f || Math.abs(o.x - p.x) > 7) continue; const e = Math.sign(o.x - p.x) || 1, c = b.linvel(); b.setLinvel({ x: c.x + e * (k === 'ball' ? 4 : 2.6), y: c.y + 1.6, z: 0 }, true); } }
    else if (id === 'car') { s.go = this.n + 75; s.dx = p.x > this.M.mid ? -1 : 1; } else if (id === 'cannon' && !this.st.gun) this.st.gun = { t: this.n + 34, ball: by === 'ball' ? 1 : 0, d: p.x > this.M.mid ? -1 : 1 }; else if (id === 'helicopter') { s.fly = this.n + 105; s.dx = p.x > this.M.mid ? -1 : 1; } else if (id === 'whale') s.spout = this.n + 16;
  }
  leap(dir) { const s = this.st.cat ??= {}; if (s.leap > this.n) return; s.leap = this.n + 90; this.b.cat.setLinvel({ x: dir * 3.4, y: 8.4, z: 0 }, true); const p = this.b.cat.translation(); this.ev.push({ k: 'leap', x: p.x, y: p.y }); }
  alive() { // what the prizes do by themselves
    const n = this.n, st = this.st, B = this.b, bp = this.ball.translation(); let s, b;
    if ((b = B.goose)) { s = st.goose ??= {}; s.d ??= b.translation().x > this.M.mid ? -1 : 1; const p = b.translation(), v = b.linvel(), mad = s.mad > n; if (mad) s.d = Math.sign(bp.x - p.x) || s.d; else if (this.n % 6 === 0) { if (s.lx !== undefined && Math.abs(p.x - s.lx) < .02 && Math.abs(v.y) < .2) s.d *= -1; s.lx = p.x; const f = storey(p.y, this.M), sl = this.M.slabs[f].find((q) => p.x > q[0] - .1 && p.x < q[1] + .1); if (sl && (p.x < sl[0] + .9 && s.d < 0 || p.x > sl[1] - .9 && s.d > 0)) s.d *= -1; } const want = s.d * (mad ? 6 : 1.1); if (Math.abs(v.y) < 3) b.setLinvel({ x: v.x + (want - v.x) * .2, y: v.y, z: 0 }, true); }
    if ((b = B.cat)) { const p = b.translation(), v = this.ball.linvel(), dx = bp.x - p.x, dy = bp.y - p.y, d = H(dx, dy); if (d < 1.9 && H(v.x, v.y) > 2 && (dx * v.x + dy * v.y) < 0) this.leap(-Math.sign(dx) || 1); }
    if ((b = B.teapot) && (s = st.teapot)?.jet > 0) { s.jet--; const a = b.angvel().z; b.applyImpulse({ x: s.dx * .72, y: .98, z: 0 }, true); b.setAngvel({ x: 0, y: 0, z: a * .9 - s.dx * .8 }, true); }
    if ((b = B.car) && (s = st.car)?.go > n) { const v = b.linvel(); if (v.x * s.dx < 6.5) b.setLinvel({ x: v.x + s.dx * .32, y: v.y, z: 0 }, true); }
    if ((b = B.helicopter) && (s = st.helicopter)?.fly > n) { const v = b.linvel(); b.setLinvel({ x: v.x + (s.dx * 3.4 - v.x) * .04, y: v.y + (2.4 - v.y) * .12 + RULES.g * DT, z: 0 }, true); }
    if ((b = B.whale) && (s = st.whale)?.spout > 0 && s.spout === n) { const p = b.translation(); this.ev.push({ k: 'spout', x: p.x, y: p.y + .8 }); for (const k of [...this.ids, 'ball']) { if (k === 'whale' || DEF[k]?.fix || k === 'lamp') continue; const c = this.body(k), o = c.translation(); if (Math.abs(o.x - p.x) < 1.5 && o.y > p.y && o.y < p.y + 4.6) { const v = c.linvel(); c.setLinvel({ x: v.x, y: Math.max(v.y, 11), z: 0 }, true); } } }
    if (st.gun) { const g = st.gun, p = B.cannon.translation(); if (g.ball) { this.ball.setTranslation({ x: p.x + g.d * .35, y: p.y + .5, z: 0 }, true); this.ball.setLinvel({ x: 0, y: .25, z: 0 }, true); } if (n >= g.t) { delete st.gun; this.ev.push({ k: 'boom', x: p.x + g.d * .9, y: p.y + 1.1 }); if (g.ball) { this.ball.setTranslation({ x: p.x + g.d * .95, y: p.y + 1.25, z: 0 }, true); this.ball.setLinvel({ x: g.d * 9.5, y: 12.5, z: 0 }, true); } } }
  }
  step() {
    this.alive(); this.remember(); this.w.step(this.q); this.n++; this.t = this.n * DT; const hits = [];
    this.q.drainCollisionEvents((h1, h2, on) => { const a = this.who.get(h1), b = this.who.get(h2); if (a === undefined || b === undefined || a === b) return; hits.push([a, b, on]); });
    if (this.lean) { for (const k of this.lean) { this.contacts++; this.first ??= { id: k, t: this.t }; this.go(k, 'ball', 9); } this.lean = null; }
    for (const [a, b, on] of hits) { if (!on) continue; if (this.n <= 1 && a !== 'ball' && b !== 'ball') continue; const A = this.pv[a], B = this.pv[b], S = (o, k) => o ? H(o.vx, o.vy) + Math.abs(o.w) * (k === 'ball' ? 0 : DEF[k].h * .4) : 0, rv = H((A?.vx || 0) - (B?.vx || 0), (A?.vy || 0) - (B?.vy || 0)), sa = S(A, a), sb = S(B, b);
      if (a === 'ball' || b === 'ball') { const o = a === 'ball' ? b : a, me = this.pv.ball; if (this.n <= 1 && o === 'wall') continue; if (rv > .25 || o !== 'wall') { this.contacts++; this.first ??= { id: o, t: this.t }; if (this.contacts === 2) this.second = { id: o, t: this.t }; }
        if (o !== 'wall' ? this.seq.at(-1) !== o : rv > 1.2) { const v = this.ball.linvel(), ax = Math.abs(v.x - me.vx), ay = Math.abs(v.y - me.vy); this.seq.push(o !== 'wall' ? o : ax > ay * 2 ? 'W' : ay > ax * 2 ? v.y > me.vy ? 'F' : 'C' : 'S'); } // what the ball touched, in order: Wall, Floor, Ceiling, Slope or a thing
        if (o === 'wall') { if (rv > .9) this.ev.push({ k: 'bounce', v: q(Math.min(rv, H(me.vx, me.vy)), 10), x: q(me.x, 100), y: q(me.y, 100) }); continue; }
        if (o === 'trampoline' && me.y > this.pv.trampoline.y + .3) { const v = this.ball.linvel(); this.ball.setLinvel({ x: v.x, y: clamp(Math.abs(me.vy) * 1.12 + 2.5, 7, 15), z: 0 }, true); }
        if ((o === 'sofa' || o === 'bed') && me.y > this.pv[o].y + .3 && me.vy < -1.5) { const v = this.ball.linvel(); this.ball.setLinvel({ x: v.x, y: clamp(-me.vy * .9 + 2, 4, 13), z: 0 }, true); }
        if (o === 'sheets') { const v = this.ball.linvel(); this.ball.setLinvel({ x: v.x * .55, y: v.y * .55, z: 0 }, true); }
        if (rv > .15) this.go(o, 'ball', rv, (me.x + this.pv[o].x) / 2, (me.y + this.pv[o].y) / 2); continue; }
      if (a === 'wall' || b === 'wall') { const o = a === 'wall' ? b : a, p = this.pv[o]; if (o === 'lamp') continue; if (Math.abs(p.vy) > 1.2 || sa + sb > 2.5) this.ev.push({ k: 'thud', id: o, v: q(sa + sb, 10), x: q(p.x, 100), y: q(p.y, 100) }); if (p.vy < -5.6) this.go(o, 'floor', -p.vy); continue; }
      if ((a === 'goose' || b === 'goose') && !(this.st.goose?.mad > this.n)) { this.st.goose.d = Math.sign(this.pv.goose.x - this.pv[a === 'goose' ? b : a].x) || 1; }
      if (sa + sb > .55) { const calm = (k) => k === 'goose' && !(this.st.goose?.mad > this.n), jump = (k) => { if (k !== 'trampoline') return; const o = k === a ? b : a, c = this.body(o); if (DEF[o].fix || this.pv[o].y < this.pv[k].y + .5) return; const v = c.linvel(); c.setLinvel({ x: v.x, y: clamp(Math.abs(this.pv[o].vy) + 2, 6, 11), z: 0 }, true); }; if (sa > .45 && !calm(a)) this.go(b, a, sa); if (sb > .45 && !calm(b)) this.go(a, b, sb); jump(a); jump(b); }
    }
    const p = this.ball.translation(); if (!(p.x > this.M.G - .8 && (p.x < this.M.R + .6 || p.y > this.M.eave - 2 && p.x < this.M.R + 4) && p.y > -.8 && p.y < 33)) { const at = this.M.spots[this.spot]; this.ball.setTranslation({ x: at[0], y: at[1] + BR, z: 0 }, true); this.ball.setLinvel({ x: 0, y: 0, z: 0 }, true); this.ev.push({ k: 'lost' }); }
    const v = this.ball.linvel(); if (this.spin) { const k = this.spin * .5 * DT; v.x -= k * v.y; v.y += k * v.x; this.ball.setLinvel(v, true); if (hits.some(([a, b, on]) => on && (a === 'wall' || b === 'wall')) && this.pv.ball.vy < -1.5 && v.y > -.5) { v.x -= this.spin * 5; this.ball.setLinvel(v, true); this.spin *= .4; } if (Math.abs(this.spin) < .1) this.spin = 0; } this.roll = Math.abs(v.y) < .35 ? (this.roll || 0) + 1 : 0; if (this.roll > 4 && !this.flood && !this.mods.slick && Math.abs(v.x) > .02) { v.x -= Math.sign(v.x) * Math.min(Math.abs(v.x), 3.4 * DT); this.ball.setLinvel(v, true); } // carpet
    for (const k of this.ids) { const d = DEF[k], b = this.b[k]; if (d.fix || d.up || k === 'lamp' || this.flood || b.isSleeping()) continue; const u = b.linvel(); if (Math.abs(u.y) < .25 && Math.abs(u.x) > .01 && !(this.st.car?.go > this.n && k === 'car')) { const f = (d.fr !== undefined ? 1 : 2.4) * DT; u.x -= Math.sign(u.x) * Math.min(Math.abs(u.x), f); b.setLinvel(u, false); } const a = b.angvel().z; if (Math.abs(a) < .5 && Math.abs(u.y) < .25) b.setAngvel({ x: 0, y: 0, z: a * .96 }, false); }
    let busy = !!this.st.gun; if (H(v.x, v.y) > .38) busy = true; if (!busy) for (const k of this.ids) { if (k === 'goose' && !(this.st.goose?.mad > this.n) || DEF[k].fix) continue; const b = this.b[k]; if (b.isSleeping()) continue; const u = b.linvel(), a = Math.abs(b.angvel().z); if (k === 'lamp' ? H(u.x, u.y) > 1.2 : H(u.x, u.y) > .3 || a > .22) { busy = true; break; } }
    this.still = busy ? 0 : this.still + 1; return this.done = this.still > 20 || this.n > 540;
  }
  chain(id) { const o = [id]; let c = id; while (this.by[c] && c !== 'ball' && o.length < 6) { c = this.by[c]; if (o.includes(c)) break; o.unshift(c); } return o; } // who hit whom, from the ball to id
  gap(id) { const p = this.ball.translation(), r = this.b[id].collider(0).projectPoint(p, true).point; return Math.max(0, H(r.x - p.x, r.y - p.y) - BR); }
  take() { const e = this.ev; this.ev = []; return e; }
  // Poses for the network: [ball x,y,a, then x,y,a of every thing that can move]
  pose() { const o = [], f = (b) => { const p = b.translation(), r = b.rotation(); o.push(q(p.x, 1e3), q(p.y, 1e3), q(2 * Math.atan2(r.z, r.w), 1e3)); }; f(this.ball); for (const k of this.ids) if (!DEF[k].fix) f(this.b[k]); return o; }
  save() { const one = (b) => { const p = b.translation(), r = b.rotation(), v = b.linvel(); return [q(p.x), q(p.y), q(2 * Math.atan2(r.z, r.w)), q(v.x, 1e3), q(v.y, 1e3), q(b.angvel().z, 1e3)]; }, calm = (a) => Math.abs(a[3]) + Math.abs(a[4]) + Math.abs(a[5]) < .12 ? [a[0], a[1], a[2], 0, 0, 0] : a; const st = {}; for (const k in this.st) { st[k] = { ...this.st[k] }; for (const f of ['cd', 'mad', 'go', 'fly', 'spout', 'leap', 't']) if (st[k][f] !== undefined) st[k][f] = Math.max(0, st[k][f] - this.n); if (st[k].spout === 0) delete st[k].spout; delete st[k].cd; } return { map: this.map, spot: this.spot, b: this.ids.map((k) => [k, ...calm(one(this.b[k]))]), ball: calm(one(this.ball)), mods: this.mods, st, flood: this.flood }; }
}

// ---------- looking ahead ----------
// What the kicker sees: the path to the first thing hit, on past that bounce for `len` metres, and how the first object will react.
export function trace(R, W, a, p, len = 1.6, spin = 0) {
  const s = new Sim(R, W); s.kick(a, p, spin); const o0 = s.ball.translation(), pts = [[q(o0.x, 100), q(o0.y, 100)]]; let past = 0, turn = -1, ghost = null, last = o0;
  for (let i = 0; i < 190; i++) { s.step(); const b = s.ball.translation(); if (turn < 0 && s.first) { turn = pts.length; } else if (turn >= 0) past += H(b.x - last.x, b.y - last.y); last = b; if (turn < 0 || past < len && s.contacts < 2) pts.push([q(b.x, 100), q(b.y, 100)]); const f = s.first; if (f && f.id !== 'wall' && s.t - f.t > .4 && !ghost) { const B = s.b[f.id], r = B.rotation(), t = B.translation(); ghost = [q(t.x, 100), q(t.y, 100), q(2 * Math.atan2(r.z, r.w), 100)]; } if (turn >= 0 && (past >= len || s.contacts >= 2) && (s.first.id === 'wall' || ghost)) break; if (s.done) break; }
  const f = s.first; s.free(); return { pts, turn: turn < 0 ? pts.length : turn, hit: f && f.id !== 'wall' ? f.id : null, ghost };
}
const onFloor = (W) => mapOf(W).F.some((f) => Math.abs(W.ball[1] - f - BR) < .1);
// Tries a fan of imaginary kicks. For every object: how many of them set it off, whether a straight one does, and the best way to do it.
export function* fan(R, W, { angles = 40, powers = [.35, .65, 1], steps = 190, part = 0, parts = 1, len = 1.6 } = {}) {
  const out = {}; let n = 0, n0 = 0; for (const [k] of W.b) out[k] = { n: 0, straight: 0, best: null };
  for (let pi = 0; pi < powers.length; pi++) for (let i = 0; i < angles; i++) { const a = q((i + pi / powers.length) / angles * Math.PI * 2 - Math.PI, 1e3); if (onFloor(W) && a < -.05 && a > -3.09) continue; if ((n0++) % parts !== part) continue; const s = new Sim(R, W); s.kick(a, powers[pi]); n++; let seen = null, past = 0, o = s.ball.translation(); for (let j = 0; j < steps && !s.done; j++) { s.step(); if (seen) continue; const b = s.ball.translation(); if (s.first) past += H(b.x - o.x, b.y - o.y); o = b; if (s.contacts > 1 || past > len) seen = { ...s.went }; } for (const k in s.went) { const o = out[k]; o.n++; const st = s.first?.id === k || !seen || seen[k] !== undefined; if (st) o.straight++; const sc = s.went[k] + (st ? 0 : .3); (o.kicks ??= []).push([a, powers[pi], q(s.went[k], 100), st ? 1 : 0]); if (!o.best || sc < o.sc) { o.sc = sc; o.best = [a, powers[pi]]; } } s.free(); yield n; }
  for (const k in out) out[k].of = n; return out;
}
// Puts the parts of a fan back together.
export function join(parts) { const o = {}; for (const f of parts) for (const k in f) { const a = o[k] ??= { n: 0, straight: 0, best: null, of: 0, kicks: [] }, b = f[k]; a.n += b.n; a.straight += b.straight; a.of += b.of; a.kicks.push(...b.kicks || []); if (b.best && (!a.best || b.sc < a.sc)) { a.best = b.best; a.sc = b.sc; } } for (const k in o) o[k].share = q(o[k].n / Math.max(1, o[k].of), 1e3); return o; }
// How many steps a target is worth, 1 to 3: the fewer kicks hit it, the more. The easiest ones (one kick in four) only count for the first two prizes.
export function pays(f, prize, plus = 0) { const o = {}; for (const k in f) { const v = f[k], p = v.share >= .25 ? (prize < 2 ? 1 : 0) : v.share >= .09 ? 1 : v.share >= .03 ? 2 : 3; o[k] = p ? p + plus : 0; } return o; }
// The whole kick, played ahead: does it come true, and is there a moment where it hangs by a hair?
export function lookAhead(R, W, a, p, want, spin = 0) {
  const s = new Sim(R, W); s.kick(a, p, spin); let near = 9, nt = 0; const T = want.filter(Boolean), one = T[T.length - 1]; let won = null; while (!s.done) { s.step(); if (T.every((k) => s.went[k] !== undefined)) { won = s.t; break; } if (s.t < .7) continue; for (const id of [...s.ids, 'ball']) { if (id === one || DEF[id]?.fix) continue; const b = s.body(id), v = b.linvel(), sp = H(v.x, v.y) + Math.abs(b.angvel().z); if (sp < .5) continue; const c = s.b[one].collider(0), pt = b.translation(), r = c.projectPoint(pt, true).point, d = H(r.x - pt.x, r.y - pt.y) - (id === 'ball' ? BR : DEF[id].h * .5); if (d < near) { near = d; nt = s.t; } } }
  s.free(); return { won, near, tense: won !== null ? (won > 1.5 ? won : 0) : near < .75 && nt > 1 ? nt : 0 };
}
