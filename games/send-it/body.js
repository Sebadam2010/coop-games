// SEND IT!: the body. No DOM, no three.js. Lengths and masses are those of Double Bounce (13 segments, hands ride on the forearms).
// Faces local +x, his left is local -z, bones run along local -y (pelvis, chest, head +y). Quaternions [x,y,z,w].
//   solve(b, com, q, a, pins) -> b.P[name], b.Q[name]    pose a placed so that the centre of mass is at com, then hands and feet pulled onto their pins
export const sin = Math.sin, cos = Math.cos, PI = Math.PI, clamp = (x, a, b) => (x < a ? a : x > b ? b : x), mix = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, wrap = (a) => Math.atan2(sin(a), cos(a));
export const qm = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const rx = (a) => [sin(a / 2), 0, 0, cos(a / 2)], ry = (a) => [0, sin(a / 2), 0, cos(a / 2)], rz = (a) => [0, 0, sin(a / 2), cos(a / 2)];
export const rot = (q, v) => { const [x, y, z, w] = q, a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]); return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a]; };
export const nl = (a, b, k) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -k : k, o = [0, 1, 2, 3].map((i) => a[i] * (1 - k) + b[i] * s), l = Math.hypot(...o) || 1; return o.map((v) => v / l); };
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => mul(a, 1 / (Math.hypot(...a) || 1));
// rotation whose columns are x, y, z
const frame = (y, z) => { const x = crs(y, z), t = x[0] + y[1] + z[2]; let q; if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4]; } else if (x[0] > y[1] && x[0] > z[2]) { const s = Math.sqrt(1 + x[0] - y[1] - z[2]) * 2; q = [s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s]; } else if (y[1] > z[2]) { const s = Math.sqrt(1 + y[1] - x[0] - z[2]) * 2; q = [(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s]; } else { const s = Math.sqrt(1 + z[2] - x[0] - y[1]) * 2; q = [(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s]; } return q; };

export const NAMES = ['pelvis', 'chest', 'head', 'armUL', 'armLL', 'handL', 'armUR', 'armLR', 'handR', 'legUL', 'legLL', 'footL', 'legUR', 'legLR', 'footR'];
//            parent, joint, mass, centre of mass, radius of gyration^2
const SEG = [[-1, [0, 0, 0], .195, [0, .04, 0], .008], [0, [0, .13, 0], .228, [0, .19, 0], .013], [1, [0, .36, 0], .068, [.015, .14, 0], .006], [1, [0, .30, -.17], .0255, [0, -.13, 0], .007], [3, [0, -.28, 0], .0194, [0, -.172, 0], .011], [4, [0, -.24, 0], 0, [0, 0, 0], 0], [1, [0, .30, .17], .0255, [0, -.13, 0], .007], [6, [0, -.28, 0], .0194, [0, -.172, 0], .011], [7, [0, -.24, 0], 0, [0, 0, 0], 0], [0, [0, -.04, -.085], .148, [0, -.165, 0], .014], [9, [0, -.39, 0], .048, [0, -.165, 0], .013], [10, [0, -.39, 0], .0135, [.06, -.04, 0], .005], [0, [0, -.04, .085], .148, [0, -.165, 0], .014], [12, [0, -.39, 0], .048, [0, -.165, 0], .013], [13, [0, -.39, 0], .0135, [.06, -.04, 0], .005]];
const MT = SEG.reduce((s, g) => s + g[2], 0); export const MASS = 62, THIGH = .39, SHIN = .39, UARM = .28, FARM = .24, BALL = [.145, -.07, 0], PALM = .08, SKIN = .03;

// a pose: crunch, side, turn, nod | arm: forward, out, elbow | leg: forward, out, knee, toes up.   a / l set both sides; aL aR lL lR one
export const N = 18;
export function pose({ cr = 0, sd = 0, tn = 0, nod = 0, a = [.1, .12, .3], l = [.03, .04, .08, 0], aL = a, aR = a, lL = l, lR = l }) { const L = (q) => [q[0], q[1], q[2], q[3] || 0]; return [cr, sd, tn, nod, ...aL, ...aR, ...L(lL), ...L(lR)]; }
export const mirror = (p) => [p[0], -p[1], -p[2], p[3], ...p.slice(7, 10), ...p.slice(4, 7), ...p.slice(14, 18), ...p.slice(10, 14)];
const local = (a) => [null, qm(ry(a[2]), qm(rx(a[1]), rz(-a[0]))), rz(-a[3]), qm(rx(a[5]), rz(a[4])), rz(a[6]), [0, 0, 0, 1], qm(rx(-a[8]), rz(a[7])), rz(a[9]), [0, 0, 0, 1], qm(rx(a[11]), rz(a[10])), rz(-a[12]), rz(a[13]), qm(rx(-a[15]), rz(a[14])), rz(-a[16]), rz(a[17])];

export class Body { constructor() { this.P = {}; this.Q = {}; for (const n of NAMES) { this.P[n] = [0, 0, 0]; this.Q[n] = [0, 0, 0, 1]; } this.I = 8; this.err = {}; } }
// everything from the pelvis at 0; returns the centre of mass; b.I = moment of inertia about the world's z axis through it
function fk(b, q, a) {
  const L = local(a), P = [], Q = []; let c = [0, 0, 0];
  SEG.forEach(([p, o], i) => { Q[i] = p < 0 ? q : qm(Q[p], L[i]); P[i] = p < 0 ? [0, 0, 0] : add(P[p], rot(Q[p], o)); });
  const C = SEG.map((g, i) => { const w = add(P[i], rot(Q[i], g[3])); c = add(c, mul(w, g[2] / MT)); return w; }); let I = 0; SEG.forEach((g, i) => { I += g[2] / MT * ((C[i][0] - c[0]) ** 2 + (C[i][1] - c[1]) ** 2 + g[4]); }); b.I = I * MASS;
  NAMES.forEach((n, i) => { b.P[n] = P[i]; b.Q[n] = Q[i]; }); return c;
}
const T = new Body();
// where the centre of mass is when both (or one) shoulders stand over a hand on the thing: out = shoulder - palm
export function comOver(q, a, palm, out, side = 'LR') { const c = fk(T, q, a); let s = [0, 0, 0]; for (const d of side) s = add(s, mul(T.P['armU' + d], 1 / side.length)); return { com: add(add(palm, out), sub(c, s)), sh: [...side].map((d) => sub(T.P['armU' + d], c)) }; }
export const inertia = (q, a) => { fk(T, q, a); return T.I; };
export const STAND = (() => { const c = fk(T, [0, 0, 0, 1], pose({})); return c[1] - T.P.footL[1] + .07; })();

function bend(b, A, U, L, end, l1, l2, pole, fore) { // two bones towards end; pole: where the joint points; fore: +1 joint points where the body looks (knee), -1 elbow
  const o = b.P[A]; let d = sub(end, o), D = Math.hypot(...d); d = mul(d, 1 / (D || 1)); const R = clamp(D, .12, l1 + l2 - .001), x = (l1 * l1 - l2 * l2 + R * R) / (2 * R), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)); let p = sub(pole, mul(d, dot(pole, d))); if (Math.hypot(...p) < .05) p = sub([.3, .2, .1], mul(d, dot([.3, .2, .1], d))); p = unit(p);
  const K = add(o, add(mul(d, x), mul(p, h))), E = add(o, mul(d, R)), z = unit(crs(mul(p, fore), mul(d, -1))); b.Q[U] = frame(unit(sub(o, K)), z); b.Q[L] = frame(unit(sub(K, E)), z); b.P[L] = K; return E;
}
// pins: { hL, hR, fL, fR }: { p, w (0..1), q (foot) | d, n (hand: fingers, away from the surface) }
export function solve(b, com, q, a, pins = {}) {
  const c = fk(b, q, a), root = sub(com, c); for (const n of NAMES) b.P[n] = add(b.P[n], root); b.err = {}; const fw = rot(b.Q.chest, [1, 0, 0]), up = rot(b.Q.chest, [0, 1, 0]);
  for (const s of 'LR') {
    let t = pins['f' + s]; if (t && t.w > 0) { const F = 'foot' + s, Fq = nl(b.Q[F], t.q, t.w), ank = sub(t.p, rot(t.q, BALL)), to = add(mul(b.P[F], 1 - t.w), mul(ank, t.w)), pf = rot(b.Q.pelvis, [1, 0, s === 'L' ? -.12 : .12]); b.P[F] = bend(b, 'legU' + s, 'legU' + s, 'legL' + s, to, THIGH, SHIN, pf, 1); b.Q[F] = Fq; if (t.w >= 1) b.err['f' + s] = Math.hypot(...sub(add(b.P[F], rot(Fq, BALL)), t.p)); }
    t = pins['h' + s]; if (t && t.w > 0) { const H = 'hand' + s, wr = add(sub(t.p, mul(t.d, PALM)), mul(t.n, SKIN)), to = add(mul(b.P[H], 1 - t.w), mul(wr, t.w)), out = rot(b.Q.chest, [0, 0, s === 'L' ? -1 : 1]), pe = add(add(mul(fw, -1), mul(up, -.5)), mul(out, .7)); b.P[H] = bend(b, 'armU' + s, 'armU' + s, 'armL' + s, to, UARM, FARM, pe, -1); const dq = frame(mul(t.d, -1), unit(crs(t.d, Math.abs(t.d[1]) > .9 ? [1, 0, 0] : [0, 1, 0]))); b.Q[H] = nl(b.Q['armL' + s], dq, t.w); if (t.w >= 1) b.err['h' + s] = Math.hypot(...sub(add(add(b.P[H], mul(t.d, PALM)), mul(t.n, -SKIN)), t.p)); }
  }
  return b;
}
// round things that make up the body, for touching the ground and for the proof that nothing goes through anything: [name, along, radius]
export const BALLS = [['pelvis', [0, 0, -.06], .095], ['pelvis', [0, 0, .06], .095], ['chest', [0, .1, 0], .10], ['chest', [0, .26, -.08], .085], ['chest', [0, .26, .08], .085], ['head', [.01, .15, 0], .125], ['legUL', [0, -.2, 0], .07], ['legUR', [0, -.2, 0], .07], ['legLL', [0, 0, 0], .055], ['legLR', [0, 0, 0], .055], ['legLL', [0, -.2, 0], .045], ['legLR', [0, -.2, 0], .045], ['footL', [-.03, -.03, 0], .04], ['footR', [-.03, -.03, 0], .04], ['footL', [.13, -.045, 0], .025], ['footR', [.13, -.045, 0], .025], ['armLL', [0, 0, 0], .04], ['armLR', [0, 0, 0], .04], ['armLL', [0, -.2, 0], .03], ['armLR', [0, -.2, 0], .03]];
export function lowest(b) { let y = 9e9; for (const [n, o, r] of BALLS) { const v = b.P[n][1] + rot(b.Q[n], o)[1] - r; if (v < y) y = v; } return y; }
export const ballAt = (b, [n, o, r]) => [...add(b.P[n], rot(b.Q[n], o)), r];
// for the net: the pelvis and 15 turns are the whole picture
export const pack = (b) => { const o = b.P.pelvis.map((v) => +v.toFixed(3)); for (const n of NAMES) for (const v of b.Q[n]) o.push(+v.toFixed(3)); return o; };
export function unpack(b, a) { NAMES.forEach((n, i) => { const q = a.slice(3 + i * 4, 7 + i * 4), l = Math.hypot(...q) || 1; b.Q[n] = q.map((v) => v / l); }); SEG.forEach(([p, o], i) => { b.P[NAMES[i]] = p < 0 ? a.slice(0, 3) : add(b.P[NAMES[p]], rot(b.Q[NAMES[p]], o)); }); return b; }
export const mixPack = (a, b, k) => { const o = [0, 1, 2].map((i) => mix(a[i], b[i], k)); for (let i = 3; i < a.length; i += 4) o.push(...nl(a.slice(i, i + 4), b.slice(i, i + 4), k)); return o; };

// The body that is shown. The solved one may jump where one move hands over to the next (a free foot, a hand let go): any turn faster than muscles
// can do it is taken up here as an offset that fades in about a tenth of a second. Physics never looks at it.
const cj = (q) => [-q[0], -q[1], -q[2], q[3]], ID = [0, 0, 0, 1], ang = (a, b) => 2 * Math.acos(Math.min(1, Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3])));
export class Calm {
  constructor() { this.body = new Body(); this.reset(); } reset() { this.raw = null; this.off = SEG.map(() => ID); this.out = null; this.po = [0, 0, 0]; }
  step(b, dt, v = 0) {
    const L = SEG.map(([p], i) => (p < 0 ? b.Q[NAMES[i]] : qm(cj(b.Q[NAMES[p]]), b.Q[NAMES[i]]))), P = b.P.pelvis, fade = Math.exp(-12 * dt), s = this.body;
    if (this.raw) { L.forEach((q, i) => { if (ang(q, this.raw[i]) > (i ? 14 : 30) * dt) this.off[i] = qm(cj(q), this.out[i]); }); const j = sub(P, this.rp); if (Math.hypot(...j) > .035 + v * dt * 1.5) this.po = sub(s.P.pelvis, P); }
    this.off = this.off.map((o) => (o === ID ? ID : ang(o, ID) < .004 ? ID : nl(o, ID, 1 - fade))); this.po = mul(this.po, fade); this.raw = L; this.rp = [...P]; this.out = L.map((q, i) => (this.off[i] === ID ? q : qm(q, this.off[i])));
    SEG.forEach(([p, o], i) => { const n = NAMES[i]; s.Q[n] = p < 0 ? this.out[i] : qm(s.Q[NAMES[p]], this.out[i]); s.P[n] = p < 0 ? add(P, this.po) : add(s.P[NAMES[p]], rot(s.Q[NAMES[p]], o)); }); return s;
  }
}
