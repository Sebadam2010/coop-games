// DOUBLE BOUNCE: the mode TARGET BLITZ, against each other. Pure: no DOM, no three.js; runs in node.
// A board of 3 x 3 squares. Columns: where he lands (feet, seat, back, belly). Rows: how (no spin, half twist, full twist, somersault).
// In turns; plain jumps are free, the first trick is his dart. The score 0..100 says how clean it was: near the middle of the bed, good shape.
// An empty square is his; his brother's square only with a higher score; a dart that
// bounces off knocks the brother's dart loose: LOOSE points less. LOCK[row] or more locks a square for good: easy for a somersault, very
// hard for a plain landing, so the hard row is worth its risk. Three in a row: the brother has ONE dart to break it (locked squares cannot
// be broken). If he does not, the round is won. Two rounds win. No clocks.
//
// The host alone changes s.blitz. body() on the jumper's own PC marks each landing (e.bz = number of the turn) whose flight began after HIS
// screen said "your turn", and measures it there (e.bx, e.by: metres from the middle), so a delay never costs anybody anything.
// steps:   intro -> play -> dart -> play ... -> round -> play ... -> end
// buttons: { a: 'blitz' } start, 'ready' (intro, both), 'bzpass', 'bznext', 'bzheck' k 0..3, 'bzagain' (both), 'menu'
// out:     bzmode bzok bzround bzturn bzhit bzfell bzdart bzfree bzpass bzlast bzwon bzheck bzend
import * as D from './ladder.js';
export const id = 'blitz';
export const KINDS = { blitz: { name: 'Target blitz', line: 'Your landings are darts. Three in a row wins' } };
export const BEST = 2, HOLD = .75, SHOW = 2.1, WAIT = .7, LAST = 3, CAP = 26, LOOSE = 5;             // rounds to win; s until a landing is safe; s a dart is shown; last darts each when the board is full
export const on = (s) => !!s && s.ph === 'blitz' && !!s.blitz;
const hash = (a, b = 0) => { let t = (a * 7919 + b * 104729 + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const COLS = { feet: 'Feet', seat: 'Seat', back: 'Back', front: 'Belly' }, ROWS = { none: 'No spin', half: 'Half twist', full: 'Full twist', som: 'Somersault', tw: 'Twisted', dbl: 'Double' }, LOCK = { none: 99, half: 98, full: 97, som: 86, tw: 82, dbl: 76 };
export const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const how = (e) => { const q = Math.abs(e.quarters), h = Math.abs(e.halves); return q >= 3 ? 'som' : h === 0 ? 'none' : h === 1 ? 'half' : h === 2 ? 'full' : 'more'; };
// which square a landing belongs to, -1: none
// a double or a somersault with a twist has a row of its own on the harder boards, else it is a somersault
export const rowOf = (v, q, h, plain) => ['dbl', 'tw', 'som'].filter((k) => v.rows.includes(k)).find((k) => (k === 'dbl' ? q >= 7 : q >= 3 && (k === 'som' || h))) || (q < 3 ? plain : '');
export const cellOf = (v, e) => { const r = v.rows.indexOf(rowOf(v, Math.abs(e.quarters), Math.abs(e.halves), how(e))), c = v.cols.indexOf(e.to); return r < 0 || c < 0 ? -1 : r * 3 + c; };
// (from higher up everybody drifts more: the same distance costs less)
export const score = (exec, off, fly = 1.2) => Math.round(Math.max(1, Math.min(100, 100 - 130 * off / Math.max(.8, fly) ** 1.8 - 2.5 * (10 - exec))));
export const line = (b, w) => LINES.find((l) => l.every((i) => b[i].o === w)) || null;
export const count = (b, w) => b.filter((x) => x.o === w).length;
// one dart on the board: '' missed the square's score, 'new', 'steal', 'better' (his own), and locked or not
export function put(b, cell, who, sc, row) { const x = b[cell]; if (x.k) return 'locked'; if (x.o >= 0 && sc <= x.s) { if (x.o !== who) x.s = Math.max(1, x.s - LOOSE); return 'low'; } const w = x.o < 0 ? 'new' : x.o === who ? 'better' : 'steal'; x.o = who; x.s = sc; x.k = sc >= LOCK[row] ? 1 : 0; return w; }
export const board = () => Array.from({ length: 9 }, () => ({ o: -1, s: 0, k: 0, x: 0, y: 0 }));
// after the dart of v.turn: is it won, by whom, why. v.chance: whose line stands and may be broken now; v.saved: the last dart broke one
export function over(v) {
  const w = v.turn, o = 1 - w; if (line(v.b, o)) return { won: o, why: 'line' }; const mine = line(v.b, w); if (mine && LINES.some((l) => l.every((i) => v.b[i].o === w && v.b[i].k))) return { won: w, why: 'line' }; v.saved = v.chance === o ? 1 : 0; v.chance = mine ? w : -1; if (mine) return null; const n = [count(v.b, 0), count(v.b, 1)], full = n[0] + n[1] === 9, tied = n[0] === n[1], most = n[0] > n[1] ? 0 : 1;
  if (full && v.b.every((x) => x.k)) return { won: most, why: 'most' }; if (full && v.last === null) v.last = LAST * 2; else if (v.last !== null && v.last > 0) v.last--; return !tied && (v.last === 0 || v.th >= CAP) ? { won: most, why: 'most' } : null;
}
// rows and columns of a round. Feet and somersault are always there; the first round is the simplest
export function layout(seed, rd, lv = 2) {
  const mix = (l, k) => l.map((x, i) => [hash(seed + rd * 31, k + i), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]); if (lv === 1) return { cols: rd ? mix(['feet', 'seat', 'back'], 5) : ['feet', 'seat', 'back'], rows: ['none', rd % 2 ? 'full' : 'half', 'som'] };
  if (lv > 2) return { cols: rd ? mix(['feet', 'back', 'front'], 5) : ['feet', 'back', 'front'], rows: lv > 3 ? ['som', 'tw', 'dbl'] : [rd % 2 ? 'half' : 'full', 'som', 'tw'] };      // no seat there: a double to the seat does not work
  if (!rd) return { cols: ['feet', 'seat', 'back'], rows: ['none', 'half', 'som'] };
  const c = mix(['seat', 'back', 'front'], 1).slice(0, 2), r = [['half', 'full'], ['none', 'full'], ['none', 'half']][(rd - 1 + (seed % 2)) % 3]; return { cols: mix(['feet', ...c], 5), rows: mix(['som', ...r], 9) };
}

// ------------------------------------------------------------ the host
export function start(s, out, again) {
  const old = on(s) ? s.blitz : null; if (!old) s.sid++; const f = old ? 1 - old.open : Math.random() < .5 ? 0 : 1;
  s.blitz = { step: 'intro', pt: 0, seed: Math.floor(Math.random() * 1e6), ok: [0, 0], wins: [0, 0], rd: -1, open: f, first: f, turn: f, a: 0, b: board(), cols: [], rows: [], th: 0, last: null, chance: -1, saved: 0, pend: null, d: null, res: null, won: -1, heck: 9 };
  s.ph = 'blitz'; s.pt = 0; s.cc = s.run = s.res = s.vs = null; out.push(['bzmode', {}]); if (again) round(s, out);
}
const to = (v, step) => { v.step = step; v.pt = 0; v.ok = [0, 0]; };
function round(s, out) { const v = s.blitz; v.rd++; Object.assign(v, layout(v.seed, v.rd, D.get(s, 'blitz')), { b: board(), th: 0, last: null, chance: -1, saved: 0, pend: null, d: null, res: null, turn: v.first }); to(v, 'play'); v.a++; out.push(['bzround', { rd: v.rd, who: v.turn }]); }
function turn(v, out) { v.turn = 1 - v.turn; v.pend = null; v.a++; to(v, 'play'); out.push(['bzturn', { who: v.turn, last: v.last, chance: v.chance, saved: v.saved }]); }
export function stage(s) { const v = s.blitz; return { id: s.sid, place: 4, g: 9.81, beds: [-2.8, 2.8], fly: -1, kind: 'blitz', nudge: 0, high: null, bell: false, pi: 0, pk: 0, blitz: { step: v.step, who: v.turn, a: v.a } }; }
export function act(s, who, a, out) {
  const k = a.a, v = s.blitz; if (k === 'blitz' && s.ph === 'menu') { start(s, out); return true; } if (!on(s)) return false;
  if (k === 'menu') { s.sid++; s.blitz = null; s.ph = 'blitzoff'; return false; }
  const both = () => { v.ok[who] = v.ok[who] ? 0 : 1; out.push(['bzok', { who, on: v.ok[who] }]); return v.ok[0] && v.ok[1]; };
  if (k === 'ready' && v.step === 'intro') { if (both()) round(s, out); } else if (k === 'bzagain' && v.step === 'end' && v.pt > .5) { if (both()) start(s, out, true); }
  else if (k === 'bzpass' && v.step === 'play' && v.turn === who && !v.pend) dart(v, { who, pass: 1, cell: -1, why: 'pass' }, out);
  else if (k === 'bznext' && v.step === 'round' && v.pt > 1) onward(s, out);
  else if (k === 'bzheck' && v.step === 'play' && who !== v.turn && a.k >= 0 && a.k < 4 && v.heck > .45) { v.heck = 0; out.push(['bzheck', { who, k: a.k | 0 }]); }
  return true;
}
function onward(s, out) { const v = s.blitz, w = v.wins.findIndex((x) => x >= BEST); if (w >= 0) { v.won = w; s.blitzw ??= [0, 0]; s.blitzw[w]++; to(v, 'end'); out.push(['bzend', { won: w }]); } else { v.first = 1 - v.open; round(s, out); } }
// somebody came back: board and rounds stay, a landing in the air is forgotten
export function back(F, s) { if (F) { F.bzA = -1; F.bzArm = false; } if (!on(s)) return; const v = s.blitz; if (v.step === 'play') { v.pend = null; v.a++; } }
export function run(s, dt) { if (on(s)) s.blitz.pt += dt; }
export function step(s, dt, out) {
  if (!on(s)) return false; const v = s.blitz; v.pt += dt; v.heck += dt;
  if (v.step === 'play' && v.pend && (v.pend.left -= dt) <= 0) { const { left, ...p } = v.pend; v.pend = null; dart(v, p, out); }
  else if (v.step === 'dart' && v.pt > (v.d.what === 'steal' || v.d.lock ? SHOW + .8 : SHOW)) { const r = over(v); if (r) { v.res = { ...r, line: r.why === 'line' ? line(v.b, r.won) : null }; v.wins[r.won]++; to(v, 'round'); out.push(['bzwon', v.res]); } else { if (v.last === LAST * 2) out.push(['bzlast', {}]); turn(v, out); } }
  else if (v.step === 'round' && v.pt > 12) onward(s, out);
  return true;
}
function dart(v, p, out) { v.th++; const x = v.b[p.cell], was = x && x.o >= 0 ? x.s : 0; p.what = p.cell < 0 ? 'miss' : put(v.b, p.cell, p.who, p.sc, v.rows[p.cell / 3 | 0]); p.was = was; if (['new', 'steal', 'better'].includes(p.what)) { x.x = p.x; x.y = p.y; p.lock = x.k; } v.d = p; to(v, 'dart'); out.push(['bzdart', { ...p }]); }
export function feel(s, who, e, out) {
  if (!on(s)) return; const v = s.blitz; if (v.step !== 'play' || who !== v.turn || e.bz !== v.a) return; const miss = (why, nm) => { v.pend = { who, cell: -1, why, nm: nm || '', left: .35 }; out.push(['bzfell', { who, why }]); };
  if (e.k === 'fell' || e.k === 'crash') { if (!v.pend || v.pend.cell >= 0) miss('fell', v.pend?.nm); return; } if (e.k !== 'trick' || v.pend) return;
  if (e.fell) return miss('fell'); if (e.failed) return miss('bad'); if (!e.real) return; const cell = cellOf(v, e);
  if (cell < 0) { out.push(['bzfree', { who, nm: e.name }]); return; }
  v.pend = { who, cell, sc: score(e.exec, Math.hypot(e.bx || 0, e.by || 0), e.flight), x: e.bx || 0, y: e.by || 0, nm: e.name, left: HOLD }; out.push(['bzhit', { who, cell, sc: v.pend.sc, x: v.pend.x, y: v.pend.y, nm: e.name }]);
}

// ------------------------------------------------------------ on each PC: my own body
export function body(F) {
  const b = F.st?.blitz; if (!b) return; const go = b.step === 'play' && b.who === F.me; if (!go || F.bzA !== b.a) { F.bzA = go ? b.a : -1; F.bzArm = false; F.bzT = 0; } F.bzT += 1 / 60; const i = F.g.info; if (go && F.bzT < .03 && i.next < .5 && i.phase === 'bed') F.push = 4.4;
  for (const e of F.out) { if (go && e.k === 'leave' && F.bzT > WAIT) F.bzArm = true; else if (F.bzArm && ['trick', 'fell', 'crash'].includes(e.k)) { e.bz = b.a; if (e.k === 'trick') { e.bx = Math.round(i.centre[0] * 1000) / 1000; e.by = Math.round(i.centre[1] * 1000) / 1000; } } if (e.k === 'up') F.push = 4.4; }
}
export const leave = (F) => !!F.st?.blitz;

// ------------------------------------------------------------ bots for tests. CAN: how often they land it (measured), beginner / average / very good
export const CAN = { none: { feet: [1, 1, 1], seat: [1, 1, 1], back: [.8, .9, 1], front: [.7, .9, 1] }, half: { feet: [1, 1, 1], seat: [1, 1, 1], back: [.8, .9, 1], front: [.8, .9, 1] }, full: { feet: [1, 1, 1], seat: [1, 1, 1], back: [.4, .7, .9], front: [.45, .85, .95] }, som: { feet: [.86, .93, 1], seat: [.7, .75, .9], back: [.7, .8, .93], front: [.85, .85, .93] }, tw: { feet: [.7, .85, .95], back: [.4, .65, .9], front: [.4, .65, .9] }, dbl: { feet: [.1, .7, .95], back: [.1, .6, .9], front: [.05, .45, .85] } };
const drop = (dir, tws) => ({ dir, som: 0, drop: .14, tws, fly: tws ? 1 : .95 });
export const EXTRA = { 'bz tw feet': D.T.bar.m, 'bz tw back': D.T.lazyh.m, 'bz tw front': D.T.crashh.m, 'bz dbl feet': D.T.db.m, 'bz dbl back': D.T.f7.m, 'bz dbl front': D.T.b7.m, 'bz none feet': { som: 0, shape: 'tuck', fly: .8 }, 'bz none seat': { som: 0, seat: true, fly: .7 }, 'bz none back': drop(-1), 'bz none front': drop(1), 'bz half feet': { som: 0, tw: [1, 0], fly: .8 }, 'bz half seat': { som: 0, seat: true, tw: [1, 0], fly: .8 }, 'bz half back': drop(1, 1), 'bz half front': drop(-1, 1), 'bz full feet': { som: 0, tw: [2, 0], fly: 1 }, 'bz full seat': { som: 0, seat: true, tw: [2, 0], fly: 1 }, 'bz full back': drop(-1, 2), 'bz full front': drop(1, 2),
  'bz som feet': { dir: -1, som: 1, shape: 'tuck', fly: 1 }, 'bz som seat': { dir: -1, som: .88, shape: 'pike', open: 1, fly: 1.15 }, 'bz som back': { dir: 1, som: .75, shape: 'tuck', fly: 1 }, 'bz som front': { dir: -1, som: .75, shape: 'tuck', fly: 1 } };
// worth of a board for one player: lines that are still possible
export const worth = (b, w, next) => { let t = 0; for (const l of LINES) { const m = l.filter((i) => b[i].o === w), f = l.filter((i) => b[i].o === 1 - w); if (f.some((i) => b[i].k)) continue; const soft = f.length; t += [0, 1, next ? 26 : 4, 60][m.length] * [1, next ? .45 : .35, .1, 0][soft] * (1 + .25 * m.filter((i) => b[i].k).length); } return t; };
export function pick(v, who, l, r, chance) {
  let best = -1, top = -1e9; for (let c = 0; c < 9; c++) { const row = v.rows[c / 3 | 0], x = v.b[c], p = CAN[row][v.cols[c % 3]][l] * chance(row, v.cols[c % 3], l, x.o < 0 ? 0 : x.s); if (x.k || p < .02) continue; const lk = chance(row, v.cols[c % 3], l, LOCK[row] - 1), val = (k) => { const b = v.b.map((y) => ({ ...y })); b[c].o = who; b[c].k = k; return worth(b, who) - 1.05 * worth(b, 1 - who, 1); }, base = worth(v.b, who) - 1.05 * worth(v.b, 1 - who, 1), g = p * ((lk < .99 ? (1 - lk) * val(0) : 0) + lk * val(1) - base) + r() * .4; if (g > top) { top = g; best = c; } } return best;
}
export const LV = { first: 0, beginner: 0, average: 1, master: 2 };
const guess = (row, col, l, s) => Math.max(0, Math.min(1, ((row === 'som' ? (col === 'seat' ? 86 : 94) : col === 'back' || col === 'front' ? 95 : 99) - s) / (row === 'som' ? 16 : 10)));
export function wish(H) {
  const v = H.se.s.blitz, me = H.se.me, l = LV[H.level] ?? 1; H.fmax = [1.2, 1.5, 1.6][l]; if (H.idle || v.step !== 'play' || v.turn !== me) { H.aim = -1; return ''; } if (H.aimA !== v.a) { H.aimA = v.a; H.aim = pick(v, me, l, H.r, guess); H.tried = 0; H.bzN = H.se.now(); }
  if (H.se.now() - H.bzN > 25000) { H.bzN = H.se.now(); H.aim = pick(v, me, l, () => H.r() * 20, guess); } if (v.pend || H.aim < 0 || !H.se.floor.bzArm && H.se.floor.bzT < WAIT) return ''; return `bz ${v.rows[H.aim / 3 | 0]} ${v.cols[H.aim % 3]}`;
}
// what the pilot does not know: twists in a drop, piking down to the seat, shorter leaning from higher jumps
export function extra(p, f, u) { const m = p.move || p.fly; if (!m) return; if (m.drop && f.phase === 'bed' && p.stage === 'load') u.lean = p.bed < m.drop * Math.min(1, .95 / f.next) ** 1.6 + p.eT ? m.dir : 0; if (p.go && f.phase === 'air') { if (m.tws && !p.tapped && p.air > .06 + p.eTw) { u.twist += m.tws; p.tapped = true; } if (m.open && p.opened) { u.pike = true; u.straight = false; } } }
export function rival(H, u, was) { const i = H.se.floor.g.info, m = EXTRA[H.want]; if (m) { H.fmax = Math.max(H.fmax, m.fly + .1); D.turnTo(H.p, m, i); } if (H.idle) { u.push = u.tuck = u.pike = u.straight = false; u.lean = 0; u.twist = was; return; } if (!on(H.se.s)) return; extra(H.p, i, u); if (i.phase === 'bed' && i.next >= H.fmax && H.p.stage !== 'load') u.push = false; if (i.phase !== 'bed') H.stood = 0; else if ((H.stood = (H.stood || 0) + 1) > 150) { H.stood = 0; H.se.floor.push = 4.4; } }
