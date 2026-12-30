// DOUBLE BOUNCE: SLAM DUNK, together ('dunk') and against each other ('dunkvs'). Pure: no DOM, no three.js; runs in node.
//
// TOGETHER   two beds, a hoop at each outer side, one ball, ten tries. Hold E: you catch and keep the ball. Let go: it flies to your
//            brother. Fly over your hoop with the ball: it goes in by itself, unless you are tucked up. Every pass that is caught in the air
//            before the dunk multiplies the points, and so does a trick with the ball in the hand. You must land on your feet.
//            A dunk or a ball on the ground uses one try. Hoops go up after a dunk, down after a miss; from try 4 on they move.
// AGAINST    one bed, ONE hoop over the middle, one ball. Let go: a shot, 1 point. Dunk: 2, with a trick more. First to 11.
//            Near him with E held, and the ball lower than your shoulder: you knock it out of his hand.
//
// HOW THE BALL IS SHARED. A ball in flight is worked out by both PCs alike (same steps from the same start), so it is never late. Whoever
// touches it writes a new page of its story: { n: page, by, pb: who wrote the page before, h: who holds it or -1, p, v, at, c: passes so far }.
// Two pages with the same number: the earlier touch wins, on both PCs and on the host (take()). Times are seconds of the match, the same on
// both PCs (since GO). What happens to a body, and the steal, is decided on the PC of the one it happens to.
//
// Events to the host ('ev'): ball { page }, basket { n }, lost { n }, dkdone { n, ok, name, tr, held }, swat { at, q }, grip { on }
// Pictures and sounds (out): dkmode dkok go dkserve dkslam dkpts dkmiss dkhoop dkend.  On the spot, on this PC: F.dk.fx [[name, data]]
// Buttons: { a: 'dunk' | 'dunkvs' }, { a: 'ready' }, { a: 'dkagain' } (both), { a: 'menu' }.   The hand: F.grab = true while E is held.
export const id = 'dunk';
export const KINDS = {
  dunk: { name: 'Slam Dunk', line: 'Throw the ball to your brother. He dunks.', side: 'together' },
  dunkvs: { name: 'Slam Dunk Duel', line: 'One ball, one hoop. First to 11.', side: 'against' },
};
const G = 9.81, PI = Math.PI, H = 1 / 240, BED = 1.15, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), r3 = (x) => Math.round(x * 1000) / 1000, hyp = Math.hypot;
export const on = (s) => !!s && s.ph === 'dunk' && !!s.dunk;
export const BALL = .15, RING = .36;
export const D = {
  tries: 10, to: 11, side: .66, spot: .74, low: 3.5, lowVs: 3.55, step: .2, top: 6.4, land: .75, fall: .6, tired: 30, basket: 3, moveFrom: 3,
  start: 4.2, grace: .7, swat: .7, throwFree: .28,
};
// how much the game helps the hand: reach of the catch (m from the shoulder), help for a throw (m/s), reach over the ring
export const HELP = { relaxed: { reach: 1.2, aim: 3, slam: .92 }, normal: { reach: 1.05, aim: 2.3, slam: .84 }, nasty: { reach: .9, aim: 1.3, slam: .74 } };
export const GOALS = [60, 150, 300];                    // bronze, silver, gold (together)
export const GROUND = .16;

// ------------------------------------------------------------ the hoops. h: { kind, y0, y1, at, mv }: both PCs work out where they are at a time t
const ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
export function hoop(h, i, t) {
  const y = h.y0 + (h.y1 - h.y0) * ease((t - h.at) / .9), m = h.mv ? ease((t - h.mv[1]) / 3) * h.mv[0] : 0;
  if (h.kind === 'dunkvs') return { x: Math.sin(t * .8) * .34 * m, y: y + Math.sin(t * 1.3) * .12 * m, side: 0 };
  const s = i ? 1 : -1; return { x: s * (2.8 + D.side) + Math.sin(t * .9 + i * 2) * .17 * m, y: y + Math.sin(t * 1.25 + i * PI) * .22 * m, side: s };
}
export const hoops = (h) => (h.kind === 'dunkvs' ? [0] : [0, 1]);
export const beds = (h) => (h.kind === 'dunkvs' ? [0] : [-2.8, 2.8]);

// ------------------------------------------------------------ the ball in flight. b.sp, b.sv: where it is now; b.st: that moment
export function wake(b) { b.sp = [...b.p]; b.sv = [...b.v]; b.st = b.at; b.dead = 0; b.in = 0; b.clean = b.why === 'throw'; b.hits = 0; return b; }
function step1(b, h, say) {
  const p = b.sp, v = b.sv, y0 = p[1]; v[1] -= G * H; v[0] *= 1 - .05 * H; p[0] += v[0] * H; p[1] += v[1] * H; b.st += H;
  // beds: a lively sheet that sags to the middle, and pads around it
  for (const x of beds(h)) { const d = p[0] - x, top = BED + BALL; if (Math.abs(d) > 2.5 || p[1] > top || y0 < top - .3) continue; const pad = Math.abs(d) > 2.15; p[1] = top; b.clean = false; b.c = 0; if (v[1] < -1) { say?.('bed', -v[1], pad); v[1] *= pad ? -.5 : -.76; v[0] *= .9; } else { v[1] = 0; v[0] += (-d * 1.6 - v[0] * .7) * H; } }
  if (p[1] < GROUND) { p[1] = GROUND; if (v[1] < -1) say?.('ground', -v[1]); b.clean = false; b.c = 0; if (!b.dead) b.dead = b.st; v[1] = v[1] < -.8 ? v[1] * -.55 : 0; v[0] *= .985; }
  for (const i of hoops(h)) {
    const r = hoop(h, i, b.st); if (Math.abs(p[1] - r.y) > 1.4 || Math.abs(p[0] - r.x) > 1.2) continue;
    // the board behind an outer hoop
    if (r.side) { const w = r.x + r.side * (RING + .1), d = (p[0] - w) * r.side; if (d > -BALL && d < .1 && p[1] > r.y - .12 && p[1] < r.y + .95 && v[0] * r.side > 0) { p[0] = w - r.side * BALL; v[0] *= -.62; say?.('board', Math.abs(v[0])); } }
    for (const k of [-1, 1]) { const x = r.x + k * RING, dx = p[0] - x, dy = p[1] - r.y, l = hyp(dx, dy) || 1e-6; if (l > BALL + .015) continue; const nx = dx / l, ny = dy / l, n = v[0] * nx + v[1] * ny; p[0] = x + nx * (BALL + .016); p[1] = r.y + ny * (BALL + .016); if (n < 0) { v[0] -= 1.5 * n * nx; v[1] -= 1.5 * n * ny; if (n < -.6) say?.('rim', -n); } }
    if (y0 > r.y && p[1] <= r.y && Math.abs(p[0] - r.x) < RING && !b.dead) { say?.('basket', i); b.in = b.st; v[0] *= .45; v[1] *= .75; }
  }
}
export function fly(b, h, t, say) { let n = 0; if (t - b.st > 4) b.st = t - 4; while (b.st + H <= t && n++ < 1000) step1(b, h, say); }

// ------------------------------------------------------------ the story of the ball. K: { log }, the last pages. True: this page counts
export function take(log, e) {
  const i = log.findIndex((x) => x.n === e.n), par = log.find((x) => x.n === e.n - 1);
  if (i >= 0) { const o = log[i]; if (o.by === e.by || o.by === 2 || !(e.at < o.at || e.at === o.at && !e.by) || par && par.by !== e.pb) return false; log.length = i; }
  else if (log.length && (!par || par.by !== e.pb)) return false;
  log.push({ n: e.n, by: e.by, at: e.at }); if (log.length > 8) log.shift(); return true;
}

// ------------------------------------------------------------ points
// what a trick with the ball is worth
export const worth = (kind, e) => (!e || !e.real || e.fell || e.failed ? 0 : kind === 'dunkvs' ? (e.diff >= 1 ? 4 : e.diff >= .5 ? 2 : e.diff > 0 ? 1 : 0) : Math.max(1, Math.round(e.diff * 10)));
export const base = (lv) => 2 + Math.floor(Math.max(0, lv) / 3);
export const medal = (p) => GOALS.filter((g) => p >= g).length;

// ------------------------------------------------------------ the host: start, buttons, clock
export function start(s, kind, out, again) {
  const was = on(s) && s.dunk.kind; if (was !== kind) s.sid++; const y = kind === 'dunk' ? D.low : D.lowVs;
  s.dunk = { kind, step: 'intro', t: 0, pt: 0, ok: [0, 0], help: s.mode, seed: Math.floor(Math.random() * 1e6), used: 0, lv: 0, pts: 0, sc: [0, 0], h: { kind, y0: y, y1: y, at: -9, mv: null }, b: null, log: [], pend: [null, null], list: [], stat: { slam: [0, 0], shot: [0, 0], drop: 0, fell: [0, 0], pass: 0, chain: 0, knock: [0, 0], up: 0 }, quiet: 0, turn: 0, won: -1 };
  s.ph = 'dunk'; s.pt = 0; s.cc = null; s.run = null; s.res = null; out.push(['dkmode', { kind }]); if (again) begin(s, out);
}
const to = (v, step) => { v.step = step; v.pt = 0; v.ok = [0, 0]; };
function begin(s, out) { const v = s.dunk; to(v, 'play'); v.t = -.5; serve(v, .9); out.push(['go', { from: 0 }]); }
// a new ball falls from the sky: together beside the one whose turn it is, on the inner side; against each other over the middle, a little to one side
function serve(v, wait = .8) { const vs = v.kind === 'dunkvs', i = v.turn; v.turn = 1 - i; v.b = { n: (v.b?.n || 0) + 1, by: 2, pb: v.b ? v.b.by : 2, h: -1, p: [vs ? 0 : (i ? 1 : -1) * 2.12, 8.2], v: [vs ? (i ? .35 : -.35) : 0, 0], at: r3(Math.max(0, v.t) + wait), c: 0, why: 'serve', to: vs ? -1 : i }; v.log = [{ n: v.b.n, by: 2, at: v.b.at }]; v.quiet = 0; }
export function stage(s) { const v = s.dunk, vs = v.kind === 'dunkvs'; return { id: s.sid, place: vs ? 1 : 4, g: G, beds: vs ? [0] : [-2.8, 2.8], fly: -1, kind: 'dunk', nudge: 0, high: null, bell: false, pi: 0, pk: 0, dunk: { kind: v.kind, live: v.step === 'play', h: v.h, b: v.b, last: last(v), help: v.help } }; }
const last = (v) => v.kind === 'dunk' && v.used + v.pend.filter(Boolean).length >= D.tries;                // no ball left
export function act(s, who, a, out) {
  const k = a.a, v = s.dunk; if (KINDS[k] && (s.ph === 'menu' || on(s) && v.step === 'end')) { start(s, k, out); return true; } if (!on(s)) return false;
  if (k === 'menu') { s.sid++; s.dunk = null; s.ph = 'dkoff'; return false; }
  if (k === 'dkagain' && v.step === 'end' && v.pt > .5 || k === 'ready' && v.step === 'intro') { v.ok[who] = v.ok[who] ? 0 : 1; out.push(['dkok', { who, on: v.ok[who] }]); if (v.ok[0] && v.ok[1]) { if (v.step === 'intro') begin(s, out); else start(s, v.kind, out, true); } }
  return true;
}
export function key(s, me, code) { if (!on(s) || code !== 'Enter') return null; const p = s.dunk.step; return p === 'intro' ? { a: 'ready' } : p === 'end' ? { a: 'dkagain' } : null; }
// somebody came back: points stay, a new ball falls
export function back(F, s) { if (F) F.dk = null; if (!on(s)) return; const v = s.dunk; v.re = true; v.pend = [null, null]; }
export function run(s, dt) { if (!on(s)) return; s.dunk.t += dt; s.dunk.pt += dt; }
export function step(s, dt, out) {
  if (!on(s)) return false; const v = s.dunk; v.t += dt; v.pt += dt;
  if (v.re) { v.re = false; if (v.step === 'play') { if (v.kind === 'dunk' && v.used >= D.tries) v.used = D.tries; serve(v, 1.6); out.push(['go', { from: r3(v.t + .5), again: 1 }]); } }
  if (v.step !== 'play') return true; v.quiet += dt;
  for (const i of [0, 1]) if (v.pend[i] && v.t - v.pend[i].at > 6) v.pend[i] = null;                             // his word never came
  // nobody can reach it: the hoop comes down
  if (v.quiet > D.tired && v.lv > 0) { v.quiet = D.tired - 12; move(v, -1, out); }
  if (v.kind === 'dunk' ? v.used >= D.tries : v.won >= 0) { v.over = (v.over || 0) + dt; if (v.over > 1.6) finish(s, out); }
  return true;
}
function move(v, d, out) { const y = v.h.y1, lo = v.kind === 'dunk' ? D.low : D.lowVs, l = v.lv; v.lv = Math.max(0, v.lv + d); const y1 = r3(Math.min(D.top, lo + D.step * v.lv)); if (y1 !== y) { v.h = { ...v.h, y0: y, y1, at: r3(v.t) }; out.push(['dkhoop', { up: y1 > y, y: y1 }]); } const m = v.kind === 'dunk' ? v.used >= D.moveFrom : Math.max(...v.sc) >= 5; if (m && !v.h.mv) v.h = { ...v.h, mv: [1, r3(v.t)] }; }
function finish(s, out) {
  const v = s.dunk; to(v, 'end'); if (v.kind === 'dunk') { const r = (s.dkrec ??= { best: 0, n: 0 }); v.rec = v.pts > r.best; v.was = r.best; r.best = Math.max(r.best, v.pts); r.n++; } else { (s.dkw ??= [0, 0])[v.won]++; } out.push(['dkend', { won: v.won, medal: medal(v.pts), rec: v.rec }]);
}
const golden = (v) => v.used + v.pend.filter(Boolean).length === D.tries - 1;
function award(v, who, what, out) {                                      // what: { how: 'slam' | 'shot', name, tr, c, lv, g }
  const vs = v.kind === 'dunkvs', b = what.how === 'slam' ? (vs ? 2 : base(what.lv)) : vs ? 1 : D.basket, c = vs ? 0 : what.c, t = (b + what.tr) * (1 + c) * (what.g ? 2 : 1), up = vs ? 0 : 1; v.used += up; v.pts += t; v.sc[who] += t; v.quiet = 0; v.stat.chain = Math.max(v.stat.chain, c); if (what.up) v.stat.up++; v.stat[what.how][who]++;
  v.list.push({ who, t, how: what.how, name: what.name, c }); if (v.list.length > 40) v.list.shift(); out.push(['dkpts', { who, how: what.how, b, tr: what.tr, name: what.name, c, g: what.g ? 1 : 0, t, up: what.up ? 1 : 0 }]);
  if (vs && v.won < 0 && v.sc[who] >= D.to) v.won = who; move(v, vs ? .5 : 1, out);
}
export function feel(s, who, e, out) {
  if (!on(s) || s.dunk.step !== 'play') return; const v = s.dunk, vs = v.kind === 'dunkvs';
  if (e.k === 'ball') {
    if (last(v) || v.won >= 0) return; const was = v.b; if (!take(v.log, e)) return; const { k, ...b } = e; v.b = b; out.push(['dkball', { n: b.n }]);
    if (b.why === 'grab' && b.c > (was?.c || 0)) { v.stat.pass++; v.quiet = Math.min(v.quiet, D.tired - 8); }
    if (b.why === 'swatted') v.stat.knock[1 - who]++;
    if (b.why === 'slam') { v.pend[who] = { n: b.n, c: b.c0 || 0, lv: v.lv, at: v.t, up: b.up, g: !vs && golden(v) }; out.push(['dkslam', { who, c: b.c0 || 0, up: b.up, g: v.pend[who].g }]); }
  } else if (e.k === 'basket') { const p = v.log.find((x) => x.n === e.n); if (!p || p.by !== who || v.cnt === e.n || last(v) || v.won >= 0) return; v.cnt = e.n; award(v, who, { how: 'shot', name: e.head ? 'Header' : e.own ? 'Shot' : 'Long shot', tr: e.head ? 2 : 0, c: e.c || 0, lv: v.lv, g: !vs && golden(v) }, out); }
  else if (e.k === 'dkdone') {
    const p = v.pend[who]; if (!p || p.n !== e.n) return; v.pend[who] = null;
    if (e.ok) award(v, who, { how: 'slam', name: e.name || '', tr: e.tr || 0, c: p.c, lv: p.lv, up: p.up, g: p.g }, out); else { if (!vs) v.used++; v.stat.fell[who]++; out.push(['dkmiss', { who, why: 'fell' }]); move(v, vs ? 0 : -1, out); }
  } else if (e.k === 'lost') {
    if (who || !v.b || e.n !== v.b.n || last(v) || v.won >= 0) return; if (!vs) { v.used++; v.stat.drop++; if (v.b.by < 2) v.turn = v.b.by; } else if (v.b.by < 2) v.turn = 1 - v.b.by; out.push(['dkmiss', { who: v.b.by, why: 'ground' }]); if (!vs) move(v, -1, out); if (!last(v)) serve(v);
  }
}

// ============================================================ on each PC: hands, my throws, my dunks
const A = [['armUL', 'armLL', 'handL', -1], ['armUR', 'armLR', 'handR', 1]], L1 = .28, L2 = .35;
const down = (q) => [2 * (q[0] * q[1] - q[3] * q[2]) * -1, -(1 - 2 * (q[0] * q[0] + q[2] * q[2])), -2 * (q[1] * q[2] + q[3] * q[0])];              // where local -y points
const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
function turn(q, d) { const a = down(q); let x = a[1] * d[2] - a[2] * d[1], y = a[2] * d[0] - a[0] * d[2], z = a[0] * d[1] - a[1] * d[0], w = 1 + a[0] * d[0] + a[1] * d[1] + a[2] * d[2]; if (w < 1e-4) { x = 0; y = 0; z = 1; w = 0; } const l = 1 / Math.hypot(x, y, z, w), r = qmul([x * l, y * l, z * l, w * l], q); q[0] = r[0]; q[1] = r[1]; q[2] = r[2]; q[3] = r[3]; }
const sg = (g) => (g.dkS ??= Object.fromEntries(g.seg.map((s) => [s.name, s])));
const natural = (g, a) => { const S = sg(g), s = S[A[a][0]].p, l = S[A[a][1]], d = down(l.q); return [l.p[0] + d[0] * L2 - s[0], l.p[1] + d[1] * L2 - s[1], l.p[2] + d[2] * L2 - s[2]]; };
export const shoulder = (g, a) => sg(g)[A[a][0]].p;
// both bones of one arm so that the palm is at offset o from the shoulder; the elbow hangs down and a little out
function bend(g, a, o) {
  const S = sg(g), u = S[A[a][0]], l = S[A[a][1]], hnd = S[A[a][2]]; let d = Math.hypot(o[0], o[1], o[2]) || 1e-6; const n = [o[0] / d, o[1] / d, o[2] / d]; d = clamp(d, .18, L1 + L2 - .004); const cs = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1), sn = Math.sqrt(1 - cs * cs); let h = [0, -1, A[a][3] * .7]; const k = h[0] * n[0] + h[1] * n[1] + h[2] * n[2]; h = h.map((x, i) => x - k * n[i]); const hl = Math.hypot(...h) || 1; h = h.map((x) => x / hl);
  const e = n.map((x, i) => x * L1 * cs + h[i] * L1 * sn), f = n.map((x, i) => x * d - e[i]), fl = Math.hypot(...f) || 1; turn(u.q, e.map((x) => x / L1)); turn(l.q, f.map((x) => x / fl)); for (let i = 0; i < 3; i++) { l.p[i] = u.p[i] + e[i]; hnd.p[i] = l.p[i] + f[i] / fl * .24; } hnd.q[0] = l.q[0]; hnd.q[1] = l.q[1]; hnd.q[2] = l.q[2]; hnd.q[3] = l.q[3];
}
const tucked = (g) => g.info.shape === 'tuck' && g.info.hip > 1.1 || g.info.shape === 'pike' && g.info.hip > 1.1;
const near2 = (g, p) => { const a = shoulder(g, 0), b = shoulder(g, 1), x = hyp(p[0] - a[0], p[1] - a[1]), y = hyp(p[0] - b[0], p[1] - b[1]); return x <= y ? [0, x] : [1, y]; };
export const myHoop = (K, i) => hoop(K.h, K.vs ? 0 : i, K.t);
// one arm of gymnast i goes where it is needed; the other PC works out the same from what it knows
function arms(K, g, i, dt) {
  const b = K.b, me = (g.dkA ??= { o: [null, null], w: [0, 0] }), holds = b && b.h === i, grip = K.grip[i]; let arm = -1, want = null, speed = 11;
  if (holds) {
    arm = b.a ?? 0; const r = myHoop(K, i), S = shoulder(g, arm), top = [r.x, r.y + BALL + .06, 0], d = hyp(top[0] - S[0], top[1] - S[1]);
    if (tucked(g) || g.info.phase === 'down') want = null; else if (d < 1.5 && g.info.phase === 'air') want = [top[0] - S[0], top[1] - S[1], -S[2] * .8]; else { const dir = K.vs ? (r.x > S[0] ? 1 : -1) : K.b.c ? r.side : -r.side; want = [dir * .34, .42, -S[2] * .5]; speed = 6; }
  } else if (K.hang[i] > K.t) { arm = K.hangA[i]; const r = myHoop(K, i), S = shoulder(g, arm); want = [r.x - Math.sign(r.x - S[0]) * RING - S[0], r.y - S[1], 0]; if (hyp(want[0], want[1]) > 1.1) want = null; }
  else if (b && b.h < 0 && grip && !b.dead && g.info.phase !== 'down' && !(K.free[i] > K.t)) { const [a, d] = near2(g, b.sp); if (d < 2.1) { arm = a; const S = shoulder(g, a); want = [b.sp[0] - S[0], b.sp[1] - S[1], -S[2] * .8]; } }
  else if (b && b.h === 1 - i && grip && K.vs) { const [a, d] = near2(g, b.sp); if (d < 1.4) { arm = a; const S = shoulder(g, a); want = [b.sp[0] - S[0], b.sp[1] - S[1], -S[2] * .8]; } }
  for (const a of [0, 1]) {
    const n = natural(g, a), t = a === arm && want ? want : n, l = Math.hypot(...t), m = t.map((x) => (l > .62 ? x * .62 / l : x)), o = (me.o[a] ??= [...n]); const k = (a === arm ? speed : 7) * dt, dd = Math.hypot(m[0] - o[0], m[1] - o[1], m[2] - o[2]);
    if (dd <= k) { for (let j = 0; j < 3; j++) o[j] = m[j]; if (t === n) continue; } else for (let j = 0; j < 3; j++) o[j] += (m[j] - o[j]) * k / dd; bend(g, a, o);
  }
}
const palm = (g, a) => { const S = shoulder(g, a), o = g.dkA.o[a]; const l = Math.hypot(...o) || 1, k = 1 + BALL * .75 / l; return [S[0] + o[0] * k, S[1] + o[1] * k, S[2] + o[2] * k]; };

// where a gymnast is T seconds from now, as well as anybody can tell: [x, y of the shoulders, in the air]
export function ahead(g, T, home) {
  const f = g.info, m = g.mass, c = g.c, vx = g.P[0] / m, vy = g.P[1] / m, on = .37; let T0 = T, y = c[1], v = vy, x = c[0]; if (f.phase === 'down') return [x, 2.3, false];
  if (f.phase === 'air') { const l = Math.max(0, f.left); if (T <= l) return [x + vx * T, y + vy * T - G * T * T / 2 + .35, true]; T0 = T - l; x += vx * l; } else T0 = T + (vy < 0 ? .14 : .28);
  x += (home - x) * .5; const next = clamp(f.next, .5, 2.2); for (let i = 0; i < 3; i++) { if (T0 < on) return [x, 2.1, false]; T0 -= on; if (T0 < next) return [x, 2.08 + G * next / 2 * T0 - G * T0 * T0 / 2 + .35, true]; T0 -= next; } return [x, 2.1, false];
}
// THE THROW: the hand's real speed, a push of the arm, and a gentle help (never more than HELP.aim) towards the brother or the hoop.
// ok: it will get there: he is in the air and can reach it, or it goes in
export function aim(F, vh) {
  const K = F.dk, b = K.b, g = F.g, me = F.me, p = b.sp, h = HELP[K.help] || HELP.normal; let raw, best = null, tx = 0;
  if (K.vs) { const r0 = myHoop(K, 0), d = r0.x - p[0]; raw = [vh[0] * .8 + d * 1.1, vh[1] * .8 + 2.6]; for (let T = .4; T < 1.25; T += .05) { const r = hoop(K.h, 0, K.t + T), v = [(r.x - p[0]) / T, (r.y + .03 - p[1]) / T + G * T / 2]; if (v[1] - G * T > -1.6) continue; const e = hyp(v[0] - raw[0], v[1] - raw[1]); if (!best || e < best.e) best = { e, v, T }; } }
  else { const o = F.hg, home = me ? -2.8 : 2.8, s = Math.sign(home); raw = [vh[0] + s * 5.1, vh[1] * .9 + 3]; for (let T = .55; T < 1.36; T += .05) { const [x, y, air] = ahead(o, T, home), v = [(x - s * .55 - p[0]) / T, (y + .1 - p[1]) / T + G * T / 2]; const e = hyp(v[0] - raw[0], v[1] - raw[1]) + (air ? 0 : 1.2); if (!best || e < best.e) best = { e, v, T, air }; } }
  let v = raw; if (best) { const dx = best.v[0] - raw[0], dy = best.v[1] - raw[1], l = hyp(dx, dy), k = Math.min(1, h.aim / (l || 1)); v = [raw[0] + dx * k, raw[1] + dy * k]; }
  v = [r3(clamp(v[0], -9, 9)), r3(clamp(v[1], -6, 11))]; const q = wake({ p: [...p], v, at: K.t, why: 'throw', c: 0 }), pts = []; let ok = false, air = false; const lim = K.vs ? 1.4 : 1.5;
  for (let i = 0; i < lim * 240; i++) { step1(q, K.h, (n) => { if (n === 'basket' && K.vs) ok = true; }); if (i % 10 === 9) { pts.push([q.sp[0], q.sp[1]]); if (!K.vs) { const T = (i + 1) / 240, o = ahead(F.hg, T, me ? -2.8 : 2.8); if (T > .3 && hyp(q.sp[0] - o[0], q.sp[1] - o[1]) < h.reach * .85) { ok = true; air = o[2]; break; } } else if (ok) break; } if (q.hits || q.dead || !q.clean) break; }
  return { v, pts, ok: ok && (K.vs || air), near: ok };
}

export function go(F, d, now) {
  const st = F.st; if (!st?.dunk) return; const vs = st.dunk.kind === 'dunkvs', K = F.dk = { t0: now - (d.from || 0) * 1000, t: d.from || 0, vs, h: st.dunk.h, help: st.dunk.help, log: [], b: null, grip: [false, false], free: [0, 0], safe: 0, hang: [0, 0], hangA: [0, 0], fx: [], hand: [], vh: [0, 0], past: [], slam: null, swat: -9, mineT: -9, line: null, grabT: 0, bump: 0, segs: null, conf: 0 };
  if (vs) for (const [g, s] of [[F.g, F.me], [F.hg, 1 - F.me]]) { g.spot = (s ? 1 : -1) * D.spot; g.place = { x: g.spot, z: 0 }; g.info.home = g.spot; } for (const g of [F.g, F.hg]) g.dkA = null; F.g.stand(undefined, undefined, F.up); sync(F, K); F.push = D.start;
}
// a page from the host that I do not know yet, or one that overrules mine
function sync(F, K) {
  const st = F.st.dunk, b = st.b; K.h = st.h; K.last = st.last; if (!b) return; const n = K.b ? K.b.n : -1; if (b.n > n || b.n === n && b.by !== K.b.by) { if (b.n === n && K.t - K.mineT < 1.5 && b.at > K.b.at) return; adopt(K, b, true); K.log = [{ n: b.n, by: b.by, at: b.at }]; } else if (b.n < n && K.t - K.mineT > 2.2 && K.b.by === F.me) { adopt(K, b, true); K.log = [{ n: b.n, by: b.by, at: b.at }]; }
}
function adopt(K, b, quiet) { const o = K.b; K.b = wake({ ...b, v: [...b.v] }); K.line = null; if (!quiet || b.by === 2) K.fx.push([b.why, { by: b.by, h: b.h, c: b.c, p: b.p, v: b.v, from: o ? [...o.sp] : null, up: b.up }]); if (b.why === 'slam' && !quiet) { K.hang[b.by] = K.t + .3; K.hangA[b.by] = o?.a ?? 0; } if (b.why === 'throw' || b.why === 'swatted') K.free[b.by] = b.at + (b.why === 'throw' ? D.throwFree : .5); }
// my page
function write(F, K, d) { const o = K.b, e = { n: o.n + 1, by: F.me, pb: o.by, h: -1, c: 0, ...d, at: r3(K.t) }; e.p = [r3(e.p[0]), r3(e.p[1])]; e.v = [r3(e.v[0]), r3(e.v[1])]; if (!take(K.log, e)) return false; adopt(K, e); K.mineT = K.t; F.out.push({ k: 'ball', ...e }); return true; }
export function heard(F, e) {
  const K = F.dk; if (!K || !F.st?.dunk) return; sync(F, K); if (e.k === 'grip') K.grip[1 - F.me] = e.on;
  else if (e.k === 'ball') { const { k, ...b } = e; if (take(K.log, b)) adopt(K, b); }
  else if (e.k === 'swat') {                                                 // he says he hit my hand: did he, by what I saw then?
    const b = K.b; if (b?.h !== F.me || e.at < K.safe || K.grabT > e.at) return; const w = K.past.reduce((a, x) => (Math.abs(x[0] - e.at) < Math.abs(a[0] - e.at) ? x : a), [-99, 0, 0]); if (Math.abs(w[0] - e.at) > .1 || hyp(w[1] - e.q[0], w[2] - e.q[1]) > .8) return; const s = F.me ? -1 : 1; write(F, K, { p: b.sp, v: [s * 1.1, 4.6], why: 'swatted' });
  }
}
export const clock = (F, now) => (F.dk ? (now - F.dk.t0) / 1000 : -1);
export function leave(F) { return !!F.st?.dunk; }

export function body(F, now) {
  const K = F.dk, st = F.st; if (!st?.dunk || !K || !F.g) return; const me = F.me, g = F.g, f = g.info, dt = clamp(clock(F, now) - K.t, .001, .1); K.t = clock(F, now); const t = K.t, h = HELP[K.help] || HELP.normal; sync(F, K);
  if (F.out.some((e) => e.k === 'up')) F.push = 3.6;                       // after a fall the bed helps him back up
  if (!!F.grab !== K.grip[me]) { K.grip[me] = !!F.grab; F.out.push({ k: 'grip', on: K.grip[me] }); }
  const b0 = K.b; if (!b0 || !st.dunk.live) { arms(K, g, me, dt); arms(K, F.hg, 1 - me, dt); return; }
  // the ball by itself
  if (b0.h < 0 && t > b0.at) fly(b0, K.h, t, (n, x, y) => { K.fx.push([n, { v: x, pad: y, p: [...b0.sp], i: n === 'basket' ? x : 0 }]); if (n === 'basket' && b0.by === me && b0.why !== 'slam') { const own = K.vs || x === me; F.out.push({ k: 'basket', n: b0.n, c: b0.clean ? b0.c : 0, own, head: b0.why === 'bump' ? 1 : 0 }); } });
  arms(K, g, me, dt); arms(K, F.hg, 1 - me, dt);
  const b = K.b; if (b.h >= 0) { const o = b.h === me ? g : F.hg; b.a ??= near2(o, b.p)[0]; const q = palm(o, b.a); b.sv = [clamp((q[0] - b.sp[0]) / dt, -9, 9), clamp((q[1] - b.sp[1]) / dt, -9, 9)]; b.sp = q; b.st = t; }
  // ---------- my dunk is only worth something when I land on my feet
  const s = K.slam; if (s) {
    if (F.out.some((e) => e.k === 'crash' || e.k === 'fell')) { F.out.push({ k: 'dkdone', n: s.n, ok: false }); K.slam = null; }
    else { const T = F.out.find((e) => e.k === 'touch'), tr = F.out.find((e) => e.k === 'trick'); if (T && !s.down) { s.down = t; if (T.bad) s.down = t; if (tr && !tr.fell) { const q = Math.abs(tr.quarters) / 4, held = q ? s.som >= q * .5 : s.tw >= Math.abs(tr.halves) * .25; s.tr = held ? worth(st.dunk.kind, tr) : 0; s.name = held && s.tr ? tr.name : ''; } } if (s.down && t - s.down > D.land || t - s.at > 4) { F.out.push({ k: 'dkdone', n: s.n, ok: true, tr: s.tr || 0, name: s.name || '' }); K.slam = null; } }
  }
  if (b.h !== me) K.line = null; if (b.at > t) return;
  if (b.h === me) {
    K.past.push([t, b.sp[0], b.sp[1]]); if (K.past.length > 50) K.past.shift(); K.hand.push([...b.sv]); if (K.hand.length > 4) K.hand.shift(); const vh = [0, 1].map((i) => K.hand.reduce((a, x) => a + x[i], 0) / K.hand.length);
    if (f.phase === 'air' && F.out.every((e) => e.k !== 'leave')) { K.som0 ??= Math.abs(f.som); K.tw0 ??= Math.abs(f.twist); } else { K.som0 = 0; K.tw0 = 0; }
    if (f.phase === 'down') { write(F, K, { p: b.sp, v: [vh[0] * .5 + (me ? -1 : 1) * (K.vs ? .6 : -.2), 3.6], why: 'loose' }); return; }
    // over the hoop with the ball, not tucked up, at the top or on the way down: it goes in
    const r = myHoop(K, me), S = shoulder(g, b.a), up = [r.x, r.y + BALL + .06], reach = hyp(up[0] - S[0], up[1] - S[1]);
    if (!K.last && f.phase === 'air' && !tucked(g) && f.vy < 1 && reach < h.slam && t - K.grabT > .08) {
      const c0 = b.c, head = sg(g).head.p[1] < sg(g).pelvis.p[1] ? 1 : 0, som = Math.abs(f.som) - (K.som0 || 0), tw = Math.abs(f.twist) - (K.tw0 || 0); if (write(F, K, { p: [r.x, r.y - .2], v: [-r.side * .85 + (K.vs ? (me ? -.5 : .5) : 0), -5], why: 'slam', c0, up: head })) { K.slam = { n: K.b.n, at: t, som, tw }; K.free[me] = t + .5; } return;
    }
    K.line = aim(F, vh); if (!F.grab && t - K.grabT > .1) { write(F, K, { p: b.sp, v: K.line.v, c: b.c, why: 'throw' }); K.line = null; } return;
  }
  K.som0 = K.tw0 = undefined;
  if (b.h === 1 - me) {                                                      // his ball: can I knock it out of his hand?
    if (K.vs && F.grab && t - K.swat > D.swat && f.phase !== 'down') { const [a, d] = near2(g, b.sp), S = shoulder(g, a); if (d < h.reach + .02 && S[1] > b.sp[1] - .3) { K.swat = t; F.out.push({ k: 'swat', at: r3(t), q: [r3(b.sp[0]), r3(b.sp[1])] }); K.fx.push(['swing', { by: me, p: [...b.sp] }]); } } return;
  }
  if (b.dead) { if (!me && t - b.dead > D.fall && K.lost !== b.n) { K.lost = b.n; F.out.push({ k: 'lost', n: b.n }); } return; }
  if (K.last) return; const free = !(K.free[me] > t);
  // ---------- I catch it
  if (F.grab && free && f.phase !== 'down') { const [a, d] = near2(g, b.sp); if (d < h.reach) { const his = b.by === 1 - me && b.why === 'throw' && b.clean, air = f.phase === 'air', c = !b.clean ? 0 : his ? (air ? Math.min(5, b.c + 1) : b.c) : b.c; if (write(F, K, { h: me, p: b.sp, v: [0, 0], c, a, why: 'grab', air })) { K.b.a = a; K.b.sp = [...b.sp]; K.grabT = t; K.safe = t + D.grace; K.hand.length = 0; K.past.length = 0; K.som0 = f.phase === 'air' ? Math.abs(f.som) : 0; K.tw0 = f.phase === 'air' ? Math.abs(f.twist) : 0; } return; } }
  // ---------- it bounces off me, and my landing throws it up from the bed
  const land = F.out.find((e) => e.k === 'touch'), bx = K.vs ? 0 : me ? 2.8 : -2.8; if (land && Math.abs(b.sp[0] - bx) < 2.1 && b.sp[1] < BED + BALL + .3 && b.sp[1] > BED) { write(F, K, { p: b.sp, v: [(g.c[0] - b.sp[0]) * .35, 3.2 + .55 * Math.min(8, land.v || 3)], why: 'pop' }); return; }
  const S = sg(g), P = [['head', .17, .15], ['chest', .2, .2], ['pelvis', .18, 0], ['legLL', .1, 0], ['legLR', .1, 0], ['footL', .1, 0], ['footR', .1, 0]], old = K.segs; K.segs = P.map(([n, , o]) => { const q = S[n], d = down(q.q); return [q.p[0] - d[0] * o, q.p[1] - d[1] * o]; });
  if (old && free && t > K.bump) for (let i = 0; i < P.length; i++) { const c = K.segs[i], x = b.sp[0] - c[0], y = b.sp[1] - c[1], l = hyp(x, y) || 1e-6; if (l > BALL + P[i][1]) continue; const vx = clamp((c[0] - old[i][0]) / dt, -9, 9), vy = clamp((c[1] - old[i][1]) / dt, -9, 9), nx = x / l, ny = y / l, n = (b.sv[0] - vx) * nx + (b.sv[1] - vy) * ny; if (n > -.4) continue; K.bump = t + .15; write(F, K, { p: [c[0] + nx * (BALL + P[i][1] + .01), c[1] + ny * (BALL + P[i][1] + .01)], v: [clamp(b.sv[0] - 1.65 * n * nx, -8, 8), clamp(b.sv[1] - 1.65 * n * ny, -8, 9)], why: 'bump', c: 0, part: P[i][0] }); break; }
}

// ------------------------------------------------------------ bots for tests (H = Hands of online.js). They hold E like people do: late, early, or not at all
const SKILL = { first: { hold: .75, wait: .5, chain: 1, trick: 0, eye: .45 }, beginner: { hold: .85, wait: .4, chain: 1, trick: .15, eye: .6 }, average: { hold: .95, wait: .25, chain: 1, trick: .7, eye: .85 }, master: { hold: 1, wait: .12, chain: 3, trick: 1, eye: 1 } };
export function wish(H) {
  const F = H.se.floor, K = F.dk, me = H.se.me, k = SKILL[H.level] || SKILL.average; if (H.idle || !K?.b || K.b.h !== me || !on(H.se.s) || H.se.s.dunk.step !== 'play') return ''; if (H.p.stage === 'go' || H.p.stage === 'load') return H.want; if (!(K.vs || K.b.c >= H.goal)) return '';
  const r = myHoop(K, me), need = Math.max(.98, Math.sqrt(8 * Math.max(.1, r.y - 2.75) / G) + .1), fly = F.g.info.next; if (!H.tricky || fly < need) return ''; return H.level === 'master' && fly > 1.6 ? 'Double back (tuck)' : 'Back somersault (tuck)';
}
export function rival(H, u, twist0) {
  const F = H.se.floor, K = F.dk, me = H.se.me, k = SKILL[H.level] || SKILL.average, r = H.r; if (H.idle) { u.push = u.tuck = u.pike = u.straight = false; u.lean = 0; u.twist = twist0; F.grab = false; return; } if (!K?.b || !on(H.se.s)) { F.grab = false; return; }
  const b = K.b, t = K.t; if (H.page !== b.n) { H.page = b.n; H.at = t; H.sees = t + k.wait * (.6 + .8 * r()); H.will = r() < k.hold; if (b.h === me) { H.goal = Math.max(1, Math.ceil(k.chain * (.4 + .6 * r()))); H.tricky = r() < k.trick; H.shoot = r() < (H.level === 'master' ? .2 : .4); H.rel = t + k.wait + .25 + r() * .5; } }
  if (b.h === me) {
    const L = K.line, i = F.g.info; F.grab = true; if (K.vs) { if (H.shoot && t > H.rel && L && (r() < k.eye ? L.ok : r() < .05)) F.grab = false; else if (t - H.at > 9 && L?.ok) F.grab = false; }
    else if (b.c < H.goal) { if (t > H.rel && L && (r() < k.eye ? L.ok : r() < .06)) F.grab = false; } return;
  }
  F.grab = H.will ? t > H.sees : t > H.sees + .5; if (!H.will && t - H.at > 2.5) H.will = true;
}

// ------------------------------------------------------------ the picture cards
const O = '#ff8a1f', B = '#35a7ff', Y = '#ffd23f', P = (x, y, c, a = 0, arm = 'M0-16L-17-30M0-16L17-30') => `<g transform="translate(${x} ${y}) rotate(${a})" stroke="${c}" stroke-width="9" stroke-linecap="round" fill="none"><circle cx="0" cy="-34" r="9" fill="#ffd9b8" stroke="none"/><path d="M0-20V2M0 2L-8 28M0 2L8 28${arm}"/></g>`;
const ball = (x, y, r = 12) => `<g transform="translate(${x} ${y})"><circle r="${r}" fill="#e8743b" stroke="#3a1a10" stroke-width="2.5"/><path d="M${-r} 0H${r}M0 ${-r}V${r}" stroke="#3a1a10" stroke-width="2" fill="none"/></g>`, ringP = (x, y) => `<path d="M${x - 21} ${y}l7 26h28l7-26" fill="none" stroke="#fff" stroke-width="2.5" stroke-dasharray="4 3"/><ellipse cx="${x}" cy="${y}" rx="22" ry="6" fill="none" stroke="#ff5a36" stroke-width="5"/>`, bedP = (x, w) => `<path d="M${x} 162h${w}" stroke="#2f6fe0" stroke-width="9"/><path d="M${x + 5} 166v22M${x + w - 5} 166v22" stroke="#aeb7c4" stroke-width="6"/>`;
const arr = (d, c = Y) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round" stroke-dasharray="1 11" marker-end="url(#dka)"/>`, solid = (d) => `<path d="${d}" fill="none" stroke="${Y}" stroke-width="7" stroke-linecap="round" marker-end="url(#dka)"/>`, tx = (x, y, s, c = '#fff', z = 28) => `<text x="${x}" y="${y}" fill="${c}" font-family="Bungee" font-size="${z}" text-anchor="middle">${s}</text>`, cap = (x, y, s, dn) => `<g transform="translate(${x} ${y})"><rect x="0" y="${dn ? 5 : 0}" width="42" height="38" rx="8" fill="${dn ? Y : '#fff7e8'}"/>${dn ? '' : '<path d="M3 40h36" stroke="#b8ae9a" stroke-width="5" stroke-linecap="round"/>'}${tx(21, dn ? 33 : 28, s, '#1c1330', 23)}</g>`;
const pic = (x) => `<svg viewBox="0 0 340 196"><defs><marker id="dka" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="${Y}"/></marker></defs><rect width="340" height="196" rx="16" fill="#31507c"/>${x}</svg>`;
const REACH = 'M0-16L-17-30M0-16L28-34', LEFT = 'M0-16L-28-34M0-16L17-30';
export const PAGES = {
  dunk: [
    [bedP(20, 130) + bedP(190, 130) + P(80, 116, O, 0, REACH) + P(258, 100, B, 0, LEFT) + ball(228, 58) + arr('M118 74Q166 16 212 46') + cap(24, 20, 'E', 1) + tx(96, 50, 'HOLD', Y, 20) + tx(284, 184, '', '#fff'), 'Hold E: catch. Let go: throw to him.'],
    [bedP(90, 160) + ringP(248, 74) + P(190, 78, B, 0, 'M0-16L-17-30M0-16L46-40') + ball(243, 44) + solid('M284 40V104') + cap(24, 20, 'E', 1) + tx(96, 50, 'HOLD', Y, 20), 'Keep holding E. Fly over the hoop: dunk.'],
    [P(56, 74, O, 0, REACH) + ball(98, 34) + tx(66, 146, 'PASS', '#fff', 20) + tx(66, 176, 'x2', Y, 28) + tx(120, 92, '+', '#fff', 30) + P(176, 74, B, 150) + ball(202, 98) + tx(172, 146, 'FLIP', '#fff', 20) + tx(172, 176, '+5', Y, 28) + tx(230, 92, '+', '#fff', 30) + ringP(286, 66) + ball(286, 46) + tx(286, 146, 'DUNK', '#fff', 20) + tx(286, 176, '2', Y, 28), 'More passes, more points. Tricks too. Land on your feet.'],
  ],
  dunkvs: [
    [bedP(40, 260) + ringP(170, 60) + P(84, 122, O, 0, REACH) + P(256, 112, B, 0, LEFT) + ball(170, 116) + solid('M170 82V94') + cap(16, 16, 'E', 1), 'Hold E: grab the ball before your brother.'],
    [bedP(40, 260) + ringP(170, 78) + P(112, 82, O, 0, 'M0-16L-17-30M0-16L46-42') + ball(164, 46) + tx(84, 34, '2', Y, 34) + P(262, 120, B, 0, LEFT) + arr('M232 84Q204 30 184 56') + tx(268, 62, '1', Y, 34), 'Over the hoop: 2 points. Let go: 1 point.'],
    [bedP(40, 260) + P(118, 122, O, 0, REACH) + P(196, 90, B, 0, 'M0-16L-34-2M0-16L17-30') + ball(150, 84) + `<path d="M150 58V44M130 66L120 56M172 62l8-12" stroke="${Y}" stroke-width="5" stroke-linecap="round"/>` + cap(284, 20, 'E', 1), 'Hold E near his ball: it falls out.'],
  ],
};
export const pages = (kind) => PAGES[kind].map(([h, text]) => ({ svg: pic(h), text }));
