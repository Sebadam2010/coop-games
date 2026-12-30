// DOUBLE BOUNCE, mode ROOFTOPS: bounce across a town. roof = together, roofrace = against each other. Pure: no DOM, no three.js.
// Hooks as in versus.js (PLAN.md, "Modes as plug-ins"). State: s.roof (gone in the menu), s.roofB = records that stay.
//
// THE TOWN is worked out by both PCs from the seed: town(v).at(i) = bed i { x, y, w, kind, flag, wide, van }. bedX(b, t) is where a van is now.
// THE JUMP. physics.js knows one height for all beds and no way to travel, so each body's World holds ONE bed, and that bed is
// the one he stands on or flies to (ride() below puts it there, and lends BED.y and BED.w for the length of a step).
// Honest: how high he flies, how long, his turns, his landing. Given (search HELP):
//   1 the way over     holding RIGHT or LEFT at take-off gives him a sideways speed, at most REACH m/s; no body could lean that far
//   2 landing help     he aims at the middle of the next bed. Pressed too late: he falls short. Too low: he falls short
//   3 green is true    if the ring was green when he touched, he gets there: up to 1 m is added
//   4 soft feet        the sideways speed goes out in the last 0.09 s, or he would trip over his feet
//   5 the same beat    before a wide gap both drift a little towards landing together
// WHAT HIS PC SENDS ('ev'): hop { to, from, tr, mid }  he came down on another bed;  miss { bed }  he fell;  star { i, k };  press { bed }  the red button
// SHOUTS (out): go, roofnew, roofok, roofhop, roofmiss, rooffree, roofstar, roofflag, roofdown, rooftrick, roofpair, roofwon
// Buttons: { a: 'roof' | 'roofrace' }, { a: 'roofok' } = NEXT (again: taken back), { a: 'rooffresh' } a new town, { a: 'menu' }
import { BED, World } from './physics.js';
export const id = 'roof';
export const KINDS = { roof: { name: 'Rooftops', line: 'Bounce across the town together', side: 'together' }, roofrace: { name: 'Rooftop Race', line: 'Who is first at the flag?', side: 'against' } };
export const on = (s) => !!s && s.ph === 'roof' && !!s.roof;
const G = 9.81, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), abs = Math.abs, SELF = { w: BED.w, y: BED.y };
export const hash = (a, b = 0) => { let t = (a * 7919 + b * 104729 + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// ------------------------------------------------------------ the town
// k: speed he leaves with; w: length; tear: so many landings, then it is gone for a while
export const SORT = {
  tramp: { name: 'Trampoline', k: 1, w: 4.3 },
  awning: { name: 'Awning', k: 1, w: 4.3, tear: 4, line: 'Tears after 4 landings' },
  water: { name: 'Water bed', k: .93, w: 4.3, line: 'You bounce lower' },
  van: { name: 'Bouncy van', k: 1.03, w: 4.3, line: 'It drives to and fro' },
  line: { name: 'Washing line', k: 1.09, w: 3.5, line: 'Throws you higher' },
};
// hand-made pieces. [kind, metres to it from the bed before, step up or down, wide?]; the last bed of each piece carries a flag.
// d: from which district on. Never a wide gap straight after a bed that tears or drives
const T = 'tramp', A = 'awning', W = 'water', N = 'van', L_ = 'line';
export const PIECES = [
  { d: 0, b: [[T, 6, 0], [T, 6, .2], [T, 6.1, -.3], [T, 6.2, .2]] },
  { d: 0, b: [[T, 6, -.2], [L_, 5.8, 0], [T, 6.2, .3], [T, 6.1, 0]] },
  { d: 1, b: [[T, 6.4, .3], [A, 6.3, -.2], [T, 6.4, .2], [T, 11.2, 0, 1]] },
  { d: 1, b: [[W, 6.2, -.4], [T, 6.3, .3], [L_, 6.2, .3], [T, 6.6, -.5]] },
  { d: 1, b: [[T, 6.4, 0], [N, 6.6, -.3], [T, 6.5, .2], [T, 6.4, .3]] },
  { d: 2, b: [[A, 6.6, .2], [A, 6.6, .2], [T, 6.8, -.6], [T, 11.4, .2, 1], [T, 6.4, 0]] },
  { d: 2, b: [[L_, 6.4, .3], [L_, 6.5, .4], [T, 7.2, -.8], [W, 6.6, 0], [T, 6.6, .3]] },
  { d: 2, b: [[N, 6.8, 0], [N, 7, 0], [T, 6.8, .3], [T, 6.8, -.4]] },
  { d: 2, b: [[W, 6.6, -.3], [W, 6.5, 0], [T, 6.5, .4], [T, 11.4, -.4, 1]] },
  { d: 3, b: [[T, 7.2, .4], [A, 7.2, .3], [L_, 6.8, .2], [T, 7.8, -.9], [T, 7.2, 0]] },
  { d: 3, b: [[N, 7.2, .2], [A, 7.2, .2], [T, 7.2, 0], [T, 11.6, .4, 1], [T, 7.2, -.6]] },
  { d: 3, b: [[T, 7.4, .5], [T, 7.4, .4], [W, 7.6, -.9], [L_, 6.8, .3], [T, 7.4, 0]] },
  { d: 4, b: [[N, 7.6, .3], [L_, 7.2, .3], [T, 11.8, .5, 1], [A, 7.8, -.6], [T, 7.8, -.3]] },
  { d: 4, b: [[A, 7.8, .4], [N, 7.8, 0], [A, 7.8, .3], [T, 8.4, -1], [T, 7.8, .3]] },
  { d: 4, b: [[T, 7.8, .5], [T, 11.8, 0, 1], [T, 11.8, .4, 1], [T, 8, -.8]] },
];
export const PARTS = ['The Gardens', 'Market Street', 'The Old Town', 'The Harbour', 'The Church', 'Above the Clouds'], PART = 9;                // a new part of the town every nine beds
export const partOf = (i) => Math.min(PARTS.length - 1, Math.floor(i / PART)), RACE = 14, LOW = 2.6, HIGH = 5.4;
const towns = {}; export function town(v) {
  const key = v.seed + v.kind, was = towns[key]; if (was) return was; for (const k in towns) if (Object.keys(towns).length > 3) delete towns[k];
  const race = v.kind === 'roofrace', l = [{ i: 0, x: 0, y: 3.2, w: 4.3, kind: T, flag: true, wide: false, d: 0, dy: 0 }], used = []; let n = 0;
  const more = () => {
    const at = l.length - 1, d = race ? 1 + (at > 6) : at < 4 ? 0 : clamp(Math.floor((at + 3) / PART), 1, 4), can = PIECES.filter((p) => (p.d === d || p.d === d - 1 && d > 1) && !used.slice(-3).includes(p) && !(race && p.b.some((b) => b[3]))), all = can.length ? can : PIECES.filter((p) => p.d === d && !(race && p.b.some((b) => b[3]))), p = all[Math.floor(hash(v.seed, ++n) * all.length)]; used.push(p);
    p.b.forEach(([kind, dx, dy, wide], k) => { const a = l[l.length - 1]; if (a.y + dy > HIGH || a.y + dy < LOW) dy = -dy; const i = l.length, b = { i, x: a.x + dx, y: Math.round((a.y + dy) * 100) / 100, w: SORT[kind].w, kind, flag: k === p.b.length - 1, wide: !!wide, d: dx, dy }; if (kind === N) b.van = { a: .55 + .08 * d, w: .8 + .1 * d, o: hash(v.seed, 900 + i) * 6.28 }; if (race) b.flag = i === RACE; l.push(b); });
  };
  return (towns[key] = { race, list: l, at(i) { while (l.length <= i + 1) more(); return l[Math.max(0, i)]; } });
}
export const bedX = (b, t) => (b.van ? b.x + b.van.a * Math.sin(b.van.w * t + b.van.o) : b.x);
// stars over the gap before bed i: three on the way, one more high up. The same on both PCs
export function stars(v, i) { const T0 = town(v), b = T0.at(i), a = T0.at(i - 1); if (i < 1) return []; const top = Math.max(a.y, b.y) + 2.1, x0 = a.x + a.w / 2, x1 = b.x - b.w / 2, m = (x0 + x1) / 2, l = [[m - .9, top + .25], [m, top + .4], [m + .9, top + .25]]; if (i % 3 === 0) l.push([m, top + 1.55]); return l.map(([x, y], k) => ({ x, y, k, big: k === 3 })); }
export const spot = (st, who) => (st.lane ? 0 : who ? .55 : -.55), laneZ = (st, who) => (st.lane ? (who ? -1.55 : 1.55) : 0);

// ------------------------------------------------------------ the jump. v: speed up; REACH: m/s sideways
export const REACH = 5, THROWN = 6.6, SOFT = .09, HIP = .93, BUTTON = 1.05, STAR = .62, CAP = 10.2;
export const fly = (v, dy) => { const q = v * v - 2 * G * dy; return q <= 0 ? 0 : (v + Math.sqrt(q)) / G; };                                           // s until he is down on a bed dy higher
const far = (t, vx) => Math.max(0, vx * (t - SOFT / 2));
// can he get from x0 to bed b with this speed? 'low' | 'go'; a wide gap: 'two' = only when both land together
export function can(b, x0, dir, v, dy, thrown = 0, now = 0) { if (b.wide && dir > 0 && thrown < .25) return 'two'; const t = fly(v, dy), d = far(t, REACH + (THROWN - REACH) * thrown), need = abs(bedX(b, now + t) - x0) - b.w / 2 + .3; return t && d >= need ? 'go' : 'low'; }

// ------------------------------------------------------------ the host: start, buttons, what happened
const man = (bed) => ({ bed, hang: 0, tp: 0, falls: 0, stars: 0, tricks: 0, pend: null, best: null, saves: 0, hopT: -9, far: bed });
export function start(s, kind, out, again) {
  const n = again || on(s) ? 1 : 0; s.sid++; s.roofB ??= { far: 0, pts: 0, race: [0, 0] };
  s.roof = { kind, step: 'intro', t: 0, pt: 0, seed: Math.floor(Math.random() * 1e6), ok: [0, 0], P: [man(0), man(0)], flag: 0, far: 0, pts: 0, kept: 0, downs: 0, got: {}, tears: {}, best: 0, won: -1, n };
  s.ph = 'roof'; s.pt = 0; s.cc = null; s.run = null; s.res = null; out.push(['roofnew', { kind }]); if (again) begin(s, out);
}
const to = (v, step) => { v.step = step; v.pt = 0; v.ok = [0, 0]; };
export function stage(s) {
  const v = s.roof, T0 = town(v), x = v.P.map((p) => T0.at(p.bed).x), lane = v.kind === 'roofrace', st = { id: s.sid, place: 0, g: G, beds: [x[0], x[1] + (x[0] === x[1] ? .001 : 0)], fly: -1, kind: 'roof', nudge: 0, high: null, bell: false, pi: 0, pk: 0, roof: v.kind, live: v.step === 'play', seed: v.seed, lane, hang: v.P.map((p) => p.hang), at: v.P.map((p) => p.bed), tp: v.P.map((p) => p.tp), btn: button(v), clock: v.t };
  return st;
}
// the red button: it brings the brother here. When he hangs: on the next bed (on this one, if a wide gap comes next: that takes two).
// When he is left behind a wide gap or three beds back: on the next bed after it
export function button(v) {
  if (v.kind !== 'roof' || v.step !== 'play') return -1; const T0 = town(v), [a, b] = v.P, h = a.hang ? 0 : b.hang ? 1 : -1; if (a.hang && b.hang) return -1; const ahead = h >= 0 ? 1 - h : a.bed === b.bed ? -1 : a.bed > b.bed ? 0 : 1; if (ahead < 0) return -1;
  const p = v.P[ahead], o = v.P[1 - ahead]; if (h < 0) { let wide = false; for (let i = o.bed + 1; i <= p.bed; i++) wide ||= T0.at(i).wide; return wide ? p.bed : p.bed - o.bed >= 3 ? p.bed : -1; } return T0.at(p.bed + 1).wide ? p.bed : p.bed + 1;
}
export function act(s, who, a, out) {
  const k = a.a; if (k === 'roof' || k === 'roofrace') { if (s.ph === 'menu' || on(s) && ['end', 'down'].includes(s.roof.step)) { start(s, k, out); return true; } return on(s); } if (!on(s)) return false; const v = s.roof;
  if (k === 'menu') { record(s); s.sid++; s.roof = null; s.ph = 'roofoff'; return false; }
  if (k === 'roofok' && ['intro', 'down', 'end'].includes(v.step) && (v.step === 'intro' || v.pt > .5)) { v.ok[who] = v.ok[who] ? 0 : 1; out.push(['roofok', { who, on: v.ok[who] }]); if (v.ok[0] && v.ok[1]) { if (v.step === 'end') start(s, v.kind, out, true); else begin(s, out); } }
  else if (k === 'rooffresh' && v.step === 'down') { record(s); start(s, v.kind, out, true); }
  return true;
}
export const key = (s, code) => (on(s) && code === 'Enter' && s.roof.step !== 'play' ? { a: 'roofok' } : null);
const record = (s) => { const v = s.roof, B = (s.roofB ??= { far: 0, pts: 0, race: [0, 0] }); if (v.kind !== 'roof') return; v.fresh = v.far > B.far; B.far = Math.max(B.far, v.far); B.pts = Math.max(B.pts, v.pts); };
function begin(s, out) {
  const v = s.roof; if (v.step === 'down') { v.pts = v.kept; v.far = v.flag; for (const i in v.got) if (+i > v.flag) delete v.got[i]; } v.P.forEach((p) => { p.bed = v.flag; p.hang = 0; p.pend = null; p.hopT = -9; p.far = v.flag; }); v.tears = {}; to(v, 'play'); if (!v.flag && !v.downs) v.t = 0; out.push(['go', { from: v.t, roof: 1 }]);
}
// somebody came back, or a saved run was opened: both start from the bed they were on
export function back(F, s) { if (F) F.roof = null; if (on(s)) { s.roof.re = true; for (const p of s.roof.P) p.pend = null; } }
export function run(s, dt) { if (!on(s)) return; s.roof.t += dt; s.roof.pt += dt; }
export function step(s, dt, out) {
  if (!on(s)) return false; const v = s.roof; v.t += dt; v.pt += dt; if (v.re) { v.re = false; if (v.step === 'play') out.push(['go', { from: v.t + .5, roof: 1, again: 1 }]); }
  if (v.step !== 'play') return true; v.P.forEach((p, i) => { if (p.pend && (p.pend.left -= dt) <= 0) { const q = p.pend; p.pend = null; p.tricks++; v.pts += q.p; if (!p.best || q.p > p.best.p) p.best = { name: q.name, p: q.p }; out.push(['rooftrick', { who: i, name: q.name, p: q.p }]); } });
  for (const k in v.tears) if (v.tears[k] < 0 && (v.tears[k] += dt) >= 0) delete v.tears[k];
  if (v.kind === 'roof' && v.P[0].hang && v.P[1].hang) { v.downs++; record(s); to(v, 'down'); out.push(['roofdown', { far: v.far }]); } return true;
}
export const points = (t) => Math.round((t.diff * 100 + 10) * t.exec / 10);
export function feel(s, who, e, out) {
  if (!on(s) || s.roof.step !== 'play') return; const v = s.roof, p = v.P[who], o = v.P[1 - who], T0 = town(v), race = v.kind === 'roofrace';
  if (e.k === 'fell' || e.k === 'crash') { p.pend = null; return; }
  if (e.k === 'hop' && !p.hang) {
    p.bed = clamp(e.to | 0, 0, p.bed + 1); p.hopT = v.t; const b = T0.at(p.bed); let news = 0; if (p.bed > p.far) p.far = p.bed;
    if (p.bed > v.far) { news = 1; v.far = p.bed; if (!race) v.pts += 10; for (const i in v.got) if (+i < v.far - 6) delete v.got[i]; }
    if (!race && news && o.bed === p.bed && !o.hang) news = 0; out.push(['roofhop', { who, to: p.bed, first: news }]);
    if (!race && o.bed === p.bed && !o.hang && v.t - o.hopT < .45 && e.from === p.bed - 1 && v.pairAt !== p.bed) { v.pairAt = p.bed; v.pts += 15; out.push(['roofpair', { to: p.bed, p: 15 }]); }
    if (e.tr && e.from < p.bed) p.pend = { left: .75, name: e.tr.name, p: points(e.tr) * (b.wide ? 2 : 1) };
    if (race) { if (p.bed >= RACE) { v.won = who; s.roofB.race[who]++; to(v, 'end'); out.push(['roofwon', { who }]); } }
    else if (b.flag && p.bed > v.flag) { v.flag = p.bed; v.kept = v.pts; out.push(['roofflag', { who, i: p.bed, part: partOf(p.bed) }]); }
  }
  else if (e.k === 'touchbed') { const b = T0.at(e.bed | 0), n = SORT[b.kind].tear; if (n) { const c = v.tears[b.i] || 0; if (c >= 0) { v.tears[b.i] = c + 1; if (c + 1 >= n) { v.tears[b.i] = -5; out.push(['rooftear', { bed: b.i }]); } } } }
  else if (e.k === 'press') { if (button(v) === e.bed && p.bed === e.bed && !p.hang) { const was = o.hang; o.hang = 0; o.bed = e.bed; o.far = Math.max(o.far, o.bed); o.tp++; p.saves++; out.push(['rooffree', { who: 1 - who, by: who, bed: e.bed, was }]); } }
  else if (e.k === 'miss' && !p.hang) { p.falls++; p.pend = null; if (race) p.tp++; else p.hang = 1; out.push(['roofmiss', { who, bed: p.bed, why: e.why }]); }
  else if (e.k === 'star') { const i = e.i | 0, k = e.n | 0, bit = 1 << k, m = race ? who + '' : ''; if (stars(v, i)[k] && !((v.got[i + m] || 0) & bit)) { v.got[i + m] = (v.got[i + m] || 0) | bit; const q = k === 3 ? 15 : 5; if (!race) v.pts += q; p.stars++; out.push(['roofstar', { who, i, k, p: q }]); } }
}

// ------------------------------------------------------------ on each PC: my own body (F = Floor of online.js)
// F.roof: bed: where I am or fly to; vx: my way over; hold: how long the arrow is down; bub: the bubble I hang in; ring: what the next bed tells me
export const clock = (F, now) => (F.roof ? (now - F.roof.t0) / 1000 : 0);
const lend = (b, bed, f) => { BED.y = b.y; BED.w = b.w; bed.ax = b.w / (BED.nx - 1); try { return f(); } finally { BED.y = SELF.y; BED.w = SELF.w; } };
const still = (bed) => { bed.y.fill(0); bed.v.fill(0); bed.live = 0; };
function install(F, now, t) {
  const st = F.st, v = { seed: st.seed, kind: st.roof }, T0 = town(v), me = F.me, L = F.roof = { v, T0, w: F.w, t0: now - t * 1000, bed: st.at[me], hisBed: st.at[1 - me], tp: st.tp[me], dir: 0, hold: 0, offT: 9, vx: 0, way: 0, steer: 0, bub: null, armed: false, ring: 'low', green: false, z: [laneZ(st, 0), laneZ(st, 1)], got: {}, n: 0, down: 0, late: 0, quiet: 0 };
  F.w.beds[0].z = L.z[me]; F.hw.beds[0].z = L.z[1 - me]; F.w.step60 = () => ride(F, L); const hw = F.hw, hg = F.hg, feed = hg.feed;
  hg.feed = function (a, age) { hisBed(F, L, a[0], a[1]); lend(T0.at(L.hisBed), hw.beds[0], () => feed.call(hg, a, age)); };
  hw.step60 = () => { const b = T0.at(L.hisBed), o = hw.beds[0], x = bedX(b, L.time - (F.late || 0)); if (abs(o.x - x) > 1) still(o); o.x = x; lend(b, o, () => World.prototype.step60.call(hw)); };
  L.time = t; const b = T0.at(L.bed); goTo(F, L, b); lend(b, F.w.beds[0], () => { F.g.stand(F.g.place.x, L.z[me], .5); F.g.report(); }); F.J.reset(); if (st.hang[me]) L.bub = bubble(F, L); else L.push = 4;
}
// the bed under him, seen from the picture: the one he is over, else the one he flies to
function hisBed(F, L, x, y) { const T0 = L.T0, over = (i) => i >= 0 && abs(x - bedX(T0.at(i), L.time)) < T0.at(i).w / 2 + .5; if (over(L.hisBed)) return; for (const d of [1, -1, 2, -2, 3, 0]) if (over(L.hisBed + d)) { L.hisBed += d; return; } let best = 0, m = 1e9; for (let i = 0; i <= F.st.at[1 - F.me] + 4; i++) { const d = abs(T0.at(i).x - x); if (d < m) { m = d; best = i; } } if (m < 5) L.hisBed = best; }
function goTo(F, L, b) { const o = F.w.beds[0], x = bedX(b, L.time); if (abs(o.x - x) > 1) still(o); o.x = x; L.bed = b.i; F.g.place = { x: x + spot(F.st, F.me), z: L.z[F.me] }; F.g.spot = F.g.place.x; F.g.info.home = F.g.spot; }
export function go(F, d, now) { if (!F.st?.roof) return; install(F, now, d.from || 0); F.push = 0; }
const say = (F, o) => F.out.push({ at: F.now / 1000, ...o });

// one 1/60 s of my body
function ride(F, L) {
  const { g, w, st } = F, u = g.input, m = g.mass, T0 = L.T0, bed = w.beds[0], air0 = g.phase === 'air'; L.time = clock(F, F.now); const t = L.time;
  // left and right are the way over here, not the turn. With S, D or F they are both
  const raw = (F.keys.right ? 1 : 0) - (F.keys.left ? 1 : 0), dir = st.live ? raw : 0, shape = F.keys.tuck || F.keys.pike || F.keys.straight; u.lean = 0;
  if (L.bub) return float(F, L, raw);
  if (st.tp[F.me] > L.tp && st.live) { L.tp = st.tp[F.me]; if (st.at[F.me] !== L.bed || L.down) { L.bub = bubble(F, L, st.at[F.me]); return float(F, L, raw); } }
  let b = T0.at(L.bed); { const x = bedX(b, t), dx = x - bed.x; bed.x = x; if (g.phase === 'bed' && abs(dx) < .1) { g.c[0] += dx; g.points(); } g.place.x = x + spot(st, F.me); g.spot = g.place.x; }
  if (g.phase === 'bed') {
    L.fresh = 0; if (dir) { if (dir !== L.dir) L.hold = 0; L.dir = dir; L.hold += 1 / 60; L.offT = 0; } else if ((L.offT += 1 / 60) > .12) { L.hold = 0; L.dir = 0; }
    if (L.dir && shape) { const need = turn(g, L.next || g.lastFlight, F.keys.pike ? 3.5 : F.keys.straight ? 8.2 : 3); u.lean = L.spin < need ? L.dir : 0; if (u.lean) L.spin += 1 / 60; u.tuck = u.pike = false; } else if (L.dir) u.tuck = false;
  } else {
    // keys pressed shortly before the landing are for the next jump
    if (!shape) L.armed = false; else if (!L.wasShape && g.left < .5 && abs(g.H[2]) < 9) L.armed = true; if (L.armed) u.tuck = u.pike = u.straight = false;
    if (raw && !L.wasRaw) L.fresh = raw; if (!raw) L.fresh = 0; if (g.phase === 'air' && raw && g.left < .45) { if (L.dir !== raw) { L.hold = 0; L.dir = raw; } L.hold = Math.max(L.hold, .02); L.offT = 0; } else if (g.phase === 'air') { L.dir = 0; L.hold = 0; }
  }
  L.wasRaw = raw; L.wasShape = shape; if (L.push && g.phase === 'air') { g.P[1] = Math.max(g.P[1], L.push * m); L.push = 0; }
  const n0 = w.events.length; lend(b, bed, () => { for (let i = 0; i < 4; i++) { if (g.phase === 'air' && L.way) across(F, L, b, t); w.step(1 / 240); } g.report(); bed.draw(); });
  if (g.phase === 'air' && L.way && g.left > .1) steer(F, L, L.fresh);
  for (const e of w.events.slice(n0)) if (e.k === 'land') landed(F, L, b, e); else if (e.k === 'crash') { L.way = 0; }
  if (g.phase === 'bed' && air0) L.spin = 0;
  look(F, L, b); pick(F, L);
  // beside the bed and under it: he missed. (The edge of the frame is forgiven: he scrambles back)
  const x = g.c[0] - bed.x; if (st.live && g.rise <= 0 && g.c[1] < b.y + .1 && abs(x) > b.w / 2 + .1) { L.sink = (L.sink || 0) + 1 / 60; if (g.c[1] < b.y - 1 || L.sink > 1.2) { L.sink = 0; L.miss = t; say(F, { k: 'miss', bed: L.from ?? L.bed, why: L.why || 'low' }); const home = L.from ?? L.bed; L.bed = home; L.bub = bubble(F, L, st.lane ? home : null); if (st.lane) L.tp++; } } else L.sink = 0;
}
// how long the arrow has to be held for one whole turn in this flight (two, if he flies long enough)
function turn(g, T, I) { const n = T > 1.55 && I < 4 ? 2 : 1, open = clamp(T * .26, .28, .42), H = (2 * Math.PI * n - .45) / (I > 5 ? T / 8.2 : .12 / 8.2 + Math.max(.1, T - .16 - open) / I + open / 7.6), cap = (12 + 21 * clamp(g.zest, .5, 2.1)) * g.skill.spin; return clamp(H / cap, 0, 1) * .3 * 1.03; }
const across = (F, L, b, t) => { const g = F.g, left = g.timeLeft(HIP); g.P[0] = L.vx * g.mass * clamp(left / SOFT, .12, 1); };
// a new press in the air: a little further or less far, 0.8 m at most
function steer(F, L, k) { if (!k) return; const g = F.g, a = clamp(L.steer + k * 1.6 / 60, -.8, .8), d = a - L.steer; L.steer = a; L.vx += d / Math.max(.12, g.left - SOFT / 2); }
export const landX = (F) => { const g = F.g, L = F.roof; return L.way ? g.c[0] + L.vx * Math.max(0, g.info.left - SOFT / 2) : g.c[0] + g.P[0] / g.mass * g.info.left; };

// he leaves the bed. True: this was our business
export function leave(F, e, me) {
  const st = F.st, L = F.roof; if (!st?.roof) return false; if (!L || L.bub) return true; const g = F.g, m = g.mass, T0 = L.T0, a = T0.at(L.bed), S = SORT[a.kind], now = F.now / 1000; let v = e.v * (e.v > 2 ? S.k : 1), q = 0;
  // both on one bed and down at the same moment: both fly high. Together by his picture is together too
  if (!st.lane && st.live && L.hisBed === L.bed && !st.hang[1 - F.me]) { const o = F.near(me.at), dt = o ? o.at - me.at : 9; if (abs(dt) < .7 && o.v > 2) { q = together(dt, F.late || 0, F.hisLate || 0); const v2 = Math.max(v, Math.min(CAP, Math.sqrt(v * v + .95 * q * Math.min(o.v, 9) ** 2))); if (q > .2) say(F, { k: 'both', q: Math.round(q * 100) / 100, dh: Math.round((v2 * v2 - v * v) / 2 / G * 10) / 10 }); v = v2; }
    // HELP 5
    if (q < .5 && T0.at(L.bed + 1).wide && !L.dir) { const h = F.his[F.his.length - 1]; if (h) { const mine = now + 2 * v / G; let c = F.hisLeft && F.hisLeft.at > now ? F.hisLeft.at : h.at + (F.hisPeriod || 1.2); const d = c - mine; if (abs(d) < .5) v = Math.max(1, v + clamp(d * G / 2 * .6, -.6, .5)); } } }
  L.q = q; L.way = 0; L.vx = 0; L.steer = 0; L.from = L.bed; L.why = ''; const back2 = () => { const T = Math.max(.35, 2 * v / G); g.P[0] = clamp((g.place.x - g.c[0]) / T, -1.6, 1.6) * m; };
  const dir = L.dir, b = dir > 0 || dir < 0 && L.bed > 0 ? T0.at(L.bed + dir) : null;
  if (!dir || !b || !st.live || L.hold < .05 || e.v < 1.2) back2();
  else {      // HELP 1, 2, 3
    const T = fly(v, b.y + HIP - g.c[1]), wide = b.wide || a.wide && dir < 0, top = wide && q < .25 && !(dir < 0) ? REACH * .8 : REACH + (THROWN - REACH) * q, x1 = bedX(b, L.time + T) + spot(st, F.me), k = clamp((L.hold - .05) / .12, 0, 1), want = abs(x1 - g.c[0]) - (1 - k) * b.w * .9, edge = abs(bedX(b, L.time + T) - g.c[0]) - b.w / 2 + .3; let d = Math.min(want, far(T, top)); if (d < edge && k > .7 && d > edge - (L.green ? 1 : .3)) d = edge;
    L.why = k < .7 && d < edge ? 'late' : wide && q < .25 ? 'two' : 'low'; L.way = dir; L.vx = dir * d / Math.max(.2, T - SOFT / 2); L.span = T; L.n++; goTo(F, L, b); g.P[0] = L.vx * m;
  }
  g.P[1] = v * m; g.boost = 0; g.lastFlight = L.way ? Math.max(.3, L.span) : 2 * v / G; L.v = v; return true;
}
export const together = (dt, late, hisLate) => { const w = .07 + clamp(Math.max(late, hisLate), .02, .2), e = abs(dt); return e < w ? 1 : clamp(1 - (e - w) / .14, 0, 1); };
function landed(F, L, b, e) {
  const g = F.g, x = g.c[0] - F.w.beds[0].x, st = F.st; if (L.way) { const tr = null; L.arrive = { k: 'hop', to: L.bed, from: L.from, mid: Math.round(x * 100) / 100, tr }; } L.way = 0; L.vx = 0; L.touch = { bed: b.i, x }; L.from = undefined;
}
// what the ring on the next bed says: high enough to go?
function look(F, L, b) {
  const g = F.g, st = F.st, i = L.way > 0 ? L.bed : L.bed, n = L.T0.at(i + 1); if (g.phase === 'down') { L.ring = 'low'; L.green = false; return; }
  if (g.phase === 'air') { const v0 = Math.sqrt(Math.max(0, g.P[1] / g.mass * (g.P[1] / g.mass) + 2 * G * Math.max(0, g.c[1] - b.y - HIP))), v = v0 * .95 * SORT[b.kind].k; L.next = fly(v, n.y - b.y); L.ring = can(n, L.way ? bedX(b, L.time) : g.c[0], 1, v, n.y - b.y, 0, L.time + g.left); L.green = L.ring === 'go'; }
}
function pick(F, L) { const st = F.st; if (!st.live) return; const c = F.g.c; for (const i of [L.bed, L.bed + 1]) if (i > 0) for (const s of stars(L.v, i)) { const k = i + '/' + s.k; if (!L.got[k] && abs(s.x - c[0]) < STAR && abs(s.y - c[1]) < STAR + .12) { L.got[k] = 1; say(F, { k: 'star', i, n: s.k }); } } }

// ------------------------------------------------------------ the bubble: he hangs in it until his brother lands on the red button
function bubble(F, L, to = null) { const g = F.g; F.J.reset(); g.phase = 'air'; g.part = 'feet'; g.rise = 0; g.limp = 0; L.way = 0; L.down = 0; L.dir = 0; L.hold = 0; return { x: g.c[0], y: g.c[1], to, t: 0, sx: 0 }; }
function float(F, L, raw) {
  const { g, w, st } = F, B = L.bub, m = g.mass, T0 = L.T0, dt = 1 / 60; B.t += dt; const o = 1 - F.me; if (B.to === null && st.tp[F.me] > L.tp) { L.tp = st.tp[F.me]; B.to = st.at[F.me]; B.t = 0; } if (B.to === null && !st.hang[F.me] && B.t > 3) { B.to = st.at[F.me]; B.t = 0; }
  const k = B.to ?? Math.max(st.btn, st.at[o]), b = T0.at(k); B.sx = clamp(B.sx + raw * 2.4 * dt, -2.6, 2.6) * (B.to === null ? 1 : .9); const tx = bedX(b, L.time) + (B.to === null ? -b.d / 2 * (st.btn === st.at[o] ? -1 : 1) + B.sx : spot(st, F.me)), ty = b.y + (B.to === null ? 3 + .15 * Math.sin(B.t * 2) : 2.7), hurry = B.to === null ? 2.2 : 4.5; const vx = clamp((tx - B.x) * hurry, -9, 9), vy = clamp((ty - B.y) * hurry, -5, 5); B.x += vx * dt; B.y += vy * dt;
  // he drifts, weightless: the body goes on moving, so S, D and the twists are still fun in there
  g.phase = 'air'; const n = w.events.length; lend({ ...b, y: -50 }, w.beds[0], () => { w.beds[0].x = 1e5; for (let i = 0; i < 4; i++) { g.P[0] = 0; g.P[1] = G / 240 * m; g.P[2] = 0; for (let q = 0; q < 3; q++) g.H[q] *= .996; if (B.t < .1) g.H[2] = -3; w.step(1 / 240); g.c[0] = B.x; g.c[1] = B.y; g.c[2] = L.z[F.me]; } g.points(); g.report(); w.beds[0].draw(); }); w.events.length = n; w.beds[0].x = bedX(b, L.time); g.info.left = 0; pick(F, L);
  L.ring = 'low'; L.green = false; if (B.to !== null && B.t > (st.lane ? 1.1 : .5) && abs(tx - B.x) < .12 && abs(ty - B.y) < .25) { L.bub = null; goTo(F, L, b); lend(b, w.beds[0], () => { still(w.beds[0]); const s = g.input.twist; g.stand(g.place.x, L.z[F.me], 1.75); g.seen = s; g.report(); }); F.J.reset(); L.from = undefined; say(F, { k: 'drop', bed: L.bed }); }
}
// after each step: what I tell the host
export function body(F, now) {
  const st = F.st; if (!st?.roof) return; if (!F.roof || F.roof.w !== F.w) install(F, now, st.clock || 0); const L = F.roof; if (!st.live) { L.arrive = L.touch = null; return; }
  if (L.arrive) { const t = F.out.find((e) => e.k === 'trick'); if (t && t.real && t.diff > 0 && !t.fell) L.arrive.tr = { name: t.name, diff: t.diff, exec: t.exec }; say(F, L.arrive); L.arrive = null; }
  if (L.touch) { const b = L.T0.at(L.touch.bed); if (SORT[b.kind].tear) say(F, { k: 'touchbed', bed: b.i }); if (st.btn === b.i && abs(L.touch.x) < BUTTON) say(F, { k: 'press', bed: b.i }); L.touch = null; }
}
export function heard() {}

// ------------------------------------------------------------ bots for tests (H = Hands of online.js): keys with human errors
const MANNERS = { first: { t: .09, see: .85, rash: .06, flip: 0 }, beginner: { t: .06, see: .9, rash: .04, flip: 0 }, average: { t: .035, see: .97, rash: .01, flip: .45 }, master: { t: .015, see: 1, rash: 0, flip: .85 }, perfect: { t: 0, see: 1, rash: 0, flip: 1 } };
export const wish = () => '';
export function rival(H, u, was) {
  const F = H.se.floor, L = F.roof, s = H.se.s, i = F.g.info, M = MANNERS[H.level] || MANNERS.average, st = F.st, dt = 1 / 60; if (!on(s)) return; u.lean = 0; u.twist = was; if (H.idle) { u.push = u.tuck = u.pike = u.straight = false; return; }
  u.tuck = u.pike = u.straight = false; if (!L || L.bub || i.phase === 'down') { H.go = 0; return; } const me = F.me, o = 1 - me, T0 = L.T0; const gauss = () => (H.r() + H.r() + H.r() + H.r() - 2) * 1.73;
  // decides once in each flight, .2 s before he acts at the latest
  if (i.phase === 'air') {
    H.bedT = 0; if (H.flight !== L.n + '/' + F.touches.length + '/' + (F.touches.at(-1)?.at || 0)) { H.flight = L.n + '/' + F.touches.length + '/' + (F.touches.at(-1)?.at || 0); H.go = 0; H.dec = false; H.flying = H.flip; H.flip = false; H.openE = gauss() * M.t; }
    if (!H.dec && i.left < .32 + .05 * H.r() && i.left > .1 && i.vy < 0) {
      H.dec = true; H.eOn = gauss() * M.t - .06; H.eOff = gauss() * M.t; const wide = T0.at(L.bed + 1).wide, him = st.at[o], race = st.lane; let want = L.ring === 'go' && H.r() < M.see || L.ring === 'low' && H.r() < M.rash;
      if (!race) { if (him < L.bed && !st.hang[o] && !(st.btn >= 0)) want = want && L.bed - him < 2 && H.r() < .5; if (st.btn === L.bed) want = false; if (wide) { const left = F.hisLeft ? F.hisLeft.at - F.now / 1000 : 9; want = !st.hang[o] && him === L.bed && abs(left - i.left) < .17 && i.next > .95; } }
      if (want) { H.go = 1; H.flip = H.r() < M.flip && i.next > 1.12 && (L.next || 0) > 1.1; }
    }
    if (H.go && i.left < -H.eOn - 0 + .0 && i.left > 0) u.lean = 1;
    if (H.flying && L.way) { const op = F.open(); if (!op || op.x > H.openE + .02 || i.flight < .15) u.tuck = i.flight > .03; else H.flying = false; }
  } else { H.bedT = (H.bedT || 0) + dt; if (H.go && H.bedT > H.eOn) u.lean = 1; if (H.go && H.flip && H.bedT > H.eOn) u.tuck = true; }
  if (H.go && i.phase === 'bed') u.lean = H.bedT > H.eOn ? 1 : 0;
}

// ------------------------------------------------------------ the picture cards: one idea, one line
const P = (x, y, c, a = 0) => `<g transform="translate(${x} ${y}) rotate(${a})" stroke="${c}" stroke-width="9" stroke-linecap="round" fill="none"><circle cx="0" cy="-34" r="9" fill="#ffd9b8" stroke="none"/><path d="M0-20V2M0 2L-8 28M0 2L8 28M0-16L-17-30M0-16L17-30"/></g>`, O = '#ff8a1f', B_ = '#35a7ff', txt = (x, y, s, c = '#fff', z = 26) => `<text x="${x}" y="${y}" fill="${c}" font-family="Bungee" font-size="${z}" text-anchor="middle">${s}</text>`, keyc = (x, y, s, w = 62) => `<rect x="${x}" y="${y}" width="${w}" height="38" rx="8" fill="#fff7e8"/>${txt(x + w / 2, y + 28, s, '#1c1330', 22)}`;
const house = (x, y, w, c) => `<rect x="${x + 6}" y="${y + 14}" width="${w - 12}" height="${196 - y}" fill="${c}"/><path d="M${x + 22} ${y + 34}h16v18h-16zM${x + w - 38} ${y + 34}h16v18h-16z" fill="#ffe9a8"/><path d="M${x} ${y}h${w}" stroke="#2f6fe0" stroke-width="10" stroke-linecap="round"/>`, arrow = (d) => `<path d="${d}" fill="none" stroke="#ffd23f" stroke-width="7" stroke-linecap="round" marker-end="url(#rfa)"/>`;
const svg = (h) => `<svg viewBox="0 0 340 196"><defs><marker id="rfa" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#ffd23f"/></marker><clipPath id="rfc"><rect width="340" height="196" rx="16"/></clipPath></defs><g clip-path="url(#rfc)"><rect width="340" height="196" fill="#6fb7e6"/>${h}</g></svg>`;
const ring = (x, y, c) => `<ellipse cx="${x}" cy="${y}" rx="44" ry="10" fill="none" stroke="${c}" stroke-width="7"/>`;
const CARDS = {
  high: [house(12, 140, 130, '#c96f52') + house(206, 140, 126, '#b98a5a') + P(76, 74, O) + ring(268, 140, '#5dff7a') + arrow('M112 104V52') + keyc(18, 14, 'SPACE', 96), 'Jump high with SPACE. Wait for the green ring.'],
  lean: [house(12, 140, 130, '#c96f52') + house(206, 140, 126, '#b98a5a') + P(76, 106, O, 14) + arrow('M106 74Q172 10 246 100') + ring(268, 140, '#5dff7a') + keyc(18, 14, '&rarr;'), 'Hold RIGHT while you land. You jump over.'],
  help: [house(12, 140, 130, '#c96f52') + house(206, 140, 126, '#b98a5a') + P(262, 62, O) + `<ellipse cx="268" cy="138" rx="26" ry="9" fill="#ff2f45" stroke="#fff" stroke-width="3"/><circle cx="160" cy="62" r="44" fill="#ffffff44" stroke="#fff" stroke-width="4"/>` + P(160, 66, B_, 30) + arrow('M300 74V116'), 'Brother fell? Land on the red button. He is back.'],
  race: [house(12, 140, 100, '#c96f52') + house(124, 140, 92, '#8f7fc0') + house(228, 140, 104, '#b98a5a') + P(170, 82, B_, 20) + P(62, 96, O, 10) + `<path d="M306 138V50" stroke="#fff" stroke-width="6"/><path d="M306 52h-44l12 15-12 15h44z" fill="#ff2f45"/>`, 'First at the flag wins. A fall costs time.'],
};
export const pages = (kind) => (kind === 'roofrace' ? ['high', 'lean', 'race'] : ['high', 'lean', 'help']).map((k) => ({ svg: svg(CARDS[k][0]), text: CARDS[k][1] }));
