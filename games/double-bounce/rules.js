// DOUBLE BOUNCE: the rules. Pure: no DOM, no three.js, no physics. Only the host runs them.
//   const s = newRun({ mode, lesson });   step(s, dt, out)            the clock of tasks, lesson and copycat
//   feel(s, who, e, out)                  what a gymnast did, as his own PC felt it:
//      touch { at, flight, part, bad, d }  leave  trick { ...from tricks.js, at, d }  fell  crash { where }  db { q, dh, off }  pop { i }
//      at = seconds on the host's clock when he touched the bed;  d = how late (s) his PC showed him his brother
//   act(s, who, a, out)                   buttons: menu, tour, copy, free, ready, retry, buy, skip
//   stage(s)                              what stands on the grass now: beds, places to stand, who flies
// out gets [name, data] pairs for sound and pictures on both PCs.
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const NAMES = ['Orange', 'Blue'], WORD = 'FLOP';

// tricks a task can ask for. q quarter somersaults, h half twists; move = its name for pilot.js
export const WANT = {
  tuck: { name: 'Tuck jump', q: 0, h: 0, shape: 'tuck', keys: 'Hold S in the air, let go before you land', move: 'Tuck jump' },
  pike: { name: 'Pike jump', q: 0, h: 0, shape: 'pike', keys: 'Hold D in the air, let go before you land', move: 'Pike jump' },
  half: { name: 'Half twist', q: 0, h: 1, keys: 'Tap UP once, right after take-off', move: 'Half twist jump' },
  full: { name: 'Full twist', q: 0, h: 2, keys: 'Tap UP twice, right after take-off', move: 'Full twist jump' },
  seat: { name: 'Seat drop', q: 0, h: 0, to: 'seat', keys: 'Hold D all the way down', move: 'Seat drop' },
  back: { name: 'Back somersault', q: 4, h: 0, back: true, keys: 'LEFT on the bed. Hold S in the air, let go to open', move: 'Back somersault (tuck)' },
  front: { name: 'Front somersault', q: 4, h: 0, back: false, keys: 'RIGHT on the bed. Hold S in the air, let go to open', move: 'Front somersault (tuck)' },
  any: { name: 'Any somersault', q: 4, keys: 'LEFT or RIGHT on the bed. Hold S in the air, let go to open', move: 'Back somersault (tuck)' },
};
export const isIt = (t, w) => !!t && !t.fell && !!w && Math.abs(t.quarters) === w.q && (w.h === undefined || Math.abs(t.halves) === w.h) && (!w.shape || t.shape === w.shape) && (w.back === undefined || t.back === w.back) && t.to === (w.to || 'feet') && (w.from || 'feet') === t.from;
export const same = (a, b) => Math.abs(a.quarters) === Math.abs(b.quarters) && (!a.quarters || a.back === b.back) && Math.abs(a.halves) === Math.abs(b.halves) && a.shape === b.shape && a.to === b.to && a.from === b.from;

// ------------------------------------------------------------ the Tour. time: limit in s; gold, silver: what earns them
export const PLACES = [
  { id: 'garden', name: 'The Back Garden', tasks: [
    { kind: 'sync', name: 'Same Time', want: 'tuck', need: 5, time: 100, gold: 12, silver: 8, how: 'Two tuck jumps that land at the same moment. Five times.', tip: 'Count out loud: down... down... NOW.' },
    { kind: 'launch', name: 'Balloon Thief', time: 130, high: [2.4, 3.0, 3.6, 4.2], gold: 40, silver: 75, how: 'One trampoline. Land at the same moment and one of you gets a DOUBLE BOUNCE, up to the balloon.', tip: 'You take turns: launcher, flyer.' },
    { kind: 'relay', name: 'Pass It On', time: 130, list: ['tuck', 'half', 'seat', 'pike', 'full', 'any'], gold: 26, silver: 45, how: 'One list, one trick each, in turns. The faster you pass it on, the better.', tip: 'Keep bouncing while he jumps, then you are high enough.' },
    { kind: 'sync', name: 'Upside Down Together', want: 'any', need: 3, time: 150, gold: 7, silver: 5, how: 'Somersaults, both of you, landing together. Three times.', tip: 'Agree on the bounce: "this one, then we go".' },
  ] },
];
export const SKILLS = { height: { name: 'Legs', line: 'jump higher', k: .22 }, spin: { name: 'Spin', line: 'turn faster', k: .05 }, twist: { name: 'Twist', line: 'twist quicker', k: .08 }, landing: { name: 'Landing', line: 'forgives crooked ones', k: .12 } };
export const SKMAX = 5, price = (lv) => 1 + lv;
export const LESSON = [
  { id: 'high', head: 'BOUNCE HIGH', line: 'Press SPACE when the bed is at its deepest', key: ['push'] },
  { id: 'stop', head: 'NOW STOP', line: 'Hold S while you land. Your legs eat the bounce', key: ['tuck'] },
  { id: 'back', head: 'BACK SOMERSAULT', line: 'Hold LEFT on the bed. Hold S in the air. Let go at OPEN!', key: ['left', 'tuck'], want: 'any' },
  { id: 'half', head: 'HALF TWIST', line: 'Tap UP just after you take off', key: ['up'], want: 'half' },
  { id: 'land', head: 'STICK IT', line: 'Any trick, but land it straight: shape 8 or better', key: ['tuck'] },
];
export const TUNE = {
  relaxed: { win: [.10, .20, .34], assist: 1, nudge: .45, early: .34, lead: .24, time: 1.35, tries: 2 }, normal: { win: [.07, .14, .24], assist: .75, nudge: .3, early: .24, lead: .22, time: 1, tries: 1 }, nasty: { win: [.05, .09, .15], assist: 0, nudge: 0, early: 0, lead: .12, time: .85, tries: 1 },
};
// how far from "together" it felt: right for one of them by his own picture is right (each sees the other d seconds late)
export const felt = (dt, d = 0) => { const a = Math.abs(dt); return Math.min(a, Math.abs(a - Math.min(d, .25))); };

// ------------------------------------------------------------ a run
export function newRun({ mode = 'normal', lesson = false } = {}) {
  const s = { v: 1, rid: Math.floor(Math.random() * 1e9), mode, ph: 'menu', pt: 0, sid: 1, place: 0, task: 0, les: { i: 0, ok: [0, 0] }, run: null, cc: null, ok: [0, 0], medal: {}, sp: 0, skill: { height: 0, spin: 0, twist: 0, landing: 0 }, book: {}, st: blank(), res: null, taught: false };
  if (lesson) { s.ph = 'lesson'; } return s;
}
const blank = () => ({ tricks: [0, 0], falls: [0, 0], turns: [0, 0], top: [0, 0], db: 0, pops: 0, perfect: 0, springs: [0, 0], time: 0 });
// after a load: a task that was running starts again, the rest carries on
export function revive(s) { s.cc && (s.cc.t = 25); if (s.ph === 'play' || s.ph === 'intro') start(s, s.place, s.task, []); s.ok = [0, 0]; s.sid++; return s; }
export const skills = (s) => { const o = {}; for (const k in SKILLS) o[k] = 1 + s.skill[k] * SKILLS[k].k; return o; };
export const task = (s) => PLACES[s.place]?.tasks[s.task];
export const medals = (s) => Object.values(s.medal).reduce((a, b) => a + b, 0);
export function stage(s) {
  const T = s.ph === 'intro' || s.ph === 'play' || s.ph === 'done' ? task(s) : null, one = T?.kind === 'launch', fly = one && s.run ? s.run.fly : -1;
  return { id: s.sid, place: s.place, beds: one ? [0] : [-2.8, 2.8], fly, kind: T?.kind || s.ph, nudge: T?.kind === 'sync' && s.ph === 'play' ? TUNE[s.mode].nudge : 0, high: one && s.ph === 'play' && s.run.i < T.high.length ? T.high[s.run.i] : 0, pi: s.run?.i ?? 0 };
}
const go = (s, ph) => { s.ph = ph; s.pt = 0; s.ok = [0, 0]; };
function start(s, p, k, out) { const was = s.ph === 'intro' || s.ph === 'play' || s.ph === 'done' ? task(s)?.kind === 'launch' : false; s.place = p; s.task = k; const T = task(s); if (was !== (T.kind === 'launch')) s.sid++; s.run = { t: T.time * TUNE[s.mode].time, spent: 0, n: 0, pts: 0, streak: 0, i: 0, fly: T.kind === 'launch' ? 0 : -1, turn: 0, last: [null, null] }; s.res = null; go(s, 'intro'); out.push(['card', {}]); }
const leaveOne = (s) => { if ((s.ph === 'intro' || s.ph === 'play' || s.ph === 'done') && task(s)?.kind === 'launch') s.sid++; };

export function act(s, who, a, out) {
  const k = a.a;
  if (k === 'menu') { if (s.ph === 'menu') return; leaveOne(s); s.run = null; s.cc = null; go(s, 'menu'); out.push(['menu', {}]); }
  else if (k === 'tour' && s.ph !== 'lesson') start(s, clamp(a.p | 0, 0, PLACES.length - 1), clamp(a.k ?? next(s, a.p | 0), 0, PLACES[a.p | 0].tasks.length - 1), out);
  else if (k === 'free' && s.ph === 'menu') { go(s, 'free'); out.push(['menu', {}]); }
  else if (k === 'lesson' && s.ph === 'menu') { s.les = { i: 0, ok: [0, 0] }; go(s, 'lesson'); out.push(['step', { i: 0 }]); }
  else if (k === 'copy' && (s.ph === 'menu' || s.ph === 'copyend')) { s.cc = { lead: s.cc ? 1 - s.cc.first : who, first: s.cc ? 1 - s.cc.first : who, step: 'lead', t: 30, l: [0, 0], used: [], want: null, tries: 0, round: 1, dud: 0 }; go(s, 'copy'); out.push(['ccgo', { who: s.cc.lead }]); }
  else if (k === 'ready' && (s.ph === 'intro' || s.ph === 'done')) { if (s.ok[who] || s.ph === 'done' && s.pt < .8) return; s.ok[who] = 1; out.push(['ok', { who }]); if (s.ok[0] && s.ok[1]) onward(s, out); }
  else if (k === 'retry' && (s.ph === 'play' && s.pt > 1 || s.ph === 'done')) { start(s, s.place, s.task, out); s.pt = 9; out.push(['retry', { who }]); }
  else if (k === 'buy' && SKILLS[a.k] && s.skill[a.k] < SKMAX && s.sp >= price(s.skill[a.k])) { s.sp -= price(s.skill[a.k]); s.skill[a.k]++; out.push(['buy', { who, k: a.k }]); }
  else if (k === 'skip' && s.ph === 'lesson') { endLesson(s, out); }
}
// first task of a place without a medal, or its first
export const next = (s, p) => { const i = PLACES[p].tasks.findIndex((_, k) => !s.medal[p + '.' + k]); return i < 0 ? 0 : i; };
function onward(s, out) {
  if (s.ph === 'intro') { go(s, 'play'); out.push(['go', {}]); return; }
  if (s.res && !s.res.medal) return start(s, s.place, s.task, out);
  if (s.task + 1 < PLACES[s.place].tasks.length) start(s, s.place, s.task + 1, out); else act(s, 0, { a: 'menu' }, out);
}
function endLesson(s, out) { s.taught = true; out.push(['taught', {}]); start(s, 0, next(s, 0), out); }

export function step(s, dt, out) {
  s.pt += dt; s.st.time += dt; if (s.pend) for (const i of [0, 1]) if (s.pend[i] && (s.pend[i].t -= dt) <= 0) counts(s, i, out);
  if (s.ph === 'intro' && s.pt > 14) onward(s, out);
  else if (s.ph === 'lesson') { const L = s.les, one = L.ok[0] + L.ok[1]; if (one === 2 && s.pt > L.at + 1.3 || one === 1 && s.pt > 75 || s.pt > 110) stepOn(s, out); }
  else if (s.ph === 'play') {
    const r = s.run, T = task(s); r.t -= dt; r.spent += dt; if (T.kind === 'sync') pair(s, out, r.spent); if (r.t <= 0) finish(s, out, false);
  } else if (s.ph === 'copy') { const c = s.cc; c.t -= dt; if (c.t <= 0 && !s.pend?.[c.step === 'lead' ? c.lead : 1 - c.lead]) c.step === 'lead' ? leadFail(s, out, 'time') : miss(s, out, null); }
}
function stepOn(s, out) { const L = s.les; if (L.i + 1 >= LESSON.length) return endLesson(s, out); s.les = { i: L.i + 1, ok: [0, 0] }; s.pt = 0; out.push(['step', { i: L.i + 1 }]); }
function finish(s, out, won) {
  const T = task(s), r = s.run, key = s.place + '.' + s.task; let m = 0;
  if (T.kind === 'sync') m = won ? (r.pts >= T.gold ? 3 : r.pts >= T.silver ? 2 : 1) : 0;
  else m = won ? (r.spent <= T.gold ? 3 : r.spent <= T.silver ? 2 : 1) : 0;
  if (!won && r.n >= Math.ceil((T.need || (T.high || T.list).length) * .6)) m = 1; const old = s.medal[key] || 0, gain = Math.max(0, m - old); if (m > old) s.medal[key] = m; s.sp += gain; s.res = { medal: m, old, gain, pts: r.pts, spent: Math.round(r.spent * 10) / 10, n: r.n }; go(s, 'done'); out.push(['done', { medal: m, gain, last: s.task + 1 === PLACES[s.place].tasks.length }]);
}

// ------------------------------------------------------------ what the gymnasts do
export function feel(s, who, e, out) {
  const st = s.st;
  if (e.k === 'crash') { st.falls[who]++; if (e.where === 'pads') st.springs[who]++; if (s.ph === 'play' && s.run) s.run.streak = 0; }
  // a trick counts only once he has stayed up: it waits here until he is off again or a moment has passed
  s.pend ??= [null, null];
  if (e.k === 'fell' || e.k === 'crash') { s.pend[who] = null; if (s.ph === 'copy') copyFell(s, who, out, e); return; }
  if (e.k === 'touch') { counts(s, who, out); return touch(s, who, e, out); }
  if (e.k === 'db') { st.db++; out.push(['db', { who, q: e.q, dh: e.dh, off: e.off }]); return; }
  if (e.k === 'pop') { const r = s.run; if (s.ph === 'play' && task(s).kind === 'launch' && r.fly === who && e.i === r.i) { r.i++; r.n++; st.pops++; out.push(['pop', { who, i: e.i }]); if (r.i >= task(s).high.length) finish(s, out, true); else { r.fly = 1 - r.fly; out.push(['swap', { fly: r.fly }]); } } return; }
  if (e.k !== 'trick') return;
  if (e.up) return;
  if (e.failed) { if (s.ph === 'copy' && !e.fell) copyFell(s, who, out, { k: 'crash', at: e.at }); if (s.ph !== 'play' || task(s).kind !== 'sync') return; }
  const T = s.ph === 'play' ? task(s) : null;
  if (T?.kind === 'sync') { const r = s.run; r.last[who] = { ok: isIt(e, WANT[T.want]), name: e.name, at: e.at, d: e.d || 0, on: r.spent, fell: !!e.failed }; pair(s, out, r.spent); }
  if (!e.failed) { counts(s, who, out); s.pend[who] = { e, t: .75 }; }
}
// he stayed on his feet (or where he wanted to land): now it counts
function counts(s, who, out) {
  const p = s.pend?.[who]; if (!p) return; s.pend[who] = null; const e = p.e, st = s.st;
  if (!e.fell) { st.tricks[who]++; st.turns[who] += Math.abs(e.quarters) / 4; st.top[who] = Math.max(st.top[who], Math.round(e.flight * 100) / 100); if (e.diff > 0) { const b = s.book[e.name]; if (!b) { s.book[e.name] = { who, n: 1, x: e.exec, d: e.diff }; out.push(['new', { who, name: e.name }]); } else { b.n++; b.x = Math.max(b.x, e.exec); } } }
  if (s.ph === 'lesson') { const l = LESSON[s.les.i].id; if (l === 'back' && !e.fell && e.to === 'feet' && Math.abs(e.quarters) === 4 || l === 'half' && !e.fell && e.to === 'feet' && Math.abs(e.halves) % 2 === 1 || l === 'land' && !e.fell && e.to === 'feet' && e.diff > 0 && e.exec >= 8) tick(s, who, out); return; }
  if (s.ph === 'copy') return copyTrick(s, who, e, out);
  if (s.ph !== 'play') return;
  const T = task(s), r = s.run;
  if (T.kind === 'relay' && who === r.turn && isIt(e, WANT[T.list[r.i]])) { r.i++; r.n++; r.turn = 1 - r.turn; out.push(['pass', { who, i: r.i }]); if (r.i >= T.list.length) finish(s, out, true); }
}
function tick(s, who, out) { const L = s.les; if (L.ok[who]) return; L.ok[who] = 1; L.at = s.pt; out.push(['tick', { who }]); }
function touch(s, who, e, out) {
  s.beat ??= [null, null]; s.beat[who] = { at: e.at, d: e.d || 0 }; const o = s.beat[1 - who];
  if (o && Math.abs(o.at - e.at) < .7) { const dt = s.beat[0].at - s.beat[1].at; out.push(['beat', { dt, e: felt(dt, (o.d + (e.d || 0)) / 2) }]); s.beat = [null, null]; }      // dt > 0: blue was first
  if (s.ph === 'lesson' && !e.bad) { const L = s.les, id = LESSON[L.i].id; L.f ??= [0, 0]; if (id === 'high' && e.flight >= 1) tick(s, who, out); if (id === 'stop' && L.f[who] > .75 && e.flight < .5) tick(s, who, out); if (id !== 'stop' || e.flight > .75) L.f[who] = e.flight; }
}
// two tricks, one from each: did they land together?
function pair(s, out, t) {
  const r = s.run, T = task(s), [a, b] = r.last, w = TUNE[s.mode].win; if (!a && !b) return;
  if (a && b && Math.abs(a.at - b.at) < .6) {
    r.last = [null, null]; if (!a.ok && !b.ok) return; const dt = a.at - b.at, e = felt(dt, (a.d + b.d) / 2);
    if (a.ok && b.ok && e <= w[2]) { const g = e <= w[0] ? 3 : e <= w[1] ? 2 : 1; r.n++; r.streak++; r.pts += g; if (g === 3) s.st.perfect++; out.push(['pair', { g, dt, n: r.n, streak: r.streak }]); if (r.n >= T.need) finish(s, out, true); }
    else { r.streak = 0; out.push(['nopair', { why: a.ok && b.ok ? 'time' : 'trick', dt, who: a.ok ? 1 : 0, name: a.ok ? b.name : a.name, fell: a.ok ? b.fell : a.fell }]); }
    return;
  }
  for (const i of [0, 1]) if (r.last[i] && t - r.last[i].on > .75) { if (r.last[i].ok) { r.streak = 0; out.push(['nopair', { why: 'alone', who: 1 - i }]); } r.last[i] = null; }
}

// ------------------------------------------------------------ copycat: do one, he copies it or takes a letter
function copyTrick(s, who, e, out) {
  const c = s.cc; if (!c || !e.real) return;                               // a plain jump or getting up is only a run-up
  if (c.step === 'lead' && who === c.lead) {
    if (c.used.some((u) => same(u, e))) { out.push(['ccused', { who, name: e.name }]); return; }
    c.want = { name: e.name, quarters: e.quarters, halves: e.halves, shape: e.shape, back: e.back, from: e.from, to: e.to }; c.used.push(c.want); if (c.used.length > 60) c.used.shift(); c.step = 'copy'; c.t = 30 * TUNE[s.mode].time; c.tries = TUNE[s.mode].tries; c.dud = 0; out.push(['ccset', { who, name: e.name }]);
  } else if (c.step === 'copy' && who !== c.lead) { if (same(c.want, e)) { out.push(['cccopy', { who, name: c.want.name }]); turn(s, out); } else if (e.at - (c.at || -9) > .1) { c.at = e.at; miss(s, out, e.name); } }
}
function copyFell(s, who, out, e) { const c = s.cc; if (!c || e.k !== 'crash') return; if (c.fw === who && Math.abs(e.at - c.fa) < 1.5) return; c.fw = who; c.fa = e.at; /* one fall costs once */ if (c.step === 'lead' && who === c.lead) leadFail(s, out, 'fell'); else if (c.step === 'copy' && who !== c.lead) miss(s, out, 'fell'); }
function leadFail(s, out, why) { const c = s.cc; c.dud++; out.push(['ccdud', { who: c.lead, why }]); turn(s, out); }
function miss(s, out, name) {
  const c = s.cc, w = 1 - c.lead; if (name && --c.tries > 0) { out.push(['ccagain', { who: w, name }]); return; }
  c.l[w]++; out.push(['letter', { who: w, n: c.l[w], name }]); if (c.l[w] >= WORD.length) return copyEnd(s, out, c.lead); turn(s, out);
}
function turn(s, out) { const c = s.cc; c.lead = 1 - c.lead; c.step = 'lead'; c.t = 30 * TUNE[s.mode].time; c.want = null; c.round++; if (c.round > 24) { const d = c.l[0] - c.l[1]; return copyEnd(s, out, d === 0 ? -1 : d < 0 ? 0 : 1); } out.push(['ccturn', { who: c.lead }]); }
function copyEnd(s, out, won) { s.cc.won = won; s.wins ??= [0, 0]; if (won >= 0) s.wins[won]++; go(s, 'copyend'); out.push(['ccend', { won }]); }

export const label = (s) => { const n = Object.keys(s.book).length, t = medals(s); return `${t} medal point${t === 1 ? '' : 's'}, ${n} trick${n === 1 ? '' : 's'}`; };
export function fun(s) {
  const t = s.st, l = [], b = (a) => (a[0] === a[1] ? -1 : a[0] > a[1] ? 0 : 1), f = b(t.falls), u = b(t.turns); if (f >= 0) l.push(`${NAMES[f]} fell on his face ${t.falls[f]} time${t.falls[f] === 1 ? '' : 's'}`); if (u >= 0) l.push(`${NAMES[u]} spent ${Math.round(t.turns[u])} somersaults upside down`);
  if (t.springs[0] + t.springs[1]) l.push(`The springs caught somebody ${t.springs[0] + t.springs[1]} times`); if (t.db) l.push(`${t.db} double bounces, ${t.pops} balloons gone`); if (t.perfect) l.push(`${t.perfect} landings at exactly the same moment`); return l.slice(0, 3);
}
