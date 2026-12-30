// DOUBLE BOUNCE: the physics. No DOM, no three.js: runs in node and in the page.
// Metres, kilograms, seconds, y up. A gymnast faces local +x, his left is local -z.
//
// THE BODY. 13 rigid segments (hands ride on the forearms), 24 joint degrees of freedom, real masses. Its whole
// movement hangs on two conserved things: P (momentum) and H (angular momentum about the centre of mass). Only outside
// forces change them. The joints are moved by muscles (torque-limited springs towards a pose). Each step solves
// the joints' equations of motion with the root eliminated, then the root's turning speed FOLLOWS from H and the
// current shape and joint speeds (Yeadon's formulation). So in flight H is constant to the last digit, and tucking,
// tilting, twisting and flailing do what they do to a real body.
// THE BED. A sheet of small masses with tension that grows with the slope, hung in springs. Contact points of the body
// hold sheet points down; what the sheet needs to be held is the force on the body. Losses are waves and friction.
//
// Not honest, on purpose (all of it bounded, all of it in one place each; search "ASSIST"):
//   1b saving a landing   he lands crooked: the bed may push against his turn as if a foot stood up to 24 cm beside him (31 cm in a stumble,
//                      more with the landing skill), his feet slip instead of sticking, and he keeps a sideways speed that goes with the lean. Costs height
//   1 stance moment    pressure moves under the soles (1.5 cm outside them allowed, 8 cm with full assist); it acts on the hips directly, not through ankles
//   2 tilt help        most of the twist tilt is given as a turn of the whole body with H untouched (arms alone: about half the twist)
//   3 cat turn         a half twist without somersault is a slow turn with H untouched
//   4 trim             a few per cent of spin near the landing by opening or closing the shape, times `assist`
//   4b self-righting   without a somersault: a slow turn towards upright in the air, H untouched, times `assist`
//   4b after a save    the same, up to 1.6 rad/s more, in the flight after a crooked landing
//   4c clean take-off  nothing asked: up to 5 units of unwanted H are taken out as he leaves, times `assist`
//   4d kick-out        from back and front the moment aims at a turn that brings him to his feet, times `assist`
//   4e shoulders in    with a landing on the head to come and none better in reach, he is rolled towards his back or front, up to 1.4 rad/s, times `assist`
//   5 centring         a sideways bed force: up to 5 % of the load, 10 % with full assist; across the bed (no key for that) always 10 %
//   6 getting up       a scripted 0.7 s move, not physics
//   7 loose grip       while he loads a somersault the sheet's sideways grip drops by 70-90 %, or he would fly metres sideways
//   9 double bounce    two on one bed: the height comes from the curve doubleBounce(), not only from the sheet (World option double: 'sheet' is the honest one)
//   8 seat landing     pike held to the bed: the body is turned into the sit (up to 2.6 rad/s), H untouched;
//                      and his hands push off up to 18 cm beside his hips, aimed at coming up onto his feet (always, no assist needed)

// Honest and new: SPOTTING (steerEnd()). With no key held, or F, he steers the end of a somersault by his shape alone. No momentum is given.

export const G = 9.81, DT = 1 / 240;
export const BED = { w: 4.3, d: 2.15, y: 1.15, pad: 0.38, nx: 35, nz: 18 };
const SUB = 6;                                  // sheet steps per body step
const PI = Math.PI, abs = Math.abs, min = Math.min, max = Math.max, sin = Math.sin, cos = Math.cos, sqrt = Math.sqrt;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const wrap = a => { a = (a + PI) % (2 * PI); return a < 0 ? a + PI : a - PI; };

// ---------------------------------------------------------------- the body
// name, parent, offset of the joint in the parent, dofs (3 ball, 1 hinge about z), mass share, com, box size
const B = [
  ['pelvis', -1, [0, 0, 0], 0, .195, [0, .04, 0], [.20, .24, .31]],
  ['chest', 0, [0, .13, 0], 3, .228, [0, .19, 0], [.20, .36, .33]],
  ['head', 1, [0, .36, 0], 3, .068, [.015, .14, 0], [.18, .25, .15]],
  ['armUL', 1, [0, .30, -.17], 3, .0255, [0, -.13, 0], [.08, .28, .08]],
  ['armLL', 3, [0, -.28, 0], 1, .0194, [0, -.172, 0], [.06, .36, .06]],
  ['armUR', 1, [0, .30, .17], 3, .0255, [0, -.13, 0], [.08, .28, .08]],
  ['armLR', 5, [0, -.28, 0], 1, .0194, [0, -.172, 0], [.06, .36, .06]],
  ['legUL', 0, [0, -.04, -.085], 3, .148, [0, -.165, 0], [.14, .39, .14]],
  ['legLL', 7, [0, -.39, 0], 1, .048, [0, -.165, 0], [.10, .38, .10]],
  ['footL', 8, [0, -.39, 0], 1, .0135, [.06, -.04, 0], [.24, .06, .09]],
  ['legUR', 0, [0, -.04, .085], 3, .148, [0, -.165, 0], [.14, .39, .14]],
  ['legLR', 10, [0, -.39, 0], 1, .048, [0, -.165, 0], [.10, .38, .10]],
  ['footR', 11, [0, -.39, 0], 1, .0135, [.06, -.04, 0], [.24, .06, .09]],
];
const NB = 13, ND = 24;
const PAR = B.map(b => b[1]), OFF = new Float64Array(NB * 3), LC = new Float64Array(NB * 3), NDOF = B.map(b => b[3]);
const DOF0 = [], DBODY = [], MSH = new Float64Array(NB), BOX = new Float64Array(NB * 3);
{
  let n = 0, tot = 0;
  B.forEach((b, i) => { DOF0[i] = n; for (let k = 0; k < b[3]; k++) DBODY.push(i); n += b[3]; tot += b[4]; });
  B.forEach((b, i) => {
    MSH[i] = b[4] / tot; const [x, y, z] = b[6];
    for (let k = 0; k < 3; k++) { OFF[i * 3 + k] = b[2][k]; LC[i * 3 + k] = b[5][k]; }
    BOX[i * 3] = (y * y + z * z) / 12; BOX[i * 3 + 1] = (x * x + z * z) / 12; BOX[i * 3 + 2] = (x * x + y * y) / 12;
  });
}
// the dofs that move body b (its own and its ancestors')
const CHAIN = B.map((_, b) => { const c = []; for (let i = b; i > 0; i = PAR[i]) for (let k = NDOF[i] - 1; k >= 0; k--) c.push(DOF0[i] + k); return Int32Array.from(c); });

// contact points: body, x, y, z, radius, part
export const PARTS = ['feet', 'knees', 'seat', 'back', 'front', 'hands', 'head', 'legs'];
const FEET = 0, KNEES = 1, SEAT = 2, BACK = 3, FRONT = 4, HANDS = 5, HEAD = 6, LEGS = 7;
const PT = [
  [9, -.05, -.05, 0, .02, FEET], [9, .16, -.05, 0, .02, FEET], [12, -.05, -.05, 0, .02, FEET], [12, .16, -.05, 0, .02, FEET],
  [8, .01, 0, 0, .06, KNEES], [11, .01, 0, 0, .06, KNEES],
  [0, -.05, -.05, -.08, .07, SEAT], [0, -.05, -.05, .08, .07, SEAT], [7, 0, -.24, 0, .065, LEGS], [10, 0, -.24, 0, .065, LEGS],
  [8, 0, -.22, 0, .05, LEGS], [11, 0, -.22, 0, .05, LEGS],
  [1, -.05, .10, 0, .07, BACK], [1, -.05, .28, -.11, .06, BACK], [1, -.05, .28, .11, .06, BACK],
  [0, .05, .0, 0, .07, FRONT], [1, .05, .08, 0, .07, FRONT], [1, .05, .26, -.10, .06, FRONT], [1, .05, .26, .10, .06, FRONT],
  [2, .02, .16, 0, .11, HEAD], [4, 0, -.34, 0, .03, HANDS], [6, 0, -.34, 0, .03, HANDS], [4, 0, 0, 0, .04, HANDS], [6, 0, 0, 0, .04, HANDS],
];
const NP = PT.length, PB = PT.map(p => p[0]), PR = PT.map(p => p[4]), PPART = PT.map(p => p[5]);
const PLOC = new Float64Array(NP * 3); PT.forEach((p, i) => { PLOC[i * 3] = p[1]; PLOC[i * 3 + 1] = p[2]; PLOC[i * 3 + 2] = p[3]; });

// muscles, per dof: spring, damper, most torque (Nm; both legs together lift about 2.5 times what an adult holds: springy hero legs)
const MUS = {
  chest: [1700, 62, 420], head: [90, 5, 60], armU: [260, 13, 130], armL: [90, 5, 80], legU: [1300, 48, 480], legL: [1500, 42, 620], foot: [520, 14, 300],
};
const KP = new Float64Array(ND), KD = new Float64Array(ND), TM = new Float64Array(ND);
DBODY.forEach((b, j) => { const n = B[b][0], m = MUS[n] || MUS[n.slice(0, -1)]; KP[j] = m[0]; KD[j] = m[1]; TM[j] = m[2]; });
// joint limits (rotation vector parts for balls, angle for hinges)
const LO = new Float64Array(ND).fill(-9), HI = new Float64Array(ND).fill(9);
const lim = (b, k, lo, hi) => { LO[DOF0[b] + k] = lo; HI[DOF0[b] + k] = hi; };
lim(1, 0, -.5, .5); lim(1, 1, -.6, .6); lim(1, 2, -1.0, .5); lim(2, 0, -.6, .6); lim(2, 1, -1, 1); lim(2, 2, -.8, .7);
for (const b of [7, 10]) { lim(b, 1, -.6, .6); lim(b, 2, -.55, 2.5); }
lim(7, 0, -.35, .9); lim(10, 0, -.9, .35);
for (const b of [4, 6]) lim(b, 0, -.02, 2.5); for (const b of [8, 11]) lim(b, 0, -2.6, .02); for (const b of [9, 12]) lim(b, 0, -1.25, .6);

// the numbers a pose is made of: angles in rad, bending forward positive; then most speed (rad/s) and quickness
export const POSE = ['hip', 'knee', 'ank', 'waist', 'neck', 'sh', 'ab', 'el', 'asym', 'side', 'hipSide', 'turn', 'legs'];
const NQ = POSE.length, HIP = 0, KNEE = 1, ANK = 2, WAIST = 3, NECK = 4, SH = 5, AB = 6, EL = 7, ASYM = 8, SIDE = 9, HSIDE = 10, TURN = 11, SPLIT = 12;
const VMAX = [11, 14, 14, 6, 6, 13, 10, 12, 6, 5, 5, 6, 5], AMAX = [220, 300, 300, 120, 120, 220, 160, 240, 70, 90, 90, 90, 90];
const P_ = o => POSE.map(k => o[k] || 0);
// legs on the bed: bend at touch, bend kept without a push, fastest stretch (rad/s)
export const LEGS_ = { flex: .72, rest: .68, ext: 9, am: 260, held: .36 };
const SEATHAND = .18, SEATKICK = 2.5;
export const TILT = .50;                                              // most tilt of the long axis in a twist (rad)
// spin from holding left or right on the bed: full after t seconds; most angular momentum a + b * flight
export const LOAD = { t: .30, a: 12, b: 21 };
export const STEER = { k: .08, v: .12, m: .09 };
export const POSES = {
  loose: P_({ hip: .22, knee: .30, ank: .7, waist: .08, sh: .55, ab: .45, el: .5, legs: .05 }),
  straight: P_({ hip: -.04, knee: 0, ank: 1.0, waist: -.06, sh: .05, ab: .10, el: .05 }),
  tuck: P_({ hip: 2.1, knee: 2.25, ank: .8, waist: .62, neck: .45, sh: .75, ab: .12, el: .75, legs: .03 }),
  pike: P_({ hip: 2.05, knee: 0, ank: 1.0, waist: .75, neck: .3, sh: 1.35, ab: .05, el: .05 }),
  reach: P_({ hip: .12, knee: .16, ank: .25, waist: .05, sh: 1.2, ab: .5, el: .25, legs: .06 }),
  seat: P_({ hip: 1.5, knee: .05, ank: .8, waist: .10, sh: -.35, ab: .35, el: .1 }),
  lie: P_({ hip: .35, knee: .15, ank: .7, waist: .25, neck: .3, sh: 1.0, ab: .5, el: .5 }),
  prone: P_({ hip: .02, knee: .35, ank: .8, waist: -.05, neck: -.3, sh: 1.35, ab: .7, el: 1.9 }),
  stand: P_({ hip: .06, knee: .10, ank: 0, waist: .03, sh: .3, ab: .2, el: .3, legs: .05 }),
  // spotting: the two ends of what a body does to turn slower or faster on its way to the landing, with nothing held and with the body held straight
  long: P_({ hip: -.02, knee: .04, ank: .8, waist: -.04, neck: -.1, sh: 2.75, ab: .25, el: .08, legs: .03 }),
  small: P_({ hip: 1.35, knee: 1.55, ank: .7, waist: .40, neck: .2, sh: .8, ab: .15, el: 1.0, legs: .05 }),
  longS: P_({ hip: -.04, knee: 0, ank: 1.0, waist: -.06, sh: 2.75, ab: .15, el: .05 }),
  smallS: P_({ hip: .62, knee: .12, ank: .9, waist: .35, neck: .15, sh: .35, ab: .05, el: .5 }),
  limp: P_({ hip: .5, knee: .7, ank: .5, waist: .2, sh: .9, ab: .7, el: .7, legs: .15 }),
};

// SPOTTING, on both sides of the pose asked for: u -1 long .. 0 as asked .. 1 small. Inertia over u, measured once on the real body
const mixPose = (o, key, u) => { const a = POSES[key], b = POSES[(u < 0 ? 'long' : 'small') + (key === 'straight' ? 'S' : '')], k = abs(u); for (let i = 0; i < NQ; i++) o[i] = a[i] + (b[i] - a[i]) * k; };
const SPOT = { n: 20 };
const spotTable = (g, key) => { if (SPOT[key]) return SPOT[key]; const h = new Gymnast(g.world, { bed: g.bed }), t = []; for (let i = 0; i <= SPOT.n; i++) { mixPose(h.x, key, i / SPOT.n * 2 - 1); h.toPose(); h.kin(); t.push(h.I[5]); } return SPOT[key] = t; };
// lean at the landing (degrees) he can still save on his feet, and with a stumble; between assist 0, .5 and 1
export const SAVE = { feet: [12, 20, 27], stumble: [26, 38, 48] };
const by3 = (t, a) => a < .5 ? t[0] + (t[1] - t[0]) * a * 2 : t[1] + (t[2] - t[1]) * (a * 2 - 1);

// ---------------------------------------------------------------- small maths
const qmul = (o, i, ax, ay, az, aw, bx, by, bz, bw) => {
  o[i] = aw * bx + ax * bw + ay * bz - az * by; o[i + 1] = aw * by - ax * bz + ay * bw + az * bx;
  o[i + 2] = aw * bz + ax * by - ay * bx + az * bw; o[i + 3] = aw * bw - ax * bx - ay * by - az * bz;
};
const T4 = new Float64Array(4), T3 = new Float64Array(3);
// q = exp(r) * q
const qturn = (q, i, x, y, z) => {
  const a = sqrt(x * x + y * y + z * z), s = a > 1e-9 ? sin(a / 2) / a : .5, w = cos(a / 2);
  qmul(T4, 0, x * s, y * s, z * s, w, q[i], q[i + 1], q[i + 2], q[i + 3]);
  const n = 1 / sqrt(T4[0] * T4[0] + T4[1] * T4[1] + T4[2] * T4[2] + T4[3] * T4[3]);
  q[i] = T4[0] * n; q[i + 1] = T4[1] * n; q[i + 2] = T4[2] * n; q[i + 3] = T4[3] * n;
};
// rotation vector of a * conj(b), into T3
const qdiff = (ax, ay, az, aw, bx, by, bz, bw) => {
  qmul(T4, 0, ax, ay, az, aw, -bx, -by, -bz, bw);
  const sg = T4[3] < 0 ? -1 : 1, s = sqrt(T4[0] * T4[0] + T4[1] * T4[1] + T4[2] * T4[2]);
  const k = s > 1e-9 ? sg * 2 * Math.atan2(s, abs(T4[3])) / s : 2 * sg;
  T3[0] = T4[0] * k; T3[1] = T4[1] * k; T3[2] = T4[2] * k;
};
const q2m = (q, i, m, o) => {
  const x = q[i], y = q[i + 1], z = q[i + 2], w = q[i + 3];
  m[o] = 1 - 2 * (y * y + z * z); m[o + 1] = 2 * (x * y - z * w); m[o + 2] = 2 * (x * z + y * w);
  m[o + 3] = 2 * (x * y + z * w); m[o + 4] = 1 - 2 * (x * x + z * z); m[o + 5] = 2 * (y * z - x * w);
  m[o + 6] = 2 * (x * z - y * w); m[o + 7] = 2 * (y * z + x * w); m[o + 8] = 1 - 2 * (x * x + y * y);
};
const m2q = (m, o, q, i) => {
  const a = m[o], e = m[o + 4], k = m[o + 8], t = a + e + k; let x, y, z, w, s;
  if (t > 0) { s = sqrt(t + 1) * 2; w = s / 4; x = (m[o + 7] - m[o + 5]) / s; y = (m[o + 2] - m[o + 6]) / s; z = (m[o + 3] - m[o + 1]) / s; }
  else if (a > e && a > k) { s = sqrt(1 + a - e - k) * 2; w = (m[o + 7] - m[o + 5]) / s; x = s / 4; y = (m[o + 1] + m[o + 3]) / s; z = (m[o + 2] + m[o + 6]) / s; }
  else if (e > k) { s = sqrt(1 + e - a - k) * 2; w = (m[o + 2] - m[o + 6]) / s; x = (m[o + 1] + m[o + 3]) / s; y = s / 4; z = (m[o + 5] + m[o + 7]) / s; }
  else { s = sqrt(1 + k - a - e) * 2; w = (m[o + 3] - m[o + 1]) / s; x = (m[o + 2] + m[o + 6]) / s; y = (m[o + 5] + m[o + 7]) / s; z = s / 4; }
  q[i] = x; q[i + 1] = y; q[i + 2] = z; q[i + 3] = w;
};
const RM = new Float64Array(9), AM = new Float64Array(ND * ND), LM = new Float64Array(ND * ND), Y = new Float64Array(ND), TQ = new Float64Array(NB * 4), TQ0 = new Float64Array(NB * 4);
// LM (lower) = cholesky of AM
const chol = () => {
  for (let i = 0; i < ND; i++) {
    const ii = i * ND;
    for (let j = 0; j <= i; j++) {
      const jj = j * ND; let s = AM[ii + j];
      for (let k = 0; k < j; k++) s -= LM[ii + k] * LM[jj + k];
      if (i === j) LM[ii + i] = 1 / sqrt(s > 1e-9 ? s : 1e-9); else LM[ii + j] = s * LM[jj + j];
    }
  }
};
const solve = (b, bo, x, xo) => {
  for (let i = 0; i < ND; i++) { let s = b[bo + i]; const ii = i * ND; for (let k = 0; k < i; k++) s -= LM[ii + k] * Y[k]; Y[i] = s * LM[ii + i]; }
  for (let i = ND - 1; i >= 0; i--) { let s = Y[i]; for (let k = i + 1; k < ND; k++) s -= LM[k * ND + i] * x[xo + k]; x[xo + i] = s * LM[i * ND + i]; }
};
// sheet weights: quadratic B-spline
const WX = new Float64Array(3), WZ = new Float64Array(3), GX = new Float64Array(3), GZ = new Float64Array(3);
const spline = (f, w, g) => { w[0] = .5 * (.5 - f) * (.5 - f); w[1] = .75 - f * f; w[2] = .5 * (.5 + f) * (.5 + f); g[0] = f - .5; g[1] = -2 * f; g[2] = .5 + f; };

// ---------------------------------------------------------------- the bed
export const SHEET = { m: .0125, T0: 1750, T1: 6400, s0: 1.0, edge: .40, c: .55, air: .10, mu: .9, klat: 1500, dlat: 60 };
class Bed {
  constructor({ x = 0, z = 0 } = {}) {
    Object.assign(this, { x, z, nx: BED.nx, nz: BED.nz, ax: BED.w / (BED.nx - 1), az: BED.d / (BED.nz - 1) });
    this.W = this.nz + 2; this.N = (this.nx + 2) * this.W;
    this.y = new Float64Array(this.N); this.v = new Float64Array(this.N); this.f = new Float64Array(this.N);
    this.h = new Float32Array(this.nx * this.nz); this.live = 0; this.n = 0;
    const cap = 2 * NP; this.idx = new Int32Array(cap * 9); this.w = new Float64Array(cap * 9); this.c = []; this.load = 0;
    for (let i = 0; i < cap; i++) this.c.push({ g: null, p: 0, y0: 0, y1: 0, ww: 0, J: 0, sx: 0, sz: 0 });
  }
  // height of the sheet at a place (0 is flat), as the contacts feel it; also slopes into this.gx, this.gz
  at(x, z) {
    const u = (x - this.x + BED.w / 2) / this.ax, s = (z - this.z + BED.d / 2) / this.az, i = Math.round(u), k = Math.round(s);
    if (i < 0 || k < 0 || i >= this.nx || k >= this.nz) { this.gx = this.gz = 0; return 0; }
    spline(u - i, WX, GX); spline(s - k, WZ, GZ); let h = 0, gx = 0, gz = 0;
    for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { const y = this.y[(i + a) * this.W + k + b]; h += y * WX[a] * WZ[b]; gx += y * GX[a] * WZ[b]; gz += y * WX[a] * GZ[b]; }
    this.gx = gx / this.ax; this.gz = gz / this.az; return h;
  }
  hold(g, p, x, z, y0, y1) {
    const u = (x - this.x + BED.w / 2) / this.ax, s = (z - this.z + BED.d / 2) / this.az, i = clamp(Math.round(u), 0, this.nx - 1), k = clamp(Math.round(s), 0, this.nz - 1);
    spline(clamp(u - i, -.5, .5), WX, GX); spline(clamp(s - k, -.5, .5), WZ, GZ);
    const c = this.c[this.n], o = this.n * 9; let ww = 0;
    for (let a = 0, q = 0; a < 3; a++) for (let b = 0; b < 3; b++, q++) {
      const I = i + a, K = k + b, inside = I > 0 && K > 0 && I <= this.nx && K <= this.nz, w = inside ? WX[a] * WZ[b] : 0;
      this.idx[o + q] = I * this.W + K; this.w[o + q] = w; ww += w * w;
    }
    c.g = g; c.p = p; c.y0 = y0 - BED.y; c.y1 = y1 - BED.y; c.ww = ww; c.J = 0; this.n++;
  }
  step(dt) {
    const n = this.n; if (!n && this.live <= 0) return;
    this.live = n ? 3 : this.live - dt;
    const { y, v, f, W, N, nx, nz, idx, w } = this, d = dt / SUB, { T0, T1, s0, edge, c: cd, air, m } = SHEET, dT = T1 - T0, ia = 1 / (this.ax * this.ax), iz = 1 / (this.az * this.az), dTs = dT * s0, dm = d / m, keep = 1 - air * d;
    for (let s = 0; s < SUB; s++) {
      // links along x, row by row (the first and last hang in the springs)
      f.fill(0);
      for (let i = 0; i <= nx; i++) {
        const e = i === 0 || i === nx ? edge : 1, t0 = T1 * e, t1 = -dT * s0 * e, ce = cd * e;
        for (let p = i * W + 1, end = p + nz; p < end; p++) { const o = p + W, dy = y[o] - y[p], t = (t0 + t1 / (dy * dy * ia + s0)) * dy + ce * (v[o] - v[p]); f[p] += t; f[o] -= t; }
      }
      // links along z; then the speeds
      for (let i = 1; i <= nx; i++) {
        const p0 = i * W, end = p0 + nz; let yp = y[p0 + 1], vp = v[p0 + 1], left = edge * ((T1 - dTs / (yp * yp * iz + s0)) * yp + cd * vp);
        for (let p = p0 + 1; p < end; p++) { const yo = y[p + 1], vo = v[p + 1], dy = yo - yp, t = (T1 - dTs / (dy * dy * iz + s0)) * dy + cd * (vo - vp); v[p] = vp * keep + (f[p] + t - left - (yp < -.92 ? 5000 * (yp + .92) : 0)) * dm;     // (a stiffer bed near the ground)
          left = t; yp = yo; vp = vo; }
        v[end] = vp * keep + (f[end] - edge * ((T1 - dTs / (yp * yp * iz + s0)) * yp + cd * vp) - left) * dm;
      }
      if (n) {
        const r = (s + 1) / SUB, im = 1 / m;
        for (let c = 0; c < n; c++) this.c[c].l = 0;
        for (let it = 0; it < 3; it++) for (let c = 0; c < n; c++) {
          const K = this.c[c], o = c * 9; let hs = 0, vs = 0;
          for (let q = 0; q < 9; q++) { const a = idx[o + q], ww = w[o + q]; hs += ww * y[a]; vs += ww * v[a]; }
          const vt = max((K.y0 + (K.y1 - K.y0) * r - hs) / d, -30), l0 = K.l;
          K.l = min(0, l0 + (vt - vs) / (K.ww * im)); const dl = (K.l - l0) * im;
          if (dl) for (let q = 0; q < 9; q++) v[idx[o + q]] += dl * w[o + q];
        }
        for (let c = 0; c < n; c++) this.c[c].J -= this.c[c].l;
      }
      for (let i = 1; i <= nx; i++) for (let a = i * W + 1, e = a + nz; a < e; a++) y[a] += v[a] * d;
    }
    for (let c = 0; c < n; c++) {                       // slope under each held point
      const K = this.c[c], o = c * 9, g = K.g; this.at(g.pw[K.p * 3], g.pw[K.p * 3 + 2]); K.sx = clamp(this.gx, -.7, .7); K.sz = clamp(this.gz, -.7, .7);
    }
  }
  energy() {
    const { y, v, W, nx, nz } = this, { T0, T1, s0, edge, m } = SHEET, a2 = this.ax * this.ax, U = dy => { const q = dy * dy / a2; return a2 / 2 * (T0 * q + (T1 - T0) * (q - s0 * Math.log(1 + q / s0))); };
    let e = 0;
    for (let i = 0; i <= nx; i++) for (let k = 0; k <= nz; k++) {
      const a = i * W + k; e += .5 * m * v[a] * v[a];
      if (k) e += U(y[a + W] - y[a]) * (i === 0 || i === nx ? edge : 1); if (i) e += U(y[a + 1] - y[a]) * (k === 0 || k === nz ? edge : 1);
    }
    return e;
  }
  draw() { for (let i = 0, o = 0; i < this.nx; i++) for (let k = 0; k < this.nz; k++) this.h[o++] = this.y[(i + 1) * this.W + k + 1]; }
}

// ---------------------------------------------------------------- the gymnast
const MAXR = 3 * NP;
const SEGN = ['pelvis', 'chest', 'head', 'armUL', 'armLL', 'armUR', 'armLR', 'handL', 'handR', 'legUL', 'legLL', 'footL', 'legUR', 'legLR', 'footR'];
const SEGB = [0, 1, 2, 3, 4, 5, 6, 4, 6, 7, 8, 9, 10, 11, 12];

export class Gymnast {
  constructor(world, { bed = 0, assist = 1, skill = {}, mass = 60, id = 0, place = null } = {}) {
    this.place = place; this.best = new Float64Array(8); this.touchT = this.touchT1 = -9; this.vTouch1 = 0; this.boost = 0;
    this.world = world; this.bed = bed; this.assist = assist; this.id = id; this.mass = mass;
    this.skill = Object.assign({ height: 1, spin: 1, twist: 1, landing: 1 }, skill);
    this.input = { push: false, tuck: false, pike: false, straight: false, lean: 0, twist: 0, reset: false };
    this.m = Float64Array.from(MSH, s => s * mass);
    const F = n => new Float64Array(n);
    this.c = F(3); this.P = F(3); this.H = F(3); this.Q = F(NB * 4); this.ang = F(NB); this.qd = F(ND);
    this.R = F(NB * 9); this.p = F(NB * 3); this.cm = F(NB * 3); this.Ib = F(NB * 10); this.Ic = F(NB * 10); this.S = F(ND * 6); this.F = F(ND * 6);
    this.I = F(6); this.Ii = F(6); this.w = F(3); this.r0 = F(3);
    this.pw = F(NP * 3); this.p0 = F(NP * 3); this.fn = F(NP); this.ff = F(NP * 3); this.sl = F(NP * 2); this.tie = F(NP * 2); this.on = new Uint8Array(NP); this.side = new Uint8Array(NP).fill(1);
    this.hard = new Uint8Array(NP);
    this.x = F(NQ); this.xv = F(NQ); this.xt = F(NQ); this.xs = F(NQ); this.su = 0; this.saved = 0; this.goalPart = -1; this.stumble = false; this.err = F(ND); this.qt = F(ND); this.kp = F(ND); this.kd = F(ND); this.tm = F(ND); this.kl = F(ND); this.el = F(ND);
    this.rhs = F(ND); this.nqd = F(ND); this.W = F(6); this.vb = F(NB * 6); this.ab = F(NB * 6); this.fb = F(NB * 6);
    this.rd = F(MAXR * 3); this.rx = F(MAXR * 3); this.ri = F(MAXR * 3); this.rg = F(MAXR * ND); this.ry = F(MAXR * ND); this.re = F(MAXR); this.rl = F(MAXR); this.rb = F(MAXR); this.rs = F(MAXR); this.rk = new Int32Array(MAXR); this.rp = new Int32Array(MAXR);
    this.seg = SEGN.map(name => ({ name, p: [0, 0, 0], q: [0, 0, 0, 1] }));
    this.info = { phase: 'bed', part: 'feet', flight: 0, height: 0, som: 0, twist: 0, tilt: 0, spin: 0, lean: 0, L: [0, 0, 0], energy: 0, centre: [0, 0], shape: 'loose', left: 0, load: 0, depth: 0, charge: 0, face: 1 };
    this.puppet = false; this.stand();
  }
  // where he belongs: the middle of his bed, or a place of his own on it (gym.place = { x, z }); centring and R bring him there
  get home() { return this.place || this.world.beds[this.bed]; }
  // put him on his feet, at rest, a little above the bed
  stand(x = this.home.x, z = this.home.z, drop = .25) {
    this.Q.fill(0); for (let b = 0; b < NB; b++) this.Q[b * 4 + 3] = 1;
    this.P.fill(0); this.H.fill(0); this.qd.fill(0); this.xv.fill(0); this.x.set(POSES.stand); this.toPose(); this.kin();
    this.c[0] = x; this.c[2] = z; this.c[1] = BED.y + drop - this.low(); this.fresh(); this.side.fill(1); this.phase = 'air'; this.part = 'feet'; this.points(); this.report();
  }
  fresh() {
    Object.assign(this, { tBed: 0, tAir: 0, tOff: 0, flight: 0, som: 0, som0: 0, psi: 0, psi0: 0, Ht: 0, charge: 0, pushT: -1, pushQ: 0, pushed: false, wasPush: false, tapBase: this.input.twist, want: 0, pend: 0, downT: 0, rise: 0, N: 0, vTouch: 0, vOff: 0, depth: 0, peak: 0, bow: 0, comV: 0, told: false, phi: null, tiltHelp: 0, limp: 0, hit: -1, topY: 0, lastFlight: .8, gone: 0, dead: false, su: 0, saved: 0, save: 0, fee: 0, stumble: false, goalPart: -1, lastGoal: -1 });
    this.fn.fill(0); this.ff.fill(0); this.tie.fill(0); this.on.fill(0); this.hard.fill(0); this.shape = 'loose';
  }
  low() { let y = 9; for (let i = 0; i < 4; i++) { const b = PB[i], o = b * 9, R = this.R; y = min(y, this.p[b * 3 + 1] + R[o + 3] * PLOC[i * 3] + R[o + 4] * PLOC[i * 3 + 1] - PR[i]); } return y; }

  // joint rotations straight from the pose numbers (no dynamics)
  toPose() { this.quats(this.x, this.Q); for (let b = 1; b < NB; b++) if (NDOF[b] === 1) this.ang[b] = this.hinge(b, this.x); }
  hinge(b, x) { return b === 4 || b === 6 ? x[EL] : b === 8 || b === 11 ? -x[KNEE] : -x[ANK] + (this.flat || 0); }
  quats(x, Q) {
    const zxy = (b, z, xx, y) => {                       // Rz * Rx * Ry
      const cz = cos(z / 2), sz = sin(z / 2), cx = cos(xx / 2), sx = sin(xx / 2), cy = cos(y / 2), sy = sin(y / 2);
      const ax = cz * sx, ay = sz * sx, az = sz * cx, aw = cz * cx, o = b * 4;
      Q[o] = ax * cy - az * sy; Q[o + 1] = aw * sy + ay * cy; Q[o + 2] = az * cy + ax * sy; Q[o + 3] = aw * cy - ay * sy;
    };
    const s = x[ASYM], up = 2.5;
    zxy(1, -x[WAIST], x[SIDE], x[TURN]); zxy(2, -x[NECK], 0, 0);
    zxy(3, x[SH] * (1 - max(0, s)), x[AB] + max(0, s) * up, 0); zxy(5, x[SH] * (1 - max(0, -s)), -x[AB] - max(0, -s) * up, 0);
    zxy(7, x[HIP], x[SPLIT] + x[HSIDE], 0); zxy(10, x[HIP], -x[SPLIT] + x[HSIDE], 0);
    for (const b of [4, 6, 8, 9, 11, 12]) { const a = this.hinge(b, x) / 2, o = b * 4; Q[o] = Q[o + 1] = 0; Q[o + 2] = sin(a); Q[o + 3] = cos(a); }
  }

  // shape and place -> everything about it: segment frames about the centre of mass, inertia, momentum maps
  kin() {
    const { R, p, cm, Q, m, Ib, Ic, S, F } = this, M = this.mass;
    q2m(Q, 0, R, 0); p[0] = p[1] = p[2] = 0;
    for (let b = 1; b < NB; b++) {
      const a = PAR[b], A = a * 9, o = b * 9, ox = OFF[b * 3], oy = OFF[b * 3 + 1], oz = OFF[b * 3 + 2]; q2m(Q, b * 4, RM, 0);
      for (let i = 0; i < 9; i += 3) {
        const x = R[A + i], y = R[A + i + 1], z = R[A + i + 2];
        R[o + i] = x * RM[0] + y * RM[3] + z * RM[6]; R[o + i + 1] = x * RM[1] + y * RM[4] + z * RM[7]; R[o + i + 2] = x * RM[2] + y * RM[5] + z * RM[8];
        p[b * 3 + i / 3] = p[a * 3 + i / 3] + x * ox + y * oy + z * oz;
      }
    }
    let gx = 0, gy = 0, gz = 0;
    for (let b = 0; b < NB; b++) {
      const o = b * 9, t = b * 3, lx = LC[t], ly = LC[t + 1], lz = LC[t + 2];
      cm[t] = p[t] + R[o] * lx + R[o + 1] * ly + R[o + 2] * lz; cm[t + 1] = p[t + 1] + R[o + 3] * lx + R[o + 4] * ly + R[o + 5] * lz; cm[t + 2] = p[t + 2] + R[o + 6] * lx + R[o + 7] * ly + R[o + 8] * lz;
      gx += m[b] * cm[t]; gy += m[b] * cm[t + 1]; gz += m[b] * cm[t + 2];
    }
    gx /= M; gy /= M; gz /= M;
    for (let b = 0; b < NB; b++) {
      const o = b * 9, t = b * 3, q = b * 10; p[t] -= gx; p[t + 1] -= gy; p[t + 2] -= gz;
      const x = cm[t] -= gx, y = cm[t + 1] -= gy, z = cm[t + 2] -= gz, mb = m[b], A = mb * BOX[t], Bb = mb * BOX[t + 1], C = mb * BOX[t + 2];
      const a = R[o], b1 = R[o + 1], c = R[o + 2], d = R[o + 3], e = R[o + 4], f = R[o + 5], g = R[o + 6], h = R[o + 7], k = R[o + 8];
      Ib[q] = mb; Ib[q + 1] = mb * x; Ib[q + 2] = mb * y; Ib[q + 3] = mb * z;
      Ib[q + 4] = A * a * a + Bb * b1 * b1 + C * c * c + mb * (y * y + z * z); Ib[q + 5] = A * a * d + Bb * b1 * e + C * c * f - mb * x * y; Ib[q + 6] = A * a * g + Bb * b1 * h + C * c * k - mb * x * z;
      Ib[q + 7] = A * d * d + Bb * e * e + C * f * f + mb * (x * x + z * z); Ib[q + 8] = A * d * g + Bb * e * h + C * f * k - mb * y * z; Ib[q + 9] = A * g * g + Bb * h * h + C * k * k + mb * (x * x + y * y);
    }
    Ic.set(Ib);
    for (let b = NB - 1; b > 0; b--) { const o = b * 10, a = PAR[b] * 10; for (let i = 0; i < 10; i++) Ic[a + i] += Ic[o + i]; }
    for (let j = 0; j < ND; j++) {
      const b = DBODY[j], A = PAR[b] * 9, ax = NDOF[b] === 3 ? j - DOF0[b] : 2, o = j * 6, q = b * 10, t = b * 3;
      const x = R[A + ax], y = R[A + 3 + ax], z = R[A + 6 + ax], px = p[t], py = p[t + 1], pz = p[t + 2];
      const u = py * z - pz * y, v = pz * x - px * z, w = px * y - py * x, mm = Ic[q], hx = Ic[q + 1], hy = Ic[q + 2], hz = Ic[q + 3];
      S[o] = x; S[o + 1] = y; S[o + 2] = z; S[o + 3] = u; S[o + 4] = v; S[o + 5] = w;
      F[o] = Ic[q + 4] * x + Ic[q + 5] * y + Ic[q + 6] * z + hy * w - hz * v; F[o + 1] = Ic[q + 5] * x + Ic[q + 7] * y + Ic[q + 8] * z + hz * u - hx * w; F[o + 2] = Ic[q + 6] * x + Ic[q + 8] * y + Ic[q + 9] * z + hx * v - hy * u;
      F[o + 3] = mm * u + y * hz - z * hy; F[o + 4] = mm * v + z * hx - x * hz; F[o + 5] = mm * w + x * hy - y * hx;
    }
    const I = this.I, V = this.Ii; for (let i = 0; i < 6; i++) I[i] = Ic[4 + i];
    const [a, b, c, d, e, f] = I, A = d * f - e * e, Bb = c * e - b * f, C = b * e - c * d, D = 1 / (a * A + b * Bb + c * C);
    V[0] = A * D; V[1] = Bb * D; V[2] = C * D; V[3] = (a * f - c * c) * D; V[4] = (b * c - a * e) * D; V[5] = (a * d - b * b) * D;
  }
  // root turning speed from H, shape and joint speeds
  omega(H, qd, w) {
    const { F, Ii: V } = this; let x = H[0], y = H[1], z = H[2];
    for (let j = 0, o = 0; j < ND; j++, o += 6) { const q = qd[j]; x -= F[o] * q; y -= F[o + 1] * q; z -= F[o + 2] * q; }
    w[0] = V[0] * x + V[1] * y + V[2] * z; w[1] = V[1] * x + V[3] * y + V[4] * z; w[2] = V[2] * x + V[4] * y + V[5] * z;
  }
  points() {
    const { R, p, pw, c } = this;
    for (let i = 0; i < NP; i++) {
      const b = PB[i], o = b * 9, t = b * 3, k = i * 3, x = PLOC[k], y = PLOC[k + 1], z = PLOC[k + 2];
      pw[k] = c[0] + p[t] + R[o] * x + R[o + 1] * y + R[o + 2] * z; pw[k + 1] = c[1] + p[t + 1] + R[o + 3] * x + R[o + 4] * y + R[o + 5] * z; pw[k + 2] = c[2] + p[t + 2] + R[o + 6] * x + R[o + 7] * y + R[o + 8] * z;
    }
  }

  // ------------------------------------------------------------ what he wants: pose, stance, twist
  brain(dt) {
    const I = this.input, xt = this.xt, { R, info } = this, near = this.phase;
    const ux = R[1], uy = R[4], uz = R[7];                                   // hips' up
    this.stance = false; this.W.fill(0); this.flat = 0; let soft = 1, stiffLeg = 1;
    if (I.twist !== this.seen) { if (this.seen !== undefined && this.phase !== 'down') this.want += clamp(I.twist - this.seen, -4, 4); this.seen = I.twist; }
    if (this.phase === 'down') {
      xt.set(POSES.limp); soft = .035; if (this.limp > 0) this.limp -= dt;
    } else if (this.phase === 'air') {
      const T = this.timeLeft(), key = I.tuck ? 'tuck' : I.pike ? 'pike' : I.straight ? 'straight' : 'loose';
      this.shape = key; this.left = T; xt.set(POSES[key]);
      const s = Math.sign(this.H[2]) || 1, along = clamp(I.lean * -s, -1, 1) * min(1, abs(this.H[2]) / 6);
      // a small lean: arms and head closer (with the turn) or wider (against it)
      this.bow += clamp(clamp(along + this.auto(T), -1, 1) - this.bow, -6 * dt, 6 * dt); const w = this.bow;
      if (key === 'tuck') { xt[HIP] += .14 * w; xt[WAIST] += .10 * w; xt[KNEE] += .1 * w; xt[AB] -= .1 * w; if (w < 0) { xt[SH] -= .3 * w; xt[AB] -= .5 * w; } }
      else if (key === 'pike') { xt[HIP] += .12 * w; xt[WAIST] += .1 * w; if (w < 0) xt[SH] -= .7 * w; }
      else { if (w < 0) { xt[SH] -= .4 * w; xt[AB] -= 1.1 * w; } else { xt[AB] *= 1 - .8 * w; xt[SH] *= 1 - .6 * w; } }
      this.steerEnd(T, key, dt);
      const up = uy > .55, twisting = abs(this.want * PI + this.psi0 - this.psi) > .35;
      this.calm = this.zest < .45 && !I.push && !I.lean;                                   // nearly at rest: come to a stand, no pumping with the legs
      if (this.calm && key === 'loose' && up) { xt.set(POSES.reach); xt[KNEE] = .5; xt[HIP] = .28; this.aim(.6); xt[ANK] = -.2; }
      else if (key === 'loose' && this.P[1] < 0 && T < .34) { if (this.goalPart >= 0) { const s = clamp((.30 - T) / .16, 0, 1); for (let i = 0; i < NQ; i++) this.xs[i] = xt[i]; this.prepare(T, uy); for (let i = 0; i < NQ; i++) xt[i] = this.xs[i] + (xt[i] - this.xs[i]) * s; } else this.prepare(T, uy); }
      if (key === 'pike' && this.P[1] < 0 && T < .30 && up && abs(this.H[2]) < 14) { xt.set(POSES.seat); this.sit = 1; const e = Math.atan2(-R[1], R[4]) - .22 * (R[8] >= 0 ? 1 : -1); this.turnBody(0, 0, 1, clamp(-e * 9, -2.6, 2.6) * dt); } else this.sit = 0;                // pike held to the bed: sit
      if (key === 'tuck' && this.P[1] < 0 && T < .16 && up) { xt.set(POSES.reach); xt[KNEE] = 1.4; xt[HIP] = .9; this.aim(.7); }   // tuck held to the bed: a crouched landing, height gone
      if (key === 'straight' && this.P[1] < 0 && T < .2 && up) { xt[ANK] = .25; this.aim(.6); }
      // ASSIST 4b: without a somersault he keeps himself upright by circling his arms (given as a slow turn, at most 28 degrees a second)
      if (this.assist && uy > .5 && !twisting) this.turnBody(1, 0, 0, clamp(-uz * 3 - this.H[0] / this.I[0], -.35, .35) * this.assist * dt);
      if (!I.lean && uy > .3 && (this.saved || this.assist && abs(this.H[2]) < 12 && uy > .5)) { const e = this.axis() + clamp(this.H[2] / this.I[5], -2, 2) * T, m = .5 * this.assist + 1.6 * this.saved; this.turnBody(0, 0, 1, clamp(-e * 3 * max(this.assist, this.saved), -m, m) * dt); }
      this.twister(dt, T, twisting);
    } else {
      this.onBed(dt); if (this.checking) stiffLeg = .5; else if (this.calm && !I.push && !this.charge) stiffLeg = .35;
    }
    // the pose moves towards what is asked, with limited speed and quickness
    for (let i = 0; i < NQ; i++) {
      const d = xt[i] - this.x[i], push = i === KNEE && d < 0 && this.phase === 'bed', hs = 1 + .5 * (this.skill.height - 1), vmax = push ? LEGS_.ext * hs : VMAX[i], am = push ? LEGS_.am * hs : AMAX[i], a = abs(d), v = Math.sign(d) * min(vmax, a * 24, sqrt(1.2 * am * a));
      this.xv[i] += clamp(v - this.xv[i], -am * dt, am * dt); this.x[i] += this.xv[i] * dt;
    }
    this.muscles(soft, stiffLeg);
  }
  // SPOTTING. No momentum is added: with nothing held (or the body held straight) the last part of a somersault is steered by
  // shape alone, longer to turn slower, smaller to turn faster, towards his feet, or else his back or front, never his head.
  // How far he may leave the pose asked for: `assist`. Left or right held, tuck and pike: the player's word counts.
  steerEnd(T, key, dt) {
    const { R, H, xt } = this, Hz = H[2]; this.goalPart = -1;
    if (!(this.assist > 0) || key === 'tuck' || key === 'pike' || this.input.lean || this.calm || abs(Hz) < 5 || T > (key === 'straight' ? 1.1 : .8) || this.tAir < .1 || abs(this.want * PI + this.psi0 - this.psi) > .35) { this.su = (this.su || 0) * (1 - min(1, 8 * dt)); if (abs(this.su) < .02 || key === 'tuck' || key === 'pike') return; mixPose(this.xs, key, this.su); for (let i = 0; i < NQ; i++) if (i !== ASYM) xt[i] = this.xs[i]; return; }
    const t = spotTable(this, key), d = Math.sign(Hz), h = abs(Hz) * 60 / this.mass, n = SPOT.n, face = R[8] >= 0 ? 1 : -1, now = this.axis() * d, w = abs(this.w[2]), ta = min(T, .06), tb = max(0, T - ta), r = i => w * ta + h / t[i] * tb;
    // turn still to come for feet, back and front; what lies between long and small
    const lo = r(Math.round((1 - this.assist) * n / 2)), hi = r(Math.round((1 + this.assist) * n / 2)); let best = 1e9, need = 0, part = 0;
    for (const [p, a] of [[0, 0], [BACK, face * PI / 2], [FRONT, -face * PI / 2]]) for (let k = -1; k < 2; k++) {
      const e = wrap(a * d - now) + k * 2 * PI; if (e < -.7) continue; const miss = max(0, lo - e, e - hi), cost = p ? .55 + max(0, miss - .3) * 3 : miss; if (cost - (this.lastGoal === p ? .15 : 0) < best) { best = cost - (this.lastGoal === p ? .15 : 0); need = e; part = p; }
    }
    this.lastGoal = this.goalPart = part; let u = 0, b = 1e9; for (let i = 0; i <= n; i++) { const e = abs(r(i) - need), v = i / n * 2 - 1; if (e < b - 1e-9 && abs(v) <= this.assist + 1e-9) { b = e; u = v; } }
    this.su = (this.su || 0) + clamp(u - (this.su || 0), -9 * dt, 9 * dt); mixPose(this.xs, key, this.su); for (let i = 0; i < NQ; i++) xt[i] = this.xs[i];
    // ASSIST 4e: head first would be the way in: rolls his shoulders under (a slow turn, H untouched)
    if (part && b > .25 && T < .45) this.turnBody(0, 0, 1, Math.sign(need - r(Math.round((u + 1) * n / 2))) * d * 1.4 * this.assist * dt);
  }
  // how high he bounces, told as the flight the same speed would give on Earth
  get zest() { return this.lastFlight * this.world.gravity / G; }
  timeLeft(foot = .93) { const g = this.world.gravity, h = this.c[1] - (BED.y + foot), v = this.P[1] / this.mass; return h <= 0 && v < 0 ? 0 : (v + sqrt(max(0, v * v + 2 * g * h))) / g; }
  // hips so that the legs reach under the centre of mass; k: how far he can correct
  aim(k, lead = 0) {
    const { R, p, xt, P } = this, bx = R[1], by = R[4], bz = R[7], pitch = Math.atan2(R[3], by) + (this.phase === 'air' ? clamp(this.w[2] * (R[8] >= 0 ? 1 : -1) * min(this.left, .09), -.6, .6) : 0);      // (where the hips will be when he gets there)
   
    const fx = R[0], fz = R[6], n = 1 / (sqrt(fx * fx + fz * fz) + 1e-6);                       // his forward, flat
    const h = this.home, ox = clamp((this.c[0] - h.x) * STEER.k + P[0] / this.mass * STEER.v, -STEER.m, STEER.m), oz = clamp((this.c[2] - h.z) * STEER.k + P[2] / this.mass * STEER.v, -STEER.m, STEER.m);   // steering home: feet a little further out than he is
    const dx = -(p[0] * fx + p[2] * fz) * n + (ox * fx + oz * fz) * n, v = (P[0] * fx + P[2] * fz) * n / this.mass, dz = -(p[0] * R[2] + p[2] * R[8]);
    const leg = clamp(Math.atan2(dx - .055 + v * lead, .84), -.6, .6);
    if (by > .3) { xt[HIP] = clamp(leg - pitch + xt[KNEE] * .48, xt[HIP] - k, xt[HIP] + k); xt[HSIDE] = clamp(-Math.atan2(dz + lead * (P[0] * R[2] + P[2] * R[8]) / this.mass, .84) - Math.asin(clamp(-R[5], -1, 1)), -.6 * k, .6 * k); }
  }
  // the last third of a second before landing with nothing held: get ready for what comes first
  prepare(T, uy) {
    const { xt, R, H } = this, face = R[8] >= 0 ? 1 : -1, w = H[2] / this.I[5], a = Math.atan2(-R[1], R[4]) + w * T * .9, lean = wrap(a) * face;   // lean at touch, back positive
    const k = .35 + .45 * this.assist, gp = this.goalPart; this.expect = lean;
    if (gp === 0 && abs(lean) < 1.3 || gp < 0 && abs(lean) < .7 + .15 * this.assist) { xt.set(POSES.reach); xt[KNEE] = LEGS_.flex; xt[HIP] = LEGS_.flex / 2 + .03; this.aim(k); xt[ANK] = clamp(Math.atan2(R[3], uy) + xt[HIP] - LEGS_.flex, -.55, .3); }
    else if (lean > 0 && lean < 2.4) xt.set(POSES.lie);
    else if (lean < 0 && lean > -2.4) xt.set(POSES.prone);
    else { xt.set(POSES.tuck); xt[SH] = 2.4; xt[EL] = 1.8; }                                 // head first: cover up
  }
  // lean of the whole body in the x-y plane (its long axis of inertia), anticlockwise positive
  axis() {
    const I = this.I, p = Math.atan2(-this.R[1], this.R[4]); if (I[5] < 5.2) return p;
    return p + clamp(wrap((.5 * Math.atan2(2 * I[1], I[0] - I[3]) - p) * 2) / 2, -.6, .6);
  }
  // ASSIST 4: with nothing pressed he opens or closes a little by himself to arrive upright (shape only)
  auto(T) {
    if (!this.assist || this.goalPart >= 0 || this.input.lean || abs(this.H[2]) < 8 || T > .7) return 0;
    const w = this.H[2] / this.I[5], a = wrap(Math.atan2(-this.R[1], this.R[4]) + w * T); if (abs(a) > .9) return 0;
    return clamp(-a * Math.sign(w) * 2.5, -1, 1) * this.assist * .8;
  }
  // tilt the body so that part of the somersault becomes twist; take the tilt out when the asked half twists are done
  twister(dt, T, twisting) {
    const { R, H, I, xt } = this, Hz = H[2], goal = this.psi0 + this.want * PI, e = goal - this.psi, I3 = this.I3(), Iz = I[5];
    const gain = 1 / I3 - 1 / Iz, tilt = Math.asin(clamp(R[7], -1, 1)), vmax = 13 * this.skill.twist, cp = cos(this.psi), sp = sin(this.psi);
    let rate = clamp(e * 7.5, -vmax, vmax); const dir = Hz >= 0 ? 1 : -1;
    this.cat = 0;
    if (abs(Hz) * gain > 9) {
      const tg = Math.asin(clamp(rate / (Hz * gain), -TILT, TILT)), d = tg - tilt;
      // arms: raising the left turns the body the other way about its front axis (0.11 rad per arm)
      if (twisting || abs(d) > .02) this.armT = clamp((this.armT || 0) - d * cp * 26 * dt * 6, -1, 1); else this.armT *= 1 - 3 * dt;
      // ASSIST 2: what the arms do not reach in time
      const h = this.noHelp ? 0 : clamp(d * 9, -2.4, 2.4) * dt * (twisting || abs(tilt) > .01 ? 1 : 0); this.turnBody(cos(this.phiN), sin(this.phiN), 0, h); this.tiltHelp += abs(h);
    } else {
      this.armT = clamp(e * 1.2, -.6, .6);
      // ASSIST 3: a cat turn; real ones exist (hips circle), ours is given
      if (twisting || abs(e) > .02) { const r = clamp(e * 9, -7.5, 7.5) * dt; this.turnBody(R[1], R[4], R[7], r); this.cat = r / dt; }
      const d = clamp(-tilt * 6, -1, 1) * dt; if (abs(Hz) < 8 || !twisting) this.turnBody(cos(this.phiN || 0), sin(this.phiN || 0), 0, d);
    }
    if (twisting) { const o = this.shape === 'tuck' || this.shape === 'pike'; if (o) { xt[HIP] *= .72; xt[KNEE] *= .8; xt[WAIST] *= .5; } xt[SH] = .2; xt[AB] = .05; xt[EL] = 1.6; xt[SPLIT] = 0; }
    if (abs(this.armT) > .02) xt[ASYM] = this.armT;
  }
  I3() { const { I, R } = this, x = R[1], y = R[4], z = R[7]; return I[0] * x * x + I[3] * y * y + I[5] * z * z + 2 * (I[1] * x * y + I[2] * x * z + I[4] * y * z); }
  // turn the whole body about its centre of mass; momentum stays
  turnBody(x, y, z, a) { if (a) { qturn(this.Q, 0, x * a, y * a, z * a); this.dirty = true; } }

  onBed(dt) {
    const { R, xt, P, H, input: I, info } = this, part = this.partNow(), N = this.N, M = this.mass, v = P[1] / M, uy = R[4], sk = this.skill;
    this.checking = false; this.shape = I.tuck ? 'tuck' : I.pike ? 'pike' : I.straight ? 'straight' : 'loose';
    const lean = I.lean;
    // charge: how long left or right was held on this bounce
    if (lean) this.charge = clamp(this.charge - lean * dt / LOAD.t, -1, 1);
    const cap = (LOAD.a + LOAD.b * clamp(this.zest, .5, 2.1)) * clamp(this.zest / .6, .05, 1) * sqrt(this.world.gravity / G) * sk.spin, HT = this.charge * cap;
    if (this.save && this.stumble && (part === FEET || part === KNEES)) {                                          // caught himself: down on bent legs with the hands out, then up
      xt.set(POSES.reach); xt[KNEE] = 1.55; xt[HIP] = 1.25; xt[WAIST] = .35; this.aim(.7, .05); xt[ANK] = clamp(Math.atan2(R[3], uy) + this.x[HIP] - this.x[KNEE], -.6, .5); if (v > 0) { xt[KNEE] = .8; xt[HIP] = .5; }
    } else if (part === FEET || part === KNEES) {
      xt.set(POSES.stand); xt[KNEE] = LEGS_.flex * (this.pushed || !I.push && !this.pushed && this.calm ? 1 : 1 + .22 * (sk.height - 1)); xt[ANK] = .05; xt[SH] = .9; xt[AB] = .45; xt[EL] = .5;
      if (I.push && !this.pushed && (!this.held || this.tBed > .03)) {                       // held since the air: starts a little after the touch, early and weak
        this.pushed = true; this.pushT = this.tBed; this.world.say(this, 'push', { q: this.pushQuality() }); }
      if (this.pushed) { xt[KNEE] = LEGS_.rest * (1 - this.pushQ); const q = this.pushQ; xt[SH] = 1.5 + q; xt[AB] = .4 - .15 * q; xt[EL] = .4 - .3 * q; xt[WAIST] = .03 - .05 * q; }
      else if (v > 0 && !I.tuck) { xt[KNEE] = LEGS_.rest; xt[SH] = 1.4; }
      if (this.calm && !this.pushed) { xt[KNEE] = .5; xt[SH] = .5; }
      if (I.tuck && !this.pushed) { this.checking = true; xt[KNEE] = 1.25; xt[WAIST] = .1; }
      xt[HIP] = .5 * xt[KNEE] + .06; this.aim(this.checking ? .4 : .55, .05);
      if (this.pushed && !this.charge) xt[WAIST] = -.04;
      if (this.charge) xt[WAIST] += clamp(-this.charge * (R[8] >= 0 ? 1 : -1) * .3, -.3, .3);
      xt[ANK] = clamp(Math.atan2(R[3], uy) + this.x[HIP] - this.x[KNEE], -.55, .5) + (this.pushed && v > 0 ? .35 * this.pushQ : 0);      // soles flat, then off the toes
    } else if (part === SEAT || part === LEGS) { xt.set(POSES.seat); if (v > .5) xt[HIP] = 1.25; }
    else if (part === BACK) { xt.set(POSES.lie); if (v > 0) xt[HIP] = 1.0 - (this.pushed ? .8 : .4); }
    else { xt.set(POSES.prone); }
    if (I.push && !this.pushed && part !== FEET && part !== KNEES) { this.pushed = true; this.world.say(this, 'push', { q: this.pushQuality() }); }
    if (!this.told) return;
    if (!this.charge && !this.stumble && this.part === 'feet' && !this.calm) this.totter();
    this.balance(dt, HT, part);
  }
  // the landing skill (1 .. 1.6): how crooked a landing he can save
  get sure() { return clamp(this.skill.landing || 1, .7, 1.6); }
  // going over although he landed well enough: the save starts, or grows
  totter() { const a = abs(this.axis() + this.w[2] * .05) * 57.3, lf = by3(SAVE.feet, this.assist) * this.sure; if (a > .45 * lf) this.save = max(this.save, clamp((a - 6) / (lf - 6), 0, 1)); }
  // how full the push is: held since the air is half-hearted; pressed near the bottom of the bed is full (about 0.13 s wide)
  pushQuality() {
    const r = this.vup / max(1, -this.vTouch), q = this.held ? LEGS_.held + .7 * clamp((4.9 + this.vTouch) / 1.9, 0, 1) : r < -.75 ? .5 + 2 * max(0, 1 + r) : r > .12 ? max(0, 1 - (r - .12) * 1.8) : 1; return this.pushQ = clamp(q, 0, 1);
  }
  partNow() {
    const s = this.sum || (this.sum = new Float64Array(8)); s.fill(0); for (let i = 0; i < NP; i++) s[PPART[i]] += this.fn[i];
    if (this.told && this.tBed < .55 && this.part !== 'feet' && this.part !== 'knees') return PARTS.indexOf(this.part);       // what he landed on, he leaves from
    if (this.R[4] > .5 && s[FEET] > 0 && s[SEAT] < s[FEET]) return FEET;
    let b = this.lastPart || 0, m = 60; for (let i = 0; i < 8; i++) if (i !== LEGS && i !== HANDS && s[i] > m) { m = s[i]; b = i; }
    if (this.R[4] < .5 && b === FEET && this.fn[0] + this.fn[2] > 0 && s[SEAT] + s[BACK] > 0) b = s[BACK] > s[SEAT] ? BACK : SEAT;
    return this.lastPart = b;
  }
  // ASSIST 1: he moves the pressure under him. The moment about the centre of mass he asks for is limited by where the
  // bed can press: inside the outline of the points that touch. Turning about the up axis: by friction.
  balance(dt, HT, part) {
    const { H, W, R, I, fn, pw, c, ff } = this, N = this.N; if (N < 40) return;
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, cx = 0, cz = 0, tx = 0, ty = 0, tz = 0;
    for (let i = 0; i < NP; i++) if (fn[i] > 0) {
      const k = i * 3, x = pw[k] - c[0], y = pw[k + 1] - c[1], z = pw[k + 2] - c[2]; x0 = min(x0, x); x1 = max(x1, x); z0 = min(z0, z); z1 = max(z1, z); cx += fn[i] * x; cz += fn[i] * z;
      const a = ff[k] + (this.fr ? this.fr[i * 2] : 0), b = ff[k + 1], d = ff[k + 2] + (this.fr ? this.fr[i * 2 + 1] : 0); tx += y * d - z * b; ty += z * a - x * d; tz += x * b - y * a;
    }
    for (let i = 0; i < 4; i++) if (fn[i] > 0 || fn[i ^ 1] > 0) { const x = pw[i * 3] - c[0], z = pw[i * 3 + 2] - c[2]; x0 = min(x0, x); x1 = max(x1, x); z0 = min(z0, z); z1 = max(z1, z); }   // whole soles
    cx /= N; cz /= N; const sv = this.charge ? 0 : this.save || 0, grow = .015 + .065 * this.assist + (sv ? .06 : 0); x0 -= grow; x1 += grow; z0 = min(z0 - grow, -.13); z1 = max(z1 + grow, .13); if (part === SEAT) { x0 = min(x0, -SEATHAND); x1 = max(x1, SEATHAND); }      // sitting, the hands push off beside and behind the hips
    if (sv) { const a = (.07 + .17 * this.assist) * this.sure * (.5 + .5 * sv) * (this.stumble ? 1.3 : 1); x0 = min(x0, -a); x1 = max(x1, a); }     // ASSIST 1b: a save may push against the turn as if a foot stood up to 24 cm (31 in a stumble) beside him
    const upright = part === FEET || part === KNEES || part === SEAT, u = 1, bx = R[1], by = R[4], bz = R[7], face = R[8] >= 0 ? 1 : -1;
    let ex, ez, k1 = 95, k2 = 17, goal = HT;
    if (upright) { ex = bz; ez = part === SEAT ? -bx : this.axis(); if (part === SEAT) k1 = 25; }
    else { const sgn = part === BACK ? 1 : -1, a = wrap(Math.atan2(-bx, by) - sgn * face * PI / 2); ez = a; ex = bz; k1 = 25; k2 = 10; }
    // back, front and seat: some turn back towards the feet comes by itself (kick-out), if nothing is asked
    if (this.assist && (part === BACK || part === FRONT)) goal += (this.vup > 0 ? max(0, 1 - 2.5 * abs(this.charge)) : 0) * clamp((-Math.atan2(-bx, by) * 8.3) / (clamp(-this.vTouch * .19, .5, 1.8) + .1), -22, 22) * (.6 + .4 * this.assist);
    const Ix = I[0], Iz = I[5]; let wz; const roll = clamp(-Ix * ex * (this.vup < 0 ? 5.5 : 1 / (clamp(this.lastFlight, .4, 6) + .12)), -20, 20), wx = (this.vup < 0 ? 30 : 60) * (roll - H[0]);
    let ramp = 0;
    if (upright && this.charge) { ramp = clamp((this.vup / max(1.5, -this.vTouch) + .45) / 1.0, 0, 1); ramp *= ramp * (3 - 2 * ramp); const up = clamp(-Iz * (ez + this.charge * .10) * 5, -20, 20); goal = HT * ramp + up * (1 - ramp); k2 = 45; }     // the spin goes in while the bed throws, not while he sinks: less lean, less travel
    if (upright && !this.charge) { const s = this.vup < 0 ? 5.5 : 1 / (clamp(this.lastFlight, .4, 6) + .12); goal = clamp(-Iz * ez * s, -30, 30); if (part === SEAT && this.vup > 0) goal = clamp(-Math.atan2(-bx, by) * 8.3 * SEATKICK / (clamp(-this.vTouch * .15, .4, 1.5) + .1), -22, 22); k2 = this.vup < 0 ? 30 : 70; }
    wz = upright ? k2 * (goal - H[2]) : this.charge || !upright ? k2 * 1.3 * (goal - H[2]) - (goal ? 0 : Iz * k1 * ez) : -Iz * k1 * ez - k2 * H[2];
    const Mz = clamp(wz - tz, N * (x0 - cx), N * (x1 - cx)), Mx = clamp(wx - tx, -N * (z1 - cz), -N * (z0 - cz));
    // face along the bed again, or twist off the bed when a half twist is asked and there is no somersault to take it from
    const goalPsi = this.psi0 + this.want * PI, e = goalPsi - this.psi, I3 = this.I3();
    let hy = upright ? clamp(I3 * e * 6, -9, 9) : 0; if (upright && this.want && abs(HT) < 14 && this.vup > 0) hy = clamp(I3 * e / clamp(this.lastFlight * .8, .5, 1.6) * 1.15, -12, 12);
    const My = clamp((hy - H[1]) * 22 - ty, -.085 * N, .085 * N);
    W[0] = Mx; W[1] = My; W[2] = Mz; if (this.dbg) this.dbg({ tz, wz, Mz, lo: N * (x0 - cx), hi: N * (x1 - cx), goal, ez, x0, x1, cx });
    // ASSIST 5
    const b = this.home, T = max(1, this.lastFlight), fz = .10 * N; W[5] = clamp((clamp(b.z - c[2], -.5, .5) * 1.1 / T - this.P[2] / this.mass) * 900, -fz, fz);    // (across the bed: there is no key for that, so he is always held)
    if (sv) { const f = (.06 + .10 * sv) * N, k = this.skid || 0; W[3] = clamp((k - this.P[0] / this.mass) * 900, -f, f); return; }
    const f = (.05 + .05 * this.assist) * N; W[3] = clamp((clamp(b.x - c[0], -.6, .6) * .9 / T - this.P[0] / this.mass) * 700, -f, f);
  }

  // pose numbers -> spring targets for each joint
  muscles(soft, leg) {
    const { x, xv, err, qt, kp, kd, tm, kl, el, Q, ang } = this; this.quats(x, TQ);
    for (let i = 0; i < NQ; i++) this.xt[i] = x[i] - xv[i] * DT; this.quats(this.xt, TQ0);
    for (let b = 1; b < NB; b++) {
      const j = DOF0[b], o = b * 4;
      if (NDOF[b] === 3) {
        qdiff(TQ[o], TQ[o + 1], TQ[o + 2], TQ[o + 3], Q[o], Q[o + 1], Q[o + 2], Q[o + 3]); err[j] = T3[0]; err[j + 1] = T3[1]; err[j + 2] = T3[2];
        qdiff(TQ[o], TQ[o + 1], TQ[o + 2], TQ[o + 3], TQ0[o], TQ0[o + 1], TQ0[o + 2], TQ0[o + 3]); qt[j] = T3[0] / DT; qt[j + 1] = T3[1] / DT; qt[j + 2] = T3[2] / DT;
        qdiff(Q[o], Q[o + 1], Q[o + 2], Q[o + 3], 0, 0, 0, 1);
        for (let k = 0; k < 3; k++) { const a = T3[k], i = j + k, e = a < LO[i] ? LO[i] - a : a > HI[i] ? HI[i] - a : 0; el[i] = e; kl[i] = e ? 900 : 0; }
      } else {
        const h = this.hinge(b, x), a = ang[b]; err[j] = h - a; qt[j] = (h - this.hinge(b, this.xt)) / DT;
        const e = a < LO[j] ? LO[j] - a : a > HI[j] ? HI[j] - a : 0; el[j] = e; kl[j] = e ? 1500 : 0;
      }
    }
    const sk = .65 + .35 * this.skill.height;
    for (let j = 0; j < ND; j++) {
      const b = DBODY[j], legs = b >= 7, s = soft * (legs ? leg : 1); kp[j] = KP[j] * s; kd[j] = KD[j] * max(sqrt(s), .16); tm[j] = TM[j] * max(s, .03) * (legs ? sk : 1);
      if (soft < .1) { qt[j] = 0; kd[j] = min(kd[j], b === 2 || b >= 3 && b < 7 ? 1.2 : 5); }
    }
  }

  // ------------------------------------------------------------ one step of the body
  dynamics(dt) {
    const { S, F, Ib, vb, ab, fb, qd, rhs, nqd, Ii: V, W, fn, ff, pw, c, w, p } = this, M = this.mass;
    // speeds of all segments (seen from the centre of mass), then the forces their movement needs by itself
    this.omega(this.H, qd, w); let vx = 0, vy = 0, vz = 0;
    for (let j = 0, o = 0; j < ND; j++, o += 6) { const q = qd[j]; vx -= F[o + 3] * q; vy -= F[o + 4] * q; vz -= F[o + 5] * q; }
    vb[0] = w[0]; vb[1] = w[1]; vb[2] = w[2]; vb[3] = vx / M; vb[4] = vy / M; vb[5] = vz / M; for (let i = 0; i < 6; i++) ab[i] = 0;
    for (let b = 0; b < NB; b++) {
      const o = b * 6, q = b * 10;
      if (b) {
        const a = PAR[b] * 6, ax = vb[a], ay = vb[a + 1], az = vb[a + 2], ux = vb[a + 3], uy = vb[a + 4], uz = vb[a + 5]; let x = 0, y = 0, z = 0, X = 0, Yy = 0, Z = 0;
        for (let j = DOF0[b], e = j + NDOF[b]; j < e; j++) { const s = j * 6, d = qd[j]; x += S[s] * d; y += S[s + 1] * d; z += S[s + 2] * d; X += S[s + 3] * d; Yy += S[s + 4] * d; Z += S[s + 5] * d; }
        vb[o] = ax + x; vb[o + 1] = ay + y; vb[o + 2] = az + z; vb[o + 3] = ux + X; vb[o + 4] = uy + Yy; vb[o + 5] = uz + Z;
        ab[o] = ab[a] + ay * z - az * y; ab[o + 1] = ab[a + 1] + az * x - ax * z; ab[o + 2] = ab[a + 2] + ax * y - ay * x;
        ab[o + 3] = ab[a + 3] + ay * Z - az * Yy + uy * z - uz * y; ab[o + 4] = ab[a + 4] + az * X - ax * Z + uz * x - ux * z; ab[o + 5] = ab[a + 5] + ax * Yy - ay * X + ux * y - uy * x;
      }
      const m = Ib[q], hx = Ib[q + 1], hy = Ib[q + 2], hz = Ib[q + 3], a = Ib[q + 4], b1 = Ib[q + 5], c1 = Ib[q + 6], d = Ib[q + 7], e = Ib[q + 8], f = Ib[q + 9];
      const wx = vb[o], wy = vb[o + 1], wz = vb[o + 2], ux = vb[o + 3], uy = vb[o + 4], uz = vb[o + 5];
      const nx = a * wx + b1 * wy + c1 * wz + hy * uz - hz * uy, ny = b1 * wx + d * wy + e * wz + hz * ux - hx * uz, nz = c1 * wx + e * wy + f * wz + hx * uy - hy * ux;
      const lx = m * ux + wy * hz - wz * hy, ly = m * uy + wz * hx - wx * hz, lz = m * uz + wx * hy - wy * hx;
      const Ax = ab[o], Ay = ab[o + 1], Az = ab[o + 2], Ux = ab[o + 3], Uy = ab[o + 4], Uz = ab[o + 5];
      fb[o] = a * Ax + b1 * Ay + c1 * Az + hy * Uz - hz * Uy + wy * nz - wz * ny + uy * lz - uz * ly;
      fb[o + 1] = b1 * Ax + d * Ay + e * Az + hz * Ux - hx * Uz + wz * nx - wx * nz + uz * lx - ux * lz;
      fb[o + 2] = c1 * Ax + e * Ay + f * Az + hx * Uy - hy * Ux + wx * ny - wy * nx + ux * ly - uy * lx;
      fb[o + 3] = m * Ux + Ay * hz - Az * hy + wy * lz - wz * ly; fb[o + 4] = m * Uy + Az * hx - Ax * hz + wz * lx - wx * lz; fb[o + 5] = m * Uz + Ax * hy - Ay * hx + wx * ly - wy * lx;
    }
    // sheet forces as felt last step
    let tx = W[0], ty = W[1], tz = W[2], gx = W[3], gy = W[4], gz = W[5];
    for (let i = 0; i < 6; i++) fb[i] -= W[i];
    for (let i = 0; i < NP; i++) if (fn[i] > 0) {
      const k = i * 3, x = pw[k] - c[0], y = pw[k + 1] - c[1], z = pw[k + 2] - c[2], a = ff[k], b = ff[k + 1], d = ff[k + 2], o = PB[i] * 6, X = y * d - z * b, Yy = z * a - x * d, Z = x * b - y * a;
      fb[o] -= X; fb[o + 1] -= Yy; fb[o + 2] -= Z; fb[o + 3] -= a; fb[o + 4] -= b; fb[o + 5] -= d; tx += X; ty += Yy; tz += Z; gx += a; gy += b; gz += d;
    }
    for (let b = NB - 1; b > 0; b--) { const o = b * 6, a = PAR[b] * 6; for (let i = 0; i < 6; i++) fb[a + i] += fb[o + i]; }
    const { kp, kd, kl, el, err, qt, tm } = this, nx = fb[0], ny = fb[1], nz = fb[2], ax = V[0] * nx + V[1] * ny + V[2] * nz, ay = V[1] * nx + V[3] * ny + V[4] * nz, az = V[2] * nx + V[4] * ny + V[5] * nz, lx = fb[3] / M, ly = fb[4] / M, lz = fb[5] / M;
    // joint mass matrix with the root eliminated
    for (let j = 0; j < ND; j++) {
      const o = j * 6, f0 = F[o], f1 = F[o + 1], f2 = F[o + 2], f3 = F[o + 3] / M, f4 = F[o + 4] / M, f5 = F[o + 5] / M;
      const a = V[0] * f0 + V[1] * f1 + V[2] * f2, b = V[1] * f0 + V[3] * f1 + V[4] * f2, d = V[2] * f0 + V[4] * f1 + V[5] * f2, jj = j * ND;
      for (let i = 0; i <= j; i++) { const q = i * 6; AM[jj + i] = -(a * F[q] + b * F[q + 1] + d * F[q + 2] + f3 * F[q + 3] + f4 * F[q + 4] + f5 * F[q + 5]); }
      const ch = CHAIN[DBODY[j]]; for (let n = 0; n < ch.length; n++) { const i = ch[n]; if (i <= j) { const q = i * 6; AM[jj + i] += S[q] * f0 + S[q + 1] * f1 + S[q + 2] * f2 + S[q + 3] * F[o + 3] + S[q + 4] * F[o + 4] + S[q + 5] * F[o + 5]; } }
      const q = DBODY[j] * 6; rhs[j] = -(S[o] * fb[q] + S[o + 1] * fb[q + 1] + S[o + 2] * fb[q + 2] + S[o + 3] * fb[q + 3] + S[o + 4] * fb[q + 4] + S[o + 5] * fb[q + 5]) + f0 * ax + f1 * ay + f2 * az + F[o + 3] * lx + F[o + 4] * ly + F[o + 5] * lz;
    }
    // momentum part M*qd, then muscles implicitly
    const D = this.dg || (this.dg = new Float64Array(ND)), B0 = this.b0 || (this.b0 = new Float64Array(ND));
    for (let j = 0; j < ND; j++) { let s = 0; for (let i = 0; i < ND; i++) s += (i <= j ? AM[j * ND + i] : AM[i * ND + j]) * qd[i]; B0[j] = s + dt * (rhs[j] + kl[j] * el[j]); D[j] = AM[j * ND + j] + .004 + dt * (kl[j] * dt + (kl[j] ? 12 : .15)); }
    for (let j = 0; j < ND; j++) { AM[j * ND + j] = D[j] + dt * (kp[j] * dt + kd[j]); rhs[j] = B0[j] + dt * (kp[j] * err[j] + kd[j] * qt[j]); }
    chol(); solve(rhs, 0, nqd, 0); let sat = 0;
    for (let j = 0; j < ND; j++) { const t = kp[j] * (err[j] - dt * nqd[j]) + kd[j] * (qt[j] - nqd[j]); if (abs(t) > tm[j]) { sat++; AM[j * ND + j] = D[j]; rhs[j] = B0[j] + dt * (t > 0 ? tm[j] : -tm[j]); } }
    if (sat) { chol(); solve(rhs, 0, nqd, 0); }
    // outside forces on P and H
    this.P0 || (this.P0 = new Float64Array(3)); this.P0.set(this.P); (this.H0 || (this.H0 = new Float64Array(3))).set(this.H);
    this.P[0] += dt * gx; this.P[1] += dt * (gy - M * this.world.gravity); this.P[2] += dt * gz; this.H[0] += dt * tx; this.H[1] += dt * ty; this.H[2] += dt * tz;
    qd.set(nqd);
  }
  // rows: one direction at one contact point. kind 0 sheet friction, 1 hard normal, 2 hard friction (of row-1 or -2)
  row(p, dx, dy, dz, kind, bias, soft, cap) {
    const n = this.nr++, { S, F, Ii: V, rg, pw, c } = this, k = p * 3, x = pw[k] - c[0], y = pw[k + 1] - c[1], z = pw[k + 2] - c[2], t = n * 3, o = n * ND, M = this.mass;
    const X = y * dz - z * dy, Yy = z * dx - x * dz, Z = x * dy - y * dx, a = V[0] * X + V[1] * Yy + V[2] * Z, b = V[1] * X + V[3] * Yy + V[4] * Z, d = V[2] * X + V[4] * Yy + V[5] * Z;
    this.rd[t] = dx; this.rd[t + 1] = dy; this.rd[t + 2] = dz; this.rx[t] = X; this.rx[t + 1] = Yy; this.rx[t + 2] = Z; this.ri[t] = a; this.ri[t + 1] = b; this.ri[t + 2] = d;
    for (let j = 0; j < ND; j++) { const q = j * 6; rg[o + j] = -(F[q] * a + F[q + 1] * b + F[q + 2] * d + (F[q + 3] * dx + F[q + 4] * dy + F[q + 5] * dz) / M); }
    const ch = CHAIN[PB[p]]; for (let i = 0; i < ch.length; i++) { const j = ch[i], q = j * 6; rg[o + j] += S[q] * X + S[q + 1] * Yy + S[q + 2] * Z + S[q + 3] * dx + S[q + 4] * dy + S[q + 5] * dz; }
    solve(rg, o, this.ry, o); let e = 1 / M + X * a + Yy * b + Z * d; for (let j = 0; j < ND; j++) e += rg[o + j] * this.ry[o + j];
    this.re[n] = 1 / (e + soft); this.rs[n] = soft; this.rb[n] = bias; this.rl[n] = 0; this.rk[n] = kind; this.rp[n] = p; this.rc || (this.rc = new Float64Array(MAXR)); this.rc[n] = cap;
  }
  contacts(dt) {
    const { pw, fn, tie, side, hard, P, H, qd } = this, W = this.world; this.nr = 0; this.hit = -1; let hv = 0;
    // ASSIST 7: while he throws himself into a somersault his feet swing forward under him. A real sheet goes along; this one only gives up and down, so its grip lets go for him
    const give = this.charge ? 1 - (.7 + .2 * this.assist) * clamp((this.vup + 1) / 2, 0, 1) : this.save ? 1 - .85 * min(1, this.save * 2) : 1;     // (ASSIST 1b too: a step instead of a stuck foot)
    for (let i = 0; i < NP; i++) {
      const k = i * 3, x = pw[k], y = pw[k + 1] - PR[i], z = pw[k + 2]; hard[i] = 0;
      if (fn[i] > 0) {                                                      // on the sheet: friction with sideways give
        const g = min(1, fn[i] / 900) * give, mu = SHEET.mu, K = SHEET.klat * g, D = SHEET.dlat * g, a = K * dt + D;    // a lightly pressed sheet gives way
        this.kg || (this.kg = new Float64Array(NP)); this.kg[i] = K; const s = 1 / (dt * a), cap = mu * fn[i] * dt;
        this.row(i, 1, 0, 0, 0, K * tie[i * 2] / a, s, cap); this.row(i, 0, 0, 1, 0, K * tie[i * 2 + 1] / a, s, cap); continue;
      }
      if (i % 1 === 0) tie[i * 2] = tie[i * 2 + 1] = 0;
      if (y > BED.y + .05) { side[i] = 1; continue; }
      const b = W.bedAt(x, z);
      if (b) {
        const lx = x - b.x, lz = z - b.z, ix = BED.w / 2 - abs(lx), iz = BED.d / 2 - abs(lz), on = ix > 0 && iz > 0, ox = ix + BED.pad, oz = iz + BED.pad;
        if (side[i]) { if (!on && y < BED.y) { hard[i] = 2; this.press(i, BED.y - y, 0, 1, 0, 9000, 320, .9, dt); } continue; }
        // came from beside or below: the frame's side pushes him out
        if (ox < oz) this.press(i, min(ox, .12), Math.sign(lx) || 1, 0, 0, 12000, 300, .4, dt); else this.press(i, min(oz, .12), 0, 0, Math.sign(lz) || 1, 12000, 300, .4, dt);
        hard[i] = 3;
      } else side[i] = 0;
      if (y < 0) { if (!hard[i]) hard[i] = 1; this.press(i, -y, 0, 1, 0, 26000, 520, .8, dt); }
    }
    const n = this.nr; if (this.fr) this.fr.fill(0); if (!n) return;
    const { rd, rx, ri, rg, ry, re, rs, rb, rl, rk, rc } = this, M = this.mass;
    for (let it = 0; it < 10; it++) for (let r = 0; r < n; r++) {
      const t = r * 3, o = r * ND; let v = (rd[t] * P[0] + rd[t + 1] * P[1] + rd[t + 2] * P[2]) / M + ri[t] * H[0] + ri[t + 1] * H[1] + ri[t + 2] * H[2]; for (let j = 0; j < ND; j++) v += rg[o + j] * qd[j];
      const l0 = rl[r]; let l = l0 - (v + rb[r] + rs[r] * l0) * re[r];
      if (rk[r] === 1) l = max(0, l); else { const cap = rk[r] === 0 ? rc[r] : rc[r] * rl[r - (rk[r] - 1)]; l = clamp(l, -cap, cap); }
      const d = l - l0; if (!d) continue; rl[r] = l;
      for (let i = 0; i < 3; i++) { P[i] += d * rd[t + i]; H[i] += d * rx[t + i]; } for (let j = 0; j < ND; j++) qd[j] += d * ry[o + j];
    }
    for (let r = 0; r < n; r++) {
      const i = this.rp[r];
      if (rk[r] === 0) { const a = this.rd[r * 3] ? 0 : 1, t = i * 2 + a; tie[t] = abs(rl[r]) >= rc[r] * .999 ? -rl[r] / (dt * this.kg[i]) : tie[t] + dt * this.slide(r); this.fr || (this.fr = new Float64Array(NP * 2)); this.fr[t] = rl[r] / dt; }
      else if (rk[r] === 1 && rl[r] > hv) { hv = rl[r]; this.hit = i; }
    }
    this.hitJ = hv;
  }
  // speed of a row's point along its direction
  slide(r) { const t = r * 3, o = r * ND, { rd, ri, rg, P, H, qd } = this; let v = (rd[t] * P[0] + rd[t + 1] * P[1] + rd[t + 2] * P[2]) / this.mass + ri[t] * H[0] + ri[t + 1] * H[1] + ri[t + 2] * H[2]; for (let j = 0; j < ND; j++) v += rg[o + j] * qd[j]; return v; }
  press(i, pen, nx, ny, nz, K, D, mu, dt) {
    const a = K * dt + D, s = 1 / (dt * a); this.row(i, nx, ny, nz, 1, -K * pen / a, s, 0);
    if (ny) { this.row(i, 1, 0, 0, 2, 0, 0, mu); this.row(i, 0, 0, 1, 3, 0, 0, mu); } else { this.row(i, 0, 1, 0, 2, 0, 0, mu); this.row(i, nz ? 1 : 0, 0, nx ? 1 : 0, 3, 0, 0, mu); }
  }
  // move the pose and the place
  move(dt) {
    const { qd, Q, ang, P, P0, H, H0, c, w } = this, M = this.mass, A = this.Am || (this.Am = new Float64Array(4)), Hm = this.Hm || (this.Hm = new Float64Array(3)), w2 = this.w2 || (this.w2 = new Float64Array(3));
    for (let j = 0; j < ND; j++) { const v = qd[j]; if (!(abs(v) < 45)) qd[j] = v > 0 ? 45 : v < 0 ? -45 : 0; }
    for (let i = 0; i < 3; i++) { Hm[i] = (H[i] + H0[i]) / 2; c[i] += dt * (P[i] + P0[i]) / (2 * M); A[i] = Q[i]; } A[3] = Q[3];
    this.omega(Hm, qd, w);
    for (let b = 1; b < NB; b++) {
      const j = DOF0[b], o = b * 4;
      if (NDOF[b] === 3) qturn(Q, o, qd[j] * dt, qd[j + 1] * dt, qd[j + 2] * dt);
      else { const a = (ang[b] += qd[j] * dt) / 2; Q[o + 2] = sin(a); Q[o + 3] = cos(a); }
    }
    const fast = w[0] * w[0] + w[1] * w[1] + w[2] * w[2]; qturn(Q, 0, w[0] * dt, w[1] * dt, w[2] * dt); this.kin();
    this.omega(Hm, qd, w2); Q[0] = A[0]; Q[1] = A[1]; Q[2] = A[2]; Q[3] = A[3]; qturn(Q, 0, (w[0] + w2[0]) / 2 * dt, (w[1] + w2[1]) / 2 * dt, (w[2] + w2[2]) / 2 * dt);
    this.kin(); this.p0.set(this.pw); this.points();
  }
  // the parts of a step around the sheet
  before(dt) {
    if (this.puppet) return this.follow(dt);
    if (this.rise > 0) return this.getUp(dt);
    if (this.dirty) { this.dirty = false; this.kin(); this.points(); }
    this.brain(dt); if (this.dirty) { this.dirty = false; this.kin(); this.points(); }
    this.dynamics(dt); this.contacts(dt); this.move(dt);
  }
  touchSheet() {                                                             // which points may hold the sheet this step
    const { pw, p0, side } = this, W = this.world;
    for (let i = 0; i < NP; i++) {
      const k = i * 3, y1 = pw[k + 1] - PR[i]; if (y1 > BED.y + .12 || !side[i]) continue;
      const x = (pw[k] + p0[k]) / 2, z = (pw[k + 2] + p0[k + 2]) / 2, b = W.bedAt(x, z); if (!b || abs(x - b.x) > BED.w / 2 || abs(z - b.z) > BED.d / 2) continue;
      if (b.n < b.c.length) b.hold(this, i, x, z, p0[k + 1] - PR[i], y1);
    }
  }
  after(dt) {
    const { fn, ff, pw, c, P, H } = this, fr = this.fr || (this.fr = new Float64Array(NP * 2)), nf = this.nf || (this.nf = new Float64Array(NP * 3)); nf.fill(0); this.on.fill(0); let N = 0;
    for (const b of this.world.beds) for (let q = 0; q < b.n; q++) {
      const K = b.c[q]; if (K.g !== this || K.J <= 0) continue;
      const f = min(K.J / dt, 14000), k = K.p * 3; nf[k + 1] = f; nf[k] = -f * K.sx; nf[k + 2] = -f * K.sz; N += f; this.on[K.p] = 1; b.load += f;
    }
    if (!this.puppet && !(this.rise > 0)) for (let i = 0; i < NP; i++) {      // what the sheet really gave, against what was assumed
      const k = i * 3, a = nf[k] - (fn[i] > 0 ? ff[k] : 0), b = nf[k + 1] - (fn[i] > 0 ? ff[k + 1] : 0), d = nf[k + 2] - (fn[i] > 0 ? ff[k + 2] : 0); if (!a && !b && !d) continue;
      const x = pw[k] - c[0], y = pw[k + 1] - c[1], z = pw[k + 2] - c[2]; P[0] += a * dt; P[1] += b * dt; P[2] += d * dt; H[0] += (y * d - z * b) * dt; H[1] += (z * a - x * d) * dt; H[2] += (x * b - y * a) * dt;
    }
    for (let i = 0; i < NP; i++) fn[i] = nf[i * 3 + 1]; ff.set(nf); this.N = N;
    this.guard(); this.phases(dt);
  }
  guard() {
    const { P, H } = this, v = sqrt(P[0] * P[0] + P[1] * P[1] + P[2] * P[2]) / this.mass, h = sqrt(H[0] * H[0] + H[1] * H[1] + H[2] * H[2]); this.vmax = max(this.vmax || 0, v || 0);
    if (!(v < 1e9) || !(h < 1e9) || !(abs(this.c[1]) < 1e6)) { this.broke = (this.broke || 0) + 1; this.stand(); return; }
    if (v > 16) { const k = 16 / v; P[0] *= k; P[1] *= k; P[2] *= k; } if (h > 130) { const k = 130 / h; H[0] *= k; H[1] *= k; H[2] *= k; }
  }

  // ------------------------------------------------------------ bed, air, down
  phases(dt) {
    const { R, info, P } = this, v = P[1] / this.mass, touch = this.N > 0, W = this.world; this.vup = v;
    // somersault angle and twist, unwrapped (somersault about world z, tilt, then twist about the long axis)
    const ph = Math.atan2(-R[1], R[4]), ps = Math.atan2(-R[6], R[8]);
    if (this.phi === null) { this.phi = ph; this.psi = ps; } else { this.phi += wrap(ph - this.phi); this.psi += wrap(ps - this.psi); }
    if (sqrt(R[1] * R[1] + R[4] * R[4]) > .2) { this.phiN = ph; }
    if (this.phase === 'down') { this.downT += dt; if (this.rise <= 0 && (this.downT > 1.45 || this.downT > .6 && (this.input.reset || this.input.push && !this.wasPush))) this.startRise(); this.wasPush = this.input.push; return; }
    if (this.input.reset && !this.wasReset && this.rise <= 0) { this.wasReset = true; W.say(this, 'reset', {}); this.startRise(); return; } this.wasReset = this.input.reset;
    // lying or sitting on a bed that has gone quiet: up again
    const lies = this.part !== 'feet' && this.zest < .4 && (this.phase === 'bed' || this.tAir < .4); this.lowT = lies ? (this.lowT || 0) + dt : 0;
    if (this.lowT > .9 || lies && this.lowT > .25 && this.input.push && !this.held) { this.lowT = 0; this.phase = 'down'; this.downT = 1; this.limp = 0; this.startRise(); return; }
    if (this.phase === 'air') {
      if (this.boost) { const a = clamp(this.boost, -80 * dt, 80 * dt); P[1] += a * this.mass; this.boost = abs(this.boost) < 1e-3 ? 0 : this.boost - a; }
      this.tAir += dt; this.topY = max(this.topY, this.c[1]);
      if (touch && !(this.tAir < .16 && v > 1.2)) { this.phase = 'bed'; this.tBed = 0; this.touchT1 = this.touchT; this.vTouch1 = this.vTouch; this.vTouch = v; this.touchT = this.world.t; this.boost = 0; this.touchPhi = this.phi; this.told = false; this.charge = 0; this.pushed = false; this.held = this.input.push; this.depth = 0; this.tOff = 0; this.lastPart = 0; this.best = new Float64Array(8); this.checking = false; this.pushOk = true; this.saved = 0; }
    } else {
      this.tBed += dt; this.depth = max(this.depth, BED.y - this.lowest());
      for (let i = 0; i < NP; i++) this.best[PPART[i]] = max(this.best[PPART[i]], this.fn[i]);
      if (!this.told && (this.tBed > .035)) this.landed();
      if (this.phase !== 'bed') return;
      this.tOff = touch ? 0 : this.tOff + dt;
      if (this.tOff > .02) { if (!this.told) this.landed(); if (this.phase === 'bed') this.leave(v); }
      else if (this.told) this.watch();
    }
    if (!this.input.push) { this.held = false; if (this.pushed && this.phase === 'bed' && this.tBed - this.pushT > .4) this.pushed = false; }
    if (this.hit >= 0 && this.phase !== 'down') { const h = this.hard[this.hit]; if (h === 2) W.say(this, 'spring', { speed: abs(v) }); this.crash(h === 2 ? 'pads' : 'floor', abs(v)); }
  }
  lowest() { let y = 9; for (let i = 0; i < NP; i++) if (this.on[i]) y = min(y, this.pw[i * 3 + 1] - PR[i]); return y === 9 ? BED.y : y; }
  landed() {
    this.told = true; this.save = this.saved = 0; this.stumble = false; const { R, best } = this, up = R[4], face = R[8] >= 0 ? 1 : -1, hips = wrap(Math.atan2(-R[1], R[4])) * face, lean = abs(hips) < 1.3 ? wrap(this.axis()) * face : hips, tilt = Math.asin(clamp(abs(R[7]), 0, 1)); this.flight = this.tAir;
    let part = 'feet', bad = null;
    const far = 2.35 + .5 * this.assist;                                    // shoulders and neck still count as a (rough) back landing, by assist
    const headFirst = best[HEAD] > 0 && up < .2;
    if (headFirst && !(lean > .9 && lean < max(2.0, far) && (best[BACK] > 0 || this.assist)) && !(lean < -.9 && lean > -max(2.05, far))) { part = 'head'; bad = 'head'; }
    else if (abs(hips) < 1.05 && (best[SEAT] > 0 && !(best[FEET] > best[SEAT]) || this.x[HIP] > 1.05 && this.ang[8] > -.7)) { part = 'seat'; }
    else if (abs(lean) < 1.0 && best[FEET] > 0) { part = 'feet'; const s = this.sure, a = abs(lean) * 57.3, lf = by3(SAVE.feet, this.assist) * s, ls = min(56, by3(SAVE.stumble, this.assist) * s);
      if (a > ls) bad = 'lean'; else if (a > lf) { this.stumble = true; this.save = 1; } else { const b = abs(this.axis() + this.w[2] * .08) * 57.3; if (max(a, b) > 6) this.save = clamp((max(a, b) - 6) / (lf - 6), .15, 1); } }
    else if (abs(lean) < 1.0 && best[KNEES] > 0) { part = 'knees'; }
    else if (lean > 0 && lean < far) { part = best[SEAT] > 0 && hips < 1.1 ? 'seat' : 'back'; if (lean > 2.2) { this.stumble = true; this.save = 1; } }
    else if (lean < 0 && lean > -far) { part = 'front'; if (lean < -2.2) { this.stumble = true; this.save = 1; } }
    else { part = 'head'; bad = 'head'; }
    if (part === 'feet' && abs(R[6]) > .8) bad = 'twist'; if (tilt > .8) bad = 'side';
    this.part = part; this.lastPart = max(0, PARTS.indexOf(part)); this.leanTouch = lean;
    const halves = Math.round((this.psi - this.psi0) / PI);
    this.world.say(this, 'land', { part, speed: -this.vTouch, lean, tilt, flight: this.tAir,  phi: this.phi, psi: this.psi, x: this.c[0] - this.home.x, z: this.c[2] - this.home.z, bad, top: this.topY, stumble: this.stumble, wobble: this.save });
    // from here on the facing he has is the facing he keeps (nearest half twist)
    this.psi0 = Math.round(this.psi / PI) * PI; this.want = 0; this.armT = 0;
    this.fee = this.save;                                                    // what this landing will cost in height
    this.skid = -Math.sign(this.axis()) * min(.9, abs(this.axis()) * 2.0);          // a lean carries him that way
    if (bad) this.crash(bad, -this.vTouch);
  }
  watch() {                                                                 // falls that start on the bed
    const { R, fn, part } = this, up = R[4];
    if (fn[19] > 700 && part !== 'back' && part !== 'front') return this.crash('head', abs(this.vTouch));
    if ((part === 'feet' || part === 'knees') && up < (this.save ? .05 : .35)) return this.crash('topple', 2);
  }
  leave(v) {
    const { P } = this;
    if (!this.charge && this.part === 'feet' && !this.want) {              // ASSIST 4c: unwanted spin at take-off, at most 5 units, is taken out
      const e = clamp(-this.I[5] * this.axis() / (2 * max(v, 1) / this.world.gravity + .12), -6, 6) - this.H[2]; this.H[2] += clamp(e, -5, 5) * .85 * this.assist; for (const i of [0, 1]) this.H[i] -= clamp(this.H[i], -3, 3) * .85 * this.assist;
    }
    if (this.save && !this.charge) { const k = this.stumble ? .82 : 1 - .18 * max(0, this.fee - .45); v *= k; P[1] = v * this.mass; }      // a save costs height
    if (this.tBed > .06) v = this.shared(v);
    this.saved = this.charge ? 0 : this.save; this.save = 0; this.phase = 'air'; this.tAir = this.tOff; this.vOff = v; this.lastFlight = 2 * max(v, .3) / this.world.gravity; this.som0 = this.phi; this.topY = this.c[1]; this.tiltHelp = 0; this.armT = 0; this.bow = 0;
    this.world.say(this, 'leave', { part: this.part, v, H: this.H[2], phi: this.phi, psi: this.psi, face: this.R[8] >= 0 ? 1 : -1, depth: this.depth, pushed: this.pushed, x: this.c[0] - this.home.x, z: this.c[2] - this.home.z, contact: this.tBed }); this.charge = 0;
  }
  crash(where, speed) { this.phase = 'down'; this.downT = 0; this.limp = 1; this.world.say(this, 'crash', { part: this.part, where, speed }); this.want = 0; }

  // ASSIST 6: getting up is a move, not physics
  startRise() {
    this.rise = .7; this.hit = -1; this.from = { c: Array.from(this.c), Q: Float64Array.from(this.Q), ang: Float64Array.from(this.ang) }; const b = this.home, B0 = this.world.beds[this.bed], off = abs(this.c[0] - B0.x) > BED.w / 2 - .5 || abs(this.c[2] - B0.z) > BED.d / 2 - .45 || this.c[1] < BED.y - .3 || this.input.reset;
    this.to = off ? [b.x, b.z] : [this.c[0], this.c[2]]; this.hop = off ? 1 : .15; this.fn.fill(0); this.ff.fill(0); this.tie.fill(0);
    this.turnTo = this.R[0] >= 0 ? 0 : PI;
  }
  getUp(dt) {
    this.rise -= dt; const s = clamp(1 - this.rise / .7, 0, 1), e = s * s * (3 - 2 * s), F = this.from, Q = this.Q; this.p0.set(this.pw);
    this.x.set(POSES.stand); this.xv.fill(0); this.quats(this.x, TQ); TQ[0] = TQ[2] = 0; TQ[1] = sin(this.turnTo / 2); TQ[3] = cos(this.turnTo / 2);
    for (let b = 0; b < NB; b++) { const o = b * 4; qdiff(TQ[o], TQ[o + 1], TQ[o + 2], TQ[o + 3], F.Q[o], F.Q[o + 1], F.Q[o + 2], F.Q[o + 3]); const x = T3[0] * e, y = T3[1] * e, z = T3[2] * e; for (let i = 0; i < 4; i++) Q[o + i] = F.Q[o + i]; qturn(Q, o, x, y, z); }
    for (let b = 1; b < NB; b++) if (NDOF[b] === 1) this.ang[b] = F.ang[b] + (this.hinge(b, this.x) - F.ang[b]) * e;
    this.kin(); const yEnd = BED.y + .02 - this.low(), c = this.c;
    c[0] = F.c[0] + (this.to[0] - F.c[0]) * e; c[2] = F.c[2] + (this.to[1] - F.c[2]) * e; c[1] = F.c[1] + (yEnd - F.c[1]) * e + this.hop * 1.1 * 4 * s * (1 - s);
    this.P.fill(0); this.H.fill(0); this.qd.fill(0); this.side.fill(this.hop < 1 || s > .5 ? 1 : 0); if (this.hop === 1 && s < .97) this.side.fill(0); this.points();
    if (this.rise <= 0) { const k = this.input.twist; this.fresh(); this.side.fill(1); this.seen = k; this.phase = 'air'; this.part = 'feet'; this.psi = this.turnTo; this.psi0 = this.turnTo; this.phi = 0; this.som0 = 0; this.P[1] = -.5 * this.mass; this.world.say(this, 'up', {}); }
  }

  // ------------------------------------------------------------ the net
  // compact numbers; state(4) rounds them for sending, state() is exact
  state(digits) {
    const a = [...this.c, ...this.Q.subarray(0, 4)]; const V = b => { const o = b * 4; qdiff(this.Q[o], this.Q[o + 1], this.Q[o + 2], this.Q[o + 3], 0, 0, 0, 1); a.push(T3[0], T3[1], T3[2]); };
    for (let b = 1; b < NB; b++) NDOF[b] === 3 ? V(b) : a.push(this.ang[b]);
    a.push(...this.P, ...this.H, ...this.qd, ...this.x, ['air', 'bed', 'down'].indexOf(this.phase) + (this.rise > 0 ? 3 : 0), PARTS.indexOf(this.part), this.tAir, this.tBed, this.som0, this.phi || 0, this.psi, this.psi0, this.want, this.lastFlight, this.charge, this.pushed ? 1 : 0, this.told ? 1 : 0, this.N);
    if (digits === undefined) return a; const k = 10 ** digits; return a.map(x => Math.round(x * k) / k);
  }
  // mix 1: take it over; below 1: move that part of the way (soft correction of a body that is simulated here)
  load(a, mix = 1) {
    if (!a || a.length !== 88 || !a.every(Number.isFinite)) return false; let n = 0; const m = mix, q = [0, 0, 0, 1];
    for (let i = 0; i < 3; i++) this.c[i] += (a[n++] - this.c[i]) * m;
    qdiff(a[3], a[4], a[5], a[6], this.Q[0], this.Q[1], this.Q[2], this.Q[3]); if (m >= 1) for (let i = 0; i < 4; i++) this.Q[i] = a[3 + i]; else qturn(this.Q, 0, T3[0] * m, T3[1] * m, T3[2] * m); n = 7;
    for (let b = 1; b < NB; b++) {
      const o = b * 4; if (NDOF[b] === 1) { this.ang[b] += (a[n++] - this.ang[b]) * m; this.Q[o] = this.Q[o + 1] = 0; this.Q[o + 2] = sin(this.ang[b] / 2); this.Q[o + 3] = cos(this.ang[b] / 2); continue; }
      q[0] = q[1] = q[2] = 0; q[3] = 1; qturn(q, 0, a[n], a[n + 1], a[n + 2]); n += 3; if (m >= 1) { for (let i = 0; i < 4; i++) this.Q[o + i] = q[i]; } else { qdiff(q[0], q[1], q[2], q[3], this.Q[o], this.Q[o + 1], this.Q[o + 2], this.Q[o + 3]); qturn(this.Q, o, T3[0] * m, T3[1] * m, T3[2] * m); }
    }
    for (let i = 0; i < 3; i++) this.P[i] += (a[n++] - this.P[i]) * m; for (let i = 0; i < 3; i++) this.H[i] += (a[n++] - this.H[i]) * m;
    for (let j = 0; j < ND; j++) this.qd[j] += (a[n++] - this.qd[j]) * m; for (let i = 0; i < NQ; i++) this.x[i] += (a[n++] - this.x[i]) * m;
    if (m >= .5) {
      const f = a[n]; this.phase = ['air', 'bed', 'down'][f % 3]; this.rise = 0; this.part = PARTS[a[n + 1]] || 'feet'; this.tAir = a[n + 2]; this.tBed = a[n + 3]; this.som0 = a[n + 4]; this.phi = a[n + 5]; this.psi = a[n + 6]; this.psi0 = a[n + 7]; this.want = a[n + 8]; this.lastFlight = a[n + 9]; this.charge = a[n + 10]; this.pushed = !!a[n + 11]; this.told = !!a[n + 12];
      
    }
    this.kin(); this.points(); this.side.fill(this.c[1] > BED.y - .9 && this.world.bedAt(this.c[0], this.c[2]) ? 1 : 0); return true;
  }
  // a gymnast who lives on the other PC: feed(state, age in s). He coasts on his last speeds, is pulled to each new
  // state within about 80 ms, and holds the sheet down like anybody. No muscles, no balance: a third of the cost.
  feed(a, age = 0) { this.puppet = true; const g = this.ghost || (this.ghost = new Gymnast(this.world, { bed: this.bed, mass: this.mass })); if (!g.load(a)) return; if (!this.fed) { this.load(a); this.fed = true; } g.away = age; for (let t = 0; t < min(age, .2); t += DT) g.coast(DT); }
  coast(dt) {
    const air = this.phase === 'air'; this.P0 || (this.P0 = new Float64Array(3)); this.H0 || (this.H0 = new Float64Array(3)); this.P0.set(this.P); this.H0.set(this.H);
    // height: free fall, or the bed as one hardening spring under his lowest point
    let y = 9; for (let i = 0; i < NP; i++) y = min(y, this.pw[i * 3 + 1] - PR[i]); const d = this.side[0] ? clamp(BED.y - y, 0, 1.05) : 0, k = 1 - (d > 0 ? 6 : air ? 0 : 3) * dt;
    this.P[1] += dt * (d * (4000 + 3800 * d * d) - this.mass * this.world.gravity); if (!this.side[0] && y < 0) this.P[1] = max(0, this.P[1]); for (let j = 0; j < ND; j++) this.qd[j] *= k; this.move(dt);
  }
  follow(dt) {
    const g = this.ghost; if (!g) return; if (g.away < .35) { g.coast(dt); g.away += dt; } this.p0.set(this.pw); const y = this.pw.slice(), k = 1 - Math.exp(-dt / .03);
    this.P.set(g.P); this.H.set(g.H); this.qd.set(g.qd); this.coast(dt);
    for (let i = 0; i < 3; i++) this.c[i] += (g.c[i] - this.c[i]) * k;
    for (let b = 0; b < NB; b++) { const o = b * 4; qdiff(g.Q[o], g.Q[o + 1], g.Q[o + 2], g.Q[o + 3], this.Q[o], this.Q[o + 1], this.Q[o + 2], this.Q[o + 3]); qturn(this.Q, o, T3[0] * k, T3[1] * k, T3[2] * k); if (NDOF[b] === 1) this.ang[b] += (g.ang[b] - this.ang[b]) * k; }
    this.kin(); this.points(); this.p0.set(y); if (this.phase === 'air' && g.phase === 'bed') { this.touchT1 = this.touchT; this.vTouch1 = this.vTouch; this.touchT = this.world.t - g.away; this.vTouch = min(-1, this.P[1] / this.mass); } this.phase = g.phase; this.part = g.part; this.som0 = g.som0; this.psi0 = g.psi0; this.lastFlight = g.lastFlight; this.tAir = g.tAir + g.away; this.side.fill(this.c[1] > BED.y - .9 ? 1 : 0);
  }
  // the agreed double bounce: change his upward speed by dv (m/s) now
  kick(dv) { this.P[1] += dv * this.mass; if (this.phase === 'air') { this.lastFlight = this.info.next = max(.05, this.tAir + this.timeLeft()); this.info.left = this.timeLeft(); this.info.vy = this.P[1] / this.mass; } }
  // what the bed would have given him alone (measured: speed at the touch, how well he pushed)
  alone() { const v = -this.vTouch, q = this.pushed ? this.pushQ : 0; return v * (this.checking ? .7 : .875 + .004 * (v - 3) + q * (.09 + .135 * Math.pow(clamp((9.3 - v) / 6.4, 0, 1.2), 1.5))) * (this.stumble ? .82 : 1); }
  // ASSIST 9, THE DOUBLE BOUNCE. Two on one sheet do steal and give height honestly, but on a knife's edge (x1.45 at 0.1 s before, x0.1 at 0.1 s after).
  // So the height a double bounce gives is taken from doubleBounce(), and the difference to what the sheet gave is added in the first 0.05 s of flight.
  shared(v) {
    const W = this.world; if (W.double === 'sheet' || this.puppet) return v; let o = null, dt = .5, vo = 0; for (const g of W.gyms) if (g !== this && g.bed === this.bed) for (const [t, u] of [[g.touchT, g.vTouch], [g.touchT1, g.vTouch1]]) if (abs(t - this.touchT) < abs(dt)) { o = g; dt = t - this.touchT; vo = u; } if (!o) return v;
    const k = clamp(vo / min(this.vTouch, -1), 0, 1), f = 1 + (doubleBounce(dt, W.double === 'steal') - 1) * k, a = this.alone(), low = clamp(BED.y + (this.pushed ? 1.10 : .92) - this.c[1], -.2, .8), to = clamp(sqrt(max(.5, a * a * f + 2 * W.gravity * low)), v - 4.5, v + 4.5);      // (low: he may leave a bed that his partner holds down)
   
    this.boost = to - v; W.say(this, 'double', { by: o.id, dt, height: f, v: to }); return to;
  }

  // ------------------------------------------------------------ for drawing, rules and pilots
  energy() {                                                                // kinetic (all segments) + height above the bed
    this.omega(this.H, this.qd, this.w); const { P, H, F, qd, w } = this, M = this.mass; let e = (P[0] * P[0] + P[1] * P[1] + P[2] * P[2]) / (2 * M) + M * this.world.gravity * (this.c[1] - BED.y); return e + this.inner();
  }
  inner() {
    const { F, S, qd, Ib, w } = this, M = this.mass; let vx = 0, vy = 0, vz = 0, e = 0; const v = this.vb; for (let j = 0, o = 0; j < ND; j++, o += 6) { vx -= F[o + 3] * qd[j]; vy -= F[o + 4] * qd[j]; vz -= F[o + 5] * qd[j]; }
    v[0] = w[0]; v[1] = w[1]; v[2] = w[2]; v[3] = vx / M; v[4] = vy / M; v[5] = vz / M;
    for (let b = 0; b < NB; b++) {
      const o = b * 6, q = b * 10; if (b) { const a = PAR[b] * 6; for (let i = 0; i < 6; i++) { v[o + i] = v[a + i]; for (let j = DOF0[b]; j < DOF0[b] + NDOF[b]; j++) v[o + i] += S[j * 6 + i] * qd[j]; } }
      const x = v[o], y = v[o + 1], z = v[o + 2], X = v[o + 3], Yy = v[o + 4], Z = v[o + 5], hx = Ib[q + 1], hy = Ib[q + 2], hz = Ib[q + 3];
      e += .5 * (Ib[q + 4] * x * x + Ib[q + 7] * y * y + Ib[q + 9] * z * z) + Ib[q + 5] * x * y + Ib[q + 6] * x * z + Ib[q + 8] * y * z + .5 * Ib[q] * (X * X + Yy * Yy + Z * Z) + X * (y * hz - z * hy) + Yy * (z * hx - x * hz) + Z * (x * hy - y * hx);
    }
    return e;
  }
  report() {
    const { info: f, R, c, P, H, seg } = this, M = this.mass; this.omega(H, this.qd, this.w);
    f.phase = this.rise > 0 ? 'down' : this.phase; f.part = this.part; f.flight = this.phase === 'air' ? this.tAir : this.flight; f.height = max(0, this.phase === 'air' ? c[1] - BED.y - .93 : 0); f.top = max(0, this.topY - BED.y - .93);
    f.som = ((this.phi || 0) - this.som0) / (2 * PI); f.twist = (this.psi - this.psi0) / (2 * PI); f.tilt = Math.asin(clamp(R[7], -1, 1)); f.spin = H[2] / this.I[5]; f.lean = Math.atan2(-R[1], R[4]); f.L[0] = H[0]; f.L[1] = H[1]; f.L[2] = H[2];
    f.centre[0] = c[0] - this.home.x; f.centre[1] = c[2] - this.home.z; f.shape = this.shape; f.left = this.phase === 'air' ? this.timeLeft() : 0; f.load = this.N; f.depth = this.phase === 'bed' ? max(0, BED.y - this.lowest()) : 0; f.charge = this.charge; f.face = R[8] >= 0 ? 1 : -1; f.vy = P[1] / M; f.I = this.I[5]; f.next = this.lastFlight; f.rising = this.rise > 0; f.checking = !!this.checking; f.energy = this.energy(); f.help = this.tiltHelp; f.hip = this.x[HIP]; f.knee = -(this.ang[8] + this.ang[11]) / 2; f.hold = this.x[ASYM];
    for (let i = 0; i < 15; i++) { const b = SEGB[i], o = b * 9, t = b * 3, s = seg[i], hand = i === 7 || i === 8 ? -.24 : 0; for (let k = 0; k < 3; k++) s.p[k] = c[k] + this.p[t + k] + R[o + k * 3 + 1] * hand; m2q(R, o, s.q, 0); }
  }
}

// THE DOUBLE BOUNCE as height against jumping alone. dt: his partner's touch minus his own (s; below 0: the partner was first).
// steal: for playing against each other; a stolen bounce bites
const DB = [[-.5, 1], [-.3, 1.2], [-.15, 1.45], [-.05, 1.45], [.05, 1.37], [.12, .92], [.2, .5], [.28, .5], [.45, 1]];
export function doubleBounce(dt, steal = false) {
  if (!(dt > DB[0][0]) || dt >= DB[DB.length - 1][0]) return 1; let i = 0; while (dt > DB[i + 1][0]) i++; const [a, u] = DB[i], [b, w] = DB[i + 1], s = (dt - a) / (b - a), f = u + (w - u) * s * s * (3 - 2 * s); return steal && f < 1 ? 1 - (1 - f) * 1.4 : f;
}

// ---------------------------------------------------------------- the world
export class World {
  constructor({ beds = [{ x: 0, z: 0 }], seed = 1, gravity = G, double = 'help' } = {}) { this.gravity = gravity; this.double = double;      // two on one bed: 'help' (forgiving), 'steal' (a stolen bounce bites), 'sheet' (only what the sheet does)
    this.beds = beds.map(b => new Bed(b)); this.gyms = []; this.events = []; this.t = 0; this.n = 0; this.seed = seed; }
  add(o = {}) { const g = new Gymnast(this, { id: this.gyms.length, ...o }); this.gyms.push(g); return g; }
  remove(g) { this.gyms = this.gyms.filter(x => x !== g); }
  say(g, k, o) { this.events.push({ t: this.t, k, g: g.id, ...o }); if (this.events.length > 400) this.events.splice(0, 200); }
  bedAt(x, z) { for (const b of this.beds) if (abs(x - b.x) < BED.w / 2 + BED.pad && abs(z - b.z) < BED.d / 2 + BED.pad) return b; return null; }
  step(dt = DT) {
    for (const b of this.beds) { b.n = 0; b.load = 0; }
    for (const g of this.gyms) g.before(dt); for (const g of this.gyms) g.touchSheet();
    for (const b of this.beds) b.step(dt); for (const g of this.gyms) g.after(dt);
    this.n++; this.t = this.n * DT;
  }
  step60() { for (let i = 0; i < 4; i++) this.step(DT); for (const g of this.gyms) g.report(); for (const b of this.beds) b.draw(); }
}
