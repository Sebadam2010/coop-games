// DOUBLE BOUNCE: the mode RACE, against each other, in two kinds. Pure: no DOM, no three.js; runs in node.
//   first  a trick appears for both; whoever lands it first and well gets the point. First to v.goal (and one ahead).
//   list   both have the same list and work through it, each at his own speed. Whoever is through first wins.
// FAIR: each trick (first) or list begins with a "go" at a shared time (online.js): both stand in the middle, both are thrown up equally,
// and READY s later the trick shows on both screens at the same true moment (floor.rcGo). Only flights that began after it count (e.rc).
// Each PC stamps its own landings; online.js turns the stamps into the host's clock. Four times a second each PC also says "I am through with
// everything up to now" (rct), in the same ordered line as its landings. The host decides only when BOTH have said so for the landing + HOLD:
// an earlier landing can then no longer be on its way, however slow the line is; and the winner did not fall over.
// steps:   intro -> ready -> play -> point -> ready ... -> end        (list: intro -> ready -> play -> end)
// buttons: 'first' 'list' start; 'ready' (intro, both); 'rclong' short or long list; 'rcswap' another trick, please; 'rcagain' (both); 'menu'
// out:     rcmode rcok rclen rcready rchit rcno rcfell rcpoint rcswap rcask rcend, and go { quiet, race }
import * as D from './ladder.js'; import { T, EXTRA, ofLevel, extra, turnTo } from './ladder.js'; export { T, EXTRA, extra };
// LEVELS (ladder.js): each brother has his own, s.lv.race. The same level: the same tricks for both. Another level: a handicap, each his own tricks,
// equally many. Harder: shorter matches. The very last trick on Insane is a boss.   v.lv levels of this trick, v.k tricks (first), v.l lists (list)
export const id = 'race';
export const KINDS = { first: { name: 'First to land it', line: 'One trick for both. The faster one gets the point' }, list: { name: 'Race the list', line: 'Same tricks for both. Finish the list first' } };
export const GOAL = [, 7, 7, 5, 3], READY = 1.7, HOLD = .75, SHOW = 2.8, HINT = 20, SWAP = 40, ALONE = 75, TIE = .03, LEN = [, [8, 14], [7, 12], [5, 8], [4, 6]];
export const on = (s) => !!s && s.ph === 'race' && !!s.race;
const hash = (a, b = 0) => { let t = (a * 7919 + b * 104729 + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// was it this trick, landed well? '' yes, or why not: 'other' trick, 'bad' landing
export function judge(k, e) { return e.failed || e.fell ? 'bad' : !e.real || !D.same(T[k], e) ? 'other' : e.stumble ? 'bad' : ''; }

// ------------------------------------------------------------ which tricks
const mix = (l, seed) => l.map((x, i) => [hash(seed, i), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
// the i-th trick out of level x: all of them once, in a mixed order, then again in another one
const round = (x, c, seed) => { const o = mix(ofLevel(x), seed + x * 13 + c * 101); if (c && round(x, c - 1, seed).at(-1) === o[0]) o.push(o.shift()); return o; }, nth = (x, i, seed) => { const n = ofLevel(x).length; return round(x, Math.floor(i / n), seed)[i % n]; };
// a match rises: it begins one level lower, then now and then an easier one to breathe; last: the end of an Insane match
export const planFirst = (l, n) => (l > 1 && (n < 2 || n % 4 === 3) ? l - 1 : l), planList = (l, i, n) => (l === 4 && i === n - 1 ? 5 : l > 1 && i < Math.round(n * .3) ? l - 1 : l);
export function trick(l, n, seed, last) { if (last && l === 4) return nth(5, n, seed); const x = planFirst(l, n); let i = 0; for (let k = 0; k < n; k++) if (planFirst(l, k) === x) i++; return nth(x, i, seed); }
export function deal(l, n, seed) { const c = {}; return Array.from({ length: n }, (_, i) => { const x = planList(l, i, n); c[x] ??= 0; return nth(x, c[x]++, seed); }); }
// another one that is no harder: one step easier if there is one, and not in use
export function easier(k, used, seed) { for (let l = Math.max(1, T[k].l - 1); l > 0; l--) { const c = mix(ofLevel(l), seed).filter((x) => !used.includes(x)); if (c.length) return c[0]; } return mix(ofLevel(1), seed).find((x) => x !== k); }

// ------------------------------------------------------------ the host
export function start(s, kind, out, old) {
  if (!old) s.sid++; s.race = { kind, step: 'intro', pt: 0, seed: Math.floor(Math.random() * 1e6), long: old ? old.long : 0, ok: [0, 0], a: 0, lv: [2, 2], k: ['', ''], l: [[], []], goal: 7, n: 0, sc: [0, 0], pos: [0, 0], last: [null, null], hit: [null, null], seen: [0, 0], stuck: [0, 0], ask: [0, 0], hold: 0, d: null, won: -1, again: 0 };
  s.ph = 'race'; s.pt = 0; s.cc = s.run = s.res = s.vs = null; out.push(['rcmode', { kind }]); if (old) begin(s, out);
}
const to = (v, step) => { v.step = step; v.pt = 0; };
const lvs = (s) => [D.get(s, 'race', 0), D.get(s, 'race', 1)], hard = (v) => Math.max(...v.lv);
export const lenOf = (s, v) => LEN[Math.max(...lvs(s))][v.long];
function begin(s, out) { const v = s.race; v.lv = lvs(s); v.goal = GOAL[hard(v)]; v.l = v.kind === 'list' ? v.lv.map((l) => deal(l, LEN[hard(v)][v.long], v.seed)) : [[], []]; v.n = 0; ready(s, out); }
// keep: another try at the same trick (somebody came back)
function ready(s, out, keep) { const v = s.race; v.a++; v.hit = [null, null]; v.last = [null, null]; v.seen = [0, 0]; v.hold = 0; v.ok = [0, 0]; v.ask = [0, 0]; v.stuck = [0, 0]; v.again = 0; if (v.kind === 'first' && !keep) { v.lv = lvs(s); v.k = v.lv.map((l) => trick(l, v.n, v.seed, Math.max(...v.sc) >= v.goal - 1)); } to(v, 'ready'); out.push(['rcready', { n: v.n }], ['go', { quiet: 1, race: v.a }]); }
// the trick somebody has to do now ('' when he is through)
export const now = (v, who, pos = v.pos[who]) => (v.kind === 'first' ? v.k[who] : v.l[who][pos]) || '';
export const total = (v) => v.l[0].length, same = (v) => v.lv[0] === v.lv[1];
export const last = (v) => (v.kind === 'first' ? Math.max(...v.sc) >= v.goal - 1 : Math.max(...v.pos) >= total(v) - 1);
export function stage(s) { const v = s.race; return { id: s.sid, place: 4, g: 9.81, beds: [-2.8, 2.8], fly: -1, kind: 'race', nudge: 0, high: null, bell: false, pi: 0, pk: 0, race: { kind: v.kind, step: v.step, a: v.a, n: v.n, k: v.k, l: v.l, pos: v.pos } }; }
export function act(s, who, a, out) {
  const k = a.a, v = s.race; if (KINDS[k] && s.ph === 'menu') { start(s, k, out); return true; } if (!on(s)) return false;
  if (k === 'menu') { s.sid++; s.race = null; s.ph = 'raceoff'; return false; }
  const both = () => { v.ok[who] = v.ok[who] ? 0 : 1; out.push(['rcok', { who, on: v.ok[who] }]); return v.ok[0] && v.ok[1]; };
  if (k === 'ready' && v.step === 'intro') { if (both()) begin(s, out); } else if (k === 'rcagain' && v.step === 'end' && v.pt > .5) { if (both()) start(s, v.kind, out, v); }
  else if (k === 'rclong' && ['intro', 'end'].includes(v.step) && v.kind === 'list') { v.long = v.long ? 0 : 1; out.push(['rclen', { long: v.long }]); }
  else if (k === 'rcswap' && v.step === 'play') swap(s, who, out);
  return true;
}
// the one who is stuck asks; the other one agrees. In the list race he may do it alone after ALONE s: nobody is ever stuck
export const maySwap = (v, who) => v.step === 'play' && !v.hit[0] && !v.hit[1] && (v.stuck[who] > SWAP || !!v.ask[1 - who]);
function swap(s, who, out) {
  const v = s.race; if (!maySwap(v, who)) return; v.ask[who] = v.ask[who] ? 0 : 1; const w = v.stuck[0] > v.stuck[1] ? 0 : 1, one = v.kind === 'list' && v.ask[who] && v.stuck[who] > ALONE;
  if (!one && !(v.ask[0] && v.ask[1])) { out.push(['rcask', { who, on: v.ask[who] }]); return; } const x = one ? who : w, i = v.pos[x], was = now(v, x), k = easier(was, v.kind === 'first' ? v.k : v.l[x], v.seed + v.a * 7 + i); v.ask = [0, 0];
  if (v.kind === 'first') { v.k = same(v) ? [k, k] : v.k.map((o, q) => (q === x ? k : easier(o, [o], v.seed + v.a * 7))); out.push(['rcswap', { who: x, was, k: v.k }]); ready(s, out, 1); return; }
  for (const q of [0, 1]) if (q === x || same(v)) { v.l[q][i] = k; if (v.pos[q] === i) v.stuck[q] = 0; } out.push(['rcswap', { who: x, was, k: [v.l[0][i], v.l[1][i]] }]);
}
// somebody came back: points and places stay, the trick or the race begins again with a new GO (a clock of a new page is a new clock)
export function back(F, s) { if (F) { F.rcA = -1; F.rcGo = 0; F.rcArm = false; } if (!on(s)) return; const v = s.race;
  if (v.list) { v.l = v.kind === 'list' ? [v.list, [...v.list]] : [[], []]; v.k = [v.list[v.n] || 'tuck', v.list[v.n] || 'tuck']; v.lv = [2, 2]; v.goal = 7; delete v.list; }      // a run saved before there were levels
  if (['ready', 'play'].includes(v.step)) v.again = 1; }
export function run(s, dt) { if (on(s)) { const v = s.race; v.pt += dt; if (v.step === 'play') for (const i of [0, 1]) v.stuck[i] += dt; } }
export function step(s, dt, out) {
  if (!on(s)) return false; const v = s.race; v.pt += dt; if (v.again) { ready(s, out, 1); return true; }
  if (v.step === 'ready' && v.pt > .5 + READY) to(v, 'play'); if (v.step === 'play') for (const i of [0, 1]) v.stuck[i] += dt;
  if (v.step === 'play' && (v.hit[0] || v.hit[1])) {
    const w = !v.hit[1] || v.hit[0] && v.hit[0].at <= v.hit[1].at ? 0 : 1, at = v.hit[w].at; v.hold += dt; if (Math.min(...v.seen) < at + HOLD && v.hold < 3) return true; const by = v.hit[1 - w] ? Math.round((v.hit[1 - w].at - at) * 1000) / 1000 : -1;
    if (v.kind === 'first') { const tie = by >= 0 && by < TIE; v.sc[w]++; if (tie) v.sc[1 - w]++; v.d = { won: tie ? 2 : w, by, k: v.k[w] }; to(v, 'point'); out.push(['rcpoint', v.d]); }
    else { v.d = { won: w, by, left: total(v) - v.pos[1 - w] }; finish(s, v, w, out); }
  } else v.hold = 0;
  if (v.step === 'point' && v.pt > SHOW) { const w = v.sc[0] > v.sc[1] ? 0 : 1; if (v.sc[w] >= v.goal && v.sc[0] !== v.sc[1]) finish(s, v, w, out); else { v.n++; ready(s, out); } }
  return true;
}
function finish(s, v, w, out) { v.won = w; const k = v.kind === 'list' ? 'racew' : 'firstw'; s[k] ??= [0, 0]; s[k][w]++; const c = ((s.lvw ??= {})[k] ??= {}), l = hard(v); c[l] ??= [0, 0]; c[l][w]++; v.ok = [0, 0]; to(v, 'end'); out.push(['rcend', { won: w, by: v.kind === 'list' ? v.d.by : -1 }]); }
export function feel(s, who, e, out) {
  if (!on(s)) return; const v = s.race; if (e.k === 'rct') { if (e.rc === v.a) v.seen[who] = e.at; return; } if (v.step !== 'play' && v.step !== 'ready') return; const L = v.kind === 'list';
  if (e.k === 'fell' || e.k === 'crash') { const l = v.last[who]; if (!l || e.k === 'crash' && e.at - l.at > HOLD) return; v.last[who] = null; v.hit[who] = null; if (L) v.pos[who]--; out.push(['rcfell', { who }]); return; }
  if (e.k !== 'trick' || e.up || e.rc !== v.a) return; const k = now(v, who); if (!k || !L && v.hit[who]) return; v.last[who] = null; const why = judge(k, e);
  if (why) { if (e.real || e.failed) out.push(['rcno', { who, why, nm: e.name }]); return; }
  v.last[who] = { at: e.at }; if (L) { v.pos[who]++; v.stuck[who] = 0; v.ask = [0, 0]; if (v.pos[who] < total(v)) { out.push(['rchit', { who, k, n: v.pos[who] }]); return; } } v.hit[who] = { at: e.at }; out.push(['rchit', { who, k, n: v.pos[who], done: 1 }]);
}

// ------------------------------------------------------------ on each PC: my own body, my own clock. rcPos: how far I am, known at once
export function go(F, d, t) { if (!d.race) return; F.rcA = d.race; F.rcGo = t + READY * 1000; F.rcArm = false; F.rcT = -1e9; F.rcHit = 0; F.push = 4.8; }
export function body(F, t) {
  const b = F.st?.race; if (!b) return; const live = F.rcA === b.a && F.rcGo && (b.step === 'ready' || b.step === 'play'), L = b.kind === 'list'; if (F.rcPos === undefined || b.pos[F.me] > F.rcPos || t - F.rcT > 1500 || !(F.rcT > 0)) F.rcPos = b.pos[F.me];
  for (const e of F.out) {
    if (e.k === 'leave') F.rcArm = !!live && t >= F.rcGo; else if (e.k === 'up') F.push = 4.4;
    else if (e.k === 'fell' || e.k === 'crash') { if (F.rcHit && t - F.rcHit < HOLD * 1000) { F.rcHit = 0; if (L) F.rcPos--; F.rcT = t; } }
    else if (e.k === 'trick') { if (!F.rcArm || F.demo) continue; e.rc = b.a; const k = L ? b.l[F.me][F.rcPos] : b.k[F.me]; if (k && !(F.rcHit && !L) && !e.up && !judge(k, e)) { F.rcHit = t; F.rcT = t; if (L) F.rcPos++; } }
  }
  if (live && (F.rcN = (F.rcN || 0) + 1) % 15 === 0) F.out.push({ k: 'rct', at: (t - 60) / 1000, rc: b.a });
}
export const leave = (F) => !!F.st?.race;

// ------------------------------------------------------------ bots for tests, and "show me"
export const LV = { first: 0, beginner: 0, average: 1, master: 2 };
export function wish(H) { const v = H.se.s.race, F = H.se.floor, l = LV[H.level] ?? 1; H.fmax = [1.25, 1.5, 1.6][l]; if (H.idle || !['ready', 'play'].includes(v.step) || F.rcA !== v.a || H.se.now() < F.rcGo + [900, 600, 400][l]) return ''; const k = v.kind === 'list' ? v.l[H.se.me][F.rcPos] : !F.rcHit && v.k[H.se.me]; return k ? 'rc ' + k : ''; }
export function rival(H, u, was) { const i = H.se.floor.g.info; if (H.idle) { u.push = u.tuck = u.pike = u.straight = false; u.lean = 0; u.twist = was; return; } if (!on(H.se.s)) return; turnTo(H.p, EXTRA[H.want], i); extra(H.p, i, u); if (i.phase === 'bed' && i.next >= Math.max(H.fmax, (H.p.move?.fly || 0) + .05) && H.p.stage !== 'load') u.push = false; if (i.phase !== 'bed') H.stood = 0; else if ((H.stood = (H.stood || 0) + 1) > 150) { H.stood = 0; H.se.floor.push = 4.4; } }
// V: the computer does the trick with my body once; it does not count
export function show(F, k) { const m = T[k]?.m; if (!m || !F.g) return; F.show('Tuck jump'); const p = F.pilot, st = p.step.bind(p); p.want(F.g.info.face < 0 && m.dir ? { name: k, ...m, dir: -m.dir } : { name: k, ...m }); p.step = () => { turnTo(p, m, p.g.info); st(); extra(p, p.g.info, p.g.input); }; }
