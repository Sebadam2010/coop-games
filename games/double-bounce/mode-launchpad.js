// DOUBLE BOUNCE: the mode THE LAUNCHPAD, together. Pure: no DOM, no three.js; runs in node.
// One trampoline for two. The LAUNCHER curls up on his way down (S) and lands together with the FLYER: that throws the flyer to the target, always
// exactly that high. Only the launcher's screen shows when the target will be open, so he has to say "now". The FLYER must be in the middle of the
// asked trick when he is at the top. Then the launcher CATCHES him: landing together again doubles the prize, and turns a fall into nothing.
// A miss costs nothing. A fall that nobody catches costs the whole pot. After a hit: the roles change, bank the pot or go on, higher.
//
// The flyer's PC alone decides whether they were together (leave) and what he did at the top (body); the launcher's PC alone whether the target was
// open (his own clock, so nobody waits for the line). The host only adds it up.
// steps:   intro -> up -> fly -> res -> (hit) choose -> up ... -> end
// buttons: { a: 'launchpad' } start, 'ready' (intro, both), 'lpcall' (launcher: the next one!), 'lpother' another trick, 'lpgo' / 'lpbank' (both the same), 'lpagain' (both), 'menu'
// events:  lpcurl (launcher), lpthrow, lpoff (flyer), lpopen (launcher)          out: lpmode lpok lpcalled lpnew lpup lpoffbeat lpres lpvote lpend
import * as D from './ladder.js'; import { launch } from './beat.js';
export const id = 'launchpad';
export const KINDS = { launchpad: { name: 'The Launchpad', line: 'One throws. One flies. Catch him!' } };
export const TIERS = [{ n: 'Garden', what: 'kite', place: 0, g: 9.81, v: 10.2 }, { n: 'Blimp', what: 'blimp', place: 4, g: 7, v: 10.2 }, { n: 'Orbit', what: 'ufo', place: 5, g: 4, v: 8.5 }];
export const Q = .5, CATCH = .45, TOP = .2, WAIT = .8, SHOW = 2.6, OPEN = 3, SHUT = 1.4;                 // how well together; +- s round the top; s for late news; s a result is shown; s open and shut
export const on = (s) => !!s && s.ph === 'launchpad' && !!s.lp;
export const tier = (v) => TIERS[Math.min(v.n, TIERS.length - 1)];
export const prize = (n) => 100 * 2 ** Math.min(n, 9);
export const flight = (t) => 2 * t.v / t.g;
// the lamp of the launcher: would the target be open at the top of a throw now? left: s until it changes
export function lamp(now, a = 0) { const p = OPEN + SHUT, x = (((now + a * 1.7) % p) + p) % p; return x < OPEN ? { on: true, left: OPEN - x, of: OPEN } : { on: false, left: p - x, of: SHUT }; }
const hash = (a, b = 0) => { let t = (a * 7919 + b * 104729 + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// tricks that turn over and come down on the feet: those have a "middle"
export const POOL = [, 1, 2, 3, 4].map((l) => l && D.ofLevel(l).filter((k) => D.T[k].q >= 4 && D.T[k].to === 'feet'));
export function trick(s) { const v = s.lp, P = POOL[D.get(s, 'launchpad')]; let k = P[Math.floor(hash(v.seed, v.k) * P.length)]; if (k === v.trick && P.length > 1) k = P[(P.indexOf(k) + 1) % P.length]; return k; }
const to = (v, step) => { v.step = step; v.pt = 0; };
export function start(s, out, again) { const f = again && s.lp ? 1 - s.lp.first : 0; s.sid++; s.ph = 'launchpad'; s.lp = { step: again ? 'up' : 'intro', pt: 0, ok: [0, 0], seed: Math.floor(hash(s.sid, 7) * 1e6), k: 0, first: f, fly: f, n: 0, pot: 0, a: 1, trick: '', vote: ['', ''], th: null, lt: [], last: null, hits: 0, saves: 0, throws: 0 }; s.lp.trick = trick(s); out.push(['lpmode', {}]); if (again) out.push(['lpup', { fly: f }]); }
export function stage(s) { const v = s.lp, t = tier(v); return { id: s.sid, place: t.place, g: t.g, beds: [0], fly: v.fly, kind: 'launchpad', nudge: 0, high: null, bell: false, pi: 0, pk: 0, lp: { step: v.step, fly: v.fly, a: v.a, v: t.v, g: t.g, q: D.T[v.trick].q } }; }
function next(v, out) { v.a++; v.th = null; v.lt = []; v.call = 0; to(v, 'up'); out.push(['lpup', { fly: v.fly }]); }
export function act(s, who, a, out) {
  const k = a.a, v = s.lp; if (k === 'launchpad' && s.ph === 'menu') { start(s, out); return true; } if (!on(s)) return false;
  if (k === 'menu') { s.sid++; s.lp = null; s.ph = 'lpoff'; return false; }
  const both = () => { v.ok[who] = v.ok[who] ? 0 : 1; out.push(['lpok', { who, on: v.ok[who] }]); return v.ok[0] && v.ok[1]; };
  if (k === 'ready' && v.step === 'intro') { if (both()) { v.ok = [0, 0]; v.trick = trick(s); to(v, 'up'); out.push(['lpup', { fly: v.fly }]); } }
  else if (k === 'lpagain' && v.step === 'end' && v.pt > .5) { if (both()) start(s, out, true); }
  else if (k === 'lpcall' && v.step === 'up' && who !== v.fly && !v.call) { v.call = 1; out.push(['lpcalled', { who }]); }
  else if (k === 'lpother' && v.step === 'up' && v.pt > .4) { v.k++; v.trick = trick(s); v.pt = 0; out.push(['lpnew', { who, k: v.trick }]); }
  else if ((k === 'lpgo' || k === 'lpbank') && v.step === 'choose') { v.vote[who] = k; out.push(['lpvote', { who, k }]); if (v.vote[0] === v.vote[1]) { if (k === 'lpbank') end(s, out, 'bank'); else { v.n++; v.k++; v.fly = 1 - v.fly; v.trick = trick(s); v.vote = ['', '']; s.sid++; next(v, out); } } }
  return true;
}
function end(s, out, why) { const v = s.lp, l = D.get(s, 'launchpad'), won = why === 'bank' ? v.pot : 0; s.lpb ??= {}; v.res = { why, won, lost: why === 'bank' ? 0 : v.pot, best: won > (s.lpb[l] || 0) }; if (v.res.best) s.lpb[l] = won; v.ok = [0, 0]; to(v, 'end'); out.push(['lpend', v.res]); }
export const relevel = (s) => { const v = s.lp; if (on(s) && v.step !== 'fly' && v.step !== 'res') { v.k++; v.trick = trick(s); } };
// somebody came back: pot, height and roles stay, a throw in the air is forgotten
export function back(F, s) { if (F) { F.lpA = -1; F.lpCurl = 0; F.lpGo = null; } if (!on(s)) return; const v = s.lp; if (v.step === 'fly') next(v, []); }
export function run(s, dt) { if (on(s)) s.lp.pt += dt; }
export function step(s, dt, out) {
  if (!on(s)) return false; const v = s.lp; v.pt += dt;
  if (v.step === 'fly') { const h = v.th; if (h.left !== undefined && (h.left -= dt) <= 0) judge(s, out); else if (v.pt > h.T + 6) { v.last = { why: 'lost' }; next(v, out); } }
  else if (v.step === 'res' && v.pt > SHOW) { if (v.last.hit) { v.vote = ['', '']; to(v, 'choose'); out.push(['lpchoose', { pot: v.pot, next: prize(v.n + 1) }]); } else if (v.last.bust) end(s, out, 'fall'); else next(v, out); }
  return true;
}
// everything about a throw is known
function judge(s, out) {
  const v = s.lp, h = v.th, r = h.r, c = Math.max(0, ...v.lt.map((x) => launch(x.at - h.at, x.d))), caught = c >= CATCH, near = v.lt.length ? v.lt.reduce((b, x) => (Math.abs(x.at - h.at) < Math.abs(b) ? x.at - h.at : b), 9) : 9;
  const o = { who: v.fly, a: v.a, caught, by: Math.round(near * 100) / 100, name: r.name || '', ask: v.trick }; v.step = 'res'; v.pt = 0;
  if (r.off || r.fell) { if (caught && !r.off) { o.saved = 1; v.saves++; o.why = 'saved'; } else { o.bust = 1; o.why = r.off ? 'off' : 'fell'; } }
  else if (!r.right) o.why = r.failed ? 'bad' : 'other'; else if (!r.mid) o.why = 'top'; else if (!h.open) o.why = 'shut'; else { o.hit = 1; o.why = 'hit'; o.gain = prize(v.n) * (caught ? 2 : 1); v.pot += o.gain; v.hits++; }
  if (o.why === 'top') o.late = r.when; v.last = o; o.pot = v.pot; out.push(['lpres', o]);
}
export function feel(s, who, e, out) {
  if (!on(s)) return; const v = s.lp, h = v.th; if (e.k === 'crash' && v.step === 'up' && who === v.fly) return;
  if (e.k === 'lpoff' && v.step === 'up' && e.a === v.a) { v.call = 0; out.push(['lpoffbeat', { by: e.by }]); return; }
  if (e.k === 'lpthrow' && v.step === 'up' && who === v.fly && e.a === v.a) { v.th = { T: e.T, open: false, q: e.q }; v.lt = []; v.throws++; to(v, 'fly'); out.push(['lpthrown', { fly: v.fly, q: e.q, T: e.T }]); return; }
  if (v.step !== 'fly') return;
  if (e.k === 'lpopen' && who !== v.fly && e.a === v.a) { h.open = !!e.open; return; }
  if (e.k === 'touch' && who !== v.fly) { v.lt.push({ at: e.at, d: e.d || .1 }); if (v.lt.length > 5) v.lt.shift(); return; }
  if (who !== v.fly || e.lp !== v.a) return;
  if (e.k === 'touch') { h.at ??= e.at; h.left ??= WAIT + .25; h.r ??= { failed: 1 }; }
  else if (e.k === 'crash') { h.at ??= e.at; h.r = { off: 1 }; h.left = Math.min(h.left ?? .4, .4); }
  else if (e.k === 'fell') h.r = { ...h.r, fell: 1 };
  else if (e.k === 'trick' && !e.up) { const t = D.T[v.trick], hard = D.rank(e) > t.l; h.r = { ...h.r, failed: e.failed ? 1 : 0, fell: h.r?.fell || e.fell ? 1 : 0, right: !e.failed && !e.fell && e.real && (D.same(t, e) || hard), mid: e.mid, when: e.when, name: e.name }; }
}

// ------------------------------------------------------------ on each PC: my own body
const sec = (F) => F.now / 1000;
export function heard(F, e) { if (F.st?.lp && e.k === 'lpcurl' && F.st.lp.fly === F.me) { F.lpCurl = sec(F); const w = F.lpGo; if (w && sec(F) - w.t < .3) { F.lpGo = null; fire(F, w); } } if (F.st?.lp && e.k === 'lpthrow' && F.st.lp.fly !== F.me) { const at = e.mine ?? e.at, l = [-.15, 0, .15].some((x) => lamp(at + x, F.st.lp.a).on); F.lpLand = at + e.T; F.out.push({ k: 'lpopen', a: e.a, open: l ? 1 : 0 }); } }
function fire(F, w) { const b = F.st.lp, at = sec(F); F.push = b.v - w.v; F.lpA = b.a; F.lpTop = at + b.v / b.g; F.lpMid = 0; F.lpWhen = 0; F.lpAir = 1; F.lpLand = at + 2 * b.v / b.g; F.out.push({ k: 'lpthrow', a: b.a, q: w.q, T: Math.round(200 * b.v / b.g) / 100, at }); }
export function leave(F, e, me) {
  const b = F.st?.lp; if (!b) return false; const o = F.near(me.at), dt = o ? o.at - me.at : 9;
  if (b.fly === F.me && b.step === 'up' && F.lpA !== b.a && e.part === 'feet') { const q = o ? launch(dt, F.hisLate || F.late || .1) : 0, w = { v: e.v, q: Math.round(q * 100) / 100, t: sec(F) }; if (q >= Q) { if (sec(F) - (F.lpCurl || -9) < 1.1) { F.lpCurl = 0; fire(F, w); return true; } F.lpGo = w; } else if (sec(F) - (F.lpCurl || -9) < .9) { F.lpCurl = 0; F.out.push({ k: 'lpoff', a: b.a, by: Math.round(dt * 100) / 100 }); } }
  // the launcher drifts towards the beat of the flyer, so finding each other never takes long. The moment, the catch and the trick are theirs
  if (e.part === 'feet' && b.step === 'up' && b.fly !== F.me) { const last = F.his[F.his.length - 1], at = sec(F); if (last) { const mine = at + 2 * e.v / F.gv; let t = F.hisLeft && F.hisLeft.at > at ? F.hisLeft.at : last.at + (F.hisPeriod || 1.2); const p = Math.max(.8, F.hisPeriod || 1.2); let d = t - mine; d -= p * Math.round((d - .05) / p); F.push = Math.max(-1.1, Math.min(1.3, d * F.gv / 2)); } }
  return true;
}
export function body(F) {
  const b = F.st?.lp; if (!b) return; const i = F.g.info, k = F.g.input;
  // while he rises he drifts on towards the landing of the flyer, now that it is known: a breath, not a push
  if (b.fly !== F.me && b.step === 'up' && i.phase === 'air' && i.vy > .3 && !F.push && F.hisLeft && F.hisLeft.at > sec(F)) { const d = F.hisLeft.at - sec(F) - i.left; if (Math.abs(d) > .02 && Math.abs(d) < .6) F.push = Math.max(-.07, Math.min(.07, d * F.gv / 2 * .15)); }
  if (b.fly !== F.me) { if (b.step === 'up' && i.phase === 'air' && k.tuck && i.vy < 0 && i.left < .6) { if (!F.lpUp) { F.lpUp = 1; F.out.push({ k: 'lpcurl', a: b.a }); } } if (i.phase !== 'air' || !k.tuck) F.lpUp = 0; return; }
  const t = sec(F); if (F.lpA === b.a && F.lpAir) { if (i.phase === 'air') { const x = Math.abs(i.som), m = x > .12 && x < b.q / 4 - .08; if (Math.abs(t - F.lpTop) < TOP) { if (m) F.lpMid = 1; else F.lpWhen = x <= .12 ? 1 : -1; } } for (const e of F.out) { if (!['touch', 'trick', 'fell', 'crash'].includes(e.k)) continue; if (e.k === 'touch' && t - F.lpTop < 0) continue; e.lp = b.a; if (e.k === 'trick') { e.mid = F.lpMid; e.when = F.lpWhen; } } if (t - F.lpLand > 2.2) F.lpAir = 0; }
}

// ------------------------------------------------------------ bots for tests
export function wish(H) {
  const s = H.se.s, v = s.lp, me = H.se.me, F = H.se.floor; if (H.idle || v.fly !== me) return ''; if (v.step === 'fly' || v.step === 'up' && v.call) return F.g.info.phase !== 'air' && F.lpA === v.a ? '' : 'rc ' + v.trick; return '';
}
export const EXTRA = {};
export function rival(H, u, was) {
  const F = H.se.floor, i = F.g.info, s = H.se.s; if (H.idle) { u.push = u.tuck = u.pike = u.straight = false; u.lean = 0; u.twist = was; return; } if (!on(s)) return; const v = s.lp, t = F.now / 1000, me = H.se.me, T = tier(v), lim = (H.level === 'beginner' ? 1.05 : 1.2) * Math.sqrt(9.81 / T.g);
  if (i.phase !== 'bed') H.stood = 0; else if ((H.stood = (H.stood || 0) + 1) > 100) { H.stood = 0; F.push = 4.2; }
  if (v.fly !== me) {
    u.tuck = false; if (v.step === 'up') { if (!v.call && v.pt > 1.2 && i.phase === 'air' && i.vy > 0 && i.left > .7 && lamp(t + i.left + .2, v.a).on && Math.abs((F.hisLeft?.at || 0) - t - i.left) < .2) H.se.act({ a: 'lpcall' }); if (v.call && i.phase === 'air' && i.vy < 0 && i.left < .5) u.tuck = true; if (i.phase === 'bed') u.push = i.next < lim && u.push; }
    else if (v.step === 'fly' && F.lpLand && i.phase === 'bed') { const rem = F.lpLand - t - .16, per = i.next + .32, n = Math.max(1, Math.round(rem / per)), want = rem / n - .32; if (rem > .35) { u.push = i.next < want; u.tuck = i.next > want * 1.12; } } else if (i.phase === 'bed') u.push = i.next < lim && u.push;
  } else if (H.p.move && H.p.stage === 'climb' && i.phase === 'bed' && H.p.bed < .06) { H.p.stage = 'load'; H.p.move.fly = flight(T) / (H.p.slow || 1); }
  else if (v.step === 'up' && i.phase === 'bed' && H.p.stage !== 'load') u.push = i.next < lim && u.push;
}
