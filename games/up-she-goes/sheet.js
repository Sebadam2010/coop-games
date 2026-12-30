// The sheet: real physics for two men who hold a cloth between them and throw things with it. No three.js, no DOM: runs the same in node and in the browser.
// Metres, seconds, x right, y up, masses as in items.js (toaster 1 ... whale 13, moon 16). One vertical plane.
//
// THE PHYSICS                                                    (offline, tests, bots)
//   const s = new Sheet({ length, assist, gravity, seed, x, y })  length: cloth between the hands; assist 0..1; x, y: middle of the hands at the start
//   s.setHand(i, x, y, t)       where player i's mouse is, in metres. The hand is there within 1/60 s. t is not needed here (Duo stamps the inputs itself)
//   s.add({ id, r, mass, shape, len, bounce, roll, x, y, vx, vy, w, tag })   id: any whole number > 0. shape 'ball' or 'capsule' (len = half length of its core). bounce: off roofs and grass, 0..1. roll: 1 rolls on like a ball, 0 stops soon on roofs and grass (.2). Use every id once only. As many things as you like
//   s.remove(id)  s.get(id)  s.place(x, y, wide) hands and cloth at once somewhere else     s.push(id, dvx, dvy) a kick (an animal, a gust)     s.set({ length, assist, gravity }) may change while playing
//   s.step(dt)                  runs whole ticks of 1/120 s and keeps the rest. s.tick() runs exactly one
//   s.hands[i]                  { x, y, vx, vy, tx, ty, pull }   x,y real place; tx,ty the mouse; pull = force on it as a part of what it can hold (1 = at its limit)
//   s.nodes                     { n, x: Float64Array, y: Float64Array }  node 0 is hand 0, node n-1 is hand 1. DRAW THESE: they are the physics
//   s.things[]                  { id, x, y, vx, vy, a (angle), w (spin), r, m, on (1 = in the sheet now), air (seconds since it left), load (what the sheet pushes, in its own weights: 1 at rest, 5 a hard catch), tag }
//   s.events                    filled by step, you empty it (s.events.length = 0):
//       { e:'touch', id, x, y, v, u }           landed in the sheet at speed v; u 0..1 where along it, from hand 0 to hand 1
//       { e:'leave', id, x, y, vx, vy, high }   left the sheet; high = the height its middle will reach
//       { e:'ground', id, x, y, v, on, sheet }  hit a solid at speed v; on = the solid's name; sheet = 1: it lies in the cloth
//       { e:'hit', id, b, x, y, v, power }      hit another thing b; power = speed times the smaller weight
//       Damage from real speed: use v (m/s, straight into the surface) times the thing's mass.
//   Solids                      s.ground(y, name) an endless floor;  s.box(x0, x1, y0, y1, name);  s.slope(x0, y0, x1, y1, name) solid under that line;  s.poly([[x, y], ...], name) any convex shape, anticlockwise
//                               last argument, options: { mu: grip, bounce: factor, cloth: 0 = the cloth passes through it }. s.solids is a plain list (JSON): s.solids = [...] replaces it
//                               A ring, a cart, a pool: posts and walls are solids; "it is in" is your rule, from things[] between two ticks
//   s.path(id, { max, sheet })  THE DOTTED LINE. { p: [[x, y], ...] every 1/20 s, hit, x, y, t, vx, vy }  hit = 'sheet', the name of the solid, or ''. null while it lies in the sheet
//       It is the flight itself, computed ahead with the same sum, so it is exact, IF: nobody touches the thing before (no other thing, no push, no change of gravity), and
//       for hit 'sheet' only: the sheet stays where it is now (sheet: 0 leaves the sheet out and shows where it would land without you). It ends at the first contact; it does not show the bounce after it.
//       With two PCs the line can still move in the first ~.15 s of a throw, until the other hand's last movement has arrived. After that it stands still.
//   s.pack() / s.unpack(o)      everything, JSON safe, exact, about 3 kB. s.hash() a number: equal state, equal number
//
// Good to know: with 10 m of cloth the hands stand 8 m apart; a whale or a moon wants set({ length: 12 }) or more. The throw comes from the hands alone: nothing is judged.
// Where the physics is bent on purpose, each with its own constant: CLOTH_LEAN and TILT_FREE (tilt sends things to the low side), CLOTH_DRAG (no long swinging), HELP_MIDDLE and HELP_TOGETHER (times assist).
//
// TWO PCs: class Duo. Both PCs run the same physics on the same clock; each sends only where its hand was at each tick. Host = player 0.
//   const d = new Duo({ me, sheet: s, send: (msg, sure) => sure ? net.send('sh', msg) : net.fast('shf', msg) });   s = a Sheet with the solids and things of the start, the same on both
//   net.on('sh', (m) => d.receive(m)); net.on('shf', (m) => d.receive(m));   net.on('@open', () => d.hello())      also after a refresh: the one who comes back gets the state from the other
//   d.setHand(x, y)             my mouse                d.update(dt)   once per frame (or in ticker()): runs, sends, corrects
//   d.view                      { hands, nodes, things } same shape as above, smooth: DRAW THIS                  d.path(id) the dotted line
//   d.events                    as s.events, at once, for sound and sparks; empty it. In the first ~.15 s after a throw a height in it can still be wrong, and now and then one is not confirmed later (a guess about the other hand was wrong)
//   d.sure                      the same events once both hands are known, about one delay later, the SAME on both PCs, each with its .tick: use these for points, damage and lives. Empty it
//   d.known                     a Sheet at the last tick that is certain. Rules on the host should look at this one, never at d.sheet
//   Host only, happens at the same tick on both PCs: d.add(thing) d.remove(id) d.push(id, dvx, dvy) d.set({ length, assist, gravity }) d.solids(list) d.place(x, y, wide)
//   d.waiting                   true while the other PC is silent: the physics stands still. d.delay = one way, seconds
//   d.pack() / d.unpack(o)      for a saved run
//
// How it works: 33 nodes, XPBD, 1/120 s in SUB small substeps. A hand has no weight of its own: it goes to the mouse, and only the pull of the cloth can hold it back,
// when that pull is more than the arm's strength. So an empty sheet follows at once and a whale does not. All sums are + - * / and square roots: two PCs get the same bits.

export const TICK = 1 / 120, SUB = 10, SEG = 32;
export const LENGTH = 10;          // m of cloth between the hands
export const HAND_SPEED = 100;     // m/s, the fastest a hand can go (about 3500 px/s at the usual zoom; a faster mouse is caught up with in the next frames)
export const HAND_LAG = 2;         // ticks: a new mouse place is reached in 1/60 s, at an even speed
export const HAND_FORCE = 170;     // what one arm can pull when it stands still (the weight of a whale is 13 * 13 = 169)
export const HAND_FAST = 40;       // m/s, the speed of the load at which an arm has no strength left: light things cannot be thrown without end
export const HAND_BRAKE = 2;       // an arm that gives way is this much stronger than one that pulls
export const HAND_FREE = 500;      // the same limit while nothing lies in the sheet
export const ARM = 350;            // N/m, how much a pull bends the arms: pull / ARM = metres the hand stays behind the mouse
export const CLOTH_MASS = .5, CLOTH_STIFF = 25000, CLOTH_SMOOTH = .08, CLOTH_GRIP = .4, CLOTH_AIR = .5;
export const CLOTH_LOSS = .5;      // 1/s, how fast the sheet eats the speed of what lies in it, up and down
export const CLOTH_DRAG = 3;       // 1/s, the same from side to side: things settle in the sheet and do not swing back and forth
export const CLOTH_LEAN = .7;      // a tilted sheet pushes partly square to the line between the hands, not only straight up: tilt sends things to the low side
export const TILT_FREE = .85;     // while it is thrown (pushed with more than its weight, or on the way up), the sheet pushes it this much less back towards the high hand. At rest it lies as real cloth would have it
export const CLOTH_MAX = 1000;     // N, the most the sheet can ever push one thing (a hard catch of a piano is about 500): a safety net against a cloth that got into a bad place
export const MAX_SPEED = 48;       // m/s, no thing is ever faster
export const HELP_MIDDLE = 2;      // m/s2 of pull to the middle of the sheet at assist 1
export const HELP_TOGETHER = .15;  // s: two hands that go up less than this apart (online: plus one delay, for a shared 'now' on the phone) are meant as one throw; at assist 1 up to 80 % of the sideways error goes
export const GRAVITY = 13;
const REACH = HAND_SPEED * TICK / SUB * 1.3; // no node goes further in a substep, so nothing is ever jumped over
const H = TICK / SUB, H2 = H * H, N = SEG + 1, W1 = SEG / CLOTH_MASS, AT = 1 / CLOTH_STIFF / H2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), hyp = (x, y) => Math.sqrt(x * x + y * y);
const HF = ['x', 'y', 'vx', 'vy', 'tx', 'ty', 'px', 'py', 'fx', 'fy', 'left', 'T', 'sx', 'sy', 'pull', 'nx', 'ny', 'up', 'ut'], OF = ['id', 'x', 'y', 'vx', 'vy', 'a', 'w', 'c', 's', 'on', 'air', 'gap', 'load', 'gt', 'tu'], HL = HF.length, OL = OF.length;
const ES = new WeakMap(), edges = (s) => { let e = ES.get(s); if (e) return e; const P = s.p, n = P.length; e = { x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9, e: [] }; for (let i = 0; i < n; i++) { const [ax, ay] = P[i], [bx, by] = P[(i + 1) % n], l = hyp(bx - ax, by - ay) || 1; e.e.push([ax, ay, (by - ay) / l, (ax - bx) / l, (bx - ax) / l, (by - ay) / l, l]); e.x0 = Math.min(e.x0, ax); e.x1 = Math.max(e.x1, ax); e.y0 = Math.min(e.y0, ay); e.y1 = Math.max(e.y1, ay); } ES.set(s, e); return e; };
const Q = { d: 0, nx: 0, ny: 0, up: 0, ut: 9 }; // answer of far(): distance from a point to a solid (minus = inside) and the way out
function far(s, x, y, lim) {
  if (s.k === 'ground') { Q.d = y - s.y; Q.nx = 0; Q.ny = 1; return Q.d < lim; }
  const E = edges(s); if (x < E.x0 - lim || x > E.x1 + lim || y < E.y0 - lim || y > E.y1 + lim) return false;
  let best = -1e9, k = null; for (const e of E.e) { const d = (x - e[0]) * e[2] + (y - e[1]) * e[3]; if (d > best) { best = d; k = e; } } if (best > lim) return false;
  Q.d = best; Q.nx = k[2]; Q.ny = k[3]; if (best > 0) { const t = (x - k[0]) * k[4] + (y - k[1]) * k[5]; if (t < 0 || t > k[6]) { const px = k[0] + (t < 0 ? 0 : k[4] * k[6]), py = k[1] + (t < 0 ? 0 : k[5] * k[6]), dx = x - px, dy = y - py, d = hyp(dx, dy); if (d > lim) return false; if (d > 1e-9) { Q.d = d; Q.nx = dx / d; Q.ny = dy / d; } } } return true;
}

export class Sheet {
  constructor({ length = LENGTH, assist = .5, gravity = GRAVITY, seed = 1, x = 0, y = 4 } = {}) {
    Object.assign(this, { length, assist, gravity, seed, n: 0, acc: 0, late: 0, things: [], events: [], solids: [] });
    const h = Math.min(4, length * .4); this.hands = [-h, h].map((k) => ({ x: x + k, y, vx: 0, vy: 0, tx: x + k, ty: y, px: x + k, py: y, fx: x + k, fy: y, left: 0, T: 0, sx: 0, sy: 0, pull: 0, nx: 0, ny: 0, up: 0, ut: 9 }));
    const A = () => new Float64Array(N); this.nodes = { n: N, x: A(), y: A(), vx: A(), vy: A() }; this.ox = A(); this.oy = A(); this.hang();
  }
  // the cloth put down as a curve that has the right length already
  hang() { const [a, b] = this.hands, { x: X, y: Y, vx, vy } = this.nodes, W = Math.max(.5, hyp(b.x - a.x, b.y - a.y)), sag = Math.sqrt(Math.max(.0004, (this.length - W) * W * .375)); for (let i = 0; i < N; i++) { const u = i / SEG; X[i] = a.x + (b.x - a.x) * u; Y[i] = a.y + (b.y - a.y) * u - 4 * sag * u * (1 - u); vx[i] = vy[i] = 0; } }
  setHand(i, x, y) { const h = this.hands[i]; if (x === x && y === y && Math.abs(x) < 1e5 && Math.abs(y) < 1e5) { h.tx = x; h.ty = y; } }
  // hands and cloth at once at another place (start of a job)
  place(x, y, wide = 8) { this.hands.forEach((h, i) => { const X = x + (i ? .5 : -.5) * wide; Object.assign(h, { x: X, y, vx: 0, vy: 0, tx: X, ty: y, px: X, py: y, fx: X, fy: y, left: 0, T: 0, sx: 0, sy: 0, pull: 0, nx: 0, ny: 0, up: 0, ut: 9 }); }); this.hang(); }
  add(o) { const m = o.mass || 1, r = o.r || .8, len = o.shape === 'capsule' ? o.len || r : 0, a = o.a || 0, t = { id: o.id, x: o.x || 0, y: o.y || 0, vx: o.vx || 0, vy: o.vy || 0, a, w: o.w || 0, c: len ? Math.fround(Math.cos(a)) : 1, s: len ? Math.fround(Math.sin(a)) : 0, on: 0, air: 0, gap: 9, load: 0, gt: 9, tu: .5, r, m, len, iw: 1 / m, ii: 1 / (m * (r * r * .5 + len * len / 3)), shape: o.shape || 'ball', bounce: o.bounce ?? .25, roll: o.roll ?? .2, tag: o.tag ?? 0, ox: 0, oy: 0, oa: 0, lam: 0, hitv: 0 }; this.things.push(t); return t; }
  get(id) { return this.things.find((o) => o.id === id); }
  remove(id) { this.things = this.things.filter((o) => o.id !== id); }
  push(id, x, y) { const o = this.get(id); if (o) { o.vx += x; o.vy += y; } }
  set(o) { for (const k of ['length', 'assist', 'gravity', 'late']) if (o[k] !== undefined) this[k] = o[k]; }
  ground(y = 0, name = 'ground', o) { this.solids.push({ k: 'ground', y, name, ...o }); }
  poly(p, name = 'solid', o) { this.solids.push({ k: 'poly', p, name, ...o }); }
  box(a, b, c, d, name, o) { this.poly([[a, c], [b, c], [b, d], [a, d]], name, o); }
  slope(a, b, c, d, name, o) { const l = Math.min(b, d) - 3; this.poly([[a, l], [c, l], [c, d], [a, b]], name, o); }
  clearSolids() { this.solids = []; }
  step(dt) { this.acc += Math.min(dt, .25); let k = 0; while (this.acc >= TICK - 1e-9) { this.acc -= TICK; this.tick(); k++; } return k; }

  tick() {
    this.n++; const O = this.things;
    for (const h of this.hands) { if (h.tx !== h.px || h.ty !== h.py) { h.px = h.tx; h.py = h.ty; h.left = HAND_LAG; } let dx = h.px - h.fx, dy = h.py - h.fy; const n = Math.max(1, h.left); dx /= n; dy /= n; const d = hyp(dx, dy), m = HAND_SPEED * TICK; if (d > m) { dx *= m / d; dy *= m / d; } h.dx = dx / SUB; h.dy = dy / SUB; if (h.left > 0) h.left--; const up = dy / TICK; h.ut += TICK; if (up > 5 && (up > h.up || h.ut > .4)) { h.up = up; h.ut = 0; } else if (h.ut > .4) h.up = 0; h.x0 = h.x; h.y0 = h.y; }
    // how fast the load goes up already: an arm gets weaker with it
    let on = 0, sp = 0; for (const o of O) if (o.on) { on = 1; sp = Math.max(sp, hyp(o.vx, o.vy)); } this.lim = on ? HAND_FORCE * Math.max(.06, 1 - sp / HAND_FAST) : HAND_FREE; this.loaded = on;
    for (const o of O) { o.lam = 0; o.hitv = 0; o.best = 1e9; }
    { const [p, q] = this.hands, d = Math.abs(p.ut - q.ut), w = HELP_TOGETHER + this.late, t = Math.min(p.ut, q.ut); if (p.up && q.up && d > 1e-6 && d < w && Math.abs(t - TICK * 3) < 1e-6) { const c = 1 - .8 * this.assist * Math.min(1, 1.5 * (1 - d / w)); for (const o of O) if (o.vy > 3 && (o.on || o.air < w)) o.vx *= c; } }
    // the solids and things that are near enough to matter during this tick
    const { x: X, y: Y } = this.nodes; let x0 = 1e9, x1 = -1e9, y0 = 1e9; for (let i = 0; i < N; i++) { if (X[i] < x0) x0 = X[i]; if (X[i] > x1) x1 = X[i]; if (Y[i] < y0) y0 = Y[i]; } this.cs = this.solids.filter((s) => s.cloth !== 0 && (s.k === 'ground' ? y0 < s.y + 1.2 : edges(s).x0 < x1 + 1.2 && edges(s).x1 > x0 - 1.2 && edges(s).y1 > y0 - 1.2)); this.hv = [];
    for (let k = 0; k < SUB; k++) this.sub(k);
    for (const h of this.hands) { h.vx = (h.x - h.x0) / TICK; h.vy = (h.y - h.y0) / TICK; h.pull = h.T / (on ? HAND_FORCE : HAND_FREE); }
    for (const o of O) this.after(o);
  }

  sub(k) {
    const { x: X, y: Y, vx: VX, vy: VY } = this.nodes, { ox, oy, hands: [A, B], things: O } = this, g = this.gravity * H, rest = this.length / SEG, air = 1 - CLOTH_AIR * H;
    for (const h of this.hands) { // where the hand goes if nothing holds it
      h.fx += h.dx; h.fy += h.dy; const q = H / .03; const T = this.loaded ? h.T / ARM : 0; h.sx += (h.nx * T - h.sx) * q; h.sy += (h.ny * T - h.sy) * q; const l = hyp(h.sx, h.sy); if (l > 1.4) { h.sx *= 1.4 / l; h.sy *= 1.4 / l; }
      const dx = h.fx + h.sx - h.x, dy = h.fy + h.sy - h.y, d = hyp(dx, dy), m = HAND_SPEED * H; h.lx = h.x; h.ly = h.y; if (d > m) { h.x += dx * m / d; h.y += dy * m / d; } else { h.x += dx; h.y += dy; } }
    ox[0] = X[0]; oy[0] = Y[0]; ox[SEG] = X[SEG]; oy[SEG] = Y[SEG]; X[0] = A.x; Y[0] = A.y; X[SEG] = B.x; Y[SEG] = B.y;
    for (let i = 1; i < SEG; i++) { VY[i] = (VY[i] - g) * air; VX[i] *= air; ox[i] = X[i]; oy[i] = Y[i]; X[i] += VX[i] * H; Y[i] += VY[i] * H; }
    for (const o of O) { o.ox = o.x; o.oy = o.y; o.oa = o.a; o.vy -= g; o.x += o.vx * H; o.y += o.vy * H; const da = o.w * H; o.a += da; if (o.len) this.turn(o, da); o.nc = 0; }
    // from both ends to the middle, or back: no side of the sheet is better than the other
    const M = SEG / 2; if (k & 1) for (let i = M - 1; i >= 0; i--) { this.link(i, i, i + 1, rest); this.link(SEG - 1 - i, SEG - i, SEG - 1 - i, rest); } else for (let i = 0; i < M; i++) { this.link(i, i, i + 1, rest); this.link(SEG - 1 - i, SEG - i, SEG - 1 - i, rest); }
    for (let i = 1; i < SEG; i++) { const dx = X[i + 1] - X[i - 1], dy = Y[i + 1] - Y[i - 1], d2 = dx * dx + dy * dy, w = 1.5 * rest; if (d2 < w * w && d2 > 1e-8) { const d = Math.sqrt(d2), c = (w - d) * .1 / d; if (i > 1) { X[i - 1] -= dx * c; Y[i - 1] -= dy * c; } if (i < SEG - 1) { X[i + 1] += dx * c; Y[i + 1] += dy * c; } } }
    for (let i = 0; i <= SEG; i++) { const dx = X[i] - ox[i], dy = Y[i] - oy[i], d2 = dx * dx + dy * dy; if (d2 > REACH * REACH) { const c = REACH / Math.sqrt(d2); X[i] = ox[i] + dx * c; Y[i] = oy[i] + dy * c; } } A.x = X[0]; A.y = Y[0]; B.x = X[SEG]; B.y = Y[SEG];
    if (this.cs.length) for (let i = 1; i < SEG; i++) for (const s of this.cs) if (far(s, X[i], Y[i], .05)) { const p = Math.min(.05 - Q.d, .06); X[i] += Q.nx * p; Y[i] += Q.ny * p; const t = -Q.ny * (X[i] - ox[i]) + Q.nx * (Y[i] - oy[i]), c = t * .3; X[i] += Q.ny * c; Y[i] -= Q.nx * c; }
    for (let i = 0; i < O.length; i++) for (let j = i + 1; j < O.length; j++) this.pair(O[i], O[j]);
    for (const o of O) { this.cloth(o, rest); this.walls(o); }
    // speeds from the places
    for (let i = 1; i < SEG; i++) { VX[i] = (X[i] - ox[i]) / H; VY[i] = (Y[i] - oy[i]) / H; } VX[0] = (X[0] - ox[0]) / H; VY[0] = (Y[0] - oy[0]) / H; VX[SEG] = (X[SEG] - ox[SEG]) / H; VY[SEG] = (Y[SEG] - oy[SEG]) / H;
    { let px = VX[0], py = VY[0]; for (let i = 1; i < SEG; i++) { const x = VX[i], y = VY[i]; VX[i] += (px + VX[i + 1] - 2 * x) * CLOTH_SMOOTH; VY[i] += (py + VY[i + 1] - 2 * y) * CLOTH_SMOOTH; px = x; py = y; } }
    const hx = (VX[0] + VX[SEG]) / 2, hy = (VY[0] + VY[SEG]) / 2, mx = (X[0] + X[SEG]) / 2, lean = clamp((A.fy - B.fy) / Math.max(4, Math.abs(B.fx - A.fx)), -.8, .8) * (B.fx >= A.fx ? 1 : -1) * CLOTH_LEAN; // from the two mice, not from hands that a whale has pulled down
    for (const o of O) {
      const vx = o.vx, vy = o.vy, w0 = o.w; o.vx = (o.x - o.ox) / H; o.vy = (o.y - o.oy) / H; o.w = (o.a - o.oa) / H;
      if (o.lamN > 0) { const G = this.gravity || 13, ld = o.lamN * o.iw / H2 / G, c = CLOTH_LOSS * Math.min(1, ld) * H, cx = CLOTH_DRAG * Math.min(1, ld) * H; o.lam += ld / SUB; o.vx -= (o.vx - clamp(hx, -12, 12)) * cx; o.vy -= (o.vy - clamp(hy, -12, 12)) * c; o.w *= 1 - 1.5 * H; o.vx += clamp(mx - o.x, -1, 1) * HELP_MIDDLE * this.assist * Math.min(1, ld) * H; o.vx += lean * Math.min(ld, 12) * G * H; if (lean * o.lx < 0) o.vx -= o.lx * o.iw / H * TILT_FREE * Math.min(1, Math.abs(lean) * 12) * clamp(Math.max((o.load - 1.2) / .8, (o.vy - 1) / 2), 0, 1); }
      for (let i = 0; i < o.nc; i++) { const c = o.cs[i], pre = (vx - w0 * c.ry) * c.nx + (vy + w0 * c.rx) * c.ny, now = (o.vx - o.w * c.ry) * c.nx + (o.vy + o.w * c.rx) * c.ny, e = o.bounce * (c.b ?? 1), want = pre < -.7 ? -e * pre : 0, rn = c.rx * c.ny - c.ry * c.nx, wn = o.iw + rn * rn * o.ii; let j = (want - now) / wn; if (now < want || now > want + .001) { o.vx += j * o.iw * c.nx; o.vy += j * o.iw * c.ny; o.w += j * rn * o.ii; } j = Math.max(0, j) + c.l / H; const tx = -c.ny, ty = c.nx, rt = c.rx * ty - c.ry * tx, vt = (o.vx - o.w * c.ry) * tx + (o.vy + o.w * c.rx) * ty, f = clamp(-vt / (o.iw + rt * rt * o.ii), -c.mu * j, c.mu * j); o.vx += f * o.iw * tx; o.vy += f * o.iw * ty; o.w = (o.w + f * rt * o.ii) * (1 - (.6 + 9 * (1 - o.roll)) * H); if (-pre > o.hitv) { o.hitv = -pre; o.hiton = c.name; } o.gt = 0; }
      const v = hyp(o.vx, o.vy); if (v > MAX_SPEED) { o.vx *= MAX_SPEED / v; o.vy *= MAX_SPEED / v; } o.w = clamp(o.w, -25, 25);
    }
  }
  turn(o, da) { const c = o.c - o.s * da, s = o.s + o.c * da, l = hyp(c, s); o.c = c / l; o.s = s / l; }

  // one piece of cloth between node a and node b; a may be a hand
  link(i, a, b, rest) {
    const { x: X, y: Y } = this.nodes, dx = X[b] - X[a], dy = Y[b] - Y[a], d = hyp(dx, dy); if (d < 1e-9) return; const nx = dx / d, ny = dy / d, C = d - rest;
    if (a !== 0 && a !== SEG) { const l = (C > 0 ? C : C * .12) / (2 * W1 + AT) * W1; X[a] += nx * l; Y[a] += ny * l; X[b] -= nx * l; Y[b] -= ny * l; return; }
    const h = this.hands[a ? 1 : 0]; let T = 0; if (C > 0) {
      T = C / (W1 + AT) / H2; const out = -(h.vx * nx + h.vy * ny), F = this.lim * (out < 0 && this.loaded ? 1 + Math.min(1, -out / 4) * (HAND_BRAKE - 1) : 1);
      if (T > F) { T = F; const c = F * H2; X[b] -= nx * c * W1; Y[b] -= ny * c * W1; const l = rest + c * AT; h.x = X[b] - nx * l; h.y = Y[b] - ny * l; X[a] = h.x; Y[a] = h.y; } else { const c = T * H2 * W1; X[b] -= nx * c; Y[b] -= ny * c; } }
    h.use = T; const q = H / .012; h.T += (T - h.T) * q; h.nx = nx; h.ny = ny;
  }

  // a thing against the cloth: every piece is pushed straight out, away from the middle of the thing. Nothing moves more than REACH (.1 m) in a substep and this comes last, so no piece ever gets near the middle, let alone past it
  cloth(o, rest) {
    const { x: X, y: Y } = this.nodes, { ox, oy } = this, r = o.r, R = r + o.len + rest * 2; let sum = 0; o.lx = 0; const grip = CLOTH_GRIP;
    for (let i = 0; i < SEG; i++) {
      const ax = X[i], ay = Y[i], bx = X[i + 1], by = Y[i + 1]; if (Math.abs(ax - o.x) > R || Math.abs(ay - o.y) > R) continue;
      let cx = o.x, cy = o.y; const ex = bx - ax, ey = by - ay, l2 = ex * ex + ey * ey || 1e-9; if (o.len) { const s = closest(o, ax, ay, ex, ey, l2); cx += o.c * s; cy += o.s * s; }
      const t = clamp(((cx - ax) * ex + (cy - ay) * ey) / l2, 0, 1), px = ax + ex * t, py = ay + ey * t; let dx = cx - px, dy = cy - py, d = hyp(dx, dy);
      if (d < o.best) { o.best = d; o.bu = (i + t) / SEG; } if (d >= r) continue;
      let pen = r - d, nx, ny; if (d > 1e-6) { nx = dx / d; ny = dy / d; } else { const l = Math.sqrt(l2); nx = -ey / l; ny = ex / l; }
      pen = Math.min(pen, .3); const wa = i === 0 ? 0 : W1 * (1 - t), wb = i === SEG - 1 ? 0 : W1 * t, rx = cx - o.x - nx * r, ry = cy - o.y - ny * r, rn = rx * ny - ry * nx, wc = wa * (1 - t) + wb * t; let l = pen / (o.iw + rn * rn * o.ii + wc); 
      if (i === 0 || i === SEG - 1) { // it lies on the hand itself: the arm carries it with what strength it has left, or gives way
        const h = this.hands[i ? 1 : 0], s = i ? t : 1 - t, k = i ? SEG : 0, F = Math.max(0, HAND_FORCE - h.use) * H2; if (l * s > F) { const m = F / Math.max(s, 1e-3), miss = pen * (1 - m / l); l = m; const q = Math.min(miss * s, REACH); h.x -= nx * q; h.y -= ny * q; X[k] = h.x; Y[k] = h.y; } h.use += l * s / H2; h.T += l * s / H2 * H / .012; }
      const lo = Math.max(0, Math.min(l, CLOTH_MAX * H2 - sum)); if (lo < l && wc > W1 * .2) l = (pen - lo * (o.iw + rn * rn * o.ii)) / wc; o.x += nx * lo * o.iw; o.y += ny * lo * o.iw; if (rn) { const da = rn * lo * o.ii; o.a += da; if (o.len) this.turn(o, da); } X[i] -= nx * l * wa; Y[i] -= ny * l * wa; X[i + 1] -= nx * l * wb; Y[i + 1] -= ny * l * wb; sum += lo; o.lx += nx * lo;
      const tx = -ny, ty = nx, rt = rx * ty - ry * tx, ux = (o.x - o.ox) - (o.a - o.oa) * ry - (X[i] - ox[i]) * (1 - t) - (X[i + 1] - ox[i + 1]) * t, uy = (o.y - o.oy) + (o.a - o.oa) * rx - (Y[i] - oy[i]) * (1 - t) - (Y[i + 1] - oy[i + 1]) * t, f = clamp(-(ux * tx + uy * ty) / (o.iw + rt * rt * o.ii + wc), -grip * lo, grip * lo);
      if (o.fresh === undefined) o.fresh = -(ux * nx + uy * ny) / H; o.lx += tx * f; o.x += tx * f * o.iw; o.y += ty * f * o.iw; { const da = rt * f * o.ii; o.a += da; if (o.len) this.turn(o, da); } X[i] -= tx * f * wa; Y[i] -= ty * f * wa; X[i + 1] -= tx * f * wb; Y[i + 1] -= ty * f * wb;
    }
    o.lamN = sum;
  }
  walls(o) {
    const k = o.len ? 2 : 1; o.cs ??= []; for (const s of this.solids) for (let i = 0; i < k; i++) { const u = i ? -o.len : o.len, cx = o.x + o.c * u, cy = o.y + o.s * u; if (!far(s, cx, cy, o.r)) continue; this.wall(o, s, cx - o.x - Q.nx * o.r, cy - o.y - Q.ny * o.r, Q.nx, Q.ny, o.r - Q.d); }
    if (o.len) for (const s of this.solids) if (s.k !== 'ground') { const E = edges(s); if (o.x + o.len + o.r < E.x0 || o.x - o.len - o.r > E.x1 || o.y - o.len - o.r > E.y1 || o.y + o.len + o.r < E.y0) continue; for (const e of E.e) { const u = clamp((e[0] - o.x) * o.c + (e[1] - o.y) * o.s, -o.len, o.len), dx = o.x + o.c * u - e[0], dy = o.y + o.s * u - e[1], d = hyp(dx, dy); if (d < o.r && d > 1e-6 && Math.abs(u) < o.len) this.wall(o, s, e[0] - o.x, e[1] - o.y, dx / d, dy / d, o.r - d); } }
  }
  wall(o, s, rx, ry, nx, ny, pen) { const rn = rx * ny - ry * nx, l = Math.min(pen, .06) / (o.iw + rn * rn * o.ii); o.x += nx * l * o.iw; o.y += ny * l * o.iw; if (rn && o.len) { const da = rn * l * o.ii; o.a += da; this.turn(o, da); } if (o.nc < 8) { const c = o.cs[o.nc] ??= {}; c.rx = rx; c.ry = ry; c.nx = nx; c.ny = ny; c.l = l; c.mu = s.mu ?? .6; c.b = s.bounce ?? 1; c.name = s.name; o.nc++; } }
  pair(p, q) {
    const R = p.r + q.r, dx0 = p.x - q.x, dy0 = p.y - q.y, far0 = R + p.len + q.len; if (dx0 * dx0 + dy0 * dy0 > far0 * far0) return; let ax = p.x, ay = p.y, bx = q.x, by = q.y;
    if (p.len || q.len) { let u = 0; for (let k = 0; k < 3; k++) { if (p.len) { u = clamp((bx - p.x) * p.c + (by - p.y) * p.s, -p.len, p.len); ax = p.x + p.c * u; ay = p.y + p.s * u; } if (q.len) { u = clamp((ax - q.x) * q.c + (ay - q.y) * q.s, -q.len, q.len); bx = q.x + q.c * u; by = q.y + q.s * u; } } }
    let dx = ax - bx, dy = ay - by, d = hyp(dx, dy); if (d >= R) return; if (d < 1e-6) { dx = 0; dy = 1; d = 1; } const nx = dx / d, ny = dy / d, r1x = ax - p.x - nx * p.r, r1y = ay - p.y - ny * p.r, r2x = bx - q.x + nx * q.r, r2y = by - q.y + ny * q.r, n1 = r1x * ny - r1y * nx, n2 = r2x * ny - r2y * nx;
    const v = -((p.vx - q.vx) * nx + (p.vy - q.vy) * ny), wn = p.iw + q.iw + n1 * n1 * p.ii + n2 * n2 * q.ii, l = Math.max(0, Math.min(R - d, v * H * 1.3)) / wn; // bounce .3
    p.x += nx * l * p.iw; p.y += ny * l * p.iw; q.x -= nx * l * q.iw; q.y -= ny * l * q.iw; if (p.len) { const da = n1 * l * p.ii; p.a += da; this.turn(p, da); } if (q.len) { const da = -n2 * l * q.ii; q.a += da; this.turn(q, da); }
    { const m = Math.min(Math.max(0, R - d - l * wn), .006) / (p.iw + q.iw), a = m * p.iw, b = m * q.iw; p.x += nx * a; p.ox += nx * a; p.y += ny * a; p.oy += ny * a; q.x -= nx * b; q.ox -= nx * b; q.y -= ny * b; q.oy -= ny * b; } // what is left is taken apart without speed
    if (v > 1.2) { const e = this.hv.find((e) => e.id === p.id && e.b === q.id); if (!e) this.hv.push({ e: 'hit', id: p.id, b: q.id, x: ax - nx * p.r, y: ay - ny * p.r, v, power: v * Math.min(p.m, q.m) }); else if (v > e.v) { e.v = v; e.power = v * Math.min(p.m, q.m); } }
  }

  // once a tick: which side of the cloth, and what is worth telling
  after(o) {
    const E = this.events, g = this.gravity, was = o.on; if (o.best < 1e8) o.tu = o.bu;
    o.load += (o.lam - o.load) * .3; if (o.load < 1e-6) o.load = 0; const touch = o.lam > 0; if (touch) o.gap = 0; else o.gap++;
    if (touch && !was) { o.on = 1; if (o.air > .08) E.push({ e: 'touch', id: o.id, x: o.x, y: o.y, v: Math.max(0, o.fresh || 0), u: o.tu }); }
    else if (was && !touch && (o.gap > 5 || o.best > o.r + .06)) { o.on = 0; o.air = 0; E.push({ e: 'leave', id: o.id, x: o.x, y: o.y, vx: o.vx, vy: o.vy, high: o.y + (o.vy > 0 && g > 0 ? o.vy * o.vy / 2 / g : 0) }); }
    if (!o.on) o.air += TICK; o.fresh = undefined;
    if (o.hitv > .9) E.push({ e: 'ground', id: o.id, x: o.x, y: o.y, v: o.hitv, on: o.hiton, sheet: o.on }); o.gt++;
    if (this.hv.length && o === this.things[this.things.length - 1]) E.push(...this.hv);
    if (!(Math.abs(o.x) < 1e6 && Math.abs(o.y) < 1e6)) { Object.assign(o, { x: 0, y: 20, vx: 0, vy: 0, w: 0, a: 0, c: 1, s: 0 }); this.broken = (this.broken || 0) + 1; }
  }

  path(id, { max = 6, sheet = 1 } = {}) {
    const o = this.get(id); if (!o || o.on) return null; const g = this.gravity * H, p = [[o.x, o.y]], { x: X, y: Y } = this.nodes; let x = o.x, y = o.y, vx = o.vx, vy = o.vy, hit = '', t = 0, first = true;
    for (let n = 1; n <= max / TICK && !hit; n++) {
      for (let k = 0; k < SUB; k++) { vy -= g; const v = hyp(vx, vy); x += vx * H; y += vy * H; if (v > MAX_SPEED) { vx *= MAX_SPEED / v; vy *= MAX_SPEED / v; } } t += TICK;
      if (vy < 0 || !first) { for (const s of this.solids) if (far(s, x, y, o.r + o.len) && vx * Q.nx + vy * Q.ny < 0) hit = s.name; } else for (const s of this.solids) if (s.k !== 'ground' && far(s, x, y, o.r + o.len) && vx * Q.nx + vy * Q.ny < 0) hit = s.name;
      if (sheet && !hit && vy < 0) for (let i = 0; i < SEG; i++) { const ex = X[i + 1] - X[i], ey = Y[i + 1] - Y[i], u = clamp(((x - X[i]) * ex + (y - Y[i]) * ey) / (ex * ex + ey * ey || 1), 0, 1), dx = x - X[i] - ex * u, dy = y - Y[i] - ey * u; if (dx * dx + dy * dy < o.r * o.r) { hit = 'sheet'; break; } }
      first = false; if (n % 6 === 0 || hit) p.push([x, y]);
    }
    return { p, hit, x, y, t, vx, vy };
  }

  // the whole state as numbers
  save(b) { const O = this.things, n = 6 + 2 * HL + 4 * N + OL * O.length; if (!b || b.length !== n) b = new Float64Array(n); b[0] = this.n; b[1] = O.length; b[2] = this.length; b[3] = this.assist; b[4] = this.gravity; b[5] = this.late; let k = 6; for (const h of this.hands) for (let i = 0; i < HL; i++) b[k++] = h[HF[i]]; for (const a of ['x', 'y', 'vx', 'vy']) { b.set(this.nodes[a], k); k += N; } for (const o of O) for (let i = 0; i < OL; i++) b[k++] = o[OF[i]]; return b; }
  // def(id): what does not change of a thing (r, m ...)
  load(b, def) { this.n = b[0]; const m = b[1]; this.length = b[2]; this.assist = b[3]; this.gravity = b[4]; this.late = b[5]; let k = 6; for (const h of this.hands) { for (let i = 0; i < HL; i++) h[HF[i]] = b[k++]; } for (const a of ['x', 'y', 'vx', 'vy']) { this.nodes[a].set(b.subarray(k, k + N)); k += N; } const old = this.things, L = []; for (let j = 0; j < m; j++) { const id = b[k]; let o = old.find((q) => q.id === id); if (!o) o = { ...def(id) }; for (let i = 0; i < OL; i++) o[OF[i]] = b[k++]; L.push(o); } this.things = L; return this; }
  pack() { return { v: 1, b: Array.from(this.save()), d: this.things.map(({ id, r, m, len, shape, bounce, roll, tag }) => ({ id, r, mass: m, len, shape, bounce, roll, tag })), s: JSON.parse(JSON.stringify(this.solids)) }; }
  unpack(p) { const tmp = new Sheet(); const D = new Map(p.d.map((d) => [d.id, tmp.add(d)])); this.things = []; this.events.length = 0; this.solids = JSON.parse(JSON.stringify(p.s)); this.load(Float64Array.from(p.b), (id) => D.get(id)); this.acc = 0; return this; }
  hash() { const b = new Uint32Array(this.save().buffer); let h = 2166136261; for (let i = 0; i < b.length; i++) h = Math.imul(h ^ b[i], 16777619); return h >>> 0; }
}
// the place on the core of a capsule that is nearest to a piece of cloth
function closest(o, ax, ay, ex, ey, l2) { let s = 0, t = .5; for (let k = 0; k < 3; k++) { s = clamp((ax + ex * t - o.x) * o.c + (ay + ey * t - o.y) * o.s, -o.len, o.len); t = clamp(((o.x + o.c * s - ax) * ex + (o.y + o.s * s - ay) * ey) / l2, 0, 1); } return s; }

// ---------------------------------------------------------------- two PCs
// One clock (the host's ticks), both PCs always at "now". For each tick a PC knows its own hand at once and the other's one delay later; until then it guesses that hand on from its last speed.
// `known` runs only on true inputs, so it is bit for bit the same on both PCs. `sheet` = known + the last ticks with the guess, computed again whenever news comes.
// So nothing depends on who saw what when: two hands that went up at the same moment went up at the same tick, on both PCs. What a correction moves is drawn as a glide, not as a jump.
const AHEAD = 72, KEEP = .88, SOFT = .14, SOFT_CLOTH = .07, STEP = .22; // ticks to run without news; how a guessed speed fades per tick; seconds and metres per frame of the glide
export class Duo {
  constructor({ me = 0, sheet, send = () => {}, now = () => performance.now() }) {
    Object.assign(this, { me, sheet, send, now, events: [], sure: [], waiting: false, delay: 0, resyncs: 0, acc: 0, in: [new Map(), new Map()], R: 0, ack: 0, cmds: [], cn: 0, need: 0, news: false, samples: [], rt: [], seen: [], hashes: new Map(), off: new Map(), noff: null, hoff: [[0, 0], [0, 0]], alone: false, wantState: 0 });
    this.known = new Sheet().unpack(sheet.pack()); this.defs = new Map(); for (const o of sheet.things) this.def(o); const n = sheet.n; this.R = this.ack = n; this.mouse = sheet.hands.map((h) => [Math.round(h.tx * 1000), Math.round(h.ty * 1000)]); this.last = [...this.mouse]; this.started = false; this.view = { hands: [{}, {}], nodes: { n: N, x: new Float64Array(N), y: new Float64Array(N) }, things: [] }; this.draw(0);
  }
  def(o) { this.defs.set(o.id, { id: o.id, r: o.r, mass: o.m ?? o.mass, len: o.len, shape: o.shape, bounce: o.bounce, roll: o.roll, tag: o.tag }); }
  make(id) { const t = new Sheet(); return t.add(this.defs.get(id)); }
  setHand(x, y) { if (x === x && y === y && Math.abs(x) < 1e5 && Math.abs(y) < 1e5) this.mouse[this.me] = [Math.round(x * 1000), Math.round(y * 1000)]; }
  // the host's word
  cmd(o) { if (this.me !== 0) return; const c = { i: this.cn++, n: this.sheet.n + 1, o: JSON.parse(JSON.stringify(o)) }; this.cmds.push(c); if (o.add) this.def(o.add); this.send({ k: 'c', ...c }, true); }
  add(o) { this.cmd({ add: o }); } remove(id) { this.cmd({ del: id }); } push(id, x, y) { this.cmd({ push: [id, x, y] }); } set(o) { this.cmd({ set: o }); } solids(l) { this.cmd({ sol: l }); } place(x, y, wide) { this.cmd({ place: [x, y, wide] }); }
  run(s, n, a, b) { // one tick of a sheet, with the host's words of that tick
    for (const c of this.cmds) if (c.n === n) { const o = c.o; if (o.add) { s.remove(o.add.id); s.add(o.add); } if (o.del !== undefined) s.remove(o.del); if (o.push) s.push(...o.push); if (o.set) s.set(o.set); if (o.sol) s.solids = o.sol; if (o.place) s.place(...o.place); }
    s.setHand(0, a[0] / 1000, a[1] / 1000); s.setHand(1, b[0] / 1000, b[1] / 1000); s.tick();
  }
  input(k, n) { return this.in[k].get(n); }
  hello() { this.send({ k: 'h', n: this.started ? this.known.n : 0 }, true); }

  receive(m) {
    const t = this.now(), you = 1 - this.me;
    if (m.k === 'h') { const n = this.started ? this.known.n : 0; if (n > 0 && (m.n === 0 || m.bad || this.me === 0)) this.give(); return; }
    if (m.k === 's') return this.take(m);
    if (m.k === 'c') { if (m.i < this.cn) return; this.cn = m.i + 1; this.cmds.push(m); if (m.o.add) this.def(m.o.add); this.news = true; return; }
    if (m.k !== 'i' || m.g !== (this.gen || 0)) return;
    if (m.e) { const r = t - m.e - m.h; if (r >= 0) { this.rt.push(r); if (this.rt.length > 90) this.rt.shift(); this.delay = Math.min(...this.rt) / 2000; } } this.et = m.t; this.ea = t;
    if (this.me === 1) { if (m.w) this.samples = []; this.samples.push([t, m.p + this.delay / TICK - t / 1000 / TICK]); while (this.samples.length > 1 && t - this.samples[0][0] > 1500) this.samples.shift(); this.need = m.c; }
    this.ack = Math.max(this.ack, m.a); this.started = true;
    let x = m.f[0], y = m.f[1]; for (let i = 0, n = m.n; i <= m.d.length; i += 2, n++) { if (n === this.R + 1) { this.in[you].set(n, [x, y]); this.R = n; this.last[you] = [x, y]; this.news = true; } if (i < m.d.length) { x += m.d[i]; y += m.d[i + 1]; } }
    if (m.q) { const mine = this.hashes.get(m.q[0]); if (mine === undefined) { this.hq = m.q; } else if (mine !== m.q[1]) this.bad(); }
  }
  bad() { if (this.me !== 1 || this.now() - this.wantState < 2000) return; this.wantState = this.now(); this.resyncs++; this.send({ k: 'h', n: this.known.n, bad: 1 }, true); }
  give() { const c = this.known.n, tail = (k) => { const l = []; for (let n = c + 1; this.in[k].has(n); n++) l.push(this.in[k].get(n)); return l; }; const you = 1 - this.me, g = this.gen = (this.gen || 0) + 1; this.send({ k: 's', g, st: this.known.pack(), n: c, p: this.sheet.n, in: [tail(0), tail(1)], last: this.last, c: this.cmds.filter((q) => q.n > c), cn: this.cn, a: this.R }, true); this.R0 = this.R; this.samples = []; this.rt = []; void you; }
  take(m) {
    this.gen = m.g; this.known.unpack(m.st); for (const d of m.st.d) this.def({ ...d, m: d.mass }); this.sheet.unpack(m.st); this.cmds = m.c; for (const c of m.c) if (c.o.add) this.def(c.o.add); this.cn = m.cn; this.need = m.cn; this.in = [new Map(), new Map()]; const c = m.n, you = 1 - this.me; m.in.forEach((l, k) => l.forEach((v, i) => this.in[k].set(c + 1 + i, v))); this.last = m.last; this.R = c + m.in[you].length;
    // my own hand between what the other PC has and now: it stood still
    const mine = m.in[this.me].length; for (let n = c + mine + 1; n <= m.p; n++) this.in[this.me].set(n, m.last[this.me]); this.ack = c + mine; this.target = m.p; if (!this.moved) this.mouse[this.me] = [...m.last[this.me]]; this.samples = []; this.rt = []; this.hashes.clear(); this.seen = []; this.off.clear(); this.started = true; this.news = true; while (this.sheet.n < m.p) this.ahead(); this.acc = 0;
  }
  // one more tick of the sheet that is shown; the other hand true or guessed
  ahead() {
    const n = this.sheet.n + 1, me = this.me, you = 1 - me; let mine = this.in[me].get(n); if (!mine) { mine = this.mouse[me]; this.in[me].set(n, mine); this.last[me] = mine; }
    let his = this.in[you].get(n); if (!his) { if (this.gn !== n - 1 || this.gR !== this.R) { const a = this.last[you], b = this.in[you].get(this.R - 4) || a; let vx = (a[0] - b[0]) / 4, vy = (a[1] - b[1]) / 4; const v = hyp(vx, vy), m = 333; if (v > m) { vx *= m / v; vy *= m / v; } this.gx = a[0]; this.gy = a[1]; this.gvx = vx; this.gvy = vy; this.gR = this.R; for (let k = this.R + 1; k < n; k++) this.guess(); } this.guess(); this.gn = n; his = [this.gx, this.gy]; }
    const e0 = this.sheet.events.length; this.run(this.sheet, n, me ? his : mine, me ? mine : his); const E = this.sheet.events; for (let i = e0; i < E.length; i++) { const e = E[i], key = e.e + e.id + (e.b ?? e.on ?? ''); const s = this.seen.find((q) => q.key === key && Math.abs(q.n - n) < 22); if (s) { s.n = n; continue; } this.seen.push({ key, n }); this.events.push({ ...e, tick: n }); } E.length = 0;
  }
  guess() { this.gx += this.gvx; this.gy += this.gvy; this.gvx *= KEEP; this.gvy *= KEEP; }

  update(dt) {
    dt = Math.min(dt, .25); const t = this.now(); let go = dt / TICK;
    if (this.me === 1 && this.samples.length) { let best = -1e18; for (const s of this.samples) if (s[1] > best) best = s[1]; const err = t / 1000 / TICK + best - (this.sheet.n + this.acc / TICK) - go; if (Math.abs(err) > 40) go = Math.max(0, go + clamp(err, -go, 40)); else go += clamp(err * .06, -.25 * go, .25 * go); }
    this.acc += go * TICK; const lim = this.alone ? 1e9 : this.R + AHEAD, was = this.sheet.n;
    if (this.news) { // what is certain now
      this.news = false; let c = this.known.n, to = Math.min(this.R, this.sheet.n); if (this.me === 1 && this.cn < this.need) to = c;
      while (c < to && this.in[0].has(c + 1) && this.in[1].has(c + 1)) { c++; this.run(this.known, c, this.in[0].get(c), this.in[1].get(c)); for (const e of this.known.events) this.sure.push({ ...e, tick: c }); this.known.events.length = 0; if (c % 120 === 0) { const h = this.known.hash(); this.hashes.set(c, h); if (this.hashes.size > 6) this.hashes.delete(this.hashes.keys().next().value); if (this.me === 0) this.hq = [c, h]; else if (this.hq?.[0] === c && this.hq[1] !== h) this.bad(); } }
      // the shown sheet again from there
      const old = this.look(); this.buf = this.known.save(this.buf); this.sheet.solids = this.known.solids; this.sheet.load(this.buf, (id) => this.make(id)); this.gn = -1; while (this.sheet.n < was) this.ahead(); this.glide(old);
      for (const k of [0, 1]) for (const n of this.in[k].keys()) { if (n < c - 8 && (k !== this.me || n <= this.ack)) this.in[k].delete(n); else break; } while (this.cmds.length && this.cmds[0].n <= c) this.cmds.shift(); while (this.seen.length && this.seen[0].n < c - 60) this.seen.shift();
    }
    let k = 0; while (this.acc >= TICK - 1e-9) { if (this.sheet.n >= lim) { this.acc = 0; break; } this.acc -= TICK; this.ahead(); if (++k > 60) { this.acc = 0; break; } }
    this.waiting = !this.alone && this.sheet.n >= lim; if (this.me === 0 && this.sheet.n % 600 < k && Math.abs(this.delay - this.sheet.late) > .025 && this.sheet.n > 60) this.set({ late: Math.min(.2, Math.round(this.delay * 1000) / 1000) });
    this.draw(dt); this.tell(t); return k;
  }
  tell(t) { if (this.alone || this.sheet.n <= this.known.n && !this.started && this.sheet.n === 0) return; const mine = this.in[this.me], n0 = this.ack + 1, f = mine.get(n0); const m = { k: 'i', g: this.gen || 0, p: this.sheet.n, a: this.R, c: this.cn, t: Math.round(t), e: this.et || 0, h: this.et ? Math.round(t - this.ea) : 0, n: n0, f: f || [0, 0], d: [] }; if (!f) m.n = -1; else { let q = f; for (let n = n0 + 1; mine.has(n); n++) { const v = mine.get(n); m.d.push(v[0] - q[0], v[1] - q[1]); q = v; } } if (this.waiting) m.w = 1; if (this.me === 0 && this.hq) m.q = this.hq; this.send(m, false); }

  // what is drawn: the sheet of now, plus what is left of the last corrections
  look() { const s = this.sheet; return { h: s.hands.map((h) => [h.x, h.y]), x: s.nodes.x.slice(), y: s.nodes.y.slice(), o: new Map(s.things.map((o) => [o.id, [o.x, o.y, o.a]])) }; }
  glide(b) { const s = this.sheet; this.noff ??= { x: new Float64Array(N), y: new Float64Array(N) }; for (let i = 0; i < N; i++) { this.noff.x[i] += b.x[i] - s.nodes.x[i]; this.noff.y[i] += b.y[i] - s.nodes.y[i]; } s.hands.forEach((h, i) => { this.hoff[i][0] += b.h[i][0] - h.x; this.hoff[i][1] += b.h[i][1] - h.y; }); for (const o of s.things) { const p = b.o.get(o.id); if (!p) continue; const q = this.off.get(o.id) || [0, 0, 0]; q[0] += p[0] - o.x; q[1] += p[1] - o.y; q[2] += p[2] - o.a; this.off.set(o.id, q); } }
  draw(dt) {
    const s = this.sheet, v = this.view, e = this.acc, less = (q, soft) => { const l = hyp(q[0], q[1]); if (l < 1e-4) { q[0] = q[1] = 0; return; } const c = Math.min(l * (1 - Math.exp(-dt / soft)), STEP * dt * 60) / l; q[0] -= q[0] * c; q[1] -= q[1] * c; };
    s.hands.forEach((h, i) => { less(this.hoff[i], SOFT_CLOTH); Object.assign(v.hands[i], { x: h.x + h.vx * e + this.hoff[i][0], y: h.y + h.vy * e + this.hoff[i][1], vx: h.vx, vy: h.vy, tx: h.tx, ty: h.ty, pull: h.pull }); });
    const no = this.noff, n = s.nodes, X = v.nodes.x, Y = v.nodes.y; for (let i = 0; i < N; i++) { let a = 0, b = 0; if (no) { const q = [no.x[i], no.y[i]]; less(q, SOFT_CLOTH); no.x[i] = a = q[0]; no.y[i] = b = q[1]; } X[i] = n.x[i] + n.vx[i] * e + a; Y[i] = n.y[i] + n.vy[i] * e + b; } X[0] = v.hands[0].x; Y[0] = v.hands[0].y; X[SEG] = v.hands[1].x; Y[SEG] = v.hands[1].y;
    v.things = s.things.map((o) => { let q = this.off.get(o.id); if (q) { less(q, o.on ? SOFT_CLOTH : SOFT); q[2] *= Math.exp(-dt / SOFT); } else q = [0, 0, 0]; return { id: o.id, x: o.x + o.vx * e + q[0], y: o.y + o.vy * e + q[1], vx: o.vx, vy: o.vy, a: o.a + o.w * e + q[2], w: o.w, r: o.r, m: o.m, len: o.len, on: o.on, air: o.air, load: o.load, tag: o.tag }; }); for (const id of this.off.keys()) if (!s.things.some((o) => o.id === id)) this.off.delete(id);
    if (no) for (const o of v.things) if (o.on && !o.len) for (let i = 1; i < SEG; i++) { const dx = X[i] - o.x, dy = Y[i] - o.y, d = hyp(dx, dy); if (d < o.r && d > 1e-6) { X[i] = o.x + dx / d * o.r; Y[i] = o.y + dy / d * o.r; } }
  }
  path(id, opt) { const p = this.sheet.path(id, opt), q = this.off.get(id); if (p && q && hyp(q[0], q[1]) > .01) { const n = p.p.length; p.p = p.p.map(([x, y], i) => { const k = Math.max(0, 1 - i / Math.min(n, 10)); return [x + q[0] * k, y + q[1] * k]; }); } return p; } // the line starts at the thing as it is drawn
  pack() { return this.known.pack(); }
  unpack(o) { const k = new Duo({ me: this.me, sheet: this.sheet.unpack(o), send: this.send, now: this.now }); const { events, sure } = this; Object.assign(this, k, { events, sure, started: true, gen: this.gen }); return this; }
}
