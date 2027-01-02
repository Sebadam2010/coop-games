// The song: tempo, form, and what each player has to press. Pure data and functions, no sound, no DOM: a second music game can copy this file,
// songs/<name>/ and clock.js, tracks.js, judge.js as they are.
// A "triplet" g is the smallest step: 3 to a beat, 12 to a bar. Second of g = LEAD + g * STEP, plus the few ms the real player was off (hits.js, measured).
import { drums as D, horns as H } from './songs/riff/hits.js';
export const SONG = { name: 'riff', title: 'Blues for a Quiet Man', bpm: 160, bars: 40, lead: .5, stems: ['drums', 'horns', 'bass'], sections: [{ bar: 1, name: 'The riff' }, { bar: 9, name: 'The answer' }, { bar: 17, name: 'The climb' }, { bar: 25, name: 'The break' }, { bar: 29, name: 'The shout' }], stop: 25, back: 17 };
export const BEAT = 60 / SONG.bpm, STEP = BEAT / 3, BAR = BEAT * 4, at = (g) => SONG.lead + g * STEP, barAt = (b) => at((b - 1) * 12), barOf = (t) => Math.floor((t - SONG.lead + .03) / BAR) + 1, END = barAt(SONG.bars) + .6;
export const LEVELS = ['Easy', 'Normal', 'Hard', 'Insane'], PARTS = { drums: { name: 'Drums', stem: 'drums', lanes: ['Bass drum', 'Snare', 'Ride', 'Crash'] }, horn: { name: 'Trumpet', stem: 'horns', lanes: ['Low', 'Mid', 'High', 'Top'] } };
const starts = new Set([1, 9, 17, 25, 29, 37].map((b) => (b - 1) * 12));
// drums: what the drummer really hits, thinned out by level. Lanes: 0 bass drum, 1 snare, 2 ride, 3 crash or tom
function drumNotes(lv) {
  const out = [], put = (g, off, lane, x = {}) => { if (!out.some((n) => n.g === g && n.lane === lane)) out.push({ g, t: at(g) + off / 1000, lane, len: 0, ...x }); };
  for (const [g, off, k, s, c] of D) { const p = g % 12, bar = Math.floor(g / 12) + 1, beat = p % 3 === 0, brk = bar >= 25 && bar <= 28; if (bar > 39 && p > 0) continue;
    if (starts.has(g)) { put(g, off, 3); if (lv === 3) put(g, off, 0); continue; }
    if (bar === 40) { put(g, off, 3); put(g, off, 0); continue; }
    if (brk && lv > 0 && !(p === 0) && s >= 7) { put(g, off, p % 12 === 9 || p === 5 ? 3 : 1); continue; } // toms in the break
    const main = k >= 6 && (p === 0 || p === 6 || p === 5) ? 0 : s >= 6 && beat ? 1 : k >= 7 ? 0 : s >= 8 ? 1 : c >= 4 ? 2 : -1;
    if (lv === 0) { if (main === 0 && p === 0 || main === 1 && (p === 3 || p === 9) && (bar > 2 || p === 9)) put(g, off, main); continue; }
    if (lv === 1) { if (bar >= 9 && p === 6 && c >= 4 && s < 6) { put(g, off, 2); continue; } if (main >= 0 && main < 2 && (beat || p === 5)) put(g, off, main); continue; }
    if (main >= 0 && main < 2) put(g, off, main); else if (main === 2 && !(p % 3 === 1)) put(g, off, 2);
    if (lv >= 2 && (p === 5 || p === 11) && c >= 2 && main < 0) put(g, off, 2);
    if (lv === 3 && beat && c >= 3) put(g, off, 2); }
  // the backbeat goes round the kit, so that all four fingers get work: every second snare on J, the end of a phrase on K
  for (const n of out) { const p = n.g % 12, bar = Math.floor(n.g / 12) + 1; if (lv === 0 && bar < 9 || n.lane !== 1 || p !== 9 || out.some((m) => m !== n && Math.abs(m.g - n.g) < 1)) continue; n.lane = bar % 4 === 0 ? 3 : 2; }
  return out; }
// trumpet: every blast the section really plays; the lane follows the phrase, so that it can be learned
function hornNotes(lv) {
  const R = H.filter(([g, , q]) => q >= 5 || [300, 303, 309, 315, 324 + 5].includes(g)), out = []; const SHAPE = { 0: 1, 2: 2, 5: 3, 9: 2, 3: 2, 11: 3 };
  for (const [g, off, , len] of R) { const p = g % 12, bar = Math.floor(g / 12) + 1, calm = bar <= 8, even = bar % 2 === 0, turn = [17, 18, 22, 33, 34, 38].includes(bar) ? 1 : 0; if (lv === 0 && (p === 2 || p === 9 || p === 11)) continue;
    let lane = calm ? (p === 0 ? 1 : 2) : bar === 39 ? 3 : even ? (p === 0 ? 2 : 1) : SHAPE[p] ?? 1; if (turn) lane = 3 - lane; if (bar >= 29 && lane === 1 && even) lane = 0;
    out.push({ g, t: at(g) + off / 1000, lane, len: bar === 39 ? 1.4 : p === 5 && !calm ? (even ? .3 : .62) : 0 }); }
  // what a show-off adds: these are not on the record, your own horn plays them
  const add = (g, lane, len = 0) => { if (!out.some((n) => Math.abs(n.g - g) < 1 || n.g < g && n.t + n.len > at(g) - .1 || Math.abs(n.g - g) < 2 && n.lane === lane)) out.push({ g, t: at(g), lane, len, add: true }); };
  if (lv >= 2) for (let b = 9; b <= 38; b++) { const g = (b - 1) * 12; if (b % 2 === 0) { add(g + 9, 1); add(g + 11, 2); } else if (b % 4 === 1) add(g + 11, 0); if (b >= 25 && b <= 28) add(g + 6, 3); }
  if (lv === 1) for (const b of [4, 8, 12, 16, 20, 24, 32, 36]) { add((b - 1) * 12 + 9, b % 8 ? 0 : 1); add((b - 1) * 12 + 11, b % 8 ? 1 : 3); } // a little answer at the end of a phrase
  if (lv === 3) for (let b = 3; b <= 38; b++) { const g = (b - 1) * 12; if (b < 9) { add(g + 8, 1); add(g + 9, 2); add(g + 11, 3); } else if (b % 2 === 0) { add(g + 8, 0); add(g + 10, 2); } add(g + 3, 0); }
  return out; }
const made = {}; export const chart = (part, lv) => made[part + lv] ??= build(part, lv); // made once: asked for with every note of the brother. Do not change what you get
function build(part, lv) { let l = (part === 'drums' ? drumNotes(lv) : hornNotes(lv)).sort((a, b) => a.t - b.t || a.lane - b.lane); l = l.filter((n, i) => !l.slice(0, i).some((m) => m.lane === n.lane && n.t - m.t < .115)); // nobody can press one key that fast
  l.forEach((n, i) => { n.i = i; const nx = l.slice(i + 1).find((m) => m.t > n.t + .05); if (n.len && nx) { n.len = Math.min(n.len, +(nx.t - n.t - .09).toFixed(3)); if (n.len < .2) n.len = 0; } }); return l; }
// The risky riff: two bars of extra notes in triplets, laid over your own part. Same for both PCs, made from the bar alone. id: negative, so that it never meets a chart note
export function riff(part, lv, bar) { const own = chart(part, lv), out = [], P = [[0, 2, 3, 5, 6, 8, 9, 11], [0, 3, 5, 6, 8, 9]][lv < 2 ? 1 : 0], z = lv === 0 ? [[0, 3, 6, 9], [0, 3, 6]] : [P, P.slice(0, -2)], L = [0, 1, 2, 3, 2, 1, 0, 1];
  z.forEach((pat, b) => pat.forEach((p, k) => { const g = (bar - 1 + b) * 12 + p, real = own.find((n) => n.g === g); out.push({ g, t: real?.t ?? at(g), lane: b ? 3 - L[k] : L[k], len: 0, riff: bar, add: !real, i: -(bar * 100 + b * 12 + p) }); })); return out; }
// the notes of a player while a riff is on: his own ones step aside for two bars
export const withRiff = (notes, part, lv, bar) => [...notes.filter((n) => { const b = Math.floor(n.g / 12) + 1; return b < bar || b > bar + 1; }), ...riff(part, lv, bar)].sort((a, b) => a.t - b.t || a.lane - b.lane);
