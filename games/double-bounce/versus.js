// DOUBLE BOUNCE: the versus mode SHOW-OFF. Pure: no DOM, no three.js; runs in node.
// The host alone changes s.vs (score, clock). What happened to a body is decided on that body's own PC, at once,
// and told to the host as an event: a late picture never costs anybody a life.
//
// It is plugged in through modes.js. WHAT EACH SIDE SENDS: nothing of its own, it listens to trick, fell and crash.
// Buttons: { a: 'show' }, { a: 'ready' } = NEXT (again: taken back), { a: 'bet', k: 0..2 }, { a: 'vsagain' } (both), { a: 'menu' }
// Pictures and sounds (out): go { from }, vsmode, vsok, vscards, vsyawn, vsdone, vsbet, vsturn, vssolo, vsres, vsend
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), half = (x) => Math.round(x * 2) / 2;
export const hash = (a, b = 0) => { let t = (a * 7919 + b * 104729 + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const on = (s) => !!s && s.ph === 'vs' && !!s.vs;
export const KINDS = { show: { name: 'Show-off', line: 'Do tricks. Three judges give points' } };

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

// ------------------------------------------------------------ the host: start, buttons, clock
const man = () => ({ n: 0, pts: 0, list: [], used: {}, best: 0, ex: 0, fly: 0, falls: 0, pend: null, quiet: -3, fallT: 9, done: false, bet: null, res: null });
export function start(s, kind, out, again) {
  const was = on(s) && s.vs.kind, v = { kind, step: 'intro', t: 0, pt: 0, seed: Math.floor(Math.random() * 1e6), ok: [0, 0], skip: false, clock: s.mode === 'nasty' }; if (was !== kind) s.sid++;
  Object.assign(v, { P: [man(), man()], first: -1, turn: -1, offer: null, won: -1 });
  s.vs = v; s.ph = 'vs'; s.pt = 0; s.cc = null; s.run = null; s.res = null; out.push(['vsmode', { kind }]); if (again) begin(s, out);
}
const to = (v, step) => { v.step = step; v.pt = 0; v.ok = [0, 0]; v.skip = false; };
export function stage(s) {
  const v = s.vs; return { id: s.sid, place: 4, g: 9.81, beds: [-2.8, 2.8], fly: -1, kind: 'vs', nudge: 0, high: null, bell: false, pi: 0, pk: 0, vs: v.kind, live: v.step === 'play' };
}
export function act(s, who, a, out) {
  const k = a.a, v = s.vs; if (k === 'show' && (s.ph === 'menu' || on(s) && v.step === 'end')) { start(s, k, out); return true; } if (!on(s)) return false;
  if (k === 'menu') { s.sid++; s.vs = null; s.ph = 'vsoff'; return false; }
  // NEXT: both must want it, and a first press can be taken back. In the middle of Show-off it means: we are done here
  if (k === 'vsagain' && v.step === 'end' && v.pt > .5 || k === 'ready' && ['intro', 'play', 'solo'].includes(v.step)) {
    v.ok[who] = v.ok[who] ? 0 : 1; out.push(['vsok', { who, on: v.ok[who] }]); if (v.ok[0] && v.ok[1]) { if (v.step === 'intro') begin(s, out); else if (v.step === 'end') start(s, v.kind, out, true); else v.skip = true; }
  }
  else if (k === 'bet' && v.step === 'bet' && v.turn === who && v.offer?.[who]?.[a.k] !== undefined) bet(v, who, a.k, out);
  return true;
}
// what the number keys, Enter and T mean now; null: nothing
export function key(s, me, code) {
  if (!on(s)) return null; const v = s.vs, n = /^(Digit|Numpad)([123])$/.exec(code); if (n && v.step === 'bet' && v.turn === me) return { a: 'bet', k: n[2] - 1 }; if (code === 'Enter') return v.step === 'intro' ? { a: 'ready' } : v.step === 'end' ? { a: 'vsagain' } : v.step === 'play' || v.step === 'solo' ? { a: 'ready' } : null; return null;
}
function begin(s, out) { const v = s.vs; to(v, 'play'); v.t = -.5; out.push(['go', { from: 0 }]); }
// somebody came back, or a saved run was opened: scores stay, whatever was in the air is forgotten, both start from their feet
export function back(F, s) {
  if (F) F.vs = null; if (!on(s)) return; const v = s.vs; v.re = true;
  for (const p of v.P) { p.pend = null; p.quiet = -4; p.fallT = 9; }
}
// both PCs keep the clocks going; the host's word comes every second
export function run(s, dt) { if (!on(s)) return; s.vs.t += dt; s.vs.pt += dt; }
export function step(s, dt, out) {
  if (!on(s)) return false; const v = s.vs; v.t += dt; v.pt += dt;
  if (v.re) { v.re = false; if (['play', 'solo', 'bet'].includes(v.step)) out.push(['go', { from: v.t + .5, again: 1 }]); if (v.step === 'solo') v.pt = Math.min(v.pt, 4); }
  if (v.step === 'intro') return true; showStep(s, dt, out); return true;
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
  const k = keyOf(e), r = p.used[k] || 0, c = cards(e, again(r)); if (!e.fell) { p.used[k] = r + 1; p.ex += e.exec; p.fly = Math.max(p.fly, e.flight); p.best = Math.max(p.best, e.diff); } const t = book(p, e, c, r); out.push(['vscards', { who: i, name: e.name, c, t, n: p.n, r, fell: !!e.fell, q }]);
}
const again = (r) => REP[Math.min(r, REP.length - 1)];
// the last bounce: double or nothing. Kevin is always for the one who is behind: ten more on his card, if it lands
function result(v, i, e, why, out) { const p = v.P[i], c = e && !why ? cards(e).map((x, j) => x * SHOW.mult + (j === 2 && i !== v.first ? SHOW.kevin : 0)) : [0, 0, 0], t = c[0] + c[1] + c[2]; p.n++; p.pts += t; p.res = { t, why, name: e ? e.name : '', x: e && !why ? e.exec : 0 }; if (e && !why) p.ex += e.exec; out.push(['vsres', { who: i, c, t, why, name: LADDER[p.bet].name, did: e ? e.name : '', q: Math.floor(hash(v.seed + 99, i) * 12) }]); }
// never a draw: points, then neatness, then the longest flight, then Kevin's coin
function finish(s, out) {
  const v = s.vs, [a, b] = v.P; let why = 'points'; const by = [['points', a.pts - b.pts], ['neatness', a.ex - b.ex], ['height', a.fly - b.fly], ['Kevin tossed a coin', hash(v.seed, 3) - .5 || 1]]; for (const [w, d] of by) if (d) { v.won = d > 0 ? 0 : 1; why = w; break; }
  v.why = why; tally(s, 'show', v.won); to(v, 'end'); out.push(['vsend', { won: v.won, why }]);
}
const tally = (s, k, w) => { s.vsw ??= { show: [0, 0] }; s.vsw[k][w]++; };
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

export function feel(s, who, e, out) { if (!on(s)) return; showFeel(s.vs, who, e); }

// ------------------------------------------------------------ on each PC: my own body (F = Floor of online.js)
// GO, on both PCs at the same moment: the bed throws both up, nobody has to start from nothing
export function go(F, d, now) { if (!F.st?.vs) return; F.vs = { t0: now - (d.from || 0) * 1000 }; F.push = 4.4; }
export const clock = (F, now) => (F.vs ? (now - F.vs.t0) / 1000 : -1);
export function body(F) { if (F.vs && F.st?.vs && F.out.some((e) => e.k === 'up')) F.push = 3.8; }                     // after a fall the bed helps him back up
export const leave = (F) => !!F.st?.vs;                                                                              // no double bounces here

// ------------------------------------------------------------ bots for tests (H = Hands of online.js). good 0..1: how well he plans
const LIKE = { beginner: 4, average: 9, master: 11 };
export function wish(H) {
  const s = H.se.s, v = s.vs, me = H.se.me, F = H.se.floor; if (H.idle || v.step === 'verdict' || v.step === 'end') return ''; H.fmax = H.level === 'beginner' ? 1.2 : 1.75; if (v.step === 'bet') return '';
  const fly = F.g.info.next, p = v.P[me], can = LADDER.slice(0, LIKE[H.level] || 11); if (v.step === 'solo') return p.res || p.pend ? '' : LADDER[p.bet].move; if (v.step !== 'play' || p.done) return '';
  if (H.p.stage === 'go' || H.p.stage === 'load') return H.want; if (H.plan0 !== p.n) { H.plan0 = p.n; H.pickM = null; } if (H.pickM) return H.pickM;
  if (p.n === 0 && fly < (H.level === 'beginner' ? .95 : 1.35)) return ''; const fits = can.filter((l) => !p.list.some((x) => x.name.startsWith(l.name)) && l.d <= (fly > 1.5 ? 2 : fly > 1.35 ? 1 : .6)), l = fits[Math.floor((.4 + .6 * H.r()) * fits.length)] || can[Math.floor(H.r() * can.length)]; return (H.pickM = l.move);
}
export function rival(H, u, twist0) {
  const i = H.se.floor.g.info; if (H.idle) { u.push = u.tuck = u.pike = u.straight = false; u.lean = 0; u.twist = twist0; return; }
  if (on(H.se.s) && i.phase === 'bed' && i.next >= H.fmax && H.p.stage !== 'load') u.push = false;
}
