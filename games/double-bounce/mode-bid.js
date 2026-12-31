// DOUBLE BOUNCE: the mode I CAN DO THAT, against each other. Pure: no DOM, no three.js; runs in node.
// A card sets a task ("Back somersaults in 6 bounces"). In turns: ONE MORE, or SHOW ME! Then the last bidder must do what he said.
// Done: 1 point. Missed: his brother may try the same number for 2 points, or pass. First to 5. No clocks.
//
// The host alone changes s.bid. What a body did is decided on its own PC: body() marks each landing (e.bd = number of the attempt) whose
// flight began after the lamps were lit ON HIS OWN SCREEN, so a delay never costs or gives anybody a bounce.
// steps:   intro -> bid -> roll -> warm -> try -> (second -> warm -> try) -> res -> bid ... -> end
// buttons: { a: 'bid' } start, 'ready' (intro, both), 'bidup' k: the new number, 'bidshow' k: the number doubted, 'bidswap' (both: other card),
//          'bidgo' = Q, 'bidquit', 'bidtry', 'bidpass', 'bidnext', 'bidheck' k 0..3, 'bidagain' (both), 'menu'
// out:     bdmode bdok bdcard bdup bdroll bdwarm bdgo bdland bdundo bdres bdsecond bdpass bdheck bdend
import * as D from './ladder.js';
export const id = 'bid';
export const KINDS = { bid: { name: 'I can do that', line: 'Say how many you can do. Then do it' } };
export const WIN = 5, FREE = .5, HOLD = .8, ROLL = 2.6, READ = 5;                      // FREE: smaller hops use no bounce; HOLD: s until a landing is safe
export const on = (s) => !!s && s.ph === 'bid' && !!s.bid;
const hash = (a, b = 0) => { let t = (a * 7919 + b * 104729 + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// ------------------------------------------------------------ the cards
// f(S, i, L): looks at one landing i, raises S.n if it counts, or says why it does not. S.n is the counter. L: the list of the list card.
// i: q quarter turns, h half twists (signed), b back, fr / to body parts, sh shape, x shape score, f seconds in the air, d difficulty, nm name, r a real trick
// b: bounces;  from: first bid;  max: highest bid;  top(S, left): most that is still possible;  lab(i): word under the lamp;  land: how he must land, in plain words
// typ: what a beginner, an average and a very good player reach half the time (measured: mode-bid-check.mjs rate);  go: how a bot does it
const som = (i) => i.q >= 4, SB = 'Back somersault (tuck)', SF = 'Front somersault (tuck)', TW = { 1: 'Half twist jump', 2: 'Full twist jump' }, FEET = 'You must land on your feet', ANY = 'Feet, seat, back or belly: all count';
const spin = (k) => TW[k] || `Spin ${k}`, up1 = (S) => { S.n++; return ''; }, best = (S, k, no) => { if (k > S.n) { S.n = k; return ''; } return no; };
const each = (ok, no) => (S, i) => (ok(i) ? up1(S) : no), row = (ok, no) => (S, i) => { if (!ok(i)) { S.cur = 0; return no; } S.cur++; return best(S, S.cur, 'Counts again from ' + S.cur); };
const rowTop = (S, l) => Math.max(S.n, S.cur + l), any = () => 99, kindOf = (i) => `${i.q}/${Math.abs(i.h)}/${i.q ? +i.b : ''}/${i.to}/${i.sh === 'straight' ? 'loose' : i.sh}`;
export const CARDS = [
  { id: 'back', t: 'Back somersaults', land: ANY, b: 7, from: 1, max: 7, typ: [2,4,4], f: each((i) => som(i) && i.b, 'Not a back somersault'), go: () => SB },
  { id: 'half1', t: 'Half twists in ONE jump', land: FEET, b: 2, from: 1, max: 8, typ: [2,4,4], one: 1, f: (S, i) => { if (i.to !== 'feet') return 'Not on your feet'; const k = Math.abs(i.h); return best(S, k, k ? `Only ${k} this time` : 'No twist'); }, top: any, lab: (i) => Math.abs(i.h), go: (S, l, n) => spin(n) },
  { id: 'lback', t: 'Landings on your back', b: 9, from: 1, max: 9, typ: [3,3,4], f: each((i) => i.to === 'back', 'Not on your back'), go: () => 'Back drop' },
  { id: 'diff', t: 'Different tricks. No fall!', land: ANY, b: 9, from: 2, max: 9, typ: [4,6,6], nofall: 1, f: (S, i) => { const k = kindOf(i); if (S.k[k]) return 'Same trick again'; S.k[k] = 1; return up1(S); }, go: (S, l) => VAR[l][S.i % VAR[l].length] },
  { id: 'swap', t: 'Back, front, back, front ...', sub: 'Somersaults, in this order', land: ANY, b: 8, from: 1, max: 8, typ: [1,3,4], f: (S, i) => { const want = S.n % 2 ? 'front' : 'back'; return som(i) && i.b === (want === 'back') ? up1(S) : `Now a ${want} somersault`; }, go: (S) => (S.n % 2 ? SF : SB) },
  { id: 'seat', t: 'Landings on your seat', b: 8, from: 1, max: 8, typ: [3,3,4], f: each((i) => i.to === 'seat', 'Not on your seat'), go: () => 'Seat drop' },
  { id: 'low', t: 'LOW somersaults', sub: 'Less than 1.3 seconds in the air', land: ANY, b: 6, from: 1, max: 6, typ: [2,4,3], f: (S, i) => (!som(i) ? 'No somersault' : i.f >= 1.3 ? `Too high: ${i.f.toFixed(2)} s` : up1(S)), lab: (i) => i.f.toFixed(2), fly: 1.14, go: () => SB },
  { id: 'list', t: 'Follow the list', sub: 'How many steps?', b: 10, from: 2, max: 8, typ: [3,5,5], list: 1, f: (S, i, L) => { const w = L[S.n]; return w && STEPS[w].ok(i) ? up1(S) : w ? 'Now: ' + STEPS[w].t : ''; }, go: (S, l, n, L) => STEPS[L[S.n]]?.go || SB },
  { id: 'front', t: 'Front somersaults', land: ANY, b: 6, from: 1, max: 6, typ: [2,4,4], f: each((i) => som(i) && !i.b, 'Not a front somersault'), go: () => SF },
  { id: 'score', t: 'ONE perfect somersault', sub: 'How many shape points out of 10?', land: ANY, b: 2, from: 5, max: 10, typ: [8,9,9], one: 1, f: (S, i) => (!som(i) ? 'No somersault' : best(S, Math.floor(i.x + .001), `Shape ${i.x.toFixed(1)}`)), top: any, lab: (i) => i.x.toFixed(1), go: () => SB },
  { id: 'stair', t: '1 half twist, then 2, then 3 ...', sub: 'Every time one more. How far?', land: FEET, b: 8, from: 2, max: 8, typ: [2, 4, 4], f: (S, i) => { if (i.to !== 'feet') return 'Not on your feet'; const k = Math.abs(i.h), w = S.n + 1; return k === w ? up1(S) : `Did ${k}. Now ${w}`; }, lab: (i) => Math.abs(i.h), go: (S) => spin(S.n + 1) },
  { id: 'chain', t: 'Somersaults in a row', sub: 'No plain jump between them', land: ANY, b: 8, from: 1, max: 8, typ: [2,3,4], f: row(som, 'Start again from 0'), top: rowTop, go: () => SB },
  { id: 'belly', t: 'Landings on your belly', b: 9, from: 1, max: 9, typ: [2,2,3], f: each((i) => i.to === 'front', 'Not on your belly'), go: () => 'Front drop' },
  { id: 'turns', t: 'Somersault turns', sub: 'A double counts 2, a triple 3', land: ANY, b: 6, from: 1, max: 18, typ: [2,4,8], f: (S, i) => { if (!som(i)) return 'No somersault'; S.n += i.q >> 2; return ''; }, top: (S, l) => S.n + 4 * l, lab: (i) => i.q >> 2, go: (S, l) => (l > 1 ? 'Double back (tuck)' : SB) },
  { id: 'clean', t: 'Clean somersaults', sub: 'Shape 7 or more', land: ANY, b: 6, from: 1, max: 6, typ: [2,4,4], f: (S, i) => (!som(i) ? 'No somersault' : i.x >= 7 ? up1(S) : `Shape ${i.x.toFixed(1)}. You need 7`), lab: (i) => i.x.toFixed(1), go: () => SB },
  { id: 'nofeet', t: 'Landings without your feet', sub: 'In a row: seat, back or belly', b: 8, from: 1, max: 8, typ: [2,4,5], up: 1, f: (S, i) => { if (i.to === 'feet') { S.cur = 0; return 'Feet! Start again from 0'; } S.cur++; return best(S, S.cur, 'Counts again from ' + S.cur); }, top: rowTop, go: (S) => (S.cur ? 'Swivel' : 'Seat drop') },
  { id: 'halves', t: 'Half twists, all together', land: FEET, b: 3, from: 4, max: 14, typ: [6, 9, 11], f: (S, i) => { if (i.to !== 'feet') return 'Not on your feet'; if (!i.h) return 'No twist'; S.n += Math.abs(i.h); return ''; }, top: (S, l) => S.n + 6 * l, lab: (i) => Math.abs(i.h), go: (S, l) => spin(l + 2) },
  { id: 'pike', t: 'Pike tricks', sub: 'Hold D in the air', land: ANY, b: 6, from: 2, max: 6, typ: [4,5,5], f: each((i) => i.sh === 'pike', 'No pike'), go: () => 'Pike jump' },
  { id: 'hard', t: 'Every trick harder than the last', land: ANY, b: 8, from: 2, max: 8, typ: [3,4,5], f: (S, i) => { const d = Math.round(i.d * 10); if (d <= S.d) return `${d} is not harder than ${S.d}`; S.d = d; return up1(S); }, lab: (i) => Math.round(i.d * 10), go: (S) => RISE.find((r) => r[0] > S.d)?.[1] || SB },
  { id: 'som1', t: 'Somersaults in ONE jump', land: ANY, b: 3, from: 1, max: 4, typ: [1,2,3], one: 1, f: (S, i) => best(S, i.q >> 2, som(i) ? `Only ${i.q >> 2} this time` : 'No somersault'), top: any, lab: (i) => i.q >> 2, hi: 1.65, go: (S, l, n) => [, SB, 'Double back (tuck)', 'Triple back (tuck)'][n] || SB },
  { id: 'dsom', t: 'Different somersaults', land: ANY, b: 8, from: 1, max: 8, typ: [1,2,3], f: (S, i) => { if (!som(i)) return 'No somersault'; const k = kindOf(i); if (S.k[k]) return 'Same one again'; S.k[k] = 1; return up1(S); }, go: (S, l) => DSOM[l][S.i % DSOM[l].length] },
  // the harder cards (levels Medium, Hard, Insane). New ones only at the end: a saved run knows a card by its number
  { id: 'tws', t: 'Somersaults with a twist', land: ANY, b: 6, from: 1, max: 6, typ: [2, 4, 5], f: each((i) => som(i) && i.h, 'No somersault with a twist'), go: () => 'rc bar' },
  { id: 'dive', t: 'Somersaults to your back or belly', sub: '¾ of a turn or more', b: 7, from: 1, max: 7, typ: [1, 4, 4], f: each((i) => i.q >= 3 && (i.to === 'back' || i.to === 'front'), 'Not that way'), go: () => 'rc crash' },
  { id: 'fulls', t: 'Somersaults with a FULL twist', sub: 'One whole twist or more', land: ANY, b: 6, from: 1, max: 6, typ: [1, 3, 4], hi: 1.65, f: each((i) => som(i) && Math.abs(i.h) >= 2, 'No full twist'), lab: (i) => Math.abs(i.h), go: () => 'rc bfull' },
  { id: 'dbl', t: 'Double somersaults', land: ANY, b: 6, from: 1, max: 6, typ: [2, 4, 5], hi: 1.65, f: each((i) => i.q >= 8, 'Not a double'), lab: (i) => i.q >> 2, go: () => 'rc db' },
  { id: 'fdbl', t: 'Double FRONT somersaults', land: ANY, b: 6, from: 1, max: 6, typ: [1, 2, 5], hi: 1.65, f: each((i) => i.q >= 8 && !i.b, 'Not a double front'), lab: (i) => i.q >> 2, go: () => 'rc df' },
  { id: 'dchain', t: 'Doubles in a row', sub: 'No plain jump between them', land: ANY, b: 7, from: 1, max: 7, typ: [1, 1, 3], hi: 1.7, f: row((i) => i.q >= 8, 'Start again from 0'), top: rowTop, go: () => 'rc db' },
  { id: 'dtw', t: 'Doubles with a twist', land: ANY, b: 6, from: 1, max: 6, typ: [1, 1, 3], hi: 1.75, f: each((i) => i.q >= 8 && i.h, 'No double with a twist'), go: () => 'rc hout' },
  { id: 'tri', t: 'Triple somersaults', land: ANY, b: 5, from: 1, max: 5, typ: [1, 2, 2], hi: 1.98, f: each((i) => i.q >= 12, 'Not a triple'), lab: (i) => i.q >> 2, go: () => 'rc tb' },
];
// which cards belong to which level (ladder.js)
export const DECKS = [, ['back', 'lback', 'seat', 'half1', 'front', 'pike', 'belly', 'list', 'diff', 'score', 'low'], ['swap', 'chain', 'clean', 'nofeet', 'halves', 'stair', 'hard', 'turns', 'dsom', 'tws', 'dive', 'low'], ['som1', 'turns', 'fulls', 'dbl', 'fdbl', 'dsom', 'hard', 'dchain'], ['dbl', 'fdbl', 'fulls', 'dchain', 'dtw', 'tri']];
// the steps of the list card, easy ones first
export const STEPS = {
  tuck: { t: 'Tuck jump', ok: (i) => !i.q && i.sh === 'tuck' && i.to === 'feet', go: 'Tuck jump' }, pike: { t: 'Pike jump', ok: (i) => !i.q && i.sh === 'pike' && i.to === 'feet', go: 'Pike jump' }, half: { t: 'Half twist', ok: (i) => !i.q && Math.abs(i.h) === 1 && i.to === 'feet', go: TW[1] }, seat: { t: 'Seat landing', ok: (i) => i.to === 'seat', go: 'Seat drop' },
  lback: { t: 'Back landing', ok: (i) => i.to === 'back', go: 'Back drop' }, belly: { t: 'Belly landing', ok: (i) => i.to === 'front', go: 'Front drop' }, full: { t: 'Full twist', ok: (i) => !i.q && Math.abs(i.h) === 2, go: TW[2] },
  back: { t: 'Back somersault', ok: (i) => som(i) && i.b, go: SB }, front: { t: 'Front somersault', ok: (i) => som(i) && !i.b, go: SF },
};
const mix = (l, r) => l.map((x, i) => [r(i), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
export function listOf(v) { const r = (k) => (i) => hash(v.seed + v.deck, k + i), a = mix(['tuck', 'pike', 'half', 'seat'], r(20)), b = mix(['lback', 'belly', 'full'], r(30)), c = mix(['back', 'front'], r(40)); return [a[0], a[1], b[0], c[0], a[2], b[1], c[1], b[2]]; }
const VAR = [[TW[1], 'Tuck jump', 'Seat drop', SB, 'Pike jump', TW[2]], [TW[1], 'Tuck jump', SB, 'Seat drop', SF, TW[2], 'Pike jump', 'Back drop'], [TW[1], SB, TW[2], SF, 'Tuck jump', 'Back somersault (pike)', 'Seat drop', 'Back drop', 'Pike jump']];
const DSOM = [[SB, SF], [SB, SF, 'Back somersault (pike)', 'Barani (straight)'], [SB, SF, 'Back somersault (pike)', 'Barani (straight)', 'Double back (tuck)', 'Back full (straight)', 'Rudy (straight)']];
const RISE = [[1, TW[1]], [2, TW[2]], [5, SB], [6, 'Barani (straight)'], [7, 'Back full (straight)'], [10, 'Double back (tuck)'], [12, 'Full-out (tuck)']];
// moves the pilot does not know yet; only tests put them into MOVES
export const EXTRA = { Swivel: { som: 0, seat: true, tw: [1, 0], fly: .5 }, ...Object.fromEntries([3, 4, 5, 6, 7, 8].map((k) => [`Spin ${k}`, { som: 0, tw: [k, 0], fly: .8 + .09 * k }])) };
export const HOT = ['Easy.', 'With my eyes closed!', 'My gran can do that.', 'Before breakfast!', 'I do that asleep.', 'Hold my juice.', 'Is that all you have?', 'Watch and learn.', 'In my socks!', 'You will cry.'];

// all landings again from the start: the counter, and why the last one did or did not count
export const fresh = () => ({ n: 0, cur: 0, d: 0, k: {}, i: 0, dead: false });
export function tally(c, list, L) {
  const S = fresh(); let no = '', was = 0;
  for (const i of list) { was = S.n; if (i.u && !i.fell && !c.up) continue; S.i++; const plain = !i.r && !i.fell && !i.fail && !i.u; no = i.fell ? 'Fell' : i.fail ? 'Bad landing' : plain ? 'Only a jump' : c.f(S, i, L); if (i.fell || i.fail || plain) { S.cur = 0; if (c.nofall && i.fell) S.dead = true; } }
  return { S, no, gain: S.n - was };
}
export const card = (v) => CARDS[v.card];
export const nextBid = (v) => { const c = card(v), k = v.n ? v.n + 1 : c.from; return k <= c.max ? k : 0; };
export const most = (c, S, left) => (S.dead ? S.n : left <= 0 ? S.n : c.top ? c.top(S, left) : S.n + left);

// ------------------------------------------------------------ the host: start, buttons, steps
export function start(s, out, again) {
  const old = on(s) ? s.bid : null; if (!old) s.sid++;
  s.bid = { step: 'intro', pt: 0, seed: Math.floor(Math.random() * 1e6), ok: [0, 0], pts: [0, 0], deck: -1, card: 0, first: old ? 1 - old.open : Math.random() < .5 ? 0 : 1, turn: 0, n: 0, by: -1, who: -1, second: 0, a: 0, list: [], left: 0, got: 0, hold: 0, res: null, won: -1, heck: 9 };
  s.bid.open = s.bid.first; s.ph = 'bid'; s.pt = 0; s.cc = null; s.run = null; s.res = null; s.vs = null; out.push(['bdmode', {}]); if (again) deal(s, out);
}
const to = (v, step) => { v.step = step; v.pt = 0; v.ok = [0, 0]; };
// every card once, then again. The first three are ones that anybody understands at once
export function order(seed, lv) { if (lv) return mix(DECKS[lv], (i) => hash(seed, 70 + i)).map((k) => CARDS.findIndex((c) => c.id === k)); return first(seed); }
function first(seed) { const r = (k) => (i) => hash(seed, k + i), at = (k) => CARDS.findIndex((c) => c.id === k), e = mix(['back', 'lback', 'half1', 'seat', 'front'], r(1)).slice(0, 3).map(at), rest = CARDS.map((_, i) => i).filter((i) => !e.includes(i)); return [...e, ...mix(rest, r(50))]; }
function deal(s, out) { const v = s.bid, l = D.get(s, 'bid'); if (v.lv !== l) { v.lv = l; v.at = -1; } v.deck++; v.at = (v.at ?? v.deck - 1) + 1; const o = order(v.seed, l); v.card = o[v.at % o.length]; Object.assign(v, { turn: v.first, n: 0, by: -1, who: -1, second: 0, res: null, list: [], got: 0, left: 0 }); to(v, 'bid'); out.push(['bdcard', { who: v.first, card: v.card }]); }
function warm(v, who, out) { v.who = who; v.list = []; v.got = 0; v.hold = 0; v.left = card(v).b; to(v, 'warm'); out.push(['bdwarm', { who, second: v.second }]); }
function next(s, out) { const v = s.bid, w = v.pts.findIndex((p) => p >= WIN); if (w >= 0) { v.won = w; s.bidw ??= [0, 0]; s.bidw[w]++; to(v, 'end'); out.push(['bdend', { won: w }]); } else { v.first = 1 - v.first; deal(s, out); } }
export function stage(s) { const v = s.bid; return { id: s.sid, place: 4, g: 9.81, beds: [-2.8, 2.8], fly: -1, kind: 'bid', nudge: 0, high: null, bell: false, pi: 0, pk: 0, bid: { step: v.step, who: v.who, a: v.a } }; }
export function act(s, who, a, out) {
  const k = a.a, v = s.bid; if (k === 'bid' && s.ph === 'menu') { start(s, out); return true; } if (!on(s)) return false;
  if (k === 'menu') { s.sid++; s.bid = null; s.ph = 'bidoff'; return false; }
  const both = () => { v.ok[who] = v.ok[who] ? 0 : 1; out.push(['bdok', { who, on: v.ok[who] }]); return v.ok[0] && v.ok[1]; }, his = v.who >= 0 && who === 1 - v.who;
  if (k === 'ready' && v.step === 'intro') { if (both()) deal(s, out); }
  else if (k === 'bidagain' && v.step === 'end' && v.pt > .5) { if (both()) start(s, out, true); }
  else if (k === 'bidswap' && v.step === 'bid' && !v.n) { if (both()) deal(s, out); }
  else if (k === 'bidup' && v.step === 'bid' && v.turn === who && a.k === nextBid(v)) { v.n = a.k; v.by = who; v.turn = 1 - who; v.ok = [0, 0]; v.pt = 0; out.push(['bdup', { who, n: v.n, q: Math.floor(hash(v.seed + v.deck, 60 + v.n) * HOT.length) }]); }
  else if (k === 'bidshow' && v.step === 'bid' && v.turn === who && v.n && a.k === v.n) { v.who = v.by; to(v, 'roll'); out.push(['bdroll', { who: v.by, n: v.n }]); }
  else if (k === 'bidgo' && v.step === 'warm' && v.who === who) { v.a++; to(v, 'try'); out.push(['bdgo', { who, left: v.left }]); }
  else if (k === 'bidquit' && ['warm', 'try'].includes(v.step) && v.who === who) judge(v, out, 'quit');
  else if (k === 'bidtry' && v.step === 'second' && his) { v.second = 1; warm(v, who, out); }
  else if (k === 'bidpass' && v.step === 'second' && his) { v.res = { ...v.res, pass: 1 }; to(v, 'res'); out.push(['bdpass', { who }]); }
  else if (k === 'bidnext' && v.step === 'res' && v.pt > 1) next(s, out);
  else if (k === 'bidheck' && ['warm', 'try'].includes(v.step) && his && a.k >= 0 && a.k < 4 && v.heck > .45) { v.heck = 0; out.push(['bdheck', { who, k: a.k | 0 }]); }
  return true;
}
// somebody came back, or a saved run was opened: points and bids stay; an attempt begins again with its warm-up
export function back(F, s) { if (F) { F.bidA = -1; F.bidArm = false; } if (!on(s)) return; const v = s.bid; if (v.step === 'try' || v.step === 'roll' || v.step === 'warm') { v.list = []; v.got = 0; v.hold = 0; v.left = card(v).b; to(v, 'warm'); } }
export function run(s, dt) { if (on(s)) s.bid.pt += dt; }
export function step(s, dt, out) {
  if (!on(s)) return false; const v = s.bid; v.pt += dt; v.heck += dt;
  if (v.step === 'roll' && v.pt > ROLL) warm(v, v.who, out);
  else if (v.step === 'try' && v.hold > 0 && (v.hold -= dt) <= 0) judge(v, out, '');
  else if (v.step === 'res' && v.pt > READ) next(s, out);
  return true;
}
// is it decided? then the landing still has to be safe for a moment
function look(v) { const c = card(v), { S } = tally(c, v.list, listOf(v)); v.hold = v.n && S.n >= v.n || v.left <= 0 || S.dead || most(c, S, v.left) < v.n ? HOLD : 0; }
function judge(v, out, quit) {
  const c = card(v), { S } = tally(c, v.list, listOf(v)), ok = !quit && S.n >= v.n, p = ok ? 1 + v.second : 0, why = ok ? '' : quit || (S.dead ? 'fell' : v.left > 0 ? 'few' : 'out');
  v.pts[v.who] += p; v.res = { who: v.who, ok, p, n: v.n, got: S.n, why, second: v.second }; const d = { ...v.res };
  if (ok || v.second) { to(v, 'res'); out.push(['bdres', d]); } else { to(v, 'second'); out.push(['bdsecond', d]); }
}
export function feel(s, who, e, out) {
  if (!on(s)) return; const v = s.bid; if (v.step !== 'try' || who !== v.who || e.bd !== v.a) return; const c = card(v), L = v.list[v.list.length - 1], L0 = listOf(v), was = v.got;
  const tell = (k) => { const { S, no, gain } = tally(c, v.list, L0), i = v.list[v.list.length - 1]; v.got = S.n; i.c = gain > 0 ? 1 : 0; i.no = gain > 0 ? '' : no; look(v); out.push([k, { who, n: S.n, up: S.n - was, no: i.no, left: v.left, free: i.u, nm: i.nm }]); };
  if (e.k === 'fell' || e.k === 'crash') {
    if (L && v.pt - L.t < 1) { if (!L.fell) { L.fell = 1; tell('bdundo'); } return; } if (e.k === 'fell' || v.left <= 0) return;
    v.left--; v.list.push({ t: v.pt, fell: 1, nm: '', q: 0, h: 0 }); tell('bdland'); return;
  }
  if (e.k !== 'trick' || L && v.pt - L.t < .15) return; const fell = !!e.fell, free = !!e.up; if (!fell && !e.real && !e.failed && (free ? !c.up || e.to !== 'feet' : e.flight < FREE)) return; if (v.left <= 0) return;
  if (!free) v.left--; v.list.push({ t: v.pt, q: Math.abs(e.quarters), h: e.halves, b: !!e.back, fr: e.from, to: e.to, sh: e.shape, x: e.exec, f: e.flight, d: e.diff, nm: e.name, r: e.real ? 1 : 0, u: free ? 1 : 0, fell: fell ? 1 : 0, fail: e.failed && !fell ? 1 : 0 }); tell('bdland');
}

// ------------------------------------------------------------ on each PC: my own body (F = Floor of online.js)
// the lamps are lit: what leaves the bed from now on counts. After a fall the bed throws him up again
export function body(F) {
  const b = F.st?.bid; if (!b) return; const wk = b.step === 'warm' && b.who === F.me; if (wk && !F.bidW && F.g.info.next < .7) F.push = 4.4; F.bidW = wk; const go = b.step === 'try' && b.who === F.me; if (!go || F.bidA !== b.a) { F.bidA = go ? b.a : -1; F.bidArm = false; }
  for (const e of F.out) { if (go && e.k === 'leave') F.bidArm = true; else if (F.bidArm && ['trick', 'fell', 'crash'].includes(e.k)) e.bd = b.a; if (e.k === 'up') F.push = 4.4; }
}
export const leave = (F) => !!F.st?.bid;                                                // no double bounces here

// ------------------------------------------------------------ bots for tests (H = Hands of online.js)
export const LV = { first: 0, beginner: 0, average: 1, master: 2 }; const FMAX = [1.2, 1.6, 1.95];
// a person goes on with the next trick on the very next bounce; the pilot alone would leave one out
export const quick = (p, f) => { if (f.phase === 'bed' && p.bed < .06) p.bed = 0; };
export const flyFor = (c, l) => c.fly || Math.max(FMAX[l], c.hi || 0);
export function wish(H) {
  const v = H.se.s.bid, me = H.se.me, l = LV[H.level] ?? 1, t = H.se.now(), c = card(v), do1 = (a, sec) => { const k = `${v.step}/${v.deck}/${v.n}/${v.second}/${v.a}`; if (H.bk !== k) { H.bk = k; H.bt = t; } if (t - H.bt > sec * 1000) { H.bt = t + 1500; H.se.act(a); } }; H.fmax = flyFor(c, l); if (H.idle) return '';
  if (v.step === 'bid' && v.turn === me) { if (H.guess0 !== v.deck) { H.guess0 = v.deck; H.guess = c.typ[l] + Math.floor(H.r() * 3) - 1; } const k = nextBid(v); do1(k && (!v.n || k <= H.guess) ? { a: 'bidup', k } : { a: 'bidshow', k: v.n }, 1.2); }
  if (v.step === 'second' && v.who !== me) do1({ a: v.n <= c.typ[l] + (v.deck % 3 ? 0 : 1) ? 'bidtry' : 'bidpass' }, 2);
  if (v.step === 'warm' && v.who === me && (H.se.floor.g.info.next > H.fmax - .12 || v.pt > 12)) do1({ a: 'bidgo' }, 3); if (v.step !== 'try' || v.who !== me) return '';
  if (!H.p.move && H.p.stage === 'done') H.want = ''; quick(H.p, H.se.floor.g.info); return c.go(tally(c, v.list, listOf(v)).S, l, v.n, listOf(v)) || '';
}
export function rival(H, u, was) { const i = H.se.floor.g.info; if (i.phase !== 'bed') H.stood = 0; else if (!H.idle && (H.stood = (H.stood || 0) + 1) > 150) { H.stood = 0; H.se.floor.push = 4.4; } if (H.idle) { u.push = u.tuck = u.pike = u.straight = false; u.lean = 0; u.twist = was; return; } if (on(H.se.s) && i.phase === 'bed' && i.next >= H.fmax && H.p.stage !== 'load') u.push = false; }
