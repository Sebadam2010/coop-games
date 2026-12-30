// DOUBLE BOUNCE: two short modes on ONE trampoline, CRACK THE EGG (against each other) and HIGH FIVE (together).
// Pure: no DOM, no three.js; runs in node. Plug-in as PLAN.md "Modes as plug-ins" says; pictures are in mode-party-view.js.
//
// CRACK THE EGG  One is curled up in an eggshell on the bed, the other jumps next to him, EGG.n landings. Then swap.
//   The egg holds S all the time and presses SPACE at the moment of each landing: the shell then cracks much less.
//   THE EGG'S OWN PC DECIDES EVERYTHING: his brother's picture lives in the egg's own World and really presses the egg's
//   sheet, so the egg is thrown about by what he sees, when he sees it. The host only counts what that PC says.
//   What makes a landing strong: height, a trick before it, and the egg being down on the bed at that moment (just
//   landed himself: DOUBLE). While the egg is up in the air a landing does nothing.
// HIGH FIVE  Both jump, meet in the air and press E together. Each five adds one to the chain and brings a new job
//   (higher, a half twist first, throw the hats...). Two mistakes end it. Right on ONE of the two screens is right.
//
// WHAT EACH SIDE SENDS (Session's 'ev', added to touch, trick, fell, crash):
//   phit { rd, him, q, d, dbl, miss, open, shell, name }   egg's PC: one knock. him: his landing (counts), else my own; q grip 0..1; d damage
//   pslap { gap, h, som, tw, d, hat }                      I pressed E in the air: how far apart we were on MY screen, my height, what I had turned
//   pcatch { ok, dt }                                      I pressed E for the flying hat (or never did)
// Buttons: { a: 'egg' | 'five' }, { a: 'ready' } = NEXT (again: taken back), { a: 'partyagain' } (both), { a: 'menu' }
// Out: go, pmode, pok | pegg, phit, pslow, pturn, peggend | pfive, pland, pfno, pbreak, pstep, ptoss, pfiveend
import { POSES } from './physics.js';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), G = 9.81, PI = Math.PI;
export const id = 'party';
export const KINDS = { egg: { name: 'Crack the Egg', line: 'Hold on tight. Your brother shakes you' }, five: { name: 'High Five', line: 'Together: slap hands in the air' } };
export const on = (s) => !!s && s.ph === 'party' && !!s.party;

// k: damage for each m/s of his landing; own: of my own landing after I was thrown up; hold: how much a perfect squeeze keeps away
// win: a press this far from the knock still helps, full: this near is perfect; tired: a press at nothing makes the arms weak for so long
export const EGG = { n: 12, k: 3.0, own: 1.5, dbl: 1.5, hold: .82, loose: 1.5, full: .055, win: .16, tired: .4, wait: .13, far: .95, home: .32, start: 4.6, grace: 2.4, quiet: 9, trick: 5, diff: 14 };
// win: seconds between the two hands that still count; gap: metres in height; near: how late a lonely hand waits for the other
export const FIVE = { win: .22, gap: .6, alone: .6, lives: 2, spot: .5, sure: .7, start: 4.4, fly: .5, catch: .2 };

// ------------------------------------------------------------ HIGH FIVE: the jobs. h: metres; tw, som: turned before the five; who 1: one of you, 2: both; hat
export const JOBS = [
  { h: 0, line: 'Jump together. Press E at the top.' }, { h: 0, line: 'Again. Press E at the top.' },
  { h: .9, line: 'Jump higher. Press E above the line.' },
  { tw: 1, who: 1, line: 'One of you: UP once. Then both E.' },
  { h: 1.2, line: 'Jump higher. Press E above the line.' },
  { hat: 1, line: 'E: throw hats. E again: catch.' },
  { tw: 1, who: 2, line: 'Both: UP once. Then both E.' },
  { h: 1.5, line: 'Jump higher. Press E above the line.' },
  { som: 1, who: 1, line: 'One of you: somersault. Then both E.' },
  { hat: 1, h: 1.1, line: 'High up. E: throw hats. E: catch.' },
  { tw: 2, who: 2, line: 'Both: UP twice. Then both E.' },
  { h: 1.8, line: 'Jump higher. Press E above the line.' },
  { som: 1, who: 2, line: 'Both: somersault. Then both E.' },
];
const HARD = [5, 6, 8, 9, 10, 12, 11];
export const job = (n) => (n < JOBS.length ? JOBS[n] : JOBS[HARD[(n - JOBS.length) % HARD.length]]);
export const winOf = (n) => FIVE.win - .008 * clamp(n - JOBS.length, 0, 10);
// apart by dt; each sees the other's hand d late: as near together as it was on the better of the two screens
export const felt = (dt, d = 0) => { const a = Math.abs(dt); return Math.min(a, Math.abs(a - clamp(d, 0, .3))); };
const did = (e, j) => (!j.tw || Math.abs(e.tw) * 2 > j.tw - .45) && (!j.som || Math.abs(e.som) > j.som - .38);
export const jobDone = (a, b, j) => (!j.tw && !j.som ? true : j.who === 2 ? did(a, j) && did(b, j) : did(a, j) || did(b, j));

// ------------------------------------------------------------ the host: start, buttons, clock
const to = (v, step) => { v.step = step; v.pt = 0; v.ok = [0, 0]; };
function start(s, kind, out, again) {
  const old = on(s) && s.party.kind === kind ? s.party : null; s.pw ??= { egg: [0, 0], five: 0 }; s.sid++;
  const v = { kind, step: 'intro', t: 0, pt: 0, ok: [0, 0], turn: 0 };
  if (kind === 'egg') Object.assign(v, { egg: old ? 1 - old.first : 1, first: old ? 1 - old.first : 1, n: 0, shell: 100, quiet: 0, over: 0, res: [null, null], won: -1 });
  else Object.assign(v, { n: 0, miss: 0, top: 0, was: s.pw.five, s: [null, null], c: [null, null], pend: null, why: '' });
  s.party = v; s.ph = 'party'; s.pt = 0; s.cc = null; s.run = null; s.res = null; out.push(['pmode', { kind }]); if (again) begin(s, out);
}
function begin(s, out) { const v = s.party; if (v.kind === 'egg') { s.sid++; Object.assign(v, { n: 0, shell: 100, quiet: 0, over: 0 }); out.push(['pegg', { egg: v.egg, turn: v.turn }]); } to(v, 'play'); v.t = -.5; out.push(['go', { from: 0 }]); }
export function stage(s) {
  const v = s.party; return { id: s.sid, place: 0, g: G, beds: [0], fly: -1, kind: 'party', nudge: 0, high: null, bell: false, pi: 0, pk: 0, party: v.kind, live: v.step === 'play', egg: v.kind === 'egg' ? v.egg : -1, turn: v.turn, shell: v.shell ?? 100, job: v.kind === 'five' ? v.n : 0 };
}
export function act(s, who, a, out) {
  const k = a.a, v = s.party; if ((k === 'egg' || k === 'five') && (s.ph === 'menu' || on(s) && v.step === 'end')) { start(s, k, out); return true; } if (!on(s)) return false;
  if (k === 'menu') { s.sid++; s.party = null; s.ph = 'partyoff'; return false; }
  if (k === 'partyagain' && v.step === 'end' && v.pt > .5 || k === 'ready' && (v.step === 'intro' || v.step === 'gap')) {
    v.ok[who] = v.ok[who] ? 0 : 1; out.push(['pok', { who, on: v.ok[who] }]); if (v.ok[0] && v.ok[1]) { if (v.step === 'intro') begin(s, out); else if (v.step === 'gap') v.pt = 99; else start(s, v.kind, out, true); }
  }
  return true;
}
// what Enter means now; E is not a button of the host: see press()
export function key(s, code) { if (!on(s) || code !== 'Enter') return null; const k = s.party.step; return k === 'intro' || k === 'gap' ? { a: 'ready' } : k === 'end' ? { a: 'partyagain' } : null; }
// somebody came back, or a saved run was opened: the score stays, what was in the air is forgotten
export function back(F, s) { if (F) F.party = null; if (!on(s)) return; const v = s.party; v.re = true; v.quiet = 0; if (v.kind === 'five') { v.s = [null, null]; v.c = [null, null]; v.pend = null; } }
export function run(s, dt) { if (!on(s)) return; s.party.t += dt; s.party.pt += dt; }
export function step(s, dt, out) {
  if (!on(s)) return false; const v = s.party; v.t += dt; v.pt += dt;
  if (v.re) { v.re = false; if (v.step === 'play') out.push(['go', { from: 0, again: 1 }]); }
  if (v.step === 'intro' || v.step === 'end') return true; if (v.kind === 'egg') eggStep(s, dt, out); else fiveStep(s, dt, out); return true;
}
export function feel(s, who, e, out) { if (!on(s) || s.party.step !== 'play') return; if (s.party.kind === 'egg') eggFeel(s, who, e, out); else fiveFeel(s, who, e, out); }

// ---- egg
function eggStep(s, dt, out) {
  const v = s.party;
  if (v.step === 'play') {
    if ((v.quiet += dt) > EGG.quiet) { v.quiet = 0; v.n++; out.push(['pslow', { who: 1 - v.egg, n: v.n }]); }          // he does not jump at all: that costs him a landing
    if (v.n >= EGG.n && (v.over += dt) > 1.1) turnOver(s, out, { n: v.n, shell: v.shell, open: 0 });
  } else if (v.step === 'gap' && v.pt > 6) {
    if (v.turn === 0) { v.turn = 1; v.egg = 1 - v.egg; begin(s, out); return; }
    const [a, b] = v.res, d = a.n - b.n || a.shell - b.shell; v.won = d > 0 ? 0 : d < 0 ? 1 : -1; if (v.won >= 0) s.pw.egg[v.won]++; to(v, 'end'); out.push(['peggend', { won: v.won, why: a.n !== b.n ? 'n' : 'shell' }]);
  }
}
function eggFeel(s, who, e, out) {
  const v = s.party; if (e.k !== 'phit' || who !== v.egg || e.rd !== v.turn) return; if (e.him) { v.n++; v.quiet = 0; } v.shell = e.shell;
  out.push(['phit', { who, him: e.him, q: e.q, d: e.d, dbl: e.dbl, miss: e.miss, open: e.open, off: e.off, name: e.name, shell: e.shell, n: v.n }]); if (e.open) turnOver(s, out, { n: e.him ? v.n - 1 : v.n, shell: e.shell, open: 1 });
}
function turnOver(s, out, r) { const v = s.party; v.res[v.egg] = r; to(v, 'gap'); out.push(['pturn', { egg: v.egg, ...r, last: v.turn }]); }

// ---- high five
function fiveStep(s, dt, out) {
  const v = s.party; if (v.step !== 'play') return; const j = job(v.n);
  for (const i of [0, 1]) if (v.s[i] && !v.s[1 - i] && v.t - v.s[i].on > FIVE.alone) { v.s[i] = null; if (!v.pend) slip(s, out, 'alone', { who: 1 - i }); }
  const p = v.pend; if (!p) return;
  if (p.toss && !p.ok && v.t - p.on > 2.2) return slip(s, out, 'hat', { who: v.c[0] ? 1 : 0 });
  if (p.ok && p.down[0] && p.down[1] && v.t - Math.max(...p.down) > FIVE.sure || v.t - p.on > 4.5) made(s, out);
}
function fiveFeel(s, who, e, out) {
  const v = s.party, j = job(v.n), p = v.pend;
  if (e.k === 'pslap') { if (p && p.ok && p.down[0] && p.down[1]) made(s, out); else if (p) return; v.s[who] = { ...e, on: v.t }; if (v.s[1 - who]) meet(s, out); return; }
  if (!p) return;
  if (e.k === 'pcatch' && p.toss && !p.ok) { v.c[who] = e; if (!e.ok) return slip(s, out, 'hat', { who }); if (v.c[1 - who]) { p.ok = 1; out.push(['pcaught', {}]); } return; }
  if (e.k === 'crash' || e.k === 'fell') { if (!p.down[who] || v.t - p.down[who] < FIVE.sure) slip(s, out, 'fell', { who }); return; }
  if (e.k === 'trick' && (p.need === who || p.need === 2) && !e.real && !p.down[who]) return slip(s, out, 'fell', { who });
  if (e.k === 'touch' && v.t - p.on > .05 && !p.down[who]) p.down[who] = v.t;
}
// two hands: was it one five?
function meet(s, out) {
  const v = s.party, [a, b] = v.s, j = job(v.n), dt = a.at - b.at, e = felt(dt, Math.max(a.d || 0, b.d || 0)), gap = Math.min(a.gap, b.gap), h = Math.max(a.h, b.h); v.s = [null, null];
  if (Math.abs(dt) > .9) { v.s[dt > 0 ? 0 : 1] = dt > 0 ? a : b; return; }
  if (e > winOf(v.n)) return slip(s, out, 'apart', { dt }); if (gap > FIVE.gap) return slip(s, out, 'gap', { gap });
  if (j.h && h < j.h - .06) return void out.push(['pfno', { why: 'low', h, dt }]); if (!jobDone(a, b, j)) return void out.push(['pfno', { why: 'trick', dt }]);
  const g = e < .06 ? 3 : e < .13 ? 2 : 1; v.top = Math.max(v.top, Math.round(h * 100) / 100); v.c = [null, null];
  v.pend = { on: v.t, g, down: [0, 0], ok: j.hat ? 0 : 1, toss: j.hat ? 1 : 0, need: !j.tw && !j.som ? -1 : j.who === 2 ? 2 : did(a, j) ? 0 : 1 }; out.push([j.hat ? 'ptoss' : 'pfive', { g, dt, h, n: v.n + 1 }]);
}
function made(s, out) { const v = s.party; v.pend = null; v.n++; if (v.n > s.pw.five) s.pw.five = v.n; out.push(['pland', { n: v.n, best: v.n > v.was }], ['pstep', { n: v.n }]); }
// a mistake. The first ones, before the chain has begun, are free
function slip(s, out, why, d) {
  const v = s.party; v.pend = null; v.s = [null, null]; v.c = [null, null]; if (v.n > 0) v.miss++; out.push(['pbreak', { why, left: FIVE.lives - v.miss, free: v.n > 0 ? 0 : 1, ...d }]);
  if (v.miss >= FIVE.lives) { v.why = why; to(v, 'end'); out.push(['pfiveend', { n: v.n, best: v.n > v.was }]); }
}

// ------------------------------------------------------------ on each PC: my own body (F = Floor of online.js)
export function go(F, d, now) { if (!F.st?.party) return; F.pgo = { t: now, from: d.from || 0 }; if (F.st.live) enter(F, now); }
export const clock = (F, now) => (F.party ? (now - F.party.t0) / 1000 : -1);
// something for eyes and ears on this PC at once, before the host has spoken
const show = (L, k, d = {}) => { L.fx.push([k, d]); if (L.fx.length > 30) L.fx.shift(); };
// q = turned up by `yaw`, then leaning by `lean` in the picture (anticlockwise)
function put(g, x, yaw, lean, drop, pose) {
  g.stand(x, 0, drop); if (pose) { g.x.set(pose); g.toPose(); } const s = Math.sin(lean / 2), c = Math.cos(lean / 2), S = Math.sin(yaw / 2), C = Math.cos(yaw / 2); g.Q[0] = -s * S; g.Q[1] = c * S; g.Q[2] = s * C; g.Q[3] = c * C; g.kin();
  g.points(); let y = 9; for (let i = 1; i < g.pw.length; i += 3) y = Math.min(y, g.pw[i]); if (pose) g.c[1] += 1.15 + .09 + drop - y; g.points(); g.psi = g.psi0 = yaw; g.phi = lean; g.som0 = lean; g.report();
}
const spot = (g, x) => { g.spot = x; if (g.place) g.place.x = x; };
const side = (st) => (st.egg === 1 ? 1 : -1);                                       // the egg lies on his own half: orange left, blue right
function enter(F, now) {
  const st = F.st, g = F.g, me = F.me, L = F.party = { g, kind: st.party, role: st.party === 'five' ? 'five' : st.egg === me ? 'egg' : 'man', turn: st.turn, t0: now - (F.pgo?.from || 0) * 1000, fx: F.party?.fx || [], shell: st.shell, off: F.party?.off || 0, lag: F.party?.lag || .05, last: -9, arm: [-9, -9], hat: null };
  if (L.role === 'egg') curl(F, L); else if (L.role === 'man') { spot(g, side(st) * (EGG.home - EGG.far)); put(g, g.spot, st.egg === 1 ? 0 : PI, 0, .25); F.push = EGG.start; }
  else { spot(g, me ? FIVE.spot : -FIVE.spot); spot(F.hg, me ? -FIVE.spot : FIVE.spot); put(g, g.spot, me ? PI : 0, 0, .25); F.push = FIVE.start; } F.taps = 0; F.fresh = true; return L;
}
export function body(F, now) {
  const st = F.st; if (!st?.party) { F.party = null; return; } let L = F.party; if (L && L.g !== F.g) L = F.party = null; if (!L) { if (!st.live || !F.pgo) return; L = enter(F, now); } const t = clock(F, now);
  if (L.role === 'egg') eggBody(F, L, t, now); else if (L.role === 'man') follow(F); else fiveBody(F, L, t, now);
}
// the one who jumps: the bed always carries him to a place next to the egg, wherever the egg has rolled
function follow(F) { const s = side(F.st), x = clamp(F.hg.c[0] - s * EGG.far, -1.45, 1.45); spot(F.g, F.g.spot + (x - F.g.spot) * .05); }

// ------------------------------------------------------------ THE EGG: a real body, curled up, on a real sheet that his brother really presses
// While he is an egg he has no feet to stand on: his own brain and phases are put aside, muscles hold the ball, everything else is physics
function curl(F, L) {
  const g = F.g, st = F.st, s = side(st); spot(g, s * EGG.home);
  if (!g.egg) {
    g.egg = L; const w = F.w, o = F.hg, p = w.add({ id: 1 - F.me, assist: 1, place: { x: -s * .6, z: 0 } }); p.spot = -s * .6; p.info.home = p.spot; p.puppet = true; p.egghim = true;
    p.phases = function () { this.vup = this.P[1] / this.mass; }; if (o.fed) p.feed(o.state()); else put(p, s * (EGG.home - EGG.far), 0, 0, .25);
    F.hg = p; F.hw = { beds: w.beds, events: [], step60() {} }; F.gyms = F.me ? [p, g] : [g, p]; if (F.blend) { F.blend.a = F.blend.b = w.beds[0]; }
    g.brain = function (dt) {
      const L = this.egg, x = this.xt, T = POSES.tuck, weak = clamp(1 - L.shell / 100, 0, 1), k = 1 - .16 * weak - (L.held ? 0 : .3) + (L.tight > 0 ? .1 : 0); this.stance = false; this.W.fill(0); this.flat = 0;
      for (let i = 0; i < x.length; i++) { x[i] = T[i] * k; const a = Math.min(16, 9 + 12 * (L.tight > 0)); this.xv[i] = (x[i] - this.x[i]) * a; this.x[i] += this.xv[i] * dt; } this.muscles(1, 1);
      // he wants to lie on his back, knees up, and rocks back to that; and the bed keeps him on his own half
      const f = this.R[8] >= 0 ? 1 : -1, lean = Math.atan2(-this.R[1], this.R[4]), e = Math.atan2(Math.sin(f * EGG_LEAN - lean), Math.cos(f * EGG_LEAN - lean)); this.H[2] += clamp(e * 26 - this.H[2] * 2.2, -30, 30) * dt * (this.N > 0 ? 1 : .35); this.H[0] += clamp(-this.R[7] * 30 - this.H[0] * 3, -30, 30) * dt; this.H[1] *= 1 - 2 * dt;
      this.P[0] += clamp((this.home.x - this.c[0]) * 2.2 - this.P[0] / this.mass * 1.4, -2.2, 2.2) * this.mass * dt; this.P[2] += clamp(-this.c[2] * 3 - this.P[2] / this.mass * 1.6, -3, 3) * this.mass * dt;
    };
    g.phases = function (dt) { this.vup = this.P[1] / this.mass; this.phase = 'bed'; this.part = 'back'; this.tBed += dt; this.phi = this.phi ?? 0; };
  } else g.egg = L;
  put(g, g.spot, st.egg === 1 ? PI : 0, (st.egg === 1 ? -1 : 1) * EGG_LEAN, .05, POSES.tuck); g.phase = 'bed'; Object.assign(L, { held: true, tight: 0, was: true, sq: -9, used: true, tired: -9, hAir: 0, hv: 0, air: 0, mv: 0, down: -9, pend: null, bonus: null, n: 0, open: false, live: false });
}
const EGG_LEAN = 1.05;
// arms open: from now on he is a normal gymnast again, lying there, thrown up a little
function hatch(F, L, up, spin) { const g = F.g; delete g.brain; delete g.phases; g.egg = null; g.fresh(); g.side.fill(1); g.phase = 'down'; g.part = 'back'; g.limp = 1; g.downT = 0; g.P[1] = up * g.mass; g.H[2] += spin; L.open = true; L.held = false; }
const lowest = (g) => { let y = 9; for (let i = 1; i < g.pw.length; i += 3) y = Math.min(y, g.pw[i]); return y - 1.15 - .05; };
const fall = (g) => { const h = Math.max(0, lowest(g)), v = g.P[1] / g.mass; return (v + Math.sqrt(v * v + 2 * G * h)) / G; };
// seconds until the next knock on the egg, his feet or my own landing; null: nothing in the air
export function due(F) {
  const L = F.party; if (!L || L.role !== 'egg' || L.open) return null; const a = F.hg.N <= 0 && L.hAir > .05 ? fall(F.hg) : null, b = L.air > .14 && L.top > 1.6 ? fall(F.g) : null; return a === null ? b : b === null ? a : Math.min(a, b);
}
function eggBody(F, L, t, now) {
  const st = F.st, g = F.g, p = F.hg, dt = 1 / 60; if (st.live) L.live = true; if (L.open) return; if (!st.live) { if (L.live) { hatch(F, L, 3.2, 0); show(L, 'free'); } return; }
  // my hands: S all the time, SPACE at the knock
  const hold = !!F.keys.tuck || t < EGG.grace, push = !!F.keys.push; if (hold !== L.held) { L.held = hold; show(L, hold ? 'hold' : 'loose'); } L.tight -= dt;
  if (push && !L.was) { if (t < L.tired) { L.tired = t + EGG.tired; show(L, 'tired'); } else { L.sq = t; L.used = !!L.pend?.sq; L.tight = .16; show(L, 'squeeze'); if (L.pend && !L.pend.sq) { L.pend.sq = L.sq; L.used = true; } } } L.was = push;
  if (!L.used && t - L.sq > EGG.win) { L.used = true; L.tired = t + EGG.tired - .1; show(L, 'early'); }
  const knock = (base, him, dbl) => { if (L.pend) { L.pend.base += base * .5; L.pend.dbl ||= dbl; L.pend.him ||= him; } else { L.pend = { t, base, him, dbl, sq: L.used ? 0 : L.sq }; if (!L.used) L.used = true; } };
  // his feet
  if (p.N <= 0) { L.hAir += dt; L.hv = Math.min(L.hv, p.P[1] / p.mass); } else {
    const v = -L.hv; if (L.hAir > .22 && v > 1.9 && t > .3) { const d = Math.abs(p.c[0] - g.c[0]), up = L.air > .08 && lowest(g) > .08 && fall(g) > .13, near = clamp(1.3 - .32 * d, .45, 1); show(L, 'thump', { v }); if (up) tell(F, L, now, { him: 1, q: 0, d: 0, miss: 1 }); else knock(EGG.k * v * near, 1, t - L.down < .26 || L.air > .1); } L.hAir = 0; L.hv = 0;
  }
  // my own landings after he threw me up
  if (g.N <= 0) { L.air += dt; L.mv = Math.min(L.mv, g.P[1] / g.mass); L.top = Math.max(L.air < .03 ? 0 : L.top || 0, g.P[1] / g.mass); } else { if (L.air > .2) { L.down = t; if (-L.mv > 1.6) knock(EGG.own * -L.mv, 0, false); } L.air = 0; L.mv = 0; }
  const k = L.pend; if (k && t - k.t >= EGG.wait) {
    L.pend = null; const e = k.sq ? Math.abs(k.sq - k.t) : 9, q = L.held ? clamp((EGG.win - e) / (EGG.win - EGG.full), 0, 1) : 0, d = Math.max(1, Math.round(k.base * (k.dbl ? EGG.dbl : 1) * (1 - EGG.hold * q) * (L.held ? 1 : EGG.loose))); L.off1 = k.sq ? k.sq - k.t : null; hurt(F, L, now, d, { him: k.him ? 1 : 0, q: Math.round(q * 100) / 100, dbl: k.dbl ? 1 : 0 });
  }
  const b = L.bonus; if (b && !L.open && t - b.t > .8) { L.bonus = null; hurt(F, L, now, b.d, { him: 0, q: 0, name: b.name }); }
  if (!L.open && (Math.abs(g.c[0]) > 2.25 || Math.abs(g.c[2]) > 1.2 || g.c[1] < .9)) { L.shell = Math.min(L.shell, 1); hurt(F, L, now, 1, { him: 0, q: 0, off: 1 }); }
}
function hurt(F, L, now, d, e) { L.shell -= d; const open = L.shell <= 0; tell(F, L, now, { ...e, d, open: open ? 1 : 0 }); if (open) { const x = F.g.R[8] >= 0 ? 1 : -1; hatch(F, L, 5.4, x * 22); } }
function tell(F, L, now, e) { F.out.push({ k: 'phit', rd: L.turn, at: now / 1000, shell: L.shell, ...e }); show(L, 'hit', e); }

// ------------------------------------------------------------ HIGH FIVE: my hand
// E went down (view or bot). Looked at in the next step of my body
export function press(F) { if (F.party?.role === 'five') { F.party.e = true; return true; } return false; }
const chest = (g) => g.seg[1].p;
function fiveBody(F, L, t, now) {
  const g = F.g, h = F.hg, i = g.info, j = job(F.st.job), hat = L.hat;
  if (hat && !hat.done && hat.mine && t - hat.t > FIVE.fly + FIVE.catch) { hat.done = true; show(L, 'drop'); F.out.push({ k: 'pcatch', ok: 0, dt: 9, at: now / 1000 }); }
  if (L.e) {
    L.e = false; const air = i.phase === 'air' && i.flight > .1; if (hat && !hat.done && hat.mine) { const d = t - hat.t - FIVE.fly; if (Math.abs(d) <= FIVE.catch) { hat.done = true; L.arm[F.me] = t; show(L, 'catch', { dt: d }); F.out.push({ k: 'pcatch', ok: 1, dt: Math.round(d * 100) / 100, at: now / 1000 }); } }
    else if (!air) show(L, 'ground'); else if (t - L.last > .5 && F.st.live) { L.last = t; L.arm[F.me] = t; const gap = Math.abs(g.c[1] - h.c[1]); show(L, 'slap', { gap }); F.out.push({ k: 'pslap', at: now / 1000, gap: Math.round(gap * 100) / 100, h: Math.round(i.height * 100) / 100, som: i.som, tw: i.twist, d: Math.round(L.lag * 1000) / 1000 }); }
  }
  for (const k of [0, 1]) if (t - L.arm[k] < .55) { const w = clamp((t - L.arm[k]) / .07, 0, 1) * clamp((.55 - (t - L.arm[k])) / .2, 0, 1), a = chest(F.gyms[0]), b = chest(F.gyms[1]); reach(F.gyms[k].seg, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + .3, (a[2] + b[2]) / 2 + .12], w); }
}
// hats fly: mine as soon as I threw, his when I hear of it. what: the host said both were thrown together
export function toss(F, now) { const L = F.party; if (L?.role === 'five') L.hat = { t: clock(F, now), mine: true, done: false }; }
// the arm nearer to the camera points at a spot. Only the drawing: his physics does not feel it
const turnTo = (d) => { const q = [-d[2], 0, d[0], 1 - d[1]], l = Math.hypot(...q); return l < 1e-4 ? [0, 0, 1, 0] : q.map((x) => x / l); };                      // turns "down" to the direction d
const nl = (a, b, k) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1, q = a.map((x, i) => x * s * (1 - k) + b[i] * k), l = Math.hypot(...q) || 1; return q.map((x) => x / l); };
const downOf = (q) => { const [x, y, z, w] = q; return [-2 * (x * y - w * z), -(1 - 2 * (x * x + z * z)), -2 * (y * z + w * x)]; };
export function reach(seg, to, w) {
  const R = seg[5].p[2] >= seg[3].p[2], U = seg[R ? 5 : 3], A = seg[R ? 6 : 4], H = seg[R ? 8 : 7], S = U.p, a = .28, b = .36, d = to.map((x, i) => x - S[i]), l = clamp(Math.hypot(...d), .1, a + b - .005), n = d.map((x) => x / (Math.hypot(...d) || 1)), c = (a * a + l * l - b * b) / (2 * a * l), s = Math.sqrt(Math.max(0, 1 - c * c));
  const k = [-n[1] * n[0], 1 - n[1] * n[1], -n[1] * n[2]], kl = Math.hypot(...k) || 1, up = n.map((x, i) => x * c - k[i] / kl * s), e = S.map((x, i) => x + up[i] * a), fo = S.map((x, i) => x + n[i] * l - e[i]), fl = Math.hypot(...fo) || 1;
  U.q = nl(U.q, turnTo(up), w); const D = downOf(U.q); A.p = S.map((x, i) => x + D[i] * a); A.q = nl(A.q, turnTo(fo.map((x) => x / fl)), w); const E = downOf(A.q); H.p = A.p.map((x, i) => x + E[i] * .24); H.q = A.q;
}

// I leave the bed. Jumping next to an egg: nothing special. High five: the bed brings two who want to jump together slowly to the same beat, and lifts them when they are
export function leave(F, e, me) {
  const st = F.st; if (!st?.party) return false; const L = F.party; if (!L || !st.live) return true; if (L.role !== 'five') return true; const at = F.now / 1000, o = F.near(me.at), mine = at + 2 * e.v / G; if (e.part !== 'feet') return true;
  const last = F.his[F.his.length - 1]; let push = 0; const next = F.hisLeft && F.hisLeft.at > at ? F.hisLeft.at : last ? last.at + (F.hisPeriod || 1.2) : null; if (next !== null) { const d = next - mine; if (Math.abs(d) < .6) push = clamp(d * G / 2 * .6, -.7, .7); }
  if (o && Math.abs(o.at - me.at) < .16 && e.pushed && e.v < 8.4) push += .22; F.push = push; return true;
}
// his PC tells
export function heard(F, e) {
  const L = F.party, now = F.now / 1000; if (!L) return;
  // both clocks run on their own: my own reading of his landings tells how far they are apart (F.his holds the last one in MY time, one behind)
  if (e.k === 'touch') { if (L.raw !== undefined && F.his.length) L.off = L.raw - F.his[F.his.length - 1].at; L.raw = e.at; }
  if (e.at !== undefined && L.off) L.lag += (clamp(now - (e.at - L.off), .01, .4) - L.lag) * .4;
  if (e.k === 'pslap') L.arm[1 - F.me] = clock(F, F.now); else if (e.k === 'pcatch' && e.ok) L.arm[1 - F.me] = clock(F, F.now);
  if (L.role !== 'egg' || L.open) return; const t = clock(F, F.now); if (e.k === 'crash' || e.k === 'fell') L.bonus = null; else if (e.k === 'trick' && e.real && e.diff > 0 && !e.stumble) L.bonus = { t, name: e.name, d: Math.round(EGG.trick + EGG.diff * e.diff) };
}

// ------------------------------------------------------------ bots for tests (H = Hands of online.js)
const GOOD = { first: 0, beginner: .25, average: .55, master: .9, perfect: 1 }, ERR = { first: .11, beginner: .085, average: .055, master: .03, perfect: 0 };
const gauss = (r) => (r() + r() + r() + r() + r() + r() - 3) * 1.41;
export function wish(H) {
  const s = H.se.s, v = s.party, F = H.se.floor, L = F.party, i = F.g?.info; if (H.idle || !L || v.step !== 'play') return ''; const busy = H.p.stage === 'go' || H.p.stage === 'load';
  if (L.role === 'man') { if (busy) return H.want; if (H.tr !== v.n) { H.tr = v.n; H.do = H.r() < (GOOD[H.level] - .2) * .8; } return H.do && i.next > 1.12 ? (H.r() < .5 ? 'Back somersault (tuck)' : 'Front somersault (tuck)') : ''; }
  if (L.role !== 'five') return ''; const j = job(v.n); if (busy) return H.want; if (!j.tw && !j.som || j.who === 1 && H.se.me) return ''; if (v.pend || i.next < (j.som ? 1.2 : .95) || !(H.sync > 1)) return ''; return j.som ? 'Back somersault (tuck)' : j.tw === 2 ? 'Full twist jump' : 'Half twist jump';
}
export function rival(H, u, twist0) {
  const F = H.se.floor, s = H.se.s, L = F.party, i = F.g.info; if (H.idle) { u.push = u.tuck = u.pike = u.straight = false; u.lean = 0; u.twist = twist0; return; } if (!on(s) || !L) return; const t = clock(F, F.now), sd = ERR[H.level] ?? .05;
  if (L.role === 'egg') {
    u.push = u.pike = u.straight = false; u.lean = 0; u.twist = twist0; u.tuck = !L.open; if (L.open) return; const d = due(F);
    if (d !== null && d < .28 && !H.plan1) { H.plan1 = 1; H.err = gauss(H.r) * sd + .012; H.no = H.r() < .16 * (1 - GOOD[H.level]); H.at = t + d + H.err; } else if (d !== null && H.plan1 && t < H.at - .1) H.at = t + d + H.err;
    if (H.plan1 && t >= H.at) { if (!H.no) u.push = true; if (t > H.at + .06) H.plan1 = 0; } return;
  }
  if (L.role !== 'five' || i.phase === 'down') return; const v = s.party, j = job(v.n), hf = F.hisFlight || 0;
  if (i.phase === 'bed') { H.flew = 0; H.e1 = 0; if (i.next > Math.max(hf + .06, .8) && H.p.stage !== 'load') u.push = false; return; }
  if (!H.flew) { H.flew = 1; const o = F.hisLeft, d = o ? Math.abs(o.at - F.now / 1000 - i.left) : 9; H.sync = d < .2 ? (H.sync || 0) + 1 : 0; H.err = gauss(H.r) * sd; const T = i.next, top = G * T * T / 8, tk = H.p.stage === 'go'; H.want5 = H.sync > 1 && (!j.h || top > j.h + .12) && (!j.hat || T > .95) && (!(j.tw || j.som) || tk || j.who === 1);
    if (!H.se.me && H.want5 && !v.pend) { H.plan = F.now + (j.som ? .74 : j.hat ? .3 : .52) * T * 1000; H.se.net.send('bot', H.plan); H.mineP = H.plan; } }
  const goal = H.plan || 0; if (!H.e1 && goal && F.now > goal - 500 && F.now >= goal + H.err * 1000 && F.now < goal + 400) { H.e1 = 1; H.plan = 0; press(F); }
  const hat = L.hat; if (hat && !hat.done && hat.mine && hat !== H.hat0 && t >= hat.t + FIVE.fly + H.err) { H.hat0 = hat; press(F); }
}

// ------------------------------------------------------------ the picture cards: one idea, one drawing, one line
const O = '#ff8a1f', B = '#35a7ff', Y = '#ffd23f', txt = (x, y, s, c = '#fff', z = 28) => `<text x="${x}" y="${y}" fill="${c}" font-family="Bungee" font-size="${z}" text-anchor="middle">${s}</text>`;
const man = (x, y, c, a = 0, arms = 'M0-16L-17-30M0-16L17-30') => `<g transform="translate(${x} ${y}) rotate(${a})" stroke="${c}" stroke-width="9" stroke-linecap="round" fill="none"><circle cx="0" cy="-34" r="9" fill="#ffd9b8" stroke="none"/><path d="M0-20V2M0 2L-8 28M0 2L8 28${arms}"/></g>`;
const bed = (dip = 0, at = 170) => `<path d="M36 156Q${at} ${156 + dip * 2} 304 156" fill="none" stroke="#2f6fe0" stroke-width="9"/><path d="M42 160v28M298 160v28" stroke="#aeb7c4" stroke-width="6"/>`, kcap = (x, y, s, w = 44, c = '#fff7e8') => `<rect x="${x}" y="${y}" width="${w}" height="38" rx="8" fill="${c}"/>${txt(x + w / 2, y + 28, s, '#1c1330', 22)}`;
const egg = (x, y, c, crack = 0) => `<g transform="translate(${x} ${y})"><ellipse rx="30" ry="37" fill="#fff6e2" stroke="${c}" stroke-width="5"/><circle cx="-9" cy="-8" r="3.4" fill="#1c1330"/><circle cx="9" cy="-8" r="3.4" fill="#1c1330"/><path d="M-7 5q7 5 14 0" fill="none" stroke="#1c1330" stroke-width="3"/>${crack ? `<path d="M-28-14l10 6 -4 8 10 5M29 2l-10 4 3 8 -11 5M-2-37l4 9 -6 6" fill="none" stroke="#7a4b1c" stroke-width="3.4"/>` : ''}</g>`;
const arrow = (d, c = Y) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round" marker-end="url(#pya)"/>`, pic = (h) => `<svg viewBox="0 0 340 196"><defs><marker id="pya" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="${Y}"/></marker></defs><rect width="340" height="196" rx="16" fill="#31507c"/>${h}</svg>`;
const hat = (x, y, c) => `<path d="M${x - 17} ${y}h34M${x - 10} ${y}v-15h20v15z" stroke="${c}" stroke-width="6" fill="${c}" stroke-linejoin="round"/>`, burst = (x, y) => `<path d="M${x} ${y - 24}V${y - 13}M${x} ${y + 24}V${y + 13}M${x - 24} ${y}H${x - 13}M${x + 24} ${y}H${x + 13}M${x - 17} ${y - 17}l7 7M${x + 17} ${y + 17}l-7-7M${x + 17} ${y - 17}l-7 7M${x - 17} ${y + 17}l7-7" stroke="${Y}" stroke-width="5" stroke-linecap="round"/>`;
const PAGES = {
  egg: [
    [bed(12, 220) + egg(222, 122, B) + man(104, 66, O) + arrow('M104 104V134') + kcap(252, 24, 'S'), 'One is the egg: hold S.'],
    [bed(16, 120) + man(104, 126, O) + egg(222, 116, B) + burst(222, 116) + kcap(120, 12, 'SPACE', 100), 'Egg: press SPACE when he lands.'],
    [bed(16, 120) + man(104, 126, O) + egg(222, 116, B, 1) + arrow('M58 96V40') + txt(280, 60, EGG.n + ' x', Y, 30), `Jumper: jump high. Break the egg in ${EGG.n} landings.`],
  ],
  five: [
    [bed() + man(130, 66, O, 0, 'M0-16L-17-6M0-16L30-24') + man(210, 66, B, 0, 'M0-16L17-6M0-16L-30-24') + burst(170, 40) + kcap(148, 90, 'E'), 'Jump together. At the top both press E.'],
    [bed() + man(96, 62, O, 180) + arrow('M54 78Q42 32 84 22') + txt(170, 70, '+', '#fff', 40) + man(236, 66, B, 0, 'M0-16L17-6M0-16L-30-24') + kcap(262, 20, 'E'), 'Later: first a trick, then E.'],
    [bed() + man(108, 104, O) + man(232, 104, B) + hat(142, 44, B) + hat(200, 30, O) + arrow('M122 34Q170-6 214 34', O) + arrow('M218 66Q170 26 126 60', B), 'Hats: E throws. E again catches.'],
  ],
};
export const pages = (kind) => (PAGES[kind] || []).map(([h, text]) => ({ svg: pic(h), text }));
