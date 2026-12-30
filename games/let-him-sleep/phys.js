// The heap as physics, on one flat plane (x right, y up, grass at y = 0). No DOM, no three.js: node and both pages run the same code.
// A still moment is plain JSON:  H = { b: [{ id, k, x, y, a, vx, vy, w }], pull }   body 0 is always the giant (k 'ogre').
// film(R, H, act) runs it forward and records every frame. Nothing else ever moves anything, so between pulls the heap stands absolutely still,
// a STOP is just a frame number, and every light or outline is a real look ahead and not a guess.
export const DT = 1 / 60, G = 3.2, EDGE = 7.6;
// w,h box or r round; d density; f friction. n = the name used everywhere in the game.
export const KIND = { ogre: { n: 'giant' },
  wardrobe: { n: 'wardrobe', w: 1.3, h: 2.2, d: .5, f: .6 }, piano: { n: 'piano', w: 2.1, h: 1.4, d: .8, f: .6 }, bath: { n: 'bath', w: 2.3, h: .95, d: .6, f: .45 }, fridge: { n: 'fridge', w: 1.05, h: 1.9, d: .7, f: .5 }, crate: { n: 'crate', w: 1.25, h: 1.25, d: .5, f: .7 },
  sofa: { n: 'sofa', w: 2.3, h: 1, d: .4, f: .9 }, telly: { n: 'telly', w: 1.3, h: 1.05, d: .6, f: .6 }, oven: { n: 'oven', w: 1.15, h: 1.35, d: .8, f: .55 }, books: { n: 'bookcase', w: 1.1, h: 2, d: .6, f: .6 }, chest: { n: 'chest', w: 1.6, h: 1, d: .6, f: .7 },
  barrel: { n: 'barrel', r: .65, d: .5, f: .7 }, tyre: { n: 'tyre', r: .72, d: .4, f: 1 }, mattress: { n: 'mattress', w: 2.2, h: .6, d: .25, f: 1.1 }, plank: { n: 'plank', w: 3, h: .34, d: .5, f: .7 },
  goldbath: { n: 'gold bath', w: 2.1, h: .95, d: .7, f: .45, gold: 1 }, goldpig: { n: 'gold pig', w: 1.5, h: 1.1, d: .7, f: .55, gold: 1 }, goldsafe: { n: 'gold safe', w: 1.25, h: 1.25, d: .8, f: .55, gold: 1 },
};
export const JUNK = ['wardrobe', 'piano', 'bath', 'fridge', 'crate', 'sofa', 'telly', 'oven', 'books', 'chest', 'barrel', 'crate', 'chest', 'telly'], GOLD = ['goldbath', 'goldpig', 'goldsafe'], START = ['barrel', 'mattress', 'crate'];
// The giant: capsules [x0,y0,x1,y1,r,name]. He lies on his back, head left, one hand and one foot hang down.
export const OGRE = [[-2.3, 0, 2.2, 0, 1.35, 'belly'], [-.2, .55, .5, .55, 1.75, 'belly'], [-4.15, .35, -4.15, .3, 1.4, 'head'], [-3.75, -.7, -4.35, -2.75, .44, 'hand'], [2.4, 0, 4.7, .1, .78, 'legs'], [4.7, .1, 5.25, -2.4, .62, 'foot'], [5.25, -2.7, 5.8, -2.75, .55, 'foot']];
const C = Math.cos, S = Math.sin, hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v; export const q = (v, k = 1e3) => Math.round(v * k) / k, copy = (o) => JSON.parse(JSON.stringify(o));

// ---------- shapes: does it fit? ----------
// A shape is a list of parts: { p: [[x,y],...], r }  = a convex outline (1, 2 or 4 points) made fatter by r.
export function parts(b) { const c = C(b.a), s = S(b.a), at = (x, y) => [b.x + x * c - y * s, b.y + x * s + y * c]; if (b.k === 'ogre') return OGRE.map(([x0, y0, x1, y1, r, n]) => ({ p: [at(x0, y0), at(x1, y1)], r, n })); const d = KIND[b.k]; if (d.r) return [{ p: [at(0, 0)], r: d.r }]; const w = d.w / 2, h = d.h / 2; return [{ p: [at(-w, -h), at(w, -h), at(w, h), at(-w, h)], r: 0 }]; }
// How deep two parts overlap and which way to push the first one out. d <= 0: they do not touch.
function deep(A, B) {
  const ax = [], add = (P) => { for (let i = 0; i < P.length; i++) { if (P.length < 2) break; const a = P[i], b = P[(i + 1) % P.length], x = b[1] - a[1], y = a[0] - b[0], l = hyp(x, y) || 1; ax.push([x / l, y / l], [-x / l, -y / l]); } }; add(A.p); add(B.p);
  if (A.r || B.r) for (const a of A.p) for (const b of B.p) { const x = a[0] - b[0], y = a[1] - b[1], l = hyp(x, y); if (l > 1e-6) ax.push([x / l, y / l]); } if (!ax.length) ax.push([0, 1]);
  let best = null; for (const [x, y] of ax) { let lo = 1e9, hi = -1e9; for (const p of A.p) lo = Math.min(lo, p[0] * x + p[1] * y); for (const p of B.p) hi = Math.max(hi, p[0] * x + p[1] * y); const d = hi + B.r - (lo - A.r); if (!best || d < best.d) best = { d, x, y }; if (d <= 0) return best; } return best;
}
export const TOL = .03;
// Put a cart thing at x,y,a. Slides it out of small overlaps, so nobody fiddles with millimetres. -> { x, y, a, ok }
export function fit(list, k, x, y, a) {
  const b = { k, x, y, a }, others = list.flatMap(parts); let worst = 0;
  for (let i = 0; i < 24; i++) { let w = null; for (const A of parts(b)) { let lo = 1e9; for (const p of A.p) lo = Math.min(lo, p[1] - A.r); if (lo < 0) w = { d: -lo, x: 0, y: 1 }; for (const B of others) { const o = deep(A, B); if (o.d > TOL * .5 && (!w || o.d > w.d)) w = o; } } worst = w ? w.d : 0; if (!w) break; const m = Math.min(w.d + .004, .4); b.x += w.x * m; b.y += w.y * m; if (hyp(b.x - x, b.y - y) > .55) return { x, y, a, ok: false }; }
  return worst <= TOL ? { x: q(b.x), y: q(b.y), a, ok: true } : { x, y, a, ok: false };
}
export const lowest = (b) => { let m = { y: 1e9 }; for (const A of parts(b)) for (const p of A.p) if (p[1] - A.r < m.y) m = { y: p[1] - A.r, x: p[0], n: A.n }; return m; };
export const inside = (b, x, y) => { let m = 9; for (const A of parts(b)) m = Math.min(m, -deep({ p: [[x, y]], r: 0 }, A).d); return m; }; // about how far outside (negative: inside)

// ---------- running it ----------
export function world(R, H) {
  const w = new R.World({ x: 0, y: -G, z: 0 }); w.timestep = DT; w.numSolverIterations = 6; const cd = R.ColliderDesc, bodies = new Map();
  w.createCollider(cd.cuboid(40, 2, 2).setTranslation(0, -2, 0).setFriction(.9)); for (const s of [-1, 1]) w.createCollider(cd.cuboid(.5, 20, 2).setTranslation(s * 9.9, 20, 0).setFriction(.3)); /* nothing rolls out of the picture */
  for (const b of H.b) add(R, w, bodies, b); return { w, bodies };
}
function add(R, w, bodies, b) {
  const cd = R.ColliderDesc, d = KIND[b.k], rb = w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(b.x, b.y, 0).setRotation({ x: 0, y: 0, z: S(b.a / 2), w: C(b.a / 2) }).enabledTranslations(true, true, false).enabledRotations(false, false, true).setLinvel(b.vx || 0, b.vy || 0, 0).setAngvel({ x: 0, y: 0, z: b.w || 0 }).setLinearDamping(.25).setAngularDamping(.5)); const col = [];
  if (b.k === 'ogre') for (const [x0, y0, x1, y1, r] of OGRE) { const l = hyp(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2; col.push(w.createCollider((l < .02 ? cd.ball(r) : cd.capsule(l / 2, r)).setTranslation((x0 + x1) / 2, (y0 + y1) / 2, 0).setRotation({ x: 0, y: 0, z: S(a / 2), w: C(a / 2) }).setDensity(.45).setFriction(.75), rb)); }
  else if (d.r) col.push(w.createCollider(cd.cylinder(.5, d.r).setRotation({ x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 }).setDensity(d.d).setFriction(d.f), rb)); else col.push(w.createCollider(cd.cuboid(d.w / 2, d.h / 2, .5).setDensity(d.d).setFriction(d.f), rb));
  bodies.set(b.id, { rb, col, k: b.k, id: b.id });
}
const ang = (r) => 2 * Math.atan2(r.z, r.w);
export const speedOf = (p) => .8 * 14 ** clamp(p, 0, 1);
// act: { pull: { id, a, p }, put: { id, k, x, y, a }, tug: { id, a, p }, without: id, sec, look }
// -> { ids, n, f: [Float32Array(ids*3)], v, out, wake, by, first, ogre, stuck, end }
export function film(R, H0, act = {}) {
  const H = { b: H0.b.filter((b) => b.id !== act.without) }; if (act.put) H.b = [...H.b, { ...act.put, vx: 0, vy: 0, w: 0 }]; const { w, bodies } = world(R, H), ids = H.b.map((b) => b.id), o = bodies.get(0), F = [], VV = [], start = {}; for (const b of H.b) start[b.id] = b;
  const pull = act.pull && bodies.has(act.pull.id) ? act.pull : null, P = pull && bodies.get(pull.id); if (P) { for (const c of P.col) c.setCollisionGroups(0x0004fffd); if (o) o.col.forEach((c, i) => { if (/hand|foot|legs|head/.test(OGRE[i][5])) c.setCollisionGroups(0x0002fffb); }); } /* the rope pulls it past his arms, legs and head, never against them */ const max = Math.round((act.sec || 16) / DT); let out = -1, wake = -1, by = '', first = -1, ogre = -1, stuck = false, still = 0, gone = null, rope = P ? 0 : -1; const gx = pull?.gx ?? H.b.find((b) => !b.id)?.x ?? 0, weight = o ? o.rb.mass() * G : 60;
  if (act.tug && bodies.has(act.tug.id)) { const b = bodies.get(act.tug.id).rb, m = b.mass(), j = tugJ(act.tug, m); b.applyImpulse({ x: C(act.tug.a) * j, y: S(act.tug.a) * j, z: 0 }, true); }
  const rec = () => { const f = new Float32Array(ids.length * 3), v = new Float32Array(ids.length * 3); let fast = 0; ids.forEach((id, i) => { const b = bodies.get(id); if (!b) { f.set(gone, i * 3); return; } const t = b.rb.translation(), a = ang(b.rb.rotation()), l = b.rb.linvel(), g = b.rb.angvel(); f[i * 3] = t.x; f[i * 3 + 1] = t.y; f[i * 3 + 2] = a; v[i * 3] = l.x; v[i * 3 + 1] = l.y; v[i * 3 + 2] = g.z; fast = Math.max(fast, hyp(l.x, l.y), Math.abs(g.z)); }); F.push(f); VV.push(v); return fast; }; rec();
  for (let n = 1; n <= max; n++) {
    if (rope >= 0) { const m = P.rb.mass(), v = P.rb.linvel(), s = speedOf(pull.p) * Math.min(1, rope / 10), ux = C(pull.a), uy = S(pull.a); let dx = ux * s - v.x, dy = uy * s - v.y + G * DT; const cap = weight * (1.3 + 1.4 * pull.p) * DT / m, l = hyp(dx, dy), k = l > cap ? cap / l : 1; P.rb.setLinvel({ x: v.x + dx * k, y: v.y + dy * k, z: 0 }, true); const g = P.rb.angvel(); P.rb.setAngvel({ x: 0, y: 0, z: g.z * .9 }, true); if (++rope > 420 || o && Math.abs(o.rb.translation().x - gx) > .6) { rope = -1; stuck = true; } /* he starts to come along: the rope slips */ }
    if (o) { const v = o.rb.linvel(); if (Math.abs(v.x) > .02) o.rb.setLinvel({ x: v.x * .88, y: v.y, z: 0 }, true); } // he is far too heavy to go sideways: he sinks and tips
    w.step(); const fast = rec(), f = F[n];
    if (P && out < 0 && rope >= 0) { const i = ids.indexOf(pull.id) * 3, up = o ? o.rb.translation().y + 3 : 9; if (Math.abs(f[i]) > EDGE || f[i + 1] > up) { out = n; gone = f.slice(i, i + 3); w.removeRigidBody(P.rb); bodies.delete(pull.id); rope = -1; } }
    if (first < 0 || ogre < 0) ids.forEach((id, i) => { if (P && id === pull.id) return; const s = start[id], d = hyp(f[i * 3] - s.x, f[i * 3 + 1] - s.y) + Math.abs(f[i * 3 + 2] - s.a); if (first < 0 && d > .07) first = n; if (id === 0 && ogre < 0 && d > .07) ogre = n; });
    if (o) { const t = o.rb.translation(), L = lowest({ k: 'ogre', x: t.x, y: t.y, a: ang(o.rb.rotation()) }); if (L.y < .035) { wake = n; by = L.n; if (!act.look) break; } }
    still = fast < .025 && rope < 0 ? still + 1 : 0; if (still > 24 && !act.look) break;
  }
  w.free(); return { ids, n: F.length, f: F, v: VV, out, wake, by, first, ogre, stuck, end: still > 24 };
}
// A tug is a push of fixed strength: light things fly, the giant only shifts a little.
export const tugJ = (t, m) => Math.min(m * 4.2, 14) * clamp(t.p, 0, 1);
// The heap at frame n of a film. The pulled thing is left out once it has gone.
export function at(H, F, n, act = {}) { const i0 = F.ids, f = F.f[n], v = F.v[n], base = act.put ? [...H.b, act.put] : H.b; return { b: base.filter((b) => i0.includes(b.id) && !(F.out >= 0 && n >= F.out && act.pull?.id === b.id)).map((b) => { const i = i0.indexOf(b.id) * 3; return { id: b.id, k: b.k, x: q(f[i], 1e4), y: q(f[i + 1], 1e4), a: q(f[i + 2], 1e4), vx: q(v[i]), vy: q(v[i + 1]), w: q(v[i + 2]) }; }) }; }
// What this very pull sets moving in its first seconds: the stopper's lights once the rope is on.
export function sets(R, H, pull, sec = 2.2) { const F = film(R, H, { pull, sec, look: 1 }), a = F.f[0], ids = []; F.ids.forEach((k, i) => { if (k === pull.id) return; for (let n = 8; n < F.n; n += 8) { const f = F.f[n]; if (hyp(f[i * 3] - a[i * 3], f[i * 3 + 1] - a[i * 3 + 1]) + Math.abs(f[i * 3 + 2] - a[i * 3 + 2]) * .8 > .12) { ids.push(k); break; } } }); return ids; }
export const rest = (H) => ({ b: H.b.map((b) => ({ ...b, vx: 0, vy: 0, w: 0 })) });
export const moved = (A, B, id = 0) => { const a = A.b.find((b) => b.id === id), b = B.b.find((x) => x.id === id); return a && b ? hyp(a.x - b.x, a.y - b.y) + Math.abs(a.a - b.a) * 2 : 9; };
// Runs an untouched copy: how far does anything creep? A heap may only wait for the next pull when this is next to nothing.
export function creep(R, H, sec = 3) { const F = film(R, rest(H), { sec, look: 1 }), a = F.f[0], b = F.f[F.n - 1]; let m = 0; for (let i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i] - b[i])); return m; }
// What moves within `sec` when this thing is not there? The stopper's lights. -> { ids: [...], drop: how far the giant sinks }
export function without(R, H, id, sec = 2) { const F = film(R, rest(H), { without: id, sec, look: 1 }), a = F.f[0], ids = []; let drop = 0; F.ids.forEach((k, i) => { let d = 0; for (let n = 10; n < F.n; n += 10) { const f = F.f[n]; d = Math.max(d, hyp(f[i * 3] - a[i * 3], f[i * 3 + 1] - a[i * 3 + 1]) + Math.abs(f[i * 3 + 2] - a[i * 3 + 2]) * .8); } if (d > .12) ids.push(k); if (!k) drop = d; }); return { ids, drop: q(drop, 100), wake: F.wake > 0 }; }
