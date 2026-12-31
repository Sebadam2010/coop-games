// DOUBLE BOUNCE: the rules. Pure: no DOM, no three.js, no physics. Only the host runs them.
//   const s = newRun({ mode, lesson });   step(s, dt, out)            the clock of tasks, lesson and copycat
//   feel(s, who, e, out)                  what a gymnast did, as his own PC felt it:
//      touch { at, flight, part, bad, d }  leave  trick { ...from tricks.js, at, d }  fell  crash { where }  db { q, dh, off }  pop { i }
//      at = seconds on the host's clock when he touched the bed;  d = how late (s) his PC showed him his brother
//   act(s, who, a, out)                   buttons: menu, tour, copy, free, ready, retry, buy, skip
//   evening(s, wall clock ms)             a new evening gets new goals;  goals(s) for the menu;  open(s, place)
//   stage(s)                              what stands on the grass now: beds, places to stand, who flies
// out gets [name, data] pairs for sound and pictures on both PCs.
import * as D from './ladder.js'; import * as M from './modes.js'; import * as MM from './mode-more.js';
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const NAMES = ['Orange', 'Blue'], WORD = 'FLOP';

// tricks a task can ask for. q quarter somersaults, h half twists; move = its name for pilot.js
export const WANT = {
  tuck: { name: 'Tuck jump', q: 0, h: 0, shape: 'tuck', keys: 'Hold S in the air, let go before you land', move: 'Tuck jump' },
  pike: { name: 'Pike jump', q: 0, h: 0, shape: 'pike', keys: 'Hold D in the air, let go before you land', move: 'Pike jump' },
  half: { name: 'Half twist', q: 0, h: 1, keys: 'Tap UP once, right after take-off', move: 'Half twist jump' },
  full: { name: 'Full twist', q: 0, h: 2, keys: 'Tap UP twice, right after take-off', move: 'Full twist jump' },
  seat: { name: 'Seat drop', q: 0, h: 0, to: 'seat', keys: 'Hold D all the way down', move: 'Seat drop' },
  bdrop: { name: 'Back drop', q: 1, h: 0, back: true, to: 'back', drop: true, keys: 'Hold LEFT for a moment on the bed. Then hold F', move: 'Back drop' },
  fdrop: { name: 'Front drop', q: 1, h: 0, back: false, to: 'front', drop: true, keys: 'Hold RIGHT for a moment on the bed. Then hold F', move: 'Front drop' },
  back: { name: 'Back somersault', q: 4, h: 0, back: true, keys: 'Hold LEFT until you fly up. Then hold S, let go to open', move: 'Back somersault (tuck)' },
  front: { name: 'Front somersault', q: 4, h: 0, back: false, keys: 'Hold RIGHT until you fly up. Then hold S, let go to open', move: 'Front somersault (tuck)' },
  bpike: { name: 'Back in pike', q: 4, h: 0, back: true, shape: 'pike', keys: 'Hold LEFT until you fly up. Then hold D, let go to open', move: 'Back somersault (pike)' },
  barani: { name: 'Barani', q: 4, h: 1, back: false, keys: 'Hold RIGHT until you fly up, then F. Tap UP when you are upside down', move: 'Barani (straight)' },
  multi: { name: 'Double somersault', qmin: 8, keys: 'Get high. Hold LEFT until you fly up, then S for two turns', move: 'Double back (tuck)' },
  trick: { name: 'Trick', free: true, keys: 'Any trick, landed well', move: 'Back somersault (tuck)' },
  any: { name: 'Any somersault', q: 4, keys: 'Hold LEFT until you fly up. Then hold S, let go to open', move: 'Back somersault (tuck)' },
};
// every trick of the ladder too, by its name there with a dot: '.bar'. min: how hard it must be at least
for (const k in D.T) { const t = D.T[k]; WANT['.' + k] = { name: t.n, lad: k, q: t.q, h: t.h, to: t.to, back: t.back, keys: t.hint, move: 'rc ' + k }; }
Object.assign(WANT, { twisted: { name: 'Somersault with a twist', min: 2, test: (t) => Math.abs(t.quarters) >= 4 && Math.abs(t.halves) >= 1, keys: 'Do a somersault. Tap UP on the way', move: 'rc bar' }, triple: { name: 'Triple somersault', qmin: 12, keys: 'Very high. Then S for three turns', move: 'rc tb' } });
export const keysOf = (w, face) => (face < 0 && w.back !== undefined ? w.keys.replace(/LEFT|RIGHT/, (k) => (k === 'LEFT' ? 'RIGHT' : 'LEFT')) : w.keys);      // he faces the other way after a half twist
export const clock = (s) => !!TUNE[s.mode].clock;                                                                      // only Nasty has one
export const isIt = (t, w) => !!t && !t.fell && !t.failed && !t.up && !!w && (w.lad ? t.real && !t.stumble && D.same(D.T[w.lad], t) : w.test ? t.real && w.test(t) : w.free ? t.real && t.diff > 0 : !w.qmin ? fits(t, w) : Math.abs(t.quarters) >= w.qmin);
const fits = (t, w) => Math.abs(t.quarters) === w.q && (w.h === undefined || Math.abs(t.halves) === w.h) && (!w.shape || t.shape === w.shape) && (w.back === undefined || t.back === w.back) && t.to === (w.to || 'feet') && (w.from || 'feet') === t.from;
export const same = (a, b) => Math.abs(a.quarters) === Math.abs(b.quarters) && (!a.quarters || a.back === b.back) && Math.abs(a.halves) === Math.abs(b.halves) && a.shape === b.shape && a.to === b.to && a.from === b.from;
const like = (a, b) => Math.abs(a.quarters) === Math.abs(b.quarters) && (!a.quarters || a.back === b.back) && Math.abs(a.halves) === Math.abs(b.halves) && a.to === b.to && a.from === b.from && (!!a.quarters || !!a.halves || a.shape === b.shape);      // brothers are not judges
export const showy = (e) => !!e.real;                                       // getting up, a plain jump and a failed trick are no tricks (tricks.js decides)
export const points = (t) => Math.round((t.diff * 100 + 10) * t.exec / 10 * (1 + .1 * clamp(t.combo - 1, 0, 9)));

// ------------------------------------------------------------ the Tour. No clock, except on Nasty (time: seconds there)
// gold, silver: at most so many mistakes (launch: throws, score: tricks); sync without either, and final: at least so many points
// kinds: sync    same trick, landing together. either: each good one counts 1, together 3. min: shape it must have
//        launch  one bed, double bounces up to each height in turn (no task uses it now, nor chart and catch)
//        relay   a list of tricks, one each in turns          echo   one shows, the other repeats, then swap
//        chart   a list of exact heights in turns, tol m off  catch  a balloon over each bed: both within one jump
//        score   points together, a new trick counts double   final  jumps each, three judges: hard, clean, together (30)
// how: two lines, eight words each. The picture for a kind is in pics.js
const LIST = ['Do the next trick on the list.', 'Then it is your brother\'s turn.'], COPY = ['One of you does a trick.', 'The other does the same. 6 times.'], SHOW = (n) => ['Do tricks. Get ' + n + ' points together.', 'A new trick counts double.'], JUDGE = (n) => ['Do ' + n + ' tricks each.', 'Points: hard, clean, landing together.'];
export const PLACES = [
  { id: 'garden', name: 'The Garden', idea: 'Land together', tasks: [
    { kind: 'sync', name: 'Land together', want: 'tuck', need: 5, time: 100, gold: 12, silver: 8, how: ['Both do a tuck jump: hold S.', 'Land at the same moment. 5 times.'] },
    { kind: 'score', name: 'Get 300 points', goal: 300, time: 130, gold: 7, silver: 11, how: SHOW(300) },
    { kind: 'relay', name: 'Tricks in turns', time: 130, list: ['tuck', 'half', 'seat', 'pike', 'full', 'any'], gold: 1, silver: 4, how: LIST },
    { kind: 'sync', name: 'Collect somersaults', want: 'any', either: true, need: 8, time: 130, gold: 1, silver: 4, how: ['Do 8 somersaults, you and your brother.', 'Landing together counts as 3.'] },
  ] },
  { id: 'fair', name: 'The Fair', idea: 'Land on seat, back and front', tasks: [
    { kind: 'relay', name: 'Seat, back and front', time: 140, list: ['seat', 'bdrop', 'fdrop', 'seat', 'bdrop', 'fdrop'], gold: 1, silver: 4, how: ['Land flat on seat, back or front.', 'Do the next one. Take turns.'] },
    { kind: 'echo', name: 'Copy your brother', need: 6, time: 150, gold: 1, silver: 4, how: COPY },
    { kind: 'sync', name: 'Twist together', want: 'half', need: 5, time: 110, gold: 12, silver: 8, how: ['Both do a half twist: tap UP.', 'Land at the same moment. 5 times.'] },
    { kind: 'relay', name: 'Somersaults in turns', time: 140, list: ['back', 'front', 'full', 'back', 'front', 'any'], gold: 1, silver: 4, how: LIST },
  ] },
  { id: 'gym', name: 'The Gym', idea: 'Clean tricks, exact copies', tasks: [
    { kind: 'sync', name: 'Full twists together', want: 'full', need: 4, time: 130, gold: 9, silver: 6, how: ['Both do a full twist: tap UP twice.', 'Land at the same moment. 4 times.'] },
    { kind: 'sync', name: 'Clean tricks', want: 'trick', either: true, min: 8.5, need: 9, time: 130, gold: 2, silver: 6, how: ['Do 9 tricks with shape 8.5 or more.', 'Landing together counts as 3.'] },
    { kind: 'echo', name: 'Copy 8 tricks', need: 8, time: 180, gold: 1, silver: 4, how: ['One of you does a trick.', 'The other does the same. 8 times.'] },
    { kind: 'relay', name: 'Harder tricks in turns', time: 150, list: ['bpike', 'seat', 'barani', 'full', 'bpike', 'barani'], gold: 2, silver: 6, how: LIST },
  ] },
  { id: 'pier', name: 'The Pier', idea: 'Do it together', tasks: [
    { kind: 'sync', name: 'Back drops together', want: 'bdrop', need: 3, time: 130, gold: 7, silver: 5, how: ['Both land flat on your back.', 'Land at the same moment. 3 times.'] },
    { kind: 'score', name: 'Get 700 points', goal: 700, time: 110, gold: 9, silver: 13, how: SHOW(700) },
    { kind: 'sync', name: 'Back somersaults together', want: 'back', need: 3, time: 150, gold: 7, silver: 5, how: ['Both do a back somersault.', 'Land at the same moment. 3 times.'] },
    { kind: 'relay', name: 'A list with a double', time: 150, list: ['back', 'barani', 'full', 'bpike', 'front', 'multi'], gold: 2, silver: 6, how: LIST },
  ] },
  { id: 'stadium', name: 'The Stadium', idea: 'Three judges give points', tasks: [
    { kind: 'final', name: 'Judges: 4 tricks each', jumps: 4, par: .55, time: 100, gold: 23, silver: 18, pass: 11, how: JUDGE(4) },
    { kind: 'echo', name: 'Copy your brother', need: 6, time: 130, gold: 0, silver: 3, how: COPY },
    { kind: 'score', name: 'Get 1000 points', goal: 1000, time: 160, gold: 11, silver: 16, how: SHOW(1000) },
    { kind: 'final', name: 'The Final: 7 tricks each', jumps: 7, par: .65, time: 150, gold: 22, silver: 18, pass: 13, how: JUDGE(7) },
  ] },
  { id: 'moon', name: 'The Moon', idea: 'You fall slowly', g: 3.4, tasks: [
    { kind: 'relay', name: 'Moon tricks in turns', time: 190, list: ['back', 'front', 'multi', 'full', 'multi', 'any'], gold: 1, silver: 4, how: LIST },
    { kind: 'sync', name: 'Double somersaults', want: 'multi', either: true, need: 6, time: 190, gold: 1, silver: 4, how: ['Do 6 double somersaults, both of you.', 'Landing together counts as 3.'] },
    { kind: 'echo', name: 'Copy your brother', need: 6, time: 190, gold: 1, silver: 4, how: COPY },
    { kind: 'score', name: 'Get 1500 points', goal: 1500, time: 200, gold: 12, silver: 18, how: SHOW(1500) },
  ] },
];
export const SKILLS = { height: { name: 'Legs', line: 'jump higher', k: .22 }, spin: { name: 'Spin', line: 'turn faster', k: .05 }, twist: { name: 'Twist', line: 'twist quicker', k: .08 }, landing: { name: 'Landing', line: 'forgives crooked ones', k: .12 } };
export const SKMAX = 5, price = (lv) => 1 + lv;
export const LESSON = [
  { id: 'high', head: 'BOUNCE HIGH', line: 'Press SPACE when you sink deepest.', key: ['push'], pic: 'bounce' },
  { id: 'stop', head: 'STOP', line: 'Hold S while you land.', key: ['tuck'], pic: 'stop' },
  { id: 'back', head: 'SOMERSAULT', line: 'Hold LEFT on the bed, then S.', key: ['left', 'tuck'], want: 'any', pic: 'somersault' },
  { id: 'half', head: 'HALF TWIST', line: 'In the air: tap UP once.', key: ['up'], want: 'half', pic: 'twist' },
  { id: 'pair', head: 'LAND TOGETHER', line: 'Land at the same moment. 2 times.', key: ['push'], pic: 'sync' },
];
export const TUNE = {
  relaxed: { win: [.10, .20, .34], assist: 1, nudge: .45, early: .34, lead: .24, time: 1.35, tries: 4 }, normal: { win: [.07, .14, .24], assist: .75, nudge: .3, early: .24, lead: .22, time: 1, tries: 3 }, nasty: { win: [.05, .09, .15], assist: 0, nudge: 0, early: 0, lead: .12, time: 1, tries: 2, clock: true },
};
// how far from "together" it felt: right for one of them by his own picture is right (each sees the other d seconds late)
export const felt = (dt, d = 0) => { const a = Math.abs(dt); return Math.min(a, Math.abs(a - Math.min(d, .25))); };

// ------------------------------------------------------------ a run
export function newRun({ mode = 'normal', lesson = false } = {}) {
  const s = { v: 1, rid: Math.floor(Math.random() * 1e9), mode, ph: 'menu', pt: 0, sid: 1, place: 0, task: 0, les: { i: 0, ok: [0, 0] }, run: null, cc: null, ok: [0, 0], medal: {}, sp: 0, skill: { height: 0, spin: 0, twist: 0, landing: 0 }, book: {}, st: blank(), res: null, taught: false }; fill(s);
  if (lesson) { s.ph = 'lesson'; } return s;
}
const blank = () => ({ tricks: [0, 0], falls: [0, 0], turns: [0, 0], top: [0, 0], db: 0, pops: 0, perfect: 0, springs: [0, 0], time: 0 });
// what older saves do not have yet
const fill = (s) => { s.rec ??= { h: [0, 0], x: [0, 0] }; s.rec.q ??= {}; if (s.les && !LESSON[s.les.i]) s.les = { i: 0, ok: [0, 0] }; s.eve ??= null; s.nights ??= 0; s.wins ??= [0, 0]; s.skEdit ??= false; if (!s.tv) { s.tv = 2; for (const k of ['0.1', '1.0', '2.0', '2.2', '3.0', '4.2', '5.0', '5.2']) delete s.rec.q[k]; } return s; };      // tv: these tasks are new ones, so an old best does not fit; medals stay
// after a load: a task that was running starts again, the rest carries on
const PH = ['menu', 'lesson', 'intro', 'play', 'done', 'copy', 'copyend', 'free', 'vs', 'more', 'bid', 'blitz', 'race', 'launchpad', 'ride', 'greedy'];
export function revive(s) { if (M.clear(s) || !PH.includes(s.ph)) { s.run = null; go(s, 'menu'); } M.back(null, s); fill(s); if (!PLACES[s.place]?.tasks[s.task]) s.place = s.task = 0; s.cc && (s.cc.t = 25); if (s.ph === 'play' || s.ph === 'intro') start(s, s.place, s.task, []); s.ok = [0, 0]; s.sid++; return s; }
export const skills = (s) => { const o = {}; for (const k in SKILLS) o[k] = 1 + s.skill[k] * SKILLS[k].k; return o; };
// THE LEVELS OF THE TOUR: Easy is the tour as it always was; Medium and Hard ask for other tricks in the same places. Medals of their own (s.tl)
// rank: only tricks at least so hard count (ladder.js)
const both = (n, k, l = 'moment') => ['Both do: ' + n + '.', `Land at the same ${l}. ${k} times.`], R2 = 'Only medium tricks or harder count.', R3 = 'Only hard tricks count.', sy = (w, need) => ({ want: w, need, name: WANT[w].name + ', together', how: both(WANT[w].name, need), gold: need * 2 + 1, silver: need + 2 }), ec = (rank, need) => ({ rank, need, name: rank > 2 ? 'Copy hard tricks' : 'Copy medium tricks', how: [`One does a ${rank > 3 ? 'very hard' : rank > 2 ? 'hard' : 'medium'} trick.`, `The other does the same. ${need} times.`], gold: 2, silver: 6 }), sc = (rank, goal, gold, silver) => ({ rank, goal, name: `Get ${goal} points`, gold, silver, how: [`Get ${goal} points together.`, rank > 2 ? R3 : R2] }), re = (...list) => ({ list, gold: 2, silver: 6 }), fi = (rank) => ({ rank, how: [rank > 2 ? R3 : R2, 'Points: hard, clean, landing together.'] });
const UP = [, , {
  '0.0': sy('.bsom', 4), '0.1': sc(2, 500, 7, 11), '0.2': re('.hseat', '.bsom', '.h3', '.fsom', '.crash', '.bar'), '0.3': { want: 'twisted', need: 8, name: 'Somersaults with a twist', how: ['Do 8 somersaults with a twist.', 'Landing together counts as 3.'], gold: 2, silver: 6 },
  '1.0': { ...re('.fseat', '.hback', '.crash', '.hfront', '.lazy', '.b5'), name: 'Land without your feet' }, '1.1': ec(2, 6), '1.2': sy('full', 5), '1.3': re('.bar', '.bhalf', '.bseat', '.b5', '.f5', '.bar'),
  '2.0': sy('.bar', 4), '2.1': { want: 'any', min: 8.5, need: 9, name: 'Clean somersaults', how: ['Do 9 somersaults with shape 8.5 or more.', 'Landing together counts as 3.'] }, '2.2': ec(2, 8), '2.3': re('.bpike', '.h3', '.bhalf', '.f5', '.lazy', '.db'),
  '3.0': sy('.crash', 3), '3.1': sc(2, 1100, 9, 13), '3.2': sy('.bhalf', 3), '3.3': re('.bar', '.f7', '.bhalf', '.db', '.lazyh', '.df'),
  '4.0': fi(2), '4.1': ec(2, 6), '4.2': sc(2, 1500, 12, 17), '4.3': fi(2),
  '5.0': re('.db', '.bar', '.df', '.bhalf', '.db', '.f7'), '5.1': { need: 9, how: ['Do 9 double somersaults, both of you.', 'Landing together counts as 3.'] }, '5.2': ec(3, 5), '5.3': sc(3, 2500, 12, 18),
}, {
  '0.0': sy('.bar', 4), '0.1': sc(3, 900, 7, 11), '0.2': re('.bpike', '.lazyh', '.db', '.fullback', '.crashh', '.f7'), '0.3': { want: 'multi', need: 6, name: 'Double somersaults', how: ['Do 6 double somersaults, both of you.', 'Landing together counts as 3.'], gold: 3, silver: 8 },
  '1.0': { ...re('.bseat', '.crashh', '.lazyh', '.fullback', '.f7', '.fullfront'), name: 'Land without your feet' }, '1.1': ec(3, 5), '1.2': sy('.h3', 4), '1.3': re('.bfull', '.db', '.bpike', '.df', '.ffull', '.db'),
  '2.0': sy('.bhalf', 4), '2.1': { want: 'twisted', min: 8.5, need: 8, name: 'Clean twisted somersaults', how: ['Somersaults with a twist, shape 8.5 or more. 8 times.', 'Landing together counts as 3.'], gold: 4, silver: 9 }, '2.2': ec(3, 6), '2.3': re('.db', '.crashh', '.ffull', '.f7', '.bfull', '.df'),
  '3.0': sy('.bpike', 3), '3.1': sc(3, 1700, 9, 13), '3.2': sy('.db', 3), '3.3': re('.db', '.bfull', '.f7', '.df', '.ffull', '.hout'),
  '4.0': fi(3), '4.1': ec(3, 6), '4.2': sc(3, 2500, 12, 17), '4.3': { ...fi(3), name: 'The Final: 5 tricks each', jumps: 5 },
  '5.0': re('.tb', '.b9', '.db', '.tf', '.hout', '.f9'), '5.1': { want: 'triple', name: 'Triple somersaults', how: ['Do 6 triple somersaults, both of you.', 'Landing together counts as 3.'], gold: 3, silver: 8 }, '5.2': ec(4, 4), '5.3': sc(4, 4000, 12, 18),
}];
const TASKS = [, PLACES.map((p) => p.tasks), ...[2, 3].map((l) => PLACES.map((p, i) => p.tasks.map((t, k) => ({ ...t, ...UP[l][i + '.' + k] }))))];
export const level = (s) => clamp(s.lv?.tour ?? 1, 1, 3);
export const tasksOf = (s, p) => TASKS[level(s)][p];
export const task = (s) => tasksOf(s, s.place)?.[s.task];
// another level: its own medals and best results come out of the drawer
export function setLevel(s, l) { const o = level(s); if (l === o) return; const won = s.eve ? medals(s) - s.eve.m : 0; s.tl ??= {}; s.tl[o] = { m: s.medal, q: s.rec.q }; const x = s.tl[l] || {}; s.medal = x.m || {}; s.rec.q = x.q || {}; (s.lv ??= {}).tour = l; if (s.eve) s.eve.m = medals(s) - won; }
const hardEnough = (s, e, T = task(s)) => !T.rank || D.rank(e) >= T.rank;
export const medals = (s) => Object.values(s.medal).reduce((a, b) => a + b, 0);
export const won = (s, p) => PLACES[p].tasks.filter((_, k) => s.medal[p + '.' + k]).length;                     // tasks of a place with a medal
const enough = (m, p) => PLACES[p].tasks.filter((_, k) => m[p + '.' + k]).length >= PLACES[p].tasks.length - 1;
export const open = (s, p) => p === 0 || enough(s.medal, p - 1) || Object.values(s.tl || {}).some((x) => enough(x.m, p - 1));                        // one may stay undone
export const grav = (s) => PLACES[s.place]?.g || 9.81;
// ---- something to reach tonight: three goals, new ones each evening (8 hours apart)
export function evening(s, t) { fill(s); if (!s.eve || t - s.eve.at > 288e5) s.eve = { at: t, m: medals(s), b: Object.keys(s.book).length, need: [Math.min(8, Math.max(1, 63 + 6 - medals(s))), 3, 20], c: 0, ok: [0, 0, 0] }; else s.eve.at = t; }
export const goals = (s) => { const e = s.eve; if (!e) return []; return [['Win ' + e.need[0] + ' medal points', Math.min(e.need[0], medals(s) - e.m), e.need[0]], [e.need[1] + ' new tricks for the book', Math.min(e.need[1], Object.keys(s.book).length - e.b), e.need[1]], ['20 very clean tricks (8 or more)', Math.min(20, e.c || 0), 20]].map(([text, n, of], i) => ({ text, n, of, ok: !!e.ok[i] })); };
function reached(s, out) { const e = s.eve; if (!e) return; goals(s).forEach((g, i) => { if (!e.ok[i] && g.n >= g.of) { e.ok[i] = 1; out.push(['goal', { i, text: g.text }]); if (e.ok.every(Boolean)) { s.nights++; s.sp += 2; out.push(['evening', { n: s.nights }]); } } }); }
const oneBed = (s) => (s.ph === 'intro' || s.ph === 'play' || s.ph === 'done') && task(s)?.kind === 'launch';
export function stage(s) { if (M.on(s)) return M.stage(s);
  const on = s.ph === 'intro' || s.ph === 'play' || s.ph === 'done', T = on ? task(s) : null, one = oneBed(s), r = s.run, pl = s.ph === 'play' && r; let high = null;
  if (pl && T.kind === 'launch' && r.i < T.high.length) high = r.fly ? [0, T.high[r.i]] : [T.high[r.i], 0];
  if (pl && T.kind === 'catch' && r.i < T.list.length) high = T.list[r.i].map((h, i) => (r.got[i] === null ? h : 0));
  return { id: s.sid, place: s.place, g: grav(s), beds: one ? [0] : [-2.8, 2.8], fly: one && r ? r.fly : -1, kind: T?.kind || s.ph, nudge: s.ph === 'lesson' && LESSON[s.les.i].id === 'pair' ? .45 : pl && (T.kind === 'sync' || T.kind === 'catch' || T.kind === 'final') ? TUNE[s.mode].nudge : 0, high, bell: !!T?.bell, pi: r ? r.i : 0, pk: r ? r.i * 100 + (r.redo || 0) : 0 };
}
const go = (s, ph) => { s.pend = [null, null]; s.ph = ph; s.pt = 0; s.ok = [0, 0]; };
function start(s, p, k, out) {
  const was = oneBed(s), pl = s.place; s.place = p; s.task = k; const T = task(s); if (was !== (T.kind === 'launch') || pl !== p) s.sid++;
  s.run = { t: T.time * TUNE[s.mode].time, spent: 0, n: 0, pts: 0, streak: 0, i: 0, fly: T.kind === 'launch' ? 0 : -1, turn: 0, last: [null, null], redo: 0, miss: 0, low: [0, 0], got: [null, null], want: null, wt: 0, seen: [], left: [T.jumps || 0, T.jumps || 0], sum: [0, 0, 0], end: 0 }; s.res = null; s.ph = 'intro'; go(s, 'intro'); out.push(['card', { p, k }]);
}
const leaveOne = (s) => { if (oneBed(s)) s.sid++; };

export function act(s, who, a, out) {
  if (a.a === 'lv' && D.modeOf(s) === 'tour') { const l = clamp(a.l | 0, 1, 3); if ((s.ph === 'menu' || s.ph === 'intro') && l !== level(s)) { setLevel(s, l); out.push(['lvset', { m: 'tour', who, l }]); if (s.ph === 'intro') start(s, s.place, s.task, out); } return; }
  if (M.act(s, who, a, out)) return;
  const k = a.a;
  if (k === 'menu') { if (s.ph === 'menu') return; leaveOne(s); s.run = null; s.cc = null; go(s, 'menu'); out.push(['menu', {}]); }
  else if (k === 'tour' && s.ph !== 'lesson' && !open(s, clamp(a.p | 0, 0, PLACES.length - 1))) out.push(['locked', { who }]); else if (k === 'tour' && s.ph !== 'lesson') start(s, clamp(a.p | 0, 0, PLACES.length - 1), clamp(a.k ?? next(s, a.p | 0), 0, PLACES[a.p | 0].tasks.length - 1), out);
  else if (k === 'free' && s.ph === 'menu') { go(s, 'free'); out.push(['menu', {}]); }
  else if (k === 'lesson' && s.ph === 'menu') { s.les = { i: 0, ok: [0, 0] }; if (s.place) { s.place = 0; s.sid++; } go(s, 'lesson'); out.push(['step', { i: 0 }]); }
  else if (k === 'copy' && (s.ph === 'menu' || s.ph === 'copyend')) { s.cc = { lead: s.cc ? 1 - s.cc.first : who, first: s.cc ? 1 - s.cc.first : who, step: 'lead', t: 30, l: [0, 0], used: [], want: null, tries: 0, round: 1, dud: 0 }; go(s, 'copy'); out.push(['ccgo', { who: s.cc.lead }]); }
  else if (k === 'ready' && (s.ph === 'intro' || s.ph === 'done')) { s.ok[who] = s.ok[who] ? 0 : 1; out.push(['ok', { who }]); if (s.ok[0] && s.ok[1]) onward(s, out); }
  else if (k === 'retry' && (s.ph === 'play' && s.pt > 1 || s.ph === 'done')) { start(s, s.place, s.task, out); s.pt = 9; out.push(['retry', { who }]); }
  else if (k === 'buy' && SKILLS[a.k] && s.skill[a.k] < SKMAX && s.sp >= price(s.skill[a.k])) { s.sp -= price(s.skill[a.k]); s.skill[a.k]++; out.push(['buy', { who, k: a.k }]); }
  else if (k === 'skedit' && s.ph === 'menu') { s.skEdit = !s.skEdit; out.push(['skedit', { who, on: s.skEdit }]); }
  else if (k === 'sp' && s.skEdit && s.ph === 'menu') { const d = clamp(a.d | 0, -50, 50), next = clamp((s.sp | 0) + d, 0, 999); if (next !== s.sp) { s.sp = next; out.push(['sp', { who, d, sp: s.sp }]); } }
  else if (k === 'sell' && s.skEdit && s.ph === 'menu' && SKILLS[a.k] && s.skill[a.k] > 0) { s.skill[a.k]--; s.sp = clamp(s.sp + price(s.skill[a.k]), 0, 999); out.push(['sell', { who, k: a.k }]); }
  else if (k === 'skreset' && s.skEdit && s.ph === 'menu') { let got = 0; for (const n in SKILLS) while (s.skill[n] > 0) { s.skill[n]--; got += price(s.skill[n]); } if (got) { s.sp = clamp(s.sp + got, 0, 999); out.push(['sell', { who, k: 'all' }]); } }
  else if (k === 'ready' && s.ph === 'lesson') { tick(s, who, out, true); }
  else if (k === 'give' && s.ph === 'play' && s.pt > 1) { s.run.gave = 1; finish(s, out, false); }
  else if (k === 'skip' && s.ph === 'lesson') { endLesson(s, out); }
}
// first task of a place without a medal, or its first
export const next = (s, p) => { const i = PLACES[p].tasks.findIndex((_, k) => !s.medal[p + '.' + k]); return i < 0 ? 0 : i; };
function onward(s, out) {
  if (s.ph === 'intro') { go(s, 'play'); out.push(['go', {}]); return; }
  if (s.task + 1 < PLACES[s.place].tasks.length) return start(s, s.place, s.task + 1, out);
  const p = s.place + 1; if (PLACES[p] && open(s, p) && won(s, p) < PLACES[p].tasks.length) { start(s, p, next(s, p), out); out.push(['travel', { p }]); } else act(s, 0, { a: 'menu' }, out);
}
function endLesson(s, out) { s.taught = true; out.push(['taught', {}]); start(s, 0, next(s, 0), out); }

export function step(s, dt, out) {
  s.pt += dt; s.st.time += dt; if (M.step(s, dt, out)) return; if (s.pend) for (const i of [0, 1]) if (s.pend[i] && (s.pend[i].t -= dt) <= 0) { const k = MM.hold(s), n = out.length; counts(s, i, out); MM.release(s, k, out, n); }
  if (s.ph === 'lesson') { const L = s.les; if (L.ok[0] + L.ok[1] === 2 && s.pt > L.at + 1.6) stepOn(s, out); }
  else if (s.ph === 'play') {
    const r = s.run, T = task(s); if (clock(s)) r.t -= dt; r.spent += dt; if (T.kind === 'sync' || T.kind === 'final') pair(s, out, r.spent); if (s.ph !== 'play') return;
        if (T.kind === 'catch') { const a = r.got.findIndex((x) => x !== null); if (a >= 0 && r.spent - r.got[a] > ballWin(s)) { r.got = [null, null]; r.redo++; slip(s, 1 - a, 'late', out); } }
    if (T.kind === 'final' && !(r.left[0] + r.left[1]) && (r.end += dt) > .9) return finish(s, out, true); if (r.t <= 0 && !waits(s)) finish(s, out, false);
  } else if (s.ph === 'copy') { const c = s.cc; if (clock(s)) c.t -= dt; if (c.t <= 0 && !waits(s)) c.step === 'lead' ? leadFail(s, out, 'time') : miss(s, out, null); }
}
function stepOn(s, out) { const L = s.les; if (L.i + 1 >= LESSON.length) return endLesson(s, out); s.les = { i: L.i + 1, ok: [0, 0] }; s.pt = 0; out.push(['step', { i: L.i + 1 }]); }
const waits = (s) => !!(s.pend && (s.pend[0] || s.pend[1]));                                                     // a landed trick is still being watched: no clock runs out
const ballWin = (s) => 1.0 + .4 * (TUNE[s.mode].time - 1) * 2;
export const count = (T) => (T.kind === 'score' ? T.goal : T.kind === 'final' ? T.jumps * 2 : T.need || (T.high || T.list).length);
export const few = (T) => T.kind !== 'final' && (T.kind !== 'sync' || !!T.either);                               // the fewer the better
export const unit = (T, n) => (few(T) ? { launch: 'throw', score: 'trick' }[T.kind] || 'mistake' : 'point') + (n === 1 ? '' : 's');
// something went wrong (or a throw or a trick was used up): counted, said, never the end
function slip(s, who, why, out, d = {}) { const r = s.run; r.miss++; out.push(['oops', { who, why, n: r.miss, ...d }]); }
function finish(s, out, won) {
  const T = task(s), r = s.run, key = s.place + '.' + s.task, spent = Math.round(r.spent * 10) / 10; let m = 0, cards = null, val;
  if (T.kind === 'final') { const N = T.jumps, c = (x) => Math.round(clamp(x, 0, 10) * 10) / 10; cards = [c(r.sum[0] / (2 * N) / T.par * 8), c(r.sum[1] / (2 * N)), c(r.sum[2] / N / 3 * 10)]; val = Math.round(cards.reduce((a, b) => a + b) * 10) / 10; m = val >= T.gold ? 3 : val >= T.silver ? 2 : val >= T.pass ? 1 : 0; }
  else if (!few(T)) { val = r.pts; m = won ? (val >= T.gold ? 3 : val >= T.silver ? 2 : 1) : 0; } else { val = r.miss; m = won ? (val <= T.gold ? 3 : val <= T.silver ? 2 : 1) : 0; }
  const got = T.kind === 'score' ? r.pts : r.n; if (T.kind !== 'final' && !won && !r.gave && got >= count(T) * .6) m = 1; const old = s.medal[key] || 0, gain = Math.max(0, m - old), b = s.rec.q[key]; if (m > old) s.medal[key] = m; s.sp += gain;
  const rec = (won || T.kind === 'final') && m > 0 && (b === undefined || (few(T) ? val < b : val > b)); if (rec) s.rec.q[key] = val; const last = s.task + 1 === PLACES[s.place].tasks.length, all = won && PLACES.every((p, i) => p.tasks.every((_, k) => s.medal[i + '.' + k]));
  s.res = { medal: m, gave: !!r.gave, old, gain, pts: r.pts, spent, n: got, cards, val, rec: rec && b !== undefined, all, opens: PLACES[s.place + 1] && gain && !old && won_(s) ? s.place + 1 : 0 }; go(s, 'done'); out.push(['done', { medal: m, gain, last, cards, opens: s.res.opens }]); reached(s, out);
}
const won_ = (s) => won(s, s.place) === PLACES[s.place].tasks.length - 1;                                          // this medal opened the next place

// ------------------------------------------------------------ what the gymnasts do
export function feel(s, who, e, out) { const k = MM.hold(s), n = out.length; feel_(s, who, e, out); MM.release(s, k, out, n); }      // silly settings on: no records
function feel_(s, who, e, out) {
  const st = s.st; M.feel(s, who, e, out);
  // a trick counts only once he has stayed up: it waits here until he lands again or a moment has passed
  s.pend ??= [null, null]; if (e.k === 'crash') { st.falls[who]++; if (e.where === 'pads') st.springs[who]++; }
  if (e.k === 'fell' || e.k === 'crash') { const p = s.pend[who]; s.pend[who] = null; if (p) zero(s, who, p.e, out); if (e.k === 'crash') bust(s, who, e.at, 'fell', out); return; }
  if (e.k === 'touch') { counts(s, who, out); return touch(s, who, e, out); }
  if (e.k === 'db') { if (s.ph === 'play' && task(s).kind === 'launch' && who === s.run.fly && e.q > .12) s.run.miss++; st.db++; out.push(['db', { who, q: e.q, dh: e.dh, off: e.off }]); return; }
  if (e.k === 'pop' && s.ph === 'play' && task(s).kind === 'catch') { const r = s.run, L = task(s).list; if (e.i !== r.i || r.got[who] !== null) return; r.got[who] = r.spent; if (r.got[1 - who] === null) return; const dt = Math.abs(r.got[0] - r.got[1]); r.got = [null, null]; r.i++; r.n++; r.redo = 0; out.push(['both', { i: r.i, dt }]); if (r.i >= L.length) finish(s, out, true); return; }
  if (e.k === 'pop') { const r = s.run; if (s.ph === 'play' && task(s).kind === 'launch' && r.fly === who && e.i === r.i) { r.i++; r.n++; st.pops++; out.push(['pop', { who, i: e.i }]); if (r.i >= task(s).high.length) finish(s, out, true); else { r.fly = 1 - r.fly; out.push(['swap', { fly: r.fly }]); } } return; }
  if (e.k !== 'trick' || e.up) return;                                      // getting up is never a trick
  if (e.failed || e.fell || s.ph === 'copy' && e.stumble) { zero(s, who, e, out); if (!e.fell) bust(s, who, e.at, 'miss', out); return; }
  counts(s, who, out); s.pend[who] = { e, t: STAY };
}
export const STAY = .75;
// a failed trick is worth nothing: in the final it uses up a jump, in a pair it is the wrong trick
function zero(s, who, e, out) {
  if (s.ph !== 'play') return; const T = task(s), r = s.run; if (T.kind === 'final') { if (r.left[who] < 1) return; r.left[who]--; r.n++; out.push(['mark', { who, name: e.name, left: r.left[who], x: 0 }]); } else if (T.kind !== 'sync') return;
  r.last[who] = { ok: false, name: e.name, at: e.at, d: e.d || 0, on: r.spent, fell: true, x: 0 }; pair(s, out, r.spent);
}
// one fall costs once, however many things it breaks
function bust(s, who, at, why, out) {
  if (s.ph === 'play') s.run.streak = 0; s.bust ??= [null, null]; const b = s.bust[who]; if (at !== undefined && b !== null && Math.abs(at - b) < 1.5) return; s.bust[who] = at ?? null;
  if (s.ph === 'copy') { const c = s.cc; if (c.step === 'lead' && who === c.lead) leadFail(s, out, why); else if (c.step === 'copy' && who !== c.lead) miss(s, out, why); }
  else if (s.ph === 'play') { const r = s.run, T = task(s); if (T.kind === 'relay' && who === r.turn || T.kind === 'echo' && who === (r.want ? 1 - r.turn : r.turn) || T.either || T.kind === 'score') slip(s, who, why, out); }
}
// he stayed on his feet (or where he wanted to land): now it counts
function counts(s, who, out) {
  const w = s.pend?.[who]; if (!w) return; s.pend[who] = null; const e = w.e, st = s.st;
  if (e.real) { st.tricks[who]++; st.turns[who] += Math.abs(e.quarters) / 4; st.top[who] = Math.max(st.top[who], Math.round(e.flight * 100) / 100); if (e.diff > 0) { const b = s.book[e.name]; if (!b) { s.book[e.name] = { who, n: 1, x: e.exec, d: e.diff }; out.push(['new', { who, name: e.name }]); } else { b.n++; b.x = Math.max(b.x, e.exec); } if (s.eve && e.exec >= 8) s.eve.c = (s.eve.c || 0) + 1; const p = points(e); if (p > s.rec.x[who]) s.rec.x[who] = p; reached(s, out); } }
  if (s.ph === 'lesson') { const l = LESSON[s.les.i].id; if (l === 'back' && e.to === 'feet' && Math.abs(e.quarters) === 4 || l === 'half' && e.to === 'feet' && Math.abs(e.halves) % 2 === 1) tick(s, who, out); return; }
  if (s.ph === 'copy') return copyTrick(s, who, e, out);
  if (s.ph !== 'play') return;
  const T = task(s), r = s.run;
  if (T.kind === 'sync' || T.kind === 'final') {
    const fin = T.kind === 'final'; if (fin) { if (!e.real || r.left[who] < 1) return; if (!hardEnough(s, e, T)) return void out.push(['easy', { who, name: e.name, l: T.rank }]); r.left[who]--; r.n++; r.sum[0] += e.diff; r.sum[1] += e.exec; out.push(['mark', { who, name: e.name, left: r.left[who], x: e.exec }]); }
    const it = fin || isIt(e, WANT[T.want]), ok = it && (!T.min || e.exec >= T.min); r.last[who] = { ok, name: e.name, at: e.at, d: e.d || 0, on: r.spent, fell: false, x: it && !ok ? e.exec : 0 }; pair(s, out, r.spent);
  } else if (T.kind === 'relay' && who === r.turn && isIt(e, WANT[T.list[r.i]])) { r.i++; r.n++; r.turn = 1 - r.turn; out.push(['pass', { who, i: r.i }]); if (r.i >= T.list.length) finish(s, out, true); }
  else if (T.kind === 'relay') { if (who === r.turn && e.real && e.from === 'feet') slip(s, who, 'trick', out, { name: e.name }); }
  else if (T.kind === 'score' && e.real && e.diff > 0) { if (!hardEnough(s, e, T)) return void out.push(['easy', { who, name: e.name, l: T.rank }]); const fresh = !r.seen.includes(e.name), p = points(e) * (fresh ? 2 : 1); if (fresh) r.seen.push(e.name); r.pts += p; r.n++; r.miss++; out.push(['pts', { who, p, fresh }]); if (r.pts >= T.goal) finish(s, out, true); }
  else if (T.kind === 'echo' && e.real) {
    if (!r.want) { if (who !== r.turn) return; if (!hardEnough(s, e, T)) return void out.push(['easy', { who, name: e.name, l: T.rank }]); if (r.prev && like(r.prev, e)) { out.push(['ccused', { who }]); return; } r.want = r.prev = { name: e.name, quarters: e.quarters, halves: e.halves, shape: e.shape, back: e.back, from: e.from, to: e.to }; r.dud = 0; out.push(['echo', { who, name: e.name }]); }
    else if (who !== r.turn) { if (like(r.want, e)) { r.want = null; r.turn = who; r.n++; out.push(['echoed', { who, n: r.n }]); if (r.n >= T.need) finish(s, out, true); } else if (e.from === 'feet') { slip(s, who, 'trick', out, { name: e.name, want: r.want.name }); if (++r.dud > 2) { r.want = null; out.push(['noecho', { who }]); } } }
  }
}
function tick(s, who, out, skip = false) { const L = s.les; if (L.ok[who]) return; L.ok[who] = 1; L.at = s.pt; out.push(['tick', { who, skip }]); }
function touch(s, who, e, out) {
  s.beat ??= [null, null]; s.beat[who] = { at: e.at, d: e.d || 0 }; const o = s.beat[1 - who];
  if (o && Math.abs(o.at - e.at) < .7) { const dt = s.beat[0].at - s.beat[1].at; out.push(['beat', { dt, e: felt(dt, (o.d + (e.d || 0)) / 2) }]); if (s.ph === 'lesson' && LESSON[s.les.i].id === 'pair' && Math.min(s.les.fl?.[1 - who] || 0, e.flight) > .6 && felt(dt, (o.d + (e.d || 0)) / 2) < .16 && (s.les.n = (s.les.n || 0) + 1) >= 2) { tick(s, 0, out); tick(s, 1, out); } s.beat = [null, null]; }      // dt > 0: blue was first
  const h = grav(s) * (e.flight || 0) ** 2 / 8; if (h > s.rec.h[who] && h < 9 && s.place !== 5 && !e.bad) { s.rec.h[who] = Math.round(h * 100) / 100; reached(s, out); }
  if (s.ph === 'play' && task(s).kind === 'chart' && who === s.run.turn && h > .3) { const r = s.run, T = task(s), off = h - T.list[r.i], tol = T.tol * (s.mode === 'relaxed' ? 1.4 : s.mode === 'nasty' ? .7 : 1); if (Math.abs(off) <= tol) { r.i++; r.n++; r.turn = 1 - r.turn; out.push(['level', { who, i: r.i, h }]); if (r.i >= T.list.length) finish(s, out, true); } else { if (off < 0) r.low[who] = r.i + 1; else if (r.low[who] === r.i + 1) { r.low[who] = 0; slip(s, who, 'high', out, { off }); } out.push(['offmark', { who, off }]); } return; }
  if (s.ph === 'lesson') (s.les.fl ??= [0, 0])[who] = e.flight || 0; if (s.ph === 'lesson' && !e.bad) { const L = s.les, id = LESSON[L.i].id; L.f ??= [0, 0]; if (id === 'high' && e.flight >= 1) tick(s, who, out); if (id === 'stop' && L.f[who] > .75 && e.flight < .5) tick(s, who, out); if (id !== 'stop' || e.flight > .75) L.f[who] = e.flight; }
}
// two tricks, one from each: did they land together?
function pair(s, out, t) {
  const r = s.run, T = task(s), [a, b] = r.last, w = TUNE[s.mode].win; if (!a && !b) return;
  if (a && b && Math.abs(a.at - b.at) < .6) {
    r.last = [null, null]; const dt = a.at - b.at, e = felt(dt, (a.d + b.d) / 2); if (!a.ok && !b.ok) { shapeless(s, a, b, out); return; }
    if (a.ok && b.ok && e <= w[2]) { const g = e <= w[0] ? 3 : e <= w[1] ? 2 : 1; r.n += T.kind === 'final' ? 0 : T.either ? 3 : 1; r.streak++; r.pts += g; r.sum[2] += g; if (g === 3) s.st.perfect++; out.push(['pair', { g, dt, n: r.n, streak: r.streak }]); if (T.need && r.n >= T.need) finish(s, out, true); }
    else if (T.either) { for (const i of [0, 1]) if ([a, b][i].ok) single(s, i, out); shapeless(s, a, b, out); } else if (T.kind === 'final') r.streak = 0;
    else { r.streak = 0; out.push(['nopair', { why: a.ok && b.ok ? 'time' : 'trick', dt, who: a.ok ? 1 : 0, name: a.ok ? b.name : a.name, fell: a.ok ? b.fell : a.fell }]); }
    return;
  }
  for (const i of [0, 1]) if (r.last[i] && t - r.last[i].on > .75 && !s.pend?.[1 - i]) { const l = r.last[i]; r.last[i] = null; if (!l.ok) shapeless(s, l, l, out, i); else if (T.either) { single(s, i, out); if (s.ph !== 'play') return; } else if (T.kind !== 'final') { r.streak = 0; out.push(['nopair', { why: 'alone', who: 1 - i }]); } }
}

const single = (s, who, out) => { if (s.ph !== 'play') return; const r = s.run; r.n++; r.streak = 0; out.push(['one', { who, n: r.n }]); if (r.n >= task(s).need) finish(s, out, true); };
const shapeless = (s, a, b, out, i = -1) => { [a, b].forEach((l, k) => { if (l.x && (i < 0 || !k)) slip(s, i < 0 ? k : i, 'shape', out, { x: l.x }); }); };

// ------------------------------------------------------------ copycat: do one, he copies it or takes a letter
function copyTrick(s, who, e, out) {
  const c = s.cc; if (!c || !e.real || e.failed || e.fell || e.up || e.stumble) return;                                // only cleanly landed tricks count
  if (c.step === 'lead' && who === c.lead) {
    if (MM.ccnot(s, who, e, out)) return; const L = D.get(s, 'copy'); if (D.rank(e) < L) { out.push(['easy', { who, name: e.name, l: L }]); return; } if (c.used.some((u) => same(u, e))) { out.push(['ccused', { who, name: e.name }]); return; }
    c.want = { name: e.name, quarters: e.quarters, halves: e.halves, shape: e.shape, back: e.back, from: e.from, to: e.to, x: e.exec }; c.used.push(c.want); if (c.used.length > 60) c.used.shift(); c.step = 'copy'; c.t = 30 * TUNE[s.mode].time; c.tries = MM.tries(s) || TUNE[s.mode].tries + (D.get(s, 'copy') > 2 ? 1 : 0); c.dud = 0; out.push(['ccset', { who, name: e.name }]);
  } else if (c.step === 'copy' && who !== c.lead) { if (same(c.want, e) && MM.clean(s, c.want, e, who, out)) { out.push(['cccopy', { who, name: c.want.name }]); if (MM.lastGone(s)) return copyEnd(s, out, who); turn(s, out); } else if (e.at - (c.at || -9) > .1) { c.at = e.at; miss(s, out, e.name); } }
}
// harder levels: he may miss his own trick once more for each level before the turn is gone
function leadFail(s, out, why) { const c = s.cc; if (why !== 'time' && (c.lf = (c.lf || 0) + 1) < D.get(s, 'copy')) { out.push(['ccmore', { who: c.lead, left: D.get(s, 'copy') - c.lf }]); return; } c.dud++; out.push(['ccdud', { who: c.lead, why }]); if (MM.lastGone(s)) return copyEnd(s, out, 1 - c.lead); turn(s, out); }
function miss(s, out, name) {
  const c = s.cc, w = 1 - c.lead; if (name && --c.tries > 0) { out.push(['ccagain', { who: w, name }]); return; }
  if (MM.saved(s, out)) return turn(s, out); c.l[w]++; out.push(['letter', { who: w, n: c.l[w], name }]); if (c.l[w] >= MM.word(s).length) { if (MM.last(s, w, out)) return turn(s, out); return copyEnd(s, out, c.lead); } turn(s, out);
}
function turn(s, out) { const c = s.cc; c.lead = 1 - c.lead; c.step = 'lead'; c.t = 30 * TUNE[s.mode].time; c.want = null; c.lf = 0; c.round++; if (c.round > MM.rounds(s)) { const d = c.l[0] - c.l[1]; return copyEnd(s, out, d === 0 ? -1 : d < 0 ? 0 : 1); } out.push(['ccturn', { who: c.lead }]); }
function copyEnd(s, out, won) { s.cc.won = won; s.wins ??= [0, 0]; if (won >= 0 && !MM.silly(s)) s.wins[won]++; go(s, 'copyend'); out.push(['ccend', { won }]); }

export const label = (s) => { const n = Object.keys(s.book).length, t = medals(s); return `${t} medal point${t === 1 ? '' : 's'}, ${n} trick${n === 1 ? '' : 's'}`; };
export function fun(s) {
  const t = s.st, l = [], b = (a) => (a[0] === a[1] ? -1 : a[0] > a[1] ? 0 : 1), f = b(t.falls), u = b(t.turns); if (f >= 0) l.push(`${NAMES[f]} fell on his face ${t.falls[f]} time${t.falls[f] === 1 ? '' : 's'}`); if (u >= 0) l.push(`${NAMES[u]} spent ${Math.round(t.turns[u])} somersaults upside down`);
  if (t.springs[0] + t.springs[1]) l.push(`The springs caught somebody ${t.springs[0] + t.springs[1]} times`); if (t.db) l.push(`${t.db} double bounces, ${t.pops} balloons gone`); if (t.perfect) l.push(`${t.perfect} landings at exactly the same moment`); return l.slice(0, 3);
}
