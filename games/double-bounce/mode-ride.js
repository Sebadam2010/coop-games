// DOUBLE BOUNCE: the mode LET IT RIDE!, together. Pure: no DOM, no three.js; runs in node.
// Three cards: Safe, Bold, Reckless. The brothers pick one, and who does it: one of them, or both for more. Right: the pot is multiplied. A fall
// loses the pot, unless the brother lands at the same moment (SPOTTER): then nothing happened. Another trick, or not clean enough: one more chance.
// After each deal: cash out, or let it ride. From the second deal on the world changes (moon, wind, super springs, upside down), told before they choose.
//
// Jumping without a trick is always free, so nobody is hurried. The PC of the jumper decides what he did, the host adds it up.
// steps:   intro -> deal -> play -> res -> deal ... -> end
// buttons: { a: 'ride' } start, 'ready' (intro, both), 'lrpick' { k: 0..2, w: 0 host, 1 guest, 2 both } or { k: 'cash' }, 'lrback' (before the first try), 'lragain' (both), 'menu'
// out:     lrmode lrok lrdeal lrpick lrgo lrback lrnear lrone lrsaved lrres lrgust lrend
import * as D from './ladder.js'; import { launch } from './beat.js';
export const id = 'ride';
export const KINDS = { ride: { name: 'Let It Ride!', line: 'Pick a dare. Cash out or go on?' } };
export const RISK = [{ n: 'Safe', c: '#5fd35f', x: [1.2, 1.4] }, { n: 'Bold', c: '#ffd23e', x: [2, 3] }, { n: 'Reckless', c: '#ff4a5a', x: [3, 5] }];                // times the pot: alone, both
export const TWIST = { none: { n: 'Garden', line: '', place: 0 }, moon: { n: 'Moon', line: 'You fly long and slow', place: 5, g: 4 }, wind: { n: 'Wind', line: 'It blows you sideways', place: 1 }, springs: { n: 'Super springs', line: 'Every jump goes higher', place: 4 }, flip: { n: 'Upside down', line: 'The picture turns over', place: 2 } };
export const DEALS = 5, START = 100, CLEAN = 8.5, CATCH = .4, WAIT = .85, SHOW = 2.6;
export const on = (s) => !!s && s.ph === 'ride' && !!s.ride;
const hash = (a, b = 0) => { let t = (a * 7919 + b * 104729 + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const POOL = [, 1, 2, 3, 4, 5].map((l) => l && D.ofLevel(l).filter((k) => D.T[k].q >= 3));                   // tricks that turn over: a jump can never be one by mistake
const round = (n) => (n < 1000 ? Math.round(n / 10) * 10 : Math.round(n / 100) * 100);
export const pays = (v, k, w) => round(v.pot * RISK[k].x[w === 2 ? 1 : 0]);
export const world = (v) => (v.n ? v.order[Math.min(v.n, DEALS - 1) - 1] : 'none'), ahead = (v) => (v.n + 1 < DEALS ? v.order[v.n] : '');
export const doing = (v, i) => !!v.go && (v.go.w === 2 || v.go.w === i);
const to = (v, step) => { v.step = step; v.pt = 0; };
// the three cards: all can be done, the risk is only how hard they are
function cards(s) {
  const v = s.ride, L = D.get(s, 'ride'), up = Math.min(5, L + 1), used = new Set(), r = (i) => hash(v.seed + v.n * 31 + v.re * 1009, i), take = (l, i) => { const P = POOL[l].filter((k) => !used.has(k)), k = P[Math.floor(r(i) * P.length)]; used.add(k); return k; };
  v.lv = Math.min(v.lv || 9, L); v.cards = [{ t: take(L, 1), n: 1 }, r(2) < .4 ? { t: take(L, 3), n: 1, clean: 1 } : { t: take(up, 3), n: 1 }, L < 4 && r(4) < .55 ? { t: take(L + 2, 5), n: 1 } : { t: take(up === 5 ? 4 : up, 5), n: 2 }];
}
export function start(s, out, again) {
  s.sid++; s.ph = 'ride'; const seed = Math.floor(hash(s.sid, 11) * 1e6), order = ['moon', 'wind', 'springs', 'flip']; for (let i = 3; i > 0; i--) { const j = Math.floor(hash(seed, i) * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  s.ride = { step: again ? 'deal' : 'intro', pt: 0, ok: [0, 0], seed, re: 0, n: 0, pot: START, a: 1, order, safe: 0, cards: [], pick: [null, null], go: null, got: [0, 0], near: [0, 0], pend: [null, null], lt: [[], []], saves: 0, blow: 1, bt: 6, tw: null, last: null, res: null, lv: 0 }; cards(s); out.push(['lrmode', {}]); if (again) out.push(['lrdeal', { n: 0 }]);
}
export function stage(s) { const v = s.ride, w = TWIST[world(v)]; return { id: s.sid, place: w.place, g: w.g || 9.81, beds: [-2.8, 2.8], fly: -1, kind: 'ride', nudge: v.step === 'play' ? .3 : 0, high: null, bell: false, pi: 0, pk: 0, silly: v.tw ? { ...v.tw, wind: v.tw.wind ? v.blow : 0 } : undefined, lr: { a: v.a, step: v.step, me: v.go ? v.go.w : -1 } }; }
function deal(s, out) { const v = s.ride; v.a++; v.pick = [null, null]; v.go = null; v.got = [0, 0]; v.near = [0, 0]; v.pend = [null, null]; v.tried = 0; to(v, 'deal'); out.push(['lrdeal', { n: v.n }]); }
const same = (a, b) => a && b && a.k === b.k && a.w === b.w;
export function act(s, who, a, out) {
  const k = a.a, v = s.ride; if (k === 'ride' && s.ph === 'menu') { start(s, out); return true; } if (!on(s)) return false;
  if (k === 'menu') { s.sid++; s.ride = null; s.ph = 'lroff'; return false; }
  const both = () => { v.ok[who] = v.ok[who] ? 0 : 1; out.push(['lrok', { who, on: v.ok[who] }]); return v.ok[0] && v.ok[1]; };
  if (k === 'ready' && v.step === 'intro') { if (both()) { v.ok = [0, 0]; deal(s, out); } }
  else if (k === 'lragain' && v.step === 'end' && v.pt > .5) { if (both()) start(s, out, true); }
  else if (k === 'lrback' && v.step === 'play' && !v.tried && !v.pend[0] && !v.pend[1]) { deal(s, out); out.push(['lrback', { who }]); }
  else if (k === 'lrpick' && v.step === 'deal') {
    const p = a.k === 'cash' ? (v.n ? { k: 'cash', w: 2 } : null) : [0, 1, 2].includes(a.k) && [0, 1, 2].includes(a.w) && !(a.k === 0 && v.safe) ? { k: a.k, w: a.w } : null; if (!p) return true; v.pick[who] = same(v.pick[who], p) ? null : p; out.push(['lrpick', { who, p: v.pick[who] }]);
    if (same(v.pick[0], v.pick[1])) { if (p.k === 'cash') end(s, out, 'cash'); else { v.go = p; v.got = [0, 0]; v.near = [0, 0]; v.pend = [null, null]; v.lt = [[], []]; v.tried = 0; v.a++; to(v, 'play'); out.push(['lrgo', { ...p, t: v.cards[p.k].t }]); } }
  }
  return true;
}
function end(s, out, why) { const v = s.ride, won = why === 'fall' ? 0 : v.pot; s.lrb ??= {}; v.res = { why, won, lost: why === 'fall' ? v.pot : 0, n: v.n, best: won > (s.lrb[v.lv] || 0) }; if (v.res.best) s.lrb[v.lv] = won; v.ok = [0, 0]; v.pick = [null, null]; to(v, 'end'); out.push(['lrend', v.res]); }
export const relevel = (s) => { const v = s.ride; if (on(s) && v.step === 'intro') v.lv = 0; if (on(s) && (v.step === 'deal' || v.step === 'intro')) { v.re++; v.pick = [null, null]; cards(s); } };
// somebody came back: the pot and the card stay, a trick in the air is forgotten
export function back(F, s) { if (F) F.lrTurn = 0; if (!on(s)) return; const v = s.ride; v.pend = [null, null]; v.lt = [[], []]; if (v.step === 'deal') v.pick = [null, null]; }
export function run(s, dt) { if (on(s)) s.ride.pt += dt; }
export function step(s, dt, out) {
  if (!on(s)) return false; const v = s.ride; v.pt += dt;
  if (v.tw?.wind && (v.bt -= dt) < 0) { v.bt = 7; v.blow = -v.blow; out.push(['moregust', { v: v.blow }]); }
  if (v.step === 'play') { for (const i of [0, 1]) { const p = v.pend[i]; if (p && (p.left -= dt) <= 0) { v.pend[i] = null; judge(s, i, p, out); if (v.step !== 'play') break; } } }
  else if (v.step === 'res' && v.pt > SHOW) {
    if (v.last.bust) end(s, out, 'fall'); else if (++v.n >= DEALS) end(s, out, 'all'); else { s.sid++; const w = world(v); v.tw = { wind: { wind: 1 }, springs: { springs: 1 }, flip: { flip: 1 } }[w] || null; cards(s); deal(s, out); }
  }
  return true;
}
// everything about one try is known
function judge(s, i, p, out) {
  const v = s.ride, c = v.cards[v.go.k], say = (k, o) => out.push([k, { who: i, name: p.name || '', t: c.t, ...o }]); v.tried = 1;
  const bust = (why) => { v.last = { bust: 1, who: i, why, lost: v.pot, name: p.name || '' }; to(v, 'res'); out.push(['lrres', v.last]); };
  if (p.bad) { const got = !p.off && v.lt[1 - i].some((x) => launch(x.at - p.at, x.d) >= CATCH); if (got) { v.saves++; say('lrsaved'); } else bust(p.off ? 'off' : 'fell'); return; }
  if (!p.right || p.dirty) { if (v.near[i]++) bust(p.right ? 'dirty' : 'other'); else say('lrnear', { why: p.right ? 'dirty' : 'other', x: p.x }); return; }
  v.got[i]++; if ([0, 1].every((q) => !doing(v, q) || v.got[q] >= c.n)) { const was = v.pot; if (!v.go.k) v.safe = 1; v.pot = pays(v, v.go.k, v.go.w); v.last = { hit: 1, k: v.go.k, w: v.go.w, was, pot: v.pot, who: i }; to(v, 'res'); out.push(['lrres', v.last]); } else say('lrone', { got: v.got[i], n: c.n });
}
export function feel(s, who, e, out) {
  if (!on(s)) return; const v = s.ride; if (v.step !== 'play') return;
  if (e.k === 'touch') { v.lt[who].push({ at: e.at, d: e.d || .1 }); if (v.lt[who].length > 5) v.lt[who].shift(); return; }
  const c = v.cards[v.go.k]; if (!doing(v, who) || v.got[who] >= c.n || e.lr !== v.a) return; const p = v.pend[who];
  if (e.k === 'fell') { if (p) p.bad = 1; return; }
  if (e.k === 'crash') { if (p) { p.bad = 1; if (e.where === 'floor') p.off = 1; } else if (e.turn) v.pend[who] = { at: e.at, left: WAIT, bad: 1, off: e.where === 'floor' ? 1 : 0 }; return; }
  if (e.k !== 'trick' || p || e.up || Math.abs(e.quarters) < 3 && !(e.failed && e.turn)) return; const t = D.T[c.t];
  v.pend[who] = { at: e.at, left: WAIT, bad: e.failed || e.fell ? 1 : 0, right: D.same(t, e) ? 1 : 0, dirty: c.clean && e.exec < CLEAN ? 1 : 0, x: e.exec, name: e.name };
}

// ------------------------------------------------------------ on each PC: my own body. Did he turn over in this flight? Else a fall is only a fall
export function body(F) {
  const b = F.st?.lr; if (!b) return; const i = F.g.info; if (i.phase === 'air') F.lrTurn = Math.max(F.lrTurn || 0, Math.abs(i.som || 0));
  for (const e of F.out) if (['trick', 'fell', 'crash'].includes(e.k)) { e.lr = b.a; e.turn = (F.lrTurn || 0) > .3 ? 1 : 0; } if (i.phase === 'bed' && F.out.every((e) => e.k !== 'trick' && e.k !== 'crash')) F.lrTurn = 0;
}

// ------------------------------------------------------------ bots for tests
export function wish(H) { const s = H.se.s, v = s.ride, me = H.se.me; if (H.idle || v.step !== 'play' || !doing(v, me) || v.got[me] >= v.cards[v.go.k].n || v.pend[me]) return ''; return 'rc ' + v.cards[v.go.k].t; }
export function rival(H, u, was) {
  const F = H.se.floor, i = F.g.info, s = H.se.s; if (H.idle) { u.push = u.tuck = u.pike = u.straight = false; u.lean = 0; u.twist = was; return; } if (!on(s)) return; const v = s.ride, lim = 1.15 * Math.sqrt(9.81 / F.gv);
  if (i.phase !== 'bed') H.stood = 0; else if ((H.stood = (H.stood || 0) + 1) > 100) { H.stood = 0; F.push = 3.6; }
  if (H.p.move || H.p.stage === 'go' || H.p.stage === 'load') return; u.tuck = false;
  // the spotter: lands when his brother lands
  const t = F.now / 1000, h = F.hisLeft; if (v.step === 'play' && !doing(v, H.se.me) && h && i.phase === 'bed') { const rem = h.at - t - .16; if (rem > .35) { u.push = i.next < rem; u.tuck = i.next > rem * 1.1; return; } } if (i.phase === 'bed') u.push = i.next < lim && u.push;
}
