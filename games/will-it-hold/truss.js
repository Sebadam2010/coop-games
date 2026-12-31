// The bridge and the truck: a pin-jointed truss in a plane, small fixed steps, no random numbers and no clock. Node and browser run the same.
// Units: metres, tonnes, seconds, kN. x to the right, y up, the road is y = 0, the canyon goes from x = 0 to x = span.
export const PANEL = 3.6, WB = 7.2, BOOM = 6.8, G = 10, SUB = 8, DT = 1 / 60, FLOOR = -17;
export const TRUCK = 3.2, BALLAST = 4.4;
export const CARGO = [{ id: 'cow', name: 'Cow', mass: 1.6, pay: 1 }, { id: 'piano', name: 'Piano', mass: 2.7, pay: 1.25 }, { id: 'whale', name: 'Whale', mass: 4.1, pay: 1.5 }];
// kinds of beam: strength (kN), stiffness (kN per unit strain), what it is worth
export const KIND = {
  deck: { cap: 230, ea: 9000, bend: 40 }, chord: { cap: 235, ea: 9000, price: 420 }, post: { cap: 62, ea: 4200, price: 260 }, diag: { cap: 74, ea: 4600, price: 240 },
  steel: { cap: 420, ea: 16000 }, leg: { cap: 150, ea: 8000, price: 520 }, brace: { cap: 60, ea: 4000, price: 160 }, cable: { cap: 80, ea: 2600, price: 300, rope: true },
};
export function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function maker() { const n = [], b = [], at = new Map(), node = (x, y, fix = false) => { const k = x + ',' + y; if (!at.has(k)) { at.set(k, n.length); n.push({ x, y, fix }); } else if (fix) n[at.get(k)].fix = true; return at.get(k); };
  return { n, b, node, beam: (x1, y1, x2, y2, kind) => b.push({ a: node(x1, y1), b: node(x2, y2), kind }) }; }
export const CANYONS = [
  { id: 'creek', name: 'Little Creek', panels: 7, build(m) { const P = PANEL, H = 4, N = 7; // braced both ways: one of every pair is spare
    for (let i = 0; i < N; i++) { m.beam(i * P, 0, (i + 1) * P, 0, 'deck'); if (i > 0 && i < N - 1) { m.beam(i * P, H, (i + 1) * P, H, 'chord'); m.beam(i * P, 0, (i + 1) * P, H, 'diag'); m.beam(i * P, H, (i + 1) * P, 0, 'diag'); } }
    for (let i = 1; i < N; i++) m.beam(i * P, 0, i * P, H, 'post'); m.beam(0, 0, P, H, 'chord'); m.beam(N * P, 0, (N - 1) * P, H, 'chord'); m.beam(0, H, P, H, 'chord'); m.beam(N * P, H, (N - 1) * P, H, 'chord'); m.node(0, H, true); m.node(N * P, H, true); } },
  { id: 'legs', name: 'Two Legs', panels: 10, build(m) { const P = PANEL, H = -3, N = 10; // the truss hangs under the road, on two wooden legs
    for (let i = 0; i < N; i++) { m.beam(i * P, 0, (i + 1) * P, 0, 'deck'); if (i > 0 && i < N - 1) { m.beam(i * P, H, (i + 1) * P, H, 'chord'); m.beam(i * P, 0, (i + 1) * P, H, 'diag'); m.beam(i * P, H, (i + 1) * P, 0, 'diag'); } }
    for (let i = 1; i < N; i++) m.beam(i * P, 0, i * P, H, 'post'); m.beam(0, H, P, 0, 'diag'); m.beam(N * P, H, (N - 1) * P, 0, 'diag'); m.beam(0, H, P, H, 'chord'); m.beam(N * P, H, (N - 1) * P, H, 'chord'); m.node(0, H, true); m.node(N * P, H, true);
    for (const c of [3, 7]) { m.beam(c * P, H, c * P, -10, 'leg'); m.node(c * P, -10, true); for (const s of [-1, 1]) { m.beam((c + s) * P, H, c * P, -10, 'leg'); } } } },
  { id: 'cables', name: 'The Harp', panels: 11, build(m) { const P = PANEL, N = 11; // cables only pull; the road bounces
    for (let i = 0; i < N; i++) m.beam(i * P, 0, (i + 1) * P, 0, 'deck');
    for (const [t, d] of [[0, 1], [N, -1]]) { for (const y of [6, 8.5, 11]) m.node(t * P, y, true); for (let j = 1; j <= 5; j++) { m.beam(t * P, 11, (t + d * j) * P, 0, 'cable'); if (j < 5) m.beam(t * P, j < 3 ? 6 : 8.5, (t + d * j) * P, 0, 'cable'); } } } },
  { id: 'long', name: 'The Big One', panels: 13, build(m) { const P = PANEL, N = 13, h = (i) => [1, 3.4, 5.2, 6.5, 7.4, 8, 8.2, 8.2, 8, 7.4, 6.5, 5.2, 3.4, 1][i], T = 1.5; // a steel arch that stays; the road hangs on posts and slanted ropes
    for (let i = 0; i < N; i++) { m.beam(i * P, 0, (i + 1) * P, 0, 'deck'); m.beam(i * P, h(i), (i + 1) * P, h(i + 1), 'steel'); m.beam(i * P, h(i) + T, (i + 1) * P, h(i + 1) + T, 'steel'); if (i < 6) m.beam(i * P, h(i) + T, (i + 1) * P, h(i + 1), 'steel'); else m.beam(i * P, h(i), (i + 1) * P, h(i + 1) + T, 'steel'); }
    for (let i = 1; i < N; i++) { m.beam(i * P, h(i), i * P, h(i) + T, 'steel'); m.beam(i * P, 0, i * P, h(i), 'post'); if (i > 1) m.beam((i - 1) * P, 0, i * P, h(i), 'cable'); if (i < N - 1) m.beam((i + 1) * P, 0, i * P, h(i), 'cable'); } for (const x of [0, N * P]) { m.node(x, 1, true); m.node(x, 1 + T, true); } } },
];
// strength of the kinds per canyon, found with lab.mjs
// road: pull or push along the road; bend: a joint of the road with nothing under or over it
export const TUNE = { creek: { road: .42, diag: .95, post: 1.1, crack: .8 }, legs: { road: .42 }, cables: { road: .6, cable: .72 }, long: { road: .5, post: .8, cable: .55 } };

export function makeBridge(ci, seed, strong = 1) {
  const c = CANYONS[ci], m = maker(); c.build(m); const span = c.panels * PANEL; m.node(0, 0, true); m.node(span, 0, true); const r = rng(seed * 7919 + ci * 101 + 13), T = TUNE[c.id];
  const beams = m.b.map((q, i) => { const K = KIND[q.kind], A = m.n[q.a], B = m.n[q.b], len = Math.hypot(B.x - A.x, B.y - A.y); return { i, a: q.a, b: q.b, kind: q.kind, len, k: K.ea / len, cap: K.cap * ((q.kind === 'deck' ? T.road : T[q.kind]) || 1) * strong, rope: !!K.rope, rust: false, price: K.price ? Math.round(K.price * (.7 + .6 * r()) / 10) * 10 : 0, mx: (A.x + B.x) / 2, my: (A.y + B.y) / 2 }; });
  const cut = beams.filter((b) => b.price), want = Math.round(cut.length * .1) + 1; let left = want; while (left) { const b = cut[Math.floor(r() * cut.length)]; if (!b.rust) { b.rust = true; b.cap *= T.crack || .6; left--; } }
  return { ci, span, panels: c.panels, nodes: m.n, beams, deck: beams.filter((b) => b.kind === 'deck').map((b) => b.i), bend: KIND.deck.bend * (T.bend || 1) * strong };
}
const KB = 100, NM = .32; // mass of a joint
export class World {
  constructor(bridge, cargo = 0) { const n = bridge.nodes.length, m = bridge.beams.length; this.br = bridge; this.x = Float64Array.from(bridge.nodes, (q) => q.x); this.y = Float64Array.from(bridge.nodes, (q) => q.y); this.vx = new Float64Array(n); this.vy = new Float64Array(n); this.fx = new Float64Array(n); this.fy = new Float64Array(n);
    this.on = new Uint8Array(m).fill(1); this.r = new Float64Array(m); this.f = new Float64Array(m); this.dmg = new Float64Array(m); this.crack = new Float64Array(m); this.unbreakable = false; this.ev = []; this.t = 0;
    this.dn = []; bridge.deck.forEach((d, i) => { if (!i) this.dn.push(bridge.beams[d].a); this.dn.push(bridge.beams[d].b); }); this.bj = new Float64Array(this.dn.length); this.setCargo(cargo); this.park(); }
  setCargo(c) { this.cargo = c; this.M = TRUCK + BALLAST + CARGO[c].mass; }
  park() { this.tr = { x: -WB / 2 - 1.6, y: .0, vy: 0, v: 0, p: 0, vp: 0, w: 0, vw: 0, ax: 0, boost: 0, nf: 0, nr: 0, down: false, home: false }; }
  // tell the world what the two are doing: go -1..1, dir -1..1 (the weight), boost: start one now
  input(go, dir, boost) { this.go = go; this.dir = dir; if (boost && this.tr.boost <= 0) this.tr.boost = .85; }
  cut(i) { if (this.on[i]) { this.on[i] = 0; this.ev.push(['cut', i]); } }
  road(x) { if (x <= 0 || x >= this.br.span) return { y: 0, vy: 0, s: 0 }; const k = Math.min(this.br.panels - 1, Math.max(0, this.find(x))), d = this.br.deck[k]; if (!this.on[d]) return null; const a = this.dn[k], b = this.dn[k + 1], q = (x - this.x[a]) / (this.x[b] - this.x[a] || 1); return { y: this.y[a] + (this.y[b] - this.y[a]) * q, vy: this.vy[a] + (this.vy[b] - this.vy[a]) * q, s: (this.y[b] - this.y[a]) / PANEL, a, b, q }; }
  find(x) { let k = Math.floor(x / PANEL); while (k > 0 && x < this.x[this.dn[k]]) k--; while (k < this.br.panels - 1 && x > this.x[this.dn[k + 1]]) k++; return k; }
  step(truck = true) { const h = DT / SUB; for (let s = 0; s < SUB; s++) this.sub(h, truck); this.t += DT; this.wear(); }
  sub(h, truck) {
    const { x, y, vx, vy, fx, fy, br } = this, B = br.beams, N = br.nodes; for (let i = 0; i < x.length; i++) { fx[i] = -vx[i] * NM * .5; fy[i] = -G * NM - vy[i] * NM * .5; }
    for (let i = 0; i < B.length; i++) { if (!this.on[i]) continue; const b = B[i], p = b.a, q = b.b, dx = x[q] - x[p], dy = y[q] - y[p], L = Math.sqrt(dx * dx + dy * dy) || 1e-6, ux = dx / L, uy = dy / L, soft = 1 - .45 * this.dmg[i]; let F = (L - b.len) * b.k * soft; if (b.rope && F < 0) F = 0; this.f[i] = F; if (!b.rope || F > 0) F += ((vx[q] - vx[p]) * ux + (vy[q] - vy[p]) * uy) * 7; fx[p] += F * ux; fy[p] += F * uy; fx[q] -= F * ux; fy[q] -= F * uy; }
    // the road is one stiff board: it carries a missing post for a while
    const d = this.dn; for (let k = 1; k < d.length - 1; k++) { if (!this.on[br.deck[k - 1]] || !this.on[br.deck[k]]) { this.bj[k] = 0; continue; } const a = d[k - 1], m = d[k], c = d[k + 1], e = y[m] - (y[a] + y[c]) / 2, F = KB * e * (1 - .4 * Math.max(this.dmg[br.deck[k - 1]], this.dmg[br.deck[k]])); this.bj[k] = F; const D = F + (vy[m] - (vy[a] + vy[c]) / 2) * 3; fy[m] -= D; fy[a] += D / 2; fy[c] += D / 2; }
    if (truck) this.truck(h);
    for (let i = 0; i < x.length; i++) { if (N[i].fix) continue; vx[i] += fx[i] / NM * h; vy[i] += fy[i] / NM * h; x[i] += vx[i] * h; y[i] += vy[i] * h; if (y[i] < FLOOR) { y[i] = FLOOR; vy[i] *= -.2; vx[i] *= .9; } }
  }
  truck(h) {
    const t = this.tr, M = this.M, c = Math.cos(t.p), s = Math.sin(t.p); let want = this.go || 0, a = 0, top = 3.2;
    // the weight on the roof
    const vw = Math.max(-1, Math.min(1, this.dir || 0)) * 1.9; t.vw += (vw - t.vw) * Math.min(1, h * 9); t.w += t.vw * h; if (t.w > 1) { t.w = 1; t.vw = 0; } if (t.w < -1) { t.w = -1; t.vw = 0; }
    let up = 0, tq = -BALLAST * G * t.w * BOOM * c, grip = 0, slope = 0; t.nf = t.nr = 0;
    for (const e of [1, -1]) { const wx = t.x + e * WB / 2 * c, wy = t.y + e * WB / 2 * s, wv = t.vy + e * WB / 2 * c * t.vp, R = this.road(wx); if (!R) continue; const bump = wx > 0 && wx < this.br.span ? .022 * Math.sin(wx * 2.1) : 0, pen = R.y + bump - wy; if (pen < -.35 || pen > 1.6) continue; let F = (pen + .13) * 380 + (R.vy - wv) * 26; if (F <= 0) continue; if (F > 420) F = 420; up += F; tq += F * e * WB / 2 * c; grip += .5; slope += R.s * .5; if (e > 0) t.nf = F; else t.nr = F; if (R.a !== undefined) { this.fy[R.a] -= F * (1 - R.q); this.fy[R.b] -= F * R.q; } }
    if (t.boost > 0) { t.boost -= h; top = 7.5; want = 1; a = 7; } else if (want > 0) a = 2.6 * want; else if (want < 0) a = t.v > .05 ? -5 : -1.6; else a = -Math.sign(t.v) * Math.min(Math.abs(t.v) / h, 1.1);
    if (t.v > top && a > 0) a = -1.5; if (t.v < -2 && a < 0) a = 0; if (grip) a = a * grip - G * slope * .8; else a = 0; if (t.x < -WB / 2 - 1.6 && t.v <= 0 && a <= 0) { a = 0; t.v = 0; } t.ax += (a - t.ax) * Math.min(1, h * 12);
    tq += M * t.ax * 1.1; t.v += a * h; t.x += t.v * h; t.vy += (up / M - G) * h; t.y += t.vy * h; t.vp += (tq / (M * 5.5) - t.vp * .4) * h; t.p += t.vp * h;
    if (!t.down && t.x > -WB && Math.min(t.y - WB / 2 * s, t.y + WB / 2 * s) < -4.2) { t.down = true; this.ev.push(['down']); } if (!t.home && !t.down && t.x - WB / 2 * c > this.br.span + .3) { t.home = true; this.ev.push(['home']); }
    if (t.y < FLOOR + 1) { t.y = FLOOR + 1; t.vy *= -.2; t.v *= .97; t.vp *= .9; }
  }
  // signed load of every beam and every road joint, 1 = its limit
  load() { const B = this.br.beams, o = B.map((b, i) => this.f[i] / b.cap); for (const q of this.bj) o.push(q / this.br.bend); return o; }
  // Wear: over the limit a beam gives way in 1.5 s (just over) to 0.8 s (far over). Off the limit it recovers, but keeps a crack.
  wear() { const B = this.br.beams, dk = this.br.deck; for (let i = 0; i < B.length; i++) { if (!this.on[i]) { this.r[i] = 0; continue; } let q = Math.abs(this.f[i]) / B[i].cap; if (B[i].kind === 'deck') { const k = i === dk[i] ? i : dk.indexOf(i); q = Math.max(q, Math.abs(this.bj[k]) / this.br.bend, Math.abs(this.bj[k + 1]) / this.br.bend); }
      this.r[i] += (q - this.r[i]) * .22; const r = this.r[i]; if (this.unbreakable) continue; if (r > 1) { this.dmg[i] += DT * Math.min(1.25, .667 + (r - 1) * 1.1); if (this.dmg[i] > this.crack[i]) this.crack[i] = this.dmg[i]; } else if (r < .95) this.dmg[i] = Math.max(this.crack[i] * .35, this.dmg[i] - DT * .8);
      if (this.dmg[i] >= 1) { this.on[i] = 0; this.ev.push(['snap', i]); } } }
}
// What every beam would have to carry if the truck simply drives over with the weight in the middle: the colours before GO.
export function forecast(br, cuts, cargo) { const w = new World(br, cargo); w.unbreakable = true; for (const i of cuts) w.on[i] = 0; for (let i = 0; i < 60; i++) w.step(false); const pk = new Float64Array(br.beams.length); let n = 0; w.input(1, 0); while (!w.tr.home && !w.tr.down && n++ < 1800) { w.step(); for (let i = 0; i < pk.length; i++) if (w.r[i] > pk[i]) pk[i] = w.r[i]; } return { pk, falls: w.tr.down || !w.tr.home }; }
