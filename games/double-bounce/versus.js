// DOUBLE BOUNCE: the two versus modes, SHOW-OFF and LAST MAN BOUNCING. Pure: no DOM, no three.js; runs in node.
// The host alone changes s.vs (score, lives, clock). What happened to a body is decided on that body's own PC, at once,
// and told to the host as an event: a late picture never costs anybody a life.
//
// ============================================================ HOW TO PLUG IT IN
// The exact lines are the list PLUG below, for rules.js, online.js and main.js: in each file, find the first text (it is
// there once) and put the second in its place. main.js needs, in this order: the imports, VSFX in its sound list, one
// VersusView whose handlers join ON, the keys 1 2 3 and Enter, a panel, a card, two menu buttons and frame() in every picture.
// `node versus-check.mjs` does this in memory for rules.js and online.js and plays both modes through the real Session (a
// file that imports versus.js already is taken as it is), and tells which text of main.js it cannot find any more.
//
// WHAT EACH SIDE SENDS (all through Session's 'ev', added to touch, trick, fell and crash):
//   theft { q, v }              the one who was robbed decides, when he leaves the bed: q 0..1 how much, v his speed
//   bump                        an animal ran into me: no life, but nearer to the red end
//   out { why, him, rd, n, at } I lost a life: 'fall' | 'edge' | 'low' | 'still' | 'thing'; him: my brother's doing
// Buttons: { a: 'show' | 'last' }, { a: 'ready' } = NEXT (again: taken back), { a: 'bet', k: 0..2 }, { a: 'vsagain' } (both), { a: 'menu' }
// The help panel (H) can show the picture cards too: VS.pages('show' | 'last') gives [{ svg, text }]
// Pictures and sounds (out): go { from, rd }, vsmode, vsok, vscards, vsyawn, vsbet, vsturn, vssolo, vsres, vsend | vsround, vstheft, vsbump, vsout, vswon
import { doubleBounce } from './physics.js';
export const PLUG = {
  'rules.js': [
    ["export const clamp = (x, a, b)", "import * as V from './versus.js';\nexport const clamp = (x, a, b)"],
    ["export function revive(s) {", "export function revive(s) { V.back(null, s);"],
    ["export function stage(s) {", "export function stage(s) { if (V.on(s)) return V.stage(s);"],
    ["export function act(s, who, a, out) {", "export function act(s, who, a, out) { if (V.act(s, who, a, out)) return;"],
    ["s.pt += dt; s.st.time += dt;", "s.pt += dt; s.st.time += dt; if (V.step(s, dt, out)) return;"],
    ["  const st = s.st;\n", "  const st = s.st; V.feel(s, who, e, out);\n"],
  ],
  'online.js': [
    ["import * as R from './rules.js';", "import * as R from './rules.js'; import * as V from './versus.js';"],
    ["back() { this.clock.reset();", "back() { V.back(this.floor, this.host ? this.s : null); this.clock.reset();"],
    ["if (k === 'go') this.floor.again();", "if (k === 'go') { this.floor.again(); V.go(this.floor, d, t); }"],
    ["if (h) h.late = this.track.late; F.step(t, h);", "if (h) h.late = this.track.late; F.step(t, h); V.body(F, t);"],
    ["if (e.k === 'touch') { this.floor.heard(at, e.v);", "V.heard(this.floor, e); if (e.k === 'touch') { this.floor.heard(at, e.v);"],
    ["if (s.cc) s.cc.t -= dt;", "if (s.cc) s.cc.t -= dt; V.run(s, dt);"],
    ["if (!me) return;\n    if (this.shared", "if (!me) return; if (V.leave(this, e, me)) return;\n    if (this.shared"],
    // bots at the keys, for tests only
    ["p.step(); if (brake", "p.step(); V.rival(this, u, was); if (brake"],
    ["if (!s) return ''; if (s.ph === 'lesson')", "if (!s) return ''; if (V.on(s)) return V.wish(this); if (s.ph === 'lesson')"],
  ],
  // V is a vector over there, so this module is called VR
  'main.js': [
    ["import * as R from './rules.js';", "import * as R from './rules.js'; import * as VR from './versus.js'; import { VersusView, VSFX } from './versus-view.js';"],
    ["import { Stage, ticker } from", "import { Stage, ticker, loadModel } from"],
    ["const VOX = ", "SFX.push(...VSFX);\nconst VOX = "],
    ["function praise(i, t) {", "const VS = new VersusView({ THREE, st, sound, me, team: TEAM, names: R.NAMES, floor: F, session: se, shout, say, arena, loadModel, views: () => views, cam: () => cam, hz: () => hz, confetti: () => confetti() }); Object.assign(ON, VS.on);\nfunction praise(i, t) {"],
    ["else if (e.code === 'Enter') {", "else if (VR.on(se.s) && VS.key(e.code)) click(); else if (e.code === 'Enter') {"],
    ["else if (s.ph === 'menu') { w = 'wide';", "else if (VR.on(s)) h = VS.screen(s);\n  else if (s.ph === 'menu') { w = 'wide';"],
    ['<button class="go" data-a="free">', '${VS.buttons()}<button class="go" data-a="free">'],
    ["else if (s.ph === 'copy') { t = 'Copycat';", "else if (VR.on(s)) [t, g, p, pc] = VS.card(s);\n  else if (s.ph === 'copy') { t = 'Copycat';"],
    ["balloons(rd, t);", "balloons(rd, t); VS.frame(rd, s);"],
  ],
};

const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), G = 9.81, half = (x) => Math.round(x * 2) / 2;
export const hash = (a, b = 0) => { let t = (a * 7919 + b * 104729 + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const on = (s) => !!s && s.ph === 'vs' && !!s.vs;
export const KINDS = { show: { name: 'Show-off', line: 'Do tricks. Three judges give points' }, last: { name: 'Last Man Bouncing', line: 'One trampoline. Throw your brother off' } };

// ------------------------------------------------------------ SHOW-OFF: judges and tricks. Plain jumps never count. Clocks only on Nasty; elsewhere
// NEXT from both ends a step early, and nothing else hurries anybody
export const JUDGES = [
  { name: 'Granny', likes: 'neat landings', hi: ['Lovely posture!', 'Like my Harold!', 'So tidy!'], lo: ['Stand up straight!', 'I knit better.', 'Sit down, dear.'] },
  { name: 'Dad', likes: 'hard tricks', hi: ['That is maths!', 'Textbook!', 'I could do that. Once.'], lo: ['Is that all?', 'Seen it.', 'My back does that.'] },
  { name: 'Kevin, 8', likes: 'height', hi: ['TO THE MOON!', 'AGAIN! AGAIN!', 'I saw his socks!'], lo: ['Boring!', 'I need a wee.', 'Higher!'] },
];
export const FALLQ = ['Ouch. Again, please!', 'Call his mum.', 'Ten for the noise.', 'Is he meant to do that?'];
export const REP = [1, .55, .3, .15, .05];
export const SHOW = { n: 10, quiet: 12, yawn: 2.2, cap: 120, wait: 40, bet: 14, solo: 40, read: 3, pend: .5, min: .5, mult: 2, kevin: 10 };
// what can be announced, easy to mad. move: its name for pilot.js
export const LADDER = [
  { name: 'Half twist', q: 0, h: 1, d: .1, move: 'Half twist jump', keys: 'UP once' }, { name: 'Full twist', q: 0, h: 2, d: .2, move: 'Full twist jump', keys: 'UP twice' },
  { name: 'Back somersault', q: 4, h: 0, back: true, d: .5, move: 'Back somersault (tuck)', keys: 'LEFT, hold S, let go' }, { name: 'Front somersault', q: 4, h: 0, back: false, d: .5, move: 'Front somersault (tuck)', keys: 'RIGHT, hold S, let go' },
  { name: 'Barani', q: 4, h: 1, back: false, d: .6, move: 'Barani (straight)', keys: 'RIGHT, hold F, UP once' }, { name: 'Back full', q: 4, h: 2, back: true, d: .7, move: 'Back full (straight)', keys: 'LEFT, hold F, UP twice' }, { name: 'Rudy', q: 4, h: 3, back: false, d: .8, move: 'Rudy (straight)', keys: 'RIGHT, hold F, UP three times' },
  { name: 'Double back', q: 8, h: 0, back: true, d: 1, move: 'Double back (tuck)', keys: 'LEFT, hold S for two turns' }, { name: 'Double front', q: 8, h: 0, back: false, d: 1, move: 'Double front (tuck)', keys: 'RIGHT, hold S for two turns' },
  { name: 'Half-out', q: 8, h: 1, back: false, d: 1.1, move: 'Half-out (tuck)', keys: 'RIGHT, hold S, UP once late' }, { name: 'Full-out', q: 8, h: 2, back: true, d: 1.2, move: 'Full-out (tuck)', keys: 'LEFT, hold S, UP twice late' }, { name: 'Triple back', q: 12, h: 0, back: true, d: 1.6, move: 'Triple back (tuck)', keys: 'LEFT, hold S for three turns' },
];
export const isTrick = (e) => !!e.real;                                      // tricks.js decides: getting up and failed tricks never count
export const done = (w, e) => !e.fell && Math.abs(e.quarters) === w.q && Math.abs(e.halves) === w.h && (w.back === undefined || e.back === w.back) && e.to === 'feet';
export const keyOf = (e) => `${Math.abs(e.quarters)}/${Math.abs(e.halves)}/${e.quarters ? (e.back ? 'b' : 'f') : ''}/${e.from}/${e.to}/${e.shape === 'straight' ? 'loose' : e.shape}`;
// three cards 0..10. The sum of the cards IS the score: k makes them smaller for a trick they have seen before
export function cards(e, k = 1) {
  if (e.fell) return [0, 0, 0]; const h = 10 * clamp((e.flight - .6) / 1.3, 0, 1), x = clamp(e.exec, 0, 10), d = 10 * (1 - Math.exp(-(e.diff || (isTrick(e) ? .08 : 0)) / .75)), tidy = isTrick(e) ? 1 : .45;
  return [half(k * x * tidy * (.75 + .025 * d)), half(k * (.8 * d + .02 * d * x)), half(k * (.6 * h + .4 * d))];
}
// three offers: something he can do, his best so far, and something mad
export function offers(p) { const b = Math.max(.2, p.best), last = LADDER.length - 1, top = (d) => { let i = 0; LADDER.forEach((l, j) => { if (l.d <= d + .01) i = j; }); return i; }; const a = Math.min(top(b * .65), last - 2), m = clamp(top(b), a + 1, last - 1); let c = LADDER.findIndex((l) => l.d >= b + .25); if (c < 0) c = last; return [a, m, clamp(c, m + 1, last)]; }

// ------------------------------------------------------------ LAST MAN BOUNCING: five rounds, each nastier
// THE BROTHER: who lands just after you takes your bounce AND throws you towards your red end; twice and you are over it. Robbing him back
// pulls you in again, clean bounces help a little, R puts you in the middle (small bounces for a while).
// zone: |x| on the bed that is still safe; push: how far (m) a full robbery throws; boost: the bed throws harder; theft: part of the energy that
// changes hands; first, every: s to the first visitor and between them (none before round three, unless a round gets long)
const DOG = { name: 'THE DOG', model: 'dog', sfx: 'dog_yip', top: .36, len: .5, v: 2.5 };
export const ROUNDS = [
  { name: 'Steal his bounce', zone: 1.72, push: .56, boost: 1.02, theft: .7, who: DOG },
  { name: 'Bigger red ends', zone: 1.64, push: .58, boost: 1.03, theft: .73, who: DOG },
  { name: 'Jump over the dog', zone: 1.6, push: .6, boost: 1.04, theft: .76, first: 12, every: 22, who: DOG },
  { name: 'Jump over the goose', zone: 1.55, push: .62, boost: 1.05, theft: .8, first: 11, every: 20, who: { name: 'THE GOOSE', model: 'goose', sfx: 'honk', top: .46, len: .45, v: 2.8 } },
  { name: 'Jump over the cow', zone: 1.5, push: .64, boost: 1.06, theft: .84, first: 10, every: 18, who: { name: 'THE COW', model: 'cow', sfx: 'moo', top: .62, len: .7, v: 3 } },
];
export const LAST = { lives: 3, wins: 3, late: 40, end: 58, gap: 2.4, photo: .45, hands: 4.5, low: .5, still: 4, grace: 5, calm: 3, mute: 10, start: 4.4, up: 3.8, spot: .95, near: .7, home: .06 };
// both PCs work the visitors out from seed and round: the crossings of the middle of the bed, in s after GO
const memo = {}; export function visits(seed, rd) {
  const k = seed + '/' + rd; if (memo[k]) return memo[k]; const R = ROUNDS[rd - 1], l = []; let t = R.first || LAST.late, n = 0; while (t < LAST.end + 4) { const r = hash(seed + rd, n++); l.push({ c: t, dir: hash(seed + rd, 500 + n) < .5 ? -1 : 1 }); const d = (t >= LAST.late ? 9 : R.every) * (.85 + .3 * r); t = t < LAST.late && t + d > LAST.late ? Math.max(LAST.late, t + 3) : t + d; } return (memo[k] = l);
}
export const whereIs = (v, rd, t) => v.dir * ROUNDS[rd - 1].who.v * (t - v.c);
export const zoneAt = (rd, t) => ROUNDS[rd - 1].zone - clamp((t - LAST.late) * .015, 0, .25);
// dt: the thief's touch after the other's, in truth;  d: how late the thief sees him. The physics' own table says what a robbed bounce
// is worth ('steal' is its strong version); right in truth or right on the thief's screen is right. 0..1, 1: all there is to take
export function theft(dt, d = 0) { if (dt <= 0) return 0; const f = Math.min(doubleBounce(dt, true), doubleBounce(Math.max(0, dt - clamp(d, 0, .12)), true)); return clamp((1 - f) / .7, 0, 1); }

// ------------------------------------------------------------ the host: start, buttons, clock
const man = () => ({ n: 0, pts: 0, list: [], used: {}, best: 0, ex: 0, fly: 0, falls: 0, pend: null, quiet: -3, fallT: 9, done: false, bet: null, res: null });
export function start(s, kind, out, again) {
  const was = on(s) && s.vs.kind, v = { kind, step: 'intro', t: 0, pt: 0, seed: Math.floor(Math.random() * 1e6), ok: [0, 0], skip: false, clock: s.mode === 'nasty' }; if (was !== kind) s.sid++;
  if (kind === 'show') Object.assign(v, { P: [man(), man()], first: -1, turn: -1, offer: null, won: -1 }); else Object.assign(v, { rd: 0, w: [0, 0], tot: { th: [0, 0], out: [0, 0], him: [0, 0], why: {}, by: [{}, {}] }, won: -1 }, round());
  s.vs = v; s.ph = 'vs'; s.pt = 0; s.cc = null; s.run = null; s.res = null; out.push(['vsmode', { kind }]); if (again) begin(s, out);
}
const round = () => ({ lives: [LAST.lives, LAST.lives], lost: [0, 0], air: [0, 0], th: [0, 0], seen: [0, 0], photo: 0, last: null });
const to = (v, step) => { v.step = step; v.pt = 0; v.ok = [0, 0]; v.skip = false; };
export function stage(s) {
  const v = s.vs, last = v.kind === 'last'; return { id: s.sid, place: last ? 0 : 4, g: G, beds: last ? [0] : [-2.8, 2.8], fly: -1, kind: 'vs', nudge: 0, high: null, bell: false, pi: 0, pk: 0, vs: v.kind, live: v.step === 'play', rd: v.rd || 0, seed: v.seed, dead: last ? v.lives.map((l) => l <= 0) : [false, false] };
}
export function act(s, who, a, out) {
  const k = a.a, v = s.vs; if ((k === 'show' || k === 'last') && (s.ph === 'menu' || on(s) && v.step === 'end')) { start(s, k, out); return true; } if (!on(s)) return false;
  if (k === 'menu') { s.sid++; s.vs = null; s.ph = 'vsoff'; return false; }
  // NEXT: both must want it, and a first press can be taken back. In the middle of Show-off it means: we are done here
  if (k === 'vsagain' && v.step === 'end' && v.pt > .5 || k === 'ready' && (v.step === 'intro' || v.kind === 'show' && (v.step === 'play' || v.step === 'solo'))) {
    v.ok[who] = v.ok[who] ? 0 : 1; out.push(['vsok', { who, on: v.ok[who] }]); if (v.ok[0] && v.ok[1]) { if (v.step === 'intro') begin(s, out); else if (v.step === 'end') start(s, v.kind, out, true); else v.skip = true; }
  }
  else if (k === 'bet' && v.step === 'bet' && v.turn === who && v.offer?.[who]?.[a.k] !== undefined) bet(v, who, a.k, out);
  return true;
}
// what the number keys, Enter and T mean now; null: nothing
export function key(s, me, code) {
  if (!on(s)) return null; const v = s.vs, n = /^(Digit|Numpad)([123])$/.exec(code); if (n && v.step === 'bet' && v.turn === me) return { a: 'bet', k: n[2] - 1 }; if (code === 'Enter') return v.step === 'intro' ? { a: 'ready' } : v.step === 'end' ? { a: 'vsagain' } : v.kind === 'show' && (v.step === 'play' || v.step === 'solo') ? { a: 'ready' } : null; return null;
}
function begin(s, out) { const v = s.vs; if (v.kind === 'last') { v.rd++; Object.assign(v, round()); out.push(['vsround', { rd: v.rd }]); } to(v, 'play'); v.t = -.5; out.push(['go', { from: 0, rd: v.rd || 0 }]); }
// somebody came back, or a saved run was opened: scores stay, whatever was in the air is forgotten, both start from their feet
export function back(F, s) {
  if (F) F.vs = null; if (!on(s)) return; const v = s.vs; v.re = true;
  if (v.kind === 'show') for (const p of v.P) { if (p.pend) { p.pend = null; } p.quiet = -4; p.fallT = 9; } else { v.seen = [v.t, v.t]; }
}
// both PCs keep the clocks going; the host's word comes every second
export function run(s, dt) { if (!on(s)) return; s.vs.t += dt; s.vs.pt += dt; }
export function step(s, dt, out) {
  if (!on(s)) return false; const v = s.vs; v.t += dt; v.pt += dt;
  if (v.re) { v.re = false; if (['play', 'solo', 'bet'].includes(v.step)) out.push(['go', { from: v.t + .5, rd: v.rd || 0, again: 1 }]); if (v.step === 'solo') v.pt = Math.min(v.pt, 4); }
  if (v.step === 'intro') return true; if (v.kind === 'show') showStep(s, dt, out); else lastStep(s, dt, out); return true;
}

// ------------------------------------------------------------ SHOW-OFF
const lead = (v) => { const [a, b] = v.P; return a.pts !== b.pts ? (a.pts > b.pts ? 0 : 1) : hash(v.seed, 7) < .5 ? 0 : 1; };
function showStep(s, dt, out) {
  const v = s.vs, P = v.P;
  P.forEach((p, i) => { p.fallT += dt; p.quiet += dt; if (p.pend && (p.pend.left -= dt) <= 0) settle(v, i, out); });
  if (v.step === 'play') {
    P.forEach((p, i) => {
      if (p.done) return; const late = v.clock && (v.t > SHOW.cap || P[1 - i].done && (p.over = (p.over || 0) + dt) > SHOW.wait);
      if (v.clock && !p.pend && (p.quiet > SHOW.quiet || late && p.quiet > 0)) { p.quiet = late ? -.35 : SHOW.quiet - SHOW.yawn; book(p, null); out.push(['vsyawn', { who: i, n: p.n }]); }
      if (p.n >= SHOW.n - 1 && !p.pend) { p.done = true; if (!P[1 - i].done) out.push(['vsdone', { who: i }]); }
    });
    if (P[0].done && P[1].done || v.skip && !P[0].pend && !P[1].pend) { v.first = v.turn = lead(v); v.offer = P.map(offers); to(v, 'bet'); out.push(['vsturn', { who: v.turn, first: 1 }]); }
  } else if (v.step === 'bet') { if (v.clock && v.pt > SHOW.bet) bet(v, v.turn, 0, out); }
  else if (v.step === 'solo') {
    P.forEach((p, i) => { if (p.res === null && !p.pend && (v.skip || v.clock && v.pt > SHOW.solo)) result(v, i, null, 'time', out); });
    if (P[0].res && P[1].res) { to(v, 'verdict'); }
  } else if (v.step === 'verdict' && v.pt > SHOW.read) finish(s, out);
}
function bet(v, who, k, out) { v.P[who].bet = v.offer[who][k]; out.push(['vsbet', { who, k, name: LADDER[v.P[who].bet].name }]); if (v.turn === v.first) { v.turn = 1 - v.first; v.pt = 0; out.push(['vsturn', { who: v.turn }]); } else { v.turn = -1; to(v, 'solo'); v.P.forEach((p) => { p.pend = null; p.quiet = Math.min(p.quiet, 0); }); out.push(['vssolo', {}]); } }
function book(p, e, c = [0, 0, 0], r = 0) { p.n++; const t = c[0] + c[1] + c[2]; p.pts += t; p.list.push({ name: e ? e.name : '', t, fell: !e || !!e.fell, r }); return t; }
// a landing waits half a second for its cards: who topples over after it gets nothing
function settle(v, i, out) {
  const p = v.P[i], e = p.pend.e; p.pend = null; const q = Math.floor(hash(v.seed + p.n, i) * 12);
  if (v.step === 'solo') return result(v, i, e, e.fell ? 'fell' : done(LADDER[p.bet], e) ? '' : 'other', out); if (v.step !== 'play') return;
  const k = keyOf(e), r = p.used[k] || 0, c = cards(e, again(r)); if (!e.fell) { p.used[k] = r + 1; p.ex += e.exec; p.fly = Math.max(p.fly, e.flight); if (e.to === 'feet') p.best = Math.max(p.best, e.diff); } const t = book(p, e, c, r); out.push(['vscards', { who: i, name: e.name, c, t, n: p.n, r, fell: !!e.fell, q }]);
}
const again = (r) => REP[Math.min(r, REP.length - 1)];
// the last bounce: double or nothing. Kevin is always for the one who is behind: ten more on his card, if it lands
function result(v, i, e, why, out) { const p = v.P[i], c = e && !why ? cards(e).map((x, j) => x * SHOW.mult + (j === 2 && i !== v.first ? SHOW.kevin : 0)) : [0, 0, 0], t = c[0] + c[1] + c[2]; p.n++; p.pts += t; p.res = { t, why, name: e ? e.name : '', x: e && !why ? e.exec : 0 }; if (e && !why) p.ex += e.exec; out.push(['vsres', { who: i, c, t, why, name: LADDER[p.bet].name, did: e ? e.name : '', q: Math.floor(hash(v.seed + 99, i) * 12) }]); }
// never a draw: points, then neatness, then the longest flight, then Kevin's coin
function finish(s, out) {
  const v = s.vs, [a, b] = v.P; let why = 'points'; const by = [['points', a.pts - b.pts], ['neatness', a.ex - b.ex], ['height', a.fly - b.fly], ['Kevin tossed a coin', hash(v.seed, 3) - .5 || 1]]; for (const [w, d] of by) if (d) { v.won = d > 0 ? 0 : 1; why = w; break; }
  v.why = why; tally(s, 'show', v.won); to(v, 'end'); out.push(['vsend', { won: v.won, why }]);
}
const tally = (s, k, w) => { s.vsw ??= { show: [0, 0], last: [0, 0] }; s.vsw[k][w]++; };
function showFeel(v, who, e) {
  const p = v.P[who]; if (e.k === 'touch') { if (e.flight > .6 && !e.bad) p.quiet = Math.min(p.quiet, 0); return; }
  if (v.step !== 'play' && v.step !== 'solo' || v.step === 'play' && p.done || v.step === 'solo' && p.res) return;
  if (e.k === 'fell' || e.k === 'crash') { if (p.fallT < 1.6) return; p.fallT = 0; p.falls++; p.quiet = Math.min(p.quiet, -2); if (p.pend) { p.pend.e.fell = true; p.pend.left = 0; } else if (v.step === 'play' ? p.n > 0 : v.pt > 1) p.pend = { e: { name: 'Free fall', fell: true }, left: 0 }; return; }
  if (e.k !== 'trick' || e.flight < SHOW.min && !e.fell || p.pend) return; const t = isTrick(e);
  if (v.step === 'solo') { if (!t && !e.fell || e.flight > v.pt + (done(LADDER[p.bet], e) ? .5 : 0)) return; }          // plain bounces are his run-up; what left the bed before NOW does not count
  else if (!t && !e.fell) return;
  if (e.fell) { p.fallT = 0; p.falls++; } p.quiet = Math.min(p.quiet, 0);
  p.pend = { left: e.fell ? 0 : SHOW.pend, e: { name: e.name, quarters: e.quarters, halves: e.halves, back: e.back, shape: e.shape, from: e.from, to: e.to, diff: e.diff, exec: e.exec, flight: e.flight, fell: !!e.fell } };
}

// ------------------------------------------------------------ LAST MAN BOUNCING
function lastStep(s, dt, out) {
  const v = s.vs;
  if (v.step === 'play') {
    for (const i of [0, 1]) if (v.lives[i] > 0 && v.t - Math.max(v.seen[i], 0) > LAST.mute) { v.seen[i] = v.t; lose(v, i, 'still', v.t, out); }       // his PC says nothing at all
    if (v.lives[0] <= 0 || v.lives[1] <= 0) { v.photo += dt; if (v.photo >= LAST.photo) decide(s, out); } else if (v.t > LAST.end) decide(s, out);
  } else if (v.step === 'gap' && v.pt > LAST.gap) { if (Math.max(...v.w) >= LAST.wins) { v.won = v.w[0] > v.w[1] ? 0 : 1; tally(s, 'last', v.won); to(v, 'end'); out.push(['vsend', { won: v.won, why: '' }]); } else begin(s, out); }
}
function lose(v, i, why, at, out, him = 0) { if (v.lives[i] <= 0) return; v.lives[i]--; v.lost[i] = at; v.tot.out[i]++; v.tot.why[why] = (v.tot.why[why] || 0) + 1; v.tot.by[i][why] = (v.tot.by[i][why] || 0) + 1; if (him) v.tot.him[i]++; out.push(['vsout', { who: i, why, him, left: v.lives[i] }]); }
// more lives; both gone: who held out longer; time up and even: more thefts, more air, the dog decides
function decide(s, out) {
  const v = s.vs, by = [['lives', v.lives[0] - v.lives[1]], ['a whisker', v.lives[0] <= 0 ? v.lost[0] - v.lost[1] : 0], ['thefts', v.th[0] - v.th[1]], ['air time', Math.abs(v.air[0] - v.air[1]) > .05 ? v.air[0] - v.air[1] : 0], ['the dog chose', hash(v.seed, v.rd) - .5 || 1]]; const [why, d] = by.find((x) => x[1]), won = d > 0 ? 0 : 1;
  v.w[won]++; v.last = { won, why }; to(v, 'gap'); out.push(['vswon', { won, why, w: [...v.w], over: v.w[won] >= LAST.wins }]);
}
function lastFeel(v, who, e, out) {
  if (v.step !== 'play') return; if (e.k === 'touch') { v.seen[who] = v.t; if (v.t > 0) v.air[who] += Math.min(e.flight || 0, 2.5); }
  else if (e.k === 'theft') { v.th[1 - who]++; v.tot.th[1 - who]++; out.push(['vstheft', { who: 1 - who, from: who, q: e.q }]); }
  else if (e.k === 'bump') out.push(['vsbump', { who }]);
  else if (e.k === 'out' && e.rd === v.rd) { v.seen[who] = v.t; lose(v, who, e.why, e.at || 0, out, e.him); }
}
export function feel(s, who, e, out) { if (!on(s)) return; if (s.vs.kind === 'show') showFeel(s.vs, who, e, out); else lastFeel(s.vs, who, e, out); }

// ------------------------------------------------------------ on each PC: my own body (F = Floor of online.js)
// GO, on both PCs at the same moment: the visitors run by this clock. The bed throws both up, nobody has to start from nothing
export function go(F, d, now) { const st = F.st; if (!st?.vs) return; F.vs = { t0: now - (d.from || 0) * 1000, rd: d.rd, calm: -9, low: (d.from || 0) + LAST.grace, good: (d.from || 0) + 1, rob: -99, hit: -99, hand: d.from || 0, tw: F.g.input.twist, n: 0, loot: 0, lootT: 0, v: 0, vT: -9 }; if (st.vs === 'last') { place(F, LAST.spot); F.g.stand(undefined, undefined, F.up); } F.push = LAST.start; }
// my place on the bed, metres from the middle, on my own half: the bed carries me there bounce by bounce
const place = (F, m) => { F.g.spot = (F.me ? 1 : -1) * m; }, mine = (F) => Math.abs(F.g.spot);
export const pushed = (F) => (F.vs && F.st?.vs === 'last' ? clamp((mine(F) - LAST.spot) / (zoneAt(F.st.rd || 1, 0) - LAST.spot), 0, 1) : 0);
export const clock = (F, now) => (F.vs ? (now - F.vs.t0) / 1000 : -1);
export function body(F, now) {
  const st = F.st, L = F.vs, g = F.g; if (L && st?.vs && F.out.some((e) => e.k === 'up') && !L.reset) F.push = LAST.up;                     // after a fall the bed helps him back up
  if (!L || st?.vs !== 'last' || !st.live || L.rd !== st.rd || st.dead[F.me]) return; const t = clock(F, now), rd = st.rd, u = g.input; let why = '', asleep = false; if (u.reset && g.info.phase !== 'down') { place(F, LAST.spot); L.reset = true; L.low = Math.max(L.low, t + 3); L.good = Math.max(L.good, t + 1); } else if (g.info.phase === 'air' && !u.reset && L.reset) L.reset = false; if (u.push || u.tuck || u.pike || u.straight || u.lean || u.twist !== L.tw) { L.hand = t; L.tw = u.twist; }
  for (const e of F.out) {
    if (e.k === 'crash') why ||= 'fall';
    else if (e.k === 'touch' && !e.bad) { if (e.flight >= LAST.low) { L.good = t; if (t - L.rob > 2) place(F, mine(F) + (LAST.spot - mine(F)) * LAST.home); } else if (t > L.low && t > L.calm) why ||= 'low'; if (Math.abs(g.c[0]) > zoneAt(rd, t) && t > L.calm) why ||= 'edge'; }
  }
  if (!why && g.info.phase !== 'down' && t > L.calm) {
    if (t - L.hand > LAST.hands) { why = 'still'; asleep = true; } else if (t - L.good > LAST.still) why = 'still';             // no key at all: the bed does not carry sleepers
    else { const w = ROUNDS[rd - 1].who; let y = 9, near = 0; for (const v of visits(st.seed, rd)) if (Math.abs(t - v.c) < 1.4 && Math.abs(whereIs(v, rd, t) - g.c[0]) < w.len * .28 + .07) { if (y === 9) for (const q of g.seg) y = Math.min(y, q.p[1]); if (y - 1.15 < w.top * .8) near = 1; } L.near = near ? (L.near || 0) + 1 : 0; if (L.near > 4 && t > L.hit + 2) why = 'thing'; }                       // a brush of a twentieth of a second is forgiven
  }
  if (!why || why === 'fall' && t < L.calm) return;
  // a visitor only throws you towards your red end; it takes a life when you were near that end already
  if (why === 'thing' && pushed(F) < .4) { L.hit = t; L.near = 0; place(F, mine(F) + .3); g.P[1] = Math.max(g.P[1], 4.4 * g.mass); g.P[0] = clamp((g.spot - g.c[0]) / .8, -1.4, 1.4) * g.mass; F.out.push({ k: 'bump', at: now / 1000 }); return; }
  if (why === 'edge' && L.hit > L.rob && t - L.hit < 5) why = 'thing';
  if (asleep) { L.hand = t - 1.2; L.calm = t + 1; } else L.calm = t + LAST.calm; L.low = t + LAST.calm + 2.5; L.good = t + 2; const ago = t - L.rob, him = why === 'edge' && (ago < 6 || pushed(F) > .15) || why === 'low' && ago < 4 || why === 'fall' && ago < 2.5 ? 1 : 0; place(F, LAST.spot); L.rob = -99; F.out.push({ k: 'out', why, him, rd, n: ++L.n, at: now / 1000 });
  // and what it does to him
  const m = g.mass, dir = g.c[0] > 0 ? 1 : -1; if (why === 'low' || why === 'still') F.push = 5.2 - (g.info.vy || 0);                              // the bed burps him up again
  else if (why === 'thing') { g.crash('thing', 3); g.P[1] = 4.2 * m; g.P[2] += .5 * m; g.H[2] += (hash(st.seed, L.n) < .5 ? -1 : 1) * 38; } else if (why === 'edge') { g.crash('edge', 3); g.P[1] = 3 * m; g.P[0] = dir * 2 * m; g.H[2] -= dir * 26; }
}
// I leave the bed: was I robbed? do I carry his bounce away? True: this was our business
export function leave(F, e, me) {
  const st = F.st; if (!st?.vs) return false; if (st.vs !== 'last' || !st.live || !F.vs) return true; const L = F.vs, R = ROUNDS[st.rd - 1], now = F.now / 1000; let v = e.v; if (e.pushed && v < 9) v = Math.min(9, v * R.boost);
  const o = F.near(me.at); if (o && clock(F, F.now) > 1.5) { const dt = o.at - me.at, q = dt > 0 ? theft(dt, F.hisLate || 0) : 0; if (q > .25 && e.v > 2) { F.out.push({ k: 'theft', q: Math.round(q * 100) / 100, v: Math.round(v * 100) / 100, f: R.theft }); v *= Math.sqrt(1 - R.theft * q); if (e.v > 3) { L.rob = clock(F, F.now); place(F, mine(F) + R.push * q); const g = F.g, T = Math.max(.35, 2 * v / G); g.P[0] = clamp((g.spot - g.c[0]) / T, -1.6, 1.6) * g.mass; } } }
  if (L.loot && now - L.lootT < .6) v = Math.max(v, Math.min(9.6, Math.sqrt(v * v + L.loot))); L.loot = 0; L.v = v; L.vT = now;
  // both get back to their place equally fast (thrown forwards he came back slower than thrown backwards)
  if (L.rob < clock(F, F.now) - .01) { const g = F.g, x = g.P[0] / g.mass; g.P[0] = (x + clamp((g.spot - g.c[0]) / Math.max(.35, 2 * v / G) - x, -.6, .6)) * g.mass; }
  F.push = v - e.v; return true;
}
// his PC tells me that I robbed him: on the bed I take it along, in the air it lifts me now
export function heard(F, e) {
  if (e.k !== 'theft' || !F.vs) return; if (e.v > 3) place(F, Math.max(LAST.near, mine(F) - .6 * ROUNDS[(F.st.rd || 1) - 1].push * e.q)); const E = .6 * e.f * e.q * e.v * e.v, L = F.vs, now = F.now / 1000; if (F.g.info.phase === 'air' && now - L.vT < .5) F.push += Math.max(0, Math.min(9.6, Math.sqrt(L.v * L.v + E)) - L.v); else { L.loot = E; L.lootT = now; }
}

// ------------------------------------------------------------ bots for tests (H = Hands of online.js). good 0..1: how well he plans
const GOOD = { beginner: .15, average: .55, master: .9, perfect: 1 };
const LIKE = { beginner: 4, average: 9, master: 11 };
export function wish(H) {
  const s = H.se.s, v = s.vs, me = H.se.me, F = H.se.floor; if (H.idle || v.kind !== 'show' || v.step === 'verdict' || v.step === 'end') return ''; H.fmax = H.level === 'beginner' ? 1.2 : 1.75; if (v.step === 'bet') return '';
  const fly = F.g.info.next, p = v.P[me], can = LADDER.slice(0, LIKE[H.level] || 11); if (v.step === 'solo') return p.res || p.pend ? '' : LADDER[p.bet].move; if (v.step !== 'play' || p.done) return '';
  if (H.p.stage === 'go' || H.p.stage === 'load') return H.want; if (H.plan0 !== p.n) { H.plan0 = p.n; H.pickM = null; } if (H.pickM) return H.pickM;
  if (p.n === 0 && fly < (H.level === 'beginner' ? .95 : 1.35)) return ''; const fits = can.filter((l) => !p.list.some((x) => x.name.startsWith(l.name)) && l.d <= (fly > 1.5 ? 2 : fly > 1.35 ? 1 : .6)), l = fits[Math.floor((.4 + .6 * H.r()) * fits.length)] || can[Math.floor(H.r() * can.length)]; return (H.pickM = l.move);
}
// at each touch he chooses how to leave: full, soft or braked; the one whose next landing robs the other and misses the visitors
export function rival(H, u, twist0) {
  const F = H.se.floor, s = H.se.s, i = F.g.info; if (H.idle) { u.push = u.tuck = u.pike = u.straight = false; u.lean = 0; u.twist = twist0; return; } if (!on(s) || i.phase === 'down') return; if (s.vs.kind !== 'last') { if (i.phase === 'bed' && i.next >= H.fmax && H.p.stage !== 'load') u.push = false; return; }
  if (i.phase !== 'bed') { H.chose = null; u.tuck = i.phase === 'air' && i.flight > .12 && i.left > .34; return; } if (!H.chose) {
    const g = GOOD[H.level] ?? .5, r = H.r, now = F.now / 1000, t = clock(F, F.now), noise = () => (r() + r() + r() - 1.5) * .22 * (1 - g), his = F.hisLeft?.at > now ? F.hisLeft : F.his.length ? { at: F.his[F.his.length - 1].at + (F.hisPeriod || 1.4) } : null, w = s.vs.rd ? ROUNDS[s.vs.rd - 1].who : null; let best = null;
    // how a flight of T seconds goes on: [time on the bed, next flight], as measured
    const T = Math.max(.35, i.next), next = { full: (x) => [.37, Math.min(1.95, x * (1.06 + .5 * Math.max(0, 1 - x)))], soft: (x) => [.36, x * .94], brake: (x) => [.43, x * .74] }, hit = (l) => !!w && visits(s.vs.seed, s.vs.rd).some((x) => { const c = x.c + x.dir * F.g.spot / w.v, d = (w.len * .28 + .1) / w.v; return l - .07 < c + d && l + .45 > c - d; }), sees = r() < .25 + .75 * g, ahead = r() < g;
    for (const how in next) { const [c, f] = next[how](T), a = c + f + noise(); let v = how === 'full' ? .35 : how === 'soft' ? .1 : 0; if (f < .72) v -= 1.6; if (f > 1.8) v -= .5;
      if (sees) { if (his) { const dt = now + a - his.at; v += theft(dt, 0) * 1.4 - (dt < 0 ? theft(-dt, 0) * (1 + pushed(F)) : 0); } if (hit(t + a)) v -= 2.5; else if (ahead && Object.values(next).every((n) => { const [c2, f2] = n(f); return f2 < .5 || hit(t + a + c2 + f2); })) v -= 1.5; }
      if (!best || v > best[0]) best = [v, how]; } H.chose = best[1]; }
  if (H.chose !== 'full') u.push = false; u.tuck = H.chose === 'brake';
}
