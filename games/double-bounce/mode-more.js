// DOUBLE BOUNCE, plug-in "more": ADD ONE (together), TODAY'S LIST (together, new every day), SILLY SETTINGS for free
// jumping, Copycat and Add One, and the RULES of Copycat (word, which tricks, clean, tries, last chance).
// Pure: no DOM, no three.js; runs in node. Pictures: mode-more-pics.js, screens and sound: mode-more-view.js.
//
// ============================================================ HOW TO PLUG IT IN
// The hooks are those of PLAN.md, "Modes as plug-ins". Four of them must be called ALWAYS, also while on(s) is false, because the
// silly settings live in free jumping and in Copycat too:   act   step (it gives false then)   body   and in the view frame, key.
// What the hooks cannot do is the list PLUG below: find the first text (it is there once), put the second in its place. MM is this module.
// `node mode-more-check.mjs` does all that in memory (mode-more-tools/hub.mjs stands in for modes.js) and tells which text it cannot find.
//
// STATE  s.more = { best, hx, sl, stamps, g }: best routine, rules of Copycat, silly switches, stamps by date; g is the game that runs.
//   g = { kind: 'add' | 'day' | 'rules', step, ok, list: [trick], who, pos, hearts, ... }     steps: intro play over show end | watch
//   a trick = { n name, q quarter somersaults, h half twists, b backwards, s shape, f from, t to, w who added it }
// Buttons: add, day, horse, ready (NEXT, again: taken back), moreagain, morewatch, moreout, moretell, silly { k }, hx { k, v }, menu
import { Pilot, MOVES } from './pilot.js'; import { PAGES } from './mode-more-pics.js'; import * as L from './ladder.js';
export const PLUG = {
  'rules.js': [
    ["import * as V from './", "import * as MM from './mode-more.js';\nimport * as V from './"],
    ["export function feel(s, who, e, out) {", "export function feel(s, who, e, out) { const k = MM.hold(s), n = out.length; feel_(s, who, e, out); MM.release(s, k, out, n); }      // silly settings on: no records\nfunction feel_(s, who, e, out) {"],
    ["if (c.used.some((u) => same(u, e)))", "if (MM.ccnot(s, who, e, out)) return; if (c.used.some((u) => same(u, e)))"],
    ["from: e.from, to: e.to }; c.used.push(c.want);", "from: e.from, to: e.to, x: e.exec }; c.used.push(c.want);"],
    ["c.tries = TUNE[s.mode].tries;", "c.tries = MM.tries(s) || TUNE[s.mode].tries;"],
    ["if (same(c.want, e)) { out.push(['cccopy', { who, name: c.want.name }]); turn(s, out); }", "if (same(c.want, e) && MM.clean(s, c.want, e, who, out)) { out.push(['cccopy', { who, name: c.want.name }]); if (MM.lastGone(s)) return copyEnd(s, out, who); turn(s, out); }"],
    ["out.push(['ccdud', { who: c.lead, why }]); turn(s, out);", "out.push(['ccdud', { who: c.lead, why }]); if (MM.lastGone(s)) return copyEnd(s, out, 1 - c.lead); turn(s, out);"],
    ["c.l[w]++; out.push(['letter', { who: w, n: c.l[w], name }]); if (c.l[w] >= WORD.length) return copyEnd(s, out, c.lead);", "if (MM.saved(s, out)) return turn(s, out); c.l[w]++; out.push(['letter', { who: w, n: c.l[w], name }]); if (c.l[w] >= MM.word(s).length) { if (MM.last(s, w, out)) return turn(s, out); return copyEnd(s, out, c.lead); }"],
    ["if (c.round > 24)", "if (c.round > MM.rounds(s))"],
    ["if (won >= 0) s.wins[won]++;", "if (won >= 0 && !MM.silly(s)) s.wins[won]++;"],
  ],
  'online.js': [
    ["import * as R from './rules.js';", "import * as R from './rules.js'; import * as MM from './mode-more.js';"],
    ["const st = R.stage(this.s),", "const st = MM.dress(R.stage(this.s), this.s),"],          // the switches go to both bodies with the stage
  ],
  'main.js': [
    ["import * as R from './rules.js';", "import * as R from './rules.js'; import * as MM from './mode-more.js';"],
    ["R.grav(se.s) * e.flight", "(F.gv || 9.81) * e.flight"],
    ["shout(R.WORD.slice(0, d.n),", "shout(MM.word(se.s).slice(0, d.n),"],
    ["one letter. 4 letters lose.`", "one letter. ${MM.word(se.s).length} letters lose.`"],
    ["'fell' : 'wrong trick'}", "'fell' : d.name === 'ROUGH' ? 'not clean enough' : 'wrong trick'}"],
    ["<span class=\"lets\">${[...R.WORD].map(", "<span class=\"lets\">${[...MM.word(s)].map("],
    ["<div class=\"lets\" style=\"${css(i)}\">${[...R.WORD].map(", "<div class=\"lets\" style=\"${css(i)}\">${[...MM.word(s)].map("],
    ["data-a=\"copy\">Play again</button>", "data-a=\"copy\">Play again</button><button class=\"btn alt\" data-a=\"horse\">Rules</button>"],
    ["<button class=\"go\" data-a=\"copy\">", "<button class=\"go\" data-a=\"horse\">"],                // the menu opens the rules first; ENTER twice starts
  ],
};

const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), G = 9.81, MOON = 3.4;
export const hash = (a, b = 0) => { let t = (a * 7919 + b * 104729 + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const id = 'more', KINDS = { add: { name: 'Add One', line: 'Do his trick. Then add one more' }, day: { name: 'Today\'s list', line: 'A new list of tricks every day' } };
export const on = (s) => !!s && s.ph === 'more' && !!s.more?.g;
export const pages = (kind) => (PAGES[kind] || PAGES.add).map(([svg, text]) => ({ svg, text }));
const blank = () => ({ best: null, hx: { word: 'FLOP', only: 'all', clean: false, tries: 0, last: true }, sl: { on: {}, k: 0, wind: 1, wt: 9 }, stamps: {}, g: null });
const mine = (s) => { const b = blank(), m = (s.more ??= b); for (const k in b) if (m[k] === undefined) m[k] = b[k]; for (const k in b.hx) if (m.hx[k] === undefined) m.hx[k] = b.hx[k]; return m; };

// ============================================================ TRICKS
export const TUNE = { hearts: 3, max: 16, near: 3, twice: 2, stay: .75, hide: 5, heartAt: [6, 11], tog: .4 };
export const short = (n) => n.replace(/ \((tuck|pike|straight)\)$/, '').replace(/ jump$/, (x) => (/^(Tuck|Pike|Straight)/.test(n) ? x : ''));
export const small = (e, w = 0) => ({ n: short(e.name), q: Math.abs(e.quarters), h: Math.abs(e.halves), b: !!e.quarters && !!e.back, s: e.shape, f: e.from, t: e.to, w });
// brothers are not judges: the shape counts only where it is the whole trick
export const alike = (a, b) => a.q === b.q && a.h === b.h && a.b === b.b && a.f === b.f && a.t === b.t && (!!a.q || !!a.h || a.t !== 'feet' || a.s === b.s);
const jump = (t) => !t.q && !t.h && t.t === 'feet';
// may this trick be added now? '' yes
export const mayAdd = (list, t) => (list.slice(-TUNE.near).some((x) => alike(x, t)) ? 'soon' : list.filter((x) => alike(x, t)).length >= TUNE.twice ? 'often' : '');
// its keys, for somebody who looks this way now
export function keysOf(t, face = 1) {
  const k = []; if (t.f !== 'feet') return k; if (t.q < 3 && /back|front/.test(t.t)) k.push(t.b === face > 0 ? '←' : '→', 'F'); else if (t.q >= 3) k.push(t.b === face > 0 ? '←' : '→', t.s === 'pike' ? 'D' : t.s === 'straight' ? 'F' : 'S'); else if (t.t === 'seat') k.push('D'); else if (!t.h && t.t === 'feet') k.push(t.s === 'pike' ? 'D' : 'S'); for (let i = 0; i < Math.min(4, t.h); i++) k.push('↑'); return k;
}
// does he know it from before the ladder? Then that one: it is jumped higher, never straight from sitting
const known = (t) => Object.entries(MOVES).some(([n, m]) => !/^(rc|bz|more)/.test(n) && !m.seat && (m.som || 0) === Math.round(t.q / 4) && (!t.q || m.dir === (t.b ? -1 : 1)) && (m.tw?.[0] || 0) === t.h);
// its name for the pilot; what he does not know yet he learns here (only for "show me", watching and the test bots)
export function moveOf(t) {
  { const k = t.lad || Object.keys(L.T).find((n) => L.T[n].l > 1 && L.same(L.T[n], { quarters: t.q, halves: t.h, to: t.t, back: t.b, shape: t.s })); if (k && t.f === 'feet' && !(t.t === 'feet' && known(t))) return 'rc ' + k; }
  if (t.q === 1 && !t.h && /back|front/.test(t.t)) return t.t === 'back' ? 'Back drop' : 'Front drop';
  const som = Math.round(t.q / 4), dir = t.b ? -1 : 1; for (const n in MOVES) { const m = MOVES[n]; if ((m.som || 0) === som && (!som || m.dir === dir) && (m.tw?.[0] || 0) === t.h && !!m.seat === (t.t === 'seat') && (som || t.h || m.seat || m.shape === t.s) && (!som || t.h || m.shape === (t.s === 'loose' ? 'tuck' : t.s))) return n; }
  for (const n in MOVES) { const m = MOVES[n]; if (som && m.som === som && m.dir === dir && (m.tw?.[0] || 0) === t.h) return n; }
  const n = `more:${som}${dir}${t.h}${t.t}`; MOVES[n] ??= t.t === 'seat' ? { som: 0, seat: true, ...(t.h ? { tw: [t.h, 0] } : {}), fly: .7 + t.h * .16 } : som ? { dir, som, shape: som > 1 ? 'tuck' : 'straight', ...(t.h ? { tw: [t.h, som > 1 ? .95 : .1] } : {}), more: 1.05, fly: Math.min(1.9, .9 + som * .35 + t.h * .08) } : { som: 0, tw: [t.h, 0], fly: Math.min(1.6, .7 + t.h * .16) }; return n;
}

// ============================================================ WHAT EACH OF THEM SEES
// from the fifth trick on pictures hide, first from him who jumps, later from both. What he has done this time stays open;
// what went wrong last time stays open for his brother
const rank = (g, i) => hash(g.seed, i + 1), hides = (n, watch) => (watch ? (n < 9 ? 0 : Math.min(n - 3, Math.round((n - 8) * 1.3))) : n < TUNE.hide ? 0 : Math.min(n, (n - 4) * 2 - 1));
export function open(g, viewer, i) {
  if (g.step !== 'play' || i < g.pos || g.all) return true; const n = g.list.length, w = viewer !== g.who; if (w && g.peek?.includes(i)) return true; let r = 0; for (let k = 0; k < n; k++) if (rank(g, k) < rank(g, i)) r++; return r >= hides(n, w);
}

// ============================================================ THE HOST: start, buttons, clock
const to = (g, step) => { g.step = step; g.pt = 0; g.ok = [0, 0]; };
const two = () => ({ i: 0, got: [0, 0], at: [0, 0], d: [0, 0], tog: 0, miss: [0, 0], wait: 0, res: [] });
export function start(s, kind, out, quick) {
  const m = mine(s), g = { kind, step: 'intro', pt: 0, t: 0, ok: [0, 0], seed: Math.floor(Math.random() * 1e6), pend: [null, null], fell: [-9, -9], list: [], who: 0, pos: 0, hearts: TUNE.hearts, won: 0 }; if (s.ph !== 'more' || m.g?.show) s.sid++;
  if (kind === 'add') { g.who = m.g?.kind === 'add' ? 1 - (m.g.first || 0) : hash(g.seed, 9) < .5 ? 0 : 1; g.first = g.who; g.turn = 1; g.bad = [0, 0]; g.added = [0, 0]; g.miss = {}; g.peek = []; g.sad = 0; }
  if (kind === 'day') { g.day = today(); } if (kind !== 'rules') level(s, g);
  m.g = g; s.ph = 'more'; s.pt = 0; s.cc = null; s.run = null; s.res = null; out.push(['moremode', { kind }]); if (quick) begin(s, out);
}
// how hard (ladder.js). Add One: the trick that is added must be this hard; more hearts on Hard and Insane. Today's list: one list for each level.
// best and stamps are those of Easy as before; the other levels have their own in bestL and stampL
function level(s, g) { g.lv = L.get(s, g.kind); if (g.kind === 'day') g.list = daily(g.day, g.lv); else g.hearts = g.max = TUNE.hearts + Math.max(0, g.lv - 2); }
export function relevel(s) { const g = on(s) ? s.more.g : null; if (g && ['add', 'day'].includes(g.kind) && g.step === 'intro') level(s, g); }
export const bestOf = (m, l = 1) => (l > 1 ? m?.bestL?.[l] : m?.best) || null, stampOf = (m, day, l = 1) => (l > 1 ? m?.stampL?.[l]?.[day] : m?.stamps?.[day]) || 0;
const easy = (g, t) => (g.lv || 1) > 1 && L.rank({ quarters: t.q, halves: t.h, to: t.t, shape: t.s, back: t.b }) < g.lv;
function begin(s, out) { const g = s.more.g; if (g.kind === 'day') return together(s, out); to(g, 'play'); out.push(['go', { from: 0 }], ['moreturn', { who: g.who, n: 0, first: 1 }]); }
// both do the whole list at the same time, on the big stage. re: a trick that went wrong is tried again (today's list)
function together(s, out) { const g = s.more.g; g.show = two(); g.re = g.kind === 'day'; g.all = 1; s.sid++; to(g, 'show'); g.pend = [null, null]; out.push(['go', { from: 0 }], ['moreshow', { n: g.list.length }]); }
export function stage(s) { const g = s.more.g; return { id: s.sid, place: g.step === 'show' || g.show ? 4 : 1, g: G, beds: [-2.8, 2.8], fly: -1, kind: 'more', nudge: g.step === 'show' ? .3 : 0, high: null, bell: false, pi: 0, pk: 0, watch: g.step === 'watch' ? g.w : null, rd: g.w?.n || 0 }; }

export function act(s, who, a, out) {
  const k = a.a, g = on(s) ? s.more.g : null; if (k === 'silly') return sillyAct(s, who, a, out); if (k === 'hx') return hxAct(s, who, a, out);
  const free = s.ph === 'menu' || s.ph === 'copyend' || g && ['end', 'over', 'intro', 'rules'].includes(g.step);
  if ((k === 'add' || k === 'day') && free) { start(s, k, out); return true; }
  if (k === 'horse' && (free || s.ph === 'copy' && s.cc?.round < 2)) { start(s, 'rules', out); s.more.g.step = 'rules'; s.more.g.by = who; return true; }
  if (!g) return false; if (k === 'menu') { s.sid++; s.more.g = null; s.ph = 'moreoff'; return false; }
  const end = g.step === 'end', next = k === 'ready' && ['intro', 'over', 'rules', 'show'].includes(g.step) || k === 'moreagain' && end && g.pt > .5;
  if (next) { g.ok[who] = g.ok[who] ? 0 : 1; out.push(['moreok', { who, on: g.ok[who] }]); if (g.ok[0] && g.ok[1]) onward(s, out); }
  else if (k === 'ready' && g.step === 'watch') unwatch(s, out);
  else if (k === 'morewatch' && (end || g.step === 'over' || g.step === 'intro' && bestOf(s.more, g.lv))) { const l = g.step === 'intro' ? bestOf(s.more, g.lv).list : g.list; if (l.length) { g.w = { l, back: g.step, n: (g.w?.n || 0) + 1, seen: [0, 0] }; to(g, 'watch'); out.push(['morewatch', { n: l.length }]); } }
  else if (k === 'moreout' && canOut(g)) { const [t] = g.list.splice(g.pos, 1); g.miss = {}; g.peek = []; if (!g.list.length) g.pos = 0; out.push(['moreout', { who, name: t.n }]); }
  else if (k === 'morestop' && g.step === 'play') { g.stop ??= [0, 0]; g.stop[who] = g.stop[who] ? 0 : 1; out.push(['moreok', { who, on: g.stop[who] }]); if (g.stop[0] && g.stop[1]) over(s, out, 'stop'); }
  return true;
}
// a trick that he cannot do: after two mistakes on it either of them may take it off the list
export const canOut = (g) => g.step === 'play' && g.pos < g.list.length && (g.miss?.[g.pos] || 0) >= 2;
function onward(s, out) {
  const g = s.more.g; if (g.step === 'intro') return begin(s, out); if (g.step === 'rules') { const by = g.by || 0; s.more.g = null; s.sid++; s.ph = 'menu'; s.pt = 0; s.cc = null; out.push(['morecopy', { who: by }]); g.go = 1; return copyGo(s, by, out); }
  if (g.step === 'over') return g.list.length ? together(s, out) : finish(s, out); if (g.step === 'show') return finish(s, out); if (g.step === 'end') return start(s, g.kind, out, true);
}
// Copycat itself stays in rules.js: this is what its button did. Kept here word for word, so that no import goes in a circle
function copyGo(s, who, out) { const c = s.more.last0 === undefined ? who : 1 - s.more.last0; s.more.last0 = c; s.cc = { lead: c, first: c, step: 'lead', t: 30, l: [0, 0], used: [], want: null, tries: 0, round: 1, dud: 0 }; s.ph = 'copy'; s.pt = 0; s.ok = [0, 0]; out.push(['ccgo', { who: c }]); }
const unwatch = (s, out) => { const g = s.more.g, b = g.w.back; to(g, b); out.push(['moreseen', {}]); };

export function back(F, s) { if (F) { F.mm = null; } const g = on(s) ? s.more.g : null; if (!g) return; g.pend = [null, null]; if (g.show) { g.show.wait = 0; } }
export function run(s, dt) { if (on(s)) { const g = s.more.g; g.t += dt; g.pt += dt; } }
export function step(s, dt, out) {
  sillyStep(s, dt, out); if (!on(s)) return false; const g = s.more.g; g.t += dt; g.pt += dt;
  if (g.step === 'play') { const p = g.pend[g.who]; if (p && (p.left -= dt) <= 0) settle(s, out); }
  else if (g.step === 'show') showStep(s, dt, out);
  return true;
}

// ============================================================ WHAT THE GYMNASTS DO
export function feel(s, who, e, out) {
  const m = s.more; if (e.k === 'touch' && m?.sl?.on.auto && !e.bad && silliable(s)) surprise(s, out); if (!on(s)) return; const g = m.g;
  if (g.step === 'watch') { if (e.k === 'watched' && e.n === g.w.n) { g.w.seen[who] = 1; if (g.w.seen[0] && g.w.seen[1]) unwatch(s, out); } return; }
  if (g.step === 'show') return showFeel(s, who, e, out); if (g.step !== 'play' || who !== g.who) return;
  if (e.k === 'touch') return settle(s, out);                                                      // he is on the bed again: the trick before it is safe
  const fell = e.k === 'crash' || e.k === 'fell' || e.k === 'trick' && e.fell;
  if (fell) { if (g.t - g.fell[who] < 1.6) return; g.fell[who] = g.t; g.pend[who] = null; if (!g.pos && !g.list.length) { out.push(['morefree', { who }]); return; } return wrong(s, 'fell', '', out); }
  if (e.k !== 'trick' || e.up) return; if (e.failed) return g.list.length || g.pos ? wrong(s, 'missed', '', out) : void out.push(['morefree', { who }]); if (!e.real) return;
  settle(s, out); if (g.step !== 'play' || who !== g.who) return; const t = small(e, who), want = g.list[g.pos];
  if (want ? !alike(want, t) && jump(t) : false) return;                                          // S to brake, D to steer: a jump on its own is never a mistake
  g.pend[who] = { t, left: TUNE.stay, x: e.exec }; if (want ? alike(want, t) : !mayAdd(g.list, t) && !easy(g, t)) out.push(['morehit', { who, i: g.pos, t, add: !want }]);
}
function settle(s, out) {
  const g = s.more.g, who = g.who, p = g.pend[who]; if (!p) return; g.pend[who] = null; const want = g.list[g.pos];
  if (want) { if (!alike(want, p.t)) return wrong(s, 'other', p.t.n, out); g.pos++; out.push(['moregood', { who, i: g.pos, n: g.list.length }]); return; }
  if (easy(g, p.t)) { out.push(['easy', { who, name: p.t.n, l: g.lv }]); return; }
  const no = mayAdd(g.list, p.t); if (no) { out.push(['moreused', { who, why: no, name: p.t.n }]); return; }
  g.list.push(p.t); g.added[who]++; const n = g.list.length; out.push(['moreadd', { who, t: p.t, n }]); if (silly(s)) g.sad = 1; g.won = Math.max(g.won, n); if (n > (g.top?.length || 0)) g.top = g.list.slice();
  if (TUNE.heartAt.includes(n) && g.hearts < (g.max || TUNE.hearts) && (g.hl || 0) < n) { g.hl = n; g.hearts++; out.push(['moreheart', { n: g.hearts }]); } if (n >= TUNE.max) return over(s, out, 'all');
  g.who = 1 - who; g.pos = 0; g.miss = {}; g.peek = []; g.stop = [0, 0]; g.turn++; g.pend = [null, null]; out.push(['moreturn', { who: g.who, n }]);
}
function wrong(s, why, name, out) {
  const g = s.more.g, i = g.pos, want = g.list[i]; g.hearts--; g.bad[g.who]++; g.miss[i] = (g.miss[i] || 0) + 1; if (want && !g.peek.includes(i)) g.peek.push(i); g.pos = 0;
  out.push(['moreoops', { who: g.who, why, name, i, want: want && open({ ...g, pos: i }, 1 - g.who, i) ? want.n : '', left: g.hearts }]); if (g.hearts <= 0) over(s, out, 'hearts');
}
function over(s, out, why) {
  const g = s.more.g, m = s.more; g.list = g.top || []; g.all = 1; g.why = why; const n = g.list.length; g.rec = n >= 2 && !g.sad && !silly(s) && n > (bestOf(m, g.lv)?.n || 0); g.was = bestOf(m, g.lv)?.n || 0;
  if (g.rec) { const b = { n, list: g.list.slice(), at: today() }; if ((g.lv || 1) > 1) (m.bestL ??= {})[g.lv] = b; else m.best = b; } to(g, 'over'); out.push(['moreover', { n, why, rec: g.rec }]);
}

// ============================================================ BOTH AT ONCE: the routine at the end, and today's list
export const near = (a, b, d) => { const x = Math.abs(a - b); return Math.min(x, Math.abs(x - Math.min(d, .25))); };       // right for one of them by his own picture is right
function showFeel(s, who, e, out) {
  const g = s.more.g, h = g.show, want = g.list[h.i]; if (!want || h.got[who]) return;
  const fell = e.k === 'crash' || e.k === 'fell' || e.k === 'trick' && e.fell;
  if (fell) { if (g.t - g.fell[who] < 1.6) return; g.fell[who] = g.t; const had = g.pend[who]; g.pend[who] = null; if (had || g.t > 3) bad(s, who, 'fell', out); return; }
  if (e.k === 'touch') return keepIt(s, who, out); if (e.k !== 'trick' || e.up || !e.real && !e.failed) return; if (e.failed) return bad(s, who, 'missed', out);
  const t = small(e, who); if (!alike(want, t)) { if (!jump(t)) bad(s, who, 'other', out, t.n); return; } g.pend[who] = { t, left: TUNE.stay, at: e.at, d: e.d || 0 }; out.push(['moreland', { who, i: h.i }]);
}
function keepIt(s, who, out) { const g = s.more.g, h = g.show, p = g.pend[who]; if (!p) return; g.pend[who] = null; h.got[who] = 1; h.at[who] = p.at; h.d[who] = p.d; both(s, out); }
function bad(s, who, why, out, name = '') { const g = s.more.g, h = g.show; h.miss[who]++; if (!g.re) h.got[who] = -1; out.push(['morebad', { who, why, name, i: h.i, re: g.re }]); if (!g.re) both(s, out); }
function both(s, out) {
  const g = s.more.g, h = g.show; if (!h.got[0] || !h.got[1]) return; const ok = h.got[0] > 0 && h.got[1] > 0, dt = h.at[0] - h.at[1], tog = ok && near(h.at[0], h.at[1], (h.d[0] + h.d[1]) / 2) < TUNE.tog; if (tog) h.tog++; h.res.push(tog ? 2 : ok ? 1 : 0); h.i++; h.got = [0, 0]; h.at = [0, 0];
  out.push(['moreboth', { i: h.i, n: g.list.length, tog, ok, dt }]); if (h.i >= g.list.length) finish(s, out);
}
function showStep(s, dt, out) { const g = s.more.g; for (const i of [0, 1]) if (g.step === 'show' && g.pend[i] && (g.pend[i].left -= dt) <= 0) keepIt(s, i, out); }
function finish(s, out) {
  const g = s.more.g, h = g.show, m = s.more; if (g.kind === 'day' && h) { const all = h.i >= g.list.length, n = h.miss[0] + h.miss[1]; g.medal = !all ? 0 : n <= DAY.gold ? 3 : n <= DAY.silver ? 2 : 1; const l = g.lv || 1; g.old = stampOf(m, g.day, l); if (g.medal > g.old) { if (l > 1) ((m.stampL ??= {})[l] = { [g.day]: g.medal }); m.stamps[g.day] = Math.max(l > 1 ? 0 : g.medal, m.stamps[g.day] || 0) || (l > 1 ? 1 : 0); } const k = Object.keys(m.stamps).sort(); while (k.length > 60) delete m.stamps[k.shift()]; }
  to(g, 'end'); out.push(['moreend', { kind: g.kind, tog: h?.tog || 0, n: g.list.length, medal: g.medal }]);
}

// ============================================================ TODAY'S LIST: the same for both, made from the date
export const DAY = { n: 5, gold: 2, silver: 6 };
const D = (n, q, h, b, s, t = 'feet') => ({ n, q, h, b, s, f: 'feet', t, w: 0 }), EASY = [D('Tuck jump', 0, 0, false, 'tuck'), D('Pike jump', 0, 0, false, 'pike'), D('Half twist', 0, 1, false, 'loose'), D('Full twist', 0, 2, false, 'loose'), D('Seat drop', 0, 0, false, 'pike', 'seat')], FLIP = [D('Back somersault', 4, 0, true, 'tuck'), D('Front somersault', 4, 0, false, 'tuck')], HARD = [D('Barani', 4, 1, false, 'straight'), D('Back full', 4, 2, true, 'straight'), D('Double back', 8, 0, true, 'tuck'), D('Double front', 8, 0, false, 'tuck'), D('1½ twist', 0, 3, false, 'loose')];
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const RISE = [, , [1, 2, 2, 2, 2], [2, 3, 2, 3, 3], [3, 4, 3, 4, 4]];
export function daily(day, lv = 1) {
  const k = [...day].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7), wd = new Date(day + 'T12:00').getDay(), hard = wd === 0 || wd === 6 ? 2 : wd % 2, l = []; let r = 0; const pick = (p) => { const f = p.filter((t) => !l.some((x) => alike(x, t))), a = f.length ? f : p; return a[Math.floor(hash(k, ++r) * a.length)]; };
  if (lv > 1) { for (const x of RISE[lv]) { const p = L.ofLevel(x).filter((n) => { const t = L.T[n]; return t.q !== 1 && !l.some((o) => o.lad === n); }), n = p[Math.floor(hash(k + lv, ++r) * p.length)], t = L.T[n]; l.push({ ...D(t.n, t.q, t.h, !!t.back, t.shape || t.m.shape || 'loose', t.to), lad: n }); } return l; }
  for (const p of [EASY, FLIP, EASY, hard > 1 ? HARD : hash(k, 50) < .5 ? FLIP : EASY, hard ? HARD : FLIP]) l.push({ ...pick(p) }); return l;
}

// ============================================================ THE RULES OF COPYCAT
export const word = (s) => s?.more?.hx?.word || 'FLOP', tries = (s) => s.more?.hx?.tries || 0, rounds = (s) => Math.max(24, word(s).length * 6);
const hx = (s) => s.more?.hx || {};
export const tidyWord = (w) => String(w || '').toUpperCase().replace(/[^A-ZÄÖÜÅÆØÉÈÇÑ]/g, '').slice(0, 8);
function hxAct(s, who, a, out) {
  if (!(s.ph === 'more' && s.more.g?.step === 'rules')) return true; const h = mine(s).hx, k = a.k; if (k === 'word') { const w = tidyWord(a.v); if (w.length < 3) return true; h.word = w; } else if (k === 'only') h.only = h.only === 'som' ? 'all' : 'som'; else if (k === 'clean') h.clean = !h.clean; else if (k === 'last') h.last = !h.last; else if (k === 'tries') h.tries = [0, 1, 2, 3, 5].includes(a.v) ? a.v : 0; else return true;
  s.more.g.ok = [0, 0]; out.push(['morerule', { who, k }]); return true;
}
export function ccnot(s, who, e, out) { if (hx(s).only !== 'som' || Math.abs(e.quarters) >= 4) return false; out.push(['ccnot', { who, name: e.name }]); return true; }
export function clean(s, want, e, who, out) { if (!hx(s).clean || e.exec >= want.x - .05) return true; out.push(['ccrough', { who, x: e.exec, need: want.x }]); e.name = 'ROUGH'; return false; }
// out of letters: once in a game he may set one trick. His brother cannot do it: he gives the last letter back and stays in
export function last(s, w, out) { const c = s.cc; if (!hx(s).last || c.lc?.[w]) return false; (c.lc ??= [0, 0])[w] = 1; c.last = 1; out.push(['cclast', { who: w }]); return true; }
export const lastGone = (s) => !!s.cc?.last;
export function saved(s, out) { const c = s.cc; if (!c.last) return false; c.last = 0; c.l[c.lead]--; out.push(['ccsaved', { who: c.lead }]); return true; }

// ============================================================ SILLY SETTINGS
export const SILLY = [['moon', 'Moon', 'You fall slowly'], ['springs', 'Super springs', 'Every jump goes higher'], ['slow', 'Slow landing', 'Slow near the bed'], ['heads', 'Giant heads', ''], ['tiny', 'Tiny brother', 'Your brother gets small'], ['huge', 'Huge brother', 'Your brother gets big'], ['icy', 'Icy socks', 'You slide. R: middle'], ['sticky', 'Sticky bed', 'The bed holds you'], ['flip', 'Upside down', 'The picture turns over'], ['wind', 'Wind', 'It blows you sideways']].map(([id, name, line]) => ({ id, name, line }));
export const silliable = (s) => !!s && (['free', 'copy', 'copyend'].includes(s.ph) || on(s) && s.more.g.kind === 'add' && s.more.g.step !== 'watch');
// what is on now, or null. tiny and huge: 1 orange, 2 blue
export const silly = (s) => { if (!silliable(s)) return null; const o = s.more?.sl?.on; if (!o || !SILLY.some((x) => o[x.id])) return null; return o; };
export const looks = (s) => silly(s) || (s.ph === 'ride' ? s.ride?.tw : null) || null;                    // what the picture shows: silly settings, or the twist of Let It Ride
export const dress = (st, s) => { const o = silly(s); if (o) st.silly = { ...o, wind: o.wind ? s.more.sl.wind : 0 }; return st; };
function flick(s, id, who, out, auto) { const l = mine(s).sl, o = l.on, x = SILLY.find((q) => q.id === id); if (!x) return; o[id] = o[id] ? 0 : id === 'tiny' || id === 'huge' ? 2 - who : 1; if (o[id] && (id === 'tiny' || id === 'huge')) { const q = id === 'tiny' ? 'huge' : 'tiny'; if (o[q] === o[id]) o[q] = 0; } if (s.more.g?.kind === 'add' && o[id]) s.more.g.sad = 1; out.push(['moresilly', { id, on: o[id], who, auto: auto ? 1 : 0 }]); }
function sillyAct(s, who, a, out) { if (!silliable(s)) return true; const l = mine(s).sl; if (a.k === 'auto') { l.on.auto = l.on.auto ? 0 : 1; l.k = 0; out.push(['moresilly', { id: 'auto', on: l.on.auto, who }]); if (l.on.auto) surprise(s, out, true); } else if (a.k === 'none') { l.on = {}; out.push(['moresilly', { id: 'none', on: 0, who }]); } else flick(s, a.k, who, out); return true; }
// surprise: every eighth landing of the two together one switch changes; never more than three at once
function surprise(s, out, now) { const l = s.more.sl; l.k++; if (!now && l.k % 8) return; const act = SILLY.filter((x) => l.on[x.id]), off = SILLY.filter((x) => !l.on[x.id] && x.id !== l.last); const pool = act.length >= 3 || act.length > 1 && Math.random() < .35 ? act : off, x = pool[Math.floor(Math.random() * pool.length)]; l.last = x.id; flick(s, x.id, Math.random() < .5 ? 0 : 1, out, true); }
function sillyStep(s, dt, out) { const l = s.more?.sl; if (!l) return; if (s.ph === 'menu' || s.ph === 'lesson' || s.ph === 'intro' || s.ph === 'play' || on(s) && s.more.g.kind === 'day') { if (Object.keys(l.on).length) l.on = {}; return; } if (l.on.wind && silliable(s) && (l.wt -= dt) < 0) { l.wt = 7 + Math.random() * 5; l.wind = -Math.sign(l.wind || 1) * (.7 + Math.random() * .3); out.push(['moregust', { v: l.wind }]); } }
// with silly settings on nothing is written into records, book, goals, medals and skill points: they are put back as they were
const KEEP = ['rec', 'book', 'eve', 'wins', 'st'];
export function hold(s) { if (!silly(s)) return null; const k = { sp: s.sp, nights: s.nights }; for (const x of KEEP) k[x] = s[x] === undefined ? undefined : JSON.stringify(s[x]); return k; }
export function release(s, k, out, n = 0) { if (!k) return; s.sp = k.sp; s.nights = k.nights; for (const x of KEEP) if (k[x] !== undefined) { const v = JSON.parse(k[x]); if (s[x] && typeof s[x] === 'object') { for (const q in s[x]) if (!(q in v)) delete s[x][q]; Object.assign(s[x], v); } else s[x] = v; } for (let i = out.length - 1; i >= n; i--) if (['new', 'goal', 'evening'].includes(out[i][0])) out.splice(i, 1); }

// ------------------------------------------------------------ what the switches do to a body (F = Floor of online.js), on its own PC, 60 times a second
export const FEEL = { slow: .36, hold: .34, stick: .05, spring: 1.27, top: 5, wind: 1.15, slide: .34, reach: 1.15 };
const slowAt = (i) => (i.phase === 'down' ? 1 : FEEL.slow + (1 - FEEL.slow) * clamp(((i.height ?? 0) - .12) / .75, 0, 1) ** 1.5);
// a world that can run slower: so many quarter steps, and the counting of tricks goes with it
function slowable(F) {
  if (F.w.mmPace !== undefined) return; for (const w of [F.w, F.hw]) { w.mmPace = 1; w.mmAcc = 0; w.step60 = function () { this.mmAcc += 4 * this.mmPace; let n = 0; while (this.mmAcc >= .999) { this.mmAcc -= 1; this.step(1 / 240); n++; } for (const g of this.gyms) g.report(); for (const b of this.beds) b.draw(); }; }
  const J = F.J, st = J.step.bind(J); let q = 0, ev = []; J.step = (i, e) => { ev.push(...e); q += F.w.mmPace; if (q < .999 && !e.length) return []; q = Math.max(0, q - 1); return st(i, ev.splice(0)); };
  const h = F.hg, fd = h.feed.bind(h); h.feed = (a, age) => fd(a, age * F.hw.mmPace);
}
export function body(F, now) {
  const st = F.st, g = F.g; if (!st || !g) return; const L = st.silly, i = g.info, m = (F.mm ??= {}); if (m.g !== g) Object.assign(m, { g, x0: g.place?.x ?? g.home.x, stick: 0, vy: 0, dem: '', w: 0 });
  if (st.kind === 'more') watching(F, st, m); const gr = L?.moon ? MOON : st.g || G; if (F.gv !== gr) { F.w.gravity = F.hw.gravity = F.gv = gr; F.up = gr < 9 ? 1.2 : undefined; }
  if (L?.slow || L?.sticky) slowable(F);
  if (F.w.mmPace !== undefined) {
    let p = L?.slow ? slowAt(i) : 1; if (L?.sticky && i.phase === 'bed') { if (m.vy < -1.2 && i.vy >= -.25 && !m.held) { m.stick = FEEL.hold; m.held = 1; F.out.push({ k: 'push', q: .2, stick: 1 }); } } else if (i.phase !== 'bed') m.held = 0; if (i.vy < -1.2 || i.phase !== 'bed') m.vy = i.vy; if (m.stick > 0) { m.stick -= 1 / 60; p = FEEL.stick; if (m.stick <= 0) m.vy = 0; }
    if (F.held > 0 && i.phase === 'bed') F.held = Math.max(0, F.held - (1 - p) / 60); F.w.mmPace = p; F.hw.mmPace = L?.slow ? slowAt(F.hg.info) : 1;
  }
  const home = g.place || (g.place = { x: g.home.x, z: g.home.z });
  if (L?.icy) { if (g.input.reset) home.x = m.x0; for (const e of F.out) if (e.k === 'touch' && !e.bad && !e.mm) { e.mm = 1; const d = home.x - m.x0, v = g.P[0] / g.mass, s = Math.abs(d) > FEEL.reach * .8 ? -Math.sign(d) : Math.abs(v) > .15 ? Math.sign(v) : hash(Math.round(e.at * 100)) < .5 ? -1 : 1; home.x = m.x0 + clamp(d + s * FEEL.slide * (.6 + hash(Math.round(e.at * 100), 3)), -FEEL.reach, FEEL.reach); g.P[0] = clamp(v + s * .45, -.9, .9) * g.mass; } }
  else if (home.x !== m.x0 && !st.vs) home.x = m.x0;
  if (L?.wind && i.phase === 'air') { const v = g.P[0] / g.mass, a = L.wind * FEEL.wind / 60; if (Math.abs(v + a) < 1 || Math.abs(v + a) < Math.abs(v)) g.P[0] += a * g.mass; }
  for (const e of F.out) if (e.mm) delete e.mm;
}
// I leave the bed: super springs. True: nobody else has to look at this bounce
export function leave(F, e) { const st = F.st, L = st?.silly; if (L?.springs && e.v > 2.2) { const top = Math.sqrt(2 * F.gv * FEEL.top), v = Math.min(Math.max(top, e.v), e.v * FEEL.spring); F.push = v - e.v; return true; } return false; }
export function go(F) { if (F.mm) F.mm.dem = ''; }
// ---- watching a routine: the pilot plays both gymnasts, everybody his own
export function spec(t, face) { const n = moveOf(t), m = MOVES[n]; return { name: n, ...m, ...(m.dir && face < 0 ? { dir: -m.dir } : {}) }; }
function watching(F, st, m) {
  if (!st.watch) { if (m.dem) { m.dem = ''; F.pilot = null; F.demo = 1; } return; } const key = st.watch.n, l = st.watch.l; if (m.dem !== key) { m.dem = key; m.i = 0; F.pilot = null; }
  F.out = F.out.filter((e) => e.k !== 'shown'); if (F.pilot) return; if (m.i < l.length) { if (F.g.info.phase === 'down') return; F.pilot = new Pilot(F.g, 'perfect'); F.pilot.want(spec(l[m.i], F.g.info.face)); F.demo = 2; m.i++; }
  else if (!F.demo && m.done !== key) { m.done = key; F.out.push({ k: 'watched', n: key }); }
}
// which trick of the routine my gymnast is at while watching, for the pictures
export const watchAt = (F) => (F.mm?.dem ? Math.max(0, (F.mm.i || 1) - 1) : -1);

// ============================================================ BOTS, for tests (H = Hands of online.js). Human: they mix up tricks they cannot see
const POOL = { first: ['Tuck jump', 'Half twist jump', 'Seat drop', 'Pike jump', 'Back somersault (tuck)'], beginner: ['Tuck jump', 'Half twist jump', 'Seat drop', 'Pike jump', 'Full twist jump', 'Back somersault (tuck)', 'Front somersault (tuck)'], average: ['Half twist jump', 'Seat drop', 'Pike jump', 'Full twist jump', 'Tuck jump', 'Back somersault (tuck)', 'Front somersault (tuck)', 'Back somersault (pike)', 'Double back (tuck)', 'Barani (straight)'], master: null };
const asked = (n) => { const m = MOVES[n]; return { n, q: m.drop ? 1 : 4 * (m.som || 0), h: m.tw?.[0] || 0, b: !!(m.som || m.drop) && m.dir < 0, s: m.shape || (m.seat ? 'pike' : m.drop ? 'straight' : 'loose'), f: 'feet', t: m.seat ? 'seat' : m.drop ? (m.dir < 0 ? 'back' : 'front') : 'feet' }; };
export function wish(H) {
  const s = H.se.s, g = s.more.g, me = H.se.me; if (H.idle || !g || g.step === 'watch') return ''; const pool = POOL[H.level] || Object.keys(MOVES).filter((n) => !n.startsWith('more:') && !/Triple|Double full|straight\)$/.test(n) || /Barani|Rudy|Back full/.test(n));
  if (H.p.stage === 'go' || H.p.stage === 'load') return H.want;
  if (g.step === 'show') { const h = g.show; return h.got[me] || g.pend[me] ? '' : moveOf(g.list[h.i] || g.list[0]); } if (g.step !== 'play' || g.who !== me || g.pend[me]) return '';
  const key = g.turn + '/' + g.pos + '/' + g.bad[me] + '/' + (g.list[g.pos] ? Math.floor(g.t / 25) : 0); if (H.mk !== key) { H.mk = key; const w = g.list[g.pos], seen = w && (open(g, me, g.pos) ? .995 : open(g, 1 - me, g.pos) ? .97 : ({ first: .72, beginner: .78, average: .86, master: .93 }[H.level] || 1));
    if (w) H.mv = H.r() < seen ? moveOf(w) : pool[Math.floor(H.r() * pool.length)]; else { const l = pool.filter((n) => !mayAdd(g.list, asked(n))), a = l.length ? l : pool; H.mv = a[Math.floor(H.r() * a.length)]; } }
  return H.mv;
}
